import { NextResponse } from "next/server";
import { z } from "zod";
import { hasSupabase, serverEnv } from "@/lib/env";
import { supabaseService } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth";
import { computeTotals, subtotalOf, weightOf, effectivePrice, MAX_QTY_PER_ITEM, type Coupon } from "@/lib/pricing";
import { DEFAULT_SHIPPING, type ShippingSettings } from "@/lib/shipping";
import { quoteShippingFull, LOCAL_NOTE } from "@/lib/shipping-quote";
import { validateCoupon } from "@/lib/coupons";
import { createPreference } from "@/lib/mercadopago";
import { sendEmail, orderEmails, adminOrderEmail } from "@/lib/email";
import { isValidCpf, onlyDigits } from "@/lib/format";
import { rateLimit, clientIp } from "@/lib/ratelimit";

const Body = z.object({
  items: z.array(z.object({ productId: z.string().min(1).max(64), quantity: z.number().int().min(1).max(MAX_QTY_PER_ITEM) })).min(1).max(40),
  customer: z.object({
    name: z.string().trim().min(3).max(120),
    email: z.string().trim().toLowerCase().email().max(160),
    phone: z.string().trim().min(10).max(20),
    cpf: z.string().refine(isValidCpf, "CPF inválido"),
  }),
  address: z.object({
    recipient: z.string().trim().min(3).max(120),
    cep: z.string().transform(onlyDigits).refine((v) => v.length === 8, "CEP inválido"),
    street: z.string().trim().min(2).max(160),
    number: z.string().trim().min(1).max(20),
    complement: z.string().trim().max(80).optional().nullable(),
    district: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().length(2).toUpperCase(),
  }),
  shippingId: z.enum(["local", "pac", "sedex"]),
  couponCode: z.string().max(40).optional().nullable(),
  giftMessage: z.string().max(300).optional().nullable(),
  acceptTerms: z.literal(true),
  saveAddress: z.boolean().optional(),
});

const fail = (message: string, status = 400) => NextResponse.json({ message }, { status });

export async function POST(req: Request) {
  if (!rateLimit(`checkout:${clientIp(req)}`, 8, 60_000)) return fail("Muitas tentativas. Espere um minuto e tente de novo.", 429);
  if (!hasSupabase || !serverEnv().serviceRoleKey) return fail("A loja ainda está em configuração: o banco de dados não foi conectado.", 503);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first?.path.includes("cpf") ? "CPF inválido. Confira os números." : first?.path.includes("acceptTerms") ? "Aceite os termos para continuar." : "Confira os dados do formulário.");
  }
  const b = parsed.data;
  const sb = supabaseService();
  const user = await getSessionUser();

  // 1) Preços e estoque sempre do banco — nunca do navegador
  const ids = [...new Set(b.items.map((i) => i.productId))];
  const { data: rows, error } = await sb.from("products").select("id, sku, name, price, promo_price, promo_ends_at, stock, weight_g, images, status").in("id", ids);
  if (error) return fail("Não foi possível carregar os produtos. Tente de novo.", 500);
  const byId = new Map((rows ?? []).map((r) => [r.id, r]));
  const lines = [];
  for (const it of b.items) {
    const p = byId.get(it.productId);
    if (!p || p.status !== "active") return fail("Um produto do carrinho não está mais disponível. Atualize o carrinho.", 409);
    if (p.stock < it.quantity) return fail(`Só temos ${p.stock} unidade(s) de "${p.name}". Ajuste a quantidade no carrinho.`, 409);
    lines.push({ p: { ...p, price: effectivePrice(p).price }, quantity: it.quantity });
  }
  const priced = lines.map((l) => ({ productId: l.p.id, price: Number(l.p.price), quantity: l.quantity, weight_g: l.p.weight_g }));
  const subtotal = subtotalOf(priced);

  // 2) Frete
  const { data: shipRow } = await sb.from("settings").select("value").eq("key", "shipping").maybeSingle();
  const shipSettings = (shipRow?.value as ShippingSettings) ?? DEFAULT_SHIPPING;
  const quote = await quoteShippingFull(b.address.cep, weightOf(priced), subtotal, shipSettings);
  const option = quote?.options.find((o) => o.id === b.shippingId);
  if (!quote || !option) return fail("Não conseguimos calcular o frete para esse CEP.");
  if (quote.state !== b.address.state) return fail(`O CEP informado é de ${quote.state}. Confira o estado do endereço.`);

  // 3) Cupom
  let coupon: Coupon | null = null;
  if (b.couponCode) {
    const r = await validateCoupon(b.couponCode, subtotal, b.customer.email);
    if (!r.ok) return fail(r.reason);
    coupon = r.coupon;
  }
  const totals = computeTotals(subtotal, option.price, coupon);
  if (totals.total < 1) return fail("O total do pedido precisa ser maior que R$ 1,00.");

  // 4) Pedido
  const { data: order, error: oErr } = await sb
    .from("orders")
    .insert({
      user_id: user?.id ?? null,
      email: b.customer.email,
      customer_name: b.customer.name,
      phone: onlyDigits(b.customer.phone),
      cpf: onlyDigits(b.customer.cpf),
      shipping_address: { ...b.address, phone: onlyDigits(b.customer.phone) },
      shipping_method: option.id === "local" ? `${option.name} (${LOCAL_NOTE})` : option.name,
      shipping_days: option.days,
      items_subtotal: totals.subtotal,
      discount: totals.discount,
      shipping_cost: totals.shipping,
      total: totals.total,
      coupon_code: coupon?.code ?? null,
      gift_message: b.giftMessage || null,
    })
    .select("id, number, access_token")
    .single();
  if (oErr || !order) return fail("Não foi possível registrar o pedido. Tente de novo.", 500);

  const items = lines.map((l) => ({
    order_id: order.id,
    product_id: l.p.id,
    sku: l.p.sku,
    name: l.p.name,
    image: l.p.images?.[0] ?? null,
    unit_price: Number(l.p.price),
    quantity: l.quantity,
  }));
  const { error: iErr } = await sb.from("order_items").insert(items);
  if (iErr) {
    await sb.from("orders").delete().eq("id", order.id);
    return fail("Não foi possível registrar os itens do pedido. Tente de novo.", 500);
  }

  if (user && b.saveAddress) {
    const { count } = await sb.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if (!count) await sb.from("addresses").insert({ user_id: user.id, ...b.address, phone: onlyDigits(b.customer.phone), is_default: true });
  }

  await sendEmail(orderEmails.created({ ...order, customer_name: b.customer.name, email: b.customer.email, total: totals.total, items }));
  // fechou o pedido: o carrinho deixa de ser "abandonado"
  await sb.from("abandoned_carts").update({ recovered_at: new Date().toISOString() }).ilike("email", b.customer.email).is("recovered_at", null);
  // cópia para quem cuida da loja
  await sendEmail(adminOrderEmail("novo", {
    id: order.id, number: order.number, customer_name: b.customer.name, email: b.customer.email, phone: b.customer.phone, total: totals.total,
    shipping_method: option.name, shipping_cost: totals.shipping, discount: totals.discount, coupon_code: coupon?.code ?? null,
    address: b.address, items, gift_message: b.giftMessage || null,
  }));

  const orderUrl = `/pedido/${order.id}?t=${order.access_token}`;

  // 5) Mercado Pago
  if (!serverEnv().mpAccessToken) {
    return NextResponse.json({ orderId: order.id, redirect: orderUrl, notice: "Pagamento ainda não configurado: pedido registrado sem cobrança." });
  }
  try {
    const pref = await createPreference({
      orderId: order.id,
      orderNumber: order.number,
      accessToken: order.access_token,
      payer: { name: b.customer.name, email: b.customer.email },
      items: lines.map((l) => ({
        id: l.p.sku,
        title: l.p.name,
        quantity: l.quantity,
        unit_price: Number(l.p.price),
        picture_url: l.p.images?.[0]?.startsWith("http") ? l.p.images[0] : undefined,
      })),
      shippingCost: totals.shipping,
      discount: totals.discount,
    });
    await sb.from("orders").update({ mp_preference_id: pref.id }).eq("id", order.id);
    return NextResponse.json({ orderId: order.id, redirect: pref.initPoint });
  } catch (e) {
    console.error("Mercado Pago preference error", e);
    return NextResponse.json({ orderId: order.id, redirect: `${orderUrl}&pagamento=erro`, notice: "Pedido registrado, mas o pagamento não abriu. Tente pagar de novo na página do pedido." });
  }
}

export const dynamic = "force-dynamic";

import "server-only";
import { supabaseService } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { sendEmail, reminderEmails } from "@/lib/email";

// Quando mandar cada lembrete (horas desde o pedido/carrinho). Depois de 7 dias, para.
export const REMINDER_HOURS = [1, 24] as const;
const MAX_AGE_H = 24 * 7;
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

/** Qual lembrete está devido (1 ou 2), ou 0 se nenhum. Puro, para testar. */
export function dueReminder(createdAt: Date, sent: number, now = new Date()): 0 | 1 | 2 {
  const h = (now.getTime() - createdAt.getTime()) / 3600_000;
  if (h > MAX_AGE_H || sent >= REMINDER_HOURS.length) return 0;
  return h >= REMINDER_HOURS[sent] ? ((sent + 1) as 1 | 2) : 0;
}

export async function runReminders(now = new Date()) {
  const sb = supabaseService();
  const { data: optRows } = await sb.from("email_optouts").select("email");
  const optedOut = new Set((optRows ?? []).map((r) => r.email.toLowerCase()));
  const out = { orders: 0, carts: 0 };

  // 1) pedidos sem pagamento
  const { data: orders } = await sb
    .from("orders")
    .select("id, number, access_token, customer_name, email, total, created_at, reminder_count, order_items(name, quantity, unit_price, product_id, products(images))")
    .eq("status", "pending_payment")
    .gte("created_at", hoursAgo(MAX_AGE_H))
    .lte("created_at", hoursAgo(REMINDER_HOURS[0]))
    .lt("reminder_count", REMINDER_HOURS.length)
    .limit(200);
  for (const o of orders ?? []) {
    const n = dueReminder(new Date(o.created_at), o.reminder_count, now);
    if (!n || optedOut.has(o.email.toLowerCase())) continue;
    // marca antes de enviar: se o cron rodar duas vezes, não duplica
    const { data: claimed } = await sb.from("orders").update({ reminder_count: n, last_reminder_at: now.toISOString() }).eq("id", o.id).eq("reminder_count", o.reminder_count).select("id");
    if (!claimed?.length) continue;
    type It = { name: string; quantity: number; unit_price: number; products: { images: string[] } | { images: string[] }[] | null };
    const items = ((o.order_items ?? []) as unknown as It[]).map((i) => ({
      name: i.name, quantity: i.quantity, price: Number(i.unit_price),
      image: (Array.isArray(i.products) ? i.products[0] : i.products)?.images?.[0] ?? null,
    }));
    await sendEmail(reminderEmails.order({
      number: o.number, customer_name: o.customer_name, email: o.email, total: Number(o.total), items,
      link: `${env.siteUrl}/pedido/${o.id}?t=${o.access_token}`,
      optout: `${env.siteUrl}/api/lembretes/sair?t=${o.access_token}`,
    }, n));
    await sb.from("order_events").insert({ order_id: o.id, status: "pending_payment", message: `Lembrete de pagamento ${n} enviado por e-mail.`, visible_to_customer: false });
    out.orders++;
  }

  // 2) carrinhos abandonados (quem digitou o e-mail no checkout e não fechou o pedido)
  const { data: carts } = await sb
    .from("abandoned_carts")
    .select("id, email, name, items, subtotal, token, updated_at, reminder_count")
    .is("recovered_at", null)
    .gte("updated_at", hoursAgo(MAX_AGE_H))
    .lte("updated_at", hoursAgo(REMINDER_HOURS[0]))
    .lt("reminder_count", REMINDER_HOURS.length)
    .limit(200);
  for (const c of carts ?? []) {
    const n = dueReminder(new Date(c.updated_at), c.reminder_count, now);
    if (!n || optedOut.has(c.email.toLowerCase())) continue;
    // se a pessoa fez um pedido depois de montar o carrinho, não é abandono
    const { count: ordered } = await sb.from("orders").select("id", { count: "exact", head: true }).ilike("email", c.email).gte("created_at", c.updated_at);
    if (ordered) { await sb.from("abandoned_carts").update({ recovered_at: now.toISOString() }).eq("id", c.id); continue; }
    const { data: claimed } = await sb.from("abandoned_carts").update({ reminder_count: n, last_reminder_at: now.toISOString() }).eq("id", c.id).eq("reminder_count", c.reminder_count).select("id");
    if (!claimed?.length) continue;
    const lines = (c.items as { productId: string; quantity: number }[]) ?? [];
    const { data: prods } = await sb.from("products").select("id, name, price, images, status").in("id", lines.map((l) => l.productId));
    const items = lines.flatMap((l) => {
      const p = prods?.find((x) => x.id === l.productId && x.status === "active");
      return p ? [{ name: p.name, quantity: l.quantity, price: Number(p.price), image: p.images?.[0] ?? null }] : [];
    });
    if (!items.length) continue;
    const { count: paid } = await sb.from("orders").select("id", { count: "exact", head: true }).ilike("email", c.email).neq("status", "pending_payment");
    await sendEmail(reminderEmails.cart({
      name: c.name, email: c.email, items, subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0), firstPurchase: !paid,
      link: `${env.siteUrl}/carrinho/recuperar?t=${c.token}`,
      optout: `${env.siteUrl}/api/lembretes/sair?t=${c.token}`,
    }, n));
    out.carts++;
  }
  // 3) pedidos não pagos há mais de 7 dias são cancelados (como dizem os termos)
  const { data: stale } = await sb.from("orders").update({ status: "canceled" }).eq("status", "pending_payment").lt("created_at", hoursAgo(MAX_AGE_H)).select("id");

  // 4) carrinhos do checkout: apagados depois de 90 dias (política de privacidade)
  await sb.from("abandoned_carts").delete().lt("updated_at", hoursAgo(24 * 90));
  return { ...out, canceled: stale?.length ?? 0 };
}

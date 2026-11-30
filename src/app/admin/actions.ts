"use server";
import { DEFAULT_SHIPPING, type ShippingSettings } from "@/lib/shipping";
import { geocodeCep } from "@/lib/shipping-quote";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { sendEmail, orderEmails, returnEmails } from "@/lib/email";

// Toda ação do admin confere o papel no servidor E passa pelo RLS (is_admin) no banco.

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 70);

// "2026-12-24" → fim do dia no horário de Brasília
const endOfDayBR = (date: string) => new Date(`${date}T23:59:59-03:00`).toISOString();
const roundTo90 = (v: number) => Math.max(1, Math.floor(v) + 0.9 - (Math.floor(v) + 0.9 > v + 0.001 ? 1 : 0));

const ProductForm = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(3).max(140),
  slug: z.string().trim().max(80).optional(),
  sku: z.string().trim().min(2).max(30),
  description: z.string().trim().max(4000),
  category_id: z.string().uuid().nullable(),
  price: z.coerce.number().min(0).max(100000),
  compare_at_price: z.coerce.number().min(0).max(100000).nullable(),
  stock: z.coerce.number().int().min(0).max(100000),
  weight_g: z.coerce.number().int().min(1).max(30000),
  age_range: z.string().trim().max(20).nullable(),
  tags: z.array(z.string().trim().min(1).max(30)).max(15),
  legal_note: z.string().trim().max(400).nullable(),
  images: z.array(z.string().url().or(z.string().startsWith("/"))).max(8),
  status: z.enum(["draft", "active", "archived"]),
  featured: z.boolean(),
  needs_review: z.boolean(),
  ncm: z.string().trim().regex(/^\d{4}\.\d{2}\.\d{2}$/, "use o formato 0000.00.00").nullable(),
  origin: z.coerce.number().int().min(0).max(8),
  gtin: z.string().trim().max(14).nullable(),
  promo_price: z.coerce.number().min(0).max(100000).nullable(),
  promo_ends_at: z.string().nullable(),
  cost: z.coerce.number().min(0).max(100000).nullable(),
  supplier: z.string().trim().max(160).nullable(),
  priority: z.string().trim().max(40).nullable(),
  notes: z.string().trim().max(1000).nullable(),
});
export type ProductFormData = z.input<typeof ProductForm>;

export async function saveProduct(input: ProductFormData): Promise<{ ok: boolean; message: string; id?: string }> {
  await requireAdmin();
  const parsed = ProductForm.safeParse(input);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, message: `Confira o campo "${String(i.path[0])}": ${i.message}` };
  }
  const d = parsed.data;
  const sb = await supabaseServer();
  const row = {
    name: d.name,
    slug: slugify(d.slug || d.name),
    sku: d.sku.toUpperCase(),
    description: d.description,
    category_id: d.category_id,
    price: d.price,
    compare_at_price: d.compare_at_price || null,
    stock: d.stock,
    weight_g: d.weight_g,
    age_range: d.age_range || null,
    tags: d.tags,
    legal_note: d.legal_note || null,
    images: d.images,
    status: d.status,
    featured: d.featured,
    needs_review: d.needs_review,
    ncm: d.ncm,
    origin: d.origin,
    gtin: d.gtin || "SEM GTIN",
    promo_price: d.promo_price && d.promo_price < d.price ? d.promo_price : null,
    promo_ends_at: d.promo_price && d.promo_ends_at ? endOfDayBR(d.promo_ends_at) : null,
  };
  const res = d.id
    ? await sb.from("products").update(row).eq("id", d.id).select("id").single()
    : await sb.from("products").insert(row).select("id").single();
  if (res.error) {
    const dup = res.error.code === "23505";
    return { ok: false, message: dup ? "Já existe um produto com esse código (SKU) ou endereço (slug)." : `Erro ao salvar: ${res.error.message}` };
  }
  const id = res.data.id as string;
  await sb.from("product_private").upsert({ product_id: id, cost: d.cost, supplier: d.supplier || null, priority: d.priority || null, notes: d.notes || null });
  revalidatePath("/", "layout");
  return { ok: true, message: "Produto salvo.", id };
}

export async function approveProduct(formData: FormData) {
  await requireAdmin();
  const sb = await supabaseServer();
  await sb.from("products").update({ needs_review: false, status: "active" }).eq("id", String(formData.get("id")));
  revalidatePath("/admin/produtos");
  revalidatePath("/", "layout");
}

export async function approveAllProducts() {
  await requireAdmin();
  const sb = await supabaseServer();
  await sb.from("products").update({ needs_review: false }).eq("needs_review", true);
  revalidatePath("/admin/produtos");
}

export async function setProductStatus(formData: FormData) {
  await requireAdmin();
  const status = String(formData.get("status"));
  if (!["draft", "active", "archived"].includes(status)) return;
  const sb = await supabaseServer();
  await sb.from("products").update({ status }).eq("id", String(formData.get("id")));
  revalidatePath("/admin/produtos");
  revalidatePath("/", "layout");
}

const STATUSES = ["pending_payment", "paid", "preparing", "shipped", "delivered", "canceled", "refunded"] as const;

export async function updateOrder(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) return;
  const tracking_code = String(formData.get("tracking_code") ?? "").trim().toUpperCase() || null;
  const tracking_url = String(formData.get("tracking_url") ?? "").trim() || null;
  if (tracking_url && !/^https:\/\//.test(tracking_url)) redirect(`/admin/pedidos/${id}?erro=url`);
  const sb = await supabaseServer();
  const { data: before } = await sb.from("orders").select("status").eq("id", id).single();
  const { data: o, error } = await sb
    .from("orders")
    .update({ status, tracking_code, tracking_url })
    .eq("id", id)
    .select("id, number, access_token, customer_name, email, total, tracking_code, tracking_url, status")
    .single();
  if (error || !o) redirect(`/admin/pedidos/${id}?erro=salvar`);
  const note = String(formData.get("note") ?? "").trim();
  if (note) await sb.from("order_events").insert({ order_id: id, status, message: note.slice(0, 500), visible_to_customer: formData.get("note_public") === "on" });
  if (before?.status !== status && formData.get("notify") === "on") {
    if (status === "shipped") await sendEmail(orderEmails.shipped(o));
    if (status === "delivered") await sendEmail(orderEmails.delivered(o));
    if (status === "paid") await sendEmail(orderEmails.paid(o));
  }
  revalidatePath(`/admin/pedidos/${id}`);
  revalidatePath("/admin/pedidos");
  redirect(`/admin/pedidos/${id}?ok=1`);
}

export async function saveCoupon(formData: FormData) {
  await requireAdmin();
  const g = (k: string) => String(formData.get(k) ?? "").trim();
  const type = g("type");
  if (!["percent", "fixed", "free_shipping"].includes(type)) return;
  const code = g("code").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 30);
  if (code.length < 3) return;
  const sb = await supabaseServer();
  await sb.from("coupons").insert({
    code,
    description: g("description") || null,
    type,
    value: Number(g("value")) || 0,
    min_subtotal: Number(g("min_subtotal")) || 0,
    max_uses: g("max_uses") ? Number(g("max_uses")) : null,
    first_order_only: formData.get("first_order_only") === "on",
    ends_at: g("ends_at") ? new Date(`${g("ends_at")}T23:59:59-03:00`).toISOString() : null,
  });
  revalidatePath("/admin/cupons");
}

export async function toggleCoupon(formData: FormData) {
  await requireAdmin();
  const sb = await supabaseServer();
  await sb.from("coupons").update({ active: formData.get("active") === "true" }).eq("id", String(formData.get("id")));
  revalidatePath("/admin/cupons");
}

export async function saveSetting(formData: FormData) {
  await requireAdmin();
  const key = String(formData.get("key"));
  const allowed = ["store", "goal", "announcement", "shipping"];
  if (!allowed.includes(key)) return;
  const value: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) {
    if (k === "key" || k.startsWith("$")) continue;
    const s = String(v).trim();
    value[k] = k.endsWith("__bool") ? true : /^(target|current|free_above|handling_days)$/.test(k) ? Number(s.replace(",", ".")) || 0 : s;
  }
  // checkboxes desmarcados não aparecem no formulário
  if (key === "goal" || key === "announcement") value.enabled = formData.get("enabled__bool") === "on";
  delete value["enabled__bool"];
  const sb = await supabaseServer();
  if (key === "shipping") {
    // mantém o que não está no formulário (coordenadas da origem) e monta as faixas da entrega local
    const { data: cur } = await sb.from("settings").select("value").eq("key", "shipping").maybeSingle();
    const prev = { ...DEFAULT_SHIPPING, ...((cur?.value as Partial<ShippingSettings>) ?? {}) };
    const num = (k: string) => Number(String(formData.get(k) ?? "").replace(",", "."));
    const tiers: [number, number][] = [];
    for (let i = 1; i <= 6; i++) {
      const km = num(`km_${i}`), price = num(`price_${i}`);
      if (km > 0 && price >= 0 && String(formData.get(`price_${i}`) ?? "").trim() !== "") tiers.push([km, price]);
      delete value[`km_${i}`]; delete value[`price_${i}`];
    }
    const cep = String(value.origin_cep ?? prev.origin_cep ?? "").replace(/\D/g, "");
    let lat = prev.origin_lat, lng = prev.origin_lng;
    if (cep && cep !== prev.origin_cep) {
      const g = await geocodeCep(cep);
      if (g) { lat = g.lat; lng = g.lng; }
    }
    Object.assign(value, { origin_cep: cep, origin_lat: lat, origin_lng: lng, local_tiers: tiers.sort((a, b) => a[0] - b[0]) });
    value.free_above = Number(value.free_above) || prev.free_above;
    value.origin_state = String(value.origin_state || prev.origin_state).toUpperCase();
    Object.assign(value, { ...prev, ...value });
  }
  await sb.from("settings").upsert({ key, value, is_public: true, updated_at: new Date().toISOString() });
  revalidatePath("/", "layout");
  redirect("/admin/configuracoes?ok=1");
}

export async function setUserRole(formData: FormData) {
  const me = await requireAdmin();
  const id = String(formData.get("id"));
  const role = formData.get("role") === "admin" ? "admin" : "customer";
  if (id === me.id) return; // não tira o próprio acesso por engano
  const sb = await supabaseServer();
  await sb.from("profiles").update({ role }).eq("id", id);
  revalidatePath("/admin/clientes");
}

// ── Edição rápida na lista de produtos ─────────────────────────
export async function quickUpdateProduct(formData: FormData) {
  await requireAdmin();
  const num = (k: string) => {
    const v = String(formData.get(k) ?? "").trim().replace(/\./g, "").replace(",", ".");
    return v === "" ? null : Number(v);
  };
  const price = num("price"), compare = num("compare_at_price"), stock = num("stock");
  if (price === null || !(price > 0) || stock === null || stock < 0) return;
  const sb = await supabaseServer();
  await sb.from("products").update({
    price,
    compare_at_price: compare && compare > price ? compare : null,
    stock: Math.floor(stock),
    status: formData.get("active") === "on" ? "active" : "draft",
  }).eq("id", String(formData.get("id")));
  revalidatePath("/admin/produtos");
  revalidatePath("/", "layout");
}

/** Promoção por % ou por preço, com data para acabar sozinha. */
export async function setPromo(formData: FormData) {
  await requireAdmin();
  const ids = formData.getAll("id").map(String).filter(Boolean);
  const category = String(formData.get("category") ?? "");
  const pct = Number(String(formData.get("pct") ?? "").replace(",", "."));
  const until = String(formData.get("until") ?? "");
  if (!(pct > 0 && pct < 90)) return;
  const sb = await supabaseServer();
  let q = sb.from("products").select("id, price");
  if (ids.length) q = q.in("id", ids);
  else if (category === "todos") q = q.eq("status", "active");
  else if (category) {
    const { data: cat } = await sb.from("categories").select("id").eq("slug", category).single();
    if (!cat) return;
    q = q.eq("category_id", cat.id);
  } else return;
  const { data: list } = await q;
  for (const p of list ?? []) {
    const promo = roundTo90(Number(p.price) * (1 - pct / 100));
    if (promo < Number(p.price)) {
      await sb.from("products").update({ promo_price: promo, promo_ends_at: until ? endOfDayBR(until) : null }).eq("id", p.id);
    }
  }
  revalidatePath("/admin/produtos");
  revalidatePath("/", "layout");
}

export async function clearPromo(formData: FormData) {
  await requireAdmin();
  const sb = await supabaseServer();
  const id = String(formData.get("id") ?? "");
  const q = sb.from("products").update({ promo_price: null, promo_ends_at: null });
  await (id === "todos" ? q.not("promo_price", "is", null) : q.eq("id", id));
  revalidatePath("/admin/produtos");
  revalidatePath("/", "layout");
}

export async function duplicateProduct(formData: FormData) {
  await requireAdmin();
  const sb = await supabaseServer();
  const { data: p } = await sb.from("products").select("*, product_private(cost, supplier, priority, notes)").eq("id", String(formData.get("id"))).single();
  if (!p) return;
  const { id: _id, created_at: _c, updated_at: _u, product_private, ...rest } = p;
  const suffix = Date.now().toString(36).slice(-4).toUpperCase();
  const { data: copy } = await sb.from("products").insert({ ...rest, name: `${p.name} (cópia)`, sku: `${p.sku}-${suffix}`, slug: `${p.slug}-${suffix.toLowerCase()}`, status: "draft", needs_review: true, featured: false }).select("id").single();
  const priv = Array.isArray(product_private) ? product_private[0] : product_private;
  if (copy && priv) await sb.from("product_private").insert({ product_id: copy.id, ...priv });
  if (copy) redirect(`/admin/produtos/${copy.id}`);
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();
  if (formData.get("confirm") !== "on") redirect(`/admin/produtos/${formData.get("id")}?erro=confirmar`);
  const sb = await supabaseServer();
  // pedidos antigos guardam nome, preço e foto do item, então o histórico não se perde
  await sb.from("products").delete().eq("id", String(formData.get("id")));
  revalidatePath("/", "layout");
  redirect("/admin/produtos?ok=excluido");
}

// ── Nota fiscal do pedido ──────────────────────────────────────
export async function saveInvoice(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const key = String(formData.get("invoice_key") ?? "").replace(/\D/g, "");
  const url = String(formData.get("invoice_url") ?? "").trim();
  if (key && key.length !== 44) redirect(`/admin/pedidos/${id}?erro=chave`);
  if (url && !/^https:\/\//.test(url)) redirect(`/admin/pedidos/${id}?erro=url`);
  const number = String(formData.get("invoice_number") ?? "").trim() || null;
  const sb = await supabaseServer();
  await sb.from("orders").update({ invoice_number: number, invoice_key: key || null, invoice_url: url || null, invoiced_at: number || key ? new Date().toISOString() : null }).eq("id", id);
  revalidatePath(`/admin/pedidos/${id}`);
  redirect(`/admin/pedidos/${id}?ok=1`);
}

export async function updateReturn(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000) || null;
  if (!["aberta", "em_andamento", "aprovada", "recusada", "concluida"].includes(status)) return;
  const sb = await supabaseServer();
  const { data: r } = await sb.from("return_requests").update({ status, admin_note: note, updated_at: new Date().toISOString() }).eq("id", id).select("protocol, name, email").single();
  if (r && formData.get("notify") === "on") {
    await sendEmail(returnEmails.update({ protocol: Number(r.protocol), name: r.name, email: r.email, status, note }));
  }
  revalidatePath("/admin/trocas");
  redirect("/admin/trocas?ok=1");
}

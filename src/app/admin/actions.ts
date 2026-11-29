"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { sendEmail, orderEmails } from "@/lib/email";

// Toda ação do admin confere o papel no servidor E passa pelo RLS (is_admin) no banco.

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 70);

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

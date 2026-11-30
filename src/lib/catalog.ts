import "server-only";
import { cache } from "react";
import data from "@/data/catalog.json";
import { hasSupabase } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import type { Category, Product } from "@/lib/types";
import { effectivePrice } from "@/lib/pricing";

// ── Modo demonstração (sem Supabase): catálogo local ──────────────
const demoCategories: Category[] = data.categories.map((c) => ({ id: c.slug, ...c }));
const demoProducts: Product[] = data.products.map((p) => ({
  id: p.sku,
  sku: p.sku,
  slug: p.slug,
  name: p.name,
  description: p.description,
  category_id: p.category,
  category_slug: p.category,
  price: p.price,
  compare_at_price: p.compare_at_price,
  stock: p.stock,
  weight_g: p.weight_g,
  age_range: p.age,
  tags: p.tags,
  legal_note: p.legal_note,
  images: [p.image],
  status: "active",
  featured: p.featured,
  needs_review: true,
}));

const PRODUCT_COLS =
  "id, sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, created_at, promo_price, promo_ends_at, ncm, origin, categories(slug)";

type Row = Omit<Product, "category_slug" | "price" | "compare_at_price"> & {
  price: number | string;
  compare_at_price: number | string | null;
  promo_price: number | string | null;
  promo_ends_at: string | null;
  categories: { slug: string } | { slug: string }[] | null;
};
const fromRow = ({ promo_price, ...r }: Row): Product => {
  const eff = effectivePrice({ price: r.price, promo_price, promo_ends_at: r.promo_ends_at });
  const compare = r.compare_at_price === null ? null : Number(r.compare_at_price);
  return {
    ...r,
    price: eff.price,
    // em promoção, o "de" mostra o maior entre o preço normal e o preço de varejo cadastrado
    compare_at_price: eff.onPromo ? Math.max(eff.regular, compare ?? 0) : compare,
    regular_price: eff.regular,
    promo_ends_at: eff.onPromo ? r.promo_ends_at : null,
    category_slug: Array.isArray(r.categories) ? r.categories[0]?.slug : r.categories?.slug,
  };
};

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!hasSupabase) return demoCategories;
  const sb = await supabaseServer();
  const { data: rows } = await sb.from("categories").select("id, slug, name, icon, description, position").order("position");
  return rows ?? [];
});

export type ProductQuery = {
  category?: string;
  tag?: string;
  q?: string;
  featured?: boolean;
  onSale?: boolean;
  sort?: "relevancia" | "menor-preco" | "maior-preco" | "novidades" | "desconto";
  min?: number;
  max?: number;
  limit?: number;
  ids?: string[];
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export async function getProducts(q: ProductQuery = {}): Promise<Product[]> {
  let list: Product[];
  if (!hasSupabase) {
    list = demoProducts.slice();
  } else {
    const sb = await supabaseServer();
    let query = sb.from("products").select(PRODUCT_COLS).eq("status", "active");
    if (q.ids?.length) query = query.in("id", q.ids);
    const { data: rows, error } = await query.limit(500);
    if (error) throw new Error(error.message);
    list = ((rows ?? []) as unknown as Row[]).map(fromRow);
  }

  if (q.ids?.length && !hasSupabase) list = list.filter((p) => q.ids!.includes(p.id));
  if (q.category) list = list.filter((p) => p.category_slug === q.category);
  if (q.tag) list = list.filter((p) => p.tags.includes(q.tag!));
  if (q.featured) list = list.filter((p) => p.featured);
  if (q.onSale) list = list.filter((p) => p.compare_at_price && p.compare_at_price > p.price);
  if (q.min !== undefined) list = list.filter((p) => p.price >= q.min!);
  if (q.max !== undefined) list = list.filter((p) => p.price <= q.max!);
  if (q.q) {
    const terms = norm(q.q).split(/\s+/).filter(Boolean);
    list = list.filter((p) => {
      const hay = norm(`${p.name} ${p.description} ${p.tags.join(" ")} ${p.category_slug ?? ""}`);
      return terms.every((t) => hay.includes(t));
    });
  }

  const off = (p: Product) => (p.compare_at_price ? 1 - p.price / p.compare_at_price : 0);
  switch (q.sort) {
    case "menor-preco": list.sort((a, b) => a.price - b.price); break;
    case "maior-preco": list.sort((a, b) => b.price - a.price); break;
    case "novidades": list.sort((a, b) => (b.created_at ?? b.sku).localeCompare(a.created_at ?? a.sku)); break;
    case "desconto": list.sort((a, b) => off(b) - off(a)); break;
    default: list.sort((a, b) => Number(b.featured) - Number(a.featured) || (b.stock > 0 ? 1 : 0) - (a.stock > 0 ? 1 : 0));
  }
  return q.limit ? list.slice(0, q.limit) : list;
}

export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  if (!hasSupabase) return demoProducts.find((p) => p.slug === slug) ?? null;
  const sb = await supabaseServer();
  const { data: row } = await sb.from("products").select(PRODUCT_COLS).eq("slug", slug).eq("status", "active").maybeSingle();
  return row ? fromRow(row as unknown as Row) : null;
});

export async function getPublicSetting<T>(key: string, fallback: T): Promise<T> {
  if (!hasSupabase) return fallback;
  const sb = await supabaseServer();
  const { data: row } = await sb.from("settings").select("value").eq("key", key).eq("is_public", true).maybeSingle();
  return (row?.value as T) ?? fallback;
}

export type GoalSetting = { enabled: boolean; title: string; target: number; current: number; message: string };
export type StoreSetting = {
  name: string; tagline: string; whatsapp: string; instagram: string; email: string; responsible: string;
  /** CNPJ ou, enquanto não houver MEI, CPF do responsável (Decreto 7.962/2013, art. 2º, I) */
  cnpj: string;
  /** razão social ou nome completo do fornecedor */
  legal_name?: string;
  /** endereço físico completo (Decreto 7.962/2013, art. 2º, II) */
  address?: string;
};
export type AnnouncementSetting = { enabled: boolean; text: string };

export const DEFAULT_GOAL: GoalSetting = { enabled: true, title: "Rumo ao PS5", target: 4500, current: 0, message: "Cada compra ajuda o Davi a chegar no sonho dele!" };
export const DEFAULT_STORE: StoreSetting = { name: "Lojão do Davi", tagline: "Brinquedos, games, esporte, squish e muito mais!", whatsapp: "", instagram: "", email: "", responsible: "", cnpj: "", legal_name: "", address: "" };
export const DEFAULT_ANNOUNCEMENT: AnnouncementSetting = { enabled: true, text: "🎁 Kits prontos para presentear · Frete grátis acima de R$ 300" };

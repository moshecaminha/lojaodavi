import { notFound } from "next/navigation";
import { supabaseService } from "@/lib/supabase/admin";
import { RestoreCart } from "./RestoreCart";

export const dynamic = "force-dynamic";
export const metadata = { title: "Seu carrinho", robots: { index: false } };

// Link do e-mail de carrinho abandonado: devolve os itens ao carrinho e abre o checkout.
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(t)) notFound();
  const sb = supabaseService();
  const { data: cart } = await sb.from("abandoned_carts").select("items").eq("token", t).maybeSingle();
  if (!cart) notFound();
  const lines = (cart.items as { productId: string; quantity: number }[]) ?? [];
  const { data: prods } = await sb.from("products").select("id, slug, name, price, promo_price, promo_ends_at, images, weight_g, stock, status").in("id", lines.map((l) => l.productId));
  const now = Date.now();
  const items = lines.flatMap((l) => {
    const p = prods?.find((x) => x.id === l.productId && x.status === "active" && x.stock > 0);
    if (!p) return [];
    const promo = p.promo_price && (!p.promo_ends_at || new Date(p.promo_ends_at).getTime() > now) && Number(p.promo_price) < Number(p.price);
    return [{ productId: p.id, slug: p.slug, name: p.name, price: Number(promo ? p.promo_price : p.price), image: p.images?.[0] ?? "", weight_g: p.weight_g, stock: p.stock, quantity: Math.min(l.quantity, p.stock) }];
  });
  return <RestoreCart items={items} />;
}

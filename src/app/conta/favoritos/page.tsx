import { supabaseServer } from "@/lib/supabase/server";
import { getProducts } from "@/lib/catalog";
import { ProductGrid } from "@/components/ProductCard";

export const metadata = { title: "Favoritos" };

export default async function Page() {
  const sb = await supabaseServer();
  const { data } = await sb.from("favorites").select("product_id");
  const ids = (data ?? []).map((f) => f.product_id);
  const products = ids.length ? await getProducts({ ids }) : [];
  return (
    <div>
      <h1 className="mb-6 font-display text-3xl font-extrabold text-navy">Favoritos</h1>
      <ProductGrid products={products} empty="Toque em “Favoritar” na página de um produto para guardar aqui." />
    </div>
  );
}

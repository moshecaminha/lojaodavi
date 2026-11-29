import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ProductEditor } from "./ProductEditor";
import { deleteProduct } from "../../actions";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { id } = await params;
  const { erro } = await searchParams;
  const sb = await supabaseServer();
  const { data: cats } = await sb.from("categories").select("id, name").order("position");
  if (id === "novo") return <ProductEditor categories={cats ?? []} product={null} />;
  const { data: p } = await sb.from("products").select("*, product_private(cost, supplier, priority, notes)").eq("id", id).maybeSingle();
  if (!p) notFound();
  const priv = Array.isArray(p.product_private) ? p.product_private[0] : p.product_private;
  return (
    <div className="space-y-6">
      <ProductEditor categories={cats ?? []} product={{ ...p, ...(priv ?? {}) }} />
      <form action={deleteProduct} className="card flex flex-wrap items-center gap-3 border-2 border-red-100 p-5">
        <input type="hidden" name="id" value={p.id} />
        <p className="flex-1 text-sm"><b className="text-red-700">Excluir produto.</b> Some da loja na hora. Pedidos antigos continuam com nome, preço e foto do item. Para só esconder, desmarque “Na loja”.</p>
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="confirm" /> Tenho certeza</label>
        <button className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700">Excluir</button>
        {erro === "confirmar" && <p className="w-full text-sm font-bold text-red-700" role="alert">Marque “Tenho certeza” para excluir.</p>}
      </form>
    </div>
  );
}

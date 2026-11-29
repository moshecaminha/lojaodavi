import Image from "next/image";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { brl } from "@/lib/format";
import { approveProduct, approveAllProducts } from "../actions";

type SP = Promise<{ filtro?: string; q?: string }>;
const FILTERS = [["todos", "Todos"], ["validar", "A validar"], ["ativos", "Na loja"], ["rascunho", "Rascunhos"], ["estoque", "Estoque baixo"]];

export default async function Page({ searchParams }: { searchParams: SP }) {
  const { filtro = "todos", q = "" } = await searchParams;
  const sb = await supabaseServer();
  let query = sb.from("products").select("id, sku, slug, name, price, compare_at_price, stock, status, needs_review, featured, images, categories(name), product_private(cost)").order("sku");
  if (filtro === "validar") query = query.eq("needs_review", true);
  if (filtro === "ativos") query = query.eq("status", "active");
  if (filtro === "rascunho") query = query.eq("status", "draft");
  if (filtro === "estoque") query = query.lte("stock", 3);
  if (q) query = query.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
  const { data: rows } = await query;
  type Row = { id: string; sku: string; slug: string; name: string; price: number; stock: number; status: string; needs_review: boolean; featured: boolean; images: string[]; categories: { name: string } | null; product_private: { cost: number | null } | { cost: number | null }[] | null };
  const list = (rows ?? []) as unknown as Row[];
  const costOf = (r: Row) => Number((Array.isArray(r.product_private) ? r.product_private[0] : r.product_private)?.cost ?? 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">Produtos</h1>
        <div className="flex gap-2">
          {filtro === "validar" && list.length > 0 && <form action={approveAllProducts}><button className="btn-ghost py-2 text-sm">Validar todos da lista</button></form>}
          <Link href="/admin/produtos/novo" className="btn-sun py-2">Novo produto</Link>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([v, l]) => <Link key={v} href={`/admin/produtos?filtro=${v}`} className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${filtro === v ? "border-navy bg-navy text-white" : "border-navy/15 text-navy"}`}>{l}</Link>)}
        <form className="ml-auto"><input type="hidden" name="filtro" value={filtro} /><input name="q" defaultValue={q} placeholder="Buscar pelo nome" className="input py-1.5" /></form>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-navy-100/60 text-left text-navy"><tr><th className="p-3">Produto</th><th>Categoria</th><th className="text-right">Custo</th><th className="text-right">Preço</th><th className="text-right">Margem</th><th className="text-right">Estoque</th><th className="p-3">Situação</th><th></th></tr></thead>
          <tbody>
            {list.map((p) => {
              const cost = costOf(p);
              const margin = p.price ? Math.round(((p.price - cost) / p.price) * 100) : 0;
              return (
                <tr key={p.id} className="border-t align-middle">
                  <td className="p-3"><div className="flex items-center gap-3"><Image src={p.images[0] || "/brand/davi.png"} alt="" width={40} height={40} className="rounded-lg bg-navy-100/50" /><div><Link href={`/admin/produtos/${p.id}`} className="font-bold hover:underline">{p.name}</Link><p className="text-xs text-ink/60">{p.sku}{p.featured ? " · destaque" : ""}</p></div></div></td>
                  <td>{p.categories?.name ?? "—"}</td>
                  <td className="text-right">{cost ? brl(cost) : "—"}</td>
                  <td className="text-right font-bold">{brl(p.price)}</td>
                  <td className={`text-right ${margin < 30 ? "text-red-700" : "text-green-700"}`}>{cost ? `${margin}%` : "—"}</td>
                  <td className={`text-right font-bold ${p.stock <= 3 ? "text-red-700" : ""}`}>{p.stock}</td>
                  <td className="p-3"><span className={`chip ${p.status === "active" ? "bg-green-100 text-green-800" : p.status === "draft" ? "bg-gray-100" : "bg-red-100 text-red-800"}`}>{p.status === "active" ? "Na loja" : p.status === "draft" ? "Rascunho" : "Arquivado"}</span>{p.needs_review && <span className="chip ml-1 bg-sun-100 text-ink">A validar</span>}</td>
                  <td className="pr-3 text-right">
                    {p.needs_review ? (
                      <form action={approveProduct}><input type="hidden" name="id" value={p.id} /><button className="rounded-full bg-green-600 px-3 py-1 text-xs font-bold text-white hover:bg-green-700">Validar</button></form>
                    ) : <Link href={`/produto/${p.slug}`} target="_blank" className="text-xs font-bold text-navy-600 hover:underline">Ver na loja</Link>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <p className="p-8 text-center text-ink/60">Nenhum produto neste filtro.</p>}
      </div>
    </div>
  );
}

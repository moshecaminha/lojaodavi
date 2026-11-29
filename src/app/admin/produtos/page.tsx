import Image from "next/image";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { brl, dateTimeBR } from "@/lib/format";
import { effectivePrice } from "@/lib/pricing";
import { buyPath } from "@/lib/buy-links";
import { approveProduct, approveAllProducts, quickUpdateProduct, setPromo, clearPromo, duplicateProduct } from "../actions";

type SP = Promise<{ filtro?: string; q?: string; cat?: string; ok?: string }>;
const FILTERS = [["todos", "Todos"], ["validar", "A validar"], ["ativos", "Na loja"], ["rascunho", "Escondidos"], ["promocao", "Em promoção"], ["estoque", "Estoque baixo"]];

// custos por venda usados no cálculo da margem (mesmos da precificação)
const FEE = 0.0499, TAX = 0.04, PACK = 3, NF = 0.5;
const netMargin = (price: number, cost: number) => (price ? (price * (1 - FEE - TAX) - cost - PACK - NF) / price : 0);

type Row = {
  id: string; sku: string; slug: string; name: string; price: number; compare_at_price: number | null; stock: number; status: string;
  needs_review: boolean; featured: boolean; images: string[]; promo_price: number | null; promo_ends_at: string | null; ncm: string | null;
  categories: { name: string; slug: string } | null; product_private: { cost: number | null } | { cost: number | null }[] | null;
};

export default async function Page({ searchParams }: { searchParams: SP }) {
  const { filtro = "todos", q = "", cat = "", ok } = await searchParams;
  const sb = await supabaseServer();
  const { data: cats } = await sb.from("categories").select("slug, name").order("position");
  let query = sb.from("products").select("id, sku, slug, name, price, compare_at_price, stock, status, needs_review, featured, images, promo_price, promo_ends_at, ncm, categories(name, slug), product_private(cost)").order("sku");
  if (filtro === "validar") query = query.eq("needs_review", true);
  if (filtro === "ativos") query = query.eq("status", "active");
  if (filtro === "rascunho") query = query.neq("status", "active");
  if (filtro === "promocao") query = query.not("promo_price", "is", null);
  if (filtro === "estoque") query = query.lte("stock", 3);
  if (q) query = query.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
  const { data: rows } = await query;
  let list = (rows ?? []) as unknown as Row[];
  if (cat) list = list.filter((r) => r.categories?.slug === cat);
  const costOf = (r: Row) => Number((Array.isArray(r.product_private) ? r.product_private[0] : r.product_private)?.cost ?? 0);
  const pill = (on: boolean) => `rounded-full border-2 px-3 py-1 text-sm font-bold ${on ? "border-navy bg-navy text-white" : "border-navy/15 text-navy"}`;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">Produtos</h1>
        <div className="flex gap-2">
          {filtro === "validar" && list.length > 0 && <form action={approveAllProducts}><button className="btn-ghost py-2 text-sm">Validar todos da lista</button></form>}
          <Link href="/admin/produtos/novo" className="btn-sun py-2">+ Novo produto</Link>
        </div>
      </div>
      {ok === "excluido" && <p className="rounded-xl bg-green-50 p-3 font-bold text-green-800" role="status">Produto excluído.</p>}

      {/* Promoção em massa */}
      <form action={setPromo} className="card flex flex-wrap items-end gap-3 p-4">
        <p className="w-full font-display text-lg font-extrabold text-navy">Promoção rápida</p>
        <div><label className="label" htmlFor="bulk-cat">Em quais produtos</label>
          <select id="bulk-cat" name="category" className="input" defaultValue="todos" required>
            <option value="todos">Todos da loja</option>
            {cats?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select></div>
        <div><label className="label" htmlFor="bulk-pct">Desconto (%)</label><input id="bulk-pct" name="pct" type="number" min={1} max={80} required className="input w-28" placeholder="15" /></div>
        <div><label className="label" htmlFor="bulk-until">Até o dia (opcional)</label><input id="bulk-until" name="until" type="date" min={today} className="input" /></div>
        <button className="btn-sun">Aplicar promoção</button>
        <p className="w-full text-xs text-ink/60">O preço com desconto termina em ,90 e a promoção acaba sozinha na data escolhida. O preço normal fica guardado.</p>
      </form>
      <form action={clearPromo} className="-mt-2 text-right"><input type="hidden" name="id" value="todos" /><button className="text-sm font-bold text-red-700 hover:underline">Encerrar todas as promoções</button></form>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([v, l]) => <Link key={v} href={`/admin/produtos?filtro=${v}${cat ? `&cat=${cat}` : ""}`} className={pill(filtro === v)}>{l}</Link>)}
        <form className="ml-auto flex gap-2">
          <input type="hidden" name="filtro" value={filtro} />
          <select name="cat" defaultValue={cat} className="input py-1.5" aria-label="Categoria"><option value="">Todas as categorias</option>{cats?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
          <input name="q" defaultValue={q} placeholder="Buscar pelo nome" className="input py-1.5" />
          <button className="btn-navy py-1.5 text-sm">Filtrar</button>
        </form>
      </div>
      <p className="text-sm text-ink/60">{list.length} produtos. Mude preço, preço “de”, estoque ou visibilidade direto na linha e clique em Salvar.</p>

      <ul className="space-y-3">
        {list.map((p) => {
          const cost = costOf(p);
          const eff = effectivePrice(p);
          const m = Math.round(netMargin(eff.price, cost) * 100);
          return (
            <li key={p.id} className="card p-3">
              <div className="flex flex-wrap items-start gap-3">
                <Image src={p.images[0] || "/brand/davi.png"} alt="" width={64} height={64} className="rounded-xl bg-navy-100/50" />
                <div className="min-w-[12rem] flex-1">
                  <Link href={`/admin/produtos/${p.id}`} className="font-bold hover:underline">{p.name}</Link>
                  <p className="text-xs text-ink/60">{p.sku} · {p.categories?.name ?? "sem categoria"} · NCM {p.ncm ?? "—"}{p.featured ? " · destaque" : ""}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {p.needs_review && <span className="chip bg-sun-100 text-ink">A validar</span>}
                    {p.status !== "active" && <span className="chip bg-gray-100">Escondido</span>}
                    {eff.onPromo && <span className="chip bg-green-100 text-green-800">Promoção {brl(eff.price)}{p.promo_ends_at ? ` até ${dateTimeBR(p.promo_ends_at).slice(0, 5)}` : ""}</span>}
                    <span className={`chip ${m < 30 ? "bg-red-100 text-red-800" : "bg-navy-100 text-navy"}`}>Custo {cost ? brl(cost) : "—"} · margem {cost ? `${m}%` : "—"}</span>
                  </div>
                </div>
                <form action={quickUpdateProduct} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <div><label className="text-xs font-bold text-navy" htmlFor={`pr-${p.id}`}>Preço</label><input id={`pr-${p.id}`} name="price" defaultValue={Number(p.price).toFixed(2).replace(".", ",")} inputMode="decimal" className="input w-24 py-1.5" /></div>
                  <div><label className="text-xs font-bold text-navy" htmlFor={`de-${p.id}`}>Preço “de”</label><input id={`de-${p.id}`} name="compare_at_price" defaultValue={p.compare_at_price ? Number(p.compare_at_price).toFixed(2).replace(".", ",") : ""} inputMode="decimal" className="input w-24 py-1.5" /></div>
                  <div><label className="text-xs font-bold text-navy" htmlFor={`st-${p.id}`}>Estoque</label><input id={`st-${p.id}`} name="stock" type="number" min={0} defaultValue={p.stock} className="input w-20 py-1.5" /></div>
                  <label className="flex items-center gap-1 pb-2 text-sm font-bold"><input type="checkbox" name="active" defaultChecked={p.status === "active"} /> Na loja</label>
                  <button className="btn-navy py-1.5 text-sm">Salvar</button>
                </form>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 border-t pt-2 text-sm">
                <form action={setPromo} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <span className="font-bold text-navy">Promoção:</span>
                  <input name="pct" type="number" min={1} max={80} placeholder="%" aria-label="Desconto em %" className="input w-20 py-1" required />
                  <input name="until" type="date" min={today} aria-label="Até o dia" className="input w-40 py-1" />
                  <button className="rounded-full bg-green-600 px-3 py-1 text-xs font-bold text-white hover:bg-green-700">Aplicar</button>
                </form>
                {eff.onPromo && <form action={clearPromo}><input type="hidden" name="id" value={p.id} /><button className="text-xs font-bold text-red-700 hover:underline">Tirar promoção</button></form>}
                <span className="ml-auto flex items-center gap-3">
                  {p.needs_review && <form action={approveProduct}><input type="hidden" name="id" value={p.id} /><button className="text-xs font-bold text-green-700 hover:underline">Validar</button></form>}
                  <form action={duplicateProduct}><input type="hidden" name="id" value={p.id} /><button className="text-xs font-bold text-navy-600 hover:underline">Duplicar</button></form>
                  <Link href={`/admin/produtos/${p.id}`} className="text-xs font-bold text-navy-600 hover:underline">Editar tudo</Link>
                  <Link href={`/produto/${p.slug}`} target="_blank" className="text-xs font-bold text-navy-600 hover:underline">Ver na loja</Link>
                  <Link href={buyPath(p.slug)} target="_blank" title="Link para mandar no WhatsApp/Instagram: abre o pagamento com o produto já no carrinho" className="text-xs font-bold text-green-700 hover:underline">Link de pagamento</Link>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="card p-8 text-center text-ink/60">Nenhum produto neste filtro.</p>}
    </div>
  );
}

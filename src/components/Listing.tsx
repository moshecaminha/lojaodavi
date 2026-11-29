import Link from "next/link";
import { getProducts, type ProductQuery } from "@/lib/catalog";
import { ProductGrid } from "@/components/ProductCard";
import { PromoBanner } from "@/components/PromoBanner";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const SORTS: [NonNullable<ProductQuery["sort"]>, string][] = [
  ["relevancia", "Mais relevantes"],
  ["menor-preco", "Menor preço"],
  ["maior-preco", "Maior preço"],
  ["desconto", "Maior desconto"],
  ["novidades", "Novidades"],
];
const PRICES: [string, string, number | undefined, number | undefined][] = [
  ["ate-30", "Até R$ 30", undefined, 30],
  ["ate-50", "Até R$ 50", undefined, 50],
  ["50-100", "R$ 50 a R$ 100", 50, 100],
  ["100-150", "R$ 100 a R$ 150", 100, 150],
  ["acima-150", "Acima de R$ 150", 150, undefined],
];

export async function Listing({
  basePath,
  title,
  description,
  base,
  searchParams,
  subfilters,
}: {
  basePath: string;
  title: string;
  description?: string;
  base: ProductQuery;
  searchParams: SP;
  subfilters?: [string, string][];
}) {
  const sort = (one(searchParams.ordem) as ProductQuery["sort"]) || "relevancia";
  const faixa = one(searchParams.preco);
  const tag = one(searchParams.tipo);
  const price = PRICES.find((p) => p[0] === faixa);
  const products = await getProducts({ ...base, sort, tag: tag || base.tag, min: price?.[2], max: price?.[3] });

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const cur: Record<string, string | undefined> = { q: one(searchParams.q), ordem: sort === "relevancia" ? undefined : sort, preco: faixa, tipo: tag, ...patch };
    Object.entries(cur).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const pill = (active: boolean) => `rounded-full border-2 px-3 py-1 text-sm font-bold ${active ? "border-navy bg-navy text-white" : "border-navy/15 text-navy hover:border-navy/40"}`;

  return (
    <div className="container-page py-8">
      <nav className="mb-2 text-sm text-ink/60" aria-label="Você está em"><Link href="/" className="hover:underline">Início</Link> / <span>{title}</span></nav>
      <h1 className="font-display text-4xl font-extrabold text-navy">{title}</h1>
      {description && <p className="mt-1 max-w-2xl text-ink/70">{description}</p>}

      <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
        {subfilters && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-bold text-ink/60">Tipo:</span>
            <Link href={href({ tipo: undefined })} className={pill(!tag)}>Todos</Link>
            {subfilters.map(([v, l]) => <Link key={v} href={href({ tipo: v })} className={pill(tag === v)}>{l}</Link>)}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-bold text-ink/60">Preço:</span>
          <Link href={href({ preco: undefined })} className={pill(!faixa)}>Todos</Link>
          {PRICES.map(([v, l]) => <Link key={v} href={href({ preco: v })} className={pill(faixa === v)}>{l}</Link>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-bold text-ink/60">Ordenar:</span>
          {SORTS.map(([v, l]) => <Link key={v} href={href({ ordem: v === "relevancia" ? undefined : v })} className={pill(sort === v)}>{l}</Link>)}
        </div>
      </div>

      <p className="my-4 text-sm font-bold text-ink/60" aria-live="polite">{products.length} {products.length === 1 ? "produto" : "produtos"}</p>
      <ProductGrid
        products={products.slice(0, 10)}
        empty={<><p className="font-bold text-navy">Nada por aqui com esses filtros.</p><Link href={basePath} className="btn-sun mt-3">Limpar filtros</Link></>}
      />
      {/* banner da campanha no meio da lista (ou no fim, se a lista for curta) */}
      {products.length > 0 && <PromoBanner kind={base.category === "squish-e-pelucias" ? "renas" : "gel"} className="my-8" />}
      {products.length > 10 && <ProductGrid products={products.slice(10)} />}
    </div>
  );
}

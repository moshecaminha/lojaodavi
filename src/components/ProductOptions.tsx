import Link from "next/link";
import { brl } from "@/lib/format";
import type { Product } from "@/lib/types";

// Mesma linha vendida de jeitos diferentes (ex.: 1 unidade ou caixa com 6). Os produtos se ligam pela tag "opcao:<grupo>".
const unitsOf = (p: Product) => Number(/(\d+)\s*(renas|unidades|und)/i.exec(p.name)?.[1] ?? 1);

export function ProductOptions({ current, options }: { current: Product; options: Product[] }) {
  if (options.length < 2) return null;
  const sorted = [...options].sort((a, b) => a.price - b.price);
  const base = sorted[0].price / unitsOf(sorted[0]);
  return (
    <fieldset>
      <legend className="mb-2 font-bold text-navy">Escolha como quer levar</legend>
      <div className="grid grid-cols-2 gap-3">
        {sorted.map((o) => {
          const n = unitsOf(o), each = o.price / n, save = Math.round(base * n - o.price);
          const on = o.id === current.id;
          return (
            <Link key={o.id} href={`/produto/${o.slug}`} aria-current={on ? "page" : undefined}
              className={`rounded-2xl border-[3px] p-3 transition-colors ${on ? "border-navy bg-navy-100/50" : "border-navy/15 bg-white hover:border-navy/40"}`}>
              <span className="block font-display text-lg font-extrabold leading-tight text-navy">{n === 1 ? "1 unidade" : `Caixa com ${n}`}</span>
              <span className="block text-xl font-extrabold">{brl(o.price)}</span>
              <span className="block text-sm text-ink/70">{n > 1 ? `${brl(each)} cada` : "avulso"}</span>
              {save > 0 && <span className="chip mt-1 bg-green-100 text-green-800">Economize {brl(save)}</span>}
            </Link>
          );
        })}
      </div>
    </fieldset>
  );
}

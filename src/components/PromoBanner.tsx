import Image from "next/image";
import Link from "next/link";
import { buyPath } from "@/lib/buy-links";

// Banners da campanha espalhados pelo site. Cada um leva direto para o produto ou para o pagamento imediato.
type Kind = "renas" | "gel" | "frete";

const CAIXA = "caixa-christmas-squishy-bun-com-6-renas";
const GEL = "kit-3-mini-squish-bola-de-gel-transparente";

export function PromoBanner({ kind, className = "" }: { kind: Kind; className?: string }) {
  if (kind === "renas") {
    return (
      <aside className={`relative overflow-hidden rounded-3xl bg-[#B3122E] text-white ${className}`} aria-label="Caixa de Natal com 6 renas squish">
        <div className="grid items-center gap-4 p-5 sm:grid-cols-[1fr_auto] md:p-8">
          <div className="min-w-0">
            <p className="font-display text-3xl font-extrabold leading-tight md:text-4xl">Uma rena squish para cada amigo</p>
            <p className="mt-2 text-white/90">Avulsa por R$ 49,00 ou a caixa com 6 por <b className="text-sun">R$ 239,00</b>: sai a R$ 39,83 cada.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={buyPath(CAIXA)} className="btn-sun px-5 py-2.5">Comprar a caixa agora</Link>
              <Link href={`/produto/${CAIXA}`} className="btn border-2 border-white/50 px-5 py-2.5 text-white hover:border-white">Ver opções</Link>
            </div>
          </div>
          <Image src={`/produtos/${CAIXA}.webp`} alt="" width={240} height={240} className="mx-auto h-44 w-44 rotate-3 rounded-2xl border-[6px] border-white object-cover shadow-pop md:h-52 md:w-52" />
        </div>
      </aside>
    );
  }
  if (kind === "gel") {
    return (
      <aside className={`relative overflow-hidden rounded-3xl bg-[#DFF3FF] text-navy ${className}`} aria-label="Kit 3 mini squish por R$ 19,90">
        <div className="grid items-center gap-4 p-5 sm:grid-cols-[auto_1fr] md:p-8">
          <Image src={`/produtos/${GEL}.webp`} alt="" width={220} height={220} className="mx-auto h-40 w-40 -rotate-3 rounded-2xl border-[6px] border-white object-cover shadow-pop md:h-48 md:w-48" />
          <div className="min-w-0">
            <p className="font-display text-3xl font-extrabold leading-tight md:text-4xl">3 mini squish de gel por R$ 19,90</p>
            <p className="mt-2 text-navy/80">A bolinha geladinha que estica e volta devagar. O presente mais barato do Lojão.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={buyPath(GEL)} className="btn-navy px-5 py-2.5">Comprar agora</Link>
              <Link href="/categoria/squish-e-pelucias?ordem=menor-preco" className="btn-ghost bg-white px-5 py-2.5">Ver todos os squishes</Link>
            </div>
          </div>
        </div>
      </aside>
    );
  }
  return (
    <aside className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-navy p-5 text-white md:p-7 ${className}`} aria-label="Frete grátis">
      <div className="min-w-0">
        <p className="font-display text-2xl font-extrabold leading-tight md:text-3xl">Frete grátis acima de R$ 300</p>
        <p className="text-white/80">Na Grande Recife a entrega sai a partir de R$ 4,90. Para o resto do Brasil, Correios. Parcele em até 10x ou pague no Pix.</p>
      </div>
      <Link href="/categoria/kits-presentes" className="btn-sun px-5 py-2.5">Montar meu presente</Link>
    </aside>
  );
}

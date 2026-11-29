import Image from "next/image";
import Link from "next/link";
import { buyPath } from "@/lib/buy-links";

// Banner da campanha de Natal (aparece até 25/12; depois a home volta ao banner normal).
export const NATAL_ATE = new Date("2026-12-25T23:59:59-03:00");
export const isNatal = (now = new Date()) => now <= NATAL_ATE;

const FOTOS = [
  { src: "/produtos/caixa-christmas-squishy-bun-com-6-renas.webp", slug: "caixa-christmas-squishy-bun-com-6-renas", preco: "R$ 239,00", nota: "caixa com 6 · ou R$ 49 avulsa", rot: "-rotate-3", pos: "col-span-2" },
  { src: "/produtos/kit-3-mini-squish-bola-de-gel-transparente.webp", slug: "kit-3-mini-squish-bola-de-gel-transparente", preco: "R$ 19,90", nota: "kit com 3", rot: "rotate-2", pos: "" },
  { src: "/produtos/squish-cubo-de-gelo-elastico-com-glitter.webp", slug: "squish-cubo-de-gelo-elastico-com-glitter", preco: "R$ 29,90", nota: "estica e volta", rot: "-rotate-2", pos: "" },
];

function Floco({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M20 3v34M5.3 11.5l29.4 17M5.3 28.5l29.4-17" />
        <path d="M15 6l5 5 5-5M15 34l5-5 5 5" />
      </g>
    </svg>
  );
}

export function NatalHero() {
  return (
    <section className="relative overflow-hidden bg-[#B3122E] text-white" aria-label="Natal do Lojão">
      {/* faixa de laço amarelo + flocos */}
      <div className="absolute inset-y-0 left-[58%] hidden w-10 bg-sun/90 md:block" aria-hidden />
      <Floco className="absolute left-[6%] top-6 hidden h-8 w-8 text-white/30 md:block" />
      <Floco className="absolute left-[44%] top-12 hidden h-5 w-5 text-white/25 md:block" />
      <Floco className="absolute bottom-10 left-[30%] hidden h-6 w-6 text-white/20 md:block" />
      <Floco className="absolute right-[4%] top-8 h-10 w-10 text-white/25" />
      <div className="absolute -bottom-10 left-0 h-20 w-full rounded-[50%] bg-white/95" aria-hidden />

      <div className="container-page relative grid items-center gap-8 pb-20 pt-8 md:grid-cols-[1.05fr_1fr] md:pb-24 md:pt-12">
        <div className="text-center md:text-left">
          <div className="mb-4 inline-flex items-center gap-3 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4">
            <Image src="/brand/davi.png" alt="" width={40} height={40} className="h-10 w-10 rounded-full border-2 border-sun object-cover" />
            <span className="font-bold">O Davi escolheu os presentes deste Natal</span>
          </div>
          <h1 className="font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-tight md:text-6xl">
            Natal do Lojão
          </h1>
          <p className="mt-2 font-display text-2xl font-extrabold leading-tight text-sun md:text-[2.1rem]">
            Squish a partir de R$&nbsp;19,90
          </p>
          <p className="mx-auto mt-3 max-w-md text-lg text-white/90 md:mx-0">
            Bola de gel, cubo que estica e a rena squish de Natal, avulsa ou na caixa com 6. Frete grátis acima de R$&nbsp;300.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link href="#squish" className="btn-sun px-6 py-3 text-lg">Ver os squishes</Link>
            <Link href={buyPath("caixa-christmas-squishy-bun-com-6-renas")} className="btn border-2 border-white/60 px-6 py-3 text-lg text-white hover:border-white">Comprar a caixa de renas</Link>
          </div>
        </div>

        <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-4">
          {FOTOS.map((f) => (
            <Link key={f.slug} href={`/produto/${f.slug}`} className={`${f.pos} ${f.rot} group relative block rounded-2xl bg-white p-2 shadow-pop transition-transform hover:rotate-0`}>
              <Image src={f.src} alt="" width={f.pos ? 440 : 220} height={f.pos ? 440 : 220} priority className={`w-full rounded-xl object-cover ${f.pos ? "aspect-[16/10]" : "aspect-square"}`} />
              <span className="absolute -right-2 -top-3 rotate-6 rounded-xl bg-sun px-2.5 py-1 text-center font-display font-extrabold leading-none text-navy shadow-card">
                <span className="block text-lg">{f.preco}</span>
                <span className="block text-[11px] font-bold">{f.nota}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

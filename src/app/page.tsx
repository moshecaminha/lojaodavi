import Image from "next/image";
import Link from "next/link";
import { getCategories, getProducts, getPublicSetting, DEFAULT_GOAL, type GoalSetting } from "@/lib/catalog";
import { CategoryIcon } from "@/components/Icons";
import { ProductGrid } from "@/components/ProductCard";
import { TrustBar } from "@/components/TrustBar";
import { GoalBar } from "@/components/GoalBar";
import { NewsletterForm } from "@/components/NewsletterForm";
import { NatalHero, isNatal } from "@/components/NatalHero";
import { PromoBanner } from "@/components/PromoBanner";

export const revalidate = 60;

const KITS = [
  { slug: "kit-presente-craque-do-lojao", title: "Kit Craque do Lojão", text: "Bola, corda e garrafinha", bg: "bg-[#1E7A3C]", img: "/produtos/kit-presente-craque-do-lojao.webp" },
  { slug: "kit-presente-squish-box", title: "Squish Box", text: "3 squishies + taba", bg: "bg-[#B5408A]", img: "/produtos/kit-presente-squish-box.webp" },
  { slug: "kit-presente-setup-gamer", title: "Setup Gamer", text: "Suporte, capas e mousepad", bg: "bg-[#2A1F5C]", img: "/produtos/kit-presente-setup-gamer.webp" },
];

const HERO_ART = [
  "/produtos/bola-de-futebol-society-infantil.webp",
  "/produtos/kit-capa-de-silicone-grips-para-controle.webp",
  "/produtos/squish-pao-de-forma-gigante-18-cm.webp",
  "/produtos/cubo-magico-3x3-magnetico-speed.webp",
];

export default async function Home() {
  const [categories, featured, squish, gamer, goal] = await Promise.all([
    getCategories(),
    getProducts({ featured: true }),
    getProducts({ category: "squish-e-pelucias", tag: "squish", sort: "menor-preco" }),
    getProducts({ category: "games-e-acessorios", tag: "brinde", limit: 10 }),
    getPublicSetting<GoalSetting>("goal", DEFAULT_GOAL),
  ]);

  return (
    <>
      {/* HERO */}
      {isNatal() ? <NatalHero /> : <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute -bottom-24 -left-20 h-64 w-[140%] -rotate-3 bg-sun" aria-hidden />
        <div className="container-page relative grid items-center gap-6 pb-14 pt-8 md:grid-cols-[auto_1fr_1fr] md:pb-20 md:pt-10">
          <Image src="/brand/davi.png" alt="Davi, o dono do Lojão, fazendo joinha" width={220} height={220} priority className="mx-auto h-40 w-40 rounded-full border-[6px] border-sun object-cover md:h-56 md:w-56" />
          <div className="text-center md:text-left">
            <h1 className="font-display text-4xl font-extrabold leading-[1.05] md:text-5xl lg:text-6xl">
              Brinquedos, games, esporte, squish e muito mais!
            </h1>
            <p className="mt-3 text-lg text-white/85">Tudo escolhido e testado pelo Davi, com preço abaixo das grandes lojas.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link href="#destaques" className="btn-sun px-6 py-3 text-lg">Ver os destaques</Link>
              <Link href="/categoria/kits-presentes" className="btn border-2 border-white/40 px-6 py-3 text-lg text-white hover:border-white">Kits para presente</Link>
            </div>
          </div>
          <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-3" aria-hidden>
            {HERO_ART.map((src, i) => (
              <div key={src} className={`overflow-hidden rounded-3xl bg-white shadow-pop ${i % 2 ? "translate-y-6" : ""}`}>
                <Image src={src} alt="" width={200} height={200} className="h-full w-full" />
              </div>
            ))}
          </div>
        </div>
      </section>}

      {/* CATEGORIAS */}
      <section aria-label="Categorias" className="container-page -mt-8 relative z-10">
        <div className="grid grid-cols-4 gap-2 sm:gap-3 lg:grid-cols-8">
          {categories.map((c) => (
            <Link key={c.slug} href={`/categoria/${c.slug}`} className="card flex flex-col items-center gap-1.5 px-1 py-3 text-center text-[13px] font-extrabold leading-tight text-navy hover:-translate-y-0.5 hover:shadow-pop sm:text-sm">
              <CategoryIcon icon={c.icon} className="h-10 w-10 sm:h-12 sm:w-12" />
              {c.name}
            </Link>
          ))}
          <Link href="/datas-especiais" className="card flex flex-col items-center gap-1.5 px-1 py-3 text-center text-[13px] font-extrabold leading-tight text-navy hover:-translate-y-0.5 hover:shadow-pop sm:text-sm">
            <CategoryIcon icon="calendario" className="h-10 w-10 sm:h-12 sm:w-12" />
            Datas especiais
          </Link>
        </div>
      </section>

      {/* SQUISH: carro-chefe */}
      <section id="squish" className="mt-10 scroll-mt-6 bg-[#FDE2F1] py-10">
        <div className="container-page">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-3xl font-extrabold leading-tight text-navy md:text-4xl">Squish: a sensação do momento</h2>
              <p className="mt-1 text-navy/75">Aperta, estica e volta devagar. {squish.length} squishes, do kit de R$ 19,90 à caixa de Natal.</p>
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Faixas de preço">
              {[["Até R$ 30", "ate-30"], ["Até R$ 50", "ate-50"], ["R$ 50 a R$ 100", "50-100"]].map(([l, f]) => (
                <Link key={f} href={`/categoria/squish-e-pelucias?preco=${f}&ordem=menor-preco`} className="rounded-full border-2 border-navy/15 bg-white px-3 py-1 text-sm font-bold text-navy hover:border-navy/40">{l}</Link>
              ))}
            </div>
          </div>
          <ProductGrid products={squish.slice(0, 15)} />
          {squish.length > 15 && (
            <div className="mt-5 text-center"><Link href="/categoria/squish-e-pelucias?ordem=menor-preco" className="btn-navy px-6 py-3">Ver todos os {squish.length} squishes</Link></div>
          )}
        </div>
      </section>

      <div className="container-page mt-10"><PromoBanner kind="renas" /></div>

      {/* KITS */}
      <section aria-label="Kits presentes" className="container-page mt-8 grid gap-4 md:grid-cols-3">
        {KITS.map((k) => (
          <Link key={k.slug} href={`/produto/${k.slug}`} className={`${k.bg} group relative flex min-h-[170px] items-center overflow-hidden rounded-3xl p-5 text-white`}>
            <div className="relative z-10 max-w-[55%]">
              <p className="font-display text-3xl font-extrabold leading-none">{k.title}</p>
              <p className="mt-1 text-sm text-white/85">{k.text}</p>
              <span className="btn-sun mt-4 px-4 py-1.5 text-sm">Ver kit</span>
            </div>
            <Image src={k.img} alt="" width={180} height={180} className="absolute -right-4 bottom-0 h-44 w-44 rounded-full transition-transform group-hover:scale-105" />
          </Link>
        ))}
      </section>

      {/* META */}
      <section className="container-page mt-8"><GoalBar goal={goal} /></section>

      {/* DESTAQUES */}
      <section id="destaques" className="container-page mt-10 scroll-mt-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-3xl font-extrabold text-navy">Destaques da semana</h2>
          <Link href="/busca" className="font-bold text-navy-600 hover:underline">Ver todos</Link>
        </div>
        <ProductGrid products={featured.filter((p) => !p.tags.includes("squish")).slice(0, 10)} />
      </section>

      <div className="container-page mt-12"><PromoBanner kind="frete" /></div>

      {/* BRINDES GAMER */}
      <section className="container-page mt-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-3xl font-extrabold text-navy">Brindes gamer a partir de R$ 39,90</h2>
          <Link href="/categoria/games-e-acessorios" className="font-bold text-navy-600 hover:underline">Ver todos</Link>
        </div>
        <ProductGrid products={gamer} />
      </section>

      <div className="container-page mt-12"><PromoBanner kind="gel" /></div>

      {/* NEWSLETTER */}
      <section className="container-page mt-12">
        <div className="grid items-center gap-6 rounded-3xl bg-sun p-6 md:grid-cols-[1fr_1.2fr] md:p-10">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-navy">10% de desconto na primeira compra</h2>
            <p className="mt-2 text-navy/80">Cadastre seu e-mail e receba o cupom na hora, além dos lançamentos e promoções do Lojão.</p>
          </div>
          <NewsletterForm source="home" />
        </div>
      </section>

      <div className="mt-12"><TrustBar /></div>
    </>
  );
}

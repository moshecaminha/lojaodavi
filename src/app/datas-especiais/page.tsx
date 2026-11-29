import Link from "next/link";
import { getProducts } from "@/lib/catalog";
import { ProductGrid } from "@/components/ProductCard";

export const metadata = { title: "Datas especiais" };

const DATES = [
  { title: "Natal", when: "Dezembro", text: "Kits prontos, patinete, pebolim e setup gamer.", tag: "kit" },
  { title: "Aniversário", when: "O ano todo", text: "Presentes de R$ 39,90 a R$ 99,90 para festinha de colega.", max: 100 },
  { title: "Volta às aulas", when: "Fevereiro", text: "Squish, fidget e garrafinha para a mochila.", category: "squish-e-pelucias" },
  { title: "Dia das Crianças", when: "12 de outubro", text: "O maior dia do ano para brinquedos.", featured: true },
];

export default async function Page() {
  const [kits, cheap] = await Promise.all([getProducts({ tag: "kit" }), getProducts({ max: 60, sort: "menor-preco", limit: 10 })]);
  return (
    <div className="container-page py-8">
      <h1 className="font-display text-4xl font-extrabold text-navy">Datas especiais</h1>
      <p className="mt-1 text-ink/70">Presente certo para cada ocasião.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {DATES.map((d) => (
          <div key={d.title} className="card p-5">
            <p className="text-sm font-bold text-ink/60">{d.when}</p>
            <p className="font-display text-2xl font-extrabold text-navy">{d.title}</p>
            <p className="mt-1 text-sm">{d.text}</p>
          </div>
        ))}
      </div>
      <h2 className="mb-4 mt-10 font-display text-3xl font-extrabold text-navy">Kits prontos para presentear</h2>
      <ProductGrid products={kits} />
      <h2 className="mb-4 mt-10 font-display text-3xl font-extrabold text-navy">Lembrancinhas e presentes até R$ 60</h2>
      <ProductGrid products={cheap} />
      <div className="mt-8 text-center"><Link href="/busca" className="btn-navy">Ver todos os produtos</Link></div>
    </div>
  );
}

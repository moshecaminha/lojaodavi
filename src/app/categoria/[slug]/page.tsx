import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategories } from "@/lib/catalog";
import { Listing } from "@/components/Listing";

const SUB: Record<string, [string, string][]> = {
  "futebol-e-esportes": [["futebol", "Futebol"], ["tenis", "Tênis e beach tennis"], ["movimento", "Movimento"]],
  "ciencia-e-educacao": [["mini-empreendedor", "Mini empreendedor"], ["educativo", "Ciência"], ["criativo", "Criativo"]],
};

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCategories()).find((x) => x.slug === slug);
  return c ? { title: c.name, description: c.description ?? undefined } : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) notFound();
  return <Listing basePath={`/categoria/${slug}`} title={cat.name} description={cat.description ?? undefined} base={{ category: slug }} searchParams={await searchParams} subfilters={SUB[slug]} />;
}

import { Listing } from "@/components/Listing";

export const metadata = { title: "Buscar" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.slice(0, 80);
  return <Listing basePath="/busca" title={q ? `Resultados para "${q}"` : "Todos os produtos"} base={{ q }} searchParams={sp} />;
}

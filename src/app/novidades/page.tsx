import { Listing } from "@/components/Listing";
export const metadata = { title: "Novidades" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Listing basePath="/novidades" title="Novidades" description="Os lançamentos mais recentes do Lojão." base={{}} searchParams={{ ordem: "novidades", ...(await searchParams) }} />;
}

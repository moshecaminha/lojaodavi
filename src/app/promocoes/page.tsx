import { Listing } from "@/components/Listing";
export const metadata = { title: "Promoções" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Listing basePath="/promocoes" title="Promoções" description="Tudo com preço abaixo do varejo. Confira o desconto em cada produto." base={{ onSale: true }} searchParams={{ ordem: "desconto", ...(await searchParams) }} />;
}

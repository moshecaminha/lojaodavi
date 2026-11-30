import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getCategories, getProducts } from "@/lib/catalog";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = env.siteUrl;
  const [cats, products] = await Promise.all([getCategories(), getProducts()]);
  return [
    ...["", "/promocoes", "/novidades", "/datas-especiais", "/sobre", "/ajuda", "/trocas", "/entrega", "/termos", "/privacidade"].map((p) => ({ url: `${u}${p}`, changeFrequency: "daily" as const })),
    ...cats.map((c) => ({ url: `${u}/categoria/${c.slug}` })),
    ...products.map((p) => ({ url: `${u}/produto/${p.slug}` })),
  ];
}

import { getProducts, getCategories } from "@/lib/catalog";
import { env } from "@/lib/env";

// Feed de produtos para o Google Merchant Center (Google Shopping e aba Shopping da busca).
// Cadastre no Merchant Center a URL: https://SEU-DOMINIO/feed/google
export const revalidate = 3600;

const x = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
const abs = (u: string) => (u.startsWith("http") ? u : `${env.siteUrl}${u}`);

export async function GET() {
  const [products, cats] = await Promise.all([getProducts(), getCategories()]);
  const catName = new Map(cats.map((c) => [c.slug, c.name]));
  const items = products.map((p) => {
    const onSale = p.compare_at_price && p.compare_at_price > p.price;
    return `<item>
<g:id>${x(p.sku)}</g:id>
<g:title>${x(p.name)}</g:title>
<g:description>${x(p.description)}</g:description>
<g:link>${abs(`/produto/${p.slug}`)}</g:link>
<g:image_link>${abs(p.images[0] ?? "/brand/cartaz.png")}</g:image_link>
<g:availability>${p.stock > 0 ? "in_stock" : "out_of_stock"}</g:availability>
<g:price>${(onSale ? p.compare_at_price! : p.price).toFixed(2)} BRL</g:price>
${onSale ? `<g:sale_price>${p.price.toFixed(2)} BRL</g:sale_price>` : ""}
<g:condition>new</g:condition>
<g:brand>Lojão do Davi</g:brand>
<g:identifier_exists>no</g:identifier_exists>
<g:google_product_category>1239</g:google_product_category>
<g:product_type>${x(catName.get(p.category_slug ?? "") ?? "Brinquedos")}</g:product_type>
<g:age_group>kids</g:age_group>
<g:shipping_weight>${p.weight_g} g</g:shipping_weight>
</item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>Lojão do Davi</title><link>${env.siteUrl}</link><description>Brinquedos, games, esporte e squish</description>
${items.join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

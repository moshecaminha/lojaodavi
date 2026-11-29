import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategories, getProduct, getProducts } from "@/lib/catalog";
import { Price } from "@/components/Price";
import { AddToCartPanel } from "@/components/AddToCart";
import { ShippingCalc } from "@/components/ShippingCalc";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ProductGrid } from "@/components/ProductCard";
import { env } from "@/lib/env";
import { ProductOptions } from "@/components/ProductOptions";
import { PromoBanner } from "@/components/PromoBanner";

export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return { title: p.name, description: p.description, openGraph: { images: p.images.slice(0, 1) } };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const group = product.tags.find((t) => t.startsWith("opcao:"));
  const [cats, related, options] = await Promise.all([
    getCategories(),
    getProducts({ category: product.category_slug, limit: 6 }),
    group ? getProducts({ tag: group }) : Promise.resolve([]),
  ]);
  const cat = cats.find((c) => c.slug === product.category_slug);
  const isIllustration = product.images[0]?.startsWith("/produtos/");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: product.images.map((i) => (i.startsWith("http") ? i : `${env.siteUrl}${i}`)),
    offers: {
      "@type": "Offer",
      priceCurrency: "BRL",
      price: product.price.toFixed(2),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${env.siteUrl}/produto/${product.slug}`,
    },
  };

  return (
    <div className="container-page py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="mb-4 text-sm text-ink/60" aria-label="Você está em">
        <Link href="/" className="hover:underline">Início</Link>
        {cat && <> / <Link href={`/categoria/${cat.slug}`} className="hover:underline">{cat.name}</Link></>}
        {" "}/ <span>{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="card relative aspect-square overflow-hidden p-4">
            <Image src={product.images[0]} alt={product.name} fill priority sizes="(max-width:768px) 100vw, 600px" className="object-contain" />
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {product.images.slice(1, 6).map((src) => (
                <div key={src} className="card relative aspect-square overflow-hidden"><Image src={src} alt="" fill sizes="120px" className="object-contain" /></div>
              ))}
            </div>
          )}
          {isIllustration && <p className="mt-2 text-xs text-ink/60">Imagem ilustrativa. As fotos reais do produto chegam em breve.</p>}
        </div>

        <div className="space-y-5">
          <div>
            <h1 className="font-display text-3xl font-extrabold leading-tight text-navy md:text-4xl">{product.name}</h1>
            <p className="mt-1 text-sm text-ink/60">Cód. {product.sku}{product.age_range && ` · Idade recomendada: ${product.age_range} anos`}</p>
          </div>
          <Price price={product.price} compareAt={product.compare_at_price} size="lg" />
          {product.promo_ends_at && <p className="-mt-3 text-sm font-bold text-green-700">Promoção válida até {new Date(product.promo_ends_at).toLocaleDateString("pt-BR", { timeZone: "America/Recife" })}</p>}
          <ProductOptions current={product} options={options} />
          <AddToCartPanel product={product} />
          <div className="flex gap-2"><FavoriteButton productId={product.id} /></div>
          <ShippingCalc weight={product.weight_g + 150} subtotal={product.price} />
          <div className="rounded-2xl bg-white p-5 shadow-card">
            <h2 className="font-display text-xl font-extrabold text-navy">Sobre o produto</h2>
            <p className="mt-2 leading-relaxed">{product.description}</p>
            {product.legal_note && <p className="mt-3 rounded-xl bg-navy-100/60 p-3 text-sm">{product.legal_note}</p>}
          </div>
        </div>
      </div>

      <PromoBanner kind={product.tags.includes("opcao:dumpling-natal") ? "gel" : "renas"} className="mt-12" />

      {related.filter((r) => r.id !== product.id).length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 font-display text-3xl font-extrabold text-navy">Você também pode gostar</h2>
          <ProductGrid products={related.filter((r) => r.id !== product.id).slice(0, 5)} />
        </section>
      )}
    </div>
  );
}

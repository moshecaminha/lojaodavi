import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { Price } from "@/components/Price";
import { AddToCartIcon } from "@/components/AddToCart";
import { discountPct } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  const off = discountPct(product.price, product.compare_at_price);
  return (
    <article className="card group relative flex flex-col overflow-hidden p-3">
      <Link href={`/produto/${product.slug}`} className="relative block aspect-square overflow-hidden rounded-xl bg-navy-100/40">
        <Image src={product.images[0] || "/brand/davi.png"} alt={product.name} fill sizes="(max-width:768px) 50vw, 220px" className="object-contain transition-transform duration-300 group-hover:scale-[1.04]" />
        {off >= 20 && <span className="chip absolute right-2 top-2 bg-sun text-navy">-{off}%</span>}
        {product.tags.includes("kit") && <span className={`chip absolute right-2 ${off >= 20 ? "top-9" : "top-2"} bg-navy text-white`}>Kit pronto</span>}
      </Link>
      <Link href={`/produto/${product.slug}`} className="mt-3 line-clamp-2 min-h-[2.6rem] text-[15px] font-bold leading-tight text-ink hover:text-navy-600">
        {product.name}
      </Link>
      <div className="mt-auto flex items-end justify-between gap-2 pt-2">
        <Price price={product.price} compareAt={product.compare_at_price} />
        <AddToCartIcon product={product} />
      </div>
    </article>
  );
}

export function ProductGrid({ products, empty }: { products: Product[]; empty?: React.ReactNode }) {
  if (!products.length) return <div className="rounded-2xl bg-navy-100/50 p-10 text-center">{empty ?? "Nenhum produto encontrado."}</div>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProduct } from "@/lib/catalog";
import { BUY_ALIASES } from "@/lib/buy-links";
import { BuyNow } from "@/components/BuyNow";

type Props = { params: Promise<{ slug: string }> };
const resolve = async (params: Props["params"]) => {
  const { slug } = await params;
  return getProduct(BUY_ALIASES[slug] ?? slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await resolve(params);
  if (!p) return {};
  return { title: `Comprar ${p.name}`, description: p.description, openGraph: { images: p.images.slice(0, 1) }, robots: { index: false } };
}

// Link de pagamento imediato: põe 1 unidade no carrinho e manda direto para o checkout.
export default async function BuyNowPage({ params }: Props) {
  const p = await resolve(params);
  if (!p) notFound();
  return <BuyNow product={{ id: p.id, slug: p.slug, name: p.name, price: p.price, images: p.images, weight_g: p.weight_g, stock: p.stock }} />;
}

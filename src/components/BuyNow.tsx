"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import { brl } from "@/lib/format";
import type { Product } from "@/lib/types";

type Mini = Pick<Product, "id" | "slug" | "name" | "price" | "images" | "weight_g" | "stock">;

export function BuyNow({ product }: { product: Mini }) {
  const { add, lines, ready } = useCart();
  const router = useRouter();
  const done = useRef(false);
  const soldOut = product.stock <= 0;

  useEffect(() => {
    if (!ready || done.current || soldOut) return;
    done.current = true;
    if (!lines.some((l) => l.productId === product.id)) {
      add({ productId: product.id, slug: product.slug, name: product.name, price: product.price, image: product.images[0] ?? "", weight_g: product.weight_g, stock: product.stock });
    }
    router.replace("/checkout");
  }, [ready, soldOut, add, lines, product, router]);

  return (
    <div className="container-page grid min-h-[50vh] place-items-center py-16 text-center">
      <div>
        <p className="font-display text-3xl font-extrabold text-navy">{soldOut ? "Esgotado no momento" : "Indo para o pagamento…"}</p>
        <p className="mt-2 text-ink/70">{product.name} · {brl(product.price)}</p>
        <Link href={soldOut ? `/produto/${product.slug}` : "/checkout"} className="btn-sun mt-6 px-6 py-3">{soldOut ? "Ver o produto" : "Ir para o pagamento"}</Link>
      </div>
    </div>
  );
}

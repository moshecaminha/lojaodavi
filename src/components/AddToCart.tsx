"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import { IconCart } from "@/components/Icons";
import type { Product } from "@/lib/types";

type Mini = Pick<Product, "id" | "slug" | "name" | "price" | "images" | "weight_g" | "stock">;
const toLine = (p: Mini) => ({ productId: p.id, slug: p.slug, name: p.name, price: p.price, image: p.images[0] ?? "", weight_g: p.weight_g, stock: p.stock });

export function AddToCartIcon({ product }: { product: Mini }) {
  const { add } = useCart();
  if (product.stock <= 0) return <span className="chip bg-gray-100 text-gray-600">Esgotado</span>;
  return (
    <button onClick={() => add(toLine(product))} className="grid h-10 w-10 place-items-center rounded-full bg-sun text-navy hover:bg-sun-600" aria-label={`Adicionar ${product.name} ao carrinho`}>
      <IconCart className="h-5 w-5" />
    </button>
  );
}

export function AddToCartPanel({ product }: { product: Mini }) {
  const { add } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  if (product.stock <= 0) {
    return <div className="rounded-2xl bg-gray-100 p-4 font-bold text-gray-700">Esgotado no momento. Volte em breve!</div>;
  }
  const max = Math.min(10, product.stock);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center rounded-full border-2 border-navy/15">
        <button className="h-11 w-11 text-xl font-bold text-navy disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Diminuir quantidade">−</button>
        <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
        <button className="h-11 w-11 text-xl font-bold text-navy disabled:opacity-30" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} aria-label="Aumentar quantidade">+</button>
      </div>
      <button onClick={() => add(toLine(product), qty)} className="btn-ghost flex-1 py-3 text-lg"><IconCart className="h-5 w-5" /> Adicionar ao carrinho</button>
      <button onClick={() => { add(toLine(product), qty); router.push("/checkout"); }} className="btn-sun w-full py-3.5 text-lg">Comprar agora</button>
      {product.stock <= 3 && <p className="w-full text-sm font-bold text-red-700">Corre! Só restam {product.stock} unidades.</p>}
    </div>
  );
}

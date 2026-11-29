"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import type { CartLine } from "@/lib/types";

export function RestoreCart({ items }: { items: CartLine[] }) {
  const { add, lines, ready } = useCart();
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    for (const it of items) if (!lines.some((l) => l.productId === it.productId)) add(it, it.quantity);
    if (items.length) router.replace("/checkout");
  }, [ready, items, lines, add, router]);
  return (
    <div className="container-page grid min-h-[50vh] place-items-center py-16 text-center">
      <div>
        <p className="font-display text-3xl font-extrabold text-navy">{items.length ? "Recuperando seu carrinho…" : "Esses itens esgotaram"}</p>
        <Link href={items.length ? "/checkout" : "/categoria/squish-e-pelucias"} className="btn-sun mt-6 px-6 py-3">{items.length ? "Ir para o pagamento" : "Ver novidades"}</Link>
      </div>
    </div>
  );
}

"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "@/lib/cart";
import { brl } from "@/lib/format";
import { IconClose } from "@/components/Icons";

export function CartToast() {
  const { lastAdded, dismissToast, subtotal } = useCart();
  useEffect(() => {
    if (!lastAdded) return;
    const t = setTimeout(dismissToast, 5000);
    return () => clearTimeout(t);
  }, [lastAdded, dismissToast]);
  if (!lastAdded) return null;
  return (
    <div role="status" className="animate-pop fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-4 shadow-pop">
      <div className="flex items-start gap-3">
        <Image src={lastAdded.image} alt="" width={56} height={56} className="rounded-lg bg-navy-100/50" />
        <div className="flex-1">
          <p className="font-bold text-green-700">Adicionado ao carrinho</p>
          <p className="line-clamp-1 text-sm">{lastAdded.name}</p>
          <p className="text-xs text-ink/60">Subtotal: {brl(subtotal)}</p>
        </div>
        <button onClick={dismissToast} aria-label="Fechar aviso"><IconClose className="h-5 w-5" /></button>
      </div>
      <div className="mt-3 flex gap-2">
        <button onClick={dismissToast} className="btn-ghost flex-1 py-2 text-sm">Continuar comprando</button>
        <Link href="/carrinho" onClick={dismissToast} className="btn-sun flex-1 py-2 text-sm">Ver carrinho</Link>
      </div>
    </div>
  );
}

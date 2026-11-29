"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine } from "@/lib/types";
import { MAX_QTY_PER_ITEM } from "@/lib/pricing";

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (line: Omit<CartLine, "quantity">, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  lastAdded: CartLine | null;
  dismissToast: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "lojao-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartLine | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {
      /* navegador sem storage: carrinho só na memória */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines, ready]);

  const clampQty = (q: number, stock: number) => Math.max(1, Math.min(q, MAX_QTY_PER_ITEM, Math.max(stock, 1)));

  const add = useCallback((line: Omit<CartLine, "quantity">, qty = 1) => {
    setLines((prev) => {
      const found = prev.find((l) => l.productId === line.productId);
      const next = found
        ? prev.map((l) => (l.productId === line.productId ? { ...l, ...line, quantity: clampQty(l.quantity + qty, line.stock) } : l))
        : [...prev, { ...line, quantity: clampQty(qty, line.stock) }];
      setLastAdded(next.find((l) => l.productId === line.productId) ?? null);
      return next;
    });
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    setLines((prev) => prev.map((l) => (l.productId === productId ? { ...l, quantity: clampQty(qty, l.stock) } : l)));
  }, []);

  const remove = useCallback((productId: string) => setLines((prev) => prev.filter((l) => l.productId !== productId)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(() => {
    const count = lines.reduce((s, l) => s + l.quantity, 0);
    const subtotal = Math.round(lines.reduce((s, l) => s + l.price * l.quantity, 0) * 100) / 100;
    return { lines, count, subtotal, ready, add, setQty, remove, clear, lastAdded, dismissToast: () => setLastAdded(null) };
  }, [lines, ready, add, setQty, remove, clear, lastAdded]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart fora do CartProvider");
  return ctx;
}

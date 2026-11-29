"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { brl, formatCep } from "@/lib/format";
import { weightOf } from "@/lib/pricing";
import type { ShippingOption } from "@/lib/shipping";
import { IconCart } from "@/components/Icons";

export type CouponInfo = { code: string; type: "percent" | "fixed" | "free_shipping"; value: number; label: string };
export const COUPON_KEY = "lojao-coupon";
export const CEP_KEY = "lojao-cep";

export function couponDiscount(c: CouponInfo | null, subtotal: number) {
  if (!c) return 0;
  if (c.type === "percent") return Math.round(subtotal * c.value) / 100;
  if (c.type === "fixed") return Math.min(c.value, subtotal);
  return 0;
}

export function CartView() {
  const { lines, subtotal, setQty, remove, ready } = useCart();
  const [cep, setCep] = useState("");
  const [options, setOptions] = useState<ShippingOption[] | null>(null);
  const [shipErr, setShipErr] = useState("");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<CouponInfo | null>(null);
  const [couponMsg, setCouponMsg] = useState("");

  useEffect(() => {
    try {
      const c = localStorage.getItem(COUPON_KEY); if (c) setCoupon(JSON.parse(c));
      const z = localStorage.getItem(CEP_KEY); if (z) setCep(z);
    } catch {}
  }, []);

  const weight = weightOf(lines);
  useEffect(() => {
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8 || !lines.length) { setOptions(null); return; }
    fetch(`/api/frete?cep=${digits}&peso=${weight}&subtotal=${subtotal}`).then(async (r) => {
      const d = await r.json();
      if (r.ok) { setOptions(d.options); setShipErr(""); try { localStorage.setItem(CEP_KEY, cep); } catch {} }
      else { setOptions(null); setShipErr(d.message); }
    });
  }, [cep, weight, subtotal, lines.length]);

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCouponMsg("");
    const r = await fetch("/api/cupom", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, subtotal }) });
    const d = await r.json();
    if (!r.ok) { setCouponMsg(d.message); return; }
    setCoupon(d.coupon);
    setCode("");
    try { localStorage.setItem(COUPON_KEY, JSON.stringify(d.coupon)); } catch {}
  }
  function removeCoupon() { setCoupon(null); try { localStorage.removeItem(COUPON_KEY); } catch {} }

  if (!ready) return <div className="container-page py-16" />;
  if (!lines.length) {
    return (
      <div className="container-page flex flex-col items-center py-20 text-center">
        <IconCart className="h-16 w-16 text-navy/30" />
        <h1 className="mt-4 font-display text-3xl font-extrabold text-navy">Seu carrinho está vazio</h1>
        <p className="mt-1 text-ink/70">Que tal começar pelos destaques que o Davi escolheu?</p>
        <Link href="/#destaques" className="btn-sun mt-6">Ver destaques</Link>
      </div>
    );
  }

  const cheapest = options?.[0];
  const discount = couponDiscount(coupon, subtotal);
  const shipping = coupon?.type === "free_shipping" ? 0 : cheapest?.price ?? 0;
  const total = Math.max(0, subtotal - discount) + shipping;

  return (
    <div className="container-page py-8">
      <h1 className="font-display text-4xl font-extrabold text-navy">Meu carrinho</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-3">
          {lines.map((l) => (
            <li key={l.productId} className="card flex gap-3 p-3 sm:gap-4">
              <Link href={`/produto/${l.slug}`} className="shrink-0"><Image src={l.image} alt="" width={96} height={96} className="rounded-xl bg-navy-100/50" /></Link>
              <div className="flex flex-1 flex-col">
                <Link href={`/produto/${l.slug}`} className="font-bold leading-tight hover:underline">{l.name}</Link>
                <p className="text-sm text-ink/60">{brl(l.price)} cada</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center rounded-full border-2 border-navy/15">
                    <button className="h-9 w-9 font-bold text-navy disabled:opacity-30" onClick={() => setQty(l.productId, l.quantity - 1)} disabled={l.quantity <= 1} aria-label={`Diminuir ${l.name}`}>−</button>
                    <span className="w-7 text-center font-bold">{l.quantity}</span>
                    <button className="h-9 w-9 font-bold text-navy disabled:opacity-30" onClick={() => setQty(l.productId, l.quantity + 1)} disabled={l.quantity >= Math.min(10, l.stock)} aria-label={`Aumentar ${l.name}`}>+</button>
                  </div>
                  <button onClick={() => remove(l.productId)} className="text-sm font-bold text-red-700 hover:underline">Remover</button>
                  <p className="font-display text-xl font-extrabold text-navy">{brl(l.price * l.quantity)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-4">
          <div>
            <label htmlFor="cep" className="label">Calcular frete</label>
            <input id="cep" inputMode="numeric" className="input" placeholder="00000-000" value={cep} onChange={(e) => setCep(formatCep(e.target.value))} maxLength={9} />
            {shipErr && <p className="mt-1 text-sm font-bold text-red-600">{shipErr}</p>}
            {options && <ul className="mt-2 space-y-1 text-sm">{options.map((o) => <li key={o.id} className="flex justify-between"><span>{o.name} · até {o.days} dias úteis{o.note ? ` · ${o.note}` : ""}</span><b>{o.price ? brl(o.price) : "Grátis"}</b></li>)}</ul>}
          </div>
          <div>
            {coupon ? (
              <div className="flex items-center justify-between rounded-xl bg-green-50 p-3 text-sm">
                <span><b>{coupon.code}</b> · {coupon.label}</span>
                <button onClick={removeCoupon} className="font-bold text-red-700">Remover</button>
              </div>
            ) : (
              <form onSubmit={applyCoupon}>
                <label htmlFor="cupom" className="label">Cupom de desconto</label>
                <div className="flex gap-2">
                  <input id="cupom" className="input uppercase" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Ex.: BEMVINDO10" />
                  <button className="btn-navy shrink-0" disabled={!code}>Aplicar</button>
                </div>
                {couponMsg && <p className="mt-1 text-sm font-bold text-red-600" role="alert">{couponMsg}</p>}
              </form>
            )}
          </div>
          <dl className="space-y-1 border-t pt-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{brl(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-green-700"><dt>Desconto</dt><dd>− {brl(discount)}</dd></div>}
            <div className="flex justify-between"><dt>Frete</dt><dd>{options || coupon?.type === "free_shipping" ? (shipping ? brl(shipping) : "Grátis") : "Informe o CEP"}</dd></div>
            <div className="flex justify-between pt-2 font-display text-2xl font-extrabold text-navy"><dt>Total</dt><dd>{brl(total)}</dd></div>
          </dl>
          <Link href="/checkout" className="btn-sun w-full py-3 text-lg">Finalizar compra</Link>
          <Link href="/" className="block text-center text-sm font-bold text-navy-600 hover:underline">Continuar comprando</Link>
        </aside>
      </div>
    </div>
  );
}

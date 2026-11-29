"use client";
import { useState } from "react";
import { brl, formatCep } from "@/lib/format";
import type { ShippingOption } from "@/lib/shipping";

export function ShippingCalc({ weight, subtotal }: { weight: number; subtotal: number }) {
  const [cep, setCep] = useState("");
  const [res, setRes] = useState<{ options: ShippingOption[]; state: string } | null>(null);
  const [err, setErr] = useState("");
  async function calc(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const r = await fetch(`/api/frete?cep=${cep.replace(/\D/g, "")}&peso=${weight}&subtotal=${subtotal}`);
    const d = await r.json();
    if (!r.ok) { setRes(null); setErr(d.message); return; }
    setRes(d);
  }
  return (
    <div className="rounded-2xl border-2 border-navy/10 p-4">
      <form onSubmit={calc} className="flex gap-2">
        <label htmlFor="cep-calc" className="sr-only">CEP</label>
        <input id="cep-calc" inputMode="numeric" value={cep} onChange={(e) => setCep(formatCep(e.target.value))} placeholder="Digite seu CEP" className="input" maxLength={9} />
        <button className="btn-navy shrink-0">Calcular frete</button>
      </form>
      {err && <p className="mt-2 text-sm font-bold text-red-600" role="alert">{err}</p>}
      {res && (
        <ul className="mt-3 space-y-1 text-sm">
          {res.options.map((o) => (
            <li key={o.id} className="flex justify-between"><span><b>{o.name}</b> · até {o.days} dias úteis{o.note ? ` · ${o.note}` : ""}</span><b>{o.price === 0 ? "Grátis" : brl(o.price)}</b></li>
          ))}
        </ul>
      )}
      <a href="https://buscacepinter.correios.com.br/" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-ink/60 underline">Não sei meu CEP</a>
    </div>
  );
}

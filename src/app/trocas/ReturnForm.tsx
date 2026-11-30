"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";

const KINDS = [
  ["arrependimento", "Desistir da compra (até 7 dias após receber)"],
  ["cancelamento", "Cancelar pedido que ainda não foi enviado"],
  ["defeito", "Produto com defeito ou avaria"],
  ["troca", "Trocar presente, modelo ou cor"],
  ["outro", "Outro assunto"],
] as const;

export function ReturnForm() {
  const sp = useSearchParams();
  const [f, setF] = useState({
    orderNumber: sp.get("pedido") ?? "", name: "", email: sp.get("email") ?? "", phone: "",
    kind: (KINDS.find(([k]) => k === sp.get("tipo"))?.[0] ?? "arrependimento") as string, items: "", reason: "",
  });
  const [state, setState] = useState<{ sending: boolean; error: string; protocol: number | null }>({ sending: false, error: "", protocol: null });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState({ sending: true, error: "", protocol: null });
    const r = await fetch("/api/trocas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, orderNumber: f.orderNumber.replace(/\D/g, "") || null }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) setState({ sending: false, error: "", protocol: j.protocol });
    else setState({ sending: false, error: j.message || "Não foi possível enviar. Verifique sua conexão e tente de novo.", protocol: null });
  }

  if (state.protocol) {
    return (
      <div className="rounded-2xl bg-green-50 p-6 text-green-900" role="status">
        <p className="font-display text-2xl font-extrabold">Solicitação recebida! Protocolo {state.protocol}</p>
        <p className="mt-1">Mandamos a confirmação para <b>{f.email}</b> com os próximos passos. Respondemos em até 5 dias úteis, normalmente no mesmo dia.</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="card grid gap-4 p-5 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label" htmlFor="rf-kind">O que você precisa?</label>
        <select id="rf-kind" className="input" value={f.kind} onChange={set("kind")}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <div><label className="label" htmlFor="rf-order">Número do pedido</label><input id="rf-order" className="input" inputMode="numeric" placeholder="Ex.: 1003" value={f.orderNumber} onChange={set("orderNumber")} /></div>
      <div><label className="label" htmlFor="rf-email">E-mail usado na compra</label><input id="rf-email" type="email" required className="input" value={f.email} onChange={set("email")} /></div>
      <div><label className="label" htmlFor="rf-name">Seu nome</label><input id="rf-name" required minLength={3} className="input" value={f.name} onChange={set("name")} /></div>
      <div><label className="label" htmlFor="rf-phone">Celular / WhatsApp (opcional)</label><input id="rf-phone" className="input" inputMode="tel" value={f.phone} onChange={set("phone")} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="rf-items">Quais itens? (opcional)</label><input id="rf-items" className="input" placeholder="Ex.: Kit 3 Mini Squish Bola de Gel" value={f.items} onChange={set("items")} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="rf-reason">Conte o que aconteceu</label><textarea id="rf-reason" required minLength={5} rows={4} className="input" value={f.reason} onChange={set("reason")} placeholder="Na desistência não precisa explicar o motivo. Se quiser, escreva só “desisti da compra”." /></div>
      {state.error && <p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800 sm:col-span-2" role="alert">{state.error}</p>}
      <div className="sm:col-span-2"><button className="btn-sun px-6 py-3" disabled={state.sending}>{state.sending ? "Enviando…" : "Enviar solicitação"}</button>
        <p className="mt-2 text-xs text-ink/60">Você recebe na hora um e-mail com o número de protocolo.</p></div>
    </form>
  );
}

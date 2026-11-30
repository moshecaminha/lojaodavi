import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { dateTimeBR } from "@/lib/format";
import { RETURN_KIND_LABEL, RETURN_STATUS_LABEL } from "@/lib/email";
import { updateReturn } from "../actions";

type SP = Promise<{ status?: string; ok?: string }>;
type Row = { id: string; protocol: number; order_id: string | null; order_number: number | null; name: string; email: string; phone: string | null; kind: string; items: string | null; reason: string; status: string; admin_note: string | null; created_at: string };

// dias úteis desde a abertura (prazo legal de resposta: 5 dias úteis)
function businessDaysSince(iso: string) {
  let d = new Date(iso), n = 0;
  const now = new Date();
  while (d < now) { d = new Date(d.getTime() + 86400000); const w = d.getDay(); if (w !== 0 && w !== 6 && d <= now) n++; }
  return n;
}

export default async function Page({ searchParams }: { searchParams: SP }) {
  const { status = "abertas", ok } = await searchParams;
  const sb = await supabaseServer();
  let q = sb.from("return_requests").select("*").order("created_at", { ascending: false }).limit(200);
  if (status === "abertas") q = q.in("status", ["aberta", "em_andamento"]);
  const { data } = await q;
  const rows = (data ?? []) as Row[];
  const pill = (on: boolean) => `rounded-full border-2 px-3 py-1 text-sm font-bold ${on ? "border-navy bg-navy text-white" : "border-navy/15 text-navy"}`;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-navy">Trocas e devoluções</h1>
      <p className="text-sm text-ink/70">Prazo legal: responder em até <b>5 dias úteis</b>. Arrependimento (7 dias após receber): estorno integral, inclusive frete; devolução por nossa conta. Defeito: resolver em até 30 dias.</p>
      {ok && <p className="rounded-xl bg-green-50 p-3 font-bold text-green-800" role="status">Solicitação atualizada e cliente avisado por e-mail.</p>}
      <div className="flex gap-2">
        <Link href="/admin/trocas" className={pill(status === "abertas")}>Em aberto</Link>
        <Link href="/admin/trocas?status=todas" className={pill(status === "todas")}>Todas</Link>
      </div>
      <ul className="space-y-3">
        {rows.map((r) => {
          const late = ["aberta", "em_andamento"].includes(r.status) && businessDaysSince(r.created_at) >= 4;
          return (
            <li key={r.id} className={`card p-4 ${late ? "ring-2 ring-red-400" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-extrabold text-navy">Protocolo {r.protocol} · {RETURN_KIND_LABEL[r.kind] ?? r.kind}</p>
                  <p className="text-sm text-ink/70">{dateTimeBR(r.created_at)} · {r.name} · <a className="underline" href={`mailto:${r.email}`}>{r.email}</a>{r.phone ? ` · ${r.phone}` : ""}</p>
                  <p className="text-sm">{r.order_id ? <Link className="font-bold underline" href={`/admin/pedidos/${r.order_id}`}>Pedido #{r.order_number}</Link> : r.order_number ? <span className="text-red-700">Pedido #{r.order_number} (não confere com o e-mail)</span> : "Sem pedido informado"}{r.items ? ` · Itens: ${r.items}` : ""}</p>
                </div>
                <span className={`chip ${r.status === "concluida" ? "bg-green-100 text-green-800" : r.status === "recusada" ? "bg-gray-100" : "bg-sun-100"}`}>{RETURN_STATUS_LABEL[r.status]}{late ? " · prazo perto do fim" : ""}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap rounded-xl bg-navy-100/50 p-3 text-sm">{r.reason}</p>
              <form action={updateReturn} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={r.id} />
                <div><label className="text-xs font-bold text-navy" htmlFor={`st-${r.id}`}>Situação</label>
                  <select id={`st-${r.id}`} name="status" defaultValue={r.status} className="input py-1.5">{Object.entries(RETURN_STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
                <div className="min-w-[16rem] flex-1"><label className="text-xs font-bold text-navy" htmlFor={`nt-${r.id}`}>Mensagem para o cliente (vai por e-mail)</label>
                  <input id={`nt-${r.id}`} name="note" defaultValue={r.admin_note ?? ""} className="input py-1.5" placeholder="Ex.: Código de postagem: AB123… / Estorno solicitado ao Mercado Pago" /></div>
                <label className="flex items-center gap-1 pb-2 text-sm font-bold"><input type="checkbox" name="notify" defaultChecked /> Avisar cliente</label>
                <button className="btn-navy py-1.5 text-sm">Salvar</button>
              </form>
            </li>
          );
        })}
      </ul>
      {!rows.length && <p className="card p-8 text-center text-ink/60">Nenhuma solicitação {status === "abertas" ? "em aberto" : ""}.</p>}
    </div>
  );
}

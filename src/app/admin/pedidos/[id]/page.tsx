import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { normalizeOrder, ORDER_SELECT } from "@/lib/orders";
import { OrderView } from "@/components/OrderView";
import { ORDER_STATUS, dateTimeBR } from "@/lib/format";
import { updateOrder, saveInvoice } from "../../actions";
import type { Order } from "@/lib/types";
import { PrintButton } from "./PrintButton";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const sb = await supabaseServer();
  const { data } = await sb.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const order = normalizeOrder(data as Order);
  const internal = (order.order_events ?? []).filter((e) => !e.visible_to_customer);
  const cpf = (data as { cpf?: string }).cpf;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><Link href="/admin/pedidos" className="text-sm font-bold text-navy-600 hover:underline">← Pedidos</Link><PrintButton /></div>
      {sp.ok && <p className="rounded-xl bg-green-50 p-3 font-bold text-green-800" role="status">Pedido atualizado.</p>}
      {sp.erro && <p className="rounded-xl bg-red-50 p-3 font-bold text-red-700" role="alert">{sp.erro === "url" ? "O link precisa começar com https://" : sp.erro === "chave" ? "A chave de acesso da nota tem 44 números." : "Não foi possível salvar."}</p>}
      <form action={updateOrder} className="card grid gap-4 p-5 print:hidden sm:grid-cols-2">
        <input type="hidden" name="id" value={order.id} />
        <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-2">Atualizar pedido</h2>
        <div><label className="label" htmlFor="status">Situação</label><select id="status" name="status" defaultValue={order.status} className="input">{Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
        <div><label className="label" htmlFor="tracking_code">Código de rastreio</label><input id="tracking_code" name="tracking_code" defaultValue={order.tracking_code ?? ""} className="input uppercase" placeholder="AA123456789BR" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="tracking_url">Link de rastreio (opcional, se não for Correios)</label><input id="tracking_url" name="tracking_url" defaultValue={order.tracking_url ?? ""} className="input" placeholder="https://..." /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="note">Anotação (opcional)</label><input id="note" name="note" className="input" placeholder="Ex.: Embalado para presente com cartão" /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="note_public" /> Mostrar anotação para o cliente</label>
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="notify" defaultChecked /> Avisar o cliente por e-mail ao mudar a situação</label>
        <div className="sm:col-span-2"><button className="btn-sun">Salvar</button></div>
      </form>
      <form action={saveInvoice} className="card grid gap-4 p-5 print:hidden sm:grid-cols-3">
        <input type="hidden" name="id" value={order.id} />
        <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-3">Nota fiscal {order.invoice_number ? <span className="chip ml-2 bg-green-100 text-green-800">emitida</span> : <span className="chip ml-2 bg-red-100 text-red-800">pendente</span>}</h2>
        <div><label className="label" htmlFor="invoice_number">Número da nota</label><input id="invoice_number" name="invoice_number" defaultValue={order.invoice_number ?? ""} className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="invoice_key">Chave de acesso (44 números)</label><input id="invoice_key" name="invoice_key" inputMode="numeric" defaultValue={order.invoice_key ?? ""} className="input" /></div>
        <div className="sm:col-span-3"><label className="label" htmlFor="invoice_url">Link do PDF/DANFE (opcional)</label><input id="invoice_url" name="invoice_url" defaultValue={order.invoice_url ?? ""} className="input" placeholder="https://..." /></div>
        <p className="text-xs text-ink/60 sm:col-span-3">Emita a nota no emissor (Sebrae, SEFAZ ou Bling) com os dados da planilha “Pagos sem nota” em Pedidos e registre aqui. O cliente passa a ver a nota no pedido.</p>
        <div className="sm:col-span-3"><button className="btn-navy">Salvar nota</button></div>
      </form>
      <div className="card grid gap-2 p-5 text-sm sm:grid-cols-3">
        <div><p className="text-ink/60">Cliente</p><p className="font-bold">{order.customer_name}</p></div>
        <div><p className="text-ink/60">E-mail / celular</p><p className="font-bold">{order.email}<br />{order.phone}</p></div>
        <div><p className="text-ink/60">CPF (nota fiscal)</p><p className="font-bold">{cpf}</p></div>
        <div><p className="text-ink/60">Pagamento</p><p className="font-bold">{order.payment_method ?? "—"} · {order.payment_status ?? "aguardando"}</p></div>
      </div>
      <OrderView order={order} />
      {internal.length > 0 && (
        <div className="card p-5 print:hidden"><h2 className="mb-2 font-display text-xl font-extrabold text-navy">Anotações internas</h2><ul className="space-y-1 text-sm">{internal.map((e) => <li key={e.id}>{dateTimeBR(e.created_at)} — {e.message}</li>)}</ul></div>
      )}
    </div>
  );
}

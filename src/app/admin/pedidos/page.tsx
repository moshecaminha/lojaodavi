import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { brl, dateTimeBR, ORDER_STATUS } from "@/lib/format";
import { StatusChip } from "@/components/OrderView";

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status, q } = await searchParams;
  const sb = await supabaseServer();
  let query = sb.from("orders").select("id, number, customer_name, email, status, total, shipping_method, created_at, tracking_code, invoice_number").order("created_at", { ascending: false }).limit(200);
  if (status && ORDER_STATUS[status]) query = query.eq("status", status);
  if (q) {
    const n = Number(q.replace(/\D/g, ""));
    query = n ? query.eq("number", n) : query.ilike("customer_name", `%${q.replace(/[%_]/g, "")}%`);
  }
  const { data: orders } = await query;
  const tab = (v: string | undefined, l: string) => <Link key={l} href={v ? `/admin/pedidos?status=${v}` : "/admin/pedidos"} className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${status === v ? "border-navy bg-navy text-white" : "border-navy/15 text-navy"}`}>{l}</Link>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">Pedidos</h1>
        <div className="flex gap-2">
          <a href="/api/admin/notas" className="btn-sun py-2 text-sm">Pagos sem nota (CSV para emitir)</a>
          <a href="/api/admin/notas?todos=1" className="btn-ghost py-2 text-sm">Todos os pagos (CSV)</a>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {tab(undefined, "Todos")}
        {Object.entries(ORDER_STATUS).map(([k, v]) => tab(k, v.label))}
        <form className="ml-auto">{status && <input type="hidden" name="status" value={status} />}<input name="q" defaultValue={q} placeholder="Nº do pedido ou nome" className="input py-1.5" /></form>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-navy-100/60 text-left text-navy"><tr><th className="p-3">Pedido</th><th>Cliente</th><th>Situação</th><th>Entrega</th><th className="text-right">Total</th><th className="p-3 text-right">Data</th></tr></thead>
          <tbody>
            {(orders ?? []).map((o) => (
              <tr key={o.id} className="border-t">
                <td className="p-3"><Link href={`/admin/pedidos/${o.id}`} className="font-bold text-navy-600 hover:underline">#{o.number}</Link></td>
                <td>{o.customer_name}<p className="text-xs text-ink/60">{o.email}</p></td>
                <td><StatusChip status={o.status} />{o.invoice_number ? <p className="text-xs text-green-700">NF {o.invoice_number}</p> : ["paid", "preparing", "shipped", "delivered"].includes(o.status) ? <p className="text-xs text-red-700">sem nota</p> : null}</td>
                <td>{o.shipping_method}{o.tracking_code && <p className="text-xs text-ink/60">{o.tracking_code}</p>}</td>
                <td className="text-right font-bold">{brl(o.total)}</td>
                <td className="p-3 text-right text-ink/60">{dateTimeBR(o.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders?.length && <p className="p-8 text-center text-ink/60">Nenhum pedido aqui ainda.</p>}
      </div>
    </div>
  );
}

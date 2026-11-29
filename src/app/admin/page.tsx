import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { brl, dateTimeBR } from "@/lib/format";
import { StatusChip } from "@/components/OrderView";
import { getPublicSetting, DEFAULT_GOAL, type GoalSetting } from "@/lib/catalog";
import { GoalBar } from "@/components/GoalBar";

const PAID = ["paid", "preparing", "shipped", "delivered"];

export default async function Dashboard() {
  const sb = await supabaseServer();
  const since30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Recife" }));
  today.setHours(0, 0, 0, 0);
  const [{ data: orders }, { data: recent }, { count: review }, { data: lowStock }, { count: subs }, goal, { data: costs }] = await Promise.all([
    sb.from("orders").select("id, status, total, shipping_cost, created_at, order_items(product_id, quantity)").gte("created_at", since30),
    sb.from("orders").select("id, number, customer_name, status, total, created_at").order("created_at", { ascending: false }).limit(8),
    sb.from("products").select("id", { count: "exact", head: true }).eq("needs_review", true),
    sb.from("products").select("id, name, stock").eq("status", "active").lte("stock", 3).order("stock").limit(8),
    sb.from("newsletter_subscribers").select("id", { count: "exact", head: true }).is("unsubscribed_at", null),
    getPublicSetting<GoalSetting>("goal", DEFAULT_GOAL),
    sb.from("product_private").select("product_id, cost"),
  ]);
  const costOf = new Map((costs ?? []).map((c) => [c.product_id, Number(c.cost ?? 0)]));
  const paid = (orders ?? []).filter((o) => PAID.includes(o.status));
  const revenue = paid.reduce((s, o) => s + Number(o.total), 0);
  const todayRev = paid.filter((o) => new Date(o.created_at) >= today).reduce((s, o) => s + Number(o.total), 0);
  const profit = paid.reduce((s, o) => s + Number(o.total) - Number(o.shipping_cost) - (o.order_items ?? []).reduce((a: number, i: { product_id: string | null; quantity: number }) => a + (costOf.get(i.product_id ?? "") ?? 0) * i.quantity, 0), 0);
  const toShip = (orders ?? []).filter((o) => o.status === "paid" || o.status === "preparing").length;

  const kpis = [
    ["Vendas hoje", brl(todayRev)],
    ["Vendas (30 dias)", brl(revenue)],
    ["Lucro estimado (30 dias)", brl(profit)],
    ["Pedidos para enviar", String(toShip)],
    ["Ticket médio", brl(paid.length ? revenue / paid.length : 0)],
    ["Inscritos na newsletter", String(subs ?? 0)],
  ];
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-extrabold text-navy">Painel</h1>
      {!!review && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun-100 p-4">
          <p><b>{review} produtos aguardando validação.</b> Confira preço, descrição e foto de cada um.</p>
          <Link href="/admin/produtos?filtro=validar" className="btn-sun py-2">Validar produtos</Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {kpis.map(([l, v]) => <div key={l} className="card p-4"><p className="text-sm text-ink/60">{l}</p><p className="font-display text-2xl font-extrabold text-navy">{v}</p></div>)}
      </div>
      <GoalBar goal={goal} />
      <p className="-mt-3 text-xs text-ink/60">Lucro estimado = vendas pagas − frete − custo cadastrado dos produtos (sem taxas do Mercado Pago). Atualize a meta em Configurações.</p>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="card p-4">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-xl font-extrabold text-navy">Últimos pedidos</h2><Link href="/admin/pedidos" className="text-sm font-bold text-navy-600 hover:underline">Ver todos</Link></div>
          {!recent?.length ? <p className="py-6 text-center text-ink/60">Nenhum pedido ainda. Quando o primeiro chegar, ele aparece aqui.</p> : (
            <table className="w-full text-sm"><tbody>
              {recent.map((o) => (
                <tr key={o.id} className="border-t"><td className="py-2"><Link href={`/admin/pedidos/${o.id}`} className="font-bold text-navy-600 hover:underline">#{o.number}</Link></td><td>{o.customer_name}</td><td><StatusChip status={o.status} /></td><td className="text-right">{brl(o.total)}</td><td className="hidden text-right text-ink/60 sm:table-cell">{dateTimeBR(o.created_at)}</td></tr>
              ))}
            </tbody></table>
          )}
        </div>
        <div className="card p-4">
          <h2 className="mb-2 font-display text-xl font-extrabold text-navy">Estoque baixo</h2>
          {!lowStock?.length ? <p className="text-sm text-ink/60">Tudo abastecido.</p> : (
            <ul className="space-y-1 text-sm">{lowStock.map((p) => <li key={p.id} className="flex justify-between gap-2"><Link href={`/admin/produtos/${p.id}`} className="line-clamp-1 hover:underline">{p.name}</Link><b className={p.stock === 0 ? "text-red-700" : ""}>{p.stock}</b></li>)}</ul>
          )}
        </div>
      </div>
    </div>
  );
}

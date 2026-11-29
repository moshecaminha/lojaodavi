import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { brl, dateTimeBR } from "@/lib/format";
import { StatusChip } from "@/components/OrderView";

export const metadata = { title: "Meus pedidos" };

export default async function Page() {
  const sb = await supabaseServer();
  const { data: orders } = await sb.from("orders").select("id, number, status, total, created_at").order("created_at", { ascending: false });
  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold text-navy">Meus pedidos</h1>
      {!orders?.length ? (
        <div className="card mt-6 p-8 text-center"><p className="font-bold text-navy">Você ainda não fez nenhum pedido.</p><Link href="/" className="btn-sun mt-4">Ir às compras</Link></div>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/conta/pedidos/${o.id}`} className="card flex flex-wrap items-center justify-between gap-3 p-4 hover:shadow-pop">
                <div><p className="font-display text-xl font-extrabold text-navy">Pedido #{o.number}</p><p className="text-sm text-ink/60">{dateTimeBR(o.created_at)}</p></div>
                <StatusChip status={o.status} />
                <p className="font-bold">{brl(o.total)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

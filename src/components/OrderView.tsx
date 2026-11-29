import Image from "next/image";
import type { Order } from "@/lib/types";
import { brl, dateTimeBR, ORDER_STATUS } from "@/lib/format";

const STEPS = [
  { key: "pending_payment", label: "Pedido recebido" },
  { key: "paid", label: "Pagamento aprovado" },
  { key: "preparing", label: "Em separação" },
  { key: "shipped", label: "Enviado" },
  { key: "delivered", label: "Entregue" },
];

export function StatusChip({ status }: { status: string }) {
  const s = ORDER_STATUS[status] ?? { label: status, tone: "bg-gray-100" };
  return <span className={`chip ${s.tone}`}>{s.label}</span>;
}

export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === "canceled" || order.status === "refunded") {
    return <div className="rounded-2xl bg-red-50 p-4 font-bold text-red-800">Este pedido foi {order.status === "canceled" ? "cancelado" : "estornado"}.</div>;
  }
  const idx = STEPS.findIndex((s) => s.key === order.status);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Andamento do pedido">
      {STEPS.map((s, i) => {
        const done = i <= idx;
        return (
          <li key={s.key} className="flex flex-col items-center text-center">
            <div className="flex w-full items-center">
              <div className={`h-1.5 flex-1 rounded ${i === 0 ? "opacity-0" : done ? "bg-sun" : "bg-navy/10"}`} />
              <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-[3px] font-extrabold ${done ? "border-sun bg-sun text-navy" : "border-navy/15 bg-white text-ink/40"}`} aria-current={i === idx ? "step" : undefined}>{done ? "✓" : i + 1}</div>
              <div className={`h-1.5 flex-1 rounded ${i === STEPS.length - 1 ? "opacity-0" : i < idx ? "bg-sun" : "bg-navy/10"}`} />
            </div>
            <span className={`mt-1 text-[11px] font-bold leading-tight sm:text-xs ${done ? "text-navy" : "text-ink/50"}`}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderView({ order, children }: { order: Order; children?: React.ReactNode }) {
  const addr = order.shipping_address;
  const trackUrl = order.tracking_url || (order.tracking_code ? `https://rastreamento.correios.com.br/app/index.php?objetos=${encodeURIComponent(order.tracking_code)}` : null);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-navy">Pedido #{order.number}</h1>
          <p className="text-sm text-ink/60">Feito em {dateTimeBR(order.created_at)}</p>
        </div>
        <StatusChip status={order.status} />
      </div>
      <div className="card p-5"><OrderTimeline order={order} /></div>
      {children}
      {order.tracking_code && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <div><p className="text-sm font-bold text-ink/60">Código de rastreio</p><p className="font-display text-2xl font-extrabold tracking-wide text-navy">{order.tracking_code}</p></div>
          {trackUrl && <a href={trackUrl} target="_blank" rel="noopener noreferrer" className="btn-sun">Rastrear entrega</a>}
        </div>
      )}
      {(order.invoice_number || order.invoice_key) && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
          <div><p className="font-bold text-ink/60">Nota fiscal</p><p className="font-display text-xl font-extrabold text-navy">Nº {order.invoice_number ?? "—"}</p>{order.invoice_key && <p className="break-all text-xs text-ink/60">Chave {order.invoice_key}</p>}</div>
          {order.invoice_url && <a href={order.invoice_url} target="_blank" rel="noopener noreferrer" className="btn-ghost">Ver nota</a>}
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 font-display text-xl font-extrabold text-navy">Itens</h2>
          <ul className="space-y-2">
            {order.order_items?.map((i) => (
              <li key={i.id} className="flex items-center gap-3 text-sm">
                {i.image && <Image src={i.image} alt="" width={48} height={48} className="rounded-lg bg-navy-100/50" />}
                <span className="flex-1">{i.quantity}× {i.name}</span>
                <b>{brl(i.unit_price * i.quantity)}</b>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{brl(order.items_subtotal)}</dd></div>
            {Number(order.discount) > 0 && <div className="flex justify-between text-green-700"><dt>Desconto {order.coupon_code && `(${order.coupon_code})`}</dt><dd>− {brl(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Frete ({order.shipping_method})</dt><dd>{Number(order.shipping_cost) ? brl(order.shipping_cost) : "Grátis"}</dd></div>
            <div className="flex justify-between font-bold text-navy"><dt>Total</dt><dd>{brl(order.total)}</dd></div>
          </dl>
        </div>
        <div className="space-y-6">
          <div className="card p-5 text-sm">
            <h2 className="mb-2 font-display text-xl font-extrabold text-navy">Entrega</h2>
            <p className="font-bold">{addr.recipient}</p>
            <p>{addr.street}, {addr.number}{addr.complement ? ` — ${addr.complement}` : ""}</p>
            <p>{addr.district} · {addr.city}/{addr.state} · CEP {addr.cep}</p>
            {order.shipping_days && <p className="mt-2 text-ink/70">Prazo estimado: até {order.shipping_days} dias úteis após o pagamento.</p>}
            {order.gift_message && <p className="mt-3 rounded-xl bg-sun-100 p-3">🎁 Cartão: “{order.gift_message}”</p>}
          </div>
          {order.order_events && order.order_events.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 font-display text-xl font-extrabold text-navy">Histórico</h2>
              <ol className="space-y-3 border-l-2 border-sun pl-4 text-sm">
                {order.order_events.filter((e) => e.visible_to_customer).map((e) => (
                  <li key={e.id}><p className="font-bold">{e.message}</p><p className="text-xs text-ink/60">{dateTimeBR(e.created_at)}</p></li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

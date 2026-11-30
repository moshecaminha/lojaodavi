import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getOrderForViewer } from "@/lib/orders";
import { getSessionUser } from "@/lib/auth";
import { OrderView } from "@/components/OrderView";
import { syncPayment } from "@/lib/payments";
import { createPreference } from "@/lib/mercadopago";
import { hasSupabase, serverEnv } from "@/lib/env";
import { supabaseService } from "@/lib/supabase/admin";
import { brl } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Meu pedido", robots: { index: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

async function payAgain(formData: FormData) {
  "use server";
  const id = String(formData.get("id"));
  const t = String(formData.get("t"));
  const order = await getOrderForViewer(id, t, null);
  if (!order || order.status !== "pending_payment") redirect(`/pedido/${id}?t=${t}`);
  let initPoint = "";
  try {
    const pref = await createPreference({
      orderId: order.id,
      orderNumber: order.number,
      accessToken: order.access_token,
      payer: { name: order.customer_name, email: order.email },
      items: (order.order_items ?? []).map((i) => ({ id: i.sku, title: i.name, quantity: i.quantity, unit_price: i.unit_price })),
      shippingCost: order.shipping_cost,
      discount: order.discount,
    });
    await supabaseService().from("orders").update({ mp_preference_id: pref.id }).eq("id", order.id);
    initPoint = pref.initPoint;
  } catch (e) {
    // Mercado Pago fora do ar ou credencial com problema: volta para o pedido com aviso, sem tela de erro
    console.error("Mercado Pago (pagar de novo)", e);
  }
  redirect(initPoint || `/pedido/${id}?t=${t}&pagamento=erro`);
}

export default async function OrderPage({ params, searchParams }: Props) {
  if (!hasSupabase) notFound();
  const { id } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();
  let order = await getOrderForViewer(id, sp.t, user?.id ?? null);
  if (!order) notFound();

  // Volta do Mercado Pago: confere o pagamento na hora (o webhook também confere)
  const paymentId = sp.payment_id || sp.collection_id;
  if (paymentId && /^\d+$/.test(paymentId) && order.status === "pending_payment" && serverEnv().mpAccessToken) {
    try { await syncPayment(paymentId); order = (await getOrderForViewer(id, sp.t, user?.id ?? null))!; } catch (e) { console.error(e); }
  }

  const justPaid = sp.status === "approved" || sp.collection_status === "approved";
  return (
    <div className="container-page max-w-5xl py-8">
      {order.status === "pending_payment" && (
        <div className="mb-6 rounded-2xl bg-sun-100 p-5">
          <p className="font-display text-xl font-extrabold text-navy">{sp.status === "pending" || sp.collection_status === "pending" ? "Pagamento em processamento" : "Falta só o pagamento"}</p>
          <p className="text-sm">
            {sp.pagamento === "erro" ? "O pagamento não abriu agora. Tente de novo em alguns minutos ou fale com a gente pelo WhatsApp." : sp.status === "rejected" ? "O pagamento não foi aprovado. Você pode tentar de novo com outra forma de pagamento." : "Assim que o pagamento for aprovado, você recebe um e-mail e o pedido entra em separação."}
          </p>
          {serverEnv().mpAccessToken ? (
            <form action={payAgain} className="mt-3">
              <input type="hidden" name="id" value={order.id} /><input type="hidden" name="t" value={order.access_token} />
              <button className="btn-sun">Pagar {brl(order.total)} agora</button>
            </form>
          ) : (
            <p className="mt-2 text-sm font-bold text-purple-800">Loja em configuração: o pagamento ainda não foi ligado.</p>
          )}
        </div>
      )}
      {justPaid && order.status !== "pending_payment" && (
        <div className="mb-6 rounded-2xl bg-green-50 p-5 text-green-900"><p className="font-display text-2xl font-extrabold">Obrigado pela compra! 🎉</p><p>O Davi já foi avisado e vai separar seu pedido.</p></div>
      )}
      <OrderView order={order} />
      <p className="mt-8 text-center text-sm text-ink/60">
        Guarde este link para acompanhar o pedido. Precisa cancelar, devolver ou trocar?{" "}
        <Link href={`/trocas?pedido=${order.number}&email=${encodeURIComponent(order.email)}&tipo=${order.status === "pending_payment" || order.status === "paid" || order.status === "preparing" ? "cancelamento" : "arrependimento"}#solicitar`} className="font-bold underline">Peça aqui</Link>.
      </p>
    </div>
  );
}

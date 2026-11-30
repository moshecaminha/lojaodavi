import "server-only";
import { supabaseService } from "@/lib/supabase/admin";
import { getPayment } from "@/lib/mercadopago";
import { sendEmail, orderEmails, adminOrderEmail } from "@/lib/email";

/** Consulta o pagamento no Mercado Pago (fonte da verdade) e atualiza o pedido. Idempotente. */
export async function syncPayment(paymentId: string) {
  const pay = await getPayment(paymentId);
  const orderId = pay.external_reference;
  if (!orderId) return { ok: false, reason: "sem external_reference" };
  const sb = supabaseService();
  const { data: order } = await sb.from("orders").select("id, number, access_token, customer_name, email, phone, total, status, shipping_method, shipping_cost, discount, coupon_code, shipping_address, gift_message, order_items(name, quantity, unit_price)").eq("id", orderId).maybeSingle();
  if (!order) return { ok: false, reason: "pedido não encontrado" };

  const status = pay.status; // approved | pending | in_process | rejected | cancelled | refunded | charged_back
  if (status === "approved") {
    // confere o valor pago com o total do pedido
    if (Math.abs(Number(pay.transaction_amount) - Number(order.total)) > 0.01) {
      await sb.from("order_events").insert({ order_id: order.id, status: order.status, message: `Atenção: valor pago (${pay.transaction_amount}) diferente do total do pedido.`, visible_to_customer: false });
      return { ok: false, reason: "valor divergente" };
    }
    if (order.status === "canceled") {
      // pagamento aprovado depois do cancelamento automático: reabre o pedido para não perder a venda
      await sb.from("orders").update({ status: "pending_payment" }).eq("id", order.id);
      await sb.from("order_events").insert({ order_id: order.id, status: "pending_payment", message: "Pagamento aprovado depois do cancelamento automático: pedido reaberto. Confira o estoque.", visible_to_customer: false });
      order.status = "pending_payment";
    }
    const wasPending = order.status === "pending_payment";
    const { error } = await sb.rpc("mark_order_paid", { p_order: order.id, p_payment_id: String(pay.id), p_method: pay.payment_type_id ?? null });
    if (error) throw new Error(error.message);
    if (wasPending) {
      await sendEmail(orderEmails.paid(order));
      await sendEmail(adminOrderEmail("pago", {
        ...order, total: Number(order.total), shipping_cost: Number(order.shipping_cost), discount: Number(order.discount),
        address: order.shipping_address as never, items: (order.order_items ?? []).map((i) => ({ ...i, unit_price: Number(i.unit_price) })),
        payment_method: pay.payment_type_id === "bank_transfer" ? "Pix" : pay.payment_type_id ?? null,
      }));
    }
    return { ok: true, status };
  }
  if (status === "refunded" || status === "charged_back") {
    await sb.from("orders").update({ status: "refunded", payment_status: status }).eq("id", order.id);
    return { ok: true, status };
  }
  if (order.status === "pending_payment") {
    await sb.from("orders").update({ payment_status: status, mp_payment_id: String(pay.id), payment_method: pay.payment_type_id ?? null }).eq("id", order.id);
  }
  return { ok: true, status };
}

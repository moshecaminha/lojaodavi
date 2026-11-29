import "server-only";
import crypto from "node:crypto";
import { MercadoPagoConfig, Payment, Preference } from "mercadopago";
import { env, serverEnv } from "@/lib/env";

function client() {
  const token = serverEnv().mpAccessToken;
  if (!token) throw new Error("Mercado Pago não configurado (MERCADOPAGO_ACCESS_TOKEN).");
  return new MercadoPagoConfig({ accessToken: token, options: { timeout: 10000 } });
}

export type PreferenceInput = {
  orderId: string;
  orderNumber: number;
  accessToken: string;
  payer: { name: string; email: string };
  items: { id: string; title: string; quantity: number; unit_price: number; picture_url?: string }[];
  shippingCost: number;
  discount: number;
};

export async function createPreference(input: PreferenceInput) {
  const items = input.items.map((i) => ({ ...i, currency_id: "BRL", category_id: "toys" }));
  // Desconto e frete entram como itens para o total bater exatamente com o pedido
  if (input.discount > 0) {
    items.push({ id: "desconto", title: "Desconto (cupom)", quantity: 1, unit_price: -input.discount, currency_id: "BRL", category_id: "others" });
  }
  if (input.shippingCost > 0) {
    items.push({ id: "frete", title: "Frete", quantity: 1, unit_price: input.shippingCost, currency_id: "BRL", category_id: "others" });
  }
  const back = `${env.siteUrl}/pedido/${input.orderId}?t=${input.accessToken}`;
  const pref = await new Preference(client()).create({
    body: {
      items,
      payer: { name: input.payer.name, email: input.payer.email },
      external_reference: input.orderId,
      back_urls: { success: back, pending: back, failure: back },
      auto_return: "approved",
      notification_url: `${env.siteUrl}/api/webhooks/mercadopago`,
      statement_descriptor: "LOJAODODAVI",
      payment_methods: { installments: 10 },
      metadata: { order_number: input.orderNumber },
    },
  });
  return { id: pref.id!, initPoint: pref.init_point!, sandboxInitPoint: pref.sandbox_init_point };
}

export async function getPayment(id: string) {
  return new Payment(client()).get({ id });
}

/** Valida a assinatura x-signature do webhook (documentação do Mercado Pago). */
export function verifyWebhookSignature(opts: { xSignature: string | null; xRequestId: string | null; dataId: string; secret: string }) {
  if (!opts.secret) return false;
  if (!opts.xSignature) return false;
  const parts = Object.fromEntries(
    opts.xSignature.split(",").map((p) => p.trim().split("=", 2) as [string, string]),
  );
  const ts = parts["ts"], v1 = parts["v1"];
  if (!ts || !v1) return false;
  const dataId = /^[a-z0-9]+$/i.test(opts.dataId) ? opts.dataId.toLowerCase() : opts.dataId;
  let manifest = `id:${dataId};`;
  if (opts.xRequestId) manifest += `request-id:${opts.xRequestId};`;
  manifest += `ts:${ts};`;
  const expected = crypto.createHmac("sha256", opts.secret).update(manifest).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(v1, "hex"));
  } catch {
    return false;
  }
}

import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";
import { verifyWebhookSignature } from "@/lib/mercadopago";
import { syncPayment } from "@/lib/payments";

// Notificações do Mercado Pago. Sempre consultamos o pagamento na API antes de mudar o pedido.
export async function POST(req: Request) {
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}) as Record<string, unknown>);
  const type = (body.type as string) || url.searchParams.get("type") || url.searchParams.get("topic");
  const dataId = String((body.data as { id?: string } | undefined)?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");

  if (type !== "payment" || !dataId) return NextResponse.json({ ignored: true });

  const { mpWebhookSecret } = serverEnv();
  if (mpWebhookSecret) {
    const valid = verifyWebhookSignature({
      xSignature: req.headers.get("x-signature"),
      xRequestId: req.headers.get("x-request-id"),
      dataId: url.searchParams.get("data.id") ?? dataId,
      secret: mpWebhookSecret,
    });
    if (!valid) return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });
  }

  try {
    const r = await syncPayment(dataId);
    return NextResponse.json(r);
  } catch (e) {
    console.error("webhook MP", e);
    return NextResponse.json({ error: "falha temporária" }, { status: 500 }); // MP tenta de novo
  }
}

export const dynamic = "force-dynamic";

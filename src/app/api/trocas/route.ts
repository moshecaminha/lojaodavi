import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseService } from "@/lib/supabase/admin";
import { hasSupabase, serverEnv } from "@/lib/env";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { sendEmail, returnEmails } from "@/lib/email";

// Pedido de cancelamento, arrependimento, troca ou garantia feito pelo site.
// Confirma o recebimento na hora, por e-mail, com número de protocolo (Decreto 7.962/2013, art. 5º, §4º).
const Body = z.object({
  orderNumber: z.coerce.number().int().min(1).max(99999999).optional().nullable(),
  name: z.string().trim().min(3).max(120),
  email: z.string().trim().toLowerCase().email().max(160),
  phone: z.string().trim().max(20).optional().nullable(),
  kind: z.enum(["cancelamento", "arrependimento", "defeito", "troca", "outro"]),
  items: z.string().trim().max(500).optional().nullable(),
  reason: z.string().trim().min(5).max(2000),
});

export async function POST(req: Request) {
  if (!hasSupabase || !serverEnv().serviceRoleKey) return NextResponse.json({ message: "Atendimento indisponível no momento. Tente mais tarde." }, { status: 503 });
  if (!rateLimit(`trocas:${clientIp(req)}`, 5, 10 * 60_000)) return NextResponse.json({ message: "Muitas solicitações seguidas. Aguarde alguns minutos." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Confira os campos: nome, e-mail, tipo e o que aconteceu são obrigatórios." }, { status: 400 });
  const b = parsed.data;
  const sb = supabaseService();

  // liga ao pedido só se número e e-mail baterem (não revela pedidos de outras pessoas)
  let orderId: string | null = null;
  if (b.orderNumber) {
    const { data: o } = await sb.from("orders").select("id, email").eq("number", b.orderNumber).maybeSingle();
    if (o && o.email.toLowerCase() === b.email) orderId = o.id;
  }
  const { data: row, error } = await sb
    .from("return_requests")
    .insert({ order_id: orderId, order_number: b.orderNumber ?? null, name: b.name, email: b.email, phone: b.phone || null, kind: b.kind, items: b.items || null, reason: b.reason })
    .select("id, protocol, created_at")
    .single();
  if (error || !row) return NextResponse.json({ message: "Não conseguimos registrar agora. Tente de novo em instantes." }, { status: 500 });

  if (orderId) {
    await sb.from("order_events").insert({ order_id: orderId, status: "info", message: `Solicitação de ${b.kind} aberta pelo cliente (protocolo ${row.protocol}).`, visible_to_customer: true });
  }
  const mail = { protocol: Number(row.protocol), name: b.name, email: b.email, phone: b.phone ?? null, kind: b.kind, orderNumber: b.orderNumber ?? null, orderMatched: Boolean(orderId), items: b.items ?? null, reason: b.reason, id: row.id };
  await sendEmail(returnEmails.received(mail));
  await sendEmail(returnEmails.admin(mail));
  return NextResponse.json({ ok: true, protocol: Number(row.protocol) });
}
export const dynamic = "force-dynamic";

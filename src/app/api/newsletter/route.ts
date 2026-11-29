import { NextResponse } from "next/server";
import { z } from "zod";
import { hasSupabase, serverEnv } from "@/lib/env";
import { supabaseService } from "@/lib/supabase/admin";
import { sendEmail, welcomeEmail } from "@/lib/email";
import { rateLimit, clientIp } from "@/lib/ratelimit";

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  name: z.string().trim().max(80).optional().nullable(),
  consent: z.literal(true),
  source: z.string().max(30).optional(),
  website: z.string().max(0).optional().nullable(), // isca anti-robô: precisa vir vazia
});
const WELCOME = "BEMVINDO10";

export async function POST(req: Request) {
  if (!rateLimit(`nl:${clientIp(req)}`, 5, 60_000)) return NextResponse.json({ message: "Muitas tentativas. Espere um minuto." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const consent = parsed.error.issues.some((i) => i.path[0] === "consent");
    return NextResponse.json({ message: consent ? "Marque a caixa de autorização para receber o cupom." : "Confira o e-mail digitado." }, { status: 400 });
  }
  if (!hasSupabase || !serverEnv().serviceRoleKey) {
    return NextResponse.json({ message: "Cadastro indisponível enquanto a loja é configurada." }, { status: 503 });
  }
  const { email, name, source } = parsed.data;
  const sb = supabaseService();
  const { data: existing } = await sb.from("newsletter_subscribers").select("id, unsubscribe_token, unsubscribed_at").eq("email", email).maybeSingle();
  if (existing && !existing.unsubscribed_at) {
    return NextResponse.json({ message: `Você já está cadastrado! Use o cupom ${WELCOME} na primeira compra.` });
  }
  const { data, error } = existing
    ? await sb.from("newsletter_subscribers").update({ unsubscribed_at: null, name: name || null }).eq("id", existing.id).select("unsubscribe_token").single()
    : await sb.from("newsletter_subscribers").insert({ email, name: name || null, source: source ?? null, coupon_code: WELCOME }).select("unsubscribe_token").single();
  if (error || !data) return NextResponse.json({ message: "Não foi possível cadastrar agora. Tente de novo." }, { status: 500 });
  await sendEmail(welcomeEmail(email, WELCOME, data.unsubscribe_token));
  return NextResponse.json({ message: `Cadastro feito! Seu cupom é ${WELCOME} (10% na primeira compra). Também enviamos por e-mail.` });
}

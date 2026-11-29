import { NextResponse } from "next/server";
import { supabaseService } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

// Link "Parar os lembretes" dos e-mails (token do pedido ou do carrinho).
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  if (/^[0-9a-f-]{36}$/i.test(t)) {
    const sb = supabaseService();
    const { data: o } = await sb.from("orders").select("email").eq("access_token", t).maybeSingle();
    const { data: c } = o ? { data: null } : await sb.from("abandoned_carts").select("email").eq("token", t).maybeSingle();
    const email = (o?.email ?? c?.email)?.toLowerCase();
    if (email) await sb.from("email_optouts").upsert({ email });
  }
  return NextResponse.redirect(`${env.siteUrl}/newsletter-cancelada?lembretes=1`, 303);
}

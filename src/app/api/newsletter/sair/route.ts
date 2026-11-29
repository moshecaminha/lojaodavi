import { NextResponse } from "next/server";
import { hasSupabase } from "@/lib/env";
import { supabaseService } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  if (hasSupabase && /^[0-9a-f-]{36}$/i.test(t)) {
    await supabaseService().from("newsletter_subscribers").update({ unsubscribed_at: new Date().toISOString() }).eq("unsubscribe_token", t);
  }
  return NextResponse.redirect(`${env.siteUrl}/newsletter-cancelada`);
}

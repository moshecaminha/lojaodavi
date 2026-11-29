import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";

const csv = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;

export async function GET() {
  const me = await getProfile();
  if (me?.role !== "admin") return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  const sb = await supabaseServer();
  const { data } = await sb.from("newsletter_subscribers").select("email, name, source, created_at").is("unsubscribed_at", null).order("created_at");
  const body = ["email,nome,origem,data", ...(data ?? []).map((s) => [s.email, s.name, s.source, s.created_at].map(csv).join(","))].join("\n");
  return new NextResponse("﻿" + body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="newsletter-lojao.csv"' } });
}

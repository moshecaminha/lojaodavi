import { NextResponse } from "next/server";
import { runReminders } from "@/lib/remarketing";
import { hasSupabase, serverEnv } from "@/lib/env";

// Chamado de hora em hora (Supabase pg_cron) e 1x por dia pela Vercel, como reserva.
async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  if (!hasSupabase || !serverEnv().serviceRoleKey) return NextResponse.json({ ok: false, reason: "banco não configurado" }, { status: 503 });
  const r = await runReminders();
  return NextResponse.json({ ok: true, ...r });
}
export const GET = handle;
export const POST = handle;
export const dynamic = "force-dynamic";

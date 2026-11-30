import { NextResponse } from "next/server";

// Diagnóstico das integrações (protegido pelo CRON_SECRET). Nunca devolve as chaves, só o tipo e se funcionam.
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  const t = process.env.MERCADOPAGO_ACCESS_TOKEN || "";
  const kind = t.startsWith("TEST-") ? "TEST" : t.startsWith("APP_USR-") ? "APP_USR" : t ? "outro" : "vazio";
  // Access Token tem 4+ blocos e ~70 caracteres; a Public Key é um UUID curto
  const looksLikePublicKey = /^(TEST|APP_USR)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t);
  let me: unknown = null;
  if (t) {
    const r = await fetch("https://api.mercadopago.com/users/me", { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    me = r.ok ? { status: r.status, id: j.id, site_id: j.site_id, test_user: Array.isArray(j.tags) ? j.tags.includes("test_user") : null, tags: j.tags, status_site: j.status?.site_status, sell_allowed: j.status?.sell?.allow, sell_codes: j.status?.sell?.codes } : { status: r.status, message: j.message ?? j.error };
  }
  const sk = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return NextResponse.json({
    mercadopago: { kind, length: t.length, looksLikePublicKey, me },
    supabase_secret: sk.startsWith("sb_secret_") ? "sb_secret" : sk.startsWith("eyJ") ? "jwt" : sk ? "outro" : "vazio",
  });
}
export const dynamic = "force-dynamic";

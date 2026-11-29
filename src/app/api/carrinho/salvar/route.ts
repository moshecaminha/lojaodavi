import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseService } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { hasSupabase, serverEnv } from "@/lib/env";
import { rateLimit, clientIp } from "@/lib/ratelimit";

// Guarda o carrinho de quem digitou o e-mail no checkout, para o lembrete de carrinho abandonado.
const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  name: z.string().trim().max(120).optional().nullable(),
  items: z.array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(10) })).min(1).max(30),
});

export async function POST(req: Request) {
  if (!hasSupabase || !serverEnv().serviceRoleKey) return NextResponse.json({ ok: false }, { status: 202 });
  if (!rateLimit(`cart:${clientIp(req)}`, 20, 60_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { email, name, items } = parsed.data;
  const sb = supabaseService();
  const { data: prods } = await sb.from("products").select("id, price").in("id", items.map((i) => i.productId));
  const subtotal = items.reduce((s, i) => s + Number(prods?.find((p) => p.id === i.productId)?.price ?? 0) * i.quantity, 0);
  const { data: { user } } = await (await supabaseServer()).auth.getUser();
  const now = new Date().toISOString();
  const { data: open } = await sb.from("abandoned_carts").select("id").ilike("email", email).is("recovered_at", null).maybeSingle();
  if (open) {
    // carrinho mudou: recomeça a contagem dos lembretes
    await sb.from("abandoned_carts").update({ items, subtotal, name: name || null, user_id: user?.id ?? null, updated_at: now, reminder_count: 0, last_reminder_at: null }).eq("id", open.id);
  } else {
    await sb.from("abandoned_carts").insert({ email, items, subtotal, name: name || null, user_id: user?.id ?? null });
  }
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { hasSupabase } from "@/lib/env";
import { validateCoupon, couponLabel } from "@/lib/coupons";
import { rateLimit, clientIp } from "@/lib/ratelimit";

const Body = z.object({ code: z.string().min(1).max(40), subtotal: z.number().min(0).max(100000), email: z.string().email().optional() });

export async function POST(req: Request) {
  if (!rateLimit(`cupom:${clientIp(req)}`, 15, 60_000)) return NextResponse.json({ message: "Muitas tentativas. Espere um minuto." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Digite um cupom." }, { status: 400 });
  if (!hasSupabase) return NextResponse.json({ message: "Cupons ficam disponíveis quando a loja estiver conectada ao banco." }, { status: 503 });
  const r = await validateCoupon(parsed.data.code, parsed.data.subtotal, parsed.data.email);
  if (!r.ok) return NextResponse.json({ message: r.reason }, { status: 400 });
  const c = r.coupon;
  return NextResponse.json({ coupon: { code: c.code, type: c.type, value: c.value, label: couponLabel(c) } });
}

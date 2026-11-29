import "server-only";
import { supabaseService } from "@/lib/supabase/admin";
import { checkCoupon, type Coupon } from "@/lib/pricing";
import { brl } from "@/lib/format";

export const couponLabel = (c: Pick<Coupon, "type" | "value">) =>
  c.type === "percent" ? `${c.value}% de desconto` : c.type === "fixed" ? `${brl(c.value)} de desconto` : "Frete grátis";

export async function loadCoupon(code: string): Promise<Coupon | null> {
  const clean = code.trim().toUpperCase().slice(0, 40);
  if (!clean) return null;
  const { data } = await supabaseService().from("coupons").select("*").eq("code", clean).maybeSingle();
  if (!data) return null;
  return { ...data, value: Number(data.value), min_subtotal: Number(data.min_subtotal) } as Coupon;
}

export async function validateCoupon(code: string, subtotal: number, email?: string) {
  const c = await loadCoupon(code);
  let previous = false;
  if (c?.first_order_only && email) {
    const { data } = await supabaseService().rpc("has_previous_paid_order", { p_email: email });
    previous = Boolean(data);
  }
  return checkCoupon(c, subtotal, new Date(), previous);
}

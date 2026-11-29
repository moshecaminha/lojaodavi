import { NextResponse } from "next/server";
import { DEFAULT_SHIPPING, type ShippingSettings } from "@/lib/shipping";
import { quoteShippingFull } from "@/lib/shipping-quote";
import { getPublicSetting } from "@/lib/catalog";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const cep = (u.searchParams.get("cep") || "").replace(/\D/g, "");
  const peso = Math.min(Math.max(Number(u.searchParams.get("peso")) || 500, 100), 30000);
  const subtotal = Math.max(Number(u.searchParams.get("subtotal")) || 0, 0);
  const settings = await getPublicSetting<ShippingSettings>("shipping", DEFAULT_SHIPPING);
  const q = await quoteShippingFull(cep, peso, subtotal, settings);
  if (!q) return NextResponse.json({ message: "CEP inválido. Confira os 8 números." }, { status: 400 });
  return NextResponse.json(q);
}

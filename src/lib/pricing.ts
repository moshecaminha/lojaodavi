// Regras de preço do pedido — usadas no carrinho (estimativa) e no servidor (valor final).
export type PricedItem = { productId: string; price: number; quantity: number; weight_g: number };
export type Coupon = {
  code: string;
  type: "percent" | "fixed" | "free_shipping";
  value: number;
  min_subtotal: number;
  max_uses: number | null;
  used_count: number;
  first_order_only: boolean;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
};

export const MAX_QTY_PER_ITEM = 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

export function subtotalOf(items: PricedItem[]) {
  return round2(items.reduce((s, i) => s + i.price * i.quantity, 0));
}

export function weightOf(items: { weight_g: number; quantity: number }[]) {
  return items.reduce((s, i) => s + i.weight_g * i.quantity, 0) + 150; // + embalagem
}

export type CouponCheck = { ok: true; coupon: Coupon } | { ok: false; reason: string };

export function checkCoupon(c: Coupon | null, subtotal: number, now = new Date(), hasPreviousOrder = false): CouponCheck {
  if (!c || !c.active) return { ok: false, reason: "Cupom inválido." };
  if (c.starts_at && new Date(c.starts_at) > now) return { ok: false, reason: "Este cupom ainda não começou a valer." };
  if (c.ends_at && new Date(c.ends_at) < now) return { ok: false, reason: "Este cupom expirou." };
  if (c.max_uses !== null && c.used_count >= c.max_uses) return { ok: false, reason: "Este cupom esgotou." };
  if (subtotal < c.min_subtotal) {
    return { ok: false, reason: `Cupom válido para compras a partir de R$ ${c.min_subtotal.toFixed(2).replace(".", ",")}.` };
  }
  if (c.first_order_only && hasPreviousOrder) return { ok: false, reason: "Cupom válido só na primeira compra." };
  return { ok: true, coupon: c };
}

export function computeTotals(subtotal: number, shippingCost: number, coupon: Coupon | null) {
  let discount = 0;
  let shipping = shippingCost;
  if (coupon) {
    if (coupon.type === "percent") discount = round2(subtotal * Math.min(coupon.value, 100) / 100);
    if (coupon.type === "fixed") discount = Math.min(coupon.value, subtotal);
    if (coupon.type === "free_shipping") shipping = 0;
  }
  discount = round2(discount);
  const total = round2(Math.max(0, subtotal - discount) + shipping);
  return { subtotal, discount, shipping: round2(shipping), total };
}

/** Preço que vale agora: promoção ativa (dentro do prazo e menor que o preço) ou o preço normal. */
export function effectivePrice(p: { price: number | string; promo_price?: number | string | null; promo_ends_at?: string | null }, now = new Date()) {
  const price = Number(p.price);
  const promo = p.promo_price === null || p.promo_price === undefined ? null : Number(p.promo_price);
  const active = promo !== null && promo > 0 && promo < price && (!p.promo_ends_at || new Date(p.promo_ends_at) > now);
  return { price: active ? promo! : price, onPromo: active, regular: price };
}

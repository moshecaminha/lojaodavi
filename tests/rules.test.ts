// Regras de negócio puras: preço, cupom, frete, CPF e assinatura do webhook.
import { describe, it, expect, vi } from "vitest";
import crypto from "node:crypto";

vi.mock("server-only", () => ({}));

import { computeTotals, checkCoupon, subtotalOf, weightOf, effectivePrice, type Coupon } from "@/lib/pricing";
import { quoteShipping, stateFromCep } from "@/lib/shipping";
import { isValidCpf, installments, discountPct } from "@/lib/format";
import { verifyWebhookSignature } from "@/lib/mercadopago";
import catalog from "@/data/catalog.json";

const coupon = (over: Partial<Coupon> = {}): Coupon => ({
  code: "BEMVINDO10", type: "percent", value: 10, min_subtotal: 0, max_uses: null, used_count: 0,
  first_order_only: false, starts_at: null, ends_at: null, active: true, ...over,
});

describe("catálogo", () => {
  it("tem 95 produtos entre R$ 19 e R$ 250, com margem positiva e preço abaixo do varejo", () => {
    expect(catalog.products).toHaveLength(95);
    for (const p of catalog.products) {
      expect(p.price).toBeGreaterThanOrEqual(19.9);
      expect(p.price).toBeLessThanOrEqual(250);
      expect(p.price).toBeGreaterThan(p.cost);
      if (p.compare_at_price !== null) expect(p.compare_at_price).toBeGreaterThan(p.price);
    }
  });
  it("não repete SKU nem endereço", () => {
    expect(new Set(catalog.products.map((p) => p.sku)).size).toBe(95);
    expect(new Set(catalog.products.map((p) => p.slug)).size).toBe(95);
  });
  it("preço cobre custo, embalagem, nota, imposto (4%) e taxa do Mercado Pago com pelo menos 30% de margem", () => {
    for (const p of catalog.products) {
      const net = (p.price * (1 - 0.0499 - 0.04) - p.cost - 3 - 0.5) / p.price;
      expect(net, p.name).toBeGreaterThan(0.3);
    }
  });
  it("todo produto tem NCM no formato oficial e origem", () => {
    for (const p of catalog.products) {
      expect(p.ncm, p.name).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
      expect([0, 1, 2]).toContain(p.origin);
    }
  });
  it("não vende licenciado de margem baixa", () => {
    expect(catalog.products.some((p) => /squishmallows|wwe/i.test(p.name))).toBe(false);
  });
  it("toda categoria usada existe", () => {
    const cats = new Set(catalog.categories.map((c) => c.slug));
    expect(catalog.products.every((p) => cats.has(p.category))).toBe(true);
  });
});

describe("totais do pedido", () => {
  const items = [{ productId: "a", price: 59.9, quantity: 2, weight_g: 420 }, { productId: "b", price: 39.9, quantity: 1, weight_g: 250 }];
  it("soma subtotal sem erro de centavos", () => expect(subtotalOf(items)).toBe(159.7));
  it("soma peso com embalagem", () => expect(weightOf(items)).toBe(420 * 2 + 250 + 150));
  it("aplica cupom de 10%", () => expect(computeTotals(159.7, 20, coupon())).toEqual({ subtotal: 159.7, discount: 15.97, shipping: 20, total: 163.73 }));
  it("cupom de valor fixo nunca deixa o total negativo", () => expect(computeTotals(30, 10, coupon({ type: "fixed", value: 50 })).total).toBe(10));
  it("cupom de frete grátis zera só o frete", () => expect(computeTotals(100, 25, coupon({ type: "free_shipping", value: 0 }))).toEqual({ subtotal: 100, discount: 0, shipping: 0, total: 100 }));
  it("percentual acima de 100 é limitado", () => expect(computeTotals(100, 0, coupon({ value: 150 })).total).toBe(0));
});

describe("promoção", () => {
  it("vale dentro do prazo e só se for menor que o preço", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    expect(effectivePrice({ price: 99.9, promo_price: 79.9, promo_ends_at: "2026-12-24T23:59:59-03:00" }, now)).toEqual({ price: 79.9, onPromo: true, regular: 99.9 });
    expect(effectivePrice({ price: 99.9, promo_price: 79.9, promo_ends_at: "2026-11-30T23:59:59-03:00" }, now).price).toBe(99.9);
    expect(effectivePrice({ price: 99.9, promo_price: 109.9, promo_ends_at: null }, now).price).toBe(99.9);
    expect(effectivePrice({ price: "59.90", promo_price: null }, now).price).toBe(59.9);
  });
});

describe("validação de cupom", () => {
  it("aceita cupom válido", () => expect(checkCoupon(coupon(), 100).ok).toBe(true));
  it("recusa inativo, expirado, esgotado e abaixo do mínimo", () => {
    expect(checkCoupon(coupon({ active: false }), 100).ok).toBe(false);
    expect(checkCoupon(coupon({ ends_at: "2020-01-01T00:00:00Z" }), 100).ok).toBe(false);
    expect(checkCoupon(coupon({ max_uses: 5, used_count: 5 }), 100).ok).toBe(false);
    expect(checkCoupon(coupon({ min_subtotal: 149 }), 100).ok).toBe(false);
  });
  it("cupom de primeira compra recusa quem já comprou", () => {
    expect(checkCoupon(coupon({ first_order_only: true }), 100, new Date(), true).ok).toBe(false);
    expect(checkCoupon(coupon({ first_order_only: true }), 100, new Date(), false).ok).toBe(true);
  });
});

describe("frete", () => {
  it("descobre o estado pelo CEP", () => {
    expect(stateFromCep("50030-230")).toBe("PE");
    expect(stateFromCep("01310-100")).toBe("SP");
    expect(stateFromCep("90010-000")).toBe("RS");
    expect(stateFromCep("69900-000")).toBe("AC");
    expect(stateFromCep("123")).toBeNull();
  });
  it("frete local é mais barato que para o Sul, e SEDEX mais rápido que PAC", () => {
    const local = quoteShipping("50030230", 800, 50)!;
    const sul = quoteShipping("90010000", 800, 50)!;
    expect(local.options[0].price).toBeLessThan(sul.options[0].price);
    expect(local.options[1].days).toBeLessThan(local.options[0].days);
  });
  it("PAC grátis acima do valor configurado", () => {
    const q = quoteShipping("01310100", 800, 199)!;
    expect(q.options[0].price).toBe(0);
    expect(q.options[1].price).toBeGreaterThan(0);
  });
  it("cobra peso extra", () => {
    expect(quoteShipping("01310100", 3500, 0)!.options[0].price).toBeGreaterThan(quoteShipping("01310100", 900, 0)!.options[0].price);
  });
});

describe("formatos", () => {
  it("valida CPF", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isValidCpf("529.982.247-24")).toBe(false);
  });
  it("parcelas de no mínimo R$ 20 e no máximo 10x", () => {
    expect(installments(59.9).n).toBe(2);
    expect(installments(189.9).n).toBe(9);
    expect(installments(999).n).toBe(10);
  });
  it("percentual de desconto", () => expect(discountPct(59.9, 79.9)).toBe(25));
});

describe("assinatura do webhook do Mercado Pago", () => {
  const secret = "segredo-teste";
  const sign = (id: string, req: string, ts: string) => crypto.createHmac("sha256", secret).update(`id:${id};request-id:${req};ts:${ts};`).digest("hex");
  it("aceita assinatura correta", () => {
    const v1 = sign("123456", "req-1", "1700000000");
    expect(verifyWebhookSignature({ xSignature: `ts=1700000000,v1=${v1}`, xRequestId: "req-1", dataId: "123456", secret })).toBe(true);
  });
  it("recusa assinatura adulterada ou ausente", () => {
    const v1 = sign("123456", "req-1", "1700000000");
    expect(verifyWebhookSignature({ xSignature: `ts=1700000000,v1=${v1}`, xRequestId: "req-1", dataId: "999999", secret })).toBe(false);
    expect(verifyWebhookSignature({ xSignature: null, xRequestId: "req-1", dataId: "123456", secret })).toBe(false);
    expect(verifyWebhookSignature({ xSignature: "ts=1,v1=zz", xRequestId: "req-1", dataId: "123456", secret })).toBe(false);
  });
});

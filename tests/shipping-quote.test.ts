// Cotação completa de frete: entrega local por raio, Correios fora do raio e frete grátis a partir de R$ 300.
import { describe, it, expect, vi, afterEach } from "vitest";
vi.mock("server-only", () => ({}));
import { quoteShippingFull } from "@/lib/shipping-quote";

const geo = (lat: number, lng: number) => vi.fn(async () => new Response(JSON.stringify({ lat: String(lat), lng: String(lng) }), { status: 200 }));
afterEach(() => { vi.unstubAllGlobals(); delete process.env.MELHORENVIO_TOKEN; });

describe("frete completo", () => {
  it("vizinho em Candeias (≈2 km) paga R$ 4,90 de entrega local", async () => {
    vi.stubGlobal("fetch", geo(-8.182, -34.912));
    const q = await quoteShippingFull("54440-000", 500, 50);
    expect(q!.options).toHaveLength(1);
    expect(q!.options[0]).toMatchObject({ id: "local", price: 4.9 });
    expect(q!.options[0].note).toContain("a depender da disponibilidade de entrega imediata do produto");
  });
  it("Recife Antigo (≈16 km) paga R$ 12,90 e fica grátis a partir de R$ 300", async () => {
    vi.stubGlobal("fetch", geo(-8.0631, -34.8711));
    expect((await quoteShippingFull("50030-230", 500, 100))!.options[0].price).toBe(12.9);
    expect((await quoteShippingFull("50030-231", 500, 300))!.options[0]).toMatchObject({ id: "local", price: 0 });
  });
  it("Caruaru (≈120 km) sai pelos Correios", async () => {
    vi.stubGlobal("fetch", geo(-8.2849, -35.9699));
    const q = await quoteShippingFull("55000-000", 500, 100);
    expect(q!.options.map((o) => o.id)).toEqual(["pac", "sedex"]);
  });
  it("outro estado usa Correios pelo Melhor Envio quando há token", async () => {
    process.env.MELHORENVIO_TOKEN = "t";
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([{ id: 1, price: "31.40", delivery_time: 8 }, { id: 2, price: "58.10", delivery_time: 4 }]), { status: 200 })));
    const q = await quoteShippingFull("01310-100", 500, 100);
    expect(q!.options).toEqual([
      expect.objectContaining({ id: "pac", price: 31.4, days: 10 }),
      expect.objectContaining({ id: "sedex", price: 58.1, days: 6 }),
    ]);
    const free = await quoteShippingFull("01310-100", 500, 350);
    expect(free!.options[0]).toMatchObject({ id: "pac", price: 0 });
  });
  it("sem localização do CEP, cai nos Correios (tabela)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    const q = await quoteShippingFull("54999-999", 500, 100);
    expect(q!.options[0].id).toBe("pac");
  });
});

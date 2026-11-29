import "server-only";
import { quoteShipping, distanceKm, localPrice, stateFromCep, DEFAULT_SHIPPING, type ShippingOption, type ShippingSettings } from "@/lib/shipping";

// Cotação completa:
// 1) até o raio da entrega local (a partir do CEP de origem) → entrega local com preço por faixa;
// 2) fora do raio → Correios (PAC/SEDEX) pelo Melhor Envio, se o token estiver configurado;
// 3) se o Melhor Envio não estiver ligado ou não responder → tabela de referência dos Correios.
// Frete grátis a partir de `free_above` (entrega local e PAC).

type Geo = { lat: number; lng: number };

/** Aviso que sempre acompanha a entrega local. */
export const LOCAL_NOTE = "a depender da disponibilidade de entrega imediata do produto";
const geoCache = new Map<string, Geo | null>();

async function fetchJson(url: string, ms = 3500, init?: RequestInit) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

// Localização do CEP: endereço pelo ViaCEP e coordenadas pelo OpenStreetMap (rua + bairro + cidade),
// que é bem mais preciso que o "centro do CEP". Serviços de CEP com coordenadas ficam como plano B.
async function nominatim(q: string): Promise<Geo | null> {
  const r = await fetchJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&q=${encodeURIComponent(q)}`, 3500, {
    headers: { "User-Agent": "LojaoDoDavi/1.0 (frete; contato@lojaododavi.com.br)", "Accept-Language": "pt-BR" },
  });
  const hit = Array.isArray(r) ? r[0] : null;
  return hit?.lat && hit?.lon ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
}

export async function geocodeCep(cep: string): Promise<Geo | null> {
  if (geoCache.has(cep)) return geoCache.get(cep)!;
  let geo: Geo | null = null;
  const v = await fetchJson(`https://viacep.com.br/ws/${cep}/json/`);
  if (v && !v.erro && v.localidade) {
    const city = `${v.localidade}, ${v.uf}, Brasil`;
    if (v.logradouro) geo = await nominatim(`${v.logradouro}, ${v.bairro ? v.bairro + ", " : ""}${city}`);
    if (!geo && v.logradouro) geo = await nominatim(`${v.logradouro}, ${city}`);
    if (!geo && v.bairro) geo = await nominatim(`${v.bairro}, ${city}`);
  }
  if (!geo) {
    const a = await fetchJson(`https://cep.awesomeapi.com.br/json/${cep}`);
    if (a?.lat && a?.lng) geo = { lat: Number(a.lat), lng: Number(a.lng) };
  }
  if (!geo) {
    const b = await fetchJson(`https://brasilapi.com.br/api/cep/v2/${cep}`);
    const c = b?.location?.coordinates;
    if (c?.latitude && c?.longitude) geo = { lat: Number(c.latitude), lng: Number(c.longitude) };
  }
  if (geo && (!Number.isFinite(geo.lat) || !Number.isFinite(geo.lng))) geo = null;
  geoCache.set(cep, geo);
  return geo;
}

async function correiosViaMelhorEnvio(cep: string, weightGrams: number, subtotal: number, s: ShippingSettings) {
  const token = process.env.MELHORENVIO_TOKEN;
  if (!token) return null;
  const base = process.env.MELHORENVIO_SANDBOX === "1" ? "https://sandbox.melhorenvio.com.br" : "https://www.melhorenvio.com.br";
  const body = {
    from: { postal_code: s.origin_cep ?? DEFAULT_SHIPPING.origin_cep },
    to: { postal_code: cep },
    package: { height: 12, width: 20, length: 25, weight: Math.max(weightGrams, 300) / 1000 },
    options: { insurance_value: Math.round(subtotal * 100) / 100, receipt: false, own_hand: false },
    services: "1,2", // Correios PAC e SEDEX
  };
  const res = await fetchJson(`${base}/api/v2/me/shipment/calculate`, 6000, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, "User-Agent": "Lojao do Davi (contato@lojaododavi.com.br)" },
    body: JSON.stringify(body),
  });
  if (!Array.isArray(res)) return null;
  const opt = (id: "pac" | "sedex", meId: number): ShippingOption | null => {
    const r = res.find((x: { id: number; price?: string; error?: string }) => x.id === meId && !x.error && x.price);
    return r ? { id, name: id === "pac" ? "PAC (Correios)" : "SEDEX (Correios)", price: Number(r.custom_price ?? r.price), days: Number(r.custom_delivery_time ?? r.delivery_time) + s.handling_days } : null;
  };
  const list = [opt("pac", 1), opt("sedex", 2)].filter(Boolean) as ShippingOption[];
  return list.length ? list : null;
}

export async function quoteShippingFull(
  cepRaw: string,
  weightGrams: number,
  subtotal: number,
  settings: ShippingSettings = DEFAULT_SHIPPING,
): Promise<{ state: string; options: ShippingOption[]; distanceKm?: number } | null> {
  const s = { ...DEFAULT_SHIPPING, ...settings };
  const cep = (cepRaw || "").replace(/\D/g, "");
  const state = stateFromCep(cep);
  if (!state) return null;
  const free = subtotal >= s.free_above;

  // 1) entrega local
  if (state === s.origin_state && s.origin_lat != null && s.origin_lng != null && s.local_tiers?.length) {
    const geo = cep === s.origin_cep ? { lat: s.origin_lat, lng: s.origin_lng } : await geocodeCep(cep);
    if (geo) {
      const km = Math.round(distanceKm({ lat: s.origin_lat, lng: s.origin_lng }, geo) * 10) / 10;
      const price = localPrice(km, s.local_tiers);
      if (price != null) {
        return {
          state,
          distanceKm: km,
          options: [{ id: "local", name: free ? "Entrega local grátis" : "Entrega local (motoboy)", price: free ? 0 : price, days: 2, note: `${LOCAL_NOTE} · ${km.toLocaleString("pt-BR")} km da loja` }],
        };
      }
    }
  }

  // 2) Correios
  const me = await correiosViaMelhorEnvio(cep, weightGrams, subtotal, s);
  const options = me ?? quoteShipping(cep, weightGrams, 0, s)!.options;
  return {
    state,
    options: options.map((o) => (o.id === "pac" && free ? { ...o, name: "Frete grátis (PAC)", price: 0 } : o)),
  };
}

// Frete por tabela (sem integração externa). Quando o Melhor Envio for ligado,
// esta tabela continua como plano B se a API não responder.

export type ShippingOption = {
  id: "local" | "pac" | "sedex";
  name: string;
  price: number;
  days: number;
  note?: string;
};

export type ShippingSettings = {
  free_above: number;
  handling_days: number;
  origin_state: string;
  origin_cep?: string;
  origin_lat?: number;
  origin_lng?: number;
  /** entrega local por raio: [até km, preço] em ordem crescente */
  local_tiers?: [number, number][];
};

// Origem: Av. Bernardo Vieira de Melo, Candeias, Jaboatão dos Guararapes (CEP 54440-620)
export const DEFAULT_SHIPPING: ShippingSettings = {
  free_above: 300,
  handling_days: 2,
  origin_state: "PE",
  origin_cep: "54440620",
  origin_lat: -8.1981657,
  origin_lng: -34.918418,
  local_tiers: [[5, 4.9], [10, 9.9], [20, 12.9], [30, 14.9]],
};

/** Distância em linha reta (km) entre dois pontos. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Preço da entrega local para a distância, ou null se estiver fora do raio. */
export function localPrice(km: number, tiers = DEFAULT_SHIPPING.local_tiers!): number | null {
  const hit = [...tiers].sort((a, b) => a[0] - b[0]).find(([max]) => km <= max);
  return hit ? hit[1] : null;
}

const CEP_RANGES: [number, number, string][] = [
  [1000, 19999, "SP"], [20000, 28999, "RJ"], [29000, 29999, "ES"], [30000, 39999, "MG"],
  [40000, 48999, "BA"], [49000, 49999, "SE"], [50000, 56999, "PE"], [57000, 57999, "AL"],
  [58000, 58999, "PB"], [59000, 59999, "RN"], [60000, 63999, "CE"], [64000, 64999, "PI"],
  [65000, 65999, "MA"], [66000, 68899, "PA"], [68900, 68999, "AP"], [69000, 69299, "AM"],
  [69300, 69399, "RR"], [69400, 69899, "AM"], [69900, 69999, "AC"], [70000, 72799, "DF"],
  [72800, 72999, "GO"], [73000, 73699, "DF"], [73700, 76799, "GO"], [76800, 76999, "RO"],
  [77000, 77999, "TO"], [78000, 78899, "MT"], [79000, 79999, "MS"], [80000, 87999, "PR"],
  [88000, 89999, "SC"], [90000, 99999, "RS"],
];

const REGION: Record<string, "NE" | "SE" | "S" | "CO" | "N"> = {
  BA: "NE", SE: "NE", PE: "NE", AL: "NE", PB: "NE", RN: "NE", CE: "NE", PI: "NE", MA: "NE",
  SP: "SE", RJ: "SE", ES: "SE", MG: "SE",
  PR: "S", SC: "S", RS: "S",
  DF: "CO", GO: "CO", MT: "CO", MS: "CO",
  PA: "N", AP: "N", AM: "N", RR: "N", AC: "N", RO: "N", TO: "N",
};

export function stateFromCep(cep: string): string | null {
  const d = (cep || "").replace(/\D/g, "");
  if (d.length !== 8) return null;
  const prefix = Number(d.slice(0, 5));
  const hit = CEP_RANGES.find(([a, b]) => prefix >= a && prefix <= b);
  return hit ? hit[2] : null;
}

// [base PAC, por kg extra PAC, prazo PAC, base SEDEX, por kg extra SEDEX, prazo SEDEX]
type Zone = "local" | "regiao" | "proxima" | "distante";
const TABLE: Record<Zone, [number, number, number, number, number, number]> = {
  local: [14.9, 3, 3, 22.9, 5, 1],
  regiao: [19.9, 4, 6, 32.9, 7, 3],
  proxima: [26.9, 5, 8, 44.9, 9, 4],
  distante: [32.9, 6, 11, 59.9, 12, 5],
};

function zoneFor(dest: string, origin: string): Zone {
  if (dest === origin) return "local";
  const r1 = REGION[dest], r2 = REGION[origin];
  if (r1 === r2) return "regiao";
  if ((r2 === "NE" && (r1 === "SE" || r1 === "N")) || (r2 === "SE" && r1 !== "N")) return "proxima";
  return "distante";
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function quoteShipping(
  cep: string,
  weightGrams: number,
  subtotal: number,
  settings: ShippingSettings = DEFAULT_SHIPPING,
): { state: string; options: ShippingOption[] } | null {
  const state = stateFromCep(cep);
  if (!state) return null;
  const zone = zoneFor(state, settings.origin_state);
  const [pacBase, pacKg, pacDays, sdxBase, sdxKg, sdxDays] = TABLE[zone];
  const extraKg = Math.max(0, Math.ceil((weightGrams - 1000) / 1000));
  const free = subtotal >= settings.free_above;
  const options: ShippingOption[] = [
    {
      id: "pac",
      name: free ? "Frete grátis (PAC)" : "PAC",
      price: free ? 0 : round2(pacBase + extraKg * pacKg),
      days: pacDays + settings.handling_days,
    },
    { id: "sedex", name: "SEDEX", price: round2(sdxBase + extraKg * sdxKg), days: sdxDays + settings.handling_days },
  ];
  return { state, options };
}

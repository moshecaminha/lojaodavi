const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const brl = (v: number | string) => brlFmt.format(Number(v));

export const installments = (total: number, max = 10, minParcel = 20) => {
  const n = Math.max(1, Math.min(max, Math.floor(total / minParcel)));
  return { n, value: total / n };
};

export const discountPct = (price: number, compareAt?: number | null) =>
  compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;

export const onlyDigits = (s: string) => (s || "").replace(/\D/g, "");

export const formatCep = (cep: string) => {
  const d = onlyDigits(cep).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

export const dateTimeBR = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Recife" });

export const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  pending_payment: { label: "Aguardando pagamento", tone: "bg-sun-100 text-ink" },
  paid: { label: "Pagamento aprovado", tone: "bg-green-100 text-green-900" },
  preparing: { label: "Em separação", tone: "bg-blue-100 text-blue-900" },
  shipped: { label: "Enviado", tone: "bg-purple-100 text-purple-900" },
  delivered: { label: "Entregue", tone: "bg-green-200 text-green-900" },
  canceled: { label: "Cancelado", tone: "bg-red-100 text-red-900" },
  refunded: { label: "Estornado", tone: "bg-gray-200 text-gray-800" },
};

export const isValidCpf = (raw: string) => {
  const c = onlyDigits(raw);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(c[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(c[9]) && calc(10) === Number(c[10]);
};

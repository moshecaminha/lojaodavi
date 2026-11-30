import { getPublicSetting, DEFAULT_STORE, type StoreSetting } from "@/lib/catalog";
import { DEFAULT_SHIPPING, type ShippingSettings } from "@/lib/shipping";
import { env } from "@/lib/env";

export const LEGAL_UPDATED = "29/11/2026";

/** Dados da loja e do frete usados nas políticas (tudo editável em Admin → Configurações). */
export async function legalContext() {
  const [store, ship] = await Promise.all([
    getPublicSetting<StoreSetting>("store", DEFAULT_STORE),
    getPublicSetting<ShippingSettings>("shipping", DEFAULT_SHIPPING),
  ]);
  const s = { ...DEFAULT_STORE, ...store };
  const shipping = { ...DEFAULT_SHIPPING, ...ship };
  const seller = s.legal_name || s.responsible || s.name;
  const doc = s.cnpj ? (s.cnpj.replace(/\D/g, "").length === 11 ? `CPF ${s.cnpj}` : `CNPJ ${s.cnpj}`) : "";
  return { s, shipping, seller, doc, site: env.siteUrl.replace(/^https?:\/\//, "") };
}

export const brlPlain = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

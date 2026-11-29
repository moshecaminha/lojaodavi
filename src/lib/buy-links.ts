// Links curtos de "pagamento imediato": /comprar/<apelido> coloca o produto no carrinho e abre o checkout.
// Qualquer produto também funciona pelo próprio endereço: /comprar/<slug-do-produto>.
export const BUY_ALIASES: Record<string, string> = {
  renas: "caixa-christmas-squishy-bun-com-6-renas",
  dumpling: "squish-dumpling-de-natal-rena",
  gel: "kit-3-mini-squish-bola-de-gel-transparente",
  cubo: "squish-cubo-de-gelo-elastico-com-glitter",
  malte: "squish-bola-de-malte-rosa-e-azul-6-cm",
  mochi: "kit-5-squish-mochi-bichinhos",
};
export const buyPath = (slug: string) => {
  const alias = Object.entries(BUY_ALIASES).find(([, s]) => s === slug)?.[0];
  return `/comprar/${alias ?? slug}`;
};

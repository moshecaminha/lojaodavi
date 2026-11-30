import "server-only";
import { env, serverEnv } from "@/lib/env";
import { brl } from "@/lib/format";

type Mail = { to: string | string[]; subject: string; html: string; replyTo?: string };

/** Envia e-mail pelo Resend. Sem chave configurada, só registra no log (não quebra o fluxo). */
export async function sendEmail(mail: Mail) {
  const { resendKey, emailFrom } = serverEnv();
  if (!resendKey) {
    console.info(`[email desligado] para=${mail.to} assunto="${mail.subject}"`);
    return { skipped: true };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: emailFrom, to: Array.isArray(mail.to) ? mail.to : [mail.to], subject: mail.subject, html: mail.html, reply_to: mail.replyTo || process.env.EMAIL_REPLY_TO || serverEnv().orderNotify[0] }),
  });
  if (!res.ok) console.error("Falha ao enviar e-mail", res.status, await res.text());
  return { skipped: false, ok: res.ok };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  const assets = "https://lojao-do-davi.vercel.app/brand"; // endereço fixo: as imagens não quebram se o domínio mudar
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;background:#FFF4CC;font-family:'Trebuchet MS',Arial,Helvetica,sans-serif;color:#13203D">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 6px 0 #FFC20E">
    <tr><td style="background:#0E2354;padding:22px;text-align:center"><img src="${assets}/logo-negativo.png" alt="Lojão do Davi" width="170" style="display:inline-block;width:170px;height:auto;border:0"></td></tr>
    <tr><td style="height:10px;background:#FFC20E;line-height:10px;font-size:0">&nbsp;</td></tr>
    <tr><td style="padding:28px 28px 20px;font-size:15px;line-height:1.55">
      <h1 style="font-size:25px;line-height:1.2;margin:0 0 12px;color:#0E2354">${title}</h1>
      ${body}
    </td></tr>
    <tr><td style="background:#F4F6FB;padding:18px;text-align:center;font-size:13px;color:#3A4560">
      <b>Lojão do Davi</b> · brinquedos escolhidos e testados pelo Davi<br>Frete grátis acima de R$ 300 · Entrega local na Grande Recife
    </td></tr>
  </table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="text-align:center;margin:26px 0 8px"><a href="${href}" style="display:inline-block;background:#FFC20E;color:#0E2354;font-weight:800;font-size:17px;padding:15px 30px;border-radius:999px;text-decoration:none">${label}</a></p>`;

type OrderMail = {
  id: string;
  number: number;
  access_token: string;
  customer_name: string;
  email: string;
  total: number;
  tracking_code?: string | null;
  tracking_url?: string | null;
  items?: { name: string; quantity: number; unit_price: number }[];
};

const orderLink = (o: OrderMail) => `${env.siteUrl}/pedido/${o.id}?t=${o.access_token}`;

const itemsTable = (o: OrderMail) =>
  o.items?.length
    ? `<table width="100%" style="border-collapse:collapse;font-size:14px;margin:12px 0">${o.items
        .map((i) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${i.quantity}× ${esc(i.name)}</td><td align="right" style="border-bottom:1px solid #eee">${brl(i.unit_price * i.quantity)}</td></tr>`)
        .join("")}<tr><td style="padding-top:8px"><b>Total</b></td><td align="right" style="padding-top:8px"><b>${brl(o.total)}</b></td></tr></table>`
    : "";

export const orderEmails = {
  created: (o: OrderMail) => ({
    to: o.email,
    subject: `Recebemos seu pedido #${o.number} 🎉`,
    html: layout(`Oba, ${esc(o.customer_name.split(" ")[0])}! Pedido #${o.number} recebido`,
      `<p>Assim que o pagamento for aprovado, o Davi começa a separar tudo.</p>${itemsTable(o)}${button(orderLink(o), "Acompanhar pedido")}`),
  }),
  paid: (o: OrderMail) => ({
    to: o.email,
    subject: `Pagamento aprovado — pedido #${o.number}`,
    html: layout("Pagamento aprovado! ✅", `<p>Seu pedido #${o.number} já está sendo preparado com carinho.</p>${button(orderLink(o), "Ver meu pedido")}`),
  }),
  shipped: (o: OrderMail) => ({
    to: o.email,
    subject: `Seu pedido #${o.number} saiu para entrega 🚚`,
    html: layout("Pedido enviado! 🚚",
      `<p>Seu pedido #${o.number} foi postado.</p>${o.tracking_code ? `<p>Código de rastreio: <b>${esc(o.tracking_code)}</b></p>` : ""}${button(o.tracking_url || orderLink(o), "Rastrear entrega")}`),
  }),
  delivered: (o: OrderMail) => ({
    to: o.email,
    subject: `Pedido #${o.number} entregue 🎁`,
    html: layout("Chegou! 🎁", `<p>Esperamos que a criançada se divirta muito. Conta pra gente o que achou!</p>${button(`${env.siteUrl}`, "Voltar à loja")}`),
  }),
};

export const welcomeEmail = (to: string, coupon: string, unsubscribeToken: string) => ({
  to,
  subject: "Seu cupom de boas-vindas do Lojão do Davi 🎁",
  html: layout("Bem-vindo(a) ao Lojão do Davi!",
    `<p>Obrigado por se cadastrar. Aqui está seu presente:</p>
     <p style="text-align:center;font-size:28px;font-weight:bold;letter-spacing:2px;background:#FFF4CC;border:2px dashed #FFC20E;border-radius:12px;padding:14px">${esc(coupon)}</p>
     <p style="text-align:center">10% de desconto na primeira compra.</p>${button(env.siteUrl, "Ir às compras")}
     <p style="font-size:11px;color:#667;text-align:center">Não quer mais receber? <a href="${env.siteUrl}/api/newsletter/sair?t=${unsubscribeToken}">Cancelar inscrição</a></p>`),
});

// ── Cópia de cada pedido para a dona/dono da loja ─────────────────────────────
type AdminOrder = {
  id: string; number: number; customer_name: string; email: string; phone?: string | null; total: number;
  shipping_method?: string | null; shipping_cost?: number; discount?: number; coupon_code?: string | null;
  address?: { cep?: string; street?: string; number?: string; complement?: string | null; district?: string; city?: string; state?: string } | null;
  items?: { name: string; quantity: number; unit_price: number }[];
  gift_message?: string | null; payment_method?: string | null;
};

const row = (k: string, v: string) => `<tr><td style="padding:5px 0;color:#667;width:38%">${k}</td><td style="padding:5px 0"><b>${v}</b></td></tr>`;

export function adminOrderEmail(kind: "novo" | "pago", o: AdminOrder) {
  const { orderNotify } = serverEnv();
  const a = o.address;
  const phone = (o.phone || "").replace(/\D/g, "");
  const title = kind === "novo" ? `Novo pedido #${o.number} (aguardando pagamento)` : `Pagamento aprovado: pedido #${o.number}`;
  const html = layout(title, `
    <table width="100%" style="font-size:14px;border-collapse:collapse">
      ${row("Cliente", esc(o.customer_name))}
      ${row("E-mail", esc(o.email))}
      ${phone ? row("WhatsApp", `<a href="https://wa.me/55${phone}">${esc(o.phone!)}</a>`) : ""}
      ${a ? row("Entrega", esc(`${a.street ?? ""}, ${a.number ?? ""}${a.complement ? " - " + a.complement : ""} · ${a.district ?? ""} · ${a.city ?? ""}/${a.state ?? ""} · CEP ${a.cep ?? ""}`)) : ""}
      ${o.shipping_method ? row("Frete", `${esc(o.shipping_method)} · ${brl(o.shipping_cost ?? 0)}`) : ""}
      ${o.coupon_code ? row("Cupom", `${esc(o.coupon_code)} (−${brl(o.discount ?? 0)})`) : ""}
      ${o.payment_method ? row("Pagamento", esc(o.payment_method)) : ""}
      ${o.gift_message ? row("Mensagem", esc(o.gift_message)) : ""}
    </table>
    ${itemsTable({ ...o, access_token: "", items: o.items })}
    ${button(`${env.siteUrl}/admin/pedidos/${o.id}`, "Abrir no admin")}`);
  return { to: orderNotify, subject: `${kind === "novo" ? "🛒" : "✅"} ${title} · ${brl(o.total)}`, html, replyTo: o.email };
}

// ── Lembretes (remarketing) ───────────────────────────────────────────────────
type ReminderItem = { name: string; quantity: number; price: number; image?: string | null };
const ASSET_BASE = "https://lojao-do-davi.vercel.app";
const itemCards = (items: ReminderItem[]) =>
  `<table width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0">${items
    .slice(0, 6)
    .map((i) => `<tr><td width="76" style="padding:6px 0"><img src="${i.image?.startsWith("http") ? i.image : ASSET_BASE + (i.image || "/brand/davi.png")}" width="64" height="64" alt="" style="display:block;border-radius:12px;background:#F4F6FB"></td>
      <td style="padding:6px 8px;font-size:15px">${i.quantity}× ${esc(i.name)}</td><td align="right" style="font-size:15px;white-space:nowrap"><b>${brl(i.price * i.quantity)}</b></td></tr>`)
    .join("")}</table>`;
const optoutLine = (href: string) =>
  `<p style="font-size:12px;color:#8A93AA;text-align:center;margin-top:18px">Não quer receber lembretes? <a href="${href}" style="color:#8A93AA">Parar os lembretes</a></p>`;

export const reminderEmails = {
  order: (o: { number: number; customer_name: string; email: string; total: number; link: string; optout: string; items: ReminderItem[] }, n: number) => ({
    to: o.email,
    subject: n === 1 ? `Falta só o pagamento do pedido #${o.number}` : `Seu pedido #${o.number} ainda está te esperando`,
    html: layout(
      n === 1 ? `${esc(o.customer_name.split(" ")[0])}, falta só pagar!` : "Ainda dá tempo!",
      `<p>${n === 1 ? "Seu pedido está separado esperando o pagamento. É rapidinho: Pix, cartão em até 10x ou boleto." : "Seu pedido continua aberto, mas o estoque de Natal está saindo rápido. Pague agora para garantir o seu."}</p>
       ${itemCards(o.items)}<p style="text-align:right;font-size:17px">Total: <b>${brl(o.total)}</b></p>
       ${button(o.link, `Pagar ${brl(o.total)} agora`)}${optoutLine(o.optout)}`),
  }),
  cart: (c: { name?: string | null; email: string; link: string; optout: string; items: ReminderItem[]; subtotal: number; firstPurchase: boolean }, n: number) => ({
    to: c.email,
    subject: n === 1 ? "Você esqueceu algo no carrinho 🛒" : "Seu carrinho ainda está te esperando",
    html: layout(
      n === 1 ? `${c.name ? esc(c.name.split(" ")[0]) + ", s" : "S"}eu carrinho ficou aqui` : "Ainda pensando?",
      `<p>${n === 1 ? "Guardamos tudo que você escolheu. É só voltar e finalizar." : "Os itens do seu carrinho continuam disponíveis, mas o estoque de Natal é limitado."}</p>
       ${itemCards(c.items)}<p style="text-align:right;font-size:17px">Subtotal: <b>${brl(c.subtotal)}</b></p>
       ${n === 2 && c.firstPurchase ? `<p style="text-align:center;font-size:16px;background:#FFF4CC;border:2px dashed #FFC20E;border-radius:12px;padding:12px">Primeira compra? Use o cupom <b>BEMVINDO10</b> e ganhe 10% de desconto.</p>` : ""}
       ${button(c.link, "Voltar ao meu carrinho")}${optoutLine(c.optout)}`),
  }),
};

// ── Trocas, devoluções e arrependimento ───────────────────────────────────────
export const RETURN_KIND_LABEL: Record<string, string> = {
  cancelamento: "Cancelamento do pedido (antes do envio)",
  arrependimento: "Desistência da compra (arrependimento em 7 dias)",
  defeito: "Produto com defeito (garantia)",
  troca: "Troca de presente / tamanho / modelo",
  outro: "Outro assunto",
};
type ReturnMail = { protocol: number; id: string; name: string; email: string; phone: string | null; kind: string; orderNumber: number | null; orderMatched: boolean; items: string | null; reason: string };

const nextSteps: Record<string, string> = {
  cancelamento: "Se o pedido ainda não saiu, cancelamos e pedimos o estorno integral ao Mercado Pago na hora. No cartão, o estorno aparece na fatura conforme o banco; no Pix, volta para a sua conta.",
  arrependimento: "Vamos te mandar em até 2 dias úteis as instruções de devolução, com o frete por nossa conta. Assim que o produto chegar, pedimos o estorno integral, incluindo o frete pago.",
  defeito: "Se puder, responda este e-mail com fotos ou vídeo do defeito. Vamos combinar a coleta ou postagem sem custo para você e resolver em até 30 dias: conserto, troca, reembolso ou abatimento, como você preferir se não for possível consertar.",
  troca: "Vamos te mandar as opções de troca e as instruções de envio em até 2 dias úteis.",
  outro: "Respondemos em até 5 dias úteis, normalmente bem antes.",
};

export const returnEmails = {
  received: (r: ReturnMail) => ({
    to: r.email,
    subject: `Recebemos sua solicitação · protocolo ${r.protocol}`,
    html: layout(`Recebemos sua solicitação, ${esc(r.name.split(" ")[0])}!`, `
      <p style="text-align:center;font-size:20px;background:#FFF4CC;border:2px dashed #FFC20E;border-radius:12px;padding:12px">Protocolo <b>${r.protocol}</b></p>
      <table width="100%" style="font-size:14px;border-collapse:collapse;margin:12px 0">
        ${row("Tipo", esc(RETURN_KIND_LABEL[r.kind] ?? r.kind))}
        ${r.orderNumber ? row("Pedido", `#${r.orderNumber}`) : ""}
        ${r.items ? row("Itens", esc(r.items)) : ""}
        ${row("O que aconteceu", esc(r.reason))}
      </table>
      <p><b>Próximos passos:</b> ${nextSteps[r.kind] ?? nextSteps.outro}</p>
      <p style="font-size:13px;color:#667">Guarde este e-mail: ele é a confirmação de que recebemos seu pedido. Respondemos em até 5 dias úteis.</p>`),
  }),
  admin: (r: ReturnMail) => ({
    to: serverEnv().orderNotify,
    replyTo: r.email,
    subject: `🔁 ${RETURN_KIND_LABEL[r.kind] ?? r.kind} · protocolo ${r.protocol}${r.orderNumber ? ` · pedido #${r.orderNumber}` : ""}`,
    html: layout(`Nova solicitação · protocolo ${r.protocol}`, `
      <table width="100%" style="font-size:14px;border-collapse:collapse">
        ${row("Tipo", esc(RETURN_KIND_LABEL[r.kind] ?? r.kind))}
        ${row("Cliente", esc(r.name))}${row("E-mail", esc(r.email))}${r.phone ? row("Telefone", esc(r.phone)) : ""}
        ${r.orderNumber ? row("Pedido", `#${r.orderNumber}${r.orderMatched ? "" : " (⚠ número não confere com o e-mail)"}`) : ""}
        ${r.items ? row("Itens", esc(r.items)) : ""}
        ${row("Relato", esc(r.reason))}
      </table>
      <p style="font-size:13px"><b>Prazo legal:</b> responder em até 5 dias úteis. Arrependimento: estorno integral, frete incluso.</p>
      ${button(`${env.siteUrl}/admin/trocas`, "Abrir no admin")}`),
  }),
  update: (r: { protocol: number; name: string; email: string; status: string; note: string | null }) => ({
    to: r.email,
    subject: `Atualização da sua solicitação · protocolo ${r.protocol}`,
    html: layout("Sua solicitação foi atualizada", `
      <p>Protocolo <b>${r.protocol}</b>: <b>${esc(RETURN_STATUS_LABEL[r.status] ?? r.status)}</b>.</p>
      ${r.note ? `<p style="background:#F4F6FB;border-radius:12px;padding:12px">${esc(r.note)}</p>` : ""}
      <p style="font-size:13px;color:#667">Ficou com dúvida? É só responder este e-mail.</p>`),
  }),
};
export const RETURN_STATUS_LABEL: Record<string, string> = { aberta: "Recebida", em_andamento: "Em andamento", aprovada: "Aprovada", recusada: "Não aprovada", concluida: "Concluída" };

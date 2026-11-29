import "server-only";
import { env, serverEnv } from "@/lib/env";
import { brl } from "@/lib/format";

type Mail = { to: string; subject: string; html: string };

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
    body: JSON.stringify({ from: emailFrom, to: [mail.to], subject: mail.subject, html: mail.html }),
  });
  if (!res.ok) console.error("Falha ao enviar e-mail", res.status, await res.text());
  return { skipped: false, ok: res.ok };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#F4F6FB;font-family:Arial,Helvetica,sans-serif;color:#13203D">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:16px;overflow:hidden">
    <tr><td style="background:#0E2354;padding:20px;text-align:center">
      <img src="${env.siteUrl}/brand/logo-negativo.png" alt="Lojão do Davi" width="160" style="display:inline-block">
    </td></tr>
    <tr><td style="padding:24px">
      <h1 style="font-size:22px;margin:0 0 12px">${title}</h1>
      ${body}
    </td></tr>
    <tr><td style="background:#FFF4CC;padding:14px;text-align:center;font-size:12px">
      Lojão do Davi · brinquedos escolhidos e testados pelo Davi 👍
    </td></tr>
  </table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="text-align:center;margin:24px 0"><a href="${href}" style="background:#FFC20E;color:#0E2354;font-weight:bold;padding:12px 22px;border-radius:999px;text-decoration:none">${label}</a></p>`;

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

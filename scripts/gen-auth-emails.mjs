// Gera os modelos de e-mail do login (Supabase Auth) com a cara do Lojão.
// Uso: node scripts/gen-auth-emails.mjs → supabase/email-templates/*.html
// Cole cada arquivo em Supabase → Authentication → Emails → Templates (campo "Message body").
import fs from "node:fs";
const ASSETS = "https://lojao-do-davi.vercel.app/brand"; // endereço fixo da Vercel: as imagens nunca quebram

const layout = ({ preheader, title, text, button, after }) => `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#FFF4CC;font-family:'Trebuchet MS',Arial,Helvetica,sans-serif;color:#13203D">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF4CC"><tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 6px 0 #FFC20E">
    <tr><td style="background:#0E2354;padding:22px 24px" align="center">
      <img src="${ASSETS}/logo-negativo.png" width="170" alt="Lojão do Davi" style="display:block;border:0;width:170px;height:auto">
    </td></tr>
    <tr><td style="height:10px;background:#FFC20E;line-height:10px;font-size:0">&nbsp;</td></tr>
    <tr><td align="center" style="padding:30px 28px 8px">
      <img src="${ASSETS}/davi.png" width="96" height="96" alt="" style="display:block;border:0;width:96px;height:96px;border-radius:50%;border:4px solid #FFC20E">
      <h1 style="margin:18px 0 8px;font-size:27px;line-height:1.15;color:#0E2354;font-weight:800">${title}</h1>
      <p style="margin:0;font-size:16px;line-height:1.55;color:#3A4560">${text}</p>
    </td></tr>
    <tr><td align="center" style="padding:24px 28px 8px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:999px;background:#FFC20E" align="center">
        <a href="${button.href}" style="display:inline-block;padding:16px 34px;font-size:18px;font-weight:800;color:#0E2354;text-decoration:none;border-radius:999px">${button.label}</a>
      </td></tr></table>
    </td></tr>
    <tr><td style="padding:14px 28px 26px" align="center">
      ${after ?? ""}
      <p style="margin:14px 0 0;font-size:13px;line-height:1.5;color:#6B7590">Se o botão não abrir, copie e cole este link no navegador:<br><a href="${button.href}" style="color:#1F3F8C;word-break:break-all">${button.href}</a></p>
    </td></tr>
    <tr><td style="background:#F4F6FB;padding:18px 24px" align="center">
      <p style="margin:0;font-size:13px;line-height:1.5;color:#3A4560"><b>Lojão do Davi</b> · brinquedos, games, esporte e squish escolhidos pelo Davi<br>Frete grátis acima de R$ 300 · Entrega local na Grande Recife</p>
      <p style="margin:8px 0 0;font-size:12px;color:#8A93AA">Você recebeu este e-mail porque ele foi usado no site lojaododavi.com.br. Se não foi você, pode ignorar.</p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

const T = {
  "confirmar-cadastro": {
    subject: "Confirme seu cadastro no Lojão do Davi",
    preheader: "Falta só um clique para ativar sua conta.",
    title: "Falta só um clique!",
    text: "Oi! Que bom ter você no Lojão. Confirme seu e-mail para acompanhar pedidos, salvar endereços e receber seu cupom de <b>10% na primeira compra</b>.",
    button: { label: "Confirmar meu e-mail", href: "{{ .ConfirmationURL }}" },
  },
  "link-magico": {
    subject: "Seu link para entrar no Lojão do Davi",
    preheader: "Entre na sua conta sem senha.",
    title: "Seu link para entrar",
    text: "Clique no botão para entrar na sua conta. O link vale por 1 hora e só funciona uma vez.",
    button: { label: "Entrar no Lojão", href: "{{ .ConfirmationURL }}" },
  },
  "nova-senha": {
    subject: "Crie uma nova senha no Lojão do Davi",
    preheader: "Recebemos um pedido para trocar sua senha.",
    title: "Vamos criar uma nova senha",
    text: "Recebemos um pedido para trocar a senha da sua conta. Clique no botão e escolha a nova senha. Se não foi você, sua senha continua a mesma.",
    button: { label: "Criar nova senha", href: "{{ .ConfirmationURL }}" },
  },
  "trocar-email": {
    subject: "Confirme seu novo e-mail no Lojão do Davi",
    preheader: "Confirme a troca de e-mail da sua conta.",
    title: "Confirme seu novo e-mail",
    text: "Você pediu para trocar o e-mail da conta de <b>{{ .Email }}</b> para <b>{{ .NewEmail }}</b>. Clique para confirmar.",
    button: { label: "Confirmar novo e-mail", href: "{{ .ConfirmationURL }}" },
  },
  "convite": {
    subject: "Você foi convidado para o Lojão do Davi",
    preheader: "Aceite o convite e crie sua senha.",
    title: "Você foi convidado!",
    text: "Alguém da equipe do Lojão criou um acesso para você. Clique no botão para aceitar e criar sua senha.",
    button: { label: "Aceitar convite", href: "{{ .ConfirmationURL }}" },
  },
};

fs.mkdirSync("supabase/email-templates", { recursive: true });
const index = [];
for (const [name, t] of Object.entries(T)) {
  fs.writeFileSync(`supabase/email-templates/${name}.html`, layout(t));
  index.push(`- ${name}.html → assunto: "${t.subject}"`);
}
fs.writeFileSync("supabase/email-templates/ASSUNTOS.txt", index.join("\n") + "\n");
console.log(index.join("\n"));

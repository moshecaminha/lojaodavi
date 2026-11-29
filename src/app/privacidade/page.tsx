import { Prose } from "@/components/Prose";
import { getPublicSetting, DEFAULT_STORE, type StoreSetting } from "@/lib/catalog";

export const metadata = { title: "Política de privacidade" };

export default async function Page() {
  const s = await getPublicSetting<StoreSetting>("store", DEFAULT_STORE);
  return (
    <Prose title="Política de privacidade" updated="29/11/2026">
      <p>Esta política explica como o {s.name}{s.responsible ? `, sob responsabilidade de ${s.responsible}` : ""}{s.cnpj ? ` (CNPJ ${s.cnpj})` : ""}, trata seus dados pessoais, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      <h2>Quais dados coletamos</h2>
      <ul>
        <li>Para entregar seu pedido: nome, e-mail, celular, CPF e endereço.</li>
        <li>Para sua conta: e-mail, senha (guardada de forma criptografada), endereços e favoritos.</li>
        <li>Para a newsletter: nome e e-mail, só com sua autorização.</li>
      </ul>
      <p>Não guardamos dados de cartão: o pagamento é feito diretamente no Mercado Pago.</p>
      <h2>Para que usamos</h2>
      <ul>
        <li>Processar pagamento, emitir nota fiscal e entregar o pedido.</li>
        <li>Enviar e-mails sobre o andamento do pedido.</li>
        <li>Lembrar você, no máximo duas vezes, de um pedido não pago ou de um carrinho que ficou no checkout. Todo lembrete tem o link “Parar os lembretes”.</li>
        <li>Enviar promoções, apenas se você autorizar. Dá para cancelar em qualquer e-mail.</li>
      </ul>
      <h2>Com quem compartilhamos</h2>
      <p>Somente com quem precisa para a compra acontecer: Mercado Pago (pagamento), transportadora/Correios (entrega), Supabase (banco de dados), Vercel (hospedagem) e Resend (envio de e-mails). Não vendemos seus dados.</p>
      <h2>Cookies</h2>
      <p>Usamos apenas cookies e armazenamento essenciais para manter o login e o carrinho. Não usamos cookies de publicidade.</p>
      <h2>Seus direitos</h2>
      <p>Você pode pedir acesso, correção, exclusão ou portabilidade dos seus dados, e retirar autorizações a qualquer momento{ s.email ? <>, pelo e-mail <a className="font-bold underline" href={`mailto:${s.email}`}>{s.email}</a></> : ""}.</p>
      <h2>Por quanto tempo guardamos</h2>
      <p>Dados de pedidos são guardados pelo prazo exigido pela legislação fiscal (5 anos). Os demais, enquanto sua conta existir ou até você pedir a exclusão.</p>
    </Prose>
  );
}

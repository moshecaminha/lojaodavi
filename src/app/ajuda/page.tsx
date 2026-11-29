import Link from "next/link";
import { Prose } from "@/components/Prose";
import { getPublicSetting, DEFAULT_STORE, type StoreSetting } from "@/lib/catalog";

export const metadata = { title: "Ajuda, trocas e devoluções" };

export default async function Page() {
  const s = await getPublicSetting<StoreSetting>("store", DEFAULT_STORE);
  return (
    <Prose title="Ajuda, trocas e devoluções" updated="29/11/2026">
      <h2>Prazos de entrega</h2>
      <p>O prazo aparece no carrinho ao informar o CEP e começa a contar depois da aprovação do pagamento. Pix e cartão são aprovados na hora; boleto leva até 2 dias úteis.</p>
      <h2>Acompanhar o pedido</h2>
      <p>Você recebe um e-mail a cada etapa. Também pode acompanhar em <Link href="/conta/pedidos" className="font-bold underline">Meus pedidos</Link> ou em <Link href="/rastreio" className="font-bold underline">Rastrear pedido</Link> com o número e o e-mail da compra.</p>
      <h2>Direito de arrependimento (7 dias)</h2>
      <p>Pelo Código de Defesa do Consumidor (art. 49), você pode desistir da compra em até 7 dias corridos depois de receber o produto, sem precisar explicar o motivo. Devolvemos o valor integral, inclusive o frete.</p>
      <h2>Troca por defeito</h2>
      <p>Produtos com defeito podem ser trocados em até 30 dias após o recebimento. Envie fotos e o número do pedido pelo contato abaixo que orientamos a devolução sem custo para você.</p>
      <h2>Como pedir troca ou devolução</h2>
      <ul>
        <li>Fale com a gente informando o número do pedido.</li>
        <li>Mande o produto na embalagem original, com todos os acessórios.</li>
        <li>O reembolso volta pela mesma forma de pagamento em até 10 dias úteis após recebermos o produto.</li>
      </ul>
      <h2>Contato</h2>
      <p>{s.email ? <>E-mail: <a className="font-bold underline" href={`mailto:${s.email}`}>{s.email}</a>. </> : null}{s.whatsapp ? <>WhatsApp: {s.whatsapp}. </> : null}Respondemos em até 1 dia útil.</p>
    </Prose>
  );
}

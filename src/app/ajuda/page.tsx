import Link from "next/link";
import { Prose } from "@/components/Prose";
import { LegalIdentity } from "@/components/LegalIdentity";
import { LEGAL_UPDATED } from "@/lib/legal";

export const revalidate = 300; // dados da loja vêm do admin
export const metadata = { title: "Central de ajuda" };

const Q = [
  ["Qual o prazo de entrega?", <>Aparece no carrinho ao informar o CEP e começa depois da aprovação do pagamento. Na Grande Recife temos entrega local por motoboy. Veja a <Link className="underline" href="/entrega">política de entrega</Link>.</>],
  ["Como acompanho meu pedido?", <>Você recebe um e-mail a cada etapa. Também dá para ver em <Link className="underline" href="/conta/pedidos">Meus pedidos</Link> ou em <Link className="underline" href="/rastreio">Rastrear pedido</Link>, com o número e o e-mail da compra.</>],
  ["Posso desistir da compra?", <>Sim. Em até 7 dias depois de receber, com reembolso integral e frete de devolução por nossa conta. <Link className="underline" href="/trocas#solicitar">Peça aqui</Link>.</>],
  ["O produto veio com defeito. E agora?", <>Você tem 90 dias de garantia legal. Abra uma <Link className="underline" href="/trocas?tipo=defeito#solicitar">solicitação de defeito</Link> com fotos que resolvemos sem custo para você.</>],
  ["Posso trocar um presente?", <>Pode, em até 30 dias, com o produto sem uso. Compras de Natal podem ser trocadas até 31/01/2027. Veja as <Link className="underline" href="/trocas">regras de troca</Link>.</>],
  ["Quais as formas de pagamento?", <>Pix, cartão de crédito em até 10x e as demais formas do Mercado Pago, em ambiente seguro. A loja não recebe os dados do seu cartão.</>],
  ["Tem nota fiscal?", <>Sim. O documento fiscal fica disponível na página do pedido ou é enviado por e-mail.</>],
  ["As fotos são reais?", <>Algumas são ilustrativas e estão marcadas assim. O que vale é a descrição do produto. Cores e modelos de kits sortidos variam.</>],
];

export default function Page() {
  return (
    <Prose title="Central de ajuda" updated={LEGAL_UPDATED}>
      {Q.map(([q, a]) => (<div key={q as string}><h2>{q}</h2><p>{a}</p></div>))}
      <h2>Ainda precisa de ajuda?</h2>
      <p>Use o <Link className="font-bold underline" href="/trocas#solicitar">formulário de atendimento</Link>. Você recebe um protocolo na hora e respondemos em até 5 dias úteis, normalmente no mesmo dia.</p>
      <LegalIdentity />
      <p className="text-sm">Políticas: <Link className="underline" href="/termos">Termos de uso e venda</Link> · <Link className="underline" href="/trocas">Trocas e devoluções</Link> · <Link className="underline" href="/entrega">Entrega e frete</Link> · <Link className="underline" href="/privacidade">Privacidade (LGPD)</Link></p>
    </Prose>
  );
}

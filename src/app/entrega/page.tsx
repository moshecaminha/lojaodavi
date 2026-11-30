import Link from "next/link";
import { Prose } from "@/components/Prose";
import { LegalIdentity } from "@/components/LegalIdentity";
import { legalContext, LEGAL_UPDATED, brlPlain } from "@/lib/legal";

export const revalidate = 300; // dados da loja vêm do admin
export const metadata = { title: "Política de entrega e frete", description: "Prazos, valores de frete, entrega local na Grande Recife e envio pelos Correios no Lojão do Davi." };

export default async function Page() {
  const { shipping } = await legalContext();
  const tiers = [...(shipping.local_tiers ?? [])].sort((a, b) => a[0] - b[0]);
  return (
    <Prose title="Política de entrega e frete" updated={LEGAL_UPDATED}>
      <p>O valor e o prazo do frete aparecem antes do pagamento, na página do produto, no carrinho e no checkout, assim que você informa o CEP.</p>

      <h2>1. Quando o prazo começa</h2>
      <p>O prazo começa a contar depois que o pagamento é aprovado. Pix e cartão costumam ser aprovados na hora. Separamos e embalamos em até <b>{shipping.handling_days} dia(s) úteis</b>, e esse tempo já está incluído no prazo mostrado.</p>

      <h2>2. Entrega local (motoboy)</h2>
      <p>Para endereços até {tiers.at(-1)?.[0] ?? 30} km da loja (distância em linha reta a partir do bairro de Candeias, em Jaboatão dos Guararapes/PE):</p>
      <div className="overflow-x-auto">
        <table className="w-full max-w-md text-left text-sm">
          <thead><tr className="border-b-2 border-navy/15"><th className="py-2">Distância</th><th className="py-2">Frete</th></tr></thead>
          <tbody>{tiers.map(([km, price], i) => <tr key={km} className="border-b border-navy/10"><td className="py-2">{i === 0 ? `até ${km} km` : `de ${tiers[i - 1][0]} a ${km} km`}</td><td className="py-2 font-bold">{brlPlain(price)}</td></tr>)}</tbody>
        </table>
      </div>
      <ul>
        <li>Prazo de até 2 dias úteis, <b>a depender da disponibilidade de entrega imediata do produto</b>. Se o item precisar vir do fornecedor, avisamos você e informamos o novo prazo antes do envio.</li>
        <li>Combinamos o melhor horário pelo WhatsApp ou e-mail.</li>
        <li>É preciso ter alguém maior de idade para receber.</li>
      </ul>

      <h2>3. Correios (demais endereços)</h2>
      <p>Fora do raio de entrega local, enviamos por PAC ou SEDEX, com o valor e o prazo calculados para o seu CEP e o peso do pedido. Você recebe o código de rastreio por e-mail quando o pedido é postado. Também pode acompanhar em <Link className="underline" href="/rastreio">Rastrear pedido</Link>.</p>

      <h2>4. Frete grátis</h2>
      <p>Compras a partir de <b>{brlPlain(shipping.free_above)}</b> em produtos têm frete grátis:</p>
      <ul>
        <li>na entrega local;</li>
        <li>no PAC.</li>
      </ul>
      <p>O valor considera os produtos depois dos descontos. O SEDEX continua disponível como opção paga, mais rápida.</p>

      <h2>5. Endereço e tentativas de entrega</h2>
      <ul>
        <li>Confira o endereço antes de pagar. Se perceber um erro, fale com a gente o quanto antes. Se o pedido ainda não saiu, corrigimos sem custo.</li>
        <li>Se o pedido voltar por endereço incorreto ou por ausência depois das tentativas dos Correios, combinamos um novo envio. O novo frete é por conta do cliente, ou você pode cancelar com estorno do valor dos produtos.</li>
      </ul>

      <h2>6. Ao receber</h2>
      <p>Confira a embalagem na hora. Se estiver violada ou muito danificada, você pode recusar o recebimento ou registrar fotos e nos avisar. Produto com avaria ou faltando itens é resolvido pela <Link className="underline" href="/trocas">política de trocas</Link>, sem custo para você.</p>

      <h2>7. Atrasos</h2>
      <p>Se o prazo informado passar e o pedido não chegar, fale com a gente. Acompanhamos com a transportadora. Se o pedido se perder, reenviamos ou devolvemos o valor integral, como você preferir.</p>

      <LegalIdentity />
    </Prose>
  );
}

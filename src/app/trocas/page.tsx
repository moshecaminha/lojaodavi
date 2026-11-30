import { Suspense } from "react";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { LegalIdentity } from "@/components/LegalIdentity";
import { legalContext, LEGAL_UPDATED } from "@/lib/legal";
import { ReturnForm } from "./ReturnForm";

export const revalidate = 300; // dados da loja vêm do admin
export const metadata = { title: "Trocas, devoluções e arrependimento", description: "Como desistir da compra em 7 dias, trocar ou acionar a garantia no Lojão do Davi, conforme o Código de Defesa do Consumidor." };

export default async function Page() {
  const { s } = await legalContext();
  return (
    <Prose title="Trocas, devoluções e arrependimento" updated={LEGAL_UPDATED}>
      <p>Esta política segue o Código de Defesa do Consumidor (Lei 8.078/1990) e o Decreto do Comércio Eletrônico (Decreto 7.962/2013). Todos os pedidos podem ser feitos aqui mesmo pelo site, no <a href="#solicitar" className="font-bold underline">formulário no fim da página</a>. Você recebe um número de protocolo na hora.</p>
      <LegalIdentity />

      <h2>1. Cancelar antes do envio</h2>
      <p>Se o pedido ainda não saiu para entrega, você pode cancelar sem custo. Pedimos ao Mercado Pago o <b>estorno integral imediatamente</b>:</p>
      <ul>
        <li><b>Pix:</b> o valor volta para a sua conta.</li>
        <li><b>Cartão:</b> a cobrança é cancelada ou o valor aparece como crédito na fatura, conforme o prazo do banco emissor.</li>
      </ul>

      <h2>2. Direito de arrependimento: 7 dias para desistir</h2>
      <p>Toda compra feita pela internet pode ser desfeita em até <b>7 dias corridos depois do recebimento</b> do produto, sem precisar dar motivo (CDC, art. 49).</p>
      <ul>
        <li><b>Valor devolvido:</b> tudo o que você pagou, incluindo o frete de entrega.</li>
        <li><b>Frete de devolução:</b> por nossa conta. Mandamos o código de postagem nos Correios ou combinamos a coleta, na entrega local.</li>
        <li><b>Estado do produto:</b> pedimos que volte com todos os itens e acessórios e, se possível, na embalagem original. Isso agiliza, mas não é condição para exercer o direito.</li>
        <li><b>Prazo do estorno:</b> pedimos o estorno ao Mercado Pago assim que registramos a desistência. No cartão, o lançamento não é cobrado ou é estornado na fatura (Decreto 7.962/2013, art. 5º, §3º).</li>
        <li><b>Brindes e descontos:</b> se a compra teve brinde ou desconto, o estorno é do valor efetivamente pago.</li>
      </ul>

      <h2>3. Produto com defeito: garantia legal de 90 dias</h2>
      <p>Brinquedos e acessórios são produtos duráveis. Você tem <b>90 dias</b> para reclamar de defeitos (CDC, art. 26, II):</p>
      <ul>
        <li><b>Defeito aparente:</b> o prazo conta a partir do recebimento.</li>
        <li><b>Defeito oculto:</b> o prazo conta a partir do momento em que o defeito aparece.</li>
        <li><b>Garantia do fabricante:</b> quando houver, soma-se a esta.</li>
      </ul>
      <p>Como funciona (CDC, art. 18):</p>
      <ol className="ml-5 list-decimal space-y-1">
        <li>Você abre a solicitação com o número do pedido e, se possível, fotos ou vídeo do defeito.</li>
        <li>Combinamos a coleta ou postagem <b>sem custo para você</b>.</li>
        <li>Temos até <b>30 dias</b> para resolver. Se não der para consertar ou trocar por um item igual nesse prazo, você escolhe uma destas opções:
          <ul className="mt-1">
            <li>troca por outro produto em perfeito estado;</li>
            <li>devolução do valor pago, corrigido;</li>
            <li>abatimento proporcional do preço.</li>
          </ul>
        </li>
        <li>Se o produto chegou quebrado, amassado ou faltando peças, avise de preferência nos primeiros dias, com fotos da embalagem e do produto. Resolvemos com prioridade.</li>
      </ol>
      <p>A garantia não cobre desgaste natural nem danos por mau uso, como cortar, furar, molhar eletrônicos ou usar fora da faixa etária. Também não cobre acidentes depois da entrega. Squishes e itens sensoriais são macios por natureza e podem marcar ou rasgar com uso intenso. Isso é desgaste, não defeito.</p>

      <h2>4. Troca de presente, modelo ou cor (cortesia)</h2>
      <p>Além do que a lei exige, aceitamos trocar produtos <b>sem uso, com etiquetas e na embalagem original</b> em até <b>30 dias</b> do recebimento.</p>
      <ul>
        <li><b>Compras de Natal:</b> pedidos feitos até 24/12/2026 podem ser trocados até <b>31/01/2027</b>.</li>
        <li><b>Troca por item de valor maior:</b> a diferença é paga à parte.</li>
        <li><b>Troca por item de valor menor:</b> a diferença vira crédito ou é estornada.</li>
        <li><b>Frete:</b> na troca de cortesia, o frete de envio de volta é por conta do cliente. O reenvio do novo item é por nossa conta.</li>
        <li><b>Itens personalizados:</b> canecas com nome, por exemplo, só são trocados por defeito ou dentro do direito de arrependimento.</li>
      </ul>

      <h2>5. Prazos de resposta</h2>
      <p>Confirmamos o recebimento da sua solicitação na hora, por e-mail, com número de protocolo. Respondemos em até <b>5 dias úteis</b> (Decreto 7.962/2013, art. 4º), normalmente no mesmo dia.</p>
      {(s.email || s.whatsapp) && <p>Você também pode falar com a gente {s.email ? <>pelo e-mail <a className="underline" href={`mailto:${s.email}`}>{s.email}</a></> : null}{s.email && s.whatsapp ? " ou " : ""}{s.whatsapp ? <>pelo WhatsApp {s.whatsapp}</> : null}.</p>}
      <p>Veja também os <Link className="underline" href="/termos">termos de uso e venda</Link> e a <Link className="underline" href="/entrega">política de entrega</Link>.</p>

      <h2 id="solicitar" className="scroll-mt-6">Solicitar cancelamento, devolução ou troca</h2>
      <Suspense fallback={null}><ReturnForm /></Suspense>
    </Prose>
  );
}

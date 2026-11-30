import Link from "next/link";
import { Prose } from "@/components/Prose";
import { LegalIdentity } from "@/components/LegalIdentity";
import { legalContext, LEGAL_UPDATED, brlPlain } from "@/lib/legal";

export const revalidate = 300; // dados da loja vêm do admin
export const metadata = { title: "Termos de uso e venda", description: "Condições de compra no Lojão do Davi: pedidos, preços, pagamento, entrega, trocas e atendimento." };

export default async function Page() {
  const { s, seller, doc, shipping, site } = await legalContext();
  return (
    <Prose title="Termos de uso e venda" updated={LEGAL_UPDATED}>
      <p>Estes termos valem para quem navega e compra em <b>{site}</b>. Eles seguem o Código de Defesa do Consumidor (Lei 8.078/1990), o Decreto do Comércio Eletrônico (Decreto 7.962/2013), o Marco Civil da Internet e a LGPD. Se algo aqui contrariar a lei, vale sempre o que for mais favorável ao consumidor.</p>
      <LegalIdentity />

      <h2>Resumo rápido</h2>
      <ul>
        <li>O preço e o frete aparecem antes de você pagar. O pedido só é confirmado depois que o pagamento é aprovado.</li>
        <li>Você pode desistir da compra em até <b>7 dias</b> depois de receber o produto, com reembolso integral, incluindo o frete (<Link className="underline" href="/trocas">política de trocas</Link>).</li>
        <li>Produto com defeito tem garantia de <b>90 dias</b> pela lei, além da garantia do fabricante.</li>
        <li>Fotos marcadas como ilustrativas podem ter pequenas diferenças de cor ou acabamento. O que vale é a descrição do produto.</li>
        <li>Para cancelar, trocar ou devolver, peça pelo próprio site, na <Link className="underline" href="/trocas#solicitar">página de trocas</Link>.</li>
      </ul>

      <h2>1. Quem vende</h2>
      <p>A loja {s.name} é operada por {seller}{doc ? `, ${doc}` : ""}{s.address ? `, ${s.address}` : ""}. Os dados de contato estão no quadro acima e no rodapé de todas as páginas.</p>

      <h2>2. Cadastro e uso do site</h2>
      <ul>
        <li>Dá para comprar com ou sem cadastro. Compras e cadastros devem ser feitos por maiores de 18 anos ou com autorização dos pais ou responsáveis.</li>
        <li>Você é responsável pela veracidade dos dados informados e por manter sua senha em segredo.</li>
        <li>Não é permitido usar o site para fraude, para testar cartões, para coletar dados automaticamente ou para atrapalhar o funcionamento da loja. Pedidos com indícios de fraude podem ser cancelados, com estorno integral.</li>
      </ul>

      <h2>3. Produtos, fotos e segurança</h2>
      <ul>
        <li>Cada produto mostra descrição, faixa etária recomendada e avisos importantes. Brinquedos são vendidos com o selo do INMETRO, quando exigido. Confira o selo e a idade indicada na embalagem.</li>
        <li>Siga as orientações de uso e segurança da embalagem. Alguns itens pedem supervisão de um adulto, por exemplo slime, experiências, peças pequenas e patinete com capacete.</li>
        <li>Imagens marcadas como <b>“foto ilustrativa”</b> representam o produto, mas podem variar em cor, estampa ou acabamento. Kits “sortidos” ou “surpresa” têm modelos e cores escolhidos na separação, conforme o estoque.</li>
        <li>Os produtos são vendidos enquanto houver estoque. Se um item ficar indisponível depois da compra, avisamos você e devolvemos o valor integral, ou oferecemos troca, se você preferir.</li>
      </ul>

      <h2>4. Preços, promoções e cupons</h2>
      <ul>
        <li>Os preços estão em reais (R$) e já incluem os impostos. O frete é mostrado à parte, antes do pagamento.</li>
        <li>Vale o preço exibido no momento em que o pedido é finalizado. Promoções valem até a data indicada ou enquanto durar o estoque anunciado.</li>
        <li>O preço “de” riscado é uma referência: o preço de varejo de produtos equivalentes ou, em caixas e kits, a soma dos itens comprados avulsos.</li>
        <li>Cupons: um por pedido, não cumulativos com outros cupons, sem conversão em dinheiro. Cada cupom informa suas regras, como valor mínimo, validade ou uso só na primeira compra.</li>
        <li>Se aparecer um preço com erro evidente e grosseiro, muito abaixo de qualquer valor de mercado, avisaremos você antes de cobrar e você decide se mantém o pedido pelo preço correto ou cancela sem custo.</li>
      </ul>

      <h2>5. Pedido e pagamento</h2>
      <ul>
        <li>Antes de pagar, você vê o resumo com itens, quantidades, preços, frete, descontos e total. Dá para corrigir tudo no carrinho e no checkout.</li>
        <li>O pagamento é processado pelo <b>Mercado Pago</b>, em ambiente seguro: Pix, cartão de crédito (em até 10x, com as condições mostradas na tela de pagamento) e as demais formas oferecidas pelo Mercado Pago. A loja não recebe os dados do seu cartão.</li>
        <li>Você recebe um e-mail quando o pedido é registrado e outro quando o pagamento é aprovado. A página do pedido, com o link enviado por e-mail, fica disponível para consulta e cópia a qualquer momento.</li>
        <li>Pedidos não pagos ficam abertos por até 7 dias e depois são cancelados automaticamente. O estoque só fica garantido quando o pagamento é aprovado.</li>
      </ul>

      <h2>6. Nota fiscal</h2>
      <p>Emitimos o documento fiscal da venda conforme a legislação aplicável ao nosso regime tributário. Ele fica disponível na página do pedido ou é enviado por e-mail.</p>

      <h2>7. Entrega</h2>
      <p>O prazo começa a contar depois da aprovação do pagamento. Os detalhes estão na <Link className="underline" href="/entrega">política de entrega</Link>:</p>
      <ul>
        <li>entrega local na região, a partir de {brlPlain(Math.min(...(shipping.local_tiers ?? [[0, 4.9]]).map((t) => t[1])))}, a depender da disponibilidade de entrega imediata do produto;</li>
        <li>Correios para o resto do Brasil;</li>
        <li>frete grátis a partir de {brlPlain(shipping.free_above)}.</li>
      </ul>

      <h2>8. Cancelamento, arrependimento, trocas e garantia</h2>
      <p>Está tudo na <Link className="underline" href="/trocas">política de trocas e devoluções</Link>, que faz parte destes termos. Em resumo:</p>
      <ul>
        <li>direito de arrependimento em 7 dias (CDC, art. 49);</li>
        <li>garantia legal de 90 dias para defeitos (CDC, art. 26);</li>
        <li>troca de presente por cortesia, nas condições informadas.</li>
      </ul>

      <h2>9. Atendimento</h2>
      <p>Atendemos pelo site, na <Link className="underline" href="/trocas#solicitar">página de trocas</Link>{s.email ? <>, pelo e-mail <a className="underline" href={`mailto:${s.email}`}>{s.email}</a></> : null}{s.whatsapp ? <> e pelo WhatsApp {s.whatsapp}</> : null}. Confirmamos o recebimento na hora e respondemos em até <b>5 dias úteis</b> (Decreto 7.962/2013, art. 4º), normalmente bem antes.</p>

      <h2>10. Propriedade intelectual</h2>
      <p>A marca {s.name}, o logo, os textos, as ilustrações e o layout do site pertencem à loja e não podem ser copiados sem autorização. Marcas de terceiros citadas pertencem aos seus donos.</p>

      <h2>11. Privacidade</h2>
      <p>O uso dos seus dados segue a <Link className="underline" href="/privacidade">política de privacidade</Link>.</p>

      <h2>12. Responsabilidade</h2>
      <p>A loja responde pelos produtos e serviços que oferece, nos termos do Código de Defesa do Consumidor. O site pode ficar fora do ar por manutenção ou por falhas de terceiros. Nesses casos, pedidos já confirmados continuam valendo.</p>

      <h2>13. Mudanças nos termos</h2>
      <p>Estes termos podem ser atualizados, com a data no topo da página. Cada pedido segue os termos vigentes no dia da compra.</p>

      <h2>14. Lei e foro</h2>
      <p>Vale a lei brasileira. Qualquer questão pode ser levada ao foro do domicílio do consumidor, aos Procons ou à plataforma consumidor.gov.br. Antes disso, fale com a gente, que a gente resolve.</p>
    </Prose>
  );
}

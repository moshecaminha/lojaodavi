import { Prose } from "@/components/Prose";
import { getPublicSetting, DEFAULT_STORE, type StoreSetting } from "@/lib/catalog";
export const metadata = { title: "Termos de uso" };
export default async function Page() {
  const s = await getPublicSetting<StoreSetting>("store", DEFAULT_STORE);
  return (
    <Prose title="Termos de uso" updated="29/11/2026">
      <p>Ao comprar no {s.name} você concorda com estes termos. A loja é operada {s.responsible ? `por ${s.responsible}` : "pelos responsáveis legais do Davi"}{s.cnpj ? `, CNPJ ${s.cnpj}` : ""}.</p>
      <h2>Produtos e preços</h2>
      <p>Preços e estoque podem mudar sem aviso. Vale o preço exibido no momento da finalização do pedido. Imagens marcadas como ilustrativas podem ter pequenas diferenças em relação ao produto.</p>
      <h2>Segurança</h2>
      <p>Todos os brinquedos têm selo do INMETRO e indicação de faixa etária. Siga as orientações da embalagem e a supervisão de um adulto quando indicada.</p>
      <h2>Pagamento</h2>
      <p>Processado pelo Mercado Pago (Pix, cartão e boleto). O pedido é confirmado após a aprovação do pagamento.</p>
      <h2>Entrega, trocas e devoluções</h2>
      <p>Veja os detalhes na página de ajuda, incluindo o direito de arrependimento de 7 dias previsto no Código de Defesa do Consumidor.</p>
      <h2>Contas</h2>
      <p>Você é responsável por manter sua senha em sigilo. Contas usadas para fraude podem ser bloqueadas.</p>
    </Prose>
  );
}

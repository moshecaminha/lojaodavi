import Link from "next/link";
import { Prose } from "@/components/Prose";
import { LegalIdentity } from "@/components/LegalIdentity";
import { legalContext, LEGAL_UPDATED } from "@/lib/legal";

export const revalidate = 300; // dados da loja vêm do admin
export const metadata = { title: "Política de privacidade", description: "Como o Lojão do Davi trata seus dados pessoais, conforme a LGPD (Lei 13.709/2018)." };

export default async function Page() {
  const { s, seller, doc } = await legalContext();
  const contato = s.email ? <a className="font-bold underline" href={`mailto:${s.email}`}>{s.email}</a> : <Link className="font-bold underline" href="/trocas#solicitar">formulário de atendimento</Link>;
  return (
    <Prose title="Política de privacidade" updated={LEGAL_UPDATED}>
      <p>Esta política explica quais dados pessoais o {s.name} coleta, para que usa, com quem compartilha, por quanto tempo guarda e como você exerce seus direitos, de acordo com a Lei Geral de Proteção de Dados Pessoais (LGPD, Lei 13.709/2018), o Marco Civil da Internet (Lei 12.965/2014) e o Código de Defesa do Consumidor.</p>
      <LegalIdentity />

      <h2>1. Quem é o controlador dos dados</h2>
      <p>O controlador é {seller}{doc ? `, ${doc}` : ""}{s.address ? `, com endereço em ${s.address}` : ""}, responsável pela loja {s.name}. É quem decide como seus dados são tratados e responde por eles.</p>
      <p><b>Canal de privacidade:</b> {contato}. Por ser agente de tratamento de pequeno porte, a loja pode não indicar um encarregado formal (Resolução CD/ANPD nº 2/2022), mas mantém este canal para qualquer pedido sobre seus dados.</p>

      <h2>2. Quais dados coletamos</h2>
      <ul>
        <li><b>Para fazer e entregar o pedido:</b> nome, e-mail, celular, CPF, endereço de entrega, itens comprados, valores, cupom usado e mensagem de presente.</li>
        <li><b>Do pagamento:</b> forma de pagamento, situação e número da transação. Os dados do cartão são digitados direto no ambiente do Mercado Pago. <b>A loja não recebe nem guarda número de cartão.</b></li>
        <li><b>Da sua conta (opcional):</b> nome, e-mail, celular, senha (guardada criptografada, nem a loja consegue ver), endereços e favoritos.</li>
        <li><b>Da newsletter (opcional):</b> e-mail e nome, só com sua autorização.</li>
        <li><b>Do carrinho no checkout:</b> se você digitar seu e-mail no checkout e não terminar a compra, guardamos o e-mail e os itens do carrinho para mandar até dois lembretes.</li>
        <li><b>Do atendimento:</b> o que você nos enviar em pedidos de troca, devolução ou dúvidas, incluindo fotos.</li>
        <li><b>Técnicos:</b> endereço IP, data e hora de acesso e registros de erro, guardados pelos provedores de hospedagem para segurança e para cumprir o Marco Civil da Internet.</li>
      </ul>
      <p>Para calcular o frete, consultamos o endereço do CEP em serviços públicos de CEP e mapas (ViaCEP e OpenStreetMap). Enviamos só o CEP, sem nome nem outros dados seus.</p>

      <h2>3. Para que usamos e com qual base legal</h2>
      <ul>
        <li><b>Processar, cobrar, separar, entregar e dar suporte ao pedido</b> (execução de contrato, art. 7º, V).</li>
        <li><b>Emitir nota fiscal e cumprir obrigações fiscais e do consumidor</b> (obrigação legal, art. 7º, II).</li>
        <li><b>Mandar e-mails sobre o pedido</b>: confirmação, pagamento, envio e entrega (execução de contrato).</li>
        <li><b>Lembrar de um pedido não pago ou de um carrinho deixado no checkout</b>, no máximo duas vezes, com opção de parar (legítimo interesse, art. 7º, IX).</li>
        <li><b>Prevenir fraudes e proteger a loja e os clientes</b> (legítimo interesse e proteção do crédito, art. 7º, IX e X).</li>
        <li><b>Mandar novidades e cupons</b> (consentimento, art. 7º, I). Você cancela quando quiser pelo link em qualquer e-mail.</li>
        <li><b>Exercer direitos em processos</b>, se necessário (art. 7º, VI).</li>
      </ul>
      <p>Não vendemos seus dados. Não usamos seus dados para decisões automatizadas que afetem seus direitos.</p>

      <h2>4. Com quem compartilhamos</h2>
      <p>Só com quem precisa para a loja funcionar, e só os dados necessários:</p>
      <ul>
        <li><b>Mercado Pago</b>: processar o pagamento e a prevenção a fraude.</li>
        <li><b>Correios, Melhor Envio ou entregador local</b>: nome, endereço e telefone para a entrega.</li>
        <li><b>Supabase</b> (banco de dados e login, servidores em São Paulo) e <b>Vercel</b> (hospedagem do site).</li>
        <li><b>Resend</b> (envio dos e-mails).</li>
        <li><b>Contador e sistema emissor de nota fiscal / Secretaria da Fazenda</b>: dados da nota fiscal.</li>
        <li><b>Autoridades</b>, quando houver ordem judicial ou obrigação legal.</li>
      </ul>
      <p><b>Transferência internacional:</b> alguns desses fornecedores são empresas dos Estados Unidos e podem tratar dados fora do Brasil. Isso acontece com cláusulas contratuais e medidas de segurança, para cumprir o contrato com você (LGPD, art. 33).</p>

      <h2>5. Por quanto tempo guardamos</h2>
      <ul>
        <li><b>Pedidos e notas fiscais:</b> 5 anos, pelo prazo das obrigações fiscais e do consumidor.</li>
        <li><b>Conta:</b> enquanto ela existir. Você pode pedir a exclusão; os dados de pedidos ficam guardados pelo prazo acima.</li>
        <li><b>Newsletter:</b> até você cancelar.</li>
        <li><b>Carrinho do checkout:</b> lembretes por até 7 dias. Os dados são apagados em até 90 dias.</li>
        <li><b>Registros de acesso:</b> 6 meses (Marco Civil da Internet, art. 15).</li>
      </ul>

      <h2>6. Seus direitos (LGPD, art. 18)</h2>
      <p>Você pode, a qualquer momento e sem custo:</p>
      <ul>
        <li>confirmar se tratamos seus dados e ter acesso a eles;</li>
        <li>corrigir dados incompletos, errados ou desatualizados (vários você mesmo altera em <Link className="underline" href="/conta">Minha conta</Link>);</li>
        <li>pedir anonimização, bloqueio ou eliminação de dados desnecessários ou tratados fora da lei;</li>
        <li>pedir a portabilidade para outro fornecedor;</li>
        <li>pedir a eliminação dos dados tratados com seu consentimento e revogar o consentimento;</li>
        <li>saber com quem compartilhamos seus dados;</li>
        <li>se opor a um tratamento feito com base em legítimo interesse, como os lembretes de carrinho;</li>
        <li>reclamar à Autoridade Nacional de Proteção de Dados (ANPD) ou aos órgãos de defesa do consumidor.</li>
      </ul>
      <p>Para exercer, fale pelo {contato}. Confirmamos o recebimento na hora e respondemos em até 15 dias. Podemos pedir uma confirmação de identidade para proteger seus dados.</p>

      <h2>7. Cookies e armazenamento no navegador</h2>
      <p>Usamos apenas o necessário para a loja funcionar:</p>
      <ul>
        <li><b>Login:</b> cookies da sessão da sua conta (Supabase).</li>
        <li><b>Carrinho:</b> os itens ficam salvos no seu navegador (armazenamento local) para não sumirem ao fechar a página.</li>
        <li><b>Aviso de cookies:</b> guardamos que você já viu o aviso.</li>
      </ul>
      <p>Não usamos cookies de publicidade nem de rastreamento de terceiros. Se isso mudar, esta política será atualizada e pediremos sua autorização antes.</p>

      <h2>8. Crianças e adolescentes</h2>
      <p>A loja vende produtos para crianças, mas é feita para que <b>adultos</b> façam a compra. Cadastro e compra devem ser feitos por maiores de 18 anos ou com acompanhamento e autorização dos pais ou responsáveis. Não coletamos de propósito dados de crianças. Se um responsável perceber que uma criança nos enviou dados, basta pedir e apagamos.</p>
      <p>A imagem e a história do Davi aparecem no site com autorização dos pais dele.</p>

      <h2>9. Segurança</h2>
      <p>Usamos conexão criptografada (HTTPS), senhas guardadas com criptografia, controle de acesso por regras no banco de dados (cada cliente só vê os próprios pedidos), chaves de acesso restritas e fornecedores com padrões de segurança reconhecidos. Nenhum sistema é 100% invulnerável. Se houver um incidente que traga risco relevante, avisaremos você e a ANPD, como manda a LGPD.</p>

      <h2>10. Mudanças nesta política</h2>
      <p>Quando esta política mudar, a data no topo é atualizada. Se a mudança for importante, avisamos por e-mail ou no site.</p>
    </Prose>
  );
}

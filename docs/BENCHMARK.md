# Benchmark de funcionalidades — Lojão do Davi

Comparação com o que as plataformas de referência (Nuvemshop, Shopify, Loja Integrada, Tray) entregam no plano básico, para garantir que não falta nada essencial.

Legenda: ✅ pronto · 🟡 pronto, depende de configurar uma chave · 🔜 próxima fase

## Vitrine
| Funcionalidade | Status | Onde |
|---|---|---|
| Página inicial com banner, categorias, kits e destaques (layout aprovado) | ✅ | `/` |
| Páginas de categoria com filtros (tipo, faixa de preço) e ordenação | ✅ | `/categoria/[slug]` |
| Busca por nome, descrição e etiquetas (sem acento) | ✅ | `/busca` |
| Páginas de promoções, novidades e datas especiais | ✅ | `/promocoes`, `/novidades`, `/datas-especiais` |
| Página de produto: galeria, preço "de/por", parcelamento, estoque baixo, idade, selo INMETRO | ✅ | `/produto/[slug]` |
| Calculadora de frete por CEP na página do produto | ✅ | tabela própria por região |
| Produtos relacionados | ✅ | |
| Favoritos (lista de desejos) | ✅ | `/conta/favoritos` |
| Menu mobile, layout responsivo | ✅ | |
| Avaliações de clientes | 🔜 | depende de vendas reais |

## Carrinho e checkout
| Funcionalidade | Status |
|---|---|
| Carrinho salvo no navegador, quantidade, remover, aviso "adicionado" | ✅ |
| Frete PAC/SEDEX por CEP, frete grátis acima de valor configurável | ✅ |
| Cupom (%, valor fixo, frete grátis, mínimo, limite de usos, validade, só 1ª compra) | ✅ |
| Checkout sem cadastro (convidado) e com login | ✅ |
| Endereço preenchido automaticamente pelo CEP (ViaCEP) | ✅ |
| Validação de CPF, mensagem de presente no cartão | ✅ |
| Preço, estoque e frete recalculados no servidor (cliente não consegue alterar o valor) | ✅ |
| Pagamento Mercado Pago Checkout Pro (Pix, cartão até 10x, boleto) | 🟡 `MERCADOPAGO_ACCESS_TOKEN` |
| Confirmação automática do pagamento (webhook com assinatura + conferência na volta) | 🟡 `MERCADOPAGO_WEBHOOK_SECRET` |
| Baixa de estoque e uso de cupom só após pagamento aprovado (sem duplicar) | ✅ |
| "Pagar de novo" para pedido pendente | ✅ |
| Carrinho abandonado (e-mail de lembrete) | 🔜 |
| Frete real Correios/transportadoras (Melhor Envio) e etiqueta | 🔜 |

## Cliente
| Funcionalidade | Status |
|---|---|
| Cadastro, login, confirmação de e-mail, esqueci a senha, trocar senha | ✅ |
| Meus dados, endereços (vários, principal), favoritos | ✅ |
| Meus pedidos com linha do tempo da entrega e código de rastreio | ✅ |
| Rastrear pedido sem login (número + e-mail) | ✅ `/rastreio` |
| E-mails: pedido recebido, pagamento aprovado, enviado (com rastreio), entregue | 🟡 `RESEND_API_KEY` |

## Admin
| Funcionalidade | Status |
|---|---|
| Painel: vendas do dia/30 dias, lucro estimado, ticket médio, pedidos a enviar, estoque baixo | ✅ |
| Produtos: criar, editar, fotos (upload), preço, custo, margem, estoque, destaque, publicar/rascunho | ✅ |
| Fila "a validar" com aprovação individual ou em lote | ✅ |
| Pedidos: filtrar, mudar status, rastreio, anotações, avisar cliente por e-mail, imprimir | ✅ |
| Clientes: lista, total gasto, conceder/remover acesso de admin | ✅ |
| Cupons: criar, ativar/desativar, ver usos | ✅ |
| Newsletter: inscritos e exportação CSV | ✅ |
| Configurações: meta do PS5, faixa de aviso, frete, dados da loja, status das integrações | ✅ |
| Relatórios avançados / gráficos | 🔜 |
| Integração de estoque com o Mercado Livre | 🔜 |

## Marketing
| Funcionalidade | Status |
|---|---|
| Cadastro para promoções com cupom de boas-vindas (consentimento LGPD, anti-robô) | ✅ |
| Descadastro com um clique | ✅ |
| Barra "Rumo ao PS5" (a história do Davi vira argumento de venda) | ✅ |
| Botão de WhatsApp | 🟡 `NEXT_PUBLIC_WHATSAPP` |
| SEO: títulos, descrições, sitemap, robots, dados estruturados de produto (Google Shopping) | ✅ |
| Pixel Meta/Google Analytics | 🔜 junto com a campanha |

## Segurança, leis e confiança
| Item | Status |
|---|---|
| RLS em todas as tabelas; custo do produto invisível ao público; cliente só vê os próprios pedidos | ✅ testado |
| Cliente não consegue virar admin, mudar preço, criar pedido direto no banco ou mudar status | ✅ testado |
| Limite de tentativas em checkout, cupom e newsletter | ✅ |
| Cabeçalhos de segurança, fontes hospedadas na própria loja (sem rastreamento de terceiros) | ✅ |
| Política de privacidade (LGPD), termos, trocas (arrependimento de 7 dias – CDC art. 49) | ✅ |
| Aviso de cookies (só essenciais) | ✅ |
| Selo "foto ilustrativa" enquanto não há fotos reais | ✅ |
| Sem marcas de terceiros no layout (WWE trocado por "Luta Livre") | ✅ |

## Testes automáticos (34)
- 13 testes de banco e segurança (migrações + RLS) num Postgres em memória.
- 21 testes de regras: catálogo, totais, cupons, frete, CPF, parcelamento, assinatura do webhook.
- Rodam a cada `git push` no GitHub Actions, junto com o build.

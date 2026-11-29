# Lojão do Davi

Loja virtual completa do Davi: vitrine, carrinho, checkout com Mercado Pago, área do cliente com rastreio e painel admin.

**Tecnologia:** Next.js 15 · Supabase (banco, login, fotos) · Mercado Pago Checkout Pro · Resend (e-mails) · Vercel (hospedagem com deploy automático).

Sem as chaves configuradas, a loja abre em **modo demonstração**: a vitrine funciona com o catálogo local e o checkout avisa que a loja está em configuração.

## Colocar no ar (uma vez)

1. **Supabase** — crie o projeto `lojao-do-davi` (região São Paulo). Em *SQL Editor*, cole o arquivo `supabase/setup-completo.sql` e clique em **Run**. Isso cria as tabelas, a segurança, os 48 produtos e os cupons.
   - Em *Authentication → URL Configuration*, coloque o endereço do site em **Site URL** e adicione `https://SEU-SITE/auth/callback` em **Redirect URLs**.
2. **Vercel** — importe o repositório do GitHub. Em *Settings → Environment Variables*, cadastre as variáveis do arquivo `.env.example` (as chaves do Supabase ficam em *Project Settings → API*).
3. **Mercado Pago** — em *Suas integrações*, crie uma aplicação, copie o **Access Token de teste** para `MERCADOPAGO_ACCESS_TOKEN`. Em *Webhooks*, cadastre `https://SEU-SITE/api/webhooks/mercadopago` (evento **Pagamentos**) e copie a assinatura secreta para `MERCADOPAGO_WEBHOOK_SECRET`.
4. **Virar admin** — crie sua conta no site e rode no SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'SEU-EMAIL');
   ```
5. **Validar os produtos** — em `/admin/produtos?filtro=validar`, confira cada produto e troque as ilustrações pelas fotos reais.

Quando os testes de compra estiverem ok, troque o token de teste pelo de produção.

## Atualização automática

Todo `git push` na branch `main`:
1. roda os testes e o build no GitHub Actions (`.github/workflows/ci.yml`);
2. publica a nova versão na Vercel. Cada pull request ganha um link de prévia.

## Desenvolvimento

```bash
npm install
cp .env.example .env.local   # preencha o que tiver
npm run dev                  # http://localhost:3000
npm test                     # 34 testes (regras + banco/segurança)
npm run gen:images           # regenera as ilustrações provisórias
npm run gen:seed             # regenera o SQL dos produtos a partir de src/data/catalog.json
```

## Estrutura

- `src/app` — páginas (loja, conta, admin) e APIs (`checkout`, `cupom`, `frete`, `newsletter`, webhook).
- `src/lib` — regras de preço, frete, cupom, Mercado Pago, e-mails, acesso ao banco.
- `supabase/migrations` — schema com RLS e catálogo inicial.
- `tests` — testes de regras e de segurança do banco.
- `docs/BENCHMARK.md` — checklist de funcionalidades comparado às plataformas de e-commerce.

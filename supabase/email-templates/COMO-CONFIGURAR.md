# E-mails de login com a cara do Lojão (Supabase + Resend)

## 1. Remetente lojaododavi.com.br (SMTP do Resend)
Supabase → Authentication → Emails → **SMTP Settings** → Enable custom SMTP:

| Campo | Valor |
|---|---|
| Sender email | contato@lojaododavi.com.br |
| Sender name | Lojão do Davi |
| Host | smtp.resend.com |
| Port | 465 |
| Username | resend |
| Password | a chave do Resend (começa com `re_`) |

Atalho: no Resend, *Integrations → Supabase* faz esse passo sozinho.

## 2. Modelos
Supabase → Authentication → Emails → **Templates**. Em cada aba, troque o assunto e cole o arquivo inteiro no campo do corpo:

| Aba no Supabase | Arquivo | Assunto |
|---|---|---|
| Confirm signup | confirmar-cadastro.html | Confirme seu cadastro no Lojão do Davi |
| Magic Link | link-magico.html | Seu link para entrar no Lojão do Davi |
| Reset Password | nova-senha.html | Crie uma nova senha no Lojão do Davi |
| Change Email Address | trocar-email.html | Confirme seu novo e-mail no Lojão do Davi |
| Invite user | convite.html | Você foi convidado para o Lojão do Davi |

## 3. Endereço do site
Authentication → URL Configuration: Site URL `https://lojaododavi.com.br` e, em Redirect URLs,
`https://lojaododavi.com.br/auth/callback` e `https://lojao-do-davi.vercel.app/auth/callback`.

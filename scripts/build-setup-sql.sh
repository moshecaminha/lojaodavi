#!/bin/bash
# Junta todas as migrações num único arquivo para colar no SQL Editor do Supabase.
cd "$(dirname "$0")/.."
{
  echo "-- ═══ Lojão do Davi — instalação completa (cole tudo no SQL Editor do Supabase e clique em Run) ═══"
  for f in supabase/migrations/*.sql; do echo; echo "-- ─── $(basename "$f") ───"; cat "$f"; done
  printf "\n-- ═══ Depois de criar sua conta no site, rode SÓ a linha abaixo trocando o e-mail para virar admin ═══\n-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'SEU-EMAIL@exemplo.com');\n"
} > supabase/setup-completo.sql
echo "setup-completo.sql: $(wc -l < supabase/setup-completo.sql) linhas"

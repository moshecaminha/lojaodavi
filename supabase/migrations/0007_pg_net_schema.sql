-- pg_net fora do schema public (recomendação do verificador do Supabase)
drop extension if exists pg_net;
create extension pg_net with schema extensions;

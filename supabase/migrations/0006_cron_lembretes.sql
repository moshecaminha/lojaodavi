-- Roda os lembretes (pedido não pago e carrinho abandonado) de hora em hora.
-- Troque TROQUE-PELO-CRON_SECRET pelo mesmo valor da variável CRON_SECRET na Vercel.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret('TROQUE-PELO-CRON_SECRET', 'cron_secret', 'Protege /api/cron/lembretes');
select cron.schedule(
  'lojao-lembretes-de-hora-em-hora',
  '7 * * * *',
  $$ select net.http_post(
       url := 'https://lojao-do-davi.vercel.app/api/cron/lembretes',
       headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'), 'Content-Type', 'application/json'),
       body := '{}'::jsonb,
       timeout_milliseconds := 30000
     ) $$
);

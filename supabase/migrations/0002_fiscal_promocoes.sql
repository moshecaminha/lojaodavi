-- ═══════════════════════════════════════════════════════════════
-- Dados fiscais por produto, promoções com prazo e nota fiscal no pedido
-- ═══════════════════════════════════════════════════════════════

alter table public.products
  add column if not exists ncm text check (ncm is null or ncm ~ '^\d{4}\.\d{2}\.\d{2}$'),
  add column if not exists origin smallint not null default 2 check (origin between 0 and 8),
  add column if not exists gtin text not null default 'SEM GTIN',
  add column if not exists unit text not null default 'UN',
  add column if not exists promo_price numeric(10, 2) check (promo_price is null or promo_price > 0),
  add column if not exists promo_ends_at timestamptz;

alter table public.orders
  add column if not exists invoice_number text,
  add column if not exists invoice_key text check (invoice_key is null or invoice_key ~ '^\d{44}$'),
  add column if not exists invoice_url text,
  add column if not exists invoiced_at timestamptz;

-- Preço que vale agora (promoção ativa ou preço normal) — usado pelo servidor no checkout
create or replace function public.effective_price(p public.products)
returns numeric
language sql
stable
as $$
  select case
    when p.promo_price is not null and p.promo_price < p.price and (p.promo_ends_at is null or p.promo_ends_at > now())
      then p.promo_price
    else p.price
  end;
$$;

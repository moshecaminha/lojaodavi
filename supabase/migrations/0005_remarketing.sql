-- Lembretes: pedido não pago e carrinho abandonado. Só o servidor (service role) lê e grava.
alter table public.orders add column if not exists reminder_count smallint not null default 0;
alter table public.orders add column if not exists last_reminder_at timestamptz;

create table if not exists public.abandoned_carts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text,
  user_id uuid references auth.users(id) on delete set null,
  items jsonb not null,            -- [{productId, quantity}]
  subtotal numeric(10,2) not null default 0,
  token uuid not null unique default gen_random_uuid(),
  reminder_count smallint not null default 0,
  last_reminder_at timestamptz,
  recovered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint abandoned_carts_email_chk check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);
create unique index if not exists abandoned_carts_open_email on public.abandoned_carts (lower(email)) where recovered_at is null;
create index if not exists abandoned_carts_due on public.abandoned_carts (updated_at) where recovered_at is null;
alter table public.abandoned_carts enable row level security;

-- quem pediu para não receber lembretes
create table if not exists public.email_optouts (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.email_optouts enable row level security;

create index if not exists orders_pending_reminder on public.orders (created_at) where status = 'pending_payment';

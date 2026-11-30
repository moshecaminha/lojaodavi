-- Pedidos de cancelamento, arrependimento, troca e garantia (Decreto 7.962/2013, art. 5º: pela mesma ferramenta da compra).
create table if not exists public.return_requests (
  id uuid primary key default gen_random_uuid(),
  protocol bigint generated always as identity (start with 5001) unique,
  order_id uuid references public.orders(id) on delete set null,
  order_number int,
  name text not null,
  email text not null,
  phone text,
  kind text not null check (kind in ('cancelamento', 'arrependimento', 'defeito', 'troca', 'outro')),
  items text,
  reason text not null,
  status text not null default 'aberta' check (status in ('aberta', 'em_andamento', 'aprovada', 'recusada', 'concluida')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists return_requests_order_idx on public.return_requests(order_id);
create index if not exists return_requests_status_idx on public.return_requests(status, created_at desc);
alter table public.return_requests enable row level security;
create policy "trocas: admin lê" on public.return_requests for select using (public.is_admin());
create policy "trocas: admin atualiza" on public.return_requests for update using (public.is_admin()) with check (public.is_admin());

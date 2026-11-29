-- ═══════════════════════════════════════════════════════════════
-- Lojão do Davi — schema principal
-- Regras de segurança: RLS ligado em todas as tabelas.
--  • Catálogo: leitura pública só de produtos ativos.
--  • Custos/fornecedor: tabela separada, só admin.
--  • Pedidos: criados pelo servidor (service role); cliente lê os seus.
-- ═══════════════════════════════════════════════════════════════

-- gen_random_uuid() já vem no Postgres 13+

-- ── Perfis ──────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  cpf text,
  birth_date date,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, marketing_opt_in)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    coalesce((new.raw_user_meta_data->>'marketing_opt_in')::boolean, false)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- impede que um cliente se promova a admin
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security invoker  -- precisa enxergar o papel de quem chamou (current_user)
set search_path = public
as $$
begin
  -- só bloqueia pedidos vindos da API (anon/authenticated); SQL Editor e servidor podem
  if new.role is distinct from old.role and current_user in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'Somente administradores podem alterar papéis';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ── Catálogo ────────────────────────────────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  icon text,
  description text,
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  slug text not null unique,
  name text not null,
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  price numeric(10, 2) not null check (price >= 0),
  compare_at_price numeric(10, 2) check (compare_at_price is null or compare_at_price >= 0),
  stock int not null default 0 check (stock >= 0),
  weight_g int not null default 500 check (weight_g > 0),
  age_range text,
  tags text[] not null default '{}',
  legal_note text,
  images text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  featured boolean not null default false,
  needs_review boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);
create index products_status_idx on public.products(status);
create index products_search_idx on public.products
  using gin (to_tsvector('portuguese', name || ' ' || coalesce(description, '')));

-- Dados internos (custo, fornecedor) — nunca públicos
create table public.product_private (
  product_id uuid primary key references public.products(id) on delete cascade,
  cost numeric(10, 2),
  supplier text,
  priority text,
  notes text
);

-- ── Clientes ────────────────────────────────────────────────────
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Casa',
  recipient text not null,
  cep text not null,
  street text not null,
  number text not null,
  complement text,
  district text not null,
  city text not null,
  state char(2) not null,
  phone text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses(user_id);

create table public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ── Cupons ──────────────────────────────────────────────────────
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  description text,
  type text not null check (type in ('percent', 'fixed', 'free_shipping')),
  value numeric(10, 2) not null default 0 check (value >= 0),
  min_subtotal numeric(10, 2) not null default 0,
  max_uses int,
  used_count int not null default 0,
  first_order_only boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── Pedidos ─────────────────────────────────────────────────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  user_id uuid references auth.users(id) on delete set null,
  access_token uuid not null default gen_random_uuid(),
  email text not null,
  customer_name text not null,
  phone text,
  cpf text,
  shipping_address jsonb not null,
  shipping_method text not null,
  shipping_days int,
  items_subtotal numeric(10, 2) not null,
  discount numeric(10, 2) not null default 0,
  shipping_cost numeric(10, 2) not null default 0,
  total numeric(10, 2) not null,
  coupon_code text,
  gift_message text,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'paid', 'preparing', 'shipped', 'delivered', 'canceled', 'refunded')),
  payment_status text,
  payment_method text,
  mp_preference_id text,
  mp_payment_id text,
  tracking_code text,
  tracking_url text,
  stock_applied boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id);
create index orders_status_idx on public.orders(status);
create index orders_created_idx on public.orders(created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  sku text not null,
  name text not null,
  image text,
  unit_price numeric(10, 2) not null,
  quantity int not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items(order_id);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  message text not null,
  visible_to_customer boolean not null default true,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events(order_id, created_at);

-- ── Marketing ───────────────────────────────────────────────────
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  source text,
  coupon_code text,
  unsubscribe_token uuid not null default gen_random_uuid(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ── updated_at automático ──────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end; $$;

create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- ── Linha do tempo automática ao mudar status ──────────────────
create or replace function public.log_order_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  msg text;
begin
  if tg_op = 'INSERT' then
    insert into public.order_events (order_id, status, message)
    values (new.id, new.status, 'Pedido recebido. Aguardando pagamento.');
    return new;
  end if;
  if new.status is distinct from old.status then
    msg := case new.status
      when 'paid' then 'Pagamento aprovado! O Davi já está separando seu pedido.'
      when 'preparing' then 'Pedido em separação e embalagem.'
      when 'shipped' then 'Pedido enviado' || coalesce(' — código de rastreio ' || new.tracking_code, '') || '.'
      when 'delivered' then 'Pedido entregue. Aproveite!'
      when 'canceled' then 'Pedido cancelado.'
      when 'refunded' then 'Pagamento estornado.'
      else 'Status atualizado.'
    end;
    insert into public.order_events (order_id, status, message) values (new.id, new.status, msg);
  end if;
  return new;
end;
$$;

create trigger orders_log_insert after insert on public.orders for each row execute function public.log_order_status();
create trigger orders_log_update after update on public.orders for each row execute function public.log_order_status();

-- ── Pagamento aprovado: baixa estoque e conta uso de cupom (idempotente) ──
create or replace function public.mark_order_paid(p_order uuid, p_payment_id text, p_method text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Pedido não encontrado'; end if;

  update public.orders
     set payment_status = 'approved',
         mp_payment_id = p_payment_id,
         payment_method = coalesce(p_method, payment_method),
         status = case when status = 'pending_payment' then 'paid' else status end
   where id = p_order;

  if not o.stock_applied then
    update public.products p
       set stock = greatest(p.stock - i.quantity, 0)
      from public.order_items i
     where i.order_id = p_order and i.product_id = p.id;

    if o.coupon_code is not null then
      update public.coupons set used_count = used_count + 1 where code = o.coupon_code;
    end if;

    update public.orders set stock_applied = true where id = p_order;
  end if;
end;
$$;
revoke all on function public.mark_order_paid(uuid, text, text) from public, anon, authenticated;

-- Cliente já comprou antes? (para cupom de primeira compra)
create or replace function public.has_previous_paid_order(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.orders
     where lower(email) = lower(p_email)
       and status in ('paid', 'preparing', 'shipped', 'delivered')
  );
$$;
revoke all on function public.has_previous_paid_order(text) from public, anon, authenticated;

-- ═══════════════════════════════════════════════════════════════
-- RLS
-- ═══════════════════════════════════════════════════════════════
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_private enable row level security;
alter table public.addresses enable row level security;
alter table public.favorites enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.settings enable row level security;

-- perfis
create policy "perfil: dono lê" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "perfil: dono edita" on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- catálogo
create policy "categorias: leitura pública" on public.categories for select using (active or public.is_admin());
create policy "categorias: admin escreve" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "produtos: leitura pública dos ativos" on public.products for select using (status = 'active' or public.is_admin());
create policy "produtos: admin escreve" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "produtos privados: só admin" on public.product_private for all using (public.is_admin()) with check (public.is_admin());

-- endereços e favoritos
create policy "endereços: dono" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "endereços: admin lê" on public.addresses for select using (public.is_admin());
create policy "favoritos: dono" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- cupons: só admin (validação é feita no servidor)
create policy "cupons: admin" on public.coupons for all using (public.is_admin()) with check (public.is_admin());

-- pedidos: cliente lê os seus; admin lê e atualiza; criação só pelo servidor
create policy "pedidos: dono lê" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "pedidos: admin atualiza" on public.orders for update using (public.is_admin()) with check (public.is_admin());
create policy "itens: dono lê" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
);
create policy "eventos: dono lê" on public.order_events for select using (
  exists (select 1 from public.orders o where o.id = order_id and ((o.user_id = auth.uid() and visible_to_customer) or public.is_admin()))
);
create policy "eventos: admin cria" on public.order_events for insert with check (public.is_admin());

-- newsletter: só admin lê (inscrição é feita pelo servidor)
create policy "newsletter: admin" on public.newsletter_subscribers for all using (public.is_admin()) with check (public.is_admin());

-- configurações
create policy "config: leitura pública" on public.settings for select using (is_public or public.is_admin());
create policy "config: admin escreve" on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- ═══════════════════════════════════════════════════════════════
-- Storage: fotos dos produtos
-- ═══════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "fotos: admin envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and public.is_admin());
create policy "fotos: admin altera" on storage.objects for update to authenticated
  using (bucket_id = 'products' and public.is_admin());
create policy "fotos: admin apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and public.is_admin());

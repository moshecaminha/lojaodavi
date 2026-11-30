-- ═══ Lojão do Davi — instalação completa (cole tudo no SQL Editor do Supabase e clique em Run) ═══

-- ─── 0001_schema.sql ───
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

-- ─── 0002_fiscal_promocoes.sql ───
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

-- ─── 0003_seed.sql ───
-- Gerado por scripts/gen-seed-sql.mjs — não edite à mão.
-- Catálogo inicial do Lojão do Davi: 95 produtos, todos marcados "a validar".

insert into public.categories (slug, name, icon, description, position) values
  ('futebol-e-esportes', 'Futebol e Esportes', 'bola', 'Bolas, treino, tênis e brinquedos para gastar energia.', 0),
  ('games-e-acessorios', 'Games e Acessórios', 'controle', 'Para o setup gamer ficar completo.', 1),
  ('luta-livre', 'Luta Livre', 'cinturao', 'Bonecos, ringues e cinturões para os fãs de luta.', 2),
  ('squish-e-pelucias', 'Squish e Pelúcias', 'squish', 'Squishies, fidgets e pelúcias fofinhas.', 3),
  ('jogos-inteligentes', 'Jogos Inteligentes', 'cubo', 'Cubos, desafios e jogos para a família.', 4),
  ('ciencia-e-educacao', 'Ciência e Educação', 'ciencia', 'Ciência, criatividade e educação financeira.', 5),
  ('kits-presentes', 'Kits Presentes', 'presente', 'Presentes prontos, embalados e escolhidos pelo Davi.', 6)
on conflict (slug) do update set name = excluded.name, icon = excluded.icon, description = excluded.description, position = excluded.position;

with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-001', 'bola-de-futebol-society-infantil', 'Bola de Futebol Society Infantil', 'Bola tamanho infantil para society e quadra, costurada, ótima para treino e brincadeira.', (select id from public.categories where slug = 'futebol-e-esportes'), 64.9, 79.9, 10, 420, '6+', array['futebol']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/bola-de-futebol-society-infantil.webp']::text[], 'active', false, true, '9506.62.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 35, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-002', 'mini-gol-dobravel-com-bola', 'Mini Gol Dobrável com Bola', 'Trave dobrável com rede e bola: monta em segundos no quintal, na garagem ou na sala.', (select id from public.categories where slug = 'futebol-e-esportes'), 114.9, 139.9, 10, 1800, '5+', array['futebol']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/mini-gol-dobravel-com-bola.webp']::text[], 'active', false, true, '9506.99.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 55, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-003', 'kit-treino-de-agilidade-escada-cones-bastoes', 'Kit Treino de Agilidade (Escada + Cones + Bastões)', 'Escada de agilidade, cones e bastões para treinar velocidade e coordenação como os craques.', (select id from public.categories where slug = 'futebol-e-esportes'), 69.9, 99.9, 10, 900, '7+', array['futebol']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/kit-treino-de-agilidade-escada-cones-bastoes.webp']::text[], 'active', false, true, '9506.91.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 32, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-004', 'kit-caneleira-meiao-infantil', 'Kit Caneleira + Meião Infantil', 'Caneleira leve com meião para escolinha e jogos com os amigos.', (select id from public.categories where slug = 'futebol-e-esportes'), 49.9, 59.9, 10, 300, '6+', array['futebol']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/kit-caneleira-meiao-infantil.webp']::text[], 'active', false, true, '9506.99.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 22, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-005', 'luva-de-goleiro-infantil', 'Luva de Goleiro Infantil', 'Luva com palma acolchoada e fecho de velcro para goleiros que não deixam passar nada.', (select id from public.categories where slug = 'futebol-e-esportes'), 64.9, 79.9, 10, 250, '6+', array['futebol']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/luva-de-goleiro-infantil.webp']::text[], 'active', false, true, '6116.10.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 28, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-006', 'kit-futebol-de-dedo-campo-mini-chuteiras', 'Kit Futebol de Dedo (Campo + Mini Chuteiras)', 'Campinho com golzinhos e mini chuteiras para os dedos: futebol em cima da mesa.', (select id from public.categories where slug = 'futebol-e-esportes'), 49.9, 59.9, 10, 200, '6+', array['futebol']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-futebol-de-dedo-campo-mini-chuteiras.webp']::text[], 'active', false, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 20, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-007', 'jogo-de-futebol-de-botao-2-times-campo', 'Jogo de Futebol de Botão (2 Times + Campo)', 'O clássico que atravessa gerações: dois times, bolinha e campo para disputar com o pai.', (select id from public.categories where slug = 'futebol-e-esportes'), 79.9, 99.9, 10, 700, '6+', array['futebol']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/jogo-de-futebol-de-botao-2-times-campo.webp']::text[], 'active', false, true, '9504.90.90', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 35, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-008', 'mini-pebolim-de-mesa', 'Mini Pebolim de Mesa', 'Pebolim compacto de mesa com placar: diversão garantida para duas pessoas.', (select id from public.categories where slug = 'futebol-e-esportes'), 144.9, 189.9, 10, 3500, '6+', array['futebol']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/mini-pebolim-de-mesa.webp']::text[], 'active', false, true, '9504.90.90', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 70, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-009', 'quebra-cabeca-3d-de-estadio', 'Quebra-Cabeça 3D de Estádio', 'Monte um estádio de futebol em 3D e decore o quarto com ele.', (select id from public.categories where slug = 'futebol-e-esportes'), 74.9, 89.9, 10, 500, '8+', array['futebol']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/quebra-cabeca-3d-de-estadio.webp']::text[], 'active', false, true, '9503.00.70', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 35, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-010', 'kit-2-raquetes-de-tenis-infantil-bola-raqueteira', 'Kit 2 Raquetes de Tênis Infantil + Bola + Raqueteira', 'Duas raquetes leves, bola e raqueteira para começar no tênis com quem você ama.', (select id from public.categories where slug = 'futebol-e-esportes'), 99.9, 129.9, 10, 900, '6+', array['tenis']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/kit-2-raquetes-de-tenis-infantil-bola-raqueteira.webp']::text[], 'active', false, true, '9506.51.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 45, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-011', 'tubo-com-3-bolas-de-tenis', 'Tubo com 3 Bolas de Tênis', 'Tubo com três bolas para treinar e jogar.', (select id from public.categories where slug = 'futebol-e-esportes'), 39.9, 49.9, 10, 250, '6+', array['tenis']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/tubo-com-3-bolas-de-tenis.webp']::text[], 'active', false, true, '9506.61.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-012', 'kit-beach-tennis-infantil-2-raquetes-bola', 'Kit Beach Tennis Infantil (2 Raquetes + Bola)', 'Kit com duas raquetes e bola para o esporte que é a febre das praias.', (select id from public.categories where slug = 'futebol-e-esportes'), 124.9, 169.9, 10, 900, '7+', array['tenis']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/kit-beach-tennis-infantil-2-raquetes-bola.webp']::text[], 'active', false, true, '9506.59.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 60, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-013', 'raquete-de-tenis-infantil-23', 'Raquete de Tênis Infantil 23"', 'Raquete 23 polegadas de alumínio, leve e encordoada, para quem já está treinando.', (select id from public.categories where slug = 'futebol-e-esportes'), 154.9, 199.9, 10, 400, '8+', array['tenis']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/raquete-de-tenis-infantil-23.webp']::text[], 'active', false, true, '9506.51.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 75, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-014', 'corda-de-pular-com-contador-digital', 'Corda de Pular com Contador Digital', 'Corda com contador de pulos no cabo: aceite o desafio de bater o próprio recorde.', (select id from public.categories where slug = 'futebol-e-esportes'), 44.9, 59.9, 10, 250, '6+', array['movimento']::text[], 'Acompanha nota fiscal.', array['/produtos/corda-de-pular-com-contador-digital.webp']::text[], 'active', false, true, '9506.91.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-015', 'bola-pula-pula', 'Bola Pula-Pula', 'A bola clássica para pular com os pés: equilíbrio e muita risada.', (select id from public.categories where slug = 'futebol-e-esportes'), 64.9, 79.9, 10, 800, '6+', array['movimento']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/bola-pula-pula.webp']::text[], 'active', false, true, '9503.00.99', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-016', 'lancador-de-foguete-de-ar', 'Lançador de Foguete de Ar', 'Pisou, voou! Foguetes de espuma lançados com o pé, sem pilha.', (select id from public.categories where slug = 'futebol-e-esportes'), 69.9, 89.9, 10, 600, '6+', array['movimento']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/lancador-de-foguete-de-ar.webp']::text[], 'active', false, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-017', 'mini-cesta-de-basquete-de-porta-bola', 'Mini Cesta de Basquete de Porta + Bola', 'Tabela com aro para porta e bola macia: basquete em qualquer quarto.', (select id from public.categories where slug = 'futebol-e-esportes'), 99.9, 129.9, 10, 1200, '6+', array['movimento']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/mini-cesta-de-basquete-de-porta-bola.webp']::text[], 'active', false, true, '9506.99.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 45, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-018', 'patinete-2-rodas-dobravel-infantil', 'Patinete 2 Rodas Dobrável Infantil', 'Patinete dobrável com guidão regulável e freio traseiro. Use sempre com capacete.', (select id from public.categories where slug = 'futebol-e-esportes'), 194.9, 249.9, 10, 3200, '8+', array['movimento']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/patinete-2-rodas-dobravel-infantil.webp']::text[], 'active', false, true, '9503.00.10', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 95, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-019', 'garrafinha-esportiva-infantil-500-ml', 'Garrafinha Esportiva Infantil 500 ml', 'Garrafinha com bico e alça para escola, escolinha e passeio.', (select id from public.categories where slug = 'futebol-e-esportes'), 54.9, 64.9, 10, 200, '4+', array['movimento']::text[], 'Acompanha nota fiscal.', array['/produtos/garrafinha-esportiva-infantil-500-ml.webp']::text[], 'active', false, true, '3924.10.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 22, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-020', 'kit-30-squishies-mochi-sortidos', 'Kit 30 Squishies Mochi Sortidos', 'Trinta bichinhos macios de apertar em cores sortidas: para colecionar e dividir com os amigos.', (select id from public.categories where slug = 'squish-e-pelucias'), 59.9, 74.9, 10, 400, '6+', array['squish']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-30-squishies-mochi-sortidos.webp']::text[], 'active', true, true, '9503.00.39', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 25, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-021', 'taba-squish-gigante-patinha-15-cm', 'Taba Squish Gigante Patinha 15 cm', 'A patinha gigante e molinha que é sucesso nos vídeos. Aperta e volta devagar.', (select id from public.categories where slug = 'squish-e-pelucias'), 49.9, 59.9, 10, 200, '6+', array['squish']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/taba-squish-gigante-patinha-15-cm.webp']::text[], 'active', true, true, '9503.00.39', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 25, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-022', 'kit-3-squishies-slow-rising', 'Kit 3 Squishies Slow Rising', 'Três squishies que afundam e voltam bem devagar: o famoso apertar satisfatório.', (select id from public.categories where slug = 'squish-e-pelucias'), 79.9, 99.9, 10, 300, '6+', array['squish']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-3-squishies-slow-rising.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 35, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-023', 'kit-faca-seu-proprio-squishy', 'Kit Faça Seu Próprio Squishy', 'Kit com moldes e material para criar e decorar seus próprios squishies.', (select id from public.categories where slug = 'squish-e-pelucias'), 144.9, 199.9, 10, 800, '8+', array['squish']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-faca-seu-proprio-squishy.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 70, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-024', 'pelucia-squish-fofinha-gigante-30-cm', 'Pelúcia Squish Fofinha Gigante 30 cm', 'Pelúcia redondinha e super macia de 30 cm, perfeita para abraçar e decorar a cama.', (select id from public.categories where slug = 'squish-e-pelucias'), 64.9, 89.9, 10, 400, '3+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/pelucia-squish-fofinha-gigante-30-cm.webp']::text[], 'active', true, true, '9503.00.31', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 28, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-025', 'pelucia-squish-fofinha-15-cm', 'Pelúcia Squish Fofinha 15 cm', 'Versão mini da pelúcia fofinha, ótima para presente e coleção.', (select id from public.categories where slug = 'squish-e-pelucias'), 39.9, 49.9, 10, 200, '3+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/pelucia-squish-fofinha-15-cm.webp']::text[], 'active', true, true, '9503.00.31', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 14, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-026', 'kit-fidget-10-pecas', 'Kit Fidget 10 Peças', 'Pop it, spinner, bolinha e mais: dez peças antiestresse para levar na mochila.', (select id from public.categories where slug = 'squish-e-pelucias'), 49.9, 59.9, 10, 300, '6+', array['squish']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-fidget-10-pecas.webp']::text[], 'active', true, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 20, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-027', 'kit-fabrica-de-slime', 'Kit Fábrica de Slime', 'Tudo para criar slimes coloridos, com brilho e cheiro. Brinque com supervisão de um adulto.', (select id from public.categories where slug = 'ciencia-e-educacao'), 74.9, 89.9, 10, 700, '8+', array['criativo']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-fabrica-de-slime.webp']::text[], 'active', false, true, '9503.00.99', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 35, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-028', 'cubo-magico-3x3-magnetico-speed', 'Cubo Mágico 3x3 Magnético Speed', 'Cubo com ímãs internos para girar rápido e bater recordes de tempo.', (select id from public.categories where slug = 'jogos-inteligentes'), 54.9, 69.9, 10, 150, '6+', array['desafio']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/cubo-magico-3x3-magnetico-speed.webp']::text[], 'active', false, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 25, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-029', 'kit-4-cubos-magicos-2x2-3x3-4x4-piramide', 'Kit 4 Cubos Mágicos (2x2, 3x3, 4x4, Pirâmide)', 'Quatro desafios em um presente: do mais fácil ao mais difícil.', (select id from public.categories where slug = 'jogos-inteligentes'), 99.9, 119.9, 10, 500, '6+', array['desafio']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-4-cubos-magicos-2x2-3x3-4x4-piramide.webp']::text[], 'active', false, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 45, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-030', 'kit-de-magica-com-12-truques', 'Kit de Mágica com 12 Truques', 'Doze truques com passo a passo para fazer o show em casa.', (select id from public.categories where slug = 'jogos-inteligentes'), 84.9, 99.9, 10, 500, '8+', array['desafio']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-de-magica-com-12-truques.webp']::text[], 'active', false, true, '9505.90.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 45, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-031', 'kit-experiencias-vulcao-e-cristais', 'Kit Experiências Vulcão e Cristais', 'Monte um vulcão que entra em erupção e cultive cristais coloridos. Brinque com supervisão de um adulto.', (select id from public.categories where slug = 'ciencia-e-educacao'), 69.9, 89.9, 10, 700, '8+', array['educativo']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-experiencias-vulcao-e-cristais.webp']::text[], 'active', false, true, '9503.00.99', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 32, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-032', 'jogo-de-cartas-uno-edicao-especial', 'Jogo de Cartas UNO Edição Especial', 'O jogo de cartas mais querido das famílias, em edição especial.', (select id from public.categories where slug = 'jogos-inteligentes'), 54.9, 59.9, 10, 250, '7+', array['desafio']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/jogo-de-cartas-uno-edicao-especial.webp']::text[], 'active', false, true, '9504.40.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 28, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-033', 'mini-air-hockey-de-mesa', 'Mini Air Hockey de Mesa', 'Disputa rápida de hóquei de mesa para irmãos e amigos.', (select id from public.categories where slug = 'jogos-inteligentes'), 104.9, 139.9, 10, 1500, '6+', array['desafio']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/mini-air-hockey-de-mesa.webp']::text[], 'active', false, true, '9504.90.90', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 50, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-034', 'jogo-de-negocios-tipo-banco-imobiliario', 'Jogo de Negócios Tipo Banco Imobiliário', 'Compre, venda e negocie: o jogo que ensina a lidar com dinheiro brincando.', (select id from public.categories where slug = 'jogos-inteligentes'), 154.9, 169.9, 10, 1200, '8+', array['mini-empreendedor']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/jogo-de-negocios-tipo-banco-imobiliario.webp']::text[], 'active', false, true, '9504.90.90', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 85, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-035', 'cofrinho-caixa-eletronico-com-senha', 'Cofrinho Caixa Eletrônico com Senha', 'Cofrinho com senha que conta as moedas. Perfeito para juntar para o grande sonho.', (select id from public.categories where slug = 'ciencia-e-educacao'), 99.9, 129.9, 10, 700, '6+', array['mini-empreendedor']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/cofrinho-caixa-eletronico-com-senha.webp']::text[], 'active', false, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 45, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-036', 'kit-mini-empreendedor', 'Kit Mini Empreendedor', 'Cofrinho, caderneta de metas e adesivos: o kit exclusivo do Lojão para pequenos empreendedores.', (select id from public.categories where slug = 'ciencia-e-educacao'), 69.9, 89.9, 10, 500, '7+', array['mini-empreendedor']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-mini-empreendedor.webp']::text[], 'active', false, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-037', 'boneco-articulado-lutador-17-cm', 'Boneco Articulado Lutador 17 cm', 'Boneco articulado com acessórios para montar as maiores lutas.', (select id from public.categories where slug = 'luta-livre'), 129.9, null, 10, 300, '6+', array['luta']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/boneco-articulado-lutador-17-cm.webp']::text[], 'active', false, true, '9503.00.22', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-038', 'boneco-lutador-articulado-com-cinturao', 'Boneco Lutador Articulado com Cinturão', 'Boneco articulado de 17 cm com cinturão de campeão e acessórios.', (select id from public.categories where slug = 'luta-livre'), 139.9, null, 10, 350, '6+', array['luta']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/boneco-lutador-articulado-com-cinturao.webp']::text[], 'active', false, true, '9503.00.22', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 32, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-039', 'ringue-de-luta-com-2-bonecos', 'Ringue de Luta com 2 Bonecos', 'Ringue com cordas e dois bonecos articulados para começar o campeonato.', (select id from public.categories where slug = 'luta-livre'), 249.9, null, 10, 1300, '6+', array['luta']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/ringue-de-luta-com-2-bonecos.webp']::text[], 'active', false, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 60, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-040', 'cinturao-de-campeao-infantil', 'Cinturão de Campeão Infantil', 'Cinturão de campeão com design exclusivo do Lojão, ajustável.', (select id from public.categories where slug = 'luta-livre'), 179.9, null, 10, 600, '6+', array['luta']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/cinturao-de-campeao-infantil.webp']::text[], 'active', false, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 40, 'Testar com 2-3 un' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-041', 'suporte-carregador-duplo-para-controle', 'Suporte Carregador Duplo para Controle', 'Carrega dois controles ao mesmo tempo e deixa a mesa organizada. Confira a compatibilidade.', (select id from public.categories where slug = 'games-e-acessorios'), 79.9, 99.9, 10, 400, '8+', array['gamer']::text[], 'Produto com certificação exigida para eletrônicos. Acompanha nota fiscal.', array['/produtos/suporte-carregador-duplo-para-controle.webp']::text[], 'active', false, true, '8504.40.90', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 35, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-042', 'kit-capa-de-silicone-grips-para-controle', 'Kit Capa de Silicone + Grips para Controle', 'Capa de silicone e grips para o controle ficar firme na mão e protegido.', (select id from public.categories where slug = 'games-e-acessorios'), 39.9, 49.9, 10, 150, '6+', array['gamer']::text[], 'Acompanha nota fiscal.', array['/produtos/kit-capa-de-silicone-grips-para-controle.webp']::text[], 'active', false, true, '3926.90.90', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 15, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-043', 'headset-gamer-infantil-com-limite-de-volume', 'Headset Gamer Infantil com Limite de Volume', 'Headset com microfone e limite de volume para proteger a audição.', (select id from public.categories where slug = 'games-e-acessorios'), 114.9, 149.9, 10, 500, '8+', array['gamer']::text[], 'Produto com certificação exigida para eletrônicos. Acompanha nota fiscal.', array['/produtos/headset-gamer-infantil-com-limite-de-volume.webp']::text[], 'active', false, true, '8518.30.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 55, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-044', 'luminaria-led-gamer-de-controle', 'Luminária LED Gamer de Controle', 'Luminária em LED no formato de controle para deixar o quarto com cara de setup.', (select id from public.categories where slug = 'games-e-acessorios'), 69.9, 89.9, 10, 400, '6+', array['gamer']::text[], 'Produto com certificação exigida para eletrônicos. Acompanha nota fiscal.', array['/produtos/luminaria-led-gamer-de-controle.webp']::text[], 'active', false, true, '9405.21.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-045', 'mousepad-gamer-grande-campo-de-futebol', 'Mousepad Gamer Grande Campo de Futebol', 'Mousepad grande com estampa de campo de futebol e base antiderrapante.', (select id from public.categories where slug = 'games-e-acessorios'), 44.9, 59.9, 10, 400, '6+', array['gamer', 'futebol']::text[], 'Acompanha nota fiscal.', array['/produtos/mousepad-gamer-grande-campo-de-futebol.webp']::text[], 'active', false, true, '3926.90.90', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, '2ª leva' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-046', 'kit-presente-craque-do-lojao', 'Kit Presente Craque do Lojão', 'Bola society infantil, corda com contador e garrafinha esportiva, embalados para presente.', (select id from public.categories where slug = 'kits-presentes'), 154.9, 204.7, 10, 1000, '6+', array['kit', 'futebol']::text[], 'Cada item do kit segue as certificações exigidas. Embalado para presente.', array['/produtos/kit-presente-craque-do-lojao.webp']::text[], 'active', false, true, '9506.62.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 75, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-047', 'kit-presente-squish-box', 'Kit Presente Squish Box', 'Três squishies sortidos e uma taba squish numa caixa de presente.', (select id from public.categories where slug = 'kits-presentes'), 69.9, 99.9, 10, 500, '6+', array['kit', 'squish']::text[], 'Cada item do kit segue as certificações exigidas. Embalado para presente.', array['/produtos/kit-presente-squish-box.webp']::text[], 'active', false, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 24, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-048', 'kit-presente-setup-gamer', 'Kit Presente Setup Gamer', 'Suporte carregador, capas com grips e mousepad gamer em caixa de presente.', (select id from public.categories where slug = 'kits-presentes'), 144.9, 209.7, 10, 900, '8+', array['kit', 'gamer']::text[], 'Cada item do kit segue as certificações exigidas. Embalado para presente.', array['/produtos/kit-presente-setup-gamer.webp']::text[], 'active', false, true, '8504.40.90', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 68, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-049', 'squish-pao-de-forma-gigante-18-cm', 'Squish Pão de Forma Gigante 18 cm', 'Pão de forma gigante e cheiroso que afunda devagar e volta ao formato. O squish mais pedido no recreio.', (select id from public.categories where slug = 'squish-e-pelucias'), 49.9, 69.9, 15, 250, '6+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/squish-pao-de-forma-gigante-18-cm.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 20, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-050', 'kit-4-squish-bichinhos-slow-rising', 'Kit 4 Squish Bichinhos Slow Rising', 'Urso, gatinho, coelho e pinguim fofinhos que voltam bem devagar depois de apertar.', (select id from public.categories where slug = 'squish-e-pelucias'), 69.9, 89.9, 15, 300, '6+', array['squish']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-4-squish-bichinhos-slow-rising.webp']::text[], 'active', true, true, '9503.00.39', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-051', 'kit-2-taba-squish-gatinho-10-cm', 'Kit 2 Taba Squish Gatinho 10 cm', 'Dois gatinhos de gel macio para apertar, esticar e levar na mochila.', (select id from public.categories where slug = 'squish-e-pelucias'), 44.9, 59.9, 15, 200, '6+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-2-taba-squish-gatinho-10-cm.webp']::text[], 'active', true, true, '9503.00.39', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-052', 'kit-3-bolinhas-anti-stress-uva', 'Kit 3 Bolinhas Anti-stress Uva', 'Bolinhas de malha com bolinhas de gel por dentro: aperta e elas saltam para fora como uvas.', (select id from public.categories where slug = 'squish-e-pelucias'), 39.9, 49.9, 15, 250, '6+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-3-bolinhas-anti-stress-uva.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-053', 'squish-hamburguer-gigante', 'Squish Hambúrguer Gigante', 'Hambúrguer gigante com todas as camadas, super macio e com cheirinho doce.', (select id from public.categories where slug = 'squish-e-pelucias'), 49.9, 69.9, 15, 250, '6+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/squish-hamburguer-gigante.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 20, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-054', 'kit-6-chaveiros-squish-mini', 'Kit 6 Chaveiros Squish Mini', 'Seis mini squishies com argola de chaveiro para enfeitar a mochila e dar de lembrancinha.', (select id from public.categories where slug = 'squish-e-pelucias'), 44.9, 59.9, 15, 150, '6+', array['squish', 'brinde', 'chaveiro']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-6-chaveiros-squish-mini.webp']::text[], 'active', true, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-055', 'squish-abacate-fofo-15-cm', 'Squish Abacate Fofo 15 cm', 'Abacate sorridente que afunda e volta devagar. Fofura garantida.', (select id from public.categories where slug = 'squish-e-pelucias'), 44.9, 59.9, 15, 200, '6+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/squish-abacate-fofo-15-cm.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-056', 'squish-donut-gigante', 'Squish Donut Gigante', 'Donut com cobertura e granulado, macio e com cheirinho de doce.', (select id from public.categories where slug = 'squish-e-pelucias'), 44.9, 59.9, 15, 200, '6+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/squish-donut-gigante.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-057', 'caixa-surpresa-squish-10-itens', 'Caixa Surpresa Squish 10 Itens', 'Dez squishies e fidgets sortidos numa caixa surpresa. Ninguém sabe o que vem, e é isso que é legal.', (select id from public.categories where slug = 'squish-e-pelucias'), 84.9, 119.9, 15, 600, '6+', array['squish', 'kit']::text[], 'Cada item do kit segue as certificações exigidas. Embalado para presente.', array['/produtos/caixa-surpresa-squish-10-itens.webp']::text[], 'active', true, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 38, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-058', 'kit-3-chaveiros-controle-gamer', 'Kit 3 Chaveiros Controle Gamer', 'Três chaveiros emborrachados em formato de controle, em cores diferentes. Lembrancinha perfeita para festa gamer.', (select id from public.categories where slug = 'games-e-acessorios'), 39.9, 49.9, 15, 100, '6+', array['gamer', 'brinde', 'chaveiro']::text[], 'Acompanha nota fiscal.', array['/produtos/kit-3-chaveiros-controle-gamer.webp']::text[], 'active', false, true, '3926.40.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 12, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-059', 'kit-4-chaveiros-gamer', 'Kit 4 Chaveiros Gamer', 'Controle, console, fone e moedinha: quatro chaveiros emborrachados para quem vive no game.', (select id from public.categories where slug = 'games-e-acessorios'), 39.9, 59.9, 15, 120, '6+', array['gamer', 'brinde', 'chaveiro']::text[], 'Acompanha nota fiscal.', array['/produtos/kit-4-chaveiros-gamer.webp']::text[], 'active', false, true, '3926.40.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 16, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-060', 'copo-gamer-com-canudo-500-ml', 'Copo Gamer com Canudo 500 ml', 'Copo com tampa e canudo, estampa de controle e botões. Livre de BPA.', (select id from public.categories where slug = 'games-e-acessorios'), 39.9, 54.9, 15, 250, '4+', array['gamer', 'brinde', 'copo']::text[], 'Acompanha nota fiscal.', array['/produtos/copo-gamer-com-canudo-500-ml.webp']::text[], 'active', true, true, '3924.10.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 16, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-061', 'copo-termico-gamer-500-ml', 'Copo Térmico Gamer 500 ml', 'Copo térmico de inox com tampa: a bebida fica gelada por horas durante a partida.', (select id from public.categories where slug = 'games-e-acessorios'), 69.9, 99.9, 15, 400, '6+', array['gamer', 'brinde', 'copo']::text[], 'Acompanha nota fiscal.', array['/produtos/copo-termico-gamer-500-ml.webp']::text[], 'active', false, true, '9617.00.10', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-062', 'caneca-gamer-personalizada-com-nome-325-ml', 'Caneca Gamer Personalizada com Nome 325 ml', 'Caneca de cerâmica com arte gamer e o nome que você escolher. Escreva o nome no campo de mensagem do checkout.', (select id from public.categories where slug = 'games-e-acessorios'), 44.9, 59.9, 15, 450, '6+', array['gamer', 'brinde', 'caneca', 'personalizado']::text[], 'Acompanha nota fiscal.', array['/produtos/caneca-gamer-personalizada-com-nome-325-ml.webp']::text[], 'active', true, true, '6912.00.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-063', 'luminaria-neon-led-game-on', 'Luminária Neon LED Game On', 'Placa de LED estilo neon com a frase GAME ON. Liga na USB e deixa o quarto com cara de setup.', (select id from public.categories where slug = 'games-e-acessorios'), 89.9, 129.9, 15, 500, '8+', array['gamer', 'brinde']::text[], 'Produto com certificação exigida para eletrônicos. Acompanha nota fiscal.', array['/produtos/luminaria-neon-led-game-on.webp']::text[], 'active', false, true, '9405.61.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 40, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-064', 'placa-decorativa-zona-gamer-20x30', 'Placa Decorativa Zona Gamer 20x30', 'Placa de MDF para a porta do quarto: entrada só para jogadores.', (select id from public.categories where slug = 'games-e-acessorios'), 39.9, 49.9, 15, 300, '6+', array['gamer', 'brinde']::text[], 'Acompanha nota fiscal.', array['/produtos/placa-decorativa-zona-gamer-20x30.webp']::text[], 'active', false, true, '4421.99.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 14, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-065', 'almofada-controle-de-video-game', 'Almofada Controle de Video Game', 'Almofada fofinha em formato de controle para a cama ou o sofá da jogatina.', (select id from public.categories where slug = 'games-e-acessorios'), 69.9, 89.9, 15, 400, '4+', array['gamer', 'brinde']::text[], 'Acompanha nota fiscal.', array['/produtos/almofada-controle-de-video-game.webp']::text[], 'active', false, true, '9404.90.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-066', 'suporte-de-headset-de-mesa', 'Suporte de Headset de Mesa', 'Suporte firme para pendurar o headset e deixar a mesa organizada.', (select id from public.categories where slug = 'games-e-acessorios'), 59.9, 79.9, 15, 450, '8+', array['gamer']::text[], 'Acompanha nota fiscal.', array['/produtos/suporte-de-headset-de-mesa.webp']::text[], 'active', false, true, '3926.90.90', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 25, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-067', 'mousepad-gamer-rgb-com-led', 'Mousepad Gamer RGB com LED', 'Mousepad grande com borda de LED colorido e base antiderrapante. Liga na USB.', (select id from public.categories where slug = 'games-e-acessorios'), 84.9, 119.9, 15, 600, '8+', array['gamer']::text[], 'Produto com certificação exigida para eletrônicos. Acompanha nota fiscal.', array['/produtos/mousepad-gamer-rgb-com-led.webp']::text[], 'active', false, true, '3926.90.90', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 38, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-068', 'kit-presente-mini-gamer', 'Kit Presente Mini Gamer', 'Chaveiro de controle, copo gamer com canudo e cartela de adesivos numa caixa de presente.', (select id from public.categories where slug = 'kits-presentes'), 69.9, 109.9, 15, 500, '6+', array['kit', 'gamer', 'brinde']::text[], 'Cada item do kit segue as certificações exigidas. Embalado para presente.', array['/produtos/kit-presente-mini-gamer.webp']::text[], 'active', true, true, '3924.10.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 32, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-069', 'kit-presente-squish-lovers', 'Kit Presente Squish Lovers', 'Pão de forma gigante, 3 bolinhas uva e 6 chaveiros squish numa caixa de presente.', (select id from public.categories where slug = 'kits-presentes'), 109.9, 169.9, 15, 700, '6+', array['kit', 'squish']::text[], 'Cada item do kit segue as certificações exigidas. Embalado para presente.', array['/produtos/kit-presente-squish-lovers.webp']::text[], 'active', false, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 52, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-070', 'kit-2-bolas-squeeze-de-gel-sensorial', 'Kit 2 Bolas Squeeze de Gel Sensorial', 'Bolas de gel macio que esticam, amassam e voltam ao formato. O squeeze sensorial que virou febre nas redes.', (select id from public.categories where slug = 'squish-e-pelucias'), 39.9, 59.9, 15, 300, '6+', array['squish', 'brinde', 'sensorial']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-2-bolas-squeeze-de-gel-sensorial.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 16, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-071', 'kit-4-squish-cubos-de-gelo', 'Kit 4 Squish Cubos de Gelo', 'Cubinhos transparentes e geladinhos ao toque, com carinha fofa. Ótimos para aliviar o estresse.', (select id from public.categories where slug = 'squish-e-pelucias'), 44.9, 59.9, 15, 250, '6+', array['squish', 'brinde', 'sensorial']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-4-squish-cubos-de-gelo.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-072', 'kit-3-squish-ursinhos-de-goma', 'Kit 3 Squish Ursinhos de Goma', 'Ursinhos coloridos e translúcidos que parecem bala de goma, macios de apertar.', (select id from public.categories where slug = 'squish-e-pelucias'), 39.9, 54.9, 15, 200, '6+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-3-squish-ursinhos-de-goma.webp']::text[], 'active', true, true, '9503.00.39', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 16, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-073', 'kit-8-squishies-transparentes-sensoriais', 'Kit 8 Squishies Transparentes Sensoriais', 'Oito formatos transparentes com bolinhas e glitter por dentro. Kit perfeito para dividir com os amigos.', (select id from public.categories where slug = 'squish-e-pelucias'), 54.9, 79.9, 15, 350, '6+', array['squish', 'sensorial']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-8-squishies-transparentes-sensoriais.webp']::text[], 'active', true, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 24, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-074', 'squish-cupcake-gigante', 'Squish Cupcake Gigante', 'Cupcake gigante com cobertura e cereja, cheirinho de doce e volta devagar.', (select id from public.categories where slug = 'squish-e-pelucias'), 44.9, 59.9, 15, 220, '6+', array['squish', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/squish-cupcake-gigante.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-075', 'mochila-escolar-gamer', 'Mochila Escolar Gamer', 'Mochila resistente com estampa de controle, bolso frontal e alças acolchoadas. Pronta para a volta às aulas.', (select id from public.categories where slug = 'games-e-acessorios'), 99.9, 149.9, 15, 700, '6+', array['gamer', 'volta-as-aulas']::text[], 'Acompanha nota fiscal.', array['/produtos/mochila-escolar-gamer.webp']::text[], 'active', false, true, '4202.92.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 45, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-076', 'kit-3-quadros-decorativos-gamer-a4', 'Kit 3 Quadros Decorativos Gamer A4', 'Três quadros com moldura preta e artes PLAY, GAME e WIN para o quarto gamer.', (select id from public.categories where slug = 'games-e-acessorios'), 44.9, 69.9, 15, 600, '6+', array['gamer', 'brinde', 'decoracao']::text[], 'Acompanha nota fiscal.', array['/produtos/kit-3-quadros-decorativos-gamer-a4.webp']::text[], 'active', false, true, '4421.99.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-077', 'planner-gamer-2027', 'Planner Gamer 2027', 'Agenda com espiral, metas da semana e páginas para anotar recordes. Ótimo presente de fim de ano.', (select id from public.categories where slug = 'games-e-acessorios'), 39.9, 49.9, 15, 400, '8+', array['gamer', 'brinde', 'volta-as-aulas']::text[], 'Acompanha nota fiscal.', array['/produtos/planner-gamer-2027.webp']::text[], 'active', false, true, '4820.10.00', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 14, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-078', 'case-protetor-para-controle', 'Case Protetor para Controle', 'Estojo rígido com zíper para levar o controle na mochila sem riscos. Confira as medidas.', (select id from public.categories where slug = 'games-e-acessorios'), 49.9, 69.9, 15, 300, '6+', array['gamer', 'brinde']::text[], 'Acompanha nota fiscal.', array['/produtos/case-protetor-para-controle.webp']::text[], 'active', false, true, '4202.99.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 20, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-079', 'kit-robotica-solar-12-em-1', 'Kit Robótica Solar 12 em 1', 'Monte 12 robôs diferentes movidos a energia solar. Ciência e engenharia brincando.', (select id from public.categories where slug = 'ciencia-e-educacao'), 89.9, 129.9, 15, 600, '8+', array['educativo', 'stem']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-robotica-solar-12-em-1.webp']::text[], 'active', true, true, '9503.00.50', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 40, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-080', 'kit-escavacao-de-dinossauro', 'Kit Escavação de Dinossauro', 'Bloco de gesso com fóssil escondido, ferramentas de paleontólogo e ficha do dinossauro.', (select id from public.categories where slug = 'ciencia-e-educacao'), 44.9, 59.9, 15, 500, '6+', array['educativo', 'stem', 'brinde']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-escavacao-de-dinossauro.webp']::text[], 'active', false, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 18, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-081', 'blocos-de-montar-magneticos-40-pecas', 'Blocos de Montar Magnéticos 40 Peças', 'Peças magnéticas coloridas para montar casas, foguetes e o que a imaginação mandar.', (select id from public.categories where slug = 'ciencia-e-educacao'), 99.9, 149.9, 15, 900, '6+', array['educativo', 'stem']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/blocos-de-montar-magneticos-40-pecas.webp']::text[], 'active', false, true, '9503.00.60', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 45, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-082', 'jogo-quem-sou-eu-de-adivinhacao', 'Jogo Quem Sou Eu? de Adivinhação', 'Dois tabuleiros e 24 personagens: faça perguntas e descubra quem o adversário escolheu.', (select id from public.categories where slug = 'jogos-inteligentes'), 69.9, 89.9, 15, 700, '6+', array['desafio', 'familia']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/jogo-quem-sou-eu-de-adivinhacao.webp']::text[], 'active', false, true, '9504.90.90', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-083', 'jogo-de-mimica-e-desenho-em-familia', 'Jogo de Mímica e Desenho em Família', 'Cartas com desafios de mímica, desenho e palavras para jogar em equipes. Diversão para a família toda.', (select id from public.categories where slug = 'jogos-inteligentes'), 79.9, 99.9, 15, 800, '8+', array['desafio', 'familia']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/jogo-de-mimica-e-desenho-em-familia.webp']::text[], 'active', false, true, '9504.90.90', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 35, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-084', 'kit-massinha-fabrica-de-sorvetes', 'Kit Massinha Fábrica de Sorvetes', 'Massinhas coloridas, moldes e acessórios para montar sorvetes de mentirinha.', (select id from public.categories where slug = 'ciencia-e-educacao'), 64.9, 89.9, 15, 700, '4+', array['criativo']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-massinha-fabrica-de-sorvetes.webp']::text[], 'active', false, true, '3407.00.10', 0)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 28, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-085', 'kit-colecionador-de-cartas-fichario-100-protetores', 'Kit Colecionador de Cartas: Fichário + 100 Protetores', 'Fichário com páginas de 9 bolsos e 100 protetores para guardar as cartas colecionáveis.', (select id from public.categories where slug = 'jogos-inteligentes'), 64.9, 99.9, 15, 600, '8+', array['colecionavel', 'brinde']::text[], 'Acompanha nota fiscal.', array['/produtos/kit-colecionador-de-cartas-fichario-100-protetores.webp']::text[], 'active', false, true, '4820.30.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 28, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-086', 'kit-treino-de-embaixadinha-com-bola', 'Kit Treino de Embaixadinha com Bola', 'Cinto com elástico preso à bola para treinar embaixadinha e chute sozinho, sem correr atrás da bola.', (select id from public.categories where slug = 'futebol-e-esportes'), 49.9, 69.9, 15, 450, '6+', array['futebol', 'brinde']::text[], 'Artigo esportivo. Acompanha nota fiscal.', array['/produtos/kit-treino-de-embaixadinha-com-bola.webp']::text[], 'active', true, true, '9506.99.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 20, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-087', 'kit-piao-de-batalha-com-arena-e-4-pioes', 'Kit Pião de Batalha com Arena e 4 Piões', 'Arena, lançadores e quatro piões de metal para batalhas emocionantes.', (select id from public.categories where slug = 'jogos-inteligentes'), 89.9, 129.9, 15, 900, '8+', array['desafio', 'batalha']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-piao-de-batalha-com-arena-e-4-pioes.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 40, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-088', 'kit-2-luvas-de-boxe-infantil', 'Kit 2 Luvas de Boxe Infantil', 'Par de luvas acolchoadas de espuma para brincar e gastar energia com segurança.', (select id from public.categories where slug = 'luta-livre'), 139.9, null, 15, 500, '5+', array['luta', 'movimento']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-2-luvas-de-boxe-infantil.webp']::text[], 'active', false, true, '9506.91.00', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 30, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-089', 'kit-presente-sensorial', 'Kit Presente Sensorial', 'Bola squeeze de gel, cubos de gelo squish e ursinhos de goma numa caixa de presente.', (select id from public.categories where slug = 'kits-presentes'), 99.9, 149.9, 15, 700, '6+', array['kit', 'squish', 'sensorial']::text[], 'Cada item do kit segue as certificações exigidas. Embalado para presente.', array['/produtos/kit-presente-sensorial.webp']::text[], 'active', false, true, '9503.00.80', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 45, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-090', 'kit-3-mini-squish-bola-de-gel-transparente', 'Kit 3 Mini Squish Bola de Gel Transparente', 'Três bolinhas de gel transparente, geladinhas e molinhas: aperta, estica e elas voltam devagar ao formato. A sensação do recreio.', (select id from public.categories where slug = 'squish-e-pelucias'), 19.9, 29.9, 20, 150, '6+', array['squish', 'brinde', 'sensorial', 'natal']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-3-mini-squish-bola-de-gel-transparente.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 5, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-091', 'kit-5-squish-mochi-bichinhos', 'Kit 5 Squish Mochi Bichinhos', 'Cinco mochis macios de apertar, com bichinhos e cores sortidas. Ótimo para lembrancinha e para dividir com os amigos.', (select id from public.categories where slug = 'squish-e-pelucias'), 29.9, 39.9, 20, 120, '6+', array['squish', 'brinde', 'lembrancinha']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/kit-5-squish-mochi-bichinhos.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 4, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-092', 'squish-bola-de-malte-rosa-e-azul-6-cm', 'Squish Bola de Malte Rosa e Azul 6 cm', 'Bola transparente de 6 cm que imita bala de açúcar de malte, em rosa e azul. Maleável, volta devagar e alivia o estresse.', (select id from public.categories where slug = 'squish-e-pelucias'), 25.9, 39.9, 20, 120, '6+', array['squish', 'brinde', 'sensorial']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/squish-bola-de-malte-rosa-e-azul-6-cm.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 7, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-093', 'squish-dumpling-de-natal-rena', 'Squish Dumpling de Natal Rena', 'Pãozinho squish de Natal com orelhinhas de rena e glitter por dentro, vendido por unidade. Para presentear a turma, a caixa com 6 sai mais em conta.', (select id from public.categories where slug = 'squish-e-pelucias'), 49, null, 20, 150, '6+', array['squish', 'natal', 'brinde', 'opcao:dumpling-natal']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/squish-dumpling-de-natal-rena.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 10, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-094', 'caixa-christmas-squishy-bun-com-6-renas', 'Caixa Christmas Squishy Bun com 6 Renas', 'Caixa de Natal com 6 pãozinhos squish de rena com glitter, cada um na sua cápsula. Sai a R$ 39,83 cada: R$ 55 a menos do que comprar 6 avulsos.', (select id from public.categories where slug = 'squish-e-pelucias'), 239, 294, 20, 700, '6+', array['squish', 'natal', 'kit', 'lembrancinha', 'opcao:dumpling-natal']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/caixa-christmas-squishy-bun-com-6-renas.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 35, 'Começar já' from ins;
with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values ('LD-095', 'squish-cubo-de-gelo-elastico-com-glitter', 'Squish Cubo de Gelo Elástico com Glitter', 'Cubo transparente com glitter por dentro que estica, amassa e volta ao formato. Geladinho ao toque e super satisfatório.', (select id from public.categories where slug = 'squish-e-pelucias'), 29.9, 44.9, 20, 150, '6+', array['squish', 'brinde', 'sensorial']::text[], 'Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.', array['/produtos/squish-cubo-de-gelo-elastico-com-glitter.webp']::text[], 'active', true, true, '9503.00.99', 2)
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, 8, 'Começar já' from ins;

insert into public.coupons (code, description, type, value, min_subtotal, first_order_only) values
  ('BEMVINDO10', '10% na primeira compra (newsletter)', 'percent', 10, 0, true),
  ('FRETEGRATIS', 'Frete grátis acima de R$ 149', 'free_shipping', 0, 149, false)
on conflict (code) do nothing;

insert into public.settings (key, value, is_public) values
  ('store', '{"name":"Lojão do Davi","tagline":"Brinquedos, games, esporte, squish e muito mais!","whatsapp":"","instagram":"","email":"","responsible":"","cnpj":""}', true),
  ('goal', '{"enabled":true,"title":"Rumo ao PS5","target":4500,"current":0,"message":"Cada compra ajuda o Davi a chegar no sonho dele!"}', true),
  ('shipping', '{"free_above":300,"handling_days":2,"origin_state":"PE","origin_cep":"54440620","origin_lat":-8.1981657,"origin_lng":-34.918418,"local_tiers":[[5,4.9],[10,9.9],[20,12.9],[30,14.9]]}', true),
  ('announcement', '{"enabled":true,"text":"🎁 Kits prontos para presentear · Frete grátis acima de R$ 300"}', true)
on conflict (key) do nothing;

-- ─── 0004_hardening.sql ───
-- Ajustes apontados pelo verificador de segurança do Supabase.
-- Funções de gatilho não precisam ser chamadas pela API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_order_status() from public, anon, authenticated;
-- is_admin() continua liberada: as regras de RLS a usam e ela só diz se quem chama é admin.
alter function public.touch_updated_at() set search_path = public;

-- ─── 0005_remarketing.sql ───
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

-- ─── 0006_cron_lembretes.sql ───
-- Roda os lembretes (pedido não pago e carrinho abandonado) de hora em hora.
-- Troque TROQUE-PELO-CRON_SECRET pelo mesmo valor da variável CRON_SECRET na Vercel.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret('TROQUE-PELO-CRON_SECRET', 'cron_secret', 'Protege /api/cron/lembretes');
select cron.schedule(
  'lojao-lembretes-de-hora-em-hora',
  '7 * * * *',
  $$ select net.http_post(
       url := 'https://lojaododavi.com.br/api/cron/lembretes',
       headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'), 'Content-Type', 'application/json'),
       body := '{}'::jsonb,
       timeout_milliseconds := 30000
     ) $$
);

-- ─── 0007_pg_net_schema.sql ───
-- pg_net fora do schema public (recomendação do verificador do Supabase)
drop extension if exists pg_net;
create extension pg_net with schema extensions;

-- ─── 0008_fk_indexes.sql ───
-- índices das chaves estrangeiras (recomendação de desempenho do Supabase)
create index if not exists abandoned_carts_user_idx on public.abandoned_carts(user_id);
create index if not exists favorites_product_idx on public.favorites(product_id);
create index if not exists order_items_product_idx on public.order_items(product_id);

-- ─── 0009_trocas.sql ───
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

-- ═══ Depois de criar sua conta no site, rode SÓ a linha abaixo trocando o e-mail para virar admin ═══
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'SEU-EMAIL@exemplo.com');

-- índices das chaves estrangeiras (recomendação de desempenho do Supabase)
create index if not exists abandoned_carts_user_idx on public.abandoned_carts(user_id);
create index if not exists favorites_product_idx on public.favorites(product_id);
create index if not exists order_items_product_idx on public.order_items(product_id);

// Gera supabase/migrations/0003_seed.sql a partir de src/data/catalog.json
// Uso: npm run gen:seed
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const { categories, products } = JSON.parse(fs.readFileSync(path.join(root, "src/data/catalog.json"), "utf8"));

const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${a.map(q).join(", ")}]::text[]`;

let sql = `-- Gerado por scripts/gen-seed-sql.mjs — não edite à mão.
-- Catálogo inicial do Lojão do Davi: ${products.length} produtos, todos marcados "a validar".

insert into public.categories (slug, name, icon, description, position) values
${categories.map((c) => `  (${q(c.slug)}, ${q(c.name)}, ${q(c.icon)}, ${q(c.description)}, ${c.position})`).join(",\n")}
on conflict (slug) do update set name = excluded.name, icon = excluded.icon, description = excluded.description, position = excluded.position;

`;

for (const p of products) {
  sql += `with ins as (
  insert into public.products (sku, slug, name, description, category_id, price, compare_at_price, stock, weight_g, age_range, tags, legal_note, images, status, featured, needs_review, ncm, origin)
  values (${q(p.sku)}, ${q(p.slug)}, ${q(p.name)}, ${q(p.description)}, (select id from public.categories where slug = ${q(p.category)}), ${p.price}, ${p.compare_at_price}, ${p.stock}, ${p.weight_g}, ${q(p.age)}, ${arr(p.tags)}, ${q(p.legal_note)}, ${arr([p.image])}, 'active', ${p.featured}, true, ${q(p.ncm)}, ${p.origin})
  on conflict (sku) do nothing
  returning id
)
insert into public.product_private (product_id, cost, priority) select id, ${p.cost}, ${q(p.priority)} from ins;
`;
}

sql += `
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
`;

fs.writeFileSync(path.join(root, "supabase/migrations/0003_seed.sql"), sql);
console.log(`0003_seed.sql gerado com ${products.length} produtos`);

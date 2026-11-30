// Testa as migrações e as regras de segurança (RLS) num Postgres em memória (PGlite).
import { describe, it, expect, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");

let db: PGlite;
const ADMIN = "11111111-1111-1111-1111-111111111111";
const ANA = "22222222-2222-2222-2222-222222222222";
const BIA = "33333333-3333-3333-3333-333333333333";

async function as(role: "anon" | "authenticated", sub: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false); select set_config('request.jwt.claim.role', '${role}', false);`);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claim.role', '', false);`);
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(read("tests/db/stubs.sql"));
  await db.exec(read("supabase/migrations/0001_schema.sql"));
  await db.exec(read("supabase/migrations/0002_fiscal_promocoes.sql"));
  await db.exec(read("supabase/migrations/0003_seed.sql"));
  await db.exec(read("supabase/migrations/0004_hardening.sql"));
  await db.exec(read("supabase/migrations/0005_remarketing.sql"));
  await db.exec(read("supabase/migrations/0009_trocas.sql"));
  // Supabase concede estes privilégios por padrão; o RLS é quem filtra.
  await db.exec(`grant all on all tables in schema public to anon, authenticated, service_role;
                 grant execute on function public.is_admin() to anon, authenticated;`);
  for (const [id, email] of [[ADMIN, "admin@x.com"], [ANA, "ana@x.com"], [BIA, "bia@x.com"]]) {
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{"full_name":"Teste"}')`, [id, email]);
  }
  await db.query(`update public.profiles set role = 'admin' where id = $1`, [ADMIN]);
}, 60_000);

describe("catálogo", () => {
  it("cadastra os 95 produtos, todos a validar, com ilustração", async () => {
    const r = await db.query<{ n: number; review: number }>(
      `select count(*)::int n, count(*) filter (where needs_review)::int review from public.products where array_length(images,1) = 1`,
    );
    expect(r.rows[0]).toEqual({ n: 95, review: 95 });
  });

  it("visitante vê produtos ativos, mas nunca o custo", async () => {
    const pub = await as("anon", null, `select count(*)::int n from public.products`);
    expect((pub.rows[0] as { n: number }).n).toBe(95);
    const priv = await as("anon", null, `select count(*)::int n from public.product_private`);
    expect((priv.rows[0] as { n: number }).n).toBe(0);
  });

  it("rascunho some da vitrine, mas o admin continua vendo", async () => {
    await db.exec(`update public.products set status = 'draft' where sku = 'LD-001'`);
    const anon = await as("anon", null, `select count(*)::int n from public.products where sku = 'LD-001'`);
    const adm = await as("authenticated", ADMIN, `select count(*)::int n from public.products where sku = 'LD-001'`);
    expect((anon.rows[0] as { n: number }).n).toBe(0);
    expect((adm.rows[0] as { n: number }).n).toBe(1);
    await db.exec(`update public.products set status = 'active' where sku = 'LD-001'`);
  });

  it("cliente não consegue alterar preço", async () => {
    const before = await db.query<{ price: string }>(`select price from public.products where sku = 'LD-002'`);
    await as("authenticated", ANA, `update public.products set price = 1 where sku = 'LD-002'`);
    const r = await db.query<{ price: string }>(`select price from public.products where sku = 'LD-002'`);
    expect(Number(r.rows[0].price)).toBe(Number(before.rows[0].price));
  });

  it("visitante não lê cupons", async () => {
    const r = await as("anon", null, `select count(*)::int n from public.coupons`);
    expect((r.rows[0] as { n: number }).n).toBe(0);
  });
});

describe("fiscal e promoção no banco", () => {
  it("todos os produtos chegam com NCM", async () => {
    const r = await db.query<{ n: number }>(`select count(*)::int n from public.products where ncm is null`);
    expect(r.rows[0].n).toBe(0);
  });
  it("preço efetivo respeita promoção e prazo", async () => {
    await db.exec(`update public.products set promo_price = 10, promo_ends_at = now() + interval '1 day' where sku = 'LD-003'`);
    await db.exec(`update public.products set promo_price = 10, promo_ends_at = now() - interval '1 day' where sku = 'LD-004'`);
    const r = await db.query<{ sku: string; eff: string; price: string }>(`select sku, public.effective_price(p) eff, price from public.products p where sku in ('LD-003','LD-004') order by sku`);
    expect(Number(r.rows[0].eff)).toBe(10);
    expect(Number(r.rows[1].eff)).toBe(Number(r.rows[1].price));
  });
  it("recusa NCM e chave de nota em formato errado", async () => {
    await expect(db.exec(`update public.products set ncm = '95030099' where sku = 'LD-005'`)).rejects.toThrow();
    await expect(db.exec(`insert into public.orders (email, customer_name, shipping_address, shipping_method, items_subtotal, total, invoice_key) values ('a@a.com', 'x', '{}', 'PAC', 1, 1, '123')`)).rejects.toThrow();
  });
});

describe("perfis", () => {
  it("cria perfil ao cadastrar e impede cliente de virar admin", async () => {
    await expect(as("authenticated", ANA, `update public.profiles set role = 'admin' where id = '${ANA}'`)).rejects.toThrow(/administradores/);
    const ok = await as("authenticated", ANA, `update public.profiles set full_name = 'Ana Souza' where id = '${ANA}' returning full_name`);
    expect(ok.rows).toHaveLength(1);
  });

  it("um cliente não vê o perfil do outro", async () => {
    const r = await as("authenticated", ANA, `select id from public.profiles`);
    expect(r.rows).toEqual([{ id: ANA }]);
  });
});

describe("pedidos", () => {
  let orderId = "";

  beforeAll(async () => {
    const o = await db.query<{ id: string }>(
      `insert into public.orders (user_id, email, customer_name, shipping_address, shipping_method, items_subtotal, shipping_cost, total, coupon_code)
       values ($1, 'ana@x.com', 'Ana', '{"cep":"50000000"}', 'PAC', 99.80, 20, 119.80, 'BEMVINDO10') returning id`,
      [ANA],
    );
    orderId = o.rows[0].id;
    await db.query(
      `insert into public.order_items (order_id, product_id, sku, name, unit_price, quantity)
       select $1, id, sku, name, price, 2 from public.products where sku = 'LD-020'`,
      [orderId],
    );
  });

  it("cliente vê o próprio pedido e a linha do tempo; outro cliente não vê", async () => {
    const mine = await as("authenticated", ANA, `select count(*)::int n from public.orders`);
    const other = await as("authenticated", BIA, `select count(*)::int n from public.orders`);
    const events = await as("authenticated", ANA, `select message from public.order_events where order_id = $1`, [orderId]);
    expect((mine.rows[0] as { n: number }).n).toBe(1);
    expect((other.rows[0] as { n: number }).n).toBe(0);
    expect(events.rows.length).toBe(1);
  });

  it("cliente não cria pedido direto no banco (só o servidor)", async () => {
    await expect(
      as("authenticated", ANA, `insert into public.orders (email, customer_name, shipping_address, shipping_method, items_subtotal, total) values ('a@a', 'x', '{}', 'PAC', 1, 1)`),
    ).rejects.toThrow();
  });

  it("pagamento aprovado baixa estoque e conta o cupom uma única vez", async () => {
    await db.query(`select public.mark_order_paid($1, 'MP-1', 'pix')`, [orderId]);
    await db.query(`select public.mark_order_paid($1, 'MP-1', 'pix')`, [orderId]); // webhook repetido
    const stock = await db.query<{ stock: number }>(`select stock from public.products where sku = 'LD-020'`);
    const coupon = await db.query<{ used_count: number }>(`select used_count from public.coupons where code = 'BEMVINDO10'`);
    const order = await db.query<{ status: string }>(`select status from public.orders where id = $1`, [orderId]);
    expect(stock.rows[0].stock).toBe(8);
    expect(coupon.rows[0].used_count).toBe(1);
    expect(order.rows[0].status).toBe("paid");
  });

  it("cliente não consegue chamar a baixa de estoque", async () => {
    await expect(as("authenticated", ANA, `select public.mark_order_paid('${orderId}', 'x', 'pix')`)).rejects.toThrow();
  });

  it("admin envia o pedido com rastreio e o cliente vê o evento", async () => {
    await as("authenticated", ADMIN, `update public.orders set status = 'shipped', tracking_code = 'AA123456789BR' where id = $1`, [orderId]);
    const ev = await as("authenticated", ANA, `select message from public.order_events where order_id = $1 order by created_at`, [orderId]);
    expect((ev.rows as { message: string }[]).some((e) => e.message.includes("AA123456789BR"))).toBe(true);
  });

  it("cliente não muda o status do próprio pedido", async () => {
    await as("authenticated", ANA, `update public.orders set status = 'delivered' where id = $1`, [orderId]);
    const r = await db.query<{ status: string }>(`select status from public.orders where id = $1`, [orderId]);
    expect(r.rows[0].status).toBe("shipped");
  });
});

describe("lembretes (remarketing)", () => {
  it("visitante e cliente não leem carrinhos abandonados nem descadastros", async () => {
    await db.exec(`insert into public.abandoned_carts (email, items) values ('x@y.com', '[]')`);
    const a = await as("anon", null, `select count(*)::int n from public.abandoned_carts`);
    const b = await as("authenticated", ANA, `select count(*)::int n from public.abandoned_carts`);
    expect((a.rows[0] as { n: number }).n).toBe(0);
    expect((b.rows[0] as { n: number }).n).toBe(0);
  });
  it("um carrinho aberto por e-mail", async () => {
    await expect(db.exec(`insert into public.abandoned_carts (email, items) values ('X@y.com', '[]')`)).rejects.toThrow();
  });
});

describe("trocas e devoluções", () => {
  it("só o admin lê os pedidos de troca; protocolo começa em 5001", async () => {
    const r = await db.query<{ protocol: string }>(`insert into public.return_requests (name, email, kind, reason) values ('Ana', 'ana@x.com', 'arrependimento', 'Desisti') returning protocol`);
    expect(Number(r.rows[0].protocol)).toBe(5001);
    const anon = await as("anon", null, `select count(*)::int n from public.return_requests`);
    const ana = await as("authenticated", ANA, `select count(*)::int n from public.return_requests`);
    const adm = await as("authenticated", ADMIN, `select count(*)::int n from public.return_requests`);
    expect([(anon.rows[0] as { n: number }).n, (ana.rows[0] as { n: number }).n, (adm.rows[0] as { n: number }).n]).toEqual([0, 0, 1]);
  });
  it("recusa tipo inválido", async () => {
    await expect(db.exec(`insert into public.return_requests (name, email, kind, reason) values ('x', 'x@x.com', 'qualquer', 'y')`)).rejects.toThrow();
  });
});

import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";

// Planilha com tudo o que o emissor de nota precisa: uma linha por item.
// CFOP 5102 (mesmo estado) / 6102 (outro estado) e CSOSN 102 valem para MEI e Simples Nacional
// revendendo mercadoria comprada de terceiros. Confirme com o contador.
const csv = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;
const money = (n: number) => n.toFixed(2).replace(".", ",");

export async function GET(req: Request) {
  const me = await getProfile();
  if (me?.role !== "admin") return NextResponse.json({ error: "acesso restrito" }, { status: 403 });
  const todos = new URL(req.url).searchParams.get("todos") === "1";
  const sb = await supabaseServer();
  const { data: ship } = await sb.from("settings").select("value").eq("key", "shipping").maybeSingle();
  const origin = String((ship?.value as { origin_state?: string } | null)?.origin_state ?? "PE").toUpperCase();

  let q = sb.from("orders")
    .select("number, created_at, customer_name, cpf, email, phone, shipping_address, shipping_cost, discount, items_subtotal, total, invoice_number, order_items(sku, name, quantity, unit_price, product_id, products(ncm, origin, gtin, unit))")
    .in("status", ["paid", "preparing", "shipped", "delivered"])
    .order("number");
  if (!todos) q = q.is("invoice_number", null);
  const { data: orders, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const head = ["pedido", "data", "cliente", "cpf", "email", "telefone", "cep", "endereco", "numero", "complemento", "bairro", "cidade", "uf",
    "sku", "produto", "ncm", "origem", "gtin", "unidade", "cfop", "csosn", "quantidade", "valor_unitario", "valor_total_item",
    "frete_do_pedido", "desconto_do_pedido", "total_do_pedido"];
  const lines = [head.join(";")];
  for (const o of orders ?? []) {
    const a = o.shipping_address as Record<string, string>;
    const cfop = (a.state ?? "").toUpperCase() === origin ? "5102" : "6102";
    for (const i of o.order_items ?? []) {
      const prod = (Array.isArray(i.products) ? i.products[0] : i.products) as { ncm?: string; origin?: number; gtin?: string; unit?: string } | null;
      lines.push([
        o.number, new Date(o.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Recife" }), o.customer_name, o.cpf, o.email, o.phone,
        a.cep, a.street, a.number, a.complement, a.district, a.city, a.state,
        i.sku, i.name, prod?.ncm ?? "", prod?.origin ?? 2, prod?.gtin ?? "SEM GTIN", prod?.unit ?? "UN", cfop, "102",
        i.quantity, money(Number(i.unit_price)), money(Number(i.unit_price) * i.quantity),
        money(Number(o.shipping_cost)), money(Number(o.discount)), money(Number(o.total)),
      ].map(csv).join(";"));
    }
  }
  const name = todos ? "pedidos-lojao-todos.csv" : "pedidos-lojao-para-emitir-nota.csv";
  return new NextResponse("﻿" + lines.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` } });
}

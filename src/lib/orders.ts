import "server-only";
import { supabaseService } from "@/lib/supabase/admin";
import type { Order } from "@/lib/types";

const ORDER_SELECT = "*, order_items(*), order_events(*)";

const normalize = (o: Order): Order => ({
  ...o,
  items_subtotal: Number(o.items_subtotal),
  discount: Number(o.discount),
  shipping_cost: Number(o.shipping_cost),
  total: Number(o.total),
  order_items: o.order_items?.map((i) => ({ ...i, unit_price: Number(i.unit_price) })),
  order_events: o.order_events?.sort((a, b) => a.created_at.localeCompare(b.created_at)),
});

/** Busca um pedido pelo link seguro (id + token) ou pelo dono logado. */
export async function getOrderForViewer(id: string, token: string | undefined, userId: string | null) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabaseService().from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  const ok = (token && data.access_token === token) || (userId && data.user_id === userId);
  return ok ? normalize(data as Order) : null;
}

export async function findOrderByNumberAndEmail(number: number, email: string) {
  const { data } = await supabaseService()
    .from("orders")
    .select("id, access_token, email")
    .eq("number", number)
    .maybeSingle();
  if (!data || data.email.toLowerCase() !== email.trim().toLowerCase()) return null;
  return data;
}

export { normalize as normalizeOrder, ORDER_SELECT };

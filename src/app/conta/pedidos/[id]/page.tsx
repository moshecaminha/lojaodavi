import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOrderForViewer } from "@/lib/orders";
import { OrderView } from "@/components/OrderView";
import Link from "next/link";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const order = await getOrderForViewer((await params).id, undefined, user.id);
  if (!order) notFound();
  return (
    <OrderView order={order}>
      {order.status === "pending_payment" && (
        <div className="rounded-2xl bg-sun-100 p-4 text-sm">Pagamento pendente. <Link href={`/pedido/${order.id}?t=${order.access_token}`} className="font-bold underline">Pagar agora</Link></div>
      )}
    </OrderView>
  );
}

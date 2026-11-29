import { redirect } from "next/navigation";
import { findOrderByNumberAndEmail } from "@/lib/orders";
import { hasSupabase } from "@/lib/env";

export const metadata = { title: "Rastrear pedido" };

async function find(formData: FormData) {
  "use server";
  const n = Number(String(formData.get("numero")).replace(/\D/g, ""));
  const email = String(formData.get("email") ?? "");
  const o = n && hasSupabase ? await findOrderByNumberAndEmail(n, email) : null;
  if (!o) redirect("/rastreio?erro=1");
  redirect(`/pedido/${o.id}?t=${o.access_token}`);
}

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="container-page max-w-lg py-12">
      <h1 className="font-display text-4xl font-extrabold text-navy">Rastrear pedido</h1>
      <p className="mt-1 text-ink/70">Use o número do pedido (está no e-mail de confirmação) e o e-mail da compra.</p>
      <form action={find} className="card mt-6 space-y-4 p-5">
        <div><label className="label" htmlFor="numero">Número do pedido</label><input id="numero" name="numero" required inputMode="numeric" className="input" placeholder="Ex.: 1001" /></div>
        <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required className="input" /></div>
        {erro && <p className="font-bold text-red-600" role="alert">Não encontramos um pedido com esse número e e-mail.</p>}
        <button className="btn-sun w-full">Ver meu pedido</button>
      </form>
    </div>
  );
}

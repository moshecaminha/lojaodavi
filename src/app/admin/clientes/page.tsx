import { supabaseServer } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/admin";
import { brl, dateTimeBR } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { setUserRole } from "../actions";

export default async function Page() {
  const me = await requireAdmin();
  const sb = await supabaseServer();
  const [{ data: profiles }, { data: orders }, users] = await Promise.all([
    sb.from("profiles").select("id, full_name, phone, role, marketing_opt_in, created_at").order("created_at", { ascending: false }),
    sb.from("orders").select("user_id, email, total, status"),
    supabaseService().auth.admin.listUsers({ perPage: 1000 }),
  ]);
  const emailOf = new Map(users.data.users.map((u) => [u.id, u.email]));
  const stats = new Map<string, { n: number; total: number }>();
  for (const o of orders ?? []) {
    if (!o.user_id || !["paid", "preparing", "shipped", "delivered"].includes(o.status)) continue;
    const s = stats.get(o.user_id) ?? { n: 0, total: 0 };
    s.n++; s.total += Number(o.total);
    stats.set(o.user_id, s);
  }
  const guests = new Set((orders ?? []).filter((o) => !o.user_id).map((o) => o.email.toLowerCase())).size;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-navy">Clientes</h1>
      <p className="text-sm text-ink/70">{profiles?.length ?? 0} contas cadastradas · {guests} clientes compraram sem cadastro</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-navy-100/60 text-left text-navy"><tr><th className="p-3">Nome</th><th>E-mail</th><th>Promoções</th><th className="text-right">Pedidos</th><th className="text-right">Total gasto</th><th className="text-right">Desde</th><th className="p-3">Acesso</th></tr></thead>
          <tbody>
            {(profiles ?? []).map((p) => {
              const s = stats.get(p.id);
              return (
                <tr key={p.id} className="border-t">
                  <td className="p-3 font-bold">{p.full_name || "—"}</td>
                  <td>{emailOf.get(p.id)}</td>
                  <td>{p.marketing_opt_in ? "Sim" : "Não"}</td>
                  <td className="text-right">{s?.n ?? 0}</td>
                  <td className="text-right font-bold">{brl(s?.total ?? 0)}</td>
                  <td className="text-right text-ink/60">{dateTimeBR(p.created_at)}</td>
                  <td className="p-3">
                    {p.id === me.id ? <span className="chip bg-navy text-white">Você (admin)</span> : (
                      <form action={setUserRole} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="role" value={p.role === "admin" ? "customer" : "admin"} />
                        <span className={`chip ${p.role === "admin" ? "bg-navy text-white" : "bg-gray-100"}`}>{p.role === "admin" ? "Admin" : "Cliente"}</span>
                        <button className="text-xs font-bold text-navy-600 hover:underline">{p.role === "admin" ? "Remover admin" : "Tornar admin"}</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

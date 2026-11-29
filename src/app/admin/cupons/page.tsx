import { supabaseServer } from "@/lib/supabase/server";
import { brl, dateTimeBR } from "@/lib/format";
import { saveCoupon, toggleCoupon } from "../actions";

export default async function Page() {
  const sb = await supabaseServer();
  const { data: coupons } = await sb.from("coupons").select("*").order("created_at", { ascending: false });
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-extrabold text-navy">Cupons</h1>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="bg-navy-100/60 text-left text-navy"><tr><th className="p-3">Código</th><th>Desconto</th><th>Regras</th><th className="text-right">Usos</th><th>Validade</th><th className="p-3"></th></tr></thead>
          <tbody>
            {(coupons ?? []).map((c) => (
              <tr key={c.id} className={`border-t ${c.active ? "" : "opacity-50"}`}>
                <td className="p-3"><b>{c.code}</b><p className="text-xs text-ink/60">{c.description}</p></td>
                <td>{c.type === "percent" ? `${Number(c.value)}%` : c.type === "fixed" ? brl(c.value) : "Frete grátis"}</td>
                <td className="text-xs">{Number(c.min_subtotal) > 0 && `A partir de ${brl(c.min_subtotal)}. `}{c.first_order_only && "Só 1ª compra."}</td>
                <td className="text-right">{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ""}</td>
                <td className="text-xs">{c.ends_at ? `até ${dateTimeBR(c.ends_at)}` : "sem prazo"}</td>
                <td className="p-3 text-right"><form action={toggleCoupon}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={String(!c.active)} /><button className="text-xs font-bold text-navy-600 hover:underline">{c.active ? "Desativar" : "Ativar"}</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form action={saveCoupon} className="card grid gap-4 p-5 sm:grid-cols-3">
        <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-3">Criar cupom</h2>
        <div><label className="label" htmlFor="code">Código</label><input id="code" name="code" required minLength={3} className="input uppercase" placeholder="NATAL15" /></div>
        <div><label className="label" htmlFor="type">Tipo</label><select id="type" name="type" className="input"><option value="percent">% de desconto</option><option value="fixed">Valor fixo (R$)</option><option value="free_shipping">Frete grátis</option></select></div>
        <div><label className="label" htmlFor="value">Valor (% ou R$)</label><input id="value" name="value" inputMode="decimal" className="input" placeholder="15" /></div>
        <div><label className="label" htmlFor="min_subtotal">Compra mínima (R$)</label><input id="min_subtotal" name="min_subtotal" inputMode="decimal" className="input" placeholder="0" /></div>
        <div><label className="label" htmlFor="max_uses">Limite de usos</label><input id="max_uses" name="max_uses" type="number" min={1} className="input" placeholder="sem limite" /></div>
        <div><label className="label" htmlFor="ends_at">Válido até</label><input id="ends_at" name="ends_at" type="date" className="input" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="description">Descrição interna</label><input id="description" name="description" className="input" /></div>
        <label className="flex items-center gap-2 self-end text-sm font-bold"><input type="checkbox" name="first_order_only" /> Só na primeira compra</label>
        <div className="sm:col-span-3"><button className="btn-sun">Criar cupom</button></div>
      </form>
    </div>
  );
}

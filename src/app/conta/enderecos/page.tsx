import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { onlyDigits } from "@/lib/format";

export const metadata = { title: "Endereços" };

async function add(formData: FormData) {
  "use server";
  const user = await requireUser();
  const g = (k: string) => String(formData.get(k) ?? "").trim();
  if (onlyDigits(g("cep")).length !== 8 || !g("street") || !g("number") || !g("city") || g("state").length !== 2) return;
  const sb = await supabaseServer();
  const { count } = await sb.from("addresses").select("id", { count: "exact", head: true });
  await sb.from("addresses").insert({
    user_id: user.id, label: g("label") || "Casa", recipient: g("recipient"), cep: onlyDigits(g("cep")), street: g("street"), number: g("number"),
    complement: g("complement") || null, district: g("district"), city: g("city"), state: g("state").toUpperCase(), is_default: !count,
  });
  revalidatePath("/conta/enderecos");
}
async function remove(formData: FormData) {
  "use server";
  await requireUser();
  const sb = await supabaseServer();
  await sb.from("addresses").delete().eq("id", String(formData.get("id")));
  revalidatePath("/conta/enderecos");
}
async function makeDefault(formData: FormData) {
  "use server";
  const user = await requireUser();
  const sb = await supabaseServer();
  await sb.from("addresses").update({ is_default: false }).eq("user_id", user.id);
  await sb.from("addresses").update({ is_default: true }).eq("id", String(formData.get("id")));
  revalidatePath("/conta/enderecos");
}

export default async function Page() {
  const sb = await supabaseServer();
  const { data: list } = await sb.from("addresses").select("*").order("is_default", { ascending: false });
  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold text-navy">Endereços</h1>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {list?.map((a) => (
          <li key={a.id} className="card p-4 text-sm">
            <p className="font-bold">{a.label} {a.is_default && <span className="chip ml-1 bg-sun text-navy">Principal</span>}</p>
            <p>{a.recipient}</p><p>{a.street}, {a.number}{a.complement ? ` — ${a.complement}` : ""}</p><p>{a.district} · {a.city}/{a.state} · {a.cep}</p>
            <div className="mt-3 flex gap-3">
              {!a.is_default && <form action={makeDefault}><input type="hidden" name="id" value={a.id} /><button className="font-bold text-navy-600 hover:underline">Tornar principal</button></form>}
              <form action={remove}><input type="hidden" name="id" value={a.id} /><button className="font-bold text-red-700 hover:underline">Excluir</button></form>
            </div>
          </li>
        ))}
      </ul>
      <form action={add} className="card mt-6 grid gap-3 p-5 sm:grid-cols-6">
        <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-6">Novo endereço</h2>
        {[["label", "Apelido (Casa, Vovó...)", 2], ["recipient", "Quem recebe", 4], ["cep", "CEP", 2], ["street", "Rua", 4], ["number", "Número", 1], ["complement", "Complemento", 2], ["district", "Bairro", 3], ["city", "Cidade", 4], ["state", "UF", 2]].map(([n, l, span]) => (
          <div key={n as string} style={{ gridColumn: `span ${span} / span ${span}` }} className="max-sm:!col-span-6"><label className="label" htmlFor={`ad-${n}`}>{l}</label><input id={`ad-${n}`} name={n as string} required={!["complement", "label"].includes(n as string)} maxLength={n === "state" ? 2 : 160} className="input" /></div>
        ))}
        <div className="sm:col-span-6"><button className="btn-sun">Salvar endereço</button></div>
      </form>
    </div>
  );
}

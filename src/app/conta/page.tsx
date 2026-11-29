import { revalidatePath } from "next/cache";
import { getProfile, requireUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { onlyDigits, isValidCpf } from "@/lib/format";

export const metadata = { title: "Minha conta" };

async function save(formData: FormData) {
  "use server";
  const user = await requireUser();
  const cpf = onlyDigits(String(formData.get("cpf") ?? ""));
  const sb = await supabaseServer();
  await sb.from("profiles").update({
    full_name: String(formData.get("full_name") ?? "").slice(0, 120),
    phone: onlyDigits(String(formData.get("phone") ?? "")).slice(0, 11) || null,
    cpf: cpf && isValidCpf(cpf) ? cpf : null,
    marketing_opt_in: formData.get("optin") === "on",
  }).eq("id", user.id);
  revalidatePath("/conta");
}

export default async function Page() {
  const p = await getProfile();
  if (!p) return null;
  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold text-navy">Olá, {p.full_name?.split(" ")[0] || "tudo bem"}? 👋</h1>
      <form action={save} className="card mt-6 grid gap-4 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label" htmlFor="full_name">Nome completo</label><input id="full_name" name="full_name" defaultValue={p.full_name ?? ""} className="input" /></div>
        <div><label className="label" htmlFor="email">E-mail</label><input id="email" value={p.email} disabled className="input bg-gray-50" /></div>
        <div><label className="label" htmlFor="phone">Celular</label><input id="phone" name="phone" defaultValue={p.phone ?? ""} className="input" /></div>
        <div><label className="label" htmlFor="cpf">CPF</label><input id="cpf" name="cpf" defaultValue={p.cpf ?? ""} className="input" /></div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="optin" defaultChecked={p.marketing_opt_in} /> Quero receber promoções por e-mail</label>
        <div className="sm:col-span-2"><button className="btn-sun">Salvar alterações</button></div>
      </form>
    </div>
  );
}

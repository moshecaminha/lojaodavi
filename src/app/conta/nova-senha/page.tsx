"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function Page() {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const p1 = String(f.get("p1")), p2 = String(f.get("p2"));
    if (p1.length < 8) return setMsg({ ok: false, t: "A senha precisa ter pelo menos 8 caracteres." });
    if (p1 !== p2) return setMsg({ ok: false, t: "As senhas não são iguais." });
    const { error } = await supabaseBrowser().auth.updateUser({ password: p1 });
    setMsg(error ? { ok: false, t: "Não foi possível trocar a senha. Entre de novo e tente outra vez." } : { ok: true, t: "Senha alterada!" });
  }
  return (
    <div className="max-w-md">
      <h1 className="font-display text-3xl font-extrabold text-navy">Trocar senha</h1>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-5">
        <div><label className="label" htmlFor="p1">Nova senha</label><input id="p1" name="p1" type="password" autoComplete="new-password" className="input" required /></div>
        <div><label className="label" htmlFor="p2">Repita a nova senha</label><input id="p2" name="p2" type="password" autoComplete="new-password" className="input" required /></div>
        {msg && <p className={`text-sm font-bold ${msg.ok ? "text-green-700" : "text-red-700"}`} role="alert">{msg.t}</p>}
        <button className="btn-sun">Salvar nova senha</button>
      </form>
    </div>
  );
}

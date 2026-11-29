"use client";
import Image from "next/image";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { env } from "@/lib/env";

type Tab = "entrar" | "cadastrar" | "esqueci";
const msgPt = (m: string) =>
  /invalid login/i.test(m) ? "E-mail ou senha incorretos." :
  /already registered|already been registered/i.test(m) ? "Este e-mail já tem cadastro. Use “Entrar”." :
  /email not confirmed/i.test(m) ? "Confirme seu e-mail pelo link que enviamos antes de entrar." :
  /password should be at least/i.test(m) ? "A senha precisa ter pelo menos 8 caracteres." :
  /rate limit/i.test(m) ? "Muitas tentativas. Espere alguns minutos." : "Não foi possível concluir. Tente de novo.";

export function AuthForms() {
  const params = useSearchParams();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/conta";
  const [tab, setTab] = useState<Tab>("entrar");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password") ?? "");
    const sb = supabaseBrowser();
    setBusy(true); setMsg(null);
    const site = env.siteUrl || location.origin;
    if (tab === "entrar") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) { setMsg({ ok: false, text: msgPt(error.message) }); setBusy(false); return; }
      window.location.href = next;
      return;
    }
    if (tab === "cadastrar") {
      if (password.length < 8) { setMsg({ ok: false, text: "A senha precisa ter pelo menos 8 caracteres." }); setBusy(false); return; }
      const { data, error } = await sb.auth.signUp({
        email, password,
        options: {
          emailRedirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}`,
          data: { full_name: String(f.get("name")), phone: String(f.get("phone") ?? ""), marketing_opt_in: f.get("optin") === "on" },
        },
      });
      if (error) setMsg({ ok: false, text: msgPt(error.message) });
      else if (data.session) { window.location.href = next; return; }
      else setMsg({ ok: true, text: "Quase lá! Enviamos um link de confirmação para o seu e-mail." });
      setBusy(false);
      return;
    }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${site}/auth/callback?next=/conta/nova-senha` });
    setMsg(error ? { ok: false, text: msgPt(error.message) } : { ok: true, text: "Se houver cadastro com esse e-mail, você vai receber um link para criar uma nova senha." });
    setBusy(false);
  }

  const tabBtn = (t: Tab, l: string) => (
    <button type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setMsg(null); }} className={`flex-1 rounded-full py-2 font-bold ${tab === t ? "bg-navy text-white" : "text-navy"}`}>{l}</button>
  );

  return (
    <div className="container-page grid max-w-4xl items-center gap-8 py-10 md:grid-cols-2">
      <div className="hidden text-center md:block">
        <Image src="/brand/davi.png" alt="" width={220} height={220} className="mx-auto rounded-full border-[6px] border-sun" />
        <p className="mt-4 font-display text-2xl font-extrabold text-navy">Com cadastro você acompanha seus pedidos, salva endereços e favoritos.</p>
      </div>
      <div className="card p-6">
        <div className="mb-5 flex rounded-full bg-navy-100 p-1" role="tablist">{tabBtn("entrar", "Entrar")}{tabBtn("cadastrar", "Criar conta")}</div>
        <form onSubmit={onSubmit} className="space-y-4">
          {tab === "cadastrar" && (
            <>
              <div><label className="label" htmlFor="name">Nome completo</label><input id="name" name="name" required autoComplete="name" className="input" /></div>
              <div><label className="label" htmlFor="phone">Celular (opcional)</label><input id="phone" name="phone" autoComplete="tel" className="input" /></div>
            </>
          )}
          <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" className="input" /></div>
          {tab !== "esqueci" && (
            <div><label className="label" htmlFor="password">Senha</label><input id="password" name="password" type="password" required minLength={tab === "cadastrar" ? 8 : undefined} autoComplete={tab === "entrar" ? "current-password" : "new-password"} className="input" />{tab === "cadastrar" && <p className="mt-1 text-xs text-ink/60">Mínimo de 8 caracteres.</p>}</div>
          )}
          {tab === "cadastrar" && (
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="optin" defaultChecked className="mt-1" /> Quero receber promoções e o cupom de 10% por e-mail.</label>
          )}
          {msg && <p className={`rounded-xl p-3 text-sm font-bold ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`} role="alert">{msg.text}</p>}
          <button disabled={busy} className="btn-sun w-full py-3">{busy ? "Aguarde..." : tab === "entrar" ? "Entrar" : tab === "cadastrar" ? "Criar minha conta" : "Enviar link"}</button>
          {tab === "entrar" && <button type="button" onClick={() => setTab("esqueci")} className="block w-full text-center text-sm font-bold text-navy-600 hover:underline">Esqueci minha senha</button>}
          {tab === "esqueci" && <button type="button" onClick={() => setTab("entrar")} className="block w-full text-center text-sm font-bold text-navy-600 hover:underline">Voltar para entrar</button>}
        </form>
      </div>
    </div>
  );
}

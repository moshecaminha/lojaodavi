"use client";
import { useState } from "react";

export function NewsletterForm({ source = "rodape", dark = false }: { source?: string; dark?: boolean }) {
  const [state, setState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("loading");
    const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: fd.get("name"), email: fd.get("email"), consent: fd.get("consent") === "on", source, website: fd.get("website") }) });
    const data = await res.json().catch(() => ({}));
    setState(res.ok ? "ok" : "error");
    setMsg(data.message ?? (res.ok ? "Pronto!" : "Não foi possível cadastrar. Tente de novo."));
  }
  if (state === "ok") {
    return <div className={`rounded-2xl p-4 font-bold ${dark ? "bg-white/10 text-white" : "bg-green-50 text-green-800"}`} role="status">{msg}</div>;
  }
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`nl-name-${source}`}>Seu nome</label>
        <input id={`nl-name-${source}`} name="name" placeholder="Seu nome" className="input sm:max-w-[10rem]" autoComplete="given-name" />
        <label className="sr-only" htmlFor={`nl-email-${source}`}>Seu e-mail</label>
        <input id={`nl-email-${source}`} name="email" type="email" required placeholder="Seu melhor e-mail" className="input" autoComplete="email" />
        {/* campo isca anti-robô */}
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <button disabled={state === "loading"} className="btn-sun shrink-0">{state === "loading" ? "Enviando..." : "Quero meu cupom"}</button>
      </div>
      <label className={`flex items-start gap-2 text-xs ${dark ? "text-white/80" : "text-ink/70"}`}>
        <input type="checkbox" name="consent" required className="mt-0.5" />
        Aceito receber novidades e promoções por e-mail. Posso cancelar quando quiser.
      </label>
      {state === "error" && <p className="text-sm font-bold text-red-600" role="alert">{msg}</p>}
    </form>
  );
}

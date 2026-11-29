import { Suspense } from "react";
import { AuthForms } from "./AuthForms";
import { hasSupabase } from "@/lib/env";
export const metadata = { title: "Entrar ou cadastrar", robots: { index: false } };
export default function Page() {
  if (!hasSupabase) {
    return <div className="container-page max-w-lg py-20 text-center"><h1 className="font-display text-3xl font-extrabold text-navy">Cadastro em breve</h1><p className="mt-2 text-ink/70">A loja está em configuração. Você já pode comprar sem cadastro.</p></div>;
  }
  return <Suspense><AuthForms /></Suspense>;
}

import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { hasSupabase } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata = { title: "Painel admin", robots: { index: false, follow: false } };

const NAV = [
  ["/admin", "Painel"],
  ["/admin/produtos", "Produtos"],
  ["/admin/pedidos", "Pedidos"],
  ["/admin/trocas", "Trocas e devoluções"],
  ["/admin/clientes", "Clientes"],
  ["/admin/cupons", "Cupons"],
  ["/admin/newsletter", "Newsletter"],
  ["/admin/configuracoes", "Configurações"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabase) {
    return <div className="container-page py-20 text-center"><h1 className="font-display text-3xl font-extrabold text-navy">Painel indisponível</h1><p>Conecte o Supabase (variáveis de ambiente) para usar o painel.</p></div>;
  }
  const me = await requireAdmin();
  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[220px_1fr]">
      <aside className="h-fit rounded-2xl bg-navy p-3 text-white lg:sticky lg:top-4">
        <div className="mb-3 flex items-center gap-2 px-2">
          <Image src="/brand/davi.png" alt="" width={36} height={36} className="rounded-full border-2 border-sun" />
          <div className="leading-tight"><p className="text-sm font-extrabold">Painel do Lojão</p><p className="text-xs text-white/70">{me.full_name || me.email}</p></div>
        </div>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">
          {NAV.map(([h, l]) => <Link key={h} href={h} className="whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold hover:bg-white/10">{l}</Link>)}
        </nav>
        <Link href="/" className="mt-3 block rounded-xl bg-sun px-3 py-2 text-center text-sm font-bold text-navy">Ver a loja</Link>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

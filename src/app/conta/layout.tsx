import Link from "next/link";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

const NAV = [["/conta", "Meus dados"], ["/conta/pedidos", "Meus pedidos"], ["/conta/enderecos", "Endereços"], ["/conta/favoritos", "Favoritos"], ["/conta/nova-senha", "Trocar senha"]];

export default async function ContaLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/conta");
  return (
    <div className="container-page grid gap-6 py-8 md:grid-cols-[220px_1fr]">
      <nav className="card h-fit p-3" aria-label="Minha conta">
        {NAV.map(([h, l]) => <Link key={h} href={h} className="block rounded-xl px-3 py-2 font-bold text-navy hover:bg-navy-100">{l}</Link>)}
        <form action="/auth/sair" method="post"><button className="w-full rounded-xl px-3 py-2 text-left font-bold text-red-700 hover:bg-red-50">Sair</button></form>
      </nav>
      <div>{children}</div>
    </div>
  );
}

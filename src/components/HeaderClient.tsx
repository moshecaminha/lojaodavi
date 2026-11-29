"use client";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { IconCart, IconSearch, IconMenu, IconClose, CategoryIcon } from "@/components/Icons";

type Cat = { slug: string; name: string; icon: string | null };

export function SearchBox() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  return (
    <form
      role="search"
      className="flex overflow-hidden rounded-full bg-white shadow-card"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) router.push(`/busca?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <label htmlFor="busca" className="sr-only">Buscar produtos</label>
      <input id="busca" value={q} onChange={(e) => setQ(e.target.value)} placeholder="O que você procura hoje?" className="min-w-0 flex-1 px-5 py-3 text-ink placeholder:text-ink/50 focus:outline-none" />
      <button type="submit" className="m-1 rounded-full bg-sun px-5 text-navy hover:bg-sun-600" aria-label="Buscar"><IconSearch className="h-5 w-5" /></button>
    </form>
  );
}

export function CartButton() {
  const { count, ready } = useCart();
  // O cabeçalho hidrata depois do carrinho: só mostra o número após montar, para o HTML bater com o servidor
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const shown = mounted && ready ? count : 0;
  return (
    <Link href="/carrinho" className="relative flex flex-col items-center rounded-xl px-2 py-1 text-xs font-bold hover:bg-white/10" aria-label={`Meu carrinho, ${shown} itens`}>
      <IconCart className="h-7 w-7" />
      <span className="mt-0.5 hidden sm:block">Meu carrinho</span>
      {shown > 0 && (
        <span className="absolute -right-0.5 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-sun px-1 text-[11px] font-extrabold text-navy">{shown}</span>
      )}
    </Link>
  );
}

export function CategoriesMenu({ categories }: { categories: Cat[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, []);
  return (
    <div ref={ref} className="relative mr-2">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-2 rounded-xl bg-sun px-4 py-2 text-navy hover:bg-sun-600">
        <IconMenu className="h-5 w-5" /> Todas as categorias
      </button>
      {open && (
        <div className="animate-pop absolute left-0 top-full mt-2 w-72 rounded-2xl bg-white p-2 shadow-pop">
          {categories.map((c) => (
            <Link key={c.slug} href={`/categoria/${c.slug}`} className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-navy-100">
              <CategoryIcon icon={c.icon} className="h-8 w-8" /> {c.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function MobileMenu({ categories, isLogged, isAdmin }: { categories: Cat[]; isLogged: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <div className="md:hidden">
      <button onClick={() => setOpen(true)} className="rounded-lg p-1 text-white" aria-label="Abrir menu"><IconMenu /></button>
      {open && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="animate-pop flex w-80 max-w-[85vw] flex-col overflow-y-auto bg-white p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-xl font-extrabold text-navy">Menu</span>
              <button onClick={() => setOpen(false)} aria-label="Fechar menu"><IconClose /></button>
            </div>
            <Link href={isLogged ? "/conta" : "/entrar"} className="btn-sun mb-4">{isLogged ? "Minha conta" : "Entrar ou cadastrar"}</Link>
            {isAdmin && <Link href="/admin" className="btn-navy mb-4">Painel admin</Link>}
            <p className="mb-1 text-sm font-bold text-ink/60">Categorias</p>
            {categories.map((c) => (
              <Link key={c.slug} href={`/categoria/${c.slug}`} className="flex items-center gap-3 rounded-xl px-2 py-2 font-bold text-navy hover:bg-navy-100">
                <CategoryIcon icon={c.icon} className="h-8 w-8" /> {c.name}
              </Link>
            ))}
            <hr className="my-3" />
            {[["/promocoes", "Promoções"], ["/novidades", "Novidades"], ["/datas-especiais", "Datas especiais"], ["/conta/pedidos", "Meus pedidos"], ["/conta/favoritos", "Favoritos"], ["/ajuda", "Ajuda e trocas"]].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-xl px-2 py-2 font-bold text-navy hover:bg-navy-100">{label}</Link>
            ))}
          </div>
          <button className="flex-1 bg-navy/60" onClick={() => setOpen(false)} aria-label="Fechar menu" />
        </div>
      )}
    </div>
  );
}

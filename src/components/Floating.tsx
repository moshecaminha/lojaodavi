"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IconWhats } from "@/components/Icons";

export function WhatsAppButton({ phone }: { phone: string }) {
  if (!phone) return null;
  const href = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Oi! Vim pelo site do Lojão do Davi 😊")}`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="fixed bottom-4 left-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-pop" aria-label="Fale com a gente pelo WhatsApp">
      <IconWhats />
    </a>
  );
}

export function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { setShow(!localStorage.getItem("lojao-cookies")); } catch { setShow(false); }
  }, []);
  if (!show) return null;
  const accept = () => { try { localStorage.setItem("lojao-cookies", "ok"); } catch {} setShow(false); };
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-white p-4 shadow-pop" role="region" aria-label="Aviso de cookies">
      <div className="container-page flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <p className="flex-1 text-sm">Usamos apenas cookies essenciais para o carrinho e o login funcionarem. Saiba mais na <Link href="/privacidade" className="font-bold underline">Política de Privacidade</Link>.</p>
        <button onClick={accept} className="btn-navy py-2 text-sm">Entendi</button>
      </div>
    </div>
  );
}

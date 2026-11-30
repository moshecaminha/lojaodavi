import Link from "next/link";
import { legalContext } from "@/lib/legal";

/** Quem vende e como falar com a loja (Decreto 7.962/2013, art. 2º). */
export async function LegalIdentity({ compact = false }: { compact?: boolean }) {
  const { s, seller, doc } = await legalContext();
  const wa = s.whatsapp.replace(/\D/g, "");
  const parts = [
    <b key="n">{seller}</b>,
    doc && <span key="d">{doc}</span>,
    s.address && <span key="a">{s.address}</span>,
    s.email && <a key="e" href={`mailto:${s.email}`} className="underline">{s.email}</a>,
    s.whatsapp && <a key="w" href={`https://wa.me/${wa.startsWith("55") ? wa : "55" + wa}`} className="underline">WhatsApp {s.whatsapp}</a>,
    <Link key="t" href="/trocas#solicitar" className="underline">Atendimento pelo site</Link>,
  ].filter(Boolean);
  if (compact) return <p className="leading-relaxed">{parts.map((p, i) => <span key={i}>{i > 0 && " · "}{p}</span>)}</p>;
  return (
    <div className="rounded-2xl bg-navy-100/60 p-4 text-sm">
      <p className="font-bold text-navy">Quem vende</p>
      <p className="mt-1">{parts.map((p, i) => <span key={i}>{i > 0 && " · "}{p}</span>)}</p>
    </div>
  );
}

import { supabaseServer } from "@/lib/supabase/server";
import { dateTimeBR } from "@/lib/format";

export default async function Page() {
  const sb = await supabaseServer();
  const { data: subs } = await sb.from("newsletter_subscribers").select("id, email, name, source, created_at, unsubscribed_at").order("created_at", { ascending: false });
  const active = (subs ?? []).filter((s) => !s.unsubscribed_at);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">Newsletter</h1>
        <a href="/api/admin/newsletter" className="btn-sun py-2">Baixar lista (CSV)</a>
      </div>
      <p className="text-sm text-ink/70">{active.length} inscritos ativos. Todos deram consentimento ao se inscrever (LGPD). Use a lista no Resend para enviar campanhas.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-navy-100/60 text-left text-navy"><tr><th className="p-3">E-mail</th><th>Nome</th><th>Origem</th><th>Situação</th><th className="p-3 text-right">Data</th></tr></thead>
          <tbody>{(subs ?? []).map((s) => (
            <tr key={s.id} className="border-t"><td className="p-3">{s.email}</td><td>{s.name ?? "—"}</td><td>{s.source ?? "—"}</td><td>{s.unsubscribed_at ? "Cancelou" : "Ativo"}</td><td className="p-3 text-right text-ink/60">{dateTimeBR(s.created_at)}</td></tr>
          ))}</tbody>
        </table>
        {!subs?.length && <p className="p-8 text-center text-ink/60">Ninguém se inscreveu ainda. O formulário está no rodapé e na página inicial.</p>}
      </div>
    </div>
  );
}

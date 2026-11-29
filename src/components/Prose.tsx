export function Prose({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="font-display text-4xl font-extrabold text-navy">{title}</h1>
      {updated && <p className="mt-1 text-sm text-ink/60">Atualizado em {updated}</p>}
      <div className="mt-6 space-y-4 leading-relaxed [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-navy [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </div>
  );
}

import { IconTruck, IconShield, IconCard, IconBox, IconStar } from "@/components/Icons";

const items = [
  { icon: IconTruck, title: "Entrega para todo o Brasil", sub: "com código de rastreio" },
  { icon: IconShield, title: "Compra segura", sub: "pagamento pelo Mercado Pago" },
  { icon: IconCard, title: "Parcele em até 10x", sub: "ou pague no Pix" },
  { icon: IconBox, title: "Kits prontos", sub: "embalados para presente" },
  { icon: IconStar, title: "Escolhido pelo Davi", sub: "ele testa antes de vender" },
];

export function TrustBar() {
  return (
    <section aria-label="Por que comprar aqui" className="border-y border-navy/10 bg-white">
      <div className="container-page grid grid-cols-2 gap-4 py-5 sm:grid-cols-3 lg:grid-cols-5">
        {items.map(({ icon: I, title, sub }) => (
          <div key={title} className="flex items-center gap-3 text-navy">
            <I className="h-8 w-8 shrink-0" />
            <div className="leading-tight"><p className="text-sm font-extrabold">{title}</p><p className="text-xs text-ink/60">{sub}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}

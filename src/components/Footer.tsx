import Image from "next/image";
import Link from "next/link";
import { getPublicSetting, DEFAULT_STORE, type StoreSetting } from "@/lib/catalog";
import { NewsletterForm } from "@/components/NewsletterForm";
import { LegalIdentity } from "@/components/LegalIdentity";

export async function Footer() {
  const store = await getPublicSetting<StoreSetting>("store", DEFAULT_STORE);
  return (
    <footer className="mt-16 bg-navy text-white">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Image src="/brand/logo-negativo.png" alt="Lojão do Davi" width={170} height={108} className="h-20 w-auto" />
          <p className="mt-3 max-w-sm text-white/80">{store.tagline} Uma loja de verdade, criada pelo Davi aos 9 anos, com a ajuda da família.</p>
          <div className="mt-6 max-w-md">
            <p className="font-display text-xl font-extrabold">Ganhe 10% na primeira compra</p>
            <p className="mb-3 text-sm text-white/75">Cadastre-se para receber o cupom e as novidades do Lojão.</p>
            <NewsletterForm dark source="rodape" />
          </div>
        </div>
        <nav aria-label="Loja" className="space-y-2">
          <p className="font-display text-lg font-extrabold text-sun">Loja</p>
          {[["/categoria/kits-presentes", "Kits presentes"], ["/promocoes", "Promoções"], ["/novidades", "Novidades"], ["/datas-especiais", "Datas especiais"], ["/sobre", "A história do Davi"]].map(([h, l]) => (
            <Link key={h} href={h} className="block text-white/85 hover:text-sun">{l}</Link>
          ))}
        </nav>
        <nav aria-label="Ajuda" className="space-y-2">
          <p className="font-display text-lg font-extrabold text-sun">Ajuda</p>
          {[["/conta/pedidos", "Meus pedidos"], ["/rastreio", "Rastrear pedido"], ["/ajuda", "Central de ajuda"], ["/trocas", "Trocas e devoluções"], ["/entrega", "Entrega e frete"], ["/termos", "Termos de uso e venda"], ["/privacidade", "Privacidade (LGPD)"]].map(([h, l]) => (
            <Link key={h} href={h} className="block text-white/85 hover:text-sun">{l}</Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-1 py-4 text-xs text-white/60 sm:flex-row sm:justify-between">
          <div>© {new Date().getFullYear()} {store.name} · <LegalIdentity compact /></div>
          <p className="sm:max-w-xs sm:text-right">Brinquedos com selo do INMETRO quando exigido. Fotos marcadas como ilustrativas podem variar. Pagamento seguro pelo Mercado Pago.</p>
        </div>
      </div>
    </footer>
  );
}

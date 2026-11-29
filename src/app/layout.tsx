import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartToast } from "@/components/CartToast";
import { CookieBanner, WhatsAppButton } from "@/components/Floating";
import { env, isMpTestMode } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "Lojão do Davi — brinquedos, games, esporte e squish", template: "%s | Lojão do Davi" },
  description: "Brinquedos, games, futebol, tênis, squish e kits prontos para presentear. Escolhidos e testados pelo Davi. Entrega para todo o Brasil.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Lojão do Davi", images: ["/brand/cartaz.png"] },
  icons: { icon: "/favicon.png", apple: "/favicon.png" },
};

export const viewport: Viewport = { themeColor: "#0E2354", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-[#F6F8FC]">
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:rounded-lg focus:bg-sun focus:px-3 focus:py-2 focus:font-bold">Pular para o conteúdo</a>
        <CartProvider>
          {isMpTestMode() && (
            <div className="bg-purple-700 py-1 text-center text-xs font-bold text-white">Loja em modo de teste — pagamentos de teste, nada é cobrado de verdade.</div>
          )}
          <Suspense fallback={<div className="h-[136px] bg-navy" />}>
            <Header />
          </Suspense>
          <main id="conteudo">{children}</main>
          <Footer />
          <CartToast />
          <WhatsAppButton phone={env.whatsapp} />
          <CookieBanner />
        </CartProvider>
      </body>
    </html>
  );
}

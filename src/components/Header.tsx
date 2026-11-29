import Image from "next/image";
import Link from "next/link";
import { getCategories, getPublicSetting, DEFAULT_ANNOUNCEMENT, type AnnouncementSetting } from "@/lib/catalog";
import { getProfile } from "@/lib/auth";
import { IconHeart, IconUser, IconHome, IconGift, IconTag, IconStar, IconCalendar } from "@/components/Icons";
import { CartButton, SearchBox, MobileMenu, CategoriesMenu } from "@/components/HeaderClient";

export async function Header() {
  const [categories, profile, announcement] = await Promise.all([
    getCategories(),
    getProfile(),
    getPublicSetting<AnnouncementSetting>("announcement", DEFAULT_ANNOUNCEMENT),
  ]);
  const cats = categories.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon }));
  const firstName = profile?.full_name?.split(" ")[0];

  return (
    <header className="relative z-30">
      {announcement.enabled && announcement.text && (
        <div className="bg-sun py-1.5 text-center text-sm font-bold text-navy">{announcement.text}</div>
      )}
      <div className="bg-navy">
        <div className="container-page flex items-center gap-3 py-3 md:gap-6 md:py-4">
          <MobileMenu categories={cats} isLogged={!!profile} isAdmin={profile?.role === "admin"} />
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Lojão do Davi — página inicial">
            <Image src="/brand/davi.png" alt="" width={56} height={56} className="hidden h-14 w-14 rounded-full border-[3px] border-sun object-cover sm:block" priority />
            <Image src="/brand/logo-negativo.png" alt="Lojão do Davi" width={150} height={96} className="h-12 w-auto md:h-16" priority />
          </Link>
          <div className="hidden flex-1 md:block"><SearchBox /></div>
          <nav className="ml-auto flex items-center gap-1 text-white md:gap-3" aria-label="Conta">
            <Link href={profile ? "/conta" : "/entrar"} className="hidden flex-col items-center rounded-xl px-2 py-1 text-xs font-bold hover:bg-white/10 sm:flex">
              <IconUser />
              <span className="mt-0.5 leading-tight">{profile ? `Olá, ${firstName || "você"}` : "Entrar ou cadastrar"}</span>
            </Link>
            <Link href="/conta/favoritos" className="hidden flex-col items-center rounded-xl px-2 py-1 text-xs font-bold hover:bg-white/10 sm:flex">
              <IconHeart />
              <span className="mt-0.5">Favoritos</span>
            </Link>
            {profile?.role === "admin" && (
              <Link href="/admin" className="hidden rounded-full bg-sun px-3 py-1.5 text-xs font-bold text-navy lg:block">Painel admin</Link>
            )}
            <CartButton />
          </nav>
        </div>
        <div className="container-page pb-3 md:hidden"><SearchBox /></div>
      </div>
      <div className="hidden border-b border-navy/10 bg-white md:block">
        <nav className="container-page flex items-center gap-1 py-2 text-[15px] font-bold text-navy" aria-label="Principal">
          <CategoriesMenu categories={cats} />
          <Link href="/" className="flex items-center gap-1.5 rounded-full px-3 py-2 hover:bg-navy-100"><IconHome />Início</Link>
          <Link href="/categoria/kits-presentes" className="flex items-center gap-1.5 rounded-full px-3 py-2 hover:bg-navy-100"><IconGift />Kits presentes</Link>
          <Link href="/promocoes" className="flex items-center gap-1.5 rounded-full px-3 py-2 hover:bg-navy-100"><IconTag />Promoções</Link>
          <Link href="/novidades" className="flex items-center gap-1.5 rounded-full px-3 py-2 hover:bg-navy-100"><IconStar />Novidades</Link>
          <Link href="/datas-especiais" className="flex items-center gap-1.5 rounded-full px-3 py-2 hover:bg-navy-100"><IconCalendar />Datas especiais</Link>
        </nav>
      </div>
    </header>
  );
}

import Image from "next/image";
import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-20 text-center">
      <Image src="/brand/davi.png" alt="" width={140} height={140} className="rounded-full border-4 border-sun" />
      <h1 className="mt-6 font-display text-4xl font-extrabold text-navy">Essa página não existe</h1>
      <p className="mt-2 text-ink/70">O link pode estar errado ou o produto saiu da loja.</p>
      <div className="mt-6 flex gap-3"><Link href="/" className="btn-sun">Ir para o início</Link><Link href="/busca" className="btn-ghost">Ver todos os produtos</Link></div>
    </div>
  );
}

import Link from "next/link";
export const metadata = { title: "Inscrição cancelada" };
export default function Page() {
  return (
    <div className="container-page max-w-lg py-20 text-center">
      <h1 className="font-display text-3xl font-extrabold text-navy">Inscrição cancelada</h1>
      <p className="mt-2 text-ink/70">Você não vai mais receber nossos e-mails de novidades. Os e-mails dos seus pedidos continuam chegando normalmente.</p>
      <Link href="/" className="btn-sun mt-6">Voltar à loja</Link>
    </div>
  );
}

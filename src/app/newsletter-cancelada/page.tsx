import Link from "next/link";
export const metadata = { title: "Inscrição cancelada" };
export default async function Page({ searchParams }: { searchParams: Promise<{ lembretes?: string }> }) {
  const lembretes = (await searchParams).lembretes === "1";
  return (
    <div className="container-page max-w-lg py-20 text-center">
      <h1 className="font-display text-3xl font-extrabold text-navy">{lembretes ? "Lembretes desligados" : "Inscrição cancelada"}</h1>
      <p className="mt-2 text-ink/70">
        {lembretes
          ? "Você não vai mais receber lembretes de carrinho ou de pagamento. Os e-mails dos seus pedidos continuam chegando normalmente."
          : "Você não vai mais receber nossos e-mails de novidades. Os e-mails dos seus pedidos continuam chegando normalmente."}
      </p>
      <Link href="/" className="btn-sun mt-6">Voltar à loja</Link>
    </div>
  );
}

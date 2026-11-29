import Image from "next/image";
import Link from "next/link";
import { getPublicSetting, DEFAULT_GOAL, type GoalSetting } from "@/lib/catalog";
import { GoalBar } from "@/components/GoalBar";

export const metadata = { title: "A história do Davi" };

export default async function Page() {
  const goal = await getPublicSetting<GoalSetting>("goal", DEFAULT_GOAL);
  return (
    <div className="container-page max-w-4xl py-10">
      <div className="grid items-center gap-8 md:grid-cols-[260px_1fr]">
        <Image src="/brand/davi.png" alt="Davi" width={260} height={260} className="mx-auto rounded-full border-[6px] border-sun" />
        <div>
          <h1 className="font-display text-4xl font-extrabold text-navy">Oi, eu sou o Davi!</h1>
          <p className="mt-3 text-lg leading-relaxed">Tenho 9 anos (faço 10 em janeiro!), adoro futebol, tênis, video game, luta livre e sou viciado em squish. Abri o Lojão para vender as coisas que eu mesmo gosto, com preço justo, e juntar dinheiro para o meu PS5.</p>
          <p className="mt-3 leading-relaxed">Eu escolho e testo os produtos, ajudo a embalar e gravo os vídeos. Minha família cuida dos pagamentos, das entregas e do atendimento. Todo brinquedo da loja tem selo do INMETRO.</p>
        </div>
      </div>
      <div className="mt-10"><GoalBar goal={goal} /></div>
      <div className="mt-8 text-center"><Link href="/#destaques" className="btn-sun">Ver o que eu escolhi</Link></div>
    </div>
  );
}

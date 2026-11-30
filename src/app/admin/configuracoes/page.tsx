import { getPublicSetting, DEFAULT_GOAL, DEFAULT_STORE, DEFAULT_ANNOUNCEMENT, type GoalSetting, type StoreSetting, type AnnouncementSetting } from "@/lib/catalog";
import { DEFAULT_SHIPPING, type ShippingSettings } from "@/lib/shipping";
import { saveSetting } from "../actions";
import { isMpTestMode, serverEnv, env } from "@/lib/env";

function Field({ name, label, def, hint, ...rest }: { name: string; label: string; def: unknown; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} defaultValue={String(def ?? "")} className="input" {...rest} />
      {hint && <p className="mt-1 text-xs text-ink/60">{hint}</p>}
    </div>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const [store, goal, ann, ship] = await Promise.all([
    getPublicSetting<StoreSetting>("store", DEFAULT_STORE),
    getPublicSetting<GoalSetting>("goal", DEFAULT_GOAL),
    getPublicSetting<AnnouncementSetting>("announcement", DEFAULT_ANNOUNCEMENT),
    getPublicSetting<ShippingSettings>("shipping", DEFAULT_SHIPPING),
  ]);
  const s = serverEnv();
  const integrations = [
    ["Banco de dados (Supabase)", !!s.serviceRoleKey, "SUPABASE_SERVICE_ROLE_KEY"],
    ["Pagamentos (Mercado Pago)", !!s.mpAccessToken, "MERCADOPAGO_ACCESS_TOKEN"],
    ["Assinatura do webhook", !!s.mpWebhookSecret, "MERCADOPAGO_WEBHOOK_SECRET"],
    ["E-mails (Resend)", !!s.resendKey, "RESEND_API_KEY"],
    ["Botão de WhatsApp", !!env.whatsapp, "NEXT_PUBLIC_WHATSAPP"],
  ] as const;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-extrabold text-navy">Configurações</h1>
      {ok && <p className="rounded-xl bg-green-50 p-3 font-bold text-green-800" role="status">Configuração salva. A loja já foi atualizada.</p>}

      <section className="card p-5">
        <h2 className="font-display text-xl font-extrabold text-navy">Integrações</h2>
        <p className="mb-3 text-sm text-ink/70">As chaves ficam na Vercel (Settings → Environment Variables). Depois de mudar uma chave, faça um novo deploy.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {integrations.map(([l, on, key]) => (
            <li key={key} className="flex items-center justify-between rounded-xl border-2 border-navy/10 p-3 text-sm"><span><b>{l}</b><br /><code className="text-xs text-ink/60">{key}</code></span><span className={`chip ${on ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{on ? "Ligado" : "Falta configurar"}</span></li>
          ))}
        </ul>
        {s.mpAccessToken && <p className="mt-3 text-sm font-bold">{isMpTestMode() ? "Mercado Pago em modo de TESTE: nenhum pagamento é cobrado." : "Mercado Pago em PRODUÇÃO: pagamentos reais."}</p>}
        <p className="mt-2 text-xs text-ink/60">Endereço do webhook para cadastrar no Mercado Pago: <code>{env.siteUrl}/api/webhooks/mercadopago</code></p>
      </section>

      <form action={saveSetting} className="card grid gap-4 p-5 sm:grid-cols-2">
        <input type="hidden" name="key" value="goal" />
        <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-2">Meta do Davi</h2>
        <label className="flex items-center gap-2 font-bold sm:col-span-2"><input type="checkbox" name="enabled__bool" defaultChecked={goal.enabled} /> Mostrar a meta na loja</label>
        <Field name="title" label="Título" def={goal.title} />
        <Field name="message" label="Mensagem" def={goal.message} />
        <Field name="target" label="Valor da meta (R$)" def={goal.target} inputMode="decimal" />
        <Field name="current" label="Quanto já juntou (R$)" def={goal.current} inputMode="decimal" hint="Use o “lucro estimado” do Painel como referência." />
        <div className="sm:col-span-2"><button className="btn-sun">Salvar meta</button></div>
      </form>

      <form action={saveSetting} className="card grid gap-4 p-5 sm:grid-cols-2">
        <input type="hidden" name="key" value="announcement" />
        <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-2">Faixa de aviso (topo do site)</h2>
        <label className="flex items-center gap-2 font-bold sm:col-span-2"><input type="checkbox" name="enabled__bool" defaultChecked={ann.enabled} /> Mostrar faixa</label>
        <div className="sm:col-span-2"><Field name="text" label="Texto" def={ann.text} maxLength={120} /></div>
        <div className="sm:col-span-2"><button className="btn-sun">Salvar faixa</button></div>
      </form>

      <form action={saveSetting} className="card grid gap-4 p-5 sm:grid-cols-3">
        <input type="hidden" name="key" value="shipping" />
        <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-3">Frete</h2>
        <Field name="free_above" label="Frete grátis (entrega local e PAC) a partir de R$" def={ship.free_above} inputMode="decimal" />
        <Field name="handling_days" label="Dias para separar e postar" def={ship.handling_days} type="number" min={0} />
        <Field name="origin_state" label="Estado de onde sai (UF)" def={ship.origin_state} maxLength={2} />
        <Field name="origin_cep" label="CEP de onde sai" def={ship.origin_cep ?? ""} inputMode="numeric" maxLength={9} />
        <div className="sm:col-span-3">
          <p className="label">Entrega local por raio (distância em linha reta a partir do CEP de origem)</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => {
              const t = (ship.local_tiers ?? [])[i];
              return (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span>até</span><input name={`km_${i + 1}`} defaultValue={t?.[0] ?? ""} inputMode="decimal" className="input w-20 py-1.5" aria-label={`Faixa ${i + 1}: km`} />
                  <span>km por R$</span><input name={`price_${i + 1}`} defaultValue={t ? t[1].toFixed(2).replace(".", ",") : ""} inputMode="decimal" className="input w-24 py-1.5" aria-label={`Faixa ${i + 1}: preço`} />
                </div>
              );
            })}
          </div>
        </div>
        <p className="text-xs text-ink/60 sm:col-span-3">Fora do raio, o frete é dos Correios (PAC e SEDEX). Com o Melhor Envio conectado (MELHORENVIO_TOKEN na Vercel) o valor é o real; sem ele, usamos uma tabela de referência.</p>
        <div className="sm:col-span-3"><button className="btn-sun">Salvar frete</button></div>
      </form>

      <form action={saveSetting} className="card grid gap-4 p-5 sm:grid-cols-2">
        <input type="hidden" name="key" value="store" />
        <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-2">Dados da loja</h2>
        <Field name="name" label="Nome da loja" def={store.name} />
        <Field name="tagline" label="Frase da loja" def={store.tagline} />
        <Field name="legal_name" label="Razão social ou nome completo do vendedor" def={store.legal_name ?? ""} hint="Obrigatório por lei no site (Decreto 7.962/2013). Aparece no rodapé e nas políticas." />
        <Field name="responsible" label="Responsável legal (adulto)" def={store.responsible} />
        <Field name="cnpj" label="CNPJ (ou CPF enquanto não abrir o MEI)" def={store.cnpj} />
        <Field name="address" label="Endereço completo (rua, número, bairro, cidade/UF, CEP)" def={store.address ?? ""} />
        <Field name="email" label="E-mail de atendimento" def={store.email} type="email" />
        <Field name="whatsapp" label="WhatsApp de atendimento (texto exibido)" def={store.whatsapp} />
        <Field name="instagram" label="Instagram" def={store.instagram} placeholder="@lojaododavi" />
        <div className="sm:col-span-2"><button className="btn-sun">Salvar dados</button></div>
      </form>
    </div>
  );
}

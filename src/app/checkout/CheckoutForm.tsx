"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useRef } from "react";
import { useCart } from "@/lib/cart";
import { brl, formatCep, isValidCpf, onlyDigits } from "@/lib/format";
import { weightOf } from "@/lib/pricing";
import type { ShippingOption } from "@/lib/shipping";
import type { Address } from "@/lib/types";
import { COUPON_KEY, CEP_KEY, couponDiscount, type CouponInfo } from "@/app/carrinho/CartView";

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
const maskCpf = (v: string) => onlyDigits(v).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
const maskPhone = (v: string) => { const d = onlyDigits(v).slice(0, 11); return d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3") : d.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3").replace(/[-(\s)]+$/, ""); };

export function CheckoutForm({ logged, initial, address }: { logged: boolean; initial: { name: string; email: string; phone: string; cpf: string }; address: Address | null }) {
  const { lines, subtotal, ready, clear } = useCart();
  const [c, setC] = useState({ ...initial, phone: maskPhone(initial.phone), cpf: maskCpf(initial.cpf) });
  const [a, setA] = useState<Address>(address ?? { recipient: initial.name, cep: "", street: "", number: "", complement: "", district: "", city: "", state: "" });
  const [options, setOptions] = useState<ShippingOption[] | null>(null);
  const [shippingId, setShippingId] = useState<"local" | "pac" | "sedex">("pac");
  const [coupon, setCoupon] = useState<CouponInfo | null>(null);
  const [gift, setGift] = useState("");
  const [terms, setTerms] = useState(false);
  const [save, setSave] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [cepMsg, setCepMsg] = useState("");

  useEffect(() => {
    try {
      const cp = localStorage.getItem(COUPON_KEY); if (cp) setCoupon(JSON.parse(cp));
      const z = localStorage.getItem(CEP_KEY); if (z && !address) setA((x) => ({ ...x, cep: z }));
    } catch {}
  }, [address]);

  const weight = weightOf(lines);
  const cepDigits = onlyDigits(a.cep);
  useEffect(() => {
    if (cepDigits.length !== 8) { setOptions(null); return; }
    fetch(`/api/frete?cep=${cepDigits}&peso=${weight}&subtotal=${subtotal}`).then(async (r) => (r.ok ? setOptions((await r.json()).options) : setOptions(null)));
  }, [cepDigits, weight, subtotal]);

  // Preenche o endereço pelo CEP (ViaCEP)
  useEffect(() => {
    if (cepDigits.length !== 8) return;
    let cancel = false;
    fetch(`https://viacep.com.br/ws/${cepDigits}/json/`).then((r) => r.json()).then((d) => {
      if (cancel) return;
      if (d.erro) { setCepMsg("CEP não encontrado. Preencha o endereço manualmente."); return; }
      setCepMsg("");
      setA((x) => ({ ...x, street: x.street || d.logradouro || "", district: x.district || d.bairro || "", city: d.localidade || x.city, state: d.uf || x.state }));
    }).catch(() => setCepMsg(""));
    return () => { cancel = true; };
  }, [cepDigits]);

  const option = options?.find((o) => o.id === shippingId) ?? options?.[0];
  const discount = couponDiscount(coupon, subtotal);
  const shipping = coupon?.type === "free_shipping" ? 0 : option?.price ?? 0;
  const total = Math.max(0, subtotal - discount) + shipping;
  const cpfOk = useMemo(() => isValidCpf(c.cpf), [c.cpf]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!cpfOk) { setErr("CPF inválido. Confira os números."); return; }
    if (!option) { setErr("Informe um CEP válido para calcular o frete."); return; }
    setBusy(true);
    const r = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        customer: c,
        address: { ...a, recipient: a.recipient || c.name },
        shippingId: option.id,
        couponCode: coupon?.code ?? null,
        giftMessage: gift || null,
        acceptTerms: terms,
        saveAddress: logged && save,
      }),
    });
    const d = await r.json().catch(() => ({ message: "Erro de conexão." }));
    if (!r.ok) { setErr(d.message); setBusy(false); return; }
    clear();
    try { localStorage.removeItem(COUPON_KEY); } catch {}
    window.location.href = d.redirect;
  }

  if (!ready) return <div className="container-page py-16" />;
  // guarda o carrinho para o lembrete de carrinho abandonado (só depois que a pessoa digita o e-mail)
  function saveCartForReminder() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email) || !lines.length) return;
    fetch("/api/carrinho/salvar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: c.email, name: c.name, items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })) }),
      keepalive: true,
    }).catch(() => {});
  }
  // cliente logado já chega com o e-mail preenchido
  const savedOnce = useRef(false);
  useEffect(() => {
    if (!ready || savedOnce.current || !initial.email) return;
    savedOnce.current = true;
    saveCartForReminder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (!lines.length) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="font-display text-3xl font-extrabold text-navy">Seu carrinho está vazio</h1>
        <Link href="/" className="btn-sun mt-6">Voltar à loja</Link>
      </div>
    );
  }

  const set = <K extends keyof typeof c>(k: K) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: k === "cpf" ? maskCpf(e.target.value) : k === "phone" ? maskPhone(e.target.value) : e.target.value });
  const setAd = <K extends keyof Address>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setA({ ...a, [k]: k === "cep" ? formatCep(e.target.value) : e.target.value });

  return (
    <form onSubmit={submit} className="container-page py-8">
      <h1 className="font-display text-4xl font-extrabold text-navy">Finalizar compra</h1>
      {!logged && <p className="mt-1 text-sm">Já tem cadastro? <Link href="/entrar?next=/checkout" className="font-bold text-navy-600 underline">Entre para preencher mais rápido</Link>. Também dá para comprar sem cadastro.</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <fieldset className="card grid gap-4 p-5 sm:grid-cols-2">
            <legend className="sr-only">Seus dados</legend>
            <h2 className="font-display text-2xl font-extrabold text-navy sm:col-span-2">1. Seus dados</h2>
            <div className="sm:col-span-2"><label className="label" htmlFor="name">Nome completo</label><input id="name" required autoComplete="name" className="input" value={c.name} onChange={set("name")} /></div>
            <div><label className="label" htmlFor="email">E-mail</label><input id="email" type="email" required autoComplete="email" className="input" value={c.email} onChange={set("email")} onBlur={saveCartForReminder} /><p className="mt-1 text-xs text-ink/60">Se você não terminar a compra, mandamos um lembrete do carrinho para este e-mail.</p></div>
            <div><label className="label" htmlFor="phone">Celular (WhatsApp)</label><input id="phone" required autoComplete="tel" inputMode="tel" className="input" value={c.phone} onChange={set("phone")} placeholder="(81) 99999-9999" /></div>
            <div><label className="label" htmlFor="cpf">CPF (para a nota fiscal)</label><input id="cpf" required inputMode="numeric" className="input" value={c.cpf} onChange={set("cpf")} aria-invalid={c.cpf.length === 14 && !cpfOk} />{c.cpf.length === 14 && !cpfOk && <p className="mt-1 text-sm font-bold text-red-600">CPF inválido</p>}</div>
          </fieldset>

          <fieldset className="card grid gap-4 p-5 sm:grid-cols-6">
            <legend className="sr-only">Endereço de entrega</legend>
            <h2 className="font-display text-2xl font-extrabold text-navy sm:col-span-6">2. Entrega</h2>
            <div className="sm:col-span-2"><label className="label" htmlFor="cep">CEP</label><input id="cep" required inputMode="numeric" autoComplete="postal-code" className="input" value={a.cep} onChange={setAd("cep")} maxLength={9} />{cepMsg && <p className="mt-1 text-xs text-ink/70">{cepMsg}</p>}</div>
            <div className="sm:col-span-4"><label className="label" htmlFor="street">Rua</label><input id="street" required autoComplete="address-line1" className="input" value={a.street} onChange={setAd("street")} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="number">Número</label><input id="number" required className="input" value={a.number} onChange={setAd("number")} /></div>
            <div className="sm:col-span-4"><label className="label" htmlFor="complement">Complemento (opcional)</label><input id="complement" className="input" value={a.complement ?? ""} onChange={setAd("complement")} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="district">Bairro</label><input id="district" required className="input" value={a.district} onChange={setAd("district")} /></div>
            <div className="sm:col-span-3"><label className="label" htmlFor="city">Cidade</label><input id="city" required autoComplete="address-level2" className="input" value={a.city} onChange={setAd("city")} /></div>
            <div className="sm:col-span-1"><label className="label" htmlFor="state">UF</label><select id="state" required className="input" value={a.state} onChange={setAd("state")}><option value="">--</option>{UFS.map((u) => <option key={u}>{u}</option>)}</select></div>
            <div className="sm:col-span-6"><label className="label" htmlFor="recipient">Quem vai receber</label><input id="recipient" className="input" value={a.recipient} onChange={setAd("recipient")} placeholder={c.name} /></div>
            {options && (
              <div className="space-y-2 sm:col-span-6" role="radiogroup" aria-label="Forma de entrega">
                {options.map((o) => (
                  <label key={o.id} className={`flex cursor-pointer items-center justify-between rounded-xl border-2 p-3 ${option?.id === o.id ? "border-navy bg-navy-100/50" : "border-navy/15"}`}>
                    <span className="flex items-center gap-3"><input type="radio" name="ship" checked={option?.id === o.id} onChange={() => setShippingId(o.id)} /> <span><b>{o.name}</b><br /><span className="text-sm text-ink/70">até {o.days} dias úteis{o.note ? ` · ${o.note}` : ""}</span></span></span>
                    <b>{o.price ? brl(o.price) : "Grátis"}</b>
                  </label>
                ))}
              </div>
            )}
            {logged && !address && <label className="flex items-center gap-2 text-sm sm:col-span-6"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} /> Salvar este endereço na minha conta</label>}
          </fieldset>

          <fieldset className="card space-y-3 p-5">
            <legend className="sr-only">Presente</legend>
            <h2 className="font-display text-2xl font-extrabold text-navy">3. Presente ou personalização</h2>
            <label className="label" htmlFor="gift">Mensagem no cartão ou nome para personalizar (opcional)</label>
            <textarea id="gift" maxLength={300} rows={3} className="input" value={gift} onChange={(e) => setGift(e.target.value)} placeholder="Ex.: Feliz aniversário, Pedro! — ou, para a caneca personalizada: Nome: PEDRO" />
          </fieldset>
        </div>

        <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-4">
          <h2 className="font-display text-2xl font-extrabold text-navy">Resumo</h2>
          <ul className="max-h-64 space-y-2 overflow-auto">
            {lines.map((l) => (
              <li key={l.productId} className="flex items-center gap-3 text-sm">
                <Image src={l.image} alt="" width={44} height={44} className="rounded-lg bg-navy-100/50" />
                <span className="flex-1">{l.quantity}× {l.name}</span>
                <b>{brl(l.price * l.quantity)}</b>
              </li>
            ))}
          </ul>
          <dl className="space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{brl(subtotal)}</dd></div>
            {coupon && <div className="flex justify-between text-green-700"><dt>Cupom {coupon.code}</dt><dd>{discount ? `− ${brl(discount)}` : coupon.label}</dd></div>}
            <div className="flex justify-between"><dt>Frete</dt><dd>{option ? (shipping ? brl(shipping) : "Grátis") : "Informe o CEP"}</dd></div>
            <div className="flex justify-between pt-2 font-display text-2xl font-extrabold text-navy"><dt>Total</dt><dd>{brl(total)}</dd></div>
          </dl>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" required checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1" />
            <span>Li e aceito os <Link href="/termos" target="_blank" className="underline">termos de uso e venda</Link>, a <Link href="/trocas" target="_blank" className="underline">política de trocas</Link>, a <Link href="/entrega" target="_blank" className="underline">política de entrega</Link> e a <Link href="/privacidade" target="_blank" className="underline">política de privacidade</Link>. <span className="block text-xs text-ink/60">Resumo: você pode desistir em até 7 dias após receber, com reembolso integral; defeitos têm garantia de 90 dias; entrega local depende da disponibilidade imediata do produto; o pedido é confirmado após a aprovação do pagamento.</span></span>
          </label>
          {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700" role="alert">{err}</p>}
          <button disabled={busy} className="btn-sun w-full py-3 text-lg">{busy ? "Abrindo pagamento..." : "Ir para o pagamento"}</button>
          <p className="text-center text-xs text-ink/60">Você paga com Pix, cartão em até 10x ou boleto na página segura do Mercado Pago.</p>
        </aside>
      </div>
    </form>
  );
}

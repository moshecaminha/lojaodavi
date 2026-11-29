"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveProduct, type ProductFormData } from "../../actions";
import { supabaseBrowser } from "@/lib/supabase/client";
import { brl } from "@/lib/format";

function F({ name, label, type = "text", def, span = 1, ...rest }: { name: string; label: string; type?: string; def?: unknown; span?: number } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={span === 2 ? "sm:col-span-2" : ""}><label className="label" htmlFor={name}>{label}</label><input id={name} name={name} type={type} defaultValue={def === null || def === undefined ? "" : String(def)} className="input" {...rest} /></div>
  );
}

type Cat = { id: string; name: string };
type P = Record<string, unknown> | null;

export function ProductEditor({ categories, product }: { categories: Cat[]; product: P }) {
  const router = useRouter();
  const p = (product ?? {}) as Record<string, unknown>;
  const [images, setImages] = useState<string[]>((p.images as string[]) ?? []);
  const [busy, setBusy] = useState(false);
  const [upl, setUpl] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [price, setPrice] = useState(String(p.price ?? ""));
  const [cost, setCost] = useState(String(p.cost ?? ""));
  const margin = Number(price) ? Math.round(((Number(price) - Number(cost || 0)) / Number(price)) * 100) : 0;

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUpl(true); setMsg(null);
    const sb = supabaseBrowser();
    const added: string[] = [];
    for (const f of Array.from(files).slice(0, 8 - images.length)) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 5 * 1024 * 1024) { setMsg({ ok: false, t: `"${f.name}": use JPG, PNG ou WEBP de até 5 MB.` }); continue; }
      const path = `${(p.sku as string) || "novo"}/${Date.now()}-${f.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-")}`;
      const { error } = await sb.storage.from("products").upload(path, f, { upsert: false, contentType: f.type });
      if (error) { setMsg({ ok: false, t: `Falha ao enviar "${f.name}".` }); continue; }
      added.push(sb.storage.from("products").getPublicUrl(path).data.publicUrl);
    }
    // Foto real entra na frente da ilustração provisória
    setImages((cur) => [...added, ...cur.filter((i) => !(added.length && i.startsWith("/produtos/")))]);
    setUpl(false);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const data: ProductFormData = {
      id: (p.id as string) || undefined,
      name: s("name"), slug: s("slug") || undefined, sku: s("sku"), description: s("description"),
      category_id: s("category_id") || null,
      price: Number(s("price").replace(",", ".")),
      compare_at_price: s("compare_at_price") ? Number(s("compare_at_price").replace(",", ".")) : null,
      stock: Number(s("stock")), weight_g: Number(s("weight_g")), age_range: s("age_range") || null,
      tags: s("tags").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      legal_note: s("legal_note") || null, images,
      status: s("status") as "draft" | "active" | "archived",
      featured: f.get("featured") === "on", needs_review: f.get("needs_review") === "on",
      ncm: s("ncm") || null, origin: Number(s("origin") || 2), gtin: s("gtin") || null,
      promo_price: s("promo_price") ? Number(s("promo_price").replace(",", ".")) : null,
      promo_ends_at: s("promo_ends_at") || null,
      cost: s("cost") ? Number(s("cost").replace(",", ".")) : null,
      supplier: s("supplier") || null, priority: s("priority") || null, notes: s("notes") || null,
    };
    setBusy(true);
    const r = await saveProduct(data);
    setBusy(false);
    setMsg({ ok: r.ok, t: r.message });
    if (r.ok && !p.id && r.id) router.replace(`/admin/produtos/${r.id}`);
    else router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Link href="/admin/produtos" className="text-sm font-bold text-navy-600 hover:underline">← Produtos</Link><h1 className="font-display text-3xl font-extrabold text-navy">{p.id ? (p.name as string) : "Novo produto"}</h1></div>
        <div className="flex gap-2">{!!p.slug && <Link href={`/produto/${p.slug}`} target="_blank" className="btn-ghost py-2">Ver na loja</Link>}<button disabled={busy || upl} className="btn-sun py-2">{busy ? "Salvando..." : "Salvar"}</button></div>
      </div>
      {msg && <p className={`rounded-xl p-3 font-bold ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`} role="status">{msg.t}</p>}

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="card grid gap-4 p-5 sm:grid-cols-2">
            <h2 className="font-display text-xl font-extrabold text-navy sm:col-span-2">Informações</h2>
            <F name="name" label="Nome do produto" def={p.name} span={2} required />
            <F name="sku" label="Código (SKU)" def={p.sku} required />
            <F name="slug" label="Endereço na loja (opcional)" def={p.slug} placeholder="gerado a partir do nome" />
            <div className="sm:col-span-2"><label className="label" htmlFor="description">Descrição</label><textarea id="description" name="description" rows={5} defaultValue={(p.description as string) ?? ""} className="input" /></div>
            <div><label className="label" htmlFor="category_id">Categoria</label><select id="category_id" name="category_id" defaultValue={(p.category_id as string) ?? ""} className="input"><option value="">Sem categoria</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <F name="age_range" label="Idade recomendada" def={p.age_range} placeholder="Ex.: 6+" />
            <F name="tags" label="Etiquetas (separadas por vírgula)" def={((p.tags as string[]) ?? []).join(", ")} span={2} placeholder="futebol, kit, gamer" />
            <F name="legal_note" label="Aviso de segurança/certificação" def={p.legal_note} span={2} />
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-display text-xl font-extrabold text-navy">Fotos</h2>
            <p className="mb-3 text-sm text-ink/70">A primeira foto é a capa. Use fotos próprias ou do fornecedor com autorização. JPG, PNG ou WEBP até 5 MB.</p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {images.map((src, i) => (
                <div key={src} className="relative">
                  <Image src={src} alt="" width={140} height={140} className="aspect-square w-full rounded-xl bg-navy-100/50 object-contain" />
                  <div className="mt-1 flex justify-between text-xs font-bold">
                    <button type="button" disabled={i === 0} onClick={() => setImages((c) => [c[i], ...c.filter((_, j) => j !== i)])} className="text-navy-600 disabled:opacity-30">Capa</button>
                    <button type="button" onClick={() => setImages((c) => c.filter((_, j) => j !== i))} className="text-red-700">Remover</button>
                  </div>
                  {src.startsWith("/produtos/") && <span className="chip absolute left-1 top-1 bg-navy text-[10px] text-white">ilustração</span>}
                </div>
              ))}
              {images.length < 8 && (
                <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-navy/25 text-center text-sm font-bold text-navy hover:bg-navy-100/40">
                  {upl ? "Enviando..." : "+ Adicionar fotos"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
                </label>
              )}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="card grid gap-4 p-5">
            <h2 className="font-display text-xl font-extrabold text-navy">Preço e estoque</h2>
            <div><label className="label" htmlFor="price">Preço de venda (R$)</label><input id="price" name="price" inputMode="decimal" required value={price} onChange={(e) => setPrice(e.target.value)} className="input" /></div>
            <F name="compare_at_price" label="Preço “de” (varejo, R$)" def={p.compare_at_price} inputMode="decimal" />
            <div><label className="label" htmlFor="cost">Custo (só você vê, R$)</label><input id="cost" name="cost" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} className="input" /></div>
            {!!Number(price) && <p className={`text-sm font-bold ${margin < 30 ? "text-red-700" : "text-green-700"}`}>Margem: {margin}% · lucro de {brl(Number(price) - Number(cost || 0))} por unidade</p>}
            <F name="stock" label="Estoque" type="number" min={0} def={p.stock ?? 0} required />
            <F name="weight_g" label="Peso com embalagem (gramas)" type="number" min={1} def={p.weight_g ?? 500} required />
          </section>
          <section className="card grid gap-4 p-5">
            <h2 className="font-display text-xl font-extrabold text-navy">Publicação</h2>
            <div><label className="label" htmlFor="status">Situação</label><select id="status" name="status" defaultValue={(p.status as string) ?? "draft"} className="input"><option value="active">Na loja</option><option value="draft">Rascunho (escondido)</option><option value="archived">Arquivado</option></select></div>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" name="featured" defaultChecked={!!p.featured} /> Mostrar em “Destaques da semana”</label>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" name="needs_review" defaultChecked={p.id ? !!p.needs_review : true} /> Ainda a validar</label>
          </section>
          <section className="card grid gap-4 p-5">
            <h2 className="font-display text-xl font-extrabold text-navy">Promoção</h2>
            <F name="promo_price" label="Preço promocional (R$)" def={p.promo_price} inputMode="decimal" />
            <F name="promo_ends_at" label="Promoção até o dia (opcional)" type="date" def={p.promo_ends_at ? String(p.promo_ends_at).slice(0, 10) : ""} />
            <p className="text-xs text-ink/60">Deixe o preço promocional vazio para tirar a promoção.</p>
          </section>
          <section className="card grid gap-4 p-5">
            <h2 className="font-display text-xl font-extrabold text-navy">Nota fiscal</h2>
            <F name="ncm" label="NCM" def={p.ncm} placeholder="9503.00.99" pattern="\d{4}\.\d{2}\.\d{2}" />
            <div><label className="label" htmlFor="origin">Origem da mercadoria</label><select id="origin" name="origin" defaultValue={String(p.origin ?? 2)} className="input"><option value="0">0 – Nacional</option><option value="2">2 – Importado, comprado no Brasil</option><option value="1">1 – Importado direto por você</option></select></div>
            <F name="gtin" label="Código de barras (GTIN/EAN)" def={p.gtin === "SEM GTIN" ? "" : p.gtin} placeholder="deixe vazio se não tiver" />
            <p className="text-xs text-ink/60">Confirme o NCM com o contador antes da primeira nota.</p>
          </section>
          <section className="card grid gap-4 p-5">
            <h2 className="font-display text-xl font-extrabold text-navy">Interno</h2>
            <F name="supplier" label="Fornecedor" def={p.supplier} />
            <F name="priority" label="Prioridade de compra" def={p.priority} />
            <div><label className="label" htmlFor="notes">Anotações</label><textarea id="notes" name="notes" rows={3} defaultValue={(p.notes as string) ?? ""} className="input" /></div>
          </section>
        </div>
      </div>
    </form>
  );
}

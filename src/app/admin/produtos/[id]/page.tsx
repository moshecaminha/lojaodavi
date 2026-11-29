import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ProductEditor } from "./ProductEditor";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: cats } = await sb.from("categories").select("id, name").order("position");
  if (id === "novo") return <ProductEditor categories={cats ?? []} product={null} />;
  const { data: p } = await sb.from("products").select("*, product_private(cost, supplier, priority, notes)").eq("id", id).maybeSingle();
  if (!p) notFound();
  const priv = Array.isArray(p.product_private) ? p.product_private[0] : p.product_private;
  return <ProductEditor categories={cats ?? []} product={{ ...p, ...(priv ?? {}) }} />;
}

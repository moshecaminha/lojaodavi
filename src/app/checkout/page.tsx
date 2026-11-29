import { CheckoutForm } from "./CheckoutForm";
import { getProfile } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";
import type { Address } from "@/lib/types";

export const metadata = { title: "Finalizar compra", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page() {
  const profile = await getProfile();
  let address: Address | null = null;
  if (profile && hasSupabase) {
    const sb = await supabaseServer();
    const { data } = await sb.from("addresses").select("*").order("is_default", { ascending: false }).limit(1).maybeSingle();
    address = data;
  }
  return (
    <CheckoutForm
      logged={!!profile}
      initial={{ name: profile?.full_name ?? "", email: profile?.email ?? "", phone: profile?.phone ?? "", cpf: profile?.cpf ?? "" }}
      address={address}
    />
  );
}

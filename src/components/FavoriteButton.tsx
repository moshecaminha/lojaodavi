"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { IconHeart } from "@/components/Icons";
import { supabaseBrowser } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/env";

export function FavoriteButton({ productId }: { productId: string }) {
  const router = useRouter();
  const [fav, setFav] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  useEffect(() => {
    if (!hasSupabase) return;
    const sb = supabaseBrowser();
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUid(data.user.id);
      const { data: row } = await sb.from("favorites").select("product_id").eq("product_id", productId).maybeSingle();
      setFav(!!row);
    });
  }, [productId]);
  async function toggle() {
    if (!uid) { router.push(`/entrar?next=${encodeURIComponent(location.pathname)}`); return; }
    const sb = supabaseBrowser();
    if (fav) await sb.from("favorites").delete().eq("product_id", productId).eq("user_id", uid);
    else await sb.from("favorites").insert({ product_id: productId, user_id: uid });
    setFav(!fav);
  }
  return (
    <button onClick={toggle} className={`btn-ghost ${fav ? "text-red-600" : ""}`} aria-pressed={fav}>
      <IconHeart className="h-5 w-5" filled={fav} /> {fav ? "Nos favoritos" : "Favoritar"}
    </button>
  );
}

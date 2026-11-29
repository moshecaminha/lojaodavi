import "server-only";
import { redirect } from "next/navigation";
import { hasSupabase } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";

export async function getSessionUser() {
  if (!hasSupabase) return null;
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function getProfile() {
  const user = await getSessionUser();
  if (!user) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from("profiles").select("id, full_name, phone, cpf, role, marketing_opt_in").eq("id", user.id).maybeSingle();
  return data ? { ...data, email: user.email ?? "" } : null;
}

export async function requireUser(next = "/conta") {
  const user = await getSessionUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin() {
  const profile = await getProfile();
  if (!profile) redirect("/entrar?next=/admin");
  if (profile.role !== "admin") redirect("/?erro=acesso-restrito");
  return profile;
}

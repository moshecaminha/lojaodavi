import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env, serverEnv } from "@/lib/env";

// Cliente com a chave secreta: SÓ no servidor (criação de pedido, webhook, newsletter).
export function supabaseService() {
  const key = serverEnv().serviceRoleKey;
  if (!env.supabaseUrl || !key) throw new Error("Supabase não configurado (SUPABASE_SERVICE_ROLE_KEY).");
  return createClient(env.supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

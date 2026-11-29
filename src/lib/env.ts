// Quais integrações estão configuradas. Sem Supabase, a vitrine roda em "modo demonstração"
// lendo o catálogo local (src/data/catalog.json).
export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "",
};

export const hasSupabase = Boolean(env.supabaseUrl && env.supabaseAnonKey);

export function serverEnv() {
  return {
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    mpAccessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || "",
    mpWebhookSecret: process.env.MERCADOPAGO_WEBHOOK_SECRET || "",
    resendKey: process.env.RESEND_API_KEY || "",
    emailFrom: process.env.EMAIL_FROM || "Lojão do Davi <pedidos@lojaododavi.com.br>",
    // quem recebe cópia de cada pedido (separe vários e-mails por vírgula)
    orderNotify: (process.env.ORDER_NOTIFY_EMAILS || "moshe@aura3.com.br").split(",").map((s) => s.trim()).filter(Boolean),
  };
}

export const isMpTestMode = () => (process.env.MERCADOPAGO_ACCESS_TOKEN || "").startsWith("TEST-");

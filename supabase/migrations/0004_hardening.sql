-- Ajustes apontados pelo verificador de segurança do Supabase.
-- Funções de gatilho não precisam ser chamadas pela API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_order_status() from public, anon, authenticated;
-- is_admin() continua liberada: as regras de RLS a usam e ela só diz se quem chama é admin.
alter function public.touch_updated_at() set search_path = public;

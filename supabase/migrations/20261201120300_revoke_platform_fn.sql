-- Hardening: public.rls_auto_enable() is created by the Supabase platform ("auto-RLS" event trigger).
-- It is SECURITY DEFINER and lives in the exposed `public` schema, so the security advisor flags it
-- as callable via /rest/v1/rpc. Clients never need it; the event trigger keeps working (it runs as owner).
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

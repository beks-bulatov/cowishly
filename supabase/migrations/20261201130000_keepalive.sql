-- Keep-alive: free Supabase pauses a project after 7 days without activity.
-- A GitHub Action calls this RPC every 3 days with the publishable (anon) key.
-- SECURITY INVOKER, reads no tables, returns a constant: nothing to leak.
create or replace function public.keepalive()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$ select 1 $$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;

-- =============================================================================
-- Part 02 follow-up: Supabase security advisor fixes. No behaviour change.
--
--  * is_admin() no longer needs SECURITY DEFINER: the policy
--    "Users can read their own admin membership" already lets a signed-in
--    user see their own admin_users row (and nobody else's), which is all the
--    check needs. Running as the caller removes the definer-function warning.
--    Anonymous callers have no auth.uid(), so it returns false for them.
--    NOTE: keep that admin_users SELECT policy, or is_admin() will return
--    false for everyone.
--  * rls_auto_enable() is Supabase's own event-trigger function (it turns on
--    RLS for new tables). It cannot be called usefully over the API, but it
--    should not be exposed to anon/authenticated either. Event triggers still
--    fire without these grants.
-- =============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

do $$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
  ) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

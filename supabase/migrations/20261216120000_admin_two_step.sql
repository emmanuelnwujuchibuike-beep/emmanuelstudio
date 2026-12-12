-- =============================================================================
-- Two-step sign-in for administrators (authenticator app, TOTP).
--
-- is_admin() is what every admin RLS policy, storage policy and guarded
-- function uses. It now also requires the session to have passed the second
-- step (`aal2` in the JWT). A stolen password alone signs someone in at `aal1`,
-- and at `aal1` the database treats them like any visitor.
--
-- is_admin_member() answers only "is this account on the admin list?", without
-- the second step. The sign-in screens use it to decide whether to ask for a
-- code. It grants nothing: no policy uses it.
--
-- Recovery: if the authenticator is lost, remove the factor in the Supabase
-- dashboard (Authentication → Users → the user → MFA), then sign in and set up
-- a new one.
-- =============================================================================

create or replace function public.is_admin_member()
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

revoke all on function public.is_admin_member() from public;
grant execute on function public.is_admin_member() to authenticated, service_role;

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
     and exists (
       select 1 from public.admin_users where user_id = (select auth.uid())
     );
$$;

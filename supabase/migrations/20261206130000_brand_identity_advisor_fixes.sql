-- =============================================================================
-- Part 02 follow-up: Supabase advisor (performance) fixes. No behaviour change.
--
--  * multiple_permissive_policies: brand_settings had two SELECT policies for
--    `authenticated`, so both were evaluated on every read. Merged into one
--    policy with identical meaning: everyone sees the published row, admins
--    also see the draft.
--  * unindexed_foreign_keys: index the two FK columns that point at auth.users
--    so deleting a user doesn't scan these tables.
-- =============================================================================

drop policy if exists "Published brand is readable by everyone" on public.brand_settings;
drop policy if exists "Admins can read all brand settings" on public.brand_settings;

create policy "Published brand is public; admins also read the draft"
  on public.brand_settings for select
  to anon, authenticated
  using (published or (select public.is_admin()));

create index if not exists brand_settings_updated_by_idx
  on public.brand_settings (updated_by);

create index if not exists brand_settings_audit_actor_idx
  on public.brand_settings_audit (actor);

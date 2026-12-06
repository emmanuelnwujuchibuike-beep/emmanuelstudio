-- =============================================================================
-- Part 02 — Dynamic brand identity
--
-- Creates:
--   public.admin_users            who may administer the site (no default rows)
--   public.is_admin()             server-side role check used by every policy
--   public.brand_settings         at most one DRAFT row + one PUBLISHED row
--   public.brand_settings_audit   append-only change log (written by trigger)
--   public.publish_brand_settings()  atomically publishes the draft
--   storage bucket "brand-assets" public images only, admin-only writes
--
-- No administrator is created here. Grant access explicitly, e.g.:
--   insert into public.admin_users (user_id, note)
--   select id, 'owner' from auth.users where email = 'you@example.com';
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Administrators
-- -----------------------------------------------------------------------------
create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  note       text check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

comment on table public.admin_users is
  'Users allowed to administer the site. Managed via SQL / service role only.';

alter table public.admin_users enable row level security;

-- A signed-in user may see only their own membership row. There are no
-- insert/update/delete policies: membership cannot be changed through the API.
create policy "Users can read their own admin membership"
  on public.admin_users for select
  to authenticated
  using (user_id = (select auth.uid()));

-- SECURITY DEFINER so policies can call it without granting read access to
-- admin_users; empty search_path prevents search-path hijacking.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. Brand settings
-- -----------------------------------------------------------------------------
create table public.brand_settings (
  id                 uuid primary key default gen_random_uuid(),

  -- General identity
  brand_name         text not null check (char_length(btrim(brand_name)) between 1 and 80),
  studio_name        text check (char_length(studio_name) <= 120),
  tagline            text check (char_length(tagline) <= 160),
  professional_title text check (char_length(professional_title) <= 120),
  short_description  text check (char_length(short_description) <= 300),
  about_description  text check (char_length(about_description) <= 5000),

  -- Assets (public URLs, normally in the brand-assets bucket)
  logo_url           text check (logo_url ~ '^https://' and char_length(logo_url) <= 2048),
  logo_light_url     text check (logo_light_url ~ '^https://' and char_length(logo_light_url) <= 2048),
  logo_dark_url      text check (logo_dark_url ~ '^https://' and char_length(logo_dark_url) <= 2048),
  favicon_url        text check (favicon_url ~ '^https://' and char_length(favicon_url) <= 2048),
  profile_image_url  text check (profile_image_url ~ '^https://' and char_length(profile_image_url) <= 2048),

  -- Contact
  primary_email      text check (primary_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(primary_email) <= 254),
  business_email     text check (business_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(business_email) <= 254),
  phone_number       text check (phone_number ~ '^\+?[0-9 ()-]{7,20}$'),
  whatsapp_number    text check (whatsapp_number ~ '^\+?[0-9 ()-]{7,20}$'),
  location           text check (char_length(location) <= 120),
  website_url        text check (website_url ~ '^https?://' and char_length(website_url) <= 2048),

  -- Social
  linkedin_url       text check (linkedin_url ~ '^https://' and char_length(linkedin_url) <= 2048),
  github_url         text check (github_url ~ '^https://' and char_length(github_url) <= 2048),
  instagram_url      text check (instagram_url ~ '^https://' and char_length(instagram_url) <= 2048),
  twitter_url        text check (twitter_url ~ '^https://' and char_length(twitter_url) <= 2048),
  facebook_url       text check (facebook_url ~ '^https://' and char_length(facebook_url) <= 2048),
  youtube_url        text check (youtube_url ~ '^https://' and char_length(youtube_url) <= 2048),

  -- Regional & display preferences
  default_currency   char(3) not null default 'USD' check (default_currency ~ '^[A-Z]{3}$'),
  locale             text not null default 'en-GB' check (locale ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  timezone           text not null default 'UTC' check (char_length(timezone) between 1 and 64),

  -- SEO identity
  seo_title          text check (char_length(seo_title) <= 120),
  seo_description    text check (char_length(seo_description) <= 320),
  seo_keywords       text[] not null default '{}' check (cardinality(seo_keywords) <= 20),
  og_image_url       text check (og_image_url ~ '^https://' and char_length(og_image_url) <= 2048),

  -- State
  published          boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  updated_by         uuid references auth.users (id) on delete set null
);

comment on table public.brand_settings is
  'Site brand identity. At most one draft (published = false) and one published row.';

-- "One active configuration": the unique index allows exactly one row per
-- state, i.e. one published identity and one working draft. It also serves
-- the public lookup `where published`.
create unique index brand_settings_one_row_per_state on public.brand_settings (published);

-- Keep updated_at / updated_by accurate regardless of what the client sends.
create or replace function public.brand_settings_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  if tg_op = 'INSERT' then
    new.created_at := now();
  end if;
  return new;
end;
$$;

create trigger brand_settings_touch
  before insert or update on public.brand_settings
  for each row execute function public.brand_settings_touch();

alter table public.brand_settings enable row level security;

-- Visitors (anon + signed-in) can read only the published identity.
create policy "Published brand is readable by everyone"
  on public.brand_settings for select
  to anon, authenticated
  using (published);

-- Administrators can read the draft too, and write both rows.
create policy "Admins can read all brand settings"
  on public.brand_settings for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can create brand settings"
  on public.brand_settings for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update brand settings"
  on public.brand_settings for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete brand settings"
  on public.brand_settings for delete
  to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- 3. Audit log
-- -----------------------------------------------------------------------------
create table public.brand_settings_audit (
  id               bigint generated always as identity primary key,
  brand_settings_id uuid not null,
  action           text not null check (action in ('insert', 'update', 'delete')),
  published        boolean not null,
  actor            uuid references auth.users (id) on delete set null,
  changed_fields   text[] not null default '{}',
  changes          jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now()
);

create index brand_settings_audit_created_at_idx
  on public.brand_settings_audit (created_at desc);

comment on table public.brand_settings_audit is
  'Append-only log of brand changes. Written only by trigger.';

alter table public.brand_settings_audit enable row level security;

create policy "Admins can read the brand audit log"
  on public.brand_settings_audit for select
  to authenticated
  using ((select public.is_admin()));
-- No insert/update/delete policies: rows come only from the trigger below.

create or replace function public.brand_settings_audit_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_doc jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else '{}'::jsonb end;
  new_doc jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else '{}'::jsonb end;
  ignored text[] := array['updated_at', 'updated_by', 'created_at'];
  fields  text[];
  diff    jsonb;
begin
  select
    coalesce(array_agg(key order by key), '{}'),
    coalesce(jsonb_object_agg(key, jsonb_build_object('old', old_doc -> key, 'new', new_doc -> key)), '{}'::jsonb)
  into fields, diff
  from (
    select key from jsonb_object_keys(old_doc || new_doc) as key
    where not (key = any (ignored))
      and (old_doc -> key) is distinct from (new_doc -> key)
  ) changed;

  if tg_op = 'UPDATE' and cardinality(fields) = 0 then
    return null; -- nothing meaningful changed
  end if;

  insert into public.brand_settings_audit
    (brand_settings_id, action, published, actor, changed_fields, changes)
  values (
    coalesce((new_doc ->> 'id')::uuid, (old_doc ->> 'id')::uuid),
    lower(tg_op),
    coalesce((new_doc ->> 'published')::boolean, (old_doc ->> 'published')::boolean),
    (select auth.uid()),
    fields,
    diff
  );
  return null;
end;
$$;

revoke all on function public.brand_settings_audit_log() from public, anon, authenticated;

create trigger brand_settings_audit
  after insert or update or delete on public.brand_settings
  for each row execute function public.brand_settings_audit_log();

-- -----------------------------------------------------------------------------
-- 4. Publish: copy the draft over the published identity in one transaction
-- -----------------------------------------------------------------------------
create or replace function public.publish_brand_settings()
returns public.brand_settings
language plpgsql
security invoker -- RLS still applies; plus an explicit check below
set search_path = ''
as $$
declare
  result public.brand_settings;
begin
  if not public.is_admin() then
    raise exception 'Not authorised to publish brand settings' using errcode = '42501';
  end if;

  if not exists (select 1 from public.brand_settings where not published) then
    raise exception 'There is no draft to publish' using errcode = 'P0002';
  end if;

  delete from public.brand_settings where published;

  insert into public.brand_settings (
    brand_name, studio_name, tagline, professional_title, short_description, about_description,
    logo_url, logo_light_url, logo_dark_url, favicon_url, profile_image_url,
    primary_email, business_email, phone_number, whatsapp_number, location, website_url,
    linkedin_url, github_url, instagram_url, twitter_url, facebook_url, youtube_url,
    default_currency, locale, timezone,
    seo_title, seo_description, seo_keywords, og_image_url,
    published
  )
  select
    brand_name, studio_name, tagline, professional_title, short_description, about_description,
    logo_url, logo_light_url, logo_dark_url, favicon_url, profile_image_url,
    primary_email, business_email, phone_number, whatsapp_number, location, website_url,
    linkedin_url, github_url, instagram_url, twitter_url, facebook_url, youtube_url,
    default_currency, locale, timezone,
    seo_title, seo_description, seo_keywords, og_image_url,
    true
  from public.brand_settings
  where not published
  returning * into result;

  return result;
end;
$$;

revoke all on function public.publish_brand_settings() from public, anon;
grant execute on function public.publish_brand_settings() to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Storage: public bucket for brand images (never private documents)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'brand-assets',
  'brand-assets',
  true,
  5242880, -- 5 MB
  array[
    'image/png', 'image/jpeg', 'image/webp', 'image/avif',
    'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Reads go through the public CDN URL (no policy needed). Writes: admins only.
create policy "Admins can read brand asset objects"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'brand-assets' and (select public.is_admin()));

create policy "Admins can upload brand assets"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'brand-assets' and (select public.is_admin()));

create policy "Admins can update brand assets"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'brand-assets' and (select public.is_admin()))
  with check (bucket_id = 'brand-assets' and (select public.is_admin()));

create policy "Admins can delete brand assets"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'brand-assets' and (select public.is_admin()));

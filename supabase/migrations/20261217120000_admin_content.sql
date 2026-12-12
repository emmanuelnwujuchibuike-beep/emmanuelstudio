-- =============================================================================
-- Part 12: one admin for the whole site.
--
-- 1. admin_activity: a record of administrative changes to site content and
--    the catalogue (who, when, what), written by triggers. Inquiry history
--    stays in inquiry_events (Part 11) and brand history in
--    brand_settings_audit (Part 02); the dashboard reads all three.
-- 2. portfolio_projects: the portfolio, moved from code into the database so it
--    can be edited, drafted, previewed, published and archived. Pictures that
--    ship with the site are referenced as "builtin:<key>", uploads as
--    "storage:<path>" (bucket portfolio-media).
-- 3. site_content: editable homepage, navigation, footer, page and SEO copy,
--    as one draft row and one published row per key (like brand_settings).
-- =============================================================================

-- ---- 1. Activity log -----------------------------------------------------------
create table public.admin_activity (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  actor     uuid references auth.users (id) on delete set null,
  entity    text not null check (char_length(entity) <= 40),
  entity_id text check (char_length(entity_id) <= 80),
  action    text not null check (action in ('created', 'updated', 'published', 'unpublished', 'archived', 'deleted', 'price_changed')),
  label     text check (char_length(label) <= 200),
  detail    jsonb not null default '{}' check (jsonb_typeof(detail) = 'object')
);

comment on table public.admin_activity is
  'Administrative changes to content and catalogue, written only by triggers (log_admin_activity). Read by admins.';

create index admin_activity_at on public.admin_activity (at desc);
create index admin_activity_actor_idx on public.admin_activity (actor);

alter table public.admin_activity enable row level security;

create policy "Admins read the activity log"
  on public.admin_activity for select
  to authenticated
  using ((select public.is_admin()));
-- No insert, update or delete policy: only the trigger below writes, and nobody edits history.

-- TG_ARGV[0]: entity name shown in the log. TG_ARGV[1]: the column holding a readable label.
create or replace function public.log_admin_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor     uuid := (select auth.uid());
  new_row   jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  old_row   jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  row_now   jsonb := coalesce(new_row, old_row);
  act       text := 'updated';
  info      jsonb := '{}';
  key_id    text;
begin
  -- Seeds, migrations and the server's own writes have no signed-in admin: not logged.
  if actor is null then
    return null;
  end if;

  key_id := coalesce(row_now ->> 'id', row_now ->> 'product_id', row_now ->> 'key');

  if tg_op = 'INSERT' then
    act := 'created';
  elsif tg_op = 'DELETE' then
    act := 'deleted';
  elsif tg_argv[0] = 'price' then
    if (old_row -> 'amount', old_row ->> 'model', old_row ->> 'currency', old_row -> 'original_amount')
       is distinct from (new_row -> 'amount', new_row ->> 'model', new_row ->> 'currency', new_row -> 'original_amount') then
      act := 'price_changed';
      info := jsonb_build_object(
        'from', jsonb_build_object('model', old_row ->> 'model', 'amount', old_row -> 'amount', 'currency', old_row ->> 'currency', 'was', old_row -> 'original_amount'),
        'to',   jsonb_build_object('model', new_row ->> 'model', 'amount', new_row -> 'amount', 'currency', new_row ->> 'currency', 'was', new_row -> 'original_amount'));
    end if;
  elsif new_row ? 'status' and (old_row ->> 'status') is distinct from (new_row ->> 'status') then
    act := case new_row ->> 'status' when 'published' then 'published' when 'archived' then 'archived' else 'unpublished' end;
  elsif new_row ? 'published' and (old_row -> 'published') is distinct from (new_row -> 'published') then
    act := case when (new_row ->> 'published')::boolean then 'published' else 'unpublished' end;
  end if;

  -- An update that changes nothing but the touch columns is not worth a line.
  if tg_op = 'UPDATE' and act = 'updated'
     and (old_row - 'updated_at' - 'updated_by') = (new_row - 'updated_at' - 'updated_by') then
    return null;
  end if;

  insert into public.admin_activity (actor, entity, entity_id, action, label, detail)
  values (actor, tg_argv[0], key_id, act, left(row_now ->> tg_argv[1], 200), info);
  return null;
end;
$$;

revoke all on function public.log_admin_activity() from public, anon, authenticated;

-- ---- 2. Portfolio projects -----------------------------------------------------
create table public.portfolio_projects (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title             text not null check (char_length(btrim(title)) between 1 and 120),
  description       text not null check (char_length(btrim(description)) between 1 and 400),
  kind              text not null check (char_length(btrim(kind)) between 1 and 80),
  category          text not null check (category in ('websites', 'web-applications', 'saas', 'native-apps', 'motion-graphics')),
  motion_categories text[] not null default '{}'
                      check (motion_categories <@ array['commercial-promos', 'saas-promos', 'website-app-promos', 'ui-ux-animation',
                        'product-features', 'explainers', 'brand-ads', 'launch-videos', 'custom-motion']::text[]),
  classification    text not null check (classification in ('demonstration', 'commissioned', 'own-product')),
  status            text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  year              smallint check (year between 1990 and 2100),
  tools             text[] not null default '{}' check (cardinality(tools) <= 30),
  -- One decimal place, so a project can sit between two others (1.5) without renumbering.
  featured_order    numeric(3, 1) check (featured_order between 1 and 99),
  homepage_order    numeric(3, 1) check (homepage_order between 1 and 99),
  sort_order        integer not null default 0,
  -- {"type":"image","image":{"src":"builtin:key"|"storage:path","alt":"…"}} or {"type":"art","art":"storefront"}
  cover             jsonb not null check (jsonb_typeof(cover) = 'object' and cover ->> 'type' in ('image', 'art')),
  videos            jsonb not null default '[]' check (jsonb_typeof(videos) = 'array'),
  story             jsonb check (story is null or jsonb_typeof(story) = 'object'),
  film              jsonb check (film is null or jsonb_typeof(film) = 'object'),
  features          jsonb not null default '[]' check (jsonb_typeof(features) = 'array'),
  screens           jsonb not null default '[]' check (jsonb_typeof(screens) = 'array'),
  preview           jsonb check (preview is null or jsonb_typeof(preview) = 'object'),
  related_slugs     text[] not null default '{}' check (cardinality(related_slugs) <= 6),
  -- {"title": "...", "description": "...", "image": "builtin:key"|"storage:path"}
  seo               jsonb not null default '{}' check (jsonb_typeof(seo) = 'object'),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  updated_by        uuid references auth.users (id) on delete set null
);

comment on table public.portfolio_projects is
  'Portfolio projects (Parts 06 and 08), editable in /admin/portfolio. Only published rows are public.';

create index portfolio_projects_public on public.portfolio_projects (status, featured_order, sort_order);
create index portfolio_projects_updated_by_idx on public.portfolio_projects (updated_by);

create trigger portfolio_projects_touch
  before insert or update on public.portfolio_projects
  for each row execute function public.brand_settings_touch();

alter table public.portfolio_projects enable row level security;

create policy "Published projects are public; admins read every project"
  on public.portfolio_projects for select
  to anon, authenticated
  using (status = 'published' or (select public.is_admin()));

create policy "Admins add projects"
  on public.portfolio_projects for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins edit projects"
  on public.portfolio_projects for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins delete projects"
  on public.portfolio_projects for delete
  to authenticated
  using ((select public.is_admin()));

-- ---- 3. Site content -----------------------------------------------------------
create table public.site_content (
  key        text not null check (key in ('homepage', 'navigation', 'footer', 'pages', 'seo')),
  published  boolean not null,
  content    jsonb not null default '{}' check (jsonb_typeof(content) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (key, published)
);

comment on table public.site_content is
  'Editable site copy: one draft (published = false) and one published row per key. Stored edits only; the code holds the defaults and the layout.';

create index site_content_updated_by_idx on public.site_content (updated_by);

create trigger site_content_touch
  before insert or update on public.site_content
  for each row execute function public.brand_settings_touch();

alter table public.site_content enable row level security;

create policy "Published site content is public; admins read drafts"
  on public.site_content for select
  to anon, authenticated
  using (published or (select public.is_admin()));

create policy "Admins add site content"
  on public.site_content for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins edit site content"
  on public.site_content for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins delete site content"
  on public.site_content for delete
  to authenticated
  using ((select public.is_admin()));

-- ---- Activity triggers ---------------------------------------------------------
create trigger log_activity after insert or update or delete on public.portfolio_projects
  for each row execute function public.log_admin_activity('project', 'title');
create trigger log_activity after insert or update or delete on public.portfolio_videos
  for each row execute function public.log_admin_activity('motion video', 'title');
create trigger log_activity after insert or update or delete on public.site_content
  for each row execute function public.log_admin_activity('site content', 'key');
create trigger log_activity after insert or update or delete on public.products
  for each row execute function public.log_admin_activity('offering', 'name');
create trigger log_activity after insert or update or delete on public.product_pricing
  for each row execute function public.log_admin_activity('price', 'product_id');
create trigger log_activity after insert or update or delete on public.product_categories
  for each row execute function public.log_admin_activity('product category', 'name');
create trigger log_activity after insert or update or delete on public.product_upgrades
  for each row execute function public.log_admin_activity('optional extra', 'name');
create trigger log_activity after insert or update or delete on public.package_components
  for each row execute function public.log_admin_activity('package part', 'name');
create trigger log_activity after insert or update or delete on public.services
  for each row execute function public.log_admin_activity('service', 'title');
create trigger log_activity after insert or update or delete on public.hire_packages
  for each row execute function public.log_admin_activity('hire package', 'title');
create trigger log_activity after insert or update or delete on public.hire_engagement_types
  for each row execute function public.log_admin_activity('engagement type', 'label');
create trigger log_activity after update on public.commercial_settings
  for each row execute function public.log_admin_activity('commercial settings', 'default_deposit_percent');
create trigger log_activity after insert or update or delete on public.production_slots
  for each row execute function public.log_admin_activity('production slot', 'starts_on');

-- ---- Media: project pictures in the public portfolio bucket ----------------------
-- Project covers, galleries, screens and share images (WebP, PNG, JPEG) join
-- the films already there. Still public by design: only portfolio material goes
-- here. Customer files stay in the private inquiry-uploads / production-files.
update storage.buckets
   set allowed_mime_types = array['video/mp4', 'video/webm', 'image/jpeg', 'image/webp', 'image/png']
 where id = 'portfolio-media';

-- Replacing a file keeps its address, so every page that uses it updates.
create policy "Admins can replace portfolio media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'portfolio-media' and (select public.is_admin()))
  with check (bucket_id = 'portfolio-media' and (select public.is_admin()));

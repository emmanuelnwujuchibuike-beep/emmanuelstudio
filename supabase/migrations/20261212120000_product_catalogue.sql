-- =============================================================================
-- Part 07: digital product catalogue and commercial packages
--
-- Creates (adds only; nothing that exists is changed):
--   public.product_categories          kinds of offering, for the catalogue filter
--   public.products                    every offering: single products and bundles
--   public.product_pricing             public price settings, one row per product
--   public.product_pricing_private     admin-only pricing notes (never public)
--   public.product_media               pictures and films for a product page
--   public.product_variants            sized versions of one offering
--   public.product_upgrades            optional extras for any offering
--   public.package_components          the parts of a bundle, in order
--   public.promotion_placements        FrenzSave surfaces that can carry a campaign
--   public.promotion_configs           a bundle's promotion: duration, dates, status
--   public.promotion_config_placements which placements a promotion includes
--   public.audience_stats              verified FrenzSave audience figures
--   public.product_enquiries           enquiries about an offering (Part 08 writes)
--
-- Security: visitors read only published offerings and the public parts of
-- them; every write needs public.is_admin(). Unpublished rows, private pricing
-- notes and enquiries are never readable by visitors. No price is set here:
-- the seed migration adds offerings without prices (they show "on request").
-- =============================================================================

-- ---- Categories -------------------------------------------------------------
create table public.product_categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  description text check (char_length(description) <= 300),
  sort_order  smallint not null default 0,
  published   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users (id) on delete set null
);

-- ---- Offerings ----------------------------------------------------------------
create table public.products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  kind             text not null check (kind in ('product', 'bundle')),
  -- The ten kinds of offering in the Part 07 brief.
  offering_type    text not null check (offering_type in (
                     'website', 'web-application', 'ecommerce', 'motion-graphics', 'branding',
                     'upgrade', 'maintenance', 'custom', 'bundle', 'other')),
  category_id      uuid references public.product_categories (id) on delete set null,
  name             text not null check (char_length(btrim(name)) between 1 and 90),
  tagline          text check (char_length(tagline) <= 140),
  summary          text not null check (char_length(btrim(summary)) between 1 and 320),
  description      text check (char_length(description) <= 4000),
  -- Lists shown on the page. Plain strings, so the admin edits them as lines.
  included         text[] not null default '{}',
  deliverables     text[] not null default '{}',
  exclusions       text[] not null default '{}',
  -- [{ "title": "...", "text": "..." }] and [{ "question": "...", "answer": "..." }]
  process          jsonb not null default '[]' check (jsonb_typeof(process) = 'array'),
  faqs             jsonb not null default '[]' check (jsonb_typeof(faqs) = 'array'),
  timeline         text check (char_length(timeline) <= 200),
  payment_terms    text check (char_length(payment_terms) <= 600),
  -- Portfolio projects shown as examples, by their slug on /work.
  example_slugs    text[] not null default '{}',
  -- A picture kept with the site's own media (see src/features/products/media.ts),
  -- or an uploaded one in storage. Neither is required.
  cover_key        text check (cover_key ~ '^[a-z0-9-]{1,60}$'),
  -- What a future enquiry form should ask for this offering, by field key.
  enquiry_fields   text[] not null default '{}',
  availability     text not null default 'enquiry'
                     check (availability in ('available', 'limited', 'unavailable', 'enquiry')),
  slots_total      smallint check (slots_total >= 0),
  slots_remaining  smallint check (slots_remaining >= 0),
  available_until  timestamptz,
  featured         boolean not null default false,
  recommended      boolean not null default false,
  sort_order       smallint not null default 0,
  published        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  updated_by       uuid references auth.users (id) on delete set null,
  constraint products_slots_fit check (slots_remaining is null or slots_total is null or slots_remaining <= slots_total),
  constraint products_bundle_type check ((kind = 'bundle') = (offering_type = 'bundle'))
);

create index products_published_idx on public.products (published, featured desc, sort_order);
create index products_category_idx on public.products (category_id);
create index products_updated_by_idx on public.products (updated_by);
create index product_categories_updated_by_idx on public.product_categories (updated_by);

-- ---- Pricing ------------------------------------------------------------------
-- How an offering is priced. An amount is optional for every model: with no
-- amount the page says "on request" instead of inventing a figure.
create table public.product_pricing (
  product_id      uuid primary key references public.products (id) on delete cascade,
  model           text not null check (model in (
                    'fixed', 'starting', 'subscription', 'hourly', 'monthly', 'custom-quote', 'enquiry-only')),
  amount          numeric(12, 2) check (amount >= 0),
  currency        char(3) check (currency ~ '^[A-Z]{3}$'),
  -- Only for a genuine discount: must be higher than the amount.
  original_amount numeric(12, 2),
  -- e.g. "month" for subscriptions; free text keeps it flexible.
  interval_label  text check (char_length(interval_label) <= 30),
  note            text check (char_length(note) <= 200),
  -- An admin can keep a price private while still preparing it.
  public          boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  updated_by      uuid references auth.users (id) on delete set null,
  constraint product_pricing_amount_needs_currency check (amount is null or currency is not null),
  constraint product_pricing_quotes_have_no_amount check (model not in ('custom-quote', 'enquiry-only') or amount is null),
  constraint product_pricing_real_discount check (original_amount is null or (amount is not null and original_amount > amount))
);
create index product_pricing_updated_by_idx on public.product_pricing (updated_by);

-- Admin-only: costs, margins and notes that must never reach a visitor.
create table public.product_pricing_private (
  product_id    uuid primary key references public.products (id) on delete cascade,
  internal_cost numeric(12, 2) check (internal_cost >= 0),
  notes         text check (char_length(notes) <= 2000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  updated_by    uuid references auth.users (id) on delete set null
);
create index product_pricing_private_updated_by_idx on public.product_pricing_private (updated_by);

-- ---- Media, variants, upgrades -------------------------------------------------
create table public.product_media (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  kind        text not null check (kind in ('image', 'video')),
  -- A key into the site's own media, or a path in the portfolio-media bucket.
  media_key   text check (media_key ~ '^[a-z0-9-]{1,60}$'),
  path        text check (path ~ '^products/[a-z0-9/-]+\.(jpg|webp|mp4)$'),
  alt         text not null default '' check (char_length(alt) <= 200),
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now(),
  constraint product_media_has_source check ((media_key is null) <> (path is null))
);
create index product_media_product_idx on public.product_media (product_id, sort_order);

create table public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  description text check (char_length(description) <= 400),
  amount      numeric(12, 2) check (amount >= 0),
  currency    char(3) check (currency ~ '^[A-Z]{3}$'),
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now(),
  constraint product_variants_amount_needs_currency check (amount is null or currency is not null)
);
create index product_variants_product_idx on public.product_variants (product_id, sort_order);

create table public.product_upgrades (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  description text check (char_length(description) <= 400),
  amount      numeric(12, 2) check (amount >= 0),
  currency    char(3) check (currency ~ '^[A-Z]{3}$'),
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now(),
  constraint product_upgrades_amount_needs_currency check (amount is null or currency is not null)
);
create index product_upgrades_product_idx on public.product_upgrades (product_id, sort_order);

-- ---- Bundles ------------------------------------------------------------------
create table public.package_components (
  id                 uuid primary key default gen_random_uuid(),
  package_id         uuid not null references public.products (id) on delete cascade,
  sort_order         smallint not null default 0,
  category           text not null check (category in (
                       'website', 'web-application', 'ecommerce', 'motion-graphics', 'branding',
                       'promotion', 'maintenance', 'consulting', 'other')),
  name               text not null check (char_length(btrim(name)) between 1 and 90),
  description        text check (char_length(description) <= 600),
  quantity           smallint not null default 1 check (quantity between 1 and 999),
  -- [{ "label": "Duration per video", "value": "Up to 45 seconds" }]
  specification      jsonb not null default '[]' check (jsonb_typeof(specification) = 'array'),
  inclusion          text not null default 'included' check (inclusion in ('included', 'optional')),
  -- Only optional parts cost extra: an included part is covered by the
  -- package price, so it can never be counted twice.
  additional_amount  numeric(12, 2) check (additional_amount >= 0),
  currency           char(3) check (currency ~ '^[A-Z]{3}$'),
  -- Starts after another part is delivered (e.g. promotion after the videos).
  depends_on         uuid references public.package_components (id) on delete set null,
  -- The service this part is produced by (e.g. the commercial video offering),
  -- so bundles reuse its production workflow instead of duplicating it.
  linked_product_id  uuid references public.products (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint package_components_included_costs_nothing_extra check (inclusion = 'optional' or additional_amount is null),
  constraint package_components_amount_needs_currency check (additional_amount is null or currency is not null),
  constraint package_components_not_self check (depends_on is null or depends_on <> id)
);
create index package_components_package_idx on public.package_components (package_id, sort_order);
create index package_components_depends_idx on public.package_components (depends_on);
create index package_components_linked_idx on public.package_components (linked_product_id);

-- Only a bundle can have components.
create or replace function public.package_components_check_bundle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.products p where p.id = new.package_id and p.kind = 'bundle') then
    raise exception 'package_components.package_id must be a bundle';
  end if;
  return new;
end;
$$;
create trigger package_components_bundle_only
  before insert or update of package_id on public.package_components
  for each row execute function public.package_components_check_bundle();

-- ---- FrenzSave promotion ------------------------------------------------------
-- Surfaces on FrenzSave that can carry a campaign. Visitors only ever see the
-- ones an admin has marked operational: nothing is promised that cannot run.
create table public.promotion_placements (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  name         text not null check (char_length(btrim(name)) between 1 and 80),
  description  text check (char_length(description) <= 400),
  formats      text[] not null default '{}',
  operational  boolean not null default false,
  sort_order   smallint not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.promotion_configs (
  id                       uuid primary key default gen_random_uuid(),
  component_id             uuid not null unique references public.package_components (id) on delete cascade,
  duration_days            smallint not null default 7 check (duration_days between 1 and 90),
  starts_on                date,
  ends_on                  date,
  formats                  text[] not null default '{}',
  submission_requirements  text[] not null default '{}',
  -- Only targeting FrenzSave genuinely supports; empty means none is offered.
  targeting                text[] not null default '{}',
  approval_process         text check (char_length(approval_process) <= 600),
  reporting                text check (char_length(reporting) <= 600),
  status                   text not null default 'draft'
                             check (status in ('draft', 'scheduled', 'active', 'completed', 'paused')),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  constraint promotion_configs_dates check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create table public.promotion_config_placements (
  config_id     uuid not null references public.promotion_configs (id) on delete cascade,
  placement_id  uuid not null references public.promotion_placements (id) on delete cascade,
  primary key (config_id, placement_id)
);
create index promotion_config_placements_placement_idx on public.promotion_config_placements (placement_id);

-- Audience figures, shown only once approved and with the date checked.
create table public.audience_stats (
  id           uuid primary key default gen_random_uuid(),
  platform     text not null default 'frenzsave' check (platform ~ '^[a-z0-9-]{1,40}$'),
  label        text not null check (char_length(btrim(label)) between 1 and 80),
  value        text not null check (char_length(btrim(value)) between 1 and 40),
  source       text check (char_length(source) <= 200),
  verified_on  date not null,
  approved     boolean not null default false,
  sort_order   smallint not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---- Enquiries (written from Part 08's form; no public access yet) -------------
create table public.product_enquiries (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid references public.products (id) on delete set null,
  -- What the visitor chose: optional parts and upgrades, by id.
  selection     jsonb not null default '{}' check (jsonb_typeof(selection) = 'object'),
  -- The answers to the offering's enquiry_fields.
  answers       jsonb not null default '{}' check (jsonb_typeof(answers) = 'object'),
  name          text check (char_length(name) <= 120),
  email         text check (char_length(email) <= 254),
  status        text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'closed')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index product_enquiries_product_idx on public.product_enquiries (product_id, created_at desc);

-- ---- Bookkeeping: timestamps and who changed it, never trusted from the client --
create trigger product_categories_touch before insert or update on public.product_categories
  for each row execute function public.brand_settings_touch();
create trigger products_touch before insert or update on public.products
  for each row execute function public.brand_settings_touch();
create trigger product_pricing_touch before insert or update on public.product_pricing
  for each row execute function public.brand_settings_touch();
create trigger product_pricing_private_touch before insert or update on public.product_pricing_private
  for each row execute function public.brand_settings_touch();

-- updated_at only (these tables have no updated_by)
create or replace function public.catalogue_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger package_components_touch before update on public.package_components
  for each row execute function public.catalogue_touch();
create trigger promotion_placements_touch before update on public.promotion_placements
  for each row execute function public.catalogue_touch();
create trigger promotion_configs_touch before update on public.promotion_configs
  for each row execute function public.catalogue_touch();
create trigger audience_stats_touch before update on public.audience_stats
  for each row execute function public.catalogue_touch();
create trigger product_enquiries_touch before update on public.product_enquiries
  for each row execute function public.catalogue_touch();

-- ---- Row-level security ---------------------------------------------------------
alter table public.product_categories          enable row level security;
alter table public.products                    enable row level security;
alter table public.product_pricing             enable row level security;
alter table public.product_pricing_private     enable row level security;
alter table public.product_media               enable row level security;
alter table public.product_variants            enable row level security;
alter table public.product_upgrades            enable row level security;
alter table public.package_components          enable row level security;
alter table public.promotion_placements        enable row level security;
alter table public.promotion_configs           enable row level security;
alter table public.promotion_config_placements enable row level security;
alter table public.audience_stats              enable row level security;
alter table public.product_enquiries           enable row level security;

-- Is this offering published? Runs as the caller, so products' own policy
-- still applies: a visitor can never see past it.
create or replace function public.product_is_public(pid uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.products p where p.id = pid and p.published);
$$;
revoke all on function public.product_is_public(uuid) from public;
grant execute on function public.product_is_public(uuid) to anon, authenticated, service_role;

-- Reads
create policy "Published categories are public; admins read all"
  on public.product_categories for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy "Published offerings are public; admins read all"
  on public.products for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy "Public prices of published offerings; admins read all"
  on public.product_pricing for select to anon, authenticated
  using ((public and public.product_is_public(product_id)) or (select public.is_admin()));
create policy "Only admins read private pricing"
  on public.product_pricing_private for select to authenticated
  using ((select public.is_admin()));
create policy "Media of published offerings; admins read all"
  on public.product_media for select to anon, authenticated
  using (public.product_is_public(product_id) or (select public.is_admin()));
create policy "Variants of published offerings; admins read all"
  on public.product_variants for select to anon, authenticated
  using (public.product_is_public(product_id) or (select public.is_admin()));
create policy "Upgrades of published offerings; admins read all"
  on public.product_upgrades for select to anon, authenticated
  using (public.product_is_public(product_id) or (select public.is_admin()));
create policy "Components of published bundles; admins read all"
  on public.package_components for select to anon, authenticated
  using (public.product_is_public(package_id) or (select public.is_admin()));
create policy "Operational placements are public; admins read all"
  on public.promotion_placements for select to anon, authenticated
  using (operational or (select public.is_admin()));
create policy "Promotions of published bundles; admins read all"
  on public.promotion_configs for select to anon, authenticated
  using (
    exists (select 1 from public.package_components c where c.id = component_id and public.product_is_public(c.package_id))
    or (select public.is_admin())
  );
create policy "Placement links of visible promotions; admins read all"
  on public.promotion_config_placements for select to anon, authenticated
  using (
    exists (
      select 1 from public.promotion_configs pc
      join public.package_components c on c.id = pc.component_id
      join public.promotion_placements pl on pl.id = placement_id
      where pc.id = config_id and pl.operational and public.product_is_public(c.package_id)
    )
    or (select public.is_admin())
  );
create policy "Approved audience figures are public; admins read all"
  on public.audience_stats for select to anon, authenticated
  using (approved or (select public.is_admin()));
create policy "Only admins read enquiries"
  on public.product_enquiries for select to authenticated
  using ((select public.is_admin()));

-- Writes: admins only, on every table. (Part 08 adds the enquiry insert path.)
do $$
declare
  t text;
begin
  foreach t in array array[
    'product_categories', 'products', 'product_pricing', 'product_pricing_private', 'product_media',
    'product_variants', 'product_upgrades', 'package_components', 'promotion_placements',
    'promotion_configs', 'promotion_config_placements', 'audience_stats', 'product_enquiries']
  loop
    execute format('create policy "Admins can add" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "Admins can update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "Admins can delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end;
$$;

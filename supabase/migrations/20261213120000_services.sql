-- Part 09: services and capabilities.
--
-- Editorial content for the /services pages, editable by the administrator.
-- This table holds NO prices and NO purchasable records: what can be bought,
-- and for how much, stays in the Part 07 catalogue (products, product_pricing).
-- A service only refers to catalogue offerings and portfolio projects by slug.

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  title text not null check (length(title) between 2 and 120),
  -- The home page groups services by what happens: Build, Improve, Promote, Advise.
  verb text not null check (verb in ('Build', 'Improve', 'Promote', 'Advise')),
  -- The situation a visitor recognises themselves in.
  situation text not null check (length(situation) <= 200),
  summary text not null check (length(summary) <= 400),
  problems text[] not null default '{}',
  deliverables text[] not null default '{}',
  capabilities text[] not null default '{}',
  audiences text[] not null default '{}',
  -- How the work can be arranged. Labels and destinations live in code.
  engagements text[] not null default '{}'
    check (engagements <@ array['defined-project', 'custom-development', 'ongoing-maintenance', 'short-term', 'long-term', 'commercial-production']::text[]),
  -- [{ "title": "...", "text": "..." }]
  process jsonb not null default '[]' check (jsonb_typeof(process) = 'array'),
  -- [{ "question": "...", "answer": "..." }]
  faqs jsonb not null default '[]' check (jsonb_typeof(faqs) = 'array'),
  -- Portfolio projects (Part 06/08) and catalogue offerings (Part 07), by slug.
  -- Unknown or unpublished slugs are skipped on the page.
  project_slugs text[] not null default '{}',
  product_slugs text[] not null default '{}',
  -- Which of the customer pathways this service offers, and the main one.
  pathways text[] not null default '{}'
    check (pathways <@ array['paid', 'hire', 'collaborate', 'improve']::text[]),
  primary_pathway text not null default 'paid'
    check (primary_pathway in ('paid', 'hire', 'collaborate', 'improve')),
  featured boolean not null default false,
  sort_order integer not null default 0,
  published boolean not null default true,
  seo_title text check (seo_title is null or length(seo_title) <= 70),
  seo_description text check (seo_description is null or length(seo_description) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint services_primary_pathway_offered check (primary_pathway = any (pathways))
);

comment on table public.services is 'Service pages (Part 09). Content only: prices belong to the product catalogue.';

create index services_order_idx on public.services (sort_order) where published;
create index services_updated_by_idx on public.services (updated_by);

create trigger services_touch
  before insert or update on public.services
  for each row execute function public.brand_settings_touch();

alter table public.services enable row level security;

create policy "Published services are public; admins also read hidden ones"
  on public.services for select
  to anon, authenticated
  using (published or (select public.is_admin()));

create policy "Admins can add services"
  on public.services for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update services"
  on public.services for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete services"
  on public.services for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.services to anon, authenticated;
grant insert, update, delete on public.services to authenticated;

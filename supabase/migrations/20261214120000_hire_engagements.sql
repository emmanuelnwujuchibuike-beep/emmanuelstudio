-- Part 10: Hire Me engagements.
--
-- Hiring is NOT a product purchase. These tables describe how a company can
-- engage Emmanuel for a period (hourly, weekly, monthly, fixed duration or
-- custom) and the budget a package usually needs. The Part 07 catalogue stays
-- the only source of purchasable offerings and their prices: nothing here
-- refers to, copies or overrides a product price.
--
-- A third table keeps the commercial defaults the later payment stages read
-- (initial deposit, preview before deposit). It records no payment details and
-- connects to no provider.

-- ---- Engagement types ---------------------------------------------------------
-- The five arrangements. The admin turns each on or off and words it; the ids
-- are fixed because the page and the packages refer to them.
create table public.hire_engagement_types (
  id          text primary key check (id in ('hourly', 'weekly', 'monthly', 'fixed-duration', 'custom')),
  label       text not null check (length(label) between 2 and 60),
  description text not null default '' check (length(description) <= 300),
  enabled     boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users (id) on delete set null
);
comment on table public.hire_engagement_types is 'Hire Me arrangements (Part 10). Admin can enable or disable each one.';
create index hire_engagement_types_updated_by_idx on public.hire_engagement_types (updated_by);

-- ---- Packages -----------------------------------------------------------------
create table public.hire_packages (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  title             text not null check (length(title) between 2 and 120),
  summary           text not null check (length(summary) between 1 and 400),
  -- The kind of work, as the /hire page distinguishes it.
  work_type         text not null check (work_type in (
                      'new-product', 'platform-upgrade', 'maintenance', 'ongoing-development', 'technical-support', 'custom')),
  engagement_type   text not null references public.hire_engagement_types (id),
  -- Product catalogue category slugs (Part 07), reused as the project types this suits.
  category_slugs    text[] not null default '{}',
  -- How the budget is shown. 'quote' shows no figure at all.
  price_mode        text not null default 'quote' check (price_mode in ('fixed', 'range', 'from', 'quote')),
  price_min         numeric(12, 2) check (price_min >= 0),
  price_max         numeric(12, 2) check (price_max >= 0),
  currency          char(3) check (currency ~ '^[A-Z]{3}$'),
  billing           text not null default 'engagement' check (billing in ('hour', 'day', 'week', 'month', 'engagement')),
  -- Duration limits in one unit. Null max means open-ended.
  duration_unit     text not null default 'month' check (duration_unit in ('hour', 'day', 'week', 'month')),
  duration_min      integer check (duration_min between 1 and 1000),
  duration_max      integer check (duration_max between 1 and 1000),
  -- Working hours included, if the package has a set amount.
  included_hours    numeric(6, 1) check (included_hours > 0 and included_hours <= 2000),
  hours_per         text check (hours_per in ('day', 'week', 'month', 'engagement')),
  responsibilities  text[] not null default '{}',
  availability      text not null default 'open' check (availability in ('open', 'limited', 'closed')),
  terms             text check (length(terms) <= 1200),
  -- Portfolio projects (Parts 06/08) and services (Part 09) that show the work, by slug.
  project_slugs     text[] not null default '{}',
  service_slugs     text[] not null default '{}',
  featured          boolean not null default false,
  published         boolean not null default false,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  updated_by        uuid references auth.users (id) on delete set null,

  -- Figures need a currency, and a quote has no figure.
  constraint hire_packages_quote_has_no_figure check (price_mode <> 'quote' or (price_min is null and price_max is null)),
  constraint hire_packages_figure_needs_currency check (price_mode = 'quote' or (price_min is not null and currency is not null)),
  -- A fixed price or "from" has one figure; a range has two, low to high.
  constraint hire_packages_single_figure check (price_mode not in ('fixed', 'from') or price_max is null),
  constraint hire_packages_range check (price_mode <> 'range' or (price_max is not null and price_max > price_min)),
  constraint hire_packages_duration_order check (duration_min is null or duration_max is null or duration_max >= duration_min),
  constraint hire_packages_hours_period check ((included_hours is null) = (hours_per is null))
);
comment on table public.hire_packages is 'Hire Me packages (Part 10). Budgets for engaging Emmanuel over a period; not catalogue products.';
create index hire_packages_order_idx on public.hire_packages (sort_order) where published;
create index hire_packages_engagement_idx on public.hire_packages (engagement_type);
create index hire_packages_updated_by_idx on public.hire_packages (updated_by);

-- ---- Commercial defaults (read by the later payment stages) --------------------
create table public.commercial_settings (
  id                         smallint primary key default 1 check (id = 1),
  -- Share of a Paid Project due as the initial deposit, once payments open.
  default_deposit_percent    smallint not null default 60 check (default_deposit_percent between 0 and 100),
  -- Applicable Paid Projects: the deposit is due only after the client approves a preview.
  deposit_after_preview      boolean not null default true,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),
  updated_by                 uuid references auth.users (id) on delete set null
);
comment on table public.commercial_settings is 'Commercial defaults for later payment stages. No payment provider or receiving details live here.';
create index commercial_settings_updated_by_idx on public.commercial_settings (updated_by);

-- ---- Bookkeeping ------------------------------------------------------------------
create trigger hire_engagement_types_touch before insert or update on public.hire_engagement_types
  for each row execute function public.brand_settings_touch();
create trigger hire_packages_touch before insert or update on public.hire_packages
  for each row execute function public.brand_settings_touch();
create trigger commercial_settings_touch before insert or update on public.commercial_settings
  for each row execute function public.brand_settings_touch();

-- ---- Row-level security -----------------------------------------------------------
alter table public.hire_engagement_types enable row level security;
alter table public.hire_packages enable row level security;
alter table public.commercial_settings enable row level security;

create policy "Engagement types are public; admins read all"
  on public.hire_engagement_types for select to anon, authenticated
  using (enabled or (select public.is_admin()));

-- A visitor sees a published package only while its arrangement is switched on.
create policy "Published packages are public; admins read all"
  on public.hire_packages for select to anon, authenticated
  using (
    (published and exists (select 1 from public.hire_engagement_types t where t.id = engagement_type and t.enabled))
    or (select public.is_admin())
  );

create policy "Only admins read commercial settings"
  on public.commercial_settings for select to authenticated
  using ((select public.is_admin()));

create policy "Admins can update" on public.hire_engagement_types for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Admins can add" on public.hire_packages for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update" on public.hire_packages for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins can delete" on public.hire_packages for delete to authenticated
  using ((select public.is_admin()));

create policy "Admins can update" on public.commercial_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.hire_engagement_types, public.hire_packages to anon, authenticated;
grant update on public.hire_engagement_types to authenticated;
grant insert, update, delete on public.hire_packages to authenticated;
grant select, update on public.commercial_settings to authenticated;

-- ---- Starting content ---------------------------------------------------------------
-- No prices: every package starts as "budget agreed together" until the owner
-- sets a figure in the admin.
insert into public.hire_engagement_types (id, label, description, sort_order) values
  ('hourly', 'By the hour', 'Focused time on one question, review or decision. Booked in hours.', 10),
  ('weekly', 'By the week', 'Set days each week alongside your team, for as many weeks as agreed.', 20),
  ('monthly', 'By the month', 'A set amount of development time every month, rolling or for a fixed term.', 30),
  ('fixed-duration', 'Fixed duration', 'A defined period with a clear goal, such as building a first version.', 40),
  ('custom', 'Custom arrangement', 'A mix of the above, a specific role or a number of days that suits you.', 50)
on conflict (id) do nothing;

insert into public.commercial_settings (id) values (1) on conflict (id) do nothing;

insert into public.hire_packages
  (slug, title, summary, work_type, engagement_type, category_slugs, billing, duration_unit, duration_min, duration_max,
   responsibilities, project_slugs, service_slugs, featured, published, sort_order)
values
  ('startup-product-build', 'Build your first product',
   'For a startup turning an idea into a working first version, with me as the developer for a fixed period.',
   'new-product', 'fixed-duration', array['web-applications', 'websites'], 'engagement', 'month', 1, 6,
   array['Plan the first version with you and agree what it must do',
         'Design and build the application and its database',
         'Set up hosting, sign-in and payments where the product needs them',
         'Weekly progress you can see and test',
         'Hand over the code and how to run it'],
   array['operations-dashboard', 'booking-app'], array['saas-web-applications', 'website-development'], true, true, 10),

  ('platform-upgrade', 'Upgrade an existing platform',
   'For a company whose website or SaaS works but is slow, dated or hard to change.',
   'platform-upgrade', 'fixed-duration', array['upgrades', 'web-applications'], 'engagement', 'week', 2, 16,
   array['Review the current code, speed and security',
         'Agree what to fix first and what can wait',
         'Make the changes in stages, without taking the site down',
         'Document what changed and why'],
   array['online-storefront'], array['improve-existing', 'saas-web-applications'], true, true, 20),

  ('monthly-development', 'Ongoing development',
   'For a team that needs a developer every month to keep building new features.',
   'ongoing-development', 'monthly', array['web-applications', 'ecommerce', 'websites'], 'month', 'month', 1, null,
   array['New features planned with you each month',
         'Code review and testing before anything goes live',
         'A short written summary of the month''s work'],
   array['booking-app', 'clothing-store'], array['saas-web-applications', 'ecommerce-development'], false, true, 30),

  ('maintenance-care', 'Maintenance and care',
   'For a live website or application that needs looking after: updates, fixes and small improvements.',
   'maintenance', 'monthly', array['support', 'upgrades'], 'month', 'month', 1, null,
   array['Security and dependency updates',
         'Fixes when something breaks',
         'Small content and design changes',
         'A check on speed and uptime'],
   array[]::text[], array['improve-existing'], false, true, 40),

  ('weekly-embedded', 'A developer in your team',
   'For a company that wants an external developer working set days each week alongside its own people.',
   'ongoing-development', 'weekly', array['web-applications', 'websites', 'ecommerce'], 'week', 'week', 2, null,
   array['Work from your task list and tools',
         'Join your planning and reviews',
         'Write, test and ship code to your standards'],
   array['operations-dashboard'], array['saas-web-applications'], false, true, 50),

  ('technical-advice', 'Technical advice by the hour',
   'For founders and teams who need an experienced view on one question: architecture, a review, or a decision.',
   'technical-support', 'hourly', array['custom', 'web-applications'], 'hour', 'hour', 1, 20,
   array['A focused session on your question',
         'A written summary with the options and a recommendation'],
   array[]::text[], array['technical-consulting'], false, true, 60),

  ('custom-engagement', 'Custom engagement',
   'Something that doesn''t fit the above: a mix of development and maintenance, a set number of days, or a specific technical role.',
   'custom', 'custom', array['custom'], 'engagement', 'month', null, null,
   array['Shaped around what you describe',
         'Scope, period and budget agreed in writing before work begins'],
   array[]::text[], array[]::text[], false, true, 70)
on conflict (slug) do nothing;

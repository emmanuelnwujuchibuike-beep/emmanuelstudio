-- =============================================================================
-- Part 12A: Link Hub (linktree.emmanuelstudio.dev)
--
-- The hub's profile, links and appearance are one more piece of site content:
-- a draft row and a published row in site_content under the key 'link-hub'.
-- That reuses Part 12's draft/publish workflow, row policies (visitors read the
-- published row only) and activity log. The one new table holds analytics.
-- =============================================================================

alter table public.site_content drop constraint site_content_key_check;
alter table public.site_content add constraint site_content_key_check
  check (key in ('homepage', 'navigation', 'footer', 'pages', 'seo', 'link-hub'));

-- ---- Analytics ----------------------------------------------------------------
-- Privacy: no IP address, no user agent, no cookie. `visitor` is an HMAC of the
-- day, the address and the browser under a server secret: it counts unique
-- visits within a day and cannot be linked across days or back to a person.
-- Only categories are kept for where a visit came from and the kind of device.
create table public.link_hub_events (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  kind      text not null check (kind in ('view', 'click', 'handoff')),
  link_id   text check (link_id ~ '^[a-z0-9-]{2,48}$'),
  visitor   text not null check (visitor ~ '^[0-9a-f]{32}$'),
  referrer  text not null check (referrer in ('instagram', 'tiktok', 'facebook', 'x', 'youtube', 'linkedin', 'whatsapp', 'telegram', 'snapchat', 'pinterest', 'search', 'site', 'other', 'direct')),
  device    text not null check (device in ('mobile', 'tablet', 'desktop')),
  check ((kind = 'view') = (link_id is null))
);

comment on table public.link_hub_events is
  'Link Hub page views and link taps. Written by the server only (secret key); read by admins. No IPs or user agents are stored.';

create index link_hub_events_at_idx on public.link_hub_events (at);
create index link_hub_events_link_idx on public.link_hub_events (link_id, at) where link_id is not null;
create index link_hub_events_visitor_idx on public.link_hub_events (visitor, at);

alter table public.link_hub_events enable row level security;

create policy "Admins read Link Hub analytics"
  on public.link_hub_events for select
  to authenticated
  using ((select public.is_admin()));
-- No insert, update or delete policy: visitors and admins cannot write here;
-- the server records events with the secret key after its own checks.

revoke all on public.link_hub_events from anon;

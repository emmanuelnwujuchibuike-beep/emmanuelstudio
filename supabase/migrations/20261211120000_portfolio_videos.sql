-- =============================================================================
-- Part 06: motion graphics videos uploaded in the admin
--
-- Creates:
--   public.portfolio_videos         one row per film shown on /work
--   storage bucket "portfolio-media" public videos and covers, admin-only writes
--
-- Adds only. Nothing that already exists is changed. These are PUBLIC
-- portfolio films: private customer previews need their own private bucket.
-- =============================================================================

create table public.portfolio_videos (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  title            text not null check (char_length(btrim(title)) between 1 and 80),
  description      text not null check (char_length(btrim(description)) between 1 and 300),
  -- One of the nine in src/features/projects/categories.ts. Not listed here,
  -- so adding a category needs no migration; the server action checks it.
  category         text not null check (category ~ '^[a-z0-9-]{1,60}$'),
  classification   text not null check (classification in ('demonstration', 'commissioned', 'own-product')),
  year             smallint check (year between 2000 and 2100),
  video_path       text not null check (video_path ~ '^videos/[a-z0-9-]+\.(mp4|webm)$'),
  video_type       text not null check (video_type in ('video/mp4', 'video/webm')),
  poster_path      text not null check (poster_path ~ '^covers/[a-z0-9-]+\.jpg$'),
  width            integer not null check (width between 1 and 8192),
  height           integer not null check (height between 1 and 8192),
  duration_seconds real check (duration_seconds > 0),
  featured         boolean not null default false,
  published        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  updated_by       uuid references auth.users (id) on delete set null
);

comment on table public.portfolio_videos is
  'Motion graphics films uploaded in the admin and shown in the public portfolio.';

create index portfolio_videos_published_idx
  on public.portfolio_videos (published, created_at desc);
create index portfolio_videos_updated_by_idx
  on public.portfolio_videos (updated_by);

-- Same bookkeeping as brand_settings: never trust these from the client.
create trigger portfolio_videos_touch
  before insert or update on public.portfolio_videos
  for each row execute function public.brand_settings_touch();

alter table public.portfolio_videos enable row level security;

create policy "Published videos are public; admins also read drafts"
  on public.portfolio_videos for select
  to anon, authenticated
  using (published or (select public.is_admin()));

create policy "Admins can add videos"
  on public.portfolio_videos for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update videos"
  on public.portfolio_videos for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete videos"
  on public.portfolio_videos for delete
  to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Storage
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  52428800, -- 50 MB
  array['video/mp4', 'video/webm', 'image/jpeg']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins can read portfolio media objects"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'portfolio-media' and (select public.is_admin()));

create policy "Admins can upload portfolio media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'portfolio-media' and (select public.is_admin()));

create policy "Admins can delete portfolio media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'portfolio-media' and (select public.is_admin()));

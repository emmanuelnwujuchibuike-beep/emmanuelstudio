-- Part 11: project inquiries, hire requests, collaboration proposals,
-- improvement requests and commercial video bookings.
--
-- One table of inquiries for the five pathways (`kind`), with their own
-- details kept apart in `details`. It replaces Part 07's `product_enquiries`,
-- which was prepared for this but never used (no rows, no code).
--
-- Visitors never touch these tables directly: submissions go through server
-- actions that validate, rate-limit and write with the server key. RLS lets
-- only admins read or change anything. The database itself enforces slot
-- capacity, the booking state machine, the deposit gate and an audit trail.

drop table if exists public.product_enquiries;

-- ---- Settings: extend Part 10's single row, never a second one -----------------
alter table public.commercial_settings
  add column reservation_hours integer not null default 48 check (reservation_hours between 1 and 720),
  add column preview_watermark boolean not null default true;

-- ---- Inquiries ---------------------------------------------------------------------
create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^EC-[A-Z0-9]{6}$'),
  kind text not null check (kind in ('project', 'hire', 'collaboration', 'improvement', 'video')),
  status text not null default 'received'
    check (status in ('received', 'in_review', 'awaiting_customer', 'responded', 'accepted', 'declined', 'closed', 'archived')),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (char_length(phone) <= 40),
  organisation text check (char_length(organisation) <= 160),
  -- References into the catalogue (Part 07), hiring (Part 10) and services (Part 09).
  product_id uuid references public.products (id) on delete set null,
  selected_options uuid[] not null default '{}',
  hire_package_id uuid references public.hire_packages (id) on delete set null,
  engagement_type text references public.hire_engagement_types (id),
  service_slug text check (char_length(service_slug) <= 80),
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object' and octet_length(details::text) < 40000),
  budget_min numeric(12, 2) check (budget_min >= 0),
  budget_max numeric(12, 2) check (budget_max >= 0),
  currency char(3) check (currency = upper(currency)),
  -- What the visitor was shown, worked out on the server from the catalogue.
  price_snapshot jsonb,
  -- Retrieval without an account: only a hash of the secret is kept.
  access_token_hash text not null check (char_length(access_token_hash) = 64),
  access_expires_at timestamptz not null,
  idempotency_key uuid not null unique,
  source_ip_hash text check (char_length(source_ip_hash) = 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint budget_order check (budget_min is null or budget_max is null or budget_max >= budget_min),
  constraint budget_currency check ((budget_min is null and budget_max is null) or currency is not null)
);
create index inquiries_listing on public.inquiries (kind, status, created_at desc);
create index inquiries_email on public.inquiries (lower(email));
create index inquiries_throttle on public.inquiries (source_ip_hash, created_at desc);

-- ---- History: status changes, customer updates, private notes, emails -------------
create table public.inquiry_events (
  id bigint generated always as identity primary key,
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  kind text not null check (kind in ('status', 'note', 'update', 'email', 'payment', 'system')),
  visibility text not null default 'internal' check (visibility in ('internal', 'customer')),
  body text check (char_length(body) <= 4000),
  from_status text,
  to_status text,
  actor uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index inquiry_events_inquiry on public.inquiry_events (inquiry_id, created_at);

-- ---- Files: customer uploads, previews, final deliverables (private buckets) ------
create table public.inquiry_files (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  purpose text not null check (purpose in ('customer', 'preview', 'final')),
  bucket text not null check (bucket in ('inquiry-uploads', 'production-files')),
  path text not null unique check (path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,200}$'),
  name text not null check (char_length(name) between 1 and 200),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  mime text not null check (char_length(mime) <= 100),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);
create index inquiry_files_inquiry on public.inquiry_files (inquiry_id, purpose);

-- ---- Production slots and video bookings ------------------------------------------
create table public.production_slots (
  id uuid primary key default gen_random_uuid(),
  starts_on date not null,
  days integer not null default 7 check (days between 1 and 90),
  capacity integer not null default 1 check (capacity between 1 and 20),
  blocked boolean not null default false,
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create index production_slots_start on public.production_slots (starts_on);

create table public.video_bookings (
  inquiry_id uuid primary key references public.inquiries (id) on delete cascade,
  slot_id uuid references public.production_slots (id) on delete set null,
  state text not null default 'requested' check (state in (
    'requested', 'reserved', 'confirmed', 'preview_in_progress', 'preview_ready', 'changes_requested',
    'approved', 'declined', 'deposit_requested', 'deposit_verified', 'in_production', 'in_review',
    'balance_due', 'completed', 'cancelled')),
  reserved_until timestamptz,
  agreed_total numeric(12, 2) check (agreed_total > 0),
  currency char(3) check (currency = upper(currency)),
  -- Copied from commercial_settings by the database when the deposit is requested.
  deposit_percent numeric(5, 2) check (deposit_percent between 0 and 100),
  deposit_amount numeric(12, 2) check (deposit_amount >= 0),
  revision_rounds integer check (revision_rounds between 0 and 20),
  payment_terms text check (char_length(payment_terms) <= 1200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint total_currency check (agreed_total is null or currency is not null)
);
create index video_bookings_slot on public.video_bookings (slot_id, state);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  kind text not null check (kind in ('deposit', 'balance')),
  amount numeric(12, 2) not null check (amount > 0),
  currency char(3) not null check (currency = upper(currency)),
  reference text check (char_length(reference) <= 120),
  method text not null default 'manual' check (method in ('manual')),
  status text not null default 'recorded' check (status in ('recorded', 'verified', 'rejected')),
  note text check (char_length(note) <= 600),
  recorded_at timestamptz not null default now(),
  recorded_by uuid references auth.users (id) on delete set null,
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  constraint verified_has_verifier check (status <> 'verified' or (verified_at is not null and verified_by is not null))
);
create index payments_inquiry on public.payments (inquiry_id, kind, status);

-- ---- Touch triggers (Part 03 helper) ------------------------------------------------
create trigger inquiries_touch before update on public.inquiries
  for each row execute function public.brand_settings_touch();
create trigger production_slots_touch before update on public.production_slots
  for each row execute function public.brand_settings_touch();
create trigger video_bookings_touch before update on public.video_bookings
  for each row execute function public.brand_settings_touch();

-- ---- Booking rules, enforced by the database ---------------------------------------

/** Does a booking in this state hold a place in its slot? */
create function public.booking_holds(state text, reserved_until timestamptz)
returns boolean language sql stable set search_path = '' as $$
  select state in ('confirmed', 'preview_in_progress', 'preview_ready', 'changes_requested', 'approved',
                   'deposit_requested', 'deposit_verified', 'in_production', 'in_review', 'balance_due')
      or (state = 'reserved' and reserved_until is not null and reserved_until > now());
$$;

create function public.video_bookings_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  s public.production_slots;
  taken integer;
  paid numeric;
  allowed text[];
begin
  -- 1. The state machine: only these moves exist.
  if tg_op = 'INSERT' then
    if new.state not in ('requested', 'reserved') then
      raise exception 'A booking starts as requested or reserved' using errcode = 'P0001';
    end if;
  elsif new.state is distinct from old.state then
    allowed := case old.state
      when 'requested' then array['reserved', 'confirmed', 'cancelled']
      when 'reserved' then array['requested', 'confirmed', 'cancelled']
      when 'confirmed' then array['requested', 'preview_in_progress', 'cancelled']
      when 'preview_in_progress' then array['preview_ready', 'cancelled']
      when 'preview_ready' then array['approved', 'changes_requested', 'declined', 'preview_in_progress']
      when 'changes_requested' then array['preview_in_progress', 'cancelled']
      when 'approved' then array['deposit_requested', 'cancelled']
      when 'deposit_requested' then array['deposit_verified', 'cancelled']
      when 'deposit_verified' then array['in_production']
      when 'in_production' then array['in_review']
      when 'in_review' then array['in_production', 'balance_due']
      when 'balance_due' then array['completed']
      else array[]::text[]
    end;
    if not new.state = any (allowed) then
      raise exception 'A booking cannot move from % to %', old.state, new.state using errcode = 'P0001';
    end if;
  end if;

  -- 2. Gates on particular moves.
  if new.state = 'reserved' and (tg_op = 'INSERT' or old.state is distinct from 'reserved') then
    new.reserved_until := now() + make_interval(hours => (select reservation_hours from public.commercial_settings where id = 1));
  end if;
  if new.state = 'preview_ready' and (tg_op = 'INSERT' or old.state is distinct from 'preview_ready') then
    if not exists (select 1 from public.inquiry_files f where f.inquiry_id = new.inquiry_id and f.purpose = 'preview') then
      raise exception 'Upload a preview before marking it ready' using errcode = 'P0001';
    end if;
  end if;
  if new.state = 'deposit_requested' and old.state is distinct from 'deposit_requested' then
    if new.agreed_total is null then
      raise exception 'Set the agreed total before requesting a deposit' using errcode = 'P0001';
    end if;
    -- The deposit always comes from the configured setting, whatever was sent.
    new.deposit_percent := (select default_deposit_percent from public.commercial_settings where id = 1);
    new.deposit_amount := round(new.agreed_total * new.deposit_percent / 100, 2);
  elsif tg_op = 'UPDATE' then
    -- The deposit figures are only ever set by the line above, never by hand.
    new.deposit_percent := old.deposit_percent;
    new.deposit_amount := old.deposit_amount;
  else
    new.deposit_percent := null;
    new.deposit_amount := null;
  end if;
  if tg_op = 'UPDATE' and old.state in ('deposit_requested', 'deposit_verified', 'in_production', 'in_review', 'balance_due', 'completed')
     and (new.agreed_total is distinct from old.agreed_total or new.currency is distinct from old.currency) then
    raise exception 'The agreed total is fixed once a deposit has been requested' using errcode = 'P0001';
  end if;
  if new.state = 'deposit_verified' and old.state is distinct from 'deposit_verified' then
    select coalesce(sum(amount), 0) into paid from public.payments p
      where p.inquiry_id = new.inquiry_id and p.kind = 'deposit' and p.status = 'verified' and p.currency = new.currency;
    if paid < new.deposit_amount then
      raise exception 'The deposit has not been verified in full' using errcode = 'P0001';
    end if;
  end if;
  if new.state = 'completed' and old.state is distinct from 'completed' then
    select coalesce(sum(amount), 0) into paid from public.payments p
      where p.inquiry_id = new.inquiry_id and p.status = 'verified' and p.currency = new.currency;
    if paid < new.agreed_total then
      raise exception 'The balance has not been verified in full' using errcode = 'P0001';
    end if;
  end if;

  -- 3. Capacity: lock the slot, count who holds it, refuse if full or blocked.
  if new.slot_id is not null
     and public.booking_holds(new.state, new.reserved_until)
     and (tg_op = 'INSERT' or new.slot_id is distinct from old.slot_id or not public.booking_holds(old.state, old.reserved_until)) then
    select * into s from public.production_slots where id = new.slot_id for update;
    if s.blocked then
      raise exception 'slot_unavailable: that slot is closed' using errcode = 'P0001';
    end if;
    select count(*) into taken from public.video_bookings b
      where b.slot_id = new.slot_id and b.inquiry_id <> new.inquiry_id and public.booking_holds(b.state, b.reserved_until);
    if taken >= s.capacity then
      raise exception 'slot_unavailable: that slot is full' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;

create trigger video_bookings_guard before insert or update on public.video_bookings
  for each row execute function public.video_bookings_guard();

/** Every booking move is written to the history, whoever made it. */
create function public.video_bookings_history()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.state is distinct from old.state or new.slot_id is distinct from old.slot_id then
    insert into public.inquiry_events (inquiry_id, kind, visibility, from_status, to_status, actor)
    values (new.inquiry_id, 'status', 'customer', case when tg_op = 'UPDATE' then old.state end, new.state, new.updated_by);
  end if;
  return new;
end $$;
create trigger video_bookings_history after insert or update on public.video_bookings
  for each row execute function public.video_bookings_history();

create function public.inquiries_history()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    insert into public.inquiry_events (inquiry_id, kind, visibility, from_status, to_status, actor)
    values (new.id, 'status', 'customer', old.status, new.status, new.updated_by);
  end if;
  return new;
end $$;
create trigger inquiries_history after update on public.inquiries
  for each row execute function public.inquiries_history();

/** Payments: verifying needs a verifier; a verified payment is never edited again. */
create function public.payments_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.status = 'verified' then
    raise exception 'A verified payment cannot be changed' using errcode = 'P0001';
  end if;
  if new.status = 'verified' and (tg_op = 'INSERT' or old.status <> 'verified') then
    new.verified_at := now();
    if new.verified_by is null then
      raise exception 'Verifying a payment needs the admin who verified it' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger payments_guard before insert or update on public.payments
  for each row execute function public.payments_guard();

revoke execute on function public.video_bookings_guard(), public.video_bookings_history(), public.inquiries_history(), public.payments_guard() from public, anon, authenticated;

-- ---- Row level security: admins only ------------------------------------------------
alter table public.inquiries enable row level security;
alter table public.inquiry_events enable row level security;
alter table public.inquiry_files enable row level security;
alter table public.production_slots enable row level security;
alter table public.video_bookings enable row level security;
alter table public.payments enable row level security;

create policy "Only admins read inquiries" on public.inquiries for select to authenticated using ((select public.is_admin()));
create policy "Only admins change inquiries" on public.inquiries for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Only admins remove inquiries" on public.inquiries for delete to authenticated using ((select public.is_admin()));

create policy "Only admins read history" on public.inquiry_events for select to authenticated using ((select public.is_admin()));
create policy "Only admins add history" on public.inquiry_events for insert to authenticated with check ((select public.is_admin()));

create policy "Only admins read files" on public.inquiry_files for select to authenticated using ((select public.is_admin()));
create policy "Only admins add files" on public.inquiry_files for insert to authenticated with check ((select public.is_admin()));
create policy "Only admins remove files" on public.inquiry_files for delete to authenticated using ((select public.is_admin()));

create policy "Only admins read slots" on public.production_slots for select to authenticated using ((select public.is_admin()));
create policy "Only admins add slots" on public.production_slots for insert to authenticated with check ((select public.is_admin()));
create policy "Only admins change slots" on public.production_slots for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Only admins remove slots" on public.production_slots for delete to authenticated using ((select public.is_admin()));

create policy "Only admins read bookings" on public.video_bookings for select to authenticated using ((select public.is_admin()));
create policy "Only admins change bookings" on public.video_bookings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Only admins read payments" on public.payments for select to authenticated using ((select public.is_admin()));
create policy "Only admins record payments" on public.payments for insert to authenticated with check ((select public.is_admin()));
create policy "Only admins change payments" on public.payments for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.inquiries, public.inquiry_events, public.inquiry_files, public.production_slots, public.video_bookings, public.payments from anon;
grant select, update, delete on public.inquiries to authenticated;
grant select, insert on public.inquiry_events to authenticated;
grant select, insert, delete on public.inquiry_files to authenticated;
grant select, insert, update, delete on public.production_slots to authenticated;
grant select, update on public.video_bookings to authenticated;
grant select, insert, update on public.payments to authenticated;

-- ---- Private storage -------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('inquiry-uploads', 'inquiry-uploads', false, 15728640,
   array['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/plain', 'video/mp4', 'video/quicktime']),
  ('production-files', 'production-files', false, 52428800,
   array['video/mp4', 'video/quicktime', 'video/webm', 'image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'application/zip'])
on conflict (id) do nothing;

create policy "Admins read private inquiry files" on storage.objects for select to authenticated
  using (bucket_id in ('inquiry-uploads', 'production-files') and (select public.is_admin()));
create policy "Admins add private inquiry files" on storage.objects for insert to authenticated
  with check (bucket_id in ('inquiry-uploads', 'production-files') and (select public.is_admin()));
create policy "Admins remove private inquiry files" on storage.objects for delete to authenticated
  using (bucket_id in ('inquiry-uploads', 'production-files') and (select public.is_admin()));

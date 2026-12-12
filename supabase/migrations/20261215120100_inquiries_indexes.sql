-- Part 11 follow-up: index every foreign key (database advisor 0001), and match
-- the per-address rate limit, which compares the stored lower-case email as is.
drop index if exists public.inquiries_email;
create index inquiries_email on public.inquiries (email, created_at desc);
create index inquiries_product_idx on public.inquiries (product_id);
create index inquiries_hire_package_idx on public.inquiries (hire_package_id);
create index inquiries_engagement_type_idx on public.inquiries (engagement_type);
create index inquiries_updated_by_idx on public.inquiries (updated_by);
create index inquiry_events_actor_idx on public.inquiry_events (actor);
create index inquiry_files_created_by_idx on public.inquiry_files (created_by);
create index payments_recorded_by_idx on public.payments (recorded_by);
create index payments_verified_by_idx on public.payments (verified_by);
create index production_slots_updated_by_idx on public.production_slots (updated_by);
create index video_bookings_updated_by_idx on public.video_bookings (updated_by);

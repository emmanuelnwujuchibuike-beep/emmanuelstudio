-- =============================================================================
-- Part 07: the FrenzSave promotion's real placement and audience figure
--
-- Given by the owner of FrenzSave on 11 December 2026:
--   * placement: FrenzSave's self-serve "All slots" package (its ad platform's
--     `all_slots` placement): every ad slot except the top banner, rotating
--     with the other ads in each. Wording follows FrenzSave's own description.
--   * audience: 300k global monthly users, verified 2026-12-11.
-- Re-running is safe.
-- =============================================================================

insert into public.promotion_placements (slug, name, description, formats, operational, sort_order)
values (
  'all-slots',
  'All slots',
  'Every ad slot across FrenzSave except the top banner, rotating with the other ads in each.',
  array['Image', 'Video (a video of 15 seconds or less also runs as a reward video)'],
  true,
  10
)
on conflict (slug) do nothing;

insert into public.promotion_config_placements (config_id, placement_id)
select pc.id, pl.id
from public.promotion_configs pc
join public.package_components c on c.id = pc.component_id
join public.products p on p.id = c.package_id
cross join public.promotion_placements pl
where p.slug = 'website-videos-promotion' and pl.slug = 'all-slots'
on conflict do nothing;

update public.package_components c
set specification = '[{"label":"Duration","value":"7 days"},{"label":"Placement","value":"All slots: every FrenzSave ad slot except the top banner, rotating with other ads"},{"label":"What it is","value":"Exposure to the FrenzSave audience, not guaranteed customers"}]'
from public.products p
where p.id = c.package_id and p.slug = 'website-videos-promotion' and c.category = 'promotion';

insert into public.audience_stats (platform, label, value, source, verified_on, approved, sort_order)
select 'frenzsave', 'Global monthly users', '300k', 'FrenzSave owner', date '2026-12-11', true, 10
where not exists (select 1 from public.audience_stats where platform = 'frenzsave' and label = 'Global monthly users');

-- =============================================================================
-- Part 07: the catalogue's first offerings
--
-- Adds categories, eight offerings and three bundles, including the featured
-- Website + three commercial videos + seven-day FrenzSave promotion package.
--
-- Deliberately left out, for the admin to set (Part 12):
--   * every price: each offering is a custom quote or enquiry until priced
--   * FrenzSave placements: only real, operational ones may be added
--   * audience figures: none are shown until verified and approved
-- Re-running is safe: rows are matched on their slug.
-- =============================================================================

insert into public.product_categories (slug, name, description, sort_order, published) values
  ('websites', 'Websites', 'Business, portfolio and landing-page websites.', 10, true),
  ('web-applications', 'Web applications', 'Platforms, dashboards and custom tools.', 20, true),
  ('ecommerce', 'E-commerce', 'Online stores and product catalogues.', 30, true),
  ('motion-graphics', 'Commercial motion graphics', 'Promotional films and product videos.', 40, true),
  ('branding', 'Branding and presentation', 'Identity and digital presentation.', 50, true),
  ('upgrades', 'Upgrades', 'Improving what you already have.', 60, true),
  ('support', 'Maintenance and support', 'Looking after it once it is live.', 70, true),
  ('custom', 'Custom solutions', 'Anything that does not fit a box.', 80, true),
  ('bundles', 'Bundles', 'Several services planned as one project.', 5, true)
on conflict (slug) do nothing;

do $$
declare
  cat  jsonb := (select jsonb_object_agg(slug, id) from public.product_categories);
  video_id uuid;
  bundle_id uuid;
  web_part uuid;
  video_part uuid;
  promo_part uuid;
  pid uuid;
begin
  -- ---- Single offerings ------------------------------------------------------
  insert into public.products (slug, kind, offering_type, category_id, name, tagline, summary, description,
    included, deliverables, exclusions, process, faqs, timeline, example_slugs, cover_key, enquiry_fields,
    availability, featured, recommended, sort_order, published)
  values
  ('website-development', 'product', 'website', (cat->>'websites')::uuid,
   'Website development', 'A fast, considered website, built to be found.',
   'A business, portfolio or campaign website designed and built from scratch, responsive from phones to large screens.',
   'Each website is designed around what visitors need to do, then built for speed and accessibility. The scope, number of pages and features are agreed in writing before work starts.',
   array['Design and build of the agreed pages', 'Responsive layouts from 320 px phones to large screens', 'Technical SEO basics: titles, descriptions, sitemap and share images', 'Accessibility and performance checks before launch'],
   array['The live website', 'Source code, or access to the platform it runs on', 'A short guide to updating content'],
   array['Copywriting and photography unless agreed', 'Third-party fees such as hosting, domains and paid plugins'],
   '[{"title":"Brief","text":"We agree goals, pages, features and timeline in writing."},{"title":"Design","text":"Layouts and visual direction for review."},{"title":"Build","text":"Development, content entry and testing on real devices."},{"title":"Launch","text":"Go live, with checks on speed, accessibility and search basics."}]',
   '[{"question":"How many pages are included?","answer":"The number of pages is agreed in your quotation. Nothing is promised as unlimited."},{"question":"Do you arrange hosting and the domain?","answer":"Yes, with you. Hosting and domain fees are paid to those providers and are not part of the build price."}]',
   'Confirmed after the brief', array['rodo', 'clothing-store'], 'rodo-site',
   array['business_name', 'business_type', 'website_requirements', 'existing_website', 'special_requirements'],
   'enquiry', false, true, 10, true),

  ('web-application-development', 'product', 'web-application', (cat->>'web-applications')::uuid,
   'Web application development', 'Tools and platforms that run part of a business.',
   'Custom web applications, dashboards and SaaS platforms, from first plan to a working product.',
   'For work that needs accounts, data and logic: booking systems, internal tools, client portals and products of your own. Scoped in stages so each part is usable as soon as it is done.',
   array['Technical plan and architecture', 'Interface design', 'Development and testing', 'Deployment'],
   array['The working application', 'Source code and documentation'],
   array['Third-party service fees', 'Ongoing support unless a maintenance plan is added'],
   '[{"title":"Plan","text":"Requirements, data and the first release are agreed."},{"title":"Design","text":"Screens for the main tasks."},{"title":"Build","text":"In stages, each one reviewed."},{"title":"Release","text":"Deployment and handover."}]',
   '[]', 'Confirmed after planning', array['booking-app', 'operations-dashboard'], null,
   array['business_name', 'business_type', 'special_requirements'],
   'enquiry', false, false, 20, true),

  ('ecommerce-solutions', 'product', 'ecommerce', (cat->>'ecommerce')::uuid,
   'E-commerce solutions', 'A store that is pleasant to buy from.',
   'Online stores and product catalogues with payments, built around how your customers shop.',
   'From a small catalogue to a full store: product pages, cart, checkout through a payment provider you choose, and the tools to manage orders.',
   array['Store design and build', 'Product catalogue set-up', 'Checkout through your chosen payment provider', 'Order management set-up'],
   array['The live store', 'A guide to adding products and handling orders'],
   array['Payment provider and platform fees', 'Product photography unless agreed'],
   '[]', '[]', 'Confirmed after the brief', array['online-storefront', 'clothing-store'], 'clothing-store',
   array['business_name', 'business_type', 'website_requirements', 'existing_website'],
   'enquiry', false, false, 30, true),

  ('commercial-video', 'product', 'motion-graphics', (cat->>'motion-graphics')::uuid,
   'Commercial motion graphics', 'Short films that make people want what you sell.',
   'Promotional films, product videos and brand advertisements, made in-house with motion graphics, 3D and sound design.',
   'Each film is planned from a written brief, previewed before main production, and delivered in the sizes you need. Production follows the studio''s motion graphics workflow: a preview first, then main production after the agreed deposit.',
   array['Creative direction and script', 'Motion graphics and 3D', 'Music and recorded sound effects', 'A preview before main production'],
   array['Final films in the agreed formats and sizes'],
   array['Paid voice talent or stock footage unless agreed'],
   '[{"title":"Brief","text":"Goals, audience, length and formats."},{"title":"Preview","text":"An early cut to approve before main production."},{"title":"Production","text":"Begins after the agreed deposit is paid."},{"title":"Delivery","text":"Final files, after the agreed revisions."}]',
   '[{"question":"Is the preview the final film?","answer":"No. The preview shows the direction; the final film is produced after you approve it and the deposit is paid."}]',
   'Confirmed after the brief', array['hushless', 'rodo', 'frenzsave-promo'], 'hushless-cover',
   array['business_name', 'video_concepts', 'brand_assets', 'target_audience'],
   'enquiry', false, true, 40, true),

  ('brand-presentation', 'product', 'branding', (cat->>'branding')::uuid,
   'Branding and digital presentation', 'How a business looks wherever people meet it.',
   'Logos, colours, type and the digital material that carries them: pitch decks, social templates and launch assets.',
   'A visual identity, or a refresh of one, with the files and guidance to use it consistently.',
   array['Identity direction', 'Logo and colour system', 'Templates for the agreed formats'],
   array['Logo files', 'A short brand guide', 'Editable templates'],
   array['Printing and production costs'],
   '[]', '[]', 'Confirmed after the brief', array[]::text[], 'rodo-logo',
   array['business_name', 'business_type', 'brand_assets'],
   'enquiry', false, false, 50, true),

  ('website-upgrade', 'product', 'upgrade', (cat->>'upgrades')::uuid,
   'Website and application upgrades', 'Make what you have faster, clearer and more capable.',
   'Redesigns, new features, integrations and performance work on an existing website or application.',
   'Starts with a review of what exists, then a written list of improvements to choose from.',
   array['Review of the current site or app', 'The agreed improvements', 'Testing before release'],
   array['The improved site or application', 'A summary of what changed'],
   array['Work outside the agreed list'],
   '[]', '[]', 'Confirmed after the review', array[]::text[], null,
   array['business_name', 'existing_website', 'website_requirements'],
   'enquiry', false, false, 60, true),

  ('maintenance-support', 'product', 'maintenance', (cat->>'support')::uuid,
   'Maintenance and support', 'Someone looking after it, every month.',
   'Updates, security fixes, monitoring and small changes for a website or application, on a monthly plan.',
   'A monthly plan with an agreed allowance of time, so problems are fixed before visitors notice them.',
   array['Security and dependency updates', 'Monitoring and bug fixes', 'Small content and feature changes within the allowance'],
   array['A short monthly summary'],
   array['New features beyond the monthly allowance'],
   '[]', '[]', 'Monthly', array[]::text[], null,
   array['business_name', 'existing_website'],
   'enquiry', false, false, 70, true),

  ('custom-digital-solution', 'product', 'custom', (cat->>'custom')::uuid,
   'Custom digital solutions', 'For the project that does not fit a box.',
   'Tell me what you need. If it is digital and buildable, we will scope it together.',
   null,
   array['A scoping conversation', 'A written proposal'],
   array['As agreed in the proposal'],
   array[]::text[],
   '[]', '[]', null, array[]::text[], null,
   array['business_name', 'special_requirements'],
   'enquiry', false, false, 80, true)
  on conflict (slug) do nothing;

  select id into video_id from public.products where slug = 'commercial-video';

  -- Prices: none yet. Each offering is a quote until the admin sets a price.
  insert into public.product_pricing (product_id, model, note)
  select id,
         case when slug = 'maintenance-support' then 'monthly'
              when slug = 'custom-digital-solution' then 'enquiry-only'
              else 'custom-quote' end,
         null
  from public.products
  where slug in ('website-development', 'web-application-development', 'ecommerce-solutions', 'commercial-video',
                 'brand-presentation', 'website-upgrade', 'maintenance-support', 'custom-digital-solution')
  on conflict (product_id) do nothing;

  -- ---- The featured bundle ---------------------------------------------------
  if not exists (select 1 from public.products where slug = 'website-videos-promotion') then
    insert into public.products (slug, kind, offering_type, category_id, name, tagline, summary, description,
      included, deliverables, exclusions, process, faqs, timeline, payment_terms, example_slugs, cover_key,
      enquiry_fields, availability, featured, recommended, sort_order, published)
    values (
      'website-videos-promotion', 'bundle', 'bundle', (cat->>'bundles')::uuid,
      'Website, three commercial videos and a week on FrenzSave',
      'Build your website. Create your ads. Reach an audience.',
      'A new website, three commercial motion graphics videos to promote it, and seven days of promotion to the FrenzSave audience, planned as one project.',
      'Most launches need three things at once: somewhere to send people, something that makes them want to go, and an audience to show it to. This package plans all three together, so the website, the videos and the campaign share one message and one timeline. The promotion is exposure to the FrenzSave audience; it is not a promise of a set number of views, clicks or sales.',
      array['A website built to the agreed scope', 'Three commercial motion graphics videos', 'Seven days of promotion on FrenzSave'],
      array['The live website', 'Three finished videos in the agreed formats', 'The promotional campaign on FrenzSave'],
      array['Hosting, domain and other third-party fees', 'Paid voice talent or stock footage unless agreed', 'Guaranteed views, clicks, leads or sales'],
      '[{"title":"One brief","text":"Website, videos and campaign planned together."},{"title":"Website","text":"Designed and built to the agreed scope."},{"title":"Videos","text":"Three films, each previewed before main production."},{"title":"Promotion","text":"Seven days on FrenzSave once the videos are approved."}]',
      '[{"question":"Does the promotion guarantee customers?","answer":"No. It is seven days of exposure to the FrenzSave audience. Results depend on your offer and creative, and no number of views, clicks or sales is promised."},{"question":"Can I book it straight away?","answer":"Not yet online. Send an enquiry and you will receive a written quotation with the scope, price and dates."},{"question":"Can I change the number of videos?","answer":"Yes. Extra videos can be added as an option, priced in your quotation."}]',
      'Confirmed in your quotation',
      'Agreed in your quotation. Video production follows the studio''s motion graphics terms: a preview first, and a deposit (60% by default) before main production.',
      array['hushless', 'rodo', 'frenzsave-promo'], 'rodo-cover',
      array['business_name', 'business_type', 'website_requirements', 'existing_website', 'video_concepts',
            'brand_assets', 'campaign_period', 'target_audience', 'special_requirements'],
      'enquiry', true, true, 1, true)
    returning id into bundle_id;

    insert into public.product_pricing (product_id, model) values (bundle_id, 'custom-quote');

    insert into public.package_components (package_id, sort_order, category, name, description, quantity, specification, inclusion)
    values (bundle_id, 10, 'website', 'Website development',
      'A website designed and built to the scope agreed in your quotation.', 1,
      '[{"label":"Website type","value":"Business, portfolio or campaign website"},{"label":"Pages","value":"Agreed in your quotation"},{"label":"Responsive design","value":"From 320 px phones to large screens"},{"label":"Features and integrations","value":"Listed in your quotation"},{"label":"Content management","value":"If included in your quotation"},{"label":"SEO","value":"Titles, descriptions, sitemap and share images"},{"label":"Hosting and domain","value":"Arranged with you; provider fees are separate"},{"label":"Maintenance","value":"Available as an option"}]',
      'included')
    returning id into web_part;

    insert into public.package_components (package_id, sort_order, category, name, description, quantity, specification, inclusion, linked_product_id, depends_on)
    values (bundle_id, 20, 'motion-graphics', 'Commercial motion graphics videos',
      'Three promotional films, made through the studio''s motion graphics service.', 3,
      '[{"label":"Duration","value":"Up to 45 seconds each"},{"label":"Aspect ratio","value":"16:9, with 9:16 or 1:1 cuts on request"},{"label":"Resolution","value":"1920 × 1080"},{"label":"Script","value":"Included"},{"label":"Voiceover","value":"On request"},{"label":"Music and sound","value":"Licensed music and recorded sound effects"},{"label":"Revisions","value":"Agreed in your quotation"},{"label":"Delivery","value":"MP4 files"},{"label":"Extra videos","value":"Available as an option"}]',
      'included', video_id, null)
    returning id into video_part;

    insert into public.package_components (package_id, sort_order, category, name, description, quantity, specification, inclusion, depends_on)
    values (bundle_id, 30, 'promotion', 'Seven days of FrenzSave promotion',
      'Your videos shown to the FrenzSave audience for one week, once they are approved.', 1,
      '[{"label":"Duration","value":"7 days"},{"label":"What it is","value":"Exposure to the FrenzSave audience, not guaranteed customers"}]',
      'included', null)
    returning id into promo_part;
    update public.package_components set depends_on = video_part where id = promo_part;

    insert into public.promotion_configs (component_id, duration_days, formats, submission_requirements, approval_process, reporting, status)
    values (promo_part, 7,
      array['The three commercial videos from this package'],
      array['The approved final videos', 'The link visitors should be sent to', 'Your preferred campaign week'],
      'Each video is reviewed before it runs. Anything outside FrenzSave''s content rules is returned for changes.',
      'Whether a campaign report is available is confirmed when the campaign is scheduled.',
      'draft');

    insert into public.package_components (package_id, sort_order, category, name, description, quantity, inclusion, linked_product_id)
    values
      (bundle_id, 40, 'motion-graphics', 'An extra commercial video', 'One more film in the same style.', 1, 'optional', video_id),
      (bundle_id, 50, 'maintenance', 'Website maintenance', 'Monthly updates and fixes after launch.', 1, 'optional', null);
  end if;

  -- ---- Two more bundles, showing the same parts reused ------------------------
  if not exists (select 1 from public.products where slug = 'website-and-commercial-video') then
    insert into public.products (slug, kind, offering_type, category_id, name, tagline, summary, included,
      example_slugs, cover_key, enquiry_fields, availability, sort_order, published)
    values ('website-and-commercial-video', 'bundle', 'bundle', (cat->>'bundles')::uuid,
      'Website and commercial video', 'A new website with a film to launch it.',
      'A website built to the agreed scope and one commercial video to promote it.',
      array['A website built to the agreed scope', 'One commercial motion graphics video'],
      array['rodo'], 'rodo-table',
      array['business_name', 'website_requirements', 'video_concepts', 'brand_assets'],
      'enquiry', 20, true)
    returning id into pid;
    insert into public.product_pricing (product_id, model) values (pid, 'custom-quote');
    insert into public.package_components (package_id, sort_order, category, name, quantity, inclusion, linked_product_id) values
      (pid, 10, 'website', 'Website development', 1, 'included', null),
      (pid, 20, 'motion-graphics', 'Commercial motion graphics video', 1, 'included', video_id);
  end if;

  if not exists (select 1 from public.products where slug = 'application-and-maintenance') then
    insert into public.products (slug, kind, offering_type, category_id, name, tagline, summary, included,
      example_slugs, enquiry_fields, availability, sort_order, published)
    values ('application-and-maintenance', 'bundle', 'bundle', (cat->>'bundles')::uuid,
      'Application and maintenance', 'Build it, then keep it running.',
      'A web application built in stages, with a maintenance plan from the day it goes live.',
      array['A web application built to the agreed plan', 'A monthly maintenance plan after launch'],
      array['booking-app', 'operations-dashboard'],
      array['business_name', 'business_type', 'special_requirements'],
      'enquiry', 30, true)
    returning id into pid;
    insert into public.product_pricing (product_id, model) values (pid, 'custom-quote');
    insert into public.package_components (package_id, sort_order, category, name, quantity, inclusion) values
      (pid, 10, 'web-application', 'Web application development', 1, 'included'),
      (pid, 20, 'maintenance', 'Maintenance plan', 1, 'included');
  end if;
end;
$$;

# Emmanuel Chris — Build Report

Project: Premium technology portfolio & consultancy platform
Process: 18 controlled stages. Each is finished, verified and reported before the next begins.
Last updated: 2026-12-11

> Updated at the end of every part. Each part follows the template at the bottom of this file.

> Standing requirement for Parts 05, 06, 08–13, 15 and 17: [commercial motion graphics](MOTION_GRAPHICS.md).

## Stage tracker

| Part | Title                                            | Status      | Completed  |
|------|--------------------------------------------------|-------------|------------|
| 01   | Project foundation, architecture & design system | ✅ Complete  | 2026-12-05 |
| 02   | Dynamic brand identity & brand management        | ✅ Complete  | 2026-12-06 |
| 03   | Global navigation, page transitions & layout     | ✅ Complete  | 2026-12-06 |
| 04   | Signature 3D hero & cinematic visual experience  | ✅ Complete  | 2026-12-06 |
| 05   | Complete homepage                                | ✅ Complete  | 2026-12-11 |
| 06   | Featured work & interactive portfolio            | ✅ Complete  | 2026-12-11 |
| 07   | Product catalogue & commercial packages          | 🔍 In review | 2026-12-11 |
| 08   | Project detail experiences, case studies & previews | ✅ Complete  | 2026-12-11 |
| 09   | Services & capabilities                          | ✅ Complete  | 2026-12-11 |
| 10   | Packages, pricing & engagement options           | 🔍 In review | 2026-12-11 |
| 11   | (awaiting brief)                                 | ⏳ Pending   |            |
| 12   | (awaiting brief)                                 | ⏳ Pending   |            |
| 13   | (awaiting brief)                                 | ⏳ Pending   |            |
| 14   | (awaiting brief)                                 | ⏳ Pending   |            |
| 15   | (awaiting brief)                                 | ⏳ Pending   |            |
| 16   | (awaiting brief)                                 | ⏳ Pending   |            |
| 17   | (awaiting brief)                                 | ⏳ Pending   |            |
| 18   | (awaiting brief)                                 | ⏳ Pending   |            |

## Open issues (all parts)

| #  | Issue | Raised | Planned fix |
|----|-------|--------|-------------|
| 1  | Speed targets: **LCP and CLS measured in Part 04** (home: LCP ≈0.2 s desktop / ≈0.5–0.65 s throttled mobile, CLS 0). INP and real-device (iPhone/Android) numbers not yet measured | Part 01 | Real-device pass and field data (e.g. Vercel Speed Insights) after deployment |
| 2  | npm warns that ESLint 10 is outside `eslint-plugin-react`'s declared range; lint works fine | Part 01 | Clears when the plugin updates; ESLint 9 is end-of-life |
| 3  | "THREE.Clock deprecated" console warning from inside React Three Fiber. Still present in R3F 9.8.2 (latest stable, checked 2026-12-06); now appears on the homepage. Harmless; the test scripts ignore this one exact message | Part 01 | Clears when R3F switches to THREE.Timer (v10) |
| 4  | Full Content-Security-Policy not yet set | Part 01 | Once external sources (storage, analytics) are final |
| 5  | ~~`/admin`~~ protected in Part 02; `/client` still has no login protection | Part 01 | Client authentication stage |
| 6  | `/foundation` preview page is temporary | Part 01 | Remove before launch |
| 7  | ~~Intermittent browser-test sign-in failure~~ **Resolved 2026-12-06.** Two causes, see Part 02 "Follow-up verification" | Part 02 | Done |
| 8  | Editing `brand_settings` directly in the database doesn't refresh a *running* site until the daily cache expires (publishing from the admin refreshes immediately). Since Part 03, a new build/deploy does pick the change up | Part 02 | Always publish from the admin; optionally add a "refresh cache" button |
| 9  | Images that are replaced or removed stay in storage (unused files build up) | Part 02 | Clean-up job or delete-on-replace in a later part |
| 10 | Public sign-ups are **on** (confirmed: `disable_signup: false`). New accounts need email confirmation and get no admin rights, but there's no reason to allow them | Part 02 | Owner: turn off "Allow new users to sign up" in Authentication → Sign In / Providers |
| 11 | ~~Supabase advisors not run~~ **Resolved 2026-12-06.** Run via the Supabase tool and `npm run db:advisors`; everything fixable was fixed | Part 02 | Done |
| 12 | The database password was shared in chat | Part 02 | Owner: reset it in Project Settings → Database, then update `SUPABASE_DB_URL` in `.env.local` |
| 13 | Supabase "Leaked password protection" is off (checks new passwords against known breaches) | Part 02 | Owner: Authentication → Policies / Password settings → enable. This may need a paid plan |
| 14 | Mobile menu, safe areas and transitions were tested in Chrome with emulated phones and notch; not yet on a real iPhone (Safari) or as an installed home-screen app. No web app manifest exists yet | Part 03 | Real-device pass before launch; manifest in a later stage |
| 15 | Page transitions animate only in browsers with View Transitions support; others swap pages instantly (by design). Back/Forward never animate (by design, keeps scroll restoration exact) | Part 03 | None needed |
| 16 | Footer "Services" and "Projects" columns link to section pages until the catalogues exist | Part 03 | Replace with real items when those stages are built |
| 17 | `/privacy` and `/terms` are placeholders (noindex) with no policy text | Part 03 | Real legal content before launch |
| 18 | The 3D hero was tested in Chrome (Windows, Intel HD 620 GPU, real WebGL) only. Not yet on Safari/iOS, Firefox or Android hardware. Pointer tilt and return-to-rest were checked visually and in code review, not by an automated assertion | Part 04 | Real-device pass before launch |
| 19 | The hero headline lives in `src/features/home/hero/hero-content.ts`: the brand schema has no headline field, so it can't be edited in the admin yet | Part 04 | Add a headline field to brand settings (or a homepage content editor) in a later stage |
| 20 | ~~One-off main-thread freeze when the 3D scene starts~~ **Fixed 2026-12-11**: the scene runs in a background worker and no longer blocks the page | Part 04 | Closed |
| 21 | The poster is a fixed render of the sculpture. If the scene changes it must be re-captured (`npm run hero:poster` against a running server) | Part 04 | Run after any sculpture change |
| 22 | Homepage Lighthouse performance is 95 to 99 on desktop and 80 to 86 on mobile (was 72–82 and 64–71). What remains on mobile is mostly React/Next start-up and first layout under 4x CPU slowdown | Part 05 | Re-measure on the deployed site and real phones |
| 23 | `test:brand` and `test:brand:e2e` write a temporary identity to the real database, which the deployed site now reads | Part 05 | Point them at a separate Supabase project or branch before running them again |
| 24 | Homepage projects are labelled demonstrations; the four inquiry pages have no forms | Part 05 | Parts 06 onward |
| 25 | No catalogue prices are set: every offering shows "Custom quote" / "On enquiry" until the owner sets one | Part 07 | Owner, through the admin (Part 12) or the database |
| 26 | The first visit to an unknown /products/… or /work/… address answers 200 (marked noindex, shows "not found"); repeat visits answer 404. Documented Next.js 16.5 behaviour with Cache Components | Part 07 | None needed; revisit if Next adds a blocking not-found |
| 27 | Catalogue changes made directly in the database reach the site within a day (cache), or at once after a new build | Part 07 | Part 12's admin calls updateTag("catalogue") on save |
| 28 | `product_enquiries` has no insert path yet: the "Ask" buttons lead to /start-a-project?offering=…&options=…, which is still a placeholder | Part 07 | Enquiry-form part |
| 29 | FrenzSave's live embed works only after the FrenzSave header change (svideodownload `next.config.ts`, uncommitted) is deployed. Until then the case study shows the real screens with a note | Part 08 | Owner approves the FrenzSave deploy |
| 30 | Case studies live in code (`features/projects/data.ts`), with the fields shaped for admin editing; no database table yet | Part 08 | Part 12 (admin) |
| 32 | ~~Lighthouse not installed~~ **Resolved 2026-12-11.** Lighthouse 13.8 installed outside the project (scratch folder, not a dependency) with the owner’s OK; Part 09 and 10 pages measured | Part 09 | Done |
| 33 | /collaborate, /improve and /start-a-project are still placeholders (/hire was built in Part 10) | Part 09 | Collaboration and enquiry parts |
| 34 | Service pictures come from linked projects (the first one); services have no media of their own | Part 09 | Add media to `services` if the owner wants service-specific images |
| 35 | Lighthouse (headless) gives the home page 1.1–1.3 s of blocking time, all of it "unattributable" (no script named): most likely the 3D hero starting WebGL on headless Chrome's software GPU. Part 10 adds no script to the home page. LCP stays 0.6 s desktop / 1.2 s phone | Part 10 | Check on a real phone and with the GPU enabled; defer the hero's WebGL start if it holds |
| 36 | Hire Me requests leave as an email (or copied text) the visitor sends themselves; nothing is stored. Contact address hello@emmanuelstudio.dev is set as the brand default in code; sending through Resend is not wired | Part 10 | Inquiry part (form + storage + Resend, domain verified) |
| 37 | The Hire Me admin (/admin/hire) was built and type-checked, and its rules were tested in the database and in unit tests, but it has not been clicked through signed in (no password entry by the assistant) | Part 10 | Owner signs in and tries one edit |
| 38 | Hire packages carry no figures yet: all seven show "Budget agreed together" until the owner sets amounts | Part 10 | Owner, in /admin/hire |
| 39 | Blocking time on the pathway pages measured high (phone 630–1,160 ms) while the PC sat at 71% CPU from other programs; LCP and FCP stayed in budget. Re-measure on a quiet machine | Page heroes | Next Lighthouse pass |
| 31 | Pages that set their own share data lost the generated share picture (/work, /products and others). Fixed in `buildPageMetadata`, which now falls back to /opengraph-image | Part 08 | Fixed |

---

## Part 01 — Project foundation, architecture & design system

**Status:** ✅ Complete and verified (2026-12-05)

### Starting point
- The folder was empty, so there was no existing work to preserve.
- Created a fresh Next.js 16.5 project (App Router, TypeScript, Tailwind CSS 4, Turbopack).
- Cache Components and Partial Prefetching are on. Middleware is called `proxy.ts` in this Next.js version.

### Technology
- **Framework:** Next.js 16.5, React 19.3, TypeScript (strict + `noUncheckedIndexedAccess`)
- **Styling:** Tailwind CSS 4.3 with centralised design tokens
- **Animation:** GSAP 3.15 + ScrollTrigger + `@gsap/react`; Motion 15 (Framer Motion)
- **3D:** three 0.187, `@react-three/fiber` 9, `@react-three/drei` 10
- **Data/auth:** `@supabase/supabase-js`, `@supabase/ssr`
- **Forms:** react-hook-form, zod 4, `@hookform/resolvers`
- **Utilities:** lucide-react, clsx, tailwind-merge, server-only
- No UI kits, global state libraries or scroll-jacking libraries.

### Design system — "Cinematic Luxury Technology"
- **Colours:** near-black and charcoal surfaces; text (primary, secondary, muted); borders; violet, electric blue and champagne accents; success, warning and error states.
- Tailwind's default colour palette is disabled, so only brand tokens can be used.
- **Light "paper" surface:** add `data-surface="light"` (or `<Section surface="light">`) to switch a section to warm ivory.
- **Typography:** Inter everywhere, the same face and `cv11`/`ss01` settings as the FrenzSave project.
  Emphasis comes from a lighter weight (`type-editorial`), not a second font. One font file for the whole site.
- **Type styles:** `type-display`, `type-h1`, `type-h2`, `type-h3`, `type-body-lg`, `type-body`, `type-body-sm`, `type-label`, `type-nav`, `type-meta`, `type-editorial` (all sizes scale fluidly).
- **Spacing tokens:** `py-section`, `py-section-sm`, `px-gutter`, `p-card`, `gap-component`.
- Also defined: corner radius, shadows, motion durations and easing curves.
- **Signature effects** (used sparingly): iridescent text sheen, restrained glass, faded hairline dividers.
- **Source of truth:** `src/styles/tokens.css`. JavaScript mirror for GSAP and Three.js: `src/config/design-tokens.ts`.

### Components
- **Interface:** Button (primary, secondary, ghost, accent, danger; sm/md/lg/icon; loading state), ButtonLink, TextLink, Card (solid, outline, glass, feature), Badge, Divider, Input, Select (native), Textarea, Field (accessible label, hint and error), Modal (native `<dialog>`), Tooltip (CSS only), Spinner, Skeleton
- **Layout:** Container, Section, Eyebrow, SkipLink, AmbientBackground
- **Navigation:** NavLink (marks the active page)
- **Shared:** ErrorState

### Application architecture
- **Route sections:** `(public)`, `/admin`, `/client`, `/api/health`
- **Root layout:** fonts, page metadata, skip link, background, motion provider
- **Error handling:** error pages for each section, a site-wide fallback, a custom 404, `robots.txt`
- `/admin` and `/client` are hidden from search engines and are placeholders only.

```
src/
  app/          (public)/  admin/  client/  api/health/  layout.tsx  globals.css
  components/   ui/ layout/ navigation/ forms/ animations/ 3d/ shared/
  features/     branding/ projects/ products/ services/ inquiries/ quotations/ contracts/ clients/
  lib/          supabase/ animation/ three/ validation/ security/ utils/
  hooks/  config/  types/  styles/
  proxy.ts
public/         images/ fonts/ models/ icons/
```

### Animation foundation
- One GSAP setup file (`src/lib/animation/gsap.ts`) with clean-up rules: `useGSAP`, scoped selectors, transform and opacity only.
- **Reveal:** scroll-triggered and staggered; skipped when the visitor prefers reduced motion.
- **Motion setup:** lazy-loaded features; respects reduced-motion settings.
- **Page transition:** runs only on navigation between pages, never on first load (protects load speed).
- Smooth scrolling uses the browser's native behaviour and is off for reduced-motion visitors.

### 3D foundation (the hero itself is reserved for Part 04)
- **SceneSlot:** checks WebGL support, loads the scene only as it nears view, pauses off-screen, shows a fallback.
- **SceneCanvas:** caps pixel density on weaker devices, transparent background, fades in on the first frame.
- Three.js loads in a separate chunk, never in the first download.
- A temporary test object on `/foundation` confirms the 3D pipeline works.

### Supabase foundation
- **Connections:** browser, server (per visitor, using cookies), server public (cacheable), admin (server only).
- Session refresh runs on `/admin`, `/client` and `/api` (`src/proxy.ts`).
- `getSessionClaims()` verifies the visitor's login token.
- Storage bucket registry and placeholder database types (to be replaced once the schema is designed).
- With no credentials, the site runs normally and Supabase features are simply off.

### Security
- Headers on every response: `nosniff`, Referrer-Policy, `X-Frame-Options: DENY`, Permissions-Policy; the "powered by Next.js" header is removed.
- The admin key can never reach browser code (`server-only`, no `NEXT_PUBLIC_` prefix).
- Login redirects are checked so they can't send visitors to another site.
- Shared Zod validation rules are used both in the browser and on the server.

### Environment variables (all optional)

| Variable | Exposed to browser | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | yes | Canonical URLs and link previews |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project address |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Preferred browser key |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Older fallback browser key |
| `SUPABASE_SECRET_KEY` | **no** | Admin key, server only (preferred) |
| `SUPABASE_SERVICE_ROLE_KEY` | **no** | Older fallback admin key, server only |

### Supabase setup
1. Create a project at supabase.com (Free plan).
2. Project Settings → API: copy the Project URL and publishable key into `.env.local`.
3. Restart the dev server. `/api/health` should then show `supabaseConfigured: true`.
4. After the schema exists: `npx supabase gen types typescript --project-id <ref> > src/types/database.ts`

### Verification results

| Check | Result |
|---|---|
| `npm run typecheck` | ✅ Pass |
| `npm run lint` | ✅ Pass (0 problems) |
| `npm run build` | ✅ Pass (all pages static except `/api/health`) |
| `npm run dev` / `npm start` | ✅ All routes return 200; unknown pages return 404 |
| `npm audit` | ✅ 0 vulnerabilities |
| Security headers | ✅ Present on every response |
| Desktop 1440px / mobile 390px | ✅ No sideways scrolling; all fonts load |
| Browser console (dev) | ✅ No errors, no hydration warnings |
| Three.js in first download | ✅ No (loads only when the 3D section is reached) |
| Homepage JavaScript | About 205 KB compressed (about 155 KB is the framework) |

### Outstanding issues
Issues 1–6 in the open issues table at the top of this file. The Part 01 changes are not committed to git yet.

### Local URLs
- `/`: temporary holding page
- `/foundation`: design system preview (temporary)
- `/admin`, `/client`: placeholders
- `/api/health`: status check

---

## Part 02 — Dynamic brand identity & brand management
**Status:** ✅ Complete and verified (2026-12-06)

### Summary of completed work
The site's name, logos, favicon, profile image, contact details, social links, regional settings and SEO text now come from the database, not from code. An administrator edits them at `/admin/brand`, sees a live preview, saves a draft, and publishes. Publishing updates the whole site at once. If Supabase isn't configured or nothing has been published, the site uses a built-in default identity ("Emmanuel Chris").

- **Draft and publish.** At most one draft and one published identity exist at a time (the database enforces this). Visitors only ever see the published one.
- **Admin editor.** Six sections:
  1. Identity (name, tagline, studio name, title, short and long description)
  2. Visual assets (logo, light logo, dark logo, favicon, profile image, social share image)
  3. Contact (email, phone, WhatsApp, location)
  4. Social links
  5. Regional (currency, locale, time zone)
  6. SEO (title template, description, keywords, website URL)
- **Editor behaviour.** A section index; an Edit/Preview toggle on mobile; a fixed action bar (Discard, Save draft, Publish with a confirmation); a warning before leaving with unsaved changes.
- **Live preview.** Four tabs (navigation, homepage, footer, social share card). Updates as you type.
- **Uploads.**
  - Drag and drop or browse, with checks on file type and size, a progress bar, a preview, and Replace and Remove buttons.
  - Files go straight from the browser to Supabase Storage through a one-time signed upload link. Only the server can create that link, after checking that the user is an admin.
- **Brand service.** A single cached `getBrand()` serves every page.
  - The cache refreshes immediately on publish, otherwise daily.
  - After an error it retries within minutes and falls back to the defaults.
  - Helper functions cover social links, initials, page titles, WhatsApp link, currency and date formatting.
- **Metadata.** Built from the brand on every page: title template, description, keywords, canonical URL, Open Graph, Twitter card and favicon. When no share image is uploaded, a generated branded card is used.
- **Admin access.**
  - New sign-in page at `/admin/sign-in`; every page under `/admin` is protected.
  - The sign-in form submits to the server and works before JavaScript loads, so credentials never appear in the URL.
  - Non-admin accounts are signed straight back out. A sign-out button is in the admin bar.

### Files added / changed
**Added**
- `supabase/migrations/20261206120000_brand_identity.sql`: tables, rules, row-level security, publish function, audit log, storage bucket and storage policies
- `supabase/migrations/20261206130000_brand_identity_advisor_fixes.sql`, `supabase/migrations/20261206140000_security_advisor_fixes.sql`: advisor fixes
- `src/features/branding/`
  - Logic: `types.ts`, `defaults.ts`, `schema.ts`, `mappers.ts`, `assets.ts`, `regional.ts`, `utils.ts`, `metadata.ts`
  - Server side: `queries.ts` (cached reads), `actions.ts` (save, publish, upload link)
  - Barrels: `server.ts`, `index.ts`
  - `components/`: `brand-mark.tsx`, `brand-provider.tsx`, `editor/brand-editor.tsx`, `editor/brand-preview.tsx`, `editor/asset-field.tsx`, `editor/upload.ts`
- `src/features/auth/actions.ts`, `src/features/auth/components/sign-in-form.tsx`
- `src/lib/auth/admin.ts`: server-side admin check (`getAdminSession`, `requireAdmin`, `getAdminForAction`)
- `src/lib/actions.ts`: shared result type for server actions
- `src/lib/supabase/storage.ts`: bucket names
- `src/app/admin/sign-in/page.tsx`
- `src/app/admin/(protected)/layout.tsx`, `src/app/admin/(protected)/page.tsx`, `src/app/admin/(protected)/brand/page.tsx`
- `src/components/layout/admin-shell.tsx`
- `src/app/opengraph-image.tsx`, `src/app/twitter-image.tsx`, `public/icons/favicon.svg`
- Scripts:
  - `scripts/db.mjs`: apply or list migrations
  - `scripts/verify-brand.mjs`: database and security tests
  - `scripts/e2e-brand.mjs`: browser test of the admin UI

**Changed**
- `src/app/layout.tsx`: metadata from the brand; `BrandProvider`
- `src/app/(public)/page.tsx`: reads the brand
- `src/app/admin/layout.tsx`: noindex
- `src/types/database.ts`: real schema types
- `src/config/site.ts`: now only `getSiteUrl()`; the hard-coded identity was removed
- `src/styles/tokens.css`: dark tokens also apply under `[data-surface="dark"]`
- `src/components/ui/field.tsx`: new `aside` slot
- `next.config.ts`: allows images from the Supabase storage host
- `src/proxy.ts`, `src/lib/supabase/proxy.ts`: HTTP redirect to sign-in for signed-out admin page visits
- `.env.example`, `package.json` (`db:advisors` added), `README.md`

**Removed**
- `src/app/admin/page.tsx`: the placeholder, replaced by the protected admin overview
- `src/app/favicon.ico`: replaced by the brand favicon

### Dependencies added
- `supabase` (CLI, development only), used to apply migrations

### Environment variables added
| Variable | Exposed to browser | Purpose |
|---|---|---|
| `SUPABASE_DB_URL` | **no** | Database connection, used only by `npm run db:push` / `db:status`. Use the **Session pooler** string, because the direct host is IPv6-only. |

`SUPABASE_SECRET_KEY` is now needed for the test scripts and for the storage health check on the brand page. It is still server-only.

### Database / Supabase changes
Project: `iotmsddtwuopocedahgr` (eu-west-1). Migrations `20261206120000_brand_identity`, `20261206130000_brand_identity_advisor_fixes` and `20261206140000_security_advisor_fixes` applied; local and remote match.

| Object | Purpose | Access |
|---|---|---|
| `admin_users` | Who is an administrator | Users can read only their own row. Nobody can add rows through the API; admins are granted in SQL. |
| `brand_settings` | Draft and published identity (max one of each) | Public: published row only, read-only. Admins: full access. |
| `brand_settings_audit` | Every change: who, when, which fields, old and new values | Admins can read. Written only by a trigger and cannot be forged. |
| `is_admin()` | Checks the signed-in user | Used by all policies |
| `publish_brand_settings()` | Copies the draft to published | Admins only (others get error 42501) |
| Bucket `brand-assets` | Logos and images | Public read. Upload, replace and delete are admin-only. Max 5 MB; PNG, JPEG, WebP, AVIF, SVG and ICO only. |

Database rules also reject:
- non-https asset or website links
- invalid email or phone formats
- currency codes that are not three capital letters
- more than 20 keywords
- text over its length limit

**No administrator is created automatically.** To grant one:
1. In Supabase, open Authentication → Users → **Add user** and tick auto-confirm.
2. In SQL Editor, run:
   ```sql
   insert into public.admin_users (user_id, note)
   select id, 'owner' from auth.users where email = 'you@example.com';
   ```

### Security
- **Every admin action is checked on the server.** Each server action and admin page checks the signature on the user's session token, then calls `is_admin()`. Row-level security checks again in the database. The browser's view of the role is never trusted.
- **No admin keys in the browser.** The secret key is used only in server-only modules and the test scripts.
- **Public visitors can't see drafts**, the admin list or the audit log.
- **Uploads:** a signed link for one file path is issued only to an admin, after the file type and size are checked. The bucket enforces the type and size again. Uploaded file links are only accepted if they point into the brand bucket.
- **Brand bucket holds public images only.** Nothing private belongs in it; private documents will get a separate private bucket in a later part.
- **Sign-in:**
  - Uses one generic error message, so it doesn't reveal whether an account exists. Rate-limit errors are reported.
  - The redirect after sign-in only goes to safe internal pages.
  - Admin pages are noindex.

### Verification results
| Check | Result |
|---|---|
| `npm run typecheck` | ✅ Pass |
| `npm run lint` | ✅ Pass |
| `npm run build` | ✅ Pass (admin pages partially prerendered; the shell is static and the session check is streamed) |
| `npm audit --omit=dev` | ✅ 0 vulnerabilities |
| Migration applied (`npm run db:status`) | ✅ Local and remote match |
| Database & security tests (`npm run test:brand`) | ✅ 36/36, run against the real project |
| Browser test of admin UI (`npm run test:brand:e2e`) | ✅ 22/22 on 3 consecutive runs after the sign-in fix (issue 7 resolved) |
| Supabase advisors | ✅ 0 performance issues; 1 security warning (dashboard setting, issue 13) |
| Without Supabase configured | ✅ Site uses the default identity, metadata, share card and favicon; `/admin` sends you to sign-in with a "not configured" notice; `/api/health` reports `false` |
| Test data clean-up | ✅ After testing: 0 brand rows, 0 audit rows, 0 files; only the owner's user and admin row remain |

The 36 database tests cover:
- the tables and bucket exist with the right settings
- the default identity is used when nothing is published
- anonymous visitors and signed-in non-admins cannot insert, publish, upload, list admins, grant themselves admin, read the audit log or write to it
- an admin can save a draft, which records who saved it
- drafts are hidden from the public and from signed-in non-admins; admins can read them
- only one draft and one published identity can exist
- unsafe links are rejected
- publish and rename both show up publicly
- a signed upload succeeds and the file is publicly readable
- non-images and files over 5 MB are rejected
- changes are logged with the admin and the changed fields

The 22 browser tests cover, through real Chrome:
- signing in through the real form, and credentials never appearing in the URL
- editing the name and seeing the preview update live
- warnings for invalid fields
- uploading a logo with the progress bar and a preview
- saving a draft that the public can't see
- publishing, after which the new name appears on the homepage and in the page title
- the mobile layout at 390 px

### Follow-up verification (2026-12-06, with the Supabase tool connected to this project)
- **Supabase advisors.**
  - Security: initially 3 warnings, now 1 (leaked-password protection, a dashboard setting; issue 13).
  - Performance: initially 3 notes, now 0 (apart from two "unused index" notices on indexes created that day).
  - Fixed by:
    - `20261206130000_brand_identity_advisor_fixes.sql`: the two brand SELECT policies merged into one with the same meaning; indexes added on `brand_settings.updated_by` and `brand_settings_audit.actor`.
    - `20261206140000_security_advisor_fixes.sql`: `is_admin()` changed from SECURITY DEFINER to SECURITY INVOKER (it relies on the "read your own admin row" policy; keep that policy). Public execute access removed from Supabase's own `rls_auto_enable()` event-trigger function.
- **Migrations.** All 3 are applied, and local matches remote.
- **Database tests: 36/36.** Two checks were added: signed-in non-admins can't see the draft, and admins can.
- **Sign-in failure found and fixed (issue 7).** There were two causes:
  1. **A real bug.** A signed-out visit to an admin page returned a page that redirected during streaming, with a 1-second meta-refresh fallback. That refresh could reload the sign-in page while someone was typing. Fix: `src/proxy.ts` now sends signed-out visitors to `/admin/sign-in?next=…` with an HTTP 307 before any page renders, for GET/HEAD requests only. Admin rights are still checked by the layout, the server actions and RLS.
  2. **A test bug.** Streamed content first arrives in a hidden container, and the test sometimes typed into that hidden copy. The test now waits until the form is on screen.
  - Diagnostic result: 15/15 sign-ins passed, including sign-ins before the page became interactive (which shows the form works without JavaScript).
  - Full browser test: 22/22 on three runs in a row.
- **Clean-up.** One temporary diagnostic user hadn't been deleted (the delete call failed without an error showing). I removed it, and the test scripts now check every user delete, retry once, and fail loudly.
- **Final state.**
  - Database: one admin (the owner), one auth user, 0 brand rows, 0 audit rows, 0 files.
  - Build output: rebuilt from scratch, with no cached test brand left in it.

### Outstanding issues
Issues 8–10, 12 and 13 in the open issues table at the top of this file. The Part 02 changes are not committed to git yet; this folder is not a git repository.

### Local URLs
- `/admin/sign-in`: administrator sign-in
- `/admin`: overview (protected)
- `/admin/brand`: Brand Identity editor (protected)
- `/opengraph-image`, `/twitter-image`: generated share cards

---

## Part 03 — Global navigation, page transitions & responsive layout
**Status:** ✅ Complete and verified (2026-12-06)

### Summary of completed work
Every public page now shares one structure: a sticky header, the page content, a footer and a floating layer. The header and footer take the brand name, logo and contact details from the brand service (Part 02); nothing is hard-coded. All six planned routes exist, plus placeholder privacy and terms pages for the footer links. Moving between pages uses a fast native transition that never blocks clicks or typing.

### Navigation architecture
- **One source of truth.** `src/config/navigation.ts` holds the main links (Home, Work, Products, Services, About, Contact), the "Start a project" call to action, the footer columns and the legal links. The header, mobile menu and footer all read from it.
- **Header (`SiteHeader`, server-rendered).**
  - Sticky and part of the normal page flow, so it reserves its own height and nothing jumps.
  - Transparent at the top of every page. After scrolling it gets a quiet 80% surface, a light blur and a hairline border.
  - Desktop (from 1024 px): logo, centred links with an active-page dot, and the CTA.
  - Below 1024 px: logo and menu button. From 768 px the CTA also shows.
- **Mobile menu (`MobileMenu`).** A full-screen native `<dialog>`, which gives:
  - Built in: focus trap, inert background, Escape to close, focus returned to the menu button.
  - Background scrolling locked in CSS while open and restored on close. The menu scrolls internally on very short screens.
  - Large numbered links with short descriptions, the current page marked, the CTA, and the brand email and social links when they're set.
  - Closes when a link is chosen, on any route change (including Back), and if the window grows to desktop width.
  - Respects iOS safe areas at the top and bottom.
- **Scroll state (`ScrollState`).** Two invisible markers observed with IntersectionObserver set `data-scrolled` and `data-scrolled-far` on `<html>`. CSS styles the header and the back-to-top button from these. There are no scroll listeners and no re-renders.
- **Footer (`SiteFooter`, server-rendered, no JavaScript).**
  - Brand logo or name, short description and CTA.
  - Studio, Services and Projects link columns.
  - Contact block (email, phone, WhatsApp, location) and "Elsewhere" social links. Each appears only when the brand has those details, so there are never empty or broken links.
  - Current year, from a function cached daily so pages stay static, and Privacy / Terms links.
- **Floating layer (`FloatingLayer` + `BackToTop`).** Safe-area-aware and never blocks clicks. The back-to-top button appears after one screen of scrolling, returns to the top (instantly under reduced motion) and moves focus to the main content.
- **Admin and client portal** keep their own layouts and never show the public navigation (checked).

### Page transitions
- Built on React's `<ViewTransition>` and the browser View Transitions API, inside `(public)/template.tsx`. It adds no JavaScript library.
- The old page fades out (120 ms); the new page fades in and rises 12 px (240 ms / 400 ms). Measured: 460 ms of animation, 550 ms in total.
- The header is anchored, so only the content moves.
- Clicks pass through during the animation, so navigation is never blocked.
- Only link navigations animate. Back/Forward, refresh and the first load don't, which keeps scroll restoration instant and protects first paint.
- Under reduced motion all transition animation is removed (measured: 0 ms). Browsers without support swap pages instantly.
- The Part 01 Motion-based enter fade was replaced (its preset was removed). The Motion provider stays for later stages.

### Scroll behaviour
- **Fixed a real Back-button problem.** The site-wide `scroll-behavior: smooth` from Part 01 made Next.js 16 *animate* scroll restoration: going Back visibly glided from the top to the old position. Smooth scrolling now applies only to same-page anchor links, through `AnchorScroll` (one click listener). That component:
  - respects reduced motion
  - lands below the sticky header
  - updates the hash
  - moves focus to the target
- Route changes start at the top; Back/Forward restore the old position instantly (checked: 1200 px restored after 120 ms).
- `scroll-padding-top` follows the header height, including the safe-area inset.

### Responsive layout system
- **Breakpoints:** sm 640 · md 768 (tablet) · lg 1024 (desktop navigation) · xl 1280 · 2xl 1536 · **3xl 1920 (new)**.
- **Gutters** never go narrower than the notch / home-indicator safe area (`--spacing-gutter` uses `max()` with `env(safe-area-inset-*)`). `viewport-fit=cover` is set so installed PWAs and notched phones draw edge to edge.
- **`--header-height`:** 4 rem on mobile, 4.5 rem on desktop. Used by the header, the mobile menu bar, anchor offsets and the homepage height.
- **New building blocks:**
  - `Grid` with presets for later stages: cards, showcase, dense, pricing and a 12-column editorial grid.
  - `PageIntro`: the standard page opening (eyebrow, single `<h1>`, lead).
  - `InPreparation`: an honest placeholder block.
  - `FloatingLayer`.
- **Existing building blocks reused:** `Container`, `Section` / `Eyebrow`, `ButtonLink`, `NavLink`, `BrandMark`.

### Routes created
`/work`, `/products`, `/services`, `/about`, `/contact`, plus `/privacy` and `/terms`. All are static (prerendered), use the public layout and get dynamic brand metadata (title, description, canonical, Open Graph, Twitter).
- `/about` uses the brand's about text and professional title.
- `/contact` shows the brand email when one is set.
- `/privacy` and `/terms` are noindex until real policies exist. No legal content was written.
- No catalogues, case studies, services content or inquiry form were built; those belong to later stages.

### Accessibility
- **Landmarks:** banner (header), `main#main-content` (focusable target of the skip link), contentinfo (footer), and navigation regions "Main" and "Footer". Each page has exactly one `<h1>`.
- **Keyboard order:** skip link → home link → nav links → CTA. Visible focus rings throughout.
- **Menu button state:** `aria-expanded`, `aria-controls` and `aria-haspopup="dialog"`. The menu is labelled "Site menu".
- **Active links** use `aria-current="page"`.
- **Touch targets** are at least 44 px; mobile menu links are 61–106 px tall.
- **New-tab links** carry a screen-reader "(opens in a new tab)" hint.
- **Reduced motion:** page transitions, anchor scrolling, the menu animation and back-to-top all respect it.

### Performance
- New client JavaScript is small: the nav links (already existed), the mobile menu, the scroll-state observer, the anchor handler and back-to-top. The header, footer, pages and layout pieces are server-rendered.
- Homepage JavaScript: about **200 KB compressed**, roughly the same as Part 01 (~205 KB). Three.js is still not loaded globally.
- **No layout shift:** CLS was 0.0000 on all 8 public routes.
- **Brand data caching fix (affects Part 02 issue 8).**
  - **The problem:** Supabase reads inside `getBrand()` were also stored in Next's persistent fetch cache, which survives rebuilds and deploys. A new build could keep serving brand data from before a change.
  - **The fix:** the public Supabase client now bypasses that cache, so `"use cache"` (tagged and refreshed on publish) is the only cache.
  - **Checked:** a directly published brand appeared after a normal rebuild, and the default returned after it was removed, without clearing any cache by hand.

### Files added / changed
**Added**
- `src/config/navigation.ts`
- `src/components/navigation/`: `site-header.tsx`, `mobile-menu.tsx`, `back-to-top.tsx`, `anchor-scroll.tsx`
- `src/components/layout/`: `site-footer.tsx`, `scroll-state.tsx`, `floating-layer.tsx`, `grid.tsx`, `page-intro.tsx`
- `src/components/shared/in-preparation.tsx`
- `src/app/(public)/`: `work/`, `products/`, `services/`, `about/`, `contact/`, `privacy/`, `terms/` (one `page.tsx` each)
- `scripts/e2e-navigation.mjs` (`npm run test:nav`) and `scripts/lib/cdp.mjs` (shared headless-Chrome driver)

**Changed**
- `src/app/(public)/layout.tsx`: header, main, footer, floating layer
- `src/app/(public)/template.tsx` and `src/components/animations/page-transition.tsx`: View Transitions
- `src/app/(public)/page.tsx`: holding page fits under the header; CTAs point to contact and work
- `src/app/layout.tsx`: `viewportFit: "cover"`
- `src/app/globals.css`: smooth scroll limited to anchors, scroll padding, 3xl breakpoint, safe-area gutters, transition and mobile-menu styles
- `src/styles/tokens.css`: `--header-height`
- `src/components/navigation/nav-link.tsx`: shared `isNavActive()` helper
- `src/lib/animation/presets.ts`: unused page-transition preset removed
- `src/lib/supabase/server.ts`: public client bypasses the persistent fetch cache
- `package.json`: `test:nav`; `README.md`

### Dependencies / environment / database
None added. No database changes.

### Verification results
| Check | Result |
|---|---|
| `npm run typecheck` | ✅ Pass |
| `npm run lint` | ✅ Pass |
| `npm run build` | ✅ Pass; all 8 public routes static |
| `npm audit --omit=dev` | ✅ 0 vulnerabilities |
| Navigation browser test (`npm run test:nav`), default brand | ✅ 93/93, several runs |
| Same test with a fully populated brand (logo, contact, socials) | ✅ 93/93: uploaded logo in header, contact and social blocks shown |
| Part 02 regression: brand admin UI (`test:brand:e2e`) | ✅ 22/22 |
| Part 02 regression: database & security (`test:brand`) | ✅ 36/36 |
| Admin routes still protected | ✅ `/admin/brand` → 307 to sign-in; admin pages show no public navigation |
| Desktop 1280 / 1440 / 1920 and 1024 | ✅ Full nav; no overlap (gaps 56–255 px); no overflow |
| Mobile 320 / 360 / 390 / 430 and tablet 768 | ✅ Compact header; menu opens, traps focus, locks scroll; Escape closes and restores focus; no overflow |
| Keyboard only | ✅ Skip link, nav order, Enter navigates, mobile menu fully usable without a mouse |
| Page transitions | ✅ Client-side navigation (no reload); 460 ms animation; clicks pass through; 0 ms under reduced motion |
| Scroll | ✅ New page at top; Back restores instantly; anchors glide (instant under reduced motion) and land below the header |
| Safe areas (emulated iPhone notch 47 px / home bar 34 px) | ✅ Header, menu and footer clear both |
| Layout shift | ✅ CLS 0.0000 on every public route |
| Console / hydration | ✅ No errors or warnings across the full run |
| Test data | ✅ Temporary brand, logo file and audit rows removed; database back to owner only |

### Outstanding issues
Issues 14–17 in the open issues table at the top of this file. Not committed to git (this folder is not a git repository).

### Local URLs
`/`, `/work`, `/products`, `/services`, `/about`, `/contact`, `/privacy`, `/terms`

---

## Part 04 — Signature 3D hero & cinematic visual experience
**Status:** ✅ Complete and verified (2026-12-06)

### Summary of completed work
The homepage now opens with the signature hero:
- a large editorial statement on the left
- an original 3D sculpture, **"Chrysalis"**, as the centrepiece on the right

The sculpture is built entirely from code: real Three.js geometry, materials and light, with no model files, textures or HDR downloads. It sits in a reserved square, so nothing shifts. A still of the real scene appears straight away. The live scene mounts only after the page has loaded and the browser is idle, then replaces the still after its first frame.

On phones the sculpture sits above the text in its own space; copy never overlaps the object. The rest of the homepage (showcase, products, services, pricing, testimonials, inquiry form) is not built, and the navigation was not changed.

### Font change (requested during this part)
Fonts now match FrenzSave's download page, as the user chose:

| Role | Font | FrenzSave equivalent |
|---|---|---|
| Hero headline, page titles, large headings, brand name | **Outfit** (bold, tight tracking) | `font-brand` on its download headline |
| Body, labels, buttons, navigation | **Hanken Grotesk** | `.frenz-ui` body |
| Small section/card headings (`type-h3`) | **Sora** (bold) | `font-heading` |

- All three are variable fonts, self-hosted by `next/font` with size-matched fallbacks (CLS stayed 0).
- Sora is loaded only by pages that use it.
- This replaces "Inter only" from Part 01. The Inter-specific `cv11`/`ss01` settings were removed.

### 3D architecture
| Layer | Where | What it does |
|---|---|---|
| `Hero` (server) | `src/features/home/hero/hero.tsx` | Reads `getBrand()`; renders eyebrow, `<h1>`, lead, CTAs and the supporting row; lays out desktop and mobile |
| `HeroVisual` (client) | `hero-visual.tsx` | `SceneSlot` plus `next/dynamic(..., { ssr:false })` for the scene; the priority poster `<Image>` is the fallback |
| `SceneSlot` (extended) | `src/components/3d/scene-slot.tsx` | New `deferUntilIdle` mounts after `load` and `requestIdleCallback`; new `onReady` fades the poster after the first real frame; tears the scene down when unmounted or hidden by Next's route `<Activity>`; still detects WebGL and pauses off screen |
| `SculptureScene` | `scene/sculpture-scene.tsx` | Canvas, lights, studio environment, sculpture, animation, quality tiers, shader warm-up, disposal |
| Geometry | `scene/geometry.ts` | Procedural petals, rolled lips and organic blobs (seeded, so identical on every load) |
| Core shaders | `scene/core-material.ts` | Emissive churning core and additive halo |

Three.js loads only on the homepage, and only after load. The test checks that it is absent from the initial HTML, from every other public page, and from the no-WebGL fallback.

### Sculpture: geometry and materials
**Original form, "Chrysalis":** three curved chrome petals wrapped round a translucent glass body that holds a glowing core.

- **Petals (3):**
  - Built as parametric sheets wrapped part-way round a sphere. Each spans a different arc and band of latitude, with a drifting centre line and tapered, rounded tips.
  - Their surfaces are shaped by domain-warped simplex noise: broad lobes, medium liquid folds and a few soft ridged creases. That gives the folded-metal look.
  - The edges curl outward slightly and ripple gently.
  - High detail is 260 × 72 segments per petal; low detail is 150 × 40.
- **Rolled lips:** a thin tube runs round every petal's edge and catches highlights like a polished hem. This is what stops the petals reading as paper-thin slices.
- **Petal material:**
  - `MeshPhysicalMaterial`: metalness 1, roughness 0.13, full **iridescence** with a different thin-film range per petal (≈140–1100 nm), so the colours run from violet and blue through magenta to warm gold.
  - Clearcoat, double-sided, with slightly different tints (cool white, champagne, ice blue).
- **Glass body:**
  - A noise-lobed blob using drei's `MeshTransmissionMaterial`: real refraction of the core and petals behind it, chromatic aberration, anisotropic blur, light iridescence and slow temporal distortion.
  - On low-tier devices it switches to a cheap translucent physical material.
- **Core:**
  - A custom shader. Its surface churns through layered sine-field vertex displacement, with no textures.
  - It glows hot electric-white where it faces the viewer and cools to violet at the rim, with slow internal bands.
  - A camera-facing halo and a pulsing internal point light make it light the petals from inside.

### Animation
- **Slow multi-axis rotation:** a continuous turn (≈105 s per revolution), plus gentle x and z sway and a slow float.
- **Independent parts:**
  - each petal spins at its own speed and direction and wobbles on its own axes
  - the petals breathe apart and together by about 1%
  - the glass counter-rotates
- **Internal movement:** the core surface churns and its light pulses.
- **Travelling reflections:** a warm light orbits the sculpture, so highlights move across the chrome even when the form is barely moving.
- **Pointer:**
  - Fine pointers only. Tilt is limited to ±0.18 / ±0.28 rad and damped.
  - The sculpture eases back to rest 1.4 s after the pointer stops.
  - The listener is passive and the canvas has `pointer-events: none`, so it never blocks clicks.
- **Scroll:** as the hero leaves the screen the sculpture lifts and turns slightly. It only reads the scroll position; scrolling is never hijacked.
- **Reduced motion:** one still frame is rendered on demand, with no render loop and no pointer or scroll response (measured: 0 draw calls while idle).

### Lighting
- **Custom studio environment:** built from drei `Lightformer` panels and rendered once into the environment map. No HDR file is downloaded.
  - long white key overhead
  - electric-blue wall (left)
  - violet ring (right, behind)
  - champagne floor bounce
  - small magenta and amber accents for the full thin-film range
  - faint fill from behind the camera
- **Scene lights:** a low ambient, a champagne key, an electric-blue rim spotlight, the orbiting champagne light and the core's internal light.
- No bloom pass, no particles. The glow comes from the core shader, which goes above 1.0 and is shaped by tone mapping.
- **CSS atmosphere:** a cool radial wash and a warm floor glow sit behind the canvas, so the lighting mood is there on first paint.

### Hero content (dynamic)
| Element | Source |
|---|---|
| Eyebrow | Brand **name** + **professional title** (brand service) |
| Headline | "I design and build digital experiences, products and technology *that move businesses* **forward.**" from `hero-content.ts`. The brand schema has no headline field yet (issue 19). "forward." is the page's one iridescent sheen phrase |
| Lead | Brand **short description** |
| CTAs | Primary = the site-wide `primaryCta` ("Start a project" → `/contact`); secondary "View work" → `/work` |
| Supporting row | Brand **tagline** ("Practice"), brand **location** ("Based in", shown only when set), focus (Strategy · Design · Engineering) |

### Layout
- **Desktop (≥ 1024):** 12-column grid. Text spans 7 columns and the sculpture's square spans the right 5, extended slightly into the gutter. The supporting row is visible in the first screen at 1440 × 900 and 1920 × 1080.
- **Mobile (< 1024):** the sculpture comes first (max 19 rem, or 26 rem from 640 px), then the text. CTAs are full width and stacked. The headline starts inside the first screen, and at 430 px both CTAs are on the first screen.

### Performance
| Measure | Desktop 1440 (no throttling) | Mobile 390 (4× CPU, fast 4G) |
|---|---|---|
| LCP (the poster image) | **192–212 ms** | **496–636 ms** |
| CLS | **0.0000** | **0.0000** |
| Blocking time before load | **0–9 ms** | **37–41 ms** |
| One-off blocking while the deferred scene mounts (after load) | 848–942 ms | 238–244 ms |

**JavaScript and assets**
- Homepage initial JavaScript is **210 KB gzip**. Part 03 was 200 KB; the difference is the hero wrapper and slot.
- The 3D code is two deferred chunks, **238 KB + 35 KB gzip**, never in the initial HTML.
- The poster is a 63 KB WebP, served resized by `next/image`.

**Shader warm-up (new)**
- On first build the scene blocked the main thread for 3.8 s, of which 2.4 s was 70 shader programs linking synchronously.
- The sculpture's meshes now stay hidden until both program variants (screen, and the glass's offscreen pass) are compiled with `KHR_parallel_shader_compile`.
- Result: 3.8 s → 0.85 s. The remainder is the one-off studio-lighting generation on a 2017 Intel HD 620. It happens after load and never affects first paint.

**Other optimisations**
- Quality tiers by device and screen size: geometry detail, transmission samples and resolution, and environment resolution.
- Pixel ratio is capped at 2 (1.5 on lower tiers). `PerformanceMonitor` lowers it if the frame rate drops.
- Rendering pauses off screen (0 draw calls measured) and resumes on return.
- GPU cleanup when navigating away: the canvas is removed and the WebGL context is lost (measured). Geometries and materials are disposed.

### Fallbacks
- **No WebGL:** the poster (a real render of the sculpture) stays; no canvas is created and Three.js is never downloaded (checked with WebGL disabled in Chrome).
- **Before the scene loads:** the same poster, with no layout change.
- **Reduced motion:** a single still frame.
- **Low-tier devices:** lighter geometry, and cheaper glass on small screens.

### Visual review
Screenshots were captured and reviewed at 1440, 1920, 390 and 430 px. Iterations:
1. Folds were too crumpled, like foil, so I lowered the noise frequency and softened the creases into liquid folds.
2. The glowing core was hidden, so I enlarged it, strengthened the halo and made the glass clearer.
3. The camera moved closer so the object fills its space.
4. The mobile object was shrunk so the headline starts in the first screen.
5. At 1920 the slot came too close to the headline, so I reduced the bleed.
6. The new fonts were applied.

A motion strip (frames 5 s apart) confirms the slow turn and the independently moving parts.

### Files added / changed
**Added**
- `src/features/home/hero/`:
  - `hero.tsx`, `hero-visual.tsx`, `hero-content.ts`, `hero-poster.webp`
  - `scene/sculpture-scene.tsx`, `scene/geometry.ts`, `scene/core-material.ts`
- `scripts/e2e-hero.mjs` (`npm run test:hero`)
- `scripts/capture-hero-poster.mjs` (`npm run hero:poster`)
- `docs/screenshots/`: the Part 02 admin screenshots, moved out of the project root

**Changed**
- `src/app/(public)/page.tsx`: holding page replaced by the hero
- `src/components/3d/scene-slot.tsx`: `deferUntilIdle`, `onReady` poster crossfade, teardown when hidden
- `src/app/globals.css`: hero title, atmosphere and floor glow; font variables; heading weights; `type-h3` uses Sora
- `src/app/layout.tsx`: Outfit, Hanken Grotesk and Sora instead of Inter
- `src/features/branding/components/brand-mark.tsx`: brand name in Outfit Bold
- `src/app/(public)/foundation/page.tsx`: type sample text
- `scripts/lib/cdp.mjs`: accepts extra Chrome flags (GPU, WebGL off)
- `scripts/e2e-navigation.mjs`: ignores the known upstream `THREE.Clock` notice (issue 3)
- `scripts/e2e-brand.mjs`: brand-name check moved to the hero eyebrow
- `package.json`: `test:hero`, `hero:poster`
- `README.md`

### Dependencies / environment / database
- No new packages. The fonts come from `next/font`.
- No environment variables added.
- No database changes.

### Verification results
| Check | Result |
|---|---|
| `npm run typecheck` / `lint` / `build` (`npm run check`) | ✅ Pass; `/` still static |
| Hero browser test (`npm run test:hero`), real GPU (ANGLE D3D11) | ✅ **44/44** |
| Server HTML | ✅ One `<h1>`, priority poster, no canvas |
| 1440 / 1920 / 390 / 430 | ✅ Scene mounts and crossfades; no overflow; headline clear of the object (desktop); object above the text (mobile); CTAs clickable and on screen |
| Animation | ✅ ~1,080 draw calls/s while visible; **0** off screen; resumes on return |
| Reduced motion | ✅ Still frame; **0** draw calls idle; pointer ignored; no infinite CSS animations |
| WebGL disabled | ✅ Poster shown, no canvas, Three.js never downloaded (desktop and phone) |
| Three.js on other pages | ✅ Absent from all 7 other public pages and from the home page's initial scripts |
| GPU cleanup | ✅ After navigating to /work the canvas is removed, the WebGL context is lost and nothing renders; returning home re-mounts cleanly |
| Console / hydration | ✅ No errors or hydration warnings (only the known upstream `THREE.Clock` notice, issue 3) |
| LCP / CLS | ✅ 192–212 ms / 0 (desktop); 496–636 ms / 0 (throttled mobile); two final runs |
| Part 03 regression (`test:nav`) | ✅ 93/93 in the last 3 runs in a row. One earlier run on the final build had a single failed check that didn't recur and wasn't identified (the run printed only the summary); likely a timing check overlapping the scene mount |
| Part 02 regression (`test:brand`, `test:brand:e2e`) | ✅ 36/36, 22/22; temporary data removed |

### Outstanding issues
Issues 1 and 3 updated; new issues 18–21 in the open issues table at the top of this file.

### Local URLs
`/` (hero). Other routes unchanged.

## Part 05 — Complete homepage
**Status:** ✅ Complete (2026-12-11). Local only: not committed or pushed, at the owner's request.

### Section structure
Hero, Introduction, Selected work, What I build, Services, Hire me, Collaborate, Improve an existing product, Process, About, Closing paths. All eleven are semantic sections labelled by a heading; one H1.

### Design decisions
- **One motif, no template.** The sculpture's metallic rolled edge becomes a curved section edge (after the hero and before the closing).
- **Each section has its own form**: statement and index, magazine spread, drafting table, ledger, hiring timelines, overlapping circles, before/after comparison, thread, portrait, four doors. No repeated card grid.
- **Colour has a job**: ivory for reading, near-black for work and hiring, indigo only for collaboration, champagne only for existing-product help.
- **Motion** is CSS scroll-driven (no JavaScript), off for reduced motion, and never hides or fades text.
- Contrast: muted text and the light-surface champagne were darkened/lightened to meet WCAG AA.

### Components
`src/features/home/sections/*` (10), `src/features/home/visuals/*` (hem, heading, project art, build figures, cadence, before/after), `src/features/hiring/components/package-card.tsx`, `src/components/shared/inquiry-placeholder.tsx`, `src/styles/home.css`. The only new client component is the before/after slider.

### Dynamic data integration
- `features/home/content`: visibility, order, headings, descriptions, CTAs and lists, with typed overrides merged by `resolveHomepage()`. Part 12 supplies the overrides; there is no database table or admin screen yet.
- Identity always comes from the published brand. Nothing about the person is duplicated in homepage content.
- `features/{projects,products,services,hiring}/queries.ts` are the single places Parts 06, 07, 09 and 10 replace.
- The three projects are demonstrations and say so on the page.

### Hiring and collaboration preparation
`/start-a-project`, `/hire`, `/collaborate` and `/improve` exist as placeholders (no forms). `PackageCard` supports name, description, price, currency, billing, duration, deliverables, availability, featured and custom inquiry; with no packages, a marked empty state shows and no price is invented.

### Existing-product services
Services leads with "You don't have to start from scratch" and groups categories as Build, Improve, Maintain, Promote and Advise. The champagne section covers the eight rescue services.

### Responsive screenshots
`docs/screenshots/part-05/`: full pages at 1440, 1920, 390 and 430, and every section at 1440 and 390. Regenerate with `npm run home:shots`.

### Lighthouse (13.8, local production build, three runs each)
| | Mobile | Desktop |
|---|---|---|
| Performance | **64, 71, 70** | **72, 82, 82** |
| Accessibility / Best practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 |
| LCP | 2.8, 1.4, 1.4 s | 0.5, 0.4, 0.4 s |
| CLS | 0 | 0.008, 0, 0 |
| Total blocking time | 5.1, 2.2, 2.7 s | 0.78, 0.42, 0.40 s |

Runs were on a busy PC (about 80% CPU), so they vary. An earlier, busier set had three of six runs time out; those that finished scored 69 (mobile) and 72 and 77 (desktop). The performance score is held down by total blocking time: the 3D sculpture's one-off start-up after the page has painted.

- **INP** is a field metric, so this is a lab stand-in (slowest tested interaction): desktop 32 and 56 ms, mobile at 4x CPU slowdown 144 and 184 ms (opening the menu). A first run measured 832 ms on desktop and 216 ms on mobile; the 832 ms did not repeat.
- **Initial JavaScript:** 181 KB compressed before load; 485 KB including the deferred 3D scene.

### Test results
| Check | Result |
|---|---|
| Typecheck, ESLint, production build | ✅ clean |
| Homepage (`npm run test:home`, new): structure, SEO, CTAs, axe, nine widths, keyboard, reduced motion, console | ✅ 58/58 |
| Navigation regression | ✅ 93/93 |
| Hero regression | ✅ 44/44 |
| Dynamic branding | ✅ Built against a local stand-in database: a different name, bio and email appeared throughout and no "Emmanuel Chris" remained in the homepage or `/hire` HTML |
| `test:brand`, `test:brand:e2e` | ⏭ Not run: they publish a temporary identity to the real database, which the live site now reads (issue 23) |

Expectations in the hero and navigation suites were updated for the new CTA destinations.

### Also since Part 04
The hero now moves like soft fabric and is capped at 30 fps (commit `4804567`, live).

### Follow-up (2026-12-11): performance budget, headline, motion graphics
**Budget set by the owner: FCP and LCP under 1.6 s, smallest JavaScript and CSS.** Met in every final run; `npm run test:hero` now fails above it.

| | Before | After |
|---|---|---|
| Lighthouse performance, desktop | 72, 82, 82 | **99, 95, 99** |
| Lighthouse performance, mobile | 64, 71, 70 | **80, 85, 86** |
| LCP desktop / mobile | 0.4–0.5 s / 1.4–2.8 s | **0.4 s / 1.4–1.5 s** |
| FCP desktop / mobile | 0.3–0.5 s / 1.1–1.2 s | 0.4 s / 1.2–1.5 s |
| Total blocking time, desktop / mobile | 0.40–0.78 s / 2.2–5.1 s | **0.07–0.18 s / 0.53–0.84 s** |
| Blocking at sculpture start-up (unthrottled median) | 1,094 ms | **54 ms** |
| JavaScript before load (compressed) | 181 KB | **148 KB** |
| Main stylesheet (gzip) | 15.1 KB | **14.3 KB** |

Accessibility, best practices and SEO stay at 100, CLS 0. Desktop scores were taken just before the last change (off-screen section layout).

- **Sculpture:** rebuilt from React Three Fiber/drei to plain three.js in a Web Worker (`scene/{sculpture,sculpture.worker,mount,studio,glass-material}.ts`). Same geometry, materials, light and motion. Browsers that can't draw from a worker run it on the page; without WebGL the still stays and three.js is never downloaded. The still was re-captured to line up with the live scene.
- **JavaScript:** removed the unused global motion provider and, from client components, the class-merging library and `next/image` runtime.
- **CSS:** admin and `/foundation` classes moved to `styles/full.css`. (A `content-visibility` rule was also reported here; it never matched anything, so it had no effect. Removed in Part 06.) Inlining CSS was tried and rejected: it more than doubled the compressed HTML.
- **Headline:** now "Websites, apps and video designed and built to perform."
- **Motion graphics** added to the homepage as the "Promote" service group (nine categories), with no prices, slots or examples invented. The full standing requirement is in [MOTION_GRAPHICS.md](MOTION_GRAPHICS.md); booking, payment, preview and admin systems belong to later parts.
- **Tests:** typecheck, ESLint and build clean; home 58/58, navigation 93/93, hero 50/50 (worker checks added).

### Files
**Added:** the components above; `features/home/content/*`; `features/projects/{types,demo,queries}.ts`; `features/products/{types,queries}.ts`; `features/services/{types,catalogue,queries}.ts`; `features/hiring/{types,queries}.ts`; four route pages; `scripts/e2e-home.mjs`; `scripts/capture-homepage.mjs`; screenshots.
**Changed:** homepage `page.tsx`, `globals.css`, `tokens.css`, `design-tokens.ts`, `navigation.ts`, `section.tsx`, `skip-link.tsx` (its shadow showed on light sections), `hero.tsx`, `hero-content.ts`, `e2e-hero.mjs`, `e2e-navigation.mjs`, `package.json` (scripts only; no new dependencies).

### Outstanding issues
Issues 20 and 22 to 24 in the table at the top.

### Local URLs
`/`, `/start-a-project`, `/hire`, `/collaborate`, `/improve`.

## Part 06 — Featured work & interactive portfolio
**Status:** ✅ Built and tested (2026-12-11); awaiting review. One check outstanding: a signed-in upload (see below).

### Summary of completed work
- `/work`: editorial intro, four category filters (no reload, linkable as `?category=`), editorial project layout, empty states.
- Motion graphics area at `/work#motion-graphics`: the nine exact categories (a native menu on phones), click-to-play film. The homepage Promote group now uses the same nine names and links here.
- `/work/[slug]`: overview, purpose, contribution, direction, process, result, gallery, extra cuts, facts, related work and call to action. Sections without verified content are left out.
- **Admin → Motion graphics** (added by the owner mid-stage): upload MP4/WebM up to 50 MB with progress, choose a cover frame, category, origin, year; publish, edit, delete.
- The Frenzsave promo film is the first real piece, marked "Made for my own product". The three others stay demonstrations, and their pages are kept out of search.

### Files
- **Data:** `features/projects/{types,categories,data,queries,actions,video-schema}.ts`, `features/projects/media/*`; `demo.ts` removed
- **Components:** `features/projects/components/{project-card,project-filter,hover-preview,video-player,motion-showcase,project-art}.tsx`, `components/admin/{video-manager,video-form,video-picker}.tsx`
- **Pages:** `app/(public)/work/page.tsx`, `app/(public)/work/[slug]/page.tsx`, `app/admin/(protected)/motion-graphics/page.tsx`
- **Shared:** `styles/work.css`, `lib/supabase/{storage,upload}.ts`, `types/database.ts`, admin shell and overview, homepage work and services sections, `features/services/{catalogue,types}.ts`
- **Media:** `public/media/frenzsave-promo/*` (16 MB, downloaded only on play or hover)
- **Scripts:** `scripts/e2e-work.mjs` (`npm run test:work`), `scripts/capture-work.mjs`; screenshots in `docs/screenshots/part-06/`

### Database / Supabase changes
`20261211120000_portfolio_videos.sql`, applied to `iotmsddtwuopocedahgr`. Adds only: table `portfolio_videos` (visitors read published rows, admins write) and public bucket `portfolio-media` (admin-only writes). Nothing existing changed; no rows added.

### Verification results
| Check | Result |
|---|---|
| Typecheck, ESLint, production build | ✅ |
| Portfolio (`test:work`) | ✅ 83/83 |
| Homepage, navigation, hero suites | ✅ 58/58, 93/93, 50/50. One navigation timing check failed once under load (1027 ms, limit 700) and passed on the rerun |
| Accessibility (axe, 6 page/size combinations) | ✅ no problems |
| Visitors can't write a row or upload a file | ✅ refused by the database |
| Upload form: file checks, cover capture, errors, signed-out save and delete refused | ✅ |
| Signed-in upload, publish, delete | ⏳ not run: needs the owner's sign-in |
| `/work` Lighthouse, mobile (3 runs) | 96 / 96 / 98, LCP 1.1–1.2 s, FCP 1.1 s |
| `/work` Lighthouse, desktop | 100, LCP 0.6 s |
| Film page Lighthouse | mobile 98 (LCP 1.2 s), desktop 100 (LCP 0.4 s) |

### Problems found and fixed
- A playing film carried on after leaving the page (Next keeps the previous page alive, hidden).
- Mobile LCP on `/work` was 2.2 s: the lead picture loaded lazily.

### Outstanding issues
- The first request for an unknown `/work/…` address answers 200 with a not-found page marked noindex; later requests answer 404.
- A hidden or deleted draft's file can still be opened by anyone who has its exact storage address until it is deleted. Private customer previews need their own private bucket.
- To replace a video's file or cover, delete it and add it again.
- Rights to some third-party wallpapers visible in the Frenzsave film were not verified.
- Homepage mobile score varies with load on the build PC (74–86; LCP 1.4 s).

### Deferred
Admin for projects, services, packages and pricing; inquiry and collaboration forms; motion graphics booking, production slots, deposits and payments; private customer previews; final delivery.

### Follow-up (2026-12-11): scroll playback and sample work
- **Films play as you scroll to them.** The film crossing the middle of the screen plays, muted, with a "Turn sound on" button; the others pause. A film paused by hand stays paused. With reduced motion or data saver on, films wait for a click.
- **Rodo restaurant** (demonstration): logo, drawn mascots, 3D food, dining room, packaging, a website picture and a 45-second commercial with an ElevenLabs voice and sound effects (`scripts/art/restaurant/`). Wide films with three or more pictures now show them beside the player (`film-with-stills.tsx`). Replaces Yum Yard, which was purely a cartoon.
- **Clothing store** and **Outfit planner** (demonstrations): the owner's five garment pictures. Three were cut out (`scripts/art/cutout.mjs`) and hung in a realistic room rendered in Blender (`scripts/art/boutique.py`); all five appear in the app.
- **Before publishing:** confirm the rights to the five garment pictures. Two carry brand names (SZ Lifestyle, Sparkle), small, in the Outfit planner picture.
- **Database:** all four migrations were already applied; nothing pending.
- **Not tested:** signed-in admin upload; playback on real phones.

## Part 07 — (awaiting brief)
**Status:** ⏳ Pending

## Part 08 — (awaiting brief)
**Status:** ⏳ Pending

## Part 09 — (awaiting brief)
**Status:** ⏳ Pending

## Part 10 — (awaiting brief)
**Status:** ⏳ Pending

## Part 11 — (awaiting brief)
**Status:** ⏳ Pending

## Part 12 — (awaiting brief)
**Status:** ⏳ Pending

## Part 13 — (awaiting brief)
**Status:** ⏳ Pending

## Part 14 — (awaiting brief)
**Status:** ⏳ Pending

## Part 15 — (awaiting brief)
**Status:** ⏳ Pending

## Part 16 — (awaiting brief)
**Status:** ⏳ Pending

## Part 17 — (awaiting brief)
**Status:** ⏳ Pending

## Part 18 — (awaiting brief)
**Status:** ⏳ Pending

---

## Template for each part

```markdown
## Part NN — Title
**Status:** ✅ Complete and verified (YYYY-MM-DD)

### Summary of completed work
### Files added / changed
### Dependencies added
### Environment variables added
### Database / Supabase changes
### Verification results
| Check | Result |
|---|---|
| `npm run typecheck` | |
| `npm run lint` | |
| `npm run build` | |
| Runtime / visual check | |
### Outstanding issues
```

## Part 06 refinement: name, guide, themes and Hushless (2026-12-11)

- Header shows the initials (EC); the hero heading is the full name. Both come from the brand service.
- Hero: the 3D picture wall replaces the sculpture. The old scene files are kept but unused.
- Guide: a 3D orb below the hero with 18 prerecorded answers, matched by keyword in the browser (`src/features/guide`). No AI service is called. Rebuild assets with `scripts/art/substance`.
- Themes: follows the device; Device / Light / Dark in the menu, a switch in the wide header. Admin stays dark.
- Header: transparent, adapts to the section beneath it.
- Hushless: a 45-second demonstration commercial at `/work/hushless`.
- Nothing committed, pushed or deployed. `test:brand` and `test:brand:e2e` not run (they write to the live database).

## Part 06 refinement: Hushless and Rodo films upgraded (2026-12-11)

- Hushless, rebuilt in real-time 3D (`scripts/art/hushless`): lit sets, lens blur and depth of field, motion blur, solid 3D type with its own moves (burn, drag, bounce, slam), new ElevenLabs score and mix. Same script, products, slogans, 1920 × 1080, 45 s, 30 fps.
- Opening wardrobe: a real plain grey T-shirt photo (Unsplash, Unsplash License, "Hanged grey shirt on white wall"), cut out with `grey-tee.mjs`, seated on its own wooden hanger with a chrome hook.
- Every garment moves like fabric in a breeze: the shoulders stay on the hanger, the body billows in gusts, ripples run to the hem, the sleeves lift.
- Rodo rebuilt on the same renderer: remodelled scotch bonnet (seam fixed), suya, plantain, rice; new dining room, booth, table, flat-lay and close-up from Blender; new score and mix; website picture remade.
- Both films 45.0 s. Hushless −14.7 LUFS, peak −1.1 dBFS; Rodo −14.4 LUFS, peak −1.5 dBFS. Every frame checked on contact sheets; brightness jumps only at cuts.
- Site stills and alt text updated from the new frames. `tsc` clean, ESLint clean, `e2e-work` 118/118.
- Nothing committed, pushed or deployed.


## Part 07 — Digital product catalogue & commercial packages (2026-12-11)

### Summary
- `/products`: editorial intro, the featured package on a black stage, then the whole catalogue as editorial rows (no SaaS price cards) with category filters and search. The filter and search are kept in the address, so a filtered view can be shared.
- `/products/[slug]`: a page per offering: price panel, cover, overview, inclusions, deliverables, process, promotion details, options, terms and exclusions, the questions the future enquiry form will ask, FAQ, portfolio examples (marked as demonstrations) and a closing call to action.
- The featured package has its own landing page (`/products/website-videos-promotion`): "Build your website. Create your ads. Reach an audience." Website development + 3 commercial motion graphics videos (linked to the commercial video service, not duplicated) + 7 days of FrenzSave promotion, with a package builder for the optional extras (an extra video, website maintenance).
- FrenzSave details given by the owner: placement "All slots" (every FrenzSave ad slot except the top banner, rotating with other ads; wording from FrenzSave's own ad platform), audience "300k global monthly users", verified 2026-12-11 and approved. Shown as exposure, never as guaranteed results.
- Homepage "Build" section now lists three featured offerings from the catalogue.
- No price was invented. Every offering is a custom quote (maintenance: a quoted monthly plan; custom solutions: enquiry only). Nothing implies instant purchase.

### Database (Supabase project iotmsddtwuopocedahgr, applied with `npm run db:push`)
- `20261212120000_product_catalogue.sql`: product_categories, products, product_pricing, product_pricing_private, product_media, product_variants, product_upgrades, package_components, promotion_placements, promotion_configs, promotion_config_placements, audience_stats, product_enquiries. Foreign keys, check constraints, indexes, timestamps via triggers.
- Rules enforced by the database: quotes cannot carry an amount; an "original price" must be higher than the price (no fake discounts); included bundle parts cannot carry an extra price (no double counting); only bundles can have parts; promotion end date not before its start.
- Row-level security on every table: visitors read only published offerings and their public parts, operational placements and approved audience figures. Private pricing notes and enquiries are admin-only. Every write needs `is_admin()`.
- `20261212120100_product_catalogue_seed.sql`: 9 categories, 8 offerings, 3 bundles, no prices.
- `20261212120200_frenzsave_promotion_data.sql`: the All slots placement and the 300k audience figure.
- Advisors: no security warnings; only "unused index" notices on the new, empty-traffic tables.

### Files
- New: `src/app/(public)/products/[slug]/page.tsx`, `src/features/products/{pricing,media,enquiry}.ts`, `src/features/products/components/{catalogue-filter,bundle-builder,offering-row,featured-bundle}.tsx`, `src/styles/products.css`, `scripts/test-catalogue-pricing.mjs`, `scripts/e2e-products.mjs`, the three migrations.
- Changed: `src/app/(public)/products/page.tsx`, `src/features/products/{queries,types}.ts`, `src/types/database.ts`, `src/features/home/sections/build.tsx`, `package.json` (`test:pricing`, `test:products`).

### Enquiry preparation (for Part 08)
- Every "Ask" button links to `/start-a-project?offering=<slug>[&options=<component ids>]`.
- Each offering stores the fields its enquiry should ask (`products.enquiry_fields`); labels are in `src/features/products/enquiry.ts`. The package asks for business name and type, website requirements, existing website, three video concepts, brand assets, campaign period, audience and special requirements.

### Deferred
- Admin editing of the catalogue (Part 12). The enquiry form and its insert policy (Part 08). Booking, slot calendar, deposits, payments, delivery, contracts: out of scope.

### Verification results (2026-12-11, production build on port 3217)
| Check | Result |
|---|---|
| `tsc --noEmit` / `eslint .` | clean / clean |
| `npm run build` | passes; /products and all 11 offering pages prerendered |
| `npm run test:pricing` (totals, no double counting, missing prices, currencies, availability) | 26/26 |
| `npm run test:products` (filters, search, routes, bundle page, builder, phones 320/390, axe light+dark, RLS) | 77/77 |
| `test:home` / `test:work` / `test:hero` / `test:nav` | 86/86 / 124/124 / 56/56 / 93/93 |
| Speed (hero suite) | desktop FCP/LCP ≈1.2 s, mobile 4× CPU ≈1.45 s, CLS 0 |
| Screenshots | `docs/screenshots/part-07/` |

## Refinements in the same batch (2026-12-11)
- Picture viewer: full screen, no close button; tap, swipe down or Escape closes; swipe or arrows step.
- Only one film plays at a time while scrolling (the one nearest the screen centre); none while a full film plays.
- Films re-encoded at higher quality and smaller size: AV1 / HEVC / H.264 at 1080p, the browser picks the best it plays; phones get 1080p too. 720p files removed.
- Work page hero shortened to "Work" plus one line.
- Guide orb: the owner's own picture cut out and turned into a 3D loop (Blender, `scripts/art/substance/{cutout.mjs,orb-3d.py}`) on a black stage; 176–227 KB.
- The curved hem between the hero and the next section restored: it belonged to the orb section, which no longer sits directly under the hero, so the Work section now carries it.
- Nothing committed, pushed or deployed.

## Part 08 — Project detail experiences, case studies & live previews (2026-12-11)

**Audit.** Only `/work/[slug]` existed: six fixed chapters, the film with stills, a facts row, a gallery and two related cards. No challenge/concept/script/sound/delivery details, no previous/next, no category-aware call to action, no per-project share picture, no structured data, gallery pictures without captions, a click-played film kept playing off screen. All demonstrations were noindex, including the two with full original case studies. The portfolio sends `X-Frame-Options: DENY` for its own pages (kept). FrenzSave sent `frame-ancestors 'self'` + `X-Frame-Options: SAMEORIGIN`, so it could not be embedded.

**Built.**
- Case-study template by kind: hero (category, title, label, intro), main film or cover, facts, then only the sections that have content: overview, objective, creative direction, contribution, process; for films the concept, the on-screen script, 3D and animation, typography and motion, sound design and delivery details (cuts, resolution, frame rate, length, codecs, all read from the files); features, tools, live site or screens, captioned gallery and other cuts, final presentation; previous/next (rel=prev/next, wraps round), "All work", a call to action per category (films go to /products/commercial-video), related projects (named ones first, then the same category, never itself).
- Live previews: `features/projects/preview.ts` (https only, no credentials or port, an allowlisted host, `#` stripped; framing decided the way browsers decide: CSP frame-ancestors when present, otherwise X-Frame-Options). `preview-check.ts` asks the site from the server once a day and lists which of the portfolio's addresses it allows. The external link always names the site and says it opens in a new tab (`noopener noreferrer`). The embed loads only when the visitor asks, sandboxed, at desktop (scaled) or phone size, and only on an address the site allows; anywhere else the real screens are shown with a note.
- FrenzSave (svideodownload, uncommitted, not deployed): `HOME_EMBED_ORIGINS` (www.emmanuelstudio.dev, emmanuelstudio.dev, emmanuelstudio-one.vercel.app) added to `frame-ancestors` on the home page `/` only; every other route keeps `'self'`. 3 new vitest cases; csp tests 20/20.
- A film that scrolls out of view stops. The viewer gained a Close button that appears only for keyboard focus (no visible X, as asked before).
- SEO: unique titles and descriptions, canonical, the cover as the share picture with its real size, CreativeWork + VideoObject JSON-LD (no invented dates, ratings or clients). Pages with a full original case study are indexed (Hushless, Rodo, FrenzSave); layout demonstrations stay noindex.
- Data: new optional fields on `Project` (`film`, `features`, `screens`, `preview`, `relatedSlugs`, `seo`, `fps`). No database changes.

**Verification (production build).** test:previews 34/34 · test:case-studies 55/55 (new) · e2e-work 124/124 · e2e-home 86/86 · e2e-hero 56/56 (desktop FCP/LCP 0.96 s, CLS 0) · e2e-navigation 93/93 · test:products 77/77 · test:pricing 26/26 · tsc clean · eslint clean. Case-study pages, no cache: LCP 0.2–0.6 s desktop and phone, CLS 0.

**Screenshots.** `docs/screenshots/part-08/`: hushless, rodo, frenzsave-promo, online-storefront at 1440 and 390, hushless-script and frenzsave-live-site at 1440 and 390.

## Part 09 — Services & capabilities (2026-12-11)

**Audit.** `/services` was a placeholder. The service list lived only in code (`features/services/catalogue.ts`, 9 entries) and fed the home ledger. `/hire`, `/collaborate`, `/improve` and `/start-a-project` existed as placeholder pathway pages. The Part 07 catalogue owns every price and purchasable offering. Hiring packages are typed but empty until Part 10. The admin had Brand and Motion graphics only. Reusable: PageIntro, Section surfaces + Hem, ProjectCard, OfferingRow, ButtonLink, buildPageMetadata, the admin action pattern (verify admin, validate, own session, updateTag). Duplication avoided: no pricing, package, product or enquiry tables; no second admin; no hiring form.

**Built.**
- `public.services` (content only: no price, amount, currency or deposit column). RLS: published rows public; admin-only writes. Touch trigger reused. Seeded with the seven services from the brief. It replaces the code list, so there is one source of truth.
- `/services`: a numbered editorial index of the seven services (verb, title, summary, first deliverables, the cover of a real project, or the verb set in type when there is none); "How the work is arranged" (the six engagement types, each linked to the pathway that settles it); "Three ways to work together" (Paid projects → /products, Hire me → /hire, Collaborate → /collaborate) and "Improve it instead" (→ /improve). ItemList JSON-LD.
- `/services/[slug]` (7 pages): introduction, the main next action, a project picture, then only the sections with content: what it solves, what can be delivered, technical scope, who it suits, work that shows it (real projects, demonstration labels kept), projects you can buy (existing catalogue rows with their own price text), how it can be arranged, how it works, questions; then the pathway choice, and previous/next service. Buying goes straight to the service's own offering (motion → /products/commercial-video). Service + BreadcrumbList + FAQPage JSON-LD, with no ratings, reviews or prices.
- Home services ledger reads the table; each service name links to its page.
- Admin: /admin/services (sidebar + overview) to edit title, group, situation, introduction, all content lists, steps, questions, engagements, pathways and main pathway, linked projects and catalogue offerings, SEO title/description, order, featured and published; add a hidden service. Server actions validate with zod and save with the admin's own session.
- Shared `components/layout/chapter.tsx` (moved from the case-study page).
- Build hardening: if the database can't be reached during a build, `/services/[slug]` and `/products/[slug]` still build (that address answers 404 until the next refresh).

**Database.** 20261213120000_services.sql, 20261213120100_services_seed.sql applied to iotmsddtwuopocedahgr. Advisors: two unused-index notices only. Visitors can read (200) and cannot write (401).

**Verification (production build).** test:services 66/66 (new) · e2e-home 86/86 · e2e-work 124/124 · e2e-case-studies 55/55 · e2e-hero 56/56 · e2e-navigation 93/93 (one earlier run timed 1.16 s on Home → Services; two reruns 0.69 s and 0.62 s) · test:products 77/77 · test:pricing 26/26 · test:previews 34/34 · tsc clean · eslint clean. Speed, no cache: desktop LCP 0.16–0.51 s; phone (4× CPU, fast 4G) LCP 0.48–0.56 s, TBT ≤ 21 ms, CLS 0 on every page, about 150 KB of JS.

**Screenshots.** `docs/screenshots/part-09/`: services, website-development, commercial-motion-graphics and improve-existing, full page at 1440, 768 and 390.

---

## Part 10 — Packages, pricing & engagement options (2026-12-11)

**Status:** 🔍 In review. Nothing committed, pushed or deployed.

### Audit
- Part 07 catalogue (`products`, `product_pricing`, bundles, components) owns every purchasable offering and price. Untouched; no second price table.
- Part 09 `services` holds content only. Untouched.
- `features/hiring` had a typed `HirePackage`, a card, and a query returning `[]`. /hire, /collaborate, /improve and /start-a-project were placeholders.
- No inquiry system exists yet (`product_enquiries` has no insert path); `features/inquiries` is empty.
- Admin pattern: `getAdminForAction` → zod → admin's own session → `updateTag`.

### What was built
- **Database** (`20261214120000_hire_engagements.sql`, applied to iotmsddtwuopocedahgr):
  - `hire_engagement_types`: hourly, weekly, monthly, fixed-duration, custom; label, description, enabled, order. Visitors see enabled ones only.
  - `hire_packages`: title, summary, work type (6), arrangement, catalogue category slugs, budget (quote / fixed / from / range, min, max, currency, billing), duration unit + min/max, included hours + period, responsibilities, availability, terms, linked projects and services, featured, published, order. Checks: a quote has no figure; a figure needs a currency; a range goes low to high; fixed/from has one figure; duration max ≥ min; hours need a period. Visitors see a package only if published **and** its arrangement is on.
  - `commercial_settings` (one row): default initial deposit 60 %, deposit only after an approved preview. Admin-only read. No provider, no receiving details, nothing charged.
  - Seed: five arrangements and seven packages, all without figures.
- **Public /hire**: what hiring means; the six kinds of work; arrangements with their rhythm; packages and budgets (guide, not contract; currency and billing always shown; never converted); real portfolio projects; what happens after a request; the request planner; links away to Paid Projects and Collaboration.
- **Request planner** (client): package, kind of work, project type, arrangement, period, budget range and currency, details. A request with no package, or a custom arrangement or kind, is labelled a custom engagement. It stores nothing and charges nothing: it opens an email to hello@emmanuelstudio.dev or copies the text. The inquiry stage replaces this with its form, keeping the fields.
- **Home Hire section**: now shows the first three packages (featured first) and a link to all.
- **Admin /admin/hire**: switch arrangements on/off and reword them; add (hidden), edit, publish/hide, feature and reorder packages (up/down); every package field; live preview; deposit defaults with a clear "payments not connected" note.
- Contact email default set to hello@emmanuelstudio.dev (brand defaults).

### Files
- New: `supabase/migrations/20261214120000_hire_engagements.sql`, `src/features/hiring/{budget,mapping,schema,actions}.ts`, `src/features/hiring/components/{package-entry,request-planner}.tsx`, `src/features/hiring/components/admin/hire-manager.tsx`, `src/app/admin/(protected)/hire/page.tsx`, `src/styles/hire.css`, `scripts/test-hire.mjs`, `scripts/e2e-hire.mjs`.
- Changed: `src/app/(public)/hire/page.tsx`, `src/features/hiring/{types,queries}.ts`, `src/features/home/sections/hire.tsx`, `src/types/database.ts`, `src/components/layout/admin-shell.tsx`, `src/app/admin/(protected)/page.tsx`, `src/features/branding/defaults.ts`, `package.json`, `scripts/e2e-home.mjs`, `scripts/e2e-navigation.mjs`.
- Removed: `src/features/hiring/components/package-card.tsx` (replaced by `package-entry.tsx`).

### Tests
- `test:hire` 41/41 (budget wording, periods, hours, validation).
- Database (rolled-back transaction) 22/22: price, currency, range, duration and hours rules; visitors see only published packages of enabled arrangements; visitors and signed-in non-admins cannot write; commercial settings hidden from visitors. Confirmed no test rows remained.
- `test:hire:e2e` 42/42; services 66/66; home 86/86; work 124/124; case studies 55/55; products 77/77; navigation 93/93; hero 56/56; pricing 26/26; previews 34/34. TypeScript, ESLint and build clean.

### Lighthouse 13.8 (production build, localhost)
- /hire desktop 100/100/100/100 (LCP 0.3–0.4 s); phone 88–92 performance, 100 for the rest (LCP 1.1 s, TBT 340–490 ms).
- Services pages (Part 09): desktop 100 everywhere; phone 86–98 (one /services run 78, reruns 85/91/97).
- Home: accessibility, best practices, SEO 100; performance 67 desktop / 76 phone from unattributed blocking time (issue 35).

### Screenshots
`docs/screenshots/part-10/`: hire full page, request planner and home Hire section at 1440, 768 and 390.

## Page heroes — rendered rooms on the pathway pages (2026-12-12)

Asked for: the Hire, Collaborate, Products and other key pages to open like the Hushless storefront, on a realistic 3D wall made in Blender; the home hero wall too if needed.

- **Scenes** (`scripts/art/pathways.py`, Blender 5.3.1, Cycles): the Hushless concrete wall, seams and tie holes, one object right of centre, clear wall on the left for the headline. Day (window light and blind shadows) for the light theme, night (blue and violet light, a warm spot on the object) for the dark theme.
  - Hire: a brass and ink wall clock. Collaborate: chrome and brass rings linked on a peg. Products: three boxes on an oak shelf. Services: a laptop showing a page being built, and a phone. Improve: hammer, screwdriver and spirit level on brass pegs. Start a project: a pinned wireframe sheet.
- **Files**: 12 renders → 36 WebP files in `public/media/heroes` (`scripts/art/pathways-encode.mjs`), 900/1280/1920 wide, 324 KB in all; a visitor downloads one, 4–20 KB.
- **Component**: `PageHero` (`src/components/layout/page-hero.tsx`, `src/styles/page-hero.css`). Desktop: the room fills the opening, headline large on the left with a soft fall-off behind it, a very slow push-in (off with reduced motion). Below 1024 px the picture is a band above the text. Used on /hire, /services, /products, and through `InquiryPlaceholder art=…` on /collaborate, /improve, /start-a-project. Other pages keep `PageIntro`.
- **Loading**: CSS backgrounds, so only the current theme's picture loads. `next.config.ts` sends a `Link: rel=preload` header with the page document only (not on RSC prefetches), so the picture starts at once without prefetched pages pulling theirs (`page-hero-art.ts`).
- **Home hero wall**: already Blender-rendered 3D tiles; left as is.

Checks (production build, port 3217):
- e2e-hire 44/44 (new: six pages carry their room, all 36 files served; a page loads exactly one picture). services 66/66, products 77/77, home 86/86, navigation 93/93, work 124/124, hero 56/56 (one earlier run missed mobile FCP under load; rerun 1.27 s). tsc and eslint clean.
- Lighthouse phone: LCP 1.0–1.5 s, FCP 0.9–1.4 s on all six; accessibility, best practices, SEO 100. Desktop LCP 0.3–0.5 s. Before the preload, phone LCP was 1.8 s (collaborate) and 2.0 s (services). Blocking time: see issue 39.
- Screenshots: `docs/screenshots/page-heroes/` (six pages dark and light at 1440, services at 768 and 390, one combined sheet).

## Rooms on every page, header and home buttons, SaaS category, FrenzSave colours (2026-12-12)

Asked for: every page hero on its rendered room (Work had none); Hire me and Collaborate visible without looking for them; selected work off the home page, with Hire me and Collaborate in the first screen; SaaS products and Native apps in the Work filter, FrenzSave as a SaaS product; FrenzSave's blue and violet blended into the site's colours.

- **Four more rooms** (`scripts/art/pathways.py`): Work (three framed prints), About (brass wall lamp, shelf with books and a mug), Contact (brass letterbox with a letter), Legal (clipboard on a peg, used by /privacy and /terms). 8 renders → 24 WebP files, 4–15 KB each. `PageHero` now opens /work, /about, /contact, /privacy and /terms; every public page except home (its own 3D wall) and project pages opens on a room.
- **Header**: Hire me and Collaborate are top-level links; Home left the bar (the logo goes home). On phones a "Hire me" button sits in the header beside the menu; the menu lists Home, the main pages and Improve a product (9 links).
- **Home**: the selected-work section is gone (Explore work opens /work). The opening now has four buttons: Explore work, Start a project, Hire me, Collaborate, a 2 × 2 grid on phones, all above the fold at 390 × 844.
- **Work filter**: SaaS products and Native apps always show (Native apps reads 0 until there is one); "Digital products" removed. FrenzSave is now its own SaaS product entry (screens, live preview of frenzsave.com) beside the FrenzSave promo film.
- **FrenzSave colours**: a 3D LUT (`scripts/art/frenzsave/warm-lut.mjs`) turns its blues and violets to champagne and bronze, keeping neutrals; applied to the six FrenzSave images and the three promo films.

Checks (production build, port 3217, Part 11 work set aside so the tested tree is exactly the commit):
- e2e-hire 44/44 (eleven pages carry their room), home 83/83, navigation 93/93, work 126/126, services 66/66, hero 56/56, case studies 57/57. tsc and eslint clean.
- e2e-products 75/77: the two failing checks are about `product_enquiries`, a table the Part 11 migration removed from the database (it was never used); the test is updated with Part 11.
- Tests updated to the new layout: four hero buttons, seven header links, nine menu links (the menu check now waits for its stagger to finish rather than a fixed 700 ms), the new categories.
- Lighthouse phone: /work LCP 1.2 s, /about, /contact, /privacy 1.0 s; FCP 0.9–1.1 s; CLS ≤ 0.001.
- Screenshots: `docs/screenshots/page-heroes/work-about-contact-privacy-1440.png` and `…-390.png`.

## Part 11 — Project inquiries, booking & requirements (2026-12-12, local, not committed)

**Audit.** Before Part 11 the site had no working request intake: `/start-a-project`, `/collaborate` and `/improve` showed a placeholder, and `/hire` had a planner that opened an email. `product_enquiries` (Part 07) existed but nothing wrote to it, so it was dropped. Prices, offerings, hire packages and `commercial_settings` (60% deposit, deposit after preview) are reused from Parts 07 and 10, never copied. No email provider was configured.

**Database** (`20261215120000_inquiries_bookings.sql`, `20261215120100_inquiries_indexes.sql`, both applied to iotmsddtwuopocedahgr):
- `inquiries` (reference, kind, status, answers, price snapshot built on the server, budget guidance, hashed access key), `inquiry_events` (audit trail; customer-visible or internal), `inquiry_files`, `production_slots`, `video_bookings`, `payments`.
- `commercial_settings` gains `reservation_hours` (48) and `preview_watermark` (true).
- Triggers enforce the video booking order: requested/reserved → confirmed → preview ready → approved → deposit requested → deposit verified → in production → delivered. There is no deposit before preview approval and no production before a verified deposit. Deposit percent and amount come from `commercial_settings` and lock once requested. Slot capacity is checked under a row lock. A verified payment needs a verifier and can't be edited.
- RLS: every new table is admin-only (visitors get 401). Two private buckets (`inquiry-uploads` 15 MB, `production-files` 50 MB); files are served by 10-minute signed links.

**Site.**
- One stepped form for project, video, hire, collaboration and improvement requests (`src/features/inquiries`), on `/start-a-project` (project and video tabs), `/hire`, `/collaborate` and `/improve`.
- The form validates inline. It keeps a draft in the tab, uploads straight to private storage, reads `?offering`, `?options` and `?package` from links, and shows the reference only after the database has stored the request.
- Spam protection: a hidden field, a minimum fill time, an idempotency key, and limits of 6 an hour per visitor and 4 per email.
- `/track`: the customer opens their request with the reference and a private key (only a hash is stored), sees the customer-safe history and files, and approves a preview, asks for changes or declines. The page is noindex and sends no referrer.
- Admin: `/admin/inquiries` (filters, search, CSV export with a formula-injection guard), the request detail (status, notes, booking state, slot, terms, payments, files) and `/admin/slots`.
- Email goes through Resend only when `RESEND_API_KEY` and `RESEND_FROM` are set. Otherwise it records "not sent: email is not configured" in the request's history. A failed email never removes a stored request.

**Checks (all run on a production build).**
- e2e-inquiries 95/95: pages, RLS on all six tables, private buckets, validation, upload, stored answers, hashed key, tracking, the whole video booking state machine including the refused shortcuts, capacity, preview approval, deposit, delivery, and cleanup.
- e2e-hire 40/40, products 77/77, services 66/66, home 83/83, work 126/126, hero 56/56, case studies 57/57. Navigation 92/93: the one failure is the page-transition timing (760–830 ms against a 700 ms target, animation 460 ms), on a code path Part 11 does not touch, measured while this machine was busy.
- tsc and eslint clean.
- Lighthouse phone: /start-a-project FCP 1.1 s, LCP 1.3 s; /hire 1.4/1.5 s; /collaborate 1.0/1.1 s; /improve 0.9/1.1 s; /track 1.0/1.1 s; CLS 0; accessibility 96–100. TBT 730–940 ms, the same as untouched pages measured at the same time (/services 910 ms).
- Supabase advisors: no security findings for the new tables; foreign-key indexes added.
- Not run: the signed-in admin screens (no test admin login; admin gating and RLS are tested).
- Screenshots: `docs/screenshots/part-11/` (improve and video at 320, 390 and 1440 px).

## Two-step admin sign-in (2026-12-12)

- After the password, `/admin` asks for a 6-digit code from an authenticator app (`/admin/two-step`). The first time, the page shows a QR code (and the key, for typing in) to set it up; after that it asks only for the code.
- Enforced in the database, not only the app: `public.is_admin()`, used by every admin RLS and storage policy, now also requires the session's `aal` claim to be `aal2`. A password alone signs someone in at `aal1`, where they have no admin rights. `public.is_admin_member()` (membership only, grants nothing) lets the sign-in screens decide whether to ask for the code. Migration `20261216120000_admin_two_step.sql`.
- Recovery: remove the factor in the Supabase dashboard (Authentication → Users → the user → MFA), then sign in and set up a new one.
- Checked: the rule was tested in a rolled-back transaction (password only: on the admin list, no admin rights; password plus code: admin; other account: neither). Signed-out visits to `/admin/two-step` and admin pages go to sign-in. Typecheck and lint clean. The enrolment itself needs the owner's password and phone, so it is not tested automatically.

## Part 12 — Admin dashboard & content management (2026-12-12, local, not committed)

**Audit.** Before Part 12 the admin had brand identity, services, hire packages and settings, inquiries, production slots and motion films. Missing were a dashboard and an activity log; portfolio projects were code (`src/features/projects/data`); products had no admin; the homepage, navigation, footer and page SEO were code; there was no media library or sitemap. Services, Hire me, `commercial_settings`, brand SEO defaults and the inquiry tools are reused as they are, not duplicated.

**Database** (`20261217120000_admin_content.sql`, `20261217120100_portfolio_projects_seed.sql`, both applied to iotmsddtwuopocedahgr):
- `admin_activity` plus a `log_admin_activity` trigger on projects, motion films, site content, offerings, prices, categories, extras, package parts, services, hire packages, engagement types, commercial settings and production slots. It records who, what, the change, and `price_changed` with the old and new price. Rows are written only by the trigger; visitors and direct writes are refused.
- `portfolio_projects`: the nine code projects moved over with the same slugs, media, films, order (featured 1, 1.5, 2…; homepage 1–3), SEO and related links; status draft/published/archived.
- `site_content`: one published row and one draft row per key (homepage, navigation, footer, pages). Visitors read published rows only.
- portfolio-media accepts WebP/PNG/JPEG and MP4/WebM; admins may replace files in place.

**Admin.**
- `/admin` dashboard (real counts: open requests, new this week, film bookings by stage, published content) and recent activity; `/admin/activity` full log.
- Navigation grouped Overview · Business · Content · Brand · Configuration; sidebar on large screens, menu on phones.
- Portfolio: list, order, create, full editor (media and films from the library, SEO, relations), preview of drafts, publish/unpublish with re-validation, archive; delete only once archived and unlinked.
- Products: categories, offerings (fixed/starting/hourly/quote/enquiry pricing with validation and a live price preview), packages and parts, extras, upgrades, deliverables, FAQs, enquiry fields, featured, order, publish; hide instead of delete when referenced. The website + three films + seven-day FrenzSave promotion bundle is kept (its promoted parts can't be removed).
- Content: homepage (sections' order, visibility, headings, buttons and lists; the 3D hero stays first and its statement fixed; draft preview), header navigation (Hire me, Collaborate and Contact always shown; links validated), footer columns, pages and SEO (title, description, share image, keep out of search; home can't be noindex). Every change is a draft until Publish; discard and reset to the built-in wording are confirmed.
- Media library: every public picture and film with preview, search, filters, size, dimensions, date and where it's used; upload, replace in place, delete only when unused. Customer files stay private and are never listed.
- `sitemap.xml` (public pages, substantive projects, offerings, services; leaves out noindex pages, drafts, admin, client and tracking) and robots.txt points to it.

**Checks (production build, port 3217).**
- e2e-admin-content 46/46 (new, `scripts/e2e-admin-content.mjs`): 14 new admin routes redirect signed-out visitors to sign-in; visitors read only published projects and content; a draft project has no page and isn't listed; visitors can't write projects, content, the activity log or media; customer files stay private; sitemap and robots; all nine projects render in the kept order; test rows removed.
- Parity: the home, Work, nine project, Products and Services pages match the pre-Part-12 snapshot (text, links, images, meta).
- e2e-work 126/126, home 83/83, hero 56/56, products 77/77, case studies 57/57, services 66/66, hire 40/40, inquiries 95/95, test:pricing 26, test:previews 34, test:hire 41. Navigation 92/93: the same page-transition timing check as in Part 11 (733–744 ms against 700 ms; animation 460 ms), on code Part 12 does not touch.
- tsc and eslint clean (src). Migrations applied; RLS and the activity trigger tested as visitor and as an aal2 admin in rolled-back transactions; Supabase advisors: only the existing leaked-password setting.
- Lighthouse 13.8 phone: / FCP 1.1–1.4 s, LCP 1.1–1.4 s; /work 1.2/1.4 s; /work/frenzsave-promo 1.1/1.2 s; /products 1.1/1.2 s; /services 1.2/1.3 s; CLS 0; accessibility, best practices, SEO 100. Home blocking time 2.2–2.5 s, mostly unattributable (issue 35); the homepage loads the same script chunks as before Part 12.
- Not run: the signed-in admin screens (no test admin login with an authenticator).
- Screenshots: `docs/screenshots/part-12/` (home, work, a project, products and admin sign-in at 1440, 834 and 390 px).

## Part 12A — Link Hub at linktree.emmanuelstudio.dev (2026-12-12)

**Architecture.** The same Next.js app and Vercel project serve the subdomain: host rewrites in `next.config.ts` send `linktree.*` `/`, `/robots.txt` and `/sitemap.xml` to `/link-hub…`; any other path there goes to the main site in one 308. No second deployment. Hub content is the `site_content` key `link-hub`, so it reuses Part 12's draft → publish, RLS and activity log. The only new table is `link_hub_events`.

**Database** (`20261218120000_link_hub.sql`, applied to iotmsddtwuopocedahgr on 2026-12-13 with `npm run db:push`): allows the `link-hub` content key; `link_hub_events` (time, view/click/handoff, link id, a 32-hex daily visitor hash, referrer category, device category). RLS on, admins read, nobody writes directly (the server writes with the secret key), `anon` revoked.

**Public page** (`src/app/link-hub`, `src/features/link-hub`): server-rendered and cached until the next scheduled change; profile (Link Hub picture, else the brand profile photograph, else initials), social shortcuts, one featured link, sections, contact (opt-in), announcement, footer. Every card shows its real destination. Types: website, social (host must match the platform), WhatsApp (`https://wa.me/<digits>?text=`), email (`mailto:`), phone (`tel:+`), product, project, custom https. Unsafe schemes, credentials, IPs and local hosts are refused at save and again at render. Platform marks from Simple Icons (CC0); no verification badges.

**In-app browsers.** Inside Instagram, TikTok, Facebook, X, LinkedIn, Snapchat or Telegram, web links get "Open in Safari / Chrome / browser" (iOS `x-safari-https://`, Android Chrome intent with the real address as fallback). One attempt on the visitor's tap; if the page is still showing 1.4 s later, a note explains the app's own menu and offers to copy the address. Not guaranteed: apps can block these schemes at any time.

**Analytics.** One beacon per view and per tap; never delays navigation. No IP, user agent or referrer URL stored; the visitor id is HMAC(secret, day|ip|ua), so it changes daily. Bots dropped; repeat views within 30 min and taps within 30 s not counted; 120 events per visitor per hour. A tap is reported as a tap, not as a visit to the destination. Admin view: views, daily uniques, taps, tap rate, week on week, taps by link, sources, devices, 30-day chart with a table view.

**Admin** (`/admin/link-hub`, Content → Link Hub): profile, socials, links (add by type, edit, duplicate, reorder, show/hide, featured, schedule, picture, badge, icon, delete with confirmation), sections, appearance (per-layout background from the media library, column position, darkening, link look, accent, announcement, footer), search and sharing; draft/publish/discard/reset from Part 12; draft preview at phone, tablet and desktop sizes (`/admin/link-hub-preview`); analytics (`/admin/link-hub/analytics`). The sculpture renders and hub pictures appear in the media library with their usage.

**Art.** `scripts/art/link-hub/sculpture.py` (Blender 5.3.1, Cycles, 64 samples): a chrome torus-knot ribbon with three half-twists, three iridescent dispersive glass blades, a champagne inner ribbon and a chrome spine on a basalt plinth, in a charcoal fluted gallery with a champagne floor cove; blue and violet rims light only the sculpture. Separate cameras for desktop (2560×1440), tablet (1640×2186) and phone (1170×2532). `encode.mjs` writes AVIF and WebP at three widths per layout (14–57 KB AVIF) and the 1200×630 sharing image to `public/media/link-hub/`. Raw renders and .blend files stay in `scripts/art/link-hub/renders/` (git-ignored PNGs).

**Checks (production build, port 3217, hub at http://linktree.localhost:3217).**
- `npm run test:link-hub` 58/58: destinations, refused schemes and hosts, WhatsApp/email/phone formats, social hosts, handoff URLs and labels, scheduling, schema refusals, page order, featured, hidden and scheduled links, sections, avatar order, safe fallback, nothing invented in the default.
- `npm run test:link-hub:e2e` 76 passed, 0 failed, 4 skipped after the migration (the skips are the signed-in editor and WhatsApp/contact/social content not yet published): drafts stored but never shown, views and taps recorded, repeats and bots not counted, only the hashed visitor id stored, visitors can't read or write analytics, public load, drafts private, admin routes gated, every link direct and safe, handoff and its fallback note (Instagram iOS, TikTok Android, normal Safari), event endpoint hardening, eight widths 320–1920 (no sideways scroll, art loaded, tap targets ≥ 44 px, CLS < 0.1), reduced motion, canonical/OG/Twitter/robots/sitemap, main site unchanged, hub CSP.
- Regressions: navigation 93/93, work 126/126, home 83/83, hero 56/56, products 77/77, case studies 57/57, services 66/66, hire 40/40, inquiries 95/95, admin content 46/46, pricing 26, previews 34, hire 41. tsc and eslint clean.
- Lighthouse (hub): phone FCP/LCP 0.9–1.1 s, CLS 0.008, accessibility/best practices/SEO 100, blocking time 220–1,730 ms across runs (React's runtime, the same chunks the main site loads); desktop FCP/LCP 0.3 s, TBT 30 ms, CLS 0.
- Not run: signed-in admin screens (no test admin with an authenticator). Supabase advisors after the migration: only the existing leaked-password setting. The test's draft row and stray page views were removed.
- Screenshots: `docs/screenshots/part-12a/` (320, 375, 390, 430, 768, 1024 landscape, 1440, 1920; Instagram view and the fallback note).

**To go live.** In Vercel add the domain `linktree.emmanuelstudio.dev` to this project and the DNS record it shows (usually CNAME `linktree` → `cname.vercel-dns.com`); then set `NEXT_PUBLIC_LINK_HUB_URL=https://linktree.emmanuelstudio.dev` (also sends the main domain's `/link-hub` to the subdomain). Optional `LINK_HUB_SECRET` for the visitor hash (falls back to the Supabase secret key).

### Part 12A revision: Link Hub visual redesign (local, awaiting owner approval)

- Two zones: the sculpture on top, a flowing iridescent ribbon wave, then a warm champagne panel (admin can switch to sand, carton or charcoal).
- Compact buttons: platform icon and short title, no destination URLs. Two per row on phones; from 700 px the page is a centred 34rem card.
- Selected work is the only automatic item (links to /work, description editable, can be hidden). Every other link comes from the admin.
- Link limit: default 8, adjustable in Admin → Link Hub. Up to 8 links plus Selected work fit one screen at 320–1920 px; above 8 the page scrolls.
- Icons follow the platform: by type, or by the address (a website link to tiktok.com shows TikTok) unless the admin picks an icon.
- One "Open in Safari / Chrome" button for in-app browsers (reopens the hub itself).
- Admin: direct "Upload your photo" for the Link Hub avatar (replaces the initials). Dashboard uses a warm carton theme; sign-in and two-step stay black.
- Steady page, zoom kept: pinch-zoom works on every page (no maximum-scale or user-scalable=no, no gesture blocking). The page can't drag sideways (overflow-x: clip), pull-down bounce is contained (overscroll-behavior-y: none, so the browser's sideways back-swipe still works), and controls skip the double-tap-zoom wait (touch-action: manipulation).
- Tests: test:link-hub 62/62; e2e-link-hub 79 passed, 0 failed, 5 skipped. Screenshots in docs/screenshots/part-12a-redesign/.

#### Accessibility correction (local, awaiting approval)
- Removed the zoom lock (viewport maximum-scale/user-scalable and the iOS gesture blocker) and the page-wide touch-action rule.
- axe (WCAG 2.0–2.2 A/AA plus best practice): clean on the Link Hub at 320, 375, 390, 430, tablet, 1440 and 1920, with 0, 8 and 12 links. The meta-viewport failures on the main site are gone.
- Link Hub: 8 links plus Selected work fit one screen at every size; 12 links scroll on phones.
- Suites: link-hub e2e 81 passed, 0 failed, 4 skipped; home 83/83; work 126/126; products 77/77; navigation 93/93; test:link-hub 62/62.
- Test fixes, not rule suppression: the home brand-name check now reads the full name from the header label (it had matched the "EC" initials badge, which the owner's new profile photo replaced); the Link Hub bot check uses a referrer/device pair live visitors don't produce in the same minute.

#### Link Hub: half-screen layout, gallery-wall background, larger buttons (2026-12-14, local, awaiting approval)
- Layout: the picture and profile take the top half of the screen; the buttons start at the middle and any further links continue below (the page scrolls). Measured: panel starts at 284/568 (320 px), 422/844 (390 px), 466/932 (430 px); with 12 links the page scrolls and nothing overflows sideways. From 700 px the card keeps the same split (top 46% of the screen, up to 26rem).
- Background: the rendered sculpture is removed (its 18 files deleted). The built-in picture is now the Work page's daylight gallery wall (black frames, brass), cropped square around the frames, at 480/720/960 px in AVIF and WebP (4–10 KB each), stored under /media/link-hub so the subdomain serves it. It fades into the panel colour; the name and title are in the panel's dark ink. A hub that still points at a sculpture file shows the new picture. Admins can still replace it from the media library.
- Buttons: taller (61 px, was 46; the main button 87 px), larger Outfit titles, a lacquer gradient with soft depth, and icons in a round well. Two per row on every screen size. On phones under 360 px the arrow circle is hidden so the main title fits.
- Main button: "Selected work" is now "Start or view project", linking to the main site's landing page (/) instead of /work. New default line: "Start a new project, or view websites, apps, products and films." A hub saved with the old default line shows the new one; an owner's own wording stays. The analytics id stays `selected-work` so past taps still count; the admin and analytics labels use the new name.
- Checks: typecheck clean, lint clean, build passed; test:link-hub 62/62 (plus the old-wording case); e2e-link-hub 82 passed, 0 failed, 3 skipped. Screenshots in docs/screenshots/part-12a-half/.

## Frenzsave removed from the public site (2026-12-23)

- The two Frenzsave projects, the promo film (`public/media/frenzsave-promo`), its pictures and the live link are gone.
- What is saved in the database is unchanged. Every public read goes through `src/lib/public-content.ts`, which leaves
  out links, projects and pictures that lead there and rewords sentences that name it (the launch bundle keeps its
  week of promotion). The admin still shows what was saved.
- Checked by `npm run test:previews`.

# Emmanuel Chris — Studio Platform

Personal technology portfolio and consultancy platform. Built in 18 controlled
stages; this repository currently contains **Part 01 — foundation & design system** ,
**Part 02 — dynamic brand identity & brand management** and
**Part 03 — global navigation, page transitions & responsive layout**.
Progress, verification results and open issues for every part are tracked in
[docs/BUILD_REPORT.md](docs/BUILD_REPORT.md).

## Stack

Next.js 16 (App Router, Cache Components, Turbopack) · React 19 · TypeScript (strict)
· Tailwind CSS 4 · GSAP + ScrollTrigger · Motion (Framer Motion) · Three.js /
React Three Fiber / Drei · Supabase (`@supabase/ssr`) · React Hook Form + Zod ·
Lucide icons.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional — the app runs without Supabase
npm run dev                  # http://localhost:3000
```

| Script              | Purpose                                      |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Development server                           |
| `npm run build`     | Production build                             |
| `npm start`         | Serve the production build                   |
| `npm run typecheck` | Generate route types + `tsc --noEmit`        |
| `npm run lint`      | ESLint (Next core-web-vitals + TypeScript)   |
| `npm run check`     | typecheck → lint → build                     |
| `npm run db:push`   | Apply `supabase/migrations` (needs `SUPABASE_DB_URL`) |
| `npm run db:status` | Compare local and remote migrations          |
| `npm run db:advisors` | Supabase security & performance advisors    |
| `npm run test:brand` | Database & security tests against the real project (creates and removes temporary users) |
| `npm run test:brand:e2e -- <url> <dir>` | Headless-Chrome test of the brand admin against a running server |
| `npm run test:nav -- <url> <dir>` | Headless-Chrome test of navigation, menu, transitions, layout and accessibility (`EXPECT_BRAND=populated` when the brand has logo/contact/socials) |
| `npm run test:hero -- <url> <dir>` | Headless-Chrome (real GPU) test of the 3D hero: layout at 4 sizes, deferred mount, pause off screen, GPU cleanup, reduced motion, no-WebGL fallback, three.js isolation, LCP/CLS |
| `npm run hero:poster -- <url>` | Re-render the hero poster (`hero-poster.webp`) from the live scene; run after changing the sculpture |

Design-system preview: **`/foundation`** (temporary, not indexed).
Health check: **`/api/health`**.
Admin: **`/admin/sign-in`** → **`/admin/brand`** (Brand Identity editor).

## Structure

```
src/
  app/
    (public)/        public site — layout (header/footer), template (view transition),
                     work, products, services, about, contact, privacy, terms
      foundation/    TEMPORARY design-system preview (+ _components demos)
    admin/           sign-in + (protected)/ overview and brand editor (noindex)
    client/          client-portal boundary (placeholder, noindex)
    api/health/      liveness endpoint
    layout.tsx       root: fonts, metadata, skip link, background, motion
    globals.css      Tailwind theme mapping + typography utilities
  components/
    ui/              Button, TextLink, Card, Badge, Divider, Input, Select,
                     Textarea, Field, Modal, Tooltip, Spinner, Skeleton
    layout/          Container, Section, Eyebrow, Grid, PageIntro, SiteFooter,
                     ScrollState, FloatingLayer, SkipLink, AmbientBackground
    navigation/      SiteHeader, MobileMenu, NavLink, AnchorScroll, BackToTop
    animations/      Reveal (GSAP), MotionProvider, PageTransition
    3d/              SceneSlot, SceneCanvas, pipeline check (temporary)
    shared/          ErrorState
  features/          one folder per business domain (see features/README.md)
    branding/        brand identity: types, schema, cached getBrand(), metadata,
                     server actions, editor + live preview
    auth/            admin sign-in / sign-out actions and form
  lib/
    supabase/        env, browser/server/public/admin clients, proxy session, storage
    auth/admin.ts    server-side admin check (getAdminSession / requireAdmin)
    animation/       GSAP registration + conventions, shared presets
    three/           WebGL detection, device tier
    validation/      shared Zod primitives
    security/        safe redirect validation
    utils/           cn()
  hooks/             useMediaQuery, usePrefersReducedMotion
  config/            site URL, navigation (links, CTA, footer columns), JS design tokens
  styles/tokens.css  design tokens (source of truth)
  types/database.ts  Supabase schema types
supabase/migrations/ SQL migrations (RLS, storage policies, audit log)
scripts/             db push/status, brand verification tests
  proxy.ts           Supabase session refresh for /admin, /client, /api
```

## Design system

- **Tokens:** `src/styles/tokens.css` (CSS variables) → exposed as Tailwind
  utilities in `globals.css` (`bg-surface`, `text-ink-muted`, `border-line`,
  `text-champagne`, `py-section`, `px-gutter`, `p-card`, `gap-component` …).
  Tailwind's default palette is disabled on purpose — use semantic tokens.
- **Surfaces:** dark by default; add `data-surface="light"` (or
  `<Section surface="light">`) to re-theme a subtree to warm ivory.
- **Type:** the FrenzSave download-page fonts: **Outfit** (display / large
  headings, brand name), **Hanken Grotesk** (body, UI) and **Sora** (small
  headings, `type-h3`). Emphasis inside a heading uses Outfit Light
  (`type-editorial`). Use the
  `type-display | type-h1 | type-h2 | type-h3 | type-body-lg | type-body |
  type-body-sm | type-label | type-nav | type-meta | type-editorial` utilities.
- **JS tokens:** `src/config/design-tokens.ts` mirrors colours and motion
  timings for GSAP / Three.js. Keep it in sync with `tokens.css`.

## Conventions

- Server Components by default; `"use client"` only for interaction.
- **Cache Components:** anything reading `cookies()` / the session (e.g.
  `createSupabaseServerClient`) must render inside `<Suspense>`. Public,
  cacheable reads use `createSupabasePublicServerClient()`.
- **Animation:** import GSAP only from `@/lib/animation/gsap`; animate inside
  `useGSAP` with a scope; transforms/opacity only; gate with
  `gsap.matchMedia()` for reduced motion. Don't hide LCP content behind JS.
- **3D:** wrap scenes in `<SceneSlot>` and load the scene module with
  `next/dynamic(..., { ssr: false })` so three.js never ships in the initial
  bundle. Pause rendering when `inView` is false.
- **Secrets:** only `NEXT_PUBLIC_*` values reach the browser. The admin client
  (`lib/supabase/admin.ts`) is `server-only`.

## Supabase setup

1. Create a project at supabase.com (Free plan).
2. Project Settings → API: copy the **Project URL** and **publishable key**
   (or legacy anon key) into `.env.local`.
3. Also add `SUPABASE_SECRET_KEY` (server only) and `SUPABASE_DB_URL` — the
   **Session pooler** connection string (Connect → Session pooler).
4. `npm run db:push` to apply the migrations, then restart the dev server.
   `/api/health` reports `supabaseConfigured: true`.
5. Grant an administrator (none exists by default): create the user in
   Authentication → Users → Add user (auto-confirm), then in SQL Editor:
   ```sql
   insert into public.admin_users (user_id, note)
   select id, 'owner' from auth.users where email = 'you@example.com';
   ```
6. Recommended: turn off public sign-ups (Authentication → Sign In / Providers).
7. After schema changes, regenerate types:
   `npx supabase gen types typescript --project-id <ref> > src/types/database.ts`

## Brand identity

Everything about the brand (name, logos, favicon, contact, socials, currency,
SEO) is read through `getBrand()` from `@/features/branding/server` — never
hard-code it. Edit and publish at `/admin/brand`; publishing refreshes the
cache site-wide. With no published row (or no Supabase), `defaultBrand` is used.

## Navigation & layout

- **Links** live in `src/config/navigation.ts` — header, mobile menu and footer
  all read from it. Admin/client navigation never goes there.
- **Scroll-driven styling:** `<ScrollState>` sets `html[data-scrolled]` and
  `html[data-scrolled-far]`; style with `in-data-scrolled:` /
  `in-data-scrolled-far:` instead of adding scroll listeners.
- **Page transitions** are React `<ViewTransition>` in `(public)/template.tsx`
  (CSS classes `page-enter` / `page-exit` in `globals.css`). The header is
  anchored with `view-transition-name: site-header`.
- **Scrolling:** no global smooth scroll (it would animate Back/Forward
  restoration). Same-page `#anchor` links glide via `<AnchorScroll>`.
- **Layout:** `--header-height`, safe-area-aware `px-gutter`, breakpoints
  sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536 · 3xl 1920, and `<Grid layout="cards|showcase|dense|pricing|editorial">`.

## Homepage hero (3D)

- `src/features/home/hero/hero.tsx` (server) renders the copy from the brand
  service plus `hero-content.ts`; `hero-visual.tsx` mounts the scene through
  `SceneSlot` with `deferUntilIdle`, so three.js loads only on the homepage,
  after the page's load event.
- The sculpture (`scene/`) is fully procedural: petals and blobs in
  `geometry.ts`, the core/halo shaders in `core-material.ts`, everything else
  in `sculpture-scene.tsx`. Shaders are pre-compiled in parallel before the
  sculpture is shown; the poster stays up until the first real frame.
- The poster is also the no-WebGL experience. Re-capture it with
  `npm run hero:poster` whenever the sculpture changes.
- Reduced motion renders one still frame; the scene pauses off screen and is
  torn down (WebGL context released) when you navigate away.

#   e m m a n u e l s t u d i o  
 
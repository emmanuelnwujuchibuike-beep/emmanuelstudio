/**
 * Deployment-level site configuration.
 *
 * Brand identity (name, tagline, descriptions…) is NOT here — it lives in
 * the database and is read through `getBrand()` from
 * `@/features/branding/server`, with defaults in `features/branding/defaults.ts`.
 */
export function getSiteUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    return new URL(raw && raw.length > 0 ? raw : "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

/**
 * Live website previews: which addresses may be linked to or shown inside a
 * project page. Pure functions (safe anywhere); the embed check that fetches
 * the site is in preview-check.ts.
 *
 * An address is used only if it is https, has no credentials or odd port, and
 * its host is on this list. Adding a host here is the administrator's
 * approval (Part 12 moves the list to the admin).
 */
export const PREVIEW_HOSTS: readonly string[] = ["www.frenzsave.com", "frenzsave.com"];

/** Other addresses this portfolio is reached at, besides its canonical one. */
const KNOWN_ALIASES = ["https://emmanuelstudio-one.vercel.app"];

/** Every origin a visitor may be on: the canonical one, its www/non-www twin, and known aliases. */
export function ourOrigins(canonical: string): string[] {
  const url = new URL(canonical);
  const twin = new URL(canonical);
  twin.hostname = url.hostname.startsWith("www.") ? url.hostname.slice(4) : `www.${url.hostname}`;
  return [...new Set([url.origin, ...(url.hostname === "localhost" ? [] : [twin.origin]), ...KNOWN_ALIASES])];
}

/** The address, cleaned, or null when it must not be used. */
export function safePreviewUrl(raw: string | null | undefined, hosts: readonly string[] = PREVIEW_HOSTS): URL | null {
  if (!raw || raw.length > 2048) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null; // no javascript:, data:, http:, file: …
  if (url.username || url.password || url.port) return null;
  if (!hosts.includes(url.hostname.toLowerCase())) return null;
  url.hash = "";
  return url;
}

/**
 * Whether a site's own headers let another site frame it, decided the way
 * browsers decide: CSP frame-ancestors when the site sends it (browsers then
 * ignore X-Frame-Options), otherwise X-Frame-Options. Never works around either.
 */
export function framingAllowed(headers: { xFrameOptions: string | null; csp: string | null }, ourOrigin: string): boolean {
  const hasAncestors = !!headers.csp && /(^|[;,])\s*frame-ancestors\b/i.test(headers.csp);
  const xfo = headers.xFrameOptions?.trim().toLowerCase();
  if (!hasAncestors && xfo && (xfo === "deny" || xfo === "sameorigin" || xfo.startsWith("allow-from"))) return false;
  const directive = headers.csp
    ?.split(",") // several policies: each must allow it
    .map((policy) =>
      policy
        .split(";")
        .map((d) => d.trim().toLowerCase())
        .find((d) => d.startsWith("frame-ancestors")),
    );
  if (!directive) return true;
  const origin = ourOrigin.toLowerCase();
  return directive.every((d) => {
    if (!d) return true;
    const sources = d.split(/\s+/).slice(1);
    if (sources.includes("'none'")) return false;
    return sources.some((src) => {
      if (src === "*") return true;
      if (src === "'self'") return false; // 'self' is their origin, not ours
      if (src === "https:") return origin.startsWith("https:");
      if (src.includes("*.")) {
        const [scheme, host] = src.includes("://") ? src.split("://") : [null, src];
        const suffix = host!.replace("*.", ".");
        const ours = new URL(origin);
        return (!scheme || ours.protocol === `${scheme}:`) && ours.hostname.endsWith(suffix);
      }
      return src.replace(/\/$/, "") === origin;
    });
  });
}

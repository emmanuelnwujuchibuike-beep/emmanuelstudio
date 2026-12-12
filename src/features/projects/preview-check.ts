import "server-only";

import { cacheLife } from "next/cache";
import { framingAllowed, ourOrigins, safePreviewUrl } from "./preview";

export interface PreviewState {
  url: string;
  label: string;
  /** Shown inside the page: asked for, approved, and allowed by the site for at least one of our addresses. */
  embeddable: boolean;
  /** Our addresses the site allows to frame it; the browser embeds only on one of these. */
  origins: string[];
  /** Why it is not shown inside the page, for the fallback note. */
  reason: "not-requested" | "blocked-by-site" | "unreachable" | null;
}

/**
 * Asks the site whether it may be framed, from the server, once a day. A
 * failure or a refusal means "link only": the visitor still gets the real
 * site in a new tab, and the page shows screens instead.
 */
async function originsAllowedToFrame(url: string, candidates: string[]): Promise<string[] | null> {
  "use cache";
  cacheLife("days");
  try {
    const response = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(6000), headers: { "user-agent": "portfolio-preview-check" } });
    // A redirect elsewhere must land on an approved host too.
    if (!safePreviewUrl(response.url)) return [];
    const headers = { xFrameOptions: response.headers.get("x-frame-options"), csp: response.headers.get("content-security-policy") };
    return candidates.filter((origin) => framingAllowed(headers, origin));
  } catch {
    cacheLife("hours");
    return null;
  }
}

/** The preview a project page may offer, or null when the address is not safe to use. */
export async function getPreview(preview: { url: string; label: string; embed: boolean } | null | undefined, canonicalOrigin: string): Promise<PreviewState | null> {
  const url = safePreviewUrl(preview?.url);
  if (!preview || !url) return null;
  if (!preview.embed) return { url: url.href, label: preview.label, embeddable: false, origins: [], reason: "not-requested" };
  const allowed = await originsAllowedToFrame(url.href, ourOrigins(canonicalOrigin));
  return {
    url: url.href,
    label: preview.label,
    embeddable: !!allowed?.length,
    origins: allowed ?? [],
    reason: allowed?.length ? null : allowed ? "blocked-by-site" : "unreachable",
  };
}

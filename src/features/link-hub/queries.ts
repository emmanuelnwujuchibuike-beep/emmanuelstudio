import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { getBrand } from "@/features/branding/server";
import { CONTENT_CACHE_TAG, getPublishedContent } from "@/features/content/queries";
import { resolveMediaSrc } from "@/features/projects/stored";
import { nextScheduleChange } from "./destination";
import { hubFrom, resolveHub, type ResolvedHub } from "./resolve";

/** Media-library references as URLs, for resolveHub. */
export const hubMediaUrl = (ref: string): string | null => {
  const r = resolveMediaSrc(ref);
  return r ? (typeof r === "string" ? r : r.src) : null;
};

export { hubFrom, resolveHub, type ArtSet, type ResolvedHub, type ResolvedLink } from "./resolve";

/**
 * The published hub, rendered once and cached. Scheduled links appear and
 * disappear on time: the cache lives only until the next scheduled change.
 */
export async function getLinkHub(): Promise<ResolvedHub> {
  "use cache";
  cacheTag(CONTENT_CACHE_TAG);
  const [brand, stored] = await Promise.all([getBrand(), getPublishedContent("link-hub")]);
  const content = hubFrom(stored, brand);
  const now = Date.now();
  const next = nextScheduleChange(content.links, now);
  if (next) {
    const seconds = Math.max(60, Math.ceil((next - now) / 1000));
    cacheLife({ stale: 30, revalidate: seconds, expire: Math.max(seconds * 2, 3600) });
  } else {
    cacheLife("hours");
  }
  return resolveHub(content, brand, now, hubMediaUrl);
}

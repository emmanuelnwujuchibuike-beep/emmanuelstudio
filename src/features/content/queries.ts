import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicServerClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type { ContentKey, SiteContentMap } from "./types";

/** Expired (updateTag) whenever site content is published. */
export const CONTENT_CACHE_TAG = "site-content";

/**
 * The published edits for one key, or {} when there are none (or the table
 * isn't there yet). Cached across requests; the public site never waits on it.
 */
export async function getPublishedContent<K extends ContentKey>(key: K): Promise<SiteContentMap[K]> {
  "use cache";
  cacheTag(CONTENT_CACHE_TAG);
  cacheLife("days");

  const supabase = createSupabasePublicServerClient();
  if (!supabase) return {} as SiteContentMap[K];
  try {
    const { data, error } = await supabase.from("site_content").select("content").eq("key", key).eq("published", true).maybeSingle();
    if (!error) return (data?.content ?? {}) as SiteContentMap[K];
    if (error.code !== "PGRST205") console.error(`[content] Could not load ${key}:`, error.message);
  } catch (error) {
    console.error(`[content] ${key} lookup failed:`, error);
  }
  cacheLife("minutes");
  return {} as SiteContentMap[K];
}

export interface ContentEditorState<K extends ContentKey> {
  /** What the editor shows: the draft when there is one, else what is live. */
  draft: SiteContentMap[K];
  published: SiteContentMap[K];
  hasDraft: boolean;
  /** Published edits exist (otherwise the site shows the built-in wording). */
  hasLive: boolean;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
  error: string | null;
}

/** Both rows for the admin (signed-in session; callers verify the admin first). */
export async function getContentForAdmin<K extends ContentKey>(key: K): Promise<ContentEditorState<K>> {
  const empty = { draft: {}, published: {}, hasDraft: false, hasLive: false, draftUpdatedAt: null, publishedAt: null } as unknown as ContentEditorState<K>;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ...empty, error: "Supabase is not configured." };
  const { data, error } = await supabase.from("site_content").select("published, content, updated_at").eq("key", key);
  if (error) {
    return {
      ...empty,
      error: error.code === "PGRST205" ? "The site content table was not found. Apply the database migrations (npm run db:push)." : "The content could not be loaded.",
    };
  }
  const draft = data.find((r) => !r.published);
  const live = data.find((r) => r.published);
  const published = (live?.content ?? {}) as SiteContentMap[K];
  return {
    draft: (draft?.content ?? published) as SiteContentMap[K],
    published,
    hasDraft: Boolean(draft),
    hasLive: Boolean(live),
    draftUpdatedAt: draft?.updated_at ?? null,
    publishedAt: live?.updated_at ?? null,
    error: null,
  };
}

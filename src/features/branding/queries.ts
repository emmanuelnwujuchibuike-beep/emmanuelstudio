import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicServerClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { defaultBrand } from "./defaults";
import { columnsToBrand } from "./mappers";
import type { BrandIdentity, BrandSettingsRow } from "./types";

/** Cache tag invalidated (with updateTag) whenever a brand is published. */
export const BRAND_CACHE_TAG = "brand";

/**
 * The published brand identity — the single source every page, layout,
 * metadata function and later feature reads from.
 *
 * - Cached across requests (`use cache`, tagged "brand") and refreshed the
 *   moment an administrator publishes; no query per request.
 * - Cookie-less client: reads only the published row allowed by RLS, so it
 *   is safe inside a shared cache.
 * - Never throws: missing credentials, a missing table or a network failure
 *   all fall back to the built-in Emmanuel Chris defaults. Failures are cached
 *   briefly so the site retries soon rather than serving defaults for days.
 */
export async function getBrand(): Promise<BrandIdentity> {
  "use cache";
  cacheTag(BRAND_CACHE_TAG);

  const supabase = createSupabasePublicServerClient();
  if (!supabase) {
    cacheLife("days");
    return defaultBrand;
  }

  try {
    const { data, error } = await supabase
      .from("brand_settings")
      .select("*")
      .eq("published", true)
      .maybeSingle();

    if (error) {
      console.error("[brand] Could not load published brand:", error.message);
      cacheLife("minutes");
      return defaultBrand;
    }

    cacheLife("days");
    return data ? columnsToBrand(data, { source: "database", updatedAt: data.updated_at }) : defaultBrand;
  } catch (error) {
    console.error("[brand] Brand lookup failed:", error);
    cacheLife("minutes");
    return defaultBrand;
  }
}

export interface BrandEditorState {
  draft: BrandSettingsRow | null;
  published: BrandSettingsRow | null;
  /** Set when the table is missing or unreadable (e.g. migration not applied). */
  error: string | null;
}

/**
 * Draft + published rows for the admin editor. Uncached and bound to the
 * administrator's session (RLS returns the draft only to admins). Callers
 * must already have verified the admin with `requireAdmin()`.
 */
export async function getBrandEditorState(): Promise<BrandEditorState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { draft: null, published: null, error: "Supabase is not configured." };

  const { data, error } = await supabase.from("brand_settings").select("*");
  if (error) {
    return {
      draft: null,
      published: null,
      error: /brand_settings/.test(error.message)
        ? "The brand_settings table was not found. Apply the database migrations (npm run db:push)."
        : error.message,
    };
  }
  return {
    draft: data.find((row) => !row.published) ?? null,
    published: data.find((row) => row.published) ?? null,
    error: null,
  };
}

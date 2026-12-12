import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicServerClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type { CommercialSettingsRow, HireEngagementTypeRow, HirePackageRow } from "@/types/database";
import { rowToPackageClient as rowToPackage, rowToType as toType } from "./mapping";
import { engagementTypeOrder } from "./budget";
import type { EngagementType, HirePackage } from "./types";

/** Expire with updateTag whenever the admin saves a package or an arrangement. */
export const HIRE_CACHE_TAG = "hire";

const byOrder = (a: EngagementType, b: EngagementType) => engagementTypeOrder.indexOf(a.id) - engagementTypeOrder.indexOf(b.id);

export interface HireCatalogue {
  /** Switched-on arrangements, in order. */
  types: EngagementType[];
  /** Published packages whose arrangement is on, in display order. */
  packages: HirePackage[];
}

/**
 * What visitors see on /hire and the home page. Rights come from RLS: hidden
 * packages and switched-off arrangements never reach here. Never throws.
 */
export async function getHireCatalogue(): Promise<HireCatalogue> {
  "use cache";
  cacheTag(HIRE_CACHE_TAG);
  cacheLife("days");

  const db = createSupabasePublicServerClient();
  if (db) {
    try {
      const [types, packages] = await Promise.all([
        db.from("hire_engagement_types").select("*").eq("enabled", true).order("sort_order"),
        db.from("hire_packages").select("*").eq("published", true).order("sort_order").order("title"),
      ]);
      if (!types.error && !packages.error) {
        const list = types.data.map(toType).sort(byOrder);
        const map = new Map(list.map((t) => [t.id, t]));
        return {
          types: list,
          packages: packages.data.flatMap((p) => (map.has(p.engagement_type) ? [rowToPackage(p, map.get(p.engagement_type)!)] : [])),
        };
      }
      const error = types.error ?? packages.error!;
      if (error.code !== "PGRST205") console.error("[hire] Could not load:", error.message);
    } catch (error) {
      console.error("[hire] Lookup failed:", error);
    }
  }
  cacheLife("minutes");
  return { types: [], packages: [] };
}

/** Published packages, featured first: the home page's Hire section. */
export async function getActiveHirePackages(): Promise<HirePackage[]> {
  const { packages } = await getHireCatalogue();
  return [...packages].sort((a, b) => Number(b.featured) - Number(a.featured));
}

export interface HireAdminData {
  types: HireEngagementTypeRow[];
  packages: HirePackageRow[];
  settings: CommercialSettingsRow | null;
  error: string | null;
}

/** Everything, hidden included, for the admin. Read with the admin's own session. */
export async function getHireForAdmin(): Promise<HireAdminData> {
  const db = await createSupabaseServerClient();
  const empty = { types: [], packages: [], settings: null };
  if (!db) return { ...empty, error: "Supabase is not configured." };
  const [types, packages, settings] = await Promise.all([
    db.from("hire_engagement_types").select("*").order("sort_order"),
    db.from("hire_packages").select("*").order("sort_order").order("title"),
    db.from("commercial_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  const error = types.error ?? packages.error ?? settings.error;
  if (error) {
    console.error("[hire] Admin read failed:", error.code, error.message);
    return { ...empty, error: "The hiring settings could not be loaded. Please refresh." };
  }
  return { types: types.data ?? [], packages: packages.data ?? [], settings: settings.data, error: null };
}

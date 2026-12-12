import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicServerClient, createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json, ServiceRow } from "@/types/database";
import { engagements, pathwayOrder } from "./pathways";
import type { EngagementId, PathwayId, Service, ServiceGroup } from "./types";

/** Expire with updateTag whenever the admin saves a service. */
export const SERVICES_CACHE_TAG = "services";

const pairs = <K extends string>(value: Json, a: K, b: K) =>
  (Array.isArray(value) ? value : []).flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const x = (item as Record<string, unknown>)[a];
    const y = (item as Record<string, unknown>)[b];
    return typeof x === "string" && x.trim() && typeof y === "string" && y.trim() ? [{ [a]: x, [b]: y } as Record<K, string>] : [];
  });

export function rowToService(row: ServiceRow): Service {
  const offered = row.pathways.filter((p): p is PathwayId => (pathwayOrder as string[]).includes(p));
  return {
    slug: row.slug,
    title: row.title,
    verb: row.verb,
    situation: row.situation,
    summary: row.summary,
    problems: row.problems,
    deliverables: row.deliverables,
    capabilities: row.capabilities,
    audiences: row.audiences,
    engagements: row.engagements.filter((e): e is EngagementId => e in engagements),
    process: pairs(row.process, "title", "text") as Service["process"],
    faqs: pairs(row.faqs, "question", "answer") as Service["faqs"],
    projectSlugs: row.project_slugs,
    productSlugs: row.product_slugs,
    pathways: offered,
    primaryPathway: offered.includes(row.primary_pathway as PathwayId) ? (row.primary_pathway as PathwayId) : (offered[0] ?? "paid"),
    featured: row.featured,
    seo: { title: row.seo_title, description: row.seo_description },
  };
}

/**
 * Published services in their display order. Visitors' rights come from RLS:
 * hidden services never reach this function. Never throws: no database, no services.
 */
export async function getServices(): Promise<Service[]> {
  "use cache";
  cacheTag(SERVICES_CACHE_TAG);
  cacheLife("days");

  const db = createSupabasePublicServerClient();
  if (!db) return [];
  try {
    const { data, error } = await db.from("services").select("*").eq("published", true).order("sort_order").order("title");
    if (!error) return data.map(rowToService);
    if (error.code !== "PGRST205") console.error("[services] Could not load:", error.message);
  } catch (error) {
    console.error("[services] Lookup failed:", error);
  }
  cacheLife("minutes");
  return [];
}

export async function getService(slug: string): Promise<Service | null> {
  return (await getServices()).find((s) => s.slug === slug) ?? null;
}

const VERBS = ["Build", "Improve", "Promote", "Advise"] as const;

/** The home page ledger: services grouped by what happens. */
export async function getServiceGroups(): Promise<ServiceGroup[]> {
  const services = await getServices();
  return VERBS.flatMap((verb) => {
    const group = services.filter((s) => s.verb === verb);
    if (!group.length) return [];
    return [
      {
        id: verb.toLowerCase(),
        verb,
        situation: group[0]!.situation,
        ...(verb === "Promote" ? { link: { label: "Watch the work", href: "/work#motion-graphics" } } : {}),
        services: group.map((s) => ({ slug: s.slug, name: s.title, items: s.deliverables })),
      },
    ];
  });
}

/** Every service, hidden ones too, for the admin. Uses the admin's own session (RLS). */
export async function getServicesForAdmin(): Promise<{ services: ServiceRow[]; error: string | null }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { services: [], error: "Supabase is not configured." };
  const { data, error } = await supabase.from("services").select("*").order("sort_order").order("title");
  if (error) {
    console.error("[services] admin read failed:", error.code, error.message);
    return { services: [], error: error.code === "PGRST205" ? "Apply the database migrations (npm run db:push)." : "Services could not be loaded." };
  }
  return { services: data, error: null };
}

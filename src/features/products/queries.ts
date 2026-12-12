import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import type { Json, Tables } from "@/types/database";
import type { AudienceStat, Category, Extra, Offering, PackageComponent, Pricing, ProductSummary, Promotion, Spec } from "./types";

/** Expire with updateTag whenever the admin (Part 12) changes the catalogue. */
export const CATALOGUE_CACHE_TAG = "catalogue";

const list = <T>(value: Json, pick: (item: Record<string, unknown>) => T | null): T[] =>
  Array.isArray(value)
    ? value.flatMap((item) => (item && typeof item === "object" && !Array.isArray(item) ? (pick(item as Record<string, unknown>) ?? []) : []))
    : [];
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);

const specs = (value: Json): Spec[] =>
  list(value, (o) => (text(o.label) && text(o.value) ? { label: o.label as string, value: o.value as string } : null));

interface Catalogue {
  categories: Category[];
  offerings: Offering[];
  audience: AudienceStat[];
}

const EMPTY: Catalogue = { categories: [], offerings: [], audience: [] };

/**
 * Everything published, in one cached read: the catalogue is small, and one
 * snapshot keeps every page consistent. Visitors' rights come from RLS (the
 * publishable key): unpublished rows, private prices and private pricing
 * notes never reach this function. Never throws: no database, empty catalogue.
 */
async function getCatalogue(): Promise<Catalogue> {
  "use cache";
  cacheTag(CATALOGUE_CACHE_TAG);
  cacheLife("days");

  const db = createSupabasePublicServerClient();
  if (!db) return EMPTY;
  try {
    const [cats, products, pricing, components, configs, links, placements, variants, upgrades, audience] = await Promise.all([
      db.from("product_categories").select("*").eq("published", true).order("sort_order"),
      db.from("products").select("*").eq("published", true).order("sort_order"),
      db.from("product_pricing").select("*").eq("public", true),
      db.from("package_components").select("*").order("sort_order"),
      db.from("promotion_configs").select("*"),
      db.from("promotion_config_placements").select("*"),
      db.from("promotion_placements").select("*").eq("operational", true).order("sort_order"),
      db.from("product_variants").select("*").order("sort_order"),
      db.from("product_upgrades").select("*").order("sort_order"),
      db.from("audience_stats").select("*").eq("approved", true).order("sort_order"),
    ]);
    const failed = [cats, products, pricing, components, configs, links, placements, variants, upgrades, audience].find((r) => r.error);
    if (failed?.error) {
      // PGRST205: the tables are not there yet (migration not applied).
      if (failed.error.code !== "PGRST205") console.error("[catalogue] Could not load:", failed.error.message);
      cacheLife("minutes");
      return EMPTY;
    }
    // Offers with an end date: re-read hourly so they close on time.
    if (products.data!.some((p) => p.available_until)) cacheLife("hours");
    return assemble({
      cats: cats.data!, products: products.data!, pricing: pricing.data!, components: components.data!,
      configs: configs.data!, links: links.data!, placements: placements.data!, variants: variants.data!,
      upgrades: upgrades.data!, audience: audience.data!,
    });
  } catch (error) {
    console.error("[catalogue] Lookup failed:", error);
    cacheLife("minutes");
    return EMPTY;
  }
}

function assemble(rows: {
  cats: Tables<"product_categories">[];
  products: Tables<"products">[];
  pricing: Tables<"product_pricing">[];
  components: Tables<"package_components">[];
  configs: Tables<"promotion_configs">[];
  links: Tables<"promotion_config_placements">[];
  placements: Tables<"promotion_placements">[];
  variants: Tables<"product_variants">[];
  upgrades: Tables<"product_upgrades">[];
  audience: Tables<"audience_stats">[];
}): Catalogue {
  const categories = new Map(rows.cats.map((c) => [c.id, { slug: c.slug, name: c.name, description: c.description }]));
  const slugOf = new Map(rows.products.map((p) => [p.id, p.slug]));
  const prices = new Map<string, Pricing>(
    rows.pricing.map((p) => [
      p.product_id,
      {
        model: p.model,
        amount: p.amount === null ? null : Number(p.amount),
        currency: p.currency,
        originalAmount: p.original_amount === null ? null : Number(p.original_amount),
        intervalLabel: p.interval_label,
        note: p.note,
      },
    ]),
  );
  const placementById = new Map(rows.placements.map((p) => [p.id, { name: p.name, description: p.description, formats: p.formats }]));
  const promotionByComponent = new Map<string, Promotion>(
    rows.configs.map((c) => [
      c.component_id,
      {
        durationDays: c.duration_days,
        startsOn: c.starts_on,
        endsOn: c.ends_on,
        formats: c.formats,
        requirements: c.submission_requirements,
        targeting: c.targeting,
        approval: c.approval_process,
        reporting: c.reporting,
        status: c.status,
        placements: rows.links.filter((l) => l.config_id === c.id).flatMap((l) => placementById.get(l.placement_id) ?? []),
      },
    ]),
  );
  const extras = (from: Tables<"product_variants">[], id: string): Extra[] =>
    from
      .filter((e) => e.product_id === id)
      .map((e) => ({ id: e.id, name: e.name, description: e.description, price: { amount: e.amount === null ? null : Number(e.amount), currency: e.currency } }));

  const offerings: Offering[] = rows.products.map((p) => ({
    id: p.id,
    slug: p.slug,
    kind: p.kind,
    offeringType: p.offering_type,
    category: (p.category_id && categories.get(p.category_id)) || null,
    name: p.name,
    tagline: p.tagline,
    summary: p.summary,
    description: p.description,
    included: p.included,
    deliverables: p.deliverables,
    exclusions: p.exclusions,
    process: list(p.process, (o) => (text(o.title) && text(o.text) ? { title: o.title as string, text: o.text as string } : null)),
    faqs: list(p.faqs, (o) => (text(o.question) && text(o.answer) ? { question: o.question as string, answer: o.answer as string } : null)),
    timeline: p.timeline,
    paymentTerms: p.payment_terms,
    exampleSlugs: p.example_slugs,
    coverKey: p.cover_key,
    enquiryFields: p.enquiry_fields,
    availability: p.availability,
    slotsRemaining: p.slots_remaining,
    availableUntil: p.available_until,
    expired: p.available_until !== null && new Date(p.available_until).getTime() < Date.now(),
    featured: p.featured,
    recommended: p.recommended,
    pricing: prices.get(p.id) ?? null,
    components: rows.components
      .filter((c) => c.package_id === p.id)
      .map(
        (c): PackageComponent => ({
          id: c.id,
          name: c.name,
          description: c.description,
          category: c.category,
          quantity: c.quantity,
          specification: specs(c.specification),
          inclusion: c.inclusion,
          // The database already refuses a price on an included part; this keeps it so.
          extra: c.inclusion === "optional" ? { amount: c.additional_amount === null ? null : Number(c.additional_amount), currency: c.currency } : { amount: null, currency: null },
          dependsOn: c.depends_on,
          linkedSlug: (c.linked_product_id && slugOf.get(c.linked_product_id)) || null,
          promotion: promotionByComponent.get(c.id) ?? null,
        }),
      ),
    variants: extras(rows.variants, p.id),
    upgrades: extras(rows.upgrades, p.id),
  }));

  // Featured first, then the admin's order.
  offerings.sort((a, b) => Number(b.featured) - Number(a.featured));
  return {
    categories: rows.cats.map((c) => ({ slug: c.slug, name: c.name, description: c.description })),
    offerings,
    audience: rows.audience.map((a) => ({ label: a.label, value: a.value, source: a.source, verifiedOn: a.verified_on })),
  };
}

export async function getOfferings(): Promise<Offering[]> {
  return (await getCatalogue()).offerings;
}

/** Categories that have at least one published offering. */
export async function getCategories(): Promise<Category[]> {
  const { categories, offerings } = await getCatalogue();
  return categories.filter((c) => offerings.some((o) => o.category?.slug === c.slug));
}

export async function getOffering(slug: string): Promise<Offering | null> {
  return (await getOfferings()).find((o) => o.slug === slug) ?? null;
}

/** Approved, dated audience figures for a platform (FrenzSave). */
export async function getAudience(): Promise<AudienceStat[]> {
  return (await getCatalogue()).audience;
}

/** Featured and recommended offerings for the homepage. */
export async function getFeaturedProducts(): Promise<ProductSummary[]> {
  return (await getOfferings())
    .filter((o) => o.featured || o.recommended)
    .slice(0, 3)
    .map((o) => ({ id: o.id, name: o.name, description: o.summary, href: `/products/${o.slug}` }));
}

import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";
import { offeringToForm } from "./admin-form";
import type { OfferingValues } from "./admin-schema";

/** Read as the signed-in admin: hidden offerings and private notes are admin-only. */
export async function listOfferingsForAdmin() {
  const db = await createSupabaseServerClient();
  if (!db) return { offerings: [], categories: [], error: "Supabase is not configured." };
  const [products, pricing, categories] = await Promise.all([
    db.from("products").select("id, slug, name, kind, published, featured, recommended, sort_order, category_id, updated_at").order("sort_order"),
    db.from("product_pricing").select("product_id, model, amount, currency, original_amount, interval_label, note, public"),
    db.from("product_categories").select("*").order("sort_order"),
  ]);
  if (products.error || pricing.error || categories.error) return { offerings: [], categories: [], error: "The catalogue could not be loaded." };
  const prices = new Map(pricing.data.map((p) => [p.product_id, p]));
  return {
    offerings: products.data.map((p) => ({ ...p, pricing: prices.get(p.id) ?? null })),
    categories: categories.data as Tables<"product_categories">[],
    error: null,
  };
}

export async function getOfferingForAdmin(id: string): Promise<{ id: string; published: boolean; values: OfferingValues } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await createSupabaseServerClient();
  if (!db) return null;
  const [product, pricing, internal, variants, upgrades, components] = await Promise.all([
    db.from("products").select("*").eq("id", id).maybeSingle(),
    db.from("product_pricing").select("*").eq("product_id", id).maybeSingle(),
    db.from("product_pricing_private").select("*").eq("product_id", id).maybeSingle(),
    db.from("product_variants").select("*").eq("product_id", id).order("sort_order"),
    db.from("product_upgrades").select("*").eq("product_id", id).order("sort_order"),
    db.from("package_components").select("*").eq("package_id", id).order("sort_order"),
  ]);
  if (!product.data) return null;
  return {
    id,
    published: product.data.published,
    values: offeringToForm({
      product: product.data,
      pricing: pricing.data ?? null,
      internal: internal.data ?? null,
      variants: variants.data ?? [],
      upgrades: upgrades.data ?? [],
      components: components.data ?? [],
    }),
  };
}

/** Which bundle parts run a scheduled promotion (they can't be removed in the editor). */
export async function promotedComponentIds(packageId: string): Promise<string[]> {
  const db = await createSupabaseServerClient();
  if (!db) return [];
  const { data: parts } = await db.from("package_components").select("id").eq("package_id", packageId);
  if (!parts?.length) return [];
  const { data } = await db.from("promotion_configs").select("component_id").in("component_id", parts.map((p) => p.id));
  return (data ?? []).map((c) => c.component_id);
}

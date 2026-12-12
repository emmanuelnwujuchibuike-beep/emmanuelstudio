import type { Tables } from "@/types/database";
import type { OfferingValues } from "./admin-schema";

export interface OfferingRows {
  product: Tables<"products">;
  pricing: Tables<"product_pricing"> | null;
  internal: Tables<"product_pricing_private"> | null;
  variants: Tables<"product_variants">[];
  upgrades: Tables<"product_upgrades">[];
  components: Tables<"package_components">[];
}

const num = (v: number | string | null) => (v === null ? null : Number(v));

/** Stored rows → the editor's values (the same shape the server schema checks). */
export function offeringToForm({ product: p, pricing, internal, variants, upgrades, components }: OfferingRows): OfferingValues {
  const extra = (e: Tables<"product_variants">) => ({ id: e.id, name: e.name, description: e.description, amount: num(e.amount), currency: e.currency });
  return {
    kind: p.kind,
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    summary: p.summary,
    description: p.description,
    offering_type: p.offering_type,
    category_id: p.category_id,
    included: p.included,
    deliverables: p.deliverables,
    exclusions: p.exclusions,
    process: (Array.isArray(p.process) ? p.process : []) as { title: string; text: string }[],
    faqs: (Array.isArray(p.faqs) ? p.faqs : []) as { question: string; answer: string }[],
    timeline: p.timeline,
    payment_terms: p.payment_terms,
    example_slugs: p.example_slugs,
    cover_key: p.cover_key,
    enquiry_fields: p.enquiry_fields,
    availability: p.availability,
    slots_total: p.slots_total,
    slots_remaining: p.slots_remaining,
    available_until: p.available_until,
    featured: p.featured,
    recommended: p.recommended,
    sort_order: p.sort_order,
    pricing: {
      model: pricing?.model ?? "custom-quote",
      amount: num(pricing?.amount ?? null),
      currency: pricing?.currency ?? null,
      original_amount: num(pricing?.original_amount ?? null),
      interval_label: pricing?.interval_label ?? null,
      note: pricing?.note ?? null,
      public: pricing?.public ?? true,
    },
    private: { internal_cost: num(internal?.internal_cost ?? null), notes: internal?.notes ?? null },
    variants: variants.map(extra),
    upgrades: upgrades.map(extra),
    components: components.map((c) => ({
      id: c.id,
      category: c.category,
      name: c.name,
      description: c.description,
      quantity: c.quantity,
      specification: (Array.isArray(c.specification) ? c.specification : []) as { label: string; value: string }[],
      inclusion: c.inclusion,
      additional_amount: num(c.additional_amount),
      currency: c.currency,
      depends_on: c.depends_on,
      linked_product_id: c.linked_product_id,
    })),
  };
}

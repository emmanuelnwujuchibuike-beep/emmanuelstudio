import { z } from "zod";
import { enquiryFieldLabels } from "./enquiry";

/*
 * What the offerings editor may save. Checked on the server for every save,
 * on top of the database's own constraints. Prices follow one rule set:
 *
 *  - custom-quote, enquiry-only: no figure at all (the amount is cleared);
 *  - fixed, starting ("from"), hourly: a figure and a currency are required;
 *  - monthly, subscription: a figure is optional ("Monthly plan, quoted");
 *  - a "was" price must be higher than the price (a real discount);
 *  - an included bundle part never costs extra; only optional parts may.
 */

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const optional = (max: number) =>
  text(max)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null));
const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.");
const currency = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Use a three-letter currency code, like USD or GBP.")
  .nullable()
  .optional()
  .transform((v) => v || null);
const money = z.number().min(0, "Amounts can’t be negative.").max(9_999_999_999).multipleOf(0.01, "Use at most two decimal places.").nullable();
const id = z.uuid().optional();

export const offeringTypes = ["website", "web-application", "ecommerce", "motion-graphics", "branding", "upgrade", "maintenance", "custom", "bundle", "other"] as const;
export const pricingModels = ["fixed", "starting", "subscription", "hourly", "monthly", "custom-quote", "enquiry-only"] as const;
export const componentCategories = ["website", "web-application", "ecommerce", "motion-graphics", "branding", "promotion", "maintenance", "consulting", "other"] as const;

const extra = z.object({ id, name: text(80).min(1, "Give it a name."), description: optional(400), amount: money, currency });

const component = z.object({
  id,
  category: z.enum(componentCategories),
  name: text(90).min(1, "Give the part a name."),
  description: optional(600),
  quantity: z.number().int().min(1).max(999),
  specification: z.array(z.object({ label: text(60).min(1), value: text(120).min(1) })).max(12),
  inclusion: z.enum(["included", "optional"]),
  additional_amount: money,
  currency,
  depends_on: z.uuid().nullable(),
  linked_product_id: z.uuid().nullable(),
});

export const offeringSchema = z
  .object({
    kind: z.enum(["product", "bundle"]),
    slug: slug.max(80),
    name: text(90).min(1, "Give the offering a name."),
    tagline: optional(140),
    summary: text(320).min(1, "Write a short summary."),
    description: optional(4000),
    offering_type: z.enum(offeringTypes),
    category_id: z.uuid().nullable(),
    included: z.array(text(200).min(1)).max(40),
    deliverables: z.array(text(200).min(1)).max(40),
    exclusions: z.array(text(200).min(1)).max(40),
    process: z.array(z.object({ title: text(100).min(1), text: text(800).min(1) })).max(12),
    faqs: z.array(z.object({ question: text(200).min(1), answer: text(1500).min(1) })).max(20),
    timeline: optional(200),
    payment_terms: optional(600),
    example_slugs: z.array(slug).max(6),
    cover_key: z.string().regex(/^[a-z0-9-]{1,60}$/).nullable(),
    enquiry_fields: z.array(z.enum(Object.keys(enquiryFieldLabels) as [string, ...string[]])).max(12),
    availability: z.enum(["available", "limited", "unavailable", "enquiry"]),
    slots_total: z.number().int().min(0).max(9999).nullable(),
    slots_remaining: z.number().int().min(0).max(9999).nullable(),
    available_until: z.iso.datetime({ offset: true }).nullable(),
    featured: z.boolean(),
    recommended: z.boolean(),
    sort_order: z.number().int().min(0).max(9999),
    pricing: z.object({
      model: z.enum(pricingModels),
      amount: money,
      currency,
      original_amount: money,
      interval_label: optional(30),
      note: optional(200),
      public: z.boolean(),
    }),
    private: z.object({ internal_cost: money, notes: optional(2000) }),
    variants: z.array(extra).max(12),
    upgrades: z.array(extra).max(20),
    components: z.array(component).max(20),
  })
  .transform((o) => {
    // A quote never carries a figure, so switching to "custom quote" clears it.
    if (o.pricing.model === "custom-quote" || o.pricing.model === "enquiry-only") o.pricing = { ...o.pricing, amount: null, original_amount: null };
    // An included part is covered by the package price.
    o.components = o.components.map((c) => (c.inclusion === "included" ? { ...c, additional_amount: null, currency: null } : c));
    return o;
  })
  .superRefine((o, ctx) => {
    const p = o.pricing;
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    if (["fixed", "starting", "hourly"].includes(p.model) && p.amount === null) issue(["pricing", "amount"], "This price model needs an amount.");
    if (p.amount !== null && !p.currency) issue(["pricing", "currency"], "Add the currency for this amount.");
    if (p.original_amount !== null && (p.amount === null || p.original_amount <= p.amount)) issue(["pricing", "original_amount"], "A “was” price must be higher than the price.");
    if (o.slots_total !== null && o.slots_remaining !== null && o.slots_remaining > o.slots_total) issue(["slots_remaining"], "Slots left can’t be more than the total.");
    if ((o.kind === "bundle") !== (o.offering_type === "bundle")) issue(["offering_type"], o.kind === "bundle" ? "A bundle has the type “bundle”." : "Only bundles have the type “bundle”.");
    if (o.kind !== "bundle" && o.components.length) issue(["components"], "Only bundles have parts.");
    o.variants.forEach((v, i) => v.amount !== null && !v.currency && issue(["variants", i, "currency"], "Add the currency for this amount."));
    o.upgrades.forEach((v, i) => v.amount !== null && !v.currency && issue(["upgrades", i, "currency"], "Add the currency for this amount."));
    o.components.forEach((c, i) => {
      if (c.additional_amount !== null && !c.currency) issue(["components", i, "currency"], "Add the currency for this amount.");
      if (c.depends_on && c.depends_on === c.id) issue(["components", i, "depends_on"], "A part can’t depend on itself.");
    });
  });

export type OfferingValues = z.input<typeof offeringSchema>;

export const newOfferingSchema = z.object({
  slug: slug.max(80),
  name: text(90).min(1, "Give the offering a name."),
  kind: z.enum(["product", "bundle"]),
});

export const categorySchema = z.object({
  id,
  slug: slug.max(60),
  name: text(60).min(1, "Give the category a name."),
  description: optional(300),
  sort_order: z.number().int().min(0).max(9999),
  published: z.boolean(),
});

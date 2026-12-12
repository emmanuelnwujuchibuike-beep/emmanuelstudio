/** What a product needs to be featured on the homepage. */
export interface ProductSummary {
  id: string;
  name: string;
  description: string;
  href: string;
}

export type PricingModel = "fixed" | "starting" | "subscription" | "hourly" | "monthly" | "custom-quote" | "enquiry-only";

/** The public part of an offering's price. No amount means "on request". */
export interface Pricing {
  model: PricingModel;
  amount: number | null;
  currency: string | null;
  /** Only for a genuine discount; always higher than `amount`. */
  originalAmount: number | null;
  intervalLabel: string | null;
  note: string | null;
}

/** An amount that may not be set yet. */
export interface Money {
  amount: number | null;
  currency: string | null;
}

export interface Spec {
  label: string;
  value: string;
}

export interface PackageComponent {
  id: string;
  name: string;
  description: string | null;
  category: string;
  quantity: number;
  specification: Spec[];
  inclusion: "included" | "optional";
  /** Optional parts only; an included part is covered by the package price. */
  extra: Money;
  /** The part it waits for, by id. */
  dependsOn: string | null;
  /** The offering that produces this part, e.g. the commercial video service. */
  linkedSlug: string | null;
  promotion: Promotion | null;
}

export interface Placement {
  name: string;
  description: string | null;
  formats: string[];
}

export interface Promotion {
  durationDays: number;
  startsOn: string | null;
  endsOn: string | null;
  formats: string[];
  requirements: string[];
  targeting: string[];
  approval: string | null;
  reporting: string | null;
  status: "draft" | "scheduled" | "active" | "completed" | "paused";
  /** Only placements marked operational ever reach this list. */
  placements: Placement[];
}

export interface AudienceStat {
  label: string;
  value: string;
  source: string | null;
  verifiedOn: string;
}

export interface Extra {
  id: string;
  name: string;
  description: string | null;
  price: Money;
}

export type Availability = "available" | "limited" | "unavailable" | "enquiry";

export interface Category {
  slug: string;
  name: string;
  description: string | null;
}

/** One offering in the catalogue: a single product or a bundle. */
export interface Offering {
  id: string;
  slug: string;
  kind: "product" | "bundle";
  offeringType: string;
  category: Category | null;
  name: string;
  tagline: string | null;
  summary: string;
  description: string | null;
  included: string[];
  deliverables: string[];
  exclusions: string[];
  process: { title: string; text: string }[];
  faqs: { question: string; answer: string }[];
  timeline: string | null;
  paymentTerms: string | null;
  exampleSlugs: string[];
  coverKey: string | null;
  enquiryFields: string[];
  availability: Availability;
  slotsRemaining: number | null;
  availableUntil: string | null;
  /** Past its availableUntil date, worked out when the catalogue was read. */
  expired: boolean;
  featured: boolean;
  recommended: boolean;
  /** Null when the price is not public: the page then says "on request". */
  pricing: Pricing | null;
  components: PackageComponent[];
  variants: Extra[];
  upgrades: Extra[];
}

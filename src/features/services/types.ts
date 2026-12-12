export type ServiceVerb = "Build" | "Improve" | "Promote" | "Advise";
export type PathwayId = "paid" | "hire" | "collaborate" | "improve";
export type EngagementId = "defined-project" | "custom-development" | "ongoing-maintenance" | "short-term" | "long-term" | "commercial-production";

/** One service page (a row of `public.services`). No prices: those live in the catalogue. */
export interface Service {
  slug: string;
  title: string;
  verb: ServiceVerb;
  situation: string;
  summary: string;
  problems: string[];
  deliverables: string[];
  capabilities: string[];
  audiences: string[];
  engagements: EngagementId[];
  process: { title: string; text: string }[];
  faqs: { question: string; answer: string }[];
  projectSlugs: string[];
  productSlugs: string[];
  pathways: PathwayId[];
  primaryPathway: PathwayId;
  featured: boolean;
  seo: { title: string | null; description: string | null };
}

export interface ServiceSummary {
  slug: string;
  name: string;
  items: string[];
}

/** Services grouped by the visitor's situation, for the home page ledger. */
export interface ServiceGroup {
  id: string;
  /** One verb: what happens. */
  verb: string;
  /** The situation the visitor recognises themselves in. */
  situation: string;
  /** Where to see examples, when there are some. */
  link?: { label: string; href: string };
  services: ServiceSummary[];
}

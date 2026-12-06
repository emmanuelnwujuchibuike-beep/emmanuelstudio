import { primaryCta } from "@/config/navigation";

/**
 * Editorial copy for the homepage hero.
 *
 * The person's name, title, tagline, description and location come from the
 * brand service (Part 02) at render time. The positioning statement lives
 * here because the brand schema has no headline field yet; when one is
 * added in the admin, the hero reads it instead (see `resolveHeadline`).
 */
export const heroContent = {
  headline: {
    /** Set in the regular display weight. */
    lead: "I design and build digital experiences, products and technology",
    /** Set lighter, with the one iridescent phrase allowed per view. */
    accent: "that move businesses",
    sheen: "forward.",
  },
  primaryCta,
  secondaryCta: { label: "View work", href: "/work" },
  /** Short facts in the supporting row. Empty values are skipped. */
  disciplines: ["Strategy", "Design", "Engineering"],
} as const;

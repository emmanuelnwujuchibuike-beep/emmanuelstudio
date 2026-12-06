import type { Tables } from "@/types/database";

/** Database row shape. */
export type BrandSettingsRow = Tables<"brand_settings">;

/** Editable columns (everything except identity/state/timestamps). */
export type BrandSettingsColumns = Omit<
  BrandSettingsRow,
  "id" | "published" | "created_at" | "updated_at" | "updated_by"
>;

/**
 * The brand identity every part of the site consumes. Camel-cased and grouped,
 * decoupled from the database shape so later stages (navigation, footer,
 * proposals, contracts, emails, client portal) depend on this interface only.
 */
export interface BrandIdentity {
  brandName: string;
  studioName: string | null;
  tagline: string;
  professionalTitle: string | null;
  shortDescription: string;
  aboutDescription: string | null;
  assets: {
    /** Primary logo, any background. */
    logo: string | null;
    /** Light-coloured logo, for dark backgrounds. */
    logoLight: string | null;
    /** Dark-coloured logo, for light backgrounds. */
    logoDark: string | null;
    favicon: string | null;
    profileImage: string | null;
    ogImage: string | null;
  };
  contact: {
    primaryEmail: string | null;
    businessEmail: string | null;
    phone: string | null;
    whatsapp: string | null;
    location: string | null;
    website: string | null;
  };
  social: Record<SocialPlatform, string | null>;
  regional: {
    currency: string;
    locale: string;
    timezone: string;
  };
  seo: {
    title: string | null;
    description: string | null;
    keywords: string[];
  };
  /** Where this identity came from: built-in defaults or a published row. */
  source: "default" | "database";
  updatedAt: string | null;
}

export type SocialPlatform = "linkedin" | "github" | "instagram" | "twitter" | "facebook" | "youtube";

import type { BrandIdentity, BrandSettingsColumns } from "./types";

/**
 * Built-in identity. Used until an administrator publishes one, and whenever
 * Supabase is unavailable. This is the ONLY place the default name lives.
 */
export const defaultBrand: BrandIdentity = {
  brandName: "Emmanuel Chris",
  studioName: "Emmanuel Chris Studio",
  tagline: "Independent Digital Technology Studio",
  professionalTitle: "Digital technology consultant & engineer",
  shortDescription:
    "Digital products, technology consultancy and engineering — designed and built with precision.",
  aboutDescription: null,
  assets: {
    logo: null,
    logoLight: null,
    logoDark: null,
    favicon: null,
    profileImage: null,
    ogImage: null,
  },
  contact: {
    primaryEmail: "hello@emmanuelstudio.dev",
    businessEmail: null,
    phone: null,
    whatsapp: null,
    location: null,
    website: null,
  },
  social: {
    linkedin: null,
    github: null,
    instagram: null,
    twitter: null,
    facebook: null,
    youtube: null,
  },
  regional: { currency: "USD", locale: "en-GB", timezone: "UTC" },
  seo: { title: null, description: null, keywords: [] },
  source: "default",
  updatedAt: null,
};

/** Defaults in column form — seeds the editor when nothing is saved yet. */
export const defaultBrandColumns: BrandSettingsColumns = {
  brand_name: defaultBrand.brandName,
  studio_name: defaultBrand.studioName,
  tagline: defaultBrand.tagline,
  professional_title: defaultBrand.professionalTitle,
  short_description: defaultBrand.shortDescription,
  about_description: null,
  logo_url: null,
  logo_light_url: null,
  logo_dark_url: null,
  favicon_url: null,
  profile_image_url: null,
  primary_email: "hello@emmanuelstudio.dev",
  business_email: null,
  phone_number: null,
  whatsapp_number: null,
  location: null,
  website_url: null,
  linkedin_url: null,
  github_url: null,
  instagram_url: null,
  twitter_url: null,
  facebook_url: null,
  youtube_url: null,
  default_currency: defaultBrand.regional.currency,
  locale: defaultBrand.regional.locale,
  timezone: defaultBrand.regional.timezone,
  seo_title: null,
  seo_description: null,
  seo_keywords: [],
  og_image_url: null,
};

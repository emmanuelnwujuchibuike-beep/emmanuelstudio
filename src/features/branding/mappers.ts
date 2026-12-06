import { defaultBrand, defaultBrandColumns } from "./defaults";
import { parseKeywords, type BrandSettingsFormOutput, type BrandSettingsFormValues } from "./schema";
import type { BrandIdentity, BrandSettingsColumns } from "./types";

const nullIfEmpty = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/** Database columns → the identity consumed by the site. */
export function columnsToBrand(
  row: BrandSettingsColumns,
  meta: { source: BrandIdentity["source"]; updatedAt: string | null },
): BrandIdentity {
  return {
    brandName: row.brand_name.trim() || defaultBrand.brandName,
    studioName: nullIfEmpty(row.studio_name),
    tagline: nullIfEmpty(row.tagline) ?? defaultBrand.tagline,
    professionalTitle: nullIfEmpty(row.professional_title),
    shortDescription: nullIfEmpty(row.short_description) ?? defaultBrand.shortDescription,
    aboutDescription: nullIfEmpty(row.about_description),
    assets: {
      logo: nullIfEmpty(row.logo_url),
      logoLight: nullIfEmpty(row.logo_light_url),
      logoDark: nullIfEmpty(row.logo_dark_url),
      favicon: nullIfEmpty(row.favicon_url),
      profileImage: nullIfEmpty(row.profile_image_url),
      ogImage: nullIfEmpty(row.og_image_url),
    },
    contact: {
      primaryEmail: nullIfEmpty(row.primary_email),
      businessEmail: nullIfEmpty(row.business_email),
      phone: nullIfEmpty(row.phone_number),
      whatsapp: nullIfEmpty(row.whatsapp_number),
      location: nullIfEmpty(row.location),
      website: nullIfEmpty(row.website_url),
    },
    social: {
      linkedin: nullIfEmpty(row.linkedin_url),
      github: nullIfEmpty(row.github_url),
      instagram: nullIfEmpty(row.instagram_url),
      twitter: nullIfEmpty(row.twitter_url),
      facebook: nullIfEmpty(row.facebook_url),
      youtube: nullIfEmpty(row.youtube_url),
    },
    regional: {
      currency: row.default_currency || defaultBrand.regional.currency,
      locale: row.locale || defaultBrand.regional.locale,
      timezone: row.timezone || defaultBrand.regional.timezone,
    },
    seo: {
      title: nullIfEmpty(row.seo_title),
      description: nullIfEmpty(row.seo_description),
      keywords: row.seo_keywords ?? [],
    },
    source: meta.source,
    updatedAt: meta.updatedAt,
  };
}

/** Database columns → editor form values ("" for empty). */
export function columnsToFormValues(row: BrandSettingsColumns | null): BrandSettingsFormValues {
  const source = row ?? defaultBrandColumns;
  const s = (v: string | null) => v ?? "";
  return {
    brand_name: source.brand_name,
    studio_name: s(source.studio_name),
    professional_title: s(source.professional_title),
    tagline: s(source.tagline),
    short_description: s(source.short_description),
    about_description: s(source.about_description),
    logo_url: s(source.logo_url),
    logo_light_url: s(source.logo_light_url),
    logo_dark_url: s(source.logo_dark_url),
    favicon_url: s(source.favicon_url),
    profile_image_url: s(source.profile_image_url),
    og_image_url: s(source.og_image_url),
    primary_email: s(source.primary_email),
    business_email: s(source.business_email),
    phone_number: s(source.phone_number),
    whatsapp_number: s(source.whatsapp_number),
    location: s(source.location),
    website_url: s(source.website_url),
    linkedin_url: s(source.linkedin_url),
    github_url: s(source.github_url),
    instagram_url: s(source.instagram_url),
    twitter_url: s(source.twitter_url),
    facebook_url: s(source.facebook_url),
    youtube_url: s(source.youtube_url),
    seo_title: s(source.seo_title),
    seo_description: s(source.seo_description),
    seo_keywords: (source.seo_keywords ?? []).join(", "),
    default_currency: source.default_currency,
    locale: source.locale,
    timezone: source.timezone,
  };
}

/** Validated form output → database columns ("" → NULL). */
export function formValuesToColumns(values: BrandSettingsFormOutput): BrandSettingsColumns {
  return {
    brand_name: values.brand_name.trim(),
    studio_name: nullIfEmpty(values.studio_name),
    professional_title: nullIfEmpty(values.professional_title),
    tagline: nullIfEmpty(values.tagline),
    short_description: nullIfEmpty(values.short_description),
    about_description: nullIfEmpty(values.about_description),
    logo_url: nullIfEmpty(values.logo_url),
    logo_light_url: nullIfEmpty(values.logo_light_url),
    logo_dark_url: nullIfEmpty(values.logo_dark_url),
    favicon_url: nullIfEmpty(values.favicon_url),
    profile_image_url: nullIfEmpty(values.profile_image_url),
    og_image_url: nullIfEmpty(values.og_image_url),
    primary_email: nullIfEmpty(values.primary_email),
    business_email: nullIfEmpty(values.business_email),
    phone_number: nullIfEmpty(values.phone_number),
    whatsapp_number: nullIfEmpty(values.whatsapp_number),
    location: nullIfEmpty(values.location),
    website_url: nullIfEmpty(values.website_url),
    linkedin_url: nullIfEmpty(values.linkedin_url),
    github_url: nullIfEmpty(values.github_url),
    instagram_url: nullIfEmpty(values.instagram_url),
    twitter_url: nullIfEmpty(values.twitter_url),
    facebook_url: nullIfEmpty(values.facebook_url),
    youtube_url: nullIfEmpty(values.youtube_url),
    seo_title: nullIfEmpty(values.seo_title),
    seo_description: nullIfEmpty(values.seo_description),
    seo_keywords: parseKeywords(values.seo_keywords),
    default_currency: values.default_currency,
    locale: values.locale,
    timezone: values.timezone,
  };
}

/**
 * Unvalidated editor values → identity, for the live preview. Lenient by
 * design (renders whatever is typed); never used to persist anything.
 */
export function formValuesToPreviewBrand(values: BrandSettingsFormValues): BrandIdentity {
  const v = values;
  return columnsToBrand(
    {
      ...defaultBrandColumns,
      ...Object.fromEntries(
        Object.entries(v).map(([k, val]) => [k, typeof val === "string" ? nullIfEmpty(val) : val]),
      ),
      brand_name: v.brand_name ?? "",
      seo_keywords: parseKeywords(v.seo_keywords ?? ""),
      default_currency: v.default_currency || defaultBrandColumns.default_currency,
      locale: v.locale || defaultBrandColumns.locale,
      timezone: v.timezone || defaultBrandColumns.timezone,
    } as BrandSettingsColumns,
    { source: "database", updatedAt: null },
  );
}

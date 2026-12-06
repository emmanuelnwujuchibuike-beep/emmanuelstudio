import type { BrandIdentity, SocialPlatform } from "./types";

/**
 * Consumer helpers. Later stages (navigation, footer, about, projects,
 * products, services, proposals, contracts, client portal, emails) should
 * derive everything brand-related through these instead of formatting the
 * identity themselves.
 */

export const socialPlatformLabels: Record<SocialPlatform, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  instagram: "Instagram",
  twitter: "X",
  facebook: "Facebook",
  youtube: "YouTube",
};

export interface BrandSocialLink {
  platform: SocialPlatform;
  label: string;
  url: string;
}

/** Configured social profiles, in display order. */
export function getBrandSocialLinks(brand: BrandIdentity): BrandSocialLink[] {
  return (Object.keys(socialPlatformLabels) as SocialPlatform[]).flatMap((platform) => {
    const url = brand.social[platform];
    return url ? [{ platform, label: socialPlatformLabels[platform], url }] : [];
  });
}

/** "Emmanuel Chris" → "EC". Used for monograms and avatar fallbacks. */
export function getBrandInitials(brand: Pick<BrandIdentity, "brandName">): string {
  const words = brand.brandName.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0] ?? ""];
  return letters.map((w) => w?.[0]?.toUpperCase() ?? "").join("") || "•";
}

/** Page <title> as the template renders it. */
export function formatBrandTitle(brand: BrandIdentity, pageTitle?: string): string {
  return pageTitle ? `${pageTitle} — ${brand.brandName}` : brand.seo.title ?? `${brand.brandName} — ${brand.tagline}`;
}

/** Best public contact email (business first). */
export function getBrandContactEmail(brand: BrandIdentity): string | null {
  return brand.contact.businessEmail ?? brand.contact.primaryEmail;
}

/** wa.me link from the WhatsApp number, or null. */
export function getWhatsAppUrl(brand: BrandIdentity): string | null {
  const digits = brand.contact.whatsapp?.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}

/** "@handle" from the X/Twitter URL, for twitter:creator. */
export function getTwitterHandle(brand: BrandIdentity): string | null {
  const url = brand.social.twitter;
  if (!url) return null;
  try {
    const handle = new URL(url).pathname.split("/").filter(Boolean)[0];
    return handle ? `@${handle}` : null;
  } catch {
    return null;
  }
}

/** Formats an amount in the brand's default currency and locale. */
export function formatBrandCurrency(brand: BrandIdentity, amount: number, currency?: string): string {
  return new Intl.NumberFormat(brand.regional.locale, {
    style: "currency",
    currency: currency ?? brand.regional.currency,
  }).format(amount);
}

/** Formats a date in the brand's locale and time zone. */
export function formatBrandDate(
  brand: BrandIdentity,
  date: Date | string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "long" },
): string {
  return new Intl.DateTimeFormat(brand.regional.locale, {
    timeZone: brand.regional.timezone,
    ...options,
  }).format(typeof date === "string" ? new Date(date) : date);
}

/**
 * Plain, serialisable brand context for transactional emails, PDFs
 * (proposals, contracts, invoices) and the client portal.
 */
export interface BrandDocumentContext {
  name: string;
  legalName: string;
  tagline: string;
  logoUrl: string | null;
  logoOnLightUrl: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  location: string | null;
  currency: string;
  locale: string;
  timezone: string;
}

export function getBrandDocumentContext(brand: BrandIdentity): BrandDocumentContext {
  return {
    name: brand.brandName,
    legalName: brand.studioName ?? brand.brandName,
    tagline: brand.tagline,
    logoUrl: brand.assets.logo,
    logoOnLightUrl: brand.assets.logoDark ?? brand.assets.logo,
    email: getBrandContactEmail(brand),
    phone: brand.contact.phone,
    website: brand.contact.website,
    location: brand.contact.location,
    currency: brand.regional.currency,
    locale: brand.regional.locale,
    timezone: brand.regional.timezone,
  };
}

/** Logo for a given background, with fallbacks. */
export function getBrandLogo(brand: BrandIdentity, background: "dark" | "light"): string | null {
  return background === "dark"
    ? (brand.assets.logoLight ?? brand.assets.logo)
    : (brand.assets.logoDark ?? brand.assets.logo);
}

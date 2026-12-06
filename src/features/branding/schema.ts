import { z } from "zod";
import { isBrandAssetUrl } from "./assets";
import { isValidCurrency, isValidTimeZone, localeValues } from "./regional";

/**
 * Brand settings form schema — the single validation source. React Hook Form
 * uses it in the browser; the Server Actions run it again on the server
 * (client validation is never trusted). Database CHECK constraints are a
 * third line of defence.
 *
 * Optional fields are strings where "" means "not set"; `formValuesToColumns`
 * converts "" to NULL for the database.
 */

const text = (label: string, max: number) =>
  z.string().trim().max(max, `${label} must be ${max} characters or fewer`);

const requiredText = (label: string, max: number) =>
  text(label, max).min(1, `${label} is required`);

const optional = <T extends z.ZodType<string>>(schema: T) =>
  z.union([z.literal(""), schema]);

const httpsUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(2048, `${label} is too long`)
    .refine((v) => {
      try {
        return new URL(v).protocol === "https:";
      } catch {
        return false;
      }
    }, `${label} must be a full https:// address`);

const webUrl = z
  .string()
  .trim()
  .max(2048, "Website address is too long")
  .refine((v) => {
    try {
      return ["https:", "http:"].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, "Enter a full address, e.g. https://example.com");

const assetUrl = (label: string) =>
  httpsUrl(label).refine(isBrandAssetUrl, `${label} must be uploaded to brand storage`);

const email = (label: string) =>
  z.string().trim().toLowerCase().max(254).pipe(z.email(`${label} must be a valid email address`));

const phone = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{7,20}$/, `${label} must be 7–20 digits, optionally starting with +`);

const socialUrl = (label: string, hosts: string[]) =>
  httpsUrl(label).refine((v) => {
    try {
      const host = new URL(v).hostname.replace(/^www\./, "");
      return hosts.some((h) => host === h || host.endsWith(`.${h}`));
    } catch {
      return false;
    }
  }, `${label} must be a ${hosts[0]} address`);

export const brandSettingsFormSchema = z.object({
  // General identity
  brand_name: requiredText("Brand name", 80),
  studio_name: text("Studio name", 120),
  professional_title: text("Professional title", 120),
  tagline: text("Tagline", 160),
  short_description: text("Short description", 300),
  about_description: text("Full description", 5000),

  // Assets
  logo_url: optional(assetUrl("Main logo")),
  logo_light_url: optional(assetUrl("Light logo")),
  logo_dark_url: optional(assetUrl("Dark logo")),
  favicon_url: optional(assetUrl("Favicon")),
  profile_image_url: optional(assetUrl("Profile photograph")),
  og_image_url: optional(assetUrl("Social sharing image")),

  // Contact
  primary_email: optional(email("Primary email")),
  business_email: optional(email("Business email")),
  phone_number: optional(phone("Phone number")),
  whatsapp_number: optional(phone("WhatsApp number")),
  location: text("Location", 120),
  website_url: optional(webUrl),

  // Social
  linkedin_url: optional(socialUrl("LinkedIn", ["linkedin.com"])),
  github_url: optional(socialUrl("GitHub", ["github.com"])),
  instagram_url: optional(socialUrl("Instagram", ["instagram.com"])),
  twitter_url: optional(socialUrl("X / Twitter", ["x.com", "twitter.com"])),
  facebook_url: optional(socialUrl("Facebook", ["facebook.com", "fb.com"])),
  youtube_url: optional(socialUrl("YouTube", ["youtube.com", "youtu.be"])),

  // SEO
  seo_title: text("SEO title", 120),
  seo_description: text("SEO description", 320),
  seo_keywords: z
    .string()
    .max(1000, "Keywords are too long")
    .refine((v) => parseKeywords(v).length <= 20, "Use 20 keywords or fewer")
    .refine((v) => parseKeywords(v).every((k) => k.length <= 50), "Each keyword must be 50 characters or fewer"),

  // Regional
  default_currency: z.string().trim().toUpperCase().refine(isValidCurrency, "Choose a valid currency"),
  locale: z.enum(localeValues, "Choose a supported language/region"),
  timezone: z.string().trim().refine(isValidTimeZone, "Choose a valid time zone"),
});

export type BrandSettingsFormValues = z.input<typeof brandSettingsFormSchema>;
export type BrandSettingsFormOutput = z.output<typeof brandSettingsFormSchema>;

export function parseKeywords(value: string): string[] {
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const raw of value.split(",")) {
    const keyword = raw.trim().replace(/\s+/g, " ");
    const key = keyword.toLowerCase();
    if (keyword && !seen.has(key)) {
      seen.add(key);
      keywords.push(keyword);
    }
  }
  return keywords;
}

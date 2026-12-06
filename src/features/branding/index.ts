/**
 * Universal brand API (safe in Server and Client Components).
 * Server-only data access lives in "@/features/branding/server".
 */
export { defaultBrand } from "./defaults";
export type { BrandIdentity, BrandSettingsRow, SocialPlatform } from "./types";
export {
  formatBrandCurrency,
  formatBrandDate,
  formatBrandTitle,
  getBrandContactEmail,
  getBrandDocumentContext,
  getBrandInitials,
  getBrandLogo,
  getBrandSocialLinks,
  getTwitterHandle,
  getWhatsAppUrl,
  socialPlatformLabels,
  type BrandDocumentContext,
  type BrandSocialLink,
} from "./utils";
export { BrandMark } from "./components/brand-mark";
export { BrandProvider, useBrand } from "./components/brand-provider";

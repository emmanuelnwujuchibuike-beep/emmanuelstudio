import type { HomepageOverrides } from "@/features/home/content/types";
import type { LinkHubContent } from "@/features/link-hub/types";

/**
 * What the admin may store in site_content. Every shape is an *edit* over the
 * defaults kept in code: anything missing falls back, so the site never loses
 * a link or a heading because a row is empty. Layout stays in the templates;
 * these are words, order and visibility only. No HTML anywhere.
 */

/** A header link as stored: which default it edits, and how. */
export interface NavEdit {
  href: string;
  label?: string;
  description?: string;
  visible?: boolean;
  order?: number;
}

export interface NavigationContent {
  items?: NavEdit[];
  /** The main call to action in the header, menu and footer (destination fixed). */
  ctaLabel?: string;
  /** The Hire me button beside the phone menu (destination fixed). */
  hireLabel?: string;
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterContent {
  /** Replaces the footer columns when present. Legal links are always added. */
  columns?: { title: string; links: FooterLink[] }[];
}

/** SEO and visibility for one public page, by its path. */
export interface PageSeo {
  title?: string;
  description?: string;
  /** "builtin:<key>" or "storage:<path>" (portfolio-media), or an https URL. */
  image?: string;
  /** Keep this page out of search engines and the sitemap. */
  noindex?: boolean;
}

export interface PagesContent {
  pages?: Record<string, PageSeo>;
}

export interface SiteContentMap {
  homepage: HomepageOverrides;
  navigation: NavigationContent;
  footer: FooterContent;
  pages: PagesContent;
  /** The Link Hub is stored whole (not as edits): Partial until something is saved. */
  "link-hub": Partial<LinkHubContent>;
}

export type ContentKey = keyof SiteContentMap;
export const contentKeys = ["homepage", "navigation", "footer", "pages", "link-hub"] as const satisfies readonly ContentKey[];

import type { Metadata } from "next";
import { getSiteUrl } from "@/config/site";
import type { BrandIdentity } from "./types";
import { getTwitterHandle } from "./utils";

/** Canonical origin: the brand's website when set, otherwise the deployment URL. */
export function getCanonicalBase(brand: BrandIdentity): URL {
  const website = brand.contact.website;
  if (website) {
    try {
      return new URL(website);
    } catch {
      /* fall through */
    }
  }
  return getSiteUrl();
}

const DEFAULT_FAVICON = "/icons/favicon.svg";

/** Root-layout metadata derived from the brand. Server-rendered. */
export function buildRootMetadata(brand: BrandIdentity): Metadata {
  const title = brand.seo.title ?? `${brand.brandName} — ${brand.tagline}`;
  const description = brand.seo.description ?? brand.shortDescription;
  const ogImage = brand.assets.ogImage;
  const twitterHandle = getTwitterHandle(brand);
  const favicon = brand.assets.favicon ?? DEFAULT_FAVICON;

  return {
    metadataBase: getCanonicalBase(brand),
    title: { default: title, template: `%s — ${brand.brandName}` },
    description,
    keywords: brand.seo.keywords.length > 0 ? brand.seo.keywords : undefined,
    applicationName: brand.brandName,
    authors: [{ name: brand.brandName, url: brand.contact.website ?? undefined }],
    creator: brand.brandName,
    publisher: brand.studioName ?? brand.brandName,
    icons: { icon: favicon, shortcut: favicon, apple: brand.assets.favicon ?? undefined },
    openGraph: {
      type: "website",
      siteName: brand.brandName,
      title,
      description,
      locale: brand.regional.locale.replace("-", "_"),
      // When no custom image is published, the generated
      // app/opengraph-image.tsx is used instead.
      ...(ogImage ? { images: [{ url: ogImage, width: 1200, height: 630, alt: title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(twitterHandle ? { creator: twitterHandle, site: twitterHandle } : {}),
      ...(ogImage ? { images: [ogImage] } : {}),
    },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

/**
 * Per-page metadata for later stages (about, project, product, service
 * pages). Sets the canonical URL and Open Graph fields consistently.
 */
export function buildPageMetadata(
  brand: BrandIdentity,
  page: { title: string; description?: string; path: string; image?: string | null; imageSize?: { width: number; height: number } },
): Metadata {
  const description = page.description ?? brand.seo.description ?? brand.shortDescription;
  // A page that sets its own Open Graph fields replaces the root ones, so the
  // generated app/opengraph-image.tsx is named here rather than lost.
  const image = page.image ?? brand.assets.ogImage ?? "/opengraph-image";
  return {
    title: page.title,
    description,
    alternates: { canonical: page.path },
    openGraph: {
      title: `${page.title} — ${brand.brandName}`,
      description,
      url: page.path,
      ...(image ? { images: [{ url: image, ...(page.image && page.imageSize ? page.imageSize : { width: 1200, height: 630 }) }] } : {}),
    },
    twitter: {
      title: `${page.title} — ${brand.brandName}`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

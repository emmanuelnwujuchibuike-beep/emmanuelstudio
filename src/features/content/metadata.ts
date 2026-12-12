import "server-only";

import type { Metadata } from "next";
import { buildPageMetadata } from "@/features/branding/metadata";
import type { BrandIdentity } from "@/features/branding/types";
import { resolveMediaSrc } from "@/features/projects/stored";
import { getPublishedContent } from "./queries";

type PageInput = Parameters<typeof buildPageMetadata>[1];

/** A stored image reference as an absolute-or-root URL for Open Graph. */
function imageUrl(ref: string | undefined): { url: string; size?: { width: number; height: number } } | null {
  if (!ref) return null;
  if (ref.startsWith("https://")) return { url: ref };
  const src = resolveMediaSrc(ref);
  if (!src) return null;
  return typeof src === "string" ? { url: src } : { url: src.src, size: { width: src.width, height: src.height } };
}

/**
 * buildPageMetadata with the admin's published SEO edits for this path
 * (site_content "pages") applied: title, description, share image, and
 * keeping the page out of search engines. The page's own values are the
 * defaults, so nothing changes until something is published.
 */
export async function buildManagedMetadata(brand: BrandIdentity, page: PageInput): Promise<Metadata> {
  const edits = (await getPublishedContent("pages")).pages?.[page.path];
  if (!edits) return buildPageMetadata(brand, page);
  const image = imageUrl(edits.image);
  const metadata = buildPageMetadata(brand, {
    ...page,
    title: edits.title || page.title,
    description: edits.description || page.description,
    ...(image ? { image: image.url, imageSize: image.size } : {}),
  });
  return edits.noindex ? { ...metadata, robots: { index: false, follow: true } } : metadata;
}

/** Paths the admin has kept out of search engines (left out of the sitemap too). */
export async function getNoindexPaths(): Promise<Set<string>> {
  const pages = (await getPublishedContent("pages")).pages ?? {};
  return new Set(Object.entries(pages).filter(([, p]) => p.noindex).map(([path]) => path));
}

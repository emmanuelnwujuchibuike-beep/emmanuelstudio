import type { MetadataRoute } from "next";
import { getBrand } from "@/features/branding/server";
import { getCanonicalBase } from "@/features/branding/metadata";
import { getNoindexPaths } from "@/features/content/metadata";
import { editablePages } from "@/features/content/schema";
import { getOfferings } from "@/features/products/queries";
import { isSubstantive } from "@/features/projects/case-study";
import { getProjects } from "@/features/projects/queries";
import { getServices } from "@/features/services/queries";

/**
 * Public pages only. Admin, client, tracking and draft pages are never listed;
 * pages the admin keeps out of search, and thin project pages (noindex), are
 * left out too.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [brand, hidden, projects, offerings, services] = await Promise.all([getBrand(), getNoindexPaths(), getProjects(), getOfferings(), getServices()]);
  const base = getCanonicalBase(brand);
  const url = (path: string) => new URL(path, base).toString();
  const pages = editablePages.map((p) => p.path).filter((path) => !hidden.has(path));
  return [
    ...pages.map((path) => ({ url: url(path), changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.7 })),
    ...projects.filter(isSubstantive).map((p) => ({ url: url(`/work/${p.slug}`), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...offerings.map((o) => ({ url: url(`/products/${o.slug}`), changeFrequency: "weekly" as const, priority: 0.6 })),
    ...services.map((s) => ({ url: url(`/services/${s.slug}`), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}

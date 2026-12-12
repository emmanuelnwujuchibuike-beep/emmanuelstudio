import type { StaticImageData } from "next/image";
import { storagePublicUrl } from "@/lib/supabase/storage";
import type { Tables } from "@/types/database";
import { builtinMedia } from "./media";
import type { MediaImage, Project } from "./types";

/**
 * Turns a stored media reference into something <img> can use:
 * "builtin:<key>" is a picture shipped with the site (optimised, size known),
 * "storage:<path>" an upload in the public portfolio-media bucket, and a
 * path starting with "/" a file in /public (the promo films).
 */
export function resolveMediaSrc(ref: string): StaticImageData | string | null {
  if (ref.startsWith("builtin:")) return builtinMedia[ref.slice(8)] ?? null;
  if (ref.startsWith("storage:")) return storagePublicUrl("portfolioMedia", ref.slice(8));
  if (ref.startsWith("/")) return ref;
  return null;
}

const DROP = Symbol("missing media");

/** Walks stored JSON and swaps every `{ src: "builtin:…" }` for the real image. */
function resolveTree<T>(value: unknown): T {
  if (Array.isArray(value)) return value.map((v) => resolveTree(v)).filter((v) => v !== DROP) as T;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(record)) {
      const resolved = resolveTree(v);
      // A picture whose file is gone takes its parent with it (a screen, a poster's video…);
      // the nearest list drops that entry rather than showing a broken image.
      if (resolved === DROP) return DROP as T;
      out[key] = resolved;
    }
    if (typeof record.src === "string" && "alt" in record) {
      const src = resolveMediaSrc(record.src);
      if (!src) return DROP as T;
      out.src = src;
    }
    return out as T;
  }
  return value as T;
}
type Row = Tables<"portfolio_projects">;

/** Film files are plain paths (not pictures): resolve them to URLs too. */
function filmPath(ref: string): string | null {
  const src = resolveMediaSrc(ref);
  return typeof src === "string" ? src : null;
}

function resolveVideos(value: unknown): Project["videos"] {
  return resolveTree<Project["videos"]>(value)
    .map((video) => ({
      ...video,
      sources: video.sources.flatMap((s) => {
        const src = filmPath(s.src);
        return src ? [{ ...s, src }] : [];
      }),
      preview: video.preview ? filmPath(video.preview) : null,
      ...(video.previewSources
        ? { previewSources: video.previewSources.flatMap((s) => (filmPath(s.src) ? [{ ...s, src: filmPath(s.src)! }] : [])) }
        : {}),
    }))
    .filter((video) => video.sources.length > 0);
}

/** A stored project in the shape every page and card already uses. */
export function rowToProject(row: Row): Project {
  const cover = resolveTree<Project["cover"] | symbol>(row.cover);
  const seo = (row.seo ?? {}) as { title?: string; description?: string; image?: string };
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category,
    motionCategories: row.motion_categories,
    kind: row.kind,
    classification: row.classification as Project["classification"],
    status: row.status === "published" ? "published" : "draft",
    visibility: row.status === "archived" ? "hidden" : "public",
    year: row.year,
    tools: row.tools,
    // numeric columns arrive as text ("1.5") from the API.
    featuredOrder: row.featured_order == null ? null : Number(row.featured_order),
    homepageOrder: row.homepage_order == null ? null : Number(row.homepage_order),
    cover: typeof cover === "symbol" ? { type: "art", art: "storefront" } : cover,
    videos: resolveVideos(row.videos),
    story: row.story ? resolveTree(row.story) : null,
    film: row.film ? resolveTree(row.film) : null,
    features: resolveTree(row.features),
    screens: resolveTree(row.screens),
    preview: row.preview ? (row.preview as unknown as Project["preview"]) : null,
    relatedSlugs: row.related_slugs,
    seo:
      seo.title || seo.description || seo.image
        ? {
            title: seo.title || undefined,
            description: seo.description || undefined,
            image: (seo.image && resolveMediaSrc(seo.image)) || undefined,
          }
        : undefined,
  };
}

export type { MediaImage };

import "server-only";

import { builtinMedia } from "@/features/projects/media";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { storageBuckets, storagePublicUrl } from "@/lib/supabase/storage";
import type { MediaItem, MediaUse } from "./types";

export type { MediaItem, MediaUse };

/**
 * The media library: every public picture and film the site can use.
 *
 * - Built-in: pictures shipped with the site (src/features/projects/media).
 *   Optimised at build time; they can be used but not deleted here.
 * - portfolio-media (public bucket): project pictures and films uploaded in the admin.
 * - brand-assets (public bucket): logos, favicon, profile and share images,
 *   managed in Brand identity; listed here so their use can be seen.
 *
 * Customer files (inquiry-uploads, production-files) are private and are
 * never listed here: they stay with their inquiry.
 */


const kindOf = (mime: string) => (mime.startsWith("image/") ? "image" : mime.startsWith("video/") ? "video" : "other");

/** The Link Hub's rendered sculpture, one picture per layout (public/media/link-hub). */
const linkHubArt = [
  { layout: "desktop", width: 1920, height: 1080 },
  { layout: "tablet", width: 1240, height: 1653 },
  { layout: "mobile", width: 780, height: 1688 },
] as const;

export function builtinItems(): MediaItem[] {
  const art: MediaItem[] = linkHubArt.map((a) => ({
    ref: `/media/link-hub/sculpture-${a.layout}-${a.width}.webp`,
    name: `link-hub-sculpture-${a.layout}`,
    source: "built-in",
    url: `/media/link-hub/sculpture-${a.layout}-${a.width}.webp`,
    kind: "image",
    format: "WebP",
    size: null,
    width: a.width,
    height: a.height,
    uploadedAt: null,
    path: null,
  }));
  return [...art, ...Object.entries(builtinMedia).map(([key, img]): MediaItem => ({
    ref: `builtin:${key}`,
    name: key,
    source: "built-in",
    url: img.src,
    kind: "image",
    format: "WebP",
    size: null,
    width: img.width,
    height: img.height,
    uploadedAt: null,
    path: null,
  }))];
}

type StorageClient = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

/** Lists one folder level by level (Storage lists one level at a time). */
async function listBucket(supabase: StorageClient, bucket: string, prefix = "", depth = 0): Promise<{ path: string; size: number | null; mime: string; created: string | null }[]> {
  const { data, error } = await supabase.storage.from(bucket).list(prefix, { limit: 1000, sortBy: { column: "created_at", order: "desc" } });
  if (error || !data) return [];
  const out: { path: string; size: number | null; mime: string; created: string | null }[] = [];
  for (const entry of data) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.id === null) {
      // A folder.
      if (depth < 3) out.push(...(await listBucket(supabase, bucket, path, depth + 1)));
      continue;
    }
    if (entry.name === ".emptyFolderPlaceholder") continue;
    const meta = (entry.metadata ?? {}) as { size?: number; mimetype?: string };
    out.push({ path, size: meta.size ?? null, mime: meta.mimetype ?? "", created: entry.created_at ?? null });
  }
  return out;
}

/** Everything in the library. Uses the admin's session (storage policies apply). */
export async function getMediaLibrary(): Promise<{ items: MediaItem[]; error: string | null }> {
  const items = builtinItems();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { items, error: "Storage is not configured: only the built-in pictures are listed." };
  const [portfolio, brand] = await Promise.all([listBucket(supabase, storageBuckets.portfolioMedia), listBucket(supabase, storageBuckets.brandAssets)]);
  for (const f of portfolio) {
    items.push({
      ref: `storage:${f.path}`,
      name: f.path.split("/").pop() ?? f.path,
      source: "portfolio",
      url: storagePublicUrl("portfolioMedia", f.path),
      kind: kindOf(f.mime),
      format: (f.mime.split("/")[1] ?? "file").toUpperCase(),
      size: f.size,
      width: null,
      height: null,
      uploadedAt: f.created,
      path: f.path,
    });
  }
  for (const f of brand) {
    const url = storagePublicUrl("brandAssets", f.path);
    items.push({
      ref: url,
      name: f.path.split("/").pop() ?? f.path,
      source: "brand",
      url,
      kind: kindOf(f.mime),
      format: (f.mime.split("/")[1] ?? "file").toUpperCase(),
      size: f.size,
      width: null,
      height: null,
      uploadedAt: f.created,
      path: f.path,
    });
  }
  return { items, error: null };
}


/**
 * Where each reference is used: projects (any status), offerings, uploaded
 * films, brand identity and page share images. One read per table.
 */
export async function getMediaUsage(): Promise<Map<string, MediaUse[]>> {
  const uses = new Map<string, MediaUse[]>();
  const add = (ref: string, use: MediaUse) => uses.set(ref, [...(uses.get(ref) ?? []), use]);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return uses;

  const [projects, products, productMedia, videos, brand, pages, hub] = await Promise.all([
    supabase.from("portfolio_projects").select("id, title, status, cover, videos, story, screens, seo"),
    supabase.from("products").select("id, name, slug, published, cover_key"),
    supabase.from("product_media").select("product_id, media_key, path"),
    supabase.from("portfolio_videos").select("id, title, published, video_path, poster_path"),
    supabase.from("brand_settings").select("*"),
    supabase.from("site_content").select("content, published").eq("key", "pages"),
    supabase.from("site_content").select("content, published").eq("key", "link-hub"),
  ]);

  const refPattern = /(builtin:[a-z0-9-]+|storage:[A-Za-z0-9._\-/]+|\/media\/[A-Za-z0-9._\-/]+)/g;
  for (const p of projects.data ?? []) {
    const text = JSON.stringify([p.cover, p.videos, p.story, p.screens, p.seo]);
    for (const ref of new Set(text.match(refPattern) ?? [])) {
      add(ref, { where: `Project: ${p.title}${p.status === "published" ? "" : ` (${p.status})`}`, href: `/admin/portfolio/${p.id}`, live: p.status === "published" });
    }
  }
  for (const p of products.data ?? []) {
    if (p.cover_key) add(`builtin:${p.cover_key}`, { where: `Offering: ${p.name}`, href: `/admin/products/${p.id}`, live: p.published });
  }
  const productNames = new Map((products.data ?? []).map((p) => [p.id, p]));
  for (const m of productMedia.data ?? []) {
    const product = productNames.get(m.product_id);
    const use = { where: `Offering gallery: ${product?.name ?? "offering"}`, href: `/admin/products/${m.product_id}`, live: product?.published ?? false };
    if (m.media_key) add(`builtin:${m.media_key}`, use);
    if (m.path) add(`storage:${m.path}`, use);
  }
  for (const v of videos.data ?? []) {
    const use = { where: `Motion graphics: ${v.title}`, href: "/admin/motion-graphics", live: v.published };
    add(`storage:${v.video_path}`, use);
    add(`storage:${v.poster_path}`, use);
  }
  for (const row of brand.data ?? []) {
    for (const [field, value] of Object.entries(row)) {
      if (typeof value === "string" && value.startsWith("https://") && field.endsWith("_url")) {
        add(value, { where: `Brand identity: ${field.replace(/_url$/, "").replace(/_/g, " ")}${row.published ? "" : " (draft)"}`, href: "/admin/brand", live: Boolean(row.published) });
      }
    }
  }
  for (const row of pages.data ?? []) {
    const content = row.content as { pages?: Record<string, { image?: string }> };
    for (const [path, page] of Object.entries(content.pages ?? {})) {
      if (page.image) add(page.image, { where: `Share image for ${path}${row.published ? "" : " (draft)"}`, href: "/admin/content/seo", live: row.published });
    }
  }
  for (const row of hub.data ?? []) {
    const c = row.content as { profile?: { avatar?: string }; appearance?: { art?: Record<string, string | undefined> }; links?: { title: string; thumbnail?: string }[] };
    const at = (where: string) => ({ where: `Link Hub: ${where}${row.published ? "" : " (draft)"}`, href: "/admin/link-hub", live: row.published });
    if (c.profile?.avatar) add(c.profile.avatar, at("profile picture"));
    for (const [layout, ref] of Object.entries(c.appearance?.art ?? {})) if (ref) add(ref, at(`${layout} background`));
    for (const l of c.links ?? []) if (l.thumbnail) add(l.thumbnail, at(`picture for “${l.title}”`));
  }
  return uses;
}

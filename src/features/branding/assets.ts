import { supabasePublicConfig } from "@/lib/supabase/env";
import { storageBuckets } from "@/lib/supabase/storage";

/**
 * Brand asset rules — shared by the upload UI (client checks + previews) and
 * the upload Server Action (authoritative checks). The bucket itself also
 * enforces a 5 MB ceiling and an image-only MIME allow-list.
 */
export type BrandAssetKind = "logo" | "logo_light" | "logo_dark" | "favicon" | "profile" | "og";

export interface BrandAssetRule {
  field:
    | "logo_url"
    | "logo_light_url"
    | "logo_dark_url"
    | "favicon_url"
    | "profile_image_url"
    | "og_image_url";
  label: string;
  hint: string;
  accept: readonly string[];
  maxBytes: number;
  /** Preview frame shape. */
  frame: "wide" | "square" | "portrait" | "social";
}

const KB = 1024;
const MB = 1024 * KB;
const LOGO_TYPES = ["image/svg+xml", "image/png", "image/webp"] as const;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

export const brandAssetRules: Record<BrandAssetKind, BrandAssetRule> = {
  logo: {
    field: "logo_url",
    label: "Main logo",
    hint: "SVG or PNG with a transparent background. Up to 2 MB.",
    accept: LOGO_TYPES,
    maxBytes: 2 * MB,
    frame: "wide",
  },
  logo_light: {
    field: "logo_light_url",
    label: "Light logo",
    hint: "Light-coloured version, used on dark backgrounds.",
    accept: LOGO_TYPES,
    maxBytes: 2 * MB,
    frame: "wide",
  },
  logo_dark: {
    field: "logo_dark_url",
    label: "Dark logo",
    hint: "Dark-coloured version, used on light backgrounds.",
    accept: LOGO_TYPES,
    maxBytes: 2 * MB,
    frame: "wide",
  },
  favicon: {
    field: "favicon_url",
    label: "Favicon",
    hint: "Square PNG (512×512) or SVG. Up to 512 KB.",
    accept: ["image/png", "image/svg+xml", "image/x-icon", "image/vnd.microsoft.icon"],
    maxBytes: 512 * KB,
    frame: "square",
  },
  profile: {
    field: "profile_image_url",
    label: "Profile photograph",
    hint: "JPEG, PNG, WebP or AVIF, at least 800 px wide. Up to 5 MB.",
    accept: PHOTO_TYPES,
    maxBytes: 5 * MB,
    frame: "portrait",
  },
  og: {
    field: "og_image_url",
    label: "Social sharing image",
    hint: "1200×630 JPEG, PNG or WebP. Up to 5 MB.",
    accept: ["image/jpeg", "image/png", "image/webp"],
    maxBytes: 5 * MB,
    frame: "social",
  },
};

export const brandAssetKinds = Object.keys(brandAssetRules) as BrandAssetKind[];

export const extensionForMime: Record<string, string> = {
  "image/svg+xml": "svg",
  "image/png": "png",
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/avif": "avif",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
};

/** Public URL prefix of the brand bucket, or null when Supabase is off. */
export function brandAssetUrlPrefix(): string | null {
  if (!supabasePublicConfig) return null;
  return `${supabasePublicConfig.url.replace(/\/$/, "")}/storage/v1/object/public/${storageBuckets.brandAssets}/`;
}

/** Asset URLs must point into our own brand bucket. */
export function isBrandAssetUrl(url: string): boolean {
  const prefix = brandAssetUrlPrefix();
  return prefix !== null && url.startsWith(prefix) && !url.includes("..");
}

export function validateAssetFile(
  kind: BrandAssetKind,
  file: { type: string; size: number },
): string | null {
  const rule = brandAssetRules[kind];
  if (!rule.accept.includes(file.type)) {
    return `Unsupported file type. Use ${rule.accept.map((t) => extensionForMime[t]?.toUpperCase()).filter(Boolean).join(", ")}.`;
  }
  if (file.size <= 0) return "The file is empty.";
  if (file.size > rule.maxBytes) {
    return `File is too large (${formatBytes(file.size)}). Maximum is ${formatBytes(rule.maxBytes)}.`;
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) return `${Math.round(bytes / KB)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}

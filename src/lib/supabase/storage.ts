import { supabasePublicConfig } from "./env";

/**
 * Storage bucket registry. Every bucket name lives here; buckets and their
 * policies are created by SQL migrations in /supabase/migrations.
 *
 *  - brandAssets: PUBLIC, images only (logos, favicon, profile, OG image).
 *  - portfolioMedia: PUBLIC, portfolio videos and their cover images.
 *
 * Never put private documents in a public bucket. Contracts, client files
 * and private customer previews get their own private buckets with signed
 * URLs in later stages.
 */
export const storageBuckets = {
  brandAssets: "brand-assets",
  portfolioMedia: "portfolio-media",
} as const satisfies Record<string, string>;

export type StorageBucket = (typeof storageBuckets)[keyof typeof storageBuckets];

/** Max upload size accepted by any bucket (Supabase Free: 50 MB). */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

/** Public URL of a file in one of the public buckets. */
export function storagePublicUrl(bucket: keyof typeof storageBuckets, path: string): string {
  const origin = supabasePublicConfig?.url.replace(/\/$/, "") ?? "";
  return `${origin}/storage/v1/object/public/${storageBuckets[bucket]}/${path}`;
}

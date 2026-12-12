export type MediaSource = "built-in" | "portfolio" | "brand";

export interface MediaItem {
  /** How content refers to it: builtin:key, storage:path, or the brand asset URL. */
  ref: string;
  name: string;
  source: MediaSource;
  url: string;
  kind: "image" | "video" | "other";
  format: string;
  size: number | null;
  width: number | null;
  height: number | null;
  uploadedAt: string | null;
  /** Bucket path, for uploaded files (replace and delete use it). */
  path: string | null;
}

export interface MediaUse {
  where: string;
  href: string;
  live: boolean;
}

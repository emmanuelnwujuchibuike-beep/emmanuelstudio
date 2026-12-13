"use client";

import { Film, ImageIcon, Search, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { putFile } from "@/lib/supabase/upload";
import { startMediaUpload } from "../actions";
import { acceptedMedia, mediaRules } from "../rules";
import type { MediaItem } from "../types";

export interface PickedMedia {
  ref: string;
  url: string;
  width: number;
  height: number;
  seconds: number | null;
  type: string;
}

/** Reads a picture's or film's real size in the browser (uploads don't store it). */
export function measure(url: string, kind: "image" | "video"): Promise<{ width: number; height: number; seconds: number | null }> {
  return new Promise((resolve) => {
    if (kind === "image") {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight, seconds: null });
      img.onerror = () => resolve({ width: 1600, height: 900, seconds: null });
      img.src = url;
      return;
    }
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => resolve({ width: video.videoWidth, height: video.videoHeight, seconds: Math.round(video.duration) || null });
    video.onerror = () => resolve({ width: 1920, height: 1080, seconds: null });
    video.src = url;
  });
}

const typeOf = (item: MediaItem) => (item.kind === "video" ? (item.format === "WEBM" ? "video/webm" : "video/mp4") : `image/${item.format.toLowerCase()}`);

/**
 * Uploads one picture straight into the media library (the same path as the
 * picker's "Upload new"). Returns its reference and a local preview URL.
 */
export async function uploadPicture(file: File, onProgress: (p: number) => void): Promise<{ ok: true; ref: string; url: string } | { ok: false; error: string }> {
  const rule = mediaRules.image;
  if (!(rule.types as readonly string[]).includes(file.type)) return { ok: false, error: "Use a WebP, PNG or JPEG picture." };
  if (file.size > rule.maxBytes) return { ok: false, error: `That file is too large: the limit is ${rule.maxBytes / 1048576} MB.` };
  const start = await startMediaUpload({ name: file.name, type: file.type, size: file.size });
  if (!start.ok) return { ok: false, error: start.error };
  try {
    await putFile(start.data.signedUrl, file, onProgress);
  } catch (e) {
    return { ok: false, error: (e as Error).message || "The upload failed." };
  }
  return { ok: true, ref: start.data.ref, url: URL.createObjectURL(file) };
}

interface Props {
  open: boolean;
  onClose: () => void;
  onPick: (media: PickedMedia) => void;
  items: MediaItem[];
  kind: "image" | "video";
  /** Brand assets are managed in Brand identity; pickers that store portfolio refs leave them out. */
  includeBrand?: boolean;
}

/**
 * Choose a picture or film from the library, or upload a new one to the
 * public portfolio bucket. Never lists customer files (they are private).
 */
export function MediaPicker({ open, onClose, onPick, items, kind, includeBrand = false }: Props) {
  const [query, setQuery] = useState("");
  const [uploaded, setUploaded] = useState<MediaItem[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...uploaded, ...items].filter(
      (item) => item.kind === kind && (includeBrand || item.source !== "brand") && (!q || item.name.toLowerCase().includes(q) || item.ref.toLowerCase().includes(q)),
    );
  }, [items, uploaded, kind, query, includeBrand]);

  async function choose(item: MediaItem) {
    setBusy(true);
    const size = item.width && item.height ? { width: item.width, height: item.height, seconds: null } : await measure(item.url, kind);
    setBusy(false);
    onPick({ ref: item.ref, url: item.url, ...size, type: typeOf(item) });
    onClose();
  }

  async function upload(file: File) {
    setError(null);
    const rule = kind === "image" ? mediaRules.image : mediaRules.video;
    if (!(rule.types as readonly string[]).includes(file.type)) return setError(kind === "image" ? "Use a WebP, PNG or JPEG picture." : "Use an MP4 or WebM film.");
    if (file.size > rule.maxBytes) return setError(`That file is too large: the limit is ${rule.maxBytes / 1048576} MB.`);
    const start = await startMediaUpload({ name: file.name, type: file.type, size: file.size });
    if (!start.ok) return setError(start.error);
    try {
      setProgress(0);
      await putFile(start.data.signedUrl, file, setProgress);
    } catch (e) {
      setProgress(null);
      return setError((e as Error).message || "The upload failed.");
    }
    setProgress(null);
    const url = URL.createObjectURL(file);
    const size = await measure(url, kind);
    const item: MediaItem = {
      ref: start.data.ref,
      name: start.data.path.split("/").pop() ?? file.name,
      source: "portfolio",
      url,
      kind,
      format: file.type.split("/")[1]!.toUpperCase(),
      size: file.size,
      width: size.width,
      height: size.height,
      uploadedAt: new Date().toISOString(),
      path: start.data.path,
    };
    setUploaded((list) => [item, ...list]);
    onPick({ ref: item.ref, url, ...size, type: file.type });
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={kind === "image" ? "Choose a picture" : "Choose a film"} size="lg">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name"
              className="h-10 w-full rounded-md border border-line bg-canvas pr-3 pl-9 text-sm"
            />
          </label>
          <input
            ref={input}
            type="file"
            accept={acceptedMedia.split(",").filter((t) => t.startsWith(kind === "image" ? "image/" : "video/")).join(",")}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
          <Button size="sm" variant="secondary" iconLeft={<Upload className="size-4" aria-hidden />} loading={progress !== null} onClick={() => input.current?.click()}>
            {progress !== null ? `Uploading ${Math.round(progress * 100)}%` : "Upload new"}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="type-body-sm text-danger">
            {error}
          </p>
        ) : null}
        <ul className="grid max-h-[55dvh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 md:grid-cols-4" aria-busy={busy || undefined}>
          {shown.map((item) => (
            <li key={item.ref}>
              <button
                type="button"
                onClick={() => void choose(item)}
                className="group flex w-full flex-col gap-1.5 rounded-md border border-line p-1.5 text-left transition-colors hover:border-line-accent"
              >
                <span className="relative block aspect-video overflow-hidden rounded-sm bg-surface">
                  {item.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails of arbitrary uploads
                    <img src={item.url} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <Film className="absolute inset-0 m-auto size-6 text-ink-muted" aria-hidden />
                  )}
                </span>
                <span className="type-meta truncate text-ink-secondary">{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
        {shown.length === 0 ? (
          <p className="type-body-sm flex items-center gap-2 text-ink-muted">
            <ImageIcon className="size-4" aria-hidden /> Nothing matches. Upload a file, or change the search.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

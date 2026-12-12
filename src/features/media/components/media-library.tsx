"use client";

import { Film, RefreshCw, Search, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { putFile } from "@/lib/supabase/upload";
import { deleteMedia, finishMediaReplace, startMediaReplace, startMediaUpload } from "../actions";
import { acceptedMedia, mediaRules } from "../rules";
import type { MediaItem, MediaUse } from "../types";

const sourceLabel = { "built-in": "Built in", portfolio: "Uploaded", brand: "Brand" } as const;
const size = (bytes: number | null) => (bytes == null ? null : bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null);

function check(file: File): string | null {
  const rule = file.type.startsWith("image/") ? mediaRules.image : file.type.startsWith("video/") ? mediaRules.video : null;
  if (!rule || !(rule.types as readonly string[]).includes(file.type)) return "Use a WebP, PNG or JPEG picture, or an MP4 or WebM film.";
  return file.size > rule.maxBytes ? `That file is too large: the limit is ${rule.maxBytes / 1048576} MB.` : null;
}

/**
 * Every public picture and film. Customer files are private and live with
 * their inquiry; they never appear here.
 */
export function MediaLibrary({ items, usage }: { items: MediaItem[]; usage: Record<string, MediaUse[]> }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | MediaItem["source"]>("all");
  const [kind, setKind] = useState<"all" | "image" | "video">("all");
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
  const replace = useRef<HTMLInputElement>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => (source === "all" || i.source === source) && (kind === "all" || i.kind === kind) && (!q || i.name.toLowerCase().includes(q) || i.ref.toLowerCase().includes(q)));
  }, [items, query, source, kind]);
  const uses = selected ? (usage[selected.ref] ?? []) : [];

  async function send(file: File, path?: string) {
    const bad = check(file);
    if (bad) return setNotice({ ok: false, text: bad });
    const start = path ? await startMediaReplace(path, { name: file.name, type: file.type, size: file.size }) : await startMediaUpload({ name: file.name, type: file.type, size: file.size });
    if (!start.ok) return setNotice({ ok: false, text: start.error });
    try {
      setProgress(0);
      await putFile(start.data.signedUrl, file, setProgress, undefined, Boolean(path));
    } catch (e) {
      setProgress(null);
      return setNotice({ ok: false, text: (e as Error).message || "The upload failed." });
    }
    setProgress(null);
    if (path) await finishMediaReplace();
    setNotice({ ok: true, text: path ? "Replaced. Pages using it now show the new file (browsers may keep the old copy for a while)." : "Uploaded. Choose it from any picture or film field." });
    setSelected(null);
    router.refresh();
  }

  async function remove() {
    if (!selected?.path) return;
    const result = await deleteMedia(selected.path);
    setConfirmDelete(false);
    setNotice({ ok: result.ok, text: result.ok ? (result.message ?? "Deleted.") : result.error });
    if (result.ok) {
      setSelected(null);
      router.refresh();
    }
  }

  const filter = (value: string, current: string, set: (v: never) => void, label: string) => (
    <button
      key={value}
      type="button"
      aria-pressed={current === value}
      onClick={() => set(value as never)}
      className="type-body-sm rounded-full border border-line px-3 py-1.5 text-ink-secondary hover:text-ink aria-pressed:border-line-accent aria-pressed:text-ink"
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-6" data-media-library>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-48 flex-1">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" className="h-10 w-full rounded-md border border-line bg-canvas pr-3 pl-9 text-sm" />
        </label>
        <input ref={upload} type="file" accept={acceptedMedia} className="sr-only" tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void send(f); }} />
        <Button iconLeft={<Upload className="size-4" aria-hidden />} loading={progress !== null && !selected} onClick={() => upload.current?.click()}>
          {progress !== null && !selected ? `Uploading ${Math.round(progress * 100)}%` : "Upload"}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {(["all", "built-in", "portfolio", "brand"] as const).map((s) => filter(s, source, setSource as (v: never) => void, s === "all" ? "All sources" : sourceLabel[s]))}
        <span className="mx-1 w-px bg-line" />
        {(["all", "image", "video"] as const).map((k) => filter(k, kind, setKind as (v: never) => void, k === "all" ? "Pictures and films" : k === "image" ? "Pictures" : "Films"))}
      </div>
      {notice ? (
        <p role="status" className={`type-body-sm ${notice.ok ? "text-success" : "text-danger"}`}>
          {notice.text}
        </p>
      ) : null}
      <p className="type-meta text-ink-muted">
        {shown.length} of {items.length} files. Pictures up to {mediaRules.image.maxBytes / 1048576} MB, films up to {mediaRules.video.maxBytes / 1048576} MB.
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((item) => {
          const count = usage[item.ref]?.length ?? 0;
          return (
            <li key={item.ref}>
              <button type="button" onClick={() => setSelected(item)} className="flex w-full flex-col gap-2 rounded-lg border border-line p-2 text-left transition-colors hover:border-line-accent">
                <span className="relative block aspect-video overflow-hidden rounded-md bg-surface">
                  {item.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails of arbitrary files
                    <img src={item.url} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <Film className="absolute inset-0 m-auto size-6 text-ink-muted" aria-hidden />
                  )}
                </span>
                <span className="type-meta truncate">{item.name}</span>
                <span className="flex flex-wrap gap-1.5">
                  <Badge tone={item.source === "portfolio" ? "violet" : "neutral"}>{sourceLabel[item.source]}</Badge>
                  <Badge tone={count ? "success" : "neutral"}>{count ? `Used ${count}×` : "Unused"}</Badge>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {selected ? (
        <Modal open size="lg" onClose={() => setSelected(null)} title={selected.name} description={`${sourceLabel[selected.source]} · ${selected.format}${size(selected.size) ? ` · ${size(selected.size)}` : ""}${selected.width ? ` · ${selected.width} × ${selected.height}` : ""}${date(selected.uploadedAt) ? ` · ${date(selected.uploadedAt)}` : ""}`}>
          <div className="flex flex-col gap-5">
            <div className="overflow-hidden rounded-md bg-surface">
              {selected.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview
                <img src={selected.url} alt="" className="max-h-[50dvh] w-full object-contain" />
              ) : (
                <video src={selected.url} controls preload="metadata" className="max-h-[50dvh] w-full" />
              )}
            </div>
            <code className="type-meta break-all text-ink-muted">{selected.ref}</code>
            <div className="flex flex-col gap-2">
              <p className="type-label">Used in</p>
              {uses.length ? (
                <ul className="flex flex-col gap-1">
                  {uses.map((u, i) => (
                    <li key={i} className="type-body-sm">
                      <Link href={u.href} className="underline-offset-4 hover:underline">
                        {u.where}
                      </Link>{" "}
                      {u.live ? <Badge tone="success">Live</Badge> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="type-body-sm text-ink-secondary">Nothing uses it.</p>
              )}
            </div>
            {selected.source === "portfolio" && selected.path ? (
              <div className="flex flex-wrap gap-3">
                <input ref={replace} type="file" accept={selected.kind === "image" ? mediaRules.image.types.join(",") : mediaRules.video.types.join(",")} className="sr-only" tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void send(f, selected.path!); }} />
                <Button variant="secondary" iconLeft={<RefreshCw className="size-4" aria-hidden />} loading={progress !== null} onClick={() => replace.current?.click()}>
                  {progress !== null ? `Uploading ${Math.round(progress * 100)}%` : "Replace file"}
                </Button>
                <Button variant="danger" iconLeft={<Trash2 className="size-4" aria-hidden />} disabled={uses.length > 0} title={uses.length ? "Remove it from the places above first" : undefined} onClick={() => setConfirmDelete(true)}>
                  Delete
                </Button>
              </div>
            ) : (
              <p className="type-body-sm text-ink-muted">
                {selected.source === "brand" ? (
                  <>Brand files are managed in <Link href="/admin/brand" className="underline underline-offset-4">Brand identity</Link>.</>
                ) : (
                  "Built-in pictures ship with the site; they can be used but not changed here."
                )}
              </p>
            )}
            {uses.length && selected.source === "portfolio" ? <p className="type-meta text-warning">A file in use can be replaced, not deleted: deleting it would break {uses.length === 1 ? "that page" : "those pages"}.</p> : null}
          </div>
        </Modal>
      ) : null}
      {confirmDelete && selected ? (
        <Modal
          open
          size="sm"
          onClose={() => setConfirmDelete(false)}
          title="Delete this file for good?"
          description={`“${selected.name}” is removed from storage. This can’t be undone.`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={remove}>
                Delete permanently
              </Button>
            </>
          }
        />
      ) : null}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Section, TextInput, nul } from "@/components/admin/form-kit";
import { Button } from "@/components/ui/button";
import { MediaPicker } from "@/features/media/components/media-picker";
import type { MediaItem } from "@/features/media/types";
import { editablePages } from "../schema";
import type { PageSeo, PagesContent } from "../types";
import { ContentShell } from "./content-shell";

interface State {
  hasDraft: boolean;
  hasLive: boolean;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
}

/** Per-page search title, description, share image and indexing. Empty fields keep the page's own. */
export function SeoEditor({ draft, state, media, storageBase, defaults }: { draft: PagesContent; state: State; media: MediaItem[]; storageBase: string; defaults: { title: string; description: string } }) {
  const [pages, setPages] = useState<Record<string, PageSeo>>(() => draft.pages ?? {});
  const [picking, setPicking] = useState<string | null>(null);
  const urls = useMemo(() => new Map(media.map((m) => [m.ref, m.url])), [media]);
  const urlFor = (ref: string) => urls.get(ref) ?? (ref.startsWith("storage:") ? `${storageBase}${ref.slice(8)}` : ref.startsWith("https://") ? ref : null);

  // Keep only pages with something set.
  const value: PagesContent = (() => {
    const entries = Object.entries(pages).flatMap(([path, p]) => {
      const clean: PageSeo = {};
      if (p.title?.trim()) clean.title = p.title.trim();
      if (p.description?.trim()) clean.description = p.description.trim();
      if (p.image) clean.image = p.image;
      if (p.noindex) clean.noindex = true;
      return Object.keys(clean).length ? [[path, clean] as const] : [];
    });
    return entries.length ? { pages: Object.fromEntries(entries) } : {};
  })();
  const [saved, setSaved] = useState(() => JSON.stringify(value));
  const dirty = JSON.stringify(value) !== saved;
  const set = (path: string, patch: Partial<PageSeo>) => setPages((all) => ({ ...all, [path]: { ...all[path], ...patch } }));

  return (
    <ContentShell
      contentKey="pages"
      value={value}
      dirty={dirty}
      onSaved={() => setSaved(JSON.stringify(value))}
      onReset={() => {
        setPages({});
        setSaved(JSON.stringify({}));
      }}
      {...state}
    >
      <div className="rounded-lg border border-line bg-surface p-card">
        <p className="type-label">Site-wide defaults</p>
        <p className="type-body-sm mt-2 text-ink-secondary">
          “{defaults.title}”: {defaults.description}
        </p>
        <p className="type-body-sm mt-2 text-ink-muted">
          The default title, description, keywords and share image are part of the brand: <Link href="/admin/brand" className="underline underline-offset-4">edit them in Brand identity</Link>. Admin, tracking and draft pages are never indexed.
        </p>
      </div>
      {editablePages.map((page) => {
        const p = pages[page.path] ?? {};
        const image = p.image ? urlFor(p.image) : null;
        return (
          <Section key={page.path} id={`page-${page.path}`} title={page.name} description={`${page.path} · Empty fields keep the page’s own wording.`}>
            <div className="grid gap-4 md:grid-cols-2">
              <TextInput label="Search title" hint="About 50–60 characters." max={70} value={p.title ?? null} onChange={(title) => set(page.path, { title: nul(title) ?? undefined })} />
              <TextInput label="Search description" hint="About 120–160 characters." rows={2} max={200} value={p.description ?? null} onChange={(description) => set(page.path, { description: nul(description) ?? undefined })} />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="relative flex aspect-[1200/630] w-40 items-center justify-center overflow-hidden rounded-md border border-line bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
                {image ? <img src={image} alt="" className="size-full object-cover" /> : <span className="type-meta text-ink-muted">Default image</span>}
              </span>
              <Button size="sm" variant="secondary" onClick={() => setPicking(page.path)}>
                {p.image ? "Change share image" : "Choose share image"}
              </Button>
              {p.image ? (
                <Button size="sm" variant="ghost" onClick={() => set(page.path, { image: undefined })}>
                  Use the default
                </Button>
              ) : null}
              {page.path !== "/" ? (
                <label className="type-body-sm flex items-center gap-2">
                  <input type="checkbox" checked={Boolean(p.noindex)} onChange={(e) => set(page.path, { noindex: e.target.checked || undefined })} /> Keep out of search engines
                </label>
              ) : null}
            </div>
          </Section>
        );
      })}
      {picking ? (
        <MediaPicker
          open
          includeBrand
          kind="image"
          items={media}
          onClose={() => setPicking(null)}
          onPick={(m) => {
            set(picking, { image: m.ref });
            setPicking(null);
          }}
        />
      ) : null}
    </ContentShell>
  );
}

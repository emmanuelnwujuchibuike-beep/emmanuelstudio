"use client";

import { ExternalLink, Eye, Film, ImageIcon, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { ListOf, NumberInput, Section, TextInput, nul } from "@/components/admin/form-kit";
import { MediaPicker, type PickedMedia } from "@/features/media/components/media-picker";
import type { MediaItem } from "@/features/media/types";
import { classificationLabels, motionCategories, portfolioCategories } from "../../categories";
import { deleteProject, saveProject, setProjectStatus } from "../../project-actions";

/* ---- Form shape: the table's columns, as the server schema reads them ---- */

interface Img {
  src: string;
  alt: string;
}
interface Titled {
  title: string;
  text: string;
}
interface VideoSource {
  src: string;
  type: string;
  media?: string;
}
interface Video {
  id: string;
  label: string;
  sources: VideoSource[];
  poster: Img;
  preview: string | null;
  previewSources?: { src: string; type: string }[];
  width: number;
  height: number;
  seconds: number | null;
  fps?: number | null;
  description: string | null;
}
interface Story {
  overview: string | null;
  purpose: string | null;
  contribution: string | null;
  direction: string | null;
  process: Titled[];
  result: string | null;
  gallery: Img[];
}
interface FilmNotes {
  concept: string | null;
  script: string[];
  techniques: string | null;
  typography: string | null;
  sound: string | null;
}
interface Screen {
  image: Img & { width: number; height: number };
  device: "desktop" | "mobile";
  caption: string | null;
}
export interface ProjectForm {
  slug: string;
  title: string;
  description: string;
  kind: string;
  category: string;
  motion_categories: string[];
  classification: "demonstration" | "commissioned" | "own-product";
  year: number | null;
  tools: string[];
  featured_order: number | null;
  homepage_order: number | null;
  cover: { type: "image"; image: Img } | { type: "art"; art: "storefront" | "dashboard" | "mobile" };
  videos: Video[];
  story: Story | null;
  film: FilmNotes | null;
  features: Titled[];
  screens: Screen[];
  preview: { url: string; label: string; embed: boolean } | null;
  related_slugs: string[];
  seo: { title: string | null; description: string | null; image: string | null };
}

const emptyStory: Story = { overview: null, purpose: null, contribution: null, direction: null, process: [], result: null, gallery: [] };
const emptyFilm: FilmNotes = { concept: null, script: [], techniques: null, typography: null, sound: null };

/* ---- Small building blocks ---- */

interface MediaCtx {
  urlFor: (ref: string) => string | null;
  pick: (kind: "image" | "video", onPick: (m: PickedMedia) => void) => void;
}

function Thumb({ url, kind }: { url: string | null; kind: "image" | "video" }) {
  return (
    <span className="relative flex aspect-video w-36 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-surface">
      {url && kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview of a chosen file
        <img src={url} alt="" className="size-full object-cover" />
      ) : kind === "video" && url ? (
        <Film className="size-5 text-champagne" aria-hidden />
      ) : (
        <ImageIcon className="size-5 text-ink-muted" aria-hidden />
      )}
    </span>
  );
}

function ImageInput({ label, value, onChange, media, withAlt = true, hint }: { label: string; value: Img | null; onChange: (v: Img & { width: number; height: number }) => void; media: MediaCtx; withAlt?: boolean; hint?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="type-label">{label}</span>
      <div className="flex flex-wrap items-start gap-4">
        <Thumb url={value ? media.urlFor(value.src) : null} kind="image" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => media.pick("image", (m) => onChange({ src: m.ref, alt: value?.alt ?? "", width: m.width, height: m.height }))}>
              {value ? "Change picture" : "Choose picture"}
            </Button>
            {value ? <code className="type-meta truncate text-ink-muted">{value.src}</code> : null}
          </div>
          {withAlt && value ? (
            <TextInput
              label="Description for screen readers (alt text)"
              hint="What the picture shows, in a sentence. Leave empty only for pure decoration."
              max={300}
              value={value.alt}
              onChange={(alt) => onChange({ ...(value as Img & { width: number; height: number }), alt })}
            />
          ) : null}
          {hint ? <p className="type-meta text-ink-muted">{hint}</p> : null}
        </div>
      </div>
    </div>
  );
}

/* ---- The editor ---- */

interface Props {
  id: string;
  status: "draft" | "published" | "archived";
  initial: ProjectForm;
  media: MediaItem[];
  storageBase: string;
  others: { slug: string; title: string }[];
}

type Confirm = "published" | "draft" | "archived" | "restore" | "delete" | null;

export function ProjectEditor({ id, status, initial, media, storageBase, others }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<ProjectForm>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [picker, setPicker] = useState<{ kind: "image" | "video"; onPick: (m: PickedMedia) => void } | null>(null);
  const [stash, setStash] = useState<{ story: Story | null; film: FilmNotes | null }>({ story: null, film: null });
  const dirty = JSON.stringify(form) !== saved;

  const urls = useMemo(() => new Map(media.map((m) => [m.ref, m.url])), [media]);
  const mediaCtx: MediaCtx = {
    urlFor: (ref) => urls.get(ref) ?? (ref.startsWith("storage:") ? `${storageBase}${ref.slice(8)}` : ref.startsWith("/") ? ref : null),
    pick: (kind, onPick) => setPicker({ kind, onPick }),
  };
  const set = <K extends keyof ProjectForm>(key: K, value: ProjectForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const isFilm = form.category === "motion-graphics";

  async function save() {
    setBusy(true);
    setNotice(null);
    // Lists typed as text keep a trailing blank while typing; drop blanks before saving.
    const clean: ProjectForm = {
      ...form,
      tools: form.tools.map((t) => t.trim()).filter(Boolean),
      film: form.film ? { ...form.film, script: form.film.script.map((l) => l.trim()).filter(Boolean) } : null,
    };
    const result = await saveProject(id, clean);
    setBusy(false);
    if (!result.ok) return setNotice({ ok: false, text: result.error });
    setForm(clean);
    setSaved(JSON.stringify(clean));
    setNotice({ ok: true, text: result.message ?? "Saved." });
    router.refresh();
  }

  async function act(kind: Exclude<Confirm, null>) {
    setBusy(true);
    const result = kind === "delete" ? await deleteProject(id) : await setProjectStatus(id, kind === "restore" ? "draft" : kind);
    setBusy(false);
    setConfirm(null);
    if (!result.ok) return setNotice({ ok: false, text: result.error });
    if (kind === "delete") return router.push("/admin/portfolio");
    setNotice({ ok: true, text: result.message ?? "Done." });
    router.refresh();
  }

  const confirmText: Record<Exclude<Confirm, null>, { title: string; body: string; button: string; danger?: boolean }> = {
    published: { title: "Publish this project?", body: "It appears on the Work page and at its own address straight away. Unsaved edits are not included: save first.", button: "Publish" },
    draft: { title: "Unpublish this project?", body: "It leaves the Work page and its address stops working for visitors. You can publish it again at any time.", button: "Unpublish" },
    archived: { title: "Archive this project?", body: "It leaves the site and the main list but is kept, with all its content. You can restore it later.", button: "Archive" },
    restore: { title: "Restore this project?", body: "It comes back as a draft. Nothing appears on the site until you publish it.", button: "Restore as draft" },
    delete: { title: "Delete this project for good?", body: "This can’t be undone. Its text and settings are removed; uploaded files stay in the media library. Archiving is usually the better choice.", button: "Delete permanently", danger: true },
  };

  return (
    <div className="flex flex-col gap-10 pb-28" data-project-editor>
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={status === "published" ? "success" : status === "draft" ? "warning" : "neutral"}>{status === "published" ? "Published" : status === "draft" ? "Draft" : "Archived"}</Badge>
        {status === "published" ? (
          <Link href={`/work/${initial.slug}`} target="_blank" className="type-body-sm inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink">
            View live page <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        ) : null}
        <Link href={`/admin/portfolio/${id}/preview`} target="_blank" className="type-body-sm inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink">
          <Eye className="size-4" aria-hidden /> Preview the saved version
        </Link>
      </div>

      <Section id="basics" title="Basics" description="What the project is, and where it sits on the Work page.">
        <div className="grid gap-5 md:grid-cols-2">
          <TextInput label="Title" required max={120} value={form.title} onChange={(v) => set("title", v)} />
          <Field label="Address" hint="/work/… Changing it breaks links people already have." required>
            {(a) => <Input {...a} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} value={form.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} />}
          </Field>
        </div>
        <TextInput label="Short description" hint="Shown on cards and as the page introduction." required rows={3} max={400} value={form.description} onChange={(v) => set("description", v)} />
        <div className="grid gap-5 md:grid-cols-3">
          <TextInput label="Kind of project" hint="For example: Online store, Promotional video" required max={80} value={form.kind} onChange={(v) => set("kind", v)} />
          <Field label="Category" required>
            {(a) => (
              <Select {...a} value={form.category} onChange={(e) => set("category", e.target.value)}>
                {portfolioCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="What kind of work" hint="Shown as a label so nobody mistakes a demonstration for client work." required>
            {(a) => (
              <Select {...a} value={form.classification} onChange={(e) => set("classification", e.target.value as ProjectForm["classification"])}>
                {Object.entries(classificationLabels).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        {isFilm ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="type-label pb-2">Motion graphics categories</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {motionCategories.map((c) => (
                <label key={c.id} className="type-body-sm flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.motion_categories.includes(c.id)}
                    onChange={(e) => set("motion_categories", e.target.checked ? [...form.motion_categories, c.id] : form.motion_categories.filter((x) => x !== c.id))}
                  />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
        <div className="grid gap-5 md:grid-cols-4">
          <NumberInput label="Year" value={form.year} onChange={(v) => set("year", v)} />
          <NumberInput label="Featured position" hint="Empty = not featured. 1 comes first; 1.5 sits between 1 and 2." step={0.5} value={form.featured_order} onChange={(v) => set("featured_order", v)} />
          <NumberInput label="Homepage position" hint="Empty = not on the homepage list." step={0.5} value={form.homepage_order} onChange={(v) => set("homepage_order", v)} />
        </div>
        <TextInput
          label="Tools"
          hint="Separated by commas."
          max={600}
          value={form.tools.join(", ")}
          onChange={(v) =>
            set(
              "tools",
              v.split(",").map((t) => t.trimStart()).filter((t, i, all) => t || i === all.length - 1),
            )
          }
        />
      </Section>

      <Section id="cover" title="Cover" description="The picture on cards and at the top of the page. Without one, a drawn illustration is shown.">
        <div className="flex flex-wrap gap-4">
          {(["image", "art"] as const).map((type) => (
            <label key={type} className="type-body-sm flex items-center gap-2">
              <input
                type="radio"
                name="cover-type"
                checked={form.cover.type === type}
                onChange={() => set("cover", type === "art" ? { type: "art", art: "storefront" } : { type: "image", image: { src: "", alt: "" } })}
              />
              {type === "image" ? "A picture" : "A drawn illustration"}
            </label>
          ))}
        </div>
        {form.cover.type === "image" ? (
          <ImageInput label="Cover picture" value={form.cover.image.src ? form.cover.image : null} media={mediaCtx} onChange={({ src, alt }) => set("cover", { type: "image", image: { src, alt } })} />
        ) : (
          <Field label="Illustration">
            {(a) => (
              <Select {...a} value={form.cover.type === "art" ? form.cover.art : "storefront"} onChange={(e) => set("cover", { type: "art", art: e.target.value as "storefront" })}>
                <option value="storefront">Storefront</option>
                <option value="dashboard">Dashboard</option>
                <option value="mobile">Mobile app</option>
              </Select>
            )}
          </Field>
        )}
      </Section>

      <Section id="films" title="Films" description="Videos played on the page (for example widescreen and vertical cuts). Each needs a film file and a poster picture.">
        <ListOf
          items={form.videos}
          onChange={(v) => set("videos", v)}
          max={6}
          itemLabel="film"
          addLabel="Add a film"
          make={(): Video => ({ id: `film-${form.videos.length + 1}`, label: "Widescreen", sources: [], poster: { src: "", alt: "" }, preview: null, width: 1920, height: 1080, seconds: null, description: null })}
          render={(video, setVideo) => (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <TextInput label="Label" hint="Shown on the switch between cuts." max={40} value={video.label} onChange={(label) => setVideo({ ...video, label })} />
                <Field label="Identifier" hint="lowercase-and-hyphens">
                  {(a) => <Input {...a} maxLength={40} value={video.id} onChange={(e) => setVideo({ ...video, id: e.target.value.toLowerCase() })} />}
                </Field>
                <NumberInput label="Length (seconds)" value={video.seconds} onChange={(seconds) => setVideo({ ...video, seconds })} />
              </div>
              <div className="flex flex-col gap-2">
                <span className="type-label">Film files</span>
                {video.sources.map((s, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-3">
                    <Thumb url={mediaCtx.urlFor(s.src)} kind="video" />
                    <code className="type-meta min-w-0 flex-1 truncate">{s.src}</code>
                    <span className="type-meta text-ink-muted">{s.type}</span>
                    <button type="button" aria-label="Remove this file" className="rounded p-1 text-ink-muted hover:text-danger" onClick={() => setVideo({ ...video, sources: video.sources.filter((_, j) => j !== i) })}>
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="secondary"
                  className="self-start"
                  onClick={() =>
                    mediaCtx.pick("video", (m) =>
                      setVideo({ ...video, sources: [...video.sources, { src: m.ref, type: m.type }], width: m.width || video.width, height: m.height || video.height, seconds: m.seconds ?? video.seconds }),
                    )
                  }
                >
                  Add a film file
                </Button>
                <p className="type-meta text-ink-muted">
                  {video.width} × {video.height}
                  {video.previewSources?.length ? ` · plus ${video.previewSources.length} smaller encodings for the card preview` : ""}
                </p>
              </div>
              <ImageInput label="Poster" hint="Shown before the film plays." value={video.poster.src ? video.poster : null} media={mediaCtx} onChange={({ src, alt }) => setVideo({ ...video, poster: { src, alt } })} />
              <div className="flex flex-wrap items-center gap-3">
                <span className="type-label">Short preview loop</span>
                {video.preview ? <code className="type-meta truncate">{video.preview}</code> : <span className="type-meta text-ink-muted">None</span>}
                <Button size="sm" variant="ghost" onClick={() => mediaCtx.pick("video", (m) => setVideo({ ...video, preview: m.ref }))}>
                  {video.preview ? "Change" : "Choose"}
                </Button>
                {video.preview ? (
                  <Button size="sm" variant="ghost" onClick={() => setVideo({ ...video, preview: null, previewSources: undefined })}>
                    Remove
                  </Button>
                ) : null}
              </div>
              <TextInput label="Description" rows={2} max={1200} value={video.description} onChange={(d) => setVideo({ ...video, description: nul(d) })} />
            </>
          )}
        />
      </Section>

      <Section id="story" title="Story" description="The written case study: why it exists, what was done, how, and the result.">
        <label className="type-body-sm flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.story !== null}
            onChange={(e) => {
              if (e.target.checked) set("story", stash.story ?? emptyStory);
              else {
                setStash((s) => ({ ...s, story: form.story }));
                set("story", null);
              }
            }}
          />
          This project has a written story
        </label>
        {form.story ? (
          <StoryFields story={form.story} onChange={(story) => set("story", story)} media={mediaCtx} />
        ) : null}
      </Section>

      {isFilm ? (
        <Section id="film-notes" title="Film notes" description="How the film was made: concept, script, techniques, type and sound.">
          <label className="type-body-sm flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.film !== null}
              onChange={(e) => {
                if (e.target.checked) set("film", stash.film ?? emptyFilm);
                else {
                  setStash((s) => ({ ...s, film: form.film }));
                  set("film", null);
                }
              }}
            />
            Show film notes
          </label>
          {form.film ? (
            <div className="flex flex-col gap-4">
              <TextInput label="Concept" rows={3} max={2000} value={form.film.concept} onChange={(v) => set("film", { ...form.film!, concept: nul(v) })} />
              <TextInput
                label="Script"
                hint="One line per beat."
                rows={6}
                max={12000}
                value={form.film.script.join("\n")}
                onChange={(v) => set("film", { ...form.film!, script: v.split("\n").filter((l, i, all) => l.trim() || i === all.length - 1) })}
              />
              <TextInput label="Techniques" rows={3} max={2000} value={form.film.techniques} onChange={(v) => set("film", { ...form.film!, techniques: nul(v) })} />
              <TextInput label="Typography" rows={2} max={2000} value={form.film.typography} onChange={(v) => set("film", { ...form.film!, typography: nul(v) })} />
              <TextInput label="Sound" rows={2} max={2000} value={form.film.sound} onChange={(v) => set("film", { ...form.film!, sound: nul(v) })} />
            </div>
          ) : null}
        </Section>
      ) : null}

      <Section id="features" title="Features" description="Short highlights shown as a list on the page.">
        <ListOf
          items={form.features}
          onChange={(v) => set("features", v)}
          max={12}
          itemLabel="feature"
          addLabel="Add a feature"
          make={() => ({ title: "", text: "" })}
          render={(f, setF) => (
            <>
              <TextInput label="Title" max={100} value={f.title} onChange={(title) => setF({ ...f, title })} />
              <TextInput label="Text" rows={2} max={1200} value={f.text} onChange={(text) => setF({ ...f, text })} />
            </>
          )}
        />
      </Section>

      <Section id="screens" title="Screens" description="Screenshots shown in a desktop or phone frame.">
        <ListOf
          items={form.screens}
          onChange={(v) => set("screens", v)}
          max={12}
          itemLabel="screen"
          addLabel="Add a screen"
          make={(): Screen => ({ image: { src: "", alt: "", width: 1600, height: 1000 }, device: "desktop", caption: null })}
          render={(s, setS) => (
            <>
              <ImageInput label="Screenshot" value={s.image.src ? s.image : null} media={mediaCtx} onChange={(image) => setS({ ...s, image })} />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Frame">
                  {(a) => (
                    <Select {...a} value={s.device} onChange={(e) => setS({ ...s, device: e.target.value as Screen["device"] })}>
                      <option value="desktop">Desktop</option>
                      <option value="mobile">Phone</option>
                    </Select>
                  )}
                </Field>
                <TextInput label="Caption" max={200} value={s.caption} onChange={(caption) => setS({ ...s, caption: nul(caption) })} />
              </div>
            </>
          )}
        />
      </Section>

      <Section id="live" title="Live preview" description="A link to the working site or demo, optionally shown inside the page.">
        <label className="type-body-sm flex items-center gap-2">
          <input type="checkbox" checked={form.preview !== null} onChange={(e) => set("preview", e.target.checked ? { url: "https://", label: "Open the live demo", embed: false } : null)} />
          Link to a live preview
        </label>
        {form.preview ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Address" hint="https:// only">
              {(a) => <Input {...a} type="url" value={form.preview!.url} onChange={(e) => set("preview", { ...form.preview!, url: e.target.value })} />}
            </Field>
            <TextInput label="Link text" max={80} value={form.preview.label} onChange={(label) => set("preview", { ...form.preview!, label })} />
            <label className="type-body-sm flex items-center gap-2">
              <input type="checkbox" checked={form.preview.embed} onChange={(e) => set("preview", { ...form.preview!, embed: e.target.checked })} />
              Show it inside the page (the site must allow embedding)
            </label>
          </div>
        ) : null}
      </Section>

      <Section id="related" title="Related projects" description="Up to six, shown at the end of the page.">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((o) => (
            <label key={o.slug} className="type-body-sm flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.related_slugs.includes(o.slug)}
                disabled={!form.related_slugs.includes(o.slug) && form.related_slugs.length >= 6}
                onChange={(e) => set("related_slugs", e.target.checked ? [...form.related_slugs, o.slug] : form.related_slugs.filter((s) => s !== o.slug))}
              />
              {o.title}
            </label>
          ))}
        </div>
      </Section>

      <Section id="seo" title="Search and sharing" description="Optional. Empty fields use the title, description and cover.">
        <TextInput label="Search title" max={70} value={form.seo.title} onChange={(v) => set("seo", { ...form.seo, title: nul(v) })} />
        <TextInput label="Search description" rows={2} max={200} value={form.seo.description} onChange={(v) => set("seo", { ...form.seo, description: nul(v) })} />
        <ImageInput
          label="Share image"
          hint="Shown when the page is shared. 1200 × 630 works best."
          withAlt={false}
          value={form.seo.image ? { src: form.seo.image, alt: "" } : null}
          media={mediaCtx}
          onChange={({ src }) => set("seo", { ...form.seo, image: src })}
        />
        {form.seo.image ? (
          <Button size="sm" variant="ghost" className="self-start" onClick={() => set("seo", { ...form.seo, image: null })}>
            Use the cover instead
          </Button>
        ) : null}
      </Section>

      <Section id="status" title="Visibility" description="Publishing, unpublishing and archiving take effect straight away; saving never changes visibility.">
        <div className="flex flex-wrap gap-3">
          {status !== "published" && status !== "archived" ? (
            <Button variant="accent" disabled={busy || dirty} onClick={() => setConfirm("published")}>
              Publish
            </Button>
          ) : null}
          {status === "published" ? (
            <Button variant="secondary" disabled={busy} onClick={() => setConfirm("draft")}>
              Unpublish
            </Button>
          ) : null}
          {status !== "archived" ? (
            <Button variant="secondary" disabled={busy} onClick={() => setConfirm("archived")}>
              Archive
            </Button>
          ) : (
            <>
              <Button variant="secondary" disabled={busy} onClick={() => setConfirm("restore")}>
                Restore as draft
              </Button>
              <Button variant="danger" disabled={busy} onClick={() => setConfirm("delete")}>
                Delete permanently
              </Button>
            </>
          )}
        </div>
        {dirty && status !== "published" ? <p className="type-meta text-ink-muted">Save your changes before publishing.</p> : null}
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-(--z-header) border-t border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-site flex-wrap items-center gap-3 px-gutter py-3 lg:pl-[calc(var(--spacing-gutter)+17.5rem)]">
          <Button onClick={save} loading={busy} disabled={!dirty}>
            Save changes
          </Button>
          {dirty ? (
            <Button variant="ghost" onClick={() => setForm(JSON.parse(saved) as ProjectForm)}>
              Discard
            </Button>
          ) : null}
          <p role="status" className={`type-body-sm ${notice ? (notice.ok ? "text-success" : "text-danger") : "text-ink-muted"}`}>
            {notice?.text ?? (dirty ? "Unsaved changes." : "Everything is saved.")}
          </p>
        </div>
      </div>

      {picker ? <MediaPicker open onClose={() => setPicker(null)} onPick={picker.onPick} items={media} kind={picker.kind} /> : null}
      {confirm ? (
        <Modal
          open
          onClose={() => setConfirm(null)}
          title={confirmText[confirm].title}
          description={confirmText[confirm].body}
          size="sm"
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button variant={confirmText[confirm].danger ? "danger" : "primary"} loading={busy} onClick={() => act(confirm)}>
                {confirmText[confirm].button}
              </Button>
            </>
          }
        />
      ) : null}
    </div>
  );
}

function StoryFields({ story, onChange, media }: { story: Story; onChange: (s: Story) => void; media: MediaCtx }) {
  const text = (key: "overview" | "purpose" | "contribution" | "direction" | "result", label: string) => (
    <TextInput label={label} rows={3} max={2000} value={story[key]} onChange={(v) => onChange({ ...story, [key]: nul(v) })} />
  );
  return (
    <div className="flex flex-col gap-4">
      {text("overview", "Overview")}
      {text("purpose", "Purpose")}
      {text("contribution", "My contribution")}
      {text("direction", "Direction")}
      <div className="flex flex-col gap-2">
        <span className="type-label">Process</span>
        <ListOf
          items={story.process}
          onChange={(process) => onChange({ ...story, process })}
          max={12}
          itemLabel="step"
          addLabel="Add a step"
          make={() => ({ title: "", text: "" })}
          render={(p, setP) => (
            <>
              <TextInput label="Step" max={100} value={p.title} onChange={(title) => setP({ ...p, title })} />
              <TextInput label="What happened" rows={2} max={1200} value={p.text} onChange={(t) => setP({ ...p, text: t })} />
            </>
          )}
        />
      </div>
      {text("result", "Result")}
      <div className="flex flex-col gap-2">
        <span className="type-label">Gallery</span>
        <ListOf
          items={story.gallery}
          onChange={(gallery) => onChange({ ...story, gallery })}
          max={40}
          itemLabel="picture"
          addLabel="Add a picture"
          make={() => ({ src: "", alt: "" })}
          render={(g, setG) => <ImageInput label="Picture" value={g.src ? g : null} media={media} onChange={({ src, alt }) => setG({ src, alt })} />}
        />
      </div>
    </div>
  );
}

"use client";

import { ArrowDown, ArrowUp, Camera, ChevronDown, Copy, Eye, Plus, Star, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { ListOf, Section, TextInput } from "@/components/admin/form-kit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { ContentShell } from "@/features/content/components/content-shell";
import { MediaPicker, uploadPicture } from "@/features/media/components/media-picker";
import type { MediaItem } from "@/features/media/types";
import { destinationOf, platformInfo } from "../../destination";
import { accents, linkIcons, linkStyles, linkTypes, panels, platforms, type HubLink, type LinkHubContent, type LinkType } from "../../types";
import { HubIcon } from "../hub-icon";

interface State {
  hasDraft: boolean;
  hasLive: boolean;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
}

const typeNames: Record<LinkType, string> = {
  website: "Website",
  social: "Social profile",
  whatsapp: "WhatsApp",
  email: "Email",
  phone: "Telephone",
  product: "Product",
  project: "Portfolio project",
  custom: "Custom https link",
};

const accentSwatch: Record<string, string> = { champagne: "#d8c6a0", electric: "#7fb0ff", violet: "#b9a6ff", silver: "#d9dce3" };
const newId = () => crypto.randomUUID();
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

/** Turns a stored ISO time into the value a datetime-local input shows (local time). */
const toLocal = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : undefined);

/** Strips empty strings so the stored document stays tidy. */
function tidy(hub: LinkHubContent): LinkHubContent {
  const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined)) as T;
  return {
    ...hub,
    profile: clean(hub.profile),
    links: hub.links.map((l) => clean(l)),
    appearance: { ...clean(hub.appearance), art: clean(hub.appearance.art) },
    ...(hub.seo ? { seo: clean(hub.seo) } : {}),
  };
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="type-body-sm flex items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}
    </label>
  );
}

function Choice<T extends string>({ label, value, options, onChange, names }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void; names?: Partial<Record<T, string>> }) {
  return (
    <Field label={label}>
      {(a) => (
        <Select {...a} value={value} onChange={(e) => onChange(e.target.value as T)}>
          {options.map((o) => (
            <option key={o} value={o}>
              {names?.[o] ?? o}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

export function LinkHubEditor({
  initial,
  state,
  media,
  products,
  projects,
  siteUrl,
  brandAvatar,
}: {
  initial: LinkHubContent;
  state: State;
  media: MediaItem[];
  products: { slug: string; name: string }[];
  projects: { slug: string; name: string }[];
  siteUrl: string;
  /** The brand identity's profile photograph, used when no Link Hub picture is chosen. */
  brandAvatar: string | null;
}) {
  const [hub, setHub] = useState<LinkHubContent>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(tidy(initial)));
  const [open, setOpen] = useState<string | null>(null);
  const [picking, setPicking] = useState<null | { apply: (ref: string) => void }>(null);
  const [confirmDelete, setConfirmDelete] = useState<HubLink | null>(null);
  const [adding, setAdding] = useState(false);
  const value = useMemo(() => tidy(hub), [hub]);
  const dirty = JSON.stringify(value) !== saved;
  const site = useMemo(() => new URL(siteUrl), [siteUrl]);
  const mediaUrl = (ref?: string) => (ref ? (media.find((m) => m.ref === ref)?.url ?? (ref.startsWith("/") || ref.startsWith("https://") ? ref : null)) : null);

  const setProfile = (patch: Partial<LinkHubContent["profile"]>) => setHub((h) => ({ ...h, profile: { ...h.profile, ...patch } }));
  const avatarInput = useRef<HTMLInputElement>(null);
  const [avatarProgress, setAvatarProgress] = useState<number | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  // A just-uploaded picture is not in the server's media list yet: show the local copy.
  const [avatarLocal, setAvatarLocal] = useState<string | null>(null);
  const avatarShown = hub.profile.avatar ? (mediaUrl(hub.profile.avatar) ?? avatarLocal) : mediaUrl(brandAvatar ?? undefined);
  const limit = hub.maxLinks ?? 8;
  const setLook = (patch: Partial<LinkHubContent["appearance"]>) => setHub((h) => ({ ...h, appearance: { ...h.appearance, ...patch } }));
  const setLink = (id: string, patch: Partial<HubLink>) => setHub((h) => ({ ...h, links: h.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const setFeatured = (id: string, on: boolean) => setHub((h) => ({ ...h, links: h.links.map((l) => ({ ...l, featured: l.id === id ? on : on ? false : l.featured })) }));
  const move = (i: number, d: -1 | 1) =>
    setHub((h) => {
      const links = [...h.links];
      [links[i], links[i + d]] = [links[i + d]!, links[i]!];
      return { ...h, links };
    });
  const duplicate = (l: HubLink) =>
    setHub((h) => {
      const copy = { ...l, id: newId(), title: `${l.title} (copy)`.slice(0, 80), featured: false, visible: false };
      const i = h.links.findIndex((x) => x.id === l.id);
      return { ...h, links: [...h.links.slice(0, i + 1), copy, ...h.links.slice(i + 1)] };
    });
  const add = (type: LinkType) => {
    const l: HubLink = { id: newId(), type, title: typeNames[type], visible: true, featured: false, style: "solid", ...(type === "social" ? { platform: "instagram" as const } : {}) };
    setHub((h) => ({ ...h, links: [...h.links, l] }));
    setOpen(l.id);
    setAdding(false);
  };

  return (
    <ContentShell
      contentKey="link-hub"
      value={value}
      dirty={dirty}
      onSaved={() => setSaved(JSON.stringify(value))}
      onReset={() => window.location.reload()}
      previewHref="/admin/link-hub-preview"
      {...state}
    >
      <Section id="preview" title="Preview" description="The saved draft at each size. Save the draft to update it; visitors see it only after you publish.">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["Phone", 390, 844],
              ["Tablet", 834, 1112],
              ["Desktop", 1440, 900],
            ] as const
          ).map(([name, w, h]) => (
            <a key={name} href={`/admin/link-hub-preview?w=${w}&h=${h}`} target="_blank" className="type-body-sm inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-ink-secondary hover:text-ink" rel="noopener">
              <Eye className="size-4" aria-hidden /> {name} preview
            </a>
          ))}
        </div>
      </Section>

      <Section id="profile" title="Profile" description="Starts from the brand identity; changes here apply to the Link Hub only.">
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line p-4">
          <button
            type="button"
            onClick={() => avatarInput.current?.click()}
            aria-label="Upload your profile picture"
            className="group relative size-24 shrink-0 overflow-hidden rounded-full border border-line bg-surface"
          >
            {avatarShown ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin preview
              <img src={avatarShown} alt="" className="size-full object-cover" />
            ) : (
              <span className="type-h4 absolute inset-0 grid place-items-center text-ink-muted">{initials(hub.profile.name)}</span>
            )}
            <span className="absolute inset-x-0 bottom-0 grid place-items-center bg-black/55 py-1 text-white">
              <Camera className="size-4" aria-hidden />
            </span>
          </button>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="type-body-sm font-semibold">Profile picture</p>
            <p className="type-body-sm text-ink-secondary">
              {hub.profile.avatar ? "Your Link Hub picture." : brandAvatar ? "Using the brand profile photo." : "No picture yet: the page shows your initials."} WebP, PNG or JPEG, square works best.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" iconLeft={<Camera className="size-4" aria-hidden />} loading={avatarProgress !== null} onClick={() => avatarInput.current?.click()}>
                {avatarProgress !== null ? `Uploading ${Math.round(avatarProgress * 100)}%` : "Upload your photo"}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setPicking({ apply: (ref) => setProfile({ avatar: ref }) })}>
                Choose from library
              </Button>
              {hub.profile.avatar ? (
                <Button size="sm" variant="ghost" onClick={() => setProfile({ avatar: undefined })}>
                  Remove
                </Button>
              ) : null}
            </div>
            {avatarError ? (
              <p role="alert" className="type-body-sm text-danger">
                {avatarError}
              </p>
            ) : null}
            <input
              ref={avatarInput}
              type="file"
              accept="image/webp,image/png,image/jpeg"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setAvatarError(null);
                setAvatarProgress(0);
                const r = await uploadPicture(file, setAvatarProgress);
                setAvatarProgress(null);
                if (!r.ok) return setAvatarError(r.error);
                setAvatarLocal(r.url);
                setProfile({ avatar: r.ref });
              }}
            />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput label="Display name" required max={60} value={hub.profile.name} onChange={(name) => setProfile({ name })} />
          <TextInput label="Professional title" max={80} value={hub.profile.title ?? ""} onChange={(title) => setProfile({ title })} />
          <TextInput label="Location" max={60} value={hub.profile.location ?? ""} onChange={(location) => setProfile({ location })} />
          <TextInput label="Website" hint="Full https:// address, shown in the footer." max={500} value={hub.profile.website ?? ""} onChange={(website) => setProfile({ website: website.trim() })} />
        </div>
        <TextInput label="Biography" rows={3} max={280} value={hub.profile.bio ?? ""} onChange={(bio) => setProfile({ bio })} />
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput label="Contact email" max={200} value={hub.profile.email ?? ""} onChange={(email) => setProfile({ email: email.trim() })} />
          <TextInput label="Contact phone" hint="International format, like +44 20 7946 0000." max={24} value={hub.profile.phone ?? ""} onChange={(phone) => setProfile({ phone })} />
        </div>
        <Toggle label="Show the contact email and phone on the page" checked={hub.profile.showContact} onChange={(showContact) => setProfile({ showContact })} />
      </Section>

      <Section id="socials" title="Social shortcuts" description="Small icons under the profile. Each address must be on the chosen platform.">
        <ListOf
          items={hub.socials}
          onChange={(socials) => setHub((h) => ({ ...h, socials }))}
          max={12}
          itemLabel="shortcut"
          addLabel="Add a social shortcut"
          make={() => ({ platform: "instagram" as const, url: "" })}
          render={(s, set) => {
            const ok = !s.url || destinationOf({ type: "social", platform: s.platform, url: s.url }, site);
            return (
              <div className="grid gap-3 md:grid-cols-[12rem_1fr]">
                <Choice label="Platform" value={s.platform} options={platforms} names={Object.fromEntries(platforms.map((p) => [p, platformInfo[p].label]))} onChange={(platform) => set({ ...s, platform })} />
                <div className="flex flex-col gap-1">
                  <TextInput label="Profile address" max={500} value={s.url} onChange={(url) => set({ ...s, url: url.trim() })} />
                  {!ok ? <p className="type-meta text-danger">Use a full https:// address on {platformInfo[s.platform].label}.</p> : null}
                </div>
              </div>
            );
          }}
        />
      </Section>

      <Section id="links" title="Links" description="Each link you add becomes a button on the page. Order here is the order on the page.">
        <div className="flex flex-col gap-3 rounded-xl border border-line p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md border border-line text-ink-secondary">
              <HubIcon type="website" icon="grid" className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="type-body font-semibold">Selected work</p>
              <p className="type-meta text-ink-muted">The one automatic item, from your website’s Work page. It does not count towards the limit.</p>
            </div>
          </div>
          <Toggle
            label="Show Selected work"
            checked={hub.selectedWork?.visible !== false}
            onChange={(visible) => setHub((h) => ({ ...h, selectedWork: { ...h.selectedWork, visible } }))}
          />
          <TextInput
            label="Short description"
            max={90}
            value={hub.selectedWork?.description ?? ""}
            hint="Empty uses: Explore selected websites, applications, products and films."
            onChange={(description) => setHub((h) => ({ ...h, selectedWork: { visible: h.selectedWork?.visible !== false, description } }))}
          />
        </div>
        <div className="flex flex-col gap-2 rounded-xl border border-line p-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Link limit" hint="8 keeps the page on one phone screen with no scrolling.">
              {(f) => (
                <Input
                  {...f}
                  type="number"
                  inputMode="numeric"
                  min={Math.max(1, hub.links.length)}
                  max={60}
                  className="w-28"
                  value={limit}
                  onChange={(e) => {
                    const n = Math.round(Number(e.target.value));
                    if (Number.isFinite(n) && n >= Math.max(1, hub.links.length) && n <= 60) setHub((h) => ({ ...h, maxLinks: n }));
                  }}
                />
              )}
            </Field>
            <p className="type-body-sm pb-2 text-ink-secondary">
              {hub.links.length} of {limit} used
            </p>
          </div>
          {limit > 8 ? (
            <p role="note" className="type-body-sm rounded-md bg-warning/15 p-2.5">
              Above 8, the public page becomes scrollable so every link stays reachable.
            </p>
          ) : null}
        </div>
        <ol className="flex flex-col gap-2" data-hub-links>
          {hub.links.map((l, i) => {
            const d = destinationOf(l, site);
            const expanded = open === l.id;
            const section = hub.sections.find((s) => s.id === l.sectionId);
            return (
              <li key={l.id} className="rounded-lg border border-line">
                <div className="flex items-center gap-3 p-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-md border border-line text-ink-secondary">
                    <HubIcon type={l.type} platform={l.platform} icon={l.icon} href={d?.href} className="size-4" />
                  </span>
                  <button type="button" className="flex min-w-0 flex-1 flex-col text-left" onClick={() => setOpen(expanded ? null : l.id)} aria-expanded={expanded}>
                    <span className="type-body flex flex-wrap items-center gap-2 font-semibold">
                      {l.title || "Untitled"}
                      {l.featured ? <Badge tone="warning">Featured</Badge> : null}
                      {!l.visible ? <Badge tone="neutral">Hidden</Badge> : null}
                      {l.startsAt || l.endsAt ? <Badge tone="violet">Scheduled</Badge> : null}
                      {section ? <Badge tone="neutral">{section.title}</Badge> : null}
                    </span>
                    <span className={`type-meta truncate ${d ? "text-ink-muted" : "text-danger"}`}>
                      {typeNames[l.type]} · {d ? d.href.replace(/^mailto:|^tel:/, "") : "Destination incomplete or not allowed"}
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button type="button" aria-label={`Feature ${l.title}`} aria-pressed={l.featured} onClick={() => setFeatured(l.id, !l.featured)} className={`rounded p-1.5 ${l.featured ? "text-champagne" : "text-ink-muted hover:text-ink"}`}>
                      <Star className="size-4" aria-hidden fill={l.featured ? "currentColor" : "none"} />
                    </button>
                    <button type="button" aria-label={`Move ${l.title} up`} disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1.5 text-ink-muted hover:text-ink disabled:opacity-30">
                      <ArrowUp className="size-4" aria-hidden />
                    </button>
                    <button type="button" aria-label={`Move ${l.title} down`} disabled={i === hub.links.length - 1} onClick={() => move(i, 1)} className="rounded p-1.5 text-ink-muted hover:text-ink disabled:opacity-30">
                      <ArrowDown className="size-4" aria-hidden />
                    </button>
                    <button type="button" aria-label={`Duplicate ${l.title}`} onClick={() => duplicate(l)} className="rounded p-1.5 text-ink-muted hover:text-ink">
                      <Copy className="size-4" aria-hidden />
                    </button>
                    <button type="button" aria-label={`Delete ${l.title}`} onClick={() => setConfirmDelete(l)} className="rounded p-1.5 text-ink-muted hover:text-danger">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                    <ChevronDown className={`size-4 text-ink-muted transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden />
                  </div>
                </div>
                {expanded ? (
                  <div className="flex flex-col gap-4 border-t border-line p-4" data-link-editor>
                    <div className="grid gap-3 md:grid-cols-4">
                      <Choice label="Icon" value={l.icon ?? "auto"} options={linkIcons} names={{ auto: "From the link type", sparkles: "Sparkles", grid: "Grid", briefcase: "Briefcase", bag: "Bag", globe: "Globe", calendar: "Calendar", play: "Play", book: "Book", pen: "Pen", code: "Code", star: "Star", link: "Link" }} onChange={(icon) => setLink(l.id, { icon: icon === "auto" ? undefined : icon })} />
                      <Choice label="Type" value={l.type} options={linkTypes} names={typeNames} onChange={(type) => setLink(l.id, { type, ...(type === "social" && !l.platform ? { platform: "instagram" as const } : {}) })} />
                      <Choice label="Section" value={l.sectionId ?? ""} options={["", ...hub.sections.map((s) => s.id)]} names={{ "": "No section", ...Object.fromEntries(hub.sections.map((s) => [s.id, s.title])) }} onChange={(sectionId) => setLink(l.id, { sectionId: sectionId || undefined })} />
                      <Choice label="Look" value={l.style} options={linkStyles} names={{ solid: "Solid", outline: "Outline", accent: "Accent" }} onChange={(style) => setLink(l.id, { style })} />
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <TextInput label="Title" required max={80} value={l.title} onChange={(title) => setLink(l.id, { title })} />
                      <TextInput label="Description" max={160} value={l.description ?? ""} onChange={(description) => setLink(l.id, { description })} />
                    </div>
                    {l.type === "website" || l.type === "custom" ? (
                      <TextInput label="Address" hint="Full https:// address. Visitors go straight there." max={500} value={l.url ?? ""} onChange={(url) => setLink(l.id, { url: url.trim() })} />
                    ) : null}
                    {l.type === "social" ? (
                      <div className="grid gap-3 md:grid-cols-[12rem_1fr]">
                        <Choice label="Platform" value={l.platform ?? "instagram"} options={platforms} names={Object.fromEntries(platforms.map((p) => [p, platformInfo[p].label]))} onChange={(platform) => setLink(l.id, { platform })} />
                        <TextInput label="Profile address" hint={l.platform && platformInfo[l.platform].hosts.length ? `On ${platformInfo[l.platform].hosts.join(" or ")}` : "Any https:// address"} max={500} value={l.url ?? ""} onChange={(url) => setLink(l.id, { url: url.trim() })} />
                      </div>
                    ) : null}
                    {l.type === "whatsapp" || l.type === "phone" ? (
                      <TextInput label="Phone number" hint="Full international number with the country code, like +234 801 234 5678." max={24} value={l.phone ?? ""} onChange={(phone) => setLink(l.id, { phone })} />
                    ) : null}
                    {l.type === "whatsapp" ? <TextInput label="Message typed in for the visitor (optional)" rows={2} max={500} value={l.message ?? ""} onChange={(message) => setLink(l.id, { message })} /> : null}
                    {l.type === "email" ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        <TextInput label="Email address" max={200} value={l.email ?? ""} onChange={(email) => setLink(l.id, { email: email.trim() })} />
                        <TextInput label="Subject (optional)" max={120} value={l.subject ?? ""} onChange={(subject) => setLink(l.id, { subject })} />
                      </div>
                    ) : null}
                    {l.type === "product" || l.type === "project" ? (
                      <Choice
                        label={l.type === "product" ? "Product" : "Project"}
                        value={l.slug ?? ""}
                        options={["", ...(l.type === "product" ? products : projects).map((p) => p.slug)]}
                        names={{ "": "Choose…", ...Object.fromEntries((l.type === "product" ? products : projects).map((p) => [p.slug, p.name])) }}
                        onChange={(slug) => setLink(l.id, { slug: slug || undefined })}
                      />
                    ) : null}
                    <p className="type-meta text-ink-muted" data-destination>
                      Opens: <span className={d ? "text-ink" : "text-danger"}>{d ? d.href : "not yet valid"}</span>
                    </p>
                    <div className="grid gap-3 md:grid-cols-2">
                      <TextInput label="Badge (optional)" max={24} value={l.badge ?? ""} onChange={(badge) => setLink(l.id, { badge })} />
                      <TextInput label="Button text (featured link)" max={30} value={l.buttonLabel ?? ""} onChange={(buttonLabel) => setLink(l.id, { buttonLabel })} />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="relative size-12 overflow-hidden rounded-md border border-line bg-surface">
                        {mediaUrl(l.thumbnail) ? (
                          // eslint-disable-next-line @next/next/no-img-element -- admin preview
                          <img src={mediaUrl(l.thumbnail)!} alt="" className="size-full object-cover" />
                        ) : null}
                      </span>
                      <Button size="sm" variant="secondary" onClick={() => setPicking({ apply: (thumbnail) => setLink(l.id, { thumbnail }) })}>
                        {l.thumbnail ? "Change picture" : "Add a picture"}
                      </Button>
                      {l.thumbnail ? (
                        <Button size="sm" variant="ghost" onClick={() => setLink(l.id, { thumbnail: undefined })}>
                          Remove picture
                        </Button>
                      ) : null}
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="Show from (optional)">{(a) => <input {...a} type="datetime-local" className="h-10 rounded-md border border-line bg-canvas px-3 text-sm" value={toLocal(l.startsAt)} onChange={(e) => setLink(l.id, { startsAt: fromLocal(e.target.value) })} />}</Field>
                      <Field label="Hide after (optional)">{(a) => <input {...a} type="datetime-local" className="h-10 rounded-md border border-line bg-canvas px-3 text-sm" value={toLocal(l.endsAt)} onChange={(e) => setLink(l.id, { endsAt: fromLocal(e.target.value) })} />}</Field>
                    </div>
                    <div className="flex flex-wrap gap-5">
                      <Toggle label="Shown" checked={l.visible} onChange={(visible) => setLink(l.id, { visible })} />
                      <Toggle label="Featured (only one)" checked={l.featured} onChange={(on) => setFeatured(l.id, on)} />
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
        {hub.links.length < limit ? (
          <div>
            <Button variant="secondary" iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => setAdding(true)}>
              Add a link
            </Button>
          </div>
        ) : (
          <p className="type-body-sm text-ink-secondary">You have reached the limit of {limit}. Raise the limit above to add more.</p>
        )}
      </Section>

      <Section id="sections" title="Sections" description="Optional headings that group links on the page, such as Work or Socials.">
        <ListOf
          items={hub.sections}
          onChange={(sections) => setHub((h) => ({ ...h, sections, links: h.links.map((l) => (l.sectionId && !sections.some((s) => s.id === l.sectionId) ? { ...l, sectionId: undefined } : l)) }))}
          max={8}
          itemLabel="section"
          addLabel="Add a section"
          make={() => ({ id: newId(), title: "" })}
          render={(s, set) => <TextInput label="Section title" max={40} value={s.title} onChange={(title) => set({ ...s, title })} />}
        />
      </Section>

      <Section id="appearance" title="Appearance" description="The sculpture sits at the top of the page; any picture from the media library can replace it. Buttons sit on the panel colour below the rainbow wave.">
        <div className="grid gap-4 md:grid-cols-3">
          {(["desktop", "tablet", "mobile"] as const).map((layout) => {
            const ref = hub.appearance.art[layout];
            const url = mediaUrl(ref) ?? `/media/link-hub/sculpture-${layout}-${{ desktop: 1280, tablet: 834, mobile: 430 }[layout]}.webp`;
            return (
              <div key={layout} className="flex flex-col gap-2">
                <p className="type-label capitalize">{layout === "mobile" ? "Phone" : layout} background</p>
                <span className={`relative overflow-hidden rounded-md border border-line bg-surface ${layout === "desktop" ? "aspect-video" : layout === "tablet" ? "aspect-[3/4]" : "aspect-[9/19.5] max-h-64"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
                  <img src={url} alt="" className="size-full object-cover" />
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setPicking({ apply: (r) => setLook({ art: { ...hub.appearance.art, [layout]: r } }) })}>
                    Choose
                  </Button>
                  {ref ? (
                    <Button size="sm" variant="ghost" onClick={() => setLook({ art: { ...hub.appearance.art, [layout]: undefined } })}>
                      Use the sculpture
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Choice label="Panel colour (under the art)" value={hub.appearance.panel ?? "champagne"} options={panels} names={{ champagne: "Champagne", sand: "Light sand", carton: "Carton", charcoal: "Charcoal" }} onChange={(panel) => setLook({ panel })} />
          <Choice label="Link look (all links)" value={hub.appearance.linkStyle} options={linkStyles} names={{ solid: "Solid", outline: "Outline", accent: "Accent icons" }} onChange={(linkStyle) => setLook({ linkStyle })} />
          <Field label="Accent colour">
            {() => (
              <div className="flex gap-2 pt-1" role="radiogroup" aria-label="Accent colour">
                {accents.map((a) => (
                  <button
                    key={a}
                    type="button"
                    role="radio"
                    aria-checked={hub.appearance.accent === a}
                    aria-label={a}
                    title={a}
                    onClick={() => setLook({ accent: a })}
                    className="size-8 rounded-full border-2 border-line aria-checked:border-ink"
                    style={{ background: accentSwatch[a] }}
                  />
                ))}
              </div>
            )}
          </Field>
        </div>
        <div className="flex flex-col gap-3 rounded-lg border border-line p-4">
          <Toggle label="Show an announcement above the profile" checked={Boolean(hub.appearance.announcement?.visible)} onChange={(visible) => setLook({ announcement: { text: hub.appearance.announcement?.text ?? "", url: hub.appearance.announcement?.url, visible } })} />
          <div className="grid gap-3 md:grid-cols-2">
            <TextInput label="Announcement" max={140} value={hub.appearance.announcement?.text ?? ""} onChange={(text) => setLook({ announcement: { visible: hub.appearance.announcement?.visible ?? false, url: hub.appearance.announcement?.url, text } })} />
            <TextInput label="Announcement link (optional, https)" max={500} value={hub.appearance.announcement?.url ?? ""} onChange={(url) => setLook({ announcement: { visible: hub.appearance.announcement?.visible ?? false, text: hub.appearance.announcement?.text ?? "", url: url.trim() || undefined } })} />
          </div>
        </div>
        <TextInput label="Footer text" max={120} value={hub.appearance.footer ?? ""} onChange={(footer) => setLook({ footer })} />
      </Section>

      <Section id="seo" title="Search and sharing" description="Empty fields use the name, title and biography.">
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput label="Search title" max={70} value={hub.seo?.title ?? ""} onChange={(title) => setHub((h) => ({ ...h, seo: { ...h.seo, title } }))} />
          <TextInput label="Search description" rows={2} max={200} value={hub.seo?.description ?? ""} onChange={(description) => setHub((h) => ({ ...h, seo: { ...h.seo, description } }))} />
        </div>
      </Section>

      {adding ? (
        <Modal open size="sm" onClose={() => setAdding(false)} title="Add a link" description="Choose what kind of link it is.">
          <div className="grid grid-cols-2 gap-2">
            {linkTypes.map((t) => (
              <button key={t} type="button" onClick={() => add(t)} className="type-body-sm flex items-center gap-2 rounded-lg border border-line p-3 text-left hover:border-line-accent">
                <HubIcon type={t} platform={t === "social" ? "instagram" : undefined} className="size-4" />
                {typeNames[t]}
              </button>
            ))}
          </div>
        </Modal>
      ) : null}
      {confirmDelete ? (
        <Modal
          open
          size="sm"
          onClose={() => setConfirmDelete(null)}
          title={`Delete “${confirmDelete.title}”?`}
          description="It is removed from the draft. The live page keeps it until you publish. To keep it for later, switch it off instead."
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setHub((h) => ({ ...h, links: h.links.filter((l) => l.id !== confirmDelete.id) }));
                  setConfirmDelete(null);
                }}
              >
                Delete link
              </Button>
            </>
          }
        />
      ) : null}
      {picking ? (
        <MediaPicker
          open
          includeBrand
          kind="image"
          items={media}
          onClose={() => setPicking(null)}
          onPick={(m) => {
            picking.apply(m.ref);
            setPicking(null);
          }}
        />
      ) : null}
    </ContentShell>
  );
}

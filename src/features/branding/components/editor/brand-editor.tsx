"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, CheckCircle2, CircleDot, Eye, PencilLine } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { publishBrand, saveBrandDraft } from "../../actions";
import { brandAssetKinds, brandAssetRules } from "../../assets";
import { formValuesToPreviewBrand } from "../../mappers";
import { supportedLocales, type RegionalOptions } from "../../regional";
import {
  brandSettingsFormSchema,
  parseKeywords,
  type BrandSettingsFormOutput,
  type BrandSettingsFormValues,
} from "../../schema";
import { AssetField } from "./asset-field";
import { BrandPreview } from "./brand-preview";

type FormValues = BrandSettingsFormValues;
type FieldName = FieldPath<FormValues>;

export interface BrandEditorProps {
  initialValues: FormValues;
  publishedValues: FormValues | null;
  publishedAt: string | null;
  draftSavedAt: string | null;
  regionalOptions: RegionalOptions;
  storage: { ready: boolean; message: string | null };
  siteHost: string;
}

const sections = [
  { id: "general", label: "General identity" },
  { id: "assets", label: "Brand assets" },
  { id: "contact", label: "Contact" },
  { id: "social", label: "Social links" },
  { id: "seo", label: "SEO identity" },
  { id: "regional", label: "Regional" },
] as const;

const socialFields: { name: FieldName; label: string; placeholder: string }[] = [
  { name: "linkedin_url", label: "LinkedIn", placeholder: "https://www.linkedin.com/in/…" },
  { name: "github_url", label: "GitHub", placeholder: "https://github.com/…" },
  { name: "instagram_url", label: "Instagram", placeholder: "https://www.instagram.com/…" },
  { name: "twitter_url", label: "X / Twitter", placeholder: "https://x.com/…" },
  { name: "facebook_url", label: "Facebook", placeholder: "https://www.facebook.com/…" },
  { name: "youtube_url", label: "YouTube", placeholder: "https://www.youtube.com/@…" },
];

type Notice = { tone: "success" | "error" | "info"; text: string } | null;

export function BrandEditor({
  initialValues,
  publishedValues,
  publishedAt: initialPublishedAt,
  draftSavedAt: initialDraftSavedAt,
  regionalOptions,
  storage,
  siteHost,
}: BrandEditorProps) {
  const form = useForm<FormValues, unknown, BrandSettingsFormOutput>({
    resolver: zodResolver(brandSettingsFormSchema),
    defaultValues: initialValues,
    mode: "onTouched",
  });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    reset,
    formState: { errors, isDirty },
  } = form;

  const values = useWatch({ control }) as FormValues;
  const deferredValues = useDeferredValue(values);
  const previewBrand = useMemo(() => formValuesToPreviewBrand(deferredValues), [deferredValues]);

  const [live, setLive] = useState(publishedValues);
  const [publishedAt, setPublishedAt] = useState(initialPublishedAt);
  const [draftSavedAt, setDraftSavedAt] = useState(initialDraftSavedAt);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [pending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<"draft" | "publish" | null>(null);

  const differsFromLive = useMemo(
    () => !live || JSON.stringify(normalise(values)) !== JSON.stringify(normalise(live)),
    [values, live],
  );

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  function applyServerErrors(fieldErrors?: Record<string, string[] | undefined>) {
    if (!fieldErrors) return;
    for (const [name, messages] of Object.entries(fieldErrors)) {
      if (messages?.[0]) setError(name as FieldName, { type: "server", message: messages[0] });
    }
  }

  function submit(action: "draft" | "publish") {
    setPendingAction(action);
    startTransition(async () => {
      const current = getValues();
      const result = action === "draft" ? await saveBrandDraft(current) : await publishBrand(current);
      setPendingAction(null);
      if (!result.ok) {
        applyServerErrors(result.fieldErrors);
        setNotice({ tone: "error", text: result.error });
        return;
      }
      reset(current);
      const now = new Date().toISOString();
      setDraftSavedAt(now);
      if (action === "publish") {
        setLive(current);
        setPublishedAt(now);
        setConfirmOpen(false);
      }
      setNotice({ tone: "success", text: result.message ?? "Saved." });
    });
  }

  const onInvalid = () =>
    setNotice({ tone: "error", text: "Some fields need attention — they are highlighted below." });

  const counter = (name: FieldName, max: number, recommended?: number) => {
    const length = String(values[name] ?? "").length;
    const over = recommended !== undefined && length > recommended;
    return (
      <span className={cn("type-meta", length > max ? "text-danger" : over ? "text-warning" : "text-ink-muted")}>
        {length}/{recommended ?? max}
      </span>
    );
  };

  const text = (
    name: FieldName,
    label: string,
    options: { max?: number; recommended?: number; hint?: string; placeholder?: string; type?: string; required?: boolean; autoComplete?: string; className?: string } = {},
  ) => (
    <Field
      label={label}
      hint={options.hint}
      required={options.required}
      error={errors[name]?.message}
      aside={options.max ? counter(name, options.max, options.recommended) : undefined}
      className={options.className}
    >
      {(a11y) => (
        <Input
          type={options.type ?? "text"}
          placeholder={options.placeholder}
          autoComplete={options.autoComplete ?? "off"}
          {...a11y}
          {...register(name)}
        />
      )}
    </Field>
  );

  const area = (name: FieldName, label: string, max: number, options: { hint?: string; rows?: number; recommended?: number } = {}) => (
    <Field label={label} hint={options.hint} error={errors[name]?.message} aside={counter(name, max, options.recommended)}>
      {(a11y) => <Textarea rows={options.rows ?? 3} {...a11y} {...register(name)} />}
    </Field>
  );

  const regionalSample = useMemo(() => {
    try {
      const money = new Intl.NumberFormat(values.locale, { style: "currency", currency: values.default_currency }).format(12500);
      const date = new Intl.DateTimeFormat(values.locale, { dateStyle: "long", timeStyle: "short", timeZone: values.timezone }).format(new Date());
      return `${money} · ${date}`;
    } catch {
      return "—";
    }
  }, [values.locale, values.default_currency, values.timezone]);

  const keywordCount = parseKeywords(values.seo_keywords ?? "").length;
  const status = !live ? "default" : differsFromLive ? "changed" : "live";

  return (
    <form
      noValidate
      method="post"
      onSubmit={handleSubmit(() => submit("draft"), onInvalid)}
      className="flex flex-col gap-8 pb-32"
    >
      {/* Header */}
      <header className="flex flex-col gap-5 border-b border-line pb-8 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-3">
          <p className="type-label text-ink-muted">
            <span className="text-champagne">Admin</span> · Brand identity
          </p>
          <h1 className="type-h2">Brand identity</h1>
          <p className="type-body max-w-prose text-ink-secondary">
            One identity drives the whole site — navigation, pages, metadata, documents and emails.
            Edits stay private until you publish.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status === "default" ? (
            <Badge tone="warning" dot>Using built-in defaults</Badge>
          ) : status === "changed" ? (
            <Badge tone="champagne" dot>Changes not published</Badge>
          ) : (
            <Badge tone="success" dot>Live</Badge>
          )}
          {publishedAt ? <span className="type-meta text-ink-muted">Published <When iso={publishedAt} /></span> : null}
        </div>
      </header>

      {storage.message ? (
        <p role="status" className="type-body-sm flex items-start gap-3 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-warning">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {storage.message}
        </p>
      ) : null}

      {/* Mobile / tablet view switch */}
      <div role="tablist" aria-label="Editor view" className="grid grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1 xl:hidden">
        {(["edit", "preview"] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cn(
              "type-body-sm inline-flex items-center justify-center gap-2 rounded-full py-2 font-medium transition-colors",
              view === v ? "bg-surface-overlay text-ink" : "text-ink-secondary",
            )}
          >
            {v === "edit" ? <PencilLine className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            {v === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className="grid gap-10 xl:grid-cols-[11rem_minmax(0,1fr)_25rem]">
        {/* Section index */}
        <nav aria-label="Brand settings sections" className="hidden xl:block">
          <ol className="sticky top-8 flex flex-col gap-1">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="type-body-sm flex items-center gap-3 rounded-md px-3 py-2 text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
                >
                  <span className="type-meta text-ink-muted">{String(i + 1).padStart(2, "0")}</span>
                  {s.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* Form */}
        <div className={cn("flex min-w-0 flex-col gap-6", view === "preview" && "hidden xl:flex")}>
          <Section id="general" index="01" title="General identity" description="The name and words that introduce you everywhere.">
            <div className="grid gap-5 md:grid-cols-2">
              {text("brand_name", "Brand name", { max: 80, required: true, hint: "Shown in navigation, titles and documents." })}
              {text("studio_name", "Studio / legal name", { max: 120, hint: "Used in copyright lines and contracts." })}
              {text("professional_title", "Professional title", { max: 120, placeholder: "Digital technology consultant" })}
              {text("tagline", "Tagline", { max: 160, recommended: 60, placeholder: "Independent Digital Technology Studio" })}
            </div>
            {area("short_description", "Short description", 300, { recommended: 160, hint: "One or two sentences for the homepage, footer and search results." })}
            {area("about_description", "Full description", 5000, { rows: 7, hint: "The longer story for the About page and proposals." })}
          </Section>

          <Section id="assets" index="02" title="Brand assets" description="Uploaded to secure brand storage and served from a CDN.">
            <div className="grid gap-6 md:grid-cols-2">
              {brandAssetKinds.map((kind) => {
                const field = brandAssetRules[kind].field;
                return (
                  <AssetField
                    key={kind}
                    kind={kind}
                    value={values[field] ?? ""}
                    error={errors[field]?.message}
                    enabled={storage.ready}
                    onChange={(url) => setValue(field, url, { shouldDirty: true, shouldValidate: true })}
                  />
                );
              })}
            </div>
          </Section>

          <Section id="contact" index="03" title="Contact" description="How clients reach you. Leave blank to hide.">
            <div className="grid gap-5 md:grid-cols-2">
              {text("primary_email", "Primary email", { type: "email", placeholder: "hello@example.com", autoComplete: "email" })}
              {text("business_email", "Business email", { type: "email", placeholder: "projects@example.com", hint: "Preferred for enquiries when set." })}
              {text("phone_number", "Phone number", { type: "tel", placeholder: "+44 20 7946 0000", autoComplete: "tel" })}
              {text("whatsapp_number", "WhatsApp number", { type: "tel", placeholder: "+44 7700 900000", hint: "International format, used for wa.me links." })}
              {text("location", "Location", { max: 120, placeholder: "London, United Kingdom", hint: "Website location shown in the footer and documents." })}
              {text("website_url", "Website address", { type: "url", placeholder: "https://example.com", hint: "Also used as the canonical site URL." })}
            </div>
          </Section>

          <Section id="social" index="04" title="Social links" description="Full profile addresses. Only filled links are shown.">
            <div className="grid gap-5 md:grid-cols-2">
              {socialFields.map((s) => text(s.name, s.label, { type: "url", placeholder: s.placeholder }))}
            </div>
          </Section>

          <Section id="seo" index="05" title="SEO identity" description="How the site appears in search engines and link previews.">
            {text("seo_title", "SEO title", { max: 120, recommended: 60, hint: "Defaults to “Brand name — Tagline”." })}
            {area("seo_description", "SEO description", 320, { recommended: 160, hint: "Defaults to the short description." })}
            <Field
              label="Keywords"
              hint="Comma-separated, up to 20."
              error={errors.seo_keywords?.message}
              aside={<span className={cn("type-meta", keywordCount > 20 ? "text-danger" : "text-ink-muted")}>{keywordCount}/20</span>}
            >
              {(a11y) => <Input placeholder="digital studio, technology consultant, …" {...a11y} {...register("seo_keywords")} />}
            </Field>
            <div className="flex flex-col gap-1 rounded-md border border-line bg-canvas-raised p-4" aria-label="Search result preview">
              <span className="type-meta text-ink-muted">{siteHost}</span>
              <span className="line-clamp-1 text-[1.0625rem] text-electric-soft">
                {values.seo_title || `${values.brand_name || "Brand"} — ${values.tagline || ""}`}
              </span>
              <span className="type-body-sm line-clamp-2 text-ink-secondary">
                {values.seo_description || values.short_description}
              </span>
            </div>
          </Section>

          <Section id="regional" index="06" title="Regional" description="Currency, language and time zone for prices, dates and documents.">
            <div className="grid gap-5 md:grid-cols-3">
              <Field label="Default currency" error={errors.default_currency?.message}>
                {(a11y) => (
                  <Select {...a11y} {...register("default_currency")}>
                    {regionalOptions.currencies.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Language & region" error={errors.locale?.message}>
                {(a11y) => (
                  <Select {...a11y} {...register("locale")}>
                    {supportedLocales.map((l) => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Time zone" error={errors.timezone?.message}>
                {(a11y) => (
                  <Select {...a11y} {...register("timezone")}>
                    {regionalOptions.timeZones.map((z) => (
                      <option key={z} value={z}>{z.replaceAll("_", " ")}</option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
            <p className="type-body-sm flex flex-wrap items-center gap-2 text-ink-secondary">
              <span className="type-label text-ink-muted">Display sample</span>
              <span className="text-ink" suppressHydrationWarning>{regionalSample}</span>
            </p>
          </Section>
        </div>

        {/* Live preview */}
        <aside aria-label="Live brand preview" className={cn("min-w-0", view === "edit" && "hidden xl:block")}>
          <div className="sticky top-8">
            <BrandPreview brand={previewBrand} siteHost={siteHost} />
          </div>
        </aside>
      </div>

      {/* Action bar */}
      <div className="fixed inset-x-0 bottom-0 z-(--z-header) border-t border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-site flex-wrap items-center gap-3 px-gutter py-3">
          <p role="status" aria-live="polite" className="type-body-sm mr-auto flex min-w-0 items-center gap-2">
            {notice ? (
              <>
                {notice.tone === "success" ? (
                  <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
                ) : (
                  <AlertTriangle className="size-4 shrink-0 text-danger" aria-hidden />
                )}
                <span className={notice.tone === "error" ? "text-danger" : "text-ink-secondary"}>{notice.text}</span>
              </>
            ) : isDirty ? (
              <>
                <CircleDot className="size-4 shrink-0 text-champagne" aria-hidden />
                <span className="text-ink-secondary">Unsaved changes</span>
              </>
            ) : (
              <span className="text-ink-muted">{draftSavedAt ? <>Draft saved <When iso={draftSavedAt} /></> : "No draft saved yet"}</span>
            )}
          </p>
          <Button type="button" variant="ghost" size="sm" disabled={!isDirty || pending} onClick={() => { reset(); setNotice(null); }}>
            Discard
          </Button>
          <Button type="submit" variant="secondary" size="sm" loading={pendingAction === "draft"} disabled={pending}>
            Save draft
          </Button>
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={pending || (!isDirty && !differsFromLive)}
            onClick={handleSubmit(() => setConfirmOpen(true), onInvalid)}
          >
            Publish
          </Button>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => !pending && setConfirmOpen(false)}
        title="Publish brand identity?"
        description="The live site, its metadata and future documents will use this identity immediately."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={pending}>Cancel</Button>
            <Button variant="accent" loading={pendingAction === "publish"} onClick={() => submit("publish")}>
              Publish now
            </Button>
          </>
        }
      >
        <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 type-body-sm">
          <dt className="text-ink-muted">Brand name</dt>
          <dd className="text-ink">{values.brand_name}</dd>
          <dt className="text-ink-muted">Tagline</dt>
          <dd className="text-ink">{values.tagline || "—"}</dd>
          <dt className="text-ink-muted">SEO title</dt>
          <dd className="text-ink">{values.seo_title || `${values.brand_name} — ${values.tagline}`}</dd>
        </dl>
      </Modal>
    </form>
  );
}

function Section({
  id,
  index,
  title,
  description,
  children,
}: {
  id: string;
  index: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-8 rounded-lg border border-line bg-surface p-card shadow-[var(--shadow-inset-top)]"
    >
      <div className="mb-6 flex flex-col gap-1.5">
        <p className="type-meta text-champagne">{index}</p>
        <h2 id={`${id}-title`} className="type-h3">{title}</h2>
        <p className="type-body-sm text-ink-secondary">{description}</p>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

function normalise(v: FormValues): FormValues {
  return Object.fromEntries(
    Object.entries(v).map(([k, val]) => [k, typeof val === "string" ? val.trim() : val]),
  ) as FormValues;
}

/** Local-time timestamp; server and browser may format differently. */
function When({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso))}
    </time>
  );
}

"use client";

import { ExternalLink, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cleanLines, LinesInput, ListOf, NumberInput, Section, TextInput, nul } from "@/components/admin/form-kit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { deleteOffering, saveOffering, setOfferingPublished } from "../../admin-actions";
import { componentCategories, offeringTypes, pricingModels, type OfferingValues } from "../../admin-schema";
import { enquiryFieldLabels } from "../../enquiry";
import { priceText } from "../../pricing";

const modelLabels: Record<(typeof pricingModels)[number], string> = {
  fixed: "Fixed price",
  starting: "From a price (starting at)",
  subscription: "Subscription",
  hourly: "Hourly rate",
  monthly: "Monthly plan",
  "custom-quote": "Custom quote (no figure shown)",
  "enquiry-only": "On enquiry (no figure shown)",
};

const typeLabels: Record<(typeof offeringTypes)[number], string> = {
  website: "Website",
  "web-application": "Web application",
  ecommerce: "E-commerce",
  "motion-graphics": "Motion graphics",
  branding: "Branding",
  upgrade: "Upgrade",
  maintenance: "Maintenance",
  custom: "Custom",
  bundle: "Bundle",
  other: "Other",
};

type Extra = OfferingValues["upgrades"][number];
type Part = OfferingValues["components"][number];

interface Props {
  id: string;
  published: boolean;
  initial: OfferingValues;
  categories: { id: string; name: string }[];
  projects: { slug: string; title: string }[];
  products: { id: string; name: string }[];
  covers: { key: string; alt: string; url: string }[];
  promoted: string[];
}

function ExtraFields({ item, set }: { item: Extra; set: (e: Extra) => void }) {
  return (
    <>
      <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
        <TextInput label="Name" max={80} value={item.name} onChange={(name) => set({ ...item, name })} />
        <NumberInput label="Amount" hint="Empty = priced in the quotation." step={0.01} value={item.amount} onChange={(amount) => set({ ...item, amount })} />
        <TextInput label="Currency" max={3} value={item.currency ?? ""} onChange={(c) => set({ ...item, currency: nul(c.toUpperCase()) })} />
      </div>
      <TextInput label="Description" rows={2} max={400} value={item.description ?? null} onChange={(d) => set({ ...item, description: nul(d) })} />
    </>
  );
}

export function OfferingEditor({ id, published, initial, categories, projects, products, covers, promoted }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<OfferingValues>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"publish" | "hide" | "delete" | null>(null);
  const dirty = JSON.stringify(form) !== saved;
  const set = <K extends keyof OfferingValues>(key: K, value: OfferingValues[K]) => setForm((f) => ({ ...f, [key]: value }));
  const p = form.pricing;
  const setPrice = (patch: Partial<OfferingValues["pricing"]>) => set("pricing", { ...p, ...patch });
  const quote = p.model === "custom-quote" || p.model === "enquiry-only";
  const preview = priceText({ model: p.model, amount: quote ? null : (p.amount ?? null), currency: p.currency ?? null, originalAmount: quote ? null : (p.original_amount ?? null), intervalLabel: p.interval_label ?? null, note: p.note ?? null });
  const isBundle = form.kind === "bundle";

  async function save() {
    setBusy(true);
    setNotice(null);
    const clean: OfferingValues = {
      ...form,
      included: cleanLines(form.included),
      deliverables: cleanLines(form.deliverables),
      exclusions: cleanLines(form.exclusions),
    };
    const result = await saveOffering(id, clean);
    setBusy(false);
    if (!result.ok) return setNotice({ ok: false, text: result.error });
    setForm(clean);
    setSaved(JSON.stringify(clean));
    setNotice({ ok: true, text: result.message ?? "Saved." });
    router.refresh();
  }

  async function act(kind: "publish" | "hide" | "delete") {
    setBusy(true);
    const result = kind === "delete" ? await deleteOffering(id) : await setOfferingPublished(id, kind === "publish");
    setBusy(false);
    setConfirm(null);
    if (!result.ok) return setNotice({ ok: false, text: result.error });
    if (kind === "delete") return router.push("/admin/products");
    setNotice({ ok: true, text: result.message ?? "Done." });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-10 pb-28" data-offering-editor>
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={published ? "success" : "neutral"}>{published ? "Published" : "Hidden"}</Badge>
        {isBundle ? <Badge tone="violet">Bundle</Badge> : null}
        {published ? (
          <Link href={`/products/${initial.slug}`} target="_blank" className="type-body-sm inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink">
            View live page <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        ) : null}
      </div>

      <Section id="basics" title="Basics">
        <div className="grid gap-5 md:grid-cols-2">
          <TextInput label="Name" required max={90} value={form.name} onChange={(v) => set("name", v)} />
          <Field label="Address" hint="/products/… Changing it breaks links people already have." required>
            {(a) => <Input {...a} maxLength={80} value={form.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} />}
          </Field>
        </div>
        <TextInput label="Tagline" max={140} value={form.tagline ?? null} onChange={(v) => set("tagline", nul(v))} />
        <TextInput label="Summary" hint="Shown on the card and at the top of the page." required rows={3} max={320} value={form.summary} onChange={(v) => set("summary", v)} />
        <TextInput label="Description" rows={5} max={4000} value={form.description ?? null} onChange={(v) => set("description", nul(v))} />
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="Type">
            {(a) => (
              <Select {...a} value={form.offering_type} disabled={isBundle} onChange={(e) => set("offering_type", e.target.value as OfferingValues["offering_type"])}>
                {offeringTypes.filter((t) => (isBundle ? t === "bundle" : t !== "bundle")).map((t) => (
                  <option key={t} value={t}>
                    {typeLabels[t]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Category">
            {(a) => (
              <Select {...a} value={form.category_id ?? ""} onChange={(e) => set("category_id", e.target.value || null)}>
                <option value="">None</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <NumberInput label="Order" value={form.sort_order} onChange={(v) => set("sort_order", v ?? 0)} />
        </div>
        <div className="flex flex-wrap gap-6">
          <label className="type-body-sm flex items-center gap-2">
            <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured (shown first)
          </label>
          <label className="type-body-sm flex items-center gap-2">
            <input type="checkbox" checked={form.recommended} onChange={(e) => set("recommended", e.target.checked)} /> Recommended
          </label>
        </div>
      </Section>

      <Section id="price" title="Price" description="One price per offering. Quotes show no figure; a “was” price is only for a real discount. Changes are logged.">
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="How it’s priced">
            {(a) => (
              <Select {...a} value={p.model} onChange={(e) => setPrice({ model: e.target.value as OfferingValues["pricing"]["model"] })}>
                {pricingModels.map((m) => (
                  <option key={m} value={m}>
                    {modelLabels[m]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {!quote ? (
            <>
              <NumberInput label="Amount" step={0.01} value={p.amount ?? null} onChange={(amount) => setPrice({ amount })} />
              <TextInput label="Currency" hint="Three letters, e.g. USD" max={3} value={p.currency ?? ""} onChange={(c) => setPrice({ currency: nul(c.toUpperCase()) })} />
              <NumberInput label="Was (optional)" hint="Only a genuine earlier, higher price." step={0.01} value={p.original_amount ?? null} onChange={(original_amount) => setPrice({ original_amount })} />
              <TextInput label="Per (optional)" hint="e.g. month, project" max={30} value={p.interval_label ?? null} onChange={(v) => setPrice({ interval_label: nul(v) })} />
            </>
          ) : null}
        </div>
        <TextInput label="Price note" hint="Shown under the price, e.g. what affects it." max={200} value={p.note ?? null} onChange={(v) => setPrice({ note: nul(v) })} />
        <label className="type-body-sm flex items-center gap-2">
          <input type="checkbox" checked={p.public} onChange={(e) => setPrice({ public: e.target.checked })} /> Show the price on the site
        </label>
        <p className="type-body-sm rounded-md border border-line bg-surface px-4 py-3" data-price-preview>
          Visitors read: <strong>{preview.main}</strong>
          {preview.suffix ? ` ${preview.suffix}` : ""}
          {preview.was ? <span className="text-ink-muted"> (was {preview.was})</span> : null}
          {!p.public ? <span className="text-ink-muted"> · hidden</span> : null}
        </p>
        <div className="flex flex-col gap-4 rounded-lg border border-dashed border-line p-4">
          <p className="type-label inline-flex items-center gap-2">
            <Lock className="size-4" aria-hidden /> Private, never shown on the site
          </p>
          <div className="grid gap-4 md:grid-cols-[1fr_3fr]">
            <NumberInput label="Internal cost" step={0.01} value={form.private.internal_cost ?? null} onChange={(internal_cost) => set("private", { ...form.private, internal_cost })} />
            <TextInput label="Notes" rows={2} max={2000} value={form.private.notes ?? null} onChange={(notes) => set("private", { ...form.private, notes: nul(notes) })} />
          </div>
        </div>
      </Section>

      <Section id="availability" title="Availability">
        <div className="grid gap-5 md:grid-cols-4">
          <Field label="Status">
            {(a) => (
              <Select {...a} value={form.availability} onChange={(e) => set("availability", e.target.value as OfferingValues["availability"])}>
                <option value="enquiry">By enquiry</option>
                <option value="available">Available</option>
                <option value="limited">Limited</option>
                <option value="unavailable">Not available</option>
              </Select>
            )}
          </Field>
          <NumberInput label="Total slots" value={form.slots_total ?? null} onChange={(v) => set("slots_total", v)} />
          <NumberInput label="Slots left" value={form.slots_remaining ?? null} onChange={(v) => set("slots_remaining", v)} />
          <Field label="Offer ends" hint="Empty = no end date.">
            {(a) => (
              <Input
                {...a}
                type="date"
                value={form.available_until ? form.available_until.slice(0, 10) : ""}
                onChange={(e) => set("available_until", e.target.value ? `${e.target.value}T23:59:59Z` : null)}
              />
            )}
          </Field>
        </div>
      </Section>

      <Section id="content" title="What’s included">
        <LinesInput label="Included" value={form.included} onChange={(v) => set("included", v)} />
        <LinesInput label="Deliverables" value={form.deliverables} onChange={(v) => set("deliverables", v)} />
        <LinesInput label="Not included" value={form.exclusions} onChange={(v) => set("exclusions", v)} />
        <div className="grid gap-5 md:grid-cols-2">
          <TextInput label="Timeline" max={200} value={form.timeline ?? null} onChange={(v) => set("timeline", nul(v))} />
          <TextInput label="Payment terms" rows={2} max={600} value={form.payment_terms ?? null} onChange={(v) => set("payment_terms", nul(v))} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="type-label">Process</span>
          <ListOf
            items={form.process}
            onChange={(v) => set("process", v)}
            max={12}
            itemLabel="step"
            addLabel="Add a step"
            make={() => ({ title: "", text: "" })}
            render={(s, setS) => (
              <>
                <TextInput label="Step" max={100} value={s.title} onChange={(title) => setS({ ...s, title })} />
                <TextInput label="What happens" rows={2} max={800} value={s.text} onChange={(text) => setS({ ...s, text })} />
              </>
            )}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="type-label">Questions and answers</span>
          <ListOf
            items={form.faqs}
            onChange={(v) => set("faqs", v)}
            max={20}
            itemLabel="question"
            addLabel="Add a question"
            make={() => ({ question: "", answer: "" })}
            render={(q, setQ) => (
              <>
                <TextInput label="Question" max={200} value={q.question} onChange={(question) => setQ({ ...q, question })} />
                <TextInput label="Answer" rows={3} max={1500} value={q.answer} onChange={(answer) => setQ({ ...q, answer })} />
              </>
            )}
          />
        </div>
      </Section>

      {isBundle ? (
        <Section id="parts" title="Bundle parts" description="What the bundle combines. Included parts are covered by the bundle price; only optional parts can cost extra.">
          <ListOf
            items={form.components}
            onChange={(v) => {
              const removed = form.components.find((c) => c.id && promoted.includes(c.id) && !v.some((x) => x.id === c.id));
              if (removed) return setNotice({ ok: false, text: `“${removed.name}” runs a scheduled promotion and stays in the bundle.` });
              set("components", v);
            }}
            max={20}
            itemLabel="part"
            addLabel="Add a part"
            make={(): Part => ({ category: "other", name: "", description: null, quantity: 1, specification: [], inclusion: "included", additional_amount: null, currency: null, depends_on: null, linked_product_id: null })}
            render={(c, setC) => (
              <>
                <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
                  <TextInput label="Name" max={90} value={c.name} onChange={(name) => setC({ ...c, name })} />
                  <Field label="Kind">
                    {(a) => (
                      <Select {...a} value={c.category} onChange={(e) => setC({ ...c, category: e.target.value as Part["category"] })}>
                        {componentCategories.map((k) => (
                          <option key={k} value={k}>
                            {k.replace(/-/g, " ")}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <NumberInput label="Quantity" value={c.quantity} onChange={(q) => setC({ ...c, quantity: q ?? 1 })} />
                </div>
                {c.id && promoted.includes(c.id) ? <p className="type-meta text-champagne">Runs a scheduled promotion: it can be edited but not removed.</p> : null}
                <TextInput label="Description" rows={2} max={600} value={c.description ?? null} onChange={(d) => setC({ ...c, description: nul(d) })} />
                <div className="grid gap-4 md:grid-cols-4">
                  <Field label="In the bundle">
                    {(a) => (
                      <Select {...a} value={c.inclusion} onChange={(e) => setC({ ...c, inclusion: e.target.value as Part["inclusion"], ...(e.target.value === "included" ? { additional_amount: null, currency: null } : {}) })}>
                        <option value="included">Included</option>
                        <option value="optional">Optional extra</option>
                      </Select>
                    )}
                  </Field>
                  {c.inclusion === "optional" ? (
                    <>
                      <NumberInput label="Extra cost" hint="Empty = quoted." step={0.01} value={c.additional_amount ?? null} onChange={(v) => setC({ ...c, additional_amount: v })} />
                      <TextInput label="Currency" max={3} value={c.currency ?? ""} onChange={(v) => setC({ ...c, currency: nul(v.toUpperCase()) })} />
                    </>
                  ) : null}
                  <Field label="Starts after">
                    {(a) => (
                      <Select {...a} value={c.depends_on ?? ""} onChange={(e) => setC({ ...c, depends_on: e.target.value || null })}>
                        <option value="">Nothing</option>
                        {form.components.filter((o) => o.id && o.id !== c.id).map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label="Produced through">
                    {(a) => (
                      <Select {...a} value={c.linked_product_id ?? ""} onChange={(e) => setC({ ...c, linked_product_id: e.target.value || null })}>
                        <option value="">No linked offering</option>
                        {products.filter((o) => o.id !== id).map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="type-label">Specification</span>
                  <ListOf
                    items={c.specification}
                    onChange={(specification) => setC({ ...c, specification })}
                    max={12}
                    itemLabel="line"
                    addLabel="Add a line"
                    make={() => ({ label: "", value: "" })}
                    render={(s, setS) => (
                      <div className="grid gap-3 md:grid-cols-2">
                        <TextInput label="Label" max={60} value={s.label} onChange={(label) => setS({ ...s, label })} />
                        <TextInput label="Value" max={120} value={s.value} onChange={(value) => setS({ ...s, value })} />
                      </div>
                    )}
                  />
                </div>
              </>
            )}
          />
        </Section>
      ) : null}

      <Section id="extras" title="Versions and optional extras" description="Versions are alternative forms of the offering; extras are added to it. Without an amount they are priced in the quotation.">
        <span className="type-label">Versions</span>
        <ListOf items={form.variants} onChange={(v) => set("variants", v)} max={12} itemLabel="version" addLabel="Add a version" make={(): Extra => ({ name: "", description: null, amount: null, currency: null })} render={(e, setE) => <ExtraFields item={e} set={setE} />} />
        <span className="type-label">Optional extras</span>
        <ListOf items={form.upgrades} onChange={(v) => set("upgrades", v)} max={20} itemLabel="extra" addLabel="Add an extra" make={(): Extra => ({ name: "", description: null, amount: null, currency: null })} render={(e, setE) => <ExtraFields item={e} set={setE} />} />
      </Section>

      <Section id="enquiry" title="Enquiry questions" description="What the Start a project form asks someone who chooses this offering.">
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(enquiryFieldLabels).map(([key, label]) => (
            <label key={key} className="type-body-sm flex items-center gap-2">
              <input type="checkbox" checked={form.enquiry_fields.includes(key)} onChange={(e) => set("enquiry_fields", e.target.checked ? [...form.enquiry_fields, key] : form.enquiry_fields.filter((f) => f !== key))} />
              {label}
            </label>
          ))}
        </div>
      </Section>

      <Section id="look" title="Picture and examples">
        <fieldset className="flex flex-col gap-2">
          <legend className="type-label pb-2">Cover picture</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <label className="type-body-sm flex items-center gap-2 rounded-md border border-line p-2">
              <input type="radio" name="cover" checked={!form.cover_key} onChange={() => set("cover_key", null)} /> None
            </label>
            {covers.map((c) => (
              <label key={c.key} className="flex flex-col gap-1 rounded-md border border-line p-2 has-checked:border-line-accent">
                {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                <img src={c.url} alt={c.alt} className="aspect-video w-full rounded-sm object-cover" />
                <span className="type-meta flex items-center gap-2">
                  <input type="radio" name="cover" checked={form.cover_key === c.key} onChange={() => set("cover_key", c.key)} /> {c.key}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="type-label pb-2">Example projects (up to six)</legend>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((o) => (
              <label key={o.slug} className="type-body-sm flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.example_slugs.includes(o.slug)}
                  disabled={!form.example_slugs.includes(o.slug) && form.example_slugs.length >= 6}
                  onChange={(e) => set("example_slugs", e.target.checked ? [...form.example_slugs, o.slug] : form.example_slugs.filter((s) => s !== o.slug))}
                />
                {o.title}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section id="visibility" title="Visibility" description="Publishing and hiding take effect straight away. Hidden offerings keep their inquiries.">
        <div className="flex flex-wrap gap-3">
          {published ? (
            <Button variant="secondary" disabled={busy} onClick={() => setConfirm("hide")}>
              Hide from the site
            </Button>
          ) : (
            <>
              <Button variant="accent" disabled={busy || dirty} onClick={() => setConfirm("publish")}>
                Publish
              </Button>
              <Button variant="danger" disabled={busy} onClick={() => setConfirm("delete")}>
                Delete permanently
              </Button>
            </>
          )}
        </div>
        {dirty && !published ? <p className="type-meta text-ink-muted">Save your changes before publishing.</p> : null}
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-(--z-header) border-t border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-site flex-wrap items-center gap-3 px-gutter py-3 lg:pl-[calc(var(--spacing-gutter)+17.5rem)]">
          <Button onClick={save} loading={busy} disabled={!dirty}>
            Save changes
          </Button>
          {dirty ? (
            <Button variant="ghost" onClick={() => setForm(JSON.parse(saved) as OfferingValues)}>
              Discard
            </Button>
          ) : null}
          <p role="status" className={`type-body-sm ${notice ? (notice.ok ? "text-success" : "text-danger") : "text-ink-muted"}`}>
            {notice?.text ?? (dirty ? "Unsaved changes." : "Everything is saved.")}
          </p>
        </div>
      </div>

      {confirm ? (
        <Modal
          open
          size="sm"
          onClose={() => setConfirm(null)}
          title={confirm === "publish" ? "Publish this offering?" : confirm === "hide" ? "Hide this offering?" : "Delete this offering for good?"}
          description={
            confirm === "publish"
              ? "It appears on the Products page straight away, with its saved price."
              : confirm === "hide"
                ? "It leaves the Products page and its address stops working for visitors. Inquiries already made keep it."
                : "This can’t be undone. It’s refused if anyone has enquired about it; hiding is usually better."
          }
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
              <Button variant={confirm === "delete" ? "danger" : "primary"} loading={busy} onClick={() => act(confirm)}>
                {confirm === "publish" ? "Publish" : confirm === "hide" ? "Hide" : "Delete permanently"}
              </Button>
            </>
          }
        />
      ) : null}
    </div>
  );
}

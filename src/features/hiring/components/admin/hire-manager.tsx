"use client";

import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useState, type FormEvent, type ReactNode, type SubmitEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { CommercialSettingsRow, HireEngagementTypeRow, HirePackageRow } from "@/types/database";
import { createHirePackage, moveHirePackage, updateCommercialSettings, updateEngagementType, updateHirePackage } from "../../actions";
import { billingLabels, budgetText, engagementTypeOrder, workTypeOrder, workTypes } from "../../budget";
import { rowToPackageClient } from "../../mapping";
import { PackageEntry } from "../package-entry";

export interface Choice {
  slug: string;
  label: string;
}

interface Props {
  types: HireEngagementTypeRow[];
  packages: HirePackageRow[];
  settings: CommercialSettingsRow | null;
  categories: Choice[];
  projects: Choice[];
  services: Choice[];
}

/** Hire Me administration: arrangements, packages (with a live preview) and deposit defaults. */
export function HireManager({ types, packages, settings, categories, projects, services }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function done(message: string) {
    setOpen(null);
    setError(null);
    setNotice(message);
  }

  async function move(id: string, direction: "up" | "down") {
    setNotice(null);
    const result = await moveHirePackage(id, direction);
    if (result.ok) setNotice(result.message ?? "Order saved.");
    else setError(result.error);
  }

  const typeById = new Map(types.map((t) => [t.id, t]));

  return (
    <div className="flex flex-col gap-12">
      <p role="status" className="type-body-sm text-success empty:hidden">
        {notice}
      </p>
      {error ? (
        <p role="alert" className="type-body-sm text-danger">
          {error}
        </p>
      ) : null}

      <section aria-labelledby="types-title" className="flex flex-col gap-4">
        <h2 id="types-title" className="type-h3">
          Arrangements
        </h2>
        <p className="type-body-sm max-w-prose text-ink-secondary">Switch an arrangement off and its packages disappear from the public pages until it is on again.</p>
        <ul className="flex flex-col">
          {engagementTypeOrder.flatMap((id) => (typeById.has(id) ? [typeById.get(id)!] : [])).map((t) => (
            <li key={t.id} className="border-t border-line py-4 last:border-b">
              <TypeForm type={t} onDone={done} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="packages-title" className="flex flex-col gap-4">
        <h2 id="packages-title" className="type-h3">
          Packages
        </h2>
        {open === "new" ? (
          <NewPackage onDone={done} onCancel={() => setOpen(null)} />
        ) : (
          <Button className="self-start" iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => (setNotice(null), setOpen("new"))}>
            Add a package
          </Button>
        )}
        <ul className="flex flex-col">
          {packages.map((pkg, i) => (
            <li key={pkg.id} className="border-t border-line py-6 last:border-b">
              {open === pkg.id ? (
                <PackageForm pkg={pkg} types={types} categories={categories} projects={projects} services={services} onDone={done} onCancel={() => setOpen(null)} />
              ) : (
                <div className="flex flex-col items-start gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="type-h3">{pkg.title}</h3>
                    <Badge tone={pkg.published ? "success" : "neutral"}>{pkg.published ? "Published" : "Hidden"}</Badge>
                    {pkg.featured ? <Badge tone="champagne">Featured</Badge> : null}
                    {typeById.get(pkg.engagement_type)?.enabled === false ? <Badge tone="neutral">Arrangement off</Badge> : null}
                  </div>
                  <p className="type-body-sm text-ink-secondary">{pkg.summary}</p>
                  <p className="type-body-sm text-ink-muted">
                    {workTypes[pkg.work_type].label} · {typeById.get(pkg.engagement_type)?.label} · {budgetText(rowToPackageClient(pkg, typeById.get(pkg.engagement_type)!).budget).main} · order {pkg.sort_order}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => (setNotice(null), setOpen(pkg.id))}>
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => move(pkg.id, "up")} aria-label={`Move ${pkg.title} up`}>
                      <ArrowUp className="size-4" aria-hidden />
                    </Button>
                    <Button size="sm" variant="ghost" disabled={i === packages.length - 1} onClick={() => move(pkg.id, "down")} aria-label={`Move ${pkg.title} down`}>
                      <ArrowDown className="size-4" aria-hidden />
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <SettingsForm settings={settings} onDone={done} />
    </div>
  );
}

function TypeForm({ type, onDone }: { type: HireEngagementTypeRow; onDone: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const result = await updateEngagementType({
      id: type.id,
      label: String(form.get("label") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      enabled: form.has("enabled"),
    });
    setBusy(false);
    if (result.ok) onDone(result.message ?? "Saved.");
    else setError(result.fieldErrors?.label?.[0] ?? result.error);
  }
  return (
    <form onSubmit={submit} className="grid gap-4 md:grid-cols-[14rem_1fr_auto_auto] md:items-end" aria-label={`Arrangement: ${type.label}`}>
      <Field label="Name" error={error ?? undefined}>
        {(a11y) => <Input {...a11y} name="label" maxLength={60} defaultValue={type.label} disabled={busy} />}
      </Field>
      <Field label="Description">
        {(a11y) => <Input {...a11y} name="description" maxLength={300} defaultValue={type.description} disabled={busy} />}
      </Field>
      <Check name="enabled" label="Offered" defaultChecked={type.enabled} disabled={busy} />
      <Button type="submit" size="sm" variant="secondary" loading={busy}>
        Save
      </Button>
    </form>
  );
}

function NewPackage({ onDone, onCancel }: { onDone: (m: string) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const slug = String(new FormData(event.currentTarget).get("slug") ?? "").trim();
    const result = await createHirePackage({ slug });
    setBusy(false);
    if (result.ok) onDone(result.message ?? "Added.");
    else setError(result.fieldErrors?.slug?.[0] ?? result.error);
  }
  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-4 rounded-lg border border-line bg-surface p-card">
      <Field label="Short name" required hint="Lowercase letters, numbers and dashes, e.g. saas-upgrade. Used in links; it can’t be changed later." error={error ?? undefined}>
        {(a11y) => <Input {...a11y} name="slug" maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" disabled={busy} />}
      </Field>
      <div className="flex gap-3">
        <Button type="submit" loading={busy}>
          Add as hidden
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const optionalNumber = (s: string) => (s.trim() === "" ? null : Number(s));

/** The form's current values in the shape the server action validates. */
function readForm(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const mode = text("price_mode");
  return {
    title: text("title"),
    summary: text("summary"),
    work_type: text("work_type"),
    engagement_type: text("engagement_type"),
    category_slugs: data.getAll("category_slugs").map(String),
    price_mode: mode,
    price_min: mode === "quote" ? null : optionalNumber(text("price_min")),
    price_max: mode === "range" ? optionalNumber(text("price_max")) : null,
    currency: text("currency").toUpperCase() || null,
    billing: text("billing"),
    duration_unit: text("duration_unit"),
    duration_min: optionalNumber(text("duration_min")),
    duration_max: optionalNumber(text("duration_max")),
    included_hours: optionalNumber(text("included_hours")),
    hours_per: text("hours_per") || null,
    responsibilities: lines(text("responsibilities")),
    availability: text("availability"),
    terms: text("terms") || null,
    project_slugs: data.getAll("project_slugs").map(String),
    service_slugs: data.getAll("service_slugs").map(String),
    featured: data.has("featured"),
    published: data.has("published"),
    sort_order: Number(text("sort_order") || 0),
  };
}

function PackageForm({
  pkg,
  types,
  categories,
  projects,
  services,
  onDone,
  onCancel,
}: {
  pkg: HirePackageRow;
  types: HireEngagementTypeRow[];
  categories: Choice[];
  projects: Choice[];
  services: Choice[];
  onDone: (m: string) => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[] | undefined>>({});
  const [preview, setPreview] = useState<HirePackageRow>(pkg);
  const [mode, setMode] = useState(pkg.price_mode);

  // Rebuild the preview from whatever is typed, so the admin sees the public result before saving.
  function change(event: FormEvent<HTMLFormElement>) {
    const v = readForm(event.currentTarget);
    setMode(v.price_mode as HirePackageRow["price_mode"]);
    setPreview({ ...pkg, ...v, price_min: Number.isFinite(v.price_min) ? v.price_min : null, price_max: Number.isFinite(v.price_max) ? v.price_max : null } as HirePackageRow);
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = readForm(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const result = await updateHirePackage(pkg.id, values);
      if (result.ok) return onDone(result.message ?? "Saved.");
      setError(result.error);
      setFields(result.fieldErrors ?? {});
    } catch {
      setError("The changes could not be saved. Check your connection and try again.");
    }
    setBusy(false);
  }

  const type = types.find((t) => t.id === preview.engagement_type) ?? types[0];
  const e = (name: string) => fields[name]?.[0];

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <form onSubmit={submit} onChange={change} className="flex flex-col gap-6" aria-label={`Edit ${pkg.title}`} data-hire-form>
        <Field label="Title" required error={e("title")}>
          {(a11y) => <Input {...a11y} name="title" maxLength={120} defaultValue={pkg.title} disabled={busy} />}
        </Field>
        <Field label="Who it is for" required error={e("summary")}>
          {(a11y) => <Textarea {...a11y} name="summary" rows={2} maxLength={400} defaultValue={pkg.summary} disabled={busy} />}
        </Field>
        <div className="grid gap-6 md:grid-cols-2">
          <Field label="Kind of work" required error={e("work_type")}>
            {(a11y) => (
              <Select {...a11y} name="work_type" defaultValue={pkg.work_type} disabled={busy}>
                {workTypeOrder.map((w) => (
                  <option key={w} value={w}>
                    {workTypes[w].label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Arrangement" required error={e("engagement_type")}>
            {(a11y) => (
              <Select {...a11y} name="engagement_type" defaultValue={pkg.engagement_type} disabled={busy}>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                    {t.enabled ? "" : " (off)"}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <fieldset className="flex flex-col gap-4 rounded-lg border border-line p-card">
          <legend className="type-body-sm px-1 font-medium text-ink">Budget</legend>
          <p className="type-body-sm text-ink-muted">Shown with its currency code and billing period. Nothing is converted. A budget is a guide, not a contract.</p>
          <div className="grid gap-6 md:grid-cols-2">
            <Field label="How to show it" error={e("price_mode")}>
              {(a11y) => (
                <Select {...a11y} name="price_mode" defaultValue={pkg.price_mode} disabled={busy}>
                  <option value="quote">No figure: budget agreed together</option>
                  <option value="fixed">A fixed price</option>
                  <option value="from">From an amount</option>
                  <option value="range">A range</option>
                </Select>
              )}
            </Field>
            <Field label="Currency" hint="Three letters, e.g. USD, GBP, NGN." error={e("currency")}>
              {(a11y) => <Input {...a11y} name="currency" maxLength={3} defaultValue={pkg.currency ?? ""} disabled={busy || mode === "quote"} className="uppercase" />}
            </Field>
            <Field label={mode === "range" ? "From" : "Amount"} error={e("price_min")}>
              {(a11y) => <Input {...a11y} name="price_min" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={pkg.price_min ?? ""} disabled={busy || mode === "quote"} />}
            </Field>
            <Field label="To" hint="Only for a range." error={e("price_max")}>
              {(a11y) => <Input {...a11y} name="price_max" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={pkg.price_max ?? ""} disabled={busy || mode !== "range"} />}
            </Field>
            <Field label="Billed" error={e("billing")}>
              {(a11y) => (
                <Select {...a11y} name="billing" defaultValue={pkg.billing} disabled={busy}>
                  {(Object.keys(billingLabels) as (keyof typeof billingLabels)[]).map((b) => (
                    <option key={b} value={b}>
                      {billingLabels[b]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4 rounded-lg border border-line p-card">
          <legend className="type-body-sm px-1 font-medium text-ink">Period and working time</legend>
          <div className="grid gap-6 md:grid-cols-3">
            <Field label="Measured in" error={e("duration_unit")}>
              {(a11y) => (
                <Select {...a11y} name="duration_unit" defaultValue={pkg.duration_unit} disabled={busy}>
                  <option value="hour">Hours</option>
                  <option value="day">Days</option>
                  <option value="week">Weeks</option>
                  <option value="month">Months</option>
                </Select>
              )}
            </Field>
            <Field label="Shortest" hint="Optional." error={e("duration_min")}>
              {(a11y) => <Input {...a11y} name="duration_min" type="number" min={1} max={1000} defaultValue={pkg.duration_min ?? ""} disabled={busy} />}
            </Field>
            <Field label="Longest" hint="Empty: open-ended." error={e("duration_max")}>
              {(a11y) => <Input {...a11y} name="duration_max" type="number" min={1} max={1000} defaultValue={pkg.duration_max ?? ""} disabled={busy} />}
            </Field>
            <Field label="Hours included" hint="Optional." error={e("included_hours")}>
              {(a11y) => <Input {...a11y} name="included_hours" type="number" min={0.5} max={2000} step="0.5" defaultValue={pkg.included_hours ?? ""} disabled={busy} />}
            </Field>
            <Field label="Hours apply" error={e("hours_per")}>
              {(a11y) => (
                <Select {...a11y} name="hours_per" defaultValue={pkg.hours_per ?? ""} disabled={busy}>
                  <option value="">Not set</option>
                  <option value="day">Each day</option>
                  <option value="week">Each week</option>
                  <option value="month">Each month</option>
                  <option value="engagement">In total</option>
                </Select>
              )}
            </Field>
            <Field label="Availability" error={e("availability")}>
              {(a11y) => (
                <Select {...a11y} name="availability" defaultValue={pkg.availability} disabled={busy}>
                  <option value="open">Taking requests</option>
                  <option value="limited">Limited availability</option>
                  <option value="closed">Not taking requests</option>
                </Select>
              )}
            </Field>
          </div>
        </fieldset>

        <Field label="What I take on" hint="Responsibilities or deliverables, one per line." error={e("responsibilities")}>
          {(a11y) => <Textarea {...a11y} name="responsibilities" rows={5} defaultValue={pkg.responsibilities.join("\n")} disabled={busy} />}
        </Field>
        <Field label="Additional terms" hint="Optional, shown under the package. Up to 1,200 characters." error={e("terms")}>
          {(a11y) => <Textarea {...a11y} name="terms" rows={3} maxLength={1200} defaultValue={pkg.terms ?? ""} disabled={busy} />}
        </Field>

        <Group legend="Suits these project types" hint="Categories from the product catalogue.">
          {categories.map((c) => (
            <Check key={c.slug} name="category_slugs" value={c.slug} label={c.label} defaultChecked={pkg.category_slugs.includes(c.slug)} disabled={busy} />
          ))}
        </Group>
        <Group legend="Work that shows it">
          {projects.map((p) => (
            <Check key={p.slug} name="project_slugs" value={p.slug} label={p.label} defaultChecked={pkg.project_slugs.includes(p.slug)} disabled={busy} />
          ))}
        </Group>
        <Group legend="Related services">
          {services.map((s) => (
            <Check key={s.slug} name="service_slugs" value={s.slug} label={s.label} defaultChecked={pkg.service_slugs.includes(s.slug)} disabled={busy} />
          ))}
        </Group>

        <div className="grid gap-6 md:grid-cols-2">
          <Field label="Display order" hint="Lower numbers come first." error={e("sort_order")}>
            {(a11y) => <Input {...a11y} name="sort_order" type="number" inputMode="numeric" min={0} max={10000} defaultValue={pkg.sort_order} disabled={busy} />}
          </Field>
          <div className="flex flex-col justify-end gap-1">
            <Check name="published" label="Published" defaultChecked={pkg.published} disabled={busy} />
            <Check name="featured" label="Featured" defaultChecked={pkg.featured} disabled={busy} />
          </div>
        </div>

        {error ? (
          <p role="alert" className="type-body-sm text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={busy}>
            Save changes
          </Button>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        </div>
      </form>

      <aside aria-label="Preview" className="flex flex-col gap-3 xl:sticky xl:top-24 xl:self-start">
        <p className="type-label text-ink-muted">Preview · as visitors will see it{preview.published ? "" : " once published"}</p>
        {type ? <PackageEntry pkg={rowToPackageClient(preview, type)} linkable={false} /> : null}
      </aside>
    </div>
  );
}

function SettingsForm({ settings, onDone }: { settings: CommercialSettingsRow | null; onDone: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!settings) return null;
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const result = await updateCommercialSettings({
      default_deposit_percent: Number(form.get("default_deposit_percent") ?? 0),
      deposit_after_preview: form.has("deposit_after_preview"),
    });
    setBusy(false);
    if (result.ok) onDone(result.message ?? "Saved.");
    else setError(result.fieldErrors?.default_deposit_percent?.[0] ?? result.error);
  }
  return (
    <section aria-labelledby="deposit-title" className="flex flex-col gap-4 border-t border-line pt-8">
      <h2 id="deposit-title" className="type-h3">
        Paid project deposits
      </h2>
      <p className="type-body-sm max-w-prose text-ink-secondary">
        Defaults for when payments open in a later stage. Payments are <strong>not connected</strong>: nothing is charged, and no payment or receiving details are stored here. Hire Me
        requests never take a deposit.
      </p>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-6" aria-label="Deposit defaults">
        <Field label="Initial deposit" hint="Percent of the project price." error={error ?? undefined}>
          {(a11y) => <Input {...a11y} name="default_deposit_percent" type="number" min={0} max={100} step={1} defaultValue={settings.default_deposit_percent} disabled={busy} className="w-28" />}
        </Field>
        <Check name="deposit_after_preview" label="Due only after the client approves a preview" defaultChecked={settings.deposit_after_preview} disabled={busy} />
        <Button type="submit" size="sm" variant="secondary" loading={busy}>
          Save
        </Button>
      </form>
    </section>
  );
}

function Group({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="type-body-sm font-medium text-ink">{legend}</legend>
      {hint ? <p className="type-body-sm text-ink-muted">{hint}</p> : null}
      <div className="flex flex-wrap gap-x-6">{children}</div>
    </fieldset>
  );
}

function Check({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="type-body-sm inline-flex min-h-11 w-fit cursor-pointer items-center gap-3 text-ink">
      <input type="checkbox" className="size-4 accent-champagne" {...props} />
      {label}
    </label>
  );
}

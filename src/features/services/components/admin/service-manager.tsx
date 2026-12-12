"use client";

import { Plus } from "lucide-react";
import { useState, type ReactNode, type SubmitEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ServiceRow } from "@/types/database";
import { createService, updateService } from "../../actions";
import { engagementOrder, engagements, pathwayOrder, pathways } from "../../pathways";
import { parsePairs } from "../../schema";

export interface Choice {
  slug: string;
  label: string;
}

interface Props {
  services: ServiceRow[];
  projects: Choice[];
  products: Choice[];
}

/** Edit the service pages: words, order, visibility, and what each one links to. */
export function ServiceManager({ services, projects, products }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function done(message: string) {
    setOpen(null);
    setNotice(message);
  }

  return (
    <div className="flex flex-col gap-8">
      <p role="status" className="type-body-sm text-success empty:hidden">
        {notice}
      </p>

      {open === "new" ? <NewService onDone={done} onCancel={() => setOpen(null)} /> : (
        <Button className="self-start" iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => (setNotice(null), setOpen("new"))}>
          Add a service
        </Button>
      )}

      <ul className="flex flex-col">
        {services.map((service) => (
          <li key={service.id} className="border-t border-line py-6 last:border-b">
            {open === service.id ? (
              <ServiceForm service={service} projects={projects} products={products} onDone={done} onCancel={() => setOpen(null)} />
            ) : (
              <div className="flex flex-col items-start gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="type-h3">{service.title}</h3>
                  <Badge tone={service.published ? "success" : "neutral"}>{service.published ? "Published" : "Hidden"}</Badge>
                  {service.featured ? <Badge tone="champagne">Featured</Badge> : null}
                </div>
                <p className="type-body-sm text-ink-secondary">{service.summary}</p>
                <p className="type-body-sm text-ink-muted">
                  /services/{service.slug} · {service.verb} · order {service.sort_order}
                </p>
                <Button size="sm" variant="secondary" onClick={() => (setNotice(null), setOpen(service.id))}>
                  Edit
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewService({ onDone, onCancel }: { onDone: (m: string) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const slug = String(new FormData(event.currentTarget).get("slug") ?? "").trim();
    const result = await createService({ slug });
    setBusy(false);
    if (result.ok) onDone(result.message ?? "Added.");
    else setError(result.fieldErrors?.slug?.[0] ?? result.error);
  }
  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-4 rounded-lg border border-line bg-surface p-card">
      <Field label="Page address" required hint="Lowercase letters, numbers and dashes, e.g. brand-identity. It can’t be changed later." error={error ?? undefined}>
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

const joinPairs = (value: unknown, a: string, b: string) =>
  Array.isArray(value) ? value.map((x) => `${(x as Record<string, string>)[a] ?? ""} | ${(x as Record<string, string>)[b] ?? ""}`).join("\n") : "";

function ServiceForm({ service, projects, products, onDone, onCancel }: { service: ServiceRow; projects: Choice[]; products: Choice[]; onDone: (m: string) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[] | undefined>>({});

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const list = (name: string) => text(name).split("\n").map((l) => l.trim()).filter(Boolean);
    const values = {
      title: text("title"),
      verb: text("verb"),
      situation: text("situation"),
      summary: text("summary"),
      problems: list("problems"),
      deliverables: list("deliverables"),
      capabilities: list("capabilities"),
      audiences: list("audiences"),
      engagements: form.getAll("engagements").map(String),
      process: parsePairs(text("process"), "title", "text"),
      faqs: parsePairs(text("faqs"), "question", "answer"),
      project_slugs: form.getAll("project_slugs").map(String),
      product_slugs: form.getAll("product_slugs").map(String),
      pathways: form.getAll("pathways").map(String),
      primary_pathway: text("primary_pathway"),
      featured: form.has("featured"),
      published: form.has("published"),
      sort_order: Number(text("sort_order") || 0),
      seo_title: text("seo_title") || null,
      seo_description: text("seo_description") || null,
    };
    setBusy(true);
    setError(null);
    try {
      const result = await updateService(service.id, values);
      if (result.ok) return onDone(result.message ?? "Saved.");
      setError(result.error);
      setFields(result.fieldErrors ?? {});
    } catch {
      setError("The changes could not be saved. Check your connection and try again.");
    }
    setBusy(false);
  }

  const lines = (name: keyof ServiceRow, label: string, hint: string, rows = 4) => (
    <Field label={label} hint={hint} error={fields[name as string]?.[0]}>
      {(a11y) => <Textarea {...a11y} name={name as string} rows={rows} defaultValue={(service[name] as string[]).join("\n")} disabled={busy} />}
    </Field>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" aria-label={`Edit ${service.title}`}>
      <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
        <Field label="Title" required error={fields.title?.[0]}>
          {(a11y) => <Input {...a11y} name="title" maxLength={120} defaultValue={service.title} disabled={busy} />}
        </Field>
        <Field label="Group on the home page" required error={fields.verb?.[0]}>
          {(a11y) => (
            <Select {...a11y} name="verb" defaultValue={service.verb} disabled={busy}>
              {["Build", "Improve", "Promote", "Advise"].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Field label="The visitor’s situation" required hint="One sentence they recognise themselves in." error={fields.situation?.[0]}>
        {(a11y) => <Input {...a11y} name="situation" maxLength={200} defaultValue={service.situation} disabled={busy} />}
      </Field>
      <Field label="Introduction" required error={fields.summary?.[0]}>
        {(a11y) => <Textarea {...a11y} name="summary" rows={2} maxLength={400} defaultValue={service.summary} disabled={busy} />}
      </Field>

      <div className="grid gap-6 md:grid-cols-2">
        {lines("problems", "What it solves", "One problem per line.")}
        {lines("deliverables", "What can be delivered", "One item per line.")}
        {lines("capabilities", "Technical scope", "One per line.")}
        {lines("audiences", "Who it suits", "One per line.")}
      </div>
      <Field label="How it works" hint="One step per line: Title | what happens." error={fields.process?.[0]}>
        {(a11y) => <Textarea {...a11y} name="process" rows={4} defaultValue={joinPairs(service.process, "title", "text")} disabled={busy} />}
      </Field>
      <Field label="Questions" hint="One per line: Question | answer. Only real answers: no promises about prices, dates or results." error={fields.faqs?.[0]}>
        {(a11y) => <Textarea {...a11y} name="faqs" rows={4} defaultValue={joinPairs(service.faqs, "question", "answer")} disabled={busy} />}
      </Field>

      <Group legend="How it can be arranged">
        {engagementOrder.map((id) => (
          <Check key={id} name="engagements" value={id} label={engagements[id].label} defaultChecked={service.engagements.includes(id)} disabled={busy} />
        ))}
      </Group>
      <Group legend="Ways to start" error={fields.pathways?.[0]}>
        {pathwayOrder.map((id) => (
          <Check key={id} name="pathways" value={id} label={pathways[id].label} defaultChecked={service.pathways.includes(id)} disabled={busy} />
        ))}
      </Group>
      <Field label="Main way to start" error={fields.primary_pathway?.[0]}>
        {(a11y) => (
          <Select {...a11y} name="primary_pathway" defaultValue={service.primary_pathway} disabled={busy}>
            {pathwayOrder.map((id) => (
              <option key={id} value={id}>
                {pathways[id].label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Group legend="Work that shows it" hint="The first one is the service’s picture.">
        {projects.map((p) => (
          <Check key={p.slug} name="project_slugs" value={p.slug} label={p.label} defaultChecked={service.project_slugs.includes(p.slug)} disabled={busy} />
        ))}
      </Group>
      <Group legend="Projects you can buy" hint="From the product catalogue. Prices are set there, not here.">
        {products.map((p) => (
          <Check key={p.slug} name="product_slugs" value={p.slug} label={p.label} defaultChecked={service.product_slugs.includes(p.slug)} disabled={busy} />
        ))}
      </Group>

      <div className="grid gap-6 md:grid-cols-2">
        <Field label="Search title" hint="Optional. Up to 70 characters." error={fields.seo_title?.[0]}>
          {(a11y) => <Input {...a11y} name="seo_title" maxLength={70} defaultValue={service.seo_title ?? ""} disabled={busy} />}
        </Field>
        <Field label="Search description" hint="Optional. Up to 200 characters." error={fields.seo_description?.[0]}>
          {(a11y) => <Input {...a11y} name="seo_description" maxLength={200} defaultValue={service.seo_description ?? ""} disabled={busy} />}
        </Field>
        <Field label="Display order" hint="Lower numbers come first." error={fields.sort_order?.[0]}>
          {(a11y) => <Input {...a11y} name="sort_order" type="number" inputMode="numeric" min={0} max={10000} defaultValue={service.sort_order} disabled={busy} />}
        </Field>
        <div className="flex flex-col justify-end gap-1">
          <Check name="published" label="Published" defaultChecked={service.published} disabled={busy} />
          <Check name="featured" label="Featured" defaultChecked={service.featured} disabled={busy} />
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
  );
}

function Group({ legend, hint, error, children }: { legend: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="type-body-sm font-medium text-ink">{legend}</legend>
      {hint ? <p className="type-body-sm text-ink-muted">{hint}</p> : null}
      <div className="flex flex-wrap gap-x-6">{children}</div>
      {error ? (
        <p role="alert" className="type-body-sm text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function Check({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="type-body-sm inline-flex min-h-8 w-fit cursor-pointer items-center gap-3 text-ink">
      <input type="checkbox" className="size-4 accent-champagne" {...props} />
      {label}
    </label>
  );
}

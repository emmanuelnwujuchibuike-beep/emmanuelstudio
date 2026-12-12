"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/* Form pieces shared by the admin editors (portfolio, offerings, site content). */

export const nul = (v: string) => (v.trim() ? v : null);

export function Section({ title, description, children, id }: { title: string; description?: string; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5 border-t border-line pt-8">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="type-h3">
          {title}
        </h2>
        {description ? <p className="type-body-sm max-w-prose text-ink-secondary">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function TextInput({ label, value, onChange, hint, max, required, rows }: { label: string; value: string | null; onChange: (v: string) => void; hint?: string; max: number; required?: boolean; rows?: number }) {
  return (
    <Field label={label} hint={hint} required={required} aside={<span className="type-meta text-ink-muted">{(value ?? "").length}/{max}</span>}>
      {(a) =>
        rows ? (
          <Textarea {...a} rows={rows} maxLength={max} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <Input {...a} maxLength={max} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
        )
      }
    </Field>
  );
}

export function NumberInput({ label, value, onChange, hint, step = 1 }: { label: string; value: number | null; onChange: (v: number | null) => void; hint?: string; step?: number }) {
  return (
    <Field label={label} hint={hint}>
      {(a) => <Input {...a} type="number" step={step} value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />}
    </Field>
  );
}

export function ListOf<T>({ items, onChange, render, make, addLabel, max, itemLabel }: { items: T[]; onChange: (items: T[]) => void; render: (item: T, set: (item: T) => void, index: number) => ReactNode; make: () => T; addLabel: string; max: number; itemLabel: string }) {
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d]!, next[i]!];
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => (
        <div key={i} className="flex gap-3 rounded-lg border border-line p-4">
          <div className="flex min-w-0 flex-1 flex-col gap-4">{render(item, (v) => onChange(items.map((x, j) => (j === i ? v : x))), i)}</div>
          <div className="flex shrink-0 flex-col gap-1">
            <button type="button" aria-label={`Move ${itemLabel} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
              <ArrowUp className="size-4" aria-hidden />
            </button>
            <button type="button" aria-label={`Move ${itemLabel} ${i + 1} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
              <ArrowDown className="size-4" aria-hidden />
            </button>
            <button type="button" aria-label={`Remove ${itemLabel} ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded p-1 text-ink-muted hover:text-danger">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      ))}
      {items.length < max ? (
        <Button size="sm" variant="secondary" className="self-start" iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => onChange([...items, make()])}>
          {addLabel}
        </Button>
      ) : null}
    </div>
  );
}


/** A list of short lines edited as one text box, one item per line. */
export function LinesInput({ label, value, onChange, hint, max = 40 }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string; max?: number }) {
  return (
    <Field label={label} hint={hint ?? `One per line, up to ${max}.`}>
      {(a) => (
        <Textarea
          {...a}
          rows={Math.min(10, Math.max(3, value.length + 1))}
          value={value.join("\n")}
          onChange={(e) => onChange(e.target.value.split("\n").filter((line, i, all) => line.trim() || i === all.length - 1))}
        />
      )}
    </Field>
  );
}

/** Drops blank entries left while typing in LinesInput. */
export const cleanLines = (lines: string[]) => lines.map((l) => l.trim()).filter(Boolean);

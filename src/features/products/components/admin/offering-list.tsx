"use client";

import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { createOffering, moveOffering } from "../../admin-actions";
import { priceText } from "../../pricing";
import type { Pricing } from "../../types";

export interface OfferingListItem {
  id: string;
  slug: string;
  name: string;
  kind: "product" | "bundle";
  published: boolean;
  featured: boolean;
  recommended: boolean;
  category: string | null;
  pricing: Pricing | null;
  pricePublic: boolean;
}

export function OfferingList({ offerings }: { offerings: OfferingListItem[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function move(id: string, direction: "up" | "down") {
    startTransition(async () => {
      const result = await moveOffering(id, direction);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  async function add(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await createOffering({ slug: form.get("slug"), name: form.get("name"), kind: form.get("kind") });
    if (!result.ok) return setError(result.error);
    router.push(`/admin/products/${result.data.id}`);
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <p role="alert" className="type-body-sm text-danger">
          {error}
        </p>
      ) : null}
      {adding ? (
        <form onSubmit={add} className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-card" data-new-offering>
          <h2 className="type-h3">New offering</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Name" required>
              {(a) => <Input {...a} name="name" maxLength={90} required />}
            </Field>
            <Field label="Address" hint="/products/… lowercase, hyphens" required>
              {(a) => <Input {...a} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} required />}
            </Field>
            <Field label="Kind" hint="A bundle combines several parts under one price." required>
              {(a) => (
                <Select {...a} name="kind" defaultValue="product">
                  <option value="product">Single offering</option>
                  <option value="bundle">Bundle</option>
                </Select>
              )}
            </Field>
          </div>
          <p className="type-body-sm text-ink-muted">It starts hidden, priced as a custom quote, until you publish it.</p>
          <div className="flex gap-3">
            <Button type="submit">Create</Button>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => setAdding(true)}>
            Add an offering
          </Button>
          <Link href="/admin/products/categories" className="type-body-sm inline-flex items-center rounded-full border border-line px-4 hover:border-line-accent">
            Categories
          </Link>
        </div>
      )}

      <ol className="flex flex-col" aria-busy={pending || undefined} data-offering-list>
        {offerings.map((o, index) => {
          const price = priceText(o.pricing);
          return (
            <li key={o.id} className="flex flex-wrap items-center gap-4 border-t border-line py-4 last:border-b">
              <span className="flex flex-col">
                <button type="button" aria-label={`Move ${o.name} up`} disabled={index === 0 || pending} onClick={() => move(o.id, "up")} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button type="button" aria-label={`Move ${o.name} down`} disabled={index === offerings.length - 1 || pending} onClick={() => move(o.id, "down")} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                  <ArrowDown className="size-4" aria-hidden />
                </button>
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/products/${o.id}`} className="type-h3 hover:underline">
                    {o.name}
                  </Link>
                  <Badge tone={o.published ? "success" : "neutral"}>{o.published ? "Published" : "Hidden"}</Badge>
                  {o.kind === "bundle" ? <Badge tone="violet">Bundle</Badge> : null}
                  {o.featured ? <Badge tone="champagne">Featured</Badge> : null}
                  {o.recommended ? <Badge tone="electric">Recommended</Badge> : null}
                </div>
                <p className="type-meta text-ink-muted">
                  /products/{o.slug} · {o.category ?? "No category"} · {price.main}
                  {price.suffix ? ` ${price.suffix}` : ""}
                  {o.pricePublic ? "" : " (price hidden)"}
                </p>
              </div>
              <Link href={`/admin/products/${o.id}`} className="type-body-sm rounded-full border border-line px-3 py-1.5 hover:border-line-accent">
                Edit
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="type-body-sm max-w-prose text-ink-muted">Featured offerings come first on the Products page, then this order.</p>
    </div>
  );
}

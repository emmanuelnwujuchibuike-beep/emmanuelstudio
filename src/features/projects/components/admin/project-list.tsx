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
import { portfolioCategories } from "../../categories";
import { createProject, moveProject } from "../../project-actions";

export interface ProjectListItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: "draft" | "published" | "archived";
  featured: number | null;
  homepage: number | null;
  updatedAt: string;
}

const statusTone = { published: "success", draft: "warning", archived: "neutral" } as const;
const statusLabel = { published: "Published", draft: "Draft", archived: "Archived" } as const;

/** The project list: order (up/down), status at a glance, and adding a draft. */
export function ProjectList({ projects, filter }: { projects: ProjectListItem[]; filter: string }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shown = projects.filter((p) => (filter === "all" ? p.status !== "archived" : p.status === filter));
  const ordered = projects.filter((p) => p.status !== "archived");

  function move(id: string, direction: "up" | "down") {
    startTransition(async () => {
      const result = await moveProject(id, direction);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  async function add(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await createProject({ slug: form.get("slug"), title: form.get("title"), category: form.get("category") });
    if (!result.ok) return setError(result.error);
    router.push(`/admin/portfolio/${result.data.id}`);
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <p role="alert" className="type-body-sm text-danger">
          {error}
        </p>
      ) : null}
      {adding ? (
        <form onSubmit={add} className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-card" data-new-project>
          <h2 className="type-h3">New project</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Title" required>
              {(a) => <Input {...a} name="title" maxLength={120} required />}
            </Field>
            <Field label="Address" hint="/work/… lowercase, hyphens" required>
              {(a) => <Input {...a} name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} required />}
            </Field>
            <Field label="Category" required>
              {(a) => (
                <Select {...a} name="category" defaultValue="websites">
                  {portfolioCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <p className="type-body-sm text-ink-muted">It starts as a draft: nothing appears on the site until you publish it.</p>
          <div className="flex gap-3">
            <Button type="submit">Create draft</Button>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button className="self-start" iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => setAdding(true)}>
          Add a project
        </Button>
      )}

      <nav aria-label="Filter" className="flex flex-wrap gap-2">
        {(["all", "published", "draft", "archived"] as const).map((key) => (
          <Link
            key={key}
            href={key === "all" ? "/admin/portfolio" : `/admin/portfolio?status=${key}`}
            aria-current={filter === key ? "true" : undefined}
            className="type-body-sm rounded-full border border-line px-3 py-1.5 text-ink-secondary hover:text-ink aria-[current=true]:border-line-accent aria-[current=true]:text-ink"
          >
            {key === "all" ? "Current" : statusLabel[key]} ({key === "all" ? ordered.length : projects.filter((p) => p.status === key).length})
          </Link>
        ))}
      </nav>

      <ol className="flex flex-col" aria-busy={pending || undefined} data-project-list>
        {shown.map((p) => {
          const index = ordered.findIndex((o) => o.id === p.id);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-4 border-t border-line py-4 last:border-b">
              {p.status !== "archived" ? (
                <span className="flex flex-col">
                  <button type="button" aria-label={`Move ${p.title} up`} disabled={index <= 0 || pending} onClick={() => move(p.id, "up")} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${p.title} down`}
                    disabled={index === ordered.length - 1 || pending}
                    onClick={() => move(p.id, "down")}
                    className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30"
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                </span>
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/portfolio/${p.id}`} className="type-h3 hover:underline">
                    {p.title}
                  </Link>
                  <Badge tone={statusTone[p.status]}>{statusLabel[p.status]}</Badge>
                  {p.featured != null ? <Badge tone="champagne">Featured {p.featured}</Badge> : null}
                  {p.homepage != null ? <Badge tone="violet">Home {p.homepage}</Badge> : null}
                </div>
                <p className="type-meta text-ink-muted">
                  /work/{p.slug} · {portfolioCategories.find((c) => c.id === p.category)?.label ?? p.category} · edited{" "}
                  {new Date(p.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <Link href={`/admin/portfolio/${p.id}`} className="type-body-sm rounded-full border border-line px-3 py-1.5 hover:border-line-accent">
                Edit
              </Link>
            </li>
          );
        })}
      </ol>
      {shown.length === 0 ? <p className="type-body-sm text-ink-secondary">No projects here.</p> : null}
      <p className="type-body-sm max-w-prose text-ink-muted">
        The Work page shows featured projects first (by their featured number), then the rest in this order. Archived projects are off the site and kept for the record.
      </p>
    </div>
  );
}

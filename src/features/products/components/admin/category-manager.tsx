"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/types/database";
import { deleteCategory, saveCategory } from "../../admin-actions";

type Category = Tables<"product_categories"> & { count: number };
type Draft = { id?: string; slug: string; name: string; description: string | null; sort_order: number; published: boolean };

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!editing) return;
    setBusy(true);
    const result = await saveCategory(editing);
    setBusy(false);
    setNotice({ ok: result.ok, text: result.ok ? (result.message ?? "Saved.") : result.error });
    if (result.ok) {
      setEditing(null);
      router.refresh();
    }
  }

  async function remove(c: Category) {
    if (!window.confirm(`Delete the category “${c.name}”? This can’t be undone.`)) return;
    const result = await deleteCategory(c.id);
    setNotice({ ok: result.ok, text: result.ok ? (result.message ?? "Deleted.") : result.error });
    if (result.ok) router.refresh();
  }

  const form = editing ? (
    <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-card" data-category-form>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Name" required>
          {(a) => <Input {...a} maxLength={60} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />}
        </Field>
        <Field label="Address" hint="Used in the Products filter link." required>
          {(a) => <Input {...a} maxLength={60} value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value.toLowerCase() })} />}
        </Field>
        <Field label="Order">
          {(a) => <Input {...a} type="number" value={editing.sort_order} onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) || 0 })} />}
        </Field>
      </div>
      <Field label="Description">
        {(a) => <Textarea {...a} rows={2} maxLength={300} value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value || null })} />}
      </Field>
      <label className="type-body-sm flex items-center gap-2">
        <input type="checkbox" checked={editing.published} onChange={(e) => setEditing({ ...editing, published: e.target.checked })} />
        Shown as a filter on the Products page
      </label>
      <div className="flex gap-3">
        <Button onClick={save} loading={busy}>
          Save category
        </Button>
        <Button variant="ghost" onClick={() => setEditing(null)}>
          Cancel
        </Button>
      </div>
    </div>
  ) : null;

  return (
    <div className="flex flex-col gap-6">
      {notice ? (
        <p role="status" className={`type-body-sm ${notice.ok ? "text-success" : "text-danger"}`}>
          {notice.text}
        </p>
      ) : null}
      {editing && !editing.id ? form : (
        <Button className="self-start" iconLeft={<Plus className="size-4" aria-hidden />} onClick={() => setEditing({ slug: "", name: "", description: null, sort_order: (categories.at(-1)?.sort_order ?? 0) + 10, published: false })}>
          Add a category
        </Button>
      )}
      <ul className="flex flex-col">
        {categories.map((c) => (
          <li key={c.id} className="border-t border-line py-4 last:border-b">
            {editing?.id === c.id ? (
              form
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="type-h3">{c.name}</span>
                    <Badge tone={c.published ? "success" : "neutral"}>{c.published ? "Shown" : "Hidden"}</Badge>
                  </div>
                  <p className="type-meta text-ink-muted">
                    {c.slug} · {c.count} offering{c.count === 1 ? "" : "s"} · order {c.sort_order}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setEditing({ id: c.id, slug: c.slug, name: c.name, description: c.description, sort_order: c.sort_order, published: c.published })}>
                  Edit
                </Button>
                <Button size="sm" variant="ghost" disabled={c.count > 0} title={c.count ? "Move its offerings first" : undefined} onClick={() => remove(c)}>
                  Delete
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

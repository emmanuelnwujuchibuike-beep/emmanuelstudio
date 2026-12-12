"use client";

import { ArrowDown, ArrowUp, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ListOf, Section, TextInput } from "@/components/admin/form-kit";
import type { NavItem } from "@/config/navigation";
import { lockedNavHrefs } from "../schema";
import type { FooterContent, NavEdit, NavigationContent } from "../types";
import { ContentShell } from "./content-shell";

interface State {
  hasDraft: boolean;
  hasLive: boolean;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
}

const isLocked = (href: string) => (lockedNavHrefs as readonly string[]).includes(href);

/** The header links: rename, describe, reorder and hide. Destinations are fixed; the customer pathways stay. */
export function HeaderNavEditor({ defaults, cta, hire, draft, state }: { defaults: NavItem[]; cta: NavItem; hire: NavItem; draft: NavigationContent; state: State }) {
  const initial = () => {
    const edits = new Map(draft.items?.map((i) => [i.href, i]));
    return defaults
      .map((d, index) => {
        const e = edits.get(d.href);
        return { href: d.href, label: e?.label ?? d.label, description: e?.description ?? d.description ?? "", visible: isLocked(d.href) ? true : e?.visible !== false, order: e?.order ?? index };
      })
      .sort((a, b) => a.order - b.order);
  };
  const [items, setItems] = useState(initial);
  const [ctaLabel, setCtaLabel] = useState(draft.ctaLabel ?? cta.label);
  const [hireLabel, setHireLabel] = useState(draft.hireLabel ?? hire.label);

  // Store only differences from the built-in navigation.
  const value: NavigationContent = (() => {
    const edits: NavEdit[] = items.flatMap((item, index) => {
      const d = defaults.find((x) => x.href === item.href)!;
      const e: NavEdit = { href: item.href };
      if (item.label.trim() && item.label.trim() !== d.label) e.label = item.label.trim();
      if (item.description.trim() !== (d.description ?? "")) e.description = item.description.trim();
      if (!item.visible) e.visible = false;
      if (index !== defaults.indexOf(d)) e.order = index;
      return Object.keys(e).length > 1 ? [e] : [];
    });
    return {
      ...(edits.length ? { items: edits } : {}),
      ...(ctaLabel.trim() && ctaLabel.trim() !== cta.label ? { ctaLabel: ctaLabel.trim() } : {}),
      ...(hireLabel.trim() && hireLabel.trim() !== hire.label ? { hireLabel: hireLabel.trim() } : {}),
    };
  })();
  const [saved, setSaved] = useState(() => JSON.stringify(value));
  const dirty = JSON.stringify(value) !== saved;
  const move = (i: number, d: -1 | 1) =>
    setItems((list) => {
      const next = [...list];
      [next[i], next[i + d]] = [next[i + d]!, next[i]!];
      return next;
    });

  return (
    <ContentShell
      contentKey="navigation"
      value={value}
      dirty={dirty}
      onSaved={() => setSaved(JSON.stringify(value))}
      onReset={() => {
        setItems(defaults.map((d, order) => ({ href: d.href, label: d.label, description: d.description ?? "", visible: true, order })));
        setCtaLabel(cta.label);
        setHireLabel(hire.label);
        setSaved(JSON.stringify({}));
      }}
      {...state}
    >
      <p className="type-body-sm">
        Editing the header. <Link href="/admin/content/navigation/footer" className="underline underline-offset-4">Edit the footer links</Link>
      </p>
      <Section id="links" title="Header links" description="The same links appear in the phone menu (which adds Home and Improve a product). Hire me, Collaborate and Contact can be renamed but always stay.">
        <ol className="flex flex-col gap-3" data-nav-items>
          {items.map((item, i) => (
            <li key={item.href} className="flex gap-3 rounded-lg border border-line p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <code className="type-meta text-ink-muted">{item.href}</code>
                  {isLocked(item.href) ? (
                    <span className="type-meta inline-flex items-center gap-1 text-champagne">
                      <Lock className="size-3.5" aria-hidden /> Always shown
                    </span>
                  ) : (
                    <label className="type-body-sm flex items-center gap-2">
                      <input type="checkbox" checked={item.visible} onChange={(e) => setItems((l) => l.map((x) => (x.href === item.href ? { ...x, visible: e.target.checked } : x)))} /> Shown
                    </label>
                  )}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <TextInput label="Label" max={40} value={item.label} onChange={(label) => setItems((l) => l.map((x) => (x.href === item.href ? { ...x, label } : x)))} />
                  <TextInput label="Phone menu description" max={90} value={item.description} onChange={(description) => setItems((l) => l.map((x) => (x.href === item.href ? { ...x, description } : x)))} />
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button type="button" aria-label={`Move ${item.label} up`} disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button type="button" aria-label={`Move ${item.label} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                  <ArrowDown className="size-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section id="buttons" title="Buttons" description="Their destinations are fixed: Start a project and Hire me are the main ways in.">
        <div className="grid gap-3 md:grid-cols-2">
          <TextInput label={`Main button (goes to ${cta.href})`} max={40} value={ctaLabel} onChange={setCtaLabel} />
          <TextInput label={`Phone header button (goes to ${hire.href})`} max={30} value={hireLabel} onChange={setHireLabel} />
        </div>
      </Section>
    </ContentShell>
  );
}

type Column = { title: string; links: { label: string; href: string }[] };

/** Footer columns: titles and links (pages on this site or https addresses). Legal links are always added. */
export function FooterEditor({ defaults, draft, state }: { defaults: Column[]; draft: FooterContent; state: State }) {
  const [columns, setColumns] = useState<Column[]>(() => draft.columns ?? defaults);
  const value: FooterContent = JSON.stringify(columns) === JSON.stringify(defaults) ? {} : { columns };
  const [saved, setSaved] = useState(() => JSON.stringify(value));
  const dirty = JSON.stringify(value) !== saved;
  return (
    <ContentShell
      contentKey="footer"
      value={value}
      dirty={dirty}
      onSaved={() => setSaved(JSON.stringify(value))}
      onReset={() => {
        setColumns(defaults);
        setSaved(JSON.stringify({}));
      }}
      {...state}
    >
      <p className="type-body-sm">
        Editing the footer. <Link href="/admin/content/navigation" className="underline underline-offset-4">Edit the header links</Link>
      </p>
      <Section id="columns" title="Footer columns" description="Up to four columns. Links go to a page on this site (like /work) or an https:// address. The privacy and terms links are always shown.">
        <ListOf
          items={columns}
          onChange={setColumns}
          max={4}
          itemLabel="column"
          addLabel="Add a column"
          make={() => ({ title: "", links: [{ label: "", href: "/" }] })}
          render={(c, setC) => (
            <>
              <TextInput label="Column title" max={40} value={c.title} onChange={(title) => setC({ ...c, title })} />
              <ListOf
                items={c.links}
                onChange={(links) => setC({ ...c, links })}
                max={10}
                itemLabel="link"
                addLabel="Add a link"
                make={() => ({ label: "", href: "/" })}
                render={(l, setL) => (
                  <div className="grid gap-3 md:grid-cols-2">
                    <TextInput label="Text" max={50} value={l.label} onChange={(label) => setL({ ...l, label })} />
                    <TextInput label="Goes to" max={500} value={l.href} onChange={(href) => setL({ ...l, href: href.trim() })} />
                  </div>
                )}
              />
            </>
          )}
        />
      </Section>
    </ContentShell>
  );
}

"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { LinesInput, ListOf, Section, TextInput, cleanLines, nul } from "@/components/admin/form-kit";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { BuildFigure, Cadence, Cta, HomepageContent, HomepageOverrides, HomeSectionSettings } from "@/features/home/content/types";
import { ContentShell } from "./content-shell";

const sectionNames: Record<string, string> = {
  hero: "Opening (3D hero)",
  introduction: "Introduction",
  build: "What I build",
  services: "Services",
  hire: "Hire me",
  collaborate: "Collaborate",
  improve: "Improve",
  process: "Process",
  about: "About",
  closing: "Closing",
};

const figures: BuildFigure[] = ["website", "application", "saas", "commerce", "business", "tool", "prototype"];
const cadences: Cadence[] = ["project", "month", "week", "hour", "ongoing", "custom"];
type Content = Omit<HomepageContent, "sections">;

/** Defaults with the stored edits applied, keeping hidden sections so they can be shown again. */
function merge(defaults: HomepageContent, edits: HomepageOverrides): HomepageContent {
  const byId = new Map(edits.sections?.map((s) => [s.id, s]));
  return { ...defaults, ...edits.content, sections: defaults.sections.map((s) => ({ ...s, ...byId.get(s.id) })) };
}

/** Only what differs from the built-in wording is stored, so untouched parts follow future updates. */
function diff(defaults: HomepageContent, working: HomepageContent): HomepageOverrides {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const sections = working.sections.flatMap((s) => {
    const d = defaults.sections.find((x) => x.id === s.id)!;
    const changed: Partial<HomeSectionSettings> = {};
    for (const key of ["visible", "order", "heading", "description", "cta", "secondaryCta"] as const) {
      if (s.id === "hero" && (key === "heading" || key === "visible" || key === "order")) continue;
      if (!same(s[key], d[key])) (changed as Record<string, unknown>)[key] = s[key];
    }
    return Object.keys(changed).length ? [{ id: s.id, ...changed }] : [];
  });
  const content: Partial<Content> = {};
  for (const key of ["introduction", "build", "hire", "collaborate", "improve", "process", "about", "closing"] as const) {
    if (!same(working[key], defaults[key])) (content as Record<string, unknown>)[key] = working[key];
  }
  return { ...(sections.length ? { sections } : {}), ...(Object.keys(content).length ? { content } : {}) };
}

function CtaFields({ label, value, onChange }: { label: string; value: Cta | null; onChange: (v: Cta | null) => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-[auto_1fr_1fr] md:items-end">
      <label className="type-body-sm flex items-center gap-2 md:pb-3">
        <input type="checkbox" checked={value !== null} onChange={(e) => onChange(e.target.checked ? { label: "Learn more", href: "/" } : null)} /> {label}
      </label>
      {value ? (
        <>
          <TextInput label="Button text" max={40} value={value.label} onChange={(l) => onChange({ ...value, label: l })} />
          <TextInput label="Goes to" hint="A page on this site, like /work" max={200} value={value.href} onChange={(h) => onChange({ ...value, href: h.trim() })} />
        </>
      ) : null}
    </div>
  );
}

interface Props {
  defaults: HomepageContent;
  draft: HomepageOverrides;
  state: { hasDraft: boolean; hasLive: boolean; draftUpdatedAt: string | null; publishedAt: string | null };
}

export function HomepageEditor({ defaults, draft, state }: Props) {
  const [working, setWorking] = useState(() => merge(defaults, draft));
  const [saved, setSaved] = useState(() => JSON.stringify(diff(defaults, merge(defaults, draft))));
  const overrides = diff(defaults, {
    ...working,
    about: { expertise: cleanLines(working.about.expertise) },
    improve: { fixes: cleanLines(working.improve.fixes) },
    collaborate: { ...working.collaborate, opportunities: cleanLines(working.collaborate.opportunities) },
  });
  const dirty = JSON.stringify(overrides) !== saved;
  const setContent = <K extends keyof Content>(key: K, value: Content[K]) => setWorking((w) => ({ ...w, [key]: value }));
  const ordered = working.sections.filter((s) => s.id !== "work").sort((a, b) => a.order - b.order);
  const setSection = (id: string, patch: Partial<HomeSectionSettings>) => setWorking((w) => ({ ...w, sections: w.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  const move = (index: number, d: -1 | 1) => {
    const a = ordered[index]!;
    const b = ordered[index + d]!;
    if (a.id === "hero" || b.id === "hero") return;
    setWorking((w) => ({ ...w, sections: w.sections.map((s) => (s.id === a.id ? { ...s, order: b.order } : s.id === b.id ? { ...s, order: a.order } : s)) }));
  };
  const titled = (key: "introduction" | "process", field: "disciplines" | "steps", label: string) => {
    const items = (working[key] as Record<string, { title: string; text: string }[]>)[field]!;
    return (
      <ListOf
        items={items}
        onChange={(v) => setContent(key, { [field]: v } as never)}
        max={12}
        itemLabel={label}
        addLabel={`Add ${label === "step" ? "a step" : "an item"}`}
        make={() => ({ title: "", text: "" })}
        render={(t, setT) => (
          <>
            <TextInput label="Title" max={80} value={t.title} onChange={(title) => setT({ ...t, title })} />
            <TextInput label="Text" rows={2} max={240} value={t.text} onChange={(text) => setT({ ...t, text })} />
          </>
        )}
      />
    );
  };

  return (
    <ContentShell
      contentKey="homepage"
      value={overrides}
      dirty={dirty}
      onSaved={() => setSaved(JSON.stringify(overrides))}
      onReset={() => {
        setWorking(merge(defaults, {}));
        setSaved(JSON.stringify({}));
      }}
      previewHref="/admin/content/homepage/preview"
      {...state}
    >
      <Section id="sections" title="Sections" description="Order, visibility, headings and buttons. The opening 3D scene always comes first and its statement is fixed; its two first buttons can be changed.">
        <ol className="flex flex-col gap-3" data-home-sections>
          {ordered.map((s, i) => (
            <li key={s.id} className="flex gap-3 rounded-lg border border-line p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="type-h3">{sectionNames[s.id] ?? s.id}</h3>
                  {s.id !== "hero" ? (
                    <label className="type-body-sm flex items-center gap-2">
                      <input type="checkbox" checked={s.visible} onChange={(e) => setSection(s.id, { visible: e.target.checked })} /> Shown
                    </label>
                  ) : null}
                </div>
                {s.id !== "hero" && s.visible ? (
                  <>
                    <div className="grid gap-3 md:grid-cols-2">
                      <TextInput label="Heading" max={160} value={s.heading.text} onChange={(text) => setSection(s.id, { heading: { ...s.heading, text } })} />
                      <TextInput label="Heading, highlighted part" max={120} value={s.heading.accent} onChange={(accent) => setSection(s.id, { heading: { ...s.heading, accent: nul(accent) } })} />
                    </div>
                    <TextInput label="Introduction" rows={2} max={600} value={s.description} onChange={(d) => setSection(s.id, { description: nul(d) })} />
                  </>
                ) : null}
                {s.visible ? (
                  <>
                    <CtaFields label="Main button" value={s.cta} onChange={(cta) => setSection(s.id, { cta })} />
                    <CtaFields label="Second button" value={s.secondaryCta} onChange={(secondaryCta) => setSection(s.id, { secondaryCta })} />
                  </>
                ) : null}
              </div>
              {s.id !== "hero" ? (
                <div className="flex shrink-0 flex-col gap-1">
                  <button type="button" aria-label={`Move ${sectionNames[s.id]} up`} disabled={i <= 1} onClick={() => move(i, -1)} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button type="button" aria-label={`Move ${sectionNames[s.id]} down`} disabled={i === ordered.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30">
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      </Section>

      <Section id="introduction" title="Introduction: disciplines">{titled("introduction", "disciplines", "discipline")}</Section>

      <Section id="build" title="What I build">
        <ListOf
          items={working.build.types}
          onChange={(types) => setContent("build", { types })}
          max={12}
          itemLabel="type"
          addLabel="Add a type"
          make={() => ({ title: "", text: "", figure: "website" as BuildFigure })}
          render={(t, setT) => (
            <div className="grid gap-3 md:grid-cols-[1fr_2fr_auto]">
              <TextInput label="Title" max={80} value={t.title} onChange={(title) => setT({ ...t, title })} />
              <TextInput label="Text" max={240} value={t.text} onChange={(text) => setT({ ...t, text })} />
              <Field label="Drawing">
                {(a) => (
                  <Select {...a} value={t.figure} onChange={(e) => setT({ ...t, figure: e.target.value as BuildFigure })}>
                    {figures.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          )}
        />
      </Section>

      <Section id="hire" title="Hire me: ways to work together">
        <ListOf
          items={working.hire.engagements}
          onChange={(engagements) => setContent("hire", { ...working.hire, engagements })}
          max={12}
          itemLabel="arrangement"
          addLabel="Add an arrangement"
          make={() => ({ title: "", text: "", cadence: "project" as Cadence })}
          render={(t, setT) => (
            <div className="grid gap-3 md:grid-cols-[1fr_2fr_auto]">
              <TextInput label="Title" max={80} value={t.title} onChange={(title) => setT({ ...t, title })} />
              <TextInput label="Text" max={240} value={t.text} onChange={(text) => setT({ ...t, text })} />
              <Field label="Rhythm">
                {(a) => (
                  <Select {...a} value={t.cadence} onChange={(e) => setT({ ...t, cadence: e.target.value as Cadence })}>
                    {cadences.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          )}
        />
        <div className="grid gap-3 md:grid-cols-2">
          <TextInput label="When no packages are published: title" max={80} value={working.hire.emptyState.title} onChange={(title) => setContent("hire", { ...working.hire, emptyState: { ...working.hire.emptyState, title } })} />
          <TextInput label="…and text" max={240} value={working.hire.emptyState.text} onChange={(text) => setContent("hire", { ...working.hire, emptyState: { ...working.hire.emptyState, text } })} />
        </div>
      </Section>

      <Section id="collaborate" title="Collaborate">
        <div className="grid gap-3 md:grid-cols-2">
          <TextInput label="Hiring is…" max={200} value={working.collaborate.hiringIs} onChange={(hiringIs) => setContent("collaborate", { ...working.collaborate, hiringIs })} />
          <TextInput label="Collaborating is…" max={200} value={working.collaborate.collaboratingIs} onChange={(collaboratingIs) => setContent("collaborate", { ...working.collaborate, collaboratingIs })} />
        </div>
        <LinesInput label="Kinds of collaboration" max={16} value={working.collaborate.opportunities} onChange={(opportunities) => setContent("collaborate", { ...working.collaborate, opportunities })} />
      </Section>

      <Section id="improve" title="Improve">
        <LinesInput label="What can be fixed or improved" max={16} value={working.improve.fixes} onChange={(fixes) => setContent("improve", { fixes })} />
      </Section>

      <Section id="process" title="Process steps">{titled("process", "steps", "step")}</Section>

      <Section id="about" title="About">
        <LinesInput label="Areas of expertise" max={12} value={working.about.expertise} onChange={(expertise) => setContent("about", { expertise })} />
      </Section>

      <Section id="closing" title="Closing: where to start">
        <ListOf
          items={working.closing.paths}
          onChange={(paths) => setContent("closing", { paths })}
          max={6}
          itemLabel="path"
          addLabel="Add a path"
          make={() => ({ prompt: "", text: "", cta: { label: "Start", href: "/start-a-project" } })}
          render={(t, setT) => (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <TextInput label="Prompt" max={80} value={t.prompt} onChange={(prompt) => setT({ ...t, prompt })} />
                <TextInput label="Text" max={200} value={t.text} onChange={(text) => setT({ ...t, text })} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <TextInput label="Button text" max={40} value={t.cta.label} onChange={(label) => setT({ ...t, cta: { ...t.cta, label } })} />
                <TextInput label="Goes to" max={200} value={t.cta.href} onChange={(href) => setT({ ...t, cta: { ...t.cta, href: href.trim() } })} />
              </div>
            </>
          )}
        />
      </Section>
    </ContentShell>
  );
}

"use client";

import { Search } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

export interface CatalogueItem {
  id: string;
  category: string | null;
  /** Lower-case words to search: name, tagline, summary, category. */
  words: string;
  node: ReactNode;
}

/**
 * Search and category filter over offerings rendered on the server. Every
 * offering is in the HTML; this only hides the ones that do not match, and
 * keeps the choice in the address (?kind=…&q=…) so it can be shared.
 */
export function CatalogueFilter({ items, categories }: { items: CatalogueItem[]; categories: { slug: string; name: string }[] }) {
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");

  // Read a shared address once on arrival (the server renders "everything").
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const k = params.get("kind") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of the address on arrival
    if (categories.some((c) => c.slug === k)) setKind(k);
    setQuery(params.get("q") ?? "");
  }, [categories]);

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = useMemo(
    () => new Set(items.filter((i) => (!kind || i.category === kind) && terms.every((t) => i.words.includes(t))).map((i) => i.id)),
    // terms is derived from query
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, kind, query],
  );
  const count = (slug: string) => items.filter((i) => !slug || i.category === slug).length;

  function remember(next: { kind?: string; q?: string }) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(next)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <ul aria-label="Kinds of offering" className="filter-chips catalogue-chips">
          {[{ slug: "", name: "All" }, ...categories].map((c) => (
            <li key={c.slug}>
              <button
                type="button"
                aria-pressed={kind === c.slug}
                onClick={() => {
                  setKind(c.slug);
                  remember({ kind: c.slug });
                }}
                className="filter-choice"
              >
                <span>{c.name}</span> <span className="filter-count">{count(c.slug)}</span>
              </button>
            </li>
          ))}
        </ul>
        <label className="catalogue-search relative block max-lg:order-first lg:w-[20rem] lg:shrink-0">
          <span className="sr-only">Search the catalogue</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              remember({ q: event.target.value.trim() });
            }}
            placeholder="Search, e.g. video, store, maintenance"
            className="type-body h-12 w-full rounded-full border border-line-strong bg-transparent pr-4 pl-11 text-ink placeholder:text-ink-muted"
          />
        </label>
      </div>

      <p role="status" className="sr-only">
        {visible.size} {visible.size === 1 ? "offering" : "offerings"}
      </p>
      <ul className="catalogue-list">
        {items.map((item) => (
          <li key={item.id} hidden={!visible.has(item.id)}>
            {item.node}
          </li>
        ))}
      </ul>
      {visible.size === 0 ? (
        <div data-empty-state="catalogue" className="flex flex-col items-start gap-5 border-t border-line-strong pt-8">
          <p className="type-body-lg text-ink-secondary">Nothing matches that yet. Try another word, or ask about a custom project.</p>
          <button
            type="button"
            onClick={() => {
              setKind("");
              setQuery("");
              remember({ kind: "", q: "" });
            }}
            className="type-body min-h-11 rounded-full border border-line-strong px-6 text-ink transition-colors hover:border-ink-muted"
          >
            Show everything
          </button>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { Category } from "../types";

interface FilterItem {
  id: string;
  /** Category ids this item belongs to. */
  tags: string[];
  node: ReactNode;
}

interface ProjectFilterProps {
  /** Query parameter that remembers the choice, so it can be linked to. */
  param: string;
  /** Names the group for assistive technology. */
  label: string;
  options: readonly Category[];
  items: FilterItem[];
  /** One and several of what is listed, for the spoken count. */
  noun: [one: string, many: string];
  /** "headline": large type above the results. "index": a list beside them. "chips": small buttons above them. */
  variant: "headline" | "index" | "chips";
  listClassName?: string;
  /** Shown when a category has nothing in it. */
  empty: ReactNode;
}

const CHANGE = "portfolio-filter";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

/** Editorial placement: one lead, then three alternating positions. */
const slotFor = (position: number) =>
  position === 0 ? "lead" : (["left", "right", "wide"] as const)[(position - 1) % 3];

/**
 * Filters a server-rendered list in place. Everything is in the HTML, so
 * it all shows without JavaScript; choosing a category only hides the rest.
 */
export function ProjectFilter({ param, label, options, items, noun, variant, listClassName, empty }: ProjectFilterProps) {
  const requested = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(param),
    () => null,
  );
  const active = options.find((option) => option.id === requested)?.id ?? "";
  const matching = (id: string) => (id ? items.filter((item) => item.tags.includes(id)) : items);
  // Small buttons leave out a kind with nothing in it; the larger lists show every kind.
  const choices = [{ id: "", label: "All" }, ...(variant === "chips" ? options.filter((o) => o.always || matching(o.id).length) : options)];
  const visible = matching(active).map((item) => item.id);
  const aside = variant === "index";

  function choose(id: string) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set(param, id);
    else url.searchParams.delete(param);
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event(CHANGE));
  }

  return (
    <div
      data-filter={param}
      className={aside ? "grid gap-x-12 gap-y-8 lg:grid-cols-12" : variant === "chips" ? "flex flex-col gap-[clamp(1.75rem,1.25rem+2vw,3rem)]" : "flex flex-col gap-[clamp(2rem,1.5rem+3vw,4.5rem)]"}
    >
      <div className={aside ? "lg:sticky lg:top-28 lg:col-span-4 lg:self-start" : undefined}>
        {aside ? (
          <label className="flex flex-col gap-2 lg:hidden">
            <span className="type-body-sm text-ink-secondary">{label}</span>
            <select
              value={active}
              onChange={(event) => choose(event.target.value)}
              className="type-body h-12 w-full rounded-md border border-line-strong bg-surface px-4 text-ink"
            >
              {choices.map(({ id, label: name }) => (
                <option key={id} value={id}>{`${name} (${matching(id).length})`}</option>
              ))}
            </select>
          </label>
        ) : null}
        <ul aria-label={label} className={aside ? "filter-index max-lg:hidden" : variant === "chips" ? "filter-chips" : "filter-headline"}>
          {choices.map(({ id, label: name }) => (
            <li key={id}>
              <button type="button" aria-pressed={active === id} onClick={() => choose(id)} className="filter-choice">
                <span>{name}</span> <span className="filter-count">{matching(id).length}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className={aside ? "lg:col-span-8" : undefined}>
        <p role="status" className="sr-only">
          {visible.length} {visible.length === 1 ? noun[0] : noun[1]}
        </p>
        {visible.length ? (
          <ul key={active} data-filtered={active || undefined} className={listClassName}>
            {items.map((item) => {
              const position = visible.indexOf(item.id);
              return (
                <li key={item.id} hidden={position < 0} data-slot={position < 0 ? undefined : slotFor(position)}>
                  {item.node}
                </li>
              );
            })}
          </ul>
        ) : (
          <div
            data-empty-state={param}
            className="flex flex-col items-start gap-5 border-t border-line-strong pt-8 pb-[clamp(2rem,6vw,6rem)]"
          >
            {empty}
            <button
              type="button"
              onClick={() => choose("")}
              className="type-body min-h-11 rounded-full border border-line-strong px-6 text-ink transition-colors hover:border-ink-muted"
            >
              Show everything
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

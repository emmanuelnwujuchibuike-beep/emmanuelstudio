"use client";

import { Check, Copy, Mail } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { workTypeOrder, workTypes } from "../budget";
import type { DurationUnit, EngagementType, HireEngagementTypeId, WorkType } from "../types";

export interface PlannerPackage {
  slug: string;
  title: string;
  workType: WorkType;
  engagement: HireEngagementTypeId;
  categories: string[];
  currency: string | null;
}

interface Props {
  email: string | null;
  types: EngagementType[];
  packages: PlannerPackage[];
  categories: { slug: string; name: string }[];
  currencies: string[];
}

const units: Record<DurationUnit, string> = { hour: "hours", day: "days", week: "weeks", month: "months" };

/**
 * Puts a Hire Me request together: the kind of work, project type, arrangement,
 * period and budget. It stores nothing and charges nothing: the request leaves
 * as an email the visitor sends themselves, until the inquiry stage gives it a
 * form of its own with these same fields.
 */
export function RequestPlanner({ email, types, packages, categories, currencies }: Props) {
  const id = useId();
  const [pkg, setPkg] = useState("");
  const [workType, setWorkType] = useState<WorkType>("custom");
  const [category, setCategory] = useState("");
  const [engagement, setEngagement] = useState<HireEngagementTypeId | "">(types.find((t) => t.id === "custom")?.id ?? types[0]?.id ?? "");
  const [period, setPeriod] = useState("");
  const [unit, setUnit] = useState<DurationUnit>("month");
  const [low, setLow] = useState("");
  const [high, setHigh] = useState("");
  const [currency, setCurrency] = useState(currencies[0] ?? "USD");
  const [details, setDetails] = useState("");
  const [copied, setCopied] = useState(false);

  function choosePackage(slug: string) {
    setPkg(slug);
    const p = packages.find((x) => x.slug === slug);
    if (!p) return;
    setWorkType(p.workType);
    if (types.some((t) => t.id === p.engagement)) setEngagement(p.engagement);
    if (p.categories[0]) setCategory(p.categories[0]);
    if (p.currency) setCurrency(p.currency);
  }

  // A package's button chooses it here: from another page through the link's
  // ?package=, and on this page through the click itself (the URL alone
  // wouldn't tell an already-open planner).
  useEffect(() => {
    const known = (slug: string | null | undefined) => (slug && packages.some((p) => p.slug === slug) ? slug : null);
    const frame = requestAnimationFrame(() => {
      const slug = known(new URLSearchParams(window.location.search).get("package"));
      if (slug) choosePackage(slug);
    });
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("[data-request]");
      const slug = known(link?.getAttribute("data-request"));
      if (slug) choosePackage(slug);
    };
    // On window, capture phase: the site-wide anchor scroller stops the click at the document.
    window.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("click", onClick, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- set up once
  }, []);

  const lo = low.trim() === "" ? null : Number(low);
  const hi = high.trim() === "" ? null : Number(high);
  const budgetError =
    (lo !== null && (!Number.isFinite(lo) || lo < 0)) || (hi !== null && (!Number.isFinite(hi) || hi < 0))
      ? "Use positive numbers."
      : lo !== null && hi !== null && hi < lo
        ? "The top of the range must be at least the bottom."
        : null;
  const periodError = period.trim() !== "" && !(Number.isInteger(Number(period)) && Number(period) > 0) ? "Use a whole number." : null;

  const chosen = packages.find((p) => p.slug === pkg) ?? null;
  const custom = !chosen || engagement === "custom" || workType === "custom";
  const typeLabel = types.find((t) => t.id === engagement)?.label ?? "Not sure yet";

  const text = useMemo(() => {
    const budget =
      lo === null && hi === null
        ? "Not set: please suggest one"
        : `${lo !== null ? lo.toLocaleString("en-GB") : "?"}${hi !== null ? ` – ${hi.toLocaleString("en-GB")}` : "+"} ${currency} (a guide, not an agreed price)`;
    return [
      `Request: ${custom ? "Custom engagement" : "Hire Me package"}`,
      `Package: ${chosen?.title ?? "None, described below"}`,
      `Kind of work: ${workTypes[workType].label}`,
      `Project type: ${categories.find((c) => c.slug === category)?.name ?? "Not sure yet"}`,
      `Arrangement: ${typeLabel}`,
      `Period: ${period.trim() && !periodError ? `${period} ${units[unit]}` : "Not sure yet"}`,
      `Budget: ${budget}`,
      "",
      "About the work:",
      details.trim() || "(Describe the company, the product and what you need.)",
    ].join("\n");
  }, [custom, chosen, workType, categories, category, typeLabel, period, periodError, unit, lo, hi, currency, details]);

  const subject = `Hire request: ${chosen?.title ?? "Custom engagement"}`;
  const ready = !budgetError && !periodError;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${text}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  const label = "type-body-sm font-medium text-ink";
  const control =
    "min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 type-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne";

  return (
    <form className="request-planner" onSubmit={(e) => e.preventDefault()} aria-describedby={`${id}-note`} data-request-planner>
      <div className="request-grid">
        <label className="flex flex-col gap-2">
          <span className={label}>Package</span>
          <select className={control} value={pkg} onChange={(e) => choosePackage(e.target.value)} name="package">
            <option value="">None: I’ll describe it</option>
            {packages.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className={label}>Kind of work</span>
          <select className={control} value={workType} onChange={(e) => setWorkType(e.target.value as WorkType)} name="work_type">
            {workTypeOrder.map((w) => (
              <option key={w} value={w}>
                {workTypes[w].label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className={label}>Project type</span>
          <select className={control} value={category} onChange={(e) => setCategory(e.target.value)} name="category">
            <option value="">Not sure yet</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className={label}>Arrangement</span>
          <select className={control} value={engagement} onChange={(e) => setEngagement(e.target.value as HireEngagementTypeId)} name="engagement">
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className={label}>Period</legend>
          <div className="mt-2 grid grid-cols-[1fr_1.4fr] gap-3">
            <input className={control} inputMode="numeric" value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="e.g. 3" aria-label="How long" aria-invalid={!!periodError} aria-describedby={periodError ? `${id}-period` : undefined} name="period" />
            <select className={control} value={unit} onChange={(e) => setUnit(e.target.value as DurationUnit)} aria-label="Unit" name="unit">
              {(Object.keys(units) as DurationUnit[]).map((u) => (
                <option key={u} value={u}>
                  {units[u]}
                </option>
              ))}
            </select>
          </div>
          {periodError ? (
            <p id={`${id}-period`} role="alert" className="type-body-sm text-danger">
              {periodError}
            </p>
          ) : null}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className={label}>Budget range (optional)</legend>
          <div className="mt-2 grid grid-cols-[1fr_1fr_6.5rem] gap-3">
            <input className={control} inputMode="decimal" value={low} onChange={(e) => setLow(e.target.value)} placeholder="From" aria-label="Budget from" aria-invalid={!!budgetError} name="budget_min" />
            <input className={control} inputMode="decimal" value={high} onChange={(e) => setHigh(e.target.value)} placeholder="To" aria-label="Budget to" aria-invalid={!!budgetError} name="budget_max" />
            <select className={control} value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency" name="currency">
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {budgetError ? (
            <p role="alert" className="type-body-sm text-danger" data-budget-error>
              {budgetError}
            </p>
          ) : null}
        </fieldset>

        <label className="flex flex-col gap-2 md:col-span-2">
          <span className={label}>About the work</span>
          <textarea className={`${control} min-h-32 py-2.5`} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={2000} name="details" placeholder="The company, the product, and what you need from me." />
        </label>
      </div>

      <div className="request-summary">
        <p className="type-label text-ink-muted">
          Your request · <span data-request-kind>{custom ? "Custom engagement" : "Package request"}</span>
        </p>
        <pre className="request-text" data-request-text>
          {text}
        </pre>
        <div className="flex flex-wrap gap-3">
          {email ? (
            <a
              href={ready ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` : undefined}
              aria-disabled={!ready}
              className="request-send"
              data-request-send
            >
              <Mail className="size-4" aria-hidden /> Email this request
            </a>
          ) : (
            <a href="/contact" className="request-send" data-request-contact>
              <Mail className="size-4" aria-hidden /> Contact me with it
            </a>
          )}
          <button type="button" onClick={copy} disabled={!ready} className="request-copy">
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            <span aria-live="polite">{copied ? "Copied" : "Copy the request"}</span>
          </button>
        </div>
        <p id={`${id}-note`} className="type-body-sm text-ink-muted">
          Sending a request is free and commits you to nothing. A budget range is a guide, not an agreed price; amounts stay in the currency you choose and are never converted. Scope, period and price are agreed in writing after I’ve read it.{email ? null : " Copy the request, then paste it into your message."}
        </p>
      </div>
    </form>
  );
}

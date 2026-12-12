"use client";

import { ArrowUpRight, Check } from "lucide-react";
import { useState } from "react";
import { enquiryHref } from "../enquiry";
import { moneyText, packageTotal, priceText, formatMoney } from "../pricing";
import type { PackageComponent, Pricing } from "../types";

/**
 * Optional parts of a bundle, chosen by the visitor, with the total kept
 * honest: included parts are never added again, an unpriced choice turns the
 * total into "quoted", and the choices travel to the enquiry.
 */
export function BundleBuilder({
  slug,
  pricing,
  optional,
  open,
  locale,
}: {
  slug: string;
  pricing: Pricing | null;
  optional: PackageComponent[];
  open: boolean;
  locale: string;
}) {
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const total = packageTotal(pricing, optional, chosen);
  const base = priceText(pricing, locale);

  return (
    <div className="flex flex-col gap-6">
      {optional.length ? (
        <fieldset className="flex flex-col gap-3">
          <legend className="type-body-sm mb-3 text-ink-secondary">Add to the package</legend>
          {optional.map((part) => (
            <label key={part.id} className="bundle-option flex min-h-14 cursor-pointer items-start gap-4 rounded-md border border-line-strong p-4">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={chosen.has(part.id)}
                onChange={(event) => {
                  const next = new Set(chosen);
                  if (event.target.checked) next.add(part.id);
                  else next.delete(part.id);
                  setChosen(next);
                }}
              />
              <span aria-hidden className="bundle-tick mt-0.5 grid size-5 shrink-0 place-items-center rounded-sm border border-line-strong">
                <Check className="size-3.5" />
              </span>
              <span className="flex flex-1 flex-col gap-1">
                <span className="type-body font-medium">
                  {part.quantity > 1 ? `${part.quantity} × ` : ""}
                  {part.name}
                </span>
                {part.description ? <span className="type-body-sm text-ink-secondary">{part.description}</span> : null}
              </span>
              <span className="type-body-sm shrink-0 text-ink-secondary">{moneyText(part.extra, locale)}</span>
            </label>
          ))}
        </fieldset>
      ) : null}

      <div className="flex flex-col gap-1 border-t border-line pt-5" aria-live="polite">
        <span className="type-body-sm text-ink-secondary">{chosen.size ? "With your additions" : "Package price"}</span>
        <span className="font-heading text-[clamp(1.75rem,1.4rem+1.4vw,2.5rem)] font-bold tracking-[-0.02em]">
          {total.amount !== null && total.currency ? formatMoney(total.amount, total.currency, locale) : base.main}
        </span>
        {total.amount === null && base.hasAmount && total.unpriced.length ? (
          <span className="type-body-sm text-ink-secondary">{total.unpriced.join(" and ")} priced in your quote</span>
        ) : null}
        {!base.hasAmount ? (
          <span className="type-body-sm text-ink-secondary">You receive a written quotation with the scope, price and dates.</span>
        ) : null}
      </div>

      {open ? (
        <a
          href={enquiryHref(slug, chosen)}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 font-medium text-canvas transition-opacity hover:opacity-90"
        >
          Ask about this package <ArrowUpRight className="size-4" aria-hidden />
        </a>
      ) : (
        <p className="type-body text-ink-secondary">This package is not taking enquiries right now.</p>
      )}
    </div>
  );
}

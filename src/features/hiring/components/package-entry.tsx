import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { availabilityLabels, budgetText, durationText, hoursText, isRequestable, workTypes } from "../budget";
import type { HirePackage } from "../types";

/**
 * One Hire Me package as a ledger entry: what it is, how it is arranged, the
 * budget it usually needs and what is done. Presentational and hook-free, so
 * the hire page, the home page and the admin preview render the same thing.
 * The button starts a request; it never takes a payment.
 */
export function PackageEntry({
  pkg,
  index,
  compact = false,
  linkable = true,
  onPage = false,
  className,
}: {
  pkg: HirePackage;
  index?: number;
  compact?: boolean;
  /** False in the admin preview, where the button must not navigate. */
  linkable?: boolean;
  /** On /hire itself: jump to the planner, which picks the package up from the click. */
  onPage?: boolean;
  className?: string;
}) {
  const budget = budgetText(pkg.budget);
  const duration = durationText(pkg.duration);
  const hours = hoursText(pkg.includedHours);
  const open = isRequestable(pkg);
  const href = onPage ? "#request" : `/hire?package=${pkg.slug}#request`;
  const action = (
    <>
      {budget.hasFigure ? "Request this engagement" : "Ask for a proposal"}
      <span className="sr-only">: {pkg.title}</span>
      <ArrowUpRight className="size-4" aria-hidden />
    </>
  );

  return (
    <article className={cn("hire-package", pkg.featured && "is-featured", compact && "is-compact", className)} data-hire-package={pkg.slug} aria-labelledby={`pkg-${pkg.slug}`}>
      <div className="hire-package-head">
        {index !== undefined ? (
          <span className="hire-package-number" aria-hidden>
            {String(index + 1).padStart(2, "0")}
          </span>
        ) : null}
        <p className="type-label text-ink-muted">
          {workTypes[pkg.workType].label} · {pkg.engagement.label}
        </p>
        <h3 id={`pkg-${pkg.slug}`} className="hire-package-title">
          {pkg.title}
        </h3>
        <p className="type-body max-w-[52ch] text-ink-secondary">{pkg.summary}</p>
      </div>

      <dl className="hire-package-terms">
        <div data-budget>
          <dt>Budget</dt>
          <dd>
            <span className="hire-package-figure">{budget.main}</span>
            {budget.detail ? <span className="type-body-sm text-ink-secondary">{budget.detail}</span> : null}
          </dd>
        </div>
        {duration ? (
          <div>
            <dt>Period</dt>
            <dd>{duration}</dd>
          </div>
        ) : null}
        {hours ? (
          <div>
            <dt>Working time</dt>
            <dd>{hours}</dd>
          </div>
        ) : null}
        <div>
          <dt>Availability</dt>
          <dd data-availability={pkg.availability}>{availabilityLabels[pkg.availability]}</dd>
        </div>
      </dl>

      {!compact && pkg.responsibilities.length ? (
        <div className="hire-package-work">
          <p className="type-label text-ink-muted">What I take on</p>
          <ul>
            {pkg.responsibilities.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="hire-package-foot">
        {!compact && pkg.terms ? <p className="type-body-sm max-w-[60ch] text-ink-muted">{pkg.terms}</p> : null}
        {open ? (
          linkable ? (
            onPage ? (
              <a href={href} className="hire-package-action" data-request={pkg.slug}>
                {action}
              </a>
            ) : (
              <Link href={href} className="hire-package-action" data-request={pkg.slug}>
                {action}
              </Link>
            )
          ) : (
            <span className="hire-package-action">{action}</span>
          )
        ) : (
          <p className="type-body-sm text-ink-muted">Not taking new requests for this right now.</p>
        )}
      </div>
    </article>
  );
}

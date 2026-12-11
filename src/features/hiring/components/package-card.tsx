import { ArrowUpRight } from "lucide-react";
import { Badge, ButtonLink } from "@/components/ui";
import { formatBrandCurrency, type BrandIdentity } from "@/features/branding";
import { cn } from "@/lib/utils";
import type { BillingFrequency, HirePackage, PackageAvailability } from "../types";

const billingLabels: Record<BillingFrequency, string> = {
  project: "per project",
  hour: "per hour",
  day: "per day",
  week: "per week",
  month: "per month",
  custom: "",
};

const availabilityLabels: Record<PackageAvailability, string> = {
  open: "Available",
  limited: "Limited availability",
  closed: "Fully booked",
};

/** One hiring package. Every value comes from the package; nothing is assumed. */
export function PackageCard({ pkg, brand }: { pkg: HirePackage; brand: BrandIdentity }) {
  const onRequest = pkg.customInquiry || pkg.price === null;
  const price = onRequest
    ? "Price on request"
    : formatBrandCurrency(brand, pkg.price!, pkg.currency ?? undefined);

  return (
    <article
      className={cn(
        "flex h-full flex-col gap-6 border-t-2 bg-surface p-card",
        pkg.featured ? "border-champagne" : "border-line-strong",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="type-meta text-ink-secondary">{availabilityLabels[pkg.availability]}</p>
        {pkg.featured ? <Badge>Recommended</Badge> : null}
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="type-h3">{pkg.name}</h3>
        <p className="type-body text-ink-secondary">{pkg.description}</p>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-heading text-3xl font-bold tracking-tight">{price}</span>
        {!onRequest && billingLabels[pkg.billing] ? (
          <span className="type-body-sm text-ink-secondary">{billingLabels[pkg.billing]}</span>
        ) : null}
      </p>
      {pkg.duration ? <p className="type-body-sm text-ink-secondary">Duration: {pkg.duration}</p> : null}
      {pkg.deliverables.length ? (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {pkg.deliverables.map((item) => (
            <li key={item} className="type-body-sm py-2.5">
              {item}
            </li>
          ))}
        </ul>
      ) : null}
      {pkg.availability !== "closed" ? (
        <ButtonLink
          href={pkg.inquiryHref}
          variant={pkg.featured ? "accent" : "secondary"}
          className="mt-auto"
          iconRight={<ArrowUpRight className="size-4" aria-hidden />}
        >
          {onRequest ? "Ask about this" : "Choose this"}
          <span className="sr-only">: {pkg.name}</span>
        </ButtonLink>
      ) : null}
    </article>
  );
}

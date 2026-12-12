import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { StaticImage } from "@/components/ui/static-image";
import { mediaFor } from "../media";
import { availabilityText, isOpen, priceText } from "../pricing";
import type { Offering } from "../types";

/**
 * One offering in the catalogue: an editorial row, not a pricing card. The
 * whole row is one link; the price says "custom quote" until one is set.
 */
export function OfferingRow({ offering, locale }: { offering: Offering; locale: string }) {
  const price = priceText(offering.pricing, locale);
  const cover = mediaFor(offering.coverKey);
  const open = isOpen(offering);
  return (
    <Link href={`/products/${offering.slug}`} className="offering-row group" data-offering={offering.slug}>
      <span className="offering-thumb" aria-hidden>
        {cover ? (
          <StaticImage src={cover.image} alt="" fill sizes="(min-width: 1024px) 12rem, 6rem" className="object-cover" />
        ) : (
          <span className="offering-mark">{offering.name.slice(0, 1)}</span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="type-label text-ink-muted">
          {offering.kind === "bundle" ? "Bundle" : (offering.category?.name ?? "Offering")}
          {offering.recommended ? <span className="text-champagne"> · Recommended</span> : null}
        </span>
        <span className="offering-name">{offering.name}</span>
        <span className="type-body text-ink-secondary">{offering.tagline ?? offering.summary}</span>
        {offering.kind === "bundle" && offering.components.length ? (
          <span className="type-body-sm text-ink-muted">
            {offering.components
              .filter((c) => c.inclusion === "included")
              .map((c) => (c.quantity > 1 ? `${c.quantity} × ${c.name.toLowerCase()}` : c.name))
              .join(" + ")}
          </span>
        ) : null}
      </span>
      <span className="offering-price">
        <span className="type-body font-medium">
          {price.main}
          {price.suffix ? <span className="text-ink-secondary"> {price.suffix}</span> : null}
        </span>
        <span className="type-body-sm text-ink-muted">{open ? availabilityText[offering.availability] : "Not available right now"}</span>
      </span>
      <ArrowUpRight aria-hidden className="offering-arrow size-5" />
    </Link>
  );
}

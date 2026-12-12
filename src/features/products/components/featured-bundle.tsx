import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { priceText } from "../pricing";
import type { AudienceStat, Offering } from "../types";

/**
 * The featured bundle on a black stage: its promise in three lines and its
 * parts in order. Figures appear only when the admin has approved them.
 */
export function FeaturedBundle({ bundle, audience, locale }: { bundle: Offering; audience: AudienceStat[]; locale: string }) {
  const lines = (bundle.tagline ?? bundle.name).split(/(?<=\.)\s+/);
  const included = bundle.components.filter((c) => c.inclusion === "included");
  const price = priceText(bundle.pricing, locale);
  return (
    <Section surface="stage" aria-labelledby="featured-bundle" className="featured-bundle overflow-hidden">
      <Container className="flex flex-col gap-[clamp(2.5rem,2rem+3vw,5rem)]">
        <div className="flex flex-col gap-6">
          <p className="type-label text-champagne">Featured package</p>
          <h2 id="featured-bundle" className="bundle-title">
            {lines.map((line, i) => (
              <span key={line} className={i === lines.length - 1 ? "type-editorial block" : "block"}>
                {line}
              </span>
            ))}
          </h2>
          <p className="type-body-lg max-w-[54ch] text-ink-secondary">{bundle.summary}</p>
        </div>

        <ol className="bundle-parts">
          {included.map((part, i) => (
            <li key={part.id} className="bundle-part">
              <span className="type-label text-ink-muted">0{i + 1}</span>
              <span className="bundle-part-name">
                {part.quantity > 1 ? <span className="text-champagne">{part.quantity} × </span> : null}
                {part.name}
              </span>
              {part.description ? <span className="type-body text-ink-secondary">{part.description}</span> : null}
              {part.category === "promotion" && audience.length ? (
                <span className="flex flex-wrap gap-x-6 gap-y-1 pt-2">
                  {audience.map((stat) => (
                    <span key={stat.label} className="type-body-sm text-ink-secondary">
                      <strong className="font-heading text-xl font-bold text-ink">{stat.value}</strong> {stat.label.toLowerCase()}
                    </span>
                  ))}
                </span>
              ) : null}
            </li>
          ))}
        </ol>

        <div className="flex flex-col gap-6 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="type-body text-ink-secondary">
            <span className="font-medium text-ink">{price.main}</span>
            {price.hasAmount ? null : " · a written quotation with scope, price and dates"}
          </p>
          <ButtonLink href={`/products/${bundle.slug}`} size="lg" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
            See the package
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}

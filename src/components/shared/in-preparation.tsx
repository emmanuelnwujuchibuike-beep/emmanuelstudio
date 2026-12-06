import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";
import { primaryCta } from "@/config/navigation";

interface InPreparationProps {
  /** What will live here, in one sentence. */
  children: ReactNode;
  /** Main action; defaults to the site-wide call to action. */
  primary?: { label: string; href: string } | null;
  /** Secondary action; defaults to returning home. */
  secondary?: { label: string; href: string } | null;
}

/**
 * Honest placeholder for sections that later stages build. Uses the real
 * layout and type scale so routes, navigation and metadata can be verified
 * now, without inventing content.
 */
export function InPreparation({
  children,
  primary = primaryCta,
  secondary = { label: "Back to home", href: "/" },
}: InPreparationProps) {
  return (
    <Container className="pb-section">
      <div className="flex flex-col gap-8 border-t border-line pt-10 md:flex-row md:items-end md:justify-between md:gap-16">
        <div className="flex max-w-[52ch] flex-col gap-4">
          <p className="type-label flex items-center gap-2.5 text-ink-muted">
            <span aria-hidden className="size-1.5 rounded-full bg-champagne" />
            In preparation
          </p>
          <p className="type-body text-ink-secondary">{children}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {primary ? (
            <ButtonLink href={primary.href} iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
              {primary.label}
            </ButtonLink>
          ) : null}
          {secondary ? (
            <ButtonLink href={secondary.href} variant="secondary">
              {secondary.label}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </Container>
  );
}

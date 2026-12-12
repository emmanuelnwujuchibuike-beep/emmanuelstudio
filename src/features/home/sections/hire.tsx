import "@/styles/hire.css";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { PackageEntry } from "@/features/hiring/components/package-entry";
import { getActiveHirePackages } from "@/features/hiring/queries";
import { Cadence } from "../visuals/cadence";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/**
 * Ways to hire, each with its working rhythm drawn as a timeline. Published
 * packages appear below (the first three); until there are any, a marked empty state does.
 */
export async function Hire({ settings, content }: HomeSectionProps) {
  const all = await getActiveHirePackages();
  const packages = all.slice(0, 3);
  const { engagements, emptyState } = content.hire;

  return (
    <Section id="hire" aria-labelledby="hire-title" className="hire-stage bg-canvas">
      <Container className="flex flex-col gap-y-[clamp(3rem,2rem+4vw,6rem)]">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <SectionHeading id="hire-title" heading={settings.heading} className="home-display rise lg:col-span-8" />
          <div className="flex flex-col items-start gap-7 lg:col-span-4">
            {settings.description ? <p className="type-body-lg text-ink-secondary">{settings.description}</p> : null}
            {settings.cta ? (
              <ButtonLink
                href={settings.cta.href}
                size="lg"
                variant="accent"
                iconRight={<ArrowUpRight className="size-4" aria-hidden />}
              >
                {settings.cta.label}
              </ButtonLink>
            ) : null}
          </div>
        </div>

        <ul className="border-t border-champagne/50">
          {engagements.map((engagement) => (
            <li
              key={engagement.title}
              className="hire-row grid gap-x-8 gap-y-2 border-b border-line py-5 md:grid-cols-12 md:items-center md:py-6"
            >
              <h3 className="font-heading text-[clamp(1.375rem,1.1rem+1.2vw,2.125rem)] leading-tight font-bold tracking-[-0.02em] md:col-span-5">
                {engagement.title}
              </h3>
              <p className="type-body text-ink-secondary md:col-span-4">{engagement.text}</p>
              <div className="pt-1 md:col-span-3 md:justify-self-end md:pt-0">
                <Cadence kind={engagement.cadence} />
              </div>
            </li>
          ))}
        </ul>

        {packages.length ? (
          <div className="flex flex-col gap-6">
            <ul className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3" data-home-packages>
              {packages.map((pkg) => (
                <li key={pkg.id}>
                  <PackageEntry pkg={pkg} compact />
                </li>
              ))}
            </ul>
            {all.length > packages.length ? (
              <ButtonLink href="/hire#packages" variant="secondary" className="self-start" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
                See all {all.length} ways to hire me
              </ButtonLink>
            ) : null}
          </div>
        ) : (
          <div
            data-empty-state="hire-packages"
            className="flex flex-col gap-6 border border-dashed border-champagne/50 p-card sm:flex-row sm:items-center sm:justify-between sm:p-10"
          >
            <div className="flex flex-col gap-2">
              <h3 className="type-h3">{emptyState.title}</h3>
              <p className="type-body max-w-[52ch] text-ink-secondary">{emptyState.text}</p>
            </div>
            <ButtonLink href="/hire" variant="secondary" className="self-start sm:self-auto">
              Ask for a proposal
            </ButtonLink>
          </div>
        )}
      </Container>
    </Section>
  );
}

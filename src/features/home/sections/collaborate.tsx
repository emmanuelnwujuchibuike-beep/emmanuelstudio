import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/** Two circles overlapping: what each side brings, and what they make. */
export function Collaborate({ settings, content }: HomeSectionProps) {
  const { hiringIs, collaboratingIs, opportunities } = content.collaborate;
  return (
    <Section id="collaborate" surface="indigo" aria-labelledby="collaborate-title" className="overflow-clip">
      <Container className="grid gap-y-14 lg:grid-cols-12 lg:items-center lg:gap-x-8">
        <div className="flex flex-col items-start gap-7 lg:col-span-7">
          <SectionHeading id="collaborate-title" heading={settings.heading} className="rise max-w-[15ch]" />
          {settings.description ? (
            <p className="type-body-lg max-w-[46ch] text-ink-secondary">{settings.description}</p>
          ) : null}
          {settings.cta ? (
            <ButtonLink href={settings.cta.href} size="lg" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
              {settings.cta.label}
            </ButtonLink>
          ) : null}
        </div>

        <div className="lg:col-span-5">
          <svg aria-hidden viewBox="0 0 520 340" className="mx-auto w-full max-w-[34rem] overflow-visible lg:max-w-none">
            <defs>
              <linearGradient id="co-lens" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#b7abff" />
                <stop offset="0.45" stopColor="#8db5ff" />
                <stop offset="1" stopColor="#ebdfc4" />
              </linearGradient>
              <clipPath id="co-clip">
                <circle cx="180" cy="170" r="150" />
              </clipPath>
            </defs>
            <circle className="co-left" cx="180" cy="170" r="150" fill="none" stroke="#b7abff" strokeWidth="1.5" />
            <circle className="co-right" cx="340" cy="170" r="150" fill="none" stroke="#ebdfc4" strokeWidth="1.5" />
            <g clipPath="url(#co-clip)">
              <circle className="co-lens" cx="340" cy="170" r="150" fill="url(#co-lens)" />
            </g>
            <g fontFamily="var(--font-heading)" fontSize="24" fontWeight="300" textAnchor="middle">
              <text x="106" y="178" fill="#f2f0eb">
                You
              </text>
              <text x="414" y="178" fill="#f2f0eb">
                Me
              </text>
              <text x="260" y="178" fill="#121216" fontWeight="700">
                Us
              </text>
            </g>
          </svg>
        </div>

        <dl className="grid gap-x-8 gap-y-6 border-t border-line-strong pt-8 sm:grid-cols-2 lg:col-span-12">
          <div className="flex flex-col gap-2">
            <dt className="type-body-sm text-ink-secondary">When you hire me</dt>
            <dd className="type-h3 max-w-[26ch] text-ink-secondary">{hiringIs}</dd>
          </div>
          <div className="flex flex-col gap-2">
            <dt className="type-body-sm text-violet-soft">When we collaborate</dt>
            <dd className="type-h3 max-w-[30ch]">{collaboratingIs}</dd>
          </div>
        </dl>

        <div className="lg:col-span-12">
          <h3 className="type-body-sm pb-4 text-ink-secondary">Open to</h3>
          <ul className="flex flex-wrap gap-x-[0.6em] gap-y-1 font-heading text-[clamp(1.375rem,1rem+2vw,2.75rem)] leading-tight font-light tracking-[-0.02em]">
            {opportunities.map((item) => (
              <li key={item} className="max-sm:w-full sm:not-last:after:ml-[0.6em] sm:not-last:after:text-violet sm:not-last:after:content-['/']">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}

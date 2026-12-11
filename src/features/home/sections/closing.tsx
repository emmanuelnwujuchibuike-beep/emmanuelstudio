import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { Hem } from "../visuals/hem";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/** A crossroads: four large doors, each to its own page. */
export function Closing({ settings, content }: HomeSectionProps) {
  return (
    <Section id="start" spacing="none" aria-labelledby="closing-title" className="z-1 bg-canvas">
      <Hem id="hem-closing" flip />
      <Container className="pt-section-sm pb-[clamp(2.5rem,2rem+3vw,5rem)]">
        <SectionHeading id="closing-title" heading={settings.heading} className="home-display rise max-w-[12ch]" />
        {settings.description ? (
          <p className="type-body-lg mt-6 max-w-[50ch] text-ink-secondary">{settings.description}</p>
        ) : null}
      </Container>
      <ul className="grid border-t border-line-strong md:grid-cols-2">
        {content.closing.paths.map((path) => (
          <li key={path.cta.href} className="closing-cell border-line-strong">
            <Link
              href={path.cta.href}
              className="closing-door group relative flex h-full flex-col gap-8 px-gutter py-8 md:min-h-[clamp(15rem,20vw,22rem)] md:justify-between md:py-12"
            >
              <span className="flex flex-col gap-2">
                <span className="type-h3">{path.prompt}</span>
                <span className="closing-sub type-body text-ink-secondary">{path.text}</span>
              </span>
              <span className="flex items-end justify-between gap-4 font-heading text-[clamp(2rem,1.4rem+2.8vw,4.25rem)] leading-none font-bold tracking-[-0.04em]">
                {path.cta.label}
                <ArrowUpRight
                  className="size-[0.8em] shrink-0 transition-transform duration-(--duration-base) ease-out group-hover:translate-x-1 group-hover:-translate-y-1"
                  strokeWidth={1.5}
                  aria-hidden
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

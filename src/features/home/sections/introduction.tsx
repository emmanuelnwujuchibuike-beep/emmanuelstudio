import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { Hem } from "../visuals/hem";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/** Ivory sheet laid over the hero: one large statement, then an index. */
export function Introduction({ settings, content }: HomeSectionProps) {
  return (
    <Section surface="light" aria-labelledby="introduction-title" className="z-1">
      <Hem id="hem-introduction" />
      <Container className="grid gap-y-14 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-24">
        <SectionHeading
          id="introduction-title"
          heading={settings.heading}
          className="home-statement rise max-w-[20ch] lg:col-span-12"
        />
        {settings.description ? (
          <p className="type-body-lg rise max-w-[34ch] text-ink-secondary lg:col-span-4">{settings.description}</p>
        ) : null}
        <dl className="border-t border-ink lg:col-span-7 lg:col-start-6">
          {content.introduction.disciplines.map((item) => (
            <div
              key={item.title}
              className="rise grid gap-1.5 border-b border-line-strong py-5 sm:grid-cols-2 sm:items-baseline sm:gap-8"
            >
              <dt className="type-h3">{item.title}</dt>
              <dd className="type-body text-ink-secondary">{item.text}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </Section>
  );
}

import { ArrowUpRight, Check } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { BeforeAfter } from "../visuals/before-after";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/** Existing-product rescue: the one solid champagne section on the page. */
export function Improve({ settings, content }: HomeSectionProps) {
  return (
    <Section id="improve" surface="champagne" aria-labelledby="improve-title">
      <Container className="grid gap-y-12 lg:grid-cols-12 lg:items-center lg:gap-x-12">
        <div className="flex flex-col items-start gap-8 lg:col-span-6 xl:col-span-5">
          <SectionHeading id="improve-title" heading={settings.heading} />
          {settings.description ? <p className="type-body-lg max-w-[44ch]">{settings.description}</p> : null}
          <ul className="grid w-full gap-x-6 sm:grid-cols-2">
            {content.improve.fixes.map((fix) => (
              <li key={fix} className="type-body flex items-start gap-2.5 border-t border-line-strong py-3 font-medium">
                <Check className="mt-1 size-4 shrink-0" aria-hidden />
                {fix}
              </li>
            ))}
          </ul>
          {settings.cta ? (
            <ButtonLink
              href={settings.cta.href}
              size="lg"
              className="max-sm:w-full max-sm:px-5"
              iconRight={<ArrowUpRight className="size-4 shrink-0" aria-hidden />}
            >
              {settings.cta.label}
            </ButtonLink>
          ) : null}
        </div>
        <div className="max-lg:row-start-1 lg:col-span-6 xl:col-span-7">
          <BeforeAfter />
        </div>
      </Container>
    </Section>
  );
}

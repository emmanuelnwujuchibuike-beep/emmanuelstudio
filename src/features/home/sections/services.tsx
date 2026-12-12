import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink, TextLink } from "@/components/ui";
import { getServiceGroups } from "@/features/services/queries";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/**
 * Services as a ledger of situations (Build / Improve / Maintain / Promote / Advise),
 * so visitors who already own something find themselves immediately.
 */
export async function Services({ settings }: HomeSectionProps) {
  const groups = await getServiceGroups();
  return (
    <Section id="services" surface="light" aria-labelledby="services-title">
      <Container>
        <div className="grid gap-8 pb-[clamp(3rem,2rem+4vw,6rem)] lg:grid-cols-12 lg:items-end">
          <SectionHeading id="services-title" heading={settings.heading} className="home-statement rise lg:col-span-8" />
          {settings.description ? (
            <p className="type-body-lg text-ink-secondary lg:col-span-4">{settings.description}</p>
          ) : null}
        </div>

        {groups.map((group) => (
          <div key={group.id} className="grid gap-8 border-t border-ink py-8 lg:grid-cols-12 lg:py-12">
            <div className="flex flex-col gap-4 lg:col-span-5">
              <p className="font-heading text-[clamp(3.25rem,2rem+5vw,7rem)] leading-[0.85] font-light tracking-[-0.05em]">
                {group.verb}
              </p>
              <p className="type-body-lg max-w-[26ch]">{group.situation}</p>
              {group.link ? (
                <TextLink href={group.link.href} className="type-body w-fit py-2">
                  {group.link.label}
                </TextLink>
              ) : null}
            </div>
            <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:col-span-7">
              {group.services.map((service) => (
                <div key={service.slug} className="rise flex flex-col gap-4">
                  <h3 className="type-h3">
                    <Link href={`/services/${service.slug}`} className="inline-flex min-h-11 items-center transition-colors hover:text-champagne">
                      {service.name}
                    </Link>
                  </h3>
                  <ul className="flex flex-col sm:divide-y sm:divide-line">
                    {service.items.map((item) => (
                      <li key={item} className="type-body py-0.5 text-ink-secondary sm:py-2">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ))}

        {settings.cta ? (
          <div className="border-t border-ink pt-10">
            <ButtonLink href={settings.cta.href} size="lg" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
              {settings.cta.label}
            </ButtonLink>
          </div>
        ) : null}
      </Container>
    </Section>
  );
}

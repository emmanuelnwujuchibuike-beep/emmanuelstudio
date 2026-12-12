import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink, TextLink } from "@/components/ui";
import { getFeaturedProducts } from "@/features/products/queries";
import { BuildFigure } from "../visuals/build-figure";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/**
 * A drafting table: the kinds of product set large, with a line drawing of
 * whichever one is pointed at (CSS only; see `.build-*` in home.css).
 * Small screens show each drawing beside its entry instead.
 */
export async function Build({ settings, content }: HomeSectionProps) {
  const { types } = content.build;
  const products = await getFeaturedProducts();

  return (
    <Section id="build" aria-labelledby="build-title" className="drafting bg-canvas-raised">
      <Container className="build grid gap-y-12 lg:grid-cols-12 lg:gap-x-8">
        <div className="flex flex-col gap-8 lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <SectionHeading id="build-title" heading={settings.heading} />
          {settings.description ? <p className="type-body-lg text-ink-secondary">{settings.description}</p> : null}
          <div aria-hidden className="relative hidden aspect-[4/3] max-w-[30rem] lg:block">
            {types.map((type) => (
              <BuildFigure key={type.figure} kind={type.figure} className="build-fig absolute inset-0 size-full" />
            ))}
          </div>
          <div className="hidden flex-wrap gap-3 lg:flex">
            <Actions settings={settings} />
          </div>
        </div>

        <ul className="lg:col-span-7">
          {types.map((type) => (
            <li
              key={type.figure}
              className="build-row grid grid-cols-[1fr_5.5rem] items-center gap-x-5 border-t border-line py-5 last:border-b sm:grid-cols-[1fr_7rem] lg:block lg:py-7"
            >
              <div className="flex flex-col gap-1.5">
                <h3 className="build-name font-heading text-[clamp(1.5rem,1rem+2.5vw,3.5rem)] leading-[1.05] font-bold tracking-[-0.03em]">
                  {type.title}
                </h3>
                <p className="type-body text-ink-secondary">{type.text}</p>
              </div>
              <BuildFigure kind={type.figure} className="build-mini w-full lg:hidden" />
            </li>
          ))}
        </ul>

        {products.length ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-3">
            {products.map((product) => (
              <li key={product.id} className="flex flex-col gap-2 border-t border-champagne pt-4">
                <TextLink href={product.href} variant="arrow" className="type-h3 inline-flex min-h-11 items-center">
                  {product.name}
                </TextLink>
                <p className="type-body text-ink-secondary">{product.description}</p>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap gap-3 lg:hidden">
          <Actions settings={settings} />
        </div>
      </Container>
    </Section>
  );
}

function Actions({ settings }: Pick<HomeSectionProps, "settings">) {
  return (
    <>
      {settings.cta ? (
        <ButtonLink href={settings.cta.href} iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
          {settings.cta.label}
        </ButtonLink>
      ) : null}
      {settings.secondaryCta ? (
        <ButtonLink href={settings.secondaryCta.href} variant="secondary">
          {settings.secondaryCta.label}
        </ButtonLink>
      ) : null}
    </>
  );
}

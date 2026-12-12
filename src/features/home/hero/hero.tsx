import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui";
import { getBrand } from "@/features/branding/server";
import type { HomeSectionProps } from "../sections/types";
import { heroContent } from "./hero-content";
import { HeroWall } from "./hero-wall";

/**
 * Homepage hero: the name, large, beside the 3D picture wall, always dark.
 * It slides up under the transparent header. Below lg the wall sits above the
 * text, so copy never crosses a picture.
 */
export async function Hero({ settings }: Pick<HomeSectionProps, "settings">) {
  const brand = await getBrand();
  const { headline, disciplines } = heroContent;
  const eyebrow = brand.professionalTitle;
  const facts = [brand.tagline, brand.contact.location].filter((v): v is string => Boolean(v));

  return (
    <section aria-labelledby="hero-title" data-surface="dark" className="hero relative isolate overflow-clip">
      {/* Atmosphere: a cool wash behind the object and a warm floor glow. */}
      <div aria-hidden className="hero-atmosphere pointer-events-none absolute inset-0 -z-10" />
      <HeroWall />

      <Container className="grid min-h-[calc(100svh-var(--header-height))] grid-cols-1 content-center gap-y-6 pt-2 pb-[calc(clamp(2.5rem,8vw,7.5rem)+2.5rem)] lg:grid-cols-12 lg:gap-x-8 lg:pt-10">
        <div aria-hidden className="h-[min(16rem,58vw)] lg:hidden" />

        <div className="hero-leave relative z-10 flex flex-col gap-6 lg:col-span-7 lg:gap-6 lg:self-center">
          {eyebrow ? (
            <p className="open-rise type-label flex items-center gap-3 text-ink-muted">
              <span aria-hidden className="h-px w-8 bg-champagne/60" />
              {eyebrow}
            </p>
          ) : null}

          <h1 id="hero-title" className="open-title hero-name">
            {brand.brandName}
          </h1>

          <p className="open-title type-h2 max-w-[24ch] lg:-mt-2 lg:max-w-[21ch] lg:text-[clamp(1.5rem,2vw,2.125rem)]">
            {headline.lead}{" "}
            <span className="type-editorial text-ink-secondary">{headline.accent}</span>{" "}
            <span className="type-editorial text-sheen">{headline.sheen}</span>
          </p>

          <p className="open-rise type-body-lg max-w-[36rem] text-ink-secondary">{brand.shortDescription}</p>

          {/* Every way in, in the first screen: two by two on a phone, one row on wider screens. */}
          <div data-hero-ways="" className="open-rise grid grid-cols-2 gap-3 [--i:1] sm:flex sm:flex-wrap">
            {settings.cta ? (
              <ButtonLink href={settings.cta.href} size="lg" className="px-4 max-sm:h-12 sm:px-7" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
                {settings.cta.label}
              </ButtonLink>
            ) : null}
            {settings.secondaryCta ? (
              <ButtonLink href={settings.secondaryCta.href} size="lg" variant="secondary" className="px-4 max-sm:h-12 sm:px-7">
                {settings.secondaryCta.label}
              </ButtonLink>
            ) : null}
            <ButtonLink href="/hire" size="lg" variant="secondary" className="px-4 max-sm:h-12 sm:px-7" data-pathway="hire">
              Hire me
            </ButtonLink>
            <ButtonLink href="/collaborate" size="lg" variant="secondary" className="px-4 max-sm:h-12 sm:px-7" data-pathway="collaborate">
              Collaborate
            </ButtonLink>
          </div>

          <dl className="open-rise mt-2 grid [--i:2] grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-6 sm:flex sm:flex-wrap sm:gap-x-10 lg:mt-4">
            {facts.map((fact, i) => (
              <div key={fact} className="flex flex-col gap-1.5">
                <dt className="type-meta text-ink-muted">{i === 0 ? "Practice" : "Based in"}</dt>
                <dd className="type-body-sm text-ink">{fact}</dd>
              </div>
            ))}
            <div className="flex flex-col gap-1.5">
              <dt className="type-meta text-ink-muted">Focus</dt>
              <dd className="type-body-sm text-ink">{disciplines.join(" · ")}</dd>
            </div>
          </dl>
        </div>
      </Container>
    </section>
  );
}

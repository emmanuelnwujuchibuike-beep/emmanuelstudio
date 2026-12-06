import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui";
import { getBrand } from "@/features/branding/server";
import { heroContent } from "./hero-content";
import { HeroVisual } from "./hero-visual";

/**
 * Homepage hero: editorial statement + the signature sculpture.
 *
 * Desktop (lg+): text on the left seven columns, sculpture filling the right
 * and bleeding toward the edge. Below lg the sculpture sits above the text in
 * its own square, so copy never overlaps the object.
 */
export async function Hero() {
  const brand = await getBrand();
  const { headline, primaryCta, secondaryCta, disciplines } = heroContent;
  const eyebrow = [brand.brandName, brand.professionalTitle].filter(Boolean).join(" — ");
  const facts = [brand.tagline, brand.contact.location].filter((v): v is string => Boolean(v));

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      {/* Atmosphere: a cool wash behind the object and a warm floor glow. */}
      <div aria-hidden className="hero-atmosphere pointer-events-none absolute inset-0 -z-10" />

      <Container className="grid min-h-[calc(100svh-var(--header-height))] grid-cols-1 content-center gap-y-6 pt-2 pb-12 lg:grid-cols-12 lg:gap-x-8 lg:py-16">
        <div className="relative mx-auto w-full max-w-[19rem] sm:max-w-[26rem] lg:order-2 lg:col-span-5 lg:col-start-8 lg:max-w-none">
          <HeroVisual className="w-full lg:w-[114%] lg:-translate-x-[5%]" />
          <div aria-hidden className="hero-floor pointer-events-none absolute inset-x-[18%] bottom-[13%] h-[9%] lg:inset-x-[10%] -z-10" />
        </div>

        <div className="relative z-10 flex flex-col gap-6 lg:order-1 lg:col-span-7 lg:row-start-1 lg:gap-8 lg:self-center">
          <p className="type-label flex items-center gap-3 text-ink-muted">
            <span aria-hidden className="h-px w-8 bg-champagne/60" />
            {eyebrow}
          </p>

          <h1 id="hero-title" className="hero-title max-w-[19ch]">
            {headline.lead}{" "}
            <span className="type-editorial text-ink-secondary">{headline.accent}</span>{" "}
            <span className="type-editorial text-sheen">{headline.sheen}</span>
          </h1>

          <p className="type-body-lg max-w-[36rem] text-ink-secondary">{brand.shortDescription}</p>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink href={primaryCta.href} size="lg" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
              {primaryCta.label}
            </ButtonLink>
            <ButtonLink href={secondaryCta.href} size="lg" variant="secondary">
              {secondaryCta.label}
            </ButtonLink>
          </div>

          <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-6 sm:flex sm:flex-wrap sm:gap-x-10 lg:mt-4">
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

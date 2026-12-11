import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { StaticImage } from "@/components/ui/static-image";
import { getBrandInitials } from "@/features/branding";
import { getBrand } from "@/features/branding/server";
import poster from "../hero/hero-poster.webp";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/** Personal introduction. Identity comes only from the published brand. */
export async function About({ settings, content }: HomeSectionProps) {
  const brand = await getBrand();
  const { profileImage } = brand.assets;

  return (
    <Section id="about" surface="light" aria-labelledby="about-title">
      <Container className="grid gap-y-12 lg:grid-cols-12 lg:items-center lg:gap-x-8">
        <div className="lg:col-span-5">
          <div className="about-portrait relative mx-auto aspect-[4/5] w-full max-w-[26rem] overflow-hidden bg-black lg:mx-0 lg:max-w-none">
            {profileImage ? (
              <StaticImage
                src={profileImage}
                alt={`Portrait of ${brand.brandName}`}
                fill
                sizes="(min-width: 1024px) 40vw, 26rem"
                className="object-cover"
              />
            ) : (
              <div aria-hidden data-portrait-fallback="">
                <StaticImage
                  src={poster}
                  alt=""
                  sizes="(min-width: 1024px) 60vw, 40rem"
                  className="absolute top-1/2 left-1/2 w-[165%] max-w-none -translate-x-[38%] -translate-y-[46%] opacity-80"
                />
                <span className="absolute bottom-0 left-0 p-card font-heading text-[clamp(5rem,3rem+7vw,9rem)] leading-[0.75] font-bold tracking-[-0.06em] text-white">
                  {getBrandInitials(brand)}
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-start gap-8 lg:col-span-6 lg:col-start-7">
          <SectionHeading id="about-title" heading={settings.heading} className="rise" />
          <div className="flex flex-col gap-1">
            <p className="type-h3">{brand.brandName}</p>
            {brand.professionalTitle ? <p className="type-body text-ink-secondary">{brand.professionalTitle}</p> : null}
          </div>
          <p className="type-body-lg max-w-[50ch]">
            {settings.description ?? brand.aboutDescription ?? brand.shortDescription}
          </p>
          <div className="w-full">
            <h3 className="type-body-sm pb-3 text-ink-secondary">Areas of expertise</h3>
            <ul className="flex flex-wrap gap-2">
              {content.about.expertise.map((item) => (
                <li key={item} className="type-body-sm rounded-full border border-line-strong px-4 py-2">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          {settings.cta ? (
            <ButtonLink href={settings.cta.href} size="lg" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
              {settings.cta.label}
            </ButtonLink>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

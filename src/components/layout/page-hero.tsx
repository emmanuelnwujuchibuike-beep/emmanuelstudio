import "@/styles/page-hero.css";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Container } from "./container";
import { Eyebrow } from "./section";
import { heroSrc as src, type HeroArt } from "./page-hero-art";

export type { HeroArt };

interface PageHeroProps {
  art: HeroArt;
  eyebrow: string;
  index?: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  className?: string;
}

const url = (art: HeroArt, mood: "day" | "night", w: number) => `url(${src(art, mood, w)})`;

/**
 * The opening of a pathway page, in the Hushless storefront's style: a
 * Blender-rendered concrete wall with one object on it, the page's <h1> set
 * large to its left. Night render in the dark theme, day render in the light
 * one; as CSS backgrounds, so a visitor downloads only the one they see.
 * next.config.ts sends a Link header so the picture starts with the page.
 * Below lg the picture becomes a band above the text.
 */
export function PageHero({ art, eyebrow, index, title, lead, children, className }: PageHeroProps) {
  const vars = {
    "--hero-night": url(art, "night", 1920),
    "--hero-night-md": url(art, "night", 1280),
    "--hero-night-sm": url(art, "night", 900),
    "--hero-day": url(art, "day", 1920),
    "--hero-day-md": url(art, "day", 1280),
    "--hero-day-sm": url(art, "day", 900),
  } as CSSProperties;

  return (
    <section className={cn("page-hero", className)} data-hero-art={art} style={vars}>
      <div className="page-hero-art" aria-hidden />
      <Container className="page-hero-body">
        <Eyebrow index={index}>{eyebrow}</Eyebrow>
        <h1 className="page-hero-title">{title}</h1>
        {lead ? <p className="type-body-lg max-w-[50ch] text-ink-secondary">{lead}</p> : null}
        {children}
      </Container>
    </section>
  );
}

/**
 * The pathway pages' rendered rooms (scripts/art/pathways.py → public/media/heroes),
 * shared by PageHero and next.config.ts. Plain data: no imports.
 */
export type HeroArt = "hire" | "collaborate" | "products" | "services" | "improve" | "start" | "work" | "about" | "contact" | "legal";
export type HeroMood = "day" | "night";

/** Which page opens on which room. */
export const heroPages: Record<string, HeroArt> = {
  "/hire": "hire",
  "/collaborate": "collaborate",
  "/products": "products",
  "/services": "services",
  "/improve": "improve",
  "/start-a-project": "start",
  "/track": "start",
  "/work": "work",
  "/about": "about",
  "/contact": "contact",
  "/privacy": "legal",
  "/terms": "legal",
};

export const heroSrc = (art: HeroArt, mood: HeroMood, w: number) => `/media/heroes/${art}-${mood}-${w}.webp`;

/** Widths and the screens that use them: the same breakpoints as page-hero.css. */
export const heroSizes = [
  [900, "(max-width: 47.99rem)"],
  [1280, "(min-width: 48rem) and (max-width: 89.99rem)"],
  [1920, "(min-width: 90rem)"],
] as const;

/**
 * A Link header that starts the hero picture with the page itself. Sent only on
 * the document, so prefetching a page never downloads its picture. Light or dark
 * follows the system setting, as the site's "auto" theme does.
 */
export function heroPreloadHeader(art: HeroArt): string {
  return heroSizes
    .flatMap(([w, media]) =>
      (["night", "day"] as const).map(
        (mood) =>
          `<${heroSrc(art, mood, w)}>; rel=preload; as=image; type="image/webp"; fetchpriority=high; media="${media} and (prefers-color-scheme: ${mood === "night" ? "dark" : "light"})"`,
      ),
    )
    .join(", ");
}

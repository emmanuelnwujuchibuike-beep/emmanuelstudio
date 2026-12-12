import type { StaticImageData } from "next/image";

/** Built-in artwork used while a project has no image of its own. */
export type ProjectArt = "storefront" | "dashboard" | "mobile";

/** What the visitor must be told about where a project came from. */
export type Classification = "demonstration" | "commissioned" | "own-product";
export type ProjectStatus = "published" | "draft";
export type Visibility = "public" | "hidden";

/** A filter. Adding one to a list is all a new category needs. */
export interface Category {
  id: string;
  label: string;
  /** Kept in the small filter buttons even with nothing in it yet. */
  always?: boolean;
}

export interface MediaImage {
  src: StaticImageData | string;
  /** Empty when the image only repeats what the text beside it says. */
  alt: string;
}

export interface ProjectVideo {
  id: string;
  /** Names the cut, e.g. "Widescreen". */
  label: string;
  /** First match plays: list the small-screen file first, with its `media`. */
  sources: { src: string; type: string; media?: string }[];
  poster: MediaImage;
  /** Short silent loop for the card (H.264, plays anywhere), or null. */
  preview: string | null;
  /** Better versions of the preview, best first; the browser takes the first it can play. */
  previewSources?: { src: string; type: string }[];
  width: number;
  height: number;
  seconds: number | null;
  /** Frames a second, when known (shown in the delivery details). */
  fps?: number | null;
  /** What happens in it, for anyone who can't see or hear it. */
  description: string | null;
}

/** Long-form story. Only verified facts; anything null or empty is not shown. */
export interface ProjectStory {
  overview: string | null;
  purpose: string | null;
  contribution: string | null;
  direction: string | null;
  process: { title: string; text: string }[];
  result: string | null;
  gallery: MediaImage[];
}

/** How a film was made, for motion graphics case studies. Empty parts are not shown. */
export interface FilmStory {
  concept: string | null;
  /** Lines from the script, as they appear on screen. */
  script: string[];
  /** Visual direction, 3D and animation techniques. */
  techniques: string | null;
  typography: string | null;
  sound: string | null;
}

/** A website or app screen, shown in a desktop or phone frame. */
export interface Screen {
  image: MediaImage & { width: number; height: number };
  device: "desktop" | "mobile";
  caption: string | null;
}

/**
 * The project's real, public website. Opens in a new tab. It is shown inside
 * the page only when `embed` is on, its host is approved (preview.ts) and the
 * site itself allows framing; otherwise the screens are shown instead.
 */
export interface LivePreview {
  url: string;
  /** The destination as visitors will read it, e.g. "frenzsave.com". */
  label: string;
  /** An administrator asked to show it inside the page. */
  embed: boolean;
}

/**
 * A portfolio project. Every page and card depends on this shape alone, so
 * where it comes from (code today, the database as later stages arrive) can
 * change without touching the interface.
 */
export interface Project {
  id: string;
  slug: string;
  title: string;
  description: string;
  /** Portfolio filter it belongs to (`portfolioCategories`). */
  category: string;
  /** Motion graphics filters it belongs to (`motionCategories`). */
  motionCategories: string[];
  /** Project type as shown on the card, e.g. "Business application". */
  kind: string;
  classification: Classification;
  status: ProjectStatus;
  visibility: Visibility;
  year: number | null;
  tools: string[];
  /** Position in the featured order, or null when not featured. */
  featuredOrder: number | null;
  /** Position on the homepage, or null when not shown there. */
  homepageOrder: number | null;
  cover: { type: "image"; image: MediaImage } | { type: "art"; art: ProjectArt };
  videos: ProjectVideo[];
  story: ProjectStory | null;
  /** Motion graphics only. */
  film?: FilmStory | null;
  /** Websites and apps: what it does, one line each. */
  features?: { title: string; text: string }[];
  screens?: Screen[];
  preview?: LivePreview | null;
  /** Chosen related projects, by slug; otherwise the same category is used. */
  relatedSlugs?: string[];
  /** Share image overrides the cover in link previews (admin-managed projects). */
  seo?: { title?: string; description?: string; image?: StaticImageData | string };
}

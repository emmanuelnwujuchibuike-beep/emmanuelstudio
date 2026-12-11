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
  /** Short silent loop for hovering, or null. */
  preview: string | null;
  width: number;
  height: number;
  seconds: number | null;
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
}

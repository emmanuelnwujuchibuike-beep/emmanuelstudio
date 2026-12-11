/**
 * Homepage content model. The public page renders only this shape, so
 * Part 12 can store it in the database and edit it in the admin without
 * touching the sections. Global identity (name, title, bio, images) is NOT
 * here: it always comes from the brand service.
 */
export const homeSectionIds = [
  "hero",
  "introduction",
  "work",
  "build",
  "services",
  "hire",
  "collaborate",
  "improve",
  "process",
  "about",
  "closing",
] as const;

export type HomeSectionId = (typeof homeSectionIds)[number];

export interface Cta {
  label: string;
  href: string;
}

/** The fields every section shares, and that an administrator can edit. */
export interface HomeSectionSettings {
  id: HomeSectionId;
  visible: boolean;
  order: number;
  /** `accent` is set in the lighter weight after `text`. */
  heading: { text: string; accent: string | null };
  description: string | null;
  cta: Cta | null;
  secondaryCta: Cta | null;
}

export interface TitledText {
  title: string;
  text: string;
}

export type BuildFigure = "website" | "application" | "saas" | "commerce" | "business" | "tool" | "prototype";

/** Shape of the working rhythm drawn beside an engagement type. */
export type Cadence = "project" | "month" | "week" | "hour" | "ongoing" | "custom";

export interface HomepageContent {
  sections: HomeSectionSettings[];
  introduction: { disciplines: TitledText[] };
  build: { types: (TitledText & { figure: BuildFigure })[] };
  hire: { engagements: (TitledText & { cadence: Cadence })[]; emptyState: TitledText };
  collaborate: { hiringIs: string; collaboratingIs: string; opportunities: string[] };
  improve: { fixes: string[] };
  process: { steps: TitledText[] };
  about: { expertise: string[] };
  closing: { paths: { prompt: string; text: string; cta: Cta }[] };
}

/** A stored, partial edit of one section (what Part 12 saves). */
export type HomeSectionOverride = Pick<HomeSectionSettings, "id"> & Partial<Omit<HomeSectionSettings, "id">>;

/** Everything Part 12 may store. Anything missing falls back to defaults. */
export interface HomepageOverrides {
  sections?: HomeSectionOverride[];
  content?: Partial<Omit<HomepageContent, "sections">>;
}

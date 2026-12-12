import type { Category, Classification } from "./types";

/** Portfolio filters, in display order. Later stages may load these instead. */
export const portfolioCategories: readonly Category[] = [
  { id: "websites", label: "Websites" },
  { id: "web-applications", label: "Web applications" },
  { id: "saas", label: "SaaS products", always: true },
  { id: "native-apps", label: "Native apps", always: true },
  { id: "motion-graphics", label: "Commercial motion graphics" },
];

export const MOTION = "motion-graphics";

/**
 * The nine motion graphics categories, worded exactly as the owner's brief
 * (docs/MOTION_GRAPHICS.md). The only list of them: the homepage, the
 * portfolio and the admin all read this one.
 */
export const motionCategories = [
  { id: "commercial-promos", label: "Commercial promotional videos" },
  { id: "saas-promos", label: "SaaS product promotional videos" },
  { id: "website-app-promos", label: "Website and application promotional videos" },
  { id: "ui-ux-animation", label: "UI/UX animation and interface demonstrations" },
  { id: "product-features", label: "Product feature videos" },
  { id: "explainers", label: "Explainer videos" },
  { id: "brand-ads", label: "Brand advertisements" },
  { id: "launch-videos", label: "App launch and product launch videos" },
  { id: "custom-motion", label: "Custom motion graphics" },
] as const satisfies readonly Category[];

export type MotionCategoryId = (typeof motionCategories)[number]["id"];

export const motionLabel = (id: MotionCategoryId) => motionCategories.find((c) => c.id === id)!.label;

export const classificationLabels: Record<Classification, string> = {
  demonstration: "Demonstration",
  commissioned: "Commissioned work",
  "own-product": "Made for my own product",
};

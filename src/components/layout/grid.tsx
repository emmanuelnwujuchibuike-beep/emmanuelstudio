import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/utils";

/**
 * Responsive grid presets. Mobile-first: everything is one column on small
 * phones and gains columns at the shared breakpoints (sm 640 · md 768 ·
 * lg 1024 · xl 1280 · 2xl 1536 · 3xl 1920). Gaps use the fluid spacing
 * tokens, so density scales with the viewport rather than jumping.
 *
 *   cards     1 → 2 (sm) → 3 (lg)        services, products, testimonials
 *   showcase  1 → 2 (md)                  project tiles, case-study pairs
 *   dense     2 → 3 (md) → 4 (lg)         logos, stats, small items
 *   pricing   1 → 2 (md) → 3 (xl)         pricing tiers
 *   editorial 12-column at lg; children place themselves with lg:col-span-*
 */
const layouts = {
  cards: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  showcase: "grid-cols-1 md:grid-cols-2",
  dense: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  pricing: "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
  editorial: "grid-cols-1 lg:grid-cols-12",
} as const;

const gaps = {
  tight: "gap-stack",
  default: "gap-component",
  loose: "gap-x-component gap-y-[calc(var(--spacing-component)*2.5)]",
} as const;

interface GridProps extends ComponentProps<"div"> {
  as?: ElementType;
  layout?: keyof typeof layouts;
  gap?: keyof typeof gaps;
}

export function Grid({ as: Tag = "div", layout = "cards", gap = "default", className, ...props }: GridProps) {
  return <Tag className={cn("grid", layouts[layout], gaps[gap], className)} {...props} />;
}

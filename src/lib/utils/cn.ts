import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge needs to know about the custom typography utilities so that
 * e.g. `cn("type-body", "type-h3")` resolves to the last one.
 */
const twMerge = extendTailwindMerge<"typography">({
  extend: {
    classGroups: {
      typography: [
        {
          type: [
            "display",
            "editorial",
            "h1",
            "h2",
            "h3",
            "body-lg",
            "body",
            "body-sm",
            "label",
            "nav",
            "meta",
          ],
        },
      ],
    },
  },
});

/** Compose class names, resolving Tailwind conflicts (last wins). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

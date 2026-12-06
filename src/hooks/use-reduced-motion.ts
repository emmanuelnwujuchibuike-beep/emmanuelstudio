"use client";

import { useMediaQuery } from "./use-media-query";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * True when the visitor prefers reduced motion. Defaults to `true` on the
 * server so nothing animates before the real preference is known.
 */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION_QUERY, true);
}

"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

/**
 * Framer Motion foundation.
 * - LazyMotion + `m.*` components keep the initial bundle small; animation
 *   features load asynchronously. `strict` forbids the heavy `motion.*` API.
 * - reducedMotion="user" disables transform animations for visitors who
 *   prefer reduced motion.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

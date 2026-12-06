import { motion } from "@/config/design-tokens";

/**
 * Reveal presets shared by GSAP and Framer Motion. Values are "from" states;
 * elements always animate *to* their natural position and full opacity.
 */
export type RevealPreset = "fade-up" | "fade" | "rise" | "mask-up";

export const revealFrom: Record<RevealPreset, Record<string, number | string>> = {
  "fade-up": { autoAlpha: 0, y: motion.revealDistance },
  fade: { autoAlpha: 0 },
  rise: { autoAlpha: 0, y: motion.revealDistance * 2, scale: 0.98 },
  "mask-up": { clipPath: "inset(100% 0% 0% 0%)", y: motion.revealDistance / 2 },
};


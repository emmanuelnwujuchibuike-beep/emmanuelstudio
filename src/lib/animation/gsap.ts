"use client";

/**
 * Single GSAP entry point. Import gsap / ScrollTrigger / useGSAP from here —
 * never directly from "gsap" — so plugins are registered exactly once and
 * only in client bundles that actually animate.
 *
 * CONVENTIONS
 * 1. Always animate inside `useGSAP(() => {...}, { scope: ref })`. It wraps
 *    the callback in gsap.context() and reverts every tween/ScrollTrigger
 *    on unmount (also when Next hides a route via <Activity>).
 * 2. Scope selectors to the component ref — never query the whole document.
 * 3. Animate only `transform` and `opacity` (plus `clip-path` for masks).
 *    Never width/height/top/left — they cause layout and hurt CLS/INP.
 * 4. Check reduced motion with `gsap.matchMedia()` (see MOTION_CONDITIONS)
 *    so animations are created only when motion is allowed.
 * 5. Event handlers that create tweens must use `contextSafe` from useGSAP.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { motion } from "@/config/design-tokens";

let registered = false;

function register() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  gsap.defaults({
    duration: motion.duration.slow,
    ease: motion.gsapEase.out,
  });
  // Mobile address-bar show/hide resizes the viewport; don't refresh on it.
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

register();

/** Conditions for gsap.matchMedia(). */
export const MOTION_CONDITIONS = {
  motionOk: "(prefers-reduced-motion: no-preference)",
  reduceMotion: "(prefers-reduced-motion: reduce)",
} as const;

export { gsap, ScrollTrigger, useGSAP };

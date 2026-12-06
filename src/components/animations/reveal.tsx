"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, MOTION_CONDITIONS, useGSAP } from "@/lib/animation/gsap";
import { revealFrom, type RevealPreset } from "@/lib/animation/presets";
import { motion } from "@/config/design-tokens";

interface RevealProps {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  preset?: RevealPreset;
  /** Animate direct children one after another instead of the wrapper. */
  stagger?: boolean | number;
  delay?: number;
  /** ScrollTrigger start position. */
  start?: string;
}

/**
 * Scroll-triggered reveal.
 *
 * - Content is fully visible in server HTML; the hidden "from" state is
 *   applied only after hydration and only when motion is allowed. Without
 *   JS, or with reduced motion, content simply shows.
 * - Intended for below-the-fold content. Above-the-fold/LCP content should
 *   not be hidden behind JS — use a CSS entrance instead.
 * - Plays once; ScrollTrigger and tweens are reverted on unmount.
 */
export function Reveal({
  children,
  as: Tag = "div",
  className,
  preset = "fade-up",
  stagger = false,
  delay = 0,
  start = "top 85%",
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const targets = stagger ? Array.from(el.children) : [el];
      if (targets.length === 0) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_CONDITIONS.motionOk, () => {
        gsap.from(targets, {
          ...revealFrom[preset],
          delay,
          duration: motion.duration.slow,
          ease: motion.gsapEase.out,
          stagger: stagger === true ? motion.stagger : stagger || 0,
          clearProps: "transform,opacity,visibility,clipPath",
          scrollTrigger: { trigger: el, start, once: true },
        });
      });
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}

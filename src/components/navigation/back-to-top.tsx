"use client";

import { ArrowUp } from "lucide-react";

/**
 * Appears after one screen of scrolling (`html[data-scrolled-far]`, set by
 * ScrollState — visibility is pure CSS). Scrolls to the top, smoothly unless
 * the visitor prefers reduced motion, then moves keyboard focus to the main
 * content so screen-reader and keyboard users land in the same place.
 */
export function BackToTop() {
  function handleClick() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={
        "pointer-events-auto inline-flex size-11 items-center justify-center rounded-full border border-line-strong bg-canvas/85 text-ink-secondary shadow-md backdrop-blur-md " +
        "translate-y-3 opacity-0 invisible transition-[opacity,translate,visibility,color,border-color] duration-(--duration-base) ease-out " +
        "hover:border-ink-muted hover:text-ink in-data-scrolled-far:visible in-data-scrolled-far:translate-y-0 in-data-scrolled-far:opacity-100"
      }
    >
      <ArrowUp className="size-4" strokeWidth={1.75} aria-hidden />
      <span className="sr-only">Back to top</span>
    </button>
  );
}

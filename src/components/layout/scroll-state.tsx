"use client";

import { useEffect, useRef } from "react";

/**
 * Publishes the page's scroll position as two attributes on <html>, so any
 * component can react with CSS alone (no re-renders, no scroll listeners):
 *
 *   data-scrolled      — scrolled past the top (header gains its surface)
 *   data-scrolled-far  — scrolled past one screen (back-to-top appears)
 *
 * Uses IntersectionObserver on two invisible sentinels at the top of the
 * document, which the browser evaluates off the main thread.
 * Tailwind usage: `in-data-scrolled:bg-…`, `in-data-scrolled-far:opacity-100`.
 */
export function ScrollState() {
  const nearRef = useRef<HTMLDivElement>(null);
  const farRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const pairs: [HTMLElement | null, string][] = [
      [nearRef.current, "scrolled"],
      [farRef.current, "scrolledFar"],
    ];
    const observers = pairs.flatMap(([el, key]) => {
      if (!el) return [];
      const observer = new IntersectionObserver(([entry]) => {
        if (entry?.isIntersecting) delete root.dataset[key];
        else root.dataset[key] = "";
      });
      observer.observe(el);
      return [observer];
    });
    return () => {
      for (const observer of observers) observer.disconnect();
      delete root.dataset.scrolled;
      delete root.dataset.scrolledFar;
    };
  }, []);

  return (
    <>
      <div ref={nearRef} aria-hidden className="pointer-events-none absolute top-0 left-0 h-6 w-px" />
      <div ref={farRef} aria-hidden className="pointer-events-none absolute top-0 left-0 h-svh w-px" />
    </>
  );
}

"use client";

import { useEffect } from "react";

/**
 * Smooth scrolling for same-page anchor links only (e.g. "#process").
 *
 * Why not `html { scroll-behavior: smooth }`: in Next.js 16 that also
 * animates Back/Forward scroll restoration, so returning to a page visibly
 * glides down from the top. Scoping smoothness to anchor clicks keeps route
 * changes and history restoration instant.
 *
 * One delegated click listener (no scroll listeners). Respects reduced
 * motion, lands below the sticky header (scroll-padding-top), updates the
 * URL hash and moves keyboard focus to the target for accessibility.
 */
export function AnchorScroll() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href*='#']");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return;

      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;

      const id = decodeURIComponent(url.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;

      event.preventDefault();
      // Stop Next's <Link> handler from also scrolling (it listens on the link).
      event.stopImmediatePropagation();

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (url.hash !== window.location.hash) window.history.pushState(window.history.state, "", url.hash);
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });

      if (!target.matches("a, button, input, select, textarea, [tabindex]")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }

    // Capture phase: runs before Next's <Link> click handling.
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}

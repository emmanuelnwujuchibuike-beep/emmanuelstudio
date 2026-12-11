"use client";

import { useEffect, useRef } from "react";

/**
 * Plays a short silent loop over a project's cover while a mouse rests on
 * the card. Downloads nothing until then, and never for touch, reduced
 * motion or a visitor saving data.
 */
export function HoverPreview({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    // The card's link covers the picture, so the pointer is watched from the card.
    const card = video?.closest("article");
    if (!video || !card) return;

    const enter = (event: PointerEvent) => {
      const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (event.pointerType !== "mouse" || saving || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (!video.getAttribute("src")) video.src = src;
      // Rejected when the pointer leaves first, or if the file is missing: the cover stays.
      video.play().then(
        () => video.setAttribute("data-on", ""),
        () => {},
      );
    };
    const leave = () => {
      video.pause();
      video.removeAttribute("data-on");
    };
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    return () => {
      leave();
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
    };
  }, [src]);

  return (
    <video
      ref={ref}
      aria-hidden
      tabIndex={-1}
      muted
      loop
      playsInline
      preload="none"
      className="hover-preview pointer-events-none absolute inset-0 size-full object-cover"
    />
  );
}

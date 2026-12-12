"use client";

import { useEffect, useRef } from "react";

/**
 * Plays a short silent loop over a project's cover while the card is in the
 * middle of the screen, on any device, or while a mouse rests on it.
 * Downloads nothing until then, and never for reduced motion or a visitor
 * saving data.
 */
export function HoverPreview({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    // The card's link covers the picture, so the pointer is watched from the card.
    const card = video?.closest("article");
    if (!video || !card) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let seen = false;
    let hovered = false;
    const play = () => {
      if (!video.getAttribute("src")) video.src = src;
      // Rejected when it is paused again first, or if the file is missing: the cover stays.
      video.play().then(
        () => video.setAttribute("data-on", ""),
        () => {},
      );
    };
    const update = () => {
      if (seen || hovered) play();
      else {
        video.pause();
        video.removeAttribute("data-on");
      }
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      hovered = true;
      update();
    };
    const leave = () => {
      hovered = false;
      update();
    };
    // The middle 40% of the screen: a card plays while it passes through.
    const observer = new IntersectionObserver(
      (entries) => {
        seen = entries.at(-1)!.isIntersecting;
        update();
      },
      { rootMargin: "-30% 0px -30% 0px" },
    );
    observer.observe(card);
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
      video.pause();
    };
  }, [src]);

  return (
    <video
      ref={(node) => {
        // React leaves out the muted attribute; some phones only autoplay with it.
        node?.setAttribute("muted", "");
        ref.current = node;
      }}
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

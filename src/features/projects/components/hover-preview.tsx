"use client";

import { useEffect, useRef } from "react";

interface Source {
  src: string;
  type: string;
}

/** One card's preview, as the page-wide chooser sees it. */
interface Entry {
  card: HTMLElement;
  /** In the middle band of the screen. */
  seen: boolean;
  /** Under the mouse. */
  hovered: boolean;
  play(): void;
  stop(): void;
}

// ---- One preview at a time, page-wide ---------------------------------------
const entries = new Set<Entry>();
let frame = 0;

/** A full film is playing: previews keep still so two things never move at once. */
const filmPlaying = () => [...document.querySelectorAll<HTMLVideoElement>("[data-player] video")].some((v) => !v.paused);

/** Plays the hovered card, else the one nearest the middle of the screen; pauses every other. */
function choose() {
  frame = 0;
  let winner: Entry | null = null;
  if (!filmPlaying()) {
    winner = [...entries].find((e) => e.hovered) ?? null;
    if (!winner) {
      let best = Infinity;
      const middle = innerHeight / 2;
      for (const e of entries) {
        if (!e.seen) continue;
        const r = e.card.getBoundingClientRect();
        const off = Math.abs(r.top + r.height / 2 - middle);
        if (off < best) [best, winner] = [off, e];
      }
    }
  }
  for (const e of entries) (e === winner ? e.play : e.stop)();
}
const schedule = () => {
  if (!frame) frame = requestAnimationFrame(choose);
};
/** Films announce when they start and stop (see VideoPlayer). */
export const FILM_EVENT = "film-playback";

/**
 * Plays a short silent loop over a project's cover while the card is the
 * one nearest the middle of the screen, on any device, or while a mouse
 * rests on it. Only one plays at a time, and none while a film plays.
 * Downloads nothing until then, and never for reduced motion or a visitor
 * saving data. Takes the best format the browser can play.
 */
export function HoverPreview({ src, sources = [] }: { src: string; sources?: Source[] }) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = ref.current;
    // The card's link covers the picture, so the pointer is watched from the card.
    const card = video?.closest("article");
    if (!video || !card) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const entry: Entry = {
      card,
      seen: false,
      hovered: false,
      play() {
        if (!video.getAttribute("src")) video.src = sources.find((s) => video.canPlayType(s.type))?.src ?? src;
        if (!video.paused) return;
        // Rejected when it is paused again first, or if the file is missing: the cover stays.
        video.play().then(
          () => video.setAttribute("data-on", ""),
          () => {},
        );
      },
      stop() {
        if (!video.paused) video.pause();
        video.removeAttribute("data-on");
      },
    };
    entries.add(entry);
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      entry.hovered = true;
      schedule();
    };
    const leave = () => {
      entry.hovered = false;
      schedule();
    };
    // Candidates: cards crossing the middle 40% of the screen.
    const observer = new IntersectionObserver(
      (list) => {
        entry.seen = list.at(-1)!.isIntersecting;
        schedule();
      },
      { rootMargin: "-30% 0px -30% 0px" },
    );
    observer.observe(card);
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    if (entries.size === 1) {
      addEventListener("scroll", schedule, { passive: true });
      addEventListener(FILM_EVENT, schedule);
    }
    return () => {
      observer.disconnect();
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
      entry.stop();
      entries.delete(entry);
      if (!entries.size) {
        removeEventListener("scroll", schedule);
        removeEventListener(FILM_EVENT, schedule);
      }
    };
    // The sources come from the server and never change for a card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

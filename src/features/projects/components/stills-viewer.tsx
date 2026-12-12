"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

type Img = ImgHTMLAttributes<HTMLImageElement>;
export interface Still {
  /** The small picture beside the film. */
  thumb: Img;
  /** The same picture, sized for the whole screen. */
  full: Img;
  alt: string;
  /** Shown under the picture in the grid, and over it when open. */
  caption?: string | null;
}

/**
 * The pictures beside a film. Each opens over the whole screen (the native
 * <dialog>: focus stays inside, Escape closes). Tap the picture or swipe
 * down to close; swipe sideways or use the arrow keys to move between them.
 * Arrow buttons show only for a mouse. The large picture loads only when opened.
 * A Close button appears only for keyboard users (tapping closes it already).
 *
 * `beside`: three thumbnails beside a film. `grid`: a project's gallery.
 */
export function StillsViewer({ stills, title, layout = "beside" }: { stills: Still[]; title: string; layout?: "beside" | "grid" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const [open, setOpen] = useState<number | null>(null);
  const count = stills.length;
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + count) % count));

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open !== null && !element.open) element.showModal();
    if (open === null && element.open) element.close();
  }, [open]);

  const still = open === null ? null : stills[open]!;
  return (
    <>
      {layout === "grid" ? (
        <ul className="gallery-grid" data-gallery>
          {stills.map((s, i) => (
            <li key={i} className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setOpen(i)}
                className="still-thumb relative aspect-[16/10] cursor-zoom-in overflow-hidden rounded-sm bg-surface"
              >
                {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt is in the props */}
                <img {...s.thumb} />
                <span className="sr-only">
                  Open picture {i + 1} of {count}
                  {s.alt ? `: ${s.alt}` : ""}
                </span>
              </button>
              {s.caption ? <p className="type-body-sm text-ink-secondary">{s.caption}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-1 lg:grid-rows-3">
          {stills.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setOpen(i)}
              className="still-thumb relative aspect-[4/3] cursor-zoom-in overflow-hidden rounded-sm bg-surface lg:aspect-auto"
            >
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt is in the props */}
              <img {...s.thumb} />
              <span className="sr-only">
                Open picture {i + 1} of {count}
                {s.alt ? `: ${s.alt}` : ""}
              </span>
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        aria-label={`${title}: pictures. Tap or press Escape to close.`}
        onClose={() => setOpen(null)}
        onPointerDown={(event) => {
          press.current = { x: event.clientX, y: event.clientY };
          swiped.current = false;
        }}
        onPointerUp={(event) => {
          const start = press.current;
          press.current = null;
          if (!start) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
            swiped.current = true;
            step(dx < 0 ? 1 : -1);
          } else if (dy > 80) {
            swiped.current = true;
            setOpen(null);
          }
        }}
        onClick={(event) => {
          // A tap anywhere but an arrow closes it; the end of a swipe does not.
          if (swiped.current || (event.target as HTMLElement).closest("button")) return;
          setOpen(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
        className="stills-viewer m-0 h-dvh max-h-none w-screen max-w-none cursor-zoom-out touch-none bg-black p-0 text-[#f2f0eb] outline-none backdrop:bg-black"
      >
        {still ? (
          <div className="relative size-full">
            <button type="button" onClick={() => setOpen(null)} className="viewer-close">
              Close
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt is in the props */}
            <img key={open} {...still.full} className="absolute inset-0 size-full object-contain" />
            <p className="viewer-caption type-body-sm absolute inset-x-0 bottom-0 px-6 pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-[#e4e0d8]">
              {still.caption ?? still.alt ? `${still.caption ?? still.alt} · ` : ""}
              {open! + 1} / {count}
            </p>
            {count > 1 ? (
              <>
                <button type="button" onClick={() => step(-1)} className="viewer-button left-[clamp(0.5rem,2vw,1.5rem)]">
                  <ChevronLeft className="size-5" aria-hidden />
                  <span className="sr-only">Previous picture</span>
                </button>
                <button type="button" onClick={() => step(1)} className="viewer-button right-[clamp(0.5rem,2vw,1.5rem)]">
                  <ChevronRight className="size-5" aria-hidden />
                  <span className="sr-only">Next picture</span>
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}

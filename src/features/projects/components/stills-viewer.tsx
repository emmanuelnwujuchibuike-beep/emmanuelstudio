"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

type Img = ImgHTMLAttributes<HTMLImageElement>;
export interface Still {
  /** The small picture beside the film. */
  thumb: Img;
  /** The same picture, sized for the whole screen. */
  full: Img;
  alt: string;
}

/**
 * The pictures beside a film. Each opens large in a viewer (the native
 * <dialog>: focus stays inside, Escape closes), with the arrow keys or the
 * buttons to move between them. The large picture loads only when opened.
 */
export function StillsViewer({ stills, title }: { stills: Still[]; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const count = stills.length;
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + count) % count));

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open !== null && !element.open) {
      element.showModal();
      // showModal focuses the first button; Close is the one people look for.
      element.querySelector<HTMLButtonElement>("[data-close]")?.focus();
    }
    if (open === null && element.open) element.close();
  }, [open]);

  const still = open === null ? null : stills[open]!;
  return (
    <>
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
      <dialog
        ref={dialog}
        aria-label={`${title}: pictures`}
        onClose={() => setOpen(null)}
        onClick={(event) => {
          // A click on the dark backdrop, not on the picture or a button, closes it.
          if (event.target === event.currentTarget || (event.target as HTMLElement).dataset.backdrop !== undefined) setOpen(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
        className="stills-viewer m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-[#f2f0eb] backdrop:bg-black/90"
      >
        {still ? (
          <div data-backdrop className="relative flex size-full flex-col items-center justify-center gap-4 p-[clamp(1rem,4vw,3.5rem)]">
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- alt is in the props */}
            <img key={open} {...still.full} className="max-h-[82dvh] w-auto max-w-full rounded-sm object-contain" />
            <p className="type-body-sm max-w-[60ch] text-center text-[#cfcac0]">
              {still.alt ? `${still.alt} · ` : ""}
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
            <button
              type="button"
              data-close
              onClick={() => setOpen(null)}
              className="viewer-button top-[clamp(0.5rem,2vw,1.5rem)] right-[clamp(0.5rem,2vw,1.5rem)] translate-y-0"
            >
              <X className="size-5" aria-hidden />
              <span className="sr-only">Close</span>
            </button>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

"use client";

import { Play, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import type { ProjectVideo } from "../types";
import { FILM_EVENT } from "./hover-preview";

interface VideoPlayerProps {
  title: string;
  video: Pick<ProjectVideo, "sources" | "width" | "height" | "seconds" | "description">;
  /** Play, silently, while the film is in the middle of the screen. */
  playOnScroll?: boolean;
  /** Cover picture, rendered on the server. */
  children: ReactNode;
}

/** Once someone turns the sound on, the films they scroll to next have it too. */
const sound = { on: false };

/**
 * A film behind its cover. Nothing is downloaded until play is pressed or,
 * with `playOnScroll`, until the film reaches the middle of the screen.
 * Only one film plays at a time.
 */
export function VideoPlayer({ title, video, playOnScroll = false, children }: VideoPlayerProps) {
  const [state, setState] = useState<"cover" | "playing" | "failed">("cover");
  const [muted, setMuted] = useState(false);
  const { sources, width, height, seconds, description } = video;
  const frame = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const centred = useRef(false);
  /** Paused by the visitor: scrolling must not start it again. */
  const stopped = useRef(false);
  const clicked = useRef(false);

  // Next keeps the last page alive, hidden, after a navigation. Without the
  // pause, a film would carry on being heard from a page that is gone.
  useEffect(() => {
    const element = film.current;
    return () => element?.pause();
  }, [state]);

  // A film that leaves the screen stops (whoever started it).
  useEffect(() => {
    const element = frame.current;
    if (!element || state !== "playing") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry!.isIntersecting) film.current?.pause();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [state]);

  useEffect(() => {
    const element = frame.current;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!playOnScroll || !element || saving || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const enter = () => {
      const current = film.current;
      if (!current) {
        setMuted(!sound.on);
        setState((now) => (now === "cover" ? "playing" : now));
      } else if (!stopped.current) {
        current.muted = !sound.on;
        current.play().catch(() => {});
      }
    };
    // The middle line of the screen can only cross one film at a time.
    const observer = new IntersectionObserver(
      (entries) => {
        centred.current = entries.at(-1)!.isIntersecting;
        if (centred.current) enter();
        else film.current?.pause();
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      centred.current = false;
    };
  }, [playOnScroll]);

  function start() {
    clicked.current = true;
    stopped.current = false;
    sound.on = true;
    setMuted(false);
    setState("playing");
  }

  function onPlay(event: SyntheticEvent<HTMLVideoElement>) {
    stopped.current = false;
    for (const other of document.querySelectorAll<HTMLVideoElement>("[data-player] video")) {
      if (other !== event.currentTarget) other.pause();
    }
    // Card previews keep still while a film plays.
    dispatchEvent(new Event(FILM_EVENT));
  }

  function onReady(event: SyntheticEvent<HTMLVideoElement>) {
    const element = event.currentTarget;
    if (clicked.current) return element.focus({ preventScroll: true });
    // Scrolled past before it was ready.
    if (!centred.current) return element.pause();
    // Some phones refuse to start films by themselves (low power mode).
    element.play().catch((error: DOMException) => {
      if (error.name === "NotAllowedError") setState("cover");
    });
  }

  return (
    <div
      ref={frame}
      data-player={state}
      className="relative w-full overflow-hidden rounded-sm bg-black text-[#f2f0eb]"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {/* Stays behind the film, so there is no black flash while it loads. */}
      {children}
      {state === "playing" ? (
        <>
          <video
            ref={film}
            controls
            autoPlay
            playsInline
            muted={muted}
            loop={playOnScroll && muted}
            onLoadStart={onReady}
            onPlay={onPlay}
            onPause={() => {
              if (centred.current && !document.hidden) stopped.current = true;
              dispatchEvent(new Event(FILM_EVENT));
            }}
            onVolumeChange={(event) => {
              setMuted(event.currentTarget.muted);
              sound.on = !event.currentTarget.muted;
            }}
            aria-label={description ? `${title}. ${description}` : title}
            className="absolute inset-0 size-full"
          >
            {sources.map((source, i) => (
              <source
                key={source.src}
                {...source}
                // The browser reports a missing file on the last source it tries.
                onError={i === sources.length - 1 ? () => setState("failed") : undefined}
              />
            ))}
          </video>
          {playOnScroll && muted ? (
            <button
              type="button"
              onClick={() => {
                if (film.current) film.current.muted = false;
              }}
              className="type-body-sm absolute top-3 right-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-black/70 px-4"
            >
              <VolumeX className="size-4" aria-hidden /> Turn sound on
            </button>
          ) : null}
        </>
      ) : state === "cover" ? (
        <button
          type="button"
          onClick={start}
          className="absolute inset-0 flex size-full cursor-pointer items-end p-[clamp(1rem,2.5vw,2rem)] outline-offset-[-4px]"
        >
          <span className="sr-only">
            Play {title}
            {seconds ? `, ${seconds} seconds` : ""}
          </span>
          <span
            aria-hidden
            className="play-disc grid size-[clamp(3.5rem,7vw,5.5rem)] place-items-center rounded-full bg-[#f3f0e9] text-[#08080a]"
          >
            <Play className="size-[34%] translate-x-[6%] fill-current" />
          </span>
        </button>
      ) : (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/85 p-6 text-center"
        >
          <p className="type-body">This film couldn’t be loaded.</p>
          <button
            type="button"
            onClick={start}
            className="type-body-sm min-h-11 rounded-full border border-current px-5"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}

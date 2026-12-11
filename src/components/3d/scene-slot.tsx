"use client";

import { clsx } from "clsx";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import { isWebGLAvailable } from "@/lib/three/webgl";

export interface SceneSlotState {
  /** Slot currently intersects the viewport — pause rendering when false. */
  inView: boolean;
  reducedMotion: boolean;
  /** Call once the scene has drawn its first frame: the poster fades out. */
  onReady: () => void;
}

interface SceneSlotProps {
  /** Render the scene. Only called once WebGL is available and the slot has
   *  approached the viewport, so the heavy scene chunk loads lazily. */
  children: (state: SceneSlotState) => ReactNode;
  /** Static poster shown before load and when WebGL is unavailable.
   *  Should be visually close to the scene (image or CSS) to avoid a jump. */
  fallback?: ReactNode;
  /** Sizing classes. The slot must have explicit dimensions to prevent CLS. */
  className?: string;
  /** How early to begin loading before the slot scrolls into view. */
  loadMargin?: string;
  /** Wait for the page's load event and an idle moment before mounting, so
   *  the 3D chunk never competes with first paint / LCP (above-the-fold
   *  scenes such as the hero). */
  deferUntilIdle?: boolean;
  /** False when the scene checks for WebGL itself (e.g. inside a worker). */
  checkWebGL?: boolean;
  label?: string;
}

/**
 * Container for every 3D scene in the app.
 * - Reserves layout space (no CLS) and shows `fallback` immediately.
 * - Mounts the scene only when near the viewport and WebGL exists.
 * - Exposes `inView` so scenes can stop their render loop off-screen.
 * - 3D is decorative: the slot is aria-hidden unless a label is given.
 */
export function SceneSlot({
  children,
  fallback,
  className,
  loadMargin = "200px",
  deferUntilIdle = false,
  checkWebGL = true,
  label,
}: SceneSlotProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const el = ref.current;
    if (!el || (checkWebGL && !isWebGLAvailable())) return;

    let cancelled = false;
    let idleId: number | undefined;
    const mount = () => {
      if (cancelled) return;
      if (!deferUntilIdle) return setShouldMount(true);
      const whenIdle = () => {
        if (cancelled) return;
        if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(() => !cancelled && setShouldMount(true), { timeout: 1200 });
        else idleId = (globalThis as Window & typeof globalThis).setTimeout(() => !cancelled && setShouldMount(true), 200);
      };
      if (document.readyState === "complete") whenIdle();
      else window.addEventListener("load", whenIdle, { once: true });
    };

    const loadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          mount();
          loadObserver.disconnect();
        }
      },
      { rootMargin: loadMargin },
    );
    const viewObserver = new IntersectionObserver(([entry]) => {
      setInView(entry?.isIntersecting ?? false);
    });

    loadObserver.observe(el);
    viewObserver.observe(el);
    return () => {
      cancelled = true;
      // Unmounting (or being hidden by Next's route <Activity> after a
      // navigation) tears the scene down so its WebGL context and GPU
      // buffers are released; it rebuilds when the page is shown again.
      setShouldMount(false);
      setReady(false);
      if (idleId !== undefined) {
        if ("cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
        globalThis.clearTimeout(idleId);
      }
      loadObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [loadMargin, deferUntilIdle, checkWebGL]);

  return (
    <div
      ref={ref}
      className={clsx("relative isolate overflow-hidden", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {fallback ? (
        <div
          data-scene-poster=""
          className={clsx(
            "absolute inset-0 -z-10 transition-opacity duration-(--duration-slow) ease-out",
            ready && "opacity-0",
          )}
        >
          {fallback}
        </div>
      ) : null}
      {shouldMount ? children({ inView, reducedMotion, onReady }) : null}
    </div>
  );
}

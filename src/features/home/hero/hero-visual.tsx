"use client";

import type { ReactNode } from "react";
import { SceneSlot } from "@/components/3d/scene-slot";
import { SculptureScene } from "./scene/sculpture-scene";

/**
 * The sculpture's slot. A still of the real scene is shown immediately (it
 * is also the experience when WebGL is unavailable); once the page is idle
 * the live scene starts in a background worker (three.js is downloaded
 * there, never by the page) and the still fades away after its first frame.
 */
export function HeroVisual({ poster, className }: { poster: ReactNode; className?: string }) {
  return (
    <SceneSlot
      className={`aspect-square ${className ?? ""}`}
      loadMargin="0px"
      deferUntilIdle
      checkWebGL={false}
      fallback={poster}
    >
      {({ inView, reducedMotion, onReady }) => (
        <SculptureScene active={inView} reducedMotion={reducedMotion} onReady={onReady} />
      )}
    </SceneSlot>
  );
}

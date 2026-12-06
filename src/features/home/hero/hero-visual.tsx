"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { SceneSlot } from "@/components/3d/scene-slot";
import { cn } from "@/lib/utils";
import poster from "./hero-poster.webp";

// three.js, R3F and drei load only after first paint, and only here.
const SculptureScene = dynamic(() => import("./scene/sculpture-scene"), { ssr: false });

/**
 * The sculpture's slot. A still of the real scene is shown immediately (it
 * is also the experience when WebGL is unavailable); once the page is idle
 * the live scene mounts behind it and the still fades away after the first
 * rendered frame.
 */
export function HeroVisual({ className }: { className?: string }) {
  return (
    <SceneSlot
      className={cn("aspect-square", className)}
      loadMargin="0px"
      deferUntilIdle
      fallback={
        <Image
          src={poster}
          alt=""
          priority
          fetchPriority="high"
          placeholder="empty"
          sizes="(min-width: 1024px) 50vw, 92vw"
          className="size-full object-contain"
        />
      }
    >
      {({ inView, reducedMotion, onReady }) => (
        <SculptureScene active={inView} reducedMotion={reducedMotion} onReady={onReady} />
      )}
    </SceneSlot>
  );
}

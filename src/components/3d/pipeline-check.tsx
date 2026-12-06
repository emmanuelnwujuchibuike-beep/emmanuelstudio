"use client";

import dynamic from "next/dynamic";
import { SceneSlot } from "./scene-slot";

// three.js + R3F load only when this slot nears the viewport.
const PipelineCheckScene = dynamic(() => import("./pipeline-check-scene"), {
  ssr: false,
});

/** TEMPORARY foundation-page check. Pattern to copy for real scenes. */
export function PipelineCheck({ className }: { className?: string }) {
  return (
    <SceneSlot
      className={className}
      fallback={
        <div className="size-full bg-[radial-gradient(circle_at_50%_45%,var(--surface-overlay),transparent_60%)]" />
      }
    >
      {({ inView, reducedMotion }) => (
        <PipelineCheckScene active={inView} reducedMotion={reducedMotion} />
      )}
    </SceneSlot>
  );
}

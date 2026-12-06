"use client";

import { Canvas, type CanvasProps } from "@react-three/fiber";
import { useState } from "react";
import { getDeviceTier } from "@/lib/three/webgl";

interface SceneCanvasProps extends Omit<CanvasProps, "frameloop"> {
  /** From SceneSlot — stops the render loop when off-screen. */
  active?: boolean;
  /** "demand" for static/interaction-only scenes, "always" for animated ones. */
  mode?: "always" | "demand";
}

/**
 * Standard R3F <Canvas> with performance defaults:
 * - DPR capped (1.5 on low-tier devices, 2 otherwise)
 * - transparent background so CSS controls the surface colour
 * - frameloop "never" while off-screen
 * - fades in once the first frame renders (no black flash)
 *
 * Import only from components that are themselves loaded with
 * `next/dynamic(..., { ssr: false })` so three.js stays out of the
 * initial bundle.
 */
export function SceneCanvas({
  active = true,
  mode = "always",
  children,
  style,
  onCreated,
  ...props
}: SceneCanvasProps) {
  const [ready, setReady] = useState(false);
  const [maxDpr] = useState(() => (getDeviceTier() === "high" ? 2 : 1.5));

  return (
    <Canvas
      dpr={[1, maxDpr]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, 5], fov: 35 }}
      frameloop={active ? mode : "never"}
      style={{
        opacity: ready ? 1 : 0,
        transition: "opacity var(--duration-slow) var(--ease-out)",
        ...style,
      }}
      onCreated={(state) => {
        setReady(true);
        onCreated?.(state);
      }}
      {...props}
    >
      {children}
    </Canvas>
  );
}

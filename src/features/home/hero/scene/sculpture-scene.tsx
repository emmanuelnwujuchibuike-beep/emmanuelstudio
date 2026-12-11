"use client";

import { useEffect, useRef } from "react";
import { mountSculpture, type MountedSculpture } from "./mount";

interface SculptureSceneProps {
  active: boolean;
  reducedMotion: boolean;
  onReady: () => void;
}

/** React wrapper for the sculpture: starts it, pauses it, removes it. */
export function SculptureScene({ active, reducedMotion, onReady }: SculptureSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const mounted = useRef<MountedSculpture | null>(null);

  useEffect(() => {
    if (!host.current) return;
    const sculpture = mountSculpture(host.current, !reducedMotion, onReady);
    mounted.current = sculpture;
    return () => {
      mounted.current = null;
      sculpture.destroy();
    };
  }, [reducedMotion, onReady]);

  useEffect(() => mounted.current?.setActive(active), [active, reducedMotion]);

  return <div ref={host} className="absolute inset-0" />;
}

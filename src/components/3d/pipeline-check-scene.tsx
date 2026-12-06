"use client";

import { Float } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";
import { palette } from "@/config/design-tokens";
import { SceneCanvas } from "./scene-canvas";

/**
 * TEMPORARY — verifies the Three.js / R3F / Drei pipeline on the foundation
 * page. This is NOT the signature hero object (reserved for Part 04).
 * Delete together with the /foundation route.
 */
function IridescentKnot({ animate }: { animate: boolean }) {
  const mesh = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (!animate || !mesh.current) return;
    mesh.current.rotation.x += delta * 0.15;
    mesh.current.rotation.y += delta * 0.2;
  });

  return (
    <Float speed={animate ? 1.2 : 0} rotationIntensity={0.2} floatIntensity={0.4}>
      <mesh ref={mesh} scale={0.9}>
        <torusKnotGeometry args={[0.8, 0.26, 220, 32]} />
        <meshPhysicalMaterial
          color={palette.inkMuted}
          metalness={0.55}
          roughness={0.28}
          iridescence={1}
          iridescenceIOR={1.6}
          iridescenceThicknessMinimum={200}
          iridescenceThicknessMaximum={900}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>
    </Float>
  );
}

export default function PipelineCheckScene({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  return (
    <SceneCanvas active={active} mode={reducedMotion ? "demand" : "always"}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 4, 5]} intensity={2.4} color={palette.champagne} />
      <pointLight position={[-4, -2, 2]} intensity={30} color={palette.violet} />
      <pointLight position={[4, -3, -2]} intensity={24} color={palette.electric} />
      <IridescentKnot animate={!reducedMotion} />
    </SceneCanvas>
  );
}

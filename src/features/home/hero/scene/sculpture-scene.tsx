"use client";

import {
  Environment,
  Lightformer,
  MeshTransmissionMaterial,
  PerformanceMonitor,
} from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DoubleSide,
  MathUtils,
  WebGLRenderTarget,
  type Group,
  type Mesh,
  type PointLight,
  type ShaderMaterial,
} from "three";
import { SceneCanvas } from "@/components/3d/scene-canvas";
import { palette } from "@/config/design-tokens";
import { getDeviceTier } from "@/lib/three/webgl";
import { createCoreMaterial, createHaloMaterial } from "./core-material";
import {
  buildBlob,
  buildPetal,
  DETAIL_HIGH,
  DETAIL_LOW,
  type PetalSpec,
} from "./geometry";

type Quality = "high" | "medium" | "low";

/** Three folded chrome petals, each wrapping a different band of the form. */
const PETALS: (PetalSpec & {
  tint: string;
  film: [number, number];
  tilt: [number, number, number];
  spin: number;
})[] = [
  {
    seed: 11,
    radius: 1.04,
    phiStart: 0.3,
    phiSpan: 4.4,
    thetaCenter: 0.92,
    thetaDrift: 0.22,
    halfWidth: 0.56,
    fold: 0.16,
    tint: "#ecebf3",
    film: [180, 980],
    tilt: [0.32, 0, 0.12],
    spin: 0.045,
  },
  {
    seed: 27,
    radius: 1.13,
    phiStart: 2.4,
    phiSpan: 4.0,
    thetaCenter: 1.72,
    thetaDrift: 0.28,
    halfWidth: 0.5,
    fold: 0.17,
    tint: "#f2e6cf",
    film: [260, 1100],
    tilt: [-0.2, 0.4, -0.38],
    spin: -0.032,
  },
  {
    seed: 43,
    radius: 0.99,
    phiStart: 4.5,
    phiSpan: 3.7,
    thetaCenter: 2.32,
    thetaDrift: 0.2,
    halfWidth: 0.46,
    fold: 0.14,
    tint: "#e2e6ff",
    film: [140, 820],
    tilt: [0.15, -0.6, 0.28],
    spin: 0.026,
  },
];

/** Resting pose: a three-quarter view that shows the core through the gaps. */
const REST = { x: 0.22, y: -0.55, z: 0.06 };

function usePointer(enabled: boolean) {
  const pointer = useRef({ x: 0, y: 0, at: 0 });
  useEffect(() => {
    if (!enabled || !window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      pointer.current.at = performance.now();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled]);
  return pointer;
}

/** Studio built from light panels — no HDR download, rendered once. */
function StudioEnvironment({ resolution }: { resolution: number }) {
  return (
    <Environment resolution={resolution} frames={1}>
      <color attach="background" args={["#050508"]} />
      {/* Long soft key overhead */}
      <Lightformer
        form="rect"
        intensity={2.6}
        color="#ffffff"
        scale={[12, 1.4, 1]}
        position={[0, 5, -1]}
        rotation-x={Math.PI / 2}
      />
      {/* Electric blue wall, left */}
      <Lightformer
        form="rect"
        intensity={4.2}
        color={palette.electric}
        scale={[2.4, 9, 1]}
        position={[-5.5, 0.5, 0.5]}
        rotation-y={Math.PI / 2}
      />
      {/* Violet ring, right-back */}
      <Lightformer
        form="ring"
        intensity={3.6}
        color={palette.violet}
        scale={3.4}
        position={[5, 0.8, -1.5]}
        rotation-y={-Math.PI / 2.4}
      />
      {/* Champagne floor bounce */}
      <Lightformer
        form="rect"
        intensity={1.8}
        color={palette.champagne}
        scale={[9, 2, 1]}
        position={[0, -4.5, 1]}
        rotation-x={-Math.PI / 2}
      />
      {/* Small warm and magenta accents give the thin film its full range */}
      <Lightformer
        form="circle"
        intensity={2.2}
        color="#ff7ad9"
        scale={1.3}
        position={[2.8, 2.6, 4]}
      />
      <Lightformer
        form="rect"
        intensity={1.6}
        color="#ffad73"
        scale={[1, 3, 1]}
        position={[-3.2, -2.2, 3.5]}
      />
      {/* Faint fill from behind the camera */}
      <Lightformer
        form="rect"
        intensity={0.5}
        color="#c9d2ff"
        scale={[10, 6, 1]}
        position={[0, 0, 9]}
        rotation-y={Math.PI}
      />
    </Environment>
  );
}

function Sculpture({
  quality,
  animate,
  onReady,
}: {
  quality: Quality;
  animate: boolean;
  onReady: () => void;
}) {
  const root = useRef<Group>(null);
  const petalRefs = useRef<(Group | null)[]>([]);
  const glass = useRef<Mesh>(null);
  const halo = useRef<Mesh>(null);
  const core = useRef<Mesh>(null);
  const body = useRef<Group>(null);
  /** idle → compiling → warm. Meshes stay hidden until their shaders are linked. */
  const warmup = useRef<"idle" | "compiling" | "warm">("idle");
  const coreLight = useRef<PointLight>(null);
  const travelLight = useRef<PointLight>(null);
  const pointer = usePointer(animate);
  const tilt = useRef({ x: 0, y: 0, scroll: 0 });
  const frames = useRef(0);
  const time = useRef(0);
  const { invalidate, camera, gl, scene } = useThree();

  const detail = quality === "high" ? DETAIL_HIGH : DETAIL_LOW;
  const petals = useMemo(
    () => PETALS.map((spec) => buildPetal(spec, detail)),
    [detail],
  );
  const glassGeometry = useMemo(
    () => buildBlob(0.74, 7, 0.14, quality === "high" ? 72 : 44),
    [quality],
  );
  const coreGeometry = useMemo(
    () => buildBlob(0.38, 19, 0.18, quality === "high" ? 48 : 32),
    [quality],
  );
  const coreMaterial = useMemo(
    () => createCoreMaterial("#eaf2ff", palette.violet),
    [],
  );
  const haloMaterial = useMemo(() => createHaloMaterial(palette.electric), []);

  // Release GPU buffers/programs when the hero unmounts (e.g. route change).
  useEffect(
    () => () => {
      for (const p of petals) {
        p.surface.dispose();
        p.lip.dispose();
      }
      glassGeometry.dispose();
      coreGeometry.dispose();
      coreMaterial.dispose();
      haloMaterial.dispose();
    },
    [petals, glassGeometry, coreGeometry, coreMaterial, haloMaterial],
  );

  // Static (reduced-motion) mode renders on demand: keep asking for frames
  // until the environment is built, shaders are warm and the still is drawn.
  useEffect(() => {
    if (animate) return;
    const id = window.setInterval(() => {
      invalidate();
      if (frames.current >= 3) window.clearInterval(id);
    }, 60);
    return () => window.clearInterval(id);
  }, [animate, invalidate]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 20); // no jumps after a pause
    if (!root.current || !body.current || !halo.current) return;

    // Shader warm-up. Linking ~70 programs synchronously blocks the main
    // thread for seconds on integrated GPUs, so once the studio environment
    // exists (program variants depend on it) the hidden meshes are compiled
    // with KHR_parallel_shader_compile, off the main thread, and only then
    // shown. The poster stays up until the first real frame.
    if (warmup.current !== "warm") {
      if (warmup.current === "idle" && scene.environment) {
        warmup.current = "compiling";
        const b = body.current;
        const h = halo.current;
        // The glass renders the scene into an offscreen buffer, where three
        // uses a second (untone-mapped, linear) variant of every program:
        // compile that variant too, against a throwaway target.
        const offscreen = new WebGLRenderTarget(1, 1);
        const previous = gl.getRenderTarget();
        const pending = [
          gl.compileAsync(b, camera, scene),
          gl.compileAsync(h, camera, scene),
        ];
        gl.setRenderTarget(offscreen);
        pending.push(gl.compileAsync(b, camera, scene));
        gl.setRenderTarget(previous);
        void Promise.all(pending).then(() => {
          offscreen.dispose();
          b.visible = true;
          h.visible = true;
          warmup.current = "warm";
          invalidate();
        });
      }
      return;
    }
    if (frames.current < 3 && ++frames.current === 2) onReady();

    if (animate) time.current += delta;
    const t = time.current;

    // Pointer: gentle tilt toward the cursor; settles back when it rests.
    const p = pointer.current;
    const idle = performance.now() - p.at > 1400;
    const targetX = animate && !idle ? p.y * 0.18 : 0;
    const targetY = animate && !idle ? p.x * 0.28 : 0;
    tilt.current.x = MathUtils.damp(tilt.current.x, targetX, 2.2, delta);
    tilt.current.y = MathUtils.damp(tilt.current.y, targetY, 2.2, delta);

    // Scroll: as the hero leaves, the sculpture lifts and turns slightly.
    const progress = animate
      ? MathUtils.clamp(window.scrollY / Math.max(window.innerHeight, 1), 0, 1)
      : 0;
    tilt.current.scroll = MathUtils.damp(
      tilt.current.scroll,
      progress,
      4,
      delta,
    );

    const r = root.current;
    r.rotation.x =
      REST.x +
      Math.sin(t * 0.11) * 0.07 +
      tilt.current.x +
      tilt.current.scroll * 0.35;
    r.rotation.y = REST.y + t * 0.06 + tilt.current.y;
    r.rotation.z = REST.z + Math.sin(t * 0.07) * 0.05;
    r.position.y = Math.sin(t * 0.35) * 0.035 + tilt.current.scroll * 0.45;

    PETALS.forEach((spec, i) => {
      const g = petalRefs.current[i];
      if (!g) return;
      g.rotation.set(
        spec.tilt[0] + Math.sin(t * 0.17 + i * 2) * 0.05,
        spec.tilt[1] + t * spec.spin,
        spec.tilt[2] + Math.sin(t * 0.13 + i) * 0.04,
      );
      // Petals breathe apart and together very slightly.
      g.scale.setScalar(1 + Math.sin(t * 0.42 + i * 2.1) * 0.012);
    });

    if (glass.current) glass.current.rotation.set(t * 0.03, -t * 0.05, 0);
    if (core.current)
      (core.current.material as ShaderMaterial).uniforms.uTime!.value = t;
    if (coreLight.current)
      coreLight.current.intensity = 8 + Math.sin(t * 0.8) * 1.2;
    if (travelLight.current)
      travelLight.current.position.set(
        Math.cos(t * 0.23) * 3.6,
        1.6 + Math.sin(t * 0.31) * 0.8,
        Math.sin(t * 0.23) * 3.6,
      );
    halo.current.position.copy(r.position);
    halo.current.quaternion.copy(camera.quaternion);
  });

  return (
    <>
      <pointLight
        ref={travelLight}
        color={palette.champagne}
        intensity={18}
        distance={12}
        decay={2}
      />
      <mesh
        ref={halo}
        renderOrder={-1}
        material={haloMaterial}
        scale={2.2}
        visible={false}
      >
        <planeGeometry args={[1, 1]} />
      </mesh>
      <group ref={root} rotation={[REST.x, REST.y, REST.z]}>
        <pointLight
          ref={coreLight}
          color="#8fb4ff"
          intensity={8}
          distance={4}
          decay={2}
        />
        {/* Lights stay outside the hidden body so compiled programs match. */}
        <group ref={body} visible={false}>
          <mesh ref={core} geometry={coreGeometry} material={coreMaterial} />

          <mesh ref={glass} geometry={glassGeometry}>
            {quality === "low" ? (
              <meshPhysicalMaterial
                color="#c8d2ff"
                metalness={0}
                roughness={0.08}
                transparent
                opacity={0.28}
                iridescence={1}
                iridescenceIOR={1.25}
                clearcoat={1}
                envMapIntensity={1.2}
              />
            ) : (
              <MeshTransmissionMaterial
                samples={quality === "high" ? 6 : 3}
                resolution={quality === "high" ? 512 : 256}
                transmission={1}
                thickness={0.35}
                roughness={0.12}
                ior={1.32}
                chromaticAberration={0.08}
                anisotropicBlur={0.1}
                distortion={0.22}
                distortionScale={0.35}
                temporalDistortion={animate ? 0.06 : 0}
                iridescence={0.35}
                iridescenceIOR={1.25}
                iridescenceThicknessMinimum={100}
                iridescenceThicknessMaximum={600}
                color="#eef0ff"
                backside={false}
              />
            )}
          </mesh>

          {petals.map((geo, i) => {
            const spec = PETALS[i]!;
            return (
              <group
                key={spec.seed}
                ref={(g) => void (petalRefs.current[i] = g)}
                rotation={spec.tilt}
              >
                <mesh geometry={geo.surface}>
                  <meshPhysicalMaterial
                    color={spec.tint}
                    metalness={1}
                    roughness={0.13}
                    iridescence={1}
                    iridescenceIOR={1.48}
                    iridescenceThicknessMinimum={spec.film[0]}
                    iridescenceThicknessMaximum={spec.film[1]}
                    clearcoat={1}
                    clearcoatRoughness={0.06}
                    envMapIntensity={1.45}
                    side={DoubleSide}
                  />
                </mesh>
                <mesh geometry={geo.lip}>
                  <meshPhysicalMaterial
                    color="#f4efe2"
                    metalness={1}
                    roughness={0.07}
                    iridescence={0.6}
                    iridescenceIOR={1.4}
                    clearcoat={1}
                    envMapIntensity={1.8}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>
    </>
  );
}

function pickQuality(): Quality {
  const small = window.matchMedia("(max-width: 767px)").matches;
  const tier = getDeviceTier();
  if (tier === "low") return small ? "low" : "medium";
  return small ? "medium" : "high";
}

export default function SculptureScene({
  active,
  reducedMotion,
  onReady,
}: {
  active: boolean;
  reducedMotion: boolean;
  onReady: () => void;
}) {
  const [quality] = useState<Quality>(pickQuality);
  const [dpr, setDpr] = useState<number>(() =>
    Math.min(window.devicePixelRatio || 1, quality === "high" ? 2 : 1.5),
  );

  return (
    <SceneCanvas
      active={active}
      mode={reducedMotion ? "demand" : "always"}
      dpr={dpr}
      camera={{ position: [0, 0, 5.5], fov: 30 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        toneMappingExposure: 1.05,
      }}
      style={{ pointerEvents: "none" }}
    >
      {/* Drop resolution if the device can't hold a smooth frame rate. */}
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(1, d - 0.5))}
        flipflops={3}
        onFallback={() => setDpr(1)}
      />
      <ambientLight intensity={0.15} />
      <directionalLight
        position={[3, 4, 4]}
        intensity={1.6}
        color={palette.champagne}
      />
      <spotLight
        position={[-4, 2, -4]}
        angle={0.5}
        penumbra={1}
        intensity={40}
        color={palette.electric}
      />
      <StudioEnvironment resolution={quality === "low" ? 128 : 256} />
      <Sculpture quality={quality} animate={!reducedMotion} onReady={onReady} />
    </SceneCanvas>
  );
}

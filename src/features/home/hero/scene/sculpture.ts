import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  DoubleSide,
  Group,
  HalfFloatType,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  NoToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  SpotLight,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { palette } from "@/config/design-tokens";
import { applyCloth, clothMaterialProps, createClothUniforms, setClothTime } from "./cloth";
import { createCoreMaterial, createHaloMaterial } from "./core-material";
import { buildBlob, buildPetal, DETAIL_HIGH, DETAIL_LOW, type PetalSpec } from "./geometry";
import { GlassMaterial } from "./glass-material";
import { createStudioReflections } from "./studio";

/*
 * The hero sculpture in plain three.js. No DOM and no React, so the same
 * code runs in a background worker (the normal case) or, in browsers that
 * cannot draw from a worker, on the page itself.
 */
export type Quality = "high" | "medium" | "low";

export interface SculptureOptions {
  width: number;
  height: number;
  dpr: number;
  quality: Quality;
  /** False for reduced motion: one still frame and no loop. */
  animate: boolean;
}

export interface Sculpture {
  resize(width: number, height: number): void;
  /** On screen or not: the loop stops completely when it isn't. */
  setActive(active: boolean): void;
  /** Pointer position, -1 to 1 on each axis. */
  point(x: number, y: number): void;
  /** How far the hero has scrolled away, 0 to 1. */
  scroll(progress: number): void;
  dispose(): void;
}

/** 30 frames a second: the motion is slow, so more would only make heat. */
const TARGET_FPS = 30;

/** Three folded chrome petals, each wrapping a different band of the form. */
const PETALS: (PetalSpec & {
  tint: string;
  film: [number, number];
  tilt: [number, number, number];
  /** How far the petal sways around the body (radians). */
  sway: number;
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
    sway: 0.2,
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
    sway: -0.26,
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
    sway: 0.22,
  },
];

/** Resting pose: a three-quarter view that shows the core through the gaps. */
const REST = { x: 0.22, y: -0.55, z: 0.06 };

/** Leaves room inside the square canvas for the drift and the fabric waves. */
const SCALE = 0.9;


export function createSculpture(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options: SculptureOptions,
  onReady: () => void,
): Sculpture {
  const { quality, animate } = options;
  let { width, height, dpr } = options;

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const camera = new PerspectiveCamera(30, 1, 0.1, 1000);
  camera.position.z = 5.5;
  const fit = () => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  fit();

  // ---- Light ----
  const scene = new Scene();
  const reflections = createStudioReflections(renderer);
  scene.environment = reflections.texture;
  const sun = new DirectionalLight(palette.champagne, 1.6);
  sun.position.set(3, 4, 4);
  const rim = new SpotLight(palette.electric, 40, 0, 0.5, 1);
  rim.position.set(-4, 2, -4);
  const travelLight = new PointLight(palette.champagne, 18, 12, 2);
  const coreLight = new PointLight("#8fb4ff", 8, 4, 2);
  scene.add(new AmbientLight("#ffffff", 0.15), sun, rim, travelLight);

  // ---- Form ----
  const detail = quality === "high" ? DETAIL_HIGH : DETAIL_LOW;
  const halo = new Mesh(new PlaneGeometry(1, 1), createHaloMaterial(palette.electric));
  halo.renderOrder = -1;
  halo.scale.setScalar(2.2);

  const coreMaterial = createCoreMaterial("#eaf2ff", palette.violet);
  const core = new Mesh(buildBlob(0.38, 19, 0.18, quality === "high" ? 48 : 32), coreMaterial);

  // What the glass sees behind it.
  const behind =
    quality === "low"
      ? null
      : new WebGLRenderTarget(quality === "high" ? 320 : 224, quality === "high" ? 320 : 224, {
          minFilter: LinearFilter,
          magFilter: LinearFilter,
          type: HalfFloatType,
        });
  const glassMaterial = behind
    ? new GlassMaterial({
        samples: quality === "high" ? 3 : 2,
        buffer: behind.texture,
        thickness: 0.35,
        roughness: 0.12,
        chromaticAberration: 0.08,
        anisotropicBlur: 0.1,
        distortion: 0.22,
        distortionScale: 0.35,
        temporalDistortion: animate ? 0.06 : 0,
      })
    : new MeshPhysicalMaterial({
        color: "#c8d2ff",
        roughness: 0.08,
        transparent: true,
        opacity: 0.28,
        iridescence: 1,
        iridescenceIOR: 1.25,
        clearcoat: 1,
        envMapIntensity: 1.2,
      });
  if (glassMaterial instanceof GlassMaterial) {
    glassMaterial.color.set("#eef0ff");
    glassMaterial.ior = 1.32;
    glassMaterial.iridescence = 0.35;
    glassMaterial.iridescenceIOR = 1.25;
    glassMaterial.iridescenceThicknessMinimum = 100;
    glassMaterial.iridescenceThicknessMaximum = 600;
  }
  const glass = new Mesh(buildBlob(0.74, 7, 0.14, quality === "high" ? 72 : 44), glassMaterial);

  // Soft-fabric motion: the petals ripple and wring like cloth; the glass
  // body swells, stretches and changes shape on its own.
  const petalCloth = createClothUniforms(0.15, 1, 0.04);
  const bodyCloth = createClothUniforms(0.17, 0.6, 0.13);
  applyCloth(glassMaterial, bodyCloth);

  const lipMaterial = new MeshPhysicalMaterial({
    color: "#f4efe2",
    metalness: 1,
    roughness: 0.07,
    iridescence: 0.6,
    iridescenceIOR: 1.4,
    envMapIntensity: 1.8,
  });
  Object.assign(lipMaterial, clothMaterialProps(petalCloth, false));

  const petals = PETALS.map((spec) => {
    const { surface, lip } = buildPetal(spec, detail);
    const material = new MeshPhysicalMaterial({
      color: spec.tint,
      metalness: 1,
      roughness: 0.13,
      iridescence: 1,
      iridescenceIOR: 1.48,
      iridescenceThicknessMinimum: spec.film[0],
      iridescenceThicknessMaximum: spec.film[1],
      envMapIntensity: 1.45,
      side: DoubleSide,
    });
    Object.assign(material, clothMaterialProps(petalCloth, true));
    const group = new Group();
    group.add(new Mesh(surface, material), new Mesh(lip, lipMaterial));
    return { spec, group };
  });

  const body = new Group();
  body.add(core, glass, ...petals.map((petal) => petal.group));
  const root = new Group();
  root.scale.setScalar(SCALE);
  root.add(coreLight, body);
  scene.add(halo, root);

  // ---- Motion ----
  const pointer = { x: 0, y: 0, at: -Infinity };
  const tilt = { x: 0, y: 0, scroll: 0 };
  let progress = 0;

  function pose(t: number, delta: number) {
    // Pointer: gentle tilt toward the cursor; settles back when it rests.
    const following = performance.now() - pointer.at < 1400;
    tilt.x = MathUtils.damp(tilt.x, following ? pointer.y * 0.18 : 0, 2.2, delta);
    tilt.y = MathUtils.damp(tilt.y, following ? pointer.x * 0.28 : 0, 2.2, delta);
    // Scroll: as the hero leaves, the sculpture lifts and turns slightly.
    tilt.scroll = MathUtils.damp(tilt.scroll, progress, 4, delta);

    // Sways back and forth instead of turning full circle.
    root.rotation.set(
      REST.x + Math.sin(t * 0.11) * 0.07 + tilt.x + tilt.scroll * 0.35,
      REST.y + Math.sin(t * 0.21) * 0.34 + Math.sin(t * 0.13 + 1) * 0.16 + tilt.y,
      REST.z + Math.sin(t * 0.19) * 0.1,
    );
    // Drifts on a slow, never-quite-repeating path, like cloth in water.
    root.position.set(
      Math.sin(t * 0.27) * 0.08 + Math.sin(t * 0.43) * 0.03,
      Math.sin(t * 0.36) * 0.06 + Math.sin(t * 0.59) * 0.02 + tilt.scroll * 0.45,
      0,
    );

    setClothTime(petalCloth, t);
    // Out of step with the petals, so body and fabric move independently.
    setClothTime(bodyCloth, t * 0.85 + 11);

    petals.forEach(({ spec, group }, i) => {
      group.rotation.set(
        spec.tilt[0] + Math.sin(t * 0.23 + i * 2) * 0.09,
        spec.tilt[1] + Math.sin(t * 0.18 + i * 1.7) * spec.sway,
        spec.tilt[2] + Math.sin(t * 0.19 + i) * 0.08,
      );
      // Petals breathe apart and together very slightly.
      group.scale.setScalar(1 + Math.sin(t * 0.42 + i * 2.1) * 0.02);
    });

    glass.rotation.set(Math.sin(t * 0.17) * 0.3, Math.sin(t * 0.14) * -0.4, 0);
    if (glassMaterial instanceof GlassMaterial) glassMaterial.setTime(t);
    coreMaterial.uniforms.uTime!.value = t;
    coreLight.intensity = 8 + Math.sin(t * 0.8) * 1.2;
    travelLight.position.set(Math.cos(t * 0.23) * 3.6, 1.6 + Math.sin(t * 0.31) * 0.8, Math.sin(t * 0.23) * 3.6);
    halo.position.copy(root.position);
    halo.quaternion.copy(camera.quaternion);
  }

  function draw() {
    if (behind) {
      renderer.toneMapping = NoToneMapping; // once only, in the final pass
      glass.visible = false;
      renderer.setRenderTarget(behind);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      glass.visible = true;
      renderer.toneMapping = ACESFilmicToneMapping;
    }
    renderer.render(scene, camera);
  }

  // ---- Loop ----
  let active = true;
  let ready = false;
  let disposed = false;
  let frame = 0;
  let last = 0;
  let time = 0;
  const pace = { frames: 0, since: 0 };

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    // Tolerance: display frames never land exactly on the interval.
    if (now - last < 1000 / TARGET_FPS - 3) return;
    const delta = Math.min((now - last) / 1000, 1 / 20); // no jumps after a pause
    last = now;
    time += delta;
    pose(time, delta);
    draw();

    // Drop resolution if the device can't hold the frame rate.
    if (++pace.frames === 60) {
      const fps = 60_000 / (now - pace.since);
      if (dpr > 1 && fps < TARGET_FPS * 0.75) {
        dpr = 1;
        fit();
      }
      pace.frames = 0;
      pace.since = now;
    }
  }

  function update() {
    cancelAnimationFrame(frame);
    if (!ready || disposed || !active) return;
    if (!animate) return draw();
    pace.frames = 0;
    pace.since = last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  // Compile every program before the first frame, in parallel where the
  // driver can. The offscreen pass needs its own (linear) variants.
  pose(0, 0);
  const pending = [renderer.compileAsync(scene, camera)];
  if (behind) {
    renderer.setRenderTarget(behind);
    pending.push(renderer.compileAsync(scene, camera));
    renderer.setRenderTarget(null);
  }
  void Promise.all(pending).then(() => {
    if (disposed) return;
    draw();
    ready = true;
    onReady();
    update();
  });

  return {
    resize(nextWidth, nextHeight) {
      if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height)) return;
      width = nextWidth;
      height = nextHeight;
      fit();
      // Resizing clears the canvas: redraw at once so it never blinks.
      if (ready && !disposed) draw();
    },
    setActive(next) {
      if (next === active) return;
      active = next;
      update();
    },
    point(x, y) {
      if (animate) Object.assign(pointer, { x, y, at: performance.now() });
    },
    scroll(next) {
      if (animate) progress = MathUtils.clamp(next, 0, 1);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      reflections.dispose();
      behind?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

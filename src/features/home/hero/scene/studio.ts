import {
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RingGeometry,
  Scene,
  Vector3,
  type BufferGeometry,
  type WebGLRenderer,
} from "three";
import { palette } from "@/config/design-tokens";

type Triple = [number, number, number];

interface Panel {
  form: "rect" | "ring" | "circle";
  color: string;
  intensity: number;
  scale: Triple;
  position: Triple;
  rotation?: Triple;
}

const { PI } = Math;

/** Studio built from light panels: no HDR download, rendered once. */
const PANELS: Panel[] = [
  // Long soft key overhead
  { form: "rect", intensity: 2.6, color: "#ffffff", scale: [12, 1.4, 1], position: [0, 5, -1], rotation: [PI / 2, 0, 0] },
  // Electric blue wall, left
  { form: "rect", intensity: 4.2, color: palette.electric, scale: [2.4, 9, 1], position: [-5.5, 0.5, 0.5], rotation: [0, PI / 2, 0] },
  // Violet ring, right-back
  { form: "ring", intensity: 3.6, color: palette.violet, scale: [3.4, 3.4, 3.4], position: [5, 0.8, -1.5], rotation: [0, -PI / 2.4, 0] },
  // Champagne floor bounce
  { form: "rect", intensity: 1.8, color: palette.champagne, scale: [9, 2, 1], position: [0, -4.5, 1], rotation: [-PI / 2, 0, 0] },
  // Small warm and magenta accents give the thin film its full range
  { form: "circle", intensity: 2.2, color: "#ff7ad9", scale: [1.3, 1.3, 1.3], position: [2.8, 2.6, 4] },
  { form: "rect", intensity: 1.6, color: "#ffad73", scale: [1, 3, 1], position: [-3.2, -2.2, 3.5] },
  // Faint fill from behind the camera
  { form: "rect", intensity: 0.5, color: "#c9d2ff", scale: [10, 6, 1], position: [0, 0, 9], rotation: [0, PI, 0] },
];

const geometryFor: Record<Panel["form"], () => BufferGeometry> = {
  rect: () => new PlaneGeometry(1, 1),
  ring: () => new RingGeometry(0.25, 0.5, 64),
  circle: () => new RingGeometry(0, 0.5, 64),
};

/** Photographs the studio into the reflections every material uses. */
export function createStudioReflections(renderer: WebGLRenderer) {
  const studio = new Scene();
  studio.background = new Color("#050508");
  const origin = new Vector3();
  const panels = PANELS.map((panel) => {
    const mesh = new Mesh(
      geometryFor[panel.form](),
      new MeshBasicMaterial({ color: new Color(panel.color).multiplyScalar(panel.intensity), side: DoubleSide, toneMapped: false }),
    );
    mesh.position.set(...panel.position);
    mesh.scale.set(...panel.scale);
    // Panels without a rotation of their own face the sculpture.
    if (panel.rotation) mesh.rotation.set(...panel.rotation);
    else mesh.lookAt(origin);
    studio.add(mesh);
    return mesh;
  });

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(studio, 0, 0.1, 1000);
  generator.dispose();
  for (const mesh of panels) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  return target;
}

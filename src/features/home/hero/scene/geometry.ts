import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, TubeGeometry, Vector3 } from "three";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";

/**
 * Procedural construction of the "Chrysalis" sculpture.
 *
 * A petal is a curved sheet wrapped part-way around a sphere: it spans an
 * arc of longitude (u) and a band of latitude (v) whose centre and width
 * drift along its length, tapering to soft tips. Its surface is pushed in
 * and out by layered, domain-warped noise so it reads as folded metal
 * rather than a slice of a sphere. The edge of every petal gets a rolled
 * lip (a tube along the boundary) that catches highlights like a polished
 * hem. Everything is built once, on the CPU, at load.
 */

export interface PetalSpec {
  seed: number;
  /** Base radius of the sheet. */
  radius: number;
  /** Longitude where the petal starts and how far it wraps (radians). */
  phiStart: number;
  phiSpan: number;
  /** Latitude of the petal's centre line (0 = top, π = bottom). */
  thetaCenter: number;
  /** How far the centre line wanders up/down along the petal. */
  thetaDrift: number;
  /** Half-height of the band at its widest (radians). */
  halfWidth: number;
  /** Strength of the folds (fraction of radius). */
  fold: number;
}

export interface Detail {
  /** Segments along the petal / across it. */
  along: number;
  across: number;
  lipRadial: number;
}

export const DETAIL_HIGH: Detail = { along: 180, across: 48, lipRadial: 10 };
export const DETAIL_LOW: Detail = { along: 120, across: 32, lipRadial: 8 };

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function makeDisplacement(seed: number, fold: number) {
  const noise = new SimplexNoise({ random: mulberry32(seed) });
  const n3 = (x: number, y: number, z: number) => noise.noise3d(x, y, z);

  return (dir: Vector3) => {
    // Domain warp: bends the fold lines so they flow like draped fabric.
    const wx = dir.x + 0.55 * n3(dir.x * 0.7 + 3.1, dir.y * 0.7, dir.z * 0.7);
    const wy = dir.y + 0.55 * n3(dir.x * 0.7, dir.y * 0.7 + 7.7, dir.z * 0.7);
    const wz = dir.z + 0.55 * n3(dir.x * 0.7, dir.y * 0.7, dir.z * 0.7 + 1.3);

    const broad = n3(wx * 0.8, wy * 0.8, wz * 0.8); // large soft lobes
    const folds = n3(wx * 1.55, wy * 1.55, wz * 1.55); // medium, liquid folds
    // Ridged term: a few soft creases where the noise crosses zero.
    const ridge = 1 - Math.abs(n3(wx * 1.9 + 5, wy * 1.9, wz * 1.9));
    const crease = ridge * ridge * ridge;

    return fold * (0.6 * broad + 0.38 * folds + 0.16 * (crease - 0.35));
  };
}

/** Deterministic PRNG so the sculpture is identical on every load. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PetalGeometry {
  surface: BufferGeometry;
  lip: TubeGeometry;
}

export function buildPetal(spec: PetalSpec, detail: Detail): PetalGeometry {
  const { along, across } = detail;
  const displace = makeDisplacement(spec.seed, spec.fold);
  const positions: number[] = [];
  /** 0 in the middle of the sheet, 1 at its hem: loose edges flutter more. */
  const free: number[] = [];
  const grid: Vector3[][] = [];
  const dir = new Vector3();

  for (let i = 0; i <= along; i++) {
    const u = i / along;
    const phi = spec.phiStart + u * spec.phiSpan;
    // Band height tapers to rounded tips; edges ripple gently.
    const taper = Math.pow(Math.sin(Math.PI * u), 0.55);
    const center = spec.thetaCenter + spec.thetaDrift * Math.sin(u * Math.PI * 1.35 + spec.seed);
    const row: Vector3[] = [];
    for (let j = 0; j <= across; j++) {
      const v = j / across; // 0 → 1 across the band
      const edgeRipple = 0.025 * Math.sin(u * 6.5 + spec.seed * 3 + v * 2) * smoothstep(0.75, 1, Math.abs(v - 0.5) * 2);
      const theta = center + (v - 0.5) * 2 * (spec.halfWidth * taper + edgeRipple * taper);
      dir.set(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
      // Edges curl slightly outward, like a rolled hem.
      const curl = 0.05 * smoothstep(0.7, 1, Math.abs(v - 0.5) * 2);
      const r = spec.radius * (1 + displace(dir) + curl);
      const p = dir.clone().multiplyScalar(r);
      row.push(p);
      positions.push(p.x, p.y, p.z);
      const edge = Math.abs(v - 0.5) * 2;
      free.push(Math.max(edge * edge, 1 - Math.sin(Math.PI * u)));
    }
    grid.push(row);
  }

  const indices: number[] = [];
  const stride = across + 1;
  for (let i = 0; i < along; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const surface = new BufferGeometry();
  surface.setAttribute("position", new Float32BufferAttribute(positions, 3));
  surface.setAttribute("aFree", new Float32BufferAttribute(free, 1));
  surface.setIndex(indices);
  surface.computeVertexNormals();

  // Boundary loop: one long edge out, the other back.
  const boundary: Vector3[] = [];
  for (let i = 0; i <= along; i += 2) boundary.push(grid[i]![0]!);
  // Skip the tips on the way back: both edges meet there already.
  for (let i = along - 2; i >= 2; i -= 2) boundary.push(grid[i]![across]!);
  const curve = new CatmullRomCurve3(boundary, true, "centripetal");
  const lip = new TubeGeometry(curve, along * 2, spec.radius * 0.016, detail.lipRadial, true);

  return { surface, lip };
}

/**
 * Soft organic body for the glass layer and the core: an icosphere-like
 * sphere gently lobed by low-frequency noise. `segments` controls smoothness.
 */
export function buildBlob(radius: number, seed: number, amount: number, segments: number): BufferGeometry {
  const noise = new SimplexNoise({ random: mulberry32(seed) });
  const positions: number[] = [];
  const rows = segments;
  const cols = segments * 2;
  const dir = new Vector3();
  for (let i = 0; i <= rows; i++) {
    const theta = (i / rows) * Math.PI;
    for (let j = 0; j < cols; j++) {
      const phi = (j / cols) * Math.PI * 2;
      dir.set(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
      const d = amount * (0.7 * noise.noise3d(dir.x * 1.1, dir.y * 1.1, dir.z * 1.1) + 0.3 * noise.noise3d(dir.x * 2.3, dir.y * 2.3, dir.z * 2.3));
      positions.push(dir.x * radius * (1 + d), dir.y * radius * (1 + d), dir.z * radius * (1 + d));
    }
  }
  // Wrap columns (no seam) so normals are continuous all the way round.
  const indices: number[] = [];
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * cols + j;
      const b = i * cols + ((j + 1) % cols);
      const c = (i + 1) * cols + j;
      const d = (i + 1) * cols + ((j + 1) % cols);
      // Counter-clockwise from outside → outward-facing normals.
      if (i !== 0) indices.push(a, b, c);
      if (i !== rows - 1) indices.push(b, d, c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

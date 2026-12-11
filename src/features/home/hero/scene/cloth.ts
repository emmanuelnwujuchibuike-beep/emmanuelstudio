import { type IUniform, type Material, type WebGLProgramParametersWithUniforms } from "three";

/**
 * Soft-fabric motion, computed on the GPU.
 *
 * Every vertex is pushed through a smooth, time-varying 3D field: travelling
 * waves that roll across the form, a slow wringing twist and a gentle
 * stretch. Because it is a field in space (not per-mesh noise), surfaces
 * that share an edge, such as a petal and its rolled lip, stay joined.
 * Normals are rebuilt from the same field, so reflections slide over the
 * folds as they move.
 */
export interface ClothUniforms {
  [name: string]: IUniform<number>;
  uClothTime: IUniform<number>;
  /** Wave height, in scene units. */
  uClothAmp: IUniform<number>;
  /** Twist strength (1 = full). */
  uClothTwist: IUniform<number>;
  /** Stretch/squash strength. */
  uClothStretch: IUniform<number>;
}

export function createClothUniforms(amp: number, twist: number, stretch: number): ClothUniforms {
  return {
    uClothTime: { value: 0 },
    uClothAmp: { value: amp },
    uClothTwist: { value: twist },
    uClothStretch: { value: stretch },
  };
}

export function setClothTime(uniforms: ClothUniforms, time: number) {
  uniforms.uClothTime.value = time;
}

const CLOTH_PARS = /* glsl */ `
  uniform float uClothTime;
  uniform float uClothAmp;
  uniform float uClothTwist;
  uniform float uClothStretch;
  #ifdef CLOTH_FREE
    attribute float aFree;
  #endif

  vec3 clothDeform(vec3 p, float free) {
    float t = uClothTime;

    // Warp the domain so the waves bend like drapery instead of running straight.
    vec3 q = p + 0.35 * sin(p.yzx * 1.7 + t * vec3(0.31, 0.27, 0.35));
    float a = sin(dot(q, vec3(1.1, 1.9, 0.6)) - t * 0.95);
    float b = sin(dot(q, vec3(-1.7, 0.8, 1.5)) - t * 0.7 + 1.3);
    float c = sin(dot(q, vec3(2.4, -1.6, 2.1)) - t * 1.15 + 0.7);

    vec3 outward = p / max(length(p), 1e-4);
    vec3 wave = outward * (0.55 * a + 0.35 * b + 0.2 * c) + 0.4 * vec3(b, 0.5 * a, c);
    p += wave * uClothAmp * mix(0.6, 1.0, free);

    // Wring: upper and lower halves sway out of step.
    float angle = uClothTwist * (0.16 * sin(t * 0.37) + 0.26 * sin(p.y * 1.5 - t * 0.62));
    float s = sin(angle);
    float co = cos(angle);
    p.xz = mat2(co, -s, s, co) * p.xz;

    // Slow stretch along one axis, volume roughly preserved.
    float k = uClothStretch * sin(t * 0.48);
    p *= vec3(1.0 - 0.5 * k, 1.0 + k, 1.0 - 0.5 * k);
    return p;
  }
`;

const CLOTH_NORMAL = /* glsl */ `
  #ifdef CLOTH_FREE
    float clothFree = aFree;
  #else
    float clothFree = 1.0;
  #endif
  vec3 clothPosition = clothDeform(position, clothFree);
  {
    vec3 n0 = normalize(normal);
    vec3 helper = abs(n0.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t1 = normalize(cross(helper, n0));
    vec3 t2 = cross(n0, t1);
    const float e = 0.01;
    vec3 d1 = clothDeform(position + t1 * e, clothFree) - clothPosition;
    vec3 d2 = clothDeform(position + t2 * e, clothFree) - clothPosition;
    objectNormal = normalize(cross(d1, d2));
  }
`;

/** Adds cloth motion to any built-in lit material's vertex shader. */
export function injectCloth(
  shader: WebGLProgramParametersWithUniforms,
  uniforms: ClothUniforms,
  free: boolean,
) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader =
    (free ? "#define CLOTH_FREE\n" : "") +
    shader.vertexShader
      .replace("#include <common>", `#include <common>\n${CLOTH_PARS}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${CLOTH_NORMAL}`)
      .replace("#include <begin_vertex>", "vec3 transformed = clothPosition;");
}

/** Props for a JSX material that should move like cloth. */
export function clothMaterialProps(uniforms: ClothUniforms, free: boolean) {
  return {
    onBeforeCompile: (shader: WebGLProgramParametersWithUniforms) => injectCloth(shader, uniforms, free),
    customProgramCacheKey: () => `cloth-${free ? "free" : "solid"}`,
  };
}

/**
 * Adds cloth motion to a material that already has its own onBeforeCompile
 * (drei's transmission glass), keeping the original patch. Must run before
 * the material first compiles; safe to call more than once.
 */
export function applyCloth(material: Material, uniforms: ClothUniforms) {
  if (material.userData.cloth === uniforms) return;
  const original: Material["onBeforeCompile"] =
    material.userData.clothOriginal ?? material.onBeforeCompile;
  material.userData.clothOriginal = original;
  material.userData.cloth = uniforms;
  const originalKey = original.toString();
  material.onBeforeCompile = function (shader, renderer) {
    original.call(material, shader, renderer);
    injectCloth(shader, uniforms, false);
  };
  material.customProgramCacheKey = () => `cloth-wrapped-${originalKey}`;
  material.needsUpdate = true;
}

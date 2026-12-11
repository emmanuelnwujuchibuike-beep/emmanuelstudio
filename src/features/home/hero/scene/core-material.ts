import { AdditiveBlending, Color, ShaderMaterial } from "three";

/**
 * The luminous core: an emissive surface that slowly churns (vertex
 * displacement driven by layered sine fields, no textures) and glows hot
 * electric-white where it faces the viewer, cooling to violet at the rim.
 * Output exceeds 1.0 so tone mapping gives a soft, non-neon bloom feel
 * without a post-processing pass.
 */
export function createCoreMaterial(inner: string, outer: string): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uInner: { value: new Color(inner) },
      uOuter: { value: new Color(outer) },
      uIntensity: { value: 3 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vField;

      float field(vec3 p, float t) {
        return sin(p.x * 3.1 + t * 0.9) * sin(p.y * 2.7 - t * 0.7) * sin(p.z * 3.4 + t * 0.6)
             + 0.5 * sin(p.x * 6.3 - t * 1.1 + p.y * 2.0) * sin(p.z * 5.7 + t * 0.8);
      }

      void main() {
        float f = field(position, uTime);
        vField = f;
        vec3 displaced = position + normal * f * 0.085;
        vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uInner;
      uniform vec3 uOuter;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vField;

      void main() {
        float facing = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
        float heat = pow(facing, 1.6);
        vec3 color = mix(uOuter, uInner, heat);
        // Slow internal bands of brightness.
        color *= 0.85 + 0.3 * smoothstep(-1.0, 1.2, vField);
        gl_FragColor = vec4(color * uIntensity * (0.55 + 0.75 * heat), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Soft volumetric halo around the core: a camera-facing disc with a radial
 * falloff, blended additively. Gives the "inner light" its atmosphere.
 */
export function createHaloMaterial(color: string): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uColor: { value: new Color(color) }, uStrength: { value: 0.85 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float a = pow(clamp(1.0 - d, 0.0, 1.0), 2.4) * uStrength;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
}

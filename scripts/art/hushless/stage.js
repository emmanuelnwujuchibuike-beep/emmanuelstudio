// The stage for the Hushless and Rodo films: lens, light, cloth and solid type.
// Every frame is the average of many renders, each with the shutter, the lens
// and the lamps nudged, which gives true motion blur, depth of field, soft
// shadows and clean edges from one simple picture.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { Reflector } from "three/addons/objects/Reflector.js";

export { THREE };
export const W = 1920, H = 1080;
export const K = "#0c0b0b", BONE = "#ece7de", RED = "#d8341a";
export const { sin, cos, min, max, exp, abs, floor, PI, pow } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (x) => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10));
export const out = (x) => 1 - pow(1 - clamp(x), 4);
export const spring = (x, f = 11, d = 6) => (x <= 0 ? 0 : 1 - exp(-d * x) * cos(f * x));
export const hash = (i) => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
export const bounce = (x) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};
/** A hand on the camera: slow, small, never still. */
export const hand = (T, s) => sin(T * 1.3 + s) * 0.5 + sin(T * 2.7 + s * 3.1) * 0.3 + sin(T * 4.9 + s * 7.7) * 0.12;

// ---- Renderer -------------------------------------------------------------
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.autoClear = false;
document.body.append(renderer.domElement);

export const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
export const camera = new THREE.PerspectiveCamera(32, W / H, 0.02, 60);

/** Titles have a scene of their own, always in focus and always well lit. */
export const titles = new THREE.Scene();
titles.environment = env;
titles.environmentIntensity = 0.35;
export const rig = new THREE.Group();
titles.add(rig);
const key = new THREE.DirectionalLight("#fff4e4", 2.3), rim = new THREE.DirectionalLight("#ff9a7a", 1.6);
key.position.set(-4, 6, 7);
rim.position.set(7, 3, -2);
rig.add(key, key.target, rim, rim.target);

const target = (w, h, depth) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const sample = target(W, H, true), accum = target(W, H, false);
const mips = [1, 2, 3, 4, 5, 6].map((n) => [target(W >> n, H >> n, false), target(W >> n, H >> n, false)]);
const pass = (fragmentShader, uniforms, extra = {}) =>
  new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra,
      vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: "varying vec2 v;\n" + fragmentShader,
    }),
  );
const none = () => ({ value: null });
const add = pass("uniform sampler2D a; uniform float k; void main(){ gl_FragColor = vec4(min(texture2D(a, v).rgb, vec3(24.)) * k, 1.); }", { a: none(), k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
const down = pass(`uniform sampler2D a; uniform vec2 px; uniform float cut;
  void main(){
    vec3 c = texture2D(a, v).rgb * 4.;
    c += texture2D(a, v + px).rgb + texture2D(a, v - px).rgb + texture2D(a, v + px * vec2(1., -1.)).rgb + texture2D(a, v - px * vec2(1., -1.)).rgb;
    c /= 8.; float l = max(c.r, max(c.g, c.b));
    gl_FragColor = vec4(cut > 0. ? c * smoothstep(cut, cut * 2.2, l) : c, 1.);
  }`, { a: none(), px: { value: new THREE.Vector2() }, cut: { value: 0 } });
const up = pass(`uniform sampler2D a, b; uniform vec2 px;
  void main(){
    vec3 c = texture2D(a, v + px * vec2(-2., 0.)).rgb + texture2D(a, v + px * vec2(2., 0.)).rgb + texture2D(a, v + px * vec2(0., 2.)).rgb + texture2D(a, v + px * vec2(0., -2.)).rgb;
    c += 2. * (texture2D(a, v + px).rgb + texture2D(a, v - px).rgb + texture2D(a, v + px * vec2(1., -1.)).rgb + texture2D(a, v - px * vec2(1., -1.)).rgb);
    gl_FragColor = vec4(c / 12. * 1.05 + texture2D(b, v).rgb, 1.);
  }`, { a: none(), b: none(), px: { value: new THREE.Vector2() } });
const finish = pass(`
  uniform sampler2D a, bloom; uniform float exposure, glow, seed, flash, fade, grain, vig, warm;
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
  vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  void main(){
    vec2 d = v - .5; float r = dot(d, d);
    vec2 s = d * r * .006;
    vec3 c = vec3(texture2D(a, v + s).r, texture2D(a, v).g, texture2D(a, v - s).b);
    c += texture2D(bloom, v).rgb * glow;
    c *= exposure * (1. - vig * smoothstep(.08, .62, r));
    c = aces(c);
    float l = dot(c, vec3(.2126, .7152, .0722));
    // The grade: cool in the shadows, warm in the lights, a little richer.
    c = mix(vec3(l), c, 1.1);
    c += (1. - smoothstep(0., .45, l)) * vec3(-.006, 0., .010) + smoothstep(.45, 1., l) * vec3(.012, .004, -.014) * warm;
    c = mix(c, vec3(.98, .94, .88), flash);
    c *= fade;
    c = pow(max(c, 0.), vec3(1. / 2.2));
    c += (rnd(gl_FragCoord.xy) + rnd(gl_FragCoord.xy + 7.7) - 1.) * grain * (1. - l * .6);
    gl_FragColor = vec4(c, 1.);
  }`, { a: none(), bloom: none(), exposure: { value: 1 }, glow: { value: 0.05 }, seed: { value: 0 }, flash: { value: 0 }, fade: { value: 1 }, grain: { value: 0.022 }, vig: { value: 0.75 }, warm: { value: 1 } });

// ---- A frame --------------------------------------------------------------
/** What the shot asks for; film.js fills it in. */
export const shot = { p: [0, 0, 5], l: [0, 0, 0], fov: 32, focus: 5, ap: 0, roll: 0, scene: null, look: {} };
const jitter = { x: 0, y: 0 };
/** Puts a lamp somewhere; size softens its shadow. */
export const lamp = (light, x, y, z, size = 0.15) => light.position.set(x + jitter.x * size, y + jitter.y * size, z + (jitter.x - jitter.y) * size * 0.5);

const right = new THREE.Vector3(), above = new THREE.Vector3(), fwd = new THREE.Vector3();
export function renderFrame(T, N, update) {
  renderer.setRenderTarget(accum);
  renderer.setClearColor(0, 1);
  renderer.clear();
  for (let i = 0; i < N; i++) {
    const golden = i * 2.39996 + 0.7, rad = Math.sqrt((i + 0.5) / N);
    jitter.x = cos(golden) * rad;
    jitter.y = sin(golden) * rad;
    update(T + ((((i * 0.618034) % 1) - 0.5) * 0.5) / 30);
    camera.fov = shot.fov;
    camera.position.set(...shot.p);
    camera.up.set(sin(shot.roll), cos(shot.roll), 0);
    camera.lookAt(...shot.l);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, above, fwd);
    // Titles sit exactly where the lens is sharp: 1920 × 1080, in hundredths.
    const tall = 2 * shot.focus * Math.tan((shot.fov * PI) / 360);
    rig.position.copy(camera.position).addScaledVector(fwd, -shot.focus);
    rig.quaternion.copy(camera.quaternion);
    rig.scale.setScalar(tall / 10.8);
    const dx = jitter.x * shot.ap, dy = jitter.y * shot.ap, P = camera.projectionMatrix.elements;
    camera.position.addScaledVector(right, dx).addScaledVector(above, dy);
    camera.updateMatrixWorld();
    P[8] += -(P[0] * dx) / shot.focus + ((((i * 0.7548) % 1) - 0.5) * 2) / W;
    P[9] += -(P[5] * dy) / shot.focus + ((((i * 0.5698) % 1) - 0.5) * 2) / H;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    renderer.setRenderTarget(sample);
    renderer.setClearColor(shot.look.clear ?? 0x000000, 1);
    renderer.clear();
    renderer.render(shot.scene, camera);
    if (rig.children.some((c) => c.userData.title && c.visible)) {
      renderer.clearDepth();
      renderer.render(titles, camera);
    }
    renderer.setRenderTarget(accum);
    add.material.uniforms.a.value = sample.texture;
    add.material.uniforms.k.value = 1 / N;
    add.render(renderer);
  }
  let from = accum.texture;
  mips.forEach(([t], n) => {
    const u = down.material.uniforms;
    u.a.value = from;
    u.px.value.set(1 / t.width, 1 / t.height);
    u.cut.value = n ? 0 : 1.15;
    renderer.setRenderTarget(t);
    down.render(renderer);
    from = t.texture;
  });
  for (let n = mips.length - 2; n >= 0; n--) {
    const u = up.material.uniforms;
    u.a.value = from;
    u.b.value = mips[n][0].texture;
    u.px.value.set(0.5 / mips[n + 1][0].width, 0.5 / mips[n + 1][0].height);
    renderer.setRenderTarget(mips[n][1]);
    up.render(renderer);
    from = mips[n][1].texture;
  }
  const u = finish.material.uniforms, look = { exposure: 1, glow: 0.055, flash: 0, fade: 1, vig: 0.85, warm: 1, ...shot.look };
  u.a.value = accum.texture;
  u.bloom.value = from;
  u.seed.value = (T * 91.7) % 10;
  for (const n of ["exposure", "glow", "flash", "fade", "vig", "warm"]) u[n].value = look[n];
  renderer.setRenderTarget(null);
  finish.render(renderer);
}

// ---- Cloth ----------------------------------------------------------------
const canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
const texture = (c, srgb) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};
export const pictures = {};
export async function load(list) {
  for (const [n, src] of Object.entries(list)) {
    const i = new Image();
    i.src = src;
    await i.decode();
    pictures[n] = i;
  }
}

const cut = {};
/** Reads a garment's picture once: its colours, its bulk and its folds. */
function tailor(name, grey) {
  const id = name + (grey ? "-grey" : "");
  if (cut[id]) return cut[id];
  const p = pictures[name], w = p.width, h = p.height, N = w * h;
  const read = (blur, what = p) => {
    const x = canvas(w, h).getContext("2d", { willReadFrequently: true });
    x.filter = blur ? `blur(${blur}px)` : "none";
    x.drawImage(what, 0, 0);
    return x.getImageData(0, 0, w, h).data;
  };
  const px = read(0), dark = name === "flame" || name === "trousers";
  const light = (i) => (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
  const draw = (fn) => {
    const c = canvas(w, h), x = c.getContext("2d"), d = x.createImageData(w, h);
    for (let i = 0; i < N; i++) {
      d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = fn(i);
      d.data[i * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    return c;
  };
  // Folds: what the photograph's own shading says, with the print taken out.
  const shade = draw((i) => (px[i * 4 + 3] < 128 ? (dark ? 60 : 110) : dark ? min(255, (light(i) > 0.2 ? 0.07 : light(i)) * 900) : light(i) * 255));
  const marl = name === "greytee"; // a speckled knit: its streaks are colour, not folds
  const fine = read(dark ? 5 : marl ? 6 : 1.6, shade), wide = read(dark ? 46 : 26, shade);
  const mask = draw((i) => px[i * 4 + 3]);
  const edge = read(16, mask), body = read(90, mask);
  const tall = new Float32Array(N);
  for (let i = 0; i < N; i++) tall[i] = ((fine[i * 4] - wide[i * 4]) / 255) * (dark ? 22 : marl ? 14 : 30) + Math.sqrt(clamp(edge[i * 4] / 127.5 - 1)) * 16 + (body[i * 4] / 255) * 60;
  const nc = canvas(w, h), nx = nc.getContext("2d"), nd = nx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const gx = (tall[y * w + min(w - 1, x + 1)] - tall[y * w + max(0, x - 1)]) / 2, gy = (tall[min(h - 1, y + 1) * w + x] - tall[max(0, y - 1) * w + x]) / 2;
      const k = 127.5 / Math.hypot(gx, gy, 1);
      nd.data[i * 4] = 127.5 - gx * k;
      nd.data[i * 4 + 1] = 127.5 + gy * k;
      nd.data[i * 4 + 2] = 127.5 + k;
      nd.data[i * 4 + 3] = 255;
    }
  nx.putImageData(nd, 0, 0);
  // Colour, bled outward so the cut edge has no pale fringe.
  const cc = canvas(w, h), cx = cc.getContext("2d");
  for (const b of [24, 10, 4, 2, 0]) {
    cx.filter = b ? `blur(${b}px)` : "none";
    cx.drawImage(p, 0, 0);
  }
  const C = cx.getImageData(0, 0, w, h);
  for (let i = 0; i < N; i++) {
    if (grey) {
      const f = 74 + (fine[i * 4] - wide[i * 4]) * 0.3;
      C.data[i * 4] = f;
      C.data[i * 4 + 1] = f * 1.01;
      C.data[i * 4 + 2] = f * 1.03;
    }
    C.data[i * 4 + 3] = clamp((px[i * 4 + 3] / 255 - 0.35) / 0.5) * 255;
  }
  cx.putImageData(C, 0, 0);
  const glow = draw((i) => clamp((light(i) - 0.45) / 0.3) * px[i * 4 + 3]);
  const bulk = (u, v) => body[(min(h - 1, floor((1 - v) * h)) * w + min(w - 1, floor(u * w))) * 4] / 255;
  let top = 0, n = 0;
  for (let y = 0; y < h && !n; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 128) { top += x; n++; }
  return (cut[id] = { map: texture(cc, true), normalMap: texture(nc), glow: texture(glow), ratio: w / h, bulk, apex: n ? top / n / w : 0.5 });
}

/** A garment on a hook at (0, 0), `height` metres tall. Hanger "wood", "clip",
 *  "hook" (a chrome hook into a hanger that is part of the photo) or null. */
export function garment(name, height, { grey = false, hanger = "wood" } = {}) {
  const t = tailor(name, grey), w = height * t.ratio, n = 56;
  const g = new THREE.PlaneGeometry(w, height, n, n);
  g.translate(0, -height / 2, 0);
  const pos = g.attributes.position, uv = g.attributes.uv, rest = pos.array.slice(), depth = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) depth[i] = t.bulk(uv.getX(i), uv.getY(i)) * height * 0.13;
  const m = new THREE.MeshPhysicalMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.15, 1.15), roughness: 0.9, specularIntensity: 0.55, alphaTest: 0.5, side: THREE.DoubleSide, sheen: 0.16, sheenRoughness: 0.5, sheenColor: new THREE.Color("#8a8580"), emissive: "#000", emissiveMap: t.glow, envMapIntensity: 0.35 });
  m.shadowSide = THREE.DoubleSide;
  const cloth = new THREE.Mesh(g, m);
  cloth.castShadow = cloth.receiveShadow = true;
  cloth.position.z = -height * 0.06;
  if (hanger === "hook") cloth.position.x = (0.5 - t.apex) * w;
  cloth.frustumCulled = false;
  const swing = new THREE.Group();
  swing.add(cloth);
  const wood = new THREE.MeshPhysicalMaterial({ color: "#8d5a2c", roughness: 0.42, clearcoat: 0.4 }), chrome = new THREE.MeshStandardMaterial({ color: "#b9b9bd", metalness: 1, roughness: 0.22 });
  const tube = (pts, r, mat) => {
    const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 10), mat);
    o.castShadow = true;
    swing.add(o);
  };
  const z = hanger === "hook" ? -height * 0.06 : -height * 0.07, hook = hanger ? 0.17 : 0;
  if (hanger) {
    tube([[0, hook - 0.07], [0.035, hook - 0.055], [0.045, hook - 0.015], [0.015, hook + 0.02], [-0.02, hook]].map(([x, y]) => [x - 0.012, y - 0.005, z]), 0.005, chrome);
    tube([[-0.012, hook - 0.075, z], [0, 0.06, z], [0, 0, z]], 0.005, chrome);
    if (hanger === "wood") tube([[-w * 0.3, -height * 0.075, z], [-w * 0.15, -height * 0.02, z], [0, 0, z], [w * 0.15, -height * 0.02, z], [w * 0.3, -height * 0.075, z]], 0.016, wood);
    if (hanger === "clip") {
      tube([[-w * 0.3, -0.004, z], [0, 0, z], [w * 0.3, -0.004, z]], 0.006, chrome);
      for (const s of [-1, 1]) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.03), chrome);
        c.position.set(s * w * 0.27, -0.03, -height * 0.015);
        c.castShadow = true;
        swing.add(c);
      }
    }
  }
  swing.position.y = -hook;
  const whole = new THREE.Group();
  whole.add(swing);
  whole.userData = {
    m, height, w,
    /** Moves the cloth like fabric in a breeze. The shoulders stay on the
     *  hanger; below them the body billows with each gust, ripples run down
     *  to the hem, the hem flutters and the sleeves lift. `wave` sets how
     *  strong the breeze is, `sway` how far the whole hanger rocks. */
    hang(T, { sway = 0.02, wave = 0.02, seed = 0, twist = 0, kick = 0 } = {}) {
      const B = 0.4 + wave * 10, s = seed * 1.37;
      const gust = 0.62 + 0.3 * sin(T * 0.83 + s) * sin(T * 0.37 + 1.3 + s) + 0.12 * sin(T * 2.3 + s * 2);
      whole.rotation.z = sin(T * 1.6 + s) * sway * 0.6 + kick + gust * B * 0.01;
      whole.rotation.y = twist + sin(T * 1.1 + s * 2) * sway * 0.6;
      for (let i = 0; i < pos.count; i++) {
        const x = rest[i * 3], y = rest[i * 3 + 1], u = x / w, v = -y / height;
        const k = smooth((v - 0.1) / 0.9), k2 = k * k, side = clamp((Math.abs(u) - 0.27) / 0.2), sleeve = side * smooth((v - 0.06) / 0.2) * (1 - smooth((v - 0.5) / 0.2));
        const ph = T * 2.5 - v * 5.6 - u * 2.4 + s;
        const billow = 0.05 * gust * k * Math.sqrt(k) * (1 - 1.2 * u * u) + 0.026 * sin(ph) * k2 + 0.009 * sin(T * 5.6 - v * 10 + u * 8 + s * 3) * k2 * k + 0.03 * sleeve * sin(T * 3.4 + u * 6 + s);
        const drift = 0.018 * gust * k2 + 0.009 * sin(ph * 0.8 + 1) * k2 + 0.006 * sleeve * sin(T * 2.9 + s);
        pos.array[i * 3] = x + height * B * drift;
        pos.array[i * 3 + 1] = y + height * B * 0.007 * k2 * sin(ph + 0.7);
        pos.array[i * 3 + 2] = depth[i] + height * B * billow;
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
  return whole;
}

// ---- Solid type -----------------------------------------------------------
const PX = 260;
const pen = canvas(PX * 2, PX * 2).getContext("2d", { willReadFrequently: true });
const font = (w) => `${w} ${PX}px Film`;
const outlines = {}, solids = {};
/** Traces a letter from the font: closed loops, in ems. */
function trace(ch, weight) {
  const id = ch + weight;
  if (outlines[id]) return outlines[id];
  const S = PX * 2;
  pen.clearRect(0, 0, S, S);
  pen.font = font(weight);
  pen.fillStyle = "#fff";
  pen.textAlign = "center";
  pen.fillText(ch, PX, PX * 1.4);
  const d = pen.getImageData(0, 0, S, S).data, A = (x, y) => d[(y * S + x) * 4 + 3] / 255;
  const next = new Map();
  const pairs = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 1], [2, 3]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] };
  const l = (a, b) => (0.5 - a) / (b - a);
  for (let y = 0; y < S - 1; y++)
    for (let x = 0; x < S - 1; x++) {
      const v = [A(x, y), A(x + 1, y), A(x + 1, y + 1), A(x, y + 1)];
      const code = v.reduce((s, q, n) => s | ((q > 0.5 ? 1 : 0) << n), 0);
      if (!code || code === 15) continue;
      const e = [() => [x + l(v[0], v[1]), y], () => [x + 1, y + l(v[1], v[2])], () => [x + l(v[3], v[2]), y + 1], () => [x, y + l(v[0], v[3])]];
      for (const [a, b] of pairs[code]) {
        // Crossings are named by the pixel edge they sit on, so none collide.
        const on = (n) => [`${x},${y},h`, `${x + 1},${y},v`, `${x},${y + 1},h`, `${x},${y},v`][n];
        next.set(on(a), [e[a](), on(b)]);
      }
    }
  const loops = [];
  while (next.size) {
    let k = next.keys().next().value;
    const loop = [];
    while (next.has(k)) {
      const [a, b] = next.get(k);
      next.delete(k);
      loop.push(a);
      k = b;
    }
    if (loop.length > 12) loops.push(loop);
  }
  // Keeps only the points that matter.
  const thin = (pts, eps) => {
    const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
    keep[0] = keep[pts.length - 1] = 1;
    while (stack.length) {
      const [a, b] = stack.pop(), [ax, ay] = pts[a], [bx, by] = pts[b], len = Math.hypot(bx - ax, by - ay) || 1;
      let far = 0, at = 0;
      for (let i = a + 1; i < b; i++) {
        const q = len < 1.5 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len;
        if (q > far) { far = q; at = i; }
      }
      if (far > eps) { keep[at] = 1; stack.push([a, at], [at, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  };
  return (outlines[id] = loops.map((q) => thin(q, 0.28).map(([x, y]) => new THREE.Vector2((x - PX) / PX, (PX * 1.4 - y) / PX))));
}
function solid(ch, weight, depth, bevel) {
  const id = [ch, weight, depth, bevel].join("|");
  if (solids[id]) return solids[id];
  const loops = trace(ch, weight), area = THREE.ShapeUtils.area;
  const inside = (p, l) => {
    let c = false;
    for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i].y > p.y !== l[j].y > p.y && p.x < ((l[j].x - l[i].x) * (p.y - l[i].y)) / (l[j].y - l[i].y) + l[i].x) c = !c;
    return c;
  };
  const outer = loops.filter((l) => loops.filter((o) => o !== l && inside(l[0], o)).length % 2 === 0);
  const shapes = outer.map((o) => {
    const s = new THREE.Shape(area(o) > 0 ? o : [...o].reverse());
    s.holes = loops.filter((l) => !outer.includes(l) && inside(l[0], o)).map((l) => new THREE.Path(area(l) < 0 ? l : [...l].reverse()));
    return s;
  });
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelOffset: -bevel * 0.8, bevelSegments: 3, steps: 1 });
  g.translate(0, 0, -depth / 2);
  return (solids[id] = g);
}
/** Text as separate solid letters. Returns a group, with .letters on it. */
export function type(s, size, color, { weight = 800, depth = 0.16, bevel = 0.014, align = "left", track = -0.004, emissive = 0.25, rough = 0.42, metal = 0, shadow = true } = {}) {
  const g = new THREE.Group(), weights = Array.isArray(weight) ? weight : [...s].map(() => weight);
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, emissive: color, emissiveIntensity: emissive, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  let x = 0, word = 0, n = 0;
  const letters = [];
  const wide = (q) => pen.measureText(q).width / PX;
  [...s].forEach((ch, i) => {
    pen.font = font(weights[i]);
    const w = wide(ch) + track;
    if (i && s[i - 1] !== " " && ch !== " " && weights[i] === weights[i - 1]) x += wide(s[i - 1] + ch) - wide(s[i - 1]) - wide(ch);
    if (ch === " ") { word++; n = 0; }
    else {
      const o = new THREE.Mesh(solid(ch, weights[i], depth, bevel), m);
      o.scale.setScalar(size);
      o.castShadow = o.receiveShadow = shadow;
      g.add(o);
      letters.push({ o, x: (x + w / 2) * size, i, n: n++, word, size });
    }
    x += w;
  });
  const width = x * size, shift = align === "center" ? -width / 2 : align === "right" ? -width : 0;
  for (const l of letters) l.o.position.x = l.x += shift;
  return Object.assign(g, { letters, width, m });
}

// ---- How words move ---------------------------------------------------------
export const put = (l, x = 0, y = 0, z = 0, rz = 0, sx = 1, sy = sx, rx = 0, ry = 0) => {
  l.o.visible = sx > 0.01 && sy > 0.01;
  l.o.position.set(l.x + x * l.size, y * l.size, z * l.size);
  l.o.rotation.set(rx, ry, rz);
  l.o.scale.set(l.size * max(sx, 0.001), l.size * max(sy, 0.001), l.size * max(sx, 0.001));
};
const hide = (l) => { l.o.visible = false; };
export const moves = {
  /** Hinges up out of nothing, softly. */
  whisper(l, t) {
    const k = smooth((t - l.n * 0.03) / 0.5);
    if (k < 0.02) return hide(l);
    put(l, 0, 0, 0, 0, 1, 1, (1 - k) * -1.55);
  },
  /** Dragged in by the collar: late letters stretch, lean and swing to a stop. */
  drag(l, t, dir = 1) {
    const q = t - l.n * 0.035, at = (x) => spring(x, 8.5, 5.2);
    if (q <= 0) return hide(l);
    const v = at(q + 0.02) - at(q - 0.02);
    put(l, dir * (1 - at(q)) * 14, 0, 0, dir * v * 1.5, 1 + abs(v) * 0.9, 1 - min(0.35, abs(v) * 0.5), 0, dir * v * 1.2);
  },
  /** Dropped from above: bounces, and squashes where it lands. */
  fall(l, t) {
    const q = (t - l.n * 0.035) / 0.62;
    if (q <= 0) return hide(l);
    const b = bounce(q), hit = [0.364, 0.727, 0.909].reduce((s, p) => s + exp(-abs(q - p) * 22) * (p < 0.5 ? 0.34 : 0.14), 0);
    put(l, 0, (1 - b) * 6, 0, (1 - b) * (l.n % 2 ? 0.4 : -0.4), 1 + hit * 0.6, 1 - hit);
  },
  /** Pops up from the line with a spring. */
  pop(l, t) {
    const k = spring(t - l.n * 0.026, 14, 7);
    if (k <= 0) return hide(l);
    put(l, 0, (1 - k) * -0.6, 0, (1 - k) * -0.35, k);
  },
  /** Slammed on from in front of the lens. */
  slam(l, t) {
    if (t <= 0) return hide(l);
    const k = out(t / 0.16), r = t > 0.16 ? exp(-(t - 0.16) * 9) * sin((t - 0.16) * 34) : 0;
    put(l, 0, 0, (1 - k) * 5, 0, 1 + (1 - k) * 1.5 + r * 0.1, 1 + (1 - k) * 1.5 - r * 0.2);
  },
  /** A tube of neon, struck. */
  neon(l, t) {
    const q = t - l.n * 0.05;
    if (q <= 0 || (q < 0.35 && hash(floor(q * 30) + l.i * 7) < 0.45)) return hide(l);
    put(l);
  },
  /** Arrives hurt. */
  torn(l, t) {
    const k = spring(t - l.n * 0.03, 15, 5), q = hash(l.i * 3.3) - 0.5;
    if (k <= 0) return hide(l);
    put(l, (1 - k) * q * 6, (1 - k) * 1.6 + q * 0.16 * k, 0, (1 - k) * q * 5 + q * 0.24 * k, 0.6 + 0.4 * k);
  },
};
/** After `end`, the word lets go and falls away. */
export const letGo = (l, t) => {
  const q = t - hash(l.i) * 0.1;
  if (q <= 0) return;
  l.o.position.y -= q * q * 30;
  l.o.position.x += (hash(l.i * 5) - 0.5) * q * 4;
  l.o.rotation.z += (hash(l.i * 9) - 0.5) * q * 8;
  l.o.rotation.x += q * 4;
};

const spoken = new Map();
export const clearTitles = () => { for (const g of spoken.values()) g.visible = false; };
/** A line of dialogue, spoken from t0 to t1. x, y: pixels from the top left. */
export function say(s, x, y, size, color, T, t0, t1, move = "pop", { weight = 800, end = 99, dir = 1, emissive = 0.3, lead = 0.06, after } = {}) {
  const id = [s, x, y, size, color, weight].join("|");
  let g = spoken.get(id);
  if (!g) {
    g = type(s, size / 100, color, { weight, emissive, shadow: false });
    g.position.set((x - W / 2) / 100, (H / 2 - y) / 100, 0);
    g.userData.title = true;
    g.visible = false;
    rig.add(g);
    spoken.set(id, g);
  }
  if (T < t0 - lead - 0.1 || T > end + 1.2) return g;
  g.visible = true;
  const starts = [];
  let seen = 0;
  for (const w of s.split(" ")) {
    starts.push(t0 + ((t1 - t0) * seen) / s.length - lead);
    seen += w.length + 1;
  }
  for (const l of g.letters) {
    l.o.visible = true;
    moves[move](l, T - starts[l.word], dir);
    after?.(l, T);
    letGo(l, T - end);
  }
  return g;
}

// ---- Set pieces -------------------------------------------------------------
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function concrete(tint = "#8d8780") {
  const S = 2048, c = canvas(S, S), x = c.getContext("2d");
  x.fillStyle = tint;
  x.fillRect(0, 0, S, S);
  for (const [n, a, mode] of [[5, 0.32, "soft-light"], [13, 0.26, "soft-light"], [34, 0.18, "soft-light"], [110, 0.12, "soft-light"], [600, 0.12, "soft-light"], [1800, 0.16, "soft-light"]]) {
    const q = canvas(n, n), qx = q.getContext("2d"), d = qx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = rand() * 255;
      d.data[i * 4 + 3] = 255;
    }
    qx.putImageData(d, 0, 0);
    x.globalCompositeOperation = mode;
    x.globalAlpha = a;
    x.imageSmoothingQuality = "high";
    x.drawImage(q, 0, 0, S, S);
  }
  x.globalCompositeOperation = "multiply";
  x.globalAlpha = 1;
  for (let i = 0; i < 240; i++) {
    x.fillStyle = `rgba(40,36,32,${rand() * 0.4})`;
    x.beginPath();
    x.arc(rand() * S, rand() * S, 0.6 + rand() * rand() * 5, 0, 7);
    x.fill();
  }
  x.fillStyle = "rgba(18,16,15,.85)";
  x.fillRect(0, 0, 5, S);
  x.fillRect(0, 0, S, 5);
  for (const u of [0.14, 0.86]) for (const v of [0.22, 0.78]) {
    x.beginPath();
    x.arc(u * S, v * S, 13, 0, 7);
    x.fill();
  }
  const m = texture(c, true);
  m.wrapS = m.wrapT = THREE.RepeatWrapping;
  return m;
}
/** A seamless studio sweep: floor at 0, back wall at z = -2.8. */
export function cove(color) {
  const n = 90, g = new THREE.BufferGeometry(), P = [], I = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, R = 1.6;
    let y = 0, z = -1.2 - R;
    if (k < 0.4) z = mix(9, -1.2, k / 0.4);
    else if (k < 0.65) { const a = ((k - 0.4) / 0.25) * PI * 0.5; y = R - R * cos(a); z = -1.2 - R * sin(a); }
    else y = mix(R, 9, (k - 0.65) / 0.35);
    P.push(-20, y, z, 20, y, z);
    if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 0.3 }));
  o.receiveShadow = true;
  return o;
}
/** Polish for a floor: a faint reflection, softened by the nudged samples. */
export function polish(strength = 0.18) {
  const o = new Reflector(new THREE.PlaneGeometry(40, 12), {
    textureWidth: 960, textureHeight: 540, multisample: 0, clipBias: 0.003,
    shader: {
      name: "Polish",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, k: { value: strength } },
      vertexShader: Reflector.ReflectorShader.vertexShader,
      fragmentShader: "uniform sampler2D tDiffuse; uniform float k; varying vec4 vUv; void main(){ gl_FragColor = vec4(texture2DProj(tDiffuse, vUv).rgb * k, 1.); }",
    },
  });
  o.material.transparent = true;
  o.material.blending = THREE.AdditiveBlending;
  o.material.depthWrite = false;
  o.position.set(0, 0.004, 4.5);
  o.userData.move = (rough = 0.012) => { o.rotation.x = -PI / 2 + jitter.x * rough; o.rotation.y = jitter.y * rough; };
  o.userData.move();
  return o;
}
const dot = (() => {
  const c = canvas(64, 64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.3, "rgba(255,255,255,.5)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return texture(c);
})();
/** Specks in the air. fn(i, T) gives [x, y, z, brightness]. */
export function specks(n, size, color, fn) {
  const g = new THREE.BufferGeometry(), base = new THREE.Color(color);
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const o = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.frustumCulled = false;
  o.userData.move = (T) => {
    const p = g.attributes.position, c = g.attributes.color;
    for (let i = 0; i < n; i++) {
      const [x, y, z, b] = fn(i, T);
      p.setXYZ(i, x, y, z);
      c.setXYZ(i, base.r * b, base.g * b, base.b * b);
    }
    p.needsUpdate = c.needsUpdate = true;
  };
  return o;
}
const puff = (() => {
  const c = canvas(256, 256), x = c.getContext("2d");
  for (let i = 0; i < 90; i++) {
    const a = rand() * 6.3, r = rand() * 70, q = 18 + rand() * 46, X = 128 + cos(a) * r, Y = 128 + sin(a) * r, g = x.createRadialGradient(X, Y, 0, X, Y, q);
    g.addColorStop(0, "rgba(255,255,255,.07)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
  }
  return texture(c);
})();
/** Drifting haze. place(i, T) gives [x, y, z, size]. */
export function smoke(n, color, strength, place) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) g.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: puff, color, transparent: true, opacity: strength, depthWrite: false, blending: THREE.AdditiveBlending })));
  g.userData.move = (T, k = 1) =>
    g.children.forEach((o, i) => {
      const [x, y, z, s] = place(i, T);
      o.position.set(x, y, z);
      o.scale.setScalar(s);
      o.rotation.z = T * (i % 2 ? 0.08 : -0.06) + i;
      o.material.opacity = strength * k * (0.6 + 0.4 * sin(T * 0.7 + i));
    });
  return g;
}
export const spot = (color, power, angle, penumbra = 0.6, size = 2048) => {
  const l = new THREE.SpotLight(color, power, 0, angle, penumbra, 2);
  if (size) {
    l.castShadow = true;
    l.shadow.mapSize.set(size, size);
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.012;
    l.shadow.camera.near = 0.5;
    l.shadow.camera.far = 20;
  }
  return l;
};
export const rod = (len, r, mat) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 24), mat);
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const steel = new THREE.MeshStandardMaterial({ color: "#1a1a1c", metalness: 0.9, roughness: 0.35 });

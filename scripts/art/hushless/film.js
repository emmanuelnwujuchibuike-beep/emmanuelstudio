// The Hushless commercial, 45 seconds: a quiet grey wardrobe gets turned up.
// Hushless is an invented label; the garments are from the owner's pictures.
import { THREE, K, BONE, RED, PI, abs, bounce, clamp, clearTitles, concrete, cos, cove, env, exp, floor, garment, hand, hash, lamp, letGo, load, max, min, mix, moves, out, polish, put, renderer, renderFrame, rod, say, shot, sin, smoke, smooth, specks, spot, spring, steel, titles, type } from "./stage.js";

const DROP = 8.5, OUT = 17.3, HOOD = 20.6, WON = 24.35, THREE_UP = 26.6, RAIL = 32.6, LOOK = 34.6, NAME = 36.6, LOUD = 40.05;
/** How hard the last beat still hits, 1 to 0. The score runs at 120. */
const pulse = (T) => (T < DROP || (T > OUT && T < HOOD) || (T > NAME && T < LOUD) ? 0 : exp(-9 * ((((T - (T < OUT ? DROP : T < NAME ? HOOD : LOUD)) % 0.5) + 0.5) % 0.5)));
const scene = (power = 0.2) => { const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = power; return s; };
const aim = (l, x, y, z) => l.target.position.set(x, y, z);
const lit = (s, l) => (s.add(l, l.target), l);
const key = (a, b, T, k = smooth) => k((T - a) / (b - a));
const v3 = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
/** Points the lens. Positions drift by hand. */
const film = (s, p, l, { fov = 30, focus, ap = 0.02, roll = 0, shake = 0, T = 0, look = {} } = {}) => {
  const w = 0.012;
  Object.assign(shot, {
    scene: s, fov, ap, roll: roll + sin(T * 88) * shake * 0.02, look,
    p: [p[0] + hand(T, 1) * w + sin(T * 97) * shake * 0.05, p[1] + hand(T, 4) * w + cos(T * 83) * shake * 0.05, p[2]],
    l: [l[0] + sin(T * 91) * shake * 0.04, l[1] + cos(T * 79) * shake * 0.04, l[2]],
  });
  shot.focus = focus ?? Math.hypot(...shot.p.map((x, i) => x - shot.l[i]));
};
const bars = (n, span, color, z, r = 0.16) => {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  for (let i = 0; i < n; i++) {
    const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, 0.001, 8, 20), m);
    o.userData.rest = o.geometry.attributes.position.array.slice();
    o.position.set(((i + 0.5) / n - 0.5) * span, 1.5, z);
    o.castShadow = true;
    g.add(o);
  }
  g.userData = { m, move: (T, level) => g.children.forEach((o, i) => { const h = level * abs(sin(T * 9 + i * 1.7) * 0.6 + sin(T * 5.3 + i * 0.9) * 0.4) * 1.6, p = o.geometry.attributes.position, q = o.userData.rest; for (let j = 0; j < p.count; j++) p.setY(j, q[j * 3 + 1] + (q[j * 3 + 1] > 0 ? h : -h)); p.needsUpdate = true; }) };
  return g;
};
const dust = (n, box, color, b, size = 0.012) => specks(n, size, color, (i, T) => {
  const y = (hash(i) + T * 0.012 * (0.5 + hash(i * 3))) % 1;
  return [box[0] + (hash(i * 7) - 0.5) * box[3] + sin(T * 0.5 + i) * 0.06, box[1] + (y - 0.5) * box[4], box[2] + (hash(i * 11) - 0.5) * box[5], b * (0.3 + 0.7 * hash(i * 13)) * sin(y * PI)];
});
/** Sparks that climb from a line, born from t0 on. */
const embers = (n, x0, x1, y, z, life = 1.6, size = 0.018) => specks(n, size, "#ff6a1e", (i, T) => {
  const q = (T / life + hash(i)) % 1, born = hash(i * 17);
  return [mix(x0, x1, hash(i * 5 + floor(T / life + hash(i)))) + sin(T * 3 + i) * 0.06 * q, y + q * (0.5 + born), z + (hash(i * 9) - 0.5) * 0.3, 3.5 * (1 - q) * (0.4 + hash(i * 23))];
});

// ---- Everything that gets filmed --------------------------------------------
let sets;
function build() {
  const wallMap = concrete();
  const wall = (z, tint, wide = 14, tall = 7) => {
    const map = wallMap.clone(), bump = wallMap.clone();
    for (const m of [map, bump]) { m.repeat.set(wide / 2.4, tall / 2.4); m.offset.set(0.32, 0.1); m.needsUpdate = true; }
    const o = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.6, color: tint, roughness: 0.88, envMapIntensity: 0.4 }));
    o.position.set(0, tall / 2 - 0.6, z);
    o.receiveShadow = true;
    return o;
  };
  const slats = (s, x, y, z) => {
    const g = new THREE.Group();
    for (let i = -5; i <= 5; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.02), steel); o.position.y = i * 0.34; o.castShadow = true; g.add(o); }
    g.position.set(x, y, z);
    s.add(g);
    return g;
  };

  // 1. The quiet wardrobe, one swinging lamp.
  const quiet = scene(0.02);
  quiet.add(wall(-0.75, "#6c7076"));
  const rail = rod(9, 0.014, steel);
  rail.rotation.z = PI / 2;
  rail.position.set(0, 2.05, 0);
  quiet.add(rail);
  const greys = [];
  for (let i = 0; i < 15; i++) {
    const odd = i === 11, g = odd ? garment("hoodie", 0.95) : garment("greytee", 0.98, { hanger: "hook" });
    g.position.set(-2.9 + i * 0.4, 2.05, 0);
    quiet.add(g);
    greys.push(g);
  }
  const bulb = lit(quiet, spot("#e4ecf8", 70, 0.85, 0.9));
  const red = lit(quiet, spot("#ff3a1c", 0, 0.32, 0.8, 0));
  const motes = dust(160, [0, 1.6, 1, 5, 2, 1.6], "#cfdcf2", 0.5, 0.009);
  quiet.add(motes);

  // 2. The volume knob.
  const dial = scene(0.28);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshPhysicalMaterial({ map: wallMap, color: "#191817", roughness: 0.55, metalness: 0.6 }));
  panel.receiveShadow = true;
  dial.add(panel);
  const knob = new THREE.Group();
  const grip = new THREE.CylinderGeometry(0.5, 0.54, 0.42, 240, 1);
  for (let p = grip.attributes.position, i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); if (r > 0.4) { const k = 1 + 0.028 * max(-1, min(1, sin(a * 48) * 2)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
  grip.computeVertexNormals();
  const grippy = new THREE.Mesh(grip, new THREE.MeshStandardMaterial({ color: "#26262a", metalness: 0.95, roughness: 0.3 }));
  grippy.rotation.x = PI / 2;
  grippy.position.z = 0.24;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.46, 0.05, 96), new THREE.MeshPhysicalMaterial({ color: "#3d3b39", metalness: 1, roughness: 0.34 }));
  cap.rotation.x = PI / 2;
  cap.position.z = 0.47;
  const hand0 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.02), new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 3 }));
  hand0.position.set(0, 0.27, 0.5);
  for (const o of [grippy, cap]) o.castShadow = o.receiveShadow = true;
  knob.add(grippy, cap, hand0);
  dial.add(knob);
  const leds = [];
  for (let i = 0; i < 31; i++) {
    const a = PI * 1.25 - (i / 30) * PI * 1.5, o = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.075, 6, 12), new THREE.MeshStandardMaterial({ color: "#2a2826", emissive: "#000", roughness: 0.3 }));
    o.position.set(cos(a) * 0.82, sin(a) * 0.82, 0.02);
    o.rotation.z = a - PI / 2;
    dial.add(o);
    leds.push(o.material);
  }
  const label = type("Volume", 0.17, BONE, { weight: 600, depth: 0.04, bevel: 0.006, align: "center", emissive: 0.12 });
  label.position.set(0, -0.92, 0.03);
  dial.add(label);
  const dialKey = lit(dial, spot("#ffe8cf", 46, 0.6, 0.8)), dialRim = lit(dial, spot("#7fa4ff", 30, 0.7, 0.8, 0)), dialRed = new THREE.PointLight(RED, 0, 5, 2);
  dialRed.position.set(0.4, -1.5, 0.7);
  dial.add(dialRed);

  // 3. The studio: one seamless sweep, whatever colour the shot wants.
  const studio = scene(0.35), sweep = cove(RED), floorShine = polish(0.1);
  const sTee = garment("flame", 1.55, { hanger: null }), sTrousers = garment("trousers", 2.1, { hanger: null }), sHoodie = garment("hoodie", 1.85, { hanger: null });
  const eq = bars(17, 11, BONE, -2.1, 0.2);
  const sKey = lit(studio, spot("#fff1df", 210, 0.62, 0.7)), sFill = lit(studio, spot("#ffd9c4", 70, 0.8, 1, 0)), sRim = lit(studio, spot("#ffffff", 150, 0.6, 0.6, 0)), sBack = lit(studio, spot("#ffffff", 60, 1.0, 1, 0));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 12, 160), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.position.set(0, 1.5, -1);
  const burst = specks(260, 0.035, "#ffd9b8", (i, T) => {
    const t = [9, 9.5, 10, DROP, WON, LOUD].reduce((b, h) => (T >= h && T - h < b ? T - h : b), 9), a = hash(i) * 6.28, v = 1 + hash(i * 3) * 3.5, q = 1 - exp(-t * 2.4);
    return [cos(a) * v * q, 1.4 + sin(a) * v * q * 0.7 - t * t * 0.6, -0.6 + hash(i * 7) * 2.6 * q, t < 1.4 ? (1 - t / 1.4) * 1.3 * hash(i * 13) : 0];
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.1, 160), new THREE.MeshStandardMaterial({ color: RED, roughness: 0.6 }));
  disc.rotation.x = PI / 2;
  disc.castShadow = disc.receiveShadow = true;
  studio.add(sweep, floorShine, sTee, sTrousers, sHoodie, eq, ring, burst, disc);
  // The piping lights from the waist down.
  const reveal = { value: 0 };
  sTrousers.userData.m.onBeforeCompile = (p) => {
    p.uniforms.reveal = reveal;
    p.fragmentShader = "uniform float reveal;\n" + p.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= smoothstep(-.03, .03, vEmissiveMapUv.y - 1. + reveal * 1.06);");
  };
  const wonIt = type("It", 1.25, BONE, { track: 0.035, depth: 0.18, bevel: 0.02 }), wonWon = type("won.", 1.25, K, { depth: 0.18, bevel: 0.02, emissive: 0.02 });
  wonIt.position.set(-2.55, 1.78, 0.1);
  wonWon.position.set(-2.55, 0.62, 0.1);
  const neonBlue = lit(studio, spot("#3a62ff", 0, 0.9, 1, 0)), neonRed = lit(studio, spot("#ff2c14", 0, 0.9, 1, 0)), neonGlow = new THREE.PointLight("#ffffff", 0, 6, 2);
  neonGlow.position.set(1, 1.1, 0.8);
  studio.add(neonGlow);
  studio.add(wonIt, wonWon);

  // 4. The sunlit wall: the T-shirt, with its words mounted beside it.
  const sun = scene(0.3);
  sun.add(wall(-0.28, "#ffffff"));
  const tee = garment("flame", 1.2);
  tee.position.set(0.82, 2.2, 0);
  const hookOf = (s, x, y, z) => { const o = rod(0.34, 0.012, steel); o.rotation.x = PI / 2; o.position.set(x, y - 0.005, z - 0.05); s.add(o); };
  hookOf(sun, 0.82, 2.2, -0.08);
  sun.add(tee);
  const ray = lit(sun, spot("#ffe2bd", 300, 0.42, 0.35)), blind = slats(sun, -1.6, 3.6, 2.4);
  const sky = new THREE.HemisphereLight("#bcd0ff", "#6b5340", 0.5);
  const fireLight = new THREE.PointLight("#ff6a1e", 0, 3, 2);
  sun.add(sky, fireLight);
  const burn = { value: -9 };
  const flames = type("Flames,", 0.46, RED, { depth: 0.2, emissive: 0.12 });
  flames.m.onBeforeCompile = (p) => {
    p.uniforms.burn = burn;
    p.vertexShader = "varying vec3 vB;\n" + p.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vB = (modelMatrix * vec4(position, 1.)).xyz;");
    p.fragmentShader = "uniform float burn; varying vec3 vB; float hs(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 4758.5); } float ns(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }\n" +
      p.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n float e = burn - vB.x - ns(vB.xy * 9.) * .34 - ns(vB.xy * 24.) * .12; if (e < 0.) discard; totalEmissiveRadiance += vec3(7., 1.7, .18) * exp(-e * 11.);");
  };
  flames.position.set(-1.72, 1.66, -0.16);
  const fromThe = type("from the", 0.235, K, { emissive: 0.02 }), shoulder = type("shoulder down.", 0.235, K, { emissive: 0.02 });
  fromThe.position.set(-1.71, 1.32, -0.18);
  shoulder.position.set(-1.71, 1.06, -0.18);
  const sparks = embers(120, -1.7, -0.1, 1.6, 0.1), teeSparks = embers(60, 0.2, 1.4, 0.9, 0.25, 1.2, 0.009), sunDust = dust(90, [0, 1.5, 0.9, 4, 2, 1.2], "#ffdcae", 0.7, 0.009);
  sun.add(flames, fromThe, shoulder, sparks, teeSparks, sunDust);

  // 5. The hoodie, in red light and smoke.
  const dark = scene(0.05);
  dark.add(wall(-0.6, "#8b837d"));
  const hoodie = garment("hoodie", 1.6);
  hoodie.position.set(0.85, 2.62, 0);
  hookOf(dark, 0.85, 2.62, -0.1);
  dark.add(hoodie);
  const hKey = lit(dark, spot("#ffe6d2", 60, 0.5, 0.8)), hRed = lit(dark, spot("#ff2a12", 150, 0.8, 0.9)), hBlue = lit(dark, spot("#5f83ff", 34, 0.6, 0.8, 0));
  const fog = smoke(10, "#b8402a", 0.16, (i, T) => [mix(-2.4, 2.6, (hash(i) + T * 0.02 * (1 + hash(i * 3))) % 1), 0.7 + hash(i * 5) * 1.2, -0.45 + hash(i * 7) * 0.9, 1.6 + hash(i * 9) * 1.4]);
  const hoodSparks = embers(70, -0.4, 2, 0.7, 0.3, 2.4);
  dark.add(fog, hoodSparks);

  // 6. One, two, three.
  const trio = scene(0.16);
  trio.add(cove("#4a150d"), polish(0.16));
  const panels = [[-2, RED, "flame", 1.3, "Wear one.", BONE, 2.72], [0, BONE, "trousers", 1.95, "Clash two.", K, 2.98], [2, "#2c2624", "hoodie", 1.55, "Stack all three.", BONE, 2.85]].map(([x, c, n, h, s, tc, top]) => {
    const g = new THREE.Group(), slab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.5, 0.14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
    slab.position.set(0, 1.75, -0.55);
    slab.castShadow = slab.receiveShadow = true;
    const cloth = garment(n, h, { hanger: null }), words = type(s, s.length > 11 ? 0.205 : 0.28, tc, { align: "center", emissive: 0.15 });
    words.position.set(0, 0.46, 0.05);
    g.add(slab, cloth, words);
    g.position.x = x;
    trio.add(g);
    return { g, slab, cloth, words, top, x };
  });
  const tKey = lit(trio, spot("#fff0de", 200, 0.6, 0.7)), tRim = lit(trio, spot("#ffffff", 120, 0.8, 0.8, 0));

  // 7. The gallery, with everything on one rail.
  const gallery = scene(0.22);
  gallery.add(wall(-0.85, "#f4eee6", 16, 8));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshStandardMaterial({ color: "#1b1816", roughness: 0.45 }));
  ground.rotation.x = -PI / 2;
  ground.position.z = 4.1;
  ground.receiveShadow = true;
  gallery.add(ground, polish(0.12));
  const bar = rod(4.1, 0.02, steel);
  bar.rotation.z = PI / 2;
  bar.position.set(0, 2.4, 0);
  gallery.add(bar);
  for (const x of [-2.05, 2.05]) { const o = rod(2.4, 0.02, steel), f = rod(0.8, 0.02, steel); o.position.set(x, 1.2, 0); f.rotation.x = PI / 2; f.position.set(x, 0.03, 0); gallery.add(o, f); }
  const gal = [["hoodie", 1.4, -1.2, "wood"], ["flame", 1.2, 0.08, "wood"], ["trousers", 1.75, 1.22, "clip"]].map(([n, h, x, k]) => { const o = garment(n, h, { hanger: k }); o.position.set(x, 2.42, 0); gallery.add(o); return o; });
  const gRay = lit(gallery, spot("#ffd9ab", 420, 0.42, 0.3)), gBlind = slats(gallery, -2.2, 4.2, 3), gSky = new THREE.HemisphereLight("#bcd0ff", "#4a3a2e", 0.35), gDust = dust(120, [0, 1.4, 1, 5, 2.4, 2], "#ffdcae", 0.6, 0.01);
  gallery.add(gSky, gDust);

  // 8. The name.
  const last = scene(0.1), stageFloor = cove("#0c0b0b"), shine = polish(0.22);
  const weights = [...Array(8)].map((_, i) => 300 + Math.round((i * 500) / 7));
  const name = type("Hushless", 1.25, BONE, { weight: weights, depth: 0.24, bevel: 0.018, align: "center", emissive: 0.04, rough: 0.3 });
  name.position.set(0, 0.02, 0.3);
  const nTee = garment("flame", 1.5, { hanger: null }), nHood = garment("hoodie", 1.75, { hanger: null }), nTro = garment("trousers", 2.05, { hanger: null });
  const nBars = bars(21, 13, "#b62511", -2.2, 0.2);
  const nKey = lit(last, spot("#fff0de", 0, 0.62, 0.7)), nRim = lit(last, spot("#ffb59a", 0, 0.7, 0.9, 0)), nSweep = lit(last, spot("#ffffff", 0, 0.2, 1, 0)), nFill = lit(last, spot("#ffd9c4", 0, 0.9, 1, 0));
  const nFog = smoke(9, "#8d94a8", 0.1, (i, T) => [mix(-4, 4, (hash(i) + T * 0.015) % 1), 0.4 + hash(i * 5) * 0.8, -1.2 + hash(i * 7) * 1.4, 2 + hash(i * 9) * 1.6]);
  last.add(stageFloor, shine, name, nTee, nHood, nTro, nBars, nFog, burst.clone());
  const nBurst = specks(320, 0.035, "#ffd9b8", (i, T) => { const t = T - LOUD, a = hash(i) * 6.28, v = 1.5 + hash(i * 3) * 4, q = 1 - exp(-max(0, t) * 2); return [cos(a) * v * q, 0.6 + abs(sin(a)) * v * q * 0.6 - t * t * 0.25, hash(i * 7) * 3 * q, t > 0 && t < 2.2 ? (1 - t / 2.2) * 1.2 * hash(i * 13) : 0]; });
  last.add(nBurst);
  // The label's mark in the titles' scene: sound, as bars.
  const mark = new THREE.Group(), markM = new THREE.MeshBasicMaterial({ color: RED });
  for (let i = 0; i < 61; i++) { const o = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1, 4, 10), markM); o.position.x = (i - 30) * 0.278; mark.add(o); }
  mark.userData.title = true;
  mark.position.set(0, -4.95, 0);
  titles.children.find((c) => c.isGroup).add(mark);

  sets = { quiet, greys, bulb, red, motes, dial, knob, leds, dialKey, dialRim, dialRed, studio, sweep, floorShine, sTee, sTrousers, sHoodie, eq, sKey, sFill, sRim, sBack, ring, burst, disc, reveal, wonIt, wonWon, neonBlue, neonRed, neonGlow, sun, tee, ray, blind, sky, fireLight, burn, flames, fromThe, shoulder, sparks, teeSparks, sunDust, dark, hoodie, hKey, hRed, hBlue, fog, hoodSparks, trio, panels, tKey, tRim, gallery, gal, gRay, gBlind, gSky, gDust, last, stageFloor, shine, name, nTee, nHood, nTro, nBars, nKey, nRim, nSweep, nFill, nFog, nBurst, mark };
  last.children.filter((c) => c.isPoints && c !== nBurst).forEach((c) => last.remove(c));
}
const each = (g, t0, t1, T, move, dir) => {
  const s = g.letters, n = s[s.length - 1].i + 1;
  for (const l of s) { l.o.visible = true; moves[move](l, T - (t0 + ((t1 - t0) * (l.i - l.n)) / n), dir); }
};
/** The studio, lit and dressed for one shot. */
function dress(T, { back, barColour, level = 0.6, show = [], power = 1 }) {
  const s = sets;
  s.sweep.material.color.set(back);
  s.eq.userData.m.color.set(barColour);
  s.eq.visible = level > 0;
  s.eq.userData.move(T, level);
  for (const o of [s.sTee, s.sTrousers, s.sHoodie, s.disc, s.wonIt, s.wonWon, s.ring]) o.visible = show.includes(o);
  lamp(s.sKey, -3.4, 5.6, 5.2, 0.5); aim(s.sKey, 0.2, 1.3, 0); s.sKey.intensity = 150 * power;
  lamp(s.sFill, 4.5, 2.2, 5, 0); aim(s.sFill, 0, 1.3, 0); s.sFill.intensity = 26 * power;
  lamp(s.sRim, 3.6, 4.6, -2.2, 0); aim(s.sRim, 0, 1.4, 0); s.sRim.intensity = 200 * power;
  lamp(s.sBack, 0, 5, 2, 0); aim(s.sBack, 0, 1.6, -2.8); s.sBack.intensity = 26 * power;
  for (const l of [s.neonBlue, s.neonRed, s.neonGlow]) l.intensity = 0;
  s.sTrousers.userData.m.emissive.set("#000");
  s.studio.environmentIntensity = 0.16 * power;
  s.floorShine.userData.move();
  s.burst.userData.move(T);
}

// ---- The shots -----------------------------------------------------------------
const flashAt = (T) => [[DROP, 0.8], [9, 0.35], [9.5, 0.35], [10, 0.35], [WON, 0.6], [LOUD, 0.9]].reduce((f, [t, a]) => (T >= t ? max(f, a * exp(-(T - t) * 20)) : f), 0);
const shots = [
  // The quiet wardrobe. A lamp swings on every tick of the clock.
  [0, (T) => {
    const s = sets, a = cos(T * PI) * 0.5 * exp(-T * 0.05), k = key(0, 6.3, T, (x) => clamp(x)), dim = 1 - key(5.5, 6.3, T) * 0.45;
    lamp(s.bulb, a * 1.5 + 0.1, 3.3, 2.0, 0.1);
    aim(s.bulb, a * 2.6, 1.3, -0.3);
    s.bulb.intensity = 34 * dim * out(T / 0.25);
    lamp(s.red, 1.4, 2.6, 1.8, 0); aim(s.red, 1.5, 1.6, 0); s.red.intensity = 9 * key(4.9, 5.8, T);
    s.greys.forEach((g, i) => g.userData.hang(T, { sway: 0.014, wave: 0.012, seed: i * 1.7, twist: i === 11 ? 0.5 : 0.78 }));
    s.motes.userData.move(T);
    const x = mix(-1.75, 1.15, smooth(k) * 0.6 + k * 0.4);
    film(s.quiet, [x - 0.25, 1.62, mix(1.75, 2.15, k)], [x + 0.35, 1.5, 0], { fov: 32, focus: mix(1.75, 2.05, k), ap: 0.028, T, look: { exposure: 1.35, vig: 1 } });
    say("Your wardrobe has been awfully quiet.", 130, 930, 82, BONE, T, 0.95, 2.7, "whisper", { weight: 500, end: 3.3 });
    say("Same grey.", 130, 930, 92, BONE, T, 3.64, 4, "drag", { weight: 600, end: 6.1 });
    say("Same cut.", 668, 930, 92, BONE, T, 4.4, 4.8, "drag", { weight: 600, end: 6.1 });
    say("Same hush.", 1150, 930, 92, BONE, T, 5.1, 5.6, "drag", { weight: 600, end: 6.15 });
  }],
  // Somebody finds the volume.
  [6.3, (T) => {
    const s = sets, v = 0.1 + 0.28 * key(6.92, 7.3, T) + 0.62 * key(7.55, 8.35, T), hot = key(7.6, 8.4, T), j = hot * hot;
    s.knob.rotation.z = PI * 0.75 - v * PI * 1.5;
    s.leds.forEach((m, i) => { const on = i / 30 <= v; m.emissive.set(on ? (i > 20 ? RED : BONE) : "#000"); m.emissiveIntensity = on ? 2 + j * 3 : 0; });
    lamp(s.dialKey, -2.6, 3, 3, 0.4); aim(s.dialKey, 0, 0, 0); s.dialKey.intensity = 42 * out((T - 6.3) / 0.35);
    lamp(s.dialRim, 3, -1.5, 1.6, 0); aim(s.dialRim, 0, 0, 0.2); s.dialRim.intensity = 34;
    s.dialRed.intensity = 0.4 + hot * 1.6;
    const k = key(6.3, 8.5, T, (x) => clamp(x)), rush = key(8.15, 8.5, T, (x) => clamp(x) ** 3);
    film(s.dial, v3([0.62, -1.75, 2.7], [0.2, -0.7, 1.75], smooth(k)).map((x, i) => (i === 2 ? x - rush * 0.8 : x)), [0.34 - k * 0.2, 0.0, 0.2], { fov: 34, focus: mix(2.75, 1.65, smooth(k)) - rush * 0.8, ap: 0.03, roll: 0.1 - k * 0.1, shake: j * 0.35, T, look: { exposure: 1.1, glow: 0.16 } });
    say("So…", 130, 940, 110, BONE, T, 6.45, 6.6, "whisper", { weight: 500, end: 8.3 });
    say("turn it up.", 392, 940, 110, BONE, T, 7.4, 8, "pop", { weight: 800, end: 8.42, after: (l, q) => { const b = clamp((q - 7.5 - l.word * 0.15) * 1.4); l.o.position.y += abs(sin(q * 9 - l.i * 0.7)) * 0.32 * b; l.o.scale.multiplyScalar(1 + b * 0.14 * l.word); } });
  }],
  // The drop: one garment to a beat.
  [DROP, (T, t) => {
    const s = sets, b = t % 0.5, n = min(3, floor(t / 0.5)), k = spring(b + 0.05, 9, 7), kick = pulse(T);
    if (n < 3) {
      const [g, back, c, top, spin] = [[s.sTee, RED, BONE, 2.35, -1.1], [s.sTrousers, BONE, RED, 2.62, 1.0], [s.sHoodie, "#17100e", RED, 2.5, -0.9]][n];
      dress(T, { back, barColour: c, level: 0.35 + kick * 0.6, show: [g, s.ring] });
      g.position.set(0, top, 0.5);
      g.scale.setScalar(0.7 + 0.3 * k);
      g.userData.hang(T, { wave: 0.05, sway: 0.04, twist: (1 - k) * spin, kick: (1 - k) * 0.4 * (n % 2 ? -1 : 1), seed: n });
      const from = [[-0.9, 0.7, 4.0], [1.5, 1.5, 4.6], [-0.4, 2.2, 3.8]][n], to = [[-0.2, 1.1, 4.5], [0.5, 1.45, 4.9], [0.2, 1.5, 4.4]][n];
      film(s.studio, v3(from, to, out(b / 0.5)), [0, 1.5, 0.3], { fov: 36, focus: 4.1, ap: 0.015, roll: (n % 2 ? 1 : -1) * 0.12 * (1 - out(b / 0.4)), shake: exp(-b * 9), T, look: { flash: flashAt(T), exposure: 1.05 } });
    } else {
      dress(T, { back: BONE, barColour: RED, level: 0.3 + kick * 0.5, show: [s.sTee, s.sTrousers, s.sHoodie] });
      [[s.sTee, -1.75, 2.3, 0.02], [s.sTrousers, 0, 2.62, 0.14], [s.sHoodie, 1.8, 2.45, 0.26]].forEach(([g, x, top, d], i) => {
        const q = bounce((t - 1.5 - d) / 0.5);
        g.scale.setScalar(1);
        g.position.set(x, top + (1 - q) * 3.4, 0.3);
        g.userData.hang(T, { wave: 0.05, sway: 0.03, seed: i * 2, kick: (1 - q) * 0.3, twist: (i - 1) * -0.2 });
      });
      film(s.studio, [mix(0.7, -0.5, (t - 1.5) / 1), 1.2, mix(6.6, 6.1, t - 1.5)], [0, 1.5, 0], { fov: 31, ap: 0.015, shake: exp(-(t - 1.5) * 8) * 0.6, T, look: { flash: flashAt(T), exposure: 1 } });
    }
    const q = b / 0.5;
    s.ring.position.z = -0.4; s.ring.scale.setScalar(0.4 + out(q) * 2.6); s.ring.material.opacity = (1 - q) * 0.7;
  }],
  // The T-shirt, in the sun.
  [11, (T, t) => {
    const s = sets, k = t / 2.85;
    sunlight(T, 1);
    s.tee.userData.hang(T, { sway: 0.022, wave: 0.02, kick: (1 - spring(t + 0.1, 5, 2.6)) * 0.14 });
    s.burn.value = mix(-1.9, 0.9, key(11.78, 12.75, T, (x) => clamp(x)));
    for (const l of s.flames.letters) l.o.castShadow = s.burn.value > l.x - 1.72 + 0.35;
    s.fireLight.position.set(mix(-1.7, -0.2, key(11.8, 12.6, T)), 1.8, 0.35); s.fireLight.intensity = 1.3 * exp(-(((T - 12.25) / 0.42) ** 2)) * (0.8 + 0.2 * sin(T * 40));
    s.sparks.visible = T > 11.85 && T < 13.4; s.sparks.userData.move(T); s.teeSparks.visible = false;
    s.sparks.material.opacity = clamp((13.4 - T) / 0.6);
    each(s.fromThe, 12.67, 12.9, T, "fall");
    each(s.shoulder, 12.92, 13.4, T, "fall");
    film(s.sun, [mix(-0.75, 0.15, smooth(k)), mix(1.35, 1.52, k), mix(4.35, 3.95, k)], [-0.08, 1.5, 0], { fov: 30, ap: 0.025, T, look: { exposure: 1.0 } });
  }],
  // Down the print, close enough to burn.
  [13.85, (T, t) => {
    const s = sets, k = smooth(t / 1.75);
    sunlight(T, 0.8);
    for (const o of [s.flames, s.fromThe, s.shoulder]) o.visible = false;
    s.tee.userData.hang(T, { sway: 0.008, wave: 0.012 });
    const heat = exp(-t * 2.1) * (0.8 + 0.2 * sin(T * 31));
    s.tee.userData.m.emissive.set("#ff5a14"); s.tee.userData.m.emissiveIntensity = heat * 1.6;
    s.fireLight.position.set(0.5, 1.2, 0.6); s.fireLight.intensity = heat * 1.5;
    s.sparks.visible = false; s.teeSparks.visible = false;
    film(s.sun, [mix(0.15, 0.5, k), mix(2.02, 1.5, k), mix(0.85, 1.25, k)], [mix(0.56, 0.66, k), mix(1.9, 1.5, k), 0], { fov: 32, ap: 0.012, roll: mix(-0.2, 0.12, k), T, look: { exposure: 1.05, glow: 0.14 } });
  }],
  // The trousers, with the lights on,
  [15.6, (T, t) => {
    const s = sets, k = spring(t + 0.04, 8, 5.5);
    dress(T, { back: BONE, barColour: RED, level: 0, show: [s.sTrousers, s.disc], power: T > 17.22 ? (hash(floor(T * 60)) > 0.5 ? 0.9 : 0.2) : 1 });
    trousersOn(T, t, k);
    film(s.studio, [mix(-0.75, -0.3, t / 1.7), 1.5, mix(6.3, 5.9, t / 1.7)], [0, 1.5, 0], { fov: 31, ap: 0.015, T, look: { flash: 0 } });
    say("Trousers", 130, 440, 200, K, T, 15.95, 16.3, "drag", { emissive: 0.02, dir: -1 });
    say("with lines", 130, 590, 135, K, T, 16.32, 16.6, "drag", { emissive: 0.02, dir: -1 });
    say("that glow", 130, 740, 135, RED, T, 16.62, 16.95, "pop", { after: (l, q) => { if (l.word === 1) l.o.scale.multiplyScalar(1 + 0.1 * abs(sin(q * 12 + l.i))); } });
  }],
  // and off.
  [OUT, (T, t) => {
    const s = sets, close = T > 19.1;
    dress(T, { back: "#b9b4ac", barColour: RED, level: 0, show: [s.sTrousers, s.disc], power: 0.006 });
    trousersOn(T, t + 2, 1);
    s.disc.visible = false;
    const strike = t < 0.28 ? 0 : t < 1.0 ? (hash(floor(T * 34)) > 0.42 ? 1 : 0.12) : 0.93 + sin(T * 40) * 0.07;
    s.reveal.value = key(17.55, 18.5, T);
    s.sTrousers.userData.m.emissive.set("#eef3ff"); s.sTrousers.userData.m.emissiveIntensity = strike * 3.4;
    s.neonGlow.intensity = strike * s.reveal.value * 1.1;
    const rims = key(17.7, 18.6, T);
    lamp(s.neonBlue, -4.2, 2.4, 1.6, 0); aim(s.neonBlue, 0.4, 1.2, -2.2); s.neonBlue.intensity = 22 * rims;
    lamp(s.neonRed, 5.2, 2.2, 0.8, 0); aim(s.neonRed, 1.4, 1.2, -2.2); s.neonRed.intensity = 22 * rims;
    if (!close) film(s.studio, [mix(-0.3, 0.35, t / 1.8), 1.5, mix(5.9, 5.2, t / 1.8)], [mix(0, 0.2, t / 1.8), 1.5, 0], { fov: 31, ap: 0.02, T, look: { exposure: 1.1, glow: 0.2 } });
    else { const q = smooth((T - 19.1) / 1.5); film(s.studio, [mix(0.1, 1.7, q), mix(0.75, 1.35, q), mix(2.3, 1.9, q)], [mix(0.95, 1.12, q), mix(0.85, 1.75, q), 0], { fov: 33, ap: 0.02, roll: mix(0.16, -0.1, q), T, look: { exposure: 1.1, glow: 0.22 } }); }
    const out1 = (l, q) => { const d = q - 18.35 - l.i * 0.045 - l.word * 0.1; if (d > 0 && (d > 0.22 || hash(floor(q * 34) + l.i) > 0.5)) l.o.visible = false; };
    say("when the", 130, 520, 135, BONE, T, 17.32, 17.45, "neon", { emissive: 1.1, after: out1 });
    say("lights go out.", 130, 670, 135, BONE, T, 17.48, 17.8, "neon", { emissive: 1.1, after: out1 });
  }],
  // The hoodie, and its history.
  [HOOD, (T, t) => {
    const s = sets, wide = T >= 22.0, strobe = exp(-t * 4) + pulse(T) * 0.35;
    s.hoodie.userData.hang(T, { sway: 0.025, wave: 0.02, kick: (1 - spring(t + 0.1, 5, 2.4)) * 0.1 });
    lamp(s.hKey, -1.4, 4.4, 3.6, 0.25); aim(s.hKey, 0.85, 1.8, 0); s.hKey.intensity = 70;
    lamp(s.hRed, -2.6, 2.0, 1.0, 0.2); aim(s.hRed, 0.6, 1.4, -0.5); s.hRed.intensity = 70 + strobe * 120;
    lamp(s.hBlue, 3.6, 3, 1.4, 0); aim(s.hBlue, 0.9, 1.7, 0); s.hBlue.intensity = 46;
    s.fog.userData.move(T); s.hoodSparks.userData.move(T);
    if (!wide) film(s.dark, v3([0.3, 1.75, 1.45], [0.5, 1.95, 1.85], t / 1.4), [0.5, 2.03, 0], { fov: 32, ap: 0.02, roll: -0.06, T, look: { exposure: 1.15, glow: 0.14 } });
    else { const k = (T - 22) / 2.35; film(s.dark, [mix(-0.2, 0.25, k), mix(1.35, 1.6, k), mix(4.0, 3.5, k)], [0.12, 1.75, 0], { fov: 31, ap: 0.02, T, look: { exposure: 1.1, glow: 0.12 } }); }
    say("And a hoodie", 130, 400, 112, BONE, T, 21.05, 21.45, "torn");
    say("that has clearly", 130, 555, 100, BONE, T, 22.05, 22.5, "drag", { weight: 600, dir: -1 });
    say("been through", 130, 670, 100, BONE, T, 22.52, 22.8, "drag", { weight: 600, dir: -1 });
    say("something.", 130, 830, 150, RED, T, 22.82, 23.15, "torn", { emissive: 0.5, after: (l, q) => { const d = q - 23.2 - hash(l.i) * 0.3; if (d > 0 && hash(l.i * 7) > 0.45) { const r = spring(d, 8, 2.2); l.o.rotation.z -= r * 0.5 * (hash(l.i * 3) > 0.5 ? 1 : -1); l.o.position.y -= r * 0.22; } } });
  }],
  // It won.
  [WON, (T, t) => {
    const s = sets;
    dress(T, { back: RED, barColour: "#a51f0d", level: 0.3 + pulse(T) * 0.5, show: [s.sHoodie, s.wonIt, s.wonWon] });
    each(s.wonIt, WON - 0.02, WON, T, "slam");
    each(s.wonWon, WON + 0.14, WON + 0.16, T, "slam");
    for (const l of s.wonWon.letters) l.o.position.y += abs(sin((T - WON - 0.6) * 6.28 + l.i * 0.5)) * 0.12 * clamp(t - 0.6) * exp(-max(0, t - 0.6));
    const k = spring(t + 0.05, 9, 6);
    s.sHoodie.position.set(1.3, 2.75, 0.2); s.sHoodie.scale.setScalar(1.24 * (1.35 - 0.35 * k));
    s.sHoodie.userData.hang(T, { wave: 0.05, sway: 0.045, seed: 2, kick: (1 - k) * 0.3, twist: -0.18 });
    film(s.studio, [mix(-0.5, 0.35, t / 2.25), 1.25, mix(6.0, 6.35, t / 2.25)], [0, 1.5, 0], { fov: 31, ap: 0.015, shake: exp(-t * 6) + exp(-abs(t - 0.16) * 14) * 0.6, T, look: { flash: flashAt(T) } });
  }],
  // One, two, three.
  [THREE_UP, (T) => {
    const s = sets, at = [26.62, 27.72, 29.05];
    lamp(s.tKey, -3.2, 5.8, 6, 0.5); aim(s.tKey, 0, 1.4, -0.3); lamp(s.tRim, 4, 5, -1.5, 0); aim(s.tRim, 0, 1.5, 0);
    s.panels.forEach(({ g, cloth, top, words }, i) => {
      const q = T - at[i], k = spring(q, 8, 6);
      g.visible = q > 0; g.position.y = (1 - k) * -3.6;
      const d = bounce((q - 0.1) / 0.55);
      cloth.position.set(0, top + (1 - d) * 2.4, 0.02);
      cloth.scale.setScalar(1 + pulse(T) * 0.015);
      cloth.userData.hang(T, { wave: 0.035, sway: 0.028, seed: i * 2, kick: (1 - d) * 0.35 });
      if (i === 0) each(words, 26.99, 27.4, T, "fall");
      if (i === 1) for (const l of words.letters) { const w = l.word, p = T - 27.92 - w * 0.16, c = T - 28.2; if (p <= 0) { l.o.visible = false; continue; } const go = 1 - out(p / 0.26), hit = c > 0 ? exp(-c * 7) * sin(c * 26) : 0; put(l, (w ? 1 : -1) * (go * 7 + hit * 0.22), abs(hit) * 0.35 * (l.n % 2), 0, hit * 0.35 * (w ? -1 : 1)); }
      if (i === 2) each(words, 29.25, 30.2, T, "fall");
    });
    const stops = [[26.6, -2, 5.5], [27.6, -1.95, 5.25], [28.05, 0, 5.5], [28.95, 0.05, 5.25], [29.4, 2, 5.5], [30.3, 2.05, 5.25], [31.1, 0, 6.6], [RAIL, 0, 6.1]];
    let n = stops.findLastIndex(([q]) => T >= q);
    n = clamp(n, 0, stops.length - 2);
    const [a, b] = [stops[n], stops[n + 1]], k = (b[0] - a[0] > 0.7 && n !== 5 ? clamp : smooth)((T - a[0]) / (b[0] - a[0])), x = mix(a[1], b[1], k);
    film(s.trio, [x + 0.15, mix(1.3, 1.55, clamp((T - 30.3) / 1)), mix(a[2], b[2], k)], [x, 1.62, -0.2], { fov: 33, ap: 0.015, shake: at.reduce((m, q) => max(m, T > q + 0.2 ? exp(-(T - q - 0.2) * 9) * 0.35 : 0), 0), T, look: { exposure: 1.05 } });
  }],
  // Out loud.
  [RAIL, (T, t) => {
    const s = sets, k = t / 2;
    galleryLight(T);
    film(s.gallery, [mix(-0.9, 0.1, smooth(k)), 1.35, mix(5.4, 4.7, k)], [0, 1.32, 0], { fov: 31, ap: 0.02, T, look: { exposure: 1.05 } });
    say("You won’t need to say a word.", 130, 965, 118, BONE, T, 32.85, 33.95, "pop", { after: (l, q) => { if (l.word > 3) letGo(l, q - 34.12 - l.n * 0.02); } });
  }],
  [LOOK, (T, t) => {
    const s = sets, k = t / 2;
    galleryLight(T, 1 + pulse(T) * 0.12);
    film(s.gallery, [mix(1.35, 0.5, smooth(k)), mix(0.95, 1.1, k), mix(3.4, 2.95, k)], [mix(-0.1, -0.3, k), 1.5, 0], { fov: 34, ap: 0.025, roll: mix(0.05, 0, k), shake: pulse(T) * 0.18, T, look: { exposure: 1.1 } });
    s.mark.visible = true;
    s.mark.children.forEach((o, i) => { const q = spring(T - LOOK - 0.1 - abs(i - 30) * 0.012, 11, 6); o.scale.set(1, max(0.02, q * (0.06 + (0.25 + pulse(T) * 0.8) * abs(sin(T * 9 + i * 1.7) * 0.6 + sin(T * 5.3 + i * 0.9) * 0.4))), 1); });
    say("They’ll hear you coming.", 130, 950, 140, BONE, T, 34.68, 35.45, "pop", { after: (l, q) => { const w = clamp((q - 35.5) * 3); l.o.position.y += sin(q * 12.57 - l.i * 0.55) * 0.14 * w; l.o.rotation.z += sin(q * 12.57 - l.i * 0.55 + 1) * 0.06 * w; } });
  }],
  // The name: a whisper that ends as a shout.
  [NAME, (T) => {
    const s = sets, loud = T - LOUD, big = loud >= 0, sweepX = mix(-4.2, 4.6, key(37.3, 39.4, T));
    s.stageFloor.material.color.set(big ? RED : "#16161a");
    s.shine.userData.move(0.008); s.shine.material.uniforms.k.value = big ? 0.06 : 0.22;
    s.last.environmentIntensity = big ? 0.35 : 0.025;
    lamp(s.nKey, -3.6, 6, 6.4, 0.4); aim(s.nKey, 0, 1, 0); s.nKey.intensity = big ? 290 + pulse(T) * 40 : 45 * key(38.6, 39.9, T);
    lamp(s.nFill, 4.5, 2.5, 6, 0); aim(s.nFill, 0, 1, 0); s.nFill.intensity = big ? 90 : 0;
    lamp(s.nRim, 2.5, 4.4, -2.4, 0); aim(s.nRim, 0, 0.4, 0.2); s.nRim.intensity = big ? 120 : 16 * key(36.9, 38, T);
    lamp(s.nSweep, sweepX * 0.8, 2.6, 4, 0); aim(s.nSweep, sweepX, 0.4, 0.2); s.nSweep.intensity = big ? 0 : 130;
    s.nFog.visible = !big; s.nFog.userData.move(T, 1);
    s.name.letters.forEach((l, i) => {
      const k = smooth((T - NAME - 0.95 - i * 0.07) / 0.6);
      put(l, 0, 0, 0, 0, k > 0.01 ? 1 : 0, 1, (1 - k) * -1.55);
      if (big) { l.o.position.y += abs(sin(loud * 6.28 + i * 0.55)) * 0.3 * exp(-1.1 * loud); const q = spring(loud, 12, 5); l.o.scale.y *= 0.55 + 0.45 * q; l.o.scale.x *= 1.25 - 0.25 * q; }
    });
    [[s.nTee, -2.25, 2.95, 0.0], [s.nHood, 0, 3.1, 0.12], [s.nTro, 2.2, 3.05, 0.22]].forEach(([g, x, top, d], i) => {
      const q = spring(loud - d * 0.5, 7, 4.6);
      g.visible = loud > d * 0.5;
      g.position.set(x * (0.3 + 0.7 * q), top + (1 - q) * -2.2, -1.1);
      g.scale.setScalar(max(0.05, q));
      g.userData.hang(T, { wave: 0.04, sway: 0.03, seed: i * 2, twist: -x * 0.07, kick: (1 - q) * (i - 1) });
    });
    s.nBars.visible = big; s.nBars.userData.move(T, 0.25 + exp(-loud * 0.8) * 0.6);
    s.nBurst.userData.move(T);
    const fade = 1 - smooth((T - 44.4) / 0.55);
    if (!big) { const k = (T - NAME) / 3.45; film(s.last, [mix(-0.7, 0.35, smooth(k)), mix(0.42, 0.6, k), mix(6.7, 6.0, k)], [0, 0.6, 0.2], { fov: 31, ap: 0.02, T, look: { exposure: 1.1, glow: 0.14 } }); }
    else film(s.last, [mix(0.25, -0.1, out(loud / 4)), mix(1.0, 1.25, out(loud / 1)), mix(6.4, 7.5, out(loud / 0.5)) - loud * 0.08], [0, 1.12, 0], { fov: 31, ap: 0.012, shake: exp(-loud * 4) * 1.2 + pulse(T) * 0.08, T, look: { flash: flashAt(T), exposure: 1.02, fade } });
    if (!big) say("Wear it", 598, 1010, 120, BONE, T, 39.66, 39.95, "drag");
    if (big) { say("Wear it", 598, 1010, 120, BONE, T, 39.66, 39.95, "drag"); say("loud.", 1044, 1010, 120, BONE, T, LOUD, LOUD + 0.05, "slam", { after: (l) => { l.o.position.y += abs(sin(loud * 6.28 + l.i)) * 0.3 * exp(-loud * 1.2); } }); }
  }],
];
function sunlight(T, power) {
  const s = sets;
  lamp(s.ray, -4.4, 6, 5.4, 0.16); aim(s.ray, 0, 1.4, 0); s.ray.intensity = 820 * power;
  s.blind.position.set(-2.2 + sin(T * 0.22) * 0.12, 3.75, 2.7); s.blind.rotation.set(-0.5, -0.5, 0.35);
  s.sunDust.userData.move(T);
  for (const o of [s.flames, s.fromThe, s.shoulder]) o.visible = true;
  s.tee.userData.m.emissive.set("#000");
}
function galleryLight(T, power = 1) {
  const s = sets;
  lamp(s.gRay, -5.4, 6.4, 6, 0.2); aim(s.gRay, 0, 1.2, 0); s.gRay.intensity = 850 * power;
  s.gBlind.position.set(-3 + sin(T * 0.3) * 0.15, 4.1, 3.2); s.gBlind.rotation.set(-0.5, -0.5, 0.35);
  s.gDust.userData.move(T);
  s.gal.forEach((g, i) => g.userData.hang(T, { wave: 0.02 + pulse(T) * 0.012, sway: 0.016, seed: i * 2, twist: [0.16, 0, -0.1][i] }));
}
function trousersOn(T, t, k) {
  const s = sets;
  s.disc.position.set(1.0, 1.5, -1.3); s.disc.scale.setScalar(max(0.01, spring(t, 8, 6)));
  s.sTrousers.position.set(1.0, 2.76 + (1 - k) * 2.2, 0.1); s.sTrousers.scale.setScalar(1.2);
  s.sTrousers.userData.hang(T, { wave: 0.04, sway: 0.025, twist: -0.12, kick: (1 - k) * 0.3 });
}

window.film = {
  DURATION: 45,
  pictures: ["flame", "trousers", "hoodie2", "greytee"],
  async load(list) { await load({ ...list, hoodie: list.hoodie2 }); build(); },
  draw(T, N = 12) {
    renderFrame(T, N, (q) => {
      clearTitles();
      sets.mark.visible = false;
      // A cut is a cut: no sample strays across it.
      const i = shots.findLastIndex(([c]) => T + 1e-4 >= c), [from, play] = shots[i], to = shots[i + 1]?.[0] ?? 46;
      q = clamp(q, from, to - 1e-3);
      play(q, q - from);
    });
  },
  jpeg: (quality = 0.95) => renderer.domElement.toDataURL("image/jpeg", quality).slice(23),
};
window.ready = true;

// The Rodo commercial, 45 seconds: real food and rooms, the brand's cartoons as
// solid things, and every spoken word arriving as it is said.
// Rodo is an invented restaurant. Filmed on the stage in ../hushless/stage.js.
import { THREE, W, H, PI, abs, clamp, clearTitles, cos, cove, env, exp, floor, hand, hash, lamp, load, max, min, mix, moves, out, bounce, pictures, polish, put, renderer, renderFrame, rig, say, shot, sin, smooth, specks, spot, spring, type } from "../hushless/stage.js";
import "./brand.js";

const { C, draw: D } = window.brand;
const SUN = "#dc7d14"; // saffron, as paint under a lamp
const HIT = 5.69, STOMP = 24.35, KICK = 41;
const U = 1 / 324; // a pixel, in metres, at the middle of a studio shot
const X = (px) => (px - W / 2) * U, Y = (px) => 1.5 + (H / 2 - px) * U;
const line = (T, start, length = 0.5) => smooth((T - start) / length);
const lit = (s, l) => (s.add(l, l.target), l);

// ---- Two more ways for a word to arrive -------------------------------------
/** Rolls in along the line like a dropped orange. */
moves.roll = (l, t) => {
  const q = t - l.n * 0.03, k = 1 - exp(-6 * max(0, q));
  if (q <= 0) return (l.o.visible = false);
  put(l, (1 - k) * -9, abs(sin(q * 9)) * 0.3 * exp(-q * 4), 0, (1 - k) * 7);
};
/** Kicked in from the side: flies, hits the mark, shudders. */
moves.kick = (l, t) => {
  const q = t - l.n * 0.02;
  if (q <= 0) return (l.o.visible = false);
  const k = out(q / 0.22), r = q > 0.2 ? exp(-(q - 0.2) * 7) * sin((q - 0.2) * 30) : 0;
  put(l, (1 - k) * -10, (1 - k) * -3, (1 - k) * 2, (1 - k) * 2 + r * 0.16, 1 + r * 0.12, 1 - r * 0.16);
};
/** Turns over like a menu board. */
moves.flip = (l, t) => {
  const k = spring(t - l.n * 0.03, 11, 5.5);
  if (k <= 0.02) return (l.o.visible = false);
  put(l, 0, 0, 0, 0, 1, 1, (1 - k) * 2.6);
};
const jelly = (l, T, from, size = 1) => { const b = clamp((T - from) * 3); l.o.position.y += sin(T * 8 - l.i * 0.6) * 0.07 * b * size; l.o.rotation.z += sin(T * 8 - l.i * 0.6 + 1) * 0.04 * b; };

// ---- Cut-outs, photographs and drawings ---------------------------------------
const shiny = (color, glow = 0.1) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, emissive: color, emissiveIntensity: glow });
/** A picture of food as a card that casts its own shadow. */
function card(name, height, shade = 0.12) {
  const p = pictures[name], c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = p.width; c.height = p.height;
  for (const b of [12, 5, 2, 0]) { x.filter = b ? `blur(${b}px)` : "none"; x.drawImage(p, 0, 0); }
  const d = x.getImageData(0, 0, c.width, c.height), alpha = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  alpha.canvas.width = c.width; alpha.canvas.height = c.height; alpha.drawImage(p, 0, 0);
  const a = alpha.getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < a.length; i += 4) d.data[i] = a[i];
  x.putImageData(d, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.8, alphaTest: 0.5, side: THREE.DoubleSide, emissive: "#fff", emissiveMap: map, emissiveIntensity: shade, envMapIntensity: 0.5 });
  m.shadowSide = THREE.DoubleSide;
  const o = new THREE.Mesh(new THREE.PlaneGeometry((height * p.width) / p.height, height), m), g = new THREE.Group();
  o.castShadow = true;
  g.add(o);
  return g;
}
/** A render with its depth: a still the camera can move through. */
function place(name, lens) {
  const w = 240, h = 135, read = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  read.canvas.width = w + 1; read.canvas.height = h + 1;
  read.filter = "blur(0.8px)";
  read.drawImage(pictures[name + "-depth"], 0, 0, w + 1, h + 1);
  const d = read.getImageData(0, 0, w + 1, h + 1).data, g = new THREE.PlaneGeometry(1, 1, w, h), p = g.attributes.position, ty = 18 / lens * (H / W), tx = 18 / lens;
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
    const i = y * (w + 1) + x, z = max(0.4, (d[i * 4] / 255) * 12);
    p.setXYZ(i, (x / w - 0.5) * 2 * tx * z, (0.5 - y / h) * 2 * ty * z, -z);
  }
  const map = new THREE.Texture(pictures[name]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.needsUpdate = true;
  const m = new THREE.MeshBasicMaterial({ map });
  // The picture is already graded, so undo the film curve it is about to get.
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n vec3 y = min(diffuseColor.rgb, vec3(.96)); diffuseColor.rgb = (-.59 * y + .03 - sqrt(-1.0127 * y * y + 1.3702 * y + .0009)) / (2. * (2.43 * y - 2.51));"); };
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  const s = new THREE.Scene();
  s.add(o);
  return { s, fov: (Math.atan(ty) * 360) / PI };
}
/** A flat drawing made solid: strokes become tubes, fills become slabs. */
function toon(inner, scale = U) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), g = new THREE.Group(), tubes = [], solids = [];
  svg.style.cssText = "position:absolute;visibility:hidden";
  svg.innerHTML = inner;
  document.body.append(svg);
  const add = (o, z = 0) => { o.position.z = z; o.castShadow = true; g.add(o); return o; };
  for (const el of svg.querySelectorAll("path,circle,ellipse")) {
    const M = el.getCTM(), to = (x, y) => new THREE.Vector3((M.a * x + M.c * y + M.e) * scale, -(M.b * x + M.d * y + M.f) * scale, 0), k = Math.hypot(M.a, M.b) * scale;
    const stroke = el.getAttribute("stroke"), fillC = el.getAttribute("fill");
    if (el.tagName !== "path") {
      const r = +(el.getAttribute("r") ?? el.getAttribute("rx")), o = add(new THREE.Mesh(new THREE.SphereGeometry(r * k, 24, 16), shiny(fillC)), 0.02);
      o.position.copy(to(+(el.getAttribute("cx") ?? 0), +(el.getAttribute("cy") ?? 0))).setZ(el.dataset.z ? +el.dataset.z : 0.04);
      o.scale.set(1, +(el.getAttribute("ry") ?? r) / r, 0.45);
      solids.push(o);
      continue;
    }
    for (const part of el.getAttribute("d").split(/(?=M)/)) {
      if (!part.trim()) continue;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", part);
      const L = path.getTotalLength(), n = max(2, Math.ceil(L / 5)), pts = [...Array(n + 1)].map((_, i) => { const q = path.getPointAtLength((L * i) / n); return to(q.x, q.y); });
      if (fillC && fillC !== "none") {
        const o = add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.slice(0, -1).map((v) => new THREE.Vector2(v.x, v.y))), { depth: 0.05, bevelThickness: 0.02, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 4 }), shiny(fillC)), -0.06);
        solids.push(o);
      }
      if (stroke && stroke !== "none") {
        const r = (+el.getAttribute("stroke-width") * k) / 2, m = shiny(stroke), tube = add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 10), m));
        const ends = [0, n].map((i) => { const o = add(new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m)); o.position.copy(pts[i]); return o; });
        tubes.push({ tube, ends, count: tube.geometry.index.count });
      }
    }
  }
  svg.remove();
  /** 0 to 1 draws it on. */
  g.userData.draw = (k) => {
    g.visible = k > 0.01;
    for (const { tube, ends, count } of tubes) { tube.geometry.setDrawRange(0, floor((clamp(k) * count) / 60) * 60); ends[1].visible = k > 0.98; }
    for (const o of solids) o.visible = k > 0.7;
  };
  return g;
}
const at = (o, px, py, z = 0.3) => (o.position.set(X(px), Y(py), z), o);

let S;
function build() {
  const studio = new THREE.Scene();
  studio.environment = env;
  const sweep = cove(C.cream), shine = polish(0.05);
  const key = lit(studio, spot("#fff3e2", 150, 0.62, 0.7)), fill = lit(studio, spot("#ffe0c4", 30, 0.9, 1, 0)), rim = lit(studio, spot("#ffffff", 160, 0.6, 0.7, 0)), wash = lit(studio, spot("#ffffff", 40, 1, 1, 0));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.1, 160), new THREE.MeshStandardMaterial({ roughness: 0.6 }));
  disc.rotation.x = PI / 2;
  disc.castShadow = disc.receiveShadow = true;
  studio.add(sweep, shine, disc);
  const props = [], own = (o) => (studio.add(o), props.push(o), o);

  // The polite plate, on its plinth.
  const plinth = own(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.72, 96), new THREE.MeshStandardMaterial({ color: "#efe2c9", roughness: 0.7 })));
  plinth.position.set(0, 0.36, 0);
  const plate = own(new THREE.Group());
  const china = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.02], [0.5, 0.02], [0.56, 0.035], [0.76, 0.09], [0.78, 0.105], [0.76, 0.115], [0.56, 0.06], [0.5, 0.045], [0, 0.045]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 128), new THREE.MeshPhysicalMaterial({ color: "#fffdf8", roughness: 0.25, clearcoat: 0.6, side: THREE.DoubleSide }));
  china.rotation.x = PI / 2;
  plate.add(china);
  const eyes = toon(`<circle cx="-46" cy="0" r="13" fill="${C.ink}"/><circle cx="46" cy="0" r="13" fill="${C.ink}"/>`), calm = toon(brand.stroke("M-26 52 H26", C.ink, 11)), worry = toon(brand.stroke("M-24 62 q24 -32 48 0", C.ink, 11)), leafP = card("leaf", 0.34);
  for (const o of [eyes, calm, worry]) o.position.z = 0.07;
  leafP.position.set(0.02, 0.3, 0.12);
  leafP.rotation.z = -0.5;
  plate.add(eyes, calm, worry, leafP);
  plinth.castShadow = plinth.receiveShadow = china.castShadow = china.receiveShadow = true;

  // Doors, about to be kicked.
  const doors = [-1, 1].map((s) => {
    const g = own(new THREE.Group()), wood = new THREE.MeshStandardMaterial({ color: "#e9d8b8", roughness: 0.6 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 0.09), wood);
    slab.position.x = -s;
    for (const y of [-0.8, 0.8]) { const q = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.13), wood); q.position.set(-s, y, 0); g.add(q); }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshStandardMaterial({ color: "#c9963f", metalness: 1, roughness: 0.25 }));
    knob.position.set(-s * 1.85, -0.1, 0.12);
    g.add(slab, knob);
    g.position.set(s * 2, 1.5, 2);
    return g;
  });
  const bowl = own(card("bowl", 2.15)), rice = own(card("rice", 2.05)), pepper = own(card("pepper", 1.7)), bag = own(card("bag", 2.1)), skewers = [0, 1, 2].map(() => own(card("skewer", 1.15)));
  const BITS = [["pepper", 1010, 190, 0.62, -0.4, 0.9], ["leaf", 1190, 90, 0.5, 0.6, -0.4], ["plantain", 1740, 190, 0.4, 0.3, 0.8], ["onion", 985, 900, 0.5, -0.2, 1.4], ["plantain", 1160, 1000, 0.36, 2.3, 1.0], ["leaf", 1810, 820, 0.55, 2.2, 1.5], ["pepper", 1760, 1000, 0.52, 0.5, 0.6], ["onion", 1600, 70, 0.4, 0.9, -0.6]].map(([n, x, y, h, r, z]) => Object.assign(own(card(n, h)), { x, y, r, z }));
  const END = [["pepper", 1690, 190, 0.66, 0.4], ["leaf", 230, 200, 0.6, -0.6], ["plantain", 1730, 850, 0.5, 0.5], ["onion", 1440, 90, 0.5, 0.9], ["leaf", 1850, 520, 0.5, 1.2], ["plantain", 540, 100, 0.4, 1.4], ["onion", 1350, 1010, 0.4, 0.2], ["pepper", 90, 520, 0.5, -0.5]].map(([n, x, y, h, r]) => Object.assign(own(card(n, h)), { x, y, r }));
  const mark = (inner, scale) => own(toon(inner, scale));
  const steam = mark(brand.stroke("M-60 60 q36 -40 0 -80 t0 -80 M10 40 q36 -40 0 -80 t0 -80 M80 60 q36 -40 0 -80 t0 -80", C.cream, 11)), stars = [C.cream, C.saffron, C.chili, C.cream].map((c) => mark(D.star(c), U * 1.5)), wave = mark(D.wave(C.chili));
  const flames = [...Array(8)].map((_, i) => mark(D.flame(i % 2 ? "#ffd27a" : C.saffron), U * 1.5)), flame = mark(D.flame(C.chili), U * 1.4);
  const grains = own(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color: "#f08a35", roughness: 0.35, clearcoat: 0.4, emissive: "#b24a10", emissiveIntensity: 0.25 }), 70));
  grains.castShadow = true;
  grains.frustumCulled = false;
  const sparks = own(specks(140, 0.03, "#ffb45e", (i, T) => { const q = (T / (1 + hash(i)) + hash(i * 3)) % 1; return [X(mix(850, 1900, hash(i * 5))) + sin(T * 3 + i) * 0.08, q * 2.6, 0.6 + hash(i * 7) * 1.2, 2.4 * (1 - q) * hash(i * 11)]; }));
  // The pepper's face and limbs: easy going, then in charge.
  const ink = (d, w = 20) => brand.stroke(d, C.ink, w), white = `<ellipse cx="-70" cy="-30" rx="40" ry="48" fill="${C.cream}" data-z="0.06"/><ellipse cx="80" cy="-30" rx="40" ry="48" fill="${C.cream}" data-z="0.06"/>`, pupils = `<circle cx="-60" cy="-26" r="20" fill="${C.ink}" data-z="0.11"/><circle cx="90" cy="-26" r="20" fill="${C.ink}" data-z="0.11"/>`;
  const face = own(new THREE.Group()), parts = { eyes: toon(white + pupils), smile: toon(brand.stroke("M-60 70 Q6 150 78 66", C.cream, 17)), smirk: toon(brand.stroke("M-60 76 Q30 130 84 46", C.cream, 17)), brows: toon(ink("M-118 -96 L-40 -74", 17) + ink("M128 -96 L50 -74", 17)), waving: toon(ink("M0 0 C-90 20 -140 -60 -160 -140")), resting: toon(ink("M240 20 C330 70 360 150 330 220")), hips: toon(ink("M-240 20 C-360 60 -360 150 -236 150") + ink("M240 20 C360 60 360 150 236 150")), legs: toon(ink("M-80 235 L-104 400 h-62") + ink("M84 235 L112 400 h62")) };
  parts.waving.position.set(-240 * U, -20 * U, 0);
  for (const [n, o] of Object.entries(parts)) { if (["hips", "legs", "resting", "waving"].includes(n)) o.position.z = -0.08; face.add(o); }
  // The bag's legs, and who is chasing it.
  const legs = [-1, 1].map(() => own(toon(brand.stroke("M0 0 L0 150 h64", C.ink, 20)))), rush = own(new THREE.Group());
  [300, 480, 660].forEach((y, i) => { const o = toon(brand.stroke("M0 0 h300", C.green, 14)); o.position.set(0, Y(y) - 1.5, i * 0.1); rush.add(o); });
  const walkers = [-2, -1, 0, 1, 2].map((step) => mark(D.pepper(C.cream, 1, { fill: C.saffron, step, w: 8 }), U * 1.4)), chaser = [-2, 0, 2].map((step) => mark(D.pepper(C.ink, 1, { fill: C.chili, step, w: 8 }), U * 1.7));
  // The name.
  const name = own(type("Rodo", 1.22, C.cream, { align: "center", depth: 0.2, bevel: 0.02, emissive: 0.12, rough: 0.35 })), smile = own(new THREE.Group()), chili = toon(`<path d="M-84 6 C-52 40 34 54 78 10 C86 2 98 8 94 20 C70 62 -46 66 -84 6Z" fill="${C.green}"/><path d="M86 8 C90 -2 98 -8 110 -8" fill="none" stroke="${C.saffron}" stroke-width="10"/>`, 0.0128);
  smile.add(chili);
  // Labels on the table.
  const table = place("flat", 52), label = (w, h, c, s, size, tc) => {
    const g = new THREE.Group(), shape = new THREE.Shape(), r = 0.1;
    shape.absarc(w / 2 - r, h / 2 - r, r, 0, PI / 2); shape.absarc(-w / 2 + r, h / 2 - r, r, PI / 2, PI); shape.absarc(-w / 2 + r, -h / 2 + r, r, PI, PI * 1.5); shape.absarc(w / 2 - r, -h / 2 + r, r, PI * 1.5, PI * 2);
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 4 }), shiny(c, 0.35)), words = type(s, size, tc, { align: "center", emissive: 0.15, shadow: false });
    slab.position.z = -0.14;
    words.position.y = -size * 0.34;
    g.add(slab, words);
    g.userData = { words, title: true };
    rig.add(g);
    return g;
  };
  const labels = [label(13, 2, C.cream, "Bring everyone you know.", 1, C.ink), label(9.4, 2.1, C.chili, "There’s plenty.", 1.22, C.cream)];
  labels[0].position.set(0, 1, 0); labels[1].position.set(0.4, -1.15, 0.3);
  // Dark for words to stand on.
  const shades = [false, true].map((top) => {
    const c = document.createElement("canvas"), x = c.getContext("2d"), q = x.createLinearGradient(0, 0, 0, 256);
    c.width = 4; c.height = 256;
    q.addColorStop(0, top ? "rgba(6,14,10,.9)" : "rgba(6,14,10,0)"); q.addColorStop(1, top ? "rgba(6,14,10,0)" : "rgba(6,14,10,.92)");
    x.fillStyle = q; x.fillRect(0, 0, 4, 256);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(24, 7), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    o.position.set(0, top ? 3.4 : -3.4, -1);
    o.userData.title = true;
    rig.add(o);
    return o;
  });
  S = { studio, sweep, shine, key, fill, rim, wash, disc, props, plinth, plate, eyes, calm, worry, doors, bowl, rice, pepper, bag, skewers, BITS, END, steam, stars, wave, flames, flame, grains, sparks, face, parts, legs, rush, walkers, chaser, name, smile, chili, labels, shades, table, room: place("room", 29), booth: place("booth", 33), macro: place("macro", 54) };
}
/** The studio, painted and dressed for one shot. */
function dress(T, colour, show, { disc, dim = 1 } = {}) {
  const s = S;
  for (const o of s.props) o.visible = show.includes(o);
  s.sweep.material.color.set(colour);
  s.disc.visible = !!disc;
  if (disc) { const [c, x, y, k] = disc; s.disc.material.color.set(c); s.disc.position.set(X(x) * 1.1, Y(y), -0.9); s.disc.scale.setScalar(max(0.01, k)); }
  lamp(s.key, -3.2, 5.6, 5.4, 0.5); s.key.target.position.set(0.3, 1.2, 0); s.key.intensity = 98 * dim;
  lamp(s.fill, 4.5, 2.4, 5, 0); s.fill.target.position.set(0, 1.3, 0); s.fill.intensity = 18 * dim;
  lamp(s.rim, 3.6, 4.6, -2, 0); s.rim.target.position.set(0, 1.4, 0); s.rim.intensity = 120 * dim;
  lamp(s.wash, 0, 5, 2, 0); s.wash.target.position.set(0, 1.6, -2.8); s.wash.intensity = 20 * dim;
  s.studio.environmentIntensity = 0.15 * dim;
  s.shine.userData.move();
}
const CUTS = [0, HIT, 8.1, 12.05, 15.45, 20.8, 25.95, 27.35, 29.8, 33.2, 37.4, 46];
/** The lens. Into each cut and out of it, it whips sideways. */
const film = (T, p, l, { fov = 31, focus, ap = 0.02, roll = 0, shake = 0, whip = [1, 1], look = {}, scene = S.studio, still = false } = {}) => {
  const i = CUTS.findLastIndex((c) => T >= c), t = T - CUTS[i], left = CUTS[i + 1] - T, w = still ? 0 : 0.012;
  const x = (whip[0] * 6 * (1 - out(t / 0.24)) - whip[1] * 6 * clamp(1 - left / 0.15) ** 2) || 0;
  Object.assign(shot, {
    scene, fov, ap, look: { exposure: 1.05, vig: 0.55, ...look }, roll: roll + sin(T * 88) * shake * 0.02 + x * 0.015,
    p: [p[0] + x + hand(T, 1) * w + sin(T * 97) * shake * 0.05, p[1] + hand(T, 4) * w + cos(T * 83) * shake * 0.05, p[2]],
    l: [l[0] + x + sin(T * 91) * shake * 0.04, l[1] + cos(T * 79) * shake * 0.04, l[2]],
  });
  shot.focus = focus ?? Math.hypot(...shot.p.map((q, n) => q - shot.l[n]));
};
const flash = (t, a = 0.6) => (t >= 0 ? a * exp(-t * 18) : 0);
const each = (g, t0, t1, T, move) => { const s = g.letters, n = s[s.length - 1].i + 1; for (const l of s) { l.o.visible = true; moves[move](l, T - (t0 + ((t1 - t0) * (l.i - l.n)) / n)); } };
const twinkle = (o, T, t0, px, py, z = 0.6) => { at(o, px, py, z); o.userData.draw(line(T, t0, 0.3)); o.rotation.z = T * 0.6; o.scale.setScalar(1 + 0.15 * sin(T * 5 + px)); };
const squash = (o, b, power = 0.14) => { const q = b > 0 ? exp(-7 * b) * sin(b * 22) * power : 0; o.scale.set(o.scale.x * (1 + q), o.scale.y * (1 - q), 1); };
let poster = false;

const scenes = [
  // Something small, and polite.
  (T) => {
    const s = S, up = spring(T - 2.3, 9, 5), fear = clamp((T - 4.85) / 0.8), tilt = mix(-1.02, -0.06, up) - fear * 0.35;
    dress(T, C.cream, [s.plinth, s.plate], { dim: 1 - fear * 0.4 });
    const drop = bounce((T - 0.05) / 0.6);
    s.plate.rotation.set(tilt, sin(T * 1.1) * 0.05, sin(T * 70) * fear * 0.03);
    s.plate.position.set(sin(T * 90) * fear * 0.03, mix(0.82, 1.48, up) + (1 - drop) * 2, mix(0.05, 0, up));
    s.eyes.userData.draw(line(T, 0.45, 0.2)); s.eyes.scale.set(1, T % 2.1 > 1.98 ? 0.12 : 1 + fear * 0.35, 1); s.eyes.position.y = fear * 0.1;
    s.calm.userData.draw(T < 4.85 ? line(T, 0.5, 0.4) : 0); s.worry.userData.draw(T >= 4.85 ? 1 : 0);
    const k = T / HIT;
    film(T, [mix(-0.5, 0.15, k), mix(2.35, 1.8, smooth(k)), mix(6, 5.2, k) - fear * fear * 0.8], [0, mix(0.78, 0.92, k) + fear * 0.15, 0], { whip: [0, 0], ap: 0.03, shake: fear * fear * 0.5 });
    say("Some dinners are polite.", 460, 965, 92, C.ink, T, 0.75, 1.7, "whisper", { weight: 500, end: 2.1, emissive: 0.02 });
    say("They sit up straight,", 240, 965, 92, C.ink, T, 2.24, 3.05, "pop", { weight: 500, end: 4.55, emissive: 0.02 });
    say("and say very little.", 1135, 965, 62, C.ink, T, 3.15, 4, "whisper", { weight: 500, end: 4.55, emissive: 0.02 });
    say("This one,", 715, 965, 110, C.ink, T, 4.9, 5.3, "pop", { weight: 700, emissive: 0.02 });
  },
  // kicks the door in.
  (T, t) => {
    const s = S, open = out(t / 0.32), b = spring(t + 0.03, 8, 5);
    dress(T, C.green, [s.bowl, s.steam, s.stars[0], s.stars[1], s.wave, ...s.BITS, ...(t < 0.6 && !poster ? s.doors : [])], { disc: [C.chili, 1430, 540, spring(t, 7, 5)] });
    s.doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * open * 2.1; });
    at(s.bowl, mix(960, 1420, out(t / 0.4)), 560 + sin(T * 2) * 8, 0.35);
    s.bowl.scale.setScalar(0.4 + 0.6 * b); squash(s.bowl, t - 0.1); s.bowl.rotation.z = sin(t * 1.3) * 0.02;
    s.BITS.forEach((o, i) => { const k = spring(t - 0.03, 7, 4.5); at(o, mix(1430, o.x, k), mix(575, o.y, k) + sin(t * 2 + i) * 12, o.z * k); o.rotation.set(sin(t + i) * 0.3, sin(t * 1.4 + i) * 0.4, o.r + t * 0.16 * (i % 2 ? 1 : -1) + (1 - k) * 3); o.scale.setScalar(max(0.02, k)); });
    at(s.steam, 1400, 130, 0.5); s.steam.userData.draw(line(t, 0.6, 0.8)); s.steam.rotation.z = sin(T * 3) * 0.05;
    twinkle(s.stars[0], T, HIT + 0.3, 870, 190); twinkle(s.stars[1], T, HIT + 0.4, 1850, 420); at(s.wave, 262, 815, 0.3); s.wave.userData.draw(line(t, 1));
    film(T, [mix(0.5, -0.25, out(t / 2.4)), 1.5, mix(5.5, 6, out(t / 0.5)) - t * 0.1], [0, 1.5, 0], { whip: [0, 1], shake: exp(-t * 6) * 1.4, look: { flash: poster ? 0 : flash(t) } });
    if (poster) { say("Dinner", 130, 440, 230, C.cream, T, HIT, HIT + 0.1, "slam"); say("with a kick.", 136, 620, 150, C.saffron, T, HIT, HIT + 0.1, "slam"); return; }
    say("kicks", 120, 480, 300, C.saffron, T, HIT + 0.02, HIT + 0.06, "kick", { end: 7.95 });
    say("the door in.", 130, 690, 146, C.cream, T, HIT + 0.3, HIT + 0.72, "fall", { end: 7.95 });
  },
  // Rice, over the flames.
  (T, t) => {
    const s = S, toss = abs(sin(max(0, T - 8.7) * PI));
    dress(T, C.chili, [s.rice, s.grains, s.sparks, ...s.flames], { disc: ["#b92d1b", 1430, 520, spring(t, 7, 5)] });
    at(s.rice, 1420, 600 - toss * 70 + (1 - spring(t - 0.05, 8, 5)) * 900, 0.3); s.rice.rotation.z = sin(t * 3.1) * 0.04; s.rice.scale.setScalar(1);
    if (T > 8.7) squash(s.rice, ((T - 8.7) % 1), 0.06);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 70; i++) {
      const p = (t * 0.8 + hash(i)) % 1, a = hash(i * 3) * 6.28, on = t > 0.5 && p > 0.02;
      e.set(t * 5 + i, t * 3 + i * 2, i); q.setFromEuler(e);
      m.compose(new THREE.Vector3(X(1420) + cos(a) * 1.15 * p, Y(520) + sin(p * PI) * (0.7 + hash(i * 5) * 0.7) - p * 0.35, 0.35 + sin(a) * 1.3 * p), q, new THREE.Vector3(0.07, 0.023, 0.023).multiplyScalar(on ? min(1, (1 - p) * 6) : 0.001));
      s.grains.setMatrixAt(i, m);
    }
    s.grains.instanceMatrix.needsUpdate = true;
    s.flames.forEach((o, i) => { at(o, 800 + i * 170, 985, i % 2 ? 0.9 : 0.5); o.userData.draw(line(t, 0.5 + i * 0.06)); o.scale.set(1.2 + sin(T * 9 + i * 2) * 0.1, 1.45 + sin(T * 12 + i * 1.7) * 0.28, 1); o.rotation.z = sin(T * 7 + i) * 0.08; });
    s.sparks.userData.move(T); s.sparks.material.opacity = line(T, 9.6, 0.6);
    film(T, [mix(-0.5, 0.2, smooth(t / 3.9)), 1.55, mix(6.2, 5.6, t / 3.9)], [0.05, 1.5, 0], { whip: [1, 1], look: { glow: 0.09 } });
    say("It starts with", 130, 390, 104, C.cream, T, 8.54, 9.1, "roll", { weight: 600, end: 11.9 });
    say("smoky rice,", 130, 570, 146, C.cream, T, 9.1, 9.95, "fall", { end: 11.9, after: (l, q) => jelly(l, q, 10, 0.6) });
    say("straight off the fire.", 130, 700, 84, C.saffron, T, 10.13, 11.05, "drag", { weight: 700, end: 11.9, dir: -1, emissive: 0.7, after: (l, q) => { if (l.word === 3) l.o.scale.multiplyScalar(1 + 0.12 * abs(sin(q * 14 + l.i))); } });
  },
  // Plantain, close.
  (T, t) => {
    const s = S, k = smooth(t / 3.4);
    s.shades[1].visible = true;
    film(T, [mix(-0.16, 0.16, k), mix(0.04, -0.03, k), mix(0.02, -0.28, k)], [mix(-0.05, 0.05, k), -0.02, -3], { scene: s.macro.s, fov: s.macro.fov * 0.95, focus: 3, ap: 0, whip: [0, 0], still: true, roll: mix(-0.015, 0.02, k), look: { exposure: 1, vig: 0.4, flash: flash(t, 0.25) } });
    say("Sweet plantain,", 130, 235, 178, C.saffron, T, 12.44, 13.4, "flip", { end: 15.3, after: (l, q) => jelly(l, q, 13.2) });
    say("golden at the edges.", 138, 360, 100, C.cream, T, 13.45, 14.7, "pop", { weight: 700, end: 15.3, after: (l, q) => { if (l.word === 0) { const w = exp(-(((q - 14.1 - l.n * 0.05) * 9) ** 2)); l.o.scale.multiplyScalar(1 + w * 0.3); l.o.position.y += w * 0.2; } } });
  },
  // Suya: here, then gone.
  (T, t) => {
    const s = S, g = max(0, T - 19.15) ** 2 * 5200;
    dress(T, C.green, [...s.skewers, s.flame, s.sparks], { disc: [SUN, 1380, 560, spring(t, 7, 5)] });
    s.skewers.forEach((o, i) => { const k = spring(t - 0.1 - i * 0.14, 8, 5); at(o, [1340, 1430, 1340][i] + (1 - k) * 1500 + max(0, g - i * 190), [310, 560, 810][i] + sin(T * 2.4 + i) * 9, 0.3 + i * 0.15); o.rotation.set(0, (1 - k) * -0.8, -0.2 + sin(t * 1.7 + i) * 0.04 + (1 - k) * 0.6); o.scale.setScalar(1.12); });
    at(s.flame, 1760, 190, 0.6); s.flame.userData.draw(line(t, 1)); s.flame.scale.y = 1 + sin(T * 11) * 0.2;
    s.sparks.userData.move(T); s.sparks.material.opacity = 0.9;
    film(T, [mix(0.45, -0.35, smooth(t / 5.2)), 1.5, mix(5.7, 6.1, t / 5.2)], [0, 1.5, 0], { whip: [1, 1], shake: T > 15.85 ? exp(-(T - 15.95) * 7) * 0.6 : 0 });
    say("Suya", 130, 520, 290, C.cream, T, 15.87, 15.9, "slam", { end: 17.5 });
    say("off the grill.", 138, 670, 132, C.saffron, T, 16.25, 17.05, "pop", { weight: 700, end: 17.5 });
    say("Charred,", 130, 400, 190, C.cream, T, 17.81, 18.2, "torn", { end: 20.6 });
    say("spiced,", 130, 590, 190, C.saffron, T, 18.45, 18.8, "kick", { end: 20.6, after: (l, q) => { l.o.rotation.z += sin(q * 40 + l.i * 2) * 0.05 * exp(-max(0, q - 18.7) * 2); } });
    say("and gone in seconds.", 134, 735, 84, C.cream, T, 18.86, 20.1, "pop", { weight: 700, after: (l, q) => { const d = max(0, q - 20.15 - (20 - l.i) * 0.015); l.o.position.x += d * d * 140; l.o.rotation.z -= min(0.6, d * 3); } });
  },
  // A pepper takes charge.
  (T, t) => {
    const s = S, b = T - STOMP, boss = b > -0.35;
    const hop = T > 22.2 && T < 23.5 ? abs(sin((T - 22.2) * 6)) * 60 : 0, leap = b > -0.35 && b < 0 ? sin(((b + 0.35) / 0.35) * PI) * 280 : 0, y = 500 - hop - leap + (1 - spring(t - 0.05, 8, 5)) * 1000, x = 1400 - 30 * line(T, STOMP - 0.35, 0.35);
    dress(T, SUN, [s.pepper, s.face, s.stars[2], s.stars[3]], { disc: b > 0 ? [C.chili, 1390, 520, spring(b, 7, 5)] : null });
    at(s.pepper, x, y, 0.35); s.pepper.scale.setScalar(1 + 0.06 * boss); squash(s.pepper, b, 0.18); s.pepper.rotation.z = sin(t * 3) * 0.04;
    at(s.face, x, y + 70, 0.5); s.face.rotation.z = s.pepper.rotation.z; s.face.scale.copy(s.pepper.scale);
    const k = line(t, 0.6, 0.5), p = s.parts;
    p.eyes.userData.draw(k); p.eyes.scale.y = T % 1.9 > 1.8 ? 0.1 : 1; p.smile.userData.draw(boss ? 0 : k); p.smirk.userData.draw(boss ? 1 : 0); p.brows.userData.draw(boss ? 1 : 0); p.hips.userData.draw(boss ? 1 : 0); p.resting.userData.draw(boss ? 0 : k); p.waving.userData.draw(boss ? 0 : k); p.legs.userData.draw(k);
    p.waving.rotation.z = T > 21.8 ? sin(T * 11) * 0.35 : 0;
    twinkle(s.stars[2], T, 22, 960, 170); twinkle(s.stars[3], T, 22.2, 1810, 250);
    film(T, [mix(-0.4, 0.3, smooth(t / 5.1)), mix(1.3, 1.5, t / 5.1), boss ? mix(5.6, 5.9, out(b / 0.4)) : mix(6.2, 5.7, t / 3.2)], [0, 1.5, 0], { whip: [1, 0], shake: b > 0 ? exp(-b * 7) * 1.4 : 0, look: { flash: flash(b, 0.4) } });
    say("And a pepper", 130, 400, 128, C.ink, T, 21.35, 21.95, "pop", { end: 23.98, emissive: 0.02 });
    say("that thinks", 130, 535, 128, C.ink, T, 22, 22.4, "roll", { end: 23.98, emissive: 0.02 });
    say("it runs", 130, 670, 128, C.ink, T, 22.45, 22.75, "drag", { end: 23.98, emissive: 0.02, dir: -1 });
    say("the place.", 130, 815, 150, C.chili, T, 22.8, 23.3, "kick", { end: 23.98 });
    say("It", 130, 510, 320, C.ink, T, 24.38, 24.4, "slam", { emissive: 0.02, end: 25.8 });
    say("does.", 130, 810, 320, C.chili, T, 24.66, 24.68, "slam", { end: 25.8 });
  },
  // The dining room,
  (T, t) => {
    const s = S, k = smooth(t / 1.5);
    s.shades[0].visible = true;
    film(T, [mix(-0.35, 0.1, k), mix(0.02, -0.02, k), mix(0.1, -0.75, k)], [mix(-0.1, 0.05, k), -0.1, -5], { scene: s.room.s, fov: s.room.fov * 0.95, focus: 4, ap: 0, whip: [0, 0], still: true, look: { exposure: 1.02, flash: flash(t, 0.35) } });
    say("So come in.", 130, 960, 220, C.cream, T, 26.45, 27.05, "fall");
  },
  // and a seat in it.
  (T, t) => {
    const s = S, k = smooth(t / 2.6);
    s.shades[0].visible = true;
    film(T, [mix(-0.16, 0.2, k), mix(0.1, 0, k), mix(0, -0.45, k)], [mix(-0.05, 0.1, k), -0.1, -3], { scene: s.booth.s, fov: s.booth.fov * 0.95, focus: 3, ap: 0, whip: [0, 0], still: true, look: { exposure: 1.02 } });
    say("Sit down.", 130, 820, 165, C.cream, T, 27.46, 28, "fall", { end: 29.6 });
    say("Stay a while.", 130, 990, 165, C.saffron, T, 28.19, 28.75, "roll", { end: 29.6, after: (l, q) => jelly(l, q, 28.8, 0.7) });
  },
  // Everyone's dinner.
  (T, t) => {
    const s = S, k = smooth(t / 3.5);
    film(T, [mix(0.5, -0.4, k), mix(-0.15, 0.2, k), mix(-1.3, -0.35, k)], [mix(0.4, -0.3, k), mix(-0.1, 0.12, k), -9], { scene: s.table.s, fov: s.table.fov * 0.93, focus: 6, ap: 0, whip: [0, 0], still: true, roll: mix(0.06, -0.03, k), look: { exposure: 1.05, flash: flash(t, 0.3) } });
    [[30.12, -0.035], [31.45, 0.035]].forEach(([from, r], i) => { const q = T - from, g = s.labels[i], b = spring(q, 11, 6); g.visible = q > 0; g.scale.setScalar(max(0.01, b)); g.rotation.z = r + (1 - b) * 0.5 + sin(T * 2 + i) * 0.006; });
    each(s.labels[0].userData.words, 30.25, 31.3, T, "pop");
    each(s.labels[1].userData.words, 31.55, 32.1, T, "fall");
  },
  // Dinner, to go. It goes.
  (T, t) => {
    const s = S, hop = abs(sin(max(0, T - 34.76) * 5)) * 46, r = max(0, T - 36.2) ** 2 * 2600, back = T < 36.2 ? -90 * line(T, 35.8, 0.4) : -90, x = 1420 + r + back, y = 470 - hop + (1 - spring(t - 0.1, 8, 5)) * -1200;
    dress(T, C.cream, [s.bag, ...s.legs, s.rush, ...s.chaser], { disc: [SUN, 1420, 520, spring(t, 7, 5)] });
    at(s.bag, x, y, 0.35); s.bag.rotation.z = r > 0 ? -0.16 : sin(T * 10) * 0.02 * (T > 34.7) + (back < 0 ? 0.1 : 0); s.bag.scale.setScalar(1);
    if (T > 34.76) squash(s.bag, (T - 34.76) % 0.628, 0.05);
    const st = sin(T * 22) * (T > 36 ? 0.9 : 0.12), l = line(T, 34.5, 0.3);
    s.legs.forEach((o, i) => { at(o, x + (i ? 120 : -120), y + 320, 0.25); o.userData.draw(l); o.rotation.z = (i ? -st : st); });
    s.rush.visible = r > 0; s.rush.position.set(X(x - 760), 1.5, 0.3);
    s.rush.children.forEach((o) => o.userData.draw(1));
    const cx = mix(-500, 2500, clamp((T - 36.42) / 0.98)), step = floor(T * 16) % 4;
    s.chaser.forEach((o, i) => { o.visible = T > 36.42 && i === [0, 1, 2, 1][step]; at(o, cx, 700 - abs(sin(T * 16)) * 70, 0.9); o.rotation.z = -0.22; });
    film(T, [mix(0.4, -0.3, smooth(t / 4.2)), 1.5, mix(6, 5.8, t / 4.2)], [0, 1.5, 0], { whip: [1, 0] });
    say("And if you’re", 130, 340, 126, C.green, T, 33.65, 34.1, "pop", { emissive: 0.05, end: 37.2 });
    say("in a hurry,", 130, 480, 126, C.green, T, 34.1, 34.5, "kick", { emissive: 0.05, end: 37.2 });
    say("take it", 130, 680, 185, C.chili, T, 34.82, 35, "fall", { end: 37.2 });
    say("with you.", 130, 860, 185, C.chili, T, 35.06, 35.35, "drag", { end: 37.2, dir: -1 });
  },
  // The name.
  (T, t) => {
    const s = S, kick = T - KICK, n = T - 38.2, walk = smooth((T - 38.6) / 1.6), moving = walk > 0 && walk < 1;
    dress(T, C.chili, [s.name, s.smile, ...s.walkers, ...s.END]);
    s.name.position.set(0, 1.62, 0.2);
    s.name.letters.forEach((l) => {
      l.o.visible = true;
      moves.fall(l, T - 37.62);
      if (kick > 0) { const d = max(0, kick - l.n * 0.07); l.o.position.y += abs(sin(d * 6.28)) * 0.75 * exp(-d * 1.5); l.o.rotation.z += sin(d * 12) * 0.22 * exp(-d * 2.4); if (l.n === 3) l.o.rotation.y = -out(d / 0.9) * PI * 2; }
    });
    const k = spring(n, 8, 4.6);
    s.smile.visible = n > 0; s.smile.position.set(0, 1.38, 0.3); s.smile.scale.setScalar(max(0.01, k)); s.smile.rotation.z = (1 - k) * -1.2 + (kick > 0 ? exp(-4 * kick) * sin(kick * 17) * 0.16 : 0);
    const step = moving ? [0, 1, 2, 3, 4, 3, 2, 1][floor(T * 14) % 8] : kick > -0.14 && kick < 0.3 ? 4 : 2 + Math.round(sin(T * 4) * 0.7);
    s.walkers.forEach((o, i) => { o.visible = T > 38.5 && i === step; at(o, mix(-260, 270, walk), 760 - (moving ? abs(sin(T * 14)) * 24 : 0), 0.6); o.rotation.z = kick > -0.14 && kick < 0.5 ? 0.25 * exp(-max(0, kick) * 5) : sin(T * 4) * 0.04; });
    s.END.forEach((o, i) => { const q = kick - i * 0.04, b = bounce(q / 0.7); o.visible = q > 0; at(o, o.x, o.y - (1 - b) * 900 + sin(T * 2 + i) * 9, i % 2 ? 0.9 : -0.3); o.rotation.set(sin(T + i) * 0.25, sin(T * 1.3 + i) * 0.35, o.r + (T - KICK) * 0.12 * (i % 2 ? 1 : -1) + (1 - b) * 4); });
    film(T, [mix(0.35, -0.15, smooth(t / 7)), mix(1.25, 1.5, smooth(t / 2)), kick > 0 ? mix(5.2, 6.1, out(kick / 0.4)) - kick * 0.09 : mix(5.9, 5.3, t / 3.6)], [0, 1.5, 0], { whip: [1, 0], shake: (kick > 0 ? exp(-kick * 6) * 1.3 : 0) + exp(-abs(T - 37.85) * 12) * 0.4, look: { flash: flash(kick, 0.7), fade: 1 - smooth((T - 44.4) / 0.55) } });
    say("Dinner,", 480, 975, 124, C.cream, T, 40.35, 40.55, "pop", { weight: 700 });
    say("with a kick.", 945, 975, 124, C.cream, T, 40.6, 41.05, "kick", { weight: 700, after: (l, q) => { if (l.word === 2) { const d = max(0, q - 41.2 - l.n * 0.05); l.o.position.y += abs(sin(d * 6.28)) * 0.5 * exp(-d * 1.4) * (d > 0); } } });
  },
];

window.film = {
  DURATION: 45,
  pictures: ["bowl", "rice", "pepper", "plantain", "leaf", "onion", "skewer", "bag", "room", "booth", "flat", "macro", "room-depth", "booth-depth", "flat-depth", "macro-depth"],
  async load(list) { await load(list); build(); },
  draw(T, N = 12, cover = false) {
    poster = cover;
    renderFrame(T, N, (q) => {
      clearTitles();
      for (const o of [...S.labels, ...S.shades]) o.visible = false;
      const i = min(scenes.length - 1, CUTS.findLastIndex((c) => T + 1e-4 >= c));
      q = clamp(q, CUTS[i], CUTS[i + 1] - 1e-3);
      scenes[i](q, q - CUTS[i]);
    });
  },
  jpeg: (quality = 0.95) => renderer.domElement.toDataURL("image/jpeg", quality).slice(23),
};
window.ready = true;

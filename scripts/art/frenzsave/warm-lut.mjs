// Writes a 3D LUT that turns Frenzsave's blue and violet into the site's
// champagne and bronze, leaving whites, greys and blacks alone.
//   node scripts/art/frenzsave/warm-lut.mjs <out.cube>
import { writeFileSync } from "node:fs";

const N = 33;
const out = process.argv[2];
const lines = [`TITLE "frenzsave-warm"`, `LUT_3D_SIZE ${N}`];

function rgb2hsl(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl2rgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// Cube order: red fastest, then green, then blue.
for (let bi = 0; bi < N; bi++) for (let gi = 0; gi < N; gi++) for (let ri = 0; ri < N; ri++) {
  const r = ri / (N - 1), g = gi / (N - 1), b = bi / (N - 1);
  const [h, s, l] = rgb2hsl(r, g, b);
  // How "blue or violet" this colour is: hues 185–330, fading at the edges.
  const inBand = smooth(170, 200, h) * (1 - smooth(320, 345, h));
  // Champagne for light blues, deeper bronze for dark navy.
  const target = 36 + 6 * (1 - l);
  const nh = h + (target - h) * inBand;
  const ns = s * (1 - inBand * (l < 0.25 ? 0.75 : 0.35));
  const [nr, ng, nb] = hsl2rgb(nh, ns, l + inBand * (l > 0.35 ? 0.03 : 0));
  lines.push([nr, ng, nb].map((v) => Math.max(0, Math.min(1, v)).toFixed(6)).join(" "));
}
writeFileSync(out, lines.join("\n") + "\n");
console.log("wrote", out);

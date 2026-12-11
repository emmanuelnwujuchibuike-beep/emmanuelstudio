// Cuts a garment out of a photograph with a plain background.
//   node scripts/art/cutout.mjs <photo> <out.png> [tolerance] [inset] ["x,y x,y …" kept whole, in the photo's own pixels]
// A tolerance of "grey:125:18" instead removes anything brighter than 125 whose
// channels differ by less than 18: for soft shadows on a pale wall.
// The background is modelled as a smooth curve fitted to the photo's border;
// whatever matches it and touches the border is removed.
import sharp from "sharp";

const [src, out, tol = "22", inset = "1.2", keep = ""] = process.argv.slice(2);
const meta = await sharp(src).metadata();
const W = meta.width * 2, H = meta.height * 2;
const { data } = await sharp(src).removeAlpha().resize(W, H, { kernel: "lanczos3" }).sharpen({ sigma: 1 }).raw().toBuffer({ resolveWithObject: true });

// Least squares: colour = a + bx + cy + dxy + ex² + fy²
const basis = (x, y) => [1, x, y, x * y, x * x, y * y];
const solve = (samples) => [0, 1, 2].map((ch) => {
  const m = Array.from({ length: 6 }, () => Array(7).fill(0));
  for (const [x, y, c] of samples) { const b = basis(x, y); for (let i = 0; i < 6; i++) { for (let j = 0; j < 6; j++) m[i][j] += b[i] * b[j]; m[i][6] += b[i] * c[ch]; } }
  for (let i = 0; i < 6; i++) { let p = i; for (let r = i; r < 6; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r; [m[i], m[p]] = [m[p], m[i]]; for (let r = 0; r < 6; r++) if (r !== i) { const k = m[r][i] / m[i][i]; for (let c = i; c < 7; c++) m[r][c] -= k * m[i][c]; } }
  return m.map((r, i) => r[6] / r[i]);
});
const at = (x, y) => { const i = (y * W + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
const edge = [];
for (let x = 0; x < W; x += 4) for (let d = 0; d < 24; d += 6) edge.push([x, d], [x, H - 1 - d]);
for (let y = 0; y < H; y += 4) for (let d = 0; d < 12; d += 4) edge.push([d, y], [W - 1 - d, y]);
let samples = edge.map(([x, y]) => [x / W, y / H, at(x, y)]);
const predict = (fit, x, y) => { const b = basis(x / W, y / H); return fit.map((f) => f.reduce((s, k, i) => s + k * b[i], 0)); };
let fit = solve(samples);
const far = (c, p) => Math.max(...c.map((v, i) => Math.abs(v - p[i])));
for (let n = 0; n < 3; n++) { samples = samples.filter(([x, y, c]) => far(c, predict(fit, x * W, y * H)) < 25); fit = solve(samples); }

const poly = keep.split(" ").filter(Boolean).map((p) => p.split(",").map((v) => v * 2));
const kept = (x, y) => { let hit = false; for (let i = 0; i < poly.length; i++) { const [a, b] = poly.at(i - 1), [c, d] = poly[i]; if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit; } return hit; };
const [, light, spread] = tol.startsWith("grey") ? tol.split(":").map(Number) : [];
const isBg = (c, x, y) => (light ? Math.min(...c) > light && Math.max(...c) - Math.min(...c) < spread : far(c, predict(fit, x, y)) <= +tol);
const bg = new Uint8Array(W * H), seen = new Uint8Array(W * H), stack = [];
for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
while (stack.length) {
  const i = stack.pop();
  if (seen[i]) continue;
  seen[i] = 1;
  const x = i % W, y = (i / W) | 0;
  if (kept(x, y) || !isBg(at(x, y), x, y)) continue;
  bg[i] = 1;
  if (x) stack.push(i - 1); if (x < W - 1) stack.push(i + 1); if (y) stack.push(i - W); if (y < H - 1) stack.push(i + W);
}
// Keep only the largest piece: the garment.
const label = new Int32Array(W * H); let best = 0, bestSize = 0, id = 0;
for (let s = 0; s < W * H; s++) if (!bg[s] && !label[s]) {
  id++; let size = 0; const q = [s]; label[s] = id;
  while (q.length) { const i = q.pop(); size++; const x = i % W; for (const j of [x && i - 1, x < W - 1 && i + 1, i - W, i + W]) if (j > 0 && j < W * H && !bg[j] && !label[j]) { label[j] = id; q.push(j); } }
  if (size > bestSize) { bestSize = size; best = id; }
}
const mask = Buffer.from(label.map((v) => (v === best ? 255 : 0)));
// Pull the edge in slightly, so none of the old background shows.
const soft = await sharp(mask, { raw: { width: W, height: H, channels: 1 } }).blur(+inset + 0.4).linear(2.2, -150).toColourspace("b-w").raw().toBuffer();
await sharp(data, { raw: { width: W, height: H, channels: 3 } }).joinChannel(soft, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer()
  .then((b) => sharp(b).trim({ background: "#00000000", threshold: 1 }).png().toFile(out)).then((i) => console.log(out, i.width, i.height));

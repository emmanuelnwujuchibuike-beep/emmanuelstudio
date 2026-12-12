// Cuts the orb out of the owner's reference picture (shape on black) and
// makes a depth map for orb-3d.py: a pillow, thickest in the middle, with the
// folds raised a little by their brightness.
//   node scripts/art/substance/cutout.mjs <picture> <out folder>
// Writes colour.png (the shape, transparent round it) and depth.png (8-bit; it is smoothed again in Blender),
// both square, the shape centred with a margin.
import sharp from "sharp";

const [src, out] = process.argv.slice(2);
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const at = (x, y) => (y * W + x) * 3;
const bright = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) bright[i] = Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);

// 1. Inside: brighter than the background (which stays under ~22), and above
// the faint reflection on the floor beneath it.
const FLOOR = Math.round(H * 0.889);
let mask = new Uint8Array(W * H);
for (let y = 0; y < FLOOR; y++) for (let x = 0; x < W; x++) mask[y * W + x] = bright[y * W + x] > 34 ? 1 : 0;

// 2. Keep the biggest connected piece, then fill its holes (dark folds inside).
const label = new Int32Array(W * H);
let best = 0, bestSize = 0, n = 0;
for (let i = 0; i < W * H; i++) {
  if (!mask[i] || label[i]) continue;
  n++;
  let size = 0;
  const stack = [i];
  label[i] = n;
  while (stack.length) {
    const j = stack.pop();
    size++;
    const x = j % W, y = (j / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const k = yy * W + xx;
      if (mask[k] && !label[k]) {
        label[k] = n;
        stack.push(k);
      }
    }
  }
  if (size > bestSize) [best, bestSize] = [n, size];
}
for (let i = 0; i < W * H; i++) mask[i] = label[i] === best ? 1 : 0;
// Holes: anything not reachable from the border through the outside.
const outside = new Uint8Array(W * H);
const stack = [];
for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
while (stack.length) {
  const j = stack.pop();
  if (outside[j] || mask[j]) continue;
  outside[j] = 1;
  const x = j % W, y = (j / W) | 0;
  if (x > 0) stack.push(j - 1);
  if (x < W - 1) stack.push(j + 1);
  if (y > 0) stack.push(j - W);
  if (y < H - 1) stack.push(j + W);
}
for (let i = 0; i < W * H; i++) mask[i] = outside[i] ? 0 : 1;

// 3. Distance to the edge (two-pass chamfer), for the pillow's thickness.
const dist = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) dist[i] = mask[i] ? 1e9 : 0;
const pass = (xs, ys, dirs) => {
  for (const y of ys) for (const x of xs) {
    const i = y * W + x;
    if (!dist[i]) continue;
    for (const [dx, dy, c] of dirs) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      dist[i] = Math.min(dist[i], dist[yy * W + xx] + c);
    }
  }
};
const range = (a, b, s) => Array.from({ length: Math.abs(b - a) + 1 }, (_, k) => a + k * s);
pass(range(0, W - 1, 1), range(0, H - 1, 1), [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.414], [1, -1, 1.414]]);
pass(range(W - 1, 0, -1), range(H - 1, 0, -1), [[1, 0, 1], [0, 1, 1], [1, 1, 1.414], [-1, 1, 1.414]]);
let maxD = 0;
for (const d of dist) maxD = Math.max(maxD, d);

// 4. Square crop round the shape, with a margin for it to rock in.
let x0 = W, y0 = H, x1 = 0, y1 = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) {
  x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
}
const side = Math.round(Math.max(x1 - x0, y1 - y0) * 1.16);
const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
const left = Math.round(cx - side / 2), top = Math.round(cy - side / 2);
console.log("shape", { x0, y0, x1, y1, side, maxD: Math.round(maxD) });

// Soft edge: alpha rises over the last few pixels and with brightness at the rim.
const rgba = Buffer.alloc(side * side * 4);
const depth = new Uint16Array(side * side);
const lum = new Float32Array(side * side);
for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
  const sx = x + left, sy = y + top;
  if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
  const i = sy * W + sx, o = y * side + x;
  const edge = Math.min(1, dist[i] / 2.5);
  const a = mask[i] ? edge : 0;
  rgba[o * 4] = data[at(sx, sy)];
  rgba[o * 4 + 1] = data[at(sx, sy) + 1];
  rgba[o * 4 + 2] = data[at(sx, sy) + 2];
  rgba[o * 4 + 3] = Math.round(a * 255);
  lum[o] = bright[i] / 255;
  depth[o] = mask[i] ? Math.round(65535 * Math.pow(dist[i] / maxD, 0.55)) : 0;
}
await sharp(rgba, { raw: { width: side, height: side, channels: 4 } }).png().toFile(`${out}/colour.png`);
// Folds: blurred brightness, as a gentle relief on top of the pillow.
const relief = await sharp(Buffer.from(lum.map((v) => v * 255)), { raw: { width: side, height: side, channels: 1 } })
  .blur(6).raw().toBuffer();
const finalDepth = Buffer.alloc(side * side);
for (let o = 0; o < side * side; o++) {
  const p = depth[o] / 65535;
  finalDepth[o] = p ? Math.round(255 * Math.min(1, p * 0.86 + (relief[o] / 255) * 0.14 * Math.min(1, p * 4))) : 0;
}
await sharp(finalDepth, { raw: { width: side, height: side, channels: 1 } }).blur(1.5).png().toFile(`${out}/depth.png`);
console.log("wrote", `${out}/colour.png`, `${out}/depth.png`, side);

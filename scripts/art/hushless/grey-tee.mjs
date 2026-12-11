// Cuts the plain grey T-shirt, with its wooden hanger, out of a photograph of
// it hanging on a white wall, and turns its blue-grey marl to a neutral ash grey.
// Photo: "Hanged grey shirt on white wall", Unsplash (Unsplash License),
// https://unsplash.com/photos/hanged-grey-shirt-on-white-wall-AqLIkOzWDAk
//   node scripts/art/hushless/grey-tee.mjs <photo.jpg> <out.png>
// Measured on the 2600 × 1733 download: the marl is bluer than red by more than
// 14, the wall by less than 12, the hanger's wood redder than blue.
import sharp from "sharp";

const [src, out] = process.argv.slice(2);
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H;
const px = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const MID = Math.round(W * 0.4162); // the collar's centre line (x 1082 of 2600)
const SUN = Math.round(H * 0.52); // below this the shirt's right edge is in sunlight
const LABEL = { x0: Math.round(W * 0.403), x1: Math.round(W * 0.43), y0: Math.round(H * 0.293), y1: Math.round(H * 0.321) }; // the neck label, x 1048–1118, y 508–556

const isShirt = (c) => c[2] - c[0] > 14 && lum(c) < 222;
const isWood = (c) => c[0] - c[2] > 24 && lum(c) < 235;
const mask = new Uint8Array(N);
for (let y = Math.round(H * 0.19); y < Math.round(H * 0.92); y++)
  for (let x = Math.round(W * 0.2); x < Math.round(W * 0.68); x++) {
    const i = y * W + x, c = px(i);
    mask[i] = isShirt(c) ? 1 : isWood(c) ? 2 : 0;
  }
// Smooth the speckled marl: a pixel counts when most of its 7 × 7 square does.
const sum = new Int32Array((W + 1) * (H + 1));
for (let y = 0; y < H; y++) for (let x = 0, r = 0; x < W; x++) { r += mask[y * W + x] ? 1 : 0; sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + r; }
const box = (x, y, d) => { const a = Math.max(0, x - d), b = Math.max(0, y - d), c = Math.min(W, x + d + 1), e = Math.min(H, y + d + 1); return (sum[e * (W + 1) + c] - sum[b * (W + 1) + c] - sum[e * (W + 1) + a] + sum[b * (W + 1) + a]) / ((c - a) * (e - b)); };
const solid = new Uint8Array(N);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) solid[y * W + x] = box(x, y, 3) > 0.5 ? 1 : 0;
const flood = (seeds, ok) => {
  const seen = new Uint8Array(N), stack = [...seeds];
  for (const s of seeds) seen[s] = 1;
  while (stack.length) {
    const i = stack.pop(), x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !seen[j] && ok(j)) { seen[j] = 1; stack.push(j); }
  }
  return seen;
};
// The piece that holds the middle of the chest: the shirt and the hanger in it.
const shirt = flood([Math.round(H * 0.5) * W + MID - 120], (j) => solid[j]);
// The sunlit strip down the right side: mirror the shaded left edge across the collar line.
for (let y = SUN; y < H; y++) {
  let a = -1;
  for (let x = 0; x < MID; x++) if (shirt[y * W + x]) { a = x; break; }
  if (a < 0) continue;
  for (let x = MID; x <= 2 * MID - a; x++) shirt[y * W + x] = 1;
}
// Fill holes: whatever the outside can't reach is cloth.
const outside = flood([0], (j) => !shirt[j]);
for (let i = 0; i < N; i++) shirt[i] = outside[i] || i / W > H * 0.874 ? 0 : 1;
// Smooth the outline: open by 9 px, which drops the shadow slivers under the hem.
const grow = (m, d, all) => {
  const S = new Int32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) for (let x = 0, r = 0; x < W; x++) { r += m[y * W + x]; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + r; }
  const o = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = Math.max(0, x - d), b = Math.max(0, y - d), c = Math.min(W, x + d + 1), e = Math.min(H, y + d + 1), n = S[e * (W + 1) + c] - S[b * (W + 1) + c] - S[e * (W + 1) + a] + S[b * (W + 1) + a];
    o[y * W + x] = all ? (n === (c - a) * (e - b) ? 1 : 0) : n > 0 ? 1 : 0;
  }
  return o;
};
shirt.set(grow(grow(shirt, 9, true), 9, false));
// And only the one piece: nothing left floating under the hem.
shirt.set(flood([Math.round(H * 0.5) * W + MID - 120], (j) => shirt[j]));

// Colour. Sunlit cloth and the label take the marl from beside them.
const rgba = Buffer.alloc(N * 4);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!shirt[i]) continue;
    let c = px(i);
    const wood = isWood(c) && y < H * 0.3;
    const label = x >= LABEL.x0 && x <= LABEL.x1 && y >= LABEL.y0 && y <= LABEL.y1;
    if (!wood && (label || (y >= SUN - 40 && x > MID && !isShirt(c)))) c = label ? px((y + 52) * W + x) : px(y * W + Math.max(0, 2 * MID - x));
    // Inside the neck, where the wall showed: the shaded inside of the back.
    const inner = !wood && !label && y < H * 0.33 && !isShirt(c);
    if (inner) c = px((y + 150) * W + x).map((v) => v * 0.72);
    const l = lum(c);
    const g = wood ? c : [l, l, l * 1.02].map((v) => 118 + (v - 172) * 0.9);
    rgba.set([...g.map((v) => Math.max(0, Math.min(255, Math.round(v)))), 255], i * 4);
  }
// A soft cut edge: alpha from the mask's 3 × 3 average.
for (let y = 1; y < H - 1; y++)
  for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    let s = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += shirt[i + dy * W + dx];
    rgba[i * 4 + 3] = Math.round((s / 9) * 255);
  }
let x0 = W, x1 = 0, y0 = H, y1 = 0;
for (let i = 0; i < N; i++) if (rgba[i * 4 + 3]) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).png().toFile(out);
console.log("done", out, x1 - x0 + 1, y1 - y0 + 1);

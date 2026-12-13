// Turns the Link Hub sculpture renders (scripts/art/link-hub/sculpture.py) into
// the page's art-directed backgrounds: three widths per layout, AVIF and WebP,
// plus the 1200x630 sharing image.
//   node scripts/art/link-hub/encode.mjs
import { existsSync, mkdirSync, statSync } from "node:fs";
import sharp from "sharp";

const src = new URL("./renders/", import.meta.url);
const out = new URL("../../../public/media/link-hub/", import.meta.url);
const path = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Z]:)/i, "$1");
mkdirSync(path(out), { recursive: true });

const layouts = { desktop: [1280, 1920, 2560], tablet: [834, 1240, 1640], mobile: [430, 780, 1170] };
for (const [layout, widths] of Object.entries(layouts)) {
  const input = path(new URL(`${layout}.png`, src));
  if (!existsSync(input)) {
    console.log(`${layout}: no render yet, skipped`);
    continue;
  }
  for (const w of widths) {
    const base = sharp(input).resize({ width: w }).toColourspace("srgb");
    const avif = path(new URL(`sculpture-${layout}-${w}.avif`, out));
    const webp = path(new URL(`sculpture-${layout}-${w}.webp`, out));
    await base.clone().avif({ quality: 60, effort: 6, chromaSubsampling: "4:4:4" }).toFile(avif);
    await base.clone().webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(webp);
    console.log(`${layout}-${w}`, "avif", Math.round(statSync(avif).size / 1024), "KB · webp", Math.round(statSync(webp).size / 1024), "KB");
  }
}

// Sharing image: the whole desktop composition at 1.91:1 (plinth included).
const og = path(new URL("og.jpg", out));
const wide = await sharp(path(new URL("desktop.png", src))).resize({ width: 1600 }).toBuffer();
await sharp(wide)
  .extract({ left: 0, top: 40, width: 1600, height: 838 })
  .resize({ width: 1200, height: 630 })
  .toColourspace("srgb")
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(og);
console.log("og.jpg", Math.round(statSync(og).size / 1024), "KB");

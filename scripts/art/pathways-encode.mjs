// Turns the pathway renders (scripts/art/pathways.py) into the page heroes'
// backgrounds: three widths each, WebP, in public/media/heroes.
//   node scripts/art/pathways-encode.mjs <folder of <shot>-<day|night>.png>
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const [dir] = process.argv.slice(2);
const out = new URL("../../public/media/heroes/", import.meta.url);
mkdirSync(out, { recursive: true });

// 900 is named for the phone band but is 1000 px wide: enough for a 2x screen.
const widths = { 1920: 1920, 1280: 1280, 900: 1000 };
for (const file of readdirSync(dir).filter((f) => /^[a-z]+-(day|night)\.png$/.test(f))) {
  const name = file.replace(".png", "");
  for (const [label, w] of Object.entries(widths)) {
    const target = new URL(`${name}-${label}.webp`, out);
    await sharp(join(dir, file)).resize({ width: w }).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(target.pathname.replace(/^\/([A-Z]:)/, "$1"));
    console.log(`${name}-${label}.webp`, Math.round(statSync(target).size / 1024), "KB");
  }
}

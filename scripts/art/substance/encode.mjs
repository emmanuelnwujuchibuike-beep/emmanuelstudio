// Turns the orb's frames into one round film, a still of the orb, and the
// ring of dust on its own (the page turns that with CSS).
//   node scripts/art/substance/encode.mjs <frames folder> [frames]
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import sharp from "sharp";
const [dir, frames = "192"] = process.argv.slice(2);
const out = "public/media/guide";
const kb = (f) => console.log(f, (statSync(`${out}/${f}`).size / 1024).toFixed(0), "KB");
mkdirSync(out, { recursive: true });
// The orb is a circle of radius 208 in the middle of 640: keep just that square.
execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", "color=0x2a1a80:s=416x416:r=24", "-framerate", "24", "-i", `${dir}/%04d.png`, "-filter_complex", "[1]crop=416:416:112:111[o];[0][o]overlay=shortest=1:format=auto,format=yuv420p", "-frames:v", frames, "-c:v", "libx264", "-preset", "veryslow", "-crf", "26", "-movflags", "+faststart", `${out}/orb.mp4`]);
kb("orb.mp4");
const hole = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><circle cx="320" cy="319.5" r="210"/></svg>');
const disc = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="416" height="416"><circle cx="208" cy="208" r="207.5"/></svg>');
await sharp(`${dir}/0000.png`).composite([{ input: hole, blend: "dest-out" }]).webp({ quality: 70, alphaQuality: 70, effort: 6 }).toFile(`${out}/dust.webp`);
const square = await sharp(`${dir}/0000.png`).extract({ left: 112, top: 111, width: 416, height: 416 }).toBuffer();
await sharp(square).composite([{ input: disc, blend: "dest-in" }]).webp({ quality: 80, effort: 6 }).toFile(`${out}/orb.webp`);
kb("dust.webp");
kb("orb.webp");

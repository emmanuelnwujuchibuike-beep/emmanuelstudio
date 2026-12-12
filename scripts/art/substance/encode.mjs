// Turns the orb's frames (chrome.py) into its looping film, on the black of
// the guide's stage, and a still of it for before the film loads.
//   node scripts/art/substance/encode.mjs <frames folder>
// Three files, best first, so each browser takes the smallest it can play:
// AV1, HEVC (Safari), H.264 (anything else).
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import sharp from "sharp";

const [dir] = process.argv.slice(2);
const out = "public/media/guide";
const kb = (f) => console.log(f, (statSync(`${out}/${f}`).size / 1024).toFixed(0), "KB");
mkdirSync(out, { recursive: true });

// Frames are transparent: lay them on pure black, which TV range keeps black.
const input = ["-f", "lavfi", "-i", "color=black:s=640x640:r=24", "-framerate", "24", "-i", `${dir}/%04d.png`];
const graph = ["-filter_complex", "[0][1]overlay=shortest=1:format=auto,scale=out_range=tv,format=yuv420p"];
const ffmpeg = (codec, file) => {
  execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-y", ...input, ...graph, ...codec, "-an", "-movflags", "+faststart", `${out}/${file}`]);
  kb(file);
};
ffmpeg(["-c:v", "libsvtav1", "-preset", "4", "-crf", "30", "-svtav1-params", "tune=0"], "orb.av1.mp4");
ffmpeg(["-c:v", "libx265", "-preset", "slow", "-crf", "25", "-x265-params", "log-level=error", "-tag:v", "hvc1"], "orb.hevc.mp4");
ffmpeg(["-c:v", "libx264", "-preset", "veryslow", "-crf", "23"], "orb.mp4");

await sharp(`${dir}/0000.png`).flatten({ background: "#000" }).webp({ quality: 82, effort: 6 }).toFile(`${out}/orb.webp`);
kb("orb.webp");

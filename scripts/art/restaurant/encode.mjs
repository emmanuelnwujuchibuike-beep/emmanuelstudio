// Mixes the voice and sound effects (ElevenLabs) and encodes the Rodo
// commercial and its stills for the website.
//   node scripts/art/restaurant/encode.mjs <render folder, with vo/ and sfx/ in it>
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const [dir] = process.argv.slice(2);
const LENGTH = 45;

// The voice, one line at a time: [from, to] in the recording, where it goes.
const lines = [[0, 1.12, 0.7], [2.35, 4.32, 2.2], [5.55, 7.26, 4.85], [8.5, 11.15, 8.5], [12.4, 14.78, 12.4], [16.02, 20.45, 15.8], [21.74, 23.9, 21.3], [25.24, 26.02, 24.3], [27.3, 29.75, 26.4], [31.16, 33.2, 30.2], [34.66, 36.55, 33.6], [37.9, 38.55, 37.8], [40.06, 41.16, 40.3]];

// [sound, seconds, gain in dB, length]
const cues = [
  // Polite: a plate set down, sitting up, saying little.
  ["bowl", 0.22, -13, 0.6], ["ting", 0.75, -4, 1.4], ["swish", 2.22, -16, 0.5], ["ting", 2.5, -8, 1.4], ["riser", 4.4, -17, 1.24],
  // The door.
  ["door", 5.6, 0, 1.4], ["boom", 5.66, -18, 1.2], ["bowl", 5.72, -3, 1], ["blocks", 6.05, 2, 0.9],
  ["flame", 8.4, -15, 1.4], ["sizzle", 9, -22, 3], ["swish", 8.5, -14, 0.5], ["blocks", 9.25, 0, 0.9], ["swish", 10.1, -13, 0.5],
  ["swish", 12.42, -14, 0.5], ["pop", 13.45, -15, 0.4],
  ["sizzle", 15.5, -16, 2.8], ["boom", 15.97, -17, 0.8], ["bowl", 16, -12, 0.6], ["pop", 17.8, -14, 0.4], ["whoosh", 18.36, -15, 0.5], ["pop", 18.5, -12, 0.4], ["whoosh", 19.15, -8, 0.9], ["whoosh", 20.1, -11, 0.8],
  ["boing", 20.98, 1, 0.9], ["swish", 21.95, -15, 0.5], ["whoosh", 22.75, -15, 0.5], ["boing", 23.95, -2, 0.5], ["bowl", 24.35, -4, 1], ["boom", 24.35, -12, 1.2], ["door", 24.35, -3, 0.6], ["door", 24.64, -2, 0.6],
  ["blocks", 26.6, 1, 0.9], ["blocks", 27.6, 0, 0.9], ["swish", 28.15, -14, 0.5],
  ["pop", 30.14, -12, 0.4], ["pop", 31.47, -11, 0.4], ["blocks", 31.75, 0, 0.9],
  ["bag", 33.35, -9, 1.4], ["boing", 34.7, -3, 0.9], ["swish", 35.02, -14, 0.5], ["whoosh", 36.22, -7, 0.9], ["boing", 36.45, -6, 0.5], ["whoosh", 36.7, -10, 0.7],
  ["boom", 37.82, -14, 0.8], ["blocks", 37.8, 3, 0.9], ["whoosh", 38.15, -14, 0.6], ["boing", 38.25, -8, 0.6], ["riser", 38.55, -16, 2.45],
  ["bowl", 41, -5, 1], ["door", 40.98, 3, 1], ["boom", 41, -14, 1.5], ["sting", 41.05, -11, 3.5], ["blocks", 41.4, 2, 0.9],
  ...[8.1, 12.05, 15.45, 20.8, 25.95, 29.8, 33.2, 37.4].map((cut) => ["whoosh", cut - 0.22, -12, 0.9]),
];
/** The score, recut to the picture: [from, to, where it goes, gain in dB, muffled]. */
const score = [[0, 5.45, 0.1, -2], [8, 28.3, 5.69, -6.5], [12, 15.9, 25.95, -5, 1], [20, 31.25, 29.8, -5.5], [32, 36.1, 41.05, -8]];

const run = (args) => execFileSync("ffmpeg", ["-nostdin", "-y", "-v", "error", ...args], { stdio: "inherit" });
const fmt = "aformat=sample_rates=48000:channel_layouts=stereo";
const names = [...new Set(cues.map(([n]) => n))];
const inputs = [`${dir}/vo/all.mp3`, `${dir}/sfx/score.mp3`, `${dir}/sfx/room.mp3`, ...names.map((n) => `${dir}/sfx/${n}.mp3`)];
const put = (at) => `adelay=${Math.round(at * 1000)}:all=1`;
const graph = [
  // Voice: warm, steady, out in front.
  `[0:a]${fmt},highpass=f=75,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=6:release=140:makeup=2,asplit=${lines.length}${lines.map((_, i) => `[v${i}]`).join("")}`,
  ...lines.map(([a, z, at], i) => `[v${i}]atrim=${a}:${z},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st=${(z - a - 0.06).toFixed(2)}:d=0.06,${put(at)}[l${i}]`),
  `${lines.map((_, i) => `[l${i}]`).join("")}amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${LENGTH},asplit[voice][key]`,
  // The band starts when the bowl lands, steps outside for the dining room, and dips under the voice.
  `[1:a]${fmt},asplit=${score.length}${score.map((_, i) => `[s${i}]`).join("")}`,
  ...score.map(([a, z, at, db, far], i) => { const len = z - a, out = i === score.length - 1 ? 0.4 : 0.06; return `[s${i}]atrim=${a}:${z},asetpts=PTS-STARTPTS,${far ? "lowpass=f=700," : ""}volume=${db}dB,afade=t=in:d=0.01,afade=t=out:st=${(len - out).toFixed(2)}:d=${out},${put(at)}[x${i}]`; }),
  `${score.map((_, i) => `[x${i}]`).join("")}amix=inputs=${score.length}:normalize=0,apad=whole_dur=${LENGTH}[band]`,
  `[2:a]${fmt},atrim=0:7.6,asetpts=PTS-STARTPTS,volume=-6dB,afade=t=in:d=0.5,afade=t=out:st=6.8:d=0.8,${put(25.8)}[amb]`,
  `[band][amb]amix=inputs=2:normalize=0,apad=whole_dur=${LENGTH}[bed]`,
  `[bed][key]sidechaincompress=threshold=0.035:ratio=2.6:attack=12:release=200[low]`,
  ...names.map((n, i) => { const count = cues.filter(([c]) => c === n).length; return `[${i + 3}:a]${fmt},asplit=${count}${[...Array(count)].map((_, k) => `[${n}${k}]`).join("")}`; }),
  ...(() => { const used = {}; return cues.map(([n, at, db, len], i) => { used[n] = (used[n] ?? -1) + 1; return `[${n}${used[n]}]atrim=0:${len},afade=t=out:st=${(len * 0.75).toFixed(2)}:d=${(len * 0.25).toFixed(2)},volume=${db}dB,${put(at)}[c${i}]`; }); })(),
  `${cues.map((_, i) => `[c${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,volume=7dB,alimiter=limit=0.9[fx]`,
  `[voice]volume=5dB[loud]`,
  `[loud][low][fx]amix=inputs=3:normalize=0,apad=whole_dur=${LENGTH},atrim=0:${LENGTH},afade=t=out:st=${LENGTH - 0.6}:d=0.6,LOUD,aresample=48000[m]`,
];
// Loudness in two passes, so the quiet stays quiet and the drop stays loud.
const mix = (end, out) => ["-nostdin", "-y", "-hide_banner", ...inputs.flatMap((f, i) => [...(i === 2 ? ["-stream_loop", "-1"] : []), "-i", f]), "-filter_complex", graph.join(";").replace("LOUD", end), "-map", "[m]", "-t", String(LENGTH), ...out];
const aim = "loudnorm=I=-14:TP=-1.5:LRA=20";
const heard = JSON.parse(spawnSync("ffmpeg", mix(aim + ":print_format=json", ["-f", "null", "-"]), { encoding: "utf8" }).stderr.match(/\{[^{}]*\}/g).pop());
const gain = -14 - heard.input_i;
console.log("loudness", heard.input_i, "peak", heard.input_tp, "range", heard.input_lra);
run(mix(`volume=${gain.toFixed(2)}dB,alimiter=limit=0.74:level=0:attack=2:release=60`, [`${dir}/sound.wav`]).slice(3));
if (process.argv.includes("sound")) process.exit();

const media = "public/media/rodo";
mkdirSync(media, { recursive: true });
const frames = ["-framerate", "30", "-i", `${dir}/frames/%04d.jpg`];
const video = (crf) => ["-c:v", "libx264", "-preset", "slow", "-crf", crf, "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
const sound = ["-c:a", "aac", "-b:a", "128k", "-shortest"];
run([...frames, "-i", `${dir}/sound.wav`, "-vf", "scale=out_range=tv", ...video("23"), ...sound, `${media}/film-1080.mp4`]);
run([...frames, "-i", `${dir}/sound.wav`, "-vf", "scale=1280:720:out_range=tv", ...video("24"), ...sound, `${media}/film-720.mp4`]);
run([...frames, "-vf", "trim=start=5.6:end=11.6,setpts=PTS-STARTPTS,scale=640:360:out_range=tv,fps=24", ...video("29"), "-an", `${media}/preview.mp4`]);

const stills = "src/features/projects/media";
const webp = (file, name) => sharp(file).resize(1600).webp({ quality: 84 }).toFile(`${stills}/${name}.webp`);
await webp(`${dir}/cover.jpg`, "rodo-cover");
for (const name of ["room", "table", "flat", "macro", "booth"]) await webp(`${dir}/${name}.png`, `rodo-${name}`);
await webp(`${dir}/site.webp`, "rodo-site");
await webp(`${dir}/frames/1320.jpg`, "rodo-logo");

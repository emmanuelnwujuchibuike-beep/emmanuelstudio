// Mixes the voice and sound effects (ElevenLabs) and encodes the Hushless
// commercial and its stills for the website.
//   node scripts/art/hushless/encode.mjs <render folder, with vo/ and sfx/ in it>
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const [dir] = process.argv.slice(2);
const LENGTH = 45;

// The voice, one line at a time: [from, to] in the recording, where it goes.
const lines = [[0, 2, 0.9], [2.93, 5.15, 3.58], [6.2, 6.55, 6.4], [7.4, 7.95, 7.6], [9.1, 10.86, 11.8], [11.85, 13.87, 15.9], [14.9, 17.12, 21], [18.1, 18.6, 24.3], [19.6, 23.02, 27], [24.47, 27.12, 32.8], [28.5, 29.22, 37.6], [30.56, 31.52, 39.6]];

// [sound, seconds, gain in dB, length]
const cues = [
  // The quiet: a clock, a light coming on, cloth.
  ["knob", 0, -10, 0.6], ["clock", 0, 10, 5], ["clock", 3.4, 10, 3],
  ["swish", 3.6, -18, 0.5], ["swish", 4.36, -18, 0.5], ["swish", 5.06, -18, 0.5],
  // The volume, up.
  ["riser", 6, -15, 2.45], ["knob", 6.95, 2, 1], ["knob", 7.55, 4, 0.9], ["boing", 7.5, -19, 0.6],
  ["boom", 8.47, -4, 2], ["whoosh", 8.9, -16, 0.5], ["whoosh", 9.4, -16, 0.5], ["swish", 10, -12, 0.6], ["swish", 10.14, -13, 0.6], ["swish", 10.26, -14, 0.6],
  // The T-shirt: fire, then letters dropped on concrete.
  ["fire", 11.75, -9, 1.4], ["blocks", 12.82, -9 + 12, 0.9], ["blocks", 13.1, -11 + 12, 0.9], ["fire", 13.8, -11, 1.4],
  // The trousers: dragged in, then lights out.
  ["swish", 15.55, -10, 0.7], ["swish", 15.9, -14, 0.5], ["swish", 16.26, -14, 0.5], ["boing", 16.6, -17, 0.6],
  ["power", 17.2, -4, 1.4], ["neon", 17.36, 4, 2.4], ["neon", 18.7, -2, 2],
  // The hoodie.
  ["boom", 20.55, -14, 1], ["rail", 20.65, -8, 1.4], ["rip", 21, -9, 0.6], ["swish", 22, -15, 0.5], ["swish", 22.46, -15, 0.5], ["rip", 22.78, -8, 0.6], ["blocks", 23.3, -14 + 12, 0.9],
  ["rip", 24.2, 0, 1], ["boom", 24.33, -11, 1.5], ["boom", 24.52, -12, 1.2],
  // One, two, three.
  ["whoosh", 26.55, -12, 0.9], ["blocks", 27.05, -10 + 12, 0.9], ["whoosh", 27.65, -12, 0.9], ["pop", 28.18, -7, 0.4], ["boom", 28.18, -19, 0.5], ["whoosh", 28.95, -12, 0.9], ["blocks", 29.4, -10 + 12, 0.9], ["blocks", 29.75, -11 + 12, 0.9], ["blocks", 30.1, -12 + 12, 0.9], ["whoosh", 30.4, -14, 0.9],
  // Out loud.
  ["rail", 32.4, -5, 1.4], ["blocks", 34.45, -9 + 12, 0.9], ["whoosh", 34.45, -13, 0.8],
  // The name.
  ["power", 36.6, -14, 1.2], ["riser", 37.55, -13, 2.48], ["swish", 39.6, -13, 0.6], ["boom", 40.02, -3, 2], ["sting", 40.05, -9, 3.5], ["blocks", 40.15, -14 + 12, 0.9],
];
/** The score, recut to the picture: [from, to, where it goes, gain in dB]. */
const score = [[0, 8.02, 0.45, 8], [16, 24.8, 8.5, -10], [8.5, 11.82, 17.28, 2], [20, 36.06, 20.6, -8], [39.5, 42, 37.55, 6], [28, 32.45, 40.05, -8]];

const run = (args) => execFileSync("ffmpeg", ["-nostdin", "-y", "-v", "error", ...args], { stdio: "inherit" });
const fmt = "aformat=sample_rates=48000:channel_layouts=stereo";
const names = [...new Set(cues.map(([n]) => n))];
const inputs = [`${dir}/vo/all.mp3`, `${dir}/sfx/score.mp3`, ...names.map((n) => `${dir}/sfx/${n}.mp3`)];
const put = (at) => `adelay=${Math.round(at * 1000)}:all=1`;
const graph = [
  // Voice: warm, steady, out in front.
  `[0:a]${fmt},highpass=f=75,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=6:release=140:makeup=2,asplit=${lines.length}${lines.map((_, i) => `[v${i}]`).join("")}`,
  ...lines.map(([a, z, at], i) => `[v${i}]atrim=${a}:${z},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st=${(z - a - 0.06).toFixed(2)}:d=0.06,${put(at)}[l${i}]`),
  `${lines.map((_, i) => `[l${i}]`).join("")}amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${LENGTH},asplit[voice][key]`,
  // The score drops at 8.5 s, dies with the lights, comes back with the hoodie.
  `[1:a]${fmt},asplit=${score.length}${score.map((_, i) => `[s${i}]`).join("")}`,
  ...score.map(([a, z, at, db], i) => { const len = z - a, out = i === score.length - 1 ? 0.4 : 0.06; return `[s${i}]atrim=${a}:${z},asetpts=PTS-STARTPTS,${i === 2 ? "lowpass=f=900," : ""}volume=${db}dB,afade=t=in:d=0.01,afade=t=out:st=${(len - out).toFixed(2)}:d=${out},${put(at)}[x${i}]`; }),
  `${score.map((_, i) => `[x${i}]`).join("")}amix=inputs=${score.length}:normalize=0,apad=whole_dur=${LENGTH}[bed]`,
  `[bed][key]sidechaincompress=threshold=0.03:ratio=8:attack=10:release=260[low]`,
  ...names.map((n, i) => { const count = cues.filter(([c]) => c === n).length; return `[${i + 2}:a]${fmt},asplit=${count}${[...Array(count)].map((_, k) => `[${n}${k}]`).join("")}`; }),
  ...(() => { const used = {}; return cues.map(([n, at, db, len], i) => { used[n] = (used[n] ?? -1) + 1; return `[${n}${used[n]}]atrim=0:${len},afade=t=out:st=${(len * 0.75).toFixed(2)}:d=${(len * 0.25).toFixed(2)},volume=${db}dB,${put(at)}[c${i}]`; }); })(),
  `${cues.map((_, i) => `[c${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,volume=4dB,alimiter=limit=0.9[fx]`,
  `[voice]volume=5dB[loud]`,
  `[loud][low][fx]amix=inputs=3:normalize=0,apad=whole_dur=${LENGTH},atrim=0:${LENGTH},afade=t=out:st=${LENGTH - 0.6}:d=0.6,LOUD,aresample=48000[m]`,
];
// Loudness in two passes, so the quiet stays quiet and the drop stays loud.
const mix = (end, out) => ["-nostdin", "-y", "-hide_banner", ...inputs.flatMap((f) => ["-i", f]), "-filter_complex", graph.join(";").replace("LOUD", end), "-map", "[m]", "-t", String(LENGTH), ...out];
const aim = "loudnorm=I=-14:TP=-1.5:LRA=20";
const heard = JSON.parse(spawnSync("ffmpeg", mix(aim + ":print_format=json", ["-f", "null", "-"]), { encoding: "utf8" }).stderr.match(/\{[^{}]*\}/g).pop());
const gain = -14 - heard.input_i;
console.log("loudness", heard.input_i, "peak", heard.input_tp, "range", heard.input_lra);
run(mix(`volume=${gain.toFixed(2)}dB,alimiter=limit=0.74:level=0:attack=2:release=60`, [`${dir}/sound.wav`]).slice(3));
if (process.argv.includes("sound")) process.exit();

const media = "public/media/hushless";
mkdirSync(media, { recursive: true });
const frames = ["-framerate", "30", "-i", `${dir}/frames/%04d.jpg`];
const video = (crf) => ["-c:v", "libx264", "-preset", "slow", "-crf", crf, "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
const sound = ["-c:a", "aac", "-b:a", "128k", "-shortest"];
run([...frames, "-i", `${dir}/sound.wav`, "-vf", "scale=out_range=tv", ...video("23"), ...sound, `${media}/film-1080.mp4`]);
run([...frames, "-i", `${dir}/sound.wav`, "-vf", "scale=1280:720:out_range=tv", ...video("24"), ...sound, `${media}/film-720.mp4`]);
run([...frames, "-vf", "trim=start=8.5:end=14.5,setpts=PTS-STARTPTS,scale=640:360:out_range=tv,fps=24", ...video("29"), "-an", `${media}/preview.mp4`]);

const stills = "src/features/projects/media";
const webp = (file, name) => sharp(file).resize(1600).webp({ quality: 84 }).toFile(`${stills}/${name}.webp`);
// Stills straight from the film, by frame.
for (const [name, frame] of Object.entries({ cover: 1280, look: 976, dark: 600, hood: 622, rail: 982, tee: 345, name: 1165 })) await webp(`${dir}/frames/${String(frame).padStart(4, "0")}.jpg`, `hushless-${name}`);

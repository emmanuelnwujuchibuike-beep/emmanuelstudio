// Cuts the guide's recorded voice (ElevenLabs) into one small file per answer.
//   node scripts/art/substance/voice.mjs <folder holding va, vb and vc>
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync } from "node:fs";
const names = {
  va: ["hello", "help", "website", "app", "improve", "video"],
  vb: ["maintain", "consult", "products", "price", "time", "hire"],
  vc: ["collaborate", "contact", "work", "unknown", "thanks", "about"],
};
const out = "public/media/guide";
mkdirSync(out, { recursive: true });
for (const [set, list] of Object.entries(names)) {
  const dir = `${process.argv[2]}/${set}`;
  const file = `${dir}/${readdirSync(dir).find((f) => f.endsWith(".mp3"))}`;
  const total = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  const log = spawnSync("ffmpeg", ["-nostdin", "-i", file, "-af", "silencedetect=-40dB:d=0.25", "-f", "null", "-"]).stderr.toString();
  const ends = [...log.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => ({ end: +m[1], len: +m[2] })).filter((s) => s.end < total - 0.3);
  // The longest pauses are the ones between answers.
  const gaps = [...ends].sort((x, y) => y.len - x.len).slice(0, list.length - 1).sort((x, y) => x.end - y.end);
  console.log(set, total.toFixed(1), ends.map((e) => e.len.toFixed(2)).join(" "));
  list.forEach((name, i) => {
    const from = i ? Math.max(0, gaps[i - 1].end - 0.08) : 0;
    const to = i < gaps.length ? gaps[i].end - gaps[i].len + 0.18 : total;
    execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-y", "-i", file, "-af", `atrim=${from}:${to},asetpts=PTS-STARTPTS,loudnorm=I=-17:TP=-2,aresample=44100,afade=t=in:d=0.02`, "-ac", "1", "-b:a", "64k", "-map_metadata", "-1", `${out}/${name}.mp3`]);
    console.log("  ", name, (to - from).toFixed(2), (statSync(`${out}/${name}.mp3`).size / 1024).toFixed(0) + " KB");
  });
}

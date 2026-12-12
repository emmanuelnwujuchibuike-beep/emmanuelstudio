// Encodes a film for the site. The film is 1920 × 1080 at 30 fps for
// every screen; files are kept small by the codec, not by lowering quality:
//   film.av1.mp4   AV1, 10-bit     Chrome, Edge, Firefox, Android, newer Apple
//   film.hevc.mp4  HEVC, 10-bit    Safari on every iPhone, iPad and Mac
//   film-1080.mp4  H.264           anything else
// The six-second silent card preview gets the same three, at 1280 × 720
// (it is shown at card size; the old one was 640 × 360).
// Measured on Hushless's grainiest five seconds against the rendered frames
// (SSIM, size): old H.264 CRF 23 0.962, 2.8 MB. AV1 CRF 28 0.967, 1.9 MB;
// HEVC CRF 24 0.966, 2.2 MB; H.264 CRF 22 0.964, 3.5 MB.
import { spawnSync } from "node:child_process";

const run = (args) => {
  const r = spawnSync("ffmpeg", ["-nostdin", "-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
  if (r.status) throw new Error("ffmpeg failed: " + args.slice(-1));
};
const tv = "scale=out_range=tv";
const codec = {
  av1: (crf) => ["-c:v", "libsvtav1", "-preset", "5", "-crf", String(crf), "-svtav1-params", "tune=0", "-pix_fmt", "yuv420p10le"],
  hevc: (crf) => ["-c:v", "libx265", "-preset", "slow", "-crf", String(crf), "-x265-params", "log-level=error:aq-mode=3", "-tag:v", "hvc1", "-pix_fmt", "yuv420p10le"],
  h264: (crf) => ["-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-pix_fmt", "yuv420p"],
};
const quality = { film: { av1: 28, hevc: 24, h264: 22 }, preview: { av1: 30, hevc: 26, h264: 24 } };
const files = { av1: "film.av1.mp4", hevc: "film.hevc.mp4", h264: "film-1080.mp4" };
const previews = { av1: "preview.av1.mp4", hevc: "preview.hevc.mp4", h264: "preview.mp4" };

/**
 * @param {{ frames: string, sound: string, media: string, preview: [start: number, end: number] }} o
 *   frames: an image pattern at 30 fps, e.g. "dir/frames/%04d.jpg".
 */
export function encodeFilm({ frames, sound, media, preview: [start, end] }) {
  const input = ["-framerate", "30", "-i", frames];
  for (const kind of ["av1", "hevc", "h264"]) {
    run([...input, "-i", sound, "-vf", tv, ...codec[kind](quality.film[kind]), "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", `${media}/${files[kind]}`]);
    run([...input, "-vf", `trim=start=${start}:end=${end},setpts=PTS-STARTPTS,scale=1280:720,${tv}`, ...codec[kind](quality.preview[kind]), "-an", "-movflags", "+faststart", `${media}/${previews[kind]}`]);
    console.log("encoded", kind);
  }
}

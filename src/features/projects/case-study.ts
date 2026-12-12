import type { Project, ProjectVideo } from "./types";

/**
 * Pure helpers for project pages: what is worth indexing, delivery details,
 * and where the next step leads. No server or browser APIs.
 */

/** Enough real, original writing to be worth finding in a search. */
export function isSubstantive(project: Project): boolean {
  const s = project.story;
  if (!s) return false;
  const parts = [s.overview, s.purpose, s.direction, s.contribution, s.result, s.process.length > 0, project.film?.concept, (project.film?.script.length ?? 0) > 0];
  return parts.filter(Boolean).length >= 5;
}

function ratio(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const d = gcd(width, height);
  return `${width / d}:${height / d}`;
}

function codecs(video: ProjectVideo): string[] {
  const names: (string | null)[] = video.sources.map((s) => (/av01/.test(s.type) ? "AV1" : /hvc1|hev1/.test(s.type) ? "HEVC" : /mp4/.test(s.type) ? "H.264" : null));
  return [...new Set(names.filter((n): n is string => !!n))];
}

/** Delivery details read from the actual files, never typed in by hand. */
export function deliverySpecs(videos: ProjectVideo[]): { label: string; value: string }[] {
  if (!videos.length) return [];
  const specs: { label: string; value: string }[] = [];
  specs.push({
    label: videos.length > 1 ? "Cuts" : "Cut",
    value: videos.map((v) => `${v.label} (${ratio(v.width, v.height)})`).join(", "),
  });
  specs.push({ label: "Resolution", value: videos.map((v) => `${v.width} × ${v.height}`).join(", ") });
  const fps = [...new Set(videos.map((v) => v.fps).filter(Boolean))];
  if (fps.length) specs.push({ label: "Frame rate", value: videos.length > 1 && fps.length > 1 ? videos.map((v) => `${v.label}: ${v.fps} fps`).join(", ") : `${fps[0]} fps` });
  const seconds = videos[0]!.seconds;
  if (seconds) specs.push({ label: "Length", value: `${seconds} seconds` });
  const formats = [...new Set(videos.flatMap(codecs))];
  if (formats.length)
    specs.push({ label: "Files", value: formats.length > 1 ? `MP4 in ${formats.join(", ")}; each device plays the best one it supports` : `MP4 (${formats[0]})` });
  return specs;
}

/** Where someone who liked this project goes next. */
export function nextStep(project: Project): { href: string; label: string; heading: [string, string] } {
  if (project.category === "motion-graphics")
    return { href: "/products/commercial-video", label: "Commission a film", heading: ["Got something", "to show?"] };
  if (project.category === "web-applications")
    return { href: "/products/web-application-development", label: "Plan an application", heading: ["Got one", "to build?"] };
  if (project.category === "websites")
    return { href: "/products/website-development", label: "Plan a website", heading: ["Got one", "to build?"] };
  return { href: "/start-a-project", label: "Start a project", heading: ["Got one", "to build?"] };
}

/** The picture that stands for a project in metadata and structured data. */
export function coverOf(project: Project) {
  const image = project.cover.type === "image" ? project.cover.image : project.videos[0]?.poster;
  if (!image || typeof image.src === "string") return null;
  return { url: image.src.src, width: image.src.width, height: image.src.height, alt: image.alt };
}

// Captures the homepage for visual review: full pages and key sections.
//   npm run home:shots -- http://localhost:3000 docs/screenshots/part-05
// Reduced motion is on, so every section is in its resting state.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const out = process.argv[3] ?? "docs/screenshots/part-05";
const widths = (process.argv[4] ?? "1440,1920,390,430").split(",").map(Number);
const sectionWidths = new Set([widths[0], 390]);
mkdirSync(out, { recursive: true });

const b = await launchBrowser({ args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
await b.reducedMotion(true);
for (const width of widths) {
  const mobile = width < 768;
  const size = (height) => b.send("Emulation.setDeviceMetricsOverride", { width, height: Math.ceil(height), deviceScaleFactor: 1, mobile });
  const home = mobile ? 844 : 900;
  const grab = async () => Buffer.from((await b.send("Page.captureScreenshot", { format: "png" })).result.data, "base64");
  await size(home);
  await b.goto(`${base}/`);
  await b.waitFor(`document.querySelector("[data-scene-poster]")?.classList.contains("opacity-0")`, 30000);
  // No scrollbar gutter; the header shows on the hero only; freeze the hero's height.
  await b.ev(`(() => { const s = document.createElement("style"); s.textContent = "html{scrollbar-gutter:auto!important} .shot-body .site-header, .shot-body main ~ div{visibility:hidden}"; document.head.append(s); const h = document.querySelector("main section > div:last-child"); h.style.minHeight = getComputedStyle(h).minHeight; })()`);
  // Walk the page so lazy images load.
  await b.ev(`(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); })()`);
  await sleep(800);
  const ids = await b.ev(`[...document.querySelectorAll("main section")].map((s) => s.getAttribute("aria-labelledby").replace("-title", ""))`);
  // One screenshot per section, in a window exactly as tall as the section,
  // then stitched: very tall single captures distort viewport-based sizes.
  const parts = [];
  for (const id of [...ids, "footer"]) {
    const el = id === "footer" ? `document.querySelector("footer")` : `document.querySelector('section[aria-labelledby="${id}-title"]')`;
    await b.ev(`document.documentElement.classList.toggle("shot-body", ${id !== "hero"})`);
    const header = id === "hero" ? await b.ev(`document.querySelector(".site-header").offsetHeight`) : 0;
    await size((await b.ev(`${el}.getBoundingClientRect().height`)) + header);
    await sleep(150);
    await b.ev(`scrollTo({ top: ${id === "hero" ? 0 : `${el}.getBoundingClientRect().top + scrollY`}, behavior: "instant" })`);
    await sleep(id === "hero" ? 1500 : 350);
    const png = await grab();
    parts.push(png);
    if (sectionWidths.has(width) && id !== "footer") await sharp(png).jpeg({ quality: 82, mozjpeg: true }).toFile(join(out, `home-${width}-${id}.jpg`));
  }
  let top = 0;
  const layers = [];
  for (const input of parts) {
    layers.push({ input, left: 0, top });
    top += (await sharp(input).metadata()).height;
  }
  await sharp({ create: { width, height: top, channels: 3, background: "#08080a" } }).composite(layers).jpeg({ quality: 78, mozjpeg: true }).toFile(join(out, `home-${width}-full.jpg`));
  console.log(width, top, "px tall");
}
b.close();
process.exit();

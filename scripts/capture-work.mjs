// Screenshots of the portfolio, for docs/screenshots/part-06.
//   node scripts/capture-work.mjs http://localhost:3000
import { mkdirSync } from "node:fs";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const out = "docs/screenshots/part-06";
mkdirSync(out, { recursive: true });
const b = await launchBrowser();
await b.reducedMotion(true);

async function shoot(name, path, width, height, { selector, full = false, before } = {}) {
  await b.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
  await b.goto(base + path);
  await sleep(1000);
  // Wake lazy images.
  await b.ev(`(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } await Promise.all([...document.images].map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 8000); }))); scrollTo(0, 0); })()`);
  if (before) await b.ev(before);
  await sleep(700);
  let clip;
  if (selector) {
    clip = await b.ev(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top + scrollY - 90), width: ${width}, height: Math.min(r.height + 90, 4500) }; })()`);
  } else if (full) {
    clip = { x: 0, y: 0, width, height: await b.ev("document.documentElement.scrollHeight") };
  } else clip = { x: 0, y: 0, width, height };
  const { result: { data } } = await b.send("Page.captureScreenshot", { format: "jpeg", quality: 82, captureBeyondViewport: true, clip: { ...clip, scale: 1 } });
  (await import("node:fs")).writeFileSync(`${out}/${name}.jpg`, Buffer.from(data, "base64"));
  console.log(name);
}

await shoot("work-desktop", "/work", 1440, 900);
await shoot("work-desktop-full", "/work", 1440, 900, { full: true });
await shoot("work-mobile", "/work", 390, 844);
await shoot("work-mobile-full", "/work", 390, 844, { full: true });
await shoot("motion-desktop", "/work", 1440, 900, { selector: "#motion-graphics" });
await shoot("motion-mobile", "/work", 390, 844, { selector: "#motion-graphics" });
await shoot("work-filtered-desktop", "/work?category=web-applications", 1440, 900, { selector: "section[aria-labelledby=featured-title]" });
await shoot("work-empty-desktop", "/work?category=digital-products", 1440, 900);
await shoot("motion-empty-desktop", "/work?film=explainers", 1440, 900, { selector: "#motion-graphics" });
await shoot("film-desktop-full", "/work/frenzsave-promo", 1440, 900, { full: true });
await shoot("film-mobile-full", "/work/frenzsave-promo", 390, 844, { full: true });
await shoot("demonstration-desktop", "/work/online-storefront", 1440, 900);
await shoot("home-work-desktop", "/", 1440, 900, { selector: "section[aria-labelledby=work-title]" });
await b.close();

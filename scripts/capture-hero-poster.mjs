// Re-renders the hero poster (the still shown before the live scene and when
// WebGL is unavailable) from the real scene at rest, with a transparent
// background. Run after changing the sculpture, against a running server:
//   npm run hero:poster -- http://localhost:3000
import { writeFileSync } from "node:fs";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const out = new URL("../src/features/home/hero/hero-poster.webp", import.meta.url);
const b = await launchBrowser({ args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
await b.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1.5, mobile: false });
await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await b.goto((process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "") + "/");
await b.waitFor(`document.querySelector("[data-scene-poster]")?.classList.contains("opacity-0")`, 30000);
await sleep(2500);
// Hide everything except the canvas; transparent page background.
await b.ev(`(() => { const s = document.createElement("style"); s.textContent = "html,body,body *{background:transparent!important;background-image:none!important} body *{visibility:hidden} canvas{visibility:visible!important}"; document.head.append(s); })()`);
await b.send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
await sleep(400);
const box = await b.ev(`(() => { const r = document.querySelector("canvas").getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
const r = await b.send("Page.captureScreenshot", { format: "webp", quality: 82, clip: { ...box, scale: 1 }, captureBeyondViewport: true });
writeFileSync(out, Buffer.from(r.result.data, "base64"));
console.log("poster", box, Buffer.from(r.result.data, "base64").length, "bytes");
b.close();

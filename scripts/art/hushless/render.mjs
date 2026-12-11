// Renders the Hushless or the Rodo commercial.
//   node scripts/art/hushless/render.mjs <hushless | restaurant> <folder of cut-outs> [samples] [seconds,seconds,... | first-last]
// With a list of times it only writes those stills. Frames already on disk
// are kept, so a stopped render picks up where it left off.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { launchBrowser, sleep } from "../../lib/cdp.mjs";

const [which, dir, samples = "12", what = ""] = process.argv.slice(2);
const here = fileURLToPath(new URL("..", import.meta.url)), root = join(here, "../..");
const FPS = 30, N = +samples;
mkdirSync(`${dir}/frames`, { recursive: true });

// Outfit, from the site's own build: the largest Latin file that calls itself Outfit.
const built = join(root, ".next/static");
const css = readdirSync(built, { recursive: true }).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(built, f), "utf8")).join("\n");
const face = [...css.matchAll(/@font-face\{[^}]*\}/g)].map((m) => m[0]).filter((f) => /font-family:\s*"?Outfit"?[;,]/.test(f) && f.includes("U+??")).map((f) => f.match(/url\(([^)]+\.woff2)/)[1].replace(/["']/g, "").split("/").pop())[0];
if (!face) throw new Error("Outfit was not found: build the site first");

const page = `<!doctype html><h1 style="font-family:Film;position:absolute;visibility:hidden">.</h1><style>@font-face{font-family:Film;font-weight:100 900;src:url(/font)}body{margin:0;background:#000;overflow:hidden}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">await Promise.all([300,371,443,500,514,586,600,657,729,800].map((w)=>document.fonts.load(w+" 40px Film","Hushlesrodo"))); await import("/${which}/film.js");</script>`;
const types = { ".js": "text/javascript", ".webp": "image/webp" };
const server = createServer(async (q, r) => {
  const url = q.url.split("?")[0];
  try {
    if (url === "/") return r.writeHead(200, { "content-type": "text/html" }).end(page);
    if (url === "/font") return r.end(readFileSync(join(built, "media", face)));
    if (url.startsWith("/cut/")) return r.writeHead(200, { "content-type": "image/webp" }).end(await (which === "restaurant" && !/room|booth|flat|macro/.test(url) ? sharp(`${dir}/${url.slice(5)}.png`).trim({ background: "#00000000", threshold: 4 }) : sharp(`${dir}/${url.slice(5)}.png`)).webp({ quality: 95, alphaQuality: 100 }).toBuffer());
    const file = url.startsWith("/three/") ? join(root, "node_modules", url) : join(here, url);
    const body = readFileSync(file);
    r.writeHead(200, { "content-type": types[extname(file)] ?? "text/plain" }).end(body);
  } catch { if (!r.headersSent) r.writeHead(404); r.end(); }
}).listen(0);
const port = await new Promise((ok) => server.on("listening", () => ok(server.address().port)));

let b;
async function open() {
  b = await launchBrowser({ args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  await b.goto(`http://localhost:${port}/`);
  if (!(await b.waitFor("window.ready", 60000))) throw new Error("The film did not load: " + b.consoleErrors.join(" | "));
  await b.ev(`film.load(Object.fromEntries(film.pictures.map((n) => [n, "/cut/" + n]))).then(() => 1)`);
}
const shoot = async (T, file) => {
  const data = await b.ev(`(film.draw(${T}, ${N}), film.jpeg())`);
  writeFileSync(file, Buffer.from(data, "base64"));
};
await open();
if (what === "cover") {
  // The poster frame: Rodo's "Dinner with a kick." card.
  writeFileSync(`${dir}/cover.jpg`, Buffer.from(await b.ev(`(film.draw(7.6, ${N}, true), film.jpeg())`), "base64"));
} else if (what.includes(",") || /^[\d.]+$/.test(what)) {
  for (const t of what.split(",")) {
    const at = Date.now();
    await shoot(+t, `${dir}/still-${t}.jpg`);
    console.log(t, Date.now() - at, "ms");
  }
} else {
  const [a, z] = what ? what.split("-").map((x) => Math.round(+x * FPS)) : [0, 45 * FPS];
  for (let i = a, n = 0; i < z; i++) {
    const file = `${dir}/frames/${String(i).padStart(4, "0")}.jpg`;
    if (existsSync(file) && statSync(file).size > 1000) continue;
    for (let tries = 0; ; tries++) {
      try { await shoot(i / FPS, file); break; } catch (e) {
        if (tries > 3) throw e;
        console.log("reopening at", i, String(e).slice(0, 80));
        try { await b.close(); } catch { /* already gone */ }
        await sleep(3000);
        await open();
      }
    }
    if (++n % 90 === 0) console.log(`${i}/${z}`, new Date().toLocaleTimeString());
  }
  console.log("FRAMESDONE");
}
if (b.consoleErrors.length) console.log([...new Set(b.consoleErrors)].slice(0, 6).join("\n"));
await b.close();
server.close();
process.exit(0);

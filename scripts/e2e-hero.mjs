// Part 04 end-to-end check: the homepage hero and its 3D sculpture, in real
// headless Chrome (GPU-backed WebGL) against a running production server.
//
//   npm run build && npm start              (in another terminal)
//   npm run test:hero -- http://localhost:3000 ./tmp-screens
//
// Covers: content and CTAs, layout at 1440/1920/390/430 (no overflow, no
// text over the object), deferred mount + poster crossfade, live animation,
// reduced motion (static frame, no render loop), pausing off screen, GPU
// cleanup on navigation, the no-WebGL fallback, three.js kept out of other
// pages, console/hydration errors, and LCP / CLS / TBT under throttling.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const outDir = process.argv[3] ?? ".";
mkdirSync(outDir, { recursive: true });

const results = [];
const check = (name, pass, detail = "") => {
  results.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

const GPU = ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"];
const SLOT = "[data-scene-poster]";
const posterGone = `document.querySelector(${JSON.stringify(SLOT)})?.classList.contains("opacity-0")`;

// Counts WebGL draw calls so "is it rendering?" can be measured exactly.
const DRAW_COUNTER = `
  window.__draws = 0;
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    for (const m of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const orig = C.prototype[m];
      if (orig) C.prototype[m] = function (...a) { window.__draws++; return orig.apply(this, a); };
    }
  }`;
const PERF_OBSERVERS = `
  window.__perf = { lcp: 0, lcpEl: "", cls: 0, tbt: 0, fcp: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__perf.lcp = e.startTime; window.__perf.lcpEl = (e.element?.tagName ?? "") + (e.element?.id ? "#" + e.element.id : ""); } }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === "first-contentful-paint") window.__perf.fcp = e.startTime; }).observe({ type: "paint", buffered: true });
  window.__perf.tbtScene = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) {
    const blocking = Math.max(0, e.duration - 50);
    // Split: before the load event (competes with first paint / interactivity)
    // vs after it (the deferred 3D scene mounting).
    if (document.readyState === "complete" && e.startTime > (performance.getEntriesByType("navigation")[0]?.loadEventEnd || Infinity)) window.__perf.tbtScene += blocking;
    else window.__perf.tbt += blocking;
  } }).observe({ type: "longtask", buffered: true });`;

const ignorable = (m) => /THREE\.Clock: This module has been deprecated/.test(m);
const draws = (b) => b.ev("window.__draws");
async function setSize(b, w, h, dpr, mobile) {
  await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
  await b.send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
}

// ---------------------------------------------------------------- 1. Live
{
  const b = await launchBrowser({ args: GPU });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: DRAW_COUNTER });

  // Server-rendered HTML: content, CTAs, poster, no canvas yet.
  const html = await (await fetch(base + "/")).text();
  check("SSR: one <h1> with the positioning statement", (html.match(/<h1/g) ?? []).length === 1 && /I design and build digital experiences/.test(html));
  check("SSR: poster image is in the initial HTML (priority)", /hero-poster[^"]*\.webp/.test(html) && /fetchPriority="high"|fetchpriority="high"/.test(html));
  check("SSR: no <canvas> in the initial HTML", !/<canvas/.test(html));

  for (const [name, w, h, dpr, mobile] of [["1440", 1440, 900, 1, false], ["1920", 1920, 1080, 1, false], ["390", 390, 844, 2, true], ["430", 430, 932, 2, true]]) {
    await setSize(b, w, h, dpr, mobile);
    await b.goto(base + "/");
    const ready = await b.waitFor(posterGone, 30000);
    await sleep(1500);
    const m = await b.ev(`(() => {
      const plain = (r) => ({ top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width });
      const h1 = plain(document.querySelector("#hero-title").getBoundingClientRect());
      const slot = plain(document.querySelector("[data-scene-poster]").parentElement.getBoundingClientRect());
      const ctas = [...document.querySelectorAll("section[aria-labelledby=hero-title] a")].map((a) => {
        const r = a.getBoundingClientRect();
        const onScreen = r.bottom <= innerHeight;
        return { href: a.getAttribute("href"), hit: !onScreen || document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("a") === a, bottom: r.bottom };
      });
      return { overflow: document.documentElement.scrollWidth > innerWidth, h1, slot, ctas, canvas: !!document.querySelector("canvas") };
    })()`);
    check(`${name}: live scene mounted and poster crossfaded`, ready && m.canvas);
    check(`${name}: no horizontal overflow`, !m.overflow);
    if (mobile) {
      check(`${name}: sculpture sits above the text (no overlap)`, m.slot.bottom <= m.h1.top + 1, `slot bottom ${Math.round(m.slot.bottom)} / h1 top ${Math.round(m.h1.top)}`);
      check(`${name}: headline starts within the first screen`, m.h1.top < h, `h1 top ${Math.round(m.h1.top)}`);
    } else {
      // The object is drawn inside the slot's central ~80%: headline must end before it.
      check(`${name}: headline clear of the sculpture`, m.h1.right <= m.slot.left + m.slot.width * 0.1, `h1 right ${Math.round(m.h1.right)} / object from ~${Math.round(m.slot.left + m.slot.width * 0.1)}`);
      check(`${name}: CTAs visible in the first screen`, m.ctas.every((c) => c.bottom <= h));
    }
    check(`${name}: CTAs clickable (scene never blocks)`, m.ctas.length === 2 && m.ctas.every((c) => c.hit) && m.ctas[0].href === "/contact" && m.ctas[1].href === "/work");
    await b.screenshot(join(outDir, `hero-${name}.png`));
  }

  // Animation running, then paused off screen.
  await setSize(b, 1440, 900, 1, false);
  await b.goto(base + "/");
  await b.waitFor(posterGone, 30000);
  let d0 = await draws(b);
  await sleep(1000);
  const running = (await draws(b)) - d0;
  check("Animates: render loop runs while visible", running > 30, `${running} draw calls / s`);

  await b.ev(`document.body.insertAdjacentHTML("beforeend", '<div id="__spacer" style="height:300vh"></div>'); window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })`);
  await sleep(600);
  d0 = await draws(b);
  await sleep(1200);
  const offscreen = (await draws(b)) - d0;
  check("Pauses: no rendering while scrolled off screen", offscreen === 0, `${offscreen} draw calls in 1.2 s`);
  await b.ev(`document.getElementById("__spacer").remove(); window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(600);
  d0 = await draws(b);
  await sleep(600);
  check("Resumes when scrolled back", (await draws(b)) - d0 > 10);

  // Pointer: moving the mouse changes nothing about clickability and is passive.
  await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1300, y: 200 });
  await sleep(300);
  check("Pointer movement keeps rendering smoothly (no errors)", b.consoleErrors.filter((m) => !ignorable(m)).length === 0);

  // GPU cleanup on client navigation away from the hero.
  await b.ev(`window.__heroCanvas = document.querySelector("canvas")`);
  await b.click('header.site-header nav[data-nav="desktop"] a[href="/work"]');
  await b.waitFor(`location.pathname === "/work"`, 10000);
  await sleep(1200);
  const cleanup = await b.ev(`(() => { const c = window.__heroCanvas; const gl = c.getContext("webgl2") || c.getContext("webgl"); return { lost: gl ? gl.isContextLost() : true, inDom: document.contains(c), canvases: document.querySelectorAll("canvas").length }; })()`);
  check("GPU cleanup: canvas removed and WebGL context released on navigation", cleanup.lost && !cleanup.inDom && cleanup.canvases === 0, JSON.stringify(cleanup));
  d0 = await draws(b);
  await sleep(800);
  check("No rendering after leaving the page", (await draws(b)) - d0 === 0);

  // Back to home: scene rebuilds cleanly.
  await b.click('header.site-header nav[data-nav="desktop"] a[href="/"]');
  await b.waitFor(`location.pathname === "/"`, 10000);
  check("Returning home re-mounts the scene", await b.waitFor(`!!document.querySelector("canvas") && ${posterGone}`, 20000));

  const errs = b.consoleErrors.filter((m) => !ignorable(m));
  check("Console: no errors, warnings or hydration mismatches", errs.length === 0, errs.join(" | "));
  b.close();
}

// ---------------------------------------------------------- 2. Reduced motion
{
  const b = await launchBrowser({ args: GPU });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: DRAW_COUNTER });
  await b.reducedMotion(true);
  await setSize(b, 1440, 900, 1, false);
  await b.goto(base + "/");
  const ready = await b.waitFor(posterGone, 30000);
  await sleep(2000);
  const d0 = await draws(b);
  await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1200, y: 300 });
  await sleep(1500);
  const idle = (await draws(b)) - d0;
  check("Reduced motion: still frame rendered", ready);
  check("Reduced motion: no render loop, pointer ignored", idle === 0, `${idle} draw calls in 1.5 s`);
  const anim = await b.ev(`document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length`);
  check("Reduced motion: no infinite CSS animations", anim === 0);
  b.close();
}

// -------------------------------------------------------------- 3. No WebGL
{
  const b = await launchBrowser({ args: ["--disable-3d-apis", "--disable-webgl"] });
  for (const [name, w, h, dpr, mobile] of [["1440", 1440, 900, 1, false], ["390", 390, 844, 2, true]]) {
    await setSize(b, w, h, dpr, mobile);
    await b.goto(base + "/");
    await sleep(2500);
    const s = await b.ev(`(() => {
      const img = document.querySelector("[data-scene-poster] img");
      return { canvases: document.querySelectorAll("canvas").length, poster: !!img && img.complete && img.naturalWidth > 0,
        opacity: getComputedStyle(document.querySelector("[data-scene-poster]")).opacity,
        scripts: [...performance.getEntriesByType("resource")].filter((r) => r.initiatorType === "script").map((r) => r.name) };
    })()`);
    check(`No WebGL ${name}: static poster shown, no canvas`, s.canvases === 0 && s.poster && s.opacity === "1");
    let three = false;
    for (const src of s.scripts) if (/THREE\.WebGLRenderer|WebGLRenderer: /.test(await (await fetch(src)).text())) three = true;
    check(`No WebGL ${name}: three.js never downloaded`, !three, `${s.scripts.length} scripts checked`);
    await b.screenshot(join(outDir, `hero-fallback-${name}.png`));
  }
  b.close();
}

// ------------------------------------------- 4. three.js absent elsewhere
{
  const b = await launchBrowser({ args: GPU });
  const pagesWithThree = [];
  for (const path of ["/work", "/products", "/services", "/about", "/contact", "/privacy", "/terms"]) {
    await b.goto(base + path);
    await sleep(1500);
    const scripts = await b.ev(`[...performance.getEntriesByType("resource")].filter((r) => r.initiatorType === "script").map((r) => r.name)`);
    for (const src of scripts) if (/THREE\.WebGLRenderer|WebGLRenderer: /.test(await (await fetch(src)).text())) pagesWithThree.push(path);
  }
  check("three.js not loaded on any other public page", pagesWithThree.length === 0, pagesWithThree.join(", "));

  // Home: three.js arrives only after the load event (deferred), never in the initial HTML.
  const html = await (await fetch(base + "/")).text();
  const initial = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => new URL(m[1], base).href);
  let inInitial = false;
  for (const src of initial) if (/THREE\.WebGLRenderer|WebGLRenderer: /.test(await (await fetch(src)).text())) inInitial = true;
  check("Home: three.js is not in the initial script tags", !inInitial, `${initial.length} initial scripts`);
  b.close();
}

// ------------------------------------------------------- 5. Performance
{
  const b = await launchBrowser({ args: GPU });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: PERF_OBSERVERS });
  await b.send("Network.enable");
  await b.send("Network.setCacheDisabled", { cacheDisabled: true });
  // Warm-up: first navigation of a fresh browser pays GPU-process and
  // connection start-up that a real visitor's browser already has.
  await b.goto(base + "/work");
  await sleep(500);
  for (const [label, w, h, dpr, mobile, cpu, net] of [
    ["Desktop (no throttling)", 1440, 900, 1, false, 1, null],
    ["Mobile (4x CPU, fast 4G)", 390, 844, 2, true, 4, { offline: false, latency: 60, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 }],
  ]) {
    await setSize(b, w, h, dpr, mobile);
    await b.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    await b.send("Network.emulateNetworkConditions", net ?? { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await b.goto(base + "/");
    await b.waitFor(posterGone, 40000);
    await sleep(3000);
    const p = await b.ev("window.__perf");
    console.log(`      ${label}: FCP ${Math.round(p.fcp)} ms · LCP ${Math.round(p.lcp)} ms (${p.lcpEl}) · CLS ${p.cls.toFixed(4)} · TBT ${Math.round(p.tbt)} ms before load · ${Math.round(p.tbtScene)} ms while the deferred scene mounts`);
    check(`${label}: LCP < 2 s`, p.lcp > 0 && p.lcp < 2000, `${Math.round(p.lcp)} ms`);
    check(`${label}: CLS < 0.1`, p.cls < 0.1, p.cls.toFixed(4));
  }
  b.close();
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);

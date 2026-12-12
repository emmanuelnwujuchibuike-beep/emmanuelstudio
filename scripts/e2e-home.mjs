// Part 05 end-to-end check: the complete homepage, in real headless Chrome
// against a running production server.
//
//   npm run build && npm start              (in another terminal)
//   npm run test:home -- http://localhost:3000
import { readFileSync } from "node:fs";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const check = (name, pass, detail = "") => {
  results.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
};
const b = await launchBrowser({ args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const size = async (width, height, mobile) => {
  await b.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await b.send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
};
const section = (id) => `document.querySelector('section[aria-labelledby="${id}-title"]')`;
const ORDER = ["hero", "work", "guide", "introduction", "build", "services", "hire", "collaborate", "improve", "process", "about", "closing"];

// ---- Structure, content, SEO ----
await b.reducedMotion(true);
await size(1440, 900, false);
await b.goto(`${base}/`);
await sleep(1500);
const ids = await b.ev(`[...document.querySelectorAll("main section")].map((s) => s.getAttribute("aria-labelledby")?.replace("-title", ""))`);
check("the guide, and the eleven sections in the briefed order", JSON.stringify(ids) === JSON.stringify(ORDER), ids.join(" > "));
check("every section is labelled by a heading that exists", await b.ev(`[...document.querySelectorAll("main section")].every((s) => /^H[12]$/.test(document.getElementById(s.getAttribute("aria-labelledby"))?.tagName))`));
check("exactly one h1", (await b.ev(`document.querySelectorAll("h1").length`)) === 1);
const levels = await b.ev(`[...document.querySelectorAll("main h1, main h2, main h3, main h4")].map((h) => +h.tagName[1])`);
check("heading levels never skip", levels.every((l, i) => i === 0 || l <= levels[i - 1] + 1));
const seo = await b.ev(`({ title: document.title, desc: document.querySelector('meta[name=description]')?.content, canon: document.querySelector('link[rel=canonical]')?.href, og: document.querySelector('meta[property="og:title"]')?.content })`);
check("title, description, canonical and share title present", Object.keys(seo).length === 4 && Object.values(seo).every(Boolean), seo.title);
check("every image has an alt attribute", await b.ev(`[...document.images].every((i) => i.hasAttribute("alt"))`));
check("no duplicate ids", await b.ev(`(() => { const x = [...document.querySelectorAll("[id]")].map((e) => e.id); return new Set(x).size === x.length; })()`));
check("every demo project is marked as a demonstration", await b.ev(`(() => { const a = [...document.querySelectorAll("main article:not([data-hire-package])")]; return a.length > 0 && a.every((x) => x.textContent.includes("(demonstration)") || x.querySelector('a[href="/work/frenzsave-promo"]')); })()`));
check("the work is near the top: it starts within two screens", await b.ev(`document.getElementById("work").getBoundingClientRect().top + scrollY < innerHeight * 2`));
const films = await b.ev(`(async () => {
  const w = document.getElementById("work");
  const chip = [...w.querySelectorAll(".filter-choice")].find((c) => c.textContent.includes("motion"));
  chip.click();
  await new Promise((r) => setTimeout(r, 300));
  const shown = [...w.querySelectorAll("li[data-slot] article")].map((a) => a.querySelector("h3 a").getAttribute("href"));
  w.querySelector(".filter-choice").click();
  await new Promise((r) => setTimeout(r, 300));
  return { shown, all: w.querySelectorAll("li[data-slot]").length };
})()`);
check("choosing Commercial motion graphics shows only the films", JSON.stringify(films.shown) === JSON.stringify(["/work/frenzsave-promo", "/work/rodo", "/work/hushless"]), JSON.stringify(films));
check("All shows every kind again", films.all === 8, String(films.all));
// Films only move for visitors who have not asked for reduced motion.
await b.reducedMotion(false);
await b.goto(`${base}/`);
await sleep(1200);
await b.ev(`document.querySelector("#work article[data-film]").scrollIntoView({ block: "center", behavior: "instant" })`);
check("a film card plays a silent preview by itself in the middle of the screen", await b.waitFor(`(() => { const v = document.querySelector("#work article[data-film] video"); return v && v.muted && !v.paused && v.hasAttribute("data-on"); })()`, 10000));
// Scroll slowly through every film card: at no moment may two previews play.
const most = await b.ev(`(async () => {
  let most = 0;
  const end = document.querySelector("#work").getBoundingClientRect().bottom + scrollY;
  for (let y = document.querySelector("#work").offsetTop; y < end; y += 60) {
    scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 120));
    most = Math.max(most, [...document.querySelectorAll("video")].filter((v) => !v.paused).length);
  }
  return most;
})()`);
check("only one video plays at a time while scrolling", most === 1, `most at once: ${most}`);
await b.reducedMotion(true);
await b.goto(`${base}/`);
await sleep(1200);
check("hiring shows the published packages (Part 10), with no invented prices", await b.ev(`${section("hire")}.querySelectorAll("[data-hire-package]").length === 3 && !document.querySelector('[data-empty-state="hire-packages"]') && !/[$£€₦]\\s?\\d/.test(${section("hire")}.textContent)`));
const counts = await b.ev(`({ build: ${section("build")}.querySelectorAll(".build-row").length, services: ${section("services")}.querySelectorAll("h3").length, hire: ${section("hire")}.querySelectorAll(".hire-row").length, improve: ${section("improve")}.querySelectorAll("li").length, process: ${section("process")}.querySelectorAll("li").length, closing: ${section("closing")}.querySelectorAll("li").length })`);
// Part 09: the seven services from the services brief replace the nine placeholder entries.
check("item counts match the brief", JSON.stringify(Object.values(counts)) === "[7,7,6,8,6,4]", JSON.stringify(counts));

// ---- Dynamic branding ----
const about = await b.ev(`${section("about")}.textContent`);
const brandName = await b.ev(`document.querySelector(".site-header a")?.textContent.trim()`);
check("about section uses the published brand name", !!brandName && about.includes(brandName), brandName);
check("portrait or its fallback renders", await b.ev(`!!${section("about")}.querySelector("[data-portrait-fallback], img")`));

// ---- Calls to action ----
const expected = {
  hero: ["/work", "/start-a-project"],
  work: ["/work/frenzsave-promo", "/work/rodo", "/work/hushless", "/work/outfit-planner", "/work/clothing-store", "/work/online-storefront", "/work/booking-app", "/work/operations-dashboard", "/work"],
  // Part 07: plus the featured offerings from the catalogue.
  build: ["/products", "/work", "/products/website-videos-promotion", "/products/website-development", "/products/commercial-video"],
  // Part 09: each service name links to its page.
  services: ["/services/website-development", "/services/saas-web-applications", "/services/ecommerce-development", "/services/mobile-applications", "/services/commercial-motion-graphics", "/work#motion-graphics", "/services/improve-existing", "/services/technical-consulting", "/services"],
  // Part 10: plus a request link for each package shown, and the full list.
  hire: ["/hire", "/hire?package=startup-product-build#request", "/hire?package=platform-upgrade#request", "/hire?package=monthly-development#request", "/hire#packages"],
  collaborate: ["/collaborate"],
  improve: ["/improve"],
  about: ["/about"],
  closing: ["/start-a-project", "/hire", "/collaborate", "/improve"],
};
for (const [id, hrefs] of Object.entries(expected)) {
  const found = await b.ev(`[...new Set([...${section(id)}.querySelectorAll("a")].map((a) => a.getAttribute("href")))]`);
  check(`${id}: links to ${hrefs.join(", ")}`, hrefs.every((h) => found.includes(h)) && found.length === hrefs.length, found.join(", "));
}
const links = await b.ev(`[...new Set([...document.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href").split("#")[0]))]`);
const statuses = await Promise.all(links.map(async (l) => [l, (await fetch(base + l, { redirect: "manual" })).status]));
check("every internal link answers 200", statuses.every(([, s]) => s === 200), statuses.filter(([, s]) => s !== 200).join(" ") || `${links.length} links`);
for (const [id, href] of [["closing", "/hire"], ["improve", "/improve"], ["collaborate", "/collaborate"], ["hero", "/start-a-project"]]) {
  await b.goto(`${base}/`);
  await sleep(500);
  await b.ev(`${section(id)}.querySelector('a[href="${href}"]').click()`);
  check(`clicking the ${id} link lands on ${href}`, await b.waitFor(`location.pathname === "${href}" && !!document.querySelector("h1")`));
}

// ---- Accessibility: axe, with everything in its resting state ----
const axe = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
for (const [path, width, scheme] of ["light", "dark"].flatMap((s) => [["/", 1440, s], ["/", 390, s], ...["/hire", "/services", "/products", "/about", "/contact", "/collaborate", "/improve", "/start-a-project", "/work", "/work/hushless", "/privacy"].map((p) => [p, 390, s])])) {
  await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }, { name: "prefers-color-scheme", value: scheme }] });
  await size(width, width < 768 ? 844 : 900, width < 768);
  await b.goto(base + path);
  await sleep(1200);
  await b.ev(axe + ";0");
  const bad = await b.ev(`axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }).then((r) => r.violations.map((v) => v.id + " x" + v.nodes.length + " " + v.nodes[0].target + " " + (v.nodes[0].any[0]?.message ?? "")))`);
  check(`axe finds no problems on ${path} at ${width}, ${scheme}`, bad.length === 0, bad.join(" | "));
}

await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

// ---- Responsive ----
for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920]) {
  await size(width, width < 768 ? 844 : 900, width < 768);
  await b.goto(`${base}/`);
  await sleep(700);
  const m = await b.ev(`(() => {
    const vw = document.documentElement.clientWidth;
    const inClip = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/hidden|clip|auto/.test(getComputedStyle(p).overflowX)) return true; return false; };
    const textual = /^(H[1-6]|P|LI|A|DT|DD)$/;
    const outside = [...document.querySelectorAll("main *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > vw + 1 || r.left < -1) && (textual.test(e.tagName) || !inClip(e)) && !e.closest("svg"); });
    const clipped = [...document.querySelectorAll("main h1, main h2, main h3, main p, main a, main li")].filter((e) => !e.matches(".sr-only") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline");
    // Text blocks inside one section must not overlap each other.
    const overlaps = [];
    for (const s of document.querySelectorAll("main section")) {
      const t = [...s.querySelectorAll("h1, h2, h3, p, dt, dd")].map((e) => [e, e.getBoundingClientRect()]);
      for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
        if (t[i][0].contains(t[j][0])) continue;
        const x = Math.min(t[i][1].right, t[j][1].right) - Math.max(t[i][1].left, t[j][1].left);
        const y = Math.min(t[i][1].bottom, t[j][1].bottom) - Math.max(t[i][1].top, t[j][1].top);
        if (x > 2 && y > 4) overlaps.push(t[i][0].textContent.slice(0, 20) + "/" + t[j][0].textContent.slice(0, 20));
      }
    }
    const small = [...document.querySelectorAll("main a, main button")].filter((a) => { const r = a.getBoundingClientRect(); return r.width && r.height < 36 && !a.closest("article"); });
    const name = (e) => e.tagName + ":" + e.textContent.trim().slice(0, 24);
    return { over: document.documentElement.scrollWidth - vw, outside: outside.map(name), clipped: clipped.map(name), overlaps, small: small.map(name), h2: Math.max(...[...document.querySelectorAll("h2")].map((h) => parseFloat(getComputedStyle(h).fontSize))) };
  })()`);
  check(`${width}: no overflow, clipping or overlap`, m.over <= 0 && !m.outside.length && !m.clipped.length && !m.overlaps.length, JSON.stringify({ over: m.over, outside: m.outside.slice(0, 3), clipped: m.clipped.slice(0, 3), overlaps: m.overlaps.slice(0, 3) }));
  check(`${width}: links and buttons are comfortable targets`, !m.small.length, m.small.join(", "));
  if (width < 768) check(`${width}: headings stay modest`, m.h2 <= 56, `${m.h2}px`);
}

// ---- Interactions ----
await size(1440, 900, false);
await b.goto(`${base}/`);
await sleep(800);
await b.ev(`document.querySelector("input[type=range]").scrollIntoView({ block: "center" }); document.querySelector("input[type=range]").focus()`);
await sleep(400);
const split = `document.querySelector(".before-after").style.getPropertyValue("--split")`;
const before = await b.ev(split);
for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
await sleep(300);
const after = await b.ev(split);
check("before/after comparison works from the keyboard", before !== after, `${before} to ${after}`);

// ---- Motion ----
const animated = `document.getAnimations().filter((a) => a.timeline?.constructor.name === "ViewTimeline").length`;
check("reduced motion: no scroll animation", (await b.ev(animated)) === 0);
check("reduced motion: nothing hidden or faded", await b.ev(`[...document.querySelectorAll(".rise")].every((e) => getComputedStyle(e).opacity === "1")`));
await b.reducedMotion(false);
await b.goto(`${base}/`);
await sleep(600);
check("normal motion: sections animate with the scroll timeline", (await b.ev(animated)) > 10, `${await b.ev(animated)} animations`);
const stuck = await b.ev(`(async () => { const bad = []; for (const e of document.querySelectorAll(".rise")) { e.scrollIntoView({ block: "center", behavior: "instant" }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); if (+getComputedStyle(e).opacity < 0.99) bad.push(e.textContent.slice(0, 30)); } return bad; })()`);
check("normal motion: everything is fully visible once on screen", stuck.length === 0, stuck.join(", "));
check("scrolling is not hijacked", await b.ev(`(async () => { scrollTo({ top: 0, behavior: "instant" }); scrollTo({ top: 3000, behavior: "instant" }); await new Promise((r) => setTimeout(r, 300)); return Math.abs(scrollY - 3000) < 2; })()`));

const errors = b.consoleErrors.filter((m) => !/THREE\.Clock: This module has been deprecated/.test(m));
check("no console or hydration errors", errors.length === 0, errors.join(" | "));
b.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

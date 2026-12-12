// End-to-end check of the hero, the studio guide (the talking orb) and the
// light and dark themes, in real headless Chrome against a production server.
//
//   npm run build && npm start              (in another terminal)
//   npm run test:hero -- http://localhost:3000 ./tmp-screens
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

async function setSize(b, w, h, dpr, mobile) {
  await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
  await b.send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
}
const media = (b, features) => b.send("Emulation.setEmulatedMedia", { features: Object.entries(features).map(([name, value]) => ({ name, value })) });

// -------------------------------------------------------------- 1. Hero
{
  const b = await launchBrowser();
  const html = await (await fetch(base + "/")).text();
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].trim() ?? "";
  const brand = html.match(/aria-label="[A-Z]+, ([^"]+) — home"/)?.[1] ?? "";
  check("SSR: one <h1>, and it is the name", (html.match(/<h1/g) ?? []).length === 1 && h1 === brand && brand.length > 0, h1);
  check("SSR: the positioning statement follows", /Websites, apps and video/.test(html));
  check("SSR: no <canvas>: the hero needs no 3D engine", !/<canvas/.test(html));

  for (const [name, w, h, dpr, mobile] of [["320", 320, 640, 2, true], ["390", 390, 844, 2, true], ["430", 430, 932, 2, true], ["1440", 1440, 900, 1, false], ["1920", 1920, 1080, 1, false]]) {
    await setSize(b, w, h, dpr, mobile);
    await b.goto(base + "/");
    await sleep(2500);
    const m = await b.ev(`(() => {
      const h1 = document.querySelector("#hero-title").getBoundingClientRect();
      const ctas = [...document.querySelectorAll("section[aria-labelledby=hero-title] a")].map((a) => {
        const r = a.getBoundingClientRect();
        return { href: a.getAttribute("href"), bottom: r.bottom, hit: r.bottom > innerHeight || document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("a") === a };
      });
      const imgs = [...document.querySelectorAll(".hero-wall img")].filter((i) => { const r = i.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth; });
      const mark = document.querySelector(".site-header a[aria-label$='— home']");
      return { overflow: document.documentElement.scrollWidth > innerWidth, bottom: h1.bottom, right: h1.right, ctas, imgs: imgs.length, broken: imgs.filter((i) => i.complete && !i.naturalWidth).length, mark: mark.textContent.trim() };
    })()`);
    const initials = brand.split(/\s+/).map((word) => word[0]).join("").toUpperCase();
    check(`${name}: header shows the initials`, m.mark === initials, m.mark);
    check(`${name}: no horizontal overflow`, !m.overflow);
    check(`${name}: the name is in the first screen`, m.bottom <= h && m.right <= w, `bottom ${Math.round(m.bottom)}`);
    check(`${name}: picture wall shown, nothing broken`, m.imgs >= 6 && m.broken === 0, `${m.imgs} pictures`);
    check(`${name}: all four ways in work`, m.ctas.length === 4 && m.ctas.every((c) => c.hit) && m.ctas.map((c) => c.href).join(" ") === "/work /start-a-project /hire /collaborate", m.ctas.map((c) => c.href).join(" "));
    if (!mobile) check(`${name}: buttons in the first screen`, m.ctas.every((c) => c.bottom <= h));
    await b.screenshot(join(outDir, `hero-${name}.png`));
  }
  b.close();
}

// ------------------------------------------------- 2. Guide and themes
{
  const b = await launchBrowser();
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: PERF_OBSERVERS });
  await b.send("Network.enable");
  await media(b, { "prefers-color-scheme": "light" });
  await setSize(b, 1440, 900, 1, false);
  b.requests.length = 0;
  await b.goto(base + "/");
  await sleep(1500);
  check("Guide: nothing downloaded before it is reached", !b.requests.some((u) => /\/media\/guide\/.*\.(mp3|mp4)/.test(u)));
  await b.ev(`document.querySelector("#guide").scrollIntoView({ block: "center", behavior: "instant" })`);
  await sleep(2500);
  const playing = `(() => { const v = document.querySelector(".orb video"); return !v.paused && v.currentTime > 0; })()`;
  check("Guide: the orb moves once in view", await b.ev(playing));
  check("Guide: silent until the visitor has clicked or tapped", !b.requests.some((u) => /\.mp3/.test(u)));
  check("Guide: six suggestions", (await b.ev(`document.querySelectorAll("#guide ul button").length`)) === 6);

  await b.click("#guide ul li:nth-child(1) button");
  await sleep(1500);
  const first = await b.ev(`({ id: document.querySelector("[data-guide-answer]").dataset.guideAnswer, speaking: document.querySelector(".orb").hasAttribute("data-speaking"), loud: +getComputedStyle(document.querySelector(".orb")).getPropertyValue("--loud") })`);
  check("Guide: a suggestion is answered out loud", first.id === "website" && first.speaking && b.requests.some((u) => u.endsWith("/media/guide/website.mp3")), JSON.stringify(first));

  const ask = async (question) => {
    await b.ev(`document.querySelector("#guide-question").value = ${JSON.stringify(question)}; document.querySelector("#guide form").requestSubmit()`);
    await sleep(350);
    return b.ev(`({ id: document.querySelector("[data-guide-answer]").dataset.guideAnswer })`);
  };
  const wrong = [];
  for (const [question, id] of [
    ["How much does a website cost?", "price"],
    ["can you fix my slow website", "improve"],
    ["I want a landing page", "website"],
    ["do you build mobile apps?", "app"],
    ["I need a motion graphics advert", "video"],
    ["how long will it take", "time"],
    ["Are you available for hire?", "hire"],
    ["how can I contact you", "contact"],
    ["can I see your previous work", "work"],
    ["I want to partner with you", "collaborate"],
    ["who looks after it and keeps it updated?", "maintain"],
    ["I'm not sure which technology to choose", "consult"],
    ["do you sell templates", "products"],
    ["are you a robot?", "about"],
    ["thank you", "thanks"],
    ["hello", "hello"],
    ["zxqv blorp", "unknown"],
  ]) {
    const got = await ask(question);
    if (got.id !== id) wrong.push(`"${question}" → ${got.id}, not ${id}`);
  }
  check("Guide: 17 different questions reach the right recorded answer", wrong.length === 0, wrong.join("; "));
  check("Guide: every request stays on this site (no AI service)", b.requests.every((u) => u.startsWith(base) || /^(data|blob):/.test(u)), b.requests.filter((u) => !u.startsWith(base) && !/^(data|blob):/.test(u)).join(" "));
  const clips = await Promise.all(["hello", "help", "website", "app", "improve", "video", "maintain", "consult", "products", "price", "time", "hire", "collaborate", "contact", "work", "unknown", "thanks", "about"].map(async (id) => (await fetch(`${base}/media/guide/${id}.mp3`)).ok));
  check("Guide: all 18 recordings exist", clips.every(Boolean));

  await b.ev(`window.scrollTo({ top: document.querySelector("#guide").offsetTop + 1800, behavior: "instant" })`);
  await sleep(1500);
  check("Guide: offers help when scrolled past", await b.ev(`/Need help with something/.test(document.querySelector(".guide-offer")?.textContent ?? "")`));
  check("Guide: the offer is spoken", b.requests.some((u) => u.endsWith("/media/guide/help.mp3")));
  check("Guide: the orb rests off screen", !(await b.ev(playing)));
  await b.click(".guide-offer > button:first-child");
  await sleep(1500);
  check("Guide: the offer leads back to the question box", await b.ev(`document.activeElement.id === "guide-question" && !document.querySelector(".guide-offer")`));

  // Themes
  const tone = `(() => { const c = (s) => getComputedStyle(document.querySelector(s)).backgroundColor; return { theme: document.documentElement.dataset.theme, guide: c("#guide"), body: getComputedStyle(document.body).backgroundColor, hero: c(".hero") }; })()`;
  const light = await b.ev(tone);
  check("Light device: the orb on its black stage below the hero, hero stays dark", light.theme === "light" && light.guide === "rgb(0, 0, 0)" && /rgb\((\d|1\d), /.test(light.hero), JSON.stringify(light));
  await media(b, { "prefers-color-scheme": "dark" });
  await sleep(400);
  const dark = await b.ev(tone);
  check("Dark device: the sections turn dark at once", dark.theme === "dark" && dark.guide === "rgb(0, 0, 0)" && dark.body === "rgb(8, 8, 10)", JSON.stringify(dark));
  await setSize(b, 390, 844, 2, true);
  await b.goto(base + "/");
  await sleep(1200);
  await b.click('.site-header button[aria-haspopup="dialog"]');
  await sleep(700);
  check("Menu: Device, Light and Dark choices", (await b.ev(`[...document.querySelectorAll("dialog[open] fieldset label")].map((l) => l.textContent).join()`)) === "Device,Light,Dark");
  await b.ev(`document.querySelector('dialog[open] input[value="light"]').click()`);
  await sleep(400);
  check("Menu: choosing Light overrides a dark device", (await b.ev(tone)).theme === "light");
  await b.screenshot(join(outDir, "menu-light-390.png"));
  await b.goto(base + "/work");
  await sleep(800);
  check("The choice is remembered on the next page", await b.ev(`document.documentElement.dataset.theme === "light"`));
  await b.ev(`localStorage.removeItem("theme")`);

  // Reduced motion
  await media(b, { "prefers-reduced-motion": "reduce" });
  await b.goto(base + "/#guide");
  await sleep(2500);
  check("Reduced motion: the orb stays a still picture", await b.ev(`!document.querySelector(".orb video").hasAttribute("src")`));
  const moving = await b.ev(`document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length`);
  check("Reduced motion: nothing loops", moving === 0);
  check("Console: no errors, warnings or hydration mismatches", b.consoleErrors.length === 0, b.consoleErrors.join(" | "));
  b.close();
}

// ------------------------------------------------------- 3. Performance
{
  const b = await launchBrowser();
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
    await sleep(3000);
    const p = await b.ev("window.__perf");
    console.log(`      ${label}: FCP ${Math.round(p.fcp)} ms · LCP ${Math.round(p.lcp)} ms (${p.lcpEl}) · CLS ${p.cls.toFixed(4)} · TBT ${Math.round(p.tbt)} ms before load`);
    // The site's performance budget.
    check(`${label}: FCP < 1.6 s`, p.fcp > 0 && p.fcp < 1600, `${Math.round(p.fcp)} ms`);
    check(`${label}: LCP < 1.6 s`, p.lcp > 0 && p.lcp < 1600, `${Math.round(p.lcp)} ms`);
    check(`${label}: CLS < 0.1`, p.cls < 0.1, p.cls.toFixed(4));
  }
  b.close();
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);

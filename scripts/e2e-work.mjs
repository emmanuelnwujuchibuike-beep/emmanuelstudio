// Part 06 end-to-end check: the portfolio, in real Chrome against a running
// production server.
//
//   npm run build && npm start              (in another terminal)
//   npm run test:work -- http://localhost:3000
import { readFileSync } from "node:fs";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const check = (name, pass, detail = "") => {
  results.push(!!pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
};
const b = await launchBrowser();
await b.send("Network.enable");
const NINE = [
  "Commercial promotional videos",
  "SaaS product promotional videos",
  "Website and application promotional videos",
  "UI/UX animation and interface demonstrations",
  "Product feature videos",
  "Explainer videos",
  "Brand advertisements",
  "App launch and product launch videos",
  "Custom motion graphics",
];
const WORK = '[data-filter="category"]';
const FILM = '[data-filter="film"]';
const visible = (scope) => `[...document.querySelectorAll('${scope} article')].filter((a) => a.offsetParent).length`;
const button = (scope, label) => `[...document.querySelectorAll('${scope} .filter-choice')].find((x) => x.firstElementChild.textContent === ${JSON.stringify(label)})`;
const videoRequests = async () => b.ev(`performance.getEntriesByType("resource").filter((r) => /\\.(mp4|webm)/.test(r.name)).length`);

// ---- Structure and honesty ----
await b.reducedMotion(true);
await b.viewport(1440, 900);
await b.goto(`${base}/work`);
await sleep(1000);
check("one h1, and heading levels never skip", await b.ev(`(() => { const l = [...document.querySelectorAll("main h1, main h2, main h3")].map((h) => +h.tagName[1]); return l.filter((x) => x === 1).length === 1 && l.every((x, i) => !i || x <= l[i - 1] + 1); })()`));
check("five portfolio categories, SaaS products and Native apps included", JSON.stringify(await b.ev(`[...document.querySelectorAll('${WORK} .filter-choice')].map((x) => x.firstElementChild.textContent)`)) === JSON.stringify(["All", "Websites", "Web applications", "SaaS products", "Native apps", "Commercial motion graphics"]));
const nine = await b.ev(`[...document.querySelectorAll('${FILM} .filter-choice')].map((x) => x.firstElementChild.textContent)`);
check("nine motion categories, exactly as briefed", JSON.stringify(nine) === JSON.stringify(["All", ...NINE]));
check("no project is listed twice", await b.ev(`(() => { const h = [...document.querySelectorAll('${WORK} article a')].map((a) => a.getAttribute("href")); return new Set(h).size === h.length; })()`));
const demos = await b.ev(`[...document.querySelectorAll('${WORK} article')].filter((a) => /storefront|Booking|dashboard|Rodo|Hushless|Clothing store|Outfit/.test(a.textContent)).map((a) => a.textContent.includes("(demonstration)"))`);
check("every demonstration says so", demos.length === 7 && demos.every(Boolean));
check("no prices or bookings", await b.ev(`!/[$£€₦]\\s?\\d|deposit|book now/i.test(document.querySelector("main").textContent)`));
check("no video file is downloaded on arrival", (await videoRequests()) === 0);
const homeNames = await (await fetch(base)).text();
// Part 09: the home ledger now lists the services brief's deliverables. The nine
// film types stay the Work page's own film filter (this page), and the motion
// service shows the films.
const workText = await b.ev(`document.body.textContent`);
const motionService = await (await fetch(`${base}/services/commercial-motion-graphics`)).text();
check("the nine film types stay on the Work page; the motion service shows the films", NINE.every((n) => workText.includes(n)) && /href="\/work\/(hushless|rodo|frenzsave-promo)"/.test(motionService));
check("homepage Promote group leads to the films", homeNames.includes('href="/work#motion-graphics"'));

// ---- Every category filter ----
const expected = { All: 8, Websites: 2, "Web applications": 3, "SaaS products": 1, "Native apps": 0, "Commercial motion graphics": 3 };
await b.ev(`window.__same = true; 0`);
for (const [label, at] of Object.entries(expected)) {
  await b.ev(`${button(WORK, label)}.click()`);
  await sleep(150);
  const m = await b.ev(`({ n: ${visible(WORK)}, count: +${button(WORK, label)}.querySelector(".filter-count").textContent, pressed: ${button(WORK, label)}.getAttribute("aria-pressed"), status: document.querySelector('${WORK} [role=status]').textContent, empty: !!document.querySelector('[data-empty-state="category"]') })`);
  check(`filter: ${label}`, m.n === m.count && m.n >= at && m.pressed === "true" && m.status.startsWith(`${m.n} `) && m.empty === (m.n === 0), `${m.n} shown`);
}
for (const label of NINE) {
  await b.ev(`${button(FILM, label)}.click()`);
  await sleep(100);
  const m = await b.ev(`({ n: ${visible(FILM)}, count: +${button(FILM, label)}.querySelector(".filter-count").textContent, empty: !!document.querySelector('[data-empty-state="film"]') })`);
  check(`film filter: ${label}`, m.n === m.count && m.empty === (m.n === 0), m.n ? `${m.n} shown` : "empty state");
}
await b.ev(`document.querySelector('[data-empty-state="film"] button').click()`);
await sleep(150);
check("empty state: Show everything brings the films back", (await b.ev(visible(FILM))) >= 1);
check("filtering never reloads the page", await b.ev(`window.__same === true`));
await b.ev(`${button(WORK, "Websites")}.click()`);
check("the choice is in the address", await b.ev(`location.search === "?category=websites"`));
await b.goto(`${base}/work?category=web-applications`);
await sleep(800);
check("a filtered link opens filtered", (await b.ev(visible(WORK))) === 3);
await b.goto(`${base}/work?category=nonsense`);
await sleep(800);
check("an unknown category shows everything", (await b.ev(visible(WORK))) >= 4);
check("without JavaScript every project is in the page", (await (await fetch(`${base}/work`)).text()).match(/<article/g).length >= 5);

// ---- Film ----
await b.goto(`${base}/work#motion-graphics`);
await sleep(1200);
check("the film section opens in view from its link", await b.ev(`Math.abs(document.querySelector("#motion-graphics").getBoundingClientRect().top) < 200`));
check("poster loads", await b.ev(`(async () => { const i = document.querySelector('${FILM} [data-player] img'); i.scrollIntoView({ block: "center" }); for (let n = 0; n < 60 && !(i.complete && i.naturalWidth); n++) await new Promise((r) => setTimeout(r, 100)); return i.naturalWidth > 0 && i.alt.length > 0; })()`));
check("no film has downloaded before play", (await videoRequests()) === 0);
await b.click(`${FILM} [data-player] button`);
const playing = await b.waitFor(`(() => { const v = document.querySelector('${FILM} video'); return v && v.currentTime > 0.3 && v.videoWidth > 0; })()`, 20000);
check("play starts the film", playing, playing ? await b.ev(`(() => { const v = document.querySelector('${FILM} video'); return v.videoWidth + "x" + v.videoHeight + ", " + v.duration.toFixed(1) + " s"; })()`) : "");
check("the film has controls, a name and focus", await b.ev(`(() => { const v = document.querySelector('${FILM} video'); return v.controls && v.getAttribute("aria-label").includes("no speech") && document.activeElement === v; })()`));
check("layout does not move when it plays", await b.ev(`(() => { const r = document.querySelector('${FILM} [data-player]').getBoundingClientRect(); return Math.abs(r.width / r.height - 16 / 9) < 0.02; })()`));
await b.viewport(390, 844);
await b.goto(`${base}/work`);
await sleep(800);
await b.ev(`document.querySelector('${FILM} [data-player] button').click()`);
await b.waitFor(`document.querySelector('${FILM} video')?.videoWidth > 0`, 20000);
check("a phone gets the full 1080p film, in the best format it plays", await b.ev(`(() => { const v = document.querySelector('${FILM} video'); return /film\\.(av1|hevc)\\.mp4$|film-1080\\.mp4$/.test(v.currentSrc) && !v.currentSrc.includes("720"); })()`));

// ---- Broken media ----
await b.viewport(1440, 900);
await b.send("Network.setBlockedURLs", { urls: ["*.mp4"] });
await b.goto(`${base}/work`);
await sleep(800);
await b.ev(`document.querySelector('${FILM} [data-player] button').click()`);
check("missing film: says so and offers another try", await b.waitFor(`document.querySelector('${FILM} [role=alert]')?.textContent.includes("couldn’t be loaded")`, 10000));
await b.send("Network.setBlockedURLs", { urls: [] });
await b.ev(`document.querySelector('${FILM} [role=alert] button').click()`);
check("missing film: trying again works once it is back", await b.waitFor(`document.querySelector('${FILM} video')?.videoWidth > 0`, 20000));
await b.send("Network.setBlockedURLs", { urls: ["*/_next/image*"] });
await b.goto(`${base}/work`);
await sleep(1200);
check("missing pictures: the page keeps its shape and text", await b.ev(`[...document.querySelectorAll('${WORK} article')].every((a) => a.querySelector(".project-frame").offsetHeight > 150 && a.querySelector("h3").offsetHeight > 0)`));
await b.send("Network.setBlockedURLs", { urls: [] });

// ---- Films play as they are scrolled to ----
await b.reducedMotion(false);
await b.goto(`${base}/work`);
await sleep(800);
check("scrolling: nothing plays before the films are reached", await b.ev(`!document.querySelector('${FILM} video')`));
await b.ev(`document.querySelector('${FILM} [data-player]').scrollIntoView({ block: "center", behavior: "instant" })`);
check("scrolling to a film plays it, muted, without taking focus", await b.waitFor(`(() => { const v = document.querySelector('${FILM} video'); return v && !v.paused && v.muted && v.currentTime > 0.2 && document.activeElement !== v; })()`, 15000));
await b.ev(`scrollTo({ top: 0, behavior: "instant" })`);
check("scrolling away pauses it", await b.waitFor(`document.querySelector('${FILM} video').paused`, 3000));
await b.ev(`document.querySelector('${FILM} [data-player]').scrollIntoView({ block: "center", behavior: "instant" })`);
check("scrolling back plays it again", await b.waitFor(`!document.querySelector('${FILM} video').paused`, 3000));
await b.ev(`document.querySelectorAll('${FILM} [data-player]')[1].scrollIntoView({ block: "center", behavior: "instant" })`);
check("scrolling to the next film: it plays and the first one pauses", await b.waitFor(`(() => { const [x, y] = document.querySelectorAll('${FILM} video'); return x.paused && y && !y.paused && y.currentTime > 0.2; })()`, 15000));
await b.ev(`document.querySelector('${FILM} [data-player]').scrollIntoView({ block: "center", behavior: "instant" })`);
check("scrolling back up swaps them again", await b.waitFor(`(() => { const [x, y] = document.querySelectorAll('${FILM} video'); return !x.paused && y.paused; })()`, 5000));
await b.ev(`document.querySelector('${FILM} video').pause()`);
await sleep(300);
await b.ev(`scrollTo({ top: 0, behavior: "instant" })`);
await sleep(300);
await b.ev(`document.querySelector('${FILM} [data-player]').scrollIntoView({ block: "center", behavior: "instant" })`);
await sleep(600);
check("a film paused by hand stays paused", await b.ev(`document.querySelector('${FILM} video').paused`));

// ---- Hover preview ----
await b.reducedMotion(false);
await b.goto(`${base}/work`);
await sleep(800);
const point = await b.ev(`(() => { const a = document.querySelector('${WORK} article'); a.scrollIntoView({ block: "center", behavior: "instant" }); const r = a.querySelector(".project-frame").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
check("resting a mouse on the film plays a silent preview", await b.waitFor(`(() => { const v = document.querySelector('${WORK} article video'); return v.muted && v.hasAttribute("data-on") && !v.paused; })()`, 10000));
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
await b.ev("scrollTo(0, document.body.scrollHeight)");
await sleep(400);
check("moving away and scrolling past stops it", await b.ev(`document.querySelector('${WORK} article video').paused`));
// Phones have no mouse: a film card plays when it reaches the middle of the screen.
await b.goto(`${base}/work`);
await sleep(800);
await b.ev(`document.querySelector('${WORK} article[data-film]').scrollIntoView({ block: "center", behavior: "instant" })`);
check("with no mouse, a film card plays by itself in the middle of the screen", await b.waitFor(`(() => { const v = document.querySelector('${WORK} article[data-film] video'); return v.muted && !v.paused && v.hasAttribute("data-on"); })()`, 10000));
// The pictures beside a film open large.
await b.ev(`document.querySelector("#motion-graphics .still-thumb").scrollIntoView({ block: "center", behavior: "instant" })`);
await b.ev(`document.querySelector("#motion-graphics .still-thumb").click()`);
await sleep(500);
const viewer = await b.ev(`(() => { const d = document.querySelector("#motion-graphics dialog.stills-viewer"); const img = d?.querySelector("img"); return { open: !!d?.open, alt: img?.alt ?? "", loaded: !!img?.currentSrc, focus: document.activeElement?.textContent?.trim() }; })()`);
check("a picture beside a film opens large in a viewer", viewer.open && viewer.loaded && viewer.alt.length > 0, JSON.stringify(viewer));
check("the viewer has no close button: the picture fills the screen", await b.ev(`(() => { const d = document.querySelector("#motion-graphics dialog.stills-viewer"); const r = d.querySelector("img").getBoundingClientRect(); return ![...d.querySelectorAll("button")].some((x) => /close/i.test(x.textContent) && getComputedStyle(x).opacity !== "0") &&Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight; })()`));
const moved = await b.ev(`(async () => { const d = document.querySelector("#motion-graphics dialog.stills-viewer"); const before = d.querySelector("img").alt; d.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); await new Promise((r) => setTimeout(r, 300)); return before !== d.querySelector("img").alt; })()`);
check("the right arrow key moves to the next picture", moved);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
await sleep(300);
check("Escape closes the viewer", await b.ev(`!document.querySelector("#motion-graphics dialog.stills-viewer").open`));
await b.ev(`document.querySelector("#motion-graphics .still-thumb").click()`);
await sleep(300);
await b.ev(`document.querySelector("#motion-graphics dialog.stills-viewer img").click()`);
await sleep(300);
check("tapping the picture closes the viewer", await b.ev(`!document.querySelector("#motion-graphics dialog.stills-viewer").open`));
await b.reducedMotion(true);
await b.goto(`${base}/work`);
await sleep(800);
await b.ev(`document.querySelector('${WORK} article').scrollIntoView({ block: "center", behavior: "instant" })`);
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
await sleep(800);
check("reduced motion: no preview, no running animation", (await videoRequests()) === 0 && (await b.ev(`document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().duration > 50).length`)) === 0);

// ---- Cards and project pages ----
const hrefs = await b.ev(`[...new Set([...document.querySelectorAll('${WORK} article a')].map((a) => a.getAttribute("href")))]`);
for (const href of hrefs) {
  await b.goto(`${base}/work`);
  await sleep(500);
  await b.ev(`document.querySelector('${WORK} article a[href="${href}"]').click()`);
  const ok = await b.waitFor(`location.pathname === "${href}" && !!document.querySelector("main h1") && ![...document.querySelectorAll('${WORK}')].some((x) => x.offsetParent)`, 8000);
  const m = ok && (await b.ev(`({ title: document.title, related: [...document.querySelectorAll("section[aria-labelledby=related-title] article")].filter((x) => x.offsetParent).length, cta: !!document.querySelector('section[aria-labelledby=project-next] a[href="/start-a-project"]'), demo: document.querySelector("main").textContent.includes("not work for a client"), top: scrollY })`));
  check(`card opens ${href}`, ok && m.related >= 1 && m.cta && m.top < 5, m.title);
}
// Part 08: a demonstration with a full, original case study may be indexed; thin pages stay out.
for (const [slug, isDemo, indexed] of [["online-storefront", true, false], ["rodo", true, true], ["hushless", true, true], ["clothing-store", true, false], ["frenzsave-promo", false, true]]) {
  const html = await (await fetch(`${base}/work/${slug}`)).text();
  const labelled = isDemo ? /data-classification="demonstration"/.test(html) : !/data-classification="demonstration"/.test(html);
  check(`${slug}: ${isDemo ? "labelled a demonstration" : "not a demonstration"}, ${indexed ? "may appear in search" : "kept out of search"}`, html.includes("noindex") === !indexed && labelled);
}
await fetch(`${base}/work/no-such-project`);
const missing = await fetch(`${base}/work/no-such-project`);
check("an unknown project is a 404", missing.status === 404, `${missing.status}`);
await b.goto(`${base}/work/frenzsave-promo`);
await sleep(800);
check("film page: no film downloaded on arrival", (await videoRequests()) === 0);
await b.ev(`[...document.querySelectorAll("[data-player] button")].at(-1).click()`);
check("film page: the vertical cut plays upright", await b.waitFor(`(() => { const v = [...document.querySelectorAll("main [data-player] video")].at(-1); return v?.videoHeight > v?.videoWidth; })()`, 20000));

// ---- Keyboard ----
await b.viewport(1440, 900);
await b.goto(`${base}/work`);
await sleep(800);
await b.ev(`${button(WORK, "All")}.focus()`);
await b.key("Tab");
await b.key("Enter");
await sleep(200);
check("keyboard: Tab and Enter change the filter", await b.ev(`location.search === "?category=websites" && document.activeElement.getAttribute("aria-pressed") === "true"`));
check("keyboard: focus is visible", await b.ev(`(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2; })()`));
await b.ev(`document.querySelector('${FILM} [data-player] button').focus()`);
await b.key("Enter");
check("keyboard: Enter plays the film", await b.waitFor(`!!document.querySelector('${FILM} video')`, 5000));

await b.ev(`window.__film = document.querySelector('${FILM} video'); document.querySelector('${WORK} article a[href="/work/online-storefront"]').click()`);
await b.waitFor(`location.pathname === "/work/online-storefront"`);
await sleep(1500);
check("leaving the page stops the film", await b.ev(`window.__film.paused`));
check("no ids are repeated after moving between pages", await b.ev(`(() => { const x = [...document.querySelectorAll("main svg [id]")].map((e) => e.id); return new Set(x).size === x.length; })()`));

// ---- Phone: categories are a native menu ----
await b.viewport(390, 844);
await b.goto(`${base}/work`);
await sleep(800);
check("phone: the nine categories are a menu", await b.ev(`(() => { const s = document.querySelector('${FILM} select'); return s.offsetHeight >= 44 && s.options.length === 10 && !document.querySelector('${FILM} .filter-index').offsetParent; })()`));
await b.ev(`(() => { const s = document.querySelector('${FILM} select'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, "explainers"); s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
await sleep(200);
check("phone: choosing from it filters", await b.ev(`!!document.querySelector('[data-empty-state="film"]')`));

// ---- Accessibility ----
const axe = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
for (const [path, width] of [["/work", 1440], ["/work", 390], ["/work?category=native-apps&film=explainers", 1440], ["/work/frenzsave-promo", 1440], ["/work/frenzsave-promo", 390], ["/work/online-storefront", 390], ["/work/rodo", 1440], ["/work/hushless", 390], ["/work/clothing-store", 390]]) {
  await b.viewport(width, width < 768 ? 844 : 900);
  await b.goto(base + path);
  await sleep(1200);
  await b.ev(axe + ";0");
  const bad = await b.ev(`axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }).then((r) => r.violations.map((v) => v.id + " x" + v.nodes.length + " " + v.nodes[0].target + " " + (v.nodes[0].any[0]?.message ?? "")))`);
  check(`axe finds no problems on ${path} at ${width}`, bad.length === 0, bad.join(" | "));
}

// ---- Responsive ----
for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920]) {
  for (const path of ["/work", "/work/frenzsave-promo", "/work/rodo", "/work/hushless"]) {
    await b.viewport(width, width < 768 ? 844 : 900);
    await b.goto(base + path);
    await sleep(500);
    const m = await b.ev(`(() => {
      const vw = document.documentElement.clientWidth;
      const name = (e) => e.tagName + ":" + e.textContent.trim().slice(0, 24);
      const shown = (e) => e.offsetParent && !e.matches(".sr-only, .sr-only *");
      const text = [...document.querySelectorAll("main h1, main h2, main h3, main p, main dt, main dd, main a, main button")].filter(shown);
      return {
        over: document.documentElement.scrollWidth - vw,
        outside: text.filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > vw + 1 || r.left < -1); }).map(name),
        clipped: text.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map(name),
        small: text.filter((e) => e.matches("a, button") && getComputedStyle(e).position !== "static" ? false : e.matches("button, a.inline-flex")).filter((e) => e.getBoundingClientRect().height < 40).map(name),
      };
    })()`);
    check(`${width}px ${path}: fits, nothing cut off, controls big enough`, m.over <= 0 && !m.outside.length && !m.clipped.length && !m.small.length, [m.over > 0 ? `overflow ${m.over}` : "", ...m.outside, ...m.clipped, ...m.small].filter(Boolean).join(" | "));
  }
}

const errors = b.consoleErrors.filter((e) => !/ERR_BLOCKED_BY_CLIENT|404|no-such-project/.test(JSON.stringify(e)));
check("no console errors", errors.length === 0, errors.slice(0, 3).map((e) => JSON.stringify(e).slice(0, 160)).join(" | "));

await b.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);

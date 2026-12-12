// Part 08 end-to-end check: project case studies, films, galleries, live
// previews, navigation and search data, in real Chrome against a running
// production server.
//
//   npm run build && npm start              (in another terminal)
//   npm run test:case-studies -- http://localhost:3000
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const check = (name, pass, detail = "") => {
  results.push(!!pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
};

const FILMS = ["hushless", "rodo", "frenzsave-promo"];
const all = await (await fetch(`${base}/work`)).text();
const slugs = [...new Set([...all.matchAll(/href="\/work\/([a-z0-9-]+)"/g)].map((m) => m[1]))];
check("the work page lists the projects", slugs.length >= 4, slugs.join(", "));

// ---- Every project page: served, one title, unique metadata ----
const titles = new Set();
const descriptions = new Set();
for (const slug of slugs) {
  const response = await fetch(`${base}/work/${slug}`);
  const html = await response.text();
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? "";
  const ld = html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/g)?.map((s) => JSON.parse(s.replace(/<[^>]+>/g, ""))) ?? [];
  const work = ld.find((d) => d["@type"] === "CreativeWork");
  titles.add(title);
  descriptions.add(description);
  check(
    `/work/${slug}: 200, one h1, canonical, Open Graph picture, structured data`,
    response.status === 200 && (html.match(/<h1[\s>]/g) ?? []).length === 1 && canonical.endsWith(`/work/${slug}`) && /property="og:image"/.test(html) && !!work && work.name && work.url.endsWith(`/work/${slug}`),
    title,
  );
  if (work?.video) check(`/work/${slug}: film data has its real length and size`, /^PT\d+S$/.test(work.video.duration) && work.video.width > 0 && work.video.height > 0, `${work.video.duration} ${work.video.width}x${work.video.height}`);
  check(`/work/${slug}: no made-up clients, budgets or reviews`, !/testimonial|budget|\bclient:|"review"|aggregateRating/i.test(html.replace(/not work for a client/g, "")));
}
check("every project has its own title", titles.size === slugs.length);
check("every project has its own description", descriptions.size === slugs.length);

// ---- Unknown and unsafe addresses ----
await fetch(`${base}/work/no-such-project`);
const missing = await fetch(`${base}/work/no-such-project`);
check("an unknown project is a 404", missing.status === 404);
for (const odd of ["%3Cscript%3E", "..%2F..%2Fetc%2Fpasswd", "javascript:alert(1)"]) {
  const r = await fetch(`${base}/work/${odd}`);
  const body = await r.text();
  check(`a strange address (${odd}) is refused safely`, r.status === 404 || (r.status === 200 && /noindex/.test(body) && !/<script>alert/.test(body)), String(r.status));
}

const b = await launchBrowser();
await b.reducedMotion(true);
await b.viewport(1440, 900);

// ---- A film case study: Hushless ----
await b.goto(`${base}/work/hushless`);
await sleep(800);
const film = await b.ev(`(() => {
  const heads = [...document.querySelectorAll("main h2")].map((h) => h.textContent.trim());
  return {
    heads,
    label: document.querySelector("[data-classification]")?.textContent ?? "",
    script: document.querySelectorAll("[data-script] p").length,
    delivery: Object.fromEntries([...document.querySelectorAll("[data-delivery] > div")].map((d) => [d.firstElementChild.textContent, d.lastElementChild.textContent])),
    playing: [...document.querySelectorAll("video")].filter((v) => !v.paused).length,
    poster: !!document.querySelector("main img[fetchpriority=high]"),
  };
})()`);
for (const head of ["Overview", "The concept", "The script", "Sound design", "Delivery"]) check(`Hushless has "${head}"`, film.heads.includes(head), film.heads.join(" / "));
check("Hushless keeps its demonstration label", /demonstration/i.test(film.label), film.label);
check("the script is shown line by line", film.script >= 3, String(film.script));
check("delivery details come from the real files", film.delivery.Resolution === "1920 × 1080" && film.delivery["Frame rate"] === "30 fps" && /AV1, HEVC, H\.264/.test(film.delivery.Files ?? ""), JSON.stringify(film.delivery));
check("nothing plays by itself; the poster loads first", film.playing === 0 && film.poster);

// Play, then scroll away: the film stops.
await b.click("[data-player] button");
await b.waitFor(`[...document.querySelectorAll("video")].some((v) => !v.paused && v.currentTime > 0)`, 8000);
const started = await b.ev(`[...document.querySelectorAll("video")].some((v) => !v.paused)`);
await b.ev(`window.scrollTo(0, document.body.scrollHeight)`);
await sleep(800);
const stopped = await b.ev(`[...document.querySelectorAll("video")].every((v) => v.paused)`);
check("a playing film stops when scrolled out of view", started && stopped, `started ${started}, stopped ${stopped}`);
check("only one film plays at a time", await b.ev(`[...document.querySelectorAll("video")].filter((v) => !v.paused).length <= 1`));

// Gallery opens in the viewer.
const gallery = await b.ev(`document.querySelectorAll("[data-gallery] .still-thumb").length`);
if (gallery) {
  await b.ev(`document.querySelector("[data-gallery] .still-thumb").scrollIntoView(); document.querySelector("[data-gallery] .still-thumb").click()`);
  await sleep(500);
  const open = await b.ev(`(() => { const d = [...document.querySelectorAll("dialog.stills-viewer")].find((x) => x.open); return { open: !!d, caption: d?.querySelector("figcaption, [data-caption]")?.textContent ?? d?.querySelector("img")?.alt ?? "" }; })()`);
  check("a gallery picture opens large, with its caption", open.open && open.caption.length > 3, open.caption);
  await b.key("Escape");
  await sleep(300);
  check("Escape closes it", await b.ev(`![...document.querySelectorAll("dialog.stills-viewer")].some((x) => x.open)`));
}

// Previous / next and related.
const nav = await b.ev(`({ prev: document.querySelector("a[rel=prev]")?.getAttribute("href"), next: document.querySelector("a[rel=next]")?.getAttribute("href"), related: [...document.querySelectorAll("[data-related] a[href^='/work/']")].map((a) => a.getAttribute("href")), back: !!document.querySelector("main a[href='/work']"), cta: document.querySelector("section[aria-labelledby=project-next] a")?.getAttribute("href") })`);
check("previous and next lead to other projects", nav.prev && nav.next && nav.prev !== "/work/hushless" && nav.next !== "/work/hushless", `${nav.prev} | ${nav.next}`);
check("related projects never include this one", nav.related.length >= 1 && !nav.related.includes("/work/hushless"), nav.related.join(", "));
check("related films are films", nav.related.every((h) => FILMS.some((s) => h.endsWith(s))), nav.related.join(", "));
check("a way back to all work", nav.back);
check("the next step for a film is the commercial video service", nav.cta === "/products/commercial-video", nav.cta);

// ---- FrenzSave: the live site ----
await b.goto(`${base}/work/frenzsave-promo`);
await sleep(800);
const live = await b.ev(`(() => {
  const a = document.querySelector("[data-live-preview] a[data-external]");
  return { href: a?.href, target: a?.target, rel: a?.rel, text: a?.textContent ?? "", screens: document.querySelectorAll("[data-screens] img").length, iframes: document.querySelectorAll("iframe").length, embeddable: document.querySelector("[data-live-preview]")?.dataset.embeddable ?? "" };
})()`);
check("the live site link names where it goes and opens a new tab", live.href === "https://www.frenzsave.com/" && live.target === "_blank" && /noopener/.test(live.rel) && /noreferrer/.test(live.rel) && /frenzsave\.com/.test(live.text) && /new tab/.test(live.text), JSON.stringify(live));
check("desktop and phone screens of the real site", live.screens === 2, String(live.screens));
check("nothing from the other site loads until asked", live.iframes === 0);
check(
  "here, the site is shown as screens (it is not allowed to be framed by this address)",
  !(await b.ev(`!!document.querySelector("[data-preview-live]")`)),
  live.embeddable ? "server reports the site allows framing by a portfolio address" : "site does not allow framing yet",
);

// ---- Thin demonstration: honest and out of search ----
await b.goto(`${base}/work/online-storefront`);
await sleep(500);
const thin = await b.ev(`({ text: document.querySelector("main").textContent, heads: [...document.querySelectorAll("main h2")].map((h) => h.textContent.trim()) })`);
check("a layout demonstration says plainly it is not client work", /not work for a client/.test(thin.text));
check("…and shows no empty sections", !thin.heads.some((h) => /The concept|The script|Delivery|Sound design/.test(h)), thin.heads.join(" / "));

// ---- Phone ----
await b.viewport(390, 844, { mobile: true });
for (const slug of ["hushless", "rodo", "frenzsave-promo", "online-storefront"]) {
  await b.goto(`${base}/work/${slug}`);
  await sleep(600);
  const m = await b.ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll("main a.inline-flex, main button")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 40).map((e) => e.textContent.trim().slice(0, 24)) })`);
  check(`390px /work/${slug}: fits and every control is big enough`, m.over <= 0 && !m.small.length, [m.over > 0 ? `overflow ${m.over}` : "", ...m.small].filter(Boolean).join(" | "));
}

const errors = b.consoleErrors.filter((e) => !/ERR_BLOCKED_BY_CLIENT|404|no-such-project/.test(JSON.stringify(e)));
check("no console errors", errors.length === 0, errors.slice(0, 3).map((e) => JSON.stringify(e).slice(0, 160)).join(" | "));
await b.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);

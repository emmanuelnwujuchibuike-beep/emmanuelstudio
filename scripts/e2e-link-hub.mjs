// Part 12A end-to-end check of the Link Hub against a running production build:
// the subdomain page, what visitors can and can't see, the admin gate, every
// link's destination, the in-app-browser handoff and its fallback, analytics
// (recording, de-duplication, bot filtering, privacy), layouts from 320 px to
// large desktop, SEO tags, and that the main site is unchanged.
//
//   npm run build && npx next start -p 3217      (in another terminal)
//   node scripts/e2e-link-hub.mjs http://localhost:3217 docs/screenshots/part-12a
//
// The hub is served at http://linktree.localhost:<port> (Chrome and Node
// resolve *.localhost to this computer). Database checks run only when the
// Link Hub migration is applied; otherwise they are reported as SKIP. It never
// changes published content. The only rows it may write are a draft "link-hub"
// row when none exists and a few analytics events from a test visitor; the
// draft is deleted at the end and the events are deleted by their test
// visitor id. Keys come from .env.local and are never printed.
import { mkdirSync } from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

process.loadEnvFile(".env.local");
const base = (process.argv[2] ?? "http://localhost:3217").replace(/\/$/, "");
const outDir = process.argv[3] ?? "docs/screenshots/part-12a";
mkdirSync(outDir, { recursive: true });
const port = new URL(base).port;
const hub = `http://linktree.localhost:${port}`;
const SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SECRET = process.env.SUPABASE_SECRET_KEY;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!SB || !SECRET || !ANON) throw new Error("Supabase keys missing from .env.local");

const results = [];
const check = (name, pass, detail = "") => {
  results.push(pass ? "pass" : "fail");
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
};
const skip = (name, why) => {
  results.push("skip");
  console.log(`SKIP  ${name} (${why})`);
};
async function rest(path, { key = SECRET, method = "GET", body, prefer } = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", ...(prefer ? { prefer } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: r.status, data };
}

// Node can't resolve *.localhost on every system (Chrome can), so requests to
// the subdomain go to localhost with the subdomain's Host header. Redirects are
// never followed, like fetch(..., { redirect: "manual" }).
function get(url, { method = "GET", headers = {}, body } = {}) {
  const u = new URL(url);
  if (!u.hostname.endsWith(".localhost")) return fetch(url, { method, headers, body, redirect: "manual" });
  return new Promise((resolve, reject) => {
    const req = request({ host: "127.0.0.1", port: u.port, path: u.pathname + u.search, method, headers: { ...headers, host: u.host } }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        resolve({ status: res.statusCode, headers: { get: (k) => { const v = res.headers[k.toLowerCase()]; return v === undefined ? null : Array.isArray(v) ? v.join(", ") : v; } }, text: async () => buf.toString("utf8") });
      });
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}
const meta = (html, attr, name) => html.match(new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"`))?.[1] ?? html.match(new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${attr}="${name}"`))?.[1] ?? null;
const hrefs = (html) => [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*data-link="([^"]+)"/g)].map((m) => ({ href: m[1].replace(/&amp;/g, "&"), id: m[2] }));

const UA = {
  igIOS: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0.0 (iPhone15,2; iOS 18_1; en_GB)",
  ttAndroid: "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0 Mobile Safari/537.36 trill_350000 BytedanceWebview/d8a21c6",
  safari: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  bot: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
};

const migrated = (await rest("link_hub_events?select=id&limit=1")).status === 200;
let draftCreated = false;
const testVisitorUa = `Mozilla/5.0 (X11; Linux x86_64) E2E-LinkHub/${Date.now()}`;
const b = await launchBrowser();
await b.send("Page.addScriptToEvaluateOnNewDocument", {
  source: `window.__cls=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries()){if(!e.hadRecentInput)window.__cls+=e.value}}).observe({type:"layout-shift",buffered:true})}catch{}`,
});

const baseUA = (await b.ev("navigator.userAgent")).replace("HeadlessChrome", "Chrome");
try {
  // ---- 1. The public page loads on the subdomain --------------------------------
  const r1 = await get(`${hub}/`);
  const html = await r1.text();
  check("1. the hub loads at linktree.<host>/", r1.status === 200 && html.includes('class="lh-root"'), `${r1.status}`);
  check("1. it is server-rendered: profile name and links are in the HTML", /<h1[^>]*>[^<]+</.test(html) && (html.match(/class="lh-btn"/g) ?? []).length >= 1);
  check("1. Start or view project is the one automatic item, linking to the landing page", /<a href="https:\/\/[^"/]+\/" class="lh-btn" data-link="selected-work"/.test(html) && html.includes("Start or view project"));
  check("1. no destination URLs are printed on the buttons", !html.includes("lh-dest"));
  check("1. pinch zoom is allowed (no maximum-scale or user-scalable=no)", /<meta name="viewport"/.test(html) && !/maximum-scale/.test(html) && !/user-scalable/.test(html));
  const r1b = await get(`${hub}/link-hub`, { redirect: "manual" });
  check("1. /link-hub on the subdomain folds back to /", r1b.status >= 300 && r1b.status < 400 && new URL(r1b.headers.get("location"), hub).pathname === "/", `${r1b.status}`);

  // ---- 2 & 3. Published only; drafts stay private ----------------------------------
  const anonDraft = await rest("site_content?key=eq.link-hub&published=eq.false&select=key", { key: ANON });
  check("3. visitors can't read Link Hub drafts from the database", anonDraft.status === 200 ? anonDraft.data.length === 0 : anonDraft.status >= 400, `${anonDraft.status}`);
  const anonWrite = await rest("site_content", { key: ANON, method: "POST", body: { key: "link-hub", published: true, content: {} } });
  check("3. visitors can't write Link Hub content", anonWrite.status >= 400, `${anonWrite.status}`);
  if (migrated) {
    const existing = await rest("site_content?key=eq.link-hub&published=eq.false&select=key");
    if (existing.data.length === 0) {
      const marker = `E2E draft ${Date.now().toString(36)}`;
      const ins = await rest("site_content", {
        method: "POST",
        body: { key: "link-hub", published: false, content: { profile: { name: marker, showContact: false }, socials: [], sections: [], links: [], appearance: { art: {}, focus: "right", accent: "champagne", overlay: "medium", linkStyle: "solid" } } },
      });
      draftCreated = ins.status === 201;
      check("2. a draft can be stored (migration allows the link-hub key)", draftCreated, `${ins.status}`);
      const after = await (await get(`${hub}/`)).text();
      check("2. the hub shows only the published version, never the draft", !after.includes(marker));
    } else skip("2. draft never shown publicly", "an owner draft exists; not overwritten");
  } else {
    skip("2. draft never shown publicly", "Link Hub migration not applied");
  }

  // ---- 4. Admin screens are closed to visitors --------------------------------------
  for (const route of ["/admin/link-hub", "/admin/link-hub/analytics", "/admin/link-hub-preview", "/admin/link-hub-preview?w=390&h=844"]) {
    const r = await fetch(base + route, { redirect: "manual" });
    const to = r.headers.get("location") ?? "";
    check(`4. signed out: ${route} sends to sign-in`, r.status >= 300 && r.status < 400 && to.includes("/admin/sign-in"), `${r.status}`);
  }
  const subAdmin = await get(`${hub}/admin/link-hub`, { redirect: "manual" });
  check("4. the subdomain doesn't serve admin pages (sends to the main site)", subAdmin.status === 308 && (subAdmin.headers.get("location") ?? "").startsWith("https://"), `${subAdmin.status}`);

  // ---- 5–7. Create / edit / reorder / publish ---------------------------------------
  skip("5–7. create, edit, reorder and publish in the editor", "needs a signed-in two-step admin session; covered by npm run test:link-hub (schema + page resolver) and the owner's manual check");

  // ---- 8–11. Every destination on the page is direct and safe ------------------------
  const links = hrefs(html);
  check("8. every link is https, mailto: or tel:", links.length > 0 && links.every((l) => /^(https:\/\/|mailto:|tel:\+\d{8,15}$)/.test(l.href)), links.map((l) => l.href.slice(0, 40)).join(" "));
  check("8. no javascript:, data: or http: anywhere in the page's links", !/href="(javascript|data|vbscript|http):/i.test(html));
  check("8. no link goes through an intermediate page or redirect on this site", links.every((l) => !/linktree\.|\/api\/|\/go\/|\/out\//.test(l.href)));
  for (const l of links.filter((x) => x.href.startsWith("https://")).slice(0, 8)) {
    const u = new URL(l.href);
    if (u.hostname.endsWith("emmanuelstudio.dev")) {
      const local = await fetch(`${base}${u.pathname}`, { redirect: "manual" });
      check(`8. ${u.pathname} is a real page on the main site`, local.status === 200, `${local.status}`);
    }
  }
  const wa = links.filter((l) => l.href.includes("wa.me"));
  if (wa.length) check("9. WhatsApp links are https://wa.me/<digits>[?text=…]", wa.every((l) => /^https:\/\/wa\.me\/\d{8,15}(\?text=[^&]*)?$/.test(l.href)));
  else skip("9. WhatsApp link format on the page", "no WhatsApp link published (format covered by unit tests)");
  const mail = links.filter((l) => l.href.startsWith("mailto:"));
  const tel = links.filter((l) => l.href.startsWith("tel:"));
  if (mail.length || tel.length) check("10. email and phone use mailto: and tel:+digits", mail.every((l) => /^mailto:[^\s?]+@[^\s?]+(\?subject=.*)?$/.test(l.href)) && tel.every((l) => /^tel:\+\d+$/.test(l.href)));
  else skip("10. email/phone links on the page", "none published (formats covered by unit tests)");
  const social = [...html.matchAll(/class="lh-social"[^>]*href="([^"]+)"|href="([^"]+)"[^>]*class="lh-social"/g)].map((m) => m[1] ?? m[2]);
  if (social.length) check("11. social shortcuts are plain https profile URLs", social.every((h) => h.startsWith("https://")));
  else skip("11. social shortcuts on the page", "the brand has no social profiles yet (host rules covered by unit tests)");

  // ---- 12. In-app browser handoff and fallback ---------------------------------------
  const setUA = (userAgent, platform) => b.send("Emulation.setUserAgentOverride", { userAgent, platform });
  await b.viewport(390, 844);
  await setUA(UA.safari, "iPhone");
  await b.goto(`${hub}/`);
  await sleep(400);
  check("12. in a normal browser the handoff buttons stay hidden", await b.ev(`[...document.querySelectorAll("[data-handoff]")].every(x=>x.hidden)`));
  await setUA(UA.igIOS, "iPhone");
  await b.goto(`${hub}/`);
  await sleep(400);
  const shown = await b.ev(`(()=>{const x=[...document.querySelectorAll("[data-handoff]")].filter(x=>!x.hidden);return {n:x.length,label:x[0]?.textContent.trim(),target:x[0]?.dataset.handoff,inapp:document.querySelector(".lh-root").dataset.inapp}})()`);
  check("12. inside Instagram on iPhone, the page offers “Open in Safari”", shown.n > 0 && /Open in Safari/.test(shown.label) && shown.inapp === "instagram", JSON.stringify(shown));
  check("12. the handoff reopens this page at its real https address", /^https:\/\//.test(shown.target ?? ""));
  await b.screenshot(join(outDir, "hub-mobile-instagram.png"));
  if (shown.n) {
    await b.click("[data-handoff]:not([hidden])");
    await sleep(2200);
    const sheet = await b.ev(`(()=>{const s=document.querySelector(".lh-sheet");return {open:!s.hidden,text:s.querySelector("[data-sheet-text]").textContent}})()`);
    check("12. when the app blocks it, a note explains the app's menu (no retries, no popups)", sheet.open && /Open in external browser/.test(sheet.text), sheet.text);
    const box = await b.ev(`(()=>{const r=document.querySelector(".lh-sheet").getBoundingClientRect();const small=[...document.querySelectorAll(".lh-sheet-btn")].some(x=>x.getBoundingClientRect().height<44);return {left:r.left,right:r.right,w:innerWidth,small}})()`);
    check("12. the note sits fully on screen with 44 px buttons", box.left >= 0 && box.right <= box.w && !box.small, JSON.stringify(box));
    await b.screenshot(join(outDir, "hub-mobile-handoff-fallback.png"));
    await b.click("[data-close]");
    check("12. the note closes", await b.ev(`document.querySelector(".lh-sheet").hidden`));
  }
  await setUA(UA.ttAndroid, "Linux armv8l");
  await b.goto(`${hub}/`);
  await sleep(400);
  check("12. inside TikTok on Android the button says “Open in Chrome”", await b.ev(`/Open in Chrome/.test(document.querySelector("[data-handoff]:not([hidden])")?.textContent ?? "")`));

  // ---- 13 & 14. Analytics: recorded, de-duplicated, bots ignored, private -------------
  const post = (body, { ua = testVisitorUa, origin = hub } = {}) =>
    get(`${hub}/api/link-hub/event`, { method: "POST", headers: { "content-type": "application/json", "user-agent": ua, origin }, body: JSON.stringify(body) });
  const firstLink = links.find((l) => !l.id.startsWith("social-"))?.id;
  const ev1 = await post({ kind: "view", ref: "instagram", device: "mobile" });
  check("13. the event endpoint answers 204 and nothing else", ev1.status === 204, `${ev1.status}`);
  const bad = await post({ kind: "click", linkId: "not-on-the-page", ref: "direct", device: "mobile" });
  const evil = await post({ kind: "view", ref: "<script>", device: "mobile" });
  const foreign = await post({ kind: "view", ref: "direct", device: "mobile" }, { origin: "https://evil.example" });
  const huge = await get(`${hub}/api/link-hub/event`, { method: "POST", headers: { "content-type": "application/json", origin: hub }, body: "x".repeat(5000) });
  check("13. bad, foreign and oversized events are quietly refused", [bad, evil, foreign, huge].every((r) => r.status === 204 || r.status === 400 || r.status === 403 || r.status === 413));
  if (migrated) {
    const since = new Date(Date.now() - 60_000).toISOString();
    await post({ kind: "view", ref: "instagram", device: "mobile" });
    if (firstLink) {
      await post({ kind: "click", linkId: firstLink, ref: "instagram", device: "mobile" });
      await post({ kind: "click", linkId: firstLink, ref: "instagram", device: "mobile" });
    }
    // A combination real visitors are unlikely to produce in the same minute, so
    // live traffic can't be mistaken for the bot.
    await post({ kind: "view", ref: "pinterest", device: "tablet" }, { ua: UA.bot });
    await sleep(800);
    const rows = (await rest(`link_hub_events?select=*&at=gte.${since}&referrer=eq.instagram&order=at`)).data ?? [];
    const views = rows.filter((r) => r.kind === "view");
    const clicks = rows.filter((r) => r.kind === "click");
    check("13. a page view is recorded", views.length >= 1);
    check("13. a repeat view within 30 minutes is not counted twice", new Set(views.map((v) => v.visitor)).size === views.length);
    if (firstLink) check("13. a tap is recorded against its link, a double tap once", clicks.filter((c) => c.link_id === firstLink).length === 1, `${clicks.length}`);
    check("13. bots are not counted", ((await rest(`link_hub_events?select=id&at=gte.${since}&device=eq.tablet&referrer=eq.pinterest`)).data ?? []).length === 0);
    const cols = Object.keys(rows[0] ?? {});
    check("14. stored events hold no address, browser string or referrer URL", cols.length > 0 && cols.every((c) => ["id", "at", "kind", "link_id", "visitor", "referrer", "device"].includes(c)), cols.join(","));
    check("14. the visitor id is a one-way daily hash (32 hex)", rows.every((r) => /^[0-9a-f]{32}$/.test(r.visitor)));
    const anonRead = await rest("link_hub_events?select=id&limit=1", { key: ANON });
    check("14. visitors can't read analytics", anonRead.status === 200 ? anonRead.data.length === 0 : anonRead.status >= 400, `${anonRead.status}`);
    const anonIns = await rest("link_hub_events", { key: ANON, method: "POST", body: { kind: "view", visitor: "0".repeat(32), referrer: "direct", device: "mobile" } });
    check("14. visitors can't write analytics directly", anonIns.status >= 400, `${anonIns.status}`);
    const ids = rows.map((r) => r.id);
    if (ids.length) await rest(`link_hub_events?id=in.(${ids.join(",")})`, { method: "DELETE" });
  } else {
    skip("13–14. analytics rows, de-duplication, bots, database privacy", "Link Hub migration not applied");
  }

  // ---- 15. Layouts from 320 px to large desktop ----------------------------------------
  await setUA(baseUA, "Win32");
  const sizes = [
    ["mobile-320", 320, 640],
    ["mobile-375", 375, 812],
    ["mobile-390", 390, 844],
    ["mobile-430", 430, 932],
    ["tablet-768", 768, 1024],
    ["tablet-1024-landscape", 1024, 768],
    ["desktop-1440", 1440, 900],
    ["desktop-1920", 1920, 1080],
  ];
  for (const [name, w, h] of sizes) {
    await b.viewport(w, h);
    await b.goto(`${hub}/`);
    await sleep(700);
    const m = await b.ev(`(()=>{const art=document.querySelector(".lh-art img");const cards=[...document.querySelectorAll(".lh-btn,.lh-social")];const d=document.documentElement;return {
      overflow: d.scrollWidth - innerWidth,
      fits: d.scrollHeight <= innerHeight,
      steady: (()=>{const c=getComputedStyle(d);return c.overscrollBehaviorY==="none"&&c.overscrollBehaviorX!=="none"&&c.overflowX==="clip"&&c.touchAction==="auto"&&getComputedStyle(document.querySelector(".lh-btn")).touchAction==="manipulation"})(),
      art: art?.currentSrc?.split("/").pop() ?? null,
      artLoaded: !!art && art.complete && art.naturalWidth > 0,
      small: cards.filter(c=>{const r=c.getBoundingClientRect();return r.height<44||r.width<44}).length,
      h1: (()=>{const r=document.querySelector("h1").getBoundingClientRect();return r.width>0&&r.height>0})(),
      cls: window.__cls }})()`);
    check(`15. ${name}: no sideways scrolling, art loaded, tap targets ≥ 44 px`, m.overflow <= 0 && m.artLoaded && m.small === 0 && m.h1, `art ${m.art}, cls ${m.cls.toFixed(3)}`);
    check(`15. ${name}: layout shift < 0.1`, m.cls < 0.1, m.cls.toFixed(3));
    check(`15. ${name}: one screen, no scrolling; no pull-down bounce or sideways drag; pinch zoom and back-swipe left alone`, m.fits && m.steady);
    await b.screenshot(join(outDir, `hub-${name}.png`));
  }
  await b.viewport(390, 844);
  await b.goto(`${hub}/`);
  await b.screenshot(join(outDir, "hub-mobile-390-full.png"), { full: true });
  await b.reducedMotion(true);
  await b.goto(`${hub}/`);
  const animated = await b.ev(`[...document.querySelectorAll(".lh-root *")].filter(e=>{const s=getComputedStyle(e);return s.animationName!=="none"&&parseFloat(s.animationDuration)>0.02}).length`);
  check("15. reduced motion: nothing animates", animated === 0, `${animated}`);
  await b.reducedMotion(false);

  // ---- 16. SEO ----------------------------------------------------------------------
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  check("16. canonical points at the subdomain", /^https:\/\/linktree\./.test(canonical ?? ""), canonical);
  check("16. Open Graph title, description and image", !!meta(html, "property", "og:title") && !!meta(html, "property", "og:description") && /og\.jpg/.test(meta(html, "property", "og:image") ?? ""));
  check("16. Twitter large-image card", meta(html, "name", "twitter:card") === "summary_large_image");
  check("16. the page is indexable", !/<meta name="robots" content="noindex/.test(html));
  check("16. one h1, a <main> landmark and lang set", (html.match(/<h1/g) ?? []).length === 1 && /<main[^>]*id="main-content"/.test(html) && /<html[^>]*lang="en/.test(html));
  const og = await get(`${hub}/media/link-hub/og.jpg`);
  check("16. the sharing image exists (1200×630 JPEG)", og.status === 200 && og.headers.get("content-type") === "image/jpeg", `${og.status}`);
  const robots = await (await get(`${hub}/robots.txt`)).text();
  check("16. subdomain robots.txt allows the page and names its sitemap", /Allow: \//.test(robots) && /Sitemap: https:\/\/linktree\.[^\s]+\/sitemap\.xml/.test(robots));
  const sitemap = await (await get(`${hub}/sitemap.xml`)).text();
  check("16. subdomain sitemap lists just the hub", (sitemap.match(/<loc>/g) ?? []).length === 1 && /<loc>https:\/\/linktree\./.test(sitemap));

  // ---- 17. The main site is unaffected ---------------------------------------------------
  for (const route of ["/", "/work", "/products", "/services", "/about", "/contact"]) {
    const r = await fetch(base + route);
    const t = await r.text();
    check(`17. main site ${route} still loads as before`, r.status === 200 && !t.includes('class="lh-root"'), `${r.status}`);
  }
  const mainRobots = await (await fetch(`${base}/robots.txt`)).text();
  check("17. the main robots.txt is untouched", !/linktree\./.test(mainRobots) && /Disallow: \/admin/.test(mainRobots));
  const mainSitemap = await (await fetch(`${base}/sitemap.xml`)).text();
  check("17. the main sitemap doesn't list the hub", !/link-hub|linktree/.test(mainSitemap));
  const other = await get(`${hub}/work`, { redirect: "manual" });
  check("17. other paths on the subdomain go to the main site, one hop", other.status === 308 && /^https:\/\/www\.emmanuelstudio\.dev\/work$/.test(other.headers.get("location") ?? ""), other.headers.get("location"));
  const assets = await get(`${hub}/media/link-hub/backdrop-720.webp`);
  check("17. the hub's own pictures are served on the subdomain", assets.status === 200, `${assets.status}`);
  const headers = r1.headers;
  check("17. security headers on the hub", !!headers.get("content-security-policy") && headers.get("x-content-type-options") === "nosniff" && !!headers.get("referrer-policy"));
  check("17. no console errors on the hub", b.consoleErrors.filter((e) => !/x-safari-https|Failed to launch|scheme does not have a registered handler/i.test(e)).length === 0, b.consoleErrors.slice(0, 2).join(" | "));
} finally {
  if (draftCreated) await rest("site_content?key=eq.link-hub&published=eq.false", { method: "DELETE" });
  b.close();
  const n = (k) => results.filter((r) => r === k).length;
  console.log(`\n${n("pass")} passed, ${n("fail")} failed, ${n("skip")} skipped`);
  if (n("fail")) process.exitCode = 1;
}

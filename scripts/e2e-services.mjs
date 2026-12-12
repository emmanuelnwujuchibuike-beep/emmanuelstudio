// Part 09 end-to-end check: the services overview and service pages, their
// links into the existing catalogue, portfolio and pathways, search data,
// accessibility basics and layouts, in real Chrome against a running
// production server.
//
//   npm run build && npm start              (in another terminal)
//   npm run test:services -- http://localhost:3000
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const check = (name, pass, detail = "") => {
  results.push(!!pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
};
const get = async (path) => {
  const r = await fetch(`${base}${path}`);
  return { status: r.status, html: await r.text() };
};
const hrefs = (html) => [...new Set([...html.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]))];
const PRICE = /[$£€₦]\s?\d|\b(NGN|USD|GBP|EUR)\s?\d/;

const SEVEN = [
  "website-development",
  "saas-web-applications",
  "ecommerce-development",
  "mobile-applications",
  "commercial-motion-graphics",
  "improve-existing",
  "technical-consulting",
];

// ---- Overview ----
const overview = await get("/services");
check("/services answers 200 and is indexable", overview.status === 200 && !/noindex/.test(overview.html));
const listed = [...overview.html.matchAll(/data-service="([a-z0-9-]+)"/g)].map((m) => m[1]);
check("all seven services from the brief, in order", JSON.stringify(listed) === JSON.stringify(SEVEN), listed.join(", "));
check("no placeholder left on /services", !/being prepared/.test(overview.html));
check("the three pathways are offered, each to its own page", ["/products", "/hire", "/collaborate"].every((h) => overview.html.includes(`data-pathway="${h === "/products" ? "paid" : h.slice(1)}"`) && overview.html.includes(`href="${h}"`)));
check("improving what exists is offered too", overview.html.includes('href="/improve"'));
check("no prices are hard-coded on the overview", !PRICE.test(overview.html.replace(/<script[\s\S]*?<\/script>/g, "")));
const list = JSON.parse(overview.html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)?.[1] ?? "null");
check("overview structured data lists every service", list?.["@type"] === "ItemList" && list.itemListElement.length === 7);

// ---- Each service page ----
const seen = { titles: new Set(), descriptions: new Set() };
const links = new Set(hrefs(overview.html));
for (const slug of SEVEN) {
  const { status, html } = await get(`/services/${slug}`);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? "";
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat());
  seen.titles.add(title);
  seen.descriptions.add(description);
  hrefs(html).forEach((h) => links.add(h));
  const body = html.replace(/<script[\s\S]*?<\/script>/g, "");
  check(
    `/services/${slug}: 200, one h1, canonical, indexable, Service + breadcrumb data`,
    status === 200 && (body.match(/<h1[\s>]/g) ?? []).length === 1 && canonical.endsWith(`/services/${slug}`) && !/noindex/.test(html) && ld.some((d) => d["@type"] === "Service") && ld.some((d) => d["@type"] === "BreadcrumbList"),
    title,
  );
  check(`/services/${slug}: no ratings, reviews, prices or offers with prices in its data`, !ld.some((d) => d.aggregateRating || d.review) && !/"price"/.test(JSON.stringify(ld)));
  check(`/services/${slug}: no hard-coded price on the page`, !PRICE.test(body.replace(/<a[^>]*data-offering[\s\S]*?<\/a>/g, "")));
  check(`/services/${slug}: a clear next action into a pathway`, /data-primary-pathway="(paid|hire|collaborate|improve)"/.test(html) && /aria-labelledby="service-next"/.test(html));
}
check("every service has its own title", seen.titles.size === 7);
check("every service has its own description", seen.descriptions.size === 7);

// ---- Reuse, not duplication ----
const motion = await get("/services/commercial-motion-graphics");
check("motion graphics links to the existing commercial video offering", motion.html.includes('href="/products/commercial-video"') && motion.html.includes('data-offering="commercial-video"'));
check("motion graphics shows the real films", ["frenzsave-promo", "hushless", "rodo"].every((s) => motion.html.includes(`href="/work/${s}"`)));
check("motion graphics' main button opens its product, not a new one", /href="\/products\/commercial-video"[^>]*data-primary-pathway="paid"|data-primary-pathway="paid"[^>]*href="\/products\/commercial-video"/.test(motion.html) || motion.html.match(/<a[^>]*data-primary-pathway="paid"[^>]*>/)?.[0]?.includes("/products/commercial-video"));
check("demonstration labels survive on service pages", /\(demonstration\)|Demonstration/i.test(motion.html));
const consulting = await get("/services/technical-consulting");
check("a service with no projects or products shows no empty sections", !/data-related-projects|data-products/.test(consulting.html));
const improve = await get("/services/improve-existing");
check("improvement leads to /improve first", /data-primary-pathway="improve"/.test(improve.html));

// ---- Every link resolves ----
const broken = [];
for (const href of links) {
  if (href.startsWith("/_next") || href.startsWith("/admin")) continue;
  const r = await fetch(`${base}${href}`);
  if (r.status >= 400) broken.push(`${href} ${r.status}`);
}
check(`every internal link from the service pages resolves (${links.size} checked)`, broken.length === 0, broken.join(", "));

// ---- Unknown service ----
await fetch(`${base}/services/no-such-service`);
const missing = await fetch(`${base}/services/no-such-service`);
check("an unknown service is a 404", missing.status === 404);

// ---- Browser: structure, interaction, layout ----
const b = await launchBrowser();
await b.reducedMotion(true);
await b.viewport(1440, 900);
await b.goto(`${base}/services`);
await sleep(800);
check("headings never skip a level", await b.ev(`(() => { const l = [...document.querySelectorAll("main h1, main h2, main h3")].map((h) => +h.tagName[1]); return l.filter((x) => x === 1).length === 1 && l.every((x, i) => !i || x <= l[i - 1] + 1); })()`));
check("the header marks Services as the current page", await b.ev(`!!document.querySelector('header a[href="/services"][aria-current="page"]')`));
await b.ev(`document.querySelector('a[href="#hire"]').click()`);
await sleep(500);
check("the pathway shortcuts jump to their section", await b.ev(`(() => { const r = document.getElementById("hire").getBoundingClientRect(); return location.hash === "#hire" && r.top >= 0 && r.top < innerHeight * 0.6; })()`));
check("nothing heavy: no 3D canvas or video on the overview", await b.ev(`!document.querySelector("canvas, video")`));

await b.goto(`${base}/services/website-development`);
await sleep(800);
check("service page headings never skip a level", await b.ev(`(() => { const l = [...document.querySelectorAll("main h1, main h2, main h3")].map((h) => +h.tagName[1]); return l.filter((x) => x === 1).length === 1 && l.every((x, i) => !i || x <= l[i - 1] + 1); })()`));
await b.ev(`document.querySelector("[data-faqs] summary").scrollIntoView()`);
await b.click("[data-faqs] summary");
await sleep(200);
check("questions open and close (native disclosure)", await b.ev(`document.querySelector("[data-faqs] details").open`));
check("every picture has alt text or is marked decorative", await b.ev(`[...document.querySelectorAll("main img")].every((i) => i.hasAttribute("alt"))`));

// Home ledger links into the service pages.
await b.goto(`${base}/`);
await sleep(800);
const home = await b.ev(`[...document.querySelectorAll("#services h3 a")].map((a) => a.getAttribute("href"))`);
check("the home services ledger links each service to its page", JSON.stringify(home.sort()) === JSON.stringify(SEVEN.map((s) => `/services/${s}`).sort()), home.join(", "));

for (const [width, height, mobile] of [[1440, 900, false], [768, 1024, true], [390, 844, true], [320, 640, true]]) {
  await b.viewport(width, height, { mobile });
  for (const path of ["/services", "/services/commercial-motion-graphics", "/services/technical-consulting"]) {
    await b.goto(`${base}${path}`);
    await sleep(500);
    const m = await b.ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll("main a, main button, main summary")].filter((e) => e.offsetParent && getComputedStyle(e).display !== "inline" && e.getBoundingClientRect().height < 40).map((e) => e.textContent.trim().slice(0, 24)) })`);
    check(`${width}px ${path}: fits, every control big enough`, m.over <= 0 && !m.small.length, [m.over > 0 ? `overflow ${m.over}` : "", ...m.small].filter(Boolean).join(" | "));
  }
}

const errors = b.consoleErrors.filter((e) => !/ERR_BLOCKED_BY_CLIENT|404|no-such-service/.test(JSON.stringify(e)));
check("no console errors", errors.length === 0, errors.slice(0, 3).map((e) => JSON.stringify(e).slice(0, 160)).join(" | "));
await b.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);

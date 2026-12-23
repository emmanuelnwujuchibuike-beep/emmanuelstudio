// Part 07 end-to-end check: the product catalogue, in real Chrome against a
// running production server, plus the database's visitor rules (read-only:
// it only reads, and its write attempts are expected to be refused).
//
//   npm run build && npm start              (in another terminal)
//   npm run test:products -- http://localhost:3000
import { readFileSync } from "node:fs";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const check = (name, pass, detail = "") => {
  results.push(!!pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
};
const BUNDLE = "website-videos-promotion";
const b = await launchBrowser();
await b.reducedMotion(true);

// ---- The catalogue ----
await b.viewport(1440, 900);
await b.goto(`${base}/products`);
await sleep(1000);
const rows = () => b.ev(`[...document.querySelectorAll(".catalogue-list > li")].filter((li) => !li.hidden).length`);
const total = await rows();
check("one h1, and heading levels never skip", await b.ev(`(() => { const l = [...document.querySelectorAll("main h1, main h2, main h3")].map((h) => +h.tagName[1]); return l.filter((x) => x === 1).length === 1 && l.every((x, i) => !i || x <= l[i - 1] + 1); })()`));
check("the catalogue lists the published offerings", total >= 10, `${total}`);
check("the featured package leads, on its black stage", await b.ev(`(() => { const s = document.querySelector("#featured-bundle")?.closest("section"); return s?.dataset.surface === "stage" && /Build your website\\.\\s*Create your ads\\.\\s*Reach an audience\\./.test(s.textContent); })()`));
check("its three parts, with three videos", await b.ev(`(() => { const p = [...document.querySelectorAll(".bundle-part-name")].map((x) => x.textContent); return p.length === 3 && p[1].startsWith("3 ×") && /promotion/i.test(p[2]) && !/frenz/i.test(document.body.textContent); })()`));
check("the audience figure is the approved one", await b.ev(`/300k\\s*global monthly users/i.test(document.querySelector(".featured-bundle").textContent)`));
check("no price is invented: every offering is quoted", await b.ev(`!/[$£€₦]\\s?\\d/.test(document.querySelector("main").textContent) && document.querySelectorAll(".offering-price").length > 0 && [...document.querySelectorAll(".offering-price")].every((p) => /quote|enquiry|request|quoted/i.test(p.textContent))`));
check("no fake discount or 'buy now'", await b.ev(`!/\\d+% off|save \\d|buy now|add to cart|checkout/i.test(document.querySelector("main").textContent)`));
check("featured first, then the admin's order", await b.ev(`document.querySelector(".catalogue-list .offering-row")?.dataset.offering === "${BUNDLE}"`));

// Filters
const chip = (label) => `[...document.querySelectorAll(".catalogue-chips .filter-choice")].find((x) => x.firstElementChild.textContent === ${JSON.stringify(label)})`;
const labels = await b.ev(`[...document.querySelectorAll(".catalogue-chips .filter-choice")].map((x) => x.firstElementChild.textContent)`);
check("a filter for every kind with offerings", labels[0] === "All" && labels.includes("Bundles") && labels.includes("Commercial motion graphics"), labels.join(", "));
for (const label of labels) {
  await b.ev(`${chip(label)}.click()`);
  await sleep(100);
  const m = await b.ev(`({ n: [...document.querySelectorAll(".catalogue-list > li")].filter((li) => !li.hidden).length, count: +${chip(label)}.querySelector(".filter-count").textContent, pressed: ${chip(label)}.getAttribute("aria-pressed"), status: document.querySelector("[role=status]").textContent })`);
  check(`filter: ${label}`, m.n === m.count && m.n > 0 && m.pressed === "true" && m.status.startsWith(`${m.n} `), `${m.n} shown`);
}
check("the filter is kept in the address", await b.ev(`location.search.includes("kind=")`));
await b.ev(`${chip("All")}.click()`);

// Search
const search = async (text) => {
  await b.ev(`(() => { const i = document.querySelector('input[type=search]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, ${JSON.stringify(text)}); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await sleep(150);
  return rows();
};
check("search: 'video' finds the video offerings and bundles", (await search("video")) >= 3);
check("search: two words narrow it", (await search("website maintenance")) >= 1 && (await rows()) < total);
check("search: no match shows a way back", (await search("zzzz")) === 0 && (await b.ev(`!!document.querySelector('[data-empty-state="catalogue"]')`)));
await b.ev(`[...document.querySelectorAll('[data-empty-state="catalogue"] button')][0].click()`);
await sleep(150);
check("'Show everything' clears the search", (await rows()) === total && (await b.ev(`document.querySelector('input[type=search]').value === ""`)));
await b.goto(`${base}/products?kind=bundles`);
await sleep(800);
check("a shared filter link opens filtered", (await rows()) === 3);
check("the rows are keyboard links", await b.ev(`[...document.querySelectorAll(".offering-row")].every((a) => a.tagName === "A" && a.getAttribute("href").startsWith("/products/"))`));

// ---- Routes ----
const slugs = await b.ev(`[...document.querySelectorAll(".catalogue-list > li:not([hidden]) .offering-row")].map((a) => a.getAttribute("href"))`);
await b.goto(`${base}/products`);
await sleep(500);
const all = await b.ev(`[...document.querySelectorAll(".offering-row")].map((a) => a.getAttribute("href"))`);
const statuses = await Promise.all(all.map(async (h) => [h, (await fetch(base + h)).status]));
check("every offering page answers 200", statuses.every(([, s]) => s === 200), statuses.filter(([, s]) => s !== 200).join(" ") || `${all.length} pages`);
// With Cache Components the first hit streams before notFound() runs, so it keeps 200
// but is marked noindex (Next docs: not-found "Status codes"); later hits are 404.
const missing = await fetch(`${base}/products/not-a-thing-${Date.now()}`);
const missingHtml = await missing.text();
check("an unknown offering shows not-found and is never indexed", missing.status === 404 || (/noindex/.test(missingHtml) && /could not be found|not found/i.test(missingHtml)), `${missing.status}`);
check("the bundles filter listed bundles", slugs.length === 3);

// ---- The bundle's landing page ----
await b.goto(`${base}/products/${BUNDLE}`);
await sleep(1000);
check("the bundle page opens on the stage with its promise", await b.ev(`(() => { const h = document.querySelector("h1"); return h.closest("section").dataset.surface === "stage" && /Reach an audience/.test(h.textContent); })()`));
check("parts in order: website, videos, promotion", JSON.stringify(await b.ev(`[...document.querySelectorAll("[data-component]")].map((x) => x.dataset.component)`)) === JSON.stringify(["website", "motion-graphics", "promotion"]));
check("the website part lists its specification", await b.ev(`/Pages/.test(document.querySelector('[data-component="website"]').textContent) && /SEO/.test(document.querySelector('[data-component="website"]').textContent)`));
check("the video part links to the video service", await b.ev(`!!document.querySelector('[data-component="motion-graphics"] a[href="/products/commercial-video"]')`));
check("the promotion is 7 days on the real placement", await b.ev(`(() => { const t = document.querySelector("main").textContent; return /7 days/.test(t) && /All slots/.test(t) && /except the top banner/.test(t); })()`));
check("the audience figure carries its date", await b.ev(`/300k[\\s\\S]*Global monthly users, as of December 2026/.test(document.querySelector('[data-component="promotion"]').textContent)`));
check("exposure, not guaranteed results", await b.ev(`/does not guarantee views, clicks, leads or sales/.test(document.querySelector("main").textContent)`));
check("no instant purchase implied", await b.ev(`/Nothing is charged online/.test(document.querySelector("main").textContent) && !/buy now|add to cart|checkout/i.test(document.querySelector("main").textContent)`));
check("FAQ answers open and close", await b.ev(`(() => { const d = document.querySelector("details.faq"); d.querySelector("summary").click(); const o = d.open; d.querySelector("summary").click(); return o && !d.open; })()`));
check("examples come from the portfolio, marked as demonstrations", await b.ev(`(() => { const a = [...document.querySelectorAll("#examples-title ~ * article, section[aria-labelledby=examples-title] article")]; return a.length >= 2 && a.filter((x) => /Hushless|Rodo/.test(x.textContent)).every((x) => x.textContent.includes("(demonstration)")); })()`));
check("no example film downloads on arrival", await b.ev(`performance.getEntriesByType("resource").filter((r) => /film.*\\.mp4/.test(r.name)).length === 0`));

// The package builder
const options = await b.ev(`[...document.querySelectorAll(".bundle-option")].map((l) => l.textContent)`);
check("two optional additions, unpriced until set", options.length === 2 && options.every((t) => t.includes("Priced in your quote")));
await b.ev(`document.querySelector(".bundle-option input").click()`);
await sleep(150);
const href = await b.ev(`[...document.querySelectorAll("a")].find((a) => a.textContent.includes("Ask about this package")).getAttribute("href")`);
const optionIds = await b.ev(`fetch(location.href).then(() => [...document.querySelectorAll(".bundle-option input")].length)`);
check("a chosen addition travels to the enquiry", /^\/start-a-project\?offering=website-videos-promotion&options=[0-9a-f-]{36}$/.test(href), href);
check("the total stays quoted, never a made-up figure", await b.ev(`/Custom quote/.test(document.querySelector("#build-your-package [aria-live]").textContent)`));
await b.ev(`document.querySelector(".bundle-option input").click()`);
await sleep(100);
check("unticking removes it again", (await b.ev(`[...document.querySelectorAll("a")].find((a) => a.textContent.includes("Ask about this package")).getAttribute("href")`)) === `/start-a-project?offering=${BUNDLE}`, String(optionIds));
check("the enquiry page it leads to answers", (await fetch(`${base}/start-a-project?offering=${BUNDLE}`)).status === 200);

// ---- A single product ----
await b.goto(`${base}/products/commercial-video`);
await sleep(800);
check("a product page has its price block and enquiry", await b.ev(`/Custom quote/.test(document.querySelector(".offer-panel").textContent) && !!document.querySelector('.offer-panel a[href="/start-a-project?offering=commercial-video"]')`));
check("its process and FAQ show", await b.ev(`/How it works/i.test(document.querySelector("main").textContent) && document.querySelectorAll("details.faq").length >= 1`));
check("its cover loads without layout shift (sized box)", await b.ev(`(() => { const i = document.querySelector("main img[fetchpriority=high]"); return !!i && i.closest("[class*=aspect-]") !== null; })()`));

// ---- Phones ----
for (const width of [320, 390]) {
  await b.viewport(width, 844, true);
  for (const path of ["/products", `/products/${BUNDLE}`, "/products/commercial-video"]) {
    await b.goto(base + path);
    await sleep(700);
    const m = await b.ev(`({ sw: document.documentElement.scrollWidth, small: [...document.querySelectorAll("main a, main button, main summary, main input")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 24 && !e.closest("p, li li, dd")).length })`);
    check(`no sideways scrolling on ${path} at ${width}`, m.sw <= width, `${m.sw}`);
  }
}
await b.viewport(390, 844, true);
await b.goto(`${base}/products`);
await sleep(600);
check("phone: the kinds scroll sideways in one row", await b.ev(`(() => { const u = document.querySelector(".catalogue-chips"); const tops = new Set([...u.children].map((li) => li.offsetTop)); return tops.size === 1 && u.scrollWidth > u.clientWidth; })()`));
check("phone: search comes first", await b.ev(`(() => { const s = document.querySelector(".catalogue-search").getBoundingClientRect().top; const c = document.querySelector(".catalogue-chips").getBoundingClientRect().top; return s < c; })()`));

// ---- Accessibility ----
const axe = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
for (const scheme of ["light", "dark"]) {
  for (const [path, width] of [["/products", 1440], ["/products", 390], [`/products/${BUNDLE}`, 1440], [`/products/${BUNDLE}`, 390], ["/products/website-development", 390]]) {
    await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }, { name: "prefers-color-scheme", value: scheme }] });
    await b.viewport(width, width < 768 ? 844 : 900, width < 768);
    await b.goto(base + path);
    await sleep(900);
    await b.ev(axe + ";0");
    const bad = await b.ev(`axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }).then((r) => r.violations.map((v) => v.id + " x" + v.nodes.length + " " + v.nodes[0].target))`);
    check(`axe finds no problems on ${path} at ${width}, ${scheme}`, bad.length === 0, bad.join(" | "));
  }
}
await b.close?.();

// ---- Database: what a visitor can and cannot do (publishable key only) ----
const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (url && key) {
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const get = async (q) => (await fetch(`${url}/rest/v1/${q}`, { headers })).json();
  check("visitors see only published offerings", (await get("products?select=published")).every((p) => p.published));
  check("visitors never see private pricing notes", (await get("product_pricing_private?select=*")).length === 0);
  // Part 11 replaced the unused product_enquiries with inquiries: still admin-only.
  const inq = await fetch(`${url}/rest/v1/inquiries?select=id`, { headers });
  check("visitors never see inquiries", inq.status === 401 || inq.status === 403 || (await inq.json()).length === 0, `${inq.status}`);
  check("visitors see only operational placements", (await get("promotion_placements?select=operational")).every((p) => p.operational));
  check("visitors see only approved audience figures", (await get("audience_stats?select=approved")).every((p) => p.approved));
  check("no price row is public without its offering", (await get("product_pricing?select=public")).every((p) => p.public));
  for (const [table, body] of [
    ["products", { slug: "x", kind: "product", offering_type: "other", name: "x", summary: "x" }],
    ["product_pricing", { product_id: "00000000-0000-0000-0000-000000000000", model: "fixed" }],
    ["inquiries", { name: "x" }],
    ["audience_stats", { label: "x", value: "1", verified_on: "2026-01-01" }],
  ]) {
    const r = await fetch(`${url}/rest/v1/${table}`, { method: "POST", headers, body: JSON.stringify(body) });
    check(`visitors cannot write to ${table}`, r.status === 401 || r.status === 403, `${r.status}`);
  }
  const u = await fetch(`${url}/rest/v1/products?slug=eq.${BUNDLE}`, { method: "PATCH", headers: { ...headers, Prefer: "return=representation" }, body: JSON.stringify({ name: "changed" }) });
  check("visitors cannot change an offering", (u.status === 401 || u.status === 403) || (await u.json()).length === 0, `${u.status}`);
} else {
  check("database checks need .env.local", false);
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

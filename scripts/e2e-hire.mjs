// Part 10 end-to-end check: the Hire Me page, its packages and arrangements,
// the request planner (custom engagements included), its separation from Paid
// Projects and Collaboration, the home Hire section, the admin gate, and
// layouts, in real Chrome against a running production server.
//
//   npm run build && npm start              (in another terminal)
//   npm run test:hire:e2e -- http://localhost:3000
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const check = (name, pass, detail = "") => {
  results.push(!!pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
};
const get = async (path, init) => {
  const r = await fetch(`${base}${path}`, init);
  return { status: r.status, html: await r.text(), headers: r.headers };
};
const visible = (html) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
const FIGURE = /[$£€₦]\s?\d|\b(NGN|USD|GBP|EUR)\s?\d/;

// ---- Server-rendered page ----
const hire = await get("/hire");
const text = visible(hire.html);
check("/hire answers 200, indexable, no placeholder", hire.status === 200 && !/noindex/.test(hire.html) && !/being prepared/.test(hire.html));
const pkgs = [...hire.html.matchAll(/data-hire-package="([a-z0-9-]+)"/g)].map((m) => m[1]);
check("the seven published packages show, in display order", JSON.stringify(pkgs) === JSON.stringify(["startup-product-build", "platform-upgrade", "monthly-development", "maintenance-care", "weekly-embedded", "technical-advice", "custom-engagement"]), pkgs.join(", "));
const arrangements = [...hire.html.matchAll(/data-arrangement="([a-z-]+)"/g)].map((m) => m[1]);
check("all five arrangements show: hourly, weekly, monthly, fixed, custom", JSON.stringify(arrangements) === JSON.stringify(["hourly", "weekly", "monthly", "fixed-duration", "custom"]), arrangements.join(", "));
check("the six kinds of work are distinguished", ["New startup development", "Existing platform upgrades", "Maintenance", "Ongoing development", "Technical support", "Custom professional engagement"].every((w) => text.includes(w)));
check("no prices are invented: no figure anywhere while none is configured", !FIGURE.test(text), (text.match(FIGURE) ?? [])[0]);
check("unpriced packages say the budget is agreed together", (text.match(/Budget agreed together/g) ?? []).length === 7);
check("budgets are explained as guides, not contracts, never converted", /guide, not a contract/.test(text) && /never converted/.test(text));
check("the page explains what happens after a request", hire.html.includes("data-hire-steps") && /costs nothing/.test(text) && /agree it in writing/i.test(text));
check("periods are stated per package", ["1 to 6 months", "2 to 16 weeks", "At least 1 month", "1 to 20 hours"].every((d) => text.includes(d)));
check("responsibilities are listed", /What I take on/.test(text) && text.includes("Security and dependency updates"));
check("portfolio work is shown from the real projects", (hire.html.match(/data-project-card|href="\/work\/[a-z0-9-]+"/g) ?? []).length >= 3);
check("paid projects and collaboration are separate pathways, linked away", hire.html.includes('data-pathway="paid"') && hire.html.includes('href="/products"') && hire.html.includes('data-pathway="collaborate"') && hire.html.includes('href="/collaborate"'));
check("hire never offers checkout, cart or payment", !/checkout|add to cart|pay now|deposit/i.test(text));
check("no testimonials, ratings or employment claims", !/testimonial|aggregateRating|years of experience|clients include/i.test(hire.html));
check("package buttons on /hire jump to the request planner", hire.html.includes('href="#request" class="hire-package-action" data-request="startup-product-build"'));
check("ItemList structured data lists the packages", /"@type":"ItemList"[\s\S]*Build your first product/.test(hire.html));
check("canonical points at /hire", /<link rel="canonical" href="[^"]*\/hire"/.test(hire.html));

// ---- Collaboration and Paid Projects untouched ----
const collab = await get("/collaborate");
check("/collaborate keeps its own identity: no packages, no rates", collab.status === 200 && !/data-hire-package|Budget agreed|per month|per hour/.test(collab.html) && !FIGURE.test(visible(collab.html)));
const products = await get("/products");
check("/products is still the catalogue, with no hire packages mixed in", products.status === 200 && !/data-hire-package/.test(products.html) && /data-offering|offering/.test(products.html));

// ---- Rendered room heroes on the pathway pages ----
const ART = { "/hire": "hire", "/collaborate": "collaborate", "/products": "products", "/services": "services", "/improve": "improve", "/start-a-project": "start", "/work": "work", "/about": "about", "/contact": "contact", "/privacy": "legal", "/terms": "legal" };
const heroIssues = [];
for (const [path, art] of Object.entries(ART)) {
  const page = path === "/hire" ? hire : await get(path);
  if (!page.html.includes(`data-hero-art="${art}"`)) heroIssues.push(`${path}: no hero`);
  for (const mood of ["day", "night"]) for (const w of [900, 1280, 1920]) {
    const r = await fetch(`${base}/media/heroes/${art}-${mood}-${w}.webp`, { method: "HEAD" });
    if (r.status !== 200) heroIssues.push(`${art}-${mood}-${w}: ${r.status}`);
  }
}
check("every page hero opens on its rendered room, day and night, three sizes each", !heroIssues.length, heroIssues.slice(0, 4).join(" | "));

// ---- Admin gate ----
const admin = await get("/admin/hire", { redirect: "manual" });
check("/admin/hire sends visitors to sign-in", [302, 303, 307, 308].includes(admin.status) && /\/admin\/sign-in/.test(admin.headers.get("location") ?? ""), `${admin.status}`);
check("no admin settings leak into the public page", !/default_deposit_percent|deposit_after_preview|commercial_settings/.test(hire.html));

// ---- In the browser ----
const b = await launchBrowser();
await b.reducedMotion(true);
await b.viewport(1440, 900);
await b.goto(`${base}/hire`);
await sleep(900);
check("headings never skip a level", await b.ev(`(() => { const l = [...document.querySelectorAll("main h1, main h2, main h3")].map((h) => +h.tagName[1]); return l.filter((x) => x === 1).length === 1 && l.every((x, i) => !i || x <= l[i - 1] + 1); })()`));
check("the header marks Hire as the current page, if it is in the menu", await b.ev(`!document.querySelector('header a[href="/hire"]') || !!document.querySelector('header a[href="/hire"][aria-current="page"]')`));
check("every form control has a name a screen reader can read", await b.ev(`[...document.querySelectorAll("[data-request-planner] select, [data-request-planner] input, [data-request-planner] textarea")].every((el) => el.labels?.length || el.getAttribute("aria-label"))`));

const kind = () => b.ev(`document.querySelector("[data-request-kind]").textContent`);
const summary = () => b.ev(`document.querySelector("[data-request-text]").textContent`);
check("with no package chosen, the request is a custom engagement", (await kind()) === "Custom engagement");

await b.ev(`document.querySelector('[data-request="platform-upgrade"]').scrollIntoView({ block: "center" })`);
await b.click('[data-request="platform-upgrade"]');
await sleep(700);
const afterClick = await summary();
check("a package's button chooses it in the planner", /Package: Upgrade an existing platform/.test(afterClick) && /Kind of work: Existing platform upgrades/.test(afterClick) && /Arrangement: Fixed duration/.test(afterClick), afterClick.split("\n").slice(0, 5).join(" / "));
check("a package with a defined arrangement is a package request", (await kind()) === "Package request");
check("the page moved to the request section", await b.ev(`location.hash === "#request" && Math.abs(document.getElementById("request").getBoundingClientRect().top) < innerHeight`));

const set = (sel, value) =>
  b.ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); })()`);

await set('[name="engagement"]', "custom");
await sleep(150);
check("choosing the custom arrangement marks it a custom engagement", (await kind()) === "Custom engagement");
await set('[name="engagement"]', "weekly");
await set('[name="period"]', "6");
await set('[name="unit"]', "week");
await set('[name="budget_min"]', "3000");
await set('[name="budget_max"]', "5000");
await set('[name="currency"]', "USD");
await set('[name="details"]', "A test request.");
await sleep(200);
const filled = await summary();
check("period and budget appear in the request, with the currency and no conversion", /Period: 6 weeks/.test(filled) && /Budget: 3,000 – 5,000 USD \(a guide, not an agreed price\)/.test(filled), filled.match(/Budget:.*/)?.[0]);
check("the email carries the request to the brand address", await b.ev(`(() => { const a = document.querySelector("[data-request-send]"); return !!a && a.getAttribute("href").startsWith("mailto:hello@emmanuelstudio.dev?subject=") && decodeURIComponent(a.getAttribute("href")).includes("Period: 6 weeks"); })()`));

await set('[name="budget_max"]', "1000");
await sleep(150);
check("a budget whose top is below its bottom is flagged, and sending waits", await b.ev(`!!document.querySelector("[data-budget-error]") && document.querySelector("[data-request-send]").getAttribute("aria-disabled") === "true"`));
await set('[name="budget_max"]', "");
await set('[name="budget_min"]', "-5");
await sleep(150);
check("negative budgets are flagged", await b.ev(`!!document.querySelector("[data-budget-error]")`));
await set('[name="budget_min"]', "");
await set('[name="period"]', "2.5");
await sleep(150);
check("a period must be a whole number", await b.ev(`document.querySelector('[name="period"]').getAttribute("aria-invalid") === "true"`));
check("nothing was sent or stored: no request left the page", await b.ev(`performance.getEntriesByType("resource").every((r) => !/\\/api\\/|inquir|enquir/.test(r.name))`));

// Arriving from another page with a package already chosen.
await b.goto(`${base}/hire?package=technical-advice#request`);
await sleep(900);
check("arriving from a package link pre-fills the planner", /Package: Technical advice by the hour/.test(await summary()));

// The hero downloads only the picture for the theme in use.
const heroImages = await b.ev(`performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.includes("/media/heroes/"))`);
check("the hero loads one picture, not both themes", heroImages.length === 1, heroImages.map((n) => n.split("/").pop()).join(", "));

// Home Hire section.
await b.goto(`${base}/`);
await sleep(900);
const home = await b.ev(`({ cards: [...document.querySelectorAll("#hire [data-hire-package]")].map((e) => e.dataset.hirePackage), empty: !!document.querySelector('#hire [data-empty-state="hire-packages"]'), more: !!document.querySelector('#hire a[href="/hire#packages"]') })`);
check("home shows the first three packages, featured first, with a link to all", JSON.stringify(home.cards) === JSON.stringify(["startup-product-build", "platform-upgrade", "monthly-development"]) && !home.empty && home.more, home.cards.join(", "));

for (const [width, height, mobile] of [[1440, 900, false], [768, 1024, true], [390, 844, true], [320, 640, true]]) {
  await b.viewport(width, height, { mobile });
  await b.goto(`${base}/hire`);
  await sleep(600);
  const m = await b.ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll("main a, main button, main select, main input")].filter((e) => e.offsetParent && getComputedStyle(e).display !== "inline" && e.getBoundingClientRect().height < 40).map((e) => (e.textContent || e.name || "").trim().slice(0, 24)) })`);
  check(`${width}px /hire: fits, every control big enough`, m.over <= 0 && !m.small.length, [m.over > 0 ? `overflow ${m.over}` : "", ...m.small].filter(Boolean).join(" | "));
}

const errors = b.consoleErrors.filter((e) => !/ERR_BLOCKED_BY_CLIENT/.test(JSON.stringify(e)));
check("no console errors", errors.length === 0, errors.slice(0, 3).map((e) => JSON.stringify(e).slice(0, 160)).join(" | "));
await b.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);

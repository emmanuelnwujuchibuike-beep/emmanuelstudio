// Part 11 end-to-end check: the five request pathways in real Chrome against a
// running production server, with every result confirmed in the database, the
// customer's private page, the video booking journey through the database's
// own rules (slot capacity under concurrency, preview, deposit, balance), and
// what visitors can and cannot reach.
//
//   npm run build && npm start              (in another terminal)
//   node scripts/e2e-inquiries.mjs http://localhost:3000
//
// It writes to the site's database: every row it makes uses an address at
// e2e.example.com or a slot noted "e2e test slot", and all of them are deleted
// at the end, pass or fail. Keys come from .env.local and are never printed.
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

process.loadEnvFile(".env.local");
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SECRET = process.env.SUPABASE_SECRET_KEY;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!SB || !SECRET || !ANON) throw new Error("Supabase keys missing from .env.local");

const results = [];
const check = (name, pass, detail = "") => {
  results.push(!!pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
};
const J = JSON.stringify;
const DOMAIN = "e2e.example.com";
const mail = (tag) => `${tag}-${Date.now().toString(36)}@${DOMAIN}`;

async function rest(path, { key = SECRET, method = "GET", body, prefer } = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", ...(prefer ? { prefer } : {}) },
    body: body === undefined ? undefined : J(body),
  });
  const text = await r.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: r.status, ok: r.ok, json, text };
}
const one = async (path) => (await rest(path)).json?.[0] ?? null;
const patchBooking = (id, body) => rest(`video_bookings?inquiry_id=eq.${id}`, { method: "PATCH", body, prefer: "return=representation" });
const refused = (r, words) => !r.ok && (!words || r.text.includes(words));

// A tiny real PNG for the upload, and a tiny "film" for the preview.
const dir = join(tmpdir(), `e2e-inquiries-${process.pid}`);
mkdirSync(dir, { recursive: true });
const png = join(dir, "screenshot.png");
writeFileSync(png, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));

const created = { slots: [] };
let b;

try {
  // ---- Pages ----------------------------------------------------------------------
  for (const [path, kind] of [["/start-a-project", "project"], ["/hire", "hire"], ["/collaborate", "collaboration"], ["/improve", "improvement"]]) {
    const html = await (await fetch(`${base}${path}`)).text();
    check(`${path} carries the real ${kind} form, no placeholder`, html.includes(`data-inquiry-form="${kind}"`) && !/being prepared and will open here/.test(html));
  }
  const startHtml = await (await fetch(`${base}/start-a-project`)).text();
  check("/start-a-project also carries the commercial film booking", startHtml.includes('data-inquiry-form="video"'));
  const ids = [...startHtml.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  check("no element id repeats on a page with two forms", ids.length === new Set(ids).size, ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 3).join(", "));
  const trackHtml = await (await fetch(`${base}/track`)).text();
  check("/track is never indexed", /<meta name="robots" content="noindex, nofollow"/.test(trackHtml));
  for (const p of ["/admin/inquiries", "/admin/slots"]) {
    const r = await fetch(`${base}${p}`, { redirect: "manual" });
    check(`${p} sends visitors to sign-in`, [302, 303, 307, 308].includes(r.status) && /\/admin\/sign-in/.test(r.headers.get("location") ?? ""), `${r.status}`);
  }
  const csv = await fetch(`${base}/admin/inquiries/export`, { redirect: "manual" });
  check("the CSV export refuses visitors", csv.status === 403 || ([307, 308].includes(csv.status) && /\/admin\/sign-in/.test(csv.headers.get("location") ?? "")), `${csv.status}`);

  // ---- What visitors can reach directly -------------------------------------------
  for (const table of ["inquiries", "inquiry_events", "inquiry_files", "production_slots", "video_bookings", "payments"]) {
    const read = await rest(`${table}?select=*&limit=1`, { key: ANON });
    const write = await rest(table, { key: ANON, method: "POST", body: {} });
    check(`visitors can neither read nor write ${table}`, (!read.ok || (read.json ?? []).length === 0) && !write.ok, `${read.status}/${write.status}`);
  }
  for (const bucket of ["inquiry-uploads", "production-files"]) {
    const list = await fetch(`${SB}/storage/v1/object/list/${bucket}`, { method: "POST", headers: { apikey: ANON, authorization: `Bearer ${ANON}`, "content-type": "application/json" }, body: J({ prefix: "" }) });
    const listed = list.ok ? await list.json() : [];
    const put = await fetch(`${SB}/storage/v1/object/${bucket}/${randomUUID()}/x.png`, { method: "POST", headers: { apikey: ANON, authorization: `Bearer ${ANON}`, "content-type": "image/png" }, body: Buffer.from("x") });
    const pub = await fetch(`${SB}/storage/v1/bucket/${bucket}`, { headers: { apikey: SECRET, authorization: `Bearer ${SECRET}` } }).then((r) => r.json());
    check(`${bucket} is private: visitors can't list or upload`, pub.public === false && listed.length === 0 && !put.ok, `${list.status}/${put.status}`);
  }

  // ---- Browser helpers --------------------------------------------------------------
  b = await launchBrowser();
  await b.reducedMotion(true);
  await b.viewport(1440, 900);
  const scope = (kind) => `[data-inquiry-form="${kind}"]`;
  const val = (sel, v) =>
    b.ev(`(() => { const el = document.querySelector(${J(sel)}); if (!el) throw new Error("missing " + ${J(sel)}); const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${J(v)}); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); return true; })()`);
  const pick = (sel, i = 1) => b.ev(`(() => { const el = document.querySelector(${J(sel)}); const v = el.options[${i}].value; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("change", { bubbles: true })); return v; })()`);
  const tick = (kind, name, label) => b.ev(`(() => { const el = [...document.querySelectorAll('${scope(kind)} input[name="${name}"]')].find((i) => i.closest("label").textContent.trim() === ${J(label)}); el.click(); return true; })()`);
  const next = async (kind) => {
    await b.ev(`document.querySelector('${scope(kind)} .inquiry-next').click()`);
    await sleep(250);
  };
  const stepNo = (kind) => b.ev(`document.querySelector('${scope(kind)} .inquiry-progress [aria-current="step"] .inquiry-progress-index').textContent`);
  const contact = async (kind, email, extra = {}) => {
    await val(`#${kind}-name`, "E2E Test Person");
    await val(`#${kind}-email`, email);
    for (const [k, v] of Object.entries(extra)) await val(`#${kind}-${k}`, v);
  };
  const submitted = async (kind) => {
    await b.ev(`document.querySelector('${scope(kind)} [data-inquiry-submit]').click()`);
    const ok = await b.waitFor(`!!document.querySelector("[data-inquiry-success]") || !!document.querySelector('${scope(kind)} [data-form-error]')`, 20000);
    return ok && (await b.ev(`document.querySelector("[data-inquiry-success] [data-reference]")?.textContent ?? null`));
  };
  const open = async (url) => {
    await b.goto("about:blank");
    await b.goto(url);
  };
  const setFile = async (sel, path) => {
    const r = await b.send("Runtime.evaluate", { expression: `document.querySelector(${J(sel)})` });
    await b.send("DOM.setFileInputFiles", { files: [path], objectId: r.result.result.objectId });
    await sleep(200);
  };

  // ---- Improvement: progressive steps, conditional questions, an upload, real storage ----
  await b.goto(`${base}/improve`);
  await sleep(600);
  await next("improvement");
  const stay = await b.ev(`({ errors: document.querySelectorAll('${scope("improvement")} .inquiry-error').length, invalid: document.querySelector("#improvement-url").getAttribute("aria-invalid") })`);
  check("required answers are checked before moving on, with inline messages", stay.errors === 3 && stay.invalid === "true" && (await stepNo("improvement")) === "01", J(stay));
  await val("#improvement-url", "example.com");
  await val("#improvement-platform", "Next.js");
  await val("#improvement-current", "A storefront for a small shop.");
  await next("improvement");
  check("step two opens once step one is complete", (await stepNo("improvement")) === "02");
  check("conditional questions stay hidden until they apply", await b.ev(`!document.querySelector("#improvement-new_features") && !document.querySelector("#improvement-upkeep")`));
  await tick("improvement", "needs", "New features");
  await tick("improvement", "needs", "Repair");
  await sleep(150);
  check("choosing New features and Repair reveals their questions", await b.ev(`!!document.querySelector("#improvement-new_features") && !!document.querySelector("#improvement-upkeep")`));
  await val("#improvement-improvements", "Faster checkout and a clearer menu.");
  await val("#improvement-new_features", "Gift cards.");
  await setFile("#improvement-files", png);
  await next("improvement");
  await pick("#improvement-timeline", 2);
  await val('[data-inquiry-form="improvement"] [aria-label="From"]', "5000");
  await val('[data-inquiry-form="improvement"] [aria-label="Up to"]', "2000");
  await val('[data-inquiry-form="improvement"] [aria-label="Currency"]', "GBP");
  await next("improvement");
  check("a budget whose top is below its bottom is refused", (await stepNo("improvement")) === "03" && /at least the lower/.test(await b.ev(`document.querySelector('${scope("improvement")}').textContent`)));
  await val('[data-inquiry-form="improvement"] [aria-label="Up to"]', "8000");
  await next("improvement");
  const improveEmail = mail("improve");
  await contact("improvement", improveEmail, { organisation: "E2E Shop" });
  await sleep(2600);
  const improveRef = await submitted("improvement");
  check("the improvement request is confirmed with a reference", /^EC-[A-Z0-9]{6}$/.test(improveRef ?? ""), improveRef);
  await b.waitFor(`!!document.querySelector('[data-upload-state="done"]') || !!document.querySelector('[data-upload-state="error"]')`, 20000);
  check("the screenshot uploads with progress shown", await b.ev(`!!document.querySelector('[data-upload-state="done"]')`));
  const improveLink = await b.ev(`document.querySelector("[data-track-link]").textContent`);
  const improveRow = await one(`inquiries?email=eq.${encodeURIComponent(improveEmail)}&select=*,inquiry_files(*),inquiry_events(*)`);
  check("the success screen appeared only after the database stored it", improveRow?.reference === improveRef && improveRow.kind === "improvement" && improveRow.status === "received");
  check("answers are stored as sent; hidden questions are not stored", improveRow?.details?.url === "https://example.com" && improveRow.details.needs?.length === 2 && improveRow.details.new_features === "Gift cards." && !("upkeep" in improveRow.details));
  check("budget kept in its own currency, unconverted", Number(improveRow?.budget_min) === 5000 && Number(improveRow?.budget_max) === 8000 && improveRow.currency === "GBP");
  check("only a hash of the private key is stored", /^[0-9a-f]{64}$/.test(improveRow?.access_token_hash ?? "") && !improveLink.includes(improveRow.access_token_hash));
  const file = improveRow?.inquiry_files?.[0];
  check("the file is recorded in the private bucket under the request, name made safe", file?.bucket === "inquiry-uploads" && file.path.startsWith(`${improveRow.id}/`) && /^[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/.test(file.path) && file.mime === "image/png", file?.path);
  check("no email is pretended: the history says email is not configured", improveRow?.inquiry_events?.some((e) => e.kind === "email" && /not sent: email is not configured/.test(e.body)));

  // ---- The customer's page ----------------------------------------------------------
  await open(improveLink);
  await b.waitFor(`!!document.querySelector("[data-track-view]")`, 10000);
  check("the private link opens the request and its status", (await b.ev(`document.querySelector("[data-track-status]").textContent`)) === "Received");
  check("the customer sees no private details", !/access_token|source_ip|note/i.test(await b.ev(`document.querySelector("main").textContent`)));
  await open(`${base}/track?ref=${improveRef}#key=${"A".repeat(43)}`);
  await b.waitFor(`!!document.querySelector("[data-track-error]")`, 10000);
  check("a wrong key opens nothing", await b.ev(`!document.querySelector("[data-track-view]") && !!document.querySelector("[data-track-error]")`));
  await open(`${base}/track?ref=${improveRef}`);
  await sleep(800);
  check("a reference alone opens nothing", await b.ev(`!document.querySelector("[data-track-view]") && !!document.querySelector("[data-track-form]")`));

  // ---- Spam and abuse ---------------------------------------------------------------
  await b.goto(`${base}/collaborate`);
  await sleep(500);
  await val("#collaboration-idea", "A shared booking tool.");
  await val("#collaboration-build", "A web app.");
  await next("collaboration");
  for (const f of ["their_contribution", "my_contribution", "benefits"]) await val(`#collaboration-${f}`, "Something real.");
  await next("collaboration");
  const botEmail = mail("bot");
  await contact("collaboration", botEmail, { organisation: "Bot Ltd" });
  await b.ev(`(() => { const t = document.querySelector('${scope("collaboration")} input[name="website"]'); t.value = "http://spam.example"; })()`);
  await sleep(2600);
  await b.ev(`document.querySelector('${scope("collaboration")} [data-inquiry-submit]').click()`);
  await b.waitFor(`!!document.querySelector('${scope("collaboration")} [data-form-error]')`, 10000);
  check("a filled spam trap is refused and nothing is stored", !(await one(`inquiries?email=eq.${encodeURIComponent(botEmail)}&select=id`)) && !(await b.ev(`!!document.querySelector("[data-inquiry-success]")`)));

  // A real proposal, sent with a double click: stored once.
  await b.goto(`${base}/collaborate`);
  await sleep(500);
  await val("#collaboration-idea", "A shared booking tool.");
  await val("#collaboration-build", "A web app.");
  await next("collaboration");
  for (const f of ["their_contribution", "my_contribution", "benefits"]) await val(`#collaboration-${f}`, "Something real.");
  await next("collaboration");
  const collabEmail = mail("collab");
  await contact("collaboration", collabEmail, { organisation: "E2E Startup" });
  await sleep(2600);
  await b.ev(`(() => { const btn = document.querySelector('${scope("collaboration")} [data-inquiry-submit]'); btn.click(); btn.click(); })()`);
  await b.waitFor(`!!document.querySelector("[data-inquiry-success]")`, 20000);
  const collabRows = (await rest(`inquiries?email=eq.${encodeURIComponent(collabEmail)}&select=id,kind,details`)).json;
  check("a double click stores one proposal", collabRows.length === 1 && collabRows[0].kind === "collaboration");
  check("a proposal carries no price, equity or acceptance", !("price" in collabRows[0].details) && (await one(`inquiries?id=eq.${collabRows[0].id}&select=status,price_snapshot`)).price_snapshot === null);
  const dupe = await rest("inquiries", { method: "POST", body: { reference: "EC-ZZZZZ1", kind: "collaboration", name: "x", email: `dupe@${DOMAIN}`, access_token_hash: "0".repeat(64), access_expires_at: new Date().toISOString(), idempotency_key: (await one(`inquiries?id=eq.${collabRows[0].id}&select=idempotency_key`)).idempotency_key } });
  check("the database itself refuses the same submission twice", dupe.status === 409);

  // Rate limit: four requests from one address in the last hour, then a fifth.
  const busy = mail("busy");
  for (let i = 0; i < 4; i++)
    await rest("inquiries", { method: "POST", body: { reference: `EC-RL${randomBytes(2).toString("hex").toUpperCase().slice(0, 4)}`, kind: "improvement", name: "x", email: busy, access_token_hash: "0".repeat(64), access_expires_at: new Date().toISOString(), idempotency_key: randomUUID() } });
  await b.goto(`${base}/improve`);
  await sleep(500);
  await val("#improvement-url", "example.org");
  await val("#improvement-platform", "WordPress");
  await val("#improvement-current", "A blog.");
  await next("improvement");
  await tick("improvement", "needs", "Performance");
  await val("#improvement-improvements", "Speed.");
  await next("improvement");
  await pick("#improvement-timeline", 1);
  await next("improvement");
  await contact("improvement", busy);
  await sleep(2600);
  await b.ev(`document.querySelector('${scope("improvement")} [data-inquiry-submit]').click()`);
  await b.waitFor(`!!document.querySelector('${scope("improvement")} [data-form-error]')`, 15000);
  check("too many requests from one address in an hour are slowed down", /A lot of requests/.test(await b.ev(`document.querySelector('${scope("improvement")} [data-form-error]')?.textContent ?? ""`)) && (await rest(`inquiries?email=eq.${encodeURIComponent(busy)}&select=id`)).json.length === 4);

  // ---- Paid project from a product link: offering and options carried, price from the catalogue ----
  await b.goto(`${base}/start-a-project`);
  await sleep(600);
  const choice = await b.ev(`(async () => {
    const sel = document.querySelector("#project-offering");
    for (const o of [...sel.options].slice(1)) {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(sel, o.value);
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 80));
      const box = document.querySelector('[data-inquiry-form="project"] [data-offering-summary] input[type=checkbox]');
      if (box) return { slug: o.value, option: box.value, label: o.textContent };
    }
    return null;
  })()`);
  check("the catalogue's offerings and their optional parts are offered", !!choice, choice?.label);
  if (choice) {
    await b.goto(`${base}/start-a-project?offering=${choice.slug}&options=${choice.option},${randomUUID()}`);
    await sleep(700);
    const carried = await b.ev(`({ slug: document.querySelector("#project-offering").value, checked: [...document.querySelectorAll('[data-inquiry-form="project"] [data-offering-summary] input:checked')].map((i) => i.value) })`);
    check("arriving from a product page keeps the offering and chosen option", carried.slug === choice.slug && J(carried.checked) === J([choice.option]), J(carried));
    await pick("#project-project_type", 1);
    await val("#project-objectives", "Launch the product.");
    await val("#project-scope", "Home, pricing, sign-up.");
    await next("project");
    await pick("#project-timeline", 1);
    await next("project");
    const projectEmail = mail("project");
    await contact("project", projectEmail);
    await sleep(2600);
    const ref = await submitted("project");
    const row = await one(`inquiries?email=eq.${encodeURIComponent(projectEmail)}&select=*,products(slug,name)`);
    check("the paid project request is stored with its offering", /^EC-/.test(ref ?? "") && row?.products?.slug === choice.slug, ref);
    check("only real optional parts are kept; a forged one is dropped", J(row?.selected_options) === J([choice.option]), J(row?.selected_options));
    check("the price shown is worked out on the server from the catalogue", row?.price_snapshot?.offering === row?.products?.name && Array.isArray(row?.price_snapshot?.chosen) && row.price_snapshot.chosen.length === 1, J(row?.price_snapshot));
    check("nothing is charged: no payment or booking exists for it", (await rest(`payments?inquiry_id=eq.${row?.id}&select=id`)).json.length === 0);
  }

  // ---- Hire Me from a package link ----------------------------------------------------
  await b.goto(`${base}/hire?package=platform-upgrade#request`);
  await sleep(800);
  check("the package link chooses it in the form", (await b.ev(`document.querySelector("#hire-package").value`)) === "platform-upgrade");
  await pick("#hire-work_type", 2);
  await val("#hire-background", "A SaaS that needs upgrading.");
  await val("#hire-responsibilities", "Upgrade the framework.");
  await next("hire");
  await val("#hire-period_amount", "6");
  await pick("#hire-period_unit", 3);
  await next("hire");
  const hireEmail = mail("hire");
  await contact("hire", hireEmail);
  await sleep(2600);
  const hireRef = await submitted("hire");
  const hireRow = await one(`inquiries?email=eq.${encodeURIComponent(hireEmail)}&select=*,hire_packages(slug)`);
  check("the hire request is stored with its package and arrangement", /^EC-/.test(hireRef ?? "") && hireRow?.hire_packages?.slug === "platform-upgrade" && hireRow.engagement_type === "fixed-duration", `${hireRow?.engagement_type}`);
  check("a hire request is not accepted or charged by sending it", hireRow?.status === "received" && (await rest(`payments?inquiry_id=eq.${hireRow?.id}&select=id`)).json.length === 0);

  // ---- Commercial film booking: a slot held by the database ----------------------------
  const settings = await one("commercial_settings?id=eq.1&select=*");
  const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
  const slotA = (await rest("production_slots", { method: "POST", body: { starts_on: day(40), days: 5, capacity: 1, note: "e2e test slot" }, prefer: "return=representation" })).json[0];
  created.slots.push(slotA.id);
  await b.goto(`${base}/start-a-project?type=video`);
  await sleep(700);
  check("?type=video opens the film booking", await b.ev(`!document.querySelector("#panel-video").hidden && document.querySelector("#panel-project").hidden`));
  const fillVideo = async (email) => {
    await pick("#video-category", 1);
    await val("#video-brand", "E2E Brand");
    await val("#video-use", "Instagram ads");
    await val("#video-objective", "More sign-ups.");
    await val("#video-audience", "Small business owners.");
    await next("video");
    await pick("#video-duration", 2);
    await tick("video", "platforms", "Instagram");
    await tick("video", "formats", "9:16 vertical");
    await tick("video", "voiceover", "Voice-over needed");
    await sleep(120);
    const shows = await b.ev(`!!document.querySelector("#video-voice_details")`);
    await tick("video", "music", "No music");
    await sleep(120);
    const hides = await b.ev(`!document.querySelector("#video-music_notes")`);
    await val("#video-voice_details", "Warm, British.");
    await next("video");
    await b.waitFor(`!document.querySelector('[data-slot-picker]')?.textContent.includes("Looking for")`, 8000);
    return { shows, hides, email };
  };
  const v1 = await fillVideo(mail("video"));
  check("film questions appear and disappear with the answers (voice-over, music)", v1.shows && v1.hides);
  check("the open slot is offered with its places left", await b.ev(`!!document.querySelector('[data-slot="${slotA.id}"]') && document.querySelector('[data-slot="${slotA.id}"]').textContent.includes("1 place left")`));
  await b.ev(`document.querySelector('[data-slot="${slotA.id}"] input').click()`);
  await next("video");
  await contact("video", v1.email);
  await sleep(2600);
  const videoRef = await submitted("video");
  const successText = await b.ev(`document.querySelector("[data-inquiry-success]")?.textContent ?? ""`);
  const videoLink = await b.ev(`document.querySelector("[data-track-link]")?.textContent ?? ""`);
  const videoRow = await one(`inquiries?email=eq.${encodeURIComponent(v1.email)}&select=*,video_bookings(*)`);
  const booking = videoRow?.video_bookings?.[0] ?? videoRow?.video_bookings;
  check("the booking is confirmed only once the database holds the slot", /^EC-/.test(videoRef ?? "") && booking?.state === "reserved" && booking.slot_id === slotA.id && /slot is held/.test(successText), booking?.state);
  const held = (Date.parse(booking?.reserved_until) - Date.parse(booking?.created_at)) / 3600_000;
  check("the hold lasts as long as the admin setting says", Math.abs(held - settings.reservation_hours) < 0.1, `${held.toFixed(2)} h`);
  check("no deposit at booking", booking?.deposit_amount === null && booking.agreed_total === null);

  await b.goto(`${base}/start-a-project?type=video`);
  await sleep(700);
  await fillVideo(mail("video2"));
  check("a full slot is no longer offered", await b.ev(`!document.querySelector('[data-slot="${slotA.id}"]')`));

  // Two bookings for the last place at the same moment: the database lets one through.
  const slotB = (await rest("production_slots", { method: "POST", body: { starts_on: day(60), days: 5, capacity: 1, note: "e2e test slot" }, prefer: "return=representation" })).json[0];
  created.slots.push(slotB.id);
  const racers = [];
  for (let i = 0; i < 2; i++)
    racers.push((await rest("inquiries", { method: "POST", prefer: "return=representation", body: { reference: `EC-RC${randomBytes(2).toString("hex").toUpperCase().slice(0, 4)}`, kind: "video", name: "Racer", email: mail(`race${i}`), access_token_hash: "0".repeat(64), access_expires_at: new Date().toISOString(), idempotency_key: randomUUID() } })).json[0]);
  const race = await Promise.all(racers.map((r) => rest("video_bookings", { method: "POST", body: { inquiry_id: r.id, slot_id: slotB.id, state: "reserved" } })));
  check("two people booking the last place at once: exactly one gets it", race.filter((r) => r.ok).length === 1 && race.some((r) => r.text.includes("slot is full")), race.map((r) => r.status).join("/"));
  await rest(`production_slots?id=eq.${slotB.id}`, { method: "PATCH", body: { blocked: true } });
  const blockedTry = await rest("video_bookings", { method: "POST", body: { inquiry_id: racers[race.findIndex((r) => !r.ok)].id, slot_id: slotB.id, state: "reserved" } });
  check("a closed slot refuses bookings", refused(blockedTry, "slot is closed"));
  const sneaky = await rest("video_bookings", { method: "POST", body: { inquiry_id: racers[race.findIndex((r) => !r.ok)].id, state: "approved" } });
  check("a booking can't be created already approved", refused(sneaky, "starts as requested or reserved"));

  // ---- Preview, deposit, production, balance: the database's own gates ----------------
  const id = videoRow.id;
  check("no jump from a held slot to a deposit", refused(await patchBooking(id, { state: "deposit_requested" }), "cannot move"));
  check("the slot is confirmed", (await patchBooking(id, { state: "confirmed" })).ok);
  check("the preview starts", (await patchBooking(id, { state: "preview_in_progress" })).ok);
  check("a preview can't be marked ready before one is uploaded", refused(await patchBooking(id, { state: "preview_ready" }), "Upload a preview"));
  const previewPath = `${id}/preview.mp4`;
  await fetch(`${SB}/storage/v1/object/production-files/${previewPath}`, { method: "POST", headers: { apikey: SECRET, authorization: `Bearer ${SECRET}`, "content-type": "video/mp4" }, body: Buffer.from("not really a film") });
  await rest("inquiry_files", { method: "POST", body: { inquiry_id: id, purpose: "preview", bucket: "production-files", path: previewPath, name: "preview.mp4", size_bytes: 17, mime: "video/mp4" } });
  check("with a preview uploaded it can be marked ready", (await patchBooking(id, { state: "preview_ready" })).ok);

  const before = await one(`video_bookings?inquiry_id=eq.${id}&select=*`);
  check("before approval there is still no deposit", before.deposit_amount === null && before.deposit_percent === null);

  // The customer watches the preview on their own page and approves it.
  await open(videoLink);
  await b.waitFor(`!!document.querySelector("[data-track-view]")`, 10000);
  check("the customer's page shows the preview with approve, changes and decline", await b.ev(`!!document.querySelector("[data-track-preview] video") && !!document.querySelector("[data-preview-approve]") && !!document.querySelector("[data-preview-changes]") && !!document.querySelector("[data-preview-decline]")`));
  await b.ev(`document.querySelector("[data-preview-changes]").click()`);
  await sleep(600);
  check("asking for changes needs a note first", await b.ev(`!!document.querySelector("[data-track-preview] [role=alert]")`) && (await one(`video_bookings?inquiry_id=eq.${id}&select=state`)).state === "preview_ready");
  await b.ev(`document.querySelector("[data-preview-approve]").click()`);
  await b.waitFor(`document.querySelector("[data-track-status]")?.textContent === "Preview approved"`, 10000);
  check("approving moves the booking to approved, and the buttons go", (await one(`video_bookings?inquiry_id=eq.${id}&select=state`)).state === "approved" && (await b.ev(`!document.querySelector("[data-preview-approve]")`)));

  check("a deposit can't be requested without an agreed total", refused(await patchBooking(id, { state: "deposit_requested" }), "agreed total"));
  await patchBooking(id, { agreed_total: 1000, currency: "USD", deposit_percent: 1, deposit_amount: 1, revision_rounds: 2 });
  const forged = await one(`video_bookings?inquiry_id=eq.${id}&select=*`);
  check("deposit figures can't be set by hand", forged.deposit_percent === null && forged.deposit_amount === null);
  check("the deposit is requested", (await patchBooking(id, { state: "deposit_requested" })).ok);
  const asked = await one(`video_bookings?inquiry_id=eq.${id}&select=*`);
  const expected = Math.round(1000 * settings.default_deposit_percent) / 100;
  check("the deposit comes from the configured percentage, not a fixed 60%", Number(asked.deposit_percent) === settings.default_deposit_percent && Number(asked.deposit_amount) === expected, `${asked.deposit_percent}% = ${asked.deposit_amount}`);
  check("the agreed total is fixed once a deposit is requested", refused(await patchBooking(id, { agreed_total: 900 }), "fixed"));
  check("production can't start before the deposit is verified", refused(await patchBooking(id, { state: "in_production" }), "cannot move"));
  check("the deposit can't be marked verified with no payment", refused(await patchBooking(id, { state: "deposit_verified" }), "not been verified"));
  const admin = await one("admin_users?select=user_id");
  check("a payment can't be verified without the admin who verified it", refused(await rest("payments", { method: "POST", body: { inquiry_id: id, kind: "deposit", amount: expected, currency: "USD", status: "verified" } }), "admin who verified"));
  const recorded = (await rest("payments", { method: "POST", prefer: "return=representation", body: { inquiry_id: id, kind: "deposit", amount: expected, currency: "USD", reference: "E2E-REF", recorded_by: admin.user_id } })).json[0];
  check("a payment recorded but not verified does not unlock production", refused(await patchBooking(id, { state: "deposit_verified" }), "not been verified"));
  const verified = await rest(`payments?id=eq.${recorded.id}`, { method: "PATCH", prefer: "return=representation", body: { status: "verified", verified_by: admin.user_id } });
  check("verifying stores who and when", verified.ok && verified.json[0].verified_by === admin.user_id && !!verified.json[0].verified_at);
  check("with the deposit verified, production is unlocked", (await patchBooking(id, { state: "deposit_verified" })).ok && (await patchBooking(id, { state: "in_production" })).ok);
  check("a verified payment can never be edited", refused(await rest(`payments?id=eq.${recorded.id}`, { method: "PATCH", body: { amount: 1 } }), "cannot be changed"));
  await patchBooking(id, { state: "in_review" });
  await patchBooking(id, { state: "balance_due" });
  check("final files wait for the balance", refused(await patchBooking(id, { state: "completed" }), "balance has not been verified"));
  await rest("payments", { method: "POST", body: { inquiry_id: id, kind: "balance", amount: 1000 - expected, currency: "USD", status: "verified", recorded_by: admin.user_id, verified_by: admin.user_id } });
  check("with the balance verified the booking completes", (await patchBooking(id, { state: "completed" })).ok);
  await open(videoLink);
  await b.waitFor(`!!document.querySelector("[data-track-view]")`, 10000);
  const page = await b.ev(`({ status: document.querySelector("[data-track-status]").textContent, balance: document.querySelector("[data-track-balance]")?.textContent ?? "" })`);
  check("the customer sees it delivered with nothing left to pay", page.status === "Delivered" && /^US\$0(\.00)?$/.test(page.balance), J(page));
  const history = (await rest(`inquiry_events?inquiry_id=eq.${id}&kind=eq.status&select=to_status`)).json.map((e) => e.to_status);
  check("every booking move is in the audit history", ["reserved", "confirmed", "preview_in_progress", "preview_ready", "approved", "deposit_requested", "deposit_verified", "in_production", "in_review", "balance_due", "completed"].every((st) => history.includes(st)), history.length + " moves");

  // ---- Responsive -------------------------------------------------------------------
  const shots = "docs/screenshots/part-11";
  mkdirSync(shots, { recursive: true });
  for (const w of [320, 390, 768, 1024, 1440]) {
    await b.viewport(w, w < 768 ? 844 : 900);
    for (const path of ["/improve", "/start-a-project?type=video"]) {
      await b.goto(`${base}${path}`);
      await sleep(500);
      await b.ev(`document.querySelector("form.inquiry-form:not([hidden] *)")?.scrollIntoView({ block: "start" }); 0`);
      await sleep(200);
      const m = await b.ev(`(() => { const f = [...document.querySelectorAll("form.inquiry-form")].find((x) => x.offsetParent); const n = f.querySelector(".inquiry-next").getBoundingClientRect(); return { overflow: document.documentElement.scrollWidth > innerWidth, next: n.height, fits: f.getBoundingClientRect().right <= innerWidth }; })()`);
      check(`${path} at ${w}px: no sideways scroll, buttons at least 44px`, !m.overflow && m.next >= 44 && m.fits, J(m));
      if ([320, 390, 1440].includes(w)) await b.screenshot(`${shots}/${path.includes("video") ? "video" : "improve"}-${w}.png`);
    }
  }
  await b.viewport(1440, 900);
}
finally {
  // Clean up everything this run made.
  try {
    const rows = (await rest(`inquiries?email=like.*%40${DOMAIN}&select=id`)).json ?? [];
    for (const bucket of ["inquiry-uploads", "production-files"]) {
      for (const r of rows) {
        const list = await fetch(`${SB}/storage/v1/object/list/${bucket}`, { method: "POST", headers: { apikey: SECRET, authorization: `Bearer ${SECRET}`, "content-type": "application/json" }, body: J({ prefix: `${r.id}/` }) }).then((x) => x.json());
        const prefixes = (Array.isArray(list) ? list : []).map((o) => `${r.id}/${o.name}`);
        if (prefixes.length) await fetch(`${SB}/storage/v1/object/${bucket}`, { method: "DELETE", headers: { apikey: SECRET, authorization: `Bearer ${SECRET}`, "content-type": "application/json" }, body: J({ prefixes }) });
      }
    }
    await rest(`inquiries?email=like.*%40${DOMAIN}`, { method: "DELETE" });
    await rest(`inquiries?reference=eq.EC-ZZZZZ1`, { method: "DELETE" });
    await rest(`production_slots?note=eq.e2e%20test%20slot`, { method: "DELETE" });
    const left = (await rest(`inquiries?email=like.*%40${DOMAIN}&select=id`)).json?.length ?? -1;
    check("cleanup: every test row and file removed", left === 0 && ((await rest(`production_slots?note=eq.e2e%20test%20slot&select=id`)).json ?? [1]).length === 0);
  } catch (e) {
    check("cleanup: every test row and file removed", false, e.message);
  }
  b?.close();
  const passed = results.filter(Boolean).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  process.exit(passed === results.length ? 0 : 1);
}

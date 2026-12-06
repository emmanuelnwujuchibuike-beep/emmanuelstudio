// End-to-end check of the Brand Identity admin UI through a real (headless)
// Chrome, against a running server:
//
//   npm run build && npm start            (in another terminal)
//   npm run test:brand:e2e -- http://localhost:3000 ./tmp-screens
//
// Creates a TEMPORARY admin user, signs in through the real form, edits,
// uploads, saves and publishes, then restores the previous brand rows and
// deletes the user, uploaded file and test audit rows. Set CHROME_PATH if
// Chrome is not in the default Windows location. Note: the published test
// identity stays in the server's cache until the next publish or restart.
import { createClient } from "@supabase/supabase-js";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.argv[2] ?? "http://localhost:3000";
const outDir = process.argv[3] ?? ".";
process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL.trim();
const secret = process.env.SUPABASE_SECRET_KEY.trim();
mkdirSync(outDir, { recursive: true });
let uploadedPath = null;
const service = createClient(url, secret, { auth: { persistSession: false } });

const results = [];
const check = (name, pass, detail = "") => {
  results.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};
/** Deletes a temporary user; retries once and reports loudly if it fails. */
async function removeUser(service, id) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const { error } = await service.auth.admin.deleteUser(id);
    if (!error) return true;
    if (attempt === 2) console.error(`CLEANUP FAILED: could not delete temporary user ${id}: ${error.message}. Delete it in Authentication → Users.`);
    else await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- temp files for upload tests
const dir = mkdtempSync(join(tmpdir(), "brand-e2e-"));
const pngPath = join(dir, "logo.png");
writeFileSync(pngPath, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64"));
const txtPath = join(dir, "notes.txt");
writeFileSync(txtPath, "not an image");
const bigPath = join(dir, "huge.png");
writeFileSync(bigPath, Buffer.alloc(3 * 1024 * 1024)); // > 2 MB logo limit

// ---- snapshot + temp admin
const snapshot = (await service.from("brand_settings").select("*")).data ?? [];
const auditFloor = (await service.from("brand_settings_audit").select("id").order("id", { ascending: false }).limit(1)).data?.[0]?.id ?? 0;
const email = `brand-e2e-${randomUUID().slice(0, 8)}@example.com`;
const password = randomBytes(18).toString("base64url");
const { data: userData, error: userError } = await service.auth.admin.createUser({ email, password, email_confirm: true });
if (userError) throw userError;
const userId = userData.user.id;
await service.from("admin_users").insert({ user_id: userId, note: "temporary e2e" });

// ---- browser
const chrome = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const port = 9600 + Math.floor(Math.random() * 300);
const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, "--hide-scrollbars", `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`, "about:blank"], { stdio: "ignore" });
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const consoleErrors = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") consoleErrors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") consoleErrors.push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const waitFor = async (expr, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await ev(expr)) return true; await sleep(150); } return false; };
const viewport = (w, h) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
const shot = async (name, full = true) => {
  const h = full ? await ev("document.documentElement.scrollHeight") : undefined;
  const w = await ev("innerWidth");
  const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full, ...(full ? { clip: { x: 0, y: 0, width: w, height: h, scale: 1 } } : {}) });
  writeFileSync(join(outDir, name), Buffer.from(r.result.data, "base64"));
};
const typeInto = async (selector, text) => {
  await ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({block:"center"}); el.focus(); el.select?.(); return true})()`);
  await send("Input.insertText", { text });
  await ev(`document.querySelector(${JSON.stringify(selector)}).blur()`);
};
const click = (expr) => ev(`(()=>{const el=${expr}; el.scrollIntoView({block:"center"}); el.click(); return true})()`);
const byText = (tag, text) => `[...document.querySelectorAll(${JSON.stringify(tag)})].find(e=>e.textContent.trim()===${JSON.stringify(text)})`;
const fileInput = async (labelText, path) => {
  await ev(`(()=>{const l=[...document.querySelectorAll("label")].find(l=>l.textContent.trim()===${JSON.stringify(labelText)}); document.getElementById(l.htmlFor).setAttribute("data-e2e","target"); return true})()`);
  const doc = await send("DOM.getDocument", {});
  const q = await send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: '[data-e2e="target"]' });
  await send("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [path] });
  await ev(`document.querySelector('[data-e2e="target"]').removeAttribute("data-e2e")`);
};

try {
  await send("Runtime.enable"); await send("Page.enable"); await send("DOM.enable");
  await viewport(1440, 1000);

  // 1. Unauthenticated access is redirected
  await send("Page.navigate", { url: `${base}/admin/brand` });
  // Wait until the form is actually on screen: streamed content first lands in
  // a hidden container, and typing into that copy is silently lost.
  check("Auth: /admin/brand redirects signed-out visitors to sign-in", await waitFor(`location.pathname==="/admin/sign-in" && (()=>{const el=document.querySelector('input[type=password]'); return !!el && !el.closest('[hidden]') && el.getClientRects().length>0})()`));

  // 2. Sign in through the real form
  await typeInto('input[type=email]', email);
  await typeInto('input[type=password]', password);
  await click(byText("button", "Sign in"));
  const signedIn = await waitFor(`location.pathname==="/admin/brand" && !!document.querySelector('input[name=brand_name]')`, 20000);
  check(
    "Auth: admin signs in and lands on Brand identity",
    signedIn,
    signedIn ? "" : await ev(`location.pathname + " | " + (document.querySelector('[role=alert]')?.textContent ?? document.querySelector("main")?.textContent?.slice(0, 160) ?? "")`),
  );
  check("Security: credentials never appear in the URL", !(await ev("location.href")).includes("password"));
  await sleep(800);
  await shot("admin-brand-desktop.png");

  const titleBefore = /<title>([^<]*)<\/title>/.exec(await (await fetch(`${base}/`)).text())?.[1];

  // 3. Live preview updates while typing (nothing saved)
  await typeInto("input[name=brand_name]", "Aurora QA Studio");
  check("Preview: navigation preview updates instantly", await waitFor(`document.querySelector('[aria-label="Live brand preview"]').textContent.includes("Aurora QA Studio")`, 3000));
  await typeInto("input[name=tagline]", "Live preview tagline");
  await click(byText("button", "Homepage"));
  check("Preview: homepage preview shows the new tagline", await waitFor(`document.querySelector('[aria-label="Live brand preview"]').textContent.includes("Live preview tagline")`, 3000));
  await click(byText("button", "Footer"));
  check("Preview: footer preview renders", await waitFor(`document.querySelector('[aria-label="Live brand preview"]').textContent.includes("©")`, 3000));
  await click(byText("button", "Social"));
  check("Preview: social card shows brand title", await waitFor(`document.querySelector('[aria-label="Live brand preview"] article')?.textContent.includes("Aurora QA Studio")`, 3000));
  await click(byText("button", "Navigation"));

  // 4. Field validation (client)
  await typeInto("input[name=linkedin_url]", "https://example.com/not-linkedin");
  check("Validation: invalid LinkedIn URL is flagged", await waitFor(`document.body.textContent.includes("LinkedIn must be a linkedin.com address")`, 3000));
  await typeInto("input[name=linkedin_url]", "https://www.linkedin.com/in/aurora-qa");

  // 5. Upload validation + real upload with progress
  await fileInput("Main logo", txtPath);
  check("Upload: wrong file type rejected with a message", await waitFor(`document.body.textContent.includes("Unsupported file type")`, 5000));
  await fileInput("Main logo", bigPath);
  check("Upload: oversized file rejected with a message", await waitFor(`document.body.textContent.includes("File is too large")`, 5000));
  await fileInput("Main logo", pngPath);
  const uploaded = await waitFor(`!!document.querySelector('img[alt="Main logo preview"]')?.src.includes("/storage/v1/object/public/brand-assets/logo/")`, 20000);
  check("Upload: valid logo uploads to brand storage and previews", uploaded);
  uploadedPath = await ev(`decodeURIComponent(new URL(document.querySelector('img[alt="Main logo preview"]').src).pathname.split("/brand-assets/")[1] ?? "")`);
  check("Preview: uploaded logo appears in navigation preview", await waitFor(`!![...document.querySelectorAll('[aria-label="Live brand preview"] img')].find(i=>i.src.includes("brand-assets/logo/"))`, 3000));

  // 6. Save draft — public site unchanged
  await click(byText("button", "Save draft"));
  check("Draft: saved", await waitFor(`document.body.textContent.includes("Draft saved. The live site is unchanged.")`, 15000));
  const titleAfterDraft = /<title>([^<]*)<\/title>/.exec(await (await fetch(`${base}/`)).text())?.[1];
  check("Draft: public site unchanged until publish", !!titleBefore && titleAfterDraft === titleBefore, titleAfterDraft);

  // 7. Publish
  await click(byText("button", "Publish"));
  await waitFor(`!!${byText("button", "Publish now")}`, 5000);
  await click(byText("button", "Publish now"));
  check("Publish: success message shown", await waitFor(`document.body.textContent.includes("Published. The site now uses this identity.")`, 20000));

  // 8. Public site + metadata reflect the new brand
  let home = "";
  for (let i = 0; i < 10 && !home.includes("Aurora QA Studio"); i++) { home = await (await fetch(`${base}/`)).text(); await sleep(500); }
  // Part 04 hero: the brand name leads the eyebrow above the headline.
  check("Site: homepage hero shows the new brand name", /aria-labelledby="hero-title"[\s\S]*?Aurora QA Studio[\s\S]*?<h1/.test(home));
  check("Metadata: <title> uses the new brand", home.includes("<title>Aurora QA Studio — Live preview tagline</title>"));
  check("Metadata: og:site_name updated", home.includes('property="og:site_name" content="Aurora QA Studio"'));
  const og = await fetch(`${base}/opengraph-image`);
  check("Metadata: generated OG image still served", og.ok && og.headers.get("content-type") === "image/png");

  // 9. Mobile layout of the editor
  await viewport(390, 844);
  await send("Page.reload");
  await waitFor(`!!document.querySelector('input[name=brand_name]')`, 15000);
  await sleep(600);
  const overflow = await ev("document.documentElement.scrollWidth > innerWidth");
  check("Mobile: editor has no horizontal overflow at 390px", overflow === false);
  await shot("admin-brand-mobile-edit.png", false);
  await click(byText("button", "Preview"));
  check("Mobile: Preview tab shows the live preview", await waitFor(`getComputedStyle(document.querySelector('[aria-label="Live brand preview"]')).display!=="none"`, 3000));
  await shot("admin-brand-mobile-preview.png", false);

  check("Console: no client errors", consoleErrors.length === 0, consoleErrors.join(" | "));
} catch (e) {
  check("Unexpected error", false, String(e?.stack ?? e));
} finally {
  ws.close(); proc.kill();
  // cleanup: restore rows, remove uploads + audit rows + user
  if (uploadedPath) await service.storage.from("brand-assets").remove([uploadedPath]);
  await service.from("brand_settings").delete().not("id", "is", null);
  if (snapshot.length) await service.from("brand_settings").insert(snapshot);
  await service.from("brand_settings_audit").delete().gt("id", auditFloor);
  const userRemoved = await removeUser(service, userId);
  const failed = results.filter((r) => !r).length + (userRemoved ? 0 : 1);
  console.log(`\n${results.length - failed}/${results.length} UI checks passed. Temp admin, uploads and test rows removed.`);
  process.exit(failed ? 1 : 0);
}

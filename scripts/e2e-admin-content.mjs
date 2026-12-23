// Part 12 end-to-end check against a running production server and the site's
// database: every admin screen is closed to visitors, the new tables only show
// visitors what is published, drafts stay private (in the database and on the
// site), visitors can't write anything, and the sitemap lists only public pages.
//
//   npm run build && npm start              (in another terminal)
//   node scripts/e2e-admin-content.mjs http://localhost:3000
//
// It never touches published content. The only rows it writes are a draft
// project (slug e2e-draft-…) and a draft "footer" row when none exists; both are
// deleted at the end, pass or fail. Keys come from .env.local, never printed.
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
async function rest(path, { key = SECRET, method = "GET", body, prefer } = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", ...(prefer ? { prefer } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data };
}

const slug = `e2e-draft-${Date.now().toString(36)}`;
let footerCreated = false;
try {
  // ---- 1. Admin screens are closed to visitors ---------------------------------
  const { data: anyProject } = await rest("portfolio_projects?select=id&limit=1");
  const { data: anyOffering } = await rest("products?select=id&limit=1");
  const routes = [
    "/admin", "/admin/activity", "/admin/portfolio", `/admin/portfolio/${anyProject[0].id}`, `/admin/portfolio/${anyProject[0].id}/preview`,
    "/admin/products", `/admin/products/${anyOffering[0].id}`, "/admin/products/categories",
    "/admin/content/homepage", "/admin/content/homepage/preview", "/admin/content/navigation", "/admin/content/navigation/footer",
    "/admin/content/seo", "/admin/media",
  ];
  for (const route of routes) {
    const r = await fetch(base + route, { redirect: "manual" });
    const to = r.headers.get("location") ?? "";
    check(`signed out: ${route} sends to sign-in`, r.status >= 300 && r.status < 400 && to.includes("/admin/sign-in"), `${r.status} → ${to.replace(base, "")}`);
  }
  const signIn = await (await fetch(`${base}/admin/sign-in`)).text();
  check("admin pages are noindex", /<meta name="robots" content="noindex/.test(signIn));

  // ---- 2. Portfolio table: visitors read published rows only, write nothing -----
  const all = (await rest("portfolio_projects?select=slug,status")).data;
  const visible = (await rest("portfolio_projects?select=slug,status", { key: ANON })).data;
  check("visitors see every published project", visible.length === all.filter((p) => p.status === "published").length, `${visible.length}/${all.length}`);
  check("visitors see no drafts or archived projects", visible.every((p) => p.status === "published"));

  const created = await rest("portfolio_projects", {
    method: "POST", prefer: "return=representation",
    body: { slug, title: "E2E draft", description: "Test", kind: "Website", category: "websites", classification: "demonstration", status: "draft", cover: { type: "art", art: "storefront" } },
  });
  check("draft project created for the test", created.status === 201);
  const anonDraft = await rest(`portfolio_projects?slug=eq.${slug}&select=id`, { key: ANON });
  check("visitors can't read the draft", Array.isArray(anonDraft.data) && anonDraft.data.length === 0);
  // Unknown project addresses stream the not-found page (status 200 under
  // partial prerendering, as before Part 12): check its content, not the code.
  const page = await (await fetch(`${base}/work/${slug}`)).text();
  check("the draft's address shows the not-found page", /<title>Page not found/.test(page) && /name="robots" content="noindex/.test(page) && !page.includes("E2E draft"));
  const work = await (await fetch(`${base}/work`)).text();
  check("the Work page doesn't list the draft", !work.includes(slug));

  const anonInsert = await rest("portfolio_projects", { key: ANON, method: "POST", body: { slug: `${slug}-x`, title: "x", description: "x", kind: "x", category: "websites", classification: "demonstration" } });
  check("visitors can't add projects", anonInsert.status === 401 || anonInsert.status === 403, `${anonInsert.status}`);
  const anonUpdate = await rest(`portfolio_projects?slug=eq.rodo`, { key: ANON, method: "PATCH", prefer: "return=representation", body: { title: "hacked" } });
  check("visitors can't edit projects", Array.isArray(anonUpdate.data) ? anonUpdate.data.length === 0 : anonUpdate.status >= 400, `${anonUpdate.status}`);
  const anonDelete = await rest(`portfolio_projects?slug=eq.rodo`, { key: ANON, method: "DELETE", prefer: "return=representation" });
  check("visitors can't delete projects", Array.isArray(anonDelete.data) ? anonDelete.data.length === 0 : anonDelete.status >= 400, `${anonDelete.status}`);

  // ---- 3. Site content: drafts are private ------------------------------------
  const footerDraft = await rest("site_content?key=eq.footer&published=eq.false&select=key");
  if (footerDraft.data.length === 0) {
    const r = await rest("site_content", { method: "POST", body: { key: "footer", published: false, content: { columns: [{ title: "E2E", links: [{ label: "x", href: "/" }] }] } } });
    footerCreated = r.status === 201;
  }
  const anonContent = (await rest("site_content?select=key,published", { key: ANON })).data;
  check("visitors see no draft site content", anonContent.every((r) => r.published === true), `${anonContent.length} rows visible`);
  const anonContentWrite = await rest("site_content", { key: ANON, method: "POST", body: { key: "navigation", published: true, content: {} } });
  check("visitors can't write site content", anonContentWrite.status === 401 || anonContentWrite.status === 403, `${anonContentWrite.status}`);
  const footer = await (await fetch(`${base}/`)).text();
  check("the draft footer isn't on the site", !footer.includes(">E2E<"));

  // ---- 4. Activity log: admins only, written by the database alone ---------------
  const anonActivity = await rest("admin_activity?select=id", { key: ANON });
  check("visitors can't read the activity log", Array.isArray(anonActivity.data) && anonActivity.data.length === 0);
  const anonLog = await rest("admin_activity", { key: ANON, method: "POST", body: { entity: "x", action: "updated" } });
  check("nobody can write the activity log directly", anonLog.status === 401 || anonLog.status === 403, `${anonLog.status}`);

  // ---- 5. Media: visitors can't upload to the public bucket ----------------------
  const up = await fetch(`${SB}/storage/v1/object/portfolio-media/library/images/e2e.webp`, {
    method: "POST", headers: { apikey: ANON, authorization: `Bearer ${ANON}`, "content-type": "image/webp" }, body: new Uint8Array([1, 2, 3]),
  });
  check("visitors can't upload media", up.status >= 400, `${up.status}`);
  const privateList = await fetch(`${SB}/storage/v1/object/list/inquiry-uploads`, {
    method: "POST", headers: { apikey: ANON, authorization: `Bearer ${ANON}`, "content-type": "application/json" }, body: JSON.stringify({ prefix: "" }),
  });
  const listed = privateList.ok ? await privateList.json() : [];
  check("customer files stay private", !privateList.ok || listed.length === 0, `${privateList.status}`);

  // ---- 6. Sitemap and robots ---------------------------------------------------
  const sm = await fetch(`${base}/sitemap.xml`);
  const xml = await sm.text();
  check("sitemap.xml is served", sm.ok && xml.includes("<urlset"));
  check("sitemap lists projects, offerings and services", xml.includes("/work/rodo") && !/frenz/i.test(xml) && xml.includes("/products/website-development") && xml.includes("/services/"));
  check("sitemap leaves out admin, client, tracking and drafts", !/\/(admin|client|track|foundation)\b/.test(xml) && !xml.includes(slug));
  const robots = await (await fetch(`${base}/robots.txt`)).text();
  check("robots.txt points to the sitemap and keeps admin out", /Sitemap: .*sitemap\.xml/i.test(robots) && robots.includes("Disallow: /admin"));

  // ---- 7. The Work page comes from the database, in the kept order -------------
  for (const s of all.filter((p) => p.status === "published" && !/frenz/.test(p.slug)).map((p) => p.slug)) {
    const r = await fetch(`${base}/work/${s}`);
    check(`/work/${s} renders`, r.status === 200);
  }
  const order = [...work.matchAll(/href="\/work\/([a-z0-9-]+)"/g)].map((m) => m[1]).filter((s, i, a) => a.indexOf(s) === i);
  check("featured projects keep their order (rodo, then hushless), and none leads to Frenzsave", order.indexOf("rodo") >= 0 && order.indexOf("rodo") < order.indexOf("hushless") && !order.some((x) => /frenz/.test(x)), order.slice(0, 4).join(", "));
} finally {
  await rest(`portfolio_projects?slug=like.e2e-draft-*`, { method: "DELETE" });
  if (footerCreated) await rest("site_content?key=eq.footer&published=eq.false", { method: "DELETE" });
  const left = (await rest(`portfolio_projects?slug=like.e2e-draft-*&select=id`)).data;
  check("test rows removed", Array.isArray(left) && left.length === 0);
}

const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);

// Unit checks for live previews and case-study helpers (pure functions):
//   node --experimental-strip-types --no-warnings scripts/test-previews.mjs
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const { safePreviewUrl, framingAllowed, ourOrigins } = await import("../src/features/projects/preview.ts");
const { publicContent } = await import("../src/lib/public-content.ts");
const { deliverySpecs, isSubstantive, nextStep } = await import("../src/features/projects/case-study.ts");

let passed = 0;
const check = (name, fn) => {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
};

// ---- Unsafe or unapproved addresses are refused ----
for (const bad of [
  "javascript:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  "http://www.frenzsave.com/",
  "file:///C:/Windows",
  "https://evil.example/",
  "https://www.frenzsave.com.evil.example/",
  "https://user:pass@www.frenzsave.com/",
  "https://www.frenzsave.com:8443/",
  "  ",
  "not a url",
  null,
  `https://www.frenzsave.com/${"a".repeat(2100)}`,
]) check(`refuses ${String(bad).slice(0, 48)}`, () => assert.equal(safePreviewUrl(bad), null));
const HOSTS = ["www.approved.example"];
check("no site is approved right now", () => assert.equal(safePreviewUrl("https://www.frenzsave.com/"), null));
check("accepts an approved https address", () => assert.equal(safePreviewUrl("https://www.approved.example/", HOSTS)?.href, "https://www.approved.example/"));
check("host matching ignores case", () => assert.ok(safePreviewUrl("https://WWW.Approved.example/", HOSTS)));
check("drops a #fragment", () => assert.equal(safePreviewUrl("https://www.approved.example/#x", HOSTS)?.href, "https://www.approved.example/"));

// ---- Framing follows the site's own rules ----
const US = "https://www.emmanuelstudio.dev";
const today = "default-src 'self'; frame-ancestors 'self'; form-action 'self'";
const after = "default-src 'self'; frame-ancestors 'self' https://www.emmanuelstudio.dev https://emmanuelstudio.dev https://emmanuelstudio-one.vercel.app; form-action 'self'";
check("a site that frames only itself: blocked", () => assert.equal(framingAllowed({ xFrameOptions: "SAMEORIGIN", csp: today }, US), false));
check("a site that names the portfolio: allowed", () => assert.equal(framingAllowed({ xFrameOptions: "SAMEORIGIN", csp: after }, US), true));
check("…and still blocked for anyone else", () => assert.equal(framingAllowed({ xFrameOptions: "SAMEORIGIN", csp: after }, "https://evil.example"), false));
check("X-Frame-Options DENY with no CSP: blocked", () => assert.equal(framingAllowed({ xFrameOptions: "DENY", csp: null }, US), false));
check("X-Frame-Options SAMEORIGIN with no CSP: blocked", () => assert.equal(framingAllowed({ xFrameOptions: "sameorigin", csp: null }, US), false));
check("frame-ancestors 'none': blocked", () => assert.equal(framingAllowed({ xFrameOptions: null, csp: "frame-ancestors 'none'" }, US), false));
check("no rules at all: allowed", () => assert.equal(framingAllowed({ xFrameOptions: null, csp: "default-src 'self'" }, US), true));
check("wildcard subdomain", () => assert.equal(framingAllowed({ xFrameOptions: null, csp: "frame-ancestors https://*.emmanuelstudio.dev" }, US), true));
check("two policies: both must allow", () => assert.equal(framingAllowed({ xFrameOptions: null, csp: `${after}, frame-ancestors 'self'` }, US), false));

// ---- Our own addresses ----
check("our origins: canonical, its www twin, the Vercel alias", () =>
  assert.deepEqual(ourOrigins("https://emmanuelstudio.dev"), ["https://emmanuelstudio.dev", "https://www.emmanuelstudio.dev", "https://emmanuelstudio-one.vercel.app"]));
check("local development adds no twin", () => assert.ok(!ourOrigins("http://localhost:3000").some((o) => o.includes("www.localhost"))));

// ---- Case-study helpers ----
const video = (over) => ({ id: "w", label: "Widescreen", sources: [{ src: "a.av1.mp4", type: 'video/mp4; codecs="av01.0.08M.10"' }, { src: "a.hevc.mp4", type: 'video/mp4; codecs="hvc1.2.4.L120.B0"' }, { src: "a.mp4", type: "video/mp4" }], width: 1920, height: 1080, seconds: 45, fps: 30, ...over });
const specs = Object.fromEntries(deliverySpecs([video({})]).map((s) => [s.label, s.value]));
check("delivery details come from the files", () => {
  assert.equal(specs.Cut, "Widescreen (16:9)");
  assert.equal(specs.Resolution, "1920 × 1080");
  assert.equal(specs["Frame rate"], "30 fps");
  assert.equal(specs.Length, "45 seconds");
  assert.match(specs.Files, /AV1, HEVC, H\.264; each device/);
  assert.equal(Object.fromEntries(deliverySpecs([video({ sources: [{ src: "a.mp4", type: "video/mp4" }] })]).map((s) => [s.label, s.value])).Files, "MP4 (H.264)");
});
check("two cuts with different frame rates are told apart", () =>
  assert.equal(Object.fromEntries(deliverySpecs([video({ fps: 60 }), video({ label: "Vertical", width: 720, height: 1280, fps: 30 })]).map((s) => [s.label, s.value]))["Frame rate"], "Widescreen: 60 fps, Vertical: 30 fps"));
check("no frame rate known: none shown", () => assert.ok(!deliverySpecs([video({ fps: null })]).some((s) => s.label === "Frame rate")));
const story = (over) => ({ overview: "a", purpose: "b", direction: "c", contribution: "d", result: null, process: [{ title: "t", text: "x" }], gallery: [], ...over });
check("a full story is indexed", () => assert.equal(isSubstantive({ story: story({}) }), true));
check("a thin page is not", () => assert.equal(isSubstantive({ story: story({ purpose: null, direction: null, process: [] }) }), false));
check("no story is not", () => assert.equal(isSubstantive({ story: null }), false));
check("films lead to the commercial video service", () => assert.equal(nextStep({ category: "motion-graphics" }).href, "/products/commercial-video"));
check("websites lead to website development", () => assert.equal(nextStep({ category: "websites" }).href, "/products/website-development"));

// ---- Nothing public leads to Frenzsave ----
const saved = {
  projects: [
    { slug: "frenzsave", title: "Frenzsave", preview: { url: "https://www.frenzsave.com/", label: "frenzsave.com", embed: true } },
    { slug: "frenzsave-promo", title: "Frenzsave promo film", videos: [{ sources: [{ src: "/media/frenzsave-promo/film-1080.mp4" }] }] },
    { slug: "rodo", title: "Rodo restaurant", related_slugs: ["frenzsave-promo", "hushless"], cover: { type: "image", image: { src: "builtin:rodo-cover", alt: "A bowl" } } },
  ],
  product: { slug: "website-videos-promotion", name: "Website, three commercial videos and a week on FrenzSave", cover_key: "frenzsave-cover", summary: "Seven days of promotion to the FrenzSave audience.", amount: null, featured: true },
  hub: { content: { links: [{ id: "a", type: "website", url: "https://download.frenzsave.com/x", title: "Save" }, { id: "b", type: "project", slug: "frenzsave", title: "Mine" }, { id: "c", type: "website", url: "https://example.com/", title: "Kept" }] } },
  brand: { website_url: "https://frenzsave.com", primary_email: "hello@emmanuelstudio.dev", instagram_url: "https://instagram.com/emmanuel" },
};
check("projects and links that lead there go, everything else stays", () => {
  assert.deepEqual(publicContent(saved.projects), [{ ...saved.projects[2], related_slugs: ["hushless"] }]);
  assert.deepEqual(publicContent(saved.hub).content.links.map((l) => l.id), ["c"]);
  assert.deepEqual(publicContent(saved.brand), { ...saved.brand, website_url: null });
});
check("what is sold keeps its meaning without the name", () => {
  assert.deepEqual(publicContent(saved.product), { ...saved.product, name: "Website, three commercial videos and a week of promotion", cover_key: null, summary: "Seven days of promotion to our platform’s audience." });
});
check("the seeded catalogue reads cleanly", () => {
  for (const f of ["20261212120100_product_catalogue_seed", "20261212120200_frenzsave_promotion_data"]) {
    const strings = [...readFileSync(new URL(`../supabase/migrations/${f}.sql`, import.meta.url), "utf8").matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1].replace(/''/g, "'"));
    assert.ok(strings.some((x) => /frenzsave/i.test(x)));
    assert.doesNotMatch(JSON.stringify(publicContent(strings)), /frenz/i);
  }
});
check("the site's own code and files name it nowhere a visitor looks", () => {
  const files = readdirSync(new URL("../src", import.meta.url), { recursive: true, withFileTypes: true }).filter((e) => e.isFile());
  assert.deepEqual(files.filter((e) => /frenz/i.test(e.name)).map((e) => e.name), []);
  const naming = files.filter((e) => /\.tsx?$/.test(e.name) && e.name !== "public-content.ts").filter((e) => /frenz/i.test(readFileSync(`${e.parentPath}/${e.name}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")));
  assert.deepEqual(naming.map((e) => e.name), []);
  assert.ok(!existsSync(new URL("../public/media/frenzsave-promo", import.meta.url)));
  // the one client every public read uses carries the filter
  assert.match(readFileSync(new URL("../src/lib/supabase/server.ts", import.meta.url), "utf8"), /global: \{ fetch: publicFetch \}/);
});

console.log(`\n${passed} passed`);

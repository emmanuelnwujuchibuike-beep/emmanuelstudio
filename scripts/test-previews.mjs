// Unit checks for live previews and case-study helpers (pure functions):
//   node --experimental-strip-types --no-warnings scripts/test-previews.mjs
import assert from "node:assert/strict";

const { safePreviewUrl, framingAllowed, ourOrigins } = await import("../src/features/projects/preview.ts");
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
check("accepts the approved https address", () => assert.equal(safePreviewUrl("https://www.frenzsave.com/")?.href, "https://www.frenzsave.com/"));
check("host matching ignores case", () => assert.ok(safePreviewUrl("https://WWW.FrenzSave.com/")));
check("drops a #fragment", () => assert.equal(safePreviewUrl("https://www.frenzsave.com/#x")?.href, "https://www.frenzsave.com/"));

// ---- Framing follows the site's own rules ----
const US = "https://www.emmanuelstudio.dev";
const today = "default-src 'self'; frame-ancestors 'self'; form-action 'self'";
const after = "default-src 'self'; frame-ancestors 'self' https://www.emmanuelstudio.dev https://emmanuelstudio.dev https://emmanuelstudio-one.vercel.app; form-action 'self'";
check("FrenzSave today: blocked", () => assert.equal(framingAllowed({ xFrameOptions: "SAMEORIGIN", csp: today }, US), false));
check("FrenzSave after the change: allowed for the portfolio", () => assert.equal(framingAllowed({ xFrameOptions: "SAMEORIGIN", csp: after }, US), true));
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

console.log(`\n${passed} passed`);

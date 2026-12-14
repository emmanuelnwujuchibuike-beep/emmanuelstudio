// Link Hub rules without a browser or database: where each link goes, what is
// refused, WhatsApp/email/telephone formats, social hosts, browser handoff,
// scheduling and the stored-content schema.
//   npm run test:link-hub
import assert from "node:assert/strict";
import { destinationOf, detectInApp, detectOS, handoffHref, handoffLabel, isLive, nextScheduleChange, phoneDigits, safeHttps, whatsappUrl } from "../src/features/link-hub/destination";
import { defaultBrand } from "../src/features/branding/defaults";
import { defaultLinkHub } from "../src/features/link-hub/defaults";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { siInstagram, siTiktok, siWhatsapp, siX, siYoutube } from "simple-icons";
import { HubIcon } from "../src/features/link-hub/components/hub-icon";
import { hubFrom, resolveHub } from "../src/features/link-hub/resolve";
import { linkHubSchema } from "../src/features/link-hub/schema";

let passed = 0;
const test = (name: string, fn: () => void) => {
  try {
    fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (e) {
    console.log(`FAIL  ${name}\n      ${(e as Error).message}`);
    process.exitCode = 1;
  }
};
const site = new URL("https://www.emmanuelstudio.dev");
const link = (extra: object) => ({ id: "link-000001", type: "website", title: "Link", visible: true, featured: false, style: "solid", ...extra });

// ---- URL safety --------------------------------------------------------------
test("https addresses pass and come out unchanged", () => assert.equal(destinationOf({ type: "website", url: "https://example.com/a?b=1" }, site)?.href, "https://example.com/a?b=1"));
for (const bad of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html,<b>x</b>", "http://example.com", "https://user:pw@example.com", "https://localhost/x", "https://127.0.0.1/", "https://[::1]/", "https://intranet/", "vbscript:x", "//example.com", "  ", "https://a.local/"]) {
  test(`refused: ${bad.trim() || "(blank)"}`, () => assert.equal(safeHttps(bad), null));
}
test("custom links follow the same rule", () => assert.equal(destinationOf({ type: "custom", url: "javascript:alert(1)" }, site), null));
test("the shown destination is the real host and path", () => assert.equal(destinationOf({ type: "website", url: "https://www.example.com/shop/" }, site)?.shown, "example.com/shop"));

// ---- WhatsApp, email, telephone -------------------------------------------------
test("WhatsApp: international number to wa.me digits", () => assert.equal(whatsappUrl("+234 801 234 5678"), "https://wa.me/2348012345678"));
test("WhatsApp: message is URL-encoded", () => assert.equal(whatsappUrl("+44 7700 900123", "Hi, I saw your page & links?"), "https://wa.me/447700900123?text=Hi%2C%20I%20saw%20your%20page%20%26%20links%3F"));
test("WhatsApp: local or junk numbers refused", () => {
  assert.equal(whatsappUrl("0801 234 5678"), null);
  assert.equal(whatsappUrl("12345"), null);
  assert.equal(whatsappUrl("+1 (555) abc"), null);
});
test("phone digits: 8–15 digits, no leading 0", () => {
  assert.equal(phoneDigits("+1 (415) 555-0100"), "14155550100");
  assert.equal(phoneDigits("+0123456789"), null);
  assert.equal(phoneDigits("+1234567890123456"), null);
});
test("telephone link: tel:+digits", () => assert.equal(destinationOf({ type: "phone", phone: "+44 20 7946 0000" }, site)?.href, "tel:+442079460000"));
test("email link: mailto with encoded subject", () => assert.equal(destinationOf({ type: "email", email: "hello@emmanuelstudio.dev", subject: "Project & idea" }, site)?.href, "mailto:hello@emmanuelstudio.dev?subject=Project%20%26%20idea"));
test("email: header injection and junk refused", () => {
  assert.equal(destinationOf({ type: "email", email: "a@b.com?cc=evil@x.com" }, site), null);
  assert.equal(destinationOf({ type: "email", email: "not an email" }, site), null);
  assert.equal(destinationOf({ type: "email", email: "a@b.com\nBcc:x@y.z" }, site), null);
});

// ---- Social, products, projects -------------------------------------------------
test("social: address must be on the platform", () => {
  assert.ok(destinationOf({ type: "social", platform: "instagram", url: "https://www.instagram.com/someone" }, site));
  assert.ok(destinationOf({ type: "social", platform: "x", url: "https://twitter.com/someone" }, site));
  assert.ok(destinationOf({ type: "social", platform: "youtube", url: "https://youtu.be/abc" }, site));
  assert.equal(destinationOf({ type: "social", platform: "instagram", url: "https://evil.com/instagram.com" }, site), null);
  assert.equal(destinationOf({ type: "social", platform: "tiktok", url: "https://tiktok.com.evil.io/@a" }, site), null);
});
test("social 'other' accepts any safe https address", () => assert.ok(destinationOf({ type: "social", platform: "other", url: "https://mastodon.social/@a" }, site)));
test("product and project links point at the main site", () => {
  assert.equal(destinationOf({ type: "product", slug: "website-development" }, site)?.href, "https://www.emmanuelstudio.dev/products/website-development");
  assert.equal(destinationOf({ type: "project", slug: "frenzsave" }, site)?.href, "https://www.emmanuelstudio.dev/work/frenzsave");
  assert.equal(destinationOf({ type: "project", slug: "../admin" }, site), null);
});

// ---- Browser handoff -----------------------------------------------------------
const igIOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0.0";
const ttAndroid = "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0 Mobile Safari/537.36 trill_350000 BytedanceWebview/d8a21c6";
const fbAndroid = "Mozilla/5.0 (Linux; Android 13; SM-S911B; wv) AppleWebKit/537.36 Chrome/125 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/470.0.0.0;]";
const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
test("in-app browsers recognised", () => {
  assert.equal(detectInApp(igIOS), "instagram");
  assert.equal(detectInApp(ttAndroid), "tiktok");
  assert.equal(detectInApp(fbAndroid), "facebook");
  assert.equal(detectInApp(safari), null);
});
test("OS recognised (including iPadOS as desktop Safari)", () => {
  assert.equal(detectOS(igIOS), "ios");
  assert.equal(detectOS(ttAndroid), "android");
  assert.equal(detectOS("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5, "MacIntel"), "ios");
  assert.equal(detectOS("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "other");
});
test("Android handoff: Chrome intent to the real address, with that address as fallback", () => {
  const h = handoffHref("https://example.com/shop?x=1", "android")!;
  assert.equal(h, `intent://example.com/shop?x=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent("https://example.com/shop?x=1")};end`);
  assert.ok(!h.includes("linktree"));
});
test("iOS handoff: x-safari-https to the real address", () => assert.equal(handoffHref("https://example.com/a", "ios"), "x-safari-https://example.com/a"));
test("other devices: no scheme, menu help only", () => assert.equal(handoffHref("https://example.com", "other"), null));
test("handoff never accepts unsafe addresses", () => assert.equal(handoffHref("javascript:alert(1)", "android"), null));
test("handoff labels", () => assert.deepEqual([handoffLabel("ios"), handoffLabel("android"), handoffLabel("other")], ["Open in Safari", "Open in Chrome", "Open in browser"]));

// ---- Scheduling ----------------------------------------------------------------
const now = Date.parse("2026-12-12T12:00:00Z");
test("scheduling: before, during, after, switched off", () => {
  assert.equal(isLive({ visible: true, startsAt: "2026-12-13T00:00:00Z" }, now), false);
  assert.equal(isLive({ visible: true, startsAt: "2026-12-11T00:00:00Z", endsAt: "2026-12-14T00:00:00Z" }, now), true);
  assert.equal(isLive({ visible: true, endsAt: "2026-12-12T11:59:59Z" }, now), false);
  assert.equal(isLive({ visible: false }, now), false);
});
test("next scheduled change is found for the page cache", () =>
  assert.equal(nextScheduleChange([{ visible: true, startsAt: "2026-12-20T00:00:00Z" }, { visible: true, endsAt: "2026-12-15T00:00:00Z" }, { visible: false, startsAt: "2026-12-13T00:00:00Z" }], now), Date.parse("2026-12-15T00:00:00Z")));

// ---- Stored content ------------------------------------------------------------
const valid = {
  profile: { name: "Emmanuel Chris", title: "Digital technology consultant", showContact: false },
  socials: [{ platform: "instagram", url: "https://instagram.com/someone" }],
  sections: [{ id: "section-01", title: "Work" }],
  links: [
    link({ id: "link-000001", url: "https://www.emmanuelstudio.dev/work", featured: true, sectionId: "section-01" }),
    link({ id: "link-000002", type: "whatsapp", phone: "+234 801 234 5678", message: "Hello" }),
    link({ id: "link-000003", type: "email", email: "hello@emmanuelstudio.dev" }),
  ],
  appearance: { art: {}, focus: "right", accent: "champagne", overlay: "medium", linkStyle: "solid" },
};
test("schema: a valid hub passes", () => assert.ok(linkHubSchema.safeParse(valid).success));
const rejects = (name: string, mutate: (h: typeof valid) => unknown) =>
  test(`schema refuses ${name}`, () => assert.equal(linkHubSchema.safeParse(mutate(structuredClone(valid))).success, false));
rejects("a javascript: link", (h) => ({ ...h, links: [link({ url: "javascript:alert(1)" })] }));
rejects("an http link", (h) => ({ ...h, links: [link({ url: "http://example.com" })] }));
rejects("markup in a title", (h) => ({ ...h, links: [link({ url: "https://example.com", title: "<img src=x onerror=alert(1)>" })] }));
rejects("markup in the biography", (h) => ({ ...h, profile: { ...h.profile, bio: "<script>alert(1)</script>" } }));
rejects("two featured links", (h) => ({ ...h, links: [link({ id: "a-000001", url: "https://a.com", featured: true }), link({ id: "b-000001", url: "https://b.com", featured: true })] }));
rejects("duplicate ids", (h) => ({ ...h, links: [link({ url: "https://a.com" }), link({ url: "https://b.com" })] }));
rejects("a link in a missing section", (h) => ({ ...h, links: [link({ url: "https://a.com", sectionId: "nope-000001" })] }));
rejects("a social address on another site", (h) => ({ ...h, socials: [{ platform: "instagram", url: "https://evil.com" }] }));
rejects("a WhatsApp link without a full number", (h) => ({ ...h, links: [link({ type: "whatsapp", phone: "0801" })] }));
rejects("an end before the start", (h) => ({ ...h, links: [link({ url: "https://a.com", startsAt: "2026-12-20T00:00:00Z", endsAt: "2026-12-10T00:00:00Z" })] }));
rejects("an unknown accent colour", (h) => ({ ...h, appearance: { ...h.appearance, accent: "neon-green" } }));
rejects("a background that isn't a library reference", (h) => ({ ...h, appearance: { ...h.appearance, art: { desktop: "javascript:alert(1)" } } }));
rejects("extra unknown link types", (h) => ({ ...h, links: [link({ type: "download", url: "https://a.com/file.exe" })] }));

// ---- What the page shows (order, featured, hidden, scheduled, sections) ---------
const page = (links: object[], sections: object[] = []) => resolveHub(linkHubSchema.parse({ ...valid, sections, links }) as never, defaultBrand, now, (r) => r);
test("links keep the admin's order; the featured link comes out on its own", () => {
  const h = page([link({ id: "aaa-0001", url: "https://a.com", title: "A" }), link({ id: "bbb-0001", url: "https://b.com", title: "B", featured: true }), link({ id: "ccc-0001", url: "https://c.com", title: "C" })]);
  assert.equal(h.featured?.title, "B");
  assert.deepEqual(h.groups.flatMap((g) => g.links.map((l) => l.title)), ["A", "C"]);
});
test("reordering changes the page order", () => {
  const h = page([link({ id: "ccc-0001", url: "https://c.com", title: "C" }), link({ id: "aaa-0001", url: "https://a.com", title: "A" })]);
  assert.deepEqual(h.groups.flatMap((g) => g.links.map((l) => l.title)), ["C", "A"]);
});
test("switched-off and out-of-schedule links are not on the page", () => {
  const h = page([
    link({ id: "aaa-0001", url: "https://a.com", title: "Shown" }),
    link({ id: "bbb-0001", url: "https://b.com", title: "Off", visible: false }),
    link({ id: "ccc-0001", url: "https://c.com", title: "Later", startsAt: "2027-01-01T00:00:00Z" }),
    link({ id: "ddd-0001", url: "https://d.com", title: "Over", endsAt: "2026-12-01T00:00:00Z" }),
  ]);
  assert.deepEqual(h.groups.flatMap((g) => g.links.map((l) => l.title)), ["Shown"]);
});
test("sections group their links under a heading", () => {
  const h = page([link({ id: "aaa-0001", url: "https://a.com", title: "Loose" }), link({ id: "bbb-0001", url: "https://b.com", title: "In work", sectionId: "section-01" })], [{ id: "section-01", title: "Work" }]);
  assert.deepEqual(h.groups.map((g) => [g.title, g.links.map((l) => l.title)]), [[null, ["Loose"]], ["Work", ["In work"]]]);
});
test("every link on the page carries its real destination", () => {
  const h = page([link({ id: "aaa-0001", type: "whatsapp", phone: "+234 801 234 5678", title: "WhatsApp" }), link({ id: "bbb-0001", type: "phone", phone: "+44 20 7946 0000", title: "Call" })]);
  assert.deepEqual(h.groups[0]!.links.map((l) => l.href), ["https://wa.me/2348012345678", "tel:+442079460000"]);
});
test("profile picture: the Link Hub's own upload wins, then the brand photograph, then initials", () => {
  const withBrand = { ...defaultBrand, assets: { ...defaultBrand.assets, profileImage: "https://x.supabase.co/storage/v1/object/public/brand-assets/me.jpg" } };
  const base = linkHubSchema.parse(valid) as never;
  assert.equal(resolveHub(base, withBrand, now, (r) => r).profile.avatarUrl, "https://x.supabase.co/storage/v1/object/public/brand-assets/me.jpg");
  const own = linkHubSchema.parse({ ...valid, profile: { ...valid.profile, avatar: "storage:link-hub/me.webp" } }) as never;
  assert.equal(resolveHub(own, withBrand, now, (r) => (r.startsWith("storage:") ? "https://cdn.example/me.webp" : null)).profile.avatarUrl, "https://cdn.example/me.webp");
  const none = resolveHub(base, defaultBrand, now, () => null).profile;
  assert.deepEqual([none.avatarUrl, none.initials], [null, "EC"]);
});
test("contact details stay off the page unless switched on", () => {
  const off = resolveHub(linkHubSchema.parse({ ...valid, profile: { ...valid.profile, email: "a@b.com", phone: "+44 20 7946 0000", showContact: false } }) as never, defaultBrand, now, (r) => r);
  assert.deepEqual(off.contact, { email: null, phone: null });
});
test("an invalid stored hub falls back to the default, never to broken links", () => {
  const h = hubFrom({ links: [{ id: "x", type: "custom", url: "javascript:alert(1)" }] } as never, defaultBrand);
  assert.deepEqual(h, defaultLinkHub(defaultBrand));
});
test("the default hub invents nothing: no links, socials or numbers; Selected work is the one automatic item", () => {
  const h = defaultLinkHub({ ...defaultBrand, social: Object.fromEntries(Object.keys(defaultBrand.social).map((k) => [k, null])) as never, contact: { ...defaultBrand.contact, whatsapp: null, phone: null } });
  assert.equal(h.socials.length, 0);
  assert.equal(h.links.length, 0);
  assert.equal(h.maxLinks, 8);
  const r = resolveHub(h, defaultBrand, now, (x) => x);
  assert.equal(r.selectedWork?.title, "Start or view project");
  assert.equal(r.selectedWork?.href, "https://www.emmanuelstudio.dev/");
  assert.equal(r.selectedWork?.description, "Start a new project, or view websites, apps, products and films.");
  assert.equal(r.groups.reduce((n, g) => n + g.links.length, 0) + (r.featured ? 1 : 0), 0);
});
test("Selected work can be hidden or reworded", () => {
  assert.equal(resolveHub(linkHubSchema.parse({ ...valid, selectedWork: { visible: false } }) as never, defaultBrand, now, (r) => r).selectedWork, null);
  assert.equal(resolveHub(linkHubSchema.parse({ ...valid, selectedWork: { visible: true, description: "Films and sites." } }) as never, defaultBrand, now, (r) => r).selectedWork?.description, "Films and sites.");
  // A hub saved with the old default wording shows the new one.
  assert.equal(resolveHub(linkHubSchema.parse({ ...valid, selectedWork: { visible: true, description: "Explore selected websites, applications, products and films." } }) as never, defaultBrand, now, (r) => r).selectedWork?.description, "Start a new project, or view websites, apps, products and films.");
});
test("the link limit defaults to 8, refuses more links than it allows, and can be raised", () => {
  const many = Array.from({ length: 9 }, (_, i) => link({ id: `link-${String(i).padStart(6, "0")}`, url: `https://example.com/${i}` }));
  assert.equal(linkHubSchema.safeParse({ ...valid, sections: [], links: many }).success, false);
  assert.equal(linkHubSchema.safeParse({ ...valid, sections: [], links: many, maxLinks: 8 }).success, false);
  const raised = linkHubSchema.parse({ ...valid, sections: [], links: many, maxLinks: 12 });
  const r = resolveHub(raised as never, defaultBrand, now, (x) => x);
  assert.equal(r.maxLinks, 12);
  assert.equal(r.groups[0]!.links.length, 9);
  assert.equal(linkHubSchema.safeParse({ ...valid, maxLinks: 0 }).success, false);
});
test("the panel colour is one of the presets", () => {
  assert.equal(linkHubSchema.safeParse({ ...valid, appearance: { ...valid.appearance, panel: "carton" } }).success, true);
  assert.equal(linkHubSchema.safeParse({ ...valid, appearance: { ...valid.appearance, panel: "#fff" } }).success, false);
});

test("buttons show the platform's own icon, by type or by address", () => {
  const icon = (props: object) => renderToStaticMarkup(createElement(HubIcon, { type: "website", ...props } as never));
  assert.ok(icon({ type: "social", platform: "tiktok" }).includes(siTiktok.path));
  assert.ok(icon({ type: "whatsapp" }).includes(siWhatsapp.path));
  assert.ok(icon({ href: "https://www.tiktok.com/@someone" }).includes(siTiktok.path), "a Website link to TikTok shows TikTok");
  assert.ok(icon({ type: "custom", href: "https://instagram.com/someone" }).includes(siInstagram.path));
  assert.ok(icon({ href: "https://twitter.com/someone" }).includes(siX.path));
  assert.ok(icon({ href: "https://youtu.be/abc" }).includes(siYoutube.path));
  assert.ok(icon({ href: "https://wa.me/2348000000000" }).includes(siWhatsapp.path));
  assert.ok(!icon({ href: "https://www.tiktok.com/@someone", icon: "star" }).includes(siTiktok.path), "an icon the admin picked wins");
  assert.ok(!icon({ href: "https://example.com" }).includes(siTiktok.path));
});

console.log(`\n${passed} passed`);

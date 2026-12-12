// Part 03 end-to-end check: global navigation, mobile menu, page
// transitions, responsive layout, footer and accessibility, in real
// headless Chrome against a running production server.
//
//   npm run build && npm start              (in another terminal)
//   npm run test:nav -- http://localhost:3000 ./tmp-screens
//
// Optional: EXPECT_BRAND=populated when the published brand has a logo,
// contact details and social links (checks they render); default expects
// the built-in identity with no contact/social links (checks they're hidden).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { launchBrowser, sleep } from "./lib/cdp.mjs";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const outDir = process.argv[3] ?? ".";
const expectPopulated = process.env.EXPECT_BRAND === "populated";
mkdirSync(outDir, { recursive: true });

const results = [];
const check = (name, pass, detail = "") => {
  results.push(pass);
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};
const shot = (b, name, opts) => b.screenshot(join(outDir, name), opts);

const publicRoutes = [
  { path: "/", title: null },
  { path: "/work", title: "Work" },
  { path: "/products", title: "Products and packages" },
  { path: "/services", title: "Services" },
  { path: "/about", title: "About" },
  { path: "/contact", title: "Contact" },
  { path: "/privacy", title: "Privacy policy" },
  { path: "/terms", title: "Terms of service" },
];

const SEL = {
  header: "header.site-header",
  desktopNav: 'header.site-header nav[data-nav="desktop"]',
  menuButton: 'header.site-header button[aria-haspopup="dialog"]',
  dialog: "dialog.mobile-nav",
  footer: "body > footer, footer",
};

const noOverflow = `document.documentElement.scrollWidth <= window.innerWidth`;
const visible = (sel) =>
  `(()=>{const el=document.querySelector(${JSON.stringify(sel)}); if(!el) return false; const s=getComputedStyle(el); const r=el.getBoundingClientRect(); return s.display!=="none" && s.visibility!=="hidden" && r.width>0 && r.height>0})()`;

const b = await launchBrowser();
// Cumulative Layout Shift for every document, collected from the start.
await b.send("Page.addScriptToEvaluateOnNewDocument", {
  source: `window.__cls=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries()){if(!e.hadRecentInput)window.__cls+=e.value}}).observe({type:"layout-shift",buffered:true})}catch{}`,
});

try {
  // ------------------------------------------------------------ server-side
  const admin = await fetch(`${base}/admin/brand`, { redirect: "manual" });
  check("Admin: /admin/brand still redirects signed-out visitors (307 → sign-in)", admin.status === 307 && (admin.headers.get("location") ?? "").includes("/admin/sign-in"), `${admin.status}`);
  const signIn = await (await fetch(`${base}/admin/sign-in`)).text();
  check("Admin: admin pages do not render the public header/footer", !signIn.includes("site-header") && !signIn.includes('aria-label="Footer"'));

  // ------------------------------------------------- every public route
  await b.viewport(1440, 900);
  const brandName = await (async () => {
    await b.goto(`${base}/`);
    return b.ev(`document.querySelector('${SEL.header} a[aria-label$="— home"]').getAttribute("aria-label").replace(/^[A-Z]+, | — home$/g, "")`);
  })();
  for (const route of publicRoutes) {
    const res = await fetch(base + route.path);
    await b.goto(base + route.path);
    const info = await b.ev(`({
      title: document.title,
      h1: document.querySelectorAll("h1").length,
      main: !!document.querySelector("main#main-content"),
      header: !!document.querySelector("${SEL.header}"),
      footer: !!document.querySelector('footer nav[aria-label="Footer"]'),
      navLinks: document.querySelectorAll('${SEL.desktopNav} a').length,
      current: [...document.querySelectorAll('${SEL.desktopNav} a[aria-current="page"]')].map(a=>a.getAttribute("href")),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
      cls: window.__cls,
    })`);
    const expectedTitle = route.title ? `${route.title} — ${brandName}` : null;
    // The logo is the way home, so "/" has no nav link to mark.
    const activeOk = ["/", "/privacy", "/terms"].includes(route.path) ? info.current.length === 0 : info.current.length === 1 && info.current[0] === route.path;
    check(
      `Route ${route.path}: 200, one <h1>, header + main + footer, ${route.title ? "titled" : "home title"}`,
      res.status === 200 && info.h1 === 1 && info.main && info.header && info.footer && info.navLinks === 7 && (expectedTitle ? info.title === expectedTitle : info.title.includes(brandName)),
      `status ${res.status}, title "${info.title}", h1 ${info.h1}, links ${info.navLinks}`,
    );
    check(`Route ${route.path}: active nav state`, activeOk, `aria-current on ${JSON.stringify(info.current)}`);
    check(`Route ${route.path}: no layout shift on load (CLS < 0.01)`, info.cls < 0.01, `CLS ${info.cls.toFixed(4)}`);
  }

  // ------------------------------------------------------ brand + footer
  await b.goto(`${base}/`);
  const footer = await b.ev(`(()=>{const f=document.querySelector("footer"); return {
    text: f.textContent,
    year: f.textContent.match(/© (\\d{4})/)?.[1],
    empty: [...document.querySelectorAll("a")].filter(a=>{const h=a.getAttribute("href"); return !h || h==="#" || h==="mailto:" || h==="tel:" || h==="https://wa.me/"}).length,
    contact: !!f.querySelector("address"),
    socials: f.querySelectorAll('a[target="_blank"]').length,
    legal: [...f.querySelectorAll('a[href="/privacy"], a[href="/terms"]')].length,
  }})()`);
  check("Footer: brand name from the brand service", footer.text.includes(brandName));
  check("Footer: dynamic current year", footer.year === String(new Date().getUTCFullYear()), `© ${footer.year}`);
  check("Footer: privacy policy and terms links", footer.legal === 2);
  check("Links: no empty or broken href anywhere on the page", footer.empty === 0, `${footer.empty} found`);
  const headerLogo = await b.ev(`(()=>{const a=document.querySelector('${SEL.header} a[aria-label$="— home"]'); const img=a.querySelector("img"); return {img: img?.getAttribute("src") ?? null, text: a.textContent.trim()}})()`);
  if (expectPopulated) {
    check("Brand: header shows the uploaded logo", !!headerLogo.img && headerLogo.img.includes("/brand-assets/"), headerLogo.img ?? "none");
    check("Footer: contact block shown when contact details exist", footer.contact);
    check("Footer: social links shown when configured", footer.socials > 0, `${footer.socials}`);
  } else {
    check("Brand: header shows the brand initials", headerLogo.text === brandName.split(" ").map((word) => word[0]).join(""), headerLogo.text);
    // The default brand now carries the contact address (hello@emmanuelstudio.dev), so the block shows.
    check("Footer: contact block shows the default contact email", footer.contact && footer.text.includes("hello@emmanuelstudio.dev"));
    check("Footer: social block hidden when no profiles are set", footer.socials === 0);
  }

  // ------------------------------------------------------ desktop layout
  for (const [w, h] of [[1280, 800], [1440, 900], [1920, 1080], [1024, 768]]) {
    await b.viewport(w, h);
    await b.goto(`${base}/`);
    const layout = await b.ev(`(()=>{
      const logo=document.querySelector('${SEL.header} a[aria-label$="— home"]').getBoundingClientRect();
      const nav=document.querySelector('${SEL.desktopNav}').getBoundingClientRect();
      const cta=document.querySelector('${SEL.header} [data-cta]').getBoundingClientRect();
      const name=document.querySelector('${SEL.header} a[aria-label$="— home"] span span:last-child');
      return {gap1: nav.left-logo.right, gap2: cta.left-nav.right, clipped: name ? name.scrollWidth>name.clientWidth : false, headerH: document.querySelector('${SEL.header}').getBoundingClientRect().height}
    })()`);
    const desktop = await b.ev(visible(SEL.desktopNav));
    const menu = await b.ev(visible(SEL.menuButton));
    check(
      `Desktop ${w}px: full nav visible, no menu button, logo · links · CTA don't overlap`,
      desktop && !menu && layout.gap1 >= 16 && layout.gap2 >= 16 && !layout.clipped,
      `gaps ${Math.round(layout.gap1)}px / ${Math.round(layout.gap2)}px, header ${layout.headerH}px`,
    );
    check(`Desktop ${w}px: no horizontal overflow`, await b.ev(noOverflow));
    if (w !== 1024) await shot(b, `desktop-${w}-home.png`);
  }

  // Header stays transparent, with a clear blur once scrolled
  await b.viewport(1440, 900);
  await b.goto(`${base}/foundation`);
  const bgTop = await b.ev(`getComputedStyle(document.querySelector('${SEL.header}')).backgroundColor`);
  await b.ev(`window.scrollTo({top: 400, behavior: "instant"})`);
  const gotScrolled = await b.waitFor(`document.documentElement.hasAttribute("data-scrolled")`, 3000);
  await sleep(600);
  const bgScrolled = await b.ev(`getComputedStyle(document.querySelector('${SEL.header}')).backgroundColor`);
  const blur = await b.ev(`getComputedStyle(document.querySelector('${SEL.header}')).backdropFilter`);
  const sticky = await b.ev(`document.querySelector('${SEL.header}').getBoundingClientRect().top === 0`);
  check("Header: transparent at the top and when scrolled (clear blur only), stays sticky", /rgba\(0, 0, 0, 0\)|transparent/.test(bgTop) && gotScrolled && bgScrolled === bgTop && /blur/.test(blur) && sticky, `${bgTop} → ${bgScrolled}, ${blur}`);
  await shot(b, "desktop-1440-header-scrolled.png");

  // ------------------------------------------------------ keyboard (desktop)
  await b.goto(`${base}/`);
  await b.key("Tab");
  const first = await b.ev(`document.activeElement.textContent.trim()`);
  check("Keyboard: first Tab reaches the skip link", first === "Skip to content", first);
  await b.key("Tab");
  const second = await b.ev(`({label: document.activeElement.getAttribute("aria-label"), outline: getComputedStyle(document.activeElement).outlineStyle})`);
  check("Keyboard: then the brand/home link, with a visible focus ring", second.label.endsWith(`${brandName} — home`) && second.outline !== "none", JSON.stringify(second));
  const order = [];
  for (let i = 0; i < 9; i++) {
    await b.key("Tab");
    order.push(await b.ev(`document.activeElement.getAttribute("href")`));
  }
  check("Keyboard: nav links, the theme switch, then the CTA, in visual order", JSON.stringify(order) === JSON.stringify(["/work", "/products", "/services", "/hire", "/collaborate", "/about", "/contact", null, "/start-a-project"]), order.join(" "));
  // Back to "Work" and activate with Enter
  for (let i = 0; i < 8; i++) await b.key("Tab", { shift: true });
  await b.ev(`window.__spa = true`);
  await b.key("Enter");
  const viaKeyboard = await b.waitFor(`location.pathname === "/work"`, 5000);
  check("Keyboard: Enter on a nav link navigates (client-side, no reload)", viaKeyboard && (await b.ev(`window.__spa === true`)));

  // Skip link moves focus into main
  await b.goto(`${base}/work`);
  await b.key("Tab");
  await b.key("Enter");
  await sleep(300);
  check("Keyboard: skip link moves focus to the main content", await b.ev(`document.activeElement?.id === "main-content"`));

  // ------------------------------------------------------ page transitions
  const hookVT = `(()=>{window.__vt=[]; const o=document.startViewTransition?.bind(document); if(!o) return false; document.startViewTransition=(...a)=>{const t=o(...a); const r={start:performance.now()}; window.__vt.push(r); t.ready.then(()=>{r.anim=Math.max(0,...document.getAnimations().filter(a=>a.effect?.pseudoElement?.includes("view-transition")).map(a=>{const c=a.effect.getComputedTiming(); return c.endTime}))}).catch(()=>{}); t.finished.then(()=>{r.dur=performance.now()-r.start}); return t}; return true})()`;
  await b.goto(`${base}/`);
  const supported = await b.ev(hookVT);
  await b.ev(`window.__spa = true`);
  await b.click(`${SEL.desktopNav} a[href="/services"]`);
  await b.waitFor(`location.pathname === "/services"`, 5000);
  await b.waitFor(`window.__vt.length > 0 && window.__vt[0].dur !== undefined`, 3000);
  const vt = await b.ev(`({count: window.__vt.length, dur: window.__vt[0]?.dur, anim: window.__vt[0]?.anim, spa: window.__spa === true, h1: document.querySelector("h1")?.textContent})`);
  check("Transitions: navigation is client-side (no full page reload)", vt.spa);
  check("Transitions: a view transition runs on navigation", supported && vt.count >= 1 && vt.anim > 0, `${vt.count} transition(s), animation ${Math.round(vt.anim ?? 0)}ms`);
  check("Transitions: fast — animation ≤ 500ms, whole transition < 700ms", vt.anim <= 500 && (vt.dur ?? 9999) < 700, `animation ${Math.round(vt.anim ?? 0)}ms, total ${Math.round(vt.dur ?? 0)}ms`);
  check("Transitions: new page content present after transition", (vt.h1 ?? "").includes("build with you"), vt.h1); // Part 09 heading
  // Interactivity during the transition: the overlay must not eat clicks.
  const passThrough = await b.ev(`getComputedStyle(document.documentElement, "::view-transition").pointerEvents`);
  check("Transitions: overlay lets clicks through (pointer-events: none)", passThrough === "none", passThrough);

  await b.reducedMotion(true);
  await b.goto(`${base}/`);
  await b.ev(hookVT);
  await b.click(`${SEL.desktopNav} a[href="/about"]`);
  await b.waitFor(`location.pathname === "/about"`, 5000);
  await b.waitFor(`window.__vt.length > 0 && window.__vt[0].dur !== undefined`, 3000);
  const rm = await b.ev(`window.__vt[0]?.anim`);
  check("Reduced motion: page transition has no animation (0ms)", rm === 0, `${rm}ms`);

  // Same-page anchor links: instant under reduced motion…
  const anchorTest = async () => {
    await b.goto(`${base}/foundation`);
    await b.ev(`window.scrollTo({top: 0, behavior: "instant"})`);
    await b.click(`a[href="/foundation#forms"]`);
    await sleep(60);
    const early = await b.ev(`Math.round(document.getElementById("forms").getBoundingClientRect().top)`);
    await sleep(1200);
    return {
      early,
      final: await b.ev(`Math.round(document.getElementById("forms").getBoundingClientRect().top)`),
      hash: await b.ev(`location.hash`),
      focus: await b.ev(`document.activeElement?.id`),
      pad: await b.ev(`parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)`),
    };
  };
  const rmAnchor = await anchorTest();
  check("Reduced motion: anchor links jump instantly", Math.abs(rmAnchor.early - rmAnchor.pad) <= 2, JSON.stringify(rmAnchor));
  await b.reducedMotion(false);
  // …and glide otherwise, landing below the sticky header with focus moved.
  const anchor = await anchorTest();
  check(
    "Scroll: anchor links scroll smoothly, land below the sticky header, update the hash and move focus",
    anchor.early > anchor.pad + 50 && Math.abs(anchor.final - anchor.pad) <= 2 && anchor.hash === "#forms" && anchor.focus === "forms",
    JSON.stringify(anchor),
  );

  // Scroll restoration
  await b.goto(`${base}/foundation`);
  await b.ev(`window.scrollTo({top: 1200, behavior: "instant"})`);
  await sleep(200);
  await b.click(`${SEL.desktopNav} a[href="/work"]`);
  await b.waitFor(`location.pathname === "/work"`, 5000);
  await sleep(500);
  const topAfterNav = await b.ev(`window.scrollY`);
  await b.ev(`history.back()`);
  await b.waitFor(`location.pathname === "/foundation"`, 5000);
  await sleep(120);
  const restoredEarly = await b.ev(`window.scrollY`);
  await sleep(800);
  const restored = await b.ev(`window.scrollY`);
  check("Scroll: new page starts at the top", topAfterNav === 0, `${topAfterNav}px`);
  check("Scroll: Back restores the previous position instantly (no animated glide)", Math.abs(restored - 1200) <= 60 && Math.abs(restoredEarly - 1200) <= 60, `${restoredEarly}px after 120ms, ${restored}px settled (was 1200)`);

  // Back-to-top
  await b.ev(`window.scrollTo({top: 3000, behavior: "instant"})`);
  await b.waitFor(`document.documentElement.hasAttribute("data-scrolled-far")`, 3000);
  await sleep(600);
  check("Floating: back-to-top appears after scrolling", await b.ev(`getComputedStyle([...document.querySelectorAll("button")].find(b=>b.textContent.includes("Back to top"))).opacity === "1"`));
  await b.ev(`[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Back to top")).click()`);
  const backTop = await b.waitFor(`window.scrollY === 0`, 4000);
  check("Floating: back-to-top returns to the top and focuses main content", backTop && (await b.ev(`document.activeElement?.id === "main-content"`)));

  // ------------------------------------------------------ mobile + tablet
  for (const [w, h] of [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024]]) {
    await b.viewport(w, h);
    await b.goto(`${base}/`);
    const state = await b.ev(`({
      desktop: ${visible(SEL.desktopNav)},
      menu: ${visible(SEL.menuButton)},
      cta: ${visible(`${SEL.header} [data-cta=""]`)},
      hire: ${visible(`${SEL.header} [data-cta="hire"]`)},
      headerH: document.querySelector('${SEL.header}').getBoundingClientRect().height,
      clipped: (()=>{const n=document.querySelector('${SEL.header} a[aria-label$="— home"] span span:last-child'); return n ? n.scrollWidth>n.clientWidth : false})(),
      overflow: ${noOverflow},
    })`);
    check(
      `${w < 768 ? "Mobile" : "Tablet"} ${w}px: compact header — logo + Hire me + menu button${w >= 768 ? " + CTA" : ""}, no desktop links`,
      !state.desktop && state.menu && state.hire && (w >= 768 ? state.cta : !state.cta) && !state.clipped && state.headerH <= 72,
      JSON.stringify(state),
    );
    check(`${w < 768 ? "Mobile" : "Tablet"} ${w}px: no horizontal overflow (page)`, state.overflow);
    await shot(b, `${w < 768 ? "mobile" : "tablet"}-${w}-home.png`);

    // Open the menu
    await b.click(SEL.menuButton);
    const opened = await b.waitFor(`document.querySelector("${SEL.dialog}").open`, 2000);
    // The links arrive one after another: wait until the last has settled.
    await b.waitFor(`[...document.querySelectorAll("${SEL.dialog} nav li")].every((li) => getComputedStyle(li).opacity === "1")`, 3000);
    const menu = await b.ev(`({
      expanded: document.querySelector('${SEL.menuButton}').getAttribute("aria-expanded"),
      locked: getComputedStyle(document.documentElement).overflow === "hidden",
      focusInside: document.querySelector("${SEL.dialog}").contains(document.activeElement),
      focusLabel: document.activeElement.textContent.trim(),
      links: [...document.querySelectorAll("${SEL.dialog} nav a")].map(a=>({href:a.getAttribute("href"), h:a.getBoundingClientRect().height, vis: getComputedStyle(a.closest("li")).opacity})),
      cta: !!document.querySelector('${SEL.dialog} a[href="/start-a-project"]:not(nav a)'),
      overflow: (()=>{const d=document.querySelector("${SEL.dialog}"); return d.scrollWidth <= d.clientWidth})(),
      current: document.querySelector('${SEL.dialog} a[aria-current="page"]')?.getAttribute("href"),
    })`);
    check(
      `Mobile menu ${w}px: opens full screen, aria-expanded, background scroll locked, focus moved inside`,
      opened && menu.expanded === "true" && menu.locked && menu.focusInside && menu.focusLabel === "Close menu",
      JSON.stringify({ expanded: menu.expanded, locked: menu.locked, focus: menu.focusLabel }),
    );
    check(
      `Mobile menu ${w}px: all 9 links + CTA, large touch targets (≥ 44px), active page marked, no overflow`,
      menu.links.length === 9 && menu.links.every((l) => l.h >= 44 && l.vis === "1") && menu.cta && menu.current === "/" && menu.overflow,
      `${menu.links.map((l) => Math.round(l.h)).join("/")} vis ${menu.links.map((l) => l.vis).join("")} cta ${menu.cta} current ${menu.current} fits ${menu.overflow}`,
    );
    if ([320, 390].includes(w)) await shot(b, `mobile-${w}-menu-open.png`);

    // Focus is trapped inside the dialog
    let trapped = true;
    for (let i = 0; i < 14; i++) {
      await b.key("Tab");
      if (!(await b.ev(`document.querySelector("${SEL.dialog}").contains(document.activeElement) || document.activeElement === document.body`))) trapped = false;
    }
    check(`Mobile menu ${w}px: Tab cycles inside the menu (focus trapped)`, trapped);

    // Escape closes, restores scroll and focus
    await b.key("Escape");
    await sleep(400);
    const closed = await b.ev(`({open: document.querySelector("${SEL.dialog}").open, expanded: document.querySelector('${SEL.menuButton}').getAttribute("aria-expanded"), locked: getComputedStyle(document.documentElement).overflow === "hidden", focusBack: document.activeElement === document.querySelector('${SEL.menuButton}')})`);
    check(`Mobile menu ${w}px: Escape closes it, unlocks scrolling and returns focus to the menu button`, !closed.open && closed.expanded === "false" && !closed.locked && closed.focusBack, JSON.stringify(closed));
  }

  // Navigate from the mobile menu
  await b.viewport(390, 844);
  await b.goto(`${base}/`);
  await b.ev(`window.__spa = true`);
  await b.click(SEL.menuButton);
  await b.waitFor(`document.querySelector("${SEL.dialog}").open`, 2000);
  await sleep(500);
  await b.click(`${SEL.dialog} nav a[href="/products"]`);
  const navOk = await b.waitFor(`location.pathname === "/products"`, 5000);
  await sleep(500);
  const after = await b.ev(`({open: document.querySelector("${SEL.dialog}").open, locked: getComputedStyle(document.documentElement).overflow === "hidden", spa: window.__spa === true, y: window.scrollY})`);
  check("Mobile menu: choosing a link navigates (client-side), closes the menu and unlocks scrolling", navOk && !after.open && !after.locked && after.spa, JSON.stringify(after));
  await shot(b, "mobile-390-products.png");

  // Keyboard-only use of the mobile menu
  await b.goto(`${base}/`);
  await b.ev(`document.querySelector('${SEL.menuButton}').focus()`);
  await b.key("Enter");
  await b.waitFor(`document.querySelector("${SEL.dialog}").open`, 2000);
  await sleep(500);
  // Close button → logo? Order: logo, close, links. Find "About" by tabbing.
  let reached = false;
  for (let i = 0; i < 10 && !reached; i++) {
    await b.key("Tab");
    reached = await b.ev(`document.activeElement.getAttribute("href") === "/about"`);
  }
  if (reached) await b.key("Enter");
  const kbNav = reached && (await b.waitFor(`location.pathname === "/about" && !document.querySelector("${SEL.dialog}").open`, 5000));
  check("Mobile menu: fully usable with the keyboard alone (open, Tab to a link, Enter)", kbNav);

  // Safe areas (iPhone notch / home indicator), if this Chrome can emulate them
  await b.viewport(390, 844);
  const sa = await b.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 47, topMax: 47, bottom: 34, bottomMax: 34, left: 0, leftMax: 0, right: 0, rightMax: 0 } });
  if (sa.error) {
    check("Safe area: emulation not supported by this Chrome — skipped", true, sa.error.message);
  } else {
    await b.goto(`${base}/contact`);
    const pads = await b.ev(`({
      header: getComputedStyle(document.querySelector('${SEL.header}')).paddingTop,
      footer: getComputedStyle(document.querySelector("footer > div")).paddingBottom,
    })`);
    await b.click(SEL.menuButton);
    await b.waitFor(`document.querySelector("${SEL.dialog}").open`, 2000);
    await sleep(600);
    const dialogPad = await b.ev(`({top: getComputedStyle(document.querySelector("${SEL.dialog} > div:last-child")).paddingTop, bottom: getComputedStyle(document.querySelector("${SEL.dialog} > div:last-child")).paddingBottom})`);
    await shot(b, "mobile-390-safe-area-menu.png");
    await b.key("Escape");
    check(
      "Safe area: header, menu and footer clear the notch (47px) and home indicator (34px)",
      pads.header === "47px" && parseFloat(pads.footer) >= 34 && dialogPad.top === "47px" && parseFloat(dialogPad.bottom) >= 34,
      JSON.stringify({ ...pads, menu: dialogPad }),
    );
    await b.send("Emulation.setSafeAreaInsetsOverride", { insets: {} });
  }

  // Footer screenshots
  await b.viewport(390, 844);
  await b.goto(`${base}/`);
  await b.ev(`document.querySelector("footer").scrollIntoView({behavior:"instant"})`);
  await sleep(300);
  await shot(b, "mobile-390-footer.png");
  await b.viewport(1440, 900);
  await b.goto(`${base}/`);
  await b.ev(`document.querySelector("footer").scrollIntoView({behavior:"instant", block:"end"})`);
  await sleep(300);
  await shot(b, "desktop-1440-footer.png");
  await b.goto(`${base}/contact`);
  await shot(b, "desktop-1440-contact.png");

  // Known upstream notice: React Three Fiber 9.x (latest stable) still
  // constructs THREE.Clock, which three r183+ flags as deprecated. Harmless;
  // tracked in BUILD_REPORT open issues until R3F switches to THREE.Timer.
  const errors = b.consoleErrors.filter((e) => !/Download the React DevTools/.test(e) && !/THREE\.Clock: This module has been deprecated/.test(e));
  check("Console: no errors, warnings or hydration problems across the whole run", errors.length === 0, errors.slice(0, 5).join(" | "));
} catch (error) {
  check("Unexpected error", false, String(error?.stack ?? error));
} finally {
  b.close();
  const failed = results.filter((r) => !r).length;
  console.log(`\n${results.length - failed}/${results.length} navigation checks passed.`);
  process.exit(failed ? 1 : 0);
}

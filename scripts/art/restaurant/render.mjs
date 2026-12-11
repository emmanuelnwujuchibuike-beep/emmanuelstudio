// Renders the picture of Rodo's website home page. Needs a running site.
//   node scripts/art/restaurant/render.mjs <folder of renders> http://localhost:3000
// The film and its cover come from the shared renderer:
//   node scripts/art/hushless/render.mjs restaurant <folder> 28        (every frame)
//   node scripts/art/hushless/render.mjs restaurant <folder> 28 cover  (cover.jpg)
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { launchBrowser } from "../../lib/cdp.mjs";

const [dir, base] = process.argv.slice(2);
const here = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const b = await launchBrowser();
const open = async (width, height) => {
  await b.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await b.goto(`${base}/work`);
  await b.ev("document.fonts.ready.then(() => 1)");
  await b.ev(here("./brand.js") + ";0");
  await b.ev(`document.documentElement.style.cssText = "overflow:hidden!important;scrollbar-gutter:auto!important"; document.body.style.overflow = "hidden"; 0`);
};
const capture = async (format) => Buffer.from((await b.send("Page.captureScreenshot", { format })).result.data, "base64");
const uri = async (n) => `data:image/webp;base64,${(await sharp(`${dir}/${n}.png`).trim({ background: "#00000000", threshold: 4 }).webp({ quality: 92 }).toBuffer()).toString("base64")}`;
const pics = { bowl: await uri("bowl"), pepper: await uri("pepper") };

// ---- The website's home page ----
await open(1800, 1200);
await b.ev(`(async () => {
  const { C, draw, logo, at } = brand;
  const svg = (w, h, inner, css) => '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" style="position:absolute;overflow:visible;' + css + '">' + inner + '</svg>';
  document.body.innerHTML = '<div style="position:fixed;inset:0;background:' + C.green + ';color:' + C.cream + ';font-family:var(--font-sans);overflow:hidden">'
    + svg(1800, 1200, '<circle cx="1330" cy="640" r="520" fill="' + C.chili + '"/>', 'left:0;top:0')
    + '<img src="${pics.bowl}" style="position:absolute;width:1000px;left:830px;top:260px;filter:drop-shadow(0 60px 50px rgb(0 0 0/.45))">'
    + '<img src="${pics.pepper}" style="position:absolute;width:180px;left:1540px;top:900px;rotate:24deg;filter:drop-shadow(0 24px 18px rgb(0 0 0/.45))">'
    + svg(300, 200, logo(120, 82, 96, C.cream), 'left:208px;top:118px')
    + '<div style="position:absolute;right:215px;top:144px;display:flex;gap:56px;font-size:27px;align-items:center"><span>Menu</span><span>Visit</span><span>Catering</span><span style="padding:20px 38px;border-radius:99px;background:' + C.cream + ';color:' + C.green + ';font-weight:600">Book a table</span></div>'
    + '<div style="position:absolute;left:214px;top:395px;font-family:var(--font-heading);font-weight:700;font-size:168px;line-height:.95;letter-spacing:-.045em">Dinner<br>with a<br>kick</div>'
    + '<div style="position:absolute;left:220px;top:905px;width:370px;font-size:30px;line-height:1.45;color:#e2d9c8">Smoky rice, suya off the grill, and peppers that mean it.</div>'
    + svg(200, 200, at(100, 100, 0.95, draw.pepper(C.cream, 1, { fill: C.saffron, w: 8 })), 'left:600px;top:890px')
    + svg(300, 80, at(150, 40, 1, draw.wave(C.saffron)), 'left:190px;top:1025px')
    + '</div>';
  await Promise.all([...document.images].map((i) => i.decode()));
})().then(() => 1)`);
await sharp(await capture("png")).webp({ quality: 85 }).toFile(`${dir}/site.webp`);
await b.close();

// Sets the boutique renders and the owner's garment photos into the two
// demonstration interfaces. Needs a running site, for its fonts.
//   node scripts/art/clothing-previews.mjs <folder of renders and cut-outs> <folder of photos> http://localhost:3000
import { readdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { launchBrowser, sleep } from "../lib/cdp.mjs";

const [dir, photos, base] = process.argv.slice(2);
const uri = (file) => `data:image/${file.endsWith("png") ? "png" : "jpeg"};base64,${readFileSync(file).toString("base64")}`;
const pic = (n) => uri(`${dir}/${n}.png`);
const photo = (id) => uri(`${photos}/${readdirSync(photos).find((f) => f.startsWith(id))}`);
const [hoodie, flame, trousers, face, polo] = ["5214f7d7", "6a604019", "2dda62ce", "e13a78b7", "19e8a115"].map(photo);

const css = `
html{overflow:hidden!important;scrollbar-gutter:auto!important}
#art *{box-sizing:border-box;margin:0}
#art{position:fixed;inset:0;z-index:99999;overflow:hidden;font-family:var(--font-sans);line-height:1.2}
#art .h{font-family:var(--font-heading);letter-spacing:-.04em}
#art .abs,#art img.abs{position:absolute;max-width:none}
#art .tile{position:relative;overflow:hidden;background:#d8d5d0}
#art .tile img{width:100%;height:100%;object-fit:cover}`;

const store = `<div style="position:absolute;inset:0;color:#110e0c">
  <img class="abs" src="${pic("wall")}" style="inset:0;width:1800px;height:1200px;object-fit:cover">
  <div class="abs" style="left:0;right:0;top:130px;padding:0 150px 0 214px;display:flex;justify-content:space-between;font-size:27px">
    <span style="display:flex;gap:56px"><b style="font-weight:600">New in</b><span>Tops</span><span>Bottoms</span><span>Outerwear</span></span>
    <span style="display:flex;gap:56px"><span>Search</span><span>Bag</span></span>
  </div>
  <div class="abs h" style="left:204px;top:330px;font-size:200px;font-weight:700;line-height:.94">Wear it<br>loud</div>
  <div class="abs" style="left:214px;top:800px;width:560px;font-size:29px;line-height:1.45">Black cotton, cut wide, with a print that starts at the shoulder and never sits still.</div>
  <div class="abs" style="left:214px;bottom:140px;display:flex;align-items:center;gap:18px;font-size:27px">
    ${["S", "M", "L", "XL"].map((s) => `<span style="display:grid;place-items:center;width:78px;height:78px;border-radius:99px;border:2px solid #110e0c;${s === "M" ? "background:#110e0c;color:#fff" : ""}">${s}</span>`).join("")}
    <span style="margin-left:18px;padding:0 48px;height:78px;display:grid;place-items:center;border-radius:99px;background:#c8381e;color:#fff;font-weight:600">Add to bag</span>
  </div></div>`;

const phone = (x, y, rot, inner) => `<div class="abs" style="left:${x}px;top:${y}px;width:500px;height:1060px;border-radius:76px;background:#0c0c10;padding:15px;transform:rotate(${rot}deg);box-shadow:0 60px 110px rgb(0 0 0/.55),0 8px 24px rgb(0 0 0/.35),inset 0 0 0 2px #4a4a52">
  <div style="position:relative;width:100%;height:100%;border-radius:62px;overflow:hidden;background:#f4f2ee;color:#121216">${inner}
    <div class="abs" style="left:50%;top:18px;width:126px;height:36px;margin-left:-63px;border-radius:99px;background:#0c0c10"></div></div></div>`;
const tile = (src, pos = "50% 50%") => `<div class="tile" style="height:262px;border-radius:26px"><img src="${src}" style="object-position:${pos}"></div>`;
const app = `<div style="position:absolute;inset:0;background:#222">
  <img class="abs" src="${pic("rail")}" style="left:-420px;top:-90px;width:2640px;height:1485px;filter:blur(7px) brightness(.82)">
  ${phone(935, 100, 7, `<div class="h abs" style="left:38px;top:88px;font-size:50px;font-weight:700">Wardrobe</div>
    <div class="abs" style="left:22px;right:22px;top:172px;display:grid;grid-template-columns:1fr 1fr;gap:14px">
    ${tile(hoodie)}${tile(flame)}${tile(trousers, "50% 20%")}${tile(face, "50% 40%")}${tile(polo)}<div class="tile" style="height:262px;border-radius:26px;background:#e2dfd9;display:grid;place-items:center;font-size:74px;font-weight:300;color:#77736d">+</div></div>`)}
  ${phone(390, 70, -5, `<div class="abs" style="inset:0;background:linear-gradient(#e9e6e1,#cfcac3)"></div>
    <div class="h abs" style="left:40px;top:92px;font-size:56px;font-weight:700;line-height:1">Friday’s<br>outfit</div>
    <img class="abs" src="${pic("trousers")}" style="width:318px;left:78px;top:430px;filter:drop-shadow(0 22px 18px rgb(30 20 10/.4))">
    <img class="abs" src="${pic("flame")}" style="width:432px;left:19px;top:216px;filter:drop-shadow(0 20px 14px rgb(30 20 10/.45))">
    <div class="abs" style="left:24px;right:24px;bottom:32px;height:86px;border-radius:99px;background:#c8381e;color:#fff;display:grid;place-items:center;font-size:28px;font-weight:600">Wear this</div>`)}
</div>`;

const b = await launchBrowser();
await b.send("Emulation.setDeviceMetricsOverride", { width: 1800, height: 1200, deviceScaleFactor: 1, mobile: false });
for (const [name, html] of [["clothing-store", store], ["outfit-planner", app]]) {
  await b.goto(`${base}/work`);
  await b.ev(`(() => { const a = document.createElement("div"); a.id = "art"; a.innerHTML = ${JSON.stringify(`<style>${css}</style>${html}`)}; document.body.append(a); })()`);
  await b.ev(`document.fonts.ready.then(() => Promise.all([...document.querySelectorAll("#art img")].map((i) => i.decode()))).then(() => 1)`);
  await sleep(800);
  const { result } = await b.send("Page.captureScreenshot", { format: "png" });
  await sharp(Buffer.from(result.data, "base64")).webp({ quality: 84 }).toFile(`src/features/projects/media/${name}.webp`);
}
await b.close();
await sharp(`${dir}/rail.png`).removeAlpha().webp({ quality: 86 }).toFile("src/features/projects/media/clothing-campaign.webp");

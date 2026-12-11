// Writes the restaurant's printed art (bag, cup, mural, sign) as pictures.
//   node scripts/art/restaurant/print.mjs <out folder> http://localhost:3000
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { launchBrowser } from "../../lib/cdp.mjs";

const [out, base] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await launchBrowser();
await b.goto(`${base}/work`);
await b.ev("document.fonts.ready.then(() => 1)");
await b.ev(readFileSync(new URL("./brand.js", import.meta.url), "utf8") + ";0");
await b.ev(`document.body.innerHTML = '<div id="p"></div>'; document.documentElement.style.cssText = "overflow:hidden!important;scrollbar-gutter:auto!important;background:transparent!important"; document.body.style.cssText = "background:transparent!important;overflow:hidden"; 0`);
await b.send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
for (const [name, [width, height]] of Object.entries(await b.ev("brand.sizes"))) {
  await b.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await b.ev(`document.getElementById("p").innerHTML = brand.print("${name}"); 0`);
  const { result } = await b.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${out}/${name}.png`, Buffer.from(result.data, "base64"));
}
await b.close();

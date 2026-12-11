// Shrinks the rendered wall pictures for the hero.   node scripts/art/wall/tiles.mjs <folder> [prefix]
import sharp from "sharp";
const [dir, prefix = ""] = process.argv.slice(2);
for (const n of ["globe", "send", "robot", "laptop", "photo", "phone", "rocket"]) {
  const file = `${dir}/${prefix}${n}.png`;
  const { width: w } = await sharp(file).metadata();
  const cut = Math.round(w * 0.03);
  const { size } = await sharp(file).extract({ left: cut, top: cut, width: w - cut * 2, height: w - cut * 2 }).resize(480).modulate({ brightness: 1.12, saturation: 1.1 }).webp({ quality: n === "photo" ? 82 : 70, effort: 6, smartSubsample: true }).toFile(`src/features/home/hero/wall/${n}.webp`);
  console.log(n, (size / 1024).toFixed(1), "KB");
}

// Three of the owner's FrenzSave wallpapers, cropped square.
for (const [n, left, top, side] of [["glass", 40, 10, 861], ["screen", 70, 400, 860], ["city", 0, 260, 1000]]) {
  const { size } = await sharp(`${dir}/${n}.jpg`).extract({ left, top, width: side, height: side }).resize(480).webp({ quality: 74, effort: 6 }).toFile(`src/features/home/hero/wall/${n}.webp`);
  console.log(n, (size / 1024).toFixed(1), "KB");
}

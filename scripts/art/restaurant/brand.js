// Rodo, an invented restaurant: its logo and cartoon drawings, as SVG.
// Runs in the browser (window.brand).
(() => {
  const C = { green: "#12332a", chili: "#d63f2a", cream: "#f7eedd", saffron: "#f2a73b", ink: "#1a1512" };
  const family = getComputedStyle(document.querySelector("h1")).fontFamily;
  const pen = document.createElement("canvas").getContext("2d");
  const width = (s, size, weight = 800) => { pen.font = `${weight} ${size}px ${family}`; return pen.measureText(s).width; };

  // One pen, one weight. `k` from 0 to 1 draws the line on.
  const stroke = (d, c, w = 7, k = 1) => (k <= 0 ? "" : `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${k < 1 ? `pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="${1 - k}"` : ""}/>`);
  const dots = (pts, r, c, k = 1) => (k < 0.7 ? "" : pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(""));
  const at = (x, y, s, inner, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${inner}</g>`;

  const BODY = "M-58 -66 C-40 -92 40 -92 60 -64 C80 -34 64 14 42 54 C22 92 -6 122 -50 136 C-38 108 -42 86 -50 54 C-64 8 -80 -34 -58 -66Z";
  const draw = {
    pepper: (c, k = 1, { fill = "none", step = 0, w = 7 } = {}) => `<path d="${BODY}" fill="${fill}" opacity="${k}"/>` + stroke(BODY, c, w, k) + stroke("M-58 -66 Q-30 -52 -22 -70 Q0 -50 20 -70 Q34 -52 60 -64 M0 -86 C-6 -106 6 -124 30 -126", c, w, k) +
      dots([[-24, -22], [26, -22]], 8, c, k) + stroke("M-16 4 Q2 24 20 4", c, w, k) +
      stroke(`M-66 6 Q-108 ${0 - step * 12} -118 ${-40 - step * 14}`, c, w, k) + stroke(`M64 8 Q104 22 ${110} ${56 + step * 10}`, c, w, k) +
      stroke(`M-40 92 L${-58 + step * 26} 158 h-22`, c, w, k) + stroke(`M22 84 L${36 - step * 26} 158 h22`, c, w, k),
    face: (c, k = 1, w = 8) => dots([[-30, 0], [30, 0]], 9, c, k) + stroke("M-22 26 Q0 50 22 26", c, w, k),
    onion: (c, k = 1) => stroke("M0 -110 C8 -70 92 -56 90 10 C88 70 40 88 0 88 C-40 88 -88 70 -90 10 C-92 -56 -8 -70 0 -110", c, 7, k) + stroke("M-46 -24 Q-62 24 -34 66", c, 5, k) + stroke("M46 -24 Q62 24 34 66", c, 5, k) + dots([[-18, 14], [18, 14]], 7, c, k) + stroke("M-12 36 Q0 48 12 36", c, 6, k) + stroke("M-40 84 l-8 46 h-18 M40 84 l8 46 h18", c, 7, k),
    tomato: (c, k = 1) => stroke("M0 -62 C60 -92 108 -44 100 12 C94 66 50 88 0 86 C-50 88 -94 66 -100 12 C-108 -44 -60 -92 0 -62Z", c, 7, k) + stroke("M0 -62 L-30 -86 M0 -62 L4 -98 M0 -62 L34 -84", c, 7, k) + dots([[-30, -4], [30, -4]], 8, c, k) + stroke("M-20 22 Q0 44 20 22", c, 7, k) + stroke("M-100 10 q-34 10 -40 48 M100 10 q36 -8 44 -46 M-34 82 l-10 52 h-20 M34 82 l10 52 h20", c, 7, k),
    bowl: (c, k = 1) => stroke("M-130 0 H130 C126 70 80 104 40 106 H-40 C-80 104 -126 70 -130 0Z", c, 7, k) + stroke("M-108 -2 C-100 -50 -60 -56 -40 -74 C-10 -96 30 -84 50 -66 C86 -62 106 -40 110 -2", c, 7, k) + stroke("M-40 -110 q18 -20 0 -40 t0 -40 M20 -116 q18 -20 0 -40 t0 -40", c, 7, k) + dots([[-30, 40], [30, 40]], 8, c, k) + stroke("M-18 60 Q0 78 18 60", c, 7, k),
    spoon: (c, k = 1) => stroke("M0 -20 C34 -30 40 -96 0 -110 C-40 -96 -34 -30 0 -20 L0 130", c, 8, k),
    star: (c, k = 1) => stroke("M0 -30 L0 30 M-30 0 L30 0 M-20 -20 L20 20 M20 -20 L-20 20", c, 6, k),
    wave: (c, k = 1) => stroke("M-120 0 q20 -34 40 0 t40 0 t40 0 t40 0 t40 0 t40 0", c, 7, k),
    flame: (c, k = 1) => stroke("M0 70 C-50 66 -62 18 -34 -18 C-30 0 -20 4 -14 2 C-26 -40 4 -62 10 -92 C22 -54 62 -30 54 26 C48 58 26 70 0 70Z", c, 7, k),
  };
  /** The wordmark, over a chili bent into a smile. x is its centre. */
  const logo = (x, y, size, c, k = 1, red = C.chili) => {
    const u = size / 100;
    return `<text x="${x}" y="${y}" text-anchor="middle" font-family='${family}' font-weight="800" font-size="${size}" letter-spacing="${size * -0.03}" fill="${c}">Rodo</text>` +
      (k > 0 ? at(x, y + 10 * u, u, `<g transform="scale(${k} 1)"><path d="M-84 6 C-52 40 34 54 78 10 C86 2 98 8 94 20 C70 62 -46 66 -84 6Z" fill="${red}"/><path d="M86 8 C90 -2 98 -8 110 -8" fill="none" stroke="${red === C.chili ? "#4f9a52" : C.saffron}" stroke-width="9" stroke-linecap="round"/></g>`) : "");
  };
  const text = (s, x, y, size, c, { weight = 800, anchor = "start", tracking = -0.035 } = {}) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family='${family}' font-weight="${weight}" font-size="${size}" letter-spacing="${size * tracking}" fill="${c}">${s}</text>`;

  // ---- Print: the flat art that Blender wraps round things ----
  const print = {
    mural: [3000, 900, at(260, 520, 2.1, draw.pepper(C.cream, 1, { fill: C.chili })) + at(690, 560, 1.7, draw.onion(C.cream)) + at(1180, 600, 2.2, draw.bowl(C.saffron)) + at(1660, 540, 1.8, draw.tomato(C.cream)) + at(2020, 500, 1.7, draw.spoon(C.cream), 14) + at(2340, 520, 2.1, draw.pepper(C.cream, 1, { fill: C.saffron, step: 1 }), 6) + at(2750, 560, 2, draw.flame(C.saffron)) +
      [[480, 180], [930, 210], [1440, 190], [1860, 200], [2540, 170]].map(([x, y], i) => at(x, y, 1, i % 2 ? draw.star(C.chili) : draw.wave(C.chili))).join("")],
    bag: [800, 1000, `<rect width="800" height="1000" fill="#b98a58"/>` + logo(400, 270, 220, C.green) + text("Pepper kitchen", 400, 480, 46, C.green, { weight: 500, anchor: "middle", tracking: 0 }) + at(405, 735, 1.4, draw.pepper(C.green, 1, { fill: C.chili, w: 6 }))],
    cup: [1600, 600, `<rect width="1600" height="600" fill="${C.green}"/>` + [0, 1, 2, 3].map((i) => at(200 + i * 400, 310, 1.35, [draw.pepper(C.cream, 1, { fill: C.chili }), draw.onion(C.cream), draw.pepper(C.cream, 1, { fill: C.saffron, step: 1 }), draw.tomato(C.cream)][i])).join("")],
    sign: [1400, 600, logo(700, 330, 340, C.cream)],
    box: [800, 800, `<rect width="800" height="800" fill="${C.chili}"/>` + logo(400, 410, 220, C.cream, 1, C.green) + [...Array(9)].map((_, i) => at(60 + (i % 3) * 340, 110 + Math.floor(i / 3) * 600, 0.6, draw.star(C.saffron))).join("")],
  };
  window.brand = { C, draw, logo, text, at, stroke, width, family, print: (n) => { const [w, h, inner] = print[n]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="position:fixed;left:0;top:0">${inner}</svg>`; }, sizes: Object.fromEntries(Object.entries(print).map(([k, [w, h]]) => [k, [w, h]])) };
})();

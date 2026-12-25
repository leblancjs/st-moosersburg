// @ts-nocheck -- The drawings are tables of badly placed points. Types would only encourage them.
/* A sketch artist with no training and a dying pen. Every drawing is a list of points that
   gets misdrawn on purpose. Two slightly different takes alternate, like a cheap flipbook. */
const INK = '#111';
const rng = s => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647) * 2 - 1;
const f1 = n => Math.round(n * 10) / 10;
function curve(p) {
  let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`; }
  return d;
}
function pen(seed, frame) {
  const A = rng(seed * 7919 + 17), B = rng(seed * 104729 + frame * 6151 + 5);
  const jit = ([x, y], j = 2.4) => [x + A() * j + B() * .9, y + A() * j + B() * .9];
  const P = {
    A, jit,
    /* An open or closed line. Closed ones never quite meet, and get gone over twice. */
    line(pts, { w = 3.4, j = 2.4, fill, close, dbl = 1, hard } = {}) {
      const path = q => hard ? 'M' + q.map(p => p.map(f1).join(' ')).join('L') : curve(q);
      const q = pts.map(p => jit(p, j)); let out = '';
      if (close) { if (fill) out += `<path d="${path([...q, q[0]])}Z" fill="${fill}"/>`; q.push(jit(q[0], j + 1.5), [q[0][0] + (q[1][0] - q[0][0]) * .3 + A() * 3, q[0][1] + (q[1][1] - q[0][1]) * .3 + A() * 3]); }
      out += `<path d="${path(q)}" fill="none" stroke="${INK}" stroke-width="${f1(w + A() * .6)}"/>`;
      if (dbl) out += `<path d="${path(q.map(p => jit(p, j * .9 + .6)))}" fill="none" stroke="${INK}" stroke-width="${f1(w * .42)}"/>`;
      return out;
    },
    shape: (pts, o) => P.line(pts, { close: 1, fill: '#fff', ...o }),
    ring(x, y, rx, ry = rx, o = {}) { const n = 8, a0 = A() * 3; return P.shape(Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 6.283; return [x + Math.cos(a) * rx * (1 + A() * .07), y + Math.sin(a) * ry * (1 + A() * .07)]; }), { j: Math.min(1.6, rx * .08), ...o }); },
    blob: (x, y, rx, ry = rx) => P.ring(x, y, rx, ry, { fill: INK, w: 2, dbl: 0 }),
    /* Shading that does not respect the lines. */
    hatch(x, y, w, h, n = 7, o = {}) { const q = []; for (let i = 0; i <= n; i++) q.push([x + w * i / n + (i % 2 ? h * .25 : 0), i % 2 ? y : y + h]); return P.line(q, { w: 1.9, j: 3, dbl: 0, hard: 1, ...o }); },
    cloud(x, y, rx, ry, n = 11) { const q = []; for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * 6.283, k = i % 2 ? 1.13 : .93; q.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return P.shape(q, { j: 2 }); },
    curl(x, y, r) { return P.line(Array.from({ length: 11 }, (_, i) => [x + Math.cos(i * 1.1) * r * (1 - i / 12), y + Math.sin(i * 1.1) * r * (1 - i / 12)]), { w: 2.2, j: .8, dbl: 0 }); },
    say: (t, x, y, s = 17, r = 0, a = 'middle') => `<text x="${f1(x + B() * .6)}" y="${f1(y + B() * .6)}" font-size="${s}" text-anchor="${a}" transform="rotate(${r} ${x} ${y})" font-family="'Patrick Hand',cursive" fill="${INK}">${t}</text>`,
    arrow(x1, y1, x2, y2) { const a = Math.atan2(y2 - y1, x2 - x1), h = 9; return P.line([[x1, y1], [(x1 + x2) / 2 + 5, (y1 + y2) / 2 - 5], [x2, y2]], { w: 2.2, dbl: 0, j: 1 }) + P.line([[x2 - Math.cos(a - .6) * h, y2 - Math.sin(a - .6) * h], [x2, y2], [x2 - Math.cos(a + .6) * h, y2 - Math.sin(a + .6) * h]], { w: 2.2, dbl: 0, j: .8, hard: 1 }); },
  };
  return P;
}

/* ---------- heads. Each one says where the rest goes, roughly. ---------- */
const HEADS = {
  potato: { p: [[94, 92], [126, 84], [154, 96], [160, 128], [172, 164], [178, 204], [160, 234], [122, 244], [82, 236], [62, 206], [68, 166], [84, 128]], e: [[100, 126, 17], [147, 122, 21]], n: [98, 192, 146, 188], m: [121, 220, 34], a: [100, 94, 146, 92], t: [124, 88, 34], ear: [82, 116, 162, 112], neck: 236 },
  long: { p: [[102, 78], [136, 74], [150, 92], [148, 136], [156, 186], [164, 226], [150, 254], [120, 262], [88, 254], [76, 226], [88, 182], [92, 134], [92, 96]], e: [[106, 110, 15], [139, 104, 19]], n: [102, 222, 140, 218], m: [121, 242, 26], a: [104, 82, 138, 78], t: [120, 78, 28], ear: [90, 102, 152, 96], neck: 256 },
  wide: { p: [[98, 104], [126, 98], [154, 106], [184, 132], [212, 176], [208, 220], [172, 246], [120, 252], [66, 246], [30, 218], [30, 172], [62, 130]], e: [[112, 160, 7], [131, 158, 9]], n: [114, 176, 130, 175], m: [122, 192, 11], a: [96, 106, 152, 106], t: [124, 104, 36], ear: [70, 126, 180, 126], neck: 250 },
  brick: { p: [[78, 94], [122, 88], [168, 92], [172, 140], [170, 190], [174, 234], [122, 240], [72, 236], [74, 188], [72, 138]], e: [[98, 134, 15], [146, 134, 15]], n: [104, 188, 140, 188], m: [122, 216, 36], a: [90, 94, 152, 92], t: [122, 92, 46], ear: [74, 116, 172, 112], neck: 238, hard: 1 },
  side: { p: [[132, 82], [164, 84], [182, 108], [180, 146], [154, 168], [128, 178], [112, 206], [84, 234], [46, 238], [22, 214], [26, 186], [54, 172], [80, 144], [104, 104]], e: [[118, 118, 19], [147, 108, 14]], n: [40, 204, 62, 212], m: [84, 216, 26], a: [142, 86, 168, 88], t: [152, 82, 28], ear: [176, 108, 184, 118], neck: 180, side: 1 },
  egg: { p: [[122, 44], [150, 60], [168, 104], [172, 156], [164, 206], [142, 238], [118, 242], [92, 236], [72, 204], [68, 150], [76, 98], [96, 58]], e: [[98, 168, 19], [145, 164, 22]], n: [112, 204, 130, 203], m: [122, 222, 17], a: [92, 74, 150, 72], t: [122, 50, 28], ear: [72, 142, 168, 138], neck: 240 },
};
const ANT = {
  palm: [[0, 0], [-22, -10], [-46, -14], [-66, -34], [-78, -62], [-66, -54], [-62, -80], [-50, -56], [-42, -86], [-32, -56], [-20, -80], [-18, -48], [-8, -26], [4, -8]],
  mitten: [[0, 0], [-16, -16], [-36, -20], [-52, -36], [-46, -44], [-34, -40], [-52, -64], [-46, -72], [-34, -60], [-38, -84], [-28, -86], [-22, -62], [-14, -80], [-6, -76], [-10, -48], [2, -36], [6, -10]],
  sad: [[0, 0], [-24, -6], [-50, 4], [-72, 26], [-70, 8], [-88, 10], [-74, -6], [-90, -14], [-68, -20], [-48, -20], [-24, -20], [2, -10]],
};
function antler(P, type, x, y, s, k = 1) {
  const at = q => q.map(([a, b]) => [x + a * s * k, y + b * k]);
  if (type === 'twig') return P.line(at([[0, 0], [-10, -26], [-30, -48], [-34, -76]]), { w: 4 }) + P.line(at([[-14, -32], [-38, -34], [-52, -50]]), { w: 3.4 }) + P.line(at([[-24, -44], [-16, -62], [-18, -78]]), { w: 3 });
  if (type === 'fork') return P.line(at([[-4, 2], [-20, -40], [-26, -56]]), { w: 4.6 }) + P.line(at([[-46, -86], [-42, -58], [-26, -54], [-10, -62], [-10, -92]]), { w: 3.6 }) + P.line(at([[-27, -56], [-29, -90]]), { w: 3.2 });
  if (type === 'stub') return P.shape(at([[-10, 4], [-14, -18], [-4, -26], [6, -16], [8, 2]]));
  if (type === 'wifi') return P.line(at([[0, 0], [-16, -26]]), { w: 4 }) + [16, 30, 45].map(r => P.line(at([[-16 - r * .95, -34 - r * .35], [-16 - r * .5, -34 - r * .88], [-16 + r * .3, -34 - r * .95]]), { w: 3.6 })).join('') + P.blob(x - 17 * s * k, y - 34 * k, 5);
  if (type === 'none') return '';
  return P.shape(at(ANT[type]), { hard: type === 'palm' }) + (type === 'mitten' ? '' : P.hatch(x - (s > 0 ? 54 : -14) * k, y - 40 * k, 38 * k, 18 * k, 6));
}

function eyes(P, kind, [L, R]) {
  const both = f => f(...L, 0) + f(...R, 1), brow = (x, y, r, tilt, w = 5) => P.line([[x - r - 4, y - r - 7 + tilt], [x, y - r - 10], [x + r + 4, y - r - 7 - tilt]], { w, dbl: 1 });
  const bag = (x, y, r) => P.line([[x - r * .8, y + r + 4], [x, y + r + 8], [x + r * .8, y + r + 3]], { w: 1.8, dbl: 0 });
  const lid = (x, y, r, at) => P.ring(x, y, r) + `<g class="pup">${P.blob(x + r * at[0], y + r * at[1], r * .3)}</g>` + P.shape([[x - r - 2, y - r * .1], [x - r * .6, y - r * 1.08], [x + r * .6, y - r * 1.08], [x + r + 2, y - r * .1]], { w: 3.6, j: 1.4 });
  return ({
    dead: () => both((x, y, r) => P.ring(x, y, r) + P.blob(x, y + 1, 2.6) + bag(x, y, r) + bag(x, y + 4, r * .8)),
    wired: () => both((x, y, r, i) => { r *= 1.35; return P.ring(x, y, r) + P.blob(x + (i ? 3 : -2), y, 2.4) + [[-1, -.3], [1, .2], [-.6, .8], [.5, -.85]].map(([a, b]) => P.line([[x + a * r * .95, y + b * r * .95], [x + a * r * .7, y + b * r * .5], [x + a * r * .45, y + b * r * .55]], { w: 1.4, dbl: 0, j: 1.6 })).join('') + bag(x, y, r); }),
    wonky: () => both((x, y, r, i) => P.ring(x, y, r * (i ? 1.15 : .9)) + P.blob(x + r * (i ? .5 : -.45), y + r * (i ? .35 : -.4), r * .26)),
    judge: () => both((x, y, r, i) => lid(x, y, r, [.52, .35]) + brow(x, y, r, i ? 6 : -5)),
    cry: () => both((x, y, r) => P.ring(x, y, r * 1.1) + P.blob(x, y + 2, r * .55) + `<circle cx="${x - r * .25}" cy="${y - r * .2}" r="${r * .2}" fill="#fff"/>` + `<g class="tears">${P.line([[x - r * .5, y + r], [x - r * .6, y + r + 26], [x - r * .4, y + r + 60]], { w: 2.2 }) + P.line([[x + r * .4, y + r], [x + r * .5, y + r + 30], [x + r * .3, y + r + 66]], { w: 2.2 })}</g>` + brow(x, y, r, x === L[0] ? 9 : -9, 3.4)),
    sleep: () => both((x, y, r) => P.line([[x - r, y], [x, y + r * .7], [x + r, y - 1]], { w: 4 }) + [-.6, 0, .6].map(k => P.line([[x + k * r, y + r * .5], [x + k * r * 1.3, y + r * .95]], { w: 2, dbl: 0 })).join('')),
    angry: () => both((x, y, r, i) => lid(x, y, r, [i ? -.2 : .2, .4]) + brow(x, y, r - 7, i ? 9 : -9, 9)),
    load: () => both((x, y, r) => { r *= 1.15; return P.ring(x, y, r) + `<g class="load">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${f1(x + Math.cos(i * .785) * r * .58)}" cy="${f1(y + Math.sin(i * .785) * r * .58)}" r="${f1(r * .13)}" fill="${INK}" fill-opacity="${.12 + i * .125}"/>`).join('')}</g>`; }),
    swirl: () => both((x, y, r, i) => P.ring(x, y, r * 1.15) + P.curl(x, y, r * (i ? .85 : .95))),
    baby: () => both((x, y, r) => P.ring(x, y, r * 1.2) + P.blob(x, y, r * .85) + `<circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .28}" fill="#fff"/><circle cx="${x + r * .3}" cy="${y + r * .25}" r="${r * .13}" fill="#fff"/>`),
    dots: () => both((x, y) => P.blob(x, y, 4)),
  })[kind]();
}
const teeth = (P, x, y, w, h, n) => P.shape([[x - w, y - h * .6], [x, y - h * .3], [x + w, y - h * .7], [x + w * .92, y + h * .7], [x, y + h], [x - w * .9, y + h * .75]], { j: 2 }) + P.line([[x - w * .95, y], [x, y + h * .32], [x + w * .95, y]], { w: 2.4, dbl: 0 }) + Array.from({ length: n }, (_, i) => { const a = x - w + (i + 1) * w * 2 / (n + 1); return P.line([[a, y - h * .5], [a + 1, y + h * .8]], { w: 2, dbl: 0, j: 1.5 }); }).join('');
const MOUTHS = {
  flat: (P, x, y, w) => P.line([[x - w, y + 1], [x - w * .2, y - 1], [x + w, y + 2]], { w: 4 }),
  tiny: (P, x, y) => P.line([[x - 7, y], [x + 6, y - 1]], { w: 4 }),
  teeth: (P, x, y, w) => teeth(P, x, y, w, 12, 6),
  human: (P, x, y, w) => teeth(P, x, y + 3, w * 1.15, 17, 8) + P.line([[x - w * 1.35, y - 8], [x - w * 1.2, y + 2]], { w: 3 }) + P.line([[x + w * 1.35, y - 10], [x + w * 1.2, y + 2]], { w: 3 }),
  scream: (P, x, y, w) => `<g class="jaw">${P.ring(x, y + 16, w * .9, 32, { fill: INK })}${P.shape([[x - w * .6, y - 8], [x, y - 12], [x + w * .6, y - 8], [x + w * .5, y + 1], [x, y + 2], [x - w * .5, y + 1]], { w: 2 })}${P.ring(x, y + 36, w * .45, 9, { w: 2 })}</g>`,
  wobble: (P, x, y, w) => P.line([[x - w, y + 5], [x - w * .6, y - 5], [x - w * .2, y + 5], [x + w * .2, y - 5], [x + w * .6, y + 5], [x + w, y - 4]], { w: 3.6, j: 1.6 }),
  lips: (P, x, y, w) => P.shape([[x - w * .8, y], [x - w * .3, y - 9], [x, y - 4], [x + w * .3, y - 9], [x + w * .8, y - 1], [x + w * .3, y + 11], [x - w * .3, y + 11]]) + P.line([[x - w * .8, y], [x, y + 2], [x + w * .8, y - 1]], { w: 2.6 }) + P.hatch(x - w * .4, y + 3, w * .7, 7, 6),
  drool: (P, x, y, w) => P.line([[x - w, y - 4], [x, y + 6], [x + w, y - 6]], { w: 4 }) + `<g class="tears">${P.line([[x + w * .7, y], [x + w * .72, y + 26], [x + w * .6, y + 34], [x + w * .5, y + 25], [x + w * .55, y + 2]], { w: 2.2, dbl: 0 })}</g>`,
  smug: (P, x, y, w) => P.line([[x - w * .8, y + 3], [x, y + 7], [x + w * .7, y - 2], [x + w * 1.1, y - 15]], { w: 4 }) + P.line([[x + w * .95, y - 17], [x + w * 1.3, y - 13]], { w: 3, dbl: 0 }),
  dummy: (P, x, y) => P.ring(x, y, 17, 9) + P.ring(x, y + 12, 9, 9, { fill: 'none' }),
};
const HATS = {
  crown: (P, x, y, w) => P.shape([[x - w, y + 8], [x - w - 6, y - 32], [x - w * .5, y - 12], [x - 2, y - 42], [x + w * .45, y - 12], [x + w + 7, y - 36], [x + w, y + 6]], { hard: 1 }) + P.ring(x, y - 6, 5) + P.line([[x - w, y], [x + w, y - 1]], { w: 2 }),
  wig: (P, x, y, w) => P.cloud(x - w - 10, y + 44, 17, 22, 7) + P.cloud(x + w + 12, y + 42, 17, 24, 7) + P.cloud(x, y - 10, w + 22, 34, 11) + P.curl(x - 20, y - 12, 12) + P.curl(x + 14, y - 18, 13) + P.curl(x + 34, y - 2, 9) + P.curl(x - w - 10, y + 44, 9) + P.curl(x + w + 12, y + 42, 9),
  tower: (P, x, y, w) => P.cloud(x, y - 2, w + 16, 22, 9) + P.cloud(x + 4, y - 32, w + 5, 22, 9) + P.cloud(x - 2, y - 60, w - 6, 18, 8) + P.curl(x - 18, y - 2, 11) + P.curl(x + 18, y - 32, 12) + P.curl(x - 6, y - 58, 9) + P.line([[x + 16, y - 72], [x + 28, y - 84]], { w: 2 }),
  bicorne: (P, x, y, w) => P.shape([[x - w - 26, y + 14], [x - w + 2, y - 26], [x, y - 40], [x + w, y - 28], [x + w + 28, y + 10], [x, y - 2]]) + P.hatch(x - w - 6, y - 24, w * 2 + 4, 24, 15) + P.ring(x, y - 20, 8),
  nightcap: (P, x, y, w) => P.shape([[x - w - 4, y + 8], [x - w * .5, y - 26], [x + 10, y - 44], [x + w + 20, y - 24], [x + w + 40, y + 24], [x + w + 14, y - 2], [x + w, y + 6]]) + P.line([[x - w * .4, y - 22], [x - 4, y + 2]], { w: 2 }) + P.line([[x + 6, y - 38], [x + 22, y - 2]], { w: 2 }) + P.ring(x + w + 41, y + 32, 9),
  tiara: (P, x, y, w) => P.shape([[x - w * .6, y + 2], [x - w * .4, y - 10], [x - 6, y - 8], [x, y - 28], [x + 7, y - 8], [x + w * .4, y - 11], [x + w * .6, y + 2]]) + P.ring(x, y - 12, 4),
  ushanka: (P, x, y, w) => P.shape([[x - w - 6, y + 6], [x - w - 2, y - 28], [x, y - 42], [x + w + 2, y - 28], [x + w + 6, y + 6]]) + P.cloud(x - w - 12, y + 36, 14, 34, 9) + P.cloud(x + w + 12, y + 34, 14, 34, 9) + P.cloud(x, y - 2, w + 14, 13, 13) + P.hatch(x - w * .7, y - 32, w * 1.3, 18, 9),
  mushroom: (P, x, y) => P.shape([[x - 9, y + 4], [x - 7, y - 22], [x + 9, y - 22], [x + 11, y + 4]]) + P.shape([[x - 42, y - 20], [x - 34, y - 48], [x, y - 62], [x + 36, y - 48], [x + 43, y - 20], [x, y - 14]]) + P.ring(x - 16, y - 38, 7) + P.ring(x + 14, y - 44, 6) + P.ring(x + 24, y - 27, 5),
  frog: (P, x, y) => P.shape([[x - 30, y + 4], [x - 28, y - 20], [x, y - 30], [x + 28, y - 20], [x + 30, y + 4]]) + P.ring(x - 15, y - 34, 11) + P.ring(x + 15, y - 34, 11) + P.blob(x - 13, y - 33, 3) + P.blob(x + 11, y - 34, 3) + P.line([[x - 20, y - 12], [x, y - 5], [x + 20, y - 13]], { w: 3 }),
  veil: (P, x, y, w) => P.line([[x - w - 4, y + 4], [x - w - 26, y + 70], [x - w - 34, y + 200]], { w: 2.4 }) + P.line([[x + w + 4, y + 4], [x + w + 28, y + 70], [x + w + 36, y + 200]], { w: 2.4 }) + P.hatch(x - w - 32, y + 60, 24, 90, 9, { w: 1.2 }) + P.hatch(x + w + 8, y + 60, 24, 90, 9, { w: 1.2 }) + [-1, -.5, 0, .5, 1].map(k => P.cloud(x + k * w, y - 4 + Math.abs(k) * 6, 9, 9, 5)).join(''),
  cap: (P, x, y, w) => P.shape([[x - w, y + 4], [x - w * .8, y - 24], [x, y - 32], [x + w * .8, y - 24], [x + w, y + 4]]) + P.shape([[x - w - 4, y + 4], [x, y - 4], [x + w + 26, y + 6], [x, y + 9]]),
  feather: (P, x, y, w) => P.shape([[x - w - 22, y + 8], [x, y - 6], [x + w + 22, y + 6], [x, y + 13]]) + P.shape([[x - w * .8, y + 2], [x - w * .7, y - 28], [x + w * .7, y - 28], [x + w * .8, y + 2]], { fill: '#fff' }) + P.hatch(x - w * .7, y - 12, w * 1.3, 10, 12) + P.line([[x + w * .6, y - 10], [x + w + 14, y - 40], [x + w + 40, y - 62]], { w: 3 }) + P.hatch(x + w - 2, y - 56, 34, 30, 9),
};
const NECKS = {
  ruff: (P, x, y) => P.shape(Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.283, k = i % 2 ? 1.1 : .9; return [x + Math.cos(a) * 88 * k, y + 6 + Math.sin(a) * 28 * k]; }), { hard: 1, j: 3 }) + Array.from({ length: 13 }, (_, i) => { const a = .1 + i / 12 * 2.95; return P.line([[x + Math.cos(a) * 46, y + 6 + Math.sin(a) * 12], [x + Math.cos(a) * 80, y + 6 + Math.sin(a) * 25]], { w: 1.8, dbl: 0 }); }).join(''),
  pearls: (P, x, y) => [-3, -2, -1, 0, 1, 2, 3].map(i => P.ring(x + i * 15, y + 32 - i * i * 2.4, 7, 7, { w: 2.4, dbl: 0 })).join(''),
  bow: (P, x, y) => P.shape([[x, y + 20], [x - 34, y + 4], [x - 32, y + 38]], { hard: 1 }) + P.shape([[x, y + 20], [x + 34, y + 2], [x + 33, y + 38]], { hard: 1 }) + P.ring(x, y + 20, 7),
  medal: (P, x, y, t = '6th') => P.line([[x + 28, y + 6], [x + 36, y + 24]], { w: 3 }) + P.ring(x + 38, y + 36, 15) + P.say(t, x + 38, y + 41, 14),
};
const EXTRAS = {
  stache: (P, h) => { const [x, y] = h.m; const s = i => P.line([[x, y - 14], [x + i * 26, y - 22 + P.A() * 4], [x + i * 58, y - 6], [x + i * 88, y - 34], [x + i * 78, y + 2], [x + i * 44, y + 16], [x + i * 8, y]], { w: 3.4 }); return `<g class="stache">${P.shape([[x, y - 16], [x + 30, y - 24], [x + 60, y - 8], [x + 92, y - 36], [x + 80, y + 4], [x + 44, y + 18], [x, y + 2], [x - 44, y + 18], [x - 80, y + 4], [x - 92, y - 34], [x - 60, y - 8], [x - 30, y - 24]])}${s(1)}${s(-1)}${P.hatch(x - 60, y - 14, 118, 22, 26)}</g>`; },
  mono: (P, h) => { const [x, y, r] = h.e[1]; return P.ring(x, y, r + 8, r + 8, { fill: 'none', w: 4.6 }) + P.line([[x + r + 6, y + 6], [x + r + 16, y + 60], [x + r + 4, y + 120]], { w: 1.8 }); },
  flies: P => `<g class="flies">${[[38, 40], [204, 58], [190, 28]].map(([x, y]) => P.blob(x, y, 3.4) + P.ring(x + 4, y - 6, 4, 3, { w: 1.4, dbl: 0 }) + P.line([[x - 8, y + 3], [x - 16, y + 10], [x - 20, y + 4], [x - 27, y + 12]], { w: 1.2, dbl: 0 })).join('')}</g>`,
  wart: (P, h) => P.ring(h.n[2] + 14, h.n[3] - 24, 7) + P.line([[h.n[2] + 14, h.n[3] - 31], [h.n[2] + 11, h.n[3] - 42]], { w: 1.6, dbl: 0 }) + P.line([[h.n[2] + 17, h.n[3] - 31], [h.n[2] + 22, h.n[3] - 40]], { w: 1.6, dbl: 0 }),
  hair: (P, h) => [0, 2].map(i => [-5, 0, 6].map(k => P.line([[h.n[i] + k, h.n[i + 1] + 4], [h.n[i] + k * 1.7, h.n[i + 1] + 20]], { w: 1.8, dbl: 0 })).join('')).join(''),
  tea: P => `<g class="shake">${P.shape([[176, 236], [228, 234], [222, 264], [202, 274], [184, 264]]) + P.line([[226, 242], [240, 246], [224, 258]], { w: 3 }) + P.line([[192, 228], [186, 216], [194, 204]], { w: 2 }) + P.line([[208, 226], [203, 214], [211, 202]], { w: 2 })}</g>`,
  badge: P => P.line([[104, 246], [118, 268], [136, 244]], { w: 2 }) + P.shape([[84, 266], [152, 264], [153, 294], [85, 295]], { hard: 1 }) + P.say('hello my name', 118, 277, 11) + P.say('is INTERN', 118, 290, 13),
  shovel: P => P.line([[206, 300], [200, 168]], { w: 5 }) + P.shape([[180, 170], [220, 166], [216, 116], [198, 106], [182, 120]]) + P.cloud(199, 108, 20, 10, 6),
  snow: P => Array.from({ length: 17 }, (_, i) => P.ring(18 + (i * 67) % 210, 14 + (i * 97) % 270, 3.4, 3.4, { w: 1.7, dbl: 0 })).join(''),
  flour: P => P.cloud(206, 236, 24, 22, 8) + P.line([[208, 258], [214, 292]], { w: 4 }) + Array.from({ length: 20 }, (_, i) => P.blob(150 + (i * 37) % 84, 120 + (i * 53) % 100, 1.6)).join('') + P.say('FLOUR', 206, 241, 14),
  samovar: P => P.shape([[172, 294], [164, 262], [180, 240], [212, 240], [228, 262], [218, 294]]) + P.shape([[182, 240], [186, 222], [208, 222], [212, 240]]) + P.ring(197, 216, 5) + P.line([[166, 272], [150, 274], [150, 284]], { w: 3.4 }) + P.blob(188, 262, 2.5) + P.blob(204, 262, 2.5) + P.line([[188, 274], [196, 278], [206, 273]], { w: 2.2 }),
  zzz: P => `<g class="float">${P.say('z', 176, 108, 26) + P.say('Z', 196, 82, 38) + P.say('Z', 218, 48, 52)}</g>`,
  sign: P => P.line([[202, 300], [198, 226]], { w: 5 }) + P.shape([[154, 172], [232, 166], [236, 222], [157, 228]], { hard: 1 }) + P.say('MORE', 194, 194, 24, -4) + P.say('HAY', 196, 217, 24, -4),
  scroll: P => P.shape([[160, 238], [226, 230], [232, 288], [168, 294]], { hard: 1 }) + P.say('LORD', 196, 257, 20, -6) + P.say('(real)', 199, 277, 17, -6),
  phone: P => P.shape([[174, 220], [216, 216], [222, 292], [179, 296]], { hard: 1 }) + P.say('seen', 198, 246, 17, -4) + P.say('2:14', 199, 266, 19, -4) + P.say('✓✓', 200, 284, 14, -4),
  text: P => P.shape([[172, 210], [220, 206], [226, 290], [178, 294]], { hard: 1 }) + P.say('hey', 199, 236, 18, -4) + P.say('hey', 200, 255, 18, -4) + P.say('u up', 201, 275, 18, -4),
  lorgnette: (P, h) => h.e.map(([x, y, r]) => P.ring(x, y, r + 8, r + 8, { fill: 'none', w: 4 })).join('') + P.line([[h.e[1][0] + 24, h.e[1][1] + 8], [196, 200], [206, 222]], { w: 4 }),
  star: P => P.shape([[196, 222], [203, 242], [225, 243], [208, 256], [214, 278], [196, 266], [178, 278], [184, 256], [167, 243], [189, 242]], { hard: 1 }) + P.say('ok!', 196, 259, 15),
  bowtie: (P, h) => NECKS.bow(P, h.t[0], h.neck),
  sweat: P => `<g class="tears">${P.shape([[190, 98], [198, 116], [190, 124], [182, 116]], { w: 2.4 }) + P.shape([[208, 128], [214, 142], [208, 148], [201, 142]], { w: 2.2 })}</g>`,
};
/* Notes the artist left. [text, x, y, size, rotation, arrow?] */
const notes = (P, l) => (l || []).map(([t, x, y, s, r, a]) => P.say(t, x, y, s || 17, r || 0) + (a ? P.arrow(...a) : '')).join('');

function drawMoose(P, m) {
  const h = HEADS[m.head || 'potato'], x = h.t[0], ny = h.neck, k = m.antK || 1;
  const coat = h.side ? P.shape([[118, 172], [104, 230], [92, 306], [246, 306], [226, 240], [186, 168], [178, 140]]) : P.shape([[x - 30, ny - 14], [x - 74, ny + 18], [x - 104, ny + 44], [x - 116, 312], [x + 116, 312], [x + 100, ny + 42], [x + 72, ny + 16], [x + 30, ny - 14]]);
  const cx = h.side ? 178 : x, cy = h.side ? 206 : ny;
  const fancy = { hatch: () => P.hatch(cx - 88, cy + 32, 66, 44, 9) + P.hatch(cx + 34, cy + 28, 58, 46, 8), buttons: () => P.line([[cx, cy + 14], [cx + 1, 306]], { w: 2.4 }) + [22, 40].map(d => P.blob(cx + 10, cy + d, 3)).join('') + P.line([[cx - 70, cy + 26], [cx - 96, cy + 40]], { w: 5 }) + P.line([[cx + 68, cy + 26], [cx + 94, cy + 40]], { w: 5 }), fur: () => P.cloud(cx - 52, cy + 34, 44, 18, 9) + P.cloud(cx + 52, cy + 34, 44, 18, 9) + [-70, -44, 40, 66].map(d => P.blob(cx + d, cy + 34, 2.6)).join(''), black: () => P.hatch(cx - 98, cy + 26, 190, 50, 34, { w: 3.6 }), none: () => '' }[m.coat || 'hatch']();
  const [a, b, c, d] = h.a, [ex, ey, fx, fy] = h.ear;
  const ears = (h.side ? '' : P.shape([[ex + 6, ey - 8], [ex - 24, ey - 20], [ex - 44, ey - 2], [ex - 22, ey + 10], [ex + 4, ey + 10]]) + P.line([[ex - 6, ey - 2], [ex - 28, ey - 6]], { w: 2 })) + P.shape([[fx - 6, fy - 8], [fx + 20, fy - 24], [fx + 42, fy - 8], [fx + 24, fy + 10], [fx - 4, fy + 10]]) + P.line([[fx + 6, fy - 3], [fx + 28, fy - 8]], { w: 2 });
  const chin = h.side ? P.line([[122, 188], [128, 214], [136, 188]], { w: 3 }) : '';
  const nose = P.blob(h.n[0], h.n[1], m.nose || (h.n[2] - h.n[0] < 24 ? 4 : 9), (m.nose || (h.n[2] - h.n[0] < 24 ? 4 : 9)) * .75) + P.blob(h.n[2], h.n[3], (m.nose || (h.n[2] - h.n[0] < 24 ? 4 : 8)) * 1.15, m.nose || (h.n[2] - h.n[0] < 24 ? 4 : 9));
  const x2 = m.extra || [], onFace = ['stache', 'mono', 'wart', 'hair', 'lorgnette'];
  return `${x2.includes('snow') ? EXTRAS.snow(P) : ''}${coat}${fancy}${m.neck === 'ruff' ? NECKS.ruff(P, cx, cy) : ''}<g class="head">${antler(P, m.ant || 'palm', a, b, h.side ? .7 : 1, k)}${antler(P, m.antR || m.ant || 'palm', c, d, h.side ? -.7 : -1, k * (m.lop || .88))}${ears}${P.shape(h.p, { hard: h.hard, w: 4 })}${P.hatch(h.p[3][0] - 26, h.p[3][1] + 4, 22, 60, 9, { w: 1.5 })}${m.head === 'wide' ? P.line([[70, 224], [120, 234], [172, 222]], { w: 2.6 }) + P.line([[84, 238], [120, 245], [160, 238]], { w: 2.2 }) : ''}${nose}${chin}${MOUTHS[m.mouth || 'flat'](P, ...h.m)}${eyes(P, m.eyes || 'dead', h.e)}${onFace.filter(e => x2.includes(e)).map(e => EXTRAS[e](P, h)).join('')}${m.hat ? HATS[m.hat](P, ...h.t) : ''}</g>${m.neck && m.neck !== 'ruff' ? NECKS[m.neck](P, cx, cy, m.medal) : ''}${x2.filter(e => ![...onFace, 'snow'].includes(e)).map(e => EXTRAS[e](P, h)).join('')}${notes(P, m.note)}`;
}

/* ---------- buildings by the same artist ---------- */
const look2 = (P, x, y, r, dx = .4, dy = .3) => P.ring(x - r * 1.3, y, r) + P.blob(x - r * 1.3 + dx * r, y + dy * r, r * .28) + P.ring(x + r * 1.3, y - 1, r * 1.2) + P.blob(x + r * 1.3 + dx * r, y + dy * r, r * .28);
const horns = (P, x, y, k) => antler(P, 'palm', x - 6, y, 1, k) + antler(P, 'palm', x + 6, y, -1, k * .9);
const floor = P => P.line([[-4, 264], [60, 260], [130, 266], [244, 259]], { w: 3 });
const BUILD = {
  barn: P => floor(P) + horns(P, 120, 94, .8) + P.shape([[44, 264], [46, 144], [80, 98], [162, 94], [198, 142], [200, 262]], { hard: 1, w: 4 }) + P.shape([[82, 264], [84, 200], [158, 198], [160, 262]], { hard: 1 }) + P.line([[84, 200], [160, 262]], { w: 3 }) + P.line([[158, 200], [82, 264]], { w: 3 }) + look2(P, 120, 146, 15, -.6, .1) + P.line([[96, 180], [120, 176], [146, 181]], { w: 4 }) + P.hatch(166, 150, 30, 100, 9) + `<g class="float">${P.cloud(120, 252, 16, 10, 6)}${P.blob(116, 250, 2)}${P.blob(125, 250, 2)}</g>` + P.say('??', 24, 236, 26) + P.arrow(34, 242, 80, 254),
  outhouse: P => floor(P) + horns(P, 122, 62, .55) + P.shape([[68, 264], [66, 108], [176, 104], [178, 262]], { hard: 1, w: 4 }) + P.shape([[52, 110], [120, 52], [192, 106]], { hard: 1, w: 4 }) + P.shape([[86, 262], [86, 132], [156, 130], [158, 262]], { hard: 1 }) + P.shape([[121, 214], [106, 200], [108, 188], [121, 194], [134, 187], [136, 200]], { fill: INK }) + P.blob(147, 206, 4) + look2(P, 120, 154, 11, 0, -.5) + `<g class="float">${P.line([[24, 200], [36, 184], [22, 168], [34, 150]], { w: 3 }) + P.line([[212, 206], [200, 190], [214, 172], [202, 156]], { w: 3 })}</g>` + P.say('gold', 36, 92, 19, -8) + P.arrow(50, 96, 78, 112),
  bath: P => floor(P) + horns(P, 98, 120, .5) + P.shape([[38, 262], [36, 166], [204, 162], [206, 262]], { hard: 1, w: 4 }) + P.shape([[18, 170], [62, 118], [182, 114], [224, 166]], { hard: 1, w: 4 }) + P.shape([[154, 116], [152, 74], [180, 72], [182, 114]], { hard: 1 }) + `<g class="float">${P.line([[166, 64], [154, 48], [172, 34], [160, 16]], { w: 3 })}</g>` + look2(P, 150, 194, 13, -.4, .5) + P.line([[132, 230], [150, 226], [170, 231]], { w: 4 }) + P.shape([[14, 288], [10, 236], [104, 234], [100, 288]], { w: 4 }) + P.shape([[34, 236], [36, 212], [56, 204], [78, 214], [80, 236]]) + P.blob(50, 220, 2.4) + P.blob(66, 219, 2.4) + P.line([[52, 230], [64, 229]], { w: 2.4 }) + P.say('meh', 57, 268, 22),
  hermitage: P => floor(P) + horns(P, 120, 114, .62) + P.shape([[26, 264], [30, 190], [62, 132], [120, 110], [180, 130], [212, 188], [214, 262]], { w: 4 }) + P.ring(120, 222, 54, 52, { fill: INK }) + P.ring(102, 212, 13) + P.ring(140, 210, 16) + P.blob(102, 213, 2.4) + P.blob(140, 211, 2.4) + teeth(P, 120, 246, 26, 9, 6) + P.hatch(170, 150, 34, 60, 7) + P.line([[204, 264], [202, 214]], { w: 4 }) + P.shape([[168, 180], [234, 174], [236, 210], [170, 216]], { hard: 1 }) + P.say('go away', 202, 200, 18, -4),
  opera: P => P.shape([[30, 258], [22, 176], [210, 164], [216, 252]], { hard: 1, w: 4 }) + horns(P, 116, 102, .7) + P.shape([[38, 172], [52, 122], [112, 98], [176, 118], [198, 162]], { w: 4 }) + [46, 74, 158, 184].map(x => P.shape([[x, 250], [x - 2, 186], [x + 14, 185], [x + 15, 250]], { hard: 1, w: 2.6 })).join('') + look2(P, 116, 136, 14, .1, -.5) + `<g class="jaw">${P.ring(118, 218, 22, 26, { fill: INK })}</g>` + P.shape([[-8, 306], [-8, 248], [24, 256], [60, 244], [100, 258], [140, 246], [184, 258], [248, 244], [248, 306]]) + P.hatch(20, 266, 80, 16, 12) + P.say('bog', 178, 288, 24) + `<g class="float">${P.say('LAAAA', 188, 80, 28, -12)}</g>`,
  cathedral: P => floor(P) + P.shape([[50, 264], [48, 152], [122, 148], [122, 262]], { hard: 1, w: 4 }) + horns(P, 86, 62, .34) + P.shape([[66, 150], [52, 116], [72, 86], [86, 58], [100, 88], [120, 114], [106, 150]], { w: 4 }) + P.hatch(66, 98, 38, 40, 8) + look2(P, 84, 182, 11, .5, .3) + P.shape([[70, 262], [70, 226], [86, 214], [102, 226], [102, 262]], { fill: INK }) + `<g stroke-dasharray="7 8">${P.line([[122, 150], [196, 152], [198, 262]], { w: 2.4, hard: 1, dbl: 0 }) + P.line([[138, 150], [126, 118], [160, 60], [194, 116], [182, 150]], { w: 2.4, dbl: 0 })}</g>` + P.say('draw rest', 162, 190, 20, -6) + P.say('later', 162, 212, 20, -6) + P.say('$$$ pls', 160, 246, 17),
  wing: P => floor(P) + P.shape([[22, 264], [24, 176], [112, 172], [114, 262]], { hard: 1, w: 4 }) + horns(P, 66, 126, .5) + P.shape([[10, 178], [66, 122], [126, 172]], { hard: 1, w: 4 }) + look2(P, 66, 204, 12, .7, -.2) + P.line([[48, 240], [66, 246], [86, 239]], { w: 4 }) + `<g class="flap">${P.shape([[112, 224], [138, 150], [180, 96], [232, 74], [222, 108], [236, 122], [214, 142], [226, 162], [200, 176], [206, 198], [174, 206], [160, 228], [114, 246]], { w: 4 }) + P.line([[136, 196], [172, 152], [208, 128]], { w: 2.4 }) + P.line([[138, 212], [176, 182], [200, 168]], { w: 2.4 })}</g>` + P.say('east wing', 172, 50, 21, -5) + P.arrow(176, 56, 186, 88),
  shop: P => floor(P) + horns(P, 120, 98, .6) + P.shape([[40, 262], [42, 134], [200, 130], [202, 262]], { hard: 1, w: 4 }) + P.shape([[28, 140], [48, 98], [194, 94], [214, 136], [198, 150], [182, 136], [166, 150], [150, 136], [134, 151], [118, 137], [102, 151], [86, 138], [70, 152], [54, 139], [40, 152]], { w: 3.6 }) + look2(P, 120, 116, 10, .3, .2) + P.shape([[56, 262], [56, 176], [130, 174], [130, 262]], { hard: 1 }) + P.say('mug', 92, 200, 18) + P.say('of this', 92, 220, 18) + P.say('shop', 92, 240, 18) + P.say('$49', 170, 190, 26, -8) + P.shape([[150, 262], [150, 204], [188, 202], [188, 262]], { hard: 1 }) + P.blob(180, 234, 3),
};

/* ---------- output ---------- */
const hashOf = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7);
const PAPER = { lines: '<path d="M0 30H240M0 60H240M0 90H240M0 120H240M0 150H240M0 180H240M0 210H240M0 240H240M0 270H240" stroke="#d4d4d4" stroke-width="1.5"/><path d="M24 0V300" stroke="#c4c4c4" stroke-width="1.5"/>', grid: `<path d="${Array.from({ length: 12 }, (_, i) => `M${i * 22} 0V300`).join('')}${Array.from({ length: 14 }, (_, i) => `M0 ${i * 22}H240`).join('')}" stroke="#e2e2e2" stroke-width="1.3"/>`, ring: '<circle cx="196" cy="250" r="54" fill="none" stroke="#dcdcdc" stroke-width="7"/><circle cx="192" cy="246" r="47" fill="none" stroke="#e9e9e9" stroke-width="4"/>', plain: '' };
let uid = 0;
export function paint(m, { frame = true, still = false } = {}) {
  const seed = m.seed || hashOf(JSON.stringify(m)), take = f => { const P = pen(seed, f); return m.build ? BUILD[m.build](P) : drawMoose(P, m); };
  return `<svg class="art ${still ? 'still' : ''} ${m.act || ''}" style="--d:${-((uid++ * 1.7) % 6).toFixed(1)}s" viewBox="0 0 240 300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${frame ? `<rect width="240" height="300" fill="#fff"/>${PAPER[m.paper || 'plain']}` : ''}<g class="t1">${take(1)}</g>${still ? '' : `<g class="t2">${take(2)}</g>`}</svg>`;
}

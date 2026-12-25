/* The royal portrait painter. Every moose is a small set of parameters, drawn as SVG.
   No filters and no images, so a table full of them stays cheap to animate. */
const INK = '#2b1330';
const K = `stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"`;
const thin = K.replace('4.5', '3');
const shade = 'fill="#2b1330" fill-opacity=".16"';
let uid = 0;

/* ---------- parts ---------- */
const ANTLERS = {
  palm: 'M101 98C88 92 80 86 72 80 52 86 28 78 18 56 12 44 13 32 17 24L29 40 31 15 44 34 52 8 62 33 74 13 78 42C84 58 94 74 112 88Z',
  grand: 'M101 98C86 94 78 90 68 84 40 90 12 76 7 48 5 36 6 26 10 18L20 35 21 8 35 28 41 3 53 26 62 2 71 27 82 10 84 40C88 58 96 76 112 88Z',
  sad: 'M101 98C86 96 74 96 64 92 46 100 26 100 14 88 8 80 8 72 12 66L22 76 26 58 38 72 46 54 56 72 68 60 74 76C84 82 96 84 112 90Z',
  twig: 'M100 97C92 82 84 70 78 56L62 54 74 46 68 28 82 42 88 26 90 48C94 64 102 78 111 89Z',
  stub: 'M99 96C92 88 86 82 84 72 82 62 92 58 98 66 104 74 108 82 112 89Z',
};
const antler = (type, c, side) => {
  const g = `<path d="${ANTLERS[type]}" fill="${c}" ${K}/>` + (type === 'palm' || type === 'grand'
    ? `<path d="M34 54C44 64 58 66 70 62M40 44C48 52 60 54 70 50" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/>` : '');
  return side < 0 ? g : `<g transform="translate(240 0) scale(-1 1)">${g}</g>`;
};

const eye = (x, y, r, e = {}) => {
  const { p = .42, dx = 0, dy = 0, lid = 0, low = 0, white = '#fff', kind } = e;
  const id = 'e' + uid++;
  if (kind === 'shut') return `<circle cx="${x}" cy="${y}" r="${r}" fill="${e.fur}" ${K}/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".22"/><path d="M${x - r} ${y + 1}Q${x} ${y + r * .9} ${x + r} ${y + 1}M${x - r * .5} ${y + r * .55}l-4 7M${x} ${y + r * .6}l0 8M${x + r * .5} ${y + r * .55}l4 7" fill="none" ${thin}/>`;
  if (kind === 'swirl') return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${K}/><path class="spin" d="M${x} ${y}q${r * .3} ${-r * .4} ${r * .4} 0t${-r * .7} ${r * .3}t0 ${-r}t${r} ${r * .3}" fill="none" ${thin}/>`;
  if (kind === 'load') return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${K}/><g class="load">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${x + Math.cos(i * .785) * r * .58}" cy="${y + Math.sin(i * .785) * r * .58}" r="${r * .15}" fill="${INK}" fill-opacity="${.15 + i * .12}"/>`).join('')}</g>`;
  return `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><circle cx="${x}" cy="${y}" r="${r}" fill="${white}"/>
  <g clip-path="url(#${id})">${e.veins ? `<path d="M${x - r} ${y - 4}l8 3 3 5M${x + r} ${y + 5}l-8 -1 -4 -5M${x - 4} ${y + r}l2 -7" fill="none" stroke="#d8344f" stroke-width="2"/>` : ''}
  <g class="pupil"><circle cx="${x + dx * r}" cy="${y + dy * r}" r="${r * p}" fill="${INK}"/><circle cx="${x + dx * r - r * p * .35}" cy="${y + dy * r - r * p * .35}" r="${Math.max(1.5, r * p * .28)}" fill="#fff"/></g>
  ${lid ? `<rect x="${x - r - 2}" y="${y - r - 2}" width="${r * 2 + 4}" height="${r * 2 * lid + 2}" fill="${e.fur}" stroke="${INK}" stroke-width="4"/>` : ''}
  ${low ? `<rect x="${x - r - 2}" y="${y + r - r * 2 * low}" width="${r * 2 + 4}" height="${r * 2 * low + 4}" fill="${e.fur}" stroke="${INK}" stroke-width="4"/>` : ''}
  <rect class="lid" x="${x - r - 2}" y="${y - r - 2}" width="${r * 2 + 4}" height="${r * 2 + 4}" fill="${e.fur}"/></g><circle cx="${x}" cy="${y}" r="${r}" fill="none" ${K}/>`;
};

const MOUTH = {
  flat: () => `<path d="M88 229Q120 224 154 230" fill="none" ${K}/>`,
  smirk: () => `<path d="M84 226Q120 240 150 224Q160 218 160 208" fill="none" ${K}/><path d="M152 214l14 -4" ${K}/>`,
  teeth: () => `<path d="M88 226Q120 236 154 224Q152 250 122 252Q92 250 88 226Z" fill="#7d1535" ${K}/><path d="M104 231l1 15 15 1 0 -15M122 232l1 13 15 -2 -1 -13" fill="#fff6d6" ${thin}/>`,
  yell: () => `<path d="M82 224Q120 236 160 222Q170 272 122 276Q76 272 82 224Z" fill="#7d1535" ${K}/><path class="jaw" d="M96 262Q120 242 148 258Q140 272 122 273Q104 272 96 262Z" fill="#ff7d92" ${thin}/><path d="M106 230l0 12 14 1 1 -12M124 231l1 11 13 -1 0 -11" fill="#fff6d6" ${thin}/>`,
  wobble: () => `<path d="M86 236q8 -12 17 -3t17 0t17 0t17 1" fill="none" ${K}/>`,
  gape: () => `<ellipse cx="121" cy="240" rx="22" ry="15" fill="#7d1535" ${K}/><path d="M108 231l1 9 11 1 0 -12M121 229l1 11 11 -1 0 -9" fill="#fff6d6" ${thin}/>`,
  tongue: () => `<path d="M86 228Q120 238 156 226" fill="none" ${K}/><path class="jaw" d="M124 233Q122 266 138 268Q154 266 148 230Z" fill="#ff7d92" ${K}/><path d="M137 240l1 14" ${thin}/>`,
  dummy: () => `<ellipse cx="121" cy="236" rx="27" ry="13" fill="#ffd23f" ${K}/><circle cx="121" cy="250" r="11" fill="none" ${K}/>`,
};

const HAT = {
  crown: c => `<path d="M82 92L74 44 97 64 119 32 142 64 166 42 159 92Q120 102 82 92Z" fill="#ffc52e" ${K}/><circle cx="119" cy="78" r="7" fill="${c || '#e0315a'}" ${thin}/><circle cx="96" cy="80" r="4" fill="#00a7a0" ${thin}/><circle cx="144" cy="79" r="4" fill="#00a7a0" ${thin}/>`,
  tiny: () => `<g transform="rotate(14 138 78)"><path d="M122 86L118 60 129 70 138 54 147 70 158 60 154 86Z" fill="#ffc52e" ${K}/></g>`,
  tiara: () => `<path d="M80 96Q86 78 104 82Q120 44 137 82Q156 76 161 96Q120 84 80 96Z" fill="#cdeef0" ${K}/><circle cx="120" cy="74" r="6" fill="#e0315a" ${thin}/>`,
  bicorne: c => `<path d="M52 94Q60 40 120 36Q182 38 190 92Q154 74 120 78Q86 78 52 94Z" fill="${c || '#34305e'}" ${K}/><path d="M58 88Q88 70 120 70Q154 70 184 86" fill="none" stroke="#ffc52e" stroke-width="5"/><circle cx="121" cy="54" r="9" fill="#e0315a" ${thin}/><circle cx="121" cy="54" r="3" fill="#fff"/>`,
  wig: c => `<path d="M70 150C48 140 50 116 62 108 46 88 62 64 78 64 78 34 104 22 120 32 138 18 166 34 164 64 184 66 194 90 180 108 192 120 190 142 170 150 172 126 164 108 152 100Q120 86 88 100C76 110 68 128 70 150Z" fill="${c || '#f6e9f2'}" ${K}/><path d="M80 82q14 -14 26 0M112 58q12 -12 26 2M136 82q12 -14 26 0M66 118q8 -8 14 0M162 118q8 -8 14 0" fill="none" ${thin}/>`,
  tower: c => `<path d="M74 146C54 134 60 110 70 104 58 80 66 50 80 44 76 16 100 2 122 8 146 0 170 16 164 46 180 56 184 82 172 104 184 112 188 134 168 146 168 122 162 108 150 100Q120 88 90 100C78 110 74 126 74 146Z" fill="${c || '#ffd0df'}" ${K}/><path d="M86 70q16 -14 34 0t34 0M84 44q18 -14 36 0t36 0M100 24q10 -8 22 0t22 0" fill="none" ${thin}/><path d="M146 60l20 -30M150 62l26 -16" ${thin}/><circle cx="148" cy="62" r="9" fill="#00a7a0" ${thin}/>`,
  feather: c => `<path d="M60 94Q120 66 184 92Q172 104 120 98Q74 104 60 94Z" fill="${c || '#e0315a'}" ${K}/><path d="M86 88Q88 54 122 54Q152 56 154 86Q120 78 86 88Z" fill="${c || '#e0315a'}" ${K}/><path class="plume" d="M146 74C166 58 172 26 206 20 222 34 206 74 154 82Z" fill="#fff" ${K}/><path d="M156 74Q180 58 200 32" fill="none" ${thin}/>`,
  night: () => `<path d="M80 98Q84 52 126 50Q170 48 206 96Q190 104 180 94Q172 86 160 98Q120 84 80 98Z" fill="#86c7e8" ${K}/><path d="M78 100Q120 82 162 100" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M76 106Q120 90 164 106M76 95Q120 77 164 94" fill="none" ${thin}/><circle cx="203" cy="103" r="12" fill="#fff" ${K}/>`,
  cap: c => `<path d="M78 94Q82 56 120 56Q160 56 164 94Q120 82 78 94Z" fill="${c || '#6d7f3a'}" ${K}/><path d="M74 96Q120 78 168 96Q172 106 162 106Q120 92 80 106Q70 106 74 96Z" fill="${c || '#6d7f3a'}" ${K}/>`,
  ushanka: () => `<path d="M72 98Q74 48 120 48Q168 48 170 98Z" fill="#8f8697" ${K}/><path d="M66 150Q56 104 74 92Q120 76 168 92Q184 104 176 150Q160 152 158 118Q156 104 120 100Q84 104 84 118Q82 152 66 150Z" fill="#d9d2dd" ${K}/><circle cx="120" cy="74" r="8" fill="#e0315a" ${thin}/>`,
  mushroom: () => `<path d="M108 92Q112 74 108 62L132 62Q130 76 134 92Z" fill="#fff6d6" ${K}/><path d="M74 66Q78 24 120 22Q164 24 168 66Q120 76 74 66Z" fill="#e0315a" ${K}/><circle cx="98" cy="50" r="8" fill="#fff"/><circle cx="126" cy="36" r="7" fill="#fff"/><circle cx="148" cy="54" r="8" fill="#fff"/>`,
  veil: () => `<path d="M84 92Q88 62 120 62Q154 62 158 92Q210 150 200 296L40 296Q32 150 84 92Z" fill="#fff" fill-opacity=".55" ${thin}/><path d="M82 96Q120 80 160 96" fill="none" stroke="#ff9dbb" stroke-width="12" stroke-linecap="round"/><circle cx="92" cy="90" r="8" fill="#fff" ${thin}/><circle cx="120" cy="84" r="9" fill="#ffc52e" ${thin}/><circle cx="148" cy="90" r="8" fill="#fff" ${thin}/>`,
  frog: () => `<path d="M82 98Q90 82 120 84Q152 82 162 100Q120 90 82 98Z" fill="#6f9a3c" ${K}/><path d="M92 86Q92 56 121 56Q150 56 150 86Q121 94 92 86Z" fill="#8ec63f" ${K}/><circle cx="105" cy="54" r="10" fill="#8ec63f" ${K}/><circle cx="137" cy="54" r="10" fill="#8ec63f" ${K}/><circle cx="106" cy="53" r="4" fill="${INK}"/><circle cx="134" cy="53" r="4" fill="${INK}"/><path d="M106 74Q121 82 136 74" fill="none" ${thin}/>`,
};

const COAT = {
  plain: c => `<path d="M14 306C18 262 58 250 92 244L150 244C184 250 222 262 228 306Z" fill="${c}" ${K}/>`,
  sash: (c, s) => COAT.plain(c) + `<path d="M58 253L166 306 208 306 90 245Z" fill="${s || '#ffc52e'}" ${K}/>`,
  royal: (c, s) => COAT.plain(c) + `<path d="M12 306C16 258 60 240 90 238Q120 268 152 238C184 242 224 258 230 306L190 306Q172 276 120 278Q70 276 54 306Z" fill="#fff" ${K}/>${[[44, 276], [70, 262], [98, 270], [142, 270], [172, 262], [200, 278]].map(([x, y]) => `<path d="M${x} ${y}l-3 9 6 0z" fill="${INK}"/>`).join('')}`,
  soldier: (c, s) => COAT.plain(c) + `<path d="M18 276Q34 250 66 252L62 274Q40 272 24 288ZM224 276Q208 250 176 252L180 274Q202 272 218 288Z" fill="#ffc52e" ${K}/><path d="M100 262L142 262M98 278L144 278M96 294L146 294" stroke="#ffc52e" stroke-width="6" stroke-linecap="round"/>`,
  apron: c => COAT.plain(c) + `<path d="M84 250L92 306 150 306 158 250Q120 268 84 250Z" fill="#fff" ${K}/>`,
};
const NECK = {
  ruff: () => { const n = 30, pt = (i, k) => { const a = i / n * Math.PI * 2; return `${(120 + Math.cos(a) * 112 * k).toFixed(1)} ${(246 + Math.sin(a) * 42 * k).toFixed(1)}`; };
    return `<path d="M${pt(0, 1)}${Array.from({ length: n }, (_, i) => `Q${pt(i + .5, 1.16)} ${pt(i + 1, 1)}`).join('')}Z" fill="#fff" ${K}/><path d="${Array.from({ length: n }, (_, i) => `M${pt(i, 1)}L${pt(i, .5)}`).join('')}" ${thin} stroke-opacity=".55"/>`; },
  pearls: () => Array.from({ length: 9 }, (_, i) => `<circle cx="${68 + i * 13}" cy="${262 + Math.sin(i / 8 * Math.PI) * 24}" r="8" fill="#fff" ${thin}/>`).join(''),
  cravat: () => `<path d="M92 246Q120 262 150 246L146 262Q152 290 132 300 120 292 108 300 92 290 96 262Z" fill="#fff" ${K}/><path d="M108 268q4 14 0 24M132 268q-4 14 0 24" fill="none" ${thin}/>`,
  medal: t => `<path d="M160 262l-9 22 26 0 -8 -22z" fill="#e0315a" ${thin}/><circle cx="164" cy="288" r="14" fill="#ffc52e" ${K}/><text x="164" y="293" text-anchor="middle" font-size="13" font-weight="800" font-family="Figtree,sans-serif" fill="${INK}">${t || 'OK'}</text>`,
  bow: () => `<path d="M120 266L82 248 82 286ZM120 266L160 248 160 286Z" fill="#e0315a" ${K}/><circle cx="120" cy="266" r="9" fill="#e0315a" ${K}/>`,
};
const EXTRA = {
  mono: ([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 6}" fill="#cdeef0" fill-opacity=".3" stroke="#ffc52e" stroke-width="6"/><circle cx="${x}" cy="${y}" r="${r + 9}" fill="none" ${thin}/><path d="M${x + r + 6} ${y + 6}Q${x + 42} ${y + 60} ${x + 26} ${y + 120}" fill="none" stroke="#ffc52e" stroke-width="3"/>`,
  stache: () => `<path class="stache" d="M121 214C104 198 78 204 66 220 54 236 34 234 26 216 18 236 34 256 58 254 84 252 108 244 121 228 134 244 160 252 186 252 210 254 226 232 216 214 208 232 188 234 176 218 164 202 138 198 121 214Z" fill="#fff" ${K}/><path d="M64 236q18 0 32 -12M180 234q-18 0 -34 -12" fill="none" ${thin}/>`,
  flies: () => `<g class="flies" fill="${INK}"><circle cx="52" cy="46" r="5"/><circle cx="196" cy="70" r="5"/><circle cx="206" cy="30" r="4"/><g fill="#fff" stroke="${INK}" stroke-width="2"><ellipse cx="56" cy="39" rx="6" ry="4"/><ellipse cx="200" cy="63" rx="6" ry="4"/><ellipse cx="210" cy="24" rx="5" ry="3"/></g></g>`,
  tears: () => `<path class="tear" d="M82 152q-10 18 -2 24t10 -2 -8 -22zM168 150q10 18 2 24t-10 -2 8 -22z" fill="#6fd0f2" ${thin}/>`,
  tea: () => `<g class="tea"><path d="M170 238L226 238Q224 272 198 274 172 272 170 238Z" fill="#fff" ${K}/><path d="M224 246q18 0 12 12t-18 6" fill="none" ${K}/><path d="M176 244L220 244" stroke="#a3582a" stroke-width="6"/><path d="M188 226q-8 -10 0 -18M206 226q-8 -10 0 -18" fill="none" ${thin}/></g>`,
  blush: () => `<ellipse cx="72" cy="172" rx="13" ry="8" fill="#ff5d86" fill-opacity=".6"/><ellipse cx="170" cy="170" rx="13" ry="8" fill="#ff5d86" fill-opacity=".6"/>`,
  mole: () => `<circle cx="78" cy="206" r="5" fill="${INK}"/><path d="M78 201l-3 -6" ${thin}/>`,
  shovel: () => `<path d="M208 306L200 176" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M208 306L200 176" stroke="#d99a4e" stroke-width="6"/><path d="M180 182L218 178 212 128Q194 116 178 134Z" fill="#b9c6d6" ${K}/><path d="M174 132q22 -26 44 -2q-22 10 -44 2z" fill="#fff" ${thin}/>`,
  puff: () => `<g class="tea"><circle cx="196" cy="222" r="26" fill="#ffd0df" ${K}/><path d="M200 246l6 34" ${K}/><g fill="#fff"><circle cx="160" cy="120" r="6"/><circle cx="184" cy="176" r="9"/><circle cx="60" cy="140" r="5"/><circle cx="214" cy="180" r="6"/><circle cx="44" cy="190" r="7"/></g></g>`,
  samovar: () => `<path d="M168 296Q152 262 176 244L214 244Q236 262 222 296Z" fill="#ffc52e" ${K}/><path d="M178 244q0 -18 17 -18t17 18z" fill="#ffc52e" ${K}/><circle cx="195" cy="222" r="6" fill="#e0315a" ${thin}/><path d="M166 276l-16 2 0 12" fill="none" ${K}/><path d="M184 208q-8 -10 0 -18M204 206q-8 -10 0 -18" fill="none" ${thin}/>`,
  zzz: () => `<g class="zzz" font-family="Caprasimo,serif" fill="${INK}"><text x="176" y="150" font-size="24">z</text><text x="194" y="126" font-size="32">z</text><text x="212" y="96" font-size="40">Z</text></g>`,
  badge: () => `<path d="M100 244L118 274 142 244" fill="none" stroke="#00a7a0" stroke-width="5"/><rect x="92" y="272" width="54" height="30" rx="4" fill="#fff" ${K}/><text x="119" y="291" text-anchor="middle" font-size="12" font-weight="800" font-family="Figtree,sans-serif" fill="${INK}">HELLO</text>`,
  scroll: () => `<path d="M156 232L222 222 232 288 166 300Z" fill="#fff6d6" ${K}/><path d="M170 246l40 -6M172 258l40 -6M174 270l24 -4" ${thin}/><circle cx="214" cy="280" r="10" fill="#e0315a" ${thin}/>`,
  sign: () => `<path d="M200 306L196 236" stroke="${INK}" stroke-width="10"/><path d="M152 176L232 168 236 228 156 236Z" fill="#fff" ${K}/><g font-family="Caprasimo,serif" font-size="21" fill="#c31f4c" transform="rotate(-6 194 204)"><text x="194" y="200" text-anchor="middle">MORE</text><text x="194" y="221" text-anchor="middle">HAY</text></g>`,
  lorgnette: () => `<g fill="#cdeef0" fill-opacity=".35" stroke="#ffc52e" stroke-width="6"><circle cx="97" cy="132" r="25"/><circle cx="148" cy="132" r="25"/></g><path d="M172 136L214 236" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M172 136L214 236" stroke="#ffc52e" stroke-width="5" stroke-linecap="round"/>`,
  phone: () => `<g transform="rotate(8 196 256)"><rect x="172" y="216" width="50" height="82" rx="8" fill="${INK}"/><rect x="178" y="224" width="38" height="62" rx="2" fill="#7ee0da"/><path d="M184 236h20M184 246h26M184 256h14" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M192 274l4 4 8 -9M199 275l3 3 8 -9" fill="none" stroke="#1172c4" stroke-width="3"/></g>`,
};

/* ---------- a moose ---------- */
const HEAD = 'M88 104C92 84 150 84 153 104 159 126 152 142 160 156 190 166 194 214 168 232 146 246 96 247 73 232 46 214 52 166 82 156 89 142 82 126 88 104Z';
function moose(m, { frame = true, still = false } = {}) {
  const fur = m.fur || '#9b6238', nose = m.nose || '#c48a5c', ant = m.antC || '#f0c98a';
  const [L, R] = m.eyes, sn = m.snout || 1, wide = m.wide || 1;
  const hatBehind = ['wig', 'tower', 'veil'].includes(m.hat);
  const hat = m.hat ? `<g class="hat">${HAT[m.hat](m.hatC)}</g>` : '';
  const ears = `<g class="earL"><path d="M88 112C66 96 40 104 30 122 48 136 72 136 90 126Z" fill="${fur}" ${K}/><path d="M78 116C62 110 52 114 44 121 56 126 68 126 78 122Z" fill="#ff9dbb"/></g><g class="earR"><path d="M153 112C174 94 202 100 212 118 194 134 170 136 152 126Z" fill="${fur}" ${K}/><path d="M164 116C178 108 190 110 198 117 186 124 174 126 164 122Z" fill="#ff9dbb"/></g>`;
  const antl = m.ant === 'none' ? '' : `<g class="antL">${antler(m.ant || 'palm', ant, -1)}</g><g class="antR">${antler(m.antR || m.ant || 'palm', ant, 1)}</g>`;
  const brow = (e, s) => e.brow === undefined ? '' : `<path class="brow" d="M${e.x - e.r - 3} ${e.y - e.r - 7 + e.brow * s}L${e.x + e.r + 3} ${e.y - e.r - 7 - e.brow * s}" stroke="${INK}" stroke-width="${m.browW || 8}" stroke-linecap="round"/>`;
  const one = e => eye(e.x, e.y, e.r, { fur, ...e });
  const bell = m.bell === false ? '' : `<path class="bell" d="M106 240Q102 280 122 290 140 280 138 240Z" fill="${fur}" ${K}/><path d="M116 262l2 16M126 260l0 16" ${thin}/>`;
  const ex = (m.extra || []).filter(x => x !== 'stache');
  const headT = `rotate(${m.tilt || 0} 120 240) translate(${120 - 120 * wide} 0) scale(${wide} 1)`;
  const snT = `rotate(${m.nr || 0} 121 190) translate(${(m.nx || 0) + 121 - 121 * sn} ${(m.ny || 0) + 200 - 200 * sn}) scale(${sn} ${sn * (m.nh || 1)})`;
  const body = `${m.coat ? COAT[m.coat](m.coatC || '#34305e', m.sashC) : COAT.plain(fur)}
  ${m.neck === 'ruff' ? NECK.ruff() : ''}
  <g class="head"><g transform="${headT}">${hatBehind ? antl + ears + hat : ears + antl}
    ${m.neck === 'ruff' ? '' : bell}
    <path d="${HEAD}" fill="${fur}" ${K}/><path d="M150 100C158 126 150 142 160 156 190 166 194 214 168 232 160 238 148 241 136 243 168 214 150 178 140 160 134 140 146 118 150 100Z" ${shade}/>
    <path d="M108 96q4 14 -2 22M120 93q2 16 0 26M132 96q-2 12 2 20" fill="none" stroke="${INK}" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>
    <g class="snout"><g transform="${snT}">${MOUTH[m.mouth || 'flat']()}<path d="M80 168C98 150 146 150 162 166 188 178 186 214 160 222 142 230 98 231 80 223 54 214 54 180 80 168Z" fill="${nose}" ${K}/><path d="M66 188C68 176 84 164 104 160" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round"/>
      <g class="nos"><ellipse cx="90" cy="192" rx="12" ry="${m.nosL || 9}" transform="rotate(-24 90 192)" fill="${INK}"/><ellipse cx="151" cy="190" rx="${m.nosR || 10}" ry="11" transform="rotate(22 151 190)" fill="${INK}"/></g><path d="M121 204l0 16" ${thin}/>${m.hair ? `<path d="M84 198l-6 13M91 201l-1 14M98 198l5 11M146 199l-4 12M153 201l2 13" ${thin}/>` : ''}${m.wart ? `<circle cx="136" cy="172" r="7" fill="#e58aa6" ${thin}/><path d="M136 165l-2 -8M139 166l5 -6" ${thin}/>` : ''}</g></g>
    ${one(L)}${one(R)}${brow(L, 1)}${brow(R, -1)}
    ${(m.extra || []).includes('stache') ? EXTRA.stache() : ''}${ex.includes('mono') ? EXTRA.mono([R.x, R.y, R.r]) : ''}${ex.filter(x => ['tears', 'blush', 'mole', 'lorgnette'].includes(x)).map(x => EXTRA[x]()).join('')}
    ${hatBehind ? '' : hat}</g></g>
  ${m.neck && m.neck !== 'ruff' ? NECK[m.neck](m.medal) : ''}${ex.filter(x => !['mono', 'tears', 'blush', 'mole', 'lorgnette'].includes(x)).map(x => EXTRA[x]()).join('')}`;
  return wrap(body, m, frame, still, 'moose');
}

const wall = (bg, pat) => {
  const id = 'w' + uid++, d = {
    damask: `<path d="M20 6C28 14 28 22 20 32 12 22 12 14 20 6ZM0 28C6 34 6 40 0 48M40 28C34 34 34 40 40 48" fill="#fff" fill-opacity=".16"/>`,
    stripe: `<rect width="20" height="50" fill="#fff" fill-opacity=".13"/>`,
    dot: `<circle cx="10" cy="12" r="5" fill="#fff" fill-opacity=".2"/><circle cx="30" cy="37" r="5" fill="#fff" fill-opacity=".2"/>`,
    snow: `<circle cx="8" cy="10" r="3" fill="#fff" fill-opacity=".8"/><circle cx="29" cy="30" r="4" fill="#fff" fill-opacity=".8"/><circle cx="14" cy="42" r="2" fill="#fff" fill-opacity=".8"/>`,
  }[pat || 'damask'];
  return `<pattern id="${id}" width="40" height="50" patternUnits="userSpaceOnUse">${d}</pattern><rect width="240" height="300" fill="${bg}"/><rect width="240" height="300" fill="url(#${id})"/>`;
};
const wrap = (body, m, frame, still, kind) => `<svg class="art ${kind} ${still ? 'still' : ''} ${m.act || ''}" style="--d:${-((uid * 1.7) % 6).toFixed(1)}s" viewBox="${frame ? '0 0 240 300' : '0 -4 240 304'}" aria-hidden="true">${frame ? wall(m.bg || '#f0a3b4', m.pat) : ''}${body}</svg>`;

/* ---------- estates, all of which are watching you ---------- */
const face = (x, y, r, dx = .3, dy = .3) => `${eye(x - r * 1.3, y, r, { dx, dy, fur: '#0000' })}${eye(x + r * 1.3, y + r * .2, r * 1.18, { dx, dy, fur: '#0000' })}`;
const horns = (x, y, s) => `<g transform="translate(${x - 120 * s} ${y - 95 * s}) scale(${s})">${antler('palm', '#f0c98a', -1)}${antler('palm', '#f0c98a', 1)}</g>`;
const ground = c => `<path d="M-6 262Q60 244 120 256T246 250L246 306 -6 306Z" fill="${c}" ${K}/>`;
const ESTATE = {
  barn: () => ground('#fff') + horns(120, 92, .8) + `<path d="M42 262L42 142 78 98 164 98 200 142 200 262Z" fill="#c8324f" ${K}/><path d="M164 98L200 142 200 262 172 262 172 142Z" ${shade}/><path d="M30 146L74 88 168 88 212 146" fill="none" ${K} style="stroke-width:12"/><path d="M84 262L84 196 158 196 158 262Z" fill="#7d1535" ${K}/><path d="M84 196L158 262M158 196L84 262" stroke="#fff" stroke-width="6"/>` + face(120, 144, 17, -.45, .2) + `<path d="M96 178Q120 170 146 180" fill="none" ${K}/><g class="blob"><path d="M96 262q10 -26 24 -6t24 6z" fill="#8ec63f" ${thin}/></g>`,
  outhouse: () => ground('#8fbf5a') + `<path d="M66 264L66 104 176 104 176 264Z" fill="#ffc52e" ${K}/><path d="M154 104h22v160h-22z" ${shade}/><path d="M52 108L120 50 190 108Z" fill="#e0315a" ${K}/><path d="M84 264L84 128 158 128 158 264Z" fill="#ffe08a" ${K}/><path d="M121 212c-18 -14 -20 -30 -8 -30 6 0 8 6 8 6s2 -6 8 -6c12 0 10 16 -8 30z" fill="${INK}"/><circle cx="148" cy="204" r="6" fill="#e0315a" ${thin}/>` + horns(120, 58, .5) + face(120, 152, 12, .5, -.1) + `<path d="M12 190q14 -14 10 -34M34 206q12 -12 6 -30M206 190q-12 -16 -4 -34M224 206q-12 -12 -4 -34" class="stink" fill="none" stroke="#6f9a3c" stroke-width="6" stroke-linecap="round"/>`,
  opera: () => ground('#5d7d4c') + `<path d="M22 262L22 170 218 170 218 262Z" fill="#7ee0da" ${K}/><path d="M34 170Q38 96 120 92 204 96 206 170Z" fill="#fff" ${K}/>${[42, 74, 150, 182].map(x => `<path d="M${x} 262L${x} 182 ${x + 16} 182 ${x + 16} 262Z" fill="#fff" ${thin}/>`).join('')}<path d="M98 262Q96 194 120 192 146 194 144 262Z" fill="#7d1535" ${K}/><path class="jaw" d="M106 262Q108 238 122 238T138 262Z" fill="#ff7d92" ${thin}/>` + horns(120, 100, .72) + face(120, 134, 17, 0, -.5) + `<path d="M-6 276q22 -12 42 0t42 0 42 0 42 0 42 0 42 0" fill="none" stroke="#8fbf5a" stroke-width="8"/><g class="zzz"><path d="M176 84l0 -34 20 -6 0 32" fill="none" ${K}/><circle cx="170" cy="86" r="7" fill="${INK}"/><circle cx="190" cy="78" r="7" fill="${INK}"/></g>`,
  cathedral: () => ground('#d8c7e6') + `<path d="M48 262L48 152 192 152 192 262Z" fill="#fff" ${K}/><path d="M168 152h24v110h-24z" ${shade}/><path d="M84 152C52 118 92 92 104 58 116 92 152 118 124 152Z" fill="#00a7a0" ${K}/><path d="M104 60C98 100 92 120 98 152M104 60C112 100 116 124 112 152" fill="none" ${thin}/><path d="M146 152L146 122 186 116 186 152Z" fill="#e8b28b" ${K}/><path d="M146 136h40M166 119v17M156 136v16M176 136v16" ${thin}/><path d="M204 262L204 66M226 262L226 66M196 92L234 92M196 140L234 140M196 190L234 190M204 92L226 140M226 140L204 190" fill="none" stroke="${INK}" stroke-width="5"/><path d="M98 262Q98 212 120 212T144 262Z" fill="#7d1535" ${K}/>` + horns(104, 66, .34) + face(120, 184, 15, .1, .5) + `<g transform="rotate(-5 62 244)"><rect x="18" y="222" width="72" height="34" rx="3" fill="#ffc52e" ${K}/><text x="54" y="237" font-size="12" font-weight="800" text-anchor="middle" font-family="Figtree,sans-serif" fill="${INK}">DONE</text><text x="54" y="250" font-size="12" font-weight="800" text-anchor="middle" font-family="Figtree,sans-serif" fill="${INK}">BY 1842</text></g>`,
  hermitage: () => ground('#fff') + `<path d="M28 262C24 150 70 112 122 112 180 112 216 154 212 262Z" fill="#8f8697" ${K}/><path d="M170 124C210 146 214 200 212 262L186 262C190 200 188 152 170 124Z" ${shade}/><path d="M66 262C64 192 88 168 120 168 156 168 176 192 172 262Z" fill="${INK}" ${K}/>` + horns(120, 116, .62) + face(120, 214, 17, 0, .05) + `<path d="M86 240Q120 256 156 240L150 262 90 262Z" fill="#d9d2dd" ${K}/><path d="M100 250l0 12M120 252l0 10M140 250l0 12" ${thin}/><g transform="rotate(6 196 226)"><path d="M194 262L194 226" ${K}/><rect x="160" y="196" width="70" height="34" rx="3" fill="#fff6d6" ${K}/><text x="195" y="218" font-size="14" font-weight="800" text-anchor="middle" font-family="Figtree,sans-serif" fill="${INK}">GO AWAY</text></g>`,
  bath: () => ground('#fff') + `<path d="M36 262L36 164 204 164 204 262Z" fill="#d99a4e" ${K}/><path d="M36 188H204M36 212H204M36 236H204" stroke="${INK}" stroke-opacity=".3" stroke-width="4"/><path d="M20 170L62 118 180 118 222 170Z" fill="#fff" ${K}/><path d="M152 118L152 78 180 78 180 118" fill="#e8b28b" ${K}/><path class="stink" d="M166 66q-14 -14 0 -26t0 -26" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="M94 262L94 226Q120 206 148 226L148 262Z" fill="#7d1535" ${K}/>` + horns(100, 122, .5) + face(120, 194, 14, .3, .4) + `<path d="M18 262Q14 230 38 230L82 230Q100 232 96 262Z" fill="#86c7e8" ${K}/><path d="M34 230Q36 208 56 210T78 230Z" fill="#9b6238" ${K}/><circle cx="50" cy="221" r="3" fill="${INK}"/><circle cx="62" cy="221" r="3" fill="${INK}"/>`,
  wing: () => ground('#8fbf5a') + `<path d="M16 262L16 194 92 194 92 262Z" fill="#fff" ${K}/><path d="M10 196L54 160 98 196Z" fill="#00a7a0" ${K}/><path d="M92 262L92 112 224 112 224 262Z" fill="#ff9dbb" ${K}/><path d="M200 112h24v150h-24z" ${shade}/><path d="M80 116L158 62 236 116Z" fill="#e0315a" ${K}/>${[106, 140, 174].map(x => `<path d="M${x} 250L${x} 210Q${x + 11} 198 ${x + 23} 210L${x + 23} 250Z" fill="#7ee0da" ${thin}/>`).join('')}` + horns(158, 72, .56) + face(158, 154, 18, -.6, .3) + `<path d="M128 184Q158 196 190 180" fill="none" ${K}/>` + face(54, 220, 8, .7, -.3) + `<path d="M44 244q10 -8 20 0" fill="none" ${K}/>`,
  shop: () => ground('#ffd98c') + `<path d="M40 262L40 146 202 146 202 262Z" fill="#fff" ${K}/><path d="M28 146L46 104 196 104 214 146Z" fill="#e0315a" ${K}/><path d="M28 146q15 22 31 0 15 22 31 0 15 22 31 0 15 22 31 0 15 22 31 0 15 22 31 0" fill="#fff" ${K}/><path d="M52 262L52 182 122 182 122 262Z" fill="#7ee0da" ${K}/><path d="M140 262L140 186 188 186 188 262Z" fill="#7d1535" ${K}/><g transform="translate(62 206) scale(.2)">${antler('palm', '#f0c98a', -1)}${antler('palm', '#f0c98a', 1)}<path d="${HEAD}" fill="#9b6238" ${K}/></g><path d="M100 262l0 -22 16 0 0 22z" fill="#ffc52e" ${thin}/>` + horns(121, 106, .6) + face(121, 126, 13, .2, .3) + `<rect x="66" y="66" width="0" height="0"/>`,
};
const estate = (m, o = {}) => wrap(ESTATE[m.build](), { pat: 'snow', ...m }, o.frame !== false, o.still, 'estate');
const paint = (m, o) => m.build ? estate(m, o) : moose(m, o);

/* A tiny flat head for seats and lists. */
const E = (x, y, r, o = {}) => ({ x, y, r, ...o });

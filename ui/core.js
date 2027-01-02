/* Sprite Forge - Zeichenkern
 * Reines JavaScript ohne Abhaengigkeiten, laeuft im Browser, in Tauri und in Node (Tests).
 * Jede Figur wird aus Teilen + Pose gezeichnet. Gezeichnet wird immer nach rechts,
 * links ist die gespiegelte Fassung. */
(function (root) {
'use strict';
// Kantenlaenge der Figur: 16, in den C64-Modi 20 (steht dort im Feld 24 x 21)
let S = 16, BIG = false, CX = 6;
const isC64 = c => c.mode === 'hires' || c.mode === 'hdither' || c.mode === 'multi';
const isMono = c => c.mode === 'bit' || c.mode === 'dither', canShadow = c => c.mode !== 'color' && c.mode !== 'multi';
// Grosse C64-Figuren: spr = 2 (immer zwei Sprites, hoch oder breit) oder 4 (bis zu vier, nichts wird schmaler)
const SPR = [1, 2, 4], bigC64 = c => isC64(c) && (c.spr === 2 || c.spr === 4), GN = 42;
const field = c => bigC64(c) ? { w: 48, h: 42, ox: 3, oy: 0 } : isC64(c) ? { w: 24, h: 21, ox: 2, oy: 1 } : { w: resOf(c), h: resOf(c), ox: 0, oy: 0 };
function setSize(c) { BIG = isC64(c) || resOf(c) > 32; S = BIG ? 20 : 16; CX = BIG ? 8 : 6; }

/* ---------- Materialien ---------- */
const M = { NONE: 0, SKIN: 1, HAIR: 2, TOP: 3, BOTTOM: 4, SHOES: 5, HAT: 6, ACCENT: 7, WEAPON: 8, DARK: 9, WHITE: 10, FX: 11, RED: 12, WOOD: 13, IRON: 14, GREY: 15, BLUE: 16, IRIS: 17 };
const COLOR_KEYS = ['skin', 'hair', 'top', 'bottom', 'shoes', 'hat', 'accent', 'weapon'];
const FIXED = { 9: '#000000', 10: '#ffffff', 11: '#ffe95c', 12: '#c8403c', 13: '#8e5029', 14: '#5a5a62', 15: '#b2b2b2', 16: '#3c8cdc', 17: '#3c8cdc' };
const EYES = { braun: '#5c3214', blau: '#3478d8', gruen: '#3a9a48', grau: '#70808c', gold: '#d89a20', rot: '#c83034', violett: '#8a44c8', tuerkis: '#28a8a8' };
const P = { FARM: 1, FLEG: 2, BACK: 3, NLEG: 4, TORSO: 5, SKIRT: 6, HEAD: 7, HAT: 8, WEAPON: 9, NARM: 10, FX: 11, HAIRBACK: 3 };

/* ---------- Paletten ---------- */
const PALETTES = {
  c64: { name: 'C64', colors: ['#000000', '#ffffff', '#813338', '#75cec8', '#8e3c97', '#56ac4d', '#2e2c9b', '#edf171', '#8e5029', '#553800', '#c46c71', '#4a4a4a', '#7b7b7b', '#a9ff9f', '#706deb', '#b2b2b2'] },
  zx: { name: 'ZX Spectrum', colors: ['#000000', '#0000d7', '#d70000', '#d700d7', '#00d700', '#00d7d7', '#d7d700', '#d7d7d7', '#0000ff', '#ff0000', '#ff00ff', '#00ff00', '#00ffff', '#ffff00', '#ffffff', '#000000'] },
  nes: { name: 'NES-artig', colors: ['#000000', '#fcfcfc', '#a81000', '#f83800', '#fca044', '#f8b800', '#fce0a8', '#503000', '#ac7c00', '#00a800', '#005800', '#0058f8', '#3cbcfc', '#6844fc', '#d800cc', '#7c7c7c'] },
  amiga: { name: 'Amiga-artig', colors: ['#000000', '#eeeeee', '#442211', '#885533', '#cc8855', '#ffcc99', '#aa1122', '#ee6622', '#ffcc33', '#226633', '#66bb44', '#223377', '#4488dd', '#99ddee', '#555566', '#9999aa'] },
  amiga32: { name: 'Amiga (64: Extra Halfbrite)', colors: null, c32: ['#000000', '#eeeeee', '#bbbbbb', '#888888', '#555555', '#332222', '#663322', '#995533', '#cc8855', '#eebb88', '#ffddbb', '#771111', '#bb2222', '#ee4433', '#ff8833', '#ffbb33', '#ffee66', '#114422', '#227733', '#44aa44', '#99dd66', '#115566', '#22aaaa', '#99eedd', '#112255', '#2244aa', '#4488ee', '#99ccff', '#441166', '#8833aa', '#cc66cc', '#ffaacc'] },
  nes64: { name: 'NES (55 Farben)', colors: null, c64: '7c7c7c 0000fc 0000bc 4428bc 940084 a80020 a81000 881400 503000 007800 006800 005800 004058 000000 bcbcbc 0078f8 0058f8 6844fc d800cc e40058 f83800 e45c10 ac7c00 00b800 00a800 00a844 008888 f8f8f8 3cbcfc 6888fc 9878f8 f878f8 f85898 f87858 fca044 f8b800 b8f818 58d854 58f898 00e8d8 787878 fcfcfc a4e4fc b8b8f8 d8b8f8 f8b8f8 f8a4c0 f0d0b0 fce0a8 f8d878 d8f878 b8f8b8 b8f8d8 00fcfc d8d8d8'.split(' ').map(h => '#' + h) },
  auto: { name: 'Passend zur Figur', colors: null },
  own: { name: 'Eigene', colors: null }
};
PALETTES.amiga32.c64 = PALETTES.amiga32.c32.concat(PALETTES.amiga32.c32.map(h => '#' + [1, 3, 5].map(i => (parseInt(h[i], 16) >> 1).toString(16).repeat(2)).join('')));
const DEPTHS = [16, 32, 64], depthOf = c => c.mode === 'color' && DEPTHS.includes(c.depth) ? c.depth : 16;
const palFor = (k, d) => k === 'own' || k === 'auto' ? true : d === 16 ? PALETTES[k].colors : PALETTES[k]['c' + d]; // gibt es die Palette in dieser Farbtiefe?
const C64_NAMES = ['Schwarz', 'Weiß', 'Rot', 'Türkis', 'Violett', 'Grün', 'Blau', 'Gelb', 'Orange', 'Braun', 'Hellrot', 'Dunkelgrau', 'Mittelgrau', 'Hellgrün', 'Hellblau', 'Hellgrau'];

function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const labCache = {};
function lab(h) {
  if (labCache[h]) return labCache[h];
  const [r, g, b] = hex2rgb(h).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return labCache[h] = [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function nearest(t, colors, ok) {
  let best = -1, bd = 1e9;
  colors.forEach((c, i) => {
    const q = lab(c); if (ok && !ok(q, i)) return;
    let d = (q[0] - t[0]) ** 2 + 1.6 * ((q[1] - t[1]) ** 2 + (q[2] - t[2]) ** 2);
    const tc = Math.hypot(t[1], t[2]), qc = Math.hypot(q[1], q[2]);
    if (tc > .03) d += qc < .02 ? .02 : .26 * (1 - (t[1] * q[1] + t[2] * q[2]) / (tc * qc)); else if (qc > .03) d += .05;
    if (d < bd - 1e-9) { bd = d; best = i; }
  });
  return best;
}
// Grundfarbe: Farbton zaehlt mehr als Helligkeit, damit Haut nicht grau wird
function match(hex, colors, ok, skin) {
  const t = lab(hex), tc = Math.hypot(t[1], t[2]), hue = Math.atan2(t[2], t[1]) * 57.3; let best = 0, bd = 1e9;
  if (skin && colors[2] === '#813338' && colors[10] === '#c46c71' && hue > 35 && hue < 80 && tc > .04 && tc < .12 && t[0] > .57) { const i = t[0] > .66 ? 10 : 8; if (!ok || ok(lab(colors[i]), i)) return i; } // Hauttoene
  colors.forEach((c, i) => {
    if (ok && !ok(lab(c), i)) return;
    const q = lab(c), qc = Math.hypot(q[1], q[2]); let d = (q[0] - t[0]) ** 2 + 2.5 * ((q[1] - t[1]) ** 2 + (q[2] - t[2]) ** 2);
    if (tc > .035 && qc < .02) d += .05; if (tc > .035 && qc > .02) d += .15 * (1 - (t[1] * q[1] + t[2] * q[2]) / (tc * qc));
    if (tc < .02 && qc > .03) d += .04;
    if (!skin && i === 10 && c === '#c46c71') d += .03; // Hellrot gehoert der Haut, rote Kleidung wird Rot
    if (d < bd - 1e-9) { bd = d; best = i; }
  });
  return best;
}
const C64_RAMP = [[0, 11], [15, 1], [9, 10], [14, 1], [6, 10], [11, 13], [0, 14], [8, 1], [9, 10], [0, 8], [8, 15], [0, 12], [11, 15], [5, 1], [6, 3], [12, 1]];
const rampCache = new Map();
function ramp(hex, colors, skin) {
  const key = hex + colors.join('') + !!skin;
  if (rampCache.has(key)) return rampCache.get(key);
  const base = match(hex, colors, null, skin);
  if (colors[2] === '#813338' && colors.join() === PALETTES.c64.colors.join()) { const r = [C64_RAMP[base][0], base, C64_RAMP[base][1]]; rampCache.set(key, r); return r; }
  const q = lab(colors[base]);
  const qc = Math.hypot(q[1], q[2]), kin = c => { const cc = Math.hypot(c[1], c[2]); return qc < .06 || cc < .045 || (q[1] * c[1] + q[2] * c[2]) / (qc * cc) > .3; }; // Schatten bleibt im Farbton, Gruen wird nicht orange
  let dark = nearest([q[0] * .72, q[1] * .9, q[2] * .9], colors, c => c[0] < q[0] - .04 && kin(c));
  let light = nearest([q[0] + (1 - q[0]) * .42, q[1] * .85, q[2] * .85], colors, c => c[0] > q[0] + .04 && c[0] < q[0] + .4 && kin(c) && (Math.hypot(q[1], q[2]) > .025 || Math.hypot(c[1], c[2]) < .04)); // Schwarz und Grau leuchten nie farbig auf
  if (dark < 0) dark = base; if (light < 0) light = base;
  const r = [dark, base, light]; rampCache.set(key, r); return r;
}

/* ---------- Zeichenpuffer ---------- */
class Buf {
  constructor() { this.m = new Uint8Array(S * S); this.p = new Uint8Array(S * S); this.f = new Uint8Array(S * S); }
  set(x, y, m, p, far) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= S || y >= S) return;
    const i = y * S + x; this.m[i] = m; this.p[i] = m ? p : 0; this.f[i] = far ? 1 : 0;
  }
  get(x, y) { return x < 0 || y < 0 || x >= S || y >= S ? 0 : this.m[y * S + x]; }
  row(y, x0, x1, m, p, far) { for (let x = Math.round(x0); x <= Math.round(x1); x++) this.set(x, y, m, p, far); }
  map(fn) { const b = new Buf(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (!this.m[i]) continue; const [nx, ny] = fn(x, y); if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; b.m[j] = this.m[i]; b.p[j] = this.p[i]; b.f[j] = this.f[i]; } return b; }
}
function line(b, x0, y0, x1, y1, w, m, p, far) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), flat = Math.abs(x1 - x0) > Math.abs(y1 - y0);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / (n || 1)), y = Math.round(y0 + (y1 - y0) * i / (n || 1));
    for (let k = 0; k < w; k++) flat && w > 1 ? b.set(x, y + k - (w > 2 ? 1 : 0), m, p, far) : b.set(x + k - (w > 2 ? 1 : 0), y, m, p, far);
  }
}
function joint(x0, y0, x1, y1, l, dir) { // Knie/Ellbogen, beide Haelften gleich lang
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || .01, h = Math.sqrt(Math.max(0, l * l - d * d / 4));
  return [(x0 + x1) / 2 + dy / d * h * dir, (y0 + y1) / 2 - dx / d * h * dir];
}

/* ---------- Bewegungen (Zeitachse: immer 8 Phasen, 2, 3 und 4 sind Auswahl daraus) ----------
 * Drei Phasen laufen hin und zurueck: 1-2-3-2. vor: nur vorwaerts (1-2-3), rueckwaerts saehe es falsch aus. */
const PICK = { 8: [0, 1, 2, 3, 4, 5, 6, 7] };
const BASE = {
  idle: { name: 'Stehen', p: { 2: [0, 4], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: .5 },
  walk: { name: 'Laufen', p: { 2: [0, 2], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: 1 },
  walkshoot: { name: 'Laufen + Schießen', p: { 2: [0, 2], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: 1 },
  shoot: { name: 'Stehen + Schießen', p: { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 4] }, fps: 1 },
  kneel: { name: 'Knien', p: { 2: [0, 4], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: .5 },
  kneelshoot: { name: 'Knien + Schießen', p: { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 4] }, fps: 1 },
  crawl: { name: 'Krabbeln', p: { 2: [0, 2], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: .8 },
  crawlshoot: { name: 'Krabbeln + Schießen', p: { 2: [0, 2], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: .8 },
  jump: { name: 'Springen', p: { 2: [2, 5], 3: [0, 2, 4], 4: [0, 2, 5, 7] }, fps: .9, once: true },
  die: { name: 'Sterben', p: { 2: [1, 7], 3: [1, 3, 7], 4: [0, 2, 4, 7] }, fps: .8, vor: true, once: true },
  climb: { name: 'Leiter', p: { 2: [0, 4], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: .8 },
  hurt: { name: 'Treffer', p: { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 5] }, fps: 1, once: true, extra: true },
  fall: { name: 'Fallen/Landen', p: { 2: [0, 5], 3: [0, 5, 7], 4: [0, 2, 5, 7] }, fps: .9, vor: true, once: true, extra: true },
  melee: { name: 'Nahkampf', p: { 2: [0, 3], 3: [1, 3, 4], 4: [0, 2, 3, 5] }, fps: 1.1, once: true, extra: true },
  throw: { name: 'Werfen', p: { 2: [2, 4], 3: [1, 3, 5], 4: [1, 2, 4, 6] }, fps: .9, once: true, extra: true },
  gehen: { name: 'Gehen', p: { 2: [0, 2], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: .7, extra: true },
  stance: { name: 'Kampfstellung', p: { 2: [0, 3], 3: [0, 1, 3], 4: [0, 1, 3, 5] }, fps: .8, fight: true },
  punch: { name: 'Schlag stehend', p: { 2: [1, 3], 3: [0, 2, 3], 4: [0, 1, 3, 5] }, fps: 1.2, once: true, fight: true },
  upper: { name: 'Aufwärtshaken', p: { 2: [1, 4], 3: [1, 2, 4], 4: [0, 1, 3, 4] }, fps: 1.1, once: true, fight: true },
  punchlow: { name: 'Schlag hockend', p: { 2: [1, 3], 3: [0, 2, 3], 4: [0, 1, 3, 5] }, fps: 1.2, once: true, fight: true },
  kick: { name: 'Tritt stehend', p: { 2: [2, 3], 3: [0, 2, 3], 4: [1, 2, 3, 5] }, fps: 1.1, once: true, fight: true },
  kickhigh: { name: 'Hoher Tritt', p: { 2: [2, 3], 3: [0, 2, 3], 4: [1, 2, 3, 5] }, fps: 1.1, once: true, fight: true },
  kicklow: { name: 'Tritt hockend', p: { 2: [1, 3], 3: [0, 2, 3], 4: [0, 2, 3, 5] }, fps: 1.1, once: true, fight: true },
  knee: { name: 'Kniestoß', p: { 2: [1, 3], 3: [0, 2, 3], 4: [0, 1, 3, 5] }, fps: 1.1, once: true, fight: true },
  jumpkick: { name: 'Sprungtritt', p: { 2: [2, 3], 3: [1, 2, 3], 4: [1, 2, 3, 5] }, fps: .9, once: true, fight: true },
  jumppunch: { name: 'Sprungschlag', p: { 2: [2, 3], 3: [1, 2, 3], 4: [1, 2, 3, 5] }, fps: .9, once: true, fight: true },
  block: { name: 'Abwehr stehend', p: { 2: [0, 3], 3: [0, 1, 3], 4: [0, 2, 3, 5] }, fps: .9, once: true, fight: true },
  blocklow: { name: 'Abwehr hockend', p: { 2: [0, 3], 3: [0, 1, 3], 4: [0, 2, 3, 5] }, fps: .9, once: true, fight: true },
  roll: { name: 'Rolle', p: { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 6] }, fps: 1.1, vor: true, fight: true },
  bow: { name: 'Verbeugung', p: { 2: [0, 3], 3: [0, 2, 4], 4: [0, 2, 3, 6] }, fps: .5, once: true, fight: true },
  win: { name: 'Sieg', p: { 2: [0, 3], 3: [0, 1, 3], 4: [0, 1, 3, 5] }, fps: .8, fight: true },
  shot: { name: 'Geschoss', p: { 2: [0, 2], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, fps: 1.2, obj: true },
  item: { name: 'Wurfobjekt', p: { 2: [0, 2], 3: [0, 3, 5], 4: [0, 2, 4, 6] }, fps: 1, vor: true, obj: true }
};
// Zielen in alle Richtungen: el = Winkel der Waffe, as = Bewegung, auf der die Haltung aufbaut
for (const [k, el, n] of [['du', 45, 'schräg oben'], ['up', 90, 'oben'], ['dd', -45, 'schräg unten'], ['dn', -90, 'unten']]) { BASE['aim' + k] = { ...BASE.shoot, name: 'Zielen ' + n, el, as: 'shoot', aim: true }; BASE['run' + k] = { ...BASE.walkshoot, name: 'Laufen + Zielen ' + n, el, as: 'walkshoot', aim: true }; }
const ROWS = [];
for (const k of ['idle', 'walk', 'walkshoot', 'shoot', 'kneel', 'kneelshoot', 'crawl', 'crawlshoot', 'jump', 'die'])
  for (const d of ['L', 'R']) ROWS.push({ id: k + d, base: k, dir: d, name: BASE[k].name + (d === 'L' ? ' links' : ' rechts') });
ROWS.push({ id: 'climb', base: 'climb', dir: '', name: 'Leiter' });
const FIGHTS = Object.keys(BASE).filter(k => BASE[k].fight);
for (const w of ['aim', 'run']) for (const k of ['du', 'up', 'dd', 'dn']) for (const d of ['L', 'R']) { const side = d === 'L' ? 'links' : 'rechts', v = k[1] === 'u' || k === 'up' ? 'oben' : 'unten'; ROWS.push({ id: w + k + d, base: w + k, dir: d, aim: true, name: (w === 'run' ? 'Laufen + ' : '') + 'Zielen ' + (k === 'up' || k === 'dn' ? v + ', Blick ' + side : side + ' ' + v) }); }
for (const k of ['hurt', 'fall', 'melee', 'throw', 'gehen', ...FIGHTS, 'shot', 'item']) for (const d of ['L', 'R']) ROWS.push({ id: k + d, base: k, dir: d, extra: BASE[k].extra, obj: BASE[k].obj, fight: BASE[k].fight, name: BASE[k].name + (d === 'L' ? ' links' : ' rechts') });
/* ---------- Neue Bewegungen ab 1.5, gezeichnet in bewegung.js ----------
 * neu = Gruppe, v = nur vorwaerts, o = einmal mit Pause, flip = Phasen mit Blick in die Gegenrichtung,
 * tier/boss: gibt es auch fuer Tiere und Monster bzw. Endgegner, waffe: nur mit diesen Waffen */
const GRUPPEN = { klettern: 'Klettern und Hängen', bewegen: 'Rennen, Rutschen, Schieben', luft: 'Wasser und Luft', waffen: 'Angriffe je Waffe', szenen: 'Kleine Szenen', tode: 'Besondere Tode', endboss: 'Endgegner-Angriffe' };
const LOOP = { 2: [0, 4], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, PENDEL = { 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 4, 6] }, WEG = { 2: [2, 6], 3: [1, 4, 7], 4: [0, 2, 4, 7] }, HIEB = { 2: [1, 3], 3: [1, 3, 5], 4: [0, 2, 3, 5] };
const NEUE = {
  klettern: { hang: ['An der Kante hängen', PENDEL, .5, { tier: 1 }], pullup: ['Hochziehen', WEG, .7, { tier: 1, v: 1, o: 1 }], rope: ['Seil klettern', LOOP, .8, { tier: 1 }], swing: ['Am Seil schwingen', PENDEL, .6], monkey: ['Hangeln', LOOP, .8, { tier: 1 }], wallslide: ['An der Wand rutschen', PENDEL, .8, { tier: 1 }], walljump: ['Wandsprung', { 2: [1, 4], 3: [1, 3, 5], 4: [0, 1, 3, 5] }, .8, { tier: 1, v: 1, o: 1, flip: [2, 3, 4, 5, 6, 7] }] },
  bewegen: { run: ['Rennen', { 2: [0, 2], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, 1.4, { tier: 1, boss: 1 }], brake: ['Abbremsen', { 2: [1, 6], 3: [0, 2, 6], 4: [0, 2, 4, 7] }, .9, { tier: 1, boss: 1, v: 1, o: 1 }], turn: ['Umdrehen', { 2: [1, 5], 3: [0, 3, 6], 4: [0, 2, 4, 7] }, .9, { tier: 1, boss: 1, v: 1, o: 1, flip: [4, 5, 6, 7] }], slide: ['Rutschen', { 2: [2, 4], 3: [1, 3, 6], 4: [0, 2, 4, 7] }, .8, { tier: 1, v: 1, o: 1 }], doublejump: ['Doppelsprung', { 2: [1, 4], 3: [1, 3, 5], 4: [0, 2, 4, 6] }, 1, { tier: 1, v: 1, o: 1 }], land: ['Landen', { 2: [2, 6], 3: [0, 2, 6], 4: [0, 2, 4, 6] }, .9, { tier: 1, boss: 1, v: 1, o: 1 }], push: ['Schieben', LOOP, .7, { tier: 1 }], pull: ['Ziehen', LOOP, .7, { tier: 1 }] },
  luft: { swim: ['Schwimmen', LOOP, .7, { tier: 1 }], dive: ['Tauchen', LOOP, .6, { tier: 1 }], drown: ['Ertrinken', { 2: [1, 6], 3: [1, 4, 7], 4: [0, 3, 5, 7] }, .6, { tier: 1, v: 1, o: 1 }], jetfly: ['Mit Jetpack fliegen', PENDEL, 1], chute: ['Am Fallschirm', PENDEL, .5] },
  waffen: { bowshot: ['Bogen spannen', { 2: [3, 5], 3: [1, 4, 5], 4: [1, 3, 5, 6] }, .8, { v: 1, o: 1, waffe: ['bogen'] }], stich: ['Zustechen', HIEB, 1.1, { v: 1, o: 1, waffe: ['speer', 'dolch', 'schwert', 'energie', 'katana', 'stab', 'besen', 'stock'] }], combo: ['Dreier-Kombo', { 2: [1, 6], 3: [1, 3, 6], 4: [0, 1, 3, 6] }, .8, { v: 1, o: 1, waffe: ['schwert', 'energie', 'katana', 'axt', 'hammer', 'keule', 'dolch', 'sense', 'stab', 'speer'] }], whip: ['Peitschenhieb', { 2: [1, 4], 3: [1, 4, 5], 4: [1, 2, 4, 5] }, .9, { v: 1, o: 1, waffe: ['peitsche'] }], reload: ['Nachladen', { 2: [1, 4], 3: [1, 3, 5], 4: [0, 2, 4, 6] }, .6, { v: 1, o: 1, waffe: ['pistole', 'gewehr', 'blaster', 'armkanone', 'strahler', 'werfer', 'minigun', 'saege'] }], zauber: ['Energieball laden', { 2: [2, 5], 3: [1, 3, 5], 4: [0, 2, 4, 5] }, .7, { v: 1, o: 1, waffe: ['keine', 'stab'] }] },
  szenen: { lever: ['Hebel ziehen', { 2: [1, 5], 3: [1, 3, 5], 4: [0, 2, 4, 6] }, .7, { v: 1, o: 1 }], door: ['Tür öffnen', { 2: [1, 6], 3: [1, 4, 7], 4: [0, 2, 4, 7] }, .6, { v: 1, o: 1 }], pickup: ['Aufheben', { 2: [2, 6], 3: [1, 3, 6], 4: [0, 2, 4, 6] }, .7, { tier: 1, v: 1, o: 1 }], drink: ['Trinken', { 2: [0, 4], 3: [0, 2, 4], 4: [0, 2, 4, 6] }, .5], talk: ['Reden', PENDEL, .6], wave: ['Winken', { 2: [1, 2], 3: [0, 1, 2], 4: [1, 2, 3, 4] }, .8], sit: ['Sitzen', LOOP, .4, { tier: 1 }], sleep: ['Schlafen', LOOP, .35, { tier: 1, boss: 1 }], bored: ['Langeweile', { 2: [1, 5], 3: [1, 3, 5], 4: [0, 2, 4, 6] }, .35, { tier: 1 }] },
  tode: { burn: ['Verbrennen', { 2: [2, 6], 3: [1, 4, 7], 4: [1, 3, 5, 7] }, .7, { tier: 1, boss: 1, v: 1, o: 1 }], shock: ['Stromschlag', { 2: [1, 2], 3: [1, 2, 7], 4: [0, 1, 2, 7] }, .8, { tier: 1, boss: 1, v: 1, o: 1 }], freeze: ['Einfrieren', { 2: [2, 7], 3: [1, 4, 7], 4: [1, 3, 5, 7] }, .6, { tier: 1, boss: 1, v: 1, o: 1 }], dust: ['Zu Staub zerfallen', { 2: [2, 6], 3: [1, 4, 7], 4: [1, 3, 5, 7] }, .7, { tier: 1, boss: 1, v: 1, o: 1 }] },
  endboss: { special: ['Spezialangriff', { 2: [1, 4], 3: [1, 3, 5], 4: [1, 3, 4, 6] }, .7, { nur: 'boss', v: 1, o: 1 }], bossend: ['Große Endexplosion', { 2: [2, 5], 3: [1, 4, 7], 4: [1, 3, 5, 7] }, .6, { nur: 'boss', v: 1, o: 1 }] }
};
for (const g in NEUE) for (const k in NEUE[g]) { const [name, p, fps, x = {}] = NEUE[g][k]; BASE[k] = { name, p, fps, neu: g, vor: !!x.v, once: !!x.o, flip: x.flip, tier: x.tier, boss: x.boss, nur: x.nur, waffe: x.waffe }; for (const d of ['L', 'R']) ROWS.push({ id: k + d, base: k, dir: d, neu: g, name: name + (d === 'L' ? ' links' : ' rechts') }); }
// Welche Bewegung passt zu welcher Figur? Reiter klettern nicht, Geschuetze laufen nicht, Boegen laden nicht nach
const OHNE_REITER = ['kneel', 'kneelshoot', 'crawl', 'crawlshoot', 'climb', 'slide', 'doublejump', 'push', 'pull', 'dive', 'drown', 'swim', 'jetfly', 'chute', 'lever', 'door', 'pickup', 'sit', 'sleep', 'land'];
function passt(c, base) {
  const b = BASE[base], k = c.kind; if (FALLEN.includes(k)) return ['idle', 'shoot', 'hurt', 'die', 'melee', 'shot', 'burn', 'shock', 'freeze', 'dust'].includes(base) || !!b.el && b.as === 'shoot' && k === 'geschuetz' || k === 'stachelkugel' && ['walk', 'gehen', 'run', 'jump', 'fall'].includes(base);
  if (!isCreature(k) && REITER.includes(c.unten) && (b.fight || b.neu === 'klettern' || OHNE_REITER.includes(base))) return false;
  if (!b.neu) return true; const boss = BOSSE.includes(k); if (b.nur === 'boss') return boss; if (boss) return !!b.boss; if (isCreature(k)) return !!b.tier; return !b.waffe || b.waffe.includes(c.weapon);
}
const FX = { feuerball: 'Feuerball', gross: 'Große Explosion', boden: 'Boden-Explosion', pilz: 'Pilzwolke', kette: 'Kettenexplosion', flamme: 'Flammensäule', muendung: 'Mündungsfeuer', funken: 'Funkenregen', treffer: 'Treffer-Stern', truemmer: 'Trümmer', rauch: 'Rauchwolke', staub: 'Staubwolke', welle: 'Druckwelle', plasma: 'Plasma-Explosion', blitz: 'Blitzschlag', eis: 'Eis-Splitter', gift: 'Giftwolke', wasser: 'Wasserfontäne', magie: 'Magie-Funkeln', sog: 'Schwarzes Loch', konfetti: 'Konfetti', pixel: 'Pixel-Zerfall' };
const FXROWS = Object.keys(FX).map(k => ({ id: 'fx_' + k, base: 'fx_' + k, dir: '', fx: k, name: FX[k] })); for (const k in FX) BASE['fx_' + k] = { name: FX[k], p: { 2: [1, 4], 3: [1, 3, 6], 4: [0, 2, 4, 6] }, fps: 1, once: true, vor: true };
const rowsFor = c => c.sheet === 'fx' ? FXROWS : c.sheet === 'gesicht' ? GSROWS : ROWS.filter(r => (!r.extra || c.extras) && (!r.obj || c.objects) && (!r.fight || c.fight) && (!r.aim || c.aim) && (!r.neu || c[r.neu]) && passt(c, r.base));
// Gesichter: fuenf Blickrichtungen mal sieben Stimmungen, gezeichnet in gesicht.js
const STIMMUNG = { ruhe: ['Ruhig', { 2: [0, 5], 3: [0, 3, 5], 4: [0, 2, 4, 5] }, .35], reden: ['Reden', { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] }, .8], lachen: ['Lachen', { 2: [0, 1], 3: [0, 1, 3], 4: [0, 1, 2, 3] }, .7], wut: ['Wütend', { 2: [0, 3], 3: [0, 1, 3], 4: [0, 1, 2, 3] }, .8], trauer: ['Traurig', { 2: [0, 5], 3: [0, 3, 5], 4: [0, 2, 4, 6] }, .4], schreck: ['Erschrocken', { 2: [0, 3], 3: [0, 2, 3], 4: [0, 2, 3, 4] }, .7], schmerz: ['Schmerz', { 2: [0, 2], 3: [0, 2, 5], 4: [0, 2, 4, 5] }, .7] };
const GSROWS = []; for (const s in STIMMUNG) { const [name, p, fps] = STIMMUNG[s]; for (const r of ['v', 'h', 's']) BASE[`g${r}_${s}`] = { name, p, fps, gs: s, vor: false }; for (const [r, d, t] of [['v', '', 'von vorn'], ['h', 'L', 'vorn links'], ['h', 'R', 'vorn rechts'], ['s', 'L', 'links'], ['s', 'R', 'rechts']]) GSROWS.push({ id: `g${r}_${s}${d}`, base: `g${r}_${s}`, dir: d, gs: s, name: `${name}: ${t}` }); }
// Sechs Phasen: Schrittfolgen gleichmaessig (je Schritt drei Bilder), Schwingen mit beiden Umkehrpunkten, einmalige Ablaeufe
// vom ersten bis zum letzten Bild. Alles andere behaelt die Posen der vier Phasen und fuellt die groessten Luecken.
function sechs(b) {
  const q = b.p[4]; if (q.join() === '0,2,4,6') return b.once ? [0, 1, 3, 4, 6, 7] : b.p[2].join() === '2,6' ? [0, 2, 3, 4, 6, 7] : [0, 1, 3, 4, 5, 7];
  const l = q.slice(), gern = i => b.p[2].includes(i) || b.p[3].includes(i);
  while (l.length < 6) { let best = -1, w = -1; for (let i = 0; i < 8; i++) { if (l.includes(i)) continue; let v = 1, h = 1; while (!l.includes((i - v + 8) % 8)) v++; while (!l.includes((i + h) % 8)) h++; const g = (v + h) * 10 - Math.abs(v - h) * 2 + (gern(i) ? 1 : 0); if (g > w) { w = g; best = i; } } l.push(best); l.sort((a, c) => a - c); }
  return l;
}
for (const k in BASE) BASE[k].p[6] = sechs(BASE[k]);
const phasesOf = (base, n) => n === 8 ? PICK[8] : BASE[base].p[n];
// Reihenfolge beim Abspielen, bei drei Phasen wird Bild 2 zweimal gezeigt
const PHASEN = [2, 3, 4, 6, 8], playOf = (base, n) => n === 3 && !BASE[base].vor ? [0, 1, 2, 1] : Array.from({ length: n }, (_, i) => i);

/* ---------- Auswahllisten ---------- */
const OPT = {
  kind: { mensch: 'Mensch', roboter: 'Roboter', goblin: 'Goblin / Ork', alien: 'Alien', monster: 'Monster', skelett: 'Skelett', tier: 'Tiermensch', affe: 'Affe', katze: 'Katze', hund: 'Hund', fuchs: 'Fuchs', baer: 'Bär', ratte: 'Ratte', hase: 'Hase', schwein: 'Schwein', krokodil: 'Krokodil', huhn: 'Huhn', vogel: 'Vogel', frosch: 'Frosch', schlange: 'Schlange', schildkroete: 'Schildkröte', krabbe: 'Krabbe', skorpion: 'Skorpion', dino: 'Dino', drache: 'Drache', geist: 'Geist', drohne: 'Drohne', ufo: 'Ufo', qualle: 'Weltraumqualle', dreibein: 'Dreibein', flausch: 'Flauschball', stielauge: 'Stielaugen-Schnecke', radbot: 'Rad-Roboter', kugelbot: 'Kugel-Roboter', laufbot: 'Lauf-Roboter', minibot: 'Mini-Roboter', schleim: 'Schleim', spinne: 'Spinne', flieger: 'Fledermaus', auge: 'Augenmonster', pilz: 'Pilzwesen', wurm: 'Wurm', krake: 'Krake', zerberus: 'Zerberus', mantikor: 'Mantikor', hydra: 'Hydra', golem: 'Golem', yeti: 'Yeti', baumgeist: 'Baumgeist', kaktus: 'Kaktusmonster', schatten: 'Schattenwesen', flammengeist: 'Flammengeist', mimik: 'Mimik (Truhe)', raubpflanze: 'Raubpflanze', kaefer: 'Riesenkäfer', tausendfuss: 'Tausendfüßler', schnecke: 'Riesenschnecke', fledermaus: 'Riesenfledermaus', titan: 'Kampfkoloss (Endgegner)', riesenschaedel: 'Riesenschädel (Endgegner)', leviathan: 'Leviathan (Endgegner)', spinnenkoenigin: 'Spinnenkönigin (Endgegner)', lavakoloss: 'Lavakoloss (Endgegner)', festung: 'Panzerfestung (Endgegner)', mutterhirn: 'Mutterhirn (Endgegner)', seeschlange: 'Seeschlange (Endgegner)', daemonenfuerst: 'Dämonenfürst (Endgegner)', augenkoloss: 'Augenkoloss (Endgegner)', riesenmantis: 'Riesenmantis (Endgegner)', mutterschiff: 'Mutterschiff (Endgegner)', geschuetz: 'Selbstschussanlage', wandkanone: 'Wandkanone', stachelkugel: 'Stachelkugel', roehrenpflanze: 'Röhrenpflanze', flammenduese: 'Flammendüse', saegeblatt: 'Sägeblatt' },
  sex: { m: 'Mann', w: 'Frau' },
  size: { klein: 'Klein', mittel: 'Mittel', gross: 'Groß' },
  brust: { klein: 'Klein', normal: 'Normal', gross: 'Groß' },
  build: { schlank: 'Schlank', normal: 'Normal', muskel: 'Mit Muskeln', maechtig: 'Mächtig' },
  age: { jung: 'Jung', erwachsen: 'Erwachsen', alt: 'Alt' },
  hair: { glatze: 'Glatze', igel: 'Stoppeln', kurz: 'Kurz', scheitel: 'Seitenscheitel', topf: 'Topfschnitt', tolle: 'Tolle', sidecut: 'Sidecut', mittel: 'Mittellang', vokuhila: 'Vokuhila', lang: 'Lang', pony: 'Lang mit Pony', wellen: 'Lange Wellen', mega: 'Sehr lang', boden: 'Bodenlang', wild: 'Wilde Mähne', dread: 'Dreadlocks', zopf: 'Zopf', pferd: 'Hoher Pferdeschwanz', langzopf: 'Langer Flechtzopf', schwaenze: 'Zwei Zöpfe', knoten: 'Samurai-Knoten', turm: 'Turmfrisur', zoepfe: 'Geflochtene Zöpfe', dutt: 'Dutt', bob: 'Bob', locken: 'Locken', stachel: 'Stacheln', halb: 'Halbglatze', iro: 'Irokese', afro: 'Afro', held: 'Heldenmähne', asym: 'Asymmetrisch', doppeldutt: 'Zwei Dutts', seitzopf: 'Seitlicher Zopf', kranz: 'Flechtkranz', tiefpferd: 'Tiefer Pferdeschwanz', wellenpferd: 'Gewellter Pferdeschwanz', krauspferd: 'Krauser Pferdeschwanz', flechtpferd: 'Hoher Flechtzopf', bubble: 'Bubble-Zopf', rattenschwanz: 'Zwei kurze Zöpfe' },
  hat: { keine: 'Keine', helm: 'Helm', raumhelm: 'Raumhelm', ritter: 'Ritterhelm', wikinger: 'Hörnerhelm', muetze: 'Mütze', cap: 'Kappe', hut: 'Hut', cowboy: 'Cowboyhut', zylinder: 'Zylinder', zauberhut: 'Zauberhut', krone: 'Krone', stirnband: 'Stirnband', kapuze: 'Kapuze', bauhelm: 'Bauhelm', koch: 'Kochmütze', schirm: 'Schirmmütze', barett: 'Barett', bandana: 'Kopftuch', turban: 'Turban', fez: 'Fez', sombrero: 'Sombrero', federhut: 'Federhut', pharao: 'Pharaonentuch', kopfhoerer: 'Kopfhörer', blumen: 'Blumenkranz', geweih: 'Geweih', schein: 'Heiligenschein', stroh: 'Strohhut', schleife: 'Haarschleife', santa: 'Weihnachtsmütze', tiara: 'Diadem', bade: 'Badekappe', haube: 'Häubchen', pilot: 'Fliegerkappe' },
  brille: { keine: 'Keine', brille: 'Brille', rund: 'Runde Brille', sonnen: 'Sonnenbrille', schutz: 'Schutzbrille', stirn: 'Schutzbrille auf der Stirn', drei: '3D-Brille', monokel: 'Monokel', cyber: 'Cyber-Visier', klappe: 'Augenklappe' },
  top: { kurz: 'Kurzes Hemd', lang: 'Langes Hemd', frei: 'Freier Oberkörper', muskelshirt: 'Muskelshirt', anzug: 'Anzug', raumanzug: 'Raumanzug', ruestung: 'Rüstung', mantel: 'Mantel', weste: 'Weste', latz: 'Latzhose', streifen: 'Streifenhemd', warn: 'Warnweste', trikot: 'Trikot', gi: 'Karateanzug', tarn: 'Tarnhemd', fell: 'Felltop', mini: 'Minishirt (bauchfrei)', traeger: 'Trägertop', bikini: 'Bikini-Oberteil', badeanzug: 'Badeanzug', korsett: 'Korsett', bluse: 'Bluse', pulli: 'Rollkragenpullover', hoodie: 'Kapuzenpulli', jacke: 'Offene Jacke', leder: 'Lederjacke', matrose: 'Matrosenhemd', kimono: 'Kimono', toga: 'Toga', netz: 'Netzhemd', schuerze: 'Hemd mit Schürze' },
  bottom: { hose: 'Hose', kurzhose: 'Kurze Hose', rock: 'Rock', kleid: 'Kleid', robe: 'Robe / langes Kleid', schurz: 'Lendenschurz', minirock: 'Minirock', falten: 'Faltenrock', langrock: 'Langer Rock', tutu: 'Tutu', hotpants: 'Hotpants', slip: 'Bikinihose', badehose: 'Badehose', leggings: 'Leggings', schlag: 'Schlaghose', cargo: 'Cargohose', sport: 'Jogginghose' },
  schuh: { schuhe: 'Schuhe', turn: 'Turnschuhe', stiefel: 'Stiefel', hoch: 'Hohe Stiefel', sandalen: 'Sandalen', absatz: 'Absatzschuhe', raketen: 'Raketenstiefel', barfuss: 'Barfuß', flip: 'Flip-Flops', ballerina: 'Ballerinas', plateau: 'Plateaustiefel', roll: 'Rollschuhe' },
  hand: { keine: 'Bloße Hände', handschuh: 'Handschuhe', box: 'Boxhandschuhe', bandage: 'Bandagen', lang: 'Lange Handschuhe', krallen: 'Krallen' },
  weapon: { keine: 'Keine (Energieball)', pistole: 'Pistole', gewehr: 'Gewehr', blaster: 'Blaster', armkanone: 'Armkanone', bogen: 'Bogen', stab: 'Zauberstab', schwert: 'Schwert', energie: 'Energieschwert', axt: 'Axt', hammer: 'Hammer', speer: 'Speer', strahler: 'Strahlenpistole', werfer: 'Raketenwerfer', katana: 'Katana', dolch: 'Dolch', keule: 'Keule', sense: 'Sense', besen: 'Hexenbesen', minigun: 'Minigun', saege: 'Kettensäge', peitsche: 'Peitsche', stock: 'Gehstock' },
  wurf: { stein: 'Stein', messer: 'Messer', granate: 'Granate', bombe: 'Bombe', ball: 'Ball', knochen: 'Knochen' },
  back: { keiner: 'Nichts', rucksack: 'Rucksack', jetpack: 'Jetpack', umhang: 'Umhang', fluegel: 'Engelsflügel', schwingen: 'Fledermausflügel', koecher: 'Köcher', klinge: 'Schwert auf dem Rücken', schild: 'Schild', gitarre: 'Gitarre' },
  auge: { braun: 'Braun', blau: 'Blau', gruen: 'Grün', grau: 'Grau', gold: 'Gold', rot: 'Rot', violett: 'Violett', tuerkis: 'Türkis' },
  ohr: { normal: 'Normal', elf: 'Elfenohren', katze: 'Katzenohren', hase: 'Hasenohren', fuchs: 'Fuchsohren', hoerner: 'Teufelshörner', widder: 'Widderhörner', antennen: 'Antennen' },
  schweif: { keiner: 'Keiner', katze: 'Katzenschwanz', fuchs: 'Fuchsschwanz', hase: 'Hasenpuschel', teufel: 'Teufelsschwanz', echse: 'Drachenschwanz' },
  schmuck: { keiner: 'Keiner', schal: 'Schal', halstuch: 'Halstuch', krawatte: 'Krawatte', fliege: 'Fliege', kette: 'Goldkette', perlen: 'Perlenkette', medaille: 'Medaille', amulett: 'Amulett', choker: 'Halsband', ohrringe: 'Ohrringe' },
  bein: { keine: 'Keine', knie: 'Kniestrümpfe', over: 'Overknees', strumpf: 'Strumpfhose', netz: 'Netzstrümpfe', ringel: 'Ringelstrümpfe', stulpen: 'Stulpen', schoner: 'Knieschoner' }
};
/* Kleidung: s Aermel (0 keine, .35 kurz, .62 halb, 1 lang), haut freie Haut (1 Bauch, 2 nur Brustband, 3 Schultern), offen Hemd darunter sichtbar */
const TOPS = { mini: { s: .35, haut: 1 }, traeger: { s: 0, haut: 3 }, bikini: { s: 0, haut: 2 }, badeanzug: { s: 0, haut: 3, suit: 1 }, korsett: { s: 0, haut: 3 }, bluse: { s: 1 }, pulli: { s: 1 }, hoodie: { s: 1, weit: .5 }, jacke: { s: 1, offen: 1 }, leder: { s: 1, offen: 1 }, matrose: { s: .62 }, kimono: { s: 1, weit: 1.3 }, toga: { s: 0 }, netz: { s: 1 }, schuerze: { s: .35 } };
const PANTS = ['hose', 'leggings', 'schlag', 'cargo', 'sport'], SHORTS = ['kurzhose', 'hotpants', 'badehose', 'slip'], SKIRTS = ['rock', 'schurz', 'minirock', 'falten', 'tutu'], GOWNS = ['robe', 'langrock'];
const gownMat = c => c.bottom === 'langrock' ? M.BOTTOM : M.TOP;
const SHOWS_HIP = c => c.top !== 'raumanzug';
// Knappe Kleidung gibt es nur an erwachsenen Figuren; junge und kleine Menschen tragen dann die geschlossene Variante
const KNAPP = { top: { frei: 'kurz', fell: 'kurz', muskelshirt: 'kurz', mini: 'kurz', bikini: 'kurz', badeanzug: 'trikot', korsett: 'kurz', traeger: 'kurz', netz: 'lang' }, bottom: { schurz: 'kurzhose', minirock: 'rock', hotpants: 'kurzhose', slip: 'kurzhose' }, bein: { netz: 'keine', over: 'knie' } }, NUR_JUNG = ['frei', 'fell', 'muskelshirt', 'schurz'];
function dress(c) {
  const y = c.age === 'jung', k = c.size === 'klein'; if (c.kind !== 'mensch') return c; let o = c.bottom === 'keine' ? { ...c, bottom: y || k ? 'kurzhose' : 'slip' } : c; if (!y && !k) return o; // Menschen tragen immer etwas
 
  for (const q in KNAPP) { const v = KNAPP[q][c[q]]; if (v && (y || !NUR_JUNG.includes(c[q]))) { if (o === c) o = { ...c }; o[q] = v; } } return o;
}
const FACES = {
  mensch: { normal: 'Normal', streng: 'Streng', freundlich: 'Freundlich', kinnbart: 'Kinnbart', vollbart: 'Vollbart', schnurrbart: 'Schnurrbart', narbe: 'Narbe', maske: 'Maske', bemalt: 'Kriegsbemalung', sommer: 'Sommersprossen', muede: 'Müde', dreitage: 'Dreitagebart', cyborg: 'Cyborg', zombie: 'Zombie' },
  roboter: { visier: 'Visier', augen: 'Zwei Augen', zyklop: 'Ein Auge', grimasse: 'Gitter-Mund', scanner: 'Scanner', kuppel: 'Kuppelkopf', schirm: 'Bildschirm', spitz: 'Spitzkopf', kiefer: 'Eisenkiefer' },
  goblin: { grinsen: 'Grinsend', boese: 'Böse', hauer: 'Mit Hauern', einauge: 'Einäugig', bart: 'Bart', bemalt: 'Kriegsbemalung', nase: 'Riesennase' },
  alien: { gross: 'Große Augen', drei: 'Drei Augen', zyklop: 'Ein Auge', tentakel: 'Tentakel-Mund', vier: 'Vier Augen', stiel: 'Stielaugen', insekt: 'Insekt', hirn: 'Riesenhirn', fisch: 'Fischkopf', schnabel: 'Schnabel' },
  monster: { zaehne: 'Reißzähne', hoerner: 'Hörner', zyklop: 'Zyklop', maul: 'Großes Maul', ork: 'Ork', kuerbis: 'Kürbiskopf', minotaur: 'Minotaurus', vielaug: 'Viele Augen' },
  skelett: { normal: 'Leere Augen', gluehend: 'Glühende Augen' },
  tier: { wolf: 'Wolf', katze: 'Katze', echse: 'Echse' },
  affe: { normal: 'Normal', boese: 'Böse', frech: 'Frech' },
  viech: { normal: 'Normal', boese: 'Böse', muede: 'Müde' },
  geschuetz: { normal: 'Ein Rohr', zwei: 'Zwei Rohre', rakete: 'Raketen' }, wandkanone: { normal: 'Rund', drache: 'Drachenkopf' }, stachelkugel: { normal: 'Stahl', kette: 'An der Kette' }, roehrenpflanze: { normal: 'Normal', boese: 'Böse' }, flammenduese: { normal: 'Aus dem Boden', seite: 'Zur Seite' }, saegeblatt: { normal: 'Auf Schiene', arm: 'Am Arm' },
  wesen: { normal: 'Normal', boese: 'Böse', muede: 'Müde', zyklop: 'Ein Auge' }
};
const ANIMALS = ['katze', 'hund', 'fuchs', 'baer', 'ratte', 'hase', 'schwein', 'krokodil', 'huhn', 'vogel', 'frosch', 'schlange', 'schildkroete', 'krabbe', 'skorpion'];
const FANTASTIC = ['dino', 'drache', 'geist', 'drohne', 'ufo', 'qualle', 'dreibein', 'flausch', 'stielauge', 'radbot', 'kugelbot', 'laufbot'], BOTS = ['minibot', 'drohne', 'radbot', 'kugelbot', 'laufbot'];
// Neue Monster: in jedem Stil aus wesen.js gezeichnet
const NEU = ['zerberus', 'mantikor', 'hydra', 'golem', 'yeti', 'baumgeist', 'kaktus', 'schatten', 'flammengeist', 'mimik', 'raubpflanze', 'kaefer', 'tausendfuss', 'schnecke', 'fledermaus'];
// Endgegner aus bosse.js
const BOSSE = ['titan', 'riesenschaedel', 'leviathan', 'spinnenkoenigin', 'lavakoloss', 'festung', 'mutterhirn', 'seeschlange', 'daemonenfuerst', 'augenkoloss', 'riesenmantis', 'mutterschiff'];
// Geschuetze und Fallen aus fallen.js, Reittiere und Fahrzeuge aus reiter.js
const FALLEN = ['geschuetz', 'wandkanone', 'stachelkugel', 'roehrenpflanze', 'flammenduese', 'saegeblatt'], REITER = ['reitpferd', 'motorrad', 'reitdrache', 'mech'];
const KLEINE = [...ANIMALS, ...FANTASTIC, ...NEU, 'minibot', 'schleim', 'spinne', 'flieger', 'auge', 'pilz', 'wurm', 'krake'], CREATURES = [...KLEINE, ...BOSSE, ...FALLEN]; const MONSTER_NEU = [...NEU, ...BOSSE]; NEU.push(...BOSSE, ...FALLEN);
const isCreature = k => CREATURES.includes(k);
const facesOf = k => FACES[k] || (ANIMALS.includes(k) || k === 'dino' || k === 'drache' ? FACES.viech : FACES.wesen);

/* ---------- Kopf ---------- */
// Feld 14 x 16, Gesicht liegt bei (OX..OX+5, OY..OY+5)
const OX = 4, OY = 5, HW = 14, HH = 24;
const HAIR_HATS = ['keine', 'stirnband', 'krone', 'kopfhoerer', 'blumen', 'geweih', 'schein', 'schleife', 'tiara', 'haube'], GLASS_KINDS = ['mensch', 'goblin', 'affe', 'tier', 'skelett'];
function buildHead(c, o) {
  const g = new Uint8Array(HW * HH), q = new Uint8Array(HW * HH), back = new Uint8Array(HW * HH);
  const px = (x, y, m, part) => { x += OX; y += OY; if (x >= 0 && y >= 0 && x < HW && y < HH) { g[y * HW + x] = m; q[y * HW + x] = part || P.HEAD; } };
  const bk = (x, y, m) => { x += OX; y += OY; if (x >= 0 && y >= 0 && x < HW && y < HH) back[y * HW + x] = m; };
  const run = (y, a, b, m, part) => { for (let x = a; x <= b; x++) px(x, y, m, part); };
  const hurt = o.hurt, k = c.kind, sw = o.sway || 0, fem = c.sex === 'w';
  const eye = (x, y0, h, m) => { if (hurt) { run(3, x - 1, x + 1, M.DARK); return; } for (let i = 0; i < h; i++) px(x, y0 + i, m || M.DARK); };
  const skull = (m) => { run(0, 1, 4, m); for (let y = 1; y < 5; y++) run(y, 0, 5, m); run(5, 1, 4, m); };

  const glasses = () => {
    const g_ = c.brille; if (!g_ || g_ === 'keine') return; const D = M.DARK, W_ = M.WHITE, A_ = M.ACCENT, G_ = M.WEAPON;
    if (g_ === 'stirn') { run(0, 0, 2, G_, P.HAT); run(0, 3, 5, A_, P.HAT); run(-1, 3, 4, G_, P.HAT); return; }
    if (g_ === 'klappe') { run(1, 3, 5, D); px(2, 2, D); run(2, 3, 4, D); run(3, 3, 4, D); return; }
    if (g_ === 'cyber') { run(1, 2, 5, G_); run(2, 1, 6, A_); run(3, 2, 3, G_); return; }
    if (g_ === 'sonnen') { run(2, 2, 5, D); px(4, 3, D); px(5, 3, D); return; }
    if (hurt) return;
    if (g_ === 'brille') { run(2, 1, 2, D); px(3, 2, W_); px(5, 2, W_); px(3, 3, W_); px(5, 3, W_); px(4, 2, D); px(4, 3, D); }
    if (g_ === 'rund') { run(2, 1, 2, A_); run(1, 3, 5, A_); px(3, 2, A_); px(5, 2, A_); run(3, 3, 5, A_); px(4, 2, D); }
    if (g_ === 'schutz') { run(2, 0, 2, A_); run(1, 3, 5, G_); run(2, 3, 5, W_); px(4, 2, D); run(3, 3, 5, G_); }
    if (g_ === 'drei') { run(1, 3, 5, W_); run(2, 1, 2, W_); px(3, 2, M.RED); px(3, 3, M.RED); px(4, 2, W_); px(4, 3, W_); px(5, 2, M.BLUE); px(5, 3, M.BLUE); }
    if (g_ === 'monokel') { px(4, 1, M.FX); px(3, 2, M.FX); px(5, 2, M.FX); px(4, 3, M.FX); px(4, 2, D); px(3, 4, M.FX); px(2, 5, M.FX); }
  };
  if (k === 'mensch') {
    skull(M.SKIN);
    const f = c.face;
    if (c.age === 'alt') { px(5, 4, M.SKIN); px(6, 3, M.SKIN); }
    if (f === 'zombie') { hurt ? eye(4) : (px(4, 2, M.WHITE), px(3, 2, M.DARK), px(4, 3, M.WHITE)); px(3, 5, M.DARK); px(4, 4, M.RED); px(1, 3, M.RED); }
    else if (f === 'streng') { px(3, 1, M.HAIR); run(2, 3, 5, M.HAIR); eye(4, 3, 1); }
    else if (f === 'cyborg') { run(1, 2, 5, M.WEAPON); run(2, 2, 5, M.WEAPON); run(3, 2, 3, M.WEAPON); hurt ? eye(4) : run(2, 4, 5, M.RED); }
    else if (f === 'muede') { eye(4, 3, 1); px(3, 2, M.SKIN); }
    else eye(4, 2, 2);
    if (f === 'bemalt') { run(3, 1, 3, M.RED); run(4, 2, 3, M.RED); } if (f === 'sommer') { px(3, 3, M.WOOD); px(2, 4, M.WOOD); } if (f === 'dreitage') { px(1, 4, M.HAIR); px(3, 5, M.HAIR); px(2, 5, M.HAIR); }
    if (fem && !hurt && ['normal', 'freundlich', 'narbe'].includes(f)) { px(5, 2, M.DARK); px(5, 4, M.RED); }
    if (f === 'freundlich' && !fem) { px(4, 5, M.RED); px(5, 4, M.RED); }
    if (f === 'narbe') { px(2, 2, M.RED); px(3, 3, M.RED); px(3, 4, M.RED); }
    if (f === 'kinnbart') { run(5, 2, 4, M.HAIR); px(5, 5, M.HAIR); }
    if (f === 'schnurrbart') { run(4, 3, 6, M.HAIR); }
    if (f === 'vollbart') { px(0, 3, M.HAIR); run(4, 0, 5, M.HAIR); px(4, 4, M.SKIN); run(5, 0, 5, M.HAIR); run(6, 2, 4, M.HAIR); }
    if (f === 'maske') { for (let y = 3; y < 5; y++) run(y, 0, 5, M.ACCENT); run(5, 1, 4, M.ACCENT); eye(4, 2, 1); }
    glasses();
    // Haare
    let h = c.hair; if (!HAIR_HATS.includes(c.hat)) { h = { stachel: 'kurz', locken: 'kurz', dutt: 'kurz', tolle: 'kurz', held: 'kurz', doppeldutt: 'kurz', kranz: 'kurz', asym: 'bob', seitzopf: 'zopf', knoten: 'kurz', turm: 'kurz', scheitel: 'kurz', wild: 'lang', pony: 'lang', pferd: 'zopf', tiefpferd: 'zopf', wellenpferd: 'zopf', krauspferd: 'zopf', flechtpferd: 'langzopf', bubble: 'langzopf', rattenschwanz: 'kurz', sidecut: 'igel' }[h] || h; if (h === 'iro') h = 'glatze'; if (h === 'afro') h = 'mittel'; }
    if (h === 'halb') { run(1, 0, 0, M.HAIR); run(2, 0, 1, M.HAIR); run(3, 0, 1, M.HAIR); px(0, 4, M.HAIR); }
    if (h !== 'glatze' && !['iro', 'halb', 'igel', 'sidecut'].includes(h)) {
      run(0, 1, 4, M.HAIR); run(1, 0, 3, M.HAIR); run(2, 0, 1, M.HAIR); px(0, 3, M.HAIR);
      if (fem) { px(4, 1, M.HAIR); }
    }
    if (h === 'mittel') { run(-1, 1, 3, M.HAIR); run(0, 0, 5, M.HAIR); for (let y = 1; y < 6; y++) run(y, -1, y < 5 ? 1 : 0, M.HAIR); }
    if (h === 'lang') { run(-1, 1, 3, M.HAIR); run(0, 0, 5, M.HAIR); for (let y = 1; y < 6; y++) run(y, -1, 1, M.HAIR); for (let y = 5; y < 10; y++) for (let x = -2; x < 1; x++) if (!(y === 9 && x === 0)) bk(x + (y > 7 ? sw : 0), y, M.HAIR); }
    if (h === 'zopf') { run(-1, 1, 3, M.HAIR); px(-1, 1, M.ACCENT); bk(-2, 1, M.HAIR); for (let y = 2; y < 7; y++) { bk(-2 + (y > 3 ? sw : 0), y, M.HAIR); if (y < 5) bk(-3 + (y > 3 ? sw : 0), y, M.HAIR); } }
    // langes Haar im Ruecken: n Zeilen ab dem Nacken, w breit, unten schwingt es mit
    const fall = (n, w, wave) => { for (let y = 1; y < 5 + n; y++) for (let x = -w; x < 1; x++) { const d = y - 5; if (d < 0 && x < -1 || d === n - 1 && x === -w) continue; bk(x + (d > 2 ? sw : 0) - (wave && d >= 0 && d % 4 > 1 ? 1 : 0), y, M.HAIR); } };
    const cover = () => { run(-1, 1, 3, M.HAIR); run(0, 0, 5, M.HAIR); for (let y = 1; y < 6; y++) run(y, -1, 1, M.HAIR); };
    if (h === 'igel') { run(0, 1, 4, M.HAIR); run(1, 0, 2, M.HAIR); px(0, 2, M.HAIR); }
    if (h === 'sidecut') { run(-1, 2, 5, M.HAIR); run(0, 1, 5, M.HAIR); run(1, 3, 5, M.HAIR); px(5, 2, M.HAIR); px(0, 1, M.WEAPON); px(1, 2, M.WEAPON); px(0, 3, M.WEAPON); }
    if (h === 'scheitel') { run(-1, 1, 4, M.HAIR); run(0, 0, 5, M.HAIR); run(1, 3, 5, M.HAIR); px(5, 2, M.HAIR); px(2, 0, M.SKIN); }
    if (h === 'topf') { run(-1, 1, 4, M.HAIR); run(0, 0, 5, M.HAIR); run(1, -1, 5, M.HAIR); run(2, -1, 2, M.HAIR); px(0, 3, M.SKIN); }
    if (h === 'tolle') { run(-2, 3, 5, M.HAIR); run(-1, 1, 6, M.HAIR); run(0, 0, 6, M.HAIR); px(1, 3, M.HAIR); px(1, 4, M.HAIR); }
    if (h === 'vokuhila') { run(-1, 1, 3, M.HAIR); run(0, 0, 5, M.HAIR); for (let y = 2; y < 6; y++) run(y, -1, y < 5 ? 1 : 0, M.HAIR); fall(2, 2); }
    if (h === 'pony') { cover(); run(1, 0, 5, M.HAIR); fall(5, 2); }
    if (h === 'wellen') { cover(); px(-1, 0, M.HAIR); px(-2, 2, M.HAIR); px(-2, 3, M.HAIR); fall(6, 2, true); }
    if (h === 'mega') { cover(); fall(8, 2); }
    if (h === 'boden') { cover(); px(-2, 4, M.HAIR); fall(17, 3); }
    if (h === 'wild') { cover(); run(-2, 0, 2, M.HAIR); px(4, -1, M.HAIR); px(-1, -1, M.HAIR); run(0, -2, 5, M.HAIR); for (let y = 1; y < 6; y++) run(y, y % 2 ? -3 : -2, 1, M.HAIR); fall(4, 3); }
    if (h === 'dread') { cover(); for (let y = 1; y < 6; y++) if (y % 2) px(0, y, M.ACCENT); for (let y = 4; y < 10; y++) for (const x of [-3, -1]) if (y < 9 || x === -1) bk(x + (y > 7 ? sw : 0), y, y % 3 ? M.HAIR : M.ACCENT); }
    if (h === 'pferd') { run(-1, 0, 3, M.HAIR); px(-1, -1, M.ACCENT); px(-1, 0, M.ACCENT); run(-2, -2, -1, M.HAIR); for (const [y, a, e] of [[-1, -2, -2], [0, -3, -2], [1, -3, -2], [2, -3, -1], [3, -3, -1], [4, -3, -2], [5, -3, -2], [6, -2, -2]]) for (let x = a; x <= e; x++) bk(x + (y > 3 ? sw : 0), y, M.HAIR); }
    if (h === 'tiefpferd') { run(-1, 0, 3, M.HAIR); px(-1, 4, M.ACCENT); for (let y = 5; y < 11; y++) { bk(-2 + (y > 7 ? sw : 0), y, M.HAIR); if (y < 9) bk(-1 + (y > 7 ? sw : 0), y, M.HAIR); } }
    if (h === 'wellenpferd') { run(-1, 0, 3, M.HAIR); px(-1, 1, M.ACCENT); bk(-2, 1, M.HAIR); for (let y = 2; y < 10; y++) { const x = -3 + ((y >> 1) % 2) + (y > 5 ? sw : 0); bk(x, y, M.HAIR); if (y < 9) bk(x + 1, y, M.HAIR); } }
    if (h === 'krauspferd') { run(-1, 0, 3, M.HAIR); px(-1, 0, M.ACCENT); for (let y = 0; y < 8; y++) for (let x = -4; x < 0; x++) if (!(x === -4 && (y % 2 || y > 5) || y === 7 && x !== -2 || y === 0 && x === -4 || x === -1 && y < 2)) bk(x + (y > 4 ? sw : 0), y, M.HAIR); }
    if (h === 'flechtpferd' || h === 'bubble') { run(-1, 0, 3, M.HAIR); px(-1, -1, M.ACCENT); px(-1, 0, M.ACCENT); bk(-2, -1, M.HAIR); for (let y = 0; y < 13; y++) { const x = -2 + (y > 6 ? sw : 0), g = h === 'bubble' ? y % 4 === 3 : y === 11; bk(x, y, g ? M.ACCENT : M.HAIR); if (!g && y && y < 12 && (h === 'bubble' ? y % 4 === 1 || y % 4 === 0 : y % 2 === 0)) bk(x - 1, y, M.HAIR); if (!g && h === 'bubble' && y % 4 === 1) bk(x + 1, y, M.HAIR); } }
    if (h === 'rattenschwanz') { run(-1, 1, 3, M.HAIR); px(-1, 3, M.ACCENT); bk(-2, 3, M.HAIR); bk(-3, 4, M.HAIR); bk(-3 + sw, 5, M.HAIR); px(1, 5, M.ACCENT); run(6, 0, 1, M.HAIR, P.HAT); run(7, 0, 0, M.HAIR, P.HAT); }
    if (h === 'langzopf') { run(-1, 1, 3, M.HAIR); px(-1, 3, M.HAIR); for (let y = 4; y < 14; y++) { const x = -2 + (y > 7 ? sw : 0); if (y === 12) { bk(x, y, M.ACCENT); continue; } bk(x, y, M.HAIR); if (y % 2 && y < 12) bk(x - 1, y, M.HAIR); } }
    if (h === 'schwaenze') { run(-1, 1, 3, M.HAIR); px(-1, 1, M.ACCENT); px(1, 3, M.ACCENT); for (const [y, a, e] of [[1, -2, -2], [2, -3, -1], [3, -3, -1], [4, -3, -1], [5, -3, -2], [6, -3, -2], [7, -2, -2]]) for (let x = a; x <= e; x++) bk(x + (y > 4 ? sw : 0), y, M.HAIR); for (let y = 4; y < 8; y++) run(y, y < 7 ? 0 : 1, 1, M.HAIR, P.HAT); }
    if (h === 'knoten') { run(-1, 1, 3, M.HAIR); px(1, -2, M.ACCENT); run(-3, 0, 2, M.HAIR); px(0, -2, M.HAIR); }
    if (h === 'turm') { run(-4, 1, 3, M.HAIR); run(-3, 0, 4, M.HAIR); run(-2, 0, 4, M.HAIR); run(-1, 0, 5, M.HAIR); run(0, -1, 5, M.HAIR); run(1, -1, 1, M.HAIR); run(-1, 1, 3, M.ACCENT); }
    if (h === 'zoepfe') { run(-1, 1, 3, M.HAIR); for (let y = 3; y < 9; y++) bk(-1 + (y > 5 ? sw : 0), y, y % 2 ? M.HAIR : M.ACCENT); for (let y = 4; y < 9; y++) px(1, y, y === 7 ? M.ACCENT : M.HAIR, P.HAT); }
    if (h === 'dutt') { run(-1, 0, 3, M.HAIR); run(-2, -1, 0, M.HAIR); px(-1, -1, M.HAIR); px(-2, -1, M.HAIR); px(-1, 0, M.HAIR); }
    if (h === 'bob') { run(-1, 1, 3, M.HAIR); run(0, 0, 5, M.HAIR); for (let y = 1; y < 5; y++) run(y, -1, 1, M.HAIR); px(4, 1, M.HAIR); px(5, 1, M.HAIR); px(2, 4, M.HAIR); }
    if (h === 'locken') { px(0, -1, M.HAIR); px(2, -1, M.HAIR); px(3, -1, M.HAIR); run(0, -1, 5, M.HAIR); run(1, 0, 3, M.HAIR); px(-1, 2, M.HAIR); px(-1, 3, M.HAIR); px(1, 3, M.HAIR); px(0, 4, M.HAIR); px(-1, 5, M.HAIR); px(5, 1, M.HAIR); }
    if (h === 'stachel') { for (const x of [-1, 1, 3]) px(x, -2, M.HAIR); run(-1, 0, 4, M.HAIR); run(0, -1, 5, M.HAIR); px(-1, 1, M.HAIR); px(-2, 1, M.HAIR); px(-1, 3, M.HAIR); }
    if (h === 'held') { run(-1, 0, 4, M.HAIR); run(0, -1, 5, M.HAIR); run(1, -2, 1, M.HAIR); px(5, 1, M.HAIR); px(3, 1, M.HAIR); for (const [x, y] of [[-2, -1], [-1, -1], [0, -2], [2, -2], [3, -3], [4, -2], [-3, 1], [-2, 3], [-1, 3]]) px(x, y, M.HAIR); }
    if (h === 'asym') { run(-1, 1, 4, M.HAIR); run(0, 0, 5, M.HAIR); run(1, -1, 5, M.HAIR); for (let y = 2; y < 4; y++) run(y, -1, 1, M.HAIR); px(5, 2, M.HAIR); px(6, 2, M.HAIR); px(6, 3, M.HAIR); px(5, 1, M.HAIR); }
    if (h === 'doppeldutt') { run(-1, 1, 4, M.HAIR); for (const x of [-1, 3]) { run(-2, x, x + 1, M.HAIR); run(-3, x, x + 1, M.HAIR); } run(-1, -1, 0, M.ACCENT); px(4, -1, M.ACCENT); }
    if (h === 'seitzopf') { cover(); px(1, 5, M.ACCENT, P.HAT); for (let y = 6; y < 12; y++) run(y, y < 10 ? 0 : 1, 1, M.HAIR, P.HAT); }
    if (h === 'kranz') { run(-1, 0, 4, M.HAIR); for (let x = -1; x < 6; x++) px(x, 0, x % 2 ? M.HAIR : M.ACCENT, P.HAT); run(1, -1, 2, M.HAIR); }
    if (h === 'iro') { run(-2, 0, 3, M.HAIR); run(-1, -1, 4, M.HAIR); run(0, 0, 3, M.HAIR); px(-1, 0, M.HAIR); px(-1, 1, M.HAIR); }
    if (h === 'afro') { run(-2, 0, 4, M.HAIR); run(-1, -1, 5, M.HAIR); run(0, -2, 5, M.HAIR); for (let y = 1; y < 4; y++) run(y, -2, 1, M.HAIR); run(1, -2, 3, M.HAIR); run(4, -1, 0, M.HAIR); }
  } else if (k === 'roboter') {
    for (let y = 0; y < 6; y++) run(y, 0, 5, M.SKIN);
    px(-1, 2, M.ACCENT); px(-1, 3, M.ACCENT);
    if (c.hat === 'keine') { px(2, -1, M.WEAPON); px(2, -2, M.ACCENT); }
    const f = c.face;
    if (hurt) { px(3, 1, M.DARK); px(5, 1, M.DARK); px(4, 2, M.DARK); px(3, 3, M.DARK); px(5, 3, M.DARK); }
    else if (f === 'visier') { run(1, 2, 5, M.DARK); run(2, 2, 5, M.ACCENT); run(3, 2, 5, M.DARK); }
    else if (f === 'scanner') { run(1, 1, 5, M.DARK); run(2, 1, 5, M.DARK); px(3 + sw, 2, M.RED); px(4 + sw, 2, M.RED); run(4, 2, 4, M.WEAPON); }
    else if (f === 'kuppel') { px(0, 0, 0); px(5, 0, 0); run(-1, 1, 4, M.SKIN); px(2, -1, M.SKIN); run(1, 3, 4, M.DARK); run(2, 3, 4, M.DARK); px(4, 1, M.FX); run(4, 0, 5, M.ACCENT); }
    else if (f === 'schirm') { for (let y = 1; y < 5; y++) run(y, 1, 5, M.DARK); px(2, 2, M.FX); px(4, 2, M.FX); px(2, 4, M.FX); px(3, 4, M.FX); px(4, 4, M.FX); }
    else if (f === 'spitz') { run(0, 0, 5, 0); run(0, 2, 3, M.SKIN); px(0, 1, 0); px(5, 1, 0); px(2, 3, M.DARK); px(4, 3, M.DARK); px(2, 2, M.ACCENT); px(4, 2, M.ACCENT); }
    else if (f === 'kiefer') { run(2, 3, 5, M.DARK); px(4, 2, M.RED); px(4, 1, M.WEAPON); px(5, 1, M.WEAPON); run(4, 1, 5, M.DARK); px(2, 4, M.WHITE); px(4, 4, M.WHITE); run(5, 0, 6, M.WEAPON); }
    else if (f === 'zyklop') { run(1, 3, 5, M.DARK); run(2, 3, 5, M.DARK); run(3, 3, 5, M.DARK); px(4, 2, M.ACCENT); }
    else { px(2, 2, M.ACCENT); px(4, 2, M.ACCENT); if (f === 'augen') { px(2, 1, M.DARK); px(4, 1, M.DARK); px(3, 4, M.DARK); px(4, 4, M.DARK); } else { px(1, 4, M.DARK); px(3, 4, M.DARK); px(5, 4, M.DARK); } }
  } else if (k === 'goblin') {
    skull(M.SKIN); px(6, 3, M.SKIN); // Nase
    px(-1, 2, M.SKIN); px(-2, 1, M.SKIN); px(-1, 1, M.SKIN); px(-3, 0, M.SKIN); px(-2, 2, M.SKIN);
    const f = c.face;
    if (hurt) eye(4); else if (f === 'einauge') { px(3, 2, M.WHITE); px(4, 2, M.DARK); px(3, 1, M.WHITE); px(4, 1, M.WHITE); }
    else { px(4, 2, M.RED); px(3, 2, M.FX); if (f !== 'grinsen') run(1, 3, 5, M.DARK); }
    if (f === 'bemalt' && !hurt) { run(3, 1, 3, M.RED); px(2, 1, M.RED); px(2, 5, M.RED); }
    if (f === 'nase') { px(6, 2, M.SKIN); px(7, 3, M.SKIN); px(7, 4, M.SKIN); px(6, 4, M.SKIN); }
    if (f === 'bart') { run(5, 1, 5, M.HAIR); run(6, 2, 4, M.HAIR); px(3, 7, M.HAIR); }
    if (f === 'grinsen') { run(4, 2, 5, M.WHITE); px(3, 4, M.DARK); px(5, 4, M.DARK); } else run(4, 3, 5, M.DARK);
    if (f === 'hauer') { px(3, 3, M.WHITE); px(5, 3, M.WHITE); px(3, 4, M.WHITE); px(5, 4, M.WHITE); }
    if (c.hair !== 'glatze' && c.hat === 'keine') { run(-1, 1, 3, M.HAIR); px(1, 0, M.HAIR); px(2, 0, M.HAIR); if (c.hair !== 'kurz') { px(0, -2, M.HAIR); px(1, -2, M.HAIR); bk(-1, -1, M.HAIR); } }
  } else if (k === 'alien') {
    run(-1, 0, 4, M.SKIN); for (let y = 0; y < 3; y++) run(y, -1, 5, M.SKIN); run(3, 0, 5, M.SKIN); run(4, 1, 5, M.SKIN); run(5, 2, 4, M.SKIN);
    const f = c.face;
    if (hurt) eye(4); else if (f === 'gross') { px(2, 1, M.DARK); run(2, 2, 3, M.DARK); px(3, 3, M.DARK); px(5, 2, M.DARK); px(5, 1, M.DARK); px(2, 1, M.WHITE); }
    else if (f === 'drei') { px(1, 1, M.DARK); px(3, 0, M.DARK); px(5, 1, M.DARK); px(1, 2, M.WHITE); px(3, 1, M.WHITE); px(5, 2, M.WHITE); }
    else if (f === 'zyklop') { run(1, 2, 4, M.WHITE); run(2, 2, 4, M.WHITE); px(4, 1, M.DARK); px(4, 2, M.DARK); }
    else if (f === 'vier') { for (const [x, y] of [[2, 0], [5, 0], [3, 2], [5, 2]]) px(x, y, M.DARK); px(2, 1, M.WHITE); px(5, 1, M.WHITE); }
    else if (f === 'stiel') { run(4, 3, 5, M.DARK); }
    else if (f === 'insekt') { for (let y = 0; y < 3; y++) run(y, 3, 5, M.RED); px(3, 0, M.WHITE); px(5, 4, M.DARK); }
    else if (f === 'hirn') { px(2, 2, M.WHITE); px(4, 2, M.WHITE); px(2, 3, M.DARK); px(4, 3, M.DARK); }
    else if (f === 'fisch') { px(4, 1, M.WHITE); px(3, 1, M.WHITE); px(4, 2, M.DARK); px(3, 2, M.WHITE); run(4, 3, 6, M.DARK); px(6, 3, M.SKIN); run(5, 2, 6, M.SKIN); }
    else if (f === 'schnabel') { px(3, 1, M.WHITE); px(3, 2, M.DARK); run(2, 5, 6, M.FX); run(3, 4, 8, M.FX); run(4, 4, 6, M.WOOD); }
    else { px(4, 1, M.FX); px(4, 2, M.DARK); px(2, 1, M.FX); px(2, 2, M.DARK); }
    if (c.hat === 'keine') {
      if (f === 'stiel') for (const x of [1, 4]) { px(x, -2, M.SKIN); px(x, -3, M.WHITE); px(x + 1, -3, hurt ? M.WHITE : M.DARK); }
      if (f === 'insekt') { px(1, -2, M.SKIN); px(0, -3, M.ACCENT); px(3, -2, M.SKIN); px(4, -3, M.ACCENT); }
      if (f === 'hirn') { run(-2, 0, 3, M.ACCENT, P.SKIRT); run(-1, -1, 5, M.ACCENT, P.SKIRT); run(0, -1, 5, M.ACCENT, P.SKIRT); px(1, -1, M.DARK); px(3, -1, M.DARK); px(2, 0, M.DARK); }
    }
    if (f === 'insekt') { px(6, 5, M.SKIN); px(6, 4, M.SKIN); } if (f === 'fisch') { for (let y = 0; y < 4; y++) px(-2, y, M.ACCENT, P.SKIRT); px(-3, 0, M.ACCENT, P.SKIRT); px(2, -2, M.ACCENT, P.SKIRT); px(1, -2, M.ACCENT, P.SKIRT); }
    if (f === 'tentakel') { px(2, 6, M.SKIN); px(4, 6, M.SKIN); px(3, 5, M.DARK); px(4 + (sw ? 1 : 0), 7, M.SKIN); px(2, 5, M.SKIN); }
    if (f === 'drei' && c.hat === 'keine') { px(1, -2, M.SKIN); px(1, -3, M.ACCENT); px(4, -2, M.SKIN); px(4, -3, M.ACCENT); }
  } else if (k === 'monster') {
    run(0, 0, 4, M.SKIN); for (let y = 1; y < 6; y++) run(y, -1, 5, M.SKIN); px(6, 3, M.SKIN); px(6, 4, M.SKIN); px(6, 5, M.SKIN);
    const f = c.face;
    if (f === 'kuerbis') { for (let y = 0; y < 6; y++) run(y, y && y < 5 ? -1 : 0, y && y < 5 ? 6 : 5, M.SKIN); for (const x of [1, 4]) for (let y = 1; y < 5; y++) px(x, y, M.SKIN); px(2, -1, M.SHOES); px(2, -2, M.SHOES); px(3, -2, M.ACCENT); }
    if (hurt) eye(4); else if (f === 'kuerbis') { px(2, 2, M.FX); px(4, 2, M.FX); px(5, 2, M.FX); } else if (f === 'vielaug') { for (const [x, y] of [[1, 1], [3, 0], [5, 1], [2, 2], [4, 2]]) { px(x, y, M.WHITE); px(x + 1, y, M.DARK); } } else if (f === 'zyklop') { run(1, 2, 4, M.WHITE); run(2, 2, 4, M.WHITE); px(4, 1, M.DARK); px(4, 2, M.RED); }
    else { px(4, 2, M.FX); px(5, 2, M.RED); run(1, 3, 5, M.DARK); }
    run(4, 2, 6, M.DARK);
    if (f === 'kuerbis') { run(4, 2, 5, M.FX); px(3, 4, M.DARK); px(5, 4, M.DARK); px(2, 5, M.FX); px(4, 5, M.FX); } else if (f === 'ork') { px(3, 4, M.WHITE); px(3, 3, M.WHITE); px(6, 4, M.WHITE); px(6, 3, M.WHITE); px(-2, 2, M.SKIN); px(-3, 1, M.SKIN); } else if (f === 'minotaur') { run(3, 4, 7, M.SKIN); run(4, 4, 7, M.ACCENT); run(5, 4, 6, M.ACCENT); px(7, 3, M.DARK); px(6, 5, M.FX); px(-1, -1, M.WHITE); px(-2, -2, M.WHITE); px(5, -1, M.WHITE); px(6, -2, M.WHITE); } else if (f === 'maul') { run(5, 2, 6, M.DARK); run(3, 2, 6, M.DARK); run(4, 2, 6, M.RED); px(2, 3, M.WHITE); px(4, 3, M.WHITE); px(6, 3, M.WHITE); px(3, 5, M.WHITE); px(5, 5, M.WHITE); }
    else { px(3, 4, M.WHITE); px(5, 4, M.WHITE); }
    if (f === 'hoerner' || f === 'maul') { px(0, -1, M.WHITE); px(-1, -2, M.WHITE); px(4, -1, M.WHITE); px(5, -2, M.WHITE); }
    else if (c.hat === 'keine' && !['kuerbis', 'minotaur', 'vielaug', 'ork'].includes(f)) { px(0, -1, M.SKIN); px(4, -1, M.SKIN); }
    if (c.hair !== 'glatze') { run(0, -1, 2, M.HAIR); px(-1, 1, M.HAIR); px(-1, 2, M.HAIR); px(-1, 3, M.HAIR); }
  } else if (k === 'skelett') {
    skull(M.SKIN); px(0, 4, 0); px(0, 5, 0); px(1, 5, 0);
    run(2, 3, 5, M.DARK); run(3, 3, 5, M.DARK); px(4, 2, M.SKIN); px(4, 3, M.SKIN); px(4, 4, M.DARK);
    if (c.face === 'gluehend' && !hurt) { px(3, 2, M.RED); px(5, 2, M.RED); }
    px(3, 5, M.DARK);
  } else if (k === 'affe') {
    skull(M.SKIN); px(-1, 2, M.ACCENT, P.SKIRT); px(-1, 3, M.ACCENT, P.SKIRT); px(-2, 2, M.SKIN); px(-2, 3, M.SKIN); px(2, -1, M.SKIN);
    for (let y = 1; y < 4; y++) run(y, 3, 5, M.ACCENT, P.SKIRT); px(3, 1, M.SKIN); run(4, 2, 6, M.ACCENT, P.SKIRT); run(5, 2, 5, M.ACCENT, P.SKIRT); run(3, 2, 6, M.ACCENT, P.SKIRT);
    if (hurt) eye(4); else { px(4, 2, c.face === 'boese' ? M.RED : M.DARK); if (c.face === 'boese') run(1, 3, 5, M.DARK); }
    if (c.face === 'frech') { run(4, 3, 6, M.WHITE); px(4, 4, M.DARK); } else run(4, 4, 6, M.DARK);
  } else if (k === 'tier') {
    skull(M.SKIN); const f = c.face;
    if (f === 'katze') { px(0, -1, M.SKIN); px(4, -1, M.SKIN); px(0, 0, M.SKIN); px(5, 0, M.SKIN); hurt ? eye(4) : (px(4, 2, M.FX), px(4, 3, M.DARK), px(2, 2, M.FX), px(2, 3, M.DARK)); run(4, 4, 6, M.WHITE); px(5, 4, M.RED); run(5, 3, 5, M.WHITE); }
    else if (f === 'wolf') { px(0, -1, M.SKIN); px(1, -1, M.SKIN); px(0, -2, M.SKIN); px(3, -1, M.SKIN); hurt ? eye(3) : px(3, 2, M.FX); run(3, 5, 7, M.SKIN); px(7, 3, M.DARK); run(4, 3, 7, M.WHITE); px(5, 4, M.DARK); px(0, 5, M.SKIN); px(-1, 4, M.SKIN); }
    else { run(2, 5, 7, M.SKIN); run(3, 5, 8, M.SKIN); run(4, 3, 7, M.DARK); px(4, 4, M.WHITE); px(6, 4, M.WHITE); run(5, 2, 6, M.SKIN); hurt ? eye(3) : (px(3, 1, M.FX), px(3, 2, M.DARK)); px(-1, 1, M.ACCENT); px(0, 0, M.ACCENT); px(-1, 3, M.ACCENT); px(2, -1, M.ACCENT); }
    if (c.hair !== 'glatze' && f !== 'echse') { run(0, 1, 2, M.HAIR); px(0, 1, M.HAIR); px(0, 2, M.HAIR); px(-1, 3, M.HAIR); }
  }
  if (k !== 'mensch' && GLASS_KINDS.includes(k)) glasses();
  // Kopfbedeckung
  const H = M.HAT, A = M.ACCENT, r = (y, a, b, m) => run(y, a, b, m, P.HAT), clr = (y, a, b) => { for (let x = a; x <= b; x++) px(x, y, 0); };
  if (!HAIR_HATS.includes(c.hat) || c.hat === 'krone') { for (let y = -4; y < 0; y++) clr(y, -3, 7); }
  switch (c.hat) {
    case 'helm': r(-1, 1, 4, H); r(0, 0, 5, H); r(1, -1, 5, H); r(1, 4, 5, A); r(2, -1, 0, H); r(3, -1, 0, H); r(4, 0, 0, H); break;
    case 'raumhelm': r(-1, 0, 5, H); for (let y = 0; y < 5; y++) r(y, -1, 1, H); r(0, 2, 6, H); for (let y = 1; y < 4; y++) r(y, 2, 6, A); r(4, 2, 6, H); r(5, 0, 5, H); r(1, 5, 5, M.WHITE); r(2, 4, 4, M.WHITE); break;
    case 'ritter': r(-1, 1, 4, H); for (let y = 0; y < 6; y++) r(y, 0, 5, H); r(2, 2, 6, M.DARK); r(4, 4, 4, M.DARK); r(5, 5, 5, 0); r(-2, -1, 1, A); r(-1, -2, 0, A); r(0, -2, -1, A); break;
    case 'wikinger': r(-1, 1, 4, H); r(0, 0, 5, H); r(1, 0, 5, A); r(-2, -1, -1, M.WHITE); r(-1, -1, 0, M.WHITE); r(-2, 6, 6, M.WHITE); r(-1, 5, 6, M.WHITE); break;
    case 'muetze': r(-2, 2, 3, A); r(-1, 1, 4, H); r(0, 0, 5, H); r(1, 0, 5, A); break;
    case 'cap': r(-1, 1, 4, H); r(0, 0, 5, H); r(1, 0, 7, H); r(0, 4, 5, A); break;
    case 'hut': r(-2, 1, 4, H); r(-1, 1, 4, A); r(0, -1, 7, H); break;
    case 'cowboy': r(-2, 1, 1, H); r(-2, 3, 4, H); r(-1, 0, 4, H); r(0, -2, 7, H); r(-1, -2, -2, H); r(-1, 7, 7, H); r(0, 1, 4, A); break;
    case 'zylinder': r(-3, 1, 4, H); r(-2, 1, 4, H); r(-1, 1, 4, A); r(0, -1, 6, H); break;
    case 'zauberhut': r(-4, 0, 0, H); r(-3, 0, 2, H); r(-2, 1, 3, H); r(-1, 0, 4, H); r(-1, 2, 2, A); r(0, -2, 7, H); break;
    case 'krone': r(-1, 0, 5, H); r(-2, 0, 0, H); r(-2, 2, 2, H); r(-2, 5, 5, H); r(-1, 3, 3, A); break;
    case 'stirnband': r(1, 0, 5, A); r(2, -1, -1, A); r(3, -2, -1, A); if (sw) r(3, -3, -2, A); break;
    case 'bauhelm': r(-2, 1, 3, H); r(-1, 0, 4, H); r(0, 0, 5, H); r(1, -1, 7, H); r(-1, 2, 2, A); r(-2, 2, 2, A); break;
    case 'koch': r(-3, 0, 4, H); r(-2, -1, 5, H); r(-1, 0, 5, H); r(0, 0, 5, H); r(1, 0, 5, A); break;
    case 'schirm': r(-2, -1, 5, H); r(-1, -1, 5, H); r(0, 0, 5, A); r(1, 0, 3, H); r(1, 4, 7, M.DARK); r(-1, 4, 4, A); break;
    case 'barett': r(-1, -1, 3, H); r(0, -2, 5, H); r(1, 0, 1, H); r(0, 4, 4, A); break;
    case 'bandana': r(-1, 1, 4, H); r(0, 0, 5, H); r(1, 0, 5, H); r(0, 1, 1, A); r(0, 4, 4, A); r(-1, 3, 3, A); r(2, -1, 0, H); r(3, -2, -1, H); break;
    case 'turban': r(-2, 1, 3, H); r(-1, -1, 5, H); r(0, -1, 5, H); r(1, -1, 3, H); r(-1, 4, 4, A); r(-2, 4, 4, A); r(0, 1, 2, A); break;
    case 'fez': r(-2, 1, 4, H); r(-1, 1, 4, H); r(0, 0, 5, H); r(-2, 0, 0, A); r(-1, 0, 0, A); r(0, -1, -1, A); break;
    case 'sombrero': r(-3, 1, 3, H); r(-2, 1, 4, H); r(-1, 1, 4, A); r(0, -4, 9, H); r(-1, -4, -4, H); r(-1, 9, 9, H); r(0, -1, -1, A); r(0, 6, 6, A); break;
    case 'federhut': r(-1, 0, 4, H); r(0, -2, 7, H); r(-2, -2, 1, A); r(-1, -3, -1, A); break;
    case 'pharao': r(-1, 1, 4, H); r(0, 0, 5, A); r(1, -1, 5, H); for (let y = 2; y < 7; y++) r(y, -1 - (y > 3 ? 1 : 0), 0, y % 2 ? H : A); r(-1, 5, 5, M.FX); break;
    case 'kopfhoerer': r(-1, 0, 4, H); r(0, -1, 0, H); r(1, 0, 0, H); r(2, -1, 1, A); r(3, -1, 1, A); r(4, 0, 0, H); break;
    case 'blumen': for (let x = 0; x < 6; x++) r(0, x, x, [M.RED, M.WHITE, M.FX][x % 3]); r(-1, 1, 1, M.FX); r(-1, 4, 4, M.RED); break;
    case 'geweih': for (const x of [0, 5]) { r(-1, x, x, M.WOOD); r(-2, x - 1, x + 1, M.WOOD); r(-3, x - 1, x - 1, M.WOOD); r(-3, x + 1, x + 1, M.WOOD); } break;
    case 'stroh': r(-2, 1, 4, H); r(-1, 0, 5, A); r(0, -3, 8, H); break;
    case 'schleife': r(-2, -2, -2, A); r(-1, -2, -1, A); r(0, -1, -1, A); r(-2, 1, 1, A); r(-1, 0, 1, A); r(0, 0, 0, M.WHITE); break;
    case 'santa': r(-3, -1, 1, H); r(-2, 0, 3, H); r(-1, 0, 4, H); r(0, 0, 5, M.WHITE); r(-2, -2, -2, M.WHITE); r(-3, -2, -2, M.WHITE); r(1, 0, 4, M.WHITE); break;
    case 'tiara': r(0, 1, 5, M.FX); r(-1, 4, 4, M.FX); r(0, 4, 4, A); break;
    case 'bade': r(-1, 1, 4, H); r(0, 0, 5, H); r(1, 0, 5, H); r(2, 0, 1, H); r(3, 0, 1, H); r(0, 2, 3, A); break;
    case 'haube': r(-1, 1, 4, M.WHITE); r(0, 0, 5, M.WHITE); r(-1, 3, 3, A); break;
    case 'pilot': r(-1, 1, 4, H); r(0, 0, 5, H); r(1, 0, 5, A); r(1, 4, 5, M.WHITE); for (let y = 2; y < 6; y++) r(y, 0, 1, H); break;
    case 'schein': r(-3, 1, 4, M.FX); r(-2, 0, 0, M.FX); r(-2, 5, 5, M.FX); break;
    case 'kapuze': r(-1, 1, 3, H); r(0, 0, 5, H); r(1, -1, 2, H); for (let y = 2; y < 6; y++) r(y, -1, 0, H); r(1, 3, 5, H); break;
  }
  // Ohren und Hoerner zum Anstecken, passen zu jeder menschenaehnlichen Art
  const ear = c.ohr, open = HAIR_HATS.includes(c.hat), fz = k === 'mensch' ? M.HAIR : M.SKIN; if (ear && ear !== 'normal' && !['raumhelm', 'ritter', 'kapuze'].includes(c.hat)) {
    if (ear === 'elf') { r(3, 1, 1, M.SKIN); r(2, -1, 1, M.SKIN); r(1, -2, -1, M.SKIN); } else if (ear === 'widder') { r(1, 0, 1, M.WHITE); r(2, -1, -1, M.WHITE); r(3, -1, 0, M.WHITE); r(3, 1, 1, M.WHITE); r(0, 1, 1, M.WHITE); }
    else if (open) { if (ear === 'katze' || ear === 'fuchs') { const f = ear === 'fuchs' ? 1 : 0; r(-1, 0, 1, fz); r(-1, 3, 4, fz); r(-2, 0, 0, fz); r(-2, 4, 4, fz); if (f) { r(-2, 0, 1, fz); r(-2, 3, 4, fz); r(-3, 0, 0, fz); r(-3, 4, 4, fz); } r(-1, 1, 1, A); r(-1, 3, 3, A); }
      if (ear === 'hase') { for (let y = -4; y < 0; y++) { r(y, 1, 1, M.WHITE); r(y, 3, 3, M.WHITE); } r(-3, 1, 1, A); r(-2, 1, 1, A); r(-4, 0, 0, M.WHITE); }
      if (ear === 'hoerner') { r(-1, 0, 0, M.RED); r(-1, 4, 4, M.RED); r(-2, -1, -1, M.RED); r(-2, 5, 5, M.RED); } if (ear === 'antennen') { r(-1, 1, 1, M.WEAPON); r(-2, 1, 1, M.WEAPON); r(-3, 0, 0, A); r(-1, 4, 4, M.WEAPON); r(-2, 4, 4, M.WEAPON); r(-3, 5, 5, A); } } }
  if (c.schmuck === 'ohrringe' && k !== 'roboter') px(1, 4, M.FX, P.HAT);
  // Ansicht von hinten (Leiter)
  if (o.rear) for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const i = y * HW + x, inFace = x >= OX && x <= OX + 5, m = g[i];
    if (!m) continue;
    const human = k === 'mensch' && c.hair !== 'glatze';
    if (x > OX + 5 && q[i] !== P.HAT) { g[i] = 0; continue; }
    if (q[i] === P.HAT) { if (c.hat === 'raumhelm' || c.hat === 'ritter') g[i] = (m === A || m === M.WHITE || m === M.DARK) && y >= OY ? H : m; else if (c.hat === 'cap' && x > OX + 5) g[i] = 0; continue; }
    if (inFace && y >= OY) g[i] = human && !(c.hair === 'iro' && (x < OX + 2 || x > OX + 3)) && y < OY + 5 ? M.HAIR : M.SKIN;
  }
  return { g, q, back };
}
const HAT_UP = { keine: 0, helm: 1, raumhelm: 1, ritter: 2, wikinger: 2, muetze: 2, cap: 1, hut: 2, cowboy: 2, zylinder: 3, zauberhut: 4, krone: 2, stirnband: 0, kapuze: 1, bauhelm: 2, koch: 3, schirm: 2, barett: 1, bandana: 1, turban: 2, fez: 2, sombrero: 3, federhut: 2, pharao: 1, kopfhoerer: 1, blumen: 1, geweih: 3, schein: 3, stroh: 2, schleife: 2, santa: 3, tiara: 1, bade: 1, haube: 1, pilot: 1 }, EAR_UP = { katze: 2, fuchs: 3, hase: 4, hoerner: 2, antennen: 3 };
function headUp(c) { return Math.max(hatUp(c), HAIR_HATS.includes(c.hat) && c.kind !== 'roboter' && EAR_UP[c.ohr] || 0); }
function hatUp(c) {
  if (c.hat !== 'keine') return HAIR_HATS.includes(c.hat) && c.hat !== 'krone' ? Math.max(HAT_UP[c.hat], hatUp({ ...c, hat: 'keine' })) : HAT_UP[c.hat];
  if (c.kind === 'mensch') return { iro: 2, afro: 2, mittel: 1, lang: 1, zopf: 1, zoepfe: 1, dutt: 2, bob: 1, locken: 1, stachel: 2, sidecut: 1, scheitel: 1, topf: 1, tolle: 2, vokuhila: 1, pony: 1, wellen: 1, mega: 1, boden: 1, wild: 2, dread: 1, pferd: 2, langzopf: 1, schwaenze: 1, knoten: 3, turm: 4, held: 3, asym: 1, doppeldutt: 3, seitzopf: 1, kranz: 1, tiefpferd: 1, wellenpferd: 1, krauspferd: 1, flechtpferd: 2, bubble: 1, rattenschwanz: 1 }[c.hair] || 0;
  if (c.kind === 'roboter') return 2;
  if (c.kind === 'alien') return ['drei', 'stiel', 'insekt'].includes(c.face) ? 3 : c.face === 'hirn' ? 2 : 1;
  if (c.kind === 'affe') return 1;
  if (c.kind === 'monster') return ['hoerner', 'maul', 'minotaur', 'kuerbis'].includes(c.face) ? 2 : 1;
  if (c.kind === 'tier') return c.face === 'wolf' ? 2 : 1;
  if (c.kind === 'goblin') return c.hair === 'glatze' ? 0 : c.hair === 'kurz' ? 1 : 2;
  return 0;
}
// Kopfstufen: -1 laesst eine Spalte und Zeile weg, 1 und 2 verdoppeln welche (glatte Stellen, nie die Augen)
function putHead(b, c, x, y, o, hs, only) {
  const h = o._h || (o._h = buildHead(c, o)), bare = c.hat === 'keine' && c.kind !== 'mensch', dropY = bare ? 0 : 4;
  const span = (v, drop, dup) => { if (hs < 0) return v === drop ? [] : [v > drop && drop >= 0 && v > 0 ? v - 1 : v]; let off = 0; const n = dup.slice(0, hs); n.forEach(q => { if (v > q) off++; }); return n.includes(v) ? [v + off, v + off + 1] : [v + off]; };
  for (let gy = 0; gy < HH; gy++) for (let gx = 0; gx < HW; gx++) {
    const i = gy * HW + gx, m = only === 'back' ? h.back[i] : h.g[i]; if (!m) continue;
    for (const ax of span(gx - OX, 1, [1, 3])) for (const ay of span(gy - OY, dropY, [1, 4])) if (o.cut == null || y + ay < o.cut) b.set(x + ax, y + ay, m, only === 'back' ? P.BACK : h.q[i]);
  }
}

/* ---------- Koerpermasse ---------- */
function dims(c) {
  let d = BIG ? { gross: { leg: 6, torso: 5, head: 8 }, mittel: { leg: 5, torso: 4, head: 7 }, klein: { leg: 3, torso: 3, head: 6 } }[c.size] : { gross: { leg: 5, torso: 4, head: 6 }, mittel: { leg: 4, torso: 3, head: 6 }, klein: { leg: 2, torso: 3, head: 5 } }[c.size];
  d = Object.assign({}, d);
  d.small = c.size === 'klein'; d.hs = d.head - 6;
  if (c.age === 'jung' && c.size === 'gross') d.leg--;
  const over = d.leg + d.torso + d.head + headUp(c) - S;
  if (over > 0) d.leg = Math.max(BIG ? 4 : 3, d.leg - over);
  const over2 = d.leg + d.torso + d.head + headUp(c) - S;
  if (over2 > 0) d.torso = Math.max(BIG ? 4 : 3, d.torso - over2);
  const over3 = d.leg + d.torso + d.head + headUp(c) - S;
  if (BIG && over3 > 0 && d.hs > 0) { const q = Math.min(over3, d.hs); d.head -= q; d.hs -= q; }
  d.tw = { schlank: 3, normal: 4, muskel: 5, maechtig: 6 }[c.build];
  d.arm = c.build === 'maechtig' || (c.build === 'muskel') ? 2 : 1;
  d.legw = c.build === 'maechtig' ? 3 : c.build === 'schlank' && c.size !== 'gross' ? 1 : 2;
  if (c.sex === 'w') { d.tw = Math.min(d.tw, 5); if (c.build === 'normal') d.tw = 4; if (d.arm === 2 && c.build === 'muskel') d.arm = 1; }
  if (c.kind === 'skelett') { d.arm = 1; d.legw = 1; d.tw = 4; }
  if (c.kind === 'roboter') { d.tw = Math.max(d.tw, 4); if (c.build !== 'schlank') d.arm = 2; }
  if (c.kind === 'alien' && c.build === 'schlank') { d.legw = 1; d.tw = 3; }
  if (c.top === 'raumanzug' || c.top === 'ruestung') { d.arm = 2; d.tw = Math.max(d.tw, c.sex === 'w' ? 4 : 5); }
  if (BIG) { d.tw++; if (c.build !== 'schlank' && c.kind !== 'skelett') d.arm = 2; if (c.build === 'muskel') d.legw = 3; if (c.build === 'schlank' && c.kind !== 'skelett' && c.kind !== 'alien') d.legw = 2; }
  if (d.small) { d.tw = Math.min(d.tw, BIG ? 5 : 4); d.arm = 1; d.legw = Math.min(2, d.legw); }
  return d;
}

/* ---------- Posen, Phase i = 0..7 ---------- */
const foot = p => { p = ((p % 8) + 8) % 8; return p <= 4 ? [2.6 - p * 1.3, 0] : [-2.6 + (p - 4) * 1.3, -[0, 1, 2, 1][Math.floor(p - 4)]]; };
const LONGARMS = ['gewehr', 'blaster', 'werfer', 'minigun', 'saege'];
function pose(base, i, c, d) {
  const armed = c.weapon !== 'keine', L = d.torso;
  const o = { hy: 0, lean: 0, hdx: 0, hdy: 0, chest: 0, nf: [-.6, 0], ff: [.6, 0], nh: [0, L], fh: [2, L], w: 0, fx: 0, sway: 0, knee: 1 };
  const carry = () => { if (armed) { o.nh = [3, Math.min(L - 1, 2)]; o.w = 1; if (LONGARMS.includes(c.weapon) || c.weapon === 'bogen') o.fh = [4, Math.min(L - 1, 2)]; } };
  const aim = f => { o.nh = [4 - (f === 2 ? 1 : 0), 0]; o.fh = c.weapon === 'keine' || LONGARMS.includes(c.weapon) ? [4, 1] : [2, 2]; o.w = 2; o.fx = f; o.recoil = f === 2; };
  const breath = () => { if (resOf(c) > 16) return; o.shy = [1, 1, 0, 0, 0, 0, 0, 1][i]; o.hdy = [1, 1, 1, 0, 0, 0, 0, 0][i]; };
  const SH = [0, 1, 2, 2, 0, 0, 0, 0], WS = [0, 1, 2, 0, 0, 1, 2, 0];
  switch (base) {
    case 'idle': breath(); carry(); break;
    case 'walk': case 'walkshoot': {
      o.nf = foot(i); o.ff = foot(i + 4); o.hy = i % 4 === 0 || i % 4 === 3 ? 1 : 0; o.lean = 1; o.sway = i % 4 < 2 ? 0 : -1;
      const s = [-1, -.7, 0, .7, 1, .7, 0, -.7][i]; o.nh = [s * 3, L - 1 - (Math.abs(s) > .8 ? 1 : 0)]; o.fh = [-s * 3 + 1, L - 1 - (Math.abs(s) > .8 ? 1 : 0)];
      if (base === 'walkshoot') aim(WS[i]); else if (armed) { const f = o.fh; carry(); if (!LONGARMS.includes(c.weapon)) o.fh = f; }
      break;
    }
    case 'gehen': { // ruhiger Schritt: aufrecht, kurze Schritte, Arme pendeln locker
      const a = foot(i), q = foot(i + 4), z = v => [v[0] * .72, v[1] < -1 ? -1 : v[1]]; o.nf = z(a); o.ff = z(q); o.sway = i % 8 < 4 ? 0 : -1; const s = [-1, -.7, 0, .7, 1, .7, 0, -.7][i]; o.nh = [s * 1.7, L]; o.fh = [-s * 1.7 + 1, L]; if (armed) { const f = o.fh; carry(); if (!LONGARMS.includes(c.weapon)) o.fh = f; } break;
    }
    case 'shoot': aim(SH[i]); o.nf = [-1.4, 0]; o.ff = [1.4, 0]; if (o.recoil) o.lean = -1; break;
    case 'kneel': case 'kneelshoot':
      o.hy = Math.max(1, d.leg - 2); o.nf = [2.4, 0]; o.ff = [-3, 0]; o.kneel = 1;
      if (base === 'kneel') { breath(); carry(); if (!armed) o.nh = [3, L - 1]; } else aim(SH[i]);
      break;
    case 'jump': {
      const J = [ // hy, nf, ff, nh, fh
        [2, [-1, 0], [2, 0], [-2, L - 1], [-1, L]], [0, [-1, 0], [0, 0], [2, -1], [3, -1]], [0, [-1, -1], [3, -2], [2, -2], [4, -1]], [0, [-2, -2], [3, -2], [3, -1], [4, 0]],
        [0, [0, -2], [3, -2], [3, 0], [-2, 1]], [0, [-2, -1], [2, 0], [2, -2], [-3, 0]], [0, [-1, 0], [1, 0], [2, -2], [-3, -1]], [2, [-1, 0], [2, 0], [2, L], [-2, L]]][i];
      o.hy = Math.min(J[0], d.leg - 1); o.nf = J[1]; o.ff = J[2]; o.nh = J[3]; o.fh = J[4]; o.sway = i > 3 ? 1 : 0; if (i > 0 && i < 7) o.lean = i < 4 ? 1 : 0; if (armed) { const f = o.fh; carry(); o.fh = f; } break;
    }
    case 'hurt': { const k = [1, 2, 2, 2, 1, 1, 0, 0][i]; o.lean = -k; o.hdx = -(k > 1 ? 1 : 0); o.hurt = i < 6; o.nh = k ? [3, -1 + (2 - k)] : [0, L]; o.fh = k ? [4, 0] : [2, L]; o.nf = [k ? 1 : -1, k > 1 ? -1 : 0]; o.ff = [-1 + (k ? 0 : 2), 0]; o.hy = k > 1 ? 1 : 0; break; }
    case 'fall':
      if (i < 5) { o.nf = [-2, i % 2 ? -1 : 0]; o.ff = [2, i % 2 ? 0 : -1]; o.nh = [i % 2 ? -3 : -3, i % 2 ? -1 : -2]; o.fh = [4, i % 2 ? -2 : -1]; o.sway = 1; }
      else { o.hy = Math.min(d.leg - 1, [3, 2, 1][i - 5]); o.nf = [-2, 0]; o.ff = [2, 0]; o.nh = [3, L]; o.fh = [-2, L]; }
      break;
    case 'melee': {
      const K = [[[-2, 1], 0], [[-3, 0], -1], [[-2, -2], -1], [[5, 0], 1], [[5, 1], 1], [[3, 3], 1], [[1, L], 0], [[0, L], 0]][i];
      o.nh = K[0]; o.lean = K[1]; o.nf = i > 2 && i < 6 ? [3, 0] : [1, 0]; o.ff = [-2, 0]; o.fh = i > 2 && i < 6 ? [-2, 2] : [3, 1]; o.slash = i === 3 ? 1 : i === 4 ? 2 : 0; o.w = 3; o.mi = i; break;
    }
    case 'throw': {
      const K = [[[2, 1], 0], [[-2, 1], 0], [[-3, -2], -1], [[-1, -3], 0], [[4, -1], 1], [[4, 2], 1], [[2, L - 1], 1], [[0, L], 0]][i];
      o.nh = K[0]; o.lean = K[1]; o.fh = i > 0 && i < 4 ? [4, 0] : [-2, L - 1]; o.nf = i > 3 && i < 7 ? [2, 0] : [-1, 0]; o.ff = i > 3 && i < 7 ? [-2, 0] : [1, i === 3 ? -1 : 0]; o.item = i < 5 ? 1 : 0; o.fly = i === 4 ? 2 : 0; break;
    }
  }
  if (BASE[base] && BASE[base].fight) {
    const low = Math.max(1, d.leg - 2), G = { nh: [3, 0], fh: [4, -1], nf: [-1.6, 0], ff: [1.6, 0] }, C = { ...G, hy: low, nf: [-1, 0], ff: [2, 0] }, K = {
      stance: [{}, {}, { hy: 1 }, { hy: 1 }, { hy: 1 }, {}, {}, {}],
      punch: [{}, { nh: [-1, 1] }, { nh: [3, 0], lean: 1 }, { nh: [6, 0], fh: [2, 0], lean: 1, nf: [-2.4, 0], hit: 1 }, { nh: [6, 0], fh: [2, 0], lean: 1, nf: [-2.4, 0] }, { nh: [4, 0], lean: 1 }, {}, {}],
      upper: [{}, { hy: 2, nh: [1, 2] }, { hy: 2, nh: [2, 1] }, { nh: [4, -2], lean: 1, hit: 1 }, { nh: [3, -5], hit: 1 }, { nh: [3, -5] }, { nh: [3, -2] }, {}],
      punchlow: [C, { ...C, nh: [-1, 1] }, { ...C, nh: [3, 0] }, { ...C, nh: [6, 0], lean: 1, hit: 1 }, { ...C, nh: [6, 0], lean: 1 }, { ...C, nh: [4, 0] }, C, C],
      kick: [{}, { kick: [2, 2] }, { kick: [3, 0], knee: 1 }, { kick: [7, -1], lean: -1, hit: 2 }, { kick: [7, -1], lean: -1 }, { kick: [3, 0], knee: 1 }, { kick: [2, 2] }, {}],
      kickhigh: [{}, { kick: [2, 1] }, { kick: [4, -2], lean: -1, knee: 1 }, { kick: [7, -5], lean: -2, nh: [0, 2], hit: 2 }, { kick: [7, -5], lean: -2, nh: [0, 2] }, { kick: [4, -2], lean: -1, knee: 1 }, { kick: [2, 2] }, {}],
      kicklow: [C, { ...C, kick: [2, 1] }, { ...C, kick: [4, 1], lean: -1 }, { ...C, kick: [7, 1], lean: -1, nh: [-2, 2], hit: 2 }, { ...C, kick: [7, 1], lean: -1, nh: [-2, 2] }, { ...C, kick: [4, 1], lean: -1 }, C, C],
      knee: [{}, { nf: [-2.6, 0], nh: [4, -1] }, { kick: [2, 1], nh: [4, -1] }, { kick: [2, 0], knee: 2, lean: -1, nh: [3, 1], hit: 3 }, { kick: [2, 0], knee: 2, lean: -1, nh: [3, 1] }, { kick: [2, 1] }, {}, {}],
      jumpkick: [C, { nf: [-1, 0], ff: [0, 0], nh: [3, -3] }, { kick: [3, 0], knee: 1, ff: [-1, -2] }, { kick: [7, 0], ff: [-1, -2], lean: -1, nh: [-1, 1], hit: 2 }, { kick: [7, 0], ff: [-1, -2], lean: -1, nh: [-1, 1] }, { kick: [4, 2], ff: [0, -1] }, { nf: [-1, 0], ff: [1, 0] }, C],
      jumppunch: [C, { nf: [-1, 0], ff: [0, 0], nh: [2, -4] }, { nf: [-1, -2], ff: [2, -2], nh: [-1, -4] }, { nf: [-1, -2], ff: [2, -2], nh: [6, 1], lean: 1, hit: 1 }, { nf: [-1, -2], ff: [2, -2], nh: [6, 1], lean: 1 }, { nf: [-1, -1], ff: [2, -1], nh: [4, 0] }, {}, C],
      block: [{}, { nh: [3, -1], fh: [4, -2] }, { nh: [3, -2], fh: [4, -3] }, { nh: [3, -2], fh: [4, -3], lean: -1, hit: 4 }, { nh: [3, -2], fh: [4, -3], lean: -1 }, { nh: [3, -2], fh: [4, -3] }, { nh: [3, -1] }, {}],
      blocklow: [C, { ...C, nh: [3, -1] }, { ...C, nh: [3, -2], fh: [4, -3] }, { ...C, nh: [3, -2], fh: [4, -3], lean: -1, hit: 4 }, { ...C, nh: [3, -2], fh: [4, -3], lean: -1 }, { ...C, nh: [3, -2], fh: [4, -3] }, C, C],
      roll: [0, 1, 1, 2, 2, 3, 3, 0].map(n => ({ ...C, nh: [3, 2], fh: [3, 1], turn: n })),
      bow: [0, 1, 2, 3, 3, 2, 1, 0].map(n => ({ nh: [n, L], fh: [2 + n, L], nf: [-.4, 0], ff: [.4, 0], lean: n, hdx: n > 1 ? 1 : 0, hdy: Math.max(0, n - 1) })),
      win: [{ nh: [1, L] }, { nh: [3, -2] }, { nh: [2, -5] }, { nh: [2, -5] }, { nh: [2, -4] }, { nh: [2, -5], nf: [-1, -1], ff: [1, -1] }, { nh: [2, -5] }, { nh: [2, -3] }] }[base][i];
    Object.assign(o, G, K); if (o.hit) o.w = 0; if (o.kick && BIG) o.kick = o.kick.map(v => Math.round(v * 1.25));
  }
  if (BIG) for (const q of ['nf', 'ff', 'nh', 'fh']) o[q] = [Math.round(o[q][0] * 1.25 * 100) / 100, q[1] === 'f' ? Math.round(o[q][1] * 1.25) : o[q][1] < 0 ? Math.round(o[q][1] * 1.3) : o[q][1]];
  return o;
}

/* ---------- Kleidung ---------- */
function mats(c) {
  const t = c.top, b = c.bottom, long = ['lang', 'anzug', 'raumanzug', 'ruestung', 'mantel', 'streifen', 'warn', 'gi', 'tarn'].includes(t);
  const sk = M.SKIN, robot = c.kind === 'roboter', bones = c.kind === 'skelett';
  return {
    torso: t === 'frei' ? sk : M.TOP,
    upper: ['frei', 'muskelshirt', 'weste', 'fell'].includes(t) || TOPS[t] && !TOPS[t].s ? sk : M.TOP,
    fore: robot ? M.WEAPON : c.hand === 'lang' ? M.ACCENT : t !== 'netz' && (long || TOPS[t] && TOPS[t].s === 1) ? M.TOP : sk,
    hand: { handschuh: M.ACCENT, lang: M.ACCENT, krallen: M.WHITE, box: M.RED, bandage: M.WHITE }[c.hand] || (t === 'raumanzug' || robot ? M.WEAPON : sk),
    thigh: t === 'raumanzug' ? M.TOP : PANTS.includes(b) || ['kurzhose', 'hotpants', 'badehose'].includes(b) ? M.BOTTOM : robot ? sk : { over: M.ACCENT, strumpf: M.IRON }[c.bein] || sk,
    shin: t === 'raumanzug' ? M.TOP : PANTS.includes(b) ? M.BOTTOM : robot ? M.WEAPON : { knie: M.WHITE, over: M.ACCENT, strumpf: M.IRON }[c.bein] || sk,
    shoe: bones && !PANTS.includes(b) || c.schuh === 'barfuss' ? sk : M.SHOES, long
  };
}

/* ---------- Wurfobjekte und Geschosse ---------- */
const CH = { g: M.GREY, w: M.WHITE, r: M.RED, y: M.FX, b: M.WOOD, i: M.IRON, k: M.DARK, s: M.SKIN, a: M.ACCENT, h: M.HAIR, t: M.HAT, f: M.SHOES };
const ITEMS = { stein: ['.gg', 'ggi', 'gi.'], messer: ['b....', '.bwww', 'b....'], granate: ['.gy', 'iii', 'iii', '.i.'], bombe: ['..y', '.b.', 'iii', 'iwi', 'iii'], ball: ['.rr.', 'rwrk', 'rrrr', '.rr.'], knochen: ['w...w', 'wwwww', 'w...w'] };
const turn = (rows, n) => { for (; n > 0; n--) rows = [...rows[0]].map((_, x) => rows.map(q => q[x]).reverse().join('')); return rows; };
function thing(b, name, cx, cy, n, part) { const q = turn(ITEMS[name] || ITEMS.stein, n), w = q[0].length, h = q.length; q.forEach((t, y) => [...t].forEach((ch, x) => { if (ch !== '.') b.set(cx - (w >> 1) + x, cy - (h >> 1) + y, CH[ch], part); })); }
function objectBuf(c, base, i) {
  const b = new Buf(), m = S / 2, draw = rows => { if (BIG) { rows.forEach((t, y) => [...t].forEach((ch, x) => { if (ch !== '.') for (let q = 0; q < 4; q++) b.set((m - t.length & ~1) + x * 2 + (q & 1), m - rows.length + y * 2 + (q >> 1), CH[ch], P.FX); })); return; } const w = rows[0].length, h = rows.length; rows.forEach((t, y) => [...t].forEach((ch, x) => { if (ch !== '.') b.set(m - Math.ceil(w / 2) + x, m - Math.ceil(h / 2) + y, CH[ch], P.FX); })); };
  if (base === 'item') { const q = ITEMS[c.wurf] || ITEMS.stein; draw(turn(q, i >> 1)); return b; }
  const w = isCreature(c.kind) ? (BOTS.includes(c.kind) || c.kind === 'ufo' ? 'blaster' : 'keine') : c.weapon, f = i >> 1;
  if (w === 'pistole') draw([['.www', 'ywww'], ['.www', '.www'], ['.www', 'yyww'], ['.www', '.www']][f].slice(0, 2));
  else if (w === 'gewehr') draw([['y.yyyww'], ['..yyyww'], ['yy.yyww'], ['...yyww']][f]);
  else if (w === 'minigun') draw([['yww.yww'], ['.yww.yw'], ['ww.yww.'], ['yww.yww']][f]);
  else if (w === 'blaster') draw([['yywwwwyy', 'yywwwwyy'], ['.ywwwwwy', '.ywwwwwy'], ['yyywwwyy', 'yyywwwyy'], ['..yywwwy', '..yywwwy']][f]);
  else if (w === 'bogen') draw([['ww.....g.', 'wbbbbbbgg', 'ww.....g.'], ['.w.....g.', 'wbbbbbbgg', '.w.....g.'], ['w......g.', 'wbbbbbbgg', 'w......g.'], ['.w.....g.', 'wbbbbbbgg', '.w.....g.']][f]);
  else if (w === 'werfer') draw([['b.....', 'ygggr.', 'ygggrr', 'b.....'].slice(0, 4), ['b.....', '.gggr.', 'ygggrr', 'b.....'], ['b.....', 'ygggr.', '.gggrr', 'b.....'], ['b.....', '.gggr.', '.gggrr', 'b.....']][f]);
  else if (w === 'strahler') draw([['y.w.y', 'y.w.y', 'y.w.y'], ['.w.y.', '.w.y.', '.w.y.'], ['w.y.w', 'w.y.w', 'w.y.w'], ['.y.w.', '.y.w.', '.y.w.']][f]);
  else if (BLADES.includes(w)) draw([['ww..', '.yw.', '..yw', '..yw', '..yw', '.yw.', 'ww..'], ['w...', '.w..', '.yw.', '.yw.', '.yw.', '.w..', 'w...'], ['ww..', '.yw.', '..yw', '..yw', '..yw', '.yw.', 'ww..'], ['.w..', '..w.', '..yw', '..yw', '..yw', '..w.', '.w..']][f]);
  else if (w === 'stab') draw([['..y..', '..w..', 'ywwwy', '..w..', '..y..'], ['y...y', '.w.w.', '..w..', '.w.w.', 'y...y'], ['.....', '..y..', '.ywy.', '..y..', '.....'], ['y...y', '.www.', '.www.', '.www.', 'y...y']][f]);
  else draw([['.yy.', 'ywwy', 'ywwy', '.yy.'], ['.yyy.', 'ywwwy', 'ywwwy', 'ywwwy', '.yyy.'], ['.yy.', 'ywwy', 'ywwy', '.yy.'], ['yy', 'yy']][f]);
  return b;
}
const BLADES = ['schwert', 'energie', 'axt', 'hammer', 'speer', 'katana', 'dolch', 'keule', 'sense', 'besen', 'peitsche', 'stock'];
function drawWeapon(b, c, x, y, o) {
  const E = BIG ? 1 : 0;
  const w = c.weapon === 'stock' ? 'stab' : c.weapon === 'peitsche' ? 'dolch' : c.weapon, W_ = M.WEAPON, up = o.w === 1; let tip = x + 1;
  if (o.w === 3 && w !== 'stab' && !BLADES.includes(w)) { if (o.slash) { b.set(x + 1, y, M.FX, P.FX); if (o.slash === 1) { b.set(x + 2, y - 1, M.FX, P.FX); b.set(x + 2, y + 1, M.FX, P.FX); } } return; }
  const put = (dx, dy, m) => b.set(x + dx, y + dy, m || W_, P.WEAPON);
  switch (w) {
    case 'pistole': put(1, 0); put(2, 0); put(0, -0); put(1, 1); if (E) put(3, 0); tip = x + 3 + E; break;
    case 'gewehr': for (let k = -2; k <= 3 + E; k++) put(k, 0); put(-3, 1); put(-2, 1); put(1, 1); tip = x + 4 + E; break;
    case 'blaster': for (let k = -1; k <= 2 + E; k++) { put(k, 0); put(k, 1); } put(1, 0, M.ACCENT); put(3 + E, 0); tip = x + 4 + E; break;
    case 'armkanone': for (let k = -1; k <= 1; k++) { put(k, 0); put(k, 1); } put(2, 0, M.ACCENT); put(2, 1, M.ACCENT); tip = x + 3; break;
    case 'bogen': put(1, -3); put(2, -2); put(2, -1); put(2, 0); put(2, 1); put(2, 2); put(1, 3); if (!up && o.fx !== 2) for (let k = -2; k < 5; k++) put(k, 0, k === 4 ? M.WHITE : M.ACCENT); tip = x + 3; break;
    case 'strahler': put(1, 0); put(2, 0, M.ACCENT); put(3, 0); put(2, -1, M.ACCENT); put(1, 1); tip = x + 4; break;
    case 'werfer': for (let k = -4; k <= 2 + E; k++) { put(k, 0); put(k, -1); } put(2 + E, 0, M.ACCENT); put(2 + E, -1, M.ACCENT); put(-4, -1, M.ACCENT); put(0, 1); tip = x + 3 + E; break;
    case 'minigun': for (let k = -2; k <= 3 + E; k++) { put(k, 0); if (k > 0) put(k, 1, k % 2 ? M.DARK : W_); } put(-2, 1); put(-1, 1, M.ACCENT); put(0, 1, M.ACCENT); put(-1, -1); tip = x + 4 + E; break;
    case 'saege': put(-2, 0, M.ACCENT); put(-1, 0, M.ACCENT); put(0, 0, M.ACCENT); put(-1, 1, M.ACCENT); put(0, 1, M.ACCENT); put(-1, -1, M.DARK); for (let k = 1; k < 5 + E; k++) { put(k, 0, M.WHITE); put(k, 1, k % 2 ? M.IRON : W_); } tip = x + 4; break;
    case 'katana': case 'dolch': case 'keule': case 'sense': case 'besen':
    case 'stab': case 'schwert': case 'energie': case 'axt': case 'hammer': case 'speer': {
      const sw = ['schwert', 'energie', 'katana', 'dolch'].includes(w), sh = w === 'dolch' ? 2 : 0, bl = sw && w !== 'energie' ? M.WHITE : w === 'energie' ? M.ACCENT : w === 'stab' ? W_ : M.WOOD;
      const tool = (ex, ey, vert) => { // Kopf von Axt, Hammer, Speer am Ende des Stiels
        const q = (l, t, m) => vert ? put(ex + t, ey - l, m) : put(ex + l, ey + t, m);
        if (w === 'axt') { q(0, 1); q(-1, 1); q(0, 2); q(-1, 2, M.WHITE); if (E) { q(-2, 1); q(-2, 2); } } if (w === 'hammer') { q(0, -1); q(0, 0); q(0, 1); q(1, -1); q(1, 0); q(1, 1); } if (w === 'speer') { q(1, 0, M.WHITE); q(0, 0); } if (w === 'keule') { q(0, 0, M.WOOD); q(0, 1, M.WOOD); q(-1, 1, M.WOOD); q(-1, 0, M.WOOD); q(1, 0, M.WOOD); q(1, 1, M.WHITE); } if (w === 'sense') { q(0, 0); q(0, 1); q(0, 2, M.WHITE); q(-1, 3, M.WHITE); if (E) q(-2, 4, M.WHITE); } if (w === 'besen') { q(0, -1, M.FX); q(0, 0, M.FX); q(0, 1, M.FX); q(1, -1, M.FX); q(1, 0, M.FX); q(1, 1, M.FX); q(-1, 0, M.RED); }
      }; const isTool = ['axt', 'hammer', 'speer', 'keule', 'sense', 'besen'].includes(w);
      if (o.w === 3) {
        if (o.slash) { for (let k = 1; k < 5 - sh; k++) put(k, 0, bl); put(0, 0, M.ACCENT); if (o.slash === 1) { b.set(x + 3, y - 1, M.FX, P.FX); b.set(x + 2, y - 2, M.FX, P.FX); b.set(x + 1, y - 3, M.FX, P.FX); b.set(x, y - 4, M.FX, P.FX); } else { b.set(x + 3, y + 1, M.FX, P.FX); b.set(x + 2, y + 2, M.FX, P.FX); } if (isTool) tool(4, 0, false); }
        else if (o.mi === 5) { for (let k = 1; k < 4; k++) put(k, k, bl); } else if (o.mi < 3) { for (let k = 1; k < 5 - sh; k++) put(-k + 1, -k, bl); } else { for (let k = 1; k < 5 - sh; k++) put(0, -k, bl); if (isTool) tool(0, -4, true); }
        return;
      }
      if (up) { for (let k = sw ? 1 : -2; k < 5 + E - sh; k++) put(1, -k, bl); if (isTool) tool(1, -4 - E, true); else if (sw) { put(0, 0, w === 'energie' ? M.WEAPON : M.ACCENT); put(1, 0, w === 'energie' ? M.WEAPON : M.ACCENT); if (w !== 'energie') put(2, 0, M.ACCENT); put(1, 1, M.WEAPON); } else { put(1, -5 - E, M.ACCENT); if (E) { put(0, -5, M.ACCENT); put(2, -5, M.ACCENT); put(1, -5, M.ACCENT); } put(0, -4, M.ACCENT); put(2, -4, M.ACCENT); put(1, -4, M.ACCENT); } }
      else { for (let k = sw ? 1 : -2; k < 4 + E - sh / 2; k++) put(k, 0, bl); if (isTool) tool(3 + E, 0, false); else if (sw) { if (w === 'energie') put(1, 0); else { put(1, -1, M.ACCENT); put(1, 1, M.ACCENT); } } else { put(3, 0, M.ACCENT); put(3, -1, M.ACCENT); } tip = x + 4; }
      break;
    }
  }
  if (o.fx) flash(b, c, Math.min(tip, o.fx === 1 ? S - 2 : S - 3), y, o.fx);
}
// Muendungsfeuer: abschaltbar, und nie bei Waffen, die nicht feuern (Bogen, Klingen, Stiele, Kettensaege)
const fires = c => isCreature(c.kind) || !(c.weapon === 'bogen' || c.weapon === 'saege' || BLADES.includes(c.weapon)), hasFlash = c => c.blitz !== false && fires(c);
function flash(b, c, x, y, f) {
  if (!hasFlash(c)) return;
  const m = M.FX;
  if (f === 1) { b.set(x, y, M.WHITE, P.FX); b.set(x + 1, y, m, P.FX); }
  else { b.set(x, y, M.WHITE, P.FX); b.set(x + 1, y, M.WHITE, P.FX); b.set(x + 2, y, m, P.FX); b.set(x + 1, y - 1, m, P.FX); b.set(x + 1, y + 1, m, P.FX); b.set(x, y - 1, 0); }
}

/* ---------- Mensch und menschenaehnliche ---------- */
function limb(b, x0, y0, x1, y1, len, dir, w, m1, m2, part, far) {
  const [kx, ky] = joint(x0, y0, x1, y1, len / 2 + .35, dir);
  line(b, x0, y0, kx, ky, w, m1, part, far); line(b, kx, ky, x1, y1, w, m2, part, far);
  if (m1 !== m2) line(b, x0, y0, (x0 + kx) / 2, (y0 + ky) / 2, w, m1, part, far);
}
function humanoid(c, base, i) {
  if (base === 'die') return dying(c, i);
  if (base === 'crawl' || base === 'crawlshoot') return crawling(c, base, i);
  if (base === 'climb') return climbing(c, i);
  const o = pose(base, i, c, dims(c)), b = standing(c, o); if (!o.turn) return b;
  const n = o.turn, r = b.map((x, y) => n === 1 ? [S - 1 - y, x] : n === 2 ? [S - 1 - x, S - 1 - y] : [y, S - 1 - x]), z = box(r), dx = Math.round((S - 1 - z.x0 - z.x1) / 2) - 1; return r.map((x, y) => [x + dx, y + S - 1 - z.y1]);
}
function standing(c, o) {
  const b = new Buf(), d = dims(c), m = mats(c);
  const hipY = S - d.leg + o.hy, top = hipY - d.torso, tx = CX - (d.tw >> 1) + (d.tw < 4 ? 0 : 0) , lean = o.lean;
  const oldBend = c.age === 'alt' ? 1 : 0;
  const shx = CX + lean - (d.arm > 1 ? 1 : 0), shy = top + (o.shy || 0) + (d.torso > 3 ? 1 : 0);
  const hx = CX - 2 - Math.ceil(Math.max(0, d.hs) / 2) + lean + o.hdx + oldBend, hy = top - d.head + o.hdy;
  o.sway = o.sway || 0;
  const ho = { hurt: o.hurt, sway: o.sway };
  const fullRobe = GOWNS.includes(c.bottom), Tp = TOPS[c.top] || {};
  // ferner Arm und fernes Bein
  const arm = (h, part, far) => {
    const x1 = shx + (far ? 1 : 0) + h[0], y1 = shy + h[1];
    limb(b, shx + (far ? 1 : 0), shy, x1, y1, d.torso + 1, h[1] < 1 && h[0] > 2 ? -.01 : -1, far ? Math.min(d.arm, 1) : d.arm, m.upper, m.fore, part, far);
    b.set(x1, y1, m.hand, part, far); if (d.arm > 1 && !far) b.set(x1, y1 + (Math.abs(h[0]) > Math.abs(h[1]) ? 1 : 0), m.hand, part, far);
    return [x1, y1];
  };
  const leg = (f, part, far) => {
    if (o.kick && !far) { // ausgestrecktes Bein
      const x0 = tx + 1, y0 = Math.min(hipY, S - 2), [kx, ky] = o.kick, x1 = x0 + kx, y1 = Math.min(S - 1 - (ky > 0 ? 0 : 1), y0 + ky), mx = o.knee ? x0 + kx : (x0 + x1) / 2, my = o.knee ? y0 + ky : (y0 + y1) / 2, w = Math.min(2 + (BIG ? 1 : 0), d.legw + (BIG ? 1 : 0));
      line(b, x0, y0, mx, my, w, m.thigh, part); if (o.knee) { const ey = Math.min(S - 1, my + Math.max(2, d.leg - 2)); line(b, mx - (o.knee > 1 ? 1 : 0), my, mx - (o.knee > 1 ? 2 : 1), ey, w, m.shin, part); b.row(ey, mx - 1, mx + 1, m.shoe, part); return; }
      line(b, mx, my, x1, y1, w, m.shin, part); for (let q = -1; q < w; q++) b.set(x1 + (ky < -2 ? 0 : 1), y1 + q, m.shoe, part); b.row(y1, x1, x1 + 1, m.shoe, part); return;
    }
    const x0 = far ? tx + Math.max(1, Math.min(2, d.tw - d.legw)) : tx + (d.tw > 5 ? 1 : 0), w = d.legw;
    if (o.kneel) {
      const r = S - 1;
      if (far) { b.row(r, x0 - 3, x0 + w - 1, m.shin, part, far); b.row(r - 1, x0, x0 + w - 1, m.thigh, part, far); b.set(x0 - 3, r, m.shoe, part, far); b.set(x0 - 3, r - 1, m.shoe, part, far); return; }
      for (let y = hipY; y < r; y++) b.row(y, x0, x0 + 3 + (w > 2 ? 1 : 0), m.thigh, part); b.row(r - 1, x0 + 2, x0 + 3 + (w > 2 ? 1 : 0), m.shin, part); b.row(r, x0 + 2, x0 + 4, m.shoe, part); return;
    }
    const lift = Math.min(-f[1], S - hipY - 2), n = S - hipY - Math.max(0, lift), bulge = lift > 0 ? .7 + lift * .45 : f[0] > 1 ? .5 : 0;
    let x = x0;
    for (let q = 0; q < n; q++) {
      const t = n > 1 ? q / (n - 1) : 1; x = x0 + Math.round(f[0] * t + bulge * Math.sin(Math.PI * t) + .01);
      const st = c.schuh, up = st === 'hoch' || st === 'plateau' ? Math.min(3, n - 1) : ['stiefel', 'raketen', 'absatz'].includes(st) || c.top === 'raumanzug' || c.top === 'ruestung' ? 1 : 0, boot = q < n - 1 && q >= n - 1 - up && n > 2;
      let mt = boot ? m.shoe : q < n / 2 - .5 ? m.thigh : m.shin; if (!boot && mt === M.BOTTOM && c.bottom === 'hotpants' && q) mt = m.shin === M.BOTTOM ? M.SKIN : m.shin;
      if (mt === M.SKIN && !boot && c.kind !== 'roboter') { if (c.bein === 'ringel') mt = q % 2 ? M.ACCENT : M.WHITE; if (c.bein === 'schoner' && q === (n >> 1)) mt = M.WEAPON; if (c.bein === 'stulpen' && q >= n - 3) mt = M.ACCENT; }
      b.row(hipY + q, x, x + w - 1, mt, part, far); if (c.bein === 'netz' && mt === M.SKIN) b.set(x + q % 2, hipY + q, M.IRON, part, far);
      if (c.bottom === 'schlag' && q === n - 2) b.set(x + w, hipY + q, M.BOTTOM, part, far); if (c.bottom === 'cargo' && q === 1 && !far) b.set(x + w - 1, hipY + q, M.ACCENT, part); if (c.bottom === 'sport' && !far && !boot) b.set(x, hipY + q, M.WHITE, part);
    }
    const fy = hipY + n - 1, xe = x + Math.max(2, w); b.row(fy, x, xe, m.shoe, part, far);
    if (c.schuh === 'flip' || c.schuh === 'ballerina') { if (n > 1) b.row(fy, x, xe - (c.schuh === 'flip' ? 0 : 1), M.SHOES, part, far); if (c.schuh === 'flip') b.set(x + 1, fy, M.SKIN, part, far); }
    if (c.schuh === 'roll') { b.row(fy, x, xe, M.WHITE, part, far); b.set(x, fy, M.RED, part, far); b.set(xe, fy, M.RED, part, far); if (n > 2) b.row(fy - 1, x, xe - 1, M.SHOES, part, far); }
    if (c.schuh === 'sandalen') { for (let q = x; q <= xe; q += 2) b.set(q, fy, M.SKIN, part, far); }
    if (c.schuh === 'turn') b.set(xe, fy, M.WHITE, part, far);
    if (c.schuh === 'absatz' && n > 1) b.set(x + 1, fy, 0);
    if (c.schuh === 'raketen' && lift > 0) { b.set(x, fy + 1, M.FX, P.FX); if (lift > 1) b.set(x, fy + 2, M.FX, P.FX); }
  };
  arm(o.fh, P.FARM, true);
  if (!fullRobe) leg(o.ff, P.FLEG, true);
  tailC(b, c, tx, hipY - 1, o.sway);
  if (c.kind === 'affe') { const w = o.sway ? 1 : 0, tq = hipY - 1; for (const [x, y] of [[-1, 0], [-2, 0], [-3, -1], [-4, -2], [-4 + w, -3], [-3 + w, -4]]) b.set(tx + x, tq + y, M.SKIN, P.BACK); }
  // Ruecken
  const bx = tx + Math.round(lean * .5) - 1;
  if (c.back === 'umhang') for (let y = top; y < Math.min(S, hipY + 3); y++) { const k = y - top; b.row(y, bx - (k > 2 ? 1 : 0) + (k > 3 ? Math.min(0, o.sway) * 1 : 0) - (o.sway && k > 3 ? 1 : 0), bx + 1, M.ACCENT, P.BACK); }
  if (c.back === 'rucksack' || c.back === 'jetpack') { for (let y = top; y < top + 3; y++) b.row(y, bx - 1, bx, M.ACCENT, P.BACK); if (c.back === 'jetpack') { b.row(top, bx - 1, bx, M.WEAPON, P.BACK); b.set(bx - 1, top + 3, M.FX, P.FX); if (o.sway) b.set(bx - 1, top + 4, M.FX, P.FX); } }
  backC(b, c, bx, top, hipY, o.sway);
  putHead(b, c, hx, hy, ho, d.hs, 'back');
  if (!fullRobe) leg(o.nf, P.NLEG, false);
  // Rumpf
  for (let y = top; y < hipY; y++) {
    const k = y - top, sh = Math.round(lean * (1 - k / d.torso)), fem = c.sex === 'w';
    let a = tx + sh, e = a + d.tw - 1;
    if (d.tw >= 5 && k >= d.torso - 1 && c.build !== 'maechtig') { a++; }
    if (fem && k === d.torso - 2 && d.torso > 3) a++;
    if (o.shy && k === 0) continue;
    if (o.chest && k === 1) e++; if (o.chest === 2 && k === 0) e++;
    if (fem && k === 1 && !d.small) e++;
    if (oldBend && k === 0) { a--; }
    b.row(y, a, e, m.torso, P.TORSO);
    if (c.kind === 'skelett' && c.top === 'frei') { if (k % 2) b.row(y, a, e, 0, 0), b.set(a + 1, y, M.SKIN, P.TORSO); }
    if (c.top === 'anzug') { if (k < 2) b.set(e, y, M.WHITE, P.TORSO); if (k < 2) b.set(e - (k ? 0 : 1), y, k ? M.ACCENT : M.WHITE, P.TORSO); }
    if (c.top === 'ruestung' && k === 1) b.set(e - 1, y, M.ACCENT, P.TORSO);
    if (c.top === 'raumanzug' && k === 1) b.row(y, e - 1, e, M.ACCENT, P.TORSO);
    if (c.kind === 'roboter' && c.top !== 'raumanzug' && k === 1) b.set(e - 1, y, M.ACCENT, P.TORSO);
    if (c.top === 'gi') { if (k < 2) b.set(e - k, y, M.SKIN, P.TORSO); if (k === d.torso - 1) b.row(y, a, e, M.ACCENT, P.TORSO); }
    if (c.top === 'tarn' && (k + CX) % 2) { b.set(a + 1, y, M.BOTTOM, P.TORSO); b.set(e, y, M.BOTTOM, P.TORSO); }
    if (c.top === 'fell') { b.row(y, a, e, k < Math.ceil(d.torso / 2) ? M.TOP : M.SKIN, P.TORSO); if (!k) b.set(e, y, M.SKIN, P.TORSO); }
    if (c.top === 'weste') { b.set(e, y, M.WHITE, P.TORSO); if (d.tw > 4) b.set(e - 1, y, M.WHITE, P.TORSO); }
    if (c.top === 'latz') { if (k) b.row(y, a + 1, e, M.BOTTOM, P.SKIRT); else b.set(e - 1, y, M.BOTTOM, P.SKIRT); }
    if (c.top === 'streifen' && k % 2) b.row(y, a, e, M.ACCENT, P.TORSO);
    if (c.top === 'warn') { if (k === 1 || k === 3) b.row(y, a, e, M.WHITE, P.TORSO); else b.set(e - 1, y, M.WHITE, P.TORSO); }
    if (c.top === 'trikot' && k === 1) { b.set(e - 1, y, M.WHITE, P.TORSO); b.set(a, y, M.ACCENT, P.TORSO); }
    if (c.top === 'muskelshirt' && k === 0) { b.set(a, y, M.SKIN, P.TORSO); b.set(e, y, M.SKIN, P.TORSO); }
    if (TOPS[c.top]) topC(b, c, k, d.torso, a, e, y);
    if (k === d.torso - 1 && (PANTS.includes(c.bottom) && c.bottom !== 'leggings' || c.bottom === 'kurzhose') && d.torso > 3 && !['raumanzug', 'mantel', 'latz', 'warn', 'kimono', 'hoodie', 'pulli', 'badeanzug', 'schuerze'].includes(c.top)) b.row(y, a, e, M.ACCENT, P.TORSO);
    if (k === d.torso - 1 && (['slip', 'hotpants', 'badehose', 'leggings'].includes(c.bottom)) && c.top !== 'badeanzug' && c.top !== 'raumanzug') b.row(y, a, e, M.BOTTOM, P.TORSO);
    neckC(b, c, k, a, e, y, o.sway);
  }
  // Rock, Kleid, Robe, Mantel
  const sk = (n, mt, open) => { for (let k = 0; k < n; k++) { const y = hipY + k; if (y >= S) break; const gr = Math.min(k + 1 >> 1, 1) + (n > 3 && k > 2 ? 1 : 0); b.row(y, tx - gr + (k > 1 ? Math.min(0, o.sway) : 0), (open ? tx + 1 : tx + d.tw - 1 + (o.kneel ? 1 : 0) + gr), mt, P.SKIRT); } };
  if (SKIRTS.includes(c.bottom)) { b.row(hipY - 1, tx, tx + d.tw - 1, M.BOTTOM, P.SKIRT); const n = ['minirock', 'tutu'].includes(c.bottom) ? (BIG ? 2 : 1) : Math.max(1, d.leg - 3); sk(n, M.BOTTOM); if (c.bottom === 'falten') for (let x = tx - 1; x <= tx + d.tw; x += 2) for (let y = hipY; y < hipY + n; y++) if (b.p[y * S + x] === P.SKIRT) b.set(x, y, M.ACCENT, P.SKIRT); if (c.bottom === 'tutu') { b.row(hipY, tx - 2, tx + d.tw + 1, M.BOTTOM, P.SKIRT); b.set(tx - 2, hipY + 1, M.WHITE, P.SKIRT); b.set(tx + d.tw + 1, hipY + 1, M.WHITE, P.SKIRT); } }
  if (c.bottom === 'kleid') sk(Math.max(1, d.leg - 2), M.TOP);
  if (fullRobe) { sk(d.leg - 1, gownMat(c)); b.row(S - 1, CX - 1 + o.nf[0] * .7, CX + 1 + o.nf[0] * .7, m.shoe, P.NLEG); if (Math.abs(o.nf[0] - o.ff[0]) > 1) b.row(S - 1, CX - 1 + o.ff[0] * .7, CX + o.ff[0] * .7, m.shoe, P.FLEG, true); b.row(hipY, tx, tx + d.tw - 1, M.ACCENT, P.SKIRT); }
  if (c.top === 'mantel') sk(Math.max(1, d.leg - 2), M.TOP, true);
  if (c.top === 'schuerze') for (let y = hipY - 1; y < hipY + Math.max(1, d.leg - 3); y++) for (let x = tx + d.tw - 2; x < tx + d.tw + 2; x++) if (b.m[y * S + x] && b.p[y * S + x] !== P.FARM && x < S) b.set(x, y, M.WHITE, P.SKIRT);
  putHead(b, c, hx, hy, ho, d.hs);
  // naher Arm und Waffe
  const hand = [Math.round(shx + o.nh[0]), Math.round(shy + o.nh[1])];
  if (o.item) thing(b, c.wurf, hand[0] + o.fly + (o.fly ? 0 : d.arm > 1 ? 1 : 0), hand[1] - 1, 0, P.WEAPON);
  const wx = hand[0] + (d.arm > 1 && o.nh[0] < 3 ? 1 : 0);
  if (o.w && c.weapon !== 'keine') drawWeapon(b, c, wx, hand[1], o); else if (o.w === 2 && o.fx) flash(b, c, hand[0] + 1, hand[1], o.fx); else if (o.w === 3) drawWeapon(b, c, wx, hand[1], o);
  if (o.hit) { const [hx2, hy2] = o.hit === 2 ? [tx + 1 + o.kick[0] + 2, hipY + o.kick[1]] : o.hit === 3 ? [tx + 5, hipY] : [hand[0] + 1, hand[1]], X = Math.min(S - 2, hx2 + 1); b.set(X, hy2 - 1, M.FX, P.FX); b.set(X + 1, hy2, M.WHITE, P.FX); b.set(X, hy2 + 1, M.FX, P.FX); if (BIG) { b.set(X + 1, hy2 - 2, M.FX, P.FX); b.set(X + 1, hy2 + 2, M.FX, P.FX); } }
  if (c.weapon !== 'armkanone' || !o.w || o.w === 3) arm(o.nh, P.NARM); else limb(b, shx, shy, shx + o.nh[0] - 2, shy + o.nh[1], d.torso, -.01, d.arm, m.upper, m.fore, P.NARM);
  return b;
}
// Oberteile im Comic-Stil: Zeile k von n im Rumpf
function topC(b, c, k, n, a, e, y) {
  const t = c.top, T = P.TORSO, SK = M.SKIN, A = M.ACCENT, h = TOPS[t].haut, all = m => b.row(y, a, e, m, T);
  if (h === 1 && k >= Math.max(2, Math.ceil(n * .55))) all(SK); if (h === 2 && k !== 1) { all(SK); if (!k) b.set(e - 1, y, M.TOP, T); } if (h === 3 && !k) { all(SK); if (t !== 'korsett') b.set(e - 1, y, M.TOP, T); }
  if (t === 'korsett' && k) b.set(e - 1, y, k % 2 ? M.WHITE : A, T); if (t === 'badeanzug' && k === 2) b.set(a, y, A, T);
  if (t === 'schuerze' && k) { b.row(y, e - 1, e, M.WHITE, T); if (k === n - 1) b.set(a, y, M.WHITE, T); }
  if (TOPS[t].offen) { b.set(e, y, M.WHITE, T); if (e - a > 2) b.set(e - 1, y, t === 'leder' ? M.WHITE : A, T); if (t === 'leder' && !k) b.set(e - 1, y, M.WEAPON, T); }
  if (t === 'bluse') { if (!k) { b.set(e, y, SK, T); b.set(e - 1, y, M.WHITE, T); } else if (k % 2) b.set(e, y, M.WHITE, T); } if (t === 'pulli' && !k) b.row(y, a + 1, e, A, T);
  if (t === 'hoodie') { if (!k) b.set(a - 1, y, M.TOP, T); if (k === n - 2) b.row(y, e - 1, e, A, T); if (k === 1) b.set(e, y, M.WHITE, T); } if (t === 'matrose') { if (!k) { all(A); b.set(e, y, SK, T); } if (k === 1) b.set(e, y, M.RED, T); }
  if (t === 'kimono') { if (k < 2) b.set(e - k, y, k ? M.WHITE : SK, T); if (k >= n - 2 && k > 1) all(A); } if (t === 'toga') { for (let x = a; x <= e; x++) if (x - a > k * 1.4 + .5) b.set(x, y, k > 2 ? M.TOP : SK, T); if (!k) b.set(a, y, A, T); } if (t === 'netz') for (let x = a; x <= e; x++) if ((x + y) % 2) b.set(x, y, SK, T);
}
function neckC(b, c, k, a, e, y, sway) {
  const A = M.ACCENT, T = P.TORSO; switch (c.schmuck) {
    case 'schal': if (!k) { b.row(y, a, e + 1, A, T); b.set(a - 1, y, A, P.BACK); b.set(a - 2, y + (sway ? 0 : 1), A, P.BACK); if (BIG) b.set(a - 3, y + (sway ? 0 : 2), A, P.BACK); } break; case 'halstuch': if (!k) b.row(y, a + 1, e, A, T); if (k === 1) b.set(e - 1, y, A, T); break;
    case 'krawatte': if (k < 3) b.set(e - (k ? 0 : 1), y, A, T); break; case 'fliege': if (!k) b.row(y, e - 1, e, M.RED, T); break; case 'kette': if (k === 1) b.row(y, e - 1, e, M.FX, T); break; case 'perlen': if (!k) b.row(y, e - 1, e, M.WHITE, T); break;
    case 'medaille': if (!k) b.set(e - 1, y, M.RED, T); if (k === 1) b.set(e, y, M.FX, T); break; case 'amulett': if (k === 1) b.set(e - 1, y, M.BLUE, T); break; case 'choker': if (!k) b.row(y, e - 1, e, A, T); break; }
}
function tailC(b, c, x, y, sway) {
  const w = sway ? 1 : 0, put = (l, m) => l.forEach(([a, q]) => b.set(x + a, y + q, m, P.BACK)), F_ = c.kind === 'mensch' ? M.HAIR : M.SKIN;
  switch (c.schweif) { case 'katze': put([[-1, 1], [-2, 1], [-3, 0], [-3, -1], [-3 - w, -2], [-4, -3]], F_); break; case 'fuchs': put([[-1, 0], [-2, 0], [-2, 1], [-3, 0], [-3, 1], [-3, -1], [-4, 0], [-4, -1], [-4 - w, -2], [-3, -2]], F_); put([[-4 - w, -3], [-5, -2]], M.WHITE); break; case 'hase': put([[-1, 0], [-1, 1], [-2, 0]], M.WHITE); break;
    case 'teufel': put([[-1, 1], [-2, 2], [-3, 2], [-4, 1], [-4, 0]], M.RED); put([[-4 - w, -1], [-5 - w, -1], [-3 - w, -1], [-4 - w, -2]], M.RED); break; case 'echse': put([[-1, 0], [-1, 1], [-2, 1], [-2, 2], [-3, 2], [-3, 3], [-4, 3 - w]], M.SKIN); put([[-2, 0], [-3, 1], [-4, 2 - w]], M.ACCENT); break; }
}
function backC(b, c, x, y, hip, sway) {
  const w = sway ? 1 : 0, K = P.BACK, r = (q, a, e, m) => b.row(y + q, x + a, x + e, m, K);
  switch (c.back) { case 'fluegel': r(-2 - w, -4, -3, M.WHITE); r(-1 - w, -5, -2, M.WHITE); r(0, -5, 1, M.WHITE); r(1, -5, 0, M.WHITE); r(2, -4, -1, M.GREY); r(3, -3, -2, M.WHITE); break;
    case 'schwingen': r(-2 - w, -4, -4, M.IRON); r(-1 - w, -5, -3, M.IRON); r(0, -6, 0, M.IRON); r(1, -6, 0, M.ACCENT); r(2, -6, -6, M.IRON); r(2, -4, -4, M.IRON); r(2, -2, -2, M.IRON); break;
    case 'koecher': for (let q = 0; q < 4; q++) r(q, -1, 0, M.WOOD); r(-1, -1, -1, M.WHITE); r(-1, 0, 0, M.RED); r(-2, -1, -1, M.WHITE); break; case 'klinge': for (let q = -1; q < 5; q++) r(q, -2 + (q < 1 ? 0 : q < 3 ? 1 : 2) - 1, -2 + (q < 1 ? 0 : q < 3 ? 1 : 2), M.WEAPON); r(-2, -4, -2, M.ACCENT); r(-3, -4, -4, M.WOOD); break;
    case 'schild': for (let q = 0; q < 5; q++) r(q, q === 4 ? -1 : -2, 0, q === 2 ? M.WHITE : M.ACCENT); break; case 'gitarre': r(-3, -3, -3, M.WOOD); r(-2, -3, -3, M.WOOD); r(-1, -2, -2, M.WOOD); r(0, -2, -2, M.WOOD); for (let q = 1; q < 5; q++) r(q, q === 2 ? -2 : -3, 0, M.ACCENT); r(3, -1, -1, M.IRON); break; }
}
function crawling(c, base, i) {
  const b = new Buf(), d = dims(c), m = mats(c), th = d.small ? (BIG ? 3 : 2) : BIG ? (d.legw > 2 ? 5 : 4) : d.arm > 1 ? 4 : 3, al = d.small ? 2 : BIG ? 4 : 3;
  const y0 = S - al - th + (i % 4 === 0 ? 1 : 0) * 0, x0 = d.small || BIG ? 4 : 3, x1 = d.small ? 7 : BIG ? 10 : 8, s = [2, 1, 0, -1, -2, -1, 0, 1][i], l = [0, 0, 0, 0, 0, 1, 1, 1][i], l2 = [0, 1, 1, 1, 0, 0, 0, 0][i];
  const arm = (h, up, p, far) => { line(b, x1 - 1 + (far ? 1 : 0), y0 + th - 1, x1 + h, S - 1 - up, far ? 1 : d.arm, m.fore, p, far); b.set(x1 - 1 + (far ? 1 : 0), y0 + th - 1, m.upper, p, far); b.row(S - 1 - up, x1 + h, x1 + h + 1, m.hand, p, far); };
  const leg = (h, up, p, far) => { const kx = x0 + 1 + h; line(b, x0, y0 + th - 1, kx, S - 2 - up, 2, m.thigh, p, far); line(b, kx, S - 1 - up, kx - 3, S - 1 - up, 1, m.shin, p, far); b.set(kx - 3, S - 1 - up, m.shoe, p, far); b.set(kx - 3, S - 2 - up, m.shoe, p, far); };
  const shoot = base === 'crawlshoot';
  arm(-s * .8 + (shoot ? -1 : 0), l2, P.FARM, true); leg(s * .8, l, P.FLEG, true);
  const oo = { sway: i % 4 > 1 ? -1 : 0 }, hx = d.small ? x1 : x1 - 0, hy = y0 - d.head + (BIG && !d.small ? 4 : 3);
  putHead(b, c, hx, hy, c.kind === 'mensch' ? { ...oo, cut: y0 } : oo, d.hs, 'back');
  leg(-s * .8, l2, P.NLEG);
  for (let k = 0; k < th; k++) b.row(y0 + k, x0 - (k > 0 ? 1 : 0), x1, m.torso, P.TORSO);
  { const h = (TOPS[c.top] || {}).haut; if (h === 1 || h === 2) for (let k = 0; k < th; k++) b.row(y0 + k, x0 - (k > 0 ? 1 : 0), h === 2 ? x1 - 3 : x1 - 2, M.SKIN, P.TORSO); if (h === 2) for (let k = 0; k < th; k++) b.row(y0 + k, x1 - 1, x1, M.SKIN, P.TORSO); if ((TOPS[c.top] || {}).offen) b.row(y0 + th - 1, x0 + 2, x1, M.WHITE, P.TORSO); if (c.top === 'netz') for (let k = 0; k < th; k++) for (let x = x0; x <= x1; x++) if ((x + k) % 2) b.set(x, y0 + k, M.SKIN, P.TORSO); }
  tailC(b, c, x0 - 1, y0, i % 4 > 1); if (c.schmuck === 'schal') b.row(y0, x1 - 1, x1, M.ACCENT, P.TORSO);
  if ([...PANTS, ...SHORTS, ...SKIRTS].includes(c.bottom) && c.bottom !== 'schurz' && c.top !== 'raumanzug' && c.top !== 'badeanzug') for (let k = 0; k < th; k++) b.row(y0 + k, x0 - (k > 0 ? 1 : 0), x0, M.BOTTOM, P.TORSO);
  if (['kleid', 'robe', 'langrock'].includes(c.bottom) || c.top === 'mantel') for (let k = 0; k < th + (GOWNS.includes(c.bottom) ? 2 : 1); k++) b.row(y0 + k, x0 - 2, x0 + 1, gownMat(c), P.TORSO);
  if (c.kind === 'skelett' && c.top === 'frei') for (let x = x0; x < x1; x += 2) b.set(x, y0 + 1, 0);
  if (c.back === 'rucksack' || c.back === 'jetpack') { b.row(y0 - 1, x0 + 1, x0 + 3, M.ACCENT, P.BACK); b.row(y0 - 2, x0 + 1, x0 + 3, c.back === 'jetpack' ? M.WEAPON : M.ACCENT, P.BACK); }
  if (['koecher', 'klinge', 'schild', 'gitarre'].includes(c.back)) { b.row(y0 - 1, x0, x0 + 4, c.back === 'klinge' ? M.WEAPON : c.back === 'koecher' ? M.WOOD : M.ACCENT, P.BACK); if (c.back !== 'klinge') b.row(y0 - 2, x0 + 1, x0 + 3, c.back === 'koecher' ? M.WHITE : M.ACCENT, P.BACK); }
  if (c.back === 'fluegel' || c.back === 'schwingen') { const q = c.back === 'fluegel' ? M.WHITE : M.IRON; b.row(y0 - 1, x0 - 1, x0 + 3, q, P.BACK); b.row(y0 - 2, x0 - 2, x0 + 2, c.back === 'fluegel' ? q : M.ACCENT, P.BACK); b.row(y0 - 3, x0 - 2, x0, q, P.BACK); }
  if (c.back === 'umhang') { b.row(y0 - (c.fall === 'boden' ? 0 : 1), x0 - 1, x1 - 1, M.ACCENT, P.BACK); if (c.fall === 'boden') for (let y = y0 + 1; y < S - 1; y++) b.row(y, x0 + (y > y0 + 2 ? (i >> 1) % 2 : 0), x1 - 2 - (y === S - 2 ? 1 : 0), M.ACCENT, P.BACK); else { b.row(y0, x0 - 2, x1 - 1, M.ACCENT, P.BACK); b.row(y0 + 1, x0 - 3, x0 - 1, M.ACCENT, P.BACK); b.row(y0 + 2, x0 - 3, x0 - 2, M.ACCENT, P.BACK); } }
  const drape = c.kind === 'mensch' && { lang: 3, pony: 3, wellen: 4, wild: 4, dread: 4, mega: 5, boden: 12, langzopf: 6, zopf: 2, pferd: 3, tiefpferd: 3, wellenpferd: 4, krauspferd: 3, flechtpferd: 6, bubble: 5, schwaenze: 3, zoepfe: 3, rattenschwanz: 2 }[c.hair], thin = !['lang', 'pony', 'wellen', 'wild', 'dread', 'mega', 'boden'].includes(c.hair); // langes Haar liegt auf dem Ruecken oder haengt herab
  if (drape && c.fall === 'boden') for (let y = Math.max(0, hy + d.head - 3); y < Math.min(S - 1, y0 + 1 + drape); y++) b.row(y, hx - 2, hx + (thin ? -1 : 1) - (y > y0 + 2 ? 1 : 0), M.HAIR, P.HEAD);
  else if (drape) { const e = Math.max(0, x1 - drape); b.row(y0, e, x1, M.HAIR, P.HEAD); if (['langzopf', 'zoepfe', 'flechtpferd', 'bubble'].includes(c.hair)) b.set(e + 1, y0, M.ACCENT, P.HEAD); else b.row(y0 - 1, e + 1, x1, M.HAIR, P.HEAD); if (c.hair === 'boden') for (let y = y0 + 1; y < S; y++) b.row(y, 0, y === S - 1 ? 1 : 0, M.HAIR, P.HEAD); }
  putHead(b, c, hx, hy, oo, d.hs);
  if (shoot) {
    const f = [0, 1, 2, 0, 0, 1, 2, 0][i], ay = Math.min(S - 3, hy + d.head + 0), hx2 = x1 + 3 - (f === 2 ? 1 : 0);
    line(b, x1, ay, hx2, ay, 1, m.fore, P.NARM); b.set(hx2, ay, m.hand, P.NARM);
    if (c.weapon === 'keine') { if (f) flash(b, c, hx2 + 1, ay, f); } else drawWeapon(b, c, hx2 - (['gewehr', 'blaster', 'werfer', 'minigun', 'saege'].includes(c.weapon) ? 1 : 0), ay, { w: 2, fx: f });
  } else arm(s * .8, l, P.NARM);
  return b;
}
function climbing(c, i) {
  const b = new Buf(), d = dims(c), m = mats(c), k = i / 8 * Math.PI * 2, a = Math.cos(k), bob = Math.abs(a) > .6 ? 0 : 0;
  const hipY = S - d.leg - bob, top = hipY - d.torso, mid = S / 2, x0 = mid - Math.ceil(d.tw / 2), x1 = x0 + d.tw - 1, hx = mid - Math.ceil(d.head / 2), hy = top - d.head;
  const up = v => Math.round(v * 1.5);
  const leg = (x, v) => { const fy = S - 1 - Math.max(0, up(v) + 1); line(b, x, hipY, x, fy, d.legw > 1 ? 2 : 1, m.thigh, P.NLEG); if (fy - hipY > 1) line(b, x, hipY + 2, x, fy, d.legw > 1 ? 2 : 1, m.shin, P.NLEG); b.row(fy, x, x + (d.legw > 1 ? 1 : 0), m.shoe, P.NLEG); if (['stiefel', 'hoch', 'raketen'].includes(c.schuh)) b.row(fy - 1, x, x + (d.legw > 1 ? 1 : 0), m.shoe, P.NLEG); };
  const lw = d.legw > 1 ? 2 : 1;
  if (!GOWNS.includes(c.bottom)) { leg(x0, a); leg(x1 - lw + 1, -a); } else { b.row(S - 1 - Math.max(0, up(a)), x0, x0 + 1, m.shoe, P.NLEG); b.row(S - 1 - Math.max(0, up(-a)), x1 - 1, x1, m.shoe, P.NLEG); }
  const armU = (sx, dir, v) => { const hyy = top - 2 - up(v), ex = sx + dir; line(b, sx, top + 1, ex, top, d.arm, m.upper, P.FARM); line(b, ex, top, ex + (dir > 0 ? 1 : -1) * (d.head > 5 && !d.small ? 1 : 0), hyy, d.arm, m.fore, P.FARM); b.row(hyy, ex + (dir > 0 ? 1 : -1) * (d.small ? 0 : 1), ex + (dir > 0 ? 1 : -1) * (d.small ? 0 : 1) + d.arm - 1, m.hand, P.FARM); };
  const rx = { small: 1 };
  armU(x0 - (d.arm > 1 ? 1 : 1), -1, -a); armU(x1 + 1, 1, a);
  for (let y = top; y < hipY; y++) { b.row(y, x0, x1, m.torso, P.TORSO); if (c.kind === 'skelett' && c.top === 'frei' && (y - top) % 2) { b.row(y, x0, x1, 0); b.set(mid, y, M.SKIN, P.TORSO); } }
  { const h = (TOPS[c.top] || {}).haut; for (let y = top; y < hipY; y++) { const k = y - top; if (h === 1 && k >= Math.max(2, Math.ceil(d.torso * .55)) || h === 2 && k !== 1) b.row(y, x0, x1, M.SKIN, P.TORSO); if (h === 3 && !k) { b.set(x0, y, M.SKIN, P.TORSO); b.set(x1, y, M.SKIN, P.TORSO); } if (c.top === 'netz') for (let x = x0; x <= x1; x++) if ((x + y) % 2) b.set(x, y, M.SKIN, P.TORSO); } }
  if (['schal', 'halstuch', 'choker'].includes(c.schmuck)) b.row(top, x0 + (c.schmuck === 'schal' ? 0 : 1), x1, M.ACCENT, P.TORSO);
  if (['slip', 'hotpants', 'badehose', 'leggings'].includes(c.bottom) && c.top !== 'badeanzug' && c.top !== 'raumanzug') b.row(hipY - 1, x0, x1, M.BOTTOM, P.TORSO); if (c.bottom === 'hotpants' || c.bottom === 'slip') { const n = c.bottom === 'slip' ? 0 : 1; if (n) b.row(hipY, x0, x1, M.BOTTOM, P.TORSO); }
  if (['hose', 'kurzhose', 'schlag', 'cargo', 'sport'].includes(c.bottom) && d.torso > 3 && !['raumanzug', 'mantel', 'badeanzug', 'hoodie', 'pulli'].includes(c.top)) b.row(hipY - 1, x0, x1, M.ACCENT, P.TORSO);
  const sk = (n, mt) => { for (let q = 0; q < n; q++) b.row(hipY + q, x0 - (q ? 1 : 0), x1 + (q ? 1 : 0), mt, P.SKIRT); };
  if (SKIRTS.includes(c.bottom)) { b.row(hipY - 1, x0, x1, M.BOTTOM, P.SKIRT); sk(['minirock', 'tutu'].includes(c.bottom) ? (BIG ? 2 : 1) : Math.max(1, d.leg - 3), M.BOTTOM); } if (c.bottom === 'kleid' || c.top === 'mantel') sk(Math.max(1, d.leg - 2), M.TOP); if (GOWNS.includes(c.bottom)) sk(d.leg - 1, gownMat(c));
  tailC(b, c, x0, hipY - 1, a > 0);
  const o = { rear: true, sway: 0 };
  putHead(b, c, hx, hy, o, d.hs);
  if (c.kind === 'mensch') {
    const len = { lang: 4, pony: 5, wellen: 6, mega: 8, boden: S, wild: 4, dread: 5, vokuhila: 2 }[c.hair] || 0, end = Math.min(S - 1, top - 1 + len), hw = hx + d.head - 2;
    for (let y = top - 1; y < end; y++) for (let x = hx + 1; x <= hw; x++) if (c.hair !== 'dread' || (x - hx) % 2) b.set(x + (c.hair === 'wellen' && (y - top) % 4 > 1 ? 1 : 0), y, c.hair === 'dread' && (y - top) % 3 === 1 ? M.ACCENT : M.HAIR, P.HEAD);
    const one = { zopf: 3, pferd: 4, langzopf: 8, tiefpferd: 4, wellenpferd: 5, krauspferd: 4, flechtpferd: 8, bubble: 7 }[c.hair]; if (one) for (let y = top - 2; y < Math.min(S - 1, top + one); y++) b.row(y, mid - 1 + (c.hair === 'langzopf' && y % 2 ? 0 : 0), mid - (c.hair === 'langzopf' && y % 2 ? 1 : 0), y === top - 2 ? M.ACCENT : M.HAIR, P.HEAD);
    if (['schwaenze', 'zoepfe', 'rattenschwanz'].includes(c.hair)) for (const x of [hx, hx + d.head - 1]) for (let y = top - 2; y < top + 3; y++) b.set(x, y, y === top - 2 ? M.ACCENT : M.HAIR, P.HEAD);
  }
  if (c.back === 'umhang') for (let y = top; y < Math.min(S, hipY + 2); y++) b.row(y, x0 - (y > top + 1 ? 1 : 0), x1 + (y > top + 1 ? 1 : 0), M.ACCENT, P.BACK);
  if (c.back === 'fluegel' || c.back === 'schwingen') { const q = c.back === 'fluegel' ? M.WHITE : M.IRON; for (let y = 0; y < 4; y++) { b.row(top + y, x0 - 3 + (y > 2 ? 1 : 0), x0 + 1 - (y >> 1), y === 1 && q === M.IRON ? M.ACCENT : q, P.BACK); b.row(top + y, x1 - 1 + (y >> 1), x1 + 3 - (y > 2 ? 1 : 0), y === 1 && q === M.IRON ? M.ACCENT : q, P.BACK); } b.row(top - 1, x0 - 3, x0 - 2, q, P.BACK); b.row(top - 1, x1 + 2, x1 + 3, q, P.BACK); }
  if (['koecher', 'klinge', 'schild', 'gitarre'].includes(c.back)) for (let y = -1; y < 4; y++) { const q = { koecher: M.WOOD, klinge: M.WEAPON, schild: M.ACCENT, gitarre: M.ACCENT }[c.back]; if (c.back === 'schild') y >= 0 && b.row(top + y, mid - 2, mid + 1, y === 1 ? M.WHITE : q, P.BACK); else if (c.back === 'gitarre') b.row(top + y, y < 1 ? mid : mid - 2, y < 1 ? mid : mid + 1, y < 1 ? M.WOOD : q, P.BACK); else b.row(top + y, mid - 1, mid, y < 0 ? M.WHITE : q, P.BACK); }
  if (c.back === 'rucksack' || c.back === 'jetpack') for (let y = top; y < top + 3; y++) { b.row(y, mid - 2, mid + 1, M.ACCENT, P.BACK); if (c.back === 'jetpack') b.row(y, mid - 1, mid, M.WEAPON, P.BACK); }
  return b;
}
function dying(c, i) {
  const d = dims(c), L = d.torso, c2 = Object.assign({}, c);
  const base = { hy: 0, lean: 0, hdx: 0, hdy: 0, chest: 0, nf: [-1, 0], ff: [1, 0], nh: [3, -1], fh: [4, 0], w: 0, fx: 0, sway: 0, knee: 1, hurt: true };
  if (i === 0) return standing(c2, Object.assign(base, { lean: -1 }));
  if (i === 1) return standing(c2, Object.assign(base, { lean: -2, hdx: -1, hy: 1, nh: [3, -2], fh: [4, -1], nf: [1, 0] }));
  if (i === 2) return standing(c2, Object.assign(base, { lean: -1, hdx: -1, hdy: 1, hy: Math.max(1, d.leg - 2), kneel: 1, nf: [2, 0], ff: [-3, 0], nh: [-1, L], fh: [2, L] }));
  // liegend: gerade Figur um 90 Grad gedreht, Kopf nach hinten
  const st = standing(c2, Object.assign(base, { nh: i < 5 ? [3, 0] : [1, L], fh: [1, L], nf: i === 3 ? [1, 0] : [-1, 0], ff: i === 3 ? [2, -1] : [0, 0] }));
  if (i === 3) { // kippt nach hinten
    const t = st.map((x, y) => [Math.round(x - (S - 1 - y) * .55 + (BIG ? 4 : 3)), Math.round(S - 1 - (S - 1 - y) * .72 + Math.max(0, (x - 6)) * -.0)]);
    return t;
  }
  let lie = st.map((x, y) => [y, S - 1 - x]); // Kopf links, Gesicht oben
  let maxY = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (lie.m[y * S + x]) maxY = y;
  let minX = S - 1; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (lie.m[y * S + x]) minX = Math.min(minX, x);
  const lift = i === 4 ? 1 : 0, sx = minX >> 1;
  return lie.map((x, y) => [x - sx, y + (S - 1 - maxY) - lift]);
}

/* ---------- Kleine und grosse Wesen ---------- */
function creature(c, base, i) {
  base = { stance: 'idle', punch: 'melee', upper: 'melee', punchlow: 'melee', kick: 'melee', kickhigh: 'melee', kicklow: 'melee', knee: 'melee', jumpkick: 'jump', jumppunch: 'jump', block: 'kneel', blocklow: 'kneel', roll: 'jump', bow: 'kneel', win: 'jump' }[base] || base;
  const b = new Buf(), k = c.kind, U = (BIG ? { klein: 9, mittel: 13, gross: 16 } : { klein: 7, mittel: 10, gross: 13 })[c.size], big = c.size === 'gross', sm = c.size === 'klein';
  const el = BASE[base] && BASE[base].el || 0; if (el) base = BASE[base].as;
  const SH = [0, 1, 2, 2, 0, 0, 0, 0], WS = [0, 1, 2, 0, 0, 1, 2, 0], br = [0, 0, 1, 1, 1, 1, 0, 0][i];
  const a = { h: U, w: U, y: 0, fx: 0, ph: 0, dead: 0, hurt: 0, rear: 0, dx: 0, air: 0, bite: 0, mv: 0 };
  const w2 = Math.sin(i / 8 * Math.PI * 2);
  switch (base) {
    case 'idle': a.h += br ? 0 : big || BIG ? -2 : -1; a.ph = 0; a.br = br; break;
    case 'walk': case 'gehen': a.ph = i; a.mv = 1; break;
    case 'walkshoot': a.ph = i; a.mv = 1; a.fx = WS[i]; break;
    case 'shoot': a.fx = SH[i]; a.dx = SH[i] === 2 ? -1 : 0; break;
    case 'kneel': a.h = Math.max(6, Math.round(U * .75)) + (br ? 0 : big || k === 'schleim' ? -2 : -1); a.low = 1; a.br = br; break;
    case 'kneelshoot': a.h = Math.max(sm ? 6 : 5, Math.round(U * .75)); a.low = 1; a.fx = SH[i]; break;
    case 'crawl': case 'crawlshoot': a.h = Math.max(k === 'minibot' ? 6 : 5, Math.round(U * .55)); a.low = 2; a.ph = i; a.mv = 1; if (base === 'crawlshoot') a.fx = WS[i]; break;
    case 'jump': a.h = U + [-3, 1, 1, 0, 0, 0, 1, -3][i]; a.y = [0, 1, 2, 3, 3, 1, 1, 0][i]; a.air = i > 0 && i < 7 ? 1 : 0; a.ph = i; break;
    case 'fall': a.h = U + [1, 0, 1, 0, 1, -3, -2, -1][i]; a.y = i < 5 ? 2 : 0; a.air = i < 5 ? 1 : 0; a.ph = i; break;
    case 'hurt': a.h = U - [1, 2, 2, 1, 1, 0, 0, 0][i]; a.dx = -[1, 2, 2, 2, 1, 1, 0, 0][i]; a.hurt = i < 6; break;
    case 'melee': a.dx = [-1, -1, -2, 2, 2, 1, 0, 0][i]; a.bite = i === 3 || i === 4 ? 1 : 0; a.h += i < 3 ? -1 : 0; break;
    case 'die': a.dead = i; a.hurt = 1; a.h = Math.max(2, Math.round(U * [1, .9, .75, .6, .45, .3, .2, .15][i])); a.w = U + Math.min(3, i >> 1); break;
    case 'throw': a.thr = i + 1; a.h += i < 3 ? -1 : 0; a.dx = [0, -1, -1, 1, 1, 0, 0, 0][i]; a.bite = i === 3 || i === 4 ? 1 : 0; break;
    case 'climb': a.rear = 1; a.ph = i; a.climb = 1; a.mv = 1; a.dx = Math.round(Math.cos(i / 8 * Math.PI * 2)); break;
  }
  a.w = Math.min(a.w, S - 3);
  const cap = S - a.y; a.h = Math.min(a.h, cap);
  const g = S - 1 - a.y, x0 = CX - (a.w >> 1) + a.dx + (big ? 1 : 0), cx = x0 + (a.w - 1) / 2, SK = M.SKIN, A = M.ACCENT;
  const eyes = (ex, ey, gap, sz) => {
    if (a.rear) return; ex = Math.round(ex); ey = Math.round(ey); const f = c.face;
    if (a.hurt) { b.set(ex, ey, M.DARK, P.HEAD); b.set(ex - gap, ey, M.DARK, P.HEAD); b.set(ex - 1, ey, M.DARK, P.HEAD); return; }
    if (f === 'zyklop') { const e = Math.round(ex - gap / 2); for (let y = 0; y < 2 + (big ? 1 : 0); y++) b.row(ey + y, e - 1, e + 1, M.WHITE, P.HEAD); b.set(e + 1, ey + 1, M.DARK, P.HEAD); b.set(e, ey + 1, M.DARK, P.HEAD); return; }
    for (const x of [ex, ex - gap]) {
      if (sz > 1) { b.set(x - 1, ey, M.WHITE, P.HEAD); b.set(x - 1, ey + 1, M.WHITE, P.HEAD); b.set(x, ey, M.WHITE, P.HEAD); }
      else b.set(x, ey, M.WHITE, P.HEAD);
      b.set(x, ey + 1, f === 'boese' ? M.RED : M.DARK, P.HEAD);
      if (f === 'boese') { b.set(x, ey, M.DARK, P.HEAD); } if (f === 'muede') { b.set(x, ey, SK, P.HEAD); if (sz > 1) b.set(x - 1, ey, SK, P.HEAD); }
    }
  };
  const mouth = (x, y, n) => { if (a.rear) return; const open = a.fx || a.bite; for (let q = 0; q < n; q++) { b.set(x - q, y, M.DARK, P.HEAD); if (open) b.set(x - q, y + 1, M.RED, P.HEAD); } if (a.bite) { b.set(x, y, M.WHITE, P.HEAD); b.set(x - 2, y, M.WHITE, P.HEAD); } };
  const spit = (x, y) => { if (a.thr > 3 && a.thr < 6) thing(b, c.wurf, Math.min(S - 2, Math.round(x) + (a.thr === 4 ? 0 : 2)), Math.round(y), 0, P.WEAPON); if (a.fx) flash(b, c, Math.min(Math.round(x - Math.abs(el) / 30), a.fx === 1 ? S - 2 : S - 3), Math.max(1, Math.min(S - 2, Math.round(y - el / 24))), a.fx); };
  const dome = (h, w, yb, m, sq) => { for (let r = 0; r < h; r++) { const t = (r + .5) / h, half = w / 2 * Math.pow(1 - Math.pow(t, sq || 2.4), .5); const l = Math.ceil(cx - half + .01), e = Math.floor(cx + half - .01); if (e >= l) b.row(yb - r, l, e, m, P.TORSO); } };
  const wob = a.mv ? [0, 1, 1, 0, 0, -1, -1, 0][a.ph] : 0;

  if (ANIMALS.includes(k) || FANTASTIC.includes(k)) return animal(b, c, k, a, { i, base, g, cx, x0, U, big, sm, spit, eyes, mouth });
  if (k === 'schleim') {
    const sq = a.mv ? [0, 1, 2, 1, 0, -1, -2, -1][a.ph] : 0, h = Math.max(2, Math.round(a.h * .8) + (a.low === 2 ? 0 : sq > 0 ? 1 : sq < 0 ? -1 : 0)), w = a.w + (sq < 0 && !a.fx ? 1 : 0) - (sq > 0 ? 1 : 0) - (a.air ? 1 : 0);
    dome(h, w, g, SK, 2.4); if (!a.air && w < S - 3) { b.set(x0 - 1, g, SK, P.TORSO); if (!a.dead) b.set(Math.round(cx + w / 2 + .4), g, SK, P.TORSO); }
    if (h > 4) { b.set(cx - w / 4, g - h + 2, M.WHITE, P.TORSO); if (c.size !== 'klein') b.set(cx - w / 4 - 1, g - h + 3, M.WHITE, P.TORSO); if (!sm) { b.set(cx - 2, g - 1, A, P.TORSO); b.set(cx + 3, g - 1, A, P.TORSO); } }
    if (h > 2) eyes(cx + w / 4 + 1, g - Math.round(h * .62), sm ? 2 : 3, sm ? 1 : 2);
    if (h > 5) mouth(Math.round(cx + w / 4), g - 1 - (big ? 1 : 0), sm ? 2 : 3);
    spit(cx + w / 2 + 1, g - 2);
  } else if (k === 'pilz') {
    const h = a.h, ch = Math.max(2, Math.round(h * .5)), sh = Math.max(0, h - ch - 1);
    if (!a.dead || a.dead < 5) for (const [off, far] of [[4, 1], [0, 0]]) { const f = a.mv ? foot(a.ph + off) : [far ? 1.5 : -1.5, a.air ? (far ? -1 : 0) : 0]; b.row(g + (a.mv ? Math.max(-1, f[1]) : 0), cx + f[0] * .8 - .5, cx + f[0] * .8 + (sm ? .5 : 1), M.SHOES, far ? P.FLEG : P.NLEG, far); }
    const sw = Math.max(3, Math.round(a.w * .55)); for (let r = 0; r < sh; r++) b.row(g - 1 - r, cx - sw / 2 + .5, cx + sw / 2 - .5, SK, P.TORSO);
    const cy = g - 1 - sh; for (let r = 0; r < ch; r++) { const half = a.w / 2 * Math.pow(1 - Math.pow((r + .3) / ch, 2.6), .5); b.row(cy - r, Math.ceil(cx - half), Math.floor(cx + half), M.HAT, P.HAT); }
    if (ch > 2) { b.set(cx - 2, cy - 1, M.WHITE, P.HAT); b.set(cx + 2, cy - ch + 2, M.WHITE, P.HAT); if (!sm) { b.set(cx - 1, cy - 1, M.WHITE, P.HAT); b.set(cx + 3, cy - ch + 2, M.WHITE, P.HAT); b.set(cx - 3, cy - ch + 3, M.WHITE, P.HAT); } }
    if (sh > 1) { a.rear || (a.hurt ? eyes(cx + sw / 2 - 1, g - sh, 2, 1) : (b.set(cx + sw / 2 - 1, g - sh, M.DARK, P.HEAD), b.set(cx + sw / 2 - 1, g - sh + 1, c.face === 'boese' ? M.RED : M.DARK, P.HEAD), c.face !== 'zyklop' && (b.set(cx + sw / 2 - 3, g - sh, M.DARK, P.HEAD), b.set(cx + sw / 2 - 3, g - sh + 1, c.face === 'boese' ? M.RED : M.DARK, P.HEAD)))); }
    spit(cx + sw / 2 + 1, g - 2);
  } else if (k === 'spinne') {
    const flip = a.dead > 3, bh = Math.max(2, Math.round(U * .42)), bw = Math.round(U * .62), lift = a.low === 2 ? 1 : a.low || a.dead > 1 ? 1 + (a.br ? 1 : 0) : Math.round(U * .3) + (base === 'idle' && !a.br ? -1 : 0), yb = g - (flip ? 0 : lift), lx = cx - bw / 2 - .5;
    for (let s = 0; s < 4; s++) for (const far of [1, 0]) {
      const st = a.mv ? ((a.ph + s * 4 + far * 4) % 8) : 0, mvx = a.mv ? [1, 0, -1, -1, 0, 1, 1, 1][st] : 0, up = a.mv && st > 4 ? 1 : 0, sx = lx + 1 + s * (bw / 3.6), dir = [-1.3, -.6, .6, 1.3][s], reach = U * .33;
      if (far && s % 3 === 0 && sm) continue;
      if (flip) { line(b, sx, yb - bh + 1, sx + dir * (a.dead > 5 ? .3 : 1.5), yb - bh - (a.dead > 5 ? 1 : 2), 1, M.SHOES, P.NLEG, far); continue; }
      const kx = sx + dir * reach * .75, ky = yb - bh * .5 - (a.low ? 0 : 1), fx = sx + dir * reach + mvx * (sm ? .6 : 1) + (far ? 1 : 0), fy = a.air ? g + (s % 2) : g - up;
      line(b, sx, yb - 1, kx, ky, 1, M.SHOES, far ? P.FLEG : P.NLEG, far); line(b, kx, ky, fx, fy, 1, M.SHOES, far ? P.FLEG : P.NLEG, far);
    }
    for (let r = 0; r < bh; r++) { const t = (r + .5) / bh * 2 - 1, half = bw / 2 * Math.sqrt(1 - t * t * .8); b.row(yb - r, cx - 1 - half + .5, cx - 1 + half - .5, SK, P.TORSO); }
    const hs = Math.max(2, Math.round(U * .28)); for (let r = 0; r < hs; r++) b.row(yb - r, cx + bw / 2 - 1.5, cx + bw / 2 - 2 + hs, SK, P.HEAD);
    if (bh > 3) { b.set(cx - 2, yb - bh + 2, A, P.TORSO); b.set(cx - 3, yb - bh + 3, A, P.TORSO); b.set(cx - 1, yb - bh + 3, A, P.TORSO); }
    if (!flip) { const ex = cx + bw / 2 - 2 + hs; if (!a.rear) { b.set(ex, yb - hs + 1, a.hurt ? M.DARK : M.RED, P.HEAD); if (c.face !== 'zyklop' && hs > 2) b.set(ex - 2, yb - hs + 1, a.hurt ? M.DARK : M.RED, P.HEAD); if (hs > 2 || a.bite) b.set(ex + (a.bite ? 1 : 0), yb + (hs > 2 ? 0 : 1), M.WHITE, P.HEAD); } spit(ex + 1, yb - hs + 1); }
  } else if (k === 'flieger' || k === 'auge' || k === 'krake') {
    const R = Math.max(3, Math.round(U * (k === 'auge' ? .72 : k === 'krake' ? .72 : .5))), fl = a.mv || base === 'jump' || base === 'fall' ? i : i, wing = Math.round(Math.sin(fl / 8 * Math.PI * 2 + 1) * 2), dead = a.dead;
    let hov = a.low === 2 ? 1 + (a.ph % 4 > 1 ? 1 : 0) : a.low ? 1 + (a.br ? 1 : 0) : k === 'krake' ? 2 : Math.max(1, S - U - 1 > 5 ? 4 : 3) + (wing > 0 ? 0 : 1); if (dead) hov = Math.max(0, 4 - dead); if (base === 'jump' && k !== 'krake') hov = Math.min(S - R - 1, 2 + a.y * 2); else if (a.y) hov = 2;
    const hh = a.low === 2 ? Math.max(3, R - 2) : k === 'krake' ? Math.max(2, R - (dead ? dead >> 1 : 0) - (a.low ? 1 : 0)) : dead > 5 ? Math.max(2, R - 2) : R, yb = (k === 'krake' ? S - 1 - a.y : S - 1) - hov, bx = Math.round(cx - R / 2 + (k === 'flieger' ? 0 : 0));
    if (k === 'flieger') {
      const ws = sm ? 3 : big ? 6 : 4, fold = a.low === 2 || dead > 4, wy = fold ? 1 : wing;
      for (const s of [-1, 1]) for (let q = 1; q <= (fold ? ws - 2 : ws); q++) { const X = s < 0 ? bx - q : bx + R - 1 + q, Y = yb - (hh >> 1) - Math.round(wy * q / ws * (big ? 1.7 : 1.3)), th = Math.max(1, Math.round((ws - q + 2) * .6)); if (X > S - 3 && a.fx) continue; for (let r = 0; r < th; r++) b.set(X, Y + r, q === ws || r === 0 ? M.SHOES : A, s < 0 ? P.BACK : P.FARM, s > 0 && 0); }
      b.set(bx, yb - hh, SK, P.HEAD); b.set(bx + R - 1, yb - hh, SK, P.HEAD); if (big) { b.set(bx, yb - hh - 1, SK, P.HEAD); b.set(bx + R - 1, yb - hh - 1, SK, P.HEAD); }
    }
    if (k === 'auge' || k === 'krake') {
      const n = sm ? 3 : big ? 5 : 4, sp = (R - 1) / (n - 1), len = k === 'krake' ? hov + a.y * 0 : dead > 3 ? 0 : a.low ? 1 : sm ? 2 : 3;
      for (let t = 0; t < n; t++) for (let r = 1; r <= len; r++) { const wv = Math.round(Math.sin((r + t * 1.7) * 1.4 + i / 8 * Math.PI * 2) * (r > 1 ? .8 : .3)), out = k === 'krake' && r === len ? Math.sign(t - (n - 1) / 2) : 0; b.set(bx + t * sp + wv + out, yb + r, k === 'krake' ? SK : A, P.NLEG, t % 2); }
    }
    for (let r = 0; r < hh; r++) { const t = (r + .5) / hh * 2 - 1, half = R / 2 * Math.pow(1 - Math.pow(Math.abs(t), k === 'krake' && t < 0 ? 9 : 2.6), .5); b.row(yb - r, Math.round(bx + R / 2 - half), Math.round(bx + R / 2 + half) - 1, SK, P.TORSO); }
    if (k === 'auge' && !a.rear) {
      if (a.hurt) b.row(yb - (hh >> 1), bx + 1, bx + R - 1, M.DARK, P.HEAD);
      else { const e = Math.max(2, R - (sm ? 2 : 4)), ey = yb - Math.round((hh + e) / 2) + 1, ex = bx + R - e - (sm ? 0 : 1); for (let r = 0; r < e; r++) b.row(ey + r, ex, ex + e - 1, M.WHITE, P.HEAD); const p2 = Math.max(1, e >> 1); for (let r = 0; r < p2; r++) b.row(ey + r + (e - p2 >> 1), ex + e - p2, ex + e - 1, r === 0 && p2 > 1 ? A : M.DARK, P.HEAD); if (c.face === 'boese') b.row(ey, ex, ex + e - 1, M.RED, P.HEAD); if (c.face === 'muede') b.row(ey, ex, ex + e - 1, SK, P.HEAD); }
    } else if (hh > 2) eyes(bx + R - 1 - (R > 6 ? 1 : 0), yb - Math.round(hh * .7), R > 4 ? 3 : 2, R > 5 ? 2 : 1);
    if (k === 'flieger' && !a.rear) { b.set(bx + R - 2, yb - 1 + (hh > 4 ? 0 : 1), M.WHITE, P.HEAD); if (R > 4) b.set(bx + R - 4, yb - 1, M.WHITE, P.HEAD); if (a.bite) b.row(yb, bx + R - 3, bx + R - 1, M.RED, P.HEAD); }
    if (k === 'krake') { mouth(bx + R - 2, yb - 1, a.fx || a.bite ? 2 : 0); if (!sm) { b.set(bx + 1, yb - hh + 2, A, P.TORSO); b.set(bx + 2, yb - 1, A, P.TORSO); } }
    spit(bx + R, yb - (hh >> 1));
  } else if (k === 'wurm') {
    const n = sm ? 4 : big ? 6 : 5, r0 = sm ? 1.2 : big ? 2.2 : 1.7, sp = (a.w - r0 * 2) / (n - 1);
    for (let t = 0; t < n; t++) {
      const q = t / (n - 1), wave = a.dead ? 0 : a.air ? Math.sin(q * 3 + i) * 1.5 : a.mv ? Math.max(0, Math.sin(q * 5 - i / 8 * Math.PI * 2)) * (a.low ? 1 : sm ? 1.5 : 2.5) : 0;
      const raise = a.low === 1 && a.br && t === n - 1 ? 1 : a.low || a.dead > 2 ? 0 : Math.pow(q, 3) * (U * .45 + (a.br ? 1 : 0)), X = x0 + r0 + t * sp, Y = g - r0 + .5 - wave - raise, r = Math.max(.9, r0 - (a.dead > 4 ? 1 : 0) - (t === 0 ? .4 : 0) + (t === n - 1 ? .4 : 0));
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= r * r + .3) b.set(X + x, Math.min(g, Y + y), t % 2 && t < n - 1 ? A : SK, t === n - 1 ? P.HEAD : P.TORSO);
      if (t === n - 1) { if (!a.rear) { b.set(X + 1, Y - 1, a.hurt ? M.DARK : M.WHITE, P.HEAD); b.set(X + 1, Y, a.hurt ? M.DARK : c.face === 'boese' ? M.RED : M.DARK, P.HEAD); if (a.bite || a.fx) b.set(X + r, Y + 1, M.RED, P.HEAD); } if (!a.dead) { b.set(X - 1, Y - r - .6, M.HAT, P.HAT); if (!sm) b.set(X - 2, Y - r - 1.6, M.HAT, P.HAT); } spit(X + r + 1, Y); }
    }
  } else if (k === 'minibot') {
    const tr = Math.max(2, Math.round(U * .28)), bw = a.w - (sm ? 1 : 2), hTot = Math.max(tr + 1, a.h - (a.dead ? 0 : 1)), bh = hTot - tr + (a.mv && i % 4 > 1 ? 1 : 0), bx = Math.round(cx - bw / 2 + .5) - (a.fx || c.weapon !== 'keine' ? 1 : 0);
    for (let r = 0; r < tr; r++) for (let x = 0; x < bw + (sm ? 1 : 2); x++) { const X = bx - (sm ? 0 : 1) + x, corner = (r === 0 || r === tr - 1) && (x === 0 || x === bw + (sm ? 0 : 1)) && tr > 2; if (!corner) b.set(X, g - r, r === 0 || r === tr - 1 ? ((x + (a.mv ? (base === 'climb' ? i : 8 - i) : 0) + (r ? 1 : 0)) % 3 === 0 ? M.DARK : M.SHOES) : x % 3 === 1 ? M.WEAPON : M.SHOES, P.NLEG); }
    const yb = g - tr;
    for (let r = 0; r < bh; r++) b.row(yb - r, bx + (r === bh - 1 && bh > 3 ? 1 : 0), bx + bw - 1 - (r === bh - 1 && bh > 3 ? 1 : 0), SK, P.TORSO);
    if (bh > 2) { const ey = yb - bh + 2; if (!a.rear) { const e0 = bx + bw - (sm ? 3 : 5); if (a.hurt) b.row(ey, e0, bx + bw - 1, M.DARK, P.HEAD); else if (c.face === 'zyklop') { for (let y = 0; y < 2; y++) b.row(ey + y - (sm ? 0 : 0), bx + bw - 3, bx + bw - 1, M.DARK, P.HEAD); b.set(bx + bw - 2, ey, A, P.HEAD); if (!sm) b.set(bx + bw - 1, ey, A, P.HEAD); } else { b.row(ey, e0, bx + bw - 1, M.DARK, P.HEAD); if (!sm) b.row(ey + 1, e0, bx + bw - 1, M.DARK, P.HEAD); b.set(bx + bw - 1, ey, c.face === 'boese' ? M.RED : A, P.HEAD); b.set(bx + bw - (sm ? 3 : 4), ey, c.face === 'boese' ? M.RED : A, P.HEAD); } } if (bh > 5) { b.set(bx + 1, yb - 1, A, P.TORSO); b.set(bx + 3, yb - 1, M.WEAPON, P.TORSO); } }
    if (!a.dead || a.dead < 3) { const ant = br && base === 'idle' ? 1 : 0; b.set(bx + 1, yb - bh, M.WEAPON, P.HAT); b.set(bx + 1, yb - bh - 1 - 0, i % 4 < 2 || !ant ? A : M.WHITE, P.HAT); }
    else { const sx = [0, 0, 0, 3, 7, 2, 8, 0][a.dead]; if (a.dead < 7) { b.set(sx + 2, g - hTot - 2, M.FX, P.FX); b.set(sx + 4, g - hTot - 4, M.FX, P.FX); b.set(12 - sx, g - hTot - 1, M.WHITE, P.FX); } }
    if (!a.rear && !a.dead && (c.weapon !== 'keine' || a.fx || a.bite)) { const wy = yb - Math.max(0, Math.min(1, bh - 3)); b.row(wy, bx + bw, bx + bw + (sm ? 0 : 1) + (a.bite ? 1 : 0), M.WEAPON, P.WEAPON); spit(bx + bw + (sm ? 1 : 2), wy); }
  }
  return b;
}

/* ---------- Tiere und Fabelwesen ---------- */
// Koepfe nach rechts. cx/cy: Spalte/Zeile, die beim Vergroessern verdoppelt und beim Verkleinern weggelassen wird. k = Auge, m = Maul
const BEAST = {
  katze: { L: 8, H: 3, leg: 3, w: 1, tail: 'hoch', up: 3, cx: 1, cy: 1, head: ['s..s..', 'sssss.', 'ssskss', 'sssssa', '.wmmm.'] },
  hund: { L: 8, H: 3, leg: 3, w: 1, tail: 'wedel', up: 2, cx: 2, cy: 1, head: ['.ssss...', 'aasssss.', 'aasskss.', 'aassssKK', '.sswwww.', '...mm...'] },
  fuchs: { L: 8, H: 3, leg: 3, w: 1, tail: 'busch', up: 3, cx: 2, cy: 1, head: ['s..s....', 'sssss...', 'sssksss.', 'wsssssKK', '.wwmmm..'] },
  baer: { L: 8, H: 5, leg: 3, w: 2, tail: 'stummel', up: 1, cx: 1, cy: 1, head: ['s..s...', 'ssssss.', 'ssskss.', 'ssssaKK', 'ssssaaa', '.sssmm.'] },
  ratte: { L: 7, H: 3, leg: 2, w: 1, tail: 'faden', up: 1, cx: 1, cy: 1, head: ['.aa...', 'saas..', 'ssskss', 'sssssK', '..smm.'] },
  hase: { L: 6, H: 4, leg: 2, w: 1, tail: 'puschel', up: 5, cx: 1, cy: 0, hop: 1, head: ['s.s...', 's.s...', 'a.s...', 'sssss.', 'ssskss', 'ssssss', '.swwm.'] },
  schwein: { L: 8, H: 5, leg: 2, w: 2, tail: 'ringel', up: 0, cx: 1, cy: 1, head: ['s..s...', 'ssssss.', 'ssskss.', 'ssssaaa', 'ssssaKa', '.ssmmm.'] },
  krokodil: { L: 8, H: 3, leg: 1, w: 2, tail: 'lang', up: 0, cx: 1, cy: 4, spikes: 1, head: ['.ss.....', 'sskss...', 'ssssssss', 'ssmwmwmw', 'ssssssss'] },
  dino: { cx: 1, cy: 1, head: ['.sssss..', 'sssssss.', 'ssskssss', 'ssssssss', 'sssmwmwm', '.sssss..'] },
  drache: { cx: 1, cy: 2, head: ['w..w....', '.ww.....', '.sssss..', 'ssskssss', 'ssssssss', 'sssmwmwm', '.ssss...'] },
  huhn: { cx: 1, cy: 3, head: ['.r.r.', '.rrr.', 'ssss.', 'ssksy', 'sssyy', '.ssr.'] },
  vogel: { cx: 1, cy: 0, head: ['.sss.', 'ssks.', 'ssssy', '.sss.'] },
  schlange: { cx: 1, cy: 1, head: ['.sss.', 'sssks', 'sssss', '.smmm'] },
  schildkroete: { cx: 0, cy: 1, head: ['sss.', 'ssks', 'ssss', '.smm'] }
};
function beastHead(b, c, k, x, y, st, lvl) {
  const B = BEAST[k], g = BEAST[k].head.map(r => [...r]), cols = [], rows = []; g[0].forEach((_, i) => { if (lvl < 0 && i === B.cx) return; cols.push(i); if (lvl > 0 && i === B.cx) for (let q = 0; q < lvl; q++) cols.push(i); }); g.forEach((_, i) => { if (lvl < 0 && i === B.cy) return; rows.push(i); if (lvl > 0 && i === B.cy) for (let q = 0; q < Math.min(2, lvl); q++) rows.push(i); });
  const map = { K: M.DARK, m: st.open ? M.RED : M.DARK, k: st.rear ? M.SKIN : M.DARK }; if (st.dino && !st.open) map.m = M.DARK; let ex = 0, ey = 0;
  rows.forEach((r, yy) => cols.forEach((q, xx) => { const ch = g[r][q]; if (ch === '.') return; const m = map[ch] || CH[ch]; if (ch === 'k') { ex = x + xx; ey = y + yy; } b.set(x + xx, y + yy, m, ch === 'a' || ch === 'r' ? P.SKIRT : P.HEAD); }));
  if (!st.rear) { if (st.hurt) { b.set(ex - 1, ey, M.DARK, P.HEAD); b.set(ex + 1, ey, M.DARK, P.HEAD); } else if (c.face === 'boese') { b.set(ex, ey, M.RED, P.HEAD); b.set(ex - 1, ey - 1, M.DARK, P.HEAD); b.set(ex, ey - 1, M.DARK, P.HEAD); } else if (c.face === 'muede') b.set(ex - 1, ey, M.DARK, P.HEAD); else if (lvl > 1) b.set(ex, ey - 1, M.WHITE, P.HEAD); }
  return { w: cols.length, h: rows.length };
}
function beastSize(k, lvl) { const h = BEAST[k].head; return { w: h[0].length + (lvl < 0 ? -1 : lvl), h: h.length + (lvl < 0 ? -1 : Math.min(2, lvl)) }; }
function ell(b, cx, cy, rx, ry, m, part, far) { for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) { const q = 1 - ((y - cy) / (ry + .35)) ** 2; if (q < 0) continue; const h = (rx + .2) * Math.sqrt(q); for (let x = Math.ceil(cx - h); x <= cx + h; x++) b.set(x, y, m, part, far); } }
const box = b => { let x0 = S, x1 = -1, y0 = S, y1 = -1; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (b.m[y * S + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; };

function animal(b, c, k, a, e) {
  const dead = a.dead, flips = !['dino', 'drache', 'schlange', 'geist', 'drohne', 'vogel', 'ufo', 'qualle', 'kugelbot', 'flausch', 'stielauge'].includes(k);
  if (a.climb && !['geist', 'drohne', 'krabbe', 'ufo', 'qualle', 'dreibein', 'flausch', 'radbot', 'kugelbot', 'laufbot'].includes(k)) { // Leiter: Seitenansicht senkrecht, Kopf oben
    const f = { ...a, climb: 0, rear: 0, dx: 0 }, turnUp = i => beast(new Buf(), c, k, { ...f, ph: i }, { ...e, i }).map((x, y) => [y, S - 1 - x]), r = box(turnUp(0)), dx = Math.round((S - 1 - r.x0 - r.x1) / 2), bob = [0, 0, -1, -1, 0, 0, -1, -1][e.i];
    const dy = Math.min(0, S - 1 - r.y1); return turnUp(e.i).map((x, y) => [x + dx, y + dy + (r.y0 > 1 ? bob : 0)]);
  }
  if (dead > 3 && flips) { // auf dem Ruecken
    const f = { ...a, dead: 0, h: e.U, w: Math.min(S - 3, e.U), low: dead > 5 ? 1 : 0, hurt: 1, mv: 0 }, t = beast(new Buf(), c, k, f, { ...e, base: 'idle', i: 0 }).map((x, y) => [x, S - 1 - y]), r = box(t), up = dead === 4 ? 1 : 0;
    return t.map((x, y) => [x, y + S - 1 - r.y1 - up]);
  }
  return beast(b, c, k, a, e);
}
function beast(b, c, k, a, e) {
  const { i, base, U, big, sm } = e, g = S - 1 - a.y, SK = M.SKIN, A = M.ACCENT, F = BIG ? 1.25 : 1, s = { klein: .62, mittel: .82, gross: 1 }[c.size] * F, n = v => Math.max(1, Math.round(v * s)), lvl = (BIG ? { klein: 0, mittel: 1, gross: 2 } : { klein: -1, mittel: 0, gross: 1 })[c.size];
  const open = a.fx || a.bite, hs = { open, hurt: a.hurt, rear: a.rear && !a.climb }, br = a.br ? 1 : 0, dx = a.dx, run = i => foot(i), cyc = a.mv ? a.ph : 0, dead = a.dead, rest = base === 'idle' || base === 'kneel';
  if (BEAST[k] && BEAST[k].L) {
    const B = BEAST[k], hd = beastSize(k, lvl), hop = B.hop && a.mv && !a.low ? [0, 1, 2, 2, 1, 0, 0, 0][cyc] : 0, H = Math.max(2, n(B.H) - (a.low === 2 && B.H > 3 ? 1 : 0)), LW = B.w > 1 && !sm ? 2 : c.size === 'gross' && BIG ? 2 : 1; let leg = n(B.leg + (B.leg < 3 ? .2 : 0)); if (a.low === 2 || dead > 1) leg = dead > 2 ? 0 : 1; else if (a.low) leg = Math.max(1, leg - 1); if (a.h < U - 2 && base === 'jump') leg = Math.max(1, leg - 1);
    const ov = B.w > 1 && !sm ? 3 : 2, tailR = { hoch: 2, wedel: 2, busch: 3, stummel: 1, faden: 4, puschel: 1, ringel: 1, lang: 5 }[B.tail] - (sm ? 1 : 0); let L = Math.min(n(B.L), S - tailR - hd.w + ov); const tot = tailR + L + hd.w - ov, bx = Math.max(0, Math.floor((S - 1 - tot) / 2)) + tailR + dx, yb = g - leg - hop, top = yb - H + 1, sit = base === 'kneel' || base === 'kneelshoot';
    const ex = a.air ? [0, 1, 2, 2, 1, 0, -1, 0][i] : 0;
    for (const [q, front, far] of [[4, 0, 1], [0, 1, 1], [0, 0, 0], [4, 1, 0]]) {
      const f = a.mv ? foot(cyc + q) : [0, 0], X = bx + (front ? L - 1 - LW - (far ? 0 : 1) : (far ? 1 : 0)), fx = X + Math.round(f[0] * (leg > 1 ? .6 : .45) * F) + (a.air ? (front ? ex : -ex) : 0), up = a.mv && leg > 0 ? Math.min(leg > 1 ? 1 : 0, -f[1]) : 0;
      if (sit && !front) { b.row(g, bx - 1 + far, bx + LW + 1 + far, SK, far ? P.FLEG : P.NLEG, far); continue; }
      for (let y = 0; y < leg - up; y++) b.row(yb + 1 + y, X + (fx - X) * (y + 1) / leg, X + (fx - X) * (y + 1) / leg + LW - 1, y === leg - 1 && leg > 2 && k !== 'hase' ? M.SHOES : SK, far ? P.FLEG : P.NLEG, far);
    }
    const wag = rest || sit ? [0, 1, 1, 0, 1, 1, 0, 0][i] : a.mv ? (cyc >> 1) % 2 : 0, T = (x, y, m) => b.set(bx + x, top + y, m || SK, P.BACK);
    if (B.tail === 'hoch') { T(-1, 1); T(-2, 0); for (let q = 1; q < (sm ? 2 : 4); q++) T(-2 - (q > 2 && wag ? 1 : 0) + (q > 2 && !wag ? 1 : 0), -q); }
    if (B.tail === 'wedel') { T(-1, 0); T(-2, wag ? -1 : 0); if (!sm) T(-2 - (wag ? 0 : 1), wag ? -2 : -1); }
    if (B.tail === 'busch') { for (let q = 0; q < 4; q++) { const y = q - (wag ? 1 : 0); T(-1 - q, y > 0 ? 1 : 0, q > 2 ? M.WHITE : SK); T(-1 - q, (y > 0 ? 1 : 0) + 1, q > 2 ? M.WHITE : SK); } }
    if (B.tail === 'stummel') T(-1, 1); if (B.tail === 'puschel') { T(-1, H - 2, M.WHITE); T(-1, H - 3, M.WHITE); if (!sm) T(-2, H - 2, M.WHITE); }
    if (B.tail === 'faden') { T(-1, H - 1, A); T(-2, H - 1 + (wag ? 0 : 1), A); T(-3, H - 1 + (wag ? 1 : 0), A); T(-4, H - 2 + (wag ? 1 : 0), A); }
    if (B.tail === 'ringel') { T(-1, 1 - wag); T(-2, 0 - wag); if (big) T(-1, -1 - wag); }
    if (B.tail === 'lang') for (let q = 1; q <= tailR; q++) for (let y = Math.round((H - 1) * q / tailR * .7); y < H; y++) T(-q, y + (q > 2 && wag ? 0 : 0) - (q > 3 && wag ? 1 : 0));
    for (let y = 0; y < H; y++) { const cut = (y === 0 || y === H - 1) && H > 2 ? 1 : 0; b.row(top + y, bx + cut, bx + L - 1 - (y === H - 1 ? cut : 0), SK, P.TORSO); }
    if (br && H > 2) b.row(top - (B.w > 1 ? 1 : 0), bx + 1, bx + L - 2, SK, P.TORSO);
    if (sit) { b.row(top - 1, bx + (L >> 1), bx + L - 1, SK, P.TORSO); }
    if (k === 'katze' && !sm) for (let q = 2; q < L - 2; q += 2) { b.set(bx + q, top, A, P.SKIRT); if (H > 3) b.set(bx + q, top + 1, A, P.SKIRT); }
    if (k === 'hund' && !sm) { b.row(top, bx + 1, bx + 3, A, P.SKIRT); b.row(top + 1, bx + 2, bx + 3, A, P.SKIRT); }
    if (B.spikes) { for (let q = -tailR + 1; q < L - 1; q += 2) b.set(bx + q, top - 1 + (q < 0 ? Math.round((H - 1) * -q / tailR * .7) : 0), A, P.SKIRT); if (H > 2) b.row(yb, bx + 1, bx + L - 2, A, P.SKIRT); }
    if (k === 'fuchs' || k === 'ratte') b.row(yb, bx + 2, bx + L - 2, k === 'fuchs' ? M.WHITE : A, P.SKIRT);
    const hx = bx + L - ov, hy = Math.max(0, Math.min(S - hd.h, top - (a.low === 2 || dead > 1 ? 0 : B.up - (sm && B.up > 1 ? 1 : 0) - (big && B.up > 1 ? -1 : 0)) + (rest && !br ? 1 : 0) - (sit ? 1 : 0) - (B.tail === 'lang' || k === 'schwein' ? 1 : 0) + (dead > 2 ? 1 : 0))) - (a.low === 2 && cyc % 4 > 1 ? 1 : 0);
    beastHead(b, c, k, hx, hy, hs, lvl); e.spit(hx + hd.w, hy + hd.h - 2); return b;
  }
  if (k === 'dino' || k === 'drache') {
    const hd = beastSize(k, lvl), dr = k === 'drache', leg = dead > 3 ? 0 : dead > 1 ? 1 : a.low === 2 ? 1 : a.low ? Math.max(1, n(4) - 2) : Math.max(1, n(4) - (a.h < U - 2 ? 1 : 0)), LW = sm ? 1 : 2, H = n(6) - (a.low === 2 ? 1 : 0), W = n(6), bx = (sm ? 4 : 4) + dx + (BIG && !sm ? 1 : 0), yb = g - leg, top = yb - H + 1, wag = [0, 0, 1, 1, 0, 0, -1, -1][i];
    for (const [q, far] of [[4, 1], [0, 0]]) { const f = a.mv ? foot(cyc + q) : [far ? 1 : -1, a.air ? -1 : 0], X = bx + 1 + far, fx = X + Math.round(f[0] * .8 * F * (leg > 1 ? 1 : .6)), up = Math.min(Math.max(0, leg - 1), -f[1]); if (!far && leg > 1) b.row(yb, X - 1, X + LW, SK, P.NLEG); for (let y = 0; y < leg - up; y++) b.row(yb + 1 + y, X + (fx - X) * (y + 1) / leg, X + (fx - X) * (y + 1) / leg + LW - 1, SK, far ? P.FLEG : P.NLEG, far); if (leg) b.row(g - up, fx, fx + LW, M.SHOES, far ? P.FLEG : P.NLEG, far); }
    const tl = bx + 1; for (let q = 1; q <= tl; q++) { const w = Math.max(1, Math.round((H * .6) * (1 - q / (tl + 1)))), y = yb - 1 - Math.round(q > 2 ? wag * .7 : 0) + (dead > 3 ? 1 : 0); for (let r = 0; r < w; r++) b.set(bx - q, y - r + (q < 3 ? 0 : 0), SK, P.BACK); }
    if (dr) { const wv = a.air || a.mv || base === 'idle' ? Math.round(Math.sin((i + 1) / 8 * Math.PI * 2) * 1.5) : 0, wl = n(5); if (dead < 4) for (let q = 0; q < wl; q++) { const y0 = top - Math.round((q * .5 + .5) * (1 + wv * .4)), th = wl - q; for (let r = 0; r < th; r++) b.set(bx + 1 - q, y0 + r, r === 0 ? M.SHOES : A, P.BACK); } }
    for (let y = 0; y < H; y++) { const t = y / Math.max(1, H - 1); b.row(top + y, bx + (y === 0 ? 2 : t < .5 ? 1 : 0), bx + W - (t < .5 ? 0 : 1) - (y === H - 1 ? 1 : 0) + (br && y === 1 ? 1 : 0), SK, P.TORSO); if (y > 0 && !sm) b.row(top + y, bx + W - (t < .5 ? 1 : 2) - (y === H - 1 ? 1 : 0), bx + W - (t < .5 ? 0 : 1) - (y === H - 1 ? 1 : 0), A, P.SKIRT); }
    if (!dr && !sm) for (let q = -2; q < 3; q += 2) b.set(bx + q, top + (q < 0 ? Math.round(H * .4) : q < 2 ? 1 : 0) - 1, A, P.SKIRT);
    const hx = Math.min(S - hd.w, bx + W - (sm ? 2 : 3)), hy = Math.max(0, Math.min(S - hd.h, top - hd.h + 2 + (rest && !br ? 1 : 0) + (a.low === 2 ? 2 : 0) + (dead > 1 ? dead : 0)));
    if (!a.climb) { b.row(top + (sm ? 1 : 2), bx + W, bx + W + (a.bite ? 2 : 1), SK, P.NARM); if (!sm) b.set(bx + W + (a.bite ? 2 : 1), top + 3, SK, P.NARM); }
    beastHead(b, c, k, hx, hy, { ...hs, dino: 1 }, lvl); e.spit(Math.min(S - 3, hx + hd.w), hy + hd.h - 2); return b;
  }
  if (k === 'huhn' || k === 'vogel') {
    const hd = beastSize(k, lvl), vo = k === 'vogel', fly = vo ? !(base === 'idle' || a.low || dead) : a.air, W = n(vo ? 8 : 9), H = n(vo ? 4 : 6), leg = fly || dead > 2 ? 0 : a.low ? 1 : n(vo ? 2 : 3), hov = fly && vo ? n(4) - (Math.sin(i / 8 * Math.PI * 2) > 0 ? 1 : 0) : 0, bx = 2 + dx + (sm ? 2 : 0), yb = g - leg - hov, top = yb - H + 1, flap = fly || a.hurt || base === 'melee' ? [-1, -1, 0, 1, 1, 1, 0, -1][i] : 2;
    for (const [q, far] of [[4, 1], [0, 0]]) if (leg) { const f = a.mv ? foot(cyc + q) : [0, 0], X = bx + (W >> 1) - 1 + far * 2, fx = X + Math.round(f[0] * .7 * F), up = Math.min(leg - 1, -f[1]); for (let y = 0; y < leg - up; y++) b.set(X + Math.round((fx - X) * (y + 1) / leg), yb + 1 + y, M.FX, far ? P.FLEG : P.NLEG, far); b.row(g - up, fx, fx + 1, M.FX, far ? P.FLEG : P.NLEG, far); }
    const cy = (top + yb) / 2; ell(b, bx + (W - 1) / 2, cy, (W - 1) / 2, (H - 1) / 2, SK, P.TORSO);
    if (vo) { b.row(Math.round(cy), bx - 2, bx, A, P.SKIRT); b.row(Math.round(cy) - 1, bx - 2, bx, SK, P.TORSO); } else { for (let q = 0; q < 3; q++) b.row(top - 1 + q, bx - 1 + (q >> 1), bx + q, q ? SK : A, P.SKIRT); }
    if (br) b.set(bx + W - 1, Math.round(cy) - 1, SK, P.TORSO);
    const wl = n(vo ? 5 : 4), wx = bx + (W >> 1) - 1; if (flap === 2) { b.row(Math.round(cy), wx - 2, wx + 1, A, P.SKIRT); if (H > 3) b.row(Math.round(cy) + 1, wx - 2, wx, A, P.SKIRT); } else for (let q = 0; q < wl; q++) { const y = Math.round(cy) + flap * (q + 1) - (flap === 0 ? 0 : 0); b.row(y, wx - 2 - (q >> 1), wx + 1 - q, A, P.SKIRT); if (!flap) break; }
    const pk = a.bite ? 2 : 0, hx = bx + W - (vo ? 2 : 3) + (a.mv && !vo ? [0, 1, 1, 0, 0, 1, 1, 0][cyc] : 0) + (pk ? 1 : 0), hy = Math.max(0, vo ? top - 1 + (dead > 2 ? 1 : 0) - (rest && br ? 1 : 0) - (a.low === 2 && cyc % 4 > 1 ? 1 : 0) : top - hd.h + 3 + (a.low === 2 ? 2 : 0) + (rest && !br ? 1 : 0) + pk); beastHead(b, c, k, hx, hy, hs, lvl); e.spit(hx + hd.w, hy + hd.h - 2 - (vo ? 0 : 1)); return b;
  }
  if (k === 'frosch') {
    const hop = a.mv ? [0, 1, 2, 2, 1, 0, 0, 0][cyc] * (a.low ? 0 : 1) : 0, st = hop || a.air, W = n(10), H = Math.max(2, n(6) - (a.low === 2 ? 2 : a.low ? 1 : 0) - (dead >> 1) + ((sm || BIG) && rest && br ? 1 : 0)), bx = 2 + dx + (sm ? 2 : 0) + (a.mv && a.low ? [0, 0, 1, 1, 1, 0, 0, 0][cyc] : 0), yb = g - hop - (st ? 1 : 0), top = yb - H + 1;
    if (st) { line(b, bx + 1, yb, bx - 2, Math.min(S - 1, yb + 2), 2, SK, P.FLEG); b.row(Math.min(S - 1, yb + 3), bx - 2, bx - 1, M.SHOES, P.FLEG); b.set(bx + W - 2, yb + 1, SK, P.FLEG); b.row(yb + 2, bx + W - 2, bx + W - 1, M.SHOES, P.FLEG); }
    for (let y = 0; y < H; y++) { const t = y / (H - 1); b.row(top + y, bx + Math.round((1 - t) * W * .45), bx + W - 1 - (y === H - 1 ? 1 : 0), SK, P.TORSO); }
    if (H > 2) b.row(yb, bx + (W >> 1), bx + W - 2, A, P.SKIRT); if (H > 3) b.row(yb - 1, bx + (W >> 1) + 1, bx + W - 1, A, P.SKIRT); if (br && H > 3) b.row(yb - 1, bx + W, bx + W, A, P.SKIRT);
    if (!st) { b.row(yb, bx - 1, bx + n(4), SK, P.NLEG); b.row(yb - 1, bx, bx + n(3) - 1, SK, P.NLEG); b.row(g, bx + W - 3, bx + W - 1, SK, P.NLEG); b.set(bx + n(3), yb - 1, M.DARK, P.NLEG); }
    const ex = bx + W - (sm ? 2 : 3); b.row(top - 1, ex - 1, ex + 1, SK, P.HEAD); if (!sm) b.row(top - 2, ex - 1, ex, SK, P.HEAD); if (!a.rear) { const m = a.hurt || c.face === 'muede' ? M.DARK : M.WHITE; b.set(ex, top - 1, m, P.HEAD); b.set(ex + 1, top - 1, c.face === 'boese' ? M.RED : M.DARK, P.HEAD); }
    const my = top + (H > 3 ? 2 : 1); b.row(my, ex - (sm ? 0 : 1), bx + W - 1, open ? M.RED : M.DARK, P.HEAD); if (a.bite && !a.thr) { b.row(my, bx + W, bx + W + (sm ? 2 : 3), M.RED, P.SKIRT); b.set(bx + W + (sm ? 3 : 4), my - 1, M.RED, P.SKIRT); } e.spit(bx + W, my); return b;
  }
  if (k === 'schlange') {
    const hd = beastSize(k, lvl), T = sm ? 1 : big && BIG ? 3 : 2, x0 = 1 + dx, x1 = S - hd.w - (sm ? 4 : 1) + 1, amp = a.low === 2 || dead > 2 ? .6 : sm ? 1 : 1.6, rise = dead > 2 ? 0 : a.low === 2 ? 0 : (a.low ? n(2) : n(6)) + (base === 'idle' || a.low ? br : 0) + (base === 'melee' && i < 3 ? 1 : 0) - (a.bite ? 2 : 0), len = x1 - x0;
    const at = q => { const w = Math.sin(q * len * .75 - (a.mv ? i / 8 * Math.PI * 2 : 0)) * amp * (1 - q * .6) + amp * (1 - q * .6), lift = q > .62 ? rise * Math.pow((q - .62) / .38, 1.3) : 0; return g - w * (a.air ? 1.4 : 1) - lift; };
    let py = null; for (let x = x0; x <= x1; x++) { const q = (x - x0) / len, y = Math.round(at(q)), t = q < .12 ? 1 : T; const lo = py === null ? y : Math.max(y, Math.min(py, y + 9)), hi = py === null ? y : Math.min(y, Math.max(py, y - 9)); for (let Y = hi; Y <= lo; Y++) for (let r = 0; r < t; r++) b.set(x, Y - r, (x >> 1) % 2 ? A : SK, (x >> 1) % 2 ? P.SKIRT : P.TORSO); py = y; }
    const hx = x1 - 1 + (a.bite ? 1 : 0), hy = Math.max(0, Math.min(S - hd.h, Math.round(at(1)) - T + 1 - (hd.h >> 1) + (rise > 2 ? 0 : 0))); beastHead(b, c, k, hx, hy, hs, lvl); if (!open && !a.hurt && (i === 2 || i === 3 || base === 'crawl')) { b.set(hx + hd.w, hy + hd.h - 2, M.RED, P.SKIRT); } e.spit(hx + hd.w, hy + hd.h - 2); return b;
  }
  if (k === 'schildkroete') {
    const hd = beastSize(k, lvl), W = n(10), H = Math.max(3, n(6) - (a.low === 2 ? 1 : 0)), leg = dead > 1 || a.low === 2 ? 1 : a.low ? 1 : sm ? 1 : 2, bx = (sm ? 3 : 1) + dx, yb = g - leg, hide = base === 'kneel' ? (br ? 1 : 2) : dead > 1 ? 2 : 0;
    for (const [q, fr, far] of [[4, 0, 1], [0, 1, 1], [0, 0, 0], [4, 1, 0]]) { const f = a.mv ? foot(cyc + q) : [0, 0], X = bx + (fr ? W - 3 : 1) + (far ? 1 : 0) + Math.round(f[0] * .5); for (let y = 0; y < leg; y++) if (!(y === leg - 1 && f[1] && leg > 1)) b.row(yb + 1 + y, X, X + (sm ? 0 : 1), SK, far ? P.FLEG : P.NLEG, far); }
    b.set(bx - 1, yb, SK, P.BACK); const hx = bx + W - 1 - hide * (sm ? 1 : 1), hy = Math.max(0, yb - hd.h + 1 - (a.low === 2 ? 0 : hide ? 0 : sm ? 0 : 1) + (rest && !br ? 1 : 0) - (a.low === 2 ? -1 : 0)); beastHead(b, c, k, hx, hy, hs, lvl);
    for (let r = 0; r < H; r++) { const half = W / 2 * Math.pow(1 - Math.pow((r + .2) / H, 2.4), .5), mid = bx + (W - 1) / 2; b.row(yb - r, Math.ceil(mid - half), Math.floor(mid + half), r === 0 ? M.SHOES : A, P.SKIRT); }
    if (H > 3) for (let x = 2; x < W - 1; x += 3) { b.set(bx + x, yb - 2, M.DARK, P.SKIRT); if (H > 5) b.set(bx + x + 1, yb - 4, M.DARK, P.SKIRT); }
    e.spit(hx + hd.w, hy + hd.h - 2); return b;
  }
  if (k === 'krabbe' || k === 'skorpion') {
    const kr = k === 'krabbe', W = n(kr ? 8 : 8), H = Math.max(2, n(kr ? 5 : 3) - (dead > 1 ? 1 : 0) - (a.low === 2 && kr ? 1 : 0)), leg = dead > 2 ? 0 : a.low ? 1 : kr ? n(2) : Math.max(1, n(1.6)), wob = a.climb ? [0, 1, 1, 0, 0, -1, -1, 0][i] : 0, bx = Math.round((S - W) / 2) - (kr ? 1 : 1) + dx, yb = g - leg - (base === 'idle' && br && kr ? 1 : 0), top = yb - H + 1, snap = a.bite || a.fx ? 1 : rest || a.mv ? [0, 1, 1, 0, 1, 1, 0, 0][i] : 0;
    for (let q = 0; q < 3; q++) for (const far of [1, 0]) { const m = a.mv ? [1, 0, -1, -1, 0, 1, 1, 1][(cyc + q * 3 + far * 4) % 8] : 0, X = bx + 1 + Math.round(q * (W - 3) / 2) + far, d = kr ? (q === 0 ? -2 : q === 2 ? 2 : (far ? 1 : -1)) : (q - 1); line(b, X, yb, X + d, Math.min(g, yb + 1), 1, M.SHOES, far ? P.FLEG : P.NLEG, far); if (leg) b.set(X + d + m, g, M.SHOES, far ? P.FLEG : P.NLEG, far); }
    if (kr) {
      ell(b, bx + (W - 1) / 2, (top + yb) / 2, (W - 1) / 2, (H - 1) / 2, SK, P.TORSO); if (!sm) b.row(yb, bx + 2, bx + W - 3, A, P.SKIRT);
      for (const d of [-1, 1]) { const X = d < 0 ? bx - 1 : bx + W, up = d > 0 && (a.fx || a.bite) ? 0 : a.low ? 1 : 2, cY = top + 1 - up, ext = d > 0 && a.bite ? 1 : 0; b.set(X, top + 2, SK, P.NARM); b.set(X + d, top + 1, SK, P.NARM); const x = X + d * (1 + ext); b.row(cY, Math.min(x, x + d), Math.max(x, x + d), SK, P.NARM); b.set(x, cY - 1, SK, P.NARM); b.set(x + d * (snap ? 2 : 1), cY - 1, SK, P.NARM); if (!sm) { b.set(x, cY - 2, SK, P.NARM); if (!snap) b.set(x + d, cY - 2, SK, P.NARM); else b.set(x + d * 2, cY - 2, SK, P.NARM); } }
      const mx = bx + (W >> 1); for (const x of [mx - 2, mx + 1]) { b.set(x, top - 1, SK, P.HEAD); if (!a.rear) { b.set(x, top - 2 + (a.low ? 1 : 0), M.WHITE, P.HEAD); b.set(x + 1, top - 2 + (a.low ? 1 : 0), a.hurt ? M.WHITE : c.face === 'boese' ? M.RED : M.DARK, P.HEAD); } } if (!a.rear && H > 2) b.row(top + (sm ? 1 : 2), mx - 1, mx + 1, open ? M.RED : M.DARK, P.HEAD);
      e.spit(bx + W + 3, top); return b;
    }
    for (let y = 0; y < H; y++) b.row(top + y, bx + (y ? 0 : 1), bx + W - 1, SK, P.TORSO); for (let x = 1; x < W - 2; x += 2) b.set(bx + x, top + (H > 2 ? 1 : 0), A, P.SKIRT);
    const th = Math.max(2, dead > 2 ? 1 : n(a.low === 2 ? 3 : 6) + (br ? 1 : 0)), str = a.bite ? 3 : a.fx === 2 ? 2 : 0; for (let q = 0; q <= th; q++) { b.set(bx - 1 - (q > 0 && q < th ? 1 : 0), top - q, q % 2 ? SK : A, q % 2 ? P.BACK : P.SKIRT); if (!sm) b.set(bx - 2 + (q === th ? 2 : 0) + (q > 0 && q < th ? 2 : 0) - 1, top - q, SK, P.BACK); } const tx = bx + 1 + str; b.row(top - th, bx - 1, tx, SK, P.BACK); b.set(tx + 1, top - th + 1, M.RED, P.SKIRT); b.set(tx, top - th + 1, SK, P.BACK);
    const cx = bx + W + (a.bite ? 1 : 0); b.set(bx + W, yb - 1, SK, P.NARM); b.row(yb - 1, cx, cx + 1, SK, P.NARM); b.row(yb - 2 - (snap ? 1 : 0), cx + 1, cx + (sm ? 1 : 3), SK, P.NARM); b.row(yb, cx + 1, cx + (sm ? 1 : 3), SK, P.NARM); if (!a.climb || 1) { b.set(bx + W - 2, top, a.hurt ? M.DARK : M.WHITE, P.HEAD); b.set(bx + W - 1, top, c.face === 'boese' ? M.RED : M.DARK, P.HEAD); }
    e.spit(cx + (sm ? 2 : 4), yb - 1); return b;
  }
  if (k === 'geist') {
    const W = n(9), H = Math.max(4, n(12) - (a.low === 2 ? n(5) : a.low ? n(3) : 0) - (dead > 1 ? dead : 0)), hov = a.low === 2 ? 0 : a.air ? 0 : [0, 0, 1, 1, 1, 1, 0, 0][(i + (a.mv ? i : 0)) % 8] + (sm ? 0 : 0), bx = Math.round((S - W) / 2) - 1 + dx, yb = g - 1 - hov - (base === 'die' ? dead >> 1 : 0), top = yb - H + 1, lean = a.mv && !a.climb ? 1 : 0;
    for (let y = 0; y < H; y++) { const t = y / H, half = y < W / 2 ? Math.sqrt(1 - Math.pow(1 - (y + .5) / (W / 2), 2)) : 1, sh = lean ? Math.round((1 - t) * 1.6 - .8) : 0, mid = bx + (W - 1) / 2; b.row(top + y, Math.ceil(mid - W / 2 * half + sh - .01), Math.floor(mid + W / 2 * half + sh - .01), SK, P.TORSO); }
    const sh = lean ? -1 : 0; for (let x = 0; x < W; x++) if ((x + (i >> 1)) % 4 < 2) b.set(bx + x + sh, yb + 1, SK, P.TORSO); if (!sm) b.set(bx + 1, top + (H >> 1), A, P.SKIRT);
    if (dead > 4) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if ((x + y) % (dead > 6 ? 3 : 2)) b.set(x, y, 0);
    if (dead < 5) { const ex = bx + W - 2, ey = top + Math.max(1, Math.round(H * .3)); if (!a.rear) { if (c.face === 'zyklop') e.eyes(ex, ey, 3, 1); else for (const x of [ex, ex - (sm ? 2 : 3)]) { b.set(x, ey, a.hurt ? M.SKIN : c.face === 'boese' ? M.RED : M.DARK, P.HEAD); b.set(x, ey + 1, c.face === 'muede' || a.hurt ? M.DARK : c.face === 'boese' ? M.RED : M.DARK, P.HEAD); } if (H > 6) { b.row(ey + 3, ex - 2, ex - (open ? 0 : 1), M.DARK, P.HEAD); if (open) b.row(ey + 4, ex - 2, ex, M.DARK, P.HEAD); } }
      if (!a.rear) { const ay = top + (H >> 1); b.row(ay, bx + W, bx + W + (a.bite || a.fx ? 2 : 0), SK, P.NARM); b.set(bx + W + (a.bite || a.fx ? 2 : 1), ay - (br ? 1 : 0), SK, P.NARM); } e.spit(bx + W + (a.fx ? 3 : 2), top + (H >> 1)); } return b;
  }
  const cx = CX + (BIG ? .5 : .5) + dx, th = i / 8 * Math.PI * 2, gun = (x, y) => { if (!a.rear) { b.row(y, x, x + (sm ? 0 : 1) + (a.bite ? 2 : 0), M.WEAPON, P.WEAPON); e.spit(x + (sm ? 1 : 2), y); } }, spark = (x, y) => { if (dead > 1 && dead < 7) { b.set(x + dead, y - dead, M.FX, P.FX); b.set(x - dead + 2, y - 2, M.FX, P.FX); b.set(x + 1, y - dead - 1, M.WHITE, P.FX); } };
  if (k === 'radbot') {
    const R = n(3.2), H = Math.max(2, n(6) - (a.low === 2 ? 2 : a.low ? 1 : 0) - (dead >> 1) - (rest && !br ? 1 : 0)), W = n(8), wy = g - R, yb = g - R * 2 + (a.low ? 2 : 0) - (a.mv && cyc % 4 > 1 ? 1 : 0), top = yb - H + 1, bx = Math.round(cx - W / 2) + (a.mv && !a.climb ? 1 : 0);
    ell(b, cx, wy, R, R, M.SHOES, P.NLEG); for (let q = 0; q < 2; q++) { const w = (a.mv ? th / 2 : 0) + q * Math.PI; b.set(cx + Math.cos(w) * R * .6, wy + Math.sin(w) * R * .6, M.WHITE, P.NLEG); } b.set(cx, wy, A, P.SKIRT);
    for (let y = 0; y < H; y++) b.row(top + y, bx + (y ? 0 : 1), bx + W - 1 - (y ? 0 : 1), SK, P.TORSO); b.row(yb, bx, bx + W - 1, A, P.SKIRT); b.set(bx + 1, top - 1, M.WEAPON, P.HAT); b.set(bx + 1, top - 2, i % 4 < 2 ? A : M.WHITE, P.HAT);
    e.eyes(bx + W - 2, top + 1, sm ? 2 : 3, sm || H < 4 ? 1 : 2); gun(bx + W, yb - 1); return b;
  }
  if (k === 'kugelbot') {
    const R = Math.max(1.5, n(5.5) - (a.low === 2 ? 1.5 : a.low ? .8 : 0)), ry = Math.max(1, R - (dead > 3 ? dead - 3 : 0) - (rest && !br ? .6 : 0)), cy = g - ry - (a.mv && cyc % 4 > 1 ? 1 : 0), w = a.mv ? th : 0;
    ell(b, cx, cy, R, ry, SK, P.TORSO); if (R > 2) for (const q of [0, Math.PI]) for (let t = -.35; t <= .35; t += .35) b.set(cx + Math.cos(w + q + t) * (R - .8), cy + Math.sin(w + q + t) * (ry - .6), A, P.SKIRT); b.row(Math.round(cy + ry), Math.round(cx - R * .5), Math.round(cx + R * .5), M.SHOES, P.NLEG);
    if (!dead || dead < 5) e.eyes(cx + R * .55, cy - (R > 3 ? 1 : 0), sm ? 2 : 3, R > 3 ? 2 : 1); gun(Math.round(cx + R) + 1, Math.round(cy + (R > 3 ? 1 : 0))); if (!dead) { b.set(cx - 1, cy - ry - 1, M.WEAPON, P.HAT); b.set(cx - 1, cy - ry - 2, br || cyc % 4 > 1 ? A : M.FX, P.HAT); } spark(cx, cy - ry); return b;
  }
  if (k === 'laufbot' || k === 'dreibein') {
    const tri = k === 'dreibein', W = Math.max(5, n(8)), H = Math.max(3, n(5)) - (dead > 1 ? 1 : 0), leg = dead > 1 ? 1 : a.low === 2 ? 1 : a.low ? Math.max(1, n(tri ? 4 : 2)) : n(tri ? 7 : 4) - (a.h < U - 2 ? 1 : 0), yb = g - leg - (a.mv && cyc % 4 > 1 && a.low < 2 ? 1 : 0) + (rest && !br ? 1 : 0), top = yb - H + 1, bx = Math.round(cx - W / 2);
    const L = tri ? [[-2.6, 0, 0], [0, 3, 1], [2.6, 5, 0]] : [[-3, 0, 1], [-1.6, 4, 0], [1.6, 0, 0], [3, 4, 1]]; for (const [ox, q, far] of L) { const f = a.mv ? foot(cyc + q) : [0, 0], fx = cx + ox * F * (sm ? .7 : 1) + f[0] * .6, fy = a.air ? g + 1 : g + Math.max(-1, f[1]), kx = (cx + ox * .5 + fx) / 2 + Math.sign(ox) * (tri ? .6 : 1), ky = (yb + g) / 2 - 1; line(b, cx + ox * .5, yb, kx, ky, 1, M.SHOES, far ? P.FLEG : P.NLEG, far); line(b, kx, ky, fx, Math.min(S - 1, fy), 1, M.SHOES, far ? P.FLEG : P.NLEG, far); }
    if (tri) { ell(b, cx, (top + yb) / 2, (W - 1) / 2, (H - 1) / 2, SK, P.TORSO); if (!sm) { b.set(cx - 2, top - 1, SK, P.HAT); b.set(cx - 3, top - 2, A, P.SKIRT); } if (H > 3) b.row(yb, cx - 1, cx + 1, A, P.SKIRT); e.eyes(bx + W - 1, top + (H > 3 ? 1 : 0), 2, sm ? 1 : 2); e.spit(bx + W + 1, yb - 1); if (a.bite) b.row(yb, bx + W, bx + W + 2, SK, P.NARM); }
    else { for (let y = 0; y < H; y++) b.row(top + y, bx, bx + W - 1, y === H - 1 ? A : SK, y === H - 1 ? P.SKIRT : P.TORSO); b.row(top - 1, bx + 1, bx + 3, M.WEAPON, P.HAT); e.eyes(bx + W - 2, top + (H > 3 ? 1 : 0), 3, sm || H < 4 ? 1 : 2); gun(bx + W, yb - 1); }
    return b;
  }
  if (k === 'ufo') {
    const W = Math.min(S - 1, n(13)), hov = dead > 3 ? 0 : a.low === 2 ? 1 + (cyc % 4 > 1 ? 1 : 0) : a.low ? 1 + br : n(3) + (Math.sin(th) > 0 ? 1 : 0), H = Math.max(2, n(4)), yb = g - hov, my = yb - (H >> 1), mid = Math.min(cx, S - 1 - W / 2), dr = n(3);
    if (dead < 5) { ell(b, mid, my - 1 - (H >> 1), dr, dr, A, P.SKIRT); if (!a.rear) { b.row(my - (H >> 1) - 1, mid - 1, mid + 1, M.FX, P.HEAD); if (!sm) b.row(my - (H >> 1) - 2, mid - 1, mid + 1, M.FX, P.HEAD); b.set(mid + 1, my - (H >> 1) - (sm ? 1 : 2), a.hurt || c.face === 'muede' ? M.WHITE : c.face === 'boese' ? M.RED : M.DARK, P.HEAD); if (c.face !== 'zyklop') b.set(mid - 1, my - (H >> 1) - (sm ? 1 : 2), a.hurt || c.face === 'muede' ? M.WHITE : c.face === 'boese' ? M.RED : M.DARK, P.HEAD); } }
    ell(b, mid, my, (W - 1) / 2, (H - 1) / 2, SK, P.TORSO); for (let x = Math.ceil(mid - W / 2) + 2; x < mid + W / 2 - 1; x += 2) b.set(x, my, (x + i) % 4 < 2 ? M.FX : M.SHOES, P.HEAD); if (!sm) b.row(yb, mid - 1, mid + 1, M.SHOES, P.NLEG); if (a.climb || base === 'throw' && i > 2) for (let y = yb + 1; y < S; y++) if ((y + i) % 2) b.row(y, mid - 1, mid + 1, M.FX, P.FX);
    if (a.bite && !a.thr) b.row(my, mid + W / 2, mid + W / 2 + 1, M.WEAPON, P.WEAPON); e.spit(mid + W / 2, my + 1); spark(Math.round(mid), my - 2); return b;
  }
  if (k === 'qualle') {
    const pul = [0, 0, 2, 2, 2, 1, 0, 0][a.mv || rest || base === 'climb' ? i : 0], W = n(10) + (pul > 1 ? 1 : 0), H = Math.max(2, n(6) - (pul > 1 ? 1 : 0) - (a.low === 2 ? 2 : a.low ? 1 : 0) - (dead > 3 ? 2 : 0)), len = dead > 4 ? 1 : Math.max(1, n(a.low === 2 ? 2 : a.low ? 3 : 6)), yb = Math.min(g - len, g - len - (pul > 1 && !a.low ? 1 : 0)), bx = Math.round(cx - W / 2);
    for (let t = 0; t < (sm ? 3 : 4); t++) for (let q = 1; q <= len - (t % 2 && len > 2 ? 1 : 0); q++) b.set(bx + 1 + t * (W - 3) / (sm ? 2 : 3) + Math.round(Math.sin(q * 1.1 + t + th) * (q > 1 ? .9 : 0)), yb + q, t % 2 ? SK : A, t % 2 ? P.NLEG : P.SKIRT, t % 2);
    for (let q = 0; q < H; q++) { const half = W / 2 * Math.pow(1 - Math.pow((q + .3) / H, 2.3), .5); b.row(yb - q, Math.ceil(bx + (W - 1) / 2 - half), Math.floor(bx + (W - 1) / 2 + half), SK, P.TORSO); } if (H > 3) { b.set(bx + 2, yb - H + 2, M.WHITE, P.TORSO); b.set(bx + 3, yb - H + 1 + (H > 4 ? 1 : 0), M.WHITE, P.TORSO); }
    if (dead < 6 && H > 2) e.eyes(bx + W - 3, yb - (H > 4 ? 2 : 1), sm ? 2 : 3, 1); if (a.bite && !a.thr) b.row(yb + 1, bx + W - 1, bx + W + 1, A, P.SKIRT); e.spit(bx + W, yb); return b;
  }
  if (k === 'flausch') {
    const bob = a.mv ? [0, 1, 2, 2, 1, 0, 0, 0][cyc] * (a.low ? 0 : 1) : 0, R = Math.max(1.5, n(5) - (a.low === 2 ? 1 : 0)), ry = Math.max(1, R - (a.low === 2 ? 1 : a.low ? .8 : 0) - (dead > 2 ? (dead - 2) * .8 : 0) - (rest && !br ? .7 : 0) - (a.mv && cyc > 4 ? .8 : 0)), cy = g - 1 - ry - bob;
    for (const [q, far] of [[4, 1], [0, 0]]) { const f = a.mv ? foot(cyc + q) : [0, 0], X = Math.round(cx + (far ? 1 : -3) + f[0] * .4); if (dead < 4) { b.row(g - bob, X, X + (sm ? 1 : 2), M.SHOES, far ? P.FLEG : P.NLEG, far); if (bob) b.set(X, g - bob + 1, 0); } }
    ell(b, cx, cy, R, ry, SK, P.TORSO); for (let q = 0; q < 14; q++) { const w = q / 14 * Math.PI * 2 + (i % 2) * .22; b.set(cx + Math.cos(w) * (R + 1), cy + Math.sin(w) * (ry + 1), q % 2 ? SK : A, q % 2 ? P.BACK : P.SKIRT); }
    if (dead < 6) e.eyes(cx + (R > 3 ? 2 : 1), cy - (ry > 3 ? 2 : 1), sm ? 2 : 3, ry > 2 ? 2 : 1); if (ry > 2) e.mouth(Math.round(cx + 2), Math.round(cy + 1), sm ? 2 : 3); e.spit(cx + R + 1, cy + 1); return b;
  }
  if (k === 'stielauge') {
    const W = n(9), wv = a.mv ? [0, 1, 1, 0, -1, -1, 0, 0][cyc] : 0, stalk = dead > 2 ? 0 : a.low === 2 ? 1 : a.low ? n(2) + br : n(5) + (br ? 1 : 0) - (rest ? 1 : 0), R = Math.max(1, n(3.2) - (dead > 3 ? 1 : 0)), bx = (sm ? 3 : 1) + dx, T = sm ? 1 : 2;
    for (let q = 0; q < T; q++) b.row(g - q, bx + (q ? 1 : 0) - (wv > 0 && !q ? 1 : 0), bx + W + (wv < 0 ? 1 : 0), SK, P.TORSO); b.row(g, bx + 1, bx + W - 1, M.SHOES, P.NLEG); ell(b, bx + R + 1, g - T - R + 1, R, R, A, P.SKIRT); if (!sm) { b.set(bx + R + 1, g - T - R + 1, M.SHOES, P.HEAD); b.set(bx + R, g - T - R + 2, M.SHOES, P.HEAD); b.set(bx + R + 2, g - T - R, M.SHOES, P.HEAD); }
    const hx = bx + W - 1, hy = g - T; b.row(hy, hx - 1, hx + 1, SK, P.HEAD); b.row(hy + 1, hx - 1, hx + 2, SK, P.HEAD); if (open) b.row(hy + 1, hx + 1, hx + 2, M.RED, P.HEAD);
    const lean = a.mv ? wv : a.fx === 2 ? -1 : 0; for (const o of c.face === 'zyklop' ? [0] : [-1, 1]) { for (let q = 1; q <= stalk; q++) b.set(hx + o + (q > stalk / 2 ? lean : 0), hy - q, SK, P.HEAD); const ex = hx + o + (stalk > 1 ? lean : 0), ey = hy - stalk - 1; b.set(ex, ey, a.hurt ? M.DARK : M.WHITE, P.HEAD); if (!sm || c.face === 'zyklop') b.set(ex, ey - 1, c.face === 'muede' ? SK : M.WHITE, P.HEAD); b.set(ex + 1, ey, c.face === 'boese' ? M.RED : M.DARK, P.HEAD); }
    e.spit(hx + 3, hy + 1); return b;
  }
  // Drohne
  const W = n(9), H = Math.max(2, n(5)), hov = dead > 3 ? 0 : a.low === 2 ? 1 + (i >> 2) : a.low ? 2 + br : Math.max(1, n(5) - 2) + (Math.sin(i / 8 * Math.PI * 2) > 0 ? 1 : 0), bx = Math.round((S - W) / 2) - 1 + dx, yb = g - hov, top = yb - H + 1, my = Math.round((top + yb) / 2), rot = [W, W - 4, 2, W - 4][i % 4];
  ell(b, bx + (W - 1) / 2, (top + yb) / 2, (W - 1) / 2, (H - 1) / 2, SK, P.TORSO); b.row(my, bx, bx + W - 1, A, P.SKIRT); if (!sm) b.row(yb, bx + 2, bx + W - 3, M.SHOES, P.SKIRT);
  b.set(bx + (W >> 1), top - 1, M.WEAPON, P.HAT); if (dead < 4) { const mid = bx + (W >> 1); b.row(top - 2, mid - (rot >> 1) - 1, mid + (rot >> 1) + 1, M.WEAPON, P.HAT); }
  if (!a.rear) { if (a.hurt) b.row(my, bx + W - 3, bx + W - 1, M.DARK, P.HEAD); else { b.row(my - (sm ? 0 : 1), bx + W - 4, bx + W - 2, M.DARK, P.HEAD); if (!sm) b.row(my, bx + W - 4, bx + W - 2, M.DARK, P.HEAD); b.set(bx + W - 2 - (c.face === 'muede' ? 1 : 0), my, c.face === 'boese' ? M.RED : M.FX, P.HEAD); if (c.face === 'normal' && !sm) b.set(bx + W - 4, my, M.FX, P.HEAD); } b.row(yb + (sm ? 0 : 1), bx + W - 3, bx + W - 1 + (a.bite ? 2 : 0), M.WEAPON, P.WEAPON); }
  if (dead > 1 && dead < 7) { b.set(bx + dead, top - dead, M.FX, P.FX); b.set(bx + W - dead, top - 3, M.FX, P.FX); b.set(bx + W, top - dead + 1, M.WHITE, P.FX); } e.spit(bx + W, yb + (sm ? 0 : 1)); return b;
}

/* ---------- Pose -> Puffer, mit Spiegelung ---------- */
// Gespiegelt wird erst das fertige Bild, damit links und rechts punktgenau gleich sind (auch bei Doppelpixeln)
const mirrorPx = px => { const n = Math.sqrt(px.length), o = new Int8Array(px.length); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o[y * n + x] = px[y * n + n - 1 - x]; return o; };
function drawRight(c, base, i) { return isCreature(c.kind) ? creature(c, base, i) : humanoid(c, base, i); }
function frameBuf(c, row, f) {
  const seq = phasesOf(row.base, c.phases); if (BASE[row.base].neu && api.BEW) return api.BEW.klein(c, row.base, seq[f], S, (as, j) => drawRight(c, as, j), new Buf());
  return BASE[row.base].obj ? objectBuf(c, row.base, seq[f]) : drawRight(c, row.base, seq[f]);
}

/* ---------- Farbausgabe ---------- */
const MODES = { bit: '1-Bit', dither: '1-Bit Dithering', color: '16 Farben', hires: 'C64 Hires', hdither: 'C64 Hires Dithering', multi: 'C64 Multicolor' };
const c64 = PALETTES.c64.colors;
const FXPAL = ['#000000', '#ffffff', '#fff3a8', '#ffd23c', '#ff8c1e', '#e2401c', '#8c1c18', '#2c2a30', '#605c66', '#a8a4ac', '#1e3c9c', '#3c96f0', '#a8ecff', '#2e8c34', '#a4f04c', '#8c3cc8'];
// 16 Farben passend zur Figur: Grundfarben plus Licht- und Schattentoene der benutzten Teile
const LIT = h => { const q = hex2rgb(h); return Math.max(...q) - Math.min(...q) < 26 ? [.92, 1, 1.12] : [1.05, .95, .75]; }; // graue und schwarze Teile glaenzen kuehl, farbige warm
const mul = (h, k) => '#' + hex2rgb(h).map((v, i) => Math.round(Math.max(0, Math.min(255, k < 1 ? v * k * [1, .94, 1.06][i] * (k < .5 ? 1.05 : 1) : v + (255 - v) * (k - 1) * LIT(h)[i]))).toString(16).padStart(2, '0')).join('');
const autoMemo = new Map();
const FXMORE = n => { const o = FXPAL.slice(), mid = (a, b, t) => '#' + hex2rgb(a).map((v, i) => Math.round(v + (hex2rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join(''), R = [[6, 5], [5, 4], [4, 3], [3, 2], [2, 1], [7, 6], [7, 8], [8, 9], [9, 1], [10, 11], [11, 12], [12, 1], [13, 14], [14, 1], [15, 1], [0, 15]]; for (const t of [.5, .25, .75]) for (const [a, b] of R) if (o.length < n) o.push(mid(FXPAL[a], FXPAL[b], t)); return o; }, FXBIG = { 32: FXMORE(32), 64: FXMORE(64) };
const TONES = { 32: [1, .68, 1.32, .46, .84, 1.6, 1.16, .32], 64: [1, .68, 1.32, .46, .84, 1.6, 1.16, .32, .76, 1.46, .56, .92, 1.08, 1.24, .39, .25] };
// 32 oder 64 Farben: reihum fuer jedes benutzte Teil feinere Licht- und Schattentoene, bis die Palette voll ist
function bigPal(c, n) {
  const o = c.colors, out = ['#0c0a12', '#ffffff', FIXED[M.FX], FIXED[M.RED], EYES[c.auge] || EYES.braun], cr = isCreature(c.kind), far = h => out.every(q => { const a = lab(q), b = lab(h); return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 > .0004; });
  const use = cr ? ['skin', 'accent', 'shoes', 'weapon', 'hat'] : ['skin', ...(c.top !== 'frei' ? ['top'] : []), ...(c.kind === 'mensch' && c.hair === 'glatze' ? [] : ['hair']), 'bottom', 'accent', ...(c.hat !== 'keine' ? ['hat'] : []), ...(c.schuh !== 'barfuss' ? ['shoes'] : []), ...(c.weapon !== 'keine' || c.kind === 'roboter' ? ['weapon'] : [])];
  for (const m of [M.WOOD, M.IRON, M.GREY, M.BLUE]) if (n === 64 && far(FIXED[m])) out.push(FIXED[m]);
  for (const k of TONES[n]) for (const u of use) { const h = mul(o[u], k); if (out.length < n && far(h)) out.push(h); }
  for (const k of [1, .6, 1.4, .8, 1.2, .4]) for (const m of [M.WOOD, M.IRON, M.GREY, M.BLUE, M.FX, M.RED, M.IRIS]) { const h = mul(matHex(c, m), k); if (out.length < n && far(h)) out.push(h); }
  while (out.length < n) out.push('#000000'); return out;
}
function autoPal(c) {
  const dp = depthOf(c); if (c.sheet === 'fx') return dp > 16 ? FXBIG[dp] : FXPAL; const key = [dp, c.auge, c.look, c.kind, c.top, c.bottom, c.hat, c.hair, c.weapon, c.back, c.schuh, ...Object.values(c.colors)].join(); if (autoMemo.has(key)) return autoMemo.get(key); if (dp > 16) { const q = bigPal(c, dp); autoMemo.set(key, q); return q; }
  const o = c.colors, out = ['#0c0a12', '#ffffff'], far = h => out.every(q => { const a = lab(q), b = lab(h); return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 > .0022; }), add = (h, k) => { const q = mul(h, k); if (out.length < 16 && far(q)) out.push(q); };
  const hairy = c.kind === 'mensch' && c.hair !== 'glatze', topOn = c.top !== 'frei' || ['kleid', 'robe'].includes(c.bottom), low = !['kleid', 'robe', 'keine'].includes(c.bottom) && c.top !== 'raumanzug';
  add(o.skin, 1); add(o.skin, .7); if (topOn) { add(o.top, 1); add(o.top, .62); } if (low) { add(o.bottom, 1); add(o.bottom, .6); } if (hairy) { add(o.hair, 1); add(o.hair, .58); add(o.hair, 1.22); } add(o.skin, 1.35); if (c.look !== 'real' || NEU.includes(c.kind)) add(EYES[c.auge] || EYES.braun, 1); add('#ffd84a', 1); add(o.accent, 1); if (c.schuh !== 'barfuss') add(o.shoes, 1); if (c.hat !== 'keine' || c.kind === 'roehrenpflanze') { add(o.hat, 1); add(o.hat, .62); } if (c.weapon !== 'keine') add(o.weapon, 1);
  add(o.skin, .46); if (topOn) { add(o.top, 1.4); add(o.top, .36); } if (hairy) add(o.hair, 1.4); if (low) { add(o.bottom, 1.35); add(o.bottom, .34); } add('#c03030', 1); add(o.accent, .6); add(o.shoes, .55); add(o.weapon, .6); add(o.weapon, 1.4); for (const h of ['#5a5a66', '#a0a0ac', '#6a4226']) add(h, 1); while (out.length < 16) out.push('#000000'); autoMemo.set(key, out); return out;
}
const ownPal = c => { const n = depthOf(c), o = c.ownPalette.slice(0, n); while (o.length < n) o.push('#000000'); return o; };
// Feste Paletten aus palettes.js: gelten fuer alle Figuren, solange c.fix an ist
const FIXPAL = { 16: [], 32: [], 64: [] }, FIXGROUPS = {}, fixedPal = c => c.fix && c.mode === 'color' ? FIXPAL[depthOf(c)].find(p => p.id === (c.fixed || {})[depthOf(c)]) || FIXPAL[depthOf(c)][0] : null;
const colorsOf = c => { const d = depthOf(c), f = fixedPal(c); if (f) return f.colors; return c.palette === 'own' ? ownPal(c) : c.palette === 'auto' || !palFor(c.palette, d) ? autoPal(c) : palFor(c.palette, d); };
// Tonleiter eines Teils fuer 32 und 64 Farben: v = Licht von etwa -2 bis 2
const fineMemo = new Map();
function fine(hex, cols, v, d) {
  const L = d === 64 ? 6 : 3, q = Math.max(-L, Math.min(L, Math.round(v / 1.7 * L))), key = hex + q + '/' + d + cols.join(''); let r = fineMemo.get(key); if (r != null) return r;
  const k = q < 0 ? 1 + q / L * .7 : 1 + q / L * .6, t = lab(mul(hex, k)); let bd = 1e9; r = 0; const tc = Math.hypot(t[1], t[2]);
  cols.forEach((h, i) => { const a = lab(h), ac = Math.hypot(a[1], a[2]); let e = (a[0] - t[0]) ** 2 + 2.2 * ((a[1] - t[1]) ** 2 + (a[2] - t[2]) ** 2); if (tc > .04) e += ac < .015 ? .012 : .03 * (1 - (a[1] * t[1] + a[2] * t[2]) / (ac * tc)); else if (tc < .025 && ac > .035) e += .012; if (e < bd) { bd = e; r = i; } }); if (fineMemo.size > 20000) fineMemo.clear(); fineMemo.set(key, r); return r;
}
const matHex = (c, m) => m === M.IRIS ? EYES[c.auge] || EYES.braun : m <= 8 ? c.colors[COLOR_KEYS[m - 1]] : FIXED[m];
// Liste der Ausgabefarben; Bildpunkte sind Nummern in dieser Liste, -1 = durchsichtig
function outColors(c) {
  if (c.mode === 'bit' || c.mode === 'dither') return ['#000000', '#ffffff'];
  if (c.mode === 'color') { const l = colorsOf(c), z = c.tausch; return z && Object.keys(z).length ? l.map(h => z[h.toLowerCase()] || h) : l; } // im Editor geaenderte Farben: nur die Ausgabe, die Zeichnung bleibt
  if (c.mode === 'hires' || c.mode === 'hdither') return [c64[c.hiresColor]];
  return mcColors(c).map(i => c64[i]);
}
const MC_ROLES = ['MC1', 'Sprite', 'MC2'];
const lightHair = c => c.kind === 'mensch' && c.hair !== 'glatze' && lab(c.colors.hair)[0] > .74 && lab(c.colors.top)[0] < .72;
const tierleib = c => !isCreature(c.kind) && c.unten && c.unten !== 'normal';
function mcSlots(c) { // Material -> 0 (MC1, dunkel), 1 (Spritefarbe), 2 (MC2, hell)
  const own = c.kopf !== 'normal' && !!c.kopf || isCreature(c.kind) || ['roboter', 'goblin', 'alien', 'monster', 'tier', 'affe'].includes(c.kind);
  const s = { 1: own ? 1 : 2, 13: 0, 14: 0, 15: 2, 16: 0, 2: 0, 3: own ? 2 : 1, 4: 0, 5: own ? 0 : 0, 6: 1, 7: 2, 8: own ? 0 : 0, 9: 0, 10: 2, 11: 2, 12: 0, 17: 0 };
  if (c.kind === 'skelett') s[1] = 2;
  if (lightHair(c)) { s[9] = s[4] = s[5] = 1; s[12] = 0; }
  if (isCreature(c.kind)) { s[7] = 2; if (c.kind === 'pilz') { s[1] = 2; s[6] = 1; } }
  if (c.top === 'raumanzug' && !own) s[7] = 0;
  if (!isCreature(c.kind) && match(c.colors.bottom, c64) === match(c.colors.top, c64) && c.top !== 'frei') s[4] = s[3]; // Anzug aus einem Stoff bleibt einfarbig
  if (tierleib(c)) { s[3] = 0; s[4] = own ? 2 : 1; } // der Unterkoerper zeigt seine eigene Farbe
  COLOR_KEYS.forEach((k, i) => { if (c.mcMap && c.mcMap[k] != null) s[i + 1] = c.mcMap[k]; });
  return s;
}
function mcColors(c, eigen) { // eigen: Kleiderfarben fuer das einfache Multicolor, ohne den Umweg ueber plus.js
  if (istBw(c)) return c.bwc.slice(0, 2);
  if (!eigen && istPlus(c) && c.sheet !== 'fx' && api.PLUS) return api.PLUS.palette(c);
  if (!c.mcAuto) return c.mc.slice(0, 3);
  if (c.sheet === 'fx') return { original: [2, 8, 7], feuer: [2, 8, 7], plasma: [6, 14, 3], gift: [11, 5, 13], magie: [4, 10, 1], eis: [14, 3, 1], rauch: [11, 12, 15] }[c.fxcolor] || [2, 8, 7];
  const s = mcSlots(c), used = [], pick = (m) => { const i = match(c.colors[COLOR_KEYS[m - 1]], c64, (q, j) => j !== 0 && !used.includes(j), m === M.SKIN); used.push(i); return i; };
  const main = isCreature(c.kind) || s[1] === 1 ? (c.kind === 'pilz' ? 6 : 1) : 3, light = s[1] === 2 ? 1 : isCreature(c.kind) ? 7 : c.top === 'frei' ? 7 : 3;
  const tl = tierleib(c), kopf = s[1] === 1; let a = pick(tl && !kopf ? 4 : main), l = pick(tl && kopf ? 4 : light), d = match(c.colors.hair, c64, (q, j) => !used.includes(j) && j !== 1);
  if (lab(c64[l])[0] < .45) l = [15, 1].find(i => i !== a);
  if (lightHair(c)) { if (d === l || d === a) d = 1; return [d, a, l]; }
  // MC1 traegt Augen und Schatten und muss dunkler sein als die beiden anderen
  const lo = Math.min(lab(c64[a])[0], lab(c64[l])[0]);
  if (c.kind !== 'mensch' && c.kind !== 'monster' && c.kind !== 'tier' || lab(c64[d])[0] > lo - .05) d = lo < .48 ? 0 : 11;
  return [d, a, l];
}
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function shadeOf(b) { // -1 dunkel, 0, 1 hell
  const s = new Int8Array(S * S), same = (x, y, i) => x >= 0 && y >= 0 && x < S && y < S && b.p[y * S + x] === b.p[i] && b.m[y * S + x] === b.m[i];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x; if (!b.m[i] || b.m[i] >= 9) continue;
    let l = 1, a = x, e = x; while (same(a - 1, y, i)) { a--; l++; } while (same(e + 1, y, i)) { e++; l++; }
    let v = 0; if (l > 2 && x > a && same(x, y + 1, i) && !(y && b.p[i - S] === b.p[i])) v = 1; if (l > 2 && x === a) v = -1; if (l > 2 && same(x, y - 1, i) && !(y < S - 1 && b.p[i + S] === b.p[i])) v = -1;
    if (b.f[i]) v = -1; s[i] = v;
  }
  return s;
}
function monoCut(b) { // Trennlinien, damit einfarbige Figuren lesbar bleiben
  const cut = new Uint8Array(S * S), at = (x, y) => x < 0 || y < 0 || x >= S || y >= S ? 0 : b.p[y * S + x];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, p = b.p[i], m = b.m[i]; if (!m) continue;
    if (m === M.DARK || m === M.IRIS || m === M.RED && p !== P.FX && p !== P.WEAPON) { cut[i] = 1; continue; }
    const nb = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
    if ((p === P.TORSO || p === P.SKIRT) && nb.slice(0, 2).includes(P.NARM)) cut[i] = 1;
    if (b.f[i] && (p === P.FLEG && nb.includes(P.NLEG))) cut[i] = 1;
    if (p === P.FARM && b.f[i] && nb.includes(P.TORSO) && !nb.includes(0)) cut[i] = 1;
    if (p === P.BACK && nb.includes(P.TORSO) && nb.slice(0, 2).includes(P.TORSO)) cut[i] = 1;
    if (m === M.ACCENT && (p === P.TORSO || p === P.HAT || p === P.HEAD)) cut[i] = 1;
    if (m === M.HAIR && p === P.HEAD) { const sk = (X, Y) => X >= 0 && Y >= 0 && X < S && Y < S && b.m[Y * S + X] === M.SKIN && at(X, Y) === P.HEAD; const edge = nb.includes(0); if (!edge && (sk(x - 1, y) || sk(x + 1, y) || sk(x, y + 1))) cut[i] = 1; }
  }
  // Augen nicht zudecken, Einzelpunkte am Rand nicht ausloeschen
  return cut;
}
function render(c, b) {
  const out = new Int8Array(S * S).fill(-1), n = S * S, mode = c.mode;
  if (mode === 'color') {
    const cols = colorsOf(c), sh = c.style === '16' ? shadeOf(b) : null, R = {}, dp = depthOf(c);
    for (let i = 0; i < n; i++) { const m = b.m[i]; if (!m) continue; if (dp > 16) { const same = j => j >= 0 && j < n && b.p[j] === b.p[i] && b.m[j] === m, k = !sh ? b.f[i] ? -.9 : 0 : sh[i] * .85 + (same(i - S) ? 0 : .3) - (same(i + S) ? 0 : .35) + (i % S && same(i - 1) ? .12 : -.2) - (b.f[i] ? .4 : 0); out[i] = fine(matHex(c, m), cols, m === M.DARK || m === M.WHITE || m === M.RED || m === M.IRIS || m === M.FX ? 0 : k, dp); continue; } const r = R[m] || (R[m] = ramp(matHex(c, m), cols, m === M.SKIN)); out[i] = m >= 9 ? r[1] : r[1 + (sh ? sh[i] : b.f[i] ? -1 : 0)]; }
    if (c.outline) { const src = out.slice(), K = nearest(lab('#000000'), cols); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (src[i] >= 0) continue; if (x && src[i - 1] >= 0 || x < S - 1 && src[i + 1] >= 0 || y && src[i - S] >= 0 || y < S - 1 && src[i + S] >= 0) out[i] = K; } }
    return out;
  }
  if (mode === 'bit' || mode === 'hires') {
    const cut = monoCut(b); for (let i = 0; i < n; i++) if (b.m[i] && !cut[i]) out[i] = mode === 'bit' ? 1 : 0; else if (mode === 'bit') out[i] = 0; return out;
  }
  if (mode === 'dither' || mode === 'hdither') {
    const off = mode === 'dither' ? 0 : -1, on = off + 1, cut = monoCut(b), sh = shadeOf(b);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, m = b.m[i]; out[i] = off; if (!m || m === M.DARK || m === M.IRIS) continue; if (m >= 10) { out[i] = m === M.RED && b.p[i] !== P.FX && b.p[i] !== P.WEAPON ? off : on; continue; }
      if (cut[i] && b.m[i] !== M.ACCENT && b.m[i] !== M.HAIR) continue;
      const em = (X, Y) => X < 0 || Y < 0 || X >= S || Y >= S || !b.m[Y * S + X]; // Umriss bleibt geschlossen, gerastert wird innen
      if (!b.f[i] && (em(x - 1, y) || em(x + 1, y) || em(x, y - 1) || em(x, y + 1))) { out[i] = on; continue; }
      if (mode === 'hdither') { // im einzelnen Sprite nur dunkler Stoff und hintere Glieder gerastert, Gesicht und helle Flaechen bleiben voll
        const P0 = b.p[i], g = lab(matHex(c, m))[0], q = lage(x, y, (X, Y) => X >= 0 && Y >= 0 && X < S && Y < S && b.m[Y * S + X] && b.p[Y * S + X] === P0 && (P0 !== P.HEAD || b.m[Y * S + X] === m), 1); if (P0 === P.HEAD && m === M.SKIN) { out[i] = on; continue; }
        const r = (q.s + .5) / q.n, bd = (g < .24 ? .8 : g < .42 ? .6 : g < .6 ? .4 : .25) + (b.f[i] ? .4 : 0); out[i] = q.n > 2 && r < bd && (x + y) % 2 ? off : on; continue;
      }
      const L = lab(matHex(c, m))[0] + sh[i] * .12, lv = b.f[i] ? 8 : L > .72 ? 16 : L > .5 ? 12 : 8;
      out[i] = BAY[(y & 3) * 4 + (x & 3)] < lv ? on : off;
    }
    return out;
  }
  // Multicolor: zwei Pixel breite Bildpunkte
  const sl = mcSlots(c);
  for (let y = 0; y < S; y++) for (let X = 0; X < S / 2; X++) {
    const i = y * S + X * 2, a = b.m[i], e = b.m[i + 1]; let j = -1;
    const eyeish = k => b.m[k] === M.DARK || b.m[k] === M.IRIS || b.m[k] === M.RED || b.m[k] === M.FX;
    if (a && e) j = eyeish(i) && !eyeish(i + 1) ? i : eyeish(i + 1) ? i + 1 : b.p[i] > b.p[i + 1] ? i : i + 1;
    else if (e) j = i + 1;
    else if (a && !(X > 0 && b.m[i - 1])) j = i; // Einzelpunkt am Rand behalten
    if (j < 0) continue;
    let v = sl[b.m[j]]; if (b.f[j] && v === 1) v = 0; out[i] = out[i + 1] = v;
  }
  return out;
}

/* ---------- Grosse Figuren: 32, 48, 64 Pixel ----------
 * Die gezeichnete Figur (Material + Teil je Bildpunkt) wird geglaettet vergroessert,
 * danach in der Zielgroesse neu beleuchtet und mit Augen, Straehnen, Falten usw. versehen. */
const RES = [8, 16, 32, 48, 64];
const resOf = c => isC64(c) || !RES.includes(c.res) ? 16 : c.res;
const speck = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
const LUNG = [0, .3, .75, 1, .95, .65, .3, .05];
function enlarge(b, N, br) {
  const sc = N / S, n = N * N, o = { N, sc, m: new Uint8Array(n), p: new Uint8Array(n), f: new Uint8Array(n), v: new Float32Array(n) }, idx = [], wt = [];
  for (let X = 0; X < N; X++) { const s = (X + .5) / sc - .5, c = Math.round(s); idx.push([-1, 0, 1].map(d => Math.max(0, Math.min(S - 1, c + d)))); wt.push([-1, 0, 1].map(d => Math.exp(-((c + d - s) ** 2) / .56))); }
  // Atmen: der Oberkoerper dehnt sich beim Einatmen weich nach oben und zu den Seiten
  let top = S, cx = 0, cn = 0; if (br) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (b.m[y * S + x]) { top = Math.min(top, y); if (b.p[y * S + x] === P.TORSO) { cx += x; cn++; } } cx = cn ? cx / cn : S / 2; const up = br ? br * Math.min(1, N / 48) * 1.6 / sc : 0;
  const lb = new Int32Array(9), lw = new Float32Array(9), li = new Int32Array(9);
  for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) {
    let E = 0, Fi = 0, k = 0;
    if (up) { const sy = (Y + .5) / sc - .5, h = (S - 1 - sy) / (S - 1 - top), sh = up * Math.max(0, Math.min(1, (h - .28) / .3)), wide = br * .045 * Math.max(0, 1 - Math.abs(h - .5) / .16), sx = cx + ((X + .5) / sc - .5 - cx) / (1 + wide), Q = [sx, sy + sh]; if (sh || wide) { const c0 = Q.map(Math.round); wt.y = [-1, 0, 1].map(d => Math.exp(-((c0[1] + d - Q[1]) ** 2) / .56)); wt.x = [-1, 0, 1].map(d => Math.exp(-((c0[0] + d - Q[0]) ** 2) / .56)); idx.y = [-1, 0, 1].map(d => Math.max(0, Math.min(S - 1, c0[1] + d))); idx.x = [-1, 0, 1].map(d => Math.max(0, Math.min(S - 1, c0[0] + d))); } else { idx.y = idx[Y]; idx.x = idx[X]; wt.y = wt[Y]; wt.x = wt[X]; } } else { idx.y = idx[Y]; idx.x = idx[X]; wt.y = wt[Y]; wt.x = wt[X]; }
    for (let a = 0; a < 3; a++) for (let q = 0; q < 3; q++) {
      const i = idx.y[a] * S + idx.x[q], m = b.m[i], w = wt.y[a] * wt.x[q]; if (!m) { E += w; continue; } Fi += w;
      const l = b.p[i] * 32 + m, g = w * (m >= 9 && m <= 12 ? 1.25 : 1); let z = 0; while (z < k && lb[z] !== l) z++; if (z === k) { lb[k] = l; lw[k] = 0; li[k] = i; k++; } lw[z] += g; if (a === 1 && q === 1) li[z] = i;
    }
    if (Fi * 1.2 <= E) continue; let z = 0; for (let q = 1; q < k; q++) if (lw[q] > lw[z]) z = q;
    const j = Y * N + X; o.m[j] = lb[z] & 31; o.p[j] = lb[z] >> 5; o.f[j] = b.f[li[z]];
  }
  return o;
}
const K_BELT = ['kimono', 'pulli', 'matrose', 'hoodie', 'korsett']; // Akzentstreifen ohne Guertelschnalle
function detail(o, b, c, row) {
  const { N, sc, m, p, v } = o, at = (x, y) => x < 0 || y < 0 || x >= S || y >= S ? 0 : b.m[y * S + x], px = v_ => Math.round(v_ * sc), one = Math.max(1, Math.round(sc / 3)), rear = row.base === 'climb';
  const fill = (x0, y0, x1, y1, mat, only) => { for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) { const j = y * N + x; if (m[j] && (!only || only.includes(m[j]))) m[j] = mat; } };
  const tint = (x0, y0, x1, y1, t, only) => { for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) { const j = y * N + x; if (m[j] === only) v[j] += t; } };
  const face = ['mensch', 'affe', 'tier', 'goblin'].includes(c.kind), marks = [];
  const lash = (x, y) => c.kind === 'mensch' && c.sex === 'w' && at(x, y) === M.DARK && at(x, y + 1) === M.DARK && at(x + 1, y) === M.DARK && at(x + 2, y) !== M.DARK && at(x + 1, y + 1) !== M.DARK;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, M0 = b.m[i], P0 = b.p[i];
    if (c.kind === 'mensch' && c.sex === 'w' && P0 === P.HEAD && M0 === M.RED && at(x, y - 1) === M.SKIN && at(x - 1, y) === M.SKIN) { const h = at(x, y + 1) === M.RED ? 2 : 1; fill(px(x), px(y), px(x + 1) - 1, px(y + h) - 1, M.SKIN, [M.RED]); fill(px(x + .1), px(y + h / 2) - (sc > 2.2 ? 1 : 0), px(x + 1), px(y + h / 2) + (sc > 3 ? 1 : 0), M.RED); }
    if (!rear && P0 === P.HEAD && (M0 === M.DARK || M0 === M.RED) && at(x, y - 1) !== M0 && at(x - 1, y) !== M0 && (at(x + 1, y) !== M0 || lash(x, y))) { // Auge: hoechstens 1 x 2 Punkte
      const h = at(x, y + 1) === M0 ? 2 : 1; if (h === 2 && (at(x, y + 2) === M0 || at(x - 1, y + 1) === M0 || at(x + 1, y + 1) === M0)) continue; if (M0 === M.RED && at(x, y - 1) !== M.DARK && at(x - 1, y) !== M.FX) continue;
      if (row.base === 'die' && c.kind !== 'mensch' && b.p[i] !== P.HEAD) continue; marks.push([x, y, h, M0]);
    }
    if (c.schmuck === 'ohrringe' && P0 === P.HAT && M0 === M.FX && at(x, y - 1) !== M.FX && at(x - 1, y) !== M.FX && at(x + 1, y) !== M.FX) { fill(px(x), px(y), px(x + 1) - 1, px(y + 1) - 1, M.SKIN); fill(px(x) + (sc > 2.2 ? 1 : 0), px(y), px(x) + (sc > 2.2 ? 1 : 0), px(y) + (sc > 2.2 ? 1 : 0), M.FX); }
    if (P0 === P.TORSO && M0 === M.ACCENT && !['streifen', ...K_BELT].includes(c.top) && at(x - 1, y) === M0 && at(x + 1, y) === M0 && at(x + 2, y) !== M0 && at(x, y - 1) !== M0) { const s = Math.max(1, Math.round(sc * .28)), X = px(x + .5), Y = px(y + .5); fill(X - s, Y - s, X + s - 1, Y + s - 1, M.FX, [M.ACCENT]); if (sc > 2.2) fill(X - s + 1, Y - s + 1, X + s - 2, Y + s - 2, M.DARK, [M.FX]); }
    if (!rear && P0 === P.TORSO && M0 === M.TOP && !isCreature(c.kind) && ['lang', 'mantel', 'kurz', 'weste'].includes(c.top) && at(x + 1, y) === M.TOP && at(x + 2, y) !== M.TOP && row.base !== 'die' && !row.base.startsWith('crawl')) tint(px(x + .6), px(y + .5), px(x + .6) + one - 1, px(y + .5) + one - 1, -2, M.TOP);
  }
  for (const [x, y, h, mat] of marks) {
    const x0 = px(x), x1 = px(x + 1) - 1, y0 = px(y), y1 = px(y + h) - 1, w = x1 - x0 + 1, open = h === 2 || !face;
    if (lash(x, y)) { fill(x1 + 1, y0 - 1, px(x + 2) - 1, px(y + 1), M.SKIN, [M.DARK]); fill(x1 + 1, y0, x1 + one, y0 + (sc > 3 ? 1 : 0), M.DARK, [M.SKIN]); }
    if (face && at(x - 1, y) === M.SKIN && h === 2) fill(x0 - Math.max(1, Math.round(sc * .45)), y0 + (sc > 2 ? 1 : 0), x0 - 1, y1 - (sc > 2 ? 1 : 0), M.WHITE, [M.SKIN]);
    fill(x0, y0, x1, y1, mat); if (c.kind === 'mensch' && mat === M.DARK && h === 2 && w > 1 && sc >= 2.4) fill(x0 + (w > 2 ? 1 : 0), y0 + Math.ceil((y1 - y0 + 1) / 2), x1, y1 - (sc > 3 ? 1 : 0), M.IRIS); if (open && w > 1) { const s = Math.max(1, Math.floor(w / 2)); fill(x1 - s + 1, y0 + (w > 2 ? 1 : 0), x1, y0 + (w > 2 ? 1 : 0) + s - 1, M.WHITE); }
    if (c.kind === 'mensch' && h === 2 && row.base !== 'die') {
      if (sc >= 2.4 && at(x, y - 1) === M.SKIN) fill(x0 - one, y0 - one - 1, x1 + 1, y0 - 2, M.HAIR, [M.SKIN]);
      if (at(x, y + 2) === M.SKIN) tint(px(x - .1), px(y + 2.75), px(x + 1) - 1 + (c.face === 'freundlich' ? 1 : 0), px(y + 2.75) + (sc > 3 ? 1 : 0), -1.6, M.SKIN);
    }
  }
}
function lightUp(o, c, row) {
  const { N, sc, m, p, f, v } = o, R = sc * 1.9, n = N * N, box = {}, fur = ANIMALS.includes(c.kind) || c.kind === 'affe' || c.kind === 'tier' || c.kind === 'monster' || c.kind === 'flausch', gloss = c.kind === 'schleim' || c.kind === 'roboter' || BOTS.includes(c.kind) || c.kind === 'ufo';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = p[y * N + x]; if (!q) continue; const z = box[q] || (box[q] = [x, y, x, y]); z[0] = Math.min(z[0], x); z[1] = Math.min(z[1], y); z[2] = Math.max(z[2], x); z[3] = Math.max(z[3], y); }
  // Abstand zur Kante des Teils in vier Richtungen; hinter der Kante liegt Luft (Licht) oder ein Teil davor (Schatten)
  const scan = (start, step, len, lines, next, wAir, wOver) => { for (let l = 0; l < lines; l++) { let d = 0, last = -1, over = false; for (let q = 0; q < len; q++) { const j = start + l * next + q * step, t = p[j]; if (!t) { last = 0; d = 0; over = false; continue; } if (t !== last) { over = last > t; d = 0; if (last < t && last > 0) over = false; last = t; } const k = Math.max(0, 1 - d / R); if (m[j] < 9 || m[j] > 12) v[j] += k * (over ? wOver : wAir); d++; } } };
  scan(0, N, N, N, 1, .85, -1); scan((N - 1) * N, -N, N, N, 1, -.75, -.5); scan(0, 1, N, N, N, -.8, -.7); scan(N - 1, -1, N, N, N, .3, -.45);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const j = y * N + x, M0 = m[j]; if (!M0) continue; const z = box[p[j]], X = x - z[0], Y = y - z[1], k = Math.max(2, Math.round(sc * 1.15));
    if (f[j]) v[j] -= .75;
    if (M0 === M.HAIR) { const s = (X + Math.round(Math.sin(Y / (sc * 1.7)) * sc * .45) + 64) % (k * 2 + 2); if (s === 0) v[j] -= .38; else if (s === 1 && Y < sc * 3) v[j] += .18; }
    if (sc > 1.9 && (M0 === M.TOP || M0 === M.BOTTOM) && c.kind !== 'roboter' && c.top !== 'ruestung') { const s = (X + Y * 2 + 256) % Math.round(sc * 5); if (s < 1 + (sc > 3) && speck(X >> 2, Y >> 2) % 4 === 0) v[j] -= .28; }
    if ((c.kind === 'roboter' || c.top === 'ruestung') && M0 === M.TOP && p[j] === P.TORSO && Y % Math.round(sc * 2) === Math.round(sc * 2) - 1) v[j] -= .7;
    if (fur && M0 === M.SKIN && sc > 1.9) { const s = speck(X, Y >> 1) % 17; if (s === 0) v[j] -= .6; else if (s === 1) v[j] += .4; }
    if (c.kind === 'krokodil' || c.kind === 'dino' || c.kind === 'drache' || c.kind === 'schlange') { if (M0 === M.SKIN && (X + (Y >> 1) % 2 * 2) % 4 === 0 && Y % 2 === 0) v[j] -= .35; }
    if (M0 === M.SHOES && (y === N - 1 || !p[j + N])) v[j] -= 1; if (gloss && v[j] > .7) v[j] += .5; if (M0 === M.WEAPON && v[j] > .5) v[j] += .4;
  }
  return v;
}
const tones5 = (hex, cols, skin) => { const a = ramp(hex, cols, skin), d = ramp(cols[a[0]], cols)[0], l = ramp(cols[a[2]], cols)[2]; return skin && cols[10] === '#c46c71' ? [d, a[0], a[1], a[1], a[1]] : [d, a[0], a[1], a[2], l]; };
function renderHi(c, b, row, N, i) {
  const o = enlarge(b, N, ['idle', 'kneel', 'stance'].includes(row.base) && !isCreature(c.kind) ? LUNG[i] : 0); detail(o, b, c, row); lightUp(o, c, row); return finish(o, c);
}
// Lage eines Punktes in seinem Koerperteil, gemessen quer zur duenneren Richtung. Das Licht kommt von vorn oben:
// s = Abstand zur Schattenseite (hinten oder unten), l = Abstand zur Lichtseite, n = Dicke. px = Breite eines Punktes zur Hoehe
function lage(x, y, gleich, px) {
  let a = 0, b = 0, u = 0, d = 0; while (a < 48 && gleich(x - a - 1, y)) a++; while (b < 48 && gleich(x + b + 1, y)) b++; while (u < 48 && gleich(x, y - u - 1)) u++; while (d < 48 && gleich(x, y + d + 1)) d++;
  return (u + d + 1) < (a + b + 1) * px * .7 ? { s: d, l: u, n: u + d + 1, quer: true } : { s: a, l: b, n: a + b + 1, quer: false };
}
function finish(o, c) {
  const N = o.N, { m, p, f, v, sc } = o, n = N * N, out = new Int8Array(n), mode = c.mode, mask = new Int8Array(n);
  for (let i = 0; i < n; i++) mask[i] = m[i] ? 1 : 0;
  if (mode === 'color') {
    const cols = colorsOf(c), T = {}, rich = c.style === '16', dp = depthOf(c); out.fill(-1);
    for (let i = 0; i < n; i++) {
      const M0 = m[i]; if (!M0) continue; const t = T[M0] || (T[M0] = M0 >= 9 && M0 <= 12 || M0 === M.BLUE || M0 === M.IRIS ? null : tones5(matHex(c, M0), cols, M0 === M.SKIN)), x = i % N; let k = 2, q = v[i];
      if (!t) { out[i] = dp > 16 ? fine(matHex(c, M0), cols, 0, dp) : ramp(matHex(c, M0), cols)[1]; continue; }
      const edge = x < N - 1 && p[i + 1] > p[i] || x && p[i - 1] > p[i] || i >= N && p[i - N] > p[i] || i < n - N && p[i + N] > p[i];
      if (dp > 16 && rich) { q = Math.max(-1.75, Math.min(1.8, q)); if (edge) q = Math.min(q - .35, -.55); out[i] = fine(matHex(c, M0), cols, q, dp); continue; }
      if (rich) { const j = ((x + (i / N | 0)) % 2 ? .1 : -.1) * (sc > 2.2 ? 1 : 0); q += j; k = q > 1.15 ? 4 : q > .48 ? 3 : q < -1.35 ? 0 : q < -.42 ? 1 : 2; if (edge) k = Math.min(k, 1); } else k = edge || f[i] ? 1 : q < -1.5 ? 1 : 2;
      out[i] = t[k];
    }
    if (c.outline) { const src = out.slice(), K = nearest(lab('#000000'), cols); for (let i = 0; i < n; i++) { const x = i % N; if (src[i] < 0 && (x && src[i - 1] >= 0 || x < N - 1 && src[i + 1] >= 0 || i >= N && src[i - N] >= 0 || i < n - N && src[i + N] >= 0)) out[i] = K; } }
    return { px: out, mk: mask };
  }
  const small = j => m[j] === M.DARK || m[j] === M.IRIS || m[j] === M.RED && p[j] !== P.FX && p[j] !== P.WEAPON, L = {};
  for (let i = 0; i < n; i++) {
    const M0 = m[i]; if (!M0) continue; const x = i % N, l = x ? i - 1 : -1, u = i - N, e = !x || x === N - 1 || !m[i - 1] || !m[i + 1] || u >= 0 && !m[u] || i < n - N && !m[i + N];
    if (small(i)) continue; if (e) { out[i] = 1; continue; }
    const cutBy = j => j >= 0 && m[j] && (p[j] !== p[i] || (o.real ? sc > 3.2 : sc > 2 || mode === 'bit') && m[j] !== M0 && m[j] !== M.WHITE && M0 !== M.WHITE) && !small(j); if (cutBy(l) || cutBy(u)) continue;
    if (M0 === M.WHITE || M0 === M.FX) { out[i] = 1; continue; }
    if (mode === 'bit') { if (M0 === M.ACCENT) { out[i] = 0; continue; } out[i] = M0 === M.HAIR ? v[i] < -.45 ? 0 : 1 : v[i] < -1.55 ? 0 : 1; }
    else if (mode === 'hdither') { // klare Flaechen, Raster nur auf der Schattenseite; dunkler Stoff bekommt ein breiteres Band, sehr dunkler bleibt innen offen
      const g = L[M0] || (L[M0] = lab(matHex(c, M0))[0]), P0 = p[i], kopf = P0 === P.HEAD, gleich = (X, Y) => { if (X < 0 || Y < 0 || X >= N || Y >= N) return false; const j = Y * N + X; return p[j] === P0 && m[j] && (m[j] === M0 || !kopf && !small(j)); }; if (kopf && M0 === M.SKIN) { out[i] = v[i] < -1.5 ? 0 : 1; continue; }
      const q = lage(x, i / N | 0, gleich, 1), fern = P0 === P.FARM || P0 === P.FLEG || f[i], r = (q.s + .5) / q.n, chk = (x + (i / N | 0)) % 2, band = (g < .24 ? .78 : g < .42 ? .58 : g < .6 ? .42 : .3) + (fern ? .3 : 0) - v[i] * .06; out[i] = q.n < (N > 30 ? 4 : 3) ? fern && g < .5 ? chk : 1 : g < .24 && q.s && r < band - .4 ? 0 : r < band ? chk : 1; }
    else { const g = L[M0] || (L[M0] = lab(matHex(c, M0))[0]), t = Math.max(.22, (g + v[i] * .15 - .12) / .74); out[i] = t > (BAY[((i / N | 0) & 3) * 4 + (x & 3)] + .5) / 16 ? 1 : 0; }
  }
  return { px: out, mk: mask };
}

/* ---------- Handarbeit aus dem Pixel-Editor ---------- */
const editClass = c => c.mode;
// Kleine Tiere und Monster im Comic-Stil: Punkt fuer Punkt gesetzt, in 16 x 16 besser lesbar als verkleinert
const byHand = c => c.look === 'comic' && !c.schaden && isCreature(c.kind) && !NEU.includes(c.kind) && (isC64(c) && !bigC64(c) || !isC64(c) && resOf(c) === 16);
// Multicolor+ und alle Gesichter in Multicolor kommen aus plus.js
// Multicolor B/W: weisse Figur, schwarz gefuellt und gerahmt, nur zwei Farben
const istBw = c => c.mode === 'multi' && !!c.plus && !!c.bw;
// Explosionen und Wurfobjekte in Schwarz und Weiss, mit Rahmen und ohne Luecken
function bwNach(c, out, mask, F, b) {
  const W = F.w, H = F.h, drin = (x, y) => x >= b.x && x < b.x + b.n * 24 && x < W && y >= b.y && y < b.y + b.r * 21 && y < H; let hell = false; for (const v of out) if (v > 0) hell = true;
  for (let i = 0; i < out.length; i++) if (out[i] >= 0) out[i] = !hell || out[i] === 2 || out[i] === 1 && !(c.mcDither && ((i % W >> 1) + (i / W | 0)) % 2) ? 1 : 0; // mittlerer Ton gerastert
  const q = out.slice(), an = (x, y) => drin(x, y) && q[y * W + x] > 0, set = (x, y) => { for (const X of [x, x + 1]) { out[y * W + X] = 0; mask[y * W + X] = 1; } };
  if (c.plusRand !== false) for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 2) if (drin(x, y) && q[y * W + x] < 0 && (an(x - 2, y) || an(x + 2, y) || an(x, y - 1) || an(x, y + 1))) set(x, y);
  const g = new Uint8Array(W * H), l = [], go = (x, y) => { if (!drin(x, y)) return; const i = y * W + x; if (g[i] || out[i] >= 0) return; g[i] = 1; l.push([x, y]); };
  for (let y = b.y; y < b.y + b.r * 21; y++) for (let x = b.x; x < b.x + b.n * 24; x += 2) if (x === b.x || y === b.y || x + 2 >= b.x + b.n * 24 || y + 1 >= b.y + b.r * 21) go(x, y); while (l.length) { const [x, y] = l.pop(); go(x + 2, y); go(x - 2, y); go(x, y + 1); go(x, y - 1); }
  for (let y = b.y; y < b.y + b.r * 21 && y < H; y++) for (let x = b.x; x < b.x + b.n * 24 && x < W; x += 2) if (!g[y * W + x] && out[y * W + x] < 0) set(x, y);
}
const istPlus = c => c.mode === 'multi';
const editKey = (c, rowId, f) => [(c.sheet !== 'fx' && (!byHand(c) || c.sheet === 'gesicht') ? c.look + (c.look === 'comic' ? '2-' : '-') : '') + c.mode + (c.mode === 'multi' && !c.plus && c.sheet === 'figur' ? '2' : '') + (c.plus && c.mode === 'multi' ? c.bw ? 'bw' : '+' : '') + (depthOf(c) > 16 ? depthOf(c) : '') + (resOf(c) !== 16 ? '@' + resOf(c) : bigC64(c) ? '@' + c.spr + 's' : ''), c.phases, rowId, f].join('/');
// Bild im Ausgabefeld (16 x 16 oder 24 x 21), Handarbeit liegt in Feldkoordinaten
let REAL = null, FXD = null; // realer Stil und Explosionen haengen sich hier ein
let memo = new Map(), memoKey = ''; // gezeichnete Frames der aktuellen Figur, damit Malen und Vorschau fluessig bleiben
const flipped = (row, i8) => !!(BASE[row.base].flip && BASE[row.base].flip.includes(i8));
function plain(c, row, f) {
  c = dress(c); if (c.plus && c.mode !== 'multi') c = { ...c, plus: false }; if (resOf(c) === 8 && c.outline && !isC64(c)) c = { ...c, outline: false }; // in 8x8 waere der Rand halb so gross wie die Figur
  const k = JSON.stringify(c); if (k !== memoKey) { memoKey = k; memo = new Map(); } const id = row.id + f; if (memo.has(id)) return memo.get(id);
  if (row.dir === 'L') { // Blick nach links ist das gespiegelte Bild der rechten Reihe
    const q = plain(c, { ...row, id: row.base + 'R', dir: 'R' }, f), { w, h } = q.F, out = q.out.slice(), mask = q.mask.slice(); for (const z of [out, mask]) for (let y = 0; y < h; y++) z.subarray(y * w, y * w + w).reverse(); const r = { out, mask, F: q.F }; if (q.box) r.box = { ...q.box, x: w - q.box.x - q.box.n * 24 }; memo.set(id, r); return r;
  }
  setSize(c); const N = resOf(c), F = field(c), n = F.w * F.h, i8 = phasesOf(row.base, c.phases)[f], real = REAL && (!byHand(c) || row.gs) && !row.fx && !BASE[row.base].obj; let px, mk, W = S, b = null;
  if (istPlus(c) && !bigC64(c) && !row.fx && !BASE[row.base].obj) { const r = plusBild(c, row, i8, null); memo.set(id, r); return r; }
  if (bigC64(c)) { const r = plainBig(c, row, i8, real); memo.set(id, r); return r; }
  if (row.fx) { W = isC64(c) ? 20 : N; ({ px, mk } = FXD(c, row.fx, i8, W)); }
  else if (real) { W = isC64(c) ? 20 : N; const o = REAL(c, row.base, i8, W); o.real = true; if (isC64(c) || c.mode !== 'color' && N === 16) { S = W; b = new Buf(); b.m.set(o.m); b.p.set(o.p); b.f.set(o.f); px = render(c, b); mk = new Int8Array(W * W); for (let i = 0; i < W * W; i++) mk[i] = b.m[i] ? 1 : 0; } else ({ px, mk } = finish(o, c)); }
  else if ((b = frameBuf(c, row, f)) && N > 16) { ({ px, mk } = renderHi(c, b, row, N, i8)); W = N; } else { px = render(c, b); mk = new Int8Array(S * S); for (let i = 0; i < S * S; i++) mk[i] = b.m[i] ? 1 : 0; }
  if (W > N && !isC64(c)) { const q = new Int8Array(N * N).fill(isMono(c) ? 0 : -1), k = W / N, g = new Int8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const z = {}; let on = 0; for (let a = 0; a < k; a++) for (let b_ = 0; b_ < k; b_++) { const j = (y * k + a) * W + x * k + b_; if (mk[j]) on++; const v = px[j]; if (v > (isMono(c) ? 0 : -1)) z[v] = (z[v] || 0) + 1; } if (on * 2 >= k * k) { g[y * N + x] = 1; const l = Object.keys(z).sort((a, b_) => z[b_] - z[a]); if (l.length) q[y * N + x] = +l[0]; } } px = q; mk = g; W = N; } // Wurfobjekte in 8x8
  if (row.dir === 'L' !== flipped(row, i8)) { px = mirrorPx(px); mk = mirrorPx(mk); }
  const out = new Int8Array(n).fill(isMono(c) ? 0 : -1), mask = new Uint8Array(n);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = (y + F.oy) * F.w + x + F.ox; out[i] = px[y * W + x]; mask[i] = mk[y * W + x]; }
  if (istBw(c)) bwNach(c, out, mask, F, { x: 0, y: 0, n: 1, r: 1 });
  const r = { out, mask, F }; memo.set(id, r); return r;
}
/* ---------- Grosse C64-Figuren aus 2 oder 4 Sprites ----------
 * Feld 48 x 42, die Figur wird darin 42 Punkte hoch gezeichnet. Der Kasten eines Bildes sagt, wo die Sprites liegen:
 * x, y im Feld, n Spalten, r Reihen. Bei spr = 2 ist er 1 x 2 (aufrecht) oder 2 x 1 (Kriechen, Liegen, Vierbeiner).
 * Was breiter ist als 24 Punkte, wird aussen zusammengeschoben (Waffe, Arme, Beine), Kopf und Rumpf bleiben gleich. */
const bounds = (o, fx) => { const N = o.N, b = [N, N, -1, -1]; let t = 0, n = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!o.m[i] || fx && o.p[i] === P.FX) continue; if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y; if (o.p[i] === P.TORSO || o.p[i] === P.HEAD) { t += x; n++; } } return { b, t, n }; };
const unite = l => { const r = { b: [99, 99, -1, -1], t: 0, n: 0 }; for (const q of l) { r.b[0] = Math.min(r.b[0], q.b[0]); r.b[1] = Math.min(r.b[1], q.b[1]); r.b[2] = Math.max(r.b[2], q.b[2]); r.b[3] = Math.max(r.b[3], q.b[3]); r.t += q.t; r.n += q.n; } return r; };
function layout(c, u) { // u: Umriss in Punkten -> Kasten und, wenn noetig, neue Spalten und Zeilen
  const pr = c.plus && c.mode === 'multi' && c.plusRand !== false ? 2 : 0, [x0, y0, x1, y1] = [u.b[0] - pr, u.b[1], u.b[2] + pr, u.b[3]], w = x1 - x0 + 1, h = y1 - y0 + 1, ev = v => Math.max(0, Math.min(24, Math.floor(v / 2) * 2)), one = (a, z) => ev(a + 3) + 24 >= z + 4, cr = isCreature(c.kind), mid = u.n ? u.t / u.n + .5 : (x0 + x1 + 1) / 2;
  const line = f => Float64Array.from({ length: GN }, (_, i) => f(i + .5) * 64 / GN);
  // Zielbreite: die Figur darf das Sprite fuellen, Multicolor braucht etwas mehr Breite als Hires
  const B0 = cr ? c.spr === 4 ? 1.1 : 1 : c.mode === 'multi' ? 1.18 : 1.05, wide = (f, dx = 0) => ({ xm: f === 1 ? null : line(x => mid + (x - mid) / f), a: mid - (mid - x0) * f, z: mid + (x1 + 1 - mid) * f - 1 });
  if (c.spr === 4) { const q = wide(Math.max(1, Math.min(B0, 46 / w, 23 / Math.max(1, mid - x0), 23 / Math.max(1, x1 + 1 - mid)))), n = one(Math.floor(q.a), Math.ceil(q.z)) ? 1 : 2, r = y0 >= 21 ? 1 : 2; return { x: n === 1 ? place(Math.floor(q.a), Math.ceil(q.z)) : 0, y: r === 1 ? 21 : 0, n, r, xm: q.xm }; }
  const sA = Math.min(1, 23 / w), sB = Math.min(1, 21 / (GN - y0));
  if (sB > sA && (cr || h <= 28)) { const sx = Math.min(B0, sB < 1 ? sB / .8 : B0, 46 / w, 22.5 / Math.max(1, mid - x0), 22.5 / Math.max(1, x1 + 1 - mid)); return { x: 0, y: 21, n: 2, r: 1, xm: sx !== 1 ? line(x => mid + (x - mid) / sx) : null, ym: sB < 1 ? line(y => GN - (GN - y) / sB) : null }; }
  { const q = wide(B0), a = Math.floor(q.a), z = Math.ceil(q.z); if (one(a, z)) return { x: place(a, z), y: 0, n: 1, r: 2, xm: q.xm }; }
  if (cr && one(x0, x1)) return { x: place(x0, x1), y: 0, n: 1, r: 2 };
  // Zielspalten: Kern um die Koerpermitte in voller Breite, aussen enger; was dann noch uebersteht, wird am Rand abgeschnitten
  let half = cr ? 0 : 7, cs = B0; const a = x0, z = x1 + 1, l = Math.max(a, mid - half), r = Math.min(z, mid + half), core = r - l, rest = Math.max(.01, z - a - core); let k = Math.min(B0, (23.6 - core * cs) / rest); if (k < .55 && core) { k = .55; cs = Math.max(B0 * .94, Math.min(B0, (23.6 - k * rest) / core)); }
  const L = (l - a) * k, C = core * cs, over = Math.max(0, L + C + (z - r) * k - 23.6), at = mid - L - (mid - l) * cs + over * (z - r > l - a ? 0 : 1), bx = ev(at + 3 + .2), off = bx - 3 + .2, src = x => { const q = x - off; return q < L ? a + q / k : q < L + C ? l + (q - L) / cs : r + (q - L - C) / k; }, sy = Math.min(1, k / .75);
  return { x: bx, y: 0, n: 1, r: 2, xm: line(src), ym: cr && sy < 1 ? line(y => GN - (GN - y) / sy) : null };
  function place(p, q) { let b = ev((p + q + 1) / 2 + 3 - 12); while (b > p + 3) b -= 2; while (b + 24 < q + 4) b += 2; return Math.max(0, Math.min(24, b)); }
}
const lay = new Map(); let layKey = '';
function boxesOf(c, row, real) { // je Phase 0 bis 7 ein Kasten; nur "Sterben" darf mitten in der Bewegung kippen
  const k = memoKey; if (k !== layKey) { layKey = k; lay.clear(); } const id = row.base || row.id; if (lay.has(id)) return lay.get(id);
  const out = {}, ph = [...new Set(phasesOf(row.base, c.phases))];
  if (row.gs) { const b = c.spr === 4 ? { x: 0, y: 0, n: 2, r: 2 } : { x: 12, y: 0, n: 1, r: 2 }; ph.forEach(i => out[i] = b); }
  else if (row.fx) { const b = c.spr === 4 ? { x: 0, y: 0, n: 2, r: 2 } : { x: 12, y: 21, n: 1, r: 1 }; ph.forEach(i => out[i] = b); }
  else { let each = ph.map(i => bounds(label(c, row, i, real), c.spr === 2 && !BASE[row.base].obj)), all = unite(each), e = 0;
    // Zu breit fuer ein Sprite: erst die Haltung enger zeichnen (Arm angewinkelt, Waffe kuerzer, kleinerer Schritt), dann erst stauchen
    if (c.spr === 2 && real && !isCreature(c.kind) && row.base !== 'die') for (const t of [.5, 1]) { if (all.b[2] - all.b[0] < 21 || all.b[3] - all.b[1] < 28) break; e = t; each = ph.map(i => bounds(label(c, row, i, real, { e }), true)); all = unite(each); } if (c.spr === 2 && row.base === 'die') ph.forEach((i, n) => out[i] = layout(c, each[n])); else if (BASE[row.base].obj && all.b[2] - all.b[0] < 23 && all.b[3] - all.b[1] < 21) { const b = { x: Math.max(0, Math.min(24, Math.round((all.b[0] + all.b[2] + 7) / 4 - 6) * 2)), y: Math.max(0, Math.min(21, Math.round((all.b[1] + all.b[3] + 1) / 2 - 10.5))), n: 1, r: 1 }; ph.forEach(i => out[i] = b); } else { const b = layout(c, all); b.e = e; ph.forEach(i => out[i] = b); } }
  lay.set(id, out); return out;
}
function label(c, row, i8, real, map) { // Material, Teil und Licht je Punkt, 42 x 42
  if (real) { const o = REAL(c, row.base, i8, GN, map); o.real = true; return o; }
  setSize(c); const f = phasesOf(row.base, c.phases).indexOf(i8), o = enlarge(frameBuf(c, { ...row, dir: 'R' }, f), GN, 0); detail(o, { ...o, m: new Uint8Array(S * S), p: new Uint8Array(S * S) }, c, row); lightUp(o, c, row); return o;
}
// Multicolor+: Doppelpunkte aus plus.js ins Feld setzen, alle Sprites teilen sich dieselben drei Farben
function plusBild(c, row, i8, box) {
  const Fd = field(c), big = bigC64(c), z = api.PLUS.zeichne(c, row.base, i8, box, big), n = Fd.w * Fd.h, out = new Int8Array(n).fill(-1), mask = new Uint8Array(n), b = box ? { x: box.x, y: box.y, n: box.n, r: box.r } : null;
  for (let y = 0; y < z.H; y++) for (let x = 0; x < z.W; x++) { const v = z.out[y * z.W + x], X = x * 2; if (v < 0 || b && (X < b.x || X >= b.x + b.n * 24 || y < b.y || y >= b.y + b.r * 21)) continue; const i = y * Fd.w + X; out[i] = out[i + 1] = v; mask[i] = mask[i + 1] = 1; }
  if (flipped(row, i8)) { if (b) b.x = Fd.w - b.x - b.n * 24; for (const q of [out, mask]) for (let y = 0; y < Fd.h; y++) q.subarray(y * Fd.w, y * Fd.w + Fd.w).reverse(); }
  const r = { out, mask, F: Fd }; if (b) r.box = b; return r;
}
function plainBig(c, row, i8, real) {
  if (istPlus(c) && !row.fx && !BASE[row.base].obj) return plusBild(c, row, i8, boxesOf(c, row, real)[i8]);
  const F = field(c), n = F.w * F.h, box = boxesOf(c, row, real)[i8], out = new Int8Array(n).fill(-1), mask = new Uint8Array(n); let px, mk, W = GN, dx = F.ox, dy = 0;
  if (row.fx) { if (c.spr === 2) { W = 20; dx = 14; dy = 22; } ({ px, mk } = FXD(c, row.fx, i8, W)); if (c.mode === 'multi' && c.spr === 4) { const q = px.slice(), g = mk.slice(); for (let y = 0; y < W; y++) for (let x = -1; x < W; x += 2) { const i = y * W, v = x < 0 ? q[i] : q[i + x]; for (const X of [x, x + 1]) if (X >= 0 && X < W) { px[i + X] = v; mk[i + X] = x < 0 ? g[i] : g[i + x]; } } } }
  else { const o = label(c, row, i8, real, box.xm || box.ym || box.e ? box : null); if (c.mode === 'multi') px = multiBig(o, c); else { px = finish(o, { ...c, mode: c.mode === 'hires' ? 'bit' : 'hdither' }).px.map(v => v ? 0 : -1); } mk = o.m; }
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const X = x + dx, Y = y + dy; if (X < box.x || X >= box.x + box.n * 24 || Y < box.y || Y >= box.y + box.r * 21) continue; const i = Y * F.w + X, j = y * W + x; out[i] = px[j]; mask[i] = mk[j] ? 1 : 0; }
  if (c.mode === 'multi') for (let i = 0; i < n; i += 2) if (out[i] !== out[i + 1]) { const v = Math.max(out[i], out[i + 1]); out[i] = out[i + 1] = v; }
  if (istBw(c)) bwNach(c, out, mask, F, box);
  let b = { x: box.x, y: box.y, n: box.n, r: box.r }; if (row.dir === 'L' !== flipped(row, i8)) { b.x = F.w - box.x - box.n * 24; for (const q of [out, mask]) for (let y = 0; y < F.h; y++) q.subarray(y * F.w, y * F.w + F.w).reverse(); }
  return { out, mask, F, box: b };
}
const huesNear = (a, b) => { const p = lab(a), q = lab(b), k = Math.hypot(p[1], p[2]), l = Math.hypot(q[1], q[2]); return k < .035 && l < .035 || k > .03 && l > .03 && (p[1] * q[1] + p[2] * q[2]) / (k * l) > .72; };
function multiBig(o, c) { // Multicolor in 42 Zeilen: Licht und Schatten, auf Wunsch gerastert
  const { N, m, p, f, v } = o, out = new Int8Array(N * N).fill(-1), sl = mcSlots(c), col = (istBw(c) ? [0, 1, 1] : mcColors(c)).map(i => c64[i]), rel = huesNear(col[1], col[2]), dit = c.mcDither;
  const eye = k => m[k] === M.DARK || m[k] === M.IRIS || m[k] === M.RED || m[k] === M.FX;
  for (let y = 0; y < N; y++) for (let x = -1; x < N; x += 2) { // Paare liegen im Feld auf geraden Spalten, das Bild beginnt dort in Spalte 3
    const i = x < 0 ? -1 : y * N + x, e = x + 1 < N ? y * N + x + 1 : -1, a = i >= 0 && m[i], b = e >= 0 && m[e]; let j = -1;
    if (a && b) j = eye(i) && !eye(e) ? i : eye(e) && !eye(i) ? e : p[i] > p[e] ? i : p[e] > p[i] ? e : v[i] < v[e] ? i : e; else if (b) j = e; else if (a && !(x > 0 && m[i - 1])) j = i; if (j < 0) continue;
    const M0 = m[j], s = sl[M0]; let r = s, q = v[j] - (f[j] ? .35 : 0) + (c.look === 'real' ? .55 : 0); const hard = M0 >= 9 && M0 <= 12 || M0 === M.IRIS;
    if (!hard) {
      const X = j % N, up = [X > 1 ? j - 2 : -1, X < N - 2 ? j + 2 : -1, ...(p[j] === P.FLEG || p[j] === P.FARM ? [j - N, j + N] : [])].some(k => k >= 0 && k < N * N && p[k] > p[j] && sl[m[k]] === s), dark = s === 2 ? rel ? 1 : 0 : 0, face = M0 === M.SKIN && p[j] === P.HEAD, chk = (y + (x + 3 >> 1)) % 2;
      if (f[j] && M0 === M.SKIN && v[j] > -1.6) q = Math.max(q, -1); // hintere Arme und Beine bleiben hautfarben, nur die Kante wird dunkel
      if (up) q = Math.min(q, -1.3);
      if (up && s === 0 && p[j] === P.FLEG) continue; // dunkle Beine: schmale Luecke trennt hinten von vorn
      if (s > 0) { if (q < (face ? -1.55 : -1.2)) r = dark; else if (dit && !face && q < -.4 && chk) r = dark; else if (s === 1 && !face) { if (rel && q > (dit ? 1.25 : 1)) r = 2; else if (dit && q > .55 && chk && (rel || M0 !== M.SKIN)) r = 2; } }
      else if (dit && huesNear(col[0], col[1]) && M0 !== M.SHOES && q > .6 && chk) r = 1;
    }
    if (i >= 0) out[i] = r; if (e >= 0) out[e] = r;
  }
  // Aufraeumen: einzelne Doppelpunkte passen sich der Umgebung an, einzeilige Haarspitzen fallen weg; Augen bleiben
  if (!dit) { const q = out.slice(), at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : q[y * N + x]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x += 1 + x % 2) { // rechter Punkt jedes Paares liegt auf geraden Bildspalten
    const j = y * N + x, v0 = q[j]; if (v0 < 0) continue; const set = v => { out[j] = v; if (x > 0) out[j - 1] = v; }, l = at(x - 2, y), r = at(x + 2, y), t = at(x, y - 1), b = at(x, y + 1), nb = [l, r, t, b];
    if (m[j] === M.HAIR && (t < 0 && b < 0 || nb.filter(z => z < 0).length > 2)) { set(-1); continue; } if (nb.includes(v0) || eye(j) || m[j] === M.FX || p[j] === P.WEAPON) continue; const cnt = [-1, 0, 1, 2].map(v => nb.filter(z => z === v).length), k = cnt.indexOf(Math.max(...cnt)); if (cnt[k] >= 3) set(k - 1); else if (cnt[k] === 2 && k) set(k - 1);
  } }
  return out;
}
function raw(c, row, f, edits) {
  const q0 = plain(c, row, f), F = q0.F, n = F.w * F.h, out = q0.out.slice(), mask = q0.mask.slice();
  const e = edits && edits[editKey(c, row.id, f)], on = isMono(c) ? 1 : 0;
  const B = q0.box, free = i => !B || i % F.w >= B.x && i % F.w < B.x + B.n * 24 && (i / F.w | 0) >= B.y && (i / F.w | 0) < B.y + B.r * 21; // ausserhalb der Sprites laesst sich nichts malen
  if (e) { const q = outColors(c).length; for (const i in e) if (+i < n && free(+i)) { out[i] = e[i] === 3 && c.mode === 'multi' ? 1 : Math.min(e[i], q - 1); mask[i] = out[i] === on ? 1 : 0; } }
  return { out, mask, F };
}
function frame(c, row, f, edits) { const { out } = raw(c, row, f, edits); if (isMono(c) && c.shadow) for (let i = 0; i < out.length; i++) if (!out[i]) out[i] = -1; return out; }
// Gefuellter Schatten: Umriss der Figur, Loecher geschlossen, auf Wunsch rundum 1 Pixel groesser
function shadow(c, row, f, edits) {
  const { mask, F } = raw(c, row, f, edits), { w, h } = F, out = new Int8Array(w * h).fill(0), q = [];
  const go = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; if (mask[i] || out[i] < 0) return; out[i] = -1; q.push([x, y]); };
  for (let x = 0; x < w; x++) { go(x, 0); go(x, h - 1); } for (let y = 0; y < h; y++) { go(0, y); go(w - 1, y); }
  while (q.length) { const [x, y] = q.pop(); go(x + 1, y); go(x - 1, y); go(x, y + 1); go(x, y - 1); }
  if (c.rim) { const s = out.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (s[y * w + x] < 0 && (x && !s[y * w + x - 1] || x < w - 1 && !s[y * w + x + 1] || y && !s[y * w - w + x] || y < h - 1 && !s[y * w + w + x])) out[y * w + x] = 0; }
  return out;
}
const hasShadow = c => !!c.shadow && canShadow(c);
const shadowColor = c => isC64(c) ? c64[c.shadowColor] : '#000000';
function sheet(c, edits, shade) {
  const rows = rowsFor(c), F = field(c), w = c.phases * F.w, h = rows.length * F.h, d = new Int8Array(w * h).fill(-1);
  rows.forEach((r, ry) => { for (let f = 0; f < c.phases; f++) { const p = (shade ? shadow : frame)(c, r, f, edits); for (let y = 0; y < F.h; y++) d.set(p.subarray(y * F.w, y * F.w + F.w), (ry * F.h + y) * w + f * F.w); } });
  return { w, h, data: d, colors: shade ? [shadowColor(c)] : outColors(c) };
}

/* ---------- C64-Spritedaten: 64 Byte je Bild, 24 x 21 ---------- */
// Byte 64: Bit 7 = Multicolor, Bits 0-3 = Farbe (wie SpritePad)
function spriteBytes(c, px, col) {
  const o = new Uint8Array(64), F = field(c), dx = isC64(c) ? 0 : 24 - F.w >> 1, dy = 21 - F.h, multi = c.mode === 'multi', on = v => v >= 0 && !(isMono(c) && v === 0);
  for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x += multi ? 2 : 1) { const v = px[y * F.w + x], X = x + dx, i = (y + dy) * 3 + (X >> 3); if (multi) { if (v >= 0) o[i] |= v + 1 << 6 - (X & 7); } else if (on(v)) o[i] |= 128 >> (X & 7); }
  o[63] = (multi ? 128 : 0) | col; return o;
}
// Ein Bild besteht aus 1, 2 oder 4 Sprites. table[..].parts[k][f] = Spritenummer von Teil k in Phase f, gelesen von links nach rechts, dann von oben nach unten
const TEILE = { 1: [['', '']], '1x2': [['oben', 'top'], ['unten', 'bottom']], '2x1': [['links', 'left'], ['rechts', 'right']], '2x2': [['oben links', 'top left'], ['oben rechts', 'top right'], ['unten links', 'bottom left'], ['unten rechts', 'bottom right']] };
function cut(px, F, b, k) { // ein 24 x 21 grosses Stueck aus dem Feld
  const o = new Int8Array(504).fill(-1), x0 = b.x + k % b.n * 24, y0 = b.y + (k / b.n | 0) * 21; for (let y = 0; y < 21; y++) for (let x = 0; x < 24; x++) if (x0 + x < F.w && y0 + y < F.h) o[y * 24 + x] = px[(y0 + y) * F.w + x0 + x]; return o;
}
function sprites(c, edits, dedupe) {
  const main = c.mode === 'multi' ? mcColors(c)[1] : isC64(c) ? c.hiresColor : 1, sc = isC64(c) ? c.shadowColor : 0, front = [], back = [], use = [], seen = new Map(), sh = hasShadow(c), big = bigC64(c), F = field(c), one = { ...c, spr: 1 }; let total = 0;
  const table = rowsFor(c).map(r => {
    const boxes = [], parts = [];
    for (let f = 0; f < c.phases; f++) {
      const p = frame(c, r, f, edits), q = sh ? shadow(c, r, f, edits) : null, b = big ? plain(c, r, f).box : { x: 0, y: 0, n: 1, r: 1 }; boxes.push(b);
      for (let k = 0; k < b.n * b.r; k++) {
        total++; const get = z => big ? cut(z, F, b, k) : z, a = spriteBytes(one, get(p), main), z = sh ? spriteBytes({ ...one, mode: isC64(c) ? 'hires' : 'bit' }, isC64(c) ? get(q) : q.map(v => v + 1), sc) : null, key = a.join() + (z ? z.join() : ''), l = parts[k] || (parts[k] = []);
        if (dedupe && seen.has(key)) { l.push(seen.get(key)); use[seen.get(key)].more++; continue; } const n = front.length; seen.set(key, n); front.push(a); if (z) back.push(z); use.push({ row: r, f, k, b, more: 0 }); l.push(n);
      }
    }
    return { row: r, idx: parts[0], parts, boxes };
  });
  const join = l => { const o = new Uint8Array(l.length * 64); l.forEach((q, i) => o.set(q, i * 64)); return o; };
  return { count: front.length, total, table, use, front: join(front), back: sh ? join(back) : null, color: main, shadow: sc };
}
const teil = u => TEILE[u.b.n * u.b.r === 1 ? 1 : u.b.n + 'x' + u.b.r][u.k];
const ascii = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const EN_FARBE = ['black', 'white', 'red', 'cyan', 'purple', 'green', 'blue', 'yellow', 'orange', 'brown', 'light red', 'dark grey', 'grey', 'light green', 'light blue', 'light grey'];
// ACME-Quelltext: lauffaehige Vorschau, Tabellen und Sprites, jede Erklaerung deutsch und englisch
function asm(c, edits, opt) {
  const sp = sprites(c, edits, opt.dedupe), t = opt.t || (x => x), en = opt.en || (x => x), n = (/^\d/.test(ascii(opt.name)) ? 'f_' : '') + (ascii(opt.name) || 'figur'), hx = v => '$' + v.toString(16).padStart(2, '0'), L = [], mc = c.mode === 'multi' ? mcColors(c) : null, big = bigC64(c), wide = sp.count > 256, w = wide ? 2 : 1, ph = c.phases, rows = sp.table, N = rows.length, sh = !!sp.back, F = field(c), maxT = Math.max(...rows.map(r => r.parts.length));
  const say = (de, e) => { for (const q of [].concat(de)) L.push('; DE: ' + q); for (const q of [].concat(e)) L.push('; EN: ' + q); }, head = (de, e) => L.push('', '; ' + '='.repeat(74), '; ' + de + '  /  ' + e, '; ' + '='.repeat(74)), op = (code, de, e) => L.push('  ' + (de ? code.padEnd(30) + '; ' + de + (e ? ' / ' + e : '') : code)), lab = l => L.push(l + ':'), plainTxt = q => q.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
  const rl = r => `${n}_${ascii(t(r.row.name))}`, col = i => `${C64_NAMES[i]} / ${EN_FARBE[i]}`, once = r => BASE[r.row.base].once, ticks = r => { const B = BASE[r.row.base]; return Math.max(1, Math.min(255, Math.round(50 * (once(r) ? 1 : .8 / B.fps) / playOf(r.row.base, ph).length))); };
  L.push('; ' + '='.repeat(74), `; ${plainTxt(opt.name)} - Sprite Forge`, '; ' + '='.repeat(74));
  say([`${sp.count} Sprites, ${N} Bewegungen mit je ${ph} Phasen, Modus: ${MODES[c.mode]}${c.plus && c.mode === 'multi' ? c.bw ? ' B/W' : '+' : ''}${c.mode === 'multi' && (big || c.plus) && c.mcDither ? ' mit Dithering' : ''}`, ...(big ? [`Jedes Bild besteht aus ${maxT > 2 ? 'bis zu 4 Sprites' : '2 Sprites'}: aufrecht uebereinander, beim Kriechen und Liegen nebeneinander.`] : ['Jedes Bild ist ein Sprite.'])], [`${sp.count} sprites, ${N} movements with ${ph} phases each, mode: ${en(MODES[c.mode])}${c.plus && c.mode === 'multi' ? c.bw ? ' B/W' : '+' : ''}${c.mode === 'multi' && (big || c.plus) && c.mcDither ? ' with dithering' : ''}`, ...(big ? [`Each frame uses ${maxT > 2 ? 'up to 4 sprites' : '2 sprites'}: stacked when upright, side by side when crawling or lying.`] : ['Each frame is one sprite.'])]);
  if (ph === 3) say(['Abspielen: 1-2-3-2, Bild 2 wird zweimal gezeigt und nur einmal gespeichert.', 'Nur vorwaerts (1-2-3) laufen Sterben, Fallen, Rolle, Wurfobjekt und Explosionen.'], ['Playback: 1-2-3-2, frame 2 is shown twice but stored once.', 'Dying, falling, rolling, thrown objects and explosions only run forward (1-2-3).']);
  L.push(';'); say(['Uebersetzen und starten:', '  acme -f cbm -o figur.prg diese_datei.asm', '  x64sc figur.prg', 'Die Vorschau zeigt alle Bewegungen. Joystick in Port 2: links/rechts = Bewegung, Feuer = Pause.'], ['Assemble and run:', '  acme -f cbm -o figure.prg this_file.asm', '  x64sc figure.prg', 'The preview shows every movement. Joystick in port 2: left/right = movement, fire = pause.']);
  L.push(';'); say(['Im eigenen Spiel: DEMO = 0 setzen und die Datei mit !source an einer durch 64 teilbaren Adresse einbinden.', 'Dann bleiben nur Farben, Tabellen und Spritedaten uebrig.'], ['In your own game: set DEMO = 0 and !source this file at an address divisible by 64.', 'Only colours, tables and sprite data remain.']);
  L.push('', '!ifndef DEMO { DEMO = 1 }'.padEnd(32) + '; 1 = Vorschau / preview, 0 = nur Daten / data only');
  head('Konstanten', 'Constants');
  const K = (name, v, de, e) => L.push(`${n}_${name} = ${v}`.padEnd(32) + `; ${de} / ${e}`);
  K('phases', ph, 'Bilder je Bewegung', 'frames per movement'); K('moves', N, 'Anzahl der Bewegungen', 'number of movements'); K('count', sp.count, 'Anzahl der Sprites', 'number of sprites'); K('parts', maxT, 'hoechstens so viele Sprites je Bild', 'maximum sprites per frame'); K('multicolor', mc ? 1 : 0, '1 = Multicolor, Register $d01c', '1 = multicolour, register $d01c'); K('color', sp.color, `Spritefarbe $d027-$d02e: ${C64_NAMES[sp.color]}`, `sprite colour: ${EN_FARBE[sp.color]}`); 
  if (mc) { K('mc1', mc[0], `gemeinsame Farbe 1, $d025: ${C64_NAMES[mc[0]]}`, `shared colour 1: ${EN_FARBE[mc[0]]}`); if (mc.length > 2) K('mc2', mc[2], `gemeinsame Farbe 2, $d026: ${C64_NAMES[mc[2]]}`, `shared colour 2: ${EN_FARBE[mc[2]]}`); } if (sh) K('shadow_color', sp.shadow, `Farbe des Schattens: ${C64_NAMES[sp.shadow]}`, `shadow colour: ${EN_FARBE[sp.shadow]}`);
  const oS = big ? 3 * ph : 0; // Tabellen vor den Spritenummern
  L.push('', '!if DEMO {'); head('Vorschau', 'Preview');
  say(['Speicher: Programm ab $0801, zwei Bildpuffer zu je 8 Sprites ab $0c00, Tabellen und Daten ab $1000.', 'Der VIC sieht nur 16 KB auf einmal. Darum kopiert die Vorschau jedes Bild in den unsichtbaren Puffer', 'und schaltet dann um. So darf die Figur groesser als eine VIC-Bank sein, auch in deinem Spiel.'], ['Memory: code from $0801, two frame buffers of 8 sprites each from $0c00, tables and data from $1000.', 'The VIC only sees 16 KB at a time. The preview therefore copies each frame into the hidden buffer', 'and then swaps. That way the figure may be larger than one VIC bank, in your game as well.']);
  const Z = (name, v, de, e) => L.push(`${name} = ${v}`.padEnd(32) + `; ${de} / ${e}`);
  Z('demo_ptr', '$f7', 'Zeiger auf die Tabelle der Bewegung', 'pointer to the movement table'); Z('demo_src', '$f9', 'Quelle beim Kopieren', 'copy source'); Z('demo_dst', '$fb', 'Ziel beim Kopieren', 'copy target'); Z('demo_tmp', '$fd', 'Zwischenwert', 'scratch'); Z('demo_part', '$fe', 'aktueller Teil des Bildes', 'current part of the frame');
  Z('demo_move', '$02', 'Nummer der Bewegung', 'movement number'); Z('demo_phase', '$03', 'Phase 0 bis phases-1', 'phase 0 to phases-1'); Z('demo_buf', '$04', 'sichtbarer Puffer 0 oder 1', 'visible buffer 0 or 1'); Z('demo_tick', '$05', 'Bildwechsel bis zur naechsten Phase', 'video frames until next phase'); Z('demo_joy', '$06', 'letzter Joystickwert', 'last joystick value'); Z('demo_pause', '$07', 'ungleich 0 = Pause', 'non-zero = paused'); Z('demo_x', '$08', 'linker Rand des Bildes im Feld', 'left edge of the frame in its cell'); Z('demo_y', '$09', 'oberer Rand', 'top edge'); Z('demo_lay', '$0a', 'Anordnung 0 bis 3', 'layout 0 to 3'); Z('demo_num', '$0b', 'Anzahl der Teile', 'number of parts'); Z('demo_bufs', '$0c00', 'Puffer: 16 Sprites, Zeiger $30 bis $3f', 'buffers: 16 sprites, pointers $30 to $3f'); Z('demo_posx', 160, 'Bildschirmposition des Feldes', 'screen position of the cell'); Z('demo_posy', 120, 'dito, senkrecht', 'same, vertical');
  if (ph === 3) Z('demo_step', '$0c', 'Schritt in der Abspielfolge', 'step in the playback order');
  L.push('', '* = $0801'); op('!word demo_basic', 'BASIC-Zeile: 10 SYS 2061', 'BASIC line'); op('!word 10'); op('!byte $9e'); op('!text "2061"'); op('!byte 0'); lab('demo_basic'); op('!word 0');
  L.push('', '; ----- Start / start -----'); lab('demo_start');
  op('sei', 'keine Interrupts, wir warten selbst auf den Rasterstrahl', 'no interrupts, we poll the raster beam'); op('lda #$35'); op('sta $01', 'BASIC und KERNAL aus: RAM bis $cfff frei, $d000 bleibt I/O', 'BASIC and KERNAL off'); op('lda #$7f'); op('sta $dc0d', 'Timer-Interrupts der CIAs abschalten', 'disable CIA timer interrupts'); op('sta $dd0d'); op('lda $dc0d'); op('lda $dd0d'); op('lda #$1b'); op('sta $d011', 'Textmodus, Bild an', 'text mode, screen on'); op('lda #$c8'); op('sta $d016'); op('lda #$15'); op('sta $d018', 'Bildschirm $0400, Zeichensatz-ROM', 'screen $0400, character ROM'); op('lda #$03'); op('sta $dd00', 'VIC-Bank 0 ($0000-$3fff)', 'VIC bank 0');
  op(`lda #${sp.color === 11 || sh && sp.shadow === 11 ? 12 : 11}`); op('sta $d020', 'Rahmen', 'border'); op('sta $d021', 'Hintergrund', 'background');
  op('ldx #0'); lab('demo_clear'); op('lda #$20', 'Bildschirm loeschen', 'clear the screen'); for (const a of ['$0400', '$0500', '$0600', '$06e8']) op(`sta ${a},x`); op('lda #1'); for (const a of ['$d800', '$d900', '$da00', '$dae8']) op(`sta ${a},x`); op('inx'); op('bne demo_clear');
  op('lda #0'); op('sta $d010', 'alle X-Positionen unter 256', 'all x positions below 256'); op('sta $d017', 'keine doppelte Hoehe', 'no double height'); op('sta $d01d', 'keine doppelte Breite', 'no double width'); op('sta $d01b', 'Sprites vor dem Text', 'sprites in front of text'); op(`lda #${mc ? '%00001111' : 0}`); op('sta $d01c', 'Multicolor fuer Sprite 0-3 oder Hires', 'multicolour for sprites 0-3 or hires'); if (mc) { op(`lda #${n}_mc1`); op('sta $d025', 'gemeinsame Farbe 1', 'shared colour 1'); if (mc.length > 2) { op(`lda #${n}_mc2`); op('sta $d026', 'gemeinsame Farbe 2', 'shared colour 2'); } else say('$d026 (gemeinsame Farbe 2) benutzen diese Sprites nicht, sie bleibt frei.', '$d026 (shared colour 2) is not used by these sprites and stays free.'); }
  op('ldx #3'); lab('demo_colors'); op(`lda #${n}_color`); op('sta $d027,x', 'Figur: Sprite 0 bis 3', 'figure: sprites 0 to 3'); if (sh) { op(`lda #${n}_shadow_color`); op('sta $d02b,x', 'Schatten: Sprite 4 bis 7, liegt dahinter', 'shadow: sprites 4 to 7, behind'); } op('dex'); op('bpl demo_colors');
  op('lda #0'); for (const v of [...(ph === 3 ? ['step'] : []), 'move', 'phase', 'buf', 'pause', ...(big ? [] : ['x', 'y', 'lay'])]) op('sta demo_' + v); op('lda #$ff'); op('sta demo_joy');
  op('jsr demo_name', 'Name der Bewegung anzeigen', 'print the movement name'); op('jsr demo_build', 'erstes Bild in den Puffer', 'first frame into the buffer'); op('jsr demo_sync'); op('jsr demo_show'); op('jsr demo_speed');
  L.push('', '; ----- Hauptschleife, einmal je Bildwechsel / main loop, once per video frame -----'); lab('demo_loop'); op('jsr demo_sync'); op('jsr demo_input', 'Joystick lesen', 'read the joystick'); op('lda demo_pause'); op('bne demo_loop'); op('dec demo_tick'); op('bne demo_loop', 'Phase noch nicht vorbei', 'phase not finished yet'); if (ph === 3) { op('inc demo_step', 'naechster Schritt', 'next step'); op('lda demo_step'); op('ldx demo_move'); op(`cmp ${n}_steps,x`, '4 Schritte (1-2-3-2) oder 3 (1-2-3)', '4 steps or 3 steps'); op('bcc demo_next'); op('lda #0', 'von vorn', 'start over'); lab('demo_next'); op('sta demo_step'); op('tax'); op(`lda ${n}_order,x`, 'welches Bild gehoert zu diesem Schritt?', 'which frame belongs to this step?'); op('sta demo_phase'); } else { op('ldx demo_phase', 'naechste Phase', 'next phase'); op('inx'); op(`cpx #${n}_phases`); op('bcc demo_next'); op('ldx #0', 'von vorn', 'start over'); lab('demo_next'); op('stx demo_phase'); } lab('demo_new'); op('jsr demo_build'); op('jsr demo_sync'); op('jsr demo_show'); op('jsr demo_speed'); op('jmp demo_loop');
  L.push('', '; ----- Warten bis der Strahl unter dem Bild ist / wait until the beam is below the picture -----'); lab('demo_sync'); op('lda $d012'); op('cmp #251'); op('beq demo_sync', 'noch die alte Zeile 251 abwarten', 'leave the previous line 251 first'); lab('demo_wait'); op('lda $d012'); op('cmp #251'); op('bne demo_wait'); op('rts');
  L.push('', '; ----- Tempo der Bewegung / speed of the movement -----'); lab('demo_speed'); op('ldx demo_move'); op(`lda ${n}_speed,x`); op('sta demo_tick'); op('rts');
  L.push('', '; ----- Joystick in Port 2 / joystick in port 2 -----'); lab('demo_input'); op('lda $dc00'); op('and #%00011100', 'nur links, rechts, Feuer (0 = gedrueckt)', 'left, right, fire only (0 = pressed)'); op('cmp demo_joy'); op('beq demo_same', 'nichts Neues', 'nothing new'); op('sta demo_joy'); op('tax'); op('and #%00000100'); op('beq demo_left'); op('txa'); op('and #%00001000'); op('beq demo_right'); op('txa'); op('and #%00010000'); op('bne demo_same'); op('lda demo_pause', 'Feuer: Pause umschalten', 'fire: toggle pause'); op('eor #1'); op('sta demo_pause'); lab('demo_same'); op('rts');
  lab('demo_left'); op('ldx demo_move'); op('bne demo_dec'); op(`ldx #${n}_moves`); lab('demo_dec'); op('dex'); op('jmp demo_set'); lab('demo_right'); op('ldx demo_move'); op('inx'); op(`cpx #${n}_moves`); op('bcc demo_set'); op('ldx #0'); lab('demo_set'); op('stx demo_move'); op('lda #0'); op('sta demo_phase'); if (ph === 3) op('sta demo_step'); op('jsr demo_name'); op('pla', 'Ruecksprung verwerfen und gleich neu aufbauen', 'drop the return address and rebuild at once'); op('pla'); op('jmp demo_new');
  L.push('', '; ----- Name in die oberste Zeile schreiben / print the name in the top line -----'); lab('demo_name'); op('ldx demo_move'); op('lda demo_names_lo,x'); op('sta demo_src'); op('lda demo_names_hi,x'); op('sta demo_src+1'); op('ldy #39'); lab('demo_char'); op('lda (demo_src),y'); op('sta $0400,y'); op('dey'); op('bpl demo_char'); op('rts');
  L.push('', '; ----- Aktuelles Bild in den unsichtbaren Puffer kopieren / copy the current frame into the hidden buffer -----'); lab('demo_build'); op('ldx demo_move'); op(`lda ${n}_table_lo,x`); op('sta demo_ptr'); op(`lda ${n}_table_hi,x`); op('sta demo_ptr+1');
  if (big) { op('ldy demo_phase'); op('lda (demo_ptr),y', 'Lage des Bildes: X, Y und Anordnung', 'position of the frame: x, y and layout'); op('sta demo_x'); op('tya'); op('clc'); op(`adc #${n}_phases`); op('tay'); op('lda (demo_ptr),y'); op('sta demo_y'); op('tya'); op('clc'); op(`adc #${n}_phases`); op('tay'); op('lda (demo_ptr),y'); op('sta demo_lay'); op('tax'); op('lda demo_count,x'); op('sta demo_num'); } else { op('lda #1'); op('sta demo_num'); }
  op('ldx #0'); lab('demo_each'); op('stx demo_part'); op('lda demo_phase'); if (wide) op('asl', 'Nummern sind zwei Byte gross', 'numbers are two bytes each'); op('clc'); op('adc demo_first,x', 'Tabelle dieses Teils', 'table of this part'); op('tay'); op('lda #0'); op('sta demo_src'); op('sta demo_tmp'); op('lda (demo_ptr),y', 'Spritenummer, niedriges Byte', 'sprite number, low byte'); op('sta demo_src+1'); if (wide) { op('iny'); op('lda (demo_ptr),y', 'hohes Byte', 'high byte'); op('sta demo_tmp'); }
  op('lsr demo_tmp', 'Nummer * 64 = (Nummer * 256) / 4', 'number * 64 = (number * 256) / 4'); op('ror demo_src+1'); op('ror demo_src'); op('lsr demo_tmp'); op('ror demo_src+1'); op('ror demo_src'); op('clc'); op('lda demo_src'); op(`adc #<${n}_sprites`); op('sta demo_src'); op('lda demo_src+1'); op(`adc #>${n}_sprites`); op('sta demo_src+1');
  op('lda demo_offs,x', 'Ziel: Teil * 64 im unsichtbaren Puffer', 'target: part * 64 in the hidden buffer'); op('sta demo_dst'); op('lda demo_buf'); op('eor #1'); op('asl', 'Puffer sind 512 Byte gross', 'buffers are 512 bytes each'); op('clc'); op('adc #>demo_bufs'); op('sta demo_dst+1'); op('jsr demo_copy');
  if (sh) { op('clc', 'gleicher Sprite aus den Schattendaten, 256 Byte weiter hinten', 'same sprite from the shadow data, 256 bytes further'); op('lda demo_src'); op(`adc #<(${n}_shadow - ${n}_sprites)`); op('sta demo_src'); op('lda demo_src+1'); op(`adc #>(${n}_shadow - ${n}_sprites)`); op('sta demo_src+1'); op('inc demo_dst+1'); op('jsr demo_copy'); }
  op('ldx demo_part'); op('inx'); op('cpx demo_num'); op('bcc demo_each'); op('rts'); lab('demo_copy'); op('ldy #63'); lab('demo_byte'); op('lda (demo_src),y'); op('sta (demo_dst),y'); op('dey'); op('bpl demo_byte'); op('rts');
  L.push('', '; ----- Puffer umschalten und Sprites setzen / swap buffers and place the sprites -----'); lab('demo_show'); op('lda demo_buf'); op('eor #1'); op('sta demo_buf'); op('asl'); op('asl'); op('asl', '8 Zeiger je Puffer', '8 pointers per buffer'); op('clc'); op('adc #demo_bufs/64'); op('ldx #0'); lab('demo_ptrs'); op('sta $07f8,x', 'Spritezeiger', 'sprite pointers'); op('clc'); op('adc #1'); op('inx'); op('cpx #8'); op('bcc demo_ptrs');
  op('lda demo_lay'); op('asl'); op('asl'); op('tax', 'Anordnung * 4', 'layout * 4'); op('ldy #0'); lab('demo_place'); op('lda demo_x'); op('clc'); op('adc demo_ox,x', 'Versatz dieses Teils', 'offset of this part'); op('clc'); op('adc #demo_posx'); op('sta $d000,y'); if (sh) op('sta $d008,y', 'Schatten an gleicher Stelle', 'shadow at the same place'); op('lda demo_y'); op('clc'); op('adc demo_oy,x'); op('clc'); op('adc #demo_posy'); op('sta $d001,y'); if (sh) op('sta $d009,y'); op('inx'); op('iny'); op('iny'); op('cpy #8'); op('bcc demo_place'); op('ldx demo_lay'); op('lda demo_on,x'); op('sta $d015', 'nur benutzte Sprites einschalten', 'enable only the sprites in use'); op('rts');
  L.push('', '; ----- Kleine Tabellen / small tables -----'); say(['Anordnung: 0 = ein Sprite, 1 = zwei uebereinander, 2 = zwei nebeneinander, 3 = vier im Quadrat'], ['Layout: 0 = one sprite, 1 = two stacked, 2 = two side by side, 3 = four in a square']);
  L.push('demo_count: !byte 1,2,2,4', `demo_on:    !byte ${[1, 3, 3, 15].map(v => '%' + (sh ? v * 17 : v).toString(2).padStart(8, '0')).join(',')}`, 'demo_ox:    !byte 0,0,0,0, 0,0,0,0, 0,24,0,0, 0,24,0,24', 'demo_oy:    !byte 0,0,0,0, 0,21,0,0, 0,0,0,0, 0,0,21,21', 'demo_offs:  !byte 0,64,128,192', `demo_first: !byte ${[0, 1, 2, 3].map(k => oS + k * ph * w).join(',')}`);
  op('!if * > $0c00 { !error "Vorschau zu gross / preview too large" }'); L.push('', '* = $1000');
  const nm = r => plainTxt(`${r.row.name} / ${en(r.row.name)}`).toLowerCase().replace(/"/g, '').slice(0, 40).padEnd(40); L.push('demo_names_lo: !byte ' + rows.map((r, i) => '<demo_n' + i).join(','), 'demo_names_hi: !byte ' + rows.map((r, i) => '>demo_n' + i).join(',')); rows.forEach((r, i) => L.push(`demo_n${i}: !scr "${nm(r)}"`)); L.push('} ; DEMO');
  head('Bewegungen', 'Movements'); if (big) say(['Jede Bewegung hat mehrere Zeilen mit je einem Wert je Phase:', '  _x, _y  linke obere Ecke des Bildes in einem Feld von 48 x 42 Punkten, die Figur bleibt so ruhig stehen', '  _lay    Anordnung: 0 = ein Sprite, 1 = zwei uebereinander, 2 = zwei nebeneinander, 3 = vier', '  _s0 ... Spritenummern der Teile, von links nach rechts und von oben nach unten'], ['Each movement has several lines with one value per phase:', '  _x, _y  top left corner of the frame inside a 48 x 42 cell, this keeps the figure steady', '  _lay    layout: 0 = one sprite, 1 = two stacked, 2 = two side by side, 3 = four', '  _s0 ... sprite numbers of the parts, left to right, then top to bottom']); else say('Je Phase eine Spritenummer.', 'One sprite number per phase.');
  say(wide ? ['Mehr als 256 Sprites: Nummern als !word. Bilder in Puffer kopieren wie in der Vorschau.'] : ['Liegen die Sprites in der VIC-Bank, ist der Spritezeiger:', `  lda ${rl(rows[0])}${big ? '_s0' : ''},x : clc : adc #<(${n}_sprites / 64) : sta $07f8`], wide ? ['More than 256 sprites: numbers as !word. Copy frames into buffers as the preview does.'] : ['If the sprites are inside the VIC bank, the sprite pointer is number + sprites / 64, see the line above.']);
  for (const r of rows) { L.push('', `; ${plainTxt(r.row.name)} / ${en(r.row.name)}`); const l = rl(r); if (big) { L.push(l + ':', `${l}_x:   !byte ${r.boxes.map(b => b.x).join(',')}`, `${l}_y:   !byte ${r.boxes.map(b => b.y).join(',')}`, `${l}_lay: !byte ${r.boxes.map(b => b.n * b.r === 1 ? 0 : b.n * b.r === 4 ? 3 : b.r === 2 ? 1 : 2).join(',')}`); r.parts.forEach((p, k) => L.push(`${l}_s${k}:  ${wide ? '!word' : '!byte'} ${p.join(',')}`)); } else L.push(`${l}: ${wide ? '!word' : '!byte'} ${r.idx.join(',')}`); }
  L.push(''); say('Verzeichnis aller Bewegungen, Reihenfolge wie oben: Adresse der Tabelle und Tempo (Bildwechsel je Phase, 50 Hz)', 'Index of all movements in the order above: table address and speed (video frames per phase, 50 Hz)'); const cut8 = (l, f) => { const o = []; for (let i = 0; i < rows.length; i += 6) o.push('  !byte ' + rows.slice(i, i + 6).map(f).join(',')); L.push(l + ':', ...o); }; cut8(n + '_table_lo', r => '<' + rl(r)); cut8(n + '_table_hi', r => '>' + rl(r)); cut8(n + '_speed', ticks);
  if (ph === 3) { L.push(''); say(['Abspielfolge: Schritt -> Bild. _steps nennt die Schritte je Bewegung: 4 = 1-2-3-2, 3 = nur vorwaerts 1-2-3.'], ['Playback order: step -> frame. _steps holds the steps per movement: 4 = 1-2-3-2, 3 = forward only 1-2-3.']); L.push(`${n}_order: !byte 0,1,2,1`); cut8(n + '_steps', r => playOf(r.row.base, 3).length); }
  const data = (label, d, de, e) => { head(de, e); say(['64 Byte je Sprite: 21 Zeilen zu 3 Byte, Byte 64 enthaelt Farbe und Multicolor-Bit wie in SpritePad.'], ['64 bytes per sprite: 21 lines of 3 bytes, byte 64 holds colour and multicolour bit as in SpritePad.']); L.push('!align 63, 0', label + ':'); for (let i = 0; i < d.length; i += 64) { const u = sp.use[i / 64], k = teil(u); L.push(`; ${i / 64}: ${plainTxt(u.row.name)}, Phase ${u.f + 1}${k[0] ? ', ' + k[0] : ''} / ${en(u.row.name)}, phase ${u.f + 1}${k[1] ? ', ' + k[1] : ''}${u.more ? ` (+${u.more}x)` : ''}`); for (let q = 0; q < 63; q += 9) L.push('  !byte ' + Array.from(d.subarray(i + q, i + q + 9), hx).join(',')); L.push('  !byte ' + hx(d[i + 63])); } };
  data(n + '_sprites', sp.front, 'Spritedaten der Figur', 'Sprite data of the figure'); if (sh) { data(n + '_shadow', sp.back, 'Schatten, gleiche Nummern wie die Figur', 'Shadow, same numbers as the figure'); say('Der Schatten braucht die hoeheren Hardware-Sprites (4 bis 7), dann liegt er hinter der Figur.', 'The shadow needs the higher hardware sprites (4 to 7), so it stays behind the figure.'); }
  L.push('', '!if DEMO { !if * > $d000 {', '  !error "Zu viele Sprites fuer die Vorschau: weniger Phasen, gleiche Bilder zusammenfassen oder DEMO = 0 / Too many sprites for the preview: fewer phases, merge equal frames or DEMO = 0"', '} }'); return plainTxt(L.join('\n')).replace(/[^\x00-\x7f]/g, '?') + '\n';
}

/* ---------- PNG (indiziert, mit echter Palette) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = a => { let c = 0xffffffff; for (const v of a) c = CRC[(c ^ v) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };
async function deflate(raw) {
  if (typeof CompressionStream !== 'undefined') try { return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } catch (e) { /* weiter unten unkomprimiert */ }
  const out = [0x78, 1]; let a = 1, b = 0; for (const v of raw) { a = (a + v) % 65521; b = (b + a) % 65521; }
  for (let i = 0; i < raw.length; i += 65535) { const p = raw.subarray(i, i + 65535), n = p.length; out.push(i + 65535 >= raw.length ? 1 : 0, n & 255, n >> 8, ~n & 255, ~n >> 8 & 255); for (const v of p) out.push(v); }
  out.push(b >> 8, b & 255, a >> 8, a & 255); return Uint8Array.from(out);
}
async function png(sh) {
  const n = sh.colors.length, trans = sh.data.includes(-1), pal = sh.colors.map(hex2rgb); if (trans) pal.unshift([0, 0, 0]);
  const off = trans ? 1 : 0, bits = pal.length <= 2 ? 1 : pal.length <= 4 ? 2 : pal.length <= 16 ? 4 : 8, stride = Math.ceil(sh.w * bits / 8), raw = new Uint8Array((stride + 1) * sh.h);
  for (let y = 0; y < sh.h; y++) for (let x = 0; x < sh.w; x++) { const v = sh.data[y * sh.w + x] + off, bp = x * bits; raw[y * (stride + 1) + 1 + (bp >> 3)] |= v << 8 - bits - (bp & 7); }
  const u32 = v => [v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255], parts = [137, 80, 78, 71, 13, 10, 26, 10];
  const chunk = (t, d) => { const body = [...t].map(q => q.charCodeAt(0)).concat(Array.from(d)); parts.push(...u32(d.length)); for (const v of body) parts.push(v); parts.push(...u32(crc(body))); };
  chunk('IHDR', [...u32(sh.w), ...u32(sh.h), bits, 3, 0, 0, 0]); chunk('PLTE', pal.flat()); if (trans) chunk('tRNS', [0]); chunk('IDAT', await deflate(raw)); chunk('IEND', []);
  return Uint8Array.from(parts);
}

function zip(files) { // unkomprimiert, reicht fuer die kleinen Dateien
  const out = [], dir = [], u16 = v => [v & 255, v >> 8 & 255], u32 = v => [...u16(v & 65535), ...u16(v >>> 16)], put = (l, a) => { for (const v of a) l.push(v); };
  for (const [name, data] of files) { const nm = new TextEncoder().encode(name), h = [...u16(20), ...u16(2048), ...u16(0), ...u16(0), ...u16(0x5a21), ...u32(crc(data)), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0)], at = out.length; put(out, [80, 75, 3, 4, ...h, ...nm]); put(out, data); put(dir, [80, 75, 1, 2, ...u16(20), ...h, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(at), ...nm]); }
  const at = out.length; put(out, dir); put(out, [80, 75, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(dir.length), ...u32(at), 0, 0]); return Uint8Array.from(out);
}

/* ---------- Vorlagen ---------- */
const DEF = {
  kind: 'mensch', sex: 'm', size: 'gross', build: 'normal', age: 'erwachsen', brust: 'normal', hair: 'kurz', face: 'normal', hat: 'keine', top: 'kurz', bottom: 'hose', weapon: 'pistole', wurf: 'stein', back: 'keiner', brille: 'keine', schuh: 'schuhe', hand: 'keine', auge: 'braun', ohr: 'normal', schweif: 'keiner', schmuck: 'keiner', bein: 'keine',
  colors: { skin: '#e8b08a', hair: '#5a3a1a', top: '#3a6ad8', bottom: '#3a3a6a', shoes: '#4a2f1c', hat: '#8a5a2a', accent: '#f0c840', weapon: '#8a8a96' },
  mode: 'color', style: '16', outline: true, palette: 'c64', ownPalette: PALETTES.amiga.colors.slice(), hiresColor: 1, mc: [11, 6, 10], mcAuto: true, mcMap: {}, phases: 8, res: 16, depth: 16, look: 'comic', fall: 'ruecken', fix: false, fixed: { 16: 'sweetie-16', 32: 'endesga-32', 64: 'resurrect-64' }, spr: 1, mcDither: false, sheet: 'figur', fxcolor: 'original', fxseed: 7, fight: false, aim: false, blitz: true, klettern: false, bewegen: false, luft: false, waffen: false, szenen: false, tode: false, endboss: false, kulisse: true, schaden: 0, tausch: {}, plus: false, plusRand: true, bw: false, bwc: [0, 1], bwMap: {}, form: 'auto', extras: false, objects: false, shadow: false, rim: false, shadowColor: 0
};
const P_ = (group, name, o, colors) => ({ group, name, o, colors });
const PRESETS = [
  P_('SciFi', 'Weltraumsoldat', { hat: 'helm', top: 'ruestung', weapon: 'gewehr', build: 'muskel' }, { top: '#4a8a4a', bottom: '#4a4a4a', hat: '#4a8a4a', accent: '#75e0d8', shoes: '#333333', hair: '#4a3018' }),
  P_('SciFi', 'Astronautin', { sex: 'w', hat: 'raumhelm', top: 'raumanzug', weapon: 'pistole', back: 'rucksack', hair: 'mittel' }, { top: '#e8e8f0', hat: '#f0f0f0', accent: '#5a7af0', shoes: '#7b7b7b', weapon: '#7b7b7b' }),
  P_('SciFi', 'Cyborg', { face: 'cyborg', hair: 'kurz', top: 'muskelshirt', build: 'muskel', weapon: 'armkanone' }, { top: '#4a4a4a', bottom: '#2e2c9b', accent: '#e04040', hair: '#1c1c20', weapon: '#a0a0a8' }),
  P_('SciFi', 'Raumpilotin', { sex: 'w', hair: 'lang', top: 'anzug', weapon: 'blaster', build: 'schlank' }, { hair: '#b03828', top: '#8e3c97', bottom: '#8e3c97', accent: '#edf171', shoes: '#eeeeee' }),
  P_('SciFi', 'Jetpack-Jäger', { hat: 'helm', top: 'raumanzug', back: 'jetpack', weapon: 'blaster' }, { top: '#813338', hat: '#813338', accent: '#75cec8', shoes: '#b2b2b2' }),
  P_('Abenteuer', 'Schatzsucher', { hat: 'hut', top: 'lang', weapon: 'pistole', face: 'kinnbart', back: 'rucksack' }, { top: '#b2b2b2', bottom: '#5a4a10', hat: '#8e5029', accent: '#553800', hair: '#4a2c10' }),
  P_('Abenteuer', 'Entdeckerin', { sex: 'w', hair: 'zopf', top: 'muskelshirt', bottom: 'kurzhose', weapon: 'pistole' }, { hair: '#5a2f14', top: '#56ac4d', bottom: '#8e5029', accent: '#edf171' }),
  P_('Abenteuer', 'Cowboy', { hat: 'cowboy', top: 'lang', face: 'schnurrbart', weapon: 'pistole' }, { top: '#a83838', bottom: '#2e2c9b', hat: '#8e5029', accent: '#edf171', hair: '#553800' }),
  P_('Abenteuer', 'Pirat', { hat: 'stirnband', brille: 'klappe', top: 'mantel', weapon: 'schwert', hair: 'mittel' }, { top: '#7a2430', bottom: '#4a4a4a', accent: '#d04040', hair: '#2a1a10' }),
  P_('Abenteuer', 'Ninja', { hat: 'kapuze', face: 'maske', top: 'lang', weapon: 'schwert', build: 'schlank' }, { top: '#2e2c9b', bottom: '#2e2c9b', hat: '#2e2c9b', accent: '#706deb', shoes: '#4a4a4a' }),
  P_('Abenteuer', 'Detektiv', { hat: 'hut', top: 'mantel', weapon: 'pistole', face: 'streng' }, { top: '#7b7b7b', bottom: '#2e2c9b', hat: '#7b7b7b', accent: '#813338' }),
  P_('Abenteuer', 'Gentleman', { hat: 'zylinder', top: 'anzug', face: 'schnurrbart', weapon: 'stab' }, { top: '#4a4a4a', bottom: '#4a4a4a', hat: '#4a4a4a', accent: '#c04040', hair: '#7b7b7b', shoes: '#303030' }),
  P_('Fantasy', 'Ritter', { hat: 'ritter', top: 'ruestung', weapon: 'schwert', build: 'muskel' }, { top: '#a8a8b0', bottom: '#7b7b7b', hat: '#b2b2b2', accent: '#c03038', shoes: '#4a4a4a' }),
  P_('Fantasy', 'Zauberer', { hat: 'zauberhut', face: 'vollbart', age: 'alt', bottom: 'robe', top: 'lang', weapon: 'stab' }, { top: '#4a48c8', hat: '#4a48c8', hair: '#e0e0e0', accent: '#edf171', weapon: '#8e5029' }),
  P_('Fantasy', 'Prinzessin', { sex: 'w', hat: 'krone', hair: 'lang', top: 'kurz', bottom: 'kleid', weapon: 'keine' }, { top: '#8e3c97', hair: '#e8d050', hat: '#f0c840', accent: '#75cec8', shoes: '#ffffff' }),
  P_('Fantasy', 'Bogenschützin', { sex: 'w', hat: 'kapuze', hair: 'mittel', top: 'lang', weapon: 'bogen', build: 'schlank', back: 'umhang' }, { top: '#8e5029', bottom: '#553800', hat: '#56ac4d', accent: '#56ac4d', weapon: '#8e5029' }),
  P_('Fantasy', 'Wikinger', { hat: 'wikinger', face: 'vollbart', build: 'maechtig', top: 'muskelshirt', weapon: 'schwert' }, { hair: '#c86428', top: '#8e5029', bottom: '#553800', hat: '#9a9aa2', accent: '#edf171' }),
  P_('Fantasy', 'Barbar', { build: 'maechtig', hair: 'lang', top: 'frei', bottom: 'kurzhose', weapon: 'schwert' }, { hair: '#3a2410', bottom: '#8e5029', accent: '#edf171' }),
  P_('Roboter', 'Kampfroboter', { kind: 'roboter', face: 'visier', build: 'muskel', weapon: 'armkanone' }, { skin: '#9a9aa6', top: '#706deb', bottom: '#706deb', accent: '#ff5040', shoes: '#4a4a4a', weapon: '#6a6a72' }),
  P_('Roboter', 'Blechmann', { kind: 'roboter', face: 'augen', build: 'normal', weapon: 'keine' }, { skin: '#b2b2b2', top: '#b2b2b2', bottom: '#7b7b7b', accent: '#edf171', shoes: '#4a4a4a' }),
  P_('Roboter', 'Schwerer Mech', { kind: 'roboter', face: 'zyklop', build: 'maechtig', weapon: 'blaster' }, { skin: '#c46c2a', top: '#c46c2a', bottom: '#4a4a4a', accent: '#75e0d8', shoes: '#7b7b7b' }),
  P_('Kleine Roboter', 'Kettenbot', { kind: 'minibot', size: 'mittel', face: 'normal', weapon: 'pistole' }, { skin: '#75cec8', accent: '#edf171', shoes: '#4a4a4a', weapon: '#7b7b7b' }),
  P_('Kleine Roboter', 'Winzbot', { kind: 'minibot', size: 'klein', face: 'zyklop', weapon: 'keine' }, { skin: '#edf171', accent: '#ff5040', shoes: '#4a4a4a', weapon: '#7b7b7b' }),
  P_('Kleine Roboter', 'Helferlein', { kind: 'roboter', size: 'klein', face: 'augen', weapon: 'pistole' }, { skin: '#a9ff9f', top: '#56ac4d', bottom: '#4a4a4a', accent: '#ffffff', shoes: '#7b7b7b' }),
  P_('Aliens', 'Grauer', { kind: 'alien', face: 'gross', build: 'schlank', weapon: 'blaster', hair: 'glatze' }, { skin: '#b2b2b2', top: '#7b7b7b', bottom: '#7b7b7b', accent: '#75cec8', shoes: '#4a4a4a' }),
  P_('Aliens', 'Marsianer', { kind: 'alien', face: 'drei', size: 'mittel', weapon: 'pistole', top: 'raumanzug', hair: 'glatze' }, { skin: '#56ac4d', top: '#8e3c97', accent: '#edf171', shoes: '#4a4a4a' }),
  P_('Aliens', 'Tentakler', { kind: 'alien', face: 'tentakel', build: 'muskel', bottom: 'robe', top: 'lang', weapon: 'stab', hair: 'glatze' }, { skin: '#8e3c97', top: '#4a4a4a', accent: '#a9ff9f', shoes: '#4a4a4a' }),
  P_('Aliens', 'Krake', { kind: 'krake', size: 'mittel', face: 'normal', weapon: 'keine' }, { skin: '#c46c71', accent: '#813338' }),
  P_('Goblins', 'Goblin', { kind: 'goblin', size: 'mittel', face: 'grinsen', build: 'schlank', hair: 'glatze', top: 'muskelshirt', bottom: 'kurzhose', weapon: 'schwert' }, { skin: '#6cc05c', top: '#8e5029', bottom: '#553800', accent: '#553800', shoes: '#553800' }),
  P_('Goblins', 'Goblin-Schütze', { kind: 'goblin', size: 'klein', face: 'boese', hair: 'kurz', top: 'lang', weapon: 'bogen' }, { skin: '#56ac4d', top: '#813338', bottom: '#4a4a4a', hair: '#1a1a1a', shoes: '#553800', weapon: '#c8a060' }),
  P_('Goblins', 'Ork', { kind: 'goblin', size: 'gross', face: 'hauer', build: 'maechtig', hair: 'zopf', top: 'ruestung', weapon: 'schwert' }, { skin: '#5a8a3a', top: '#7b7b7b', bottom: '#553800', hair: '#1a1a1a', accent: '#813338' }),
  P_('Monster', 'Höhlenmonster', { kind: 'monster', face: 'zaehne', build: 'maechtig', top: 'frei', bottom: 'keine', weapon: 'keine' }, { skin: '#8e5029', bottom: '#8e5029', shoes: '#553800', hair: '#553800' }),
  P_('Monster', 'Dämon', { kind: 'monster', face: 'hoerner', build: 'muskel', top: 'frei', bottom: 'kurzhose', weapon: 'keine', hair: 'glatze', back: 'umhang' }, { skin: '#c03a34', bottom: '#4a4a4a', shoes: '#4a1a1a', accent: '#5a1c20' }),
  P_('Monster', 'Skelett', { kind: 'skelett', face: 'normal', top: 'frei', bottom: 'rock', weapon: 'schwert', hair: 'glatze' }, { skin: '#eeeeee', bottom: '#8e5029', shoes: '#b2b2b2', accent: '#8e5029' }),
  P_('Monster', 'Zombie', { face: 'zombie', hair: 'kurz', top: 'kurz', bottom: 'hose', weapon: 'keine' }, { skin: '#8ab878', top: '#706a5a', bottom: '#4a4a6a', hair: '#3a3020' }),
  P_('Monster', 'Werwolf', { kind: 'tier', face: 'wolf', build: 'muskel', top: 'frei', bottom: 'kurzhose', weapon: 'keine' }, { skin: '#7b7b7b', hair: '#4a4a4a', bottom: '#2e2c9b', shoes: '#4a4a4a' }),
  P_('Monster', 'Echsenkrieger', { kind: 'tier', face: 'echse', build: 'muskel', top: 'ruestung', bottom: 'rock', weapon: 'stab' }, { skin: '#4a9a5a', top: '#8e5029', bottom: '#553800', accent: '#edf171', shoes: '#2f5a34' }),
  P_('Kleine Monster', 'Schleim', { kind: 'schleim', size: 'mittel', face: 'normal' }, { skin: '#56ac4d', accent: '#a9ff9f' }),
  P_('Kleine Monster', 'Mini-Schleim', { kind: 'schleim', size: 'klein', face: 'boese' }, { skin: '#706deb', accent: '#75cec8' }),
  P_('Kleine Monster', 'Spinne', { kind: 'spinne', size: 'mittel', face: 'normal' }, { skin: '#6a4a8a', accent: '#edf171', shoes: '#7b7b7b' }),
  P_('Kleine Monster', 'Fledermaus', { kind: 'flieger', size: 'mittel', face: 'boese' }, { skin: '#8e3c97', accent: '#813338', shoes: '#8e3c97' }),
  P_('Kleine Monster', 'Augenmonster', { kind: 'auge', size: 'mittel', face: 'normal' }, { skin: '#c46c71', accent: '#56ac4d' }),
  P_('Kleine Monster', 'Pilzwesen', { kind: 'pilz', size: 'mittel', face: 'boese' }, { skin: '#e8d0a0', hat: '#c03a34', shoes: '#8e5029' }),
  P_('Kleine Monster', 'Wurm', { kind: 'wurm', size: 'mittel', face: 'normal' }, { skin: '#c46c71', accent: '#813338', hat: '#edf171' }),
  P_('SciFi', 'Sternenoffizier', { top: 'anzug', hair: 'kurz', weapon: 'pistole' }, { top: '#2e2c9b', bottom: '#4a4a4a', accent: '#edf171', hair: '#8e5029' }),
  P_('SciFi', 'Kopfgeldjägerin', { sex: 'w', hat: 'raumhelm', top: 'ruestung', back: 'umhang', weapon: 'gewehr' }, { top: '#7b7b7b', hat: '#b2b2b2', bottom: '#4a4a4a', accent: '#c46c2a', shoes: '#553800' }),
  P_('SciFi', 'Punk', { hair: 'iro', top: 'muskelshirt', brille: 'sonnen', weapon: 'keine' }, { hair: '#d86a98', top: '#4a4a4a', bottom: '#2e2c9b', accent: '#b2b2b2' }),
  P_('Abenteuer', 'Taucher', { hat: 'raumhelm', top: 'raumanzug', back: 'rucksack', weapon: 'gewehr' }, { top: '#edc83a', hat: '#c46c2a', accent: '#75cec8', shoes: '#4a4a4a' }),
  P_('Abenteuer', 'Höhlenforscherin', { sex: 'w', hat: 'helm', hair: 'zopf', top: 'lang', back: 'rucksack', weapon: 'keine' }, { hat: '#edf171', top: '#c03a34', bottom: '#4a4a4a', accent: '#eeeeee', hair: '#553800' }),
  P_('Abenteuer', 'Opa', { age: 'alt', hat: 'cap', brille: 'brille', top: 'lang', weapon: 'stab' }, { hair: '#eeeeee', hat: '#7b7b7b', top: '#56ac4d', bottom: '#553800', accent: '#edf171', weapon: '#8e5029' }),
  P_('Abenteuer', 'Rotschopf', { age: 'jung', hair: 'kurz', hat: 'cap', top: 'kurz', bottom: 'kurzhose', weapon: 'keine' }, { hair: '#c86428', hat: '#c03a34', top: '#edf171', bottom: '#2e2c9b', accent: '#eeeeee' }),
  P_('Abenteuer', 'Rockerin', { sex: 'w', hair: 'afro', top: 'lang', bottom: 'rock', weapon: 'keine' }, { skin: '#a0683c', hair: '#2a1a14', top: '#8e3c97', bottom: '#4a4a4a', accent: '#edf171' }),
  P_('Berufe', 'Polizist', { hat: 'cap', top: 'lang', weapon: 'pistole' }, { hat: '#2e2c9b', top: '#706deb', bottom: '#2e2c9b', accent: '#edf171', shoes: '#4a4a4a' }),
  P_('Berufe', 'Feuerwehrfrau', { sex: 'w', hat: 'helm', hair: 'mittel', top: 'raumanzug', back: 'rucksack', weapon: 'gewehr' }, { hat: '#edf171', top: '#c03a34', accent: '#edf171', shoes: '#4a4a4a', hair: '#553800' }),
  P_('Berufe', 'Bauarbeiter', { hat: 'helm', top: 'muskelshirt', build: 'muskel', face: 'schnurrbart', weapon: 'keine', wurf: 'messer' }, { hat: '#edf171', top: '#c46c2a', bottom: '#2e2c9b', accent: '#eeeeee', hair: '#553800' }),
  P_('Berufe', 'Köchin', { sex: 'w', hat: 'zylinder', top: 'kurz', bottom: 'kleid', weapon: 'keine', wurf: 'messer' }, { hat: '#eeeeee', top: '#eeeeee', accent: '#c03a34', hair: '#8e5029', shoes: '#4a4a4a' }),
  P_('Berufe', 'Wissenschaftler', { age: 'alt', hair: 'afro', brille: 'brille', top: 'mantel', weapon: 'blaster' }, { hair: '#eeeeee', top: '#eeeeee', bottom: '#4a4a4a', accent: '#56ac4d' }),
  P_('Berufe', 'Soldat', { hat: 'helm', top: 'lang', weapon: 'gewehr', wurf: 'granate', back: 'rucksack' }, { hat: '#56ac4d', top: '#56ac4d', bottom: '#553800', accent: '#553800', shoes: '#4a4a4a' }),
  P_('Fantasy', 'Samurai', { hair: 'zopf', top: 'ruestung', bottom: 'robe', weapon: 'schwert' }, { hair: '#2a2a2a', top: '#c03a34', accent: '#edf171', shoes: '#553800' }),
  P_('Fantasy', 'Elfe', { sex: 'w', hair: 'lang', hat: 'stirnband', top: 'muskelshirt', bottom: 'rock', build: 'schlank', weapon: 'bogen' }, { hair: '#edf171', top: '#56ac4d', bottom: '#2f8a34', accent: '#a9ff9f', weapon: '#8e5029', shoes: '#8e5029' }),
  P_('Fantasy', 'Zwerg', { size: 'klein', build: 'muskel', hat: 'wikinger', face: 'vollbart', top: 'ruestung', weapon: 'schwert' }, { hair: '#c86428', hat: '#7b7b7b', top: '#7b7b7b', bottom: '#8e5029', accent: '#edf171' }),
  P_('Fantasy', 'Hexe', { sex: 'w', hat: 'zauberhut', hair: 'lang', top: 'lang', bottom: 'robe', weapon: 'stab' }, { skin: '#8ab878', hat: '#4a4a4a', top: '#4a4a4a', hair: '#8e3c97', accent: '#56ac4d', weapon: '#8e5029' }),
  P_('Fantasy', 'König', { hat: 'krone', face: 'vollbart', back: 'umhang', top: 'lang', weapon: 'schwert' }, { hat: '#edf171', hair: '#8e5029', top: '#8e3c97', bottom: '#4a4a4a', accent: '#c03a34' }),
  P_('Monster', 'Mumie', { face: 'zombie', hair: 'glatze', top: 'lang', bottom: 'hose', hat: 'kapuze', weapon: 'keine' }, { skin: '#c8c8a0', top: '#e8e0c0', bottom: '#b2b2b2', hat: '#e8e0c0', accent: '#7b7b7b', shoes: '#b2b2b2' }),
  P_('Monster', 'Vampir', { face: 'streng', hair: 'kurz', top: 'anzug', back: 'umhang', build: 'schlank', weapon: 'keine' }, { skin: '#d8d8e0', hair: '#2a2a30', top: '#4a4a4a', bottom: '#4a4a4a', accent: '#c03a34' }),
  P_('Monster', 'Drache', { kind: 'drache', size: 'gross', face: 'boese' }, { skin: '#c03a34', accent: '#edc83a', shoes: '#813338' }),
  P_('Monster', 'Dino', { kind: 'dino', size: 'gross' }, { skin: '#56ac4d', accent: '#edf171', shoes: '#2f8a34' }),
  P_('Tiere', 'Katze', { kind: 'katze', size: 'mittel' }, { skin: '#d08a48', accent: '#8e5029', shoes: '#eeeeee' }),
  P_('Tiere', 'Schwarzer Kater', { kind: 'katze', size: 'gross', face: 'boese' }, { skin: '#5a5a62', accent: '#3a3a40', shoes: '#eeeeee' }),
  P_('Tiere', 'Hund', { kind: 'hund', size: 'gross', wurf: 'knochen' }, { skin: '#eeeeee', accent: '#8e5029', shoes: '#eeeeee' }),
  P_('Tiere', 'Schäferhund', { kind: 'hund', size: 'gross', face: 'boese', wurf: 'knochen' }, { skin: '#a8682c', accent: '#3a2a1c', shoes: '#553800' }),
  P_('Tiere', 'Fuchs', { kind: 'fuchs', size: 'gross' }, { skin: '#c86428', accent: '#eeeeee', shoes: '#4a2a1c' }),
  P_('Tiere', 'Bär', { kind: 'baer', size: 'gross' }, { skin: '#8e5029', accent: '#d0a070', shoes: '#553800' }),
  P_('Tiere', 'Ratte', { kind: 'ratte', size: 'klein', face: 'boese' }, { skin: '#7b7b7b', accent: '#c46c71', shoes: '#c46c71' }),
  P_('Tiere', 'Hase', { kind: 'hase', size: 'mittel' }, { skin: '#b2b2b2', accent: '#c46c71', shoes: '#eeeeee' }),
  P_('Tiere', 'Schwein', { kind: 'schwein', size: 'mittel' }, { skin: '#d88a90', accent: '#c46c71', shoes: '#813338' }),
  P_('Tiere', 'Krokodil', { kind: 'krokodil', size: 'gross', face: 'boese' }, { skin: '#56ac4d', accent: '#edf171', shoes: '#2f8a34' }),
  P_('Tiere', 'Affe', { kind: 'affe', size: 'mittel', top: 'frei', bottom: 'keine', weapon: 'keine', wurf: 'ball' }, { skin: '#8e5029', bottom: '#8e5029', accent: '#e0b088', shoes: '#553800' }),
  P_('Tiere', 'Gorilla', { kind: 'affe', size: 'gross', build: 'maechtig', face: 'boese', top: 'frei', bottom: 'keine', weapon: 'keine', wurf: 'stein' }, { skin: '#7b7b7b', accent: '#b2b2b2', bottom: '#7b7b7b', shoes: '#4a4a4a' }),
  P_('Tiere', 'Huhn', { kind: 'huhn', size: 'mittel' }, { skin: '#eeeeee', accent: '#b2b2b2' }),
  P_('Tiere', 'Vogel', { kind: 'vogel', size: 'mittel' }, { skin: '#706deb', accent: '#2e2c9b' }),
  P_('Tiere', 'Frosch', { kind: 'frosch', size: 'mittel' }, { skin: '#56ac4d', accent: '#edf171', shoes: '#2f8a34' }),
  P_('Tiere', 'Schlange', { kind: 'schlange', size: 'mittel', face: 'boese' }, { skin: '#56ac4d', accent: '#edf171' }),
  P_('Tiere', 'Schildkröte', { kind: 'schildkroete', size: 'mittel' }, { skin: '#a9ff9f', accent: '#56ac4d', shoes: '#8e5029' }),
  P_('Tiere', 'Krabbe', { kind: 'krabbe', size: 'mittel' }, { skin: '#c03a34', accent: '#edc83a', shoes: '#813338' }),
  P_('Tiere', 'Skorpion', { kind: 'skorpion', size: 'mittel', face: 'boese' }, { skin: '#a8682c', accent: '#553800', shoes: '#553800' }),
  P_('Kleine Roboter', 'Drohne', { kind: 'drohne', size: 'mittel', face: 'zyklop' }, { skin: '#b2b2b2', accent: '#706deb', shoes: '#4a4a4a', weapon: '#7b7b7b' }),
  P_('Kleine Monster', 'Geist', { kind: 'geist', size: 'mittel' }, { skin: '#eeeeee', accent: '#b2b2b2' }),
  P_('Kleine Monster', 'Baby-Dino', { kind: 'dino', size: 'klein' }, { skin: '#75cec8', accent: '#edf171', shoes: '#706deb' }),
  P_('Kleine Monster', 'Kätzchen', { kind: 'tier', size: 'klein', face: 'katze', top: 'kurz', weapon: 'keine' }, { skin: '#d08a48', hair: '#8e5029', top: '#706deb', bottom: '#706deb' })
];
OPT.bottom.keine = 'Fell / Haut';
// Mischwesen, gezeichnet in misch.js
OPT.kopf = { normal: 'Passend zur Art', katze: 'Katze', tiger: 'Tiger', loewe: 'Löwe', hund: 'Hund', wolf: 'Wolf', fuchs: 'Fuchs', baer: 'Bär', panda: 'Panda', hase: 'Hase', ratte: 'Ratte', schwein: 'Schwein', stier: 'Stier', pferd: 'Pferd', einhorn: 'Einhorn', ziege: 'Ziege', widder: 'Widder', hirsch: 'Hirsch', elefant: 'Elefant', adler: 'Adler', eule: 'Eule', hai: 'Hai', fisch: 'Fisch', frosch: 'Frosch', schildkroete: 'Schildkröte', krokodil: 'Krokodil', echse: 'Echse', drache: 'Drache', fliege: 'Fliege', biene: 'Biene', tintenfisch: 'Tintenfisch', kuerbis: 'Kürbis', totenkopf: 'Totenkopf', zyklop: 'Zyklop', augapfel: 'Augapfel', pilz: 'Pilz', flamme: 'Flamme', monitor: 'Bildschirm', gasmaske: 'Gasmaske', puppe: 'Stoffpuppe' };
OPT.unten = { normal: 'Beine', huf: 'Hufbeine (Faun)', kralle: 'Vogelbeine', pferd: 'Pferd (Zentaur)', schlange: 'Schlange (Naga)', fisch: 'Fischschwanz (Meerwesen)', spinne: 'Spinne (Arachne)', skorpion: 'Skorpion', krake: 'Tentakel', geist: 'Geisterschweif', ketten: 'Kettenfahrwerk', rad: 'Einrad', reitpferd: 'Reitet auf Pferd', motorrad: 'Fährt Motorrad', reitdrache: 'Reitet auf Drache', mech: 'Sitzt im Kampfroboter' };
DEF.kopf = DEF.unten = 'normal';
const clone = o => JSON.parse(JSON.stringify(o));
const FIG = ['kind', 'sex', 'size', 'build', 'age', 'brust', 'kopf', 'unten', 'hair', 'face', 'auge', 'ohr', 'brille', 'hat', 'schmuck', 'top', 'bottom', 'bein', 'schuh', 'hand', 'weapon', 'wurf', 'back', 'schweif'];
function preset(p, cur) {
  const c = clone(cur || DEF), d = clone(DEF); FIG.forEach(k => c[k] = d[k]); Object.assign(c, p.o); c.schaden = 0; c.tausch = {}; if (!p.o.auge) c.auge = ['braun', 'blau', 'gruen', 'braun', 'grau', 'violett', 'blau', 'gold', 'tuerkis', 'gruen'][[...p.name].reduce((a, q) => a * 31 + q.charCodeAt(0) >>> 0, 7) % 10]; c.colors = Object.assign(d.colors, p.colors);
  if (!facesOf(c.kind)[c.face]) c.face = Object.keys(facesOf(c.kind))[0]; c.mcAuto = true; c.mcMap = {}; return c;
}

/* ---------- Zufall ---------- */
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RC = {
  fur: { sonst: ['#8e5029', '#a8682c', '#c86428', '#7b7b7b', '#b2b2b2', '#eeeeee', '#4a4a4a', '#d0a070'], schwein: ['#d88a90', '#c46c71', '#8e5029'], krokodil: ['#56ac4d', '#2f8a34', '#8e5029'], frosch: ['#56ac4d', '#a9ff9f', '#c03a34', '#706deb', '#edf171'], schlange: ['#56ac4d', '#edf171', '#c03a34', '#8e5029', '#8e3c97'], schildkroete: ['#a9ff9f', '#56ac4d', '#d0a070'], krabbe: ['#c03a34', '#c46c2a', '#706deb'], vogel: ['#706deb', '#c03a34', '#edf171', '#56ac4d', '#b2b2b2', '#75cec8'], geist: ['#eeeeee', '#b2b2b2', '#75cec8', '#a9ff9f'] },
  skin: ['#f0c8a0', '#e8b08a', '#c88858', '#a0683c', '#6a4226'], hair: ['#1c1c20', '#5a3a1a', '#8e5029', '#c86428', '#e8d050', '#b2b2b2', '#eeeeee', '#b03828', '#8e3c97', '#56ac4d'],
  cloth: ['#813338', '#c03a34', '#c46c2a', '#8e5029', '#edf171', '#56ac4d', '#2f5a34', '#75cec8', '#3a6ad8', '#2e2c9b', '#706deb', '#8e3c97', '#d86a98', '#eeeeee', '#b2b2b2', '#7b7b7b', '#4a4a4a'],
  monster: ['#56ac4d', '#6cc05c', '#a9ff9f', '#8e3c97', '#706deb', '#c03a34', '#c46c71', '#c46c2a', '#75cec8', '#edf171', '#8e5029', '#b2b2b2'], metal: ['#b2b2b2', '#9a9aa6', '#75cec8', '#706deb', '#c46c2a', '#edf171', '#56ac4d', '#c03a34'], weapon: ['#7b7b7b', '#a0a0a8', '#8e5029', '#4a4a4a']
};
const RANDOM_GROUPS = { alle: 'Alle', menschen: 'Menschen', tiere: 'Tiere', roboter: 'Roboter', aliens: 'Aliens', goblins: 'Goblins', monster: 'Monster', klein: 'Kleine Wesen', misch: 'Mischwesen', boss: 'Endgegner', fallen: 'Geschütze und Fallen', reiter: 'Reiter und Fahrer', dorf: 'Dorfbewohner' };
function randomize(cur, seed, locks, group) {
  const r = rng(seed), c = { ...clone(cur), tausch: {} }, pick = a => a[Math.floor(r() * a.length)], K = o => Object.keys(o); locks = locks || {};
  const set = (k, v) => { if (!locks[k]) c[k] = v; }; // v wird immer gewuerfelt, damit Schloesser den Rest nicht verschieben
  const kinds = { alle: ['mensch', 'mensch', 'mensch', 'mensch', 'mensch', 'mensch', 'mensch', 'roboter', 'roboter', 'goblin', 'alien', 'monster', 'skelett', 'tier', 'affe', ...KLEINE], tiere: [...ANIMALS, 'affe'], menschen: ['mensch'], roboter: ['roboter', 'roboter', 'roboter', ...BOTS], aliens: ['alien', 'alien', 'alien', 'ufo', 'qualle', 'dreibein', 'flausch', 'stielauge', 'krake', 'raubpflanze', 'tausendfuss'], goblins: ['goblin'], monster: ['monster', 'monster', 'skelett', 'tier', 'auge', 'schleim', 'drache', 'dino', 'geist', ...MONSTER_NEU, ...MONSTER_NEU], boss: BOSSE, fallen: FALLEN, reiter: ['mensch', 'mensch', 'mensch', 'goblin', 'skelett'], dorf: ['mensch'], misch: ['mensch', 'mensch', 'mensch', 'mensch', 'mensch', 'mensch', 'roboter', 'goblin'], klein: ['goblin', 'tier', 'roboter', ...KLEINE] }[group || 'alle'];
  set('kind', pick(kinds)); const k = c.kind, hum = k === 'mensch', cr = isCreature(k);
  set('sex', pick(['m', 'w'])); set('size', group === 'klein' ? pick(['klein', 'klein', 'mittel']) : cr ? pick(['klein', 'mittel', 'mittel', 'gross']) : pick(['gross', 'gross', 'gross', 'gross', 'mittel', 'klein']));
  set('build', pick(['schlank', 'normal', 'normal', 'normal', 'muskel', 'maechtig'])); set('age', pick(['jung', 'erwachsen', 'erwachsen', 'erwachsen', 'alt']));
  const faces = K(facesOf(k)).filter(f => !(c.sex === 'w' && hum && ['kinnbart', 'vollbart', 'schnurrbart'].includes(f))); const fv = pick(faces); if (!locks.face || !facesOf(k)[c.face]) c.face = fv;
  set('hair', c.sex === 'w' && hum ? pick(['kurz', 'mittel', 'lang', 'zopf', 'zoepfe', 'dutt', 'bob', 'locken', 'afro', 'pony', 'wellen', 'mega', 'boden', 'pferd', 'langzopf', 'schwaenze', 'dread', 'wild', 'sidecut', 'turm', 'topf', 'asym', 'doppeldutt', 'seitzopf', 'kranz', 'tiefpferd', 'wellenpferd', 'krauspferd', 'flechtpferd', 'bubble', 'rattenschwanz']) : pick(['glatze', 'kurz', 'kurz', 'kurz', 'mittel', 'lang', 'iro', 'afro', 'locken', 'stachel', 'halb', 'igel', 'scheitel', 'topf', 'tolle', 'sidecut', 'vokuhila', 'mega', 'wild', 'dread', 'knoten', 'zopf', 'held']));
  set('hat', r() < (hum ? .55 : .15) ? pick(K(OPT.hat).slice(1)) : (r(), 'keine'));
  set('top', k === 'roboter' ? 'kurz' : pick(k === 'affe' ? ['frei', 'frei', 'frei', 'kurz'] : k === 'monster' || k === 'tier' || k === 'skelett' ? ['frei', 'frei', 'muskelshirt', 'ruestung'] : c.sex === 'w' ? K(OPT.top).filter(t => t !== 'frei') : K(OPT.top).filter(t => !['bikini', 'badeanzug', 'korsett', 'mini', 'traeger', 'bluse'].includes(t))));
  set('bottom', k === 'roboter' ? 'hose' : pick(c.sex === 'w' && hum ? ['hose', 'hose', 'kurzhose', 'rock', 'kleid', 'robe', 'minirock', 'falten', 'langrock', 'tutu', 'hotpants', 'leggings', 'leggings', 'schlag', 'cargo', 'sport', 'slip'] : hum ? ['hose', 'hose', 'hose', 'hose', 'kurzhose', 'robe', 'cargo', 'sport', 'schlag', 'badehose'] : ['hose', 'kurzhose', 'rock', 'robe'].concat(k === 'monster' || k === 'affe' ? ['keine', 'keine'] : [])));
  set('brille', r() < .22 ? pick(K(OPT.brille).slice(1)) : (r(), 'keine')); set('hand', r() < .15 ? pick(['handschuh', 'box', 'bandage', 'lang', 'krallen']) : (r(), 'keine')); set('schuh', c.sex === 'w' ? pick(K(OPT.schuh)) : pick(K(OPT.schuh).filter(q => !['absatz', 'ballerina'].includes(q)))); set('weapon', pick(K(OPT.weapon).filter(w => w !== 'peitsche' && w !== 'stock'))); set('wurf', pick(K(OPT.wurf))); set('back', r() < .3 ? pick(K(OPT.back).slice(1)) : (r(), 'keiner'));
  if (!locks.brust) c.brust = ['normal', 'klein', 'gross', 'normal'][(c.colors.hair.charCodeAt(2) + c.hair.length) % 4]; // ohne eigene Zufallszahl, alte Seeds bleiben gleich
  set('auge', pick(K(OPT.auge))); set('ohr', !cr && k !== 'roboter' && r() < .18 ? pick(K(OPT.ohr).slice(1)) : (r(), 'normal')); set('schweif', cr || k === 'roboter' || k === 'affe' || k === 'tier' ? 'keiner' : c.ohr === 'normal' ? r() < .05 ? 'echse' : 'keiner' : { katze: 'katze', hase: 'hase', fuchs: 'fuchs', hoerner: 'teufel' }[c.ohr] || 'keiner'); set('schmuck', r() < .3 ? pick(K(OPT.schmuck).slice(1)) : (r(), 'keiner')); set('bein', r() < (c.sex === 'w' ? .35 : .08) ? pick(c.sex === 'w' ? K(OPT.bein).slice(1) : ['knie', 'ringel', 'schoner']) : (r(), 'keine'));
  if (c.top === 'badeanzug' && !locks.bottom && r() < .7) c.bottom = 'slip'; if (c.top === 'bikini' && !locks.bottom && r() < .6) c.bottom = 'slip';
  const col = {}; const skinSet = hum ? RC.skin : k === 'skelett' ? ['#eeeeee', '#e0d8b0'] : k === 'roboter' || BOTS.includes(k) ? RC.metal : RC.fur[k] || (ANIMALS.includes(k) || k === 'affe' ? RC.fur.sonst : RC.monster);
  col.skin = pick(skinSet); col.hair = c.age === 'alt' && hum ? pick(['#b2b2b2', '#eeeeee']) : pick(RC.hair); const dif = (list, ...no) => { const l = list.filter(x => no.every(n => n !== x)); return pick(l); };
  col.top = dif(RC.cloth, col.skin); col.bottom = r() < .3 ? col.top : dif(RC.cloth, col.skin, col.top); col.shoes = dif(['#4a4a4a', '#553800', '#8e5029', '#813338', '#eeeeee', '#7b7b7b'], col.bottom); col.hat = r() < .4 ? col.top : dif(RC.cloth, col.hair); col.accent = dif(RC.cloth, col.top, col.hat, col.skin); col.weapon = pick(RC.weapon);
  if (k === 'roboter') { col.top = r() < .5 ? col.skin : col.top; }
  COLOR_KEYS.forEach(q => { if (!locks['c_' + q]) c.colors[q] = col[q]; });
  { // eigener Zufall, damit alte Seeds in den anderen Gruppen gleich bleiben
    const q = rng(seed ^ 0x5f3759df), one = o => { const l = K(o).slice(1); return l[Math.floor(q() * l.length)]; }, w = q(), a = one(OPT.kopf), qb = q(), mix = group === 'misch';
    const alt = K(OPT.unten).filter(k => k !== 'normal' && !REITER.includes(k)), b = alt[Math.floor(qb * alt.length)];
    set('kopf', mix && w < .72 ? a : 'normal'); set('unten', group === 'reiter' ? REITER[Math.floor(q() * REITER.length)] : mix && w > .4 ? b : 'normal');
    if (group === 'dorf') { const f = c.sex === 'w', one = l => l[Math.floor(q() * l.length)]; set('top', one(f ? ['bluse', 'schuerze', 'lang', 'korsett', 'weste'] : ['weste', 'schuerze', 'lang', 'jacke', 'latz', 'mantel'])); set('bottom', f ? one(['langrock', 'langrock', 'rock', 'robe']) : one(['hose', 'cargo', 'hose'])); set('schuh', one(['schuhe', 'stiefel', 'sandalen'])); set('hat', one(f ? ['keine', 'haube', 'bandana', 'stroh'] : ['keine', 'hut', 'stroh', 'muetze', 'federhut'])); set('weapon', c.age === 'alt' ? 'stock' : one(['keine', 'keine', 'keine', 'stab', 'besen'])); set('brille', q() < .12 ? 'rund' : 'keine'); set('back', q() < .2 ? 'rucksack' : 'keiner'); set('hand', 'keine'); set('ohr', 'normal'); set('schweif', 'keiner'); }
    if (mix) { const fur = RC.monster.concat(RC.fur.sonst), f1 = fur[Math.floor(q() * fur.length)], f2 = fur[Math.floor(q() * fur.length)]; if (c.kopf !== 'normal' && !locks.c_skin) c.colors.skin = f1; if (c.unten !== 'normal' && !locks.c_bottom) c.colors.bottom = f2; if (c.kopf !== 'normal' && q() < .75) set('hat', 'keine'); }
  }
  c.mcAuto = true; c.mcMap = {}; return c;
}

const hasBust = c => c.sex === 'w' && c.age !== 'jung' && c.size !== 'klein' && !isCreature(c.kind) && !['roboter', 'skelett'].includes(c.kind);
/* ---------- Team: vier Gegner aus einer Figur ---------- */
const TEAM = ['Späher', 'Kämpfer', 'Schwergewicht', 'Anführer'];
function tint(hex, hue) { const [r, g, b] = hex2rgb(hex).map(v => v / 255), x = Math.max(r, g, b), n = Math.min(r, g, b); let l = (x + n) / 2, s = x === n ? 0 : (x - n) / (1 - Math.abs(2 * l - 1)); s = Math.max(.42, s); l = Math.max(.26, Math.min(.72, l)); const w = [0, 8, 4].map(k => { const q = (k + hue / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)); }); return '#' + w.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); }
function team(c0) {
  return TEAM.map((name, i) => {
    const c = clone(c0), tier = isCreature(c.kind), teile = tier ? ['skin'] : c.top === 'frei' ? ['bottom', 'accent'] : ['top', 'hat'], hue = [110, null, 8, 275][i]; if (hue != null) for (const k of teile) c.colors[k] = tint(c.colors[k], hue);
    if (tier) { c.size = ['klein', 'mittel', 'gross', 'gross'][i]; if (i === 3) { c.colors.accent = '#edc83a'; if (facesOf(c.kind).boese) c.face = 'boese'; } }
    else { if (i === 0) { c.build = 'schlank'; if (c.size === 'gross') c.size = 'mittel'; } if (i === 2) { c.build = 'maechtig'; if (c.hat === 'keine' && c.kopf === 'normal') c.hat = 'helm'; } if (i === 3) { if (c.build !== 'maechtig') c.build = 'muskel'; if (c.back === 'keiner') c.back = 'umhang'; if (c.kopf === 'normal') c.hat = 'krone'; c.colors.hat = c.colors.accent = '#edc83a'; } }
    return { name, c };
  });
}
const api = { istBw, lage, mcEigen: c => mcColors(c, true), HAT_ZU: c => c.hat !== 'keine' && !HAIR_HATS.includes(c.hat), lab, match, matHex, TEAM, team, GRUPPEN, FALLEN, REITER, passt, fires, hasFlash, FIXPAL, FIXGROUPS, fixedPal, setFixed: (l, g) => { Object.assign(FIXPAL, l); Object.assign(FIXGROUPS, g); memoKey = ''; }, hasBust, BOSSE, NEU, TOPS, PANTS, SHORTS, SKIRTS, GOWNS, BLADES, EYES, DEPTHS, depthOf, palFor, fine, dress, KNAPP, M, P, headUp, HAIR_HATS, isMono, BAY, mul, setReal: f => { REAL = f; memoKey = ''; }, setFx: f => { FXD = f; memoKey = ''; }, RES, PHASEN, playOf, resOf, field, isC64, bigC64, SPR, boxOf: (c, row, f) => plain(c, row, f).box || null, canShadow, hasShadow, shadow, shadowColor, sprites, asm, zip, ANIMALS, GLASS_KINDS, OPT, facesOf, isCreature, BASE, STIMMUNG, GSROWS, ROWS: ROWS.concat(FXROWS, GSROWS), FXROWS, FX, FIGHTS, rowsFor, PALETTES, C64_NAMES, MODES, COLOR_KEYS, MC_ROLES, PRESETS, RANDOM_GROUPS, DEF, FIG, clone, preset, randomize, frame, frameBuf, sheet, png, outColors, colorsOf, editKey, mcColors, mcSlots, hex2rgb, lab, nearest, match };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Forge = api;
})(typeof window !== 'undefined' ? window : globalThis);

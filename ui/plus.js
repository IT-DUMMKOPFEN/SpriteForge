/* Sprite Forge - C64 Multicolor+
 * Zeichnet die Figur sechzehnfach fein und setzt daraus breite Doppelpunkte wie von Hand:
 *   - jedes Hardware-Sprite hat seine eigene Spritefarbe (oben Oberteil, unten Hose oder Rock)
 *   - die dunkle gemeinsame Farbe trennt Arme, Beine, Kinn und Guertel, dazu auf Wunsch ein Umriss
 *   - Licht und Schatten nur dort, wo sich die drei Farben eines Sprites dafuer eignen
 *   - Augen, Nase und Mund werden auf den Punkt gesetzt
 * Farbnummern: 0 = MC1 (dunkel), 1 = Spritefarbe oben, 2 = MC2 (hell), 3 = Spritefarbe unten. */
(root => {
'use strict';
const F = root.Forge || require('./core.js'), { M, P, lab, match } = F, NS = 168, V = 64;
const C64 = F.PALETTES.c64.colors, LAB = C64.map(h => lab(h)), hell = i => LAB[i][0];
// naechste hellere und dunklere C64-Farbe im gleichen Farbton
const LICHT = { 0: 11, 1: 1, 2: 10, 3: 1, 4: 10, 5: 13, 6: 14, 7: 1, 8: 7, 9: 8, 10: 7, 11: 12, 12: 15, 13: 1, 14: 3, 15: 1 }, DUNKEL = { 0: 0, 1: 15, 2: 9, 3: 14, 4: 6, 5: 11, 6: 0, 7: 8, 8: 9, 9: 0, 10: 8, 11: 0, 12: 11, 13: 5, 14: 6, 15: 12 };
const nah = (a, b) => { const p = LAB[a], q = LAB[b]; return Math.hypot((p[0] - q[0]) * .8, (p[1] - q[1]) * 1.5, (p[2] - q[2]) * 1.5); };
const verwandt = (h, d) => LICHT[d] === h || DUNKEL[h] === d || LICHT[LICHT[d]] === h && nah(h, d) < .45 || h === 10 && [2, 8, 9, 4].includes(d) || h === 7 && [8, 9, 10].includes(d) || h === 1 && [15, 12, 3, 13, 7].includes(d) || h === 15 && [12, 11].includes(d) || h === 3 && [14, 6].includes(d) || h === 8 && [9, 2].includes(d);
const hexOf = (c, m) => F.matHex(c, m);
// Gesicht verdeckt: MC2 wird zum Glanzlicht der Ruestung statt zur Hautfarbe
const glanz = c => c.kind === 'roboter' || VOLL.includes(c.top) && ['raumhelm', 'ritter'].includes(c.hat);
const VOLL = ['ruestung', 'raumanzug'], memo = new Map();
function palette(c) { // [MC1, Sprite oben, MC2, Sprite unten]
  if (!c.mcAuto) return c.mc.length > 3 ? c.mc : [c.mc[0], c.mc[1], c.mc[2], c.mc[1]]; const key = JSON.stringify([c.kind, c.top, c.bottom, c.hair, c.schuh, c.unten, c.kopf, c.face, c.colors, c.sheet, c.bein, c.hat, F.bigC64(c)]); if (memo.has(key)) return memo.get(key);
  const N = (hex, no = [], skin) => match(hex, C64, (q, j) => !no.includes(j), skin), tier = F.isCreature(c.kind), voll = glanz(c); let d = 0, a, l, b;
  if (tier) { a = N(c.colors.skin, [0]); const z = N(c.colors.accent, [0, a]); l = hell(z) > hell(a) + .03 ? z : LICHT[a] === a ? DUNKEL[a] : LICHT[a]; if (hell(l) < hell(a)) [a, l] = [l, a]; b = a; d = hell(a) > .62 && c.colors.shoes && hell(N(c.colors.shoes)) < .5 ? N(c.colors.shoes) : 0; if (d === a || d === l) d = 0; }
  else if (c.sheet === 'gesicht') { // Gesicht: Haut und ihr Schatten oben, Kleidung unten, Haare und Umrisse dunkel
    const z = F.HAT_ZU(c) || c.kind !== 'mensch' || c.kopf !== 'normal' ? null : c.hair !== 'glatze' && N(c.colors.hair); l = c.kind === 'skelett' ? 1 : N(c.colors.skin, [0], true); a = z && z !== l && z !== 11 && z !== 9 ? z : F.HAT_ZU(c) && N(c.colors.hat, [0]) !== l ? N(c.colors.hat, [0]) : DUNKEL[l]; b = N(c.colors.top, [0]); if (b === l) b = DUNKEL[l]; if (z && F.HAAR_TIEF(c)) b = a; d = z === 9 && a !== 9 && l !== 9 && b !== 9 ? 9 : 0; if (a === d) a = DUNKEL[l] === d ? LICHT[d] : DUNKEL[l]; if (a === l) a = LICHT[l] === l ? DUNKEL[l] : LICHT[l]; if (b === d) b = LICHT[d] === l ? 11 : LICHT[d]; }
  else {
    const haut = c.kind === 'skelett' ? 1 : N(c.colors.skin, [0], true); a = N(c.top === 'frei' ? c.colors.skin : c.colors.top, [0], c.top === 'frei');
    if (voll) { a = a === 1 ? 15 : a; l = LICHT[a] === a ? 1 : LICHT[a]; if (hell(l) - hell(a) < .1) l = 1; } else l = haut;
    if (c.top === 'frei' || a === l) a = c.top === 'frei' ? DUNKEL[l] : hell(l) > .5 ? DUNKEL[l] : LICHT[l];
    // blonde, rote und helle Haare: die obere Spritefarbe folgt den Haaren, wenn das Oberteil sie sonst verfaelschen wuerde
    if (c.kind === 'mensch' && c.kopf === 'normal' && c.hair !== 'glatze' && !F.HAT_ZU(c) && !voll) { const h = lab(c.colors.hair), q = LAB[a]; if (h[0] > .5 && Math.hypot(h[0] - q[0], (h[1] - q[1]) * 1.5, (h[2] - q[2]) * 1.5) > .2) a = N(c.colors.hair, [0, l]); }
    b = N(c.colors.bottom, [0]); const nackt = ['schurz', 'minirock', 'slip', 'badehose', 'hotpants', 'keine'].includes(c.bottom); if (F.MISCH && c.unten !== 'normal' && F.MISCH.LEER.includes(c.unten)) b = N(c.colors.bottom, [0]); if (b === l) b = nackt ? DUNKEL[l] : hell(l) > .5 ? DUNKEL[l] : LICHT[l];
    // die gemeinsame dunkle Farbe darf braun, blau oder dunkelgrau sein, wenn Haare und Schuhe dazu passen und sie dunkler bleibt
    const quelle = [c.hair !== 'glatze' && c.kind === 'mensch' && !F.HAT_ZU(c) && c.colors.hair, c.schuh !== 'barfuss' && c.colors.shoes].filter(Boolean), kand = quelle.map(h => N(h)), k = kand.slice(0, 1).find((i, n) => [9, 11, 6].includes(i) && !(i === 11 && lab(quelle[n])[0] < .36)); if (k != null && k !== a && k !== l && k !== b && hell(k) < Math.min(hell(a), hell(l), hell(b)) - .12) d = k;
    if (a === d) a = LICHT[d]; if (b === d) b = LICHT[d] === l ? 11 : LICHT[d];
  }
  if (a === 0) a = 11; if (b === 0) b = 11; if (l === d || l === 0) l = 15; if (!tier && !F.bigC64(c)) b = a; const r = [d, a, l, b]; if (memo.size > 300) memo.clear(); memo.set(key, r); return r;
}
const BEIN = [P.NLEG, P.FLEG, P.SKIRT], rumpf = c => c.sheet === 'gesicht' ? [P.TORSO] : BEIN; // was zur unteren Spritefarbe gehoert
function rollen(c, pal) { // Material -> Farbnummer, getrennt fuer oben und unten
  const tier = F.isCreature(c.kind), voll = glanz(c), eins = !F.bigC64(c), t = {}; const near = (hex, unten, no0) => { const z = [0, unten && !eins ? 3 : 1, 2].filter(i => !(no0 && !i)); return z.reduce((x, y) => { const p = lab(hex), e = i => { const q = LAB[pal[i]]; return Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.5, (p[2] - q[2]) * 1.5); }; return e(y) < e(x) ? y : x; }); };
  for (let m = 1; m <= 17; m++) for (const u of [0, 1]) {
    const s = u && !eins ? 3 : 1; let v = near(hexOf(c, m), u); if (m === M.DARK || m === M.IRIS) v = 0; if (m === M.WHITE || m === M.GREY || m === M.FX) v = hell(pal[s]) > hell(pal[2]) + .02 ? s : 2; if (m === M.IRON) v = 0; if (m === M.WOOD && v === 2 && !voll && !tier) v = s;
    if (tier) { if (m === M.SKIN) v = s; if (m === M.ACCENT) v = 2; } else { if (m === M.SKIN) v = c.top === 'frei' && 0 ? s : voll ? 2 : 2; if (m === M.TOP) v = u ? c.sheet === 'gesicht' ? s : near(hexOf(c, m), 1, 1) : 1; if (m === M.BOTTOM) v = u && !eins ? 3 : near(hexOf(c, m), 0); if (m === M.HAIR && !voll) { const p = lab(hexOf(c, m))[0]; if (v === 2) v = p < .5 ? 0 : s; else if (v && p < .4 && hell(pal[v]) > .6) v = 0; } }
    if (!tier && !voll && [2, 3, 4, 5, 6].includes(m) && v === 2 && match(hexOf(c, m), C64) !== pal[2]) { const p = lab(hexOf(c, m))[0]; v = Math.abs(p - hell(pal[s])) < Math.abs(p - hell(pal[0])) || hell(pal[s]) < .5 && p > .5 ? s : 0; } // Stoff wird nie hautfarben
    const own = m <= 8 && c.mcMap ? c.mcMap[F.COLOR_KEYS[m - 1]] : null; if (own != null) v = own === 1 ? s : own; t[m + (u ? 32 : 0)] = v;
  } return t;
}
// Spalten- und Zeilenteilung aus layout() auf die feine Zeichnung umrechnen
// Raster in zwei Stufen: erst jeder vierte, dann jeder zweite Punkt
const ras = (q, a, b, x, y) => q > b ? (x + y) % 2 === 0 : q > a && y % 2 === 0 && (x + (y >> 1)) % 2 === 0;
const fein = l => { if (!l) return null; const n = l.length, o = new Float64Array(NS), k = n / NS; for (let i = 0; i < NS; i++) { const x = (i + .5) * k - .5, a = Math.max(0, Math.min(n - 2, Math.floor(x))), t = x - a; o[i] = l[a] + (l[a + 1] - l[a]) * t; } return o; };
function zeichne(c, base, i8, box, big) {
  const breit = Float64Array.from({ length: NS }, (_, i) => 28 + ((i + .5) * V / NS - 28) / 1.2), map = !big ? F.isCreature(c.kind) || c.sheet === 'gesicht' ? null : { xm: breit } : box && (box.xm || box.ym || box.e) ? { xm: fein(box.xm), ym: fein(box.ym), e: box.e || 0 } : null, g = F.roh(c, base, i8, NS, map), W = big ? 24 : 12, H = big ? 42 : 21, cw = big ? 8 : 16, ch = big ? 4 : 8, ox = big ? -12 : -12, n = W * H;
  const mt = new Uint8Array(n), pt = new Uint8Array(n), fr = new Uint8Array(n), vv = new Float32Array(n), out = new Int8Array(n).fill(-1), pal = palette(c), rol = rollen(c, pal), z = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    z.clear(); let on = 0, tot = 0; for (let b = 0; b < ch; b++) for (let a = 0; a < cw; a++) { const X = x * cw + ox + a, Y = y * ch + b; tot++; if (X < 0 || X >= NS) continue; const q = Y * NS + X, m = g.m[q]; if (!m) continue; on++; const k = m * 32 + g.p[q]; let e = z.get(k); if (!e) z.set(k, e = [0, 0, 0]); e[0]++; e[1] += g.v[q]; e[2] += g.f[q]; }
    if (!on) continue; let best = null, bw = 0, duenn = 0; for (const [k, e] of z) { const m = k >> 5, p = k & 31, w = e[0] * (m === M.DARK || m === M.IRIS ? F.isCreature(c.kind) ? 1.25 : 1.9 : p === P.WEAPON || p === P.FX ? 1.5 : p === P.NARM ? 1.15 : m === M.WHITE && p === P.HEAD ? 1.5 : 1); if (p === P.WEAPON || p === P.FX) duenn += e[0]; if (w > bw) { bw = w; best = [k, e]; } }
    if (on < tot * .46 && duenn < tot * .24) continue; const i = y * W + x, [k, e] = best; mt[i] = k >> 5; pt[i] = k & 31; vv[i] = e[1] / e[0]; fr[i] = e[2] * 2 > e[0] ? 1 : 0;
  }
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x, basis = i => rol[mt[i] + (rumpf(c).includes(pt[i]) ? 32 : 0)], aL = verwandt(pal[2], pal[1]), bL = verwandt(pal[2], pal[3]), dit = c.mcDither;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!mt[i]) continue; let t = basis(i), q = vv[i]; const fest = mt[i] >= 9 && mt[i] <= 12 || mt[i] === M.IRIS, u = big && rumpf(c).includes(pt[i]), s = u ? 3 : 1, rel = u ? bL : aL, chk = (x + y) % 2; if (c.look !== 'real') q *= .9;
    if (c.sheet === 'gesicht' && !big) { out[i] = !fest && t === 0 && mt[i] !== M.HAIR && mt[i] !== M.HAT ? basis(i) : t; if (mt[i] === M.SKIN) out[i] = 2; continue; }
    if (!fest) { if (t === 2) { if (rel ? q < -1 || fr[i] && q < -.35 : q < -1.75) t = rel ? s : 0; else if (dit && rel && ras(-q, .3, .75, x, y) && (big || pt[i] !== P.HEAD)) t = s; } else if (t) { if (q < -1.3) t = 0; else if (dit && ras(-q, .2, .62, x, y)) t = 0; else if (rel && q > .95) t = 2; else if (dit && rel && ras(q, .22, .6, x, y)) t = 2; } else if (mt[i] === M.HAIR && q > 1 && pal[1] !== pal[2] && verwandt(pal[1], pal[0])) t = 1; } out[i] = t;
  }
  // Trennlinien: das hintere Teil wird an der Kante dunkel, wenn beide gleich gefaerbt sind; duenne Teile bleiben heil
  const vorher = out.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (vorher[i] <= 0 || pt[i] === P.FX) continue; let cut = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const j = at(x + dx, y + dy), k = at(x - dx, y - dy); if (j < 0 || !mt[j] || pt[j] === P.FX) continue; const vor = pt[j] > pt[i] || pt[j] === P.NARM && pt[i] < P.NARM, stoff = pt[j] === pt[i] && mt[j] !== mt[i] && mt[j] < mt[i] && dy; if (c.sheet === 'gesicht' && !big) continue; if ((vor || stoff) && vorher[j] === vorher[i] && k >= 0 && pt[k] === pt[i]) cut = 1; } if (cut) out[i] = 0;
  }
  if (c.sheet === 'gesicht' && big && pal[1] !== pal[3]) for (let i = W * 21; i < W * H; i++) if (out[i] === 1 && pt[i] !== P.TORSO) out[i] = mt[i] === M.SKIN ? 2 : 0; // Haarspitzen im unteren Sprite
  if (c.sheet === 'gesicht') zuege(c, g, out, mt, pt, W, H, cw, ch, ox, big, pal); else gesicht(c, g, out, mt, pt, W, H, cw, ch, ox, big);
  // Einzelne Punkte an die Umgebung angleichen, Augen bleiben
  if (!dit) { const q = out.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (q[i] < 0 || pt[i] === P.HEAD || pt[i] === P.WEAPON || pt[i] === P.FX) continue; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { const j = at(x + a, y + b); return j < 0 ? -1 : q[j]; }); if (nb.includes(q[i])) continue; const cnt = [0, 1, 2, 3].map(v => nb.filter(n_ => n_ === v).length), k = cnt.indexOf(Math.max(...cnt)); if (cnt[k] > 2) out[i] = k; } }
  if (c.plusRand !== false && big) { const q = out.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (q[i] >= 0) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = at(x + a, y + b); if (j >= 0 && q[j] > 0 && pt[j] !== P.FX && pt[j] !== P.WEAPON) { out[i] = 0; break; } } } }
  return { out, W, H };
}
function gesicht(c, g, out, mt, pt, W, H, cw, ch, ox, big) {
  if (F.isCreature(c.kind) || c.kind === 'roboter' || !g.an || !g.an.J || c.kopf !== 'normal' || c.look !== 'real' && !g.eyes || glanz(c)) return; const kopf = i => i >= 0 && i < W * H && pt[i] === P.HEAD, dx = X => Math.floor((X - ox) / cw), dy = Y => Math.floor(Y / ch), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) out[y * W + x] = v; }, frei = (x, y) => x >= 0 && y >= 0 && x < W && y < H && kopf(y * W + x) && mt[y * W + x] === M.SKIN; let last = -9; const real = c.look === 'real', h = big ? real ? 2 : 3 : real ? 1 : 2;
  const an = g.an, haut = i => mt[i] === M.SKIN || mt[i] === M.DARK || mt[i] === M.IRIS || mt[i] === M.RED || mt[i] === M.WHITE; for (let i = 0; i < W * H; i++) if (kopf(i) && haut(i) && mt[i] !== M.SKIN) { out[i] = 2; mt[i] = M.SKIN; } // aufgemalte Zuege weg, jetzt von Hand
  const q = an && an.q || {}, dreh = an ? Math.abs(((an.J.ha % 360) + 540) % 360 - 180) : 0, zu = q.hurt || q.dead || q.zu, ey = dy(g.Y(real ? g.an.J.head[1] - .2 : g.eyes[g.eyes.length - 1].p[1])), vorn = y => { let v = -1; for (let x = 0; x < W; x++) if (frei(x, y)) v = x; return v; };
  if (['sonnen', 'cyber', 'brille', 'rund', 'schutz', 'drei'].includes(c.brille)) { const f = vorn(ey); if (f > 0) for (let x = f - (big ? 3 : 1); x <= f; x++) if (kopf(ey * W + x)) { set(x, ey, 0); if (big && c.brille !== 'brille' && x > f - 2) set(x, ey + 1, 0); } return; }
  if (real || !big) { // Profil: Auge einen Punkt hinter der Stirnkante, Nase steht vor, Mund darunter
    let y = ey, f = vorn(y); if (f < 0) f = vorn(++y); if (f < 0) return; const x = f - (big ? 1 : frei(f - 1, y) ? 1 : 0); for (let k = -1; k < 3; k++) for (let z = f - 2; z <= f; z++) if (frei(z, y + k) && out[(y + k) * W + z] !== 2) set(z, y + k, 2); set(x, y, 0); if (big && !zu) set(x, y + 1, q.fx || q.hit ? 2 : 0); if (!big || dreh > 34) return;
    const n = y + 2, z = Math.max(f, vorn(n)); if (z + 1 < W && out[n * W + z + 1] < 0) { set(z + 1, n, 2); mt[n * W + z + 1] = M.SKIN; pt[n * W + z + 1] = P.HEAD; }
    const m = y + 4, v = vorn(m); if (v >= 0 && ![M.HAIR].includes(mt[m * W + v])) { set(v, m, 0); if (offen(q)) set(v, m + 1, 0); } return;
  }
  for (const w of g.eyes) { let x = dx(g.X(w.p[0])), y = dy(g.Y(w.p[1])) - 1; if (x < last + 2) x = last + 2; last = x; if (zu) { set(x, y + 1, 0); continue; } for (let k = 0; k < h; k++) if (kopf((y + k) * W + x)) set(x, y + k, 0); }
  if (dreh > 34) return; const m = ey + 5, v = vorn(m); if (v > 1) { set(v - 1, m, 0); if (offen(q)) set(v - 1, m + 1, 0); }
}
// Dialoggesicht: Augen und Mund auf ganze Punkte setzen, beide Augen gleich
function zuege(c, g, out, mt, pt, W, H, cw, ch, ox, big, pal) {
  const DU = [M.DARK, M.IRIS, M.WHITE, M.RED], dx = X => (g.X(X) - ox) / cw, dy = Y => g.Y(Y) / ch, drin = (x, y) => x >= 0 && y >= 0 && x < W && y < H, set = (x, y, v) => { if (drin(x, y) && out[y * W + x] >= 0) out[y * W + x] = v; };
  // einzelne dunkle Punkte, die vor dem Gesicht in der Luft stehen, weg
  for (let n = 0; n < 2; n++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (out[i] < 0 || pt[i] !== P.HEAD || !DU.includes(mt[i])) continue; const v = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => drin(x + a, y + b) && out[(y + b) * W + x + a] >= 0).length; if (v < 2) { out[i] = -1; mt[i] = 0; } }
  const frei = (x0, y0, x1, y1) => { const n = [0, 0, 0, 0], l = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (!drin(x, y) || out[i] < 0 || pt[i] !== P.HEAD) continue; if (DU.includes(mt[i])) l.push(i); else if (out[i]) n[out[i]]++; } const v = n.indexOf(Math.max(...n)); if (v) l.forEach(i => out[i] = v); return v; };
  const mensch = c.kopf === 'normal' && !F.isCreature(c.kind) && !['roboter', 'skelett', 'alien'].includes(c.kind), glas = c.brille && !['keine', 'stirn', 'klappe', 'sonnen', 'drei', 'cyber'].includes(c.brille), voll = ['sonnen', 'drei', 'cyber'].includes(c.brille);
  if (mensch && (!big || glas)) for (let i = 0; i < W * H; i++) if (out[i] >= 0 && pt[i] === P.HEAD && DU.includes(mt[i])) out[i] = 2; // aufgemalte Zuege weg, alles folgt von Hand
  if (g.zuege && (!voll || !big && mensch)) { const l = g.zuege, gross = l.some(a => a.b > 6), ey = l.length === 2 ? Math.round((dy(l[0].q[1]) + dy(l[1].q[1])) / 2 - .5) : null; for (const a of l) {
    const X = dx(a.q[0]), y = ey != null ? ey : Math.round(dy(a.q[1]) - .5), b = Math.max(1, Math.round(a.b * 2 * (big ? 24 : 12) / 64 * (big ? .75 : .5))), w = gross ? Math.max(2, b) : big && a.s > .5 && !(glas && c.spr === 2) ? 2 : 1, rand = (() => { let v = -1; for (let x = 0; x < W; x++) if (drin(x, y) && out[y * W + x] >= 0 && pt[y * W + x] === P.HEAD) v = x; return v; })(), paar = l.length === 2 && l[0].s === l[1].s && l[0].s === 1, mi = paar ? Math.round((dx(l[0].q[0]) + dx(l[1].q[0])) / 2) : 0, luft = paar ? Math.max(1, Math.round((dx(l[1].q[0]) - dx(l[0].q[0])) / 2 - w / 2)) : 0, x0 = paar ? a === l[0] ? mi - luft - w : mi + luft : Math.min(Math.round(X - w / 2), l.length === 1 && !gross && rand > 0 ? rand - w - (big ? 1 : 0) : 99), hh = Math.ceil(a.h * H / 64) + 1, grund = frei(Math.floor(X - w / 2 - 1), y - hh, Math.ceil(X + w / 2 + 1), y + hh), hl = [1, 2, 3].filter(i => [1, 15].includes(pal[i]) && i !== grund && !(i === 3 && y < H / 2) && !(i === 1 && y >= H / 2)).find(i => hell(pal[i]) > hell(pal[grund]) + .12);
    if (voll) { for (let k = -1; k <= w; k++) { set(x0 + k, y - 1, 0); set(x0 + k, y, 0); } if (l.length > 1 && a === l[0]) for (let x = x0; x < dx(l[1].q[0]); x++) set(x, y - 1, 0); continue; }
    if (glas && big) { const o = c.spr === 4 ? 1 : 0; for (let k = -1; k <= w; k++) { set(x0 + k, y - 2, 0); if (o) set(x0 + k, y + 2, 0); } if (o) for (let r = -1; r < 2; r++) { set(x0 - 1, y + r, 0); set(x0 + w, y + r, 0); } if (l.length > 1 && a === l[0]) for (let x = x0 + w; x < (paar ? mi + luft : dx(l[1].q[0]) - 1); x++) set(x, y - (o ? 1 : 2), 0);
      if (o) { for (let r = -1; r < 2; r++) for (let k = 0; k < w; k++) set(x0 + k, y + r, hl != null ? hl : grund); if (a.art === 'auf') { const X = a.sg > 0 ? x0 + w - 1 : x0; set(X, y, 0); set(X, y + (a.o > 1.2 ? -1 : 1), 0); } else for (let k = 0; k < w; k++) set(x0 + k, y + (a.art === 'zu' ? 1 : 0), 0); continue; } }
    if (a.art === 'zu') { for (let k = 0; k < w; k++) set(x0 + k, y + 1, 0); continue; } if (a.art === 'froh') { for (let k = -1; k <= w; k++) set(x0 + k, y + (big && (k < 0 || k === w) ? 1 : 0), big || k >= 0 && k < w ? 0 : grund); continue; }
    const h = big ? a.o > 1.2 ? 4 : a.o < .7 ? 2 : 3 : a.o > 1.2 ? 3 : 2, y0 = y - (h > 3 ? 2 : 1); for (let r = 0; r < h; r++) for (let k = 0; k < w; k++) { const lid = r === 0 && big, innen = w > 2 ? k > 0 && k < w - 1 : a.sg > 0 ? k === 0 : k === w - 1; set(x0 + k, y0 + r, !big || w < 2 || lid || innen ? 0 : hl != null ? hl : grund); }
    if (big && Math.abs(a.br) > 10 && !gross && !glas) { const aus = a.sg > 0 ? 1 : -1, mi = a.sg > 0 ? x0 : x0 + w - 1; for (let k = -1; k <= w; k++) { set(x0 + k, y0 - 1, grund); set(x0 + k, y0 - 2, grund); } for (let k = -1; k < 2; k++) set(mi + aus * k, y0 - (k > 0 === a.br > 0 ? 2 : 1), 0); }
  } }
  const m = g.mund; if (!m) return; const xa = dx(m.a[0]), xb = dx(m.b[0]), w = Math.max(2, Math.round((xb - xa) * .9)), x0 = m.seite ? Math.round(xb) - w : Math.round((xa + xb - w) / 2), y = Math.round(dy((m.a[1] + m.b[1]) / 2) - .5), grund = frei(x0 - 2, y - 2, x0 + w + 1, y + (big ? 4 : 2)), zeile = (r, von, bis, v = 0) => { for (let k = von; k < bis; k++) set(x0 + k, y + r, v); };
  switch (m.m) {
    case 'zu': zeile(0, 0, w); break; case 'klein': zeile(0, 0, w); if (big) zeile(1, 1, w - (m.seite ? 0 : 1)); break; case 'weit': zeile(0, 0, w); zeile(1, 0, w); if (big) zeile(2, 1, w - (m.seite ? 0 : 1)); break;
    case 'rund': { const s = w > 3 ? 1 : 0; for (let r = 0; r < (big ? 4 : 2); r++) zeile(r - (big ? 1 : 0), s, m.seite ? w : w - s); break; } case 'lachen': zeile(big ? -1 : 0, m.seite ? -1 : -1, w + (m.seite ? 0 : 1)); zeile(big ? 0 : 1, 0, w); if (big) zeile(1, 1, w - (m.seite ? 0 : 1)); break;
    case 'zaehne': zeile(-1, 0, w); zeile(0, 0, w, big ? grund : 0); zeile(1, 0, w); if (big) zeile(0, 0, 1); break; case 'grimm': case 'traurig': zeile(0, 1, m.seite ? w : w - 1); set(x0, y + 1, 0); if (!m.seite) set(x0 + w - 1, y + 1, 0); break;
  }
}
const offen = q => q.mund || q.fx || q.hit || q.slash;
// fuer die Oberflaeche: Rolle je Farbe wie bei mcSlots, 3 heisst dort Spritefarbe
const slots = c => { const r = rollen(c, palette(c)), o = {}; for (let m = 1; m <= 8; m++) { const v = r[m + (m === M.BOTTOM || m === M.SHOES ? 32 : 0)]; o[m] = v === 3 ? 1 : v; } return o; };
F.PLUS = { slots, palette, zeichne, rollen, verwandt };
if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);

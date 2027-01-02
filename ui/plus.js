/* Sprite Forge - C64 Multicolor+
 * Zeichnet die Figur sechzehnfach fein und setzt daraus breite Doppelpunkte wie von Hand:
 *   - alle Sprites einer Figur teilen sich dieselben drei Farben, egal ob 1, 2 oder 4 Sprites
 *   - die dunkle gemeinsame Farbe trennt Arme, Beine, Kinn und Guertel, dazu auf Wunsch ein Umriss
 *   - Licht und Schatten nur dort, wo sich die drei Farben eines Sprites dafuer eignen
 *   - Augen, Nase und Mund werden auf den Punkt gesetzt
 * Farbnummern: 0 = MC1 (dunkel), 1 = Spritefarbe, 2 = MC2 (hell). */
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
// Haarfarbe: der Farbton zaehlt mehr als die Helligkeit, Pink wird Violett und nicht Braun
const haarton = (h, no) => { const p = lab(h); let b = 0, d = 9; LAB.forEach((q, i) => { if (no.includes(i)) return; const e = Math.hypot((p[0] - q[0]) * .55, (p[1] - q[1]) * 2.2, (p[2] - q[2]) * 2.2); if (e < d) { d = e; b = i; } }); return b; };
const glanz = c => c.kind === 'roboter' || VOLL.includes(c.top) && ['raumhelm', 'ritter'].includes(c.hat);
const VOLL = ['ruestung', 'raumanzug'], memo = new Map();
// Einfaches Multicolor: die Farben der Kleidung bleiben, die dunkelste der drei zeichnet zugleich Schatten und Trennlinien
const schlicht = c => !c.plus && c.sheet !== 'gesicht' && !F.isCreature(c.kind);
function palette(c) { // [MC1, Spritefarbe, MC2]
  if (F.istBw(c)) return [0, 1, 1]; // gezeichnet wird in Schwarz und Weiss, Farbnummer 2 faellt am Ende mit 1 zusammen
  if (!c.mcAuto) return c.mc.slice(0, 3); const key = JSON.stringify([!!c.plus, c.kind, c.top, c.bottom, c.hair, c.schuh, c.unten, c.kopf, c.face, c.colors, c.sheet, c.bein, c.hat]); if (memo.has(key)) return memo.get(key);
  const N = (hex, no = [], skin) => match(hex, C64, (q, j) => !no.includes(j), skin), tier = F.isCreature(c.kind), voll = glanz(c); let d = 0, a, l;
  if (tier) { a = N(c.colors.skin, [0]); const z = N(c.colors.accent, [0, a]); l = hell(z) > hell(a) + .03 ? z : LICHT[a] === a ? DUNKEL[a] : LICHT[a]; if (hell(l) < hell(a)) [a, l] = [l, a]; d = hell(a) > .62 && c.colors.shoes && hell(N(c.colors.shoes)) < .5 ? N(c.colors.shoes) : 0; if (d === a || d === l) d = 0; }
  else if (schlicht(c)) {
    [d, a, l] = F.mcEigen(c); if (c.kopf === 'normal' && ['mensch', 'zwerg', 'elf', 'zombie', 'vampir'].includes(c.kind)) { l = N(c.colors.skin, [0], true); if (a === l) a = hell(l) > .5 ? DUNKEL[l] : LICHT[l]; if (d === l || d === a) d = 0; }
    if (c.kopf === 'normal' && (F.HAT_ZU(c) || c.hair === 'glatze') && c.bottom !== 'keine') { const k = N(c.colors.bottom); if (k !== a && k !== l) d = k; } // verdeckte Haare zaehlen nicht, dann gibt die Hose den Ton an
    if (hell(d) > hell(a)) [d, a] = [a, d]; if (hell(d) > .7) { const k = DUNKEL[d]; d = k === a || k === l || hell(k) > .7 ? 11 : k; } if (hell(d) > hell(l)) d = [9, 11, 0].find(k => k !== a && k !== l && hell(k) < hell(l)) ?? 0;
  }
  else if (c.sheet === 'gesicht') { // Spritefarbe: Hut, sonst helle Haare, sonst Kleidung; dunkle Haare bekommen MC1
    const h = c.colors.hair, haar = c.kind === 'mensch' && c.kopf === 'normal' && c.hair !== 'glatze' && !F.HAT_ZU(c); l = c.kind === 'skelett' ? 1 : N(c.colors.skin, [0], true);
    a = F.HAT_ZU(c) ? N(c.colors.hat, [0]) : haar && lab(h)[0] > .5 ? haarton(h, [0, l]) : N(c.colors.top, [0]); if (haar && lab(h)[0] <= .5) { const k = N(h); if ([9, 11, 6, 2].includes(k) && k !== a && hell(k) < Math.min(hell(a), hell(l)) - .12 && lab(h)[0] > .3) d = k; }
    if (a === l) a = LICHT[l] === l || hell(l) > .5 ? DUNKEL[l] : LICHT[l]; if (a === d) d = 0; }
  else {
    const haut = c.kind === 'skelett' ? 1 : N(c.colors.skin, [0], true); a = N(c.top === 'frei' ? c.colors.skin : c.colors.top, [0], c.top === 'frei');
    if (voll) { a = a === 1 ? 15 : a; l = LICHT[a] === a ? 1 : LICHT[a]; if (hell(l) - hell(a) < .1) l = 1; } else l = haut;
    if (c.top === 'frei' || a === l) a = c.top === 'frei' ? DUNKEL[l] : hell(l) > .5 ? DUNKEL[l] : LICHT[l];
    // blonde, rote und helle Haare: die obere Spritefarbe folgt den Haaren, wenn das Oberteil sie sonst verfaelschen wuerde
    if (c.kind === 'mensch' && c.kopf === 'normal' && c.hair !== 'glatze' && !F.HAT_ZU(c) && !voll) { const h = lab(c.colors.hair), q = LAB[a]; if (h[0] > .5 && !([2, 9, 6].includes(N(c.colors.hair)) && hell(N(c.colors.hair)) < Math.min(hell(a), hell(l)) - .1) && Math.hypot(h[0] - q[0], (h[1] - q[1]) * 1.5, (h[2] - q[2]) * 1.5) > .2) a = haarton(c.colors.hair, [0, l]); }
    if (a === l) a = hell(l) > .5 ? DUNKEL[l] : LICHT[l];
    // die gemeinsame dunkle Farbe richtet sich nach Hose, Haaren oder Schuhen: braun, blau, dunkelgrau oder rot, sofern sie dunkler bleibt
    const passt = h => { const k = N(h); return [2, 6, 9, 11].includes(k) && !(k === 11 && lab(h)[0] < .36) && k !== a && k !== l && hell(k) < Math.min(hell(a), hell(l)) - .1 ? k : null; }, nackt = ['schurz', 'minirock', 'slip', 'badehose', 'hotpants', 'keine'].includes(c.bottom);
    const rot = c.kind === 'mensch' && c.kopf === 'normal' && c.hair !== 'glatze' && !F.HAT_ZU(c) ? passt(c.colors.hair) : null; // dunkle Haare geben den Ton an, Hose und Schuhe folgen
    d = rot ?? [!nackt && c.colors.bottom, c.hair !== 'glatze' && c.kind === 'mensch' && !F.HAT_ZU(c) && c.colors.hair, c.schuh !== 'barfuss' && c.colors.shoes].filter(Boolean).map(passt).find(k => k != null) ?? 0;
    if (a === d) a = LICHT[d];
  }
  if (a === 0) a = 11; if (l === d || l === 0) l = 15; const r = [d, a, l]; if (memo.size > 300) memo.clear(); memo.set(key, r); return r;
}
const BEIN = [P.NLEG, P.FLEG, P.SKIRT];
function rollen(c, pal) { // Material -> Farbnummer
  if (F.istBw(c)) { const t = {}; for (let m = 1; m <= 17; m++) { const own = m <= 8 && c.bwMap ? c.bwMap[F.COLOR_KEYS[m - 1]] : null; t[m] = own != null ? own : m === M.DARK || m === M.IRIS || m === M.IRON || m === M.ACCENT && !F.isCreature(c.kind) ? 0 : 1; } return t; }
  const tier = F.isCreature(c.kind), voll = glanz(c), t = {}, s = 1; const near = hex => { const z = [0, 1, 2]; return z.reduce((x, y) => { const p = lab(hex), e = i => { const q = LAB[pal[i]]; return Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.5, (p[2] - q[2]) * 1.5); }; return e(y) < e(x) ? y : x; }); };
  for (let m = 1; m <= 17; m++) {
    let v = near(hexOf(c, m)); if (m === M.DARK || m === M.IRIS) v = 0; if (m === M.WHITE || m === M.GREY || m === M.FX) v = hell(pal[s]) > hell(pal[2]) + .02 ? s : 2; if (m === M.IRON) v = 0; if (m === M.WOOD && v === 2 && !voll && !tier) v = s;
    if (tier) { if (m === M.SKIN) v = s; if (m === M.ACCENT) v = 2; } else { if (m === M.SKIN) v = 2; if (m === M.TOP && c.sheet !== 'gesicht') v = 1; if (m === M.HAIR && !voll && c.sheet === 'gesicht' && F.HAT_ZU(c) && v && lab(hexOf(c, m))[0] < .64 && match(hexOf(c, m), C64) !== pal[1]) v = 0; else if (m === M.HAIR && !voll) { const p = lab(hexOf(c, m))[0]; if (v === 2) { const h = lab(hexOf(c, m)), e = i => { const q = LAB[pal[i]]; return Math.hypot(h[0] - q[0], (h[1] - q[1]) * 1.5, (h[2] - q[2]) * 1.5); }; v = e(0) < e(s) ? 0 : s; } else if (v && p < .4 && hell(pal[v]) > .6) v = 0; } }
    if (!tier && !voll && [2, 3, 4, 5, 6].includes(m) && v === 2 && match(hexOf(c, m), C64) !== pal[2]) { const p = lab(hexOf(c, m))[0]; v = Math.abs(p - hell(pal[s])) < Math.abs(p - hell(pal[0])) || hell(pal[s]) < .5 && p > .5 ? s : 0; } // Stoff wird nie hautfarben
    if (!tier && m === M.BOTTOM && v === s && c.sheet !== 'gesicht' && ['hose', 'leggings', 'schlag', 'cargo', 'sport', 'kurzhose'].includes(c.bottom)) { const p = lab(hexOf(c, m)), q = lab(hexOf(c, M.TOP)); if (p[0] < .52 && Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.5, (p[2] - q[2]) * 1.5) > .12) v = 0; } // dunklere Hose hebt sich vom Oberteil ab
    if (schlicht(c) && m <= 8 && !(voll && m === M.SKIN)) { // jedes Teil nimmt die naechste der drei Farben, Stoff und Haare nicht die der Haut
      const e = i => { const p = lab(hexOf(c, m)), q = LAB[pal[i]]; return Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.5, (p[2] - q[2]) * 1.5); }, mensch = c.kopf === 'normal', da = m === M.SKIN ? mensch ? [2] : [0, 1, 2] : mensch && m !== M.ACCENT && m !== M.WEAPON ? [0, 1] : [0, 1, 2]; v = da.reduce((x, y) => e(y) < e(x) ? y : x);
    }
    const own = m <= 8 && c.mcMap ? c.mcMap[F.COLOR_KEYS[m - 1]] : null; if (own != null) v = own === 1 ? s : own; t[m] = v;
  } return t;
}
// Spalten- und Zeilenteilung aus layout() auf die feine Zeichnung umrechnen
// Raster in zwei Stufen: erst jeder vierte, dann jeder zweite Punkt
const ras = (q, a, b, x, y) => q > b ? (x + y) % 2 === 0 : q > a && y % 2 === 0 && (x + (y >> 1)) % 2 === 0;
const fein = l => { if (!l) return null; const n = l.length, o = new Float64Array(NS), k = n / NS; for (let i = 0; i < NS; i++) { const x = (i + .5) * k - .5, a = Math.max(0, Math.min(n - 2, Math.floor(x))), t = x - a; o[i] = l[a] + (l[a + 1] - l[a]) * t; } return o; };
function zeichne(c, base, i8, box, big) {
  const bwRand = F.istBw(c) && c.plusRand !== false, hoch = k => Float64Array.from({ length: NS }, (_, i) => V - (V - (i + .5) * V / NS) / k); // Platz fuer den Rahmen ueber dem Kopf
  const breit = Float64Array.from({ length: NS }, (_, i) => 28 + ((i + .5) * V / NS - 28) / (bwRand ? 1.1 : 1.2)), map = !big ? F.isCreature(c.kind) || c.sheet === 'gesicht' ? bwRand ? { ym: hoch(.94) } : null : bwRand ? { xm: breit, ym: hoch(.94) } : { xm: breit } : bwRand ? { xm: box && box.xm ? fein(box.xm) : null, ym: box && box.ym ? fein(box.ym) : hoch(.965), e: box && box.e || 0 } : box && (box.xm || box.ym || box.e) ? { xm: fein(box.xm), ym: fein(box.ym), e: box.e || 0 } : null, g = F.roh(c, base, i8, NS, map), W = big ? 24 : 12, H = big ? 42 : 21, cw = big ? 8 : 16, ch = big ? 4 : 8, ox = big ? -12 : -12, n = W * H;
  const mt = new Uint8Array(n), pt = new Uint8Array(n), fr = new Uint8Array(n), vv = new Float32Array(n), out = new Int8Array(n).fill(-1), pal = palette(c), rol = rollen(c, pal), z = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    z.clear(); let on = 0, tot = 0; for (let b = 0; b < ch; b++) for (let a = 0; a < cw; a++) { const X = x * cw + ox + a, Y = y * ch + b; tot++; if (X < 0 || X >= NS) continue; const q = Y * NS + X, m = g.m[q]; if (!m) continue; on++; const k = m * 32 + g.p[q]; let e = z.get(k); if (!e) z.set(k, e = [0, 0, 0]); e[0]++; e[1] += g.v[q]; e[2] += g.f[q]; }
    if (!on) continue; let best = null, bw = 0, duenn = 0; for (const [k, e] of z) { const m = k >> 5, p = k & 31, w = e[0] * (m === M.DARK || m === M.IRIS ? F.isCreature(c.kind) ? 1.25 : 1.9 : p === P.WEAPON || p === P.FX ? 1.5 : p === P.NARM ? 1.15 : m === M.WHITE && p === P.HEAD ? 1.5 : 1); if (p === P.WEAPON || p === P.FX) duenn += e[0]; if (w > bw) { bw = w; best = [k, e]; } }
    if (on < tot * .46 && duenn < tot * .24) continue; const i = y * W + x, [k, e] = best; mt[i] = k >> 5; pt[i] = k & 31; vv[i] = e[1] / e[0]; fr[i] = e[2] * 2 > e[0] ? 1 : 0;
  }
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x, basis = i => rol[mt[i]], rel = verwandt(pal[2], pal[1]), rel0 = verwandt(pal[1], pal[0]), dit = c.mcDither, bw = F.istBw(c), ton = {};
  const hinten = i => fr[i] || pt[i] === P.FARM || pt[i] === P.FLEG, ort = (x, y, i) => F.lage(x, y, (X, Y) => { const j = at(X, Y); return j >= 0 && mt[j] && pt[j] === pt[i] && (mt[j] === mt[i] || pt[i] !== P.HEAD && mt[j] !== M.DARK); }, 2), rand = c.plus && c.plusRand !== false && big;
  // Plastik mit drei Farben: Schatten hinten und unten, Lichtkante vorn und oben, hintere Glieder eine Stufe dunkler.
  // Dithering rastert nur den Uebergang zwischen Schatten und Flaeche.
  const nahe = {}, nah = m => nahe[m] ?? (nahe[m] = (() => { const h = lab(hexOf(c, m)), q = LAB[pal[1]]; return Math.hypot(h[1] - q[1], h[2] - q[2]) < .06; })()); // Lichtkante nur in der eigenen Farbe des Stoffs
  const plastik = (x, y, i, t, q) => {
    const m = mt[i], kopf = pt[i] === P.HEAD, p = ort(x, y, i), fern = hinten(i), chk = (x + y) % 2, dick = p.n >= (p.quer ? 4 : 3) + (rand ? 1 : 0), b = Math.max(1, Math.round(p.n * (p.quer ? .22 : .24)));
    const tief = t === 2 ? rel ? 1 : 0 : 0, licht = t === 1 && rel ? 2 : t === 0 && rel0 && !kopf && nah(m) ? 1 : t;
    if (fern && !F.isCreature(c.kind)) { if (t === 0) return 0; if (t === 2 && !rel) return p.n > 1 && p.s < p.n - 1 ? 0 : 2; return p.n > 2 && p.l === 0 && !p.quer ? t : tief; }
    if (fern) return dick && p.l === 0 ? t : t ? tief : 0;
    if (dick && p.s < b && !(kopf && q > -.3) || q < (t === 2 ? rel ? -1 : -1.75 : -1.3)) return tief;
    if (dit && dick && p.s < b + Math.max(1, Math.round(p.n * .3)) && chk) return tief;
    if (licht !== t && dick && (p.l === 0 && q > -.15 || q > 1)) return licht; if (dit && licht !== t && dick && p.l <= Math.round(p.n * .2) && chk) return licht;
    if (dit && chk && p.n > 1) { if (t && !dick && !p.s) return tief; if (!t && rel0 && p.l === 0 && p.n > 2) return 1; } return t; // schmale Teile im einzelnen Sprite und dunkler Stoff
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!mt[i]) continue; let t = basis(i), q = vv[i]; const fest = mt[i] >= 9 && mt[i] <= 12 || mt[i] === M.IRIS, s = 1; if (c.look !== 'real') q *= .9;
    if (bw) { // wie 1-Bit: weiss mit schwarzen Schatten, gerastert richtet sich die Dichte nach der Helligkeit des Stoffs
      const mm = mt[i], kopfhaut = pt[i] === P.HEAD && mm === M.SKIN; if (!fest && !kopfhaut) { const L = ton[mm] ?? (ton[mm] = lab(hexOf(c, mm))[0]); if (t && dit) { const h = L + q * .16; const p = ort(x, y, i), r = (p.s + .5) / p.n; if (p.n > 2 && r < (h < .22 ? .62 : h < .45 ? .46 : h < .6 ? .34 : .24) + (hinten(i) ? .25 : 0)) t = (x + y) % 2 ? 1 : 0; } else if (t) { if (q < (mm === M.HAIR ? -.45 : -1.15)) t = 0; } else if (q > .8) t = 1; } out[i] = t; continue; }
    if (c.sheet === 'gesicht' && !big) { out[i] = !fest && t === 0 && mt[i] !== M.HAIR && mt[i] !== M.HAT ? basis(i) : t; if (mt[i] === M.SKIN) out[i] = 2; continue; }
    if (!fest && c.sheet !== 'gesicht' && !(pt[i] === P.HEAD && mt[i] === M.SKIN) && pt[i] !== P.WEAPON && pt[i] !== P.FX) { out[i] = plastik(x, y, i, t, q); continue; }
    if (!fest) { if (t === 2) { if (rel ? q < -1 || fr[i] && q < -.35 : q < -1.75) t = rel ? s : 0; else if (dit && rel && ras(-q, .3, .75, x, y) && (big || pt[i] !== P.HEAD)) t = s; } else if (t) { if (q < -1.3) t = 0; else if (dit && ras(-q, .2, .62, x, y)) t = 0; else if (rel && q > .95) t = 2; else if (dit && rel && ras(q, .22, .6, x, y)) t = 2; } else if (rel0 && (mt[i] === M.HAIR && q > 1 || dit && [M.HAIR, M.BOTTOM, M.TOP, M.HAT, M.SHOES].includes(mt[i]) && ras(q, .35, .8, x, y))) t = 1; } out[i] = t;
  }
  // Trennlinien: das hintere Teil wird an der Kante dunkel, wenn beide gleich gefaerbt sind; duenne Teile bleiben heil
  // sind beide Beine dunkel, bleibt zwischen ihnen eine schmale Luecke
  const vorher = out.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!bw && vorher[i] === 0 && pt[i] === P.FLEG && big && [1, -1].some(d => { const j = at(x + d, y); return j >= 0 && pt[j] === P.NLEG && vorher[j] === 0; })) { out[i] = -1; mt[i] = 0; continue; } if (vorher[i] <= 0 || pt[i] === P.FX) continue; let cut = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const j = at(x + dx, y + dy), k = at(x - dx, y - dy); if (j < 0 || !mt[j] || pt[j] === P.FX) continue; const vor = pt[j] > pt[i] || pt[j] === P.NARM && pt[i] < P.NARM, stoff = pt[j] === pt[i] && mt[j] !== mt[i] && mt[j] < mt[i] && (dy || bw); if (c.sheet === 'gesicht' && !big) continue; if ((vor || stoff) && vorher[j] === vorher[i] && k >= 0 && pt[k] === pt[i]) cut = 1; } if (cut) out[i] = 0;
  }
  if (c.sheet === 'gesicht') zuege(c, g, out, mt, pt, W, H, cw, ch, ox, big, pal); else gesicht(c, g, out, mt, pt, W, H, cw, ch, ox, big);
  // Einzelne Punkte an die Umgebung angleichen, Augen bleiben
  if (!dit) { const q = out.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (q[i] < 0 || pt[i] === P.HEAD || pt[i] === P.WEAPON || pt[i] === P.FX) continue; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { const j = at(x + a, y + b); return j < 0 ? -1 : q[j]; }); if (nb.includes(q[i])) continue; const cnt = [0, 1, 2].map(v => nb.filter(n_ => n_ === v).length), k = cnt.indexOf(Math.max(...cnt)); if (cnt[k] > 2) out[i] = k; } }
  if (c.plus && c.plusRand !== false && (big || bw)) { const q = out.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (q[i] >= 0) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = at(x + a, y + b); if (j >= 0 && q[j] > 0 && (bw || pt[j] !== P.FX && pt[j] !== P.WEAPON)) { out[i] = 0; break; } } } }
  if (bw) { // Luecken zwischen Armen und Koerper schwarz fuellen, nichts schimmert durch
    const g = new Uint8Array(n), l = [], go = (x, y) => { const i = at(x, y); if (i < 0 || g[i] || out[i] >= 0) return; g[i] = 1; l.push([x, y]); }; for (let x = 0; x < W; x++) { go(x, 0); go(x, H - 1); } for (let y = 0; y < H; y++) { go(0, y); go(W - 1, y); } while (l.length) { const [x, y] = l.pop(); go(x + 1, y); go(x - 1, y); go(x, y + 1); go(x, y - 1); }
    for (let i = 0; i < n; i++) if (out[i] > 0) out[i] = 1; else if (out[i] < 0 && !g[i]) out[i] = 0;
  }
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
// Menschengesicht aus 2 oder 4 Sprites: alles Aufgemalte weg, dann Augen, Brille, Brauen, Nase und Mund auf ganze Punkte
function vonHand(c, g, out, mt, pt, W, H, dx, dy, pal) {
  const drin = (x, y) => x >= 0 && y >= 0 && x < W && y < H, kopf = (x, y) => drin(x, y) && out[y * W + x] >= 0 && pt[y * W + x] === P.HEAD, set = (x, y, v) => { if (kopf(x, y)) out[y * W + x] = v; }, mund = g.mund, bartY = mund ? Math.round(dy(mund.a[1])) - 1 : H, haarV = rollen(c, pal)[M.HAIR], bart = c.sex !== 'w' && ['vollbart', 'kinnbart'].includes(c.face);
  const weg = [M.DARK, M.IRIS, M.WHITE, M.RED, M.GREY, M.FX, M.BLUE]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (out[i] < 0 || pt[i] !== P.HEAD) continue; if (mt[i] === M.SKIN) { if (out[i] === 0) out[i] = 2; continue; } if (!weg.includes(mt[i])) continue; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => drin(x + a, y + b) && out[(y + b) * W + x + a] >= 0 && mt[(y + b) * W + x + a]).length; if (nb < 2) { out[i] = -1; mt[i] = 0; } else out[i] = bart && y >= bartY ? haarV : 2; }
  // Kieferlinie: durchgehend direkt unter dem Kopf, sonst bleibt der Hals frei von losen Punkten
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (out[i] >= 0 && pt[i] === P.TORSO && mt[i] === M.SKIN && !(y < H - 1 && mt[i + W] && mt[i + W] !== M.SKIN && out[i] === 0 && pt[i - W] !== P.HEAD)) out[i] = pt[i - W] === P.HEAD && out[i - W] >= 0 ? 0 : 2; }
  const l = g.zuege, t = c.brille || 'keine', dunkel = ['sonnen', 'drei'].includes(t), rahmen = ['brille', 'rund', 'schutz', 'monokel'].includes(t), y = Math.round(l.reduce((s, a) => s + dy(a.q[1]), 0) / l.length - .5), rand = (() => { let v = -1; for (let x = 0; x < W; x++) if (kopf(x, y)) v = x; return v; })(), links = (() => { for (let x = 0; x < W; x++) if (kopf(x, y)) return x; return 0; })(), licht = [1, 2].find(i => [1, 15].includes(pal[i]) && i !== 2), weiss = licht ?? 2;
  const paar = l.length === 2 && l[0].s === l[1].s, gross = l.some(a => a.b > 6); let L; if (paar) { const mi = Math.round((dx(l[0].q[0]) + dx(l[1].q[0])) / 2); L = [{ x: mi - 3, w: 2 }, { x: mi + 1, w: 2 }]; } else if (l.length === 2) { const b = Math.min(rand - 1, Math.round(dx(l[1].q[0]) - .5)), a = Math.min(b - 3, Math.round(dx(l[0].q[0]) - 1)); L = [{ x: a, w: 2 }, { x: b, w: 1 }]; } else if (gross) { const w = 4; L = [{ x: Math.min(rand - w, Math.round(dx(l[0].q[0]) - w / 2)), w }]; } else if (l.length === 1) L = [{ x: Math.min(rand - 3, Math.round(dx(l[0].q[0]) - 1)), w: 2 }]; else L = l.map(a => ({ x: Math.round(dx(a.q[0]) - 1), w: a.b > 3.4 ? 2 : 1, y: Math.round(dy(a.q[1]) - .5) }));
  const n = L.length, erst = L[0], letzt = L[n - 1], einAuge = n === 1 && !gross, vorX = letzt.x + letzt.w;
  if (t === 'cyber') { for (let x = links; x <= rand; x++) { set(x, y - 1, 0); set(x, y, x > links + (paar ? 1 : 3) && x < rand ? weiss === 2 ? 1 : weiss : 0); set(x, y + 1, 0); } }
  else if (dunkel) { // Buegel und Steg nur in der oberen Reihe, zwischen den Glaesern bleibt Haut
    for (let x = paar ? links + 1 : links + 2; x < (einAuge ? vorX : paar ? rand : vorX); x++) set(x, y - 1, 0); L.forEach((e, k) => { const aussen = paar && k ? 0 : 1, a = e.x - (paar ? aussen : e.w > 1 ? 1 : 0), b = e.x + e.w - 1 + (paar && k ? 1 : 0); for (let x = a; x <= b; x++) { set(x, y - 1, 0); set(x, y, 0); set(x, y + 1, 0); } for (let x = a + (paar && !k || !paar ? 1 : 0); x <= b - (paar && k ? 1 : 0); x++) set(x, y + 2, 0); if (b - a > 1) set(a + (k ? 1 : 0), y, weiss === 2 ? 1 : weiss); });
  } else l.forEach((a, k) => { const e = L[k], yy = e.y ?? y, innen = paar ? k ? 0 : e.w - 1 : e.w > 2 ? null : e.w - 1; if (t === 'klappe' && paar && k) { for (let r = -1; r < 3; r++) for (let q = 0; q < 3; q++) if (r < 2 || q < 2) set(e.x - (r === 2 ? 0 : 0) + q, yy + r, 0); for (let x = links; x <= rand; x++) set(x, yy - 2, 0); return; } if (t === 'klappe' && !paar && a.sg > 0) { for (let r = -1; r < 3; r++) for (let q = 0; q <= e.w; q++) set(e.x + q, yy + r, 0); return; }
      const reihe = (r, v, von = 0, bis = e.w) => { for (let q = von; q < bis; q++) set(e.x + q, yy + r, v); }; if (a.art === 'zu') { reihe(1, 0); if (a.br > 10) reihe(0, 2); } else if (a.art === 'froh') { reihe(0, 0); if (paar) set(k ? e.x + e.w : e.x - 1, yy + 1, 0); else set(e.x - 1, yy + 1, 0); }
      else { const weit = a.o > 1.2, eng = a.o < .85; reihe(weit ? -2 : -1, 0); for (let r = weit ? -1 : 0; r < (eng ? 1 : 2); r++) for (let q = 0; q < e.w; q++) set(e.x + q, yy + r, innen == null ? q > 0 && q < 3 ? 0 : weiss : q === innen && !(weit && r < 0) ? 0 : e.w > 1 ? weiss : 2); if (weit) reihe(2, weiss === 2 ? 2 : 0); }
      if (rahmen && (t !== 'monokel' || k === n - 1)) { const a0 = e.x - 1, b0 = e.x + e.w; reihe(-2, 0); reihe(3, 0); for (let r = -1; r < 3; r++) { if (!paar || !k) set(a0, yy + r, 0); if (k === n - 1 && !(einAuge)) set(b0, yy + r, 0); else if (einAuge) set(b0, yy + r, 0); } }
      else if (Math.abs(a.br) > 10 && !gross) { const zorn = a.br > 0, i0 = paar ? k ? e.x : e.x + e.w - 1 : e.x + e.w - 1, r = paar && k ? 1 : -1; for (let q = -1; q < 3; q++) { const h = zorn ? q < 0 ? 1 : q < 1 ? 2 : 3 : q < 1 ? 4 : q < 2 ? 3 : 2; set(i0 + r * q, yy - h, 0); } }
      else if (a.o > 1.2 && !gross) reihe(-4, 0); });
  if (rahmen && t !== 'monokel') { if (n > 1) for (let x = erst.x + erst.w; x < letzt.x; x++) set(x, y - (paar ? 1 : 1), 0); for (let x = links + 1; x < erst.x - 1; x++) set(x, y - 1, 0); if (paar) for (let x = vorX + 1; x < rand; x++) set(x, y - 1, 0); }
  if (!mund) return; const xa = dx(mund.a[0]), xb = dx(mund.b[0]), my = Math.max(y + 5, Math.round(dy((mund.a[1] + mund.b[1]) / 2) - .5)), rm = (() => { let v = -1; for (let x = 0; x < W; x++) if (kopf(x, my)) v = x; return v; })(), mitte = paar ? Math.round((xa + xb) / 2) : 0, breit = { zu: 2, klein: 2, rund: 2, weit: 4, lachen: 4, zaehne: 4, grimm: 4, traurig: 2 }[mund.m] || 2, w = mund.seite ? Math.max(2, breit - 1) : paar ? breit : Math.max(2, breit - 1), m0 = mund.seite ? rm - w : paar ? mitte - w / 2 : Math.min(rm - w, Math.round((xa + xb - w) / 2)), z = (r, v, a = 0, b = w) => { for (let q = a; q < b; q++) set(m0 + q, my + r, v); }, hellM = licht ?? 2;
  if (rel_(pal) && !paar === false && c.kind !== 'affe') { set(mitte - 1, y + 3, 1); set(mitte, y + 3, 1); } // Nasenschatten nur, wenn die Spritefarbe ein Hautschatten ist
  switch (mund.m) { case 'zu': z(0, 0); break; case 'klein': z(0, 0); z(1, 0); break; case 'rund': z(-1, 0); z(0, 0); z(1, 0); break; case 'weit': z(0, 0); z(1, 0, mund.seite ? 0 : 1, mund.seite ? w : w - 1); z(2, 0, mund.seite ? 0 : 1, mund.seite ? w : w - 1); break; case 'lachen': set(m0 - 1, my - 1, 0); if (!mund.seite) set(m0 + w, my - 1, 0); z(0, 0); z(1, 0, mund.seite ? 0 : 1, mund.seite ? w : w - 1); if (licht != null) z(0, hellM); break; case 'zaehne': z(-1, 0); z(0, hellM); z(1, 0); set(m0, my, 0); if (!mund.seite) set(m0 + w - 1, my, 0); break; case 'grimm': case 'traurig': z(0, 0); set(m0 - 1, my + 1, 0); if (!mund.seite) set(m0 + w, my + 1, 0); break; }
}
const rel_ = pal => verwandt(pal[2], pal[1]) && hell(pal[1]) < hell(pal[2]);
// Dialoggesicht: Augen und Mund auf ganze Punkte setzen, beide Augen gleich
function zuege(c, g, out, mt, pt, W, H, cw, ch, ox, big, pal) {
  const DU = [M.DARK, M.IRIS, M.WHITE, M.RED], dx = X => (g.X(X) - ox) / cw, dy = Y => g.Y(Y) / ch, drin = (x, y) => x >= 0 && y >= 0 && x < W && y < H, set = (x, y, v) => { if (drin(x, y) && out[y * W + x] >= 0) out[y * W + x] = v; };
  // einzelne dunkle Punkte, die vor dem Gesicht in der Luft stehen, weg
  for (let n = 0; n < 2; n++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (out[i] < 0 || pt[i] !== P.HEAD || !DU.includes(mt[i])) continue; const v = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => drin(x + a, y + b) && out[(y + b) * W + x + a] >= 0).length; if (v < 2) { out[i] = -1; mt[i] = 0; } }
  const frei = (x0, y0, x1, y1) => { const n = [0, 0, 0, 0], l = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (!drin(x, y) || out[i] < 0 || pt[i] !== P.HEAD) continue; if (DU.includes(mt[i])) l.push(i); else if (out[i]) n[out[i]]++; } const v = n.indexOf(Math.max(...n)); if (v) l.forEach(i => out[i] = v); return v; };
  const mensch = c.kopf === 'normal' && !F.isCreature(c.kind) && !['roboter', 'skelett', 'alien'].includes(c.kind), glas = c.brille && !['keine', 'stirn', 'klappe', 'sonnen', 'drei', 'cyber'].includes(c.brille), voll = ['sonnen', 'drei', 'cyber'].includes(c.brille);
  if (mensch && big && g.zuege) { vonHand(c, g, out, mt, pt, W, H, dx, dy, pal); return; }
  if (mensch && (!big || glas)) for (let i = 0; i < W * H; i++) if (out[i] >= 0 && pt[i] === P.HEAD && DU.includes(mt[i])) out[i] = 2; // aufgemalte Zuege weg, alles folgt von Hand
  if (g.zuege && (!voll || !big && mensch)) { const l = g.zuege, gross = l.some(a => a.b > 6), ey = l.length === 2 ? Math.round((dy(l[0].q[1]) + dy(l[1].q[1])) / 2 - .5) : null; for (const a of l) {
    const X = dx(a.q[0]), y = ey != null ? ey : Math.round(dy(a.q[1]) - .5), b = Math.max(1, Math.round(a.b * 2 * (big ? 24 : 12) / 64 * (big ? .75 : .5))), w = gross ? Math.max(2, b) : big && a.s > .5 && !(glas && c.spr === 2) ? 2 : 1, rand = (() => { let v = -1; for (let x = 0; x < W; x++) if (drin(x, y) && out[y * W + x] >= 0 && pt[y * W + x] === P.HEAD) v = x; return v; })(), paar = l.length === 2 && l[0].s === l[1].s && l[0].s === 1, mi = paar ? Math.round((dx(l[0].q[0]) + dx(l[1].q[0])) / 2) : 0, luft = paar ? Math.max(1, Math.round((dx(l[1].q[0]) - dx(l[0].q[0])) / 2 - w / 2)) : 0, x0 = paar ? a === l[0] ? mi - luft - w : mi + luft : Math.min(Math.round(X - w / 2), l.length === 1 && !gross && rand > 0 ? rand - w - (big ? 1 : 0) : 99), hh = Math.ceil(a.h * H / 64) + 1, grund = frei(Math.floor(X - w / 2 - 1), y - hh, Math.ceil(X + w / 2 + 1), y + hh), hl = [1, 2].filter(i => [1, 15].includes(pal[i]) && i !== grund).find(i => hell(pal[i]) > hell(pal[grund]) + .12);
    if (voll) { for (let k = -1; k <= w; k++) { set(x0 + k, y - 1, 0); set(x0 + k, y, 0); } if (l.length > 1 && a === l[0]) for (let x = x0; x < dx(l[1].q[0]); x++) set(x, y - 1, 0); continue; }
    if (glas && big) { const o = c.spr === 4 ? 1 : 0; for (let k = -1; k <= w; k++) { set(x0 + k, y - 2, 0); if (o) set(x0 + k, y + 2, 0); } if (o) for (let r = -1; r < 2; r++) { set(x0 - 1, y + r, 0); set(x0 + w, y + r, 0); } if (l.length > 1 && a === l[0]) for (let x = x0 + w; x < (paar ? mi + luft : dx(l[1].q[0]) - 1); x++) set(x, y - (o ? 1 : 2), 0);
      if (o) { for (let r = -1; r < 2; r++) for (let k = 0; k < w; k++) set(x0 + k, y + r, hl != null ? hl : grund); if (a.art === 'auf') { const X = a.sg > 0 ? x0 + w - 1 : x0; set(X, y, 0); set(X, y + (a.o > 1.2 ? -1 : 1), 0); } else for (let k = 0; k < w; k++) set(x0 + k, y + (a.art === 'zu' ? 1 : 0), 0); continue; } }
    if (!big && mensch) for (let k = -1; k <= w; k++) for (const r of [-2, -1, 0]) { const i = (y + r) * W + x0 + k; if (drin(x0 + k, y + r) && mt[i] === M.HAIR && out[i] === 0 && pt[i] === P.HEAD) out[i] = 2; } // dunkler Pony verdeckt die Augen nicht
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
// fuer die Oberflaeche: Rolle je Farbe wie bei mcSlots
const slots = c => { const r = rollen(c, palette(c)), o = {}; for (let m = 1; m <= 8; m++) { o[m] = r[m]; } return o; };
F.PLUS = { slots, palette, zeichne, rollen, verwandt };
if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);

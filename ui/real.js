/* Sprite Forge - realer Stil und Manga-Stil
 * Menschenaehnliche Figuren als Skelett mit natuerlichen Proportionen. Gerechnet wird in einem
 * Feld von 64 x 64 Einheiten, gezeichnet direkt in der Zielgroesse. Jeder Koerperteil ist ein
 * runder Koerper mit Oberflaechenrichtung, daraus entsteht das Licht. Blick immer nach rechts. */
(root => {
'use strict';
const F = root.Forge || require('./core.js'), { M, P, TOPS, PANTS, GOWNS } = F, V = 64, D2R = Math.PI / 180;
const sin = a => Math.sin(a * D2R), cos = a => Math.cos(a * D2R), mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Leinwand ---------- */
let MAP = null; // andere Spalten- und Zeilenteilung fuer schmale C64-Sprites, siehe layout() in core.js
class Pic {
  constructor(N) { this.xm = MAP && MAP.xm; this.ym = MAP && MAP.ym; this.N = N; this.k = N / V; const n = N * N; this.m = new Uint8Array(n); this.p = new Uint8Array(n); this.f = new Uint8Array(n); this.v = new Float32Array(n); this.sc = N / 16; }
  put(i, m, p, far, nx, ny, nz, add) { this.m[i] = m; this.p[i] = p; this.f[i] = far ? 1 : 0; this.v[i] = (nx * .42 - ny * .62 + nz * .5 - .46) * 2.7 + (add || 0) - (far ? .55 : 0); }
  // Welt -> Bildpunkt
  X(x) { return this.xm ? this.inv(this.xm, x) : x * this.k; }
  Y(y) { return this.ym ? this.inv(this.ym, y) : y * this.k; }
  inv(t, w) { const n = t.length; if (w <= t[0]) return .5 + (w - t[0]) / (t[1] - t[0]); for (let i = 1; i < n; i++) if (w <= t[i]) return i - .5 + (w - t[i - 1]) / (t[i] - t[i - 1]); return n - .5 + (w - t[n - 1]) / (t[n - 1] - t[n - 2]); }
  each(x0, y0, x1, y1, fn) { const { N, k } = this; if (this.xm || this.ym) { const xm = this.xm, ym = this.ym; for (let y = 0; y < N; y++) { const wy = ym ? ym[y] : (y + .5) / k; if (wy < y0 - 1 || wy > y1 + 1) continue; for (let x = 0; x < N; x++) { const wx = xm ? xm[x] : (x + .5) / k; if (wx >= x0 - 1.5 && wx <= x1 + 1.5) fn(wx, wy, y * N + x); } } return; } for (let y = Math.max(0, Math.floor(y0 * k)); y <= Math.min(N - 1, Math.ceil(y1 * k)); y++) for (let x = Math.max(0, Math.floor(x0 * k)); x <= Math.min(N - 1, Math.ceil(x1 * k)); x++) fn((x + .5) / k, (y + .5) / k, y * N + x); }
  // Kegelstumpf mit runden Enden
  cap(p, m, a, r0, b, r1, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1e-6, l = Math.sqrt(L), R = Math.max(r0, r1), min = (this.xm || this.ym ? .66 : .52) / this.k;
    this.each(Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R, (x, y, i) => {
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1), r = Math.max(min, mix(r0, r1, t) + (o.bulge ? o.bulge * Math.sin(Math.PI * clamp(t * (o.at || 1), 0, 1)) : 0)), ex = x - a[0] - dx * t, ey = y - a[1] - dy * t, d = Math.hypot(ex, ey);
      if (d > r) return; if (o.from && t < o.from || o.to && t > o.to) return; if (o.over && !o.over.includes(this.p[i])) return;
      const side = (dx * ey - dy * ex) / l / r, ax = (ex * dx + ey * dy) / l / r * (o.ends || .25), nx = -dy / l * side + dx / l * ax, ny = dx / l * side + dy / l * ax; this.put(i, typeof m === 'function' ? m(t, side, x, y) : m, p, o.far, nx, ny, Math.sqrt(Math.max(0, 1 - side * side - ax * ax)), (o.add || 0) + (o.tex ? o.tex(t, side, x, y) : 0)); if (o.flat) this.v[i] = o.tex(t, side, x, y) + (o.add || 0) - (o.far ? .55 : 0);
    });
  }
  ell(p, m, c, rx, ry, rot = 0, o = {}) {
    const R = Math.max(rx, ry), s = sin(rot), q = cos(rot);
    this.each(c[0] - R, c[1] - R, c[0] + R, c[1] + R, (x, y, i) => { const X = (x - c[0]) * q + (y - c[1]) * s, Y = -(x - c[0]) * s + (y - c[1]) * q, u = X / rx, w = Y / ry, d = u * u + w * w; if (d > 1 || o.clip && !o.clip(X, Y) || o.over && !o.over.includes(this.p[i])) return; this.put(i, typeof m === 'function' ? m(u, w, x, y) : m, p, o.far, u * q - w * s, u * s + w * q, Math.sqrt(1 - d), (o.add || 0) + (o.tex ? o.tex(u, w, x, y) : 0)); });
  }
  poly(p, m, pts, o = {}) {
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), w = x1 - x0 || 1;
    this.each(x0, Math.min(...ys), x1, Math.max(...ys), (x, y, i) => { let c = false; for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) if (pts[a][1] > y !== pts[b][1] > y && x < (pts[b][0] - pts[a][0]) * (y - pts[a][1]) / (pts[b][1] - pts[a][1]) + pts[a][0]) c = !c; if (!c || o.over && !o.over.includes(this.p[i])) return; const u = ((x - x0) / w * 2 - 1) * .7; this.put(i, m, p, o.far, u, -.25, Math.sqrt(1 - u * u), (o.add || 0) + (o.tex ? o.tex(x, y) : 0)); });
  }
  // kleiner Punkt oder Strich, mindestens ein Bildpunkt; Licht bleibt, ausser add ist gesetzt
  dot(p, m, c, w, h, add, only) { const { N, k } = this, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), x0 = Math.round(this.X(c[0]) - W / 2), y0 = Math.round(this.Y(c[1]) - H / 2); for (let y = y0; y < y0 + H; y++) for (let x = x0; x < x0 + W; x++) { if (x < 0 || y < 0 || x >= N || y >= N) continue; const i = y * N + x; if (!this.m[i] || only && !only.includes(this.m[i])) continue; if (m) { this.m[i] = m; this.p[i] = p; } if (add != null) this.v[i] = add; } }
}

/* ---------- Koerper ---------- */
// Brustgroesse ist nur bei erwachsenen Figuren waehlbar, junge und kleine bleiben flach
const HOCH = { hirsch: 4, einhorn: 4, hase: 4, stier: 2, ziege: 2, monitor: 2, hai: 2.5, pferd: 2, drache: 1.5, eule: 2, biene: 2, fliege: 2, flamme: 2, fuchs: 2, wolf: 2, loewe: 2, kuerbis: 1.5, pilz: 1.5, puppe: 1.5, tiger: 1.5, katze: 1.5, fisch: 2, tintenfisch: 1.5, zyklop: 1.5 };
const bust = c => c.sex !== 'w' ? 0 : c.age === 'jung' || c.size === 'klein' ? .5 : { klein: .6, normal: 1, gross: 1.5 }[c.brust] || 1;
function body(c, tiny) {
  const w = c.sex === 'w', kind = c.kind, b = { schlank: .84, normal: 1, muskel: 1.17, maechtig: 1.38 }[c.build] * (w ? .88 : 1), hatUp = Math.max(F.headUp(c), HOCH[c.kopf] || 0);
  let s = { gross: 1, mittel: .84, klein: .64 }[c.size], head = { gross: 1, mittel: .95, klein: .86 }[c.size]; if (c.age === 'jung') { s *= .88; }
  if (kind === 'goblin') { head *= 1.14; s *= .95; } if (kind === 'alien') head *= 1.12; if (kind === 'monster') head *= 1.12;
  if (hatUp > 1 && c.size === 'gross') s *= hatUp > 3 ? .85 : hatUp > 2 ? .9 : .94;
  const cm = c.look === 'comic', mg = cm || c.look === 'manga'; if (cm) { head *= tiny ? 2.72 : 2.46; s *= (tiny ? 1 : .96) * (hatUp > 3 ? .9 : hatUp > 1 ? .94 : 1); if (hatUp > 3) head *= .84; else if (hatUp > 2) head *= .9; else if (hatUp > 1) head *= .95; } else if (mg) { head *= tiny ? 1.95 : 1.74; s *= (tiny ? .78 : .86) * (hatUp > 3 ? .93 : hatUp > 1 ? .96 : 1); } const L = cm ? c.plus ? F.bigC64(c) ? 1 : .84 : tiny ? .56 : .62 : mg && (!tiny || c.plus) ? c.plus ? 1.3 : 1.06 : 1, slim = cm ? tiny ? 1.4 : 1.22 : mg ? .84 : 1;
  // C64 aus mehreren Sprites: ein Multicolor-Punkt ist zwei Pixel breit, duenne Arme und Beine wuerden dort zerfallen
  const gr = F.bigC64(c), rz = F.resOf(c), kr = kind === 'skelett' ? 0 : gr ? (c.plus ? cm ? .8 : .62 : c.mode === 'multi' ? 1 : .5) : cm ? 0 : F.isC64(c) ? (c.mode === 'multi' ? .95 : .75) : rz <= 16 ? .7 : (rz === 32 ? .4 : .28) + (mg ? .1 : 0); if (kr && gr) { head *= 1 - (cm ? .13 : mg ? .04 : 0) * kr; s *= 1 + (cm ? .08 : 0) * kr; }
  if (c.plus) { if (cm) { head *= F.bigC64(c) ? .78 : .84; } else head *= (mg ? .9 : 1.42) * (F.bigC64(c) ? 1 : mg ? 1.06 : 1.16); s *= cm ? .9 : .95; }
  const thin = kind === 'skelett' ? .5 : 1, bw = b * s * slim;
  const o = { w, s, b, head, kind, thin, mg, cm, tiny, bust: bust(c), neck: (cm ? .9 : mg ? 2.5 : 1.9) * s, spine: 17 * s * (cm ? .76 : mg ? .94 : 1) * (b > 1.3 ? 1.04 : 1), thigh: 14.2 * s * L, shin: 13.4 * s * L, up: 10 * s * (cm ? .7 : 1), fo: 8.9 * s * (cm ? .66 : 1), foot: 5.4 * s * (w ? .9 : 1) * (cm ? 1.12 : 1), ank: 1.7 * s,
    rTh: [4.1 * bw * (w ? 1.1 : 1), 2.7 * bw], rSh: [2.5 * bw, 1.55 * bw], rUp: [2.35 * bw, 1.8 * bw], rFo: [1.9 * bw, 1.2 * bw], rHa: 1.75 * s * Math.min(b, 1.2) * (cm ? tiny ? 1.6 : 1.35 : 1), chest: 5.9 * s * (cm ? 1.08 : 1) * mix(1, b, .85) * (w ? .92 : 1), waist: 4.3 * s * (cm ? 1.22 : 1) * mix(1, b, .6) * (w ? .8 : 1) * (mg ? .88 : 1), hip: 4.7 * s * (cm ? 1.1 : 1) * mix(1, b, .5) * (w ? 1.12 : 1), sh: s * mix(1, b, .8) * (w ? .88 : 1) * (cm ? tiny ? 1.4 : 1.16 : 1), rNe: 1.85 * bw * (mg ? .82 : 1) };
  if (c.plus && !cm) { o.foot *= 1.25; o.sh *= 1.1; o.neck *= .8; }
  if (kr) { const f = (k, v) => { o[k] = Array.isArray(o[k]) ? o[k].map((r, i) => Math.max(r, r * (1 + (v[i] - 1) * kr))) : o[k] * (1 + (v - 1) * kr); }, z = b > 1.1 ? .55 : 1, m = v => 1 + (v - 1) * z; f('rUp', [m(1.55), m(1.7)]); f('rFo', [m(1.7), m(2)]); f('rTh', [m(cm ? 1.12 : 1.3), m(cm ? 1.25 : 1.55)]); f('rSh', [m(cm ? 1.2 : 1.5), m(cm ? 1.4 : 1.7)]); if (cm) { f('thigh', 1.17); f('shin', 1.17); } f('rHa', m(1.4)); f('chest', m(mg && !cm ? 1.42 : 1.36)); f('waist', m(mg && !cm ? 1.6 : 1.42)); f('hip', m(cm ? 1.14 : 1.28)); f('sh', m(1.22)); f('rNe', m(1.5)); }
  return o;
}

/* ---------- Posen: Winkel in Grad, 0 = haengt nach unten, + = nach vorn ----------
 * sp/ch Neigung unterer/oberer Ruecken, nk Kopf, nS/nE naher Arm (Schulter, Ellbogen), fS/fE ferner Arm,
 * nH/nK nahes Bein (Huefte, Knie), fH/fK fernes Bein, nF/fF Fuss (Zahl = Neigung, 'k' = am Schienbein), tw Drehung, rot ganzer Koerper, air Abstand vom Boden, wa Waffenwinkel */
const BASE = { sp: 2, ch: 2, nk: -3, nS: -6, nE: 16, fS: 8, fE: 18, nH: -7, nK: 4, fH: 9, fK: 7, nF: 0, fF: 0, tw: 0, rot: 0, air: 0, br: 0, x: 0, wa: 0, wind: 0 };
const GUARD = { sp: 5, ch: 3, nk: -4, nS: 34, nE: 104, fS: 58, fE: 84, nH: -20, nK: 24, fH: 27, fK: 26 };
const CROUCH = { sp: 16, ch: 8, nk: -16, nH: 62, nK: 128, fH: 96, fK: 112, nF: 0, fF: 0, nS: 40, nE: 96, fS: 62, fE: 78 };
const BR = [0, .3, .72, 1, .94, .62, .28, .06];
const RUN = { H: [33, 16, -6, -28, -24, 6, 38, 46], K: [16, 32, 22, 14, 64, 104, 82, 38], F: [-12, 0, 0, 34, 40, 'k', 'k', -6] };
const seq = (base, list) => list.map(p => ({ ...BASE, ...base, ...p }));
const POSES = {
  idle: () => BR.map(b => ({ ...BASE, br: b })),
  walk: () => RUN.H.map((h, i) => { const q = (i + 4) % 8, s = cos(i * 45 - 10); return { ...BASE, sp: 9, ch: 5, nk: -11, nH: h, nK: RUN.K[i], nF: RUN.F[i], fH: RUN.H[q], fK: RUN.K[q], fF: RUN.F[q], nS: -s * 46 + 2, nE: 84 + s * 10, fS: s * 46 + 6, fE: 84 - s * 10, tw: -s * .35, air: i % 4 === 3 ? 1.6 : 0, wind: 1, armed: i % 4 < 2 ? 0 : -1 }; }),
  gehen: () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const H = [25, 15, 3, -10, -22, -15, 9, 25], K = [5, 15, 8, 5, 14, 48, 54, 22], F_ = [-14, 0, 0, 4, 24, 'k', 'k', -8], q = (i + 4) % 8, s = cos(i * 45 - 8); return { ...BASE, sp: 3, ch: 2, nk: -4, nH: H[i], nK: K[i], nF: F_[i], fH: H[q], fK: K[q], fF: F_[q], nS: -s * 24, nE: 17 + Math.max(0, -s) * 12, fS: s * 24 + 3, fE: 17 + Math.max(0, s) * 12, tw: -s * .2, wind: .35 }; }),
  shoot: () => [0, 1, 2, 2, 1, .4, 0, 0].map((r, i) => ({ ...BASE, sp: 3 - r * 2.5, nH: -17, nK: 7, fH: 19, fK: 14, aim: 1, nS: 88 + r * 4, nE: 2 + r * 6, fS: 78 + r * 3, fE: 14 + r * 5, tw: .55, fx: [0, 1, 2, 2, 0, 0, 0, 0][i], x: -3 })),
  kneel: () => BR.map(b => ({ ...BASE, sp: 5, br: b, nH: 86, nK: 86, fH: -9, fK: 88, fF: 60, nS: 30, nE: 46, fS: 34, fE: 40 })),
  kneelshoot: () => POSES.shoot().map(p => ({ ...p, nH: 86, nK: 86, fH: -9, fK: 88, fF: 60, nF: 0, x: -4 })),
  // Krabbeln auf Haenden und Knien: Kreuzgang, Haende und Knie werden in solve() auf den Boden gerechnet
  crawl: () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ ...BASE, crawl: 1, t: i / 8, sp: 73 + sin(i * 90) * 1.6, ch: -2 + sin(i * 90 + 60) * 1.6, nk: -62 + sin(i * 90) * 2, tw: sin(i * 45 + 60) * .3, nF: 'k', fF: 'k', x: -4 })),
  crawlshoot: () => POSES.crawl().map((p, i) => ({ ...p, nS: 62, nE: 30, aim: 1, fx: [0, 1, 2, 0, 0, 1, 2, 0][i], x: -10 })),
  jump: () => seq({ sp: 6, nk: -8, wind: 0 }, [
    { sp: 24, nH: 48, nK: 82, fH: 62, fK: 84, nS: -48, nE: 24, fS: -40, fE: 26 }, { sp: 4, nH: -12, nK: 6, fH: 4, fK: 12, nF: 46, fF: 40, nS: 112, nE: 52, fS: 124, fE: 44, wind: -1 }, { sp: 8, nH: -14, nK: 44, fH: 68, fK: 82, nF: 42, fF: 'k', nS: 116, nE: 40, fS: 128, fE: 30, air: 3, wind: -1 },
    { sp: 14, nH: 30, nK: 88, fH: 78, fK: 92, nF: 40, fF: 'k', nS: 74, nE: 48, fS: 96, fE: 40, air: 6 }, { sp: 14, nH: 42, nK: 88, fH: 76, fK: 84, nF: 30, fF: 'k', nS: 52, nE: 44, fS: 78, fE: 34, air: 7 }, { sp: 8, nH: 14, nK: 46, fH: 52, fK: 48, nF: 24, fF: 10, nS: 72, nE: 30, fS: 104, fE: 20, air: 4, wind: 1 },
    { sp: 5, nH: 2, nK: 16, fH: 24, fK: 20, nF: 24, fF: 14, nS: 84, nE: 24, fS: 98, fE: 16, air: 1, wind: 1 }, { sp: 26, nH: 54, nK: 92, fH: 68, fK: 88, nS: -20, nE: 30, fS: 30, fE: 30 }]),
  fall: () => seq({ wind: 2 }, [0, 1, 2, 3, 4].map(i => ({ sp: -4 + i % 2 * 3, nH: -10 + i % 2 * 14, nK: 34 - i % 2 * 12, fH: 26 - i % 2 * 14, fK: 30 + i % 2 * 12, nF: 34, fF: 28, nS: 128 - i % 2 * 14, nE: 46, fS: 136 + i % 2 * 8, fE: 44, air: 0, eye: 1 })).concat([{ sp: 36, nH: 66, nK: 108, fH: 78, fK: 104, nS: 14, nE: 20, fS: 34, fE: 16, wind: 0 }, { sp: 26, nH: 46, nK: 76, fH: 56, fK: 72, nS: 6, nE: 24, fS: 24, fE: 22, wind: 0 }, { sp: 12, nH: 14, nK: 28, fH: 26, fK: 28, wind: 0 }])),
  hurt: () => [.6, 1, 1, .85, .6, .35, .15, 0].map(k => { const o = { ...BASE }, t = { sp: -20, ch: -8, nk: -20, nS: 52, nE: 34, fS: 70, fE: 28, nH: 12, nK: 16, fH: -12, fK: 14, tw: -.5 }; for (const q in t) o[q] = mix(o[q], t[q], k); o.hurt = k > .3; o.x = -k * 2; return o; }),
  die: () => seq({ hurt: 1 }, [
    { sp: -18, ch: -8, nk: -20, nS: 60, nE: 30, fS: 80, fE: 26, nH: 8, nK: 12, fH: -10, fK: 12 }, { sp: -26, ch: -12, nk: -26, nS: 96, nE: 20, fS: 116, fE: 16, nH: 30, nK: 44, fH: 6, fK: 38, x: -2 }, { rot: -30, sp: -8, ch: -4, nk: -14, nS: 110, nE: 14, fS: 126, fE: 12, nH: 40, nK: 76, fH: 24, fK: 70, x: 2 },
    { rot: -62, sp: 6, nk: 8, nS: 96, nE: 10, fS: 120, fE: 12, nH: 34, nK: 46, fH: 52, fK: 50, x: 6, nF: 'k', fF: 'k' }, { rot: -86, sp: 8, nk: 14, nS: 60, nE: 12, fS: 92, fE: 10, nH: 30, nK: 34, fH: 44, fK: 38, x: 8, nF: 'k', fF: 'k' }, { rot: -89, nk: 2, nS: 26, nE: 8, fS: 44, fE: 12, nH: 6, nK: 10, fH: 18, fK: 26, x: 8, nF: 'k', fF: 'k', dead: 1 },
    { rot: -89, nk: 0, nS: 12, nE: 4, fS: 22, fE: 8, nH: 1, nK: 2, fH: 8, fK: 14, x: 8, nF: 'k', fF: 'k', dead: 1 }, { rot: -89, nk: 0, nS: 8, nE: 2, fS: 14, fE: 4, nH: 0, nK: 0, fH: 4, fK: 8, x: 8, nF: 'k', fF: 'k', dead: 1 }]),
  melee: () => seq({ nH: -18, nK: 14, fH: 24, fK: 20, swing: 1 }, [{ nS: 120, nE: 70, wa: 130 }, { sp: -4, nS: 190, nE: 60, wa: 165, tw: -.5 }, { sp: -8, nS: 200, nE: 54, wa: 150, tw: -.7 }, { sp: 12, nS: 104, nE: 6, wa: 24, tw: .8, slash: 1, nH: -30, fH: 34, fK: 30 }, { sp: 16, nS: 74, nE: 6, wa: -14, tw: 1, slash: 2, nH: -32, fH: 36, fK: 32 }, { sp: 14, nS: 44, nE: 12, wa: -44, tw: .8 }, { sp: 8, nS: 40, nE: 50, wa: 30, tw: .3 }, { sp: 4, nS: 40, nE: 80, wa: 80 }]),
  throw: () => seq({ nH: -16, nK: 12, fH: 20, fK: 16 }, [{ nS: 30, nE: 100, item: 1 }, { sp: -5, nS: -40, nE: 70, fS: 70, fE: 20, tw: -.6, item: 1 }, { sp: -14, nS: 210, nE: 74, fS: 88, fE: 10, tw: -.9, item: 1, fH: 34, fK: 24 }, { sp: -4, nS: 178, nE: 48, fS: 60, tw: 0, item: 1, fH: 30, fK: 22 }, { sp: 14, nS: 108, nE: 8, fS: -10, tw: .9, item: 2, nH: -30, fH: 32, fK: 28 }, { sp: 22, nS: 52, nE: 12, fS: -24, tw: 1, nH: -32, fH: 34, fK: 32 }, { sp: 12, nS: 20, nE: 24, tw: .5 }, {}]),
  stance: () => [0, .4, .8, 1, .9, .5, .2, 0].map((b, i) => ({ ...BASE, ...GUARD, br: b, nK: 24 + b * 6, fK: 26 + b * 6, nS: 34 + b * 4, fS: 58 - b * 4 })),
  punch: () => seq(GUARD, [{}, { sp: 1, nS: 4, nE: 122, tw: -.6 }, { sp: 10, nS: 70, nE: 34, tw: .5, fS: 40, fE: 108 }, { sp: 14, nS: 89, nE: 0, tw: 1.1, fS: 30, fE: 118, nH: -32, nK: 14, fH: 36, fK: 34, hit: 1 }, { sp: 14, nS: 89, nE: 0, tw: 1.1, fS: 30, fE: 118, nH: -32, nK: 14, fH: 36, fK: 34 }, { sp: 9, nS: 66, nE: 46, tw: .5 }, { sp: 6, nS: 44, nE: 90, tw: .1 }, {}]),
  upper: () => seq(GUARD, [{}, { sp: 22, nS: -10, nE: 96, nH: 20, nK: 74, fH: 58, fK: 72, tw: -.4 }, { sp: 18, nS: 10, nE: 104, nH: 10, nK: 58, fH: 48, fK: 58, tw: .1 }, { sp: 2, nS: 96, nE: 66, tw: .8, nH: -14, nK: 14, fH: 20, fK: 16, hit: 1 }, { sp: -6, nk: -12, nS: 132, nE: 46, tw: 1, nH: -16, nK: 6, fH: 8, fK: 8, nF: 24, hit: 1, wind: -1 }, { sp: -6, nk: -10, nS: 134, nE: 46, tw: .9, nH: -14, nK: 8, fH: 10, fK: 8, nF: 18 }, { sp: 2, nS: 90, nE: 80, tw: .3 }, {}]),
  punchlow: () => seq(CROUCH, [{}, { nS: 6, nE: 118, tw: -.5 }, { nS: 66, nE: 36, tw: .5 }, { sp: 22, nS: 88, nE: 0, tw: 1.1, fS: 40, fE: 110, hit: 1 }, { sp: 22, nS: 88, nE: 0, tw: 1.1, fS: 40, fE: 110 }, { nS: 64, nE: 44, tw: .4 }, { nS: 46, nE: 84 }, {}]),
  kick: () => seq(GUARD, [{}, { sp: -2, nH: 50, nK: 88, fH: -2, fK: 14, nF: 'k', nS: 26 }, { sp: -8, nH: 94, nK: 108, fH: -6, fK: 14, nF: 'k', nS: 16, fS: 50 }, { sp: -20, nk: 8, nH: 91, nK: 2, fH: -12, fK: 12, nF: 'k', nS: -14, nE: 70, fS: 44, fE: 90, hit: 1, x: -5 }, { sp: -20, nk: 8, nH: 91, nK: 2, fH: -12, fK: 12, nF: 'k', nS: -14, nE: 70, fS: 44, fE: 90, x: -5 }, { sp: -10, nH: 88, nK: 86, fH: -6, fK: 14, nF: 'k', nS: 14 }, { nH: 36, nK: 62, fH: 4, fK: 16, nF: 'k' }, {}]),
  kickhigh: () => seq(GUARD, [{}, { sp: -4, nH: 62, nK: 104, fH: -4, fK: 14, nF: 'k', tw: .4 }, { sp: -20, nH: 116, nK: 96, fH: -12, fK: 12, nF: 'k', tw: .8, nS: 0, nE: 60 }, { sp: -38, nk: 20, nH: 128, nK: 3, fH: -14, fK: 10, nF: 'k', tw: 1, nS: -34, nE: 36, fS: 40, fE: 84, hit: 1, x: -4 }, { sp: -36, nk: 20, nH: 122, nK: 4, fH: -14, fK: 10, nF: 'k', tw: 1, nS: -34, nE: 36, fS: 40, fE: 84, x: -4 }, { sp: -18, nH: 96, nK: 78, fH: -8, fK: 12, nF: 'k', tw: .6, nS: -8, nE: 60 }, { nH: 40, nK: 58, fH: 2, fK: 16, nF: 'k' }, {}]),
  kicklow: () => seq(CROUCH, [{}, { nH: 78, nK: 112, sp: 6 }, { sp: -4, nH: 80, nK: 52, fH: 84, fK: 128, nF: 'k', nS: -28, nE: 24 }, { sp: -14, nk: 4, nH: 81, nK: 0, fH: 82, fK: 134, nF: 'k', nS: -42, nE: 10, fS: 58, fE: 70, hit: 1, x: -8 }, { sp: -14, nk: 4, nH: 81, nK: 0, fH: 82, fK: 134, nF: 'k', nS: -42, nE: 10, fS: 58, fE: 70, x: -8 }, { sp: -2, nH: 82, nK: 48, fH: 84, fK: 126, nF: 'k', nS: -14, nE: 40 }, { nH: 74, nK: 104 }, {}]),
  knee: () => seq(GUARD, [{}, { sp: 8, nH: -30, nK: 34, nF: 26, nS: 80, nE: 30, fS: 92, fE: 24 }, { sp: 6, nH: 60, nK: 104, fH: 0, fK: 10, nF: 40, nS: 74, nE: 40, fS: 86, fE: 34 }, { sp: -12, nH: 114, nK: 124, fH: -8, fK: 4, fF: 20, nF: 46, nS: 40, nE: 60, fS: 50, fE: 54, hit: 1 }, { sp: -12, nH: 112, nK: 124, fH: -8, fK: 4, fF: 16, nF: 46, nS: 38, nE: 62, fS: 48, fE: 56 }, { sp: 0, nH: 74, nK: 100, fH: -2, fK: 8, nF: 40 }, { nH: 20, nK: 50, nF: 24 }, {}]),
  jumpkick: () => seq({ nS: 30, nE: 80, fS: 60, fE: 70 }, [CROUCH, { sp: 2, nH: -10, nK: 14, fH: 14, fK: 24, nF: 44, fF: 38, nS: 110, nE: 40, wind: -1 }, { sp: 4, nH: 74, nK: 104, fH: 56, fK: 100, nF: 'k', fF: 30, air: 7, wind: -1 }, { sp: -14, nk: 4, nH: 88, nK: 2, fH: 58, fK: 118, nF: 'k', fF: 40, nS: -24, nE: 40, fS: 52, fE: 80, air: 14, hit: 1, x: -6, wind: 1 }, { sp: -14, nk: 4, nH: 84, nK: 2, fH: 58, fK: 118, nF: 'k', fF: 40, nS: -28, nE: 34, fS: 52, fE: 80, air: 14, x: -6, wind: 1 }, { sp: 0, nH: 60, nK: 66, fH: 40, fK: 78, nF: 'k', fF: 30, air: 7, wind: 1 }, { sp: 8, nH: 10, nK: 30, fH: 30, fK: 34, nF: 18, fF: 12, air: 1, wind: 1 }, CROUCH]),
  jumppunch: () => seq({ nS: 30, nE: 80, fS: 60, fE: 70 }, [CROUCH, { sp: 2, nH: -10, nK: 14, fH: 14, fK: 24, nF: 44, fF: 38, nS: 126, nE: 52, wind: -1 }, { sp: 6, nH: 30, nK: 86, fH: 66, fK: 98, nF: 40, fF: 'k', nS: 204, nE: 60, tw: -.6, air: 8, wind: -1 }, { sp: 26, nH: 20, nK: 88, fH: 56, fK: 100, nF: 46, fF: 30, nS: 66, nE: 2, tw: 1.1, fS: 10, fE: 90, air: 10, hit: 1, wind: 1 }, { sp: 28, nH: 20, nK: 88, fH: 56, fK: 100, nF: 46, fF: 30, nS: 58, nE: 2, tw: 1.1, fS: 10, fE: 90, air: 9, wind: 1 }, { sp: 18, nH: 18, nK: 60, fH: 44, fK: 66, nF: 30, fF: 20, nS: 50, nE: 40, air: 5, wind: 1 }, { sp: 12, nH: 12, nK: 34, fH: 32, fK: 36, nF: 18, fF: 12, air: 1, wind: 1 }, CROUCH]),
  block: () => seq({ ...GUARD, nS: 64, nE: 96, fS: 74, fE: 92, sp: 0 }, [{ ...GUARD }, { nS: 54, nE: 98 }, {}, { sp: -8, nk: 6, nS: 58, nE: 104, fS: 68, fE: 100, nH: -26, x: -1, spark: 1 }, { sp: -10, nk: 6, nS: 56, nE: 106, fS: 66, fE: 102, nH: -28, x: -2 }, { sp: -5, nk: 4, x: -1 }, {}, { ...GUARD }]),
  blocklow: () => seq({ ...CROUCH, nS: 66, nE: 92, fS: 78, fE: 86 }, [{ ...CROUCH }, { nS: 56, nE: 94 }, {}, { sp: 6, nk: -6, nS: 58, nE: 102, x: -1, spark: 1 }, { sp: 4, nk: -4, nS: 56, nE: 104, x: -2 }, { sp: 10 }, {}, { ...CROUCH }]),
  roll: () => [0, 40, 90, 140, 200, 260, 315, 360].map((r, i) => ({ ...BASE, rot: r, sp: i && i < 7 ? 42 : 22, ch: i && i < 7 ? 34 : 10, nk: i && i < 7 ? 34 : -10, nH: i && i < 7 ? 122 : 62, nK: i && i < 7 ? 134 : 116, fH: i && i < 7 ? 114 : 88, fK: i && i < 7 ? 130 : 108, nS: 62, nE: 66, fS: 70, fE: 60, nF: i && i < 7 ? 'k' : 0, fF: i && i < 7 ? 'k' : 0 })),
  bow: () => [0, .35, .8, 1, 1, .8, .35, 0].map(k => ({ ...BASE, sp: 2 + 36 * k, ch: 2 + 8 * k, nk: -3 + 10 * k, nS: 2 + 4 * k, nE: 8, fS: 6 + 4 * k, fE: 8, nH: -1, nK: 1, fH: 2, fK: 1, x: -3 * k })),
  win: () => [0, .5, 1, 1, .7, 1, 1, .6].map((k, i) => ({ ...BASE, sp: 2 - 7 * k, nk: -4 - 8 * k, nS: mix(20, 140, k), nE: mix(60, 48, k), fS: 22, fE: 96, nH: -14, nK: 6, fH: 14, fK: 6, fist: 1, air: i === 5 ? 2 : 0, nF: i === 5 ? 20 : 0, fF: i === 5 ? 20 : 0 }))
};
POSES.walkshoot = () => POSES.walk().map((p, i) => ({ ...p, aim: 1, nS: 88, nE: 2, fS: 78, fE: 12, tw: .5, fx: [0, 1, 2, 0, 0, 1, 2, 0][i], x: -3 }));
// Zielen: Arm und Waffe zeigen in die Richtung, Kopf und Ruecken gehen mit
const ZIEL = { 45: { nS: 128, nE: 8, fS: 118, fE: 16, sp: -3, nk: -12, st: .22 }, 90: { nS: 102, nE: 76, fS: 96, fE: 78, sp: -6, nk: -20, st: .45 }, '-45': { nS: 50, nE: -4, fS: 40, fE: 8, sp: 6, nk: 10, st: .1 }, '-90': { nS: 60, nE: -52, fS: 52, fE: -44, sp: 9, nk: 18, st: .12 } };
for (const k in F.BASE) { const b = F.BASE[k], z = ZIEL[b.el]; if (z) POSES[k] = () => POSES[b.as]().map(p => ({ ...p, el: b.el, nS: z.nS + p.nS - 88, nE: z.nE, fS: z.fS, fE: z.fE, sp: p.sp + z.sp, nk: p.nk + z.nk, st: z.st })); }
const MELEE = ['stab', ...F.BLADES], TWO = ['gewehr', 'blaster', 'werfer', 'minigun', 'saege'], FIGHT = ['stance', 'punch', 'upper', 'punchlow', 'kick', 'kickhigh', 'kicklow', 'knee', 'jumpkick', 'jumppunch', 'block', 'blocklow', 'roll', 'bow', 'win'];
const HOLD = ['idle', 'gehen', 'walk', 'walkshoot', 'shoot', 'kneel', 'kneelshoot', 'crawlshoot', 'jump', 'melee', ...Object.keys(F.BASE).filter(k => F.BASE[k].el)];

// Schrittzyklus: 0 bis .62 steht der Punkt fest am Boden und wandert unter dem Koerper nach hinten, danach hebt er ab und greift vor
const pace = u => { u = ((u % 1) + 1) % 1; if (u < .62) return [1 - u / .62 * 2, 0]; const w = (u - .62) / .38; return [-1 + 2 * w * w * (3 - 2 * w), Math.sin(Math.PI * w)]; };
function reach(a, b, l0, l1, dir) { // Gelenk zwischen a und b, dir bestimmt die Seite; b wird herangezogen, wenn es zu weit ist
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .01; const m = (l0 + l1) * .985; if (d > m) { if (Math.abs(dy) < m) b[0] = a[0] + Math.sign(dx || 1) * Math.sqrt(m * m - dy * dy); else { b[0] = a[0]; b[1] = a[1] + m; } dx = b[0] - a[0]; dy = b[1] - a[1]; d = m; }
  const u = clamp((l0 * l0 - l1 * l1 + d * d) / (2 * d), -l0, l0), h = Math.sqrt(Math.max(0, l0 * l0 - u * u)); return [a[0] + dx / d * u + dy / d * h * dir, a[1] + dy / d * u - dx / d * h * dir];
}
function onFours(J, B, q, c) {
  const s = B.s, legs = { n: pace(q.t), f: pace(q.t + .5) }, arms = { n: pace(q.t + .56), f: pace(q.t + .06) }, G = J.P[1] + B.thigh * .94 + B.rTh[1], th = Math.min(1, B.thin * 1.4);
  // Beide Schultern auf einer Hoehe, die der Stuetzarm auch beim weitesten Griff erreicht; der Oberkoerper wippt nur leicht
  const mx = (J.nS[0] + J.fS[0]) / 2, my = (J.nS[1] + J.fS[1]) / 2, l = (B.up + B.fo) * .975, y0 = G - .95 * s - Math.sqrt(l * l - (9 * s) ** 2) - Math.abs(sin(q.t * 360)) * .7 * s, dy0 = y0 - my, old = J.nS, sw = q.tw * 2 * s;
  J.nS = [mx - .4 * s + sw, y0 + .2 * s]; J.fS = [mx + .9 * s - sw, y0 - .2 * s]; if (q.aim) for (const k of ['nE', 'nW', 'nh']) J[k] = [J[k][0] + J.nS[0] - old[0], J[k][1] + J.nS[1] - old[1]];
  J.C = [J.C[0], J.C[1] + dy0]; J.chest = [J.chest[0], J.chest[1] + dy0 * .8]; J.W = [J.W[0], J.W[1] + dy0 * .4];
  for (const k of ['n', 'f']) {
    const [x, up] = legs[k], H = J[k + 'H'], far = k === 'f' ? 1.4 * s : 0, kx = H[0] + (x * 7.2 + 1) * s, ky = G - B.rTh[1] * th - up * 1.5 * s;
    const K = J[k + 'K'] = [kx + far * .4, ky], ay = G - B.rSh[1] * th - 1 * s - up * 1.6 * s, dy = ay - ky, A = J[k + 'A'] = [K[0] - Math.sqrt(B.shin ** 2 - dy * dy), ay];
    J[k + 'd'] = [-1, .12]; J[k + 'He'] = [A[0] - .5 * s, A[1] - .8 * s]; J[k + 'To'] = [A[0] - B.foot * .74, G - 1.25 * s - up * 1.2 * s];
    if (k === 'n' && q.aim) continue; const S = J[k + 'S'], [hx, hu] = arms[k], W = J[k + 'W'] = [S[0] + (hx * 5.6 + 2.8) * s, G - .95 * s - hu * 5 * s]; J[k + 'E'] = reach(S, W, B.up, B.fo, -1); J[k + 'h'] = [W[0] + 1.3 * s, W[1] + (.25 - hu * 1.1) * s];
  }
  J.floor = G; J.palm = { n: !q.aim, f: true };
}
// Haltung fuer ein schmales Sprite, e von 0 bis 1
function enger(q, e) {
  if (q.aim) { const v = q.el === 90 ? 20 : q.el === -90 ? 0 : 74; q.nS -= v * e; q.nE += v * e; q.fS -= v * .7 * e; q.fE += v * .7 * e; } else if (q.nS > 60 && q.nE < 30 && q.nS < 130 && !q.swing) { q.nS -= 26 * e; q.nE += 26 * e; }
  if (!q.crawl && !q.rot && Math.abs(q.nH) < 60 && Math.abs(q.fH) < 60) for (const k of ['nH', 'fH', 'nK', 'fK']) q[k] *= 1 - .22 * e;
}
function solve(c, B, q) {
  if (q.top != null) { const z = B.cm ? .8 : B.mg ? .32 : 0; B = { ...B, up: B.up * (1 + z), fo: B.fo * (1 + z) }; } else if (q.st && B.cm) B = { ...B, up: B.up * (1 + q.st), fo: B.fo * (1 + q.st) }; if (MAP && MAP.e) enger(q, MAP.e);
  const armed = q.weapon, J = {};
  if (armed && !q.aim && !q.swing && c.weapon === 'stock') { q.nS = 24; q.nE = 26; q.wa = -84; } else if (armed && !q.aim && !q.swing) { if (TWO.includes(c.weapon)) { q.nS = 14; q.nE = 62; q.fS = 34; q.fE = 52; q.wa = 8; } else if ([...MELEE, 'bogen'].includes(c.weapon)) { q.nS = q.nS * .35 + 16; q.nE = 62; q.wa = ['stab', 'speer', 'sense', 'besen'].includes(c.weapon) ? 86 : c.weapon === 'bogen' ? 0 : 66; } else { q.nS = 18; q.nE = 58; q.wa = 6; } }
  if (q.aim && !TWO.includes(c.weapon) && c.weapon !== 'keine') { q.fS = q.fS * .2 + 4; q.fE = 40; if (fett(c)) { q.fS = -8; q.fE = 26; } }
  if (c.age === 'alt') { q.sp += 9; q.ch += 6; q.nk -= 9; } if (c.kind === 'affe' || c.kind === 'monster' || c.build === 'maechtig' && c.kind !== 'mensch') { q.sp += 6; q.ch += 6; q.nk -= 9; }
  if (B.cm && armed && !q.aim && !q.swing && c.weapon !== 'stock') { if (['stab', 'speer', 'sense', 'besen'].includes(c.weapon)) q.wa = 84; else if (MELEE.includes(c.weapon)) q.wa = 40; if ([...MELEE, 'bogen'].includes(c.weapon)) { q.nS = q.nS * .6 + 24; q.nE = 48; } }
  const r = q.rot, U = a => [sin(a + r), -cos(a + r)], dir = a => [sin(a - r), cos(a - r)], add = (a, d, l) => [a[0] + d[0] * l, a[1] + d[1] * l], lift = q.br * .9 * B.s * (B.amp || 1);
  const X = 27 + q.x + (F.MISCH && F.MISCH.VOR[c.unten] || 0) * (q.rot ? 0 : 1); J.P = [X, 0]; const u1 = U(q.sp), u2 = U(q.sp + q.ch), f1 = [cos(q.sp + r), sin(q.sp + r)], f2 = [cos(q.sp + q.ch + r), sin(q.sp + q.ch + r)]; Object.assign(J, { u1, u2, f1, f2, ang: q.sp + q.ch + r, ang1: q.sp + r });
  J.W = add(J.P, u1, B.spine * .42); J.C = add(J.W, u2, B.spine * .58 + lift * .7); J.chest = add(J.W, u2, B.spine * .3 + lift * .5);
  J.nS = add(add(J.C, u2, -2.2 * B.s + lift * .4), f2, (-3.3 + q.tw * 4.2) * B.sh); J.fS = add(add(J.C, u2, -2 * B.s + lift * .4), f2, (3.6 - q.tw * 4.2) * B.sh);
  J.nE = add(J.nS, dir(q.nS), B.up); J.nW = add(J.nE, dir(q.nS + q.nE), B.fo); J.nh = add(J.nW, dir(q.nS + q.nE), 1.5 * B.s); J.fE = add(J.fS, dir(q.fS), B.up * .97); J.fW = add(J.fE, dir(q.fS + q.fE), B.fo * .97); J.fh = add(J.fW, dir(q.fS + q.fE), 1.5 * B.s);
  for (const k of ['n', 'f']) { const t = q['h' + k]; if (!t) continue; const S_ = J[k + 'S'], L = B.up + B.fo, x_ = t[0] * L, y_ = -t[1] * L, e = [S_[0] + x_ * cos(r) - y_ * sin(r), S_[1] + x_ * sin(r) + y_ * cos(r)]; J[k + 'E'] = reach(S_, e, B.up, B.fo, t[2] || -1); J[k + 'W'] = e; const w_ = [e[0] - J[k + 'E'][0], e[1] - J[k + 'E'][1]], l_ = Math.hypot(...w_) || 1; J[k + 'h'] = [e[0] + w_[0] / l_ * 1.5 * B.s, e[1] + w_[1] / l_ * 1.5 * B.s]; }
  J.nH = add(J.P, f1, -1.5 * B.s); J.fH = add(J.P, f1, 1.5 * B.s); J.nK = add(J.nH, dir(q.nH), B.thigh); J.fK = add(J.fH, dir(q.fH), B.thigh); J.nA = add(J.nK, dir(q.nH - q.nK), B.shin); J.fA = add(J.fK, dir(q.fH - q.fK), B.shin);
  for (const k of ['n', 'f']) { const v = q[k + 'F'], a = v === 'k' ? q[k + 'H'] - q[k + 'K'] - r + 90 : 90 - v, d = [sin(a), cos(a)], pr = [-d[1], d[0]]; J[k + 'd'] = d; const A = J[k + 'A'], down = v === 'k' ? pr : [d[1] * -1, d[0]]; J[k + 'He'] = add(add(A, d, -1.2 * B.s), down, B.ank * .55); J[k + 'To'] = add(add(A, d, B.foot * .78), down, B.ank * .75); }
  if (q.crawl) onFours(J, B, q, c);
  J.nb = J.C; J.head = add(J.C, U(q.sp + q.ch + q.nk * .4), B.neck + 3.9 * B.head + lift * .3); J.ha = q.sp + q.ch + q.nk + r;
  // Boden: tiefster Punkt steht auf, seitlich ins Feld schieben
  const low = [[J.nHe, 1.5 * B.s], [J.nTo, 1.2 * B.s], [J.fHe, 1.5 * B.s], [J.fTo, 1.2 * B.s], [J.nK, B.rTh[1]], [J.fK, B.rTh[1]], [J.P, B.hip], [J.chest, B.chest * .9], [J.head, 4.6 * B.head], [J.nE, B.rUp[1]], [J.nh, B.rHa], [J.fh, B.rHa]];
  const tief = Math.max(...low.map(([p, w]) => p[1] + w)), hoch = Math.min(...low.map(([p, w]) => p[1] - w)); let y = V - .2 - q.air - (J.floor || tief); if (q.top != null) y = Math.min(y, Math.max(q.top - Math.min(J.nh[1], J.fh[1]), 1 + 2.4 * B.head - hoch)); if (q.mitte != null) y = Math.min(y, q.mitte - (tief + hoch) / 2);
  const xs = low.map(([p, w]) => [p[0] - w, p[0] + w]); let x = 0; const a = Math.min(...xs.map(p => p[0])), z = Math.max(...xs.map(p => p[1])); if (a < .5) x = .5 - a; if (z + x > V - .5) x = V - .5 - z; if (z - a > V - 1) x = (V - z - a) / 2;
  const seen = new Set(); for (const k of ['P', 'W', 'C', 'chest', 'nS', 'fS', 'nE', 'fE', 'nW', 'fW', 'nh', 'fh', 'nH', 'fH', 'nK', 'fK', 'nA', 'fA', 'nHe', 'nTo', 'fHe', 'fTo', 'head']) { if (seen.has(J[k])) continue; seen.add(J[k]); J[k][0] += x; J[k][1] += y; }
  J.box = [Math.min(...xs.map(p => p[0])) + x, hoch + y, Math.max(...xs.map(p => p[1])) + x, tief + y]; return J;
}

/* ---------- Kopf ---------- */
function head(g, c, B, J, q, rear) {
  if (c.kopf && c.kopf !== 'normal') { // fremder Kopf aus misch.js, Hut darf bleiben
    const h = B.head, a = J.ha, s = sin(a), k = cos(a), at = (x, y) => [J.head[0] + (x * k - y * s) * h, J.head[1] + (x * s + y * k) * h]; F.MISCH.kopf(g, c, B, J, q, rear, q.base, q.ph || 0);
    if (c.hat !== 'keine' && c.hat !== 'raumhelm') hats(g, c, B, J, q, rear, at, (p, m, x, y, rx, ry, rot = 0, o) => g.ell(p, m, at(x, y), rx * h, ry * h, a + rot, o), (p, m, x, y, r, x1, y1, r1, o) => g.cap(p, m, at(x, y), r * h, at(x1, y1), r1 * h, o), h); return;
  }
  const h = B.head, a = J.ha, s = sin(a), k = cos(a), at = (x, y) => [J.head[0] + (x * k - y * s) * h, J.head[1] + (x * s + y * k) * h], E = (p, m, x, y, rx, ry, rot = 0, o) => g.ell(p, m, at(x, y), rx * h, ry * h, a + rot, o), C = (p, m, x, y, r, x1, y1, r1, o) => g.cap(p, m, at(x, y), r * h, at(x1, y1), r1 * h, o), dot = (m, x, y, w, t, add, only) => g.dot(P.HEAD, m, at(x, y), w * h, t * h, add, only);
  const S = M.SKIN, H = P.HEAD, kd = c.kind, f = c.face, w = B.w, hurt = q.hurt || q.zu, big = g.N >= 40;
  const strand = (u, v_, x, y) => Math.sin(x * 1.1 + y * .5) * .13;
  if (kd === 'roboter') {
    const box = (p, m, x0, y0, x1, y1, o) => g.poly(p, m, [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], o); C(H, M.WEAPON, 0, 3, 1.7, -.4, 6, 1.7); if (f === 'kuppel') { E(H, S, 0, -.6, 4.6, 5, 0); box(H, M.ACCENT, -4.4, 2, 4.4, 3.2); } else if (f === 'spitz') g.poly(H, S, [at(-3.8, 4), at(4.2, 4), at(3, -2.6), at(.4, -6.4), at(-2.6, -2.6)]); else { box(H, S, -3.9, -4.4, 4.2, 4); E(H, S, 0, -4, 3.8, 1.6); }
    C(H, M.WEAPON, -4.2, 0, 1.2, -3.6, 0, 1.2); if (!rear) { if (f === 'schirm') { box(H, M.DARK, -2, -3.2, 4.2, 2.6); dot(M.FX, .2, -1.2, 1.2, 1.2, 1); dot(M.FX, 2.8, -1.2, 1.2, 1.2, 1); C(H, M.FX, 0, 1.2, .4, 3, 1.2, .4); } else if (f === 'zyklop') { E(H, M.DARK, 2, -.8, 2.3, 2.3); E(H, hurt ? M.DARK : M.ACCENT, 2.3, -.8, 1.3, 1.3, 0, { add: 1 }); } else if (f === 'augen') { for (const x of [.6, 3.2]) E(H, hurt ? M.DARK : M.ACCENT, x, -1, 1.1, 1.1, 0, { add: .8 }); C(H, M.DARK, .4, 2.2, .35, 3.4, 2.2, .35); } else { C(H, M.DARK, -.8, -1, 1.5, 4, -1, 1.5); C(H, hurt ? M.DARK : f === 'scanner' || f === 'kiefer' ? M.RED : M.ACCENT, .4, -1, .7, 3.8, -1, .7, { add: 1 }); if (f === 'grimasse' || f === 'kiefer') for (let x = .4; x < 4; x += 1.2) dot(M.DARK, x, 2.4, .5, 1.4); } }
    if (c.hat === 'keine') { C(P.HAT, M.WEAPON, -1.4, -5, .35, -1.6, -8, .35); E(P.HAT, M.ACCENT, -1.6, -8.2, .8, .8); } hats(g, c, B, J, q, rear, at, E, C, h); return;
  }
  const back = rear;
  if (kd === 'monster' && ['ork', 'kuerbis', 'minotaur', 'vielaug'].includes(f)) {
    const D = M.DARK, WH = M.WHITE, X = P.HAT, r = B.mg ? 1.3 : 1, o = q.fx || q.hit || q.slash, look1 = (x, y, z, col) => { if (hurt || q.dead) { C(H, D, x - z, y, .3, x + z, y + .2, .3); return; } E(H, col || M.FX, x, y, z * 1.1, z * .95); E(H, B.mg ? M.RED : D, x + z * .3, y, z * .55, z * .75); C(H, S, x - z * 1.2, y - z * 1.3, z * .4, x + z * 1.2, y - z * .8, z * .4, { add: -.8 }); };
    if (f === 'kuerbis') { for (const x of [-3.4, 3, -1.4, 1.4]) E(H, S, x, -.6, 3, 5.2, 0, { add: Math.abs(x) > 2 ? -.25 : .1 }); C(X, M.SHOES, -.4, -5.4, 1.1, -1.6, -8.4, .8); C(X, M.ACCENT, -.6, -5.6, .5, 3.4, -7, 1.3); if (!back) { const g_ = hurt ? D : M.FX; for (const x of [.4, 3.8]) g.poly(H, g_, [at(x - 1.3 * r, -.2), at(x + 1.3 * r, -.6), at(x + .1, -2.6 * r)], { add: .8 }); g.poly(H, g_, [at(-1, 1.2), at(1, 2), at(1.6, 1.4), at(2.4, 2), at(3.2, 1.2), at(5.2, .9), at(4, o ? 4.4 : 3.2), at(1.4, o ? 4.8 : 3.6)], { add: .8 }); for (const x of [1.4, 3.4]) dot(S, x, o ? 3.6 : 2.9, .8, .9); } }
    else if (f === 'minotaur') { E(H, S, -.4, -.8, 4.7, 4.5); C(H, S, 1.4, .6, 3, 5.4, 1.8, 2.3); if (!back) { E(H, M.ACCENT, 6, 1.8, 2, 2.2); dot(D, 6.8, 1.2, .8, .7); C(P.SKIRT, M.FX, 7.2, 2.6, .35, 6.6, 4, .35); look1(2, -1.2, 1.1); if (o) C(H, M.RED, 4, 3.6, .8, 6.4, 3.4, .7); else C(H, D, 3.6, 3.4, .25, 6.6, 3.2, .25); } for (const x of back ? [-3, 3] : [-2, 1.6]) { const d = back ? Math.sign(x) : x < 0 ? -1 : 1; C(X, WH, x, -3.6, 1.4, x + d * 3.6, -5, 1.1); C(X, WH, x + d * 3.6, -5, 1.1, x + d * 4.6, -8.6, .15); } C(X, S, -2.6, -1.6, 1.3, -6, -.4, .6); }
    else if (f === 'ork') { E(H, S, -.4, -1, 4.5, 4.4); E(H, S, 1.4, 2.2, 3.7, 2.8, 4); if (!back) { C(X, S, -1.6, -.4, 1.4, -6, -2.6, .2); look1(1.7, -.8, .95); look1(4, -.8, .6); E(H, S, 4.2, .9, 1.2, .9, 0, { add: -.1 }); C(H, o ? M.RED : D, 1, 2.8, o ? .9 : .35, 4.8, 2.6, o ? .8 : .35); for (const x of [1.4, 4.4]) C(H, WH, x, 3.4, .75, x - .2, .9, .15); } }
    else { E(H, S, -.2, -.6, 5, 5); if (!back) { for (const [x, y, z] of [[1, -3, 1.05], [3.6, -2.2, .95], [-1, -.8, .8], [1.8, -.4, 1.25], [4.3, .4, .8]]) look1(x, y, z * r, WH); C(H, o ? M.RED : D, 0, 2.8, o ? 1.1 : .5, 4, 2.6, o ? 1 : .45); for (const x of [.4, 1.8, 3.2]) dot(WH, x, 2.4, .6, 1); } }
    ears(g, c, B, J, rear, at, E, C, h); hats(g, c, B, J, q, rear, at, E, C, h); return;
  }
  // Hals, Schaedel, Kiefer
  if (kd === 'alien') { E(H, S, -.6, -1.8, 5, 5.2, 0); E(H, S, 1, 2, 2.8, 3.4, 12); }
  else if (kd === 'skelett') { E(H, S, -.4, -1.2, 4.3, 4.3); if (!back) { E(H, S, 1.8, 2.4, 2.2, 2); } }
  else if (kd === 'monster') { E(H, S, -.5, -.8, 4.5, 4.4); E(H, S, 2.2, 1.8, 3.3, 2.7, 6); }
  else if (kd === 'tier') { E(H, S, -.4, -.9, 4.4, 4.3); if (!back) E(H, S, f === 'katze' ? 2.6 : 3.6, 1.5, f === 'katze' ? 2.1 : 3.3, f === 'echse' ? 1.7 : 1.9, 6); }
  else if (kd === 'affe') { E(H, S, -.6, -1, 4.6, 4.4); if (!back) { E(H, M.ACCENT, 1.9, -.6, 2.3, 2.5); E(H, M.ACCENT, 2.4, 2, 2.7, 2.1); } }
  else if (B.cm) { E(H, S, -.2, -.9, 4.6, 4.3); if (!back) g.poly(H, S, [at(-3.9, 0), at(4.35, -1), at(4.5, 1.6), at(4, 3.2), at(2.6, 4), at(-.6, 3.9), at(-2.6, 3), at(-3.6, 1.4)]); else E(H, S, 0, .8, 4, 3.2); }
  else if (B.mg) { E(H, S, -.3, -1.1, 4.3, 4.1); if (!back) g.poly(H, S, [at(-3.4, 0), at(4.1, -.6), at(4.15, 1.5), at(w ? 3.3 : 3.4, 3), at(2.1, w ? 4.2 : 4.6), at(1.2, w ? 4.2 : 4.6), at(-1.5, w ? 2.7 : 3.4)]); }
  else { E(H, S, -.35, -1.15, 4.05 * (kd === 'goblin' ? 1.1 : 1), 4.1); E(H, S, w ? 1 : .95, 1.75, w ? 2.55 : 2.95, w ? 2.95 : 3.15, w ? 14 : 8); if (!w && !back) E(H, S, 2, 3.4, 1.75, 1.3); }
  const human = kd === 'mensch' || kd === 'goblin'; if (!back && B.mg && human) (B.cm ? comicFace : mangaFace)(g, c, B, J, q, at, E, C, dot, h);
  else if (!back) {
    const eyeX = kd === 'tier' ? 1.7 : 2.05, eyeY = -.35;
    if (kd === 'mensch' || kd === 'goblin') { // Nase, Ohr
      if (kd === 'goblin') { C(H, S, 3.4, .2, .9, f === 'nase' ? 7.6 : 5.6, 1.6, f === 'nase' ? 1.2 : .7); C(P.HAT, S, -1.2, -.2, 1.5, -7.4, -3.6, .3); C(P.HAT, S, -1.4, 0, .6, -5, -2, .2, { add: -1.4 }); }
      else { C(H, S, 3.15, -.5, .5, w ? 4.05 : 4.35, 1, w ? .62 : .82); E(H, S, -1.05, .45, .85, 1.35, 10, { add: .1 }); dot(0, -1, .6, .5, .9, -1.3, [S]); }
    }
    if (kd === 'alien') { const e = hurt ? .5 : 1; if (f === 'zyklop') { E(H, M.WHITE, 2, -1.4, 2.2, 2.2 * e); E(H, M.DARK, 2.7, -1.3, 1.1, 1.2 * e); } else if (f === 'insekt') { E(H, M.RED, 2.4, -1.6, 2.2, 2.9 * e, 20); dot(M.WHITE, 2.8, -2.8, .7, .7); } else { E(H, M.DARK, 1.9, -.8, 1.9, 2.7 * e, 28); dot(M.WHITE, 1.6, -2, .8, .8); if (f === 'drei') E(H, M.DARK, 1.6, -4, 1.1, 1.1); if (f === 'vier') E(H, M.DARK, 2.6, 1.9, .8, .8); } if (f === 'hirn') for (let i = 0; i < 6; i++) E(H, M.ACCENT, -4 + i * 1.6, -5 - Math.sin(i / 5 * 3.1) * 1.4, 1.6, 1.8, 0, { add: i % 2 ? -.5 : .2 }); if (f === 'tentakel') for (let i = 0; i < 3; i++) C(H, S, .6 + i * 1.2, 3.4, .7, .4 + i * 1.6, 7.6, .4); if (f === 'schnabel') C(H, M.FX, 2.8, .6, 1.3, 7.4, 2, .3); if (f === 'fisch') C(P.BACK, M.ACCENT, -3.6, -3, 1.6, -6.6, -5, .4); if (f === 'stiel') for (const x of [-1, 2]) { C(P.HAT, S, x, -5, .5, x + .4, -8.4, .5); E(P.HAT, M.WHITE, x + .5, -8.8, 1.2, 1.2); dot(M.DARK, x + 1, -8.8, .8, .8); } dot(M.DARK, 2.4, 3.4, 1.4, .4); }
    else if (kd === 'skelett') { E(H, M.DARK, 2, -.7, 1.3, 1.5); E(H, M.DARK, 4, -.5, .5, 1.2); if (f === 'gluehend') dot(M.RED, 2.2, -.6, 1, 1, 1); C(H, M.DARK, 3.9, 1.3, .4, 3.7, 1.9, .3); for (let x = 1; x < 4; x += .9) dot(M.DARK, x, 3, .35, 1.1); }
    else {
      const zy = f === 'zyklop' || f === 'einauge';
      if (kd === 'mensch') { // Augenhoehle, Wange, Mund
        dot(0, eyeX, eyeY - .1, 2, 1.3, -.75, [S]); dot(0, 2.4, 2.75, w ? 1.4 : 1.9, .5, w ? null : -1.5, [S]); if (w && !hurt) dot(M.RED, 2.75, 2.7, 1.4, .75, .1, [S]); if (c.age === 'alt') { C(H, S, 1.1, .8, .3, 1.7, 2.6, .3, { add: -1.4 }); dot(0, 1.6, -2.4, 2, .3, -1.1, [S]); } if (hurt) dot(M.DARK, 2.8, 2.8, 1, 1.1); if (f === 'freundlich' && !hurt) dot(M.WHITE, 2.8, 2.7, 1.3, .5);
      }
      if (hurt || q.dead) { dot(M.DARK, eyeX, eyeY + .1, 1.9, .4); if (big) dot(M.DARK, 3.7, eyeY + .1, .7, .4); }
      else {
        if (zy) { E(H, M.WHITE, 2, -.8, 1.7, 1.6); dot(M.DARK, 2.6, -.7, 1.1, 1.2); }
        else { const hot = ['boese', 'zaehne', 'hoerner', 'maul', 'bemalt', 'hauer'].includes(f) || kd === 'monster', fx = kd === 'goblin' || kd === 'monster' || kd === 'tier'; dot(fx ? M.FX : M.WHITE, eyeX - .15, eyeY, 1.7, 1, .8); dot(hot ? M.RED : M.DARK, eyeX + .35, eyeY, .9, 1.1); if (kd !== 'tier') { dot(M.DARK, 3.85, eyeY, .7, 1, null); } if (big && w && kd === 'mensch') dot(M.DARK, eyeX + .1, eyeY - .7, 2, .35); }
        if (kd === 'mensch') C(H, M.HAIR, eyeX - 1, eyeY - 1.5 + (f === 'streng' ? -.3 : 0), w ? .22 : .34, eyeX + 1.2, eyeY - (f === 'streng' ? 1 : 1.6), .22); else if (kd === 'goblin' || kd === 'monster') C(H, S, eyeX - 1.4, eyeY - 1.6, .5, eyeX + 1.5, eyeY - .9, .5, { add: -.9 });
        if (f === 'bemalt') { C(H, M.RED, .2, 1.1, .35, 2.4, 1.3, .35, { over: [H] }); C(H, M.RED, .4, 2.2, .35, 2.2, 2.3, .35, { over: [H] }); } if (f === 'sommer') for (const [x, y] of [[1.2, 1.2], [2.2, 1.5], [1.6, 2]]) dot(0, x, y, .5, .5, -1, [S]); if (f === 'muede') dot(S, eyeX, eyeY - .5, 1.8, .6, -.6); if (f === 'dreitage') E(H, S, 1, 3.4, 2.7, 1.9, 8, { over: [H], add: -.75, clip: (x, y) => y > -.6 * h }); if (big && kd === 'mensch') dot(M.IRIS, eyeX + .35, eyeY + .1, .9, .6);
        if (f === 'zombie') { E(H, M.WHITE, eyeX, eyeY, 1.1, .9); dot(M.RED, .4, 2, 1.3, .9); dot(M.DARK, 2.8, 3, 1.4, .9); }
        if (f === 'cyborg') { E(H, M.WEAPON, .9, -.7, 2.4, 2.3, 0, { over: [H] }); dot(M.RED, eyeX + .2, eyeY, 1.2, 1.2, 1); }
        if (f === 'narbe') C(H, M.RED, .8, -2, .25, 1.6, 2, .25, { over: [H] });
      }
      if (kd === 'goblin') { const o = q.fx || q.hit; C(H, M.DARK, 1.2, 2.9, o ? .8 : .35, 3.9, 2.6, o ? .7 : .35); if (f === 'hauer' || f === 'grinsen' || f === 'boese') { dot(M.WHITE, 2, 2.6, .6, 1); dot(M.WHITE, 3.4, 2.4, .6, 1); } }
      if (kd === 'monster') { C(H, M.DARK, 1.4, 2.8, f === 'maul' ? 1.2 : .6, 5, 2.4, f === 'maul' ? 1 : .5); for (const x of [2, 3.3, 4.6]) dot(M.WHITE, x, 2.4, .6, 1.1); if (f === 'hoerner' || f === 'maul') for (const x of [-1.4, 2]) C(P.HAT, M.WHITE, x, -4, 1.1, x + (x < 0 ? -1.6 : 1.8), -8, .2, { bulge: .2 }); }
      if (kd === 'tier') { const nx = f === 'katze' ? 4.5 : 6.7; if (f !== 'echse') { dot(M.DARK, nx, .7, 1, .9); for (const x of [-2.2, .8]) C(P.HAT, S, x, -3.6, 1.5, x - .3, f === 'wolf' ? -8 : -6.6, .25); } C(H, M.DARK, 2.2, 2.7, .3, nx - .6, 2.4, .3); if (f !== 'katze') { dot(M.WHITE, nx - 1.4, 2.8, .5, .9); dot(M.WHITE, nx - 2.8, 2.9, .5, .9); } if (f === 'echse') for (let i = 0; i < 4; i++) C(P.HAT, M.ACCENT, -1 - i * 1.3, -4.4 + i * 1.5, .9, -2 - i * 1.7, -6.2 + i * 1.6, .1); }
      if (kd === 'affe') { C(H, M.DARK, 1.2, 2.7, .3, 4.4, 2.5, .3); dot(M.DARK, 4.4, 1, .7, .5); E(H, M.ACCENT, -2.2, 0, 1.2, 1.5); }
    }
    // Bart
    if (kd === 'mensch' || f === 'bart') { const b = M.HAIR, bt = { over: [H], tex: strand }; if (f === 'vollbart' || f === 'bart') { E(H, b, 1.1, 3, 3.1, 3, 8, { clip: (x, y) => y > -.9 * h && !(x > .8 * h && y < -.1 * h), tex: strand }); C(H, b, 1.9, 2, .55, 3.7, 1.9, .4, bt); dot(M.DARK, 2.9, 2.8, 1.3, .4); C(H, b, 1.6, 5, 1.9, 1.9, 6.6, .9, { tex: strand }); } if (f === 'kinnbart') { E(H, b, 2.4, 4.2, 1.5, 1.4, 0, { tex: strand }); C(H, b, 1.9, 1.95, .35, 3.6, 1.95, .3, bt); } if (f === 'schnurrbart') C(H, b, 1.3, 2.3, .6, 4.2, 1.95, .6, { tex: strand }); if (f === 'maske') E(H, M.ACCENT, .7, 1.9, 3.7, 3.4, 6, { over: [H], clip: (x, y) => y > -1.7 * h }); }
  }
  hair(g, c, B, J, q, rear, at, E, C, h, strand); ears(g, c, B, J, rear, at, E, C, h); if (c.schmuck === 'ohrringe' && kd !== 'roboter') { dot(M.FX, B.mg ? -1.5 : -1.1, B.mg ? 2.9 : 2.1, .9, 1.3, .8); } if (!back && !B.mg) glasses(g, c, at, E, C, dot, h, hurt); hats(g, c, B, J, q, rear, at, E, C, h);
}
/* ---------- Comic-Kopf: Dreiviertelansicht mit zwei Augen, kraeftigen Brauen und Ohr ---------- */
// Multicolor aus mehreren Sprites: Augen als klare Doppelpunkte im Punktraster, sonst zerfaellt das Gesicht
const fett = c => F.bigC64(c) && c.mode === 'multi';
function stampFett(o, eyes, c) {
  if (!eyes) return; const N = o.N; let last = -9; for (const e of eyes) { let X = Math.round((o.X(e.p[0]) + 2) / 2); if (X < last + 2) X = last + 2; last = X; const y0 = Math.round(o.Y(e.p[1])) - 1, on = (x, y) => x >= 0 && x < N && o.p[y * N + x] === P.HEAD && (o.m[y * N + x] === M.SKIN || o.m[y * N + x] === M.HAIR && y > y0);
    for (let y = y0; y < y0 + (c.face === 'muede' ? 2 : 3); y++) for (const x of [2 * X - 3, 2 * X - 2]) if (on(x, y)) { o.m[y * N + x] = M.DARK; o.v[y * N + x] = 0; } }
}
function comicFace(g, c, B, J, q, at, E, C, dot, h) {
  const S = M.SKIN, H = P.HEAD, f = c.face, D = M.DARK, w = B.w, shut = q.hurt || q.dead || q.zu, gob = c.kind === 'goblin', one = f === 'einauge' || f === 'zyklop', on = { over: [H] }, big = g.N > 40, y0 = .75;
  if (gob) { if (!c.ohr || c.ohr === 'normal') { C(P.HAT, S, -2.4, .6, 1.7, -8, -2.2, .2); C(P.HAT, S, -2.8, .5, .7, -6, -1.2, .2, { add: -1.4 }); } if (f === 'nase') C(H, S, 2.4, 1.6, 1, 6.6, 2.6, 1); } else { E(H, S, -2.4, 1.1, 1.15, 1.45, 0, { add: -.1 }); if (big) dot(0, -2.3, 1.2, .5, 1, -1.5, [S]); }
  const spot = one ? [[2.2, y0, 2]] : [[.75, y0, 1], [3.35, y0, 0]]; if (shut) for (const [x, y] of spot) C(H, D, x - .6, y + .3, .24, x + .6, y + .3, .24, on); else g.eyes = spot.map(([x, y, k]) => ({ p: at(x, y), k }));
  const hard = ['streng', 'boese', 'narbe', 'bemalt', 'hauer', 'cyborg'].includes(f), loud = q.fx || q.hit || q.slash || q.mund, tilt = hard || loud || q.weapon && !w ? .35 : f === 'freundlich' || w ? -.12 : .08;
  if (g.N > 28 && !one && !fett(c)) { const b = gob ? S : M.HAIR, o = gob ? { over: [H], add: -1.3 } : { over: [H], add: -.5 }, r = (w ? .2 : .34) + (c.kind === 'goblin' ? .1 : 0), y = -.75; C(H, b, -.2, y - tilt, r, 1.6, y + tilt, r, o); C(H, b, 2.7, y + tilt, r, 4, y - tilt, r, o); }
  if (big && !(gob && f === 'nase')) dot(0, 2.3, 1.7, .5, .6, -1, [S]);
  if (shut) E(H, D, 2.1, 2.9, .5, .45); else if (loud) { E(H, D, 2.1, 2.8, 1, .7); if (big) E(H, M.RED, 2.2, 3.1, .6, .35); } else if (f === 'freundlich' || f === 'grinsen') { C(H, D, 1.2, 2.5, .2, 1.8, 2.9, .2); C(H, D, 1.8, 2.9, .2, 2.7, 2.8, .2); C(H, D, 2.7, 2.8, .2, 3.1, 2.4, .2); } else if (w && !gob) dot(M.RED, 2.1, 2.7, .9, .4, -.2, [S]); else dot(0, 2.1, 2.7, 1.4, .4, -2, [S]);
  if (w && big && !gob && !shut) dot(M.RED, -.4, 2, .7, .4, 1.5, [S]);
  if (gob && f !== 'nase' && !shut) for (const x of [1.2, 3]) dot(M.WHITE, x, 2.3, .6, .9);
  if (f === 'narbe') C(H, M.RED, -.2, -1.6, .22, .2, 2.4, .22, on); if (f === 'bemalt') for (const y of [1.7, 2.5]) { C(H, M.RED, -1.2, y, .26, .3, y + .1, .26, on); C(H, M.RED, 3.4, y + .1, .26, 4.2, y, .26, on); } if (f === 'sommer') for (const [x, y] of [[-.3, 1.9], [.4, 2.2], [3.3, 2], [1.4, 1.8]]) dot(0, x, y, .4, .4, -1.2, [S]);
  if (c.age === 'alt' && big) { dot(0, .3, 2, .9, .3, -1.1, [S]); dot(0, 1.8, -1.9, 2, .3, -1.1, [S]); }
  if (f === 'zombie') { dot(M.RED, -.8, 2, 1.2, .8); C(H, D, .2, 2.9, .2, 1.4, 3.3, .2); } if (f === 'cyborg') { E(H, M.WEAPON, -.5, 0, 2.3, 2.5, 0, on); dot(M.RED, .6, .7, 1.2, 1.2, 1); if (g.eyes) g.eyes = g.eyes.filter(e => !e.k); } if (f === 'dreitage') E(H, S, 1, 3.4, 3.6, 1.7, 0, { over: [H], add: -.75 }); if (f === 'maske') E(H, M.ACCENT, .9, 3.2, 5, 1.9, 0, on);
  if (f === 'vollbart' || f === 'bart') { g.poly(H, M.HAIR, [at(-2.6, .8), at(-1.4, 1.9), at(.6, 2), at(3.6, 1.8), at(4.5, 1.2), at(4.2, 4), at(2.8, 5.8), at(.8, 6), at(-1.4, 4.6)]); C(H, D, 1.5, 2.9, .24, 2.8, 2.9, .24); } if (f === 'kinnbart') { E(H, M.HAIR, 2.1, 4, 1.5, 1.2); C(H, M.HAIR, .9, 2.2, .3, 3.2, 2.2, .3, on); } if (f === 'schnurrbart') { C(H, M.HAIR, .5, 2.6, .35, 2, 2, .5); C(H, M.HAIR, 2, 2, .5, 3.7, 2.5, .35); }
  const t = c.brille; if (t && t !== 'keine') { const A = M.ACCENT; if (t === 'stirn') { C(P.HAT, M.WEAPON, -4.4, -2.4, .5, 0, -2.9, .5); for (const x of [.8, 3.2]) E(P.HAT, A, x, -2.9, 1.3, 1.1); } else if (t === 'sonnen') { E(H, D, .7, .8, 1.5, 1.2); E(H, D, 3.4, .8, 1.1, 1.2); C(H, D, -2.4, .4, .28, 3.6, .3, .28); dot(M.WHITE, .3, .4, .7, .4); g.eyes = null; } else if (t === 'cyber') { C(H, M.WEAPON, -1.4, .7, 1.3, 4.2, .7, 1.3); C(H, A, -.4, .7, .7, 4.3, .7, .7, { add: 1 }); g.eyes = null; } else if (t === 'drei') { C(H, M.WHITE, -.8, .7, 1.4, 4, .7, 1.4); E(H, M.RED, .7, .7, 1.1, 1); E(H, M.BLUE, 3.3, .7, .9, 1); g.eyes = null; } else if (t === 'klappe') { C(H, D, -3.6, -2.4, .28, 4, .2, .28, on); E(H, D, .7, .8, 1.4, 1.4); if (g.eyes) g.eyes = g.eyes.filter(e => !e.k); } else { const m = t === 'brille' ? D : t === 'monokel' ? M.FX : t === 'schutz' ? M.WEAPON : A, ring = (x, r) => g.ell(H, m, at(x, y0), r * h, 1.45 * h, 0, { over: [H], clip: (X, Y) => (X / (r - .42) / h) ** 2 + (Y / 1.03 / h) ** 2 > 1 }); ring(.75, 1.5); if (t !== 'monokel') { ring(3.35, 1.15); C(H, m, -2.4, .4, .2, -.7, .5, .2, on); } } }
}
/* ---------- Manga-Kopf ---------- */
function mangaFace(g, c, B, J, q, at, E, C, dot, h) {
  const S = M.SKIN, H = P.HEAD, f = c.face, D = M.DARK, w = B.w, tilt = Math.abs(((J.ha % 360) + 540) % 360 - 180) > 42, shut = q.hurt || q.dead || q.zu || tilt && !q.wach, gob = c.kind === 'goblin', one = f === 'einauge';
  if (gob) { C(H, S, 3.6, .8, .9, f === 'nase' ? 7.4 : 5.6, 1.8, f === 'nase' ? 1.1 : .5); if (!c.ohr || c.ohr === 'normal') { C(P.HAT, S, -1.6, .6, 1.6, -7.8, -2.4, .2); C(P.HAT, S, -1.9, .6, .6, -5.4, -1.2, .2, { add: -1.2 }); } }
  else { E(H, S, -1.7, 1, .95, 1.4, 8, { add: -.35 }); dot(0, 3.55, 1.9, .5, .5, -1.1, [S]); }
  // Augen werden erst in der Zielgroesse gesetzt, dann bleiben sie scharf
  const spot = one ? [[2.1, .9, 2]] : [[.95, .95, 1], [3.4, .95, 0]]; if (shut) for (const [x, y, k] of spot) { C(H, D, x - (k ? .8 : .4), y + .4, .28, x + (k ? .8 : .4), y + .1, .28, { over: [H] }); } else g.eyes = spot.map(([x, y, k]) => ({ p: at(x, y), k }));
  if (!gob) { const hard = f === 'streng' || f === 'cyborg', b = M.HAIR; if (g.N > 40) { C(H, b, 0, hard ? -1.9 : -1.6, .2, 1.7, hard ? -1.1 : -1.9, .16, { over: [H] }); C(H, b, 3, hard ? -1.1 : -1.9, .16, 3.9, hard ? -1.6 : -1.7, .16, { over: [H] }); } } else C(H, S, 0, -1.4, .5, 3.8, -.6, .5, { add: -1 });
  const loud = q.fx || q.hit || q.slash || q.mund; if (shut) dot(D, 2.6, 3.3, .9, .8); else if (loud) { E(H, D, 2.5, 3.1, .8, .75); E(H, M.RED, 2.6, 3.4, .5, .35); } else if (f === 'freundlich' || f === 'grinsen') { C(H, D, 1.9, 2.8, .2, 2.5, 3.2, .2); C(H, D, 2.5, 3.2, .2, 3.1, 2.8, .2); } else dot(0, 2.5, 3.1, .9, .4, -1.9, [S]);
  if (gob && f !== 'nase' && !shut) { dot(M.WHITE, 1.8, 3, .6, .9); dot(M.WHITE, 3.2, 2.9, .6, .9); }
  if (f === 'narbe') C(H, M.RED, .4, -1.2, .22, 1.3, 2.8, .22, { over: [H] }); if (f === 'bemalt') { for (const y of [2.2, 3]) C(H, M.RED, -.4, y, .28, 1.4, y + .2, .28, { over: [H] }); } if (f === 'sommer') for (const [x, y] of [[.2, 2.3], [1, 2.6], [1.7, 2.3]]) dot(0, x, y, .4, .4, -1.2, [S]);
  if (f === 'zombie') { dot(M.RED, -.2, 2.4, 1.2, .8); C(H, D, .4, 3, .2, 1.6, 3.6, .2); } if (f === 'cyborg') { E(H, M.WEAPON, -.6, -.2, 2.2, 2.4, 0, { over: [H] }); dot(M.RED, -.4, .4, 1, 1, 1); } if (f === 'dreitage') E(H, S, 1, 4, 2.6, 1.5, 8, { over: [H], add: -.8 }); if (f === 'maske') E(H, M.ACCENT, 1, 3.4, 4.2, 2.2, 0, { over: [H] });
  if (f === 'vollbart' || f === 'bart') { g.poly(H, M.HAIR, [at(-1.8, 1.4), at(-.4, 2.6), at(3.6, 2.5), at(3, 5), at(1.6, 7.4), at(-.6, 5)]); C(H, D, 2.2, 3.4, .25, 3.2, 3.3, .25); } if (f === 'kinnbart') { g.poly(H, M.HAIR, [at(1, 4), at(3, 4), at(1.8, 6.4)]); } if (f === 'schnurrbart') C(H, M.HAIR, 1.2, 3, .4, 3.7, 2.7, .4);
  const t = c.brille; if (t && t !== 'keine') { const A = M.ACCENT, on = { over: [H] }; if (t === 'stirn') { C(P.HAT, M.WEAPON, -4, -2.6, .5, .4, -3.2, .5); E(P.HAT, A, 1.8, -3.2, 1.9, 1.2); } else if (t === 'sonnen') { E(H, D, 1.2, .7, 1.7, 1.5); E(H, D, 3.6, .7, .8, 1.4); C(H, D, -1.8, .2, .3, 1, .2, .3); dot(M.WHITE, .7, .2, .8, .5); g.eyes = null; } else if (t === 'cyber') { C(H, M.WEAPON, -1.4, .6, 1.5, 4, .7, 1.3); C(H, A, -.2, .6, .8, 4.1, .7, .8, { add: 1 }); g.eyes = null; } else if (t === 'drei') { C(H, M.WHITE, -1.4, .7, 1.6, 4, .7, 1.5); E(H, M.RED, 1.2, .7, 1.2, 1.1); E(H, M.BLUE, 3.6, .7, .7, 1.1); g.eyes = null; } else if (t === 'klappe') { C(H, D, -3.6, -2.4, .3, 4, .2, .3, on); E(H, D, 1.2, .7, 1.7, 1.7); if (g.eyes) g.eyes = g.eyes.filter(e => !e.k); } else if (g.eyes) g.eyes.forEach(e => { e.g = t === 'brille' ? D : t === 'monokel' ? (e.k ? M.FX : 0) : A; }); if (['brille', 'rund', 'schutz'].includes(t)) C(H, t === 'brille' ? D : A, -1.8, .4, .25, .2, .5, .25, on); }
}
// Augenmuster je Groesse: K Wimper, w Augenweiss, i Iris, p Pupille, l Lichtpunkt
const EYE = {
  5: { 1: ['KKK', 'wlp', 'wpp', 'wii', '.ii'], 0: ['KK', 'lp', 'pp', 'ii', 'i.'], 2: ['KKKKK', 'wwlpw', 'wwppw', 'wwiiw', '.wii.'] },
  4: { 1: ['KKK', 'wlp', 'wpi', '.ii'], 0: ['KK', 'lp', 'pi', 'i.'], 2: ['KKKK', 'wlpw', 'wpiw', 'wiiw'] },
  3: { 1: ['KK', 'wp', 'wi', '.i'], 0: ['K', 'p', 'i', 'i'], 2: ['KKK', 'wpw', 'wiw'] },
  2: { 1: ['K', 'p', 'i'], 0: ['K', 'p', 'i'], 2: ['KK', 'wp', 'wi'] },
  1: { 1: ['K', 'K'], 0: ['K', 'K'], 2: ['K', 'K'] }
};
// Comic-Augen: hoch und dunkel mit Lichtpunkt, unten schimmert die Augenfarbe
const EYE_C = {
  5: { 1: ['.pp', '.lp', 'Kpp', '.pi', '.ii'], 0: ['pp', 'lp', 'pp', 'ii', 'i.'], 2: ['wppw', 'wlpw', 'wppw', 'wiiw'] }, 4: { 1: ['pp', 'lp', 'pp', 'ii'], 0: ['pp', 'lp', 'pp', 'ii'], 2: ['wppw', 'wlpw', 'wppw', 'wiiw'] },
  3: { 1: ['pp', 'lp', 'ii'], 0: ['pp', 'lp', 'ii'], 2: ['wpw', 'wpw', 'wiw'] }, 2: { 1: ['p', 'p'], 0: ['p', 'p'], 2: ['wp', 'wp'] }, 1: { 1: ['K', 'K'], 0: ['K', 'K'], 2: ['K', 'K'] }
};
function stampEyes(o, eyes, c, k, tiny) {
  if (!eyes) return; if (tiny && c.mode === 'multi' && eyes.length > 1) eyes = eyes.filter(e => e.k); const N = o.N, w = c.sex === 'w', lv = tiny ? 1 : N >= 62 ? w ? 5 : 4 : N >= 46 ? 3 : 2, hot = c.kind === 'goblin' || c.face === 'zombie', mat = { K: M.DARK, w: hot ? M.FX : M.WHITE, i: M.IRIS, p: M.DARK, l: M.WHITE };
  const put = (x, y, m, force) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = y * N + x; if (o.p[i] !== P.HEAD || !(o.m[i] === M.SKIN || force && o.m[i] === M.HAIR)) return; o.m[i] = m; o.v[i] = 0; };
  let last = -9; for (const e of eyes) { const g = (c.look === 'comic' ? EYE_C : EYE)[lv][e.k], H = g.length, W = g[0].length; let x0 = Math.round((tiny ? e.p[0] * k : o.X(e.p[0])) - W / 2), y0 = Math.round((tiny ? e.p[1] * k : o.Y(e.p[1])) - H / 2); if (tiny && !e.k && x0 <= last + 1) x0 = last + 2; last = x0; g.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; if (c.face === 'muede' && y === 1) ch = 'K'; put(x0 + x, y0 + y, mat[ch], y > 0 || lv > 3); })); if (e.g && lv > 1) for (let x = -1; x <= W; x++) put(x0 + x, y0 + H, e.g, 1); }
}
// klare Flaechen wie in gezeichneten Serien: Licht, Grundton, ein harter Schatten; Haare behalten ein Glanzband
function cel(o, c) {
  const soft = F.depthOf(c) > 16 ? .45 : .12; for (let i = 0; i < o.v.length; i++) { const m = o.m[i]; if (!m || m >= 9 && m <= 12) continue; const v = o.v[i], z = o.f[i] ? -.8 : m === M.HAIR ? v > .95 ? 1 : v < -.55 ? -.9 : 0 : v < -.62 ? -.95 : v > 1.12 && m !== M.SKIN ? .75 : 0; o.v[i] = z * (1 - soft) + Math.max(-1.6, Math.min(1.4, v)) * soft; } return o;
}
// Trennlinien: wo ein Koerperteil vor einem anderen liegt, bekommt der hintere eine dunkle Kante
const plainTone = o => { for (let i = 0; i < o.v.length; i++) { const m = o.m[i], v = o.v[i]; o.v[i] = o.f[i] ? -.7 : m === M.SKIN ? 0 : m === M.HAIR || o.p[i] === P.HAT ? v < -1.1 ? -.6 : v > 1 ? .7 : 0 : v < -1.2 ? -.6 : 0; } return o; };
function contour(o) { const { N, p, m, v } = o, dark = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!m[i] || m[i] >= 9 && m[i] <= 12) continue; for (const j of [x ? i - 1 : i, x < N - 1 ? i + 1 : i, y ? i - N : i, y < N - 1 ? i + N : i]) if (m[j] && p[j] > p[i] && p[i] !== P.HEAD && p[i] !== P.HAT) { dark.push(i); break; } } for (const i of dark) v[i] = Math.min(v[i], -1.7); return o; }
function mangaHair(g, c, B, J, q, at, E, C, h, covered) {
  const m = M.HAIR, H = P.HEAD, s = c.hair, w = B.w, long = ['lang', 'pony', 'mega', 'boden', 'wellen', 'wild', 'mittel', 'bob', 'vokuhila', 'seitzopf', 'asym', 'schwaenze', 'zoepfe'].includes(s);
  const shine = (u, v_, x, y) => { const X = (x - J.head[0]) / h, Y = (y - J.head[1]) / h, z = Y + 3 + Math.abs(((X * .8 + 40) % 1.6) - .8) * .9 + X * .12; return (Math.abs(z) < .62 && X > -4.4 && X < 3.4 ? 1.5 : 0) + Math.sin(X * 1.3 + Y * .4) * .12; }, t = { tex: shine };
  const roh = fett(c), deep = { pony: 1.1, topf: 1.1, bob: .6, sidecut: .2, asym: .6 }[s] ?? .1, tooth = roh ? 0 : { topf: .25, pony: .5, bob: .5 }[s] ?? 1.9, side = { bob: 3.8, topf: 1.4, asym: 3.6 }[s] || (long ? 3.4 : 1.7);
  E(H, m, -.5, -1.6, 5.05, 4.95, 0, { tex: shine, clip: (X, Y) => { const x = X / h - .5, y = Y / h - 1.6, saw = Math.abs((((x + 9.2) / 2.1) % 1) - .5) * 2, f = -2 + deep + saw * tooth - (x > 3.2 ? .6 : 0); if (y < f && x > -2.4) return x < 4.3; return x <= -1.9 && y < side; } });
  if (covered) return; const spike = (x, y, r, X, Y) => C(P.HAT, m, x, y, r, X, Y, .1, t);
  if (['kurz', 'scheitel', 'mittel', 'vokuhila', 'sidecut', 'wild'].includes(s)) { spike(-3.4, .4, 1.5, -6.2, 2.4); spike(-3.8, -1.4, 1.6, -7, -.6); if (!w || s === 'wild') { spike(-3, -3.6, 1.7, -6, -4.6); spike(-1, -5, 1.6, -2.6, -7.4); spike(1.4, -5, 1.4, 2.6, -6.8); } }
  if (long || w && !['igel', 'kurz'].includes(s)) { C(P.HAT, m, -1.5, -1, 1, -1.5, 4 + (s === 'bob' ? -.4 : 1), .2, t); C(H, m, 3.6, -2.2, .7, 4.2, 1.6, .12, t); }
}
function glasses(g, c, at, E, C, dot, h, hurt) {
  const t = c.brille, H = P.HEAD; if (!t || t === 'keine' || !F.GLASS_KINDS.includes(c.kind)) return; const D = M.DARK;
  if (t === 'stirn') { C(P.HAT, M.WEAPON, -3.8, -2.6, .5, 1, -3.4, .5); E(P.HAT, M.ACCENT, 2.4, -3.4, 1.7, 1.1); return; }
  C(H, t === 'schutz' || t === 'rund' ? M.ACCENT : D, -1.2, -.2, .3, 1.4, -.5, .3, { over: [H] });
  if (t === 'sonnen') { E(H, D, 2, -.2, 1.5, 1.2); E(H, D, 3.9, -.2, .7, 1.1); dot(M.WHITE, 1.6, -.8, .6, .4); } else if (t === 'klappe') { C(H, D, -3.4, -2.6, .3, 3.6, -1.6, .3, { over: [H] }); E(H, D, 2, -.3, 1.4, 1.4); }
  else if (t === 'cyber') { C(H, M.WEAPON, .6, -.4, 1.4, 4.2, -.3, 1.3); C(H, M.ACCENT, .8, -.4, .7, 4.4, -.3, .7, { add: 1 }); }
  else if (t === 'drei') { C(H, M.WHITE, .8, -.3, 1.3, 4.1, -.2, 1.2); dot(M.RED, 1.8, -.3, 1.5, 1.4); dot(M.BLUE, 3.9, -.2, 1, 1.4); }
  else { const m = t === 'brille' ? D : t === 'schutz' ? M.WEAPON : t === 'monokel' ? M.FX : M.ACCENT; E(H, m, 2.1, -.2, 1.65, 1.5); E(H, t === 'schutz' ? M.BLUE : M.WHITE, 2.1, -.2, 1.05, .95, 0, { add: .6 }); if (!hurt) dot(D, 2.4, -.2, .8, .9); if (t !== 'monokel') E(H, m, 3.95, -.1, .6, 1.3); else C(H, M.FX, 1.4, 1, .2, .6, 4, .2); }
}
// Haarstraehne, die in Weltkoordinaten nach unten faellt und hinter der Bewegung herweht
// weiche Straehne: eine helle und eine dunkle Seite statt vieler Linien
const soft = (t, u) => (Math.abs(u + .15) < .2 ? .16 : u > .62 ? -.12 : 0);
function chain(g, p, m, from, len, r0, r1, q, o = {}) {
  let x = from[0], y = from[1]; const n = Math.max(3, Math.ceil(len / 3)), l = len / n, pts = [[x, y]]; for (let i = 0; i < n; i++) { const t = (i + 1) / n, a = (o.lean || 0) * (1 - t) + (q.wind === 2 ? 150 * Math.min(1, t * 2) : q.wind === -1 ? 14 * t : q.wind * 46 * Math.min(1, t * 1.6)) + (o.wave ? Math.sin(i * 1.5 + (q.ph || 0) * .8) * o.wave : Math.sin(i * .9 + (q.ph || 0) * .785) * (q.wind ? 12 : 3)); x -= Math.sin(a * D2R) * l; y += Math.cos(a * D2R) * l; const lim = V - r1 - .4; if (y > lim) { x -= (y - lim) * .8; y = lim; } pts.push([x, y]); }
  return strand2(g, p, m, pts, t => mix(r0, r1, t), o);
}
function strand2(g, p, m, pts, r, o = {}) { const n = pts.length - 1; for (let i = 0; i < n; i++) g.cap(p, typeof m === 'function' ? m(i) : m, pts[i], r(i / n), pts[i + 1], r((i + 1) / n), { tex: o.tex || soft, far: o.far, over: o.over, add: o.add, ends: .001 }); return pts; }
/* Gebundenes Haar: setzt am Kopf an, steigt kurz heraus und faellt dann mit der Schwerkraft.
 * art: glatt, flecht (Zopfmuster), bubble (Kugeln mit Gummis), welle, kraus */
function pony(g, p, p0, len, k, q, o = {}) {
  const n = Math.max(6, Math.ceil(len / 1.7)), l = len / n, pts = [p0.slice()], art = o.art || 'glatt', R = (o.r || 1.9) * k, m = M.HAIR; let [x, y] = p0; const wind = q.wind === 2 ? 128 : q.wind === -1 ? 4 : (q.wind || 0) * 30, up = o.up == null ? 78 : o.up;
  if (o.path) o.path(p0, len, n).forEach(z => pts.push(z)); else for (let i = 0; i < n; i++) { const t = (i + 1) / n, a = up * Math.max(0, 1 - i * l / (4.6 * k)) + wind * Math.min(1, t * 1.8) * (q.wind > 0 && q.wind < 2 ? 1.25 - t * .5 : 1) + Math.sin(i * .5 + (q.ph || 0) * .785) * (q.wind ? 8 : 2) + (art === 'welle' ? Math.sin(i * 1.05) * 26 : 0) + (o.in || 0) * t; x -= Math.sin(a * D2R) * l; y += Math.cos(a * D2R) * l; const lim = V - R * .6 - .4; if (y > lim) { x -= (y - lim) * .8; y = lim; } pts.push([x, y]); }
  const N = pts.length - 1; if (art === 'flecht') { for (let i = 0; i < N; i++) { const t = i / N, r = R * (t < .06 ? .8 : 1) * (1 - t * .32), dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], d = Math.hypot(dx, dy) || 1, s = i % 2 ? .32 : -.32, tuft = t > .88; g.ell(p, tuft && i === Math.ceil(N * .88) ? M.ACCENT : m, [pts[i][0] - dy / d * r * (tuft ? 0 : s), pts[i][1] + dx / d * r * (tuft ? 0 : s)], r * (tuft ? .6 : .8), r * 1.05, Math.atan2(dy, dx) / D2R - 90 + (i % 2 ? 24 : -24), { far: o.far, add: i % 2 ? .2 : -.16 }); } }
  else if (art === 'bubble') { const c = Math.max(3, Math.round(len / (5.4 * k))); for (let b = 0; b < c; b++) { const a = pts[Math.round(b * N / c)], e = pts[Math.round((b + 1) * N / c)], z = 1 - b / c * .35; g.cap(p, m, a, R * .55 * z, e, R * .5 * z, { bulge: R * .7 * z, far: o.far, tex: soft }); } for (let b = 1; b < c; b++) { const a = pts[Math.round(b * N / c)]; g.ell(p, M.ACCENT, a, R * .62, .6 * k + .2, 0, { far: o.far }); } const a = pts[N]; g.cap(p, m, a, R * .4, [a[0] - .4, Math.min(V - .6, a[1] + 2.4 * k)], .3, { far: o.far }); }
  else { const w = art === 'kraus' ? 1.5 : art === 'welle' ? 1.12 : 1; strand2(g, p, m, pts, t => R * w * (t < .16 ? .62 + t * 2.6 : t < .55 ? 1.04 : Math.max(.12, 1.04 - (t - .55) * 1.95)), { far: o.far, tex: art === 'kraus' ? (t, u, X, Y) => Math.sin(X * 2.2) * Math.sin(Y * 2) * .35 : soft }); if (art === 'kraus') for (let i = 2; i < N; i += 2) g.ell(p, m, [pts[i][0] + (i % 4 ? 1 : -1) * R * .9, pts[i][1]], R * .8, R * .8, 0, { far: o.far, add: i % 4 ? .12 : -.12 }); }
  if (!o.noband) g.ell(p, M.ACCENT, [p0[0] + .2, p0[1]], .95 * k, 1.05 * k, 0, { far: o.far }); return pts;
}
/* Krabbeln: Haare und Umhang laufen ueber den Ruecken oder haengen senkrecht herab (c.fall) */
const overBack = (J, B, lift) => { const u = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1; return [d[1] / l, -d[0] / l]; }, out = (p, q, r) => { let n = u(p, q); if (n[1] > 0) n = [-n[0], -n[1]]; return [p[0] + n[0] * r, p[1] + n[1] * r]; }; return [out(J.C, J.chest, B.chest * .62 + lift), out(J.chest, J.W, B.chest * .98 + lift), out(J.W, J.P, B.waist * 1.02 + lift), out(J.P, J.W, B.hip * .98 + lift), [J.P[0] - B.hip * .95 - lift * .5, J.P[1] + 1], [J.P[0] - B.hip * 1.05 - lift * .5, J.P[1] + 40]]; };
const onBack = (J, B, lift) => (p0, len, n) => { const w = [p0, ...overBack(J, B, lift)].filter((p, i, a) => !i || i > 3 || p[0] < p0[0] - .5), out = [], l = len / n; let i = 0, a = p0, rest = l; while (out.length < n && i < w.length - 1) { const b = w[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < rest) { rest -= d; a = b; i++; } else { a = [mix(a[0], b[0], rest / d), Math.min(V - 1, mix(a[1], b[1], rest / d))]; out.push(a); rest = l; } } while (out.length < n) out.push(out[out.length - 1] || p0); return out; };
const COVER = ['raumhelm', 'ritter', 'kapuze'];
function longHair(g, c, B, J, q, rear) { // hinter dem Kopf, vor dem Ruecken
  if (c.kind !== 'mensch' || COVER.includes(c.hat) && c.hat !== 'kapuze') return; const h = B.head, a = J.ha, at = (x, y) => [J.head[0] + (x * cos(a) - y * sin(a)) * h, J.head[1] + (x * sin(a) + y * cos(a)) * h], s = c.hair, k = h, A = P.HEAD, m = M.HAIR, x = rear ? 0 : -2.6, e = c.hat === 'keine' || c.hat === 'stirnband' || c.hat === 'krone' ? 0 : 1;
  const L = { mittel: [7, 3.4, 2.6], lang: [13, 3.5, 1.9], pony: [14, 3.5, 1.9], mega: [25, 3.8, 1.8], boden: [44, 4, 2.6], wellen: [17, 3.8, 2.4], wild: [13, 4.8, 2.4], vokuhila: [9, 2.8, 1.3], asym: [6, 3.2, 1.6] }[s];
  const four = q.crawl, down = four && c.fall === 'boden', path = four && !down ? onBack(J, B, 1.2) : null, hang = down ? { ...q, wind: 0 } : q;
  if (L) { const p0 = down ? at(-1.4, 1.6) : at(x, .4), len = Math.min(L[0] * k * (B.cm && s !== 'boden' ? s === 'mega' ? .8 : .66 : 1), Math.max(6, V + 1.5 - L[2] * k - p0[1])), r0 = L[1] * k * (rear ? 1.25 : 1) * (four ? .8 : 1), r1 = L[2] * k * (four ? .7 : 1); if (path) strand2(g, A, m, [at(-1.5, -.6), at(-2.6, .4), ...path(at(-2.6, .6), Math.min(L[0] * k, 36), 10)], t => mix(r0, r1, t) * .8); else chain(g, A, m, p0, len, r0, r1, hang, { wave: s === 'wellen' ? 18 : 0 }); if (s === 'wild') for (let i = 0; i < 5; i++) g.cap(A, m, at(-3, -2 + i * 1.8), 1.3 * k, at(-7 - i % 2 * 1.4, -2.6 + i * 2.8), .2); }
  if (s === 'dread') for (let i = 0; i < 4; i++) { const b = at(x + 1.4 - i * 1.1, -.5 + i * .3); if (path) strand2(g, A, n => n % 3 === 1 ? M.ACCENT : m, [b, ...path(at(-2.6, .4 + i * .3), (15 - i) * k, 7).map(z => [z[0], z[1] - 1 + i * .8])], () => .85 * k, { tex: () => 0 }); else chain(g, A, n => n % 3 === 1 ? M.ACCENT : m, b, (15 - i) * k, .95 * k, .8 * k, { ...hang, ph: (q.ph || 0) + i }, { tex: () => 0 }); }
  const T = { zopf: [[-4, -.6], 12, 'glatt', 40, 1.7], pferd: [[-3.7, -3.6], 17, 'glatt', 84, 1.9], tiefpferd: [[-3.9, 1.4], 14, 'glatt', 24, 1.8], wellenpferd: [[-3.9, -1.8], 18, 'welle', 62, 2], krauspferd: [[-3.8, -2.6], 14, 'kraus', 76, 2], flechtpferd: [[-3.7, -3.6], 24, 'flecht', 80, 1.7], bubble: [[-3.8, -2.8], 21, 'bubble', 70, 1.9], langzopf: [[-3.6, 1.8], 25, 'flecht', 14, 1.6] }[s];
  if (T) { const p0 = rear ? at(0, T[0][1] * .7 + 1) : e ? at(-3.9, Math.max(1, T[0][1])) : at(...T[0]); pony(g, A, p0, Math.min(T[1] * k, Math.max(8, V + 3 - p0[1])), k, hang, { art: T[2], up: rear ? 0 : down ? 20 : e ? 24 : T[3], r: T[4], path: path && !rear ? path : null }); }
  // zwei Zoepfe: der ferne hinter dem Kopf, der nahe folgt in hair() vor der Schulter
  const Z = { schwaenze: [[-1.8, -1.8], 15, 'glatt', 34], zoepfe: [[-1.7, 2.4], 14, 'flecht', 8], rattenschwanz: [[-2, 1.2], 9, 'glatt', 40] }[s]; if (Z) for (const d of rear ? [-1, 1] : [1]) { const p0 = rear ? at(d * 4.4, Z[0][1] + .6) : at(Z[0][0] - 1.4, Z[0][1] - .4); pony(g, A, p0, Z[1] * k, k, rear ? { ph: q.ph, wind: 0 } : hang, { art: Z[2], up: rear ? -d * Z[3] * .7 : Z[3], r: 1.45, far: rear ? 0 : 1, path }); }
}
function nearTail(g, c, B, J, q, at, h) { // naher Zopf, wird nach Kopf und Schulter gezeichnet
  const s = c.hair, k = h, Z = { schwaenze: [[-1.5, -1], 15, 'glatt', 30], zoepfe: [[-1.2, 3], 14, 'flecht', 4], rattenschwanz: [[-1.4, 1.8], 9, 'glatt', 34] }[s]; if (!Z || c.kind !== 'mensch' || COVER.includes(c.hat)) return; const four = q.crawl, down = four && c.fall === 'boden'; pony(g, P.HAT, at(...Z[0]), Z[1] * k, k, down ? { ...q, wind: 0 } : { ...q, wind: q.wind > 0 && q.wind < 2 ? q.wind * .8 : q.wind }, { art: Z[2], up: Z[3], r: 1.5, path: four && !down ? onBack(J, B, -1.4) : null });
}
function hair(g, c, B, J, q, rear, at, E, C, h, strand) {
  if (c.kind === 'goblin' || c.kind === 'monster' || c.kind === 'tier' || c.kind === 'affe') { if (c.hair !== 'glatze' && c.hat === 'keine' && c.kind !== 'affe') for (let i = 0; i < 6; i++) C(P.HEAD, M.HAIR, 2.4 - i * 1.3, -4.2 + i * i * .12, 1.2, 1.4 - i * 1.7, -7 + i * .5, .2); return; }
  if (c.kind !== 'mensch') return; let s = c.hair; if (s === 'glatze' || COVER.includes(c.hat)) return; const m = M.HAIR, H = P.HEAD, covered = !F.HAIR_HATS.includes(c.hat), t = { tex: strand };
  if (rear) { E(H, m, 0, -.9, s === 'afro' ? 6.2 : 4.6, s === 'afro' ? 6 : 5, 0, { tex: strand, clip: s === 'iro' ? x => Math.abs(x) < 1.2 * h : s === 'halb' ? (x, y) => y > -1.5 * h : null }); if (s === 'dutt') E(P.HAT, m, 0, -5, 2, 1.9, 0, t); if (s === 'doppeldutt') for (const x of [-3, 3]) E(P.HAT, m, x, -5.6, 2.2, 2.1, 0, t); if (s === 'held') for (let i = 0; i < 7; i++) C(P.HAT, m, -3 + i, -3, 1.6, -8 + i * 2.7, -7.5 + Math.abs(i - 3) * 1.5, .15, t); if (s === 'turm') E(P.HAT, m, 0, -5.5, 3.4, 4, 0, t); return; }
  // Kappe: Ansatz an Stirn und Schlaefe
  if (s === 'seitzopf') { C(P.HAT, M.ACCENT, -1, 4.2, 1, -.6, 4.6, 1); C(P.HAT, m, -.7, 5.2, 1.3, -.2, 9, 1.5, t); C(P.HAT, m, -.2, 9, 1.5, -.8, 12.4, .2, t); }
  const line = { kurz: 1, scheitel: 1, topf: 2, bob: 1.2 }[s] || 1, side = { bob: 4.2, topf: 1.4, mittel: 3.4 }[s] || (['lang', 'pony', 'mega', 'boden', 'wellen', 'wild', 'dread', 'vokuhila', 'seitzopf', 'asym'].includes(s) ? 3 : 1.5), ends = { bob: -.9, mittel: -1.2 }[s] || -1.7;
  const cap = (rx, ry, front, low, bk) => E(H, m, -.55, -1.35, rx, ry, 0, { tex: strand, clip: (X, Y) => { const x = X / h - .55, y = Y / h - 1.35; if (y < front) return x < 3.9 - Math.max(0, y + 4) * .35; if (y < front + 1 && x < 1.2) return true; return x < bk && y < low; } });
  if (s === 'igel') { cap(4.35, 4.4, -3, 1, -1.8); return; }
  if (s === 'halb') { E(H, m, -.6, -.6, 4.5, 4, 0, { tex: strand, clip: (X, Y) => X < -1.1 * h && Y > -2.4 * h && Y < 2.6 * h }); return; }
  if (s === 'iro' && !covered) { for (let i = 0; i < 9; i++) C(P.HAT, m, 2.4 - i * .85, -4.7 + i * i * .07, .9, 2 - i * 1.15, -8.4 + i * i * .1, .4, t); return; }
  if (s === 'sidecut') { cap(4.2, 4.3, -3.2, 1, -2); if (!covered) { E(P.HAT, m, 1.2, -4.2, 3.6, 2.2, 14, t); C(P.HAT, m, 2.6, -4, 1.3, 4.6, -1.4, .4, t); } return; }
  if (B.mg) mangaHair(g, c, B, J, q, at, E, C, h, covered); else cap(4.75, 4.75, line === 2 ? -1.2 : -2.5, side, ends); if (covered) return;
  if (s === 'scheitel') { E(P.HAT, m, 1.2, -4, 3.4, 1.8, 16, t); C(H, M.SKIN, -1.4, -5.4, .25, -.6, -4, .25); }
  if ((s === 'topf' || s === 'pony') && !B.mg) C(H, m, -3, -2.2, 1.4, 3.6, -2, 1.2, t); if (s === 'tolle') { E(P.HAT, m, 2.2, -5.2, 3.2, 2.2, -14, t); E(P.HAT, m, 3.6, -5.8, 1.6, 1.5, 0, t); }
  if (s === 'bob') { E(H, m, -2.4, 1.4, 2.6, 3.4, 0, t); if (!B.mg) C(H, m, .2, -2.6, 1.2, 3.6, -2.2, .9, t); } if (['lang', 'mega', 'boden', 'wellen', 'mittel', 'zopf', 'pferd', 'zoepfe', 'langzopf', 'schwaenze', 'tiefpferd', 'wellenpferd', 'krauspferd', 'flechtpferd', 'bubble', 'rattenschwanz'].includes(s) && B.w && !B.mg) C(H, m, 1.2, -3.8, 1.3, 3.7, -1.7, .4, t);
  if (s === 'held') for (const [x, y, X, Y, r] of [[-3.4, -1, -8.6, 1.6, 1.7], [-3.6, -3, -9.4, -3, 1.8], [-2.6, -4.6, -7.4, -8, 1.9], [-.4, -5.4, -2.8, -10.4, 1.9], [1.8, -5, 2.6, -9.6, 1.7], [2.8, -4, 6, -6.6, 1.3]]) C(P.HAT, m, x, y, r, X, Y, .15, t);
  if (s === 'asym') { E(P.HAT, m, 1.4, -3.8, 3.8, 2, 14, t); C(P.HAT, m, 2.8, -3.6, 1.5, 4.5, 1.4, .2, t); C(H, m, -2, .6, 1.8, -1.6, 4.4, .3, t); }
  if (s === 'doppeldutt') for (const [x, y] of [[-3.6, -5.4], [1.8, -6.2]]) { E(P.HAT, m, x, y, 2.3, 2.2, 0, t); C(P.HAT, M.ACCENT, x + .3, y + 1.9, .5, x + 1.3, y + 1.8, .5); }
  if (s === 'kranz') for (let i = 0; i < 8; i++) E(P.HAT, i % 4 === 2 ? M.ACCENT : m, -4.6 + i * 1.15, -2.6 - Math.sin(i / 7 * 3.1) * 1.6, 1.15, 1, i % 2 ? 30 : -30, { add: i % 2 ? -.4 : .3 });
  if (s === 'locken') for (const [x, y] of [[3, -4], [.8, -5.4], [-1.8, -5.2], [-4, -3.4], [-4.8, -.8], [-4.4, 1.6], [1.8, -3], [-.6, -3.6]]) E(P.HAT, m, x, y, 1.8, 1.7, 0, { add: -.1 });
  if (s === 'stachel') for (let i = 0; i < 8; i++) { const w = -20 + i * 24; C(P.HAT, m, -.3 + Math.cos((-w) * D2R) * 3, -1.6 + Math.sin(-w * D2R) * 3.2, 1.5, -.3 + Math.cos(-w * D2R) * 7, -1.8 + Math.sin(-w * D2R) * 7, .15, t); }
  if (s === 'afro') { E(P.BACK, m, -1.2, -2.4, 6.6, 6.2, 0, { tex: (u, v_, x, y) => (Math.sin(x * 4) * Math.cos(y * 4)) * .5, clip: (X, Y) => !(X > 2.2 * h && Y > .8 * h) && !(X / h > 1.6 && Y / h > -.2) }); }
  g.late = () => nearTail(g, c, B, J, q, at, h);
  if (s === 'dutt') E(P.HAT, m, -4, -4.2, 2.1, 2, 0, t); if (s === 'knoten') { C(P.HAT, M.ACCENT, -1.4, -5.6, .8, -1.6, -6.2, .8); E(P.HAT, m, -1.8, -7.4, 1.5, 1.7, 0, t); } if (s === 'turm') { E(P.HAT, m, -.8, -6.4, 3.6, 4.2, -8, t); C(P.HAT, M.ACCENT, -4, -4, .5, 2.6, -4.8, .5); }
}
function hats(g, c, B, J, q, rear, at, E, C, h) {
  const T = c.hat, A = M.ACCENT, H = M.HAT, X = P.HAT; if (T === 'keine') return;
  const dome = (y, rx = 4.9, ry = 5, o) => E(X, H, -.35, -1.4, rx, ry, 0, { clip: (x, z) => z / h - 1.4 < y, ...o }), band = (y, m, r = .6, x0 = -4.9, x1 = 4.1) => C(X, m, x0, y + .3, r, x1, y - .1, r), brim = (y, a, b, r = .55, m = H) => C(X, m, a, y + .4, r, b, y, r), crown = (w0, w1, top, y, m = H) => g.poly(X, m, [at(-.3 - w0, y), at(-.3 + w0, y), at(-.3 + w1, top), at(-.3 - w1, top)], {});
  switch (T) {
    case 'helm': dome(-.9, 5.2, 5.4); if (rear) { E(X, H, -.35, -.2, 5.1, 4); break; } E(X, H, -2.4, .6, 2.7, 2.6, 0, { clip: x => x < .9 * h }); band(-1.4, A, .5, 1); break;
    case 'raumhelm': E(X, H, .1, -.4, 6.4, 6.3); if (!rear) { E(X, A, 2, -.6, 4.1, 3.9, 0, { add: .1 }); E(X, M.WHITE, 3.4, -2.6, 1, .7, 30); } C(X, H, -3, 5, 1.2, 3.4, 5, 1.2, { add: -.4 }); break;
    case 'ritter': E(X, H, .1, -.5, 5.2, 5.6); if (!rear) { C(X, M.DARK, .6, -.9, .55, 5, -.9, .55); for (let i = 0; i < 3; i++) C(X, M.DARK, 2 + i, 1.8, .25, 2 + i, 3.2, .25); } C(X, A, -1, -5.6, 1.3, -6, -6, 1.6); C(X, A, -6, -6, 1.6, -8.2, -2.4, .7); break;
    case 'wikinger': dome(-1.3, 5.1, 5.2); band(-1.6, A); for (const [x, z] of [[-2.6, -1], [2.6, 1]]) { C(X, M.WHITE, x, -4, 1.2, x + z * 2.6, -5.4, .9); C(X, M.WHITE, x + z * 2.6, -5.4, .9, x + z * 3, -8.4, .2); } break;
    case 'muetze': dome(-1.3, 5, 5.3); band(-1.7, A, .9); E(X, A, -.8, -7, 1.3, 1.3); break;
    case 'cap': dome(-1.7, 4.95, 5); if (!rear) C(X, H, 2.6, -2.2, .8, 8, -1.7, .45); break;
    case 'hut': crown(3.9, 3, -7.4, -2.8); E(X, H, -.3, -7, 3.1, 1.2); band(-3.2, A, .7, -4.2, 3.6); brim(-2.3, -7, 7); break;
    case 'cowboy': crown(3.9, 3.1, -7.4, -2.8); E(X, H, -1.8, -7.2, 1.7, 1.2); E(X, H, 1.4, -7.2, 1.7, 1.2); band(-3.2, A, .6, -4.2, 3.6); C(X, H, -5, -2.1, .8, 5, -2.4, .8); C(X, H, -5, -2.2, .8, -8, -4, .5); C(X, H, 5, -2.4, .8, 8, -3.8, .5); break;
    case 'zylinder': crown(3.7, 3.9, -10, -2.8); E(X, H, -.3, -10, 3.9, .8, 0, { add: .6 }); band(-3.4, A, .8, -4, 3.4); brim(-2.3, -6.2, 5.8); break;
    case 'zauberhut': g.poly(X, H, [at(-4.6, -2.4), at(4.2, -2.6), at(1, -7.4), at(-3.4, -11.6), at(-2.6, -7.2)]); band(-3, A, .7, -4.4, 3.8); brim(-2.1, -7.4, 7, .6); break;
    case 'krone': crown(4.3, 4.5, -5.2, -2.4); for (const x of [-4.2, -1.4, 1.2, 3.8]) C(X, H, x, -5, .9, x, -7.4, .3); E(X, A, 2, -3.6, .7, .7); break;
    case 'stirnband': band(-2.5, A, .75); C(X, A, -4.8, -1.8, .7, -8.4 + (q.wind ? -1 : 1), 1, .35); C(X, A, -4.8, -1.8, .6, -7 + (q.wind ? -2.4 : .8), 2.8, .3); break;
    case 'kapuze': E(X, H, -.9, -.8, 5.7, 6, 0, { clip: rear ? null : (x, y) => !(x / h > .9 && y / h > -2.7) }); C(X, H, -3.6, 3.6, 2.4, 1.4, 5.4, 1.5); if (!rear) C(X, H, 1.6, -5, .9, 3, -3.6, .7, { add: .4 }); break;
    case 'bauhelm': dome(-1.8, 5.3, 5.5); if (rear) { brim(-2, -5.8, 5.2, .6); break; } C(X, A, -4, -4.6, .45, 3, -6, .45, { over: [X] }); brim(-2, -5.6, 7.4, .6); break;
    case 'koch': crown(3.9, 4.2, -5.2, -2.4); E(X, H, -2.2, -7.4, 2.9, 2.6); E(X, H, 1.7, -7.6, 3, 2.7); E(X, H, -.2, -8.6, 2.8, 2.4); break;
    case 'schirm': dome(-2.6, 4.9, 5); E(X, H, -.2, -6, 5.6, 1.7, -4); band(-2.7, A, .7); if (!rear) { C(X, M.DARK, 2.8, -2.2, .6, 7, -1.4, .4); E(X, A, 3, -4.6, .8, .8); } break;
    case 'barett': E(X, H, -1.2, -4.9, 5.4, 2.3, -14); band(-3, H, .7); E(X, A, 2.8, -4, .8, .8); break;
    case 'bandana': dome(-1.9, 4.9, 4.9, { tex: (u, v_, x, y) => (Math.round(x * 1.2) + Math.round(y * 1.2)) % 3 ? 0 : 1 }); C(X, H, -4.6, -1.4, .9, -7.6, .6, .3); C(X, H, -4.6, -1.4, .8, -6.6, 2.6, .3); break;
    case 'turban': E(X, H, -.4, -4.3, 5.4, 3.1, -6); C(X, H, -4.8, -2.4, 1.2, 3.8, -3.4, 1.3); C(X, H, -4, -4.6, 1, 4, -5.4, 1, { add: .5 }); E(X, A, 3.2, -4.6, .9, 1.1); break;
    case 'fez': crown(3.6, 2.8, -7.6, -2.8); C(X, A, -.3, -7.6, .4, -4.4, -6.2, .3); C(X, A, -4.4, -6.2, .5, -4.6, -3.4, .6); break;
    case 'sombrero': crown(3.4, 2, -8.8, -2.8); band(-3.4, A, .8, -3.8, 3.2); C(X, H, -9, -2.6, .7, 8.8, -2.8, .7); C(X, A, -9, -3.4, .3, 8.8, -3.6, .3); break;
    case 'federhut': crown(3.8, 3.2, -6, -2.8); brim(-2.4, -7.4, 7.4, .7); C(X, A, 0, -5.4, 1.1, -7, -8, 1.3); C(X, A, -7, -8, 1.3, -10, -5, .4); break;
    case 'pharao': dome(-1.9, 5.3, 5.3, { tex: (u, v_, x, y) => Math.round(y * 1.1) % 2 ? -1.2 : .4 }); C(X, H, -3.4, 0, 2.6, -4, 7.4, 2.2, { tex: (t, u, x, y) => Math.round(y * 1.1) % 2 ? -1.2 : .4 }); band(-2.4, A, .6); if (!rear) C(X, M.FX, 4, -3, .7, 5, -5, .5); break;
    case 'kopfhoerer': C(X, H, -1.6, -6.2, .7, -.6, -6.4, .7); C(X, H, -1.4, -6, .6, -1.4, -.6, .6); E(X, A, -1.2, .4, 1.6, 2); break;
    case 'blumen': for (let i = 0; i < 6; i++) { E(X, [M.RED, M.WHITE, M.FX][i % 3], -4.4 + i * 1.65, -2.7 - Math.sin(i / 5 * 3.1) * .8, 1.1, 1.1); } break;
    case 'geweih': for (const [x, d] of [[-1.6, -1], [1.4, 1]]) { C(X, M.WOOD, x, -5, .7, x + d * 2, -9, .5); C(X, M.WOOD, x + d * 1.2, -7, .5, x + d * 3.6, -7.8, .3); C(X, M.WOOD, x + d * 2, -9, .5, x + d * .8, -11, .3); } break;
    case 'stroh': crown(3.7, 3, -6.8, -2.6); band(-3.1, A, .7, -4, 3.4); C(X, H, -8.6, -1.9, .6, 8.6, -2.3, .6, { tex: (t, u, x) => Math.sin(x * 3) * .4 }); break;
    case 'schleife': { const x = rear ? 0 : -2.6, y = B.mg ? -5.4 : -4.8; g.poly(X, A, [at(x, y), at(x - 4.6, y - 2.8), at(x - 4.2, y + 2)]); g.poly(X, A, [at(x, y), at(x + 4.2, y - 3), at(x + 4, y + 1.2)]); E(X, A, x, y, 1.1, 1.1, 0, { add: .7 }); break; }
    case 'santa': dome(-2, 5, 5.2); C(X, H, -1.6, -5.4, 2.8, -6.6, -5.6, 1.3); E(X, M.WHITE, -7.8, -4.4, 1.6, 1.6); C(X, M.WHITE, -4.8, -2, 1.1, 4.2, -2.5, 1.1); break;
    case 'tiara': C(X, M.FX, -1.4, -4.4, .5, 4, -2.9, .5); C(X, M.FX, 1.6, -4, .8, 2.4, -6.6, .2); C(X, M.FX, 3, -3.4, .6, 4.4, -5, .2); E(X, A, 2.2, -4.4, .9, .9, 0, { add: .7 }); break;
    case 'bade': dome(.4, 4.9, 4.9, rear ? {} : { clip: (x, z) => z / h - 1.4 < (x / h > 1 ? -2.4 : .8) }); C(X, A, -4.4, -3.4, .5, 3.2, -4, .5, { over: [X] }); break;
    case 'haube': g.poly(X, M.WHITE, [at(-4.2, -3), at(3, -3.8), at(3.4, -7), at(-3.6, -6.8)]); C(X, A, -2, -5.2, .4, 1.6, -5.4, .4); break;
    case 'pilot': E(X, H, -.6, -.9, 5.2, 5.3, 0, { clip: rear ? null : (x, y) => !(x / h > 1 && y / h > -2) }); C(X, H, -1.4, 1, 1.7, -.8, 4.4, .8); if (!rear) { C(X, M.WEAPON, -4.6, -3, .6, 2, -3.8, .6); E(X, A, 2.6, -3.6, 1.8, 1.3); E(X, M.WHITE, 3, -3.9, .7, .4); } break;
    case 'schein': { const p = at(-.3, -8); g.ell(X, M.FX, p, 4.4 * h, 1.3 * h, 0, { clip: (x, y) => (x / 3.2 / h) ** 2 + (y / .5 / h) ** 2 > 1, add: 1 }); break; }
  }
}

/* ---------- Waffen ---------- */
function weapon(g, c, B, J, q) {
  let kurz = 1 - (MAP && MAP.e || 0) * .3, dick = fett(c) ? 1.6 : 1; const w = c.weapon, p = J.nh, a = q.aim ? q.el || 0 : q.wa, r = q.rot, d = [cos(a + r * 0), -sin(a)], n = [-d[1], d[0]], at = (x, y) => (x *= kurz, [p[0] + d[0] * x + n[0] * y, p[1] + d[1] * x + n[1] * y]), W = M.WEAPON, Q = P.WEAPON, C = (m, x, y, r0, x1, y1, r1, o) => g.cap(Q, m, at(x, y), r0 * dick, at(x1, y1), r1 * dick, o); if (dick > 1 && (w === 'pistole' || w === 'strahler')) { kurz = 2; dick = 2; } let tip = 8;
  switch (w) {
    case 'pistole': C(W, -.5, -1.3, .95, 5, -1.3, .8); C(M.DARK, 0, 0, .8, -.6, 2, .8); tip = 6; break;
    case 'strahler': C(W, -.5, -1.4, 1.3, 3.5, -1.4, 1); C(M.ACCENT, 2, -1.4, 1.5, 2.4, -1.4, 1.5); C(M.ACCENT, 4.6, -1.4, 1.2, 5, -1.4, 1.2); C(W, 0, 0, .8, -.6, 2, .8); tip = 6; break;
    case 'gewehr': C(M.WOOD, -7, .4, 1.4, -1, -1, 1); C(W, -2, -1.4, 1.1, 6, -1.4, 1); C(W, 6, -1.6, .6, 12, -1.6, .55); C(M.DARK, 2, 0, .8, 2.6, 2.6, .8); tip = 13; break;
    case 'blaster': C(W, -5, -.8, 1.8, 6, -.8, 1.9); C(M.ACCENT, 0, -1.4, .7, 5, -1.4, .7, { add: .8 }); C(M.DARK, 6, -.8, 1.2, 9, -.8, 1.2); tip = 10; break;
    case 'werfer': C(W, -10, -2.6, 2, 9, -2.6, 2); C(M.DARK, 9, -2.6, 2.3, 9.6, -2.6, 2.3); C(M.ACCENT, -10, -2.6, 2.3, -9.4, -2.6, 2.3); tip = 11; break;
    case 'armkanone': { const e = J.nE, t = [J.nh[0] - e[0], J.nh[1] - e[1]], l = Math.hypot(...t) || 1; g.cap(P.NARM, W, [e[0] + t[0] * .25, e[1] + t[1] * .25], 2.4 * B.s, J.nh, 3 * B.s); g.ell(P.NARM, M.ACCENT, [J.nh[0] + t[0] / l * 1.6, J.nh[1] + t[1] / l * 1.6], 1.7 * B.s, 1.7 * B.s, 0, { add: .6 }); tip = 4; break; }
    case 'bogen': for (let i = -5; i < 5; i++) { const f = z => at(3 - (z / 5) ** 2 * 4, z * 1.9); g.cap(Q, W, f(i), .6, f(i + 1), .6); } const zg = q.zug != null ? -1 - q.zug * 9 : q.aim ? -5 : -1; g.cap(Q, M.WHITE, at(-1, -9.5), .25, at(zg, 0), .25); g.cap(Q, M.WHITE, at(zg, 0), .25, at(-1, 9.5), .25); if (q.zug != null ? q.pfeil : q.aim && q.fx !== 2) { C(M.WOOD, zg, 0, .35, zg + 13, 0, .35); C(M.WHITE, zg + 13, 0, .8, zg + 15, 0, .1); } tip = 6; break;
    case 'stab': C(W, -9, 0, .7, 12, 0, .7); g.ell(Q, M.ACCENT, at(13.4, 0), 2, 2, 0, { add: .6 }); tip = 15; break;
    case 'speer': C(M.WOOD, -13, 0, .6, 14, 0, .6); C(M.WHITE, 14, 0, 1.4, 18.6, 0, .1); C(M.ACCENT, 12.4, 0, 1, 13.4, 0, 1); tip = 18; break;
    case 'schwert': C(M.WOOD, -2.4, 0, .7, 1.4, 0, .7); C(M.ACCENT, 1.8, -2.2, .6, 1.8, 2.2, .6); C(M.WHITE, 2.4, 0, 1.15, 16, 0, .9); C(M.WHITE, 16, 0, .9, 18, 0, .1); C(W, 3, .5, .45, 15.5, .5, .35); tip = 16; break;
    case 'energie': C(W, -2.4, 0, .9, 2, 0, .9); C(M.ACCENT, 2.4, 0, 1.3, 18, 0, 1.2, { add: .4 }); C(M.WHITE, 2.4, 0, .55, 17.6, 0, .5, { add: 1 }); tip = 18; break;
    case 'katana': C(M.IRON, -4, 0, .7, 1.4, 0, .7); C(M.ACCENT, 1.8, -1.6, .5, 1.8, 1.6, .5); C(M.WHITE, 2.4, 0, .8, 10, -.4, .8); C(M.WHITE, 10, -.4, .8, 19, -1.6, .1); C(W, 3, .5, .35, 14, 0, .3); tip = 17; break;
    case 'dolch': C(M.WOOD, -1.6, 0, .7, 1.2, 0, .7); C(M.ACCENT, 1.6, -1.4, .5, 1.6, 1.4, .5); C(M.WHITE, 2, 0, .95, 8, 0, .1); tip = 8; break;
    case 'keule': C(M.WOOD, -3, 0, .8, 7, 0, 1.4); C(M.WOOD, 7, 0, 1.6, 12.4, 0, 2.7); for (const [x, y] of [[8, -2.4], [11, -3], [9.6, 2.6], [12.6, 2.6], [14.6, -.4]]) g.ell(Q, M.WHITE, at(x, y), .7, .7); tip = 14; break;
    case 'sense': C(M.WOOD, -11, 0, .65, 14, 0, .65); for (let i = 0; i < 7; i++) C(i ? M.WHITE : W, 14 - i * i * .16, i * 1.9, 1.3 - i * .16, 14 - (i + 1) ** 2 * .16, (i + 1) * 1.9, 1.2 - i * .16); tip = 14; break;
    case 'besen': C(M.WOOD, -13, 0, .65, 8, 0, .65); C(M.RED, 8, 0, 1.1, 9, 0, 1.3); C(M.FX, 9.4, 0, 1.6, 17, 0, 3, { tex: (t, u) => Math.sin(u * 9) * .8 }); tip = 15; break;
    case 'minigun': C(W, -5, -.6, 2.6, 1, -.6, 2.6); C(M.ACCENT, -4, 2, 1.8, -1, 2, 1.8); for (const y of [-2, -.6, .8]) C(y === -.6 ? M.DARK : W, 1, y, .55, 12, y, .5); C(W, 6, -2, .6, 6, .8, .6); C(W, 11.6, -2.2, .6, 11.6, 1, .6); tip = 13; break;
    case 'saege': C(M.ACCENT, -4, -.4, 2.3, 2, -.4, 2.3); C(M.DARK, -3, -3, .6, 1, -3, .6); C(W, 3, -.6, 1.6, 14, -.6, 1.4); for (let x = 3; x < 15; x += 1.8) for (const y of [-2.4, 1.2]) g.ell(Q, M.WHITE, at(x, y), .55, .55); tip = 15; break;
    case 'axt': C(M.WOOD, -3, 0, .7, 13, 0, .7); g.poly(Q, W, [at(9, 0), at(13, 0), at(14.6, 5.4), at(11, 6.4), at(7.4, 5.2)]); C(M.WHITE, 7.8, 5.6, .5, 14.4, 5.6, .5); tip = 13; break;
    case 'stock': { const l = Math.max(5, Math.min(24, V - 1 - p[1])); C(M.WOOD, 0, 0, .75, q.aim || q.swing ? 17 : l, 0, .65); C(M.WOOD, 0, 0, .8, -.6, -2.6, .7); C(M.WOOD, -.6, -2.6, .7, .8, -3.4, .6); tip = 17; break; }
    case 'peitsche': { C(M.WOOD, -2, 0, .9, 4, 0, .7); const o = at(4, 0), l = F.BEW.schnur(q, o, B); for (let i = 0; i < l.length - 1; i++) g.cap(q.wp ? P.FX : Q, W, l[i], .75 - i / l.length * .4, l[i + 1], .7 - i / l.length * .4); tip = 6; break; }
    case 'hammer': C(M.WOOD, -3, 0, .7, 12, 0, .7); g.poly(Q, W, [at(9.4, -4), at(13.6, -4), at(13.6, 4.4), at(9.4, 4.4)]); tip = 13; break;
  }
  if (q.fx && F.hasFlash(c)) burst(g, at(tip + (q.fx === 2 ? 3 : 1.6), w === 'gewehr' || w === 'werfer' ? -1.6 : -1), q.fx === 2 ? 4.6 : 2.4);
  if (q.slash) for (let i = 0; i < 16; i++) { const b = (q.slash === 1 ? 118 : 60) - i * 6, rr = 20 * B.s + 7, m = [J.nS[0] + cos(b) * rr, J.nS[1] - sin(b) * rr]; g.ell(P.FX, i > 9 ? M.WHITE : M.FX, m, .5 + i * .08, .5 + i * .08, 0, { add: .6 }); }
}
function burst(g, c, r) { c = [Math.min(c[0], V - r - .5), c[1]]; for (let i = 0; i < 8; i++) { const a = i * 45, l = r * (i % 2 ? .75 : 1.15); g.cap(P.FX, M.FX, c, r * .42, [c[0] + cos(a) * l, c[1] + sin(a) * l], .15, { add: .5 }); } g.ell(P.FX, M.WHITE, c, r * .5, r * .5, 0, { add: 1 }); }

/* ---------- Kleidung und Gliedmassen ---------- */
function look(c) {
  const t = c.top, b = c.bottom, S = M.SKIN, T = M.TOP, rob = c.kind === 'roboter', Q = TOPS[t] || {}, long = ['lang', 'anzug', 'raumanzug', 'ruestung', 'mantel', 'streifen', 'warn', 'gi', 'tarn'].includes(t) || Q.s === 1, bare = ['frei', 'muskelshirt', 'weste', 'fell'].includes(t) || Q.s === 0, pants = PANTS.includes(b);
  return { long, bare, rob, sleeve: bare ? 0 : long ? 1 : Q.s || .62, fore: rob ? M.WEAPON : long ? T : S, upSkin: S, hand: { keine: rob || t === 'raumanzug' ? M.WEAPON : S, handschuh: M.ACCENT, lang: M.ACCENT, krallen: S, box: M.RED, bandage: M.WHITE }[c.hand || 'keine'] || S,
    leg: rob ? M.BOTTOM : t === 'raumanzug' ? T : pants ? M.BOTTOM : S, thigh: t === 'raumanzug' ? T : pants || ['kurzhose', 'hotpants', 'badehose'].includes(b) ? M.BOTTOM : S, short: { kurzhose: .78, hotpants: .26, badehose: .6 }[b] || 0, loose: t === 'raumanzug' ? .55 : t === 'gi' ? .75 : t === 'mantel' || t === 'anzug' ? .35 : Q.weit || (Q.s === 1 ? .3 : .12), wide: t === 'gi' && b === 'hose' ? .9 : { hose: .18, cargo: .6, sport: .5, schlag: .15 }[b] || 0, flare: b === 'schlag' ? 1.5 : 0 };
}
const camo = (x, y) => Math.sin(x * .9 + y * .5) + Math.sin(y * 1.1 - x * .6) + Math.sin(x * .37 + 2);
function item(g, c, C) { const Z = P.WEAPON, i = c.wurf; if (i === 'messer') { g.cap(Z, M.WOOD, C, .7, [C[0] + 2, C[1]], .7); g.cap(Z, M.WHITE, [C[0] + 2, C[1]], .9, [C[0] + 6, C[1]], .1); } else if (i === 'knochen') { g.cap(Z, M.WHITE, C, .8, [C[0] + 4, C[1]], .8); for (const x of [0, 4]) for (const y of [-.9, .9]) g.ell(Z, M.WHITE, [C[0] + x, C[1] + y], 1.1, 1.1); } else if (i === 'granate') { g.ell(Z, M.IRON, C, 1.8, 2.3); g.dot(Z, M.FX, [C[0], C[1] - 2.4], 1.4, .8); } else if (i === 'bombe') { g.ell(Z, M.IRON, C, 2.7, 2.7); g.cap(Z, M.WOOD, [C[0], C[1] - 2.6], .4, [C[0] + 1.6, C[1] - 4.4], .3); g.ell(Z, M.FX, [C[0] + 1.8, C[1] - 4.8], .9, .9); } else if (i === 'ball') g.ell(Z, M.RED, C, 2.7, 2.7); else g.ell(Z, M.GREY, C, 2.3, 1.9, 20); }
function arm(g, c, B, J, q, n) {
  const k = n ? 'n' : 'f', far = !n, p = n ? P.NARM : P.FARM, L = look(c), S = J[k + 'S'], E = J[k + 'E'], W = J[k + 'W'], h = J[k + 'h'], z = B.thin, th = c.kind === 'skelett', bl = B.b > 1.05 && !L.long ? .5 * B.b * B.s : .15, o = { far };
  const netz = c.top === 'netz' ? (t, s, x, y) => (Math.round(x * 1.1) + Math.round(y * 1.1)) % 2 ? M.TOP : M.SKIN : null, tarn = c.top === 'tarn', T = netz ? netz : tarn ? (t, s, x, y) => camo(x, y) > .7 ? M.BOTTOM : M.TOP : M.TOP, lo = L.loose * B.s, folds = (t, s) => L.long ? Math.sin(t * 9 + s * 2) * .22 : 0;
  g.cap(p, M.SKIN, S, B.rUp[0] * z, E, B.rUp[1] * z, { far, bulge: th ? 0 : bl, at: 1.25 }); g.cap(p, L.rob ? M.WEAPON : M.SKIN, E, B.rFo[0] * z, W, B.rFo[1] * z, { far, bulge: th ? 0 : bl * .7, at: 1.6 });
  if (L.sleeve && !(th && c.top === 'frei')) { const e = [mix(S[0], E[0], L.sleeve), mix(S[1], E[1], L.sleeve)]; g.cap(p, T, S, B.rUp[0] + .25 + lo * .6, e, B.rUp[1] + .4 + lo, { far, tex: folds }); if (L.long) g.cap(p, c.top === 'warn' ? (t => t > .55 && t < .75 ? M.WHITE : M.TOP) : T, E, B.rFo[0] + .3 + lo, [mix(E[0], W[0], .94), mix(E[1], W[1], .94)], B.rFo[1] + .35 + lo * 1.25, { far, tex: folds }); }
  if (c.top === 'streifen') for (const t of [.25, .6]) g.cap(p, M.ACCENT, [mix(S[0], E[0], t), mix(S[1], E[1], t)], B.rUp[1] + .5, [mix(S[0], E[0], t + .12), mix(S[1], E[1], t + .12)], B.rUp[1] + .5, o);
  if (c.top === 'ruestung' || c.top === 'raumanzug') { g.ell(p, c.top === 'ruestung' ? M.TOP : M.ACCENT, S, 3.5 * B.sh, 3.1 * B.sh, 0, { far, add: .2 }); } if (L.rob) g.ell(p, M.ACCENT, E, 2 * B.s, 2 * B.s, 0, o);
  if (c.top === 'kimono') g.cap(p, M.TOP, [mix(E[0], W[0], .35), mix(E[1], W[1], .35)], 2.2 * B.s, [mix(E[0], W[0], .85), mix(E[1], W[1], .85) + 1.2 * B.s], 3 * B.s, { far }); if (c.top === 'jacke' || c.top === 'leder' || c.top === 'hoodie' || c.top === 'pulli') g.cap(p, c.top === 'leder' ? M.WEAPON : c.top === 'jacke' ? M.WHITE : M.TOP, [mix(E[0], W[0], .84), mix(E[1], W[1], .84)], B.rFo[1] + 1 * B.s, [mix(E[0], W[0], .93), mix(E[1], W[1], .93)], B.rFo[1] + .9 * B.s, { far, add: -.4 });
  if (c.hand === 'lang') g.cap(p, M.ACCENT, [mix(S[0], E[0], .72), mix(S[1], E[1], .72)], B.rUp[1] + .35, E, B.rFo[0] + .3, o), g.cap(p, M.ACCENT, E, B.rFo[0] + .3, W, B.rFo[1] + .35, o);
  if (c.hand === 'bandage') g.cap(p, M.WHITE, [mix(E[0], W[0], .55), mix(E[1], W[1], .55)], B.rFo[1] + .35, W, B.rFo[1] + .3, { far, tex: t => Math.round(t * 5) % 2 ? -.5 : .2 }); if (c.hand === 'handschuh') g.cap(p, M.ACCENT, [mix(E[0], W[0], .6), mix(E[1], W[1], .6)], B.rFo[1] + .7, W, B.rFo[1] + .4, o);
  const hr = B.rHa * (c.hand === 'box' ? 1.75 : 1) * (c.kind === 'monster' || c.kind === 'affe' ? 1.25 : 1) * (th ? .8 : 1); J.palm && J.palm[k] ? g.cap(p, L.hand, [W[0] - .3 * B.s, W[1] + .2 * B.s], hr * .8, [h[0] + 1.3 * B.s, h[1] + (h[1] < W[1] ? -.8 : .25) * B.s], hr * .52, o) : g.ell(p, L.hand, h, hr * 1.1, hr, 0, o); if ((c.kind === 'monster' || c.hand === 'krallen') && n) for (const y of [-1, 0, 1]) g.cap(p, M.WHITE, [h[0] + 1, h[1] + y], .4, [h[0] + 3.2, h[1] + y * 1.4], .1);
  if (n && q.item) item(g, c, [Math.min(V - 3, h[0] + (q.item === 2 ? 5 : 1.4)), h[1] - 1.2]);
}
function leg(g, c, B, J, q, n) {
  if (F.REITER.includes(c.unten)) { if (n) F.REITE.tier(g, c, B, J, q); if (J.innen) return; } else if (c.unten && c.unten !== 'normal') { if (F.MISCH.bein(c.unten)) F.MISCH.tierbein(g, c, B, J, n); else if (n) F.MISCH.unten(g, c, B, J, q, q.base, q.ph || 0); return; }
  const k = n ? 'n' : 'f', far = !n, p = n ? P.NLEG : P.FLEG, L = look(c), H = J[k + 'H'], K = J[k + 'K'], A = J[k + 'A'], z = B.thin, th = c.kind === 'skelett', o = { far }, d = J[k + 'd'];
  const fly = ['flip', 'ballerina'].includes(c.schuh), tarn = c.top === 'tarn' && c.bottom === 'hose', Bm = tarn ? (t, s, x, y) => camo(x, y) > .7 ? M.TOP : M.BOTTOM : null, folds = (t, s) => Math.sin(t * 10 + s * 2) * .2, w = L.wide * B.s, bf = c.schuh, sm = bf === 'barfuss' || bf === 'flip' || th && !PANTS.includes(c.bottom) ? M.SKIN : M.SHOES;
  g.cap(p, M.SKIN, H, B.rTh[0] * z, K, B.rTh[1] * z, { far, bulge: th ? 0 : .3 * B.b }); const cov = L.leg !== M.SKIN && !L.rob; if (!cov) g.cap(p, L.rob ? M.WEAPON : M.SKIN, K, B.rSh[0] * z, A, B.rSh[1] * z, { far, bulge: th ? 0 : .75 * B.b * B.s, at: 1.9 });
  if (!L.rob && c.bein && c.bein !== 'keine') { // Struempfe liegen auf der Haut, Hosen kommen danach darueber
    const bb = c.bein, u = (a, t) => [mix(a[0], t, 0), 0], tm = bb === 'ringel' ? (t => Math.floor(t * 5) % 2 ? M.ACCENT : M.WHITE) : bb === 'netz' ? ((t, s_, x, y) => (Math.round(x * 1.2) + Math.round(y * 1.2)) % 3 ? M.SKIN : M.IRON) : bb === 'knie' ? M.WHITE : bb === 'strumpf' ? M.IRON : M.ACCENT, up = { over: .42, strumpf: 1, netz: 1, ringel: .3 }[bb] || 0;
    if (up) g.cap(p, tm, [mix(K[0], H[0], up), mix(K[1], H[1], up)], mix(B.rTh[1], B.rTh[0], up) + .2, K, B.rTh[1] + .2, { far, bulge: .2 * B.b }); if (bb !== 'schoner') { const f = bb === 'stulpen' ? .45 : bb === 'knie' ? .12 : 0; g.cap(p, tm, [mix(K[0], A[0], f), mix(K[1], A[1], f)], mix(B.rSh[0], B.rSh[1], f) + (bb === 'stulpen' ? 1 : .3), A, B.rSh[1] + (bb === 'stulpen' ? 1.3 : .25), { far, bulge: .7 * B.b * B.s, at: 1.9, tex: bb === 'stulpen' ? t => Math.sin(t * 22) * .4 : null }); } else g.ell(p, M.WEAPON, [K[0] + .5 * B.s, K[1]], B.rTh[1] + .9, B.rTh[1] + 1.1, 0, o);
  }
  if (L.thigh !== M.SKIN) { const e = L.short || 1; g.cap(p, Bm || L.thigh, H, B.rTh[0] + .25 + w * .5, [mix(H[0], K[0], e), mix(H[1], K[1], e)], B.rTh[1] + .3 + w + (L.short ? .5 : 0), { far, bulge: .3 * B.b, tex: folds }); if (!L.short) g.cap(p, Bm || L.leg, K, B.rSh[0] + .35 + w, [mix(K[0], A[0], .97), mix(K[1], A[1], .97)], B.rSh[1] + .4 + w * 1.2 + L.flare * B.s, { far, bulge: .75 * B.b * B.s + .1, at: 1.9, tex: folds }); }
  if (c.bottom === 'badehose') g.cap(p, M.ACCENT, [mix(H[0], K[0], .1) - 1.4, H[1]], .6, [mix(H[0], K[0], .55) - 1.4, mix(H[1], K[1], .55)], .6, o); if (c.bottom === 'sport') { g.cap(p, M.WHITE, H, .55, K, .55, o); g.cap(p, M.WHITE, K, .55, A, .5, o); } if (c.bottom === 'cargo') g.ell(p, M.BOTTOM, [mix(H[0], K[0], .62), mix(H[1], K[1], .62)], 2.4 * B.s, 2.7 * B.s, 0, { far, add: .45 });
  if (c.top === 'trikot' && L.thigh !== M.SKIN) g.cap(p, M.ACCENT, [H[0] - 1, H[1]], .5, [K[0] - 1, K[1]], .5, o);
  const heel = J[k + 'He'], toe = J[k + 'To'], fr = 1.45 * B.s; g.cap(p, sm, heel, fr * 1.05, toe, fr * .82, o);
  if (bf === 'flip') { g.cap(p, M.SHOES, [heel[0], heel[1] + fr * .9], .45, [toe[0], toe[1] + fr * .8], .45, o); g.dot(p, M.SHOES, [mix(heel[0], toe[0], .6), mix(heel[1], toe[1], .6) - .6], .9, 1.4); } if (bf === 'ballerina') { g.cap(p, M.SKIN, [mix(heel[0], A[0], .6), mix(heel[1], A[1], .6) - .3], fr * .7, [mix(heel[0], toe[0], .4), mix(heel[1], toe[1], .4) - 1], fr * .45, o); }
  if (bf === 'roll') { const pr = [-d[1], d[0]], dn = pr[1] >= 0 ? pr : [-pr[0], -pr[1]]; for (const t of [.05, .9]) g.ell(p, M.RED, [mix(heel[0], toe[0], t) + dn[0] * 1.5 * B.s, mix(heel[1], toe[1], t) + dn[1] * 1.3 * B.s], .95 * B.s, .95 * B.s, 0, o); }
  if (bf === 'plateau') g.cap(p, M.IRON, [heel[0], heel[1] + 1.1 * B.s], .9 * B.s, [toe[0], toe[1] + .8 * B.s], .8 * B.s, o);
  if (bf === 'sandalen') { g.cap(p, M.SKIN, heel, fr, toe, fr * .75, o); g.cap(p, M.SHOES, [heel[0], heel[1] + fr * .8], .4, [toe[0], toe[1] + fr * .7], .4, o); for (const t of [.2, .7]) g.dot(p, M.SHOES, [mix(heel[0], toe[0], t), mix(heel[1], toe[1], t) - .4], .8, 2); g.cap(p, M.SHOES, [mix(K[0], A[0], .7), mix(K[1], A[1], .7)], B.rSh[1] + .3, [mix(K[0], A[0], .76), mix(K[1], A[1], .76)], B.rSh[1] + .3, o); }
  const up = { stiefel: .42, plateau: .8, roll: .35, hoch: .86, raketen: .5, absatz: 0 }[bf] || (['raumanzug', 'ruestung'].includes(c.top) ? .5 : 0); if (up) { const s = [mix(A[0], K[0], up), mix(A[1], K[1], up)]; g.cap(p, M.SHOES, s, mix(B.rSh[1], B.rSh[0], up) + .7 + w * .4, A, B.rSh[1] + .55, { far, bulge: up > .7 ? .5 * B.s : .1 }); }
  if (sm === M.SHOES && bf !== 'sandalen' && g.N > 40) g.cap(p, bf === 'turn' ? M.WHITE : M.SHOES, [heel[0], heel[1] + fr * .85], .35, [toe[0], toe[1] + fr * .7], .35, { far, add: bf === 'turn' ? 0 : -2 }); if (bf === 'absatz') g.cap(p, M.SHOES, [heel[0] - d[0] * .4, heel[1]], .6, [heel[0] - d[0] * .4, heel[1] + 1.4 * B.s], .35, o);
  if (bf === 'raketen' && q.air > 2) g.cap(P.FX, M.FX, [heel[0], heel[1] + 1.4], 1.3, [heel[0] - .5, heel[1] + 5], .2);
}
const SKIRT_LEN = { rock: .55, kleid: .85, robe: 1.86, langrock: 1.8, minirock: .3, falten: .5, tutu: .26 }, skirtMat = c => ['kleid', 'robe'].includes(c.bottom) ? M.TOP : M.BOTTOM;
function tutu(g, c, B, J) { if (c.bottom !== 'tutu') return; const a = J.ang1 || 0; for (const [y, r, k] of [[1.6, 9.4, -.3], [.4, 8.2, .2]]) g.ell(P.SKIRT, M.BOTTOM, [J.P[0] - J.u1[0] * y * B.s, J.P[1] - J.u1[1] * y * B.s], r * B.s, 2.1 * B.s, a, { add: k, tex: (u, w, x) => Math.sin(x * 1.6) * .35 }); }
function apron(g, c, B, J) { // Latz vorn, Schuerze ueber Rock oder Hose, Schleife am Ruecken
  if (c.top !== 'schuerze') return; const s = B.s, W_ = M.WHITE, T = [P.TORSO, P.SKIRT, P.NLEG], C = J.chest, at = (o, x, y) => [o[0] + J.f2[0] * x + J.u2[0] * y, o[1] + J.f2[1] * x + J.u2[1] * y], pt = (k, t) => [mix(J[k + 'H'][0], J[k + 'K'][0], t), mix(J[k + 'H'][1], J[k + 'K'][1], t)], fr = pt(J.nK[0] > J.fK[0] ? 'n' : 'f', .72), ba = pt(J.nK[0] > J.fK[0] ? 'f' : 'n', .72), len = ['kleid', 'robe', 'langrock', 'rock', 'falten'].includes(c.bottom) ? 1 : .8, tex = (x, y) => Math.sin(x * .8) * .16;
  g.poly(P.SKIRT, W_, [at(C, 1.4 * s, 2 * s), at(C, 8 * s, 2 * s), at(J.P, 8 * s, 2 * s), at(J.P, -.6 * s, 2 * s)], { over: [P.TORSO], tex }); g.poly(P.SKIRT, W_, [at(J.P, -1.6 * s, 2.6 * s), at(J.P, B.hip + 3 * s, 2.6 * s), [mix(J.P[0], fr[0], len) + 6 * s, mix(J.P[1], fr[1], len) + 1.5 * s], [mix(J.P[0], mix(ba[0], fr[0], .45), len), mix(J.P[1], fr[1], len) + 1.5 * s]], { over: T, tex });
  g.cap(P.SKIRT, W_, at(J.P, -B.hip * 1.1, 2.8 * s), .7 * s, at(J.P, B.hip * 1.1, 2.8 * s), .7 * s, { over: T, add: -.3 }); g.ell(P.SKIRT, W_, at(J.P, -B.hip - 1.4 * s, 3.4 * s), 1.9 * s, 1.2 * s, 30); g.ell(P.SKIRT, W_, at(J.P, -B.hip - 1 * s, 1.4 * s), 1.1 * s, 2 * s, 20); g.cap(P.TORSO, W_, at(C, 1.8 * s, 2 * s), .55 * s, at(J.C, -1 * s, -.4 * s), .5 * s, { over: [P.TORSO] });
}
function skirt(g, c, B, J, q, len, m, far) { // zwischen beiden Beinen gespannt, passt sich jeder Pose an
  const pt = (k, t) => { const H = J[k + 'H'], K = J[k + 'K'], A = J[k + 'A']; if (t <= 1) return [mix(H[0], K[0], t), mix(H[1], K[1], t)]; const e = [mix(K[0], A[0], t - 1), mix(K[1], A[1], t - 1)], y = Math.min(V - 2.6, K[1] + B.shin * (t - 1) * .86); if (y <= e[1] || q.rot) return e; const u = clamp((y - e[1]) / (B.shin * (t - 1)), 0, 1); return [mix(e[0], K[0] - 1.5 * B.s, u * .72), mix(e[1], y, .85)]; };
  const pleat = c.bottom === 'falten', E = [], F2 = [], n = 8, hem = (t, a) => (t > .9 ? a : 0);
  for (let i = 0; i <= n; i++) { const u = i / n, a = pt('n', Math.min(1, len)), b = pt('f', Math.min(1, len)); E.push([mix(b[0], a[0], u), mix(b[1], a[1], u)]); if (len > 1) { const a2 = pt('n', len), b2 = pt('f', len); F2.push([mix(b2[0], a2[0], u), mix(b2[1], a2[1], u)]); } }
  // Licht kommt vom ganzen Rock, nicht von jeder Bahn: vorn hell, hinten dunkel, dazu zwei weiche Falten
  const w = B.hip + 3 * B.s, cx = y => { const t = clamp((y - J.P[1]) / Math.max(4, E[0][1] - J.P[1]), 0, 1); return mix(J.P[0], (E[0][0] + E[n][0]) / 2, t); }, half = y => w + Math.abs(E[0][0] - E[n][0]) / 2 * clamp((y - J.P[1]) / Math.max(4, Math.abs(E[0][1] - J.P[1])), 0, 1.3), lit = (x, y) => { const s = clamp((x - cx(y)) / half(y), -1, 1), d = clamp((y - J.P[1]) / 10, 0, 1); return .1 + s * .55 - (s < -.55 ? .3 : 0) + (pleat ? (Math.floor((s + 1) * 4.5) % 2 ? .28 : -.28) * d : (Math.exp(-(((s - .1) / .1) ** 2)) * -.42 + Math.exp(-(((s + .42) / .1) ** 2)) * -.34) * d); };
  if (B.cm && len <= 1 && !q.rot && !q.crawl && Math.max(E[0][1], E[n][1]) - J.P[1] > 3 * B.s) { const l = Math.min(E[0][0], E[n][0], J.P[0] - B.hip * .5), r = Math.max(E[0][0], E[n][0], J.P[0] + B.hip * .5), y = Math.max(E[0][1], E[n][1], J.P[1] + 5.4 * B.s) + 1.6 * B.s, f = (1.4 + len * 2) * B.s, pts = [[J.P[0] - B.hip * .9, J.P[1] - 2 * B.s], [J.P[0] + B.hip * .9, J.P[1] - 2 * B.s], [r + f, y - .8], [r + f * .4, y]]; pts.push([l - f * .4, y], [l - f, y - .8]); g.poly(P.SKIRT, m, pts, { add: -.05, tex: (x, z) => (pleat && Math.floor((x - l + f) / (1.9 * B.s)) % 2 ? -.8 : 0) - (x < J.P[0] - B.hip * .55 ? .5 : 0) }); return; }
  const o = to => ({ flat: 1, tex: (t, s, x, y) => lit(x, y) - hem(t, .3), to });
  for (let i = 0; i <= n; i++) g.cap(P.SKIRT, m, J.P, B.hip * .96, E[i], B.rTh[1] + 1.1 + len * .8, o(.97)); if (len > 1) for (let i = 0; i <= n; i++) g.cap(P.SKIRT, m, E[i], B.rTh[1] + 1.9, F2[i], B.rTh[1] + 2.3, o());
}
function torso(g, c, B, J, q) {
  const T = P.TORSO, t = c.top, L = look(c), S = M.SKIN, { P: p, W, C, chest, f2, u2, f1, ang, ang1 } = J, br = 1 + q.br * .055, at = (o, x, y) => [o[0] + f2[0] * x + u2[0] * y, o[1] + f2[1] * x + u2[1] * y], th = c.kind === 'skelett' && t === 'frei', s = B.s;
  if (th) { g.cap(T, S, p, 1.1, C, 1.1); for (let i = 0; i < 4; i++) g.cap(T, S, at(chest, -4.4 * s, 3.4 * s - i * 2.5 * s), .6, at(chest, 4.4 * s, 2.6 * s - i * 2.5 * s), .6); g.ell(T, S, p, 4 * s, 2.4 * s, ang1); return; }
  const Q = TOPS[t] || {}, base = t === 'frei' ? S : M.TOP, crop = (B.w && t === 'muskelshirt') || t === 'fell' || Q.haut === 1 || Q.haut === 2, tarn = t === 'tarn', cloth = tarn ? (u, w, x, y) => camo(x, y) > .7 ? M.BOTTOM : M.TOP : base, lo = t === 'raumanzug' ? 1 : t === 'gi' || t === 'mantel' || t === 'hoodie' || t === 'kimono' ? .5 : t === 'frei' ? 0 : .2, low = t === 'badeanzug' && !PANTS.includes(c.bottom) ? M.TOP : c.bottom === 'keine' || c.bottom === 'schurz' ? S : ['kleid', 'robe'].includes(c.bottom) || t === 'raumanzug' ? M.TOP : M.BOTTOM, folds = (a, b, x, y) => t === 'frei' ? 0 : Math.sin(x * .7 - y * 1.1) * .16;
  g.ell(T, low, p, B.hip + lo, B.hip * .88 + lo, ang1); g.cap(T, crop ? S : (a, b, x, y) => tarn ? cloth(a, b, x, y) : base, p, B.waist + lo, W, B.waist + lo * .8, { tex: folds, from: .12 });
  g.cap(T, crop ? S : tarn ? cloth : base, W, B.waist + lo, chest, B.chest * .9 + lo, { tex: folds }); g.ell(T, crop ? (a, b) => b < .55 ? M.TOP : S : cloth, chest, (B.chest + lo) * br, B.chest * 1.04 + lo, ang, { tex: folds }); g.cap(T, t === 'fell' || t === 'muskelshirt' ? S : tarn ? cloth : base, J.nS, 2.1 * B.sh, J.fS, 2.1 * B.sh, { add: .1 });
  const skin = t === 'frei' || crop, on = { over: [T] }, open = Q.haut === 3 || t === 'toga'; if (open || t === 'bikini') g.cap(T, S, J.nS, 2.15 * B.sh, J.fS, 2.15 * B.sh, { add: .1 });
  if (B.w) for (const [x, z] of [[1.6, 0], [4.2, 1]]) { const k = B.bust; g.ell(T, t === 'frei' ? M.TOP : tarn ? cloth : M.TOP, at(chest, (x + (k - 1) * 1.5 + (B.cm ? .7 : 0)) * s, (.3 - (k - 1) * .9) * s), 2.7 * s * br * k, 2.75 * s * k, ang, { add: z ? -.15 : 0 }); }
  if (skin && !B.w) for (const x of [.4, 3.8]) g.ell(T, Q.haut === 1 ? M.TOP : S, at(chest, x * s * B.b, 1.4 * s), 2.9 * s * B.b * br, 2.3 * s * B.b, ang, { add: x > 1 ? -.05 : .05 });
  if (skin && (B.b > 1.05 || B.w && B.b > .95) && g.N > 28) { g.cap(T, S, at(W, 2 * s, 3 * s), .3, at(p, 2.4 * s, 4 * s), .3, { add: -.9, over: [T] }); for (let i = 0; i < 2; i++) g.cap(T, S, at(W, .4 * s, 1.6 * s - i * 2.6 * s), .3, at(W, 3.8 * s, 1.6 * s - i * 2.6 * s), .3, { add: -.75, over: [T] }); }
  if (t === 'frei' && B.w) g.cap(T, M.TOP, at(chest, -4 * s, 0), .8, at(chest, 1 * s, 0), .8, { over: [T] });
  if (t === 'bikini') { g.cap(T, M.TOP, at(chest, -5 * s, .2 * s), .5, at(chest, 1.4 * s, -.4 * s), .55, on); g.cap(T, M.TOP, at(chest, 1.4 * s, 2 * s), .4, at(C, -.4 * s, -.4 * s), .35, on); if (!B.w) for (const x of [.6, 4]) g.ell(T, M.TOP, at(chest, x * s, .8 * s), 1.8 * s, 1.6 * s, ang); }
  if (t === 'traeger' || t === 'badeanzug' || t === 'mini') { if (t !== 'mini') for (const x of [-.6, 3.2]) g.cap(T, M.TOP, at(chest, x * s, 1.6 * s), .7, at(C, (x - .8) * s, -.8 * s), .5, on); else g.cap(T, M.TOP, at(chest, -4.6 * s, -2.2 * s), .6, at(chest, 5.4 * s, -2.8 * s), .6, { ...on, add: -.6 }); if (t === 'badeanzug') { g.cap(T, M.ACCENT, at(chest, -3.2 * s, 1 * s), .55, at(p, -2.4 * s, 2 * s), .55, on); g.cap(P.TORSO, S, at(p, -.4 * s, -3.8 * s), 2 * s, at(p, 2.4 * s, -3.9 * s), 1.1 * s, { over: [T] }); } }
  if (c.bottom === 'slip' && t !== 'badeanzug') g.cap(T, S, at(p, -.6 * s, -3.8 * s), 1.9 * s, at(p, 2.4 * s, -3.9 * s), 1.1 * s, on);
  if (t === 'korsett') { for (let i = 0; i < 4; i++) g.cap(T, M.ACCENT, at(chest, 2 * s, (-1.4 - i * 1.9) * s), .35, at(chest, 4.4 * s, (-2.2 - i * 1.9) * s), .35, on); for (const x of [-2.4, .6]) g.cap(T, M.TOP, at(chest, x * s, 0), .3, at(p, x * s, 3 * s), .3, { ...on, add: -1.1 }); }
  if (Q.offen) { g.poly(T, M.WHITE, [at(C, 1 * s, 0), at(C, 5 * s, -.6 * s), at(p, 5.4 * s, 2.6 * s), at(p, 1.6 * s, 2.6 * s)], on); g.cap(T, t === 'leder' ? M.WEAPON : M.TOP, at(C, .6 * s, -.4 * s), .6, at(p, 1.2 * s, 2.8 * s), .45, { ...on, add: .3 }); if (t === 'leder') g.cap(T, M.TOP, at(C, -1.6 * s, .4 * s), 1, at(chest, 2 * s, 1 * s), .8, { ...on, add: .7 }); }
  if (t === 'bluse') { g.poly(T, M.WHITE, [at(C, -.6 * s, .6 * s), at(C, 4.8 * s, 0), at(chest, 4.6 * s, 1.4 * s), at(chest, 1.4 * s, 2.6 * s)], on); for (let i = 0; i < 4; i++) g.dot(T, M.WHITE, at(chest, 4 * s, (.2 - i * 2.7) * s), .8, .8); }
  if (t === 'pulli') { g.cap(T, M.TOP, at(C, -.6 * s, 1.2 * s), 2 * s, at(C, .8 * s, 1.8 * s), 1.9 * s, { add: .3 }); g.cap(T, M.TOP, at(p, -4.6 * s, 3 * s), .9 * s, at(p, 4.6 * s, 3 * s), .9 * s, { ...on, add: -.5, tex: (a, b) => Math.sin(a * 40) * .4 }); }
  if (t === 'hoodie') { g.cap(T, M.TOP, at(C, -3.4 * s, .6 * s), 2.1 * s, at(C, -.4 * s, 1 * s), 1.7 * s, { add: -.1 }); g.ell(T, M.TOP, at(p, 2.6 * s, 5 * s), 2.8 * s, 1.9 * s, ang, { ...on, add: -.7 }); for (const x of [2.2, 3.8]) g.cap(T, M.WHITE, at(C, x * s, -.6 * s), .35, at(chest, x * s, .2 * s), .35, on); }
  if (t === 'matrose') { g.poly(T, M.ACCENT, [at(C, -3.4 * s, .4 * s), at(C, 4.4 * s, 0), at(chest, 3.4 * s, .8 * s), at(chest, -4 * s, 1.4 * s)], on); g.poly(T, S, [at(C, 1 * s, 0), at(C, 4.6 * s, 0), at(chest, 3.6 * s, 2.4 * s)], on); g.ell(T, M.RED, at(chest, 3 * s, 0), 1.9 * s, 1 * s, ang); g.cap(T, M.RED, at(chest, 3 * s, 0), .7 * s, at(chest, 3.4 * s, -2.6 * s), .4 * s); }
  if (t === 'kimono') { g.poly(T, S, [at(C, .8 * s, -.2 * s), at(C, 4.4 * s, -.6 * s), at(chest, 3.6 * s, 0)], on); g.cap(T, M.WHITE, at(C, -.4 * s, 0), .7 * s, at(W, 4 * s, 2 * s), .6 * s, on); g.cap(T, M.ACCENT, at(W, -4 * s, -1.2 * s), 2 * s, at(W, 4 * s, -1.2 * s), 2 * s, { over: [T] }); g.ell(T, M.ACCENT, at(W, -5 * s, -.6 * s), 1.8 * s, 2.4 * s, ang, { add: .3 }); }
  if (t === 'toga') { g.poly(T, M.TOP, [at(C, -4.4 * s, 1.6 * s), at(C, -.4 * s, 2 * s), at(p, 6 * s, 4 * s), at(p, -6 * s, 0)], { tex: (x, y) => Math.sin((x + y) * 1.3) * .7 }); g.poly(T, S, [at(C, .4 * s, 1 * s), at(C, 6 * s, 1 * s), at(chest, 6.4 * s, -3 * s)], on); g.ell(T, M.FX, at(C, -2 * s, -.4 * s), 1 * s, 1 * s); }
  if (t === 'netz') g.cap(T, (a, b, x, y) => (Math.round(x * 1.1) + Math.round(y * 1.1)) % 2 ? M.TOP : S, p, 9 * s, C, 9 * s, { over: [T], from: .16, tex: () => 0 });
  if (t === 'fell') { g.cap(T, M.TOP, at(chest, -1.5 * s, 5 * s), 1.1, at(chest, 2.5 * s, 0), 1.3, { over: [T], tex: (a, b, x, y) => Math.sin(x * 5 + y * 3) * .6 }); }
  if (t === 'weste') { g.poly(T, M.WHITE, [at(chest, 1.4 * s, 5 * s), at(chest, 6 * s, 5 * s), at(p, 5 * s, 1 * s), at(p, 2.6 * s, 1 * s)], { over: [T] }); }
  if (t === 'anzug' || t === 'mantel' || t === 'gi') { g.poly(T, t === 'gi' ? S : M.WHITE, [at(C, .4 * s, -.5 * s), at(C, 4.4 * s, -1 * s), at(chest, 3.6 * s, -3.4 * s)], { over: [T] }); if (t !== 'gi') g.cap(T, M.ACCENT, at(C, 3 * s, -2 * s), .6, at(chest, 3.4 * s, -2.4 * s), .7, { over: [T] }); else { g.cap(T, M.TOP, at(C, -.2 * s, -.6 * s), .5, at(W, 4.4 * s, 0), .5, { over: [T], add: -.8 }); } }
  if (t === 'latz') { g.poly(T, M.BOTTOM, [at(chest, -.4 * s, 1.2 * s), at(chest, 6.4 * s, 1.2 * s), at(p, 5.4 * s, 0), at(p, -3 * s, 0)], { over: [T] }); g.cap(T, M.BOTTOM, at(chest, .6 * s, 1.2 * s), .6, at(C, -1.6 * s, -.6 * s), .6, { over: [T] }); g.dot(T, M.FX, at(chest, .8 * s, 1 * s), 1, 1); }
  if (t === 'streifen') for (let i = 0; i < 5; i++) g.cap(T, M.ACCENT, at(p, -7 * s, (3 + i * 3.1) * s), .75 * s, at(p, 7 * s, (3 + i * 3.1) * s), .75 * s, { over: [T] }); if (t === 'warn') { for (const y of [5, 9]) g.cap(T, M.WHITE, at(p, -7 * s, y * s), .8 * s, at(p, 7 * s, y * s), .8 * s, { over: [T] }); g.cap(T, M.WHITE, at(chest, 0, 1), .8 * s, at(C, -1.6 * s, 0), .8 * s, { over: [T] }); }
  if (t === 'trikot') { g.cap(T, M.WHITE, at(chest, .6 * s, 1.4 * s), .7, at(chest, .6 * s, -3 * s), .7, { over: [T] }); g.cap(T, M.WHITE, at(chest, 3 * s, 1.4 * s), .7, at(chest, 3 * s, -3 * s), .7, { over: [T] }); }
  if (t === 'ruestung') { g.ell(T, M.TOP, at(chest, 1.6 * s, .4 * s), 4.8 * B.sh, 4.8 * B.sh, ang, { add: .5 }); g.cap(T, M.TOP, at(W, -4 * s, 1.6 * s), .4, at(W, 5 * s, 1.6 * s), .4, { add: -1.5, over: [T] }); g.ell(T, M.ACCENT, at(chest, 2.6 * s, .8 * s), 1.3, 1.3); }
  if (t === 'raumanzug' || c.kind === 'roboter') { g.poly(T, M.WEAPON, [at(chest, .2 * s, 1.6 * s), at(chest, 5 * s, 1.6 * s), at(chest, 5 * s, -2.4 * s), at(chest, .2 * s, -2.4 * s)], { over: [T] }); g.dot(T, M.ACCENT, at(chest, 1.6 * s, .3 * s), 1.3, 1.3, .8); g.dot(T, M.RED, at(chest, 3.6 * s, .3 * s), 1.3, 1.3, .8); }
  if (['lang', 'kurz'].includes(t) && g.N > 40) for (let i = 0; i < 3; i++) g.dot(T, 0, at(chest, 3.6 * s, (2 - i * 3) * s), .8, .8, -1.6, [M.TOP]);
  if (!['raumanzug', 'mantel', 'badeanzug', 'kimono', 'pulli', 'hoodie', 'schuerze'].includes(t) && !['kleid', 'keine', 'slip', 'leggings', 'badehose', 'tutu', 'sport'].includes(c.bottom)) { const y = t === 'gi' ? 3.4 : 2.9; g.cap(T, M.ACCENT, at(p, -B.hip * 1.1, y * s), .85 * s, at(p, B.hip * 1.12, y * s), .85 * s, { over: [T, P.NLEG, P.SKIRT] }); if (t === 'gi') { g.cap(P.SKIRT, M.ACCENT, at(p, 3.4 * s, 3.2 * s), .8, [p[0] + 4 * s - q.wind * 2, p[1] + 5 * s], .6); g.cap(P.SKIRT, M.ACCENT, at(p, 3 * s, 3.2 * s), .7, [p[0] + 1.6 * s - q.wind * 2, p[1] + 4.4 * s], .5); } else g.dot(T, M.FX, at(p, 3.4 * s, y * s), 1.5, 1.4, .6, [M.ACCENT]); }
}
function neck(g, c, B, J, q, rear) {
  const s = B.s, T = P.TORSO, A = M.ACCENT, at = (x, y) => [J.C[0] + J.f2[0] * x + J.u2[0] * y, J.C[1] + J.f2[1] * x + J.u2[1] * y], C = (m, x, y, r, X, Y, R, o) => g.cap(T, m, at(x * s, y * s), r * s, at(X * s, Y * s), R * s, o);
  switch (c.schmuck) {
    case 'schal': chain(g, P.BACK, A, at(-2.4 * s, 1 * s), 15 * s, 1.5 * s, 1.7 * s, q, { lean: 55, tex: (t, u) => t > .8 ? .8 : Math.sin(u * 5) * .4 }); C(A, -2.4, .9, 1.7, 2.6, .5, 1.6, { tex: (t, u) => Math.sin(u * 5) * .5 }); if (!rear) C(A, 1.6, 0, 1.3, 2.4, -5.4, 1.2, { add: .15 }); break;
    case 'halstuch': C(A, -2, .4, 1.1, 2.6, 0, 1.1); if (!rear) g.poly(T, A, [at(-.4 * s, 0), at(3.8 * s, -.2 * s), at(2.6 * s, -3.8 * s)]); break;
    case 'krawatte': if (!rear) { C(A, 2.6, -.6, .9, 2.8, -1.2, .7); C(A, 2.8, -1.4, .6, 4, -7.6, 1.2, { over: [T] }); } break; case 'fliege': if (!rear) { C(M.RED, 1, -.6, 1.1, 2.6, -.8, .4); C(M.RED, 2.6, -.8, .4, 4.2, -.9, 1.1); } break;
    case 'kette': C(M.FX, -1.8, -.2, .5, 1.4, -2.6, .5, { over: [T] }); if (!rear) C(M.FX, 1.4, -2.6, .5, 4.2, -.8, .5, { over: [T] }); break; case 'perlen': for (let i = 0; i < 6; i++) { const u = i / 5; if (!rear || i % 2) g.ell(T, M.WHITE, at(mix(-1.8, 4, u) * s, (-.2 - Math.sin(u * 3.1) * 1.7) * s), .75 * s, .75 * s); } break;
    case 'medaille': C(M.RED, -.6, 0, .5, 2.8, -4, .5, { over: [T] }); if (!rear) { C(M.RED, 3.8, -.6, .5, 2.8, -4, .5, { over: [T] }); g.ell(T, M.FX, at(2.8 * s, -5 * s), 1.6 * s, 1.6 * s); } break;
    case 'amulett': C(M.WEAPON, -.4, 0, .35, 2.8, -3, .35, { over: [T] }); if (!rear) { g.ell(T, M.FX, at(2.9 * s, -3.8 * s), 1.4 * s, 1.5 * s); g.ell(T, M.BLUE, at(2.9 * s, -3.8 * s), .8 * s, .9 * s, 0, { add: .7 }); } break;
    case 'choker': g.cap(P.HEAD, A, at(-1.6 * s, 1.5 * s), .6 * s, at(2 * s, 1.5 * s), .6 * s); if (!rear) g.dot(P.HEAD, M.FX, at(1.9 * s, 1.1 * s), 1, 1); break;
  }
}
function tail(g, c, B, J, q) {
  const s = B.s, a = [J.P[0] - J.f1[0] * 3.4 * s, J.P[1] - J.f1[1] * 3.4 * s], w = { ...q, wind: q.wind || .6 }, fur = c.kind === 'mensch' ? M.HAIR : M.SKIN; switch (c.schweif) {
    case 'katze': chain(g, P.BACK, fur, a, 19 * s, 1.2 * s, .9 * s, w, { lean: 76, wave: 26 }); break; case 'fuchs': chain(g, P.BACK, n => n > 4 ? M.WHITE : fur, a, 19 * s, 1.6 * s, 3 * s, w, { lean: 80, wave: 14 }); break; case 'hase': g.ell(P.BACK, M.WHITE, [a[0] - 1.4 * s, a[1]], 2.7 * s, 2.6 * s); break;
    case 'teufel': { const e = chain(g, P.BACK, M.RED, a, 20 * s, .9 * s, .6 * s, w, { lean: 72, wave: 30 }), z = e[e.length - 1]; g.poly(P.BACK, M.RED, [[z[0], z[1] - 2.4 * s], [z[0] + 2.2 * s, z[1]], [z[0], z[1] + 1.4 * s], [z[0] - 3.4 * s, z[1] + .4 * s]]); break; }
    case 'echse': { const e = chain(g, P.BACK, M.SKIN, a, 24 * s, 2.9 * s, .4 * s, w, { lean: 52, tex: (t, u) => Math.sin(t * 9) * .3 }); for (let i = 1; i < e.length - 1; i++) g.cap(P.BACK, M.ACCENT, e[i], 1 * s, [e[i][0] - 1.4 * s, e[i][1] - (3.6 - i * .3) * s], .1); break; } }
}
function ears(g, c, B, J, rear, at, E, C, h) {
  const e = c.ohr, X = P.HAT, S = M.SKIN; if (!e || e === 'normal' || COVER.includes(c.hat) || c.kind === 'roboter') return; const open = F.HAIR_HATS.includes(c.hat), fur = c.kind === 'mensch' ? M.HAIR : S, up = B.mg ? 1 : 0;
  if (e === 'elf') { C(X, S, -1.2, .6, 1.2, -6.6, -2.6, .15); if (rear) C(X, S, 1.2, .6, 1.2, 6.6, -2.6, .15); return; } if (e === 'widder') { for (const d of rear ? [-1, 1] : [1]) for (let i = 0; i < 9; i++) { const a = -60 - i * 38, r = 3.4 - i * .3, u = a - 38, R = r - .3, x = rear ? d * 5 : -2.2; C(X, M.WHITE, x + Math.cos(a * D2R) * r, -.8 + Math.sin(a * D2R) * r, 1.3 - i * .1, x + Math.cos(u * D2R) * R, -.8 + Math.sin(u * D2R) * R, 1.2 - i * .1, { add: i % 2 ? -.4 : .2 }); } return; } if (!open) return;
  const pair = rear ? [-3, 3] : [-2.6, 1.8];
  for (const x of pair) { const d = x < 0 ? -1 : 1, y = -4 - up * .7, l_ = up ? .6 : .85; if (e === 'katze' || e === 'fuchs') { const l = e === 'fuchs' ? 5.6 : 4.4; g.poly(X, fur, [at(x - 2, y + 1.2), at(x + 2, y + .8), at(x + d * .9, y - l)]); if (!rear) g.poly(X, M.ACCENT, [at(x - .7, y + .5), at(x + 1.2, y + .4), at(x + d * .7, y - l * .6)]); } if (e === 'hase') { C(X, M.WHITE, x * .6, y, 1.3, x * .8 - .8, y - 6 * l_, 1.4); C(X, M.WHITE, x * .8 - .8, y - 6 * l_, 1.4, x - 2, y - 9.4 * l_, .6); if (!rear) C(X, M.ACCENT, x * .6 + .2, y - 1, .5, x * .8 - .4, y - 6.4 * l_, .5); } if (e === 'hoerner') { C(X, M.RED, x, y + .4, 1.3, x + d * 1.8, y - 2.4, .9); C(X, M.RED, x + d * 1.8, y - 2.4, .9, x + d * 1.4, y - 5.4, .1); } if (e === 'antennen') { C(X, M.WEAPON, x * .6, y, .4, x * 1.1, y - 5.4 * l_, .35); E(X, M.ACCENT, x * 1.1, y - 6 * l_, 1.2, 1.2, 0, { add: .6 }); } }
}
// Umhang beim Krabbeln: liegt auf dem Ruecken oder haengt seitlich bis fast zum Boden
function crawlCape(g, c, B, J, q) {
  if (c.back !== 'umhang' || !q.crawl) return; const s = B.s, w = overBack(J, B, .8), top = [[J.C[0] + 1.6 * s, J.C[1] - B.chest * .5], ...w.slice(0, 4)], sway = Math.sin((q.ph || 0) * .785) * .8, fold = (x, y) => { const u = (x - J.P[0]) / Math.max(6, J.C[0] - J.P[0]); return -.05 + Math.exp(-(((u - .28) / .07) ** 2)) * -.45 + Math.exp(-(((u - .72) / .07) ** 2)) * -.4 + Math.exp(-(((u - .5) / .1) ** 2)) * .3; };
  if (c.fall === 'boden') { const lo = [], y = Math.min(V - 3.4, J.P[1] + 11 * s); for (let i = 0; i <= 8; i++) { const t = i / 8; lo.push([mix(w[4][0] - .6 * s, top[0][0] + .6 * s, t) + sway, y - Math.sin(t * Math.PI * 4) * .7 - (t > .85 ? 3 * s : 0)]); } g.poly(P.BACK, M.ACCENT, [...top, w[4], ...lo], { tex: fold }); for (let i = 0; i < top.length - 1; i++) g.cap(P.BACK, M.ACCENT, top[i], 1.5 * s, top[i + 1], 1.5 * s, { add: .35 }); return; }
  const e = w[4], end = [e[0] - 3.4 * s + sway, Math.min(V - 3, e[1] + 9 * s)], ln = [...top, e, end]; strand2(g, P.BACK, M.ACCENT, ln, t => (1.7 + t * 1.5) * s, { tex: (t, u) => (u > .3 ? -.3 : .1) }); g.poly(P.BACK, M.ACCENT, [w[2], w[3], e, end, [end[0] + 4 * s, end[1] + .6], [J.P[0] + 1.6 * s, J.P[1] + 3 * s]], { tex: () => -.12 });
}
function backGear(g, c, B, J, q, rear) {
  const s = B.s, at = (x, y) => [J.chest[0] + J.f2[0] * x + J.u2[0] * y, J.chest[1] + J.f2[1] * x + J.u2[1] * y], K = P.BACK;
  const pts = l => l.map(([x, y]) => at(x * s, y * s)), fl = q.wind ? 2.5 : Math.sin((q.ph || 0) * .785) * .9;
  if (c.back === 'fluegel') for (const d of [1, 0]) for (let i = 0; i < 6; i++) g.cap(K, d ? M.GREY : M.WHITE, at((-3 - i * .6 + d * 1.5) * s, (3 + i * .2) * s), 1.7 * s, at((-9 - i * 1.3 + d * 2.4) * s, (11 + fl - i * 3.8 - d) * s), .5 * s, { add: i % 2 ? -.35 : .25 });
  if (c.back === 'schwingen') { const w = pts([[-3, 3], [-10, 12 + fl], [-17, 7 + fl], [-14.5, 2], [-13.6, -3], [-10.4, 0], [-8, -4], [-6, 0]]); g.poly(K, M.ACCENT, w, { add: -.5 }); for (const i of [2, 4, 6]) g.cap(K, M.IRON, w[1], .55 * s, w[i], .35 * s); g.cap(K, M.IRON, w[0], .9 * s, w[1], .6 * s); }
  if (c.back === 'koecher') { g.cap(K, M.WOOD, at(-5 * s, -6 * s), 1.8 * s, at(-6.8 * s, 4 * s), 2 * s); for (const [x, m] of [[-8.4, M.WHITE], [-7.2, M.RED], [-6, M.WHITE]]) g.cap(K, m, at(x * s, 5 * s), .6 * s, at((x - .5) * s, 8.4 * s), .6 * s); }
  if (c.back === 'klinge') { g.cap(K, M.WEAPON, at(1 * s, -13 * s), .8 * s, at(-6.4 * s, 6 * s), 1.3 * s); g.cap(K, M.ACCENT, at(-8.6 * s, 5.6 * s), .6 * s, at(-4.6 * s, 7.4 * s), .6 * s); g.cap(K, M.WOOD, at(-6.8 * s, 7 * s), .7 * s, at(-8.4 * s, 11 * s), .7 * s); }
  if (c.back === 'schild') { g.ell(K, M.ACCENT, at(-5.4 * s, -1 * s), 3.4 * s, 7.4 * s, J.ang); g.ell(K, M.WHITE, at(-6 * s, -1 * s), 1.3 * s, 2.6 * s, J.ang); }
  if (c.back === 'gitarre') { g.cap(K, M.WOOD, at(-4 * s, -2 * s), .8 * s, at(-9 * s, 13 * s), .7 * s); g.ell(K, M.ACCENT, at(-4 * s, -8 * s), 4 * s, 4.4 * s, J.ang); g.ell(K, M.ACCENT, at(-5 * s, -3 * s), 3 * s, 3 * s, J.ang); g.ell(K, M.DARK, at(-4.6 * s, -5.4 * s), 1.2 * s, 1.2 * s); }
  if (c.back === 'rucksack') { g.cap(K, M.ACCENT, at(-6 * s, 3 * s), 3.2 * s, at(-6 * s, -4 * s), 3.6 * s); g.cap(K, M.ACCENT, at(-7 * s, -3 * s), 1.6 * s, at(-6 * s, -4 * s), 1.6 * s, { add: -.6 }); }
  if (c.back === 'jetpack') { for (const x of [-7.4, -5]) { g.cap(K, M.WEAPON, at(x * s, 4 * s), 2 * s, at(x * s, -5 * s), 2 * s); g.cap(K, M.ACCENT, at(x * s, 4.4 * s), 2 * s, at(x * s, 4.8 * s), 1.5 * s); } if (q.wind || q.air) { const a = at(-6.2 * s, -7 * s); g.cap(P.FX, M.FX, a, 1.8, [a[0] - 1.4, a[1] + 7], .2); g.cap(P.FX, M.WHITE, a, .9, [a[0] - .7, a[1] + 3], .2); } }
  if (c.back === 'umhang' && !q.crawl) { const cl_ = B.cm ? .66 : 1, a = [(J.nS[0] + J.C[0]) / 2 - 1.5, J.nS[1] + .4], cl = (t, u) => u * .28 + Math.exp(-(((u - .25) / .16) ** 2)) * -.4 + Math.exp(-(((u + .4) / .16) ** 2)) * -.3 - (t > .92 ? .2 : 0); chain(g, K, M.ACCENT, [a[0] - 2 * s, a[1] + 2], 30 * s * cl_, 2.4 * s, 4.6 * s, q, { lean: 18, tex: cl, add: -.35 }); chain(g, K, M.ACCENT, a, 32 * s * cl_, 3.6 * s, 6.4 * s, q, { lean: 10, tex: cl }); }
}

/* ---------- Leiter: Ansicht von hinten ---------- */
function climb(g, c, B, i) {
  const a = Math.cos(i / 8 * Math.PI * 2), b = Math.sin(i / 8 * Math.PI * 2), s = B.s, X = 32, q = { ...BASE, wind: 0, ph: i, br: 0, base: 'climb' }, py = V - (B.thigh + B.shin) * .93 - 1 + Math.abs(b) * -.6, L = look(c);
  const J = { P: [X + a * .5, py], W: [X, py - B.spine * .42], C: [X, py - B.spine], chest: [X, py - B.spine * .72], u1: [0, -1], u2: [0, -1], f1: [1, 0], f2: [1, 0], ang: 0, ang1: 0, ha: a * 4, head: [X + a * .4, py - B.spine - B.neck - 3.6 * B.head] };
  for (const [k, d, v] of [['n', -1, a], ['f', 1, -a]]) { const S = J[k + 'S'] = [X + d * 5.4 * B.sh, J.C[1] + 2.2 * s]; J[k + 'E'] = [S[0] + d * (4.4 - v) * s, S[1] - (3 + v * 5) * s]; J[k + 'W'] = [S[0] + d * 2.6 * s, J[k + 'E'][1] - B.fo * .92]; J[k + 'h'] = [S[0] + d * 2.2 * s, J[k + 'W'][1] - 1.4 * s]; const H = J[k + 'H'] = [X + d * 2.7 * s, py + .6], lift = Math.max(0, v) * 9 * s; J[k + 'K'] = [H[0] + d * (.8 + Math.max(0, v) * 3.4) * s, H[1] + B.thigh * (.96 - Math.max(0, v) * .34)]; J[k + 'A'] = [H[0] + d * .8 * s, V - 2.6 - lift]; J[k + 'He'] = [J[k + 'A'][0], J[k + 'A'][1] + .9]; J[k + 'To'] = [J[k + 'A'][0] + d * .8, J[k + 'A'][1] + .5]; J[k + 'd'] = [0, 1]; }
  const B2 = { ...B, w: false }, C2 = { ...c, schmuck: 'keiner', top: { jacke: 'lang', leder: 'lang', bluse: 'lang', matrose: 'kurz', kimono: 'lang', korsett: 'traeger', toga: 'traeger', anzug: 'lang', weste: 'kurz', latz: 'kurz', gi: 'lang', trikot: 'kurz' }[c.top] || c.top, hand: c.hand };
  leg(g, c, B, J, q, false); leg(g, c, B, J, q, true); g.f.fill(0); torso(g, C2, { ...B2, chest: B.chest * 1.12 }, J, q); if (c.top === 'frei' && c.kind !== 'skelett') g.cap(P.TORSO, M.SKIN, [X, J.C[1] + 2], .4, [X, py - 3], .4, { add: -1.1, over: [P.TORSO] });
  const sk = c.bottom === 'schurz' ? .5 : SKIRT_LEN[c.bottom]; if (sk) skirt(g, c, B, J, q, sk, skirtMat(c)); tutu(g, c, B, J); if (c.top === 'mantel') skirt(g, c, B, J, q, .95, M.TOP);
  arm(g, c, B, J, q, true); arm(g, c, B, J, q, false); g.f.fill(0); g.cap(P.HEAD, M.SKIN, J.C, B.rNe, J.head, B.rNe); if (c.back === 'umhang') g.poly(P.BACK, M.ACCENT, [[X - 5 * s, J.C[1]], [X + 5 * s, J.C[1]], [X + 9 * s, V - 9], [X - 9 * s, V - 9]], { tex: x => { const u = (x - X) / (8 * s); return Math.exp(-(((u - .35) / .14) ** 2)) * -.4 + Math.exp(-(((u + .35) / .14) ** 2)) * -.4 + .1; } }); if (c.back === 'rucksack') g.cap(P.BACK, M.ACCENT, [X, J.C[1] + 4], 4.4 * s, [X, py - 5], 4.6 * s); if (c.back === 'jetpack') for (const x of [-2.4, 2.4]) g.cap(P.BACK, M.WEAPON, [X + x, J.C[1] + 3], 2.2 * s, [X + x, py - 4], 2.2 * s);
  if (c.back === 'fluegel' || c.back === 'schwingen') { const w = c.back === 'fluegel'; for (const d of [-1, 1]) { const y = J.C[1] + 4 * s; if (w) for (let k = 0; k < 6; k++) g.cap(P.BACK, M.WHITE, [X + d * 2 * s, y], 1.6 * s, [X + d * (8 + k * 1.3) * s, y + (-9 + k * 4) * s], .5 * s, { add: k % 2 ? -.35 : .25 }); else { g.poly(P.BACK, M.ACCENT, [[X + d * 2 * s, y], [X + d * 9 * s, y - 9 * s], [X + d * 17 * s, y - 3 * s], [X + d * 13 * s, y + 6 * s], [X + d * 8 * s, y + 4 * s], [X + d * 5 * s, y + 8 * s]], { add: -.4 }); g.cap(P.BACK, M.IRON, [X + d * 2 * s, y], .9 * s, [X + d * 9 * s, y - 9 * s], .6 * s); g.cap(P.BACK, M.IRON, [X + d * 9 * s, y - 9 * s], .5 * s, [X + d * 13 * s, y + 6 * s], .4 * s); } } }
  if (c.back === 'koecher') { g.cap(P.BACK, M.WOOD, [X + 3, J.C[1] + 3], 2.2 * s, [X - 2, py - 3], 2 * s); g.cap(P.BACK, M.WHITE, [X + 3, J.C[1] + 1], 1 * s, [X + 4, J.C[1] - 2.4], 1 * s); } if (c.back === 'klinge') { g.cap(P.BACK, M.WEAPON, [X + 5, J.C[1]], 1.2 * s, [X - 5, py], .8 * s); g.cap(P.BACK, M.WOOD, [X + 5.6, J.C[1] - 1], .8 * s, [X + 7.4, J.C[1] - 4.4], .8 * s); } if (c.back === 'schild') { g.ell(P.BACK, M.ACCENT, [X, (J.C[1] + py) / 2], 7 * s, 8 * s); g.ell(P.BACK, M.WHITE, [X, (J.C[1] + py) / 2], 2.4 * s, 2.8 * s); } if (c.back === 'gitarre') { g.cap(P.BACK, M.WOOD, [X, py - 4], .9 * s, [X + 7, J.C[1] - 5], .8 * s); g.ell(P.BACK, M.ACCENT, [X - 2, py - 1], 4.6 * s, 4.6 * s); g.ell(P.BACK, M.ACCENT, [X, py - 6], 3.4 * s, 3.4 * s); }
  neck(g, c, B, J, q, true); tail(g, c, B, J, { ...q, wind: 0 }); head(g, c, B, J, q, true); longHair(g, c, B, J, q, true); return g;
}

/* ---------- Ganze Figur ---------- */
function figure(c, base, i, N, amp) {
  const g = new Pic(N), B = body(c, N >= 64 && amp > 1); B.amp = amp; if (base === 'climb') return climb(g, c, B, i);
  const pose = (POSES[base] || POSES.idle)()[i], q = { ...pose, ph: i, base, weapon: c.weapon !== 'keine' && (HOLD.includes(base) || pose.wh) && !pose.item }; if (base === 'melee' && c.weapon === 'keine') q.swing = 0; 
  if (c.plus && !q.rot && (base === 'idle' || F.BASE[base].as === 'shoot' || base === 'shoot')) { q.nH -= 8; q.nK += 3; q.fH += 9; q.fK += 5; } // breiter Stand wie in den alten Spielen
  if (F.REITER.includes(c.unten)) F.REITE.vor(c, q, base, i);
  const J = solve(c, B, q), rob = c.kind === 'roboter', reit = F.REITER.includes(c.unten), sitz = reit && F.REITE.sitz(c, B, J, q, base, i), an = { x: J.nh[0], y: J.nh[1], fx: J.fh[0], fy: J.fh[1], b: J.box, s: B.s, J, B, q }; g.an = an; if (F.BASE[base].neu) F.BEW.kulisse(g, c, base, i, an, false); if (base === 'jetfly') c = { ...c, back: 'jetpack' };
  arm(g, c, B, J, q, false); if (c.back !== 'rucksack' && c.back !== 'jetpack' || true) backGear(g, c, B, J, q); leg(g, c, B, J, q, false); leg(g, c, B, J, q, true);
  if (c.kind === 'affe' || c.kind === 'tier') { const a = [J.P[0] - J.f1[0] * 3, J.P[1] - J.f1[1] * 3]; chain(g, P.BACK, M.SKIN, a, 17 * B.s, 1.5 * B.s, .8 * B.s, { ...q, wind: q.wind || .6 }, { lean: 70, wave: 26 }); }
  tail(g, c, B, J, q);
  g.cap(P.HEAD, rob ? M.WEAPON : M.SKIN, J.C, B.rNe * B.thin * (c.kind === 'skelett' ? 1.2 : 1), J.head, B.rNe * .95 * B.thin, { add: -.35 }); torso(g, c, B, J, q);
  const sk = SKIRT_LEN[c.bottom]; if (c.top === 'mantel') skirt(g, c, B, J, q, 1.05, M.TOP); if (sk) skirt(g, c, B, J, q, sk, skirtMat(c)); tutu(g, c, B, J); apron(g, c, B, J); if (c.bottom === 'schurz') { const m = [(J.nK[0] + J.fK[0]) / 2, (J.nK[1] + J.fK[1]) / 2]; g.cap(P.SKIRT, M.BOTTOM, [J.P[0] - B.hip * .8, J.P[1] - 1.4], 1.4, [J.P[0] + B.hip * .8, J.P[1] - 1.4], 1.4); g.cap(P.SKIRT, M.BOTTOM, J.P, 3 * B.s, [mix(J.P[0], m[0], .72), mix(J.P[1], m[1], .72)], 2.2 * B.s, { tex: (t, s, x, y) => Math.sin(x * 4 + y * 2) * .4 }); }
  crawlCape(g, c, B, J, q);
  if (B.mg) { longHair(g, c, B, J, q); neck(g, c, B, J, q); } else { neck(g, c, B, J, q); longHair(g, c, B, J, q); } const early = B.cm && q.weapon && !q.aim && !q.swing && c.weapon !== 'armkanone'; if (early) weapon(g, c, B, J, q); head(g, c, B, J, q); if (early); else if (q.weapon) weapon(g, c, B, J, q); else if (q.fx && F.hasFlash(c)) burst(g, [J.nh[0] + 4 * cos(q.el || 0), J.nh[1] - 4 * sin(q.el || 0)], q.fx === 2 ? 4.6 : 2.4);
  arm(g, c, B, J, q, true); if (g.late) g.late(); if (J.vorn) J.vorn(); if (q.weapon && c.weapon === 'armkanone') { const f = q.fx; q.fx = 0; weapon(g, c, B, J, q); q.fx = f; }
  if (q.hit) { const kick = ['kick', 'kickhigh', 'kicklow', 'jumpkick'].includes(base), p = kick ? J.nTo : base === 'knee' ? J.nK : J.nh, d = kick ? [J.nA[0] - J.nK[0], J.nA[1] - J.nK[1]] : [1, base === 'upper' ? -1 : 0], l = Math.hypot(...d) || 1; if (base === 'upper' && i === 4) return g; for (const a of [-34, 0, 34]) { const v = [d[0] / l * cos(a) - d[1] / l * sin(a), d[0] / l * sin(a) + d[1] / l * cos(a)], s = [p[0] + v[0] * 3.4, p[1] + v[1] * 3.4]; g.cap(P.FX, a ? M.FX : M.WHITE, s, .5, [s[0] + v[0] * 2.6, s[1] + v[1] * 2.6], .2, { add: 1 }); } }
  if (q.spark) burst(g, [J.nW[0] + 3.4, J.nW[1] - 1], 2.8);
  if (F.BASE[base].neu) F.BEW.kulisse(g, c, base, i, an, true);
  return g;
}
// kleine Groessen: vierfach zeichnen und die haeufigste Farbe nehmen, Auge und Mund zaehlen mehr
function reduce(o, N) {
  const k = o.N / N, r = new Pic(N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const n = {}; let on = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const i = (y * k + a) * o.N + x * k + b, m = o.m[i]; if (!m) continue; on++; const q = m * 16 + o.p[i], z = n[q] || (n[q] = { w: 0, v: 0, c: 0, f: 0 }); z.w += m === M.DARK || m === M.WHITE && o.p[i] === P.HEAD ? 1.7 : 1; z.v += o.v[i]; z.c++; z.f += o.f[i]; } if (on < k * k * .44) continue; let best = null, w = 0; for (const q in n) if (n[q].w > w) { w = n[q].w; best = q; } const i = y * N + x, z = n[best]; r.m[i] = best >> 4; r.p[i] = best & 15; r.v[i] = z.v / z.c; r.f[i] = z.f * 2 > z.c ? 1 : 0; } r.sc = N / 16; r.eyes = o.eyes; return r;
}
// Waffe fuer kleine Roboter: gleiche Zeichnung, aber ohne Arm dahinter
const gun = (g, c, p, fx) => weapon(g, c, { s: .8 }, { nh: p, nE: [p[0] - 5, p[1]], nS: p }, { aim: fx ? 1 : 0, wa: ['stab', 'speer', 'sense', 'besen'].includes(c.weapon) ? 84 : MELEE.includes(c.weapon) ? 62 : 0, fx, rot: 0 });
F.KIT = { Pic, pace, burst, item, gun, reduce };
// Mischwesen: ohne Beine gibt es weder Rock noch Hose, ohne Menschenkopf weder Haare noch Brille
function mischen(c) {
  const k = c.kopf && c.kopf !== 'normal', u = F.MISCH && F.MISCH.LEER.includes(c.unten); if (!k && !u || F.isCreature(c.kind)) return c; const o = { ...c };
  if (k) { o.hair = 'glatze'; o.brille = 'keine'; o.ohr = 'normal'; if (o.schmuck === 'ohrringe') o.schmuck = 'keiner'; } if (u) { o.bottom = 'hose'; o.schweif = 'keiner'; o.bein = 'keine'; } return o;
}
function draw(c, base, i, N, map) { c = mischen(c);
  MAP = map || null; try { return paint(c, base, i, N); } finally { MAP = null; }
}
function paint(c, base, i, N) {
  const wild = F.isCreature(c.kind), make = F.BASE[base].gs ? F.PORTRAIT : wild ? F.WESEN : figure, small = N < 30, big = make(c, base, i, N === 8 ? 64 : small ? N * 4 : N, small ? 3 : N < 40 ? 1.7 : 1); if (F.BASE[base].neu || c.schaden && !F.BASE[base].gs) F.BEW.nach(big, c, base, i); const o = small ? reduce(big, N) : big; if (small && F.BASE[base].gs) F.WINZIG(o, big, c);
  if (c.look !== 'real' && fett(c)) { cel(o, c); if (!wild) stampFett(o, big.eyes, c); }
  else if (c.look !== 'real') { cel(o, c); if (c.look === 'comic') { if (N > 28) contour(o); else plainTone(o); } if (!wild) stampEyes(o, big.eyes, c, N / V, small); } return o;
}
F.setReal(draw);
// nur die Zeichnung mit Material, Teil und Licht, ohne Stilfilter: Grundlage fuer C64 Multicolor+
F.roh = (c, base, i, N, map) => { c = mischen(c); MAP = map || null; try { const g = (F.BASE[base].gs ? F.PORTRAIT : F.isCreature(c.kind) ? F.WESEN : figure)(c, base, i, N, 1.7); if (F.BASE[base].neu || c.schaden && !F.BASE[base].gs) F.BEW.nach(g, c, base, i); return g; } finally { MAP = null; } }; F.REAL_POSES = POSES;
if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);

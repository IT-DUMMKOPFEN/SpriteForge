/* Sprite Forge - realer Stil
 * Menschenaehnliche Figuren als Skelett mit natuerlichen Proportionen. Gerechnet wird in einem
 * Feld von 64 x 64 Einheiten, gezeichnet direkt in der Zielgroesse. Jeder Koerperteil ist ein
 * runder Koerper mit Oberflaechenrichtung, daraus entsteht das Licht. Blick immer nach rechts. */
(root => {
'use strict';
const F = root.Forge || require('./core.js'), { M, P } = F, V = 64, D2R = Math.PI / 180;
const sin = a => Math.sin(a * D2R), cos = a => Math.cos(a * D2R), mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Leinwand ---------- */
class Pic {
  constructor(N) { this.N = N; this.k = N / V; const n = N * N; this.m = new Uint8Array(n); this.p = new Uint8Array(n); this.f = new Uint8Array(n); this.v = new Float32Array(n); this.sc = N / 16; }
  put(i, m, p, far, nx, ny, nz, add) { this.m[i] = m; this.p[i] = p; this.f[i] = far ? 1 : 0; this.v[i] = (nx * .42 - ny * .62 + nz * .5 - .46) * 2.7 + (add || 0) - (far ? .55 : 0); }
  each(x0, y0, x1, y1, fn) { const { N, k } = this; for (let y = Math.max(0, Math.floor(y0 * k)); y <= Math.min(N - 1, Math.ceil(y1 * k)); y++) for (let x = Math.max(0, Math.floor(x0 * k)); x <= Math.min(N - 1, Math.ceil(x1 * k)); x++) fn((x + .5) / k, (y + .5) / k, y * N + x); }
  // Kegelstumpf mit runden Enden
  cap(p, m, a, r0, b, r1, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1e-6, l = Math.sqrt(L), R = Math.max(r0, r1), min = .52 / this.k;
    this.each(Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R, (x, y, i) => {
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1), r = Math.max(min, mix(r0, r1, t) + (o.bulge ? o.bulge * Math.sin(Math.PI * clamp(t * (o.at || 1), 0, 1)) : 0)), ex = x - a[0] - dx * t, ey = y - a[1] - dy * t, d = Math.hypot(ex, ey);
      if (d > r) return; if (o.from && t < o.from || o.to && t > o.to) return; if (o.over && !o.over.includes(this.p[i])) return;
      const side = (dx * ey - dy * ex) / l / r, ax = (ex * dx + ey * dy) / l / r * (o.ends || .25), nx = -dy / l * side + dx / l * ax, ny = dx / l * side + dy / l * ax; this.put(i, typeof m === 'function' ? m(t, side, x, y) : m, p, o.far, nx, ny, Math.sqrt(Math.max(0, 1 - side * side - ax * ax)), (o.add || 0) + (o.tex ? o.tex(t, side, x, y) : 0));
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
  dot(p, m, c, w, h, add, only) { const { N, k } = this, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), x0 = Math.round(c[0] * k - W / 2), y0 = Math.round(c[1] * k - H / 2); for (let y = y0; y < y0 + H; y++) for (let x = x0; x < x0 + W; x++) { if (x < 0 || y < 0 || x >= N || y >= N) continue; const i = y * N + x; if (!this.m[i] || only && !only.includes(this.m[i])) continue; if (m) { this.m[i] = m; this.p[i] = p; } if (add != null) this.v[i] = add; } }
}

/* ---------- Koerper ---------- */
function body(c) {
  const w = c.sex === 'w', kind = c.kind, b = { schlank: .84, normal: 1, muskel: 1.17, maechtig: 1.38 }[c.build] * (w ? .88 : 1), hatUp = F.headUp(c);
  let s = { gross: 1, mittel: .84, klein: .64 }[c.size], head = { gross: 1, mittel: .95, klein: .86 }[c.size]; if (c.age === 'jung') { s *= .88; }
  if (kind === 'goblin') { head *= 1.14; s *= .95; } if (kind === 'alien') head *= 1.12; if (kind === 'monster') head *= 1.12;
  if (hatUp > 1 && c.size === 'gross') s *= hatUp > 2 ? .9 : .94;
  const thin = kind === 'skelett' ? .5 : 1, bw = b * s;
  return { w, s, b, head, kind, thin, neck: 1.9 * s, spine: 17 * s * (b > 1.3 ? 1.04 : 1), thigh: 14.2 * s, shin: 13.4 * s, up: 10 * s, fo: 8.9 * s, foot: 5.4 * s * (w ? .9 : 1), ank: 1.7 * s,
    rTh: [4.1 * bw * (w ? 1.1 : 1), 2.7 * bw], rSh: [2.5 * bw, 1.55 * bw], rUp: [2.35 * bw, 1.8 * bw], rFo: [1.9 * bw, 1.2 * bw], rHa: 1.75 * s * Math.min(b, 1.2), chest: 5.9 * s * mix(1, b, .85) * (w ? .92 : 1), waist: 4.3 * s * mix(1, b, .6) * (w ? .8 : 1), hip: 4.7 * s * mix(1, b, .5) * (w ? 1.12 : 1), sh: s * mix(1, b, .8) * (w ? .88 : 1), rNe: 1.85 * bw };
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
  shoot: () => [0, 1, 2, 2, 1, .4, 0, 0].map((r, i) => ({ ...BASE, sp: 3 - r * 2.5, nH: -17, nK: 7, fH: 19, fK: 14, aim: 1, nS: 88 + r * 4, nE: 2 + r * 6, fS: 78 + r * 3, fE: 14 + r * 5, tw: .55, fx: [0, 1, 2, 2, 0, 0, 0, 0][i], x: -3 })),
  kneel: () => BR.map(b => ({ ...BASE, sp: 5, br: b, nH: 86, nK: 86, fH: -9, fK: 88, fF: 60, nS: 30, nE: 46, fS: 34, fE: 40 })),
  kneelshoot: () => POSES.shoot().map(p => ({ ...p, nH: 86, nK: 86, fH: -9, fK: 88, fF: 60, nF: 0, x: -4 })),
  crawl: () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const s = sin(i * 45 + 90), t = sin(i * 45); return { ...BASE, sp: 74, ch: 8, nk: -66, nH: 2 + s * 20, nK: 88 + Math.max(0, t) * 10, fH: 2 - s * 20, fK: 88 + Math.max(0, -t) * 10, nF: 62, fF: 62, nS: 4 - s * 22, nE: Math.max(0, -t) * 26, fS: 4 + s * 22, fE: Math.max(0, t) * 26, x: -5, crawl: 1 }; }),
  crawlshoot: () => POSES.crawl().map((p, i) => ({ ...p, nS: 88, nE: 2, aim: 1, fx: [0, 1, 2, 0, 0, 1, 2, 0][i], x: -8 })),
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
const TWO = ['gewehr', 'blaster', 'werfer'], FIGHT = ['stance', 'punch', 'upper', 'punchlow', 'kick', 'kickhigh', 'kicklow', 'knee', 'jumpkick', 'jumppunch', 'block', 'blocklow', 'roll', 'bow', 'win'];
const HOLD = ['idle', 'walk', 'walkshoot', 'shoot', 'kneel', 'kneelshoot', 'crawlshoot', 'jump', 'melee'];

function solve(c, B, q) {
  const armed = q.weapon, J = {};
  if (armed && !q.aim && !q.swing) { if (TWO.includes(c.weapon)) { q.nS = 14; q.nE = 62; q.fS = 34; q.fE = 52; q.wa = 8; } else if (['stab', 'speer', 'schwert', 'energie', 'axt', 'hammer', 'bogen'].includes(c.weapon)) { q.nS = q.nS * .35 + 16; q.nE = 62; q.wa = c.weapon === 'stab' || c.weapon === 'speer' ? 86 : c.weapon === 'bogen' ? 0 : 66; } else { q.nS = 18; q.nE = 58; q.wa = 6; } }
  if (q.aim && !TWO.includes(c.weapon) && c.weapon !== 'keine') { q.fS = q.fS * .2 + 4; q.fE = 40; }
  if (c.age === 'alt') { q.sp += 9; q.ch += 6; q.nk -= 9; } if (c.kind === 'affe' || c.kind === 'monster' || c.build === 'maechtig' && c.kind !== 'mensch') { q.sp += 6; q.ch += 6; q.nk -= 9; }
  const r = q.rot, U = a => [sin(a + r), -cos(a + r)], dir = a => [sin(a - r), cos(a - r)], add = (a, d, l) => [a[0] + d[0] * l, a[1] + d[1] * l], lift = q.br * .9 * B.s * (B.amp || 1);
  const X = 27 + q.x; J.P = [X, 0]; const u1 = U(q.sp), u2 = U(q.sp + q.ch), f1 = [cos(q.sp + r), sin(q.sp + r)], f2 = [cos(q.sp + q.ch + r), sin(q.sp + q.ch + r)]; Object.assign(J, { u1, u2, f1, f2, ang: q.sp + q.ch + r, ang1: q.sp + r });
  J.W = add(J.P, u1, B.spine * .42); J.C = add(J.W, u2, B.spine * .58 + lift * .7); J.chest = add(J.W, u2, B.spine * .3 + lift * .5);
  J.nS = add(add(J.C, u2, -2.2 * B.s + lift * .4), f2, (-3.3 + q.tw * 4.2) * B.sh); J.fS = add(add(J.C, u2, -2 * B.s + lift * .4), f2, (3.6 - q.tw * 4.2) * B.sh);
  J.nE = add(J.nS, dir(q.nS), B.up); J.nW = add(J.nE, dir(q.nS + q.nE), B.fo); J.nh = add(J.nW, dir(q.nS + q.nE), 1.5 * B.s); J.fE = add(J.fS, dir(q.fS), B.up * .97); J.fW = add(J.fE, dir(q.fS + q.fE), B.fo * .97); J.fh = add(J.fW, dir(q.fS + q.fE), 1.5 * B.s);
  J.nH = add(J.P, f1, -1.5 * B.s); J.fH = add(J.P, f1, 1.5 * B.s); J.nK = add(J.nH, dir(q.nH), B.thigh); J.fK = add(J.fH, dir(q.fH), B.thigh); J.nA = add(J.nK, dir(q.nH - q.nK), B.shin); J.fA = add(J.fK, dir(q.fH - q.fK), B.shin);
  for (const k of ['n', 'f']) { const v = q[k + 'F'], a = v === 'k' ? q[k + 'H'] - q[k + 'K'] - r + 90 : 90 - v, d = [sin(a), cos(a)], pr = [-d[1], d[0]]; J[k + 'd'] = d; const A = J[k + 'A'], down = v === 'k' ? pr : [d[1] * -1, d[0]]; J[k + 'He'] = add(add(A, d, -1.2 * B.s), down, B.ank * .55); J[k + 'To'] = add(add(A, d, B.foot * .78), down, B.ank * .75); }
  J.nb = J.C; J.head = add(J.C, U(q.sp + q.ch + q.nk * .4), B.neck + 3.9 * B.head + lift * .3); J.ha = q.sp + q.ch + q.nk + r;
  // Boden: tiefster Punkt steht auf, seitlich ins Feld schieben
  const low = [[J.nHe, 1.5 * B.s], [J.nTo, 1.2 * B.s], [J.fHe, 1.5 * B.s], [J.fTo, 1.2 * B.s], [J.nK, B.rTh[1]], [J.fK, B.rTh[1]], [J.P, B.hip], [J.chest, B.chest * .9], [J.head, 4.6 * B.head], [J.nE, B.rUp[1]], [J.nh, B.rHa], [J.fh, B.rHa]];
  const y = V - .2 - q.air - Math.max(...low.map(([p, w]) => p[1] + w)), xs = low.map(([p, w]) => [p[0] - w, p[0] + w]); let x = 0; const a = Math.min(...xs.map(p => p[0])), z = Math.max(...xs.map(p => p[1])); if (a < .5) x = .5 - a; if (z + x > V - .5) x = V - .5 - z; if (z - a > V - 1) x = (V - z - a) / 2;
  const seen = new Set(); for (const k of ['P', 'W', 'C', 'chest', 'nS', 'fS', 'nE', 'fE', 'nW', 'fW', 'nh', 'fh', 'nH', 'fH', 'nK', 'fK', 'nA', 'fA', 'nHe', 'nTo', 'fHe', 'fTo', 'head']) { if (seen.has(J[k])) continue; seen.add(J[k]); J[k][0] += x; J[k][1] += y; }
  return J;
}

/* ---------- Kopf ---------- */
function head(g, c, B, J, q, rear) {
  const h = B.head, a = J.ha, s = sin(a), k = cos(a), at = (x, y) => [J.head[0] + (x * k - y * s) * h, J.head[1] + (x * s + y * k) * h], E = (p, m, x, y, rx, ry, rot = 0, o) => g.ell(p, m, at(x, y), rx * h, ry * h, a + rot, o), C = (p, m, x, y, r, x1, y1, r1, o) => g.cap(p, m, at(x, y), r * h, at(x1, y1), r1 * h, o), dot = (m, x, y, w, t, add, only) => g.dot(P.HEAD, m, at(x, y), w * h, t * h, add, only);
  const S = M.SKIN, H = P.HEAD, kd = c.kind, f = c.face, w = B.w, hurt = q.hurt, big = g.N >= 40;
  const strand = (u, v_, x, y) => Math.sin(x * 2.6 + y * .7) * .34;
  if (kd === 'roboter') {
    const box = (p, m, x0, y0, x1, y1, o) => g.poly(p, m, [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], o); C(H, M.WEAPON, 0, 3, 1.7, -.4, 6, 1.7); if (f === 'kuppel') { E(H, S, 0, -.6, 4.6, 5, 0); box(H, M.ACCENT, -4.4, 2, 4.4, 3.2); } else if (f === 'spitz') g.poly(H, S, [at(-3.8, 4), at(4.2, 4), at(3, -2.6), at(.4, -6.4), at(-2.6, -2.6)]); else { box(H, S, -3.9, -4.4, 4.2, 4); E(H, S, 0, -4, 3.8, 1.6); }
    C(H, M.WEAPON, -4.2, 0, 1.2, -3.6, 0, 1.2); if (!rear) { if (f === 'schirm') { box(H, M.DARK, -2, -3.2, 4.2, 2.6); dot(M.FX, .2, -1.2, 1.2, 1.2, 1); dot(M.FX, 2.8, -1.2, 1.2, 1.2, 1); C(H, M.FX, 0, 1.2, .4, 3, 1.2, .4); } else if (f === 'zyklop') { E(H, M.DARK, 2, -.8, 2.3, 2.3); E(H, hurt ? M.DARK : M.ACCENT, 2.3, -.8, 1.3, 1.3, 0, { add: 1 }); } else if (f === 'augen') { for (const x of [.6, 3.2]) E(H, hurt ? M.DARK : M.ACCENT, x, -1, 1.1, 1.1, 0, { add: .8 }); C(H, M.DARK, .4, 2.2, .35, 3.4, 2.2, .35); } else { C(H, M.DARK, -.8, -1, 1.5, 4, -1, 1.5); C(H, hurt ? M.DARK : f === 'scanner' || f === 'kiefer' ? M.RED : M.ACCENT, .4, -1, .7, 3.8, -1, .7, { add: 1 }); if (f === 'grimasse' || f === 'kiefer') for (let x = .4; x < 4; x += 1.2) dot(M.DARK, x, 2.4, .5, 1.4); } }
    if (c.hat === 'keine') { C(P.HAT, M.WEAPON, -1.4, -5, .35, -1.6, -8, .35); E(P.HAT, M.ACCENT, -1.6, -8.2, .8, .8); } hats(g, c, B, J, q, rear, at, E, C, h); return;
  }
  const back = rear;
  // Hals, Schaedel, Kiefer
  if (kd === 'alien') { E(H, S, -.6, -1.8, 5, 5.2, 0); E(H, S, 1, 2, 2.8, 3.4, 12); }
  else if (kd === 'skelett') { E(H, S, -.4, -1.2, 4.3, 4.3); if (!back) { E(H, S, 1.8, 2.4, 2.2, 2); } }
  else if (kd === 'monster') { E(H, S, -.5, -.8, 4.5, 4.4); E(H, S, 2.2, 1.8, 3.3, 2.7, 6); }
  else if (kd === 'tier') { E(H, S, -.4, -.9, 4.4, 4.3); if (!back) E(H, S, f === 'katze' ? 2.6 : 3.6, 1.5, f === 'katze' ? 2.1 : 3.3, f === 'echse' ? 1.7 : 1.9, 6); }
  else if (kd === 'affe') { E(H, S, -.6, -1, 4.6, 4.4); if (!back) { E(H, M.ACCENT, 1.9, -.6, 2.3, 2.5); E(H, M.ACCENT, 2.4, 2, 2.7, 2.1); } }
  else { E(H, S, -.35, -1.15, 4.05 * (kd === 'goblin' ? 1.1 : 1), 4.1); E(H, S, w ? 1 : .95, 1.75, w ? 2.55 : 2.95, w ? 2.95 : 3.15, w ? 14 : 8); if (!w && !back) E(H, S, 2, 3.4, 1.75, 1.3); }
  if (!back) {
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
  hair(g, c, B, J, q, rear, at, E, C, h, strand); if (!back) glasses(g, c, at, E, C, dot, h, hurt); hats(g, c, B, J, q, rear, at, E, C, h);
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
function chain(g, p, m, from, len, r0, r1, q, o = {}) {
  let x = from[0], y = from[1]; const n = Math.max(3, Math.ceil(len / 3)), l = len / n, pts = [[x, y]]; for (let i = 0; i < n; i++) { const t = (i + 1) / n, a = (o.lean || 0) * (1 - t) + (q.wind === 2 ? 150 * Math.min(1, t * 2) : q.wind === -1 ? 14 * t : q.wind * 46 * Math.min(1, t * 1.6)) + (o.wave ? Math.sin(i * 1.5 + (q.ph || 0) * .8) * o.wave : Math.sin(i * .9 + (q.ph || 0) * .785) * (q.wind ? 12 : 3)); x -= Math.sin(a * D2R) * l; y += Math.cos(a * D2R) * l; const lim = V - r1 - .4; if (y > lim) { x -= (y - lim) * .8; y = lim; } pts.push([x, y]); }
  for (let i = 0; i < n; i++) g.cap(p, typeof m === 'function' ? m(i) : m, pts[i], mix(r0, r1, i / n), pts[i + 1], mix(r0, r1, (i + 1) / n), { tex: o.tex || ((t, s) => Math.sin(s * 5.2) * .42), far: o.far, over: o.over }); return pts;
}
const COVER = ['raumhelm', 'ritter', 'kapuze'];
function longHair(g, c, B, J, q, rear) { // hinter dem Kopf, vor dem Ruecken
  if (c.kind !== 'mensch' || COVER.includes(c.hat) && c.hat !== 'kapuze') return; const h = B.head, a = J.ha, at = (x, y) => [J.head[0] + (x * cos(a) - y * sin(a)) * h, J.head[1] + (x * sin(a) + y * cos(a)) * h], s = c.hair, k = h, A = P.HEAD, m = M.HAIR, x = rear ? 0 : -2.6, e = c.hat === 'keine' || c.hat === 'stirnband' || c.hat === 'krone' ? 0 : 1;
  const L = { mittel: [7, 3.4, 2.6], lang: [13, 3.5, 1.9], pony: [14, 3.5, 1.9], mega: [25, 3.8, 1.8], boden: [44, 4, 2.6], wellen: [17, 3.8, 2.4], wild: [13, 4.8, 2.4], vokuhila: [9, 2.8, 1.3] }[s];
  if (L) { chain(g, A, m, at(x, .4), L[0] * k, L[1] * k * (rear ? 1.25 : 1), L[2] * k, q, { wave: s === 'wellen' ? 24 : 0 }); if (s === 'wild') for (let i = 0; i < 5; i++) g.cap(A, m, at(-3, -2 + i * 1.8), 1.3 * k, at(-7 - i % 2 * 1.4, -2.6 + i * 2.8), .2); }
  if (s === 'dread') for (let i = 0; i < 4; i++) chain(g, A, n => n % 3 === 1 ? M.ACCENT : m, at(x + 1.4 - i * 1.1, -.5 + i * .3), (15 - i) * k, .95 * k, .8 * k, { ...q, ph: (q.ph || 0) + i }, { tex: () => 0 });
  if (s === 'zopf' || s === 'pferd') { const p0 = s === 'pferd' && !e ? at(-3.6, -4.6) : at(-4, -1); g.ell(A, M.ACCENT, p0, 1.1 * k, 1.1 * k); chain(g, A, m, [p0[0] - .8, p0[1]], (s === 'pferd' ? 17 : 13) * k, 1.9 * k, .5 * k, q, { lean: 58 }); }
  if (s === 'langzopf' || s === 'zoepfe') { chain(g, A, n => n > 6 && n % 9 === 7 ? M.ACCENT : m, at(x - .8, 2), (s === 'langzopf' ? 27 : 14) * k, 1.6 * k, 1.1 * k, q, { tex: (t, u) => Math.abs(t - .5) * 2.4 - 1 }); }
  if (s === 'schwaenze') { g.ell(A, M.ACCENT, at(-3.4, -3), k, k); chain(g, A, m, at(-4, -3), 19 * k, 1.7 * k, .4 * k, q, { lean: 48 }); }
}
function hair(g, c, B, J, q, rear, at, E, C, h, strand) {
  if (c.kind === 'goblin' || c.kind === 'monster' || c.kind === 'tier' || c.kind === 'affe') { if (c.hair !== 'glatze' && c.hat === 'keine' && c.kind !== 'affe') for (let i = 0; i < 6; i++) C(P.HEAD, M.HAIR, 2.4 - i * 1.3, -4.2 + i * i * .12, 1.2, 1.4 - i * 1.7, -7 + i * .5, .2); return; }
  if (c.kind !== 'mensch') return; let s = c.hair; if (s === 'glatze' || COVER.includes(c.hat)) return; const m = M.HAIR, H = P.HEAD, covered = !F.HAIR_HATS.includes(c.hat), t = { tex: strand };
  if (rear) { E(H, m, 0, -.9, s === 'afro' ? 6.2 : 4.6, s === 'afro' ? 6 : 5, 0, { tex: strand, clip: s === 'iro' ? x => Math.abs(x) < 1.2 * h : s === 'halb' ? (x, y) => y > -1.5 * h : null }); if (s === 'dutt') E(P.HAT, m, 0, -5, 2, 1.9, 0, t); if (s === 'turm') E(P.HAT, m, 0, -5.5, 3.4, 4, 0, t); return; }
  // Kappe: Ansatz an Stirn und Schlaefe
  const line = { kurz: 1, scheitel: 1, topf: 2, bob: 1.2 }[s] || 1, side = { bob: 4.2, topf: 1.4, mittel: 3.4 }[s] || (['lang', 'pony', 'mega', 'boden', 'wellen', 'wild', 'dread', 'vokuhila'].includes(s) ? 3 : 1.5), ends = { bob: -.9, mittel: -1.2 }[s] || -1.7;
  const cap = (rx, ry, front, low, bk) => E(H, m, -.55, -1.35, rx, ry, 0, { tex: strand, clip: (X, Y) => { const x = X / h - .55, y = Y / h - 1.35; if (y < front) return x < 3.9 - Math.max(0, y + 4) * .35; if (y < front + 1 && x < 1.2) return true; return x < bk && y < low; } });
  if (s === 'igel') { cap(4.35, 4.4, -3, 1, -1.8); return; }
  if (s === 'halb') { E(H, m, -.6, -.6, 4.5, 4, 0, { tex: strand, clip: (X, Y) => X < -1.1 * h && Y > -2.4 * h && Y < 2.6 * h }); return; }
  if (s === 'iro' && !covered) { for (let i = 0; i < 9; i++) C(P.HAT, m, 2.4 - i * .85, -4.7 + i * i * .07, .9, 2 - i * 1.15, -8.4 + i * i * .1, .4, t); return; }
  if (s === 'sidecut') { cap(4.2, 4.3, -3.2, 1, -2); if (!covered) { E(P.HAT, m, 1.2, -4.2, 3.6, 2.2, 14, t); C(P.HAT, m, 2.6, -4, 1.3, 4.6, -1.4, .4, t); } return; }
  cap(4.75, 4.75, line === 2 ? -1.2 : -2.5, side, ends); if (covered) return;
  if (s === 'scheitel') { E(P.HAT, m, 1.2, -4, 3.4, 1.8, 16, t); C(H, M.SKIN, -1.4, -5.4, .25, -.6, -4, .25); }
  if (s === 'topf' || s === 'pony') C(H, m, -3, -2.2, 1.4, 3.6, -2, 1.2, t); if (s === 'tolle') { E(P.HAT, m, 2.2, -5.2, 3.2, 2.2, -14, t); E(P.HAT, m, 3.6, -5.8, 1.6, 1.5, 0, t); }
  if (s === 'bob') { E(H, m, -2.4, 1.4, 2.6, 3.4, 0, t); C(H, m, .2, -2.6, 1.2, 3.6, -2.2, .9, t); } if (['lang', 'mega', 'boden', 'wellen', 'mittel', 'zopf', 'pferd', 'zoepfe', 'langzopf', 'schwaenze'].includes(s) && B.w) C(H, m, 1.2, -3.8, 1.3, 3.7, -1.7, .4, t);
  if (s === 'locken') for (const [x, y] of [[3, -4], [.8, -5.4], [-1.8, -5.2], [-4, -3.4], [-4.8, -.8], [-4.4, 1.6], [1.8, -3], [-.6, -3.6]]) E(P.HAT, m, x, y, 1.8, 1.7, 0, { add: -.1 });
  if (s === 'stachel') for (let i = 0; i < 8; i++) { const w = -20 + i * 24; C(P.HAT, m, -.3 + Math.cos((-w) * D2R) * 3, -1.6 + Math.sin(-w * D2R) * 3.2, 1.5, -.3 + Math.cos(-w * D2R) * 7, -1.8 + Math.sin(-w * D2R) * 7, .15, t); }
  if (s === 'afro') { E(P.BACK, m, -1.2, -2.4, 6.6, 6.2, 0, { tex: (u, v_, x, y) => (Math.sin(x * 4) * Math.cos(y * 4)) * .5, clip: (X, Y) => !(X > 2.2 * h && Y > .8 * h) && !(X / h > 1.6 && Y / h > -.2) }); }
  if (s === 'dutt') E(P.HAT, m, -4, -4.2, 2.1, 2, 0, t); if (s === 'knoten') { C(P.HAT, M.ACCENT, -1.4, -5.6, .8, -1.6, -6.2, .8); E(P.HAT, m, -1.8, -7.4, 1.5, 1.7, 0, t); } if (s === 'turm') { E(P.HAT, m, -.8, -6.4, 3.6, 4.2, -8, t); C(P.HAT, M.ACCENT, -4, -4, .5, 2.6, -4.8, .5); }
}
function hats(g, c, B, J, q, rear, at, E, C, h) {
  const T = c.hat, A = M.ACCENT, H = M.HAT, X = P.HAT; if (T === 'keine') return;
  const dome = (y, rx = 4.9, ry = 5, o) => E(X, H, -.35, -1.4, rx, ry, 0, { clip: (x, z) => z / h - 1.4 < y, ...o }), band = (y, m, r = .6, x0 = -4.9, x1 = 4.1) => C(X, m, x0, y + .3, r, x1, y - .1, r), brim = (y, a, b, r = .55, m = H) => C(X, m, a, y + .4, r, b, y, r), crown = (w0, w1, top, y, m = H) => g.poly(X, m, [at(-.3 - w0, y), at(-.3 + w0, y), at(-.3 + w1, top), at(-.3 - w1, top)], {});
  switch (T) {
    case 'helm': dome(-.9, 5.2, 5.4); E(X, H, -2.4, .6, 2.7, 2.6, 0, { clip: x => x < .9 * h }); band(-1.4, A, .5, 1); break;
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
    case 'bauhelm': dome(-1.8, 5.3, 5.5); C(X, A, -4, -4.6, .45, 3, -6, .45, { over: [X] }); brim(-2, -5.6, 7.4, .6); break;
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
    case 'schein': { const p = at(-.3, -8); g.ell(X, M.FX, p, 4.4 * h, 1.3 * h, 0, { clip: (x, y) => (x / 3.2 / h) ** 2 + (y / .5 / h) ** 2 > 1, add: 1 }); break; }
  }
}

/* ---------- Waffen ---------- */
function weapon(g, c, B, J, q) {
  const w = c.weapon, p = J.nh, a = q.aim && !['stab', 'speer', 'schwert', 'energie', 'axt', 'hammer'].includes(w) ? 0 : q.aim ? 0 : q.wa, r = q.rot, d = [cos(a + r * 0), -sin(a)], n = [-d[1], d[0]], at = (x, y) => [p[0] + d[0] * x + n[0] * y, p[1] + d[1] * x + n[1] * y], W = M.WEAPON, Q = P.WEAPON, C = (m, x, y, r0, x1, y1, r1, o) => g.cap(Q, m, at(x, y), r0, at(x1, y1), r1, o); let tip = 8;
  switch (w) {
    case 'pistole': C(W, -.5, -1.3, .95, 5, -1.3, .8); C(M.DARK, 0, 0, .8, -.6, 2, .8); tip = 6; break;
    case 'strahler': C(W, -.5, -1.4, 1.3, 3.5, -1.4, 1); C(M.ACCENT, 2, -1.4, 1.5, 2.4, -1.4, 1.5); C(M.ACCENT, 4.6, -1.4, 1.2, 5, -1.4, 1.2); C(W, 0, 0, .8, -.6, 2, .8); tip = 6; break;
    case 'gewehr': C(M.WOOD, -7, .4, 1.4, -1, -1, 1); C(W, -2, -1.4, 1.1, 6, -1.4, 1); C(W, 6, -1.6, .6, 12, -1.6, .55); C(M.DARK, 2, 0, .8, 2.6, 2.6, .8); tip = 13; break;
    case 'blaster': C(W, -5, -.8, 1.8, 6, -.8, 1.9); C(M.ACCENT, 0, -1.4, .7, 5, -1.4, .7, { add: .8 }); C(M.DARK, 6, -.8, 1.2, 9, -.8, 1.2); tip = 10; break;
    case 'werfer': C(W, -10, -2.6, 2, 9, -2.6, 2); C(M.DARK, 9, -2.6, 2.3, 9.6, -2.6, 2.3); C(M.ACCENT, -10, -2.6, 2.3, -9.4, -2.6, 2.3); tip = 11; break;
    case 'armkanone': { const e = J.nE, t = [J.nh[0] - e[0], J.nh[1] - e[1]], l = Math.hypot(...t) || 1; g.cap(P.NARM, W, [e[0] + t[0] * .25, e[1] + t[1] * .25], 2.4 * B.s, J.nh, 3 * B.s); g.ell(P.NARM, M.ACCENT, [J.nh[0] + t[0] / l * 1.6, J.nh[1] + t[1] / l * 1.6], 1.7 * B.s, 1.7 * B.s, 0, { add: .6 }); tip = 4; break; }
    case 'bogen': for (let i = -5; i < 5; i++) { const f = z => at(3 - (z / 5) ** 2 * 4, z * 1.9); g.cap(Q, W, f(i), .6, f(i + 1), .6); } g.cap(Q, M.WHITE, at(-1, -9.5), .25, at(q.aim ? -5 : -1, 0), .25); g.cap(Q, M.WHITE, at(q.aim ? -5 : -1, 0), .25, at(-1, 9.5), .25); if (q.aim && q.fx !== 2) { C(M.WOOD, -5, 0, .35, 8, 0, .35); C(M.WHITE, 8, 0, .8, 10, 0, .1); } tip = 6; break;
    case 'stab': C(W, -9, 0, .7, 12, 0, .7); g.ell(Q, M.ACCENT, at(13.4, 0), 2, 2, 0, { add: .6 }); tip = 15; break;
    case 'speer': C(M.WOOD, -13, 0, .6, 14, 0, .6); C(M.WHITE, 14, 0, 1.4, 18.6, 0, .1); C(M.ACCENT, 12.4, 0, 1, 13.4, 0, 1); tip = 18; break;
    case 'schwert': C(M.WOOD, -2.4, 0, .7, 1.4, 0, .7); C(M.ACCENT, 1.8, -2.2, .6, 1.8, 2.2, .6); C(M.WHITE, 2.4, 0, 1.15, 16, 0, .9); C(M.WHITE, 16, 0, .9, 18, 0, .1); C(W, 3, .5, .45, 15.5, .5, .35); tip = 16; break;
    case 'energie': C(W, -2.4, 0, .9, 2, 0, .9); C(M.ACCENT, 2.4, 0, 1.3, 18, 0, 1.2, { add: .4 }); C(M.WHITE, 2.4, 0, .55, 17.6, 0, .5, { add: 1 }); tip = 18; break;
    case 'axt': C(M.WOOD, -3, 0, .7, 13, 0, .7); g.poly(Q, W, [at(9, 0), at(13, 0), at(14.6, 5.4), at(11, 6.4), at(7.4, 5.2)]); C(M.WHITE, 7.8, 5.6, .5, 14.4, 5.6, .5); tip = 13; break;
    case 'hammer': C(M.WOOD, -3, 0, .7, 12, 0, .7); g.poly(Q, W, [at(9.4, -4), at(13.6, -4), at(13.6, 4.4), at(9.4, 4.4)]); tip = 13; break;
  }
  if (q.fx) burst(g, at(tip + (q.fx === 2 ? 3 : 1.6), w === 'gewehr' || w === 'werfer' ? -1.6 : -1), q.fx === 2 ? 4.6 : 2.4);
  if (q.slash) for (let i = 0; i < 16; i++) { const b = (q.slash === 1 ? 118 : 60) - i * 6, rr = 20 * B.s + 7, m = [J.nS[0] + cos(b) * rr, J.nS[1] - sin(b) * rr]; g.ell(P.FX, i > 9 ? M.WHITE : M.FX, m, .5 + i * .08, .5 + i * .08, 0, { add: .6 }); }
}
function burst(g, c, r) { c = [Math.min(c[0], V - r - .5), c[1]]; for (let i = 0; i < 8; i++) { const a = i * 45, l = r * (i % 2 ? .75 : 1.15); g.cap(P.FX, M.FX, c, r * .42, [c[0] + cos(a) * l, c[1] + sin(a) * l], .15, { add: .5 }); } g.ell(P.FX, M.WHITE, c, r * .5, r * .5, 0, { add: 1 }); }

/* ---------- Kleidung und Gliedmassen ---------- */
function look(c) {
  const t = c.top, b = c.bottom, S = M.SKIN, T = M.TOP, rob = c.kind === 'roboter', long = ['lang', 'anzug', 'raumanzug', 'ruestung', 'mantel', 'streifen', 'warn', 'gi', 'tarn'].includes(t), bare = ['frei', 'muskelshirt', 'weste', 'fell'].includes(t);
  return { long, bare, rob, sleeve: bare ? 0 : long ? 1 : .62, fore: rob ? M.WEAPON : long ? T : S, upSkin: S, hand: { keine: rob || t === 'raumanzug' ? M.WEAPON : S, handschuh: M.ACCENT, box: M.RED, bandage: M.WHITE }[c.hand || 'keine'] || S,
    leg: rob ? M.BOTTOM : t === 'raumanzug' ? T : b === 'hose' ? M.BOTTOM : S, thigh: t === 'raumanzug' ? T : ['hose', 'kurzhose'].includes(b) ? M.BOTTOM : S, short: b === 'kurzhose', loose: t === 'raumanzug' ? .55 : t === 'gi' ? .75 : t === 'mantel' || t === 'anzug' ? .35 : .12, wide: t === 'gi' && b === 'hose' ? .9 : b === 'hose' ? .18 : 0 };
}
const camo = (x, y) => Math.sin(x * .9 + y * .5) + Math.sin(y * 1.1 - x * .6) + Math.sin(x * .37 + 2);
function arm(g, c, B, J, q, n) {
  const k = n ? 'n' : 'f', far = !n, p = n ? P.NARM : P.FARM, L = look(c), S = J[k + 'S'], E = J[k + 'E'], W = J[k + 'W'], h = J[k + 'h'], z = B.thin, th = c.kind === 'skelett', bl = B.b > 1.05 && !L.long ? .5 * B.b * B.s : .15, o = { far };
  const tarn = c.top === 'tarn', T = tarn ? (t, s, x, y) => camo(x, y) > .7 ? M.BOTTOM : M.TOP : M.TOP, lo = L.loose * B.s, folds = (t, s) => L.long ? Math.sin(t * 9 + s * 2) * .22 : 0;
  g.cap(p, M.SKIN, S, B.rUp[0] * z, E, B.rUp[1] * z, { far, bulge: th ? 0 : bl, at: 1.25 }); g.cap(p, L.rob ? M.WEAPON : M.SKIN, E, B.rFo[0] * z, W, B.rFo[1] * z, { far, bulge: th ? 0 : bl * .7, at: 1.6 });
  if (L.sleeve && !(th && c.top === 'frei')) { const e = [mix(S[0], E[0], L.sleeve), mix(S[1], E[1], L.sleeve)]; g.cap(p, T, S, B.rUp[0] + .25 + lo * .6, e, B.rUp[1] + .4 + lo, { far, tex: folds }); if (L.long) g.cap(p, c.top === 'warn' ? (t => t > .55 && t < .75 ? M.WHITE : M.TOP) : T, E, B.rFo[0] + .3 + lo, [mix(E[0], W[0], .94), mix(E[1], W[1], .94)], B.rFo[1] + .35 + lo * 1.25, { far, tex: folds }); }
  if (c.top === 'streifen') for (const t of [.25, .6]) g.cap(p, M.ACCENT, [mix(S[0], E[0], t), mix(S[1], E[1], t)], B.rUp[1] + .5, [mix(S[0], E[0], t + .12), mix(S[1], E[1], t + .12)], B.rUp[1] + .5, o);
  if (c.top === 'ruestung' || c.top === 'raumanzug') { g.ell(p, c.top === 'ruestung' ? M.TOP : M.ACCENT, S, 3.5 * B.sh, 3.1 * B.sh, 0, { far, add: .2 }); } if (L.rob) g.ell(p, M.ACCENT, E, 2 * B.s, 2 * B.s, 0, o);
  if (c.hand === 'bandage') g.cap(p, M.WHITE, [mix(E[0], W[0], .55), mix(E[1], W[1], .55)], B.rFo[1] + .35, W, B.rFo[1] + .3, { far, tex: t => Math.round(t * 5) % 2 ? -.5 : .2 }); if (c.hand === 'handschuh') g.cap(p, M.ACCENT, [mix(E[0], W[0], .6), mix(E[1], W[1], .6)], B.rFo[1] + .7, W, B.rFo[1] + .4, o);
  const hr = B.rHa * (c.hand === 'box' ? 1.75 : 1) * (c.kind === 'monster' || c.kind === 'affe' ? 1.25 : 1) * (th ? .8 : 1); g.ell(p, L.hand, h, hr * 1.1, hr, 0, o); if (c.kind === 'monster' && n) for (const y of [-1, 0, 1]) g.cap(p, M.WHITE, [h[0] + 1, h[1] + y], .4, [h[0] + 3.2, h[1] + y * 1.4], .1);
  if (n && q.item) { const f = q.item === 2 ? 5 : 1.4, C = [Math.min(V - 3, h[0] + f), h[1] - 1.2], Z = P.WEAPON, i = c.wurf; if (i === 'messer') { g.cap(Z, M.WOOD, C, .7, [C[0] + 2, C[1]], .7); g.cap(Z, M.WHITE, [C[0] + 2, C[1]], .9, [C[0] + 6, C[1]], .1); } else if (i === 'knochen') { g.cap(Z, M.WHITE, C, .8, [C[0] + 4, C[1]], .8); for (const x of [0, 4]) for (const y of [-.9, .9]) g.ell(Z, M.WHITE, [C[0] + x, C[1] + y], 1.1, 1.1); } else if (i === 'granate') { g.ell(Z, M.IRON, C, 1.8, 2.3); g.dot(Z, M.FX, [C[0], C[1] - 2.4], 1.4, .8); } else if (i === 'bombe') { g.ell(Z, M.IRON, C, 2.7, 2.7); g.cap(Z, M.WOOD, [C[0], C[1] - 2.6], .4, [C[0] + 1.6, C[1] - 4.4], .3); g.ell(Z, M.FX, [C[0] + 1.8, C[1] - 4.8], .9, .9); } else if (i === 'ball') g.ell(Z, M.RED, C, 2.7, 2.7); else g.ell(Z, M.GREY, C, 2.3, 1.9, 20); }
}
function leg(g, c, B, J, q, n) {
  const k = n ? 'n' : 'f', far = !n, p = n ? P.NLEG : P.FLEG, L = look(c), H = J[k + 'H'], K = J[k + 'K'], A = J[k + 'A'], z = B.thin, th = c.kind === 'skelett', o = { far }, d = J[k + 'd'];
  const tarn = c.top === 'tarn' && c.bottom === 'hose', Bm = tarn ? (t, s, x, y) => camo(x, y) > .7 ? M.TOP : M.BOTTOM : null, folds = (t, s) => Math.sin(t * 10 + s * 2) * .2, w = L.wide * B.s, bf = c.schuh, sm = bf === 'barfuss' || th && c.bottom !== 'hose' ? M.SKIN : M.SHOES;
  g.cap(p, M.SKIN, H, B.rTh[0] * z, K, B.rTh[1] * z, { far, bulge: th ? 0 : .3 * B.b }); g.cap(p, L.rob ? M.WEAPON : M.SKIN, K, B.rSh[0] * z, A, B.rSh[1] * z, { far, bulge: th ? 0 : .75 * B.b * B.s, at: 1.9 });
  if (L.thigh !== M.SKIN) { const e = L.short ? .78 : 1; g.cap(p, Bm || L.thigh, H, B.rTh[0] + .25 + w * .5, [mix(H[0], K[0], e), mix(H[1], K[1], e)], B.rTh[1] + .3 + w + (L.short ? .5 : 0), { far, bulge: .3 * B.b, tex: folds }); if (!L.short) g.cap(p, Bm || L.leg, K, B.rSh[0] + .35 + w, [mix(K[0], A[0], .97), mix(K[1], A[1], .97)], B.rSh[1] + .4 + w * 1.2, { far, bulge: .4 * B.s, at: 1.9, tex: folds }); }
  if (c.top === 'trikot' && L.thigh !== M.SKIN) g.cap(p, M.ACCENT, [H[0] - 1, H[1]], .5, [K[0] - 1, K[1]], .5, o);
  const heel = J[k + 'He'], toe = J[k + 'To'], fr = 1.45 * B.s; g.cap(p, sm, heel, fr * 1.05, toe, fr * .82, o);
  if (bf === 'sandalen') { g.cap(p, M.SKIN, heel, fr, toe, fr * .75, o); g.cap(p, M.SHOES, [heel[0], heel[1] + fr * .8], .4, [toe[0], toe[1] + fr * .7], .4, o); for (const t of [.2, .7]) g.dot(p, M.SHOES, [mix(heel[0], toe[0], t), mix(heel[1], toe[1], t) - .4], .8, 2); g.cap(p, M.SHOES, [mix(K[0], A[0], .7), mix(K[1], A[1], .7)], B.rSh[1] + .3, [mix(K[0], A[0], .76), mix(K[1], A[1], .76)], B.rSh[1] + .3, o); }
  const up = { stiefel: .42, hoch: .86, raketen: .5, absatz: 0 }[bf] || (['raumanzug', 'ruestung'].includes(c.top) ? .5 : 0); if (up) { const s = [mix(A[0], K[0], up), mix(A[1], K[1], up)]; g.cap(p, M.SHOES, s, mix(B.rSh[1], B.rSh[0], up) + .7 + w * .4, A, B.rSh[1] + .55, { far, bulge: up > .7 ? .5 * B.s : .1 }); }
  if (sm === M.SHOES && bf !== 'sandalen' && g.N > 40) g.cap(p, bf === 'turn' ? M.WHITE : M.SHOES, [heel[0], heel[1] + fr * .85], .35, [toe[0], toe[1] + fr * .7], .35, { far, add: bf === 'turn' ? 0 : -2 }); if (bf === 'absatz') g.cap(p, M.SHOES, [heel[0] - d[0] * .4, heel[1]], .6, [heel[0] - d[0] * .4, heel[1] + 1.4 * B.s], .35, o);
  if (bf === 'raketen' && q.air > 2) g.cap(P.FX, M.FX, [heel[0], heel[1] + 1.4], 1.3, [heel[0] - .5, heel[1] + 5], .2);
}
function skirt(g, c, B, J, q, len, m, far) { // zwischen beiden Beinen gespannt, passt sich jeder Pose an
  const pt = (k, t) => t <= 1 ? [mix(J[k + 'H'][0], J[k + 'K'][0], t), mix(J[k + 'H'][1], J[k + 'K'][1], t)] : [mix(J[k + 'K'][0], J[k + 'A'][0], t - 1), mix(J[k + 'K'][1], J[k + 'A'][1], t - 1)], tex = (t, s, x) => Math.sin(x * 1.5) * .32 - (t > .9 ? .3 : 0);
  for (let i = 0; i <= 6; i++) { const u = i / 6, a = pt('n', Math.min(1, len)), b = pt('f', Math.min(1, len)), e = [mix(b[0], a[0], u), mix(b[1], a[1], u)]; g.cap(P.SKIRT, m, J.P, B.hip * .96, e, B.rTh[1] + 1.1 + len * .8, { tex, to: .97 }); if (len > 1) { const a2 = pt('n', len), b2 = pt('f', len), e2 = [mix(b2[0], a2[0], u), mix(b2[1], a2[1], u)]; g.cap(P.SKIRT, m, e, B.rTh[1] + 1.9, e2, B.rTh[1] + 2.3, { tex }); } }
}
function torso(g, c, B, J, q) {
  const T = P.TORSO, t = c.top, L = look(c), S = M.SKIN, { P: p, W, C, chest, f2, u2, f1, ang, ang1 } = J, br = 1 + q.br * .055, at = (o, x, y) => [o[0] + f2[0] * x + u2[0] * y, o[1] + f2[1] * x + u2[1] * y], th = c.kind === 'skelett' && t === 'frei', s = B.s;
  if (th) { g.cap(T, S, p, 1.1, C, 1.1); for (let i = 0; i < 4; i++) g.cap(T, S, at(chest, -4.4 * s, 3.4 * s - i * 2.5 * s), .6, at(chest, 4.4 * s, 2.6 * s - i * 2.5 * s), .6); g.ell(T, S, p, 4 * s, 2.4 * s, ang1); return; }
  const base = ['frei'].includes(t) ? S : t === 'fell' ? M.TOP : M.TOP, crop = (B.w && t === 'muskelshirt') || t === 'fell', tarn = t === 'tarn', cloth = tarn ? (u, w, x, y) => camo(x, y) > .7 ? M.BOTTOM : M.TOP : base, lo = t === 'raumanzug' ? 1 : t === 'gi' || t === 'mantel' ? .5 : t === 'frei' ? 0 : .2, low = c.bottom === 'keine' || c.bottom === 'schurz' ? S : ['kleid', 'robe'].includes(c.bottom) || t === 'raumanzug' ? M.TOP : M.BOTTOM, folds = (a, b, x, y) => t === 'frei' ? 0 : Math.sin(x * .7 - y * 1.1) * .16;
  g.ell(T, low, p, B.hip + lo, B.hip * .88 + lo, ang1); g.cap(T, crop ? S : (a, b, x, y) => tarn ? cloth(a, b, x, y) : base, p, B.waist + lo, W, B.waist + lo * .8, { tex: folds, from: .12 });
  g.cap(T, crop ? S : tarn ? cloth : base, W, B.waist + lo, chest, B.chest * .9 + lo, { tex: folds }); g.ell(T, crop ? (a, b) => b < .55 ? M.TOP : S : cloth, chest, (B.chest + lo) * br, B.chest * 1.04 + lo, ang, { tex: folds }); g.cap(T, t === 'fell' || t === 'muskelshirt' ? S : tarn ? cloth : base, J.nS, 2.1 * B.sh, J.fS, 2.1 * B.sh, { add: .1 });
  const skin = t === 'frei' || crop;
  if (B.w) for (const [x, z] of [[1.6, 0], [4.2, 1]]) g.ell(T, t === 'frei' ? M.TOP : tarn ? cloth : M.TOP, at(chest, x * s, .3 * s), 2.7 * s * br, 2.75 * s, ang, { add: z ? -.15 : 0 });
  if (skin && !B.w) for (const x of [.4, 3.8]) g.ell(T, S, at(chest, x * s * B.b, 1.4 * s), 2.9 * s * B.b * br, 2.3 * s * B.b, ang, { add: x > 1 ? -.05 : .05 });
  if (skin && (B.b > 1.05 || B.w && B.b > .95) && g.N > 28) { g.cap(T, S, at(W, 2 * s, 3 * s), .3, at(p, 2.4 * s, 4 * s), .3, { add: -.9, over: [T] }); for (let i = 0; i < 2; i++) g.cap(T, S, at(W, .4 * s, 1.6 * s - i * 2.6 * s), .3, at(W, 3.8 * s, 1.6 * s - i * 2.6 * s), .3, { add: -.75, over: [T] }); }
  if (t === 'frei' && B.w) g.cap(T, M.TOP, at(chest, -4 * s, 0), .8, at(chest, 1 * s, 0), .8, { over: [T] });
  if (t === 'fell') { g.cap(T, M.TOP, at(chest, -1.5 * s, 5 * s), 1.1, at(chest, 2.5 * s, 0), 1.3, { over: [T], tex: (a, b, x, y) => Math.sin(x * 5 + y * 3) * .6 }); }
  if (t === 'weste') { g.poly(T, M.WHITE, [at(chest, 1.4 * s, 5 * s), at(chest, 6 * s, 5 * s), at(p, 5 * s, 1 * s), at(p, 2.6 * s, 1 * s)], { over: [T] }); }
  if (t === 'anzug' || t === 'mantel' || t === 'gi') { g.poly(T, t === 'gi' ? S : M.WHITE, [at(C, .4 * s, -.5 * s), at(C, 4.4 * s, -1 * s), at(chest, 3.6 * s, -3.4 * s)], { over: [T] }); if (t !== 'gi') g.cap(T, M.ACCENT, at(C, 3 * s, -2 * s), .6, at(chest, 3.4 * s, -2.4 * s), .7, { over: [T] }); else { g.cap(T, M.TOP, at(C, -.2 * s, -.6 * s), .5, at(W, 4.4 * s, 0), .5, { over: [T], add: -.8 }); } }
  if (t === 'latz') { g.poly(T, M.BOTTOM, [at(chest, -.4 * s, 1.2 * s), at(chest, 6.4 * s, 1.2 * s), at(p, 5.4 * s, 0), at(p, -3 * s, 0)], { over: [T] }); g.cap(T, M.BOTTOM, at(chest, .6 * s, 1.2 * s), .6, at(C, -1.6 * s, -.6 * s), .6, { over: [T] }); g.dot(T, M.FX, at(chest, .8 * s, 1 * s), 1, 1); }
  if (t === 'streifen') for (let i = 0; i < 5; i++) g.cap(T, M.ACCENT, at(p, -7 * s, (3 + i * 3.1) * s), .75 * s, at(p, 7 * s, (3 + i * 3.1) * s), .75 * s, { over: [T] }); if (t === 'warn') { for (const y of [5, 9]) g.cap(T, M.WHITE, at(p, -7 * s, y * s), .8 * s, at(p, 7 * s, y * s), .8 * s, { over: [T] }); g.cap(T, M.WHITE, at(chest, 0, 1), .8 * s, at(C, -1.6 * s, 0), .8 * s, { over: [T] }); }
  if (t === 'trikot') { g.cap(T, M.WHITE, at(chest, .6 * s, 1.4 * s), .7, at(chest, .6 * s, -3 * s), .7, { over: [T] }); g.cap(T, M.WHITE, at(chest, 3 * s, 1.4 * s), .7, at(chest, 3 * s, -3 * s), .7, { over: [T] }); }
  if (t === 'ruestung') { g.ell(T, M.TOP, at(chest, 1.6 * s, .4 * s), 4.8 * B.sh, 4.8 * B.sh, ang, { add: .5 }); g.cap(T, M.TOP, at(W, -4 * s, 1.6 * s), .4, at(W, 5 * s, 1.6 * s), .4, { add: -1.5, over: [T] }); g.ell(T, M.ACCENT, at(chest, 2.6 * s, .8 * s), 1.3, 1.3); }
  if (t === 'raumanzug' || c.kind === 'roboter') { g.poly(T, M.WEAPON, [at(chest, .2 * s, 1.6 * s), at(chest, 5 * s, 1.6 * s), at(chest, 5 * s, -2.4 * s), at(chest, .2 * s, -2.4 * s)], { over: [T] }); g.dot(T, M.ACCENT, at(chest, 1.6 * s, .3 * s), 1.3, 1.3, .8); g.dot(T, M.RED, at(chest, 3.6 * s, .3 * s), 1.3, 1.3, .8); }
  if (['lang', 'kurz'].includes(t) && g.N > 40) for (let i = 0; i < 3; i++) g.dot(T, 0, at(chest, 3.6 * s, (2 - i * 3) * s), .8, .8, -1.6, [M.TOP]);
  if (!['raumanzug', 'mantel'].includes(t) && !['kleid', 'keine'].includes(c.bottom)) { const y = t === 'gi' ? 3.4 : 2.9; g.cap(T, M.ACCENT, at(p, -B.hip * 1.1, y * s), .85 * s, at(p, B.hip * 1.12, y * s), .85 * s, { over: [T, P.NLEG, P.SKIRT] }); if (t === 'gi') { g.cap(P.SKIRT, M.ACCENT, at(p, 3.4 * s, 3.2 * s), .8, [p[0] + 4 * s - q.wind * 2, p[1] + 5 * s], .6); g.cap(P.SKIRT, M.ACCENT, at(p, 3 * s, 3.2 * s), .7, [p[0] + 1.6 * s - q.wind * 2, p[1] + 4.4 * s], .5); } else g.dot(T, M.FX, at(p, 3.4 * s, y * s), 1.5, 1.4, .6, [M.ACCENT]); }
}
function backGear(g, c, B, J, q, rear) {
  const s = B.s, at = (x, y) => [J.chest[0] + J.f2[0] * x + J.u2[0] * y, J.chest[1] + J.f2[1] * x + J.u2[1] * y], K = P.BACK;
  if (c.back === 'rucksack') { g.cap(K, M.ACCENT, at(-6 * s, 3 * s), 3.2 * s, at(-6 * s, -4 * s), 3.6 * s); g.cap(K, M.ACCENT, at(-7 * s, -3 * s), 1.6 * s, at(-6 * s, -4 * s), 1.6 * s, { add: -.6 }); }
  if (c.back === 'jetpack') { for (const x of [-7.4, -5]) { g.cap(K, M.WEAPON, at(x * s, 4 * s), 2 * s, at(x * s, -5 * s), 2 * s); g.cap(K, M.ACCENT, at(x * s, 4.4 * s), 2 * s, at(x * s, 4.8 * s), 1.5 * s); } if (q.wind || q.air) { const a = at(-6.2 * s, -7 * s); g.cap(P.FX, M.FX, a, 1.8, [a[0] - 1.4, a[1] + 7], .2); g.cap(P.FX, M.WHITE, a, .9, [a[0] - .7, a[1] + 3], .2); } }
  if (c.back === 'umhang') { const a = [(J.nS[0] + J.C[0]) / 2 - 1.5, J.nS[1] + .4]; chain(g, K, M.ACCENT, a, 32 * s, 3.6 * s, 6.4 * s, q, { lean: 10, tex: (t, u) => Math.sin(u * 7) * .5 }); chain(g, K, M.ACCENT, [a[0] - 2 * s, a[1] + 2], 30 * s, 2.4 * s, 4.6 * s, q, { lean: 18, tex: (t, u) => Math.sin(u * 7) * .5 - .3 }); }
}

/* ---------- Leiter: Ansicht von hinten ---------- */
function climb(g, c, B, i) {
  const a = Math.cos(i / 8 * Math.PI * 2), b = Math.sin(i / 8 * Math.PI * 2), s = B.s, X = 32, q = { ...BASE, wind: 0, ph: i, br: 0 }, py = V - (B.thigh + B.shin) * .93 - 1 + Math.abs(b) * -.6, L = look(c);
  const J = { P: [X + a * .5, py], W: [X, py - B.spine * .42], C: [X, py - B.spine], chest: [X, py - B.spine * .72], u1: [0, -1], u2: [0, -1], f1: [1, 0], f2: [1, 0], ang: 0, ang1: 0, ha: a * 4, head: [X + a * .4, py - B.spine - B.neck - 3.6 * B.head] };
  for (const [k, d, v] of [['n', -1, a], ['f', 1, -a]]) { const S = J[k + 'S'] = [X + d * 5.4 * B.sh, J.C[1] + 2.2 * s]; J[k + 'E'] = [S[0] + d * (4.4 - v) * s, S[1] - (3 + v * 5) * s]; J[k + 'W'] = [S[0] + d * 2.6 * s, J[k + 'E'][1] - B.fo * .92]; J[k + 'h'] = [S[0] + d * 2.2 * s, J[k + 'W'][1] - 1.4 * s]; const H = J[k + 'H'] = [X + d * 2.7 * s, py + .6], lift = Math.max(0, v) * 9 * s; J[k + 'K'] = [H[0] + d * (.8 + Math.max(0, v) * 3.4) * s, H[1] + B.thigh * (.96 - Math.max(0, v) * .34)]; J[k + 'A'] = [H[0] + d * .8 * s, V - 2.6 - lift]; J[k + 'He'] = [J[k + 'A'][0], J[k + 'A'][1] + .9]; J[k + 'To'] = [J[k + 'A'][0] + d * .8, J[k + 'A'][1] + .5]; J[k + 'd'] = [0, 1]; }
  const B2 = { ...B, w: false }, C2 = { ...c, top: { anzug: 'lang', weste: 'kurz', latz: 'kurz', gi: 'lang', trikot: 'kurz' }[c.top] || c.top, hand: c.hand };
  leg(g, c, B, J, q, false); leg(g, c, B, J, q, true); g.f.fill(0); torso(g, C2, { ...B2, chest: B.chest * 1.12 }, J, q); if (c.top === 'frei' && c.kind !== 'skelett') g.cap(P.TORSO, M.SKIN, [X, J.C[1] + 2], .4, [X, py - 3], .4, { add: -1.1, over: [P.TORSO] });
  const sk = { rock: .55, kleid: .8, robe: 1.8, schurz: .5 }[c.bottom]; if (sk) skirt(g, c, B, J, q, sk, ['kleid', 'robe'].includes(c.bottom) ? M.TOP : M.BOTTOM); if (c.top === 'mantel') skirt(g, c, B, J, q, .95, M.TOP);
  arm(g, c, B, J, q, true); arm(g, c, B, J, q, false); g.f.fill(0); g.cap(P.HEAD, M.SKIN, J.C, B.rNe, J.head, B.rNe); if (c.back === 'umhang') g.poly(P.BACK, M.ACCENT, [[X - 5 * s, J.C[1]], [X + 5 * s, J.C[1]], [X + 9 * s, V - 9], [X - 9 * s, V - 9]], { tex: x => Math.sin(x * 1.2) * .5 }); if (c.back === 'rucksack') g.cap(P.BACK, M.ACCENT, [X, J.C[1] + 4], 4.4 * s, [X, py - 5], 4.6 * s); if (c.back === 'jetpack') for (const x of [-2.4, 2.4]) g.cap(P.BACK, M.WEAPON, [X + x, J.C[1] + 3], 2.2 * s, [X + x, py - 4], 2.2 * s);
  head(g, c, B, J, q, true); longHair(g, c, B, J, q, true); return g;
}

/* ---------- Ganze Figur ---------- */
function figure(c, base, i, N, amp) {
  const g = new Pic(N), B = body(c); B.amp = amp; if (base === 'climb') return climb(g, c, B, i);
  const pose = (POSES[base] || POSES.idle)()[i], q = { ...pose, ph: i, weapon: c.weapon !== 'keine' && HOLD.includes(base) && !pose.item }; if (base === 'melee' && c.weapon === 'keine') q.swing = 0; if (base === 'walkshoot' && c.weapon === 'keine') q.nS = 90;
  const J = solve(c, B, q), rob = c.kind === 'roboter';
  arm(g, c, B, J, q, false); if (c.back !== 'rucksack' && c.back !== 'jetpack' || true) backGear(g, c, B, J, q); leg(g, c, B, J, q, false); leg(g, c, B, J, q, true);
  if (c.kind === 'affe' || c.kind === 'tier') { const a = [J.P[0] - J.f1[0] * 3, J.P[1] - J.f1[1] * 3]; chain(g, P.BACK, M.SKIN, a, 17 * B.s, 1.5 * B.s, .8 * B.s, { ...q, wind: q.wind || .6 }, { lean: 70, wave: 26 }); }
  g.cap(P.HEAD, rob ? M.WEAPON : M.SKIN, J.C, B.rNe * B.thin * (c.kind === 'skelett' ? 1.2 : 1), J.head, B.rNe * .95 * B.thin, { add: -.35 }); torso(g, c, B, J, q);
  const sk = { rock: .55, kleid: .85, robe: 1.86 }[c.bottom]; if (c.top === 'mantel') skirt(g, c, B, J, q, 1.05, M.TOP); if (sk) skirt(g, c, B, J, q, sk, ['kleid', 'robe'].includes(c.bottom) ? M.TOP : M.BOTTOM); if (c.bottom === 'schurz') { const m = [(J.nK[0] + J.fK[0]) / 2, (J.nK[1] + J.fK[1]) / 2]; g.cap(P.SKIRT, M.BOTTOM, [J.P[0] - B.hip * .8, J.P[1] - 1.4], 1.4, [J.P[0] + B.hip * .8, J.P[1] - 1.4], 1.4); g.cap(P.SKIRT, M.BOTTOM, J.P, 3 * B.s, [mix(J.P[0], m[0], .72), mix(J.P[1], m[1], .72)], 2.2 * B.s, { tex: (t, s, x, y) => Math.sin(x * 4 + y * 2) * .4 }); }
  longHair(g, c, B, J, q); head(g, c, B, J, q); if (q.weapon) weapon(g, c, B, J, q); else if (q.fx) burst(g, [J.nh[0] + 4, J.nh[1]], q.fx === 2 ? 4.6 : 2.4);
  arm(g, c, B, J, q, true); if (q.weapon && c.weapon === 'armkanone') { const f = q.fx; q.fx = 0; weapon(g, c, B, J, q); q.fx = f; }
  if (q.hit) { const kick = ['kick', 'kickhigh', 'kicklow', 'jumpkick'].includes(base), p = kick ? J.nTo : base === 'knee' ? J.nK : J.nh, d = kick ? [J.nA[0] - J.nK[0], J.nA[1] - J.nK[1]] : [1, base === 'upper' ? -1 : 0], l = Math.hypot(...d) || 1; if (base === 'upper' && i === 4) return g; for (const a of [-34, 0, 34]) { const v = [d[0] / l * cos(a) - d[1] / l * sin(a), d[0] / l * sin(a) + d[1] / l * cos(a)], s = [p[0] + v[0] * 3.4, p[1] + v[1] * 3.4]; g.cap(P.FX, a ? M.FX : M.WHITE, s, .5, [s[0] + v[0] * 2.6, s[1] + v[1] * 2.6], .2, { add: 1 }); } }
  if (q.spark) burst(g, [J.nW[0] + 3.4, J.nW[1] - 1], 2.8);
  return g;
}
// kleine Groessen: vierfach zeichnen und die haeufigste Farbe nehmen, Auge und Mund zaehlen mehr
function reduce(o, N) {
  const k = o.N / N, r = new Pic(N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const n = {}; let on = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const i = (y * k + a) * o.N + x * k + b, m = o.m[i]; if (!m) continue; on++; const q = m * 16 + o.p[i], z = n[q] || (n[q] = { w: 0, v: 0, c: 0, f: 0 }); z.w += m === M.DARK || m === M.WHITE && o.p[i] === P.HEAD ? 1.7 : 1; z.v += o.v[i]; z.c++; z.f += o.f[i]; } if (on < k * k * .44) continue; let best = null, w = 0; for (const q in n) if (n[q].w > w) { w = n[q].w; best = q; } const i = y * N + x, z = n[best]; r.m[i] = best >> 4; r.p[i] = best & 15; r.v[i] = z.v / z.c; r.f[i] = z.f * 2 > z.c ? 1 : 0; } r.sc = N / 16; return r;
}
const draw = (c, base, i, N) => N < 30 ? reduce(figure(c, base, i, N * 4, 3), N) : figure(c, base, i, N, N < 40 ? 1.7 : 1);
F.setReal(draw); F.REAL_POSES = POSES;
if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);

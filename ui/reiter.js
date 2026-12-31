/* Sprite Forge - Reiter und Fahrer: Pferd, Motorrad, Drache und Kampfroboter unter jeder menschenaehnlichen Figur
 * Das Reittier wird in ein eigenes Bild gezeichnet, umgefaerbt und zwischen fernes und nahes Bein gelegt. */
(root => {
'use strict';
const F = root.Forge || require('./core.js'), { M, P } = F, { Wx, FUR, SCALE, limb } = F.TIER, { Pic, pace } = F.KIT, KOPF = F.MISCH.KOPF, V = 64, TAU = Math.PI * 2, S = M.SKIN, A = M.ACCENT, D = M.DARK, WP = M.WEAPON;
const { NLEG: NL, FLEG: FL, BACK: BK, FX: Q } = P, sin = a => Math.sin(a * Math.PI / 180), cos = a => Math.cos(a * Math.PI / 180), mix = (a, b, t) => a + (b - a) * t;
Object.assign(F.MISCH.VOR, { reitpferd: 1, motorrad: 3, reitdrache: 1, mech: 3 });
const LAUF = ['walk', 'walkshoot', 'run', 'gehen', 'brake', 'turn'], art = b => F.BASE[b].el ? F.BASE[b].as : b;
// vor dem Rechnen der Gelenke: ruhige Beine, ferne Hand am Zuegel oder Lenker
function vor(c, q, base, i) {
  if (base === 'die' && i > 1) return; const b = art(base), lauf = LAUF.includes(b), k = c.unten; Object.assign(q, { nH: -4, nK: 2, fH: 4, fK: 3, nF: 0, fF: 0, x: 0, st: q.st }); if (base === 'die' || base === 'hurt') q.rot = 0;
  if (lauf) { q.sp = b === 'run' ? 16 : b === 'brake' ? -6 : k === 'motorrad' ? 16 : 7; q.ch = 3; q.nk = -8; q.air = k === 'motorrad' ? .6 + Math.sin(i / 4 * TAU) * .5 : 1 + Math.sin(i / 4 * TAU) * 1.2; } else if (!['jump', 'fall'].includes(b)) q.air = 0;
  if (!q.swing && !q.hurt && !['wave', 'talk', 'drink', 'bored', 'throw', 'bowshot', 'burn', 'shock', 'freeze', 'dust'].includes(b)) { q.hf = k === 'motorrad' ? [.93, -.24] : [.76, -.5]; if (!q.aim && c.weapon === 'keine') q.hn = k === 'motorrad' ? [.95, -.2] : [.72, -.52]; }
}
function sitz(c, B, J, q, base, i) {
  if (base === 'die' && i > 1) { J.ohne = 1; return; } const k = c.unten, s = B.s; J.innen = k === 'mech';
  const zu = Math.max(0, V - .3 - (q.air || 0) - J.P[1] - ({ motorrad: 18, mech: 25 }[k] || 99) * s); if (zu) { const z = new Set(); for (const n in J) if (Array.isArray(J[n]) && !['u1', 'u2', 'f1', 'f2', 'nd', 'fd'].includes(n) && !z.has(J[n])) { z.add(J[n]); J[n][1] += zu; if (n === 'box') J[n][3] = V - .3; } }
  const a = k === 'motorrad' ? 78 : 58, b = k === 'motorrad' ? -4 : -8, t = B.thigh * .92, u = B.shin * (k === 'motorrad' ? .7 : .84);
  for (const n of ['n', 'f']) { const H = J[n + 'H'], K = [H[0] + sin(a) * t, H[1] + cos(a) * t], Z = [K[0] + sin(b) * u, K[1] + cos(b) * u]; J[n + 'K'] = K; J[n + 'A'] = Z; J[n + 'd'] = [1, .1]; J[n + 'He'] = [Z[0] - 1.2 * s, Z[1] + .9 * s]; J[n + 'To'] = [Z[0] + B.foot * .78, Z[1] + 1.3 * s]; }
}
const FARBE = { reitpferd: { [S]: M.WOOD, [M.HAIR]: D, [M.SHOES]: M.IRON }, reitdrache: { [S]: A, [A]: M.WHITE, [M.HAIR]: D }, motorrad: {}, mech: {} };
function tier(g, c, B, J, q) {
  if (J.ohne) return; const k = c.unten, o = new Pic(g.N); o.xm = g.xm; o.ym = g.ym; const s = B.s, h = Math.max(8 * s, V - .3 - (q.air || 0) - J.P[1]), W = new Wx(o, [99, 99, 0, 0], J.P, 1, 0), i = q.ph || 0, base = q.base, b = art(base), a = { i, u: i / 8, base, face: 'normal', look: c.look, mg: c.look !== 'real', hurt: q.hurt ? 1 : 0, open: b === 'jump' || q.hurt ? .6 : 0, mv: LAUF.includes(b) ? 1 : 0, air: q.air > 2.6 ? 1 : 0, br: q.br || 0 };
  ART[k](W, c, a, s, h, J, q, g, B); const t = FARBE[k]; for (let n = 0; n < o.m.length; n++) if (o.m[n]) { g.m[n] = t[o.m[n]] || o.m[n]; g.p[n] = o.p[n] === Q ? Q : o.p[n] === P.FLEG ? P.FLEG : P.BACK; g.f[n] = o.f[n]; g.v[n] = o.v[n]; }
}
const beine = (W, a, s, h, y, l, r, o) => far => { for (const [x, u] of [[-l, far ? 0 : .5], [l * .82, far ? .5 : 0]]) { const [z, up] = pace(a.u + u), X = x + (far ? 1.6 * s : 0), f = a.mv ? [X + z * h * .34, -h + up * h * .24] : a.air ? [X + (x > 0 ? 6 : -6) * s, -h + 4 * s] : [X, -h], rr = r; limb(W, far ? FL : NL, S, X, y, f[0], f[1] + rr, (h + y) * .52, (h + y) * .52, x < 0 ? -1 : 1, rr * 1.8, rr * 1.05, rr * .85, far, { paw: o.paw, pr: rr, px: .3, tex: o.tex }); } };
const ART = {
  reitpferd(W, c, a, s, h, J, q) {
    const r = Math.min(6.6 * s, h * .31), y = -r * 1.02, l = 12 * s, bn = beine(W, a, s, h, y - r * .2, l, 1.9 * s, { paw: M.SHOES, tex: FUR }), w = Math.sin(a.u * TAU), nk = a.mv ? w * 1.2 : 0; bn(1);
    const sw = []; for (let j = 0; j < 7; j++) sw.push([-l - r * .8 - j * 1.4 * s - (a.mv ? j * .5 : 0), y + r * .5 - j * j * .42 * s * (a.mv ? .5 : 1) + Math.sin(a.u * TAU + j * .8) * .9]); W.line(BK, M.HAIR, sw, 1.7 * s, .6 * s);
    W.c(NL, S, -l, y, r * 1.05, l * .85, y + .4 * s, r, { bulge: -.3 * s, tex: FUR }); bn(0); const N = [15.5 * s, y + 13.5 * s + nk]; W.c(NL, S, l * .82, y + 1.6 * s, r * .82, N[0] - 1 * s, N[1] - 1.4 * s, 3.1 * s, { tex: FUR }); for (let j = 0; j < 6; j++) { const t = j / 5; W.c(BK, M.HAIR, mix(l * .55, N[0] - 3 * s, t), mix(y + r, N[1] + 2 * s, t), 1.7 * s, mix(l * .55, N[0] - 3 * s, t) - 2.6 * s, mix(y + r, N[1] + 2 * s, t) - 1.6 * s, .6 * s, { add: j % 2 ? .4 : 0 }); }
    KOPF.pferd(W.at(N[0], N[1], 8 + nk * 2, .92 * s), a, c); const m = [N[0] + 7 * s, N[1] - 3.4 * s], hd = [J.fh[0] - J.P[0], J.P[1] - J.fh[1]]; if (!q.hurt && hd[1] < 16 * s) W.c(NL, M.IRON, m[0], m[1], .4 * s, hd[0], hd[1], .4 * s); W.c(NL, M.IRON, m[0] - .4 * s, m[1] + 2.4 * s, .45 * s, m[0] - 1.4 * s, m[1] - 2 * s, .45 * s);
    W.c(NL, M.TOP, -4.5 * s, -.6 * s, 1.7 * s, 4.5 * s, -.4 * s, 1.7 * s); W.p(NL, M.TOP, [[-5 * s, -.4 * s], [5 * s, -.4 * s], [4 * s, -r * 1.1], [-4 * s, -r * 1.1]]); W.c(NL, A, -4 * s, -r * 1.1, .6 * s, 4 * s, -r * 1.1, .6 * s);
  },
  reitdrache(W, c, a, s, h, J, q) {
    const r = Math.min(7 * s, h * .33), y = -r * 1.02, l = 11 * s, bn = beine(W, a, s, h, y - r * .3, l, 2.3 * s, { paw: S, tex: SCALE }), w = Math.sin(a.u * TAU), fl = (a.mv || a.air ? w : w * .25) * 9 * s; bn(1);
    const fluegel = (x, f) => { const y1 = 17 * s + fl, p = [[x, y + r * .6], [x - 8 * s, y1 + 5 * s], [x - 21 * s, y1 + 1 * s], [x - 17 * s, y1 - 7 * s], [x - 11 * s, y1 - 6 * s], [x - 8 * s, y + r * .4]]; W.p(BK, M.SHOES, p, { far: f, add: f ? -.4 : .2 }); W.c(BK, S, p[0][0], p[0][1], 1.2 * s, p[1][0], p[1][1], .8 * s, { far: f }); W.c(BK, S, p[1][0], p[1][1], .8 * s, p[2][0], p[2][1], .3 * s, { far: f }); W.c(BK, S, p[1][0], p[1][1], .6 * s, p[3][0], p[3][1], .3 * s, { far: f }); };
    fluegel(-1 * s, 1); const sw = []; for (let j = 0; j < 8; j++) sw.push([-l - r * .7 - j * 1.5 * s, Math.max(-h + 1.4 * s, y - j * 1 * s) + Math.sin(a.u * TAU + j * .7) * 1.1 + (j > 5 ? (j - 5) * 1.4 * s : 0)]); W.line(BK, S, sw, 3.4 * s, .7 * s, { tex: SCALE }); const e = sw[7]; W.p(BK, M.RED, [[e[0] + 1, e[1] - 1.6 * s], [e[0] + 1, e[1] + 1.6 * s], [e[0] - 3.4 * s, e[1] + .6 * s]]);
    W.c(NL, S, -l, y, r, l * .8, y + .6 * s, r * .94, { tex: SCALE }); W.c(NL, A, -l * .8, y - r * .72, r * .34, l * .8, y - r * .62, r * .36, { over: [NL] }); bn(0); const N = [16 * s, y + 13 * s + w * .8]; W.line(NL, S, [[l * .8, y + 1 * s], [l + 2 * s, y + 6 * s], [N[0] - 2 * s, N[1] - 1 * s]], r * .7, 2.8 * s, { tex: SCALE }); for (let j = 0; j < 4; j++) W.p(BK, M.RED, [[l * .7 + j * 1.6 * s, y + (5.4 + j * 2.2) * s], [l * .7 + (j * 1.6 + 1.4) * s, y + (7.4 + j * 2.2) * s], [l * .7 + (j * 1.6 - 2) * s, y + (8.4 + j * 2.2) * s]]);
    KOPF.drache(W.at(N[0], N[1], 4, .98 * s), a, c); fluegel(-4 * s, 0); W.p(NL, M.TOP, [[-5 * s, 0], [5 * s, 0], [4 * s, -r], [-4 * s, -r]]); W.c(NL, M.TOP, -4.5 * s, -.4 * s, 1.6 * s, 4.5 * s, -.2 * s, 1.6 * s);
  },
  motorrad(W, c, a, s, h, J, q) {
    const R = Math.min(7.4 * s, h * .42), y = -h + R, x0 = -12.5 * s, x1 = 15.5 * s, t = a.mv ? -a.u * 720 : 0, rad = x => { W.e(NL, D, x, y, R, R); W.e(NL, M.GREY, x, y, R * .66, R * .66, 0, { add: -.3 }); W.e(NL, M.IRON, x, y, R * .5, R * .5); for (let j = 0; j < 3; j++) W.c(NL, M.WHITE, x, y, .35 * s, x + cos(t + j * 120 + 20) * R * .58, y + sin(t + j * 120 + 20) * R * .58, .35 * s); W.e(NL, D, x, y, R * .16, R * .16); };
    rad(x0); rad(x1); W.c(NL, M.GREY, x1, y, 1 * s, x1 - 4.6 * s, 3.4 * s, 1 * s); W.c(NL, M.IRON, x0, y, 1.1 * s, 1 * s, y + 1 * s, 1.3 * s); W.e(NL, M.GREY, 1.4 * s, y + 2.4 * s, 4.8 * s, 4 * s, 0, { tex: (u, v, x, yy) => Math.floor(yy * .9) % 2 ? .4 : -.4 }); W.c(NL, M.GREY, 0, y - 1.4 * s, 1.1 * s, x0 - 3 * s, y - 1 * s, 1.5 * s, { add: .4 });
    W.p(NL, A, [[x0 - 4.5 * s, -1 * s], [-5 * s, -.8 * s], [-4 * s, -4 * s], [x0 - 1 * s, -3.6 * s]]); W.c(NL, D, -7 * s, -.8 * s, 1.5 * s, 3 * s, -.8 * s, 1.5 * s); W.c(NL, A, 4.4 * s, -.4 * s, 2.8 * s, 9.6 * s, .8 * s, 2 * s); W.c(NL, M.WHITE, 5 * s, .8 * s, .5 * s, 8.6 * s, 1.6 * s, .4 * s, { over: [NL], add: .6 }); W.c(NL, A, x1 - 5.4 * s, y + R * 1.02, .9 * s, x1 + 4 * s, y + R * 1.05, .9 * s);
    const l = [x1 - 5.4 * s, 5.4 * s]; W.c(NL, M.IRON, x1 - 4.6 * s, 3 * s, .8 * s, l[0], l[1], .8 * s); W.c(NL, D, l[0] - 1.8 * s, l[1] + .6 * s, .9 * s, l[0] + .4 * s, l[1], .9 * s); W.e(NL, M.GREY, x1 - 2 * s, 2.6 * s, 2 * s, 2.2 * s); W.e(NL, M.FX, x1 - 1 * s, 2.6 * s, 1.3 * s, 1.7 * s, 0, { add: .8 });
    if (a.mv) for (let j = 0; j < 2; j++) { const z = (a.u * 2 + j / 2) % 1; W.e(Q, M.GREY, x0 - (5 + z * 7) * s, y - (1 - z * 3) * s, (1 + z) * s, (.9 + z) * s); }
  },
  mech(W, c, a, s, h, J, q, g) {
    const y = -h * .34, w = Math.sin(a.u * TAU), fuss = far => { const [z, up] = pace(a.u + (far ? .5 : 0)), x = far ? 3.4 * s : -3.4 * s, X = x + (a.mv ? z * 8 * s : a.air ? -3 * s : 0), Y = -h + 2 * s + (a.mv ? up * 4 * s : 0), p = far ? FL : NL; limb(W, p, M.IRON, x, y - 2 * s, X, Y, (h + y) * .56, (h + y) * .56, -1, 2.6 * s, 2.2 * s, 2 * s, far, { joint: A }); W.p(p, WP, [[X - 3.4 * s, Y + 1.8 * s], [X + 4 * s, Y + 1.8 * s], [X + 6 * s, Y - 1.8 * s], [X - 4 * s, Y - 1.8 * s]], { far }); };
    fuss(1); W.c(FL, M.IRON, 9 * s, 5 * s, 1.8 * s, 17 * s, 1 * s, 1.8 * s, { far: 1 }); W.c(BK, WP, -9 * s, -2 * s, 2.6 * s, -9 * s, 13 * s, 2.4 * s); W.c(BK, M.IRON, -12 * s, 6 * s, 1.6 * s, -12 * s, 14 * s, 1.6 * s); W.e(BK, D, -12 * s, 15 * s, 1.6 * s, .8 * s); W.p(NL, D, [[-8 * s, 4 * s], [9 * s, 4 * s], [9 * s, y], [-8 * s, y]]); fuss(0);
    J.vorn = () => { const Z = new Wx(g, [99, 99, 0, 0], J.P, 1, 0); Z.p(P.SKIRT, WP, [[-10 * s, 3.4 * s], [10.5 * s, 2 * s], [12 * s, y + 1 * s], [7 * s, y - 4 * s], [-7 * s, y - 4 * s], [-11 * s, y + 1 * s]]); Z.c(P.SKIRT, A, -10 * s, 2.6 * s, 1.1 * s, 10.6 * s, 1.4 * s, 1.1 * s); for (const x of [-6, 0, 6]) Z.d(P.SKIRT, D, x * s, y + 1 * s, 1.4 * s, 1.4 * s); Z.e(P.SKIRT, M.FX, 9.4 * s, y + 3 * s, 1.6 * s, 1.3 * s, 0, { add: .8 });
      const r = q.fx === 2 ? -1.6 * s : 0; Z.c(P.WEAPON, M.IRON, -2 * s, y + 2 * s, 2.8 * s, 6 * s, y - 1 * s + w * .5, 2.4 * s); Z.c(P.WEAPON, WP, 5 * s + r, y - 1.4 * s + w * .5, 2.9 * s, 15 * s + r, y - 1.4 * s + w * .5, 2.5 * s); Z.c(P.WEAPON, D, 15.4 * s + r, y - 1.4 * s + w * .5, 1.7 * s, 17 * s + r, y - 1.4 * s + w * .5, 1.7 * s); };
  }
};
F.REITE = { vor, sitz, tier };
if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);

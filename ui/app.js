/* Sprite Forge - Oberflaeche */
(() => {
'use strict';
const F = window.Forge, t = window.I18N.t, $ = id => document.getElementById(id);
let FW = 16, FH = 16; // Ausgabefeld
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); kids.forEach(k => e.append(k)); return e; };
const LABEL = { kind: 'Art', kopf: 'Kopf', unten: 'Unterkörper', sex: 'Geschlecht', size: 'Größe', build: 'Körperbau', brust: 'Brust', age: 'Alter', hair: 'Haare', face: 'Gesicht', hat: 'Kopfbedeckung', top: 'Oberteil', bottom: 'Unterteil', weapon: 'Waffe', wurf: 'Wurfobjekt', brille: 'Brille', schuh: 'Schuhe', hand: 'Hände', back: 'Rücken', auge: 'Augenfarbe', ohr: 'Ohren / Hörner', schweif: 'Schweif', schmuck: 'Hals und Schmuck', bein: 'Strümpfe' };
const C64MODES = { hires: F.MODES.hires, hdither: F.MODES.hdither, multi: F.MODES.multi, plus: 'C64 Multicolor+', bw: 'C64 Multicolor B/W' }, UIMODES = { bit: F.MODES.bit, dither: F.MODES.dither, color: F.MODES.color, color32: '32 Farben', color64: '64 Farben' };
const setMode = k => change(() => { const c = st.c, m = /^color/.test(k) ? 'color' : k === 'plus' || k === 'bw' ? 'multi' : k, d = +k.slice(5) || 16; c.mode = m; c.plus = k === 'plus' || k === 'bw'; c.bw = k === 'bw'; view.open = null; if (m !== 'color') return; if (c.palette === 'own' && c.ownPalette.length < d) { const o = c.ownPalette.slice(); for (const h of F.colorsOf({ ...c, depth: d, palette: 'auto' })) if (o.length < d && !o.includes(h)) o.push(h); while (o.length < d) o.push('#000000'); c.ownPalette = o; } c.depth = d; if (!F.palFor(c.palette, d)) c.palette = d > 16 || c.look !== 'comic' ? 'auto' : 'c64'; });
$('c64mode').onchange = e => { if (e.target.value) setMode(e.target.value); };
const CLABEL = { skin: 'Haut / Körper', hair: 'Haare', top: 'Oberteil', bottom: 'Unterteil', shoes: 'Schuhe', hat: 'Kopfbedeckung', accent: 'Akzent', weapon: 'Waffe' };
const CREATURE_COLORS = { schleim: ['skin', 'accent'], pilz: ['skin', 'hat', 'shoes'], spinne: ['skin', 'accent', 'shoes'], flieger: ['skin', 'accent', 'shoes'], auge: ['skin', 'accent'], wurm: ['skin', 'accent', 'hat'], krake: ['skin', 'accent'], minibot: ['skin', 'accent', 'shoes', 'weapon'], drohne: ['skin', 'accent', 'shoes', 'weapon'], geist: ['skin', 'accent'], schlange: ['skin', 'accent'], huhn: ['skin', 'accent'], vogel: ['skin', 'accent'], roehrenpflanze: ['skin', 'accent', 'hat', 'shoes'] };
const BGS = { dunkel: 'Dunkel', hell: 'Hell', karo: 'Karo', level: 'Test-Level' }, TOOLS = { pen: 'Stift', erase: 'Radierer', fill: 'Füllen', pick: 'Pipette' };
const fresh = () => ({ c: F.preset(F.PRESETS.find(p => p.name === 'Weltraumsoldat')), edits: {}, name: 'Weltraumsoldat', seed: 1987, locks: {}, group: 'alle' });
let st = fresh(), view = { row: 'walkR', f: 0, bg: 'dunkel', speed: 1, play: true, pg: 'SciFi', tool: 'pen', ink: 1, brush: 1, open: null };
let sec = { s_zufall: 1, s_vorlagen: 1, s_bewegungen: 1 }; // aufgeklappte Abschnitte links
let hist = [], fut = [], clip = null, sheetCv = document.createElement('canvas'), rows = [], lang = window.I18N.lang;
const canvas = cls => el('canvas', { width: FW, height: FH, className: cls || '' });

/* ---------- Verlauf und Zwischenstand ---------- */
const snap = () => JSON.stringify(st);
function change(fn, quiet) { hist.push(snap()); if (hist.length > 120) hist.shift(); fut = []; fn(); if (!quiet) refresh(); }
function step(from, to) { if (!from.length) return; to.push(snap()); st = JSON.parse(from.pop()); refresh(); }
let saveT; const autosave = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('sprite-forge', JSON.stringify({ st: { version: 9, ...st }, bg: view.bg, speed: view.speed, sec, lang: window.I18N.lang })); } catch (e) { /* ohne Zwischenspeicher weiter */ } }, 300); };
let toastT; const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3200); };

/* ---------- Bilder ---------- */
function toImage(g, w, h, layers) { const im = g.createImageData(w, h); for (const [px, cols] of layers) { const rgb = cols.map(F.hex2rgb); for (let i = 0; i < px.length; i++) if (px[i] >= 0) { const c = rgb[px[i]], o = i * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255; } } g.putImageData(im, 0, 0); }
// Vorschau: Schatten unten, Figur darauf
function drawSheet() {
  const f = F.field(st.c), sh = F.sheet(st.c, st.edits), l = [[sh.data, sh.colors]]; FW = f.w; FH = f.h;
  if (F.hasShadow(st.c)) { const q = F.sheet(st.c, st.edits, true); l.unshift([q.data, q.colors]); }
  sheetCv.width = sh.w; sheetCv.height = sh.h; toImage(sheetCv.getContext('2d'), sh.w, sh.h, l);
}
const blit = (cv, r, f) => { if (cv.width !== FW || cv.height !== FH) { cv.width = FW; cv.height = FH; } const g = cv.getContext('2d'); g.clearRect(0, 0, FW, FH); g.drawImage(sheetCv, f * FW, r * FH, FW, FH, 0, 0, FW, FH); };

/* ---------- Bausteine ---------- */
function seg(box, items, cur, pick) { box.querySelectorAll('button').forEach(b => b.remove()); for (const k in items) { const b = el('button', { textContent: t(items[k]), title: t(items[k]), onclick: () => pick(k) }); b.setAttribute('aria-pressed', String(k) === String(cur)); box.append(b); } }
const LOCK = ['<svg viewBox="0 0 16 16"><path d="M3.5 7.5h9v6h-9zM5.5 7.500V5a2.500 2.500 0 0 1 4.800-1"/></svg>', '<svg viewBox="0 0 16 16"><path d="M3.500 7.500h9v6h-9zM5.500 7.500V5a2.500 2.500 0 0 1 5 0v2.500"/></svg>'];
function lock(key, name) { const on = !!st.locks[key], b = el('button', { className: 'lock', title: t(on ? 'Wird beim Würfeln behalten' : 'Beim Würfeln behalten'), innerHTML: LOCK[+on], onclick: () => change(() => { on ? delete st.locks[key] : st.locks[key] = true; }) }); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', name + ': ' + t('festhalten')); return b; }
const dropEdits = () => { const had = Object.keys(st.edits).length; st.edits = {}; return had; };
const uses = k => {
  const kd = st.c.kind; if (['kind', 'size', 'face'].includes(k)) return true; if (k === 'brust') return F.hasBust(st.c); if (k === 'kopf' || k === 'unten') return !F.isCreature(kd); if (!F.isCreature(kd) && (st.c.kopf !== 'normal' && ['hair', 'brille', 'ohr'].includes(k) || F.MISCH.LEER.includes(st.c.unten) && ['bottom', 'schuh', 'bein', 'schweif'].includes(k))) return false; if (F.isCreature(kd)) return kd === 'minibot' && k === 'weapon' || k === 'wurf' || k === 'auge' && !['roboter'].includes(kd) && st.c.look !== 'real';
  if (k === 'brille') return F.GLASS_KINDS.includes(kd); if (k === 'hair') return ['mensch', 'goblin', 'monster', 'tier'].includes(kd); if (k === 'age' || k === 'auge') return kd === 'mensch' || k === 'auge' && kd === 'goblin'; if (kd === 'roboter' && ['ohr', 'schweif', 'bein'].includes(k)) return false; return true;
};

const setLook = k => change(() => { st.c.look = k; if (k !== 'comic' && st.c.palette === 'c64') st.c.palette = 'auto'; if (k === 'comic' && st.c.palette === 'auto' && F.depthOf(st.c) === 16) st.c.palette = 'c64'; if (k !== 'real') st.c.outline = true; });
// Muendungsfeuer: steht direkt unter der Waffe, gesperrt bei Waffen, die nicht feuern
function flashRow(box) {
  const can = F.fires(st.c), q = el('input', { type: 'checkbox', id: 'blitz', checked: F.hasFlash(st.c), disabled: !can, onchange: () => change(() => { st.c.blitz = q.checked; }) });
  box.append(el('div', { className: 'opt' }, el('span', { textContent: t('Mündungsfeuer') }), el('label', { className: 'check' }, q, t(can ? 'beim Schießen zeigen' : 'braucht diese Waffe nicht')), ''));
}
const TEILE = { koerper: ['kind', 'sex', 'size', 'build', 'brust', 'age', 'unten', 'schweif'], kopf: ['kopf', 'face', 'hair', 'auge', 'ohr', 'brille', 'hat', 'schmuck'], kleidung: ['top', 'bottom', 'bein', 'schuh', 'hand'], waffe: ['weapon', 'wurf', 'back'] };
const info = (id, txt) => { const q = $('s_' + id).querySelector('em'); q.textContent = txt; q.title = txt; };
function figure() {
  const c = st.c;
  for (const teil in TEILE) {
    const box = $('f_' + teil), kurz = []; box.replaceChildren();
    for (const k of TEILE[teil]) {
      if (!uses(k)) continue; const list = k === 'face' ? F.facesOf(c.kind) : F.OPT[k], name = t(k === 'face' && F.FALLEN.includes(c.kind) ? 'Bauart' : LABEL[k]), s = el('select', { ariaLabel: name });
      for (const o in list) s.append(el('option', { value: o, textContent: t(list[o]) })); s.value = c[k]; if (!['keine', 'keiner', 'normal'].includes(c[k])) kurz.push(t(list[c[k]]));
      s.onchange = () => change(() => {
        st.c[k] = s.value;
        if (k === 'kind') { if (dropEdits()) toast(t('Handarbeit entfernt. Rückgängig holt sie zurück.')); if (!F.facesOf(s.value)[st.c.face]) st.c.face = Object.keys(F.facesOf(s.value))[0]; }
        if (k === 'age' && s.value === 'alt') st.c.colors.hair = '#b2b2b2';
      });
      box.append(el('div', { className: 'opt' }, el('span', { textContent: name }), s, lock(k, name))); if (k === 'weapon') flashRow(box);
    }
    if (teil === 'koerper' && (F.isCreature(c.kind) || c.kind === 'roboter')) { const Z = { 0: 'Heil', 1: 'Beschädigt', 2: 'Fast zerstört' }, s = el('select', { ariaLabel: t('Zustand'), id: 'zustand', onchange: () => change(() => { st.c.schaden = +s.value; }) }); for (const k in Z) s.append(el('option', { value: k, textContent: t(Z[k]) })); s.value = c.schaden || 0; box.append(el('div', { className: 'opt' }, el('span', { textContent: t('Zustand') }), s, '')); if (c.schaden) kurz.push(t(Z[c.schaden])); }
    if (teil === 'waffe') {
      if (!uses('weapon')) flashRow(box);
      if (uses('hair') || uses('back')) { const g = el('div', { className: 'seg small' }); g.style.gridColumn = '2 / -1'; g.style.flexWrap = 'wrap'; seg(g, { ruecken: 'über den Rücken', boden: 'nach unten' }, c.fall, v => change(() => { st.c.fall = v; })); box.append(el('div', { className: 'opt' }, el('span', { textContent: t('Haare und Umhang beim Krabbeln') }), g)); }
    }
    if (teil === 'kleidung') { const d = F.dress(c); if (['top', 'bottom', 'bein'].some(k => d[k] !== c[k])) box.append(el('p', { className: 'hint', textContent: t('Knappe Kleidung gibt es nur an erwachsenen Figuren in Größe Mittel oder Groß, hier wird die geschlossene Variante gezeichnet.') })); }
    $('s_' + teil).hidden = !box.children.length; info(teil, kurz.join(', '));
  }
}
// Bewegungen: ganze Gruppen an- und abschalten
const GRUPPE = { extras: 'Gehen, Treffer, Fallen, Nahkampf, Werfen', aim: 'Zielen in alle Richtungen', fight: 'Kampf', ...F.GRUPPEN, objects: 'Geschoss, Wurfobjekt' }, KOPFZEILE = { ...Object.fromEntries(Object.entries(F.STIMMUNG).map(([k, v]) => [k, v[0]])), extras: 'Gehen, Treffer, Nahkampf', aim: 'Zielen' };
const gruppeVon = r => r.gs || r.neu || (r.aim ? 'aim' : r.fight ? 'fight' : r.obj ? 'objects' : r.extra ? 'extras' : '');
function moves() {
  const c = st.c, box = $('moves'), n = g => F.ROWS.filter(r => !r.fx && gruppeVon(r) === g && F.passt(c, r.base)).length, an = Object.keys(GRUPPE).filter(g => c[g] && n(g)).length;
  const zeile = (id, txt, z, on, fn) => { const q = el('input', { type: 'checkbox', id, checked: on, disabled: !fn || !z, onchange: () => change(() => fn(q.checked)) }); return el('label', { className: 'mv' + (z ? '' : ' off'), title: z ? '' : t('Passt nicht zu dieser Figur') }, q, el('span', { textContent: t(txt) }), el('small', { textContent: z })); };
  const alle = v => change(() => { for (const g in GRUPPE) if (!v || n(g)) st.c[g] = v; });
  box.replaceChildren(el('div', { className: 'mvb' }, el('button', { textContent: t('Alle an'), id: 'mvall', onclick: () => alle(true) }), el('button', { textContent: t('Nur Grundbewegungen'), id: 'mvnone', onclick: () => alle(false) })), zeile('mvgrund', 'Grundbewegungen', n(''), true, null), ...Object.keys(GRUPPE).map(g => zeile(g, GRUPPE[g], n(g), !!c[g] && !!n(g), v => { st.c[g] = v; })));
  const k = el('input', { type: 'checkbox', id: 'kulisse', checked: c.kulisse !== false, onchange: () => change(() => { st.c.kulisse = k.checked; }) }); box.append(el('label', { className: 'mv', style: 'margin-top:6px' }, k, el('span', { textContent: t('Kulisse mitzeichnen (Wand, Seil, Kiste, Tür …)') })));
  info('bewegungen', `${rows.length} ${t('Reihen')}`);
}
// Team: vier Gegner aus der aktuellen Figur
let teamKey = '';
function teamUI(jetzt) {
  if (!$('s_team').open && !jetzt || st.c.sheet === 'fx') { teamKey = ''; return; } const key = JSON.stringify([st.c, window.I18N.lang]); if (key === teamKey) return; teamKey = key; const box = $('team'), row = F.ROWS.find(x => x.id === (F.passt(st.c, 'walk') ? 'walkR' : 'idleR'));
  const four = el('div', { className: 'four' }, ...F.team(st.c).map(m => { const fd = F.field(m.c), cv = el('canvas', { width: fd.w, height: fd.h }); toImage(cv.getContext('2d'), fd.w, fd.h, [[F.frame(m.c, row, 1), F.outColors(m.c)]]); return el('button', { onclick: () => { let had; change(() => { had = dropEdits(); st.c = m.c; st.name = `${st.name} ${t(m.name)}`.slice(0, 40); }); toast(t(m.name) + ': ' + t('übernommen. Rückgängig holt die vorige Figur zurück.')); } }, cv, t(m.name)); }));
  box.replaceChildren(four, el('button', { id: 'teamzip', className: 'hot', textContent: t('Alle 4 als ZIP'), onclick: guard(async () => {
    const alt = st, l = []; try { for (const m of F.team(alt.c)) { st = { ...alt, c: m.c, edits: {}, name: `${alt.name} ${t(m.name)}` }; l.push(await make.png()); if (kinds().includes('asm')) l.push(await make.bin(), await make.asm()); l.push(await make.project()); } } finally { st = alt; } await saveFile(`${safe(alt.name)}_${t('team')}.zip`, F.zip(l), 'application/zip');
  }) }), el('p', { className: 'hint', textContent: t(F.isCreature(st.c.kind) ? 'Tiere, Monster und Geschütze unterscheiden sich in Größe und Farbe. Handarbeit wird nicht übernommen.' : 'Späher ist schmal und klein, Schwergewicht breit mit Helm, der Anführer trägt Krone und Umhang. Handarbeit wird nicht übernommen.') }));
}
function swatches(colors, cur, pick, names) { const p = el('div', { className: 'pal' }); colors.forEach((h, i) => { const b = el('button', { title: names ? names[i] : h, onclick: () => pick(i) }); b.setAttribute('aria-label', names ? names[i] : h); b.style.background = h; b.setAttribute('aria-pressed', i === cur); p.append(b); }); return p; }
function colorRow(key, label, hex, right) { const s = el('span', { className: 'sw' }); s.style.background = hex; const b = el('button', { className: 'swbtn', onclick: () => { view.open = view.open === key ? null : key; colorsUI(); } }, s, t('ändern')); b.setAttribute('aria-expanded', view.open === key); b.setAttribute('aria-label', label + ': ' + t('ändern')); return el('div', { className: 'opt' }, el('span', { textContent: label }), b, right || ''); }
function colorsUI() {
  const fx = st.c.sheet === 'fx', c = st.c, box = $('colors'), c64 = F.PALETTES.c64.colors, NAMES = F.C64_NAMES.map(t); box.replaceChildren();
  if (F.canShadow(c)) shadowUI(box);
  if (c.mode === 'hires' || c.mode === 'hdither') { box.append(el('p', { className: 'hint', textContent: t('Farbe der Figur, Hintergrund durchsichtig:') }), swatches(c64, c.hiresColor, i => change(() => { c.hiresColor = i; }), NAMES)); if (c.mode === 'hires' || fx) return; }
  if (F.istBw(c)) { // Schwarz und Weiss, beide Farben lassen sich aendern
    [['Schwarz (MC1)', 0], ['Weiß (Spritefarbe)', 1]].forEach(([n, s]) => { box.append(colorRow('mc' + s, t(n), c64[c.bwc[s]])); if (view.open === 'mc' + s) box.append(swatches(c64, c.bwc[s], i => change(() => { c.bwc = c.bwc.slice(); c.bwc[s] = i; }), NAMES)); });
    if (c.bwc[0] !== 0 || c.bwc[1] !== 1) box.append(el('p', { className: 'hint' }, el('button', { className: 'link', id: 'bwback', textContent: t('Zurück auf Schwarz und Weiß'), onclick: () => change(() => { c.bwc = [0, 1]; }) })));
    const q = el('input', { type: 'checkbox', id: 'plusrand', checked: c.plusRand !== false, onchange: () => change(() => { c.plusRand = q.checked; }) }); box.append(el('label', { className: 'check' }, q, t('Schwarzer Rahmen')));
    if (fx) return; box.append(el('p', { className: 'hint', textContent: t('Welches Teil wird schwarz, welches weiß?') })); const sl = F.PLUS.slots(c);
    colorKeys().forEach(k => { const g = el('div', { className: 'seg tri' }); seg(g, { 0: 'Schwarz', 1: 'Weiß' }, sl[F.COLOR_KEYS.indexOf(k) + 1], v => change(() => { c.bwMap = { ...c.bwMap, [k]: +v }; })); box.append(el('div', { className: 'opt' }, el('span', { textContent: t(CLABEL[k]) }), g)); }); return;
  }
  if (c.mode === 'multi') {
    const mc = F.mcColors(c), names = ['MC1 (dunkel)', 'Spritefarbe', 'MC2 (hell)'].map(t);
    names.forEach((n, s) => { box.append(colorRow('mc' + s, n, c64[mc[s]])); if (view.open === 'mc' + s) box.append(swatches(c64, mc[s], i => change(() => { c.mc = mc.slice(); c.mc[s] = i; c.mcAuto = false; }), NAMES)); });
    const a = el('input', { type: 'checkbox', checked: c.mcAuto, onchange: () => change(() => { c.mc = mc.slice(); c.mcAuto = a.checked; }) }); box.append(el('label', { className: 'check' }, a, t('Farben automatisch aus der Figur'))); if (c.plus && F.bigC64(c) && !fx) { const q = el('input', { type: 'checkbox', id: 'plusrand', checked: c.plusRand !== false, onchange: () => change(() => { c.plusRand = q.checked; }) }); box.append(el('label', { className: 'check' }, q, t('Dunkler Umriss'))); }
    if (fx) return;
    box.append(el('p', { className: 'hint', textContent: t('Welches Teil bekommt welche der drei Farben?') })); const sl = c.sheet !== 'fx' ? F.PLUS.slots(c) : F.mcSlots(c);
    colorKeys().forEach(k => { const i = F.COLOR_KEYS.indexOf(k) + 1, g = el('div', { className: 'seg tri' }); seg(g, F.MC_ROLES, sl[i], v => change(() => { c.mcMap = { ...c.mcMap, [k]: +v }; })); box.append(el('div', { className: 'opt' }, el('span', { textContent: t(CLABEL[k]) }), g)); }); return;
  }
  if (c.mode === 'color') { fixUI(box);
    const p = el('select', { ariaLabel: t('Palette') }); for (const k in F.PALETTES) if (F.palFor(k, F.depthOf(c))) p.append(el('option', { value: k, textContent: t(fx && k === 'auto' ? 'Passend zu Explosionen' : F.PALETTES[k].name) })); p.value = c.palette;
    p.onchange = () => change(() => { if (p.value === 'own' && c.palette !== 'own') c.ownPalette = F.colorsOf(c).slice(); c.palette = p.value; });
    const g = el('div', { className: 'seg small' }); seg(g, { 8: '8-Bit', 16: '16-Bit' }, c.style, v => change(() => { c.style = v; }));
    const o = el('input', { type: 'checkbox', checked: c.outline, onchange: () => change(() => { c.outline = o.checked; }) });
    box.append(c.fix ? '' : el('div', { className: 'opt' }, el('span', { textContent: t('Palette') }), p, ''), el('div', { className: 'opt' }, el('span', { textContent: t('Stil') }), g, ''), el('div', { className: 'opt' }, el('span', { textContent: t('Umriss') }), el('label', { className: 'check' }, o, t('schwarz')), ''));
    if (c.palette === 'own' && !c.fix) { const w = el('div', { className: 'pal' }); c.ownPalette.forEach((h, i) => { const q = el('input', { type: 'color', value: (c.tausch || {})[h.toLowerCase()] || h, ariaLabel: t('Farbe') + ' ' + i }); q.onchange = () => change(() => { if (c.tausch) delete c.tausch[h.toLowerCase()]; c.ownPalette[i] = q.value; }); w.append(q); }); box.append(w); }
  } else box.append(el('p', { className: 'hint', textContent: t(fx ? 'Weiß auf schwarz, heiße Stellen sind heller.' : c.mode === 'bit' ? 'Weiß auf schwarz, die Farben der Figur spielen hier keine Rolle.' : 'Die Helligkeit der Farben bestimmt die Rasterung.') }));
  if (c.mode === 'bit' || fx) return;
  const cols = F.isC64(c) ? c64 : F.colorsOf(c), zeig = F.isC64(c) || c.mode !== 'color' ? cols : F.outColors(c);
  colorKeys().forEach(k => { const i = F.match(c.colors[k], cols, null, k === 'skin'); box.append(colorRow(k, t(CLABEL[k]), zeig[i], lock('c_' + k, t('Farbe') + ' ' + t(CLABEL[k])))); if (view.open === k) box.append(swatches(zeig, i, n => change(() => { c.colors[k] = cols[n]; }), c.palette === 'c64' && !c.fix && F.depthOf(c) === 16 || F.isC64(c) ? NAMES : null)); });
}
// Feste Palette: bleibt bei Vorlagen, Zufall und Stilwechsel eingeschaltet
function fixUI(box) {
  const c = st.c, d = F.depthOf(c), q = el('input', { type: 'checkbox', checked: c.fix, onchange: () => change(() => { c.fix = q.checked; view.open = null; }) }), w = el('div', { className: 'shade' }, el('label', { className: 'check' }, q, t('Feste Palette für alle Figuren'))); box.append(w); if (!c.fix) return;
  const L = F.FIXPAL[d], cur = F.fixedPal(c), go = id => change(() => { c.fixed = { ...c.fixed, [d]: id }; view.open = null; }), step = n => go(L[(L.indexOf(cur) + n + L.length) % L.length].id), s = el('select', { ariaLabel: t('Feste Palette'), onchange: () => go(s.value) });
  for (const k in F.FIXGROUPS) { const o = el('optgroup', { label: t(F.FIXGROUPS[k]) }); L.filter(p => p.group === k).forEach(p => o.append(el('option', { value: p.id, textContent: p.name }))); if (o.children.length) s.append(o); } s.value = cur.id;
  const b = (n, txt, l) => { const x = el('button', { textContent: txt, title: t(l), onclick: () => step(n) }); x.setAttribute('aria-label', t(l)); return x; }, strip = el('div', { className: 'strip' }); cur.colors.forEach(h => { const i = el('i', { title: h }); i.style.background = h; strip.append(i); });
  w.append(el('div', { className: 'fixrow' }, b(-1, '◀', 'Vorige Palette'), s, b(1, '▶', 'Nächste Palette')), strip, el('p', { className: 'hint' }, `${L.indexOf(cur) + 1} / ${L.length} · ${cur.author ? t('von') + ' ' + cur.author + ' · ' : ''}`, el('a', { href: cur.url, target: '_blank', rel: 'noopener', textContent: 'Lospec' })));
}
function shadowUI(box) {
  const c = st.c, tick = (key, label) => { const q = el('input', { type: 'checkbox', checked: c[key], onchange: () => change(() => { c[key] = q.checked; }) }); return el('label', { className: 'check' }, q, t(label)); };
  const d = el('div', { className: 'shade' }, tick('shadow', 'Gefüllter Schatten hinter der Figur')); box.append(d); if (!c.shadow) return;
  d.append(tick('rim', 'Mit Rand (1 Pixel größer)'));
  if (F.isC64(c)) { d.append(colorRow('shadow', t('Schatten'), F.PALETTES.c64.colors[c.shadowColor])); if (view.open === 'shadow') d.append(swatches(F.PALETTES.c64.colors, c.shadowColor, i => change(() => { c.shadowColor = i; }), F.C64_NAMES.map(t))); }
}
const colorKeys = () => CREATURE_COLORS[st.c.kind] || (F.isCreature(st.c.kind) ? ['skin', 'accent', 'shoes'] : F.COLOR_KEYS).filter(k => F.isCreature(st.c.kind) || (k !== 'hair' || uses('hair')) && (k !== 'hat' || st.c.hat !== 'keine') && (k !== 'weapon' || st.c.weapon !== 'keine' || st.c.kind === 'roboter'));

let thumbKey = '';
function thumbs() {
  if (!$('s_vorlagen').open) { info('vorlagen', t(view.pg)); return; }
  const gs = ['Alle', ...new Set(F.PRESETS.map(p => p.group))], c0 = st.c, q = $('find').value.trim().toLowerCase();
  const key = JSON.stringify([view.pg, q, window.I18N.lang, c0.mode, c0.plus, c0.bw, c0.bw && [c0.bwc, c0.bwMap, c0.mcDither], c0.plusRand, c0.depth, c0.look, c0.palette, c0.fix && F.colorsOf(c0), c0.style, c0.outline, c0.shadow, c0.rim, c0.shadowColor, c0.hiresColor, c0.palette === 'own' && c0.ownPalette]); if (key === thumbKey) return; thumbKey = key;
  $('groups').replaceChildren(...gs.map(g => el('option', { value: g, textContent: `${t(g)} (${g === 'Alle' ? F.PRESETS.length : F.PRESETS.filter(p => p.group === g).length})` }))); $('groups').value = view.pg; info('vorlagen', t(view.pg));
  const list = F.PRESETS.filter(p => q ? [p.name, t(p.name), t(p.group)].some(x => x.toLowerCase().includes(q)) : view.pg === 'Alle' || p.group === view.pg), row = F.ROWS.find(x => x.id === 'idleR');
  $('thumbs').replaceChildren(...list.map(p => {
    const c = F.preset(p, { ...c0, phases: 8, sheet: 'figur', spr: 1, res: c0.look !== 'comic' && !F.isC64(c0) ? 48 : 16 }), fd = F.field(c), cv = el('canvas', { width: fd.w, height: fd.h }), l = [[F.frame(c, row, 2), F.outColors(c)]]; if (F.hasShadow(c)) l.unshift([F.shadow(c, row, 2), [F.shadowColor(c)]]); toImage(cv.getContext('2d'), fd.w, fd.h, l);
    return el('button', { onclick: () => { let had, boss; change(() => { had = dropEdits(); st.c = F.preset(p, st.c); st.name = t(p.name); boss = F.BOSSE.includes(st.c.kind) && F.isC64(st.c) && st.c.spr !== 4; if (boss) st.c.spr = 4; }); if (boss) toast(t('Endgegner brauchen Platz: Figur auf bis zu 4 Sprites gestellt.')); if (had) toast(t('Handarbeit entfernt. Rückgängig holt sie zurück.')); } }, cv, t(p.name));
  })); if (!list.length) $('thumbs').append(el('p', { className: 'hint', textContent: t('Nichts gefunden') }));
}

/* ---------- Animationen ---------- */
let cards = [];
function grid() {
  rows = F.rowsFor(st.c); if (!rows.some(r => r.id === view.row)) view.row = (rows.find(r => r.id === 'walkR') || rows.find(r => r.id === 'idleR') || rows[0]).id; if (view.f >= st.c.phases) view.f = 0;
  if (cards.length !== rows.length || cards.some((q, i) => q.r.id !== rows[i].id) || lang !== window.I18N.lang) { lang = window.I18N.lang; cards = rows.map(r => { const cv = canvas(), b = el('button', { className: 'card', onclick: () => { view.row = r.id; select(); } }, el('span', {}, cv), t(r.name)); return { b, cv, r, last: -2 }; }); const l = [], viele = new Set(rows.map(gruppeVon)).size > 1; let g0 = null; for (const q of cards) { const g = gruppeVon(q.r); if (viele && g !== g0) l.push(el('h3', { textContent: t(g ? KOPFZEILE[g] || GRUPPE[g] : 'Grundbewegungen') })); g0 = g; l.push(q.b); } $('grid').replaceChildren(...l); }
  cards.forEach(c => { c.last = -2; c.cv.parentNode.className = 'bg-' + view.bg; }); $('sheetinfo').textContent = `PNG: ${st.c.phases * FW} x ${rows.length * FH} ${t('Pixel')}, ${rows.length} ${t('Reihen mit je')} ${st.c.phases} ${lang === 'en' ? 'phases' : 'Phasen'}, ${t('je Bild')} ${FW} x ${FH}`; $('stage').dataset.res = F.isC64(st.c) && !F.bigC64(st.c) ? 'c64' : FW; document.querySelector('main').classList.toggle('big', FW >= 32);
}
let clock = 0, lastT = 0;
function tick(t) {
  const dt = Math.min(.1, (t - lastT) / 1000 || 0); lastT = t; if (view.play) clock += dt * view.speed;
  const n = st.c.phases; cards.forEach((c, ri) => { const B = F.BASE[c.r.base], cyc = .8 / B.fps, pos = clock / cyc, o = F.playOf(c.r.base, n), m = o.length; let f; if (B.once) f = o[Math.min(m - 1, Math.floor(pos % 1.6 * m))]; else f = o[Math.floor(pos * m) % m]; if (c.r.fx && pos % 1.6 >= 1) f = -1; if (f !== c.last) { c.last = f; f < 0 ? c.cv.getContext('2d').clearRect(0, 0, FW, FH) : blit(c.cv, ri, f); } });
  requestAnimationFrame(tick);
}

/* ---------- Pixel-Editor ---------- */
const curRow = () => rows.find(r => r.id === view.row), rowIdx = () => rows.findIndex(r => r.id === view.row);
const mono = () => F.isMono(st.c), blank = () => mono() ? 0 : -1;
// Gewaehlte Zeichenfarbe aendern: gilt fuer alle Bilder. C64: eine der 16 Farben, sonst frei
const rolle = i => F.istBw(st.c) ? ['MC1', 'Sprite'][i] : F.MC_ROLES[i];
function inkEdit() {
  const c = st.c, box = $('inkedit'), i = view.ink; box.replaceChildren(); if (mono() || i < 0) return; const cur = F.outColors(c)[i], c64 = F.PALETTES.c64.colors;
  if (F.isC64(c)) {
    const multi = c.mode === 'multi', NAMES = F.C64_NAMES.map(t), n = multi ? F.mcColors(c)[i] : c.hiresColor, b = el('button', { id: 'inkbtn', textContent: t(view.farbe ? 'Auswahl schließen' : 'Farbe ändern'), onclick: () => { view.farbe = !view.farbe; select(); } }), sw = el('span', { className: 'sw' }); sw.style.background = cur; b.setAttribute('aria-expanded', !!view.farbe);
    box.append(el('div', { className: 'row' }, sw, el('span', { className: 'grow', textContent: (multi ? rolle(i) + ': ' : '') + NAMES[n] }), b));
    if (view.farbe) box.append(swatches(c64, n, k => change(() => { if (F.istBw(st.c)) { st.c.bwc = st.c.bwc.slice(); st.c.bwc[i] = k; } else if (multi) { st.c.mc = F.mcColors(st.c).slice(); st.c.mc[i] = k; st.c.mcAuto = false; } else st.c.hiresColor = k; }), NAMES));
    if (multi && !c.mcAuto && !F.istBw(c)) box.append(el('p', { className: 'hint' }, el('button', { className: 'link', id: 'inkback', textContent: t('Farben wieder automatisch wählen'), onclick: () => change(() => { st.c.mcAuto = true; }) }))); return;
  }
  const alt = F.colorsOf(c)[i].toLowerCase(), q = el('input', { type: 'color', value: cur, id: 'inkcolor', ariaLabel: t('Farbe ändern') }); q.onchange = () => { const v = q.value.toLowerCase(); change(() => { const z = { ...st.c.tausch }; if (v === alt) delete z[alt]; else z[alt] = v; st.c.tausch = z; }); };
  const row = el('div', { className: 'row' }, el('span', { textContent: t('Farbe ändern') }), q, el('span', { className: 'grow', textContent: cur.toUpperCase() })), z = c.tausch || {}, n = F.colorsOf(c).filter(h => z[h.toLowerCase()]).length; if (z[alt]) row.append(el('button', { id: 'inkback', textContent: t('Zurück'), title: t('Ursprüngliche Farbe wiederherstellen'), onclick: () => change(() => { const y = { ...st.c.tausch }; delete y[alt]; st.c.tausch = y; }) })); box.append(row);
  if (n) box.append(el('p', { className: 'hint' }, el('button', { className: 'link', textContent: t('Alle geänderten Farben zurücksetzen'), onclick: () => change(() => { st.c.tausch = {}; }) }))); if (n && c.fix) box.append(el('p', { className: 'hint', textContent: t('Geänderte Farben weichen von der festen Palette ab.') }));
}
function select() {
  cards.forEach(c => c.b.setAttribute('aria-pressed', c.r.id === view.row)); const ri = rowIdx(), n = st.c.phases;
  $('edtitle').textContent = t('Pixel-Editor') + ': ' + t(curRow().name);
  $('strip').replaceChildren(...Array.from({ length: n }, (_, f) => { const cv = canvas('bg-' + view.bg); blit(cv, ri, f); const b = el('button', { title: t('Phase') + ' ' + (f + 1), onclick: () => { view.f = f; select(); } }, cv); b.setAttribute('aria-pressed', f === view.f); b.setAttribute('aria-label', t('Phase') + ' ' + (f + 1)); return b; }));
  $('pad').className = 'bg-' + view.bg; blit($('ed'), ri, view.f); $('mesh').style.backgroundSize = `${100 / FW * (st.c.mode === 'multi' ? 2 : 1)}% ${100 / FH}%`; $('pad').style.aspectRatio = `${FW} / ${FH}`;
  { const b = F.boxOf(st.c, curRow(), view.f), q = $('sprbox'); q.hidden = !b; if (b) { Object.assign(q.style, { left: b.x / FW * 100 + '%', top: b.y / FH * 100 + '%', width: b.n * 24 / FW * 100 + '%', height: b.r * 21 / FH * 100 + '%' }); q.className = 'n' + b.n + ' r' + b.r; } }
  const cols = F.outColors(st.c); if (view.ink >= cols.length) view.ink = cols.length - 1; if (mono() && view.ink < 0) view.ink = 1;
  const inks = []; if (!mono()) inks.push([-1, null, t('Durchsichtig')]); cols.forEach((h, i) => inks.push([i, h, st.c.mode === 'multi' ? rolle(i) : h]));
  $('inks').replaceChildren(...inks.map(([i, h, n]) => { const b = el('button', { title: n, className: h ? '' : 'none', onclick: e => { const zwei = e.detail > 1 && i >= 0; view.ink = i; if (view.tool === 'erase' || view.tool === 'pick') view.tool = 'pen'; if (zwei) view.farbe = true; select(); if (zwei) $('inkedit').querySelector('input[type=color]')?.click(); } }); b.setAttribute('aria-label', n); if (h) b.style.background = h; b.setAttribute('aria-pressed', i === view.ink); return b; }));
  inkEdit();
  $('brush').hidden = FW < 32; seg($('brush'), { 1: '1', 2: '2', 3: '3', 4: '4' }, view.brush, k => { view.brush = +k; select(); });
  seg($('tools'), TOOLS, view.tool, k => { view.tool = k; select(); });
  $('paste').disabled = !clip || clip.mode !== st.c.mode || clip.fw !== FW; $('reset').disabled = !st.edits[F.editKey(st.c, view.row, view.f)]; $('resetall').disabled = !Object.keys(st.edits).length;
  $('edhint').textContent = t(F.bigC64(st.c) ? 'Der Rahmen zeigt die Sprites, außerhalb lässt sich nicht malen.' : st.c.mode === 'multi' ? 'Multicolor: Jeder Bildpunkt ist zwei Pixel breit.' : F.hasShadow(st.c) ? 'Der Schatten passt sich deiner Zeichnung an.' : 'Rechte Maustaste löscht.');
}
// Zielframes: aktueller Frame und, wenn gewuenscht, sein Gegenstueck
function targets() {
  const r = view.row, d = r.slice(-1), b = r.slice(0, -1), l = [[r, view.f, false]];
  if ($('both').checked && (d === 'L' || d === 'R')) l.push([b + (d === 'L' ? 'R' : 'L'), view.f, true]); return l;
}
function put(list, v) { // list: [x,y], v: Farbnummer oder Funktion
  const fat = st.c.mode === 'multi';
  for (const [r, f, flip] of targets()) { const k = F.editKey(st.c, r, f), e = st.edits[k] || (st.edits[k] = {}); for (const [x, y, w] of list) for (let q = 0; q < (fat ? 2 : 1); q++) { const X = (fat ? x & ~1 : x) + q; e[y * FW + (flip ? FW - 1 - X : X)] = w === undefined ? v : w; } }
}
const now = () => { const p = F.frame(st.c, curRow(), view.f, st.edits); return mono() ? p.map(v => Math.max(0, v)) : p; };
function flood(x, y, v) { const p = now(), from = p[y * FW + x], seen = new Set(), out = [], q = [[x, y]]; while (q.length) { const [a, b] = q.pop(), i = b * FW + a; if (a < 0 || b < 0 || a >= FW || b >= FH || seen.has(i) || p[i] !== from) continue; seen.add(i); out.push([a, b]); q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } put(out, v); }
const fat = list => { const n = FW < 32 ? 1 : view.brush, o = Math.floor((n - 1) / 2), seen = new Set(), out = []; if (n === 1) return list; for (const [x, y] of list) for (let a = 0; a < n; a++) for (let q = 0; q < n; q++) { const X = x + q - o, Y = y + a - o, k = Y * FW + X; if (X >= 0 && Y >= 0 && X < FW && Y < FH && !seen.has(k)) { seen.add(k); out.push([X, Y]); } } return out; };
let drag = null;
const at = e => { const r = $('pad').getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * FW), Math.floor((e.clientY - r.top) / r.height * FH)]; };
const inside = ([x, y]) => x >= 0 && y >= 0 && x < FW && y < FH;
function live() { drawSheet(); cards.forEach(c => { c.last = -2; }); blit($('ed'), rowIdx(), view.f); }
$('pad').onpointerdown = e => {
  const p = at(e); if (!inside(p)) return; e.preventDefault(); const right = e.button === 2;
  if (view.tool === 'pick' && !right) { const v = now()[p[1] * FW + p[0]]; view.ink = v; view.tool = 'pen'; select(); return; }
  const v = right || view.tool === 'erase' ? blank() : view.ink;
  if (view.tool === 'fill' && !right) { change(() => flood(p[0], p[1], v)); return; }
  $('pad').setPointerCapture(e.pointerId); change(() => put(fat([p]), v), true); drag = { p, v }; live();
};
$('pad').onpointermove = e => { if (!drag) return; const p = at(e), n = Math.max(Math.abs(p[0] - drag.p[0]), Math.abs(p[1] - drag.p[1])), l = []; if (!n) return; for (let i = 1; i <= n; i++) l.push([Math.round(drag.p[0] + (p[0] - drag.p[0]) * i / n), Math.round(drag.p[1] + (p[1] - drag.p[1]) * i / n)]); put(fat(l.filter(inside)), drag.v); drag.p = p; live(); };
$('pad').onpointerup = $('pad').onpointercancel = () => { if (drag) { drag = null; refresh(); } };
$('pad').oncontextmenu = e => e.preventDefault();
$('copy').onclick = () => { clip = { mode: st.c.mode, fw: FW, px: Array.from(now()) }; toast(t('Frame kopiert')); select(); };
$('paste').onclick = () => { if (clip) change(() => put(clip.px.map((v, i) => [i % FW, i / FW | 0, v]).filter(q => st.c.mode !== 'multi' || !(q[0] & 1)))); };
$('reset').onclick = () => change(() => targets().forEach(([r, f]) => delete st.edits[F.editKey(st.c, r, f)]));
$('resetall').onclick = () => { change(() => { st.edits = {}; }); toast(t('Gesamte Handarbeit entfernt. Rückgängig holt sie zurück.')); };

/* ---------- Dateien ---------- */
const safe = q => q.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'figur';
const T = window.__TAURI__ && window.__TAURI__.core, b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
async function saveFile(file, bytes, type) {
  if (T) { const ok = await T.invoke('save_file', { name: file, ext: file.split('.').pop(), data: b64(bytes) }); if (ok) toast(t('Gespeichert') + ': ' + ok); return; } // App
  const a = el('a', { href: URL.createObjectURL(new Blob([bytes], { type: type || 'application/octet-stream' })), download: file }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(t('Gespeichert') + ': ' + file); }
const MODEFILE = { bit: '1bit', dither: '1bit-dither', color: '16farben', hires: 'c64-hires', hdither: 'c64-hires-dither', multi: 'c64-multicolor' };
const guard = fn => async () => { try { await fn(); } catch (e) { toast(t('Fehler') + ': ' + t(e.message || String(e))); } };
const base = () => `${st.c.sheet === 'fx' ? t('explosionen') : safe(st.name) + (st.c.look !== 'comic' ? '_' + st.c.look : '')}${st.c.sheet === 'gesicht' ? '_' + t('gesicht') : ''}_${F.depthOf(st.c) > 16 ? F.depthOf(st.c) + 'farben' : MODEFILE[st.c.mode] + (st.c.plus ? st.c.bw ? '-bw' : '-plus' : '')}${F.resOf(st.c) !== 16 ? `_${FW}x${FH}` : F.bigC64(st.c) ? `_${st.c.spr}sprites` + (st.c.mode === 'multi' && st.c.mcDither ? '-dither' : '') : st.c.plus && st.c.mcDither ? '_dither' : ''}_${st.c.phases}`, SH = () => t('schatten');
// Uebersicht zum Ansehen: Name links, Phasen oben, Bilder ganzzahlig vergroessert
async function namedPng() {
  drawSheet(); const n = st.c.phases, z = FW >= 48 ? 2 : FW >= 32 ? 3 : 4, cw = FW * z + 8, ch = FH * z + 8, cv = document.createElement('canvas'), g = cv.getContext('2d'), names = rows.map(r => t(r.name)), font = 'px system-ui, sans-serif';
  g.font = '600 15' + font; const lw = Math.ceil(Math.max(...names.map(q => g.measureText(q).width))) + 28, title = st.c.sheet === 'fx' ? t('Explosionen') : st.name + (st.c.sheet === 'gesicht' ? ', ' + t('Gesichter') : ''); g.font = '700 20' + font; const top = 74;
  cv.width = Math.max(lw + n * cw + 12, Math.ceil(g.measureText(title).width) + 28); cv.height = top + rows.length * ch + 12; g.fillStyle = '#23272f'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = '700 20' + font; g.fillText(title, 14, 24); g.font = '13' + font; g.fillStyle = '#b8bfca'; g.textAlign = 'center'; for (let f = 0; f < n; f++) g.fillText(f + 1, lw + f * cw + cw / 2, 56); g.textAlign = 'left'; g.fillText(t('Phase'), 14, 56);
  rows.forEach((r, i) => { const y = top + i * ch; g.fillStyle = i % 2 ? '#3a404b' : '#444b57'; g.fillRect(0, y, cv.width, ch); g.fillStyle = '#fff'; g.font = '600 15' + font; g.fillText(names[i], 14, y + ch / 2); for (let f = 0; f < n; f++) { g.fillStyle = '#59616e'; g.fillRect(lw + f * cw + 2, y + 2, cw - 4, ch - 4); g.drawImage(sheetCv, f * FW, i * FH, FW, FH, lw + f * cw + 4, y + 4, FW * z, FH * z); } });
  const b = await new Promise(ok => cv.toBlob(ok, 'image/png')); if (!b) throw new Error('Das Bild ist zu groß.'); return new Uint8Array(await b.arrayBuffer());
}
const make = {
  png: async () => [base() + '.png', await F.png(F.sheet(st.c, st.edits))],
  named: async () => [`${base()}_${t('namen')}.png`, await namedPng()],
  shadow: async () => [`${base()}_${SH()}.png`, await F.png(F.sheet(st.c, st.edits, true))],
  bin: async () => [base() + '.bin', F.sprites(st.c, st.edits, $('dedupe').checked).front],
  shbin: async () => [`${base()}_${SH()}.bin`, F.sprites(st.c, st.edits, $('dedupe').checked).back],
  asm: async () => [base() + '.asm', new TextEncoder().encode(F.asm(st.c, st.edits, { name: st.c.sheet === 'fx' ? t('explosionen') : safe(st.name) + (st.c.sheet === 'gesicht' ? '_' + t('gesicht') : ''), dedupe: $('dedupe').checked, t, en: q => window.I18N.EN[q] || q }))],
  project: async () => [safe(st.name) + '.spriteforge', new TextEncoder().encode(JSON.stringify({ format: 'sprite-forge', version: 7, ...st }, null, 1))]
};
const saveOne = k => guard(async () => saveFile(...await make[k]()))();
const kinds = () => ['png', 'named', ...(F.hasShadow(st.c) ? ['shadow'] : []), ...(st.c.mode === 'color' || FW > 24 && !F.isC64(st.c) ? [] : ['bin', ...(F.hasShadow(st.c) ? ['shbin'] : []), 'asm']), 'project'];
const KIND = { png: ['Figur als PNG', 'Nur die Bilder, zum Importieren'], named: ['Figur als PNG mit Namen', 'Zum Ansehen: jede Bewegung beschriftet, Phasen nummeriert'], shadow: ['Schatten als PNG', 'Gleicher Aufbau, komplett gefüllt'], bin: ['Sprites als BIN', '64 Byte je Sprite, Bild für Bild, Teile von links oben nach rechts unten'], shbin: ['Schatten als BIN', 'Gleiche Reihenfolge wie die Figur'], asm: ['ACME-Quelltext (ASM)', 'Lauffähige Vorschau, Tabellen und Sprites, deutsch und englisch kommentiert'], project: ['Projekt', 'Zum späteren Weiterbearbeiten'] };
function exportUI() {
  $('files').replaceChildren(...kinds().map(k => el('div', { className: 'file' }, el('div', {}, el('b', { textContent: t(st.c.sheet === 'fx' && k === 'png' ? 'Explosionen als PNG' : st.c.sheet === 'fx' && k === 'named' ? 'Explosionen als PNG mit Namen' : st.c.sheet === 'gesicht' && k === 'png' ? 'Gesichter als PNG' : st.c.sheet === 'gesicht' && k === 'named' ? 'Gesichter als PNG mit Namen' : KIND[k][0]) }), el('span', { textContent: t(KIND[k][1]) })), el('button', { textContent: t('Speichern'), ariaLabel: t(KIND[k][0]) + ': ' + t('Speichern'), onclick: () => saveOne(k) }))));
  const c64 = st.c.mode !== 'color' && (FW <= 24 || F.isC64(st.c)); $('c64info').hidden = !c64; if (!c64) return; const s = F.sprites(st.c, st.edits, $('dedupe').checked), mul = s.back ? 2 : 1, kb = s.count * mul / 16;
  $('spritecount').textContent = `${s.count * mul} ${t('Sprites')}, ${kb.toLocaleString(window.I18N.lang, { maximumFractionDigits: 1 })} KB. ` + (kb > 16 ? t('Das ist mehr als eine VIC-Bank (16 KB). Weniger Phasen oder zusammengefasste Bilder helfen.') : '') + (!F.isC64(st.c) ? ' ' + t('Die Figur steht unten mittig im 24x21-Sprite.') : '');
}
$('more').onclick = () => { exportUI(); $('exp').showModal(); }; $('dedupe').onchange = exportUI;
$('zip').onclick = guard(async () => { const l = []; for (const k of kinds()) l.push(await make[k]()); await saveFile(base() + '.zip', F.zip(l), 'application/zip'); });
function clean(d) { // fremde oder alte Dateien auf gueltige Werte bringen
  const o = fresh(), c = d && d.c; if (!c || typeof c !== 'object') throw new Error('Das ist kein Sprite-Forge-Projekt.');
  const hex = h => /^#[0-9a-f]{6}$/i.test(h), D = F.clone(F.DEF), n16 = v => Number.isInteger(v) && v >= 0 && v < 16, n64 = v => Number.isInteger(v) && v >= 0 && v < 64;
  for (const k of F.FIG) if (k !== 'face' && F.OPT[k][c[k]]) D[k] = c[k]; const OLD = { brille: 'brille', sonnenbrille: 'sonnen', augenklappe: 'klappe' }; if (OLD[c.face] && !(d.version >= 3)) D.brille = OLD[c.face]; D.face = F.facesOf(D.kind)[c.face] ? c.face : Object.keys(F.facesOf(D.kind))[0];
  for (const k of F.COLOR_KEYS) if (c.colors && hex(c.colors[k])) D.colors[k] = c.colors[k].toLowerCase();
  if (F.MODES[c.mode]) D.mode = c.mode; if (F.PALETTES[c.palette]) D.palette = c.palette; D.fixed = { ...D.fixed }; for (const n of F.DEPTHS) if (F.FIXPAL[n].some(p => p.id === c.fixed?.[n])) D.fixed[n] = c.fixed[n]; if (['8', '16'].includes(c.style)) D.style = c.style; if (F.PHASEN.includes(c.phases)) D.phases = c.phases; if (F.RES.includes(c.res)) D.res = c.res; if (F.DEPTHS.includes(c.depth)) D.depth = c.depth; if (['comic', 'real', 'manga'].includes(c.look)) D.look = c.look; if (['ruecken', 'boden'].includes(c.fall)) D.fall = c.fall; if (['figur', 'gesicht', 'fx'].includes(c.sheet)) D.sheet = c.sheet; if (F.FXCOLORS[c.fxcolor]) D.fxcolor = c.fxcolor; if (c.fxseed > 0) D.fxseed = c.fxseed >>> 0;
  if (F.SPR.includes(c.spr)) D.spr = c.spr; D.mcDither = !!c.mcDither; for (const k of ['outline', 'extras', 'objects', 'fight', 'aim', ...Object.keys(F.GRUPPEN), 'shadow', 'rim', 'fix']) D[k] = !!c[k]; D.blitz = c.blitz !== false; D.kulisse = c.kulisse !== false; D.plus = !!c.plus && D.mode === 'multi'; D.bw = !!c.bw && D.plus; if (Array.isArray(c.bwc) && c.bwc.length === 2 && c.bwc.every(n16)) D.bwc = c.bwc.slice(); D.bwMap = {}; for (const k of F.COLOR_KEYS) if (c.bwMap && [0, 1].includes(c.bwMap[k])) D.bwMap[k] = c.bwMap[k]; D.plusRand = c.plusRand !== false; if (F.FORMEN[c.form]) D.form = c.form; for (const h in c.tausch || {}) if (hex(h) && hex(c.tausch[h])) D.tausch[h.toLowerCase()] = c.tausch[h].toLowerCase(); D.schaden = [1, 2].includes(c.schaden) ? c.schaden : 0; if (n16(c.shadowColor)) D.shadowColor = c.shadowColor; D.mcAuto = c.mcAuto !== false; if (Array.isArray(c.ownPalette) && F.DEPTHS.includes(c.ownPalette.length) && c.ownPalette.every(hex)) D.ownPalette = c.ownPalette; if (n16(c.hiresColor)) D.hiresColor = c.hiresColor; if (Array.isArray(c.mc) && [3, 4].includes(c.mc.length) && c.mc.every(n16)) D.mc = c.mc.slice(0, 3);
  for (const k of F.COLOR_KEYS) if (c.mcMap && [0, 1, 2].includes(c.mcMap[k])) D.mcMap[k] = c.mcMap[k];
  const old = !(d.version >= 2);
  for (const k0 in d.edits || {}) { let k = k0; if (old) { if (/^(hires|multi)\//.test(k) || k.includes('/climbD/')) continue; k = k.replace('/climbU/', '/climb/'); } const e = {}; for (const i in d.edits[k0]) if (+i >= 0 && +i < 4096 && (n64(d.edits[k0][i]) || d.edits[k0][i] === -1)) e[i] = d.edits[k0][i]; o.edits[k] = e; }
  o.c = D; o.name = String(d.name || t('Figur')).slice(0, 40); o.seed = d.seed >>> 0; for (const k in d.locks || {}) if (d.locks[k]) o.locks[k] = true; if (F.RANDOM_GROUPS[d.group]) o.group = d.group; return o;
}
function loadText(q) { let d; try { d = JSON.parse(q); } catch (e) { throw new Error('Die Datei ist kein lesbares Projekt.'); } const n = clean(d); change(() => { st = n; }); toast(t('Projekt geöffnet') + ': ' + st.name); }
$('open').onclick = () => $('file').click();
$('file').onchange = guard(async () => { const f = $('file').files[0]; $('file').value = ''; if (f) loadText(await f.text()); });
const saveProject = () => saveOne('project'); $('save').onclick = saveProject; $('export').onclick = () => saveOne('png'); $('exportn').onclick = () => saveOne('named');

/* ---------- Bedienung ---------- */
function roll(seed) { let had; change(() => { had = dropEdits(); st.seed = seed; st.c = F.randomize(st.c, seed, st.locks, st.group); st.name = t('Figur') + ' ' + seed; }); if (had) toast(t('Handarbeit entfernt. Rückgängig holt sie zurück.')); }
$('roll').onclick = () => roll(Math.floor(Math.random() * 999999999) + 1);
$('seed').onchange = () => { const n = parseInt($('seed').value.replace(/\D/g, ''), 10); if (n > 0) roll(n); else refresh(); };
$('gsform').onchange = () => change(() => { st.c.form = $('gsform').value; });
$('group').onchange = () => change(() => { st.group = $('group').value; }); const groupList = () => $('group').replaceChildren(...Object.keys(F.RANDOM_GROUPS).map(k => el('option', { value: k, textContent: t(F.RANDOM_GROUPS[k]) })));
$('unlock').onclick = () => change(() => { st.locks = {}; });
$('name').onchange = () => change(() => { st.name = $('name').value.trim() || t('Figur'); });
$('speed').oninput = () => { view.speed = +$('speed').value; autosave(); };
const togglePlay = () => { view.play = !view.play; playText(); };
function playText() { $('play').textContent = t(view.play ? 'Pause' : 'Abspielen'); $('play').setAttribute('aria-pressed', view.play); } $('play').onclick = togglePlay;
$('groups').onchange = () => { view.pg = $('groups').value; $('find').value = ''; thumbs(); $('thumbs').scrollTop = 0; };
$('find').oninput = thumbs; $('mcdither').onchange = () => change(() => { st.c.mcDither = $('mcdither').checked; });
$('fxroll').onclick = () => change(() => { st.c.fxseed = Math.floor(Math.random() * 99999) + 1; st.edits = {}; }); $('fxcolor').onchange = () => change(() => { st.c.fxcolor = $('fxcolor').value; });
for (const d of document.querySelectorAll('.sec')) { d.ontoggle = () => { sec[d.id] = d.open ? 1 : 0; if (d.id === 's_team') teamUI(); if (d.id === 's_vorlagen') { thumbKey = ''; thumbs(); } autosave(); }; }
$('foldall').onclick = () => document.querySelectorAll('.sec').forEach(d => { d.open = true; }); $('foldnone').onclick = () => document.querySelectorAll('.sec').forEach(d => { d.open = false; });
$('undo').onclick = () => step(hist, fut); $('redo').onclick = () => step(fut, hist);
$('help').onclick = () => { $('rowlist').replaceChildren(...rows.map(r => el('li', { textContent: t(r.name) }))); $('dlg').showModal(); $('dlg').scrollTop = 0; };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), cmd = e.metaKey || e.ctrlKey, typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !['checkbox', 'range'].includes(e.target.type); if ($('dlg').open || $('exp').open) return;
  if (cmd && k === 's') { e.preventDefault(); saveProject(); } else if (cmd && k === 'o') { e.preventDefault(); $('open').click(); } else if (typing) return;
  else if (cmd && k === 'z') { e.preventDefault(); e.shiftKey ? step(fut, hist) : step(hist, fut); } else if (cmd) return;
  else if ({ b: 1, e: 1, g: 1, i: 1 }[k]) { view.tool = { b: 'pen', e: 'erase', g: 'fill', i: 'pick' }[k]; select(); }
  else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); togglePlay(); }
  else if (k === 'arrowleft' || k === 'arrowright') { if (e.target.type === 'range') return; e.preventDefault(); const n = st.c.phases; view.f = (view.f + (k === 'arrowleft' ? n - 1 : 1)) % n; select(); }
  else if (k === 'arrowup' || k === 'arrowdown') { if (e.target.type === 'range') return; e.preventDefault(); const n = rows.length; view.row = rows[(rowIdx() + (k === 'arrowup' ? n - 1 : 1)) % n].id; select(); }
});

const TEAMNAMEN = () => F.TEAM.map(t).join(', ');
function refresh() {
  const c = st.c; const modus = c.plus ? c.bw ? 'bw' : 'plus' : c.mode + (F.depthOf(c) > 16 ? F.depthOf(c) : ''); seg($('modes'), UIMODES, modus, setMode);
  { const s = $('c64mode'), an = modus in C64MODES; s.replaceChildren(...(an ? [] : [el('option', { value: '', textContent: t('C64-Modus wählen') })]), ...Object.keys(C64MODES).map(k => el('option', { value: k, textContent: t(C64MODES[k]) }))); s.value = an ? modus : ''; s.classList.toggle('an', an); $('modes').append(s); }
   const fx = c.sheet === 'fx'; document.body.classList.toggle('fx', fx); document.body.classList.toggle('gesicht', c.sheet === 'gesicht'); seg($('sheets'), { figur: 'Figuren', gesicht: 'Gesichter', fx: 'Explosionen' }, c.sheet, k => change(() => { st.c.sheet = k; view.open = null; $('stage').scrollTop = 0; $('left').scrollTop = 0; })); seg($('looks'), { comic: 'Comic', real: 'Real', manga: 'Manga' }, c.look, setLook);
  $('gsform').replaceChildren(...Object.keys(F.FORMEN).map(k => el('option', { value: k, textContent: t(F.FORMEN[k]) }))); $('gsform').value = c.form || 'auto';
  $('fxcolor').replaceChildren(...Object.keys(F.FXCOLORS).map(k => el('option', { value: k, textContent: t(F.FXCOLORS[k]) }))); $('fxcolor').value = c.fxcolor;
  $('res').hidden = F.isC64(c); seg($('res'), { 8: '8', 16: '16', 32: '32', 48: '48', 64: '64' }, c.res, k => change(() => { c.res = +k; }));
  $('spr').hidden = !F.isC64(c); seg($('spr'), { 1: '1', 2: '2', 4: 'bis 4' }, c.spr, k => change(() => { c.spr = +k; })); $('mcdlab').hidden = !(c.mode === 'multi' && (F.bigC64(c) || c.bw || c.sheet === 'figur')); $('mcdither').checked = c.mcDither;
  seg($('phases'), { 2: 2, 3: '3 (1-2-3-2)', 4: 4, 6: 6, 8: 8 }, c.phases, k => change(() => { c.phases = +k; })); seg($('bgs'), BGS, view.bg, k => { view.bg = k; refresh(); });
  groupList(); playText(); $('seed').value = st.seed; $('group').value = st.group; $('name').value = st.name; $('speed').value = view.speed; $('undo').disabled = !hist.length; $('redo').disabled = !fut.length;
  const x = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('aria-label');
  drawSheet(); grid(); figure(); moves(); colorsUI(); thumbs(); teamUI(); select(); autosave(); info('zufall', `Seed ${st.seed}`); info('farben', c.mode === 'color' ? c.fix ? F.fixedPal(c).name : t(F.PALETTES[c.palette].name) : t(F.MODES[c.mode]) + (c.plus ? c.bw ? ' B/W' : '+' : '')); info('team', TEAMNAMEN());
  if (x && !document.activeElement?.getAttribute('aria-label')) { const f = [...document.querySelectorAll('[aria-label]')].find(q => q.getAttribute('aria-label') === x); if (f) f.focus({ preventScroll: true }); }
}

const setLang = l => { window.I18N.set(l); seg($('langs'), { de: 'DE', en: 'EN' }, l, k => { setLang(k); refresh(); }); };

/* Schriftzug */
(() => {
  const G = { S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'], I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'], O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], G: ['.####', '#....', '#....', '#..##', '#...#', '#...#', '.####'] };
  const g = $('logo').getContext('2d'), heat = ['#fff0c0', '#ffd46a', '#ffb648', '#ff8a3c', '#f2662c', '#d1482a', '#a83428']; let x = 0;
  [...'SPRITE FORGE'].forEach((ch, n) => { if (ch === ' ') { x += 4; return; } G[ch].forEach((r, y) => [...r].forEach((p, i) => { if (p === '#') { g.fillStyle = n > 6 ? heat[y] : '#eceae4'; g.fillRect(x + i, y + 2, 1, 1); } })); x += G[ch][0].length + 1; });
})();

Object.assign(window.I18N.EN, F.PRESET_EN);
try { const s = JSON.parse(localStorage.getItem('sprite-forge')); if (s) { st = clean(s.st); if (BGS[s.bg]) view.bg = s.bg; if (s.sec && typeof s.sec === 'object') for (const d of document.querySelectorAll('.sec')) if (d.id in s.sec) sec[d.id] = s.sec[d.id] ? 1 : 0; if (s.speed >= .25 && s.speed <= 2) view.speed = s.speed; if (['de', 'en'].includes(s.lang)) window.I18N.lang = s.lang; } } catch (e) { /* Neustart mit Vorlage */ }
for (const d of document.querySelectorAll('.sec')) d.open = !!sec[d.id];
setLang(window.I18N.lang); refresh(); requestAnimationFrame(tick);
})();

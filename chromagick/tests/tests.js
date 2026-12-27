/* ============================================================
   MAGICK MICA CHROMAGICK · ENGINE TESTS           tests/tests.js
   Runs in the browser (tests/index.html) and in Node:
       node chromagick/tests/run-node.mjs
   Only the pure engine is tested here; it has no DOM.
   ============================================================ */

import * as U from '../engine/color-utils.js';
import { relativeLuminance, contrastRatio, wcagResults, checkPair, suggestAccessible, bestTextOn, WCAG } from '../engine/contrast.js';
import { describeName, hueFamily } from '../engine/color-names.js';
import { generateVariations, MIN_DISTANCE } from '../engine/variation-engine.js';
import { generatePalettes, generatePalette, remixPalette, morePalettes, FAMILY_IDS, PALETTE_VERSION } from '../engine/palette-engine.js';
import { createRandom } from '../../wonder-machine/shared/seeded-random.js';
import { makeColorRecord, makeProfile, migrateProfile, duplicateProfile, countColors, ROLES, SCHEMA_VERSION } from '../model/profile-model.js';
import { createStore, DRAFT_KEY, PROFILES_KEY } from '../model/collection-store.js';
import { SAMPLE_PROFILE } from '../model/sample-profile.js';
import { toMarkdown, toJSON, toJSONObject, testedPairs, EXPORT_FORMAT } from '../export/profile-export.js';
import { parseImport } from '../export/profile-import.js';
import { pixelAt, averageAt, extractPalette, photoPaletteId } from '../engine/image-palette.js';
import { describeCharacter, explainPalette, pairMatrix, temperature } from '../engine/color-insight.js';

export const tests = [];
const test = (name, fn) => tests.push({ name, fn });

function eq(a, b, msg) {
  const A = JSON.stringify(a), B = JSON.stringify(b);
  if (A !== B) throw new Error(`${msg || 'not equal'}: got ${A}, expected ${B}`);
}
function ok(v, msg) { if (!v) throw new Error(msg || 'expected true'); }
function near(a, b, tol, msg) { if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg || 'not near'}: got ${a}, expected ${b} ±${tol}`); }

/* a fixed spread of test colors: corners, grays, brand, and 300 seeded randoms */
const rand = createRandom('colorverse-tests');
const SAMPLE = ['#000000', '#FFFFFF', '#808080', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#00FFFF', '#FF00FF',
  '#040509', '#131C3F', '#2F2F70', '#5146A2', '#9667BA', '#D5C2DC', '#010101', '#FEFEFE', '#7F7F80'];
for (let i = 0; i < 300; i++) SAMPLE.push(U.rgbToHex({ r: rand.int(0, 255), g: rand.int(0, 255), b: rand.int(0, 255) }));

/* ── HEX ─────────────────────────────────────────────── */
test('normalizeHex accepts #RGB, #RRGGBB, no #, spaces, any case', () => {
  eq(U.normalizeHex('#abc'), '#AABBCC');
  eq(U.normalizeHex('abc'), '#AABBCC');
  eq(U.normalizeHex(' #5146a2 '), '#5146A2');
  eq(U.normalizeHex('5146A2'), '#5146A2');
});
test('normalizeHex refuses everything else', () => {
  ['', '#', '#12', '#1234', '#12345', '#1234567', '#GGGGGG', 'red', 'rgb(1,2,3)', null, undefined, 42].forEach(v => eq(U.normalizeHex(v), null, String(v)));
});
test('hexError explains each mistake', () => {
  ok(/Type a HEX/.test(U.hexError('')));
  ok(/0–9 and A–F/.test(U.hexError('#12345G')));
  ok(/3 or 6/.test(U.hexError('#1234')));
  eq(U.hexError('#5AF'), null);
});
test('hexToRgb and rgbToHex round-trip', () => {
  eq(U.hexToRgb('#5146A2'), { r: 81, g: 70, b: 162 });
  SAMPLE.forEach(h => eq(U.rgbToHex(U.hexToRgb(h)), h, h));
});
test('rgbToHex clamps and rounds', () => {
  eq(U.rgbToHex({ r: -5, g: 255.6, b: 127.5 }), '#00FF80');
});

/* ── HSL / HSV / CMYK ─────────────────────────────────── */
test('rgbToHsl known values', () => {
  eq(U.roundHsl(U.rgbToHsl({ r: 255, g: 0, b: 0 })), { h: 0, s: 100, l: 50 });
  eq(U.roundHsl(U.rgbToHsl({ r: 81, g: 70, b: 162 })), { h: 247, s: 40, l: 45 });
  eq(U.roundHsl(U.rgbToHsl({ r: 128, g: 128, b: 128 })), { h: 0, s: 0, l: 50 });
  eq(U.roundHsl(U.rgbToHsl({ r: 0, g: 255, b: 255 })), { h: 180, s: 100, l: 50 });
});
test('HSL round-trips exactly at full precision', () => {
  SAMPLE.forEach(h => eq(U.rgbToHex(U.hslToRgb(U.rgbToHsl(U.hexToRgb(h)))), h, h));
});
test('hslToRgb wraps hue and clamps s/l', () => {
  eq(U.hslToRgb({ h: 360, s: 100, l: 50 }), { r: 255, g: 0, b: 0 });
  eq(U.hslToRgb({ h: -120, s: 100, l: 50 }), { r: 0, g: 0, b: 255 });
  eq(U.hslToRgb({ h: 0, s: 150, l: 120 }), { r: 255, g: 255, b: 255 });
});
test('rgbToHsv known values', () => {
  const v = U.rgbToHsv({ r: 255, g: 0, b: 0 });
  eq([Math.round(v.h), Math.round(v.s), Math.round(v.v)], [0, 100, 100]);
  const k = U.rgbToHsv({ r: 0, g: 0, b: 0 });
  eq([k.s, k.v], [0, 0]);
});
test('CMYK approximation known values', () => {
  eq(U.rgbToCmyk({ r: 255, g: 0, b: 0 }), { c: 0, m: 100, y: 100, k: 0 });
  eq(U.rgbToCmyk({ r: 0, g: 0, b: 0 }), { c: 0, m: 0, y: 0, k: 100 });
  eq(U.rgbToCmyk({ r: 255, g: 255, b: 255 }), { c: 0, m: 0, y: 0, k: 0 });
});
test('formatters round sensibly and never show hue 360', () => {
  eq(U.formatHsl({ h: 359.7, s: 50.4, l: 49.6 }), 'hsl(0, 50%, 50%)');
  eq(U.formatRgb({ r: 1, g: 2, b: 3 }), 'rgb(1, 2, 3)');
  eq(U.describeColor('#5146a2').text.hsl, 'hsl(247, 40%, 45%)');
});

/* ── parsing ──────────────────────────────────────────── */
test('parseRgb', () => {
  eq(U.parseRgb('rgb(81, 70, 162)'), { r: 81, g: 70, b: 162 });
  eq(U.parseRgb('81 70 162'), { r: 81, g: 70, b: 162 });
  eq(U.parseRgb('81,70,162'), { r: 81, g: 70, b: 162 });
  eq(U.parseRgb('256,0,0'), null);
  eq(U.parseRgb('1,2'), null);
});
test('parseHsl', () => {
  eq(U.parseHsl('hsl(247, 40%, 45%)'), { h: 247, s: 40, l: 45 });
  eq(U.parseHsl('247 40 45'), { h: 247, s: 40, l: 45 });
  eq(U.parseHsl('hsl(400, 40%, 45%)').h, 40);
  eq(U.parseHsl('10, 120%, 4%'), null);
});

/* ── OKLab / OKLCH ────────────────────────────────────── */
test('OKLCH reference values (Ottosson)', () => {
  const w = U.hexToOklch('#FFFFFF'); near(w.L, 1, 1e-4); near(w.C, 0, 1e-4);
  const k = U.hexToOklch('#000000'); near(k.L, 0, 1e-6);
  const r = U.hexToOklch('#FF0000'); near(r.L, 0.62796, 1e-3); near(r.C, 0.25768, 1e-3); near(r.h, 29.23, 0.1);
  const b = U.hexToOklch('#0000FF'); near(b.L, 0.45201, 1e-3); near(b.C, 0.31321, 1e-3); near(b.h, 264.05, 0.1);
});
test('OKLCH round-trips every sample exactly', () => {
  SAMPLE.forEach(h => eq(U.oklchToHex(U.hexToOklch(h)), h, h));
});
test('gamut mapping keeps hue and lightness, lowers chroma', () => {
  const want = { L: 0.7, C: 0.4, h: 150 };
  ok(!U.oklchInGamut(want), 'start out of gamut');
  const m = U.gamutMapOklch(want);
  ok(U.oklchInGamut(m), 'mapped in gamut');
  near(m.L, 0.7, 1e-9); near(m.h, 150, 1e-9); ok(m.C < 0.4 && m.C > 0.1);
  const back = U.hexToOklch(U.oklchToHex(want));
  near(back.L, 0.7, 0.01, 'lightness after 8-bit'); near(back.h, 150, 2, 'hue after 8-bit');
});
test('extreme lightness maps to black and white', () => {
  eq(U.oklchToHex({ L: 0, C: 0.3, h: 30 }), '#000000');
  eq(U.oklchToHex({ L: 1, C: 0.3, h: 30 }), '#FFFFFF');
  eq(U.oklchToHex({ L: 1.4, C: 0, h: 0 }), '#FFFFFF');
});
test('deltaE: identical 0, black/white ≈ 1', () => {
  eq(U.deltaE('#5146A2', '#5146A2'), 0);
  near(U.deltaE('#000000', '#FFFFFF'), 1, 1e-3);
});

/* ── contrast ─────────────────────────────────────────── */
test('relative luminance known values', () => {
  eq(relativeLuminance('#000000'), 0);
  near(relativeLuminance('#FFFFFF'), 1, 1e-12);
  near(relativeLuminance('#808080'), 0.2158605, 1e-6);
});
test('contrast ratio known values and symmetry', () => {
  near(contrastRatio('#000000', '#FFFFFF'), 21, 1e-9);
  eq(contrastRatio('#5146A2', '#5146A2'), 1);
  near(contrastRatio('#777777', '#FFFFFF'), 4.478, 1e-3);
  near(contrastRatio('#767676', '#FFFFFF'), 4.542, 1e-3);
  eq(contrastRatio('#123456', '#ABCDEF'), contrastRatio('#ABCDEF', '#123456'));
});
test('WCAG levels at the thresholds', () => {
  const r = checkPair('#777777', '#FFFFFF');
  eq([r.aaNormal, r.aaLarge, r.aaaNormal, r.aaaLarge], [false, true, false, false]);
  const s = checkPair('#767676', '#FFFFFF');
  eq([s.aaNormal, s.aaLarge, s.aaaLarge], [true, true, true]);
  eq(wcagResults(7).aaaNormal, true);
  eq(wcagResults(6.999).aaaNormal, false);
  eq(wcagResults(4.4999).ratioText, '4.49:1');
});
test('bestTextOn picks the higher-contrast ink', () => {
  eq(bestTextOn('#040509').hex, '#FFFFFF');
  eq(bestTextOn('#D5C2DC').hex, '#000000');
});
test('suggestAccessible always reaches the target when it can', () => {
  for (const fg of SAMPLE.slice(0, 80)) for (const bg of ['#FFFFFF', '#040509', '#808080']) {
    for (const t of [WCAG.AA_NORMAL, WCAG.AAA_NORMAL]) {
      const s = suggestAccessible(fg, bg, t);
      if (s) ok(contrastRatio(s.hex, bg) >= t, `${fg} on ${bg} @${t} -> ${s.hex}`);
      else ok(contrastRatio('#FFFFFF', bg) < t && contrastRatio('#000000', bg) < t, `${fg} on ${bg} @${t} said impossible`);
    }
  }
});
test('suggestAccessible returns the color itself when it already passes', () => {
  eq(suggestAccessible('#000000', '#FFFFFF').direction, 'none');
});

/* ── names ────────────────────────────────────────────── */
test('descriptive names for familiar colors', () => {
  const n = h => describeName(h).name;
  eq(n('#000000'), 'Black'); eq(n('#FFFFFF'), 'White'); eq(n('#808080'), 'Gray');
  ok(/Red/.test(n('#FF0000'))); ok(/Green/.test(n('#228B22'))); ok(/Brown/.test(n('#8B4513')));
  ok(/Navy/.test(n('#0A1F44'))); ok(/Indigo|Violet/.test(n('#5146A2'))); ok(/Lavender/.test(n('#D5C2DC')));
});
test('every color gets a non-empty name, and hue families cover the wheel', () => {
  SAMPLE.forEach(h => ok(describeName(h).name.length > 2, h));
  for (let d = 0; d < 360; d += 7) ok(typeof hueFamily(d) === 'string');
});

/* ── Alternate Realities ──────────────────────────────── */
test('variations are labeled, valid, deterministic', () => {
  const a = generateVariations('#5146A2'), b = generateVariations('#5146a2');
  eq(a, b);
  ok(a.length >= 12, 'at least 12 for a mid color, got ' + a.length);
  a.forEach(v => { ok(U.normalizeHex(v.hex) === v.hex); ok(v.label && v.note && v.group); });
});
test('variations never repeat the base or each other', () => {
  for (const h of SAMPLE.slice(0, 120)) {
    const list = generateVariations(h);
    list.forEach((v, i) => {
      ok(U.deltaE(v.hex, h) >= MIN_DISTANCE, `${h} ${v.kind} too close to base`);
      for (let j = 0; j < i; j++) ok(U.deltaE(v.hex, list[j].hex) >= MIN_DISTANCE, `${h} ${v.kind} ~ ${list[j].kind}`);
    });
  }
});
test('lighter is lighter, darker is darker', () => {
  const L = h => U.hexToOklch(h).L;
  const v = Object.fromEntries(generateVariations('#5146A2').map(x => [x.kind, x.hex]));
  ok(L(v['lighter-1']) > L('#5146A2') && L(v['lighter-2']) > L(v['lighter-1']));
  ok(L(v['darker-1']) < L('#5146A2') && L(v['darker-2']) < L(v['darker-1']));
});
test('intensity changes how far variations travel', () => {
  const L = h => U.hexToOklch(h).L;
  const lo = generateVariations('#5146A2', { intensity: 0 }).find(v => v.kind === 'lighter-1');
  const hi = generateVariations('#5146A2', { intensity: 1 }).find(v => v.kind === 'lighter-1');
  ok(L(hi.hex) > L(lo.hex));
});
test('"Explore more" seeds give different but repeatable results', () => {
  const s0 = generateVariations('#5146A2', { seed: 0 }), s1 = generateVariations('#5146A2', { seed: 1 });
  ok(JSON.stringify(s0) !== JSON.stringify(s1));
  eq(s1, generateVariations('#5146A2', { seed: 1 }));
});
test('variations survive black, white and gray', () => {
  ['#000000', '#FFFFFF', '#808080'].forEach(h => ok(generateVariations(h).length >= 5, h));
});

/* ── Palette Universe ─────────────────────────────────── */
test('twelve families, 4–6 colors each, base included exactly', () => {
  const p = generatePalettes('#5146A2');
  eq(p.length, 12);
  eq(p.map(x => x.family), FAMILY_IDS);
  p.forEach(x => {
    ok(x.colors.length >= 4 && x.colors.length <= 6, x.family);
    ok(x.title && x.familyLabel && x.about, x.family + ' labels');
    eq(x.version, PALETTE_VERSION);
    if (x.family !== 'pastel') ok(x.colors.some(c => c.hex === '#5146A2'), x.family + ' has base');
  });
});
test('palettes are deterministic', () => {
  eq(generatePalettes('#5146A2'), generatePalettes('#5146a2'));
});
test('swatches within a palette can be told apart', () => {
  for (const h of SAMPLE.slice(0, 150)) for (const p of generatePalettes(h)) {
    p.colors.forEach((c, i) => { for (let j = 0; j < i; j++) ok(U.deltaE(c.hex, p.colors[j].hex) >= 0.02, `${h} ${p.family} ${c.hex}~${p.colors[j].hex}`); });
  }
});
test('hue relationships land where they should', () => {
  const hueOf = hex => U.hexToOklch(hex).h;
  const diff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  const comp = generatePalette('#5146A2', 'complementary').colors.find(c => c.role === 'Complement');
  ok(diff(hueOf(comp.hex), hueOf('#5146A2')) > 170, 'complement opposite');
  const tri = generatePalette('#5146A2', 'triadic').colors;
  ok(Math.abs(diff(hueOf(tri[1].hex), hueOf('#5146A2')) - 120) < 10, 'triad +120');
});
test('remix keeps the original and is repeatable', () => {
  const orig = generatePalette('#5146A2', 'analogous');
  const r1 = remixPalette('#5146A2', 'analogous', 1);
  ok(JSON.stringify(orig.colors) !== JSON.stringify(r1.colors));
  eq(generatePalette('#5146A2', 'analogous'), orig);
  eq(remixPalette('#5146A2', 'analogous', 1), r1);
  ok(r1.colors.some(c => c.hex === '#5146A2'), 'remix keeps the base');
});
test('more palettes: four new, repeatable, unique ids', () => {
  const a = morePalettes('#5146A2', 1), b = morePalettes('#5146A2', 2);
  eq(a.length, 4); eq(a, morePalettes('#5146A2', 1));
  const ids = new Set([...a, ...b, ...generatePalettes('#5146A2')].map(p => p.id));
  eq(ids.size, 20);
});
test('palettes survive black, white and gray', () => {
  ['#000000', '#FFFFFF', '#808080'].forEach(h => eq(generatePalettes(h).length, 12));
});

/* ── Phase 2: profile model ───────────────────────────── */
function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return { map: m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
let tick = 0;
const clock = () => new Date(Date.UTC(2026, 11, 14, 12, 0, tick++)).toISOString();

test('color records recalculate rgb/hsl from hex and keep valid roles only', () => {
  const c = makeColorRecord('#5146a2', { rgb: { r: 1, g: 2, b: 3 }, role: 'Primary', notes: ' hi ' });
  eq([c.hex, c.rgb, c.hsl, c.role, c.notes], ['#5146A2', { r: 81, g: 70, b: 162 }, { h: 247, s: 40, l: 45 }, 'Primary', 'hi']);
  ok(makeColorRecord('#000', { role: 'Boss' }).role === undefined);
  ok(c.name && c.id);
});
test('profiles drop invalid colors and cap lengths', () => {
  const p = makeProfile({ name: 'x'.repeat(500), colors: [{ hex: '#fff' }, { hex: 'nope' }], palettes: [{ name: 'P', colors: [{ hex: 'xyz' }] }], moodKeywords: ['a', '', 'b'] });
  eq(p.name.length, 120); eq(p.colors.length, 1); eq(p.palettes.length, 0); eq(p.moodKeywords, ['a', 'b']);
  eq(p.schemaVersion, SCHEMA_VERSION);
});
test('migrateProfile accepts v1 and missing version, refuses newer and junk', () => {
  ok(migrateProfile({ name: 'A', colors: [{ hex: '#123456' }] }).colors.length === 1);
  let threw = false; try { migrateProfile({ schemaVersion: 99 }); } catch (e) { threw = /newer/.test(e.message); } ok(threw, 'newer refused');
  threw = false; try { migrateProfile('hello'); } catch (e) { threw = true; } ok(threw, 'junk refused');
});
test('duplicateProfile gives new ids everywhere and a new name', () => {
  const p = makeProfile(SAMPLE_PROFILE), d = duplicateProfile(p);
  ok(d.id !== p.id); eq(d.name, p.name + ' copy');
  ok(d.colors.every((c, i) => c.id !== p.colors[i].id));
  ok(d.palettes[0].colors.every(c => c.sourcePaletteId === d.palettes[0].id));
  eq(countColors(d), countColors(p));
});
test('sample profile is valid and uses only known roles', () => {
  const p = migrateProfile(SAMPLE_PROFILE);
  eq(p.colors.length, 6); ok(p.colors.every(c => ROLES.includes(c.role)));
});

/* ── Phase 2: collection store ────────────────────────── */
test('basket refuses duplicates by default, allows them on request', () => {
  const s = createStore({ storage: fakeStorage(), clock });
  ok(s.addColor('#5146A2').added);
  eq(s.addColor('#5146a2').reason, 'duplicate');
  ok(s.addColor('#5146A2', {}, { allowDuplicate: true }).added);
  eq(s.draft.colors.length, 2);
  eq(s.addColor('zzz').reason, 'invalid');
});
test('whole palettes keep their colors, source and harmony', () => {
  const s = createStore({ storage: fakeStorage(), clock });
  const pal = generatePalette('#5146A2', 'triadic');
  ok(s.addPalette(pal).added); eq(s.addPalette(pal).reason, 'duplicate');
  const rec = s.draft.palettes[0];
  eq(rec.colors.map(c => c.hex), pal.colors.map(c => c.hex));
  ok(rec.colors.every(c => c.sourcePaletteId === rec.id && c.sourceHarmony === 'triadic'));
  ok(s.addPalette(pal, { allowDuplicate: true }).added);
  ok(s.draft.palettes[0].id !== s.draft.palettes[1].id, 'duplicate palette gets a new id');
});
test('roles, notes, rename, reorder and remove', () => {
  const s = createStore({ storage: fakeStorage(), clock });
  ['#111111', '#222222', '#333333'].forEach(h => s.addColor(h));
  const [a, b, c] = s.draft.colors.map(x => x.id);
  s.updateColor(b, { role: 'Accent', notes: 'pop' });
  eq([s.draft.colors[1].role, s.draft.colors[1].notes], ['Accent', 'pop']);
  s.updateColor(b, { role: '', notes: '  ' });
  ok(!('role' in s.draft.colors[1]) && !('notes' in s.draft.colors[1]));
  ok(s.moveColor(c, -1)); eq(s.draft.colors.map(x => x.id), [a, c, b]);
  ok(!s.moveColor(a, -1), 'cannot move first up');
  ok(s.moveColor(b, 'first')); eq(s.draft.colors[0].id, b);
  s.addPalette(generatePalette('#5146A2', 'analogous'));
  const p = s.draft.palettes[0];
  s.updatePalette(p.id, { name: 'Dusk' }); eq(p.name, 'Dusk'); ok(p.colors.every(x => x.sourcePaletteName === 'Dusk'));
  const pc = p.colors[2].id; ok(s.moveColor(pc, 1)); eq(p.colors[3].id, pc);
  ok(s.removeColor(a)); eq(s.draft.colors.length, 2);
  ok(s.removePalette(p.id)); eq(s.draft.palettes.length, 0);
});
test('removing the last color of a palette removes the palette', () => {
  const s = createStore({ storage: fakeStorage(), clock });
  s.addPalette(generatePalette('#5146A2', 'monochromatic'));
  s.draft.palettes[0].colors.slice().forEach(c => s.removeColor(c.id));
  eq(s.draft.palettes.length, 0);
});
test('basket and profile details survive a reload', () => {
  const st = fakeStorage();
  const s = createStore({ storage: st, clock });
  s.addColor('#5146A2', { role: 'Primary', notes: 'brand' });
  s.addPalette(generatePalette('#5146A2', 'triadic'));
  s.updateMeta({ name: 'Night', moodKeywords: ['cosmic'], constraints: ['no pure black'] });
  const again = createStore({ storage: st, clock });
  eq(again.draft, s.draft);
  eq(again.draft.colors[0].notes, 'brand');
});
test('save, open, duplicate and delete profiles', () => {
  const st = fakeStorage();
  const s = createStore({ storage: st, clock });
  s.addColor('#123456'); s.updateMeta({ name: 'One' });
  ok(s.isDirty()); ok(s.saveProfile().saved); ok(!s.isDirty()); eq(s.profiles.length, 1);
  s.addColor('#654321'); ok(s.isDirty());
  ok(s.saveProfile().saved); eq(s.profiles.length, 1, 'saving again updates in place');
  const id = s.draft.id;
  s.newDraft(); eq(s.draft.colors.length, 0); ok(s.draft.id !== id);
  ok(s.openProfile(id)); eq(s.draft.colors.length, 2);
  const copy = s.duplicateProfile(id); eq(s.profiles.length, 2); ok(copy.id !== id);
  ok(s.deleteProfile(copy.id)); eq(s.profiles.length, 1);
  eq(createStore({ storage: st, clock }).profiles.length, 1, 'library persisted');
});
test('opening the sample marks it; saving makes it the visitor’s own', () => {
  const s = createStore({ storage: fakeStorage(), clock });
  s.openSample(SAMPLE_PROFILE);
  ok(s.draft.sample === true); ok(s.draft.id !== SAMPLE_PROFILE.id);
  ok(s.saveProfile().saved); ok(!s.draft.sample); ok(!s.profiles[0].sample);
});
test('unreadable storage is set aside, never thrown away', () => {
  const st = fakeStorage({ [DRAFT_KEY]: '{not json', [PROFILES_KEY]: JSON.stringify({ v: 1, profiles: [{ name: 'ok', colors: [{ hex: '#abc' }] }, 'junk', { schemaVersion: 99 }] }) });
  const s = createStore({ storage: st, clock });
  eq(st.map.get(DRAFT_KEY + '.recovered'), '{not json');
  eq(s.status.recovered, [DRAFT_KEY]);
  eq(s.profiles.length, 1, 'good profile kept, bad ones skipped');
  eq(s.draft.colors.length, 0);
});
test('works with no storage at all (private mode)', () => {
  const s = createStore({ storage: null, clock });
  ok(s.addColor('#abcdef').added); eq(s.status.persisted, false);
  const throwing = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
  const t = createStore({ storage: throwing, clock });
  ok(t.addColor('#abcdef').added); ok(t.status.error && t.status.persisted === false);
});

/* ── Phase 3: export / import ─────────────────────────── */
function richProfile() {
  const s = createStore({ storage: fakeStorage(), clock });
  s.addColor('#040509', { role: 'Background', notes: 'page ground' });
  s.addColor('#D5C2DC', { role: 'Text', notes: 'body copy' });
  s.addColor('#5146A2', { role: 'Primary', name: 'Synth | Purple' });
  s.addPalette(generatePalette('#5146A2', 'triadic'));
  s.updatePalette(s.draft.palettes[0].id, { notes: 'for posters' });
  s.updateMeta({ name: 'Night `Lab`', projectName: 'Magick Mica', description: 'Test', creativeDirection: 'Cosmic',
    moodKeywords: ['cosmic', 'bold'], constraints: ['No pure black'], usageGuidance: ['Accent sparingly'] });
  return JSON.parse(JSON.stringify(s.draft));
}
test('Markdown export includes every color, palette, role, note and constraint', () => {
  const p = richProfile(), md = toMarkdown(p, { exportedAt: '2026-12-14T00:00:00.000Z' });
  for (const c of allColorsOf(p)) ok(md.includes(c.hex), 'hex ' + c.hex);
  for (const t of ['Background', 'Text', 'Primary', 'page ground', 'body copy', 'for posters', 'No pure black', 'Accent sparingly',
    'Magick Mica', 'cosmic, bold', 'Cosmic', 'Instructions for AI Tools', 'Preserve the supplied HEX values exactly', 'Exported: 2026-12-14T00:00:00.000Z',
    'Chromagick schema 1', p.palettes[0].name]) ok(md.includes(t), 'missing: ' + t);
  ok(md.includes('Synth \\| Purple'), 'pipes escaped in tables');
  ok(/\| Text: .*#D5C2DC \| Background: .*#040509 \| 12\.\d\d:1 \| Pass/.test(md), 'tested pair row');
});
function allColorsOf(p) { return [...p.colors, ...p.palettes.flatMap(x => x.colors)]; }
test('contrast pairs pair text roles with ground roles only', () => {
  const pairs = testedPairs(richProfile());
  ok(pairs.length >= 2); ok(pairs.every(r => ['Background', 'Surface'].includes(r.bg.role)));
});
test('JSON export is versioned and round-trips exactly', () => {
  const p = richProfile(), obj = toJSONObject(p, { exportedAt: 'x' });
  eq([obj.format, obj.schemaVersion, obj.profiles.length], [EXPORT_FORMAT, SCHEMA_VERSION, 1]);
  const r = parseImport(toJSON(p), { filename: 'a.json' });
  ok(r.ok); eq(r.profiles[0], migrateProfile(p));
});
test('Markdown export round-trips through its embedded data, backticks included', () => {
  const p = richProfile(), r = parseImport(toMarkdown(p), { filename: 'a.md' });
  ok(r.ok, r.error); eq(r.kind, 'Chromagick Markdown export'); eq(r.profiles[0], migrateProfile(p));
});
test('import accepts a bare profile and a list, and skips bad entries with a warning', () => {
  const p = richProfile();
  ok(parseImport(JSON.stringify(p)).ok);
  const r = parseImport(JSON.stringify([p, { schemaVersion: 42 }, 7]));
  ok(r.ok); eq(r.profiles.length, 1); eq(r.warnings.length, 2);
});
test('import refuses junk with a friendly reason', () => {
  ok(/valid JSON/.test(parseImport('{oops', { filename: 'x.json' }).error));
  ok(/empty/.test(parseImport('   ').error));
  ok(/No Chromagick data or HEX/.test(parseImport('hello world').error));
  ok(/isn’t a Chromagick export/.test(parseImport(JSON.stringify({ format: 'other', profiles: [] })).error));
  ok(/newer Chromagick/.test(parseImport(JSON.stringify({ schemaVersion: 9, colors: [] })).error));
  ok(/2 MB/.test(parseImport('#fff' + ' '.repeat(2 * 1024 * 1024)).error));
});
test('plain text import gathers HEX codes once each and says what it skipped', () => {
  const r = parseImport('# My Palette\nUse #fff, #5146a2 and #FFFFFF.', { filename: 'notes.md' });
  ok(r.ok); eq(r.profiles[0].name, 'My Palette'); eq(r.profiles[0].colors.map(c => c.hex), ['#FFFFFF', '#5146A2']); eq(r.warnings.length, 1);
});
test('importing never overwrites: new ids, "(imported)" on a name clash', () => {
  const s = createStore({ storage: fakeStorage(), clock });
  s.addColor('#123456'); s.updateMeta({ name: 'Same' }); s.saveProfile();
  const before = JSON.stringify(s.profiles[0]);
  const [added] = s.importAsNew([JSON.parse(before)]);
  eq(s.profiles.length, 2); ok(added.id !== JSON.parse(before).id); eq(added.name, 'Same (imported)');
  eq(JSON.stringify(s.profiles[1]), before, 'original untouched');
});
test('merging an import into the basket skips colors already there', () => {
  const s = createStore({ storage: fakeStorage(), clock });
  s.addColor('#5146A2');
  const m = s.mergeIntoDraft(richProfile());
  eq(m.skipped, 1); eq(m.colors, 2); eq(m.palettes, 1); eq(s.draft.colors.length, 3);
});

/* ── Phase 4: contrast checker and color insight ── */
test('WCAG edge pairs: #767676 passes AA on white, #777777 does not', () => {
  ok(checkPair('#767676', '#FFFFFF').aaNormal, '#767676 should pass');
  ok(!checkPair('#777777', '#FFFFFF').aaNormal, '#777777 should fail (4.48:1)');
  eq(checkPair('#777777', '#FFFFFF').ratioText, '4.47:1', 'ratio text is floored, never rounded up into a pass');
  near(contrastRatio('#FFFFFF', '#000000'), 21, 1e-9);
});
test('accessible suggestions pass, keep the hue, and beat both directions', () => {
  for (const [fg, bg] of [['#9667BA', '#FFFFFF'], ['#5146A2', '#131C3F'], ['#D5C2DC', '#F6F2FB'], ['#FF7AC6', '#FFFFFF']]) {
    for (const t of [WCAG.AA_NORMAL, WCAG.AAA_NORMAL]) {
      const s = suggestAccessible(fg, bg, t);
      if (!s) continue;
      ok(contrastRatio(s.hex, bg) >= t, `${fg} on ${bg} → ${s.hex} reaches ${t}`);
      const a = U.hexToOklch(fg), b = U.hexToOklch(s.hex);
      if (a.C > 0.04 && b.C > 0.04) { const d = Math.abs(((a.h - b.h + 540) % 360) - 180); ok(d < 8, `hue kept for ${fg} → ${s.hex} (moved ${d.toFixed(1)}°)`); }
    }
  }
});
test('character description matches the numbers', () => {
  const p = describeCharacter('#5146A2');
  eq(p.temperature, 'cool'); eq(p.lightness, 'mid-tone'); eq(describeCharacter('#2F2F70').lightness, 'dark'); eq(p.text.label, 'white'); ok(/White text reads best/.test(p.sentence));
  eq(describeCharacter('#FFFFFF').temperature, 'none'); ok(/no visible hue/.test(describeCharacter('#808080').sentence));
  eq(describeCharacter('#F2C14E').temperature, 'warm'); eq(describeCharacter('#F2C14E').text.label, 'black');
  eq(describeCharacter('not a color'), null);
  eq(temperature(30), 'warm'); eq(temperature(250), 'cool'); eq(temperature(340), 'between');
});
test('palette explanation counts pairs correctly', () => {
  const e = explainPalette(['#000000', '#FFFFFF', '#777777', '#000000']);
  eq(e.hexes.length, 3, 'duplicates removed'); eq(e.pairCount, 3);
  eq(e.passingAA, 2, 'black/white and black/#777 pass; white/#777 is 4.48'); eq(e.best.fg, '#000000'); eq(e.best.bg, '#FFFFFF');
  ok(e.lines.some(l => /2 of 3 pass AA/.test(l)));
  ok(explainPalette(['#D5C2DC', '#E0D0E8']).lines.some(l => /No pair here is safe/.test(l)), 'warns when nothing is readable');
  eq(explainPalette([]).lines.length, 0);
});
test('every engine palette gets an explanation', () => {
  for (const pal of generatePalettes('#5146A2')) { const e = explainPalette(pal.colors); ok(e.lines.length >= 4, pal.family); ok(e.best && e.best.ratio >= 1, pal.family); }
});
test('pair matrix is complete and symmetric in ratio', () => {
  const m = pairMatrix(['#040509', '#5146A2', '#D5C2DC', '#5146a2']);
  eq(m.hexes.length, 3);
  m.rows.forEach((row, i) => row.forEach((c, j) => {
    if (i === j) eq(c, null); else near(c.ratio, m.rows[j][i].ratio, 1e-12);
  }));
});
test('insight on a large collection stays fast', () => {
  const r = createRandom('perf'), hexes = Array.from({ length: 300 }, () => U.rgbToHex({ r: r.int(0, 255), g: r.int(0, 255), b: r.int(0, 255) }));
  const t0 = Date.now(); const e = explainPalette(hexes); const ms = Date.now() - t0;
  ok(e.pairCount > 40000, 'all pairs counted'); ok(ms < 1500, `took ${ms}ms`);
});
/** Run every test; returns { passed, failed, results }. */
/* ── photo colors ────────────────────────────────────── */
function fakeImage(w, h, paint) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b, a = 255] = paint(x, y); const i = (y * w + x) * 4;
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
  }
  return d;
}
test('pixelAt returns the exact pixel, null outside or see-through', () => {
  const d = fakeImage(4, 3, (x, y) => x === 2 && y === 1 ? [81, 70, 162] : x === 3 ? [0, 0, 0, 0] : [255, 255, 255]);
  eq(pixelAt(d, 4, 2, 1), '#5146A2');
  eq(pixelAt(d, 4, 2.9, 1.7), '#5146A2');
  eq(pixelAt(d, 4, 0, 0), '#FFFFFF');
  eq(pixelAt(d, 4, 3, 0), null);
  eq(pixelAt(d, 4, 4, 0), null);
  eq(pixelAt(d, 4, 0, 3), null);
  eq(pixelAt(d, 4, -1, 0), null);
});
test('averageAt smooths a checkerboard to its middle color', () => {
  const d = fakeImage(5, 5, (x, y) => (x + y) % 2 ? [0, 0, 0] : [255, 255, 255]);
  const hex = averageAt(d, 5, 5, 2, 2, 1);
  ok(hex === '#717171' || hex === '#727272' || hex === '#8E8E8E', 'got ' + hex);
  eq(averageAt(d, 5, 5, 2, 2, 0), '#FFFFFF');
});
test('extractPalette finds the blocks of a flat picture, biggest first', () => {
  // 60% purple, 30% pink, 10% mint
  const d = fakeImage(100, 10, x => x < 60 ? [81, 70, 162] : x < 90 ? [255, 92, 205] : [120, 240, 200]);
  const p = extractPalette(d, { count: 3 });
  eq(p.map(c => c.hex), ['#5146A2', '#FF5CCD', '#78F0C8']);
  near(p[0].share, 0.6, 0.01); near(p[1].share, 0.3, 0.01); near(p[2].share, 0.1, 0.01);
});
test('extractPalette keeps a small bright accent next to a big background', () => {
  const d = fakeImage(100, 100, (x, y) => x > 95 && y > 95 ? [255, 214, 0] : [20 + (x % 6), 22, 40 + (y % 6)]);
  const p = extractPalette(d, { count: 4 });
  const accent = p.find(c => U.deltaE(c.hex, '#FFD600') < 0.02);
  ok(accent, 'accent missing: ' + p.map(c => c.hex));
  ok(accent.share < 0.01 && p[p.length - 1] === accent, 'accent covers the least, so it comes last');
});
test('extractPalette is deterministic, skips see-through pixels, handles empty and one-color pictures', () => {
  const rand2 = createRandom('photo');
  const d = fakeImage(64, 64, () => [rand2.int(0, 255), rand2.int(0, 255), rand2.int(0, 255)]);
  const a = extractPalette(d, { count: 6 }), b = extractPalette(d, { count: 6 });
  eq(a, b); eq(a.length, 6);
  near(a.reduce((s, c) => s + c.share, 0), 1, 1e-9, 'shares add to 1');
  ok(a.every(c => U.normalizeHex(c.hex) === c.hex), 'valid HEX');
  eq(extractPalette(fakeImage(8, 8, () => [0, 0, 0, 0])), []);
  eq(extractPalette(new Uint8ClampedArray(0)), []);
  eq(extractPalette(fakeImage(8, 8, () => [10, 200, 30])).map(c => c.hex), ['#0AC81E']);
  eq(photoPaletteId(a), photoPaletteId(b));
  ok(photoPaletteId(a) !== photoPaletteId(a.slice(1)));
});

export async function runAll() {
  const results = [];
  for (const t of tests) {
    try { await t.fn(); results.push({ name: t.name, ok: true }); }
    catch (e) { results.push({ name: t.name, ok: false, error: e.message }); }
  }
  return { passed: results.filter(r => r.ok).length, failed: results.filter(r => !r.ok).length, results };
}

/* ============================================================
   MAGICK MICA COLORVERSE · PALETTE UNIVERSE
                                           engine/palette-engine.js
   ------------------------------------------------------------
   Twelve palette families built from one base color in OKLCH.
   Hue relationships are measured on the OKLCH hue wheel, which
   tracks what eyes see more closely than the HSL wheel does.

     generatePalettes('#5146A2')            the 12 families, canonical
     generatePalette('#5146A2', 'triadic')  one family
     remixPalette('#5146A2', 'triadic', 3)  a repeatable remix (seed 3)
     morePalettes('#5146A2', 2)             4 extra seeded palettes

   Same input + same PALETTE_VERSION -> same output, so a saved
   profile can always say exactly how its palette was made.
   ============================================================ */

import { normalizeHex, hexToOklch, oklchToHex, wrapHue, deltaE } from './color-utils.js';
import { describeName, hueFamily } from './color-names.js';
import { createRandom, hashString } from '../../wonder-machine/shared/seeded-random.js';

export const PALETTE_VERSION = 1;

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const lch = (L, C, h) => ({ L: clamp(L, 0, 1), C: Math.max(0, C), h: wrapHue(h) });
/* hue partners sit at a usable lightness even when the base is near black or white */
const mid = L => clamp(L, 0.32, 0.85);

/* Each family: label, a one-line relationship, title nouns, and a build
   function (base OKLCH, rand) -> [{ c: OKLCH, role, offset? }]  */
export const FAMILIES = [
  {
    id: 'complementary', label: 'Complementary',
    about: 'The base and the hue directly opposite it (180°): the strongest pull between two colors.',
    nouns: ['Eclipse', 'Duet', 'Opposition', 'Binary Star'],
    build: b => [
      { c: b, role: 'Base', offset: 0 },
      { c: lch(b.L + (1 - b.L) * 0.5, b.C * 0.7, b.h), role: 'Base tint', offset: 0 },
      { c: lch(mid(b.L), Math.max(b.C, 0.08), b.h + 180), role: 'Complement', offset: 180 },
      { c: lch(mid(b.L) + (1 - mid(b.L)) * 0.5, Math.max(b.C, 0.08) * 0.7, b.h + 180), role: 'Complement tint', offset: 180 },
      { c: lch(0.22, 0.03, b.h), role: 'Anchor dark', offset: 0 }
    ]
  },
  {
    id: 'split-complementary', label: 'Split complementary',
    about: 'The base plus the two hues either side of its opposite (150° and 210°): contrast with less tension.',
    nouns: ['Prism', 'Fork', 'Crossroads', 'Split Signal'],
    build: b => [
      { c: b, role: 'Base', offset: 0 },
      { c: lch(mid(b.L), Math.max(b.C, 0.08), b.h + 150), role: 'Split A', offset: 150 },
      { c: lch(mid(b.L), Math.max(b.C, 0.08), b.h + 210), role: 'Split B', offset: 210 },
      { c: lch(0.9, 0.03, b.h), role: 'Light ground', offset: 0 },
      { c: lch(0.25, 0.04, b.h), role: 'Dark ground', offset: 0 }
    ]
  },
  {
    id: 'analogous', label: 'Analogous',
    about: 'Neighbours on the wheel (±30° and ±60°): calm, harmonious, and easy to live with.',
    nouns: ['Drift', 'Current', 'Tide', 'Gradient Dream'],
    build: b => [-60, -30, 0, 30, 60].map(o => ({
      c: o === 0 ? b : lch(mid(b.L) + o * 0.0012, Math.max(b.C, 0.04), b.h + o), role: o === 0 ? 'Base' : (o > 0 ? '+' : '−') + Math.abs(o) + '°', offset: o
    }))
  },
  {
    id: 'triadic', label: 'Triadic',
    about: 'Three hues evenly spaced (0°, 120°, 240°): lively and balanced.',
    nouns: ['Constellation', 'Trinity Orbit', 'Tri-Star', 'Triangle Nebula'],
    build: b => [
      { c: b, role: 'Base', offset: 0 },
      { c: lch(mid(b.L), Math.max(b.C, 0.08), b.h + 120), role: '+120°', offset: 120 },
      { c: lch(mid(b.L), Math.max(b.C, 0.08), b.h + 240), role: '+240°', offset: 240 },
      { c: lch(0.93, 0.02, b.h), role: 'Light neutral', offset: 0 },
      { c: lch(0.2, 0.03, b.h), role: 'Dark neutral', offset: 0 }
    ]
  },
  {
    id: 'tetradic', label: 'Tetradic (double complementary)',
    about: 'Two complementary pairs (0°/180° and 60°/240°): the richest harmony, best with one color leading.',
    nouns: ['Quasar', 'Four Winds', 'Double Orbit', 'Quadrant'],
    build: b => [
      { c: b, role: 'Base', offset: 0 },
      { c: lch(mid(b.L), Math.max(b.C, 0.08), b.h + 60), role: '+60°', offset: 60 },
      { c: lch(mid(b.L), Math.max(b.C, 0.08), b.h + 180), role: 'Complement', offset: 180 },
      { c: lch(mid(b.L), Math.max(b.C, 0.08), b.h + 240), role: '+240°', offset: 240 },
      { c: lch(0.94, 0.015, b.h), role: 'Light neutral', offset: 0 }
    ]
  },
  {
    id: 'monochromatic', label: 'Monochromatic',
    about: 'One hue at five lightness steps: unified and quietly sophisticated.',
    nouns: ['Echo', 'Spectrum Ladder', 'Single Note', 'Depth Study'],
    build: b => [0.25, 0.4, 0.58, 0.75, 0.9].map((L, i) => ({
      c: Math.abs(L - b.L) < 0.07 ? b : lch(L, b.C * (L > 0.8 ? 0.55 : 1), b.h),
      role: Math.abs(L - b.L) < 0.07 ? 'Base' : ['Shade', 'Deep', 'Mid', 'Light', 'Tint'][i], offset: 0
    }))
  },
  {
    id: 'warm', label: 'Warm companion',
    about: 'The base with warm hues (reds, corals, ambers) chosen to sit comfortably beside it.',
    nouns: ['Ember', 'Sunset Signal', 'Hearth Glow', 'Solar Flare'],
    build: b => [
      { c: b, role: 'Base', offset: 0 },
      { c: lch(0.62, 0.16, 30), role: 'Warm red' },
      { c: lch(0.74, 0.14, 55), role: 'Coral' },
      { c: lch(0.86, 0.12, 85), role: 'Amber light' },
      { c: lch(0.32, 0.06, 45), role: 'Warm dark' }
    ].map(x => x.role === 'Base' ? x : { ...x, c: lch(x.c.L * 0.7 + b.L * 0.3, x.c.C, x.c.h + (b.h - 180) * 0.04) })
  },
  {
    id: 'cool', label: 'Cool companion',
    about: 'The base with cool hues (teals, sky blues, violets) chosen to sit comfortably beside it.',
    nouns: ['Glacier', 'Moonwater', 'Night Tide', 'Ice Halo'],
    build: b => [
      { c: b, role: 'Base', offset: 0 },
      { c: lch(0.7, 0.11, 195), role: 'Teal' },
      { c: lch(0.66, 0.13, 245), role: 'Sky blue' },
      { c: lch(0.85, 0.07, 290), role: 'Cool lavender' },
      { c: lch(0.28, 0.06, 265), role: 'Cool dark' }
    ].map(x => x.role === 'Base' ? x : { ...x, c: lch(x.c.L * 0.7 + b.L * 0.3, x.c.C, x.c.h + (b.h - 180) * 0.04) })
  },
  {
    id: 'pastel', label: 'Soft pastel',
    about: 'An analogous-plus-complement set lifted to high lightness and gentle chroma.',
    nouns: ['Cloud', 'Sherbet Sky', 'Daydream', 'Petal Haze'],
    build: b => [0, 40, -40, 180, 120].map((o, i) => ({
      c: lch(0.88 - (i % 2) * 0.03, Math.min(0.08, Math.max(b.C, 0.06) * 0.6), b.h + o),
      role: o === 0 ? 'Base pastel' : (o === 180 ? 'Complement pastel' : (o > 0 ? '+' : '−') + Math.abs(o) + '° pastel'), offset: o
    }))
  },
  {
    id: 'dramatic', label: 'Deep / dramatic',
    about: 'Dark, saturated grounds with one luminous accent: high drama, theatrical contrast.',
    nouns: ['Midnight Opera', 'Velvet Void', 'Eventide', 'Dark Matter'],
    build: b => [
      { c: lch(0.16, Math.min(0.06, b.C), b.h), role: 'Void', offset: 0 },
      { c: lch(0.3, Math.max(b.C, 0.1), b.h), role: 'Deep base', offset: 0 },
      { c: lch(0.38, Math.max(b.C, 0.1), b.h + 30), role: 'Deep neighbour', offset: 30 },
      { c: b, role: 'Base', offset: 0 },
      { c: lch(0.85, 0.2, b.h + 180), role: 'Luminous accent', offset: 180 }
    ]
  },
  {
    id: 'neutral', label: 'Neutral companion',
    about: 'Grays tinted with the base hue, from paper to ink, so the base can be the only real color.',
    nouns: ['Stone Garden', 'Quiet Room', 'Paper Moon', 'Fog Line'],
    build: b => [
      { c: lch(0.97, 0.008, b.h), role: 'Paper' },
      { c: lch(0.86, 0.012, b.h), role: 'Mist' },
      { c: lch(0.6, 0.015, b.h), role: 'Stone' },
      { c: lch(0.25, 0.015, b.h), role: 'Ink' },
      { c: b, role: 'Base', offset: 0 }
    ]
  },
  {
    id: 'cosmic', label: 'Cosmic surprise',
    about: 'A seeded leap: the base plus hues and lightnesses picked by chance, then checked to stay distinct.',
    nouns: ['Wormhole', 'Starseed', 'Glitch Bloom', 'Aurora Wildcard', 'Supernova'],
    build: (b, r) => {
      const out = [{ c: b, role: 'Base', offset: 0 }];
      const start = r.range(60, 300);
      for (let i = 0; i < 4; i++) {
        const o = Math.round(start + i * r.range(35, 80));
        out.push({ c: lch(r.pick([0.3, 0.5, 0.7, 0.85]), r.range(0.08, 0.22), b.h + o), role: 'Wildcard ' + (i + 1), offset: wrapHue(o) });
      }
      return out;
    }
  }
];

const BY_ID = Object.fromEntries(FAMILIES.map(f => [f.id, f]));
export const FAMILY_IDS = FAMILIES.map(f => f.id);

/* push near-duplicates apart by lightness so every swatch can be told apart.
   The exact base is placed first and never moves; the others step aside. */
function separate(colors) {
  const placed = [];
  const order = colors.map((c, i) => i).sort((a, b) => (colors[b].exact ? 1 : 0) - (colors[a].exact ? 1 : 0));
  const result = new Array(colors.length);
  for (const i of order) {
    const col = colors[i];
    if (col.exact) { result[i] = { ...col, hex: col.exact }; placed.push(col.exact); continue; }
    let c = col.c, hex = oklchToHex(c), tries = 0;
    while (placed.some(h => deltaE(h, hex) < 0.04) && tries < 8) {
      c = lch(c.L + (c.L > 0.5 ? -0.07 : 0.07), c.C, c.h); hex = oklchToHex(c); tries++;
    }
    result[i] = { ...col, hex }; placed.push(hex);
  }
  return result;
}

function makeTitle(family, baseHex, seed) {
  const noun = family.nouns[hashString(baseHex + family.id + seed) % family.nouns.length];
  const { name, neutral } = describeName(baseHex);
  const word = neutral ? name.split(' ').pop() : hueFamily(hexToOklch(baseHex).h);
  return `${word} ${noun}`;
}

/**
 * One palette. seed 0 = canonical; seed > 0 = a remix (small, repeatable jitter).
 * @returns {{ id, family, familyLabel, title, about, baseHex, seed, version, colors: [{hex, role, name, offset}] }}
 */
export function generatePalette(hex, familyId, seed = 0) {
  const base = normalizeHex(hex);
  if (!base) throw new TypeError('Not a HEX color: ' + hex);
  const family = BY_ID[familyId];
  if (!family) throw new RangeError('Unknown palette family: ' + familyId);
  seed = seed | 0;
  const b = hexToOklch(base);
  const r = createRandom(`${base}:${familyId}:${seed}:p${PALETTE_VERSION}`);
  let raw = family.build(b, r);
  if (seed !== 0) {
    raw = raw.map(x => x.role === 'Base' ? x : ({
      ...x, c: lch(x.c.L + r.range(-0.06, 0.06), x.c.C * r.range(0.8, 1.2), x.c.h + r.range(-12, 12))
    }));
  }
  // the base is always the exact typed color, never re-rounded
  const colors = separate(raw.map(x => x.role === 'Base' ? { ...x, c: b, exact: base } : x))
    .map(x => ({ hex: x.hex, role: x.role, name: describeName(x.hex).name, offset: x.offset == null ? null : Math.round(x.offset) }));
  return {
    id: `${familyId}-${base.slice(1)}-${seed}`,
    family: familyId, familyLabel: family.label, about: family.about,
    title: makeTitle(family, base, seed) + (!seed ? '' : seed >= 100 ? ' · Extra' : ' · Remix ' + seed),
    baseHex: base, seed, version: PALETTE_VERSION, colors
  };
}

export const generatePalettes = hex => FAMILIES.map(f => generatePalette(hex, f.id, 0));
export const remixPalette = (hex, familyId, seed) => generatePalette(hex, familyId, Math.max(1, seed | 0));

/** Four extra palettes for "More palettes": seeded picks of families, each remixed. */
export function morePalettes(hex, round = 1) {
  const base = normalizeHex(hex);
  if (!base) throw new TypeError('Not a HEX color: ' + hex);
  const r = createRandom(`${base}:more:${round}:p${PALETTE_VERSION}`);
  const picks = ['cosmic', ...r.shuffle(FAMILY_IDS.filter(id => id !== 'cosmic')).slice(0, 3)];
  return picks.map((id, i) => generatePalette(base, id, 100 * round + i + 1));
}

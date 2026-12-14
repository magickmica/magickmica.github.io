/* ============================================================
   MAGICK MICA COLORVERSE · ALTERNATE REALITIES
                                         engine/variation-engine.js
   ------------------------------------------------------------
   Labeled variations of one base color, made in OKLCH so "lighter"
   looks lighter and "more saturated" stays the same hue. Every
   result is gamut-mapped into sRGB (chroma lowered, hue and
   lightness kept).

     generateVariations('#5146A2', { intensity: 0.5, seed: 0 })
       -> [{ id, kind, label, group, hex, note }, …]

   intensity 0–1: how far each transformation travels.
   seed 0 is the canonical set; any other seed ("Explore more")
   nudges each recipe a little, repeatably.
   Near-duplicates (ΔE OK < 0.025 from the base or from an earlier
   result) are dropped so the grid never fills with lookalikes.
   ============================================================ */

import { normalizeHex, hexToOklch, oklchToHex, maxChroma, deltaE, wrapHue } from './color-utils.js';
import { createRandom } from '../../wonder-machine/shared/seeded-random.js';

export const VARIATION_VERSION = 1;
export const MIN_DISTANCE = 0.025;

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/* move hue h toward target t by fraction f, the short way round */
function hueToward(h, t, f) {
  let d = ((t - h + 540) % 360) - 180;
  return wrapHue(h + d * f);
}

/* Each recipe: (base OKLCH, k = 0.5…1.5 strength, rand) -> OKLCH */
const RECIPES = [
  { kind: 'lighter-1', group: 'Lighter', label: 'Lighter',        note: 'Lightness raised a step',            fn: (c, k) => ({ ...c, L: c.L + (1 - c.L) * 0.28 * k }) },
  { kind: 'lighter-2', group: 'Lighter', label: 'Much lighter',   note: 'Lightness raised two steps',         fn: (c, k) => ({ ...c, L: c.L + (1 - c.L) * 0.55 * k }) },
  { kind: 'lighter-3', group: 'Lighter', label: 'Lightest tint',  note: 'Near-white tint of the same hue',    fn: (c, k) => ({ ...c, L: c.L + (1 - c.L) * Math.min(0.9, 0.8 * k), C: c.C * 0.6 }) },
  { kind: 'darker-1',  group: 'Darker',  label: 'Darker',         note: 'Lightness lowered a step',           fn: (c, k) => ({ ...c, L: c.L * (1 - 0.22 * k) }) },
  { kind: 'darker-2',  group: 'Darker',  label: 'Much darker',    note: 'Lightness lowered two steps',        fn: (c, k) => ({ ...c, L: c.L * (1 - 0.42 * k) }) },
  { kind: 'darker-3',  group: 'Darker',  label: 'Darkest shade',  note: 'Near-black shade of the same hue',   fn: (c, k) => ({ ...c, L: c.L * Math.max(0.15, 1 - 0.65 * k), C: c.C * 0.8 }) },
  { kind: 'warmer',    group: 'Temperature', label: 'Warmer',     note: 'Hue nudged toward orange',           fn: (c, k) => ({ ...c, h: hueToward(c.h, 55, 0.22 * k), C: Math.max(c.C, 0.04) }) },
  { kind: 'cooler',    group: 'Temperature', label: 'Cooler',     note: 'Hue nudged toward blue',             fn: (c, k) => ({ ...c, h: hueToward(c.h, 240, 0.22 * k), C: Math.max(c.C, 0.04) }) },
  { kind: 'saturated', group: 'Saturation', label: 'More saturated', note: 'Chroma raised toward the sRGB limit', fn: (c, k) => ({ ...c, C: c.C + (maxChroma(c.L, c.h) - c.C) * clamp(0.6 * k, 0, 1) + 0.02 * k }) },
  { kind: 'muted',     group: 'Saturation', label: 'Muted',       note: 'Chroma lowered, same hue',           fn: (c, k) => ({ ...c, C: c.C * (1 - 0.5 * k) }) },
  { kind: 'pastel',    group: 'Mood', label: 'Pastel',            note: 'High lightness, gentle chroma',      fn: (c, k) => ({ ...c, L: 0.86 + 0.04 * (k - 1), C: Math.min(c.C, 0.07 + 0.02 * k) }) },
  { kind: 'deep',      group: 'Mood', label: 'Deep / rich',       note: 'Low lightness, full chroma',         fn: (c, k) => ({ ...c, L: Math.min(c.L, 0.36 - 0.05 * (k - 1)), C: c.C + 0.05 * k }) },
  { kind: 'neon',      group: 'Mood', label: 'Neon / vivid',      note: 'Brightened to the most vivid sRGB allows', fn: (c, k) => ({ ...c, L: clamp(Math.max(c.L, 0.72), 0.65, 0.9), C: 0.4 }) },
  { kind: 'dusty',     group: 'Mood', label: 'Dusty / vintage',   note: 'Grayed, slightly warmed, mid-light', fn: (c, k) => ({ L: clamp(c.L * 0.6 + 0.26, 0.45, 0.75), C: c.C * (0.45 - 0.1 * (k - 1)), h: hueToward(c.h, 60, 0.08 * k) }) },
  { kind: 'neutral',   group: 'Mood', label: 'Soft neutral',      note: 'Almost gray, with a hint of the hue', fn: (c, k) => ({ L: clamp(c.L, 0.35, 0.9), C: Math.min(c.C, 0.03), h: c.h }) },
  { kind: 'accent',    group: 'Surprise', label: 'Unexpected accent', note: 'A vivid hue across the wheel, chosen to stand out', fn: (c, k, r) => ({ L: c.L < 0.6 ? 0.82 : 0.55, C: 0.3, h: wrapHue(c.h + 150 + r.range(-25, 25)) }) }
];

export const VARIATION_KINDS = RECIPES.map(r => ({ kind: r.kind, group: r.group, label: r.label }));

/**
 * @param {string} hex base color
 * @param {{intensity?: number, seed?: number}} opts
 */
export function generateVariations(hex, opts = {}) {
  const base = normalizeHex(hex);
  if (!base) throw new TypeError('Not a HEX color: ' + hex);
  const intensity = clamp(opts.intensity == null ? 0.5 : Number(opts.intensity), 0, 1);
  const seed = opts.seed | 0;
  const k = 0.5 + intensity;                         // 0.5 … 1.5
  const lch = hexToOklch(base);
  const rand = createRandom(base + ':' + seed + ':v' + VARIATION_VERSION);
  const out = [];
  for (const r of RECIPES) {
    let c = r.fn(lch, k, rand);
    if (seed !== 0 && r.kind !== 'accent') {
      c = { L: c.L + rand.range(-0.04, 0.04), C: Math.max(0, c.C * rand.range(0.85, 1.15)), h: wrapHue(c.h + rand.range(-8, 8)) };
    }
    c = { L: clamp(c.L, 0, 1), C: Math.max(0, c.C), h: wrapHue(c.h) };
    const out_hex = oklchToHex(c);
    if (deltaE(out_hex, base) < MIN_DISTANCE) continue;
    if (out.some(v => deltaE(v.hex, out_hex) < MIN_DISTANCE)) continue;
    out.push({ id: `${r.kind}-${out_hex.slice(1)}`, kind: r.kind, group: r.group, label: r.label, note: r.note, hex: out_hex });
  }
  return out;
}

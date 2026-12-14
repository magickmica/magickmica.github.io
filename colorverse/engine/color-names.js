/* ============================================================
   MAGICK MICA COLORVERSE · COLOR NAMES       engine/color-names.js
   ------------------------------------------------------------
   A readable, DESCRIPTIVE name for any color, built from its
   OKLCH lightness, chroma and hue: "Dusty Dark Indigo",
   "Pale Lavender", "Warm Gray". These are suggestions to help
   people talk about a color, not standardized color names.
   ============================================================ */

import { hexToOklch, maxChroma } from './color-utils.js';

/* OKLCH hue bands (degrees). Anchors measured from sRGB primaries:
   red 29, orange 53, amber 84, yellow 110, green 142, cyan 195,
   blue 264, violet 294, magenta 328, pink 349. */
const BANDS = [
  [15, 'Red'], [38, 'Coral'], [48, 'Orange'], [72, 'Amber'], [97, 'Yellow'],
  [122, 'Lime'], [137, 'Green'], [172, 'Teal'], [190, 'Cyan'], [215, 'Sky Blue'],
  [252, 'Blue'], [276, 'Indigo'], [293, 'Violet'], [318, 'Magenta'], [340, 'Pink'], [358, 'Rose']
];
/* band [start, name]: a hue belongs to the band whose start it has passed */
export function hueFamily(h) {
  h = ((h % 360) + 360) % 360;
  if (h < BANDS[0][0]) return 'Rose';
  let name = 'Rose';
  for (const [start, n] of BANDS) { if (h >= start) name = n; }
  return name;
}

/* special names for light or dark ends of some families */
function specialFamily(family, L, rel) {
  if (L >= 0.82 && rel < 0.55) {
    if (family === 'Violet' || family === 'Indigo') return 'Lavender';
    if (family === 'Pink' || family === 'Rose' || family === 'Magenta') return 'Blush';
    if (family === 'Amber' || family === 'Yellow' || family === 'Orange') return 'Cream';
    if (family === 'Teal' || family === 'Green') return 'Mint';
  }
  if ((family === 'Orange' || family === 'Coral' || family === 'Amber') && L < 0.55) return 'Brown';
  if ((family === 'Yellow' || family === 'Lime') && L < 0.6) return 'Olive';
  if (L < 0.5) {
    if ((family === 'Red' || family === 'Rose') && L < 0.42) return 'Burgundy';
    if ((family === 'Blue' || family === 'Sky Blue') && L < 0.36) return 'Navy';
    if (family === 'Green' && L < 0.42) return 'Forest Green';
    if ((family === 'Violet' || family === 'Magenta') && L < 0.4) return 'Plum';
  }
  if ((family === 'Teal' || family === 'Cyan') && L >= 0.78 && rel >= 0.55) return 'Aqua';
  if (family === 'Coral' && L < 0.6) return 'Rust';
  return family;
}

function neutralName(L, C, h) {
  let base =
    L < 0.12 ? 'Black' : L < 0.3 ? 'Charcoal' : L < 0.5 ? 'Graphite' :
    L < 0.7 ? 'Gray' : L < 0.86 ? 'Silver' : L < 0.97 ? 'Off-White' : 'White';
  if (C >= 0.008 && base !== 'Black' && base !== 'White') {
    const warm = h >= 20 && h < 120, cool = h >= 180 && h < 300;
    if (warm) base = 'Warm ' + base; else if (cool) base = 'Cool ' + base;
  }
  return base;
}

/**
 * describeName('#5146A2') -> { name: 'Dark Indigo', family: 'Indigo', neutral: false }
 * Deterministic; never invents metadata beyond what the numbers say.
 */
export function describeName(hex) {
  const { L, C, h } = hexToOklch(hex);
  if (C < 0.025) return { name: neutralName(L, C, h), family: 'Neutral', neutral: true };
  const family = hueFamily(h);
  const max = maxChroma(L, h) || C;
  const rel = Math.min(1, C / max);
  const fam = specialFamily(family, L, rel);
  const words = [];
  if (rel < 0.3) words.push('Dusty');
  else if (rel < 0.5) words.push('Soft');
  const baked = fam !== family;                       // Lavender, Navy… already say how light or dark
  if (rel > 0.9 && C > 0.12 && L > 0.45 && L < 0.92 && (!baked || fam === 'Aqua')) words.push('Vivid');
  if (!baked) {
    if (L < 0.3) words.push('Deep');
    else if (L < 0.45) words.push('Dark');
    else if (L >= 0.88) words.push('Pale');
    else if (L >= 0.75) words.push('Light');
  }
  words.push(fam);
  return { name: words.join(' '), family, neutral: false };
}

export const colorName = hex => describeName(hex).name;

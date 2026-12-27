/* ============================================================
   MAGICK MICA COLORVERSE · PHOTO COLORS     engine/image-palette.js
   ------------------------------------------------------------
   Pure functions, no DOM: give them raw RGBA pixels (what a
   canvas's getImageData returns) and they hand back colors.

     pixelAt(data, width, x, y)        the exact color of one pixel
     averageAt(data, w, h, x, y, r)    the average of a small square
     extractPalette(data, { count })   the photo's main colors

   extractPalette groups pixels in OKLab (so "close" means close to
   the eye), starts from the most common colors and then spreads
   out to the most different ones, so a small bright accent still
   gets a seat next to the big background. Fully deterministic:
   the same picture always gives the same palette, in order of how
   much of the picture each color covers.
   ============================================================ */

import { rgbToHex, rgbToOklab, oklabToLinearRgb, linearToSrgb } from './color-utils.js';

export const IMAGE_PALETTE_VERSION = 1;

const clamp255 = v => Math.max(0, Math.min(255, Math.round(v)));

/** The exact color of one pixel as #RRGGBB, or null outside the picture or on a see-through pixel. */
export function pixelAt(data, width, x, y) {
  x = Math.floor(x); y = Math.floor(y);
  const height = Math.floor(data.length / 4 / width);
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  const i = (y * width + x) * 4;
  if (data[i + 3] < 8) return null;
  return rgbToHex({ r: data[i], g: data[i + 1], b: data[i + 2] });
}

/** Average of the (2r+1)² square around a pixel, skipping see-through pixels. Smooths out photo grain. */
export function averageAt(data, width, height, x, y, r = 1) {
  x = Math.floor(x); y = Math.floor(y);
  let R = 0, G = 0, B = 0, n = 0;
  for (let yy = Math.max(0, y - r); yy <= Math.min(height - 1, y + r); yy++) {
    for (let xx = Math.max(0, x - r); xx <= Math.min(width - 1, x + r); xx++) {
      const i = (yy * width + xx) * 4;
      if (data[i + 3] < 8) continue;
      R += data[i]; G += data[i + 1]; B += data[i + 2]; n++;
    }
  }
  return n ? rgbToHex({ r: R / n, g: G / n, b: B / n }) : null;
}

function labToHex(lab) {
  const lin = oklabToLinearRgb(lab);
  const enc = c => clamp255(255 * linearToSrgb(Math.max(0, Math.min(1, c))));
  return rgbToHex({ r: enc(lin.r), g: enc(lin.g), b: enc(lin.b) });
}

const dist2 = (p, q) => (p.L - q.L) ** 2 + (p.a - q.a) ** 2 + (p.b - q.b) ** 2;

/**
 * The main colors of a picture.
 * data: RGBA bytes. Options: count (2–12, default 6), maxSamples (pixels looked at, default 40 000).
 * → [{ hex, share }] most-covering first; share is 0–1. Empty array if the picture has no visible pixels.
 */
export function extractPalette(data, { count = 6, maxSamples = 40000 } = {}) {
  count = Math.max(2, Math.min(12, Math.round(count) || 6));
  const total = Math.floor(data.length / 4);
  if (!total) return [];
  const step = Math.max(1, Math.floor(total / maxSamples));

  // 1. bucket pixels into a 5-bit-per-channel grid (32 768 cells): fast and loses nothing visible
  const buckets = new Map();
  for (let p = 0; p < total; p += step) {
    const i = p * 4;
    if (data[i + 3] < 128) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    let k = buckets.get(key);
    if (!k) buckets.set(key, k = { r: 0, g: 0, b: 0, n: 0 });
    k.r += r; k.g += g; k.b += b; k.n++;
  }
  if (!buckets.size) return [];

  const pts = [];
  for (const [key, k] of buckets) {
    const lab = rgbToOklab({ r: k.r / k.n, g: k.g / k.n, b: k.b / k.n });
    pts.push({ key, L: lab.L, a: lab.a, b: lab.b, n: k.n });
  }
  // stable order so ties always break the same way
  pts.sort((p, q) => q.n - p.n || p.key - q.key);
  const sampled = pts.reduce((s, p) => s + p.n, 0);

  // 2. seeds: the most common color, then each next seed is the one that is both common and far from the others
  const k = Math.min(count, pts.length);
  const centers = [{ L: pts[0].L, a: pts[0].a, b: pts[0].b }];
  const near = pts.map(p => dist2(p, centers[0]));
  while (centers.length < k) {
    let best = -1, bestScore = -1;
    for (let i = 0; i < pts.length; i++) {
      const score = near[i] * Math.sqrt(pts[i].n);
      if (score > bestScore) { bestScore = score; best = i; }
    }
    if (bestScore <= 0) break;
    const c = { L: pts[best].L, a: pts[best].a, b: pts[best].b };
    centers.push(c);
    for (let i = 0; i < pts.length; i++) near[i] = Math.min(near[i], dist2(pts[i], c));
  }

  // 3. a few rounds of weighted k-means to settle the centers
  const assign = new Int32Array(pts.length);
  for (let round = 0; round < 12; round++) {
    const sum = centers.map(() => ({ L: 0, a: 0, b: 0, n: 0 }));
    let moved = 0;
    for (let i = 0; i < pts.length; i++) {
      let bi = 0, bd = Infinity;
      for (let c = 0; c < centers.length; c++) { const d = dist2(pts[i], centers[c]); if (d < bd) { bd = d; bi = c; } }
      if (assign[i] !== bi) moved++;
      assign[i] = bi;
      const s = sum[bi], w = pts[i].n;
      s.L += pts[i].L * w; s.a += pts[i].a * w; s.b += pts[i].b * w; s.n += w;
    }
    sum.forEach((s, c) => { if (s.n) centers[c] = { L: s.L / s.n, a: s.a / s.n, b: s.b / s.n, n: s.n }; else centers[c].n = 0; });
    if (round > 0 && !moved) break;
  }

  // 4. to HEX, merge any that landed on the same HEX, most-covering first
  const out = new Map();
  for (const c of centers) {
    if (!c.n) continue;
    const hex = labToHex(c);
    out.set(hex, (out.get(hex) || 0) + c.n);
  }
  return [...out].map(([hex, n]) => ({ hex, share: n / sampled }))
    .sort((p, q) => q.share - p.share || (p.hex < q.hex ? -1 : 1));
}

/** A short, stable id for a palette built from a picture (the same colors give the same id). */
export function photoPaletteId(colors) {
  let h = 2166136261;
  for (const ch of colors.map(c => c.hex).join('')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return 'photo-' + (h >>> 0).toString(36);
}

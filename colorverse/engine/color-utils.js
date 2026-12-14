/* ============================================================
   MAGICK MICA COLORVERSE · COLOR UTILITIES   engine/color-utils.js
   ------------------------------------------------------------
   Pure color math. No DOM, no network, no dependencies, so any
   Magick Mica page can import it:
       import { parseHex, hexToOklch } from '/colorverse/engine/color-utils.js';

   Conventions
     hex   '#RRGGBB', uppercase (normalizeHex makes it so)
     rgb   { r, g, b }       0–255 integers
     hsl   { h, s, l }       h 0–360, s and l 0–100
     hsv   { h, s, v }       h 0–360, s and v 0–100
     cmyk  { c, m, y, k }    0–100, a naive screen-to-ink formula
                             (APPROXIMATE, not print-production accurate)
     oklab { L, a, b }       L 0–1
     oklch { L, C, h }       L 0–1, C ≥ 0 (≈0.37 max in sRGB), h 0–360

   OKLab/OKLCH follow Björn Ottosson's published matrices (2020).
   Colors pushed outside sRGB are brought back by lowering chroma
   at the same lightness and hue (gamut mapping), never by clipping
   channels, so hue and lightness stay true.
   ============================================================ */

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const round = (x, d = 0) => { const p = 10 ** d; return Math.round(x * p) / p; };
export const wrapHue = h => ((h % 360) + 360) % 360;

/* ── HEX ─────────────────────────────────────────────────── */

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * '#abc' | 'abc' | '#AABBCC' | ' aabbcc ' -> '#AABBCC', or null if not a hex color.
 */
export function normalizeHex(input) {
  if (typeof input !== 'string') return null;
  const m = input.trim().match(HEX_RE);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return '#' + h.toUpperCase();
}
export const isHex = input => normalizeHex(input) !== null;

/** Friendly reason a HEX entry was refused, or null if it's fine. */
export function hexError(input) {
  const s = String(input == null ? '' : input).trim();
  if (!s) return 'Type a HEX color, like #5146A2.';
  if (normalizeHex(s)) return null;
  const body = s.replace(/^#/, '');
  if (/[^0-9a-f]/i.test(body)) return 'HEX colors use only 0–9 and A–F.';
  return 'Use 3 or 6 characters after the #, like #5AF or #5146A2.';
}

export function hexToRgb(hex) {
  const h = normalizeHex(hex);
  if (!h) throw new TypeError('Not a HEX color: ' + hex);
  return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) };
}

export function rgbToHex({ r, g, b }) {
  const to2 = v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return ('#' + to2(r) + to2(g) + to2(b)).toUpperCase();
}

/* ── HSL / HSV ───────────────────────────────────────────── */

export function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return { h: wrapHue(h), s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }) {
  h = wrapHue(h); s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return { r: Math.round((r1 + m) * 255), g: Math.round((g1 + m) * 255), b: Math.round((b1 + m) * 255) };
}

export function rgbToHsv({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const { h } = rgbToHsl({ r: r * 255, g: g * 255, b: b * 255 });
  return { h, s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
}

/** Naive RGB -> CMYK. A screen approximation only; real print needs an ICC profile. */
export function rgbToCmyk({ r, g, b }) {
  const r1 = r / 255, g1 = g / 255, b1 = b / 255;
  const k = 1 - Math.max(r1, g1, b1);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: ((1 - r1 - k) / (1 - k)) * 100,
    m: ((1 - g1 - k) / (1 - k)) * 100,
    y: ((1 - b1 - k) / (1 - k)) * 100,
    k: k * 100
  };
}

/* ── OKLab / OKLCH ───────────────────────────────────────── */

export const srgbToLinear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const linearToSrgb = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function rgbToOklab({ r, g, b }) {
  const R = srgbToLinear(r / 255), G = srgbToLinear(g / 255), B = srgbToLinear(b / 255);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
  };
}

/** OKLab -> linear sRGB (unclamped; values outside 0–1 mean out of gamut). */
export function oklabToLinearRgb({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  };
}

export function oklabToOklch({ L, a, b }) {
  const C = Math.hypot(a, b);
  return { L, C, h: C < 1e-6 ? 0 : wrapHue((Math.atan2(b, a) * 180) / Math.PI) };
}
export function oklchToOklab({ L, C, h }) {
  const r = (wrapHue(h) * Math.PI) / 180;
  return { L, a: C * Math.cos(r), b: C * Math.sin(r) };
}

export const rgbToOklch = rgb => oklabToOklch(rgbToOklab(rgb));
export const hexToOklch = hex => rgbToOklch(hexToRgb(hex));

const EPS = 1e-4;
export function inGamutLinear({ r, g, b }) {
  return r >= -EPS && r <= 1 + EPS && g >= -EPS && g <= 1 + EPS && b >= -EPS && b <= 1 + EPS;
}
export const oklchInGamut = lch => inGamutLinear(oklabToLinearRgb(oklchToOklab(lch)));

/**
 * Bring an OKLCH color into sRGB by lowering chroma only (binary search),
 * keeping lightness and hue. Returns { L, C, h } that fits.
 */
export function gamutMapOklch({ L, C, h }) {
  L = clamp(L, 0, 1); C = Math.max(0, C); h = wrapHue(h);
  if (L <= 0) return { L: 0, C: 0, h };
  if (L >= 1) return { L: 1, C: 0, h };
  if (oklchInGamut({ L, C, h })) return { L, C, h };
  let lo = 0, hi = C;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (oklchInGamut({ L, C: mid, h })) lo = mid; else hi = mid;
  }
  return { L, C: lo, h };
}

export function oklchToRgb(lch) {
  const m = gamutMapOklch(lch);
  const lin = oklabToLinearRgb(oklchToOklab(m));
  const to255 = v => clamp(Math.round(linearToSrgb(clamp(v, 0, 1)) * 255), 0, 255);
  return { r: to255(lin.r), g: to255(lin.g), b: to255(lin.b) };
}
export const oklchToHex = lch => rgbToHex(oklchToRgb(lch));

/** The largest chroma sRGB can show at this lightness and hue. */
export function maxChroma(L, h) {
  return gamutMapOklch({ L, C: 0.4, h }).C;
}

/** Perceptual distance (Euclidean in OKLab). ≈0.02 is barely noticeable. */
export function deltaE(hexA, hexB) {
  const a = rgbToOklab(hexToRgb(hexA)), b = rgbToOklab(hexToRgb(hexB));
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

/* ── Parsing typed RGB / HSL ─────────────────────────────── */

const NUM = '\\s*(-?\\d+(?:\\.\\d+)?)\\s*';

/** 'rgb(81, 70, 162)' | '81 70 162' | '81,70,162' -> { r, g, b } or null. */
export function parseRgb(input) {
  const s = String(input || '').trim();
  const m = s.match(new RegExp('^(?:rgba?\\()?' + NUM + '[,\\s]' + NUM + '[,\\s]' + NUM + '\\)?$', 'i'));
  if (!m) return null;
  const v = m.slice(1, 4).map(Number);
  if (v.some(x => !Number.isFinite(x) || x < 0 || x > 255)) return null;
  return { r: Math.round(v[0]), g: Math.round(v[1]), b: Math.round(v[2]) };
}

/** 'hsl(245, 40%, 45%)' | '245 40 45' -> { h, s, l } or null. */
export function parseHsl(input) {
  const s = String(input || '').trim();
  const P = '\\s*(-?\\d+(?:\\.\\d+)?)%?\\s*';
  const m = s.match(new RegExp('^(?:hsla?\\()?' + NUM + '(?:deg)?[,\\s]' + P + '[,\\s]' + P + '\\)?$', 'i'));
  if (!m) return null;
  const [h, sat, l] = m.slice(1, 4).map(Number);
  if (![h, sat, l].every(Number.isFinite) || sat < 0 || sat > 100 || l < 0 || l > 100) return null;
  return { h: wrapHue(h), s: sat, l };
}

/* ── Formatting ──────────────────────────────────────────── */

export const formatRgb = ({ r, g, b }) => `rgb(${r}, ${g}, ${b})`;
export const formatHsl = hsl => { const { h, s, l } = roundHsl(hsl); return `hsl(${h}, ${s}%, ${l}%)`; };
export const formatHsv = ({ h, s, v }) => `hsv(${round(h) % 360}, ${round(s)}%, ${round(v)}%)`;
export const formatCmyk = ({ c, m, y, k }) => `cmyk(${round(c)}%, ${round(m)}%, ${round(y)}%, ${round(k)}%)`;
export const formatOklch = ({ L, C, h }) => `oklch(${round(L * 100, 1)}% ${round(C, 3)} ${round(h, 1)})`;

/** Rounded whole-number HSL, as stored on a color record. */
export const roundHsl = ({ h, s, l }) => ({ h: round(h) % 360, s: round(s), l: round(l) });

/**
 * Everything about one color, ready to show or store.
 * Throws on an invalid HEX; check with normalizeHex first.
 */
export function describeColor(hexInput) {
  const hex = normalizeHex(hexInput);
  if (!hex) throw new TypeError('Not a HEX color: ' + hexInput);
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb), hsv = rgbToHsv(rgb), cmyk = rgbToCmyk(rgb), oklch = rgbToOklch(rgb);
  return {
    hex, rgb, hsl: roundHsl(hsl), hsv, cmyk, oklch,
    text: { hex, rgb: formatRgb(rgb), hsl: formatHsl(hsl), hsv: formatHsv(hsv), cmyk: formatCmyk(cmyk), oklch: formatOklch(oklch) }
  };
}

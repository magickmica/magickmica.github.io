/* ============================================================
   MAGICK MICA COLORVERSE · CONTRAST              engine/contrast.js
   ------------------------------------------------------------
   WCAG 2.x relative luminance and contrast ratio, plus helpers
   that suggest an accessible alternative when a pair fails.

   These check two SOLID colors only. Gradients, images, opacity,
   shadows and thin or decorative type need their own checks.
   ============================================================ */

import { hexToRgb, normalizeHex, hexToOklch, oklchToHex } from './color-utils.js';

/** WCAG 2.x thresholds. "Large" = 24px regular, or 18.66px (14pt) bold and up. */
export const WCAG = Object.freeze({ AA_NORMAL: 4.5, AA_LARGE: 3, AAA_NORMAL: 7, AAA_LARGE: 4.5 });

/** WCAG relative luminance, 0 (black) to 1 (white). Uses the 0.04045 sRGB threshold. */
export function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Contrast ratio between two colors, 1 to 21. Order doesn't matter. */
export function contrastRatio(hexA, hexB) {
  const a = relativeLuminance(hexA), b = relativeLuminance(hexB);
  const hi = Math.max(a, b), lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Pass/fail for each WCAG level. Compared on the unrounded ratio
 * (WCAG gives no rounding rule; 4.499 fails AA).
 */
export function wcagResults(ratio) {
  return {
    ratio,
    ratioText: (Math.floor(ratio * 100) / 100).toFixed(2) + ':1',
    aaNormal: ratio >= WCAG.AA_NORMAL,
    aaLarge: ratio >= WCAG.AA_LARGE,
    aaaNormal: ratio >= WCAG.AAA_NORMAL,
    aaaLarge: ratio >= WCAG.AAA_LARGE
  };
}

export const checkPair = (fg, bg) => wcagResults(contrastRatio(fg, bg));

/** Whether black or white text reads better on this background, with both ratios. */
export function bestTextOn(bgHex) {
  const onWhite = contrastRatio('#FFFFFF', bgHex), onBlack = contrastRatio('#000000', bgHex);
  return onWhite >= onBlack
    ? { hex: '#FFFFFF', label: 'white', ratio: onWhite, other: { hex: '#000000', ratio: onBlack } }
    : { hex: '#000000', label: 'black', ratio: onBlack, other: { hex: '#FFFFFF', ratio: onWhite } };
}

/**
 * The closest version of `fgHex` (same hue, chroma kept where sRGB allows)
 * that reaches `target` contrast on `bgHex`, by moving OKLCH lightness
 * toward whichever end can get there with the smaller change.
 * Returns { hex, ratio, direction: 'lighter'|'darker' } or null if impossible.
 */
export function suggestAccessible(fgHex, bgHex, target = WCAG.AA_NORMAL) {
  const fg = normalizeHex(fgHex), bg = normalizeHex(bgHex);
  if (!fg || !bg) return null;
  if (contrastRatio(fg, bg) >= target) return { hex: fg, ratio: contrastRatio(fg, bg), direction: 'none' };
  const lch = hexToOklch(fg);
  const tryDir = toward => {
    const end = toward === 'lighter' ? 1 : 0;
    const endHex = oklchToHex({ ...lch, L: end });
    if (contrastRatio(endHex, bg) < target) return null;
    let near = lch.L, far = end;                 // near fails, far passes
    for (let i = 0; i < 30; i++) {
      const mid = (near + far) / 2;
      if (contrastRatio(oklchToHex({ ...lch, L: mid }), bg) >= target) far = mid; else near = mid;
    }
    // rounding to 8-bit can land a hair short; nudge until it truly passes
    let L = far, hex = oklchToHex({ ...lch, L });
    for (let i = 0; i < 40 && contrastRatio(hex, bg) < target; i++) {
      L = toward === 'lighter' ? Math.min(1, L + 0.002) : Math.max(0, L - 0.002);
      hex = oklchToHex({ ...lch, L });
    }
    return contrastRatio(hex, bg) >= target ? { hex, ratio: contrastRatio(hex, bg), direction: toward, shift: Math.abs(L - lch.L) } : null;
  };
  const options = [tryDir('lighter'), tryDir('darker')].filter(Boolean);
  if (!options.length) return null;
  options.sort((a, b) => a.shift - b.shift);
  const { hex, ratio, direction } = options[0];
  return { hex, ratio, direction };
}

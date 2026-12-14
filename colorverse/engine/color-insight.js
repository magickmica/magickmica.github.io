/* ============================================================
   MAGICK MICA COLORVERSE · COLOR INSIGHT      engine/color-insight.js
   ------------------------------------------------------------
   Plain-language descriptions built only from the numbers:
     describeCharacter(hex)  one color: lightness, chroma, temperature,
                             best text color
     explainPalette(colors)  a set of colors: value range, temperature
                             mix, chroma, readable pairs inside it
     pairMatrix(hexes)       every ordered pair's WCAG result
   Nothing here invents meaning (no moods, no symbolism): every
   word maps to a measured value.
   ============================================================ */

import { normalizeHex, hexToOklch, maxChroma } from './color-utils.js';
import { describeName } from './color-names.js';
import { contrastRatio, wcagResults, bestTextOn, WCAG } from './contrast.js';

const pct = x => Math.round(x * 100) + '%';
const ratioText = r => (Math.floor(r * 100) / 100).toFixed(2) + ':1';

/** 'warm' | 'cool' | 'between' for a hue in degrees (OKLCH). */
export function temperature(h) {
  h = ((h % 360) + 360) % 360;
  if (h >= 20 && h < 120) return 'warm';
  if (h >= 180 && h < 300) return 'cool';
  return 'between';
}

export function lightnessWord(L) {
  return L < 0.3 ? 'very dark' : L < 0.45 ? 'dark' : L < 0.7 ? 'mid-tone' : L < 0.86 ? 'light' : 'very light';
}

/** How much of the available chroma (for this lightness and hue on screen) the color uses. */
export function chromaWord(rel, C) {
  if (C < 0.025) return 'neutral';
  return rel < 0.3 ? 'muted' : rel < 0.6 ? 'moderate' : rel < 0.9 ? 'rich' : 'at full strength';
}

/**
 * describeCharacter('#5146A2') ->
 *   { name, lightness:'dark', chroma:'rich', temperature:'cool', relChroma, L, C, h,
 *     text:{hex,label,ratio}, sentence }
 */
export function describeCharacter(hexIn) {
  const hex = normalizeHex(hexIn);
  if (!hex) return null;
  const { L, C, h } = hexToOklch(hex);
  const { name, neutral } = describeName(hex);
  const max = maxChroma(L, h) || C || 1;
  const rel = Math.min(1, C / max);
  const light = lightnessWord(L), chroma = chromaWord(rel, C);
  const temp = neutral ? (C >= 0.008 ? temperature(h) : 'none') : temperature(h);
  const text = bestTextOn(hex);
  const hueBit = neutral
    ? (temp === 'none' ? 'no visible hue' : `a faint ${temp === 'between' ? '' : temp + ' '}tint`)
    : `${temp === 'between' ? 'hue between warm and cool' : temp + ' hue'} ${Math.round(h)}°, ${chroma} chroma (${pct(rel)} of the screen maximum)`;
  const sentence = `${light[0].toUpperCase() + light.slice(1)} (lightness ${pct(L)}), ${hueBit}. ` +
    `${text.label === 'white' ? 'White' : 'Black'} text reads best on it (${ratioText(text.ratio)}).`;
  return { hex, name, lightness: light, chroma, temperature: temp, relChroma: rel, L, C, h, text, sentence };
}

/** Every ordered pair (text on background) of distinct colors, with WCAG results. */
export function pairMatrix(hexesIn) {
  const hexes = [...new Set(hexesIn.map(normalizeHex).filter(Boolean))];
  const rows = hexes.map(fg => hexes.map(bg => fg === bg ? null : { fg, bg, ...wcagResults(contrastRatio(fg, bg)) }));
  return { hexes, rows };
}

/**
 * Facts about a group of colors (a palette or a basket).
 * colors: [hex] or [{hex}]. Returns { lines: [string], best, passingAA, pairCount, … }
 */
export function explainPalette(colorsIn) {
  const hexes = [...new Set(colorsIn.map(c => normalizeHex(typeof c === 'string' ? c : c && c.hex)).filter(Boolean))];
  if (!hexes.length) return { lines: [], hexes };
  const info = hexes.map(hex => ({ hex, ...hexToOklch(hex), name: describeName(hex).name, neutral: describeName(hex).neutral }));
  const byL = [...info].sort((a, b) => a.L - b.L);
  const dark = byL[0], light = byL[byL.length - 1];
  const lines = [];

  if (hexes.length === 1) {
    lines.push('A single color: pair it with a much lighter or darker color for text.');
  } else {
    const spread = light.L - dark.L;
    const spreadWord = spread < 0.2 ? 'narrow' : spread < 0.45 ? 'moderate' : 'wide';
    lines.push(`Value range is ${spreadWord}: ${dark.name} (${dark.hex}, lightness ${pct(dark.L)}) to ${light.name} (${light.hex}, ${pct(light.L)}).`);
  }

  const temps = { warm: 0, cool: 0, between: 0, neutral: 0 };
  for (const c of info) temps[c.neutral ? 'neutral' : temperature(c.h)]++;
  const parts = Object.entries(temps).filter(([, n]) => n).map(([k, n]) => `${n} ${k === 'between' ? 'between warm and cool' : k}`);
  lines.push(`Temperature: ${parts.join(', ')}.`);

  const rels = info.filter(c => !c.neutral).map(c => Math.min(1, c.C / (maxChroma(c.L, c.h) || c.C || 1)));
  if (rels.length) {
    const avg = rels.reduce((a, b) => a + b, 0) / rels.length;
    lines.push(`Chroma: mostly ${chromaWord(avg, 1)} on average (${pct(avg)} of what a screen can show)${temps.neutral ? `, plus ${temps.neutral} neutral${temps.neutral > 1 ? 's' : ''}` : ''}.`);
  } else {
    lines.push('Chroma: all neutrals.');
  }

  let best = null, passingAA = 0, passingLarge = 0, pairCount = 0;
  for (let i = 0; i < hexes.length; i++) for (let j = i + 1; j < hexes.length; j++) {
    const r = contrastRatio(hexes[i], hexes[j]);
    pairCount++;
    if (r >= WCAG.AA_NORMAL) passingAA++;
    if (r >= WCAG.AA_LARGE) passingLarge++;
    if (!best || r > best.ratio) {
      const [fg, bg] = hexToOklch(hexes[i]).L < hexToOklch(hexes[j]).L ? [hexes[i], hexes[j]] : [hexes[j], hexes[i]];
      best = { fg, bg, ratio: r };
    }
  }
  if (pairCount) {
    lines.push(`Readable pairs inside: ${passingAA} of ${pairCount} pass AA for body text (4.5:1), ${passingLarge} pass for large text (3:1).`);
    lines.push(`Strongest pair: ${best.fg} on ${best.bg} at ${ratioText(best.ratio)}${best.ratio >= WCAG.AA_NORMAL ? '' : '. No pair here is safe for body text; add a much darker or lighter color for text'}.`);
  }
  return { lines, hexes, best, passingAA, passingLarge, pairCount };
}

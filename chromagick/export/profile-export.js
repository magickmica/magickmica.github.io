/* ============================================================
   MAGICK MICA CHROMAGICK · PROFILE EXPORT   export/profile-export.js
   ------------------------------------------------------------
   Turns a ColorProfile into text. Pure: no DOM, no saving.
   Saving and copying go through the site's shared export module
   (wonder-machine/shared/export.js saveBlob + safeFilename) and
   share.js copyText, so there is one save path on the site.

     toMarkdown(profile, { exportedAt })  human + AI context file
     toJSON(profile, { exportedAt })      structured data, re-importable
     exportFilename(profile, 'md'|'json')

   The Markdown ends with the same JSON in a fenced block marked
   `colorverse-profile`, so a .md file can be imported back with
   nothing lost.
   ============================================================ */

import { SCHEMA_VERSION, ROLES, allColors, countColors } from '../model/profile-model.js';
import { contrastRatio, wcagResults, bestTextOn } from '../engine/contrast.js';
import { formatRgb, formatHsl } from '../engine/color-utils.js';
import { PALETTE_VERSION } from '../engine/palette-engine.js';
import { VARIATION_VERSION } from '../engine/variation-engine.js';

// still "colorverse" (the lab's name before 27 Dec 2026) so files exported before the rename import exactly
export const EXPORT_FORMAT = 'magick-mica-colorverse';
export const MD_DATA_FENCE = 'colorverse-profile';

/* text going into Markdown: one line, no table-breaking pipes, no HTML */
const inline = v => String(v ?? '').replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').replace(/</g, '&lt;').trim();
const dash = v => (v && String(v).trim() ? inline(v) : '—');

/** The structured export: one envelope, one or more profiles. */
export function toJSONObject(profiles, { exportedAt = new Date().toISOString() } = {}) {
  const list = Array.isArray(profiles) ? profiles : [profiles];
  return {
    format: EXPORT_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    generator: { name: 'Magick Mica Chromagick', url: 'https://magickmica.github.io/chromagick/', paletteEngine: PALETTE_VERSION, variationEngine: VARIATION_VERSION },
    profiles: list.map(p => JSON.parse(JSON.stringify(p)))
  };
}
export const toJSON = (profiles, opts) => JSON.stringify(toJSONObject(profiles, opts), null, 2) + '\n';

/** Pairs worth testing: every text-ish role against every ground role. */
export function testedPairs(profile) {
  const cols = allColors(profile);
  const fg = cols.filter(c => ['Text', 'Primary', 'Accent', 'Highlight', 'Secondary'].includes(c.role));
  const bg = cols.filter(c => ['Background', 'Surface'].includes(c.role));
  const pairs = [], seen = new Set();
  for (const f of fg) for (const b of bg) {
    const key = f.hex + b.hex;
    if (f.hex === b.hex || seen.has(key)) continue;
    seen.add(key);
    pairs.push({ fg: f, bg: b, ...wcagResults(contrastRatio(f.hex, b.hex)) });
  }
  return pairs;
}

const yes = b => (b ? 'Pass' : 'Fail');

export function toMarkdown(profile, { exportedAt = new Date().toISOString() } = {}) {
  const p = profile, L = [];
  const roleOrder = c => { const i = ROLES.indexOf(c.role); return i < 0 ? 99 : i; };
  const all = allColors(p);
  const withRole = all.filter(c => c.role).sort((a, b) => roleOrder(a) - roleOrder(b));
  const n = countColors(p);
  const unique = [...new Set(all.map(c => c.hex))];

  L.push(`# COLOR PROFILE: ${inline(p.name)}`, '');
  if (p.sample) L.push('> This profile started from the Chromagick sample.', '');

  L.push('## Project');
  L.push(`- Brand / Project: ${dash(p.projectName)}`);
  L.push(`- Description: ${dash(p.description)}`);
  L.push(`- Creative direction: ${dash(p.creativeDirection)}`);
  L.push(`- Mood keywords: ${p.moodKeywords?.length ? p.moodKeywords.map(inline).join(', ') : '—'}`);
  L.push(`- Colors in profile: ${n} (${p.colors.length} single, ${p.palettes.length} palette${p.palettes.length === 1 ? '' : 's'})`);
  L.push(`- Profile version: Chromagick schema ${SCHEMA_VERSION} (palette engine ${PALETTE_VERSION}, variation engine ${VARIATION_VERSION})`);
  L.push(`- Exported: ${exportedAt}`, '');

  L.push('## Palette Overview');
  L.push(unique.length ? unique.map(h => `\`${h}\``).join(' · ') : 'No colors collected yet.', '');

  L.push('## Color System', '');
  if (withRole.length) {
    L.push('| Role | Color | HEX | RGB | HSL |', '|---|---|---|---|---|');
    for (const c of withRole) L.push(`| ${c.role} | ${inline(c.name)} | ${c.hex} | ${formatRgb(c.rgb)} | ${formatHsl(c.hsl)} |`);
  } else L.push('No roles assigned yet. Every color below is available; none is designated Primary, Background, Text and so on.');
  L.push('');

  const colorBlock = c => {
    const out = [`### ${inline(c.name)} — ${c.hex}`,
      `- HEX: ${c.hex}`, `- RGB: ${formatRgb(c.rgb)}`, `- HSL: ${formatHsl(c.hsl)}`, `- Role: ${dash(c.role)}`];
    if (c.sourcePaletteName || c.sourceHarmony) out.push(`- Source: ${[c.sourcePaletteName, c.sourceHarmony].filter(Boolean).map(inline).join(' · ')}`);
    out.push(`- Notes: ${dash(c.notes)}`, '');
    return out;
  };
  L.push('## Colors');
  L.push('Color names are descriptive suggestions, not standardized names. The HEX value is the source of truth.', '');
  if (p.colors.length) p.colors.forEach(c => L.push(...colorBlock(c)));
  else L.push('No single colors (see palettes).', '');

  L.push('## Collected Palettes', '');
  if (!p.palettes.length) L.push('No palettes collected.', '');
  for (const pal of p.palettes) {
    L.push(`### ${inline(pal.name)}`);
    L.push(`- Harmony: ${inline(pal.harmonyLabel || pal.harmony)}`);
    if (pal.baseHex) L.push(`- Built from: ${pal.baseHex}${pal.seed ? ` (remix seed ${pal.seed})` : ''}`);
    L.push(`- Description: ${dash(pal.description)}`);
    if (pal.notes) L.push(`- Notes: ${inline(pal.notes)}`);
    L.push('- Colors:');
    for (const c of pal.colors) {
      const extra = [c.role ? `role: ${c.role}` : '', c.notes ? inline(c.notes) : ''].filter(Boolean).join('; ');
      L.push(`  - ${inline(c.name)} — ${c.hex} · ${formatRgb(c.rgb)} · ${formatHsl(c.hsl)}${extra ? ` (${extra})` : ''}`);
    }
    L.push('');
  }

  L.push('## Contrast and Accessibility', '');
  const pairs = testedPairs(p);
  if (pairs.length) {
    L.push('WCAG 2.x contrast for each foreground role on each background or surface role:', '');
    L.push('| Foreground | Background | Ratio | AA text | AA large | AAA text |', '|---|---|---|---|---|---|');
    for (const r of pairs) L.push(`| ${r.fg.role}: ${inline(r.fg.name)} ${r.fg.hex} | ${r.bg.role}: ${inline(r.bg.name)} ${r.bg.hex} | ${r.ratioText} | ${yes(r.aaNormal)} | ${yes(r.aaLarge)} | ${yes(r.aaaNormal)} |`);
  } else {
    L.push('No pairs tested: assign Text, Primary or Accent roles and a Background or Surface role to get a contrast table.');
  }
  L.push('');
  L.push('Readable text on each color:');
  for (const h of unique) { const t = bestTextOn(h); L.push(`- ${h}: ${t.label} text, ${(Math.floor(t.ratio * 100) / 100).toFixed(2)}:1`); }
  L.push('', 'These results cover the listed solid colors only. Gradients, images, transparency and thin or decorative type need their own checks. One passing pair does not make the whole palette accessible.', '');

  L.push('## Creative Usage Guidance');
  if (p.usageGuidance?.length) p.usageGuidance.forEach(g => L.push(`- ${inline(g)}`));
  else L.push('- No usage guidance written yet.');
  L.push('');

  L.push('## Constraints');
  if (p.constraints?.length) p.constraints.forEach(g => L.push(`- ${inline(g)}`));
  else L.push('- No colors to avoid listed.');
  L.push('- Do not alter: every HEX value in this profile.', '');

  L.push('## Instructions for AI Tools');
  L.push('Use this color profile as the visual source of truth.');
  L.push('Preserve the supplied HEX values exactly.');
  L.push('Do not substitute, reinterpret, or introduce colors outside the profile unless explicitly asked.');
  if (withRole.length) L.push('Respect the role assignments in the Color System table (for example, use the Background color for backgrounds and the Text color for body text).');
  if (p.constraints?.length) L.push('Follow every item under Constraints.');
  L.push('When creating a new palette, identify proposed additions separately and do not silently modify the approved colors.', '');

  L.push('---', `Exported from Magick Mica Chromagick on ${exportedAt}.`, '');
  L.push('<details><summary>Machine-readable copy (lets Chromagick import this file)</summary>', '');
  // backticks are escaped inside the JSON so no name can close the fence early
  L.push('```' + MD_DATA_FENCE, JSON.stringify(toJSONObject(p, { exportedAt })).replace(/`/g, '\\u0060'), '```', '', '</details>', '');
  return L.join('\n');
}

/** 'Synthwave Night' -> 'synthwave-night-color-profile.md' (filename cleaned by the shared safeFilename later) */
export function exportBaseName(profile) {
  return `${profile.name || 'chromagick'} color profile`;
}

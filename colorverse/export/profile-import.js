/* ============================================================
   MAGICK MICA COLORVERSE · PROFILE IMPORT   export/profile-import.js
   ------------------------------------------------------------
   Reads a file someone chose (or pasted text) and returns the
   profiles inside, validated, WITHOUT saving anything. The page
   shows a preview and the visitor decides what happens next.

     parseImport(text, { filename }) ->
       { ok: true,  kind, profiles: ColorProfile[], warnings: string[] }
       { ok: false, error: 'friendly sentence' }

   Accepts
     .json  a Colorverse export, one profile, or an array of profiles
     .md    a Colorverse Markdown export (reads its embedded data);
            any other Markdown or text: collects the HEX codes it
            finds as single colors, and says so
   Every profile goes through migrateProfile, so nothing unchecked
   ever reaches storage.
   ============================================================ */

import { migrateProfile, makeProfile } from '../model/profile-model.js';
import { normalizeHex } from '../engine/color-utils.js';
import { EXPORT_FORMAT, MD_DATA_FENCE } from './profile-export.js';

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

function fromData(data) {
  let list, kind;
  if (Array.isArray(data)) { list = data; kind = 'profile list'; }
  else if (data && typeof data === 'object' && Array.isArray(data.profiles)) {
    if (data.format && data.format !== EXPORT_FORMAT) throw new Error('This JSON file isn’t a Colorverse export.');
    list = data.profiles; kind = 'Colorverse export';
  } else if (data && typeof data === 'object' && (Array.isArray(data.colors) || Array.isArray(data.palettes))) { list = [data]; kind = 'single profile'; }
  else throw new Error('This JSON doesn’t contain any Colorverse profiles.');
  const profiles = [], warnings = [];
  list.forEach((raw, i) => {
    try { profiles.push(migrateProfile(raw)); }
    catch (e) { warnings.push(`Profile ${i + 1} was skipped: ${e.message}`); }
  });
  if (!profiles.length) throw new Error(warnings[0] || 'No usable profiles were found.');
  return { kind, profiles, warnings };
}

export function parseImport(text, { filename = '' } = {}) {
  try {
    if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'The file is empty.' };
    if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: 'That file is larger than 2 MB, which is too big for a color profile.' };
    const trimmed = text.replace(/^﻿/, '').trim();

    // JSON first if it looks like JSON
    if (/\.json$/i.test(filename) || /^[[{]/.test(trimmed)) {
      let data;
      try { data = JSON.parse(trimmed); }
      catch (e) { return { ok: false, error: 'This file isn’t valid JSON, so it can’t be read. Try exporting it from Colorverse again.' }; }
      return { ok: true, ...fromData(data) };
    }

    // Markdown export with embedded data
    const fence = trimmed.match(new RegExp('```' + MD_DATA_FENCE + '\\s*\\n([\\s\\S]*?)\\n```'));
    if (fence) {
      let data;
      try { data = JSON.parse(fence[1]); }
      catch (e) { return { ok: false, error: 'The data inside this Markdown file is damaged. The readable part is fine, but it can’t be imported exactly.' }; }
      const r = fromData(data);
      return { ok: true, ...r, kind: 'Colorverse Markdown export' };
    }

    // Any other text: gather HEX codes in order, once each
    const seen = new Set(), colors = [];
    for (const m of trimmed.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)) {
      const h = normalizeHex(m[0]); if (h && !seen.has(h)) { seen.add(h); colors.push({ hex: h }); }
      if (colors.length >= 500) break;
    }
    if (!colors.length) return { ok: false, error: 'No Colorverse data or HEX colors were found in this file.' };
    const title = (trimmed.match(/^#\s+(?:COLOR PROFILE:\s*)?(.+)$/m) || [])[1];
    const profile = makeProfile({ name: (title || filename.replace(/\.[a-z0-9]+$/i, '') || 'Imported colors').trim(), colors });
    return { ok: true, kind: 'HEX codes from text', profiles: [profile],
      warnings: [`This file has no Colorverse data, so only its ${colors.length} HEX color${colors.length === 1 ? '' : 's'} were collected. Names, roles and notes weren’t read.`] };
  } catch (e) {
    return { ok: false, error: e.message || 'This file couldn’t be read.' };
  }
}

/* ============================================================
   MAGICK MICA COLORVERSE · PROFILE MODEL     model/profile-model.js
   ------------------------------------------------------------
   The versioned data shapes for collected colors, palettes and
   color profiles, plus validation and migration. Pure: no DOM,
   no storage. The same shapes are what Phase 3 exports as JSON.

     ColorRecord   { id, hex, rgb, hsl, name?, role?, notes?,
                     sourcePaletteId?, sourcePaletteName?, sourceHarmony? }
     PaletteRecord { id, name, harmony, harmonyLabel?, description?,
                     baseHex?, seed?, engineVersion?, colors: ColorRecord[], notes? }
     ColorProfile  { schemaVersion, id, name, projectName?, description?,
                     creativeDirection?, moodKeywords[], constraints[],
                     usageGuidance[], colors: ColorRecord[],
                     palettes: PaletteRecord[], createdAt, updatedAt, sample? }

   `colors` are single colors collected on their own; each palette
   keeps its own colors so the relationship survives.
   ============================================================ */

import { normalizeHex, hexToRgb, rgbToHsl, roundHsl } from '../engine/color-utils.js';
import { colorName } from '../engine/color-names.js';

export const SCHEMA_VERSION = 1;
export const ROLES = Object.freeze(['Primary', 'Secondary', 'Accent', 'Background', 'Surface', 'Text', 'Highlight', 'Other']);
export const LIMITS = Object.freeze({ name: 120, text: 2000, note: 1000, tag: 40, tags: 30, list: 40, colors: 500, palettes: 200 });

let counter = 0;
/** Short unique id. Uses crypto when present; the counter keeps ids unique within a session either way. */
export function newId(prefix = 'c') {
  let r = '';
  try { r = (globalThis.crypto && globalThis.crypto.randomUUID) ? globalThis.crypto.randomUUID().slice(0, 8) : ''; } catch (e) {}
  if (!r) r = Math.random().toString(36).slice(2, 10);
  counter = (counter + 1) % 1e6;
  return `${prefix}_${r}${counter.toString(36)}`;
}

const str = (v, max) => (typeof v === 'string' ? v.replace(/\u0000/g, '').slice(0, max) : '');
const optStr = (v, max) => { const s = str(v, max).trim(); return s || undefined; };
const strList = (v, maxEach, maxLen) => (Array.isArray(v) ? v : [])
  .map(x => str(x, maxEach).trim()).filter(Boolean).slice(0, maxLen);
const role = v => (ROLES.includes(v) ? v : undefined);
const isoOr = (v, fallback) => (typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : fallback);

/** A collected color. Everything derivable (rgb, hsl) is recalculated from hex, never trusted. */
export function makeColorRecord(hexInput, extra = {}) {
  const hex = normalizeHex(hexInput);
  if (!hex) throw new TypeError('Not a HEX color: ' + hexInput);
  const rgb = hexToRgb(hex);
  return clean({
    id: typeof extra.id === 'string' && extra.id ? extra.id.slice(0, 64) : newId('c'),
    hex, rgb, hsl: roundHsl(rgbToHsl(rgb)),
    name: optStr(extra.name, LIMITS.name) || colorName(hex),
    role: role(extra.role),
    notes: optStr(extra.notes, LIMITS.note),
    sourcePaletteId: optStr(extra.sourcePaletteId, 120),
    sourcePaletteName: optStr(extra.sourcePaletteName, LIMITS.name),
    sourceHarmony: optStr(extra.sourceHarmony, 80)
  });
}

/** A collected palette, from a palette-engine result or stored data. */
export function makePaletteRecord(input = {}) {
  const id = typeof input.id === 'string' && input.id ? input.id.slice(0, 120) : newId('p');
  const name = optStr(input.name ?? input.title, LIMITS.name) || 'Untitled palette';
  const harmony = optStr(input.harmony ?? input.family, 80) || 'custom';
  const colors = (Array.isArray(input.colors) ? input.colors : []).slice(0, 12).map(c => {
    try {
      return makeColorRecord(c.hex, {
        id: c.id, name: c.name, role: c.role, notes: c.notes,
        sourcePaletteId: id, sourcePaletteName: name, sourceHarmony: harmony
      });
    } catch (e) { return null; }
  }).filter(Boolean);
  return clean({
    id, name, harmony,
    harmonyLabel: optStr(input.harmonyLabel ?? input.familyLabel, 80),
    description: optStr(input.description ?? input.about, LIMITS.text),
    baseHex: normalizeHex(input.baseHex || '') || undefined,
    seed: Number.isFinite(input.seed) ? input.seed : undefined,
    engineVersion: Number.isFinite(input.engineVersion ?? input.version) ? (input.engineVersion ?? input.version) : undefined,
    colors,
    notes: optStr(input.notes, LIMITS.note)
  });
}

/** Turn a palette-engine palette into a PaletteRecord; each swatch's role label becomes its note. */
export function paletteFromEngine(p) {
  return makePaletteRecord({
    id: p.id, name: p.title, harmony: p.family, harmonyLabel: p.familyLabel, description: p.about,
    baseHex: p.baseHex, seed: p.seed, engineVersion: p.version,
    colors: p.colors.map(c => ({ hex: c.hex, name: c.name, notes: c.role ? `Palette position: ${c.role}` : undefined }))
  });
}

export function makeProfile(input = {}, now = new Date().toISOString()) {
  const p = {
    schemaVersion: SCHEMA_VERSION,
    id: typeof input.id === 'string' && input.id ? input.id.slice(0, 64) : newId('prof'),
    name: optStr(input.name, LIMITS.name) || 'Untitled profile',
    projectName: optStr(input.projectName, LIMITS.name),
    description: optStr(input.description, LIMITS.text),
    creativeDirection: optStr(input.creativeDirection, LIMITS.text),
    moodKeywords: strList(input.moodKeywords, LIMITS.tag, LIMITS.tags),
    constraints: strList(input.constraints, LIMITS.note, LIMITS.list),
    usageGuidance: strList(input.usageGuidance, LIMITS.note, LIMITS.list),
    colors: (Array.isArray(input.colors) ? input.colors : []).slice(0, LIMITS.colors).map(c => { try { return makeColorRecord(c.hex, c); } catch (e) { return null; } }).filter(Boolean),
    palettes: (Array.isArray(input.palettes) ? input.palettes : []).slice(0, LIMITS.palettes).map(x => { try { return makePaletteRecord(x); } catch (e) { return null; } }).filter(p => p && p.colors.length),
    createdAt: isoOr(input.createdAt, now),
    updatedAt: isoOr(input.updatedAt, now),
    sample: input.sample === true ? true : undefined
  };
  return clean(p);
}

/** Bring any stored or imported profile up to the current schema. Unknown future versions are refused. */
export function migrateProfile(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Not a profile');
  const v = raw.schemaVersion == null ? 1 : Number(raw.schemaVersion);
  if (!Number.isInteger(v) || v < 1) throw new TypeError('Unknown profile version');
  if (v > SCHEMA_VERSION) throw new RangeError(`This profile was made by a newer Colorverse (version ${v}).`);
  // v1 is current: re-validate every field so bad data can never get in
  return makeProfile(raw, isoOr(raw.updatedAt, new Date().toISOString()));
}

/** Every hex in a profile, loose colors first, in order. */
export const allColors = profile => [...profile.colors, ...profile.palettes.flatMap(p => p.colors)];
export const countColors = profile => profile.colors.length + profile.palettes.reduce((n, p) => n + p.colors.length, 0);

/** A copy with new ids and a new name, for "Duplicate". */
export function duplicateProfile(profile, now = new Date().toISOString()) {
  const copy = JSON.parse(JSON.stringify(profile));
  copy.id = newId('prof');
  copy.name = (profile.name + ' copy').slice(0, LIMITS.name);
  copy.createdAt = copy.updatedAt = now;
  delete copy.sample;
  copy.colors = copy.colors.map(c => ({ ...c, id: newId('c') }));
  copy.palettes = copy.palettes.map(p => { const pid = newId('p'); return { ...p, id: pid, colors: p.colors.map(c => ({ ...c, id: newId('c'), sourcePaletteId: pid })) }; });
  return makeProfile(copy, now);
}

/** Drop undefined keys so stored JSON stays tidy. */
function clean(o) { for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o; }

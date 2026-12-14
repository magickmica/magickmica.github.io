/* ============================================================
   MAGICK MICA COLORVERSE · COLLECTION STORE
                                          model/collection-store.js
   ------------------------------------------------------------
   The Palette Basket (the working profile, "draft") and the
   library of saved profiles, kept in this browser's localStorage:

     mm_colorverse_v1           { v: 1, draft: ColorProfile }
     mm_colorverse_profiles_v1  { v: 1, profiles: ColorProfile[] }

   Local storage belongs to one browser on one device. It is not
   cloud sync, and clearing site data erases it.

   Change events passed to subscribers: 'basket' (added, removed,
   moved, cleared), 'edit' (a role, note or name changed), 'meta'
   (profile details), 'open' (a different profile is loaded),
   'library' (saved profiles changed).

   Safety rules
   - Every read is parsed in try/catch and re-validated through
     the profile model; bad entries are dropped, never trusted.
   - If a key can't be read at all, its raw text is copied to
     "<key>.recovered" before anything new is written, so nothing
     is silently destroyed, and `status.recovered` says so.
   - If storage is missing or full, the studio keeps working in
     memory and `status.persisted` is false.

   createStore({ storage }) takes any object with getItem/setItem
   (tests pass a fake), defaulting to window.localStorage.
   ============================================================ */

import { normalizeHex } from '../engine/color-utils.js';
import { makeProfile, makeColorRecord, paletteFromEngine, makePaletteRecord, migrateProfile, duplicateProfile, ROLES, LIMITS } from './profile-model.js';

export const DRAFT_KEY = 'mm_colorverse_v1';
export const PROFILES_KEY = 'mm_colorverse_profiles_v1';

function defaultStorage() {
  try { const s = globalThis.localStorage; const k = '__cv_probe'; s.setItem(k, '1'); s.removeItem(k); return s; } catch (e) { return null; }
}

export function createStore({ storage = defaultStorage(), clock = () => new Date().toISOString() } = {}) {
  const status = { persisted: !!storage, recovered: [], error: null };
  const listeners = new Set();

  function readKey(key, pick) {
    if (!storage) return null;
    let raw = null;
    try { raw = storage.getItem(key); } catch (e) { status.persisted = false; return null; }
    if (raw == null) return null;
    try {
      const v = JSON.parse(raw);
      if (!v || v.v !== 1) throw new Error('unknown format');
      return pick(v);
    } catch (e) {
      try { storage.setItem(key + '.recovered', raw); } catch (e2) {}
      status.recovered.push(key);
      return null;
    }
  }

  let profiles = readKey(PROFILES_KEY, v => (Array.isArray(v.profiles) ? v.profiles : []).map(p => { try { return migrateProfile(p); } catch (e) { return null; } }).filter(Boolean)) || [];
  let draft = readKey(DRAFT_KEY, v => migrateProfile(v.draft)) || makeProfile({}, clock());

  function write(key, value) {
    if (!storage) return;
    try { storage.setItem(key, JSON.stringify(value)); status.persisted = true; status.error = null; }
    catch (e) { status.persisted = false; status.error = 'Your browser wouldn’t save. Its storage may be full or switched off. Export or copy your colors before closing this tab.'; }
  }
  const saveDraft = () => write(DRAFT_KEY, { v: 1, draft });
  const saveProfiles = () => write(PROFILES_KEY, { v: 1, profiles });

  function changed(what) {
    draft.updatedAt = clock();
    saveDraft();
    listeners.forEach(fn => { try { fn(what); } catch (e) {} });
  }
  function libraryChanged() { saveProfiles(); listeners.forEach(fn => { try { fn('library'); } catch (e) {} }); }

  /* find a color anywhere in the draft: { list, index, palette|null } */
  function locate(colorId) {
    let i = draft.colors.findIndex(c => c.id === colorId);
    if (i >= 0) return { list: draft.colors, index: i, palette: null };
    for (const p of draft.palettes) {
      i = p.colors.findIndex(c => c.id === colorId);
      if (i >= 0) return { list: p.colors, index: i, palette: p };
    }
    return null;
  }
  function move(list, index, dir) {
    const j = dir === 'first' ? 0 : dir === 'last' ? list.length - 1 : index + (dir < 0 ? -1 : 1);
    if (j < 0 || j >= list.length || j === index) return false;
    const [x] = list.splice(index, 1); list.splice(j, 0, x); return true;
  }

  const api = {
    status,
    get draft() { return draft; },
    get profiles() { return profiles; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    /* ── basket ── */
    hasColor(hex) { const h = normalizeHex(hex); return draft.colors.some(c => c.hex === h); },
    hasPalette(enginePalette) { return draft.palettes.some(p => p.id === enginePalette.id); },

    /** → { added: true, record } or { added: false, reason: 'duplicate'|'full'|'invalid' } */
    addColor(hex, extra = {}, { allowDuplicate = false } = {}) {
      const h = normalizeHex(hex);
      if (!h) return { added: false, reason: 'invalid' };
      if (!allowDuplicate && api.hasColor(h)) return { added: false, reason: 'duplicate' };
      if (draft.colors.length >= LIMITS.colors) return { added: false, reason: 'full' };
      const record = makeColorRecord(h, extra);
      draft.colors.push(record); changed('basket');
      return { added: true, record };
    },
    addPalette(enginePalette, { allowDuplicate = false } = {}) {
      if (!allowDuplicate && api.hasPalette(enginePalette)) return { added: false, reason: 'duplicate' };
      if (draft.palettes.length >= LIMITS.palettes) return { added: false, reason: 'full' };
      let record = paletteFromEngine(enginePalette);
      if (allowDuplicate && api.hasPalette(enginePalette)) record = makePaletteRecord({ ...record, id: undefined, colors: record.colors.map(c => ({ ...c, id: undefined })) });
      draft.palettes.push(record); changed('basket');
      return { added: true, record };
    },
    removeColor(id) { const at = locate(id); if (!at) return false; at.list.splice(at.index, 1);
      if (at.palette && !at.palette.colors.length) draft.palettes = draft.palettes.filter(p => p !== at.palette);
      changed('basket'); return true; },
    removePalette(id) { const n = draft.palettes.length; draft.palettes = draft.palettes.filter(p => p.id !== id); if (draft.palettes.length === n) return false; changed('basket'); return true; },
    updateColor(id, patch = {}) {
      const at = locate(id); if (!at) return false;
      const c = at.list[at.index];
      if ('role' in patch) { if (ROLES.includes(patch.role)) c.role = patch.role; else delete c.role; }
      if ('notes' in patch) { const n = String(patch.notes || '').slice(0, LIMITS.note); if (n.trim()) c.notes = n; else delete c.notes; }
      if ('name' in patch) { const n = String(patch.name || '').trim().slice(0, LIMITS.name); if (n) c.name = n; }
      changed('edit'); return true;
    },
    updatePalette(id, patch = {}) {
      const p = draft.palettes.find(x => x.id === id); if (!p) return false;
      if ('name' in patch) { const n = String(patch.name || '').trim().slice(0, LIMITS.name); if (n) { p.name = n; p.colors.forEach(c => { c.sourcePaletteName = n; }); } }
      if ('notes' in patch) { const n = String(patch.notes || '').slice(0, LIMITS.note); if (n.trim()) p.notes = n; else delete p.notes; }
      changed('edit'); return true;
    },
    /** dir: -1 up, +1 down, 'first', 'last' */
    moveColor(id, dir) { const at = locate(id); if (!at || !move(at.list, at.index, dir)) return false; changed('basket'); return true; },
    movePalette(id, dir) { const i = draft.palettes.findIndex(p => p.id === id); if (i < 0 || !move(draft.palettes, i, dir)) return false; changed('basket'); return true; },
    clearBasket() { draft.colors = []; draft.palettes = []; changed('basket'); },

    /* ── profile details ── */
    updateMeta(patch = {}) {
      const next = makeProfile({ ...draft, ...patch, colors: draft.colors, palettes: draft.palettes });
      for (const k of ['name', 'projectName', 'description', 'creativeDirection', 'moodKeywords', 'constraints', 'usageGuidance']) {
        if (k in patch) { if (next[k] === undefined) delete draft[k]; else draft[k] = next[k]; }
      }
      changed('meta');
    },

    /* ── library ── */
    isSaved() { return profiles.some(p => p.id === draft.id); },
    /** Saved copy differs from the draft? */
    isDirty() {
      const saved = profiles.find(p => p.id === draft.id);
      if (!saved) return draft.colors.length + draft.palettes.length > 0;
      const strip = p => JSON.stringify({ ...p, updatedAt: 0, createdAt: 0 });
      return strip(saved) !== strip(draft);
    },
    /** Save the draft into the library (new or update). Needs a name. */
    saveProfile() {
      if (!String(draft.name || '').trim()) return { saved: false, reason: 'name' };
      delete draft.sample;
      draft.updatedAt = clock();
      const copy = migrateProfile(JSON.parse(JSON.stringify(draft)));
      const i = profiles.findIndex(p => p.id === draft.id);
      if (i >= 0) profiles[i] = copy; else profiles.unshift(copy);
      saveDraft(); libraryChanged();
      return { saved: true, profile: copy };
    },
    openProfile(id) {
      const p = profiles.find(x => x.id === id); if (!p) return false;
      draft = migrateProfile(JSON.parse(JSON.stringify(p))); changed('open'); return true;
    },
    duplicateProfile(id) {
      const p = profiles.find(x => x.id === id); if (!p) return null;
      const copy = duplicateProfile(p, clock());
      profiles.unshift(copy); libraryChanged(); return copy;
    },
    deleteProfile(id) {
      const n = profiles.length; profiles = profiles.filter(p => p.id !== id);
      if (profiles.length === n) return false;
      libraryChanged(); return true;
    },
    /** Start an empty basket. The old draft stays in the library only if it was saved. */
    newDraft() { draft = makeProfile({}, clock()); changed('open'); },
    /* ── import (profiles arrive already validated by profile-import.js) ── */
    /** Save imported profiles as new library entries. Never overwrites: every one gets fresh ids. */
    importAsNew(list) {
      const added = [];
      for (const p of list) {
        const copy = duplicateProfile(makeProfile(p), clock());
        copy.name = profiles.some(x => x.name === p.name) ? `${p.name} (imported)`.slice(0, LIMITS.name) : p.name;
        copy.createdAt = p.createdAt || copy.createdAt;
        profiles.unshift(copy); added.push(copy);
      }
      libraryChanged();
      return added;
    },
    /** Replace the basket with an imported profile (the page asks first if there are unsaved changes). */
    openImported(p) {
      const copy = duplicateProfile(makeProfile(p), clock());
      copy.name = p.name; draft = copy; changed('open');
    },
    /** Add an imported profile's colors and palettes to the basket, skipping colors already there. */
    mergeIntoDraft(p) {
      const src = duplicateProfile(makeProfile(p), clock());
      let colors = 0, skipped = 0;
      for (const c of src.colors) {
        if (api.hasColor(c.hex)) { skipped++; continue; }
        if (draft.colors.length >= LIMITS.colors) break;
        draft.colors.push(c); colors++;
      }
      const room = Math.max(0, LIMITS.palettes - draft.palettes.length);
      const pals = src.palettes.slice(0, room);
      draft.palettes.push(...pals);
      changed('basket');
      return { colors, palettes: pals.length, skipped };
    },

    /** Open sample data as a working copy, clearly flagged; saving makes it the visitor's own. */
    openSample(sample) {
      const copy = duplicateProfile(makeProfile(sample), clock());
      copy.name = sample.name; copy.sample = true;
      draft = copy; changed('open');
    }
  };
  return api;
}

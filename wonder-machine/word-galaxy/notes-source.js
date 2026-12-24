/* ============================================================
   MY WORD GALAXY · NOTES SOURCE       word-galaxy/notes-source.js
   ------------------------------------------------------------
   Reads one person's public Substack notes for one year, ONLY
   through Magick Mica's own Cloudflare relay. No public CORS
   proxies, no Yearbook Memory, nothing saved to the device.

   It asks for the same Substack addresses Word Constellation
   uses (it does not load or change wrapped-data.js):
     profile  https://substack.com/api/v1/user/{handle}/public_profile
     notes    https://substack.com/api/v1/reader/feed/profile/{id}?types[]=note&limit=50
   The relay follows up to 8 feed pages per request (batch=8),
   sends only the fields used (slim=1), and stops early once
   the year is covered (until=YYYY-01-01).

     const r = await readNotes(parsedHandle, {
       year: 2026, signal, onProgress: ({ notes, oldest, pct }) => {}
     });
     r = { profile: { id, handle, name, photo }, notes: [{ id, date, text }],
           partial, reachedStart, oldest, newest, pagesRead }

   Results are kept in memory for this visit only. With remember: true
   (Word Galaxy), a finished read is also kept on this device for 6
   hours (savedNotes / saveNotes), so a reload or a shared link opens
   straight away, and the relay is asked to remember feed pages for a
   week (keep=1), so a friend opening the same link on another device
   only waits for the newest notes. Other machines don't pass it.
   ============================================================ */
import { guardedJSON, WonderFetchError, sleep } from '../shared/fetch-guard.js';

export const RELAY = 'https://wrapped-relay.magickmica.workers.dev';
export const MAX_PAGES = 300;             // the same ceiling Constellation uses
const BATCH = 8;
const NOTE_TEXT_MAX = 600;                // the relay's slim notes are cut to 600 characters

const memory = new Map();
// After a hiccup: wait 1, 2, 3, 4, then 7 and 14 times recoverWait (3 s → about 1.5 minutes in all) before calling a read partial.
const WAITS = [1, 2, 3, 4, 7, 14];                 // this visit only

/** The year to read: this year, except before 15 January it means last year. */
export function defaultYear(now = new Date()) {
  return now.getMonth() === 0 && now.getDate() < 15 ? now.getFullYear() - 1 : now.getFullYear();
}
export function validYear(y, now = new Date()) {
  y = Number(y);
  return Number.isInteger(y) && y >= 2020 && y <= now.getFullYear() ? y : null;
}

export function relayUrl(target, extra = '') {
  return RELAY + '/?url=' + encodeURIComponent(target) + extra;
}

function relayGet(target, extra, signal, fetchImpl) {
  return guardedJSON(relayUrl(target, extra), {
    timeout: 20000, retries: 2, backoff: 1200, signal,
    allowedOrigins: [RELAY], fetchImpl
  });
}

/** Keep only what the galaxy needs from a profile. */
function slimProfile(p) {
  return { id: p.id, handle: String(p.handle || '').toLowerCase(), name: String(p.name || p.handle || '').slice(0, 120),
    photo: typeof p.photo_url === 'string' && /^https:\/\/([\w-]+\.)*(substack\.com|substackcdn\.com|s3\.amazonaws\.com)\//.test(p.photo_url) ? p.photo_url : null };
}

export async function findProfile(parsed, { signal, fetchImpl } = {}) {
  if (!parsed || !parsed.ok) throw new WonderFetchError('not-found', 'No handle');
  if (parsed.kind === 'handle') {
    try { return slimProfile(await relayGet('https://substack.com/api/v1/user/' + encodeURIComponent(parsed.value) + '/public_profile', '', signal, fetchImpl)); }
    catch (e) { if (e.kind !== 'not-found') throw e; }
  }
  if (parsed.kind === 'profile-id') {
    // A numeric profile link: read the first feed page and take the name from the person's own notes.
    const data = await relayGet(feedUrl(parsed.value, null), '&slim=1', signal, fetchImpl);
    const own = (data.items || []).map(it => it.comment || it).find(c => String(c.user_id) === parsed.value && c.handle);
    if (own) return slimProfile({ id: parsed.value, handle: own.handle, name: own.name || own.handle });
    throw new WonderFetchError('not-found', 'Not found');
  }
  // A newsletter address (or a handle that wasn't found): ask the newsletter who writes it.
  const sub = parsed.value;
  let posts = null;
  try { posts = await relayGet('https://' + sub + '.substack.com/api/v1/archive?sort=new', '', signal, fetchImpl); }
  catch (e) { if (e.kind === 'cancelled') throw e; }
  const list = Array.isArray(posts) ? posts : posts && Array.isArray(posts.posts) ? posts.posts : [];
  const by = list[0] && list[0].publishedBylines && list[0].publishedBylines[0];
  if (by && by.handle) return slimProfile(await relayGet('https://substack.com/api/v1/user/' + encodeURIComponent(by.handle) + '/public_profile', '', signal, fetchImpl));
  throw new WonderFetchError('not-found', 'Not found');
}

function feedUrl(id, cursor) {
  return 'https://substack.com/api/v1/reader/feed/profile/' + encodeURIComponent(id) + '?types%5B%5D=note&limit=50' +
    (cursor != null ? '&cursor=' + encodeURIComponent(cursor) : '');
}

/**
 * Turn feed items into the person's own notes for the year.
 * Restacks of other people's notes, and anything outside the year, are skipped.
 */
export function collectNotes(items, profile, year, seen = new Set()) {
  const start = year + '-01-01', end = (year + 1) + '-01-01', out = [];
  let oldest = null;
  for (const it of items || []) {
    const c = it && (it.comment || it);
    if (!c || c.id == null || typeof c.date !== 'string') continue;
    const mine = String(c.user_id) === String(profile.id) || String(c.handle || '').toLowerCase() === profile.handle;
    // Restacks of other people's notes carry their own old dates: they say nothing about how far back we are.
    if (mine && (!oldest || c.date < oldest)) oldest = c.date;
    if (!mine || seen.has(String(c.id)) || c.date < start || c.date >= end) continue;
    seen.add(String(c.id));
    const img = (c.attachments || []).find(a => a && a.type === 'image' && a.imageUrl);
    out.push({ id: String(c.id), date: c.date, text: String(c.body || '').slice(0, NOTE_TEXT_MAX),
      likes: +c.reaction_count || 0, restacks: +c.restacks || 0, replies: +c.children_count || 0, image: img ? img.imageUrl : null });
  }
  return { notes: out, oldest };
}

/** Sites that keep their own copy of a creator's public notes. */
const OWN_ARCHIVE = { magickmica: '/explore/notes-data.js' };

/** Read a creator's own notes archive (window.MM_NOTES = { notes: [[id, 'YYYY-MM-DD', text, …], …] }) for one year, before `before`. */
export async function archiveNotes(path, year, before, { signal, fetchImpl } = {}) {
  const res = await (fetchImpl || fetch)(path, { signal });
  if (!res.ok) return [];
  const text = await res.text(), a = text.indexOf('{'), b = text.lastIndexOf('}');
  const data = JSON.parse(text.slice(a, b + 1));
  const start = year + '-01-01', end = (year + 1) + '-01-01', cut = before ? String(before).slice(0, 10) : end;
  return (data.notes || []).filter(n => Array.isArray(n) && typeof n[1] === 'string' && n[1] >= start && n[1] < end && n[1] <= cut && n[2])
    .map(n => ({ id: String(n[0]), date: n[1] + 'T12:00:00Z', text: String(n[2]).slice(0, NOTE_TEXT_MAX) }));
}

// A finished read is kept on this device for a few hours, for up to 3 people, so reopening
// the page or a shared link doesn't read every note again. Only public note text is kept.
export const SAVED_KEY = 'mmGalaxy.v1', SAVED_MAX_AGE = 6 * 36e5, SAVED_MAX = 3;
const savedKey = (parsed, year) => parsed && parsed.ok ? parsed.kind + ':' + parsed.value + ':' + year : null;
function savedList(store) {
  try { const c = JSON.parse(store.getItem(SAVED_KEY) || 'null'); return c && Array.isArray(c.list) ? c.list : []; } catch (e) { return []; }
}
export function savedNotes(parsed, year, now = Date.now(), store = globalThis.localStorage) {
  try {
    const k = savedKey(parsed, year), e = k && store && savedList(store).find(x => x && x.k === k);
    if (!e || !(now - e.t < SAVED_MAX_AGE) || !e.profile || !Array.isArray(e.notes) || !e.notes.length) return null;
    const notes = e.notes.filter(n => Array.isArray(n) && typeof n[1] === 'string').map(n => ({ id: String(n[0]), date: n[1], text: String(n[2] || '') }));
    return { profile: e.profile, notes, partial: false, reachedStart: true, year, pagesRead: 0,
      oldest: notes[notes.length - 1].date, newest: notes[0].date, readBackTo: null, fromArchive: 0, fromDevice: e.t };
  } catch (e) { return null; }
}
export function saveNotes(parsed, year, r, now = Date.now(), store = globalThis.localStorage) {
  const k = savedKey(parsed, year);
  if (!k || !store || !r || r.partial || !r.notes || !r.notes.length) return false;
  const entry = { k, t: now, profile: r.profile, notes: r.notes.map(n => [n.id, n.date, n.text]) };
  let list = [entry].concat(savedList(store).filter(x => x && x.k !== k && now - x.t < SAVED_MAX_AGE)).slice(0, SAVED_MAX);
  while (list.length) {                                   // too big for this browser? drop the oldest and try again
    try { store.setItem(SAVED_KEY, JSON.stringify({ v: 1, list })); return true; } catch (e) { list = list.slice(0, -1); }
  }
  try { store.removeItem(SAVED_KEY); } catch (e) {}
  return false;
}
/** Forget every galaxy kept on this device. */
export function forgetSaved(store = globalThis.localStorage) { try { store.removeItem(SAVED_KEY); } catch (e) {} }

// Word Constellation (and the other Yearbook tools) keep the last year they read in this
// browser under mmWrapped.v2. If that's the same handle and year, read recently and complete,
// reuse it: the galaxy opens instantly with no Substack requests at all.
const SHARED_KEY = 'mmWrapped.v2', SHARED_MAX_AGE = 6 * 36e5;
export function sharedNotes(parsed, year, now = Date.now(), store = globalThis.localStorage) {
  try {
    if (!parsed || parsed.kind !== 'handle' || !store) return null;
    const c = JSON.parse(store.getItem(SHARED_KEY) || 'null');
    if (!c || String(c.h || '').toLowerCase() !== parsed.value || +c.y !== +year || !(now - c.t < SHARED_MAX_AGE)) return null;
    if (!c.N || c.N.partial || !Array.isArray(c.N.notes) || !c.profile || !c.profile.handle) return null;
    const notes = c.N.notes.filter(n => n && n.id != null && typeof n.date === 'string' && n.date.slice(0, 4) === String(year))
      .map(n => ({ id: n.id, date: n.date, text: String(n.text || ''), likes: +n.likes || 0, restacks: +n.restacks || 0, replies: +n.replies || 0, image: n.image || null }))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    if (!notes.length) return null;
    return { profile: slimProfile(c.profile), notes, partial: false, reachedStart: true, year,
      pagesRead: 0, oldest: notes[notes.length - 1].date, newest: notes[0].date, readBackTo: null, fromArchive: 0, fromShared: true };
  } catch (e) { return null; }
}

export async function readNotes(parsed, { year = defaultYear(), signal, onProgress, fetchImpl, archiveFetch, resume = false, pause = 250, recoverWait = 3000, remember = false } = {}) {
  const key = (parsed && parsed.kind + ':' + parsed.value) + ':' + year;
  const kept = memory.get(key);
  if (kept && !(resume && kept.partial)) return kept;
  if (!kept && !resume) {
    const saved = (remember && savedNotes(parsed, year)) || sharedNotes(parsed, year);
    if (saved) { memory.set(key, saved); return saved; }
  }

  // Resuming picks up where a partial read stopped: same cursor, same notes.
  const st = kept && kept._state ? kept._state : null;
  const profile = st ? kept.profile : await findProfile(parsed, { signal, fetchImpl });
  const start = year + '-01-01', yearStart = new Date(year, 0, 1), yearEnd = Math.min(Date.now(), +new Date(year + 1, 0, 1));
  const seen = st ? st.seen : new Set(), notes = st ? st.notes : [];
  let cursor = st ? st.cursor : null, pages = st ? st.pages : 0, partial = false, reachedStart = false, oldest = st ? st.oldest : null;
  let batchOff = st ? st.batchOff : false, batch = BATCH, misses = 0;

  // Magick Mica's own notes are kept on this site (explore/notes-data.js). Start from that copy and
  // ask Substack only for the notes written since it was last built: a page or two instead of dozens.
  let stopAt = st ? (st.stopAt || start) : start, fromArchive = st ? (st.fromArchive || 0) : 0;
  if (!st && OWN_ARCHIVE[profile.handle]) {
    try {
      const own = await archiveNotes(OWN_ARCHIVE[profile.handle], year, null, { signal, fetchImpl: archiveFetch });
      if (own.length) {
        own.forEach(n => { if (!seen.has(n.id)) { seen.add(n.id); notes.push(n); fromArchive++; } });
        const newest = own.reduce((m, n) => (n.date > m ? n.date : m), '').slice(0, 10);
        if (newest > stopAt) stopAt = newest;
      }
    } catch (e) { if (e && e.kind === 'cancelled') throw e; }
  }

  while (pages < MAX_PAGES) {
    let data;
    try {
      data = batchOff
        ? await relayGet(feedUrl(profile.id, cursor), '&slim=1', signal, fetchImpl)
        : await relayGet(feedUrl(profile.id, cursor), '&slim=1&batch=' + batch + '&until=' + stopAt + (remember ? '&keep=1' : ''), signal, fetchImpl);
    } catch (e) {
      if (e.kind === 'cancelled' || e.kind === 'not-found') throw e;
      if (!batchOff && pages === 0 && e.kind === 'http') { batchOff = true; continue; }   // an older relay without batch: one page at a time
      if (!notes.length && pages === 0) throw e;      // nothing at all: a real failure
      if (fromArchive && stopAt > start) { reachedStart = true; break; }   // the site's own copy already covers the year: keep it
      // Substack sometimes slows down busy accounts part-way. Wait, ask for less, and try again before giving up.
      if (misses < WAITS.length) {
        const wait = recoverWait * WAITS[misses++];
        if (batch > 1) batch = Math.max(1, batch >> 1);
        if (onProgress && wait >= 15000) { try { onProgress({ notes: notes.length, oldest, pct: null, profile, waiting: Math.round(wait / 1000) }); } catch (e) {} }
        await sleep(wait, signal);
        continue;
      }
      partial = true; break;                          // some notes read: keep what we have, and allow "keep reading"
    }
    misses = 0;
    pages += data.pages || 1;
    const got = collectNotes(data.items, profile, year, seen);
    notes.push(...got.notes);
    if (got.oldest && (!oldest || got.oldest < oldest)) oldest = got.oldest;
    const pct = oldest ? Math.max(4, Math.min(97, (yearEnd - new Date(oldest)) / Math.max(1, yearEnd - yearStart) * 100)) : 4;
    if (onProgress) { try { onProgress({ notes: notes.length, oldest, pct, profile }); } catch (e) {} }
    const next = data.nextCursor != null ? data.nextCursor : data.next_cursor;
    if (oldest && oldest < stopAt) { reachedStart = true; break; }
    if (next == null || !(data.items || []).length) { reachedStart = true; break; }   // the feed ended: that's everything
    cursor = next;
    if (batch < BATCH) batch = Math.min(BATCH, batch * 2);
    if (pause) await sleep(pause, signal);
  }
  if (pages >= MAX_PAGES && !reachedStart) partial = true;

  // Magick Mica's own notes are also kept on this site (explore/notes-data.js). If Substack stopped
  // part-way through her year, the rest is filled in from there: no extra Substack requests at all.
  if (partial && OWN_ARCHIVE[profile.handle] && !fromArchive) {
    try {
      const older = await archiveNotes(OWN_ARCHIVE[profile.handle], year, oldest, { signal, fetchImpl: archiveFetch });
      older.forEach(n => { if (!seen.has(n.id)) { seen.add(n.id); notes.push(n); fromArchive++; } });
      if (older.length) { partial = false; reachedStart = true; }
    } catch (e) { if (e && e.kind === 'cancelled') throw e; }
  }

  notes.sort((a, b) => (a.date < b.date ? 1 : -1));
  const result = { profile, notes, partial, reachedStart, year, pagesRead: pages,
    oldest: notes.length ? notes[notes.length - 1].date : null, newest: notes.length ? notes[0].date : null,
    readBackTo: oldest, fromArchive };
  if (partial && pages < MAX_PAGES) Object.defineProperty(result, '_state', { value: { cursor, seen, notes: notes.slice(), pages, oldest, batchOff, stopAt, fromArchive }, enumerable: false });
  memory.set(key, result);
  if (remember && !partial) saveNotes(parsed, year, result);
  return result;
}

/** Forget this visit's remembered results (used by tests and "read it fresh"). */
export function forgetNotes() { memory.clear(); }

/* ============================================================
   MY ARTICLES RECAP · ARTICLES SOURCE   articles-recap/articles-source.js
   ------------------------------------------------------------
   Reads the public post LIST of a writer's newsletter(s) for one
   year, ONLY through Magick Mica's own Cloudflare relay. It never
   reads the text of a post: only what Substack shows in a
   newsletter's public archive (title, subtitle, date, word count,
   likes, comments, restacks, free or paid).

     profile   https://substack.com/api/v1/user/{handle}/public_profile
     archive   https://{sub}.substack.com/api/v1/archive?sort=new&offset=N&limit=50

   Same request shapes as get-articles.html and the Word Galaxy
   newsletter lookup. A finished recap (only that public post list)
   is kept on this device for a while, so a repeat visit opens at
   once; nothing is kept anywhere else. Pass { fresh: true } to read
   it again from Substack.

     const r = await readArticles(parsedHandle, { year, signal, onProgress, fresh });
     r = { profile, publications: [{ sub, name }], posts: [...], partial, year, savedAt? }
   ============================================================ */
import { guardedJSON, guardedFetch, WonderFetchError, sleep } from '../shared/fetch-guard.js';

export const RELAY = 'https://wrapped-relay.magickmica.workers.dev';
const PAGE = 12;            // Substack answers HTTP 400 to some page sizes; 12 is what its own site asks for
const MAX_PAGES = 150;      // per newsletter: up to about 1,800 posts back
const MAX_PUBS = 4;         // newsletters per writer
const MAX_SITEMAP_POSTS = 400;   // plan B reads posts one by one: keep it bounded
const SITEMAP_PARALLEL = 6;      // plan B reads this many posts at once; halves on "too many requests"
const memory = new Map();

/* ---------- the device's memory of finished recaps ----------
   Only the public post list a recap is drawn from. The current year is kept
   for 12 hours (new posts keep arriving); a past year for a week, but only if
   it was read after that year ended: a recap read on December 27 must not
   stand in for the whole year on January 1. */
const SAVE_PREFIX = 'mm-articles-recap:v1:';
const SAVE_MAX = 6;              // recaps kept on one device
export const saveTtl = (year, now = new Date(), savedAt = now.getTime()) =>
  (year >= now.getFullYear() || savedAt < new Date(year + 1, 0, 1).getTime() ? 12 : 7 * 24) * 3600 * 1000;
function store() { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; } }
export function loadSaved(key, year, { storage = store(), now = Date.now() } = {}) {
  if (!storage) return null;
  try {
    const v = JSON.parse(storage.getItem(SAVE_PREFIX + key) || 'null');
    if (!v || !v.r || !Array.isArray(v.r.posts) || typeof v.at !== 'number') return null;
    if (now - v.at > saveTtl(year, new Date(now), v.at) || v.at > now + 60000) { storage.removeItem(SAVE_PREFIX + key); return null; }
    return { ...v.r, savedAt: v.at };
  } catch (e) { return null; }
}
export function saveRecap(key, r, { storage = store(), now = Date.now() } = {}) {
  if (!storage || r.partial) return;         // a recap with gaps is read again next time
  try {
    const mine = [];
    for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && k.startsWith(SAVE_PREFIX) && k !== SAVE_PREFIX + key) mine.push(k); }
    const age = (k) => { try { return JSON.parse(storage.getItem(k)).at || 0; } catch (e) { return 0; } };
    mine.sort((a, b) => age(b) - age(a)).slice(SAVE_MAX - 1).forEach(k => storage.removeItem(k));
    storage.setItem(SAVE_PREFIX + key, JSON.stringify({ at: now, r }));
  } catch (e) { /* full or blocked storage: the recap still shows, it just isn't kept */ }
}

/** Runs worker(item) over items, `limit` at a time. lower() halves the limit (never below 1). */
export async function inParallel(items, limit, worker, signal) {
  let next = 0, width = limit, stop = false;
  const ctl = { lower() { width = Math.max(1, Math.floor(width / 2)); }, stop() { stop = true; } };
  const lane = async (n) => {
    while (!stop && next < items.length) {
      if (n >= width) return;                  // this lane closed after a "too many requests"
      if (signal && signal.aborted) throw new WonderFetchError('cancelled', 'Cancelled');
      const j = next++;
      await worker(items[j], j, ctl);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, (_, n) => lane(n)));
}

/** The year a plain link opens on: the last finished year, until December 1,
    when the new year has enough posts to recap. (The address is printed on every
    card, so people keep landing on it all year.) A ?y= link or a year button wins. */
export function defaultYear(now = new Date()) {
  return now.getMonth() === 11 ? now.getFullYear() : now.getFullYear() - 1;
}
export function validYear(y, now = new Date()) {
  y = Number(y);
  return Number.isInteger(y) && y >= 2019 && y <= now.getFullYear() ? y : null;
}

const relayUrl = (target) => RELAY + '/?url=' + encodeURIComponent(target);
function relayGet(target, signal, fetchImpl) {
  return guardedJSON(relayUrl(target), { timeout: 20000, retries: 2, backoff: 1200, signal, allowedOrigins: [RELAY], fetchImpl });
}

const SUB_OK = /^[a-z0-9-]{1,63}$/;
const safePhoto = (u) => typeof u === 'string' && /^https:\/\/([\w-]+\.)*(substack\.com|substackcdn\.com|s3\.amazonaws\.com)\//.test(u) ? u : null;

/** The newsletters a profile writes, primary first (pure, for tests). */
export function publicationsOf(p) {
  const out = [], seen = new Set();
  const add = (pub, primary) => {
    if (!pub || !SUB_OK.test(String(pub.subdomain || ''))) return;
    const sub = String(pub.subdomain).toLowerCase();
    if (seen.has(sub)) return;
    seen.add(sub);
    out.push({ sub, name: String(pub.name || sub).slice(0, 80), primary: !!primary });
  };
  add(p && p.primaryPublication, true);
  for (const pu of (p && p.publicationUsers) || []) {
    if (pu && (pu.role === 'admin' || pu.is_primary) && pu.public !== false) add(pu.publication, pu.is_primary);
  }
  return out.slice(0, MAX_PUBS);
}

function slimProfile(p) {
  return { id: p.id, handle: String(p.handle || '').toLowerCase(), name: String(p.name || p.handle || '').slice(0, 120), photo: safePhoto(p.photo_url) };
}

/** Find who writes, and which newsletters to read. */
export async function findWriter(parsed, { signal, fetchImpl } = {}) {
  if (!parsed || !parsed.ok) throw new WonderFetchError('not-found', 'No handle');
  const profileFor = async (handle) => {
    const p = await relayGet('https://substack.com/api/v1/user/' + encodeURIComponent(handle) + '/public_profile', signal, fetchImpl);
    return { profile: slimProfile(p), publications: publicationsOf(p) };
  };
  if (parsed.kind === 'handle') {
    try {
      const w = await profileFor(parsed.value);
      if (w.publications.length) return w;
      // A handle with no newsletter of its own: maybe it's also a newsletter address.
      try { const page = (await firstPage(parsed.value, signal, fetchImpl)).list; if (page.length) return { profile: w.profile, publications: [{ sub: parsed.value, name: parsed.value, primary: true }] }; }
      catch (e) { if (e.kind === 'cancelled') throw e; }
      throw new WonderFetchError('no-newsletter', 'No newsletter');
    } catch (e) { if (e.kind !== 'not-found') throw e; }
  }
  if (parsed.kind === 'handle' || parsed.kind === 'publication') {
    // A newsletter address: read its newest posts and ask who writes it.
    const sub = parsed.value;
    if (!SUB_OK.test(sub)) throw new WonderFetchError('not-found', 'Not found');
    const list = (await firstPage(sub, signal, fetchImpl)).list;
    const by = list[0] && list[0].publishedBylines && list[0].publishedBylines[0];
    let profile = { id: null, handle: sub, name: sub, photo: null };
    if (by && by.handle) { try { profile = (await profileFor(by.handle)).profile; } catch (e) { if (e.kind === 'cancelled') throw e; } }
    return { profile, publications: [{ sub, name: (list[0] && list[0].publication && list[0].publication.name) || sub, primary: true }], onlyThis: true };
  }
  throw new WonderFetchError('not-found', 'Not found');
}

/* Substack's post list isn't documented and its rules keep shifting (in 2026 it
   began answering HTTP 400 to some page sizes, then to "offset=0"). Like
   get-articles.html: the first page never sends an offset, and several request
   shapes are tried until one answers. */
export const LIST_SHAPES = [
  (o) => '/api/v1/archive?sort=new&search=' + (o ? '&offset=' + o : '') + '&limit=' + PAGE,
  (o) => '/api/v1/archive?sort=new' + (o ? '&offset=' + o : '') + '&limit=' + PAGE,
  (o) => '/api/v1/archive?sort=new' + (o ? '&offset=' + o : ''),
  (o) => '/api/v1/posts?limit=' + PAGE + (o ? '&offset=' + o : '')
];
export function archiveUrl(sub, offset, shape = 0) {
  return 'https://' + sub + '.substack.com' + LIST_SHAPES[shape](offset);
}
/* Since late 2026 the list answers { posts, nextCursor } and pages by that cursor
   (like Substack's notes feed); an offset can be ignored, which made the list
   "stop early". The cursor is followed when there is one, the offset otherwise. */
export function cursorUrl(sub, cursor) {
  return 'https://' + sub + '.substack.com/api/v1/archive?sort=new&search=&limit=' + PAGE + '&cursor=' + encodeURIComponent(cursor);
}
/** The next-page cursor of a list answer: a string, null at the end, or undefined when the answer has none. */
export function cursorOf(j) {
  if (!j || Array.isArray(j) || typeof j !== 'object') return undefined;
  const c = j.nextCursor !== undefined ? j.nextCursor : j.next_cursor;
  return typeof c === 'string' && c ? c : c === null ? null : undefined;
}
/** The first page of a newsletter's list, trying each shape. Returns { list, shape }. */
async function firstPage(sub, signal, fetchImpl) {
  let last;
  for (let i = 0; i < LIST_SHAPES.length; i++) {
    try {
      const j = await relayGet(archiveUrl(sub, 0, i), signal, fetchImpl);
      if (Array.isArray(j) || (j && Array.isArray(j.posts))) return { list: listOf(j), shape: i, cursor: cursorOf(j) };
      last = new WonderFetchError('bad-data', 'Not a post list');
    } catch (e) {
      if (e.kind === 'cancelled' || e.kind === 'not-found' || e.kind === 'rate-limited') throw e;
      last = e;
    }
  }
  throw last;
}
const listOf = (j) => Array.isArray(j) ? j : j && Array.isArray(j.posts) ? j.posts : [];

/** One archive item → the few public fields the recap uses (pure, for tests). */
export function slimPost(p, pubName) {
  if (!p || typeof p.post_date !== 'string' || !p.title) return null;
  if (p.type && p.type !== 'newsletter' && p.type !== 'podcast') return null;   // skip threads and chats
  let likes = p.reaction_count;
  if (likes == null && p.reactions) { likes = 0; for (const k in p.reactions) likes += +p.reactions[k] || 0; }
  const url = typeof p.canonical_url === 'string' && /^https:\/\//.test(p.canonical_url) ? p.canonical_url : null;
  return {
    id: String(p.id || p.slug || p.title), slug: typeof p.slug === 'string' ? p.slug : null,
    title: String(p.title).slice(0, 300), subtitle: String(p.subtitle || '').slice(0, 300),
    date: p.post_date, words: Math.max(0, +p.wordcount || 0), likes: Math.max(0, +likes || 0),
    comments: Math.max(0, +(p.comment_count || 0)), restacks: Math.max(0, +(p.restacks || 0)),
    audience: p.audience || 'everyone', podcast: p.type === 'podcast', url, newsletter: pubName,
    bylines: Array.isArray(p.publishedBylines) ? p.publishedBylines.map(b => b && b.id).filter(x => x != null) : null
  };
}

/** Plan B, like get-articles.html: the newsletter's sitemap lists every post as /p/<slug>. */
export function sitemapEntries(xml, start) {
  const out = [], seen = new Set();
  for (const u of String(xml).match(/<url>[\s\S]*?<\/url>/g) || []) {
    const loc = (u.match(/<loc>([^<]+)<\/loc>/) || [])[1] || '', lm = (u.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || '';
    const m = loc.match(/\/p\/([^\/?#<]+)/);
    if (!m || seen.has(m[1])) continue;
    if (start && lm && lm.slice(0, 10) < start) continue;     // not touched since before the year began
    seen.add(m[1]); out.push(m[1]);
  }
  return out;
}
async function relayText(target, signal, fetchImpl) {
  const res = await guardedFetch(relayUrl(target), { timeout: 25000, retries: 1, backoff: 1200, signal, allowedOrigins: [RELAY], fetchImpl });
  return res.text();
}
async function sitemapSlugs(sub, start, signal, fetchImpl) {
  const xml = await relayText('https://' + sub + '.substack.com/sitemap.xml', signal, fetchImpl);
  let slugs = sitemapEntries(xml, start);
  if (/<sitemapindex/i.test(xml)) {
    for (const loc of (xml.match(/<loc>([^<]+)<\/loc>/g) || []).map(l => l.slice(5, -6))) {
      let path; try { path = new URL(loc).pathname; } catch (e) { continue; }
      if (!/^\/sitemap[\w-]*\.xml$/.test(path)) continue;     // the relay only reads sitemap*.xml
      try { slugs = slugs.concat(sitemapEntries(await relayText('https://' + sub + '.substack.com' + path, signal, fetchImpl), start)); }
      catch (e) { if (e.kind === 'cancelled') throw e; }
    }
  }
  return [...new Set(slugs)];
}

export async function readArticles(parsed, { year = defaultYear(), signal, onProgress, fetchImpl, pause = 250, fresh = false, storage } = {}) {
  const key = parsed.kind + ':' + parsed.value + ':' + year;
  const keep = storage === undefined ? {} : { storage };
  if (!fresh) {
    if (memory.has(key)) return memory.get(key);
    const saved = loadSaved(key, year, keep);
    if (saved) { memory.set(key, saved); return saved; }
  }
  const start = year + '-01-01', end = (year + 1) + '-01-01';
  const w = await findWriter(parsed, { signal, fetchImpl });
  const posts = [], seen = new Set();
  let partial = false, pages = 0, viaSitemap = false;
  const mine = (p) => w.profile.id == null || !p.bylines || !p.bylines.length || p.bylines.some(b => String(b) === String(w.profile.id));

  for (let i = 0; i < w.publications.length; i++) {
    const pub = w.publications[i];
    const progress = (extra) => onProgress && onProgress({ posts: posts.length, newsletter: pub.name, index: i, of: w.publications.length, pages, ...extra });
    const seenSlugs = new Set(), seenRaw = new Set();
    const take = (raw) => {
      const p = slimPost(raw, pub.name);
      if (!p) return 'skip';
      if (p.slug) seenSlugs.add(p.slug);
      if (p.date < start) return 'older';
      if (p.date >= end || seen.has(pub.sub + p.id) || !mine(p)) return 'skip';
      seen.add(pub.sub + p.id); delete p.bylines; delete p.slug; posts.push(p);
      return 'kept';
    };
    let offset = 0, shape = 0, reachedStart = false, gone = false, cursor;
    for (let n = 0; n < MAX_PAGES; n++) {
      let list = null;
      try {
        if (n === 0) ({ list, shape, cursor } = await firstPage(pub.sub, signal, fetchImpl));
        else if (cursor) {
          let j = null;
          // "Too many requests" here means wait and ask again: giving up on the cursor
          // would fall back to the sitemap, which asks far more often.
          for (let wait = 4000; ; wait *= 2) {
            try { j = await relayGet(cursorUrl(pub.sub, cursor), signal, fetchImpl); break; }
            catch (e) {
              if (e.kind === 'cancelled') throw e;
              if (e.kind !== 'rate-limited') break;
              if (wait > 16000) throw e;
              progress({ waiting: true });
              await sleep(wait, signal);
            }
          }
          const next = j && cursorOf(j);
          if (j && (Array.isArray(j) || Array.isArray(j.posts)) && next !== cursor) { list = listOf(j); cursor = next; }
          else { cursor = undefined; list = listOf(await relayGet(archiveUrl(pub.sub, offset, shape), signal, fetchImpl)); }
        }
        else list = listOf(await relayGet(archiveUrl(pub.sub, offset, shape), signal, fetchImpl));
      } catch (e) {
        if (e.kind === 'cancelled') throw e;
        if (n === 0) { if (e.kind === 'not-found') { gone = true; break; } if (!posts.length && i === 0) throw e; break; }
        // A later page refused: try the other request shapes for the same page.
        for (let k = 0; k < LIST_SHAPES.length && !list; k++) {
          if (k === shape) continue;
          try { list = listOf(await relayGet(archiveUrl(pub.sub, offset, k), signal, fetchImpl)); shape = k; }
          catch (e2) { if (e2.kind === 'cancelled') throw e2; }
        }
        if (!list) break;
      }
      pages++;
      if (!list.length) { reachedStart = true; break; }       // the end of the archive
      let fresh = 0, older = false;
      for (const raw of list) {
        const id = raw && (raw.id != null ? raw.id : raw.slug);
        if (seenRaw.has(id)) continue;
        seenRaw.add(id); fresh++;
        if (take(raw) === 'older') older = true;
      }
      progress();
      if (older) { reachedStart = true; break; }
      if (cursor === null) { reachedStart = true; break; }    // the list says there is nothing older
      if (!fresh) {
        if (!cursor) break;                                    // the same page again: Substack ignored the offset
        cursor = undefined;                                    // the cursor went nowhere new: try the offset
      }
      offset += list.length;
      await sleep(pause, signal);
    }
    if (reachedStart || gone) continue;

    // Plan B: the list stopped before reaching January, so read the rest from the sitemap.
    let slugs = [];
    try { slugs = (await sitemapSlugs(pub.sub, start, signal, fetchImpl)).filter(sl => !seenSlugs.has(sl)); }
    catch (e) { if (e.kind === 'cancelled') throw e; partial = true; continue; }
    if (slugs.length > MAX_SITEMAP_POSTS) { slugs = slugs.slice(0, MAX_SITEMAP_POSTS); partial = true; }
    // Several at once, each lane pausing a moment between posts so the relay and Substack stay friendly.
    let misses = 0, done = 0;
    progress({ sitemap: { done, of: slugs.length } });
    await inParallel(slugs, SITEMAP_PARALLEL, async (slug, j, ctl) => {
      try { take(await relayGet('https://' + pub.sub + '.substack.com/api/v1/posts/' + encodeURIComponent(slug), signal, fetchImpl)); viaSitemap = true; }
      catch (e) {
        if (e.kind === 'cancelled') throw e;
        if (e.kind === 'rate-limited') { ctl.lower(); await sleep(2000, signal); }
        if (++misses > 8) { partial = true; ctl.stop(); }
      }
      done++;
      progress({ sitemap: { done, of: slugs.length } });
      await sleep(Math.min(pause, 150), signal);
    }, signal);
  }
  posts.sort((a, b) => (a.date < b.date ? 1 : -1));
  const r = { profile: w.profile, publications: w.publications, posts, partial, viaSitemap, year };
  memory.set(key, r);
  saveRecap(key, r, keep);
  return r;
}

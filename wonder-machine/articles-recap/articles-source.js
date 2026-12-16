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
   newsletter lookup. Nothing is stored on the device. Results are
   kept in memory for this visit only.

     const r = await readArticles(parsedHandle, { year, signal, onProgress });
     r = { profile, publications: [{ sub, name }], posts: [...], partial, year }
   ============================================================ */
import { guardedJSON, guardedFetch, WonderFetchError, sleep } from '../shared/fetch-guard.js';

export const RELAY = 'https://wrapped-relay.magickmica.workers.dev';
const PAGE = 12;            // Substack answers HTTP 400 to some page sizes; 12 is what its own site asks for
const MAX_PAGES = 150;      // per newsletter: up to about 1,800 posts back
const MAX_PUBS = 4;         // newsletters per writer
const MAX_SITEMAP_POSTS = 400;   // plan B reads posts one at a time: keep it bounded
const memory = new Map();

export function defaultYear(now = new Date()) {
  return now.getMonth() === 0 && now.getDate() < 15 ? now.getFullYear() - 1 : now.getFullYear();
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
/** The first page of a newsletter's list, trying each shape. Returns { list, shape }. */
async function firstPage(sub, signal, fetchImpl) {
  let last;
  for (let i = 0; i < LIST_SHAPES.length; i++) {
    try {
      const j = await relayGet(archiveUrl(sub, 0, i), signal, fetchImpl);
      if (Array.isArray(j) || (j && Array.isArray(j.posts))) return { list: listOf(j), shape: i };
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
    id: String(p.id || p.slug || p.title),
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

export async function readArticles(parsed, { year = defaultYear(), signal, onProgress, fetchImpl, pause = 250 } = {}) {
  const key = parsed.kind + ':' + parsed.value + ':' + year;
  if (memory.has(key)) return memory.get(key);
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
      seen.add(pub.sub + p.id); delete p.bylines; posts.push(p);
      return 'kept';
    };
    let offset = 0, shape = 0, reachedStart = false, gone = false;
    for (let n = 0; n < MAX_PAGES; n++) {
      let list = null;
      try {
        if (n === 0) ({ list, shape } = await firstPage(pub.sub, signal, fetchImpl));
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
      if (!fresh) break;                                       // the same page again: Substack ignored the offset
      offset += list.length;
      await sleep(pause, signal);
    }
    if (reachedStart || gone) continue;

    // Plan B: the list stopped before reaching January, so read the rest from the sitemap.
    let slugs = [];
    try { slugs = (await sitemapSlugs(pub.sub, start, signal, fetchImpl)).filter(sl => !seenSlugs.has(sl)); }
    catch (e) { if (e.kind === 'cancelled') throw e; partial = true; continue; }
    if (slugs.length > MAX_SITEMAP_POSTS) { slugs = slugs.slice(0, MAX_SITEMAP_POSTS); partial = true; }
    let misses = 0;
    for (let j = 0; j < slugs.length; j++) {
      progress({ sitemap: { done: j, of: slugs.length } });
      try { take(await relayGet('https://' + pub.sub + '.substack.com/api/v1/posts/' + encodeURIComponent(slugs[j]), signal, fetchImpl)); viaSitemap = true; }
      catch (e) { if (e.kind === 'cancelled') throw e; if (++misses > 8) { partial = true; break; } }
      await sleep(Math.min(pause, 150), signal);
    }
  }
  posts.sort((a, b) => (a.date < b.date ? 1 : -1));
  const r = { profile: w.profile, publications: w.publications, posts, partial, viaSitemap, year };
  memory.set(key, r);
  return r;
}

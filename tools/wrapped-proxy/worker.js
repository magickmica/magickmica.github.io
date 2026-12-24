/* SUBSTACK WRAPPED relay — a Cloudflare Worker.
 *
 * Substack's public JSON (profiles, notes, archives) can't be read by
 * another website from the browser, because Substack doesn't send CORS
 * headers. This tiny relay fetches it for wrapped.html and
 * magick-year.html and adds them.
 *
 * It is locked down so it can't be used as a general proxy:
 *   - GET only
 *   - only substack.com and *.substack.com
 *   - only /api/v1/ paths and the newsletter sitemap
 *   - only answers pages on ALLOWED_ORIGINS
 * Answers are cached for 15 minutes, so a popular handle costs one
 * request to Substack, not hundreds.
 *
 * Two speed-ups for the notes feed (the slow part of a busy year):
 *   slim=1     send back only the fields the pages use
 *   batch=N    follow the feed's "next page" N times right here, close to
 *              Substack, and send them all in one answer (until=YYYY-MM-DD
 *              stops early once the year is covered)
 *   keep=1     (Time Travel Machine) also keep each batch of a person's
 *              feed for a week in the TRIPS storage, shared by every
 *              visitor and every date. A fresh walk from today joins the
 *              remembered pages as soon as it reaches a note they hold, so
 *              only the newest stretch is read from Substack again. The
 *              newest batch ("from today") is only reused for an hour.
 *              Without a TRIPS storage bound, keep=1 is simply ignored.
 *
 * Setup: see README.md in this folder.
 */
const ALLOWED_ORIGINS = [
  'https://magickmica.github.io',
  // Members site: early-access builds like My Substack Valentines live here first.
  'https://magickmica-members.vercel.app',
  'http://localhost:8000',
  'http://127.0.0.1:8000',
];
const CACHE_SECONDS = 900;
const KEEP_SECONDS = 7 * 24 * 3600;  // shared trip memory: one week
const KEEP_TOP_SECONDS = 3600;       // the newest stretch of a feed is read fresh after an hour
const MAX_BATCH = 24;  // the Time Travel Machine asks for 24 pages a trip; still inside the free plan's 50 subrequests

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Expose-Headers': 'X-Upstream-Status',
    'Vary': 'Origin',
  };
}

/* a plain browser-like request: Substack turns away obvious bots */
function upstream(url) {
  return fetch(url, {
    headers: {
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'en-US,en;q=0.9',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      'Referer': 'https://substack.com/',
    },
    redirect: 'follow',
  });
}

function slimFeed(j) {
  return {
    nextCursor: j.nextCursor ?? j.next_cursor ?? null,
    items: (j.items || []).map((it) => {
      const c = it.comment || it;
      if (!c || c.id == null) return null;
      const img = (c.attachments || []).find((a) => a.type === 'image' && a.imageUrl);
      return { comment: { id: c.id, date: c.date, body: String(c.body || '').slice(0, 600), reaction_count: c.reaction_count || 0,
        restacks: c.restacks || 0, children_count: c.children_count || 0, user_id: c.user_id, handle: c.handle,
        attachments: img ? [{ type: 'image', imageUrl: img.imageUrl }] : [] } };
    }).filter(Boolean),
  };
}

async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}

/* Shared trip memory. Each batch is stored by person + the cursor it started
   from (whatever date asked for it), and a small index per person says which
   dates each stored batch covers. A fresh walk from today can't reuse old
   cursors (new notes shift them), so when its batch reaches a note that a
   stored batch also holds, the rest of that stored batch and its onward
   cursor are joined on: from there on every batch comes from storage. */
async function keepBatch(env, ctx, target, n, until) {
  const pid = (target.pathname.match(/\/profile\/(\d+)/) || [])[1];
  if (!pid) return null;
  const T = env.TRIPS, cin = target.searchParams.get('cursor') || '', now = Date.now();
  /* the top of the feed changes whenever the person posts, so "from today" is
     only reused for an hour; batches further down never change */
  const ck = cin ? await sha(cin) : await T.get('top:' + pid).catch(() => null);
  const kept = ck ? await T.get('b:' + pid + ':' + ck).catch(() => null) : null;
  if (kept) return { status: 200, body: kept };
  const h = cin ? ck : await sha('top' + now);

  let ix = (await T.get('ix:' + pid, 'json').catch(() => null)) || [];
  ix = ix.filter((e) => e.x > now && e.h !== h);
  const own = (items) => items.map((it) => it.comment).filter((c) => String(c.user_id) === pid && c.date);
  /* after each page read from Substack: does a stored batch already hold its oldest note? */
  const join = async (items) => {
    const m = own(items);
    if (!m.length) return null;
    const last = m.reduce((o, c) => (c.date < o.date ? c : o));
    const e = ix.find((e) => e.n >= last.date && e.o <= last.date);
    const sb = e ? await T.get('b:' + pid + ':' + e.h, 'json').catch(() => null) : null;
    const k = sb ? sb.items.findIndex((it) => it.comment.id === last.id) : -1;
    return k >= 0 ? { items: sb.items.slice(k + 1), nextCursor: sb.nextCursor } : null;
  };

  const b = await batchFeed(target, n, until, join);
  if (b.status !== 200) return b;
  const res = JSON.parse(b.body), mine = own(res.items);

  const body = JSON.stringify(res);
  if (mine.length) {
    const newest = mine.reduce((o, c) => (c.date > o ? c.date : o), ''), oldest = mine.reduce((o, c) => (c.date < o ? c.date : o), newest);
    ix.push({ h, n: newest, o: oldest, x: now + KEEP_SECONDS * 1000 });
    ctx.waitUntil(Promise.all([
      T.put('b:' + pid + ':' + h, body, { expirationTtl: KEEP_SECONDS }),
      T.put('ix:' + pid, JSON.stringify(ix.slice(-400)), { expirationTtl: KEEP_SECONDS }),
      cin ? null : T.put('top:' + pid, h, { expirationTtl: KEEP_TOP_SECONDS }),
    ]).catch(() => {}));
  }
  return { status: 200, body };
}

async function batchFeed(target, n, until, join) {
  const items = [];
  let cursor = target.searchParams.get('cursor'), pages = 0, next = null;
  while (pages < n) {
    const u = new URL(target.toString());
    if (cursor != null) u.searchParams.set('cursor', cursor); else u.searchParams.delete('cursor');
    const up = await upstream(u.toString());
    if (!up.ok) { if (!pages) return { status: up.status }; break; }
    const page = slimFeed(await up.json());
    pages++; items.push(...page.items); next = page.nextCursor;
    const j = join && next != null ? await join(page.items) : null;
    if (j) { items.push(...j.items); next = j.nextCursor; return { status: 200, body: JSON.stringify({ items, nextCursor: next, pages, joined: true }) }; }
    const oldest = page.items.reduce((o, it) => (!o || it.comment.date < o ? it.comment.date : o), null);
    if (next == null || !page.items.length || (until && oldest && oldest < until)) break;
    cursor = next;
  }
  return { status: 200, body: JSON.stringify({ items, nextCursor: next, pages }) };
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (request.method !== 'GET') return new Response('GET only', { status: 405, headers: cors(origin) });
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return new Response('Not allowed', { status: 403 });

    const params = new URL(request.url).searchParams;
    let target;
    try { target = new URL(params.get('url') || ''); }
    catch { return new Response('Missing ?url=', { status: 400, headers: cors(origin) }); }
    const hostOk = target.protocol === 'https:' &&
      (target.hostname === 'substack.com' || /^[a-z0-9-]+\.substack\.com$/i.test(target.hostname));
    if (!hostOk || !(target.pathname.startsWith('/api/v1/') || /^\/sitemap[\w-]*\.xml$/.test(target.pathname))) {
      return new Response('Only Substack public API URLs', { status: 400, headers: cors(origin) });
    }

    const isFeed = target.pathname.includes('/reader/feed/');
    const slim = isFeed && params.get('slim') === '1';
    const batch = isFeed ? Math.min(MAX_BATCH, Math.max(0, parseInt(params.get('batch') || '0', 10) || 0)) : 0;
    const until = /^\d{4}-\d{2}-\d{2}$/.test(params.get('until') || '') ? params.get('until') : '';

    const cache = caches.default;
    const key = new Request(target.toString() + (batch ? '#batch' + batch + until : slim ? '#slim' : ''), { method: 'GET' });
    let res = await cache.match(key);
    if (!res) {
      let status, body, type = 'application/json';
      /* shared week-long memory for Time Travel Machine trips (needs a KV namespace bound as TRIPS) */
      const keep = batch && params.get('keep') === '1' && env && env.TRIPS;
      const b = batch ? (keep && await keepBatch(env, ctx, target, batch, until).catch(() => null)) || await batchFeed(target, batch, until) : null;
      if (b) {
        status = b.status; body = b.body || 'Substack said ' + b.status;
      } else {
        const up = await upstream(target.toString());
        status = up.status; type = up.headers.get('Content-Type') || type;
        body = slim && up.ok ? JSON.stringify(slimFeed(await up.json())) : up.body;
      }
      res = new Response(body, {
        status,
        headers: { 'Content-Type': type, 'Cache-Control': `public, max-age=${CACHE_SECONDS}`, 'X-Upstream-Status': String(status) },
      });
      if (status === 200) ctx.waitUntil(cache.put(key, res.clone()));
    }
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors(origin))) out.headers.set(k, v);
    return out;
  },
};

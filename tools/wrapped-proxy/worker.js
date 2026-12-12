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
 *   keep=1     (Time Travel Machine) also keep the batch for a week in
 *              the TRIPS storage, so anyone travelling to the same handle
 *              and day later gets it instantly. Only days at least 3 days
 *              old are kept, so a day still being written isn't frozen.
 *              Without a TRIPS storage bound, keep=1 is simply ignored.
 *
 * Setup: see README.md in this folder.
 */
const ALLOWED_ORIGINS = [
  'https://magickmica.github.io',
  'http://localhost:8000',
  'http://127.0.0.1:8000',
];
const CACHE_SECONDS = 900;
const KEEP_SECONDS = 7 * 24 * 3600;  // shared trip memory: one week
const KEEP_AFTER_DAYS = 3;           // only remember days that are settled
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

async function keepKey(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return 'trip:' + [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function batchFeed(target, n, until) {
  const items = [];
  let cursor = target.searchParams.get('cursor'), pages = 0, next = null;
  while (pages < n) {
    const u = new URL(target.toString());
    if (cursor != null) u.searchParams.set('cursor', cursor); else u.searchParams.delete('cursor');
    const up = await upstream(u.toString());
    if (!up.ok) { if (!pages) return { status: up.status }; break; }
    const page = slimFeed(await up.json());
    pages++; items.push(...page.items); next = page.nextCursor;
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
      const keep = batch && until && params.get('keep') === '1' && env && env.TRIPS &&
        Date.parse(until) <= Date.now() - KEEP_AFTER_DAYS * 864e5;
      const kk = keep ? await keepKey(key.url) : null;
      const kept = kk ? await env.TRIPS.get(kk).catch(() => null) : null;
      if (kept) {
        status = 200; body = kept;
      } else if (batch) {
        const b = await batchFeed(target, batch, until);
        status = b.status; body = b.body || 'Substack said ' + b.status;
        if (kk && status === 200) ctx.waitUntil(env.TRIPS.put(kk, body, { expirationTtl: KEEP_SECONDS }).catch(() => {}));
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

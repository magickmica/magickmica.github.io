/* SUBSTACK WRAPPED relay — a Cloudflare Worker.
 *
 * Substack's public JSON (profiles, notes, archives) can't be read by
 * another website from the browser, because Substack doesn't send CORS
 * headers. This tiny relay fetches it for wrapped.html and adds them.
 *
 * It is locked down so it can't be used as a general proxy:
 *   - GET only
 *   - only substack.com and *.substack.com
 *   - only /api/v1/ paths and the newsletter sitemap
 *   - only answers pages on ALLOWED_ORIGINS
 * Answers are cached for 15 minutes, so a popular handle costs one
 * request to Substack, not hundreds.
 *
 * Setup: see README.md in this folder.
 */
const ALLOWED_ORIGINS = [
  'https://magickmica.github.io',
  'http://localhost:8000',
  'http://127.0.0.1:8000',
];
const CACHE_SECONDS = 900;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Expose-Headers': 'X-Upstream-Status',
    'Vary': 'Origin',
  };
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (request.method !== 'GET') return new Response('GET only', { status: 405, headers: cors(origin) });
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return new Response('Not allowed', { status: 403 });

    let target;
    try { target = new URL(new URL(request.url).searchParams.get('url') || ''); }
    catch { return new Response('Missing ?url=', { status: 400, headers: cors(origin) }); }
    const hostOk = target.protocol === 'https:' &&
      (target.hostname === 'substack.com' || /^[a-z0-9-]+\.substack\.com$/i.test(target.hostname));
    if (!hostOk || !(target.pathname.startsWith('/api/v1/') || /^\/sitemap[\w-]*\.xml$/.test(target.pathname))) {
      return new Response('Only Substack public API URLs', { status: 400, headers: cors(origin) });
    }

    const cache = caches.default;
    const key = new Request(target.toString(), { method: 'GET' });
    let res = await cache.match(key);
    if (!res) {
      const up = await fetch(target.toString(), {
        /* a plain browser-like request: Substack turns away obvious bots */
        headers: {
          'Accept': 'application/json, text/plain, */*',
          'Accept-Language': 'en-US,en;q=0.9',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
          'Referer': 'https://substack.com/',
        },
        redirect: 'follow',
      });
      res = new Response(up.body, {
        status: up.status,
        headers: { 'Content-Type': up.headers.get('Content-Type') || 'application/json',
                   'Cache-Control': `public, max-age=${CACHE_SECONDS}`,
                   'X-Upstream-Status': String(up.status) },
      });
      if (up.ok) ctx.waitUntil(cache.put(key, res.clone()));
    }
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors(origin))) out.headers.set(k, v);
    return out;
  },
};

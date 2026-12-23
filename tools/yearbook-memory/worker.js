/* ==========================================================
   YEARBOOK MEMORY — a small, separate Cloudflare Worker.
   It does NOT replace or change wrapped-relay.

   When someone finishes reading a year on the Senior Page,
   the Constellation or Yearbook Signatures, the page saves the
   result here for a week. Anyone who opens the same handle
   after that, on any device, gets it instantly.

   Storage: one KV namespace, bound to this Worker as  MEM.
   Keys:    notes:YEAR:handle   (the notes a year is made of)
            sign:YEAR:handle    (a finished signatures book)
            lab:YEAR:handle     (a busy year the Extra Credit page sampled)
   Values:  gzipped JSON, kept for a week.

   GET  /m?k=KEY   -> the saved bytes, or 404
   POST /m?k=KEY   -> save (gzipped JSON body)
   GET  /health    -> {"ok":true,"kv":true} once set up

   Before saving, it checks with Substack that the handle and
   the user id belong together, and that the newest notes in
   the upload are really on that person's notes feed.
   ========================================================== */

const ALLOWED = ['https://magickmica.github.io', 'http://localhost:8000'];
const KEEP = 7 * 86400;               /* seconds a saved year is kept: one week */
const MAX_BYTES = 10 * 1024 * 1024;   /* largest upload (gzipped) */
const RESAVE_AFTER = 3600 * 1000;     /* a key can be saved again after an hour */
const KEY_RE = /^(notes|sign|lab):(20\d\d):([a-z0-9_.-]{1,64})$/;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Expose-Headers': 'X-Saved-At',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
function json(obj, origin, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, origin ? cors(origin) : {}) });
}
async function gunzip(buf) {
  const stream = new Response(buf).body.pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).text();
}
async function substack(url) {
  const r = await fetch(url, { headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; MagickMicaYearbook/1.0)' } });
  if (!r.ok) throw new Error('substack ' + r.status);
  return await r.json();
}

/* the newest notes in the upload must be on the person's notes feed right now
   (or, if they have posted a lot since, everything on the feed must be newer) */
async function notesLookReal(id, notes) {
  const feed = await substack('https://substack.com/api/v1/reader/feed/profile/' + encodeURIComponent(id) + '?types%5B%5D=note&limit=50');
  const live = (feed.items || []).map(function (it) { return it.comment || it; })
    .filter(function (c) { return c && String(c.user_id) === String(id); });
  if (!live.length || !notes.length) return true;
  const liveIds = {};
  live.forEach(function (c) { liveIds[String(c.id)] = 1; });
  const newest = notes.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 3);
  if (newest.some(function (n) { return liveIds[String(n.id)]; })) return true;
  const oldestLive = live.reduce(function (m, c) { return !m || c.date < m ? c.date : m; }, null);
  return oldestLive > newest[0].date;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (url.pathname === '/health') return json({ ok: true, kv: !!env.MEM }, '*');
    if (url.pathname !== '/m') return json({ error: 'not found' }, null, 404);
    if (!ALLOWED.includes(origin)) return json({ error: 'not allowed' }, null, 403);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (!env.MEM) return json({ error: 'KV namespace is not bound as MEM' }, origin, 500);

    const key = String(url.searchParams.get('k') || '').toLowerCase(), m = key.match(KEY_RE);
    if (!m) return json({ error: 'bad key' }, origin, 400);

    if (req.method === 'GET') {
      const got = await env.MEM.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!got || !got.value) return new Response(null, { status: 404, headers: cors(origin) });
      return new Response(got.value, { headers: Object.assign({ 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Saved-At': String(got.metadata && got.metadata.t || '') }, cors(origin)) });
    }

    if (req.method === 'POST') {
      if (+(req.headers.get('Content-Length') || 0) > MAX_BYTES) return json({ error: 'too big' }, origin, 413);
      const last = await env.MEM.get('t:' + key);
      if (last && Date.now() - Number(last) < RESAVE_AFTER) return json({ ok: true, skipped: 'saved recently' }, origin, 200);
      const buf = await req.arrayBuffer();
      if (!buf.byteLength || buf.byteLength > MAX_BYTES) return json({ error: 'bad size' }, origin, 413);

      let data;
      try { data = JSON.parse(await gunzip(buf)); } catch (e) { return json({ error: 'not gzipped JSON' }, origin, 400); }
      const year = +m[2], handle = m[3];
      if (!data || data.v !== 1 || data.year !== year || String(data.handle || '').toLowerCase() !== handle || !data.profile || data.profile.id == null)
        return json({ error: 'does not match the key' }, origin, 400);
      if (m[1] === 'notes' && !Array.isArray(data.notes)) return json({ error: 'no notes' }, origin, 400);
      if (m[1] === 'sign' && !(data.got && Array.isArray(data.got.list))) return json({ error: 'no signatures' }, origin, 400);
      if (m[1] === 'lab' && !(Array.isArray(data.notes) && Array.isArray(data.list) && data.est)) return json({ error: 'not a sampled year' }, origin, 400);

      try {
        const prof = await substack('https://substack.com/api/v1/user/' + encodeURIComponent(handle) + '/public_profile');
        if (String(prof.id) !== String(data.profile.id)) return json({ error: 'handle and id do not match' }, origin, 422);
        if (m[1] !== 'sign' && !(await notesLookReal(prof.id, data.notes))) return json({ error: 'notes do not match the feed' }, origin, 422);
      } catch (e) {
        return json({ error: 'could not check with Substack: ' + e.message }, origin, 502);
      }

      await env.MEM.put(key, buf, { expirationTtl: KEEP, metadata: { t: Date.now() } });
      await env.MEM.put('t:' + key, String(Date.now()), { expirationTtl: 3600 });
      return json({ ok: true }, origin);
    }
    return json({ error: 'method not allowed' }, origin, 405);
  }
};

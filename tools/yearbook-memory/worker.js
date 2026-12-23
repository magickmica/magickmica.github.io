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
   GET  /health    -> {"ok":true,"kv":true,"db":true,"key":true} once set up

   LOOKUP TALLY (private, for Mica only)
   POST /hit?h=HANDLE&p=PAGE&v=typed|link
                   -> the yearbook pages send this with sendBeacon when a
                      handle is looked up. It answers at once and writes in
                      the background, so a page never waits on it.
                      Stored: the handle, which page, typed or opened from a
                      link, and the time. Nothing else: no IP address, no
                      browser, no location, no cookies.
   GET  /admin     -> the dashboard (asks for the password)
   GET  /admin/data -> the numbers, only with the password
   Storage: one D1 database, bound to this Worker as  DB.
   Password: a secret named  ADMIN_KEY  in the Worker's settings.

   Before saving, it checks with Substack that the handle and
   the user id belong together, and that the newest notes in
   the upload are really on that person's notes feed.
   ========================================================== */

const ALLOWED = ['https://magickmica.github.io', 'http://localhost:8000'];
const KEEP = 7 * 86400;               /* seconds a saved year is kept: one week */
const MAX_BYTES = 10 * 1024 * 1024;   /* largest upload (gzipped) */
const RESAVE_AFTER = 3600 * 1000;     /* a key can be saved again after an hour */
const KEY_RE = /^(notes|sign|lab):(20\d\d):([a-z0-9_.-]{1,64})$/;

/* ───────── lookup tally ───────── */
const PAGE_RE = /^[a-z][a-z0-9:-]{0,39}$/;
const HIT_KEEP_DAYS = 400;            /* lookups older than this are deleted */
let tableReady = false;
const recentHits = new Map();         /* drops a double tap of the same handle within 30 s */

function tallyHandle(raw) {
  let v = String(raw || '').trim().slice(0, 200), m;
  if ((m = v.match(/substack\.com\/@([\w.-]+)/i))) v = m[1];
  else if ((m = v.match(/^(?:https?:\/\/)?([\w-]+)\.substack\.com/i)) && !/^(www|open)$/i.test(m[1])) v = m[1];
  else v = v.replace(/^@/, '').replace(/[\/?#].*$/, '');
  v = v.toLowerCase();
  return /^[a-z0-9_.-]{1,64}$/.test(v) ? v : '';
}
async function ensureTable(db) {
  if (tableReady) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS lookups (t INTEGER NOT NULL, handle TEXT NOT NULL, page TEXT NOT NULL, via TEXT NOT NULL DEFAULT \'typed\')'),
    db.prepare('CREATE INDEX IF NOT EXISTS lookups_t ON lookups (t)'),
    db.prepare('CREATE INDEX IF NOT EXISTS lookups_handle ON lookups (handle, t)')
  ]);
  tableReady = true;
}
async function saveHit(db, handle, page, via) {
  await ensureTable(db);
  await db.prepare('INSERT INTO lookups (t, handle, page, via) VALUES (?, ?, ?, ?)').bind(Date.now(), handle, page, via).run();
}
function hit(req, env, ctx, url, origin) {
  const done = new Response(null, { status: 204, headers: origin && ALLOWED.includes(origin) ? cors(origin) : {} });
  if (req.method === 'OPTIONS') return done;
  if (req.method !== 'POST' || !env.DB || !ALLOWED.includes(origin)) return done;
  const handle = tallyHandle(url.searchParams.get('h'));
  const page = String(url.searchParams.get('p') || '').toLowerCase();
  const via = url.searchParams.get('v') === 'link' ? 'link' : 'typed';
  if (!handle || !PAGE_RE.test(page)) return done;
  const k = handle + '|' + page, now = Date.now();
  if (now - (recentHits.get(k) || 0) < 30000) return done;
  recentHits.set(k, now);
  if (recentHits.size > 500) recentHits.clear();
  ctx.waitUntil(saveHit(env.DB, handle, page, via).catch(function () {}));
  return done;
}

/* the password check: same time whether it is close or not, and a wrong one waits a second */
async function keyOk(req, env) {
  const want = String(env.ADMIN_KEY || ''), got = String((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!want || !got) return false;
  const enc = new TextEncoder();
  const a = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(want)));
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(got)));
  return crypto.subtle.timingSafeEqual(a, b);
}
function privateJSON(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
async function adminData(req, env, url) {
  if (!env.ADMIN_KEY) return privateJSON({ error: 'No password yet. Add a secret named ADMIN_KEY in the Worker settings.' }, 503);
  if (!(await keyOk(req, env))) { await new Promise(function (r) { setTimeout(r, 1000); }); return privateJSON({ error: 'Wrong password.' }, 401); }
  if (!env.DB) return privateJSON({ error: 'The D1 database is not bound as DB yet.' }, 503);
  const db = env.DB;
  await ensureTable(db);
  const now = Date.now(), day = 86400000;
  const days = Math.max(1, Math.min(HIT_KEEP_DAYS, +url.searchParams.get('days') || 30));
  const since = now - days * day;
  const q = tallyHandle(url.searchParams.get('q'));
  await db.prepare('DELETE FROM lookups WHERE t < ?').bind(now - HIT_KEEP_DAYS * day).run();
  const res = await db.batch([
    db.prepare('SELECT COUNT(*) AS n, COUNT(DISTINCT handle) AS people FROM lookups WHERE t >= ?').bind(since),
    db.prepare('SELECT COUNT(*) AS n FROM lookups WHERE t >= ?').bind(now - day),
    db.prepare('SELECT COUNT(*) AS n, COUNT(DISTINCT handle) AS people, MIN(t) AS first FROM lookups'),
    db.prepare('SELECT handle, COUNT(*) AS n, MIN(t) AS first, MAX(t) AS last, GROUP_CONCAT(DISTINCT page) AS pages, SUM(via = \'link\') AS links FROM lookups WHERE t >= ? GROUP BY handle ORDER BY n DESC, last DESC LIMIT 300').bind(since),
    db.prepare('SELECT page, COUNT(*) AS n FROM lookups WHERE t >= ? GROUP BY page ORDER BY n DESC').bind(since),
    q ? db.prepare('SELECT t, handle, page, via FROM lookups WHERE t >= ? AND handle = ? ORDER BY t DESC LIMIT 200').bind(since, q)
      : db.prepare('SELECT t, handle, page, via FROM lookups WHERE t >= ? ORDER BY t DESC LIMIT 200').bind(since),
    db.prepare('SELECT t FROM lookups WHERE t >= ? ORDER BY t').bind(Math.max(since, now - 60 * day))
  ]);
  return privateJSON({
    now: now, days: days, q: q,
    range: res[0].results[0], today: res[1].results[0].n, ever: res[2].results[0],
    handles: res[3].results, pages: res[4].results, recent: res[5].results,
    times: res[6].results.map(function (r) { return r.t; })
  });
}
const ADMIN_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Yearbook lookups</title>
<style>
  :root { --bg: #f6f4fb; --card: #ffffff; --ink: #191919; --soft: #666666; --line: #e6e2ef; --bar: #257de0; --bar-hi: #1757ac; --accent: #b0359a; }
  @media (prefers-color-scheme: dark) { :root { --bg: #0f0d14; --card: #191919; --ink: #efefef; --soft: #9c9c9c; --line: #2c2934; --bar: #338ced; --bar-hi: #84b9f3; --accent: #ff8fe0; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 20px 16px 60px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h1 span { color: var(--accent); }
  h2 { font-size: 15px; margin: 0 0 12px; }
  .sub { color: var(--soft); margin: 0 0 18px; font-size: 13px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 16px; margin-bottom: 14px; }
  .bar-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 14px; }
  button, input { font: inherit; color: inherit; }
  button { border: 1px solid var(--line); background: var(--card); border-radius: 999px; padding: 7px 14px; cursor: pointer; }
  button[aria-pressed="true"] { background: var(--ink); color: var(--card); border-color: var(--ink); }
  button.primary { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }
  input[type=password], input[type=search] { border: 1px solid var(--line); background: var(--card); border-radius: 10px; padding: 9px 12px; min-width: 0; }
  .spacer { flex: 1; }
  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 14px; }
  .tile { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px; }
  .tile b { display: block; font-size: 30px; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .tile span { color: var(--soft); font-size: 13px; }
  .two { display: grid; grid-template-columns: 2fr 1fr; gap: 14px; align-items: start; }
  @media (max-width: 760px) { .tiles { grid-template-columns: repeat(2, 1fr); } .two { grid-template-columns: 1fr; } .hide-sm { display: none; } }
  #chart { position: relative; height: 170px; display: flex; align-items: flex-end; gap: 2px; border-bottom: 1px solid var(--line); }
  #chart .col { flex: 1; height: 100%; display: flex; align-items: flex-end; cursor: default; }
  #chart .col i { display: block; width: 100%; background: var(--bar); border-radius: 4px 4px 0 0; min-height: 0; }
  #chart .col:hover i { background: var(--bar-hi); }
  .axis { display: flex; justify-content: space-between; color: var(--soft); font-size: 12px; margin-top: 6px; }
  #tip { position: fixed; pointer-events: none; background: var(--ink); color: var(--card); font-size: 12px; padding: 5px 8px; border-radius: 6px; display: none; z-index: 9; white-space: nowrap; }
  .pg { display: grid; grid-template-columns: 1fr auto; gap: 2px 10px; align-items: center; margin-bottom: 8px; font-size: 13px; }
  .pg .track { grid-column: 1 / -1; height: 8px; border-radius: 4px; background: var(--line); overflow: hidden; }
  .pg .track i { display: block; height: 100%; background: var(--bar); border-radius: 4px; }
  .num { font-variant-numeric: tabular-nums; text-align: right; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th { text-align: left; color: var(--soft); font-weight: 500; font-size: 12px; border-bottom: 1px solid var(--line); padding: 6px 8px; }
  td { border-bottom: 1px solid var(--line); padding: 7px 8px; vertical-align: top; }
  tr:last-child td { border-bottom: 0; }
  a { color: var(--accent); text-decoration: none; }
  a:hover { text-decoration: underline; }
  .chip { display: inline-block; font-size: 11px; padding: 1px 7px; border-radius: 999px; border: 1px solid var(--line); color: var(--soft); margin: 1px 3px 1px 0; white-space: nowrap; }
  .soft { color: var(--soft); }
  .scroll { max-height: 520px; overflow: auto; }
  #login { max-width: 380px; margin: 12vh auto 0; }
  #login form { display: flex; gap: 8px; margin-top: 12px; }
  #login input { flex: 1; }
  #msg { color: var(--accent); min-height: 1.4em; margin-top: 10px; font-size: 14px; }
  .linkish { background: none; border: 0; padding: 0; color: var(--accent); cursor: pointer; }
  .filter { background: var(--card); border: 1px dashed var(--accent); border-radius: 10px; padding: 8px 12px; margin-bottom: 14px; display: none; }
</style>
</head>
<body>
<div id="tip"></div>

<div class="wrap" id="login">
  <div class="card">
    <h1>Yearbook <span>lookups</span></h1>
    <p class="sub">Private. Type your dashboard password.</p>
    <form id="loginForm">
      <input type="password" id="pw" autocomplete="current-password" placeholder="Password" aria-label="Password" required>
      <button class="primary" type="submit">Open</button>
    </form>
    <label class="soft" style="display:block;margin-top:10px;font-size:13px"><input type="checkbox" id="remember" checked> Remember on this device</label>
    <div id="msg" role="status"></div>
  </div>
</div>

<div class="wrap" id="app" hidden>
  <h1>Yearbook <span>lookups</span></h1>
  <p class="sub" id="subline">Which Substack handles people look up on the yearbook pages. No IP addresses or visitor details are kept.</p>

  <div class="bar-row" id="ranges">
    <button data-d="1">Last 24 hours</button>
    <button data-d="7">7 days</button>
    <button data-d="30">30 days</button>
    <button data-d="90">90 days</button>
    <button data-d="400">Everything</button>
    <span class="spacer"></span>
    <button id="refresh">Refresh</button>
    <button id="out">Sign out</button>
  </div>

  <div class="tiles">
    <div class="tile"><b id="tN">0</b><span id="tNl">lookups</span></div>
    <div class="tile"><b id="tP">0</b><span>different handles</span></div>
    <div class="tile"><b id="tT">0</b><span>in the last 24 hours</span></div>
    <div class="tile"><b id="tE">0</b><span id="tEl">all time</span></div>
  </div>

  <div class="two">
    <div class="card">
      <h2 id="chartTitle">Lookups per day</h2>
      <div id="chart" role="img" aria-label="Lookups per day"></div>
      <div class="axis"><span id="ax0"></span><span id="ax1"></span></div>
    </div>
    <div class="card">
      <h2>Which page</h2>
      <div id="pages"></div>
    </div>
  </div>

  <div class="two">
    <div class="card">
      <div class="bar-row" style="margin-bottom:8px">
        <h2 style="margin:0">Most looked up</h2>
        <span class="spacer"></span>
        <input type="search" id="find" placeholder="Find a handle" aria-label="Find a handle">
      </div>
      <div class="scroll">
        <table>
          <thead><tr><th>Handle</th><th class="num">Times</th><th class="hide-sm">Pages</th><th>Last looked up</th></tr></thead>
          <tbody id="handles"></tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <h2>Latest lookups</h2>
      <div class="filter" id="filter"></div>
      <div class="scroll">
        <table>
          <tbody id="recent"></tbody>
        </table>
      </div>
    </div>
  </div>
</div>

<script>
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var STORE = 'yb-admin-key';
  var key = '', days = 7, only = '', data = null, timer = null;
  try { key = localStorage.getItem(STORE) || sessionStorage.getItem(STORE) || ''; } catch (e) {}

  var PAGE_NAMES = {
    'senior': 'Senior Page', 'constellation': 'Constellation', 'signatures': 'Yearbook Signatures',
    'lab:locker': 'Locker', 'lab:super': 'Superlatives', 'lab:lunch': 'Lunch Table', 'lab:report': 'Report Card',
    'lab:pass': 'Hall Pass', 'lab:neck': 'Necklace', 'lab:capsule': 'Time Capsule',
    'lab:neck-friend': 'Necklace (friend\u2019s half)', 'lab:locker-friend': 'Locker (friend added)'
  };
  function pageName(p) { return PAGE_NAMES[p] || p; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return (n || 0).toLocaleString(); }
  function when(t) {
    var d = new Date(t), now = new Date(), mins = Math.round((now - d) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + ' min ago';
    var sameDay = d.toDateString() === now.toDateString();
    var time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (sameDay) return 'today ' + time;
    var y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'yesterday ' + time;
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + time;
  }
  function profile(h) { return '<a href="https://substack.com/@' + encodeURIComponent(h) + '" target="_blank" rel="noopener noreferrer">@' + esc(h) + '</a>'; }

  function showLogin(text) {
    $('app').hidden = true; $('login').hidden = false; $('msg').textContent = text || '';
    if (timer) { clearInterval(timer); timer = null; }
    setTimeout(function () { $('pw').focus(); }, 0);
  }
  function saveKey(k, remember) {
    key = k;
    try { localStorage.removeItem(STORE); sessionStorage.removeItem(STORE); (remember ? localStorage : sessionStorage).setItem(STORE, k); } catch (e) {}
  }
  function forget() { key = ''; try { localStorage.removeItem(STORE); sessionStorage.removeItem(STORE); } catch (e) {} }

  async function load() {
    if (!key) return showLogin();
    var u = '/admin/data?days=' + days + (only ? '&q=' + encodeURIComponent(only) : '');
    var r, j;
    try { r = await fetch(u, { headers: { 'Authorization': 'Bearer ' + key }, cache: 'no-store' }); j = await r.json(); }
    catch (e) { $('subline').textContent = 'Could not reach the worker. Try Refresh.'; return; }
    if (r.status === 401) { forget(); return showLogin('Wrong password.'); }
    if (!r.ok) { $('login').hidden = true; $('app').hidden = false; $('subline').textContent = j.error || 'Something went wrong.'; return; }
    data = j; $('login').hidden = true; $('app').hidden = false;
    $('subline').textContent = 'Which Substack handles people look up on the yearbook pages. No IP addresses or visitor details are kept. Updated ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.';
    draw();
    if (!timer) timer = setInterval(function () { if (!document.hidden) load(); }, 60000);
  }

  function draw() {
    var d = data;
    document.querySelectorAll('#ranges [data-d]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.d === days)); });
    $('tN').textContent = fmt(d.range.n); $('tNl').textContent = days >= 400 ? 'lookups kept' : days === 1 ? 'lookups in 24 hours' : 'lookups in ' + days + ' days';
    $('tP').textContent = fmt(d.range.people);
    $('tT').textContent = fmt(d.today);
    $('tE').textContent = fmt(d.ever.n);
    $('tEl').textContent = d.ever.first ? 'all time, since ' + new Date(d.ever.first).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : 'all time';
    drawChart(d); drawPages(d); drawHandles(); drawRecent(d);
  }

  function drawChart(d) {
    var hourly = days === 1, n = hourly ? 24 : Math.min(days, 60), step = hourly ? 3600000 : 86400000;
    var buckets = [], end = new Date();
    if (hourly) { end.setMinutes(0, 0, 0); } else { end.setHours(0, 0, 0, 0); }
    for (var i = n - 1; i >= 0; i--) {
      var s = new Date(end); if (hourly) s.setHours(end.getHours() - i); else s.setDate(end.getDate() - i);
      buckets.push({ s: +s, n: 0 });
    }
    d.times.forEach(function (t) {
      for (var k = buckets.length - 1; k >= 0; k--) { if (t >= buckets[k].s) { buckets[k].n++; break; } }
    });
    var max = Math.max(1, Math.max.apply(null, buckets.map(function (b) { return b.n; })));
    $('chartTitle').textContent = hourly ? 'Lookups per hour, last 24 hours' : 'Lookups per day, last ' + n + ' days';
    $('chart').innerHTML = buckets.map(function (b) {
      var label = hourly ? new Date(b.s).toLocaleTimeString([], { hour: 'numeric' }) : new Date(b.s).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      return '<div class="col" data-tip="' + esc(label + ': ' + fmt(b.n) + (b.n === 1 ? ' lookup' : ' lookups')) + '"><i style="height:' + (b.n ? Math.max(2, b.n / max * 100) : 0) + '%"></i></div>';
    }).join('');
    var f = function (t) { return hourly ? new Date(t).toLocaleTimeString([], { hour: 'numeric' }) : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }); };
    $('ax0').textContent = f(buckets[0].s); $('ax1').textContent = hourly ? 'now' : 'today';
    $('chart').setAttribute('aria-label', $('chartTitle').textContent + '. Busiest: ' + fmt(max) + '.');
  }

  function drawPages(d) {
    var max = Math.max(1, d.pages.length ? d.pages[0].n : 1);
    $('pages').innerHTML = d.pages.length ? d.pages.map(function (p) {
      return '<div class="pg"><span>' + esc(pageName(p.page)) + '</span><span class="num">' + fmt(p.n) + '</span><div class="track"><i style="width:' + (p.n / max * 100) + '%"></i></div></div>';
    }).join('') : '<p class="soft">Nothing yet.</p>';
  }

  function drawHandles() {
    var q = $('find').value.trim().replace(/^@/, '').toLowerCase();
    var rows = data.handles.filter(function (h) { return !q || h.handle.indexOf(q) !== -1; });
    $('handles').innerHTML = rows.length ? rows.map(function (h) {
      var pages = String(h.pages || '').split(',').filter(Boolean).map(function (p) { return '<span class="chip">' + esc(pageName(p)) + '</span>'; }).join('');
      return '<tr><td>' + profile(h.handle) + ' <button class="linkish" data-only="' + esc(h.handle) + '" title="Show only this handle\u2019s lookups">\u2192</button>' +
        (h.links ? '<div class="soft" style="font-size:12px">' + fmt(h.links) + ' from a shared link</div>' : '') + '</td><td class="num">' + fmt(h.n) + '</td><td class="hide-sm">' + pages + '</td><td class="soft" style="white-space:nowrap">' + esc(when(h.last)) + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="soft">' + (q ? 'No handle matches.' : 'No lookups yet. They show up here as soon as someone uses a yearbook page.') + '</td></tr>';
  }

  function drawRecent(d) {
    $('filter').style.display = only ? 'block' : 'none';
    $('filter').innerHTML = only ? 'Only ' + profile(only) + ' \u00b7 <button class="linkish" id="clearOnly">show everyone</button>' : '';
    $('recent').innerHTML = d.recent.length ? d.recent.map(function (r) {
      return '<tr><td>' + profile(r.handle) + '<div class="soft" style="font-size:12px">' + esc(pageName(r.page)) + (r.via === 'link' ? ' \u00b7 shared link' : '') + '</div></td><td class="soft" style="text-align:right;white-space:nowrap">' + esc(when(r.t)) + '</td></tr>';
    }).join('') : '<tr><td class="soft">Nothing in this time range.</td></tr>';
  }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault(); var v = $('pw').value; if (!v) return;
    saveKey(v, $('remember').checked); $('pw').value = ''; $('msg').textContent = 'Opening\u2026'; load();
  });
  $('ranges').addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (b) { days = +b.dataset.d; load(); }
  });
  $('refresh').onclick = load;
  $('out').onclick = function () { forget(); data = null; showLogin('Signed out.'); };
  $('find').addEventListener('input', function () { if (data) drawHandles(); });
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-only]'); if (o) { only = o.dataset.only; load(); return; }
    if (e.target.id === 'clearOnly') { only = ''; load(); }
  });
  $('chart').addEventListener('mousemove', function (e) {
    var c = e.target.closest('.col'), tip = $('tip');
    if (!c) { tip.style.display = 'none'; return; }
    tip.textContent = c.dataset.tip; tip.style.display = 'block';
    tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 12) + 'px'; tip.style.top = (e.clientY - 34) + 'px';
  });
  $('chart').addEventListener('mouseleave', function () { $('tip').style.display = 'none'; });

  if (key) load(); else showLogin();
})();
</script>
</body>
</html>
`;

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
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (url.pathname === '/health') return json({ ok: true, kv: !!env.MEM, db: !!env.DB, key: !!env.ADMIN_KEY }, '*');
    if (url.pathname === '/hit') return hit(req, env, ctx, url, origin);
    if (url.pathname === '/admin' || url.pathname === '/admin/') return new Response(ADMIN_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' } });
    if (url.pathname === '/admin/data') return adminData(req, env, url);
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

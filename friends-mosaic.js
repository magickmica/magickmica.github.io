/* ==========================================================
   FRIEND MOSAIC: a yearbook spin-off.
   Your Substack friends' faces are stamped thousands of times, each stamp
   tinted to one spot of a portrait. The stamps paint you first, then fly to
   new spots and become each friend in turn.
   Friends come from the shared yearbook memory when anyone has read this
   year already (signatures.html and yearbook-lab.html fill it), otherwise
   from a quick look at a dozen pages of the public notes feed.
   One canvas, one atlas image, one drawImage per stamp: nothing else moves.
   ========================================================== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var Q = new URLSearchParams(location.search);
  var DEMO = window.FM_DEMO || null;      /* private previews can bring their own friends */
  var SITE = 'https://magickmica.github.io/friends-mosaic.html';
  var W = 1080, H = 1350;
  var YEAR = (function () {
    var now = new Date(), q = +Q.get('year');
    var def = now.getMonth() === 0 && now.getDate() < 15 ? now.getFullYear() - 1 : now.getFullYear();
    return q >= 2020 && q <= now.getFullYear() ? q : def;
  })();

  /* ───────────── small helpers ───────────── */
  function fmt(n) { return (n || 0).toLocaleString('en-US'); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function shortName(n) { n = String(n || '').normalize('NFKC'); return n.split(/\s+[|•·–—]\s+|\s*\|\s*/)[0].trim() || n; }
  function seeded(str) { var h = 1779033703 ^ str.length; for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  function safeImg(u) { return typeof u === 'string' && /^https:\/\/([\w-]+\.)*(substack\.com|substackcdn\.com|s3\.amazonaws\.com)\//.test(u) ? u : null; }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOut(x) { return 1 - (1 - x) * (1 - x) * (1 - x); }
  function easeInOut(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  /* ───────────── reading Substack (as in yearbook-lab.js) ───────────── */
  var RELAY = 'https://wrapped-relay.magickmica.workers.dev/?url=';
  var MEM = 'https://yearbook-memory.magickmica.workers.dev/m';
  var RELAYS = [
    { name: 'magick relay', wrap: function (u) { return RELAY + encodeURIComponent(u); } },
    { name: 'direct', wrap: function (u) { return u; } },
    { name: 'allorigins', wrap: function (u) { return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); } },
    { name: 'codetabs', wrap: function (u) { return 'https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(u); } },
    { name: 'corsproxy', wrap: function (u) { return 'https://corsproxy.io/?url=' + encodeURIComponent(u); } }
  ];
  var relayIdx = 0, relayFails = {};
  async function tryFetch(url, R) {
    var t;
    try {
      var r = await Promise.race([fetch(R.wrap(url), { credentials: 'omit' }),
        new Promise(function (_, rej) { t = setTimeout(function () { rej(new Error('timed out')); }, 15000); })]);
      if (r.status === 404) { var nf = new Error('not found'); nf.notFound = true; throw nf; }
      if (!r.ok) { var bad = new Error('HTTP ' + r.status); bad.busy = r.status === 429; throw bad; }
      return JSON.parse(await r.text());
    } finally { clearTimeout(t); }
  }
  async function getJSON(url) {
    var waits = [2000, 5000, 10000], last, busy = false;
    for (var i = 0; i <= waits.length; i++) {
      for (var k = 0; k < RELAYS.length; k++) {
        var n = (relayIdx + k) % RELAYS.length, R = RELAYS[n];
        if (n && relayFails[R.name] >= 3) continue;
        try { var j = await tryFetch(url, R); relayIdx = n; relayFails[R.name] = 0; return j; }
        catch (e) { if (e.notFound) throw e; last = e; busy = busy || e.busy; relayFails[R.name] = (relayFails[R.name] || 0) + 1; }
      }
      relayIdx = 0;
      if (i === waits.length) break;
      if (busy) say('Substack is busy. Trying again in a moment…');
      await sleep(waits[i]);
    }
    last.busy = busy; throw last;
  }
  /* when Substack says "slow down", wait a moment and ask the same relay again */
  async function ask(url) {
    for (var i = 0; i < 8; i++) {
      try { return await tryFetch(url, RELAYS[0]); }
      catch (e) { if (e.notFound) throw e; if (!e.busy) break; await sleep(Math.min(3000, 900 + i * 300) + Math.random() * 400); }
    }
    return getJSON(url);
  }
  function cleanHandle(v) {
    v = String(v || '').trim();
    var m = v.match(/substack\.com\/@([\w.-]+)/i); if (m) return { handle: m[1].toLowerCase() };
    m = v.match(/^(?:https?:\/\/)?([\w-]+)\.substack\.com/i); if (m && m[1] !== 'www' && m[1] !== 'open') return { sub: m[1].toLowerCase() };
    return { handle: v.replace(/^@/, '').replace(/[\/?#].*$/, '').toLowerCase() };
  }
  async function findProfile(input) {
    var c = cleanHandle(input), api = 'https://substack.com/api/v1/user/';
    if (c.handle) {
      try { return await ask(api + encodeURIComponent(c.handle) + '/public_profile'); }
      catch (e) { if (!e.notFound) throw e; }
    }
    var sub = c.sub || c.handle, arch = null;
    if (/^[\w-]+$/.test(sub)) { try { arch = await getJSON('https://' + sub + '.substack.com/api/v1/archive?sort=new'); } catch (e) {} }
    var posts = Array.isArray(arch) ? arch : arch && arch.posts;
    var by = posts && posts[0] && posts[0].publishedBylines && posts[0].publishedBylines[0];
    if (by && by.handle) return await ask(api + encodeURIComponent(by.handle) + '/public_profile');
    var nf = new Error('not found'); nf.notFound = true; throw nf;
  }
  function feedPage(id, cursor) { return ask('https://substack.com/api/v1/reader/feed/profile/' + encodeURIComponent(id) + (cursor != null ? '?cursor=' + encodeURIComponent(cursor) : '')); }
  function bookmarkAt(ms) { var d = new Date(ms).toISOString(); return btoa(JSON.stringify({ before_timestamp: d, entity_key: 'c-1', pinned_entity_keys: [], context_timestamp: d, prepended_post_ids: null, page_number: 1 })); }
  async function hands(jobs, work) {
    var next = 0;
    async function hand() { while (next < jobs.length) { var j = jobs[next++]; try { if (await work(j) === false) next = jobs.length; } catch (e) {} await sleep(120); } }
    await Promise.all([hand(), hand(), hand()]);
  }

  /* the shared yearbook memory, read only: a full read there is better than anything quick */
  function memKey(kind, h) { return /^[a-z0-9_.-]{1,64}$/.test(h) ? kind + ':' + YEAR + ':' + h : null; }
  async function memGet(kind, h) {
    var k = memKey(kind, h); if (!k || !window.DecompressionStream) return null;
    try {
      var r = await Promise.race([fetch(MEM + '?k=' + encodeURIComponent(k), { credentials: 'omit' }), new Promise(function (_, rej) { setTimeout(function () { rej(new Error('slow')); }, 5000); })]);
      if (!r.ok) return null;
      var rec = JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text());
      return rec && rec.v === 1 && rec.year === YEAR && String(rec.handle).toLowerCase() === h && rec.profile ? rec : null;
    } catch (e) { return null; }
  }

  /* ───────────── friends ───────────── */
  function slimProfile(p) { return { id: String(p.id), handle: String(p.handle || '').slice(0, 64), name: String(p.name || '').slice(0, 120), photo: safeImg(p.photo_url || p.photo) }; }
  function slimFriend(p) {
    return { id: String(p.id), name: String(p.name || p.handle || 'a friend').slice(0, 120), handle: /^[\w.-]{1,64}$/.test(p.handle || '') ? p.handle : '', photo: safeImg(p.photo) || '',
      score: (+p.restacks || 0) + (+p.quotes || 0) * 1.5 + (+p.mentions || 0) };
  }
  /* faces the yearbook pages already looked up on this device */
  function knownFaces(list) {
    var f = {}; try { f = JSON.parse(localStorage.getItem('yb-faces') || '{}') || {}; } catch (e) {}
    list.forEach(function (p) { var k = f[p.id]; if (!p.photo && k && safeImg(k.photo)) p.photo = k.photo; if (!p.handle && k && /^[\w.-]{1,64}$/.test(k.handle || '')) p.handle = k.handle; });
    return list;
  }
  function fromList(profile, list) {
    var me = slimProfile(profile);
    return { profile: me, friends: knownFaces((list || []).filter(function (p) { return p && /^\d+$/.test(String(p.id)) && String(p.id) !== me.id; }).map(slimFriend)).sort(function (a, b) { return b.score - a.score; }) };
  }
  /* a quick look: the newest pages, plus a page or two at five spots spread across the year */
  async function quickFriends(profile, onStep) {
    var uid = String(profile.id), people = {}, now = Date.now();
    var from = +new Date(YEAR + '-01-01'), to = Math.min(now, +new Date((YEAR + 1) + '-01-01'));
    function person(u, kind) {
      if (!u || u.id == null || String(u.id) === uid) return;
      var p = people[u.id] || (people[u.id] = { id: String(u.id), name: '', handle: '', photo: '', restacks: 0, quotes: 0 });
      if (u.name && !p.name) p.name = u.name;
      if (u.handle && !p.handle) p.handle = u.handle;
      if (u.photo_url && !p.photo) p.photo = u.photo_url;
      p[kind]++;
    }
    function take(items) {
      items.forEach(function (it) {
        var cx = it.context || {}, c = it.comment, restack = /restack/.test(String(cx.type || ''));
        if (c && restack && String(c.user_id) !== uid) person({ id: c.user_id, name: c.name, handle: c.handle, photo_url: c.photo_url }, 'restacks');
        else if (!c && it.post && restack) person((it.post.publishedBylines || []).filter(function (b) { return String(b.id) !== uid; })[0], 'restacks');
        else if (c && String(c.user_id) === uid) (c.attachments || []).forEach(function (a) {
          var q = a && a.type === 'comment' && a.comment;
          if (q) person(q.user || { id: q.user_id, name: q.name, handle: q.handle, photo_url: q.photo_url }, 'quotes');
        });
      });
    }
    function withPhotos() { var n = 0; for (var k in people) if (people[k].photo) n++; return n; }
    var jobs = [{ c: null }], done = 0, total;
    for (var k = 1; k <= 5; k++) { var at = to - (to - from) * k / 6; if (at > from) jobs.push({ c: bookmarkAt(at) }); }
    total = jobs.length * 2;
    await hands(jobs, async function (j) {
      var c = j.c;
      for (var p = 0; p < 2; p++) {
        var d = await feedPage(profile.id, c); take(d.items || []); onStep(++done / total);
        if (withPhotos() >= 40) return false;      /* plenty of faces: stop asking */
        c = d.nextCursor != null ? d.nextCursor : d.next_cursor;
        if (c == null || !(d.items || []).length) return;
      }
    });
    return Object.keys(people).map(function (k) { return people[k]; });
  }
  var KEEP = 'fm-friends:' + YEAR + ':', DAY = 864e5;
  function keptGet(h) {
    try {
      var r = JSON.parse(localStorage.getItem(KEEP + h));
      if (r && r.f && r.f.profile && Array.isArray(r.f.friends) && Date.now() - r.t < DAY) return r.f;
      var y = JSON.parse(localStorage.getItem('yb-kept:' + YEAR + ':' + h));      /* a year the Extra Credit page read on this device */
      if (y && y.b && y.b.profile && Array.isArray(y.b.list) && Date.now() - y.t < DAY) return fromList(y.b.profile, y.b.list);
    } catch (e) {}
    return null;
  }
  function keptPut(h, f) {
    try {
      var all = JSON.parse(localStorage.getItem(KEEP + 'index') || '[]').filter(function (x) { return x !== h; });
      all.push(h); while (all.length > 6) localStorage.removeItem(KEEP + all.shift());
      localStorage.setItem(KEEP + h, JSON.stringify({ t: Date.now(), f: { profile: f.profile, friends: f.friends.slice(0, 60) } }));
      localStorage.setItem(KEEP + 'index', JSON.stringify(all));
    } catch (e) {}
  }
  async function loadFriends(input, onStep) {
    var h = cleanHandle(input).handle || '';
    if (DEMO) { if (DEMO.books[h]) return DEMO.books[h]; var d = new Error('not found'); d.notFound = true; throw d; }
    var kept = h && keptGet(h); if (kept) return kept;
    if (h) {
      var recs = await Promise.all([memGet('sign', h), memGet('lab', h)]), sign = recs[0], lab = recs[1];
      if (sign && sign.got && Array.isArray(sign.got.list) && sign.got.list.length) { kept = fromList(sign.profile, sign.got.list); keptPut(h, kept); return kept; }
      if (lab && Array.isArray(lab.list) && lab.list.length) { kept = fromList(lab.profile, lab.list); keptPut(h, kept); return kept; }
    }
    onStep(.05, 'Looking up ' + input + '…');
    var profile = await findProfile(input);
    onStep(.12, 'Gathering your friends’ faces…');
    var list = await quickFriends(profile, function (f) { onStep(.12 + f * .7, 'Gathering your friends’ faces…'); });
    var f = fromList(profile, list);
    h = String(profile.handle || h).toLowerCase();
    if (f.friends.length) keptPut(h, f);
    return f;
  }

  /* ───────────── pictures ───────────── */
  function loadImg(src, size) {
    return new Promise(function (res) {
      if (!src) return res(null);
      var im = new Image(), t = setTimeout(function () { im.src = ''; res(null); }, 10000);
      im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = function () { clearTimeout(t); res(im); };
      im.onerror = function () { clearTimeout(t); res(null); };
      im.src = /^(data|blob):/.test(src) ? src : 'https://substackcdn.com/image/fetch/w_' + size + ',h_' + size + ',c_fill,f_jpg,q_80/' + encodeURIComponent(src);
    });
  }

  /* ───────────── the mosaic ─────────────
     The portrait is an N×N grid inside a 1000px square. Every stamp is one friend's
     face tinted to one of 216 colors; all of those are painted once into an atlas,
     so each frame is the background plus one drawImage per stamp. */
  var cv = $('card'), g = cv.getContext('2d');
  var SMALL = Math.min(screen.width, innerWidth) < 700 || (navigator.deviceMemory && navigator.deviceMemory <= 2);
  var N = SMALL ? 48 : 64, T = N * N, SIDE = 1000, OX = 40, OY = 190, CELL = SIDE / N, D = CELL * 1.14, S = Math.ceil(D);
  var BUILD = 3.4, HOLD = 2.2, MORPH = 3, END_HOLD = 1.2, UNBUILD = .9;
  var TAG = '"Sedgwick Ave Display"', MONO = '"Space Mono"';
  var LV = [0, 51, 102, 153, 204, 255], LUM = new Float32Array(216);
  for (var b0 = 0; b0 < 216; b0++) LUM[b0] = .299 * LV[(b0 / 36) | 0] + .587 * LV[((b0 / 6) | 0) % 6] + .114 * LV[b0 % 6];
  var CX = new Float32Array(T), CY = new Float32Array(T);
  for (var c0 = 0; c0 < T; c0++) { CX[c0] = OX + (c0 % N + .5) * CELL; CY[c0] = OY + (((c0 / N) | 0) + .5) * CELL; }

  var show = null;      /* { me, portraits:[{p, cols}], stampers, atlas, K, tileK, L:[{pos,col}], order, r1, r2, r3 } */
  var bg = null;

  function paintBackground() {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), gr = x.createRadialGradient(W / 2, 0, 40, W / 2, 200, 1100);
    gr.addColorStop(0, '#3A1B5E'); gr.addColorStop(.55, '#160A2B'); gr.addColorStop(1, '#0B0417');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    var r = seeded('stars');
    for (var i = 0; i < 140; i++) { x.globalAlpha = .15 + r() * .5; x.fillStyle = r() < .3 ? '#F5C044' : '#FFF6FB'; var s = r() * 2.2 + .6; x.fillRect(r() * W, r() * H, s, s); }
    x.globalAlpha = 1;
    var holo = x.createLinearGradient(0, 0, W, 0);
    ['#F0572A', '#F7B928', '#1FA59A', '#B79CFF', '#E9557F', '#F0572A'].forEach(function (col, i) { holo.addColorStop(i / 5, col); });
    x.fillStyle = holo; x.fillRect(0, 0, W, 10);
    x.fillStyle = 'rgba(11,4,23,.75)'; x.fillRect(OX - 6, OY - 6, SIDE + 12, SIDE + 12);
    x.strokeStyle = 'rgba(245,192,68,.45)'; x.lineWidth = 2; x.strokeRect(OX - 14, OY - 14, SIDE + 28, SIDE + 28);
    return c;
  }
  function text(x, s, px, py, o) {
    x.font = (o.style || '400') + ' ' + o.size + 'px ' + o.font; x.textAlign = o.align || 'center'; x.textBaseline = o.base || 'alphabetic';
    var w = x.measureText(s).width, max = o.max || 1000;
    if (w > max) { x.font = (o.style || '400') + ' ' + Math.floor(o.size * max / w) + 'px ' + o.font; }
    if (o.shadow) { x.fillStyle = o.shadow; x.fillText(s, px + 4, py + 4); }
    x.fillStyle = o.color; x.fillText(s, px, py);
  }

  /* each friend's face, tinted to all 216 colors, laid out 36 across and 6 down per friend */
  function buildAtlas(imgs) {
    var K = imgs.length, a = document.createElement('canvas'); a.width = 36 * S; a.height = 6 * K * S;
    var ax = a.getContext('2d'), out = ax.createImageData(a.width, a.height), O = out.data, AW = a.width;
    var t = document.createElement('canvas'); t.width = t.height = S; var tx = t.getContext('2d', { willReadFrequently: true });
    tx.imageSmoothingQuality = 'high';
    var R = S / 2, mask = new Float32Array(S * S), rim = new Float32Array(S * S);
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var d = Math.hypot(x + .5 - R, y + .5 - R);
      mask[y * S + x] = clamp01((R - d) * 1.2) * 255;
      rim[y * S + x] = 1 - .28 * clamp01((d / R - .72) / .28);
    }
    var L = new Float32Array(S * S), dr = new Float32Array(S * S), dg = new Float32Array(S * S), db = new Float32Array(S * S);
    for (var k = 0; k < K; k++) {
      tx.clearRect(0, 0, S, S); tx.drawImage(imgs[k], 0, 0, S, S);
      var px = tx.getImageData(0, 0, S, S).data, m = 0, i;
      for (i = 0; i < S * S; i++) { L[i] = .299 * px[i * 4] + .587 * px[i * 4 + 1] + .114 * px[i * 4 + 2]; m += L[i]; }
      m /= S * S;
      for (i = 0; i < S * S; i++) { var l = L[i]; dr[i] = .8 * (l - m) + .2 * (px[i * 4] - l); dg[i] = .8 * (l - m) + .2 * (px[i * 4 + 1] - l); db[i] = .8 * (l - m) + .2 * (px[i * 4 + 2] - l); }
      for (var b = 0; b < 216; b++) {
        var cr = LV[(b / 36) | 0], cg = LV[((b / 6) | 0) % 6], cb = LV[b % 6], ox = (b % 36) * S, oy = (((b / 36) | 0) + 6 * k) * S;
        for (y = 0; y < S; y++) {
          var row = ((oy + y) * AW + ox) * 4;
          for (x = 0; x < S; x++) {
            var j = y * S + x, q = row + x * 4, f = rim[j];
            O[q] = (cr + dr[j]) * f; O[q + 1] = (cg + dg[j]) * f; O[q + 2] = (cb + db[j]) * f; O[q + 3] = mask[j];
          }
        }
      }
    }
    ax.putImageData(out, 0, 0);
    return a;
  }
  /* a portrait, read as N×N colors, a little punchier, each one of the 216 */
  function sample(img) {
    var t = document.createElement('canvas'); t.width = t.height = N; var tx = t.getContext('2d', { willReadFrequently: true });
    tx.imageSmoothingQuality = 'high'; tx.drawImage(img, 0, 0, N, N);
    var d = tx.getImageData(0, 0, N, N).data, cols = new Uint8Array(T);
    for (var i = 0; i < T; i++) {
      var r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], l = .299 * r + .587 * gg + .114 * b;
      r = (l + (r - l) * 1.2 - 128) * 1.1 + 128; gg = (l + (gg - l) * 1.2 - 128) * 1.1 + 128; b = (l + (b - l) * 1.2 - 128) * 1.1 + 128;
      var q = function (v) { return Math.max(0, Math.min(5, Math.round(v / 51))); };
      cols[i] = q(r) * 36 + q(gg) * 6 + q(b);
    }
    return cols;
  }
  /* the next arrangement: the darkest stamp goes to the darkest spot, and so on, so every stamp keeps nearly its color while it flies */
  function nextLayout(prev, cols, seed) {
    var r = seeded(seed), tiles = new Array(T), cells = new Array(T), i;
    var kt = new Float32Array(T), kc = new Float32Array(T);
    for (i = 0; i < T; i++) { tiles[i] = i; cells[i] = i; kt[i] = LUM[prev.col[i]] + r() * 6; kc[i] = LUM[cols[i]] + r() * 6; }
    tiles.sort(function (a, b) { return kt[a] - kt[b]; }); cells.sort(function (a, b) { return kc[a] - kc[b]; });
    var pos = new Uint16Array(T), col = new Uint8Array(T);
    for (i = 0; i < T; i++) { pos[tiles[i]] = cells[i]; col[tiles[i]] = cols[cells[i]]; }
    return { pos: pos, col: col };
  }

  function prepare(f, imgs, meImg) {
    var r = seeded(f.profile.id + ':' + YEAR), portraits = [];
    var stampers = f.friends.filter(function (p) { return imgs[p.id]; }).slice(0, 16);
    if (meImg) portraits.push({ p: f.profile, img: meImg });
    stampers.slice(0, 8).forEach(function (p) { portraits.push({ p: p, img: imgs[p.id] }); });
    portraits.forEach(function (x) { x.cols = sample(x.img); });
    var tileK = new Uint8Array(T), r1 = new Float32Array(T), r2 = new Float32Array(T), r3 = new Float32Array(T), order = new Float32Array(T), i;
    var keys = new Float32Array(T), idx = new Array(T);
    for (i = 0; i < T; i++) {
      tileK[i] = Math.floor(r() * stampers.length); r1[i] = r(); r2[i] = r() * 2 - 1; r3[i] = .35 + r() * .3;
      var dx = (i % N) / N - .5, dy = ((i / N) | 0) / N - .45; keys[i] = Math.hypot(dx, dy) + r() * .3; idx[i] = i;
    }
    idx.sort(function (a, b) { return keys[a] - keys[b]; });
    for (i = 0; i < T; i++) order[idx[i]] = i / T;
    var pos0 = new Uint16Array(T); for (i = 0; i < T; i++) pos0[i] = i;
    var L = [{ pos: pos0, col: portraits[0].cols.slice() }];
    for (i = 1; i < portraits.length; i++) L.push(nextLayout(L[i - 1], portraits[i].cols, 'm' + i + f.profile.id));
    return { me: f.profile, friends: f.friends, portraits: portraits, stampers: stampers, atlas: buildAtlas(stampers.map(function (p) { return imgs[p.id]; })),
      tileK: tileK, r1: r1, r2: r2, r3: r3, order: order, L: L };
  }

  /* where the show is at time t. live: builds once, then loops through every portrait.
     gif: builds, visits the first m portraits, comes home, and un-stamps so it loops cleanly */
  function phaseAt(t, m, gif) {
    if (t < BUILD) return { k: 'build', j: 0, u: t / BUILD };
    var step = HOLD + MORPH, r = t - BUILD;
    if (m < 2) return gif && r > HOLD ? { k: 'unbuild', j: 0, u: clamp01((r - HOLD) / UNBUILD) } : { k: 'hold', j: 0 };
    if (gif && r >= m * step) { r -= m * step; return r < END_HOLD ? { k: 'hold', j: 0 } : { k: 'unbuild', j: 0, u: clamp01((r - END_HOLD) / UNBUILD) }; }
    r %= m * step;
    var j = Math.floor(r / step), w = r - j * step;
    return w < HOLD ? { k: 'hold', j: j } : { k: 'morph', j: j, to: (j + 1) % m, u: (w - HOLD) / MORPH };
  }
  function gifLength(m) { return BUILD + (m < 2 ? HOLD : m * (HOLD + MORPH) + END_HOLD) + UNBUILD; }

  function stamp(x, i, col, cx, cy, s) {
    var b = col, sx = (b % 36) * S, sy = (((b / 36) | 0) + 6 * show.tileK[i]) * S, d = D * s;
    x.drawImage(show.atlas, sx, sy, S, S, cx - d / 2, cy - d / 2, d, d);
  }
  function drawShow(x, t, m, gif) {
    var ph = phaseAt(t, m, gif), A = show.L[ph.j], i, u;
    x.drawImage(bg, 0, 0, W, H);
    if (ph.k === 'hold') {
      for (i = 0; i < T; i++) stamp(x, i, A.col[i], CX[A.pos[i]], CY[A.pos[i]], 1);
    } else if (ph.k === 'build' || ph.k === 'unbuild') {
      var into = ph.k === 'build';
      for (i = 0; i < T; i++) {
        u = into ? clamp01((ph.u - show.order[i] * .74) / .26) : clamp01((ph.u - (1 - show.order[i]) * .7) / .3);
        if (into ? u <= 0 : u >= 1) continue;
        var c = A.pos[i];
        if (into) { var e = easeOut(u); x.globalAlpha = Math.min(1, u * 3); stamp(x, i, A.col[i], CX[c], CY[c] - (1 - e) * 26, 1 + 1.7 * (1 - e)); }
        else stamp(x, i, A.col[i], CX[c], CY[c], 1 - easeInOut(u));
      }
      x.globalAlpha = 1;
    } else {
      var B = show.L[ph.to], mx = OX + SIDE / 2, my = OY + SIDE / 2, spin = ph.j % 2 ? -1 : 1;
      for (i = 0; i < T; i++) {
        var dl = (show.r1[i] + ph.j * .618) % 1 * .4;
        u = clamp01((ph.u - dl) / .6);
        var a = A.pos[i], bb = B.pos[i];
        if (u <= 0) { stamp(x, i, A.col[i], CX[a], CY[a], 1); continue; }
        if (u >= 1) { stamp(x, i, B.col[i], CX[bb], CY[bb], 1); continue; }
        var e2 = easeInOut(u), x0 = CX[a], y0 = CY[a], x1 = CX[bb], y1 = CY[bb];
        /* the bend: a swirl around the middle of the portrait, plus a little wobble of its own */
        var hx = (x0 + x1) / 2 - mx, hy = (y0 + y1) / 2 - my, len = Math.hypot(x1 - x0, y1 - y0);
        var qx = mx + hx * .7 - hy * .55 * spin + (y1 - y0) * .25 * show.r2[i], qy = my + hy * .7 + hx * .55 * spin - (x1 - x0) * .25 * show.r2[i];
        var o = 1 - e2, px = o * o * x0 + 2 * o * e2 * qx + e2 * e2 * x1, py = o * o * y0 + 2 * o * e2 * qy + e2 * e2 * y1;
        stamp(x, i, e2 < show.r3[i] ? A.col[i] : B.col[i], px, py, 1 - .3 * Math.sin(Math.PI * e2) * Math.min(1, len / 200));
      }
    }
    /* who it is */
    var pA = show.portraits[ph.j].p, alpha = 1, who = pA;
    if (ph.k === 'build') alpha = clamp01(ph.u * 2 - .6);
    if (ph.k === 'unbuild') alpha = 1 - clamp01(ph.u * 2);
    if (ph.k === 'morph') { var v = ph.u; who = v < .5 ? pA : show.portraits[ph.to].p; alpha = Math.abs(v - .5) * 2; }
    x.globalAlpha = alpha;
    text(x, shortName(who.name || who.handle), W / 2, 110, { font: TAG, size: 76, color: '#FFF6FB', shadow: '#7B4BA0', max: 960 });
    if (who.handle) text(x, '@' + who.handle, W / 2, 158, { font: MONO, style: '700', size: 26, color: '#F5C044' });
    x.globalAlpha = 1;
    text(x, fmt(T) + ' stamps · ' + show.stampers.length + ' friends of @' + (show.me.handle || 'you'), W / 2, OY + SIDE + 66, { font: MONO, style: '700', size: 24, color: '#5FE8D0' });
    text(x, 'magickmica.github.io ✦ Magick Mica TV', W / 2, H - 40, { font: MONO, size: 22, color: 'rgba(255,246,251,.7)' });
    return ph;
  }

  /* before anyone types: a quiet sparkle made of stamps, drawn once */
  function poster() {
    bg = bg || paintBackground();
    g.drawImage(bg, 0, 0);
    var r = seeded('poster'), cols = ['#F5C044', '#B79CFF', '#E9557F', '#5FE8D0', '#FFF6FB'];
    for (var i = 0; i < T; i++) {
      var dx = (CX[i] - OX - SIDE / 2) / (SIDE / 2), dy = (CY[i] - OY - SIDE / 2) / (SIDE / 2);
      var star = Math.pow(Math.abs(dx), .5) + Math.pow(Math.abs(dy), .5) < 1.05;
      if (!star && r() > .1) continue;
      g.globalAlpha = star ? .55 + r() * .45 : .25; g.fillStyle = cols[(r() * cols.length) | 0];
      g.beginPath(); g.arc(CX[i], CY[i], CELL * .45, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    text(g, 'Your friends, in your face', W / 2, 112, { font: TAG, size: 70, color: '#FFF6FB', shadow: '#7B4BA0' });
    text(g, 'type your handle above ✦', W / 2, OY + SIDE + 66, { font: MONO, style: '700', size: 26, color: '#5FE8D0' });
    text(g, 'magickmica.github.io ✦ Magick Mica TV', W / 2, H - 40, { font: MONO, size: 22, color: 'rgba(255,246,251,.7)' });
  }

  /* ───────────── the live loop: draws only while something moves and the picture is on screen ───────────── */
  var tShow = 0, playing = true, onScreen = true, last = 0, drawnKey = '', raf = 0, recording = null, curFace = -1;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    var dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
    if (!show || !onScreen && !recording) return;
    if (playing) tShow += dt;
    var ph = phaseAt(tShow, show.portraits.length, false);
    var key = ph.k === 'hold' ? 'h' + ph.j : playing ? '' : 'p' + tShow;
    if (key && key === drawnKey && !recording) return;
    drawnKey = key;
    drawShow(g, tShow, show.portraits.length, false);
    var j = ph.k === 'morph' && ph.u > .5 ? ph.to : ph.j;
    if (j !== curFace) { curFace = j; $('faces').querySelectorAll('button').forEach(function (b, k) { b.setAttribute('aria-current', String(k === j)); }); }
    if (recording) recording.tick(tShow);
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; }).observe(cv);
  var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (REDUCED) { BUILD = .6; MORPH = .8; HOLD = 4; }
  function holdStart(j) { return BUILD + j * (HOLD + MORPH); }

  /* ───────────── page ───────────── */
  function say(s, err) { var el = $('status'); el.textContent = s || ''; el.className = err ? 'err' : ''; }
  function meter(p) { var m = $('meter'); if (p == null) { m.hidden = true; return; } m.hidden = false; m.firstChild.style.width = Math.max(3, Math.min(100, p)) + '%'; }
  function toast(html) { $('toast').innerHTML = html ? '<div class="box">' + html + '</div>' : ''; }
  var busy = false;
  async function run(input) {
    input = String(input || '').trim(); if (busy || recording) return;
    if (!input) { $('handle').focus(); return say('Type your Substack handle first.', true); }
    busy = true; $('go').disabled = true; meter(3); say('Looking up ' + input + '…');
    try {
      var f = await loadFriends(input, function (p, s) { meter(p * 100); if (s) say(s); });
      var withPics = f.friends.filter(function (p) { return p.photo; }).slice(0, 24);
      if (!withPics.length) { say('No friends with profile photos turned up for @' + (f.profile.handle || input) + ' in ' + YEAR + ' yet. Restacks and quotes are what count.', true); return; }
      say('Fetching ' + withPics.length + ' faces…'); meter(88);
      var got = await Promise.all([loadImg(f.profile.photo, 256)].concat(withPics.map(function (p) { return loadImg(p.photo, 256); })));
      var imgs = {}; withPics.forEach(function (p, i) { if (got[i + 1]) imgs[p.id] = got[i + 1]; });
      if (!Object.keys(imgs).length) { say('The faces wouldn’t load just now. Try again in a minute.', true); return; }
      if (document.fonts) await Promise.race([Promise.all(['76px ' + TAG, '700 26px ' + MONO, '400 22px ' + MONO].map(function (x) { return document.fonts.load(x); })), sleep(2500)]).catch(function () {});
      bg = bg || paintBackground();
      show = prepare(f, imgs, got[0]);
      tShow = 0; playing = true; drawnKey = ''; curFace = -1; $('pause').textContent = '❚❚ Pause';
      $('faces').innerHTML = '';
      show.portraits.forEach(function (x, k) {
        var b = document.createElement('button'); b.type = 'button'; b.title = shortName(x.p.name || x.p.handle); b.setAttribute('aria-label', 'Show ' + b.title);
        var im = new Image(); im.alt = ''; im.src = x.img.src; b.appendChild(im);
        b.onclick = function () { if (recording) return; tShow = holdStart(k); drawnKey = ''; };
        $('faces').appendChild(b);
      });
      $('controls').hidden = false; $('savebox').hidden = false;
      meter(null); $('handle').blur();
      say(show.stampers.length + ' friends, stamped ' + fmt(T) + ' times. ' + (show.portraits.length > 1 ? 'Watch them become each other ✦' : ''));
      if (!DEMO) try { var q = new URLSearchParams(location.search); q.set('u', show.me.handle || input); history.replaceState(null, '', '?' + q); } catch (e) {}
      if (!raf) raf = requestAnimationFrame(loop);
      if (cv.getBoundingClientRect().top > innerHeight * .6) cv.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
    } catch (e) {
      if (window.console && !e.notFound) console.error(e);
      say(e.notFound ? 'Couldn’t find ' + input + ' on Substack. Check the spelling?' : e.busy ? 'Substack is busy right now. Try again in a minute.' : 'Something went wrong reading Substack. Try again in a minute.', true);
    } finally { busy = false; $('go').disabled = false; meter(null); }
  }
  $('dial').addEventListener('submit', function (e) { e.preventDefault(); run($('handle').value); });
  $('pause').onclick = function () { playing = !playing; this.textContent = playing ? '❚❚ Pause' : '▶ Play'; drawnKey = ''; };
  $('next').onclick = function () {
    if (!show || recording) return;
    var m = show.portraits.length, step = HOLD + MORPH;
    if (m < 2) return;
    if (tShow < BUILD) tShow = BUILD + HOLD;      /* straight to the first morph */
    else {
      var r = (tShow - BUILD) % (m * step), base = tShow - r, j = Math.floor(r / step);
      tShow = r - j * step < HOLD ? base + j * step + HOLD : base + (j + 1) * step;
    }
    drawnKey = '';
  };

  /* ───────────── saving ───────────── */
  async function saveBlob(blob, name) {
    if (window.claude && window.claude.use) {
      var dl = await window.claude.use('downloads');
      if (dl) { await dl.save({ filename: name, data: blob }); return; }
    }
    var file = new File([blob], name, { type: blob.type });
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') throw e; }
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function bar(p) { var b = $('bar'); if (p == null) { b.hidden = true; return; } b.hidden = false; b.firstChild.style.width = Math.round(p * 100) + '%'; }
  function lock(on) { ['video', 'gif', 'png', 'next', 'pause', 'go'].forEach(function (id) { $(id).disabled = on; }); }
  function fileName(ext) { return 'friend-mosaic-' + (show.me.handle || YEAR) + '.' + ext; }
  function saved(kind) { toast('<h3>Saved ✓</h3><p class="small">Post the ' + kind + ' in a note and tag a few of the friends in it.</p>'); }

  /* the video is the canvas itself, recorded while it plays from the first stamp */
  $('video').onclick = async function () {
    if (!show || recording) return;
    var types = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    var type = window.MediaRecorder && cv.captureStream && types.filter(function (x) { return MediaRecorder.isTypeSupported(x); })[0];
    if (!type) { toast('<p class="small">This browser can’t record video. The GIF works everywhere.</p>'); return; }
    var m = Math.min(show.portraits.length, 6), end = m < 2 ? BUILD + HOLD : holdStart(m - 1) + HOLD;
    var rec = new MediaRecorder(cv.captureStream(30), { mimeType: type, videoBitsPerSecond: 5e6 }), chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    lock(true); toast('<p class="small">Recording from the first stamp. Keep this tab open for ' + Math.ceil(end) + ' seconds…</p>');
    tShow = 0; playing = true; drawnKey = ''; $('pause').textContent = '❚❚ Pause';
    var done = new Promise(function (res) { recording = { tick: function (t) { bar(t / end); if (t >= end) res(); } }; });
    rec.start(1000);
    await done;
    var stopped = new Promise(function (res) { rec.onstop = res; }); rec.stop(); await stopped;
    recording = null; bar(null); lock(false);
    var blob = new Blob(chunks, { type: type.split(';')[0] });
    saveBlob(blob, fileName(/mp4/.test(type) ? 'mp4' : 'webm')).then(function () { saved('video'); }, function (e) { if (!e || e.name !== 'AbortError') toast('<p class="small">The video didn’t save here. Try the GIF.</p>'); });
  };

  /* the GIF is drawn frame by frame off screen and packed by a worker, so the page keeps playing */
  var GW = 420, GH = 525, FPS = 10;
  $('gif').onclick = async function () {
    if (!show || recording) return;
    lock(true); bar(0); toast('<p class="small">Making the GIF. The mosaic keeps playing while it packs…</p>');
    var m = Math.min(show.portraits.length, 3), len = gifLength(m), frames = Math.ceil(len * FPS);
    var c = document.createElement('canvas'); c.width = GW; c.height = GH;
    var x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(GW / W, 0, 0, GH / H, 0, 0);
    var w = new Worker(URL.createObjectURL(new Blob(['(' + gifWorker.toString() + ')()'], { type: 'text/javascript' })));
    var result = new Promise(function (res, rej) { w.onmessage = function (e) { res(e.data); }; w.onerror = rej; });
    try {
      var samples = [];
      for (var k = 0; k < m; k++) { drawShow(x, holdStart(k) + .1, m, true); samples.push(x.getImageData(0, 0, GW, GH).data.slice()); }
      w.postMessage({ type: 'init', w: GW, h: GH, samples: samples });
      for (var f = 0; f < frames; f++) {
        drawShow(x, f / FPS, m, true);
        var d = x.getImageData(0, 0, GW, GH).data;
        w.postMessage({ type: 'frame', data: d.buffer, delay: 100 / FPS }, [d.buffer]);
        bar(f / frames * .9);
        if (f % 3 === 2) await sleep(0);      /* let the live mosaic have its turn */
      }
      w.postMessage({ type: 'finish' });
      var blob = await result; bar(1);
      await saveBlob(blob, fileName('gif')).then(function () { saved('GIF'); }, function (e) { if (!e || e.name !== 'AbortError') toast('<p class="small">The GIF didn’t save here. The video might.</p>'); });
    } catch (e) { if (window.console) console.error(e); toast('<p class="small">The GIF didn’t work in this browser. Try the video.</p>'); }
    finally { w.terminate(); bar(null); lock(false); }
  };
  /* a square still of the face on screen, edge to edge, ready to be a profile picture */
  $('png').onclick = function () {
    if (!show || recording) return;
    var j = Math.max(0, curFace), A = show.L[j], c = document.createElement('canvas'); c.width = c.height = SIDE;
    var x = c.getContext('2d'); x.fillStyle = '#0B0417'; x.fillRect(0, 0, SIDE, SIDE); x.translate(-OX, -OY);
    for (var i = 0; i < T; i++) stamp(x, i, A.col[i], CX[A.pos[i]], CY[A.pos[i]], 1);
    var who = show.portraits[j].p;
    c.toBlob(function (b) {
      saveBlob(b, 'friend-mosaic-' + (who.handle || show.me.handle || YEAR) + '.png').then(function () { toast('<h3>Saved ✓</h3><p class="small">It’s square, so it works as a profile picture. Tap another face above first to save that one instead.</p>'); },
        function (e) { if (!e || e.name !== 'AbortError') toast('<p class="small">The picture didn’t save here. A screenshot works too.</p>'); });
    }, 'image/png');
  };
  $('copy').onclick = function () {
    var s = 'My Substack friends, stamped ' + fmt(T) + ' times into one face after another ✦ Make yours: ' + SITE;
    function showIt(ok) { toast('<h3>' + (ok ? 'Copied. Paste it in a note:' : 'Copy this into a note:') + '</h3><textarea rows="3" readonly aria-label="Caption"></textarea>'); $('toast').querySelector('textarea').value = s; }
    (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { showIt(true); }, function () { showIt(false); });
  };

  /* ───────────── a small GIF packer, run in a worker ─────────────
     one 255-color palette for the whole GIF (median cut over a few frames),
     and each frame keeps only the box of pixels that changed */
  function gifWorker() {
    var W, H, pal, lut, prev = null, frames = [];
    function key(r, g, b) { return (r >> 3) << 10 | (g >> 3) << 5 | b >> 3; }
    function makePalette(samples) {
      var hist = new Uint32Array(32768);
      samples.forEach(function (d) { for (var i = 0; i < d.length; i += 8) hist[key(d[i], d[i + 1], d[i + 2])]++; });
      var keys = []; for (var k = 0; k < 32768; k++) if (hist[k]) keys.push(k);
      function ch(k, c) { return c === 0 ? k >> 10 : c === 1 ? (k >> 5) & 31 : k & 31; }
      function box(ks) {
        var lo = [31, 31, 31], hi = [0, 0, 0], n = 0;
        ks.forEach(function (k) { n += hist[k]; for (var c = 0; c < 3; c++) { var v = ch(k, c); if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; } });
        var span = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], axis = span.indexOf(Math.max.apply(null, span));
        return { ks: ks, n: n, span: span[axis], axis: axis };
      }
      var boxes = [box(keys)];
      while (boxes.length < 255) {
        var best = -1, score = 0;
        boxes.forEach(function (b, i) { var s = b.ks.length > 1 ? b.span * Math.sqrt(b.n) : 0; if (s > score) { score = s; best = i; } });
        if (best < 0) break;
        var b = boxes[best], ax = b.axis;
        b.ks.sort(function (x, y) { return ch(x, ax) - ch(y, ax); });
        var half = b.n / 2, acc = 0, cut = 1;
        for (var i = 0; i < b.ks.length - 1; i++) { acc += hist[b.ks[i]]; if (acc >= half) { cut = i + 1; break; } cut = i + 1; }
        boxes.splice(best, 1, box(b.ks.slice(0, cut)), box(b.ks.slice(cut)));
      }
      pal = boxes.map(function (b) {
        var r = 0, g = 0, bl = 0;
        b.ks.forEach(function (k) { var n = hist[k]; r += (ch(k, 0) * 8 + 4) * n; g += (ch(k, 1) * 8 + 4) * n; bl += (ch(k, 2) * 8 + 4) * n; });
        return [Math.round(r / b.n), Math.round(g / b.n), Math.round(bl / b.n)];
      });
      lut = new Uint8Array(32768);
      for (k = 0; k < 32768; k++) {
        var R = (k >> 10) * 8 + 4, G = ((k >> 5) & 31) * 8 + 4, B = (k & 31) * 8 + 4, bi = 0, bd = 1e9;
        for (var p = 0; p < pal.length; p++) { var dr = R - pal[p][0], dg = G - pal[p][1], db = B - pal[p][2], dd = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (dd < bd) { bd = dd; bi = p; } }
        lut[k] = bi;
      }
    }
    /* LZW with 8-bit roots, as the GIF spec has it */
    var tab = new Int32Array(4096 * 256), stampT = new Int32Array(4096 * 256), gen = 1;
    function lzw(ix) {
      var out = [], cur = 0, bits = 0, size = 9, clear = 256, eoi = 257, next = 258;
      function emit(code) { cur |= code << bits; bits += size; while (bits >= 8) { out.push(cur & 255); cur >>>= 8; bits -= 8; } }
      gen++; emit(clear);
      var prefix = ix[0];
      for (var i = 1; i < ix.length; i++) {
        var k = ix[i], kk = prefix << 8 | k;
        if (stampT[kk] === gen) { prefix = tab[kk]; continue; }
        emit(prefix);
        if (next === 4096) { emit(clear); next = 258; size = 9; gen++; }
        else { if (next >= 1 << size) size++; tab[kk] = next++; stampT[kk] = gen; }
        prefix = k;
      }
      emit(prefix); emit(eoi);
      if (bits > 0) out.push(cur & 255);
      return out;
    }
    function frame(data, delay) {
      var n = W * H, ix = new Uint8Array(n);
      for (var i = 0, q = 0; i < n; i++, q += 4) ix[i] = lut[key(data[q], data[q + 1], data[q + 2])];
      var x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1;
      if (prev) {
        x0 = W; y0 = H; x1 = -1; y1 = -1;
        for (var y = 0; y < H; y++) for (var x = 0, o = y * W; x < W; x++) if (ix[o + x] !== prev[o + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) { frames[frames.length - 1].delay += delay; return; }
      }
      var w = x1 - x0 + 1, h = y1 - y0 + 1, sub = new Uint8Array(w * h);
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var at = (y + y0) * W + x + x0; sub[y * w + x] = prev && ix[at] === prev[at] ? 255 : ix[at]; }
      prev = ix;
      frames.push({ x: x0, y: y0, w: w, h: h, delay: delay, data: lzw(sub) });
    }
    function finish() {
      var parts = [], b = [];
      function u16(v) { b.push(v & 255, v >> 8 & 255); }
      function flush() { parts.push(new Uint8Array(b)); b = []; }
      'GIF89a'.split('').forEach(function (c) { b.push(c.charCodeAt(0)); });
      u16(W); u16(H); b.push(0xF7, 0, 0);
      for (var i = 0; i < 256; i++) { var c = pal[i] || [0, 0, 0]; b.push(c[0], c[1], c[2]); }
      b.push(0x21, 0xFF, 11); 'NETSCAPE2.0'.split('').forEach(function (c) { b.push(c.charCodeAt(0)); }); b.push(3, 1, 0, 0, 0);
      frames.forEach(function (f) {
        b.push(0x21, 0xF9, 4, 1 << 2 | 1); u16(Math.round(f.delay)); b.push(255, 0);
        b.push(0x2C); u16(f.x); u16(f.y); u16(f.w); u16(f.h); b.push(0, 8);
        flush();
        var d = f.data, blk = new Uint8Array(d.length + Math.ceil(d.length / 255) + 1), o = 0;
        for (var p = 0; p < d.length; p += 255) { var n = Math.min(255, d.length - p); blk[o++] = n; for (var k = 0; k < n; k++) blk[o++] = d[p + k]; }
        blk[o++] = 0; parts.push(blk.subarray(0, o));
      });
      b.push(0x3B); flush();
      return new Blob(parts, { type: 'image/gif' });
    }
    onmessage = function (e) {
      var m = e.data;
      if (m.type === 'init') { W = m.w; H = m.h; makePalette(m.samples); }
      else if (m.type === 'frame') frame(new Uint8ClampedArray(m.data), m.delay);
      else if (m.type === 'finish') postMessage(finish());
    };
  }

  /* ───────────── start ───────────── */
  if (DEMO) window.FM_SEEK = function (t) { tShow = t; playing = false; drawnKey = ''; };      /* previews step the clock */
  poster();
  if (document.fonts) Promise.all(['70px ' + TAG, '700 26px ' + MONO, '400 22px ' + MONO].map(function (f) { return document.fonts.load(f); })).then(function () { if (!show) poster(); }, function () {});
  var first = Q.get('u') || (DEMO && DEMO.first);
  if (first) { $('handle').value = first; run(first); }
})();

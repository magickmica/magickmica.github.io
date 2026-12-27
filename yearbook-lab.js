/* ==========================================================
   YEARBOOK EXTRA CREDIT: seven spin-offs of the yearbook on one test page.
   The reading half is the same as signatures.html: the public notes feed,
   through the same relay, with the same shared yearbook memory. The year is
   read once and every page is drawn from it.
   Each page is { title, blurb, draw(g), panel(el) }. draw() paints the
   1080x1350 picture people see AND save, and may push tap areas to `hits`.
   ========================================================== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var Q = new URLSearchParams(location.search);
  var DEMO = window.YB_DEMO || null;      /* private previews can bring their own books */
  var SITE = 'https://magickmica.github.io/yearbook-lab.html';
  var W = 1080, H = 1350;
  var YEAR = (function () {
    var now = new Date(), q = +Q.get('year');
    var def = now.getMonth() === 0 && now.getDate() < 15 ? now.getFullYear() - 1 : now.getFullYear();
    return q >= 2020 && q <= now.getFullYear() ? q : def;
  })();

  /* ───────────── small helpers ───────────── */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return (n || 0).toLocaleString('en-US'); }
  function plural(n, w, many) { return fmt(n) + ' ' + (n === 1 ? w : many || w + 's'); }
  function pct(x) { return Math.round(x * 100) + '%'; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function shortName(n) { n = String(n || '').normalize('NFKC'); return n.split(/\s+[|•·–—]\s+|\s*\|\s*/)[0].trim() || n; }
  /* what to call someone in a sentence: their first name, unless the name starts with "The", "Dr", etc. (publication or stage names), then the whole thing */
  function callName(n) { var full = shortName(n), w = full.split(/\s+/); return w.length < 2 || /^(the|a|an|el|la|le|los|las|les|der|die|das|mr|mrs|ms|miss|mx|dr|prof|sir|lady|lord|saint|st|captain|capt|uncle|auntie|aunt|madame|mister|club|team)\.?$/i.test(w[0]) || !/\p{L}/u.test(w[0]) ? full : w[0]; }
  function snip(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; }
  function initials(n) { var w = shortName(n).replace(/[^\p{L}\p{N}\s]/gu, '').trim().split(/\s+/); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); }
  function seeded(str) { var h = 1779033703 ^ str.length; for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
  function pick(list, r) { return list[Math.floor(r() * list.length) % list.length]; }
  function hourName(h) { return (h % 12 || 12) + ' ' + (h < 12 ? 'AM' : 'PM'); }
  function at(p) { return p.handle ? '@' + p.handle : shortName(p.name); }

  /* ───────────── reading Substack (as in signatures.html) ───────────── */
  var RELAY = 'https://wrapped-relay.magickmica.workers.dev/?url=';
  var MEM = 'https://yearbook-memory.magickmica.workers.dev/m';
  var MAX_PAGES = 700, stopRequested = false;

  /* the same ways in as signatures.html, tried in the same order */
  var RELAYS = [
    { name: 'magick relay', wrap: function (u) { return RELAY + encodeURIComponent(u); } },
    { name: 'direct', wrap: function (u) { return u; } },
    { name: 'allorigins', wrap: function (u) { return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); } },
    { name: 'codetabs', wrap: function (u) { return 'https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(u); } },
    { name: 'corsproxy', wrap: function (u) { return 'https://corsproxy.io/?url=' + encodeURIComponent(u); } }
  ];
  var relayIdx = 0, relayFails = {}, backupPages = 0;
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
  /* Substack often refuses the relay for a few seconds and then answers again,
     so each round waits a little longer before the next */
  async function getJSON(url) {
    var waits = [2000, 4000, 7000, 12000, 20000], last, busy = false;
    if (relayIdx && ++backupPages > 8) { relayIdx = 0; backupPages = 0; }      /* back to the fast one after a few pages on a backup */
    for (var i = 0; i <= waits.length; i++) {
      for (var k = 0; k < RELAYS.length; k++) {
        var n = (relayIdx + k) % RELAYS.length, R = RELAYS[n];
        if (n && relayFails[R.name] >= 3) continue;      /* a dead way in is dropped; the magick relay never is */
        try { var j = await tryFetch(url, R); relayIdx = n; relayFails[R.name] = 0; return j; }
        catch (e) { if (e.notFound) throw e; last = e; busy = busy || e.busy; relayFails[R.name] = (relayFails[R.name] || 0) + 1; }
      }
      relayIdx = 0;
      if (stopRequested || i === waits.length) break;
      if (busy) say('Substack is busy. Trying again in a moment…');
      await sleep(waits[i]);
    }
    last.busy = busy; throw last;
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
  function mentionsIn(doc) {
    var out = [];
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'substack_mention' && n.attrs && n.attrs.id != null && (!n.attrs.mentionType || n.attrs.mentionType === 'user')) out.push(n.attrs);
      if (Array.isArray(n.content)) n.content.forEach(walk);
    })(typeof doc === 'string' ? (function () { try { return JSON.parse(doc); } catch (e) { return null; } })() : doc);
    return out;
  }
  /* turns raw feed items into a book, a page at a time */
  function newReader(profile) {
    var uid = String(profile.id), start = YEAR + '-01-01', end = (YEAR + 1) + '-01-01';
    var people = {}, notes = [], seen = {}, had = {}, T = { restacks: 0, quotes: 0, mentions: 0 }, reach = null;
    var recentCut = new Date(Math.min(Date.now(), new Date(end)) - 90 * 864e5).toISOString();
    function person(id, info) {
      id = String(id);
      var p = people[id] || (people[id] = { id: id, name: '', handle: '', photo: '', restacks: 0, quotes: 0, mentions: 0, recent: 0, first: null, last: null, sample: null });
      if (info.name && p.name.length < 2) p.name = info.name;
      if (info.handle && !p.handle) p.handle = info.handle;
      if (info.photo && !p.photo) p.photo = info.photo;
      return p;
    }
    function touch(p, when, kind, sample) {
      p[kind]++; T[kind]++; if (when >= recentCut) p.recent++;
      if (!p.first || when < p.first) p.first = when;
      if (!p.last || when > p.last) p.last = when;
      if (sample && sample.text && (!p.sample || sample.likes > p.sample.likes)) p.sample = sample;
    }
    return {
      /* returns the oldest date on this page of the feed */
      add: function (items) {
        var oldest = null;
        items.forEach(function (it) {
          var cx = it.context || {}, c = it.comment, type = String(cx.type || '');
          var when = cx.timestamp || (c && c.date) || (it.post && it.post.post_date);
          if (!when) return;
          if (!oldest || when < oldest) oldest = when;
          if (when < start || when >= end) return;
          var key = (it.entity_key || '') + '|' + type;
          if (seen[key]) return; seen[key] = 1;
          var restack = /restack/.test(type);
          if (c && restack && String(c.user_id) !== uid) {
            touch(person(c.user_id, { name: c.name, handle: c.handle, photo: c.photo_url }), when, 'restacks', { text: snip(c.body, 110), likes: c.reaction_count || 0, url: c.handle ? 'https://substack.com/@' + c.handle + '/note/c-' + c.id : null });
          } else if (!c && it.post && restack) {
            var by = (it.post.publishedBylines || []).filter(function (b) { return String(b.id) !== uid; })[0];
            if (by) touch(person(by.id, { name: by.name, handle: by.handle, photo: by.photo_url }), when, 'restacks', { text: snip(it.post.title, 110), likes: it.post.reaction_count || 0, url: it.post.canonical_url || null });
          } else if (c && String(c.user_id) === uid && !restack) {
            if (!had[c.id] && c.date >= start && c.date < end) {
              had[c.id] = 1;
              var pic = (c.attachments || []).filter(function (a) { return a && a.type === 'image' && a.imageUrl; })[0];
              notes.push({ id: c.id, date: c.date, text: String(c.body || '').slice(0, 500), likes: c.reaction_count || 0, restacks: c.restacks || 0, replies: c.children_count || 0, image: pic ? pic.imageUrl : null });
            }
            var once = {};
            (c.attachments || []).forEach(function (a) {
              var q = a && a.type === 'comment' && a.comment, u = q && (q.user || { id: q.user_id, name: q.name, handle: q.handle, photo_url: q.photo_url });
              if (!u || u.id == null || String(u.id) === uid || once['q' + u.id]) return;
              once['q' + u.id] = 1;
              touch(person(u.id, { name: u.name, handle: u.handle, photo: u.photo_url }), when, 'quotes', { text: snip(q.body, 110), likes: q.reaction_count || 0, url: u.handle ? 'https://substack.com/@' + u.handle + '/note/c-' + q.id : null });
            });
            mentionsIn(c.body_json).forEach(function (m) {
              if (String(m.id) === uid || once['m' + m.id]) return;
              once['m' + m.id] = 1;
              touch(person(m.id, { name: m.label || '' }), when, 'mentions', null);
            });
          }
        });
        if (oldest && (!reach || oldest < reach)) reach = oldest;
        return oldest;
      },
      spots: [],      /* the stretches of time that were read, when a busy year is only dipped into */
      book: function (partial) { return { profile: slimProfile(profile), list: rank(people), T: T, notes: notes.slice(), partial: partial, reach: reach, est: this.spots.length > 5 ? estimate(this.spots, notes) : null }; }
    };
  }
  /* what the whole year probably holds, going by the stretches that were read */
  function estimate(spots, notes) {
    var day = 864e5, from = +new Date(YEAR + '-01-01'), to = Math.min(Date.now(), +new Date((YEAR + 1) + '-01-01')), read = 0, last = 0, on = 0, all = 0;
    var when = notes.map(function (n) { return +new Date(n.date); });
    spots.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (s) {
      var lo = Math.max(s[0], last); if (s[1] > lo) { read += s[1] - lo; last = s[1]; }
      var had = {}; when.forEach(function (t) { if (t >= s[0] - 1 && t <= s[1]) had[new Date(t).toDateString()] = 1; });
      /* a day without notes only counts as missed when all of it was read */
      var d = new Date(s[0]), quiet = 0; d.setHours(24, 0, 0, 0);
      for (; +d + day <= s[1]; d.setDate(d.getDate() + 1)) if (!had[d.toDateString()]) quiet++;
      on += Object.keys(had).length; all += Object.keys(had).length + quiet;
    });
    var days = Math.round((to - from) / day), n = notes.length * (to - from) / Math.max(1, read), round = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1));
    return { notes: Math.max(notes.length, Math.round(n / round) * round), days: Math.round(days * Math.min(1, on / Math.max(1, all))), span: days };
  }
  function rank(people) {
    return Object.keys(people).map(function (k) {
      var p = people[k];
      p.name = p.name || p.handle || 'a friend';
      p.total = p.restacks + p.quotes + p.mentions;
      p.score = p.restacks + p.quotes * 1.5 + p.mentions;
      return p;
    }).sort(function (a, b) { return (b.score - a.score) || (b.total - a.total) || (a.last < b.last ? 1 : -1); });
  }
  function slimProfile(p) { return { id: p.id, handle: String(p.handle || '').slice(0, 64), name: String(p.name || '').slice(0, 120), photo_url: safeImg(p.photo_url) }; }
  function safeImg(u) { return typeof u === 'string' && /^https:\/\/([\w-]+\.)*(substack\.com|substackcdn\.com|s3\.amazonaws\.com)\//.test(u) ? u : null; }

  /* the feed's bookmark is plain JSON in base64 with a date inside, so the feed can be opened at any day of the year */
  function bookmarkDate(c) { try { var t = Date.parse(JSON.parse(atob(c)).context_timestamp); return t > 0 ? t : null; } catch (e) { return null; } }
  function bookmarkAt(ms) { var d = new Date(ms).toISOString(); return btoa(JSON.stringify({ before_timestamp: d, entity_key: 'c-1', pinned_entity_keys: [], context_timestamp: d, prepended_post_ids: null, page_number: 1 })); }
  /* ask Substack for something. When Substack says "slow down", wait a moment and ask the same relay
     again: that is much quicker than working through the backups, which are kept for real trouble */
  async function ask(url) {
    for (var i = 0; i < 14 && !stopRequested; i++) {
      try { return await tryFetch(url, RELAYS[0]); }
      catch (e) { if (e.notFound) throw e; if (!e.busy) break; await sleep(Math.min(3000, 900 + i * 300) + Math.random() * 400); }
    }
    return getJSON(url);
  }
  function feedPage(id, cursor) { return ask('https://substack.com/api/v1/reader/feed/profile/' + encodeURIComponent(id) + (cursor != null ? '?cursor=' + encodeURIComponent(cursor) : '')); }
  /* a few hands working down one list of jobs; a job that fails is counted, not fatal */
  async function hands(jobs, work) {
    var next = 0, failed = 0;
    async function hand() { while (next < jobs.length && !stopRequested) { var j = jobs[next++]; try { await work(j); } catch (e) { failed++; } await sleep(120); } }
    await Promise.all([hand(), hand(), hand()]);
    return failed + jobs.length - next;
  }
  /* the stretches of the year nobody has opened yet */
  function unread(spots, from, to) {
    var at = from, out = [];
    spots.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (s) { if (s[0] > at) out.push([at, s[0]]); at = Math.max(at, s[1]); });
    if (at < to) out.push([at, to]);
    return out;
  }
  var QUICK = 60, FIRST = 8, SPOTS = 40, ENOUGH = 14, PATIENCE = 45000;      /* a year longer than QUICK pages is read at up to SPOTS places spread across it; on a slow day ENOUGH of them will do */
  /* every: true reads each page of the year; 'deep' samples it again at three times the spots, two pages each, with no hurry */
  async function readYear(profile, onPage, every) {
    var deep = every === 'deep'; if (deep) every = false;
    var rd = newReader(profile), t0 = Date.now(), from = +new Date(YEAR + '-01-01'), to = Math.min(t0, +new Date((YEAR + 1) + '-01-01')), span = to - from, page = 0, cursor = null, spot = to, data;
    async function turn(c) { var d = await feedPage(profile.id, c); page++; rd.add(d.items || []); return d; }
    if (YEAR < new Date().getFullYear()) cursor = bookmarkAt(to);
    /* the first few pages show how busy the year is */
    while (page < 4) {
      if (stopRequested) return rd.book(true);
      data = await turn(cursor); cursor = data.nextCursor != null ? data.nextCursor : data.next_cursor;
      if (!(data.items || []).length || cursor == null) return rd.book(false);
      spot = bookmarkDate(cursor);
      if (spot == null) return readOn(profile, rd, cursor, onPage);
      if (spot < from) return rd.book(false);
      onPage(rd, { f: (to - spot) / span, page: page });
    }
    var pages = Math.ceil(page * span / Math.max(1, to - spot)), left;
    if (pages <= QUICK || every) {
      /* all of it: cut what's left into stretches and read several at once */
      var n = Math.max(3, Math.min(60, Math.ceil(pages / 6))), cut = (spot - from) / n, jobs = [], done = 0;
      for (var i = 0; i < n; i++) jobs.push({ hi: spot - i * cut, lo: spot - (i + 1) * cut, c: i ? null : cursor });
      left = await hands(jobs, async function (j) {
        var c = j.c || bookmarkAt(j.hi), at = j.hi;
        while (true) {
          if (stopRequested || page >= MAX_PAGES) throw new Error('stopped');
          var d = await turn(c); c = d.nextCursor != null ? d.nextCursor : d.next_cursor;
          var was = at; at = c == null || !(d.items || []).length ? j.lo : Math.max(j.lo, bookmarkDate(c) || j.lo); done += was - at;
          onPage(rd, { f: (to - spot + done) / span, page: page, t0: t0, every: true });
          if (at <= j.lo) return;
          await sleep(120);
        }
      });
      return rd.book(left > 0);
    }
    /* a very busy year: open it at spots spread over every season and every hour of the day */
    var spots = [], seen = 0, day = 864e5, end = Math.floor(spot / day) * day, S = deep ? SPOTS * 3 : SPOTS;
    for (var k = 0; k < S; k++) spots.push(Math.min(spot, from + (end - from) * (k + .7) / S + ((k * .618) % 1 - .5) * day));
    spots = spots.map(function (at, k) { return [(k * .618) % 1, at]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
    rd.spots.push([spot, to]);
    var began = Date.now();
    async function dip(list) {
      await hands(list, async function (at) {
        if (!deep && seen >= ENOUGH && Date.now() - began > PATIENCE) return;
        var d = await turn(bookmarkAt(at)), c = d.nextCursor != null ? d.nextCursor : d.next_cursor;
        if (deep && c != null && (d.items || []).length && bookmarkDate(c) > from) { await sleep(120); d = await turn(c); c = d.nextCursor != null ? d.nextCursor : d.next_cursor; }
        rd.spots.push([Math.max(from, c != null && bookmarkDate(c) || from), at]); seen++;
        onPage(rd, { f: deep ? seen / S : Math.max(seen / SPOTS, Math.min(seen / ENOUGH, (Date.now() - began) / PATIENCE)), page: page, spots: seen });
      });
    }
    /* the first pages may have caught a busy few days in a quieter year, so judge the year again from
       places all over it, and read everything after all when what's left is within reach */
    function judge() {
      var g = unread(rd.spots, from, to), gone = span; g.forEach(function (x) { gone -= x[1] - x[0]; });
      pages = Math.max(page, Math.ceil(page * span / Math.max(1, gone)));
      return pages - page <= QUICK ? g : null;
    }
    await dip(spots.slice(0, FIRST));
    var gaps = seen >= FIRST - 2 ? judge() : null;
    if (!gaps) { await dip(spots.slice(FIRST)); if (seen >= S - 4) gaps = judge(); else if (seen) judge(); }
    if (gaps && !stopRequested) {
      var f0 = Math.min(.9, page / pages), all = gaps.reduce(function (n, x) { return n + x[1] - x[0]; }, 0) || 1, filled = 0;
      left = await hands(gaps.map(function (x) { return { lo: x[0], hi: x[1] }; }), async function (j) {
        var c = bookmarkAt(j.hi), at = j.hi;
        while (at > j.lo) {
          if (stopRequested || page >= MAX_PAGES) throw new Error('stopped');
          var d = await turn(c), was = at; c = d.nextCursor != null ? d.nextCursor : d.next_cursor;
          at = c == null || !(d.items || []).length ? j.lo : Math.max(j.lo, bookmarkDate(c) || j.lo); filled += was - at;
          rd.spots.push([at, was]);
          onPage(rd, { f: f0 + (1 - f0) * filled / all, page: page, t0: t0, every: true });
          if (at > j.lo) await sleep(120);
        }
      });
      if (!left) { rd.spots = []; return rd.book(false); }
    }
    if (seen < 6) return rd.book(true);
    var b = rd.book(true); b.pages = pages; b.pace = (Date.now() - t0) / page; if (deep && b.est && !stopRequested) b.deep = true; return b;
  }
  /* the plain way, one page after another, for the day the bookmarks change shape */
  async function readOn(profile, rd, cursor, onPage) {
    var partial = false, start = YEAR + '-01-01', page = 4, t0 = Date.now();
    while (page < MAX_PAGES) {
      if (stopRequested) { partial = true; break; }
      page++;
      var data;
      try { data = await feedPage(profile.id, cursor); }
      catch (e) { partial = true; break; }   /* keep what was read */
      var items = data.items || [];
      if (!items.length) break;
      var oldest = rd.add(items);
      onPage(rd, { f: oldest ? (Date.now() - new Date(oldest)) / (Date.now() - new Date(start)) : 0, page: page, t0: t0, every: true });
      cursor = data.nextCursor != null ? data.nextCursor : data.next_cursor;
      if (cursor == null || (oldest && oldest < start)) break;
      await sleep(120);
    }
    return rd.book(partial || page >= MAX_PAGES);
  }

  /* the shared yearbook memory: read by all the yearbook pages, saved for a day */
  function memKey(kind, h) { return /^[a-z0-9_.-]{1,64}$/.test(h) ? kind + ':' + YEAR + ':' + h : null; }
  async function memGet(kind, h) {
    var k = memKey(kind, h); if (!k || !window.DecompressionStream) return null;
    try {
      var r = await Promise.race([fetch(MEM + '?k=' + encodeURIComponent(k), { credentials: 'omit' }), new Promise(function (_, rej) { setTimeout(function () { rej(new Error('slow')); }, 6000); })]);
      if (!r.ok) return null;
      var rec = JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text());
      return rec && rec.v === 1 && rec.year === YEAR && String(rec.handle).toLowerCase() === h && rec.profile ? rec : null;
    } catch (e) { return null; }
  }
  async function memPut(kind, h, rec) {
    var k = memKey(kind, h); if (!k || !window.CompressionStream) return;
    try {
      rec.v = 1; rec.year = YEAR; rec.handle = h;
      var gz = await new Response(new Blob([JSON.stringify(rec)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      fetch(MEM + '?k=' + encodeURIComponent(k), { method: 'POST', body: gz, headers: { 'Content-Type': 'text/plain' }, credentials: 'omit' }).catch(function () {});
    } catch (e) {}
  }
  function fromMemory(notesRec, signRec) {
    var people = {}, T = signRec.got.T || {};
    signRec.got.list.forEach(function (p) {
      if (!p || !/^\d+$/.test(String(p.id))) return;
      people[p.id] = { id: String(p.id), name: String(p.name || '').slice(0, 120), handle: /^[\w.-]{1,64}$/.test(p.handle || '') ? p.handle : '', photo: safeImg(p.photo) || '',
        restacks: +p.restacks || 0, quotes: +p.quotes || 0, mentions: +p.mentions || 0, recent: +p.recent || 0, first: String(p.first || ''), last: String(p.last || ''),
        sample: p.sample && typeof p.sample.text === 'string' ? { text: p.sample.text.slice(0, 140), likes: +p.sample.likes || 0, url: /^https:\/\/([\w-]+\.)*substack\.com\//.test(p.sample.url || '') ? p.sample.url : null } : null };
    });
    return { profile: slimProfile(signRec.profile), list: rank(people), T: { restacks: +T.restacks || 0, quotes: +T.quotes || 0, mentions: +T.mentions || 0 }, partial: false, reach: YEAR + '-01-01',
      notes: notesRec.notes.filter(function (n) { return n && /^\d+$/.test(String(n.id)) && typeof n.date === 'string'; }).map(function (n) {
        return { id: n.id, date: n.date, text: String(n.text || '').slice(0, 500), likes: +n.likes || 0, restacks: +n.restacks || 0, replies: +n.replies || 0, image: safeImg(n.image) };
      }) };
  }
  /* a sampled year someone else read, made safe the same way as the other saved years */
  function fromLab(r) {
    var b = fromMemory({ notes: r.notes }, { profile: r.profile, got: { list: r.list, T: r.T || {} } }), e = r.est || {};
    b.partial = true; b.est = { notes: +e.notes || b.notes.length, days: +e.days || 0, span: +e.span || 0 };
    if (+r.pages > 0) { b.pages = +r.pages; b.pace = +r.pace || 300; }
    b.deep = r.deep === true;
    return b;
  }
  var books = {};
  /* busy years are only sampled, and samples don't go in the shared memory, so this browser keeps
     its last few for a day: opening the same person again (a locker, then a necklace) is instant */
  var KEPT = 'yb-kept:' + YEAR + ':', KEEP_FOR = 864e5;
  function keptGet(h) {
    try { var r = JSON.parse(localStorage.getItem(KEPT + h)); return r && r.b && r.b.profile && Array.isArray(r.b.list) && Array.isArray(r.b.notes) && Date.now() - r.t < KEEP_FOR ? r.b : null; } catch (e) { return null; }
  }
  function keptPut(h, b) {
    try {
      var all = JSON.parse(localStorage.getItem(KEPT + 'index') || '[]').filter(function (x) { return x !== h; });
      all.push(h); while (all.length > 6) localStorage.removeItem(KEPT + all.shift());
      localStorage.setItem(KEPT + h, JSON.stringify({ t: Date.now(), b: b }));
      localStorage.setItem(KEPT + 'index', JSON.stringify(all));
    } catch (e) {}      /* full or private: just read again next time */
  }
  async function loadBook(input, onPage, every) {
    var h = cleanHandle(input).handle || '';
    if (books[h] && !(every && books[h].partial)) return books[h];
    if (DEMO) {
      if (DEMO.books[h]) return books[h] = DEMO.books[h];
      var d = new Error('demo'); d.demo = true; throw d;
    }
    if (h && !every) { var kept = keptGet(h); if (kept) return books[h] = kept; }
    if (h) {
      var recs = await Promise.all([memGet('notes', h), memGet('sign', h), every ? null : memGet('lab', h)]), lab = recs[2];      /* all three asked at once */
      if (recs[0] && !recs[0].partial && Array.isArray(recs[0].notes) && recs[1] && recs[1].got && Array.isArray(recs[1].got.list)) return books[h] = fromMemory(recs[0], recs[1]);
      if (lab && Array.isArray(lab.notes) && Array.isArray(lab.list) && lab.est) { var lb = fromLab(lab), kd = keptGet(h); return books[h] = kd && kd.deep && !lb.deep ? kd : lb; }
    }
    var profile = await findProfile(input), b = await readYear(profile, onPage, every);
    h = String(profile.handle || h).toLowerCase();
    books[h] = b;
    if (b.est && !stopRequested) {      /* a sampled busy year: keep it on this device, and share it so the next visitor skips the wait */
      keptPut(h, b);
      memPut('lab', h, { profile: b.profile, list: b.list, T: b.T, notes: b.notes, est: b.est, pages: b.pages, pace: b.pace, deep: !!b.deep, partial: true });
    }
    else if (!b.partial) try { localStorage.removeItem(KEPT + h); } catch (e) {}
    if (!b.partial) {
      memPut('notes', h, { profile: b.profile, partial: false, notes: b.notes });
      memPut('sign', h, { profile: b.profile, got: { list: b.list, T: b.T, notes: b.notes.length, partial: false, reach: b.reach } });
    }
    return b;
  }

  /* ───────────── reading the year's habits ───────────── */
  var EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/gu;
  /* a shared link carries the owner's time zone, so their 2 AM stays 2 AM */
  var TZ = (function () { var z = Q.get('tz'); try { if (z) { new Intl.DateTimeFormat('en-US', { timeZone: z }); return z; } } catch (e) {} return Intl.DateTimeFormat().resolvedOptions().timeZone; })();
  var clock = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short' });
  function analyze(b) {
    if (b.A) return b.A;
    var A = { n: b.notes.length, hours: [], days: {}, emoji: {}, emojiN: 0, words: 0, night: 0, early: 0, weekend: 0, img: 0, likes: 0, replies: 0 };
    for (var h = 0; h < 24; h++) A.hours.push([]);
    var tests = {
      loud: /!/, curious: /\?/, clown: /\b(lol|lmao|ha(ha)+|hehe|rofl)\b|😂|🤣/i, kind: /\bthank(s|\s?you)?\b|grateful|congrat/i, love: /\blove\b|💗|💜|❤|💖|💕/i
    };
    A.found = {}; Object.keys(tests).concat(['poet', 'brief', 'night', 'early', 'weekend', 'img']).forEach(function (k) { A.found[k] = []; });
    b.notes.forEach(function (n) {
      var p = {}; clock.formatToParts(new Date(n.date)).forEach(function (x) { p[x.type] = x.value; });
      var hr = +p.hour % 24, w = (n.text.match(/[\p{L}\p{N}'’]+/gu) || []).length, day = p.year + '-' + p.month + '-' + p.day;
      n.hr = hr; n.w = w; A.words += w; A.likes += n.likes; A.replies += n.replies;
      A.hours[hr].push(n); A.days[day] = (A.days[day] || 0) + 1;
      if (hr < 5) A.found.night.push(n);
      if (hr >= 5 && hr < 8) A.found.early.push(n);
      if (p.weekday === 'Sat' || p.weekday === 'Sun') A.found.weekend.push(n);
      if (n.image) A.found.img.push(n);
      Object.keys(tests).forEach(function (k) { if (tests[k].test(n.text)) A.found[k].push(n); });
      var lines = n.text.split('\n').filter(function (l) { return l.trim(); });
      if (lines.length >= 4 && w / lines.length <= 8) A.found.poet.push(n);
      if (w > 0 && w <= 5) A.found.brief.push(n);
      (n.text.match(EMOJI) || []).forEach(function (e) { A.emojiN++; A.emoji[e] = (A.emoji[e] || 0) + 1; });
    });
    A.top = b.notes.slice().sort(function (x, y) { return y.likes - x.likes; });
    A.long = b.notes.slice().sort(function (x, y) { return y.w - x.w; });
    A.emojiTop = Object.keys(A.emoji).sort(function (x, y) { return A.emoji[y] - A.emoji[x]; });
    var ds = Object.keys(A.days).sort(), run = 0, prev = null; A.streak = 0; A.dayCount = ds.length;
    ds.forEach(function (d) { var t = Date.parse(d + 'T12:00Z'); run = prev && t - prev < 1.5 * 864e5 ? run + 1 : 1; prev = t; A.streak = Math.max(A.streak, run); });
    A.span = ds.length ? Math.round((Date.parse(ds[ds.length - 1]) - Date.parse(ds[0])) / 864e5) + 1 : 0;
    if (b.est) { A.streak = 0; A.dayCount = b.est.days; A.span = b.est.span; }      /* a dipped-into year can't show a streak */
    A.peak = A.hours.reduce(function (m, l, i) { return l.length > A.hours[m].length ? i : m; }, 0);
    return b.A = A;
  }
  function bestOf(list) { return list.slice().sort(function (a, b) { return b.likes - a.likes || (b.text.length > 12) - (a.text.length > 12); })[0] || null; }

  /* ───────────── drawing helpers ───────────── */
  var cv = $('card'), hits = [], photoCache = {};
  var TAG = '"Sedgwick Ave Display"', MONO = '"Space Mono"', HAND = '"Caveat"', SIGN = '"Homemade Apple"', SERIF = '"Cormorant Garamond"', MARK = '"Permanent Marker"';
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  /* text that shrinks to fit; returns the size used */
  function text(g, s, x, y, o) {
    var size = o.size, min = o.min || size * .45;
    do { g.font = (o.style || '') + ' ' + size + 'px ' + o.font; if (!o.max || g.measureText(s).width <= o.max) break; size -= 1; } while (size > min);
    if (o.max) while (s.length > 2 && g.measureText(s).width > o.max) s = s.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
    g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'alphabetic';
    if (o.shadow) { g.fillStyle = o.shadow; g.fillText(s, x + 4, y + 4); }
    g.fillStyle = o.color; g.fillText(s, x, y);
    return size;
  }
  function wrap(g, s, max, lines) {
    var out = [], line = '';
    String(s).split(/\s+/).forEach(function (w) { var t = line ? line + ' ' + w : w; if (g.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; });
    if (line) out.push(line);
    if (lines && out.length > lines) { out = out.slice(0, lines); out[lines - 1] = out[lines - 1].replace(/\W*\S*$/, '') + '…'; }
    return out;
  }
  function para(g, s, x, y, o) {
    var size = o.size, L;
    do { g.font = (o.style || '') + ' ' + size + 'px ' + o.font; L = wrap(g, s, o.max); if (L.length <= o.lines) break; size -= 1; } while (size > (o.min || o.size * .7));
    L = wrap(g, s, o.max, o.lines);
    g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = o.color;
    L.forEach(function (l, i) { g.fillText(l, x, y + i * size * (o.lead || 1.25)); });
    return y + (L.length - 1) * size * (o.lead || 1.25);
  }
  function photo(src) {
    if (!src) return null;
    if (photoCache[src] !== undefined) return photoCache[src];
    photoCache[src] = null;
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { photoCache[src] = im; redraw(); };
    im.src = /^data:/.test(src) ? src : 'https://substackcdn.com/image/fetch/w_320,h_320,c_fill,f_png/' + encodeURIComponent(src);
    return null;
  }
  function face(g, p, x, y, r, ring) {
    var im = photo(p.photo || p.photo_url); if (!im && !p.photo_url) wantFace(p);
    g.save(); g.beginPath(); g.arc(x, y, r + r * .09, 0, 7); g.fillStyle = ring || '#fff'; g.shadowColor = 'rgba(20,5,35,.4)'; g.shadowOffsetX = 4; g.shadowOffsetY = 5; g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
    if (im) g.drawImage(im, x - r, y - r, r * 2, r * 2);
    else { g.fillStyle = '#E7DAF5'; g.fillRect(x - r, y - r, r * 2, r * 2); text(g, initials(p.name), x, y + r * .04, { font: MONO, style: '700', size: r * .75, color: '#7B4BA0', base: 'middle' }); }
    g.restore();
  }
  function credit(g, color) { text(g, 'magickmica.github.io ✦ Magick Mica TV', W / 2, H - 34, { font: MONO, size: 22, color: color }); }
  function tap(x, y, w, h, fn) { hits.push({ x: x, y: y, w: w, h: h, fn: fn }); }

  /* ───────────── page state ───────────── */
  var me = null, cur = 'super', raf = 0;
  var st = {};                 /* each page keeps its own choices, reset with a new book */
  function owner() { return me ? me.profile : { name: 'You', handle: 'yourhandle', photo_url: null }; }
  function redraw() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(cv); }); }
  function paint(c) {
    var g = c.getContext('2d'); hits = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.save();
    PAGES[cur].draw(g); g.restore();
    cv.classList.toggle('hot', hits.length > 0 || cur === 'neck' || cur === 'locker');
  }
  function refresh() { panel(); redraw(); }
  /* how far the page's top is below the menu (negative: scrolled past it). The picture can't say: it stays put */
  function gap() { var m = document.querySelector('main'); return m.getBoundingClientRect().top + parseFloat(getComputedStyle(m).paddingTop) - $('tabs').parentNode.offsetHeight; }
  function panel() {
    var P = PAGES[cur], el = $('panel');
    document.body.classList.toggle('inlocker', cur === 'locker' && !!st.locker || cur === 'lunch' && !!me);
    document.body.classList.toggle('inlunch', cur === 'lunch');
    el.innerHTML = '<h2>' + esc(P.title) + '</h2><p>' + esc(P.blurb) + '</p><div id="body"></div>' +
      '<div class="go"><button class="btn" id="save" type="button">Save the picture ✦</button><button class="btn ghost" id="copy" type="button">Copy a caption</button></div><div id="toast" role="status"></div>';
    if (P.needsBook && !me) {
      $('body').innerHTML = '<div class="box"><p>Type a handle at the top and this page fills in.</p></div>';
      $('save').disabled = $('copy').disabled = true;
    } else P.panel($('body'));
    $('save').onclick = function () {
      if (cur !== 'locker' && cur !== 'lunch') return savePicture(cv, cur);
      var c = document.createElement('canvas'); c.width = W; c.height = H; PAGES[cur].draw(c.getContext('2d'), true); savePicture(c, cur);
    };
    $('copy').onclick = function () { copy(P.caption()); };
    cv.setAttribute('aria-label', P.title + (me ? ' for ' + me.profile.name : ''));
  }
  function on(id, fn, ev) { var e = $(id); if (e) e[ev || 'onclick'] = fn; }
  function chips(list, chosen, name) {
    return '<div class="chips">' + list.map(function (x) { return '<button type="button" data-' + name + '="' + esc(x[0]) + '" aria-pressed="' + (String(x[0]) === String(chosen)) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
  }
  function onChips(el, name, fn) { el.querySelectorAll('[data-' + name + ']').forEach(function (b) { b.onclick = function () { fn(b.getAttribute('data-' + name)); }; }); }
  function noteQuote(n) {
    if (!n) return '';
    var d = new Date(n.date).toLocaleDateString('en-US', { timeZone: TZ, month: 'long', day: 'numeric' });
    return '<p class="quote">' + esc(n.text.trim() ? snip(n.text, 220) : '(a picture, no words)') + '</p><p class="small">' + d + ', ' + hourName(n.hr) + ' · ' + plural(n.likes, 'like') +
      ' · <a href="https://substack.com/@' + esc(me.profile.handle) + '/note/c-' + esc(n.id) + '" target="_blank" rel="noopener">see the note</a></p>';
  }
  function link(extra) { return SITE + '?p=' + cur + (me ? '&u=' + encodeURIComponent(me.profile.handle) + '&tz=' + encodeURIComponent(TZ) : '') + (extra || ''); }
  function toast(html) { var t = $('toast'); if (t) t.innerHTML = '<div class="box">' + html + '</div>'; }
  function copy(s) {
    function show(ok) { toast('<h3>' + (ok ? 'Copied. Paste it in a note:' : 'Copy this into a note:') + '</h3><textarea rows="4" readonly aria-label="Caption"></textarea>'); $('toast').querySelector('textarea').value = s; }
    (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { show(true); }, function () { show(false); });
  }
  async function saveBlob(blob, name) {
    if (window.claude && window.claude.use) {          /* a private preview on claude.ai */
      var dl = await window.claude.use('downloads');
      if (dl) { await dl.save({ filename: name, data: blob }); return; }
    }
    var file = new File([blob], name, { type: blob.type });
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') throw e; }
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function savePicture(canvas, kind) {
    canvas.toBlob(function (b) {
      saveBlob(b, 'yearbook-' + kind + '-' + (me ? me.profile.handle : YEAR) + '.png').then(function () { toast('<h3>Saved ✓</h3><p>Post it in a note, and tag whoever is in it.</p>'); },
        function (e) { if (!e || e.name !== 'AbortError') toast('<p>The picture didn’t save here. A screenshot works too.</p>'); });
    }, 'image/png');
  }

  var PAGES = {};

  /* ═════════════ 1. CLASS SUPERLATIVES ═════════════ */
  function awardsFor(b) {
    var A = analyze(b), n = Math.max(1, A.n), F = A.found, out = [];
    /* how far above a typical feed this habit is; "typical" is a rough guess, it only decides the order */
    function add(id, icon, title, value, typical, why, note) { if (value > 0) out.push({ id: id, icon: icon, title: title, score: value / typical, why: why, note: note }); }
    function share(k) { return F[k].length / n; }
    function count(k, one, many) { return b.est ? pct(share(k)) + ' of notes' : plural(F[k].length, one || 'note', many); }
    var late = [0, 1, 2, 3, 4].reduce(function (m, h) { return A.hours[h].length > A.hours[m].length ? h : m; }, 0), E = A.emojiTop[0];
    add('night', '🌙', 'Most Likely to Post at ' + hourName(late), share('night'), .1, count('night') + ' after midnight', bestOf(F.night));
    add('early', '🌅', 'Most Likely to Beat the Bell', share('early'), .12, count('early') + ' before 8 AM', bestOf(F.early));
    add('poet', '🪶', 'Class Poet', share('poet'), .12, count('poet') + ' that read like a poem', bestOf(F.poet));
    add('loud', '📣', 'Loudest in the Hallway', share('loud'), .35, pct(share('loud')) + ' of notes have a !', bestOf(F.loud));
    add('curious', '✋', 'Always Has a Hand Up', share('curious'), .25, b.est ? count('curious') + ' ask a question' : plural(F.curious.length, 'question') + ' asked', bestOf(F.curious));
    if (E) add('emoji', E, 'Speaks Fluent Emoji', A.emojiN / n, 1, (b.est ? (A.emojiN / n).toFixed(1) + ' a note, mostly ' : fmt(A.emojiN) + ' used, mostly ') + E, bestOf(b.notes.filter(function (x) { return x.text.indexOf(E) >= 0; })));
    add('clown', '🤡', 'Class Clown', share('clown'), .06, count('clown') + ' with a laugh in it', bestOf(F.clown));
    add('kind', '💐', 'Nicest to Everyone', share('kind'), .1, b.est ? count('kind') + ' say thanks or congrats' : plural(F.kind.length, 'thank-you and congrats', 'thank-yous and congrats'), bestOf(F.kind));
    add('novel', '📚', 'Future Novelist', A.words / n, 45, b.est ? Math.round(A.words / n) + ' words a note' : fmt(A.words) + ' words in notes', A.long[0]);
    add('brief', '🤐', 'Fewest Words Spoken', share('brief'), .25, count('brief') + ' of five words or less', bestOf(F.brief));
    add('spirit', '🎉', 'Most School Spirit', (b.T.restacks + b.T.quotes) / n, .3, fmt(b.T.restacks + b.T.quotes) + (b.est ? '+' : '') + ' restacks and quotes', null);
    add('friend', '🧃', 'Friends With Everybody', b.list.length / n, .2, (b.est ? fmt(b.list.length) + '+ people' : plural(b.list.length, 'person', 'people')) + ' lifted up', null);
    add('attend', '📅', 'Perfect Attendance', A.streak >= 5 ? A.dayCount / A.span : 0, .75, A.streak + ' days in a row', null);
    add('art', '🎨', 'Most Artistic', share('img'), .5, b.est ? count('img') + ' have a picture' : plural(F.img.length, 'picture') + ' pinned up', bestOf(F.img));
    add('weekend', '🛼', 'Weekend Legend', share('weekend'), .32, pct(share('weekend')) + ' of notes on weekends', bestOf(F.weekend));
    if (A.top[0] && A.top[0].likes >= 5) add('royal', '👑', 'Homecoming Royalty', Math.log(1 + A.top[0].likes), Math.log(60), fmt(A.top[0].likes) + ' likes on one note', A.top[0]);
    add('love', '💘', 'Biggest Heart', share('love'), .12, count('love') + ' with love in it', bestOf(F.love));
    return out.sort(function (x, y) { return y.score - x.score; });
  }
  var RIB = ['#E9557F', '#1FA59A', '#7B4BA0', '#F0572A', '#3E63DD', '#C93A86'];
  function rosette(g, x, y, r, color, icon) {
    g.save(); g.translate(x, y);
    g.fillStyle = color;
    [[-1, .28], [1, -.28]].forEach(function (s) { g.save(); g.rotate(s[1]); g.beginPath(); g.moveTo(-r * .3, 0); g.lineTo(r * .3, 0); g.lineTo(r * .3, r * 1.75); g.lineTo(0, r * 1.5); g.lineTo(-r * .3, r * 1.75); g.closePath(); g.fill(); g.restore(); });
    g.beginPath(); for (var i = 0; i <= 36; i++) { var a = i / 36 * Math.PI * 2, q = r * (i % 2 ? 1 : 1.14); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath();
    g.shadowColor = 'rgba(43,18,64,.4)'; g.shadowOffsetX = 4; g.shadowOffsetY = 5; g.fill(); g.shadowColor = 'transparent';
    g.beginPath(); g.arc(0, 0, r * .78, 0, 7); g.fillStyle = '#FFF6DC'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#F5C044'; g.stroke();
    text(g, icon, 0, r * .06, { font: 'sans-serif', size: r * .85, color: '#2B1240', base: 'middle' });
    g.restore();
  }
  PAGES.super = {
    tab: 'Superlatives', title: 'Class Superlatives', needsBook: true,
    blurb: 'The class voted, and these are the awards. Tap one to see the note that won it, swap it, or pass it to a friend.',
    init: function () { var all = awardsFor(me); st.super = { all: all, on: all.slice(0, 6).map(function (a) { return a.id; }), sel: 0, pal: null }; },
    get: function (i) { var s = st.super; return s.all.filter(function (a) { return a.id === s.on[i]; })[0]; },
    draw: function (g) {
      var o = owner(), s = st.super;
      var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#FFD9E6'); bg.addColorStop(.5, '#FFF0D2'); bg.addColorStop(1, '#D5F3EC'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.save(); g.globalAlpha = .35; g.strokeStyle = '#fff'; g.lineWidth = 26; for (var i = -H; i < W; i += 90) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); } g.restore();
      g.strokeStyle = '#2B1240'; g.lineWidth = 6; rr(g, 26, 26, W - 52, H - 104, 30); g.stroke();
      face(g, o, 152, 158, 88, '#F5C044');
      text(g, 'Class Superlatives', 270, 132, { font: TAG, size: 84, max: 750, color: '#2B1240', shadow: '#F5C044', align: 'left' });
      text(g, shortName(o.name) + ', class of ' + YEAR, 272, 222, { font: MONO, style: '700', size: 34, max: 740, color: '#7B2E63', align: 'left' });
      if (!s) { text(g, 'Who will it be?', W / 2, 720, { font: TAG, size: 80, color: '#7B4BA0' }); credit(g, '#7B2E63'); return; }
      s.on.forEach(function (id, i) {
        var a = PAGES.super.get(i), x = i % 2 ? 800 : 280, y = 344 + Math.floor(i / 2) * 318;
        if (i === s.sel) { g.fillStyle = 'rgba(255,255,255,.62)'; rr(g, x - 240, y - 84, 480, 312, 26); g.fill(); }
        rosette(g, x, y, 62, RIB[i], a.icon);
        g.font = '46px ' + TAG;
        var yy = para(g, a.title, x, y + 152, { font: TAG, size: 46, max: 440, lines: 2, color: '#2B1240', lead: .98 });
        text(g, a.why, x, yy + 44, { font: MONO, size: 26, max: 450, color: '#5A2A5C' });
        tap(x - 240, y - 88, 480, 306, function () { s.sel = i; s.pal = null; refresh(); });
      });
      credit(g, '#7B2E63');
    },
    panel: function (el) {
      var s = st.super, a = this.get(s.sel), pals = me.list.slice(0, 8);
      el.innerHTML = '<div class="box"><h3>' + esc(a.icon + ' ' + a.title) + '</h3><p>' + esc(a.why) + '.</p>' + (a.note ? '<div style="margin-top:10px">' + noteQuote(a.note) + '</div>' : '') +
        '<div class="row"><button class="btn ghost" id="swap" type="button">Swap this award</button></div></div>' +
        (pals.length ? '<div class="box"><h3>Who should win it next?</h3>' + chips(pals.map(function (p) { return [p.id, shortName(p.name)]; }), s.pal, 'pal') + (s.pal ? '<div class="row"><button class="btn" id="pass" type="button">Copy the nomination</button></div>' : '') + '</div>' : '');
      on('swap', function () {
        var i = s.all.findIndex(function (x) { return x.id === s.on[s.sel]; });
        for (var k = 1; k <= s.all.length; k++) { var c = s.all[(i + k) % s.all.length].id; if (s.on.indexOf(c) < 0) { s.on[s.sel] = c; break; } }
        refresh();
      });
      onChips(el, 'pal', function (id) { s.pal = id; panel(); });
      on('pass', function () { var p = me.list.filter(function (x) { return x.id === s.pal; })[0]; copy('I was voted “' + a.title + '” ' + a.icon + ' and I nominate ' + at(p) + ' to take the ribbon next. See what you win: ' + SITE + '?p=super'); });
    },
    caption: function () { return 'The class of ' + YEAR + ' has voted. I’m “' + this.get(0).title + '” and “' + this.get(1).title + '.” What did you win? ' + link(); }
  };

  /* ═════════════ 2. REPORT CARD ═════════════ */
  var GRADES = ['A+', 'A', 'B+', 'B', 'C+', 'C'];
  function gradeOf(v, cuts) { for (var i = 0; i < cuts.length; i++) if (v >= cuts[i]) return i; return 5; }
  function subjectsFor(b) {
    var A = analyze(b), n = Math.max(1, A.n), F = A.found, night = F.night.length / n, wk = Math.max(1, A.span / 7);
    return [
      ['Attendance', gradeOf(A.dayCount / Math.max(1, A.span), [.9, .7, .5, .33, .15]), (b.est ? 'about ' : '') + A.dayCount + ' of ' + A.span + ' days'],
      ['Homework', gradeOf((b.est ? b.est.notes : n) / wk, [14, 7, 4, 2, 1]), (b.est ? 'about ' + fmt(b.est.notes) : fmt(n)) + ' notes turned in'],
      ['Creative Writing', gradeOf(A.words / n, [45, 28, 18, 10, 5]), Math.round(A.words / n) + ' words a note'],
      ['Art', gradeOf(F.img.length / n, [.6, .4, .25, .12, .04]), pct(F.img.length / n) + ' with pictures'],
      ['Class Discussion', gradeOf(A.replies / n, [4, 2, 1, .5, .2]), b.est ? (A.replies / n).toFixed(1) + ' replies a note' : fmt(A.replies) + ' replies started'],
      ['Plays Well With Others', gradeOf((b.T.restacks + b.T.quotes + b.T.mentions) / n, [.6, .35, .2, .1, .04]), (b.est ? fmt(b.list.length) + '+ people' : plural(b.list.length, 'person', 'people')) + ' lifted up'],
      ['Bedtime', gradeOf(1 - night, [.98, .94, .88, .8, .7]), F.night.length ? (b.est ? pct(night) + ' of' : fmt(F.night.length)) + ' notes after midnight' : 'lights out on time']
    ].map(function (s) { return { name: s[0], g: s[1], why: s[2], up: false }; });
  }
  var TEACHERS = [
    ['Ms. Ellipsis, English', function (f) { return f.name + ' is a joy to have in class… when awake. ' + (f.night ? 'Kindly stop posting at ' + f.late + '. ' : '') + 'I have never seen anyone say so much with ' + f.fav + '.'; }],
    ['Coach Restack, P.E.', function (f) { return 'HUSTLE! ' + f.name + ' ran ' + f.n + ' notes this year and still passed the ball' + (f.bff ? ' to ' + f.bff : '') + '. That is TEAMWORK! Take a lap, champ.'; }],
    ['Mr. Buffer, Computer Lab', function (f) { return f.name + ' has been on this website for ' + f.days + ' days. I have asked twice about the assignment. It was ' + f.fav + '. I gave it an A.'; }],
    ['Nurse Pam', function (f) { return 'Visited my office with a severe case of Having Another Idea. Prescribed water and a nap. Posted ' + (f.night ? 'at ' + f.late : 'again') + ' anyway.'; }],
    ['The Principal', function (f) { return 'We have spoken to ' + f.name + (f.bff ? ' and ' + f.bff : '') + ' about the noise. On reflection the noise is excellent. Please continue.'; }],
    ['Mrs. Pennywhistle, Music', function (f) { return f.name + ' hit every note this year. All ' + f.n + ' of them. Some at ' + f.late + ', which the neighbors did not request.'; }],
    ['Dr. Quill, Creative Writing', function (f) { return 'I asked for one paragraph. ' + f.name + ' handed in ' + f.n + ' notes and a sequel. The word “' + f.word + '” appears often. Bold choice.'; }],
    ['Mr. Graph, Math', function (f) { return f.name + ' showed up on ' + f.days + ' days. I did the math. It checks out. ' + f.best + ' is clearly the strongest subject.'; }],
    ['Madame Brush, Art', function (f) { return f.name + ' paints with words and the occasional ' + f.fav + '. I hung it on the fridge in the teachers’ lounge.'; }],
    ['Ms. Hush, Library', function (f) { return 'Please use your indoor voice, ' + f.name + '. ' + f.n + ' notes is a lot for a library. I renewed every one of them anyway.'; }],
    ['Professor Orbit, Science', function (f) { return 'Hypothesis: ' + f.name + ' never sleeps. Evidence: notes at ' + f.late + '. Conclusion: more coffee for the lab.'; }],
    ['Lunch Lady Lou', function (f) { return f.name + (f.bff ? ' sits with ' + f.bff + ' every day and' : '') + ' always shares the good snacks. Extra tater tots, no questions asked.'; }],
    ['Coach Hart, Team Spirit', function (f) { return 'Nobody cheers louder than ' + f.name + (f.bff ? '. Mostly for ' + f.bff : '') + '. Varsity letter in Being Supportive.'; }],
    ['Mr. Tock, Homeroom', function (f) { return f.name + ' was present for ' + f.days + ' days and talked through most of them. Never once late to the group chat.'; }],
    ['Señora Luna, Spanish', function (f) { return '¡Muy bien, ' + f.name + '! Fluent in ' + f.fav + ', advanced in “' + f.word + '.” Please do the vocabulary quiz next time.'; }],
    ['Mr. Ledger, Economics', function (f) { return f.name + ' invested in ' + f.n + ' notes this year. The returns were mostly vibes. Strong buy.'; }],
    ['Ms. Fern, Biology', function (f) { return 'Observed in natural habitat: ' + f.name + ', posting. Most active around ' + f.late + '. Thrives on attention and ' + f.fav + '.'; }],
    ['Officer Bell, Hall Monitor', function (f) { return 'Caught ' + f.name + ' in the hallway passing notes. ' + f.n + ' of them. Let it slide. They were really good notes.'; }],
    ['Mr. Atlas, Geography', function (f) { return f.name + ' knows exactly where everyone is on Substack. ' + (f.bff ? 'Especially ' + f.bff + '. ' : '') + 'Could find the comments section blindfolded.'; }],
    ['Mrs. Thimble, Home Ec', function (f) { return f.name + ' cooked up ' + f.n + ' notes and burned none of them. The “' + f.word + '” ones were a little spicy.'; }],
    ['Coach Dash, Track', function (f) { return 'Ran the ' + f.n + '-note marathon. Personal best in ' + f.best + '. Needs to stretch more in ' + f.worst + '.'; }],
    ['Ms. Echo, Drama', function (f) { return f.name + ' brought the drama, the comedy and a ' + f.fav + ' finale. Standing ovation from the back row.'; }],
    ['The Guidance Counselor', function (f) { return 'Career suggestion for ' + f.name + ': professional note writer. Backup plan: also professional note writer.'; }],
    ['Mr. Bolt, Shop Class', function (f) { return f.name + ' built ' + f.n + ' things out of words this year. Kept all ten fingers. Excellent safety record.'; }],
    ['Ms. Vega, Astronomy', function (f) { return 'Spotted ' + f.name + ' online at ' + f.late + ', same as the stars. Both very bright. Only one needs sleep.'; }],
    ['Substitute Teacher', function (f) { return 'I was only here one day, but everyone kept saying “' + f.word + '.” I assume this is ' + f.name + '’s fault. A+ for influence.'; }],
    ['The Yearbook Advisor', function (f) { return 'Most Likely To Post Again In The Next Five Minutes: ' + f.name + '. Runner-up: ' + (f.bff || 'also ' + f.name) + '.'; }],
    ['Ms. Margin, Study Hall', function (f) { return f.name + ' was supposed to be studying. Instead: ' + f.n + ' notes and a doodle of ' + f.fav + '. Honestly, fair.'; }]
  ];
  PAGES.report = {
    tab: 'Report Card', title: 'Report Card', needsBook: true,
    blurb: 'Seven subjects, graded from the year’s real notes. Tap a grade to argue for a better one.',
    init: function () { st.report = { subs: subjectsFor(me), t: Math.floor(seeded(me.profile.handle + 'teacher')() * TEACHERS.length), sign: '' }; },
    facts: function () {
      var A = analyze(me), late = [0, 1, 2, 3, 4].reduce(function (m, h) { return A.hours[h].length > A.hours[m].length ? h : m; }, 0);
      return { name: callName(me.profile.name), n: me.est ? 'about ' + fmt(me.est.notes) : fmt(A.n), days: me.est ? 'about ' + A.dayCount : A.dayCount, night: A.found.night.length > 2, late: hourName(late), bff: me.list[0] && shortName(me.list[0].name), fav: A.emojiTop[0] || 'a full stop', word: topWords(me)[0] || 'vibes', best: sub(st.report.subs, -1), worst: sub(st.report.subs, 1) };
      function sub(L, dir) { return L.slice().sort(function (a, b) { return (a.g - b.g) * -dir; })[0].name; }
    },
    draw: function (g) {
      var s = st.report, o = owner();
      g.fillStyle = '#1E4D45'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H / 2 - 12); g.rotate(-.008); g.translate(-W / 2, -H / 2);
      g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowOffsetY = 12; g.shadowBlur = 24; g.fillStyle = '#F6E3A8'; rr(g, 50, 44, W - 100, H - 116, 16); g.fill(); g.shadowColor = 'transparent';
      g.strokeStyle = '#6B3B1D'; g.lineWidth = 3; rr(g, 68, 62, W - 136, H - 152, 8); g.stroke();
      text(g, 'Report Card', 104, 146, { font: TAG, size: 84, color: '#6B1F2E', align: 'left' });
      text(g, 'Substack High, ' + YEAR, 106, 216, { font: MONO, style: '700', size: 27, color: '#6B3B1D', align: 'left' });
      text(g, shortName(o.name), 106, 270, { font: HAND, style: '600', size: 50, max: 600, color: '#24408E', align: 'left' });
      face(g, o, 890, 168, 86, '#6B3B1D');
      var y0 = 292, rh = 82;
      (s ? s.subs : []).forEach(function (x, i) {
        var y = y0 + i * rh;
        g.fillStyle = i % 2 ? 'rgba(107,59,29,.05)' : 'rgba(107,59,29,.13)'; g.fillRect(84, y, W - 168, rh);
        text(g, x.name, 106, y + 37, { font: MONO, style: '700', size: 31, color: '#3B1D0D', align: 'left' });
        text(g, x.why, 106, y + 67, { font: MONO, size: 24, max: 640, color: '#6B3B1D', align: 'left' });
        if (x.up) {
          text(g, GRADES[x.g + 1], 800, y + 59, { font: MARK, size: 46, color: 'rgba(107,59,29,.5)' });
          g.strokeStyle = '#C8203F'; g.lineWidth = 6; g.beginPath(); g.moveTo(762, y + 50); g.lineTo(840, y + 34); g.stroke();
        }
        text(g, GRADES[x.g], 916, y + 62, { font: MARK, size: 58, color: x.g < 2 ? '#C8203F' : '#24408E' });
        if (x.g < 2) { g.strokeStyle = 'rgba(200,32,63,.65)'; g.lineWidth = 4; g.beginPath(); g.ellipse(916, y + 42, 56, 35, -.12, 0, 7); g.stroke(); }
        tap(84, y, W - 168, rh, function () { PAGES.report.argue(i); });
      });
      if (s) {
        var T = TEACHERS[s.t], yy = y0 + 7 * rh + 46;
        text(g, 'Teacher’s comment', 106, yy, { font: MONO, style: '700', size: 28, color: '#6B1F2E', align: 'left' });
        para(g, T[1](this.facts()), 106, yy + 50, { font: HAND, style: '600', size: 43, max: W - 212, lines: 4, min: 32, color: '#24408E', align: 'left', lead: 1.02 });
        text(g, T[0], W - 106, 1168, { font: HAND, style: '600', size: 38, color: '#24408E', align: 'right' });
        g.strokeStyle = '#6B3B1D'; g.lineWidth = 2; g.beginPath(); g.moveTo(420, 1236); g.lineTo(W - 106, 1236); g.stroke();
        text(g, 'Parent signature', 106, 1234, { font: MONO, size: 27, color: '#6B3B1D', align: 'left' });
        if (s.sign) text(g, s.sign, 440, 1226, { font: SIGN, size: 34, max: 500, color: '#24408E', align: 'left' });
      }
      g.restore(); credit(g, '#CDE8DC');
    },
    argue: function (i) {
      var x = st.report.subs[i], lines = ['The teacher sighed and reached for the red pen.', 'A very convincing argument. Regraded.', 'There was a slideshow. It worked.', 'The dog really did eat it. Regraded.'];
      if (x.g === 0) toast('<p>' + esc(x.name) + ' is already an A+. Sit down.</p>');
      else if (x.up) toast('<p>One regrade per subject. Don’t push it.</p>');
      else { x.g--; x.up = true; redraw(); this.panel($('body')); toast('<p>' + lines[i % lines.length] + '</p>'); }
    },
    panel: function (el) {
      var s = st.report, self = this;
      el.innerHTML = '<div class="box"><h3>Argue a grade</h3>' + chips(s.subs.map(function (x, i) { return [i, x.name + ' ' + GRADES[x.g]]; }), null, 'sub') + '</div>' +
        '<div class="box"><h3>' + esc(TEACHERS[s.t][0]) + '</h3><p class="quote">' + esc(TEACHERS[s.t][1](this.facts())) + '</p><div class="row"><button class="btn ghost" id="teach" type="button">Ask another teacher</button></div></div>' +
        '<div class="box"><label for="sign">Forge a parent’s signature</label><input class="txt" id="sign" maxlength="28" value="' + esc(s.sign) + '" placeholder="Mom"></div>';
      onChips(el, 'sub', function (i) { self.argue(+i); });
      on('teach', function () { s.t = (s.t + 1) % TEACHERS.length; refresh(); });
      on('sign', function (e) { s.sign = e.target.value; redraw(); }, 'oninput');
    },
    caption: function () {
      var s = st.report.subs.slice().sort(function (a, b) { return a.g - b.g; }), lo = s[s.length - 1];
      return 'My ' + YEAR + ' Substack report card is in: ' + GRADES[s[0].g] + ' in ' + s[0].name + (lo.g > s[0].g ? ', and we don’t talk about the ' + GRADES[lo.g] + ' in ' + lo.name : '') + '. Get yours: ' + link();
    }
  };

  /* ═════════════ 3. HALL PASS ═════════════ */
  function excuse(h) {
    return h < 4 ? ['Could not sleep, had a thought', 'BUSTED'] : h < 6 ? ['Awake before the birds', 'SUSPICIOUS'] : h < 9 ? ['Coffee, then posting', 'APPROVED'] : h < 12 ? ['“Working” in the library', 'NOTED'] :
      h < 14 ? ['Lunch, extended', 'APPROVED'] : h < 17 ? ['Avoiding the afternoon', 'TARDY'] : h < 20 ? ['After-school activities', 'APPROVED'] : h < 22 ? ['One more scroll', 'WARNED'] : ['Past curfew, no regrets', 'BUSTED'];
  }
  PAGES.pass = {
    tab: 'Hall Pass', title: 'Hall Pass', needsBook: true,
    blurb: 'The hours they really post. Tap the clock or slide through the day to read what gets written at each hour.',
    init: function () { st.pass = { h: analyze(me).peak, k: 0 }; },
    draw: function (g) {
      var s = st.pass, o = owner(), A = me && analyze(me), h = s ? s.h : 9, X = excuse(h);
      g.fillStyle = '#17324D'; g.fillRect(0, 0, W, H);
      /* the ticket, with punched edges */
      g.fillStyle = '#FFB84A'; rr(g, 56, 44, W - 112, H - 122, 34); g.fill();
      g.fillStyle = '#17324D'; for (var y = 90; y < H - 100; y += 56) { g.beginPath(); g.arc(56, y, 13, 0, 7); g.arc(W - 56, y, 13, 0, 7); g.fill(); }
      g.strokeStyle = '#A3261B'; g.lineWidth = 5; rr(g, 92, 74, W - 184, H - 182, 20); g.stroke();
      text(g, 'Hall Pass', W / 2, 190, { font: TAG, size: 128, color: '#A3261B', shadow: '#FFE3A6' });
      /* the clock: each spoke is an hour, as long as it is busy */
      var cx = W / 2, cy = 530, R0 = 128, R1 = 262, mx = A ? Math.max.apply(null, A.hours.map(function (l) { return l.length; })) || 1 : 1;
      g.beginPath(); g.arc(cx, cy, R1 + 14, 0, 7); g.fillStyle = '#FFF4DA'; g.fill();
      for (var i = 0; i < 24; i++) {
        var a0 = (i - .43) / 24 * Math.PI * 2 - Math.PI / 2, a1 = (i + .43) / 24 * Math.PI * 2 - Math.PI / 2, v = A ? A.hours[i].length / mx : .2;
        g.beginPath(); g.arc(cx, cy, R0 + (R1 - R0) * Math.max(.04, v), a0, a1); g.arc(cx, cy, R0, a1, a0, true); g.closePath();
        g.fillStyle = i === h ? '#A3261B' : i < 6 || i >= 21 ? '#2C5C88' : '#E8892B'; g.fill();
      }
      [[0, '12 AM'], [6, '6 AM'], [12, 'noon'], [18, '6 PM']].forEach(function (q) {
        var a = q[0] / 24 * Math.PI * 2 - Math.PI / 2;
        text(g, q[1], cx + Math.cos(a) * (R1 + (q[0] % 12 ? 78 : 44)), cy + Math.sin(a) * (R1 + 44), { font: MONO, style: '700', size: 28, color: '#6B1A10', base: 'middle' });
      });
      text(g, hourName(h), cx, cy + 6, { font: TAG, size: 74, color: '#A3261B', max: 230 });
      text(g, A ? plural(A.hours[h].length, 'note') : '', cx, cy + 50, { font: MONO, style: '700', size: 27, color: '#17324D', max: 220 });
      if (s) tap(cx - R1 - 14, cy - R1 - 14, (R1 + 14) * 2, (R1 + 14) * 2, function (x, y) {
        s.h = (Math.round((Math.atan2(y - cy, x - cx) + Math.PI / 2) / (Math.PI * 2) * 24) + 24) % 24; s.k = 0; refresh();
      });
      face(g, o, 196, 960, 74, '#A3261B');
      function line(lab, v, y) { text(g, lab, 300, y, { font: MONO, size: 25, color: '#6B1A10', align: 'left' }); text(g, v, 300, y + 48, { font: HAND, style: '600', size: 48, max: 640, color: '#17324D', align: 'left' }); g.strokeStyle = 'rgba(107,26,16,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(300, y + 60); g.lineTo(W - 130, y + 60); g.stroke(); }
      line('This student may be online', shortName(o.name), 906);
      line('Reason', X[0], 1012);
      line('Usually found at', A ? 'around ' + hourName(A.peak) : '', 1118);
      g.save(); g.translate(806, 252); g.rotate(.2); g.strokeStyle = g.fillStyle = 'rgba(163,38,27,.86)'; g.font = '46px ' + MARK; var sw = g.measureText(X[1]).width + 44;
      g.fillStyle = '#FFB84A'; g.fillRect(-sw / 2, -40, sw, 76); g.lineWidth = 6; g.strokeRect(-sw / 2, -40, sw, 76); text(g, X[1], 0, 16, { font: MARK, size: 46, color: '#A3261B' }); g.restore();
      credit(g, '#BFD6EA');
    },
    panel: function (el) {
      var s = st.pass, A = analyze(me);
      el.innerHTML = '<div class="box"><label for="hr">Hour of the day</label><input type="range" id="hr" min="0" max="23" value="' + s.h + '"><div id="hrnote"></div></div><p class="small" style="margin-top:12px">Times are in ' + esc(TZ.replace(/_/g, ' ')) + ' time.</p>';
      function show() {
        var L = A.hours[s.h].slice().sort(function (a, b) { return b.likes - a.likes; }), n = L[s.k % Math.max(1, L.length)];
        $('hrnote').innerHTML = '<h3>' + hourName(s.h) + ': ' + plural(L.length, 'note') + '</h3>' + (n ? noteQuote(n) : '<p>Nothing. Asleep, or in actual class.</p>') + (L.length > 1 ? '<div class="row"><button class="btn ghost" id="more" type="button">Another one from ' + hourName(s.h) + '</button></div>' : '');
        on('more', function () { s.k++; show(); });
      }
      on('hr', function (e) { s.h = +e.target.value; s.k = 0; show(); redraw(); }, 'oninput'); show();
    },
    caption: function () { var h = analyze(me).peak; return 'My hall pass says I’m most likely to be loose on Substack at ' + hourName(h) + '. Reason given: “' + excuse(h)[0] + '.” Get yours signed: ' + link(); }
  };

  /* ═════════════ 4. LUNCH TABLE ═════════════ */
  var TRAYS = [['🍕', 'rectangle pizza'], ['🥪', 'a sandwich cut in triangles'], ['🍟', 'fries, will share'], ['🌮', 'taco day taco'], ['🍜', 'soup in a thermos'], ['🍎', 'an apple for the teacher'], ['🍪', 'four cookies, no lunch'], ['🥗', 'a brave salad'], ['🍩', 'a donut from home'], ['🧀', 'just cheese'], ['🍓', 'strawberries'], ['🥨', 'a giant pretzel']];
  /* the whole menu, for changing a lunch by hand. TRAYS stays as it is, so nobody's own lunch changes */
  var MENU = [['🍔', 'a cheeseburger'], ['🌭', 'a hot dog'], ['🍗', 'fried chicken'], ['🥓', 'extra bacon'], ['🍝', 'spaghetti']].concat(TRAYS, [['🌯', 'a burrito'], ['🍣', 'very fancy sushi'], ['🥞', 'pancakes for lunch'], ['🥑', 'half an avocado'], ['🍇', 'frozen grapes'], ['🍌', 'a banana'], ['🍉', 'watermelon'], ['🧁', 'a cupcake'], ['🍫', 'a chocolate bar'], ['🍦', 'soft serve'], ['🍿', 'popcorn to share'], ['🥤', 'just a soda'], ['☕', 'coffee, black']]);
  /* what the menu calls each one, so a burger can't be mistaken for a sandwich */
  var FOODS = { '🍔': 'burger', '🌭': 'hot dog', '🍗': 'chicken', '🥓': 'bacon', '🍝': 'spaghetti', '🍕': 'pizza', '🥪': 'sandwich', '🍟': 'fries', '🌮': 'taco', '🍜': 'soup', '🍎': 'apple', '🍪': 'cookie', '🥗': 'salad', '🍩': 'donut', '🧀': 'cheese', '🍓': 'berries', '🥨': 'pretzel', '🌯': 'burrito', '🍣': 'sushi', '🥞': 'pancakes', '🥑': 'avocado', '🍇': 'grapes', '🍌': 'banana', '🍉': 'melon', '🧁': 'cupcake', '🍫': 'chocolate', '🍦': 'ice cream', '🍿': 'popcorn', '🥤': 'soda', '☕': 'coffee' };
  var ROLES = ['saves you a seat', 'does all the voices', 'trades desserts', 'has the good gossip', 'laughs until milk comes out', 'draws on the napkins', 'knows today’s menu', 'always has gum', 'is planning something', 'is finishing homework', 'started the food fight', 'brought enough for everyone'];
  function tray(p) { var r = seeded('tray' + p.id); return { food: pick(TRAYS, r), role: pick(ROLES, r) }; }
  PAGES.lunch = {
    tab: 'Lunch Table', title: 'Lunch Table', needsBook: true,
    blurb: 'The people they restack, quote and tag the most, all at one table. Drag the food to trade lunches, tap a lunch to pick something new for it, or tap two people to swap seats.',
    init: function () {
      var old = st.lunch, h = me.profile.handle;
      if (old && old.h === h && old.touched) {      /* more notes came in: keep the lunches and the seats someone already sorted out */
        var now = {}; me.list.forEach(function (p) { now[p.id] = p; });
        old.seats = old.seats.map(function (p) { return now[p.id] || p; }); return;
      }
      /* food: what was put on someone's tray by hand, by person ('me' and 'mid', the middle of the table, too). plate: the lunch being changed */
      st.lunch = { h: h, n: Math.min(8, me.list.length), sort: 'score', seats: null, sel: null, food: {}, plate: null, held: null, touched: false }; this.seat();
    },
    foodOf: function (key) {
      var f = st.lunch && st.lunch.food[key]; if (f) return MENU.filter(function (m) { return m[0] === f; })[0];
      return key === 'me' ? ['🧁', 'a cupcake'] : key === 'mid' ? ['🍿', 'popcorn to share'] : tray({ id: key }).food;
    },
    serve: function (key, food) { var s = st.lunch; s.food[key] = food; s.touched = true; },
    trade: function (a, b) { var x = this.foodOf(a)[0], y = this.foodOf(b)[0]; this.serve(a, y); this.serve(b, x); },
    /* every tray on the table and who it belongs to */
    plates: function () {
      var N = st.lunch.seats.length + 1, out = [{ key: 'mid', x: W / 2, y: 706, mid: true }];
      for (var i = 0; i < N; i++) { var a = Math.PI / 2 + i / N * Math.PI * 2; out.push({ key: i ? st.lunch.seats[i - 1].id : 'me', x: W / 2 + Math.cos(a) * 224, y: 706 + Math.sin(a) * 224, px: W / 2 + Math.cos(a) * 392, py: 706 + Math.sin(a) * 392 }); }
      return out;
    },
    /* the tray under a finger; when dropping, letting go over a person's face counts too */
    under: function (x, y, drop) {
      var best = null, d = 1e9; if (!me || !st.lunch || !st.lunch.seats.length) return null;
      this.plates().forEach(function (p) {
        var t = Math.hypot(x - p.x, y - p.y), f = drop && !p.mid ? Math.hypot(x - p.px, y - p.py) : 1e9;
        if (t < (drop ? 96 : 66) && t < d) { d = t; best = p; } if (f < 84 && f < d) { d = f; best = p; }
      });
      return best;
    },
    pickPlate: function (key) { var s = st.lunch; s.plate = key; s.sel = null; refresh(); PAGES.locker.dock(); },
    /* whose lunch the menu is changing: there is always one, so the menu is always out */
    eating: function () { var s = st.lunch; return s.sel != null && s.seats[s.sel] ? s.seats[s.sel].id : s.plate || 'me'; },
    seat: function () {
      var s = st.lunch, k = s.sort, L = me.list.slice();
      if (k === 'new') L = L.filter(function (p) { return p.first; }).sort(function (a, b) { return a.first < b.first ? 1 : -1; });
      else if (k !== 'score') L.sort(function (a, b) { return b[k] - a[k] || b.score - a.score; });
      s.seats = L.slice(0, s.n); s.sel = s.plate = null;
    },
    draw: function (g, clean) {
      var s = st.lunch, o = owner(), cx = W / 2, cy = 706, i, held = !clean && s && s.held, self = this;
      function lit(key) { return !clean && s && (self.eating() === key || held && held.over === key); }
      for (var y = 0; y < H; y += 90) for (var x = 0; x < W; x += 90) { g.fillStyle = (x + y) / 90 % 2 ? '#F7F1DF' : '#8FD0C5'; g.fillRect(x, y, 90, 90); }
      g.fillStyle = '#D8344F'; g.fillRect(0, 0, W, 178); g.fillStyle = '#fff'; g.fillRect(0, 178, W, 10);
      text(g, 'The Lunch Table', W / 2, 98, { font: TAG, size: 96, color: '#fff', shadow: '#7C1230' });
      text(g, 'reserved for ' + shortName(o.name) + ', ' + YEAR, W / 2, 152, { font: MONO, style: '700', size: 30, max: 960, color: '#FFE9B0' });
      g.save(); g.shadowColor = 'rgba(20,40,40,.45)'; g.shadowOffsetY = 16; g.shadowBlur = 30; g.beginPath(); g.arc(cx, cy, 318, 0, 7); g.fillStyle = '#F2B65A'; g.fill(); g.restore();
      g.lineWidth = 16; g.strokeStyle = '#B9BEC6'; g.beginPath(); g.arc(cx, cy, 318, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(150,90,20,.22)'; g.lineWidth = 3; for (i = 40; i < 310; i += 34) { g.beginPath(); g.ellipse(cx, cy, i, i * .93, .3, 0, 7); g.stroke(); }
      var seats = s ? s.seats : [], N = seats.length + 1, r = N > 9 ? 62 : 72;
      if (lit('mid')) { g.beginPath(); g.arc(cx, cy, 76, 0, 7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#D8344F'; g.stroke(); }
      if (!held || held.key !== 'mid') text(g, this.foodOf('mid')[0], cx, cy + 10, { font: 'sans-serif', size: 104, color: '#000', base: 'middle' });
      for (i = 0; i < N; i++) (function (i) {
        var a = Math.PI / 2 + i / N * Math.PI * 2, p = i ? seats[i - 1] : null, px = cx + Math.cos(a) * 392, py = cy + Math.sin(a) * 392, tx = cx + Math.cos(a) * 224, ty = cy + Math.sin(a) * 224;
        g.save(); g.translate(tx, ty); g.rotate(a - Math.PI / 2); g.fillStyle = ['#7FB4E6', '#F08AA8', '#9FD59A', '#C9A6EC'][i % 4]; g.shadowColor = 'rgba(60,30,0,.35)'; g.shadowOffsetY = 5; rr(g, -56, -42, 112, 84, 14); g.fill();
        var key = p ? p.id : 'me'; if (lit(key)) { g.shadowColor = 'transparent'; g.lineWidth = 6; g.strokeStyle = '#D8344F'; g.stroke(); } g.restore();
        if (!held || held.key !== key) text(g, self.foodOf(key)[0], tx, ty + 3, { font: 'sans-serif', size: 56, color: '#000', base: 'middle' });
        face(g, p || o, px, py, r, !clean && p && s.sel === i - 1 ? '#D8344F' : p ? '#fff' : '#F5C044');
        var nm = p ? shortName(p.name) : 'me'; g.font = '600 34px ' + HAND; var tw = Math.min(g.measureText(nm).width, 214) + 26, ly = py + r + 8;
        var lx = Math.max(tw / 2 + 12, Math.min(W - tw / 2 - 12, px));
        g.fillStyle = '#fff'; g.strokeStyle = '#2B3A3A'; g.lineWidth = 2; rr(g, lx - tw / 2, ly, tw, 44, 8); g.fill(); g.stroke();
        text(g, nm, lx, ly + 33, { font: HAND, style: '600', size: 34, max: 214, color: '#1D2B2B' });
        if (p) tap(px - r - 10, py - r - 10, r * 2 + 20, r * 2 + 64, function () { PAGES.lunch.touch(i - 1); });
      })(i);
      g.fillStyle = '#2B3A3A'; g.fillRect(0, H - 86, W, 86); credit(g, '#F7F1DF');
      if (held) { g.save(); g.shadowColor = 'rgba(20,10,0,.5)'; g.shadowOffsetY = 14; g.shadowBlur = 16; text(g, this.foodOf(held.key)[0], held.x, held.y, { font: 'sans-serif', size: 96, color: '#000', base: 'middle' }); g.restore(); }
    },
    touch: function (i) {
      var s = st.lunch; s.plate = null;
      if (s.sel == null || s.sel === i) s.sel = s.sel === i ? null : i;
      else { var t = s.seats[i]; s.seats[i] = s.seats[s.sel]; s.seats[s.sel] = t; s.sel = null; s.touched = true; }
      refresh();
    },
    panel: function (el) {
      var s = st.lunch, p = s.sel != null && s.seats[s.sel], self = this;
      if (!s.seats.length) { el.innerHTML = '<div class="box"><p>No restacks, quotes or tags in these notes yet, so the table is empty.</p></div>'; return; }
      var sizes = [4, 6, 8, 10].filter(function (n) { return n <= me.list.length; });
      var key = this.eating(), who = s.seats.filter(function (x) { return x.id === key; })[0];
      var menu = '<div class="chips foods" role="group" aria-label="The menu">' + MENU.map(function (m) { return '<button type="button" data-food="' + m[0] + '" aria-pressed="' + (self.foodOf(key)[0] === m[0]) + '"><span aria-hidden="true">' + m[0] + '</span>' + FOODS[m[0]] + '</button>'; }).join('') + '</div>';
      el.innerHTML = '<div class="box tray"><h3>' + (key === 'mid' ? 'Menu: the middle of the table' : key === 'me' ? 'Menu: my lunch' : 'Menu: lunch for ' + esc(shortName(who.name))) + '</h3><p>' + (key === 'mid' ? 'To share: ' : 'Today’s tray: ') + this.foodOf(key)[1] + '. Tap something else to change it.</p>' + menu + '</div>' +
        '<div class="box"><h3>Who’s here</h3>' + (p ? '<p>' + esc(shortName(p.name)) + ' is the one who ' + tray(p).role + '.</p><p class="small">' + why(p) + '. Tap someone else to swap their seats.</p>' + (p.sample ? '<p class="quote">' + esc(p.sample.text) + '</p>' : '') + '<div class="row"></div>' : '') +
        chips([['me', 'Me']].concat(s.seats.map(function (x, i) { return [i, shortName(x.name)]; })), p ? s.sel : key === 'me' ? 'me' : null, 'seat') + '</div>' +
        '<div class="box"><h3>Who gets a seat?</h3>' + chips([['score', 'Closest friends'], ['restacks', 'Most restacked'], ['quotes', 'Most quoted'], ['mentions', 'Most tagged'], ['new', 'Newest friends']], s.sort, 'sort') +
        (sizes.length > 1 ? '<h3 style="margin-top:14px">Seats</h3>' + chips(sizes.map(function (n) { return [n, String(n)]; }), s.n, 'n') : '') + '</div>';
      onChips(el, 'food', function (f) {
        var row = el.querySelector('.foods'), left = row.scrollLeft; self.serve(key, f); refresh();
        row = $('body').querySelector('.foods'); row.scrollLeft = left; row.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      });
      onChips(el, 'seat', function (i) { if (i === 'me') self.pickPlate('me'); else self.touch(+i); });
      onChips(el, 'sort', function (k) { s.sort = k; self.seat(); refresh(); });
      onChips(el, 'n', function (n) { s.n = +n; self.seat(); refresh(); });
    },
    caption: function () { return 'You can sit with us. My ' + YEAR + ' Substack lunch table: ' + st.lunch.seats.map(at).join(', ') + '. Who’s at yours? ' + link(); }
  };
  function times(n, b) { return b && b.est ? n + '+ times' : plural(n, 'time'); }      /* a dipped-into year has seen at least this many */
  function why(p) {
    var b = []; if (p.restacks) b.push('restacked ' + times(p.restacks, me)); if (p.quotes) b.push('quoted ' + times(p.quotes, me)); if (p.mentions) b.push('tagged ' + times(p.mentions, me));
    return b.join(', ');
  }

  (function () {      /* trading lunches by dragging them, with mouse or finger */
    var L = PAGES.lunch, from = null, start = null, moved = false;
    function X(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
    function end() { from = null; st.lunch.held = null; refresh(); }
    /* a finger on food moves the food; anywhere else it still scrolls the page */
    cv.addEventListener('touchstart', function (e) { if (cur === 'lunch' && e.touches.length === 1) { var q = X(e.touches[0]); if (L.under(q.x, q.y)) e.preventDefault(); } }, { passive: false });
    cv.addEventListener('pointerdown', function (e) {
      if (cur !== 'lunch' || !e.isPrimary) return;
      var q = X(e); from = L.under(q.x, q.y); start = q; moved = false; if (from) cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!from) return;
      var q = X(e); if (!moved && Math.hypot(q.x - start.x, q.y - start.y) < 22) return;
      moved = true; var over = L.under(q.x, q.y, true); st.lunch.held = { key: from.key, x: q.x, y: q.y, over: over && over.key !== from.key ? over.key : null }; redraw();
    });
    cv.addEventListener('pointerup', function (e) {
      if (!from) return;
      var key = from.key, q = X(e), to = moved && L.under(q.x, q.y, true);
      if (!moved) { from = null; return L.pickPlate(key); }
      if (to && to.key !== key) L.trade(key, to.key);
      end();
    });
    cv.addEventListener('pointercancel', function () { if (from) end(); });
    /* letting go of food over a face is a trade, not a tap on that person */
    cv.addEventListener('click', function (e) { if (cur === 'lunch' && moved) { moved = false; e.stopImmediatePropagation(); } }, true);
  })();

  /* ═════════════ 5. BEST FRIENDS NECKLACE ═════════════ */
  var METAL = { gold: ['#FFF1B8', '#F0B93A', '#A66A0E'], silver: ['#FFFFFF', '#C6CEDA', '#6E788A'], rose: ['#FFE3DA', '#EE9F8E', '#A34E45'], holo: ['#D8FFF3', '#C6A6FF', '#7A3FA8'] };
  PAGES.neck = {
    tab: 'BFF Necklace', title: 'Best Friends Necklace', needsBook: true,
    blurb: 'One heart, two halves. Drag the halves together, then each friend saves their own.',
    init: function () { st.neck = { id: me.list[0] ? me.list[0].id : null, gap: 150, metal: 'gold', them: null, busy: false }; },
    pal: function () { var s = st.neck; return me.list.filter(function (p) { return p.id === s.id; })[0] || s.guest || null; },
    back: function () { var t = st.neck.them; return t ? t.list.filter(function (p) { return p.id === String(me.profile.id); })[0] || { total: 0, restacks: 0, quotes: 0, mentions: 0 } : null; },
    draw: function (g, only) {
      var s = st.neck, o = owner(), p = s && this.pal(), gap = only ? 0 : s ? s.gap : 150, joined = gap < 4, M = METAL[s ? s.metal : 'gold'], cx = W / 2, cy = 650;
      var bg = g.createRadialGradient(cx, 560, 60, cx, 640, 900); bg.addColorStop(0, '#C2255C'); bg.addColorStop(1, '#4A0A2C'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      var r = seeded('velvet'); g.fillStyle = 'rgba(255,220,235,.16)'; for (var i = 0; i < 260; i++) { g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 2.4, 0, 7); g.fill(); }
      text(g, 'Best Friends', W / 2, 142, { font: TAG, size: 118, color: '#FFE6EE', shadow: '#2E0319' });
      text(g, 'class of ' + YEAR, W / 2, 192, { font: MONO, style: '700', size: 32, color: '#FFC2D6' });
      function heart(g) { g.beginPath(); g.moveTo(0, 270); g.bezierCurveTo(-330, 60, -330, -250, -140, -250); g.bezierCurveTo(-50, -250, 0, -190, 0, -140); g.bezierCurveTo(0, -190, 50, -250, 140, -250); g.bezierCurveTo(330, -250, 330, 60, 0, 270); g.closePath(); }
      var zig = [[0, -320], [0, -140], [34, -84], [-30, -20], [34, 50], [-28, 118], [20, 180], [0, 320]];
      function half(side, who) {
        var dx = side * gap;
        g.save(); g.translate(cx + dx, cy);
        /* chain, from the pendant's ring up out of the picture */
        g.strokeStyle = M[1]; g.lineWidth = 7; g.setLineDash([13, 8]); g.beginPath(); g.moveTo(side * 150, -268); g.quadraticCurveTo(side * 200, -420, side * (joined ? 470 : 340), -700); g.stroke(); g.setLineDash([]);
        g.lineWidth = 10; g.beginPath(); g.arc(side * 150, -262, 20, 0, 7); g.stroke();
        g.shadowColor = 'rgba(20,0,12,.55)'; g.shadowOffsetX = 8; g.shadowOffsetY = 14; g.shadowBlur = 20;
        g.beginPath(); g.moveTo(side * 420, -320); zig.forEach(function (z) { g.lineTo(z[0] + side * .5, z[1]); }); g.lineTo(side * 420, 320); g.closePath(); g.clip();
        var mg = g.createLinearGradient(-280, -260, 260, 260); mg.addColorStop(0, M[0]); mg.addColorStop(.45, M[1]); mg.addColorStop(.62, M[0]); mg.addColorStop(1, M[2]);
        heart(g); g.fillStyle = mg; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 9; g.strokeStyle = M[2]; g.stroke();
        g.save(); g.scale(.9, .9); heart(g); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.65)'; g.stroke(); g.restore();
        g.save(); heart(g); g.clip(); g.strokeStyle = M[2]; g.lineWidth = 7; g.beginPath(); zig.forEach(function (z) { g.lineTo(z[0], z[1]); }); g.stroke(); g.restore();
        text(g, side < 0 ? 'BE' : 'ST', side * 126, 88, { font: TAG, size: 84, color: '#4A1430' });
        text(g, side < 0 ? 'FRI' : 'ENDS', side * (side < 0 ? 106 : 98), 156, { font: TAG, size: 60, max: 130, color: '#4A1430' });
        g.restore();
        if (who) face(g, who, cx + dx + side * 145, cy - 100, 76, M[0]);
      }
      if (only !== 1) half(-1, o); if (only !== -1) half(1, p);
      if (joined && !only) { [[180, 420, 44], [905, 470, 54], [230, 850, 34], [868, 830, 40], [540, 330, 40]].forEach(function (q) { text(g, '✦', q[0], q[1], { font: MONO, size: q[2] * 1.6, color: '#FFE9A8', base: 'middle' }); }); }
      if (p) {
        if (only !== 1) text(g, shortName(o.name), only ? cx : 300, 1008, { font: HAND, style: '600', size: 58, max: only ? 900 : 440, color: '#FFF3F7' });
        if (only !== -1) text(g, shortName(p.name), only ? cx : 780, 1008, { font: HAND, style: '600', size: 58, max: only ? 900 : 440, color: '#FFF3F7' });
        this.lines(p).forEach(function (l, i) { text(g, l, W / 2, 1086 + i * 48, { font: MONO, size: 30, max: 960, color: '#FFD3E1' }); });
      } else text(g, 'Pick a friend', W / 2, 1060, { font: HAND, style: '600', size: 58, color: '#FFF3F7' });
      credit(g, '#FFB7CE');
    },
    lines: function (p) {
      var a = callName(me.profile.name), b = callName(p.name), back = this.back(), out = [];
      if (p.total) out.push(a + ' passed ' + b + ' along ' + times(p.total, me));
      if (back) out.push(back.total ? b + ' passed ' + a + ' along ' + times(back.total, st.neck.them) : st.neck.them.partial ? 'no restacks from ' + b + ' spotted yet' : b + ' owes ' + a + ' a restack');
      if (back) { var mine = {}, n = 0; me.list.forEach(function (x) { mine[x.id] = 1; }); st.neck.them.list.forEach(function (x) { if (mine[x.id]) n++; }); if (n) out.push(plural(n, 'friend') + ' in common'); }
      else if (p.first && !me.partial) out.push('since ' + new Date(p.first).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }));
      return out;
    },
    drag: function (x, side) { st.neck.gap = Math.max(0, Math.min(230, side < 0 ? W / 2 - x - 145 : x - W / 2 - 145)); redraw(); },
    drop: function () { var s = st.neck; if (s.gap < 60 && s.gap) { s.gap = 0; flash(); redraw(); } var r = $('gap'); if (r) r.value = 230 - s.gap; },
    panel: function (el) {
      var s = st.neck, self = this, p = this.pal(), top = me.list.slice(0, 8);
      if (p && !top.some(function (x) { return x.id === p.id; })) top.unshift(p);
      el.innerHTML = '<div class="box"><h3>Who gets the other half?</h3>' + chips(top.map(function (x) { return [x.id, shortName(x.name)]; }), s.id, 'pal') +
        '<form class="row" id="palform"><div class="at"><span>@</span><input id="palh" type="text" placeholder="anyone else" autocapitalize="off" spellcheck="false" aria-label="Another friend’s handle"></div><button class="btn ghost" type="submit">Add</button></form><p class="small" id="palmsg"></p></div>' +
        (p ? '<div class="box"><label for="gap">Bring the halves together</label><input type="range" id="gap" min="0" max="230" value="' + (230 - s.gap) + '">' +
          (p.handle && !s.them ? '<div class="row"><button class="btn ghost" id="readpal" type="button">Read ' + esc(callName(p.name)) + '’s side too</button></div>' : '') + '</div>' : '') +
        '<div class="box"><h3>Metal</h3>' + chips([['gold', 'Gold'], ['silver', 'Silver'], ['rose', 'Rose gold'], ['holo', 'Holographic']], s.metal, 'metal') + '</div>' +
        (p ? '<div class="go"><button class="btn ghost" id="lh" type="button">Save my half</button><button class="btn ghost" id="rh" type="button">Save their half</button></div>' : '');
      onChips(el, 'pal', function (id) { s.id = id; s.them = null; s.gap = 150; refresh(); });
      onChips(el, 'metal', function (m) { s.metal = m; refresh(); });
      on('gap', function (e) { s.gap = 230 - e.target.value; redraw(); }, 'oninput'); on('gap', function () { self.drop(); }, 'onchange');
      on('lh', function () { self.saveHalf(-1); }); on('rh', function () { self.saveHalf(1); });
      on('readpal', function () { self.read(p.handle); });
      on('palform', function (e) { e.preventDefault(); var v = $('palh').value.trim(); if (v) self.read(v); }, 'onsubmit');
    },
    read: async function (h) {
      var s = st.neck, m = function (t) { if ($('palmsg')) $('palmsg').textContent = t; };
      if (busy) return m('Still reading the first handle. Try again when it’s done.');
      busy = true; stopRequested = false; m('Reading their notes…');
      try {
        var b = await loadBook(h, function (rd, at) { m('Reading their notes, page ' + at.page + '…'); if (at.page >= 60) stopRequested = true; });   /* a friend's side is only read about 60 pages deep */
        var known = me.list.filter(function (p) { return p.id === String(b.profile.id); })[0];
        if (known) { if (!known.photo) known.photo = safeImg(b.profile.photo_url) || '';      /* someone only @-mentioned came without a face */
          if (!known.handle) known.handle = b.profile.handle || ''; }
        s.guest = known || { id: String(b.profile.id), name: b.profile.name, handle: b.profile.handle, photo: b.profile.photo_url, total: 0 };
        s.id = s.guest.id; s.them = b; s.gap = 150;
        if (cur === 'neck') refresh();
      } catch (e) { m(failText(e, h)); } finally { busy = false; }
    },
    saveHalf: function (side) { var c = document.createElement('canvas'); c.width = W; c.height = H; this.draw(c.getContext('2d'), side); savePicture(c, side < 0 ? 'necklace-mine' : 'necklace-theirs'); },
    caption: function () { var p = this.pal(); return p ? at(p) + ' I got us best friends necklaces 💞 The other half is yours. Make one for your best friend: ' + link() : link(); }
  };
  (function () {      /* dragging a half, with mouse or finger */
    var side = 0;
    function X(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
    cv.addEventListener('pointerdown', function (e) { if (cur !== 'neck' || !me) return; var q = X(e); if (q.y > 360 && q.y < 960) { side = q.x < W / 2 ? -1 : 1; cv.setPointerCapture(e.pointerId); } });
    cv.addEventListener('pointermove', function (e) { if (side) PAGES.neck.drag(X(e).x, side); });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { if (side) { side = 0; PAGES.neck.drop(); } }); });
    cv.addEventListener('click', function (e) { var q = X(e); for (var i = hits.length - 1; i >= 0; i--) { var b = hits[i]; if (q.x >= b.x && q.x <= b.x + b.w && q.y >= b.y && q.y <= b.y + b.h) { b.fn(q.x, q.y); return; } } });
  })();
  function flash() { var f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

  /* ═════════════ 6. MY LOCKER ═════════════ */
  var DULL = new Set(('about above after again against almost along also although always another anyone anything around away back became because become been before being belong belongs below best better between both bring call came cannot come coming could days didn does doesn doing done don down during each else enough even ever every everyone everything find first five four from full gets getting give given goes going gone good great guess have haven having hear help here hers high himself hope into isn itself just keep kind knew know last least left less lets life like little live long look looking lots made make makes making many maybe mean middle might mine more most much must myself near need never next nice nothing once ones only onto other others ours over part people person place please post posted posts probably pretty quite read ready really right said same says seen self send several shall share shared should show side since some someone something soon sort still stuff such sure take taking talk tell than thank thanks that thats their them themselves then there these they thing things think this those though thought three through time times today together told tomorrow tonight took tried true trying turn under until upon used using very want wanted wasn week well went were what whatever when where which while whole whose will wish with within without word words work working would wouldn year years yes yesterday your yours yourself here’s it’s that’s there’s what’s http https www com substack note notes subscribe newsletter link check click').split(' '));
  function topWords(b) {
    if (b.words) return b.words;
    var n = {}, skip = {}, names = [b.profile.name, b.profile.handle].concat(b.list.map(function (p) { return p.name + ' ' + p.handle; })).join(' ').normalize('NFKC').toLowerCase();
    (names.match(/\p{L}+/gu) || []).forEach(function (w) { skip[w] = 1; });
    b.notes.forEach(function (x) {      /* counted once a note, so one chant doesn't fill the locker */
      var once = {}, t = x.text.normalize('NFKC').toLowerCase().replace(/https?:\S+|\S+\.(com|app|io|net|org)\S*|@[\w.-]+/g, ' ').replace(/['’](s|t|re|ve|ll|d|m)\b/g, '');
      (t.match(/\p{L}{4,14}/gu) || []).forEach(function (w) { if (!once[w] && !skip[w] && !DULL.has(w)) { once[w] = 1; n[w] = (n[w] || 0) + 1; } });
    });
    return b.words = Object.keys(n).sort(function (x, y) { return n[y] - n[x] || (x < y ? -1 : 1); }).slice(0, 40);
  }
  var PAINT = { teal: ['Teal', '#1E9A91', '#137069', '#0C4A46'], pink: ['Pink', '#E9608A', '#B83A63', '#74203E'], blue: ['Blue', '#3D74C4', '#294F8C', '#19325C'], yellow: ['Yellow', '#F0B02E', '#C4841A', '#7C500D'], purple: ['Purple', '#8A5BB8', '#643C8C', '#3E2259'] };
  /* any other color: the shadows are the same color, darker */
  function mix(hex, k) { return '#' + [1, 3, 5].map(function (i) { return ('0' + Math.round(parseInt(hex.substr(i, 2), 16) * k).toString(16)).slice(-2); }).join(''); }
  function paintOf(s) { return !s ? PAINT.teal : s.paint === 'own' ? ['Your color', s.color, mix(s.color, .74), mix(s.color, .46)] : PAINT[s.paint]; }
  /* white lettering, unless the paint under it is too pale to read it */
  function inkOn(hex) { return (parseInt(hex.substr(1, 2), 16) * 299 + parseInt(hex.substr(3, 2), 16) * 587 + parseInt(hex.substr(5, 2), 16) * 114) / 1000 > 158 ? '#2B1240' : '#fff'; }
  var INKED = ['#E9557F', '#1FA59A', '#F2A02E', '#3E63DD', '#7B4BA0', '#D8344F'];
  /* what the locker is, for anyone who lands on someone else's */
  var ABOUT = '<details class="box about"><summary>What’s in my locker?</summary><ul>' +
        '<li><b>Top shelf:</b> the five people you restacked most this year. Tap a frame to swap in anyone else, or add a friend by their @handle.</li>' +
        '<li><b>No restacks?</b> The shelf shows the people you quoted or mentioned instead, and any empty frame gets a bit of locker decor until you add a friend.</li>' +
        '<li><b>The wall:</b> your photo, a sticky note in your own words, magnets of your closest friends, stickers of your most-used words and your top emojis.</li>' +
        '<li><b>Move it all:</b> drag anything around. Tap it to make it bigger or smaller, tilt it, restyle it or take it down.</li>' +
        '<li><b>Drawers:</b> add more words (or your own word or emoji), add more friends, and paint the door any color.</li>' +
        '<li><b>Rearrange everything</b> shuffles the wall into a new layout.</li>' +
        '<li><b>Save the picture</b> to post it, and <b>Copy a caption</b> to tag your friends and share the link.</li></ul></details>';
  PAGES.locker = {
    tab: 'My Locker', title: 'My Locker', needsBook: true,
    blurb: 'This locker is yours to play with. Drag anything on the wall, tap it to make it bigger or tilt it, add stickers and friends from the drawers, and paint the door. Tap a frame on the top shelf to swap who’s in it.',
    init: function () {
      var old = st.locker, h = me.profile.handle;
      if (old && old.h === h && old.touched) {      /* don't tidy up a locker someone is decorating, only bring its counts up to date */
        var now = {}; me.list.forEach(function (p) { now[p.id] = p; });
        old.items.forEach(function (it) { if (it.p) it.p = now[it.p.id] || it.p; });
        old.shelf = old.mine ? old.shelf.map(function (p) { return p && (now[p.id] || p); }) : this.pool().slice(0, 5);
        return;
      }
      st.locker = { h: h, shelf: this.pool().slice(0, 5), extra: [], mine: false, slot: null, q: '', tool: 'shelf', open: old && old.h === h ? old.to : 0, to: old && old.h === h ? old.to : 0, paint: old ? old.paint : 'teal', color: old ? old.color : '#FF7A59', items: [], sel: null, take: 1, touched: false };
      this.fill();
    },
    /* everyone they restacked this year, most first */
    restacked: function () { return me.list.filter(function (p) { return p.restacks > 0; }).sort(function (a, b) { return b.restacks - a.restacks || b.score - a.score; }); },
    /* who can go on the shelf: the people they restacked, or if nobody, the people they quoted or mentioned, plus anyone added by hand */
    pool: function () { var r = this.restacked(), x = st.locker && st.locker.h === me.profile.handle && st.locker.extra || []; return (r.length ? r : me.list.slice()).concat(x); },
    badge: function (p) { return p.added ? '♥ added' : p.restacks ? '↻ ' + fmt(p.restacks) + (me.est ? '+' : '') : '♥ ' + fmt(p.quotes + p.mentions) + (me.est ? '+' : ''); },
    fill: function () {
      var s = st.locker, A = analyze(me), W0 = topWords(me), good = A.top.filter(function (n) { var t = n.text.replace(/https?:\S+/g, '').trim(); return t.length > 14 && t.length < 130; })[0];
      s.items = [{ k: 'photo' }];
      if (good) s.items.push({ k: 'note', t: snip(good.text.replace(/https?:\S+/g, ''), 120) });
      /* the magnets are the next closest friends, so nobody hangs in the locker twice */
      me.list.filter(function (p) { return s.shelf.indexOf(p) < 0; }).slice(0, 5).forEach(function (p) { s.items.push({ k: 'pal', p: p }); });
      W0.slice(0, 7).forEach(function (w) { s.items.push({ k: 'word', t: w }); });
      A.emojiTop.slice(0, 3).forEach(function (e) { s.items.push({ k: 'emoji', t: e }); });
      s.items.forEach(function (it, i) { it.look = i; }); s.sel = null; this.arrange();
    },
    size: function (it) {
      var g = cv.getContext('2d'), w, h;
      if (it.k === 'photo') { w = 270; h = 326; } else if (it.k === 'note') { w = 350; h = 230; } else if (it.k === 'pal') { w = 160; h = 186; } else if (it.k === 'emoji') { w = h = 104; }
      else { var l = it.look % 4; g.save(); g.font = (l === 1 ? '700 38px ' + MONO : l === 2 ? '46px ' + MARK : '56px ' + TAG); w = g.measureText(l === 1 ? it.t.toUpperCase() : it.t).width + (l === 3 ? 96 : 54); g.restore(); h = l === 1 ? 62 : 86; }
      return { w: w * (it.s || 1), h: h * (it.s || 1) };
    },
    /* each thing tries many spots on the back wall and keeps the least crowded one */
    arrange: function (only) {
      var s = st.locker, r = seeded(s.h + 'locker' + s.take + (only ? s.items.length + only.look : '')), self = this, put = only ? s.items.filter(function (i) { return i !== only; }) : [];
      (only ? [only] : s.items).forEach(function (it) {
        var z = self.size(it), best = null;
        for (var t = 0; t < 160; t++) {
          var x = 96 + z.w / 2 + r() * (888 - z.w), y = 356 + z.h / 2 + r() * (800 - z.h), over = 0;
          put.forEach(function (o) { var q = self.size(o), dx = (z.w + q.w) / 2 + 6 - Math.abs(x - o.x), dy = (z.h + q.h) / 2 + 6 - Math.abs(y - o.y); if (dx > 0 && dy > 0) over += dx * dy; });
          if (!best || over < best.over) best = { x: x, y: y, over: over };
          if (!over) break;
        }
        it.x = best.x; it.y = best.y; it.r = (r() - .5) * (it.k === 'pal' ? .12 : .3); put.push(it);
      });
    },
    /* a hand-written nudge on the first thing they can grab, gone once they move anything */
    hint: function (g) {
      var it = st.locker.items[0]; if (!it) return;
      var z = this.size(it), x = Math.max(200, Math.min(W - 200, it.x)), y = it.y - z.h / 2 - 24, up = y < 380;
      if (up) y = it.y + z.h / 2 + 64;
      g.save(); g.translate(x, y); g.rotate(-.05);
      g.font = '600 44px ' + HAND; var tw = g.measureText('drag me anywhere!').width + 44;
      g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowOffsetY = 5; g.shadowBlur = 8; g.fillStyle = '#FFE14D'; rr(g, -tw / 2, -40, tw, 64, 32); g.fill(); g.shadowColor = 'transparent';
      text(g, 'drag me anywhere!', 0, 6, { font: HAND, style: '600', size: 44, color: '#2B1240' });
      g.beginPath(); if (up) { g.moveTo(-14, -40); g.lineTo(0, -60); g.lineTo(14, -40); } else { g.moveTo(-14, 24); g.lineTo(0, 44); g.lineTo(14, 24); } g.fillStyle = '#FFE14D'; g.fill();
      g.restore();
    },
    item: function (g, it, chosen) {
      var z = this.size(it), w = z.w / (it.s || 1), h = z.h / (it.s || 1), c = INKED[it.look % INKED.length];
      g.save(); g.translate(it.x, it.y); g.rotate(it.r); g.scale(it.s || 1, it.s || 1);
      function shade() { g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowOffsetX = 4; g.shadowOffsetY = 7; g.shadowBlur = 9; } function flat() { g.shadowColor = 'transparent'; }
      function tape(x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(255,236,170,.82)'; g.fillRect(-46, -15, 92, 30); g.restore(); }
      if (it.k === 'photo') {
        shade(); g.fillStyle = '#FFFDF6'; g.fillRect(-w / 2, -h / 2, w, h); flat();
        var im = photo(owner().photo_url); g.fillStyle = '#D9C8EC'; g.fillRect(-w / 2 + 16, -h / 2 + 16, w - 32, w - 32);
        if (im) g.drawImage(im, -w / 2 + 16, -h / 2 + 16, w - 32, w - 32); else text(g, initials(owner().name), 0, -20, { font: MONO, style: '700', size: 90, color: '#7B4BA0', base: 'middle' });
        text(g, shortName(owner().name), 0, h / 2 - 22, { font: HAND, style: '600', size: 40, max: w - 30, color: '#2B1240' }); tape(0, -h / 2, -.05);
      } else if (it.k === 'note') {
        shade(); g.fillStyle = '#FFF7C9'; g.fillRect(-w / 2, -h / 2, w, h); flat();
        g.strokeStyle = 'rgba(62,99,221,.25)'; g.lineWidth = 2; for (var y = -h / 2 + 44; y < h / 2 - 8; y += 36) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); }
        para(g, it.t, 0, -h / 2 + 56, { font: HAND, style: '600', size: 36, min: 24, max: w - 44, lines: 5, color: '#24408E', lead: 1.02 }); tape(-w / 2 + 36, -h / 2 + 6, -.6); tape(w / 2 - 36, -h / 2 + 6, .6);
      } else if (it.k === 'pal') {
        face(g, it.p, 0, -20, 62, c);
        g.font = '600 32px ' + HAND; var nm = shortName(it.p.name), tw = Math.min(g.measureText(nm).width, 168) + 22; g.fillStyle = '#fff'; rr(g, -tw / 2, 48, tw, 42, 7); g.fill(); text(g, nm, 0, 79, { font: HAND, style: '600', size: 32, max: 168, color: '#2B1240' });
      } else if (it.k === 'emoji') { shade(); text(g, it.t, 0, 6, { font: 'sans-serif', size: 88, color: '#000', base: 'middle' }); }
      else {
        var l = it.look % 4; shade();
        if (l === 1) { g.fillStyle = '#17181C'; rr(g, -w / 2, -h / 2, w, h, 6); g.fill(); flat(); text(g, it.t.toUpperCase(), 0, 3, { font: MONO, style: '700', size: 38, color: '#fff', base: 'middle' }); }
        else if (l === 3) {      /* a pennant */
          g.fillStyle = c; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, 0); g.lineTo(-w / 2, h / 2); g.closePath(); g.fill(); flat(); g.fillStyle = '#FFF6DC'; g.fillRect(-w / 2, -h / 2, 12, h);
          text(g, it.t, -w / 2 + 26, 4, { font: TAG, size: 44, max: w - 96, color: '#fff', align: 'left', base: 'middle' });
        } else { g.fillStyle = '#fff'; rr(g, -w / 2, -h / 2, w, h, l ? 16 : 43); g.fill(); flat(); g.fillStyle = c; rr(g, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16, l ? 10 : 35); g.fill(); text(g, it.t, 0, l ? 4 : 2, { font: l ? MARK : TAG, size: l ? 44 : 54, max: w - 34, color: c === '#F2A02E' ? '#2B1240' : '#fff', base: 'middle' }); }
      }
      if (chosen) { flat(); g.strokeStyle = '#FFE14D'; g.lineWidth = 5; g.setLineDash([14, 9]); rr(g, -w / 2 - 9, -h / 2 - 9, w + 18, h + 18, 14); g.stroke(); g.setLineDash([]); }
      g.restore();
    },
    frame: function (g, p, i, chosen, clean) {
      var w = 158, h = 206, x = 169 + i * 185.5, y = 304 - h / 2, c = ['#D9A02B', '#E9608A', '#F4EFE2', '#8A5BB8', '#3D74C4'][i], dark = i === 0 || i === 2;
      var deco = !p && this.pool().length <= i;      /* nobody left to frame: a bit of locker decor instead, still tappable to add a friend */
      g.save(); g.translate(x, y); g.rotate([-.03, .02, 0, -.02, .03][i]);
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowOffsetX = 5; g.shadowOffsetY = 6; g.shadowBlur = 10; g.fillStyle = c; rr(g, -w / 2, -h / 2, w, h, 12); g.fill(); g.shadowColor = 'transparent';
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; rr(g, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 8); g.stroke();
      var q = 130, top = -h / 2 + 14, im = p && photo(p.photo); if (p && !p.photo) wantFace(p); g.fillStyle = '#E7DAF5'; g.fillRect(-q / 2, top, q, q);
      if (im) g.drawImage(im, -q / 2, top, q, q); else if (deco) text(g, ['🪴', '🪩', '📚', '🔮', '☃️'][i], 0, top + q / 2 + 6, { font: 'sans-serif', size: 84, color: '#000', base: 'middle' }); else text(g, p ? initials(p.name) : '+', 0, top + q / 2 + 3, { font: MONO, style: '700', size: p ? 52 : 80, color: '#7B4BA0', base: 'middle' });
      if (p) {
        var n = this.badge(p); g.font = '700 23px ' + MONO; var nw = g.measureText(n).width + 16; g.fillStyle = '#17181C'; g.fillRect(q / 2 - nw, top + q - 32, nw, 32); text(g, n, q / 2 - nw / 2, top + q - 9, { font: MONO, style: '700', size: 23, color: '#fff' });
        text(g, shortName(p.name), 0, h / 2 - 20, { font: HAND, style: '600', size: 34, min: 20, max: w - 22, color: dark ? '#2B1240' : '#fff' });
      } else text(g, deco ? (clean ? ['my plant', 'disco!', 'homework', 'crystal', 'snow day'][i] : 'add a friend') : 'pick one', 0, h / 2 - 20, { font: HAND, style: '600', size: 32, color: dark ? '#2B1240' : '#fff' });
      if (chosen) { g.strokeStyle = '#FFE14D'; g.lineWidth = 6; g.setLineDash([14, 9]); rr(g, -w / 2 - 7, -h / 2 - 7, w + 14, h + 14, 16); g.stroke(); g.setLineDash([]); }
      g.restore();
      if (st.locker.open === 1) tap(x - w / 2 - 8, y - h / 2 - 14, w + 16, h + 20, function () { PAGES.locker.choose(i); });
    },
    choose: function (i) {
      var s = st.locker; s.slot = s.slot === i ? null : i; s.sel = null; s.q = ''; s.tool = 'shelf'; refresh(); this.dock();
    },
    /* on a phone, bring the tray up so it sits right under the locker */
    dock: function () { if (innerWidth <= 820 && Math.abs(gap() - 6) > 8) scrollTo({ top: scrollY + gap() - 6, behavior: 'smooth' }); },
    /* put someone in the chosen frame; if they already have one, the two trade places */
    put: function (id) {
      var s = st.locker, p = this.pool().filter(function (x) { return x.id === id; })[0], had = s.shelf.findIndex(function (x) { return x && x.id === id; }), top = $('names').scrollTop, left = $('names').scrollLeft;
      if (!p || had === s.slot) return;
      if (had >= 0) s.shelf[had] = s.shelf[s.slot];
      s.shelf[s.slot] = p; s.mine = s.touched = true; refresh(); if ($('names')) { $('names').scrollTop = top; $('names').scrollLeft = left; }
    },
    names: function () {
      var s = st.locker, all = this.pool(), q = s.q.trim().replace(/^@/, '').toLowerCase(), self = this;
      var L = q ? all.filter(function (p) { return (p.name.normalize('NFKC') + ' ' + p.handle).toLowerCase().indexOf(q) >= 0; }) : all;
      $('names').innerHTML = L.slice(0, 200).map(function (p) {
        var on = s.shelf.indexOf(p), src = p.photo ? (/^data:/.test(p.photo) ? p.photo : 'https://substackcdn.com/image/fetch/w_88,h_88,c_fill,f_png/' + encodeURIComponent(p.photo)) : '';
        return '<button type="button" data-put="' + esc(p.id) + '" aria-pressed="' + (on === s.slot) + '">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy">' : '<i>' + esc(initials(p.name)) + '</i>') +
          '<span><b>' + esc(shortName(p.name)) + '</b>' + (on >= 0 ? '<small>in frame ' + (on + 1) + '</small>' : '') + '</span><em>' + esc(self.badge(p)) + '</em></button>';
      }).join('') || '<p class="small">' + (all.length ? 'Nobody by that name here. Add them by their @handle below.' : 'Add anyone by their @handle below.') + '</p>';
      onChips($('names'), 'put', function (id) { self.put(id); });
    },
    draw: function (g, clean) {
      var s = st.locker, C = paintOf(s), i;
      g.fillStyle = '#E9DDC4'; g.fillRect(0, 0, W, H); g.fillStyle = C[1]; g.fillRect(0, 26, 34, 1230); g.fillRect(W - 34, 26, 34, 1230); g.fillStyle = '#5C4A3A'; g.fillRect(0, 1262, W, 88);
      g.fillStyle = C[2]; rr(g, 46, 26, W - 92, 1236, 14); g.fill();
      if (s && s.open > 0) {
        g.fillStyle = C[3]; g.fillRect(74, 54, W - 148, 1180);
        var bw = g.createLinearGradient(0, 340, 0, 1230); bw.addColorStop(0, C[2]); bw.addColorStop(.25, C[1]); bw.addColorStop(1, C[1]); g.fillStyle = bw; g.fillRect(92, 330, W - 184, 850);
        /* the shelf: framed photos, each one can be changed */
        for (i = 0; i < 5; i++) this.frame(g, s.shelf[i], i, !clean && s.slot === i, clean);
        g.fillStyle = C[2]; g.fillRect(74, 304, W - 148, 30); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(74, 304, W - 148, 6);
        text(g, s.mine ? 'picked by me' : this.restacked().length ? 'most restacked, ' + YEAR : this.pool().length ? 'my people, ' + YEAR : 'my top shelf, ' + YEAR, W / 2, 329, { font: MONO, style: '700', size: 22, color: inkOn(C[2]) });
        g.fillStyle = C[2]; g.fillRect(74, 1180, W - 148, 54); text(g, shortName(owner().name) + '’s locker, ' + YEAR, W / 2, 1219, { font: MONO, style: '700', size: 32, max: 880, color: inkOn(C[2]) });
        for (i = 0; i < s.items.length; i++) this.item(g, s.items[i], !clean && s.sel === s.items[i]);
        if (!clean && !s.touched && s.open === 1) this.hint(g);
      }
      if (!s || s.open < 1) {
        /* the door, swinging on its left hinge */
        var k = s ? Math.cos(s.open * Math.PI / 2) : 1;
        g.save(); g.translate(60, 0); g.scale(k, 1);
        var dg = g.createLinearGradient(0, 0, 960, 0); dg.addColorStop(0, C[2]); dg.addColorStop(.12, C[1]); dg.addColorStop(.9, C[1]); dg.addColorStop(1, C[2]); g.fillStyle = dg; rr(g, 0, 40, 960, 1208, 12); g.fill(); g.strokeStyle = C[3]; g.lineWidth = 5; g.stroke();
        g.fillStyle = C[3]; for (i = 0; i < 5; i++) { rr(g, 290, 104 + i * 34, 380, 15, 7); g.fill(); rr(g, 290, 1064 + i * 34, 380, 15, 7); g.fill(); }
        g.fillStyle = '#F4EFE2'; rr(g, 380, 316, 200, 84, 10); g.fill(); text(g, String(YEAR), 480, 376, { font: MONO, style: '700', size: 58, color: '#2B1240' });
        g.save(); g.translate(480, 560); g.rotate(-.04); g.fillStyle = '#FFFDF6'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowOffsetY = 6; g.fillRect(-300, -72, 600, 144); g.shadowColor = 'transparent'; text(g, s ? shortName(owner().name) : 'Whose locker?', 0, 30, { font: TAG, size: 88, max: 540, color: '#D8344F' }); g.restore();
        g.fillStyle = '#C9CFD8'; rr(g, 806, 640, 62, 240, 18); g.fill(); g.fillStyle = '#8D96A3'; rr(g, 822, 664, 30, 150, 12); g.fill();
        g.save(); g.translate(690, 770); g.rotate(s ? s.open * 5 : 0); g.beginPath(); g.arc(0, 0, 92, 0, 7); g.fillStyle = '#23262D'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#C9CFD8'; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 4; for (i = 0; i < 40; i++) { var a = i / 20 * Math.PI, q = i % 5 ? 76 : 64; g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a) * 85, Math.sin(a) * 85); g.stroke(); } g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fillStyle = '#C9CFD8'; g.fill(); g.restore();
        if (s) text(g, 'tap to open', 300, 790, { font: HAND, style: '600', size: 62, color: inkOn(C[1]) });
        g.restore();
        if (!s) tap(0, 0, W, H, function () { $('handle').focus(); });
        else if (!s.open) tap(0, 0, W, H, function () { PAGES.locker.swing(1); });
      }
      credit(g, '#F1E3C6');
    },
    swing: function (to) {
      var s = st.locker, from = s.open, t0 = performance.now(); s.sel = s.slot = null; s.to = to;      /* `to` survives if more notes arrive mid-swing */
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) { s.open = to; return refresh(); }
      (function step(t) { var k = Math.max(0, Math.min(1, (t - t0) / 800)); s.open = from + (to - from) * k * k * (3 - 2 * k); if (k < 1 && cur === 'locker' && st.locker === s) { redraw(); requestAnimationFrame(step); } else { s.open = to; if (cur === 'locker') refresh(); } })(t0);
    },
    /* topmost thing under the finger */
    under: function (x, y) {
      var s = st.locker; if (!s || s.open < 1) return null;
      for (var i = s.items.length - 1; i >= 0; i--) { var it = s.items[i], z = this.size(it), dx = x - it.x, dy = y - it.y, c = Math.cos(-it.r), n = Math.sin(-it.r); if (Math.abs(dx * c - dy * n) < z.w / 2 + 8 && Math.abs(dx * n + dy * c) < z.h / 2 + 8) return it; }
      return null;
    },
    grab: function (it) { var s = st.locker; s.items.splice(s.items.indexOf(it), 1); s.items.push(it); s.sel = it; s.slot = null; s.tool = 'edit'; s.touched = true; redraw(); },
    name: function (it) { return it.k === 'photo' ? 'Your photo' : it.k === 'note' ? 'Your note' : it.k === 'pal' ? shortName(it.p.name) : it.t; },
    add: function (it) { var s = st.locker; it.look = Math.floor(Math.random() * 24); s.items.push(it); this.arrange(it); s.sel = it; s.slot = null; s.touched = true;
      var row = document.querySelector('.tray .chips'), left = row ? row.scrollLeft : 0; refresh(); row = document.querySelector('.tray .chips'); if (row) row.scrollLeft = left; },
    panel: function (el) {
      var s = st.locker, self = this, it = s.sel, has = function (k, v) { return s.items.some(function (x) { return x.k === k && (k === 'pal' ? x.p.id === v : x.t === v); }); };
      if (s.open < 1) { el.innerHTML = '<div class="box"><button class="btn" id="swing" type="button">Open the locker and decorate it ✨</button></div><div class="box"><h3>Paint</h3>' + paints() + '</div>' + ABOUT; on('swing', function () { self.swing(1); }); return onPaint(); }
      function paints() { return chips(Object.keys(PAINT).map(function (k) { return [k, PAINT[k][0]]; }), s.paint, 'paint')
        .replace(/<\/div>$/, '<label class="anycolor' + (s.paint === 'own' ? ' on' : '') + '"><input type="color" id="anycolor" value="' + s.color + '">Any color</label></div>'); }
      function onPaint() {
        if (!$('anycolor')) return;
        onChips(el, 'paint', function (k) { s.paint = k; refresh(); });
        /* repaint while they choose, but leave the panel alone: rebuilding it would close the picker */
        var own = $('anycolor');
        own.oninput = own.onchange = function () {
          s.color = own.value; s.paint = 'own'; redraw();
          own.parentNode.classList.add('on'); el.querySelectorAll('[data-paint]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        };
        own.onclick = function () { if (s.paint !== 'own') own.onchange(); };
      }
      var words = topWords(me).filter(function (w) { return !has('word', w); }).slice(0, 10), pals = me.list.filter(function (p) { return !has('pal', p.id); }).slice(0, 8);
      var all = this.pool(), rs = this.restacked().length, fp = s.slot != null && s.shelf[s.slot], shelf = '';
      shelf = s.slot == null
        ? '<p>Tap a frame to choose who goes in it.</p><div class="row">' + chips([0, 1, 2, 3, 4].map(function (i) { return [i, s.shelf[i] ? shortName(s.shelf[i].name) : 'Add a friend']; }), null, 'slot') + '</div>' + (rs ? '' : '<p class="small">' + (all.length ? 'Nobody was restacked in the notes read, so the shelf shows the people they quoted or mentioned.' : 'Nobody was restacked, quoted or mentioned in the notes read, so the shelf is decorated instead. Tap a frame to add a friend.') + '</p>') + (s.mine ? '<div class="row"><button class="btn ghost" id="top5" type="button">Back to the start</button></div>' : '')
        : '<h3>Frame ' + (s.slot + 1) + (fp ? ': ' + esc(shortName(fp.name)) : '') + '</h3>' + (fp && fp.sample ? '<p class="quote">' + esc(fp.sample.text) + '</p>' : '') +
          (all.length ? '<label for="find" style="margin-top:12px">Pick from ' + plural(all.length, 'person', 'people') + (rs ? ' they restacked' : ' they quoted, mentioned or added') + '</label><input class="txt" id="find" placeholder="search a name" autocapitalize="off" spellcheck="false" value="' + esc(s.q) + '"><div id="names" class="names"></div>' : '') +
          '<form class="row" id="addform"><input class="txt" id="addh" maxlength="80" placeholder="add a friend by @handle" aria-label="Add a friend by their Substack handle" autocapitalize="off" spellcheck="false" style="flex:1 1 150px;width:auto"><button class="btn ghost" type="submit">Add</button></form><p class="small" id="addmsg" hidden></p><div class="row"><button class="btn ghost" id="doneslot" type="button">Done</button></div>';
      /* one tray with a few drawers, so the choices fit beside the locker without scrolling */
      var tray = {
        shelf: shelf,
        words: (words.length ? chips(words.map(function (w) { return [w, w]; }), null, 'w') : '') + '<form class="row" id="ownform"><input class="txt" id="own" maxlength="18" placeholder="your own word or emoji" aria-label="Your own sticker" style="flex:1 1 150px;width:auto"><button class="btn ghost" type="submit">Stick it on</button></form>',
        pals: pals.length ? chips(pals.map(function (p) { return [p.id, shortName(p.name)]; }), null, 'f') : (me.list.length ? '<p>Everyone is already up on the locker.</p>' : '<p>No restacks, quotes or mentions of other people turned up in the notes read, so there are no friend magnets yet.</p>'),
        paint: paints(),
        edit: it ? '<h3>' + esc(this.name(it)) + '</h3><div class="chips"><button type="button" data-do="big">Bigger</button><button type="button" data-do="small">Smaller</button><button type="button" data-do="left">Tilt left</button><button type="button" data-do="right">Tilt right</button>' + (it.k === 'word' ? '<button type="button" data-do="look">New style</button>' : '') + '<button type="button" data-do="off">Take it down</button></div>'
          : '<p>Drag anything on the locker. Tap it to resize it, tilt it or take it down.</p>'
      };
      el.innerHTML = '<div class="box tray">' + (s.touched ? '' : '<p class="play"><b>✋ Play with it!</b> Drag anything on the locker, then try the drawers below.</p>') + '<div class="drawers" role="group" aria-label="Decorate the locker">' + [['shelf', 'Shelf'], ['words', 'Words'], ['pals', 'Friends'], ['paint', 'Paint'], ['edit', 'Edit']].map(function (x) { return '<button type="button" data-tool="' + x[0] + '" aria-pressed="' + (s.tool === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + tray[s.tool] + '</div>' +
        '<div class="row under"><button class="btn ghost" id="shuffle" type="button">🔀 Rearrange everything</button><button class="btn ghost" id="shut" type="button">Close the door</button></div>' + ABOUT;
      onChips(el, 'tool', function (t) { s.tool = t; s.slot = null; if (t !== 'edit') s.sel = null; refresh(); self.dock(); el.querySelector('[data-tool=' + t + ']').focus({ preventScroll: true }); });
      onPaint();
      onChips(el, 'slot', function (i) { self.choose(+i); });
      on('top5', function () { s.shelf = all.slice(0, 5); s.mine = false; refresh(); });
      on('doneslot', function () { s.slot = null; refresh(); });
      on('addform', async function (e) {
        e.preventDefault(); var v = $('addh').value.trim(), slot = s.slot, msg = $('addmsg'); if (!v || slot == null) return;
        msg.hidden = false; msg.textContent = 'Looking up ' + v + '…';
        try {
          var pr = await findProfile(v), id = String(pr.id);
          if (id === String(me.profile.id)) { msg.textContent = 'That’s you! Pick a friend instead.'; return; }
          var p = self.pool().filter(function (x) { return x.id === id; })[0];
          if (p && !p.photo) p.photo = safeImg(pr.photo_url) || '';
          if (p && !p.handle && /^[\w.-]{1,64}$/.test(pr.handle || '')) p.handle = pr.handle;
          if (!p) { p = { id: id, name: String(pr.name || pr.handle || 'a friend').slice(0, 120), handle: /^[\w.-]{1,64}$/.test(pr.handle || '') ? pr.handle : '', photo: safeImg(pr.photo_url) || '', restacks: 0, quotes: 0, mentions: 0, recent: 0, added: true }; (s.extra = s.extra || []).push(p); }
          if (st.locker !== s || s.slot !== slot) return;
          self.put(id);
        } catch (err) { if (st.locker === s && $('addmsg')) $('addmsg').textContent = err.notFound ? 'Couldn’t find “' + v + '” on Substack.' : 'Substack didn’t answer. Try again in a moment.'; }
      }, 'onsubmit');
      if ($('names')) { this.names(); on('find', function (e) { s.q = e.target.value; self.names(); }, 'oninput'); }
      onChips(el, 'do', function (d) {
        s.touched = true;
        if (d === 'big' || d === 'small') it.s = Math.max(.5, Math.min(2.2, (it.s || 1) * (d === 'big' ? 1.2 : 1 / 1.2)));
        else if (d === 'left' || d === 'right') it.r += d === 'left' ? -.12 : .12;
        else if (d === 'look') it.look++;
        else { s.items.splice(s.items.indexOf(it), 1); s.sel = null; return refresh(); }
        redraw();
      });
      onChips(el, 'w', function (w) { self.add({ k: 'word', t: w }); });
      onChips(el, 'f', function (id) { self.add({ k: 'pal', p: me.list.filter(function (p) { return p.id === id; })[0] }); });
      on('ownform', function (e) { e.preventDefault(); var v = $('own').value.trim(); if (v) self.add({ k: /^\p{Extended_Pictographic}/u.test(v) && !/[\p{L}\p{N}]/u.test(v) && (v.match(EMOJI) || []).length === 1 ? 'emoji' : 'word', t: v }); }, 'onsubmit');
      on('shuffle', function () { s.take++; s.sel = s.slot = null; s.touched = true; self.arrange(); refresh(); });
      on('shut', function () { self.swing(0); });
    },
    /* written so it reads right whoever copies it: the owner, or a friend sharing their locker */
    caption: function () {
      var s = st.locker, pals = s.items.filter(function (i) { return i.k === 'pal'; }).map(function (i) { return at(i.p); }), top = s.shelf.filter(Boolean).map(at), who = shortName(owner().name);
      return who + '’s Substack locker 🔐' + (top.length ? '\nTop shelf: ' + top.join(', ') : '') + (pals.length ? '\nMagnets: ' + pals.join(', ') : '') +
        '\n\nSee it: ' + SITE + '?p=locker' + (me ? '&u=' + encodeURIComponent(me.profile.handle) : '') + '\nMake yours: ' + SITE + '?p=locker';
    }
  };
  (function () {      /* dragging things around the locker */
    var it = null, off = null, L = PAGES.locker;
    function X(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
    /* a finger on a sticker moves the sticker; a finger on bare wall still scrolls the page */
    cv.addEventListener('touchstart', function (e) { if (cur === 'locker' && e.touches.length === 1) { var q = X(e.touches[0]); if (L.under(q.x, q.y)) e.preventDefault(); } }, { passive: false });
    cv.addEventListener('pointerdown', function (e) {
      if (cur !== 'locker' || !st.locker || st.locker.open < 1) return;
      var q = X(e); it = L.under(q.x, q.y);
      if (it) { off = { x: it.x - q.x, y: it.y - q.y }; L.grab(it); cv.setPointerCapture(e.pointerId); } else if (st.locker.sel) { st.locker.sel = null; refresh(); }
    });
    cv.addEventListener('pointermove', function (e) { if (!it) return; var q = X(e); it.x = Math.max(80, Math.min(W - 80, q.x + off.x)); it.y = Math.max(110, Math.min(1190, q.y + off.y)); redraw(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { if (it) { it = null; refresh(); } }); });
  })();

  /* ═════════════ 7. TIME CAPSULE ═════════════
     No server keeps the letter: it is packed into the link itself, after the #,
     which browsers don't send anywhere. The page won't open it before the date. */
  var OPENS = new Date(YEAR + 1, 11, 1);
  function pack(o) { var b = new TextEncoder().encode(JSON.stringify(o)), s = ''; b.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unpack(s) {
    try {
      var o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); })));
      return o && typeof o.t === 'string' && +o.y >= 2020 && +o.y < 2100 ? { t: o.t.slice(0, 600), n: String(o.n || '').slice(0, 60), y: +o.y, f: Array.isArray(o.f) ? o.f.slice(0, 3).map(function (x) { return String(x).slice(0, 70); }) : [] } : null;
    } catch (e) { return null; }
  }
  PAGES.capsule = {
    tab: 'Time Capsule', title: 'Time Capsule', needsBook: false,
    blurb: 'Write to your next-December self and bury it. The letter stays sealed until December 1, ' + (YEAR + 1) + '.',
    init: function () { var old = st.capsule; if (old && (old.t || old.n || old.sealed)) return; st.capsule = { t: '', n: '', sealed: null, open: false, dig: 1 }; },
    facts: function () {
      if (!me) return [];
      var A = analyze(me), f = [me.est ? 'about ' + fmt(me.est.notes) + ' notes written' : plural(A.n, 'note') + (me.partial ? ' read so far' : ' written')];
      if (me.list[0]) f.push('best friend: ' + shortName(me.list[0].name));
      if (A.emojiTop[0]) f.push('favorite emoji: ' + A.emojiTop[0]); return f;
    },
    /* who signs it: what they typed, or the name on the book */
    signed: function () { return st.capsule.n.trim() || (me ? shortName(me.profile.name) : ''); },
    opens: function () { var s = st.capsule.sealed; return s ? new Date(s.y + 1, 11, 1) : OPENS; },
    draw: function (g) {
      var s = st.capsule, L = s.sealed, open = L && s.open, gy = 560, i;
      var sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, open ? '#F2855E' : '#101B4D'); sky.addColorStop(1, open ? '#FFD793' : '#3E4FA0'); g.fillStyle = sky; g.fillRect(0, 0, W, gy);
      var r = seeded('stars'); if (!open) { g.fillStyle = '#fff'; for (i = 0; i < 90; i++) { g.globalAlpha = .3 + r() * .7; g.beginPath(); g.arc(r() * W, r() * 420, 1 + r() * 2.6, 0, 7); g.fill(); } g.globalAlpha = 1; }
      text(g, 'Time Capsule', W / 2, 142, { font: TAG, size: 112, color: '#FFF6E2', shadow: open ? '#A33A2A' : '#0A1030' });
      text(g, open ? 'opened December ' + (L.y + 1) : 'do not open until December 1, ' + ((L ? L.y : YEAR) + 1), W / 2, 240, { font: MONO, style: '700', size: 32, color: '#FFE3A6' });
      g.fillStyle = '#5B3A24'; g.fillRect(0, gy, W, H - gy); g.fillStyle = '#EAF4FF'; g.beginPath(); g.moveTo(0, gy + 26); for (i = 0; i <= 12; i++) g.quadraticCurveTo((i - .5) * 90, gy - 22 - (i % 3) * 8, i * 90, gy + 14); g.lineTo(W, gy + 44); g.lineTo(0, gy + 44); g.fill();
      r = seeded('dirt'); for (i = 0; i < 80; i++) { g.fillStyle = i % 3 ? 'rgba(30,14,4,.35)' : 'rgba(235,190,130,.35)'; g.beginPath(); g.ellipse(r() * W, gy + 70 + r() * 640, 5 + r() * 16, 4 + r() * 9, r() * 3, 0, 7); g.fill(); }
      if (open || !L) {
        /* the letter */
        var py = open ? 300 : 290, ph = 900;
        g.save(); g.translate(W / 2, py + ph / 2); g.rotate(-.018); g.translate(-W / 2, -(py + ph / 2)); g.shadowColor = 'rgba(10,0,0,.5)'; g.shadowOffsetY = 12; g.shadowBlur = 26; g.fillStyle = '#FFFBEF'; rr(g, 130, py, W - 260, ph, 10); g.fill(); g.shadowColor = 'transparent';
        g.strokeStyle = 'rgba(62,99,221,.22)'; g.lineWidth = 2; for (i = py + 130; i < py + ph - 30; i += 58) { g.beginPath(); g.moveTo(160, i); g.lineTo(W - 160, i); g.stroke(); }
        text(g, 'Dear ' + ((L ? L.y : YEAR) + 1) + ' me,', 180, py + 88, { font: HAND, style: '600', size: 60, color: '#24408E', align: 'left' });
        para(g, (L ? L.t : s.t) || 'What do you hope is true by next December?', 180, py + 170, { font: HAND, style: '600', size: 50, max: W - 360, lines: 10, min: 30, color: (L ? L.t : s.t) ? '#1E2A55' : 'rgba(30,42,85,.4)', align: 'left', lead: 1.14 });
        text(g, L ? L.n : this.signed() || 'you', W - 180, py + ph - 60, { font: SIGN, size: 42, min: 20, max: 700, color: '#C8203F', align: 'right' }); g.restore();
        if (!L) { tap(130, py, W - 260, ph - 150, function () { $('letter').focus(); }); tap(130, py + ph - 150, W - 260, 150, function () { $('sign').focus(); }); }
      } else {
        /* the buried capsule, sinking as it is sealed */
        var cy = 880 - (1 - s.dig) * 520;
        g.save(); g.translate(W / 2, cy); g.rotate(-.13); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowOffsetY = 14; g.shadowBlur = 26;
        var m = g.createLinearGradient(0, -120, 0, 130); m.addColorStop(0, '#F4F7FA'); m.addColorStop(.4, '#A9B6C4'); m.addColorStop(1, '#53606F'); g.fillStyle = m; rr(g, -340, -120, 680, 240, 118); g.fill(); g.shadowColor = 'transparent';
        g.fillStyle = '#D8344F'; g.fillRect(-190, -120, 26, 240); g.fillRect(164, -120, 26, 240); g.fillStyle = '#FFFBEF'; rr(g, -146, -72, 292, 144, 8); g.fill();
        text(g, L.n || 'Top secret', 0, -14, { font: HAND, style: '600', size: 48, max: 264, color: '#24408E' }); text(g, L.y + ' to ' + (L.y + 1), 0, 38, { font: MONO, style: '700', size: 30, color: '#C8203F' }); g.restore();
        var days = Math.max(0, Math.ceil((this.opens() - Date.now()) / 864e5));
        text(g, plural(days, 'day') + ' to go', W / 2, 1160, { font: TAG, size: 92, color: '#FFE3A6', shadow: '#2A1507' });
      }
      var f = L ? L.f : this.facts(); if (f.length && (open || !L)) text(g, f.join(' · '), W / 2, 1258, { font: MONO, size: 26, max: 980, color: '#FFE3A6' });
      credit(g, '#E9CFAE');
    },
    panel: function (el) {
      var s = st.capsule, self = this, L = s.sealed;
      if (!L) {
        el.innerHTML = '<div class="box"><label for="letter">Dear ' + (YEAR + 1) + ' me,</label><textarea id="letter" rows="6" maxlength="420" placeholder="By next December I hope…">' + esc(s.t) + '</textarea><label for="sign" style="margin-top:14px">Signed,</label><input class="txt" id="sign" maxlength="40" autocomplete="off" placeholder="' + esc(this.signed() || 'your name') + '" value="' + esc(s.n) + '"><div class="row"><button class="btn" id="seal" type="button">Seal and bury it</button></div></div>' +
          '<div class="box"><h3>Stuck? Start with one of these</h3>' + chips([['By next December I will finally have ', 'By next December…'], ['Please tell me you stopped ', 'Please stop…'], ['The person I want to thank this year is ', 'Thank you to…'], ['My wildest guess about you: ', 'A wild guess']], null, 'line') + '</div>';
        on('letter', function (e) { s.t = e.target.value; redraw(); }, 'oninput');
        on('sign', function (e) { s.n = e.target.value; redraw(); }, 'oninput');
        onChips(el, 'line', function (t) { s.t = (s.t ? s.t.trimEnd() + ' ' : '') + t; refresh(); $('letter').focus(); });
        on('seal', function () { if (!s.t.trim()) { $('letter').focus(); return toast('<p>Write a line first. Future you will want something to read.</p>'); } s.sealed = { t: s.t.trim(), n: self.signed(), y: YEAR, f: self.facts() }; s.open = false; s.dig = 0; panel(); self.bury(); });
        return;
      }
      var due = Date.now() >= this.opens();
      el.innerHTML = '<div class="box"><h3>' + (s.open ? 'A letter from ' + L.y : due ? 'It’s time' : 'Sealed and buried') + '</h3>' +
        (s.open ? '<p class="quote">' + esc(L.t) + '</p>' : due ? '<p>This capsule can be opened now.</p>' : '<p>Keep this link. It’s the only copy of the letter, and it opens here on December 1, ' + (L.y + 1) + '.</p>') +
        '<div class="row">' + (due && !s.open ? '<button class="btn" id="dig" type="button">Dig it up</button>' : '') + (!due ? '<button class="btn" id="clink" type="button">Copy my capsule link</button><button class="btn ghost" id="ics" type="button">Calendar reminder</button>' : '') + '</div>' +
        (!due ? '<p class="small">Anyone you give the link to can open it in December too. It’s sealed on the honor system, not encrypted.</p>' : '') + '</div>' +
        '<div class="box"><h3>For testing</h3><div class="row"><button class="btn ghost" id="peek" type="button">' + (s.open ? 'Bury it again' : 'Pretend it’s December ' + (L.y + 1)) + '</button><button class="btn ghost" id="anew" type="button">Write a new one</button></div></div>';
      var url = SITE + '?p=capsule#c=' + pack(L);
      on('dig', function () { s.open = true; flash(); refresh(); }); on('peek', function () { s.open = !s.open; flash(); refresh(); });
      on('anew', function () { st.capsule = { t: '', n: s.n, sealed: null, open: false, dig: 1 }; refresh(); });
      on('clink', function () { copy(url); });
      on('ics', function () {
        var d = (L.y + 1) + '1201', ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Magick Mica//Time Capsule//EN', 'BEGIN:VEVENT', 'UID:capsule-' + Date.now() + '@magickmica', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + d, 'SUMMARY:Open my time capsule', 'DESCRIPTION:' + url, 'URL:' + url, 'END:VEVENT', 'END:VCALENDAR'];
        ics = ics.map(function (l) { return l.replace(/(.{70})(?=.)/g, '$1\r\n '); }).join('\r\n') + '\r\n';
        saveBlob(new Blob([ics], { type: 'text/calendar' }), 'time-capsule.ics').then(function () { toast('<p>Reminder saved. Open the file to add it to your calendar.</p>'); }, function () { toast('<p>The reminder didn’t save here. Copy the link instead.</p>'); });
      });
    },
    bury: function () {
      var s = st.capsule, t0 = performance.now();
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) { s.dig = 1; return redraw(); }
      (function step(t) { var k = Math.max(0, Math.min(1, (t - t0) / 1100)); s.dig = 1 - Math.pow(1 - k, 3); redraw(); if (k < 1 && cur === 'capsule') requestAnimationFrame(step); else s.dig = 1; })(t0);
    },
    caption: function () { return 'I just buried a time capsule for ' + (YEAR + 1) + ' me. It opens next December. Bury yours: ' + SITE + '?p=capsule'; }
  };

  /* ───────────── tabs, form, start ───────────── */
  var ORDER = ['locker', 'super', 'lunch', 'report', 'pass', 'neck', 'capsule'];
  /* the button by the handle says what it will do on the page they are looking at */
  var GO = { locker: 'Open my locker', super: 'Show my superlatives', lunch: 'Show my lunch table', report: 'Show my report card', pass: 'Write my hall pass', neck: 'Make my necklace', capsule: 'Add my year' };
  function open(id, quiet) {
    cur = ORDER.indexOf(id) >= 0 ? id : ORDER[0];
    $('go').textContent = GO[cur] + ' ✦';
    $('tabs').querySelectorAll('button').forEach(function (b) {
      var is = b.dataset.p === cur; b.setAttribute('aria-pressed', is);
      if (is) $('tabs').scrollTo({ left: b.offsetLeft - ($('tabs').clientWidth - b.offsetWidth) / 2, behavior: 'auto' });      /* no slide: a second tap would land on a moving menu */
    });
    if (!DEMO) try { var q = new URLSearchParams(location.search); q.set('p', cur); history.replaceState(null, '', '?' + q); } catch (e) {}
    refresh();
    /* the menu follows them down the page: switching from down there has to bring the new page into view */
    if (!quiet && gap() < 0) scrollTo(0, Math.max(0, scrollY + gap() - 16));
  }
  $('tabs').innerHTML = ORDER.map(function (k) { return '<button type="button" data-p="' + k + '">' + PAGES[k].tab + '</button>'; }).join('');
  $('tabs').onclick = function (e) { var b = e.target.closest('button'); if (b) open(b.dataset.p); };

  function say(t, err) { $('status').textContent = t; $('status').className = err ? 'err' : ''; }
  function meter(p) { $('meter').hidden = p == null; if (p != null) $('meter').firstChild.style.width = Math.max(3, Math.min(100, p)) + '%'; }
  function failText(e, h) {
    if (e.demo) return 'This private preview only carries @' + Object.keys(DEMO.books).join(' and @') + '. Any handle will work once the page is on your site.';
    if (e.notFound) return 'Couldn’t find “' + h + '.” Check the part after the @ on their Substack profile.';
    return e.busy ? 'Substack is asking everyone to slow down. Try again in a few minutes.' : 'Substack didn’t answer. Try again in a minute.';
  }
  function useBook(b) { me = b; ORDER.forEach(function (k) { PAGES[k].init(); }); refresh(); }
  /* someone only @-mentioned comes with a name and nothing else, so look up the face (and handle) of
     the people near the top from the first page of their own feed */
  /* faces found are kept on this device for a week, so nobody is looked up twice */
  var FACES = 'yb-faces', faces = (function () { try { var o = JSON.parse(localStorage.getItem(FACES) || '{}'), now = Date.now(), k; for (k in o) if (!o[k] || now - o[k].t > 7 * 864e5) delete o[k]; return o; } catch (e) { return {}; } })(), faceQ = Promise.resolve();
  function keepFaces() { try { var ks = Object.keys(faces).filter(function (k) { return faces[k] && faces[k].t; }); if (ks.length > 400) ks.sort(function (a, b) { return faces[a].t - faces[b].t; }).slice(0, ks.length - 400).forEach(function (k) { delete faces[k]; }); var o = {}; ks.forEach(function (k) { if (faces[k]) o[k] = faces[k]; }); localStorage.setItem(FACES, JSON.stringify(o)); } catch (e) {} }
  /* called while drawing anyone without a face: look them up once, then draw again */
  function wantFace(p) {
    if (!p || p.photo || DEMO || busy || !/^\d+$/.test(String(p.id)) || String(p.id) === String(me && me.profile.id)) return;
    var got = faces[p.id];
    if (got === 1) return;      /* already on its way */
    if (got) { if (got.photo) p.photo = got.photo; if (!p.handle && got.handle) p.handle = got.handle; return; }
    faces[p.id] = 1;
    faceQ = faceQ.then(function () { return feedPage(p.id, null); }).then(function (d) {      /* one at a time, so Substack isn't rushed */
      var c = (d.items || []).map(function (it) { return it.comment; }).filter(function (c) { return c && String(c.user_id) === String(p.id); })[0], f = {};
      if (!c) (d.items || []).some(function (it) { return (c = ((it.post || {}).publishedBylines || []).filter(function (b) { return String(b.id) === String(p.id); })[0]); });
      if (c) f = { photo: safeImg(c.photo_url) || '', handle: /^[\w.-]{1,64}$/.test(c.handle || '') ? c.handle : '' };
      f.t = Date.now(); faces[p.id] = f; keepFaces();
      if (f.photo) p.photo = f.photo;
      if (!p.handle && f.handle) p.handle = f.handle;
      if (f.photo) redraw();
      return sleep(150);
    }).catch(function () { faces[p.id] = {}; });
  }
  /* what pressing the button promised: the picture in view, and the locker open */
  function present(landed) {
    if (gap() > innerHeight * .35 || gap() < 0 && !landed) scrollTo(0, Math.max(0, scrollY + gap() - 16));
    if (cur === 'locker' && st.locker && !st.locker.to) PAGES.locker.swing(1);
  }
  var busy = false;
  function minutes(ms) { var m = Math.round(ms / 6e4); return m < 1 ? 'under a minute' : 'about ' + plural(m, 'minute'); }
  /* every: read each page of a very busy year instead of dipping into it */
  async function run(input, every) {
    input = String(input || '').trim(); if (busy) return;
    if (!input) { $('handle').focus(); return say('Type your Substack handle first.', true); }
    if (!every && me && (!me.partial || me.est) && cleanHandle(input).handle === me.profile.handle.toLowerCase()) {
      $('handle').blur();
      if (me.est) say('Already open! It’s a big year, so these pages use ' + fmt(me.notes.length) + ' notes from every season instead of all ' + fmt(me.est.notes) + '.' + ($('all').hidden ? '' : ' Tap “Read every note” to read the whole year.') + ($('more').hidden ? '' : ' Tap “Scan more notes” to look deeper.'));
      return present();
    }      /* already read */
    busy = true; stopRequested = false; $('go').disabled = true; $('all').hidden = true; $('more').hidden = true; meter(3); say('Looking up ' + input + '…');
    var drawn = every, shown = every;
    function show(b) { useBook(b); if (!shown) { shown = true; $('handle').blur(); present(true); } }
    try {
      var b = await loadBook(input, function (rd, at) {
        var gone = at.t0 ? Date.now() - at.t0 : 0;
        meter(at.f * 100); $('early').hidden = at.page < 3;
        say(at.spots ? 'Looking around ' + YEAR + ': ' + pct(Math.min(1, at.f)) + '…' : 'Reading ' + YEAR + ': ' + pct(Math.min(1, at.f)) + (at.every && at.f > .1 ? ', ' + minutes(gone * (1 - at.f) / at.f) + ' left' : '…'));
        if (!drawn && (at.spots >= 8 || at.every && at.page > 7)) { var snap = rd.book(true); if (snap.notes.length) { drawn = true; show(snap); } }      /* something to look at while the rest loads */
      }, every);
      if (!b.notes.length && !b.list.length) { say('No public notes from ' + YEAR + ' for that handle yet.', true); return; }
      say(b.note || (b.est ? (b.deep ? 'Deeper scan done! About ' + fmt(b.est.notes) + ' notes this year, and these pages now use ' + fmt(b.notes.length) + ' of them from every season.' : 'What a year! About ' + fmt(b.est.notes) + ' notes. To keep this quick, these pages use ' + fmt(b.notes.length) + ' of them from every season, so a “+” means there are probably more.') : b.partial ? 'Made from the ' + fmt(b.notes.length) + ' notes read so far.' : 'All ' + fmt(b.notes.length) + ' notes from ' + YEAR + ' are in.'));
      meter(null); show(b); redraw();
      if (b.est && !b.deep) { $('more').textContent = 'Scan more notes (' + minutes((4 + SPOTS * 6) * (b.pace || 300)) + ')'; $('more').hidden = false; $('more').onclick = function () { run(b.profile.handle, 'deep'); }; }
      if (b.pages && b.pages < MAX_PAGES * .9) { $('all').textContent = 'Read every note (' + minutes(b.pages * b.pace) + ')'; $('all').hidden = false; $('all').onclick = function () { run(b.profile.handle, true); }; }
      if (!DEMO) try { var q = new URLSearchParams(location.search); q.set('u', b.profile.handle); history.replaceState(null, '', '?' + q + location.hash); } catch (e) {}
    } catch (e) {
      if (window.console && !e.demo && !e.notFound) console.error(e);
      say(failText(e, input), true);
    } finally { busy = false; $('go').disabled = false; $('early').hidden = true; meter(null); }
  }
  $('dial').addEventListener('submit', function (e) { e.preventDefault(); run($('handle').value); });
  $('early').onclick = function () { stopRequested = true; say('Wrapping up…'); };

  ORDER.forEach(function (k) { if (!PAGES[k].needsBook) PAGES[k].init(); });
  var sealed = /^#c=([\w-]+)$/.exec(location.hash), letter = sealed && unpack(sealed[1]);
  if (letter) { st.capsule = { t: '', n: '', sealed: letter, open: false, dig: 1 }; }
  open(letter ? 'capsule' : Q.get('p') || ORDER[0], true);
  if (document.fonts) Promise.all(['60px ' + TAG, '700 20px ' + MONO, '400 20px ' + MONO, '600 40px ' + HAND, '40px ' + SIGN, '40px ' + MARK].map(function (f) { return document.fonts.load(f); })).then(redraw, redraw);
  var first = Q.get('u') || (DEMO && DEMO.first);
  if (first) { $('handle').value = first; run(first); }
})();

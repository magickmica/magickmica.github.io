/* SUBSTACK WRAPPED — the shared Substack reader.
   Used by wrapped.html and magick-year.html: finds a profile, reads a
   year of public notes and posts through a relay, remembers it for an
   hour, and adds it all up.

   MMWrapped.load(input, { say(msg), meter(pct) }) -> { profile, N, P, s }
   Errors carry .notFound (no such handle) or .net (no route answered). */
(function () {
  'use strict';
  /* ── how we reach Substack ─────────────────────────────────
     Substack's public JSON doesn't allow other websites to read
     it straight from the browser (CORS), so requests go through
     a small relay. WORKER is Magick Mica's own Cloudflare Worker
     (tools/wrapped-proxy/); until it's set, the page falls back
     to free public relays, which are slower and sometimes busy.
     The first relay that answers is remembered for the visit. */
  var WORKER = 'https://wrapped-relay.magickmica.workers.dev';
  var RELAYS = [
    /* slim=1 asks the relay to send back only the fields this page uses: much less to download */
    WORKER && { name: 'magick relay', wrap: function (u) { return WORKER.replace(/\/$/, '') + '/?url=' + encodeURIComponent(u) + (/\/reader\/feed\//.test(u) ? '&slim=1' : ''); } },
    { name: 'direct', wrap: function (u) { return u; } },
    { name: 'allorigins', wrap: function (u) { return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); } },
    { name: 'codetabs', wrap: function (u) { return 'https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(u); } },
    /* allorigins' other door: the page comes back wrapped as {contents: "..."} */
    { name: 'allorigins-get', wrap: function (u) { return 'https://api.allorigins.win/get?url=' + encodeURIComponent(u); }, unwrap: function (j) { return JSON.parse(j.contents); } },
    { name: 'corsproxy', wrap: function (u) { return 'https://corsproxy.io/?url=' + encodeURIComponent(u); } }
  ].filter(Boolean);
  var relayIdx = 0, relayFails = {}, relayNotes = {};

  var YEAR = (function () {
    var q = +new URLSearchParams(location.search).get('year');
    var now = new Date();
    /* early January still means "last year" */
    var def = now.getMonth() === 0 && now.getDate() < 15 ? now.getFullYear() - 1 : now.getFullYear();
    return q >= 2020 && q <= now.getFullYear() ? q : def;
  })();
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var DAYS = ['Sundays','Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays'];
  var MAX_NOTE_PAGES = 300, PAUSE = 150;


  var hooks = { say: function () {}, meter: function () {}, progress: function () {} };
  function say(m, e) { hooks.say(m, e); }
  function meter(p) { hooks.meter(p); }
  /* running totals for the live loading screen */
  var live = {};
  function tell(patch) { for (var k in patch) live[k] = patch[k]; try { hooks.progress(live); } catch (e) {} }
  /* Magick Mica's own relay caches and doesn't mind speed; the shared
     public relays get a short breather between requests. */
  function pause() { var r = RELAYS[relayIdx]; return sleep(r && r.name === 'magick relay' ? 0 : PAUSE); }
  /* Run tasks a few at a time. */
  async function pool(items, n, fn) {
    var i = 0;
    async function worker() { while (i < items.length) { var k = i++; await fn(items[k], k); } }
    await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  }
  function fmt(n) { return (n || 0).toLocaleString('en-US'); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function localDay(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  async function tryFetch(url, relay, asText) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 12000);
    try {
      var r = await fetch(relay.wrap(url), { signal: ctl.signal, credentials: 'omit' });
      if (r.status === 404) { var e = new Error('not found'); e.notFound = true; throw e; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var txt = await r.text();
      if (asText) return relay.unwrap ? JSON.parse(txt).contents : txt;
      var j = JSON.parse(txt);
      return relay.unwrap ? relay.unwrap(j) : j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('timed out');
      if (e instanceof SyntaxError) throw new Error('not Substack data');
      if (e instanceof TypeError) throw new Error('blocked');
      throw e;
    } finally { clearTimeout(t); }
  }
  /* Ask the relay that worked last; if it fails, walk the rest. A relay
     that fails 3 times in a row is skipped for the rest of the visit, so
     one broken route doesn't slow every request. A real 404 from Substack
     is an answer, not a relay problem. */
  async function getJSON(url, asText) {
    var last;
    for (var round = 0; round < 2; round++) {
      for (var k = 0; k < RELAYS.length; k++) {
        var i = (relayIdx + k) % RELAYS.length, R = RELAYS[i];
        if ((relayFails[R.name] || 0) >= 3 && round === 0) continue;
        try { var j = await tryFetch(url, R, asText); relayIdx = i; relayFails[R.name] = 0; return j; }
        catch (e) {
          last = e; if (e.notFound) throw e;
          relayFails[R.name] = (relayFails[R.name] || 0) + 1; relayNotes[R.name] = e.message;
        }
      }
      await sleep(1500);   /* everyone said no: breathe, then one more lap */
    }
    last = last || new Error('no relay answered'); last.net = true;
    throw last;
  }
  function relayReport() {
    return Object.keys(relayNotes).map(function (k) { return k + ': ' + relayNotes[k]; }).join(' · ');
  }

  /* A finished year is kept for an hour on this device, so trying again
     (or sharing the link and reopening it) doesn't ask Substack all over. */
  var CACHE_KEY = 'mmWrapped.v2';   /* v2: post counts read the whole archive */
  function cacheGet(handle) {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (c && c.h === handle && c.y === YEAR && Date.now() - c.t < 36e5) return c;
    } catch (e) {}
    return null;
  }
  function cachePut(handle, profile, N, P, full) {
    try {
      var slim = N.notes.map(function (n) { return { id: n.id, date: n.date, text: String(n.text || '').slice(0, 500), likes: n.likes, restacks: n.restacks, replies: n.replies, image: n.image, url: n.url }; });
      var keep = { id: profile.id, handle: profile.handle, name: profile.name, photo_url: profile.photo_url, followerCount: profile.followerCount,
        primaryPublication: profile.primaryPublication, publicationUsers: (profile.publicationUsers || []).map(function (pu) { return { role: pu.role, publication: pu.publication && { subdomain: pu.publication.subdomain, name: pu.publication.name, author_id: pu.publication.author_id, primary_user_id: pu.publication.primary_user_id } }; }) };
      localStorage.setItem(CACHE_KEY, JSON.stringify({ h: handle, y: YEAR, t: Date.now(), full: full, profile: keep, N: { notes: slim, partial: N.partial }, P: P }));
    } catch (e) { try { localStorage.removeItem(CACHE_KEY); } catch (x) {} }
  }

  function cleanHandle(v) {
    v = String(v || '').trim();
    var m = v.match(/substack\.com\/@([\w.-]+)/i); if (m) return { handle: m[1].toLowerCase() };
    m = v.match(/^(?:https?:\/\/)?([\w-]+)\.substack\.com/i); if (m && m[1] !== 'www' && m[1] !== 'open') return { sub: m[1].toLowerCase() };
    return { handle: v.replace(/^@/, '').replace(/[\/?#].*$/, '').toLowerCase() };
  }

  /* ── reading the signal ── */
  async function findProfile(input) {
    var c = cleanHandle(input), p;
    if (c.handle) {
      try { return await getJSON('https://substack.com/api/v1/user/' + encodeURIComponent(c.handle) + '/public_profile'); }
      catch (e) { if (!e.notFound) throw e; }
    }
    /* a newsletter name: ask the newsletter who writes it */
    var sub = c.sub || c.handle;
    var pubs = asList(await getJSON('https://' + sub + '.substack.com/api/v1/archive?sort=new').catch(function () { return null; }));
    var by = pubs && pubs[0] && pubs[0].publishedBylines && pubs[0].publishedBylines[0];
    if (by && by.handle) return await getJSON('https://substack.com/api/v1/user/' + encodeURIComponent(by.handle) + '/public_profile');
    var e = new Error('not found'); e.notFound = true; throw e;
  }

  /* The notes feed is the slow part: one page at a time, each needing the
     last one's cursor. Magick Mica's relay can follow 8 pages per trip on
     its side; if it can't (older relay code, or a hiccup), fall back to
     one page at a time through any route. */
  var batchOff = false;
  var BATCH_RELAY = WORKER && { name: 'magick relay', wrap: function (u) { return u; } };
  async function getFeed(url, start, n, keep) {
    if (BATCH_RELAY && !batchOff) {
      try {
        var b = await tryFetch(WORKER.replace(/\/$/, '') + '/?url=' + encodeURIComponent(url) + '&slim=1&batch=' + (n || 8) + '&until=' + start + (keep ? '&keep=1' : ''), BATCH_RELAY);
        if (b && Array.isArray(b.items)) return b;
      } catch (e) { if (e.notFound) throw e; }
      batchOff = true;
    }
    return getJSON(url);
  }

  async function readNotes(profile) {
    var uid = profile.id, handle = String(profile.handle || '').toLowerCase();
    var start = YEAR + '-01-01', end = (YEAR + 1) + '-01-01';
    var notes = [], seen = {}, cursor = null, page = 0, partial = false;
    while (page < MAX_NOTE_PAGES) {
      page++;
      var url = 'https://substack.com/api/v1/reader/feed/profile/' + uid + '?types%5B%5D=note&limit=50';
      if (cursor != null) url += '&cursor=' + encodeURIComponent(cursor);
      var data;
      try { data = await getFeed(url, start); }
      catch (e) {
        if (!notes.length && page === 1) throw e;   /* nothing at all: that's a real failure */
        await sleep(2500);
        try { data = await getJSON(url); } catch (e2) { partial = true; break; }
      }
      var batch = data.items || [], oldest = null;
      if (!batch.length) break;
      for (var i = 0; i < batch.length; i++) {
        var c = batch[i].comment || batch[i];
        if (!c || c.id == null || !c.date) continue;
        if (!oldest || c.date < oldest) oldest = c.date;
        var mine = String(c.user_id) === String(uid) || String(c.handle || '').toLowerCase() === handle;
        if (!mine || seen[c.id] || c.date < start || c.date >= end) continue;
        seen[c.id] = 1;
        var img = null, atts = c.attachments || [];
        for (var k = 0; k < atts.length; k++) if (atts[k].type === 'image' && atts[k].imageUrl) { img = atts[k].imageUrl; break; }
        notes.push({ id: c.id, date: c.date, text: c.body || '', likes: c.reaction_count || 0, restacks: c.restacks || 0,
          replies: c.children_count || 0, image: img, url: 'https://substack.com/@' + handle + '/note/c-' + c.id });
      }
      var pct = oldest ? Math.min(96, Math.max(6, (1 - (new Date(oldest) - new Date(start)) / (Math.min(Date.now(), new Date(end)) - new Date(start))) * 100)) : 6;
      meter(pct);
      say('Tuning in… ' + fmt(notes.length) + ' notes from ' + YEAR + (oldest ? ' · back to ' + new Date(oldest).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''));
      var likes = 0, rest = 0, months = Array(12).fill(0);
      notes.forEach(function (n) { likes += n.likes; rest += n.restacks; months[new Date(n.date).getMonth()]++; });
      var pick = null;
      for (var q = notes.length - 1; q >= Math.max(0, notes.length - batch.length); q--) if (notes[q].text && notes[q].text.length > 12 && (!pick || notes[q].likes > pick.likes)) pick = notes[q];
      tell({ notes: notes.length, likes: likes, restacks: rest, oldest: oldest, months: months, ticker: pick || live.ticker });
      cursor = data.nextCursor != null ? data.nextCursor : data.next_cursor;
      if (cursor == null || (oldest && oldest < start)) break;
      await pause();
    }
    if (page >= MAX_NOTE_PAGES && cursor != null) partial = true;
    return { notes: notes, partial: partial };
  }

  /* Substack's post list is fussy: since 2026 it answers HTTP 400 to some
     page sizes and to "offset=0" (GET ARTICLES! learned this the hard way).
     So the first page never sends an offset, and several request shapes
     are tried until one answers. PAGE = 12 is a size it accepts. */
  var PAGE = 12;
  var LISTS = [
    function (o) { return '/api/v1/archive?sort=new&search=' + (o ? '&offset=' + o : '') + '&limit=' + PAGE; },
    function (o) { return '/api/v1/archive?sort=new' + (o ? '&offset=' + o : '') + '&limit=' + PAGE; },
    function (o) { return '/api/v1/archive?sort=new' + (o ? '&offset=' + o : ''); },
    function (o) { return '/api/v1/posts?limit=' + PAGE + (o ? '&offset=' + o : ''); }
  ];
  function asList(j) { return Array.isArray(j) ? j : j && Array.isArray(j.posts) ? j.posts : null; }

  /* Every newsletter this person runs: the primary one plus any other they
     own (Magick Mica has TV and Art). Someone else's newsletter they guest
     on doesn't count. */
  function ownPubs(profile) {
    var out = [], seen = {}, id = String(profile.id);
    function add(p) { if (p && p.subdomain && !seen[p.subdomain]) { seen[p.subdomain] = 1; out.push(p); } }
    add(profile.primaryPublication);
    (profile.publicationUsers || []).forEach(function (pu) {
      var p = pu && pu.publication;
      if (p && (String(p.author_id) === id || String(p.primary_user_id) === id || pu.role === 'admin' || pu.role === 'owner')) add(p);
    });
    return out;
  }

  async function readPub(pub, profile) {
    var host = 'https://' + pub.subdomain + '.substack.com', label = (pub.name || pub.subdomain).trim();
    var start = YEAR + '-01-01', end = (YEAR + 1) + '-01-01', id = String(profile.id);
    var posts = [], seen = {}, seenSlug = {}, reachedStart = false;
    function add(p) {
      if (!p || p.id == null || seen[p.id]) return false;
      seen[p.id] = 1; if (p.slug) seenSlug[p.slug] = 1;
      var d = p.post_date || '';
      if (d && d < start) { reachedStart = true; return true; }
      if (!d || d >= end) return true;
      var by = p.publishedBylines || [];
      if (by.length && !by.some(function (u) { return String(u.id) === id; })) return true;
      var hearts = p.reaction_count;
      if (hearts == null && p.reactions) hearts = Object.keys(p.reactions).reduce(function (s, k) { return s + (+p.reactions[k] || 0); }, 0);
      posts.push({ title: p.title || 'Untitled', date: d, hearts: hearts || 0, comments: p.comment_count || 0,
        restacks: p.restacks || 0, cover: p.cover_image || null, url: p.canonical_url || (host + '/p/' + p.slug),
        words: p.wordcount || 0, paid: p.audience && p.audience !== 'everyone' });
      return true;
    }
    /* Page through the list. Substack sometimes refuses one request shape
       mid-way, or ignores the offset and repeats a page, so each page tries
       every shape (starting with the one that worked last) until one gives
       new posts. */
    var shape = 0, off = 0, anyList = false, stalled = false;
    for (var page = 0; page < 80 && !reachedStart; page++) {
      var got = false;
      for (var t = 0; t < LISTS.length && !got; t++) {
        var li = (shape + t) % LISTS.length, batch;
        try { batch = asList(await getJSON(host + LISTS[li](off))); } catch (e) { continue; }
        if (!batch) continue;
        anyList = true;
        if (!batch.length) { got = 'end'; break; }
        var fresh = 0;
        batch.forEach(function (p) { if (add(p)) fresh++; });
        if (fresh) { got = true; shape = li; off += batch.length; }
      }
      if (got === 'end') break;
      if (!got) { stalled = true; break; }
      tell({ posts: postCount() + posts.length });
      await pause();
    }
    /* Plan B, as GET ARTICLES! does: the sitemap lists every post. Read the
       ones changed this year that the list didn't give us, one by one. */
    if (stalled || !anyList) {
      var slugs = [];
      async function readMap(u, depth) {
        var xml = await getJSON(u, true);
        if (/<sitemapindex/i.test(xml) && depth < 2) {
          var locs = xml.match(/<loc>[^<]+<\/loc>/g) || [];
          for (var q = 0; q < locs.length; q++) { try { await readMap(locs[q].slice(5, -6).replace(/^https?:\/\/[^\/]+/, host), depth + 1); } catch (e) {} }
          return;
        }
        (xml.match(/<url>[\s\S]*?<\/url>/g) || []).forEach(function (u2) {
          var loc = (u2.match(/<loc>([^<]+)<\/loc>/) || [])[1] || '', lm = (u2.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || '';
          var m = loc.match(/\/p\/([^\/?#<]+)/);
          if (!m || seenSlug[m[1]] || (lm && lm.slice(0, 10) < start)) return;
          seenSlug[m[1]] = 1; slugs.push(m[1]);
        });
      }
      try { await readMap(host + '/sitemap.xml', 0); } catch (e) {}
      /* six at a time */
      await pool(slugs.slice(0, 400), 6, async function (slug) {
        try { add(await getJSON(host + '/api/v1/posts/' + encodeURIComponent(slug))); } catch (e) {}
        tell({ posts: postCount() + posts.length });
        await pause();
      });
    }
    return { failed: !anyList && !posts.length, posts: posts };
  }

  var postsDone = 0;
  function postCount() { return postsDone; }
  /* every newsletter at once */
  async function readPosts(profile) {
    var pubs = ownPubs(profile);
    if (!pubs.length) return null;
    postsDone = 0;
    var results = await Promise.all(pubs.map(function (pub) {
      return readPub(pub, profile).then(function (r) { postsDone += r.posts.length; tell({ posts: postsDone }); return r; });
    }));
    var posts = [], failed = 0;
    results.forEach(function (r) { if (r.failed) failed++; posts = posts.concat(r.posts); });
    return { name: pubs.map(function (p) { return (p.name || p.subdomain).trim(); }).join(' + '), posts: posts, failed: failed === pubs.length };
  }

  /* ── adding it up ── */
  function crunch(profile, N, P) {
    var notes = N.notes, s = { notes: notes.length, likes: 0, restacks: 0, replies: 0, months: Array(12).fill(0),
      days: Array(7).fill(0), hours: Array(24).fill(0), byDay: {} };
    notes.forEach(function (n) {
      var d = new Date(n.date);
      s.likes += n.likes; s.restacks += n.restacks; s.replies += n.replies;
      s.months[d.getMonth()]++; s.days[d.getDay()]++; s.hours[d.getHours()]++;
      var k = localDay(d); s.byDay[k] = (s.byDay[k] || 0) + 1;
    });
    var keys = Object.keys(s.byDay).sort();
    s.activeDays = keys.length;
    var best = 0, run = 0, prev = null, bestEnd = null;
    keys.forEach(function (k) {
      var d = new Date(k + 'T12:00:00');
      run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1;
      if (run > best) { best = run; bestEnd = k; }
      prev = d;
    });
    s.streak = best; s.streakEnd = bestEnd;
    s.bigDay = keys.reduce(function (a, k) { return !a || s.byDay[k] > s.byDay[a] ? k : a; }, null);
    s.topMonth = s.months.indexOf(Math.max.apply(null, s.months));
    s.topDay = s.days.indexOf(Math.max.apply(null, s.days));
    s.topHour = s.hours.indexOf(Math.max.apply(null, s.hours));
    s.night = s.hours.slice(21).concat(s.hours.slice(0, 4)).reduce(function (a, b) { return a + b; }, 0);
    s.top = notes.slice().sort(function (a, b) { return (b.likes - a.likes) || (b.restacks - a.restacks); }).slice(0, 3);
    s.avg = notes.length ? s.likes / notes.length : 0;
    if (P) {
      s.posts = P.posts.length;
      s.postHearts = P.posts.reduce(function (a, p) { return a + p.hearts; }, 0);
      s.postComments = P.posts.reduce(function (a, p) { return a + p.comments; }, 0);
      s.words = P.posts.reduce(function (a, p) { return a + p.words; }, 0);
      s.topPost = P.posts.slice().sort(function (a, b) { return (b.hearts + b.comments) - (a.hearts + a.comments); })[0] || null;
    }
    return s;
  }

  async function load(input, h) {
    hooks = { say: h && h.say || function () {}, meter: h && h.meter || function () {}, progress: h && h.progress || function () {} };
    live = {};
    /* notesOnly: pages that only need note text (the constellation) skip the posts, which is quicker */
    var notesOnly = !!(h && h.notesOnly);
    var key = cleanHandle(input), cached = cacheGet(key.handle || key.sub), profile, N, P;
    if (cached && (cached.full !== false || notesOnly)) { profile = cached.profile; N = cached.N; P = notesOnly ? null : cached.P; }
    else {
      profile = await findProfile(input);
      tell({ name: profile.name || profile.handle, photo: profile.photo_url });
      /* notes and posts at the same time */
      var both = await Promise.all([readNotes(profile), notesOnly ? null : readPosts(profile).catch(function () { return null; })]);
      N = both[0]; P = both[1];
      cachePut(String(profile.handle || '').toLowerCase(), profile, N, P, !notesOnly);
    }
    return { profile: profile, N: N, P: P, s: crunch(profile, N, P) };
  }

  /* The live loading screen: running totals, the months filling in from
     December back to January, and the loudest note just found. Styles are
     in wrapped-readings.css (.ld-*). */
  function loader(el, opt) {
    var NUMS = opt && opt.nums || ['notes', 'hearts', 'restacks', 'posts'], quiet = !!(opt && opt.quiet);
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    var lastTick = null;
    function show(st) {
      if (!el) return;
      if (!el.firstChild) el.innerHTML = '<div class="ld"><div class="ld-who"></div><div class="ld-nums">' +
        NUMS.map(function (k) { return '<div><b data-k="' + k + '">0</b><span>' + k + '</span></div>'; }).join('') +
        '</div><div class="ld-months">' + MONTHS.map(function (m) { return '<div><i></i><em>' + m.charAt(0) + '</em></div>'; }).join('') + '</div>' +
        '<div class="ld-tick"></div></div>';
      el.style.display = 'block';
      if (st.name) el.querySelector('.ld-who').innerHTML = (st.photo ? '<img src="' + esc(st.photo) + '" alt="" onerror="this.remove()">' : '') + '<span>Tuning in to <b>' + esc(st.name) + '</b>…</span>';
      var map = { notes: st.notes, hearts: st.likes, restacks: st.restacks, posts: st.posts };
      for (var k in map) if (map[k] != null && NUMS.indexOf(k) > -1) el.querySelector('[data-k="' + k + '"]').textContent = fmt(map[k]);
      if (st.months) {
        var mx = Math.max.apply(null, st.months) || 1, bars = el.querySelectorAll('.ld-months i');
        st.months.forEach(function (v, i) { bars[i].style.height = (v / mx * 100) + '%'; bars[i].parentNode.classList.toggle('on', v > 0); });
      }
      if (st.ticker && st.ticker !== lastTick) {
        lastTick = st.ticker;
        var t = String(st.ticker.text).replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
        el.querySelector('.ld-tick').innerHTML = '<span class="ld-live">● just found</span> “' + esc(t.length > 110 ? t.slice(0, 108) + '…' : t) + '” <em>' + (quiet ? '' : '♥ ' + fmt(st.ticker.likes) + ' · ') +
          new Date(st.ticker.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</em>';
      }
    }
    return { progress: show, hide: function () { if (el) { el.style.display = 'none'; el.innerHTML = ''; } } };
  }

  /* ── the Time Travel Machine (time-machine.html) ──
     Walks one person's notes feed back from today until it passes the
     asked-for day, and keeps what it read for the visit, so turning to
     the next or previous day (or another date further back) carries on
     from where the last trip stopped instead of starting over.
     `day` is YYYY-MM-DD in the visitor's own time zone. */
  var trip = null, MAX_TRIP_PAGES = 1500, TRIP_BATCH = 24, TRIP_KEY = 'mmTrip.v1', TRIP_KEEP = 6 * 36e5;
  /* A trip is kept on this device for six hours, so coming back (or reloading)
     carries on from where it stopped instead of reading every note again. */
  function tripSave(T) {
    try {
      localStorage.setItem(TRIP_KEY, JSON.stringify({ t: T.t || Date.now(), key: T.key, handle: T.handle, cursor: T.cursor, oldest: T.oldest, done: T.done, capped: !!T.capped, pages: T.pages,
        profile: { id: T.profile.id, handle: T.profile.handle, name: T.profile.name, photo_url: T.profile.photo_url },
        notes: T.notes.map(function (n) { return [n.id, n.date, String(n.text || '').slice(0, 600), n.likes, n.restacks, n.replies, n.image || 0]; }) }));
    } catch (e) { try { localStorage.removeItem(TRIP_KEY); } catch (x) {} }
  }
  function tripLoad(k) {
    try {
      var c = JSON.parse(localStorage.getItem(TRIP_KEY) || 'null');
      if (!c || (c.key !== k && c.handle !== k) || Date.now() - c.t > TRIP_KEEP) return null;
      var T = { t: c.t, key: c.key, handle: c.handle, profile: c.profile, cursor: c.cursor, oldest: c.oldest, done: c.done, capped: c.capped, pages: c.pages, started: true, restored: true, seen: {}, notes: [] };
      c.notes.forEach(function (a) {
        T.seen[a[0]] = 1;
        T.notes.push({ id: a[0], date: a[1], text: a[2], likes: a[3], restacks: a[4], replies: a[5], image: a[6] || null, url: 'https://substack.com/@' + c.handle + '/note/c-' + a[0] });
      });
      return T;
    } catch (e) { return null; }
  }
  function dayBounds(day) {
    var p = String(day).split('-').map(Number);
    return { from: new Date(p[0], p[1] - 1, p[2]), to: new Date(p[0], p[1] - 1, p[2] + 1) };
  }
  /* One walk at a time. The page starts a quiet trip as soon as a handle is
     typed; pressing the lever while it runs hands the live progress over to
     the visible dial and carries on from wherever the quiet trip got to. */
  var tripChain = Promise.resolve(), tripGen = 0;
  function travel(input, day, h) {
    var mk = function () { hooks = { say: h && h.say || function () {}, meter: h && h.meter || function () {}, progress: h && h.progress || function () {} }; };
    var gen = ++tripGen;
    if (h) mk();
    /* a quiet trip (no hooks) gives way after its current batch once anything newer is asked for */
    var p = tripChain.then(function () { mk(); return travelOnce(input, day, h ? 0 : gen); });
    tripChain = p.catch(function () {});
    return p;
  }
  async function travelOnce(input, day, quiet) {
    var key = cleanHandle(input), k = key.handle || key.sub;
    if (!trip || (trip.key !== k && trip.handle !== k)) trip = tripLoad(k);
    if (!trip) {
      var profile = await findProfile(input);
      trip = { key: k, handle: String(profile.handle || '').toLowerCase(), profile: profile, notes: [], seen: {},
        cursor: null, oldest: null, done: false, pages: 0, started: false, t: Date.now() };
    }
    var T = trip, b = dayBounds(day), until = b.from.toISOString().slice(0, 10), now = Date.now();
    var url0 = 'https://substack.com/api/v1/reader/feed/profile/' + T.profile.id + '?types%5B%5D=note&limit=50';
    while (!T.done && (!T.started || !T.oldest || new Date(T.oldest) >= b.from)) {
      if (quiet && quiet !== tripGen) break;
      if (T.pages >= MAX_TRIP_PAGES) { T.done = true; T.capped = true; break; }
      var url = url0 + (T.cursor != null ? '&cursor=' + encodeURIComponent(T.cursor) : ''), data;
      try { data = await getFeed(url, until, TRIP_BATCH, true); }
      catch (e) {
        /* a remembered trip whose place in the feed has gone stale: start this person over */
        if (T.restored && !T.fresh) { trip = null; try { localStorage.removeItem(TRIP_KEY); } catch (x) {} return travelOnce(input, day, quiet); }
        if (!T.started || e.notFound) throw e;
        await sleep(2500);
        data = await getJSON(url);
      }
      T.started = true; T.fresh = true; T.pages += data.pages || 1;
      var batch = data.items || [];
      for (var i = 0; i < batch.length; i++) {
        var c = batch[i].comment || batch[i];
        if (!c || c.id == null || !c.date) continue;
        var mine = String(c.user_id) === String(T.profile.id) || String(c.handle || '').toLowerCase() === T.handle;
        if (!mine || T.seen[c.id]) continue;   /* restacks of other people's notes carry their own old dates: skip them */
        if (!T.oldest || c.date < T.oldest) T.oldest = c.date;
        T.seen[c.id] = 1;
        var img = null, atts = c.attachments || [];
        for (var q = 0; q < atts.length; q++) if (atts[q].type === 'image' && atts[q].imageUrl) { img = atts[q].imageUrl; break; }
        T.notes.push({ id: c.id, date: c.date, text: c.body || '', likes: c.reaction_count || 0, restacks: c.restacks || 0,
          replies: c.children_count || 0, image: img, url: 'https://substack.com/@' + T.handle + '/note/c-' + c.id });
      }
      T.cursor = data.nextCursor != null ? data.nextCursor : data.next_cursor;
      if (T.cursor == null || !batch.length) { T.done = true; break; }
      if (T.oldest) {
        meter(Math.min(97, Math.max(4, (now - new Date(T.oldest)) / Math.max(1, now - b.from) * 100)));
        say('Travelling back… passing ' + new Date(T.oldest).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) +
          ' · ' + fmt(T.notes.length) + ' notes read on the way');
        try { hooks.progress({ oldest: T.oldest, notes: T.notes.length, target: b.from }); } catch (e) {}
      }
      await pause();
    }
    if (T.fresh) { tripSave(T); T.fresh = false; T.restored = false; }
    var mineDates = T.notes.map(function (n) { return n.date; }).sort();
    return {
      profile: T.profile,
      notes: T.notes.filter(function (n) { var d = new Date(n.date); return d >= b.from && d < b.to; })
        .sort(function (a, c) { return a.date < c.date ? -1 : 1; }),
      /* the nearest days with notes on either side, from what's been read so far */
      before: (function () { for (var j = mineDates.length - 1; j >= 0; j--) if (new Date(mineDates[j]) < b.from) return mineDates[j]; return null; })(),
      after: (function () { for (var j = 0; j < mineDates.length; j++) if (new Date(mineDates[j]) >= b.to) return mineDates[j]; return null; })(),
      first: T.done && !T.capped ? mineDates[0] || null : null,
      /* everything read so far, and how far back it reaches: days after `reach` are complete */
      all: T.notes, reach: T.done && !T.capped ? null : T.oldest,
      capped: !!T.capped
    };
  }

  window.MMWrapped = { YEAR: YEAR, MONTHS: MONTHS, DAYS: DAYS, load: load, relayReport: relayReport, loader: loader, travel: travel };
})();

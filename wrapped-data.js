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
    WORKER && { name: 'magick relay', wrap: function (u) { return WORKER.replace(/\/$/, '') + '/?url=' + encodeURIComponent(u); } },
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


  var hooks = { say: function () {}, meter: function () {} };
  function say(m, e) { hooks.say(m, e); }
  function meter(p) { hooks.meter(p); }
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
  function cachePut(handle, profile, N, P) {
    try {
      var slim = N.notes.map(function (n) { return { id: n.id, date: n.date, text: String(n.text || '').slice(0, 500), likes: n.likes, restacks: n.restacks, replies: n.replies, image: n.image, url: n.url }; });
      var keep = { id: profile.id, handle: profile.handle, name: profile.name, photo_url: profile.photo_url, followerCount: profile.followerCount,
        primaryPublication: profile.primaryPublication, publicationUsers: (profile.publicationUsers || []).map(function (pu) { return { role: pu.role, publication: pu.publication && { subdomain: pu.publication.subdomain, name: pu.publication.name, author_id: pu.publication.author_id, primary_user_id: pu.publication.primary_user_id } }; }) };
      localStorage.setItem(CACHE_KEY, JSON.stringify({ h: handle, y: YEAR, t: Date.now(), profile: keep, N: { notes: slim, partial: N.partial }, P: P }));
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

  async function readNotes(profile) {
    var uid = profile.id, handle = String(profile.handle || '').toLowerCase();
    var start = YEAR + '-01-01', end = (YEAR + 1) + '-01-01';
    var notes = [], seen = {}, cursor = null, page = 0, partial = false;
    while (page < MAX_NOTE_PAGES) {
      page++;
      var url = 'https://substack.com/api/v1/reader/feed/profile/' + uid + '?types%5B%5D=note&limit=50';
      if (cursor != null) url += '&cursor=' + encodeURIComponent(cursor);
      var data;
      try { data = await getJSON(url); }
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
      meter(pct * 0.8);
      say('Tuning in… ' + fmt(notes.length) + ' notes from ' + YEAR + (oldest ? ' · back to ' + new Date(oldest).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''));
      cursor = data.nextCursor != null ? data.nextCursor : data.next_cursor;
      if (cursor == null || (oldest && oldest < start)) break;
      await sleep(PAUSE);
    }
    if (page >= MAX_NOTE_PAGES) partial = true;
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
      say('Reading ' + label + '… ' + posts.length + ' posts');
      await sleep(PAUSE);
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
      for (var k = 0; k < slugs.length && k < 400; k++) {
        say('Reading ' + label + ' post by post… ' + (k + 1) + ' of ' + slugs.length);
        try { add(await getJSON(host + '/api/v1/posts/' + encodeURIComponent(slugs[k]))); } catch (e) {}
        await sleep(PAUSE);
      }
    }
    return { failed: !anyList && !posts.length, posts: posts };
  }

  async function readPosts(profile) {
    var pubs = ownPubs(profile);
    if (!pubs.length) return null;
    meter(85);
    var posts = [], names = [], failed = 0;
    for (var i = 0; i < pubs.length; i++) {
      say('Reading the ' + (pubs[i].name || pubs[i].subdomain).trim() + ' archive…');
      var r = await readPub(pubs[i], profile);
      if (r.failed) failed++;
      posts = posts.concat(r.posts); names.push((pubs[i].name || pubs[i].subdomain).trim());
    }
    return { name: names.join(' + '), posts: posts, failed: failed === pubs.length };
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
    hooks = { say: h && h.say || function () {}, meter: h && h.meter || function () {} };
    var key = cleanHandle(input), cached = cacheGet(key.handle || key.sub), profile, N, P;
    if (cached) { profile = cached.profile; N = cached.N; P = cached.P; }
    else {
      profile = await findProfile(input);
      N = await readNotes(profile);
      P = await readPosts(profile).catch(function () { return null; });
      cachePut(String(profile.handle || '').toLowerCase(), profile, N, P);
    }
    return { profile: profile, N: N, P: P, s: crunch(profile, N, P) };
  }

  window.MMWrapped = { YEAR: YEAR, MONTHS: MONTHS, DAYS: DAYS, load: load, relayReport: relayReport };
})();

/* ==========================================================
   THE SUBSTACK TIME TRAVEL MACHINE: RETRO EDITIONS, the engine.
   One copy of the machine's workings, shared by every era page
   (time-machine-retro-*.html). Each page sets window.TM_THEME
   (its words, icons, dial and card colours) and its own CSS,
   then loads wrapped-data.js and this file.
   It does the same trip as time-machine.html: handle + date,
   the Magick Mica archive, the yearbook memory, the month,
   the plates (each links to its note, each has a Save sticker)
   and Save as a card. time-machine.html itself is untouched.
   ========================================================== */
(function () {
  'use strict';

  /* ---- the fifteen eras, oldest first (also used by the picker page) ---- */
  var ERAS = [
    { slug: 'dino', name: 'Dinosaur Times', era: '66 million BC', blurb: 'Stone slabs, a smoking volcano and plates set in amber.', icon: '🦕' },
    { slug: 'egypt', name: 'Ancient Egypt', era: '1300 BC', blurb: 'Papyrus, lapis and gold, with pyramids under the stars.', icon: '🏺' },
    { slug: 'parlour', name: 'Victorian Parlour', era: '1880s', blurb: 'Claret damask, velvet curtains, a crackling fire and gilt cameo frames.', icon: '🕯️' },
    { slug: 'gazette', name: 'The Daily Gazette', era: '1890s', blurb: 'A Victorian broadsheet in sepia ink.', icon: '📰' },
    { slug: 'jazz', name: 'Jazz Age', era: '1920s', blurb: 'Black and gold art deco, sunbursts and a speakeasy glow.', icon: '🍸' },
    { slug: 'typewriter', name: 'Typewriter', era: '1940s', blurb: 'Clacked out on cream paper with a red ribbon.', icon: '⌨️' },
    { slug: 'diner', name: 'Chrome Diner', era: '1950s', blurb: 'Cherry vinyl, mint chrome and a checkerboard floor.', icon: '🍒' },
    { slug: 'mod', name: 'Mod Pop', era: '1960s', blurb: 'Pop art dots, mod targets and a comic speech bubble.', icon: '🎯' },
    { slug: 'groovy', name: 'Groovy', era: '1970s', blurb: 'Orange, mustard and brown, stripes and sunshine.', icon: '🌼' },
    { slug: 'scrapbook', name: 'Polaroid Scrapbook', era: '1970s–80s', blurb: 'Kraft paper, washi tape and instant photos.', icon: '📷' },
    { slug: 'arcade', name: 'Neon Arcade', era: '1980s', blurb: 'A synthwave sunset over a glowing grid.', icon: '🕹️' },
    { slug: 'pixel', name: '8-Bit Quest', era: '1986', blurb: 'Chunky pixels, a cartridge palette and hard shadows.', icon: '👾' },
    { slug: 'crt', name: 'VHS Night', era: '1990s', blurb: 'A CRT glowing green after midnight, tracking lines and all.', icon: '📼' },
    { slug: 'win95', name: 'Desktop 95', era: '1995', blurb: 'Grey bevels, a teal desktop and a Start button.', icon: '💾' },
    { slug: 'y2k', name: 'Y2K Chrome', era: '2000', blurb: 'Bubbly chrome, baby blue and sparkles.', icon: '💿' }
  ];
  /* ---- the era rail: every edition, right beside the plates, so the same day can be tried in any era ---- */
  function railEsc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rail(cur) {
    var all = [{ slug: 'cosmic', name: 'Cosmic', era: 'The original', icon: '✨' }].concat(ERAS);
    return '<aside class="era-rail" aria-label="See this day in another era"><div class="rail-in">' +
      '<div class="rail-head"><span class="rail-t">See this day in…</span><span class="rail-btns">' +
      '<button type="button" class="rail-btn" data-rail="-1" aria-label="Earlier eras"><span>&#8249;</span></button>' +
      '<button type="button" class="rail-btn" data-rail="1" aria-label="Later eras"><span>&#8250;</span></button></span></div>' +
      '<ul class="rail">' + all.map(function (x) {
        var here = x.slug === cur, f = x.slug === 'cosmic' ? 'time-machine.html' : 'time-machine-retro-' + x.slug + '.html';
        return '<li' + (here ? ' class="here"' : '') + '><a href="' + f + '" data-era' + (here ? ' aria-current="page"' : '') + ' title="' + railEsc(x.name + (x.blurb ? ': ' + x.blurb : '')) + '">' +
          '<img src="time-machine-retro/thumbs/' + x.slug + '.jpg" alt="" loading="lazy" width="640" height="400">' +
          '<b>' + x.icon + ' ' + railEsc(x.name) + '</b><small>' + (here ? 'You are here' : railEsc(x.era)) + '</small></a></li>';
      }).join('') + '</ul></div></aside>';
  }
  /* after a day is drawn: bring the current era into view inside the rail (never scrolls the page) */
  function railFocus(root) {
    (root || document).querySelectorAll('.rail').forEach(function (r) {
      var h = r.querySelector('.here'); if (!h) return;
      if (r.scrollHeight > r.clientHeight + 2) r.scrollTop = Math.max(0, h.offsetTop - r.offsetTop - 8);
      else r.scrollLeft = Math.max(0, h.offsetLeft - r.offsetLeft - 8);
    });
  }
  if (!window.TMRetro) {
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-rail]');
      if (!b) return;
      var r = b.closest('.era-rail').querySelector('.rail'), d = +b.getAttribute('data-rail');
      if (r.scrollHeight > r.clientHeight + 2) r.scrollBy({ top: d * r.clientHeight * .8, behavior: 'smooth' });
      else r.scrollBy({ left: d * r.clientWidth * .8, behavior: 'smooth' });
    });
    /* each era link takes the current trip (?u=&d=) along when it is used */
    var carry = function (ev) {
      var a = ev.target.closest && ev.target.closest('.rail a[data-era]');
      if (a) a.href = a.getAttribute('href').split('?')[0] + location.search;
    };
    ['click', 'auxclick', 'contextmenu'].forEach(function (t) { document.addEventListener(t, carry, true); });
  }
  window.TMRetro = { ERAS: ERAS, rail: rail, railFocus: railFocus };
  var T0 = window.TM_THEME;
  if (!T0) return;   /* the picker page only wants the list */

  /* ---- the theme, over sensible defaults ---- */
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b || {}) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && typeof a[k] === 'object' && !Array.isArray(a[k])) ? merge(a[k], b[k]) : b[k]; return o; }
  var T = merge({
    slug: 'retro', badge: '⏳', title: 'The Substack Time Travel Machine', sub: 'a book of days for anyone, by Magick Mica TV',
    h1: 'Travel back to <span class="etch">any day</span>',
    lede: 'Type a Substack handle, then pick a year, month and day. The machine winds back through their notes and opens that day: <em>every note they posted, hour by hour.</em>',
    icons: { who: '🧚', year: '🔮', month: '🌙', day: '⭐', saying: '💬', plates: '🖼️', notes: '🕰️', cal: '🗓️', onward: '🚀', blank: '🌌', go: '🚀' },
    words: { who: 'Whose notes?', year: 'Which year?', go: 'Pull the lever', saying: 'The saying for the day', plates: 'Plates', plate: 'PLATE', notes: 'Every note',
      save: 'Save as a card 📸', saveHint: 'a picture of this day to post on Substack', plateSave: '⤓ Save', passing: 'NOW PASSING', onward: 'Keep travelling', hopCue: '✨ Tap a day below to travel there' },
    quick: [['y1', '🎂 One year ago today'], ['m6', '🌗 Six months ago'], ['m1', '🌙 A month ago'], ['w1', '✨ A week ago'], ['rand', '🎲 Surprise me']],
    dial: { ring: ['#f7b8e4', '#9fe9f2', '#f2dc9b', '#b9a7f5', '#ff4fb1'], numerals: 'roman', linecap: 'round' },
    decor: '',
    card: {
      bg: '#111', backdrop: null, overlay: null,
      panel: { fill: 'rgba(255,255,255,.06)', stroke: '#fff', width: 3, radius: 40, inset: 44 },
      head: '#ddd', title: ['#fff'], text: '#fff', muted: '#bbb', link: '#9fe9f2', accent: '#e8b84a',
      chip: { fill: 'rgba(0,0,0,.4)', stroke: 'rgba(255,255,255,.3)', text: '#eee', radius: 23 },
      frame: { fill: '#222', stroke: '#fff', radius: 28, pad: 8, shadow: 'rgba(0,0,0,.4)', width: 3 },
      fonts: { display: 'system-ui, sans-serif', serif: 'Georgia, serif', sans: 'system-ui, sans-serif' },
      quote: 'italic 400', titleWeight: '700', headCase: true
    }
  }, T0);
  var C = T.card;

  /* ---- the page: the same pieces (and ids) as time-machine.html ---- */
  var here = 'time-machine-retro-' + T.slug + '.html';
  function eraOptions() {
    return '<option value="time-machine.html">✨ The original (cosmic)</option>' + ERAS.map(function (e) {
      var f = 'time-machine-retro-' + e.slug + '.html';
      return '<option value="' + f + '"' + (e.slug === T.slug ? ' selected' : '') + '>' + e.icon + ' ' + e.name + ' · ' + e.era + '</option>';
    }).join('');
  }
  var I = T.icons, Wd = T.words;
  document.body.insertAdjacentHTML('afterbegin',
    '<div class="backdrop" aria-hidden="true"></div>' + (T.decor || '') +
    '<main class="wrap">' +
    '<div class="eras"><label for="era">Pick an era</label><select id="era" aria-label="Pick an era">' + eraOptions() + '</select>' +
    '<a href="time-machine-retro.html">see all fifteen</a></div>' +
    '<header class="head"><p class="book"><span class="badge" aria-hidden="true">' + T.badge + '</span><span>' + T.title + '<span class="sub">' + T.sub + '</span></span></p>' +
    '<nav class="turn" id="turn" aria-label="Turn the page" hidden><button type="button" id="prev">&#9666; <span id="prevL">Prev day</span></button>' +
    '<button type="button" id="next"><span id="nextL">Next day</span> &#9656;</button></nav></header>' +
    '<section class="machine"><h1>' + T.h1 + '</h1><p class="lede">' + T.lede + '</p>' +
    '<form class="dial panel" id="dial" autocomplete="off">' +
    '<div class="fields"><div class="field"><label for="handle"><span class="tile" aria-hidden="true">' + I.who + '</span>' + Wd.who + '</label>' +
    '<div class="inbox"><span>@</span><input id="handle" type="text" placeholder="yourhandle" autocapitalize="off" spellcheck="false"></div></div></div>' +
    '<fieldset class="field when"><legend><span class="tile" aria-hidden="true">' + I.year + '</span>' + Wd.year + '</legend><div class="years" id="years"></div></fieldset>' +
    '<div class="fields md"><div class="field"><label for="month"><span class="tile" aria-hidden="true">' + I.month + '</span>Month</label><div class="inbox"><select id="month"></select></div></div>' +
    '<div class="field"><label for="dayn"><span class="tile" aria-hidden="true">' + I.day + '</span>Day</label><div class="inbox"><select id="dayn"></select></div></div></div>' +
    '<input type="hidden" id="when"><p class="dest" id="dest" aria-live="polite"></p>' +
    '<div class="quick" aria-label="Quick dates">' + T.quick.map(function (q) { return '<button type="button" class="pill" data-ago="' + q[0] + '">' + q[1] + '</button>'; }).join('') + '</div>' +
    '<div class="go-row"><button class="btn" id="go" type="submit">' + Wd.go + ' ' + I.go + '</button></div>' +
    '<p class="fine">Any handle, or a profile link like substack.com/@you. Only public notes are read, right here in your browser, and nothing is saved. Days far back take a minute or two, because the machine has to pass every note on the way.</p>' +
    '<div class="travel" id="travel" hidden aria-hidden="true">' + dialSvg() +
    '<div class="readout"><small>' + Wd.passing + '</small><b class="etch" id="passing">Today</b><span id="passN">winding the hands back…</span></div></div>' +
    '<p id="status" role="status" aria-live="polite"></p></form></section>' +
    '<article class="day" id="day" aria-live="polite"></article>' +
    '<footer class="foot panel"><span>Made by <a href="https://magickmica.substack.com" target="_blank" rel="noopener">Magick Mica TV</a> &middot; not affiliated with Substack</span>' +
    '<nav aria-label="Magick Mica"><a class="pill" href="index.html">Home</a><a class="pill" href="time-machine.html">The original machine</a>' +
    '<a class="pill" href="time-machine-retro.html">All fifteen eras</a><a class="pill" href="notes.html">All Notes</a></nav></footer></main>');

  function dialSvg() {
    var d = T.dial, stops = d.ring.map(function (c, i) { return '<stop offset="' + (i / Math.max(1, d.ring.length - 1)).toFixed(2) + '" stop-color="' + c + '"/>'; }).join('');
    var t = '', R = d.numerals === 'arabic' ? ['12','1','2','3','4','5','6','7','8','9','10','11'] : ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    for (var i = 0; i < 60; i++) {
      var a = i * 6 * Math.PI / 180, big = i % 5 === 0, r1 = big ? 70 : 74;
      t += '<line class="tk" x1="' + (100 + Math.sin(a) * r1).toFixed(1) + '" y1="' + (100 - Math.cos(a) * r1).toFixed(1) + '" x2="' + (100 + Math.sin(a) * 78).toFixed(1) + '" y2="' + (100 - Math.cos(a) * 78).toFixed(1) + '" stroke-opacity="' + (big ? .9 : .4) + '" stroke-width="' + (big ? 2 : 1) + '"/>';
      if (big) t += '<text x="' + (100 + Math.sin(a) * 58).toFixed(1) + '" y="' + (100 - Math.cos(a) * 58 + 4).toFixed(1) + '" text-anchor="middle" font-size="9" font-weight="600" fill-opacity=".8">' + R[i / 5] + '</text>';
    }
    return '<svg class="dial-svg" viewBox="0 0 200 200"><defs><linearGradient id="rb" x1="0" x2="1" y1="0" y2="1">' + stops + '</linearGradient></defs>' +
      '<circle class="face" cx="100" cy="100" r="92" stroke-width="1.5"/><circle class="track" cx="100" cy="100" r="84" fill="none" stroke-width="9"/>' +
      '<circle id="arc" cx="100" cy="100" r="84" fill="none" stroke="url(#rb)" stroke-width="9" stroke-linecap="' + d.linecap + '" stroke-dasharray="527.8" stroke-dashoffset="527.8" transform="matrix(-1 0 0 1 200 0) rotate(-90 100 100)"/>' +
      t + '<line class="hand hh" x1="100" y1="100" x2="100" y2="56" stroke-width="5" stroke-linecap="' + d.linecap + '"/>' +
      '<line class="hand hm" x1="100" y1="100" x2="100" y2="34" stroke-width="3" stroke-linecap="' + d.linecap + '"/>' +
      '<circle class="hub" cx="100" cy="100" r="7"/></svg>';
  }

  var $ = function (id) { return document.getElementById(id); };
  /* changing era keeps the handle and the day */
  $('era').onchange = function () { location.href = this.value + location.search; };

  var W = window.MMWrapped;
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  var MIN = '2023-04-01';   /* Substack Notes opened in April 2023 */

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function shift(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function yearBack(s) { var d = parse(s); d.setFullYear(d.getFullYear() - 1); return iso(d); }
  function long(s) { var d = parse(s); return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); }
  function short(s) { var d = parse(s); return MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate(); }
  function ordinal(n) { var s = ['th','st','nd','rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function TODAY() { return iso(new Date()); }
  function say(msg, err) { var s = $('status'); s.textContent = msg || ''; s.className = err ? 'err' : ''; }
  function meter(p) {
    var tr = $('travel');
    if (p == null) { tr.hidden = true; return; }
    tr.hidden = false;
    $('arc').setAttribute('stroke-dashoffset', (527.8 * (1 - Math.max(2, Math.min(100, p)) / 100)).toFixed(1));
  }
  function passing(pr) {
    var d = new Date(pr.oldest);
    $('passing').textContent = MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate() + ', ' + d.getFullYear();
    $('passN').textContent = pr.notes.toLocaleString('en-US') + ' notes passed on the way to ' + long(iso(pr.target));
  }
  function hm(dateStr, n) { if (n && n.noTime) return ''; return new Date(dateStr).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function ago(s) {
    var then = parse(s), now = parse(TODAY());
    if (+then === +now) return 'today';
    var y = now.getFullYear() - then.getFullYear(), m = now.getMonth() - then.getMonth(), d = now.getDate() - then.getDate();
    if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    var parts = [];
    if (y) parts.push(plural(y, 'year'));
    if (m) parts.push(plural(m, 'month'));
    if (d) parts.push(plural(d, 'day'));
    return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] + ' ago' : parts[0] + ' ago';
  }
  function moon(s) {
    var d = parse(s), t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) / 86400000 + 2440587.5;
    var syn = 29.530588853, ph = ((t - 2451550.1) / syn) % 1; if (ph < 0) ph += 1;
    var lit = Math.round((1 - Math.cos(2 * Math.PI * ph)) / 2 * 100);
    var names = [[.034,'new moon'],[.216,'waxing crescent'],[.284,'first quarter'],[.466,'waxing gibbous'],[.534,'full moon'],[.716,'waning gibbous'],[.784,'last quarter'],[.966,'waning crescent'],[1.01,'new moon']];
    var name = ''; for (var i = 0; i < names.length; i++) if (ph < names[i][0]) { name = names[i][1]; break; }
    var r = 10, cx = 11, cy = 11, rx = Math.abs(Math.cos(2 * Math.PI * ph)) * r, p;
    if (ph < .5) p = 'M' + cx + ' ' + (cy - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + (cy + r) + 'A' + rx.toFixed(2) + ' ' + r + ' 0 0 ' + (ph < .25 ? 0 : 1) + ' ' + cx + ' ' + (cy - r) + 'Z';
    else p = 'M' + cx + ' ' + (cy - r) + 'A' + r + ' ' + r + ' 0 0 0 ' + cx + ' ' + (cy + r) + 'A' + rx.toFixed(2) + ' ' + r + ' 0 0 ' + (ph < .75 ? 0 : 1) + ' ' + cx + ' ' + (cy - r) + 'Z';
    return { name: name, lit: lit, svg: '<svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="#26201f" stroke="rgba(239,230,214,.35)" stroke-width=".8"/>' + (lit > 1 ? '<path d="' + p + '" fill="#efe6d6"/>' : '') + '</svg>' };
  }
  function link(handle, day) { return location.origin + location.pathname + '?u=' + encodeURIComponent(handle) + '&d=' + day; }

  var dayEl = $('day'), cur = null, who = null, last = null, lastPlates = [], calY, calM;

  function calendar() {
    if (!last) return '';
    var counts = {}, mx = 1, today = TODAY();
    last.all.forEach(function (n) { var k = iso(new Date(n.date)); counts[k] = (counts[k] || 0) + 1; });
    for (var k in counts) if (counts[k] > mx) mx = counts[k];
    var reach = last.reach ? iso(new Date(last.reach)) : null;
    /* stretches skipped over by a leap: not read yet either */
    var gaps = (last.gaps || []).map(function (g) { return [iso(new Date(g[0])), iso(new Date(g[1]))]; });
    function unread(k) { if (reach && k <= reach) return true; for (var q = 0; q < gaps.length; q++) if (k >= gaps[q][0] && k < gaps[q][1]) return true; return false; }
    var first = new Date(calY, calM, 1), lead = (first.getDay() + 6) % 7, n = new Date(calY, calM + 1, 0).getDate();
    var h = '<section class="month panel" id="calbox"><div class="month-head">' +
      '<button type="button" class="pill" data-cal="-1" aria-label="Previous month"' + (iso(first) <= MIN ? ' disabled' : '') + '>&#9666;</button>' +
      '<h2 class="label"><span class="tile" aria-hidden="true">' + I.cal + '</span>' + MONTHS[calM] + ' ' + calY + '</h2>' +
      '<button type="button" class="pill" data-cal="1" aria-label="Next month"' + (iso(new Date(calY, calM + 1, 1)) > today ? ' disabled' : '') + '>&#9656;</button></div>' +
      '<div class="mgrid">' + ['MO','TU','WE','TH','FR','SA','SU'].map(function (w) { return '<span class="wd">' + w + '</span>'; }).join('');
    for (var i = 0; i < lead; i++) h += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var key = iso(new Date(calY, calM, d)), c = counts[key] || 0, cls = 'cday', a = 1, tip;
      if (key > today || key < MIN) { cls += ' future'; tip = 'out of reach'; }
      else if (!c && unread(key)) { cls += ' unknown'; tip = 'not read yet, choose it to travel there'; }
      else if (!c) { cls += ' none'; tip = 'no notes'; }
      else { a = 0.25 + 0.75 * Math.sqrt(c / mx); if (a > .6) cls += ' hot'; tip = plural(c, 'note'); }
      if (key === cur) cls += ' on';
      h += '<button type="button" class="' + cls + '"' + (cls.indexOf('future') < 0 ? ' data-go="' + key + '"' : ' disabled') +
        ' style="--pos:' + (calM * 9) + '% ' + (d * 3) + '%;--a:' + a.toFixed(2) + '" aria-label="' + long(key) + ', ' + tip + '" title="' + tip + '"><span>' + d + '</span></button>';
    }
    h += '</div><p class="cal-key"><span><i style="background:var(--heat);opacity:.35"></i>a few notes</span><span><i style="background:var(--heat)"></i>lots</span>' +
      '<span><i style="box-shadow:inset 0 0 0 1px var(--line2)"></i>none</span>' +
      (reach || gaps.length ? '<span><i style="outline:1.5px dashed var(--line2);outline-offset:-2px"></i>not read yet, tap one to travel there</span>' : '') + '</p></section>';
    return h;
  }
  dayEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cal]'); if (!b) return;
    calM += +b.getAttribute('data-cal');
    if (calM < 0) { calM = 11; calY--; } if (calM > 11) { calM = 0; calY++; }
    var box = $('calbox'); if (box) box.outerHTML = calendar();
  });

  function pickLead(notes) {
    var loved = notes.slice().sort(function (a, b) { return (b.likes - a.likes) || (b.restacks - a.restacks); });
    var lead = null;
    loved.forEach(function (n) { if (!lead && n.text.trim().length >= 12 && /[A-Za-z]/.test(n.text)) lead = n; });
    if (!lead) loved.forEach(function (n) { if (!lead && n.text.trim()) lead = n; });
    return { loved: loved, lead: lead };
  }

  /* a day with none of their own notes can still have restacks: other people's notes they passed on that day */
  function restackPanel(rs) {
    return '<section class="panel notes-panel"><h2 class="label"><span class="tile" aria-hidden="true">🔁</span>Restacked that day <em class="count">' + rs.length + '</em></h2><ol class="hours">' + rs.map(function (n) {
      var t = n.text.trim(), cut = t.length >= 595;
      return '<li><time>🔁</time>' + (t ? '<p>' + esc(t) + (cut ? '…' : '') + '</p>' : '<p class="pic">a picture, no words</p>') +
        (n.image ? '<img class="thumb" src="' + esc(n.image) + '" alt="" loading="lazy" decoding="async">' : '') +
        '<span class="meta"><span>a note by @' + esc(n.handle) + '</span><span>💗 ' + n.likes + '</span>' +
        '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">open &#8599;</a></span></li>';
    }).join('') + '</ol></section>';
  }
  function render(got, day) {
    var p = got.profile, handle = String(p.handle || ''), notes = got.notes;
    cur = day; who = handle; last = got; calY = parse(day).getFullYear(); calM = parse(day).getMonth();
    var d = parse(day), doy = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5) + 1;
    var m = moon(day), wd = d.toLocaleDateString('en-US', { weekday: 'long' });
    var profileUrl = 'https://substack.com/@' + encodeURIComponent(handle);

    var h = '<a class="who" href="' + profileUrl + '" target="_blank" rel="noopener">' + (p.photo_url ? '<img src="' + esc(p.photo_url) + '" alt="">' : '') +
      '<span><b>' + esc(p.name || handle) + '</b>@' + esc(handle) + '</span></a>' +
      '<header class="date"><h1 class="etch">' + long(day) + '</h1><p class="dateline"><span>🗓️ ' + wd + ', the ' + ordinal(doy) + ' day of ' + d.getFullYear() + '</span>' +
      '<span>⏳ ' + ago(day) + '</span><span class="moon">' + m.svg + m.name + ', ' + m.lit + '% lit</span>' +
      '<span>💌 ' + plural(notes.length, 'note') + '</span>' + (got.archive ? '<span>📚 from the Magick Mica archive</span>' : got.memory ? '<span>⚡ opened from the yearbook memory</span>' : '') + '</p></header>';

    var rs = got.restacks || [];
    if (!notes.length) {
      var msg;
      if (got.first && new Date(got.first) > parse(day)) msg = 'This is before ' + esc(p.name || '@' + handle) + '&rsquo;s first public note. The machine found the earliest one on ' + long(iso(new Date(got.first))) + '.';
      else if (got.capped) msg = 'The machine ran out of road before reaching this day. Try a date a little closer to now.';
      else if (rs.length) msg = 'None of @' + esc(handle) + '&rsquo;s own notes went out on ' + long(day) + ', but they restacked ' + plural(rs.length, 'note') + ' that day. Here they are.';
      else msg = 'No notes went out from @' + esc(handle) + ' on ' + long(day) + '. The page is kept blank.';
      /* the empty day: each era paints its own moving scene in .sky, and the jumps are lit up as buttons */
      var hop = function (when, back, hint) {
        return '<button type="button" class="hop" data-go="' + iso(new Date(when)) + '"><b>' + long(iso(new Date(when))) + '</b>' +
          '<span>' + hint + '</span><i class="go" aria-hidden="true">' + (back ? '&larr;' : '&rarr;') + '</i></button>';
      };
      var hops = (got.before ? hop(got.before, true, 'the nearest earlier day with notes') : '') +
        (got.after ? hop(got.after, false, 'the nearest later day with notes') : '') +
        (got.first && new Date(got.first) > parse(day) ? hop(got.first, false, 'their very first note') : '');
      h += '<div class="blank panel"><div class="sky" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '<span class="emoji" aria-hidden="true">' + I.blank + '</span><p class="blank-msg">' + msg + '</p>' +
        (hops ? '<p class="hop-cue">' + Wd.hopCue + '</p><div class="ledger hops">' + hops + '</div>' : '') + '</div>' + (rs.length ? restackPanel(rs) : '') + '<div style="max-width:32rem">' + calendar() + '</div>';
      return paint(h);
    }

    var pk = pickLead(notes), loved = pk.loved, lead = pk.lead;
    var plates = loved.filter(function (n) { return n.image; }).slice(0, 12);
    lastPlates = plates;

    var top = '';
    if (lead) {
      var glyph = !/[A-Za-z0-9]/.test(lead.text), sayTxt = lead.text.trim().replace(/\n{2,}/g, '\n');
      var size = glyph ? 'glyphs' : sayTxt.length <= 70 ? 's-big' : sayTxt.length <= 180 ? 's-mid' : 's-small';
      top += '<section class="saying panel"><h2 class="label"><span class="tile" aria-hidden="true">' + I.saying + '</span>' + Wd.saying + '</h2>' +
        '<blockquote class="' + size + '">' + esc(sayTxt) + '</blockquote>' +
        '<p class="attrib">' + (lead.noTime ? '' : 'Posted at ' + hm(lead.date) + ' &middot; ') + '💗 ' + lead.likes + ' &middot; <a href="' + esc(lead.url) + '" target="_blank" rel="noopener">read it on Substack &#8599;</a></p></section>';
    }
    top = top.replace(/<\/section>$/, '') + '<div class="save-row"><button class="btn" type="button" id="save">' + Wd.save + '</button><span class="fine">' + Wd.saveHint + '</span></div>' + (lead ? '</section>' : '');
    if (!lead) top = '<section class="saying panel">' + top + '</section>';
    h += '<div class="top">' + top + calendar() + '</div>';

    var left = '', right = '';
    if (plates.length) {
      left += '<section class="panel plates-panel"><h2 class="label"><span class="tile" aria-hidden="true">' + I.plates + '</span>' + Wd.plates + '</h2><div class="plates-body' + (plates.length <= 4 ? ' few' : '') + '"><div class="plates' + (plates.length === 1 ? ' one' : '') + '">' + plates.map(function (n, i) {
        var cap = n.text.trim();
        return '<figure class="plate"><a class="frame" href="' + esc(n.url) + '" target="_blank" rel="noopener" aria-label="Plate ' + ROMAN[i] + ', open on Substack">' +
          '<img src="' + esc(n.image) + '" alt="" loading="lazy" decoding="async"></a>' +
          '<button class="platesave" type="button" data-platesave="' + i + '" aria-label="Save plate ' + ROMAN[i] + ' as a picture">' + Wd.plateSave + '</button>' +
          '<figcaption><b>' + Wd.plate + ' ' + ROMAN[i] + '.</b>' + (cap ? esc(cap.length > 90 ? cap.slice(0, 88).replace(/\s+\S*$/, '') + '…' : cap) : (n.noTime ? 'a picture' : 'posted at ' + hm(n.date))) + '</figcaption></figure>';
      }).join('') + '</div>' + rail(T.slug) + '</div></section>';
    } else left += '<section class="panel rail-panel">' + rail(T.slug) + '</section>';
    var onward = '<nav class="onward" aria-label="Keep travelling"><span class="label"><span class="tile" aria-hidden="true">' + I.onward + '</span>' + Wd.onward + '</span>' +
      (yearBack(day) >= MIN ? '<button type="button" class="pill" data-go="' + yearBack(day) + '">⏪ Same day, a year earlier</button>' : '') +
      '<button type="button" class="pill" id="cp"><span>🔗 Copy a link to this day</span></button>' +
      '<a class="pill" href="' + profileUrl + '" target="_blank" rel="noopener">✨ @' + esc(handle) + ' on Substack &#8599;</a>' +
      '<button type="button" class="pill" id="again">' + I.who + ' Travel with someone else</button></nav>';

    right += '<section class="panel notes-panel"><h2 class="label"><span class="tile" aria-hidden="true">' + I.notes + '</span>' + Wd.notes + (notes.length && notes[0].noTime ? ', in order' : ', hour by hour') + ' <em class="count">' + notes.length + '</em></h2><ol class="hours">' + notes.map(function (n, idx) {
      var t = n.text.trim(), cut = t.length >= 595;
      return '<li><time datetime="' + esc(n.date) + '">' + (n.noTime ? '✦ ' + (idx + 1) : hm(n.date)) + '</time>' +
        (t ? '<p>' + esc(t) + (cut ? '…' : '') + '</p>' : '<p class="pic">a picture, no words</p>') +
        (n.image ? '<img class="thumb" src="' + esc(n.image) + '" alt="" loading="lazy" decoding="async">' : '') +
        '<span class="meta"><span>💗 ' + n.likes + '</span><span>🔁 ' + n.restacks + '</span>' + (n.replies == null ? '' : '<span>💬 ' + plural(n.replies, 'reply').replace('replys', 'replies') + '</span>') +
        '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + (cut ? 'read the rest' : 'open') + ' &#8599;</a></span></li>';
    }).join('') + '</ol></section>';

    h += '<div class="leaves' + (left ? '' : ' solo') + '">' + (left ? '<div class="col">' + left + '</div>' : '') + '<div class="col">' + right + '</div></div>' + onward;
    paint(h);
  }

  function paint(h) {
    dayEl.innerHTML = h;
    requestAnimationFrame(function () { railFocus(dayEl); });
    dayEl.querySelectorAll('img').forEach(function (im) {
      im.addEventListener('error', function () {
        if (im.closest('.frame')) { var e = document.createElement('div'); e.className = 'etched'; im.replaceWith(e); } else im.remove();
      });
    });
    dayEl.classList.remove('turning'); void dayEl.offsetWidth; dayEl.classList.add('turning');
    $('turn').hidden = false;
    $('prevL').textContent = short(shift(cur, -1));
    $('nextL').textContent = short(shift(cur, 1));
    $('next').disabled = cur >= TODAY();
    document.title = long(cur) + ' · @' + who + ' · ' + T.title;
    history.replaceState(null, '', '?u=' + encodeURIComponent(who) + '&d=' + cur);
    var sv = $('save');
    if (sv) sv.onclick = function () { saveCard(sv); };
    var cp = $('cp');
    if (cp) cp.onclick = function () {
      var l = link(who, cur);
      (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(function () { cp.firstChild.textContent = 'Copied ✓'; }, function () { prompt('Copy this link', l); });
    };
    var again = $('again');
    if (again) again.onclick = function () { $('handle').value = ''; $('handle').focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }

  dayEl.addEventListener('click', function (e) {
    var ps = e.target.closest('[data-platesave]');
    if (ps) { var pn = lastPlates[+ps.getAttribute('data-platesave')]; if (pn) savePlate(pn, +ps.getAttribute('data-platesave'), ps); return; }
    var b = e.target.closest('[data-go]'); if (b) { setWhen(b.getAttribute('data-go')); run(true); }
  });

  /* ---- the pictures: drawn in this era's colours ---- */
  function loadImg(src) {
    return new Promise(function (ok) {
      var im = new Image(), done = false;
      im.crossOrigin = 'anonymous';
      im.onload = function () { if (!done) { done = true; ok(im); } };
      im.onerror = function () { if (!done) { done = true; ok(null); } };
      setTimeout(function () { if (!done) { done = true; ok(null); } }, 5000);
      im.src = src;
    });
  }
  function wrap(g, text, maxW, maxLines) {
    var words = text.replace(/\s+/g, ' ').trim().split(' '), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; if (lines.length === maxLines) break; } else line = t;
    }
    if (lines.length < maxLines && line) lines.push(line);
    else if (lines.length === maxLines) { var l = lines[maxLines - 1]; while (g.measureText(l + '…').width > maxW && l.indexOf(' ') > 0) l = l.replace(/\s+\S*$/, ''); lines[maxLines - 1] = l + '…'; }
    return lines;
  }
  /* every line of a note, keeping its own line breaks */
  function wrapAll(g, text, maxW) {
    var out = [];
    text.split('\n').forEach(function (para) { if (para.trim()) out = out.concat(wrap(g, para, maxW, 999)); });
    return out;
  }
  function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function paintOf(g, c, x0, x1, y0, y1) {
    if (!Array.isArray(c)) return c;
    if (c.length === 1) return c[0];
    var gr = g.createLinearGradient(x0, y0 || 0, x1, y1 || 0);
    c.forEach(function (s, i) { gr.addColorStop(i / (c.length - 1), s); });
    return gr;
  }
  function spaced(g, text, x, y, sp) { if ('letterSpacing' in g) { g.letterSpacing = sp + 'px'; g.fillText(text, x, y); g.letterSpacing = '0px'; } else g.fillText(text, x, y); }
  var CAP = function (s) { return C.headCase ? s.toUpperCase() : s; };
  /* the background, the panel and the running head, shared by both pictures */
  function frameCard(g, W, H) {
    var F = C.fonts, P = C.panel, ins = P.inset;
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    if (C.backdrop) { g.save(); C.backdrop(g, W, H); g.restore(); }
    if (P.fill || P.stroke) {
      rr(g, ins, ins, W - ins * 2, H - ins * 2, P.radius);
      if (P.fill) { g.fillStyle = paintOf(g, P.fill, 0, W, 0, H); g.fill(); }
      if (P.stroke) { g.lineWidth = P.width; g.strokeStyle = paintOf(g, P.stroke, ins, W - ins); g.stroke(); }
    }
    if (C.panelDecor) { g.save(); C.panelDecor(g, W, H); g.restore(); }
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = C.head; g.font = '600 22px ' + F.display; spaced(g, T.badge + '  ' + CAP(T.title), 96, 128, 3);
  }
  function frame(g, x, y, sz, im, tilt, chin) {
    var Fm = C.frame, pd = Fm.chin ? Math.round(Fm.pad * sz / 800) : Fm.pad;
    g.save(); g.translate(x + sz / 2, y + sz / 2); g.rotate(tilt * (Fm.tilt == null ? 1 : Fm.tilt)); g.translate(-sz / 2, -sz / 2);
    if (Fm.shadow) { g.shadowColor = Fm.shadow; g.shadowBlur = Fm.blur == null ? 36 : Fm.blur; g.shadowOffsetX = Fm.dx || 0; g.shadowOffsetY = Fm.dy || 0; }
    var fh = sz + (chin || 0);
    rr(g, 0, 0, sz, fh, Fm.radius); g.fillStyle = Fm.fill; g.fill(); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = g.shadowOffsetY = 0;
    g.save(); rr(g, pd, pd, sz - pd * 2, sz - pd * 2, Math.max(0, Fm.radius - pd)); g.clip();
    if (im) { var sq = Math.min(im.naturalWidth, im.naturalHeight); g.drawImage(im, (im.naturalWidth - sq) / 2, (im.naturalHeight - sq) / 2, sq, sq, pd, pd, sz - pd * 2, sz - pd * 2); }
    else { g.fillStyle = paintOf(g, C.title, 0, sz); g.globalAlpha = .35; g.fillRect(0, 0, sz, sz); g.globalAlpha = 1; g.fillStyle = C.text; g.textAlign = 'center'; g.font = '600 34px ' + C.fonts.display; g.fillText('✦ a picture ✦', sz / 2, sz / 2); g.textAlign = 'left'; }
    g.restore();
    if (Fm.stroke) { rr(g, 0, 0, sz, fh, Fm.radius); g.lineWidth = Fm.width; g.strokeStyle = paintOf(g, Fm.stroke, 0, sz); g.stroke(); }
    if (C.frameDecor) C.frameDecor(g, sz, fh);
    g.restore();
  }
  function footer(g, W, line, name) {
    var F = C.fonts;
    if (name != null) { g.fillStyle = C.text; var sz = 34; g.font = '700 ' + sz + 'px ' + F.display; while (g.measureText(name).width > W - 192 && sz > 18) { sz -= 2; g.font = '700 ' + sz + 'px ' + F.display; } g.fillText(name, 96, 1186); }
    g.fillStyle = C.muted; g.font = '500 25px ' + F.sans; g.fillText(line, 96, 1228);
    var url = CAP('magickmica.github.io/' + here.replace(/\.html$/, '')), us = 20;
    g.fillStyle = C.link; g.font = '600 20px ' + F.display;
    while (g.measureText(url).width + url.length * 2 > W - 192 && us > 10) { us -= 1; g.font = '600 ' + us + 'px ' + F.display; }
    spaced(g, url, 96, 1266, 2);
  }
  /* what goes in the spare room of a card: up to three more notes from the day, then a clock strip of when the notes went up.
     Returns its height (0 when nothing fits) and a draw(g, top) that paints it. */
  function fillers(g, notes, lead, room) {
    var F = C.fonts, W = 1080, L = 96, R = W - 96, parts = [], h = 0, RULE = 34, mid = C.quoteAlign === 'center', ax = mid ? W / 2 : L;
    if (room < 150) return { h: 0 };
    var marks = C.quoteMarks !== false, others = pickLead(notes).loved.filter(function (n) { return n !== lead && n.text.trim().length >= 12 && /[A-Za-z]/.test(n.text); });
    var times = notes.filter(function (n) { return !n.noTime && !isNaN(new Date(n.date)); }), clockH = times.length ? 140 : 0;
    var used = RULE, said = [];
    for (var i = 0; i < others.length && said.length < 3; i++) {
      g.font = C.quote + ' 34px ' + F.serif;
      var t = others[i].text.trim().replace(/\s+/g, ' '), lines = wrap(g, marks ? '“' + t + '”' : t, R - L, 3);
      var nh = (said.length ? 30 : 44) + lines.length * 40 + 30;
      if (used + nh > room) break;
      said.push({ n: others[i], lines: lines }); used += nh;
    }
    if (said.length) { parts.push('said'); h = used; }
    if (clockH && h + (h ? 40 : RULE) + clockH <= room) { h += (h ? 40 : RULE) + clockH; parts.push('clock'); }
    if (!parts.length) return { h: 0 };
    return { h: h, draw: function (g, y) {
      g.save(); g.textAlign = 'left';
      g.strokeStyle = C.muted; g.globalAlpha = .45; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); g.globalAlpha = 1;
      y += RULE;
      if (parts[0] === 'said') {
        g.textAlign = mid ? 'center' : 'left';
        g.fillStyle = C.head; g.font = '600 20px ' + F.display; spaced(g, '💬  ' + CAP('Also said that day'), ax, y + 14, 3); y += 44;
        said.forEach(function (s, k) {
          if (k) y += 30;
          g.fillStyle = C.text; g.font = C.quote + ' 34px ' + F.serif;
          s.lines.forEach(function (l) { y += 40; g.fillText(l, ax, y - 8); });
          g.fillStyle = C.muted; g.font = '500 22px ' + F.sans;
          g.fillText((s.n.noTime ? '' : hm(s.n.date) + '  ·  ') + '💗 ' + s.n.likes, ax, y + 24); y += 30;
        });
        y += 40; g.textAlign = 'left';
      }
      if (parts.indexOf('clock') >= 0) {
        g.fillStyle = C.head; g.font = '600 20px ' + F.display; spaced(g, '🕰️  ' + CAP('The day on the clock'), L, y + 14, 3);
        var ty = y + 76, hr = function (n) { var d = new Date(n.date); return d.getHours() + d.getMinutes() / 60; };
        g.strokeStyle = C.muted; g.lineWidth = 2; g.beginPath(); g.moveTo(L, ty); g.lineTo(R, ty); g.stroke();
        g.font = '500 20px ' + F.sans; g.fillStyle = C.muted;
        ['midnight', '6 AM', 'noon', '6 PM', 'midnight'].forEach(function (lab, k) {
          var x = L + (R - L) * k / 4; g.beginPath(); g.moveTo(x, ty - 8); g.lineTo(x, ty + 8); g.stroke();
          g.textAlign = k === 0 ? 'left' : k === 4 ? 'right' : 'center'; g.fillText(lab, x, ty + 42);
        });
        g.textAlign = 'left';
        times.slice().sort(function (a, b) { return a.likes - b.likes; }).forEach(function (n) {
          var x = L + (R - L) * hr(n) / 24, r = Math.min(18, 7 + Math.sqrt(n.likes || 0) * 1.6);
          g.beginPath(); g.arc(x, ty, r, 0, Math.PI * 2); g.fillStyle = n === lead ? C.accent : C.muted; g.globalAlpha = n === lead ? 1 : .7; g.fill(); g.globalAlpha = 1;
        });
        if (lead && !lead.noTime && times.indexOf(lead) >= 0) {   /* name the time of the note on the card */
          var lx = Math.max(L + 50, Math.min(R - 50, L + (R - L) * hr(lead) / 24));
          g.fillStyle = C.accent; g.font = '600 22px ' + F.sans; g.textAlign = 'center'; g.fillText(hm(lead.date), lx, ty - 28); g.textAlign = 'left';
        }
      }
      g.restore();
    } };
  }
  function drawCard(g, W, H, got, day, pics) {
    var F = C.fonts, notes = got.notes, p = got.profile, handle = String(p.handle || ''), d = parse(day), m = moon(day);
    frameCard(g, W, H);
    var title = long(day), size = 96;
    do { g.font = C.titleWeight + ' ' + size + 'px ' + (F.title || F.display); size -= 4; } while (g.measureText(title).width > W - 192 && size > 36);
    g.fillStyle = paintOf(g, C.title, 96, 96 + g.measureText(title).width); g.fillText(title, 96, 250);
    var chips = ['🗓️ ' + d.toLocaleDateString('en-US', { weekday: 'long' }), '⏳ ' + ago(day), '🌙 ' + m.name], cx = 96, Ch = C.chip;
    g.font = '500 24px ' + F.sans;
    chips.forEach(function (c) {
      var w = g.measureText(c).width + 36;
      if (cx + w > W - 96) return;
      rr(g, cx, 284, w, 46, Ch.radius); g.fillStyle = Ch.fill; g.fill(); g.lineWidth = 1.5; g.strokeStyle = Ch.stroke; g.stroke();
      g.fillStyle = Ch.text; g.fillText(c, cx + 18, 316); cx += w + 12;
    });
    /* the quote is sized to fit, so the whole note shows (it only gets cut if it can't fit even small) */
    var lead = pickLead(notes).lead, QB = C.quoteBox || null, lead2 = C.quoteLead || 1.1;
    var n = pics.length, gap = 24, full = n ? Math.min(n === 1 ? 430 : n === 2 ? 380 : 282, (W - 192 - gap * (n - 1)) / n) : 0;
    var qx = 96 + (QB ? QB.pad : 0), qw = W - 192 - (QB ? QB.pad * 2 : 0), extra = QB ? QB.top + QB.bottom : 88, mid = C.quoteAlign === 'center', orn = C.quoteOrnament || '';
    var TOP = 372, BOTTOM = 1146, size2 = full, chin = 0, qs = 0, lines = [], quoteH = 0, said = '';
    if (lead) { said = lead.text.trim().replace(/\n{2,}/g, '\n'); if (C.quoteMarks !== false) said = '“' + said + '”'; said = orn + said; }
    /* a long note gets smaller pictures before its words get small */
    var tries = n && lead ? [1, .78, .6] : [1];
    for (var t = 0; t < tries.length; t++) {
      size2 = Math.round(full * tries[t]); chin = n ? Math.round((C.frame.chin || 0) * size2 / 800) : 0;
      var avail = BOTTOM - TOP - (n ? (lead ? 46 : 0) + size2 + chin : 0), floor = t === tries.length - 1 ? 22 : 30;
      if (!lead) break;
      for (qs = n ? 58 : 84; qs >= floor; qs -= 2) {
        g.font = C.quote + ' ' + qs + 'px ' + F.serif;
        lines = wrapAll(g, said, qw);
        quoteH = extra + lines.length * qs * lead2;
        if (quoteH <= avail && lines.every(function (l) { return g.measureText(l).width <= qw; })) break;
      }
      if (qs >= floor) break;
    }
    if (lead && qs < 22) {   /* a very long note: the smallest size, cut where it runs out of room */
      qs = 22; g.font = C.quote + ' ' + qs + 'px ' + F.serif;
      var fits = Math.max(1, Math.floor((avail - extra) / (qs * lead2)));
      lines = wrap(g, said.replace(/\n/g, ' '), qw, fits); quoteH = extra + lines.length * qs * lead2;
    }
    var block = (lead ? quoteH : 0) + (n ? (lead ? 46 : 0) + size2 + chin : 0);
    /* a card with room to spare (a short note, no pictures) gets more of the day: other notes and a clock of when they were posted */
    var more = fillers(g, notes, lead, BOTTOM - TOP - block - 60);
    if (more.h) block += 60 + more.h;
    var y = TOP + Math.max(0, (BOTTOM - TOP - block) / 2), yq = y;
    if (lead && QB) {   /* this era draws the quote inside its own window, the way the page shows it */
      g.save(); QB.draw(g, 96, y, W - 192, quoteH, { label: I.saying + '  ' + CAP(Wd.saying), meta: (lead.noTime ? '' : 'Posted at ' + hm(lead.date) + '  ·  ') + '💗 ' + lead.likes, F: F }); g.restore();
      g.textAlign = 'left'; g.fillStyle = C.text; g.font = C.quote + ' ' + qs + 'px ' + F.serif;
      lines.forEach(function (l, k) { g.fillText(l, qx, y + QB.top + qs * 0.9 + k * qs * lead2); });
      y += quoteH + 46;
    } else if (lead) {
      var ax = mid ? W / 2 : 96; g.textAlign = mid ? 'center' : 'left';
      g.fillStyle = C.head; g.font = '600 20px ' + F.display; spaced(g, I.saying + '  ' + CAP(Wd.saying), ax, y, 3);
      g.fillStyle = C.text; g.font = C.quote + ' ' + qs + 'px ' + F.serif;
      y += qs + 16;
      lines.forEach(function (l, k) {
        if (k === 0 && orn && l.indexOf(orn) === 0) {   /* this era's ornament, in its accent colour, the way the page shows it */
          var lx = mid ? W / 2 - g.measureText(l).width / 2 : 96, ow = g.measureText(orn).width;
          g.textAlign = 'left'; g.fillStyle = C.accent; g.fillText(orn, lx, y); g.fillStyle = C.text; g.fillText(l.slice(orn.length), lx + ow, y); g.textAlign = mid ? 'center' : 'left';
        } else g.fillText(l, ax, y);
        y += qs * lead2;
      });
      g.fillStyle = C.muted; g.font = '500 26px ' + F.sans;
      g.fillText((lead.noTime ? '' : 'Posted at ' + hm(lead.date) + '  ·  ') + '💗 ' + lead.likes, ax, y - qs * lead2 + 56);
      g.textAlign = 'left';
      y += 46 - qs * 0.6;
    }
    if (n) {
      var x0 = (W - (size2 * n + gap * (n - 1))) / 2;
      pics.forEach(function (im, i) { frame(g, x0 + i * (size2 + gap), y, size2, im, (i - (n - 1) / 2) * 0.03, chin); });
      y += size2 + chin;
    } else if (lead) y = yq + quoteH;
    if (more.h) more.draw(g, y + 60);
    footer(g, W, '@' + handle + '  ·  💌 ' + plural(notes.length, 'note') + ' that day', p.name || handle);
    if (C.overlay) { g.save(); C.overlay(g, W, H); g.restore(); }
  }
  function drawPlate(g, W, H, n, idx, im) {
    var F = C.fonts, p = last.profile, handle = String(p.handle || '');
    frameCard(g, W, H);
    g.fillStyle = C.accent; g.font = '700 26px ' + F.display; spaced(g, I.plates + '  ' + Wd.plate + ' ' + ROMAN[idx] + '.', 96, 192, 4);
    var title = long(cur), size = 60;
    do { g.font = C.titleWeight + ' ' + size + 'px ' + (F.title || F.display); size -= 4; } while (g.measureText(title).width > W - 192 && size > 30);
    g.fillStyle = paintOf(g, C.title, 96, 96 + g.measureText(title).width); g.fillText(title, 96, 262);
    /* the caption gets as much of the note as fits: the picture shrinks first, then the words; a note too long for even that
       is cut at the end of a sentence where one is close, so it reads as a thought and not a sentence chopped in half */
    var cap = n.text.trim().replace(/\n{2,}/g, '\n'), lines = [], ch = C.frame.chin || 0, y = 300, LIMIT = 1180, qm = C.quoteMarks !== false;
    var sz = 800 - ch, fs = 46, lh = 52;
    if (cap) {
      var said = qm ? '“' + cap + '”' : cap, done = false, sizes = [46, 42, 38, 34], pics = [720, 660, 600, 540, 480];
      for (var a = 0; a < sizes.length && !done; a++) for (var b = 0; b < pics.length && !done; b++) {
        fs = sizes[a]; lh = Math.round(fs * 1.16); sz = pics[b] - ch;
        g.font = C.quote + ' ' + fs + 'px ' + F.serif; lines = wrapAll(g, said, W - 192);
        if (y + sz + ch + 70 + (lines.length - 1) * lh <= LIMIT) done = true;
      }
      if (!done) {   /* still too long: smallest picture and words, as many lines as fit */
        fs = 34; lh = 40; sz = 600 - ch; g.font = C.quote + ' ' + fs + 'px ' + F.serif;
        var all = wrapAll(g, said, W - 192), fit = Math.max(1, Math.floor((LIMIT - (y + sz + ch + 70)) / lh) + 1);
        lines = all.slice(0, fit);
        if (all.length > fit) {
        var tail = lines.slice(-2).join(' '), cut = Math.max(tail.lastIndexOf('. '), tail.lastIndexOf('! '), tail.lastIndexOf('? '));
        var lastEnd = /[.!?]$/.test(lines[lines.length - 1]);
        if (!lastEnd && cut > tail.length * 0.25 && lines.length > 2) {   /* end on the sentence that finishes in the last two lines */
          var keep = lines.slice(0, -2), rest = tail.slice(0, cut + 1);
          lines = keep.concat(wrap(g, rest + ' …', W - 192, 2));
        } else if (!lastEnd) {
          var l = lines[lines.length - 1]; while (g.measureText(l + '…').width > W - 192 && l.indexOf(' ') > 0) l = l.replace(/\s+\S*$/, '');
          lines[lines.length - 1] = l + '…';
        } else lines[lines.length - 1] += ' …';
        }
      }
    }
    frame(g, (W - sz) / 2, y, sz, im, -0.02, ch);
    g.fillStyle = C.text; g.font = C.quote + ' ' + fs + 'px ' + F.serif;
    lines.forEach(function (l, i) { g.fillText(l, 96, y + sz + ch + 70 + i * lh); });
    footer(g, W, '@' + handle + (n.noTime ? '' : '  ·  ' + hm(n.date)) + '  ·  💗 ' + n.likes, null);
    if (C.overlay) { g.save(); C.overlay(g, W, H); g.restore(); }
  }
  async function saveCard(btn) {
    if (!last || !last.notes.length) return;
    var was = btn.innerHTML; btn.disabled = true; btn.textContent = 'Drawing your card…';
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      var loved = last.notes.filter(function (n) { return n.image; }).sort(function (a, b) { return b.likes - a.likes; }).slice(0, 3);
      var pics = (await Promise.all(loved.map(function (n) { return loadImg(n.image); }))).filter(Boolean);
      var Wc = 1080, Hc = 1350, cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc;
      drawCard(cv.getContext('2d'), Wc, Hc, last, cur, pics);
      var blob = await new Promise(function (ok) { try { cv.toBlob(ok, 'image/png'); } catch (e) { ok(null); } });
      if (!blob) { drawCard(cv.getContext('2d'), Wc, Hc, last, cur, []); blob = await new Promise(function (ok) { cv.toBlob(ok, 'image/png'); }); }
      deliver(blob, 'time-travel-' + T.slug + '-' + who + '-' + cur + '.png');
    } finally { btn.disabled = false; btn.innerHTML = was; }
  }
  function deliver(blob, name) {
    var file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
    var phone = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || (navigator.maxTouchPoints > 0 && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));
    var download = function () { var l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 4000); };
    if (phone && file && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).catch(function (e) { if (!e || e.name !== 'AbortError') download(); });
    download();
  }
  function bigImg(src) {
    var m = /^https:\/\/substackcdn\.com\/image\/fetch\/[^/]*\/(https?%3A.*)$/.exec(src || ''), raw = m ? decodeURIComponent(m[1]) : src;
    return 'https://substackcdn.com/image/fetch/w_1000,h_1000,c_fill,f_jpg,q_auto:good/' + encodeURIComponent(raw);
  }
  async function savePlate(n, idx, btn) {
    if (btn.disabled || !last) return;
    btn.disabled = true; var old = btn.textContent; btn.textContent = 'Printing…';
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      var im = await loadImg(bigImg(n.image)) || await loadImg(n.image);
      var Wc = 1080, Hc = 1350, cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc;
      drawPlate(cv.getContext('2d'), Wc, Hc, n, idx, im);
      var blob = await new Promise(function (ok) { try { cv.toBlob(ok, 'image/png'); } catch (e) { ok(null); } });
      if (!blob) { drawPlate(cv.getContext('2d'), Wc, Hc, n, idx, null); blob = await new Promise(function (ok) { cv.toBlob(ok, 'image/png'); }); }
      await deliver(blob, 'plate-' + ROMAN[idx].toLowerCase() + '-' + T.slug + '-' + who + '-' + cur + '.png');
      old = 'Saved ✓';
    } catch (e) { alert('The plate didn\'t save (' + (e.message || e) + '). A screenshot works too ✦'); }
    finally { btn.disabled = false; btn.textContent = old; }
  }

  /* ---- Magick Mica's own notes come from the site's archive ---- */
  var ARCH = null;
  function isMica(input) {
    return String(input || '').toLowerCase().replace(/^.*substack\.com\/@/, '').replace(/^@/, '').replace(/[\/?#].*$/, '').trim() === 'magickmica';
  }
  function archive() {
    return ARCH || (ARCH = new Promise(function (ok) {
      if (window.MM_NOTES) return ok(window.MM_NOTES);
      var sc = document.createElement('script'); sc.src = 'explore/notes-data.js';
      sc.onload = function () { ok(window.MM_NOTES || null); }; sc.onerror = function () { ok(null); };
      document.head.appendChild(sc); setTimeout(function () { ok(null); }, 20000);
    }));
  }
  async function fromArchive(day) {
    var A = await archive();
    if (!A || !A.notes || !A.built || day >= A.built.slice(0, 10)) return null;
    var all = A.notes.map(function (n) {
      return { id: n[0], day: n[1], date: n[1] + 'T12:00:00', noTime: true, text: n[2] || '', likes: n[5] || 0, restacks: n[6] || 0, replies: null,
        image: n[3] ? (/^https?:/.test(n[3]) ? n[3] : A.img + n[3]) : null, url: 'https://substack.com/@magickmica/note/c-' + n[0] };
    }).sort(function (a, b) { return a.id - b.id; });
    var before = null, after = null;
    all.forEach(function (n) { if (n.day < day) before = n.date; else if (n.day > day && !after) after = n.date; });
    return { profile: { handle: 'magickmica', name: 'Magick Mica', photo_url: 'magickmica-character-logo.png' }, archive: true,
      notes: all.filter(function (n) { return n.day === day; }), all: all, before: before, after: after,
      first: all.length ? all[0].date : null, reach: null, capped: false };
  }

  /* ---- the yearbook memory (same as time-machine.html) ---- */
  var MEM = 'https://yearbook-memory.magickmica.workers.dev/m', memMiss = {}, memSaved = {}, memGot = {};
  var SAFE_IMG = /^https:\/\/([\w-]+\.)*(substack\.com|substackcdn\.com|s3\.amazonaws\.com)\//;
  function safeImg(u) { return typeof u === 'string' && SAFE_IMG.test(u) ? u : null; }
  function plainHandle(input) {
    var h = String(input || '').toLowerCase().replace(/^.*substack\.com\/@/, '').replace(/^@/, '').replace(/[\/?#].*$/, '').trim();
    return /^[a-z0-9_.-]{1,64}$/.test(h) ? h : null;
  }
  async function fromMemory(input, day) {
    var h = plainHandle(input), y = +day.slice(0, 4), k = h && 'notes:' + y + ':' + h;
    if (!k || y !== +TODAY().slice(0, 4) || memMiss[k] || !window.DecompressionStream) return null;
    try {
      var rec, at;
      if (memGot[k]) { rec = memGot[k].rec; at = memGot[k].at; }
      else {
        var r = await Promise.race([fetch(MEM + '?k=' + encodeURIComponent(k), { credentials: 'omit' }),
          new Promise(function (_, rej) { setTimeout(function () { rej(new Error('slow')); }, 5000); })]);
        if (r.status === 404) memMiss[k] = 1;
        if (!r.ok) return null;
        rec = JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text());
        at = +r.headers.get('X-Saved-At') || 0;
        memGot[k] = { rec: rec, at: at };
      }
      if (!rec || rec.v !== 1 || rec.year !== y || String(rec.handle || '').toLowerCase() !== h || !rec.profile || rec.partial || !Array.isArray(rec.notes)) return null;
      if (!at || day >= iso(new Date(at - 864e5))) return null;
      var P = rec.profile;
      var all = rec.notes.filter(function (n) { return n && /^\d+$/.test(String(n.id)) && typeof n.date === 'string' && !isNaN(new Date(n.date)); }).map(function (n) {
        return { id: n.id, date: n.date, text: String(n.text || '').slice(0, 600), likes: +n.likes || 0, restacks: +n.restacks || 0, replies: +n.replies || 0,
          image: safeImg(n.image), url: 'https://substack.com/@' + h + '/note/c-' + n.id };
      }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      var before = null, after = null;
      all.forEach(function (n) { var d = iso(new Date(n.date)); if (d < day) before = n.date; else if (d > day && !after) after = n.date; });
      return { profile: { id: P.id, handle: String(P.handle || h).slice(0, 64), name: String(P.name || '').slice(0, 120), photo_url: safeImg(P.photo_url) },
        notes: all.filter(function (n) { return iso(new Date(n.date)) === day; }), all: all, before: before, after: after,
        first: null, reach: new Date(y, 0, 1).toISOString(), capped: false, memory: true };
    } catch (e) { return null; }
  }
  function saveYear(input, got) {
    var h = plainHandle(input), y = +TODAY().slice(0, 4), k = h && 'notes:' + y + ':' + h, start = new Date(y, 0, 1);
    if (!k || memSaved[k] || got.memory || got.archive || got.capped || !got.profile || got.profile.id == null || !window.CompressionStream) return;
    if (got.reach && new Date(got.reach) >= start) return;
    if (got.gaps && got.gaps.length) return;   /* leapt over part of the year: not a whole year */
    memSaved[k] = 1;
    var rec = { v: 1, year: y, handle: h, partial: false,
      profile: { id: got.profile.id, handle: String(got.profile.handle || h).slice(0, 64), name: String(got.profile.name || '').slice(0, 120), photo_url: safeImg(got.profile.photo_url) },
      notes: got.all.filter(function (n) { var d = new Date(n.date); return d >= start && d.getFullYear() === y; }).map(function (n) {
        return { id: n.id, date: n.date, text: String(n.text || '').slice(0, 500), likes: n.likes || 0, restacks: n.restacks || 0, replies: n.replies || 0, image: n.image || null };
      }) };
    if (!rec.notes.length) return;
    new Response(new Blob([JSON.stringify(rec)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().then(function (gz) {
      return fetch(MEM + '?k=' + encodeURIComponent(k), { method: 'POST', body: gz, headers: { 'Content-Type': 'text/plain' }, credentials: 'omit' });
    }).catch(function () {});
  }

  /* ---- the lever ---- */
  var busy = false;
  async function run(scroll) {
    var input = $('handle').value.trim(), day = $('when').value;
    if (busy) return;
    if (!input) { say('Whose notes? Type a Substack handle first.', true); $('handle').focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { say('Which day? Pick a year, month and day to travel to.', true); return; }
    if (day > TODAY()) { say('The machine only travels backwards. Pick today or a day before it.', true); return; }
    if (day < MIN) { say('Substack Notes began in April 2023, so the machine can\'t go further back than ' + long(MIN) + '.', true); return; }
    busy = true; $('go').disabled = $('prev').disabled = $('next').disabled = true; meter(3);
    say('');
    try {
      $('passing').textContent = 'Today'; $('passN').textContent = 'winding the hands back to ' + long(day) + '…';
      var got = (isMica(input) && await fromArchive(day)) || await fromMemory(input, day);
      if (!got) { got = await W.travel(input, day, { say: function () {}, meter: meter, progress: passing }); saveYear(input, got); }
      /* none of their own notes that day: look for what they restacked instead */
      if (!got.notes.length && !got.archive && !got.capped && got.profile && got.profile.id != null && W.restacks) {
        $('passN').textContent = 'no notes of their own that day, so looking for restacks…';
        try { got = Object.assign({}, got, { restacks: await W.restacks(got.profile, day) }); } catch (e) {}
      }
      meter(100); say('');
      render(got, day);
      if (scroll !== false) dayEl.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } catch (e) {
      if (!e.notFound && !e.net) {
        if (window.console) console.error(e);
        say('Something in the machine jammed (' + (e && e.message || e) + '). Please send Magick Mica a screenshot of this message.', true);
      } else {
        say(e.notFound ? 'Couldn\'t find "' + input + '". Check the handle: it\'s the part after the @ on a Substack profile.'
                       : 'The signal is fuzzy right now: Substack didn\'t answer. Wait a minute and try again.' +
                         (W.relayReport() ? '\n\n(details: ' + W.relayReport() + ')' : ''), true);
      }
    } finally {
      busy = false; $('go').disabled = $('prev').disabled = false; if (cur) $('next').disabled = cur >= TODAY();
      setTimeout(function () { meter(null); }, 600);
    }
  }

  /* ---- picking the day ---- */
  var firstYear = +MIN.slice(0, 4), selY, selM, selD;
  function daysIn(y, m) { return new Date(y, m + 1, 0).getDate(); }
  function drawPicker() {
    var t = parse(TODAY()), ty = t.getFullYear(), html = '';
    for (var y = firstYear; y <= ty; y++) html += '<button type="button" data-y="' + y + '" aria-pressed="' + (y === selY) + '">' + y + '</button>';
    $('years').innerHTML = html;
    var mh = '';
    for (var m = 0; m < 12; m++) {
      var off = (selY === ty && m > t.getMonth()) || (selY === firstYear && m < +MIN.slice(5, 7) - 1);
      mh += '<option value="' + m + '"' + (off ? ' disabled' : '') + (m === selM ? ' selected' : '') + '>' + MONTHS[m] + '</option>';
    }
    $('month').innerHTML = mh;
    var dh = '', n = daysIn(selY, selM);
    for (var d = 1; d <= n; d++) {
      var offd = selY === ty && selM === t.getMonth() && d > t.getDate();
      dh += '<option value="' + d + '"' + (offd ? ' disabled' : '') + (d === selD ? ' selected' : '') + '>' + d + '</option>';
    }
    $('dayn').innerHTML = dh;
    var v = iso(new Date(selY, selM, selD));
    $('when').value = v;
    $('dest').innerHTML = 'You&rsquo;ll travel to <b>' + parse(v).toLocaleDateString('en-US', { weekday: 'long' }) + ', ' + long(v) + '</b>, ' + ago(v) + '.';
  }
  function setWhen(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
    if (v > TODAY()) v = TODAY();
    if (v < MIN) v = MIN;
    var d = parse(v); selY = d.getFullYear(); selM = d.getMonth(); selD = d.getDate();
    drawPicker();
  }
  function pick(y, m, d) { d = Math.min(d, daysIn(y, m)); setWhen(iso(new Date(y, m, d))); }
  $('years').addEventListener('click', function (e) { var b = e.target.closest('[data-y]'); if (b) pick(+b.getAttribute('data-y'), selM, selD); });
  $('month').onchange = function () { pick(selY, +this.value, selD); };
  $('dayn').onchange = function () { pick(selY, selM, +this.value); };
  $('dial').addEventListener('submit', function (e) { e.preventDefault(); run(); });
  var warmFor = '', warmT = null;
  function warm() {
    var input = $('handle').value.trim(), day = $('when').value;
    if (busy || !input || input.length < 2 || isMica(input) || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day > TODAY() || day < MIN) return;
    var k = input.toLowerCase() + '|' + day;
    if (k === warmFor) return;
    warmFor = k;
    fromMemory(input, day).then(function (m) { return m || W.travel(input, day); }).catch(function () { if (warmFor === k) warmFor = ''; });
  }
  function warmSoon() { clearTimeout(warmT); warmT = setTimeout(warm, 1200); }
  $('handle').addEventListener('input', warmSoon);
  $('handle').addEventListener('change', warm);
  ['years', 'month', 'dayn'].forEach(function (id) { $(id).addEventListener(id === 'years' ? 'click' : 'change', warmSoon); });
  document.querySelectorAll('.quick button').forEach(function (b) {
    b.onclick = function () {
      var d = new Date(), k = b.getAttribute('data-ago');
      if (k === 'y1') d.setFullYear(d.getFullYear() - 1);
      if (k === 'm6') d.setMonth(d.getMonth() - 6);
      if (k === 'm1') d.setMonth(d.getMonth() - 1);
      if (k === 'w1') d.setDate(d.getDate() - 7);
      if (k === 'rand') { var lo = parse(MIN).getTime(); d = new Date(lo + Math.random() * (Date.now() - lo)); }
      setWhen(iso(d));
      if ($('handle').value.trim()) run(); else $('handle').focus();
    };
  });
  $('prev').onclick = function () { if (cur) { setWhen(shift(cur, -1)); run(false); } };
  $('next').onclick = function () { if (cur && cur < TODAY()) { setWhen(shift(cur, 1)); run(false); } };
  document.addEventListener('keydown', function (e) {
    if (!cur || (e.target.closest && e.target.closest('input,textarea,select'))) return;
    if (e.key === 'ArrowLeft' && !e.altKey) $('prev').click();
    if (e.key === 'ArrowRight' && !e.altKey) $('next').click();
  });

  var q = new URLSearchParams(location.search);
  if (q.get('u')) $('handle').value = q.get('u');
  var dq = q.get('d') || q.get('date');
  if (dq && /^\d{4}-\d{2}-\d{2}$/.test(dq)) setWhen(dq);
  else { var y1 = new Date(); y1.setFullYear(y1.getFullYear() - 1); setWhen(iso(y1)); }
  if (q.get('u') && dq) run();
  /* test hook: lets a local check paint a made-up day without the network */
  window.TMRetro.render = render; window.TMRetro.drawCard = function (cv, pics) { drawCard(cv.getContext('2d'), cv.width, cv.height, last, cur, pics || []); };
  window.TMRetro.drawPlate = function (cv, i, im) { drawPlate(cv.getContext('2d'), cv.width, cv.height, lastPlates[i], i, im || null); };
})();

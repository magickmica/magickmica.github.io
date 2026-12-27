/* mm-glow.js · the code-drawn openings for Notes, Y3K Magazine and Articles.
   Every pixel of each scene is drawn here on a <canvas> or built from the
   page's own data (NOTES, POSTS, or the issue cards the build writes), so it
   stays right after every site update without anyone touching it.
   One scene per page, picked by <header class="gx" data-glow="...">.
   Respects prefers-reduced-motion: the first frame is already the finished
   picture, and nothing moves on its own. */
(function () {
  'use strict';
  var hero = document.querySelector('.gx[data-glow]');
  if (!hero) return;
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var TAU = Math.PI * 2;

  /* ---------------------------------------------------------------- helpers */
  function $(s, r) { return (r || document).querySelector(s); }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function countUp(el, to, suffix) {
    if (!el) return;
    suffix = suffix || '';
    if (REDUCED) { el.textContent = fmt(to) + suffix; return; }
    var t0 = null, dur = 1400;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(to * e) + suffix;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function niceDate(d) {
    return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  /* a canvas that fills the hero, resized with it, and a loop that only runs
     while the hero is on screen and the tab is visible */
  function stageCanvas(draw, onResize) {
    var cv = $('.gx-cv', hero), ctx = cv.getContext('2d');
    var W = 0, H = 0, running = false, visible = true, raf = 0, t0 = performance.now();
    function size() {
      var r = hero.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = W * DPR; cv.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (onResize) onResize(W, H);
      draw(ctx, W, H, (performance.now() - t0) / 1000);
    }
    function frame(now) {
      raf = 0;
      if (!running) return;
      draw(ctx, W, H, (now - t0) / 1000);
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      var want = visible && !document.hidden && !REDUCED;
      if (want && !running) { running = true; raf = requestAnimationFrame(frame); }
      if (!want) running = false;
    }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 120); });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }).observe(hero);
    }
    size(); sync();
    return { redraw: function () { draw(ctx, W, H, (performance.now() - t0) / 1000); }, size: size };
  }
  /* a sprite: one soft glowing dot, drawn once and stamped many times */
  function glowSprite(color, r) {
    var c = document.createElement('canvas'), s = r * 2;
    c.width = c.height = s;
    var g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.18, color); gr.addColorStop(.5, color.replace(/[\d.]+\)$/, '.25)'));
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return c;
  }
  function backdropStars(W, H, seed, n) {
    var c = document.createElement('canvas'); c.width = W * DPR; c.height = H * DPR;
    var g = c.getContext('2d'); g.scale(DPR, DPR);
    var R = rng(seed);
    for (var i = 0; i < n; i++) {
      var a = R();
      g.fillStyle = 'rgba(255,255,255,' + (0.15 + a * 0.6).toFixed(2) + ')';
      var s = a > .97 ? 1.8 : a > .8 ? 1.2 : .8;
      g.fillRect(R() * W, R() * H, s, s);
    }
    return c;
  }
  /* holo foil edge + tilt toward the pointer, on the page's existing cards.
     Cards are re-rendered by the page scripts, so mark them as they appear. */
  function foilCards(selector, root) {
    root = root || document.body;
    function mark() { root.querySelectorAll(selector).forEach(function (c) { if (!c.classList.contains('gx-foil')) c.classList.add('gx-foil'); }); }
    mark();
    new MutationObserver(mark).observe(root, { childList: true, subtree: true });
    if (REDUCED || !window.matchMedia('(hover:hover)').matches) return;
    var cur = null;
    root.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.gx-foil');
      if (cur && cur !== c) { cur.style.removeProperty('--rx'); cur.style.removeProperty('--ry'); }
      cur = c;
      if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
      c.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
      c.style.setProperty('--fa', (120 + x * 120).toFixed(0) + 'deg');
    });
    root.addEventListener('pointerleave', function () { if (cur) { cur.style.removeProperty('--rx'); cur.style.removeProperty('--ry'); cur = null; } });
  }

  var scenes = {};

  /* ======================================================================
     NOTES · every note ever posted is one star in a spiral galaxy.
     The first note sits at the core, the newest at the tip of the arm.
     Bigger and brighter = more likes. Pink = has art, mint = words only,
     gold = the most-loved ones. Hover or tap a star to read it.
     ====================================================================== */
  scenes.notes = function () {
    var list = (typeof NOTES !== 'undefined' && NOTES) || [];
    if (!list.length) return;
    var stage = $('.gx-stage', hero), tip = $('.gx-tip', hero);
    var tipImg = $('img', tip), tipP = $('p', tip), tipDate = $('small b', tip), tipLikes = $('small i', tip);

    // oldest first, the same order the archive keeps
    var notes = list.slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id; });
    var N = notes.length;
    var d0 = Date.parse(notes[0].d), d1 = Date.parse(notes[N - 1].d), span = Math.max(1, d1 - d0);
    var likes = notes.map(function (n) { return n.l || 0; }).sort(function (a, b) { return a - b; });
    var goldCut = likes[Math.floor(N * 0.985)] || 1e9;
    var R = rng(7733);
    var TURNS = 2.35, ARMS = 3;
    var stars = notes.map(function (n, i) {
      var t = (Date.parse(n.d) - d0) / span;               // 0 = first note, 1 = today
      var arm = (n.id % ARMS) / ARMS * TAU;
      var rr = 0.06 + 0.94 * Math.pow(t, 0.8);
      var spread = (R() - .5) * (0.18 + 0.25 * (1 - t)) + (R() - .5) * 0.12;
      var l = n.l || 0, art = !!(n.t || n.m), gold = l >= goldCut;
      return {
        n: n, r: rr + (R() - .5) * 0.035, a: t * TURNS * TAU + arm + spread,
        s: 0.7 + Math.log(1 + l) * 0.42 + (gold ? 1 : 0),
        k: gold ? 2 : art ? 0 : 1, tw: R() * TAU, x: 0, y: 0
      };
    });
    var COLORS = ['rgba(255,122,200,1)', 'rgba(126,232,208,1)', 'rgba(255,206,92,1)'];
    var FILL = ['#ffb3df', '#b7fff0', '#ffe39a'];
    var sprites = COLORS.map(function (c) { return glowSprite(c, 16); });

    var geo = { cx: 0, cy: 0, R: 0, tilt: .42, k: 1 }, back = null, rot = 0, hot = null, pinned = null;
    var lastT = 0, autoNext = 2.2, autoOn = !REDUCED, autoIdx = -1;
    var loved = stars.filter(function (s) { return s.k === 2; });

    function layout(W, H) {
      var hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      geo.cx = sr.left - hr.left + sr.width / 2;
      geo.cy = sr.top - hr.top + sr.height / 2;
      geo.tilt = sr.width < 600 ? .6 : .42;
      geo.R = Math.min(sr.width * 0.47, sr.height / (geo.tilt * 2) * 0.98, 560);
      geo.k = Math.max(.6, Math.min(1, geo.R / 430));
      back = backdropStars(W, H, 3, Math.round(W * H / 2600));
    }
    function place(s) {
      var a = s.a + rot, r = s.r * geo.R;
      s.x = geo.cx + Math.cos(a) * r;
      s.y = geo.cy + Math.sin(a) * r * geo.tilt;
      s.z = Math.sin(a);                                       // +1 = nearest the viewer
    }
    function draw(ctx, W, H, t) {
      var dt = Math.min(.05, t - lastT); lastT = t;
      if (!REDUCED) rot += dt * 0.028;
      ctx.clearRect(0, 0, W, H);
      if (back) ctx.drawImage(back, 0, 0, W, H);
      var cx = geo.cx, cy = geo.cy, RR = geo.R;
      // the galactic glow and the dust lane, drawn as wide soft ellipses
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, geo.tilt);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, RR * 1.05);
      g.addColorStop(0, 'rgba(255,236,250,.55)'); g.addColorStop(.08, 'rgba(255,150,220,.32)');
      g.addColorStop(.35, 'rgba(150,90,255,.14)'); g.addColorStop(1, 'rgba(60,20,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, RR * 1.05, 0, TAU); ctx.fill();
      ctx.restore();
      // stars: tiny ones as squares, brighter ones stamped with a glow sprite
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < N; i++) {
        var s = stars[i]; place(s);
        var depth = .62 + .38 * (s.z * .5 + .5);
        var tw = REDUCED ? 1 : .8 + .2 * Math.sin(t * 2 + s.tw);
        var size = s.s * depth * geo.k;
        if (size < 1.25) {
          ctx.globalAlpha = .75 * depth * tw;
          ctx.fillStyle = FILL[s.k];
          ctx.fillRect(s.x - size / 2, s.y - size / 2, size, size);
        } else {
          var gs = size * 4.2;
          ctx.globalAlpha = Math.min(1, .55 * depth * tw + (s.k === 2 ? .3 : 0));
          ctx.drawImage(sprites[s.k], s.x - gs / 2, s.y - gs / 2, gs, gs);
        }
      }
      ctx.globalAlpha = 1;
      // the newest note: a comet at the tip of the arm, with a tail
      var last = stars[N - 1];
      for (var k = 0; k < 18; k++) {
        var a = last.a + rot - k * 0.018, r = last.r * RR * (1 - k * 0.002);
        ctx.globalAlpha = (1 - k / 18) * .5;
        ctx.drawImage(sprites[2], cx + Math.cos(a) * r - 8 + 0, cy + Math.sin(a) * r * geo.tilt - 8, 16, 16);
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(sprites[2], last.x - 20, last.y - 20, 40, 40);
      ctx.globalCompositeOperation = 'source-over';
      // labels at the core and the tip
      ctx.font = '400 9px Silkscreen, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,.62)';
      ctx.fillText('FIRST NOTE · ' + niceDate(notes[0].d).toUpperCase(), cx, cy + 22);
      ctx.fillStyle = '#ffce5c';
      ctx.fillText('NEWEST', Math.max(30, Math.min(W - 30, last.x)), last.y - 16);
      // the star under the pointer gets a ring
      var h = pinned || hot;
      if (h) {
        var pr = 9 + (REDUCED ? 0 : Math.sin(t * 6) * 1.5);
        ctx.strokeStyle = FILL[h.k]; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(h.x, h.y, pr, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(h.x - pr - 6, h.y); ctx.lineTo(h.x - pr + 2, h.y); ctx.moveTo(h.x + pr - 2, h.y); ctx.lineTo(h.x + pr + 6, h.y); ctx.stroke();
        moveTip(h);
      }
      // the guided tour: until someone touches the galaxy, light up a loved note now and then
      if (autoOn && t > autoNext) {
        autoNext = t + 4.2;
        autoIdx = (autoIdx + 1 + Math.floor(R() * 5)) % loved.length;
        pinned = loved[autoIdx]; showTip(pinned);
      }
    }
    function moveTip(s) {
      var hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      var x = s.x - (sr.left - hr.left), y = s.y - (sr.top - hr.top);
      var half = tip.offsetWidth / 2 + 6; x = Math.max(half, Math.min(sr.width - half, x));
      tip.classList.toggle('below', y < (sr.width < 600 ? 170 : 210));
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    }
    function showTip(s) {
      var n = s.n, img = n.t || (n.m ? 'https://image.mux.com/' + n.m + '/thumbnail.jpg?width=400' : '');
      if (img) { tipImg.hidden = false; if (tipImg.getAttribute('src') !== img) tipImg.src = img; } else { tipImg.hidden = true; tipImg.removeAttribute('src'); }
      var body = (n.b || '').replace(/\s+/g, ' ').trim();
      tipP.textContent = body ? (body.length > 170 ? body.slice(0, 168) + '…' : body) : (img ? 'A picture note. Tap to see it.' : '…');
      tipDate.textContent = niceDate(n.d).toUpperCase();
      tipLikes.textContent = '\u2665 ' + (n.l || 0);
      tip.classList.add('on');
      moveTip(s);
    }
    function hideTip() { tip.classList.remove('on'); }
    function nearest(px, py) {
      var best = null, bd = 16 * 16;
      for (var i = 0; i < N; i++) {
        var s = stars[i], dx = s.x - px, dy = s.y - py, d = dx * dx + dy * dy - s.s * 6;
        if (d < bd) { bd = d; best = s; }
      }
      return best;
    }
    function local(e) {
      var hr = hero.getBoundingClientRect();
      return [e.clientX - hr.left, e.clientY - hr.top];
    }
    function open(n) {
      try {
        randomPickId = n.id; displayCount = 48;      // the archive's own "random" view, showing just this note
        if (typeof render === 'function') render();
      } catch (err) { window.open('https://substack.com/@magickmica/note/c-' + n.id, '_blank', 'noopener'); return; }
      var g = document.getElementById('resultsInfo') || document.getElementById('grid');
      if (g) g.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    }
    function stopTour() { autoOn = false; }
    var sc = stageCanvas(draw, layout);
    stage.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      stopTour(); pinned = null;
      var p = local(e), s = nearest(p[0], p[1]);
      if (s !== hot) { hot = s; if (s) showTip(s); else hideTip(); }
      if (REDUCED) sc.redraw();
    });
    stage.addEventListener('pointerleave', function () { hot = null; if (!pinned) hideTip(); if (REDUCED) sc.redraw(); });
    stage.addEventListener('click', function (e) {
      stopTour();
      var p = local(e), s = nearest(p[0], p[1]) || hot;
      if (!s) { pinned = null; hideTip(); return; }
      // a tap shows the note; tapping the same star again opens it in the archive
      if (e.pointerType === 'mouse' || (pinned === s)) { open(s.n); return; }
      pinned = s; hot = null; showTip(s); if (REDUCED) sc.redraw();
    });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); stopTour();
        if (pinned) { open(pinned.n); return; }
        pinned = stars[Math.floor(Math.random() * N)]; showTip(pinned); if (REDUCED) sc.redraw();
      } else if (e.key === 'Escape') { pinned = null; hideTip(); }
    });

    // live numbers in the dock
    var total = 0, art = 0;
    notes.forEach(function (n) { total += n.l || 0; if (n.t || n.m) art++; });
    countUp($('[data-gx="likes"]', hero), total);
    countUp($('[data-gx="art"]', hero), art);
    var rb = $('[data-gx="random"]', hero);
    if (rb) rb.addEventListener('click', function () { stopTour(); open(notes[Math.floor(Math.random() * N)]); });

    foilCards('.card', document.getElementById('grid') || document.body);
  };

  /* ======================================================================
     Y3K MAGAZINE · a spinning newsstand of the real weekly covers, under a
     ringed planet and a neon grid floor from the year 3000.
     The covers come from the issue cards the site update writes, so the
     newest issue is always at the front.
     ====================================================================== */
  scenes.mags = function () {
    var wGrid = document.getElementById('wGrid'), mGrid = document.getElementById('mGrid');
    var cards = wGrid ? [].slice.call(wGrid.querySelectorAll('.issue-card')) : [];
    var ring = $('.gx-ring', hero), inner = $('.gx-ring-in', hero), now = $('.gx-now b', hero);
    var issues = cards.filter(function (c) { return c.querySelector('img'); }).slice(0, 12).map(function (c) {
      var cnt = (c.querySelector('.issue-count') || {}).textContent || '';
      return { href: c.getAttribute('href'), img: c.querySelector('img').getAttribute('src'),
        title: ((c.querySelector('.issue-title') || {}).textContent || '').trim(), count: cnt.trim() };
    });
    // numbers for the dock
    var weekly = cards.length, monthly = mGrid ? mGrid.querySelectorAll('.issue-card').length : 0, notesN = 0;
    cards.forEach(function (c) { var m = ((c.querySelector('.issue-count') || {}).textContent || '').match(/\d+/); if (m) notesN += +m[0]; });
    countUp($('[data-gx="weekly"]', hero), weekly);
    countUp($('[data-gx="notes"]', hero), notesN);
    countUp($('[data-gx="monthly"]', hero), monthly);
    var mb = $('[data-gx="monthly-btn"]', hero);
    if (mb) mb.addEventListener('click', function (e) {
      var b = document.getElementById('mBtn'); if (!b || !mGrid) return;
      e.preventDefault(); b.click();
      mGrid.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    });

    /* ---- the carousel ---- */
    var n = issues.length, step = 360 / Math.max(n, 1), rot = 0, target = 0, front = 0, radius = 0;
    var els = issues.map(function (it, i) {
      var a = document.createElement('a');
      a.className = 'gx-mag'; a.href = it.href;
      a.setAttribute('aria-label', 'Y3K Magazine, week of ' + it.title + ', ' + it.count.toLowerCase());
      a.innerHTML = '<img alt="" decoding="async" ' + (i < 5 || i > n - 4 ? '' : 'loading="lazy" ') + 'src="' + it.img.replace(/"/g, '&quot;') + '">' +
        '<span class="gx-mast"><b>Y3K</b><span>MAGAZINE · YEAR 3000</span></span>' +
        '<span class="gx-foot"><b></b><span></span></span>';
      a.querySelector('.gx-foot b').textContent = it.title;
      a.querySelector('.gx-foot span span, .gx-foot > span').textContent = it.count;
      a.addEventListener('click', function (e) {
        if (moved) { e.preventDefault(); return; }
        if (i !== front) { e.preventDefault(); stopAuto(); go(i); }
      });
      inner.appendChild(a);
      return a;
    });
    function sizeRing() {
      if (!n) return;
      var w = els[0].getBoundingClientRect().width || 180;
      radius = Math.max(w * 1.1, (w * 1.18) / (2 * Math.tan(Math.PI / n)));
      paint();
    }
    function paint() {
      inner.style.transform = 'translateZ(' + (-radius) + 'px) rotateY(' + (-rot) + 'deg)';
      var f = ((Math.round(rot / step) % n) + n) % n;
      els.forEach(function (el, i) {
        el.style.transform = 'rotateY(' + (i * step) + 'deg) translateZ(' + radius + 'px)';
        var d = Math.abs(((i * step - rot) % 360 + 540) % 360 - 180);        // 0 = facing us
        el.style.filter = 'brightness(' + (1 - Math.min(.6, d / 260)).toFixed(2) + ')';
        el.tabIndex = i === f ? 0 : -1;
      });
      if (f !== front || !els[front].classList.contains('front')) {
        els[front] && els[front].classList.remove('front');
        front = f; els[f].classList.add('front');
        if (now) now.textContent = issues[f].title + ' · ' + issues[f].count.toLowerCase();
      }
    }
    var raf = 0;
    function animate() {
      raf = 0;
      var d = target - rot;
      if (Math.abs(d) < .05) { rot = target; paint(); return; }
      rot += d * (REDUCED ? 1 : .09); paint();
      raf = requestAnimationFrame(animate);
    }
    function go(i) { // shortest way round to issue i
      var cur = rot, want = i * step, diff = ((want - cur) % 360 + 540) % 360 - 180;
      target = cur + diff; if (!raf) raf = requestAnimationFrame(animate);
    }
    function nudge(dir) { go((front + dir + n) % n); }
    var auto = null;
    function startAuto() { if (REDUCED || auto || !n) return; auto = setInterval(function () { if (!document.hidden && !dragging) nudge(1); }, 3400); }
    function stopAuto() { clearInterval(auto); auto = null; }
    $('[data-gx="prev"]', hero).addEventListener('click', function () { stopAuto(); nudge(-1); });
    $('[data-gx="next"]', hero).addEventListener('click', function () { stopAuto(); nudge(1); });
    ring.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { stopAuto(); nudge(-1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { stopAuto(); nudge(1); e.preventDefault(); }
    });
    ring.addEventListener('mouseenter', stopAuto);
    // drag or swipe to spin
    var dragging = false, moved = false, sx = 0, sr = 0;
    ring.addEventListener('pointerdown', function (e) {
      dragging = true; moved = false; sx = e.clientX; sr = rot; stopAuto();
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 6) { moved = true; ring.classList.add('drag'); }
      if (moved) { rot = sr - dx * .28; target = rot; paint(); }
    });
    window.addEventListener('pointerup', function () {
      if (!dragging) return; dragging = false; ring.classList.remove('drag');
      if (moved) { go(((Math.round(rot / step) % n) + n) % n); setTimeout(function () { moved = false; }, 30); }
    });
    window.addEventListener('resize', sizeRing);
    sizeRing(); startAuto();

    /* ---- the year-3000 sky behind it ---- */
    var back = null;
    stageCanvas(function (ctx, W, H, t) {
      ctx.clearRect(0, 0, W, H);
      if (back) ctx.drawImage(back, 0, 0, W, H);
      var hz = H * .62;                                  // the horizon
      // ringed planet, rising behind the newsstand
      var px = W * .5, py = H * .34, pr = Math.min(W * .2, H * .26);
      var sky = ctx.createRadialGradient(px, py, pr * .6, px, py, pr * 2.6);
      sky.addColorStop(0, 'rgba(255,79,216,.35)'); sky.addColorStop(1, 'rgba(255,79,216,0)');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz);
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.clip();
      var pg = ctx.createLinearGradient(0, py - pr, 0, py + pr);
      pg.addColorStop(0, '#ffd36e'); pg.addColorStop(.45, '#ff4fd8'); pg.addColorStop(1, '#5b2bd6');
      ctx.fillStyle = pg; ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      // retro stripes that slide down slowly
      ctx.fillStyle = 'rgba(22,7,51,.9)';
      var off = REDUCED ? 0 : (t * 6) % 14;
      for (var y = py + pr * .05 + off; y < py + pr; y += 14) {
        var k = (y - py) / pr; ctx.fillRect(px - pr, y, pr * 2, 1 + k * 5);
      }
      ctx.restore();
      // the ring, in two halves so it passes in front of and behind the planet
      ctx.save(); ctx.translate(px, py); ctx.rotate(-.18); ctx.scale(1, .2);
      ctx.strokeStyle = 'rgba(102,232,242,.75)'; ctx.lineWidth = 5; ctx.shadowColor = '#66e8f2'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(0, 0, pr * 1.6, 0, Math.PI); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,211,110,.6)';
      ctx.beginPath(); ctx.arc(0, 0, pr * 1.85, 0, Math.PI); ctx.stroke();
      ctx.restore();
      // neon grid floor rolling toward us
      var fg = ctx.createLinearGradient(0, hz, 0, H);
      fg.addColorStop(0, 'rgba(43,13,85,.0)'); fg.addColorStop(1, 'rgba(43,13,85,.9)');
      ctx.fillStyle = fg; ctx.fillRect(0, hz, W, H - hz);
      ctx.strokeStyle = 'rgba(102,232,242,.32)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, hz); ctx.lineTo(W, hz); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,79,216,.28)';
      for (var i = -14; i <= 14; i++) {
        ctx.beginPath(); ctx.moveTo(W / 2 + i * 22, hz); ctx.lineTo(W / 2 + i * W * .16, H); ctx.stroke();
      }
      var p = REDUCED ? 0 : (t * .35) % 1;
      for (var j = 0; j < 9; j++) {
        var q = (j + p) / 9, yy = hz + (H - hz) * q * q;
        ctx.globalAlpha = q; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }, function (W, H) { back = backdropStars(W, H, 3000, Math.round(W * H / 3000)); });

    foilCards('.issue-card', document.querySelector('.issues-wrap') || document.body);
  };

  /* ======================================================================
     ARTICLES · the enchanted library. Every article is a book on the shelf:
     thicker = longer read, gold bands = Magick Mica TV, pink = Magick Mica
     Art. Hover or tap a spine and it slides out, and its cover floats up
     in the reading card. Golden dust drifts up through the candlelight.
     ====================================================================== */
  scenes.arts = function () {
    var posts = (typeof POSTS !== 'undefined' && POSTS) || [];
    if (!posts.length) return;
    posts = posts.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    var lib = $('.gx-shelves', hero), card = $('.gx-read', hero);
    var cImg = $('.gx-read-img img', card), cK = $('.gx-read-k', card), cT = $('.gx-read-t', card), cS = $('.gx-read-s', card),
      cD = $('.gx-read-m b', card), cL = $('.gx-read-m i', card);
    var JEWELS = [['#7a2d6e', '#3d1240'], ['#2d4f8a', '#16244a'], ['#1f6b62', '#0f3532'], ['#8a3a2d', '#45180f'], ['#5b2d8a', '#2a1245'],
      ['#7a5a1f', '#3d2a0c'], ['#2d6b8a', '#12344a'], ['#8a2d4f', '#451226'], ['#3f2d8a', '#1c1245'], ['#246b3a', '#0f351b']];
    var isArt = function (p) { return /art/i.test(p.newsletter || ''); };
    var shelvesN = 3;
    var per = Math.ceil(posts.length / shelvesN), books = [];
    for (var s = 0; s < shelvesN; s++) {
      var row = document.createElement('div'); row.className = 'gx-shelf';
      posts.slice(s * per, (s + 1) * per).forEach(function (p) {
        var h = hash(p.slug || p.title || ''), j = JEWELS[h % JEWELS.length];
        var a = document.createElement('a');
        a.className = 'gx-book ' + (isArt(p) ? 'art' : 'tv');
        a.href = p.url; a.target = '_blank'; a.rel = 'noopener';
        var words = p.words || 800;
        a.style.setProperty('--w', Math.round(Math.max(17, Math.min(30, 14 + words / 240))) + 'px');
        a.style.setProperty('--h', (96 + (h >>> 8) % 30) + 'px');
        a.style.setProperty('--c1', j[0]); a.style.setProperty('--c2', j[1]);
        a.innerHTML = '<span></span>';
        a.firstChild.textContent = p.title || '';
        a.setAttribute('aria-label', (p.title || 'Article') + ' (opens on Substack)');
        a.addEventListener('mouseenter', function () { stopTour(); show(p, a); });
        a.addEventListener('focus', function () { stopTour(); show(p, a); });
        a.addEventListener('click', function (e) {
          // on a phone the first tap pulls the book out; the second opens it
          if (!window.matchMedia('(hover:hover)').matches && current !== p) { e.preventDefault(); stopTour(); show(p, a); }
        });
        row.appendChild(a); books.push({ p: p, el: a });
      });
      lib.appendChild(row);
      var plank = document.createElement('div'); plank.className = 'gx-plank'; lib.appendChild(plank);
    }
    var current = null, litEl = null;
    function show(p, el) {
      current = p;
      if (litEl) litEl.classList.remove('lit');
      litEl = el; if (el) el.classList.add('lit');
      card.href = p.url;
      if (p.cover_url) { cImg.style.opacity = 0; cImg.onload = function () { cImg.style.opacity = 1; }; cImg.src = p.cover_url; cImg.hidden = false; }
      else cImg.hidden = true;
      cK.textContent = (isArt(p) ? '\ud83c\udfa8 Magick Mica Art' : '\ud83d\udcfa Magick Mica TV') + (p.words ? ' · ' + Math.max(1, Math.round(p.words / 230)) + ' min read' : '');
      cT.textContent = p.title || '';
      cS.textContent = p.subtitle || p.preview || '';
      cD.textContent = p.date ? niceDate(p.date).toUpperCase() : '';
      cL.textContent = '\u2665 ' + (p.likes || 0) + (p.restacks ? '  \u21bb ' + p.restacks : '');
    }
    show(posts[0], books[0] && books[0].el);
    // until someone browses, the most-loved books take turns glowing
    var loved = books.slice().sort(function (a, b) { return (b.p.likes || 0) - (a.p.likes || 0); }).slice(0, 14);
    var tour = null, ti = 0;
    function stopTour() { clearInterval(tour); tour = null; }
    if (!REDUCED) tour = setInterval(function () {
      if (document.hidden || card.matches(':hover')) return;
      var b = loved[ti++ % loved.length];
      b.el.classList.add('glint'); setTimeout(function () { b.el.classList.remove('glint'); }, 1700);
      show(b.p, b.el);
      var sh = b.el.parentNode, r = b.el.offsetLeft - sh.clientWidth / 2;
      if (sh.scrollWidth > sh.clientWidth) sh.scrollTo({ left: r, behavior: 'smooth' });
    }, 4200);
    var rb = $('[data-gx="random"]', hero);
    if (rb) rb.addEventListener('click', function () {
      stopTour(); var b = books[Math.floor(Math.random() * books.length)];
      show(b.p, b.el); b.el.classList.add('glint'); setTimeout(function () { b.el.classList.remove('glint'); }, 1700);
      var sh = b.el.parentNode; sh.scrollTo({ left: b.el.offsetLeft - sh.clientWidth / 2, behavior: REDUCED ? 'auto' : 'smooth' });
    });

    var words = 0, likes = 0;
    posts.forEach(function (p) { words += p.words || 0; likes += p.likes || 0; });
    countUp($('[data-gx="count"]', hero), posts.length);
    countUp($('[data-gx="likes"]', hero), likes);
    countUp($('[data-gx="words"]', hero), words);

    /* ---- candlelight and rising golden dust ---- */
    var motes = [], R = rng(122), back = null;
    stageCanvas(function (ctx, W, H, t) {
      ctx.clearRect(0, 0, W, H);
      if (back) ctx.drawImage(back, 0, 0, W, H);
      [[.08, .35, '255,206,92'], [.92, .3, '255,154,224'], [.5, .05, '201,162,255']].forEach(function (c, i) {
        var fl = REDUCED ? 1 : .85 + .15 * Math.sin(t * (2.3 + i) + i) * Math.sin(t * 1.7 + i * 2);
        var g = ctx.createRadialGradient(W * c[0], H * c[1], 0, W * c[0], H * c[1], Math.max(W, H) * .4 * fl);
        g.addColorStop(0, 'rgba(' + c[2] + ',.22)'); g.addColorStop(1, 'rgba(' + c[2] + ',0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        var y = ((m.y - (REDUCED ? 0 : t * m.v)) % 1 + 1) % 1, x = m.x + Math.sin(t * m.f + m.p) * .012;
        var a = Math.sin(y * Math.PI) * m.a;
        ctx.fillStyle = 'rgba(255,' + (200 + (m.c * 40 | 0)) + ',' + (120 + (m.c * 100 | 0)) + ',' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x * W, y * H, m.s, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }, function (W, H) {
      back = backdropStars(W, H, 122, Math.round(W * H / 5200));
      motes = [];
      var n = Math.round(Math.min(140, W * H / 9000));
      for (var i = 0; i < n; i++) motes.push({ x: R(), y: R(), v: .015 + R() * .03, f: .5 + R(), p: R() * TAU, s: .6 + R() * 1.8, a: .25 + R() * .6, c: R() });
    });

    foilCards('.mag-card, .featured-card', document.body);
  };

  try { (scenes[hero.getAttribute('data-glow')] || function () {})(); }
  catch (e) { if (window.console) console.warn('mm-glow:', e); }
})();

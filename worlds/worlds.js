/* MAGICKMICA · the "Your worlds" page (your-worlds/): scrolling, the name box and the buttons.
   The 3D itself is in flight.js. A handle can arrive from the homepage as ?u=.
   Without WebGL (or on a very short screen) the four worlds stay a plain set of picture cards.
   A handle typed here is only drawn on screen and added to the links. The tools do the reading. */
(function () {
  'use strict';
  var sec = document.getElementById('your-worlds'); if (!sec) return;
  var $ = function (q) { return sec.querySelector(q); }, all = function (q) { return [].slice.call(sec.querySelectorAll(q)); };
  var stage = $('.wld-stage'), canvas = $('canvas'), form = $('.wld-dial'), input = form.querySelector('input'), say = $('.wld-say'), play = $('.wld-play');
  var panels = all('.wld-p'), NAMES = ['', 'Galaxy', 'Yearbook', 'Stars', 'Time'], dock = all('.wld-dock button[data-i]'), say0 = say.textContent, KEY = 'mm-worlds-motion', air = null, cur = 0, rename = false, handle = '';

  /* ---------- the handle ---------- */
  function clean(v) {
    v = String(v || '').trim();
    var m = v.match(/substack\.com\/@([\w.-]+)/i) || v.match(/^(?:https?:\/\/)?([\w-]+)\.substack\.com/i);
    return (m ? m[1] : v.replace(/^@/, '')).replace(/[^\w.-]/g, '').slice(0, 60);
  }
  function yearAgo() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; d.setFullYear(d.getFullYear() - 1); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  var links = all('.wld-go a').map(function (a) { return [a, a.getAttribute('href'), a.hasAttribute('data-day')]; });
  function setName() {
    handle = clean(input.value);
    links.forEach(function (l) { l[0].href = handle ? l[1] + '?u=' + encodeURIComponent(handle) + (l[2] ? '&d=' + yearAgo() : '') : l[1]; });
    say.textContent = say0;
    all('.wld-who').forEach(function (w) { w.firstChild.nodeValue = handle ? 'Opens with @' + handle + ' filled in. ' : 'It will ask for your handle. '; w.lastChild.textContent = handle ? 'Change name' : 'Add my name here'; });
    if (air) air.name(handle || 'yourname');
  }
  input.addEventListener('input', setName);
  form.addEventListener('submit', function (e) {
    e.preventDefault(); setName();
    if (!handle) { say.textContent = 'Type your Substack handle first, like @magickmica.'; input.focus(); return; }
    input.blur();
    try { history.replaceState(null, '', '?u=' + encodeURIComponent(handle)); } catch (e) { /* the links still carry it */ }
    if (fly) { if (air) air.burst(); goTo(1); } else { say.textContent = 'Hello, @' + handle + '. Now pick any of the four below.'; }
  });

  /* every stop: one main button (in the page), then what it does, then the way on */
  panels.forEach(function (p, i) {
    if (!i) return;
    var who = document.createElement('p'), back = document.createElement('button'), next = document.createElement('button');
    who.className = 'wld-who'; who.appendChild(document.createTextNode('')); back.type = next.type = 'button'; who.appendChild(back); p.appendChild(who);
    back.addEventListener('click', function () { rename = true; goTo(0); });
    next.className = 'wld-next'; next.textContent = i < 4 ? 'Next stop: ' + NAMES[i + 1] + ' →' : '↺ Back to the start'; p.appendChild(next);
    next.addEventListener('click', function () { goTo(i < 4 ? i + 1 : 0); });
  });

  /* ---------- can we fly? ---------- */
  var fly = false, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* private window */ }
  var motion = saved ? saved === 'on' : !calm;
  try { fly = 'noModule' in document.createElement('script') && 'IntersectionObserver' in window && 'ResizeObserver' in window && window.innerHeight >= 520 && !!document.createElement('canvas').getContext('webgl2'); } catch (e) { fly = false; }
  try { input.value = clean(new URLSearchParams(location.search).get('u')); } catch (e) { /* very old browser */ }
  setName();
  if (!fly) return;
  sec.classList.add('fly');
  function flat() { fly = false; sec.classList.remove('fly'); panels.forEach(function (p) { p.classList.add('on'); }); }

  /* ---------- scrolling is flying ---------- */
  function room() { return Math.max(1, sec.offsetHeight - stage.offsetHeight); }
  function stick() { return parseFloat(getComputedStyle(stage).top) || 0; }
  function place() { return Math.min(4, Math.max(0, (stick() - sec.getBoundingClientRect().top) / room() * 4)); }
  function goTo(i) { window.scrollTo({ top: Math.round(sec.getBoundingClientRect().top + window.scrollY - stick() + room() * i / 4), behavior: motion ? 'smooth' : 'auto' }); }
  function show(i) {
    if (i === cur) return; cur = i;
    panels.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    dock.forEach(function (b, k) { if (k + 1 === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (i === 0 && rename) setTimeout(function () { input.focus({ preventScroll: true }); input.select(); }, 150); /* the box is hidden until its panel shows */
    if (i === 0) rename = false;
    if (air && !motion) { canvas.classList.add('cut'); setTimeout(function () { air.cut(cur); canvas.classList.remove('cut'); }, 180); }
  }
  var busy = false;
  window.addEventListener('scroll', function () { if (busy) return; busy = true; requestAnimationFrame(function () { busy = false; if (fly) show(Math.round(place())); }); }, { passive: true });
  dock.forEach(function (b) { b.addEventListener('click', function () { goTo(+b.getAttribute('data-i')); }); });

  function label() { play.innerHTML = motion ? '<span aria-hidden="true">❚❚</span><b>Pause</b>' : '<span aria-hidden="true">▶</span><b>Play the 3D flight</b>'; play.classList.toggle('big', !motion); }
  play.addEventListener('click', function () { motion = !motion; try { localStorage.setItem(KEY, motion ? 'on' : 'off'); } catch (e) { /* private window */ } label(); if (air) { air.setMotion(motion); if (!motion) air.cut(cur); } });
  label();

  new IntersectionObserver(function (es, io) {
    if (!es[0].isIntersecting) return; io.disconnect();
    import('./flight.js?v=2').then(function (m) {
      return m.flight(canvas, { motion: motion, year: +sec.getAttribute('data-year') || new Date().getFullYear(), place: place, lost: flat,
        pick: function (i) { if (cur === i + 1) panels[cur].querySelector('.wld-go a').click(); else goTo(i + 1); } });
    }).then(function (a) {
      air = a; a.name(handle || 'yourname'); show(Math.round(place())); if (!motion) a.cut(cur); sec.classList.add('ready');
      /* a name typed on the homepage has already started the tour. Coming back with the Back button has not. */
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (handle && !(nav && nav.type !== 'navigate')) setTimeout(function () { if (cur === 0 && window.scrollY < 20 && document.activeElement !== input) goTo(1); }, 1400);
      new IntersectionObserver(function (e) { a.seen(e[e.length - 1].isIntersecting); }).observe(stage);
    }).catch(function (e) { if (window.console) console.warn('Your worlds: showing the cards instead.', e); flat(); });
  }, { rootMargin: '1200px' }).observe(sec);
})();

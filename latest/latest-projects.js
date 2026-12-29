/* MAGICKMICA · the "Fresh from the lab" stage on the homepage.

   TO FEATURE A NEW PROJECT: copy one block below, change it, and put the picture in latest/.
   The page sorts them by date, shows the newest 8, adds the NEW badge for two weeks and
   writes "yesterday" or "3 days ago" by itself. Nothing in index.html needs to change.

   date   the day it went live, or the day of its last big update (then add  upd: 'what changed')
   pic    about 1100 x 690, .webp (pos: which part to keep if it gets cropped, like '0 50%' for the left)
   clip   optional: a short silent .mp4 loop that plays on the big screen instead of the picture
   stay   optional: how long it holds the screen, in milliseconds, so a longer clip can finish
   leaving  optional: true puts a red LEAVING tag on it and hides the date
   c1,c2  the two colours the section glows in while the project is on stage */
var LATEST_PROJECTS = [
  { date: '2026-12-27', name: 'My Articles Recap', kind: 'Your year of posts', icon: '📚', url: 'wonder-machine/articles-recap/', go: 'Bind my year', pic: 'latest/articles-recap.webp', c1: '#7ee8d0', c2: '#ff9ad6',
    blurb: 'Type your Substack handle and get your posting calendar, best-post awards, headline DNA and a card to share.' },
  { date: '2026-12-26', name: 'Wobble Land', kind: 'Magick Mica Art perk', icon: '🖍️', url: 'https://magickmicaart.substack.com/perks/8e7093ff-46e3-412a-910a-4bae70cfc77e', go: 'Get the perk', pic: 'latest/wobble-land-3000.webp', clip: 'latest/wobble-land-3000.mp4', stay: 11500, c1: '#6f7dff', c2: '#ffce5c',
    blurb: 'Turn any picture into a wobbly, hand-drawn cartoon loop. It comes with a paid Magick Mica Art membership.' },
  { date: '2026-12-22', name: 'The Cosmic Carousel', kind: '3D merry-go-round', icon: '🎠', url: 'carousel/', go: 'Climb on', pic: 'latest/carousel.webp', pos: '0 50%', c1: '#ff7ac8', c2: '#fca556',
    blurb: 'Every free tool, riding one carousel. Spin it, hop on, and put your own name in lights on the roof.' },
  { date: '2026-12-22', name: 'The Secret Christmas Lab', leaving: true, kind: 'Unlocked with Door 22', icon: '💋', url: 'https://cosmic-chocolate.vercel.app/secret-lab', go: 'Make a pinup', pic: 'latest/secret-lab.webp', c1: '#ff4d6d', c2: '#7ee8d0',
    blurb: 'Build a 1950s Christmas pinup prompt: pick the lips, hair, outfit and scene, then copy it into any picture maker.' },
  { date: '2026-12-21', name: 'My Word Galaxy', kind: 'Your words, your universe', icon: '🌌', url: 'wonder-machine/word-galaxy/', go: 'Fly my galaxy', pic: 'latest/galaxy.webp', c1: '#9a7bff', c2: '#7ee8f2', upd: 'Now in 3D',
    blurb: 'Your most-used words of the year become a spiral galaxy. Orbit it in 3D, or take the guided star tour.' },
  { date: '2026-12-20', name: 'Retro Time Machines', kind: 'Fifteen eras', icon: '📼', url: 'time-machine-retro.html', go: 'Pick an era', pic: 'latest/retro.webp', c1: '#ffb04d', c2: '#4fc9a8', upd: 'Dinosaurs and Egypt added',
    blurb: 'Type a Substack handle and a date, then read that day as a cave wall, a papyrus, a jazz club or a 1995 desktop.' },
  { date: '2026-12-16', name: 'My Word Butterfly', kind: 'Your words have wings', icon: '🦋', url: 'wonder-machine/my-word-butterfly/', go: 'Grow my wings', pic: 'latest/butterfly.webp', c1: '#b79cff', c2: '#6fc3ff',
    blurb: 'Bring your notes, a poem or a handful of words, and the ones you use most become a butterfly.' },
  { date: '2026-12-14', name: 'The Substack Christmas Tree', leaving: true, kind: 'A holiday gift exchange', icon: '🎄', url: 'https://substack-christmas-tree.vercel.app/', go: 'Hang an ornament', pic: 'latest/tree.webp', c1: '#5fe3a1', c2: '#ff6b7d',
    blurb: 'Every twinkle is a newsletter. Hang yours, then tap the others to find your next favorite read.' }
];

(function () {
  var box = document.getElementById('lp-stage'); if (!box) return;
  var SHOW = 8, EVERY = 7000, DAY = 864e5, sec = document.getElementById('latest');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  function age(p) { return Math.round((today - Date.parse(p.date + 'T00:00:00Z')) / DAY); }
  function when(p) {
    var a = age(p), t = a <= 0 ? 'today' : a === 1 ? 'yesterday' : a < 14 ? a + ' days ago' : new Date(p.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    return p.upd ? p.upd + ' · ' + t : t;
  }
  var list = LATEST_PROJECTS.map(function (p, i) { return [p, i]; }).sort(function (a, b) { return a[0].date < b[0].date ? 1 : a[0].date > b[0].date ? -1 : a[1] - b[1]; })
    .slice(0, SHOW).map(function (x) { return x[0]; });
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function link(a, p) { a.href = p.url; if (/^https?:/.test(p.url)) { a.target = '_blank'; a.rel = 'noopener'; } }

  /* the big screen */
  var pics = el('a', 'lp-pics'), words = el('div', 'lp-words'), kind = el('p', 'lp-kind'), name = el('h3', 'lp-name'), blurb = el('p', 'lp-blurb'), go = el('a', 'ch-btn lp-go'), date = el('span', 'lp-date');
  pics.tabIndex = -1; pics.setAttribute('aria-hidden', 'true');
  var badge = el('span', 'lp-badge', 'NEW'); pics.appendChild(badge);
  var row = el('div', 'ch-btns'); row.appendChild(go); row.appendChild(date);
  [kind, name, blurb, row].forEach(function (e) { words.appendChild(e); });
  var screen = el('div', 'lp-screen'); screen.appendChild(pics); screen.appendChild(words);

  /* the row of little channels underneath */
  var reel = el('div', 'lp-reel'); reel.setAttribute('role', 'group'); reel.setAttribute('aria-label', 'Choose a project');
  var tabs = list.map(function (p, i) {
    var b = el('button', 'lp-tab'); b.type = 'button'; b.style.setProperty('--c', p.c1);
    var im = el('img'); im.src = p.pic; im.alt = ''; im.loading = 'lazy'; im.width = 110; im.style.objectPosition = p.pos || ''; im.height = 69;
    b.appendChild(im); b.appendChild(el('b', '', p.name)); b.appendChild(el('i'));
    if (p.leaving) b.appendChild(el('span', 'lp-leave', 'LEAVING'));
    b.addEventListener('click', function () { show(i); hold(); });
    reel.appendChild(b); return b;
  });
  /* previous, pause and next, like a remote control */
  function key(cls, label, text) { var b = el('button', 'lp-key ' + cls, text); b.type = 'button'; b.setAttribute('aria-label', label); return b; }
  var ctl = el('div', 'lp-ctl'), prev = key('lp-prev', 'Previous project', '\u2039'), play = key('lp-play', 'Pause the show'), next = key('lp-next', 'Next project', '\u203a');
  ctl.setAttribute('role', 'group'); ctl.setAttribute('aria-label', 'Showcase controls');
  [prev, play, next].forEach(function (b) { ctl.appendChild(b); }); screen.insertBefore(ctl, words);
  prev.addEventListener('click', function () { show(cur - 1); hold(); }); next.addEventListener('click', function () { show(cur + 1); hold(); });
  box.textContent = ''; box.appendChild(screen); box.appendChild(reel);

  var cur = -1, layer = null, timer = 0, left = EVERY, began = 0, seen = false, over = false, stopped = reduce;
  function show(i) {
    cur = (i + list.length) % list.length; var p = list[cur];
    var moving = p.clip && !reduce, im = el(moving ? 'video' : 'img');
    if (moving) { im.muted = true; im.loop = true; im.playsInline = true; im.setAttribute('playsinline', ''); im.poster = p.pic; im.preload = 'none'; im.src = p.clip; } else { im.alt = ''; im.src = p.pic; }
    im.style.objectPosition = p.pos || ''; pics.insertBefore(im, badge);
    var old = layer; layer = im; void im.offsetWidth; im.classList.add('on');
    if (old) { old.classList.remove('on'); setTimeout(function () { old.remove(); }, 900); }
    link(pics, p); link(go, p);
    kind.textContent = p.icon + ' ' + p.kind; name.textContent = p.name; blurb.textContent = p.blurb; go.textContent = p.go + (go.target ? ' ↗' : ' →'); date.textContent = p.leaving ? '' : when(p);
    if (!/^https?:/.test(p.url)) { go.removeAttribute('target'); pics.removeAttribute('target'); go.textContent = p.go + ' →'; }
    badge.hidden = !p.leaving && age(p) >= 14; badge.textContent = p.leaving ? 'LEAVING' : p.upd ? 'UPDATED' : 'NEW'; badge.classList.toggle('leaving', !!p.leaving);
    sec.style.setProperty('--acc', p.c1); sec.style.setProperty('--acc2', p.c2);
    if (!reduce) { words.classList.remove('swap'); void words.offsetWidth; words.classList.add('swap'); }
    tabs.forEach(function (b, k) { if (k === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    var t = tabs[cur]; reel.scrollTo({ left: t.offsetLeft - (reel.clientWidth - t.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    left = !reduce && p.stay || EVERY; box.style.setProperty('--stay', left + 'ms'); run(); clip();
  }
  /* a moving picture only plays while it is on screen */
  function clip() { if (layer && layer.play) { if (seen && !document.hidden) { var r = layer.play(); if (r) r.catch(function () {}); } else layer.pause(); } }
  /* it only turns while someone can see it and isn't reading or pointing at it */
  function run() {
    clearTimeout(timer); var on = seen && !over && !stopped && !document.hidden;
    if (began) { left = Math.max(400, left - (Date.now() - began)); began = 0; }
    box.classList.toggle('turning', on);
    if (on) { began = Date.now(); timer = setTimeout(function () { began = 0; show(cur + 1); }, left); }
  }
  function label() { play.textContent = stopped ? 'Play' : 'Pause'; play.classList.toggle('off', stopped); play.setAttribute('aria-label', stopped ? 'Play the show' : 'Pause the show'); }
  function hold() { stopped = true; label(); run(); }
  play.addEventListener('click', function () { stopped = !stopped; label(); if (!stopped) { over = false; show(cur + 1); } else run(); });
  screen.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = true; run(); } });
  screen.addEventListener('pointerleave', function () { over = false; run(); });
  screen.addEventListener('focusin', function () { over = true; run(); });
  screen.addEventListener('focusout', function () { over = false; run(); });
  document.addEventListener('visibilitychange', function () { run(); clip(); });
  /* swipe on phones */
  var x0 = null, y0 = 0;
  screen.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  screen.addEventListener('touchend', function (e) {
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { show(cur + (dx < 0 ? 1 : -1)); hold(); }
  }, { passive: true });

  /* every visit opens on the next project, so the page never looks the same twice in a row */
  var first = 0;
  try { first = (+localStorage.getItem('mm_latest_v1') || 0) % list.length; localStorage.setItem('mm_latest_v1', (first + 1) % list.length); } catch (e) {}
  label(); show(first);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; run(); clip(); }, { threshold: .25 }).observe(screen);
  else { seen = true; run(); clip(); }
})();

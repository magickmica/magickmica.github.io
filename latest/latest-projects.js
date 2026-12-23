/* MAGICKMICA · the "Fresh from the lab" stage on the homepage.

   TO FEATURE A NEW PROJECT: copy one block below, change it, and put the picture in latest/.
   The page sorts them by date, shows the newest 8, adds the NEW badge for two weeks and
   writes "yesterday" or "3 days ago" by itself. Nothing in index.html needs to change.

   date   the day it went live, or the day of its last big update (then add  upd: 'what changed')
   pic    about 1100 x 690, .webp (pos: which part to keep if it gets cropped, like '0 50%' for the left)
   c1,c2  the two colours the section glows in while the project is on stage */
var LATEST_PROJECTS = [
  { date: '2026-12-22', name: 'The Cosmic Carousel', kind: '3D merry-go-round', icon: '🎠', url: 'carousel/', go: 'Climb on', pic: 'latest/carousel.webp', pos: '0 50%', c1: '#ff7ac8', c2: '#fca556',
    blurb: 'Every free tool, riding one carousel. Spin it, hop on, and put your own name in lights on the roof.' },
  { date: '2026-12-22', name: 'The Secret Christmas Lab', kind: 'Unlocked with Door 22', icon: '💋', url: 'https://cosmic-chocolate.vercel.app/secret-lab', go: 'Make a pinup', pic: 'latest/secret-lab.webp', c1: '#ff4d6d', c2: '#7ee8d0',
    blurb: 'Build a 1950s Christmas pinup prompt: pick the lips, hair, outfit and scene, then copy it into any picture maker.' },
  { date: '2026-12-21', name: 'My Word Galaxy', kind: 'Your words, your universe', icon: '🌌', url: 'wonder-machine/word-galaxy/', go: 'Fly my galaxy', pic: 'latest/galaxy.webp', c1: '#9a7bff', c2: '#7ee8f2', upd: 'Now in 3D',
    blurb: 'Your most-used words of the year become a spiral galaxy. Orbit it in 3D, or take the guided star tour.' },
  { date: '2026-12-20', name: 'Retro Time Machines', kind: 'Fifteen eras', icon: '📼', url: 'time-machine-retro.html', go: 'Pick an era', pic: 'latest/retro.webp', c1: '#ffb04d', c2: '#4fc9a8', upd: 'Dinosaurs and Egypt added',
    blurb: 'Type a Substack handle and a date, then read that day as a cave wall, a papyrus, a jazz club or a 1995 desktop.' },
  { date: '2026-12-20', name: 'It Can See Now', kind: 'Recovered transmission', icon: '👁️', url: 'gpt-live.html', go: 'Tune in', pic: 'latest/gpt.webp', c1: '#6fc3ff', c2: '#ff6fd0',
    blurb: 'A studio cam broadcast about the day an AI looked at my sketchbook. Tap things. They glitch.' },
  { date: '2026-12-19', name: 'Stop-Motion Collage', kind: 'Photo toy', icon: '🎞️', url: 'stop-motion-collage.html', go: 'Drop in photos', pic: 'latest/collage.webp', c1: '#ff8a5c', c2: '#ffd98a',
    blurb: 'Drop in a handful of photos and get a jittery, handmade paper animation to save as a video or GIF.' },
  { date: '2026-12-16', name: 'My Word Butterfly', kind: 'Your words have wings', icon: '🦋', url: 'wonder-machine/my-word-butterfly/', go: 'Grow my wings', pic: 'latest/butterfly.webp', c1: '#b79cff', c2: '#6fc3ff',
    blurb: 'Bring your notes, a poem or a handful of words, and the ones you use most become a butterfly.' },
  { date: '2026-12-14', name: 'The Substack Christmas Tree', kind: 'A holiday gift exchange', icon: '🎄', url: 'https://substack-christmas-tree.vercel.app/', go: 'Hang an ornament', pic: 'latest/tree.webp', c1: '#5fe3a1', c2: '#ff6b7d',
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
    b.addEventListener('click', function () { show(i); hold(); });
    reel.appendChild(b); return b;
  });
  var play = el('button', 'lp-play'); play.type = 'button';
  box.textContent = ''; box.appendChild(screen); box.appendChild(reel); box.appendChild(play);

  var cur = -1, layer = null, timer = 0, left = EVERY, began = 0, seen = false, over = false, stopped = reduce;
  function show(i) {
    cur = (i + list.length) % list.length; var p = list[cur];
    var im = el('img'); im.alt = ''; im.src = p.pic; im.style.objectPosition = p.pos || ''; pics.insertBefore(im, badge);
    var old = layer; layer = im; void im.offsetWidth; im.classList.add('on');
    if (old) { old.classList.remove('on'); setTimeout(function () { old.remove(); }, 900); }
    link(pics, p); link(go, p);
    kind.textContent = p.icon + ' ' + p.kind; name.textContent = p.name; blurb.textContent = p.blurb; go.textContent = p.go + (go.target ? ' ↗' : ' →'); date.textContent = when(p);
    if (!/^https?:/.test(p.url)) { go.removeAttribute('target'); pics.removeAttribute('target'); go.textContent = p.go + ' →'; }
    badge.hidden = age(p) >= 14; badge.textContent = p.upd ? 'UPDATED' : 'NEW';
    sec.style.setProperty('--acc', p.c1); sec.style.setProperty('--acc2', p.c2);
    if (!reduce) { words.classList.remove('swap'); void words.offsetWidth; words.classList.add('swap'); }
    tabs.forEach(function (b, k) { if (k === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    var t = tabs[cur]; reel.scrollTo({ left: t.offsetLeft - (reel.clientWidth - t.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    left = EVERY; run();
  }
  /* it only turns while someone can see it and isn't reading or pointing at it */
  function run() {
    clearTimeout(timer); var on = seen && !over && !stopped && !document.hidden;
    if (began) { left = Math.max(400, left - (Date.now() - began)); began = 0; }
    box.classList.toggle('turning', on);
    if (on) { began = Date.now(); timer = setTimeout(function () { began = 0; show(cur + 1); }, left); }
  }
  function label() { play.textContent = stopped ? '▶ Play the show' : '❚❚ Pause the show'; }
  function hold() { stopped = true; label(); run(); }
  play.addEventListener('click', function () { stopped = !stopped; label(); if (!stopped) { over = false; show(cur + 1); } else run(); });
  screen.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = true; run(); } });
  screen.addEventListener('pointerleave', function () { over = false; run(); });
  screen.addEventListener('focusin', function () { over = true; run(); });
  screen.addEventListener('focusout', function () { over = false; run(); });
  document.addEventListener('visibilitychange', run);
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
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; run(); }, { threshold: .25 }).observe(screen);
  else { seen = true; run(); }
})();

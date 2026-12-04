/* ============================================================
   MAGICK MICA · HIDDEN ADVENT EGGS  (December 2026 only)
   ------------------------------------------------------------
   One tiny ornament hides on every page, tucked on the edge of a
   card below the first screen. Tap it and a little note opens with
   a door to one of the three advent calendars:
     · The Great Cosmic Chocolate & Candy Experiment
     · Magick AI Advent
     · Cosmic Circus Advent
   Which calendar a page points to, and where the egg sits, changes
   every day. Found eggs are remembered (localStorage) so the
   visitor can collect all three.

   Shows only in December 2026 (visitor's local time). From
   January 1 2027 the script does nothing, so nothing has to be
   removed by hand. Add ?eggs to any URL to preview it out of season.

   Use:  <script src="/mm-advent-eggs.js" defer></script>
   ============================================================ */
(function () {
  'use strict';
  if (window.__mmAdventEggs) return;
  window.__mmAdventEggs = 1;

  var now = new Date();
  var preview = /[?&]eggs\b/.test(location.search);
  if (!preview && !(now.getFullYear() === 2026 && now.getMonth() === 11)) return;

  var EGGS = [
    { id: 'choc', href: 'https://cosmic-chocolate.vercel.app/', ext: true,
      icon: '🍫', name: 'The Great Cosmic Chocolate & Candy Experiment',
      line: 'A new chocolate theme opens every night in the Chocolate Lab.',
      c1: '#ffcf8a', c2: '#a0522d', match: /cosmic-chocolate/ },
    { id: 'ai', href: '/advent/', icon: '✨', name: 'Magick AI Advent',
      line: 'One little AI spell a day, all the way to Christmas.',
      c1: '#c8b6ff', c2: '#6a3df0', match: /^\/advent(\/|$)/ },
    { id: 'circ', href: '/circus-advent.html', icon: '🎪', name: 'Cosmic Circus Advent',
      line: 'Step right up! A new circus door opens every day.',
      c1: '#ffb3c7', c2: '#e0245e', match: /^\/circus-advent/ }
  ];
  var KEY = 'mm_advent_eggs_v1';
  var PAGE = location.pathname.replace(/index\.html$/, '') || '/';

  function get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function put(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = hash(seed); return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var DAY = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  var R = rng('advent-egg|' + PAGE + '|' + DAY);

  // never point a calendar at itself
  var pool = EGGS.filter(function (e) { return !e.match.test(PAGE); });
  var egg = pool[Math.floor(R() * pool.length)];

  var CSS = ''
    + '.mmae-egg{position:absolute;z-index:41;width:26px;height:31px;padding:0;border:0;background:none;cursor:pointer;'
    +   'opacity:.9;transform-origin:50% 0;animation:mmae-sway 3.6s ease-in-out infinite;-webkit-tap-highlight-color:transparent;transition:opacity .2s}'
    + '.mmae-egg::before{content:"";position:absolute;inset:-11px}'
    + '.mmae-egg:hover,.mmae-egg:focus-visible{opacity:1;animation-duration:1.2s;outline:none}'
    + '.mmae-egg:focus-visible svg{filter:drop-shadow(0 0 6px #fff)}'
    + '.mmae-egg svg{width:100%;height:100%;display:block;filter:drop-shadow(0 0 5px rgba(255,255,255,.8)) drop-shadow(0 0 10px rgba(255,214,120,.55))}'
    + '.mmae-egg.fallback{position:relative;display:block;margin:18px auto 14px}'
    + '@keyframes mmae-sway{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}'
    + '.mmae-pop{position:fixed;z-index:9700;left:50%;bottom:22px;transform:translateX(-50%) translateY(12px) scale(.96);opacity:0;'
    +   'width:min(320px,calc(100vw - 28px));box-sizing:border-box;padding:16px 16px 14px;border-radius:16px;'
    +   'background:linear-gradient(160deg,#1c1036,#2b1450 60%,#3a1240);color:#fff8ef;'
    +   'border:2px solid transparent;background-clip:padding-box;box-shadow:0 0 0 2px #ff6b7d,0 0 0 5px #fff,0 0 0 7px #2fa36b,0 14px 40px rgba(0,0,0,.5);'
    +   'font:15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;transition:opacity .25s,transform .25s}'
    + '.mmae-pop.on{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}'
    + '.mmae-pop .k{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#ffcf8a;margin:0 0 6px;font-weight:700}'
    + '.mmae-pop h4{margin:0 0 4px;font-size:17px;line-height:1.25;color:#fff;font-weight:800}'
    + '.mmae-pop p{margin:0 0 12px;color:#e9ddff}'
    + '.mmae-pop .go{display:inline-block;padding:8px 14px;border-radius:999px;font-weight:800;text-decoration:none;color:#2a0b1e;'
    +   'background:repeating-linear-gradient(-45deg,#fff 0 8px,#ffd6de 8px 16px);box-shadow:0 2px 0 #c2184b}'
    + '.mmae-pop .go:hover{filter:brightness(1.05)}'
    + '.mmae-pop .x{position:absolute;top:6px;right:8px;width:30px;height:30px;border:0;background:none;color:#e9ddff;font-size:20px;cursor:pointer;line-height:1}'
    + '.mmae-pop .n{display:block;margin-top:10px;font-size:12px;color:#bfaee6}'
    + '.mmae-spark{position:fixed;z-index:9701;pointer-events:none;font-size:14px;animation:mmae-spark .8s ease-out forwards}'
    + '@keyframes mmae-spark{to{transform:translate(var(--dx),var(--dy)) scale(.4);opacity:0}}'
    + '@media (prefers-reduced-motion:reduce){.mmae-egg{animation:none}.mmae-pop{transition:none}.mmae-spark{display:none}}';

  // a little glass bauble with a cap, in the calendar's colours
  function bauble(c1, c2) {
    return '<svg viewBox="0 0 22 26" aria-hidden="true">'
      + '<path d="M11 0v4" stroke="#e8d9a8" stroke-width="1.2"/>'
      + '<rect x="7.5" y="3.5" width="7" height="4" rx="1" fill="#e8c766" stroke="#8a6d1f" stroke-width=".6"/>'
      + '<circle cx="11" cy="16" r="9" fill="' + c2 + '"/>'
      + '<circle cx="11" cy="16" r="9" fill="url(#g' + c2.slice(1) + ')"/>'
      + '<defs><radialGradient id="g' + c2.slice(1) + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/>'
      + '<stop offset=".35" stop-color="' + c1 + '" stop-opacity=".85"/><stop offset="1" stop-color="' + c2 + '" stop-opacity="0"/></radialGradient></defs>'
      + '<path d="M3 15.5c3 2 13 2 16 0" stroke="#fff" stroke-opacity=".7" stroke-width="1.1" fill="none" stroke-dasharray="1.6 1.6"/>'
      + '</svg>';
  }

  var SKIP_IN = 'header,nav,footer,.mm-ads,.mm-store,.mm-nav,.mm-drawer,.mmch-geode,.mmch-sheet,.xev,form,button,select,input,textarea,[aria-hidden="true"],dialog,canvas';
  function isGame() {
    var cs = document.querySelectorAll('canvas');
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i], st = getComputedStyle(c), r = c.getBoundingClientRect();
      // background sparkles and snowfall are fixed or click-through; a game canvas is neither
      if (st.position === 'fixed' || st.pointerEvents === 'none' || c.closest('[aria-hidden="true"]')) continue;
      if (r.width > 280 && r.height > 200) return true;
    }
    return false;
  }
  function candidates() {
    if (isGame()) return []; // never hide inside a game: it goes to the page's end instead
    var out = [], min = Math.min(window.innerHeight * 0.5, 420);
    var els = document.querySelectorAll('main article,main section,article,figure,li,div,[class*="card"],[class*="tile"],[class*="note"],[class*="issue"]');
    for (var i = 0; i < els.length && out.length < 600; i++) {
      var el = els[i];
      if (!el || el === document.body || el.closest(SKIP_IN)) continue;
      if (el.querySelector('.mmch-shard,canvas,iframe,video,button,[role="button"]')) continue;
      if (/pad|control|joystick|dpad|hud|stage|board|game|overlay|modal/i.test(typeof el.className === 'string' ? el.className : '')) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 150 || r.height < 56 || r.width > 1100 || r.height > 900) continue;
      if (r.top + window.scrollY < min) continue;
      var cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'contents' || cs.position === 'fixed' || cs.position === 'sticky') continue;
      out.push(el);
    }
    var cards = out.filter(function (el) {
      var cs = getComputedStyle(el);
      return parseFloat(cs.borderTopWidth) > 0 || cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor);
    });
    var list = cards.length >= 3 ? cards : out;
    // keep it within the first couple of scrolls, so it can actually be found
    var near = list.filter(function (el) { return el.getBoundingClientRect().top + window.scrollY < min + window.innerHeight * 1.6; });
    if (near.length >= 2) return near;
    // otherwise use the few highest spots on the page
    function top(el) { return el.getBoundingClientRect().top + window.scrollY; }
    return list.slice().sort(function (a, b) { return top(a) - top(b); }).slice(0, 4);
  }

  function make() {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'mmae-egg';
    b.setAttribute('aria-label', 'A hidden Christmas ornament. Tap it to find a secret advent door');
    b.title = 'Psst… a hidden ornament';
    b.innerHTML = bauble(egg.c1, egg.c2);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(b); }, true);
    return b;
  }

  function hide(tries) {
    var list = candidates();
    if (list.length < 2 && tries < 3 && !isGame()) { setTimeout(function () { hide(tries + 1); }, 1500); return; }
    var b = make();
    if (!list.length) {
      // game or app page with no cards: sit quietly at the very end of the page
      b.classList.add('fallback');
      document.body.appendChild(b);
      return;
    }
    var host = list[Math.floor(R() * list.length)];
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var corner = Math.floor(R() * 4);
    var clips = getComputedStyle(host).overflow !== 'visible';
    // cards that clip their overflow keep it inside the bottom edge, away from titles
    b.style[corner < 2 && !clips ? 'top' : 'bottom'] = clips ? '4px' : '-13px';
    b.style[corner % 2 ? 'left' : 'right'] = (8 + Math.floor(R() * 30)) + '%';
    host.appendChild(b);
  }

  function sparkle(x, y) {
    var bits = ['✦', '❄', '★', '✧', '❅', '✦'];
    for (var i = 0; i < 10; i++) {
      var s = document.createElement('i'); s.className = 'mmae-spark'; s.textContent = bits[i % bits.length];
      s.style.color = i % 2 ? egg.c1 : '#fff';
      var a = i / 10 * Math.PI * 2, d = 34 + Math.random() * 26;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      document.body.appendChild(s);
      setTimeout(function (n) { return function () { n.remove(); }; }(s), 900);
    }
  }

  var pop;
  function close() { if (!pop) return; var p = pop; pop = null; p.classList.remove('on'); setTimeout(function () { p.remove(); }, 260); }

  function open(b) {
    var r = b.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2);
    var st = get(); st[egg.id] = 1; put(st);
    var n = EGGS.filter(function (e) { return st[e.id]; }).length;
    var note = n >= 3 ? '🎄 You found all three secret doors. Merry everything!'
      : 'Secret doors found: ' + n + ' of 3. More ornaments hide on other pages.';
    close();
    pop = document.createElement('div');
    pop.className = 'mmae-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'You found a hidden advent door');
    pop.innerHTML = '<button type="button" class="x" aria-label="Close">×</button>'
      + '<p class="k">🎁 You found a hidden door!</p>'
      + '<h4>' + egg.icon + ' ' + esc(egg.name) + '</h4>'
      + '<p>' + esc(egg.line) + '</p>'
      + '<a class="go" href="' + egg.href + '"' + (egg.ext ? ' target="_blank" rel="noopener"' : '') + '>Open today\'s door →'
      + (egg.ext ? '<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"> (opens in a new tab)</span>' : '') + '</a>'
      + '<span class="n">' + note + '</span>';
    document.body.appendChild(pop);
    pop.querySelector('.x').addEventListener('click', close);
    requestAnimationFrame(function () { pop && pop.classList.add('on'); pop && pop.querySelector('.go').focus({ preventScroll: true }); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  document.addEventListener('click', function (e) { if (pop && !pop.contains(e.target)) close(); });

  function start() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    setTimeout(function () { hide(0); }, 1200); // after the page (and the crystal hunt) has laid out
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

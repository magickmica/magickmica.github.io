/* ============================================================
   LOOK SWITCH                                     shared/look.js
   A small Cosmic / Retro switch in the header. Cosmic is the
   default. The choice lives only in the page address (?look=retro)
   so a refresh keeps it; nothing is stored on the device.
   ============================================================ */
(function () {
  var body = document.body, url = new URL(location.href);
  var CSS = '.wm-look{margin-left:auto;display:inline-flex;flex:none;padding:3px;gap:3px;border-radius:999px;border:1px solid rgba(213,194,220,.34);background:rgba(4,5,9,.55)}' +
    '.wm-look button{min-height:32px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:#bdb3cc;cursor:pointer;font:700 12px/1 "Space Mono",ui-monospace,monospace;letter-spacing:.06em}' +
    '.wm-look button[aria-pressed="true"]{background:linear-gradient(100deg,#8fe9ff,#c4a3e6 50%,#ffa6e1);color:#0b0a1a}' +
    '.wm-body.retro .wm-look{border:0;border-radius:0;padding:2px;background:#e8e3f1;box-shadow:inset 1px 1px 0 #8a819f,inset -1px -1px 0 #fff}' +
    '.wm-body.retro .wm-look button{border-radius:0;color:#1a1530;font:700 12px/1 Tahoma,Verdana,sans-serif;letter-spacing:0}' +
    '.wm-body.retro .wm-look button[aria-pressed="true"]{background:linear-gradient(90deg,#3b2585,#8c54e8);color:#fff}';
  CSS += '.wm-more{margin-top:var(--wm-s7,48px)}.wm-more ul{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}' +
    '.wm-more a{display:flex;flex-direction:column;gap:4px;padding:16px 20px;border-radius:14px;border:1px solid rgba(213,194,220,.34);background:rgba(19,28,63,.58);text-decoration:none;color:#efe9f6}' +
    '.wm-more a:hover{border-color:#8fe9ff;box-shadow:0 0 24px rgba(150,103,186,.38)}' +
    '.wm-more b{font:700 1.05rem/1.2 Unbounded,system-ui,sans-serif}.wm-more span{font-size:.9rem;color:#bdb3cc}' +
    '.wm-more b::after{content:" \\2192";color:#8fe9ff}' +
    '.wm-body.retro .wm-more a{border:0;border-radius:0;background:#fbfaff;color:#1a1530;box-shadow:inset 0 0 0 3px #e8e3f1,inset -1px -1px 0 #4a4360,inset 1px 1px 0 #fff,0 18px 40px -20px rgba(0,0,0,.7)}' +
    '.wm-body.retro .wm-more b{font:800 1.05rem/1.2 ui-monospace,Menlo,Consolas,monospace;color:#2b1f72}.wm-body.retro .wm-more b::after{color:#8c54e8}.wm-body.retro .wm-more span{color:#5d5675}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.append(st);

  function apply(look, push) {
    var retro = look === 'retro';
    body.classList.toggle('retro', retro);
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.look === look)); });
    if (push) {
      var u = new URL(location.href);
      if (retro) u.searchParams.set('look', 'retro'); else u.searchParams.delete('look');
      history.replaceState(history.state, '', u);
    }
  }
  var box = document.createElement('div');
  box.className = 'wm-look'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Page look');
  var btns = [['cosmic', 'Cosmic'], ['retro', 'Retro']].map(function (p) {
    var b = document.createElement('button'); b.type = 'button'; b.dataset.look = p[0]; b.textContent = p[1];
    b.addEventListener('click', function () { apply(p[0], true); });
    box.append(b); return b;
  });
  var head = document.querySelector('.wm-header__in');
  if (head) { var meta = head.querySelector('.wm-header__meta'); head.insertBefore(box, meta); }
  apply(url.searchParams.get('look') === 'retro' ? 'retro' : 'cosmic', false);

  /* links to the other two machines, keeping the chosen look */
  var MACHINES = [['word-galaxy', 'My Word Galaxy', 'Your words as a spiral galaxy'],
    ['vocabulary-garden', 'My Vocabulary Garden', 'Your words grown into flowers'],
    ['our-constellation', 'Our Constellation', 'Two writers, one shared sky']];
  var here = (location.pathname.match(/wonder-machine\/([^/]+)/) || [])[1];
  var others = MACHINES.filter(function (m) { return m[0] !== here; });
  var foot = document.querySelector('.wm-footer');
  if (foot && others.length) {
    var nav = document.createElement('nav'); nav.className = 'wm-wrap wm-more'; nav.setAttribute('aria-label', 'More word machines');
    nav.innerHTML = '<p class="wm-kicker">More word machines</p><ul></ul>';
    var ul = nav.querySelector('ul');
    others.forEach(function (m) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = '../' + m[0] + '/'; a.dataset.base = a.href;
      a.innerHTML = '<b></b><span></span>'; a.querySelector('b').textContent = m[1]; a.querySelector('span').textContent = m[2];
      li.append(a); ul.append(li);
    });
    foot.parentNode.insertBefore(nav, foot);
    var syncLinks = function () {
      var retro = body.classList.contains('retro');
      nav.querySelectorAll('a').forEach(function (a) { a.href = a.dataset.base + (retro ? '?look=retro' : ''); });
    };
    syncLinks(); btns.forEach(function (b) { b.addEventListener('click', syncLinks); });
  }
})();

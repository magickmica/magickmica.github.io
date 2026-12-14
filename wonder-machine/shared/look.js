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
})();

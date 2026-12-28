/* MAGICKMICA · the three playable Art membership teasers on the homepage (#art-tease).
   Each one is a small taste. The full tools live on the members site. */
(function () {
  var root = document.getElementById('art-tease'); if (!root) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function load(cv, done) { var im = new Image(); im.onload = function () { done(im); }; im.src = cv.getAttribute('data-src'); }

  /* 1 · Pop Stop: one portrait, three prints made of comic dots */
  var pop = document.getElementById('at-pop'), px = pop.getContext('2d'), dots = document.getElementById('at-dots'), face = null, set = 0;
  var INKS = [
    [['#ffe600', '#1b0a3c'], ['#ff4fb0', '#2b0050'], ['#19e0ff', '#120a4a']],
    [['#ff7a1a', '#5a0030'], ['#c8ff2e', '#0c3b2e'], ['#c9a2ff', '#3a0a6e']],
    [['#ffffff', '#e0115f'], ['#ffd23d', '#0a3bd1'], ['#7ee8d0', '#a3006b']]
  ];
  function print() {
    if (!face) return;
    var W = pop.width / 3, H = pop.height, step = +dots.value, tall = step * .866, d = face.data, w = face.width, h = face.height;
    INKS[set].forEach(function (ink, n) {
      px.save(); px.beginPath(); px.rect(n * W, 0, W, H); px.clip();
      px.fillStyle = ink[0]; px.fillRect(n * W, 0, W, H); px.fillStyle = ink[1]; px.beginPath();
      for (var r = 0, y = 0; y < H + step; r++, y += tall) for (var x = r % 2 ? step / 2 : 0; x < W + step; x += step) {
        var k = (Math.min(h - 1, Math.floor(y / H * h)) * w + Math.min(w - 1, Math.floor(x / W * w))) * 4;
        var dark = Math.max(0, Math.min(1, (205 - (.3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2])) / 165)), q = Math.sqrt(dark) * step * .64;
        if (q > .4) { px.moveTo(n * W + x + q, y); px.arc(n * W + x, y, q, 0, 7); }
      }
      px.fill(); px.restore();
    });
  }
  dots.addEventListener('input', print);
  document.getElementById('at-inks').addEventListener('click', function () { set = (set + 1) % INKS.length; print(); });

  /* 2 · Chromagick: tap the picture, get that exact colour */
  var pick = document.getElementById('at-pick'), kx = pick.getContext('2d', { willReadFrequently: true }), train = null, hex = document.getElementById('at-hex'), chips = root.querySelectorAll('.at-chips i'), at = [.36, .3], got = [];
  function grab(add) {
    if (!train) return;
    var W = pick.width, H = pick.height, x = Math.round(at[0] * (W - 1)), y = Math.round(at[1] * (H - 1));
    kx.drawImage(train, 0, 0, W, H);
    var c = kx.getImageData(x, y, 1, 1).data, code = '#' + [c[0], c[1], c[2]].map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase();
    kx.lineWidth = 12; kx.strokeStyle = '#14051f'; kx.beginPath(); kx.arc(x, y, 30, 0, 7); kx.stroke();
    kx.lineWidth = 6; kx.strokeStyle = '#fff'; kx.stroke(); kx.lineWidth = 12; kx.strokeStyle = code; kx.beginPath(); kx.arc(x, y, 21, 0, 7); kx.stroke();
    hex.textContent = code;
    if (add) { got.unshift(code); got.length = Math.min(got.length, 5); } else got[0] = code;
    chips.forEach(function (i, n) { i.style.background = got[n] || ''; });
  }
  pick.addEventListener('click', function (e) {
    var b = pick.getBoundingClientRect();
    if (e.detail) at = [Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))];
    grab(true);
  });
  pick.addEventListener('keydown', function (e) {
    var m = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[e.key];
    if (m) { e.preventDefault(); at = [Math.max(0, Math.min(1, at[0] + m[0])), Math.max(0, Math.min(1, at[1] + m[1]))]; grab(false); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); grab(true); }
  });

  /* 3 · Graffiti Font Maker: your word in pen, then sprayed */
  var word = document.getElementById('at-word'), wall = root.querySelector('.at-wall'), pen = wall.querySelector('.at-pen'), art = wall.querySelector('.at-spray'), sprayT = 0;
  function fit(g) { /* centre the word on the wall and shrink long ones */
    g.removeAttribute('transform'); var b = g.getBBox(); if (!b.width) return;
    var k = Math.min(1.5, 232 / b.width, 104 / b.height);
    g.setAttribute('transform', 'translate(150 85) scale(' + k.toFixed(3) + ') translate(' + -(b.x + b.width / 2) + ' ' + -(b.y + b.height / 2) + ')');
  }
  function write() {
    var w = word.value.trim() || 'Mica';
    pen.querySelector('text').textContent = w;
    art.querySelectorAll('text').forEach(function (t) { t.textContent = w; });
    fit(pen.querySelector('g')); fit(art.querySelector('g'));
  }
  function spray() { clearTimeout(sprayT); wall.classList.remove('on'); sprayT = setTimeout(function () { wall.classList.add('on'); }, reduce ? 0 : 650); }
  word.addEventListener('input', function () { write(); spray(); });
  write(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(write);

  /* the pictures load, and the first spray happens, when someone scrolls here */
  function wake() {
    load(pop, function (im) {
      var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; var g = c.getContext('2d'); g.drawImage(im, 0, 0);
      face = g.getImageData(0, 0, im.width, im.height); print();
    });
    load(pick, function (im) { train = im; /* a few neon colours to start with */ [[0.659, 0.248], [0.896, 0.534], [0.14, 0.201], [0.229, 0.937]].forEach(function (p) { at = p; grab(true); }); });
  }
  function once(el, opt, run) {
    if (!('IntersectionObserver' in window)) return run();
    var io = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { io.disconnect(); run(); } }, opt); io.observe(el);
  }
  once(root, { rootMargin: '200px' }, wake);
  once(wall, { threshold: .6 }, function () { write(); spray(); });
})();

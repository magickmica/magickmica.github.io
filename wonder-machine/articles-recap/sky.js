/* MY ARTICLES RECAP · the cosmic sky behind the page
   Layers of stars, nebula clouds and a moon that drift at different
   speeds as you scroll (and, on desktop, as you move the pointer).
   Cosmic look only; Retro hides it. Still for reduced motion. */
(function () {
  var sky = document.querySelector('.ar-sky');
  if (!sky) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // star fields drawn as box-shadows on one tiny dot per layer
  var COLORS = ['#ffffff', '#ffffff', '#ffffff', '#ffe7c4', '#ffd1f0', '#d9c8ff', '#bff4ff'];
  function field(n, size, area) {
    var s = [];
    for (var i = 0; i < n; i++) {
      var x = Math.round(Math.random() * area.w), y = Math.round(Math.random() * area.h);
      var c = COLORS[(Math.random() * COLORS.length) | 0];
      s.push(x + 'px ' + y + 'px 0 ' + (size > 1 ? (size - 1) / 2 : 0) + 'px ' + c);
    }
    return s.join(',');
  }
  var area = { w: 2600, h: 2600 };
  sky.querySelectorAll('[data-stars]').forEach(function (el) {
    var p = el.dataset.stars.split(',');
    var shadow = field(+p[0], +p[1], area);
    // two copies, one under the other, so the field wraps as you scroll
    for (var k = 0; k < 2; k++) {
      var dot = document.createElement('i');
      dot.className = 'ar-sky__dots';
      dot.style.boxShadow = shadow;
      dot.style.top = (k * area.h) + 'px';
      el.append(dot);
    }
  });

  if (still) return;

  // parallax: each layer moves by its data-depth
  var layers = [].slice.call(sky.querySelectorAll('[data-depth]')).map(function (el) {
    return { el: el, d: +el.dataset.depth, wrap: el.hasAttribute('data-stars') };
  });
  var px = 0, py = 0, tx = 0, ty = 0, queued = false;
  function frame() {
    queued = false;
    tx += (px - tx) * 0.08; ty += (py - ty) * 0.08;
    var sy = window.scrollY || 0;
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      var y = sy * L.d;
      if (L.wrap) y = y % area.h;
      L.el.style.transform = 'translate3d(' + (tx * L.d * 40).toFixed(1) + 'px,' + (ty * L.d * 30 - y).toFixed(1) + 'px,0)';
    }
    if (Math.abs(px - tx) > 0.002 || Math.abs(py - ty) > 0.002) ask();
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  if (matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', function (e) {
      px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; ask();
    }, { passive: true });
  }
  ask();

  // a shooting star every so often
  var shoots = sky.querySelector('.ar-sky__shoots');
  function shoot() {
    if (!document.hidden && !document.body.classList.contains('retro')) {
      var s = document.createElement('i');
      s.className = 'ar-shoot';
      s.style.left = (20 + Math.random() * 75) + '%';
      s.style.top = (Math.random() * 45) + '%';
      s.style.setProperty('--len', (120 + Math.random() * 140) + 'px');
      shoots.append(s);
      setTimeout(function () { s.remove(); }, 1800);
    }
    setTimeout(shoot, 3500 + Math.random() * 6000);
  }
  setTimeout(shoot, 1500);
})();

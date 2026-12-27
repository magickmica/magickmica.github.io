/* The free pretty prompt on the Magick Mica Art invitation: tap a phrase to change it, shuffle all of it, copy it. */
(function () {
  var PARTS = {
    who: ['A moon fox', 'A teacup castle', 'A ballerina jellyfish', 'A marshmallow astronaut', 'A tiny velvet dragon', 'A clockwork hummingbird', 'A candy-striped whale', 'An owl librarian', 'A rose with butterfly wings', 'A sleepy cloud queen'],
    where: ['in a library of falling stars', 'above a sea of pink clouds', 'inside a snow globe at midnight', 'at a café on the rings of Saturn', 'in a garden where crystals bloom', 'on a carousel at the edge of the galaxy', 'in a forest of paper lanterns', 'beside a waterfall of liquid light'],
    made: ['made of spun sugar and opal', 'stitched from iridescent silk', 'sculpted in glossy chocolate and gold leaf', 'painted in melting watercolor', 'built from stained glass', 'carved from rose quartz', 'folded from holographic paper', 'dusted in glitter and frost'],
    light: ['lit by lavender moonlight', 'glowing from the inside', 'in soft peach sunrise light', 'under neon pink and teal lights', 'in candlelight and drifting sparkles', 'under a slow aurora']
  };
  var box = document.getElementById('prompt'), copy = document.getElementById('copy'), said = document.getElementById('said');
  if (!box) return;
  var spots = [].slice.call(box.querySelectorAll('[role=button]'));
  function swap(b) {
    var others = PARTS[b.dataset.part].filter(function (x) { return x !== b.textContent; });
    b.textContent = others[Math.floor(Math.random() * others.length)];
    copy.textContent = 'Copy this prompt'; said.textContent = '';
  }
  spots.forEach(function (b) { 
    b.addEventListener('click', function () { swap(b); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); swap(b); } });
  });
  document.getElementById('shuffle').addEventListener('click', function () { spots.forEach(swap); said.textContent = box.textContent.replace(/\s+/g, ' ').trim(); });
  copy.addEventListener('click', function () {
    var text = box.textContent.replace(/\s+/g, ' ').trim();
    function done() { copy.textContent = 'Copied ✓'; said.textContent = 'Prompt copied.'; }
    function byHand() {      /* no clipboard here: copy it the old way, or leave it selected */
      var r = document.createRange(), s = getSelection(); r.selectNodeContents(box); s.removeAllRanges(); s.addRange(r);
      try { if (document.execCommand('copy')) { s.removeAllRanges(); return done(); } } catch (e) {}
      copy.textContent = 'Selected: copy it now';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, byHand); else byHand();
  });
})();

/* The Magick Post's front-page picture moves, unless the visitor asked for less motion. */
(function () {
  var v = document.querySelector('.moving video');
  if (!v || !window.matchMedia) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  v.addEventListener('playing', function () { v.classList.add('on'); });
  function set() {
    if (still.matches) { v.pause(); v.classList.remove('on'); }
    else { var p = v.play(); if (p) p.catch(function () {}); }
  }
  if (still.addEventListener) still.addEventListener('change', set);
  set();
})();

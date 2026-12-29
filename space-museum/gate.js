(function () {
  var stage = document.getElementById('stage'), gate = document.getElementById('gate'), keeper = document.getElementById('keeper'),
      say = document.getElementById('say'), enter = document.getElementById('enter'), view = document.getElementById('view'),
      words = say.querySelector('p'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, timer = 0;

  function fitNav() { var bar = document.querySelector('.mm-bar'); if (bar) document.documentElement.style.setProperty('--nav-h', bar.offsetHeight + 'px'); }
  addEventListener('DOMContentLoaded', fitNav); addEventListener('load', fitNav); addEventListener('resize', fitNav); fitNav();

  // light bulbs along the arch
  var bulbs = '', n = 26;
  for (var i = 0; i <= n; i++) { var a = Math.PI * i / n; bulbs += '<circle cx="' + (500 - 347 * Math.cos(a)).toFixed(1) + '" cy="' + (520 - 347 * Math.sin(a)).toFixed(1) + '" r="6"/>'; }
  document.getElementById('bulbs').innerHTML = bulbs;

  // the keeper starts out stern, then warms up. Tapping the keeper brings the next line
  var LINES = [['stern', 'Halt! Who comes to my gate?'], ['wow', 'A visitor! All the way out here?'], ['smile', 'Welcome! The art is waiting for you.'],
    ['stern', 'No licking the walls. Yes, they are candy.'], ['wow', 'You still want to talk to me?'], ['smile', 'Go on in. I will keep the lights on.']];
  var line = 2, chat = 0;
  function speak(face, text) { say.setAttribute('data-face', face); words.textContent = text; }
  function next() { line = (line + 1) % LINES.length; speak(LINES[line][0], LINES[line][1]); }
  function greet() { clearInterval(chat); if (still) return; line = -1; next(); chat = setInterval(function () { next(); if (line === 2) clearInterval(chat); }, 3000); }
  greet();
  keeper.addEventListener('click', function () { if (timer) return; clearInterval(chat); next(); });

  // which room shows through the open gate
  var pics = { 'star-dock': view.querySelector('img') };
  function show(name) {
    var im = pics[name];
    if (!im) { im = pics[name] = new Image(); im.alt = ''; im.src = '../cosmic-museum/' + name + '.webp?v=2'; view.appendChild(im); }
    Object.keys(pics).forEach(function (k) { pics[k].classList.toggle('on', k === name); });
  }

  function open(href, room) {
    if (timer) return;
    show(room || 'star-dock');
    scrollTo({ top: 0, behavior: 'smooth' });
    clearInterval(chat); speak('smile', 'Right this way.');
    keeper.classList.add('turned');
    timer = setTimeout(function () {
      stage.classList.add('opening');
      timer = setTimeout(function () { location.href = href; }, 2600);
    }, room ? 700 : 250);
  }
  function plain(e) { return e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || still; }
  enter.addEventListener('click', function (e) { if (plain(e)) return; e.preventDefault(); open(enter.href); });
  gate.addEventListener('click', function () { enter.click(); });
  ['mouseenter', 'focus'].forEach(function (t) { enter.addEventListener(t, function () { gate.classList.add('peek'); }); });
  ['mouseleave', 'blur'].forEach(function (t) { enter.addEventListener(t, function () { gate.classList.remove('peek'); }); });
  document.querySelectorAll('#rooms a').forEach(function (a) {
    a.addEventListener('pointerenter', function () { show(a.getAttribute('data-pic')); });
    a.addEventListener('click', function (e) { if (plain(e)) return; e.preventDefault(); open(a.href, a.getAttribute('data-pic')); });
  });

  // coming back with the Back button: close the gate again
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    clearTimeout(timer); timer = 0;
    stage.classList.remove('opening'); keeper.classList.remove('turned'); greet(); show('star-dock');
  });
})();

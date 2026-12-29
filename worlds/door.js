/* MAGICKMICA · the homepage door to "Your worlds". Plays the film only while it is on screen,
   lights the tool that the film is visiting, and carries a typed handle to the flight. */
(function () {
  'use strict';
  var sec = document.getElementById('your-worlds'); if (!sec) return;
  var film = sec.querySelector('video'), pause = sec.querySelector('.wdr-pause'), four = [].slice.call(sec.querySelectorAll('.wdr-four li'));
  var FIRST = 1.2, EACH = 3.8, LAST = 15.4; /* seconds: when the film nears the first tool, how long it gives each, when it starts over */
  var net = navigator.connection || {}, seen = false, stopped = false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || net.saveData || !('IntersectionObserver' in window)) return; /* the still picture stays */
  function sync() {
    if (seen && !stopped) { if (!film.src) film.src = film.getAttribute('data-src'); var p = film.play(); if (p && p.catch) p.catch(function () { /* the still picture stays */ }); }
    else film.pause();
    pause.textContent = stopped ? '▶' : '❚❚'; pause.setAttribute('aria-label', stopped ? 'Play the film' : 'Pause the film');
  }
  film.addEventListener('playing', function () { film.classList.add('on'); pause.hidden = false; });
  film.addEventListener('timeupdate', function () { var t = film.currentTime, n = t < FIRST || t > LAST ? -1 : Math.min(3, Math.floor((t - FIRST) / EACH)); four.forEach(function (li, i) { li.classList.toggle('lit', i === n); }); });
  pause.addEventListener('click', function () { stopped = !stopped; sync(); });
  new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; sync(); }, { threshold: .2 }).observe(film.parentNode);
})();

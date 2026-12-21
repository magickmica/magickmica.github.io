/* ============================================================
   MY WORD GALAXY · 3D ORBIT VIEW            word-galaxy/orbit.js
   ------------------------------------------------------------
   The same galaxy as the flat picture, lifted into 3D on a canvas.
   No libraries: a tiny perspective camera that orbits a look-at
   point. The flat layout gives every star its x and z; a seeded
   height (thicker near the core) gives the disk its depth, so the
   same words always make the same sky.

     const o = createOrbit(host, { say })
     o.setData({ L, A, F, palette, font, countBy, seed, unit })
     o.show() / o.hide()     o.tour()     o.destroy()

   Drag to orbit, scroll or pinch to zoom, tap a star to fly to it.
   Keyboard: arrows orbit, + and - zoom, Enter flies to the next
   brightest star, Escape flies back out or ends the tour.
   Nothing is saved anywhere.
   ============================================================ */
import { PALETTES, fontOf, SIZE } from './galaxy.js';
import { createRandom, hashString } from '../shared/seeded-random.js';

const PITCH_MIN = 0.12, PITCH_MAX = 1.54, DIST_MIN = 240, DIST_MAX = 2400, HOME = { yaw: 0.35, pitch: 0.92, dist: 1150 };
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const fmt = n => Number(n || 0).toLocaleString('en-US');

function rgba(hex, a) {
  const h = hex.replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
}
/* a soft round glow, drawn once per color and stamped many times */
const spriteCache = new Map();
function sprite(color, strength = 0.6) {
  const key = color + strength;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, rgba(color, strength)); gr.addColorStop(0.35, rgba(color, strength * 0.35)); gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  spriteCache.set(key, c); return c;
}

/** Lift the flat layout into 3D. Deterministic: same layout + seed = same sky. */
export function buildScene(L, seed) {
  const R = createRandom(hashString(String(seed) + ':orbit'));
  const CY = (L.h || SIZE) / 2;
  const gauss = () => (R() + R() + R() - 1.5) / 1.5;                     // soft bell, about -1..1
  const thick = d => 10 + 80 * Math.exp(-d / 150);                         // a bulge in the middle, thin arms
  /* x stays x; the flat picture's "down" becomes the disk's "towards you" (Z), so looking straight down matches the flat view */
  const stars = L.stars.map(s => {
    const X = s.x - SIZE / 2, Z = CY - s.y, d = Math.hypot(X, Z);
    const Y = s.rank === 1 ? 0 : d > 450 ? gauss() * 170 : gauss() * thick(d) * 1.4;
    return { s, X, Y, Z };
  });
  const dust = L.dust.map(d => {
    const X = d.x - SIZE / 2, Z = CY - d.y;
    return { X, Y: gauss() * thick(Math.hypot(X, Z)) * 0.8, Z, r: d.r, o: d.o, arm: d.arm };
  });
  for (let k = 0; k < 320; k++) {                                          // the glowing bulge
    const a = R() * Math.PI * 2, d = Math.pow(R(), 1.7) * 150;
    dust.push({ X: Math.cos(a) * d, Y: gauss() * (60 - d * 0.3), Z: Math.sin(a) * d, r: 0.5 + R() * 1.1, o: 0.2 + R() * 0.5, arm: -1 });
  }
  const sky = [];                                                          // far stars on a big shell around everything
  for (let k = 0; k < 420; k++) {
    const u = R() * 2 - 1, a = R() * Math.PI * 2, rr = 2600 + R() * 900, q = Math.sqrt(1 - u * u);
    sky.push({ X: Math.cos(a) * q * rr, Y: u * rr, Z: Math.sin(a) * q * rr, r: 0.4 + R() * 1.2, o: 0.25 + R() * 0.6 });
  }
  return { stars, dust, sky };
}

export function createOrbit(host, { say = () => {} } = {}) {
  /* ── DOM ── */
  const wrap = document.createElement('div'); wrap.className = 'wg-o'; wrap.hidden = true;
  const canvas = document.createElement('canvas'); canvas.className = 'wg-o__canvas'; canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-roledescription', '3D galaxy');
  const card = document.createElement('div'); card.className = 'wg-o__card'; card.hidden = true;
  const cardKick = document.createElement('p'); cardKick.className = 'wg-o__kick';
  const cardWord = document.createElement('p'); cardWord.className = 'wg-o__word';
  const cardText = document.createElement('p'); cardText.className = 'wg-o__text';
  const cardRow = document.createElement('div'); cardRow.className = 'wg-o__row';
  card.append(cardKick, cardWord, cardText, cardRow);
  const btn = (cls, text, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'wg-o__btn ' + cls; b.textContent = text; if (label) b.setAttribute('aria-label', label); return b; };
  const bar = document.createElement('div'); bar.className = 'wg-o__bar';
  const tourBtn = btn('wg-o__tour', '✦ Star tour');
  const zoomIn = btn('wg-o__z', '+', 'Zoom in'), zoomOut = btn('wg-o__z', '−', 'Zoom out'), homeBtn = btn('wg-o__z', '⟲', 'Back to the whole galaxy');
  const zooms = document.createElement('div'); zooms.className = 'wg-o__zooms'; zooms.append(zoomIn, zoomOut, homeBtn);
  bar.append(tourBtn, zooms);
  const hint = document.createElement('p'); hint.className = 'wg-o__hint'; hint.setAttribute('aria-hidden', 'true');
  hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Swipe sideways to spin · two fingers to zoom and tilt' : 'Drag to orbit · scroll to zoom · click a star';
  hint.addEventListener('animationend', () => hint.remove());           // shown once, then gone
  wrap.append(canvas, hint, card, bar);
  host.append(wrap);
  const g = canvas.getContext('2d');

  /* ── state ── */
  let data = null, scene = null, P = PALETTES.aurora, FT = fontOf('clean');
  const cam = { yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist, tx: 0, ty: 0, tz: 0 };
  let fly = null;                     // { from, to, t0, dur }
  let active = false, visible = true, raf = 0, last = 0, lastTouch = -1e9, intro = false;
  let vel = 0;                        // spin left over from a flick
  let selected = null, cursor = -1;   // cursor: index in brightest-first order, for Enter
  let tour = null;                    // { stops, i, timer, manual }
  let shown = [];                     // projected stars for picking
  let W = 0, H = 0, dpr = 1, lift = 0;   // lift: raise the view while a card covers the bottom
  const liftGoal = () => card.hidden ? 0 : Math.min(H * 0.24, card.offsetHeight * 0.55);

  /* ── camera ── */
  function flyTo(to, dur = 1700) {
    const from = { ...cam };
    const target = { ...from, ...to };
    if (reduceMotion() || dur <= 0) { Object.assign(cam, target); fly = null; kick(); return; }
    fly = { from, to: target, t0: performance.now(), dur }; kick();
  }
  const homeView = () => ({ ...HOME, yaw: cam.yaw + 0.25, tx: 0, ty: 0, tz: 0 });
  function touch() { lastTouch = performance.now(); }

  /* ── drawing ── */
  function resize() {
    const r = host.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    kick();
  }

  function frame(now) {
    raf = 0;
    if (!active || !data) return;
    const dt = Math.min(64, now - (last || now)); last = now;
    let moving = Math.abs(lift - liftGoal()) > 0.5;
    if (fly) {
      const t = clamp((now - fly.t0) / fly.dur, 0, 1), e = ease(t);
      for (const k in fly.to) cam[k] = fly.from[k] + (fly.to[k] - fly.from[k]) * e;
      if (t >= 1) { fly = null; if (intro) intro = false; }
      moving = true;
    } else if (Math.abs(vel) > 0.00002) {
      cam.yaw += vel * dt; vel *= Math.pow(0.94, dt / 16); moving = true;
    } else if (!reduceMotion() && !tour && !selected && now - lastTouch > 5000) {
      cam.yaw += 0.00006 * dt; moving = true;                                  // a slow idle drift
    }
    if (!reduceMotion()) moving = true;                                        // stars twinkle
    draw(now);
    if (moving && visible) raf = requestAnimationFrame(frame);
  }
  function kick() { if (active && visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } }

  function draw(now) {
    lift += (liftGoal() - lift) * 0.12;
    const F = W * 1.1, cx = W / 2, cy = H / 2 - lift;
    const cyw = Math.cos(cam.yaw), syw = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const proj = (X, Y, Z) => {
      const x = X - cam.tx, y = Y - cam.ty, z = Z - cam.tz;
      const x1 = x * cyw - z * syw, z1 = x * syw + z * cyw;
      const y1 = y * cp + z1 * sp, d = -y * sp + z1 * cp + cam.dist;
      if (d < 30) return null;
      const k = F / d; return { x: cx + x1 * k, y: cy - y1 * k, k, d };
    };
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.8);
    bg.addColorStop(0, P.bg0); bg.addColorStop(1, P.bg1);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = bg; g.fillRect(0, 0, W, H);

    const tw = reduceMotion() ? 0 : now / 900;
    g.fillStyle = '#fff';
    scene.sky.forEach((p, i) => {
      const q = proj(p.X, p.Y, p.Z); if (!q || q.x < -4 || q.x > W + 4 || q.y < -4 || q.y > H + 4) return;
      g.globalAlpha = p.o * (0.75 + 0.25 * Math.sin(tw + i));
      g.fillRect(q.x, q.y, p.r, p.r);
    });

    g.globalCompositeOperation = 'lighter';
    const core = proj(0, 0, 0);
    if (core) { const s = 300 * core.k; g.globalAlpha = 0.8; g.drawImage(sprite(P.core, 0.55), core.x - s, core.y - s, s * 2, s * 2);
      const s2 = 130 * core.k; g.drawImage(sprite(P.arms[1], 0.4), core.x - s2, core.y - s2, s2 * 2, s2 * 2); }
    scene.dust.forEach(p => {
      const q = proj(p.X, p.Y, p.Z); if (!q) return;
      const r = Math.max(0.6, p.r * q.k * 1.1);
      g.globalAlpha = Math.min(1, p.o * 1.1);
      g.fillStyle = p.arm < 0 ? P.core : P.arms[p.arm % P.arms.length];
      g.fillRect(q.x - r / 2, q.y - r / 2, r, r);
    });

    /* stars: far ones first so near ones sit on top */
    const list = [];
    scene.stars.forEach(st => { const q = proj(st.X, st.Y, st.Z); if (q) list.push({ st, q }); });
    list.sort((a, b) => b.q.d - a.q.d);
    shown = list;

    /* the constellation line through the tour's stars so far */
    if (tour && tour.line.length > 1) {
      g.globalAlpha = 0.9; g.strokeStyle = rgba(P.arms[0], 0.9); g.lineWidth = 1.8; g.setLineDash([6, 6]);
      g.shadowColor = P.arms[0]; g.shadowBlur = 8;
      g.beginPath(); let started = false;
      tour.line.forEach(st => { const q = proj(st.X, st.Y, st.Z); if (!q) return; if (!started) { g.moveTo(q.x, q.y); started = true; } else g.lineTo(q.x, q.y); });
      g.stroke(); g.setLineDash([]); g.shadowBlur = 0;
    }

    list.forEach(({ st, q }) => {
      const s = st.s, col = P.stars[s.tier], on = st === selected;
      const glow = Math.min(60, s.r * 4.2 * q.k) * (on ? 1.6 : 1) * (1 + (reduceMotion() ? 0 : 0.08 * Math.sin(now / 700 + s.rank)));
      g.globalAlpha = 1; g.drawImage(sprite(col, 0.7), q.x - glow, q.y - glow, glow * 2, glow * 2);
      g.fillStyle = col; g.beginPath(); g.arc(q.x, q.y, clamp(s.r * q.k, 1, 14), 0, Math.PI * 2); g.fill();
    });

    g.globalCompositeOperation = 'source-over';
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    list.forEach(({ st, q }) => {
      const lit = tour && !selected && tour.line.includes(st);           // the constellation's stars stay bright
      const s = st.s, on = st === selected || lit, fs = Math.min(s.fs * q.k, on ? clamp(W * 0.06, 22, 40) : clamp(W * 0.045, 16, 28));
      if (fs < 8.5 && !on) return;
      const fog = clamp(1.25 - q.d / (cam.dist * 1.9), 0.25, 1);
      g.globalAlpha = on ? 1 : fog * (fs < 11 ? (fs - 8.5) / 2.5 : 1) * (selected || (tour && tour.i === tour.stops.length - 1) ? 0.4 : 1);
      g.font = (s.tier === 0 || on ? FT.w[0] : FT.w[1]) + ' ' + Math.round(Math.max(fs, on ? 13 : 0) * 10) / 10 + 'px ' + FT.family;
      g.fillStyle = on ? '#fff' : s.tier < 2 ? P.label : P.dim;
      g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 6;
      g.fillText(s.word, q.x, q.y + Math.min(s.r * q.k, 14) + fs * 0.95);
      g.shadowBlur = 0;
      if (on) {
        g.globalAlpha = 0.9; g.strokeStyle = P.arms[0]; g.lineWidth = 1.5;
        g.beginPath(); g.arc(q.x, q.y, clamp(s.r * q.k * 2.4, 10, 30), 0, Math.PI * 2); g.stroke();
      }
    });
    g.globalAlpha = 1;
  }

  /* ── picking a star ── */
  function pick(px, py) {
    let best = null, bd = Infinity;
    shown.forEach(({ st, q }) => {
      const d = Math.hypot(q.x - px, q.y - py), reach = Math.max(18, st.s.r * q.k * 2.6);
      if (d < reach && d < bd) { bd = d; best = st; }
    });
    return best;
  }
  const byRank = () => scene.stars.slice().sort((a, b) => a.s.rank - b.s.rank);

  function describe(st) {
    const s = st.s, u = data.unit || 'notes';
    return 'Used ' + fmt(s.uses) + (s.uses === 1 ? ' time' : ' times') + ' in ' + fmt(s.docs) + ' ' + (s.docs === 1 ? u.replace(/s$/, '') : u) + '. Rank ' + s.rank + '.';
  }
  function showCard(kick, word, text, buttons) {
    cardKick.textContent = kick; cardWord.textContent = word; cardText.textContent = text;
    cardRow.replaceChildren(...buttons); card.hidden = false;
  }
  function hideCard() { card.hidden = true; }

  function select(st, { fromTour = false } = {}) {
    selected = st;
    if (!st) { hideCard(); kick(); return; }
    cursor = byRank().indexOf(st);
    flyTo({ tx: st.X, ty: st.Y, tz: st.Z, dist: W < 520 ? 760 : 640, pitch: clamp(cam.pitch, 0.45, 0.9), yaw: cam.yaw + (fromTour ? 0.9 : 0.35) });
    if (!fromTour) {
      const out = btn('wg-o__ghost', 'Fly back out'); out.onclick = () => { select(null); flyTo(homeView()); canvas.focus(); };
      showCard('Star · rank ' + st.s.rank, st.s.word, describe(st), [out]);
      say('✦ ' + st.s.word + ': ' + describe(st));
    }
  }

  /* ── the guided tour ── */
  function buildStops() {
    const top = byRank(), F = data.F || {};
    const stops = [{ kind: 'intro' }];
    top.slice(0, 4).forEach((st, i) => stops.push({ kind: 'star', st, kick: i === 0 ? 'Cosmic signature' : 'Next brightest' }));
    const un = F.unexpected && top.find(st => st.s.word === F.unexpected.word);
    if (un && !stops.some(x => x.st === un)) stops.push({ kind: 'star', st: un, kick: 'Unexpected star' });
    stops.push({ kind: 'outro' });
    return stops;
  }
  function startTour() {
    if (!scene) return;
    endTour(true);
    selected = null;
    tour = { stops: buildStops(), i: -1, timer: 0, manual: reduceMotion(), line: [] };
    tourBtn.textContent = '■ End tour';
    wrap.classList.add('is-touring');
    go(0);
  }
  function go(i) {
    if (!tour) return;
    clearTimeout(tour.timer);
    tour.i = clamp(i, 0, tour.stops.length - 1);
    const stop = tour.stops[tour.i], n = tour.stops.length, label = 'Star tour · ' + (tour.i + 1) + ' of ' + n;
    tour.line = tour.stops.slice(0, tour.i + 1).filter(x => x.st).map(x => x.st);
    const back = btn('wg-o__ghost', '‹ Back'); back.disabled = tour.i === 0; back.onclick = () => { tour.manual = true; go(tour.i - 1); };
    const next = btn('', tour.i === n - 1 ? 'Finish ✦' : 'Next ›'); next.onclick = () => { if (tour.i === n - 1) endTour(); else { tour.manual = true; go(tour.i + 1); } };
    if (stop.kind === 'intro') {
      selected = null;
      flyTo({ tx: 0, ty: 0, tz: 0, dist: 1300, pitch: 1.05, yaw: cam.yaw + 0.5 }, 1900);
      showCard(label, data.F ? data.F.title : 'Your galaxy', 'A short flight past the words you came back to most. Bigger, brighter stars are words you used ' + (data.countBy === 'docs' ? 'in more ' + (data.unit || 'notes') : 'more often') + '.', [back, next]);
      say('Star tour started. ' + (data.F ? data.F.title : ''));
    } else if (stop.kind === 'star') {
      selected = stop.st; select(stop.st, { fromTour: true });
      showCard(label + ' · ' + stop.kick, stop.st.s.word, describe(stop.st), [back, next]);
      say('✦ ' + stop.kick + ': ' + stop.st.s.word + '. ' + describe(stop.st));
    } else {
      selected = null;
      flyTo({ tx: 0, ty: 0, tz: 0, dist: 980, pitch: 1.0, yaw: cam.yaw + 0.7 }, 2400);
      showCard(label, 'Your constellation', 'Your brightest stars, joined by a line of stardust. Drag to orbit, or tap any star to read it.', [back, next]);
      say('Your constellation: ' + tour.line.map(st => st.s.word).join(', ') + '.');
    }
    if (!tour.manual && tour.i < n - 1) tour.timer = setTimeout(() => tour && !tour.manual && go(tour.i + 1), stop.kind === 'intro' ? 4800 : 5600);
  }
  function endTour(silent) {
    if (!tour) return;
    clearTimeout(tour.timer); tour = null;
    tourBtn.textContent = '✦ Star tour';
    wrap.classList.remove('is-touring');
    if (!silent) { selected = null; hideCard(); flyTo(homeView()); say('Tour ended. Drag to orbit, or tap any star to read it.'); }
    kick();
  }

  /* ── pointer, wheel, keys ── */
  const pts = new Map();
  let downAt = null, moved = 0, pinch0 = 0, pinchY = 0;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { downAt = { x: e.clientX, y: e.clientY }; moved = 0; }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); pinchY = (a.y + b.y) / 2; }
    fly = intro ? null : fly; vel = 0; touch();
    if (tour) tour.manual = true;
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 4) return;
      fly = null;
      cam.yaw -= dx * 0.006; vel = -dx * 0.006 / 16;
      if (e.pointerType !== 'touch') cam.pitch = clamp(cam.pitch + dy * 0.005, PITCH_MIN, PITCH_MAX);
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), my = (a.y + b.y) / 2;
      if (pinch0) cam.dist = clamp(cam.dist * pinch0 / d, DIST_MIN, DIST_MAX);
      cam.pitch = clamp(cam.pitch + (my - pinchY) * 0.005, PITCH_MIN, PITCH_MAX);
      pinch0 = d; pinchY = my; moved = 99; fly = null;
    }
    touch(); kick();
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    const single = pts.size === 1;
    pts.delete(e.pointerId);
    if (e.type === 'pointerup' && single && moved < 6) {
      const r = canvas.getBoundingClientRect(), st = pick(e.clientX - r.left, e.clientY - r.top);
      if (st) { if (tour) endTour(true); select(st); }
    }
    if (pts.size < 2) pinch0 = 0;
    touch(); kick();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); fly = null;
    cam.dist = clamp(cam.dist * Math.exp(e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0012)), DIST_MIN, DIST_MAX);
    touch(); kick();
  }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const k = e.key; let hit = true;
    if (k === 'ArrowLeft') cam.yaw += 0.12; else if (k === 'ArrowRight') cam.yaw -= 0.12;
    else if (k === 'ArrowUp') cam.pitch = clamp(cam.pitch + 0.08, PITCH_MIN, PITCH_MAX);
    else if (k === 'ArrowDown') cam.pitch = clamp(cam.pitch - 0.08, PITCH_MIN, PITCH_MAX);
    else if (k === '+' || k === '=') cam.dist = clamp(cam.dist * 0.85, DIST_MIN, DIST_MAX);
    else if (k === '-' || k === '_') cam.dist = clamp(cam.dist / 0.85, DIST_MIN, DIST_MAX);
    else if (k === 'Enter' || k === ' ') { const r = byRank(); if (tour) endTour(true); select(r[(cursor + 1) % r.length]); }
    else if (k === 'Escape') { if (tour) endTour(); else if (selected) { select(null); flyTo(homeView()); } else hit = false; }
    else hit = false;
    if (hit) { e.preventDefault(); fly = k === 'Enter' || k === ' ' || k === 'Escape' ? fly : null; touch(); kick(); }
  });
  const zoom = f => { fly = null; flyTo({ dist: clamp(cam.dist * f, DIST_MIN, DIST_MAX) }, 400); touch(); };
  zoomIn.onclick = () => zoom(0.75);
  zoomOut.onclick = () => zoom(1 / 0.75);
  homeBtn.onclick = () => { if (tour) endTour(true); select(null); flyTo(homeView()); touch(); };
  tourBtn.onclick = () => tour ? endTour() : startTour();

  const ro = new ResizeObserver(() => { if (active) resize(); });
  ro.observe(host);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }) : null;
  if (io) io.observe(host);
  const onVis = () => { visible = !document.hidden; kick(); };
  document.addEventListener('visibilitychange', onVis);

  function label() {
    if (!data) return;
    const top = byRank().slice(0, 5).map(st => st.s.word).join(', ');
    canvas.setAttribute('aria-label', '3D view of ' + (data.F ? data.F.title : 'your word galaxy') + ', ' + scene.stars.length +
      ' word stars. Brightest: ' + top + '. Arrow keys orbit, plus and minus zoom, Enter flies to the next brightest star, Escape flies back out.');
  }

  return {
    setData(d) {
      const sameSky = data && scene && d.seed === data.seed && d.L.stars.length === data.L.stars.length && d.L.arms === data.L.arms;
      data = d; P = PALETTES[d.palette] || PALETTES.aurora; FT = fontOf(d.font);
      if (!sameSky) {
        scene = buildScene(d.L, d.seed);
        if (tour) endTour(true);
        selected = null; cursor = -1; hideCard();
        if (active) { Object.assign(cam, { yaw: 0, pitch: PITCH_MAX, dist: HOME.dist, tx: 0, ty: 0, tz: 0 }); intro = true; flyTo(HOME, 2200); }
      } else if (selected) {
        selected = scene.stars.find(st => st.s.word === selected.s.word) || null;
      }
      label(); kick();
    },
    show() {
      if (active) return;
      active = true; wrap.hidden = false; resize();
      /* start looking straight down, exactly like the flat picture, then tilt the sky up */
      Object.assign(cam, { yaw: 0, pitch: PITCH_MAX, dist: HOME.dist, tx: 0, ty: 0, tz: 0 });
      intro = true; selected = null; hideCard(); touch();
      flyTo(HOME, 2200);
      say(matchMedia('(pointer: coarse)').matches ? '3D view. Swipe to spin, pinch to zoom, tap a star to fly to it.' : '3D view. Drag to orbit, scroll to zoom, click a star to fly to it.');
    },
    hide() { active = false; wrap.hidden = true; endTour(true); selected = null; hideCard(); if (raf) cancelAnimationFrame(raf); raf = 0; },
    tour: startTour,
    get active() { return active; },
    destroy() { this.hide(); ro.disconnect(); if (io) io.disconnect(); document.removeEventListener('visibilitychange', onVis); wrap.remove(); }
  };
}

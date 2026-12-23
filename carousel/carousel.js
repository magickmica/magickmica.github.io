/* MAGICK MICA · THE COSMIC CAROUSEL
   A merry-go-round where every ride is one of Mica's tools.
   Drag or swipe to turn it, tap a ride to bring it round, tap again to go.
   It also has a night mode, a seat to ride in, a visitor's name in lights with a
   GIF to take home (name.js), a tiny world (world.js) and one secret.
   Without WebGL the page is still complete: the list below the stage has every link. */
import * as T from './vendor/three.js';
import { RIDES } from './rides.js';
import { MODELS, mesh, std, brass, glow, halo, canvasTex, points, signTex, unicorn } from './models.js';
import { backdrop } from './backdrop.js';
import { dreamSky } from './sky.js';
import { nameSign } from './letters.js';
import { nameBooth } from './name.js';
import { LILAC, CORAL, ORANGE, BUTTER, BROWN } from './palette.js';

const TAU = Math.PI * 2, N = RIDES.length, STEP = TAU / N;
const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const PREVIEW = document.documentElement.hasAttribute('data-preview');
const R_RIDE = 7, R_FLOOR = 8.9, R_ROOF = 9.1, Y_ROOF = 5.7;
const STRIPES = [CORAL, LILAC, BUTTER, LILAC, ORANGE, LILAC, BROWN, LILAC];

const stage = $('stage'), canvas = $('scene');
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { /* no WebGL here */ }
if (renderer) start(); else document.body.classList.add('flat');

async function start() {
  /* the signs and pages are painted with this font, so wait for it (but not for long) */
  try { await Promise.race([document.fonts.load('64px "Sedgwick Ave Display"'), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}

  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new T.Scene(); scene.fog = new T.Fog('#e6cdd8', 34, 140);
  const camera = new T.PerspectiveCamera(30, 1, .5, 420);
  scene.environment = makeEnv(); scene.environmentIntensity = .75;

  const fill = new T.HemisphereLight('#e6e2ff', '#b09aa8', 1.3); scene.add(fill);
  const key = new T.DirectionalLight('#f6f4ff', 2.1); key.position.set(7, 11, 16); scene.add(key);
  const rim = new T.DirectionalLight(ORANGE, 1.4); rim.position.set(-9, 4, -14); scene.add(rim);
  const lamp = new T.PointLight('#fff0dc', 62, 22, 1.8); lamp.position.set(0, 4.7, 4.4); scene.add(lamp);

  const around = backdrop(scene);
  const wheel = new T.Group(); scene.add(wheel);
  const { bulbs, boards } = buildCarousel(scene, wheel);
  const mounts = RIDES.map((ride, i) => mount(ride, i, wheel));
  const targets = mounts.map((m) => m.hit);
  const sign = nameSign(scene);
  /* the sky from the seat: made when someone reaches for "Climb on", so nobody else has to load it up */
  let dream = null;
  const paintSky = () => { if (dream) return; dream = dreamSky(scene, RIDES.map((x) => x.id)); dream.night(night.k); renderer.compile(scene, camera); };

  /* ── turning ── */
  let rot = 0, goal = 0, vel = 0, spin = null, current = -1, drag = null, dive = null, clock = 0, hover = -1;
  const indexAt = (r) => ((Math.round(-r / STEP) % N) + N) % N;
  const near = (i, from) => { const base = -i * STEP; return base + Math.round((from - base) / TAU) * TAU; };
  function show(i) {
    if (secret.on || i === current) return;
    current = i; const r = RIDES[i];
    $('ride-name').textContent = r.name; $('ride-blurb').textContent = r.blurb;
    const go = $('go'); go.href = r.url; go.firstElementChild.textContent = r.go;
    go.setAttribute('aria-label', r.go + ': ' + r.name);
    stage.style.setProperty('--ride', r.color);
  }
  function turnTo(i, extra = 0, secs = 0) {
    secret.hide();
    const to = near(i, rot) - extra * TAU;
    if (calm.matches) { rot = goal = to; vel = 0; spin = null; }
    else if (secs) spin = { from: rot, to, t: 0, secs };
    else { spin = null; goal = to; }
    remember(i);
  }
  const step = (d) => { if (secret.on && performance.now() - secret.since < 1500) return; const i = (indexAt(spin ? spin.to : goal) + d + N) % N; goal = spin ? rot : goal; turnTo(i); music.nudge(); };
  function remember(i) { try { sessionStorage.setItem('mmCarousel', RIDES[i].id); if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }

  /* ── going to a tool ── */
  function board(i) {
    if (dive) return;
    remember(i);
    const url = RIDES[i].url;
    if (calm.matches) { location.href = url; return; }
    dive = { t: 0, i, url }; stage.classList.add('diving');
  }
  $('go').addEventListener('click', (e) => {
    if (secret.on) { e.preventDefault(); secret.claim(); return; }
    if (PREVIEW || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault(); board(current);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { dive = null; stage.classList.remove('diving'); wake(); } });

  $('prev').addEventListener('click', () => { step(-1); secret.count(); });
  $('next').addEventListener('click', () => { step(1); secret.count(); });
  $('spin').addEventListener('click', () => {
    const i = (current + 2 + Math.floor(Math.random() * (N - 3))) % N;
    turnTo(i, 2, 4.2); music.nudge();
  });
  canvas.addEventListener('keydown', (e) => {
    if (ride.on) { if (e.key === 'ArrowLeft') ride.yaw += .25; else if (e.key === 'ArrowRight') ride.yaw -= .25; else return; e.preventDefault(); return; }
    if (e.key === 'ArrowLeft') { step(-1); secret.count(); } else if (e.key === 'ArrowRight') { step(1); secret.count(); }
    else if (e.key === 'Enter') $('go').click(); else return;
    e.preventDefault();
  });

  /* ── the 13th ride: two hard flings in a row, or 13 quick steps, bring it down from the sky ── */
  const secret = {
    on: false, k: 0, beast: null, flings: [], steps: [],
    fling(v) { const now = performance.now(); if (Math.abs(v) < 6) return; this.flings = this.flings.filter((t) => now - t < 6000).concat(now); if (this.flings.length > 1) this.show(); },
    count() { if (world.on || this.on) return; const now = performance.now(); this.steps = this.steps.filter((t) => now - t < 9000).concat(now); if (this.steps.length > 12) this.show(); },
    show() {
      if (this.on || world.on || ride.on) return;
      if (!this.beast) { this.beast = unicorn(); scene.add(this.beast.group); }
      this.flings = []; this.steps = []; this.on = true; this.since = performance.now(); this.wasNight = night.to; night.set(1);
      $('ride-name').textContent = 'The 13th Ride'; $('ride-blurb').textContent = 'You spun it hard enough to shake a unicorn loose. It brought you a golden ticket: your name in gold.';
      const go = $('go'); go.href = '#'; go.firstElementChild.textContent = 'Take the golden ticket'; go.setAttribute('aria-label', 'Take the golden ticket');
      stage.classList.add('found');
    },
    hide() { if (!this.on) return; this.on = false; stage.classList.remove('found'); if (!this.wasNight) night.set(0); current = -1; },
    claim() { booth.open(true); }
  };

  /* ── night mode ── */
  const night = {
    k: 0, to: 0, done: -1,
    set(to) { this.to = to; $('night').setAttribute('aria-pressed', !!to); stage.classList.toggle('night', !!to); if (calm.matches) this.k = to; },
    tick(dt) {
      this.k += Math.sign(this.to - this.k) * Math.min(Math.abs(this.to - this.k), dt / 1.3); if (this.k === this.done) return;
      const k = this.done = this.k, mix = (l, a, b) => l.color.set(a).lerp(tint.set(b), k);
      fill.intensity = 1.3 - k * .75; mix(fill, '#e6e2ff', '#8a6cff'); key.intensity = 2.1 - k * 1.6; mix(key, '#f6f4ff', '#a99bff');
      rim.intensity = 1.4 + k * 1.8; mix(rim, ORANGE, '#ff2bd6'); lamp.intensity = 62 + k * 70; mix(lamp, '#fff0dc', '#ffd9a0');
      scene.environmentIntensity = .75 - k * .4; scene.fog.color.set('#e6cdd8').lerp(tint.set('#2c1262'), k); boards.forEach((m) => { m.emissiveIntensity = .35 + k * .6; });
      around.night(k); if (dream) dream.night(k); if (world.it) world.it.night(k);
    }
  };
  const tint = new T.Color();
  $('night').addEventListener('click', () => night.set(night.to ? 0 : 1));

  /* ── climbing on: the camera takes the place of the ride in front ── */
  const ride = {
    on: false, k: 0, seat: 0, yaw: 0, pitch: 0, tune: false,
    set(on) {
      if (on === this.on || dive || world.on) return;
      if (on) { secret.hide(); this.seat = indexAt(rot); this.yaw = this.pitch = 0; paintSky(); spin = null; vel = 0; this.tune = music.start(); } else { if (this.tune) music.stop(); turnTo((indexAt(rot) + 1) % N); }
      this.on = on; if (calm.matches) this.k = on ? 1 : 0;
      stage.classList.toggle('riding', on); (on ? $('off') : $('climb')).focus({ preventScroll: true });
      if (on && scrollY > 0 && scrollY < stage.offsetHeight) scrollTo({ top: 0 });   /* the whole window is the view from the seat */
    }
  };
  ['pointerenter', 'focus'].forEach((e) => $('climb').addEventListener(e, paintSky)); $('climb').addEventListener('click', () => ride.set(true)); $('off').addEventListener('click', () => ride.set(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') ride.set(false); });

  /* ── the tiny world, built the first time someone goes there ── */
  const world = { on: false, it: null, busy: false };
  $('world').addEventListener('click', async () => {
    if (world.busy || dive) return; world.busy = true; secret.hide(); stage.classList.add('swap');
    await new Promise((r) => setTimeout(r, calm.matches ? 0 : 380));
    try { if (!world.it) { world.it = (await import('./world.js')).tinyWorld(scene.environment); world.it.night(night.k); } world.on = !world.on; } catch (e) { /* offline: stay on the carousel */ }
    hover = -1; stage.classList.toggle('worldly', world.on); $('world').setAttribute('aria-pressed', world.on); $('world').querySelector('span').textContent = world.on ? 'Carousel' : 'Tiny world';
    if (world.on && !calm.matches) { spin = { from: goal + 2.4, to: goal, t: 0, secs: 3 }; rot = spin.from; }
    frame(); wake(); requestAnimationFrame(() => requestAnimationFrame(() => { stage.classList.remove('swap'); world.busy = false; }));
  });

  /* ── dragging and tapping ── */
  const ray = new T.Raycaster(), mouse = new T.Vector2();
  function pick(e) {
    const b = canvas.getBoundingClientRect();
    mouse.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    ray.setFromCamera(mouse, camera);
    if (ride.on) return -1;
    if (world.on) { const w = ray.intersectObjects(world.it.targets, false)[0]; return w ? world.it.targets.indexOf(w.object) : -1; }
    const h = ray.intersectObjects(targets, false)[0];
    return h && h.point.z > -1 ? targets.indexOf(h.object) : -1;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || dive) return;
    drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, t: e.timeStamp, v: 0, moved: false };
    if (!ride.on) { spin = null; goal = rot; vel = 0; }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) { if (e.pointerType === 'mouse') { hover = pick(e); canvas.style.cursor = hover < 0 ? 'grab' : 'pointer'; } return; }
    if (e.pointerId !== drag.id) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x0) > 7) { drag.moved = true; drag.x = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; }
    if (!drag.moved) return;
    if (ride.on) { const q = 2.4 / Math.max(420, canvas.clientWidth); ride.yaw += (e.clientX - drag.x) * q; ride.pitch = Math.max(-.5, Math.min(.6, ride.pitch + (e.clientY - (drag.y ?? e.clientY)) * q)); drag.x = e.clientX; drag.y = e.clientY; return; }
    const k = 2.6 / Math.max(420, Math.min(canvas.clientWidth, 1000)), d = (e.clientX - drag.x) * k, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
    drag.v = drag.v * .6 + d / dt * .4; drag.x = e.clientX; drag.t = e.timeStamp;
    rot += d; goal = rot;
  });
  const drop = (e, tapped) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; canvas.style.cursor = 'grab'; if (ride.on) return;
    if (d.moved) {
      const v = e.timeStamp - d.t > 90 ? 0 : Math.max(-9, Math.min(9, d.v));
      turnTo(indexAt(rot + v * .38)); goal = -Math.round(-(rot + v * .38) / STEP) * STEP; vel = calm.matches ? 0 : v;
      if (calm.matches) rot = goal;
      if (d.v * v > 0) secret.fling(v);
    } else {
      const i = tapped ? pick(e) : -1;
      if (secret.on && i === indexAt(rot)) secret.claim();
      else if (i < 0) turnTo(indexAt(rot));
      else if (i !== indexAt(rot)) turnTo(i);
      else if (PREVIEW) $('go').click();
      else board(i);
    }
    music.nudge();
  };
  canvas.addEventListener('pointerup', (e) => drop(e, true));
  canvas.addEventListener('pointercancel', (e) => drop(e, false));
  canvas.addEventListener('pointerleave', () => { hover = -1; });

  /* ── framing ── */
  const home = new T.Vector3(), look = new T.Vector3();
  const lens = { k: -1 };
  /* the wide view from outside melts into the view from the seat */
  function zoom(k) {
    if (lens.k === k) return; lens.k = k;
    camera.fov = lens.fov + (Math.max(58, 74 - 14 * camera.aspect) - lens.fov) * k; camera.setViewOffset(lens.w, lens.h, lens.shift * (1 - k), 0, lens.w, lens.h); camera.updateProjectionMatrix();
  }
  function frame() {
    if (booth.busy) return;
    const w = stage.clientWidth, h = stage.clientHeight, a = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * quality); renderer.setSize(w, h, false);
    const side = w >= 1100;                                    /* words on the left, carousel on the right */
    const tall = Math.min(1, Math.max(0, (1.35 - a) / .85));   /* 0 on a wide window, 1 on a phone */
    const low = side ? 0 : Math.min(1, Math.max(0, (720 - h) / 200)); /* a short screen: lift the rides clear of the card */
    camera.aspect = a; camera.fov = side ? 30 : 34 + tall * 5;
    if (side) { const back = Math.max(1, 1.7 / a); home.set(0, 4.6, 31 * back); look.set(0, 4.0, 0); }
    else { home.set(0, 5, 31 - tall * 1.5); look.set(0, 2.5 + tall * .35 - low * 1.5, 0); }
    if (world.on) { camera.fov = 34; if (side) { home.set(0, 3.4, 27); look.set(0, -.6, 0); } else { home.set(0, 3.6 + tall * 1.4, 25 + tall * 9); look.set(0, -1.4 + tall * 2.8 - low * 1.5, 0); } }
    lens.fov = camera.fov; lens.shift = side ? -Math.min(205, w * .14) : 0; lens.w = w; lens.h = h; lens.tall = side ? 0 : tall; lens.k = -1;
    around.frame(side, tall); sign.size(1 - tall * .52);
  }
  let quality = 1, slow = 0;
  new ResizeObserver(() => { frame(); wake(); }).observe(stage);

  /* ── the loop: sleeps when the stage is off screen or the tab is hidden ── */
  const lean = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { lean.x = e.clientX / innerWidth - .5; lean.y = e.clientY / innerHeight - .5; } }, { passive: true });
  let seen = true, last = 0, raf = 0;
  new IntersectionObserver((en) => { seen = en[en.length - 1].isIntersecting; wake(); }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  function wake() { if (!raf && !booth.busy && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0; if (!seen || document.hidden) return;
    const gap = last ? (now - last) / 1000 : 1 / 60; last = now;
    /* soften the picture a little on devices that can't keep up */
    if (gap > .034 && gap < .3) { if (++slow > 45 && quality > .55) { quality -= .2; slow = 0; frame(); } } else slow = Math.max(0, slow - 1);
    update(Math.min(gap, .05));
    raf = requestAnimationFrame(loop);
  }

  const eye = new T.Vector3(), aim = new T.Vector3(), tmp = new T.Vector3(), ease = (k) => k * k * (3 - 2 * k);
  function update(dt) {
    const still = calm.matches; if (!still) clock += dt;
    const before = rot;
    if (ride.on) { if (!still) { vel += (-.42 - vel) * Math.min(1, dt * .8); rot += vel * dt; } goal = rot; }
    else if (spin) {
      spin.t += dt / spin.secs; const k = Math.min(1, spin.t), e = 1 - Math.pow(1 - k, 3.4);
      rot = spin.from + (spin.to - spin.from) * e; if (k === 1) { goal = rot = spin.to; vel = 0; spin = null; }
    } else if (!drag) {
      vel += ((goal - rot) * 34 - vel * 10.5) * dt; rot += vel * dt;
    }
    show(indexAt(rot)); music.speed(Math.abs(rot - before) / dt); night.tick(dt);
    ride.k += Math.sign(+ride.on - ride.k) * Math.min(Math.abs(+ride.on - ride.k), dt / 1.7);
    secret.k += Math.sign(+secret.on - secret.k) * Math.min(Math.abs(+secret.on - secret.k), still ? 1 : dt / 1.5);

    eye.copy(home); aim.copy(look);
    if (!still) { eye.x += lean.x * 2.2; eye.y -= lean.y * .9; }
    if (world.on) {
      world.it.draw(rot, clock, dt, still, hover);
      if (dive) { const e = rush(dt); aim.lerp(tmp.set(0, 3.4, 0), e); eye.lerp(tmp.set(0, 3.6, 2), e * .97); land(); }
      zoom(0); camera.position.copy(eye); camera.lookAt(aim); renderer.render(world.it.scene, camera); return;
    }

    pose(dt, still, false);
    const r = ease(ride.k); around.riding(r > .6);
    if (r) {
      const a = ride.seat * STEP + rot, way = a - .95 - lens.tall * .33 + ride.yaw; tmp.set(Math.sin(a) * 6.9, 2.35 + (still ? 0 : Math.sin(clock * 1.5) * .28), Math.cos(a) * 6.9);
      eye.lerp(tmp, r); tmp.x += Math.sin(way) * 9; tmp.z += Math.cos(way) * 9; tmp.y += 1.5 + Math.tan(ride.pitch) * 9; aim.lerp(tmp, r);
    }
    if (dream) dream.tick(clock, dt, r, still, ride.seat * STEP + rot - .95 - lens.tall * .33 + ride.yaw, canvas.height);
    mounts.forEach((m, i) => { m.model.group.visible = !(r > .75 && i === ride.seat); });   /* you're sitting where that one was */
    zoom(r);
    if (dive) {
      const e = rush(dt); mounts[dive.i].model.group.getWorldPosition(tmp); tmp.y += 1.5;
      aim.lerp(tmp, Math.min(1, e * 1.6)); eye.lerp(tmp, e * .97); land();
    }
    camera.position.copy(eye); camera.lookAt(aim); renderer.render(scene, camera);
  }
  const rush = (dt) => { dive.t += dt / .85; return ease(Math.min(1, dive.t)); };
  const land = () => { if (dive.t >= 1 && dive.url) { const u = dive.url; dive.url = null; location.href = u; } };

  /* put everything on the carousel where it belongs for this turn and this moment */
  function pose(dt, still, snap) {
    wheel.rotation.y = rot; const calmFront = 1 - ease(ride.k);
    mounts.forEach((m, i) => {
      let off = (i * STEP + rot) % TAU; if (off > Math.PI) off -= TAU; if (off < -Math.PI) off += TAU;
      const f = Math.max(0, 1 - Math.abs(off) / (STEP * .9)), front = f * f * (3 - 2 * f) * calmFront;
      const want = 1 + front * .3 + (hover === i && !snap ? .07 : 0);
      m.size += (want - m.size) * (snap ? 1 : Math.min(1, dt * 12)); m.model.group.scale.setScalar(m.size * .92);
      m.lift.position.y = 1.05 + (still ? 0 : Math.sin(clock * 1.1 + i * 2.1) * .3 * (1 - front * .75));
      m.lift.position.z = front * .7; m.model.group.rotation.y = still ? 0 : Math.sin(clock * .6 + i) * .16;
      if (snap || ride.k || Math.abs(off) < 2 || (clock * 60 | 0) % 3 === 0) m.model.tick(clock + i * 3);
    });
    bulbs(clock, still, night.k); around.tick(clock, still); sign.tick(clock, still);
    if (secret.beast) {
      const k = 1 - Math.pow(1 - secret.k, 3), g = secret.beast.group; g.visible = k > 0;
      const lift = booth.busy ? 0 : lens.tall;
      g.position.set(0, .35 + lift * 2.5 + (1 - k) * 13 + (still ? 0 : Math.sin(clock * 1.2) * .15), 10.7); g.scale.setScalar(1.28 - lift * .2); g.rotation.y = (1 - k) * 7 + (still ? 0 : Math.sin(clock * .7) * .22); secret.beast.tick(clock);
    }
  }

  /* ── the visitor's name, and the GIF filmed from this very carousel ── */
  const booth = nameBooth({
    sign, calm, night,
    found: () => !!secret.beast,
    start(size) {
      cancelAnimationFrame(raf); raf = 0; ride.set(false); ride.k = 0; this.was = { rot, clock, size: secret.k }; spin = null; vel = 0;
      night.k = night.to; night.tick(0); around.riding(false); if (dream) dream.tick(0, 0, 0); around.frame(false, 0); sign.size(1);
      renderer.setPixelRatio(1); renderer.setSize(size, size, false); camera.aspect = 1; camera.fov = 36; camera.clearViewOffset(); camera.updateProjectionMatrix();
      camera.position.set(0, 5.4, 31.5); camera.lookAt(0, 5.0, 0);
    },
    /* one frame: part goes 0 to 1 over a full turn */
    shoot(part, secs, gold) { rot = this.was.rot - part * TAU; clock = 40 + part * secs; secret.k = gold && secret.beast ? 1 : 0; pose(.001, false, true); renderer.render(scene, camera); return canvas; },
    end() { rot = goal = near(indexAt(this.was.rot), this.was.rot); clock = this.was.clock; secret.k = this.was.size; frame(); wake(); }
  });

  /* open on the ride in the address (#galaxy), the last one visited, or the yearbook */
  let first = RIDES.findIndex((r) => r.id === location.hash.slice(1));
  if (first < 0) { try { first = RIDES.findIndex((r) => r.id === sessionStorage.getItem('mmCarousel')); } catch (e) {} }
  first = Math.max(0, first);
  night.set(0); frame(); rot = goal = -first * STEP;
  if (!calm.matches) { rot += 2.6; spin = { from: rot, to: goal, t: 0, secs: 3 }; }
  update(1 / 60);
  document.body.classList.add('ready'); wake();
  addEventListener('hashchange', () => { const i = RIDES.findIndex((r) => r.id === location.hash.slice(1)); if (i >= 0) turnTo(i); });

  /* for the share-picture script and tests: draw one exact moment */
  window.carousel = { rides: RIDES, still(i, t) { cancelAnimationFrame(raf); raf = 0; seen = false; spin = null; rot = goal = -i * STEP; vel = 0; clock = t; mounts.forEach((m, k) => { m.size = k === i ? 1.3 : 1; }); update(1 / 1000); }, get current() { return RIDES[current].id; }, info: () => renderer.info.render, night, ride, secret, world, tick: update, go() { seen = true; wake(); } };

  function makeEnv() {
    const s = new T.Scene(), g = new T.PMREMGenerator(renderer);
    mesh(new T.SphereGeometry(20, 24, 16), glow('#a58478', { side: T.BackSide }), s);
    [['#f3ecff', 0, 14, 6, 12, 1, 8, 6], ['#f47858', -14, 3, 4, 1, 9, 9, 3], ['#ebe0f0', 14, 4, 2, 1, 9, 9, 3], ['#ffb469', 0, 0, -15, 24, 4, 1, 4], ['#fff4e2', 4, 7, 14, 6, 4, 1, 5]].forEach(([c, x, y, z, w, h, d, k]) => {
      const m = glow(c); m.color.multiplyScalar(k); mesh(new T.BoxGeometry(w, h, d), m, s, x, y, z);
    });
    const t = g.fromScene(s, .03).texture; g.dispose();
    return t;
  }
}

/* ── one ride: pole, plate, model and an easy-to-tap target ── */
function mount(ride, i, wheel) {
  const arm = new T.Group(); arm.rotation.y = i * STEP; wheel.add(arm);
  const spot = new T.Group(); spot.position.set(0, 0, R_RIDE); arm.add(spot);
  const b = brass();
  mesh(new T.CylinderGeometry(.085, .085, Y_ROOF, 14), b, spot, 0, Y_ROOF / 2, -1.25);
  const lift = new T.Group(); spot.add(lift);
  mesh(new T.CylinderGeometry(1.12, .8, .2, 40), std(ride.color, { roughness: .35 }), lift, 0, -.14);
  mesh(new T.TorusGeometry(1.12, .055, 10, 56).rotateX(Math.PI / 2), b, lift, 0, -.04);
  mesh(new T.CylinderGeometry(.17, .17, .34, 16), b, lift, 0, -.14, -1.25);
  mesh(new T.ConeGeometry(.42, .5, 24).rotateX(Math.PI), b, lift, 0, -.48);
  const model = MODELS[ride.id](); lift.add(model.group);
  const hit = mesh(new T.CylinderGeometry(1.5, 1.3, 3.3, 10), glow('#fff', { colorWrite: false, depthWrite: false }), lift, 0, 1.2);
  return { lift, model, hit, size: 1 };
}

/* ── floor, mirrored middle, striped roof, name boards and bulbs ── */
function buildCarousel(scene, wheel) {
  const b = brass(), cream = std('#fff1e2', { roughness: .5 });
  /* the still base it turns on */
  mesh(new T.CylinderGeometry(9.7, 10.1, .5, 72), std(LILAC, { roughness: .5 }), scene, 0, -1.0);
  mesh(new T.TorusGeometry(9.7, .07, 10, 120).rotateX(Math.PI / 2), b, scene, 0, -.75);
  /* the floor, planked like sun rays */
  const planks = canvasTex(1024, 1024, (g) => {
    g.translate(512, 512);
    for (let i = 0; i < 48; i++) { g.fillStyle = [BUTTER, '#f0cb66', '#f8dc88', '#eec562'][i % 4]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 512, i / 48 * TAU, (i + 1.03) / 48 * TAU); g.fill(); }
    [[498, 14, CORAL], [300, 6, CORAL]].forEach(([r, w, c]) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); });
  });
  const floor = mesh(new T.CircleGeometry(R_FLOOR, 72).rotateX(-Math.PI / 2), std('#fff', { map: planks, roughness: .32 }), wheel, 0, -.3); floor.position.y = -.3;
  const skirt = canvasTex(2048, 64, (g, w, h) => { for (let i = 0; i < 48; i++) { g.fillStyle = STRIPES[i % 8]; g.fillRect(i * w / 48, 0, w / 48 + 1, h); } });
  mesh(new T.CylinderGeometry(R_FLOOR, R_FLOOR, .42, 96, 1, true), std('#fff', { map: skirt, roughness: .5 }), wheel, 0, -.51);
  [-.3, -.72].forEach((y) => mesh(new T.TorusGeometry(R_FLOOR, .06, 10, 120).rotateX(Math.PI / 2), b, wheel, 0, y));

  /* the mirrored middle */
  const mirror = std('#b79bcb', { roughness: .07, metalness: 1 });
  mesh(new T.CylinderGeometry(2.5, 2.5, Y_ROOF + .4, N, 1, true), mirror, wheel, 0, Y_ROOF / 2 - .1).rotation.y = STEP / 2; mirror.flatShading = true;
  for (let i = 0; i < N; i++) { const a = (i + .5) * STEP; mesh(new T.CylinderGeometry(.09, .09, Y_ROOF + .4, 10), b, wheel, Math.sin(a) * 2.52, Y_ROOF / 2 - .1, Math.cos(a) * 2.52); }
  [0, 2.7, Y_ROOF - .25].forEach((y) => mesh(new T.TorusGeometry(2.55, .13, 12, 60).rotateX(Math.PI / 2), b, wheel, 0, y));

  /* the striped roof: a tent curve, one colour per stripe */
  const seg = 48, rings = 10, P = [], C = [], col = new T.Color();
  const at = (k, a) => { const r = R_ROOF * (1 - k) + .35 * k, y = Y_ROOF + 1.0 + Math.pow(k, 1.55) * 3.1; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  for (let s = 0; s < seg; s++) {
    col.set(STRIPES[Math.floor(s / 2) % 8]);
    for (let j = 0; j < rings; j++) {
      const a0 = s / seg * TAU, a1 = (s + 1) / seg * TAU, k0 = j / rings, k1 = (j + 1) / rings;
      [[k0, a0], [k0, a1], [k1, a1], [k0, a0], [k1, a1], [k1, a0]].forEach(([k, a]) => { P.push(...at(k, a)); C.push(col.r, col.g, col.b); });
    }
  }
  const roof = new T.BufferGeometry(); roof.setAttribute('position', new T.Float32BufferAttribute(P, 3)); roof.setAttribute('color', new T.Float32BufferAttribute(C, 3)); roof.computeVertexNormals();
  mesh(roof, std('#fff', { vertexColors: true, roughness: .6, side: T.DoubleSide }), wheel);
  mesh(new T.CircleGeometry(R_ROOF, 72).rotateX(Math.PI / 2), std(ORANGE, { roughness: .7, emissive: CORAL, emissiveIntensity: .3 }), wheel, 0, Y_ROOF);
  for (let i = 0; i < N; i++) { const a = i * STEP, m = mesh(new T.BoxGeometry(.12, .12, R_ROOF - 2.5), b, wheel, Math.sin(a) * 5.8, Y_ROOF - .08, Math.cos(a) * 5.8); m.rotation.y = a; }
  mesh(new T.SphereGeometry(.42, 24, 16), b, wheel, 0, Y_ROOF + 4.35); mesh(new T.ConeGeometry(.14, 1.1, 16), b, wheel, 0, Y_ROOF + 5.2); halo('#ffd98a', 3, wheel, 0, Y_ROOF + 4.5, 0, .3);

  /* a name board above every ride */
  const boards = [];
  RIDES.forEach((ride, i) => {
    const tex = signTex(ride), face = std('#fff', { map: tex, roughness: .5, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35 }); boards.push(face);
    mesh(new T.CylinderGeometry(R_ROOF, R_ROOF, 1.15, 12, 1, true, (i - .5) * STEP, STEP), face, wheel, 0, Y_ROOF + .45);
    const a = (i + .5) * STEP; mesh(new T.CylinderGeometry(.16, .16, 1.35, 14), b, wheel, Math.sin(a) * R_ROOF, Y_ROOF + .45, Math.cos(a) * R_ROOF);
    mesh(new T.SphereGeometry(.24, 16, 12), std(ride.color, { roughness: .25 }), wheel, Math.sin(a) * R_ROOF, Y_ROOF + 1.25, Math.cos(a) * R_ROOF);
  });
  [Y_ROOF - .12, Y_ROOF + 1.03].forEach((y) => mesh(new T.TorusGeometry(R_ROOF + .02, .085, 10, 140).rotateX(Math.PI / 2), b, wheel, 0, y));
  /* scalloped trim */
  const half = new T.CircleGeometry(R_ROOF * Math.PI / 48, 16, Math.PI, Math.PI);
  STRIPES.slice(0, 8).forEach((c, k) => { if (k % 2 && k > 1) return;
    const list = []; for (let i = 0; i < 48; i++) if (k === 1 ? i % 2 : !(i % 2) && (i / 2 % 4) * 2 === k) list.push(i);
    const im = new T.InstancedMesh(half, std(c, { side: T.DoubleSide, roughness: .6 }), list.length), o = new T.Object3D();
    list.forEach((i, n) => { const a = (i + .5) / 48 * TAU; o.position.set(Math.sin(a) * R_ROOF, Y_ROOF - .15, Math.cos(a) * R_ROOF); o.rotation.y = a; o.updateMatrix(); im.setMatrixAt(n, o.matrix); });
    wheel.add(im); });

  /* bulbs that chase around the edges */
  const L = [];
  const ringOf = (n, r, y) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; L.push([Math.sin(a) * r, y, Math.cos(a) * r, i]); } };
  ringOf(96, R_ROOF + .14, Y_ROOF + 1.05); ringOf(96, R_ROOF + .14, Y_ROOF - .1); ringOf(96, R_FLOOR + .1, -.5); ringOf(36, 2.75, Y_ROOF - .5);
  for (let s = 0; s < 24; s++) for (let k = 1; k < 9; k++) { const p = at(k / 9.4, s / 24 * TAU); L.push([p[0], p[1] + .07, p[2], k * 3]); }
  const lights = points(L.map((l) => [l[0], l[1], l[2], '#ffd98a']), .52, wheel), c = lights.geometry.attributes.color;
  const bulbs = (t, still, night) => {
    lights.material.size = .52 + night * .3;
    for (let i = 0; i < L.length; i++) { const on = still ? .9 : .45 + .55 * Math.pow(.5 + .5 * Math.sin(L[i][3] * TAU / 3 - t * 3.2), 2); c.setXYZ(i, on, on * .74, on * .36); }
    c.needsUpdate = true;
  };
  return { bulbs, boards };
}

/* ── a music box that plays as fast as the carousel turns. Off until asked for. ── */
const music = (() => {
  /* a little waltz written for this page: [melody, bass] per beat, as semitones from C5 */
  const tune = [[7, -24], [4, -12], [7, -12], [12, -24], [11, -12], [9, -12], [7, -19], [4, -7], [2, -7], [4, -19], [null, -7], [null, -7], [5, -22], [2, -10], [5, -10], [11, -22], [9, -10], [7, -10], [4, -17], [5, -5], [2, -5], [0, -24], [null, -12], [null, -12]];
  let ctx, on = false, beat = 0, pace = 0, timer = 0, out;
  const ding = (semi, vol) => {
    const t = ctx.currentTime + .02, f = 523.25 * Math.pow(2, semi / 12);
    [[1, vol, 1.3], [3.01, vol * .22, .5], [5.4, vol * .1, .2]].forEach(([k, v, len]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); });
  };
  const play = () => {
    timer = 0; if (!on) return;
    if (!document.hidden) { const [m, b] = tune[beat % tune.length]; beat++; if (m !== null) ding(m, .2); ding(b, .09); }
    timer = setTimeout(play, 1000 / (2.5 + Math.min(4.5, pace * 1.6)));
  };
  const btn = $('sound');
  const flip = () => {
    on = !on; btn.setAttribute('aria-pressed', on);
    if (on && !ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) { on = false; return; } ctx = new A(); out = ctx.createGain(); out.gain.value = .6; out.connect(ctx.destination); }
    if (on) { ctx.resume(); if (!timer) play(); } else { clearTimeout(timer); timer = 0; }
  };
  btn.addEventListener('click', flip);
  return { start() { if (on) return false; flip(); return on; }, stop() { if (on) flip(); }, speed(s) { pace += (s - pace) * .08; }, nudge() { if (on && ctx.state === 'suspended') ctx.resume(); } };
})();

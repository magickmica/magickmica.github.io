/* THE TWO CUP CAFÉ · visitors make a coffee and pick a cake, and find Mica's cup still empty.
   Put <div data-cafe><a href="https://ko-fi.com/…">Buy me a coffee</a></div> on a page and call cafe(thatDiv).
   The link inside is what people get when 3D isn't available. The things on the counter are in things.js. */
import * as T from '../carousel/vendor/three.js';
import * as X from './things.js';

const KOFI = 'https://ko-fi.com/magickmica', PAGE = 'magickmica.github.io/coffee';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const CUPS = { crystal: 'Crystal', galaxy: 'Galaxy', sunset: 'Sunset', checker: 'Checkers' };
const ARTS = { heart: 'Heart', star: 'Star', saturn: 'Saturn', cat: 'Cat' };
const STEPS = ['cup', 'drink', 'art', 'tops', 'cake', 'sit'];
const LINES = { cup: 'Cup', drink: 'Drink', art: 'Foam', tops: 'On top', cake: 'Cake' };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const bounce = (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };
const V = (x, y, z) => new T.Vector3(x, y, z);

/* where the camera looks for each step: the middle of the picture, how high it looks from, and how much must fit */
const SHOTS = {
  cup: { at: [0, 1.75, 0], up: 13, turn: 10, w: 3.5, h: 4.3 },
  drink: { at: [0, 1.05, .1], up: 27, turn: 8, w: 2.5, h: 2.7 },
  art: { at: [-1.15, .75, 1.95], up: 57, turn: 5, w: 2.4, h: 2.2 },
  tops: { at: [-1.15, 1.05, 1.9], up: 30, turn: 10, w: 2.5, h: 2.7 },
  cake: { at: [1.3, .55, 1.95], up: 28, turn: -8, w: 2.8, h: 2.3 },
  sit: { at: [.16, 1.3, .9], up: 19, turn: 3, w: 5.0, h: 3.9 }
};
const HOME = V(-1.15, 0, 1.95), UNDER = V(0, .25, 0), PLATE = V(1.5, 0, 1.9);

export async function cafe(root) {
  const canvas = document.createElement('canvas'); let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
  try { await Promise.race([document.fonts.load('64px "Sedgwick Ave Display"', 'Mica é'), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}

  /* ── the order ticket ── */
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
  root.textContent = ''; root.classList.add('cafe');
  const stage = el('div', 'cafe-stage'), slip = el('div', 'cafe-slip'), lines = el('ol', 'cafe-lines'), now = el('div', 'cafe-now'), title = el('h3'), say = el('p', 'cafe-say'), picks = el('div', 'cafe-picks'), acts = el('div', 'cafe-acts');
  const skip = el('p', 'cafe-skip', `<a href="${KOFI}" target="_blank" rel="noopener">Skip ahead and buy me a coffee</a>`);
  const mute = el('button', 'cafe-mute', '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="w" d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12"/><path class="off" d="m16.500 9.500 5 5m0-5-5 5"/></svg>');
  mute.type = 'button'; mute.setAttribute('aria-label', 'Café sounds'); mute.setAttribute('aria-pressed', 'false');
  canvas.setAttribute('role', 'img'); title.tabIndex = -1; say.setAttribute('role', 'status');
  now.append(title, say, picks, acts); slip.append(el('p', 'cafe-head', '<b>Two Cup Café</b><span>on the house</span>'), lines, now, skip); stage.append(canvas, mute); root.append(stage, slip);

  /* ── the scene ── */
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 60);
  scene.background = new T.Color('#3a0c33'); scene.environment = X.makeEnv(renderer); scene.environmentIntensity = .6;
  scene.add(new T.HemisphereLight('#fff4f2', '#8a3f6a', .85));
  const key = new T.DirectionalLight('#fff0da', 2.5); key.position.set(-4.5, 8.5, 6.5); key.target.position.set(0, 0, .5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.normalBias = .025; key.shadow.bias = -.0004;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -5, near: 1, far: 24 }); scene.add(key, key.target);
  const blush = new T.DirectionalLight('#ffb0d4', .55); blush.position.set(7, 3, 3); scene.add(blush);
  const bits = X.room(scene), brew = X.machine(scene), mine = X.cup(scene, 'crystal'), hers = X.cup(scene, 'mica', true), dish = X.plate(scene), jug = X.jug(scene), note = X.card(scene);
  hers.group.visible = note.visible = dish.group.visible = false; mine.group.position.copy(UNDER);
  const flow = X.stream(scene, '#5b2b14'), milk = X.stream(scene, X.CREAM);
  const puddle = X.mesh(new T.CircleGeometry(.5, 40), X.gloss('#2b1008'), mine.group, 0, .085, 0, false); puddle.rotation.x = -Math.PI / 2; puddle.scale.setScalar(.01); puddle.visible = false;
  const steam = Array.from({ length: 14 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: X.softDot(), color: '#ffe9f2', transparent: true, opacity: 0, depthWrite: false })); s.userData.o = i / 14; scene.add(s); return s; });
  const bitsFly = [];

  /* ── state ── */
  const S = { step: 'cup', cup: 'crystal', drink: null, art: null, cake: null, tops: {}, bites: 0, sips: 0, full: false, thanks: false, busy: false };
  let pouring = false, minPour = 0, pour = 0, spill = 0, clock = 0, tweens = [], look = { ...SHOTS.cup }, fly = null, pointer = [0, 0], sway = [0, 0];
  const tween = (secs, step, done, delay = 0) => { const w = { t: -delay, secs: calm.matches ? .01 : secs, step, done }; if (calm.matches) w.t = 0; tweens.push(w); return w; };
  const slide = (o, to, secs = .9, hop = .35, done) => { const from = o.position.clone(); tween(secs, (k) => { const e = ease(k); o.position.lerpVectors(from, to, e); o.position.y += Math.sin(e * Math.PI) * hop; }, done); };

  /* ── sounds: off until someone asks ── */
  const snd = { on: false, ac: null, hiss: null,
    set(on) { this.on = on; mute.setAttribute('aria-pressed', on); if (on && !this.ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const ac = this.ac = new A(), b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(); n.buffer = b; n.loop = true; this.f = ac.createBiquadFilter(); this.f.type = 'bandpass'; this.f.Q.value = 1.4; this.hiss = ac.createGain(); this.hiss.gain.value = 0; n.connect(this.f); this.f.connect(this.hiss); this.hiss.connect(ac.destination); n.start(); } if (this.ac) this.ac[on ? 'resume' : 'suspend'](); if (on) this.ding(880); },
    run(k, level) { if (!this.on || !this.ac) return; this.hiss.gain.setTargetAtTime(k * .07, this.ac.currentTime, .05); this.f.frequency.setTargetAtTime(380 + level * 1100, this.ac.currentTime, .08); },
    note(f, type, vol, len, to) { if (!this.on || !this.ac) return; const ac = this.ac, t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len); },
    ding(f = 1320) { this.note(f, 'sine', .12, .9); this.note(f * 2.76, 'sine', .04, .5); }, plop() { this.note(260 + Math.random() * 120, 'sine', .14, .13, 620); }, munch() { this.note(150, 'square', .05, .07, 70); setTimeout(() => this.note(130, 'square', .04, .07, 60), 110); } };
  mute.addEventListener('click', () => snd.set(!snd.on));

  /* ── doing things ── */
  const face = (o, k) => { o.scale.setScalar(k); };
  function setCup(name) { S.cup = name; mine.dress(name); tween(.45, (k) => { const s = 1 + Math.sin(k * Math.PI) * .09; mine.body.scale.set(1 / s, s, 1 / s); }, () => face(mine.body, 1)); snd.ding(1100); }
  function setDrink(name) { S.drink = name; mine.drink.paint(name, null, 0); flow.material.color.set(X.DRINKS[name].top); puddle.material.color.set(X.DRINKS[name].deep); }
  function pourArt(name) {
    if (S.busy) return; S.art = name; S.busy = true; draw();
    const up = V(HOME.x + .95, 2.75, HOME.z), by = V(HOME.x + .52, 1.95, HOME.z), top = () => mine.group.position.y + .06 + mine.drink.y;
    jug.visible = true; jug.position.copy(up); jug.rotation.z = 0; mine.drink.paint(S.drink, name, 0);
    tween(.5, (k) => { jug.position.lerpVectors(up, by, ease(k)); jug.rotation.z = ease(k) * .95; }, () => {
      milk.visible = true;
      tween(1.5, (k) => {
        const wob = Math.sin(k * 26) * .16 * (1 - k), x = HOME.x + wob * .5, z = HOME.z + wob; jug.position.set(by.x + wob * .5, by.y, by.z + wob); jug.rotation.z = .95 + Math.sin(k * Math.PI) * .22;
        milk.position.set(x + .06, 1.86, z); milk.scale.set(.032, 1.86 - top(), .032); mine.drink.paint(S.drink, name, k); snd.run(.6, .8);
      }, () => { milk.visible = false; snd.run(0, 0); snd.ding(); S.busy = false; draw(); tween(.5, (k) => { jug.position.lerpVectors(by, up, ease(k)); jug.rotation.z = .95 * (1 - ease(k)); }, () => { jug.visible = false; }); });
    });
  }
  /* loose toppings float on the coffee, or sit on the cream when there is some */
  function settle(now2) {
    const whip = !!S.tops.whip;
    for (const id in S.tops) { const o = S.tops[id]; if (!o || !o.userData.loose) continue; o.children.forEach((m) => { const to = m.userData.y + (whip ? Math.max(0, X.onWhip(m.userData.r) - .02) : 0); if (now2) m.position.y = to; else if (Math.abs(m.position.y - to) > .01) { const from = m.position.y; tween(.4, (k) => { m.position.y = from + (to - from) * ease(k); }); } }); }
  }
  function toggleTop(id) {
    const old = S.tops[id];
    if (old) { delete S.tops[id]; tween(.25, (k) => old.scale.setScalar(1 - k * .98), () => mine.body.remove(old)); settle(); return; }
    const o = S.tops[id] = X.TOPS[id].make(); mine.body.add(o); o.position.y = mine.drink.y; settle(true);
    if (o.userData.loose) o.children.forEach((m, i) => { const y = m.position.y; m.visible = false; tween(.65, (k) => { m.visible = true; m.position.y = y + 1.7 * (1 - bounce(k)); }, i % 6 ? null : () => snd.plop(), .05 + i * (o.children.length > 20 ? .012 : .09)); });
    else if (id === 'whip') { tween(.9, (k) => { const e = ease(k); o.scale.set(.35 + e * .65, Math.max(.02, e), .35 + e * .65); o.rotation.y = (1 - e) * 5; }, () => snd.plop()); settle(); }
    else tween(.7, (k) => { o.position.y = mine.drink.y + 1.6 * (1 - bounce(k)); }, () => snd.plop());
  }
  function serve(name) { S.cake = name; S.bites = 0; dish.serve(name); dish.group.visible = true; dish.group.position.copy(PLATE); tween(.75, (k) => { dish.cake.position.y = .07 + 1.8 * (1 - bounce(k)); }, () => snd.ding(990)); }
  function crumble(n, color) { for (let i = 0; i < n; i++) { const m = X.mesh(CRUMB, X.std(color), scene, PLATE.x - .3 + Math.random() * .5, .55 + Math.random() * .4, PLATE.z + .1, false); m.userData.v = [(Math.random() - .5) * 2.2, 1 + Math.random() * 2, Math.random() * 1.6]; m.scale.setScalar(.5 + Math.random()); bitsFly.push(m); } }
  function bite() { if (!S.cake || S.bites > 3) return; S.bites++; dish.eat([0, .34, .58, .8, 1][S.bites]); if (!calm.matches) crumble(12, X.CAKES[S.cake].sponge); snd.munch(); tween(.3, (k) => { dish.cake.rotation.z = Math.sin(k * Math.PI * 2) * .05; }, () => { dish.cake.rotation.z = 0; }); draw(); }
  function sip() {
    if (S.busy || S.sips > 3) return; S.busy = true; S.sips++; const b = mine.body, from = mine.drink.level, to = S.sips > 3 ? 0 : from * .66;
    tween(1.5, (k) => {
      const e = Math.sin(ease(k) * Math.PI); b.position.set(-e * .1, .06 + e * .75, e * 1.1); b.rotation.x = -e * .42;
      const l = from + (to - from) * ease(clamp(k * 2 - .5)); mine.drink.set(l); lift();
    }, () => { S.busy = false; b.position.set(0, .06, 0); b.rotation.x = 0; snd.ding(760); draw(); });
  }
  const lift = () => { for (const id in S.tops) if (S.tops[id]) { S.tops[id].position.y = mine.drink.y; const k = S.sips > 3 ? Math.max(.02, mine.drink.level * 3) : 1; if (!S.tops[id].userData.loose || S.sips > 3) S.tops[id].scale.setScalar(clamp(k, .02, 1) * clamp(X.rIn(mine.drink.y) / .62, .3, 1)); else S.tops[id].scale.set(clamp(X.rIn(mine.drink.y) / .62, .3, 1), 1, clamp(X.rIn(mine.drink.y) / .62, .3, 1)); } };
  /* the machine fills Mica's cup when someone goes to buy one */
  function fillHers() {
    if (S.thanks) return; S.thanks = true; draw(); hers.drink.paint(S.drink || 'roast', null, 0); flow.material.color.set(X.DRINKS[S.drink || 'roast'].top);
    tween(.5, (k) => face(note, Math.max(.001, 1 - k)), () => { note.visible = false; });
    tween(3, (k) => { pour = Math.min(1, k * 8, (1 - k) * 12); hers.drink.set(k * .95); stretch(flow, 0, 1.95, 0, .31 + hers.drink.y, .05 * pour); flow.visible = pour > .02; }, () => { pour = 0; flow.visible = false; S.warm = true; hers.drink.paint(S.drink || 'roast', 'heart', 1); snd.ding(1320); }, .4);
  }
  const stretch = (m, x, y, z, to, r) => { m.position.set(x, y, z); m.scale.set(r, Math.max(.01, y - to), r); };

  /* ── the ticket's words ── */
  const drinkName = () => { const t = Object.keys(S.tops).filter((k) => S.tops[k]).map((k) => X.TOPS[k].name.toLowerCase()); return { cup: CUPS[S.cup], drink: S.full && S.drink ? X.DRINKS[S.drink].name : '', art: S.art ? ARTS[S.art] : '', tops: t.length > 2 ? t.length + ' things' : t.join(', '), cake: S.cake ? X.CAKES[S.cake].name : '' }; };
  const button = (label, fn, cls = '') => { const b = el('button', cls); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); return b; };
  const pick = (map, on, fn, dots) => Object.keys(map).map((id) => { const b = button(map[id].name || map[id], () => fn(id), 'pick'); b.dataset.id = id; b.setAttribute('aria-pressed', on(id)); if (dots) { const i = el('i'); i.style.background = dots[id]; b.prepend(i); } return b; });
  const next = (label, step) => button(label, () => go(step), 'main');
  let hold = null;
  const UI = {
    cup: () => ['Pick your cup', 'Everything here is free. Make it how you like it.', pick(CUPS, (i) => S.cup === i, (i) => { setCup(i); draw(); }, { crystal: 'linear-gradient(135deg,#fff,#cdb8f5 60%,#fff)', galaxy: 'linear-gradient(135deg,#ff6fb5,#3a1a8a)', sunset: 'linear-gradient(#ff5c8a,#ffbd57,#fff0b8)', checker: 'conic-gradient(#ff5fae 25%,#fff 0 50%,#ff5fae 0 75%,#fff 0)' }), [next('That’s my cup', 'drink')]],
    drink: () => ['Fill it up', !S.drink ? 'What are you having?' : spill > .25 ? 'Generous. Very generous.' : mine.drink.level >= 1 ? 'Right to the brim.' : S.full ? 'Keep going, or call it good.' : 'Press and hold. Let go when it looks right.',
      pick(X.DRINKS, (i) => S.drink === i, (i) => { setDrink(i); draw(); }, Object.fromEntries(Object.keys(X.DRINKS).map((k) => [k, X.DRINKS[k].top]))), [S.drink && hold, S.full && next('Next: the foam', 'art')]],
    art: () => ['Pour the foam', S.busy ? 'Steady hands…' : S.art ? 'You’re good at this.' : 'Pick a shape and the jug does the rest.', pick(ARTS, (i) => S.art === i, pourArt), [!S.busy && next(S.art ? 'Next: toppings' : 'No foam for me', 'tops')]],
    tops: () => ['Pile it on', 'As many as you want. Nobody’s counting.', pick(X.TOPS, (i) => !!S.tops[i], (i) => { toggleTop(i); draw(); }), [next('Next: cake', 'cake')]],
    cake: () => ['Have some cake', S.cake ? 'Excellent choice.' : 'It would be rude not to.', pick(X.CAKES, (i) => S.cake === i, (i) => { serve(i); draw(); }, { strawberry: '#ff5c7f', midnight: '#4a1c12', lemon: '#ffd23f', confetti: 'conic-gradient(#ff8fc6 25%,#2fbfa6 0 50%,#ffce5c 0 75%,#8a5be0 0)' }), [next(S.cake ? 'Sit down and enjoy it' : 'Just the coffee', 'sit')]],
    sit: () => [S.thanks ? 'Cheers!' : 'Mine’s still empty', S.thanks ? 'If you bought me that coffee, thank you. You just kept the lights on in here.' : 'Yours was on the house, like everything on this site. If it made you smile, you can fill my cup.',
      [S.sips < 4 && S.full && button(S.sips ? 'Another sip' : 'Take a sip', sip, 'pick'), S.cake && S.bites < 4 && button(S.bites ? 'Another bite' : 'Take a bite', bite, 'pick'), button('Save a picture', postcard, 'pick'), button('Make another', again, 'pick')], [buy()]]
  };
  function buy() { const a = el('a', 'main buy'); a.href = KOFI; a.target = '_blank'; a.rel = 'noopener'; a.textContent = S.thanks ? 'Open Ko-fi again' : 'Buy me a coffee'; a.addEventListener('click', () => setTimeout(fillHers, 50)); return a; }
  function draw() {
    const had = root.contains(document.activeElement) && document.activeElement, id = had && had.dataset && had.dataset.id, wasMain = had && had.classList.contains('main'), v = drinkName(), at = STEPS.indexOf(S.step);
    const [h, p, chips, buttons] = UI[S.step](); slip.dataset.step = S.step;
    if (title.textContent !== h) title.textContent = h; if (say.textContent !== p) say.textContent = p;
    if (S.step !== 'drink' || !(pouring || had === hold) || !hold.isConnected) { picks.replaceChildren(...chips.filter(Boolean)); acts.replaceChildren(...buttons.filter(Boolean)); }
    else if (S.full && acts.children.length < 2) acts.append(next('Next: the foam', 'art'));
    lines.replaceChildren(...Object.keys(LINES).map((k, i) => { const li = el('li'), b = button('', () => go(k)); b.innerHTML = `<span>${LINES[k]}</span><i></i><b>${v[k] || (i < at ? 'none' : '')}</b>`; b.disabled = i >= at && !v[k] || k === S.step || (i > 1 && !S.full); if (S.busy) b.disabled = true; if (k === S.step) li.className = 'here'; li.append(b); return li; }));
    skip.hidden = S.step === 'sit';
    if (had && !root.contains(had)) { const to = (id && picks.querySelector(`[data-id="${id}"]`)) || (wasMain && title) || title; to.focus({ preventScroll: true }); }
    canvas.setAttribute('aria-label', `A 3D café counter. Your order so far: ${Object.keys(LINES).filter((k) => v[k]).map((k) => LINES[k] + ', ' + v[k]).join('; ')}.` + (S.step === 'sit' && !S.thanks ? ' Mica’s cup is empty.' : ''));
    kick();
  }
  function go(step) {
    if (S.busy) return; stop(); const from = S.step; S.step = step;
    const under = step === 'cup' || step === 'drink', was = from === 'cup' || from === 'drink';
    if (under !== was) slide(mine.group, under ? UNDER : HOME, 1, .25);
    if (step === 'sit') { hers.group.visible = note.visible = true; hers.group.position.set(-5, .25, 0); note.scale.setScalar(.001); note.position.set(.17, 0, 1.38); note.rotation.y = -.05; slide(hers.group, UNDER, 1.2, 0, () => { snd.ding(700); tween(.5, (k) => face(note, Math.max(.001, bounce(k)))); }); }
    else if (from === 'sit') { hers.group.visible = note.visible = false; if (S.sips) { S.sips = 0; mine.drink.set(Math.max(.8, S.lvl || .8)); lift(); } if (S.bites) { S.bites = 0; dish.serve(S.cake); } }
    aim(step); draw(); title.focus({ preventScroll: true });
    if (innerWidth <= 860 && root.getBoundingClientRect().top < -80) root.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
  }
  function again() {
    Object.values(S.tops).forEach((o) => o && mine.body.remove(o)); Object.assign(S, { drink: null, art: null, cake: null, tops: {}, bites: 0, sips: 0, full: false, thanks: false, warm: false, busy: false }); tweens = []; pour = spill = 0; flow.visible = false; puddle.visible = false;
    mine.drink.set(0); hers.drink.set(0); hers.group.visible = note.visible = dish.group.visible = false; mine.body.position.set(0, .06, 0); mine.body.rotation.x = 0; S.step = 'cup'; slide(mine.group, UNDER, .9, .2); aim('cup'); draw(); title.focus({ preventScroll: true });
  }

  /* ── hold to pour ── */
  hold = el('button', 'main hold', '<span>Hold to pour</span>'); hold.type = 'button';
  const begin = () => { if (S.step !== 'drink' || !S.drink) return; pouring = true; minPour = .3; hold.classList.add('down'); kick(); };
  function stop() { if (!pouring) return; pouring = false; hold.classList.remove('down'); }
  hold.addEventListener('pointerdown', (e) => { if (e.button) return; try { hold.setPointerCapture(e.pointerId); } catch (x) {} begin(); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => hold.addEventListener(n, stop));
  hold.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) begin(); } });
  hold.addEventListener('keyup', stop); hold.addEventListener('contextmenu', (e) => e.preventDefault());
  /* a click with no press behind it comes from a screen reader or voice control: pour a full cup */
  hold.addEventListener('click', (e) => { if (e.detail === 0 && !pouring && mine.drink.level < .8) tween(2.5, () => { minPour = Math.max(minPour, mine.drink.level < .85 ? .1 : 0); }); });

  /* ── touching the counter itself ── */
  const ray = new T.Raycaster(), at = new T.Vector2(); let down = null;
  const hit = (e) => { const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, camera); for (const [n, o] of [['mine', mine.group], ['hers', hers.group], ['cake', dish.group]]) if (o.visible && ray.intersectObject(o, true).length) return n; return null; };
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; if (S.step === 'drink' && S.drink && e.pointerType === 'mouse' && hit(e)) begin(); });
  /* letting go anywhere stops the pour, whatever was pressed and wherever the pointer ended up */
  ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, stop, true)); addEventListener('blur', stop);
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9) { down = null; return; } down = null; if (S.step !== 'sit') return;
    const h = hit(e); if (h === 'mine' && S.full) sip(); else if (h === 'cake') bite(); else if (h === 'hers' && !S.thanks) { tween(.6, (k) => { hers.body.position.y = .06 + Math.abs(Math.sin(k * TAU2)) * .16 * (1 - k); }); snd.ding(1500); const b = acts.querySelector('.buy'); if (b) { b.classList.remove('look'); void b.offsetWidth; b.classList.add('look'); } }
  });
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); if (e.pointerType === 'mouse') pointer = [(e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5]; canvas.style.cursor = S.step === 'sit' && hit(e) ? 'pointer' : ''; });
  canvas.addEventListener('pointerleave', () => { pointer = [0, 0]; });

  /* ── camera ── */
  let W = 1, H = 1, shift = 0;
  function aim(step) { const from = { ...look }, to = SHOTS[step]; fly = tween(1.3, (k) => { const e = ease(k); look = { at: from.at.map((v, i) => v + (to.at[i] - v) * e) }; for (const q of ['up', 'turn', 'w', 'h']) look[q] = from[q] + (to[q] - from[q]) * e; }); }
  function place(l, aspect, free = 1) {
    const f = Math.tan(camera.fov * Math.PI / 360), d = Math.max(l.h / 2 / f, l.w / 2 / (f * aspect * free)) + .5, u = l.up * Math.PI / 180 + sway[1] * .1, t = l.turn * Math.PI / 180 + sway[0] * .22;
    camera.position.set(l.at[0] + Math.sin(t) * Math.cos(u) * d, l.at[1] + Math.sin(u) * d, l.at[2] + Math.cos(t) * Math.cos(u) * d); camera.lookAt(...l.at);
  }
  function size() {
    const r = stage.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75)); renderer.setSize(W, H, false); camera.aspect = W / H;
    const s = slip.getBoundingClientRect(); shift = getComputedStyle(slip).position === 'absolute' ? s.right - r.left : 0;
    if (shift) camera.setViewOffset(W, H, -shift / 2, 0, W, H); else camera.clearViewOffset(); camera.updateProjectionMatrix(); kick();
  }

  /* ── every frame ── */
  const TAU2 = Math.PI * 2, CRUMB = new T.IcosahedronGeometry(.035, 0);
  function tick(dt) {
    clock += dt;
    for (const w of tweens.slice()) { w.t += dt; if (w.t < 0) continue; const k = clamp(w.t / w.secs); w.step(k); if (k >= 1) { const i = tweens.indexOf(w); if (i >= 0) tweens.splice(i, 1); if (w.done) w.done(); } }
    if (S.step === 'drink') {
      minPour = Math.max(0, minPour - dt); const on = pouring || minPour > 0; pour += ((on ? 1 : 0) - pour) * Math.min(1, dt * 12); if (!on && pour < .01) pour = 0;
      if (pour > .02) {
        const L = mine.drink, before = L.level; if (on) { if (L.level < 1) L.set(Math.min(1, L.level + dt * .27)); else { const s = spill; spill = Math.min(1, spill + dt * .55); if (s <= .25 && spill > .25) draw(); } }
        S.lvl = L.level; const was = S.full; S.full = L.level > .3; if (S.full !== was || (before < 1 && L.level >= 1)) draw();
        stretch(flow, 0, 1.95, 0, .31 + L.y, .05 * pour * (1 + Math.sin(clock * 31) * .06)); if (S.art) { S.art = null; L.paint(S.drink, null, 0); }
      }
      flow.visible = pour > .02; snd.run(pour, mine.drink.level);
    }
    puddle.visible = spill > .02; puddle.scale.setScalar(.9 + spill * .5);
    brew.tick(clock, pour);
    for (let i = bitsFly.length; i--;) { const m = bitsFly[i], v = m.userData.v; v[1] -= 9 * dt; m.position.x += v[0] * dt; m.position.y += v[1] * dt; m.position.z += v[2] * dt; m.rotation.x += dt * 9; if (m.position.y < .03) { m.position.y = .03; v[0] = v[2] = 0; v[3] = (v[3] || 0) + dt; if (v[3] > 2.5) { scene.remove(m); m.material.dispose(); bitsFly.splice(i, 1); } } }
    /* steam, from whichever cups are hot */
    const still = calm.matches; steam.forEach((s, i) => {
      const c = S.warm && i % 2 ? hers : mine, d = c.drink, on = d.level > .25 && !(c === mine && S.tops.whip) ? 1 : 0, k = still ? s.userData.o : (clock * .2 + s.userData.o) % 1, p = c.group.position;
      s.position.set(p.x + Math.sin(k * 7 + i * 2.4) * .12 + ((i * 37 % 10) / 10 - .5) * .45, p.y + d.y + .1 + k * 1.15, p.z + ((i * 53 % 10) / 10 - .5) * .35); s.scale.setScalar(.28 + k * .6); s.material.opacity = Math.sin(k * Math.PI) * .13 * on;
    });
    if (!still) {
      for (const id of ['mallow', 'stars']) { const o = S.tops[id]; if (o && !S.tops.whip) { o.rotation.y = Math.sin(clock * .3) * .25; } }
      bits.bulbs.forEach(([h, i]) => { h.material.opacity = .32 + .3 * Math.sin(clock * 1.7 + i * 1.3); }); bits.planet.rotation.y = clock * .12; const f = Math.sin(clock * 2.1) > .985 ? .45 : 1; bits.sign.material.opacity = f; bits.pink.intensity = 16 * f;
      sway[0] += (pointer[0] - sway[0]) * Math.min(1, dt * 3); sway[1] += (pointer[1] - sway[1]) * Math.min(1, dt * 3);
    }
    const fl = dish.flame; if (fl) { const k = 1 + Math.sin(clock * 17) * .08 + Math.sin(clock * 29) * .06; fl[0].scale.set(1, 1.8 * k, 1); fl[1].scale.setScalar(.9 * k); }
    place(look, W / H, shift ? (W - shift) / W : 1);
  }
  let raf = 0, last = 0, seen = false;
  const frame = (t) => { raf = 0; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; tick(dt); renderer.render(scene, camera); if (seen && !document.hidden && !root._stop && (!calm.matches || tweens.length || pour > 0 || pouring || bitsFly.length)) kick(); };
  function kick() { if (!raf && seen && !document.hidden && !root._stop) { if (performance.now() - last > 200) last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* ── a picture to keep: the counter, with the order written underneath ── */
  function postcard() {
    const w = 1080, h = 1080, keep = sway; sway = [0, 0]; camera.clearViewOffset(); camera.aspect = 1; camera.updateProjectionMatrix(); renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    place({ ...SHOTS.sit, at: [.1, 1.35, .9], h: 4.3, w: 4.5 }, 1); renderer.render(scene, camera);
    const c = document.createElement('canvas'); c.width = w; c.height = 1440; const g = c.getContext('2d'); g.fillStyle = '#fff6ea'; g.fillRect(0, 0, w, 1440); g.drawImage(canvas, 0, 0); sway = keep; size();
    const v = drinkName(), rows = Object.keys(LINES).filter((k) => v[k]).map((k) => [LINES[k], v[k]]); g.textBaseline = 'alphabetic'; g.fillStyle = '#c21e6b'; g.font = '400 74px "Sedgwick Ave Display", cursive'; g.fillText('I made this at the Two Cup Café', 60, 1172, 960);
    g.font = '500 29px "IBM Plex Mono", monospace'; rows.forEach(([a, b], i) => { const x = 60 + (i % 2) * 490, y = 1236 + (i >> 1) * 46; g.fillStyle = '#a8617f'; g.fillText(a, x, y); g.fillStyle = '#2b0c2a'; g.fillText(b, x + 130, y, 335); });
    g.fillStyle = '#c21e6b'; g.font = '500 29px "IBM Plex Mono", monospace'; g.fillText('Make yours: ' + PAGE, 60, 1400);
    c.toBlob(async (b) => {
      if (!b) return; const file = new File([b], 'two-cup-cafe.jpg', { type: 'image/jpeg' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: 'I made a coffee at the Two Cup Café. https://' + PAGE }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = el('a'); a.href = URL.createObjectURL(b); a.download = 'two-cup-cafe.jpg'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); root._card = b;
    }, 'image/jpeg', .9);
  }

  draw(); size(); new ResizeObserver(size).observe(stage);
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (!seen) { stop(); snd.run(0, 0); } kick(); }, { rootMargin: '80px' }).observe(root); else { seen = true; kick(); }
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => document.documentElement.classList.toggle('at-cafe', e[e.length - 1].isIntersecting), { rootMargin: '-45% 0px -25% 0px' }).observe(root);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); kick(); });
  addEventListener('pageshow', kick); canvas.addEventListener('webglcontextrestored', kick);
  root._cafe = { S, go, tick, shot: () => { size(); tick(0); renderer.render(scene, camera); }, begin, stop };   /* for testing */
  root.classList.add('ready'); return true;
}

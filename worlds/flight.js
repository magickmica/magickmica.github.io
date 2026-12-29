/* MAGICKMICA · the 3D flight behind the "Your worlds" page (your-worlds/).
   Four floating islands, built like the rooms of the Cosmic Museum (checkerboard floor, candy
   columns, chocolate drips, rainbow bridges). Scrolling flies the camera from one to the next.
   worlds.js loads this and hands it the place, the name and the motion. */
import * as T from '../carousel/vendor/three.js';

const TAU = Math.PI * 2, HERE = new URL('.', import.meta.url);
const ISLES = [
  { id: 'galaxy', x: 0, y: 0, z: 0, a: '#ff4fb1', b: '#16d1c4', guide: 'magick-mica', tall: 4.1, side: -3.5, look: [-.28, 1] },
  { id: 'yearbook', x: 25, y: 2.5, z: -21, a: '#ffc21a', b: '#ff4fb1', guide: 'comic-tears', tall: 4, side: 3.6, look: [.5, 1] },
  { id: 'constellation', x: -3, y: 6, z: -43, a: '#8b5cff', b: '#3ea6ff', guide: 'star-angel', tall: 3.4, side: -3.6, look: [-.42, 1] },
  { id: 'time', x: 25, y: 3, z: -67, a: '#16d1c4', b: '#ffc21a', guide: 'graffiti-queen', tall: 4, side: 4.4, look: [.3, 1] },
];
const R = 7, H = 3.3;
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- paint ---------- */
function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(c, repeat) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
const dotOf = (stops) => tex(cv(128, 128, (g) => { const f = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, a]) => f.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = f; g.fillRect(0, 0, 128, 128); }));
const stripes = (a, b) => tex(cv(64, 64, (g) => { g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(64, i * 64 + 64); g.lineTo(64, i * 64 + 96); g.lineTo(0, i * 64 + 32); g.fill(); } }), true);
const swirl = (a, b) => tex(cv(256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.strokeStyle = b; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); for (let t = 0; t < 26; t += .1) g.lineTo(128 + Math.cos(t) * t * 5.3, 128 + Math.sin(t) * t * 5.3); g.stroke(); }));
const floorTex = (a, b) => tex(cv(1024, 1024, (g, s) => {
  const n = 16, c = s / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? '#efe4ff' : '#0c0719'; g.fillRect(x * c, y * c, c + 1, c + 1); }
  g.globalCompositeOperation = 'multiply'; const w = g.createConicGradient(.6, s / 2, s / 2); ['#ffb3e6', '#b9a7ff', '#9feaff', '#fff0b8', '#ffb3e6'].forEach((k, i) => w.addColorStop(i / 4, k)); g.fillStyle = w; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'source-over';
  [[.47, 40, a], [.438, 9, '#fff'], [.2, 14, b]].forEach(([r, l, k]) => { g.strokeStyle = k; g.lineWidth = l; g.beginPath(); g.arc(s / 2, s / 2, r * s, 0, 7); g.stroke(); });
}));
const roadTex = () => tex(cv(256, 512, (g) => { const f = g.createLinearGradient(0, 0, 256, 0); ['#ff4fb1', '#ff9a3c', '#ffe066', '#2ee6d6', '#3ea6ff', '#9b6bff'].forEach((c, i) => f.addColorStop(i / 5, c)); g.fillStyle = f; g.fillRect(0, 0, 256, 512); g.fillStyle = 'rgba(255,255,255,.5)'; for (let y = 0; y < 512; y += 64) g.fillRect(0, y, 256, 5); }), true);
const foilTex = () => tex(cv(256, 256, (g) => { const f = g.createLinearGradient(0, 0, 256, 256); ['#ffd3f2', '#a9f3ff', '#fff3b0', '#c9b0ff', '#ff9fdc', '#9ffcec', '#ffd3f2'].forEach((c, i) => f.addColorStop(i / 6, c)); g.fillStyle = f; g.fillRect(0, 0, 256, 256); }), true);
const planetTex = (colors, seed) => tex(cv(1024, 512, (g, w, h) => {
  const r = rng(seed); g.fillStyle = colors[0]; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const y = i / 9 * h, k = 8 + r() * 24, n = 2 + Math.floor(r() * 4), p = r() * 7; g.fillStyle = colors[i % colors.length]; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) { const a = x / w * TAU; g.lineTo(x, y + Math.sin(a * n + p) * k + Math.sin(a * (n * 2 + 1) + p * 2) * k * .4); } g.lineTo(w, h); g.fill(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3; g.stroke(); }
  const pal = ['#ff4fb1', '#ffe066', '#2ee6d6', '#fff', '#9b6bff']; for (let i = 0; i < 240; i++) { g.save(); g.translate(r() * w, h * .12 + r() * h * .76); g.rotate(r() * 7); g.fillStyle = pal[i % 5]; g.fillRect(-8, -2, 16, 4.5); g.restore(); }
}));
const ringTex = (colors) => tex(cv(512, 512, (g) => { for (let r = 150; r < 254; r += 2) { g.strokeStyle = colors[Math.floor((r - 150) / 104 * colors.length * 2.99) % colors.length]; g.globalAlpha = .35 + .55 * Math.abs(Math.sin(r * .21)); g.lineWidth = 2.4; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); } }));
function fit(g, text, font, size, max) { g.font = font.replace('$', size); const w = g.measureText(text).width; if (w > max) g.font = font.replace('$', size * max / w); }
const BIG = '700 $px Orbitron,sans-serif', MONO = '500 $px "IBM Plex Mono",monospace';

/* every letter is stars joined by lines, on a 4 x 6 grid */
const F = { A: '06 13 20 33 46|13 33', B: '00 30 42 33 03|33 45 36 06 00', C: '41 30 10 01 05 16 36 45', D: '00 20 42 44 26 06 00', E: '40 00 03 06 46|03 33', F: '40 00 03 06|03 33', G: '41 30 10 01 05 16 36 45 43 23', H: '00 03 06|40 43 46|03 43', I: '10 30|20 26|16 36', J: '40 45 36 16 05', K: '00 03 06|40 03 46', L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40', O: '10 30 41 45 36 16 05 01 10', P: '06 03 00 30 41 42 33 03', Q: '10 30 41 45 36 16 05 01 10|24 46', R: '06 03 00 30 41 42 33 03|23 46', S: '41 30 10 01 02 13 33 44 45 36 16 05', T: '00 20 40|20 26', U: '00 05 16 36 45 40', V: '00 26 40', W: '00 16 23 36 40', X: '00 23 46|40 23 06', Y: '00 23 40|23 26', Z: '00 40 06 46',
  0: '10 30 41 45 36 16 05 01 10', 1: '11 20 26|16 36', 2: '01 10 30 41 42 06 46', 3: '00 40 23 43 45 36 16 05', 4: '36 30 04 44', 5: '40 00 02 32 43 45 36 06', 6: '40 10 02 05 16 36 45 43 03', 7: '00 40 16', 8: '10 30 41 13 05 16 36 45 33 01 10', 9: '43 03 01 10 30 41 43 36', '-': '13 33', _: '06 46', '.': '26' };

export async function flight(canvas, opts) {
  try { await Promise.race([Promise.all(['700 64px Orbitron', '500 32px "IBM Plex Mono"', '64px "Sedgwick Ave Display"', '600 48px Caveat'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* the fallback font will do */ }
  const touch = matchMedia('(pointer: coarse)').matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.1;
  let ratio = opts.ratio || Math.min(devicePixelRatio || 1, touch ? 1.25 : 1.5); /* opts.ratio: a fixed sharpness, for filming */
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(45, 1, .1, 900);
  const glow = dotOf([[0, 1], [.25, .45], [.6, .1], [1, 0]]), spark = dotOf([[0, 1], [.12, .9], [.3, .25], [1, 0]]), foil = foilTex(), road = roadTex();
  const std = (o) => new T.MeshStandardMaterial({ roughness: .24, metalness: .08, ...o }), neon = (color) => new T.MeshBasicMaterial({ color, toneMapped: false });
  const halo = (color, w, h, opacity) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending })); s.scale.set(w, h, 1); return s; };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  const image = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL(src, HERE); });

  /* what the shiny things reflect */
  { const env = new T.Scene(); env.add(new T.Mesh(new T.SphereGeometry(9, 16, 12), new T.MeshBasicMaterial({ color: '#2a1155', side: T.BackSide }))); [['#ff7ac8', 4, 3, -2], ['#7af0ff', -4, 2, 2], ['#fff0c0', 0, 4.6, 0], ['#b08cff', 1, 1, 4.5]].forEach(([c, x, y, z]) => env.add(mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(6) }), x, y, z)));
    const p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(env, .03).texture; p.dispose(); }
  const gold = std({ color: '#ffcb4d', metalness: 1, roughness: .22, emissive: '#6b3a00', emissiveIntensity: .35 });
  const sun = new T.DirectionalLight('#fff0d8', 1.7); sun.position.set(30, 50, 40); scene.add(new T.HemisphereLight('#ffe3f7', '#4a2a9a', 1.5), sun);

  /* ---------- the sky, in layers that slide past one another ---------- */
  const sky = mesh(new T.SphereGeometry(500, 40, 24), new T.MeshBasicMaterial({ color: '#1b0b3c', side: T.BackSide, depthWrite: false, toneMapped: false })); sky.rotation.y = 2.4; sky.renderOrder = -5; scene.add(sky);
  image('nebula.webp').then((i) => { if (!i) return; sky.material.map = tex(i); sky.material.color.set('#fff'); sky.material.needsUpdate = true; draw(); });
  function field(n, spread, size, follow, seed) {
    const r = rng(seed), p = [], c = [], pal = ['#ffffff', '#ffd0ef', '#b8f6ff', '#ffe9a8', '#cdbbff'].map((k) => new T.Color(k));
    for (let i = 0; i < n; i++) { p.push((r() - .5) * spread, (r() - .5) * spread * .7, (r() - .5) * spread); const k = pal[Math.floor(r() * 5)]; c.push(k.r, k.g, k.b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const o = new T.Points(g, new T.PointsMaterial({ map: spark, size, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); o.frustumCulled = false; scene.add(o); return { o, follow };
  }
  const k = touch ? .5 : 1, MID = [11, 4, -34];
  const layers = [field(2600 * k, 640, 3, .9, 3), field(1300 * k, 300, 1.7, .55, 5), field(900 * k, 130, .55, 0, 7)];
  const planets = [
    { c: ['#ff4fb1', '#ff9fdc', '#ffe0f5', '#8b5cff'], r: 13, at: [70, 34, -120], f: .5, ring: null, g: '#ff4fb1' },
    { c: ['#8b5cff', '#c9b0ff', '#4a22a8', '#ff9fdc'], r: 17, at: [-62, 40, -110], f: .5, ring: ['#c9b0ff', '#ffb3e6', '#fff'], g: '#9b6bff' },
    { c: ['#3a1a10', '#6b3420', '#8a4a2c', '#f3d9c0'], r: 6, at: [-24, -9, -34], f: .15, ring: ['#ffd25a', '#ff4fb1', '#fff1d0'], g: '#ff9a4a' },
    { c: ['#16d1c4', '#a8fff2', '#0a7f8f', '#fff'], r: 8, at: [56, 20, -58], f: .25, ring: ['#16d1c4', '#fff', '#9b6bff'], g: '#2ee6d6' },
    { c: ['#ffc21a', '#ffe9a0', '#ff7a2a', '#fff6d8'], r: 7, at: [2, 26, -118], f: .3, ring: null, g: '#ffc21a' },
  ].map((p, i) => {
    const g = new T.Group(), ball = mesh(new T.SphereGeometry(p.r, 40, 28), std({ map: planetTex(p.c, 11 + i * 17), roughness: .35 })); ball.rotation.z = .3; g.add(ball, halo(p.g, p.r * 4.2, p.r * 4.2, .5));
    if (p.ring) { const r = mesh(new T.PlaneGeometry(p.r * 4.6, p.r * 4.6), new T.MeshBasicMaterial({ map: ringTex(p.ring), transparent: true, side: T.DoubleSide, depthWrite: false })); r.rotation.set(-1.2, .25, 0); g.add(r); }
    scene.add(g); return { g, ball, at: new T.Vector3(...p.at), f: p.f };
  });

  /* ---------- an island ---------- */
  const m4 = new T.Matrix4(), dummy = new T.Object3D();
  function drips(seed) {
    const g = new T.CylinderGeometry(R + .12, R + .12, 1, 120, 4, true), p = g.attributes.position, r = rng(seed), waves = Array.from({ length: 5 }, (_, i) => [7 + i * 6 + Math.floor(r() * 5), r() * 7]);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = .5 - p.getY(i), a = Math.atan2(z, x); p.setY(i, -t * (.5 + waves.reduce((s, [n, q], j) => s + Math.pow(Math.max(0, Math.sin(a * n + q)), 6) * (.9 - j * .12), 0))); }
    g.computeVertexNormals(); return g;
  }
  const hits = [], guides = [];
  const isles = ISLES.map((I, i) => {
    const g = new T.Group(); g.position.set(I.x, I.y, I.z); scene.add(g);
    const deck = mesh(new T.CircleGeometry(R, 72), std({ map: floorTex(I.a, I.b), metalness: .3, roughness: .18 })); deck.rotation.x = -Math.PI / 2;
    const keel = mesh(new T.ConeGeometry(R * .96, R * .8, 9, 3), std({ map: foil, color: I.a, metalness: .6, flatShading: true }), 0, -R * .4 - .5); keel.rotation.x = Math.PI;
    const rim = mesh(new T.TorusGeometry(R + .05, .1, 8, 90), neon(I.a), 0, .06), top = mesh(new T.TorusGeometry(R - .2, .13, 8, 90), gold, 0, H); rim.rotation.x = top.rotation.x = Math.PI / 2;
    const under = halo(I.a, R * 4, R * 2.6, .5); under.position.y = -R * .5; const shine = halo(I.a, R * 2.6, R * 2.2, .42); shine.position.y = 5.4;
    g.add(deck, mesh(drips(5 + i), std({ color: '#4a2214', roughness: .2, side: T.DoubleSide }), 0, .02), keel, rim, top, under, shine);
    const N = 14, st = stripes('#fff6fb', I.a); st.repeat.set(1, 4); const cols = new T.InstancedMesh(new T.CylinderGeometry(.15, .15, H, 12), std({ map: st }), N), caps = new T.InstancedMesh(new T.SphereGeometry(.27, 16, 12), gold, N * 2);
    for (let j = 0; j < N; j++) { const a = (j + .5) / N * TAU, x = Math.cos(a) * (R - .25), z = Math.sin(a) * (R - .25); cols.setMatrixAt(j, m4.makeTranslation(x, H / 2, z)); caps.setMatrixAt(j * 2, m4.makeTranslation(x, H, z)); caps.setMatrixAt(j * 2 + 1, m4.makeTranslation(x, .12, z)); }
    g.add(cols, caps);
    const bulbs = [neon('#fff3c4'), neon('#ff9fe0')].map((mat, s) => { const b = new T.InstancedMesh(new T.SphereGeometry(.1, 8, 6), mat, 22); for (let j = 0; j < 22; j++) { const a = (j * 2 + s) / 44 * TAU; b.setMatrixAt(j, m4.makeTranslation(Math.cos(a) * (R - .02), H + .1, Math.sin(a) * (R - .02))); } g.add(b); return mat; });
    [[0, gold], [.8, neon(I.b)], [-.8, neon(I.a)]].forEach(([turn, mat]) => { const rib = mesh(new T.TorusGeometry(R - .2, .07, 6, 60, Math.PI), mat, 0, H); rib.rotation.y = Math.atan2(I.look[0], I.look[1]) + turn; rib.scale.y = 1.12; g.add(rib); });
    const star = halo('#fff', 4, 4, .9); star.position.y = H + (R - .2) * 1.12; g.add(star);
    /* what you visit: turned to face the place the camera stops */
    const show = new T.Group(); show.rotation.y = Math.atan2(I.look[0], I.look[1]); g.add(show);
    const hit = mesh(new T.SphereGeometry(R, 12, 8), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, 4); hit.userData.i = i; g.add(hit); hits.push(hit);
    image(I.guide + '.webp').then((im) => { if (!im) return; const t = tex(im), s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, alphaTest: .35, color: i === 2 ? '#dccbff' : '#fff' })); s.scale.set(I.tall * im.width / im.height, I.tall, 1); s.position.set(I.side, I.tall / 2 + (i === 2 ? .5 : .02), i === 3 ? 3.6 : 4.4); s.renderOrder = 5; show.add(s); guides.push([s, s.position.y, i]); draw(); });
    return { g, show, bulbs, shine };
  });
  /* rainbow bridges with hoops to fly through */
  const hoops = [];
  for (let i = 0; i < 3; i++) {
    const a = new T.Vector3(ISLES[i].x, ISLES[i].y, ISLES[i].z), b = new T.Vector3(ISLES[i + 1].x, ISLES[i + 1].y, ISLES[i + 1].z), L = a.distanceTo(b) - R * 2 + .8, g = new T.Group(); g.position.copy(a).add(b).multiplyScalar(.5); g.lookAt(b); scene.add(g);
    const t = road.clone(); t.repeat.set(1, L / 6); t.needsUpdate = true; const way = mesh(new T.PlaneGeometry(3.2, L), std({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .4, side: T.DoubleSide }), 0, -.05); way.rotation.x = -Math.PI / 2; g.add(way); hoops.push(t);
    [-1, 1].forEach((s) => { const rail = mesh(new T.CylinderGeometry(.05, .05, L, 8), neon(s > 0 ? ISLES[i].a : ISLES[i + 1].a), s * 1.6, .95); rail.rotation.x = Math.PI / 2; g.add(rail); });
    [-.33, 0, .33].forEach((q, j) => g.add(mesh(new T.TorusGeometry(2.3, .07, 8, 48), neon(['#16d1c4', '#ffe066', '#ff4fb1'][j]), 0, 1.4, q * L)));
  }

  /* ---------- 1 · galaxy ---------- */
  const spin = new T.Group(); spin.position.y = 6.5; isles[0].show.add(spin); const disc = new T.Group(); spin.add(disc); spin.rotation.set(.92, 0, -.2);
  { const r = rng(77), p = [], c = [], pal = { a: new T.Color('#ff5fb8'), b: new T.Color('#8f7bff'), c: new T.Color('#8fe6ff'), d: new T.Color('#ffd98a') };
    for (let i = 0; i < 5200 * k; i++) { const q = Math.pow(r(), .62), a = i % 3 * TAU / 3 + q * 4.7 + (r() - .5) * (1 - q * .45), d = (.08 + q) * 6.3; p.push(Math.cos(a) * d, (r() - .5) * 1.1 * (1.15 - q), Math.sin(a) * d); const z = q < .26 ? pal.d : r() < .5 ? pal.a : r() < .55 ? pal.b : pal.c; c.push(z.r, z.g, z.b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); disc.add(new T.Points(g, new T.PointsMaterial({ map: spark, size: .25, vertexColors: true, transparent: true, opacity: .8, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }))); spin.add(halo('#ff7ad0', 7, 5.4, .5)); }
  const word = (text, h) => { const c = cv(512, 96, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, text, MONO, 62, 490); g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = 'rgba(40,8,70,.75)'; g.strokeText(text, 256, 48); g.fillStyle = '#fff'; g.fillText(text, 256, 48); }), s = new T.Sprite(new T.SpriteMaterial({ map: tex(c), transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(h * 512 / 96, h, 1); return s; };
  'universe chocolate dreams candy imagination impossible magic museum light midnight'.split(' ').forEach((w, i) => { const q = .42 + i * .058, a = i % 3 * TAU / 3 + q * 4.7, s = word(w, .72); s.position.set(Math.cos(a) * q * 6.5, .45, Math.sin(a) * q * 6.5); disc.add(s); });

  /* anything that carries the visitor's name gets repainted when it changes */
  const board = (w, h, wide) => { const c = cv(w, h, () => {}), t = tex(c), s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); s.scale.set(wide, wide * h / w, 1); s.renderOrder = 6; return { c, t, s }; };
  const nameA = board(1024, 220, 9.4); spin.add(nameA.s);

  /* ---------- 2 · yearbook ---------- */
  const bk = new T.Group(); bk.position.set(0, 6.3, .4); bk.rotation.x = -.3; isles[1].show.add(bk);
  const PW = 4.7, PH = 6; bk.add(mesh(new T.BoxGeometry(PW * 2 + .6, PH + .5, .3), std({ color: '#8f2fd0', roughness: .3, metalness: .2 }), 0, 0, -.3), mesh(new T.BoxGeometry(PW * 2 + .1, PH + .05, .3), std({ color: '#fff1d6' }), 0, 0, -.12));
  const page = () => { const c = cv(768, 980, () => {}); return { c, t: tex(c) }; }, left = page(), right = page();
  const paper = (map) => new T.MeshBasicMaterial({ map, toneMapped: false }); bk.add(mesh(new T.PlaneGeometry(PW, PH), paper(left.t), -PW / 2, 0, .06), mesh(new T.PlaneGeometry(PW, PH), paper(right.t), PW / 2, 0, .06));
  const back = (g) => { const f = g.createLinearGradient(0, 0, 768, 0); f.addColorStop(0, '#fff3da'); f.addColorStop(1, '#fffaf0'); g.fillStyle = f; g.fillRect(0, 0, 768, 980); };
  const crew = tex(cv(768, 980, (g) => { back(g); [['#ffb3dc', '#c9a2ff'], ['#7ee8d0', '#6fc3ff'], ['#ffe08a', '#ff9a6b'], ['#ff9ad6', '#ff6b7d'], ['#c9f0a0', '#4fc9a8'], ['#b8c6ff', '#8b5cff']].forEach(([a, b], i) => { const x = 60 + i % 2 * 340, y = 50 + Math.floor(i / 2) * 305, f = g.createLinearGradient(x, y, x + 300, y + 240); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = '#fff'; g.fillRect(x - 10, y - 10, 320, 285); g.fillStyle = f; g.fillRect(x, y, 300, 225); g.fillStyle = 'rgba(40,8,60,.8)'; g.beginPath(); g.arc(x + 150, y + 95, 48, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 150, y + 225, 98, 76, 0, Math.PI, 0); g.fill(); g.fillStyle = '#c9b48e'; g.fillRect(x + 70, y + 243, 160, 12); }); }));
  const leaves = [0, 1, 2].map((i) => { const m = mesh(new T.PlaneGeometry(PW, PH, 14, 1), new T.MeshBasicMaterial({ map: crew, side: T.DoubleSide, toneMapped: false })); m.frustumCulled = false; m.userData.at = i / 3; bk.add(m); return m; });
  const turnPage = (m, t) => { const f = (t + m.userData.at) % 1, u = smooth(f / .42), p = m.geometry.attributes.position; m.visible = f > 0 && f < .42; if (!m.visible) return; for (let i = 0; i < p.count; i++) { const s = (i % 15) / 14, a = Math.PI * u - Math.sin(u * Math.PI) * s * .75; p.setX(i, Math.cos(a) * s * PW); p.setZ(i, .09 + Math.sin(a) * s * PW); } p.needsUpdate = true; };

  /* ---------- 3 · constellation ---------- */
  const signs = new T.Group(); signs.position.set(0, 6.7, 0); isles[2].show.add(signs); const MAX = 460;
  const lines = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 5), neon('#efe6ff'), MAX), auras = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6), new T.MeshBasicMaterial({ color: '#8b5cff', transparent: true, opacity: .4, depthWrite: false, blending: T.AdditiveBlending }), MAX), starMat = new T.PointsMaterial({ map: spark, size: 1.5, color: '#fff', transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  lines.frustumCulled = auras.frustumCulled = false; let starsP = new T.Points(new T.BufferGeometry(), starMat), segs = []; signs.add(lines, auras, starsP);
  const back2 = halo('#5a3cff', 16, 11, .5); back2.position.z = -2; signs.add(back2);
  function chart(name) {
    const n = name.toUpperCase().slice(0, 36), rows = Math.ceil(n.length / 12), per = Math.ceil(n.length / rows), r = rng(n.length * 131 + 7), pts = []; segs = [];
    const u = Math.min(12.8 / (per * 5.6 - 1.6), .62), S = Math.min(1.75, 6.6 / u / (rows * 8.2 - 2.2)); /* S: tall letters, so a long name still reads from afar */
    for (let q = 0; q < rows; q++) { const row = n.slice(q * per, q * per + per), x0 = -(row.length * 5.6 - 1.6) * u / 2, y0 = (rows * 8.2 - 2.2) * u * S / 2 - q * 8.2 * u * S;
      [...row].forEach((ch, i) => { const seen = {}; (F[ch] || '').split('|').forEach((l) => { let prev = null; l.split(' ').forEach((c) => { if (!c) return; const v = seen[c] || (seen[c] = new T.Vector3(x0 + (i * 5.6 + +c[0] + (r() - .5) * .3) * u, y0 - (+c[1] + (r() - .5) * .3) * u * S, (r() - .5) * 1.6)); if (!pts.includes(v)) pts.push(v); if (prev && segs.length < MAX) segs.push([prev, v]); prev = v; }); }); }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y, p.z]), 3)); signs.remove(starsP); starsP.geometry.dispose(); starsP = new T.Points(g, starMat); starsP.frustumCulled = false; signs.add(starsP); starMat.size = Math.max(.95, u * 2.5); signs.userData.u = u; signs.userData.drawn = -1;
  }
  const UP = new T.Vector3(0, 1, 0), v1 = new T.Vector3();
  function trace(done) { if (signs.userData.drawn >= segs.length) return; const u = Math.max(.36, signs.userData.u); for (let i = 0; i < segs.length; i++) { const f = Math.min(1, Math.max(0, done - i)), [a, b] = segs[i]; v1.copy(b).sub(a); const L = v1.length() * f; dummy.position.copy(a).addScaledVector(v1, f / 2); dummy.quaternion.setFromUnitVectors(UP, v1.normalize()); [[lines, .1], [auras, .34]].forEach(([mm, w]) => { dummy.scale.set(f ? w * u : 0, L || 1e-4, f ? w * u : 0); dummy.updateMatrix(); mm.setMatrixAt(i, dummy.matrix); }); }
    lines.count = auras.count = segs.length; lines.instanceMatrix.needsUpdate = auras.instanceMatrix.needsUpdate = true; signs.userData.drawn = done; }

  /* ---------- 4 · time machine ---------- */
  const gate = new T.Group(); gate.position.set(0, 6.3, -1.2); isles[3].show.add(gate); gate.add(mesh(new T.TorusGeometry(4.3, .34, 16, 80), gold), mesh(new T.TorusGeometry(3.8, .09, 8, 80), neon('#7ee8d0')), mesh(new T.TorusGeometry(4.8, .07, 8, 80), neon('#ff9fdc')));
  const portal = new T.ShaderMaterial({ uniforms: { time: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float time; varying vec2 u; void main(){ vec2 p = (u-.5)*2.; float r = length(p), a = atan(p.y,p.x), s = sin(a*4.+9.*log(r+.05)+time*2.); vec3 c = mix(vec3(.02,.17,.27), vec3(.07,.62,.62), smoothstep(-.5,.6,s)); c = mix(c, vec3(.75,.55,1.), smoothstep(.6,1., sin(a*4.+9.*log(r+.05)+time*2.+1.9))*.8); c += vec3(.75,1.,.9)*exp(-r*r*14.); gl_FragColor = vec4(c,1.); }' }); gate.add(mesh(new T.CircleGeometry(4.1, 64), portal));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, j = mesh(new T.SphereGeometry(i % 3 ? .2 : .36, 14, 10), std({ color: ['#ff4fb1', '#ffe066', '#8b5cff', '#16d1c4'][i % 4], emissive: ['#ff4fb1', '#ffe066', '#8b5cff', '#16d1c4'][i % 4], emissiveIntensity: .5 }), Math.cos(a) * 4.3, Math.sin(a) * 4.3, .3); gate.add(j); }
  const cards = 'dino egypt parlour gazette jazz diner groovy pixel arcade win95'.split(' ').map((e, i) => { const g = new T.Group(); g.add(mesh(new T.PlaneGeometry(3.05, 1.95), new T.MeshBasicMaterial({ color: '#e2fff8', side: T.DoubleSide, toneMapped: false }), 0, 0, -.02)); isles[3].show.add(g); image('../time-machine-retro/thumbs/' + e + '.jpg').then((im) => { if (!im) return; g.add(mesh(new T.PlaneGeometry(2.88, 1.8), new T.MeshBasicMaterial({ map: tex(im), toneMapped: false }))); draw(); }); return { g, at: i / 10, a: i * 2.4 }; });
  const dial = board(1024, 330, 6.6); dial.s.material.depthTest = true; dial.s.position.set(0, 1.5, 7.2); isles[3].show.add(dial.s); let shown = '';
  function setDial(t) { const n = Math.floor(t / 3.4), f = t / 3.4 - n, d = new Date(); d.setDate(d.getDate() - 30 - (n * 263 + (f < .35 ? Math.floor(f * 50) * 37 : 0)) % 1000); const text = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), key = text + who; if (key === shown) return; shown = key; const g = dial.c.getContext('2d'); g.clearRect(0, 0, 1024, 330); g.fillStyle = 'rgba(3,22,32,.94)'; g.strokeStyle = '#7ee8d0'; g.lineWidth = 12; g.beginPath(); g.roundRect ? g.roundRect(10, 10, 1004, 310, 50) : g.rect(10, 10, 1004, 310); g.fill(); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#b9fff0'; fit(g, text, BIG, 128, 900); g.fillText(text, 512, 128); g.fillStyle = '#fff'; fit(g, '@' + who, MONO, 72, 860); g.fillText('@' + who, 512, 246); dial.t.needsUpdate = true; }

  /* ---------- the name ---------- */
  let who = '', nameAt = 0;
  function name(n) {
    if (n === who) return; who = n; nameAt = clock; chart(n);
    const a = nameA.c.getContext('2d'); a.clearRect(0, 0, 1024, 220); a.textAlign = 'center'; a.textBaseline = 'middle'; fit(a, n, BIG, 150, 940); a.lineJoin = 'round'; a.shadowColor = '#ff4fa8'; a.shadowBlur = 34; a.lineWidth = 20; a.strokeStyle = '#7a1470'; a.strokeText(n, 512, 110); a.shadowBlur = 0; a.fillStyle = '#fff'; a.fillText(n, 512, 110); nameA.t.needsUpdate = true;
    const l = left.c.getContext('2d'); back(l); l.save(); l.translate(384, 330); l.rotate(-.035); l.fillStyle = '#fff'; l.shadowColor = 'rgba(80,30,60,.4)'; l.shadowBlur = 24; l.fillRect(-215, -270, 430, 530); l.shadowBlur = 0; const f = l.createRadialGradient(0, -80, 20, 0, 0, 380); f.addColorStop(0, '#ffc6e6'); f.addColorStop(.5, '#ff6fb5'); f.addColorStop(1, '#7a3cff'); l.fillStyle = f; l.fillRect(-190, -245, 380, 440); l.textAlign = 'center'; l.textBaseline = 'middle'; l.fillStyle = '#fff'; l.font = '700 270px Orbitron,sans-serif'; l.fillText(n[0].toUpperCase(), 0, -15); l.restore();
    l.textAlign = 'center'; l.textBaseline = 'middle'; l.fillStyle = '#c2187f'; fit(l, n, '$px "Sedgwick Ave Display",cursive', 140, 660); l.fillText(n, 384, 700); l.fillStyle = '#5b2a86'; l.font = '700 50px Orbitron,sans-serif'; l.fillText('Class of ' + opts.year, 384, 815); left.t.needsUpdate = true;
    draw();
  }
  { const g = right.c.getContext('2d'); back(g); g.textBaseline = 'middle'; [['Stay cosmic!', 50, 120, -.1, '#c2187f'], ['Never change', 260, 270, .07, '#14707f'], ['Best year ever', 60, 430, -.06, '#6d1fa8'], ['See you in 3000', 190, 590, .08, '#c2481b'], ['Keep writing ♥', 70, 760, -.08, '#2456c7']].forEach(([s, x, y, a, c]) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.font = '600 104px Caveat,cursive'; g.fillText(s, 0, 0); g.restore(); }); right.t.needsUpdate = true; }

  /* ---------- where the camera stops ---------- */
  const tall = matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)'); /* the same line as in worlds.css */
  let W = canvas.clientWidth || 1, Hh = canvas.clientHeight || 1, tallView = false, stops = [];
  function plan() {
    tallView = tall.matches; const D = tallView ? 32 : 23.5, up = tallView ? 8 : 6.4;
    stops = [{ p: tallView ? new T.Vector3(-26, 21, 44) : new T.Vector3(-15, 15, 30), t: tallView ? new T.Vector3(9, 1, -26) : new T.Vector3(9, 2, -24) }].concat(ISLES.map((I) => { const l = Math.hypot(...I.look); return { p: new T.Vector3(I.x + I.look[0] / l * D, I.y + up, I.z + I.look[1] / l * D), t: new T.Vector3(I.x, I.y + 4.4, I.z) }; }));
  }
  plan();

  /* ---------- sweets: some far, some so near they rush past ---------- */
  const sweets = [];
  { const stick = new T.CylinderGeometry(.05, .05, 1.4, 8), pop = new T.CylinderGeometry(.6, .6, .18, 30), end = new T.ConeGeometry(.34, .42, 10, 1, true), ball = new T.SphereGeometry(.46, 20, 14), white = std({ color: '#fff' });
    pop.rotateX(Math.PI / 2); const make = [
      () => { const g = new T.Group(); g.add(mesh(pop, std({ map: swirl('#ff4fb1', '#fff') }), 0, .6), mesh(stick, white, 0, -.55)); return g; }, () => { const g = new T.Group(); g.add(mesh(pop, std({ map: swirl('#16d1c4', '#ffe14a') }), 0, .6), mesh(stick, white, 0, -.55)); return g; },
      () => { const g = new T.Group(), m = std({ map: stripes('#ff7a2a', '#ffe9c4'), side: T.DoubleSide }), a = mesh(end, m, -.62), b = mesh(end, m, .62); a.rotation.z = -Math.PI / 2; b.rotation.z = Math.PI / 2; g.add(mesh(ball, m), a, b); return g; },
      () => { const g = new T.Group(), b = mesh(ball, std({ map: planetTex(['#3a1a10', '#5b2a1a', '#7a4028'], 91) })); b.scale.set(1.2, .95, 1.2); g.add(b); return g; }, () => { const g = new T.Group(); g.add(mesh(new T.IcosahedronGeometry(.55, 0), std({ map: foil, metalness: .7, flatShading: true }))); return g; } ].map((f) => f()), r = rng(42);
    const put = (x, y, z, s) => { if (stops.some((q) => { const a = v1.copy(q.t).sub(q.p), far = a.length(); a.normalize(); const dx = x - q.p.x, dy = y - q.p.y, dz = z - q.p.z, d = Math.hypot(dx, dy, dz); return d < far + 2 && (d < 4.5 || (a.x * dx + a.y * dy + a.z * dz) / d > .93); })) return; const n = sweets.length, o = make[n % 5].clone(); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(r() * 1.2, r() * 6, r() * 1.2); scene.add(o); sweets.push([o, y, r() * 7, .15 + r() * .35]); };
    ISLES.forEach((I) => { for (let i = 0; i < (touch ? 9 : 15); i++) { const a = r() * TAU, d = R + 3 + r() * 13; put(I.x + Math.cos(a) * d, I.y - 4 + r() * 15, I.z + Math.sin(a) * d, .7 + r() * 1.3); } });
    sweets.put = put; }

  const cam = { p: 0, x: 0, y: 0, tx: 0, ty: 0 }, P = new T.Vector3(), Q = new T.Vector3(), side = new T.Vector3();
  /* f runs 0 to 4. The camera rests near each whole number and sweeps between them, low over the bridge. */
  function place(f) {
    f = Math.min(4, Math.max(0, f));
    const i = Math.min(3, Math.floor(f)), q = f - i, e = smooth((q - .16) / .68), a = stops[i], b = stops[i + 1], hump = Math.sin(e * Math.PI);
    P.copy(a.p).lerp(b.p, e); Q.copy(a.t).lerp(b.t, e); P.y -= hump * (i ? 2.6 : 1); P.addScaledVector(side.copy(Q).sub(P).normalize(), hump * 5);
    side.copy(Q).sub(P).cross(UP).normalize(); const near = Math.sin(TAU * f); /* keeps sliding while it rests, so near things always move against far ones */
    P.addScaledVector(side, -near * 2.6 + cam.x * 4.2); P.y += -cam.y * 2.4; camera.position.copy(P); camera.lookAt(Q);
  }

  /* ---------- the loop ---------- */
  let clock = 0, last = 0, raf = 0, on = false, motion = opts.motion, slow = 0, boost = 0;
  function pose(dt) {
    place(cam.p); const c = camera.position, t = clock;
    sky.position.copy(c); layers.forEach(({ o, follow }) => o.position.set(MID[0] + (c.x - MID[0]) * follow, MID[1] + (c.y - MID[1]) * follow, MID[2] + (c.z - MID[2]) * follow));
    planets.forEach((p, i) => { p.g.position.copy(p.at); p.g.position.x += (c.x - MID[0]) * p.f; p.g.position.y += c.y * p.f; p.g.position.z += (c.z - MID[2]) * p.f; p.ball.rotation.y = t * (.05 + i * .012); });
    isles.forEach((s, i) => { s.g.position.y = ISLES[i].y + Math.sin(t * .6 + i * 1.7) * .22; const w = Math.sin(t * 3 + i) > 0; s.bulbs[0].color.set(w ? '#fff3c4' : '#a8641e'); s.bulbs[1].color.set(w ? '#a02a7a' : '#ff9fe0'); s.shine.material.opacity = .42 + boost * .5; });
    guides.forEach(([s, y, i]) => { s.position.y = y + (i === 2 ? Math.sin(t * 1.6) * .3 : Math.abs(Math.sin(t * 1.5 + i)) * .07); });
    hoops.forEach((m) => { m.offset.y = -t * .22; }); disc.rotation.y = t * .16; bk.position.y = 6.3 + Math.sin(t * .9) * .16; if (Math.abs(cam.p - 2) < 1.2) leaves.forEach((m) => turnPage(m, t * .11)); else leaves.forEach((m) => { m.visible = false; }); trace(motion ? (t - nameAt) * Math.max(16, segs.length / 2.2) : 1e4); starMat.color.setScalar(1 + .25 * Math.sin(t * 3)); signs.rotation.y = Math.sin(t * .4) * .16;
    portal.uniforms.time.value = t + boost; cards.forEach((q) => { const z = (q.at + t * .05) % 1, a = q.a + z * 2.6, d = 1 + z * 4.6; q.g.position.set(Math.cos(a) * d * 1.25, 6.3 + Math.sin(a) * d * .82, -.9 + z * 7); q.g.rotation.set(-Math.sin(a) * .25 * z, Math.cos(a) * .4 * z, Math.sin(q.a * 3) * .16); q.g.scale.setScalar(Math.min(1, z * 5) * Math.min(1, (1 - z) * 7) * (.35 + z * .65) + 1e-4); }); if (!shown || cam.p > 2.6) setDial(motion ? t : 0); /* repainting the sign is slow, so only when it can be read */
    sweets.forEach(([o, y, ph, sp]) => { o.position.y = y + Math.sin(t * .5 + ph) * .7; if (dt) { o.rotation.y += dt * sp * 2; o.rotation.x += dt * sp; } });
  }
  function draw() { if (!stops.length) return; pose(0); renderer.render(scene, camera); }
  function loop(now) {
    raf = 0; if (!on || !motion) return; const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now; clock += dt * (1 + boost * 2.5); boost = Math.max(0, boost - dt * .6);
    cam.p += (opts.place() - cam.p) * (1 - Math.exp(-dt * 5.5)); if (touch) { cam.tx = Math.sin(clock * .5) * .5; cam.ty = Math.sin(clock * .37) * .25; } cam.x += (cam.tx - cam.x) * (1 - Math.exp(-dt * 4)); cam.y += (cam.ty - cam.y) * (1 - Math.exp(-dt * 4));
    pose(dt); renderer.render(scene, camera);
    if (dt > .024) { if (++slow > 24 && ratio > .7 && !opts.ratio) { ratio = Math.max(.7, ratio * .75); slow = 0; size(); } } else slow = Math.max(0, slow - 1); /* a slower machine gets a softer picture, not a jerky one */
    raf = requestAnimationFrame(loop);
  }
  const run = () => { if (on && motion && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  function size() { W = canvas.clientWidth || 1; Hh = canvas.clientHeight || 1; renderer.setPixelRatio(ratio); renderer.setSize(W, Hh, false); camera.aspect = W / Hh; plan(); if (tallView) camera.setViewOffset(W, Hh, 0, Hh * .23, W, Hh); else camera.setViewOffset(W, Hh, opts.centre ? 0 : -W * .17, 0, W, Hh); /* room for the words on the left, but not when filming */ camera.updateProjectionMatrix(); draw(); }
  /* a few big sweets right beside the flight path */
  { const r = rng(9), v = new T.Vector3(), w = new T.Vector3(); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const q = .1 + j * .13; v.copy(stops[i].p).lerp(stops[i + 1].p, q); w.copy(stops[i].t).lerp(stops[i + 1].t, q).sub(v).normalize(); v.addScaledVector(w, 8 + r() * 3); w.cross(UP).normalize(); const s = j % 2 ? 1 : -1; v.addScaledVector(w, s * (5 + r() * 2.5)); sweets.put(v.x, v.y + (r() - .5) * 5, v.z, .75 + r() * .6); } }

  const ray = new T.Raycaster(), pt = new T.Vector2();
  const at = (e) => { const r = canvas.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, camera); const h = ray.intersectObjects(hits)[0]; return h ? h.object.userData.i : -1; };
  canvas.addEventListener('click', (e) => { const i = at(e); if (i >= 0) opts.pick(i); });
  canvas.parentNode.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; cam.tx = e.clientX / innerWidth * 2 - 1; cam.ty = e.clientY / innerHeight * 2 - 1; canvas.style.cursor = at(e) >= 0 ? 'pointer' : ''; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); motion = false; opts.lost(); });
  new ResizeObserver(size).observe(canvas); size();
  try { await renderer.compileAsync(scene, camera); } catch (e) { /* it compiles on the first frame instead */ }
  return {
    name, draw, burst() { boost = 1; nameAt = clock; signs.userData.drawn = -1; },
    seen(v) { on = v; run(); }, setMotion(v) { motion = v; if (v) run(); else { cam.x = cam.y = 0; cam.p = Math.round(cam.p); trace(1e4); draw(); } },
    cut(i) { cam.p = i; draw(); },
  };
}

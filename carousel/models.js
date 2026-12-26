/* One small 3D model per ride. Each builder returns { group, tick(t) }.
   Models face +z, stand on y = 0 and are roughly 2.4 units tall. */
import * as T from './vendor/three.js';

const TAU = Math.PI * 2;
const GOLD = '#f5c044', CREAM = '#fff6ec', PLUM = '#2b1240', PINK = '#e9557f';
const INKS = ['#e9557f', '#1fa59a', '#7b4ba0', '#f0572a', '#2f6fd0'];
const HAND = '"Sedgwick Ave Display", cursive';

export const std = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .55, metalness: 0 }, o));
export const brass = () => std('#f2b53a', { roughness: .24, metalness: .95 });
export const glow = (color, o) => new T.MeshBasicMaterial(Object.assign({ color }, o));

export function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const ball = (r, a = 24, b = 16) => new T.SphereGeometry(r, a, b);
const cyl = (a, b, h, s = 32) => new T.CylinderGeometry(a, b, h, s);

/* repeatable "random", so every visitor sees the same models */
export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
let dot;
export function dotTex() {
  return dot || (dot = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }));
}
export function halo(color, size, parent, x = 0, y = 0, z = 0, opacity = .6) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex(), color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending }));
  s.scale.setScalar(size); s.position.set(x, y, z); parent.add(s);
  return s;
}
export function points(list, size, parent) {
  const g = new T.BufferGeometry(), p = [], c = [], col = new T.Color();
  list.forEach((d) => { p.push(d[0], d[1], d[2]); col.set(d[3]); c.push(col.r, col.g, col.b); });
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.Points(g, new T.PointsMaterial({ size, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  parent.add(m);
  return m;
}
function extrude(shape, depth, bevel = .05) {
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -depth / 2);
  return g;
}
function starShape(r, inner, n = 5) {
  const s = new T.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = i / (n * 2) * TAU + Math.PI / 2, q = i % 2 ? inner : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return s;
}

/* ── an open yearbook, with a pen signing it ── */
function signatures() {
  const group = new T.Group(), book = new T.Group();
  book.position.set(0, 1.1, .1); book.rotation.x = -.62; group.add(book);
  const names = [['Stay cosmic!', 'xo Luna', 'never change', 'HAGS ♥', 'Jo + Max', 'best year ever'], ['call me!', 'Your #1 fan', 'love, Bea', 'so many notes', '2026!!', 'Remy ★']];
  [-1, 1].forEach((side, k) => {
    const tex = canvasTex(512, 640, (g, w, h) => {
      g.fillStyle = CREAM; g.fillRect(0, 0, w, h);
      const sh = g.createLinearGradient(side < 0 ? w : 0, 0, side < 0 ? w - 120 : 120, 0);
      sh.addColorStop(0, 'rgba(80,40,60,.38)'); sh.addColorStop(1, 'rgba(80,40,60,0)');
      g.fillStyle = sh; g.fillRect(0, 0, w, h);
      g.textAlign = 'center';
      names[k].forEach((n, i) => {
        g.save(); g.translate(w * (.5 + (i % 2 ? .07 : -.07)), 85 + i * 98); g.rotate((i % 3 - 1) * .11);
        g.font = `${70 - (i % 2) * 8}px ${HAND}`; g.fillStyle = INKS[(i + k * 2) % 5]; g.fillText(n, 0, 0, 400); g.restore();
      });
    });
    /* a page block that curves up from the spine */
    const page = new T.PlaneGeometry(1.5, 1.9, 16, 1), p = page.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) * side + .75) / 1.5; p.setZ(i, .1 + Math.sin(Math.pow(u, .6) * Math.PI) * .17); }
    page.computeVertexNormals();
    mesh(page, std('#fff', { map: tex, roughness: .8, side: T.DoubleSide }), book, side * .75, 0, 0);
    mesh(box(1.48, 1.86, .1), std('#eadccb', { roughness: .9 }), book, side * .75, 0, .05);
    mesh(box(1.62, 2.06, .06), std('#7a1f5c', { roughness: .4 }), book, side * .81, 0, -.03);
    [-1, 1].forEach((y) => mesh(box(.22, .22, .08), brass(), book, side * 1.53, y * .94, -.03));
  });
  mesh(cyl(.09, .09, 2.06, 16), std('#5b1444'), book, 0, 0, -.03);
  const pen = new T.Group(); book.add(pen);
  mesh(cyl(.06, .06, .95, 16), std(PINK, { roughness: .25 }), pen, 0, .72);
  mesh(cyl(.06, .012, .24, 16), brass(), pen, 0, .12);
  mesh(cyl(.066, .066, .07, 16), brass(), pen, 0, .3);
  return { group, tick(t) {
    const s = t * 1.7 % TAU;
    pen.position.set(.72 + Math.sin(s) * .42, -.52 + Math.sin(s * 5) * .05, .3);
    pen.rotation.set(.75, 0, -.45 + Math.sin(s * 5) * .06);
  } };
}

/* ── graduation cap over two polaroids ── */
function senior() {
  const group = new T.Group();
  const polaroid = (sky, hill, sun, x, r, z) => {
    const g = new T.Group(); g.position.set(x, .92, z); g.rotation.z = r; g.rotation.x = -.12; group.add(g);
    const tex = canvasTex(320, 384, (c, w, h) => {
      c.fillStyle = '#fffaf2'; c.fillRect(0, 0, w, h);
      c.save(); c.beginPath(); c.rect(22, 22, w - 44, 270); c.clip();
      c.fillStyle = sky; c.fillRect(0, 0, w, h);
      c.fillStyle = sun; c.beginPath(); c.arc(w * .7, 95, 38, 0, TAU); c.fill();
      c.fillStyle = hill; c.beginPath(); c.arc(w * .2, 330, 130, 0, TAU); c.arc(w * .85, 340, 120, 0, TAU); c.fill();
      c.fillStyle = PLUM; c.beginPath(); c.arc(w * .46, 170, 44, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(w * .46, 300, 84, 84, 0, 0, TAU); c.fill(); c.restore();
      c.fillStyle = '#7b2e63'; c.font = `44px ${HAND}`; c.textAlign = 'center'; c.fillText('Class of 2026', w / 2, 348);
    });
    const side = std('#fffaf2');
    mesh(box(1.35, 1.62, .05), [side, side, side, side, std('#fff', { map: tex, roughness: .4 }), side], g);
  };
  polaroid('#5fd0c4', '#1f7d78', '#fff1a8', -.62, .17, -.12);
  polaroid('#ff9b7a', '#c03d6b', '#ffe07a', .6, -.13, .1);
  const cap = new T.Group(); cap.position.set(0, 1.98, .28); cap.rotation.set(.42, .5, .06); group.add(cap);
  const cloth = std('#4a2478', { roughness: .65 });
  mesh(cyl(.52, .58, .4, 32), cloth, cap, 0, -.18);
  mesh(box(1.6, .07, 1.6), cloth, cap, 0, .06);
  mesh(box(1.64, .025, 1.64), brass(), cap, 0, .02);
  mesh(cyl(.08, .08, .06, 16), brass(), cap, 0, .12);
  const cord = mesh(box(.035, .025, .82), std(GOLD), cap, .4, .115, .4); cord.rotation.y = Math.PI / 4;
  const tassel = new T.Group(); tassel.position.set(.72, .1, .72); cap.add(tassel);
  mesh(cyl(.018, .018, .4, 8), std(GOLD), tassel, 0, -.2);
  mesh(ball(.07), brass(), tassel, 0, -.42);
  mesh(cyl(.05, .13, .4, 14), std(GOLD, { roughness: .8 }), tassel, 0, -.64);
  return { group, tick(t) { tassel.rotation.z = Math.sin(t * 2.1) * .22; tassel.rotation.x = Math.cos(t * 1.7) * .16 - .3; cap.position.y = 1.98 + Math.sin(t * 1.4) * .05; } };
}

/* ── a spiral galaxy ── */
function galaxy() {
  const group = new T.Group(), tilt = new T.Group(), disc = new T.Group(), r = rng(7), list = [];
  tilt.position.y = 1.35; tilt.rotation.set(.62, 0, -.3); group.add(tilt); tilt.add(disc);
  const cols = ['#ffffff', '#ffd9a0', '#ff8fd0', '#b79cff', '#7fc8ff'];
  for (let i = 0; i < 3600; i++) {
    const q = Math.pow(r(), .7), arm = i % 3 * TAU / 3, a = arm + q * 4.6 + (r() - .5) * (.9 - q * .4), rad = .1 + q * 1.45;
    list.push([Math.cos(a) * rad, (r() - .5) * .3 * (1 - q) * (1 - q) + (r() - .5) * .04, Math.sin(a) * rad, cols[Math.min(4, Math.floor(q * 4.2 + r() * 1.2))]]);
  }
  points(list, .062, disc);
  halo('#ffd2a0', 1.5, tilt, 0, 0, 0, .85); halo('#c06bff', 3.6, tilt, 0, 0, 0, .28);
  const words = [['magick', 1.0, 0], ['dream', 1.15, 1.7], ['coffee', .85, 3.2], ['light', 1.25, 4.6]].map(([w, rad, a]) => {
    const tex = canvasTex(256, 96, (g) => { g.font = `64px ${HAND}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = '#ff8fd0'; g.shadowBlur = 14; g.fillText(w, 128, 66); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(.78, .29, 1); s.position.set(Math.cos(a) * rad, .2, Math.sin(a) * rad); disc.add(s);
    return s;
  });
  return { group, tick(t) { disc.rotation.y = -t * .22; words.forEach((s, i) => { s.position.y = .2 + Math.sin(t + i) * .05; }); } };
}

/* ── a butterfly with words for wings ── */
function butterfly() {
  const group = new T.Group(), fly = new T.Group(); fly.position.set(0, 1.4, .1); fly.rotation.x = -.18; group.add(fly);
  const shape = new T.Shape();
  shape.moveTo(0, .12); shape.bezierCurveTo(.25, 1.0, 1.15, 1.35, 1.4, .98); shape.bezierCurveTo(1.55, .6, 1.2, .1, .72, -.06);
  shape.bezierCurveTo(1.2, -.2, 1.22, -.75, .9, -.98); shape.bezierCurveTo(.55, -1.2, .15, -.65, 0, -.18);
  const geo = new T.ShapeGeometry(shape, 24), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.6, (p.getY(i) + 1.25) / 2.6);
  const tex = canvasTex(640, 1024, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#5fe8d0'); bg.addColorStop(.4, '#3f7be0'); bg.addColorStop(.72, '#a04fd8'); bg.addColorStop(1, '#ff6fb5');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const r = rng(31), words = ['wonder', 'light', 'home', 'coffee', 'bloom', 'story', 'moon', 'write', 'magick', 'soft', 'dream', 'rain'];
    g.textAlign = 'center';
    for (let i = 0; i < 64; i++) {
      g.save(); g.translate(r() * w, (i + .5) / 64 * h); g.rotate((r() - .5) * .9);
      g.font = `${30 + r() * 52}px ${HAND}`; g.fillStyle = i % 4 ? 'rgba(255,255,255,.92)' : '#2b1240'; g.fillText(words[i % 12], 0, 0); g.restore();
    }
  });
  const mat = std('#fff', { map: tex, side: T.DoubleSide, roughness: .35, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35 });
  const edgeGeo = new T.TubeGeometry(new T.CatmullRomCurve3(shape.getSpacedPoints(70).map((v) => new T.Vector3(v.x, v.y, 0)), true), 140, .025, 6, true);
  /* the left wing is mirrored, so its picture is flipped back to keep the words readable */
  const geoL = geo.clone(), uvL = geoL.attributes.uv; for (let i = 0; i < uvL.count; i++) uvL.setX(i, 1 - uvL.getX(i));
  const wings = [1, -1].map((s) => {
    const w = new T.Group(); w.scale.x = s; fly.add(w); mesh(s > 0 ? geo : geoL, mat, w); mesh(edgeGeo, std('#24103c', { roughness: .4, side: T.DoubleSide }), w); return w;
  });
  const dark = std('#2b1240', { roughness: .35 });
  mesh(new T.CapsuleGeometry(.085, .8, 6, 14), dark, fly, 0, -.05, .03); mesh(ball(.13), dark, fly, 0, .5, .04);
  [1, -1].forEach((s) => {
    const c = new T.QuadraticBezierCurve3(new T.Vector3(0, .58, .05), new T.Vector3(s * .1, .95, .1), new T.Vector3(s * .38, 1.12, .12));
    mesh(new T.TubeGeometry(c, 16, .016, 6), dark, fly); mesh(ball(.045), brass(), fly, s * .38, 1.12, .12);
  });
  return { group, tick(t) { const a = .28 + Math.sin(t * 3.2) * .42; wings[0].rotation.y = -a; wings[1].rotation.y = a; fly.position.y = 1.4 + Math.sin(t * 3.2 + 1) * .07; } };
}

/* ── a constellation in a snow globe ── */
function constellation() {
  const group = new T.Group();
  mesh(cyl(.72, .95, .4, 40), std('#4a2478', { roughness: .35 }), group, 0, .2);
  mesh(new T.TorusGeometry(.74, .06, 12, 48).rotateX(Math.PI / 2), brass(), group, 0, .41);
  mesh(new T.TorusGeometry(.95, .05, 12, 48).rotateX(Math.PI / 2), brass(), group, 0, .05);
  const c = new T.Group(); c.position.y = 1.4; group.add(c);
  mesh(ball(1.06, 40, 28), std('#12103a', { side: T.BackSide, roughness: 1, emissive: '#1b1a5a', emissiveIntensity: .7 }), c);
  mesh(ball(1.1, 40, 28), new T.MeshPhysicalMaterial({ color: '#cfe6ff', transparent: true, opacity: .16, roughness: .03, metalness: .1, clearcoat: 1, depthWrite: false }), c).renderOrder = 3;
  const sky = new T.Group(); c.add(sky);
  const P = [[-.72, -.3, .1], [-.42, .16, -.2], [-.08, -.08, .22], [.2, .42, -.1], [.6, .56, .12], [.12, -.52, .1], [.58, -.36, -.15], [-.3, .66, .05]].map((v) => new T.Vector3(...v));
  [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [1, 7]].forEach(([a, b]) => mesh(new T.TubeGeometry(new T.LineCurve3(P[a], P[b]), 1, .011, 6), glow('#cdb8ff'), sky));
  const stars = P.map((v, i) => { mesh(ball(.045 + (i % 3) * .015, 12, 8), glow('#fff8dc'), sky, v.x, v.y, v.z); return halo(i % 2 ? '#8fc7ff' : '#ffd98a', .5, sky, v.x, v.y, v.z, .8); });
  const r = rng(11), dust = [];
  for (let i = 0; i < 160; i++) { const a = r() * TAU, z = r() * 2 - 1, q = Math.cbrt(r()) * .98, s = Math.sqrt(1 - z * z); dust.push([Math.cos(a) * s * q, z * q, Math.sin(a) * s * q, '#b9c8ff']); }
  points(dust, .05, sky);
  return { group, tick(t) { sky.rotation.y = Math.sin(t * .35) * .7; stars.forEach((s, i) => { s.material.opacity = .55 + Math.sin(t * 2 + i * 1.9) * .35; }); } };
}

/* ── a clock inside turning brass rings; its hands run backwards ── */
function time() {
  const group = new T.Group(), b = brass(), c = new T.Group();
  mesh(cyl(.55, .75, .16, 40), b, group, 0, .08); mesh(cyl(.09, .16, .4, 20), b, group, 0, .3);
  c.position.y = 1.55; group.add(c);
  const tex = canvasTex(512, 512, (g) => {
    g.translate(256, 256); g.fillStyle = CREAM; g.beginPath(); g.arc(0, 0, 256, 0, TAU); g.fill();
    g.strokeStyle = '#1fa59a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.stroke();
    g.fillStyle = PLUM; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 50px Georgia, serif';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { const a = i / 12 * TAU; g.save(); g.rotate(a); g.fillText(n, 0, -200); g.restore(); });
  });
  const face = std('#fff', { map: tex, roughness: .5 });
  mesh(cyl(.72, .72, .16, 48).rotateX(Math.PI / 2), b, c);
  [0, Math.PI].forEach((y) => { const f = mesh(new T.CircleGeometry(.65, 48), face, c, 0, 0, y ? -.085 : .085); f.rotation.y = y; });
  const hand = (len, w, col) => { const h = new T.Group(); h.position.z = .11; c.add(h); mesh(box(w, len, .02), std(col, { roughness: .4 }), h, 0, len / 2 - .06); return h; };
  const hr = hand(.4, .06, PLUM), mn = hand(.58, .04, PINK);
  mesh(ball(.05), b, c, 0, 0, .12);
  const rings = [1.0, 1.14, 1.28].map((r, i) => {
    const g = new T.Group(); c.add(g); mesh(new T.TorusGeometry(r, .035, 12, 90), b, g);
    mesh(ball(.085), std(['#5fe8d0', '#ff6fb5', '#b79cff'][i], { roughness: .2, emissive: ['#1fa59a', '#e9557f', '#7b4ba0'][i], emissiveIntensity: .8 }), g, r, 0, 0);
    return g;
  });
  return { group, tick(t) {
    mn.rotation.z = t * 1.6; hr.rotation.z = t * 1.6 / 12 + 1;
    rings[0].rotation.set(t * .5, t * .3, 0); rings[1].rotation.set(1.1, t * .42, t * .2); rings[2].rotation.set(t * .25, 1, t * .36);
  } };
}

/* ── a retro TV that flips through the eras ── */
function retro() {
  const group = new T.Group(), wood = std('#c8502a', { roughness: .45 });
  const body = new T.Shape(), w = 1.08, h = .78, q = .22;
  body.moveTo(-w + q, -h); body.lineTo(w - q, -h); body.quadraticCurveTo(w, -h, w, -h + q); body.lineTo(w, h - q); body.quadraticCurveTo(w, h, w - q, h);
  body.lineTo(-w + q, h); body.quadraticCurveTo(-w, h, -w, h - q); body.lineTo(-w, -h + q); body.quadraticCurveTo(-w, -h, -w + q, -h);
  mesh(extrude(body, .8), wood, group, 0, 1.16, 0);
  const inner = mesh(extrude(body, .06, .02), std('#ffe3b8', { roughness: .5 }), group, 0, 1.16, .46); inner.scale.set(.9, .87, 1);
  const eras = [
    (g) => { g.fillStyle = '#ff9d4a'; g.fillRect(0, 0, 320, 256); g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(230, 90, 40, 0, TAU); g.fill(); g.fillStyle = '#3d1c3f'; g.beginPath(); g.moveTo(20, 256); g.lineTo(110, 90); g.lineTo(140, 90); g.lineTo(230, 256); g.fill(); g.fillStyle = '#ff4d2e'; g.fillRect(112, 84, 26, 14); },
    (g) => { g.fillStyle = '#1b2f7a'; g.fillRect(0, 0, 320, 256); g.fillStyle = '#e8b04a'; g.beginPath(); g.moveTo(30, 230); g.lineTo(140, 60); g.lineTo(250, 230); g.fill(); g.fillStyle = '#b5782a'; g.beginPath(); g.moveTo(140, 60); g.lineTo(250, 230); g.lineTo(170, 230); g.fill(); g.fillStyle = '#ffd98a'; g.fillRect(0, 228, 320, 28); },
    (g) => { ['#f7b928', '#f0572a', '#e9557f', '#7b4ba0', '#1fa59a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(160, 256, 250 - i * 44, 0, TAU); g.fill(); }); },
    (g) => { g.fillStyle = '#0a8a88'; g.fillRect(0, 0, 320, 256); g.fillStyle = '#c9c9c9'; g.fillRect(50, 50, 220, 150); g.fillRect(0, 230, 320, 26); g.fillStyle = '#1a2a9a'; g.fillRect(56, 56, 208, 26); g.fillStyle = '#fff'; g.fillRect(56, 90, 208, 102); },
    (g) => { g.fillStyle = '#10081f'; g.fillRect(0, 0, 320, 256); g.fillStyle = '#7ef05a'; ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000'].forEach((r, y) => [...r].forEach((v, x) => { if (v === '1') g.fillRect(72 + x * 16, 60 + y * 16, 16, 16); })); }
  ].map((d) => canvasTex(320, 256, (g) => { d(g); g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < 256; y += 6) g.fillRect(0, y, 320, 2); }));
  const screen = mesh(new T.PlaneGeometry(1.24, 1.0, 12, 10), glow('#fff', { map: eras[0] }), group, -.22, 1.16, .52), p = screen.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, .1 - (p.getX(i) ** 2) * .16 - (p.getY(i) ** 2) * .2);
  const knobs = [.42, .06].map((y) => { const k = mesh(cyl(.13, .13, .1, 20).rotateX(Math.PI / 2), brass(), group, .72, 1.16 + y, .56); mesh(box(.03, .2, .03), std(PLUM), k, 0, 0, .06); return k; });
  for (let i = 0; i < 4; i++) mesh(box(.3, .03, .03), std(PLUM), group, .72, .9 - i * .08, .52);
  [[-.35, .5], [.35, -.5]].forEach(([x, r]) => { const a = new T.Group(); a.position.set(x * .25, 1.94, 0); a.rotation.z = r; group.add(a); mesh(cyl(.02, .025, .8, 8), brass(), a, 0, .4); mesh(ball(.06), std(PINK), a, 0, .82); });
  mesh(ball(.16, 20, 10), std(PLUM), group, 0, 1.96);
  [-.7, .7].forEach((x) => [-.25, .25].forEach((z) => mesh(cyl(.07, .04, .36, 12), brass(), group, x, .18, z)));
  let shown = 0;
  return { group, tick(t) { const n = Math.floor(t / 1.8) % eras.length; if (n !== shown) { shown = n; screen.material.map = eras[n]; } knobs[0].rotation.z += (-n * 1.2 - knobs[0].rotation.z) * .15; } };
}

/* ── a school locker: the door swings open on photos, books and stickers ── */
function locker() {
  const group = new T.Group(), b = brass(), teal = std('#25b3a6', { roughness: .4 }), deep = std('#14776f', { roughness: .6, side: T.DoubleSide }), W = 1.36, H = 2.4, D = .8;
  /* the cabinet: a back, two sides, a top, a bottom and a shelf */
  mesh(box(W, H, .06), deep, group, 0, H / 2 + .08, -D / 2);
  [-1, 1].forEach((s) => mesh(box(.07, H, D), teal, group, s * (W / 2 - .035), H / 2 + .08));
  [.115, H + .045].forEach((y) => mesh(box(W, .07, D), teal, group, 0, y)); mesh(box(W - .14, .05, D - .08), teal, group, 0, 1.72);
  [-1, 1].forEach((x) => [-1, 1].forEach((z) => mesh(cyl(.06, .05, .1, 12), b, group, x * .54, .05, z * .3)));
  /* framed friends on the shelf, photos on the back wall, books on the floor */
  const face = (sky, coat, hair) => canvasTex(128, 128, (g) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, 128, 128); g.fillStyle = sky; g.fillRect(10, 10, 108, 108); g.save(); g.beginPath(); g.rect(10, 10, 108, 108); g.clip(); g.fillStyle = coat; g.beginPath(); g.ellipse(64, 126, 42, 34, 0, 0, TAU); g.fill(); g.fillStyle = hair; g.beginPath(); g.arc(64, 60, 29, 0, TAU); g.fill(); g.fillStyle = '#ffd9b8'; g.beginPath(); g.arc(64, 66, 22, 0, TAU); g.fill(); g.restore(); });
  const photo = (tex, size, x, y, z, turn, to = group) => { const m = mesh(box(size, size, .03), std('#fff', { map: tex, roughness: .5 }), to, x, y, z); m.rotation.z = turn; return m; };
  const pals = [face('#ffd166', '#e9557f', '#4a2478'), face('#8fd8ff', '#7b4ba0', '#c2542c'), face('#ff9fc6', '#1fa59a', PLUM), face('#c9b0ff', '#f0572a', '#7f5944')];
  photo(pals[0], .46, -.32, 1.99, .1, 0); photo(pals[1], .46, .3, 1.99, .1, 0);
  photo(pals[2], .52, -.26, 1.33, -.32, .12); photo(pals[3], .5, .3, 1.2, -.32, -.1);
  [['#e9557f', .62], ['#f5c044', .72], ['#7b4ba0', .56], ['#f0572a', .66], ['#2f6fd0', .6]].forEach(([c, h, ], i) => { const k = mesh(box(.15, h, .5), std(c), group, -.46 + i * .175, .15 + h / 2, .02); if (i === 4) { k.rotation.z = -.16; k.position.x += .07; } });
  /* the door, hung on its left edge, with vents, a dial and stickers outside and a mirror and notes inside */
  const door = new T.Group(); door.position.set(-W / 2, H / 2 + .08, D / 2 + .03); group.add(door);
  mesh(box(W, H, .06), teal, door, W / 2);
  [0, 1, 2].forEach((i) => mesh(box(.62, .045, .03), deep, door, W / 2, .98 - i * .11, .035));
  mesh(cyl(.13, .13, .07, 28).rotateX(Math.PI / 2), std(PLUM, { roughness: .3 }), door, W - .22, .08, .06); mesh(cyl(.06, .06, .1, 20).rotateX(Math.PI / 2), b, door, W - .22, .08, .08); mesh(box(.07, .34, .08), b, door, W - .22, -.3, .06);
  mesh(extrude(starShape(.24, .11), .03, .02), std('#ffd84d'), door, .4, .3, .06).rotation.z = .2; mesh(extrude(heart(.24), .03, .02), std('#ff6fae'), door, .5, -.5, .06).rotation.z = -.2;
  mesh(box(.5, .66, .02), std('#dff3ff', { roughness: .05, metalness: .9 }), door, W / 2, .5, -.045); mesh(box(.58, .74, .015), b, door, W / 2, .5, -.036);
  [['#ffd84d', .42, -.3, .1], ['#ff8fc0', .86, -.36, -.12], ['#a6dcf0', .62, -.8, .05]].forEach(([c, x, y, r]) => { mesh(box(.34, .34, .015), std(c), door, x, y, -.04).rotation.z = r; });
  halo('#ffd98a', 1.5, group, 0, 1.4, .1, .35);
  return { group, tick(t) { door.rotation.y = -2.25 + Math.sin(t * .8) * .3; } };
}
function heart(r) {
  const s = new T.Shape();
  s.moveTo(0, -r * 1.05); s.bezierCurveTo(-r * .5, -r * .55, -r * 1.15, -r * .1, -r * 1.05, r * .42); s.bezierCurveTo(-r * .95, r * .98, -r * .2, r * 1.02, 0, r * .48);
  s.bezierCurveTo(r * .2, r * 1.02, r * .95, r * .98, r * 1.05, r * .42); s.bezierCurveTo(r * 1.15, -r * .1, r * .5, -r * .55, 0, -r * 1.05);
  return s;
}

/* ── best friends necklace: two halves of a gold heart that keep finding each other ── */
function necklace() {
  const group = new T.Group(), b = brass(), gold = std('#ffc94d', { roughness: .3, metalness: .6 });
  /* a velvet stand with an arm for the two chains */
  mesh(cyl(.78, .9, .16, 40), std('#7b2e63', { roughness: .9 }), group, 0, .08); mesh(new T.TorusGeometry(.84, .035, 10, 48).rotateX(Math.PI / 2), b, group, 0, .15);
  mesh(cyl(.05, .05, 2.42, 14), b, group, 0, 1.3, -.42); mesh(cyl(.045, .045, 1.5, 14).rotateZ(Math.PI / 2), b, group, 0, 2.5, -.42); [-.75, .75].forEach((x) => mesh(ball(.08), b, group, x, 2.5, -.42));
  /* the break runs down the middle in a zigzag, the same line on both halves */
  const Z = [[0, .432], [.13, .22], [-.13, 0], [.13, -.24], [-.1, -.5], [0, -.945]];
  const half = (s, words) => {
    const g = new T.Group(), k = .9, shape = new T.Shape(); shape.moveTo(...Z[0]);
    shape.bezierCurveTo(s * k * .2, k * 1.02, s * k * .95, k * .98, s * k * 1.05, k * .42); shape.bezierCurveTo(s * k * 1.15, -k * .1, s * k * .5, -k * .55, 0, -k * 1.05);
    for (let i = 4; i > 0; i--) shape.lineTo(...Z[i]); shape.closePath();
    mesh(extrude(shape, .12, .025), gold, g);
    const label = canvasTex(256, 256, (c) => { c.fillStyle = '#6b1240'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `118px ${HAND}`; words.forEach((w, i) => c.fillText(w, 128, 74 + i * 108, 236)); });
    mesh(new T.PlaneGeometry(.72, .72), std('#fff', { map: label, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -1 }), g, s * .47, .1, .1);
    mesh(new T.TorusGeometry(.08, .025, 8, 20), b, g, s * .46, .92);
    /* its chain, a string of little links up to the arm */
    for (let i = 0; i < 9; i++) mesh(new T.TorusGeometry(.04, .013, 6, 12), b, g, s * .46, 1.03 + i * .075).rotation.y = i % 2 ? Math.PI / 2 : 0;
    const swing = new T.Group(); swing.position.set(0, 2.5, -.12); g.position.y = -1.32; swing.add(g); group.add(swing); return swing;
  };
  mesh(cyl(.035, .035, .34, 10).rotateX(Math.PI / 2), b, group, -.46, 2.5, -.27); mesh(cyl(.035, .035, .34, 10).rotateX(Math.PI / 2), b, group, .46, 2.5, -.27);
  const mine = half(-1, ['BE', 'FRI']), yours = half(1, ['ST', 'ENDS']), spark = halo('#ffb3d9', 3, group, 0, 1.2, -.3, .4);
  return { group, tick(t) { const k = Math.pow(.5 + .5 * Math.sin(t * .9), 1.6), a = k * .24; mine.rotation.z = -a; yours.rotation.z = a; mine.position.x = -.02 - k * .05; yours.position.x = .02 + k * .05; mine.rotation.y = yours.rotation.y = Math.sin(t * .7) * .08; spark.material.opacity = .1 + (1 - k) * .45; } };
}

/* ── a chunky rainbow arrow with a star trail ── */
function cursor() {
  const group = new T.Group(), s = new T.Shape();
  [[0, 0], [0, -1.75], [.41, -1.36], [.68, -1.98], [.96, -1.86], [.69, -1.25], [1.24, -1.22]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p[0], p[1])); s.closePath();
  const geo = extrude(s, .3, .07), p = geo.attributes.position, c = [], col = new T.Color(), stops = ['#ff4f7d', '#ff9a3d', '#ffe04d', '#4fe0a8', '#4fb4ff', '#a86bff'].map((x) => new T.Color(x));
  for (let i = 0; i < p.count; i++) { const k = Math.min(4.999, Math.max(0, (p.getX(i) * .45 - p.getY(i)) / 2.35 * 5)), a = Math.floor(k); col.copy(stops[a]).lerp(stops[a + 1], k - a); c.push(col.r, col.g, col.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const arrow = new T.Group(); group.add(arrow);
  mesh(geo, std('#fff', { vertexColors: true, roughness: .5, envMapIntensity: .5 }), arrow, -.5, 1);
  const back = mesh(extrude(s, .16, .13), std('#fff'), arrow, -.5, 1, -.12); back.renderOrder = 0;
  const starG = extrude(starShape(.2, .09), .05, .02), stars = ['#ffd84d', '#ff8fc0', '#7ee8d0', '#b79cff', '#ffd84d', '#6fdcff'].map((x) => mesh(starG, std(x, { emissive: x, emissiveIntensity: .45, roughness: .3 }), group));
  return { group, tick(t) {
    const cl = Math.max(0, 1 - Math.abs((t % 2.6) - .25) * 6);
    arrow.position.set(Math.sin(t * .9) * .12, 1.36 + Math.sin(t * 1.3) * .08, .1); arrow.rotation.set(0, Math.sin(t * .8) * .4, .12); arrow.scale.setScalar(1 - cl * .09);
    stars.forEach((m, i) => { const a = t * .7 + i * TAU / 6; m.position.set(Math.cos(a) * 1.25, 1.35 + Math.sin(a * 2 + i) * .5, Math.sin(a) * .7); m.rotation.set(0, a * 2, a); m.scale.setScalar(.75 + Math.sin(t * 3 + i * 2) * .25); });
  } };
}

/* ── a galaxy-glazed bonbon in a gold paper cup ── */
function chocolate() {
  const group = new T.Group(), b = brass(), n = 36, pts = [], idx = [];
  for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, f = i % 2 ? .055 : -.055; pts.push(Math.cos(a) * (.74 + f * .6), 0, Math.sin(a) * (.74 + f * .6), Math.cos(a) * (1.12 + f), .62, Math.sin(a) * (1.12 + f)); if (i < n * 2) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const cup = new T.BufferGeometry(); cup.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); cup.setIndex(idx); cup.computeVertexNormals(); b.side = T.DoubleSide;
  mesh(cup, b, group);
  const glaze = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#2a0f1c'; g.fillRect(0, 0, w, h); const r = rng(19);
    ['#5a1f8a', '#c23a86', '#2456b8', '#7a2fae', '#e0643a', '#1f8f9a'].forEach((c) => { for (let i = 0; i < 5; i++) { const x = r() * w, y = r() * h * .75, q = 60 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, c + 'cc'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
    for (let i = 0; i < 500; i++) { g.fillStyle = i % 5 ? '#fff' : '#ffd98a'; g.globalAlpha = .4 + r() * .6; g.beginPath(); g.arc(r() * w, r() * h, r() * 2.2 + .4, 0, TAU); g.fill(); }
  });
  const dome = mesh(new T.SphereGeometry(.98, 48, 28, 0, TAU, 0, Math.PI * .56), new T.MeshPhysicalMaterial({ map: glaze, roughness: .16, clearcoat: 1, clearcoatRoughness: .06 }), group, 0, .55); dome.scale.y = 1.08;
  const spiral = []; for (let i = 0; i <= 120; i++) { const k = i / 120, a = k * TAU * 3.2, ph = .12 + k * 1.15; spiral.push(new T.Vector3(Math.cos(a) * Math.sin(ph) * 1.0, .55 + Math.cos(ph) * 1.08, Math.sin(a) * Math.sin(ph) * 1.0)); }
  const drizzle = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spiral), 240, .028, 8), brass(), group);
  const star = mesh(extrude(starShape(.26, .12), .08, .03), brass(), group, 0, 1.95);
  const orbit = new T.Group(); orbit.position.y = 1.15; orbit.rotation.z = .3; group.add(orbit);
  mesh(new T.TorusGeometry(1.36, .012, 6, 100).rotateX(Math.PI / 2), glow('#ffb8e0', { transparent: true, opacity: .7 }), orbit);
  const moons = [['#6b2f1a', .13], ['#ffe9cf', .1], ['#ff8fc0', .11]].map(([c, r]) => mesh(ball(r), std(c, { roughness: .2 }), orbit));
  return { group, tick(t) { dome.rotation.y = drizzle.rotation.y = t * .25; star.rotation.y = Math.sin(t) * .8; star.position.y = 1.95 + Math.sin(t * 1.6) * .05; moons.forEach((m, i) => { const a = t * .7 + i * TAU / 3; m.position.set(Math.cos(a) * 1.36, 0, Math.sin(a) * 1.36); }); } };
}

/* ── the community Christmas tree ── */
function tree() {
  const group = new T.Group(); mesh(cyl(.13, .17, .4, 14), std('#7a4630'), group, 0, .2);
  const tiers = [[1.05, 1.0, .75], [.84, .9, 1.25], [.6, .8, 1.75]];
  tiers.forEach(([r, h, y], i) => {
    const g = new T.ConeGeometry(r, h, 40, 3), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)), q = Math.hypot(p.getX(k), p.getZ(k)), f = 1 + Math.sin(a * 10 + i) * .07 * (q / r); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); if (q > r * .9) p.setY(k, p.getY(k) + Math.sin(a * 10 + i) * .05); }
    g.computeVertexNormals(); mesh(g, std(['#14694c', '#1a7a58', '#219069'][i], { roughness: .75 }), group, 0, y, 0);
  });
  const cols = ['#ff5c7a', '#ffd84d', '#6fdcff', '#b79cff', '#ff9d4a', '#ffffff'], bg = ball(.085, 14, 10), lights = [];
  for (let i = 0; i < 34; i++) {
    const [r, h, y] = tiers[i % 3], k = .25 + (i * .37 % .72), a = i * 2.4, q = r * k + .03;
    mesh(bg, std(cols[i % 6], { roughness: .15, metalness: .35, emissive: cols[i % 6], emissiveIntensity: .35 }), group, Math.cos(a) * q, y + h / 2 - h * k, Math.sin(a) * q);
    if (i % 3 === 0) lights.push(halo(cols[i % 6], .55, group, Math.cos(a) * (q + .06), y + h / 2 - h * k, Math.sin(a) * (q + .06), .7));
  }
  const top = mesh(extrude(starShape(.27, .12), .07, .03), std('#ffd84d', { emissive: '#ffb52e', emissiveIntensity: .8 }), group, 0, 2.33); halo('#ffd98a', 1.2, group, 0, 2.33, 0, .6);
  [['#e9557f', '#ffd84d', -.72, .55, .42], ['#1fa59a', '#fff6ec', .74, .5, .38], ['#7b4ba0', '#ff8fc0', .15, .95, .3]].forEach(([c, d, x, z, s]) => { const g = new T.Group(); g.position.set(x, s / 2, z); g.rotation.y = x; group.add(g); mesh(box(s, s, s), std(c), g); mesh(box(s * 1.03, s * 1.03, s * .2), std(d), g); mesh(box(s * .2, s * 1.03, s * 1.03), std(d), g); });
  return { group, tick(t) { top.rotation.y = Math.sin(t * .9) * .7; lights.forEach((l, i) => { l.material.opacity = .4 + Math.sin(t * 2.4 + i * 1.7) * .4; }); } };
}

/* ── the 13th ride: a cotton candy unicorn on a crescent moon. Fling the carousel hard to find it. ── */
export function unicorn() {
  const group = new T.Group(), g = new T.Group(); group.add(g); g.position.y = .35;
  const coat = std('#fffaff', { roughness: .32, emissive: '#ffd9f2', emissiveIntensity: .15 }), blush = std('#ffc7e0', { roughness: .5 }), gold = brass();
  const limb = (pts, r0, r1, mat = coat) => {
    const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), t = new T.TubeGeometry(c, 20, 1, 14), p = t.attributes.position, v = new T.Vector3();
    for (let i = 0; i <= 20; i++) { const mid = c.getPointAt(i / 20), r = r0 + (r1 - r0) * i / 20; for (let k = 0; k <= 14; k++) { const n = i * 15 + k; v.fromBufferAttribute(p, n).sub(mid).multiplyScalar(r).add(mid); p.setXYZ(n, v.x, v.y, v.z); } }
    t.computeVertexNormals(); mesh(t, mat, g); mesh(ball(r1, 14, 10), mat, g, ...pts[pts.length - 1]); return t;
  };
  /* body, chest, neck and head, facing right */
  const body = mesh(new T.CapsuleGeometry(.4, .75, 10, 24).rotateZ(Math.PI / 2 + .14), coat, g, 0, 1.3); body.scale.z = .88;
  mesh(ball(.43), coat, g, -.42, 1.25).scale.z = .92; mesh(ball(.41), coat, g, .42, 1.38).scale.z = .88;
  limb([[.5, 1.45, 0], [.78, 1.85, 0], [.86, 2.2, 0]], .33, .2);
  limb([[.82, 2.24, 0], [1.05, 2.16, 0], [1.27, 1.98, 0]], .22, .135); mesh(ball(.14), blush, g, 1.29, 1.96).scale.z = .9;
  [-1, 1].forEach((k) => {
    const ear = mesh(new T.ConeGeometry(.075, .24, 12), coat, g, .76, 2.5, k * .13); ear.rotation.x = k * .22;
    mesh(ball(.042, 12, 10), std('#2b1240', { roughness: .15 }), g, 1.0, 2.25, k * .19); mesh(ball(.014, 8, 6), glow('#fff'), g, 1.02, 2.27, k * .23);
    mesh(ball(.06, 12, 8), glow('#ffa6cc', { transparent: true, opacity: .75 }), g, 1.09, 2.13, k * .165).scale.z = .35;
    /* legs caught mid gallop, with gold hooves */
    [[[.5, 1.2], [.92, 1.12], [.98, .72]], [[-.5, 1.1], [-.82, .78], [-1.12, .52]]].forEach((leg, n) => {
      const d = k > 0 ? 0 : (n ? .26 : -.24), pts = leg.map(([x, y], i) => [x + d * i / 2, y, k * .2]); limb(pts, .17, .085);
      const e = pts[2]; mesh(cyl(.09, .115, .13, 16), gold, g, e[0], e[1] - .08, e[2]).rotation.z = n ? -.7 : .1;
    });
  });
  /* a twisted gold horn */
  const horn = new T.Group(); horn.position.set(.93, 2.42, 0); horn.rotation.z = -.42; g.add(horn);
  const hornGold = std('#ffd35a', { roughness: .2, metalness: .7, emissive: '#ff9d2e', emissiveIntensity: .35 }); mesh(new T.ConeGeometry(.085, .72, 20), hornGold, horn, 0, .34);
  const twist = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = k * TAU * 4, q = .088 * (1 - k); twist.push(new T.Vector3(Math.cos(a) * q, k * .7 - .02, Math.sin(a) * q)); } mesh(new T.TubeGeometry(new T.CatmullRomCurve3(twist), 90, .014, 6), hornGold, horn);
  const shine = halo('#fff0b0', 1.1, horn, 0, .72, 0, .8);
  /* mane and tail of cotton candy */
  const candy = ['#a6dcf0', '#ffb0d2', '#fdf0a0', '#d9b8ff'].map((c) => std(c, { roughness: 1, emissive: c, emissiveIntensity: .2 })), tail = new T.Group(); tail.position.set(-.8, 1.4, 0); g.add(tail);
  for (let i = 0; i < 16; i++) { const k = i / 15; mesh(ball(.17 + Math.sin(k * Math.PI) * .07, 16, 12), candy[i % 4], g, .86 - k * .62 - Math.sin(k * Math.PI) * .1, 2.56 - k * .92, (i % 3 - 1) * .13); }
  mesh(ball(.13, 14, 10), candy[1], g, .97, 2.46, .06); mesh(ball(.11, 14, 10), candy[0], g, 1.02, 2.42, -.07);
  for (let i = 0; i < 13; i++) { const k = i / 12; mesh(ball(.12 + Math.sin(k * Math.PI) * .15, 16, 12), candy[i % 4], tail, -k * .72, .12 + Math.sin(k * 2.6) * .22 - k * k * .75, (i % 3 - 1) * .1 * (1 + k)); }
  /* saddle, and the pole every carousel horse needs */
  const seat = mesh(new T.TorusGeometry(.415, .12, 12, 36, Math.PI * 1.25).rotateY(Math.PI / 2), std('#ff1fa8', { roughness: .4 }), g, -.02, 1.32); seat.rotation.x = -Math.PI * .125;
  mesh(cyl(.05, .05, 4.6, 14), gold, g, -.02, 2.0);
  /* the crescent moon it rides on */
  const moon = new T.Shape(); moon.absarc(0, 0, 1.75, Math.PI * 1.08, Math.PI * 1.92, false); moon.quadraticCurveTo(0, -1.95, Math.cos(Math.PI * 1.08) * 1.75, Math.sin(Math.PI * 1.08) * 1.75);
  mesh(extrude(moon, .35, .08), std('#ffe9a3', { roughness: .35, emissive: '#ffb52e', emissiveIntensity: .45 }), group, 0, 1.62);
  halo('#ff8fd8', 6.5, group, 0, 1.6, -.7, .28);
  const dust = points(Array.from({ length: 60 }, (_, i) => { const a = i * 2.4, q = 1.3 + (i % 7) * .13; return [Math.cos(a) * q, 1.4 + Math.sin(a) * q, (i % 5 - 2) * .22, ['#fff3c4', '#ff9fd6', '#9fe8ff'][i % 3]]; }), .22, group);
  return { group, tick(t) { g.rotation.z = Math.sin(t * 2.2) * .07; g.position.y = .35 + Math.sin(t * 2.2 + 1) * .07; tail.rotation.z = Math.sin(t * 2.2 + 2) * .16; dust.rotation.z = t * .15; shine.material.opacity = .6 + Math.sin(t * 5) * .3; } };
}

/* the painted name above a ride */
export function signTex(ride) {
  return canvasTex(768, 192, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#6a4634'); bg.addColorStop(1, '#4b3024'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = ride.color; g.lineWidth = 8; g.beginPath(); g.roundRect(26, 22, w - 52, h - 44, 60); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 104; const f = () => { g.font = `${s}px ${HAND}`; }; f();
    while (g.measureText(ride.sign).width > w - 130 && s > 40) { s -= 4; f(); }
    g.fillStyle = '#f47858'; g.fillText(ride.sign, w / 2 + 4, h / 2 + 8); g.fillStyle = '#fffafc'; g.fillText(ride.sign, w / 2, h / 2 + 4);
  });
}

export const MODELS = { signatures, senior, galaxy, butterfly, constellation, time, retro, locker, necklace, cursor, chocolate, tree };

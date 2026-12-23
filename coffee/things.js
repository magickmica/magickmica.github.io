/* THE TWO CUP CAFÉ · everything on the counter, drawn in code.
   Units: a cup is about 1 tall. The counter top is y = 0 and the machine's spout is over x = 0, z = 0. */
import * as T from '../carousel/vendor/three.js';

export const TAU = Math.PI * 2;
export const INK = '#2b0c2a', PINK = '#ff6fb5', CORAL = '#ff6b7d', BUTTER = '#ffce5c', AQUA = '#7ee8d0', LILAC = '#c9a2ff', CREAM = '#fff3e0';
const CANDY = [PINK, BUTTER, AQUA, LILAC, CORAL, '#ffffff'];
const HAND = '"Sedgwick Ave Display", "Caveat", cursive';

export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
export const std = (color, o) => new T.MeshStandardMaterial({ color, roughness: .55, ...o });
export const gloss = (color, o) => new T.MeshPhysicalMaterial({ color, roughness: .28, clearcoat: 1, clearcoatRoughness: .08, ...o });
const chrome = () => std('#f3eef6', { roughness: .13, metalness: 1 });
const gold = () => std('#f7c04a', { roughness: .22, metalness: 1 });
const glass = (o) => new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .2, roughness: .03, clearcoat: 1, side: T.DoubleSide, depthWrite: false, envMapIntensity: 2.2, ...o });

export function mesh(geo, mat, parent, x = 0, y = 0, z = 0, shade = true) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shade; m.receiveShadow = shade;
  if (parent) parent.add(m);
  return m;
}
export function tex(w, h, draw, wrap) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const v2 = (list) => list.map((p) => new T.Vector2(p[0], p[1]));
const lathe = (list, seg = 72) => new T.LatheGeometry(v2(list), seg, Math.PI, TAU);
const ball = (r, a = 24, b = 16) => new T.SphereGeometry(r, a, b);
const cyl = (a, b, h, s = 40) => new T.CylinderGeometry(a, b, h, s);
function rrect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
/* a box with soft edges, centred on its middle */
function rbox(w, h, d, r, bevel = .07) {
  const g = new T.ExtrudeGeometry(rrect(w - bevel * 2, h - bevel * 2, r), { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return g;
}
function star(r, q = .5, n = 5) {
  const s = new T.Shape();
  for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, k = i % 2 ? r * q : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
  s.closePath(); return s;
}
let soft;
export const softDot = () => soft || (soft = tex(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
}));
export function halo(color, size, parent, x, y, z, opacity) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: softDot(), color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending }));
  s.scale.setScalar(size); s.position.set(x, y, z); parent.add(s); return s;
}

/* ── the light everything shiny reflects ── */
export function makeEnv(renderer) {
  const s = new T.Scene(), box = new T.BoxGeometry(1, 1, 1);
  mesh(ball(20), new T.MeshBasicMaterial({ color: '#a5688f', side: T.BackSide }), s);
  const lamp = (c, k, x, y, z, w, h, d) => { const m = mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) }), s, x, y, z); m.scale.set(w, h, d); };
  lamp('#fff2dc', 9, -5, 11, 5, 8, .3, 5); lamp('#ff9ccf', 5, -13, 4, 2, .3, 8, 7); lamp('#8ff0ff', 4, 13, 5, 0, .3, 9, 6); lamp('#fff0dc', 3, 0, 6, 15, 14, 4, .3); lamp('#3a1130', 1, 0, -8, 0, 30, .3, 30);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

/* ── the room: counter, tiled wall, round window onto space, neon, a string of lights ── */
export function room(scene) {
  const r = rng(12), bits = {};
  const terrazzo = tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#f3dfe4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i++) {
      const x = r() * w, y = r() * h, s = 3 + r() * r() * 19, n = 5 + (r() * 3 | 0), a0 = r() * 6; g.fillStyle = ['#ff8fb5', '#f2b04c', '#6fcfbd', '#a884e0', '#6b2350', '#ffffff', '#e8a9bf'][r() * 7 | 0];
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.beginPath(); for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, q = s * (.6 + ((k * 37 + i) % 10) / 18); g.lineTo(x + ox + Math.cos(a) * q, y + oy + Math.sin(a) * q); } g.fill(); }
    }
  }, true);
  terrazzo.repeat.set(7, 3);
  const top = mesh(new T.PlaneGeometry(34, 14), std('#fff', { map: terrazzo, roughness: .3, envMapIntensity: .5 }), scene, 0, 0, 4.4); top.rotation.x = -Math.PI / 2; top.castShadow = false;

  /* scalloped tiles */
  const S = 128, tiles = tex(S * 2, S * 2, (g) => {
    g.fillStyle = '#3a0c33'; g.fillRect(0, 0, S * 2, S * 2);
    for (let row = 4; row >= -1; row--) for (let i = -1; i < 3; i++) {
      const x = i * S + (row & 1 ? S / 2 : 0) + S / 2, y = row * S / 2, q = g.createLinearGradient(0, y, 0, y + S / 2 + 10);
      q.addColorStop(0, '#6d1650'); q.addColorStop(1, '#a32a6b'); g.fillStyle = q; g.beginPath(); g.arc(x, y, S / 2 - 2, 0, TAU); g.fill();
      g.strokeStyle = '#f0a04f'; g.globalAlpha = .5; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1;
    }
  }, true);
  tiles.repeat.set(17, 7);
  const wall = mesh(new T.PlaneGeometry(34, 14), std('#fff', { map: tiles, roughness: .34, envMapIntensity: .55 }), scene, 0, 7, -2.6); wall.castShadow = false;
  const ledge = mesh(rbox(34, .3, .3, .05), gloss(AQUA), scene, 0, .15, -2.5);
  ledge.castShadow = false;

  /* the window */
  const sky = tex(768, 768, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#0d0633'); q.addColorStop(.5, '#4a1c94'); q.addColorStop(1, '#e0559b'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { const t = i / 46, x = t * w * 1.1, y = h * .82 - t * h * .62 + (r() - .5) * 190, s = 60 + r() * 130, c = g.createRadialGradient(x, y, 0, x, y, s); c.addColorStop(0, ['rgba(255,111,181,.22)', 'rgba(126,232,255,.16)', 'rgba(255,206,92,.13)'][i % 3]); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(x - s, y - s, s * 2, s * 2); }
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${.25 + r() * .75})`; g.beginPath(); g.arc(r() * w, r() * h, r() * r() * 2.8 + .5, 0, TAU); g.fill(); }
  });
  const win = new T.Group(); win.position.set(3.35, 3.3, -2.5); scene.add(win); bits.window = win;
  mesh(new T.CircleGeometry(1.45, 64), new T.MeshBasicMaterial({ map: sky }), win, 0, 0, 0, false);
  mesh(new T.TorusGeometry(1.5, .12, 20, 72), gold(), win, 0, 0, .06);
  const planet = new T.Group(); planet.position.set(-.35, .2, .12); planet.rotation.set(.35, 0, -.35); planet.scale.z = .18; win.add(planet); bits.planet = planet;
  mesh(ball(.42, 40, 28), std('#fff', { map: tex(64, 256, (g, w, h) => { ['#ffd98a', '#ff9d6b', '#ffcf9a', '#ff6fb5', '#ffb88a', '#c9a2ff', '#ffd98a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 7, w, h / 7 + 1); }); }), emissive: '#ff8a7a', emissiveIntensity: .3 }), planet, 0, 0, 0, false);
  const ring = mesh(new T.TorusGeometry(.68, .055, 8, 72), std(BUTTER, { emissive: BUTTER, emissiveIntensity: .45 }), planet, 0, 0, 0, false); ring.rotation.x = 1.25;

  /* the neon sign */
  const neon = tex(1024, 512, (g, w, h) => {
    const write = (s, x, y, size, c) => {
      g.font = `400 ${size}px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.shadowColor = c; g.strokeStyle = c;
      [[46, 9], [22, 9], [8, 7]].forEach(([b, l]) => { g.shadowBlur = b; g.lineWidth = l; g.strokeText(s, x, y); });
      g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(s, x, y);
    };
    write('Two Cup', w / 2, h * .32, 200, '#ff4fa8'); write('Café', w / 2, h * .74, 190, '#ffb43d');
  });
  const sign = mesh(new T.PlaneGeometry(2.3, 1.15), new T.MeshBasicMaterial({ map: neon, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), scene, -2.75, 3.15, -2.42, false);
  bits.sign = sign;
  const pink = new T.PointLight('#ff4fa8', 16, 8, 1.7); pink.position.set(-2.9, 3.2, -1.3); scene.add(pink); bits.pink = pink;

  /* a string of lights along the top */
  const pts = []; for (let i = 0; i <= 60; i++) { const x = -9 + i * .3, k = ((x + 9) % 4.5) / 4.5; pts.push(new T.Vector3(x, 5.35 - Math.sin(k * Math.PI) * .55, -2.2)); }
  const wire = new T.CatmullRomCurve3(pts); mesh(new T.TubeGeometry(wire, 160, .018, 6), std('#2a0a1e'), scene, 0, 0, 0, false);
  bits.bulbs = [];
  for (let i = 0; i < 24; i++) {
    const p = wire.getPointAt((i + .5) / 24), c = CANDY[i % 5], m = mesh(ball(.085, 14, 10), new T.MeshBasicMaterial({ color: c }), scene, p.x, p.y - .1, p.z, false); m.scale.y = 1.35;
    bits.bulbs.push([halo(c, .8, scene, p.x, p.y - .1, p.z + .05, .5), i]);
  }
  return bits;
}

/* ── the machine ── */
export function machine(scene) {
  const g = new T.Group(); scene.add(g);
  const enamel = gloss('#38cdb8'), cream = gloss('#fff1df'), shiny = chrome(), dark = std('#2a1428', { roughness: .4 });
  mesh(rbox(2.6, .24, 3.1, .1), cream, g, 0, .12, -.6);
  const grid = tex(256, 256, (c, w, h) => { c.fillStyle = '#d9cfe0'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1428'; for (let i = 0; i < 11; i++) { c.beginPath(); c.roundRect(14 + i * 21.3, 16, 10, h - 32, 5); c.fill(); } });
  const tray = mesh(new T.BoxGeometry(2.1, .02, 1.6), std('#fff', { map: grid, metalness: .6, roughness: .3 }), g, 0, .25, .02); tray.castShadow = false;
  mesh(rbox(2.3, 2.3, .95, .12), enamel, g, 0, 1.35, -1.6);
  mesh(rbox(1.5, 1.35, .1, .3, .04), cream, g, 0, 1.3, -1.12);
  mesh(rbox(2.6, 1.06, 2.45, .34, .1), enamel, g, 0, 2.78, -.87);
  mesh(rbox(2.68, .13, 2.53, .05, .04), shiny, g, 0, 2.36, -.87);
  /* gauge */
  const face = tex(256, 256, (c) => {
    c.fillStyle = '#fff8ec'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.lineCap = 'round';
    for (let i = 0; i <= 10; i++) { const a = (-220 + i * 26) * Math.PI / 180; c.strokeStyle = i > 7 ? '#ff4d6d' : INK; c.lineWidth = i % 5 ? 5 : 9; c.beginPath(); c.moveTo(Math.cos(a) * 88, Math.sin(a) * 88); c.lineTo(Math.cos(a) * 108, Math.sin(a) * 108); c.stroke(); }
    c.fillStyle = '#ff4d6d'; c.font = '62px serif'; c.textAlign = 'center'; c.fillText('♥', 0, 80);
  });
  const dial = new T.Group(); dial.position.set(0, 2.82, .37); g.add(dial);
  mesh(new T.CircleGeometry(.34, 48), std('#fff', { map: face }), dial, 0, 0, .02, false); mesh(new T.TorusGeometry(.35, .045, 14, 48), gold(), dial, 0, 0, .02);
  const needle = new T.Group(); needle.position.z = .05; dial.add(needle); mesh(new T.BoxGeometry(.26, .028, .012), std('#ff2d5f'), needle, .1, 0, 0, false); mesh(ball(.04), gold(), needle, 0, 0, 0, false);
  const lamps = [-1, 1].flatMap((s) => [0, 1].map((k) => { const m = mesh(ball(.075, 18, 12), std(k ? BUTTER : PINK, { emissive: k ? BUTTER : PINK, emissiveIntensity: .5 }), g, s * (.62 + k * .27), 2.82, .36, false); return m; }));
  /* spout */
  mesh(cyl(.3, .24, .2), shiny, g, 0, 2.22, 0); mesh(cyl(.11, .075, .22), shiny, g, 0, 2.05, 0);
  /* lever */
  const lever = new T.Group(); lever.position.set(1.36, 2.72, -.2); g.add(lever);
  const pivot = mesh(cyl(.13, .13, .16), shiny, lever); pivot.rotation.z = Math.PI / 2;
  const arm = mesh(cyl(.04, .05, .8), shiny, lever, .1, .4, 0); arm.castShadow = false; mesh(ball(.13), gloss('#ff4d6d'), lever, .1, .85, 0);
  /* beans under glass */
  mesh(cyl(.72, .8, .12), shiny, g, 0, 3.36, -.65);
  const dome = mesh(lathe([[.66, 0], [.68, .3], [.62, .58], [.44, .8], [.16, .92], [0, .94]], 48), glass(), g, 0, 3.42, -.65, false); dome.renderOrder = 3;
  mesh(ball(.09), gold(), g, 0, 4.4, -.65);
  const beans = new T.InstancedMesh(ball(.095, 10, 8), std('#6b3218', { roughness: .35 }), 120), o = new T.Object3D(), r = rng(5), home = [];
  for (let i = 0; i < 120; i++) { const y = r() * r() * .5, q = Math.sqrt(r()) * (.56 - y * .3), a = r() * TAU; home.push([Math.cos(a) * q, 3.5 + y, -.65 + Math.sin(a) * q, r() * 6, r() * 6]); }
  const shake = (t, k) => { home.forEach((b, i) => { o.position.set(b[0], b[1] + Math.abs(Math.sin(t * 19 + i * 2.1)) * .06 * k, b[2]); o.rotation.set(b[3], b[4], 0); o.scale.set(1, .62, .7); o.updateMatrix(); beans.setMatrixAt(i, o.matrix); }); beans.instanceMatrix.needsUpdate = true; };
  shake(0, 0); g.add(beans);
  let was = 0;
  return { group: g, tick(t, k) { needle.rotation.z = 2.4 - k * 3 + Math.sin(t * 23) * .05 * k; lever.rotation.x = k * 1.1; lamps.forEach((m, i) => { m.material.emissiveIntensity = .45 + k * (1 + Math.sin(t * 9 + i * 1.6)); }); if (k > .01 || was > .01) shake(t, k); was = k; } };
}

/* ── cups ── */
const INNER = [[0, .09], [.3, .1], [.42, .17], [.5, .3], [.57, .5], [.62, .72], [.65, .96]];
export const BRIM = .9, FLOOR = .11;
export function rIn(y) { for (let i = 1; i < INNER.length; i++) if (y <= INNER[i][1]) { const a = INNER[i - 1], b = INNER[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return .65; }
const OUTER = [[0, 0], [.34, 0], [.36, .04], [.46, .1], [.55, .28], [.625, .5], [.675, .72], [.7, .95], [.695, .985], [.67, .985], [.65, .96]];
const around = (g, w, n, f) => { for (let i = 0; i < n; i++) f(i, (i + .5) / n * w); };
export const SKINS = {
  crystal: null,
  galaxy: (g, w, h) => {
    const r = rng(77), q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ff6fb5'); q.addColorStop(.45, '#5b2bb8'); q.addColorStop(1, '#140a3d'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.4 + r() * .6})`; g.beginPath(); g.arc(r() * w, r() * h, r() * r() * 4 + 1, 0, TAU); g.fill(); }
    g.font = '70px serif'; g.textAlign = 'center'; g.fillStyle = BUTTER; around(g, w, 7, (i, x) => g.fillText(i % 2 ? '★' : '☾', x, h * (i % 2 ? .4 : .55)));
  },
  sunset: (g, w, h) => ['#ff5c8a', '#ff7d6b', '#ff9d5c', '#ffbd57', '#ffd96b', '#fff0b8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); const y = h * i / 6; g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + (i ? Math.sin(x / w * TAU * 6 + i) * 11 : 0)); g.lineTo(w, h); g.fill(); }),
  checker: (g, w, h) => { const s = w / 20; for (let y = 0; y < h / s; y++) for (let x = 0; x < 20; x++) { g.fillStyle = (x + y) % 2 ? '#fff4fa' : '#ff5fae'; g.fillRect(x * s, y * s, s + 1, s + 1); } },
  mica: (g, w, h) => {
    g.fillStyle = '#fffaf4'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `400 235px ${HAND}`; g.lineJoin = 'round'; g.strokeStyle = '#ffd0e4'; g.lineWidth = 16; g.strokeText('Mica', w / 2, h * .47); g.fillStyle = '#e0287d'; g.fillText('Mica', w / 2, h * .47);
    g.font = '80px serif'; g.fillStyle = BUTTER; [.2, .32, .68, .8, .95, .05].forEach((x, i) => g.fillText('✦', x * w, h * (i % 2 ? .35 : .6)));
  }
};
export function cup(scene, skin, flip) {
  const g = new T.Group(); scene.add(g);
  const saucer = gloss('#fff6ec'), rim = gold();
  mesh(lathe([[0, .02], [.42, .02], [.46, 0], [.52, .02], [.86, .12], [.95, .17], [.955, .19], [.93, .19], [.84, .15], [.5, .06], [0, .055]]), saucer, g);
  const edge = mesh(new T.TorusGeometry(.945, .013, 8, 80), rim, g, 0, .188, 0, false); edge.rotation.x = Math.PI / 2;
  const body = new T.Group(); body.position.y = .06; g.add(body);
  const outer = mesh(lathe(OUTER), gloss('#fff'), body), inner = mesh(lathe(INNER), gloss('#fff6ec', { side: T.DoubleSide }), body);
  const bend = new T.CatmullRomCurve3([[.6, .8], [.82, .86], [1.0, .7], [.94, .46], [.74, .33], [.55, .33]].map((p) => new T.Vector3(flip ? -p[0] : p[0], p[1], 0)));
  const handle = mesh(new T.TubeGeometry(bend, 40, .062, 14), outer.material, body);
  const lip = mesh(new T.TorusGeometry(.683, .013, 8, 80), rim, body, 0, .985, 0, false); lip.rotation.x = Math.PI / 2;
  const api = { group: g, body, drink: null, dress(name) {
    const paint = SKINS[name], clear = !paint;
    [outer, handle].forEach((m) => { if (m.material !== api.last) m.material.dispose(); });
    if (outer.material.map) outer.material.map.dispose();
    outer.material = clear ? glass({ color: '#e9dcff', opacity: .26 }) : gloss('#fff', { map: tex(1536, 512, (c, w, h) => { c.save(); paint(c, w, h); c.restore(); }), iridescence: name === 'mica' ? .5 : 0 });
    handle.material = clear ? glass({ color: '#e9dcff', opacity: .4 }) : gloss({ galaxy: '#5b2bb8', sunset: '#ff7d6b', checker: '#ff5fae', mica: '#fffaf4' }[name]);
    outer.renderOrder = handle.renderOrder = clear ? 4 : 0; inner.visible = !clear; outer.castShadow = handle.castShadow = true;
  } };
  api.dress(skin); api.drink = liquid(body);
  return api;
}

/* ── what's in the cup: a body you can see through the glass, and a top that foam is drawn on ── */
export const DRINKS = {
  roast: { name: 'Midnight Roast', deep: '#2b1008', top: '#5b2b14', ring: '#c98544' },
  cocoa: { name: 'Cocoa Comet', deep: '#572a17', top: '#7d4325', ring: '#a5643a' },
  rose: { name: 'Rose Latte', deep: '#df7f95', top: '#ef9fae', ring: '#ffd2d6' },
  matcha: { name: 'Matcha Meadow', deep: '#6d9440', top: '#8fb457', ring: '#cfe09a' }
};
const heart = (g, s) => { g.beginPath(); g.moveTo(0, s * .92); g.bezierCurveTo(-s * 1.5, -s * .1, -s * .8, -s * 1.15, 0, -s * .42); g.bezierCurveTo(s * .8, -s * 1.15, s * 1.5, -s * .1, 0, s * .92); g.closePath(); };
const starry = (g, s) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI - Math.PI / 2, k = i % 2 ? s * .5 : s * 1.05; g.lineTo(Math.cos(a) * k, Math.sin(a) * k); } g.closePath(); };
const catty = (g, s) => { g.beginPath(); g.moveTo(-s * .86, -s * 1.02); g.lineTo(-s * .3, -s * .62); g.quadraticCurveTo(0, -s * .7, s * .3, -s * .62); g.lineTo(s * .86, -s * 1.02); g.quadraticCurveTo(s * 1.12, s * .1, s * .72, s * .55); g.quadraticCurveTo(0, s * 1.12, -s * .72, s * .55); g.quadraticCurveTo(-s * 1.12, s * .1, -s * .86, -s * 1.02); g.closePath(); };
export const ART = {
  heart(g, milk, tea) { [1, .82, .66, .48, .32].forEach((k, i) => { g.fillStyle = i % 2 ? tea : milk; g.save(); g.translate(0, 34 * (1 - k)); heart(g, 150 * k); g.fill(); g.restore(); }); },
  star(g, milk, tea) { [1.12, .9, .7, .5, .3].forEach((k, i) => { g.fillStyle = g.strokeStyle = i % 2 ? tea : milk; g.lineWidth = 16; g.lineJoin = 'round'; starry(g, 142 * k); g.fill(); g.stroke(); }); },
  saturn(g, milk, tea) {
    g.rotate(-.35); g.lineCap = 'round'; g.strokeStyle = milk; g.lineWidth = 22; g.beginPath(); g.ellipse(0, 0, 178, 50, 0, 0, TAU); g.stroke();
    g.fillStyle = tea; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.fill(); g.fillStyle = milk; g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.fill();
    g.strokeStyle = tea; g.lineWidth = 9; [-46, -16].forEach((y) => { g.beginPath(); g.ellipse(0, y, Math.sqrt(9000 - y * y), 15, 0, .25, Math.PI - .25); g.stroke(); });
    g.lineWidth = 36; g.beginPath(); g.ellipse(0, 0, 178, 50, 0, .16, Math.PI - .16); g.stroke(); g.strokeStyle = milk; g.lineWidth = 20; g.beginPath(); g.ellipse(0, 0, 178, 50, 0, .08, Math.PI - .08); g.stroke();
  },
  cat(g, milk, tea) {
    g.fillStyle = g.strokeStyle = milk; g.lineWidth = 18; g.lineJoin = 'round'; catty(g, 146); g.fill(); g.stroke();
    g.fillStyle = g.strokeStyle = tea; g.lineCap = 'round'; g.lineWidth = 11;
    [-1, 1].forEach((s) => { g.beginPath(); g.arc(s * 58, -6, 24, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); [18, 42].forEach((y) => { g.beginPath(); g.moveTo(s * 88, y); g.lineTo(s * 136, y - 8 + (y - 18) * .7); g.stroke(); }); });
    heart(g, -1); g.save(); g.translate(0, 26); heart(g, 14); g.fill(); g.restore(); [-1, 1].forEach((s) => { g.beginPath(); g.arc(s * 17, 42, 17, .1, Math.PI - .1); g.stroke(); });
  }
};
function liquid(parent) {
  const g = new T.Group(); g.visible = false; parent.add(g);
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const body = mesh(new T.BufferGeometry(), std('#2b1008', { roughness: .25 }), g), top = mesh(new T.CircleGeometry(1, 64), gloss('#fff', { map, roughness: .32, clearcoat: .7, clearcoatRoughness: .2 }), g);
  top.rotation.x = -Math.PI / 2; top.castShadow = body.castShadow = false;
  const L = { group: g, level: 0, y: FLOOR, kind: 'roast', art: null, p: 0,
    set(level) {
      L.level = level; g.visible = level > .004; if (!g.visible) return;
      const y = L.y = FLOOR + (BRIM - FLOOR) * level, pts = [[0, .1]];
      for (let i = 0; i <= 14; i++) { const h = .1 + (y - .1) * i / 14; pts.push([Math.max(.01, rIn(h) - .012), h]); }
      body.geometry.dispose(); body.geometry = lathe(pts, 48); top.position.y = y; top.scale.setScalar(rIn(y) - .008);
    },
    paint(kind = L.kind, art = L.art, p = L.p) {
      L.kind = kind; L.art = art; L.p = p; const d = DRINKS[kind]; body.material.color.set(d.deep);
      c.setTransform(1, 0, 0, 1, 0, 0); const q = c.createRadialGradient(256, 256, 20, 256, 256, 256); q.addColorStop(0, d.top); q.addColorStop(.8, d.top); q.addColorStop(.93, d.ring); q.addColorStop(1, d.deep); c.fillStyle = q; c.fillRect(0, 0, 512, 512);
      const r = rng(9); c.strokeStyle = d.ring; for (let i = 0; i < 26; i++) { c.globalAlpha = .1 + r() * .14; c.lineWidth = 2 + r() * 7; const a = r() * TAU; c.beginPath(); c.arc(256, 256, 60 + r() * 175, a, a + .5 + r() * 1.6); c.stroke(); }
      c.globalAlpha = 1;
      if (art && p > 0) {
        const e = 1 - Math.pow(1 - p, 2.4);
        c.save(); c.translate(256, 256); c.rotate((1 - e) * 2.2); c.scale(.25 + e * .85, .25 + e * .85); c.globalAlpha = Math.min(1, p * 5); if ('filter' in c) c.filter = `blur(${1.2 + (1 - e) * 9}px)`; ART[art](c, CREAM, d.top); c.restore();
      }
      map.needsUpdate = true;
    } };
  L.paint(); return L;
}

/* ── things that go on top. Each is a group built around the middle of the cup, y = 0 at the surface ── */
export const WHIP_H = .82;
const whipR = (v) => .55 * Math.pow(1 - v, .72);
export const onWhip = (q) => WHIP_H * Math.max(0, 1 - Math.pow(q / .55, 1 / .72)); /* how high the cream is at distance q from the middle */
function whip() {
  const pos = [], idx = [], A = 96, B = 60;
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
    const v = j / B, u = i / A * TAU, r = whipR(v) * (1 + .13 * Math.cos(u * 7 + v * 9)) * (1 + .1 * Math.sin(v * 21)) + (1 - v) * .01;
    pos.push(Math.cos(u) * r, v * WHIP_H - .05, Math.sin(u) * r);
  }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const o = new T.Group(); mesh(g, std('#fff8ee', { roughness: .5, side: T.DoubleSide }), o); return o;
}
/* the scattered ones know where they sit (x, z) so they can climb onto the cream when it is there */
const scatter = (list) => { const o = new T.Group(); list.forEach((m) => { o.add(m); m.userData.r = Math.hypot(m.position.x, m.position.z); m.userData.y = m.position.y; }); o.userData.loose = true; return o; };
export const TOPS = {
  whip: { name: 'Whipped cream', make: whip },
  mallow: { name: 'Marshmallows', make() {
    const g = lathe([[0, 0], [.09, 0], [.125, .03], [.125, .14], [.09, .17], [0, .17]], 24), r = rng(3);
    return scatter([[-.3, .1], [.02, .34], [.3, .14], [.22, -.24], [-.2, -.28], [-.02, .02]].map((p, i) => { const m = mesh(g, std(i % 2 ? '#ffc2dc' : '#fffdf8', { roughness: .75 }), null, p[0], -.05, p[1]); m.rotation.set((r() - .5) * .9, r() * 6, (r() - .5) * .9); return m; }));
  } },
  stars: { name: 'Gold stars', make() {
    const g = new T.ExtrudeGeometry(star(.12, .52), { depth: .035, bevelEnabled: true, bevelSize: .015, bevelThickness: .012, bevelSegments: 2 }), r = rng(8);
    return scatter([[-.36, -.08], [-.1, .4], [.36, .02], [.1, -.4], [-.16, -.12], [.16, .2]].map((p) => { const m = mesh(g, gold(), null, p[0], .02, p[1]); m.rotation.set(-Math.PI / 2 + (r() - .5) * .7, (r() - .5) * .6, r() * 6); return m; }));
  } },
  sprinkles: { name: 'Sprinkles', make() {
    const g = new T.CapsuleGeometry(.014, .055, 3, 8), mats = CANDY.map((c) => gloss(c)), r = rng(21), list = [];
    for (let i = 0; i < 64; i++) { const q = Math.sqrt(r()) * .5, a = r() * TAU, m = mesh(g, mats[i % 6], null, Math.cos(a) * q, .012, Math.sin(a) * q); m.rotation.set(Math.PI / 2 + (r() - .5) * .7, 0, r() * 6); list.push(m); }
    return scatter(list);
  } },
  cane: { name: 'Candy cane', make() {
    const o = new T.Group(), pts = [[0, -.55], [0, .2], [0, .72], [.05, .9], [.18, .98], [.31, .9], [.35, .74]].map((p) => new T.Vector3(p[0], p[1], 0));
    const t = tex(64, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#ff3b5c'; g.lineWidth = 22; [-64, 0, 64].forEach((x) => { g.beginPath(); g.moveTo(x - 10, -10); g.lineTo(x + 74, 74); g.stroke(); }); }, true); t.repeat.set(12, 1);
    const m = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 70, .055, 14), gloss('#fff', { map: t }), o, -.3, .2, -.3); m.rotation.set(-.2, .5, .22); return o;
  } }
};

/* ── cake ── */
const crumbs = (base, flecks) => tex(256, 256, (g) => { const r = rng(31); g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.16)' : 'rgba(60,15,10,.16)'; g.beginPath(); g.arc(r() * 256, r() * 256, r() * 4 + 1, 0, TAU); g.fill(); } if (flecks) for (let i = 0; i < 90; i++) { g.fillStyle = flecks[i % flecks.length]; g.save(); g.translate(r() * 256, r() * 256); g.rotate(r() * 6); g.fillRect(-9, -4, 18, 8); g.restore(); } }, true);
export const CAKES = {
  strawberry: { name: 'Strawberry', sponge: '#ffd3a8', fill: '#ff5c7f', ice: '#fff4ee', top: berry },
  midnight: { name: 'Chocolate', sponge: '#5b2a1b', fill: '#ffb36b', ice: '#34120f', shine: true, top: truffle },
  lemon: { name: 'Lemon Moon', sponge: '#ffe27a', fill: '#fffbe8', ice: '#ffd23f', top: moon },
  confetti: { name: 'Confetti', sponge: '#fff0d2', flecks: [PINK, '#2fbfa6', '#8a5be0', '#ff9d3c'], fill: '#c9a2ff', ice: '#ff8fc6', top: candle }
};
function berry(g) {
  const seeds = tex(128, 128, (c) => { c.fillStyle = '#f0223f'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#ffd98a'; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { c.beginPath(); c.ellipse(x * 21 + (y % 2) * 10 + 6, y * 21 + 10, 2, 3.6, 0, 0, TAU); c.fill(); } }, true); seeds.repeat.set(2, 1);
  const m = mesh(lathe([[0, 0], [.09, .02], [.19, .12], [.2, .22], [.14, .33], [.05, .4], [0, .41]], 32), gloss('#fff', { map: seeds }), g, 0, 0, 0); m.rotation.z = .12;
  for (let i = 0; i < 3; i++) { const p = mesh(ball(.09, 16, 12), std('#fffaf4'), g, [-.02, .2, .22][i], .04, [.26, .14, -.16][i]); p.scale.y = .8; }
}
function truffle(g) { mesh(ball(.17, 32, 22), gloss('#4a1c12'), g, 0, .15, 0); const s = mesh(new T.ExtrudeGeometry(star(.17, .5), { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .01 }), std('#ffcf5c', { roughness: .25, metalness: .7, emissive: '#ffb63d', emissiveIntensity: .35 }), g, .02, .4, 0); s.rotation.set(-.2, -.3, .15); }
function moon(g) {
  const s = new T.Shape(); s.moveTo(.1, .27); s.absarc(0, 0, .27, 1.2, -1.2, false); s.absarc(.13, 0, .215, -1.5, 1.5, true); s.closePath();
  const m = mesh(new T.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .018, bevelThickness: .015, curveSegments: 24 }), gloss('#fffbe6', { emissive: '#ffe9a0', emissiveIntensity: .35 }), g, 0, .27, 0); m.rotation.set(0, .35, -.25);
  [[-.24, .12], [.18, .22], [.2, -.2]].forEach((p) => { const w = mesh(lathe([[.1, 0], [.115, .04], [.07, .1], [.02, .16], [0, .18]], 20), std('#fffdf5'), g, p[0], 0, p[1]); w.castShadow = true; });
}
function candle(g) {
  const t = tex(32, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 32, 64); c.fillStyle = '#4fd0ff'; c.fillRect(0, 0, 32, 14); c.fillRect(0, 32, 32, 14); }, true); t.repeat.set(1, 2);
  mesh(cyl(.045, .045, .5, 18), gloss('#fff', { map: t }), g, 0, .24, 0); const f = mesh(ball(.055, 14, 12), new T.MeshBasicMaterial({ color: '#ffd97a' }), g, 0, .6, 0, false); f.scale.y = 1.8; g.userData.flame = [f, halo('#ffb24d', .9, g, 0, .6, 0, .7)];
  const r = rng(4), cap = new T.CapsuleGeometry(.013, .05, 3, 8); for (let i = 0; i < 26; i++) { const a = (r() - .5) * .62, q = .35 + r() * .75, m = mesh(cap, gloss(CANDY[i % 6]), g, Math.cos(a) * q - .72, .012, Math.sin(a) * q); m.rotation.set(Math.PI / 2, 0, r() * 6); }
}
const RAD = 1.32, HALF = .42;
/* the slice points left; cut is how far it has been eaten from the point (0 to 1) */
function wedge(cut, inner, outer) {
  const s = new T.Shape(), n = 26, at = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  if (inner === undefined) { const d = cut * RAD; if (cut <= 0) s.moveTo(0, 0); else for (let i = 0; i <= n; i++) { const a = -HALF + i / n * 2 * HALF, q = d - Math.abs(Math.sin(i / n * Math.PI * 3)) * .1; s[i ? 'lineTo' : 'moveTo'](...at(q, a)); } outer = RAD; }
  else for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](...at(inner, -HALF + i / n * 2 * HALF));
  for (let i = 0; i <= n; i++) s.lineTo(...at(outer, HALF - i / n * 2 * HALF));
  s.closePath(); return s;
}
function slab(shape, h, bevel) { const g = new T.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g; }
export function plate(scene) {
  const g = new T.Group(); scene.add(g);
  mesh(lathe([[0, .03], [.6, .03], [.66, 0], [.72, .03], [1.02, .12], [1.08, .14], [1.08, .16], [1, .15], [.7, .07], [0, .065]]), gloss('#c9f3ea'), g);
  const e = mesh(new T.TorusGeometry(1.078, .013, 8, 80), gold(), g, 0, .15, 0, false); e.rotation.x = Math.PI / 2;
  const cake = new T.Group(); cake.position.set(-.72, .07, .1); cake.rotation.y = .3; g.add(cake);
  let k = null, stuff = null, layers = [];
  const clear = (o) => { o.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); cake.remove(o); };
  return { group: g, cake, get flame() { return stuff && stuff.visible && stuff.userData.flame; },
    serve(name) {
      k = CAKES[name]; layers.splice(0).forEach((m) => { clear(m); }); if (stuff) clear(stuff);
      const map = crumbs(k.sponge, k.flecks); map.repeat.set(1.4, 1.4);
      this.mats = [std('#fff', { map, roughness: .95 }), std(k.fill, { roughness: .45 }), k.shine ? gloss(k.ice) : std(k.ice, { roughness: .42 })];
      stuff = new T.Group(); stuff.position.set(.86, .86, 0); k.top(stuff); cake.add(stuff); this.eat(0);
    },
    eat(cut) {
      layers.splice(0).forEach(clear); if (!k) return; if (stuff) stuff.visible = cut < .45; if (cut >= .99) return;
      const s = wedge(cut); let y = 0;
      [[.21, 0], [.07, 1], [.21, 0], [.07, 1], [.21, 0], [.1, 2]].forEach(([h, m]) => { layers.push(mesh(slab(s, h, m ? .012 : 0), this.mats[m], cake, 0, y, 0)); y += h; });
      layers.push(mesh(slab(wedge(0, RAD - .01, RAD + .07), .86, .02), this.mats[2], cake, 0, 0, 0));
    } };
}

/* ── the milk jug ── */
export function jug(scene) {
  const g = new T.Group(); g.visible = false; scene.add(g);
  const m = std('#f3eef6', { roughness: .16, metalness: 1, side: T.DoubleSide });
  const geo = lathe([[0, 0], [.34, 0], [.38, .04], [.4, .3], [.31, .62], [.34, .8]], 48), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > .55 && x < 0) { const k = (y - .55) / .25 * Math.pow(Math.max(0, -x / Math.hypot(x, z)), 8); p.setX(i, x - k * .16); } }
  geo.computeVertexNormals(); mesh(geo, m, g, 0, -.8, 0);
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.3, -.12], [.58, -.1], [.62, -.4], [.38, -.62]].map((q) => new T.Vector3(q[0], q[1], 0))), 24, .04, 10), m, g);
  const milk = mesh(new T.CircleGeometry(.31, 32), std(CREAM), g, 0, -.16, 0, false); milk.rotation.x = -Math.PI / 2;
  return g;
}
export function stream(scene, color) {
  const geo = cyl(1, .8, 1, 16); geo.translate(0, -.5, 0);
  const m = mesh(geo, gloss(color), scene, 0, 0, 0, false); m.visible = false; return m;
}
/* the little folded card by Mica's cup */
export function card(scene) {
  const g = new T.Group(); scene.add(g);
  const map = tex(512, 320, (c, w, h) => { c.fillStyle = '#fff8ec'; c.fillRect(0, 0, w, h); c.strokeStyle = PINK; c.lineWidth = 10; c.strokeRect(18, 18, w - 36, h - 36); c.fillStyle = '#7a1550'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `400 104px ${HAND}`; c.fillText('still', w / 2, h * .33); c.fillText('empty', w / 2, h * .66); });
  const m = mesh(new T.PlaneGeometry(.78, .49), std('#fff', { map, side: T.DoubleSide }), g, 0, .235, .1); m.rotation.x = -.28;
  const b = mesh(new T.PlaneGeometry(.78, .49), std('#f1dfd0', { side: T.DoubleSide }), g, 0, .235, -.04); b.rotation.x = .28;
  return g;
}

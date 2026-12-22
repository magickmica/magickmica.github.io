/* Everything around the carousel: a golden-hour sky with clouds, a ringed planet,
   mountains, hot-air balloons, and a fairground with tents, trees and a Ferris wheel.
   night(k) takes it from golden hour (0) to neon night (1). */
import * as T from './vendor/three.js';
import { mesh, std, brass, glow, canvasTex, dotTex, points, rng } from './models.js';
import { LILAC, CORAL, ORANGE, BUTTER, BROWN, CANDY } from './palette.js';

const TAU = Math.PI * 2, GROUND = -1.25;
const mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();

export function backdrop(scene) {
  const r = rng(77), moving = [];
  /* things the lights don't reach, and the shade each one takes at night */
  const dusk = [], dims = (m, night) => { dusk.push([m.material.color, m.material.color.clone(), new T.Color(night)]); return m; };
  /* scenery on the camera's side: only there for someone riding, or it would block the view */
  const front = new T.Group(); front.visible = false; scene.add(front);

  /* ── sky, with the sun low behind the carousel ── */
  const hue = (c) => ({ value: new T.Color(c) });
  const sky = { b: hue(ORANGE), c: hue(BUTTER), e: hue('#e6d3f2'), z: hue('#b892dc') }, sun = { value: 1 };
  [['b', '#e0359b'], ['c', '#9a2ba8'], ['e', '#3a1478'], ['z', '#0d0633']].forEach(([k, c]) => dusk.push([sky[k].value, sky[k].value.clone(), new T.Color(c)]));
  mesh(new T.SphereGeometry(180, 48, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...sky, sun },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 b, c, e, z; uniform float sun;
      void main(){ vec3 n = normalize(d); float h = n.y;
        vec3 k = mix(b, c, smoothstep(-.03,.03,h)); k = mix(k, e, smoothstep(.03,.13,h)); k = mix(k, z, smoothstep(.13,.42,h));
        vec2 q = vec2(n.x, h - .09); float s = length(q), g = atan(q.y, q.x);
        float ray = .5 + .5 * sin(g * 22.) * sin(g * 9. + 1.3);
        float front = step(n.z, 0.);
        k = mix(k, vec3(1., .93, .74), sun * front * (.75 * exp(-s * 5.5) + .16 * ray * exp(-s * 3.4) * smoothstep(-.02, .06, h)));
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }` }), scene).renderOrder = -20;

  /* first stars, high up */
  const stars = [];
  for (let i = 0; i < 420; i++) { const a = r() * TAU, y = .24 + r() * .7, s = Math.sqrt(1 - y * y); stars.push([Math.cos(a) * s * 170, y * 170, Math.sin(a) * s * 170, '#ffffff']); }
  const field = points(stars, 1.5, scene); field.material.fog = false; field.renderOrder = -19;

  /* ── a ringed planet, pale in the evening light ── */
  const planet = new T.Group(); planet.position.set(24, 26, -100); planet.rotation.set(.35, 0, -.38); scene.add(planet);
  const bands = canvasTex(256, 256, (g) => {
    const c = [mix(LILAC, CORAL, .3), mix(LILAC, ORANGE, .4), LILAC, mix(LILAC, CORAL, .5), mix(LILAC, BUTTER, .6), mix(LILAC, CORAL, .25), LILAC, mix(LILAC, ORANGE, .5)];
    for (let y = 0; y < 256; y++) { g.fillStyle = c[Math.floor((y + Math.sin(y * .3) * 5) / 32 + 8) % 8]; g.fillRect(0, y, 256, 1); }
  });
  mesh(new T.SphereGeometry(5, 48, 32), std('#fff', { map: bands, roughness: 1, fog: false, envMapIntensity: .6 }), planet);
  [[6.6, 8.2, mix(LILAC, ORANGE, .55), .85], [8.5, 9.3, mix(LILAC, CORAL, .45), .6]].forEach(([a, b, c, o]) => {
    const s = new T.Shape(); s.absarc(0, 0, b, 0, TAU); const hole = new T.Shape(); hole.absarc(0, 0, a, 0, TAU); s.holes.push(hole);
    mesh(new T.ShapeGeometry(s, 80).rotateX(-Math.PI / 2), glow(c, { side: T.DoubleSide, transparent: true, opacity: o, fog: false }), planet);
  });

  /* ── mountains, paler the farther they are ── */
  const range = (rad, tall, top, haze, base, peaks, seed, dark, snow) => {
    const tex = canvasTex(4096, 512, (g, w, h) => {
      const q = rng(seed), y0 = 330, line = [];
      const hs = Array.from({ length: peaks }, () => .35 + q() * .65);
      for (let x = 0; x <= w; x += 8) {
        const p = x / w * peaks, i = Math.floor(p) % peaks, f = p - Math.floor(p), s = f * f * (3 - 2 * f);
        const ridge = hs[i] * (1 - s) + hs[(i + 1) % peaks] * s, a = x / w * TAU;
        line.push([x, y0 - ridge * 250 + Math.sin(a * 41 + seed) * 7 + Math.sin(a * 97) * 4]);
      }
      const trace = (dy) => { g.beginPath(); g.moveTo(0, h); line.forEach(([x, y]) => g.lineTo(x, y + dy)); g.lineTo(w, h); g.closePath(); };
      const fill = g.createLinearGradient(0, 60, 0, h - 60); fill.addColorStop(0, top); fill.addColorStop(1, haze);
      g.fillStyle = fill; trace(0); g.fill(); g.save(); trace(0); g.clip();
      /* light on one side of each ridge, shade on the other */
      for (let k = 1; k < line.length - 1; k += 1) { const d = line[k + 1][1] - line[k - 1][1]; g.fillStyle = d > 0 ? `rgba(75,48,36,${Math.min(.11, d * .008)})` : `rgba(255,240,205,${Math.min(.17, -d * .01)})`; g.beginPath(); g.moveTo(line[k][0] - 5, line[k][1]); g.lineTo(line[k][0] + 5, line[k][1]); g.lineTo(line[k][0] + (d > 0 ? 46 : -46), h); g.lineTo(line[k][0] + (d > 0 ? 34 : -34), h); g.fill(); }
      if (snow) { const cap = g.createLinearGradient(0, 70, 0, 190); cap.addColorStop(0, 'rgba(255,248,252,.95)'); cap.addColorStop(1, 'rgba(255,248,252,0)'); g.fillStyle = cap; g.fillRect(0, 0, w, 200); }
      g.restore();
    });
    dims(mesh(new T.CylinderGeometry(rad, rad, tall, 96, 1, true), glow('#fff', { map: tex, side: T.BackSide, transparent: true, fog: false, depthWrite: false, toneMapped: false }), scene, 0, base), dark).renderOrder = -16 + Math.round((160 - rad) / 20);
  };
  range(150, 52, '#b394c9', mix(LILAC, BUTTER, .35), 13, 22, 5, '#5b3fb0', true);
  range(125, 27, CORAL, mix(CORAL, BUTTER, .55), 7, 19, 21, '#6a2f9a');
  range(102, 20, BROWN, mix(BROWN, ORANGE, .3), 3.4, 26, 8, '#5a3a9e');

  /* ── painted, puffy clouds at different depths ── */
  const cloudTex = [3, 14, 29].map((seed) => canvasTex(1024, 512, (g) => {
    const q = rng(seed), puffs = [];
    for (let i = 0; i < 30; i++) { const u = q() * 2 - 1, k = 1 - Math.abs(u), rad = 34 + k * 74 * (.6 + q() * .6); puffs.push([512 + u * 390, 372 - rad * .55 - q() * k * 150, rad]); }
    puffs.sort((a, b) => a[1] - b[1]).forEach(([x, y, rad]) => {
      const c = g.createRadialGradient(x - rad * .25, y - rad * .4, rad * .08, x, y, rad);
      c.addColorStop(0, '#fffdf9'); c.addColorStop(.5, '#faeef3'); c.addColorStop(.82, LILAC); c.addColorStop(1, mix(LILAC, CORAL, .1));
      g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    });
    g.globalCompositeOperation = 'source-atop';
    const under = g.createLinearGradient(0, 230, 0, 420); under.addColorStop(0, 'rgba(252,165,86,0)'); under.addColorStop(.6, 'rgba(245,212,117,.3)'); under.addColorStop(1, 'rgba(244,120,88,.45)');
    g.fillStyle = under; g.fillRect(0, 0, 1024, 512);
    /* melt the flat bottoms into the sky */
    g.globalCompositeOperation = 'destination-out';
    const melt = g.createLinearGradient(0, 335, 0, 425); melt.addColorStop(0, 'rgba(0,0,0,0)'); melt.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = melt; g.fillRect(0, 0, 1024, 512);
  }));
  /* x, y, z, width, picture, speed */
  [[-46, 25, -96, 34, 0, .22], [-15, 31, -100, 26, 1, .16], [38, 22, -92, 36, 2, .2], [8, 24, -110, 40, 0, .12], [70, 30, -100, 34, 1, .18], [-80, 21, -96, 36, 2, .2],
    [-30, 11, -84, 24, 2, .3], [27, 13, -80, 24, 1, .32], [-62, 14, -84, 26, 0, .28], [58, 14.5, -84, 28, 0, .3], [-9, 14, -88, 22, 2, .26]]
    .sort((a, b) => a[2] - b[2]).forEach(([x, y, z, w, k, v], i) => {
      const m = mesh(new T.PlaneGeometry(w, w / 2), glow('#fff', { map: cloudTex[k], transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: z < -90 ? .92 : 1 }), scene, x, y, z);
      dims(m, '#6d4bc4'); m.renderOrder = -9 + i * .1; if (i % 2) m.scale.x = -1; m.material.side = T.DoubleSide;
      moving.push((t) => { m.position.x = (x + 95 + t * v) % 190 - 95; });
    });

  /* ── hot-air balloons ── */
  const profile = []; for (let i = 0; i <= 26; i++) { const k = i / 26, a = k * Math.PI * .86; profile.push([Math.sin(a) * (1 - .1 * k * k), Math.cos(a) * (k > .5 ? 1.22 : 1)]); }
  const envelope = (cols) => {
    const P = [], C = [], c = new T.Color(), seg = 32, at = (j, s) => { const a = s / seg * TAU, puff = 1 + .035 * Math.abs(Math.sin(a * 8)); return [Math.sin(a) * profile[j][0] * puff, profile[j][1], Math.cos(a) * profile[j][0] * puff]; };
    for (let s = 0; s < seg; s++) for (let j = 0; j < 26; j++) {
      c.set(j > 10 && j < 14 ? cols[2] : cols[Math.floor(s / 2) % 2]);
      [[j, s], [j + 1, s], [j + 1, s + 1], [j, s], [j + 1, s + 1], [j, s + 1]].forEach(([a, b]) => { P.push(...at(a, b)); C.push(c.r, c.g, c.b); });
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    return g;
  };
  const cloth = std('#fff', { vertexColors: true, roughness: .7, side: T.DoubleSide, fog: false }), wicker = std(BROWN, { roughness: .9, fog: false }), rope = std(BROWN, { fog: false });
  const setBalloon = ([x, y, z, s, cols], i) => {
    const b = new T.Group(); b.position.set(x, y, z); b.scale.setScalar(s); (z > 6 ? front : scene).add(b);
    mesh(envelope(cols), cloth, b); mesh(new T.CylinderGeometry(.2, .16, .26, 12), wicker, b, 0, -1.72); mesh(new T.TorusGeometry(.2, .03, 6, 16).rotateX(Math.PI / 2), rope, b, 0, -1.59);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .78, l = mesh(new T.CylinderGeometry(.012, .012, .56, 4), rope, b, Math.sin(a) * .27, -1.34, Math.cos(a) * .27); l.rotation.set(Math.cos(a) * .27, 0, -Math.sin(a) * .27); }
    moving.push((t) => { b.position.y = y + Math.sin(t * .35 + i * 2) * .55; b.position.x = b.userData.x + Math.sin(t * .13 + i * 1.7) * .8; b.rotation.y = t * .12 + i; b.rotation.z = Math.sin(t * .5 + i) * .03; });
    b.userData.x = x;
    return b;
  };
  const balloons = [[-12.4, 11.6, -20, 1.95, [CORAL, LILAC, BUTTER]], [14.8, 12.6, -30, 2.1, [ORANGE, LILAC, CORAL]], [-27.5, 17.5, -58, 2.3, [BUTTER, CORAL, LILAC]], [24, 9.5, -62, 1.9, [CORAL, BUTTER, LILAC]], [-7, 20, -66, 1.7, [LILAC, ORANGE, BROWN]]].map(setBalloon);
  [[-20, 13, 34, 2.2, [CORAL, LILAC, BUTTER]], [16, 17, 44, 2.6, [ORANGE, BUTTER, CORAL]], [38, 11, 22, 2, [LILAC, CORAL, BUTTER]], [-42, 18, 14, 2.4, [BUTTER, CORAL, LILAC]]].forEach(setBalloon);

  /* ── the ground: black and white honeycomb tiles. One tile in three is black, so
     every black one sits in a ring of white. The picture repeats every 3 tiles across, 2 rows up. ── */
  const HEX = .88, WIDE = Math.sqrt(3) * HEX, perX = WIDE * 3, perY = HEX * 3;   /* sizes in metres of the scene */
  const comb = canvasTex(1536, Math.round(1536 * perY / perX), (g, w) => {
    const u = w / perX; g.fillStyle = '#17131a'; g.fillRect(0, 0, w, w);
    for (let row = -1; row <= 3; row++) for (let q = -4; q <= 5; q++) {
      if (((q - row) % 3 + 3) % 3 === 0) continue;
      const x = WIDE * (q + row / 2) * u, y = HEX * 1.5 * row * u; g.beginPath();
      for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * TAU; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * HEX * .91 * u, y + Math.sin(a) * HEX * .91 * u); }
      g.closePath(); g.fillStyle = '#fffdfb'; g.fill();
    }
  });
  comb.wrapS = comb.wrapT = T.RepeatWrapping; comb.anisotropy = 16;
  const land = new T.CircleGeometry(100, 96).rotateX(-Math.PI / 2), lp = land.attributes.position, lu = land.attributes.uv;
  for (let i = 0; i < lp.count; i++) lu.setXY(i, lp.getX(i) / perX, -lp.getZ(i) / perY);
  dims(mesh(land, glow('#fff', { map: comb, fog: false, toneMapped: false }), scene, 0, GROUND), '#7a5fd0').renderOrder = -8;
  /* the carousel's shadow, and a lilac haze far away */
  const shade = canvasTex(1024, 1024, (g) => {
    const u = 5.12, ring = (a, b, stops) => { const q = g.createRadialGradient(512, 512, a * u, 512, 512, b * u); stops.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024); };
    ring(24, 100, [[0, 'rgba(230,211,242,0)'], [.45, 'rgba(230,211,242,.75)'], [1, 'rgba(230,211,242,1)']]);
    ring(9.4, 14, [[0, 'rgba(23,19,26,.6)'], [.4, 'rgba(23,19,26,.25)'], [1, 'rgba(23,19,26,0)']]);
  });
  dims(mesh(new T.CircleGeometry(100, 64).rotateX(-Math.PI / 2), glow('#fff', { map: shade, transparent: true, depthWrite: false, fog: false, toneMapped: false }), scene, 0, GROUND + .02), '#55298f').renderOrder = -7;
  /* neon spilling onto the tiles at night */
  const spill = mesh(new T.CircleGeometry(27, 64).rotateX(-Math.PI / 2), glow('#ff2bd6', { map: dotTex(), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }), scene, 0, GROUND + .04); spill.renderOrder = -6;

  /* many copies of one shape in one go: list of [x, y, z, size, stretch] */
  const o = new T.Object3D(), many = (geo, mat, list, to = scene) => { const m = new T.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, s, k = 1], i) => { o.position.set(x, y, z); o.scale.set(s, s * k, s); o.rotation.y = x * 3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; to.add(m); };

  /* cotton candy trees: a heap of soft puffs on a paper-cone trunk */
  const trees = [];
  for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 19 + Math.sqrt(r()) * 55; trees.push([Math.cos(a) * d, Math.sin(a) * d, .8 + r() * .9 + d * .012]); }
  const puffs = [[0, 2.35, 0, .82], [.62, 2.0, .12, .56], [-.6, 2.05, .16, .58], [.3, 2.85, .1, .54], [-.32, 2.8, .05, .56], [.05, 1.85, .45, .54], [.02, 3.2, 0, .4], [.72, 2.5, .05, .42], [-.74, 2.5, 0, .4]];
  const grove = (list, to) => {
    many(new T.CylinderGeometry(.3, .07, 1.9, 10), std('#fffaf2', { roughness: .8 }), list.map(([x, z, s]) => [x, GROUND + .95 * s, z, s]), to);
    CANDY.forEach((c, k) => {
      const mine = list.filter((_, i) => i % 3 === k);
      many(new T.SphereGeometry(1, 12, 8), std(c, { roughness: 1, emissive: c, emissiveIntensity: .22, fog: false }), mine.flatMap(([x, z, s]) => puffs.map(([a, b, d, q]) => [x + a * s, GROUND + b * s, z + d * s, q * s])), to);
    });
  };
  grove(trees.filter(([, z]) => z < 6), scene); grove(trees.filter(([, z]) => z >= 6), front);

  /* ── striped tents with flags ── */
  const tent = (x, z, s, a, b) => {
    const t = new T.Group(); t.position.set(x, GROUND, z); t.scale.setScalar(s); t.rotation.y = x; (z > 6 ? front : scene).add(t);
    const P = [], C = [], c = new T.Color(), rows = [[0, 1.5], [1.35, 1.58], [1.36, 1.8], [2.0, 1.05], [2.7, .5], [3.5, .04]];
    for (let i = 0; i < 24; i++) for (let j = 0; j < rows.length - 1; j++) {
      c.set(Math.floor(i / 2) % 2 ? a : b); const at = (k, n) => [Math.sin(n / 24 * TAU) * rows[k][1], rows[k][0], Math.cos(n / 24 * TAU) * rows[k][1]];
      [[j, i], [j, i + 1], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j + 1, i]].forEach(([k, n]) => { P.push(...at(k, n)); C.push(c.r, c.g, c.b); });
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); mesh(g, std('#fff', { vertexColors: true, roughness: .75, side: T.DoubleSide }), t);
    mesh(new T.CylinderGeometry(.03, .03, .9, 6), std(BROWN), t, 0, 3.9); const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(.75, .2); f.lineTo(0, .4); const flag = mesh(new T.ShapeGeometry(f), std(a, { side: T.DoubleSide }), t, 0, 3.92);
    moving.push((q) => { flag.rotation.y = Math.sin(q * 1.6 + x) * .5 - t.rotation.y; });
  };
  tent(-17.5, -13, 1.25, CORAL, LILAC); tent(18, -14, 1.35, ORANGE, LILAC); tent(-25, -26, 1.5, BUTTER, CORAL); tent(27, -30, 1.6, CORAL, BUTTER); tent(-9, -31, 1.4, LILAC, ORANGE); tent(10, -36, 1.5, BROWN, LILAC); tent(-42, -34, 1.8, ORANGE, LILAC); tent(44, -36, 1.8, BUTTER, LILAC);
  tent(-19, 17, 1.4, BUTTER, LILAC); tent(6, 27, 1.5, CORAL, LILAC); tent(24, 15, 1.4, ORANGE, BUTTER); tent(-10, 36, 1.7, LILAC, CORAL); tent(-38, 6.5, 1.7, CORAL, BUTTER);

  /* ── a Ferris wheel that really turns ── */
  const ferris = new T.Group(); ferris.position.set(-23.5, 4.4, -42); ferris.rotation.y = .32; scene.add(ferris);
  const spin = new T.Group(); ferris.add(spin); const frame = std(LILAC, { roughness: .5 }), gold = brass();
  [-.8, .8].forEach((z) => { mesh(new T.TorusGeometry(6.8, .11, 8, 72), frame, spin, 0, 0, z); mesh(new T.TorusGeometry(5.3, .06, 6, 60), frame, spin, 0, 0, z); });
  for (let i = 0; i < 6; i++) [-.8, .8].forEach((z) => { mesh(new T.CylinderGeometry(.06, .06, 13.6, 6), frame, spin, 0, 0, z).rotation.z = i / 6 * Math.PI; });
  mesh(new T.CylinderGeometry(.6, .6, 2.2, 20).rotateX(Math.PI / 2), gold, ferris);
  [-1.25, 1.25].forEach((z) => [-1, 1].forEach((s) => { mesh(new T.CylinderGeometry(.14, .2, 8.4, 8), std(BROWN), ferris, s * 1.7, -3.95, z).rotation.z = s * .42; }));
  const lamps = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; lamps.push([Math.cos(a) * 6.85, Math.sin(a) * 6.85, .95, BUTTER]); } const wheelLamps = points(lamps, .9, spin);
  const pods = Array.from({ length: 12 }, (_, i) => { const p = new T.Group(); ferris.add(p); const m = std([CORAL, ORANGE, BUTTER][i % 3], { roughness: .5 }); mesh(new T.CylinderGeometry(.72, .5, .75, 14), m, p, 0, -1.15); mesh(new T.ConeGeometry(.85, .5, 14), m, p, 0, -.1); mesh(new T.CylinderGeometry(.04, .04, 1, 6), gold, p, 0, -.6); return p; });
  moving.push((t) => { const a = t * .1; spin.rotation.z = a; pods.forEach((p, i) => { const k = a + i / 12 * TAU; p.position.set(Math.cos(k) * 6.8, Math.sin(k) * 6.8, 0); p.rotation.z = Math.sin(t * .8 + i) * .05; }); });

  /* ── strings of lights on poles around the path ── */
  const poles = [], wire = [], count = 14, at = (i) => { const a = i / count * TAU + .12; return [Math.sin(a) * 17, Math.cos(a) * 17]; };
  for (let i = 0; i < count; i++) {
    const [x, z] = at(i), [x2, z2] = at(i + 1); if (z > 3 || z2 > 3) continue;
    poles.push([x, GROUND + 2.6, z, 1]); poles.push([x2, GROUND + 2.6, z2, 1]);
    const c = new T.QuadraticBezierCurve3(new T.Vector3(x, GROUND + 5.1, z), new T.Vector3((x + x2) / 2, GROUND + 3.4, (z + z2) / 2), new T.Vector3(x2, GROUND + 5.1, z2));
    mesh(new T.TubeGeometry(c, 14, .025, 4), std(BROWN), scene); for (let k = 0; k <= 9; k++) { const v = c.getPoint(k / 9); wire.push([v.x, v.y - .14, v.z]); }
  }
  many(new T.CylinderGeometry(.07, .1, 5.2, 7), std(BROWN), poles);
  many(new T.SphereGeometry(.13, 10, 8), glow('#fff3c4'), wire.map((v) => [...v, 1]));

  /* ── fireworks over the Ferris wheel: every burst is worked out from the clock ── */
  const SHELLS = 7, SPARKS = 130, NEONS = ['#ff2bd6', '#00f0ff', '#eaff00', '#ff8a3d', '#b46bff', '#fff3c4'].map((c) => new T.Color(c));
  const sparks = points(Array.from({ length: SHELLS * SPARKS }, () => [0, -99, 0, '#000']), 1.5, scene), sp = sparks.geometry.attributes.position, sc = sparks.geometry.attributes.color;
  sparks.material.fog = false; sparks.frustumCulled = false; sparks.visible = false; sparks.renderOrder = -5;
  const aimAt = Array.from({ length: SPARKS }, (_, i) => { const y = 1 - 2 * (i + .5) / SPARKS, q = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * q, y, Math.sin(a) * q]; });
  let wideSky = 1;
  const fireworks = (t) => {
    for (let s = 0; s < SHELLS; s++) {
      const cycle = 3.1 + s * .23, k = Math.floor(t / cycle + s * .37), age = (t / cycle + s * .37 - k) * cycle, q = rng(1 + (k * 7919 + s * 104729 & 0xffffff)); q(); q();
      const x = -23.5 + (s % 3 ? (q() - .5) * 26 : 18 + q() * 34) * wideSky, y = 14 + q() * 12, z = -58, size = 6 + q() * 5, c = NEONS[Math.floor(q() * 6)], c2 = NEONS[Math.floor(q() * 6)], rise = .7;
      for (let i = 0; i < SPARKS; i++) {
        const n = s * SPARKS + i, u = age - rise;
        if (u < 0) { const e = age / rise, trail = Math.max(0, e - i * .012); sp.setXYZ(n, x, GROUND + (y - GROUND) * (1 - (1 - trail) * (1 - trail)), z); const f = i < 22 ? (1 - i / 22) * .8 : 0; sc.setXYZ(n, f, f * .85, f * .6); continue; }
        const far = size * (1 - Math.exp(-u * 2.6)) * (i % 4 ? 1 : .55), d = aimAt[i], fade = Math.max(0, 1 - u / 2.1), f = fade * fade * 2.2 * (u > .9 ? .6 + .4 * Math.sin(u * 34 + i * 7) : 1), h = i % 4 ? c : c2;
        sp.setXYZ(n, x + d[0] * far, y + d[1] * far - u * u * 1.1, z + d[2] * far); sc.setXYZ(n, h.r * f, h.g * f, h.b * f);
      }
    }
    sp.needsUpdate = sc.needsUpdate = true;
  };
  let dark = 0;

  /* drifting sparkles in the warm air */
  const motes = [], seeds = [];
  for (let i = 0; i < 120; i++) { motes.push([(r() - .5) * 34, r() * 13 - 1, (r() - .4) * 26, [BUTTER, '#ffffff', LILAC][i % 3]]); seeds.push(r() * TAU); }
  const m = points(motes, .22, scene), p = m.geometry.attributes.position;

  return {
    tick(t, still) {
      sparks.visible = dark > .5 && !still; if (sparks.visible) fireworks(t);
      moving.forEach((f) => f(t));
      for (let i = 0; i < p.count; i++) { p.setY(i, (motes[i][1] + 1 + t * .16) % 13 - 1); p.setX(i, motes[i][0] + Math.sin(t * .5 + seeds[i]) * .5); }
      p.needsUpdate = true;
    },
    night(k) {
      dark = k; dusk.forEach(([c, day, night]) => c.copy(day).lerp(night, k)); sun.value = 1 - k;
      field.material.size = 1.5 + k * .9; spill.material.opacity = k * .5; wheelLamps.material.size = .9 + k * .8;
    },
    riding(on) { front.visible = on; },
    /* a phone sees a narrow slice of sky, so bring the best bits into it */
    frame(side, tall) {
      wideSky = 1 - tall * .55;
      planet.position.x = side ? 27 : 27 - tall * 14; planet.position.y = 27 - tall * .5; planet.scale.setScalar(1 - tall * .3);
      balloons[0].userData.x = -12.4 + tall * 6.2; balloons[1].userData.x = 14.8 - tall * 6.6;
      balloons[0].scale.setScalar(1.95 - tall * .75); balloons[1].scale.setScalar(2.1 - tall * .7);
    }
  };
}

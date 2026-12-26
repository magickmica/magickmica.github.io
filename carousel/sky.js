/* The dream sky: what you see once you've climbed on. A candy-coloured galaxy, ribbons of
   northern lights, a big moon, star whales, paper lanterns, shooting stars, and a
   constellation for every ride that draws itself as you go past.
   show(k) fades it in (0 on the ground, 1 in the seat); night(k) takes it to neon. */
import * as T from './vendor/three.js';
import { mesh, std, glow, canvasTex, rng } from './models.js';
import { CANDY, LILAC, BUTTER } from './palette.js';

const TAU = Math.PI * 2;
const attr = (g, name, list, size) => g.setAttribute(name, new T.Float32BufferAttribute(list, size));
/* a spot in the sky: a is the way round (0 is behind the viewer on the ground), up is the height, both in radians */
const at = (a, up, far) => new T.Vector3(Math.sin(a) * Math.cos(up) * far, Math.sin(up) * far, Math.cos(a) * Math.cos(up) * far);

/* one drawing per ride, in the order they stand on the carousel: strokes of [x, y], about -1 to 1 */
const loop = (n, r, x = 0, y = 0, q = 1, from = 0, to = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * r * q]; });
export const SIGNS = {
  signatures: [[[0, -.6], [-.5, -.45], [-1, -.6], [-1, .5], [-.5, .65], [0, .5], [.5, .65], [1, .5], [1, -.6], [.5, -.45], [0, -.6], [0, .5]]],
  senior: [[[-1, .25], [0, .7], [1, .25], [0, -.2], [-1, .25]], [[-.55, .02], [-.55, -.45], [0, -.7], [.55, -.45], [.55, .02]], [[1, .25], [1, -.55]]],
  galaxy: [loop(9, .55), [[-.5, .25], [-1.1, -.1], [-.8, -.4], [0, -.2], [.8, .2], [1.1, .45], [.8, .5], [.5, .3]]],
  butterfly: [[[0, -.6], [0, .45]], [[0, .2], [-.6, .85], [-1, .5], [-.7, .05], [0, -.05], [-.65, -.3], [-.55, -.8], [0, -.4]], [[0, .2], [.6, .85], [1, .5], [.7, .05], [0, -.05], [.65, -.3], [.55, -.8], [0, -.4]]],
  constellation: [[[-1, .55], [-.55, .6], [-.2, .35], [.15, .1], [.25, -.45], [.9, -.5], [1, .1], [.15, .1]]],
  time: [[[-.6, .85], [.6, .85], [.45, .45], [0, 0], [.45, -.45], [.6, -.85], [-.6, -.85], [-.45, -.45], [0, 0], [-.45, .45], [-.6, .85]]],
  retro: [[[-.85, .75], [.85, .75], [.85, -.35], [-.85, -.35], [-.85, .75]], [[-.35, -.35], [-.5, -.8], [.5, -.8], [.35, -.35]]],
  locker: [[[-.55, -.95], [-.55, .95], [.55, .95], [.55, -.95], [-.55, -.95]], [[-.25, .65], [.25, .65]], [[-.25, .42], [.25, .42]], [...loop(6, .13, .3, -.05)]],
  necklace: [[[0, .4], [-.4, .75], [-.85, .5], [-.75, -.1], [0, -.9], [.75, -.1], [.85, .5], [.4, .75], [0, .4]], [[0, .4], [.14, .1], [-.14, -.2], [.12, -.5], [0, -.9]]],
  cursor: [[[-.5, .95], [-.5, -.6], [-.1, -.25], [.2, -.9], [.5, -.75], [.2, -.12], [.7, -.05], [-.5, .95]]],
  chocolate: [[[-.75, 0], [-.45, -.85], [.45, -.85], [.75, 0], [-.75, 0], [-.7, .4], [-.3, .5], [-.2, .8], [.2, .8], [.35, .5], [.7, .4], [.75, 0]]],
  tree: [[[0, 1], [-.4, .4], [-.2, .4], [-.65, -.15], [-.4, -.15], [-.85, -.7], [.85, -.7], [.4, -.15], [.65, -.15], [.2, .4], [.4, .4], [0, 1]], [[-.15, -.7], [-.15, -1], [.15, -1], [.15, -.7]]]
};

export function dreamSky(scene, ids) {
  const sky = new T.Group(); sky.visible = false; scene.add(sky);
  const r = rng(2026), U = { t: { value: 0 }, m: { value: 0 }, n: { value: 0 } };
  const shader = (o, uniforms = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, ...o, uniforms: { ...U, ...uniforms }, fragmentShader: 'uniform float t, m, n;\n' + o.fragmentShader });   /* colours here are written the way they look on screen */
  const PIC = 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const board = (size, mat, a, up, far, order) => { const b = mesh(new T.PlaneGeometry(size, size), mat, sky); b.position.copy(at(a, up, far)); b.lookAt(0, 2, 0); b.renderOrder = order; return b; };

  /* ── the galaxy and the northern lights, painted from one small cloud picture that tiles ── */
  const cloud = canvasTex(256, 256, (g) => {
    const q = rng(9), d = g.createImageData(256, 256), sum = new Float32Array(65536);
    [4, 8, 16, 32].forEach((c, o) => {
      const v = Array.from({ length: c * c }, q), s = 256 / c;
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        const X = Math.floor(x / s), Y = Math.floor(y / s), e = (k) => k * k * (3 - 2 * k), a = e(x / s - X), b = e(y / s - Y), p = (i, j) => v[(Y + j) % c * c + (X + i) % c];
        sum[y * 256 + x] += ((p(0, 0) * (1 - a) + p(1, 0) * a) * (1 - b) + (p(0, 1) * (1 - a) + p(1, 1) * a) * b) * .5 / (1 << o);
      }
    });
    sum.forEach((v, i) => { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = Math.max(0, Math.min(255, (v / .94 - .5) * 430 + 128)); d.data[i * 4 + 3] = 255; }); g.putImageData(d, 0, 0);
  });
  cloud.wrapS = cloud.wrapT = T.RepeatWrapping; cloud.colorSpace = '';
  mesh(new T.SphereGeometry(172, 48, 32), shader({
    side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform sampler2D cloud;
      float puff(vec2 p){ return textureGrad(cloud, p, vec2(.002), vec2(.002)).r; }
      vec3 ribbon(float a, float h, float base, float tall, float s, vec3 lo, vec3 hi){
        float w = puff(vec2(a * 2. + t * .006 * s, s * .31 + t * .004)) - .5, f = base + w * .16 + sin(a * 18.85 + t * .13 * s + s * 4.) * .035;
        float k = (h - f) / tall, edge = smoothstep(-.03, .05, k) * exp(-max(k, 0.) * 2.6);
        float comb = .55 + .45 * puff(vec2(a * 22. + w * 3. + t * .012 * s, h * .12 + s));
        return mix(lo, hi, clamp(k * 1.3, 0., 1.)) * edge * comb * smoothstep(.12, .62, puff(vec2(a * 3. - t * .005, s * .77)));
      }
      void main(){
        vec3 v = normalize(d); float h = v.y, a = atan(v.x, v.z) / 6.2831853;
        vec3 day = mix(vec3(1., .86, .56), vec3(1., .56, .74), smoothstep(.0, .17, h)); day = mix(day, vec3(.56, .52, .93), smoothstep(.14, .36, h)); day = mix(day, vec3(.17, .24, .68), smoothstep(.32, .8, h));
        vec3 dark = mix(vec3(.55, .05, .42), vec3(.13, .03, .38), smoothstep(.0, .2, h)); dark = mix(dark, vec3(.01, .008, .09), smoothstep(.18, .7, h));
        vec3 k = mix(day, dark, n);
        /* the galaxy: a tilted river of coloured cloud, folded over itself so it swirls */
        vec2 p = vec2(a * 2., h * .55); vec2 q = vec2(puff(p + t * .0012), puff(p + vec2(.4, .7) - t * .001)) - .5;
        float river = exp(-pow((h - .42 - sin(a * 6.2831853 + .6) * .16 + q.x * .2) * 3.6, 2.)), c1 = puff(p * 1.5 + q * .42), c2 = puff(p * 2.5 - q * .5 + .3);
        vec3 pink = mix(vec3(1., .55, .8), vec3(1., .08, .62), n), blue = mix(vec3(.5, .86, 1.), vec3(.05, .55, 1.), n), gold = mix(vec3(1., .95, .7), vec3(1., .75, .35), n);
        vec3 neb = mix(blue, pink, smoothstep(.3, .7, c1)); neb = mix(neb, gold, smoothstep(.55, .95, c2) * .8);
        k = mix(k, neb, river * smoothstep(.18, .85, c1 * .6 + c2 * .5) * (.72 - n * .02));
        k += river * pow(c1 * c2, 2.) * .55 * gold * (1.1 - k);
        /* the northern lights */
        vec3 l = ribbon(a, h, .2, .34, 1., mix(vec3(.5, 1., .86), vec3(0., 1., .62), n), mix(vec3(.6, .5, 1.), vec3(.55, .1, 1.), n))
               + ribbon(a, h, .33, .3, -1.7, mix(vec3(1., .62, .85), vec3(1., .1, .75), n), mix(vec3(.45, .75, 1.), vec3(.05, .6, 1.), n));
        k += l * (1.05 - k) * (.62 + n * .4);
        gl_FragColor = vec4(k, m);
      }` }, { cloud: { value: cloud } }), sky).renderOrder = -18.6;

  /* ── stars that twinkle, some with four long points ── */
  const P = [], S = [], C = [], tint = new T.Color();
  for (let i = 0; i < 900; i++) { const a = r() * TAU, up = Math.asin(.1 + r() * .88), p = at(a, up, 166); P.push(p.x, p.y, p.z); const big = i % 15 === 0; S.push(big ? 34 + r() * 30 : 4 + r() * 9, r() * TAU, big ? 1 : 0); tint.set(['#ffffff', '#ffe9b8', '#ffd3ec', '#cfeeff'][i % 4]); C.push(tint.r, tint.g, tint.b); }
  const sg = new T.BufferGeometry(); attr(sg, 'position', P, 3); attr(sg, 'star', S, 3); attr(sg, 'tone', C, 3);
  const scale = { value: 1 };
  const twinkles = new T.Points(sg, shader({ blending: T.AdditiveBlending,
    vertexShader: 'attribute vec3 star, tone; uniform float t, scale; varying vec3 c; varying float big; void main(){ big = star.z; float w = .5 + .5 * sin(t * (1. + fract(star.y * 7.) * 1.6) + star.y * 9.); c = tone * (.35 + .65 * w); gl_PointSize = star.x * (.7 + .3 * w) * scale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 c; varying float big; void main(){ vec2 p = abs(gl_PointCoord * 2. - 1.); float l = length(p), s = exp(-l * l * 7.);
      s = mix(s, exp(-l * 9.) + .75 * (exp(-p.x * 26.) * (1. - p.y) + exp(-p.y * 26.) * (1. - p.x)) * max(0., 1. - l), big); gl_FragColor = vec4(c, s * m); }` }, { scale }), sky);
  sky.add(twinkles); twinkles.renderOrder = -18.4; twinkles.frustumCulled = false;

  /* ── a big storybook moon ── */
  const MOON = .5;
  board(110, shader({ vertexShader: PIC, fragmentShader: `varying vec2 u; uniform sampler2D cloud;
    float pit(vec2 p, vec2 c, float r){ float d = length(p - c) / r; return smoothstep(1., .8, d) * .5 - smoothstep(1.25, 1., d) * smoothstep(.85, 1., d) * .35; }
    void main(){ float l = length(u); vec2 p = u / .36; float disc = smoothstep(1., .985, length(p));
      float pits = pit(p, vec2(-.35, .35), .24) + pit(p, vec2(.3, .5), .14) + pit(p, vec2(.45, -.1), .2) + pit(p, vec2(-.1, -.45), .28) + pit(p, vec2(-.62, -.15), .13) + pit(p, vec2(.1, .1), .1) + pit(p, vec2(.35, -.6), .12);
      vec3 face = mix(vec3(1., .97, .86), vec3(1., .8, .84), smoothstep(.2, 1.3, length(p - vec2(-.35, .4))) * .9); face -= pits * vec3(.16, .3, .22) + (texture2D(cloud, p * .35).r - .5) * .1;
      vec3 air = mix(vec3(1., .93, .8), vec3(1., .5, .88), n); float glow = .62 * exp(-(l - .36) * 5.5) * smoothstep(1., .55, l) + .16 * exp(-pow((l - .62) * 22., 2.));
      gl_FragColor = vec4(mix(air, face, disc), max(disc, glow * step(.3, l)) * m); }` }, { cloud: { value: cloud } }), MOON, .36, 160, -18.2);

  /* ── two candy planets ── */
  const orbs = [[-.5, .4, 6.5, CANDY[0], '#fff4c9', '#ff9fd0', .5], [-1.75, .42, 4.4, '#ff9fc6', LILAC, BUTTER, -.4]].map(([a, up, s, c1, c2, c3, tip]) => {
    const o = new T.Group(); o.position.copy(at(a, up, 140)); o.rotation.set(.42, a, tip); sky.add(o);
    const wrap = canvasTex(256, 256, (g) => { for (let y = 0; y < 256; y++) { g.fillStyle = [c1, c2, c1, c3, c2, c1, c3, c1][Math.floor((y + Math.sin(y * .22) * 9) / 32 + 8) % 8]; g.fillRect(0, y, 256, 1); } });
    const ball = std('#fff', { map: wrap, roughness: 1, fog: false, transparent: true, emissive: '#fff', emissiveMap: wrap, emissiveIntensity: .35 }); mesh(new T.SphereGeometry(s, 40, 28), ball, o).renderOrder = -18;
    const shape = new T.Shape(); shape.absarc(0, 0, s * 1.9, 0, TAU); const hole = new T.Shape(); hole.absarc(0, 0, s * 1.4, 0, TAU); shape.holes.push(hole);
    const ring = glow(c3, { side: T.DoubleSide, transparent: true, fog: false }); mesh(new T.ShapeGeometry(shape, 72).rotateX(-Math.PI / 2), ring, o).renderOrder = -17.9;
    return [ball, ring];
  });

  /* ── a constellation for every ride ── */
  const LP = [], LS = [], DP = [], DS = [], seen = { value: ids.map(() => 0) }, away = ids.map((_, i) => i / ids.length * TAU + .06);
  const X = new T.Vector3(), Y = new T.Vector3(), O = new T.Vector3(), v = new T.Vector3(), e = new T.Vector3();
  ids.forEach((id, i) => {
    const up = .5 + (i % 2 ? .07 : -.04), size = 13.5; O.copy(at(away[i], up, 156)); X.set(-Math.cos(away[i]), 0, Math.sin(away[i])); Y.crossVectors(O, X).normalize(); if (Y.y < 0) Y.negate();
    const put = ([x, y], to) => to.copy(O).addScaledVector(X, x * size).addScaledVector(Y, y * size), strokes = SIGNS[id], all = strokes.reduce((s, k) => s + k.length - 1, 0); let done = 0;
    strokes.forEach((k) => k.forEach((p, j) => {
      put(p, v); DP.push(v.x, v.y, v.z); DS.push(i, (done + j) / all, r() * TAU);
      if (j === k.length - 1) { done += j; return; }
      const b = k[j + 1], dx = b[0] - p[0], dy = b[1] - p[1], l = Math.hypot(dx, dy), g = .022, side = [-dy / l * g, dx / l * g], pull = Math.min(.09, l * .25), A = [p[0] + dx / l * pull, p[1] + dy / l * pull], B = [b[0] - dx / l * pull, b[1] - dy / l * pull];
      [[A, 1, 0], [B, 1, 1], [B, -1, 1], [A, 1, 0], [B, -1, 1], [A, -1, 0]].forEach(([q, s, w]) => { put([q[0] + side[0] * s, q[1] + side[1] * s], e); LP.push(e.x, e.y, e.z); LS.push(i, (done + j + w) / all, s); });
    }));
  });
  const flag = `uniform float seen[${ids.length}];`;
  const lg = new T.BufferGeometry(); attr(lg, 'position', LP, 3); attr(lg, 'line', LS, 3);
  const lines = mesh(lg, shader({ side: T.DoubleSide, vertexShader: `attribute vec3 line; ${flag} varying vec3 l; varying float s; void main(){ l = line; s = seen[int(line.x + .5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: 'varying vec3 l; varying float s; void main(){ float on = smoothstep(l.y, l.y + .04, s * 1.05); gl_FragColor = vec4(mix(vec3(1.), vec3(.7, .97, 1.), n), on * (1. - l.z * l.z) * (.8 + .2 * sin(t * 2. - l.y * 12.)) * m); }' }, { seen }), sky); lines.renderOrder = -17.8; lines.frustumCulled = false;
  const dg = new T.BufferGeometry(); attr(dg, 'position', DP, 3); attr(dg, 'dot', DS, 3);
  const dots = new T.Points(dg, shader({ blending: T.AdditiveBlending, vertexShader: `attribute vec3 dot; ${flag} uniform float t, scale; varying float on; void main(){ float s = seen[int(dot.x + .5)]; float hit = smoothstep(dot.y - .02, dot.y + .03, s * 1.05); on = .25 + .75 * hit; gl_PointSize = (9. + hit * (17. + 5. * sin(t * 2.4 + dot.z * 3.))) * scale; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: 'varying float on; void main(){ vec2 p = abs(gl_PointCoord * 2. - 1.); float l = length(p); gl_FragColor = vec4(1., .95, .8, (exp(-l * l * 16.) * 1.6 + exp(-l * 4.) * .35 * (1. - l)) * on * m * step(l, 1.)); }' }, { seen, scale }), sky);
  sky.add(dots); dots.renderOrder = -17.7; dots.frustumCulled = false;

  /* ── shooting stars: each is a thin streak that knows its own timetable ── */
  const dash = new T.PlaneGeometry(1, 1), streaks = Array.from({ length: 4 }, (_, i) => {
    const life = { value: 0 }, s = mesh(dash, shader({ side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: PIC, fragmentShader: `varying vec2 u; uniform float life; void main(){ float k = u.x * .5 + .5, w = 1. - abs(u.y); vec3 c = mix(vec3(.55, .8, 1.), vec3(1., .97, .85), k);
      gl_FragColor = vec4(c, (pow(k, 2.2) * pow(w, 3.) * smoothstep(1., .97, k) + exp(-pow((k - .965) * 60., 2.) - pow(u.y * 2.2, 2.)) * 1.5) * life * m); }` }, { life }), sky);
    s.renderOrder = -17.6; s.frustumCulled = false; return { s, life, i };
  });
  const fly = (t, facing) => streaks.forEach(({ s, life, i }) => {
    const every = 3.4 + i * 1.3, k = t / every + i * .29, n = Math.floor(k), age = (k - n) * every, q = rng(1 + (n * 7919 + i * 104729 & 0xffffff)); q(); q();
    if (s.userData.n !== n) { s.userData.n = n; s.userData.a = facing + (q() - .62) * 1.5; s.userData.up = .42 + q() * .28; s.userData.way = q() < .5 ? -1 : 1; }
    const long = .95, u = Math.min(1, age / long); s.visible = age < long; if (!s.visible) return;
    const { a, up, way } = s.userData, p = at(a + way * u * .42, up - u * .2, 150), p2 = at(a + way * (u * .42 + .01), up - (u + .024) * .2, 150);
    X.copy(p2).sub(p).normalize(); Y.crossVectors(p, X).normalize(); O.crossVectors(X, Y); s.matrixAutoUpdate = false;
    const len = 34 * Math.min(1, u * 4); s.matrix.makeBasis(X.clone().multiplyScalar(len), Y.multiplyScalar(2.2), O).setPosition(p.addScaledVector(X, -len / 2)); life.value = Math.min(1, (1 - u) * 3);
  });

  /* ── star whales ── */
  const WP = [], WN = [], WK = [];
  const part = (g, k) => { g.computeVertexNormals(); const f = g.toNonIndexed(), p = f.attributes.position, q = f.attributes.normal; for (let i = 0; i < p.count; i++) { WP.push(p.getX(i), p.getY(i), p.getZ(i)); WN.push(q.getX(i), q.getY(i), q.getZ(i)); WK.push(k); } };
  const shape = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); return g; };
  const knots = [[0, .02], [.02, .36], [.07, .66], [.15, .88], [.28, 1.04], [.42, 1], [.58, .74], [.74, .42], [.88, .2], [1, .09]];
  const girth = (u) => { let i = 0; while (i < knots.length - 2 && knots[i + 1][0] < u) i++; const [a, b] = [knots[i], knots[i + 1]], k = (u - a[0]) / (b[0] - a[0]), h = b[0] - a[0], sl = (j) => { const p = knots[Math.max(0, j - 1)], n = knots[Math.min(knots.length - 1, j + 1)]; return (n[1] - p[1]) / (n[0] - p[0]); }; const k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a[1] + (k3 - 2 * k2 + k) * h * sl(i) + (3 * k2 - 2 * k3) * b[1] + (k3 - k2) * h * sl(i + 1); };
  part(shape(new T.CylinderGeometry(1, 1, 1, 40, 56, true), (x, y, z) => { const w = .5 - y, u = Math.pow(w, 1.25), g = Math.max(.02, girth(u)), low = z < 0 ? 1.02 : .86; return [2.7 - u * 5.4, z * g * low + u * u * .5 - (u < .3 ? (1 - u / .3) * .1 : 0), x * g * .92]; }), 0);
  [-1, 1].forEach((s) => {
    part(shape(new T.SphereGeometry(1, 20, 14), (x, y, z) => { const o = (z + 1) / 2, wide = .42 * (1 - o * .55); return [-2.75 + x * wide - o * o * .75 + .1, .5 + y * .07 + o * .12, s * o * 1.55]; }), 0);
    part(shape(new T.SphereGeometry(1, 18, 12), (x, y, z) => { const o = (z + 1) / 2; return [1.15 + x * .36 * (1 - o * .5) - o * o * .8, -.42 + y * .07 - o * .42, s * (.72 + o * 1.45)]; }), s);
  });
  part(shape(new T.SphereGeometry(1, 14, 10), (x, y, z) => { const o = (y + 1) / 2; return [-1.0 + x * .3 * (1 - o * .6) - o * .22, .62 + o * .42, z * .06]; }), 0);
  const wg = new T.BufferGeometry(); attr(wg, 'position', WP, 3); attr(wg, 'normal', WN, 3); attr(wg, 'fin', WK, 1);
  /* way round, height, distance, size, speed, beat */
  const POD = [[-1.2, 17.5, 42, 3.1, -.06, 0], [-.92, 11.5, 38, 1.35, -.06, 1.6], [1.7, 20, 50, 3.3, -.045, 3.1]];
  const pod = POD.map(([, , , size, , beat]) => {
    const w = mesh(wg, shader({ depthWrite: true, vertexShader: `attribute float fin; uniform float t, beat; varying vec3 p, nn, eye;
      void main(){ p = position; vec3 q = position, nv = normal; float s = t * 1.5 + beat, back = clamp((1.6 - q.x) / 4.6, 0., 1.);
        q.y += sin(s - back * 2.6) * back * back * .62; nv.x += cos(s - back * 2.6) * back * .25; if (fin != 0.) { float o = abs(q.z) - .72; q.y += sin(s * .8 + .7) * o * .38; }
        vec4 e = modelViewMatrix * vec4(q, 1.); eye = -normalize(e.xyz); nn = normalize(normalMatrix * nv); gl_Position = projectionMatrix * e; }`,
      fragmentShader: `varying vec3 p, nn, eye; float hash(vec3 q){ return fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){ vec3 no = normalize(nn); float up = p.y - (2.7 - p.x) * (2.7 - p.x) * .017, rim = pow(1. - abs(dot(no, normalize(eye))), 2.2), side = abs(p.z);
        float belly = smoothstep(-.02, -.24, up + (p.x > 1.2 ? (p.x - 1.2) * -.1 : 0.)) * smoothstep(-1.6, -.2, p.x);
        vec3 back = mix(vec3(.2, .3, .82), vec3(.62, .38, .88), smoothstep(1.8, -2.6, p.x)); back = mix(back, mix(vec3(.1, .08, .5), vec3(.5, .04, .6), smoothstep(1.8, -2.6, p.x)), n);
        float groove = .82 + .18 * smoothstep(.1, .5, abs(fract(p.z * 5.5 + .5) - .5) * 2.); vec3 pale = mix(vec3(1., .86, .93), vec3(.72, .62, 1.), n) * mix(1., groove, smoothstep(-.6, .4, p.x));
        vec3 c = mix(back * (.75 + .45 * smoothstep(-.6, .9, no.y)), pale, belly);
        vec3 cell = floor(p * 7.), f = fract(p * 7.) - .5; float h = hash(cell); f += (vec3(hash(cell + 3.), hash(cell + 5.), hash(cell + 8.)) - .5) * .5;
        c += (1. - belly) * step(.8, h) * smoothstep(.24, .02, length(f)) * (.65 + .35 * sin(t * 3. + h * 60.)) * vec3(1., .95, .8);
        c = mix(c, vec3(1., .8, .95), rim * .75); c += rim * mix(vec3(.1, .2, .3), vec3(0., .55, .75), n);
        vec2 e = vec2(p.x - 1.62, up + .06); float eyeR = length(e), on = step(.3, side); c = mix(c, vec3(.1, .05, .2), on * smoothstep(.115, .095, eyeR)); c = mix(c, vec3(1.), on * smoothstep(.045, .03, length(e - vec2(.035, .04))));
        float smile = abs(up + .3 - (p.x - 1.5) * (p.x - 1.5) * .22) ; c = mix(c, vec3(.3, .15, .5), .75 * on * smoothstep(.03, .012, smile) * step(1.35, p.x) * step(p.x, 2.35));
        c = mix(c, vec3(1., .62, .78), .55 * on * smoothstep(.17, .05, length(vec2(p.x - 1.38, up + .24))));
        gl_FragColor = vec4(c, m); }` }, { beat: { value: beat } }), sky); w.scale.setScalar(size); w.frustumCulled = false; w.renderOrder = 1; return w;
  });
  /* the stardust each one leaves behind */
  const TP = [], TW = [], TQ = []; POD.forEach(([a, y, far, size, speed], i) => { for (let k = 0; k < 150; k++) { TP.push(0, 0, 0); TW.push(a, y, far, size); TQ.push(speed, r(), r() * TAU, r()); } });
  const tg = new T.BufferGeometry(); attr(tg, 'position', TP, 3); attr(tg, 'who', TW, 4); attr(tg, 'dust', TQ, 4);
  const dust = new T.Points(tg, shader({ blending: T.AdditiveBlending, vertexShader: `attribute vec4 who, dust; uniform float t, scale; varying float f; varying vec3 c;
    void main(){ float k = fract(dust.y + t * .06), lag = (2.4 + k * 9.) * who.w / who.z, a = who.x + t * dust.x + lag, s = who.w * (.25 + k * .9) * dust.w;
      vec3 q = vec3(sin(a) * who.z, who.y + sin(t * .3 + who.x * 3. - lag) * 1.2 + who.w * .4 + cos(dust.z) * s, cos(a) * who.z) + vec3(sin(a), 0., cos(a)) * sin(dust.z) * s;
      f = (1. - k) * (.5 + .5 * sin(t * 4. + dust.z * 9.)); c = mix(vec3(1., .92, .7), vec3(1., .6, .88), dust.w); gl_PointSize = (7. + dust.w * 13.) * scale; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`,
    fragmentShader: 'varying float f; varying vec3 c; void main(){ vec2 p = abs(gl_PointCoord * 2. - 1.); float l = length(p); gl_FragColor = vec4(c, (exp(-l * l * 9.) + .5 * (exp(-p.x * 18.) + exp(-p.y * 18.)) * max(0., 1. - l)) * f * m); }' }, { scale }));
  sky.add(dust); dust.frustumCulled = false; dust.renderOrder = 2;

  /* ── paper lanterns floating up ── */
  const LAMPS = 64, lamp = [], spin = new T.Object3D();
  const paper = shader({ vertexShader: 'varying vec3 p, nn, eye; void main(){ p = position; vec4 e = modelViewMatrix * instanceMatrix * vec4(position, 1.); eye = -normalize(e.xyz); nn = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * e; }',
    fragmentShader: 'varying vec3 p, nn, eye; void main(){ float d = abs(dot(normalize(nn), normalize(eye))), k = clamp(p.y + .5, 0., 1.); vec3 c = mix(vec3(1., .93, .6), mix(vec3(1., .5, .42), vec3(1., .32, .5), n), smoothstep(.0, 1., k)); c = mix(c * .82, c + .22, d); gl_FragColor = vec4(c, m); }', depthWrite: true });
  const bag = new T.InstancedMesh(shape(new T.CylinderGeometry(.36, .27, 1, 14, 6), (x, y, z) => { const b = 1 + .16 * Math.cos(y * 2.6); return [x * b, y, z * b]; }), paper, LAMPS); bag.frustumCulled = false; bag.renderOrder = 1; sky.add(bag);
  bag.geometry.computeVertexNormals();
  for (let i = 0; i < LAMPS; i++) lamp.push([r() * TAU, 20 + r() * 38, r() * 30, .55 + r() * .5, r() * TAU]);
  const gp = [], gs = []; lamp.forEach(([, , , , w], i) => { gp.push(0, 0, 0); gs.push(i, w); });
  const hg = new T.BufferGeometry(); attr(hg, 'position', gp, 3); attr(hg, 'who', gs, 2);
  const auras = new T.Points(hg, shader({ blending: T.AdditiveBlending, vertexShader: 'attribute vec2 who; uniform float t, scale; varying float f; void main(){ f = .8 + .2 * sin(t * 5. + who.y * 9.); vec4 e = modelViewMatrix * vec4(position, 1.); gl_PointSize = min(150., 2900. / -e.z) * scale; gl_Position = projectionMatrix * e; }',
    fragmentShader: 'varying float f; void main(){ float l = length(gl_PointCoord * 2. - 1.); gl_FragColor = vec4(1., .62, .32, pow(max(0., 1. - l), 2.4) * (.38 + n * .3) * f * m); }' }, { scale })); sky.add(auras); auras.frustumCulled = false; auras.renderOrder = 2;
  const rise = (t) => {
    const p = hg.attributes.position;
    lamp.forEach(([a, far, y, s, w], i) => { const h = (y + t * (.35 + s * .3)) % 32, q = a + Math.sin(t * .11 + w) * .06, k = Math.min(1, h / 2.5, (32 - h) / 5); spin.position.set(Math.sin(q) * far, h - .5, Math.cos(q) * far); spin.rotation.set(Math.sin(t * .7 + w) * .1, w, Math.cos(t * .6 + w) * .1); spin.scale.setScalar(s * 1.5 * k + .0001); spin.updateMatrix(); bag.setMatrixAt(i, spin.matrix); p.setXYZ(i, spin.position.x, spin.position.y - .2 * s, spin.position.z); });
    bag.instanceMatrix.needsUpdate = p.needsUpdate = true;
  };

  return {
    /* facing: the way the rider is looking. pixels: how tall the picture is, so stars keep their size */
    tick(t, dt, k, still, facing, pixels) {
      sky.visible = k > .01; if (!sky.visible) { seen.value.fill(0); return; }
      U.t.value = t; U.m.value = k; scale.value = pixels / 800; orbs.flat().forEach((m) => { m.opacity = k; });
      seen.value = seen.value.map((s, i) => { let off = (away[i] - facing) % TAU; if (off > Math.PI) off -= TAU; if (off < -Math.PI) off += TAU; return still ? 1 : Math.abs(off) < .85 && k > .9 ? Math.min(1, s + dt / 1.9) : Math.max(0, s - dt / 5); });
      pod.forEach((w, i) => { const [a, y, far, , speed] = POD[i], q = a + t * speed; w.position.set(Math.sin(q) * far, y + Math.sin(t * .3 + a * 3) * 1.2, Math.cos(q) * far); w.rotation.set(0, q + Math.PI, Math.cos(t * .3 + a * 3) * .07, 'YXZ'); });
      rise(t); if (still) streaks.forEach(({ s }) => { s.visible = false; }); else fly(t, facing);
    },
    night(k) { U.n.value = k; }
  };
}

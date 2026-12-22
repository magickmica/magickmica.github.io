/* The Tiny World: the fairground rolled up into a little planet, with a building for every tool.
   It turns with the same number the carousel does: building i is on top when turn = -i * STEP. */
import * as T from './vendor/three.js';
import { RIDES } from './rides.js';
import { MODELS, mesh, std, brass, glow, halo, points, canvasTex, dotTex, rng, signTex } from './models.js';
import { LILAC, CORAL, ORANGE, BUTTER, BROWN, CANDY } from './palette.js';

const TAU = Math.PI * 2, STEP = TAU / RIDES.length, R = 9;

export function tinyWorld(env) {
  const scene = new T.Scene(), r = rng(41), dusk = [], v = new T.Vector3();
  const dims = (c, night) => dusk.push([c, c.clone(), new T.Color(night)]);
  scene.environment = env;
  const sun = new T.DirectionalLight('#fff6ee', 2.3); sun.position.set(8, 12, 18); scene.add(sun);
  const back = new T.DirectionalLight(CORAL, 1.2); back.position.set(-12, 2, -8); scene.add(back);
  const fill = new T.HemisphereLight('#f0e6ff', '#c79ab8', 1.2); scene.add(fill);

  /* ── sky ── */
  const sky = { a: { value: new T.Color('#ffd9c2') }, b: { value: new T.Color('#f3d3f0') }, c: { value: new T.Color('#a9b8f0') } };
  dims(sky.a.value, '#a01f92'); dims(sky.b.value, '#3b1580'); dims(sky.c.value, '#0b0530');
  mesh(new T.SphereGeometry(160, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: sky,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a, b, c; void main(){ float h = normalize(d).y; vec3 k = mix(a, b, smoothstep(-.22, .02, h)); gl_FragColor = vec4(mix(k, c, smoothstep(.02, .3, h)), 1.);
      #include <colorspace_fragment>
    }` }), scene).renderOrder = -10;
  const stars = points(Array.from({ length: 500 }, () => { const a = r() * TAU, y = r() * 1.5 - .6, q = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * q * 140, y * 140, Math.sin(a) * q * 140, ['#ffffff', '#ffd9f2', '#d9f4ff'][Math.floor(r() * 3)]]; }), 1.1, scene);

  const planet = new T.Group(); planet.position.y = -R; scene.add(planet);

  /* ── honeycomb ground: one six-sided tile on every point of a finely cut ball ── */
  const spots = new Map(), cut = new T.IcosahedronGeometry(1, 11).attributes.position;
  for (let i = 0; i < cut.count; i++) { v.fromBufferAttribute(cut, i).normalize(); const key = [v.x, v.y, v.z].map((n) => Math.round(n * 500)).join(); if (!spots.has(key)) spots.set(key, v.clone()); }
  const dots = [...spots.values()], black = new Set(), x = new T.Vector3(), z = new T.Vector3(), place = new T.Matrix4(), size = new T.Vector3();
  const ink = glow('#17131a'); mesh(new T.SphereGeometry(R - .03, 64, 48), ink, planet);
  const tile = new T.InstancedMesh(new T.CylinderGeometry(1, 1.06, .1, 6), std('#fffdfb', { roughness: .45 }), dots.length); tile.frustumCulled = false; planet.add(tile);
  dots.forEach((d, i) => {
    const by = dots.map((e, k) => [d.distanceToSquared(e), k]).filter(([q]) => q < .05 && q > 0).sort((a, b) => a[0] - b[0]).slice(0, 6);
    if (!by.some(([, k]) => black.has(k)) && i % 7 !== 3) black.add(i);
    const gap = Math.sqrt(by.reduce((s, [q]) => s + q, 0) / by.length) * R;
    /* turn it so its flat sides face the tiles next to it */
    x.copy(dots[by[0][1]]).sub(d); x.addScaledVector(d, -x.dot(d)).normalize(); z.crossVectors(x, d).normalize();
    const s = black.has(i) ? 0 : gap / Math.sqrt(3) * .93; size.set(s, s ? 1 : 0, s);
    place.makeBasis(x, d, z).scale(size).setPosition(d.x * R, d.y * R, d.z * R); tile.setMatrixAt(i, place);
  });

  /* stand something on the ground: roll is the way round (0 is the top), lean is towards the viewer */
  const stand = (roll, lean, deep = 0) => { const a = new T.Group(), b = new T.Group(); a.rotation.z = -roll; b.rotation.x = lean; b.position.y = 0; a.add(b); planet.add(a); const c = new T.Group(); c.position.y = R - deep; b.add(c); return c; };

  /* ── a building for every tool, with its ride on the roof ── */
  const b = brass(), cream = std('#fff6ec', { roughness: .6 }), pane = glow('#ffe7a0'), wood = std(BROWN, { roughness: .7 });
  const homes = RIDES.map((ride, i) => {
    const at = stand(i * STEP, i % 2 ? -.07 : .07, .08), round = i % 3 !== 1, tint = std(ride.color === LILAC ? '#c9a5e6' : ride.color, { roughness: .5 }), other = std(CANDY[i % 3], { roughness: .6 });
    mesh(new T.CylinderGeometry(1.62, 1.75, .24, 40), tint, at, 0, .1); mesh(new T.TorusGeometry(1.62, .05, 8, 48).rotateX(Math.PI / 2), b, at, 0, .22);
    const tall = 1.75 + (i % 3) * .18, wall = round ? new T.CylinderGeometry(1.16, 1.22, tall, i % 3 ? 8 : 40).rotateY(Math.PI / 8) : new T.BoxGeometry(2.15, tall, 1.9), face = round ? 1.15 : .97;
    const stripes = canvasTex(512, 64, (g, w, h) => { for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? '#fff8f0' : CANDY[i % 3]; g.fillRect(k * w / 16, 0, w / 16 + 1, h); } });
    mesh(wall, std('#fff', { map: stripes, roughness: .6 }), at, 0, .2 + tall / 2);
    /* door and two lit windows */
    const arch = new T.Shape(); arch.moveTo(-.27, 0); arch.lineTo(-.27, .55); arch.absarc(0, .55, .27, Math.PI, 0, true); arch.lineTo(.27, 0);
    const door = mesh(new T.ShapeGeometry(arch, 16), wood, at, 0, .24, face + .1); door.scale.setScalar(1.05); mesh(new T.SphereGeometry(.04, 10, 8), b, at, .16, .62, face + .14);
    mesh(new T.CylinderGeometry(.46, .52, .12, 24), other, at, 0, .24, face + .14);
    [-1, 1].forEach((k) => { const w = mesh(new T.CircleGeometry(.19, 24), pane, at, k * .66, .92, round ? .99 : face + .02); w.rotation.y = round ? k * .6 : 0; const f = mesh(new T.TorusGeometry(.2, .035, 8, 28), b, at, k * .66, .92, round ? .99 : face + .02); f.rotation.y = w.rotation.y; });
    /* roof deck, scallops and the name */
    mesh(new T.CylinderGeometry(1.5, 1.36, .2, 40), tint, at, 0, tall + .28); mesh(new T.TorusGeometry(1.5, .055, 8, 48).rotateX(Math.PI / 2), b, at, 0, tall + .38);
    const edge = new T.InstancedMesh(new T.CircleGeometry(.2, 12, Math.PI, Math.PI), std('#fff', { side: T.DoubleSide, roughness: .6 }), 24), o = new T.Object3D();
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; o.position.set(Math.sin(a) * 1.44, tall + .2, Math.cos(a) * 1.44); o.rotation.y = a; o.updateMatrix(); edge.setMatrixAt(k, o.matrix); edge.setColorAt(k, new T.Color(k % 2 ? '#ffffff' : CANDY[(i + 1) % 3])); } at.add(edge);
    const tex = signTex(ride); mesh(new T.BoxGeometry(2.7, .7, .1), [b, b, b, b, std('#fff', { map: tex, roughness: .5, emissive: '#fff', emissiveMap: tex, emissiveIntensity: .45 }), b], at, 0, tall + .3, 1.6);
    const model = MODELS[ride.id](), spot = new T.Group(); spot.position.y = tall + .42; at.add(spot); spot.add(model.group);
    const hit = mesh(new T.CylinderGeometry(1.7, 1.7, 5.2, 10), glow('#fff', { colorWrite: false, depthWrite: false }), at, 0, 2.6);
    return { hit, spot, model, size: 1 };
  });

  /* ── cotton candy trees, lamps and tiny tents in between ── */
  const puffs = [[0, 1.5, 0, .55], [.4, 1.3, .1, .38], [-.4, 1.32, .1, .38], [.18, 1.85, .05, .36], [-.2, 1.82, 0, .36], [0, 1.25, .32, .36]], byColor = [[], [], []], trunks = [], o = new T.Object3D();
  const spotOn = (roll, lean, s, f) => { const c = stand(roll, lean, .03); c.scale.setScalar(s); planet.updateMatrixWorld(true); f(c); planet.remove(c.parent.parent); };
  for (let i = 0; i < 170; i++) {
    const roll = r() * TAU, lean = r() * 2.6 - 1.3, off = Math.abs(((roll / STEP + .5) % 1) - .5) * STEP; if (Math.abs(lean) < .24 && off < .22) continue;
    if (Math.abs(lean) < .3 && off < .17) continue;
    spotOn(roll, lean, .55 + r() * .5, (c) => {
      const put = (x, y, z, s, list, h = 1) => { o.position.set(x, y, z); o.scale.set(s, s * h, s); o.updateMatrix(); list.push(new T.Matrix4().copy(planet.matrixWorld).invert().multiply(c.matrixWorld).multiply(o.matrix)); };
      put(0, .55, 0, 1, trunks); puffs.forEach(([a, h, d, q]) => put(a, h, d, q, byColor[i % 3]));
    });
  }
  const many = (geo, mat, list) => { const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; planet.add(m); };
  many(new T.CylinderGeometry(.18, .05, 1.2, 10), cream, trunks); byColor.forEach((l, k) => many(new T.SphereGeometry(1, 14, 10), std(CANDY[k], { roughness: 1, emissive: CANDY[k], emissiveIntensity: .22 }), l));
  const lamps = []; for (let i = 0; i < 12; i++) { const c = stand((i + .5) * STEP, .13); mesh(new T.CylinderGeometry(.04, .06, 1.7, 8), wood, c, 0, .85); mesh(new T.SphereGeometry(.16, 16, 12), pane, c, 0, 1.78); lamps.push(halo('#ffd98a', 1.6, c, 0, 1.78, 0, .5)); }

  /* ── clouds, balloons and a ring of sparkles that drift around it ── */
  const cloudTex = canvasTex(512, 256, (g) => { const q = rng(9); for (let i = 0; i < 22; i++) { const u = q() * 2 - 1, k = 1 - Math.abs(u), rad = 22 + k * 42, cx = 256 + u * 180, cy = 170 - k * 60 * q(), c = g.createRadialGradient(cx - rad * .2, cy - rad * .4, 2, cx, cy, rad); c.addColorStop(0, '#fff'); c.addColorStop(.7, '#fbe9f4'); c.addColorStop(1, 'rgba(235,224,240,0)'); g.fillStyle = c; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); } });
  const drift = [[0, 15.8, -5, 6], [1.3, 16.6, -7, 8], [2.6, 15.5, -4, 6], [3.8, 16.4, -6, 7], [5.1, 16, -5, 7]].map(([a, d, zz, w]) => { const m = mesh(new T.PlaneGeometry(w, w / 2), glow('#fff', { map: cloudTex, transparent: true, depthWrite: false, toneMapped: false }), scene); dims(m.material.color, '#8a63d8'); return (t) => { const k = a + t * .035; m.position.set(Math.sin(k) * d, -R + Math.cos(k) * d, zz); }; });
  const flyers = [[.5, 14.6, 3.5, CORAL, BUTTER], [2.5, 15.6, -2, ORANGE, LILAC], [4.4, 15, 2.5, BUTTER, CORAL], [5.6, 16.6, -4, LILAC, CORAL]].map(([a, d, zz, c1, c2], n) => {
    const f = new T.Group(); scene.add(f); const geo = new T.SphereGeometry(.85, 24, 18), p = geo.attributes.position, C = [], col = new T.Color();
    for (let i = 0; i < p.count; i++) { col.set(Math.floor((Math.atan2(p.getZ(i), p.getX(i)) / TAU + .5) * 12) % 2 ? c1 : c2); C.push(col.r, col.g, col.b); if (p.getY(i) < 0) { const s = 1 + p.getY(i) * .42; p.setXYZ(i, p.getX(i) * s, p.getY(i) * 1.25, p.getZ(i) * s); } }
    geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.computeVertexNormals(); mesh(geo, std('#fff', { vertexColors: true, roughness: .6 }), f); mesh(new T.CylinderGeometry(.2, .15, .25, 12), wood, f, 0, -1.4); mesh(new T.CylinderGeometry(.3, .19, .3, 8, 1, true), glow(BROWN, { wireframe: true }), f, 0, -1.14);
    return (t) => { const k = a + t * (.05 + n * .008); f.position.set(Math.sin(k) * d, -R + Math.cos(k) * d + Math.sin(t * .7 + n) * .25, zz); f.rotation.y = t * .3; };
  });
  const ring = points(Array.from({ length: 260 }, () => { const a = r() * TAU, d = 11.5 + r() * 6; return [Math.cos(a) * d, Math.sin(a) * d, (r() - .5) * 9, ['#fff3c4', '#ff9fd6', '#9fe8ff'][Math.floor(r() * 3)]]; }), .24, scene); ring.position.y = -R;
  const aura = new T.Sprite(new T.SpriteMaterial({ map: dotTex(), color: '#ffd9f2', transparent: true, opacity: .5, depthWrite: false })); aura.scale.setScalar(44); aura.position.set(0, -R, -12); aura.renderOrder = -5; scene.add(aura); dims(aura.material.color, '#ff2bd6');

  return {
    scene, targets: homes.map((h) => h.hit),
    draw(turn, t, dt, still, hover) {
      planet.rotation.z = -turn;
      homes.forEach((h, i) => {
        let off = (i * STEP + turn) % TAU; if (off > Math.PI) off -= TAU; if (off < -Math.PI) off += TAU;
        const far = Math.abs(off), near = Math.max(0, 1 - far / STEP); if (far > 1.7) return;
        h.size += (.86 + near * .22 + (hover === i ? .08 : 0) - h.size) * Math.min(1, dt * 12); h.spot.scale.setScalar(h.size); h.model.group.position.y = still ? 0 : Math.max(0, Math.sin(t * 1.6 + i)) * .12; h.model.tick(t + i * 3);
      });
      drift.forEach((f) => f(t)); flyers.forEach((f) => f(t)); ring.rotation.z = -t * .03 - turn * .3; stars.rotation.z = -turn * .06;
    },
    night(k) {
      dusk.forEach(([c, day, dark]) => c.copy(day).lerp(dark, k)); sun.intensity = 2.3 - k * 1.65; sun.color.set('#fff6ee').lerp(new T.Color('#9d8cff'), k); fill.intensity = 1.2 - k * .7; back.intensity = 1.2 + k * 1.6; back.color.set(CORAL).lerp(new T.Color('#ff2bd6'), k);
      scene.environmentIntensity = .7 - k * .4; stars.material.opacity = .25 + k * .75; stars.material.size = 1.1 + k * .8; lamps.forEach((l) => { l.scale.setScalar(1.6 + k * .7); l.material.opacity = .2 + k * .35; });
    }
  };
}

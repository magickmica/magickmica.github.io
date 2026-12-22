/* A visitor's name in the same neon bubble letters as the title, standing on the carousel roof. */
import * as T from './vendor/three.js';
import { mesh, glow } from './models.js';

const W = 1536, H = 512;
const FONT = '"Bagel Fat One", "Arial Rounded MT Bold", system-ui, sans-serif';
const NEON = { halo: '#ff2bd6', edge: '#2b0a52', left: '#00f0ff', right: '#eaff00', fill: ['#ffffff', '#ffc4f4', '#ff4fdc', '#ff1fa8'] };
const GOLD = { halo: '#ffc53d', edge: '#4a1a5e', left: '#ff4fdc', right: '#fffbe0', fill: ['#ffffff', '#fff0a8', '#ffc928', '#f59a00'] };
/* how far each layer jumps in a glitch: [cyan, lime, words, slice top, slice jump] */
const JUMPS = [[-.05, .05, 0, 0, 0], [-.17, .16, .03, .2, .2], [.12, -.13, -.03, .6, -.18], [-.13, .12, 0, .4, .14]];

function draw(g, name, style, jump) {
  const [left, right, words, cut, slide] = JUMPS[jump];
  /* a long name with a space in it stands on two lines */
  let lines = [name];
  if (name.length > 10 && name.includes(' ')) {
    const gaps = [...name].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0).sort((a, b) => Math.abs(a - name.length / 2) - Math.abs(b - name.length / 2));
    lines = [name.slice(0, gaps[0]), name.slice(gaps[0] + 1)];
  }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  let s = lines.length > 1 ? 210 : 300; const set = () => { g.font = `${s}px ${FONT}`; }; set();
  while (s > 40 && Math.max(...lines.map((l) => g.measureText(l).width)) > W - 200) { s -= 6; set(); }
  const base = lines.map((_, i) => H / 2 + s * .34 + (i - (lines.length - 1) / 2) * s * .94);
  const each = (f) => lines.forEach((l, i) => f(l, W / 2, base[i]));
  const paint = (dx) => each((l, x, y) => {
    const c = g.createLinearGradient(0, y - s * .76, 0, y + s * .06); style.fill.forEach((k, i) => c.addColorStop([.08, .24, .58, .95][i], k));
    g.fillStyle = c; g.fillText(l, x + dx * s, y);
  });
  g.shadowColor = style.halo; g.strokeStyle = g.fillStyle = style.edge; g.lineWidth = s * .21;
  [.42, .2].forEach((b) => { g.shadowBlur = s * b; each((l, x, y) => g.strokeText(l, x, y)); });
  g.shadowBlur = 0;
  g.fillStyle = style.left; each((l, x, y) => g.fillText(l, x + left * s, y + s * .035));
  g.fillStyle = style.right; each((l, x, y) => g.fillText(l, x + right * s, y - s * .025));
  paint(words);
  if (slide) { g.save(); g.beginPath(); each((l, x, y) => g.rect(0, y - s * .76 + cut * s * .8, W, s * .15)); g.clip(); paint(slide); g.restore(); }
}

export function nameSign(scene) {
  const maps = JUMPS.map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; });
  const sign = mesh(new T.PlaneGeometry(13.2, 4.4), glow('#fff', { map: maps[0], transparent: true, depthWrite: false, fog: false, toneMapped: false }), scene, 0, 8.55, 9.4);
  sign.renderOrder = 5; sign.visible = false;
  let size = 1;
  return {
    size(s) { size = s; },   /* smaller on a phone, so the whole name fits */
    async set(name, gold) {
      sign.visible = !!name; if (!name) return;
      try { await Promise.race([document.fonts.load('200px "Bagel Fat One"', name), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* the spare font will do */ }
      maps.forEach((t, i) => { const g = t.image.getContext('2d'); g.clearRect(0, 0, W, H); g.save(); draw(g, name, gold ? GOLD : NEON, i); g.restore(); t.needsUpdate = true; });
    },
    tick(t, still) {
      if (!sign.visible) return;
      const k = still ? 0 : (t % 3 + 3) % 3, j = k > 2.1 && k < 2.28 ? 1 : k >= 2.28 && k < 2.42 ? 2 : k >= 2.42 && k < 2.6 ? 3 : 0;
      sign.material.map = maps[j]; sign.scale.setScalar(size); sign.position.y = 6.6 + size * 1.95 + (still ? 0 : Math.sin(t * Math.PI * 2 / 3) * .08);
    }
  };
}

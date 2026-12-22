/* ============================================================
   MY WORD BUTTERFLY · THE BUTTERFLY              butterfly.js
   ------------------------------------------------------------
   shapeWings(A, seed)          wing outlines, drawn as polygons
   layoutButterfly(A, opts)     -> Layout: wings + placed words
   renderButterfly(L, palette)  -> SVG markup (one string)

   Everything is worked out for the RIGHT wings, then mirrored
   across the body, so the butterfly is always symmetrical.
   The most used word sits on both upper wings. After that,
   words go in pairs: one on the right, the next one in the
   mirrored spot on the left.

   Same analysis + same seed + same options = same butterfly.
   The artwork uses built-in fonts only, so the saved PNG looks
   exactly like the page (web fonts don't load inside an SVG
   that is drawn to a canvas).
   ============================================================ */
import { createRandom, hashString } from '../shared/seeded-random.js';
import { assignRoles } from './analysis.js?v=6';
import { safeFilename } from '../shared/export.js';

export const W = 1000, H = 900, CX = 500;
export const FONT = 'Georgia, Cambria, "Times New Roman", Times, serif';

/* ── geometry ─────────────────────────────────────────────── */
function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
}
/** start point + [[c1, c2, end], ...] -> { d: path data, poly: [[x,y]...] } */
function curve(start, segs, steps = 24) {
  let d = 'M' + f(start[0]) + ' ' + f(start[1]), p = start;
  const poly = [start];
  for (const [c1, c2, e] of segs) {
    d += 'C' + [c1, c2, e].map(q => f(q[0]) + ' ' + f(q[1])).join(' ');
    for (let i = 1; i <= steps; i++) poly.push(bez(p, c1, c2, e, i / steps));
    p = e;
  }
  return { d: d + 'Z', poly };
}
const f = n => Math.round(n * 10) / 10;
export function inside(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export function edgeDist(x, y, poly) {
  let m = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const ex = ax + t * dx - x, ey = ay + t * dy - y;
    m = Math.min(m, ex * ex + ey * ey);
  }
  return Math.sqrt(m);
}
/** Corners of a rotated box centred on (x, y). */
export function corners(b) {
  const r = b.a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), hw = b.w / 2, hh = b.h / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([u, v]) => [b.x + u * c - v * s, b.y + u * s + v * c]);
}
/** Do two rotated boxes overlap? (separating axis test) */
export function overlaps(A, B, pad = 0) {
  const a = corners({ ...A, w: A.w + pad, h: A.h + pad }), b = corners({ ...B, w: B.w + pad, h: B.h + pad });
  for (const poly of [a, b]) {
    for (let i = 0; i < 4; i++) {
      const p = poly[i], q = poly[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0];
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const [x, y] of a) { const v = nx * x + ny * y; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
      for (const [x, y] of b) { const v = nx * x + ny * y; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
      if (a1 < b0 || b1 < a0) return false;
    }
  }
  return true;
}
const mirrorBox = b => ({ ...b, x: 2 * CX - b.x, a: -b.a });

/* ── wings ────────────────────────────────────────────────── */
/**
 * The wing outlines. The text decides the broad strokes, the seed
 * adds a little wobble so "Surprise me" makes a sibling, not a twin:
 *   variety   different words ÷ all words -> rounder, wider hindwings
 *   length    average word length          -> longer hindwing tails
 */
export function shapeWings(A, seed = 0) {
  const r = createRandom(hashString('wings:' + (A.words[0] ? A.words[0].word : '')) + seed * 7919);
  const j = (n) => r.range(-n, n);
  const variety = A.keptWords ? Math.min(1, A.uniqueWords / A.keptWords) : 1;
  const avg = A.words.length ? A.words.reduce((s, w) => s + w.letters * w.uses, 0) / Math.max(1, A.keptWords) : 5;
  const round = 0.75 + variety * 0.5;                    // 0.75 … 1.25
  const tail = Math.max(0, Math.min(1, (avg - 4) / 5));  // 0 … 1

  const tip = [850 + j(22), 92 + j(16)];
  const fore = curve([514, 336], [
    [[546, 250 + j(10)], [664 + j(20), 118 + j(14)], tip],
    [[tip[0] + 76, tip[1] - 12], [972 + j(10), 130 + j(10)], [954 + j(8), 210 + j(12)]],
    [[940, 292 + j(10)], [884 + j(12), 374], [792 + j(14), 414 + j(8)]],
    [[690, 452 + j(8)], [584, 434], [514, 394]]
  ]);
  const hx = 838 + 34 * (round - 1) + j(10), hy = 506 + j(10);
  const low = [800 + 30 * (round - 1) + j(10), 728 + 40 * (round - 1) + j(10)];
  const tailY = 760 + tail * 70 + j(12);
  const hind = curve([516, 404], [
    [[612, 412], [760 + j(14), 430], [hx, hy]],
    [[hx + 70 * round, hy + 64], [low[0] + 84 * round, low[1] - 52], low],
    [[low[0] - 70, low[1] + 44], [664 + j(10), tailY + 22], [604 - tail * 14, tailY]],
    [[562, tailY - 46], [528, 600], [516, 478]]
  ]);
  // the eye spot: the lower-wing point furthest from the edge, away from the root
  let eye = null;
  for (let y = 560; y < 760; y += 10) for (let x = 640; x < 900; x += 10) {
    if (!inside(x, y, hind.poly)) continue;
    const e = edgeDist(x, y, hind.poly);
    if (!eye || e > eye.e) eye = { x, y, e };
  }
  hind.isHind = true;
  return { fore, hind, eye, root: { fore: [512, 362], hind: [514, 438] }, variety, tail, round };
}

/* ── word placement ───────────────────────────────────────── */
const PRESETS = {
  full: { primary: 3, secondary: 22, accents: 8, max: 74, min: 18, accent: 17, step: 13 },
  compact: { primary: 2, secondary: 16, accents: 4, max: 78, min: 29, accent: 28, step: 12 }
};

function fallbackMeasure(text, size, weight, italic) {
  return [...text].length * size * (weight === 700 ? 0.6 : 0.54) * (italic ? 0.96 : 1);
}
/** Measure with a canvas when there is one, so boxes match the real font. */
export function canvasMeasure() {
  let ctx = null;
  try { ctx = document.createElement('canvas').getContext('2d'); } catch (e) {}
  if (!ctx) return fallbackMeasure;
  const cache = new Map();
  return (text, size, weight, italic) => {
    const k = text + '|' + weight + '|' + (italic ? 1 : 0);
    if (!cache.has(k)) { ctx.font = (italic ? 'italic ' : '') + weight + ' 100px ' + FONT; cache.set(k, ctx.measureText(text).width / 100); }
    return cache.get(k) * size;
  };
}

function candidates(wing, which, root, step) {
  const xs = wing.poly.map(p => p[0]), ys = wing.poly.map(p => p[1]);
  const out = [];
  for (let y = Math.min(...ys) + step / 2; y < Math.max(...ys); y += step) {
    for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) {
      if (x < 548 || !inside(x, y, wing.poly)) continue;
      const e = edgeDist(x, y, wing.poly);
      if (e < 20) continue;
      // words lean along the wing's flow, out from the root, never steeper than 34°
      let a = Math.atan2(y - root[1], x - root[0]) * 180 / Math.PI * 0.8;
      a = Math.max(-34, Math.min(34, a));
      out.push({ x, y, e, which, a, d: Math.hypot(x - root[0], y - root[1]) });
    }
  }
  return out;
}

/** Does a box sit fully inside the wing, clear of the dark edge band? */
function fits(box, wing, margin, eye) {
  const pts = corners(box);
  pts.push([box.x, box.y], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], [(pts[2][0] + pts[3][0]) / 2, (pts[2][1] + pts[3][1]) / 2]);
  for (const [x, y] of pts) {
    if (x < 540) return false;
    if (!inside(x, y, wing.poly) || edgeDist(x, y, wing.poly) < margin) return false;
  }
  // keep the eye spot's centre visible
  if (eye && wing.isHind && overlaps(box, { x: eye.x, y: eye.y, w: 40, h: 40, a: 0 })) return false;
  return true;
}

/**
 * Lay the words on the wings.
 *   opts.seed     arrangement number (0 = the first arrangement)
 *   opts.compact  fewer, larger words for small screens
 *   opts.measure  (text, size, weight, italic) -> width; tests pass their own
 */
export function layoutButterfly(A, opts = {}) {
  const seed = opts.seed || 0, P = PRESETS[opts.compact ? 'compact' : 'full'];
  const measure = opts.measure || fallbackMeasure;
  const wings = shapeWings(A, seed);
  const roles = assignRoles(A, P);
  const r = createRandom(hashString('words:' + A.words.slice(0, 8).map(w => w.word).join('|')) + seed * 104729);

  const cand = [...candidates(wings.fore, 'fore', wings.root.fore, P.step), ...candidates(wings.hind, 'hind', wings.root.hind, P.step)];
  cand.forEach(c => { c.j = r(); });
  const order = {
    primary: cand.slice().sort((a, b) => (b.e + (a.which === 'fore' ? 30 : 0) + b.j * 18) - (a.e + (b.which === 'fore' ? 30 : 0) + a.j * 18)),
    secondary: cand.slice().sort((a, b) => (Math.abs(a.e - 46) + a.j * 40) - (Math.abs(b.e - 46) + b.j * 40)),
    accent: cand.slice().sort((a, b) => (a.e + a.j * 22) - (b.e + b.j * 22))
  };

  const maxUses = A.words.length ? A.words[0].uses : 1;
  const listed = A.words.filter(w => roles.has(w.word));
  const sizeFor = (w, i) => {
    const role = roles.get(w.word);
    if (role === 'accent') return P.accent;
    const freq = Math.sqrt(w.uses / maxUses), rankFall = 1 - 0.45 * Math.min(1, i / Math.max(6, listed.length));
    return Math.max(P.min, Math.round(P.min + (P.max - P.min) * (0.55 * freq + 0.45 * rankFall) * (role === 'primary' ? 1 : 0.62)));
  };
  const style = role => role === 'primary' ? { weight: 700, italic: false } : role === 'accent' ? { weight: 400, italic: true } : { weight: 400, italic: false };

  const placed = [];          // every box, right and mirrored left, for overlap tests
  const words = [];           // what gets drawn
  const skipped = [];
  const queue = listed.map((w, i) => ({ w, i, role: roles.get(w.word) }));
  // words go in mirrored pairs, each word once: the top two share the upper wings.
  // An odd word out stays in the list, so the wings always match.
  const slots = [];
  for (let i = 0; i + 1 < queue.length; i += 2) slots.push([queue[i], queue[i + 1]]);
  if (queue.length === 1) slots.push([queue[0], queue[0]]);   // a single word still gets both wings
  else if (queue.length % 2) skipped.push(queue[queue.length - 1].w.word);

  slots.forEach(([right, left], slotIndex) => {
    const role = right.role, st = style(role);
    const size = sizeFor(right.w, right.i);   // the pair shares the larger (right, higher-ranked) size
    const width = s => Math.max(measure(right.w.display, s, st.weight, st.italic), left ? measure(left.w.display, s, style(left.role).weight, style(left.role).italic) : 0);
    // the two most used words always land on the upper wings
    const list = slotIndex === 0 ? order.primary.filter(c => c.which === 'fore') : (order[role] || order.secondary);
    let done = null;
    for (let s = size; s >= (role === 'accent' ? P.accent * 0.8 : P.min) && !done; s = Math.floor(s * 0.9)) {
      const bw = width(s) + s * 0.3, bh = s * 1.12;
      const margin = 10 + s * 0.08;
      for (const c of list) {
        const box = { x: c.x, y: c.y, w: bw, h: bh, a: c.a };
        if (!fits(box, wings[c.which], margin, wings.eye)) continue;
        const twin = mirrorBox(box);
        if (overlaps(box, twin, 6)) continue;
        if (placed.some(p => overlaps(p, box, 6) || overlaps(p, twin, 6))) continue;
        done = { box, twin, size: s, which: c.which };
        break;
      }
    }
    if (!done) { skipped.push(right.w.word); if (left !== right) skipped.push(left.w.word); return; }
    placed.push(done.box, done.twin);
    words.push({ word: right.w.word, display: right.w.display, role, side: 'right', size: done.size, wing: done.which, ...pick(done.box) });
    if (left) {
      words.push({ word: left.w.word, display: left.w.display, role: left.role, side: 'left', size: done.size, wing: done.which, ...pick(done.twin) });
    }
  });
  return { A, seed, compact: !!opts.compact, wings, words, skipped, roles };
}
const pick = b => ({ x: f(b.x), y: f(b.y), w: f(b.w), h: f(b.h), a: f(b.a) });

/* ── drawing ──────────────────────────────────────────────── */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mirrorPath = d => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => f(2 * CX - +x) + ' ' + y);

/** Veins and stained-glass cells: lines fanning from the root to the wing edge. */
function veins(wing, root, n, skip = 0.06) {
  const poly = wing.poly, L = poly.length, idx = [];
  for (let k = 0; k < n; k++) idx.push(Math.round((skip + (1 - 2 * skip) * k / (n - 1)) * (L - 1)));
  return idx.map(i => poly[i]).map((p, k) => {
    const mx = (root[0] + p[0]) / 2 + (k % 2 ? 10 : -10), my = (root[1] + p[1]) / 2 + (p[1] < root[1] ? -14 : 14);
    return { to: p, i: idx[k], d: 'M' + f(root[0]) + ' ' + f(root[1]) + 'Q' + f(mx) + ' ' + f(my) + ' ' + f(p[0]) + ' ' + f(p[1]) };
  });
}
function cells(wing, root, vs) {
  const out = [];
  for (let k = 0; k + 1 < vs.length; k++) {
    const a = vs[k], b = vs[k + 1];
    let d = 'M' + f(root[0]) + ' ' + f(root[1]) + 'L';
    for (let i = a.i; i <= b.i; i++) d += f(wing.poly[i][0]) + ' ' + f(wing.poly[i][1]) + ' ';
    out.push(d + 'Z');
  }
  return out;
}

/** Explain the picture in words, for screen readers and the SVG's own <desc>. */
export function describeLayout(L, palette) {
  const right = L.words.filter(w => w.side === 'right');
  const top = L.words[0];
  let s = 'A symmetrical butterfly in the ' + palette.name + ' style, made from ' + L.A.totalWords + ' words. ';
  if (top && L.words[1]) s += 'The most used words, “' + top.display + '” and “' + L.words[1].display + '”, face each other on the upper wings. ';
  else if (top) s += '“' + top.display + '” sits on both upper wings. ';
  const others = L.words.slice(2).map(w => w.display);
  if (others.length) s += 'Also on the wings: ' + others.join(', ') + '. ';
  if (L.skipped.length) s += L.skipped.length + ' more words are in the list below the picture.';
  return s.trim();
}

/**
 * The SVG. ids are prefixed so two butterflies can share a page.
 *   o.id     prefix for gradient ids (default 'mwb')
 *   o.title  <title> text
 */
export function renderButterfly(L, palette, o = {}) {
  const id = o.id || 'mwb', P = palette, A = L.A, wings = L.wings;
  const r = createRandom(hashString('dust:' + (A.words[0] ? A.words[0].word : '')) + L.seed * 31);
  const nVeins = 5 + Math.min(4, Math.floor(Math.log2(1 + A.uniqueWords) / 2));
  const fv = veins(wings.fore, wings.root.fore, nVeins), hv = veins(wings.hind, wings.root.hind, nVeins - 1, 0.04);
  const fc = cells(wings.fore, wings.root.fore, fv), hc = cells(wings.hind, wings.root.hind, hv);

  // dust: more words, more dust. Tiny squares (pixel light), never on the body.
  const dustN = Math.min(160, 30 + Math.round(Math.sqrt(A.totalWords) * 4));
  const dust = [];
  for (let k = 0; dust.length < dustN && k < dustN * 6; k++) {
    const x = r.range(540, 975), y = r.range(70, 860), which = y < 420 ? wings.fore : wings.hind;
    if (!inside(x, y, which.poly)) continue;
    dust.push({ x, y, s: r.pick([2, 2, 3, 3, 4, 6]), c: r.pick(P.dust), o: r.range(0.35, 0.9) });
  }
  // the sky: a few far stars, spread with the same seed
  const stars = [];
  for (let k = 0; k < 70; k++) stars.push({ x: r.range(0, W), y: r.range(0, H), s: r.pick([1, 1, 1.5, 2]), o: r.range(0.2, 0.75) });

  // edge dots along the margin, like a monarch's: one for each distinctive word, 6 to 18
  const nDots = Math.max(6, Math.min(18, 6 + A.distinctive.length));
  const edgeDots = [];
  for (const wing of [wings.fore, wings.hind]) {
    const poly = wing.poly, L0 = poly.length;
    for (let k = 0; k < nDots / 2; k++) {
      const i = Math.round((0.18 + 0.64 * k / Math.max(1, nDots / 2 - 1)) * (L0 - 1));
      const [x, y] = poly[i], [nx, ny] = poly[Math.min(L0 - 1, i + 1)];
      // step inward, perpendicular to the edge
      let px = -(ny - y), py = nx - x; const m = Math.hypot(px, py) || 1; px /= m; py /= m;
      const ix = x + px * 11, iy = y + py * 11, ox = x - px * 11, oy = y - py * 11;
      const [dx, dy] = inside(ix, iy, poly) ? [ix, iy] : [ox, oy];
      if (dx > 540) edgeDots.push({ x: dx, y: dy, s: 3 + (k % 2) * 1.6 });
    }
  }
  // eye spots on the hindwings: rings = 1 + repeated phrases (max 3)
  const rings = 1 + Math.min(2, A.phrases.length);
  const eyeAt = wings.eye;

  const half = (side) => {
    const T = side === 'left' ? mirrorPath : (d => d);
    const pts = side === 'left' ? (p => [2 * CX - p[0], p[1]]) : (p => p);
    const g = [];
    for (const [key, wing, vs, cs, grad] of [['fore', wings.fore, fv, fc, 'f'], ['hind', wings.hind, hv, hc, 'h']]) {
      const clip = id + '-clip-' + key + '-' + side;
      g.push('<clipPath id="' + clip + '"><path d="' + T(wing.d) + '"/></clipPath>');
      g.push('<path d="' + T(wing.d) + '" fill="url(#' + id + '-' + grad + '-' + side + ')"/>');
      g.push('<g clip-path="url(#' + clip + ')">');
      cs.forEach((d, k) => g.push('<path d="' + T(d) + '" fill="' + P.cells[k % P.cells.length] + '" fill-opacity="' + (k % 2 ? 0.16 : 0.28) + '"/>'));
      g.push('<path d="' + T(wing.d) + '" fill="url(#' + id + '-sheen)" opacity=".5"/>');
      vs.forEach(v => g.push('<path d="' + T(v.d) + '" fill="none" stroke="' + P.vein + '" stroke-width="2.2" stroke-opacity=".55" stroke-linecap="round"/>'));
      if (key === 'hind' && eyeAt) {
        const [ex, ey] = pts([eyeAt.x, eyeAt.y]);
        for (let k = rings; k >= 1; k--) g.push('<circle cx="' + f(ex) + '" cy="' + f(ey) + '" r="' + (8 + k * 11) + '" fill="' + P.eye[(rings - k) % P.eye.length] + '" fill-opacity="' + (k === rings ? 0.5 : 0.7) + '"/>');
        g.push('<circle cx="' + f(ex) + '" cy="' + f(ey) + '" r="6" fill="' + P.eye[2] + '"/>');
      }
      g.push('<path d="' + T(wing.d) + '" fill="none" stroke="' + P.edge + '" stroke-width="26" stroke-opacity=".9"/>');
      g.push('</g>');
      g.push('<path d="' + T(wing.d) + '" fill="none" stroke="' + P.glow + '" stroke-width="2" stroke-opacity=".8"/>');
    }
    edgeDots.forEach(d => { const [x, y] = pts([d.x, d.y]); g.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + d.s + '" fill="' + P.dots + '"/>'); });
    dust.forEach(d => { const [x, y] = pts([d.x, d.y]); g.push('<rect x="' + f(x - d.s / 2) + '" y="' + f(y - d.s / 2) + '" width="' + d.s + '" height="' + d.s + '" fill="' + d.c + '" opacity="' + f(d.o) + '"/>'); });
    return g.join('');
  };

  const grads = side => {
    const root = side === 'left' ? [2 * CX - 512, 380] : [512, 380];
    return ['f', 'h'].map(k => {
      const c = k === 'f' ? P.fore : P.hind;
      return '<radialGradient id="' + id + '-' + k + '-' + side + '" gradientUnits="userSpaceOnUse" cx="' + root[0] + '" cy="' + root[1] + '" r="470">' +
        '<stop offset="0" stop-color="' + c[0] + '"/><stop offset=".5" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient>';
    }).join('');
  };

  const body = [
    // antennae with little light-bulb tips
    '<path d="M494 312C478 250 452 206 418 176" fill="none" stroke="' + P.body + '" stroke-width="4" stroke-linecap="round"/>',
    '<path d="M506 312C522 250 548 206 582 176" fill="none" stroke="' + P.body + '" stroke-width="4" stroke-linecap="round"/>',
    '<circle cx="416" cy="174" r="7" fill="' + P.bodyHi + '"/><circle cx="584" cy="174" r="7" fill="' + P.bodyHi + '"/>',
    '<path d="M500 412C514 412 518 470 516 540C514 600 508 650 500 676C492 650 486 600 484 540C482 470 486 412 500 412Z" fill="' + P.body + '"/>',
    '<ellipse cx="500" cy="372" rx="19" ry="46" fill="' + P.body + '"/>',
    '<circle cx="500" cy="318" r="16" fill="' + P.body + '"/>',
    // a luminous spine
    '<path d="M500 334V662" stroke="url(#' + id + '-spine)" stroke-width="3" stroke-linecap="round"/>'
  ];
  for (let k = 0; k < 6; k++) body.push('<path d="M' + (490 + k * 0.6) + ' ' + (440 + k * 36) + 'H' + (510 - k * 0.6) + '" stroke="' + P.bodyHi + '" stroke-opacity=".35" stroke-width="2"/>');

  const T = P.text;
  const words = L.words.map((w, i) => {
    const fill = T[w.role] || T.secondary, wt = w.role === 'primary' ? 700 : 400, it = w.role === 'accent';
    return '<text class="mwb-w" data-w="' + esc(w.word) + '" data-i="' + i + '" x="' + w.x + '" y="' + w.y + '" dy=".35em" text-anchor="middle"' +
      ' transform="rotate(' + w.a + ' ' + w.x + ' ' + w.y + ')" font-family="' + esc(FONT) + '" font-size="' + w.size + '" font-weight="' + wt + '"' +
      (it ? ' font-style="italic"' : '') + ' fill="' + fill + '" stroke="' + P.halo + '" stroke-width="' + f(w.size * 0.17) + '" stroke-opacity=".88"' +
      ' stroke-linejoin="round" paint-order="stroke">' + esc(w.display) + '</text>';
  }).join('');

  const title = o.title || 'Your word butterfly';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-labelledby="' + id + '-t ' + id + '-d">' +
    '<title id="' + id + '-t">' + esc(title) + '</title><desc id="' + id + '-d">' + esc(describeLayout(L, P)) + '</desc>' +
    '<defs>' + grads('right') + grads('left') +
    '<linearGradient id="' + id + '-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + P.bg[0] + '"/><stop offset=".55" stop-color="' + P.bg[1] + '"/><stop offset="1" stop-color="' + P.bg[2] + '"/></linearGradient>' +
    '<radialGradient id="' + id + '-halo" cx=".5" cy=".46" r=".55"><stop offset="0" stop-color="' + P.glow + '" stop-opacity=".28"/><stop offset="1" stop-color="' + P.glow + '" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="' + id + '-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fe9ff" stop-opacity=".0"/><stop offset=".35" stop-color="#ffa6e1" stop-opacity=".22"/><stop offset=".6" stop-color="#8fe9ff" stop-opacity=".18"/><stop offset="1" stop-color="#fff2a6" stop-opacity=".0"/></linearGradient>' +
    '<linearGradient id="' + id + '-spine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + P.bodyHi + '"/><stop offset="1" stop-color="' + P.glow + '" stop-opacity=".2"/></linearGradient>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + '-bg)"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + '-halo)"/>' +
    '<g>' + stars.map(s => '<circle cx="' + f(s.x) + '" cy="' + f(s.y) + '" r="' + s.s + '" fill="#fff" opacity="' + f(s.o) + '"/>').join('') + '</g>' +
    '<g class="mwb-wings">' + half('right') + half('left') + '</g>' +
    '<g class="mwb-body">' + body.join('') + '</g>' +
    '<g class="mwb-words">' + words + '</g>' +
    '</svg>';
}

/**
 * The saved file's name. Notes butterflies carry the handle and year so a
 * folder of them sorts by person:  word-butterfly-magickmica-2026-dream-nectar.png
 * Pasted words never go in a file name.
 */
export function downloadName(source, paletteName, ext) {
  const parts = ['word-butterfly'];
  if (source && source.handle) parts.push(source.handle, source.year);
  parts.push(paletteName);
  return safeFilename(parts.filter(Boolean).join(' '), ext);
}

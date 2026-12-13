/* ============================================================
   OUR CONSTELLATION · the shared sky         our-constellation/sky.js
   Two writers' public words in one sky: the words both of them
   keep coming back to sit in the middle and are joined into a
   constellation. It compares word habits, not people.
   Pure functions; nothing saved or sent.
   ============================================================ */
import { analyse } from '../word-galaxy/galaxy.js';
import { createRandom } from '../shared/seeded-random.js';

export const COLORS = { a: '#8fe9ff', b: '#ffa6e1', both: '#e6d4ff' };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Compare two sets of writing. */
export function compare(textsA, textsB, { pool = 60, shared = 12, solo = 10 } = {}) {
  const A = analyse(textsA, { top: pool, countBy: 'docs' }), B = analyse(textsB, { top: pool, countBy: 'docs' });
  const rankA = new Map(A.words.map((w, i) => [w.word, i])), rankB = new Map(B.words.map((w, i) => [w.word, i]));
  const both = A.words.filter(w => rankB.has(w.word))
    .map(w => ({ word: w.word, a: w, b: B.words[rankB.get(w.word)], score: rankA.get(w.word) + rankB.get(w.word) }))
    .sort((x, y) => x.score - y.score || (x.word < y.word ? -1 : 1));
  const top40 = n => new Set((n === 'a' ? A : B).words.slice(0, 40).map(w => w.word));
  const ta = top40('a'), tb = top40('b');
  const overlap = [...ta].filter(w => tb.has(w)).length;
  const onlyA = A.words.filter(w => !rankB.has(w.word)).slice(0, solo);
  const onlyB = B.words.filter(w => !rankA.has(w.word)).slice(0, solo);
  const seed = both.slice(0, 2).map(w => w.word).join('|') + ':' + (A.words[0] || {}).word + ':' + (B.words[0] || {}).word;
  const r = createRandom('our-constellation:' + seed);
  const names = both.length >= 2 ? [
    () => 'The ' + cap(both[0].word) + ' Bridge',
    () => 'Constellation of ' + cap(both[0].word) + ' and ' + cap(both[1].word),
    () => 'The ' + cap(both[1].word) + ' Crossing',
    () => 'Twin ' + cap(both[0].word) + ' Stars'
  ] : [() => 'Two Distant Skies'];
  return { A, B, both: both.slice(0, shared), bothCount: both.length, overlap, onlyA, onlyB, title: r.pick(names)(), enough: A.words.length >= 3 && B.words.length >= 3 };
}

/**
 * Place the stars. Desktop: A on the left, shared in the middle, B on the right.
 * Compact (phones): A on top, shared in the middle, B at the bottom, with bigger labels.
 */
export function placeStars(C, seed, { compact = false } = {}) {
  const W = 1000, H = compact ? 1400 : 700, R = createRandom('our-sky:' + seed);
  const regions = compact
    ? { a: [40, 150, 960, 470], both: [40, 520, 960, 900], b: [40, 950, 960, 1360] }
    : { a: [30, 110, 340, 670], both: [350, 110, 650, 670], b: [660, 110, 970, 670] };
  const fsMin = compact ? 30 : 14, fsMax = compact ? 54 : 30, boxes = [], stars = [], hidden = [];
  const groups = [
    ['both', C.both.map(w => ({ word: w.word, value: w.a.docs + w.b.docs, detail: w }))],
    ['a', C.onlyA.map(w => ({ word: w.word, value: w.docs, detail: w }))],
    ['b', C.onlyB.map(w => ({ word: w.word, value: w.docs, detail: w }))]
  ];
  const n = compact ? { both: 7, a: 5, b: 5 } : { both: 12, a: 10, b: 10 };
  groups.forEach(([who, list]) => {
    list = list.slice(0, n[who]);
    const max = list.length ? Math.max(...list.map(w => w.value)) : 1, min = list.length ? Math.min(...list.map(w => w.value)) : 0;
    const [x0, y0, x1, y1] = regions[who];
    list.forEach((w, i) => {
      const k = max === min ? 0.6 : Math.sqrt((w.value - min) / (max - min));
      const fs = Math.round(fsMin + k * (fsMax - fsMin) * (who === 'both' ? 1 : 0.85));
      const bw = w.word.length * fs * 0.6, bh = fs * 1.2;
      let placed = null;
      for (let t = 0; t < 300 && !placed; t++) {
        const x = R.range(x0 + bw / 2, x1 - bw / 2), y = R.range(y0 + bh, y1 - 10);
        const box = { x0: x - bw / 2 - 6, x1: x + bw / 2 + 6, y0: y - bh - 14, y1: y + 6 };
        if (box.x0 >= x0 - 4 && box.x1 <= x1 + 4 && boxes.every(o => box.x1 < o.x0 || box.x0 > o.x1 || box.y1 < o.y0 || box.y0 > o.y1)) placed = { x, y, box };
      }
      if (!placed) { hidden.push(w.word); return; }
      boxes.push(placed.box);
      stars.push({ ...w, who, fs, x: Math.round(placed.x), y: Math.round(placed.y), r: Math.round((compact ? 4 : 2.5) + k * (compact ? 6 : 4)), rank: i + 1 });
    });
  });
  // Join the shared stars, nearest neighbor first, into one constellation line.
  const sh = stars.filter(s => s.who === 'both'), path = [];
  if (sh.length) {
    const left = sh.slice(); let cur = left.splice(0, 1)[0]; path.push(cur);
    while (left.length) { let bi = 0, bd = Infinity; left.forEach((s, i) => { const d = (s.x - cur.x) ** 2 + (s.y - cur.y) ** 2; if (d < bd) { bd = d; bi = i; } }); cur = left.splice(bi, 1)[0]; path.push(cur); }
  }
  const field = []; for (let i = 0; i < (compact ? 160 : 140); i++) field.push({ x: R.int(0, W), y: R.int(0, H), r: R.range(0.4, 1.4).toFixed(1), o: R.range(0.2, 0.8).toFixed(2) });
  return { W, H, stars, path, field, hidden, compact };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BODY = "'Space Grotesk', system-ui, sans-serif", MONO = "'Space Mono', ui-monospace, monospace", DISPLAY = "Unbounded, 'Arial Black', system-ui, sans-serif";

function skyBody(S, names, interactive) {
  let out = `<defs><radialGradient id="oc-bg" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#2f2f70"/><stop offset=".55" stop-color="#131c3f"/><stop offset="1" stop-color="#040509"/></radialGradient></defs>`;
  out += `<rect width="${S.W}" height="${S.H}" fill="url(#oc-bg)"/>`;
  out += S.field.map(d => `<circle cx="${d.x}" cy="${d.y}" r="${d.r}" fill="#fff" opacity="${d.o}"/>`).join('');
  const lab = S.compact ? 26 : 16;
  if (S.compact) {
    out += `<text x="40" y="110" font-family="${MONO}" font-size="${lab}" letter-spacing="3" fill="${COLORS.a}">${esc(names.a.toUpperCase())}</text>`;
    out += `<text x="40" y="510" font-family="${MONO}" font-size="${lab}" letter-spacing="3" fill="${COLORS.both}">SHARED SKY</text>`;
    out += `<text x="40" y="940" font-family="${MONO}" font-size="${lab}" letter-spacing="3" fill="${COLORS.b}">${esc(names.b.toUpperCase())}</text>`;
  } else {
    out += `<text x="40" y="60" font-family="${MONO}" font-size="${lab}" letter-spacing="3" fill="${COLORS.a}">${esc(names.a.toUpperCase())}</text>`;
    out += `<text x="500" y="60" text-anchor="middle" font-family="${MONO}" font-size="${lab}" letter-spacing="3" fill="${COLORS.both}">SHARED SKY</text>`;
    out += `<text x="960" y="60" text-anchor="end" font-family="${MONO}" font-size="${lab}" letter-spacing="3" fill="${COLORS.b}">${esc(names.b.toUpperCase())}</text>`;
  }
  if (S.path.length > 1) out += `<polyline points="${S.path.map(s => s.x + ',' + (s.y - s.fs * 1.2 - 4)).join(' ')}" fill="none" stroke="${COLORS.both}" stroke-opacity=".45" stroke-width="${S.compact ? 2.5 : 1.5}" stroke-dasharray="4 6"/>`;
  S.stars.forEach((s, i) => {
    const c = COLORS[s.who], cy = s.y - s.fs * 1.2 - 4;
    const attrs = interactive ? ` class="oc-star" data-i="${i}" tabindex="0" role="button" aria-label="${esc(s.word + ', ' + (s.who === 'both' ? 'shared' : 'only in ' + names[s.who]))}"` : '';
    out += `<g${attrs}><circle cx="${s.x}" cy="${cy}" r="${s.r * 3}" fill="${c}" opacity=".15"/><circle cx="${s.x}" cy="${cy}" r="${s.r}" fill="${c}"/>`;
    out += `<text x="${s.x}" y="${s.y}" text-anchor="middle" font-family="${BODY}" font-weight="500" font-size="${s.fs}" fill="${s.who === 'both' ? '#f4eefb' : c}">${esc(s.word)}</text></g>`;
  });
  return out;
}

export function renderSky(S, names, title = 'Our Constellation') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S.W} ${S.H}" role="group" aria-label="${esc(title)}: a shared sky of ${S.stars.length} words">${skyBody(S, names, true)}</svg>`;
}

export function renderPoster(S, names, { title, line }) {
  const ts = title.length > 30 ? 40 : title.length > 22 ? 48 : 56;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350"><rect width="1080" height="1350" fill="#07081a"/>`;
  out += `<text x="540" y="100" text-anchor="middle" font-family="${MONO}" font-size="22" letter-spacing="6" fill="${COLORS.both}">OUR CONSTELLATION</text>`;
  out += `<text x="540" y="176" text-anchor="middle" font-family="${DISPLAY}" font-weight="700" font-size="${ts}" fill="#f4eefb">${esc(title)}</text>`;
  out += `<text x="540" y="226" text-anchor="middle" font-family="${MONO}" font-size="22" fill="#d5c2dc">${esc(line)}</text>`;
  out += `<g transform="translate(40 300)"><svg width="1000" height="700" viewBox="0 0 ${S.W} ${S.H}">${skyBody(S, names, false)}</svg></g>`;
  out += `<rect x="40" y="300" width="1000" height="700" fill="none" stroke="${COLORS.both}" stroke-opacity=".4" stroke-width="2"/>`;
  out += `<text x="540" y="1090" text-anchor="middle" font-family="${BODY}" font-size="26" fill="#d5c2dc">A picture of shared word habits, not a measure of anything else.</text>`;
  out += `<text x="540" y="1290" text-anchor="middle" font-family="${MONO}" font-size="19" fill="#bdb3cc" opacity=".85">Made with Magick Mica TV · The Wonder Machine</text>`;
  return out + `</svg>`;
}

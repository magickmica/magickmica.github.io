/* ============================================================
   MY WORD GALAXY · ANALYSIS + ARTWORK       word-galaxy/galaxy.js
   ------------------------------------------------------------
   analyse(texts, opts)         word counts for the galaxy
   findings(analysis, seed)     signature word, unexpected star,
                                a playful (clearly creative) title
   layout(words, seed, opts)    where every star and label goes,
                                in a 1000 x 1000 sky
   renderSVG(layout, palette)   the on-screen artwork (SVG markup)
   drawCard(canvas, ...)        the same galaxy drawn onto a canvas
                                for the PNG card, so it matches
   Everything is deterministic: same words + same seed = same sky.
   ============================================================ */
import { countWords, topWords } from '../shared/text-analysis.js';
import { makeStopSet } from '../shared/stopwords.js';
import { createRandom, hashString } from '../shared/seeded-random.js';

export const SIZE = 1000;
export const TOP_CHOICES = [10, 20, 40, 60, 80, 100];
export const ARM_CHOICES = [2, 3, 4, 6];

/* Label typefaces. All four are already loaded by the page. */
export const FONTS = Object.freeze({
  clean: { name: 'Clean', family: "'Space Grotesk', 'Segoe UI', Helvetica, Arial, sans-serif", w: [500, 400], cw: 0.6 },
  type: { name: 'Typewriter', family: "'Space Mono', ui-monospace, Menlo, Consolas, monospace", w: [700, 400], cw: 0.62 },
  bold: { name: 'Bold', family: "'Unbounded', 'Space Grotesk', system-ui, sans-serif", w: [700, 500], cw: 0.78 },
  pixel: { name: 'Pixel', family: "'Silkscreen', ui-monospace, Menlo, Consolas, monospace", w: [400, 400], cw: 0.82 }
});
export const fontOf = f => FONTS[f] || FONTS.clean;

/* Extra everyday words that crowd notes but say little. Kept short on purpose. */
const NOTE_WORDS = ['also', 'around', 'back', 'even', 'every', 'first', 'going', 'good', 'know', 'last', 'little',
  'look', 'maybe', 'need', 'never', 'next', 'people', 'please', 'right', 'something', 'thank', 'thanks', 'think',
  'today', 'always', 'another', 'anyone', 'come', 'feel', 'find', 'give', 'keep', 'kind', 'new', 'old', 'put',
  'read', 'share', 'take', 'tell', 'time', 'try', 'two', 'use', 'week', 'yeah', 'year', 'lol', 'omg', 'gonna', 'wanna',
  'sure', 'via', 'ago', 'yes', 'oh', 'ok', 'okay', 'hey', 'hi', 'wow', 'etc',
  'already', 'simply', 'someone', 'everything', 'everyone', 'anything', 'nothing', 'become', 'becomes', 'becoming',
  'actually', 'really', 'literally', 'basically', 'still', 'though', 'without', 'whatever', 'somehow', 'getting',
  'came', 'coming', 'place', 'made', 'make', 'makes', 'thing', 'things', 'got', 'get', 'gets', 'went', 'said', 'says', 'able', 'else', 'entire'];
export const GALAXY_STOP = makeStopSet(undefined, { add: NOTE_WORDS });

export const PALETTES = Object.freeze({
  aurora: { name: 'Aurora', bg0: '#1a1648', bg1: '#040509', arms: ['#8fe9ff', '#c4a3e6', '#ffa6e1'],
    stars: ['#f4eefb', '#8fe9ff', '#c4a3e6', '#ffa6e1'], label: '#efe9f6', dim: '#bdb3cc', core: '#f6e9ff' },
  rose: { name: 'Rose quartz', bg0: '#3a1640', bg1: '#07040b', arms: ['#ffa6e1', '#ffd1ec', '#c4a3e6'],
    stars: ['#fff4fb', '#ffc2e8', '#ffa6e1', '#d9b8ff'], label: '#fff1f9', dim: '#d8bccd', core: '#fff0f8' },
  deepsea: { name: 'Deep sea', bg0: '#0b2a4a', bg1: '#02060b', arms: ['#6ff5e6', '#8fe9ff', '#9fb4ff'],
    stars: ['#effcff', '#8fe9ff', '#6ff5e6', '#b7c4ff'], label: '#ecfbff', dim: '#a9c3cf', core: '#e8fdff' },
  candy: { name: 'Candy cane', bg0: '#3d0b1c', bg1: '#080306', arms: ['#ff5a7a', '#fff4f6', '#7ff0c8'],
    stars: ['#fffafb', '#ff8fa6', '#7ff0c8', '#ffd2dc'], label: '#fff5f7', dim: '#e2bfc8', core: '#fff3f5' },
  golden: { name: 'Golden hour', bg0: '#3b2408', bg1: '#080502', arms: ['#ffce5c', '#ffb36b', '#fff0c2'],
    stars: ['#fffaf0', '#ffe08a', '#ffb36b', '#ffd9a8'], label: '#fff7e6', dim: '#dcc6a4', core: '#fff6dd' },
  emerald: { name: 'Emerald', bg0: '#0a3324', bg1: '#020805', arms: ['#5ef2a6', '#b6ffd9', '#7fd6ff'],
    stars: ['#f0fff7', '#8ff7c2', '#5ef2a6', '#b8e8ff'], label: '#eefff6', dim: '#a8cdb9', core: '#eafff4' },
  sunset: { name: 'Sunset', bg0: '#4a1430', bg1: '#0a0408', arms: ['#ff8a5c', '#ff6fb1', '#b58cff'],
    stars: ['#fff6f0', '#ffb08f', '#ff7fbd', '#c9a8ff'], label: '#fff2ee', dim: '#dfbccb', core: '#ffefe6' },
  nebula: { name: 'Violet nebula', bg0: '#2c0f5c', bg1: '#05030c', arms: ['#b07bff', '#ff5ce1', '#6f8bff'],
    stars: ['#f8f0ff', '#d2a8ff', '#ff8fe8', '#9fb0ff'], label: '#f6efff', dim: '#c4b3dc', core: '#f5ecff' },
  moonlight: { name: 'Moonlight', bg0: '#1f2533', bg1: '#030406', arms: ['#e6ecf5', '#aeb9cc', '#ffffff'],
    stars: ['#ffffff', '#e3e9f2', '#c3ccda', '#a6b1c4'], label: '#f4f7fb', dim: '#b4bcc9', core: '#ffffff' },
  fire: { name: 'Fire & ice', bg0: '#2a1030', bg1: '#040509', arms: ['#ff6a3d', '#8fe9ff', '#ffc65c'],
    stars: ['#fff8f2', '#ff9a6b', '#8fe9ff', '#ffd27a'], label: '#fff4ec', dim: '#cdbcc4', core: '#fff1e6' }
});

/** Count the words in the notes. countBy 'docs' = in how many notes (like Constellation), 'uses' = total times. */
export function analyse(texts, { top = 40, countBy = 'docs' } = {}) {
  const docs = texts.filter(t => t && String(t).trim());
  const minDocs = docs.length >= 12 ? 2 : 1;                     // with many notes, a one-off word isn't a star
  const count = countWords(docs, { stopWords: GALAXY_STOP, minLength: 3, minDocs });
  const words = topWords(count, top, countBy).map(w => ({ ...w, value: countBy === 'docs' ? w.docs : w.uses }));
  return { count, words, countBy, top, docs: docs.length };
}

const TITLES = [
  w => 'The ' + w[0] + ' Nebula',
  w => w[0] + ' Drift',
  w => 'The Spiral of ' + w[0] + ' and ' + w[1],
  w => 'Constellation ' + w[0],
  w => 'The ' + w[1] + ' Belt, near ' + w[0],
  w => 'Little Cloud of ' + w[0]
];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** A few findings. Each says how it was chosen, so nothing is a black box. */
export function findings(analysis, seed) {
  const w = analysis.words;
  if (!w.length) return null;
  const signature = w[0];
  // Unexpected star: the highest-ranked long word (8+ letters) outside the top three.
  const unexpected = w.slice(3).find(x => x.word.replace(/[^\p{L}]/gu, '').length >= 8) || w[Math.min(w.length - 1, 4)] || null;
  const rand = createRandom(String(seed) + ':title');
  const title = w.length >= 2 ? rand.pick(TITLES)(w.map(x => cap(x.word))) : 'The ' + cap(signature.word) + ' Nebula';
  return { signature, unexpected: unexpected && unexpected !== signature ? unexpected : null, title };
}

/* ── layout ───────────────────────────────────────────── */
const CHAR_W = 0.6;   // label width estimate per character, as a share of font size

/**
 * Place stars on spiral arms. Biggest words sit near the bright core.
 * Returns { stars: [{ word, value, uses, docs, rank, x, y, r, fs, tier, labelY, box }], hidden, dust, field, arms }
 */
export function layout(words, seed, { arms = 3, fsMin = 13, fsMax = 44, charW = CHAR_W, h = SIZE } = {}) {
  const R = createRandom(hashString(String(seed)));
  /* h > SIZE makes a tall sky for phones. The spiral stays round in the middle; words that
     don't fit on its arms become wandering stars in the open sky above and below it. */
  const CY = h / 2, yk = 0.92;
  const C = SIZE / 2, twist = 2.3 + R() * 0.5, spin = R() * Math.PI * 2;
  const max = words.length ? words[0].value : 1, min = words.length ? words[words.length - 1].value : 0;
  const scale = v => max === min ? 0.6 : Math.sqrt((v - min) / (max - min));
  const stars = [], boxes = [], hidden = [];
  const fits = b => b.x0 >= 18 && b.x1 <= SIZE - 18 && b.y0 >= 18 && b.y1 <= h - 18 &&
    boxes.every(o => b.x1 + 8 < o.x0 || b.x0 - 8 > o.x1 || b.y1 + 4 < o.y0 || b.y0 - 4 > o.y1);

  /* Phones show the sky small, so compact mode uses bigger type (fsMin 24+); then the
     stars spread further out to make room. */
  const reach = fsMin > 18 ? 400 : 330;
  words.forEach((w, i) => {
    const s = scale(w.value);
    const fs = Math.round(fsMin + s * (fsMax - fsMin)), r = +((2.2 + s * 6.8) * (fsMin / 13 > 1.4 ? 1.5 : 1)).toFixed(1);
    const tier = i < Math.max(1, Math.round(words.length * 0.1)) ? 0 : i < words.length * 0.35 ? 1 : i < words.length * 0.7 ? 2 : 3;
    const halfW = Math.max(r * 2, w.word.length * fs * charW / 2);
    const arm = i % arms;
    const want = i === 0 ? 0 : 90 + (i / Math.max(1, words.length - 1)) * reach;   // distance from the core
    let placed = null;
    const tries = h > SIZE && tier < 2 ? 900 : 260;               // in a tall sky, the brightest words get every chance to stay on the arms
    for (let t = 0; t < tries && !placed; t++) {
      const spread = 1 + t / 40;
      let dist = i === 0 ? t * 3 : want * (0.85 + R() * 0.3) + (R() - 0.5) * 30 * spread;
      dist = Math.max(0, Math.min(440, dist));
      const theta = spin + arm * (Math.PI * 2 / arms) + twist * Math.log(1 + dist / 60) + (R() - 0.5) * 0.35 * spread;
      const x = C + Math.cos(theta) * dist, y = CY + Math.sin(theta) * dist * yk;
      const labelY = y + r + fs * 0.95;
      const box = { x0: x - halfW, x1: x + halfW, y0: y - r - 3, y1: labelY + fs * 0.25 };
      if (fits(box)) placed = { x: +x.toFixed(1), y: +y.toFixed(1), labelY: +labelY.toFixed(1), box };
    }
    for (let t = 0; t < 400 && !placed && h > SIZE; t++) {
      const x = 40 + R() * (SIZE - 80), y = 120 + R() * (h - 160);   // clear of the Customize button
      if (Math.abs(y - CY) < 440) continue;                          // only above and below the round spiral
      const labelY = y + r + fs * 0.95;
      const box = { x0: x - halfW, x1: x + halfW, y0: y - r - 3, y1: labelY + fs * 0.25 };
      if (fits(box)) placed = { x: +x.toFixed(1), y: +y.toFixed(1), labelY: +labelY.toFixed(1), box };
    }
    if (!placed) { hidden.push(w.word); return; }
    boxes.push(placed.box);
    stars.push({ word: w.word, value: w.value, uses: w.uses, docs: w.docs, rank: i + 1, r, fs, tier, ...placed });
  });

  // spiral dust along the arms, and a quiet field of background stars
  const dust = [];
  for (let k = 0; k < 900; k++) {
    const arm = k % arms, d = 30 + Math.pow(R(), 0.8) * 430;
    const theta = spin + arm * (Math.PI * 2 / arms) + twist * Math.log(1 + d / 60) + (R() - 0.5) * (0.5 + 60 / (d + 30));
    dust.push({ x: +(C + Math.cos(theta) * d).toFixed(1), y: +(CY + Math.sin(theta) * d * yk).toFixed(1),
      r: +(0.4 + R() * 1.3).toFixed(2), o: +(0.15 + R() * 0.55).toFixed(2), arm });
  }
  const field = [];
  for (let k = 0; k < Math.round(160 * h / SIZE); k++) field.push({ x: +(R() * SIZE).toFixed(1), y: +(R() * h).toFixed(1), r: +(0.3 + R() * 1.1).toFixed(2), o: +(0.2 + R() * 0.6).toFixed(2) });
  return { stars, hidden, dust, field, arms, spin, twist, h };
}

/* ── SVG (on screen, and the SVG download) ─────────────── */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FONT = "'Space Grotesk', 'Segoe UI', Helvetica, Arial, sans-serif";

export function describeStar(s, countBy) {
  return s.word + ': used ' + s.uses + (s.uses === 1 ? ' time' : ' times') + ' in ' + s.docs + (s.docs === 1 ? ' note' : ' notes') +
    '. Rank ' + s.rank + (countBy === 'docs' ? ' by notes.' : ' by total uses.');
}

export function renderSVG(L, palette, { title = 'My Word Galaxy', desc = '', countBy = 'docs', interactive = true, font = 'clean' } = {}) {
  const P = PALETTES[palette] || PALETTES.aurora, FT = fontOf(font), H = L.h || SIZE;
  const dust = L.dust.map(d => '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + d.r + '" fill="' + P.arms[d.arm % P.arms.length] + '" opacity="' + d.o + '"/>').join('');
  const field = L.field.map(d => '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + d.r + '" fill="#fff" opacity="' + d.o + '"/>').join('');
  const stars = L.stars.map((s, i) => {
    const col = P.stars[s.tier];
    const attrs = interactive ? ' tabindex="0" role="button" data-i="' + i + '" aria-label="' + esc(describeStar(s, countBy)) + '"' : '';
    return '<g class="wg-star"' + attrs + ' style="--d:' + (i * 0.035).toFixed(2) + 's">' +
      '<circle class="wg-halo" cx="' + s.x + '" cy="' + s.y + '" r="' + (s.r * 3.2).toFixed(1) + '" fill="url(#wg-glow-' + s.tier + ')"/>' +
      '<circle class="wg-core" cx="' + s.x + '" cy="' + s.y + '" r="' + s.r + '" fill="' + col + '"/>' +
      '<text x="' + s.x + '" y="' + s.labelY + '" font-size="' + s.fs + '" fill="' + (s.tier < 2 ? P.label : P.dim) + '" text-anchor="middle" font-family="' + esc(FT.family) + '" font-weight="' + (s.tier === 0 ? FT.w[0] : FT.w[1]) + '">' + esc(s.word) + '</text></g>';
  }).join('');
  const glows = P.stars.map((c, t) => '<radialGradient id="wg-glow-' + t + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".55"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + SIZE + ' ' + H + '" class="wg-svg" role="group" aria-labelledby="wg-svg-title wg-svg-desc">' +
    '<title id="wg-svg-title">' + esc(title) + '</title><desc id="wg-svg-desc">' + esc(desc) + '</desc>' +
    '<defs><radialGradient id="wg-bg" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="' + P.bg0 + '"/><stop offset="1" stop-color="' + P.bg1 + '"/></radialGradient>' +
    '<radialGradient id="wg-core"><stop offset="0" stop-color="' + P.core + '" stop-opacity=".85"/><stop offset=".25" stop-color="' + P.arms[1] + '" stop-opacity=".35"/><stop offset="1" stop-color="' + P.arms[0] + '" stop-opacity="0"/></radialGradient>' +
    glows + '</defs>' +
    '<rect width="' + SIZE + '" height="' + H + '" fill="url(#wg-bg)"/>' +
    '<g class="wg-field">' + field + '</g>' +
    '<g class="wg-dust">' + dust + '</g>' +
    '<circle cx="500" cy="' + H / 2 + '" r="190" fill="url(#wg-core)"/>' +
    '<g class="wg-stars">' + stars + '</g></svg>';
}

/* ── canvas (the PNG card) ─────────────────────────────── */
function glow(g, x, y, r, color, alpha) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, hexA(color, alpha)); gr.addColorStop(1, hexA(color, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
function hexA(hex, a) {
  const h = hex.replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
}

/** Draw the galaxy square onto a 2D context at (ox, oy), size px wide. Same layout, same colors as the SVG. */
export function drawGalaxy(g, L, palette, ox, oy, size, font = 'clean') {
  const P = PALETTES[palette] || PALETTES.aurora, k = size / SIZE, FT = fontOf(font), H = L.h || SIZE, CY = H / 2;
  g.save(); g.translate(ox, oy); g.scale(k, k);
  const bg = g.createRadialGradient(500, CY, 0, 500, CY, 700 * Math.max(1, H / SIZE));
  bg.addColorStop(0, P.bg0); bg.addColorStop(1, P.bg1);
  g.fillStyle = bg; g.fillRect(0, 0, SIZE, H);
  L.field.forEach(d => { g.globalAlpha = d.o; g.fillStyle = '#fff'; g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.fill(); });
  L.dust.forEach(d => { g.globalAlpha = d.o; g.fillStyle = P.arms[d.arm % P.arms.length]; g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.fill(); });
  g.globalAlpha = 1;
  const core = g.createRadialGradient(500, CY, 0, 500, CY, 190);
  core.addColorStop(0, hexA(P.core, 0.85)); core.addColorStop(0.25, hexA(P.arms[1], 0.35)); core.addColorStop(1, hexA(P.arms[0], 0));
  g.fillStyle = core; g.beginPath(); g.arc(500, CY, 190, 0, Math.PI * 2); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  L.stars.forEach(s => {
    glow(g, s.x, s.y, s.r * 3.2, P.stars[s.tier], 0.55);
    g.fillStyle = P.stars[s.tier]; g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill();
    g.fillStyle = s.tier < 2 ? P.label : P.dim;
    g.font = (s.tier === 0 ? FT.w[0] : FT.w[1]) + ' ' + s.fs + 'px ' + FT.family;
    g.fillText(s.word, s.x, s.labelY);
  });
  g.restore();
}

/** The 1080 x 1350 share card: title, galaxy, top words, honest counts, a small credit. */
export function drawCard(canvas, L, palette, info) {
  /* a tall phone sky makes a tall card (about story size); dy moves everything under the galaxy down */
  const W = 1080, dy = Math.round(W * ((L.h || SIZE) - SIZE) / SIZE), H = 1350 + dy, P = PALETTES[palette] || PALETTES.aurora;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.fillStyle = P.bg1; g.fillRect(0, 0, W, H);
  drawGalaxy(g, L, palette, 0, 120, W, info.font);
  // soft fades where the galaxy meets the bands
  let f = g.createLinearGradient(0, 120, 0, 220); f.addColorStop(0, P.bg1); f.addColorStop(1, hexA(P.bg1, 0)); g.fillStyle = f; g.fillRect(0, 120, W, 100);
  f = g.createLinearGradient(0, 1100 + dy, 0, 1200 + dy); f.addColorStop(0, hexA(P.bg1, 0)); f.addColorStop(1, P.bg1); g.fillStyle = f; g.fillRect(0, 1100 + dy, W, 100);
  g.textAlign = 'center';
  g.fillStyle = P.arms[0]; g.font = "700 22px 'Space Mono', monospace"; g.fillText('MY WORD GALAXY · ' + info.year, W / 2, 60);
  g.fillStyle = P.label; g.font = "700 44px 'Unbounded', 'Space Grotesk', sans-serif";
  fitText(g, info.title, W - 120, 44, "'Unbounded', 'Space Grotesk', sans-serif", '700'); g.fillText(info.title, W / 2, 112);
  g.font = "500 30px " + FONT; g.fillStyle = P.label;
  const top = info.top.slice(0, 5).map(w => w.word).join('  ·  ');
  fitText(g, top, W - 120, 30, FONT, '500'); g.fillText(top, W / 2, 1210 + dy);
  g.font = "400 22px 'Space Mono', monospace"; g.fillStyle = P.dim;
  g.fillText(info.line, W / 2, 1256 + dy);
  g.font = "400 18px 'Space Mono', monospace"; g.fillStyle = hexA(P.dim, 0.8);
  g.fillText('Made with Magick Mica TV', W / 2, 1310 + dy);
  return canvas;
}
function fitText(g, text, maxW, size, family, weight) {
  do { g.font = weight + ' ' + size + 'px ' + family; size -= 2; } while (g.measureText(text).width > maxW && size > 14);
}

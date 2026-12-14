/* ============================================================
   MY VOCABULARY GARDEN · the garden        vocabulary-garden/garden.js
   Meaningful words become plants in three garden beds. The more
   notes a word appears in, the taller it grows. Each word always
   grows the same kind of flower, in the same color.
   Pure functions; nothing saved or sent.
   ============================================================ */
import { analyse } from '../word-galaxy/galaxy.js';
import { createRandom, hashString } from '../shared/seeded-random.js';

export const TOP_CHOICES = [15, 24, 36];
export const W = 1000, H = 760;
export const FLOWERS = ['daisy', 'tulip', 'sunflower', 'lupine', 'rosette', 'starlily'];
export const PETALS = ['#ffa6e1', '#c4a3e6', '#8fe9ff', '#ffd38f', '#9fb4ff', '#ff9cc8', '#8ff5c8', '#f4eefb'];
export const TIMES = Object.freeze({
  night: { name: 'Night garden', top: '#040509', mid: '#131c3f', bottom: '#2f2f70', soil: '#1a1430', grass: '#3d7f86', label: '#f4eefb', moon: true },
  morning: { name: 'Morning garden', top: '#9fb4ff', mid: '#d5c2dc', bottom: '#ffd1ec', soil: '#3a2a4a', grass: '#4fa58f', label: '#f4eefb', moon: false }
});

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** The flower and color a word always grows. */
export function flowerFor(word) {
  const h = hashString('garden:' + word);
  return { kind: FLOWERS[h % FLOWERS.length], color: PETALS[(h >>> 8) % PETALS.length] };
}

/** Analyse the writing and pick the garden's highlights. */
export function growGarden(texts, { top = 24, countBy = 'docs', dated = null } = {}) {
  const A = analyse(texts, { top, countBy });
  const w = A.words;
  if (!w.length) return { A, words: [], finds: null };
  const tallest = w[0];
  const rare = w.slice(3).find(x => x.word.replace(/[^\p{L}]/gu, '').length >= 8) || null;
  let fresh = null;
  if (dated && dated.length >= 12) {
    // Freshest sprout: of the top words, the one whose notes sit latest in the year on average.
    const times = new Map(w.map(x => [x.word, []]));
    dated.forEach(n => {
      const t = Date.parse(n.date); if (!isFinite(t)) return;
      const seen = new Set(String(n.text).toLowerCase().match(/[\p{L}][\p{L}'’-]*/gu) || []);
      seen.forEach(word => times.has(word) && times.get(word).push(t));
    });
    let best = -Infinity;
    w.forEach(x => { const a = times.get(x.word); if (a.length >= 3) { const avg = a.reduce((s, t) => s + t, 0) / a.length; if (avg > best) { best = avg; fresh = x; } } });
    if (fresh === tallest) fresh = null;
  }
  const r = createRandom('garden-name:' + w.slice(0, 3).map(x => x.word).join('|'));
  const names = [
    () => 'The ' + cap(tallest.word) + ' Garden',
    () => cap(tallest.word) + ' & ' + cap((w[1] || tallest).word) + ' Gardens',
    () => 'A Garden of ' + cap(tallest.word),
    () => 'The ' + cap((w[1] || tallest).word) + ' Conservatory'
  ];
  return { A, words: w, finds: { tallest, rare, fresh, title: r.pick(names)() } };
}

/**
 * Place plants in garden beds. Top-ranked words go in the back (top) bed and grow tallest.
 * Phones get five narrow beds of three, drawn bigger, so every label stays readable.
 */
export function plant(words, seed, { compact = false } = {}) {
  const R = createRandom('garden:' + seed);
  const beds = compact ? Math.max(1, Math.ceil(words.length / 3)) : 3, per = Math.ceil(words.length / beds);
  const max = words.length ? words[0].value : 1, min = words.length ? words[words.length - 1].value : 0;
  const t = v => max === min ? 0.6 : Math.sqrt((v - min) / (max - min));
  const bandH = compact ? 340 : 210, top0 = compact ? 130 : 150, k0 = compact ? 1.4 : 1;
  const groundYs = [], plants = [];
  for (let b = 0; b < beds; b++) {
    const row = R.shuffle(words.slice(b * per, (b + 1) * per)), n = row.length;
    const gap = (W - 80) / Math.max(compact ? 3 : n, 1), off = compact ? (W - 80 - gap * n) / 2 : 0;
    const groundY = top0 + b * bandH + bandH - 60;
    groundYs.push(groundY);
    row.forEach((w, i) => {
      const k = t(w.value), f = flowerFor(w.word);
      const stem = Math.round(compact ? 40 + k * 90 : 48 + k * 100);
      const head = Math.round((11 + k * 15) * k0);
      const fs = Math.max(compact ? 30 : 12, Math.min(compact ? 46 : 17, Math.floor((gap - 12) / (w.word.length * 0.6))));
      plants.push({ ...w, rank: words.indexOf(w) + 1, bed: b, x: Math.round(40 + off + gap * (i + 0.5) + R.range(-gap * 0.06, gap * 0.06)), groundY, stem, head, fs,
        kind: f.kind, color: f.color, sway: R.range(-6, 6) * k0 });
    });
  }
  return { plants, compact, W, H: compact ? top0 + beds * bandH + 20 : H, groundYs };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BODY = "'Space Grotesk', system-ui, sans-serif", MONO = "'Space Mono', ui-monospace, monospace", DISPLAY = "Unbounded, 'Arial Black', system-ui, sans-serif";

function flower(kind, s, c, special) {
  const glow = special ? `<circle r="${s * 1.9}" fill="${c}" opacity=".18"/>` : '';
  let out = glow;
  const ring = (n, fn) => { for (let i = 0; i < n; i++) out += fn(i * 360 / n); };
  switch (kind) {
    case 'daisy': ring(10, a => `<ellipse rx="${(s * 0.32).toFixed(1)}" ry="${(s * 0.95).toFixed(1)}" cy="${(-s * 0.85).toFixed(1)}" fill="${c}" transform="rotate(${a})"/>`); out += `<circle r="${(s * 0.42).toFixed(1)}" fill="#ffd38f"/>`; break;
    case 'tulip': out += `<path d="M${-s} ${-s * 0.2} C${-s} ${s * 0.9} ${s} ${s * 0.9} ${s} ${-s * 0.2} L${s * 0.5} ${-s * 0.9} L0 ${-s * 0.3} L${-s * 0.5} ${-s * 0.9}Z" fill="${c}"/>`; break;
    case 'sunflower': ring(16, a => `<path d="M0 0 L${(s * 0.2).toFixed(1)} ${(-s * 0.7).toFixed(1)} L0 ${(-s * 1.25).toFixed(1)} L${(-s * 0.2).toFixed(1)} ${(-s * 0.7).toFixed(1)}Z" fill="${c}" transform="rotate(${a})"/>`); out += `<circle r="${(s * 0.55).toFixed(1)}" fill="#2f2f70"/><circle r="${(s * 0.55).toFixed(1)}" fill="none" stroke="${c}" stroke-opacity=".5" stroke-dasharray="2 3"/>`; break;
    case 'lupine': for (let i = 0; i < 6; i++) { const y = -i * s * 0.42, rr = s * (0.5 - i * 0.055); out += `<circle cx="${(-rr * 0.6).toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${c}" opacity="${(1 - i * 0.08).toFixed(2)}"/><circle cx="${(rr * 0.6).toFixed(1)}" cy="${(y - s * 0.2).toFixed(1)}" r="${rr.toFixed(1)}" fill="${c}" opacity="${(0.9 - i * 0.08).toFixed(2)}"/>`; } break;
    case 'rosette': [1, 0.72, 0.45].forEach((k, i) => { out += `<circle r="${(s * k).toFixed(1)}" fill="${c}" opacity="${0.55 + i * 0.2}" stroke="#040509" stroke-opacity=".25"/>`; }); break;
    case 'starlily': ring(6, a => `<path d="M0 0 C${s * 0.35} ${-s * 0.5} ${s * 0.15} ${-s} 0 ${-s * 1.2} C${-s * 0.15} ${-s} ${-s * 0.35} ${-s * 0.5} 0 0Z" fill="${c}" transform="rotate(${a})"/>`); out += `<circle r="${(s * 0.18).toFixed(1)}" fill="#f4eefb"/>`; break;
  }
  return out;
}

function sceneBody(L, time, { rareWord = null, interactive = true } = {}) {
  const T = TIMES[time] || TIMES.night, r = createRandom('garden-sky:' + time);
  let out = `<defs><linearGradient id="vg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.top}"/><stop offset=".6" stop-color="${T.mid}"/><stop offset="1" stop-color="${T.bottom}"/></linearGradient></defs>`;
  const k = L.compact ? 1.6 : 1;
  out += `<rect width="${W}" height="${L.H}" fill="url(#vg-sky)"/>`;
  if (T.moon) { for (let i = 0; i < 90; i++) out += `<circle cx="${r.int(0, W)}" cy="${r.int(0, 140)}" r="${r.range(0.5, 1.6).toFixed(1)}" fill="#fff" opacity="${r.range(0.3, 0.9).toFixed(2)}"/>`; out += `<circle cx="880" cy="70" r="30" fill="#f4eefb" opacity=".9"/><circle cx="894" cy="62" r="26" fill="${T.top}"/>`; }
  else out += `<circle cx="120" cy="80" r="46" fill="#fff4dc" opacity=".7"/>`;
  L.groundYs.forEach(gy => {
    out += `<path d="M20 ${gy} Q500 ${gy - 14} 980 ${gy} L980 ${gy + 34 * k} Q500 ${gy + 44 * k} 20 ${gy + 34 * k}Z" fill="${T.soil}" stroke="${T.grass}" stroke-opacity=".6"/>`;
  });
  L.plants.forEach((p, i) => {
    const hx = p.x + p.sway, hy = p.groundY - p.stem;
    const special = rareWord && p.word === rareWord;
    const attrs = interactive ? ` class="vg-plant" data-i="${i}" tabindex="0" role="button" aria-label="${esc(p.word)}, rank ${p.rank}"` : '';
    out += `<g${attrs}>`;
    if (interactive) { const hw = Math.max(p.head * 1.4, p.word.length * p.fs * 0.32), top = hy - p.head * 2.6; out += `<rect x="${(p.x - hw).toFixed(1)}" y="${top.toFixed(1)}" width="${(hw * 2).toFixed(1)}" height="${(p.groundY + 30 * k - top).toFixed(1)}" fill="transparent"/>`; }
    out += `<path d="M${p.x} ${p.groundY} Q${p.x} ${(p.groundY + hy) / 2} ${hx} ${hy}" stroke="${T.grass}" stroke-width="${L.compact ? 4 : 3}" fill="none"/>`;
    out += `<path d="M${p.x} ${p.groundY - p.stem * 0.35} q${-14 * k} ${-6 * k} ${-18 * k} ${-18 * k} q${12 * k} ${2 * k} ${18 * k} ${18 * k}Z" fill="${T.grass}"/>`;
    out += `<g transform="translate(${hx} ${hy})">${flower(p.kind, p.head, p.color, special)}</g>`;
    out += `<text x="${p.x}" y="${p.groundY + 24 * k}" text-anchor="middle" font-family="${BODY}" font-weight="500" font-size="${p.fs}" fill="${T.label}">${esc(p.word)}</text>`;
    out += `</g>`;
  });
  return out;
}

export function renderGarden(L, time, { title = 'My Vocabulary Garden', rareWord = null } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${L.H}" role="group" aria-label="${esc(title)}: a garden of ${L.plants.length} words">${sceneBody(L, time, { rareWord })}</svg>`;
}

export function renderGardenCard(L, time, { title, line, rareWord, top = [] }) {
  const ts = title.length > 30 ? 40 : title.length > 22 ? 48 : 56;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350"><rect width="1080" height="1350" fill="#0b0f24"/>`;
  out += `<text x="540" y="96" text-anchor="middle" font-family="${MONO}" font-size="22" letter-spacing="6" fill="#8ff5c8">MY VOCABULARY GARDEN</text>`;
  out += `<text x="540" y="168" text-anchor="middle" font-family="${DISPLAY}" font-weight="700" font-size="${ts}" fill="#f4eefb">${esc(title)}</text>`;
  out += `<text x="540" y="214" text-anchor="middle" font-family="${MONO}" font-size="22" fill="#d5c2dc">${esc(line)}</text>`;
  out += `<g transform="translate(40 260)"><svg width="1000" height="760" viewBox="0 0 ${W} ${H}">${sceneBody(L, time, { rareWord, interactive: false })}</svg></g>`;
  out += `<rect x="40" y="260" width="1000" height="760" fill="none" stroke="#8ff5c8" stroke-opacity=".45" stroke-width="2"/>`;
  out += `<text x="540" y="1090" text-anchor="middle" font-family="${MONO}" font-size="20" letter-spacing="3" fill="#bdb3cc">TALLEST BLOOMS</text>`;
  out += `<text x="540" y="1150" text-anchor="middle" font-family="${BODY}" font-weight="500" font-size="36" fill="#f4eefb">${esc(top.slice(0, 5).join(' · '))}</text>`;
  out += `<text x="540" y="1300" text-anchor="middle" font-family="${MONO}" font-size="19" fill="#bdb3cc" opacity=".85">Made with Magick Mica TV</text>`;
  return out + `</svg>`;
}

export function describePlant(p, countBy, unit = 'notes') {
  return `${p.word}: a ${p.kind === 'starlily' ? 'star lily' : p.kind}, in ${p.docs} ${p.docs === 1 ? unit.replace(/s$/, '') : unit}, used ${p.uses} ${p.uses === 1 ? 'time' : 'times'}. Rank ${p.rank} ${countBy === 'docs' ? 'by ' + unit : 'by total uses'}.`;
}

/** The six flowers, each drawn small, for the flower key. */
export const FLOWER_NAMES = { daisy: 'Daisy', tulip: 'Tulip', sunflower: 'Sunflower', lupine: 'Lupine', rosette: 'Rosette', starlily: 'Star lily' };
export const FLOWER_NOTES = {
  daisy: 'Ten soft petals around a golden middle.',
  tulip: 'A cup-shaped bloom with pointed tips.',
  sunflower: 'Spiky petals around a big dark seed face.',
  lupine: 'A tall spike of little blooms stacked up the stem.',
  rosette: 'Rings of petals folded inside each other.',
  starlily: 'Six slim petals that open like a star.'
};
export function flowerIcon(kind, color = '#c4a3e6') {
  const y = kind === 'lupine' ? 16 : kind === 'tulip' ? 4 : 0, s = kind === 'tulip' ? 20 : 14;
  return `<svg viewBox="-24 -26 48 52" width="56" height="60" aria-hidden="true" focusable="false"><g transform="translate(0 ${y})">${flower(kind, s, color, false)}</g></svg>`;
}

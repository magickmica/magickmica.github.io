/* ============================================================
   MY CREATOR ARCADE CARD · the card            creator-card/card.js
   A collectible card made from public notes. The stats are
   playful: each one comes from a simple, stated count, and none
   is a judgement of the person. Pure functions; nothing saved.
   ============================================================ */
import { analyse } from '../word-galaxy/galaxy.js';
import { createRandom, hashString } from '../shared/seeded-random.js';

export const CW = 750, CH = 1050;
const CLASSES = ['Cosmic Cartographer', 'Neon Poet', 'Dream Engineer', 'Glitter Archivist', 'Moonlight Correspondent', 'Wonder Technician',
  'Chrome Daydreamer', 'Sparkle Scientist', 'Pixel Gardener', 'Starlight Broadcaster', 'Velvet Inventor', 'Aurora Collector'];
const MOVES = ['Cascade', 'Beam', 'Spiral', 'Bloom', 'Burst', 'Echo', 'Wave', 'Loop', 'Glow-Up', 'Orbit'];
const ITEMS = ['Lantern', 'Compass', 'Cassette', 'Telescope', 'Snow Globe', 'Floppy Disk', 'Music Box', 'Kaleidoscope', 'Pager', 'Map'];
export const FOILS = [['#8fe9ff', '#c4a3e6', '#ffa6e1'], ['#ffd38f', '#ffa6e1', '#c4a3e6'], ['#8ff5c8', '#8fe9ff', '#9fb4ff'], ['#ffa6e1', '#ffd1ec', '#9fb4ff']];
const cap = s => s.replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase());
const EMOJI = /\p{Extended_Pictographic}/u;

export function rarity(n) {
  return n >= 800 ? 'Cosmic Holo' : n >= 200 ? 'Holo' : n >= 50 ? 'Rare' : 'Common';
}

/** The longest run of consecutive days with at least one note. */
export function longestStreak(dates) {
  const days = [...new Set((dates || []).map(d => String(d).slice(0, 10)).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  let best = 0, run = 0, prev = null;
  days.forEach(d => {
    const t = Date.parse(d + 'T00:00:00Z');
    run = prev != null && t - prev === 86400000 ? run + 1 : 1;
    best = Math.max(best, run); prev = t;
  });
  return best;
}

const clamp = v => Math.max(1, Math.min(99, Math.round(v)));

/**
 * src: { texts, dated?, label, handle? }
 * Returns the card: { name, handle, cls, level, rarity, number, foil, top, move, item, stats: [{ key, label, value, how }] }
 */
export function buildCard(src) {
  const texts = (src.texts || []).filter(t => t && String(t).trim());
  const A = analyse(texts, { top: 20, countBy: 'docs' });
  if (A.words.length < 3) return null;
  const n = texts.length, top = A.words.map(w => w.word);
  const seed = (src.handle || src.label || 'paste') + ':' + top.slice(0, 3).join('|');
  const r = createRandom('creator-card:' + seed);
  const rare = A.words.slice(3).find(w => w.word.length >= 8) || A.words[3] || A.words[1];

  const q = texts.filter(t => t.includes('?')).length / n;
  const spark = texts.filter(t => t.includes('!') || EMOJI.test(t)).length / n;
  const variety = A.count.keptTokens ? A.count.uniqueWords / A.count.keptTokens : 0;
  const stats = [
    { key: 'curiosity', label: 'Curiosity', value: clamp(q * 250), how: Math.round(q * 100) + '% of notes ask a question' },
    { key: 'sparkle', label: 'Sparkle', value: clamp(spark * 160), how: Math.round(spark * 100) + '% of notes have a “!” or an emoji' },
    { key: 'vocab', label: 'Word Range', value: clamp(variety * 400), how: A.count.uniqueWords.toLocaleString('en-US') + ' different meaningful words' },
    { key: 'stamina', label: 'Stamina', value: clamp(99 * Math.log10(1 + n) / Math.log10(1 + 2000)), how: n.toLocaleString('en-US') + (src.kind === 'paste' ? ' pieces of writing' : ' notes') }
  ];
  const streak = src.dated ? longestStreak(src.dated.map(d => d.date)) : 0;
  if (streak) stats.push({ key: 'streak', label: 'Streak', value: clamp(streak * 3), how: 'Longest run: ' + streak + ' day' + (streak === 1 ? '' : 's') + ' in a row' });

  return {
    name: (src.label && src.kind !== 'paste' ? src.label : 'Mystery Writer').slice(0, 40), handle: src.handle || null,
    cls: r.pick(CLASSES), level: Math.floor(Math.sqrt(n)) + 1, rarity: rarity(n),
    number: String((hashString(seed) % 9999) + 1).padStart(4, '0'), foil: FOILS[hashString(top[0]) % FOILS.length],
    top: top.slice(0, 3), move: cap(top[0]) + ' ' + r.pick(MOVES), item: cap(rare.word) + ' ' + r.pick(ITEMS),
    stats, notes: n, unit: src.kind === 'paste' ? 'pieces' : 'notes'
  };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BODY = "'Space Grotesk', system-ui, sans-serif", MONO = "'Space Mono', ui-monospace, monospace", DISPLAY = "Unbounded, 'Arial Black', system-ui, sans-serif";
const fit = (text, max, base, min = 18) => Math.max(min, Math.min(base, Math.floor(max / (String(text).length * 0.62))));

/** The card as SVG (750 × 1050). `size` sets width/height attributes for export. */
export function renderCard(C, { width = null } = {}) {
  const [a, b, c] = C.foil, r = createRandom('card-art:' + C.number + C.top.join());
  const dims = width ? ` width="${width}" height="${Math.round(width * CH / CW)}"` : '';
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CW} ${CH}"${dims} role="img" aria-label="${esc(`Creator Arcade Card: ${C.name}, ${C.cls}, level ${C.level}, ${C.rarity}.`)}">
<defs>
<linearGradient id="cc-foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".35" stop-color="${b}"/><stop offset=".65" stop-color="${c}"/><stop offset="1" stop-color="${a}"/></linearGradient>
<linearGradient id="cc-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1f4d"/><stop offset="1" stop-color="#07081a"/></linearGradient>
<radialGradient id="cc-art" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="${b}" stop-opacity=".55"/><stop offset=".5" stop-color="#2f2f70" stop-opacity=".6"/><stop offset="1" stop-color="#040509"/></radialGradient>
<clipPath id="cc-clip"><rect x="60" y="170" width="630" height="330" rx="18"/></clipPath>
</defs>
<rect width="${CW}" height="${CH}" rx="40" fill="url(#cc-foil)"/>
<rect x="18" y="18" width="${CW - 36}" height="${CH - 36}" rx="28" fill="url(#cc-body)"/>`;
  // header
  out += `<text x="60" y="100" font-family="${DISPLAY}" font-weight="700" font-size="${fit(C.name, 470, 44, 24)}" fill="#f4eefb">${esc(C.name)}</text>`;
  out += `<text x="690" y="84" text-anchor="end" font-family="${MONO}" font-size="18" fill="${a}">LV</text><text x="690" y="122" text-anchor="end" font-family="${DISPLAY}" font-weight="700" font-size="40" fill="${a}">${C.level}</text>`;
  out += `<text x="60" y="142" font-family="${MONO}" font-size="20" letter-spacing="2" fill="#d5c2dc">${esc((C.handle ? '@' + C.handle + ' · ' : '') + C.cls.toUpperCase())}</text>`;
  // art window
  out += `<g clip-path="url(#cc-clip)"><rect x="60" y="170" width="630" height="330" fill="url(#cc-art)"/>`;
  for (let i = 0; i < 70; i++) out += `<circle cx="${r.int(60, 690)}" cy="${r.int(170, 500)}" r="${r.range(0.6, 2.2).toFixed(1)}" fill="#fff" opacity="${r.range(0.3, 0.9).toFixed(2)}"/>`;
  for (let i = 0; i < 3; i++) out += `<ellipse cx="375" cy="335" rx="${150 + i * 70}" ry="${40 + i * 22}" fill="none" stroke="${[a, b, c][i]}" stroke-opacity=".55" stroke-width="2" transform="rotate(${-14 + i * 9} 375 335)"/>`;
  out += `<circle cx="375" cy="335" r="70" fill="#040509" fill-opacity=".55" stroke="url(#cc-foil)" stroke-width="3"/>`;
  out += `<text x="375" y="362" text-anchor="middle" font-family="${DISPLAY}" font-weight="700" font-size="76" fill="#f4eefb">${esc(C.top[0].charAt(0).toUpperCase())}</text>`;
  out += `<text x="80" y="484" font-family="${MONO}" font-size="16" letter-spacing="2" fill="#f4eefb" opacity=".85">${esc(C.top.join(' · ').toUpperCase())}</text></g>`;
  out += `<rect x="60" y="170" width="630" height="330" rx="18" fill="none" stroke="url(#cc-foil)" stroke-width="3"/>`;
  // stats
  C.stats.forEach((s, i) => {
    const y = 548 + i * 46;
    out += `<text x="60" y="${y + 6}" font-family="${MONO}" font-size="19" letter-spacing="1" fill="#d5c2dc">${esc(s.label.toUpperCase())}</text>`;
    out += `<rect x="250" y="${y - 12}" width="360" height="18" rx="9" fill="#040509" stroke="#ffffff" stroke-opacity=".12"/>`;
    out += `<rect x="250" y="${y - 12}" width="${(360 * s.value / 99).toFixed(1)}" height="18" rx="9" fill="url(#cc-foil)"/>`;
    out += `<text x="690" y="${y + 6}" text-anchor="end" font-family="${DISPLAY}" font-weight="700" font-size="22" fill="#f4eefb">${s.value}</text>`;
  });
  // move + item
  const y0 = 548 + C.stats.length * 46 + 10;
  out += `<rect x="60" y="${y0}" width="630" height="150" rx="18" fill="#040509" fill-opacity=".55" stroke="#ffffff" stroke-opacity=".12"/>`;
  out += `<text x="84" y="${y0 + 38}" font-family="${MONO}" font-size="16" letter-spacing="3" fill="${a}">SIGNATURE MOVE</text>`;
  out += `<text x="84" y="${y0 + 72}" font-family="${BODY}" font-weight="500" font-size="${fit(C.move, 580, 30)}" fill="#f4eefb">${esc(C.move)}</text>`;
  out += `<text x="84" y="${y0 + 106}" font-family="${MONO}" font-size="16" letter-spacing="3" fill="${c}">SPECIAL ITEM</text>`;
  out += `<text x="84" y="${y0 + 136}" font-family="${BODY}" font-weight="500" font-size="${fit(C.item, 580, 26)}" fill="#f4eefb">${esc(C.item)}</text>`;
  // footer
  out += `<text x="60" y="${CH - 56}" font-family="${MONO}" font-size="17" fill="#bdb3cc">No. ${C.number} / 9999</text>`;
  out += `<text x="${CW / 2}" y="${CH - 56}" text-anchor="middle" font-family="${MONO}" font-size="15" fill="#bdb3cc" opacity=".8">Wonder Machine · Magick Mica TV</text>`;
  out += `<text x="690" y="${CH - 56}" text-anchor="end" font-family="${MONO}" font-weight="700" font-size="17" fill="${b}">★ ${esc(C.rarity.toUpperCase())}</text>`;
  return out + `</svg>`;
}

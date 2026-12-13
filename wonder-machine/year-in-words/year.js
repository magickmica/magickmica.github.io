/* ============================================================
   MY YEAR IN WORDS · the keepsake              year-in-words/year.js
   One public year of dated notes becomes a word calendar:
   a word for each month, the words of the year, the word that
   showed up most steadily, and the word that broke out late.
   Pure functions; nothing saved or sent.
   ============================================================ */
import { countWords, topWords } from '../shared/text-analysis.js';
import { GALAXY_STOP } from '../word-galaxy/galaxy.js';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTH_COLORS = ['#8fe9ff', '#9fb4ff', '#8ff5c8', '#c4a3e6', '#ffa6e1', '#ffd38f', '#6ff5e6', '#ff9cc8', '#c4a3e6', '#ffd38f', '#9fb4ff', '#f4eefb'];

const monthOf = d => { const m = /^(\d{4})-(\d{2})/.exec(String(d || '')); return m ? { y: +m[1], m: +m[2] - 1 } : null; };

/**
 * dated: [{ date: 'YYYY-MM-DD…', text }]. Notes outside `year` are ignored.
 * Returns { year, notes, months: [{ index, name, notes, word, top }], wordsOfYear, steady, breakout, busiest, quietest }
 */
export function readYear(dated, year) {
  const inYear = (dated || []).filter(n => { const k = monthOf(n.date); return k && k.y === year && n.text && String(n.text).trim(); });
  const N = inYear.length;
  const all = countWords(inYear.map(n => n.text), { stopWords: GALAXY_STOP, minLength: 3, minDocs: N >= 24 ? 2 : 1 });
  const yearDocs = new Map(all.words.map(w => [w.word, w.docs]));
  const pool = new Set(topWords(all, 150, 'docs').map(w => w.word));   // month words come from the year's recurring words
  const wordsOfYear = topWords(all, 12, 'docs');

  const buckets = MONTHS.map(() => []);
  inYear.forEach(n => buckets[monthOf(n.date).m].push(n.text));
  const used = new Set();
  const months = buckets.map((texts, i) => {
    const c = countWords(texts, { stopWords: GALAXY_STOP, minLength: 3 });
    const Nm = texts.length, need = Nm >= 40 ? 3 : 2;
    // A month's word: used in that month far more than across the year, and in enough of its notes.
    const scored = c.words.filter(w => w.docs >= need && pool.has(w.word))
      .map(w => ({ ...w, score: (w.docs / Nm) / ((yearDocs.get(w.word) + 1) / Math.max(N, 1)) * Math.log(1 + w.docs) }))
      .sort((a, b) => b.score - a.score || b.docs - a.docs || (a.word < b.word ? -1 : 1));
    const word = scored.find(w => !used.has(w.word)) || scored[0] || null;
    if (word) used.add(word.word);
    return { index: i, name: MONTHS[i], notes: Nm, word, top: topWords(c, 3, 'docs') };
  });

  // Steadiest: shows up in the most months.
  const monthSets = buckets.map(texts => new Set(countWords(texts, { stopWords: GALAXY_STOP, minLength: 3 }).words.map(w => w.word)));
  let steady = null;
  wordsOfYear.concat(topWords(all, 60, 'docs')).forEach(w => {
    const n = monthSets.filter(s => s.has(w.word)).length;
    if (!steady || n > steady.months || (n === steady.months && w.docs > steady.docs)) steady = { ...w, months: n };
  });

  // Breakout: biggest jump in share from the first half of the year to the second.
  const half = h => inYear.filter(n => (monthOf(n.date).m < 6) === (h === 0)).map(n => n.text);
  const H1 = countWords(half(0), { stopWords: GALAXY_STOP, minLength: 3 }), H2 = countWords(half(1), { stopWords: GALAXY_STOP, minLength: 3 });
  let breakout = null;
  if (H1.docs >= 10 && H2.docs >= 10) {
    const h1 = new Map(H1.words.map(w => [w.word, w.docs]));
    H2.words.filter(w => w.docs >= 5).forEach(w => {
      const lift = (w.docs / H2.docs) - ((h1.get(w.word) || 0) / H1.docs);
      if (lift > 0 && (!breakout || lift > breakout.lift)) breakout = { word: w.word, early: h1.get(w.word) || 0, late: w.docs, lift };
    });
  }

  const active = months.filter(m => m.notes);
  const busiest = active.slice().sort((a, b) => b.notes - a.notes)[0] || null;
  const quietest = active.length > 1 ? active.slice().sort((a, b) => a.notes - b.notes)[0] : null;
  return { year, notes: N, count: all, months, wordsOfYear, steady, breakout, busiest, quietest };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BODY = "'Space Grotesk', system-ui, sans-serif", MONO = "'Space Mono', ui-monospace, monospace", DISPLAY = "Unbounded, 'Arial Black', system-ui, sans-serif";

/** The keepsake poster, 1080 × 1350. */
export function renderKeepsake(Y, { who = '' } = {}) {
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350">
<defs><linearGradient id="yw-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#131c3f"/><stop offset="1" stop-color="#040509"/></linearGradient>
<linearGradient id="yw-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fe9ff"/><stop offset=".5" stop-color="#c4a3e6"/><stop offset="1" stop-color="#ffa6e1"/></linearGradient></defs>
<rect width="1080" height="1350" fill="url(#yw-bg)"/>`;
  out += `<text x="540" y="90" text-anchor="middle" font-family="${MONO}" font-size="22" letter-spacing="6" fill="#ffa6e1">MY YEAR IN WORDS</text>`;
  out += `<text x="540" y="170" text-anchor="middle" font-family="${DISPLAY}" font-weight="700" font-size="76" fill="#f4eefb">${Y.year}</text>`;
  if (who) out += `<text x="540" y="214" text-anchor="middle" font-family="${MONO}" font-size="22" fill="#d5c2dc">${esc(who)}</text>`;
  const woy = Y.wordsOfYear[0];
  if (woy) {
    out += `<text x="540" y="290" text-anchor="middle" font-family="${MONO}" font-size="18" letter-spacing="4" fill="#bdb3cc">WORD OF THE YEAR</text>`;
    out += `<text x="540" y="360" text-anchor="middle" font-family="${DISPLAY}" font-weight="700" font-size="${woy.word.length > 12 ? 52 : 64}" fill="#8fe9ff">${esc(woy.word)}</text>`;
  }
  Y.months.forEach((m, i) => {
    const col = i % 3, row = Math.floor(i / 3), x = 60 + col * 330, y = 420 + row * 190, c = MONTH_COLORS[i];
    out += `<rect x="${x}" y="${y}" width="300" height="168" rx="22" fill="#040509" fill-opacity=".6" stroke="${c}" stroke-opacity=".55" stroke-width="2"/>`;
    out += `<text x="${x + 24}" y="${y + 42}" font-family="${MONO}" font-size="18" letter-spacing="3" fill="${c}">${m.name.toUpperCase()}</text>`;
    const word = m.word ? m.word.word : '·';
    const fs = word.length > 11 ? 30 : word.length > 8 ? 36 : 42;
    out += `<text x="${x + 24}" y="${y + 104}" font-family="${BODY}" font-weight="500" font-size="${fs}" fill="${m.word ? '#f4eefb' : '#5d5679'}">${esc(word)}</text>`;
    out += `<text x="${x + 24}" y="${y + 144}" font-family="${MONO}" font-size="16" fill="#bdb3cc">${m.notes ? m.notes + (m.notes === 1 ? ' note' : ' notes') : 'quiet month'}</text>`;
  });
  out += `<text x="540" y="1220" text-anchor="middle" font-family="${MONO}" font-size="20" fill="#d5c2dc">${esc(Y.notes.toLocaleString('en-US') + ' notes' + (Y.steady ? ' · steadiest word: ' + Y.steady.word : ''))}</text>`;
  out += `<rect x="30" y="30" width="1020" height="1290" rx="34" fill="none" stroke="url(#yw-edge)" stroke-width="3" opacity=".7"/>`;
  out += `<text x="540" y="1290" text-anchor="middle" font-family="${MONO}" font-size="19" fill="#bdb3cc" opacity=".85">Made with Magick Mica TV · The Wonder Machine</text>`;
  return out + `</svg>`;
}

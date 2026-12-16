/* ============================================================
   MY ARTICLES RECAP · ANALYSIS            articles-recap/recap.js
   ------------------------------------------------------------
   Pure functions: posts in, recap out. No DOM, no network.
   A post is { title, subtitle, date (ISO), words, likes,
   comments, restacks, audience, podcast, url, newsletter }.
   Dates are read in the visitor's own time zone (tz offset can
   be passed for tests).
   ============================================================ */
import { tokenize } from '../shared/text-analysis.js';
import { makeStopSet } from '../shared/stopwords.js';
import { createRandom } from '../shared/seeded-random.js';

export const READ_WPM = 238;   // a common average for silent reading of non-fiction
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/* Public-domain classics, with rounded word counts. */
export const BOOKS = [
  { title: 'The Tale of Peter Rabbit', words: 950, emoji: '🐇' },
  { title: 'A Christmas Carol', words: 28900, emoji: '🕯️' },
  { title: 'Alice in Wonderland', words: 26400, emoji: '🫖' },
  { title: 'The Great Gatsby', words: 47100, emoji: '🥂' },
  { title: 'Frankenstein', words: 74800, emoji: '⚡' },
  { title: 'Pride and Prejudice', words: 122000, emoji: '💌' },
  { title: 'Moby-Dick', words: 206000, emoji: '🐋' },
  { title: 'War and Peace', words: 587000, emoji: '❄️' }
].sort((a, b) => a.words - b.words);

const pad = (n) => String(n).padStart(2, '0');
/** Local calendar parts of an ISO date. */
export function localParts(iso, tzOffsetMin) {
  const d = new Date(iso);
  if (tzOffsetMin != null) {
    const s = new Date(d.getTime() - tzOffsetMin * 60000);
    return { y: s.getUTCFullYear(), m: s.getUTCMonth(), d: s.getUTCDate(), wd: s.getUTCDay(), h: s.getUTCHours() };
  }
  return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate(), wd: d.getDay(), h: d.getHours() };
}
const dayKey = (p) => p.y + '-' + pad(p.m + 1) + '-' + pad(p.d);

/** Pick the classic that best matches a word total: the largest you've written at least once, or how far into the smallest. */
export function bookTrophy(words) {
  const fit = BOOKS.filter(b => words >= b.words && b.title !== 'The Tale of Peter Rabbit');
  if (fit.length) {
    const b = fit[fit.length - 1];
    return { book: b, times: words / b.words, whole: true };
  }
  const b = BOOKS.find(x => x.title === 'Alice in Wonderland');
  return { book: b, times: words / b.words, whole: false };
}

export function fmtHours(minutes) {
  if (minutes < 60) return Math.max(1, Math.round(minutes)) + ' min';
  const h = minutes / 60;
  return (h < 10 ? Math.round(h * 10) / 10 : Math.round(h)) + ' h';
}

/* ---------- posting calendar ---------- */
export function calendar(posts, year, tz) {
  const byDay = new Map();
  for (const p of posts) {
    const k = dayKey(localParts(p.date, tz));
    byDay.set(k, (byDay.get(k) || 0) + 1);
  }
  // Week columns starting Sunday, covering the whole year.
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const first = new Date(jan1.getTime() - jan1.getUTCDay() * 864e5);
  const weeks = [];
  for (let t = first.getTime(); ; t += 7 * 864e5) {
    const col = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(t + i * 864e5);
      const inYear = d.getUTCFullYear() === year;
      const k = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
      col.push({ key: k, inYear, n: inYear ? byDay.get(k) || 0 : 0, m: d.getUTCMonth(), d: d.getUTCDate() });
    }
    weeks.push(col);
    if (new Date(t + 6 * 864e5).getUTCFullYear() > year || (new Date(t + 7 * 864e5).getUTCFullYear() > year)) break;
  }
  return { weeks, days: byDay.size };
}

/** Longest run of back-to-back calendar weeks with at least one post. */
export function weekStreak(weeks) {
  let best = 0, run = 0, bestEnd = -1;
  weeks.forEach((col, i) => {
    const any = col.some(c => c.inYear && c.n > 0);
    run = any ? run + 1 : 0;
    if (run > best) { best = run; bestEnd = i; }
  });
  return { weeks: best, endIndex: bestEnd };
}

/* ---------- headline DNA ---------- */
const TITLE_STOP = makeStopSet(undefined, { add: ['part', 'issue', 'edition', 'vol', 'volume', 'week', 'weekly', 'post', 'newsletter', 'episode', 'ep', 'new', 'one', 'two', 'three', 'get', 'got', 'thing', 'things', 'really', 'still', 'every', 'ever', 'make', 'made', 'need', 'want', 'way', 'ways', 'day', 'days', 'year', 'time', 'today', 'here', 'just', 'also', 'much', 'many', 'like', 'know'] });
const NUMBER_WORDS = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|fifty|hundred)\b/i;
const HOWWHY = /^(how|why|what|when|where|who|which|is|are|do|does|can|should|will)\b/i;

export const STYLES = {
  oracle:    { name: 'The Curious Oracle', blurb: 'Your headlines ask, and readers lean in to find the answer.', emoji: '🔮' },
  lister:    { name: 'The List Alchemist', blurb: 'Numbers in your titles promise a clear, countable payoff.', emoji: '🧪' },
  splitter:  { name: 'The Two-Part Spellcaster', blurb: 'A hook, then a twist: your titles love a colon or a dash.', emoji: '✨' },
  neon:      { name: 'The Neon Sign', blurb: 'BIG LETTERS. Your titles glow from across the street.', emoji: '🪩' },
  minimal:   { name: 'The Minimalist', blurb: 'Two or three words and a door swings open.', emoji: '🌙' },
  story:     { name: 'The Storyteller', blurb: 'Long, scene-setting titles that read like first lines.', emoji: '📜' },
  direct:    { name: 'The Direct Line', blurb: 'You talk straight to the reader: you, your, yours.', emoji: '📡' },
  diarist:   { name: 'The Diarist', blurb: 'I, me, my: your titles feel like a page from your journal.', emoji: '🗝️' },
  wildcard:  { name: 'The Wildcard', blurb: 'No single formula. Every headline is its own experiment.', emoji: '🃏' }
};

const isCaps = (t) => { const letters = t.replace(/[^A-Za-z]/g, ''); return letters.length >= 4 && letters === letters.toUpperCase(); };

export function headlineDNA(posts) {
  const n = posts.length || 1;
  let q = 0, num = 0, split = 0, caps = 0, you = 0, me = 0, how = 0, wordsSum = 0, emoji = 0;
  const counts = new Map();
  for (const p of posts) {
    const t = String(p.title || '').trim();
    const toks = t.split(/\s+/).filter(Boolean);
    wordsSum += toks.length;
    if (/\?\s*$|\?/.test(t)) q++;
    if (NUMBER_WORDS.test(t)) num++;
    if (/[:|]|\s[-–—]\s/.test(t)) split++;
    if (isCaps(t)) caps++;
    if (/\b(you|your|yours|you're)\b/i.test(t)) you++;
    if (/\b(i|me|my|mine|i'm|i've)\b/i.test(t)) me++;
    if (HOWWHY.test(t)) how++;
    if (/\p{Extended_Pictographic}/u.test(t)) emoji++;
    const seen = new Set();
    for (const w of tokenize(t + ' ' + (p.subtitle || ''), { minLength: 3 })) {
      if (TITLE_STOP.has(w) || seen.has(w)) continue;
      seen.add(w);
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  const avg = wordsSum / n;
  const r = { questions: q / n, numbers: num / n, split: split / n, caps: caps / n, you: you / n, me: me / n, howwhy: how / n, emoji: emoji / n, avgWords: avg };
  // Which trait stands out most against what a typical title list would show?
  const scores = {
    oracle: (r.questions + r.howwhy * 0.5) / 0.22, lister: r.numbers / 0.25, splitter: r.split / 0.35,
    neon: r.caps / 0.25, direct: r.you / 0.25, diarist: r.me / 0.25,
    minimal: avg <= 4 ? (5 - avg) / 1.4 : 0, story: avg >= 9 ? avg / 9 : 0
  };
  let style = 'wildcard', best = 0.6;
  for (const k in scores) if (scores[k] > best) { best = scores[k]; style = k; }
  const top = [...counts.entries()].filter(([, c]) => c >= (posts.length >= 12 ? 2 : 1))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12).map(([word, count]) => ({ word, count }));
  return { ...r, style, styleInfo: STYLES[style], topWords: top, count: posts.length };
}

/* ---------- title ideas ---------- */
const cap = (w) => w.replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const TEMPLATES = {
  any: ['The Quiet Power of {A}', 'A Field Guide to {A}', '{A}, {B} and the Rest of Us', 'What Nobody Tells You About {A}', 'Notes From the Edge of {A}', 'The {A} Issue', '{A} After Midnight', 'Letters to Future {A}', 'Everything I Got Wrong About {A}', 'The Year {A} Changed', 'In Defense of {A}', 'A Small Theory of {A}'],
  oracle: ['Is {A} the New {B}?', 'Why Does {A} Feel Like {B}?', 'What If {A} Was Never About {B}?', 'Who Taught Us {A}?'],
  lister: ['7 Small Ways {A} Changed My Mind', '3 Lessons {A} Keeps Teaching Me', '12 Months of {A}, Ranked', '5 Questions About {A}'],
  splitter: ['{A}: A Love Letter', '{A} — and Why {B} Matters More', '{A}: The Sequel', 'The {A} Files: {B}'],
  neon: ['THE {A} IS LISTENING', '{A} FOREVER', 'WELCOME TO {A}', 'TURN UP THE {A}'],
  minimal: ['{A}', 'On {A}', '{A}, Again', 'More {A}'],
  story: ['The Night {A} Walked Into My Kitchen and Asked About {B}', 'How I Learned to Stop Worrying and Love {A}', 'Everything I Know About {A} I Learned From {B}'],
  direct: ['Your {A} Is Showing', 'You Were Right About {A}', 'A Little {A} for Your Week', 'Your Permission Slip for {A}'],
  diarist: ['My Year of {A}', 'I Stopped Fighting {A}', 'Things I Keep About {A}', 'Me, {A} and {B}'],
  wildcard: ['{A} vs. {B}', 'The Secret Life of {A}', 'Postcards From {A}']
};

/** Five fresh title ideas made from the writer's own most-used title words. */
export function titleIdeas(dna, seed, count = 5) {
  const words = dna.topWords.map(w => w.word).filter(w => w.length >= 3);
  const pool = words.length >= 2 ? words : words.concat(['wonder', 'magic', 'tomorrow']).slice(0, 3);
  const rnd = createRandom(seed);
  const tpl = rnd.shuffle(TEMPLATES[dna.style] || []).slice(0, 2).concat(rnd.shuffle(TEMPLATES.any));
  const out = [], used = new Set();
  for (const t of tpl) {
    if (out.length >= count) break;
    const a = rnd.pick(pool.slice(0, 6));
    let b = rnd.pick(pool.filter(w => w !== a)) || 'everything';
    let s = t.replace('{A}', dna.style === 'neon' ? a.toUpperCase() : cap(a)).replace('{B}', dna.style === 'neon' ? b.toUpperCase() : cap(b));
    if (used.has(s)) continue;
    used.add(s); out.push(s);
  }
  return out;
}

/* ---------- awards ---------- */
export function awards(posts) {
  const by = (k) => posts.filter(p => p[k] > 0).slice().sort((a, b) => b[k] - a[k] || (a.date < b.date ? -1 : 1))[0] || null;
  const out = [];
  const loved = by('likes'); if (loved) out.push({ key: 'loved', label: 'Most loved', emoji: '💖', post: loved, value: loved.likes, unit: loved.likes === 1 ? 'like' : 'likes' });
  const talk = by('comments'); if (talk) out.push({ key: 'talk', label: 'Most talked about', emoji: '💬', post: talk, value: talk.comments, unit: talk.comments === 1 ? 'comment' : 'comments' });
  const long = by('words'); if (long) out.push({ key: 'long', label: 'Longest read', emoji: '📏', post: long, value: long.words, unit: 'words' });
  const rs = by('restacks'); if (rs) out.push({ key: 'restack', label: 'Most restacked', emoji: '🔁', post: rs, value: rs.restacks, unit: rs.restacks === 1 ? 'restack' : 'restacks' });
  return out;
}

/* ---------- everything ---------- */
export function analyze(posts, year, { tz } = {}) {
  posts = posts.filter(p => localParts(p.date, tz).y === year);
  const words = posts.reduce((s, p) => s + p.words, 0);
  const likes = posts.reduce((s, p) => s + p.likes, 0);
  const comments = posts.reduce((s, p) => s + p.comments, 0);
  const paid = posts.filter(p => p.audience && p.audience !== 'everyone').length;
  const months = MONTHS.map(() => ({ posts: 0, words: 0 }));
  const weekdays = DAYS.map(() => 0);
  for (const p of posts) {
    const lp = localParts(p.date, tz);
    months[lp.m].posts++; months[lp.m].words += p.words;
    weekdays[lp.wd]++;
  }
  const cal = calendar(posts, year, tz);
  const streak = weekStreak(cal.weeks);
  const busiestMonth = months.reduce((bi, m, i, a) => (m.posts > a[bi].posts ? i : bi), 0);
  const favDay = weekdays.reduce((bi, n, i, a) => (n > a[bi] ? i : bi), 0);
  const activeMonths = months.filter(m => m.posts > 0).length;
  const readMin = words / READ_WPM;
  const sorted = posts.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const withWords = posts.filter(p => p.words > 0);
  return {
    year, count: posts.length, words, likes, comments, paid, free: posts.length - paid,
    podcasts: posts.filter(p => p.podcast).length,
    avgWords: withWords.length ? Math.round(words / withWords.length) : 0,
    readMinutes: readMin, trophy: bookTrophy(words),
    months, weekdays, busiestMonth, favDay, activeMonths, calendar: cal, streak,
    first: sorted[0] || null, last: sorted[sorted.length - 1] || null,
    awards: awards(posts), dna: headlineDNA(posts), newsletters: [...new Set(posts.map(p => p.newsletter).filter(Boolean))],
    posts
  };
}

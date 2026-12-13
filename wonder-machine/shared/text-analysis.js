/* ============================================================
   THE WONDER MACHINE · TEXT ANALYSIS       shared/text-analysis.js
   ------------------------------------------------------------
   Plain, deterministic word counting. No network, no storage.

   cleanText(text)              lowercases, drops links, @mentions,
                                #tags, straightens curly apostrophes
   tokenize(text, opts)         -> ['word', 'well-being', "don't", ...]
   countWords(docs, opts)       -> a WordCount (see below)
   topWords(count, n, by)       -> the first n entries, sorted by
                                'uses' (default) or 'docs'

   A "doc" is one piece of writing (one note, one article). Pass a
   string or an array of strings.

   WordCount = {
     docs:          number of pieces of writing read
     totalTokens:   every word read, before stop words
     keptTokens:    words that counted (after stop words / min length)
     uniqueWords:   how many different words counted
     words: [ { word, uses, docs } ... ]   sorted: uses desc, docs desc, word A→Z
   }
   `uses` = how many times the word appears in total.
   `docs` = how many pieces of writing contain it at least once.
   Keeping both lets a project show "used 12 times in 9 notes".
   ============================================================ */

const URLS = /\b(?:https?:\/\/|www\.)\S+/gi;
const MENTIONS = /(^|[^\p{L}\p{N}_])[@#][\p{L}\p{N}_.-]+/gu;
const WORD = /[\p{L}\p{M}\p{N}]+(?:['\-][\p{L}\p{M}\p{N}]+)*/gu;

export function cleanText(text) {
  return String(text == null ? '' : text)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘ʼ]/g, '\'')
    .replace(/[‐‑–]/g, '-')       // unicode hyphens (not em dashes) count as hyphens
    .replace(URLS, ' ')
    .replace(MENTIONS, '$1 ');
}

/**
 * Split text into words.
 *   opts.minLength   shortest word kept (default 1)
 *   opts.keepNumbers keep tokens that contain digits (default false)
 *   opts.possessive  strip a trailing 's (default true: "mica's" -> "mica")
 */
export function tokenize(text, opts = {}) {
  const min = opts.minLength || 1, keepNumbers = !!opts.keepNumbers, possessive = opts.possessive !== false;
  const out = [];
  const found = cleanText(text).match(WORD) || [];
  for (let w of found) {
    if (possessive) w = w.replace(/'s$/, '');
    if (!keepNumbers && /\p{N}/u.test(w)) continue;
    if (w.length < min) continue;
    out.push(w);
  }
  return out;
}

/**
 * Count words across one or many docs.
 *   opts.stopWords  a Set (from stopwords.js makeStopSet) — words to leave out
 *   opts.minLength  shortest word that counts (default 3)
 *   opts.minDocs    only keep words found in at least this many docs (default 1)
 *   opts.keepNumbers, opts.possessive  passed to tokenize
 */
export function countWords(docs, opts = {}) {
  const list = Array.isArray(docs) ? docs : [docs];
  const stop = opts.stopWords || new Set();
  const minLength = opts.minLength == null ? 3 : opts.minLength;
  const minDocs = opts.minDocs || 1;
  const uses = new Map(), inDocs = new Map();
  let totalTokens = 0, keptTokens = 0, docCount = 0;

  for (const doc of list) {
    if (doc == null) continue;
    docCount++;
    const seen = new Set();
    for (const w of tokenize(doc, { keepNumbers: opts.keepNumbers, possessive: opts.possessive })) {
      totalTokens++;
      if (w.length < minLength || stop.has(w)) continue;
      keptTokens++;
      uses.set(w, (uses.get(w) || 0) + 1);
      if (!seen.has(w)) { seen.add(w); inDocs.set(w, (inDocs.get(w) || 0) + 1); }
    }
  }

  const words = [];
  for (const [word, n] of uses) {
    const d = inDocs.get(word);
    if (d >= minDocs) words.push({ word, uses: n, docs: d });
  }
  words.sort(byUses);
  return { docs: docCount, totalTokens, keptTokens, uniqueWords: words.length, words };
}

function byUses(a, b) { return b.uses - a.uses || b.docs - a.docs || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0); }
function byDocs(a, b) { return b.docs - a.docs || b.uses - a.uses || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0); }

/** The top n words, ranked by total uses (default) or by how many docs contain them. */
export function topWords(count, n = 20, by = 'uses') {
  const words = (count && count.words || []).slice();
  if (by === 'docs') words.sort(byDocs);
  return words.slice(0, Math.max(0, n));
}

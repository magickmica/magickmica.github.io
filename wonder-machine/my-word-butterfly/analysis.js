/* ============================================================
   MY WORD BUTTERFLY · WORD ANALYSIS              analysis.js
   ------------------------------------------------------------
   Reads the visitor's words in their own browser. Nothing here
   touches the network or any kind of storage.

   analyzeText(text, opts) -> Analysis
     opts.includeCommon  keep everyday and very short words (default false;
                         only "a handful of words" mode turns it on)
     opts.mode           'paste' (default) or 'handful'
     opts.pieces         an array of separate pieces (one per note) instead of text

   Built on the shared counter (shared/text-analysis.js) so the
   butterfly counts words the same way as the other machines.
   On top of that it adds what the butterfly needs: the way each
   word was first written, where it first appeared, distinctive
   words, repeated two-word phrases and the "tiny discovery".
   ============================================================ */
import { countWords, tokenize } from '../shared/text-analysis.js';
import { makeStopSet, COMMON_WORDS, WEB_WORDS } from '../shared/stopwords.js';
import { createRandom, hashString } from '../shared/seeded-random.js';

export const MAX_CHARS = 40000;
export const MIN_LENGTH = 3;          // "a", "is", "to", "of" and other 1–2 letter words are left out
/* The filler list Word Constellation uses (wrapped-readings.js), copied so
   the butterfly leaves out the same words. Added to the shared lists. */
export const CONSTELLATION_WORDS = Object.freeze(('the,and,for,are,but,not,you,your,yours,all,any,can,had,her,was,one,our,out,day,get,has,him,his,how,its,may,new,now,old,see,two,way,who,did,let,put,say,she,too,use,that,with,have,this,will,from,they,know,want,been,good,much,some,time,very,when,come,here,just,like,long,make,many,more,only,over,such,take,than,them,then,were,what,also,into,year,your,about,after,again,could,every,first,other,their,there,these,thing,things,think,those,would,which,while,where,being,because,really,still,doesn,isn,don,didn,can,won,it\'s,i\'m,i\'ve,you\'re,that\'s,there\'s,what\'s,https,http,www,com,substack,amp,yes,got,going,need,even,well,back,most,made,via,today,always,never,every,something,someone,nothing,everything,little,just,should,might,must,shall,does,doing,done,said,says,thank,thanks,love,loved,lol,omg,really,https,html,github,vercel,app,link,comments,comment,info,below,above,post,posts,note,notes,check,try,open,now,new,join,via,here,there,make,made,using,used,use,way,ways,yet,own,off,why,who,whom,whose,ever,each,both,few,same,another,through,between,before,during,without,within,around,under,again,once,i\'ll,it\'ll,we\'re,they\'re,let\'s,can\'t,won\'t,don\'t,didn\'t,isn\'t,aren\'t,wasn\'t').split(','));
const STOP = makeStopSet([COMMON_WORDS, WEB_WORDS, CONSTELLATION_WORDS]);

/* The same cleaning as shared cleanText, minus the lowercasing,
   so "Moon" and "NASA" keep the shape they were written in. */
const URLS = /\b(?:https?:\/\/|www\.)\S+/gi;
const MENTIONS = /(^|[^\p{L}\p{N}_])[@#][\p{L}\p{N}_.-]+/gu;
const WORD = /[\p{L}\p{M}\p{N}]+(?:['\-][\p{L}\p{M}\p{N}]+)*/gu;
function casedTokens(text) {
  const s = String(text == null ? '' : text).normalize('NFC')
    .replace(/[’‘ʼ]/g, '\'').replace(/[‐‑–]/g, '-').replace(URLS, ' ').replace(MENTIONS, '$1 ');
  const out = [];
  for (let w of s.match(WORD) || []) {
    w = w.replace(/'[sS]$/, '');
    if (/\p{N}/u.test(w)) continue;
    out.push(w);
  }
  return out;
}

/** Split pasted writing into pieces at blank lines; a handful of words is one piece. */
export function splitPieces(text, mode = 'paste') {
  const s = String(text == null ? '' : text);
  if (mode === 'handful') return s.trim() ? [s] : [];
  return s.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
}

/** Words typed as a list: spaces, commas, semicolons or new lines. */
export function handfulToText(raw) {
  return String(raw == null ? '' : raw).split(/[\s,;]+/).filter(Boolean).join('\n');
}

export function checkLength(text) {
  const n = String(text == null ? '' : text).length;
  return { chars: n, ok: n <= MAX_CHARS, over: Math.max(0, n - MAX_CHARS) };
}

export function analyzeText(text, opts = {}) {
  const mode = opts.mode === 'handful' ? 'handful' : 'paste';
  const includeCommon = !!opts.includeCommon;
  // opts.pieces: already-split writing, e.g. one entry per Substack note
  const given = Array.isArray(opts.pieces) ? opts.pieces.map(p => String(p == null ? '' : p).trim()).filter(Boolean) : null;
  const source = given ? given.join('\n\n') : mode === 'handful' ? handfulToText(text) : String(text == null ? '' : text);
  const pieces = given || splitPieces(source, mode);
  const minLength = includeCommon ? 1 : MIN_LENGTH;
  const count = countWords(pieces, { stopWords: includeCommon ? new Set() : STOP, minLength });

  // every word read, common or not, for honest totals
  const all = tokenize(source);
  const allUnique = new Set(all).size;
  let commonLeftOut = 0, shortLeftOut = 0;
  for (const w of all) {
    if (w.length < minLength) shortLeftOut++;
    else if (!includeCommon && STOP.has(w)) commonLeftOut++;
  }

  // display form = the casing used most often; first = where it first appears
  const forms = new Map(), first = new Map();
  casedTokens(source).forEach((orig, i) => {
    const key = orig.toLowerCase();
    if (!first.has(key)) first.set(key, i);
    const f = forms.get(key) || new Map();
    f.set(orig, (f.get(orig) || 0) + 1);
    forms.set(key, f);
  });
  const display = key => {
    const f = forms.get(key); if (!f) return key;
    let best = key, n = -1;
    for (const [k, v] of f) if (v > n) { best = k; n = v; }
    return best;
  };

  const words = count.words.map(w => ({ word: w.word, display: display(w.word), uses: w.uses, docs: w.docs,
    letters: [...w.word.replace(/['\-]/g, '')].length, first: first.has(w.word) ? first.get(w.word) : 1e9 }));
  // most used first; ties keep the order the visitor wrote them in
  words.sort((a, b) => b.uses - a.uses || b.docs - a.docs || a.first - b.first);
  words.forEach((w, i) => { w.rank = i + 1; });

  return {
    mode, includeCommon,
    pieces: pieces.length,
    totalWords: all.length,
    uniqueAll: allUnique,
    keptWords: count.keptTokens,
    uniqueWords: words.length,
    commonLeftOut, shortLeftOut,
    words,
    distinctive: distinctiveWords(words),
    phrases: mode === 'paste' ? repeatedPhrases(pieces, includeCommon) : []
  };
}

/**
 * Distinctive words: used just once in this text and at least seven
 * letters long. Longest first, then in the order they were written.
 * "Distinctive" only ever means "within the text supplied".
 */
export function distinctiveWords(words, limit = 12) {
  return words.filter(w => w.uses === 1 && w.letters >= 7)
    .sort((a, b) => b.letters - a.letters || a.first - b.first).slice(0, limit);
}

/**
 * Two-word phrases that come back at least twice, where neither word
 * is an everyday word. Phrases never cross a sentence or a blank line.
 */
export function repeatedPhrases(pieces, includeCommon = false, limit = 5) {
  const seen = new Map();
  for (const p of pieces) {
    for (const sentence of p.split(/[.!?;:\n…()"“”]+/)) {
      const t = tokenize(sentence);
      for (let i = 0; i + 1 < t.length; i++) {
        const a = t[i], b = t[i + 1];
        if (a.length < 3 || b.length < 3 || a === b || STOP.has(a) || STOP.has(b)) continue;
        const k = a + ' ' + b;
        seen.set(k, (seen.get(k) || 0) + 1);
      }
    }
  }
  return [...seen].filter(([, n]) => n >= 2).map(([phrase, uses]) => ({ phrase, uses }))
    .sort((x, y) => y.uses - x.uses || (x.phrase < y.phrase ? -1 : 1)).slice(0, limit);
}

/** The roles each word plays on the wings. Words past `onWings` are listed but not drawn. */
export function assignRoles(A, { primary = 3, secondary = 22, accents = 8 } = {}) {
  const roles = new Map();
  const ranked = A.words;
  ranked.slice(0, primary).forEach(w => roles.set(w.word, 'primary'));
  ranked.slice(primary, primary + secondary).forEach(w => roles.set(w.word, 'secondary'));
  let n = 0;
  for (const w of A.distinctive) { if (n >= accents) break; if (!roles.has(w.word)) { roles.set(w.word, 'accent'); n++; } }
  return roles;
}

const TITLES = [
  'Your vocabulary has excellent wingspan.',
  'A few words decided to become the main characters.',
  'Your language garden has entered its butterfly era.',
  'No two little word gardens need to bloom alike.',
  'Your words found their wings.',
  'A small flutter of language.'
];
/** A playful heading. It describes the picture, never the person. */
export function pickTitle(A, seed = 0) {
  const top = A.words.slice(0, 3).map(w => w.word).join('|');
  return TITLES[(hashString(top) + seed) % TITLES.length];
}

/** One interesting thing about the words, picked from what's true of this text. */
export function tinyDiscovery(A, seed = 0) {
  const W = A.words, out = [];
  if (!W.length) return null;
  const q = s => '“' + s + '”';
  if (W[0].uses >= 2) out.push({ word: W[0].display, text: q(W[0].display) + ' came up ' + W[0].uses.toLocaleString('en-US') + ' times, more than any other word here, so it sits largest on both upper wings.' });
  const longest = W.slice().sort((a, b) => b.letters - a.letters || a.first - b.first)[0];
  if (longest.letters >= 6) out.push({ word: longest.display, text: 'The longest word you used is ' + q(longest.display) + ', at ' + longest.letters + ' letters.' });
  if (A.phrases.length) { const p = A.phrases[0]; out.push({ word: p.phrase, text: 'The phrase ' + q(p.phrase) + ' came back ' + p.uses + ' times.' }); }
  const once = W.filter(w => w.uses === 1).length;
  const n0 = x => x.toLocaleString('en-US');
  if (W.length >= 8 && once) out.push({ word: n0(once) + ' of ' + n0(W.length), text: n0(once) + ' of your ' + n0(W.length) + ' different words appear just once.' });
  const letters = new Map();
  W.forEach(w => { const L = [...w.word][0]; letters.set(L, (letters.get(L) || 0) + 1); });
  const [L, n] = [...letters].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  if (W.length >= 8 && n >= 3) out.push({ word: L.toUpperCase(), text: 'More of your words start with ' + q(L.toUpperCase()) + ' than with any other letter (' + n + ' of them).' });
  if (!out.length) out.push({ word: W[0].display, text: 'Every butterfly starts somewhere. Yours starts with ' + q(W[0].display) + '.' });
  const r = createRandom(hashString(W.slice(0, 5).map(w => w.word).join('|')) + seed);
  return out[Math.floor(r() * out.length)];
}

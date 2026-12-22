/* MY WORD BUTTERFLY · saved copies
   A saved butterfly holds word COUNTS only (never the text of a note), in the
   order analysis.js ranked them. packSaved writes one; openSaved turns it back
   into the same analysis the page would have made from the notes. */
import { distinctiveWords } from './analysis.js?v=7';

export function packSaved(A, source) {
  return { v: 1, ...source,
    totals: { pieces: A.pieces, totalWords: A.totalWords, uniqueAll: A.uniqueAll, keptWords: A.keptWords, commonLeftOut: A.commonLeftOut, shortLeftOut: A.shortLeftOut },
    phrases: A.phrases.map(p => [p.phrase, p.uses]),
    words: A.words.map(w => [w.display === w.word ? w.word : [w.word, w.display], w.uses, w.docs, w.first]) };
}

/** -> { A, source } or null if the file isn't a saved butterfly for this handle and year. */
export function openSaved(d, handle, year) {
  if (!d || d.v !== 1 || d.handle !== handle || d.year !== year || !d.totals || !Array.isArray(d.words) || !d.words.length) return null;
  const words = d.words.map(([w, uses, docs, first], i) => {
    const [word, display] = Array.isArray(w) ? w : [w, w];
    return { word, display, uses, docs, letters: [...word.replace(/['\-]/g, '')].length, first, rank: i + 1 };
  });
  return {
    A: { mode: 'paste', includeCommon: false, ...d.totals, uniqueWords: words.length, words,
      distinctive: distinctiveWords(words), phrases: (d.phrases || []).map(([phrase, uses]) => ({ phrase, uses })) },
    source: { handle: d.handle, name: d.name, year: d.year, notes: d.notes, partial: !!d.partial, oldest: d.oldest, newest: d.newest, savedAt: d.savedAt }
  };
}

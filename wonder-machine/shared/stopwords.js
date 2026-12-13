/* ============================================================
   THE WONDER MACHINE · STOP WORDS             shared/stopwords.js
   ------------------------------------------------------------
   Words left out of word counts because nearly everyone uses
   them. Kept in plain lists so they're easy to read and edit.

   COMMON_WORDS   everyday English glue words
   WEB_WORDS      link and platform words that show up in notes
   makeStopSet(lists, { add, remove })  -> a Set to pass to
                  text-analysis.js. Each project can add or
                  remove words without editing the shared lists.
   ============================================================ */

export const COMMON_WORDS = Object.freeze((
  'a about above after again against all also am an and any are aren\'t as at ' +
  'be because been before being below between both but by ' +
  'can can\'t cannot could couldn\'t ' +
  'did didn\'t do does doesn\'t doing don\'t done down during ' +
  'each even ever every few for from further ' +
  'get gets getting got gonna had hadn\'t has hasn\'t have haven\'t having he he\'d he\'ll he\'s her here here\'s hers herself him himself his how how\'s ' +
  'i i\'d i\'ll i\'m i\'ve if in into is isn\'t it it\'s its itself just ' +
  'let let\'s like lot lots made make makes many may me might more most much must my myself ' +
  'no nor not now of off on once one only or other our ours ourselves out over own ' +
  'really said same say says see she she\'d she\'ll she\'s should shouldn\'t so some still such ' +
  'than that that\'s the their theirs them themselves then there there\'s these they they\'d they\'ll they\'re they\'ve thing things this those through to too ' +
  'under until up upon us very ' +
  'want was wasn\'t way we we\'d we\'ll we\'re we\'ve well were weren\'t what what\'s when when\'s where where\'s which while who who\'s whom whose why why\'s will with won\'t would wouldn\'t ' +
  'yes yet you you\'d you\'ll you\'re you\'ve your yours yourself yourselves'
).split(' '));

export const WEB_WORDS = Object.freeze((
  'amp com http https www html link links substack note notes post posts ' +
  'restack restacks subscribe subscribed comment comments reply replies via'
).split(' '));

/**
 * Build a stop-word Set.
 *   makeStopSet()                              -> COMMON + WEB
 *   makeStopSet([COMMON_WORDS])                -> just the common words
 *   makeStopSet(undefined, { add: ['magick'], remove: ['like'] })
 */
export function makeStopSet(lists = [COMMON_WORDS, WEB_WORDS], opts = {}) {
  const set = new Set();
  const norm = w => String(w).toLowerCase().replace(/[’‘]/g, '\'').trim();
  lists.forEach(list => list.forEach(w => { const n = norm(w); if (n) set.add(n); }));
  (opts.add || []).forEach(w => { const n = norm(w); if (n) set.add(n); });
  (opts.remove || []).forEach(w => set.delete(norm(w)));
  return set;
}

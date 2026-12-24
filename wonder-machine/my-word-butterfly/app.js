/* MY WORD BUTTERFLY · page wiring
   Pasted or typed words live only in `state` (memory) while the page is open.
   Nothing is sent, stored, or put in the address bar.
   Substack mode reads a person's PUBLIC notes through Magick Mica's own relay
   (word-galaxy/notes-source.js), the same way Word Galaxy and the Garden do.
   People listed in saved.js open from word counts kept in saved/ instead, with
   no Substack request (tools/save_butterfly.mjs makes those). Anyone else's
   finished read is shared for 24 hours through the Yearbook Memory (memory.js). */
import { analyzeText, checkLength, MAX_CHARS, pickTitle, tinyDiscovery } from './analysis.js?v=7';
import { layoutButterfly, renderButterfly, canvasMeasure, downloadName } from './butterfly.js?v=7';
import { PALETTES, PALETTE_IDS, DEFAULT_PALETTE, getPalette } from './palette.js?v=7';
import { svgToPngBlob, svgToBlob, saveBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { createRandom } from '../shared/seeded-random.js';
import { SAMPLE } from './sample.js?v=7';
import { SAVED } from './saved.js?v=7';
import { openSaved } from './saved-format.js?v=7';
import { recall, remember } from './memory.js?v=7';
import { parseHandle } from '../shared/handle.js';
import { FETCH_MESSAGES } from '../shared/fetch-guard.js';
import { readNotes, defaultYear, validYear } from '../word-galaxy/notes-source.js';

const $ = id => document.getElementById(id);
const ROUTE = '/wonder-machine/my-word-butterfly/';
const KEYS = ['style', 'look', 'u', 'year'];
const SURPRISE = 'surprise';
const fmt = n => Number(n || 0).toLocaleString('en-US');
const plural = (n, one, many) => fmt(n) + ' ' + (n === 1 ? one : many);
const isCompact = () => Math.min(window.innerWidth, document.documentElement.clientWidth || 9999) < 640;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

const ROLE_LABEL = { primary: 'Main wing word', secondary: 'Wing word', accent: 'Accent marking' };
const LIST_STEP = 60;

const state = { mode: 'notes', text: '', pieces: null, source: null, year: defaultYear(), palette: DEFAULT_PALETTE, surprise: false, arrangement: 0, A: null, L: null, compact: false, shown: LIST_STEP, sample: false, fresh: null };
let measure = null;

/* ── moods (two synced swatch groups: in the form and beside the art) ── */
function buildMoods(box, name, withSurprise) {
  const opts = PALETTES.map(p => [p.id, p.name, p.blurb, 'linear-gradient(135deg,' + p.fore[0] + ',' + p.fore[1] + ' 45%,' + p.hind[2] + ')']);
  if (withSurprise) opts.push([SURPRISE, 'Surprise me', 'Let the machine pick', 'conic-gradient(from 200deg,#ffa6e1,#8fe9ff,#fff2a6,#c4a3e6,#ffa6e1)']);
  opts.forEach(([id, label, blurb, bg]) => {
    const l = node('label', 'mwb-swatch'), i = document.createElement('input');
    i.type = 'radio'; i.name = name; i.value = id;
    const dot = node('span', 'mwb-swatch__dot'); dot.style.background = bg; dot.setAttribute('aria-hidden', 'true');
    const t = node('span', 'mwb-swatch__txt'); t.append(node('b', null, label), node('small', null, blurb));
    l.append(i, dot, t); box.append(l);
  });
}
function syncMoods() {
  const pick = state.surprise ? SURPRISE : state.palette;
  document.querySelectorAll('input[name="mood"]').forEach(i => { i.checked = i.value === pick; });
  document.querySelectorAll('input[name="mood2"]').forEach(i => { i.checked = i.value === state.palette; });
}

/* ── input ── */
const inputEl = () => state.mode === 'handful' ? $('mwb-handful') : state.mode === 'notes' ? $('mwb-handle') : $('mwb-text');
const PRIVATE = {
  words: '<b>Your words stay with you.</b> They are read inside this browser tab and are not sent to a server or saved anywhere. Close the tab or press Start over and they’re gone.',
  notes: '<b>What this reads.</b> Only public notes, fetched through Magick Mica’s own relay, which briefly caches public Substack data for 15 minutes. Nothing is saved on your device. Finished reads are kept in Magick Mica’s own yearbook memory for 24 hours, so the next visitor doesn’t have to wait. A few butterflies open from word counts saved on this site, and no one can post or change anything.'
};
let ctl = null;
function updateCount() {
  $('mwb-count').hidden = state.mode === 'notes';
  const c = checkLength(inputEl().value);
  $('mwb-count').textContent = fmt(c.chars) + ' of ' + fmt(MAX_CHARS) + ' characters' + (c.ok ? '' : ' · ' + fmt(c.over) + ' over the limit');
  $('mwb-count').classList.toggle('is-over', !c.ok);
}
function setMode(m) {
  state.mode = ['handful', 'notes'].includes(m) ? m : 'paste';
  $('mwb-paste-field').hidden = state.mode !== 'paste';
  $('mwb-handful-field').hidden = state.mode !== 'handful';
  $('mwb-notes-field').hidden = state.mode !== 'notes';
  $('mwb-private-text').innerHTML = PRIVATE[state.mode === 'notes' ? 'notes' : 'words'];
  document.querySelectorAll('input[name="mode"]').forEach(i => { i.checked = i.value === state.mode; });
  updateCount();
}
function showError(title, text) { $('mwb-error-title').textContent = title; $('mwb-error-text').textContent = text; $('mwb-error').hidden = false; }
function clearError() { $('mwb-error').hidden = true; }

function submit(fromSample, keep) {
  clearError();
  if (state.mode === 'notes') return readHandle(keep);
  const raw = inputEl().value;
  const len = checkLength(raw);
  if (!raw.trim()) { if (keep) { say('The words box is empty. Add words above, or press Start over.'); return; } showError('Add a few words first', 'Paste some writing, type a handful of words, or try the sample text.'); inputEl().focus(); return; }
  if (!len.ok) {
    showError('That’s a lot of beautiful words', 'The machine can hold up to ' + fmt(MAX_CHARS) + ' characters at a time, and this is ' + fmt(len.over) + ' over. Try a favourite section, or split it into two butterflies. Nothing was cut off.');
    inputEl().focus(); return;
  }
  const A = analyzeText(raw, { mode: state.mode, includeCommon: state.mode === 'handful' });
  if (!A.words.length) {
    if (A.commonLeftOut || A.shortLeftOut) showError('Only everyday words so far', 'Everything here is a common word like “the” or “and”, which the butterfly leaves out. Add a few more words, or use “A handful of words” to keep every word you type.');
    else showError('No words found yet', 'The machine looks for letters. Links, @mentions, numbers and emoji on their own don’t make wings. Try adding a few words.');
    return;
  }
  state.text = raw; state.pieces = null; state.source = null; state.A = A; state.sample = !!fromSample; state.arrangement = keep ? state.arrangement : 0; state.shown = LIST_STEP;
  show(keep);
}
function show(keep) {
  const A = state.A;
  if (state.surprise) state.palette = createRandom(A.words.slice(0, 4).map(w => w.word).join('|'))
    .pick(PALETTE_IDS);
  syncMoods();
  draw(!keep);
}
const analyze = () => state.pieces
  ? analyzeText('', { pieces: state.pieces })
  : analyzeText(state.text, { mode: state.A ? state.A.mode : state.mode, includeCommon: (state.A ? state.A.mode : state.mode) === 'handful' });

/* ── Substack notes ── */
const day = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
function loading(text, pct) {
  $('mwb-loading').hidden = !text;
  $('mwb-loading-text').textContent = text || '';
  const box = $('mwb-loading').querySelector('.wm-loading');
  box.classList.toggle('wm-loading--indeterminate', pct == null);
  if (pct != null) box.style.setProperty('--wm-progress', Math.round(pct) + '%');
}
function handleError(msg) {
  $('mwb-notes-field').classList.toggle('is-bad', !!msg);
  $('mwb-handle').setAttribute('aria-invalid', msg ? 'true' : 'false');
  $('mwb-handle-hint').textContent = msg || 'Your handle, or a link like substack.com/@you. Reads that year’s public notes. Busy accounts can take a minute.';
}
/** Word counts kept on this site for this person and year, or null. */
async function savedButterfly(parsed, year) {
  if (parsed.kind !== 'handle' || !SAVED.includes(parsed.value + '-' + year)) return null;
  try {
    const res = await fetch('saved/' + parsed.value + '-' + year + '.json', { cache: 'no-cache' });
    return res.ok ? openSaved(await res.json(), parsed.value, year) : null;
  } catch (e) { return null; }                   // no saved copy after all: read Substack as usual
}
async function readHandle(keep, fresh) {
  const input = $('mwb-handle').value, parsed = parseHandle(input);
  if (!parsed.ok) { handleError(parsed.message); $('mwb-handle').focus(); return; }
  handleError('');
  if (ctl) ctl.abort();
  const mine = ctl = new AbortController(), year = state.year;
  $('mwb-go').disabled = true;
  loading('Gathering words from the cosmos…');
  const who = parsed.value + '-' + year;
  if (fresh) state.fresh = who;                  // from now on this visit reads this person live
  try {
    const saved = state.fresh === who ? null : await savedButterfly(parsed, year);
    if (mine.signal.aborted) return;
    if (saved) {
      loading(null);
      state.pieces = null; state.text = ''; state.sample = false; state.source = saved.source; state.A = saved.A;
      if (!keep) { state.arrangement = 0; state.shown = LIST_STEP; }
      show(keep);
      return;
    }
    const kept = parsed.kind === 'handle' && state.fresh !== who ? await recall(parsed.value, year, mine.signal) : null;
    if (mine.signal.aborted) return;
    const r = kept ? { ...kept, oldest: kept.notes[kept.notes.length - 1].date, newest: kept.notes[0].date } : await readNotes(parsed, { year, signal: mine.signal,
      onProgress: p => p.waiting ? loading('Substack asked us to slow down. Waiting ' + p.waiting + ' seconds…') : loading('Gathering words… ' + fmt(p.notes) + ' notes from ' + year + (p.oldest ? ', back to ' + day(p.oldest) : ''), p.pct) });
    if (mine.signal.aborted) return;
    loading(null);
    const texts = r.notes.map(n => n.text).filter(t => t && t.trim());
    if (!texts.length) { showError('No notes with words in ' + year, 'This account has no public notes with words in ' + year + '. Try another year, or paste some writing instead.'); return; }
    state.pieces = texts; state.text = ''; state.sample = false;
    state.source = { handle: r.profile.handle, name: r.profile.name, year, notes: texts.length, partial: r.partial, oldest: r.oldest, newest: r.newest, savedAt: kept ? kept.savedAt : null, memory: !!kept };
    if (!kept) { state.fresh = who; if (!r.fromShared && !r.fromArchive) remember(r, year); }   // no need to wait for it
    state.A = analyze();
    if (!state.A.words.length) {
      if (state.A.commonLeftOut) showError('Only everyday words so far', 'These notes only use common words like “the” and “and”, which the butterfly leaves out.');
      else showError('No words found in these notes', 'The notes were read, but no words could be counted. Please refresh the page and try again.');
      return;
    }
    if (!keep) { state.arrangement = 0; state.shown = LIST_STEP; }
    show(keep);
  } catch (e) {
    loading(null);
    const kind = e && e.kind;
    if (kind === 'cancelled') return;
    if (kind === 'not-found') { handleError('We couldn’t find “' + String(input).trim() + '”.'); showError('We couldn’t find that account', 'Check the handle: it’s the part after the @ on a Substack profile.'); }
    else showError(kind === 'rate-limited' ? 'The machine is very busy' : 'The signal is fuzzy right now', (FETCH_MESSAGES[kind] || 'Something unexpected happened. Please try again in a minute.') + ' You can also paste your notes instead.');
  } finally {
    if (ctl === mine) { ctl = null; $('mwb-go').disabled = false; }
  }
}

/* ── drawing ── */
function draw(fresh) {
  const A = state.A; if (!A) return;
  if (!measure) measure = canvasMeasure();
  state.compact = isCompact();
  const L = layoutButterfly(A, { seed: state.arrangement, compact: state.compact, measure });
  state.L = L;
  const P = getPalette(state.palette);
  const title = pickTitle(A, state.arrangement);
  $('mwb-r-title').textContent = title;
  const S = state.source;
  $('mwb-caption').textContent = 'A butterfly shaped by ' + plural(A.totalWords, 'word', 'words') +
    (S ? ' from ' + plural(S.notes, 'public note', 'public notes') + ' by @' + S.handle + ' in ' + S.year + (S.partial ? (S.savedAt ? ' (the saved copy goes back to ' + day(S.oldest) + ')' : ' (Substack stopped early, so some older notes are missing)') : '') : '') + '.';
  $('mwb-saved').hidden = !(S && S.savedAt);
  $('mwb-saved-text').textContent = S && S.savedAt ? 'Saved copy from ' + day(S.savedAt) + '.' : '';
  $('mwb-art').innerHTML = renderButterfly(L, P, { title: 'My Word Butterfly: ' + title });
  $('mwb-arr').textContent = state.arrangement ? 'Arrangement ' + (state.arrangement + 1) + '. Same words, new flight path.' : 'First arrangement.';
  $('mwb-detail').textContent = 'Pick a word in the list to find it on the wings.';

  const on = new Map(); L.words.forEach(w => { if (!on.has(w.word)) on.set(w.word, w); });
  // stats
  const st = $('mwb-stats'); st.replaceChildren();
  const stat = (k, v) => { const d = node('div'); d.append(node('dt', null, k), node('dd', null, v)); st.append(d); };
  stat('Words read', fmt(A.totalWords));
  stat('Different words', fmt(A.uniqueAll));
  stat('On the wings', fmt(on.size));
  if (A.mode === 'paste') stat(state.source ? 'Notes' : 'Paragraphs', fmt(A.pieces));
  // tiny discovery
  const D = tinyDiscovery(A, state.arrangement), fd = $('mwb-find'); fd.replaceChildren();
  if (D) { fd.append(node('h3', null, 'Tiny discovery'), node('b', null, D.word), node('p', null, D.text)); }

  renderList(on);
  renderMethod(L, on);
  const res = $('mwb-result');
  res.hidden = false;
  $('mwb-status').textContent = ''; $('mwb-manual').hidden = true;
  syncUrl();
  if (fresh) {
    res.classList.remove('is-new'); void res.offsetWidth; if (!reduced()) res.classList.add('is-new');
    res.focus({ preventScroll: true });
    res.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
  }
}

function renderList(on) {
  const A = state.A, rows = $('mwb-rows'); rows.replaceChildren();
  const unit = A.mode === 'paste' ? (state.source ? 'notes' : 'paragraphs') : null;
  $('mwb-th-docs').hidden = !unit;
  $('mwb-th-docs').textContent = state.source ? 'Notes' : 'Paragraphs';
  const show = A.words.slice(0, state.shown);
  for (const w of show) {
    const tr = document.createElement('tr'), td0 = document.createElement('td');
    const placed = on.get(w.word);
    if (placed) {
      const b = node('button', 'mwb-wordbtn', w.display); b.type = 'button'; b.dataset.w = w.word;
      b.setAttribute('aria-label', w.display + ', find it on the wings');
      td0.append(b);
    } else td0.append(node('span', 'mwb-wordtxt', w.display));
    const bar = node('span', 'mwb-bar'); bar.style.setProperty('--p', Math.max(4, Math.round(100 * w.uses / A.words[0].uses)) + '%'); bar.setAttribute('aria-hidden', 'true');
    const td1 = node('td', 'mwb-num'); td1.append(node('span', null, fmt(w.uses)), bar);
    tr.append(td0, td1);
    if (unit) tr.append(node('td', 'mwb-num', fmt(w.docs) + ' of ' + fmt(A.pieces)));
    const role = placed ? ROLE_LABEL[placed.role] : 'In the list only';
    tr.append(node('td', 'mwb-role' + (placed ? ' is-on' : ''), role));
    rows.append(tr);
  }
  const more = $('mwb-more'), left = A.words.length - show.length;
  more.hidden = left <= 0;
  if (left > 0) more.textContent = 'Show ' + fmt(Math.min(LIST_STEP, left)) + ' more of ' + fmt(left);
  const hint = A.mode === 'paste'
    ? 'Every word counted, most used first. “Uses” is how often a word appears in total; “' + (state.source ? 'Notes' : 'Paragraphs') + '” is how many of your ' + unit + ' contain it at least once.'
    : 'Every word you typed, most repeated first.';
  $('mwb-words-hint').textContent = hint + ' ' + (A.words.length > on.size ? fmt(on.size) + ' of ' + fmt(A.words.length) + ' fit on the wings so they stay readable; the rest are here.' : 'All of them are on the wings.');
}

function renderMethod(L, on) {
  const A = state.A, m = $('mwb-method'); m.replaceChildren();
  const p = (h, t) => { const x = node('p'); x.append(node('b', null, h + ' '), t); m.append(x); };
  p('How your words became wings.', 'Your two most used words face each other on the upper wings, largest and boldest. The next words go in mirrored pairs, one on each side, each word once, with bigger letters for words used more often. Long words you used just once (seven letters or more) become small italic accent markings near the wing edges.');
  p('What shaped the wings themselves.', 'Wider, rounder lower wings mean more of your words were different from each other (' + Math.round(L.wings.variety * 100) + '% here). Longer tails mean longer words on average. There is one vein for roughly every doubling of your vocabulary, one edge dot per long once-only word, and an extra eye-spot ring for each two-word phrase you repeated' + (A.phrases.length ? ' (“' + A.phrases[0].phrase + '”)' : '') + '. More words means more pixel dust.');
  const left = [];
  if (A.commonLeftOut) left.push(plural(A.commonLeftOut, 'everyday word', 'everyday words') + ' (like “the”, “and”, “you” and “just”, the same list Word Constellation uses) are left out');
  if (A.shortLeftOut) left.push(plural(A.shortLeftOut, 'one- or two-letter word', 'one- or two-letter words') + ' are left out too');
  const S = state.source;
  p('What was counted.', (S ? fmt(S.notes) + ' public notes by @' + S.handle + ' from ' + S.year + (S.oldest ? ', dated ' + day(S.oldest) + ' to ' + day(S.newest) : '') + '. Restacks aren’t counted, and a few notes may be missed.' : 'Only the text you supplied in this visit.') + ' Links, @mentions, #tags and numbers are skipped' + (left.length ? '; ' + left.join(', and ') : '') + '. Capital letters don’t make a different word, but the list shows each word the way you wrote it most.');
  p('What it isn’t.', 'Word counts are just counts. The butterfly doesn’t detect personality, feelings or anything about who you are.');
  if (S && (S.memory || !S.savedAt)) p('Your privacy.', 'These are public notes, read through Magick Mica’s own relay and kept in the yearbook memory for up to 24 hours, then forgotten. Nothing is saved on this device. The page address and link hold only the handle, year and style.');
  else if (S) p('Your privacy.', 'These counts come from public notes and are kept on this site so the butterfly opens quickly. The notes themselves are not kept. Nothing is saved on this device, and the page address and link hold only the handle, year and style.');
  else p('Your privacy.', 'Your words were read inside this browser tab. They were not sent to a server, are not saved on this device, and never go into the page address or the style link. Start over clears them from the page.');
}

/* ── find a word on the wings ── */
function highlight(word) {
  const art = $('mwb-art');
  let found = 0;
  art.querySelectorAll('.mwb-w').forEach(t => { const on = t.dataset.w === word; t.classList.toggle('is-on', on); if (on) found++; });
  art.classList.toggle('has-on', !!found);
  const w = state.A.words.find(x => x.word === word), placed = state.L.words.find(x => x.word === word);
  if (w && placed) $('mwb-detail').textContent = '✦ “' + w.display + '”: used ' + plural(w.uses, 'time', 'times') + '. ' + ROLE_LABEL[placed.role] + (found > 1 ? ', on both upper wings.' : ', on the ' + placed.side + ' ' + (placed.wing === 'fore' ? 'upper' : 'lower') + ' wing.');
}

/* ── keep it ── */
const say = t => { $('mwb-status').textContent = t; };
async function savePNG() {
  const svg = $('mwb-art').querySelector('svg'); if (!svg) return say(EXPORT_MESSAGES['no-artwork']);
  say('Drawing your picture…');
  try {
    const copy = svg.cloneNode(true);
    copy.querySelectorAll('.is-on').forEach(n => n.classList.remove('is-on'));
    const blob = await svgToPngBlob(copy, { scale: 2, background: getPalette(state.palette).bg[0] });
    const r = await saveBlob(blob, downloadName(state.source, getPalette(state.palette).name, 'png'), { title: 'My Word Butterfly' });
    say(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
async function saveSVG() {
  try {
    const r = await saveBlob(svgToBlob($('mwb-art').querySelector('svg')), downloadName(state.source, getPalette(state.palette).name, 'svg'), { preferShare: false });
    say(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
function shareUrl() {
  const S = state.source && state.A ? state.source : null;   // a public handle only; never pasted words
  return buildShareUrl(ROUTE, { style: state.surprise ? SURPRISE : state.palette,
    look: document.body.classList.contains('retro') ? 'retro' : null,
    u: S ? S.handle : null, year: S && S.year !== defaultYear() ? S.year : null }, { allow: KEYS });
}
function syncUrl() {
  // settings only, so a refresh keeps the style. Never the words.
  const u = new URL(shareUrl());
  if (u.searchParams.get('style') === DEFAULT_PALETTE) u.searchParams.delete('style');
  try { history.replaceState(null, '', u.pathname + u.search); } catch (e) { /* some embedded viewers refuse; the page works without it */ }
}
async function copyLink() {
  const url = shareUrl(), r = await copyText(url);
  if (r.ok) say(state.source ? 'Link copied ✓ It opens this butterfly from @' + state.source.handle + '’s public notes.' : 'Link copied ✓ It opens the machine in this style. Your words aren’t in it.');
  else { say('Copy this link by hand. It holds the style only, not your words:'); $('mwb-manual').textContent = url; $('mwb-manual').hidden = false; }
}

function resetAll() {
  if (ctl) ctl.abort(); loading(null); handleError('');
  $('mwb-text').value = ''; $('mwb-handful').value = ''; $('mwb-handle').value = '';
  state.text = ''; state.pieces = null; state.source = null; state.A = null; state.L = null; state.arrangement = 0; state.sample = false; state.fresh = null;
  $('mwb-art').replaceChildren(); $('mwb-rows').replaceChildren(); $('mwb-stats').replaceChildren(); $('mwb-find').replaceChildren(); $('mwb-method').replaceChildren();
  $('mwb-r-title').textContent = ''; $('mwb-caption').textContent = ''; $('mwb-status').textContent = '';
  $('mwb-manual').hidden = true; $('mwb-result').hidden = true;
  clearError(); updateCount(); syncUrl();
  window.scrollTo({ top: 0 });
  inputEl().focus();
}

/* ── start ── */
try {
  const q = readShareParams(location.search, { allow: KEYS });
  if (q.style === SURPRISE) state.surprise = true;
  else if (PALETTE_IDS.includes(q.style)) state.palette = q.style;
  buildMoods($('mwb-moods'), 'mood', true);
  buildMoods($('mwb-moods2'), 'mood2', false);
  syncMoods();
  const now = new Date().getFullYear();
  state.year = validYear(q.year) || defaultYear();
  for (let y = now; y >= now - 3; y--) { const o = document.createElement('option'); o.value = y; o.textContent = y; $('mwb-year').append(o); }
  $('mwb-year').value = state.year;
  setMode('notes');
  if (q.u) { $('mwb-handle').value = q.u; submit(false); }

  $('mwb-form').addEventListener('submit', e => { e.preventDefault(); submit(false); });
  document.querySelectorAll('input[name="mode"]').forEach(i => i.addEventListener('change', () => { setMode(i.value); clearError(); }));
  $('mwb-text').addEventListener('input', updateCount);
  $('mwb-handful').addEventListener('input', updateCount);
  $('mwb-sample').addEventListener('click', () => { setMode('paste'); $('mwb-text').value = SAMPLE; updateCount(); submit(true); });
  $('mwb-moods').addEventListener('change', e => {
    const v = e.target.value; state.surprise = v === SURPRISE;
    if (!state.surprise) state.palette = v;
    else if (state.A) state.palette = createRandom(state.A.words.slice(0, 4).map(w => w.word).join('|')).pick(PALETTE_IDS);
    syncMoods(); if (state.A) draw(false); else syncUrl();
  });
  $('mwb-moods2').addEventListener('change', e => { state.palette = e.target.value; state.surprise = false; syncMoods(); draw(false); });
  $('mwb-surprise').addEventListener('click', () => { state.arrangement++; draw(false); });
  $('mwb-regen').addEventListener('click', () => {
    // re-read the words box (in case it was edited) with the current settings
    if (state.mode === 'notes') return submit(false, true);
    const raw = inputEl().value;
    submit(raw === SAMPLE, true);
  });
  $('mwb-rows').addEventListener('click', e => { const b = e.target.closest('.mwb-wordbtn'); if (b) highlight(b.dataset.w); });
  $('mwb-rows').addEventListener('focusin', e => { const b = e.target.closest('.mwb-wordbtn'); if (b) highlight(b.dataset.w); });
  $('mwb-rows').addEventListener('mouseover', e => { const b = e.target.closest('.mwb-wordbtn'); if (b) highlight(b.dataset.w); });
  $('mwb-more').addEventListener('click', () => {
    state.shown += LIST_STEP;
    const on = new Map(); state.L.words.forEach(w => { if (!on.has(w.word)) on.set(w.word, w); });
    renderList(on);
  });
  $('mwb-png').addEventListener('click', savePNG);
  $('mwb-svg').addEventListener('click', saveSVG);
  $('mwb-link').addEventListener('click', copyLink);
  $('mwb-cancel').addEventListener('click', () => { if (ctl) ctl.abort(); loading(null); $('mwb-go').disabled = false; });
  $('mwb-handle').addEventListener('input', () => handleError(''));
  $('mwb-fresh').addEventListener('click', () => {
    const S = state.source; if (!S) return;
    setMode('notes'); clearError(); $('mwb-handle').value = S.handle; state.year = S.year; $('mwb-year').value = S.year;
    $('mwb-form').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
    readHandle(false, true);
  });
  $('mwb-year').addEventListener('change', e => { state.year = +e.target.value; });
  $('mwb-reset').addEventListener('click', resetAll);
  // the look switch changes the address; keep our settings beside it
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.wm-look')) setTimeout(syncUrl, 0); });
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (state.A && isCompact() !== state.compact) draw(false); }, 250); });
} catch (e) { console.error(e); }

// for tests.html only: read-only peek at what's in memory
window.__mwb = { state, SAMPLE };

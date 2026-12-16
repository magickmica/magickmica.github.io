/* MY WORD BUTTERFLY · page wiring
   The visitor's words live only in `state` (memory) while the page is open.
   Nothing is sent, stored, or put in the address bar. */
import { analyzeText, checkLength, MAX_CHARS, pickTitle, tinyDiscovery } from './analysis.js?v=1';
import { layoutButterfly, renderButterfly, canvasMeasure } from './butterfly.js?v=1';
import { PALETTES, PALETTE_IDS, DEFAULT_PALETTE, getPalette } from './palette.js?v=1';
import { svgToPngBlob, svgToBlob, saveBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { createRandom } from '../shared/seeded-random.js';
import { SAMPLE } from './sample.js?v=1';

const $ = id => document.getElementById(id);
const ROUTE = '/wonder-machine/my-word-butterfly/';
const KEYS = ['style', 'common', 'look'];
const SURPRISE = 'surprise';
const fmt = n => Number(n || 0).toLocaleString('en-US');
const plural = (n, one, many) => fmt(n) + ' ' + (n === 1 ? one : many);
const isCompact = () => Math.min(window.innerWidth, document.documentElement.clientWidth || 9999) < 640;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

const ROLE_LABEL = { primary: 'Main wing word', secondary: 'Wing word', accent: 'Accent marking' };
const LIST_STEP = 60;

const state = { mode: 'paste', text: '', palette: DEFAULT_PALETTE, surprise: false, common: false, arrangement: 0, A: null, L: null, compact: false, shown: LIST_STEP, sample: false };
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
const inputEl = () => state.mode === 'handful' ? $('mwb-handful') : $('mwb-text');
function updateCount() {
  const c = checkLength(inputEl().value);
  $('mwb-count').textContent = fmt(c.chars) + ' of ' + fmt(MAX_CHARS) + ' characters' + (c.ok ? '' : ' · ' + fmt(c.over) + ' over the limit');
  $('mwb-count').classList.toggle('is-over', !c.ok);
}
function setMode(m) {
  state.mode = m === 'handful' ? 'handful' : 'paste';
  $('mwb-paste-field').hidden = state.mode !== 'paste';
  $('mwb-handful-field').hidden = state.mode !== 'handful';
  document.querySelectorAll('input[name="mode"]').forEach(i => { i.checked = i.value === state.mode; });
  updateCount();
}
function showError(title, text) { $('mwb-error-title').textContent = title; $('mwb-error-text').textContent = text; $('mwb-error').hidden = false; }
function clearError() { $('mwb-error').hidden = true; }

function submit(fromSample, keep) {
  clearError();
  const raw = inputEl().value;
  const len = checkLength(raw);
  if (!raw.trim()) { if (keep) { say('The words box is empty. Add words above, or press Start over.'); return; } showError('Add a few words first', 'Paste some writing, type a handful of words, or try the sample text.'); inputEl().focus(); return; }
  if (!len.ok) {
    showError('That’s a lot of beautiful words', 'The machine can hold up to ' + fmt(MAX_CHARS) + ' characters at a time, and this is ' + fmt(len.over) + ' over. Try a favourite section, or split it into two butterflies. Nothing was cut off.');
    inputEl().focus(); return;
  }
  const A = analyzeText(raw, { mode: state.mode, includeCommon: state.common || state.mode === 'handful' });
  if (!A.words.length) {
    if (A.commonLeftOut && !state.common) showError('Only everyday words so far', 'Everything here is a common word like “the” or “and”, which are left out by default. Tick “Include common words” to use them, or add a few more words.');
    else showError('No words found yet', 'The machine looks for letters. Links, @mentions, numbers and emoji on their own don’t make wings. Try adding a few words.');
    return;
  }
  state.text = raw; state.A = A; state.sample = !!fromSample; state.arrangement = keep ? state.arrangement : 0; state.shown = LIST_STEP;
  if (state.surprise) state.palette = createRandom(A.words.slice(0, 4).map(w => w.word).join('|'))
    .pick(PALETTE_IDS);
  syncMoods();
  draw(!keep);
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
  $('mwb-caption').textContent = 'A butterfly shaped by ' + plural(A.totalWords, 'word', 'words') + '.';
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
  if (A.mode === 'paste') stat('Paragraphs', fmt(A.pieces));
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
  const unit = A.mode === 'paste' ? 'paragraphs' : null;
  $('mwb-th-docs').hidden = !unit;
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
    ? 'Every word counted, most used first. “Uses” is how often a word appears in total; “Paragraphs” is how many of your paragraphs contain it at least once.'
    : 'Every word you typed, most repeated first.';
  $('mwb-words-hint').textContent = hint + ' ' + (A.words.length > on.size ? fmt(on.size) + ' of ' + fmt(A.words.length) + ' fit on the wings so they stay readable; the rest are here.' : 'All of them are on the wings.');
}

function renderMethod(L, on) {
  const A = state.A, m = $('mwb-method'); m.replaceChildren();
  const p = (h, t) => { const x = node('p'); x.append(node('b', null, h + ' '), t); m.append(x); };
  p('How your words became wings.', 'The most used word sits on both upper wings, largest and boldest. The next words go in mirrored pairs, one on each side, with bigger letters for words used more often. Long words you used just once (seven letters or more) become small italic accent markings near the wing edges.');
  p('What shaped the wings themselves.', 'Wider, rounder lower wings mean more of your words were different from each other (' + Math.round(L.wings.variety * 100) + '% here). Longer tails mean longer words on average. There is one vein for roughly every doubling of your vocabulary, one edge dot per long once-only word, and an extra eye-spot ring for each two-word phrase you repeated' + (A.phrases.length ? ' (“' + A.phrases[0].phrase + '”)' : '') + '. More words means more pixel dust.');
  const left = [];
  if (A.commonLeftOut) left.push(plural(A.commonLeftOut, 'common word', 'common words') + ' (like “the” and “and”) are left out of the picture; tick “Include common words” to bring them in');
  if (A.shortLeftOut) left.push(plural(A.shortLeftOut, 'single letter', 'single letters'));
  p('What was counted.', 'Only the text you supplied in this visit. Links, @mentions, #tags and numbers are skipped' + (left.length ? '; ' + left.join(', and ') : '') + '. Capital letters don’t make a different word, but the list shows each word the way you wrote it most.');
  p('What it isn’t.', 'Word counts are just counts. The butterfly doesn’t detect personality, feelings or anything about who you are.');
  p('Your privacy.', 'Your words were read inside this browser tab. They were not sent to a server, are not saved on this device, and never go into the page address or the style link. Start over clears them from the page.');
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
const fileBase = () => 'my-word-butterfly-' + getPalette(state.palette).name;
async function savePNG() {
  const svg = $('mwb-art').querySelector('svg'); if (!svg) return say(EXPORT_MESSAGES['no-artwork']);
  say('Drawing your picture…');
  try {
    const copy = svg.cloneNode(true);
    copy.querySelectorAll('.is-on').forEach(n => n.classList.remove('is-on'));
    const blob = await svgToPngBlob(copy, { scale: 2, background: getPalette(state.palette).bg[0] });
    const r = await saveBlob(blob, safeFilename(fileBase(), 'png'), { title: 'My Word Butterfly' });
    say(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
async function saveSVG() {
  try {
    const r = await saveBlob(svgToBlob($('mwb-art').querySelector('svg')), safeFilename(fileBase(), 'svg'), { preferShare: false });
    say(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
function shareUrl() {
  return buildShareUrl(ROUTE, { style: state.surprise ? SURPRISE : state.palette, common: state.common ? '1' : null,
    look: document.body.classList.contains('retro') ? 'retro' : null }, { allow: KEYS });
}
function syncUrl() {
  // settings only, so a refresh keeps the style. Never the words.
  const u = new URL(shareUrl());
  if (u.searchParams.get('style') === DEFAULT_PALETTE) u.searchParams.delete('style');
  try { history.replaceState(null, '', u.pathname + u.search); } catch (e) { /* some embedded viewers refuse; the page works without it */ }
}
async function copyLink() {
  const url = shareUrl(), r = await copyText(url);
  if (r.ok) say('Link copied ✓ It opens the machine in this style. Your words aren’t in it.');
  else { say('Copy this link by hand. It holds the style only, not your words:'); $('mwb-manual').textContent = url; $('mwb-manual').hidden = false; }
}

function resetAll() {
  $('mwb-text').value = ''; $('mwb-handful').value = '';
  state.text = ''; state.A = null; state.L = null; state.arrangement = 0; state.sample = false;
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
  state.common = q.common === '1';
  $('mwb-common').checked = state.common;
  buildMoods($('mwb-moods'), 'mood', true);
  buildMoods($('mwb-moods2'), 'mood2', false);
  syncMoods();
  setMode('paste');

  $('mwb-form').addEventListener('submit', e => { e.preventDefault(); submit(false); });
  document.querySelectorAll('input[name="mode"]').forEach(i => i.addEventListener('change', () => { setMode(i.value); clearError(); }));
  $('mwb-text').addEventListener('input', updateCount);
  $('mwb-handful').addEventListener('input', updateCount);
  $('mwb-sample').addEventListener('click', () => { setMode('paste'); $('mwb-text').value = SAMPLE; updateCount(); submit(true); });
  $('mwb-common').addEventListener('change', e => {
    state.common = e.target.checked;
    if (state.A) { state.A = analyzeText(state.text, { mode: state.A.mode, includeCommon: state.common || state.A.mode === 'handful' }); state.shown = LIST_STEP; draw(false); } else syncUrl();
  });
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
  $('mwb-reset').addEventListener('click', resetAll);
  // the look switch changes the address; keep our settings beside it
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.wm-look')) setTimeout(syncUrl, 0); });
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (state.A && isCompact() !== state.compact) draw(false); }, 250); });
} catch (e) { console.error(e); }

// for tests.html only: read-only peek at what's in memory
window.__mwb = { state, SAMPLE };

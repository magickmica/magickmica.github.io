/* ============================================================
   MY WORD GALAXY · PAGE                        word-galaxy/app.js
   Wires the form, loading, errors, galaxy, customizing and saving.
   Nothing here stores anything: results live in this tab only.
   ============================================================ */
import { parseHandle } from '../shared/handle.js';
import { showTip, hideTip, bindTipDismiss } from '../shared/tip.js';
import { FETCH_MESSAGES } from '../shared/fetch-guard.js';
import { saveBlob, svgToBlob, canvasToPngBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { readNotes, defaultYear, validYear, forgetSaved, forgetNotes } from './notes-source.js?v=2';
import { createOrbit } from './orbit.js?v=1';
import { analyse, findings, layout, renderSVG, drawCard, describeStar, TOP_CHOICES, ARM_CHOICES, PALETTES, FONTS, fontOf } from './galaxy.js';

const $ = id => document.getElementById(id);
const SHARE_KEYS = ['u', 'top', 'by', 'palette', 'arms', 'font', 'year', 'view'];
const ROUTE = '/wonder-machine/word-galaxy/';
const MAX_PASTE_WORDS = 60000;

const state = {
  source: null,        // { kind: 'notes' | 'paste' | 'sample', label, handle, texts, meta }
  top: 40, by: 'docs', palette: 'aurora', arms: 3, font: 'clean', view: 'flat',
  year: defaultYear(),
  ctl: null, current: null, compact: false
};
let orbit = null;   // the 3D view, made the first time someone opens it

/* Phones see the sky small: fewer, bigger words keep every label readable. */
const isCompact = () => Math.min(window.innerWidth, document.documentElement.clientWidth || 9999) < 640;
/* Phones with 60+ stars get a tall sky (1000 x 1530): a round spiral with extra room above and below, and a story-shaped PNG. */
const SIZES = { normal: { fsMin: 13, fsMax: 44 }, compact: { fsMin: 26, fsMax: 60, h: 1530 } };

const fmt = n => Number(n || 0).toLocaleString('en-US');
const day = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + (m === 1 ? ' minute' : ' minutes') + ' ago' : Math.round(m / 60) + (m < 90 ? ' hour' : ' hours') + ' ago'; };
const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

/* ── status area: loading / error ─────────────────────────── */
function showLoading(text, pct) {
  const box = $('wg-status');
  let wrap = box.querySelector('.wm-loading');
  if (!wrap) {
    box.replaceChildren();
    wrap = node('div', 'wm-loading' + (pct == null ? ' wm-loading--indeterminate' : ''));
    wrap.setAttribute('role', 'status');
    const t = node('p', 'wm-loading__text'); const bar = node('div', 'wm-loading__bar'); bar.append(node('i'));
    const cancel = node('button', 'wm-btn wm-btn--ghost wm-btn--small', 'Cancel'); cancel.type = 'button';
    cancel.addEventListener('click', () => state.ctl && state.ctl.abort());
    const row = node('div', 'wm-inline'); row.append(cancel);
    wrap.append(t, bar, row); box.append(wrap);
  }
  wrap.querySelector('.wm-loading__text').textContent = text;
  if (pct != null) { wrap.classList.remove('wm-loading--indeterminate'); wrap.style.setProperty('--wm-progress', Math.round(pct) + '%'); }
}
function showError(title, text, { retry, paste } = {}) {
  const box = $('wg-status'); box.replaceChildren();
  const wrap = node('div', 'wm-error'); wrap.setAttribute('role', 'alert');
  wrap.append(node('p', 'wm-error__title', title), node('p', 'wm-error__text', text));
  const row = node('div', 'wm-inline');
  if (retry) { const b = node('button', 'wm-btn wm-btn--small', 'Try again'); b.type = 'button'; b.onclick = retry; row.append(b); }
  if (paste) { const b = node('button', 'wm-btn wm-btn--ghost wm-btn--small', 'Paste writing instead'); b.type = 'button'; b.onclick = () => openPaste(true); row.append(b); }
  if (row.childElementCount) wrap.append(row);
  box.append(wrap);
}
function clearStatus() { $('wg-status').replaceChildren(); }
function setBusy(b) { $('wg-go').disabled = b; $('wg-sample').disabled = b; $('wg-paste').querySelector('button').disabled = b; }

function fieldError(msg) {
  $('wg-field').classList.toggle('wm-field--error', !!msg);
  $('wg-hint').textContent = msg || $('wg-hint').dataset.normal;
  $('wg-handle').setAttribute('aria-invalid', msg ? 'true' : 'false');
}

/* ── sources ──────────────────────────────────────────────── */
async function mapHandle(input, { resume = false } = {}) {
  const parsed = parseHandle(input);
  if (!parsed.ok) { fieldError(parsed.message); $('wg-handle').focus(); return; }
  fieldError('');
  if (state.ctl) state.ctl.abort();
  const ctl = state.ctl = new AbortController();
  setBusy(true);
  showLoading('Gathering your words across the cosmos…');
  const slow = setTimeout(() => { if (state.ctl === ctl) showLoading('This universe is taking the scenic route. Still reading…'); }, 20000);
  try {
    const r = await readNotes(parsed, {
      year: state.year, resume, signal: ctl.signal, remember: true,
      onProgress: p => p.waiting ? showLoading('Substack asked us to slow down. Waiting ' + p.waiting + ' seconds, then reading on from ' + day(p.oldest) + '…')
        : showLoading('Gathering your words across the cosmos… ' + fmt(p.notes) + ' notes from ' + state.year +
        (p.oldest ? ', back to ' + day(p.oldest) : ''), p.pct)
    });
    if (ctl.signal.aborted) return;
    clearStatus();
    state.source = { kind: 'notes', handle: r.profile.handle, label: r.profile.name || '@' + r.profile.handle,
      texts: r.notes.map(n => n.text), meta: r };
    draw(true);
    if (r.partial) {
      showError('Only part of ' + state.year + ' so far', 'Substack stopped answering after ' + fmt(r.notes.length) + ' notes' + (r.readBackTo ? ', back to ' + day(r.readBackTo) : '') + '. Busy accounts sometimes need a second pass. This galaxy uses only the notes read so far.');
      const b = node('button', 'wm-btn wm-btn--small', 'Keep reading'); b.type = 'button'; b.onclick = () => mapHandle(input, { resume: true });
      const row = node('div', 'wm-inline'); row.append(b); $('wg-status').querySelector('.wm-error').append(row);
      $('wg-status').querySelector('.wm-error').setAttribute('role', 'status');
    }
  } catch (e) {
    if (e && e.kind === 'cancelled') { showError('Stopped', FETCH_MESSAGES.cancelled); return; }
    if (e && e.kind === 'not-found') { showError('We couldn’t find that sky', 'Check the handle: it’s the part after the @ on a Substack profile.', {}); fieldError('We couldn’t find “' + input.trim() + '”.'); return; }
    if (e && e.kind === 'blocked-host') { showError('Something went wrong', FETCH_MESSAGES['blocked-host']); return; }
    const msg = e && FETCH_MESSAGES[e.kind] || 'Something unexpected happened. Please try again in a minute.';
    showError(e && e.kind === 'rate-limited' ? 'The machine is very busy' : 'The signal is fuzzy right now', msg + ' If it keeps happening, you can paste your writing instead.',
      { retry: () => mapHandle(input), paste: true });
    if (window.console) console.warn('Word Galaxy:', e);
  } finally {
    clearTimeout(slow);
    if (state.ctl === ctl) { state.ctl = null; setBusy(false); }
  }
}

function mapPaste(text) {
  const words = (String(text).match(/\S+/g) || []).length;
  if (!words) { showError('Nothing to map yet', 'Paste some writing first.'); return; }
  if (words > MAX_PASTE_WORDS) { showError('That’s a whole library', 'Please paste up to about ' + fmt(MAX_PASTE_WORDS) + ' words at a time.'); return; }
  clearStatus();
  const pieces = String(text).split(/\n\s*\n+/).map(s => s.trim()).filter(Boolean);
  state.source = { kind: 'paste', label: 'your pasted writing', texts: pieces, meta: { pieces: pieces.length, words } };
  draw(true);
}

async function mapSample() {
  setBusy(true); showLoading('Opening the sample sky…');
  try {
    const res = await fetch('sample-notes.json?v=1');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const s = await res.json();
    clearStatus();
    state.source = { kind: 'sample', handle: s.handle, label: s.name, texts: s.notes.map(n => n.text),
      meta: { notes: s.notes, year: s.year, sampleSize: s.notes.length } };
    draw(true);
  } catch (e) {
    showError('The sample sky didn’t open', 'Please refresh the page and try again.');
  } finally { setBusy(false); }
}

/* ── drawing ──────────────────────────────────────────────── */
function draw(fresh) {
  const src = state.source; if (!src) return;
  const A = analyse(src.texts, { top: state.top, countBy: state.by });
  const result = $('wg-result');
  if (A.words.length < 3) {
    result.hidden = true;
    showError('We couldn’t find enough writing to map this sky',
      src.kind === 'notes' ? 'This account has very few public notes with words in ' + state.year + '. Try another handle, or paste some writing.' : 'Try pasting a bit more writing.',
      { paste: src.kind === 'notes' });
    return;
  }
  const seed = (src.handle || 'paste') + ':' + A.words.slice(0, 3).map(w => w.word).join('|');
  const F = findings(A, seed);
  state.compact = isCompact();
  const sz = state.compact ? { ...SIZES.compact, h: state.top > 40 ? SIZES.compact.h : 1000 } : SIZES.normal;   // tall only when the words need the room
  const L = layout(A.words, seed, { ...sz, arms: state.arms, charW: fontOf(state.font).cw });
  state.current = { A, F, L, seed };

  $('wg-r-who').textContent = src.kind === 'paste' ? 'A galaxy from your pasted writing'
    : (src.kind === 'sample' ? 'Sample galaxy · ' : 'The ' + state.year + ' word galaxy of ') + src.label + (src.handle ? ' · @' + src.handle : '');
  $('wg-r-title').textContent = F.title;

  const desc = 'A spiral galaxy of ' + L.stars.length + ' words. The brightest star is "' + F.signature.word + '". ' +
    'Bigger, brighter stars are words used ' + (state.by === 'docs' ? 'in more notes' : 'more often') + '.';
  hideTip($('wg-art'));
  const oldSvg = $('wg-art').querySelector(':scope > svg'); if (oldSvg) oldSvg.remove();   // keeps the 3D canvas, if open
  $('wg-art').insertAdjacentHTML('afterbegin', renderSVG(L, state.palette, { title: F.title, desc, countBy: state.by, font: state.font }));
  $('wg-art').classList.toggle('is-tall', !!(L.h && L.h > 1000));
  const fit = $('wg-fit');
  fit.hidden = !L.hidden.length;
  fit.textContent = L.hidden.length ? L.stars.length + ' of ' + A.words.length + ' words fit in this sky without overlapping. The rest are in the full word list below' +
    (state.compact ? '. A bigger screen fits more.' : '. Try fewer stars or another word style to fit them all.') : '';
  bindStars();
  if (orbit && state.view === '3d') orbit.setData(orbitData());

  // stats: the counts that were actually analysed
  const C = A.count, unit = src.kind === 'paste' ? 'Pieces of writing' : 'Notes read';
  const stats = [[unit, fmt(C.docs)], ['Words read', fmt(C.totalTokens)], ['Different meaningful words', fmt(C.uniqueWords)], ['Stars in the sky', fmt(L.stars.length)]];
  const dl = $('wg-stats'); dl.replaceChildren();
  stats.forEach(([k, v]) => { const d = node('div'); d.append(node('dt', null, k), node('dd', null, v)); dl.append(d); });

  // findings
  const fx = $('wg-finds'); fx.replaceChildren();
  const unitWord = src.kind === 'paste' ? 'pieces' : 'notes';
  const find = (h, w, p) => { const d = node('div', 'wg-find'); d.append(node('h3', null, h), node('b', null, w), node('p', null, p)); fx.append(d); };
  find('Cosmic signature', F.signature.word, 'Your brightest star: in ' + fmt(F.signature.docs) + ' ' + unitWord + ', used ' + fmt(F.signature.uses) + ' times in all.');
  if (F.unexpected) find('Unexpected star', F.unexpected.word, 'How it was picked: the highest-ranked long word (8+ letters) outside your top three. Rank ' + (A.words.indexOf(F.unexpected) + 1) + '.');
  find('Next brightest', A.words.slice(1, 4).map(w => w.word).join(' · '), 'Ranks 2 to 4 in your sky.');

  // the full list
  const rows = $('wg-rows'); rows.replaceChildren();
  A.words.forEach((w, i) => { const tr = node('tr'); [i + 1, w.word, fmt(w.docs), fmt(w.uses)].forEach(v => tr.append(node('td', null, String(v)))); rows.append(tr); });

  // method + coverage, said plainly
  const m = $('wg-method'); m.replaceChildren();
  const p1 = node('p'); p1.append(node('b', null, 'What was read. '));
  if (src.kind === 'notes') {
    const r = src.meta;
    p1.append(fmt(r.notes.length) + ' public notes by @' + src.handle + ' from ' + state.year +
      (r.notes.length ? ', dated ' + day(r.oldest) + ' to ' + day(r.newest) : '') + '. ' +
      (r.partial ? 'The feed stopped answering part-way, so this galaxy may be missing older notes from the year. ' : '') +
      (r.fromDevice ? 'They were read on this device ' + ago(r.fromDevice) + ' and kept here for a few hours, so the galaxy opened straight away. ' : '') +
      (r.fromShared ? 'They were already read on this device by Word Constellation in the last few hours, so the galaxy reused them. ' : '') +
      (r.fromArchive ? fmt(r.fromArchive) + ' of them came from the notes archive kept on this site, so only the newest notes were asked of Substack. ' : '') +
      'Restacks of other people\'s notes aren\'t counted. Substack has no official way to read notes, so a few may be missed.');
  } else if (src.kind === 'sample') {
    p1.append('A fixed sample: Magick Mica\'s newest ' + fmt(src.meta.sampleSize) + ' public notes from ' + src.meta.year + ', bundled with this page.');
  } else {
    p1.append(fmt(src.meta.pieces) + ' pieces of pasted writing (' + fmt(src.meta.words) + ' words), split at blank lines. They stayed in your browser.');
  }
  const p2 = node('p'); p2.append(node('b', null, 'How words are counted. '),
    'Everything is lowercased; links, @mentions and #tags are removed; common words like "the" and "really" are left out, as are numbers and words under 3 letters. ' +
    (C.docs >= 12 ? 'A word must appear in at least 2 ' + unitWord + ' to become a star. ' : '') +
    'Star size follows ' + (state.by === 'docs' ? 'how many ' + unitWord + ' use the word (like Word Constellation)' : 'how many times the word is used in total') + '. ' +
    (L.hidden.length ? fmt(L.hidden.length) + ' word' + (L.hidden.length === 1 ? '' : 's') + ' didn\'t fit in the sky without overlapping, but ' + (L.hidden.length === 1 ? 'is' : 'are') + ' in the full list. ' : '') +
    'This is a playful picture of word habits, not a measure of meaning.');
  m.append(p1, p2);

  $('wg-link').hidden = src.kind !== 'notes';
  $('wg-export-status').textContent = ''; $('wg-manual').hidden = true;
  result.hidden = false;
  if (src.kind === 'notes') history.replaceState(null, '', shareUrl());
  if (fresh) {
    if (state.view !== '3d') $('wg-detail').textContent = 'Tap or tab to a star to read it.';
    if (state.view === '3d') setView('3d', { force: true });
    result.focus({ preventScroll: true });
    result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
}

function bindStars() {
  const L = state.current.L, detail = $('wg-detail');
  const stars = $('wg-art').querySelectorAll('.wg-star');
  const show = g => {
    stars.forEach(s => s.classList.toggle('is-on', s === g));
    const s = L.stars[+g.dataset.i];
    if (s) { const d = describeStar(s, state.by); detail.textContent = '✦ ' + d; showTip($('wg-art'), g, s.word, d.slice(s.word.length + 2)); }
  };
  stars.forEach(g => {
    g.addEventListener('focus', () => show(g));
    g.addEventListener('mouseenter', () => show(g));
    g.addEventListener('click', () => show(g));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(g); } });
  });
}

/* ── flat or 3D ───────────────────────────────────────────── */
function orbitData() {
  const { A, F, L, seed } = state.current;
  return { L, A, F, seed, palette: state.palette, font: state.font, countBy: state.by, unit: state.source.kind === 'paste' ? 'pieces' : 'notes' };
}
function setView(v, { force = false } = {}) {
  if (v === state.view && !force) return;
  state.view = v === '3d' ? '3d' : 'flat';
  document.querySelectorAll('.wg-view__b').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  const art = $('wg-art');
  art.classList.toggle('is-3d', state.view === '3d');
  hideTip(art);
  if (state.view === '3d' && state.current) {
    if (!orbit) orbit = createOrbit(art, { say: t => { $('wg-detail').textContent = t; } });
    orbit.setData(orbitData());
    orbit.show();
  } else {
    if (orbit) orbit.hide();
    $('wg-detail').textContent = 'Tap or tab to a star to read it.';
  }
  if (state.source && state.source.kind === 'notes') history.replaceState(null, '', shareUrl());
}

/* ── saving and sharing ───────────────────────────────────── */
function shareUrl() {
  const src = state.source;
  return buildShareUrl(ROUTE, { u: src.handle, top: state.top !== 40 ? state.top : null, by: state.by !== 'docs' ? state.by : null,
    palette: state.palette !== 'aurora' ? state.palette : null,
    arms: state.arms !== 3 ? state.arms : null, font: state.font !== 'clean' ? state.font : null, view: state.view === '3d' ? '3d' : null, year: state.year !== defaultYear() ? state.year : null },
    { allow: SHARE_KEYS, origin: location.origin.startsWith('http') ? location.origin : undefined });
}
function exportSay(msg) { $('wg-export-status').textContent = msg; }
function fileBase() { const s = state.source; return 'my-word-galaxy-' + (s.kind === 'paste' ? 'writing' : s.handle) + '-' + (s.kind === 'paste' ? '' : state.year); }

async function savePNG() {
  const { A, F, L } = state.current, src = state.source, btn = $('wg-png');
  btn.disabled = true; exportSay('Drawing your picture…');
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const unit = src.kind === 'paste' ? 'pieces of writing' : 'notes';
    const line = (src.handle ? '@' + src.handle + ' · ' : '') + fmt(A.count.docs) + ' ' + unit + (src.kind === 'paste' ? '' : ' · ' + (src.kind === 'sample' ? src.meta.year : state.year));
    const canvas = drawCard(document.createElement('canvas'), L, state.palette, { title: F.title, top: A.words, line, font: state.font, year: src.kind === 'sample' ? src.meta.year : state.year });
    const blob = await canvasToPngBlob(canvas);
    const r = await saveBlob(blob, safeFilename(fileBase(), 'png'), { title: F.title });
    exportSay(r.ok ? (r.method === 'share' ? 'Shared ✓' : 'Saved ✓') : 'Not saved.');
  } catch (e) { exportSay(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
  finally { btn.disabled = false; }
}
async function saveSVG() {
  try {
    const svg = $('wg-art').querySelector('svg');
    const r = await saveBlob(svgToBlob(svg), safeFilename(fileBase(), 'svg'), { preferShare: false });
    exportSay(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { exportSay(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
async function copyLink() {
  const url = shareUrl();
  const r = await copyText(url);
  if (r.ok) exportSay('Link copied ✓ It holds only the handle and your settings.');
  else { $('wg-manual').hidden = false; $('wg-manual-in').value = url; $('wg-manual-in').select(); exportSay(''); }
}

/* ── wiring ───────────────────────────────────────────────── */
function openPaste(focus) {
  const p = $('wg-paste'), b = $('wg-paste-open');
  p.hidden = false; b.setAttribute('aria-expanded', 'true');
  if (focus) { $('wg-text').focus(); p.scrollIntoView({ block: 'center' }); }
}

function init() {
  $('wg-hint').dataset.normal = $('wg-hint').textContent;
  const q = readShareParams(location.search, { allow: SHARE_KEYS });
  state.year = validYear(q.year) || defaultYear();
  if (TOP_CHOICES.includes(+q.top)) state.top = +q.top;
  else if (isCompact()) state.top = 20;
  if (q.by === 'uses' || q.by === 'docs') state.by = q.by;
  if (q.palette && PALETTES[q.palette]) state.palette = q.palette;
  if (ARM_CHOICES.includes(+q.arms)) state.arms = +q.arms;
  if (q.font && FONTS[q.font]) state.font = q.font;
  if (q.view === '3d') state.view = '3d';
  $('wg-year').textContent = state.year;
  $('wg-hint').dataset.normal = $('wg-hint').textContent;
  document.querySelectorAll('#wg-custom input').forEach(i => { i.checked = String(state[i.name]) === i.value; });

  $('wg-form').addEventListener('submit', e => { e.preventDefault(); mapHandle($('wg-handle').value); });
  $('wg-handle').addEventListener('input', () => { if ($('wg-field').classList.contains('wm-field--error')) fieldError(''); });
  $('wg-paste').addEventListener('submit', e => { e.preventDefault(); mapPaste($('wg-text').value); });
  $('wg-paste-open').addEventListener('click', () => { const p = $('wg-paste'); if (p.hidden) openPaste(true); else { p.hidden = true; $('wg-paste-open').setAttribute('aria-expanded', 'false'); } });
  $('wg-sample').addEventListener('click', mapSample);
  $('wg-forget').addEventListener('click', () => {
    forgetSaved(); forgetNotes();
    $('wg-forget').textContent = 'Forgotten ✓'; $('wg-forget').disabled = true;
  });
  $('wg-custom').addEventListener('change', e => {
    const i = e.target; if (!i.name) return;
    state[i.name] = i.name === 'top' || i.name === 'arms' ? +i.value : i.value;
    draw(false);
  });
  bindTipDismiss($('wg-art'), '.wg-star');
  document.querySelectorAll('.wg-view__b').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  document.querySelectorAll('.wg-view__b').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  $('wg-png').addEventListener('click', savePNG);
  $('wg-svgbtn').addEventListener('click', saveSVG);
  $('wg-link').addEventListener('click', copyLink);
  $('wg-again').addEventListener('click', () => {
    $('wg-handle').value = ''; $('wg-result').hidden = true; clearStatus();
    history.replaceState(null, '', location.pathname);
    window.scrollTo({ top: 0 }); $('wg-handle').focus();
  });

  // the page's own look tiles drive the header's Cosmic / Retro switch, so the choice stays in one place
  const looks = document.querySelectorAll('[data-look].wg-look, [data-look].wg-look-chip');
  const syncLooks = () => { const retro = document.body.classList.contains('retro');
    looks.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.look === 'retro') === retro))); };
  looks.forEach(b => b.addEventListener('click', () => {
    const h = document.querySelector('.wm-look [data-look="' + b.dataset.look + '"]');
    if (h) h.click(); else document.body.classList.toggle('retro', b.dataset.look === 'retro');
  }));
  new MutationObserver(syncLooks).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  syncLooks();

  // the Customize button on the viewer brings the options into view
  $('wg-edit').addEventListener('click', () => {
    const c = $('wg-custom'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    c.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    c.classList.remove('is-flash'); void c.offsetWidth; c.classList.add('is-flash');
    const first = c.querySelector('input:checked'); if (first) first.focus({ preventScroll: true });
  });

  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (state.current && isCompact() !== state.compact) draw(false); }, 250); });

  if (q.u) { $('wg-handle').value = q.u; mapHandle(q.u); }
}

try { init(); }
catch (e) {
  console.error(e);
  showError('The galaxy viewer didn’t start', 'Please refresh the page. If it keeps happening, try another browser.');
}

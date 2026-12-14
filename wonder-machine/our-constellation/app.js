/* OUR CONSTELLATION · page wiring. Nothing is saved or sent. */
import { mountNotesInput } from '../shared/notes-input.js';
import { showTip, hideTip, bindTipDismiss } from '../shared/tip.js';
import { defaultYear, validYear } from '../word-galaxy/notes-source.js';
import { svgToPngBlob, saveBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { compare, placeStars, renderSky, renderPoster } from './sky.js';

const $ = id => document.getElementById(id);
const ROUTE = '/wonder-machine/our-constellation/';
const KEYS = ['a', 'b', 'year'];
const fmt = n => Number(n || 0).toLocaleString('en-US');
const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const isCompact = () => Math.min(window.innerWidth, document.documentElement.clientWidth || 9999) < 640;
const state = { a: null, b: null, year: defaultYear(), cur: null };
const boxes = {};

const short = src => src.kind === 'paste' ? 'pasted writing' : src.handle ? '@' + src.handle : src.label;

function ready(side, src) {
  state[side] = src;
  const p = $('oc-' + side + '-ready'); p.hidden = false;
  p.textContent = '✓ ' + short(src) + ' · ' + fmt(src.texts.length) + (src.kind === 'paste' ? ' pieces' : ' notes') + ' ready';
  if (state.a && state.b) draw(true);
  else (side === 'a' ? boxes.b : boxes.a).focus();
}

function draw(fresh) {
  const A = state.a, B = state.b;
  const C = compare(A.texts, B.texts);
  const res = $('oc-result');
  if (!C.enough) { res.hidden = true; (C.A.words.length < 3 ? boxes.a : boxes.b).error('Not enough words on this side yet', 'Try another handle, or paste a bit more writing.'); return; }
  const names = { a: short(A), b: short(B) };
  const compact = isCompact();
  const S = placeStars(C, names.a + '|' + names.b, { compact });
  state.cur = { C, S, names, compact };
  $('oc-r-who').textContent = names.a + ' + ' + names.b;
  $('oc-r-title').textContent = C.title;
  hideTip($('oc-art'));
  $('oc-art').innerHTML = renderSky(S, names, C.title);
  $('oc-art').querySelectorAll('.oc-star').forEach(g => {
    const show = () => {
      $('oc-art').querySelectorAll('.oc-star').forEach(x => x.classList.toggle('is-on', x === g));
      const s = S.stars[+g.dataset.i], d = s.detail;
      const t = s.who === 'both' ? names.a + ' used it in ' + d.a.docs + ' notes, ' + names.b + ' in ' + d.b.docs + '.' : 'In ' + d.docs + ' of ' + names[s.who] + '’s notes, not in the other’s top words.';
      $('oc-detail').textContent = '✧ ' + s.word + ': ' + t;
      showTip($('oc-art'), g, s.word, t);
    };
    g.addEventListener('focus', show); g.addEventListener('click', show);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
  });

  const L = $('oc-lists'); L.replaceChildren();
  const list = (h, c, b, p) => { const d = node('div', 'oc-list'); d.style.setProperty('--c', c); d.append(node('h3', null, h), node('b', null, b), node('p', null, p)); L.append(d); };
  list('Shared stars', '#e6d4ff', C.both.length ? C.both.slice(0, 3).map(w => w.word).join(' · ') : 'none yet', C.overlap + ' of your top 40 words are the same. ' + (C.both.length > 3 ? 'Also shared: ' + C.both.slice(3, 10).map(w => w.word).join(', ') + '.' : ''));
  list('Only ' + names.a, '#8fe9ff', C.onlyA.slice(0, 3).map(w => w.word).join(' · ') || '—', 'Top words of ' + names.a + ' that aren’t in the other’s top 60.');
  list('Only ' + names.b, '#ffa6e1', C.onlyB.slice(0, 3).map(w => w.word).join(' · ') || '—', 'Top words of ' + names.b + ' that aren’t in the other’s top 60.');

  const m = $('oc-method'); m.replaceChildren();
  const p1 = node('p'); p1.append(node('b', null, 'What was read. '), [A, B].map(s => s.kind === 'notes' ? fmt(s.texts.length) + ' public notes by @' + s.handle + ' from ' + s.year : s.kind === 'sample' ? s.label + ' (' + fmt(s.texts.length) + ' sample notes)' : fmt(s.texts.length) + ' pieces of pasted writing').join(', and ') + '.');
  const p2 = node('p'); p2.append(node('b', null, 'How it works. '), 'Each side’s 60 most-used meaningful words are found (by how many notes use them). Words on both lists become shared stars, ranked by their combined place, and are joined into the constellation. It’s about word habits only, not personality or compatibility.');
  m.append(p1, p2);

  const linkable = A.kind === 'notes' && B.kind === 'notes';
  $('oc-link').hidden = !linkable;
  $('oc-status').textContent = ''; $('oc-manual').hidden = true;
  res.hidden = false;
  if (linkable) history.replaceState(null, '', shareUrl());
  if (fresh) {
    res.classList.remove('is-new'); void res.offsetWidth; res.classList.add('is-new');
    $('oc-detail').textContent = 'Tap or tab to a star to read it.';
    res.focus({ preventScroll: true });
    res.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}

const shareUrl = () => buildShareUrl(ROUTE, { a: state.a.handle, b: state.b.handle, year: state.year !== defaultYear() ? state.year : null }, { allow: KEYS });
const say = t => { $('oc-status').textContent = t; };
async function savePNG() {
  const { C, names } = state.cur; say('Drawing your picture…');
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const S = placeStars(C, names.a + '|' + names.b, { compact: false });
    const svg = new DOMParser().parseFromString(renderPoster(S, names, { title: C.title, line: names.a + ' + ' + names.b }), 'image/svg+xml').documentElement;
    const blob = await svgToPngBlob(svg, { scale: 1, background: '#07081a' });
    const r = await saveBlob(blob, safeFilename('our-constellation-' + names.a + '-' + names.b, 'png'), { title: C.title });
    say(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
async function copyLink() {
  const url = shareUrl(), r = await copyText(url);
  if (r.ok) say('Link copied ✓ It holds only the two handles.');
  else { say('Copy this link by hand:'); $('oc-manual').textContent = url; $('oc-manual').hidden = false; }
}
async function samplePair() {
  say('');
  try {
    const s = await (await fetch('../shared/sample-year.json?v=1')).json();
    const half = h => s.notes.filter(n => (+n.date.slice(5, 7) <= 6) === (h === 0));
    const mk = (h, label) => ({ kind: 'sample', handle: null, label, texts: half(h).map(n => n.text), dated: half(h), year: s.year });
    state.a = null; state.b = null;
    ready('a', mk(0, s.name + ', Jan–Jun')); ready('b', mk(1, s.name + ', Jul–Dec'));
  } catch (e) { boxes.a.error('The sample didn’t open', 'Please refresh the page and try again.'); }
}

try {
  const q = readShareParams(location.search, { allow: KEYS });
  state.year = validYear(q.year) || defaultYear();
  ['a', 'b'].forEach(side => {
    boxes[side] = mountNotesInput($('oc-' + side), { id: 'oc' + side, label: side === 'a' ? 'First handle' : 'Second handle', cta: side === 'a' ? 'Add ✦' : 'Add ✦',
      pasteCta: 'Use this writing ✦', year: state.year, privacy: false, onSource: src => ready(side, src) });
  });
  bindTipDismiss($('oc-art'), '.oc-star');
  $('oc-sample').addEventListener('click', samplePair);
  $('oc-png').addEventListener('click', savePNG);
  $('oc-link').addEventListener('click', copyLink);
  $('oc-again').addEventListener('click', () => {
    state.a = state.b = null; ['a', 'b'].forEach(s => { boxes[s].reset(); $('oc-' + s + '-ready').hidden = true; });
    $('oc-result').hidden = true; history.replaceState(null, '', location.pathname); window.scrollTo({ top: 0 }); boxes.a.focus();
  });
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (state.cur && isCompact() !== state.cur.compact) draw(false); }, 250); });
  if (q.a && q.b) { boxes.a.mapHandle(q.a).then(() => boxes.b.mapHandle(q.b)); }
} catch (e) { console.error(e); }

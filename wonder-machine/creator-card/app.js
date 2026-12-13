/* MY CREATOR ARCADE CARD · page wiring. Nothing is saved or sent. */
import { mountNotesInput } from '../shared/notes-input.js';
import { defaultYear, validYear } from '../word-galaxy/notes-source.js';
import { svgToPngBlob, saveBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { buildCard, renderCard } from './card.js';

const $ = id => document.getElementById(id);
const ROUTE = '/wonder-machine/creator-card/';
const KEYS = ['u', 'year'];
const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { src: null, card: null, year: defaultYear() };
let box;

function show(src) {
  state.src = src;
  const C = buildCard(src);
  const res = $('cc-result');
  if (!C) { res.hidden = true; box.error('Not enough words for a card yet', src.kind === 'notes' ? 'This account has very few public notes with words in ' + src.year + '. Try another handle, or paste some writing.' : 'Try pasting a bit more writing.', { paste: src.kind === 'notes' }); return; }
  state.card = C;
  $('cc-card').innerHTML = renderCard(C);
  $('cc-r-who').textContent = (src.kind === 'sample' ? 'Sample card · ' : src.kind === 'paste' ? 'From pasted writing · ' : src.year + ' card · ') + C.name;
  const dl = $('cc-how'); dl.replaceChildren();
  C.stats.forEach(s => { const d = node('div'); d.append(node('dt', null, s.label + ' ' + s.value), node('dd', null, s.how)); dl.append(d); });
  [['Level ' + C.level, 'Square root of ' + C.notes.toLocaleString('en-US') + ' ' + C.unit + ', plus one'], [C.rarity, 'Common under 50 ' + C.unit + ', Rare 50+, Holo 200+, Cosmic Holo 800+'],
   ['Move & item', 'Named after your top word and your highest-ranked long word']].forEach(([k, v]) => { const d = node('div'); d.append(node('dt', null, k), node('dd', null, v)); dl.append(d); });
  $('cc-link').hidden = src.kind !== 'notes';
  $('cc-status').textContent = ''; $('cc-manual').hidden = true;
  res.hidden = false;
  if (src.kind === 'notes') history.replaceState(null, '', shareUrl());
  res.classList.remove('is-new'); void res.offsetWidth; res.classList.add('is-new');
  res.focus({ preventScroll: true });
  res.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' });
}

const shareUrl = () => buildShareUrl(ROUTE, { u: state.src.handle, year: state.src.year && state.src.year !== defaultYear() ? state.src.year : null }, { allow: KEYS });
const say = t => { $('cc-status').textContent = t; };
async function savePNG() {
  const C = state.card; say('Printing your card…');
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const svg = new DOMParser().parseFromString(renderCard(C, { width: 1080 }), 'image/svg+xml').documentElement;
    const blob = await svgToPngBlob(svg, { scale: 1080 / 750 });
    const r = await saveBlob(blob, safeFilename('creator-arcade-card-' + (C.handle || 'writer'), 'png'), { title: C.name });
    say(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
async function copyLink() {
  const url = shareUrl(), r = await copyText(url);
  if (r.ok) say('Link copied ✓ It holds only the handle.');
  else { say('Copy this link by hand:'); $('cc-manual').textContent = url; $('cc-manual').hidden = false; }
}

try {
  const q = readShareParams(location.search, { allow: KEYS });
  state.year = validYear(q.year) || defaultYear();
  box = mountNotesInput($('cc-input'), { id: 'cc', label: 'Whose card are we printing?', cta: 'Print my card ◇', pasteCta: 'Print from this writing ◇',
    sampleLabel: 'Try a sample card', sampleUrl: '../shared/sample-year.json?v=1', year: state.year, onSource: show });
  $('cc-png').addEventListener('click', savePNG);
  $('cc-link').addEventListener('click', copyLink);
  $('cc-again').addEventListener('click', () => { box.reset(); $('cc-result').hidden = true; history.replaceState(null, '', location.pathname); window.scrollTo({ top: 0 }); box.focus(); });
  // A gentle holographic tilt that follows the pointer (off with reduced motion).
  const card = $('cc-card');
  card.addEventListener('pointermove', e => { if (reduce()) return; const b = card.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5; card.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`; });
  card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  if (q.u) box.mapHandle(q.u);
} catch (e) { console.error(e); }

/* MY YEAR IN WORDS · page wiring. Nothing is saved or sent. */
import { mountNotesInput } from '../shared/notes-input.js';
import { defaultYear, validYear } from '../word-galaxy/notes-source.js';
import { svgToPngBlob, saveBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { readYear, renderKeepsake, MONTH_COLORS } from './year.js';

const $ = id => document.getElementById(id);
const ROUTE = '/wonder-machine/year-in-words/';
const KEYS = ['u', 'year'];
const fmt = n => Number(n || 0).toLocaleString('en-US');
const day = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const state = { src: null, year: defaultYear(), Y: null };
let box;

function show(src) {
  state.src = src;
  const Y = readYear(src.dated, src.year);
  const whole = !(src.kind === 'notes' && src.meta.partial);
  const res = $('yw-result');
  if (Y.notes < 6 || !Y.wordsOfYear.length) {
    res.hidden = true;
    box.error('Not enough notes for a year in words', 'This account has very few public notes with words in ' + src.year + '. Try another year or handle.');
    return;
  }
  state.Y = Y;
  $('yw-r-who').textContent = (src.kind === 'sample' ? 'Sample year · ' : '') + src.label + (src.handle ? ' · @' + src.handle : '');
  $('yw-r-title').textContent = src.year + ' in words';

  const woy = $('yw-woy'); woy.replaceChildren();
  const ul = node('ul'); Y.wordsOfYear.slice(1, 12).forEach(w => ul.append(node('li', null, w.word)));
  woy.append(node('h3', null, 'Word of the year'), node('b', null, Y.wordsOfYear[0].word),
    node('p', 'wm-hint', 'In ' + fmt(Y.wordsOfYear[0].docs) + ' of ' + fmt(Y.notes) + ' notes. The rest of your top words:'), ul);

  const max = Math.max(1, ...Y.months.map(m => m.notes));
  const ol = $('yw-months'); ol.replaceChildren();
  Y.months.forEach((m, i) => {
    const li = node('li', 'yw-month' + (m.word ? '' : ' is-quiet')); li.style.setProperty('--c', MONTH_COLORS[i]); li.style.setProperty('--i', i);
    const bar = node('div', 'yw-bar'); const fill = node('i'); fill.style.setProperty('--w', Math.round(m.notes / max * 100) + '%'); bar.append(fill);
    bar.setAttribute('aria-hidden', 'true');
    const notReached = !m.notes && src.kind === 'notes' && src.meta.partial && src.meta.readBackTo && i < +String(src.meta.readBackTo).slice(5, 7) - 1;
    li.append(node('h3', null, m.name), node('b', null, m.word ? m.word.word : notReached ? 'not read yet' : (m.notes ? 'a little of everything' : 'a quiet month')),
      node('p', null, m.notes ? fmt(m.notes) + (m.notes === 1 ? ' note' : ' notes') + (m.word ? ' · in ' + m.word.docs + ' of them' : '') : notReached ? 'tap “Keep reading” above' : 'no public notes'), bar);
    ol.append(li);
  });

  const fx = $('yw-finds'); fx.replaceChildren();
  const find = (h, w, p) => { const d = node('div', 'yw-find'); d.append(node('h3', null, h), node('b', null, w), node('p', null, p)); fx.append(d); };
  if (Y.steady) find('Steadiest word', Y.steady.word, 'Showed up in ' + Y.steady.months + ' of 12 months.');
  if (Y.breakout && whole) find('Late bloomer', Y.breakout.word, 'In ' + Y.breakout.early + ' notes from January to June, then ' + Y.breakout.late + ' from July on.');
  if (Y.busiest && src.kind !== 'sample' && whole) find('Busiest month', Y.busiest.name, fmt(Y.busiest.notes) + ' notes.');
  if (Y.quietest && Y.quietest !== Y.busiest && src.kind !== 'sample' && whole) find('Quietest month', Y.quietest.name, fmt(Y.quietest.notes) + (Y.quietest.notes === 1 ? ' note.' : ' notes.'));

  const m = $('yw-method'); m.replaceChildren();
  const p1 = node('p'); p1.append(node('b', null, 'What was read. '));
  if (src.kind === 'notes') { const r = src.meta; p1.append(fmt(Y.notes) + ' public notes by @' + src.handle + ' from ' + src.year + (r.notes.length ? ', dated ' + day(r.oldest) + ' to ' + day(r.newest) : '') + '. ' + (r.partial ? 'The feed stopped answering part-way, so early months may be missing notes. ' : '') + (r.fromArchive ? fmt(r.fromArchive) + ' older notes came from the notes archive kept on this site, because Substack stopped answering part-way. ' : '') + 'Restacks aren’t counted, and a few notes may be missed.'); }
  else p1.append('A fixed sample: up to 35 of Magick Mica’s public notes from each month of ' + src.year + '.');
  const p2 = node('p'); p2.append(node('b', null, 'How a month gets its word. '), 'Common words, links, @mentions and numbers are left out. A month’s word is the one used much more that month than across the whole year, and in at least 2 or 3 of that month’s notes. Each word can only be one month’s word. It’s a playful keepsake of word habits, not a summary of your life.');
  m.append(p1, p2);

  $('yw-link').hidden = src.kind !== 'notes';
  $('yw-status').textContent = ''; $('yw-manual').hidden = true;
  res.hidden = false;
  if (src.kind === 'notes') history.replaceState(null, '', shareUrl());
  res.classList.remove('is-new'); void res.offsetWidth; res.classList.add('is-new');
  res.focus({ preventScroll: true });
  res.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

const shareUrl = () => buildShareUrl(ROUTE, { u: state.src.handle, year: state.src.year !== defaultYear() ? state.src.year : null }, { allow: KEYS });
const say = t => { $('yw-status').textContent = t; };

async function savePNG() {
  const src = state.src; say('Printing your keepsake…');
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const svg = new DOMParser().parseFromString(renderKeepsake(state.Y, { who: src.handle ? '@' + src.handle : src.label }), 'image/svg+xml').documentElement;
    const blob = await svgToPngBlob(svg, { scale: 1, background: '#040509' });
    const r = await saveBlob(blob, safeFilename('my-year-in-words-' + (src.handle || 'sample') + '-' + src.year, 'png'), { title: src.year + ' in words' });
    say(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
async function copyLink() {
  const url = shareUrl(), r = await copyText(url);
  if (r.ok) say('Link copied ✓ It holds only the handle and year.');
  else { say('Copy this link by hand:'); $('yw-manual').textContent = url; $('yw-manual').hidden = false; }
}

try {
  const q = readShareParams(location.search, { allow: KEYS });
  state.year = validYear(q.year) || defaultYear();
  const sel = $('yw-year'), now = new Date().getFullYear();
  for (let y = now; y >= 2022; y--) { const o = node('option', null, String(y)); o.value = y; if (y === state.year) o.selected = true; sel.append(o); }
  box = mountNotesInput($('yw-input'), { id: 'yw', label: 'Whose year are we remembering?', cta: 'Make my year ✦', paste: false,
    sampleLabel: 'Try a sample year', sampleUrl: '../shared/sample-year.json?v=1', year: state.year, onSource: show });
  sel.addEventListener('change', () => { state.year = +sel.value; box.setYear(state.year); });
  $('yw-png').addEventListener('click', savePNG);
  $('yw-link').addEventListener('click', copyLink);
  $('yw-again').addEventListener('click', () => { box.reset(); $('yw-result').hidden = true; history.replaceState(null, '', location.pathname); window.scrollTo({ top: 0 }); box.focus(); });
  if (q.u) box.mapHandle(q.u);
} catch (e) { console.error(e); }

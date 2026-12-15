/* MY VOCABULARY GARDEN · page wiring. Nothing is saved or sent. */
import { mountNotesInput } from '../shared/notes-input.js';
import { showTip, hideTip, bindTipDismiss } from '../shared/tip.js';
import { defaultYear, validYear } from '../word-galaxy/notes-source.js';
import { svgToPngBlob, svgToBlob, saveBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { growGarden, plant, renderGarden, renderGardenCard, describePlant, TOP_CHOICES, TIMES, FLOWERS, FLOWER_NAMES, FLOWER_NOTES, flowerIcon, flowerFor } from './garden.js?v=2';

const $ = id => document.getElementById(id);
const ROUTE = '/wonder-machine/vocabulary-garden/';
const KEYS = ['u', 'top', 'by', 'time', 'year'];
const fmt = n => Number(n || 0).toLocaleString('en-US');
const day = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const isCompact = () => Math.min(window.innerWidth, document.documentElement.clientWidth || 9999) < 640;
const COLORS = { daisy: '#ffa6e1', tulip: '#ff9cc8', sunflower: '#ffd38f', lupine: '#8fe9ff', rosette: '#c4a3e6', starlily: '#9fb4ff' };
const escH = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function renderKey(words) {
  const box = $('vg-key'); if (!box) return;
  const by = Object.fromEntries(FLOWERS.map(k => [k, []]));
  words.forEach(w => by[flowerFor(w.word).kind].push(w.word));
  box.innerHTML = FLOWERS.map(k => `<li class="vg-key__item">${flowerIcon(k, COLORS[k])}<div><b>${FLOWER_NAMES[k]}</b><p>${FLOWER_NOTES[k]}</p>` +
    `<p class="vg-key__words">${by[k].length ? 'In your garden: ' + by[k].slice(0, 6).map(escH).join(', ') + (by[k].length > 6 ? ' and ' + (by[k].length - 6) + ' more' : '') : 'None in this garden.'}</p></div></li>`).join('');
}
const state = { src: null, top: 24, by: 'docs', time: 'night', year: defaultYear(), cur: null };
let box;

function draw(fresh) {
  const src = state.src; if (!src) return;
  const G = growGarden(src.texts, { top: state.top, countBy: state.by, dated: src.dated });
  const res = $('vg-result');
  if (G.words.length < 3) {
    res.hidden = true;
    box.error('Not enough to grow a garden yet', src.kind === 'notes' ? 'This account has very few public notes with words in ' + state.year + '. Try another handle, or paste some writing.' : 'Try pasting a bit more writing.', { paste: src.kind === 'notes' });
    return;
  }
  const compact = isCompact();
  const L = plant(G.words, (src.handle || 'paste') + ':' + G.words[0].word, { compact });
  state.cur = { G, L, compact };
  const unit = src.kind === 'paste' ? 'pieces' : 'notes';
  $('vg-r-who').textContent = src.kind === 'paste' ? 'A garden from your pasted writing' : (src.kind === 'sample' ? 'Sample garden · ' : 'The ' + src.year + ' garden of ') + src.label + (src.handle ? ' · @' + src.handle : '');
  $('vg-r-title').textContent = G.finds.title;
  hideTip($('vg-art'));
  $('vg-art').innerHTML = renderGarden(L, state.time, { title: G.finds.title, rareWord: G.finds.rare && G.finds.rare.word });
  $('vg-art').querySelectorAll('.vg-plant').forEach(g => {
    const show = () => {
      $('vg-art').querySelectorAll('.vg-plant').forEach(x => x.classList.toggle('is-on', x === g));
      const p = L.plants[+g.dataset.i], d = describePlant(p, state.by, unit);
      $('vg-detail').textContent = '❀ ' + d;
      showTip($('vg-art'), g, p.word, d.slice(p.word.length + 2));
    };
    g.addEventListener('focus', show); g.addEventListener('click', show);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
  });

  renderKey(G.words);
  const fx = $('vg-finds'); fx.replaceChildren();
  const find = (h, w, p) => { const d = node('div', 'vg-find'); d.append(node('h3', null, h), node('b', null, w), node('p', null, p)); fx.append(d); };
  const F = G.finds;
  find('Tallest bloom', F.tallest.word, 'In ' + fmt(F.tallest.docs) + ' ' + unit + ', used ' + fmt(F.tallest.uses) + ' times.');
  if (F.rare) find('Rare bloom', F.rare.word, 'The highest-ranked long word (8+ letters) outside your top three. It glows in the garden.');
  if (F.fresh) find('Freshest sprout', F.fresh.word, 'Of your flowers, the one whose notes came latest in the year, on average.');
  find('Garden size', fmt(G.A.count.uniqueWords), 'Different meaningful words in ' + fmt(G.A.count.docs) + ' ' + unit + '. ' + L.plants.length + ' are planted here.');

  const m = $('vg-method'); m.replaceChildren();
  const p1 = node('p'); p1.append(node('b', null, 'What was read. '));
  if (src.kind === 'notes') { const r = src.meta; p1.append(fmt(r.notes.length) + ' public notes by @' + src.handle + ' from ' + src.year + (r.notes.length ? ', dated ' + day(r.oldest) + ' to ' + day(r.newest) : '') + '. ' + (r.partial ? 'The feed stopped answering part-way, so older notes may be missing. ' : '') + (r.fromArchive ? fmt(r.fromArchive) + ' of them came from the notes archive kept on this site, so only the newest notes were asked of Substack. ' : '') + 'Restacks aren’t counted, and a few notes may be missed.'); }
  else if (src.kind === 'sample') p1.append('A fixed sample of ' + fmt(src.meta.sampleSize) + ' of Magick Mica’s public notes from ' + src.year + ', spread across the year.');
  else p1.append(fmt(src.meta.pieces) + ' pieces of pasted writing, split at blank lines. They stayed in your browser.');
  const p2 = node('p'); p2.append(node('b', null, 'How it grows. '), 'Common words, links, @mentions and numbers are left out. The top-ranked words grow in the back bed; height follows ' + (state.by === 'docs' ? 'how many ' + unit + ' use the word' : 'total uses') + '. The flower kind and color come from the word’s spelling, so a word always grows the same flower.');
  m.append(p1, p2);

  $('vg-link').hidden = src.kind !== 'notes';
  $('vg-status').textContent = ''; $('vg-manual').hidden = true;
  res.hidden = false;
  if (src.kind === 'notes') history.replaceState(null, '', shareUrl());
  if (fresh) {
    res.classList.remove('is-new'); void res.offsetWidth; res.classList.add('is-new');
    $('vg-detail').textContent = 'Tap or tab to a flower to read it.';
    res.focus({ preventScroll: true });
    res.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}

function shareUrl() {
  return buildShareUrl(ROUTE, { u: state.src.handle, top: state.top !== 24 ? state.top : null, by: state.by !== 'docs' ? state.by : null,
    time: state.time !== 'night' ? state.time : null, year: state.year !== defaultYear() ? state.year : null }, { allow: KEYS });
}
const say = t => { $('vg-status').textContent = t; };
const toEl = s => new DOMParser().parseFromString(s, 'image/svg+xml').documentElement;
const fileBase = () => 'my-vocabulary-garden-' + (state.src.handle || 'writing');

async function savePNG() {
  const { G, L } = state.cur, src = state.src;
  say('Drawing your picture…');
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const big = plant(G.words, (src.handle || 'paste') + ':' + G.words[0].word, { compact: false });
    const line = (src.handle ? '@' + src.handle + ' · ' : '') + fmt(G.A.count.docs) + (src.kind === 'paste' ? ' pieces of writing' : ' notes · ' + src.year);
    const svg = renderGardenCard(L.compact ? big : L, state.time, { title: G.finds.title, line, rareWord: G.finds.rare && G.finds.rare.word, top: G.words.map(w => w.word) });
    const blob = await svgToPngBlob(toEl(svg), { scale: 1, background: '#0b0f24' });
    const r = await saveBlob(blob, safeFilename(fileBase(), 'png'), { title: G.finds.title });
    say(r.ok ? 'Saved ✓' : 'Not saved.');
  } catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
async function saveSVG() {
  try { const r = await saveBlob(svgToBlob($('vg-art').querySelector('svg')), safeFilename(fileBase(), 'svg'), { preferShare: false }); say(r.ok ? 'Saved ✓' : 'Not saved.'); }
  catch (e) { say(EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed); }
}
async function copyLink() {
  const url = shareUrl(), r = await copyText(url);
  if (r.ok) say('Link copied ✓ It holds only the handle and your settings.');
  else { say('Copy this link by hand:'); $('vg-manual').textContent = url; $('vg-manual').hidden = false; }
}

try {
  const q = readShareParams(location.search, { allow: KEYS });
  state.year = validYear(q.year) || defaultYear();
  if (TOP_CHOICES.includes(+q.top)) state.top = +q.top; else if (isCompact()) state.top = 15;
  if (q.by === 'uses') state.by = 'uses';
  if (TIMES[q.time]) state.time = q.time;
  document.querySelectorAll('#vg-custom input').forEach(i => { i.checked = String(state[i.name]) === i.value; });
  box = mountNotesInput($('vg-input'), { id: 'vg', label: 'Whose garden are we growing?', cta: 'Grow my garden ❀', pasteCta: 'Grow from this writing ❀',
    sampleLabel: 'Try a sample garden', sampleUrl: '../shared/sample-year.json?v=1', year: state.year,
    onSource: src => { state.src = src; draw(true); } });
  bindTipDismiss($('vg-art'), '.vg-plant');
  $('vg-custom').addEventListener('change', e => { const i = e.target; if (!i.name) return; state[i.name] = i.name === 'top' ? +i.value : i.value; draw(false); });
  $('vg-png').addEventListener('click', savePNG);
  $('vg-svg').addEventListener('click', saveSVG);
  $('vg-link').addEventListener('click', copyLink);
  $('vg-again').addEventListener('click', () => { box.reset(); $('vg-result').hidden = true; history.replaceState(null, '', location.pathname); window.scrollTo({ top: 0 }); box.focus(); });
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (state.cur && isCompact() !== state.cur.compact) draw(false); }, 250); });
  if (q.u) box.mapHandle(q.u);
} catch (e) { console.error(e); }

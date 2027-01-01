/* ============================================================
   MY ARTICLES RECAP · PAGE                 articles-recap/app.js
   ============================================================ */
import { parseHandle } from '../shared/handle.js';
import { FETCH_MESSAGES } from '../shared/fetch-guard.js';
import { saveBlob, canvasToPngBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { readArticles, defaultYear, validYear } from './articles-source.js?v=6';
import { analyze, titleIdeas, fmtHours, MONTHS, MONTHS_LONG, DAYS, BOOKS, READ_WPM } from './recap.js';
import { drawCard, drawAwardsStrip, fontsReady } from './card.js?v=6';

const $ = (id) => document.getElementById(id);
function node(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
const num = (n) => Math.round(n).toLocaleString('en-US');
const plural = (n, one, many) => num(n) + ' ' + (n === 1 ? one : many || one + 's');
const ROUTE = '/wonder-machine/articles-recap/';
const SHARE_KEYS = ['u', 'y', 'c'];

const state = { ctl: null, data: null, who: null, year: defaultYear(), theme: 'aurora', ideaSeed: 0, sample: false };

/* ---------- year chips ---------- */
function drawYears() {
  const box = $('ar-year-chips'); box.replaceChildren();
  const now = new Date().getFullYear();
  [now, now - 1].forEach((y) => {
    const l = node('label', 'ar-chip'); const i = node('input'); i.type = 'radio'; i.name = 'year'; i.value = y; i.checked = y === state.year;
    i.addEventListener('change', () => { state.year = y; });
    l.append(i, document.createTextNode(String(y))); box.append(l);
  });
}

/* ---------- status ---------- */
function showLoading(text) {
  const box = $('ar-status');
  let wrap = box.querySelector('.wm-loading');
  if (!wrap) {
    box.replaceChildren();
    wrap = node('div', 'wm-loading wm-loading--indeterminate'); wrap.setAttribute('role', 'status');
    const t = node('p', 'wm-loading__text'); const bar = node('div', 'wm-loading__bar'); bar.append(node('i'));
    const cancel = node('button', 'wm-btn wm-btn--ghost wm-btn--small', 'Cancel'); cancel.type = 'button';
    cancel.addEventListener('click', () => state.ctl && state.ctl.abort());
    const row = node('div', 'wm-inline'); row.append(cancel);
    wrap.append(t, bar, row); box.append(wrap);
  }
  wrap.querySelector('.wm-loading__text').textContent = text;
}
function showError(title, text, retry) {
  const box = $('ar-status'); box.replaceChildren();
  const wrap = node('div', 'wm-error'); wrap.setAttribute('role', 'alert');
  wrap.append(node('p', 'wm-error__title', title), node('p', 'wm-error__text', text));
  const row = node('div', 'wm-inline');
  if (retry) { const b = node('button', 'wm-btn wm-btn--small', 'Try again'); b.type = 'button'; b.onclick = retry; row.append(b); }
  const s = node('button', 'wm-btn wm-btn--ghost wm-btn--small', 'See a sample recap'); s.type = 'button'; s.onclick = runSample; row.append(s);
  wrap.append(row); box.append(wrap);
}
function showNote(text, action) {
  const box = $('ar-status'); box.replaceChildren();
  if (!text) return;
  const p = node('p', 'wm-privacy ar-note'); p.append(node('span', null, text)); box.append(p);
  if (action) {
    const b = node('button', 'wm-btn wm-btn--ghost wm-btn--small', action.label); b.type = 'button'; b.onclick = action.run;
    const row = node('div', 'wm-inline'); row.append(b); box.append(row);
  }
}
function fieldError(msg) {
  $('ar-field').classList.toggle('wm-field--error', !!msg);
  $('ar-hint').textContent = msg || 'Your @handle, a profile link, or your newsletter\'s address like name.substack.com.';
}

/* ---------- running ---------- */
async function run(input, { fresh = false } = {}) {
  const parsed = parseHandle(input);
  if (!parsed.ok) {
    fieldError(parsed.error === 'custom-domain' ? 'Custom domains can’t be read directly. Try your @handle or your name.substack.com address.' : parsed.message);
    $('ar-handle').focus(); return;
  }
  fieldError('');
  if (state.ctl) state.ctl.abort();
  const ctl = state.ctl = new AbortController();
  const year = state.year;
  $('ar-go').disabled = true;
  showLoading('Opening the archive…');
  try {
    const r = await readArticles(parsed, {
      year, signal: ctl.signal, fresh,
      onProgress: ({ posts, newsletter, index, of, sitemap, waiting }) => showLoading('Reading ' + newsletter + (of > 1 ? ' (' + (index + 1) + ' of ' + of + ')' : '') + '… ' + plural(posts, 'post') + ' from ' + year + ' so far' +
        (waiting ? '\nSubstack asked the machine to slow down, so it’s waiting a few seconds…' : '') +
        (sitemap ? '\nSubstack’s list stopped early, so the rest are read from its sitemap, several at a time: ' + sitemap.done + ' of ' + sitemap.of : ''))
    });
    if (ctl !== state.ctl) return;
    state.sample = false;
    const note = r.partial ? 'Substack stopped answering partway, so this recap may be missing some older posts.'
      : r.savedAt ? 'Opened from this device’s memory of your last recap, read ' + savedWhen(r.savedAt) + '.' : '';
    const action = r.savedAt && !r.partial ? { label: 'Read it again from Substack', run: () => run(input, { fresh: true }) } : null;
    if (!r.posts.length) {
      showError('No posts from ' + year + ' yet', 'We found ' + r.publications.map(p => p.name).join(' and ') + ' but no public posts dated ' + year + '. Try the other year.', null);
      return;
    }
    show(r.profile, r.publications, r.posts, year, note, action);
    setUrl({ u: parsed.value, y: year });
  } catch (e) {
    if (e && e.kind === 'cancelled') { showError('Stopped', FETCH_MESSAGES.cancelled); return; }
    if (e && (e.kind === 'not-found' || e.kind === 'no-newsletter')) {
      showError(e.kind === 'no-newsletter' ? 'No newsletter found' : 'We couldn’t find that writer',
        e.kind === 'no-newsletter' ? 'That profile doesn’t list a newsletter of its own. Try the newsletter’s address, like name.substack.com.' : 'Check the handle: it’s the part after the @ on a Substack profile. Or type your newsletter’s address, like name.substack.com.');
      fieldError('We couldn’t find “' + input.trim() + '”.'); return;
    }
    const msg = e && FETCH_MESSAGES[e.kind] || 'Something unexpected happened. Please try again in a minute.';
    showError(e && e.kind === 'rate-limited' ? 'The machine is very busy' : 'The signal is fuzzy right now', msg + (e && e.status ? ' (Substack said ' + e.status + '.)' : ''), () => run(input));
    if (window.console) console.warn('Articles Recap:', e);
  } finally { if (ctl === state.ctl) $('ar-go').disabled = false; }
}

async function runSample() {
  showLoading('Opening the sample archive…');
  try {
    const s = await (await fetch('sample-articles.json')).json();
    state.sample = true;
    show(s.profile, [{ name: 'MagickMica TV' }, { name: 'MagickMica Art' }], s.posts, s.year, 'This is a sample: Magick Mica’s own two newsletters in ' + s.year + '. Type your handle above to make yours.');
  } catch (e) { showError('The sample didn’t load', 'Please try again in a minute.', runSample); }
}

/* ---------- drawing the result ---------- */
function savedWhen(at) {
  const mins = Math.round((Date.now() - at) / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return mins + ' minutes ago';
  return new Date(at).toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
}
function show(profile, pubs, posts, year, note, action) {
  const data = analyze(posts, year);
  const order = pubs.map(p => p.name);
  data.newsletters.sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99);
  state.data = data; state.who = { profile, pubs }; state.ideaSeed = 0;
  showNote(note, action);
  const name = profile.name || profile.handle;
  $('ar-r-who').textContent = (profile.handle ? '@' + profile.handle + ' · ' : '') + (data.newsletters.join(' + ') || pubs.map(p => p.name).join(' + '));
  $('ar-r-title').textContent = name + '’s ' + year + ' in articles';
  const range = data.first && data.last ? 'From “' + data.first.title + '” on ' + longDate(data.first.date) + ' to “' + data.last.title + '” on ' + longDate(data.last.date) + '.' : '';
  $('ar-r-sub').textContent = range;

  drawStats(data); drawTrophy(data); drawCalendar(data); drawAwards(data); drawDNA(data); drawMethod(data, pubs);
  redrawCard();
  $('ar-result').hidden = false;
  $('ar-result').focus({ preventScroll: true });
  $('ar-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
const longDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

async function redrawCard() {
  if (!state.data) return;
  await fontsReady();
  const p = state.who.profile;
  drawCard($('ar-card'), state.data, { theme: state.theme, name: p.name || p.handle, handle: p.handle, retro: document.body.classList.contains('retro') });
  const d = state.data;
  $('ar-card').setAttribute('aria-label', 'Recap card: ' + plural(d.count, 'post') + ', ' + num(d.words) + ' words, ' + fmtHours(d.readMinutes) + ' of reading in ' + d.year + '.');
}

function drawStats(d) {
  const box = $('ar-stats'); box.replaceChildren();
  const add = (v, l, hint) => { const w = node('div', 'ar-stat'); w.append(node('dt', null, l), node('dd', null, v)); if (hint) w.append(node('p', 'ar-stat__hint', hint)); box.append(w); };
  add(num(d.count), d.count === 1 ? 'post' : 'posts', d.paid ? num(d.free) + ' free · ' + num(d.paid) + ' for paid subscribers' : d.podcasts ? plural(d.podcasts, 'podcast episode') + ' among them' : null);
  add(num(d.words), 'words written', d.avgWords ? 'about ' + num(d.avgWords) + ' a post' : null);
  add(num(d.likes), 'likes', d.comments ? plural(d.comments, 'comment') : null);
  add(String(d.activeMonths) + '/12', 'months with a post', d.streak.weeks > 1 ? 'longest streak: ' + d.streak.weeks + ' weeks in a row' : null);
}

function drawTrophy(d) {
  const t = d.trophy, mins = d.readMinutes;
  $('ar-trophy-lead').textContent = d.words === 0
    ? 'Substack didn’t list word counts for these posts (pictures, audio or video), so there’s no reading time to measure.'
    : 'A reader would need ' + fmtHours(mins).replace(' h', ' hours').replace(' min', ' minutes') + ' to read your whole ' + d.year + ' at ' + READ_WPM + ' words a minute. ' +
      (t.whole ? (t.times >= 1.95 ? 'That’s ' + (Math.round(t.times * 10) / 10) + ' times the length of ' + t.book.title + '.' : 'You wrote more words than ' + t.book.title + '.') : 'That’s ' + Math.max(1, Math.round(t.times * 100)) + '% of ' + t.book.title + '.');
  const ul = $('ar-shelf'); ul.replaceChildren();
  const shelf = BOOKS.filter(b => b.title !== 'The Tale of Peter Rabbit');
  const maxW = Math.max(d.words, ...shelf.slice(0, 5).map(b => b.words));
  const rows = shelf.filter(b => b.words <= maxW * 1.6).slice(0, 5).map(b => ({ label: b.emoji + ' ' + b.title, words: b.words, you: false }));
  rows.push({ label: '✦ Your ' + d.year, words: d.words, you: true });
  rows.sort((a, b) => a.words - b.words);
  const top = Math.max(...rows.map(r => r.words), 1);
  rows.forEach(r => {
    const li = node('li', 'ar-book' + (r.you ? ' ar-book--you' : ''));
    const bar = node('span', 'ar-book__bar'); bar.style.setProperty('--w', Math.max(2, r.words / top * 100) + '%');
    li.append(node('span', 'ar-book__label', r.label), bar, node('span', 'ar-book__n', num(r.words) + ' words'));
    ul.append(li);
  });
}

function drawCalendar(d) {
  const best = d.months[d.busiestMonth];
  const bits = [plural(d.calendar.days, 'day') + ' with a post'];
  if (d.streak.weeks > 1) bits.push('a ' + d.streak.weeks + '-week posting streak');
  if (d.count) bits.push('busiest in ' + MONTHS_LONG[d.busiestMonth] + ' (' + plural(best.posts, 'post') + ')');
  if (d.count > 2) bits.push('you post most on ' + DAYS[d.favDay] + 's');
  $('ar-cal-lead').textContent = bits.join(', ').replace(/^./, c => c.toUpperCase()) + '.';
  const box = $('ar-cal'); box.replaceChildren();
  const byKey = new Map(); d.calendar.weeks.forEach(col => col.forEach(c => c.inYear && byKey.set(c.key, c.n)));
  const titles = new Map(); d.posts.forEach(p => { const dt = new Date(p.date); const k = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); titles.set(k, (titles.get(k) ? titles.get(k) + ' · ' : '') + p.title); });
  for (let m = 0; m < 12; m++) {
    const card = node('div', 'ar-month');
    card.append(node('p', 'ar-month__name', MONTHS_LONG[m]));
    const grid = node('div', 'ar-month__grid');
    const first = new Date(d.year, m, 1).getDay(), len = new Date(d.year, m + 1, 0).getDate();
    for (let i = 0; i < first; i++) grid.append(node('span', 'ar-day ar-day--pad'));
    for (let day = 1; day <= len; day++) {
      const k = d.year + '-' + String(m + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      const n = byKey.get(k) || 0;
      const c = node('span', 'ar-day l' + Math.min(n, 2));
      if (n) { c.title = MONTHS[m] + ' ' + day + ': ' + titles.get(k); }
      grid.append(c);
    }
    card.append(grid);
    card.append(node('p', 'ar-month__n', d.months[m].posts ? plural(d.months[m].posts, 'post') : '·'));
    card.setAttribute('aria-label', MONTHS_LONG[m] + ': ' + plural(d.months[m].posts, 'post'));
    card.setAttribute('role', 'img');
    box.append(card);
  }
  // words per month
  const bars = $('ar-bars'); bars.replaceChildren();
  const maxW = Math.max(1, ...d.months.map(m => m.words));
  bars.setAttribute('aria-label', 'Words per month: ' + d.months.map((m, i) => MONTHS[i] + ' ' + num(m.words)).join(', '));
  bars.append(node('p', 'ar-h4', 'Words per month'));
  const row = node('div', 'ar-bars__row');
  d.months.forEach((m, i) => {
    const col = node('div', 'ar-bar');
    const b = node('i'); b.style.setProperty('--h', (m.words ? Math.max(4, m.words / maxW * 100) : 1) + '%');
    col.append(node('span', 'ar-bar__n', m.words ? (m.words >= 1000 ? (Math.round(m.words / 100) / 10) + 'k' : String(m.words)) : ''), b, node('span', 'ar-bar__m', MONTHS[i]));
    row.append(col);
  });
  bars.append(row);
}

function drawAwards(d) {
  const box = $('ar-awards'); box.replaceChildren();
  $('ar-aw-save').hidden = $('ar-aw-png-top').hidden = !d.awards.length; $('ar-aw-status').textContent = '';
  if (!d.awards.length) { box.append(node('p', 'ar-block__lead', 'No likes, comments or word counts were listed for these posts yet, so the trophies are still in their boxes.')); return; }
  d.awards.forEach(a => {
    const card = node('article', 'ar-award ar-award--' + a.key);
    card.append(node('p', 'ar-award__label', a.emoji + ' ' + a.label));
    const h = node('h4', 'ar-award__title');
    if (a.post.url) { const link = node('a', null, a.post.title); link.href = a.post.url; link.target = '_blank'; link.rel = 'noopener'; h.append(link); } else h.textContent = a.post.title;
    card.append(h);
    card.append(node('p', 'ar-award__value', num(a.value) + ' ' + a.unit));
    card.append(node('p', 'ar-award__date', new Date(a.post.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + (d.newsletters.length > 1 && a.post.newsletter ? ' · ' + a.post.newsletter : '')));
    box.append(card);
  });
}

function drawDNA(d) {
  const x = d.dna;
  $('ar-style').textContent = x.styleInfo.emoji + ' ' + x.styleInfo.name;
  $('ar-style-blurb').textContent = x.styleInfo.blurb;
  const traits = [
    ['Average title', (Math.round(x.avgWords * 10) / 10) + ' words', Math.min(1, x.avgWords / 14)],
    ['Ask a question', pct(x.questions), x.questions],
    ['Use a number', pct(x.numbers), x.numbers],
    ['Have a colon or dash', pct(x.split), x.split],
    ['Are ALL CAPS', pct(x.caps), x.caps],
    ['Say “you”', pct(x.you), x.you],
    ['Say “I” or “my”', pct(x.me), x.me]
  ];
  const ul = $('ar-traits'); ul.replaceChildren();
  traits.forEach(([k, v, f]) => {
    const li = node('li', 'ar-trait');
    const bar = node('span', 'ar-trait__bar'); bar.style.setProperty('--w', Math.max(1, f * 100) + '%');
    li.append(node('span', 'ar-trait__k', k), node('span', 'ar-trait__v', v), bar); ul.append(li);
  });
  const words = $('ar-words'); words.replaceChildren();
  if (!x.topWords.length) words.append(node('li', 'ar-word ar-word--none', 'Not enough titles yet'));
  x.topWords.forEach((w, i) => { const li = node('li', 'ar-word' + (i < 3 ? ' ar-word--top' : ''), w.word); li.append(node('small', null, '×' + w.count)); words.append(li); });
  drawIdeas();
}
const pct = (f) => Math.round(f * 100) + '%';

function drawIdeas() {
  const d = state.data, who = state.who.profile.handle || 'sample';
  const ideas = titleIdeas(d.dna, who + d.year + ':' + state.ideaSeed);
  const ol = $('ar-ideas'); ol.replaceChildren();
  ideas.forEach(t => {
    const li = node('li');
    const b = node('button', 'ar-idea', t); b.type = 'button'; b.title = 'Copy this title';
    b.addEventListener('click', async () => { const r = await copyText(t); $('ar-idea-status').textContent = r.ok ? 'Copied “' + t + '”' : 'Select the title to copy it.'; });
    li.append(b); ol.append(li);
  });
}

function drawMethod(d, pubs) {
  const box = $('ar-method'); box.replaceChildren();
  const p = (t) => box.append(node('p', null, t));
  p(state.sample ? 'This sample uses the public post details of Magick Mica’s own newsletters, saved with this page.'
    : 'Read from the public post list of ' + pubs.map(x => x.name).join(' and ') + ': ' + plural(d.count, 'post') + ' dated ' + d.year + '. Discussion threads are left out; podcast episodes count as posts. In a newsletter with several writers, only posts with your byline count.');
  p('Word counts, likes, comments and restacks are the numbers Substack shows in that list today. Paid posts count too, because their titles and dates are public; nothing behind the paywall is read.');
  p('Days and weekdays use the time zone of the device you’re on. Reading time assumes ' + READ_WPM + ' words a minute. Book lengths are rounded counts of public-domain editions.');
  p('Headline DNA looks only at your titles and subtitles. The style name comes from whichever habit stands out most (questions, numbers, colons, capitals, “you”, “I”, very short or very long titles). Title ideas are mixed from your most-used title words and some templates, just for fun.');
}

/* ---------- export & share ---------- */
function setUrl(params) {
  const url = buildShareUrl(location.pathname, { ...params, c: state.theme !== 'aurora' ? state.theme : null }, { allow: SHARE_KEYS });
  history.replaceState(null, '', url);
}
async function savePng() {
  const st = $('ar-export-status');
  try {
    await redrawCard();
    const blob = await canvasToPngBlob($('ar-card'));
    const who = state.who.profile.handle || 'recap';
    const r = await saveBlob(blob, safeFilename('articles-recap-' + who + '-' + state.data.year, 'png'), { title: 'My ' + state.data.year + ' in articles' });
    st.textContent = r.ok ? (r.method === 'share' ? 'Shared ✓' : 'Saved ✓') : '';
  } catch (e) { st.textContent = EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed; }
}
async function saveAwards() {
  const st = $('ar-aw-status');
  try {
    await fontsReady();
    const p = state.who.profile, c = document.createElement('canvas');
    drawAwardsStrip(c, state.data, { name: p.name || p.handle, handle: p.handle, retro: document.body.classList.contains('retro') });
    const blob = await canvasToPngBlob(c);
    const r = await saveBlob(blob, safeFilename('articles-awards-' + (p.handle || 'recap') + '-' + state.data.year, 'png'), { title: 'My ' + state.data.year + ' article awards' });
    st.textContent = r.ok ? (r.method === 'share' ? 'Shared ✓' : 'Saved to your downloads ✓') : '';
  } catch (e) { st.textContent = EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed; }
}
async function copyLink() {
  const st = $('ar-export-status');
  const u = state.sample ? buildShareUrl(ROUTE, {}, { allow: [] }) : location.href;
  const r = await copyText(u);
  if (r.ok) { st.textContent = 'Link copied ✓'; $('ar-manual').hidden = true; }
  else { $('ar-manual').hidden = false; $('ar-manual-in').value = u; $('ar-manual-in').select(); st.textContent = ''; }
}

/* ---------- wiring ---------- */
function init() {
  const params = readShareParams(location.search, { allow: SHARE_KEYS });
  const y = validYear(params.y); if (y) state.year = y;
  if (params.c && ['aurora', 'sunset', 'mint', 'moonlit', 'nebula', 'starfall', 'crystal'].includes(params.c)) { state.theme = params.c; document.querySelector('input[name="theme"][value="' + params.c + '"]').checked = true; }
  drawYears();
  $('ar-form').addEventListener('submit', (e) => { e.preventDefault(); run($('ar-handle').value); });
  $('ar-sample').addEventListener('click', runSample);
  $('ar-png').addEventListener('click', savePng);
  $('ar-aw-png').addEventListener('click', saveAwards);
  $('ar-aw-png-top').addEventListener('click', saveAwards);
  $('ar-link').addEventListener('click', copyLink);
  $('ar-again').addEventListener('click', () => { $('ar-result').hidden = true; showNote(''); history.replaceState(null, '', ROUTE); $('ar-handle').value = ''; $('ar-handle').focus(); window.scrollTo({ top: 0 }); });
  $('ar-shuffle').addEventListener('click', () => { state.ideaSeed++; drawIdeas(); $('ar-idea-status').textContent = ''; });
  document.querySelectorAll('input[name="theme"]').forEach(i => i.addEventListener('change', () => {
    state.theme = i.value; redrawCard();
    if (!state.sample && new URLSearchParams(location.search).get('u')) setUrl({ u: new URLSearchParams(location.search).get('u'), y: state.data.year });
  }));
  // the header's Cosmic / Retro switch (shared/look.js) also restyles the card
  new MutationObserver(() => redrawCard()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  if (params.u) { $('ar-handle').value = params.u; run(params.u); }
  else if (/[?&]sample\b/.test(location.search)) runSample();
}
init();

/* MY IMAGINATION PARK · page wiring. Nothing is saved or sent. */
import { QUESTIONS, buildPark, renderMap, renderCard, validAnswers, randomAnswers, cleanName } from './park.js';
import { svgToPngBlob, svgToBlob, saveBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';

const $ = id => document.getElementById(id);
const KEYS = ['name', ...QUESTIONS.map(q => q.id)];
let park = null;

function buildForm() {
  const box = $('ip-questions');
  QUESTIONS.forEach((q, n) => {
    const fs = document.createElement('fieldset'); fs.className = 'ip-q';
    const lg = document.createElement('legend'); const sm = document.createElement('small'); sm.textContent = 'Question ' + (n + 1);
    lg.append(sm, q.q);
    const opts = document.createElement('div'); opts.className = 'ip-opts';
    q.options.forEach(o => {
      const l = document.createElement('label'); l.className = 'ip-chip';
      const i = document.createElement('input'); i.type = 'radio'; i.name = q.id; i.value = o.id;
      const s = document.createElement('span'); s.textContent = o.label;
      l.append(i, s); opts.append(l);
    });
    fs.append(lg, opts); box.append(fs);
  });
}
function readForm() {
  const f = $('ip-form');
  return Object.fromEntries(QUESTIONS.map(q => [q.id, (f.querySelector(`input[name="${q.id}"]:checked`) || {}).value]));
}
function fillForm(a, name) {
  QUESTIONS.forEach(q => { const i = $('ip-form').querySelector(`input[name="${q.id}"][value="${a[q.id]}"]`); if (i) i.checked = true; });
  if (name != null) $('ip-owner').value = name;
}

function open(answers, name, { scroll = true } = {}) {
  park = buildPark(answers, name);
  $('ip-park-name').textContent = park.name;
  $('ip-motto').textContent = park.motto;
  $('ip-map').innerHTML = renderMap(park); // built from fixed word lists; the name is escaped
  const facts = $('ip-facts'); facts.replaceChildren();
  [park.hours, park.ticket, 'Official snack: ' + park.snack].forEach(t => { const li = document.createElement('li'); li.textContent = t; facts.append(li); });
  const rides = $('ip-rides'); rides.replaceChildren();
  park.attractions.forEach(a => {
    const li = document.createElement('li'); li.style.setProperty('--a', a.accent);
    const b = document.createElement('b'); b.textContent = a.name; const s = document.createElement('span'); s.textContent = a.blurb;
    li.append(b, s); rides.append(li);
  });
  const res = $('ip-result'); res.hidden = false;
  res.classList.remove('is-new'); void res.offsetWidth; res.classList.add('is-new');
  $('ip-status').textContent = ''; $('ip-manual').hidden = true;
  if (scroll) { res.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); res.focus({ preventScroll: true }); }
}

function toSvgEl(str) { return new DOMParser().parseFromString(str, 'image/svg+xml').documentElement; }

async function save(kind) {
  if (!park) return;
  const st = $('ip-status');
  st.textContent = kind === 'png' ? 'Printing your poster…' : 'Folding up your map…';
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const blob = kind === 'png' ? await svgToPngBlob(toSvgEl(renderCard(park)), { scale: 1, background: '#040509' })
      : svgToBlob(toSvgEl(renderMap(park)));
    const r = await saveBlob(blob, safeFilename(park.name, kind), { title: park.name });
    st.textContent = r.ok ? 'Saved ✓' : 'Not saved.';
  } catch (e) { st.textContent = EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed; }
}

async function copyLink() {
  const url = buildShareUrl(location.pathname, { name: park.owner, ...park.answers }, { allow: KEYS });
  const r = await copyText(url);
  if (r.ok) { $('ip-status').textContent = 'Link copied ✓'; return; }
  $('ip-status').textContent = 'Copy this link by hand:'; const m = $('ip-manual'); m.textContent = url; m.hidden = false;
}

try {
  buildForm();
  $('ip-form').addEventListener('submit', e => {
    e.preventDefault();
    const a = readForm();
    if (!validAnswers(a)) {
      const missing = QUESTIONS.filter(q => !a[q.id]).length;
      $('ip-error').textContent = `Pick an answer for ${missing === 1 ? 'the last question' : 'all ' + missing + ' remaining questions'} first.`;
      const first = QUESTIONS.find(q => !a[q.id]); $('ip-form').querySelector(`input[name="${first.id}"]`).focus();
      return;
    }
    $('ip-error').textContent = '';
    open(a, $('ip-owner').value);
  });
  $('ip-surprise').addEventListener('click', () => {
    const a = randomAnswers(Date.now()); fillForm(a); $('ip-error').textContent = ''; open(a, $('ip-owner').value);
  });
  $('ip-png').addEventListener('click', () => save('png'));
  $('ip-svg').addEventListener('click', () => save('svg'));
  $('ip-link').addEventListener('click', copyLink);
  $('ip-again').addEventListener('click', () => { $('ip-form').scrollIntoView(); $('ip-form').querySelector('input[type=radio]').focus({ preventScroll: true }); });
  // A shared link carries only the six answers and the name.
  const p = readShareParams(location.search, { allow: KEYS });
  if (validAnswers(p)) { const n = cleanName(p.name || ''); fillForm(p, n); open(p, n, { scroll: false }); }
} catch (e) { console.error(e); }

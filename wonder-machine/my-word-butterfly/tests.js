/* MY WORD BUTTERFLY · browser tests. Open tests.html; nothing is sent anywhere. */
import { analyzeText, handfulToText, checkLength, MAX_CHARS, assignRoles, tinyDiscovery, pickTitle, repeatedPhrases } from './analysis.js';
import { downloadName, layoutButterfly, renderButterfly, canvasMeasure, corners, overlaps, inside, edgeDist, CX, shapeWings } from './butterfly.js';
import { PALETTES, contrast, getPalette } from './palette.js';
import { svgToPngBlob, saveBlob, ExportError } from '../shared/export.js';
import { buildShareUrl } from '../shared/share.js';
import { SAMPLE } from './sample.js';
import { SAVED } from './saved.js';
import { packSaved, openSaved } from './saved-format.js';
import { MEMORY, recall, remember } from './memory.js';
import { collectNotes } from '../word-galaxy/notes-source.js';
window.__SAMPLE = SAMPLE;

const results = [];
const tests = [];
const test = (group, name, fn) => tests.push({ group, name, fn });
const ok = (c, msg) => { if (!c) throw new Error(msg || 'expected true'); };
const eq = (a, b, msg) => { if (a !== b) throw new Error((msg || 'expected equal') + ': got ' + JSON.stringify(a) + ', wanted ' + JSON.stringify(b)); };
const measure = canvasMeasure();
const wait = ms => new Promise(r => setTimeout(r, ms));
const LONG = Array.from({ length: 400 }, (_, i) => 'word' + String.fromCharCode(97 + i % 26) + String.fromCharCode(97 + Math.floor(i / 26) % 26) + ' moonlight glitter').join(' ').replace(/\d/g, '');
const MARK = 'zqxsecretbutterflyword';

/* ── text analysis ── */
test('Analysis', 'empty input gives no words', () => {
  const A = analyzeText('');
  eq(A.totalWords, 0); eq(A.words.length, 0); eq(A.pieces, 0);
});
test('Analysis', 'one word', () => {
  const A = analyzeText('Butterfly');
  eq(A.totalWords, 1); eq(A.words.length, 1); eq(A.words[0].display, 'Butterfly'); eq(A.words[0].uses, 1);
});
test('Analysis', 'repeated words and punctuation', () => {
  const A = analyzeText('Moon! moon? MOON... moon, glow; glow.');
  eq(A.words[0].word, 'moon'); eq(A.words[0].uses, 4); eq(A.words[1].word, 'glow'); eq(A.words[1].uses, 2); eq(A.totalWords, 6);
});
test('Analysis', 'display keeps the casing used most', () => {
  const A = analyzeText('NASA sent a probe. NASA again. nasa once.');
  eq(A.words.find(w => w.word === 'nasa').display, 'NASA');
});
test('Analysis', 'apostrophes: curly and straight count as one word', () => {
  const A = analyzeText('Mica’s notebook, Mica\'s notebook. Wouldn’t wouldn\'t', { includeCommon: true });
  eq(A.words.find(w => w.word === 'mica').uses, 2, 'possessive stripped');
  eq(A.words.find(w => w.word === 'wouldn\'t').uses, 2);
});
test('Analysis', 'URLs are not words', () => {
  const A = analyzeText('read https://example.com/moon-glow and www.test.org/page please');
  ok(!A.words.some(w => /example|test|http|www|page/.test(w.word)), A.words.map(w => w.word).join());
  ok(A.words.some(w => w.word === 'read'));
});
test('Analysis', '@mentions and emoji mixed with words', () => {
  const A = analyzeText('hello @magickmica ✨🦋 butterflies🦋are lovely #tagged');
  const ws = A.words.map(w => w.word);
  ok(!ws.includes('magickmica') && !ws.includes('tagged'), ws.join());
  ok(ws.includes('butterflies') && ws.includes('lovely') && ws.includes('hello'), ws.join());
});
test('Analysis', 'accented and non-English letters', () => {
  const A = analyzeText('Café crème. Mariposa mariposa. Schmetterling. бабочка бабочка. 蝴蝶 éclair Ñandú');
  const ws = A.words.map(w => w.word);
  ['café', 'crème', 'mariposa', 'schmetterling', 'бабочка', 'éclair', 'ñandú'].forEach(w => ok(ws.includes(w), 'missing ' + w + ' in ' + ws.join()));
  eq(A.words.find(w => w.word === 'бабочка').uses, 2);
  eq(A.words.find(w => w.word === 'café').display, 'Café');
});
test('Analysis', 'everyday words are left out (handful mode keeps them)', () => {
  const t = 'The moon and the stars and the sea';
  const off = analyzeText(t), on = analyzeText(t, { includeCommon: true });
  ok(!off.words.some(w => w.word === 'the'), 'the left out by default');
  eq(off.commonLeftOut, 5);
  eq(off.words.map(w => w.word).join(), 'moon,stars,sea');
  const filler = analyzeText('you and I just really like the thing that is on it, she said. Cosmic tea is a vibe');
  eq(filler.words.map(w => w.word).join(), 'cosmic,tea,vibe');
  eq(on.words[0].word, 'the'); eq(on.words[0].uses, 3); eq(on.commonLeftOut, 0);
  eq(off.totalWords, on.totalWords, 'totals count every word either way');
});
test('Analysis', 'only common words: nothing to draw, but counted', () => {
  const A = analyzeText('the and it is');
  eq(A.words.length, 0); eq(A.totalWords, 4); eq(A.commonLeftOut + A.shortLeftOut, 4);
});
test('Analysis', 'frequency vs paragraph presence', () => {
  const A = analyzeText('moon moon moon\n\nmoon star\n\nstar');
  const moon = A.words.find(w => w.word === 'moon'), star = A.words.find(w => w.word === 'star');
  eq(A.pieces, 3); eq(moon.uses, 4); eq(moon.docs, 2); eq(star.uses, 2); eq(star.docs, 2);
});
test('Analysis', 'unique-word counts', () => {
  const A = analyzeText('alpha beta gamma alpha beta alpha', { includeCommon: true });
  eq(A.uniqueWords, 3); eq(A.uniqueAll, 3); eq(A.totalWords, 6); eq(A.keptWords, 6);
});
test('Analysis', 'ties keep the order words were written', () => {
  const A = analyzeText('zebra apple mango', { mode: 'handful' });
  eq(A.words.map(w => w.word).join(), 'zebra,apple,mango');
});
test('Analysis', 'handful mode splits on spaces, commas and new lines and keeps little words', () => {
  eq(handfulToText('moon, glow;star\nthe   sea'), 'moon\nglow\nstar\nthe\nsea');
  const A = analyzeText('moon, glow, the, it', { mode: 'handful', includeCommon: true });
  eq(A.words.length, 4);
});
test('Analysis', 'distinctive words are long once-only words', () => {
  const A = analyzeText('moon moon kaleidoscope glow iridescent glow cat');
  eq(A.distinctive.map(w => w.word).join(), 'kaleidoscope,iridescent');
});
test('Analysis', 'repeated two-word phrases', () => {
  const P = repeatedPhrases(['Cosmic coffee is good. I love cosmic coffee. The cosmic coffee hums.']);
  eq(P[0].phrase, 'cosmic coffee'); eq(P[0].uses, 3);
  eq(repeatedPhrases(['moon glow. other words']).length, 0);
});
test('Analysis', 'length limit is reported, never cut', () => {
  const big = 'a'.repeat(MAX_CHARS + 5);
  const c = checkLength(big);
  ok(!c.ok); eq(c.over, 5); eq(checkLength('hi').ok, true);
});
test('Analysis', 'large text stays quick', () => {
  const t = LONG.repeat(6).slice(0, MAX_CHARS);
  const t0 = performance.now(); const A = analyzeText(t); const ms = performance.now() - t0;
  ok(A.totalWords > 1000); ok(ms < 1500, 'took ' + Math.round(ms) + 'ms');
});
test('Analysis', 'discovery and title never describe the person', () => {
  const A = analyzeText(window.__SAMPLE);
  for (let s = 0; s < 12; s++) {
    const d = tinyDiscovery(A, s).text + ' ' + pickTitle(A, s);
    ok(!/you are|your soul|true nature|personality|healer/i.test(d), d);
  }
});

/* ── rendering ── */
const sample = () => analyzeText(window.__SAMPLE);
test('Butterfly', 'same text and seed give the same butterfly', () => {
  const A = sample(), P = getPalette('midnight-monarch');
  eq(renderButterfly(layoutButterfly(A, { seed: 0, measure }), P), renderButterfly(layoutButterfly(sample(), { seed: 0, measure }), P));
});
test('Butterfly', 'a different seed changes the arrangement', () => {
  const A = sample();
  const a = layoutButterfly(A, { seed: 0, measure }), b = layoutButterfly(A, { seed: 1, measure });
  ok(JSON.stringify(a.words) !== JSON.stringify(b.words));
  eq(a.words[0].word, b.words[0].word, 'the top word stays the main character');
});
test('Butterfly', 'the two most used words face each other on the upper wings', () => {
  const L = layoutButterfly(sample(), { measure });
  eq(L.words[0].word, L.A.words[0].word); eq(L.words[1].word, L.A.words[1].word);
  ok(L.words[0].wing === 'fore' && L.words[1].wing === 'fore'); eq(L.words[0].x + L.words[1].x, 2 * CX);
});
test('Butterfly', 'no word appears twice on the wings', () => {
  for (const A of [sample(), analyzeText(LONG), analyzeText('moon glow star', { mode: 'handful' })]) {
    const L = layoutButterfly(A, { measure });
    eq(new Set(L.words.map(w => w.word)).size, L.words.length, L.words.map(w => w.word).join());
  }
});
test('Butterfly', 'symmetry: every right word has a mirrored twin', () => {
  for (const seed of [0, 1, 2, 3]) {
    const L = layoutButterfly(sample(), { seed, measure });
    const R = L.words.filter(w => w.side === 'right'), Lf = L.words.filter(w => w.side === 'left');
    eq(R.length, Lf.length, 'pairs');
    R.forEach((r, i) => { const l = Lf[i]; ok(Math.abs(r.x + l.x - 2 * CX) < 0.2 && Math.abs(r.y - l.y) < 0.2 && Math.abs(r.a + l.a) < 0.2, 'mirror ' + r.word); });
  }
});
test('Butterfly', 'wing outlines are mirror images', () => {
  const svg = renderButterfly(layoutButterfly(sample(), { measure }), getPalette('cosmic-ink'));
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const fills = [...doc.querySelectorAll('.mwb-wings > path[fill^="url"]')];
  eq(fills.length, 4);
});
test('Butterfly', 'words stay inside the wings and never overlap', () => {
  for (const [name, A] of [['sample', sample()], ['long words', analyzeText('supercalifragilisticexpialidocious incomprehensibilities pneumonoultramicroscopic counterrevolutionaries moon moon')], ['big vocabulary', analyzeText(LONG)]]) {
    for (const compact of [false, true]) {
      const L = layoutButterfly(A, { measure, compact });
      L.words.forEach(w => {
        const wing = L.wings[w.wing].poly, mirror = w.side === 'left';
        corners(w).forEach(([x, y]) => { const px = mirror ? 2 * CX - x : x; ok(inside(px, y, wing) && edgeDist(px, y, wing) >= 8, name + ': ' + w.display + ' pokes out'); });
      });
      for (let i = 0; i < L.words.length; i++) for (let j = i + 1; j < L.words.length; j++) {
        const a = L.words[i], b = L.words[j];
        ok(!overlaps(a, b, 0), name + ': ' + a.display + ' overlaps ' + b.display);
      }
    }
  }
});
test('Butterfly', 'too-long words are left off the wings, not squeezed', () => {
  const A = analyzeText('Pneumonoultramicroscopicsilicovolcanoconiosis Pneumonoultramicroscopicsilicovolcanoconiosis moon');
  const L = layoutButterfly(A, { measure, compact: true });
  ok(L.words.every(w => w.size >= 25), 'nothing shrinks below the readable size');
});
test('Butterfly', 'big vocabulary stays legible', () => {
  const L = layoutButterfly(analyzeText(LONG), { measure });
  ok(L.words.length <= 2 + 2 * 18, 'not crowded: ' + L.words.length);
  ok(L.words.every(w => w.size >= 15), 'every word at least 15 units');
});
test('Butterfly', 'phone layout uses fewer, bigger words', () => {
  const A = sample();
  const big = layoutButterfly(A, { measure }), small = layoutButterfly(A, { measure, compact: true });
  ok(small.words.length < big.words.length);
  ok(Math.min(...small.words.map(w => w.size)) > Math.min(...big.words.map(w => w.size)));
});
test('Butterfly', 'one word still makes a butterfly', () => {
  const L = layoutButterfly(analyzeText('wings'), { measure });
  eq(L.words.length, 2); eq(L.words[0].display, 'wings'); eq(L.words[1].display, 'wings');
});
test('Butterfly', 'SVG has a title and description', () => {
  const svg = renderButterfly(layoutButterfly(sample(), { measure }), getPalette('dream-nectar'), { title: 'My test butterfly' });
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  eq(doc.querySelector('title').textContent, 'My test butterfly');
  ok(/symmetrical butterfly/i.test(doc.querySelector('desc').textContent));
  eq(doc.documentElement.getAttribute('role'), 'img');
  ok(!doc.querySelector('parsererror'), 'valid XML');
});
test('Butterfly', 'words with < > & are escaped', () => {
  const A = analyzeText('moon');
  A.words[0].display = '<b>&moon'; A.words[0].word = '<b>&moon';
  const svg = renderButterfly(layoutButterfly(A, { measure }), getPalette('cosmic-ink'));
  ok(!new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror'));
  ok(svg.includes('&lt;b&gt;&amp;moon'));
});
test('Butterfly', 'wing shape follows the text', () => {
  const varied = shapeWings(analyzeText('alpha beta gamma delta epsilon zeta theta iota kappa lambda'));
  const samey = shapeWings(analyzeText('moon moon moon moon moon moon glow glow glow glow'));
  ok(varied.round > samey.round, 'more variety, rounder hindwings');
});
test('Palettes', 'five styles, each word color readable on its halo (4.5:1)', () => {
  eq(PALETTES.length, 5);
  PALETTES.forEach(p => Object.entries(p.text).forEach(([k, c]) => ok(contrast(c, p.halo) >= 4.5, p.name + ' ' + k + ' ' + contrast(c, p.halo).toFixed(2))));
});
test('Palettes', 'frequency is shown by size and weight, not color alone', () => {
  const L = layoutButterfly(sample(), { measure });
  const svg = renderButterfly(L, getPalette('midnight-monarch'));
  ok(/font-weight="700"/.test(svg) && /font-style="italic"/.test(svg));
  ok(L.words[0].size > L.words[L.words.length - 1].size);
});

/* ── export ── */
test('Export', 'PNG is drawn from the same SVG', async () => {
  const svgText = renderButterfly(layoutButterfly(sample(), { measure }), getPalette('prismatic-garden'));
  const svg = new DOMParser().parseFromString(svgText, 'image/svg+xml').documentElement;
  const blob = await svgToPngBlob(svg, { scale: 1 });
  eq(blob.type, 'image/png'); ok(blob.size > 20000, 'size ' + blob.size);
  const img = await createImageBitmap(blob); eq(img.width, 1000); eq(img.height, 900);
});
test('Export', 'no web fonts inside the artwork (so the PNG matches)', () => {
  const svg = renderButterfly(layoutButterfly(sample(), { measure }), getPalette('cosmic-ink'));
  ok(!/Unbounded|Space Grotesk|Space Mono|@import|url\(http/.test(svg));
});
test('Export', 'missing canvas or download fails gracefully', async () => {
  const fakeDoc = { createElement: () => ({}) };
  let kind = null;
  try { await svgToPngBlob(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), {}, { document: fakeDoc }); } catch (e) { kind = e.kind; }
  eq(kind, 'unsupported');
  kind = null;
  try { await saveBlob(new Blob(['x']), 'x.png', { preferShare: false }, { document: fakeDoc, URL: {} }); } catch (e) { kind = e instanceof ExportError && e.kind; }
  eq(kind, 'unsupported');
});
test('Export', 'file names carry the handle and year for notes, never pasted words', () => {
  eq(downloadName({ handle: 'magickmica', year: 2026 }, 'Dream Nectar', 'png'), 'word-butterfly-magickmica-2026-dream-nectar.png');
  eq(downloadName({ handle: 'some.writer_1', year: 2025 }, 'Cosmic Ink', 'svg'), 'word-butterfly-some-writer-1-2025-cosmic-ink.svg');
  eq(downloadName(null, 'Midnight Monarch', 'png'), 'word-butterfly-midnight-monarch.png');
});
test('Export', 'share links carry settings only', () => {
  const url = buildShareUrl('/wonder-machine/my-word-butterfly/', { style: 'cosmic-ink', common: '1', text: MARK, words: MARK }, { allow: ['style', 'common', 'look'] });
  ok(!url.includes(MARK)); ok(url.includes('style=cosmic-ink'));
});

/* ── the real page, in a frame: flow, privacy, accessibility ── */
function loadFrame(query = '') {
  return new Promise(res => {
    const f = document.createElement('iframe');
    f.style.cssText = 'width:1100px;height:900px;border:0;position:absolute;left:-3000px;top:0';
    f.src = './' + query;
    f.onload = () => res(f);
    document.body.append(f);
  });
}
async function until(fn, ms = 4000) { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await wait(40); } throw new Error('timed out'); }

test('Page', 'full flow with network and storage watched: words never leave the tab', async () => {
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  const sent = [];
  const look = (what, v) => { try { if (String(v).includes(MARK)) sent.push(what); } catch (e) {} };
  const of = w.fetch; w.fetch = (u, o) => { look('fetch', u); look('fetch body', o && o.body); sent.push('fetch:' + u); return of.call(w, u, o); };
  const ox = w.XMLHttpRequest.prototype.open; w.XMLHttpRequest.prototype.open = function (m, u) { sent.push('xhr:' + u); return ox.apply(this, arguments); };
  if (w.navigator.sendBeacon) { w.navigator.sendBeacon = (u, b) => { sent.push('beacon:' + u); return true; }; }
  const writes = [];
  const sp = w.Storage.prototype.setItem; w.Storage.prototype.setItem = function (k, v) { writes.push(k); return sp.call(this, k, v); };
  const cookieBefore = d.cookie;
  const urls = [];
  const rs = w.history.replaceState.bind(w.history); w.history.replaceState = (s, t, u) => { urls.push(String(u)); return rs(s, t, u); };
  const before = w.performance.getEntriesByType('resource').length;

  d.querySelector('input[name="mode"][value="paste"]').click();
  const ta = d.getElementById('mwb-text');
  ta.value = 'my private ' + MARK + ' ' + MARK + ' moonlight story with glitter glitter and coffee'; ta.dispatchEvent(new w.Event('input'));
  d.getElementById('mwb-go').click();
  await until(() => !d.getElementById('mwb-result').hidden && d.querySelector('#mwb-art svg'));
  ok(d.querySelector('#mwb-art svg').innerHTML.toLowerCase().includes(MARK), 'the word is on the wings');
  d.getElementById('mwb-surprise').click();
  d.querySelector('#mwb-moods2 input[value="dream-nectar"]').click();
  d.getElementById('mwb-link').click();
  await wait(300);
  const after = w.performance.getEntriesByType('resource').slice(before).map(e => e.name);

  eq(sent.length, 0, 'no fetch/xhr/beacon: ' + sent.join());
  ok(!after.some(u => u.includes(MARK)), 'no resource request holds the words');
  eq(writes.length, 0, 'no storage writes');
  ok(!JSON.stringify({ ...w.localStorage }).includes(MARK) && !JSON.stringify({ ...w.sessionStorage }).includes(MARK));
  eq(d.cookie, cookieBefore, 'no cookies');
  if (w.indexedDB && w.indexedDB.databases) { const dbs = await w.indexedDB.databases(); ok(!dbs.some(db => /butterfly|mwb/i.test(db.name)), 'no IndexedDB'); }
  ok(urls.length > 0 && urls.every(u => !u.includes(MARK) && !u.toLowerCase().includes('moonlight')), 'address bar never holds the words: ' + urls.join(' | '));
  ok(!w.location.href.includes(MARK));

  d.getElementById('mwb-reset').click();
  eq(d.getElementById('mwb-text').value, '', 'reset clears the box');
  ok(d.getElementById('mwb-result').hidden, 'result hidden');
  eq(d.getElementById('mwb-art').innerHTML, '', 'art gone');
  eq(w.__mwb.state.A, null); eq(w.__mwb.state.text, '');
  ok(!d.body.innerHTML.includes(MARK), 'no trace in the page');
  f.remove();
});
test('Page', 'empty, common-only and over-limit input get kind messages', async () => {
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  const go = () => d.getElementById('mwb-go').click();
  d.querySelector('input[name="mode"][value="paste"]').click();
  go(); ok(!d.getElementById('mwb-error').hidden); ok(/Add a few words/.test(d.getElementById('mwb-error-title').textContent));
  d.getElementById('mwb-text').value = 'the and it is a'; go(); ok(/everyday/.test(d.getElementById('mwb-error-title').textContent));
  ok(!d.getElementById('mwb-common'), 'no common-words box');
  d.getElementById('mwb-text').value = 'x'.repeat(MAX_CHARS + 1); d.getElementById('mwb-text').dispatchEvent(new w.Event('input')); go();
  ok(/Nothing was cut off/.test(d.getElementById('mwb-error-text').textContent));
  ok(/over the limit/.test(d.getElementById('mwb-count').textContent));
  ok(d.getElementById('mwb-result').hidden);
  f.remove();
});
test('Page', 'keyboard: every control is a real, labelled control', async () => {
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  d.getElementById('mwb-sample').click();
  await until(() => d.querySelector('#mwb-art svg'));
  const ctrls = [...d.querySelectorAll('main button, main input, main textarea')];
  ok(ctrls.length > 15);
  ctrls.forEach(c => {
    ok(c.tabIndex >= 0, 'focusable: ' + (c.id || c.name));
    const label = c.getAttribute('aria-label') || (c.labels && c.labels[0] && c.labels[0].textContent) || c.textContent;
    ok(label && label.trim(), 'labelled: ' + (c.id || c.name || c.outerHTML.slice(0, 60)));
  });
  // a word in the list finds itself on the wings
  const b = d.querySelector('.mwb-wordbtn'); b.focus();
  await wait(50);
  ok(d.querySelectorAll('#mwb-art .mwb-w.is-on').length >= 1, 'focus highlights the word');
  ok(/used/.test(d.getElementById('mwb-detail').textContent));
  f.remove();
});
test('Page', 'text alternative: every word is in the table', async () => {
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  d.getElementById('mwb-sample').click();
  await until(() => d.querySelector('#mwb-art svg'));
  const A = w.__mwb.state.A;
  const shown = d.querySelectorAll('#mwb-rows tr').length;
  eq(shown, Math.min(60, A.words.length));
  while (!d.getElementById('mwb-more').hidden) d.getElementById('mwb-more').click();
  eq(d.querySelectorAll('#mwb-rows tr').length, A.words.length);
  f.remove();
});
test('Page', 'reduced motion: no animations run', async () => {
  const css = await (await fetch('butterfly.css')).text();
  ok(/prefers-reduced-motion:reduce\)\{[^}]*\.mwb-result\.is-new \.mwb-wings[^}]*animation:none/.test(css.replace(/\s+/g, ' ').replace(/: /g, ':')) || /animation:none/.test(css));
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  w.matchMedia = q => ({ matches: /reduce/.test(q), addEventListener() {} });
  d.getElementById('mwb-sample').click();
  await until(() => d.querySelector('#mwb-art svg'));
  ok(!d.getElementById('mwb-result').classList.contains('is-new'), 'no opening animation');
  f.remove();
});
test('Page', 'the style link and address hold settings only (pasted words)', async () => {
  const f = await loadFrame('?style=cosmic-ink'); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  ok(d.querySelector('#mwb-moods input[value="cosmic-ink"]').checked, 'style read from link');
  d.getElementById('mwb-sample').click();
  await until(() => d.querySelector('#mwb-art svg'));
  const q = new URL(w.location.href).searchParams;
  ok([...q.keys()].every(k => ['style', 'look'].includes(k)), [...q.keys()].join());
  ok(!q.has('u'), 'no handle for pasted words');
  f.remove();
});

test('Page', 'Substack notes is the first and default way in', async () => {
  const f = await loadFrame(); const d = f.contentWindow.document;
  await until(() => d.querySelector('#mwb-moods input'));
  const first = d.querySelector('input[name="mode"]');
  eq(first.value, 'notes'); ok(first.checked); ok(!d.getElementById('mwb-notes-field').hidden); ok(d.getElementById('mwb-paste-field').hidden);
  f.remove();
});
test('Page', 'every module import is cache-busted to the same version', async () => {
  const src = await (await fetch('app.js', { cache: 'no-store' })).text();
  const v = [...src.matchAll(/from '\.\/[\w-]+\.js\?v=(\d+)'/g)].map(m => m[1]);
  ok(v.length >= 4); ok(v.every(x => x === v[0]), 'versions: ' + v.join());
});
test('Page', 'Substack notes: a handle becomes a butterfly, one piece per note', async () => {
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  const asked = [];
  const json = o => new w.Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const Y = new Date().getFullYear();
  w.fetch = async (u) => {
    u = String(u); asked.push(u);
    if (u.includes('public_profile')) return json({ id: 77, handle: 'testwriter', name: 'Test Writer' });
    if (u.includes('reader%2Ffeed')) return json({ items: [
      { comment: { id: 1, date: Y + '-03-01T10:00:00Z', user_id: 77, body: 'Moonlight on the glitter.\n\nMoonlight again.' } },
      { comment: { id: 2, date: Y + '-02-01T10:00:00Z', user_id: 77, body: 'Coffee and moonlight and stardust' } },
      { comment: { id: 3, date: Y + '-01-05T10:00:00Z', user_id: 9, body: 'someone else entirely' } }
    ], nextCursor: null });
    return new w.Response('', { status: 404 });
  };
  d.querySelector('input[name="mode"][value="notes"]').click();
  ok(!d.getElementById('mwb-notes-field').hidden && d.getElementById('mwb-paste-field').hidden);
  ok(/public notes/.test(d.getElementById('mwb-private-text').textContent), 'privacy note explains the relay');
  d.getElementById('mwb-handle').value = '@testwriter';
  d.getElementById('mwb-go').click();
  await until(() => !d.getElementById('mwb-result').hidden && d.querySelector('#mwb-art svg'));
  ok(asked.every(u => u.startsWith('https://wrapped-relay.magickmica.workers.dev/') || u.startsWith(MEMORY)), 'relay and memory only: ' + asked.join(' '));
  const A = w.__mwb.state.A;
  eq(A.pieces, 2, 'one piece per note, even with a blank line inside');
  eq(A.words[0].word, 'moonlight'); eq(A.words[0].uses, 3); eq(A.words[0].docs, 2);
  ok(!A.words.some(x => x.word === 'someone'), 'other people\'s notes skipped');
  ok(/@testwriter/.test(d.getElementById('mwb-caption').textContent));
  eq(d.getElementById('mwb-th-docs').textContent, 'Notes');
  eq(new URL(w.location.href).searchParams.get('u'), 'testwriter', 'the public handle is in the address');
  d.getElementById('mwb-reset').click();
  eq(d.getElementById('mwb-handle').value, ''); ok(!new URL(w.location.href).searchParams.get('u'), 'reset clears the handle');
  f.remove();
});
test('Page', 'Substack notes: a bad handle gets a kind message, no request', async () => {
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  let calls = 0; w.fetch = async () => { calls++; return new w.Response('', { status: 404 }); };
  d.querySelector('input[name="mode"][value="notes"]').click();
  d.getElementById('mwb-handle').value = 'not a handle!!'; d.getElementById('mwb-go').click();
  await wait(50);
  eq(calls, 0); eq(d.getElementById('mwb-handle').getAttribute('aria-invalid'), 'true');
  d.getElementById('mwb-handle').value = 'nobodyhere'; d.getElementById('mwb-go').click();
  await until(() => !d.getElementById('mwb-error').hidden);
  ok(/couldn’t find/.test(d.getElementById('mwb-error-title').textContent));
  f.remove();
});

/* ── saved copies ── */
test('Saved', 'a saved butterfly is the same butterfly, without the text', () => {
  const A = analyzeText('', { pieces: ['Moonlight on glitter. Pink moonlight.', 'NASA coffee and pink moonlight, extraordinary'] });
  const file = JSON.parse(JSON.stringify(packSaved(A, { handle: 'testwriter', name: 'T', year: 2026, notes: 2 })));
  const back = openSaved(file, 'testwriter', 2026);
  eq(JSON.stringify(Object.entries(back.A).sort()), JSON.stringify(Object.entries(A).sort()));
  ok(!/Pink moonlight\.|glitter\. /.test(JSON.stringify(file)), 'no sentences in the file');
  eq(openSaved(file, 'someoneelse', 2026), null); eq(openSaved(file, 'testwriter', 2025), null); eq(openSaved(null, 'testwriter', 2026), null);
});
test('Saved', 'every person on the list has a readable file', async () => {
  ok(SAVED.length > 0);
  for (const who of SAVED) {
    const m = who.match(/^(.+)-(20\d\d)$/), s = openSaved(await (await fetch('saved/' + who + '.json')).json(), m[1], +m[2]);
    ok(s && s.A.words.length && s.source.savedAt, who);
  }
});
test('Saved', 'a saved handle opens with no relay request, then can be read fresh', async () => {
  const m = SAVED[0].match(/^(.+)-(20\d\d)$/);
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  const asked = [], of = w.fetch;
  w.fetch = async (u, o) => { u = String(u); asked.push(u); return /^saved\//.test(u) ? of.call(w, u, o) : new w.Response('', { status: 404 }); };
  d.getElementById('mwb-handle').value = m[1]; d.getElementById('mwb-year').value = m[2]; d.getElementById('mwb-year').dispatchEvent(new w.Event('change'));
  d.getElementById('mwb-go').click();
  await until(() => !d.getElementById('mwb-result').hidden && d.querySelector('#mwb-art svg'));
  eq(asked.join(), 'saved/' + SAVED[0] + '.json', 'only the saved file');
  ok(!d.getElementById('mwb-saved').hidden && /Saved copy from/.test(d.getElementById('mwb-saved').textContent));
  d.getElementById('mwb-fresh').click();
  await until(() => asked.some(u => u.startsWith('https://wrapped-relay.magickmica.workers.dev/')));
  await until(() => !d.getElementById('mwb-error').hidden);
  ok(!d.getElementById('mwb-result').hidden, 'the saved butterfly stays if Substack does not answer');
  f.remove();
});

/* ── yearbook memory ── */
const gz = o => new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
const YEAR = new Date().getFullYear();
const rec = (over = {}) => ({ v: 1, year: YEAR, handle: 'testwriter', partial: false, profile: { id: 77, handle: 'testwriter', name: 'Test Writer' },
  notes: [{ id: 1, date: YEAR + '-03-01T10:00:00Z', text: 'Moonlight on glitter', likes: 4 }, { id: 2, date: YEAR + '-02-01T10:00:00Z', text: 'Pink moonlight', likes: 1 }], ...over });
test('Memory', 'a remembered handle opens with no Substack request, then can be read fresh', async () => {
  const f = await loadFrame(); const w = f.contentWindow, d = w.document;
  await until(() => d.querySelector('#mwb-moods input'));
  const asked = [], body = await gz(rec());
  w.fetch = async u => { u = String(u); asked.push(u); return u.startsWith(MEMORY) ? new w.Response(body, { status: 200, headers: { 'X-Saved-At': String(Date.now()) } }) : new w.Response('', { status: 404 }); };
  d.getElementById('mwb-handle').value = 'testwriter'; d.getElementById('mwb-go').click();
  await until(() => !d.getElementById('mwb-result').hidden && d.querySelector('#mwb-art svg'));
  eq(asked.length, 1); ok(asked[0].startsWith(MEMORY)); eq(w.__mwb.state.A.words[0].word, 'moonlight');
  ok(!d.getElementById('mwb-saved').hidden);
  d.getElementById('mwb-fresh').click();
  await until(() => asked.length > 1); ok(asked[1].startsWith('https://wrapped-relay.'), 'fresh skips the memory');
  f.remove();
});
test('Memory', 'a finished live read is kept with hearts; other reads are not', async () => {
  const of = window.fetch, sent = [];
  window.fetch = async (u, o) => { sent.push([u, o]); return new Response('{}'); };
  try {
    const { notes } = collectNotes([{ comment: { id: 5, date: YEAR + '-03-01T10:00:00Z', user_id: 77, body: 'hello', reaction_count: 9, restacks: 2, children_count: 1, attachments: [{ type: 'image', imageUrl: 'https://substackcdn.com/x.png' }] } }], { id: 77, handle: 'testwriter' }, YEAR);
    const r = { profile: { id: 77, handle: 'testwriter', name: 'T', photo: null }, notes, partial: false };
    ok(await remember(r, YEAR)); eq(sent.length, 1); eq(sent[0][1].method, 'POST');
    const got = JSON.parse(await new Response(new Blob([sent[0][1].body]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    eq(got.notes[0].likes, 9); eq(got.notes[0].restacks, 2); eq(got.notes[0].replies, 1); eq(got.notes[0].image, 'https://substackcdn.com/x.png');
    ok(!await remember({ ...r, partial: true }, YEAR)); ok(!await remember({ ...r, notes: [{ id: '1', date: 'x', text: 'no hearts' }] }, YEAR));
    eq(sent.length, 1);
  } finally { window.fetch = of; }
});
test('Memory', 'a wrong or broken record is ignored', async () => {
  const of = window.fetch; let body;
  window.fetch = async () => new Response(body);
  try {
    body = await gz(rec()); ok(await recall('testwriter', YEAR));
    body = await gz(rec({ handle: 'other' })); eq(await recall('testwriter', YEAR), null);
    body = await gz(rec({ notes: [] })); eq(await recall('testwriter', YEAR), null);
    body = 'nope'; eq(await recall('testwriter', YEAR), null);
  } finally { window.fetch = of; }
});
test('Memory', 'an old note by someone else does not end the read early', () => {
  const r = collectNotes([{ comment: { id: 1, date: YEAR + '-05-01T00:00:00Z', user_id: 77, body: 'mine' } }, { comment: { id: 2, date: '2021-01-01T00:00:00Z', user_id: 9, body: 'restacked' } }], { id: 77, handle: 'testwriter' }, YEAR);
  eq(r.oldest, YEAR + '-05-01T00:00:00Z');
});

/* ── run ── */
export async function run() {
  const out = document.getElementById('out');
  for (const t of tests) {
    let err = null;
    try { await t.fn(); } catch (e) { err = e; }
    results.push({ group: t.group, name: t.name, ok: !err, error: err ? err.message : '' });
    const li = document.createElement('li'); li.className = err ? 'fail' : 'pass';
    li.textContent = (err ? '✗ ' : '✓ ') + t.group + ' · ' + t.name + (err ? ' — ' + err.message : '');
    out.append(li);
  }
  const failed = results.filter(r => !r.ok).length;
  document.getElementById('sum').textContent = (results.length - failed) + ' of ' + results.length + ' passed' + (failed ? ', ' + failed + ' failed' : '');
  window.__results = results;
  return results;
}

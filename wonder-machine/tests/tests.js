/* ============================================================
   THE WONDER MACHINE · BROWSER TEST RUNNER       tests/tests.js
   No framework, no install. Each test is a function that throws
   on failure. Uses only made-up data and a pretend fetch().
   ============================================================ */
import { parseHandle, normalizeHandle } from '../shared/handle.js';
import { cleanText, tokenize, countWords, topWords } from '../shared/text-analysis.js';
import { makeStopSet, COMMON_WORDS } from '../shared/stopwords.js';
import { hashString, createRandom } from '../shared/seeded-random.js';
import { guardedFetch, guardedJSON, WonderFetchError, sleep } from '../shared/fetch-guard.js';
import { exportCapabilities, safeFilename, svgToString, svgToPngBlob, saveBlob, canvasToPngBlob, ExportError } from '../shared/export.js';
import { buildShareUrl, readShareParams, copyText } from '../shared/share.js';
import { PROJECTS, validateRegistry, projectHref, projectsByCategory } from '../shared/registry.js';
import { readNotes, collectNotes, forgetNotes, RELAY, defaultYear, validYear } from '../word-galaxy/notes-source.js';
import { analyse, findings, layout, renderSVG, drawCard, SIZE } from '../word-galaxy/galaxy.js';
import { DRAWERS, allQuestions } from '../cosmic-question-machine/questions.js';
import { createBag, questionOfTheDay } from '../cosmic-question-machine/machine.js';

import { growGarden, plant, renderGarden, renderGardenCard, flowerFor } from '../vocabulary-garden/garden.js';
import { splitPaste } from '../shared/notes-input.js';
import { readYear, renderKeepsake } from '../year-in-words/year.js';
import { buildCard, renderCard as renderArcadeCard, longestStreak, rarity } from '../creator-card/card.js';
import { compare, placeStars, renderSky, renderPoster } from '../our-constellation/sky.js';
import { QUESTIONS as IP_Q, buildPark, renderMap, renderCard, validAnswers, randomAnswers, cleanName, labelLines, mapSpots } from '../imagination-park/park.js';

/* ── tiny harness ── */
const groups = [];
let current = null;
function group(name, fn) { current = { name, tests: [] }; groups.push(current); fn(); }
function test(name, fn) { current.tests.push({ name, fn }); }
function eq(a, b, msg) {
  const A = JSON.stringify(a), B = JSON.stringify(b);
  if (A !== B) throw new Error((msg ? msg + ': ' : '') + 'expected ' + B + ', got ' + A);
}
function ok(v, msg) { if (!v) throw new Error(msg || 'expected something true'); }
async function rejects(promise, kind) {
  try { await promise; } catch (e) { if (kind && e.kind !== kind) throw new Error('expected error "' + kind + '", got "' + (e.kind || e.message) + '"'); return e; }
  throw new Error('expected an error "' + kind + '", but it succeeded');
}

/* A pretend fetch: answers from a script, honours abort signals, never touches the network. */
function fakeFetch(script) {
  const calls = [];
  const f = (url, init = {}) => {
    const step = script[Math.min(calls.length, script.length - 1)];
    calls.push({ url, init });
    return new Promise((resolve, reject) => {
      const sig = init.signal;
      const abortErr = () => { const e = new Error('aborted'); e.name = 'AbortError'; return e; };
      if (sig && sig.aborted) return reject(abortErr());
      if (step.hang) { if (sig) sig.addEventListener('abort', () => reject(abortErr())); return; }
      const t = setTimeout(() => {
        if (step.networkError) return reject(new TypeError('Failed to fetch'));
        resolve(new Response(step.body == null ? '{}' : step.body, { status: step.status || 200, headers: step.headers || {} }));
      }, step.delay || 0);
      if (sig) sig.addEventListener('abort', () => { clearTimeout(t); reject(abortErr()); });
    });
  };
  f.calls = calls;
  return f;
}

/* ── handle normalization ── */
group('Handle normalization', () => {
  const cases = [
    ['mica', 'handle', 'mica'], ['@Mica', 'handle', 'mica'], ['  @@mica  ', 'handle', 'mica'],
    ['substack.com/@MagickMica', 'handle', 'magickmica'], ['https://substack.com/@magickmica/notes', 'handle', 'magickmica'],
    ['https://open.substack.com/@mica?utm_source=x', 'handle', 'mica'], ['www.substack.com/@mica', 'handle', 'mica'],
    ['magickmica.substack.com', 'publication', 'magickmica'], ['https://magickmica.substack.com/p/some-post', 'publication', 'magickmica'],
    ['https://substack.com/profile/12345-mica', 'profile-id', '12345'], ['mica/notes', 'handle', 'mica'],
    ['jo.writes', 'handle', 'jo.writes'], ['under_score-name', 'handle', 'under_score-name']
  ];
  cases.forEach(([input, kind, value]) => test('accepts ' + JSON.stringify(input), () => {
    const r = parseHandle(input); eq([r.ok, r.kind, r.value], [true, kind, value]);
  }));
  const bad = [
    ['', 'empty'], ['   ', 'empty'], [null, 'empty'], ['@', 'empty'], ['two words', 'invalid-characters'],
    ['mica!', 'invalid-characters'], ['a'.repeat(65), 'too-long'], ['mynewsletter.com', 'custom-domain'],
    ['https://example.org/@mica', 'custom-domain'], ['https://substack.com/inbox', 'unsupported-url'],
    ['https://www.substack.com', 'unsupported-url']
  ];
  bad.forEach(([input, error]) => test('rejects ' + JSON.stringify(input) + ' as ' + error, () => {
    const r = parseHandle(input); eq([r.ok, r.error], [false, error]); ok(r.message, 'has a friendly message');
  }));
  test('normalizeHandle returns null for publications and errors', () => {
    eq(normalizeHandle('@Mica'), 'mica'); eq(normalizeHandle('x.substack.com'), null); eq(normalizeHandle(''), null);
  });
});

/* ── tokenization ── */
group('Text tokenization', () => {
  test('lowercases and splits on spaces and punctuation', () => eq(tokenize('Hello, Cosmic WORLD!'), ['hello', 'cosmic', 'world']));
  test('removes links, @mentions and #tags', () => eq(tokenize('see https://x.com/a and www.y.org @mica #art stars'), ['see', 'and', 'stars']));
  test('keeps an email-like word out of mentions only when it is a mention', () => eq(tokenize('me@home'), ['me', 'home']));
  test('keeps apostrophes inside words and straightens curly ones', () => eq(tokenize('Don’t can\'t'), ["don't", "can't"]));
  test('strips possessive ’s', () => eq(tokenize("Mica's moon’s"), ['mica', 'moon']));
  test('possessive stripping can be turned off', () => eq(tokenize("Mica's", { possessive: false }), ["mica's"]));
  test('keeps hyphenated words whole, drops stray dashes', () => eq(tokenize('well-being — retro-futuristic -edge-'), ['well-being', 'retro-futuristic', 'edge']));
  test('drops numbers unless asked', () => { eq(tokenize('1999 meets 3000 AD'), ['meets', 'ad']); eq(tokenize('1999 meets', { keepNumbers: true }), ['1999', 'meets']); });
  test('handles accents and non-English letters', () => eq(tokenize('Café NAÏVE über 東京'), ['café', 'naïve', 'über', '東京']));
  test('emoji are not words', () => eq(tokenize('✨ stars 🌙 moon'), ['stars', 'moon']));
  test('empty and missing input give no words', () => { eq(tokenize(''), []); eq(tokenize(null), []); eq(cleanText(undefined), ''); });
});

/* ── counting ── */
group('Word frequency counting', () => {
  const stop = makeStopSet();
  const docs = ['Stars and more stars tonight.', 'The stars are humming.', 'Humming moon, quiet moon.'];
  const c = countWords(docs, { stopWords: stop });
  test('counts docs and tokens', () => { eq(c.docs, 3); eq(c.totalTokens, 13); });
  test('counts total uses and docs separately', () => {
    eq(c.words.find(w => w.word === 'stars'), { word: 'stars', uses: 3, docs: 2 });
    eq(c.words.find(w => w.word === 'moon'), { word: 'moon', uses: 2, docs: 1 });
  });
  test('stop words are left out', () => { ok(!c.words.some(w => ['and', 'the', 'are', 'more'].includes(w.word))); });
  test('kept tokens and unique words add up', () => {
    eq(c.keptTokens, c.words.reduce((a, w) => a + w.uses, 0)); eq(c.uniqueWords, c.words.length);
  });
  test('sorted by uses, then docs, then A→Z', () => eq(c.words.map(w => w.word), ['stars', 'humming', 'moon', 'quiet', 'tonight']));
  test('topWords by docs re-ranks', () => {
    const c2 = countWords(['sun sun sun sun', 'moon', 'moon']);
    eq(topWords(c2, 2).map(w => w.word), ['sun', 'moon']); eq(topWords(c2, 2, 'docs').map(w => w.word), ['moon', 'sun']);
  });
  test('topWords never mutates the original list', () => { topWords(c, 1, 'docs'); eq(c.words[0].word, 'stars'); });
  test('minDocs keeps only words in enough docs', () => eq(countWords(docs, { stopWords: stop, minDocs: 2 }).words.map(w => w.word), ['stars', 'humming']));
  test('minLength filter', () => eq(countWords('sky is big, sky', { minLength: 3 }).words.map(w => w.word), ['sky', 'big']));
  test('a single string counts as one doc', () => eq(countWords('moon moon').docs, 1));
  test('same input gives identical results', () => eq(countWords(docs, { stopWords: stop }), countWords(docs, { stopWords: stop })));
  test('stop set can add and remove words', () => {
    const s = makeStopSet([COMMON_WORDS], { add: ['Stars'], remove: ['the'] });
    ok(s.has('stars')); ok(!s.has('the')); ok(s.has("don't"));
  });
  test('empty input gives an empty count', () => eq(countWords([]), { docs: 0, totalTokens: 0, keptTokens: 0, uniqueWords: 0, words: [] }));
});

/* ── seeded random ── */
group('Seeded-random determinism', () => {
  test('same seed, same sequence', () => {
    const a = createRandom('mica-galaxy'), b = createRandom('mica-galaxy');
    eq(Array.from({ length: 20 }, a), Array.from({ length: 20 }, b));
  });
  test('different seeds, different sequences', () => {
    const a = createRandom('mica'), b = createRandom('micb');
    ok(Array.from({ length: 5 }, a).join() !== Array.from({ length: 5 }, b).join());
  });
  test('known value stays fixed across browsers', () => {
    eq(hashString('wonder'), hashString('wonder'));
    eq(hashString(''), 2166136261);
    const r = createRandom(42); const first = r();
    ok(first >= 0 && first < 1, 'in range');
    eq(Math.round(createRandom(42)() * 1e9), Math.round(first * 1e9));
  });
  test('numbers stay in range over 5,000 draws', () => {
    const r = createRandom('range');
    for (let i = 0; i < 5000; i++) { const x = r(), n = r.int(3, 7), y = r.range(-2, 2); if (x < 0 || x >= 1 || n < 3 || n > 7 || y < -2 || y >= 2) throw new Error('out of range'); }
  });
  test('pick and shuffle are repeatable and leave the original alone', () => {
    const list = [1, 2, 3, 4, 5, 6];
    eq(createRandom('s').shuffle(list), createRandom('s').shuffle(list));
    eq(list, [1, 2, 3, 4, 5, 6]);
    eq(createRandom('p').pick(list), createRandom('p').pick(list));
    eq(createRandom('p').pick([]), undefined);
  });
});

/* ── export ── */
group('Export utilities', () => {
  const NS = 'http://www.w3.org/2000/svg';
  function sampleSvg() {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 120 80');
    const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', '60'); c.setAttribute('cy', '40'); c.setAttribute('r', '20'); c.setAttribute('fill', '#9667ba');
    s.append(c); return s;
  }
  test('reports this browser\'s capabilities', () => {
    const caps = exportCapabilities();
    ['canvas', 'toBlob', 'download', 'share', 'svg', 'image'].forEach(k => ok(typeof caps[k] === 'boolean', k + ' is reported'));
    ok(caps.canvas && caps.svg, 'a modern browser can draw and serialize');
  });
  test('reports missing capabilities without crashing', () => {
    const caps = exportCapabilities({ document: null, navigator: {}, URL: null, XMLSerializer: undefined, Image: undefined });
    eq(caps, { canvas: false, toBlob: false, download: false, share: false, svg: false, image: false });
  });
  test('safe filenames', () => {
    eq(safeFilename('My Word Galaxy ✦ @Mica', 'png'), 'my-word-galaxy-mica.png');
    eq(safeFilename('Café Über', '.svg'), 'cafe-uber.svg'); eq(safeFilename('', 'png'), 'wonder-machine.png');
    eq(safeFilename('../../etc/passwd'), 'etc-passwd');
  });
  test('SVG becomes standalone markup', () => {
    const s = svgToString(sampleSvg());
    ok(s.startsWith('<?xml') && s.includes('xmlns="http://www.w3.org/2000/svg"') && s.includes('width="120"') && s.includes('<circle'));
  });
  test('SVG export without XMLSerializer fails gracefully', () => {
    try { svgToString(sampleSvg(), { XMLSerializer: undefined }); } catch (e) { ok(e instanceof ExportError && e.kind === 'unsupported'); return; }
    throw new Error('should have failed');
  });
  test('SVG → PNG at 2× makes a real PNG', async () => {
    const blob = await svgToPngBlob(sampleSvg(), { scale: 2, background: '#040509' });
    eq(blob.type, 'image/png'); ok(blob.size > 100, 'has content');
    const bmp = await createImageBitmap(blob); eq([bmp.width, bmp.height], [240, 160]);
  });
  test('PNG export without canvas fails gracefully', async () => {
    await rejects(svgToPngBlob(sampleSvg(), {}, { document: { createElement: () => ({}) } }), 'unsupported');
  });
  test('canvasToPngBlob rejects a non-canvas', async () => { await rejects(canvasToPngBlob({}), 'unsupported'); });
  test('saveBlob downloads when sharing is not available', async () => {
    let clicked = null;
    const fakeDoc = { createElement: tag => tag === 'a' ? { download: '', click() { clicked = this.download; }, remove() {}, style: {} } : document.createElement(tag), body: { appendChild() {} } };
    const fakeURL = { createObjectURL: () => 'blob:test', revokeObjectURL() {} };
    const r = await saveBlob(new Blob(['x']), 'art.png', {}, { document: fakeDoc, URL: fakeURL, navigator: {} });
    eq(r, { ok: true, method: 'download' }); eq(clicked, 'art.png');
  });
  test('saveBlob uses the share sheet when asked and reports a cancel', async () => {
    const nav = { canShare: () => true, share: () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })), maxTouchPoints: 0 };
    eq(await saveBlob(new Blob(['x']), 'a.png', { forceShare: true }, { navigator: nav }), { ok: false, method: 'cancelled' });
    const nav2 = { canShare: () => true, share: () => Promise.resolve(), maxTouchPoints: 0 };
    eq(await saveBlob(new Blob(['x']), 'a.png', { forceShare: true }, { navigator: nav2 }), { ok: true, method: 'share' });
  });
  test('saveBlob with no way to save throws "unsupported"', async () => {
    await rejects(saveBlob(new Blob(['x']), 'a.png', {}, { document: { createElement: () => ({}) }, URL: null, navigator: {} }), 'unsupported');
  });
  test('saveBlob with nothing to save throws "no-artwork"', async () => { await rejects(saveBlob(null, 'a.png'), 'no-artwork'); });
});

/* ── fetch guard ── */
group('Fetch guard: errors, timeouts, cancelling', () => {
  const fast = { backoff: 5, timeout: 200 };
  test('returns a good answer', async () => {
    const f = fakeFetch([{ body: '{"stars":3}' }]);
    eq(await guardedJSON('https://relay.test/a', { ...fast, fetchImpl: f }), { stars: 3 });
    eq(f.calls[0].init.credentials, 'omit', 'never sends cookies');
  });
  test('times out a hanging request', async () => {
    const f = fakeFetch([{ hang: true }]);
    const t0 = performance.now();
    await rejects(guardedFetch('https://relay.test/a', { timeout: 60, fetchImpl: f }), 'timeout');
    ok(performance.now() - t0 < 1000, 'gave up quickly');
  });
  test('retries a timeout, then succeeds', async () => {
    const f = fakeFetch([{ hang: true }, { body: '[]' }]);
    let retried = 0;
    eq(await guardedJSON('https://relay.test/a', { timeout: 50, backoff: 5, retries: 2, fetchImpl: f, onRetry: () => retried++ }), []);
    eq([f.calls.length, retried], [2, 1]);
  });
  test('retries are bounded', async () => {
    const f = fakeFetch([{ status: 503 }]);
    const e = await rejects(guardedFetch('https://relay.test/a', { ...fast, retries: 2, fetchImpl: f }), 'http');
    eq([f.calls.length, e.status], [3, 503]);
  });
  test('retries cap at 5 even if asked for more', async () => {
    const f = fakeFetch([{ status: 500 }]);
    await rejects(guardedFetch('https://relay.test/a', { backoff: 1, timeout: 100, retries: 50, fetchImpl: f }), 'http');
    eq(f.calls.length, 6);
  });
  test('404 is an answer, not retried', async () => {
    const f = fakeFetch([{ status: 404 }]);
    await rejects(guardedFetch('https://relay.test/a', { ...fast, retries: 3, fetchImpl: f }), 'not-found');
    eq(f.calls.length, 1);
  });
  test('429 waits for Retry-After, then reports rate-limited', async () => {
    const f = fakeFetch([{ status: 429, headers: { 'Retry-After': '0' } }]);
    await rejects(guardedFetch('https://relay.test/a', { ...fast, retries: 1, fetchImpl: f }), 'rate-limited');
    eq(f.calls.length, 2);
  });
  test('other 4xx errors stop at once', async () => {
    const f = fakeFetch([{ status: 400 }]);
    const e = await rejects(guardedFetch('https://relay.test/a', { ...fast, retries: 3, fetchImpl: f }), 'http');
    eq([f.calls.length, e.status], [1, 400]);
  });
  test('network failure is reported', async () => {
    await rejects(guardedFetch('https://relay.test/a', { ...fast, fetchImpl: fakeFetch([{ networkError: true }]) }), 'network');
  });
  test('cancel during a request stops it at once', async () => {
    const ctl = new AbortController(), f = fakeFetch([{ hang: true }]);
    const p = guardedFetch('https://relay.test/a', { timeout: 5000, signal: ctl.signal, fetchImpl: f });
    setTimeout(() => ctl.abort(), 20);
    const t0 = performance.now();
    await rejects(p, 'cancelled');
    ok(performance.now() - t0 < 500, 'stopped quickly');
  });
  test('cancel during the pause between retries', async () => {
    const ctl = new AbortController(), f = fakeFetch([{ status: 503 }]);
    const p = guardedFetch('https://relay.test/a', { timeout: 200, backoff: 2000, retries: 3, signal: ctl.signal, fetchImpl: f });
    setTimeout(() => ctl.abort(), 40);
    await rejects(p, 'cancelled');
    eq(f.calls.length, 1, 'no further tries after cancel');
  });
  test('an already-cancelled signal sends nothing', async () => {
    const ctl = new AbortController(); ctl.abort(); const f = fakeFetch([{ body: '{}' }]);
    await rejects(guardedFetch('https://relay.test/a', { signal: ctl.signal, fetchImpl: f }), 'cancelled');
    eq(f.calls.length, 0);
  });
  test('only approved sources can be reached', async () => {
    const f = fakeFetch([{ body: '{}' }]);
    await rejects(guardedFetch('https://api.allorigins.win/raw?url=x', { allowedOrigins: ['https://relay.test'], fetchImpl: f }), 'blocked-host');
    eq(f.calls.length, 0, 'nothing was sent');
    await guardedFetch('https://relay.test/ok', { allowedOrigins: ['https://relay.test'], fetchImpl: f });
    eq(f.calls.length, 1);
  });
  test('bad JSON is reported as bad-data', async () => {
    await rejects(guardedJSON('https://relay.test/a', { ...fast, fetchImpl: fakeFetch([{ body: '<html>' }]) }), 'bad-data');
  });
  test('errors are WonderFetchError', async () => {
    const e = await rejects(guardedFetch('https://relay.test/a', { ...fast, fetchImpl: fakeFetch([{ status: 404 }]) }), 'not-found');
    ok(e instanceof WonderFetchError);
  });
  test('sleep can be cancelled', async () => {
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 10);
    await rejects(sleep(5000, ctl.signal), 'cancelled');
  });
});

/* ── share links ── */
group('Share links', () => {
  test('only allowed keys go in the link', () => {
    eq(buildShareUrl('/wonder-machine/word-galaxy/', { u: 'mica', top: 40, text: 'my private notes' }, { allow: ['u', 'top'], origin: 'https://magickmica.github.io' }),
      'https://magickmica.github.io/wonder-machine/word-galaxy/?u=mica&top=40');
  });
  test('over-long or empty values are dropped', () => {
    eq(buildShareUrl('/x/', { u: 'a'.repeat(500), p: '' }, { allow: ['u', 'p'], origin: 'https://e.test' }), 'https://e.test/x/');
  });
  test('reading a link keeps only allowed keys', () => eq(readShareParams('?u=mica&secret=1&top=20', { allow: ['u', 'top'] }), { u: 'mica', top: '20' }));
  test('copy falls back to manual when there is no clipboard', async () => eq(await copyText('x', { navigator: {} }), { ok: false, method: 'manual' }));
  test('copy uses the clipboard when it can', async () => {
    let got = null; const nav = { clipboard: { writeText: t => { got = t; return Promise.resolve(); } } };
    eq(await copyText('hello', { navigator: nav }), { ok: true, method: 'clipboard' }); eq(got, 'hello');
  });
});

/* ── registry ── */
group('Project registry', () => {
  test('the registry has no mistakes', () => eq(validateRegistry(), []));
  test('My Word Galaxy is first, in Beta, and links to its page', () => eq([PROJECTS[0].id, PROJECTS[0].status, projectHref(PROJECTS[0])], ['word-galaxy', 'beta', '/wonder-machine/word-galaxy/']));
  test('no card links to a page that does not exist yet', () => PROJECTS.forEach(p => {
    if (p.status === 'planned' || p.status === 'in-development') eq(projectHref(p), null, p.id);
  }));
  test('every linked route has a page', async () => {
    for (const p of PROJECTS) { const h = projectHref(p); if (h) { const r = await fetch('../' + h.slice('/wonder-machine/'.length)); eq(r.ok, true, h); } }
  });
  test('a live project with a route becomes a link', () => eq(projectHref({ route: '/wonder-machine/x/', status: 'live' }), '/wonder-machine/x/'));
  test('the validator catches bad entries', () => {
    const bad = [{ id: 'a', slug: 'Bad Slug', name: 'A', tagline: 't', category: 'nope', status: 'live', route: null, image: null, listed: 'yes' }];
    const problems = validateRegistry(bad);
    ok(problems.length >= 4, 'found ' + problems.length + ' problems: ' + problems.join('; '));
  });
  test('categories group listed projects', () => ok(projectsByCategory().every(c => c.projects.length > 0)));
});


/* ── My Word Galaxy: notes reader (pretend relay, no Substack) ── */
group('Word Galaxy: reading notes', () => {
  const PROFILE = { id: 77, handle: 'mica', name: 'Mica', photo_url: 'https://substackcdn.com/x.png', email: 'never-kept@example.com' };
  const note = (id, date, body, user = 77, handle = 'mica') => ({ comment: { id, date, body, user_id: user, handle } });
  // a pretend relay: answers by what the decoded Substack address asks for
  function relay(pages, opts = {}) {
    const calls = [];
    const f = (url, init = {}) => {
      calls.push(url);
      return new Promise((resolve, reject) => {
        if (init.signal && init.signal.aborted) { const e = new Error('a'); e.name = 'AbortError'; return reject(e); }
        const target = decodeURIComponent((url.split('?url=')[1] || '').split('&')[0]);
        let body, status = 200;
        if (/public_profile/.test(target)) { if (opts.missing) status = 404; else body = PROFILE; }
        else if (/reader\/feed/.test(target)) {
          const m = target.match(/cursor=([^&]+)/), i = m ? +decodeURIComponent(m[1]) : 0;
          if (opts.failAt === i) status = 503;
          else if (opts.hangAt === i) { if (init.signal) init.signal.addEventListener('abort', () => { const e = new Error('a'); e.name = 'AbortError'; reject(e); }); return; }
          else body = { items: pages[i] || [], nextCursor: i + 1 < pages.length ? String(i + 1) : null, pages: 8 };
        } else status = 404;
        setTimeout(() => resolve(new Response(body ? JSON.stringify(body) : 'x', { status })), 1);
      });
    };
    f.calls = calls; return f;
  }
  const P = [
    [note(1, '2026-11-02T10:00:00Z', 'Stardust and moons'), note(2, '2026-10-01T10:00:00Z', 'Moons again'), note(9, '2026-09-01T00:00:00Z', 'someone else', 5, 'other')],
    [note(3, '2026-03-01T10:00:00Z', 'Spring stardust'), note(3, '2026-03-01T10:00:00Z', 'Spring stardust'), note(4, '2025-12-30T10:00:00Z', 'last year')]
  ];
  test('collects only the person\'s own notes inside the year, once each', () => {
    const r = collectNotes(P[0].concat(P[1]), { id: 77, handle: 'mica' }, 2026);
    eq(r.notes.map(n => n.id), ['1', '2', '3']); eq(r.oldest, '2025-12-30T10:00:00Z');
  });
  test('reads every page until the year begins, through the relay only', async () => {
    forgetNotes();
    const f = relay(P), seen = [];
    const r = await readNotes({ ok: true, kind: 'handle', value: 'mica' }, { year: 2026, fetchImpl: f, onProgress: p => seen.push(p.notes) });
    eq(r.notes.length, 3); eq([r.partial, r.reachedStart], [false, true]); eq(r.profile, { id: 77, handle: 'mica', name: 'Mica', photo: 'https://substackcdn.com/x.png' });
    ok(f.calls.every(u => u.indexOf(RELAY + '/?url=') === 0), 'every request went to the relay');
    ok(f.calls.some(u => /slim=1&batch=8&until=2026-01-01/.test(u)), 'asks for slim batches that stop at the year start');
    ok(seen.length >= 2, 'reported progress');
  });
  test('only keeps what the galaxy needs (no extra profile fields)', async () => {
    forgetNotes();
    const r = await readNotes({ ok: true, kind: 'handle', value: 'mica' }, { year: 2026, fetchImpl: relay(P) });
    ok(!('email' in r.profile)); eq(Object.keys(r.notes[0]).sort(), ['date', 'id', 'text']);
  });
  test('the same sky twice in one visit asks only once', async () => {
    forgetNotes(); const f = relay(P);
    await readNotes({ ok: true, kind: 'handle', value: 'mica' }, { year: 2026, fetchImpl: f });
    const n = f.calls.length;
    await readNotes({ ok: true, kind: 'handle', value: 'mica' }, { year: 2026, fetchImpl: f });
    eq(f.calls.length, n);
  });
  test('a failure part-way keeps what was read and says it\'s partial', async () => {
    forgetNotes();
    const r = await readNotes({ ok: true, kind: 'handle', value: 'mica' }, { year: 2026, fetchImpl: relay(P, { failAt: 1 }) });
    eq([r.notes.length, r.partial, r.reachedStart], [2, true, false]);
  });
  test('an unknown handle is "not-found"', async () => {
    forgetNotes();
    await rejects(readNotes({ ok: true, kind: 'handle', value: 'nobody' }, { year: 2026, fetchImpl: relay(P, { missing: true }) }), 'not-found');
  });
  test('Cancel stops a slow read', async () => {
    forgetNotes(); const ctl = new AbortController();
    const p = readNotes({ ok: true, kind: 'handle', value: 'mica' }, { year: 2026, signal: ctl.signal, fetchImpl: relay(P, { hangAt: 1 }) });
    setTimeout(() => ctl.abort(), 60);
    await rejects(p, 'cancelled');
  });
  test('year rules: early January means last year; odd years are refused', () => {
    eq(defaultYear(new Date(2027, 0, 10)), 2026); eq(defaultYear(new Date(2027, 0, 20)), 2027);
    eq(validYear('2019'), null); eq(validYear('abc'), null); eq(validYear(2024), 2024);
  });
});

/* ── My Word Galaxy: analysis and artwork ── */
group('Word Galaxy: galaxy artwork', () => {
  let sample = null;
  const texts = async () => sample || (sample = (await (await fetch('../word-galaxy/sample-notes.json')).json()).notes.map(n => n.text));
  test('the sample notes make a full galaxy', async () => {
    const A = analyse(await texts(), { top: 40 });
    eq(A.words.length, 40); ok(A.count.docs >= 300, 'read the sample');
  });
  test('same words, same galaxy', async () => {
    const A = analyse(await texts(), { top: 40 });
    eq(layout(A.words, 'mica'), layout(A.words, 'mica'));
    ok(JSON.stringify(layout(A.words, 'mica')) !== JSON.stringify(layout(A.words, 'someone')), 'a different seed changes the sky');
  });
  for (const top of [20, 40, 60]) test('no labels overlap and all stay in the sky (top ' + top + ')', async () => {
    const L = layout(analyse(await texts(), { top }).words, 'check');
    L.stars.forEach((a, i) => {
      ok(a.box.x0 >= 0 && a.box.x1 <= SIZE && a.box.y0 >= 0 && a.box.y1 <= SIZE, a.word + ' is inside');
      L.stars.slice(i + 1).forEach(b => ok(a.box.x1 < b.box.x0 || a.box.x0 > b.box.x1 || a.box.y1 < b.box.y0 || a.box.y0 > b.box.y1, a.word + ' overlaps ' + b.word));
    });
    ok(L.stars.length + L.hidden.length === top, 'every word is placed or listed as hidden');
    ok(L.stars.length >= top * 0.8, 'most words fit (' + L.stars.length + ')');
  });
  test('phone mode: 20 big, readable words still fit without overlapping', async () => {
    const L = layout(analyse(await texts(), { top: 20 }).words, 'phone', { fsMin: 26, fsMax: 60 });
    ok(L.stars.length >= 17, 'fit ' + L.stars.length + ' of 20');
    ok(L.stars.every(s => s.fs >= 26), 'every label at least 26 units (about 9px on a 360px screen)');
    L.stars.forEach((a, i) => L.stars.slice(i + 1).forEach(b => ok(a.box.x1 < b.box.x0 || a.box.x0 > b.box.x1 || a.box.y1 < b.box.y0 || a.box.y0 > b.box.y1, a.word + ' overlaps ' + b.word)));
  });
  test('bigger counts make bigger stars', async () => {
    const L = layout(analyse(await texts(), { top: 40 }).words, 'size');
    ok(L.stars[0].r >= L.stars[L.stars.length - 1].r && L.stars[0].fs > L.stars[L.stars.length - 1].fs);
  });
  test('counting by notes vs by total uses', () => {
    const A1 = analyse(['moon moon moon moon', 'star', 'star'], { countBy: 'docs' }), A2 = analyse(['moon moon moon moon', 'star', 'star'], { countBy: 'uses' });
    eq(A1.words.map(w => w.word), ['star', 'moon']); eq(A2.words.map(w => w.word), ['moon', 'star']);
  });
  test('findings explain themselves and stay stable', () => {
    const A = analyse(['crystalline stardust moon', 'crystalline moon', 'moon glitter', 'glitter stardust moon', 'moon wonderland'], { top: 10 });
    const F = findings(A, 'x'); eq(F.signature.word, 'moon'); eq(findings(A, 'x'), F); ok(F.title.length > 3);
  });
  test('words are escaped in the artwork', () => {
    const svg = renderSVG(layout([{ word: 'a<b>"c', value: 2, uses: 2, docs: 2 }, { word: 'moon', value: 1, uses: 1, docs: 1 }], 's'), 'aurora');
    ok(!svg.includes('<b>') && svg.includes('a&lt;b&gt;&quot;c'));
  });
  test('the SVG is valid and every star can be reached by keyboard', async () => {
    const L = layout(analyse(await texts(), { top: 40 }).words, 'k');
    const doc = new DOMParser().parseFromString(renderSVG(L, 'rose'), 'image/svg+xml');
    ok(!doc.querySelector('parsererror'), 'parses');
    eq(doc.querySelectorAll('[tabindex="0"][role="button"][aria-label]').length, L.stars.length);
  });
  test('the PNG card is 1080 x 1350 and has the galaxy in it', async () => {
    const L = layout(analyse(await texts(), { top: 40 }).words, 'card');
    const c = drawCard(document.createElement('canvas'), L, 'deepsea', { title: 'Test', top: [{ word: 'moon' }], line: '@x', year: 2026 });
    eq([c.width, c.height], [1080, 1350]);
    const px = c.getContext('2d').getImageData(540, 120 + 540, 1, 1).data; ok(px[0] + px[1] + px[2] > 60, 'the bright core is drawn');
  });
});

/* ── Cosmic Question Machine ── */
group('Cosmic Question Machine', () => {
  const all = allQuestions();
  test('every drawer has questions, and every question ends with "?"', () => {
    ok(DRAWERS.length === 6 && DRAWERS.every(d => d.questions.length >= 12));
    all.forEach(q => ok(/\?$/.test(q.text), q.text));
  });
  test('no duplicate questions', () => eq(new Set(all.map(q => q.text.toLowerCase())).size, all.length));
  test('question of the day is the same all day, and changes by date', () => {
    eq(questionOfTheDay(new Date(2026, 11, 13, 8)), questionOfTheDay(new Date(2026, 11, 13, 23)));
    const week = new Set([...Array(7)].map((_, i) => questionOfTheDay(new Date(2026, 11, 13 + i)).id)); ok(week.size >= 5, 'varies over a week');
  });
  test('the bag gives every question once before repeating', () => {
    const bag = createBag(['joys', 'memory'], 'seed'), seen = new Set();
    for (let i = 0; i < bag.size; i++) seen.add(bag.draw().id);
    eq(seen.size, bag.size);
  });
  test('never the same question twice in a row, even across refills', () => {
    const bag = createBag(['wonder'], 7); let prev = null;
    for (let i = 0; i < 200; i++) { const q = bag.draw(); ok(q.id !== prev, 'repeat at ' + i); prev = q.id; }
  });
  test('only chosen drawers are used; none chosen gives nothing', () => {
    const bag = createBag(['future'], 1); for (let i = 0; i < 30; i++) eq(bag.draw().drawer, 'future');
    eq(createBag([], 1).draw(), null);
  });
});

/* ── Vocabulary Garden ── */
group('Vocabulary Garden', () => {
  const texts = []; for (let i = 0; i < 30; i++) texts.push('moonlight garden ' + (i % 2 ? 'starlight wonder' : 'crystal ocean') + ' magic number' + (i % 5 ? ' wonderful kaleidoscope' : ''));
  test('a word always grows the same flower', () => { eq(JSON.stringify(flowerFor('moon')), JSON.stringify(flowerFor('moon'))); ok(new Set(['a','moon','star','tea','ocean','light','dream','wonder'].map(w => flowerFor(w).kind)).size >= 3); });
  test('grows the top words, tallest first, with a title', () => {
    const G = growGarden(texts, { top: 24 }); ok(G.words.length >= 5); eq(G.finds.tallest, G.words[0]); ok(G.finds.title.length > 3);
  });
  test('the rare bloom is a long word outside the top three', () => { const G = growGarden(texts); ok(!G.finds.rare || (G.finds.rare.word.length >= 8 && G.words.indexOf(G.finds.rare) >= 3)); });
  test('freshest sprout uses dates when given', () => {
    const dated = texts.map((t, i) => ({ date: '2026-0' + (1 + (i % 6)) + '-10', text: t }));
    for (let d = 10; d < 16; d++) dated.push({ date: '2026-12-' + d, text: 'sprout garden' });
    const G = growGarden(dated.map(d => d.text), { dated }); ok(G.finds.fresh, 'has a fresh word'); eq(G.finds.fresh.word, 'sprout');
  });
  test('plants stay inside the scene, labels do not overlap within a bed', () => {
    const many = []; for (let i = 0; i < 80; i++) many.push(['alpha','bravo','charlie','delta','echo','foxtrot','golf','hotel','india','juliet','kilo','lima','mike','november','oscar','papa','quebec','romeo','sierra','tango','uniform','victor','whiskey','xray','yankee','zulu','amber','birch','cedar','dahlia','elm','fern','ginger','holly','iris','jasmine'].slice(0, 36 - (i % 30)).join(' '));
    [false, true].forEach(compact => { const G = growGarden(many, { top: compact ? 15 : 36 }); const L = plant(G.words, 's', { compact });
      L.plants.forEach(p => ok(p.x > 20 && p.x < 980 && p.groundY - p.stem - p.head * 1.3 > 0, p.word));
      [0, 1, 2].forEach(b => { const row = L.plants.filter(p => p.bed === b).sort((a, c) => a.x - c.x); for (let i = 1; i < row.length; i++) { const a = row[i - 1], c = row[i]; ok(a.x + a.word.length * a.fs * 0.3 <= c.x - c.word.length * c.fs * 0.3 + 6, a.word + '/' + c.word + (compact ? ' compact' : '')); } }); });
  });
  test('scene and card are valid SVG; words are escaped', () => {
    const G = growGarden(['<b>&amp; tag</b> rose rose', 'rose <b>', 'tulip rose'], { top: 15 }); const L = plant(G.words, 'x');
    const parse = s => new DOMParser().parseFromString(s, 'image/svg+xml');
    ok(!parse(renderGarden(L, 'night')).querySelector('parsererror')); ok(!parse(renderGardenCard(L, 'morning', { title: 'T & "q"', line: 'l', top: ['a'] })).querySelector('parsererror'));
  });
  test('pasted writing splits at blank lines', () => { eq(splitPaste('one\n\n two \n\n\n three\nstill three'), ['one', 'two', 'three\nstill three']); eq(splitPaste('   '), []); });
});

/* ── Year in Words ── */
group('Year in Words', () => {
  const dated = [];
  for (let m = 0; m < 12; m++) for (let i = 0; i < 10; i++) {
    const words = ['moon tea', 'garden ' + (m < 6 ? 'snow' : 'harvest'), 'month' + 'abcdefghijkl'[m] + 'word glimmer'][i % 3];
    dated.push({ date: '2026-' + String(m + 1).padStart(2, '0') + '-' + String(i + 1).padStart(2, '0'), text: words + ' ' + (m === 4 ? 'maypole maypole' : '') });
  }
  dated.push({ date: '2025-12-31', text: 'outside outside' });
  const Y = readYear(dated, 2026);
  test('only notes from the chosen year are read', () => { eq(Y.notes, 120); ok(!Y.count.words.some(w => w.word === 'outside')); });
  test('every month gets a distinct word when it can', () => { const ws = Y.months.map(m => m.word && m.word.word).filter(Boolean); eq(ws.length, 12); eq(new Set(ws).size, 12); });
  test('a month\'s own word wins that month', () => eq(Y.months[4].word.word, 'maypole'));
  test('steadiest word appears in all 12 months', () => { ok(['moon', 'tea', 'garden', 'glimmer'].includes(Y.steady.word)); eq(Y.steady.months, 12); });
  test('late bloomer grew in the second half', () => eq(Y.breakout.word, 'harvest'));
  test('quiet months are handled', () => { const Q = readYear(dated.filter(n => !n.date.startsWith('2026-03')), 2026); eq(Q.months[2].notes, 0); eq(Q.months[2].word, null); });
  test('keepsake is valid 1080 × 1350 SVG', () => { const d = new DOMParser().parseFromString(renderKeepsake(Y, { who: '@a&b' }), 'image/svg+xml'); ok(!d.querySelector('parsererror')); eq(d.documentElement.getAttribute('height'), '1350'); });
});

/* ── Creator Arcade Card ── */
group('Creator Arcade Card', () => {
  const texts = []; for (let i = 0; i < 60; i++) texts.push('moonlight garden ' + (i % 3 ? 'kaleidoscope' : 'tea') + (i % 4 ? '?' : '!') + ' wonder');
  const src = { kind: 'notes', handle: 'tester', label: 'Tess <T>', texts, dated: texts.map((t, i) => ({ date: '2026-03-' + String(1 + (i % 20)).padStart(2, '0'), text: t })) };
  test('same notes give the same card', () => eq(JSON.stringify(buildCard(src)), JSON.stringify(buildCard(src))));
  test('stats are 1–99 and say how they were counted', () => { const C = buildCard(src); ok(C.stats.length === 5); C.stats.forEach(s => ok(s.value >= 1 && s.value <= 99 && s.how.length > 5, s.key)); });
  test('curiosity follows question marks', () => { const C = buildCard(src); eq(C.stats[0].how, '75% of notes ask a question'); });
  test('streak counts consecutive days', () => { eq(longestStreak(['2026-01-01', '2026-01-02', '2026-01-02', '2026-01-04', '2026-01-05', '2026-01-06']), 3); eq(longestStreak([]), 0); });
  test('rarity tiers', () => { eq(rarity(10), 'Common'); eq(rarity(50), 'Rare'); eq(rarity(200), 'Holo'); eq(rarity(5000), 'Cosmic Holo'); });
  test('pasted writing: no streak, anonymous name', () => { const C = buildCard({ kind: 'paste', texts }); eq(C.name, 'Mystery Writer'); ok(!C.stats.some(s => s.key === 'streak')); });
  test('too little writing gives no card', () => eq(buildCard({ kind: 'paste', texts: ['hi'] }), null));
  test('card SVG is valid and escapes the name', () => { const svg = renderArcadeCard(buildCard(src)); ok(svg.includes('Tess &lt;T&gt;')); ok(!new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')); });
});

/* ── Our Constellation ── */
group('Our Constellation', () => {
  const A = [], B = [];
  for (let i = 0; i < 30; i++) { A.push('moon tea garden ' + (i % 2 ? 'violin' : 'harbor')); B.push('moon tea ' + (i % 2 ? 'volcano' : 'meadow') + ' pixel'); }
  const C = compare(A, B);
  test('shared words are on both sides', () => { const ws = C.both.map(w => w.word).sort(); eq(ws, ['moon', 'tea']); eq(C.overlap, 2); });
  test('solo words belong to one side only', () => { ok(C.onlyA.some(w => w.word === 'violin')); ok(!C.onlyA.some(w => w.word === 'pixel')); ok(C.onlyB.some(w => w.word === 'pixel')); });
  test('stars stay in their region and never overlap', () => {
    [false, true].forEach(compact => { const S = placeStars(C, 'x', { compact });
      S.stars.forEach(s => { ok(s.x > 0 && s.x < S.W && s.y > 0 && s.y < S.H);
        if (!compact) ok(s.who === 'a' ? s.x < 350 : s.who === 'b' ? s.x > 650 : s.x >= 350 && s.x <= 650, s.word + ' region'); });
      const bx = S.stars.map(s => ({ x0: s.x - s.word.length * s.fs * 0.3, x1: s.x + s.word.length * s.fs * 0.3, y0: s.y - s.fs * 1.2 - 14, y1: s.y }));
      for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) ok(bx[i].x1 < bx[j].x0 || bx[i].x0 > bx[j].x1 || bx[i].y1 < bx[j].y0 || bx[i].y0 > bx[j].y1, 'overlap ' + i + '/' + j); });
  });
  test('the constellation joins every shared star', () => { const S = placeStars(C, 'x'); eq(S.path.length, S.stars.filter(s => s.who === 'both').length); });
  test('nothing in common still draws, with a gentle title', () => { const D = compare(['apple pear plum', 'apple pear'], ['rocket comet orbit', 'rocket comet']); eq(D.both.length, 0); eq(D.title, 'Two Distant Skies'); });
  test('sky and poster are valid SVG; names escaped', () => { const S = placeStars(C, 'x'), names = { a: '@a<b>', b: 'x&y' };
    ok(!new DOMParser().parseFromString(renderSky(S, names), 'image/svg+xml').querySelector('parsererror'));
    ok(!new DOMParser().parseFromString(renderPoster(S, names, { title: 'T', line: 'a & b' }), 'image/svg+xml').querySelector('parsererror')); });
});

/* ── Imagination Park ── */
group('Imagination Park', () => {
  const A = { sky: 'midnight', feel: 'dreamy', era: 'y1999', snack: 'cotton', sound: 'synth', keep: 'postcards' };
  test('same answers and name give the same park', () => eq(JSON.stringify(buildPark(A, 'Mica')), JSON.stringify(buildPark(A, 'Mica'))));
  test('a different answer changes the park', () => ok(JSON.stringify(buildPark(A)) !== JSON.stringify(buildPark({ ...A, snack: 'popcorn' }))));
  test('six rides with unique names', () => { const p = buildPark(A); eq(p.attractions.length, 6); eq(new Set(p.attractions.map(a => a.name)).size, 6); });
  test('every possible answer set builds (all 4096)', () => {
    const ids = IP_Q.map(q => q.options.map(o => o.id)); let n = 0;
    const walk = (i, a) => { if (i === ids.length) { const p = buildPark(a); ok(p.attractions.length === 6 && new Set(p.attractions.map(x => x.name)).size === 6, JSON.stringify(a)); n++; return; } ids[i].forEach(v => walk(i + 1, { ...a, [IP_Q[i].id]: v })); };
    walk(0, {}); eq(n, 4096);
  });
  test('missing or unknown answers are refused', () => { ok(!validAnswers({ ...A, sky: 'noon' })); ok(!validAnswers({ sky: 'dawn' })); let threw = false; try { buildPark({}); } catch (e) { threw = true; } ok(threw); });
  test('names are cleaned, capped, and escaped in the map', () => {
    eq(cleanName('  <b>Hi</b>  there '), 'bHi/b there'); eq(cleanName('x'.repeat(60)).length, 24);
    const p = buildPark(A, 'Tom & "Jo"'); ok(p.name.startsWith('Tom & "Jo"’s')); ok(!renderMap(p).includes('Tom & "'));
    ok(renderCard(p).includes('Tom &amp; &quot;Jo&quot;'));
  });
  test('map and card are valid SVG', () => {
    const p = buildPark(A, 'Mica'), parse = s => new DOMParser().parseFromString(s, 'image/svg+xml');
    ok(!parse(renderMap(p)).querySelector('parsererror')); const c = parse(renderCard(p)); ok(!c.querySelector('parsererror'));
    eq(c.documentElement.getAttribute('width'), '1080'); eq(c.documentElement.getAttribute('height'), '1350');
  });
  test('labels wrap to at most two lines; spots stay inside the map', () => {
    ok(labelLines('Short').length === 1); ok(labelLines('Dial-Up Cotton Candy Mirror Maze').length === 2);
    mapSpots(6).forEach(s => ok(s.x > 100 && s.x < 900 && s.y > 150 && s.y < 680));
  });
  test('surprise answers are always valid', () => { for (let i = 0; i < 50; i++) ok(validAnswers(randomAnswers(i))); });
});

/* ── run ── */
async function run() {
  const results = document.getElementById('results'), summary = document.getElementById('summary');
  let pass = 0, fail = 0;
  const report = [];
  for (const g of groups) {
    const list = document.createElement('ul'); list.className = 't-list';
    const sec = document.createElement('section'); sec.className = 't-group';
    const h = document.createElement('h2'); h.textContent = g.name; sec.append(h, list); results.append(sec);
    for (const t of g.tests) {
      const li = document.createElement('li'), mark = document.createElement('span'), name = document.createElement('span');
      name.textContent = t.name;
      try { await t.fn(); pass++; mark.className = 'ok'; mark.textContent = 'PASS'; report.push({ group: g.name, name: t.name, pass: true }); }
      catch (e) {
        fail++; mark.className = 'no'; mark.textContent = 'FAIL';
        const why = document.createElement('span'); why.className = 'why'; why.textContent = e && e.message || String(e); name.append(why);
        report.push({ group: g.name, name: t.name, pass: false, error: String(e && e.message || e) });
      }
      li.append(mark, name); list.append(li);
    }
  }
  summary.textContent = fail ? fail + ' of ' + (pass + fail) + ' tests failed.' : 'All ' + pass + ' tests passed.';
  summary.dataset.state = fail ? 'fail' : 'pass';
  document.body.dataset.pass = pass; document.body.dataset.fail = fail; document.body.dataset.done = '1';
  window.__WM_TESTS__ = report;
}
run();

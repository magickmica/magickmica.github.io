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
  test('My Word Galaxy is first and In Development', () => eq([PROJECTS[0].id, PROJECTS[0].status], ['word-galaxy', 'in-development']));
  test('no card links to a page that does not exist yet', () => PROJECTS.forEach(p => {
    if (p.status === 'planned' || p.status === 'in-development') eq(projectHref(p), null, p.id);
  }));
  test('a live project with a route becomes a link', () => eq(projectHref({ route: '/wonder-machine/x/', status: 'live' }), '/wonder-machine/x/'));
  test('the validator catches bad entries', () => {
    const bad = [{ id: 'a', slug: 'Bad Slug', name: 'A', tagline: 't', category: 'nope', status: 'live', route: null, image: null, listed: 'yes' }];
    const problems = validateRegistry(bad);
    ok(problems.length >= 4, 'found ' + problems.length + ' problems: ' + problems.join('; '));
  });
  test('categories group listed projects', () => ok(projectsByCategory().every(c => c.projects.length > 0)));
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

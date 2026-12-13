/* ============================================================
   THE WONDER MACHINE · FETCH GUARD           shared/fetch-guard.js
   ------------------------------------------------------------
   A careful wrapper around fetch(): a timeout on every try, a
   small number of polite retries with growing pauses, a Cancel
   that works at any moment, and errors a page can explain.

   This file makes no requests by itself. It only guards the
   requests a project asks for.

     const ctl = new AbortController();
     const res = await guardedFetch(url, {
       timeout: 12000,          // ms per try
       retries: 2,              // extra tries after the first (max 5)
       backoff: 600,            // first pause in ms; doubles each try
       signal: ctl.signal,      // ctl.abort() cancels immediately
       allowedOrigins: ['https://wrapped-relay.magickmica.workers.dev'],
       onRetry: ({ attempt, wait, error }) => {}
     });
     const data = await guardedJSON(url, sameOptions);

   Every failure is a WonderFetchError with .kind:
     'timeout'       no answer in time (after all retries)
     'cancelled'     the visitor (or page) cancelled
     'network'       couldn't connect at all
     'rate-limited'  HTTP 429, after retries
     'not-found'     HTTP 404 (never retried: it's an answer)
     'http'          any other non-OK status (.status holds it)
     'bad-data'      guardedJSON got something that isn't JSON
     'blocked-host'  the URL isn't on allowedOrigins (nothing was sent)
   ============================================================ */

export class WonderFetchError extends Error {
  constructor(kind, message, extra) {
    super(message || kind);
    this.name = 'WonderFetchError';
    this.kind = kind;
    Object.assign(this, extra || {});
  }
}

const MAX_RETRIES = 5, MAX_WAIT = 15000;

/** A pause that ends early (and rejects) if the signal is aborted. */
export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) return reject(new WonderFetchError('cancelled', 'Cancelled'));
    const t = setTimeout(done, ms);
    function done() { if (signal) signal.removeEventListener('abort', stop); resolve(); }
    function stop() { clearTimeout(t); reject(new WonderFetchError('cancelled', 'Cancelled')); }
    if (signal) signal.addEventListener('abort', stop, { once: true });
  });
}

function originOf(url) {
  try { return new URL(url, typeof location !== 'undefined' ? location.href : undefined).origin; } catch (e) { return null; }
}

function retryAfterMs(res) {
  const h = res && res.headers && res.headers.get && res.headers.get('Retry-After');
  if (!h) return null;
  const s = Number(h);
  if (isFinite(s)) return s * 1000;
  const d = Date.parse(h);
  return isFinite(d) ? Math.max(0, d - Date.now()) : null;
}

/** One try with its own timeout, linked to the caller's cancel signal. */
async function attempt(url, init, timeout, outer, fetchImpl) {
  const ctl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, timeout);
  const relay = () => ctl.abort();
  if (outer) outer.addEventListener('abort', relay, { once: true });
  try {
    return await fetchImpl(url, { ...init, signal: ctl.signal });
  } catch (e) {
    if (outer && outer.aborted) throw new WonderFetchError('cancelled', 'Cancelled');
    if (timedOut) throw new WonderFetchError('timeout', 'No answer after ' + Math.round(timeout / 1000) + ' seconds');
    throw new WonderFetchError('network', 'Couldn’t connect', { cause: e });
  } finally {
    clearTimeout(timer);
    if (outer) outer.removeEventListener('abort', relay);
  }
}

export async function guardedFetch(url, opts = {}) {
  const {
    timeout = 12000, retries = 0, backoff = 600, signal = null,
    allowedOrigins = null, onRetry = null, init = {},
    fetchImpl = (typeof fetch === 'function' ? fetch.bind(globalThis) : null)
  } = opts;
  if (!fetchImpl) throw new WonderFetchError('network', 'This browser can’t make requests');
  if (allowedOrigins && allowedOrigins.indexOf(originOf(url)) < 0) {
    throw new WonderFetchError('blocked-host', 'Not an approved data source: ' + originOf(url));
  }
  if (signal && signal.aborted) throw new WonderFetchError('cancelled', 'Cancelled');

  const tries = 1 + Math.max(0, Math.min(MAX_RETRIES, retries | 0));
  let last;
  for (let i = 0; i < tries; i++) {
    let res = null, wait = backoff * Math.pow(2, i);
    try {
      res = await attempt(url, { credentials: 'omit', ...init }, timeout, signal, fetchImpl);
    } catch (e) {
      if (e.kind === 'cancelled') throw e;
      last = e;                                   // timeout / network: try again
    }
    if (res) {
      if (res.ok) return res;
      if (res.status === 404) throw new WonderFetchError('not-found', 'Not found', { status: 404 });
      if (res.status === 429) {
        last = new WonderFetchError('rate-limited', 'Too many requests right now', { status: 429 });
        const ra = retryAfterMs(res);
        if (ra != null) wait = ra;
      } else if (res.status >= 500) {
        last = new WonderFetchError('http', 'The source answered HTTP ' + res.status, { status: res.status });
      } else {
        throw new WonderFetchError('http', 'The source answered HTTP ' + res.status, { status: res.status });
      }
    }
    if (i < tries - 1) {
      wait = Math.min(MAX_WAIT, wait);
      if (onRetry) { try { onRetry({ attempt: i + 1, wait, error: last }); } catch (e) {} }
      await sleep(wait, signal);
    }
  }
  throw last;
}

export async function guardedJSON(url, opts = {}) {
  const res = await guardedFetch(url, opts);
  const text = await res.text();
  try { return JSON.parse(text); }
  catch (e) { throw new WonderFetchError('bad-data', 'The answer wasn’t readable data'); }
}

/** Friendly words for each failure, for pages to show. */
export const FETCH_MESSAGES = Object.freeze({
  'timeout': 'This universe is taking the scenic route. Try again in a minute.',
  'cancelled': 'Stopped. Ready when you are.',
  'network': 'The signal didn’t reach the machine. Check your connection and try again.',
  'rate-limited': 'The machine is very busy right now. Give it a minute, then try again.',
  'not-found': 'We couldn’t find that. Check the spelling and try again.',
  'http': 'The source had a hiccup. Try again in a minute.',
  'bad-data': 'The source sent back something unexpected. Try again in a minute.',
  'blocked-host': 'This project tried to reach a source it isn’t allowed to use.'
});

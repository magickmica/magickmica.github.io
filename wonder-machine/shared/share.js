/* ============================================================
   THE WONDER MACHINE · SHARE LINKS                shared/share.js
   ------------------------------------------------------------
   Share links carry SETTINGS only (a handle, a palette, a count),
   never the visitor's source text. Each project lists exactly
   which keys it allows; anything else is dropped.

     buildShareUrl('/wonder-machine/word-galaxy/', { u: 'mica', top: 40 },
                   { allow: ['u', 'top'] })
       -> 'https://magickmica.github.io/wonder-machine/word-galaxy/?u=mica&top=40'
     readShareParams(location.search, { allow: ['u', 'top'] })
       -> { u: 'mica', top: '40' }
     copyText(text)   -> { ok: true, method: 'clipboard' } or { ok: false, method: 'manual' }
     shareLink({ url, title })  native share sheet, else copy
   ============================================================ */

export const SHARE_VALUE_MAX = 120;

function cleanValue(v) {
  if (v == null || v === false) return null;
  const s = String(v).replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return s && s.length <= SHARE_VALUE_MAX ? s : null;
}

export function buildShareUrl(path, params = {}, opts = {}) {
  const allow = opts.allow || [];
  const base = opts.origin || (typeof location !== 'undefined' ? location.origin : 'https://magickmica.github.io');
  const url = new URL(path || '', base + '/');
  url.search = '';
  allow.forEach(k => { const v = cleanValue(params[k]); if (v != null) url.searchParams.set(k, v); });
  url.hash = '';
  return url.href;
}

export function readShareParams(search, opts = {}) {
  const allow = opts.allow || [], out = {};
  let sp;
  try { sp = new URLSearchParams(search || ''); } catch (e) { return out; }
  allow.forEach(k => { const v = cleanValue(sp.get(k)); if (v != null) out[k] = v; });
  return out;
}

/** Copy to the clipboard. Never uses prompt(); on failure the page shows the link to copy by hand. */
export async function copyText(text, env = {}) {
  const nav = env.navigator || (typeof navigator !== 'undefined' ? navigator : {});
  if (nav.clipboard && typeof nav.clipboard.writeText === 'function') {
    try { await nav.clipboard.writeText(String(text)); return { ok: true, method: 'clipboard' }; } catch (e) {}
  }
  return { ok: false, method: 'manual' };
}

export async function shareLink({ url, title, text } = {}, env = {}) {
  const nav = env.navigator || (typeof navigator !== 'undefined' ? navigator : {});
  if (typeof nav.share === 'function') {
    try { await nav.share({ url, title, text }); return { ok: true, method: 'share' }; }
    catch (e) { if (e && e.name === 'AbortError') return { ok: false, method: 'cancelled' }; }
  }
  return copyText(url, env);
}

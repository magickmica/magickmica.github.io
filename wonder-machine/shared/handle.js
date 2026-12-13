/* ============================================================
   THE WONDER MACHINE · HANDLE PARSING            shared/handle.js
   ------------------------------------------------------------
   Turns whatever a visitor types into a clean, validated
   Substack identity, WITHOUT fetching anything.

   parseHandle(input) returns one of:
     { ok: true,  kind: 'handle',      value: 'mica' }
     { ok: true,  kind: 'publication', value: 'magickmica' }   // name.substack.com
     { ok: true,  kind: 'profile-id',  value: '12345' }        // substack.com/profile/12345-name
     { ok: false, error: 'empty' | 'too-long' | 'invalid-characters'
                       | 'custom-domain' | 'unsupported-url', message }

   Accepted shapes:
     mica · @mica · substack.com/@mica · https://substack.com/@mica/notes
     open.substack.com/@mica · magickmica.substack.com/p/anything
     substack.com/profile/12345-mica
   ============================================================ */

export const HANDLE_MAX = 64;
const VALID = /^[a-z0-9_][a-z0-9_.-]*$/;
const COMMON_ENDINGS = /\.(com|net|org|io|co|me|art|blog|news|xyz|app|dev|page|site|online|uk|us|ca|au|de|fr)$/i;
const RESERVED_SUBDOMAINS = { www: 1, open: 1, on: 1, api: 1, cdn: 1, support: 1 };

export const HANDLE_MESSAGES = Object.freeze({
  'empty': 'Type a Substack handle to begin.',
  'too-long': 'That handle is longer than Substack allows.',
  'invalid-characters': 'Handles use letters, numbers, dots, dashes and underscores only.',
  'custom-domain': 'Custom domains can’t be looked up yet. Try your @handle instead.',
  'unsupported-url': 'That link isn’t a Substack profile. Try your @handle instead.'
});

function fail(error) { return { ok: false, error, message: HANDLE_MESSAGES[error] }; }

function checkName(name, kind) {
  name = name.toLowerCase();
  if (!name) return fail('empty');
  if (name.length > HANDLE_MAX) return fail('too-long');
  if (!VALID.test(name)) return fail('invalid-characters');
  return { ok: true, kind, value: name };
}

export function parseHandle(input) {
  let v = String(input == null ? '' : input).trim();
  if (!v) return fail('empty');

  // Looks like a link? Parse it as one. A link has a scheme, a path, "www.",
  // a substack.com host, or ends in a common web ending. "jo.writes" stays a handle.
  const looksLikeLink = !/^@/.test(v) && /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/|$|\?|#)/i.test(v) &&
    (/^https?:\/\//i.test(v) || /^www\./i.test(v) || /\.[a-z]{2,}\//i.test(v) || /substack\.com\b/i.test(v) || COMMON_ENDINGS.test(v));
  if (looksLikeLink) {
    let url;
    try { url = new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v); } catch (e) { return fail('unsupported-url'); }
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const path = decodeURIComponent(url.pathname);

    if (host === 'substack.com' || host === 'open.substack.com') {
      let m = path.match(/^\/@([^\/?#]+)/);
      if (m) return checkName(m[1], 'handle');
      m = path.match(/^\/profile\/(\d+)(?:-[^\/]*)?/);
      if (m) return { ok: true, kind: 'profile-id', value: m[1] };
      return fail('unsupported-url');
    }
    const sub = host.match(/^([a-z0-9-]+)\.substack\.com$/);
    if (sub) return RESERVED_SUBDOMAINS[sub[1]] ? fail('unsupported-url') : checkName(sub[1], 'publication');
    return fail('custom-domain');
  }

  // Plain text: "@mica", "mica", "mica/notes" (trailing junk dropped).
  v = v.replace(/^@+/, '').replace(/[\/?#].*$/, '').trim();
  if (/\s/.test(v)) return fail('invalid-characters');
  return checkName(v, 'handle');
}

/** Convenience: the clean handle string, or null if the input isn't a plain handle. */
export function normalizeHandle(input) {
  const r = parseHandle(input);
  return r.ok && r.kind === 'handle' ? r.value : null;
}

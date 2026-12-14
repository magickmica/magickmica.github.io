/* ============================================================
   THE WONDER MACHINE · EXPORT                    shared/export.js
   ------------------------------------------------------------
   Turns a finished artwork into a file the visitor keeps.
   Everything happens in the browser; nothing is uploaded.

     exportCapabilities()             what this browser can do
     safeFilename('My Galaxy!', 'png') -> 'my-galaxy.png'
     svgToString(svgElement)           standalone SVG markup
     svgToBlob(svgElement)             SVG file
     svgToPngBlob(svgElement, { scale: 2, background: '#040509' })
     canvasToPngBlob(canvas)
     saveBlob(blob, filename, { preferShare: true })
       -> { ok: true,  method: 'share' | 'download' }
       -> { ok: false, method: 'cancelled' }        visitor closed the share sheet
       -> throws ExportError('unsupported')         nothing could save it

   Each function takes an optional last argument `env` so tests
   can pretend a capability is missing: { document, navigator,
   URL, XMLSerializer, Image }. Pages never need to pass it.

   Known limit (tested in Phase 2): web fonts used inside an SVG
   don't load when the SVG is drawn into a PNG. Projects should
   draw PNG text with system fonts, or inline the font, or draw
   their art straight onto a canvas instead.
   ============================================================ */

export class ExportError extends Error {
  constructor(kind, message) { super(message || kind); this.name = 'ExportError'; this.kind = kind; }
}

function realEnv() {
  const g = typeof globalThis !== 'undefined' ? globalThis : window;
  return { document: g.document, navigator: g.navigator, URL: g.URL, XMLSerializer: g.XMLSerializer, Image: g.Image };
}
function pick(env) { return Object.assign(realEnv(), env || {}); }

export function exportCapabilities(env) {
  const E = pick(env), doc = E.document;
  let canvas = false, toBlob = false;
  try {
    const c = doc && doc.createElement && doc.createElement('canvas');
    canvas = !!(c && c.getContext && c.getContext('2d'));
    toBlob = !!(c && typeof c.toBlob === 'function');
  } catch (e) {}
  let download = false;
  try { download = !!(doc && 'download' in doc.createElement('a')) && !!(E.URL && E.URL.createObjectURL); } catch (e) {}
  const nav = E.navigator || {};
  const share = typeof nav.share === 'function' && typeof nav.canShare === 'function';
  return { canvas, toBlob, download, share, svg: typeof E.XMLSerializer === 'function', image: typeof E.Image === 'function' };
}

/** 'My Word Galaxy ✦ @mica' -> 'my-word-galaxy-mica.png' */
export function safeFilename(name, ext) {
  const base = String(name == null ? '' : name).normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'wonder-machine';
  return ext ? base + '.' + String(ext).replace(/^\./, '') : base;
}

export function svgToString(svg, env) {
  const E = pick(env);
  if (typeof E.XMLSerializer !== 'function') throw new ExportError('unsupported', 'This browser can’t save SVG artwork');
  if (!svg || !svg.cloneNode) throw new ExportError('no-artwork', 'There’s no artwork to save yet');
  const copy = svg.cloneNode(true);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  const vb = svg.viewBox && svg.viewBox.baseVal;
  if (vb && vb.width && !copy.getAttribute('width')) { copy.setAttribute('width', vb.width); copy.setAttribute('height', vb.height); }
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new E.XMLSerializer().serializeToString(copy);
}

export function svgToBlob(svg, env) {
  return new Blob([svgToString(svg, env)], { type: 'image/svg+xml;charset=utf-8' });
}

export function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (!canvas || typeof canvas.toBlob !== 'function') return reject(new ExportError('unsupported', 'This browser can’t make PNG files'));
    try {
      canvas.toBlob(b => b ? resolve(b) : reject(new ExportError('failed', 'The picture couldn’t be made')), 'image/png');
    } catch (e) { reject(new ExportError('failed', 'The picture couldn’t be made')); }
  });
}

/**
 * Draw an SVG into a PNG. scale 2 = twice the SVG's own size (crisp on
 * phones and for print); capped so huge sizes can't crash a phone.
 */
export async function svgToPngBlob(svg, opts = {}, env) {
  const E = pick(env), caps = exportCapabilities(env);
  if (!caps.canvas || !caps.toBlob || !caps.image || !caps.svg) throw new ExportError('unsupported', 'This browser can’t make PNG files');
  const vb = svg && svg.viewBox && svg.viewBox.baseVal;
  const w0 = (vb && vb.width) || (svg && svg.clientWidth) || 1080, h0 = (vb && vb.height) || (svg && svg.clientHeight) || 1080;
  const scale = Math.max(0.25, Math.min(opts.scale || 2, 8192 / Math.max(w0, h0)));
  const url = E.URL.createObjectURL(svgToBlob(svg, env));
  try {
    const img = await new Promise((ok, no) => {
      const im = new E.Image();
      im.onload = () => ok(im);
      im.onerror = () => no(new ExportError('failed', 'The artwork couldn’t be drawn'));
      im.src = url;
    });
    const c = E.document.createElement('canvas');
    c.width = Math.round(w0 * scale); c.height = Math.round(h0 * scale);
    const g = c.getContext('2d');
    if (opts.background) { g.fillStyle = opts.background; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(img, 0, 0, c.width, c.height);
    return await canvasToPngBlob(c);
  } finally {
    E.URL.revokeObjectURL(url);
  }
}

function isTouch(nav) {
  try { return (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) || (nav.maxTouchPoints > 0 && /Mobi|Android|iPhone|iPad/i.test(nav.userAgent || '')); }
  catch (e) { return false; }
}

/**
 * Save a file. On phones (preferShare, default true) the share sheet opens,
 * so "Save Image" puts it in Photos; elsewhere it downloads.
 */
export async function saveBlob(blob, filename, opts = {}, env) {
  const E = pick(env), nav = E.navigator || {}, caps = exportCapabilities(env);
  const preferShare = opts.preferShare !== false;
  if (!blob) throw new ExportError('no-artwork', 'There’s nothing to save yet');

  if (preferShare && caps.share && (opts.forceShare || isTouch(nav)) && typeof File === 'function') {
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (nav.canShare({ files: [file] })) {
      try { await nav.share({ files: [file], title: opts.title || filename }); return { ok: true, method: 'share' }; }
      catch (e) { if (e && e.name === 'AbortError') return { ok: false, method: 'cancelled' }; /* else fall through to download */ }
    }
  }
  if (!caps.download) throw new ExportError('unsupported', 'This browser can’t save files. Try a long-press on the picture instead.');
  const href = E.URL.createObjectURL(blob);
  const a = E.document.createElement('a');
  a.href = href; a.download = filename; a.rel = 'noopener'; a.style.display = 'none';
  E.document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => E.URL.revokeObjectURL(href), 4000);
  return { ok: true, method: 'download' };
}

/** Friendly words for each failure. */
export const EXPORT_MESSAGES = Object.freeze({
  'unsupported': 'This browser can’t save the picture. Try a screenshot, or open the page in Safari or Chrome.',
  'no-artwork': 'Make your artwork first, then save it.',
  'failed': 'The picture didn’t come out. Please try again.'
});

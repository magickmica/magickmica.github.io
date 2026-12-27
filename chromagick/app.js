/* ============================================================
   MAGICK MICA CHROMAGICK · STUDIO                        app.js
   Wires the engine to the page: Color Portal, Alternate
   Realities, Palette Universe (Phase 1), Palette Basket, Color
   Profile and saved profiles (Phase 2), export and import (Phase 3),
   Contrast Checker and color insight (Phase 4), Pick From a Photo.

   Session memory (recent colors) lives in sessionStorage under
   mm_colorverse_session_v1 and ends when the tab closes. The
   current color is also kept in the address (?c=5146A2) so a
   refresh or a shared link opens the same color.
   ============================================================ */

import { normalizeHex, oklchToHex } from './engine/color-utils.js';
import { readShareParams, buildShareUrl } from '../wonder-machine/shared/share.js';
import { createPortal } from './ui/portal.js';
import { createRealities } from './ui/realities.js';
import { createUniverse } from './ui/universe.js';
import { copyValue, announce } from './ui/dom.js';
import { createStore } from './model/collection-store.js';
import { bindCollector, collectColor } from './ui/collect.js';
import { createBasket } from './ui/basket.js';
import { createLibrary } from './ui/library.js';
import { createTransfer } from './ui/transfer.js';
import { createContrastLab } from './ui/contrast-lab.js';
import { createPhotoPicker } from './ui/photo-picker.js';

export const SAMPLE_HEX = '#5146A2';           // Synthwave Purple, from the Magick Mica palette
const SESSION_KEY = 'mm_colorverse_session_v1';
const RECENT_MAX = 12;

function loadSession() {
  try {
    const v = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (v && v.v === 1 && Array.isArray(v.recent)) return { recent: v.recent.map(normalizeHex).filter(Boolean).slice(0, RECENT_MAX) };
  } catch (e) { /* unreadable: start fresh, never crash */ }
  return { recent: [] };
}
function saveSession(s) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ v: 1, recent: s.recent })); } catch (e) { /* private mode or full: keep working */ }
}

const session = loadSession();
const store = createStore();
bindCollector(store);
let base = null, isSample = false, recentTimer = 0;

const portal = createPortal({ onPick: (hex, source) => setBase(hex, { source }) });
const realities = createRealities({ onSetBase: hex => setBase(hex, { scroll: true }) });
const universe = createUniverse({ onSetBase: hex => setBase(hex, { scroll: true }) });
let basket = null;
const transfer = createTransfer({ store, onOpenBasket: () => basket.open() });
const library = createLibrary({ store, onOpened: () => basket.open(), onExport: p => transfer.openExport(p), onImport: () => transfer.openImport() });
basket = createBasket({ store, onSetBase: hex => setBase(hex, { scroll: true }), onOpenLibrary: () => library.open(), onExport: p => transfer.openExport(p) });
const contrastLab = createContrastLab({ store });
createPhotoPicker({ onSetBase: hex => setBase(hex, { scroll: true }) });
document.getElementById('cv-add-base').addEventListener('click', () => base && collectColor(base));

function remember(hex) {
  session.recent = [hex, ...session.recent.filter(x => x !== hex)].slice(0, RECENT_MAX);
  saveSession(session);
  portal.showRecent(session.recent, h => setBase(h, { scroll: false }));
}

function setBase(hexInput, { source = null, scroll = false, sample = false } = {}) {
  const hex = normalizeHex(hexInput);
  if (!hex) return;
  isSample = sample;
  document.getElementById('cv-sample-note').hidden = !isSample;
  const changed = hex !== base;
  base = hex;
  portal.show(hex, source);
  if (changed) {
    realities.setBase(hex);
    universe.setBase(hex);
    contrastLab.setBase(hex);
    try { history.replaceState(null, '', '?c=' + hex.slice(1)); } catch (e) {}
  }
  // typing and dragging fire many times a second: only remember where they settle
  clearTimeout(recentTimer);
  if (!sample) recentTimer = setTimeout(() => remember(hex), source === 'native' || source === 'rgb' || source === 'hsl' ? 700 : 0);
  if (scroll) document.getElementById('cv-portal-title').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  if (scroll) announce(`Base color is now ${hex}`);
}

/* a pleasing random color: random hue, mid lightness, healthy chroma */
function surprise() {
  const h = Math.random() * 360, L = 0.45 + Math.random() * 0.35, C = 0.08 + Math.random() * 0.14;
  setBase(oklchToHex({ L, C, h }), { scroll: false });
  announce(`Surprise! ${base}`);
}

document.getElementById('cv-surprise').addEventListener('click', surprise);
document.getElementById('cv-new').addEventListener('click', () => {
  setBase(SAMPLE_HEX, { sample: true });
  document.getElementById('cv-hex').focus();
  announce('New exploration started from the sample color');
});
document.getElementById('cv-copy-link').addEventListener('click', () => {
  if (base) copyValue(buildShareUrl(location.pathname, { c: base.slice(1) }, { allow: ['c'] }), 'link');
});

/* start: a color from the address, else the sample */
const fromUrl = normalizeHex(readShareParams(location.search, { allow: ['c'] }).c || '');
portal.showRecent(session.recent, h => setBase(h));
if (fromUrl) setBase(fromUrl); else setBase(SAMPLE_HEX, { sample: true });

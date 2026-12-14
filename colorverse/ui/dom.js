/* ============================================================
   MAGICK MICA COLORVERSE · SMALL DOM HELPERS         ui/dom.js
   ============================================================ */

import { copyText } from '../../wonder-machine/shared/share.js';
import { bestTextOn } from '../engine/contrast.js';

/** h('button', { class: 'x', onclick: fn, 'aria-label': '…' }, 'text', child) */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

let liveEl = null;
/** Announce a short status to screen readers and show it in the toast. */
export function announce(msg, kind = 'ok') {
  if (!liveEl) liveEl = document.getElementById('cv-live');
  if (!liveEl) return;
  liveEl.textContent = '';
  liveEl.dataset.kind = kind;
  // a fresh text node each time, so repeating the same message is still read out
  requestAnimationFrame(() => { liveEl.textContent = msg; liveEl.classList.add('is-on'); });
  clearTimeout(announce.t);
  announce.t = setTimeout(() => liveEl.classList.remove('is-on'), 3200);
}

/** Copy, and always say what happened (never fails silently). */
export async function copyValue(value, label) {
  const res = await copyText(value);
  if (res.ok) announce(`Copied ${label ? label + ' ' : ''}${value}`);
  else announce(`Couldn’t reach the clipboard. Select and copy it by hand: ${value}`, 'warn');
  return res;
}

/** A swatch tile. The color area is a plain opaque block: no blend, glow or filter. */
export function swatchBlock(hex, { size = 'md', label } = {}) {
  const ink = bestTextOn(hex).hex;
  return h('div', { class: `cv-chip cv-chip--${size}`, style: { backgroundColor: hex, color: ink }, role: 'img', 'aria-label': `${label ? label + ', ' : ''}color ${hex}` },
    label ? h('span', { class: 'cv-chip__label' }, label) : null);
}

export function iconButton(text, attrs = {}) {
  return h('button', { type: 'button', class: 'cv-mini', ...attrs }, text);
}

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

/** replaceChildren that skips null/false and flattens arrays (replaceChildren would print "null"). */
export function fill(el, ...kids) {
  el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return el;
}

/**
 * Announce a short status to screen readers and show it in the toast.
 * Optional action: { label, run } adds one button (e.g. "Add anyway").
 */
export function announce(msg, kind = 'ok', action = null) {
  const toast = document.getElementById('cv-toast'), live = document.getElementById('cv-live'), btn = document.getElementById('cv-toast-action');
  if (!toast || !live) return;
  // an open modal dialog sits in the top layer above everything; the toast must live inside it to be seen
  const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
  if (toast.parentNode !== host) host.append(toast);
  live.textContent = '';
  toast.dataset.kind = kind;
  if (btn) {
    btn.hidden = !action;
    btn.onclick = action ? () => { hide(); action.run(); } : null;
    if (action) btn.textContent = action.label;
  }
  // set the text on the next frame so repeating the same message is still read out
  requestAnimationFrame(() => { live.textContent = msg; toast.classList.add('is-on'); });
  function hide() { toast.classList.remove('is-on'); if (btn) btn.hidden = true; }
  clearTimeout(announce.t);
  announce.t = setTimeout(() => { if (!toast.contains(document.activeElement)) hide(); else announce.t = setTimeout(hide, 4000); }, action ? 7000 : 3200);
}

/**
 * An in-page confirmation (the browser's confirm() is blocked in some frames
 * and can't be styled). Resolves true only if the visitor confirms.
 */
export function confirmAction({ title, text, confirm = 'Yes', cancel = 'Cancel', danger = true }) {
  const dlg = document.getElementById('cv-confirm');
  if (!dlg || typeof dlg.showModal !== 'function') return Promise.resolve(false);
  dlg.querySelector('[data-title]').textContent = title;
  dlg.querySelector('[data-text]').textContent = text || '';
  const yes = dlg.querySelector('[data-yes]'), no = dlg.querySelector('[data-no]');
  yes.textContent = confirm; no.textContent = cancel;
  yes.classList.toggle('cv-danger', danger);
  return new Promise(resolve => {
    const done = v => { dlg.removeEventListener('close', onClose); yes.onclick = no.onclick = null; if (dlg.open) dlg.close(); resolve(v); };
    const onClose = () => done(false);
    yes.onclick = () => done(true);
    no.onclick = () => done(false);
    dlg.addEventListener('close', onClose);
    dlg.showModal();
    no.focus();
  });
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

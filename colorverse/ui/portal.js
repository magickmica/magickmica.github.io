/* ============================================================
   MAGICK MICA COLORVERSE · COLOR PORTAL           ui/portal.js
   HEX / native picker / RGB / HSL inputs, values, readability,
   recent colors. Calls onPick(hex) when the visitor sets a color.
   ============================================================ */

import { normalizeHex, hexError, describeColor, rgbToHex, hslToRgb } from '../engine/color-utils.js';
import { colorName } from '../engine/color-names.js';
import { relativeLuminance, checkPair } from '../engine/contrast.js';
import { describeCharacter } from '../engine/color-insight.js';
import { h, copyValue, iconButton } from './dom.js';

const $ = id => document.getElementById(id);

export function createPortal({ onPick }) {
  const hexIn = $('cv-hex'), native = $('cv-native'), hexField = $('cv-hex-field'), hexHint = $('cv-hex-hint');
  const rgbIns = ['cv-r', 'cv-g', 'cv-b'].map($), hslIns = ['cv-h', 'cv-s', 'cv-l'].map($);
  const HEX_HINT = hexHint.textContent;
  let current = null;

  function setHexError(msg) {
    hexField.classList.toggle('wm-field--error', !!msg);
    hexIn.setAttribute('aria-invalid', msg ? 'true' : 'false');
    hexHint.textContent = msg || HEX_HINT;
  }

  function commitHex(raw) {
    const err = hexError(raw);
    if (err) { setHexError(err); return; }
    setHexError(null);
    onPick(normalizeHex(raw), 'hex');
  }

  // typing: accept as soon as it's a full valid color; explain on blur/enter
  hexIn.addEventListener('input', () => {
    const v = hexIn.value.trim();
    if (/^#?([0-9a-f]{6})$/i.test(v)) commitHex(v);
    else if (hexField.classList.contains('wm-field--error') && !hexError(v)) setHexError(null);
  });
  hexIn.addEventListener('change', () => commitHex(hexIn.value));
  hexIn.addEventListener('paste', e => {
    const t = (e.clipboardData || window.clipboardData)?.getData('text') || '';
    const found = t.match(/#?[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i);
    if (found) { e.preventDefault(); hexIn.value = normalizeHex(found[0]) || found[0]; commitHex(hexIn.value); }
  });
  $('cv-form').addEventListener('submit', e => { e.preventDefault(); commitHex(hexIn.value); });
  native.addEventListener('input', () => onPick(normalizeHex(native.value), 'native'));

  function readTriplet(inputs, max) {
    const v = inputs.map(i => i.value.trim() === '' ? NaN : Number(i.value));
    return v.every((x, i) => Number.isFinite(x) && x >= 0 && x <= max[i]) ? v : null;
  }
  rgbIns.forEach(inp => inp.addEventListener('input', () => {
    const v = readTriplet(rgbIns, [255, 255, 255]);
    $('cv-rgb-hint').textContent = v ? '' : 'Each RGB value is a whole number from 0 to 255.';
    $('cv-rgb-field').classList.toggle('wm-field--error', !v);
    if (v) onPick(rgbToHex({ r: v[0], g: v[1], b: v[2] }), 'rgb');
  }));
  hslIns.forEach(inp => inp.addEventListener('input', () => {
    const v = readTriplet(hslIns, [360, 100, 100]);
    $('cv-hsl-field').classList.toggle('wm-field--error', !v);
    $('cv-hsl-hint').textContent = v ? 'HSL is rounded to whole numbers, so it can land one step away from the exact HEX.' : 'H is 0–360; S and L are 0–100.';
    if (v) onPick(rgbToHex(hslToRgb({ h: v[0], s: v[1], l: v[2] })), 'hsl');
  }));

  $('cv-copy-hex').addEventListener('click', () => current && copyValue(current, 'HEX'));

  function valueRow(label, value, note) {
    return [
      h('dt', {}, label),
      h('dd', {}, h('span', {}, h('code', {}, value), note ? h('span', { class: 'cv-range' }, note) : null), iconButton('Copy', { 'aria-label': `Copy ${label} ${value}`, onclick: () => copyValue(value, label) }))
    ];
  }

  function passWord(ok) { return h('span', { class: ok ? 'cv-pass' : 'cv-fail' }, ok ? 'Pass' : 'Fail'); }

  /** Show a color everywhere in the portal. `source` = which input it came from (left untouched). */
  function show(hex, source) {
    current = hex;
    const d = describeColor(hex);
    const name = colorName(hex);
    $('cv-preview').style.backgroundColor = hex;
    $('cv-preview').setAttribute('aria-label', `Current color ${hex}, ${name}`);
    $('cv-name').textContent = name;
    const ch = describeCharacter(hex);
    $('cv-character').textContent = ch ? ch.sentence : '';
    if (source !== 'hex') { hexIn.value = hex; setHexError(null); }
    if (source !== 'native') native.value = hex.toLowerCase();
    if (source !== 'rgb') { [d.rgb.r, d.rgb.g, d.rgb.b].forEach((v, i) => { rgbIns[i].value = v; }); $('cv-rgb-field').classList.remove('wm-field--error'); $('cv-rgb-hint').textContent = ''; }
    if (source !== 'hsl') { [d.hsl.h, d.hsl.s, d.hsl.l].forEach((v, i) => { hslIns[i].value = v; }); $('cv-hsl-field').classList.remove('wm-field--error'); }

    $('cv-values').replaceChildren(
      ...valueRow('HEX', d.text.hex),
      ...valueRow('RGB', d.text.rgb),
      ...valueRow('HSL', d.text.hsl),
      ...valueRow('HSV', d.text.hsv),
      ...valueRow('OKLCH', d.text.oklch, 'perceptual'),
      ...valueRow('CMYK', d.text.cmyk, 'approximate, not for print')
    );

    const lum = relativeLuminance(hex);
    const rows = [['#FFFFFF', 'White text'], ['#000000', 'Black text']].map(([fg, label]) => {
      const r = checkPair(fg, hex);
      return h('tr', {},
        h('th', { scope: 'row' }, h('span', { class: 'cv-sample-text', style: { backgroundColor: hex, color: fg } }, 'Aa'), ' ', label),
        h('td', {}, r.ratioText),
        h('td', {}, passWord(r.aaNormal)),
        h('td', {}, passWord(r.aaLarge)),
        h('td', {}, passWord(r.aaaNormal)));
    });
    $('cv-contrast').replaceChildren(
      h('p', { class: 'cv-lum' }, 'Relative luminance ', h('code', {}, lum.toFixed(4)), h('span', { class: 'cv-range' }, ' (0 = black, 1 = white)')),
      h('table', { class: 'cv-table' },
        h('caption', { class: 'wm-sr-only' }, 'WCAG contrast of white and black text on this color'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'On this color'), h('th', { scope: 'col' }, 'Ratio'), h('th', { scope: 'col' }, 'AA'), h('th', { scope: 'col' }, 'AA large'), h('th', { scope: 'col' }, 'AAA'))),
        h('tbody', {}, rows)),
      h('p', { class: 'wm-hint' }, 'Checks solid colors only. Gradients, images, transparency and thin type need their own check. ', h('a', { href: '#cv-cl-title' }, 'Open the full contrast checker'), '.')
    );
  }

  function showRecent(list, onChoose) {
    const box = $('cv-recent');
    if (!list.length) { box.replaceChildren(h('p', { class: 'wm-hint' }, 'Colors you visit will gather here.')); return; }
    box.replaceChildren(...list.map(hex => h('button', {
      type: 'button', class: 'cv-recent__btn', style: { backgroundColor: hex }, title: hex,
      'aria-label': `Go back to ${hex}`, 'aria-current': hex === current ? 'true' : null, onclick: () => onChoose(hex)
    })));
  }

  return { show, showRecent, get current() { return current; } };
}

/* ============================================================
   MAGICK MICA COLORVERSE · ALTERNATE REALITIES   ui/realities.js
   ============================================================ */

import { generateVariations } from '../engine/variation-engine.js';
import { colorName } from '../engine/color-names.js';
import { h, swatchBlock, copyValue, iconButton } from './dom.js';
import { collectColor } from './collect.js';

const $ = id => document.getElementById(id);
const LEVELS = ['Gentle', 'Soft', 'Medium', 'Strong', 'Bold'];

export function createRealities({ onSetBase }) {
  const slider = $('cv-intensity'), out = $('cv-intensity-out');
  let base = null, seed = 0;
  const pins = new Map();                                // hex -> { hex, label }

  function levelText() { return LEVELS[Math.round(Number(slider.value) * 4)]; }
  slider.addEventListener('input', () => {
    out.textContent = levelText(); slider.setAttribute('aria-valuetext', levelText()); render();
  });
  $('cv-explore').addEventListener('click', () => { seed += 1; render(); });

  function togglePin(v, btn) {
    if (pins.has(v.hex)) pins.delete(v.hex); else pins.set(v.hex, { hex: v.hex, label: v.label });
    if (btn) btn.setAttribute('aria-pressed', pins.has(v.hex) ? 'true' : 'false');
    renderPins();
  }

  function card(v, { anchor = false } = {}) {
    const pinned = pins.has(v.hex);
    return h('article', { class: 'cv-card' + (anchor ? ' cv-card--anchor' : '') },
      swatchBlock(v.hex, { size: 'md' }),
      h('div', { class: 'cv-card__body' },
        h('p', { class: 'cv-card__label' }, v.label),
        h('p', { class: 'cv-card__hex' }, h('code', {}, v.hex), ' ', h('span', { class: 'cv-card__name' }, colorName(v.hex))),
        v.note ? h('p', { class: 'cv-card__note' }, v.note) : null,
        anchor ? null : h('div', { class: 'cv-card__actions' },
          iconButton('Add', { class: 'cv-mini cv-mini--add', 'aria-label': `Add ${v.label} ${v.hex} to the basket`, onclick: () => collectColor(v.hex, { notes: `Alternate reality of ${base}: ${v.label.toLowerCase()}.` }) }),
          iconButton('Set as base', { 'aria-label': `Set ${v.label} ${v.hex} as the base color`, onclick: () => onSetBase(v.hex) }),
          iconButton('Copy', { 'aria-label': `Copy ${v.hex}`, onclick: () => copyValue(v.hex) }),
          iconButton(pinned ? 'Pinned' : 'Pin', {
            'aria-pressed': pinned ? 'true' : 'false', 'aria-label': `Pin ${v.label} ${v.hex}`,
            onclick: e => { togglePin(v, e.currentTarget); e.currentTarget.textContent = pins.has(v.hex) ? 'Pinned' : 'Pin'; }
          })
        )
      ));
  }

  function renderPins() {
    const wrap = $('cv-pins');
    wrap.hidden = pins.size === 0;
    $('cv-pins-list').replaceChildren(...[...pins.values()].map(p => h('div', { class: 'cv-pin' },
      swatchBlock(p.hex, { size: 'sm' }),
      h('span', {}, h('code', {}, p.hex), ' ', h('span', { class: 'cv-card__name' }, p.label)),
      iconButton('Add', { class: 'cv-mini cv-mini--add', 'aria-label': `Add ${p.hex} to the basket`, onclick: () => collectColor(p.hex) }),
      iconButton('Use', { 'aria-label': `Set ${p.hex} as the base color`, onclick: () => onSetBase(p.hex) }),
      iconButton('Unpin', { 'aria-label': `Unpin ${p.hex}`, onclick: () => { pins.delete(p.hex); renderPins(); render(); } })
    )));
  }

  function render() {
    if (!base) return;
    const list = generateVariations(base, { intensity: Number(slider.value), seed });
    $('cv-real-grid').replaceChildren(
      card({ hex: base, label: 'Original', note: 'Your anchor: every reality starts here' }, { anchor: true }),
      ...list.map(v => card(v))
    );
  }

  return {
    setBase(hex) { if (hex !== base) seed = 0; base = hex; render(); renderPins(); }
  };
}

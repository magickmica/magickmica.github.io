/* ============================================================
   MAGICK MICA COLORVERSE · PALETTE UNIVERSE       ui/universe.js
   ============================================================ */

import { generatePalettes, remixPalette, morePalettes } from '../engine/palette-engine.js';
import { describeColor } from '../engine/color-utils.js';
import { bestTextOn } from '../engine/contrast.js';
import { explainPalette } from '../engine/color-insight.js';
import { h, copyValue, iconButton } from './dom.js';
import { collectColor, collectPalette } from './collect.js';

const $ = id => document.getElementById(id);

export function createUniverse({ onSetBase }) {
  let base = null, moreRound = 0;
  let remixes = {};          // familyId -> [palette, …] remixes in order
  let extras = [];           // from "More palettes"

  $('cv-more').addEventListener('click', () => {
    if (!base) return;
    moreRound += 1;
    const added = morePalettes(base, moreRound);
    extras.push(...added);
    render();
    const first = document.getElementById('pal-' + added[0].id);
    if (first) first.querySelector('h3')?.focus();
  });

  function swatch(c, pal) {
    const ink = bestTextOn(c.hex).hex;
    return h('li', { class: 'cv-pal__sw' },
      h('div', { class: 'cv-pal__color', style: { backgroundColor: c.hex, color: ink }, role: 'img', 'aria-label': `${c.role}: ${c.name}, ${c.hex}` },
        h('span', { class: 'cv-pal__role' }, c.role)),
      h('div', { class: 'cv-pal__meta' },
        h('code', {}, c.hex),
        h('span', { class: 'cv-pal__name' }, c.name),
        h('span', { class: 'cv-pal__btns' },
          iconButton('Add', { class: 'cv-mini cv-mini--add', 'aria-label': `Add ${c.hex} from ${pal.title} to the basket`,
            onclick: () => collectColor(c.hex, { sourcePaletteId: pal.id, sourcePaletteName: pal.title, sourceHarmony: pal.familyLabel, notes: c.role ? `Palette position: ${c.role}` : undefined }) }),
          iconButton('Copy', { 'aria-label': `Copy ${c.hex} from ${pal.title}`, onclick: () => copyValue(c.hex) }),
          c.hex === base ? null : iconButton('Base', { 'aria-label': `Set ${c.hex} as the base color`, onclick: () => onSetBase(c.hex) })
        )));
  }

  function inspectTable(pal, insight) {
    return h('details', { class: 'cv-inspect' },
      h('summary', {}, 'Inspect values and relationships'),
      h('ul', { class: 'cv-insight', 'aria-label': `What the numbers say about ${pal.title}` }, insight.lines.map(t => h('li', {}, t))),
      h('div', { class: 'cv-table-scroll' },
        h('table', { class: 'cv-table' },
          h('caption', { class: 'wm-sr-only' }, `Values for ${pal.title}`),
          h('thead', {}, h('tr', {}, ['Role', 'HEX', 'RGB', 'HSL', 'Hue from base'].map(t => h('th', { scope: 'col' }, t)))),
          h('tbody', {}, pal.colors.map(c => {
            const d = describeColor(c.hex);
            return h('tr', {}, h('th', { scope: 'row' }, c.role), h('td', {}, h('code', {}, c.hex)), h('td', {}, d.text.rgb), h('td', {}, d.text.hsl),
              h('td', {}, c.offset == null ? 'companion' : c.offset === 0 ? 'same hue' : `${c.offset > 0 ? '+' : '−'}${Math.abs(c.offset)}°`));
          })))),
      h('p', { class: 'wm-hint' }, `Made with palette engine v${pal.version}${pal.seed ? `, remix seed ${pal.seed}` : ''}. The same base color always gives this palette.`));
  }

  function paletteCard(pal, { isRemix = false } = {}) {
    const hexes = pal.colors.map(c => c.hex).join(' ');
    const insight = explainPalette(pal.colors);
    const b = insight.best;
    return h('article', { class: 'cv-pal' + (isRemix ? ' cv-pal--remix' : ''), id: 'pal-' + pal.id, 'aria-labelledby': 'pal-t-' + pal.id },
      h('header', { class: 'cv-pal__head' },
        h('p', { class: 'cv-pal__family' }, pal.familyLabel + (isRemix ? ' · remix' : '')),
        h('h3', { class: 'cv-pal__title', id: 'pal-t-' + pal.id, tabindex: '-1' }, pal.title),
        h('p', { class: 'cv-pal__about' }, pal.about),
        b ? h('p', { class: 'cv-pal__fact' }, 'Strongest text pair ',
          h('span', { class: 'cv-sample-text cv-sample-text--sm', style: { backgroundColor: b.bg, color: b.fg }, 'aria-hidden': 'true' }, 'Aa'),
          ` ${(Math.floor(b.ratio * 100) / 100).toFixed(2)}:1 · ${insight.passingAA} of ${insight.pairCount} pairs pass AA`) : null),
      h('ul', { class: 'cv-pal__strip', role: 'list' }, pal.colors.map(c => swatch(c, pal))),
      h('div', { class: 'cv-pal__actions' },
        h('button', { type: 'button', class: 'wm-btn wm-btn--small', 'aria-label': `Add the whole ${pal.title} palette to the basket`, onclick: () => collectPalette(pal) }, 'Add palette'),
        iconButton('Copy all HEX', { 'aria-label': `Copy all colors of ${pal.title}`, onclick: () => copyValue(hexes, 'palette') }),
        isRemix ? null : iconButton('Remix', { 'aria-label': `Remix ${pal.title}; the original stays`, onclick: () => addRemix(pal) })),
      inspectTable(pal, insight));
  }

  function addRemix(pal) {
    const list = remixes[pal.family] || (remixes[pal.family] = []);
    const r = remixPalette(base, pal.family, list.length + 1);
    list.push(r);
    render();
    document.getElementById('pal-t-' + r.id)?.focus();
  }

  function render() {
    if (!base) return;
    const cards = [];
    for (const pal of generatePalettes(base)) {
      cards.push(paletteCard(pal));
      for (const r of remixes[pal.family] || []) cards.push(paletteCard(r, { isRemix: true }));
    }
    for (const x of extras) cards.push(paletteCard(x, { isRemix: true }));
    $('cv-uni-grid').replaceChildren(...cards);
  }

  return {
    setBase(hex) {
      if (hex !== base) { remixes = {}; extras = []; moreRound = 0; }
      base = hex; render();
    }
  };
}

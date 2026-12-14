/* ============================================================
   MAGICK MICA COLORVERSE · ADD TO BASKET              ui/collect.js
   One place that adds colors and palettes to the basket and says
   what happened. Duplicates are refused by default, with an
   "Add anyway" choice right in the message.
   ============================================================ */

import { announce } from './dom.js';

let store = null;
export function bindCollector(s) { store = s; }

/** extra: { sourcePaletteId, sourcePaletteName, sourceHarmony, name, notes } */
export function collectColor(hex, extra = {}) {
  if (!store) return;
  const r = store.addColor(hex, extra);
  if (r.added) announce(`Added ${r.record.hex} to the basket`);
  else if (r.reason === 'duplicate') announce(`${hex} is already in your basket.`, 'warn', {
    label: 'Add anyway', run: () => { const again = store.addColor(hex, extra, { allowDuplicate: true }); if (again.added) announce(`Added a second ${hex}`); }
  });
  else if (r.reason === 'full') announce('The basket is full. Save it as a profile and start a new one.', 'warn');
}

export function collectPalette(enginePalette) {
  if (!store) return;
  const r = store.addPalette(enginePalette);
  if (r.added) announce(`Added the ${r.record.name} palette (${r.record.colors.length} colors)`);
  else if (r.reason === 'duplicate') announce(`${enginePalette.title} is already in your basket.`, 'warn', {
    label: 'Add anyway', run: () => { const again = store.addPalette(enginePalette, { allowDuplicate: true }); if (again.added) announce(`Added another copy of ${enginePalette.title}`); }
  });
  else if (r.reason === 'full') announce('The basket holds 200 palettes at most. Save it as a profile and start a new one.', 'warn');
}

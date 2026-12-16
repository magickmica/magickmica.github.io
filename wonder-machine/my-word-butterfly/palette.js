/* ============================================================
   MY WORD BUTTERFLY · WING STYLES               palette.js
   ------------------------------------------------------------
   Five looks for the butterfly. They are visual styles only and
   say nothing about the person whose words made the wings.

   Every style has:
     bg       three stops for the sky behind the butterfly
     fore     forewing gradient (root, middle, edge)
     hind     hindwing gradient (root, middle, edge)
     cells    stained-glass tints laid between the veins
     vein, edge, dots, glow, body, bodyHi, dust, eye
     text     { primary, secondary, accent } word colors
     halo     the outline drawn under every word so it reads on
              any part of the wing. Each text color is checked
              against the halo for 4.5:1 contrast in tests.html.
   ============================================================ */

export const PALETTES = Object.freeze([
  {
    id: 'prismatic-garden', name: 'Prismatic Garden', blurb: 'Pastel rainbow, luminous and botanical',
    bg: ['#0e1733', '#18264a', '#0a1026'],
    fore: ['#fff1fa', '#e2c9ff', '#9fe3ff'],
    hind: ['#fff6df', '#ffc9e6', '#b9b2ff'],
    cells: ['#ffb3c7', '#ffd8a8', '#fff2a6', '#b8f5c8', '#a8e6ff', '#d0b8ff'],
    vein: '#7a5bb5', edge: '#2b2160', dots: '#fff7d6', glow: '#c9b6ff',
    body: '#2b2160', bodyHi: '#ffd6f0', dust: ['#ffffff', '#fff2a6', '#a8e6ff', '#ffb3c7'], eye: ['#2b2160', '#a8e6ff', '#fff7d6'],
    text: { primary: '#22184f', secondary: '#33256b', accent: '#7a2d68' }, halo: '#fffaff'
  },
  {
    id: 'midnight-monarch', name: 'Midnight Monarch', blurb: 'Indigo, violet, lavender and cyan light',
    bg: ['#05060f', '#131c3f', '#040509'],
    fore: ['#9667ba', '#3a3485', '#131c3f'],
    hind: ['#7d5fc4', '#2f2f70', '#0e1433'],
    cells: ['#d5c2dc', '#8fe9ff', '#9667ba', '#5146a2', '#c4a3e6'],
    vein: '#c4a3e6', edge: '#07081a', dots: '#d5c2dc', glow: '#8fe9ff',
    body: '#0a0c22', bodyHi: '#8fe9ff', dust: ['#ffffff', '#8fe9ff', '#d5c2dc'], eye: ['#07081a', '#8fe9ff', '#d5c2dc'],
    text: { primary: '#f6f1fc', secondary: '#e6dcf6', accent: '#a6efff' }, halo: '#0b0d26'
  },
  {
    id: 'chrome-mothership', name: 'Chrome Mothership', blurb: 'Mirror chrome, silver and a little cobalt',
    bg: ['#08090d', '#191c26', '#050608'],
    fore: ['#fbfcfe', '#7c859a', '#d3d9e4'],
    hind: ['#eef1f6', '#646d82', '#b8c0cf'],
    cells: ['#ffffff', '#c9d1e0', '#6f7a90', '#3a5bd9', '#dfe5ef'],
    vein: '#3c4456', edge: '#0b0d12', dots: '#dfe6f3', glow: '#6f8cff',
    body: '#12151d', bodyHi: '#c9d3e6', dust: ['#ffffff', '#c9d3e6', '#6f8cff'], eye: ['#0b0d12', '#3a5bd9', '#f4f6fa'],
    text: { primary: '#0c0f18', secondary: '#1c2232', accent: '#1d3aa8' }, halo: '#f5f7fb'
  },
  {
    id: 'dream-nectar', name: 'Dream Nectar', blurb: 'Peach, rose, mint, aqua and soft gold',
    bg: ['#24122b', '#3b2141', '#160b1c'],
    fore: ['#fff0d9', '#ffc3b0', '#ff94b0'],
    hind: ['#f2fff6', '#b8f2d8', '#8fdde6'],
    cells: ['#ffe3a3', '#ffb8a0', '#ff9fb6', '#b8f2d8', '#9fe8ee'],
    vein: '#c46a7c', edge: '#4a1f3c', dots: '#fff3c7', glow: '#ffe3a3',
    body: '#4a1f3c', bodyHi: '#ffe3a3', dust: ['#ffffff', '#ffe3a3', '#9fe8ee', '#ffb8a0'], eye: ['#4a1f3c', '#ffe3a3', '#9fe8ee'],
    text: { primary: '#2a1028', secondary: '#3d1a39', accent: '#8a2a4c' }, halo: '#fff7ef'
  },
  {
    id: 'cosmic-ink', name: 'Cosmic Ink', blurb: 'Deep space, nebula light and star dust',
    bg: ['#02030a', '#0b0f2a', '#010207'],
    fore: ['#5a2a8f', '#1d2a6b', '#05060f'],
    hind: ['#2a5a8f', '#1b1f5e', '#04050d'],
    cells: ['#ff6fcf', '#6ff5e6', '#9667ba', '#3b6bd9', '#ffa6e1'],
    vein: '#8f7fd9', edge: '#010207', dots: '#f4eefb', glow: '#ff9fe0',
    body: '#04050d', bodyHi: '#ffa6e1', dust: ['#ffffff', '#ffffff', '#ffa6e1', '#8fe9ff', '#fff2a6'], eye: ['#010207', '#ff6fcf', '#f4eefb'],
    text: { primary: '#ffffff', secondary: '#efe6ff', accent: '#ffb8e8' }, halo: '#05060f'
  }
]);

export const PALETTE_IDS = PALETTES.map(p => p.id);
export const DEFAULT_PALETTE = 'midnight-monarch';

export function getPalette(id) {
  return PALETTES.find(p => p.id === id) || PALETTES.find(p => p.id === DEFAULT_PALETTE);
}

/* WCAG contrast, used by tests and nowhere else. */
function lum(hex) {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

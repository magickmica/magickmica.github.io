/* ============================================================
   MAGICK MICA COLORVERSE · SAMPLE PROFILE   model/sample-profile.js
   A starter example built from the Magick Mica brand palette,
   so the basket and profile tools can be tried at once.
   It is always labeled as a sample in the studio.
   ============================================================ */

export const SAMPLE_PROFILE = Object.freeze({
  schemaVersion: 1,
  id: 'sample_synthwave_night',
  name: 'Synthwave Night (sample)',
  projectName: 'Magick Mica',
  description: 'A sample profile made from the Magick Mica brand palette: deep night grounds, synthwave purples and a holographic lavender light.',
  creativeDirection: 'Cosmic Y2K color laboratory: luminous, nostalgic, a little mysterious, never cluttered.',
  moodKeywords: ['cosmic', 'synthwave', 'holographic', 'dreamy'],
  constraints: ['Keep pure black out of large areas; use Cosmic Black #040509 instead.', 'Cyan and pink are accents only, never backgrounds.'],
  usageGuidance: ['Lavender and mist carry text on the dark grounds.', 'Use Synthwave Purple for primary buttons and key highlights.'],
  colors: [
    { hex: '#040509', name: 'Cosmic Black', role: 'Background', notes: 'Main page background.' },
    { hex: '#131C3F', name: 'Midnight Indigo', role: 'Surface', notes: 'Panels and cards.' },
    { hex: '#5146A2', name: 'Synthwave Purple', role: 'Primary' },
    { hex: '#9667BA', name: 'Holographic Lavender', role: 'Secondary' },
    { hex: '#D5C2DC', name: 'Iridescent Mist', role: 'Text', notes: '11:1 on Cosmic Black.' },
    { hex: '#8FE9FF', name: 'Signal Cyan', role: 'Accent' }
  ],
  palettes: [
    { id: 'sample_dusk', name: 'Dusk Gradient', harmony: 'analogous', harmonyLabel: 'Analogous', description: 'The brand blues and purples in order from night to mist.',
      colors: [{ hex: '#131C3F' }, { hex: '#2F2F70' }, { hex: '#5146A2' }, { hex: '#9667BA' }, { hex: '#D5C2DC' }] }
  ],
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z'
});

/* ============================================================
   MAGICK MICA COLORVERSE · SAVED PROFILES LIBRARY   ui/library.js
   ============================================================ */

import { allColors, countColors } from '../model/profile-model.js';
import { SAMPLE_PROFILE } from '../model/sample-profile.js';
import { h, fill, announce, confirmAction } from './dom.js';

const $ = id => document.getElementById(id);
const fmtDate = iso => { try { return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };

export function createLibrary({ store, onOpened, onExport, onImport }) {
  const dlg = $('cv-library'), body = $('cv-library-body');
  function open() { render(); if (!dlg.open) dlg.showModal(); $('cv-library-close').focus(); }
  function close() { if (dlg.open) dlg.close(); }
  $('cv-library-close').addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });

  async function guardUnsaved() {
    return !store.isDirty() || confirmAction({ title: 'Leave unsaved changes?', text: 'The current basket has changes that aren’t saved as a profile. Opening another profile replaces them.', confirm: 'Open anyway' });
  }

  function preview(p) {
    const cols = allColors(p).slice(0, 10);
    return h('div', { class: 'cv-lib__strip', role: 'img', 'aria-label': `Preview: ${cols.map(c => c.hex).join(', ') || 'no colors'}` },
      cols.length ? cols.map(c => h('span', { style: { backgroundColor: c.hex } })) : h('span', { class: 'cv-lib__none' }));
  }

  function card(p, { sample = false } = {}) {
    const n = countColors(p), current = store.draft.id === p.id;
    return h('li', { class: 'cv-lib__card' + (sample ? ' cv-lib__card--sample' : '') },
      preview(p),
      h('div', { class: 'cv-lib__body' },
        sample ? h('p', { class: 'cv-pal__family' }, 'Sample profile') : null,
        h('h3', { class: 'cv-lib__name' }, p.name),
        h('p', { class: 'cv-lib__meta' }, `${n} color${n === 1 ? '' : 's'} · ${p.palettes.length} palette${p.palettes.length === 1 ? '' : 's'}`,
          sample ? ' · example content' : ` · changed ${fmtDate(p.updatedAt)}`,
          current && !sample ? h('span', { class: 'cv-lib__open' }, ' · open now') : null),
        h('div', { class: 'cv-card__actions' },
          sample
            ? h('button', { type: 'button', class: 'cv-mini', onclick: async () => {
                if (!(await guardUnsaved())) return;
                store.openSample(SAMPLE_PROFILE); close(); announce('Opened the sample profile'); onOpened();
              } }, 'Try the sample')
            : [
              h('button', { type: 'button', class: 'cv-mini', 'aria-label': `Open ${p.name}`, onclick: async () => {
                if (!current && !(await guardUnsaved())) return;
                store.openProfile(p.id); close(); announce(`Opened “${p.name}”`); onOpened();
              } }, current ? 'Edit' : 'Open'),
              h('button', { type: 'button', class: 'cv-mini', 'aria-label': `Export ${p.name}`, onclick: () => onExport(p) }, 'Export'),
              h('button', { type: 'button', class: 'cv-mini', 'aria-label': `Duplicate ${p.name}`, onclick: () => {
                const c = store.duplicateProfile(p.id); if (c) { announce(`Made “${c.name}”`); render(); }
              } }, 'Duplicate'),
              h('button', { type: 'button', class: 'cv-mini cv-mini--danger', 'aria-label': `Delete ${p.name}`, onclick: async () => {
                if (await confirmAction({ title: `Delete “${p.name}”?`, text: 'This removes the saved profile from this browser. It can’t be undone. The basket you’re working on stays as it is.', confirm: 'Delete profile' })) {
                  store.deleteProfile(p.id); announce(`Deleted “${p.name}”`); render();
                }
              } }, 'Delete')
            ])));
  }

  function render() {
    const list = store.profiles;
    fill(body,
      h('div', { class: 'cv-lib__tools' },
        h('button', { type: 'button', class: 'wm-btn wm-btn--small', onclick: () => { close(); onImport(); } }, 'Import a profile'),
        h('p', { class: 'wm-hint' }, 'From a Colorverse .json or .md export, or any text with HEX codes.')),
      list.length
        ? h('ul', { class: 'cv-lib__list' }, list.map(p => card(p)))
        : h('div', { class: 'cv-empty' }, h('p', { class: 'cv-empty__title' }, 'No saved profiles yet'),
            h('p', {}, 'Collect colors in the basket, name the profile, and press Save profile. It will appear here.')),
      h('h3', { class: 'cv-bsec__title cv-lib__samplehead' }, 'Start from an example'),
      h('ul', { class: 'cv-lib__list' }, card(SAMPLE_PROFILE, { sample: true })),
      h('p', { class: 'cv-storage-note' }, 'Profiles are saved in this browser on this device only, not in the cloud. Export a profile to keep a copy anywhere else.'));
  }

  store.subscribe(what => { if (what === 'library' && dlg.open) render(); });
  document.querySelectorAll('[data-open-library]').forEach(b => b.addEventListener('click', open));
  return { open, close };
}

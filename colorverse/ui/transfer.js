/* ============================================================
   MAGICK MICA COLORVERSE · EXPORT + IMPORT          ui/transfer.js
   Export: preview the Markdown or JSON, then copy or download.
   Downloads use the site's shared export module unchanged.
   Import: read a file or pasted text, preview what's inside,
   then the visitor chooses where it goes. Nothing is saved
   until they press a button.
   ============================================================ */

import { saveBlob, safeFilename } from '../../wonder-machine/shared/export.js';
import { toMarkdown, toJSON, exportBaseName } from '../export/profile-export.js';
import { parseImport, MAX_IMPORT_BYTES } from '../export/profile-import.js';
import { allColors, countColors } from '../model/profile-model.js';
import { copyText } from '../../wonder-machine/shared/share.js';
import { h, fill, announce, confirmAction } from './dom.js';

const $ = id => document.getElementById(id);

export function createTransfer({ store, onOpenBasket }) {
  /* ── EXPORT ───────────────────────────────────────────── */
  const exDlg = $('cv-export'), exBody = $('cv-export-body');
  let exProfile = null, format = 'md', text = '';

  function build() {
    const exportedAt = new Date().toISOString();
    text = format === 'md' ? toMarkdown(exProfile, { exportedAt }) : toJSON(exProfile, { exportedAt });
    return text;
  }

  function renderExport() {
    const n = countColors(exProfile);
    if (!n) {
      exBody.replaceChildren(h('div', { class: 'cv-empty' }, h('p', { class: 'cv-empty__title' }, 'Nothing to export yet'),
        h('p', {}, 'Add colors or palettes to your basket first. The export lists every collected color with its role and notes.')));
      return;
    }
    build();
    const radio = (val, label, hint) => h('label', { class: 'cv-seg__opt' },
      h('input', { type: 'radio', name: 'cv-format', value: val, checked: format === val || null, onchange: () => { format = val; renderExport(); $('cv-fmt-' + val)?.focus(); }, id: 'cv-fmt-' + val }),
      h('span', {}, h('b', {}, label), h('small', {}, hint)));
    fill(exBody,
      h('p', { class: 'cv-lib__meta' }, `“${exProfile.name}” · ${n} color${n === 1 ? '' : 's'} · ${exProfile.palettes.length} palette${exProfile.palettes.length === 1 ? '' : 's'}`),
      h('fieldset', { class: 'cv-seg' }, h('legend', { class: 'wm-label' }, 'Format'),
        radio('md', 'Markdown (.md)', 'For Claude, ChatGPT and other AI tools, and for people'),
        radio('json', 'JSON (.json)', 'For developers and apps; imports back into Colorverse')),
      h('div', { class: 'cv-export__btns' },
        h('button', { type: 'button', class: 'wm-btn', onclick: async () => {
          const r = await copyText(text);
          if (r.ok) announce(`Copied the ${format === 'md' ? 'Markdown' : 'JSON'} profile (${text.length.toLocaleString()} characters)`);
          else { announce('Couldn’t reach the clipboard. The text is selected below: copy it by hand.', 'warn'); const t = $('cv-export-text'); t.focus(); t.select(); }
        } },
          format === 'md' ? 'Copy Markdown' : 'Copy JSON'),
        h('button', { type: 'button', class: 'wm-btn wm-btn--ghost', onclick: download }, format === 'md' ? 'Download .md' : 'Download .json')),
      h('label', { class: 'wm-label', for: 'cv-export-text' }, 'Preview'),
      h('textarea', { class: 'wm-input cv-export__text', id: 'cv-export-text', readonly: true, rows: '16', spellcheck: 'false' }, text),
      h('p', { class: 'wm-hint' }, format === 'md'
        ? 'Paste or attach this file in an AI chat and ask it to use the profile. It tells the AI to keep your HEX values exactly. The end of the file holds a machine-readable copy, so Colorverse can import it again.'
        : 'Version-stamped data with every color, palette, role and note. Import it back with Profiles → Import.'));
  }

  async function download() {
    const body = text;
    const ext = format === 'md' ? 'md' : 'json';
    const blob = new Blob([body], { type: format === 'md' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8' });
    try {
      const r = await saveBlob(blob, safeFilename(exportBaseName(exProfile), ext), { preferShare: false });
      if (r.ok) announce(`Downloaded ${safeFilename(exportBaseName(exProfile), ext)}. If nothing appeared, use Copy instead.`);
    } catch (e) {
      announce('This browser wouldn’t save the file. Use Copy instead and paste it where you need it.', 'warn');
    }
  }

  function openExport(profile = store.draft) {
    exProfile = profile; renderExport();
    if (!exDlg.open) exDlg.showModal();
    $('cv-export-close').focus();
  }
  $('cv-export-close').addEventListener('click', () => exDlg.close());
  exDlg.addEventListener('click', e => { if (e.target === exDlg) exDlg.close(); });
  document.querySelectorAll('[data-open-export]').forEach(b => b.addEventListener('click', () => openExport(store.draft)));

  /* ── IMPORT ───────────────────────────────────────────── */
  const imDlg = $('cv-import'), imBody = $('cv-import-body');
  let result = null;

  function strip(p) {
    const cols = [...new Set(allColors(p).map(c => c.hex))].slice(0, 12);
    return h('div', { class: 'cv-lib__strip', role: 'img', 'aria-label': `Colors: ${cols.join(', ')}` }, cols.map(x => h('span', { style: { backgroundColor: x } })));
  }

  async function guardUnsaved() {
    return !store.isDirty() || confirmAction({ title: 'Replace the basket?', text: 'Your basket has changes that aren’t saved as a profile. Opening the imported profile replaces them.', confirm: 'Replace basket' });
  }

  function renderImport() {
    const pick = h('div', { class: 'cv-import__pick' },
      h('label', { class: 'wm-label', for: 'cv-import-file' }, 'Choose a file'),
      h('input', { type: 'file', id: 'cv-import-file', class: 'cv-file', accept: '.json,.md,.markdown,.txt,application/json,text/markdown,text/plain', onchange: readFile }),
      h('p', { class: 'wm-hint' }, 'A Colorverse .json or .md export. Any other text file works too: its HEX codes are collected.'),
      h('details', { class: 'cv-brow__notes' }, h('summary', {}, 'Or paste text'),
        h('label', { class: 'wm-sr-only', for: 'cv-import-paste' }, 'Paste a profile'),
        h('textarea', { class: 'wm-input', id: 'cv-import-paste', rows: '5', placeholder: 'Paste a Colorverse export, or any text with HEX codes' }),
        h('button', { type: 'button', class: 'wm-btn wm-btn--small', onclick: () => show(parseImport($('cv-import-paste').value, { filename: '' })) }, 'Read pasted text')));
    imBody.replaceChildren(pick, h('div', { id: 'cv-import-result', 'aria-live': 'polite' }));
    if (result) show(result);
  }

  function readFile(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (f.size > MAX_IMPORT_BYTES) { show({ ok: false, error: 'That file is larger than 2 MB, which is too big for a color profile.' }); return; }
    const rd = new FileReader();
    rd.onload = () => show(parseImport(String(rd.result || ''), { filename: f.name }));
    rd.onerror = () => show({ ok: false, error: 'The file couldn’t be opened. Try choosing it again.' });
    rd.readAsText(f);
  }

  function show(r) {
    result = r;
    const box = $('cv-import-result'); if (!box) return;
    if (!r.ok) { box.replaceChildren(h('div', { class: 'wm-error' }, h('p', { class: 'wm-error__title' }, 'Couldn’t import that'), h('p', { class: 'wm-error__text' }, r.error))); return; }
    const many = r.profiles.length > 1;
    fill(box,
      h('h3', { class: 'cv-bsec__title', tabindex: '-1', id: 'cv-import-found' }, `Found ${r.profiles.length} profile${many ? 's' : ''} `, h('span', { class: 'cv-range' }, r.kind)),
      ...r.warnings.map(w => h('p', { class: 'cv-notice' }, w)),
      h('p', { class: 'wm-hint' }, 'Nothing has been saved yet. Choose what to do with each one. Existing profiles are never overwritten.'),
      many ? h('button', { type: 'button', class: 'wm-btn wm-btn--small', onclick: () => {
        const added = store.importAsNew(r.profiles); announce(`Saved ${added.length} imported profiles`); result = null; imDlg.close();
      } }, `Save all ${r.profiles.length} to my profiles`) : null,
      h('ul', { class: 'cv-lib__list' }, r.profiles.map(p => {
        const n = countColors(p);
        return h('li', { class: 'cv-lib__card' }, strip(p),
          h('div', { class: 'cv-lib__body' },
            h('h4', { class: 'cv-lib__name' }, p.name),
            h('p', { class: 'cv-lib__meta' }, `${n} color${n === 1 ? '' : 's'} · ${p.palettes.length} palette${p.palettes.length === 1 ? '' : 's'}`),
            h('div', { class: 'cv-card__actions' },
              h('button', { type: 'button', class: 'cv-mini', onclick: () => { const [c] = store.importAsNew([p]); announce(`Saved “${c.name}” to your profiles`); result = null; imDlg.close(); } }, 'Save as new profile'),
              h('button', { type: 'button', class: 'cv-mini', onclick: async () => { if (!(await guardUnsaved())) return; store.openImported(p); result = null; imDlg.close(); announce(`Opened “${p.name}” in the basket`); onOpenBasket(); } }, 'Open in basket'),
              h('button', { type: 'button', class: 'cv-mini', onclick: () => { const m = store.mergeIntoDraft(p); result = null; imDlg.close(); announce(`Added ${m.colors} color${m.colors === 1 ? '' : 's'} and ${m.palettes} palette${m.palettes === 1 ? '' : 's'} to the basket${m.skipped ? ` (${m.skipped} already there)` : ''}`); onOpenBasket(); } }, 'Add to current basket'))));
      })));
    $('cv-import-found')?.focus();
  }

  function openImport() { result = null; renderImport(); if (!imDlg.open) imDlg.showModal(); $('cv-import-close').focus(); }
  $('cv-import-close').addEventListener('click', () => imDlg.close());
  imDlg.addEventListener('click', e => { if (e.target === imDlg) imDlg.close(); });

  return { openExport, openImport };
}

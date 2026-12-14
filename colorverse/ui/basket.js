/* ============================================================
   MAGICK MICA COLORVERSE · PALETTE BASKET + PROFILE   ui/basket.js
   The drawer that holds collected colors and palettes, their
   roles and notes, and the profile details. Everything is saved
   to this browser as it changes.
   ============================================================ */

import { ROLES, countColors } from '../model/profile-model.js';
import { h, fill, announce, confirmAction, iconButton, copyValue } from './dom.js';
import { bestTextOn } from '../engine/contrast.js';

const $ = id => document.getElementById(id);
const fmtDate = iso => { try { return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };

export function createBasket({ store, onSetBase, onOpenLibrary, onExport }) {
  const dlg = $('cv-basket'), body = $('cv-basket-body');
  let restore = null;                       // focus target after a re-render: "colorId:action"

  function open() { render(); if (!dlg.open) dlg.showModal(); $('cv-basket-close').focus(); }
  function close() { if (dlg.open) dlg.close(); }
  $('cv-basket-close').addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });       // click on the backdrop

  /* ── counts shown in the top bar, the floating pill and the drawer head ── */
  function updateSummary() {
    const d = store.draft, n = countColors(d);
    const label = `${n} color${n === 1 ? '' : 's'}`;
    document.querySelectorAll('[data-basket-count]').forEach(el => { el.textContent = n; });
    document.querySelectorAll('[data-basket-label]').forEach(el => { el.setAttribute('aria-label', `Open the Palette Basket, ${label}`); });
    const head = $('cv-basket-count'); if (head) head.textContent = `${label} · ${d.palettes.length} palette${d.palettes.length === 1 ? '' : 's'}`;
    const st = $('cv-save-state');
    if (st) {
      const saved = store.isSaved(), dirty = store.isDirty();
      st.textContent = d.sample ? 'Sample profile: save it to make it your own.'
        : !saved ? (n ? 'Not saved as a profile yet.' : '')
        : dirty ? 'Changed since you last saved.' : `Saved ${fmtDate(store.profiles.find(p => p.id === d.id)?.updatedAt)}.`;
      st.dataset.state = saved && !dirty ? 'saved' : 'unsaved';
    }
  }

  /* ── one collected color ── */
  function colorRow(c, list, index, palette) {
    const ink = bestTextOn(c.hex).hex;
    const nameId = 'nm-' + c.id, roleId = 'rl-' + c.id, noteId = 'nt-' + c.id;
    const where = palette ? ` in ${palette.name}` : '';
    const mv = (dir, text, label, disabled) => iconButton(text, {
      'aria-label': label, disabled: disabled || null, 'data-focus': `${c.id}:${dir}`,
      onclick: () => { restore = `${c.id}:${dir}`; store.moveColor(c.id, dir); }
    });
    return h('li', { class: 'cv-brow' },
      h('div', { class: 'cv-brow__sw', style: { backgroundColor: c.hex, color: ink }, role: 'img', 'aria-label': `${c.name}, ${c.hex}` }),
      h('div', { class: 'cv-brow__main' },
        h('div', { class: 'cv-brow__top' },
          h('code', { class: 'cv-brow__hex' }, c.hex),
          h('label', { class: 'wm-sr-only', for: nameId }, `Name for ${c.hex}`),
          h('input', { class: 'cv-brow__name', id: nameId, value: c.name, maxlength: '120',
            onchange: e => { if (!e.target.value.trim()) e.target.value = c.name; store.updateColor(c.id, { name: e.target.value }); } })),
        h('div', { class: 'cv-brow__fields' },
          h('label', { class: 'cv-brow__role', for: roleId }, h('span', {}, 'Role'),
            h('select', { id: roleId, onchange: e => store.updateColor(c.id, { role: e.target.value }) },
              h('option', { value: '' }, 'No role'),
              ROLES.map(r => h('option', { value: r, selected: c.role === r || null }, r)))),
          h('details', { class: 'cv-brow__notes', open: c.notes ? true : null },
            h('summary', {}, c.notes ? 'Notes' : 'Add a note'),
            h('label', { class: 'wm-sr-only', for: noteId }, `Notes for ${c.hex}`),
            h('textarea', { id: noteId, rows: '2', maxlength: '1000', placeholder: 'How to use it, what to pair it with, what to avoid…',
              oninput: e => store.updateColor(c.id, { notes: e.target.value }) }, c.notes || ''))),
        c.sourcePaletteName && !palette ? h('p', { class: 'cv-brow__src' }, `From ${c.sourcePaletteName}${c.sourceHarmony ? ' · ' + c.sourceHarmony : ''}`) : null),
      h('div', { class: 'cv-brow__acts' },
        mv(-1, '↑', `Move ${c.hex} up${where}`, index === 0),
        mv(1, '↓', `Move ${c.hex} down${where}`, index === list.length - 1),
        iconButton('Base', { 'aria-label': `Set ${c.hex} as the base color`, onclick: () => { close(); onSetBase(c.hex); } }),
        iconButton('Copy', { 'aria-label': `Copy ${c.hex}`, onclick: () => copyValue(c.hex) }),
        iconButton('Remove', { class: 'cv-mini cv-mini--danger', 'aria-label': `Remove ${c.hex}${where} from the basket`,
          onclick: () => { restore = 'basket-top'; store.removeColor(c.id); announce(`Removed ${c.hex}`); } })));
  }

  function paletteBlock(p, i) {
    const nameId = 'pn-' + p.id, noteId = 'pnt-' + p.id;
    return h('section', { class: 'cv-bpal', 'aria-labelledby': nameId + '-l' },
      h('div', { class: 'cv-bpal__head' },
        h('p', { class: 'cv-pal__family', id: nameId + '-l' }, `${p.harmonyLabel || p.harmony} palette`),
        h('label', { class: 'wm-sr-only', for: nameId }, 'Palette name'),
        h('input', { class: 'cv-bpal__name', id: nameId, value: p.name, maxlength: '120',
          onchange: e => { if (!e.target.value.trim()) e.target.value = p.name; store.updatePalette(p.id, { name: e.target.value }); announce('Palette renamed'); } }),
        h('div', { class: 'cv-brow__acts' },
          iconButton('↑', { 'aria-label': `Move palette ${p.name} up`, disabled: i === 0 || null, 'data-focus': `${p.id}:-1`, onclick: () => { restore = `${p.id}:-1`; store.movePalette(p.id, -1); } }),
          iconButton('↓', { 'aria-label': `Move palette ${p.name} down`, disabled: i === store.draft.palettes.length - 1 || null, 'data-focus': `${p.id}:1`, onclick: () => { restore = `${p.id}:1`; store.movePalette(p.id, 1); } }),
          iconButton('Remove palette', { class: 'cv-mini cv-mini--danger', onclick: async () => {
            if (await confirmAction({ title: `Remove ${p.name}?`, text: `Its ${p.colors.length} colors, roles and notes leave the basket.`, confirm: 'Remove palette' })) {
              restore = 'basket-top'; store.removePalette(p.id); announce(`Removed ${p.name}`);
            }
          } }))),
      p.description ? h('p', { class: 'cv-bpal__about' }, p.description) : null,
      h('div', { class: 'cv-bpal__strip', 'aria-hidden': 'true' }, p.colors.map(c => h('span', { style: { backgroundColor: c.hex } }))),
      h('details', { class: 'cv-brow__notes', open: p.notes ? true : null },
        h('summary', {}, p.notes ? 'Palette notes' : 'Add a palette note'),
        h('label', { class: 'wm-sr-only', for: noteId }, `Notes for ${p.name}`),
        h('textarea', { id: noteId, rows: '2', maxlength: '1000', oninput: e => store.updatePalette(p.id, { notes: e.target.value }) }, p.notes || '')),
      h('ol', { class: 'cv-blist' }, p.colors.map((c, j) => colorRow(c, p.colors, j, p))));
  }

  /* ── profile details form ── */
  function field(id, label, el, hint) {
    return h('div', { class: 'wm-field' }, h('label', { class: 'wm-label', for: id }, label), el, hint ? h('p', { class: 'wm-hint' }, hint) : null);
  }
  function profileForm() {
    const d = store.draft;
    const meta = (key, toValue = v => v) => e => store.updateMeta({ [key]: toValue(e.target.value) });
    const lines = v => v.split('\n').map(s => s.trim()).filter(Boolean);
    const tags = v => v.split(',').map(s => s.trim()).filter(Boolean);
    return h('section', { class: 'cv-bsec cv-profile', 'aria-labelledby': 'cv-prof-title' },
      h('h3', { id: 'cv-prof-title', class: 'cv-bsec__title' }, 'Color Profile'),
      d.sample ? h('p', { class: 'cv-sample' }, 'This is the sample profile. Change anything you like; saving it makes it your own.') : null,
      h('div', { class: 'cv-profile__grid' },
        field('cv-pf-name', 'Profile name', h('input', { class: 'wm-input', id: 'cv-pf-name', value: d.name, maxlength: '120', oninput: meta('name') })),
        field('cv-pf-project', 'Project or brand', h('input', { class: 'wm-input', id: 'cv-pf-project', value: d.projectName || '', maxlength: '120', oninput: meta('projectName') }), 'Optional.'),
        field('cv-pf-desc', 'Description', h('textarea', { class: 'wm-input', id: 'cv-pf-desc', rows: '2', maxlength: '2000', oninput: meta('description') }, d.description || '')),
        field('cv-pf-dir', 'Creative direction and mood', h('textarea', { class: 'wm-input', id: 'cv-pf-dir', rows: '2', maxlength: '2000', oninput: meta('creativeDirection') }, d.creativeDirection || '')),
        field('cv-pf-tags', 'Tags', h('input', { class: 'wm-input', id: 'cv-pf-tags', value: (d.moodKeywords || []).join(', '), oninput: meta('moodKeywords', tags) }), 'Separate with commas, like cosmic, dreamy, bold.'),
        field('cv-pf-avoid', 'Colors to avoid and constraints', h('textarea', { class: 'wm-input', id: 'cv-pf-avoid', rows: '3', oninput: meta('constraints', lines) }, (d.constraints || []).join('\n')), 'One per line.'),
        field('cv-pf-usage', 'Usage guidance', h('textarea', { class: 'wm-input', id: 'cv-pf-usage', rows: '3', oninput: meta('usageGuidance', lines) }, (d.usageGuidance || []).join('\n')), 'One per line, like “Accent only on buttons”.')),
      h('div', { class: 'cv-profile__save' },
        h('button', { type: 'button', class: 'wm-btn', id: 'cv-save', onclick: () => {
          const r = store.saveProfile();
          if (r.saved) { announce(`Saved “${r.profile.name}” to your profiles`); render(); }
        } }, 'Save profile'),
        h('button', { type: 'button', class: 'wm-btn wm-btn--ghost wm-btn--small', onclick: () => onExport(store.draft) }, 'Export'),
        h('button', { type: 'button', class: 'wm-btn wm-btn--ghost wm-btn--small', onclick: () => { close(); onOpenLibrary(); } }, 'Saved profiles'),
        h('p', { class: 'cv-save-state', id: 'cv-save-state', role: 'status' })));
  }

  function render() {
    const d = store.draft, n = countColors(d);
    const s = store.status;
    const notices = [];
    if (s.recovered.length) notices.push(h('p', { class: 'cv-notice' }, 'Some saved Colorverse data couldn’t be read. It was set aside in this browser (not deleted), and everything else loaded normally.'));
    if (s.error) notices.push(h('p', { class: 'cv-notice' }, s.error));
    else if (!s.persisted) notices.push(h('p', { class: 'cv-notice' }, 'This browser isn’t letting Colorverse save, so your basket lasts only until you close the tab.'));

    const empty = h('div', { class: 'cv-empty' },
      h('p', { class: 'cv-empty__title' }, 'Your basket is empty'),
      h('p', {}, 'Press Add on any color or palette in the studio to collect it here. Then give each color a role, add notes, and save the set as a named profile.'));

    fill(body,
      ...notices,
      h('section', { class: 'cv-bsec', 'aria-labelledby': 'cv-bcol-title' },
        h('h3', { id: 'cv-bcol-title', class: 'cv-bsec__title' }, 'Single colors ', h('span', { class: 'cv-range' }, String(d.colors.length))),
        d.colors.length ? h('ol', { class: 'cv-blist' }, d.colors.map((c, i) => colorRow(c, d.colors, i, null)))
          : (n ? h('p', { class: 'wm-hint' }, 'No single colors yet.') : empty)),
      d.palettes.length ? h('section', { class: 'cv-bsec', 'aria-labelledby': 'cv-bpal-title' },
        h('h3', { id: 'cv-bpal-title', class: 'cv-bsec__title' }, 'Palettes ', h('span', { class: 'cv-range' }, String(d.palettes.length))),
        d.palettes.map((p, i) => paletteBlock(p, i))) : null,
      profileForm(),
      h('div', { class: 'cv-bfoot' },
        h('button', { type: 'button', class: 'wm-btn wm-btn--ghost wm-btn--small', disabled: n ? null : true, onclick: async () => {
          if (await confirmAction({ title: 'Clear the basket?', text: `All ${n} colors, with their roles and notes, leave the basket. Saved profiles are not affected.`, confirm: 'Clear basket' })) {
            store.clearBasket(); announce('Basket cleared');
          }
        } }, 'Clear basket'),
        h('button', { type: 'button', class: 'wm-btn wm-btn--ghost wm-btn--small', onclick: async () => {
          if (store.isDirty() && !(await confirmAction({ title: 'Start a new profile?', text: 'This basket has changes that aren’t saved as a profile. They will be lost.', confirm: 'Start new' }))) return;
          store.newDraft(); announce('New empty profile started'); $('cv-pf-name')?.focus();
        } }, 'New profile')),
      h('p', { class: 'cv-storage-note' }, 'Your basket and profiles are saved in this browser on this device only. They are not synced, and clearing your browser’s site data erases them.'));
    updateSummary();
    if (restore) {
      const el = restore === 'basket-top' ? $('cv-bcol-title') : body.querySelector(`[data-focus="${restore}"]`);
      restore = null;
      if (el) { if (el.disabled) (el.previousElementSibling || el.nextElementSibling)?.focus(); else { if (!el.hasAttribute('tabindex') && el.tagName === 'H3') el.setAttribute('tabindex', '-1'); el.focus(); } }
    }
  }

  store.subscribe(what => {
    if (what === 'edit' || what === 'meta') updateSummary();
    else if (dlg.open) render();
    else updateSummary();
  });
  document.querySelectorAll('[data-open-basket]').forEach(b => b.addEventListener('click', open));
  updateSummary();
  return { open, close, render };
}

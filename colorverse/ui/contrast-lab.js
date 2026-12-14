/* ============================================================
   MAGICK MICA COLORVERSE · CONTRAST CHECKER     ui/contrast-lab.js
   ------------------------------------------------------------
   Pick a text color and a background from the base color, the
   basket, white/black, or any HEX. Shows the WCAG ratio, AA/AAA
   for normal and large text and for interface parts, and the
   closest accessible alternatives, which can be used or added to
   the basket. A basket grid checks every pair at once.
   ============================================================ */

import { normalizeHex } from '../engine/color-utils.js';
import { checkPair, suggestAccessible, WCAG } from '../engine/contrast.js';
import { colorName } from '../engine/color-names.js';
import { pairMatrix } from '../engine/color-insight.js';
import { allColors } from '../model/profile-model.js';
import { h, fill, iconButton, announce } from './dom.js';
import { collectColor } from './collect.js';

const $ = id => document.getElementById(id);
const GRID_MAX = 12;

export function createContrastLab({ store }) {
  const root = $('cv-cl');
  let base = '#5146A2';
  const pair = { fg: '#FFFFFF', bg: '#5146A2' };
  let followBase = true;          // background follows the base color until the visitor picks something else

  /* ── a color slot: HEX field, picker, and a quick-pick menu ── */
  function slot(key, label) {
    const id = 'cv-cl-' + key;
    const field = h('input', { class: 'wm-input cv-cl__hex', id, spellcheck: 'false', maxlength: '9', autocomplete: 'off', 'aria-describedby': id + '-hint' });
    const native = h('input', { type: 'color', 'aria-label': `Pick the ${label.toLowerCase()} visually` });
    const menu = h('select', { class: 'wm-input cv-cl__menu', 'aria-label': `Choose the ${label.toLowerCase()} from your colors` });
    const hint = h('p', { class: 'wm-hint', id: id + '-hint' });
    field.addEventListener('input', () => {
      const v = normalizeHex(field.value);
      field.closest('.wm-field').classList.toggle('wm-field--error', !v && field.value.trim() !== '');
      hint.textContent = v ? colorName(v) : field.value.trim() ? 'Type #RRGGBB or #RGB' : '';
      if (v) set(key, v, 'hex');
    });
    native.addEventListener('input', () => set(key, native.value, 'native'));
    menu.addEventListener('change', () => { if (menu.value) set(key, menu.value, 'menu'); menu.value = ''; });
    const el = h('div', { class: 'wm-field cv-cl__slot' },
      h('label', { class: 'wm-label', for: id }, label),
      h('div', { class: 'cv-cl__row' }, field, h('label', { class: 'cv-native' }, native)),
      menu, hint);
    return { el, field, native, menu, hint };
  }

  const slots = { fg: slot('fg', 'Text color'), bg: slot('bg', 'Background') };
  const preview = h('div', { class: 'cv-cl__preview', role: 'img' });
  const results = h('div', { class: 'cv-cl__results', 'aria-live': 'polite' });
  const fixes = h('div', { class: 'cv-cl__fixes' });
  const grid = h('div', { class: 'cv-cl__grid' });

  fill(root,
    h('div', { class: 'cv-cl__top' },
      h('div', { class: 'cv-cl__slots' },
        slots.fg.el,
        h('button', { type: 'button', class: 'wm-btn wm-btn--ghost wm-btn--small cv-cl__swap', onclick: swap, 'aria-label': 'Swap text and background colors' }, '⇅ Swap'),
        slots.bg.el),
      preview),
    results,
    fixes,
    h('p', { class: 'wm-hint cv-cl__note' }, 'This checks two solid colors. Gradients, images, transparency, shadows and very thin type need their own check. One passing pair doesn’t make a whole palette accessible: check each text and background combination you plan to use.'),
    grid);

  function set(key, hexIn, source) {
    const hex = normalizeHex(hexIn);
    if (!hex) return;
    if (key === 'bg' && source !== 'base') followBase = false;
    pair[key] = hex;
    render(key, source);
  }

  function swap() {
    [pair.fg, pair.bg] = [pair.bg, pair.fg];
    followBase = false;
    render(null, 'swap');
    announce(`Swapped: ${pair.fg} text on ${pair.bg}`);
  }

  function menuOptions() {
    const seen = new Set();
    const opt = (hex, text) => { if (seen.has(hex)) return null; seen.add(hex); return h('option', { value: hex }, text); };
    const basket = allColors(store.draft).map(c => opt(c.hex, `${c.name || colorName(c.hex)} · ${c.hex}${c.role ? ' · ' + c.role : ''}`)).filter(Boolean);
    return [
      h('option', { value: '' }, 'Choose a color…'),
      h('optgroup', { label: 'Quick picks' }, opt(base, `Base color · ${base}`), opt('#FFFFFF', 'White · #FFFFFF'), opt('#000000', 'Black · #000000')),
      basket.length ? h('optgroup', { label: 'From your basket' }, basket) : null
    ];
  }

  function passCell(ok, label) {
    return h('span', { class: ok ? 'cv-pass' : 'cv-fail' }, ok ? 'Pass' : 'Fail', h('span', { class: 'wm-sr-only' }, ' ' + label));
  }

  function suggestionCard(title, s, apply) {
    if (!s) return null;
    return h('li', { class: 'cv-cl__fix' },
      h('span', { class: 'cv-cl__fixchip', style: { backgroundColor: apply === 'fg' ? pair.bg : s.hex, color: apply === 'fg' ? s.hex : pair.fg }, 'aria-hidden': 'true' }, 'Aa'),
      h('div', { class: 'cv-cl__fixtext' },
        h('p', { class: 'cv-cl__fixtitle' }, title),
        h('p', {}, h('code', {}, s.hex), ' ', colorName(s.hex), h('span', { class: 'cv-range' }, ` · ${(Math.floor(s.ratio * 100) / 100).toFixed(2)}:1 · ${s.direction}`))),
      h('div', { class: 'cv-cl__fixbtns' },
        iconButton('Use', { 'aria-label': `Use ${s.hex} as the ${apply === 'fg' ? 'text color' : 'background'}`, onclick: () => { set(apply, s.hex, 'fix'); announce(`Now checking ${pair.fg} on ${pair.bg}`); } }),
        iconButton('Add', { class: 'cv-mini cv-mini--add', 'aria-label': `Add ${s.hex} to the basket`, onclick: () => collectColor(s.hex, { notes: `Accessible alternative: ${s.ratio.toFixed(2)}:1 ${apply === 'fg' ? 'as text on' : 'as background behind'} ${apply === 'fg' ? pair.bg : pair.fg}.` }) })));
  }

  function renderFixes(r) {
    if (r.aaaNormal) { fill(fixes, h('p', { class: 'cv-cl__ok' }, 'This pair passes every text level. No change needed.')); return; }
    const want = r.aaNormal ? [['AAA', WCAG.AAA_NORMAL]] : [['AA', WCAG.AA_NORMAL], ['AAA', WCAG.AAA_NORMAL]];
    const items = [];
    for (const [lvl, target] of want) {
      const f = suggestAccessible(pair.fg, pair.bg, target);
      const b = suggestAccessible(pair.bg, pair.fg, target);
      items.push(suggestionCard(`Text color for ${lvl} (${target}:1), same hue`, f, 'fg'));
      items.push(suggestionCard(`Background for ${lvl} (${target}:1), same hue`, b, 'bg'));
    }
    const list = items.filter(Boolean);
    fill(fixes,
      h('h3', { class: 'wm-label' }, r.aaNormal ? 'Closest alternatives for AAA' : 'Closest accessible alternatives'),
      list.length
        ? h('ul', { class: 'cv-cl__fixlist', role: 'list' }, list)
        : h('p', { class: 'wm-hint' }, 'Neither color can reach this level by changing lightness alone. Try black or white for one of them.'),
      h('p', { class: 'wm-hint' }, 'Each alternative keeps the hue and changes lightness as little as possible. Chroma may drop where a screen can’t show it.'));
  }

  function renderGrid() {
    const hexes = allColors(store.draft).map(c => c.hex);
    const unique = [...new Set(hexes)];
    if (unique.length < 2) {
      fill(grid, h('h3', { class: 'wm-label' }, 'Basket pairs'),
        h('p', { class: 'wm-hint' }, 'Add two or more colors to your basket to check every pair at once.'));
      return;
    }
    const shown = unique.slice(0, GRID_MAX);
    const m = pairMatrix(shown);
    const cell = (c, i, j) => {
      if (!c) return h('td', { class: 'cv-cl__same' }, h('span', { class: 'wm-sr-only' }, 'same color'), '—');
      const lvl = c.aaaNormal ? 'AAA' : c.aaNormal ? 'AA' : c.aaLarge ? 'Large' : '';
      return h('td', {}, h('button', {
        type: 'button', class: 'cv-cl__cell' + (lvl ? ' is-' + lvl.toLowerCase() : ''),
        'aria-label': `${c.fg} text on ${c.bg}: ${c.ratioText}, ${lvl ? lvl + ' passes' : 'fails AA'}. Load this pair into the checker`,
        onclick: () => { pair.fg = c.fg; pair.bg = c.bg; followBase = false; render(null, 'grid'); root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); slots.fg.field.focus({ preventScroll: true }); }
      }, h('span', {}, c.ratioText.replace(':1', '')), h('small', {}, lvl || 'fail')));
    };
    fill(grid,
      h('h3', { class: 'wm-label' }, 'Basket pairs ', h('span', { class: 'cv-range' }, 'rows are text, columns are backgrounds. Tap a cell to check it.')),
      unique.length > GRID_MAX ? h('p', { class: 'wm-hint' }, `Showing the first ${GRID_MAX} of ${unique.length} colors.`) : null,
      h('div', { class: 'cv-table-scroll' },
        h('table', { class: 'cv-table cv-cl__matrix' },
          h('caption', { class: 'wm-sr-only' }, 'Contrast ratio of every basket color as text on every other basket color'),
          h('thead', {}, h('tr', {}, h('td', {}), m.hexes.map(bg => h('th', { scope: 'col' }, h('span', { class: 'cv-cl__dot', style: { backgroundColor: bg }, 'aria-hidden': 'true' }), h('code', {}, bg))))),
          h('tbody', {}, m.rows.map((row, i) => h('tr', {},
            h('th', { scope: 'row' }, h('span', { class: 'cv-cl__dot', style: { backgroundColor: m.hexes[i] }, 'aria-hidden': 'true' }), h('code', {}, m.hexes[i])),
            row.map((c, j) => cell(c, i, j))))))),
      h('p', { class: 'wm-hint' }, 'AAA: 7:1 or more. AA: 4.5:1 or more. Large: 3:1 or more, for text 24px and up (or 19px bold) and for interface parts. Fail: under 3:1.'));
  }

  function render(changedKey, source) {
    for (const key of ['fg', 'bg']) {
      const s = slots[key], hex = pair[key];
      if (!(key === changedKey && source === 'hex')) s.field.value = hex;
      if (!(key === changedKey && source === 'native')) s.native.value = hex.toLowerCase();
      s.field.closest('.wm-field').classList.remove('wm-field--error');
      s.hint.textContent = colorName(hex);
    }
    const r = checkPair(pair.fg, pair.bg);
    preview.style.backgroundColor = pair.bg;
    preview.style.color = pair.fg;
    preview.setAttribute('aria-label', `Sample: ${pair.fg} text on ${pair.bg}`);
    fill(preview,
      h('p', { class: 'cv-cl__big' }, 'Large text 24px'),
      h('p', { class: 'cv-cl__body' }, 'Body text at 16px. Every color has another universe.'),
      h('p', { class: 'cv-cl__small' }, 'Small print, 13px'),
      h('span', { class: 'cv-cl__ui', style: { borderColor: pair.fg } }, 'Button outline'));
    fill(results,
      h('p', { class: 'cv-cl__ratio' }, h('span', { class: 'cv-cl__num' }, r.ratioText), h('span', { class: 'cv-range' }, ' contrast ratio (1 to 21)')),
      h('table', { class: 'cv-table cv-cl__levels' },
        h('caption', { class: 'wm-sr-only' }, `WCAG results for ${pair.fg} on ${pair.bg}`),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Use'), h('th', { scope: 'col' }, 'AA'), h('th', { scope: 'col' }, 'AAA'))),
        h('tbody', {},
          h('tr', {}, h('th', { scope: 'row' }, 'Body text'), h('td', {}, passCell(r.aaNormal, 'AA body text, needs 4.5:1')), h('td', {}, passCell(r.aaaNormal, 'AAA body text, needs 7:1'))),
          h('tr', {}, h('th', { scope: 'row' }, 'Large text'), h('td', {}, passCell(r.aaLarge, 'AA large text, needs 3:1')), h('td', {}, passCell(r.aaaLarge, 'AAA large text, needs 4.5:1'))),
          h('tr', {}, h('th', { scope: 'row' }, 'Icons and outlines'), h('td', {}, passCell(r.ratio >= 3, 'AA interface parts, needs 3:1')), h('td', {}, h('span', { class: 'cv-range' }, 'no AAA level'))))));
    renderFixes(r);
  }

  function refreshMenus() {
    for (const key of ['fg', 'bg']) fill(slots[key].menu, menuOptions());
    renderGrid();
  }

  store.subscribe(what => { if (what !== 'library') refreshMenus(); });

  return {
    setBase(hex) {
      base = hex;
      if (followBase) { pair.bg = hex; pair.fg = checkPair('#FFFFFF', hex).ratio >= checkPair('#000000', hex).ratio ? '#FFFFFF' : '#000000'; }
      refreshMenus();
      render(null, 'base');
    },
    /** load a pair from elsewhere (e.g. a basket button) */
    check(fg, bg) { pair.fg = normalizeHex(fg) || pair.fg; pair.bg = normalizeHex(bg) || pair.bg; followBase = false; render(null, 'load'); }
  };
}

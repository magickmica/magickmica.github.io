/* ============================================================
   MAGICK MICA CHROMAGICK · PICK FROM A PHOTO   ui/photo-picker.js
   ------------------------------------------------------------
   Choose, drop or paste a photo, then tap (or drag a finger, or
   hover and click) anywhere on it to grab that exact color. A
   magnifier shows the pixels under your finger. The photo's main
   colors are pulled out as a small palette.

   The photo is drawn into a canvas on this page and never leaves
   the device: no upload, nothing stored. Closing the tab or
   choosing "Remove photo" forgets it.
   ============================================================ */

import { pixelAt, averageAt, extractPalette, photoPaletteId, IMAGE_PALETTE_VERSION } from '../engine/image-palette.js';
import { colorName } from '../engine/color-names.js';
import { bestTextOn } from '../engine/contrast.js';
import { h, fill, copyValue, iconButton, announce } from './dom.js';
import { collectColor, collectPalette } from './collect.js';

const $ = id => document.getElementById(id);
const MAX_SIDE = 2000;          // longest side kept in memory; plenty for picking, kind to phones
const LOUPE_PX = 11;            // pixels shown across the magnifier
const PICKS_MAX = 12;

export function createPhotoPicker({ onSetBase }) {
  const zone = $('cv-photo-drop'), fileIn = $('cv-photo-file'), stageWrap = $('cv-photo-work');
  const canvas = $('cv-photo-canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  const stage = $('cv-photo-stage'), marker = $('cv-photo-marker'), loupe = $('cv-photo-loupe'), lctx = loupe.getContext('2d');
  const smoothBox = $('cv-photo-smooth'), countSel = $('cv-photo-count');
  let pixels = null, W = 0, H = 0, fileLabel = '';
  let cursor = null;            // { x, y } in image pixels: where the crosshair sits
  let picked = null;            // last committed color
  let picks = [];               // colors picked from this photo
  let palette = [];
  let dragging = false;

  /* ── loading ── */
  fileIn.addEventListener('change', () => { if (fileIn.files[0]) load(fileIn.files[0]); fileIn.value = ''; });
  $('cv-photo-change').addEventListener('click', () => fileIn.click());
  $('cv-photo-remove').addEventListener('click', clear);
  ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, () => zone.classList.remove('is-over')));
  zone.addEventListener('drop', e => { e.preventDefault(); const f = [...(e.dataTransfer?.files || [])].find(isImage); if (f) load(f); else announce('Drop a picture file (JPG, PNG, WebP or GIF).', 'warn'); });
  // dropping a new photo on the one already showing swaps it
  stage.addEventListener('dragover', e => e.preventDefault());
  stage.addEventListener('drop', e => { e.preventDefault(); const f = [...(e.dataTransfer?.files || [])].find(isImage); if (f) load(f); });
  // paste a screenshot anywhere on the page (but leave text fields alone)
  document.addEventListener('paste', e => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const f = [...(e.clipboardData?.files || [])].find(isImage);
    if (!f) return;
    e.preventDefault(); load(f);
    $('cv-photo-title').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  function isImage(f) { return f && (/^image\//.test(f.type) || /\.(jpe?g|png|gif|webp|avif|bmp|heic|heif)$/i.test(f.name || '')); }

  async function decode(file) {
    if ('createImageBitmap' in window) {
      try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* fall back to <img> */ }
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      return img;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  }

  async function load(file) {
    if (!isImage(file)) { announce('That doesn’t look like a picture. Try a JPG, PNG, WebP or GIF.', 'warn'); return; }
    zone.setAttribute('aria-busy', 'true');
    let src;
    try { src = await decode(file); }
    catch (e) {
      zone.removeAttribute('aria-busy');
      announce(/heic|heif/i.test(file.type + file.name) ? 'This browser can’t open HEIC photos. Save it as a JPG first, or open this page on your iPhone.' : 'That picture couldn’t be opened. Try a JPG, PNG, WebP or GIF.', 'warn');
      return;
    }
    const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
    if (!sw || !sh) { zone.removeAttribute('aria-busy'); announce('That picture is empty.', 'warn'); return; }
    const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
    W = Math.max(1, Math.round(sw * scale)); H = Math.max(1, Math.round(sh * scale));
    canvas.width = W; canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, W, H);
    if (src.close) src.close();
    try { pixels = ctx.getImageData(0, 0, W, H).data; }
    catch (e) { zone.removeAttribute('aria-busy'); announce('This browser wouldn’t let the page read that picture.', 'warn'); return; }
    zone.removeAttribute('aria-busy');
    fileLabel = (file.name || 'pasted picture').slice(0, 80);
    canvas.setAttribute('aria-label', `Your photo, ${fileLabel}. Use the arrow keys to move the crosshair and Enter to pick the color under it.`);
    picks = []; picked = null;
    cursor = { x: Math.floor(W / 2), y: Math.floor(H / 2) };
    zone.hidden = true; stageWrap.hidden = false;
    hideLoupe();
    placeMarker();
    renderPicked(null);
    renderPicks();
    buildPalette();
    announce('Photo ready. Tap anywhere on it to pick a color.');
  }

  function clear() {
    pixels = null; W = H = 0; picks = []; picked = null; palette = []; cursor = null;
    canvas.width = canvas.height = 1;
    stageWrap.hidden = true; zone.hidden = false;
    fill($('cv-photo-palette'));
    fileIn.focus();
    announce('Photo removed from the page');
  }

  /* ── picking ── */
  function colorAt(x, y) {
    if (!pixels) return null;
    return smoothBox.checked ? averageAt(pixels, W, H, x, y, 1) : pixelAt(pixels, W, x, y);
  }
  smoothBox.addEventListener('change', () => { if (cursor) renderPicked(colorAt(cursor.x, cursor.y), true); });

  /** client (screen) point → image pixel, clamped inside the picture */
  function toImage(e) {
    const r = canvas.getBoundingClientRect();
    const x = Math.min(W - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * W)));
    const y = Math.min(H - 1, Math.max(0, Math.floor((e.clientY - r.top) / r.height * H)));
    return { x, y };
  }

  canvas.addEventListener('pointerdown', e => {
    if (!pixels || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    dragging = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    move(e);
  });
  canvas.addEventListener('pointermove', e => {
    if (!pixels) return;
    if (dragging) move(e);
    else if (e.pointerType === 'mouse') drawLoupe(e, toImage(e));   // hover: magnifier only, the pick stays put
  });
  canvas.addEventListener('pointerup', e => {
    if (!dragging) return;
    dragging = false;
    move(e);
    commit();
    if (e.pointerType !== 'mouse') hideLoupe();
  });
  canvas.addEventListener('pointercancel', () => { dragging = false; hideLoupe(); });
  canvas.addEventListener('pointerleave', e => { if (!dragging && e.pointerType === 'mouse') hideLoupe(); });

  function move(e) {
    cursor = toImage(e);
    placeMarker();
    drawLoupe(e, cursor);
    renderPicked(colorAt(cursor.x, cursor.y), true);
  }

  // keyboard: arrows move the crosshair (Shift = 10 px), Enter or Space picks
  canvas.addEventListener('keydown', e => {
    if (!pixels) return;
    const step = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d) {
      e.preventDefault();
      cursor = { x: Math.min(W - 1, Math.max(0, cursor.x + d[0])), y: Math.min(H - 1, Math.max(0, cursor.y + d[1])) };
      placeMarker();
      renderPicked(colorAt(cursor.x, cursor.y), true);
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); commit(); }
  });
  canvas.addEventListener('focus', () => { stage.classList.add('is-focus'); placeMarker(); });
  canvas.addEventListener('blur', () => stage.classList.remove('is-focus'));

  function placeMarker() {
    if (!cursor) return;
    marker.style.left = ((cursor.x + 0.5) / W * 100) + '%';
    marker.style.top = ((cursor.y + 0.5) / H * 100) + '%';
  }

  function drawLoupe(e, at) {
    const size = loupe.width, cell = size / LOUPE_PX, half = Math.floor(LOUPE_PX / 2);
    lctx.imageSmoothingEnabled = false;
    lctx.fillStyle = '#ffffff';
    lctx.fillRect(0, 0, size, size);
    lctx.drawImage(canvas, at.x - half, at.y - half, LOUPE_PX, LOUPE_PX, 0, 0, size, size);
    // outline the pixel (or the 3×3 square) being read
    const n = smoothBox.checked ? 3 : 1, o = (half - (n - 1) / 2) * cell;
    lctx.lineWidth = 2; lctx.strokeStyle = '#ffffff'; lctx.strokeRect(o - 1, o - 1, cell * n + 2, cell * n + 2);
    lctx.lineWidth = 1; lctx.strokeStyle = '#1b1631'; lctx.strokeRect(o - 2.5, o - 2.5, cell * n + 5, cell * n + 5);
    // sit above a finger, beside a mouse; stay inside the stage
    const sr = stage.getBoundingClientRect(), lw = loupe.offsetWidth || 120;
    let left = e.clientX - sr.left - lw / 2, top = e.clientY - sr.top - lw - (e.pointerType === 'mouse' ? 24 : 56);
    if (e.pointerType === 'mouse') left += lw / 2 + 24;
    if (top < 4) top = e.clientY - sr.top + 32;
    left = Math.max(4, Math.min(sr.width - lw - 4, left));
    loupe.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    loupe.hidden = false;
  }
  function hideLoupe() { loupe.hidden = true; }

  function commit() {
    const hex = cursor && colorAt(cursor.x, cursor.y);
    if (!hex) { announce('That spot is see-through. Pick somewhere with color.', 'warn'); return; }
    picked = hex;
    picks = [hex, ...picks.filter(x => x !== hex)].slice(0, PICKS_MAX);
    renderPicked(hex);
    renderPicks();
    announce(`Picked ${hex}, ${colorName(hex)}`);
  }

  /* ── the picked color panel ── */
  function renderPicked(hex, live = false) {
    const box = $('cv-photo-picked');
    if (!hex) {
      fill(box, h('div', { class: 'cv-photo__chip cv-photo__chip--empty' }),
        h('p', { class: 'wm-hint' }, 'Tap anywhere on your photo to pick that exact color. On a phone, drag your finger to see a magnifier, then let go.'));
      return;
    }
    const ink = bestTextOn(hex).hex;
    const isPicked = !live || hex === picked;
    fill(box,
      h('div', { class: 'cv-photo__chip', style: { backgroundColor: hex, color: ink }, role: 'img', 'aria-label': `${hex}, ${colorName(hex)}` },
        h('span', { class: 'cv-photo__chip-tag' }, isPicked && picked ? 'Picked' : 'Under the crosshair')),
      h('p', { class: 'cv-photo__hex' }, h('code', {}, hex), ' ', h('span', { class: 'cv-photo__name' }, colorName(hex))),
      h('div', { class: 'cv-photo__btns' },
        h('button', { type: 'button', class: 'wm-btn wm-btn--small', onclick: () => onSetBase(hex) }, 'Explore this color'),
        iconButton('Add', { class: 'cv-mini cv-mini--add', 'aria-label': `Add ${hex} to the basket`, onclick: () => collectColor(hex, { notes: `Picked from a photo (${fileLabel})` }) }),
        iconButton('Copy HEX', { 'aria-label': `Copy ${hex}`, onclick: () => copyValue(hex, 'HEX') })));
  }

  function renderPicks() {
    const box = $('cv-photo-picks');
    if (!picks.length) { fill(box, h('p', { class: 'wm-hint' }, 'Colors you pick from this photo gather here.')); return; }
    fill(box,
      h('div', { class: 'cv-recent__list' }, picks.map(hex => h('button', {
        type: 'button', class: 'cv-recent__btn', style: { backgroundColor: hex }, title: hex,
        'aria-label': `Show ${hex} again`, 'aria-current': hex === picked ? 'true' : null,
        onclick: () => { picked = hex; renderPicked(hex); renderPicks(); }
      }))),
      picks.length > 1 ? h('div', { class: 'cv-photo__btns' },
        iconButton('Add all picks as a palette', { onclick: () => collectPalette(asPalette(picks.map(hex => ({ hex })), 'Picked from your photo', 'Colors you tapped on your photo, newest first.')) }),
        iconButton('Copy all HEX', { onclick: () => copyValue(picks.join(' '), 'picks') })) : null);
  }

  /* ── the photo's main colors ── */
  countSel.addEventListener('change', buildPalette);

  function asPalette(colors, title, about) {
    const list = colors.slice(0, 12).map((c, i) => ({ hex: c.hex, name: colorName(c.hex), role: c.share != null ? `${Math.max(1, Math.round(c.share * 100))}% of photo` : `Pick ${i + 1}` }));
    return { id: photoPaletteId(list), title, family: 'photo', familyLabel: 'From a photo', about: `${about} Photo: ${fileLabel}.`, baseHex: list[0]?.hex, version: IMAGE_PALETTE_VERSION, colors: list };
  }

  function buildPalette() {
    if (!pixels) return;
    palette = extractPalette(pixels, { count: Number(countSel.value) || 6 });
    const pal = asPalette(palette, 'Main colors of your photo', 'The colors that cover the most of the picture, biggest first.');
    const swatches = pal.colors.map(c => {
      const ink = bestTextOn(c.hex).hex;
      return h('li', { class: 'cv-pal__sw' },
        h('div', { class: 'cv-pal__color', style: { backgroundColor: c.hex, color: ink }, role: 'img', 'aria-label': `${c.hex}, ${c.name}, ${c.role}` },
          h('span', { class: 'cv-pal__role' }, c.role)),
        h('div', { class: 'cv-pal__meta' },
          h('code', {}, c.hex),
          h('span', { class: 'cv-pal__name' }, c.name),
          h('span', { class: 'cv-pal__btns' },
            iconButton('Add', { class: 'cv-mini cv-mini--add', 'aria-label': `Add ${c.hex} to the basket`, onclick: () => collectColor(c.hex, { sourcePaletteId: pal.id, sourcePaletteName: pal.title, sourceHarmony: pal.familyLabel, notes: `From a photo: ${c.role}` }) }),
            iconButton('Copy', { 'aria-label': `Copy ${c.hex}`, onclick: () => copyValue(c.hex) }),
            iconButton('Base', { 'aria-label': `Explore ${c.hex}`, onclick: () => onSetBase(c.hex) }))));
    });
    fill($('cv-photo-palette'),
      h('ul', { class: 'cv-pal__strip cv-photo__strip', role: 'list' }, swatches),
      h('div', { class: 'cv-pal__actions' },
        h('button', { type: 'button', class: 'wm-btn wm-btn--small', onclick: () => collectPalette(pal) }, 'Add palette'),
        iconButton('Copy all HEX', { onclick: () => copyValue(pal.colors.map(c => c.hex).join(' '), 'palette') })));
  }

  return { load };
}

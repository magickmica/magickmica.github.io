/* ============================================================
   THE WONDER MACHINE · NOTES INPUT          shared/notes-input.js
   ------------------------------------------------------------
   The "whose words?" box shared by every notes-based machine:
   a Substack handle (read through Magick Mica's own relay only),
   pasted writing (never leaves the browser), or a bundled sample.

     const box = mountNotesInput(el, {
       id: 'vg', label: 'Whose garden are we growing?', cta: 'Grow my garden ❀',
       year, sampleUrl: '../word-galaxy/sample-notes.json', onSource: src => {...}
     });
     src = { kind: 'notes'|'paste'|'sample', handle, label, texts, dated: [{date,text}], meta }

   Nothing is saved. Results from the relay are memoized in memory
   for this visit by notes-source.js.
   ============================================================ */
import { parseHandle } from './handle.js';
import { FETCH_MESSAGES } from './fetch-guard.js';
import { readNotes } from '../word-galaxy/notes-source.js';

export const MAX_PASTE_WORDS = 60000;
const fmt = n => Number(n || 0).toLocaleString('en-US');
const day = d => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

/** Split pasted writing into pieces at blank lines. */
export function splitPaste(text) {
  return String(text || '').split(/\n\s*\n+/).map(s => s.trim()).filter(Boolean);
}

export function mountNotesInput(root, opts) {
  const o = Object.assign({ id: 'ni', label: 'Whose words are we exploring?', cta: 'Go ✦', pasteCta: 'Use this writing ✦',
    sampleLabel: 'Try a sample', sampleUrl: null, year: new Date().getFullYear(), paste: true, privacy: true, onSource() {} }, opts);
  const id = s => o.id + '-' + s;
  let ctl = null, year = o.year;

  root.classList.add('wm-ni');
  root.innerHTML = `
  <form class="wm-stack" id="${id('form')}" autocomplete="off" novalidate>
    <div class="wm-field" id="${id('field')}">
      <label class="wm-label" for="${id('handle')}"></label>
      <div class="wm-inline">
        <div class="wm-ni__at"><span aria-hidden="true">@</span><input class="wm-input" id="${id('handle')}" type="text" placeholder="yourhandle" autocapitalize="off" spellcheck="false" aria-describedby="${id('hint')}"></div>
        <button class="wm-btn" id="${id('go')}" type="submit"></button>
      </div>
      <p class="wm-hint" id="${id('hint')}"></p>
    </div>
  </form>
  <div class="wm-ni__alt"></div>
  <form class="wm-stack wm-ni__paste" id="${id('paste')}" hidden novalidate>
    <div class="wm-field">
      <label class="wm-label" for="${id('text')}">Paste your own writing</label>
      <textarea class="wm-input" id="${id('text')}" rows="7" maxlength="400000" placeholder="Paste notes, posts or anything you’ve written. Leave a blank line between pieces."></textarea>
      <p class="wm-hint">Stays in your browser. It’s never sent anywhere or saved. Up to about 60,000 words.</p>
    </div>
    <div class="wm-inline"><button class="wm-btn" type="submit"></button></div>
  </form>
  <div class="wm-ni__status" id="${id('status')}" aria-live="polite"></div>`;
  const $ = s => root.querySelector('#' + id(s));
  root.querySelector('label.wm-label').textContent = o.label;
  $('go').textContent = o.cta;
  $('paste').querySelector('button').textContent = o.pasteCta;
  const hintText = () => 'Your handle, or a link like substack.com/@you. Reads public notes from ' + year + '. Busy accounts can take a minute.';
  $('hint').textContent = hintText();

  const alt = root.querySelector('.wm-ni__alt');
  let pasteBtn = null, sampleBtn = null;
  if (o.paste) { pasteBtn = el('button', 'wm-btn wm-btn--ghost wm-btn--small', 'Paste writing instead'); pasteBtn.type = 'button'; pasteBtn.setAttribute('aria-expanded', 'false'); pasteBtn.setAttribute('aria-controls', id('paste')); alt.append(pasteBtn); }
  if (o.sampleUrl) { sampleBtn = el('button', 'wm-btn wm-btn--ghost wm-btn--small', o.sampleLabel); sampleBtn.type = 'button'; alt.append(sampleBtn); }
  if (o.privacy) {
    const p = el('p', 'wm-privacy wm-ni__privacy'), s = el('span');
    s.append(el('b', null, 'What this reads. '), 'Only public notes, fetched through Magick Mica’s own relay, which briefly caches public Substack data for 15 minutes. Nothing is saved on your device or anywhere else.' + (o.paste ? ' Pasted writing never leaves your browser.' : ''));
    p.append(s); root.append(p);
  }

  function status(node) { const b = $('status'); b.replaceChildren(); if (node) b.append(node); }
  function loading(text, pct) {
    let w = $('status').querySelector('.wm-loading');
    if (!w) {
      w = el('div', 'wm-loading' + (pct == null ? ' wm-loading--indeterminate' : '')); w.setAttribute('role', 'status');
      const bar = el('div', 'wm-loading__bar'); bar.append(el('i'));
      const cancel = el('button', 'wm-btn wm-btn--ghost wm-btn--small', 'Cancel'); cancel.type = 'button'; cancel.onclick = () => ctl && ctl.abort();
      const row = el('div', 'wm-inline'); row.append(cancel);
      w.append(el('p', 'wm-loading__text'), bar, row); status(w);
    }
    w.querySelector('.wm-loading__text').textContent = text;
    if (pct != null) { w.classList.remove('wm-loading--indeterminate'); w.style.setProperty('--wm-progress', Math.round(pct) + '%'); }
  }
  function error(title, text, { retry, paste } = {}) {
    const w = el('div', 'wm-error'); w.setAttribute('role', 'alert');
    w.append(el('p', 'wm-error__title', title), el('p', 'wm-error__text', text));
    const row = el('div', 'wm-inline');
    if (retry) { const b = el('button', 'wm-btn wm-btn--small', 'Try again'); b.type = 'button'; b.onclick = retry; row.append(b); }
    if (paste && o.paste) { const b = el('button', 'wm-btn wm-btn--ghost wm-btn--small', 'Paste writing instead'); b.type = 'button'; b.onclick = () => openPaste(true); row.append(b); }
    if (row.childElementCount) w.append(row);
    status(w);
  }
  function partialNotice(r, input) {
    const w = el('div', 'wm-error wm-ni__partial'); w.setAttribute('role', 'status');
    w.append(el('p', 'wm-error__title', 'Only part of ' + year + ' so far'),
      el('p', 'wm-error__text', 'Substack stopped answering after ' + fmt(r.notes.length) + ' notes' + (r.readBackTo ? ', back to ' + day(r.readBackTo) : '') + '. Busy accounts sometimes need a second pass. What you see uses only the notes read so far.'));
    const row = el('div', 'wm-inline');
    const b = el('button', 'wm-btn wm-btn--small', 'Keep reading'); b.type = 'button'; b.onclick = () => mapHandle(input, { resume: true });
    row.append(b); w.append(row); status(w);
  }
  function busy(b) { $('go').disabled = b; if (sampleBtn) sampleBtn.disabled = b; $('paste').querySelector('button').disabled = b; }
  function fieldError(msg) {
    $('field').classList.toggle('wm-field--error', !!msg);
    $('hint').textContent = msg || hintText();
    $('handle').setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function openPaste(focus) {
    $('paste').hidden = false; pasteBtn && pasteBtn.setAttribute('aria-expanded', 'true');
    if (focus) { $('text').focus(); $('paste').scrollIntoView({ block: 'center' }); }
  }

  async function mapHandle(input, { resume = false } = {}) {
    const parsed = parseHandle(input);
    if (!parsed.ok) { fieldError(parsed.message); $('handle').focus(); return; }
    fieldError('');
    if (ctl) ctl.abort();
    const mine = ctl = new AbortController();
    busy(true); loading('Gathering words across the cosmos…');
    const slow = setTimeout(() => { if (ctl === mine) loading('This one is taking the scenic route. Still reading…'); }, 20000);
    try {
      const r = await readNotes(parsed, { year, resume, signal: mine.signal,
        onProgress: p => p.waiting ? loading('Substack asked us to slow down. Waiting ' + p.waiting + ' seconds, then reading on from ' + day(p.oldest) + '…') : loading('Gathering words… ' + fmt(p.notes) + ' notes from ' + year + (p.oldest ? ', back to ' + day(p.oldest) : ''), p.pct) });
      if (mine.signal.aborted) return;
      status(null);
      o.onSource({ kind: 'notes', handle: r.profile.handle, label: r.profile.name || '@' + r.profile.handle,
        texts: r.notes.map(n => n.text), dated: r.notes, year, meta: r });
      if (r.partial) partialNotice(r, input);
    } catch (e) {
      const kind = e && e.kind;
      if (kind === 'cancelled') error('Stopped', FETCH_MESSAGES.cancelled);
      else if (kind === 'not-found') { error('We couldn’t find that account', 'Check the handle: it’s the part after the @ on a Substack profile.'); fieldError('We couldn’t find “' + String(input).trim() + '”.'); }
      else if (kind === 'blocked-host') error('Something went wrong', FETCH_MESSAGES['blocked-host']);
      else {
        error(kind === 'rate-limited' ? 'The machine is very busy' : 'The signal is fuzzy right now',
          (FETCH_MESSAGES[kind] || 'Something unexpected happened. Please try again in a minute.') + (o.paste ? ' If it keeps happening, you can paste writing instead.' : ''),
          { retry: () => mapHandle(input), paste: true });
        if (window.console) console.warn('Wonder Machine notes:', e);
      }
    } finally {
      clearTimeout(slow);
      if (ctl === mine) { ctl = null; busy(false); }
    }
  }
  function mapPaste(text) {
    const words = (String(text).match(/\S+/g) || []).length;
    if (!words) { error('Nothing here yet', 'Paste some writing first.'); return; }
    if (words > MAX_PASTE_WORDS) { error('That’s a whole library', 'Please paste up to about ' + fmt(MAX_PASTE_WORDS) + ' words at a time.'); return; }
    status(null);
    const pieces = splitPaste(text);
    o.onSource({ kind: 'paste', handle: null, label: 'your pasted writing', texts: pieces, dated: null, year: null, meta: { pieces: pieces.length, words } });
  }
  async function mapSample() {
    busy(true); loading('Opening the sample…');
    try {
      const res = await fetch(o.sampleUrl);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const s = await res.json();
      status(null);
      o.onSource({ kind: 'sample', handle: s.handle, label: s.name, texts: s.notes.map(n => n.text), dated: s.notes, year: s.year,
        meta: { year: s.year, sampleSize: s.notes.length, about: s.about } });
    } catch (e) { error('The sample didn’t open', 'Please refresh the page and try again.'); }
    finally { busy(false); }
  }

  $('form').addEventListener('submit', e => { e.preventDefault(); mapHandle($('handle').value); });
  $('handle').addEventListener('input', () => { if ($('field').classList.contains('wm-field--error')) fieldError(''); });
  $('paste').addEventListener('submit', e => { e.preventDefault(); mapPaste($('text').value); });
  if (pasteBtn) pasteBtn.addEventListener('click', () => { if ($('paste').hidden) openPaste(true); else { $('paste').hidden = true; pasteBtn.setAttribute('aria-expanded', 'false'); } });
  if (sampleBtn) sampleBtn.addEventListener('click', mapSample);

  return {
    mapHandle: h => { $('handle').value = h; return mapHandle(h); },
    mapPaste, mapSample, error, clear: () => status(null),
    setYear(y) { year = y; fieldError(''); },
    reset() { $('handle').value = ''; status(null); fieldError(''); },
    focus() { $('handle').focus(); },
    get input() { return $('handle'); }
  };
}

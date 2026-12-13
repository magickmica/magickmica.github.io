/* ============================================================
   THE WONDER MACHINE · HOME                          home.js
   Draws the project cards from shared/registry.js. If one card
   fails, the rest still draw; if the registry can't load, the
   page shows a calm message instead of an empty hole.
   ============================================================ */
import { CATEGORIES, STATUSES, projectsByCategory, projectHref, listedProjects } from './shared/registry.js';

const $ = sel => document.querySelector(sel);

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  for (const k in attrs || {}) {
    if (attrs[k] == null || attrs[k] === false) continue;
    if (k === 'class') n.className = attrs[k];
    else if (k === 'style') n.setAttribute('style', attrs[k]);
    else n.setAttribute(k, attrs[k]);
  }
  kids.flat().forEach(c => { if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return n;
}

const CAT_NAMES = Object.fromEntries(CATEGORIES.map(c => [c.id, c.name]));
const SAFE_COLOR = /^#[0-9a-f]{3,8}$/i;
// Images may only come from this site (a path), never another server.
const SAFE_IMAGE = /^(\.{0,2}\/)?[\w\-./]+\.(png|jpe?g|webp|gif|svg|avif)$/i;

function statusLabel(status) {
  return el('span', { class: 'wm-status', 'data-status': status }, STATUSES[status] || status);
}

function card(p, { feature = false } = {}) {
  // Routes are written from the site root; link relatively so the home works from any host.
  const route = projectHref(p);
  const href = route && route.indexOf('/wonder-machine/') === 0 ? route.slice('/wonder-machine/'.length) : route;
  const style = p.accent && SAFE_COLOR.test(p.accent) ? '--wm-card-accent:' + p.accent : null;
  const art = el('div', { class: 'wm-card__art', 'aria-hidden': 'true' },
    p.glyph ? el('span', { class: 'wm-card__glyph' }, p.glyph) : null);
  if (p.image && SAFE_IMAGE.test(p.image)) {
    const img = el('img', { src: p.image, alt: '', loading: 'lazy', decoding: 'async' });
    img.addEventListener('error', () => img.remove());      // missing art: the card's own light shows instead
    art.append(img);
  }
  const nameText = href ? el('a', { class: 'wm-card__link', href }, p.name) : p.name;
  const body = el('div', { class: 'wm-card__body' },
    el('div', { class: 'wm-card__top' },
      el('span', { class: 'wm-card__cat' }, CAT_NAMES[p.category] || ''),
      statusLabel(p.status)),
    el('h3', { class: 'wm-card__name' }, nameText),
    el('p', { class: 'wm-card__tagline' }, p.tagline),
    feature && p.note ? el('p', { class: 'wm-card__note' }, p.note) : null,
    el('p', { class: 'wm-card__foot' }, href ? 'Open the machine →' : (p.status === 'in-development' ? 'On the workbench. Not open yet.' : 'An idea for a future machine.')));
  return el('article', { class: 'wm-card' + (href ? ' wm-card--link' : '') + (feature ? ' wm-card--feature' : ''), style }, art, body);
}

function renderReadout() {
  const listed = listedProjects();
  const counts = { all: listed.length };
  listed.forEach(p => { counts[p.status] = (counts[p.status] || 0) + 1; });
  counts.open = (counts.beta || 0) + (counts.live || 0);
  document.querySelectorAll('#hm-readout [data-count]').forEach(dd => {
    dd.textContent = String(counts[dd.getAttribute('data-count')] || 0);
  });
}

function renderProjects() {
  const root = $('#hm-projects');
  const groups = projectsByCategory().filter(g => g.projects.length);
  const featured = listedProjects().filter(p => p.featured);
  const frag = document.createDocumentFragment();

  if (featured.length) {
    const grid = el('div', { class: 'wm-grid hm-featured' });
    featured.forEach(p => { try { grid.append(card(p, { feature: true })); } catch (e) { console.error('Card failed:', p && p.id, e); } });
    frag.append(el('section', { class: 'hm-cat', 'aria-label': 'Featured machine' }, grid));
  }

  // The lab's wings (categories), then every other machine in one grid.
  // Each card names its own wing, so a wing with a single idea doesn't leave a gap.
  const wings = el('ul', { class: 'hm-wings', 'aria-label': 'The lab\'s wings' });
  groups.forEach(g => wings.append(el('li', { class: 'hm-wing' },
    el('b', { class: 'hm-wing__name' }, g.name), el('span', { class: 'hm-wing__blurb' }, g.blurb),
    el('span', { class: 'hm-wing__count' }, g.projects.length + (g.projects.length === 1 ? ' machine' : ' machines')))));
  frag.append(el('section', { class: 'hm-cat', 'aria-labelledby': 'hm-wings-title' },
    el('div', { class: 'hm-cat__head' }, el('h3', { class: 'hm-cat__name', id: 'hm-wings-title' }, (['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][groups.length] || groups.length) + ' wings of the lab'),
      el('p', { class: 'hm-cat__blurb' }, 'Every machine lives in one of these wings.')), wings));

  const rest = listedProjects().filter(p => !p.featured);
  if (rest.length) {
    const grid = el('div', { class: 'wm-grid' });
    rest.forEach(p => { try { grid.append(card(p)); } catch (e) { console.error('Card failed:', p && p.id, e); } });
    const open = rest.filter(p => projectHref(p)).length, allOpen = open === rest.length;
    frag.append(el('section', { class: 'hm-cat', 'aria-labelledby': 'hm-next-title' },
      el('div', { class: 'hm-cat__head' }, el('h3', { class: 'hm-cat__name', id: 'hm-next-title' }, allOpen ? 'More machines' : 'Coming to the lab'),
        el('p', { class: 'hm-cat__blurb' }, allOpen ? 'All open to try. Still being tuned.' : open ? 'Some are open to try; the rest are on the drawing board.' : 'Ideas on the drawing board. Not open yet.')), grid));
  }
  root.replaceChildren(frag);
}

try {
  renderReadout();
  renderProjects();
} catch (e) {
  console.error(e);
  const root = $('#hm-projects');
  if (root) root.replaceChildren(el('div', { class: 'wm-error', role: 'alert' },
    el('p', { class: 'wm-error__title' }, 'The machines are resting'),
    el('p', { class: 'wm-error__text' }, 'Something went wrong drawing the collection. Please refresh the page in a moment.')));
}

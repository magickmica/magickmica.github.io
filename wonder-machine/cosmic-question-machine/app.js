/* THE COSMIC QUESTION MACHINE · page wiring. Nothing is saved or sent. */
import { DRAWERS } from './questions.js';
import { createBag, questionOfTheDay } from './machine.js';
import { canvasToPngBlob, saveBlob, safeFilename, EXPORT_MESSAGES } from '../shared/export.js';
import { copyText } from '../shared/share.js';

const $ = id => document.getElementById(id);
const BY_ID = Object.fromEntries(DRAWERS.map(d => [d.id, d]));
const state = { chosen: DRAWERS.map(d => d.id), bag: null, current: null, count: 0, history: [] };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function show(q, label) {
  state.current = q;
  const d = BY_ID[q.drawer];
  const t = $('cq-ticket');
  t.style.setProperty('--cq-glow', d.color);
  $('cq-no').textContent = label || (d.name + ' · No. ' + String(state.count).padStart(3, '0'));
  $('cq-q').textContent = q.text;
  $('cq-drawer-label').textContent = label ? 'question of the day' : d.name + ' drawer';
  t.classList.remove('is-new'); void t.offsetWidth; t.classList.add('is-new');
  $('cq-status').textContent = '';
}

function pull() {
  if (!state.chosen.length) { $('cq-status').textContent = 'Open at least one drawer first.'; return; }
  const lever = $('cq-pull');
  lever.classList.add('is-pulled');
  setTimeout(() => lever.classList.remove('is-pulled'), reduce() ? 0 : 380);
  if (!state.bag) state.bag = createBag(state.chosen);
  const q = state.bag.draw();
  state.count++; $('cq-count').textContent = state.count;
  show(q);
  state.history.unshift(q.text);
  const li = document.createElement('li'); li.textContent = q.text; $('cq-history').prepend(li);
}

function drawTicket(q) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), d = BY_ID[q.drawer];
  const bg = g.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H / 2, 900);
  bg.addColorStop(0, '#2f2f70'); bg.addColorStop(0.6, '#131c3f'); bg.addColorStop(1, '#040509');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) { g.globalAlpha = 0.2 + ((i * 37) % 60) / 100; g.fillStyle = '#fff'; g.beginPath(); g.arc((i * 263) % W, (i * 151) % H, 0.6 + (i % 3) * 0.5, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  // the ticket
  const x = 110, y = 300, w = W - 220, h = 640;
  g.fillStyle = 'rgba(6,8,22,.88)'; roundRect(g, x, y, w, h, 36); g.fill();
  const edge = g.createLinearGradient(x, y, x + w, y + h);
  ['#8fe9ff', '#c4a3e6', '#ffa6e1', '#8fe9ff'].forEach((col, i) => edge.addColorStop(i / 3, col));
  g.strokeStyle = edge; g.lineWidth = 4; roundRect(g, x, y, w, h, 36); g.stroke();
  g.textAlign = 'center';
  g.fillStyle = d.color; g.font = "700 26px 'Space Mono', monospace"; g.fillText(d.name.toUpperCase() + ' DRAWER', W / 2, y + 90);
  g.fillStyle = '#f4eefb'; g.font = "500 52px 'Space Grotesk', sans-serif";
  wrap(g, q.text, W / 2, y + 210, w - 140, 68);
  g.fillStyle = '#efe9f6'; g.font = "700 40px 'Unbounded', sans-serif"; g.fillText('The Cosmic Question Machine', W / 2, 180);
  g.fillStyle = 'rgba(189,179,204,.85)'; g.font = "400 22px 'Space Mono', monospace";
  g.fillText('Made with Magick Mica TV · The Wonder Machine', W / 2, H - 90);
  return c;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrap(g, text, cx, y, maxW, lh) {
  let line = '';
  text.split(' ').forEach(word => { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > maxW && line) { g.fillText(line, cx, y); y += lh; line = word; } else line = t; });
  g.fillText(line, cx, y);
}

async function savePNG() {
  const q = state.current; if (!q) return;
  $('cq-status').textContent = 'Printing your ticket…';
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const blob = await canvasToPngBlob(drawTicket(q));
    const r = await saveBlob(blob, safeFilename('cosmic-question-' + q.drawer, 'png'));
    $('cq-status').textContent = r.ok ? 'Saved ✓' : 'Not saved.';
  } catch (e) { $('cq-status').textContent = EXPORT_MESSAGES[e.kind] || EXPORT_MESSAGES.failed; }
}

function buildDrawers() {
  const list = $('cq-drawer-list');
  DRAWERS.forEach(d => {
    const label = document.createElement('label'); label.className = 'cq-drawer'; label.style.setProperty('--d', d.color);
    const input = document.createElement('input'); input.type = 'checkbox'; input.value = d.id; input.checked = true;
    const span = document.createElement('span'); const b = document.createElement('b'); b.textContent = d.name;
    const small = document.createElement('small'); small.textContent = d.blurb;
    span.append(b, small); label.append(input, span); list.append(label);
  });
  list.addEventListener('change', () => {
    state.chosen = [...list.querySelectorAll('input:checked')].map(i => i.value);
    state.bag = null;
  });
}

try {
  buildDrawers();
  show(questionOfTheDay(), 'Question of the day · ' + new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }));
  $('cq-pull').addEventListener('click', pull);
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !/INPUT|TEXTAREA|BUTTON|SELECT|SUMMARY/.test(document.activeElement.tagName)) { e.preventDefault(); pull(); }
  });
  $('cq-png').addEventListener('click', savePNG);
  $('cq-copy').addEventListener('click', async () => {
    const r = await copyText(state.current.text);
    $('cq-status').textContent = r.ok ? 'Copied ✓' : 'Select the question above to copy it.';
  });
} catch (e) { console.error(e); }


/* ============================================================
   MY ARTICLES RECAP · SHARE CARD           articles-recap/card.js
   Draws the 1080×1350 recap card on a canvas. The page shows
   this same canvas, so what you see is what you save.
   ============================================================ */
import { MONTHS, DAYS, fmtHours } from './recap.js';

export const THEMES = {
  aurora: { bg: ['#120c3a', '#070818', '#2a0f3c'], glowA: 'rgba(143,233,255,.30)', glowB: 'rgba(255,166,225,.30)', holo: ['#8fe9ff', '#c4a3e6', '#ffa6e1', '#ffd1a6'], accent: '#8fe9ff', cell: ['rgba(255,255,255,.07)', '#7d6be0', '#ffa6e1'] },
  sunset: { bg: ['#2b0b2e', '#12061a', '#3a1420'], glowA: 'rgba(255,170,120,.32)', glowB: 'rgba(255,92,170,.30)', holo: ['#ffd1a6', '#ff9fb2', '#ff6fb5', '#c49bff'], accent: '#ffc78f', cell: ['rgba(255,255,255,.07)', '#c4518f', '#ffc78f'] },
  mint:   { bg: ['#06222a', '#050d14', '#0d1f3a'], glowA: 'rgba(111,245,230,.30)', glowB: 'rgba(160,200,255,.26)', holo: ['#6ff5e6', '#a8f0c6', '#9fd0ff', '#d5c2dc'], accent: '#6ff5e6', cell: ['rgba(255,255,255,.07)', '#2f9f9a', '#a8f0c6'] },
  // the magical ones: each adds its own spell on top of the night sky
  moonlit:  { bg: ['#10123a', '#06071a', '#1c1546'], glowA: 'rgba(206,196,255,.30)', glowB: 'rgba(150,170,255,.24)', holo: ['#fbf4ff', '#cdbcff', '#9fb4ff', '#efdcff'], accent: '#dcd0ff', cell: ['rgba(255,255,255,.07)', '#7a78de', '#f3e9ff'], moon: 'silver', spell: 'halo' },
  nebula:   { bg: ['#1c0632', '#08041a', '#2e0a40'], glowA: 'rgba(255,92,200,.30)', glowB: 'rgba(90,200,255,.26)', holo: ['#ff7bd5', '#b57bff', '#6fd6ff', '#ffb3e8'], accent: '#ff9be0', cell: ['rgba(255,255,255,.07)', '#9a4ee8', '#ff7bd5'], spell: 'nebula' },
  starfall: { bg: ['#0b1132', '#04061a', '#171038'], glowA: 'rgba(255,214,140,.22)', glowB: 'rgba(140,120,255,.26)', holo: ['#ffe9b0', '#ffc46b', '#f5a6ff', '#a6b8ff'], accent: '#ffd98a', cell: ['rgba(255,255,255,.07)', '#b98a3e', '#ffe08f'], moon: 'gold', spell: 'starfall' },
  crystal:  { bg: ['#1b1537', '#0b0a20', '#251840'], glowA: 'rgba(191,244,255,.26)', glowB: 'rgba(245,208,255,.28)', holo: ['#bff4ff', '#f5d0ff', '#fff0c8', '#c8ffe9'], accent: '#c8f6ff', cell: ['rgba(255,255,255,.07)', '#8f8fe8', '#c8ffe9'], spell: 'prism' }
};

const W = 1080, H = 1350, PAD = 72;
const F_COSMIC = { display: '"Unbounded", system-ui, sans-serif', body: '"Space Grotesk", system-ui, sans-serif', mono: '"Space Mono", ui-monospace, monospace', pixel: '"Silkscreen", "Space Mono", monospace' };
const F_RETRO = { display: '"Space Mono", ui-monospace, monospace', body: 'Tahoma, Verdana, "DejaVu Sans", sans-serif', mono: '"Space Mono", ui-monospace, monospace', pixel: '"Silkscreen", "Space Mono", monospace' };
let F = F_COSMIC;

export async function fontsReady(doc = document) {
  if (!doc.fonts || !doc.fonts.load) return;
  try {
    await Promise.race([
      Promise.all(['700 40px Unbounded', '500 30px Unbounded', '400 28px "Space Grotesk"', '700 28px "Space Grotesk"', '700 24px "Space Mono"', '400 24px "Space Mono"', '400 24px Silkscreen'].map(f => doc.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch (e) { /* fall back to system fonts */ }
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
/** Fit text on one line, shrinking then trimming with an ellipsis. */
function fitText(ctx, text, maxW, font, size, min) {
  let s = size;
  ctx.font = font.replace('{s}', s);
  while (ctx.measureText(text).width > maxW && s > min) { s -= 2; ctx.font = font.replace('{s}', s); }
  let t = text;
  while (ctx.measureText(t).width > maxW && t.length > 1) t = t.slice(0, -2) + '…';
  return t;
}
function wrapLines(ctx, text, maxW, maxLines) {
  const words = String(text).split(/\s+/), lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(last + '…').width > maxW && last.length > 1) last = last.slice(0, -1);
    lines[maxLines - 1] = last.replace(/[\s,.;:]+$/, '') + '…';
  }
  return lines;
}
const num = (n) => Math.round(n).toLocaleString('en-US');
const compact = (n) => n >= 100000 ? Math.round(n / 1000) + 'k' : n >= 10000 ? (Math.round(n / 100) / 10) + 'k' : num(n);

/* MagickOS 98 window: pearl bevel, gradient title bar, dark monitor inside */
function retroFrame(ctx, title, W = 1080, H = 1350) {
  ctx.fillStyle = '#e8e3f1'; ctx.fillRect(0, 0, W, H);
  const bevel = (x, y, w, h, up) => {
    ctx.fillStyle = up ? '#ffffff' : '#4a4360'; ctx.fillRect(x, y, w, 3); ctx.fillRect(x, y, 3, h);
    ctx.fillStyle = up ? '#4a4360' : '#ffffff'; ctx.fillRect(x, y + h - 3, w, 3); ctx.fillRect(x + w - 3, y, 3, h);
  };
  bevel(0, 0, W, H, true);
  ctx.fillStyle = grad(ctx, 14, 0, W - 14, 0, ['#3b2585', '#8c54e8', '#d7609f', '#66e8f2']);
  ctx.fillRect(14, 14, W - 28, 58);
  ctx.font = '700 28px ' + F.mono; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
  ctx.fillText(title, 32, 44);
  ['_', '□', '×'].forEach((c, i) => {
    const x = W - 14 - 12 - (3 - i) * 50 + 6;
    ctx.fillStyle = '#e8e3f1'; ctx.fillRect(x, 24, 42, 38); bevel(x, 24, 42, 38, true);
    ctx.fillStyle = '#1a1530'; ctx.font = '700 24px ' + F.mono; ctx.textAlign = 'center'; ctx.fillText(c, x + 21, 44); ctx.textAlign = 'left';
  });
  ctx.textBaseline = 'alphabetic';
  bevel(14, 84, W - 28, H - 98, false);
}

/* The night sky behind both pictures: gradient, glows, fixed stars, scanlines. */
function sky(ctx, T, W, H) {
  ctx.fillStyle = grad(ctx, 0, 0, W * 0.4, H, T.bg); ctx.fillRect(0, 0, W, H);
  const glow = (x, y, r, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  glow(120, 60, 620, T.glowA); glow(W - 60, 300, 560, T.glowB); glow(W * 0.5, H + 120, 700, T.glowA);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 90; i++) { const x = rnd() * W, y = rnd() * H, r = rnd() * 1.6 + 0.3; ctx.globalAlpha = 0.25 + rnd() * 0.6; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,.025)';
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
}
/** A four-point twinkle (shared by the card and the strip). */
function twinkle(ctx, x, y, r, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = r * 1.6;
  ctx.beginPath();
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.22, Math.sin(a + Math.PI / 4) * r * 0.22); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
const MOONS = {
  pearl:  ['#fffaf0', '#f4e8ff', '#cdbbf0', '#a993de', 'rgba(232,214,255,'],
  silver: ['#ffffff', '#eef0ff', '#c9cdf2', '#9aa3dc', 'rgba(214,222,255,'],
  gold:   ['#fffbe8', '#ffeab0', '#f5c76b', '#d29a3c', 'rgba(255,222,150,']
};
/** A small glowing crescent moon, cut on its own canvas so the glow stays soft. */
function moon(ctx, cx, cy, r, tone = 'pearl') {
  const M = MOONS[tone] || MOONS.pearl;
  const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 3.2);
  halo.addColorStop(0, M[4] + '.34)'); halo.addColorStop(0.45, M[4] + '.12)'); halo.addColorStop(1, M[4] + '0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, r * 3.2, 0, 7); ctx.fill();
  const S = Math.ceil(r * 2 + 4), c = document.createElement('canvas'); c.width = c.height = S;
  const m = c.getContext('2d'), o = S / 2;
  const g = m.createRadialGradient(o - r * 0.3, o - r * 0.32, r * 0.1, o, o, r);
  g.addColorStop(0, M[0]); g.addColorStop(0.4, M[1]); g.addColorStop(0.75, M[2]); g.addColorStop(1, M[3]);
  m.fillStyle = g; m.beginPath(); m.arc(o, o, r, 0, 7); m.fill();
  m.globalCompositeOperation = 'destination-out';
  m.beginPath(); m.arc(o + r * 0.48, o - r * 0.26, r * 0.82, 0, 7); m.fill();
  ctx.save(); ctx.shadowColor = M[4] + '.9)'; ctx.shadowBlur = r * 0.9; ctx.drawImage(c, cx - o, cy - o); ctx.restore();
}
/** A shooting star: bright head, fading tail. */
function shootingStar(ctx, x, y, len, angle, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, color); g.addColorStop(0.25, color.replace(/[\d.]+\)$/, '.45)')); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = g; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke(); ctx.restore();
  twinkle(ctx, x, y, 7, color);
}
/** Each magical theme's extra spell, drawn over the sky and under the words. */
function spell(ctx, T, W, H) {
  let s = 31;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  if (T.spell === 'nebula') {
    const cloud = (x, y, rx, ry, rot, c) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
    };
    cloud(W * 0.3, H * 0.28, 560, 170, -0.5, 'rgba(255,92,200,.22)');
    cloud(W * 0.62, H * 0.5, 620, 160, -0.5, 'rgba(150,92,255,.22)');
    cloud(W * 0.82, H * 0.78, 520, 150, -0.5, 'rgba(90,200,255,.18)');
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 120; i++) { const t = rnd(), x = W * (0.05 + t * 0.95) + (rnd() - 0.5) * 220, y = H * (0.15 + t * 0.72) + (rnd() - 0.5) * 220; ctx.globalAlpha = 0.2 + rnd() * 0.6; ctx.beginPath(); ctx.arc(x, y, rnd() * 1.5 + 0.3, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  } else if (T.spell === 'starfall') {
    // streaks kept to the clear bands, so they never cross the words
    [[W * 0.52, 60, 250, 0.97], [W - 64, 692, 170, 0.985], [W * 0.66, H - 112, 260, 0.975]]
      .forEach(([x, y, l, a]) => shootingStar(ctx, x, y, l, Math.PI * a, 'rgba(255,233,176,.95)'));
    // a little constellation tucked over the moon
    const pts = [[W - 380, 62], [W - 330, 46], [W - 270, 70], [W - 222, 52], [W - 176, 66]];
    ctx.strokeStyle = 'rgba(255,224,150,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    pts.forEach(([x, y]) => twinkle(ctx, x, y, 4.5, '#ffe9b0'));
  } else if (T.spell === 'halo') {
    // soft moon-mist drifting across the lower card
    for (let i = 0; i < 3; i++) {
      const y = H * (0.55 + i * 0.16), g = ctx.createLinearGradient(0, y - 60, 0, y + 60);
      g.addColorStop(0, 'rgba(220,214,255,0)'); g.addColorStop(0.5, 'rgba(220,214,255,.06)'); g.addColorStop(1, 'rgba(220,214,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y - 60, W, 120);
    }
  } else if (T.spell === 'prism') {
    // iridescent light beams falling from the top corner
    const cols = ['rgba(191,244,255,.07)', 'rgba(245,208,255,.08)', 'rgba(255,240,200,.06)', 'rgba(200,255,233,.07)'];
    cols.forEach((c, i) => {
      ctx.save(); ctx.translate(W * 0.85, -40); ctx.rotate(0.42 + i * 0.13);
      const g = ctx.createLinearGradient(0, 0, 0, H * 1.3); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(110, H * 1.3); ctx.lineTo(-110, H * 1.3); ctx.fill(); ctx.restore();
    });
  }
  // sparkles on every magical card
  if (T.spell) {
    [[W * 0.07, H * 0.33, 9], [W * 0.94, H * 0.52, 8], [W * 0.05, H * 0.79, 7], [W * 0.62, 52, 6], [W * 0.95, H * 0.92, 9]]
      .forEach(([x, y, r]) => twinkle(ctx, x, y, r, T.holo[(x + y) % 4 | 0] || '#fff'));
  }
}
function holoFrame(ctx, T, W, H) {
  ctx.lineWidth = 6; ctx.strokeStyle = grad(ctx, 0, 0, W, H, T.holo);
  rr(ctx, 22, 22, W - 44, H - 44, 38); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.18)';
  rr(ctx, 36, 36, W - 72, H - 72, 30); ctx.stroke();
}

export function drawCard(canvas, data, { theme = 'aurora', name = '', handle = '', retro = false, site = 'magickmica.github.io/wonder-machine/articles-recap' } = {}) {
  const T = THEMES[theme] || THEMES.aurora;
  F = retro ? F_RETRO : F_COSMIC;
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  if (retro) {
    retroFrame(ctx, 'My_' + data.year + '_in_Articles.exe');
    ctx.save(); ctx.beginPath(); ctx.rect(17, 87, W - 34, H - 104); ctx.clip();
  }

  sky(ctx, T, W, H);
  spell(ctx, T, W, H);
  if (!retro) holoFrame(ctx, T, W, H);

  const holo = grad(ctx, PAD, 0, W - PAD, 0, T.holo);
  let y = PAD + 40 + (retro ? 46 : 0);
  // the little glowing moon, top right beside the name
  moon(ctx, W - PAD - 34, y + 56, T.spell === 'halo' ? 38 : 34, T.moon);
  if (T.spell === 'halo') {
    ctx.strokeStyle = 'rgba(230,222,255,.22)'; ctx.lineWidth = 1.5;
    [62, 84].forEach(r => { ctx.beginPath(); ctx.arc(W - PAD - 34, y + 56, r, 0, 7); ctx.stroke(); });
  }

  // kicker
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.font = '400 26px ' + F.pixel; ctx.fillStyle = T.accent;
  ctx.fillText('MY ' + data.year + ' IN ARTICLES', PAD, y);
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '400 22px ' + F.mono;
  ctx.fillText(handle ? '@' + handle : '', W - PAD, y); ctx.textAlign = 'left';

  // name
  y += 74;
  const nm = fitText(ctx, name || 'A Substack writer', W - PAD * 2 - 110, '700 {s}px ' + F.display, 64, 34);
  ctx.fillStyle = holo; ctx.fillText(nm, PAD, y);
  y += 46;
  ctx.font = '400 26px ' + F.body; ctx.fillStyle = 'rgba(244,238,251,.78)';
  const nl = data.newsletters.length ? data.newsletters.join(' + ') : '';
  ctx.fillText(fitText(ctx, nl, W - PAD * 2, '400 {s}px ' + F.body, 26, 18), PAD, y);

  // big numbers
  y += 40;
  const tiles = [
    { v: num(data.count), l: data.count === 1 ? 'post' : 'posts' },
    { v: compact(data.words), l: 'words' },
    { v: fmtHours(data.readMinutes), l: 'to read it all' }
  ];
  const tw = (W - PAD * 2 - 32) / 3;
  tiles.forEach((t, i) => {
    const x = PAD + i * (tw + 16);
    rr(ctx, x, y, tw, 150, 22); ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 54px ' + F.display; ctx.textAlign = 'center';
    ctx.fillText(fitText(ctx, t.v, tw - 24, '700 {s}px ' + F.display, 54, 30), x + tw / 2, y + 82);
    ctx.font = '700 20px ' + F.mono; ctx.fillStyle = T.accent; ctx.fillText(t.l.toUpperCase(), x + tw / 2, y + 120);
  });
  ctx.textAlign = 'left';
  y += 190;

  // trophy line
  const tr = data.trophy;
  ctx.font = '500 28px ' + F.body; ctx.fillStyle = '#f4eefb';
  const trophyText = data.words === 0 ? 'Your posts are mostly pictures and sound: worth more than words.'
    : tr.whole ? tr.book.emoji + '  ' + (tr.times >= 1.95 ? 'That’s ' + (Math.round(tr.times * 10) / 10) + '× ' + tr.book.title + ', in words.' : 'More words than ' + tr.book.title + '.')
      : tr.book.emoji + '  That’s ' + Math.max(1, Math.round(tr.times * 100)) + '% of ' + tr.book.title + ', in words.';
  ctx.fillText(fitText(ctx, trophyText, W - PAD * 2, '500 {s}px ' + F.body, 28, 20), PAD, y);

  // calendar strip: 53 weeks × 7 days
  y += 40;
  ctx.font = '700 18px ' + F.mono; ctx.fillStyle = 'rgba(255,255,255,.62)';
  ctx.fillText('POSTING CALENDAR', PAD, y);
  ctx.textAlign = 'right';
  ctx.fillText(data.streak.weeks > 1 ? data.streak.weeks + '-WEEK STREAK' : data.calendar.days + ' DAYS WITH A POST', W - PAD, y);
  ctx.textAlign = 'left';
  y += 18;
  const weeks = data.calendar.weeks, cw = (W - PAD * 2) / weeks.length, cs = Math.min(cw - 3, 14.5);
  weeks.forEach((col, wi) => col.forEach((c, di) => {
    if (!c.inYear) return;
    const x = PAD + wi * cw, yy = y + di * (cs + 3);
    rr(ctx, x, yy, cs, cs, 3);
    ctx.fillStyle = c.n === 0 ? T.cell[0] : c.n === 1 ? T.cell[1] : T.cell[2];
    ctx.fill();
  }));
  y += 7 * (cs + 3) + 26;
  ctx.font = '400 17px ' + F.mono; ctx.fillStyle = 'rgba(255,255,255,.5)';
  MONTHS.forEach((m, i) => {
    const wi = weeks.findIndex(col => col.some(c => c.inYear && c.m === i && c.d === 1));
    if (wi >= 0) ctx.fillText(m.toUpperCase(), PAD + wi * cw, y);
  });

  // best post
  y += 46;
  const best = data.awards.find(a => a.key === 'loved') || data.awards[0];
  const bh = 176;
  rr(ctx, PAD, y, W - PAD * 2, bh, 24);
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = holo; ctx.stroke();
  ctx.font = '700 20px ' + F.mono; ctx.fillStyle = T.accent;
  ctx.fillText(best ? (best.emoji + '  ' + best.label.toUpperCase()) : '✦  FIRST CHAPTER', PAD + 30, y + 44);
  if (best) { ctx.textAlign = 'right'; ctx.fillText(num(best.value) + ' ' + best.unit.toUpperCase(), W - PAD - 30, y + 44); ctx.textAlign = 'left'; }
  ctx.font = '700 34px ' + F.display; ctx.fillStyle = '#fff';
  const bt = best ? best.post.title : (data.first ? data.first.title : 'Your first post is waiting');
  wrapLines(ctx, bt, W - PAD * 2 - 60, 2).forEach((l, i) => ctx.fillText(l, PAD + 30, y + 96 + i * 44));
  y += bh + 34;

  // two small facts
  const facts = [
    { k: 'HEADLINE STYLE', v: data.dna.styleInfo.emoji + ' ' + data.dna.styleInfo.name.replace(/^The /, '') },
    { k: data.count ? 'FAVORITE DAY' : 'BUSIEST MONTH', v: data.count ? DAYS[data.favDay] + 's' : '—' }
  ];
  if (data.count) facts.push({ k: 'BUSIEST MONTH', v: MONTHS[data.busiestMonth] + ' · ' + data.months[data.busiestMonth].posts });
  const fw = (W - PAD * 2 - 16 * (facts.length - 1)) / facts.length;
  facts.forEach((f, i) => {
    const x = PAD + i * (fw + 16);
    ctx.font = '700 17px ' + F.mono; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText(f.k, x, y);
    ctx.fillStyle = '#f4eefb';
    ctx.fillText(fitText(ctx, f.v, fw - 8, '700 {s}px ' + F.body, 30, 18), x, y + 40);
  });

  // posts per month
  y += 100;
  ctx.font = '700 17px ' + F.mono; ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fillText('POSTS PER MONTH', PAD, y);
  y += 22;
  const maxM = Math.max(1, ...data.months.map(m => m.posts)), bw = (W - PAD * 2) / 12, bhMax = 120;
  data.months.forEach((m, i) => {
    const h = m.posts ? Math.max(8, (m.posts / maxM) * bhMax) : 3, x = PAD + i * bw + 6;
    rr(ctx, x, y + bhMax - h, bw - 12, h, Math.min(8, h / 2));
    ctx.fillStyle = m.posts ? grad(ctx, 0, y, 0, y + bhMax, [T.holo[2], T.holo[0]]) : 'rgba(255,255,255,.12)';
    ctx.fill();
    ctx.font = '700 16px ' + F.mono; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.textAlign = 'center';
    ctx.fillText(MONTHS[i][0], x + (bw - 12) / 2, y + bhMax + 26);
    if (m.posts) { ctx.fillStyle = '#fff'; ctx.fillText(String(m.posts), x + (bw - 12) / 2, y + bhMax - h - 8); }
    ctx.textAlign = 'left';
  });

  // footer
  ctx.font = '400 21px ' + F.mono; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.textAlign = 'center';
  ctx.fillText('Make yours ✦ ' + site, W / 2, H - 62);
  ctx.textAlign = 'left';
  if (retro) ctx.restore();
  return canvas;
}

/* The awards strip: the four award cards side by side, 1600×900.
   It wears the page's own look (navy sky, glassy tiles, holo top edge),
   whatever card colors are picked, so the saved picture matches what's on screen. */
export const STRIP_W = 1600, STRIP_H = 900;
const SITE = {
  bg: ['#0b0d24', '#05060f', '#140b26'], glowA: 'rgba(255,209,166,.13)', glowB: 'rgba(196,163,230,.16)',
  holo: ['#ffd1a6', '#ffa6e1', '#c4a3e6', '#8fe9ff'], accent: '#ffd1a6',
  tile: ['rgba(47,47,112,.55)', 'rgba(19,28,63,.62)', 'rgba(110,48,120,.42)'], line: 'rgba(213,194,220,.34)', faint: '#958ea8'
};
/** A four-point twinkle. */
function sparkle(ctx, x, y, r, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = r * 1.6;
  ctx.beginPath();
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.22, Math.sin(a + Math.PI / 4) * r * 0.22); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
/** A glowing medal: a holo ring with the award's emoji inside, on a ribbon. */
function medal(ctx, cx, cy, r, emoji, holo) {
  ctx.save();
  // ribbon tails
  [[-1, holo[1]], [1, holo[3]]].forEach(([d, c]) => {
    ctx.beginPath(); ctx.moveTo(cx + d * r * 0.25, cy); ctx.lineTo(cx + d * r * 0.95, cy + r * 1.45); ctx.lineTo(cx + d * r * 0.55, cy + r * 1.25);
    ctx.lineTo(cx + d * r * 0.2, cy + r * 1.5); ctx.lineTo(cx + d * r * -0.15, cy + r * 0.2); ctx.closePath();
    ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
  });
  const g = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 2.4);
  g.addColorStop(0, 'rgba(255,166,225,.38)'); g.addColorStop(1, 'rgba(255,166,225,0)');
  ctx.fillStyle = g; ctx.fillRect(cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad(ctx, cx - r, cy - r, cx + r, cy + r, holo); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
  ctx.fillStyle = grad(ctx, cx, cy - r, cx, cy + r, ['#2a2466', '#120f33']); ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.stroke();
  ctx.font = Math.round(r * 0.95) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(emoji, cx, cy + r * 0.05);
  ctx.restore();
}
/** A big soft trophy shape drawn behind the heading. */
function trophyGlow(ctx, x, y, s, holo) {
  ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = grad(ctx, x - s, y - s, x + s, y + s, holo);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.62, y - s * 0.9); ctx.lineTo(x + s * 0.62, y - s * 0.9);
  ctx.bezierCurveTo(x + s * 0.62, y - s * 0.1, x + s * 0.3, y + s * 0.18, x + s * 0.1, y + s * 0.25);
  ctx.lineTo(x + s * 0.1, y + s * 0.6); ctx.lineTo(x + s * 0.42, y + s * 0.7); ctx.lineTo(x + s * 0.42, y + s * 0.88);
  ctx.lineTo(x - s * 0.42, y + s * 0.88); ctx.lineTo(x - s * 0.42, y + s * 0.7); ctx.lineTo(x - s * 0.1, y + s * 0.6);
  ctx.lineTo(x - s * 0.1, y + s * 0.25);
  ctx.bezierCurveTo(x - s * 0.3, y + s * 0.18, x - s * 0.62, y - s * 0.1, x - s * 0.62, y - s * 0.9);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = s * 0.09; ctx.strokeStyle = ctx.fillStyle;
  ctx.beginPath(); ctx.arc(x - s * 0.62, y - s * 0.55, s * 0.28, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + s * 0.62, y - s * 0.55, s * 0.28, Math.PI * 1.5, Math.PI * 0.5); ctx.stroke();
  ctx.restore();
}

export function drawAwardsStrip(canvas, data, { name = '', handle = '', retro = false, site = 'magickmica.github.io/wonder-machine/articles-recap' } = {}) {
  const T = SITE, W = STRIP_W, H = STRIP_H, P = 72;
  F = retro ? F_RETRO : F_COSMIC;
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  if (retro) { retroFrame(ctx, 'My_' + data.year + '_Awards.exe', W, H); ctx.save(); ctx.beginPath(); ctx.rect(17, 87, W - 34, H - 104); ctx.clip(); }
  sky(ctx, T, W, H);
  if (!retro) holoFrame(ctx, T, W, H);
  const holo = grad(ctx, P, 0, W - P, 0, T.holo);
  if (!retro) {
    trophyGlow(ctx, 1080, 158, 112, T.holo);
    [[940, 80, 16, T.holo[0]], [1230, 222, 12, T.holo[3]], [905, 214, 8, T.holo[1]], [1200, 70, 9, T.holo[2]], [720, 128, 10, T.holo[1]], [1440, 200, 7, T.holo[3]]]
      .forEach(([sx, sy, r, c]) => sparkle(ctx, sx, sy, r, c));
  }

  let y = P + 40 + (retro ? 46 : 0);
  ctx.textAlign = 'left'; ctx.font = '400 26px ' + F.pixel; ctx.fillStyle = T.accent;
  ctx.fillText('🏆 MY ' + data.year + ' ARTICLE AWARDS', P, y);
  ctx.textAlign = 'right'; ctx.font = '400 22px ' + F.mono; ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.fillText(handle ? '@' + handle : '', W - P, y); ctx.textAlign = 'left';
  y += 66;
  ctx.fillStyle = holo;
  ctx.fillText(fitText(ctx, name || 'A Substack writer', W - P * 2, '700 {s}px ' + F.display, 56, 30), P, y);

  const list = data.awards.slice(0, 4), n = Math.max(1, list.length), gap = 28;
  const cw = (W - P * 2 - gap * (n - 1)) / n, iw = cw - 68;
  if (!list.length) {
    ctx.font = '500 30px ' + F.body; ctx.fillStyle = '#f4eefb';
    ctx.fillText('The trophies are still in their boxes.', P, y + 120);
  }
  // Cards are as tall as their words (like the page), not stretched to the bottom.
  const tSize = n > 2 ? 34 : 42, lh = Math.round(tSize * 1.25);
  ctx.font = '700 ' + tSize + 'px ' + F.display;
  const titles = list.map(a => wrapLines(ctx, a.post.title, iw, 4));
  const most = Math.max(1, ...titles.map(t => t.length));
  const ch = 122 + most * lh + 44 + 50 + 44 + 40;
  const zoneTop = y + 40, zoneBottom = H - (retro ? 100 : 112);
  const top = Math.round(zoneTop + Math.max(0, (zoneBottom - zoneTop - ch) / 2));

  list.forEach((a, i) => {
    const x = P + i * (cw + gap);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
    rr(ctx, x, top, cw, ch, 28); ctx.fillStyle = '#0c1030'; ctx.fill(); ctx.restore();
    rr(ctx, x, top, cw, ch, 28); ctx.fillStyle = grad(ctx, x, top, x + cw * 0.55, top + ch, T.tile); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = T.line; ctx.stroke();
    ctx.save(); rr(ctx, x, top, cw, ch, 28); ctx.clip(); ctx.fillStyle = holo; ctx.fillRect(x, top, cw, 6); ctx.restore();
    const ix = x + 34;
    if (!retro) medal(ctx, x + cw - 62, top + 58, 28, a.emoji, T.holo);
    ctx.font = '700 20px ' + F.mono; ctx.fillStyle = T.accent;
    ctx.fillText(fitText(ctx, (retro ? a.emoji + ' ' : '') + a.label.toUpperCase(), retro ? iw : iw - 70, '700 {s}px ' + F.mono, 20, 13), ix, top + 62);
    ctx.font = '700 ' + tSize + 'px ' + F.display; ctx.fillStyle = '#fff';
    titles[i].forEach((l, k) => ctx.fillText(l, ix, top + 122 + tSize + k * lh));
    const vy = top + 122 + most * lh + 44 + 40;
    ctx.fillStyle = grad(ctx, ix, 0, ix + iw, 0, T.holo);
    ctx.fillText(fitText(ctx, num(a.value) + ' ' + a.unit, iw, '700 {s}px ' + F.display, 46, 24), ix, vy);
    ctx.font = '400 21px ' + F.body; ctx.fillStyle = T.faint;
    ctx.fillText(fitText(ctx, new Date(a.post.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), iw, '400 {s}px ' + F.body, 21, 14), ix, vy + 44);
  });

  ctx.font = '400 21px ' + F.mono; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.textAlign = 'center';
  ctx.fillText('Make yours ✦ ' + site, W / 2, H - (retro ? 50 : 60));
  ctx.textAlign = 'left';
  if (retro) ctx.restore();
  return canvas;
}

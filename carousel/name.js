/* The name booth: type a name, see it lit up on the roof, take home a looping GIF.
   Everything happens on the visitor's own device. The name is never sent anywhere. */
import { gif } from './gif.js';

const SIZE = 480, FRAMES = 60, SECS = 6, FADE = 6;
const $ = (id) => document.getElementById(id);
const breathe = () => new Promise((r) => setTimeout(r));

export function nameBooth(rig) {
  const box = $('booth'), form = $('name-form'), field = $('name-field'), film = $('film'), result = $('result'), bar = $('film-bar'), say = $('film-say'), save = $('save-gif');
  const booth = { busy: false, open };
  let run = 0, link = '', file = null;

  function open(gold) {
    $('gold-row').hidden = !rig.found(); if (gold) $('gold').checked = true;
    $('dark').checked = !!rig.night.to; box.showModal(); field.focus();
  }
  $('name').addEventListener('click', () => open(false));
  $('booth-close').addEventListener('click', () => box.close());
  box.addEventListener('close', () => { run++; });                 /* closing stops the filming */
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  $('again').addEventListener('click', () => { panel(form); field.select(); });
  const panel = (p) => { [form, film, result].forEach((x) => { x.hidden = x !== p; }); };

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const name = field.value.replace(/\s+/g, ' ').trim(); if (!name || booth.busy) { field.focus(); return; }
    const gold = !$('gold-row').hidden && $('gold').checked, mine = ++run;
    rig.night.set($('dark').checked ? 1 : 0); bar.value = 0; say.textContent = 'Lighting it up…'; panel(film);
    await rig.sign.set(name, gold); $('stage').classList.add('named'); if (mine !== run) { panel(form); return; }
    booth.busy = true; let blob = null;
    try { blob = await shoot(gold, () => mine === run); } catch (err) { /* told below */ }
    booth.busy = false; rig.end();
    if (mine !== run) { panel(form); return; }
    if (!blob) { panel(form); $('name-note').textContent = 'That didn’t work on this device, but your name is up on the carousel.'; return; }
    if (link) URL.revokeObjectURL(link);
    link = URL.createObjectURL(blob);
    file = new File([blob], `cosmic-carousel-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'name'}.gif`, { type: 'image/gif' });
    const pic = $('gif'); pic.src = link; pic.alt = `${name} in ${gold ? 'gold' : 'neon'} bubble letters on the turning Cosmic Carousel`;
    save.href = link; save.download = file.name; $('share-gif').hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
    panel(result); save.focus();
  });
  $('share-gif').addEventListener('click', () => { navigator.share({ files: [file] }).catch(() => {}); });

  async function shoot(gold, wanted) {
    const c = $('film-view'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = SIZE;
    try { await document.fonts.load('700 20px "Space Mono"'); } catch (e) { /* fine without */ }
    rig.start(SIZE);
    const take = (part, alpha = 1) => { g.globalAlpha = alpha; g.drawImage(rig.shoot(part, SECS, gold), 0, 0, SIZE, SIZE); g.globalAlpha = 1; };
    const look = () => { caption(g, gold); return g.getImageData(0, 0, SIZE, SIZE).data; };
    const out = gif(SIZE, SIZE, 100 * SECS / FRAMES);
    for (let i = 0; i < 6; i++) { take(i / 6); out.learn(look()); await breathe(); if (!wanted()) return null; }
    say.textContent = 'Filming your lap of the carousel…';
    for (let f = 0; f < FRAMES; f++) {
      take(f / FRAMES);
      /* the last few frames melt into the first, so the loop has no jump */
      const k = f - (FRAMES - FADE); if (k >= 0) take(f / FRAMES - 1, (k + 1) / (FADE + 1));
      out.add(look()); bar.value = (f + 1) / FRAMES; await breathe(); if (!wanted()) return null;
    }
    return out.done();
  }

  function caption(g, gold) {
    const words = gold ? 'I found the 13th ride' : 'The Cosmic Carousel', link = 'magickmica.github.io/carousel';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.fillStyle = 'rgba(43,10,82,.92)'; g.beginPath(); g.roundRect(72, 414, 336, 54, 27); g.fill(); g.strokeStyle = gold ? '#ffc928' : '#ff4fdc'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = gold ? '#ffe28a' : '#ffc4f4'; g.font = '21px "Bagel Fat One", system-ui, sans-serif'; g.fillText(words, SIZE / 2, 432);
    g.fillStyle = '#fff'; g.font = '700 14px "Space Mono", monospace'; g.fillText(link, SIZE / 2, 453);
  }
  return booth;
}

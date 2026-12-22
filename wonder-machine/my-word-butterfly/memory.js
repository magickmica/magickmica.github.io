/* MY WORD BUTTERFLY · yearbook memory
   Magick Mica's own Yearbook Memory (tools/yearbook-memory) keeps a finished
   year of someone's PUBLIC notes for 24 hours. The Senior Page, Constellation
   and Signatures share it, so a year read on any of them opens here straight
   away, and the other way round. If it is slow or down, the page simply reads
   Substack as usual. Pasted words are never sent here. */
export const MEMORY = 'https://yearbook-memory.magickmica.workers.dev/m';
const TEXT_MAX = 500, SLOW = 6000;
const keyFor = (handle, year) => /^[a-z0-9_.-]{1,64}$/.test(handle) ? MEMORY + '?k=' + encodeURIComponent('notes:' + year + ':' + handle) : null;

/** -> { profile, notes: [{ date, text }], partial, savedAt } or null */
export async function recall(handle, year, signal) {
  const url = keyFor(handle, year);
  if (!url || typeof DecompressionStream !== 'function') return null;
  const ctl = new AbortController(), stop = () => ctl.abort(), timer = setTimeout(stop, SLOW);
  if (signal) signal.addEventListener('abort', stop, { once: true });
  try {
    const res = await fetch(url, { credentials: 'omit', signal: ctl.signal });
    if (!res.ok) return null;
    const rec = JSON.parse(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).text());
    if (!rec || rec.v !== 1 || rec.year !== year || String(rec.handle || '').toLowerCase() !== handle || !rec.profile || !Array.isArray(rec.notes)) return null;
    const notes = rec.notes.filter(n => n && typeof n.date === 'string' && n.date.slice(0, 4) === String(year) && typeof n.text === 'string' && n.text.trim())
      .map(n => ({ date: n.date, text: n.text.slice(0, TEXT_MAX) })).sort((a, b) => (a.date < b.date ? 1 : -1));
    if (!notes.length) return null;
    return { profile: { handle, name: String(rec.profile.name || handle).slice(0, 120) }, notes, partial: !!rec.partial,
      savedAt: Number(res.headers.get('X-Saved-At')) || Date.now() };
  } catch (e) { return null; }
  finally { clearTimeout(timer); if (signal) signal.removeEventListener('abort', stop); }
}

/** Keep a finished live read for the next visitor. Never holds up the page. */
export async function remember(r, year) {
  // Only complete reads that carry the hearts and pictures the other yearbook pages show.
  if (!r || r.partial || !r.notes.length || !r.notes.every(n => typeof n.likes === 'number')) return false;
  const url = keyFor(r.profile.handle, year);
  if (!url || typeof CompressionStream !== 'function') return false;
  try {
    const rec = { v: 1, year, handle: r.profile.handle, partial: false,
      profile: { id: r.profile.id, handle: r.profile.handle, name: r.profile.name, photo_url: r.profile.photo },
      notes: r.notes.map(n => ({ id: n.id, date: n.date, text: n.text.slice(0, TEXT_MAX), likes: n.likes, restacks: n.restacks || 0, replies: n.replies || 0, image: n.image || null })) };
    const body = await new Response(new Blob([JSON.stringify(rec)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    return (await fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, credentials: 'omit' })).ok;
  } catch (e) { return false; }
}

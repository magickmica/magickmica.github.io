/* Save one person's My Word Butterfly on the site, so their link opens
   straight away without asking Substack.

     node tools/save_butterfly.mjs pamelaanderson
     node tools/save_butterfly.mjs magickmica 2026

   Reads the person's PUBLIC notes for the year once, slowly, straight from
   Substack (not through the relay the live pages use), counts the words with
   the page's own analysis.js, and writes
     wonder-machine/my-word-butterfly/saved/{handle}-{year}.json
     wonder-machine/my-word-butterfly/saved.js   (the list of saved people)
   Very busy accounts: it stops after 300 pages (the live page's own limit), saves
   what it has and marks the copy as partial. Run it again with --more to carry on
   from there; the place it reached is kept in this computer's temp folder.
   Only word counts are written. The text of the notes is never saved.
   To forget someone: delete their file and run with --list to rebuild the list. */
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { analyzeText } from '../wonder-machine/my-word-butterfly/analysis.js';
import { packSaved } from '../wonder-machine/my-word-butterfly/saved-format.js';
import { collectNotes, archiveNotes } from '../wonder-machine/word-galaxy/notes-source.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = path.join(ROOT, 'wonder-machine/my-word-butterfly');
const DIR = path.join(PAGE, 'saved');
const MAX_PAGES = 300, PAUSE = 2500;
const run = promisify(execFile);
const placeFile = (handle, year) => path.join(tmpdir(), 'save-butterfly-' + handle + '-' + year + '.json');
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url) {
  const { stdout } = await run('curl', ['-sS', '--fail', '-m', '60', '-H', 'Accept: application/json', url], { maxBuffer: 5e7 });
  return JSON.parse(stdout);
}

async function readYear(handle, year, more) {
  const place = placeFile(handle, year);
  const old = more ? JSON.parse(await readFile(place, 'utf8')) : null;
  const p = old ? old.profile : await get('https://substack.com/api/v1/user/' + encodeURIComponent(handle) + '/public_profile');
  const profile = { id: p.id, handle: String(p.handle).toLowerCase(), name: String(p.name || p.handle).slice(0, 120) };
  const notes = old ? old.notes : [], seen = new Set(notes.map(n => n.id));
  let stopAt = year + '-01-01', cursor = old ? old.cursor : null, partial = false;
  if (!old && profile.handle === 'magickmica') {   // her older notes are already on this site
    const own = await archiveNotes(path.join(ROOT, 'explore/notes-data.js'), year, null,
      { fetchImpl: async f => ({ ok: true, text: () => readFile(f, 'utf8') }) });
    for (const n of own) { seen.add(n.id); notes.push(n); if (n.date.slice(0, 10) > stopAt) stopAt = n.date.slice(0, 10); }
  }
  for (let page = 1; ; page++) {
    if (page > MAX_PAGES) { partial = true; break; }
    await sleep(PAUSE);
    const url = 'https://substack.com/api/v1/reader/feed/profile/' + profile.id + '?types%5B%5D=note&limit=50' +
      (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
    let d;
    try { d = await get(url); }
    catch (e) {                            // one long pause, one more try, then keep what was read
      console.log('page ' + page + ' refused; waiting a minute');
      await sleep(60000);
      try { d = await get(url); } catch (e2) { if (!notes.length) throw e2; partial = true; break; }
    }
    const got = collectNotes(d.items, profile, year, seen);
    notes.push(...got.notes);
    console.log('page ' + page + ': ' + notes.length + ' notes, back to ' + (got.oldest || '?').slice(0, 10));
    cursor = d.nextCursor;
    await writeFile(place, JSON.stringify({ profile, notes, cursor }));
    if (!cursor || !d.items.length || (got.oldest && got.oldest < stopAt)) break;
  }
  notes.sort((a, b) => (a.date < b.date ? 1 : -1));
  return { profile, partial, notes: notes.filter(n => n.text.trim()) };
}

async function writeList() {
  const names = (await readdir(DIR)).filter(f => /^[a-z0-9_.-]+-20\d\d\.json$/.test(f)).map(f => f.slice(0, -5)).sort();
  await writeFile(path.join(PAGE, 'saved.js'),
    '/* Written by tools/save_butterfly.mjs. People whose word counts are kept in saved/. */\n' +
    'export const SAVED = Object.freeze(' + JSON.stringify(names, null, 2).replace(/"/g, '\'') + ');\n');
  console.log('Saved people: ' + names.join(', '));
}

const more = process.argv.includes('--more'), [who, y] = process.argv.slice(2).filter(a => a !== '--more');
if (!who) { console.error('Usage: node tools/save_butterfly.mjs handle [year]   or   --list'); process.exit(1); }
await mkdir(DIR, { recursive: true });
if (who !== '--list') {
  const handle = who.replace(/^@/, '').toLowerCase(), year = Number(y) || new Date().getFullYear();
  if (!/^[a-z0-9_.-]{1,64}$/.test(handle)) throw new Error('That does not look like a handle');
  const { profile, notes, partial } = await readYear(handle, year, more);
  if (!notes.length) throw new Error('No public notes with words in ' + year);
  const saved = packSaved(analyzeText('', { pieces: notes.map(n => n.text) }), {
    handle: profile.handle, name: profile.name, year, notes: notes.length, partial,
    oldest: notes[notes.length - 1].date, newest: notes[0].date, savedAt: new Date().toISOString() });
  const text = JSON.stringify(saved) + '\n';
  await writeFile(path.join(DIR, profile.handle + '-' + year + '.json'), text);
  console.log('@' + profile.handle + ' ' + year + ': ' + notes.length + ' notes, ' + saved.words.length + ' words' + (partial ? ' (partial)' : '') + ', ' + Math.round(text.length / 1024) + ' KB');
}
await writeList();

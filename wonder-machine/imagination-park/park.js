/* ============================================================
   MY IMAGINATION PARK · the park builder
   Six answers (plus an optional name) become a fantasy amusement
   park. Same answers, same park: everything is seeded.
   Pure functions, no DOM, nothing saved or sent.
   ============================================================ */
import { createRandom } from '../shared/seeded-random.js';

export const NAME_MAX = 24;

export const QUESTIONS = Object.freeze([
  { id: 'sky', q: 'When does your park open?', options: [
    { id: 'dawn', label: 'At dawn' }, { id: 'golden', label: 'Golden hour' },
    { id: 'midnight', label: 'At midnight' }, { id: 'storm', label: 'During a thunderstorm' }] },
  { id: 'feel', q: 'How should it feel?', options: [
    { id: 'cozy', label: 'Cozy' }, { id: 'thrilling', label: 'Thrilling' },
    { id: 'dreamy', label: 'Dreamy' }, { id: 'curious', label: 'Curious' }] },
  { id: 'era', q: 'Pick a year to visit.', options: [
    { id: 'y1999', label: '1999' }, { id: 'y1962', label: '1962' },
    { id: 'y2049', label: '2049' }, { id: 'y3000', label: '3000 AD' }] },
  { id: 'snack', q: 'Pick the official snack.', options: [
    { id: 'cotton', label: 'Cotton candy' }, { id: 'dumplings', label: 'Dumplings' },
    { id: 'berries', label: 'Strawberries' }, { id: 'popcorn', label: 'Popcorn' }] },
  { id: 'sound', q: 'What do you hear when you walk in?', options: [
    { id: 'synth', label: 'Arcade synths' }, { id: 'ocean', label: 'Ocean waves' },
    { id: 'vinyl', label: 'Vinyl crackle' }, { id: 'chimes', label: 'Wind chimes' }] },
  { id: 'keep', q: 'What do you keep in a shoebox?', options: [
    { id: 'photos', label: 'Old photos' }, { id: 'postcards', label: 'Postcards' },
    { id: 'stubs', label: 'Ticket stubs' }, { id: 'stones', label: 'Smooth stones' }] }
]);

export const SKIES = Object.freeze({
  dawn:     { name: 'dawn',        top: '#ffb5d8', mid: '#c4a3e6', bottom: '#5146a2', ground: '#262b63', path: '#ffe3f2', stars: 0,   hours: 'Gates open at 5:47 AM' },
  golden:   { name: 'golden hour', top: '#ffcf9a', mid: '#ff9cc8', bottom: '#6b4aa8', ground: '#2a2760', path: '#ffe9c9', stars: 0,   hours: 'Open from golden hour until the last firefly' },
  midnight: { name: 'midnight',    top: '#040509', mid: '#131c3f', bottom: '#2f2f70', ground: '#161b44', path: '#8fe9ff', stars: 140, hours: 'Open midnight to 3 AM, every night' },
  storm:    { name: 'storm',       top: '#1a1f3d', mid: '#3a3f73', bottom: '#5c5a95', ground: '#1b2047', path: '#c9f7ff', stars: 30,  hours: 'Open whenever it thunders' }
});

const ACCENTS = ['#8fe9ff', '#ffa6e1', '#c4a3e6', '#9fb4ff', '#6ff5e6', '#ffd38f'];

const KIND_WORDS = {
  coaster: ['Coaster', 'Loop', 'Zoom'], wheel: ['Wheel', 'Sky Wheel', 'Big Wheel'], carousel: ['Carousel', 'Go-Round'],
  teacups: ['Teacups', 'Spin Cups'], tower: ['Drop', 'Tower'], boat: ['Lagoon', 'River Ride', 'Float'],
  dome: ['Dome', 'Star Theater'], funhouse: ['Mirror Maze', 'Funhouse'], train: ['Express', 'Railway']
};
const FEEL_KINDS = {
  cozy: ['carousel', 'teacups', 'train', 'boat', 'wheel', 'dome'],
  thrilling: ['coaster', 'tower', 'wheel', 'funhouse', 'coaster', 'boat'],
  dreamy: ['wheel', 'boat', 'dome', 'carousel', 'teacups', 'train'],
  curious: ['funhouse', 'dome', 'train', 'teacups', 'boat', 'tower']
};
const ERA_WORDS = { y1999: ['Dial-Up', 'Y2K', 'Glitter', 'Screensaver'], y1962: ['Atomic', 'Jet-Age', 'Starliner', 'Rocket'],
  y2049: ['Chrome', 'Hover', 'Hologram', 'Neon'], y3000: ['Quantum', 'Nebula', 'Orbit', 'Comet'] };
const SOUND_WORDS = { synth: ['Pixel', '8-Bit', 'Arcade'], ocean: ['Tidal', 'Seafoam', 'Saltwater'],
  vinyl: ['Velvet', 'Groove', 'B-Side'], chimes: ['Breezy', 'Silver', 'Whisper'] };
const SNACK = { cotton: { nouns: ['Cotton Candy', 'Sugar Cloud', 'Pink Fluff'], said: 'cotton candy' },
  dumplings: { nouns: ['Dumpling', 'Steam Bun', 'Bamboo'], said: 'fresh dumplings' },
  berries: { nouns: ['Strawberry', 'Berry', 'Shortcake'], said: 'strawberries' },
  popcorn: { nouns: ['Popcorn', 'Butter', 'Kernel'], said: 'warm popcorn' } };
const KEEP = { photos: { nouns: ['Polaroid', 'Snapshot', 'Memory Lane'], coin: 'smiles' },
  postcards: { nouns: ['Postcard', 'Faraway', 'Airmail'], coin: 'stamps' },
  stubs: { nouns: ['Ticket Stub', 'Encore', 'Front Row'], coin: 'encores' },
  stones: { nouns: ['Pebble', 'Riverbed', 'Skipping Stone'], coin: 'smooth stones' } };
const SOUND_SAID = { synth: 'arcade synths', ocean: 'the ocean', vinyl: 'a record player', chimes: 'wind chimes' };
const PARK_WORDS = ['Park', 'Pier', 'Fairground', 'Funland', 'Boardwalk', 'Gardens'];
const MOTTOS = {
  cozy: ['Bring a sweater. Stay as long as you like.', 'Everybody gets a window seat.', 'No lines, only blankets.'],
  thrilling: ['Hold on to your hat. Then let it go.', 'Scream first, laugh second.', 'Every ride goes one loop further.'],
  dreamy: ['Rides run on daydreams. Please dream responsibly.', 'Nothing here is in a hurry.', 'Close your eyes on the way down.'],
  curious: ['Every door opens to another door.', 'Ask the ride operator anything.', 'Nothing here is quite what it seems.']
};
const BLURBS = {
  coaster: ['A loop-the-loop that smells like {snack}.', 'Climbs so high you can hear {sound} from the clouds.'],
  wheel: ['Each car is a tiny room playing {sound}.', 'At the very top, everyone gets free {snack}.'],
  carousel: ['The horses were swapped for giant {keepThing}.', 'Spins slowly to the sound of {sound}.'],
  teacups: ['The cups are filled to the brim with {snack}.', 'Spin your cup until the {era} sky goes blurry.'],
  tower: ['A drop so long there is time to share {snack}.', 'At the top, a speaker plays {sound}, then: whoosh.'],
  boat: ['Drift past floating {keepThing} on a glowing river.', 'A slow boat through a tunnel of {sound}.'],
  dome: ['A planetarium where the stars are {keepThing}.', 'Lie back and watch the {era} sky go by.'],
  funhouse: ['Every mirror shows you holding {snack}.', 'A maze where each wrong turn plays {sound}.'],
  train: ['A tiny train that delivers {snack} to every ride.', 'Circles the park while the conductor plays {sound}.']
};
const KEEP_THING = { photos: 'old photos', postcards: 'postcards', stubs: 'ticket stubs', stones: 'smooth stones' };
const ERA_SAID = { y1999: '1999', y1962: '1962', y2049: '2049', y3000: 'year 3000' };

export function cleanName(raw) {
  return String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
}

/** Are all six answers present and valid? */
export function validAnswers(a) {
  return !!a && QUESTIONS.every(q => q.options.some(o => o.id === a[q.id]));
}

/** Random answers, for "Surprise me". */
export function randomAnswers(seed) {
  const r = createRandom(seed);
  return Object.fromEntries(QUESTIONS.map(q => [q.id, r.pick(q.options).id]));
}

function possessive(name) { return /s$/i.test(name) ? name + '’' : name + '’s'; }

export function buildPark(answers, rawName = '') {
  if (!validAnswers(answers)) throw new Error('missing answers');
  const name = cleanName(rawName);
  const key = QUESTIONS.map(q => answers[q.id]).join('|') + '|' + name.toLowerCase();
  const r = createRandom('imagination-park:' + key);
  const sky = SKIES[answers.sky];
  const adjPool = [...ERA_WORDS[answers.era], ...SOUND_WORDS[answers.sound]];
  const nounPool = [...SNACK[answers.snack].nouns, ...KEEP[answers.keep].nouns];
  const fill = t => t.replace('{snack}', SNACK[answers.snack].said).replace('{sound}', SOUND_SAID[answers.sound])
    .replace('{keepThing}', KEEP_THING[answers.keep]).replace('{era}', ERA_SAID[answers.era]);

  const parkAdj = r.pick(ERA_WORDS[answers.era]);
  const parkWord = r.pick(PARK_WORDS);
  const parkName = name ? `${possessive(name)} ${parkAdj} ${parkWord}` : `The ${parkAdj} ${parkWord}`;

  const kinds = r.shuffle(FEEL_KINDS[answers.feel]);
  const used = new Set(), attractions = [];
  const adjs = r.shuffle(adjPool), nouns = r.shuffle(nounPool);
  kinds.forEach((kind, i) => {
    let title = '';
    for (let t = 0; t < 8 && (!title || used.has(title)); t++) {
      const kw = r.pick(KIND_WORDS[kind]), adj = adjs[(i + t) % adjs.length], noun = nouns[(i + t) % nouns.length];
      title = [`The ${adj} ${kw}`, `${noun} ${kw}`, `${adj} ${noun} ${kw}`][(i + t) % 3];
    }
    used.add(title);
    attractions.push({ kind, name: title, blurb: fill(r.pick(BLURBS[kind])), accent: ACCENTS[i % ACCENTS.length] });
  });

  return {
    name: parkName, owner: name, answers: { ...answers }, sky,
    motto: r.pick(MOTTOS[answers.feel]),
    ticket: `Admission: ${r.int(2, 9)} ${KEEP[answers.keep].coin}`,
    hours: sky.hours,
    snack: SNACK[answers.snack].said,
    attractions
  };
}

/* ── the map (SVG string) ── */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DISPLAY = "Unbounded, 'Arial Black', system-ui, sans-serif", MONO = "'Space Mono', ui-monospace, Menlo, monospace", BODY = "'Space Grotesk', system-ui, sans-serif";

/** Spots around the loop path, inside a 1000 × 760 map. */
export function mapSpots(n = 6) {
  const cx = 500, cy = 430, rx = 330, ry = 210, out = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i + 0.5) * (2 * Math.PI / n);
    out.push({ x: Math.round(cx + rx * Math.cos(a)), y: Math.round(cy + ry * Math.sin(a)) });
  }
  return out;
}

function icon(kind, c) {
  const s = `stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
  const L = s + ' fill="none"';
  const f = `fill="${c}" fill-opacity=".18"`;
  switch (kind) {
    case 'coaster': return `<path ${L} d="M-46 28 C-30 -40 -10 -40 0 0 S 30 40 46 -30"/><path ${L} d="M-30 28V-6M0 28V2M28 28V-8"/>`;
    case 'wheel': return `<circle ${f} ${s} r="34" cy="-8"/><path ${L} d="M0 -42V26M-34 -8H34M-24 -32L24 16M-24 16L24 -32M-18 30L0 -8 18 30"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle fill="${c}" r="4" cx="${(34 * Math.cos(i * Math.PI / 4)).toFixed(1)}" cy="${(-8 + 34 * Math.sin(i * Math.PI / 4)).toFixed(1)}"/>`).join('')}`;
    case 'carousel': return `<path ${f} ${s} d="M-40 -12L0 -40 40 -12Z"/><path ${L} d="M-36 -12V22M-12 -12V22M12 -12V22M36 -12V22M-42 28H42"/><circle fill="${c}" r="4" cy="-44"/>`;
    case 'teacups': return `<path ${f} ${s} d="M-44 4h26c0 14-6 20-13 20s-13-6-13-20zM-13 -16h26c0 14-6 20-13 20s-13-6-13-20zM18 4h26c0 14-6 20-13 20s-13-6-13-20z"/><path ${L} d="M-48 30H48"/>`;
    case 'tower': return `<path ${L} d="M0 -46V30M-22 30H22"/><rect ${f} ${s} x="-16" y="-14" width="32" height="12" rx="4"/><circle fill="${c}" r="5" cy="-48"/>`;
    case 'boat': return `<path ${f} ${s} d="M-34 4H34L24 20H-24Z"/><path ${L} d="M0 4V-30L22 -4H0M-46 30q8-6 16 0t16 0 16 0 16 0 16 0 16 0"/>`;
    case 'dome': return `<path ${f} ${s} d="M-40 26A40 40 0 0 1 40 26Z"/><path ${L} d="M-46 28H46M0 -14V-26"/><path fill="${c}" d="M8 0l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>`;
    case 'funhouse': return `<path ${f} ${s} d="M-34 28V-8L-20 -26 -6 -10 8 -30 22 -10 34 -20V28Z"/><path ${L} d="M-8 28V10h16v18"/><circle fill="${c}" r="4" cx="-18" cy="0"/><circle fill="${c}" r="4" cx="18" cy="0"/>`;
    case 'train': return `<rect ${f} ${s} x="-46" y="-6" width="28" height="22" rx="4"/><rect ${f} ${s} x="-14" y="-6" width="28" height="22" rx="4"/><path ${f} ${s} d="M18 16V-18h16v10h12v24Z"/><path ${L} d="M-50 28H50"/><circle fill="${c}" r="4" cx="-38" cy="22"/><circle fill="${c}" r="4" cx="-22" cy="22"/><circle fill="${c}" r="4" cx="-6" cy="22"/><circle fill="${c}" r="4" cx="6" cy="22"/><circle fill="${c}" r="4" cx="26" cy="22"/><circle fill="${c}" r="4" cx="40" cy="22"/>`;
    default: return `<circle ${L} r="30"/>`;
  }
}

/** Split a label into at most two lines of about `max` characters. */
export function labelLines(text, max = 16) {
  if (text.length <= max) return [text];
  const words = text.split(' '); let a = '';
  while (words.length > 1 && (a + ' ' + words[0]).trim().length <= max) a = (a + ' ' + words.shift()).trim();
  if (!a) a = words.shift();
  return [a, words.join(' ')];
}

function mapBody(park) {
  const sky = park.sky, r = createRandom('park-stars:' + park.name);
  let out = `<defs><linearGradient id="ip-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky.top}"/><stop offset=".55" stop-color="${sky.mid}"/><stop offset="1" stop-color="${sky.bottom}"/></linearGradient>
<radialGradient id="ip-ground" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="${sky.ground}" stop-opacity=".95"/><stop offset="1" stop-color="#040509" stop-opacity=".95"/></radialGradient>
<linearGradient id="ip-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fe9ff"/><stop offset=".5" stop-color="#c4a3e6"/><stop offset="1" stop-color="#ffa6e1"/></linearGradient></defs>
<rect width="1000" height="760" fill="url(#ip-sky)"/>`;
  for (let i = 0; i < sky.stars; i++) out += `<circle cx="${r.int(0, 1000)}" cy="${r.int(0, 300)}" r="${r.range(0.6, 1.8).toFixed(1)}" fill="#fff" opacity="${r.range(0.3, 0.9).toFixed(2)}"/>`;
  if (park.answers.sky === 'storm') out += `<path d="M820 40l-30 70h26l-34 80 64-96h-28l26-54z" fill="#fff6c9" opacity=".85"/>`;
  if (park.answers.sky === 'midnight') out += `<circle cx="840" cy="90" r="34" fill="#f4eefb" opacity=".9"/><circle cx="856" cy="80" r="30" fill="${sky.mid}"/>`;
  if (park.answers.sky === 'dawn' || park.answers.sky === 'golden') out += `<circle cx="160" cy="210" r="70" fill="#fff4dc" opacity=".55"/>`;
  out += `<path d="M60 430 C 60 250, 300 190, 500 196 S 950 250, 940 440 S 760 730, 500 724 S 60 640, 60 430Z" fill="url(#ip-ground)" stroke="url(#ip-edge)" stroke-width="3"/>`;
  out += `<ellipse cx="500" cy="430" rx="330" ry="210" fill="none" stroke="${sky.path}" stroke-opacity=".55" stroke-width="10" stroke-dasharray="2 18" stroke-linecap="round"/>`;
  out += `<circle cx="500" cy="430" r="58" fill="#040509" fill-opacity=".55" stroke="url(#ip-edge)" stroke-width="2"/><circle cx="500" cy="430" r="20" fill="none" stroke="#8fe9ff" stroke-width="2"/><circle cx="500" cy="430" r="6" fill="#ffa6e1"/>`;
  out += `<text x="500" y="514" text-anchor="middle" font-family="${MONO}" font-size="13" letter-spacing="2" fill="#f4eefb" opacity=".8">PLAZA</text>`;
  out += `<path d="M470 724v-34h60v34" fill="none" stroke="url(#ip-edge)" stroke-width="3"/><text x="500" y="676" text-anchor="middle" font-family="${MONO}" font-size="13" letter-spacing="2" fill="#f4eefb" opacity=".8">MAIN GATE</text>`;
  mapSpots(park.attractions.length).forEach((p, i) => {
    const a = park.attractions[i], lines = labelLines(a.name), w = Math.max(...lines.map(l => l.length)) * 9.2 + 24, h = lines.length * 18 + 12;
    out += `<g transform="translate(${p.x} ${p.y - 18})"><circle r="54" fill="${a.accent}" opacity=".08"/>${icon(a.kind, a.accent)}</g>`;
    out += `<rect x="${(p.x - w / 2).toFixed(1)}" y="${p.y + 26}" width="${w.toFixed(1)}" height="${h}" rx="10" fill="#040509" fill-opacity=".72" stroke="${a.accent}" stroke-opacity=".6"/>`;
    lines.forEach((l, j) => { out += `<text x="${p.x}" y="${p.y + 45 + j * 18}" text-anchor="middle" font-family="${BODY}" font-weight="500" font-size="15" fill="#f4eefb">${esc(l)}</text>`; });
  });
  return out;
}

/** The park map as an SVG string (1000 × 760). */
export function renderMap(park) {
  const label = `Map of ${park.name}: ${park.attractions.map(a => a.name).join(', ')}.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 760" role="img" aria-label="${esc(label)}">${mapBody(park)}</svg>`;
}

/** A 1080 × 1350 poster card for saving or sharing. */
export function renderCard(park) {
  const titleSize = park.name.length > 30 ? 40 : park.name.length > 22 ? 48 : 56;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350">`;
  out += `<rect width="1080" height="1350" fill="#040509"/><rect width="1080" height="1350" fill="#131c3f" opacity=".6"/>`;
  out += `<text x="540" y="96" text-anchor="middle" font-family="${MONO}" font-size="22" letter-spacing="6" fill="#8fe9ff">WELCOME TO</text>`;
  out += `<text x="540" y="168" text-anchor="middle" font-family="${DISPLAY}" font-weight="700" font-size="${titleSize}" fill="#f4eefb">${esc(park.name)}</text>`;
  out += `<text x="540" y="218" text-anchor="middle" font-family="${BODY}" font-size="26" fill="#d5c2dc" font-style="italic">${esc(park.motto)}</text>`;
  out += `<g transform="translate(40 260)"><svg width="1000" height="760" viewBox="0 0 1000 760">${mapBody(park)}</svg></g>`;
  out += `<rect x="40" y="260" width="1000" height="760" fill="none" stroke="#c4a3e6" stroke-opacity=".5" stroke-width="2"/>`;
  park.attractions.forEach((a, i) => {
    const col = i % 2, row = Math.floor(i / 2), x = 80 + col * 480, y = 1080 + row * 46;
    out += `<circle cx="${x}" cy="${y - 7}" r="7" fill="${a.accent}"/><text x="${x + 20}" y="${y}" font-family="${BODY}" font-size="24" fill="#f4eefb">${esc(a.name)}</text>`;
  });
  out += `<text x="540" y="1250" text-anchor="middle" font-family="${MONO}" font-size="21" fill="#d5c2dc">${esc(park.ticket)} · ${esc(park.hours)}</text>`;
  out += `<text x="540" y="1306" text-anchor="middle" font-family="${MONO}" font-size="19" fill="#bdb3cc" opacity=".8">Made with Magick Mica TV · The Wonder Machine</text>`;
  return out + `</svg>`;
}

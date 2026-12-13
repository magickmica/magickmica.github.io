/* ============================================================
   THE WONDER MACHINE · PROJECT REGISTRY      shared/registry.js
   ------------------------------------------------------------
   The one list of mini-projects. The Wonder Machine home page
   draws every card from here, so adding a project is one entry.

   Entry fields
     id        stable id, never changes once published
     slug      folder name under /wonder-machine/ (lowercase-with-dashes)
     name      display name
     tagline   one short line for the card
     category  one of the CATEGORIES ids below
     route     path from the site root, e.g. "/wonder-machine/word-galaxy/",
               or null while the page doesn't exist yet
     status    "planned" | "in-development" | "beta" | "live"
     image     path to card art, or null (the card draws its own light)
     listed    false hides it from the public directory
     accent    optional color for the card's light
     glyph     optional 1–3 characters shown in the card's art window

   Rule: a card only becomes a link when it has a route AND its
   status is beta or live. Planned and in-development projects are
   cards only, so nothing ever points to a page that isn't there.
   ============================================================ */

export const STATUSES = Object.freeze({
  'planned':        'Planned',
  'in-development': 'In Development',
  'beta':           'Beta',
  'live':           'Live'
});

export const CATEGORIES = Object.freeze([
  { id: 'word-worlds',      name: 'Word Worlds',      blurb: 'Your own words, turned into places you can wander.' },
  { id: 'creator-machines', name: 'Creator Machines', blurb: 'Playful portraits of a creative life online.' },
  { id: 'social-magic',     name: 'Social Magic',     blurb: 'Little experiments for two or more imaginations.' },
  { id: 'memory-machines',  name: 'Memory Machines',  blurb: 'Keepsakes for a year, a moment, a milestone.' },
  { id: 'imagination-lab',  name: 'Imagination Lab',  blurb: 'Build a world out of what you love.' },
  { id: 'cosmic-arcade',    name: 'Cosmic Arcade',    blurb: 'Pull a lever. See what the machine says.' }
]);

export const PROJECTS = Object.freeze([
  {
    id: 'word-galaxy', slug: 'word-galaxy', name: 'My Word Galaxy',
    tagline: 'Your words. Your universe. Written in the stars.',
    category: 'word-worlds', route: '/wonder-machine/word-galaxy/', status: 'beta',
    image: null, listed: true, accent: '#8fe9ff', glyph: '✦',
    featured: true,
    note: 'The flagship. Notes Edition is open for testing; Articles and the Complete Universe come later.'
  },
  {
    id: 'vocabulary-garden', slug: 'vocabulary-garden', name: 'My Vocabulary Garden',
    tagline: 'Meaningful words bloom into a garden of their own.',
    category: 'word-worlds', route: '/wonder-machine/vocabulary-garden/', status: 'beta',
    image: null, listed: true, accent: '#8ff5c8', glyph: '❀'
  },
  {
    id: 'creator-card', slug: 'creator-card', name: 'My Creator Arcade Card',
    tagline: 'A collectible card with delightfully fictional stats.',
    category: 'creator-machines', route: '/wonder-machine/creator-card/', status: 'beta',
    image: null, listed: true, accent: '#ffd88a', glyph: '◇'
  },
  {
    id: 'our-constellation', slug: 'our-constellation', name: 'Our Constellation',
    tagline: 'Two writers, one shared sky.',
    category: 'social-magic', route: '/wonder-machine/our-constellation/', status: 'beta',
    image: null, listed: true, accent: '#c4a3e6', glyph: '✧ ✧'
  },
  {
    id: 'year-in-words', slug: 'year-in-words', name: 'My Year in Words',
    tagline: 'A vocabulary keepsake for the year you just lived.',
    category: 'memory-machines', route: '/wonder-machine/year-in-words/', status: 'beta',
    image: null, listed: true, accent: '#ffa6e1', glyph: 'Aa'
  },
  {
    id: 'imagination-park', slug: 'imagination-park', name: 'My Imagination Park',
    tagline: 'Answer a few questions. Open a fantasy amusement park.',
    category: 'imagination-lab', route: '/wonder-machine/imagination-park/', status: 'beta',
    image: null, listed: true, accent: '#9fb4ff', glyph: '◠'
  },
  {
    id: 'cosmic-question-machine', slug: 'cosmic-question-machine', name: 'The Cosmic Question Machine',
    tagline: 'Unexpected questions for journaling and conversation.',
    category: 'cosmic-arcade', route: '/wonder-machine/cosmic-question-machine/', status: 'beta',
    image: null, listed: true, accent: '#6ff5e6', glyph: '?'
  }
]);

const LINKABLE = { 'beta': true, 'live': true };

/** Projects shown in the public directory, in registry order. */
export function listedProjects(projects = PROJECTS) {
  return projects.filter(p => p.listed !== false);
}

/** The URL a card should link to, or null if it must stay a plain card. */
export function projectHref(p) {
  return p && p.route && LINKABLE[p.status] ? p.route : null;
}

/** Categories in order, each with its listed projects (empty categories left out). */
export function projectsByCategory(projects = PROJECTS, categories = CATEGORIES) {
  const listed = listedProjects(projects);
  return categories
    .map(c => ({ ...c, projects: listed.filter(p => p.category === c.id) }))
    .filter(c => c.projects.length > 0);
}

export function findProject(idOrSlug, projects = PROJECTS) {
  return projects.find(p => p.id === idOrSlug || p.slug === idOrSlug) || null;
}

/**
 * Checks the registry for mistakes. Returns a list of problems (empty = all good).
 * The test page runs this, so a bad entry shows up before it reaches the site.
 */
export function validateRegistry(projects = PROJECTS, categories = CATEGORIES) {
  const problems = [], ids = {}, slugs = {}, cats = {};
  categories.forEach(c => { cats[c.id] = true; });
  projects.forEach((p, i) => {
    const where = p && p.id ? '"' + p.id + '"' : 'entry ' + i;
    if (!p || typeof p !== 'object') { problems.push(where + ': not an object'); return; }
    ['id', 'slug', 'name', 'tagline', 'category', 'status'].forEach(k => {
      if (typeof p[k] !== 'string' || !p[k].trim()) problems.push(where + ': missing ' + k);
    });
    if (ids[p.id]) problems.push(where + ': duplicate id');
    if (slugs[p.slug]) problems.push(where + ': duplicate slug');
    ids[p.id] = slugs[p.slug] = true;
    if (p.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) problems.push(where + ': slug must be lowercase-with-dashes');
    if (p.category && !cats[p.category]) problems.push(where + ': unknown category ' + p.category);
    if (p.status && !STATUSES[p.status]) problems.push(where + ': unknown status ' + p.status);
    if (p.route != null) {
      if (typeof p.route !== 'string' || !/^\/wonder-machine\/[a-z0-9-]+\/$/.test(p.route)) problems.push(where + ': route must look like /wonder-machine/slug/');
      else if (p.route !== '/wonder-machine/' + p.slug + '/') problems.push(where + ': route should match its slug');
    }
    if (LINKABLE[p.status] && !p.route) problems.push(where + ': a ' + p.status + ' project needs a route');
    if (p.image != null && typeof p.image !== 'string') problems.push(where + ': image must be a path or null');
    if (typeof p.listed !== 'boolean') problems.push(where + ': listed must be true or false');
  });
  return problems;
}

/* The rides on the carousel, in the order they stand on it.
   To add one: add a line here and to the list in index.html, then give it a
   model with the same id in models.js. The carousel spaces itself. */
export const RIDES = [
  { id: 'signatures',    name: 'Sign My Yearbook',      sign: 'Sign My Yearbook', url: '../signatures.html',                   color: '#f47858', go: 'Open the yearbook',  blurb: 'The people you restacked, quoted and tagged all year sign your book.' },
  { id: 'senior',        name: 'My Senior Page',        sign: 'Senior Page',      url: '../senior.html',                       color: '#f5d475', go: 'Get your portrait',  blurb: 'Your most-loved short note becomes your senior quote, with your photos around it.' },
  { id: 'galaxy',        name: 'My Word Galaxy',        sign: 'Word Galaxy',      url: '../wonder-machine/word-galaxy/',       color: '#fca556', go: 'Fly the galaxy',     blurb: 'Your most-used words turn into a spiral galaxy you can fly through.' },
  { id: 'butterfly',     name: 'My Word Butterfly',     sign: 'Word Butterfly',   url: '../wonder-machine/my-word-butterfly/', color: '#ebe0f0', go: 'Grow your wings',    blurb: 'Bring your notes, a poem or a handful of words and they become its wings.' },
  { id: 'constellation', name: 'My Word Constellation', sign: 'Constellation',    url: '../constellation.html',                color: '#f47858', go: 'Map your sky',       blurb: 'The words you came back to all year, drawn as your own stars.' },
  { id: 'time',          name: 'Time Travel Machine',   sign: 'Time Machine',     url: '../time-machine.html',                 color: '#f5d475', go: 'Travel back',        blurb: 'Pick any Substack handle and any date, and read that day like a page in a book.' },
  { id: 'retro',         name: 'Retro Time Machines',   sign: 'Retro Editions',   url: '../time-machine-retro.html',           color: '#fca556', go: 'Pick an era',        blurb: 'The same time machine in fifteen eras, from dinosaur times to Desktop 95.' },
  { id: 'locker',        name: 'My Locker',             sign: 'My Locker',        url: '../yearbook-lab.html?p=locker',        color: '#ebe0f0', go: 'Open my locker',     blurb: 'Your school locker, hung with your Substack friends and yours to decorate.' },
  { id: 'necklace',      name: 'BFF Necklace',          sign: 'BFF Necklace',     url: '../yearbook-lab.html?p=neck',          color: '#f47858', go: 'Split a heart',      blurb: 'One heart, two halves: keep yours and give the other to your best Substack friend.' },
  { id: 'cursor',        name: 'Get Cursor!',           sign: 'Get Cursor!',      url: '../get-cursor.html',                   color: '#f5d475', go: 'Design a cursor',    blurb: 'Answer a few questions and get a prompt for your very own mouse cursor.' },
  { id: 'chocolate',     name: 'Cosmic Chocolate Lab',  sign: 'Chocolate Lab',    url: 'https://cosmic-chocolate.vercel.app/?from=carousel', color: '#fca556', go: 'Enter the lab',      blurb: 'Invent an impossible chocolate and get the art prompt to make it real.' },
  { id: 'tree',          name: 'Substack Christmas Tree', sign: 'Christmas Tree', url: 'https://substack-christmas-tree.vercel.app/?from=carousel', color: '#ebe0f0', go: 'Hang an ornament', blurb: 'Every twinkle is a newsletter. Hang yours, then find your next favorite read.' }
];

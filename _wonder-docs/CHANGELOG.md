# The Wonder Machine · Changelog

## Articles Recap: save the awards strip (21 Dec 2026)

- Mica asked for a clear way to save the awards strip. A "Save this strip" button sits beside the heading and a "Save your awards" bar under the cards; both save a 1600×900 PNG of the four awards (card colors and Cosmic / Retro look carried over).

## My Word Butterfly: one of each word, handle in file names (16 Dec 2026)

- Each word appears once on the wings. The two most used words face each other on the upper wings (before, the top word was repeated on both). An odd word out stays in the list so the wings still match.
- Saved pictures and SVGs from Substack notes are named with the handle and year, like `word-butterfly-magickmica-2026-dream-nectar.png`. Pasted words never go in a file name.

## My Word Butterfly: everyday words left out (16 Dec 2026)

- Common words like "the", "you", "and" and "just" are always left out now, using the shared lists plus the filler list Word Constellation uses, and words under 3 letters are skipped. The "Include common words" box is gone. "A handful of words" still keeps every word typed.
- An odd word out at the end is mirrored on both sides, so the wings always match.

## My Word Butterfly: Substack notes (16 Dec 2026)

- Third input mode, "Your Substack notes": type a handle, pick a year, and that year's public notes become the wings. Reads through the existing relay only (reuses `word-galaxy/notes-source.js`), with progress, Cancel and friendly errors. Each note counts as one piece. The handle and year go in the address and link so the butterfly can be shared; pasted words still never do. 2 new tests (46 total).

## My Word Butterfly, beta (16 Dec 2026)

- New machine at `wonder-machine/my-word-butterfly/`: paste writing or type a handful of words, pick one of five wing styles (Prismatic Garden, Midnight Monarch, Chrome Mothership, Dream Nectar, Cosmic Ink), and the most used words become a symmetrical SVG butterfly. Cosmic / Retro look switch like the other machines.
- Surprise me (new arrangement, same words), Regenerate, Start over, Save picture (PNG), Save SVG, Copy style link (settings only, never the words). Full word table with uses and paragraphs, tap a word to find it on the wings, a tiny discovery, and a plain method note.
- Text never leaves the tab and is never stored. 44 browser tests in `my-word-butterfly/tests.html`, including a watched run of the real page. `noindex` and not linked from anywhere yet. No shared files changed.

## My Articles Recap, beta (16 Dec 2026)

- New machine at `wonder-machine/articles-recap/` for Substack writers' long posts (the other machines read notes). Enter a handle, profile link or `name.substack.com`; pick this year or last.
- Reads only the newsletter's public post list through the relay (`articles-source.js`), up to 4 newsletters the person runs, keeping only posts with their byline. Threads are skipped. Same archive endpoint as `get-articles.html` and the Word Galaxy newsletter lookup.
- Shows: a 1080×1350 share card (canvas, three color themes, Save PNG), headline numbers, a reading-time trophy against public-domain classics, twelve little month calendars plus words per month, four awards (most loved, most talked about, longest read, most restacked), and Headline DNA (a playful style name, title habits, most-used title words, shuffleable title ideas).
- `noindex` and not linked from anywhere yet. Sample button uses Magick Mica's own 2026 post details.

## My Word Galaxy back on its own (14 Dec 2026)

- Mica wanted the galaxy back (they called it Universe Drift, the name it gave their galaxy). Restored `wonder-machine/word-galaxy/` at its old URL, standalone like the other two: logo and footer go to the homepage, title and poster say Magick Mica. It stays `noindex` and unlinked.

## My Vocabulary Garden back on its own (14 Dec 2026)

- Mica wanted to try the Garden with the flower-tap fix. Restored `wonder-machine/vocabulary-garden/` at its old URL, standalone like Our Constellation: logo and footer go to the homepage, title and poster say Magick Mica. It stays `noindex` and unlinked. It reuses the shared files already restored for Our Constellation.

## Our Constellation back on its own (14 Dec 2026)

- Mica wanted Our Constellation up again. Restored `wonder-machine/our-constellation/` at its old URL, with only the shared files and the Word Galaxy scripts it needs (`word-galaxy/index.html` stays a redirect). It still reads notes through the existing relay only.
- It now stands alone: the logo and footer link to the homepage, and the title and poster say Magick Mica instead of the Wonder Machine. It stays `noindex`, unlinked from the site, and out of search. Every other Wonder Machine page still redirects to the homepage.

## Taken offline (14 Dec 2026)

- Mica asked to remove the Wonder Machine. Every page under `/wonder-machine/` is now a `noindex` stub that sends visitors to the homepage, the same way the retired betas work. All the code, styles, data and tests were removed from the live site.
- The full working version is saved on the branch `wonder-machine/archive-2026-12-13` (and in the private preview). Bringing it back means restoring `wonder-machine/` from that branch.

## Removed My Imagination Park (13 Dec 2026)

- Mica tried it and didn't like it. Removed `wonder-machine/imagination-park/` (now a redirect stub that sends visitors to the homepage, like the retired betas), its registry entry and tests, and the now-empty Imagination Lab wing. The portal now hides empty wings and counts the wings it shows.

## Phase 2b: the other six machines (13 Dec 2026, local branch `wonder-machine/more-machines`)

**Added**
- `cosmic-question-machine/`: 96 original questions in six drawers, a lever (or space bar), a question of the day, a no-repeat shuffle bag, history for the visit, ticket PNG and copy.
- `imagination-park/`: six-question form (+ optional name, “Surprise me”), a seeded park with six rides, a park map SVG, a poster PNG, and a settings-only share link. All 4,096 answer sets tested.
- `vocabulary-garden/`: top words grow in three beds (five narrow beds on phones); tallest bloom, rare bloom, freshest sprout; PNG card and SVG.
- `year-in-words/`: a word for each month, words of the year, steadiest word, late bloomer; keepsake PNG. Needs dated notes, so no paste mode.
- `creator-card/`: a collectible card with five playful stats, each shown with how it was counted; PNG card.
- `our-constellation/`: two writers' words in one sky, shared words joined into a constellation; sample pair (Mica's first vs second half of 2026).
- `shared/notes-input.js` + `notes-input.css`: the handle / paste / sample box used by the four notes machines. Relay only.
- `shared/sample-year.json`: a year-spread sample of Mica's own public notes.
- 43 new tests (157 total, all passing in Chrome).

**Changed**
- Registry: all six machines are Beta with routes. Still `noindex` and unlinked from the main site.
- Word Galaxy: more everyday filler words left out (already, simply, someone, came, place…), after Mica's first real-handle run.

## Phase 2: My Word Galaxy, Notes Edition (13 Dec 2026, local branch `wonder-machine/phase-2-word-galaxy`, not pushed)

**Added**
- `wonder-machine/word-galaxy/`: `index.html`, `app.js`, `galaxy.css`, `galaxy.js` (analysis, spiral layout, SVG, PNG card), `notes-source.js` (relay-only notes reader), `sample-notes.json` (400 of Magick Mica's own public 2026 notes, for the sample button and tests).
- Handle mode, paste mode (never leaves the browser), sample mode. Loading with real progress and Cancel; friendly errors for not found, slow, busy, offline; partial-year notice; empty-sky message.
- Findings (cosmic signature, unexpected star with its rule shown, next brightest), honest counts, full word table, method and coverage notes.
- Customize: 20/40/60 stars, size by notes or by total uses, three palettes. Phones default to 20 larger stars so labels stay readable.
- Save PNG (1080x1350 card drawn from the same layout), save SVG, copy a settings-only link.
- 21 new tests (114 total, all passing in Chrome).

**Changed**
- Registry: My Word Galaxy now has its route and status Beta, so its card links to it. Home readout shows "Open to try".
- Home cards link relatively, so the portal works from any address.

## Phase 1: Shared foundation (13 Dec 2026, branch `wonder-machine/phase-1-foundation`, not merged)

**Added**
- `wonder-machine/index.html`, `home.css`, `home.js`: the lab portal. Hero, live counts from the registry, My Word Galaxy featured as In Development, six wings, six planned machines as cards only (no links), a short "how the machines treat you" panel. `noindex` until launch.
- `wonder-machine/shared/tokens.css`, `components.css`: the `.wm-` design system seeded from the site's brand palette.
- `wonder-machine/shared/registry.js`: project registry with a validator.
- `wonder-machine/shared/handle.js`, `stopwords.js`, `text-analysis.js`, `seeded-random.js`, `fetch-guard.js`, `export.js`, `share.js`.
- `wonder-machine/tests/index.html`, `tests.js`: browser test page (93 tests, all passing in Chrome).
- `wonder-machine/tests/components.html`: a component sheet showing every shared style, for building new machines. `noindex`.
- `_wonder-docs/`: README, DATA_SOURCES, PROJECT_ROADMAP, CHANGELOG, plus copies of the master spec and Phase 0 audit.

**Changed**
- Nothing outside `wonder-machine/` and `_wonder-docs/`.

**Search**
- No change to the search tooling was needed: `tools/build_search.py` already skips pages with `<meta name="robots" content="noindex">`, which every Wonder Machine page has. Running it on this branch leaves `search-index.json` unchanged.

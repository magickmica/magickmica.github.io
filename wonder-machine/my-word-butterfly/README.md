# My Word Butterfly

`/wonder-machine/my-word-butterfly/` · Word Worlds · Beta, `noindex`, not linked from the site yet.

Paste some writing, type a handful of words, or enter a Substack handle; pick a mood, and the words you use most become a symmetrical SVG butterfly. Everything happens in the browser.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page. Loads the shared tokens, components, retro skin and Cosmic / Retro switch (`shared/look.js`). |
| `app.js` | Page wiring: input modes, moods, Surprise me, Regenerate, Start over, save, style link. |
| `analysis.js` | Word counting on top of `shared/text-analysis.js` and `shared/stopwords.js`: display casing, first appearance, distinctive words, repeated phrases, tiny discovery. |
| `butterfly.js` | Wing shapes, word placement, SVG drawing. |
| `palette.js` | The five wing styles and a contrast helper for tests. |
| `butterfly.css` | Page styles (`.mwb-` only), including MagickOS 98 versions. |
| `saved.js`, `saved/`, `saved-format.js` | Saved copies: word counts for a few people, so their links open without asking Substack. Written by `tools/save_butterfly.mjs`. |
| `sample.js` | The sample text (written for this machine). |
| `tests.html`, `tests.js` | Browser tests. Open `tests.html` from a local server. |

Shared modules used as they are: `text-analysis.js`, `stopwords.js`, `seeded-random.js`, `export.js`, `share.js`, `look.js`, `tokens.css`, `components.css`, `retro.css`. No shared file was changed.

## How text becomes wings

- Words are counted locally. Everyday words are always left out: the shared lists plus the filler list Word Constellation uses (`CONSTELLATION_WORDS` in `analysis.js`), and words under 3 letters. Links, @mentions, #tags, numbers and single letters are skipped and the method note says so. In "a handful of words" mode every word counts.
- Words go in **mirrored pairs**, each word once: word 1 on the right upper wing, word 2 in the mirrored spot on the left, and so on. Size follows frequency and rank. An odd word out stays in the list.
- Long words (7+ letters) used only once become small *italic* **accent markings** near the wing edges.
- Words follow the wing's flow (tilted out from the wing root, max 34°), stay inside the wing clear of the dark edge band, never overlap, and leave the eye spots visible. A word that can't fit at a readable size stays in the list instead of being squeezed.
- The wings themselves: more variety (different ÷ all words) → rounder lower wings; longer average words → longer tails; bigger vocabulary → more veins; one edge dot per distinctive word; an extra eye-spot ring per repeated two-word phrase; more words → more pixel dust.
- Same text + same settings + same arrangement number = the same butterfly. **Surprise me** only bumps the arrangement number. Phones (< 640px) get a compact layout with fewer, bigger words.

## Substack notes

The third mode reads a person's **public** notes for one year through `word-galaxy/notes-source.js` (Magick Mica's own relay, same as Word Galaxy and the Garden; Magick Mica's own notes come from `explore/notes-data.js`). Each note is one piece, so the table shows how many notes use each word. The public handle and year go in the address and the link so a butterfly can be shared; pasted words never do.

### Saved copies

`node tools/save_butterfly.mjs handle [year]` reads a person's public notes once and writes their word counts (never the text) to `saved/`. The page opens those people from the site itself, says when the copy was made, and offers "Read the newest notes". Run it again to refresh a copy; for a very busy account, `--more` carries on from where it stopped.

### Yearbook Memory

Anyone else is looked up in Magick Mica's Yearbook Memory first (`memory.js`), then read through the relay. A finished read is kept there for 24 hours and shared with the Senior Page, Constellation and Signatures. Partial reads are not kept.

## Privacy

Pasted and typed text lives only in memory (`state` in `app.js`). They cause no fetch, XHR, beacon, storage, cookies or IndexedDB use. The address bar and the link carry only `style`, `common` and `look`, plus `u` and `year` in Substack mode. Start over clears the boxes, the art and the analysis. `tests.html` checks all of this against the real page in a frame. The page still loads Google Fonts and the site nav like every other Wonder Machine page; those requests never contain the visitor's words.

## Export

Save picture uses `shared/export.js` (`svgToPngBlob`, 2000×1800) from the exact SVG on screen. The artwork uses built-in fonts only (Georgia / Cambria / Times), because web fonts don't load inside an SVG drawn to a canvas. Save SVG saves the same SVG. No watermark.

## Not done yet

- Not added to the "More word machines" links in `shared/look.js` (shared file; needs Mica's OK).
- No portal/registry entry: the portal and `shared/registry.js` were taken offline on 14 Dec.

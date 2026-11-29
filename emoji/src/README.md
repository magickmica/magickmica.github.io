# Super Magick Emoji + Magick Mica Emoji Playground: source

The live page is the single file `emoji/index.html`. It's built from the files in this folder.
Edit these files, then rebuild. Don't edit `emoji/index.html` by hand.

| File | What's in it |
| --- | --- |
| `index.html` | Page shell, menu, footer and all the styles |
| `emoji-data.js` | All 1,914 standard emojis: names, groups, versions, keywords (unicode-emoji-json + emojilib, MIT) |
| `symbols.js` | Special symbols and combined-emoji sets |
| `substack.js` | Substack category: script letters, writing, journals, reading, podcasting |
| `app.js` | Directory pages, search, copy, favorites, routing (`#/…` links) |
| `playground-data.js` | Playground data only: Shuffler categories, moods, aesthetics, fortunes, story types, tones, the tool list |
| `playground.js` | Playground page and the Emoji Shuffler |
| `playground-tools.js` | The other 7 Playground tools: Mood, Aesthetic, Dice, Fortune, Combo Maker, Sentence Decorator, Story Machine |
| `dividers.js` | Dividers page: 200+ dividers in 12 sets and the Divider Maker |
| `egyptian-data.js` | Egyptian combos and the hieroglyph range |
| `extras.js` | Egyptian and A–Z Letters pages, saving combos (♡) and the Bookmark button |
| `../fonts/hieroglyphs.woff2` | Noto Sans Egyptian Hieroglyphs (OFL); only downloaded on pages that show hieroglyphs |

## Rebuild

```
python3 emoji/src/build.py
```

This writes `emoji/index.html`. Commit both, and GitHub Pages serves the new version. There's no server and nothing to install.

## Add a Shuffler category

Add an entry to `SHUFFLE_CATEGORIES` in `playground-data.js` (an id, name, icon, blurb and a `pool` of emojis separated by spaces). Any emoji that isn't in `emoji-data.js` is skipped automatically.

## Add a Playground tool

Each tool has an entry in `PLAYGROUND_TOOLS` and a panel function in `PG_PANELS` (`playground-tools.js`). To add one: write a function that returns `toolWindow(...).win`, add it to `PG_PANELS` under the tool's id, and add the tool to `PLAYGROUND_TOOLS`. New moods, aesthetics, fortunes, story types and tones are just new entries in `playground-data.js`.

## What's saved in the visitor's browser

Everything is in localStorage; bad or old saved data is ignored safely.

- `sme-favs`: favorites
- `sme-recent`: recently copied
- `sme-tone`: skin tone
- `sme-shuffler`: the Shuffler's category, count, mix and locks
- `sme-saved`: saved combos, mixes and letters (shown on Favorites)
- `sme-az-style`: the A–Z page's alphabet style
- `sme-box`: the Emoji Box contents
- `sme-pg-mood`, `sme-pg-aesthetic`: last mood and aesthetic picked
- `sme-pg-combo`: the Combo Maker sequence

The Sentence Decorator never saves what people type.

## Install as an app

The site is an installable web app:

- `emoji/manifest.webmanifest`: the app's name, colors, icons and shortcuts
- `emoji/sw.js`: the offline helper. Pages load from the network first, so updates show up right away; the saved copy is used only when offline. To force everyone's saved copy to refresh, change `CACHE` (for example `magick-emoji-v2`).
- Icons: `icon-192.png`, `icon-512.png`, `maskable-192.png`, `maskable-512.png`, `apple-touch-icon.png`

Copies of the manifest and the offline helper live in `emoji/src/app-files/`. The 📲 Get the app button (in `extras.js`) only shows where installing works: Chrome, Edge and Android get the real install prompt, and iPhone, iPad and Mac Safari get step-by-step instructions.

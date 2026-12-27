# Magick Mica Chromagick · Developer README

> Every color has another universe.

A standalone color lab at `https://magickmica.github.io/chromagick/`. This folder (`_docs/`) starts with `_`, so GitHub Pages (Jekyll) never publishes it, but the repository is **public**, so anyone can read it on GitHub.

## Rules for this lab

- **Everything lives in `chromagick/`.** Chromagick never edits, renames or restructures any other file on the site.
- It **reads** (never changes) the shared Magick Mica design system and helpers in `/wonder-machine/shared/`:
  `tokens.css`, `components.css`, `seeded-random.js`, `share.js` (copy to clipboard, settings-only links), and `export.js` (`saveBlob`, `safeFilename`) for file downloads, used unchanged.
  If `/wonder-machine/shared/` is ever removed, Chromagick breaks. Keep it.
- No frameworks, bundlers, npm packages, analytics, API keys or network calls for core features.
- `noindex, nofollow` until Mica approves launch. Not in the menu or sitemap yet.
- Swatches are plain opaque blocks: no blend, glow, opacity or filter on a color being judged. The shared CRT scanline overlay is switched off on this page for that reason.

## Layout

```
chromagick/
  index.html, chromagick.css, app.js     the studio page
  engine/                                pure ES modules, no DOM: any Magick Mica page can import them
    color-utils.js      HEX/RGB/HSL/HSV/CMYK(approx)/OKLab/OKLCH, gamut mapping, parsing, deltaE
    contrast.js         WCAG luminance, ratio, AA/AAA, accessible suggestions
    color-names.js      descriptive names (suggestions, not standards)
    variation-engine.js Alternate Realities
    palette-engine.js   12 palette families, deterministic, versioned (PALETTE_VERSION)
    color-insight.js    plain-language color and palette facts, pair matrix (numbers only, no invented meaning)
    image-palette.js    exact pixel and small-area colors, and a photo's main colors (Pick From a Photo)
  model/                                 profile shapes, the basket/profiles store, the sample profile
  export/                                Markdown/JSON export (profile-export.js) and import (profile-import.js)
  ui/                                    page pieces (portal, photo-picker, realities, universe, contrast-lab, basket, library, transfer, helpers)
  tests/index.html                       open in a browser to run the engine tests
  tests/run-node.mjs                     or: node chromagick/tests/run-node.mjs
  _docs/                                 these notes and the master spec (not published)
```

## Run it locally

```bash
cd magickmica.github.io
python3 -m http.server 8000
# open http://localhost:8000/chromagick/  and  http://localhost:8000/chromagick/tests/
```

## Storage

The lab was called Colorverse until 27 Dec 2026. The storage keys, export format and Markdown block below still say `colorverse` on purpose, so baskets, saved profiles and exported files made before the rename keep working. `/colorverse/` forwards to `/chromagick/` (keeping `?c=`).


- `sessionStorage` `mm_colorverse_session_v1`: recent colors for this visit.
- Photos in Pick From a Photo are never stored or sent anywhere; they live only in the page until it closes.
- The current color is in the address (`?c=5146A2`), so refresh and shared links keep it.
- `localStorage` `mm_colorverse_v1`: the basket (working profile). `mm_colorverse_profiles_v1`: saved profiles. Both `{ v: 1, … }`, re-validated on every load; unreadable data is copied to `<key>.recovered` instead of being deleted.

## Export format

- JSON: `{ format: "magick-mica-colorverse", formatVersion: 1, exportedAt, profiles: [ … ] }`. A single bare profile or an array of profiles also imports.
- Markdown: human and AI readable, with the same JSON in a hidden ```` ```colorverse-profile ```` block at the end so the file can be imported back exactly.
- Imports are validated through `migrateProfile`, get new ids, and never overwrite a saved profile.

## Determinism

Palettes and variations are seeded from the base HEX, the family, the seed and the engine version. Changing a recipe means bumping `PALETTE_VERSION` or `VARIATION_VERSION` so saved profiles can say which version made them.

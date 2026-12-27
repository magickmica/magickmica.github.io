# Magick Mica Chromagick · Changelog

## Renamed to Chromagick (27 Dec 2026)

- Colorverse is now **Chromagick**, at `/chromagick/`. The old `/colorverse/` address forwards here and keeps the color in the link.
- Kept on purpose so nothing breaks: the `mm_colorverse_*` storage keys (baskets and saved profiles carry over), the `magick-mica-colorverse` export format and the `colorverse-profile` Markdown block (old exports still import).

## Pick From a Photo (27 Dec 2026)

**Added** (all inside the lab's folder; no other file on the site changed)
- A "Pick From a Photo" panel under the Color Portal (`ui/photo-picker.js`). Choose a photo, drop one in, or paste a screenshot. Tap or click anywhere on it to grab that exact pixel's color. On phones, dragging a finger shows a magnifier above it; on a computer the magnifier follows the mouse. Arrow keys move the crosshair (Shift for 10 px) and Enter picks, for keyboard users.
- Optional "Average a tiny area" (3×3 pixels) to smooth photo grain.
- Each pick can become the base color, go into the basket (with a note naming the photo), or be copied. Picks from the current photo gather in a row and can be added together as a palette.
- "Main colors in this photo": 4, 6, 8 or 10 colors, biggest first, each labeled with how much of the photo it covers. Add the whole palette or single colors.
- `engine/image-palette.js`: pure `pixelAt`, `averageAt`, `extractPalette` (OKLab clustering, deterministic) and `photoPaletteId`. 5 new tests (74 total).
- The photo is drawn into a canvas on the page and never leaves the device: no upload, nothing stored. Very large photos are scaled to 2000 px on the longest side first.

## Phase 4: Contrast Checker, color insight and polish (14 Dec 2026)

**Added** (all inside `colorverse/`; no other file on the site changed)
- Contrast Checker panel (`ui/contrast-lab.js`): pick a text color and a background from the base color, the basket, white or black, or any HEX. Live sample (large, body and small text, an outline), the WCAG ratio, and AA/AAA for body text, large text and icons/outlines (3:1). Results are written as Pass/Fail, never shown by color alone.
- Accessible alternatives when a pair falls short: the nearest text color and background (same hue, smallest lightness change) for AA and AAA. Each can be used right away or added to the basket with a note.
- Basket pairs grid: every basket color as text on every other one (first 12 colors), labeled AAA, AA, Large or fail. Tap a cell to load it into the checker.
- `engine/color-insight.js`: plain-language facts built only from the numbers. Each color gets a sentence about its lightness, hue temperature, chroma and best text color. Each palette gets its value range, temperature mix, chroma, how many of its pairs pass AA, and its strongest text pair (shown on the card and under "Inspect").
- 7 new tests (69 total), including WCAG edge pairs (#767676 passes on white, #777777 does not), suggestion checks, and a 300-color speed check.

**Polish**
- Jump links and "scroll to" now stop below the site menu bar.
- Visible focus ring on every control; buttons no longer lift on hover when reduced motion is on.
- "Open the full contrast checker" link under Readability.

## Phase 3: Markdown and JSON export and import (14 Dec 2026)

**Added** (all inside `colorverse/`; no other file on the site changed, and the shared export file is used as is)
- `export/profile-export.js`: a Chromagick Markdown file (project, palette overview, color system by role, colors, collected palettes, contrast and accessibility, creative usage, constraints, instructions for AI tools) and a versioned JSON file. The Markdown carries a hidden copy of the JSON so it can be imported back without loss.
- `export/profile-import.js`: imports Chromagick JSON (one profile or many), Chromagick Markdown, or any text with HEX codes. Files are checked and repaired; problems give a plain-language message instead of a crash. 2 MB limit.
- `ui/transfer.js`: Export dialog (Markdown or JSON, preview, Copy, Download) and Import dialog (pick a file or paste, preview, then save as a new profile, open in the basket, or add to the current basket). Imports never overwrite saved profiles.
- Export buttons in the top bar, the basket, and on every saved profile; "Import a profile" in the library.
- Messages now show above open dialogs.
- 9 new tests (62 total).

**Fixed**
- The sample profile note now gives the real contrast (12:1, not 11:1).

## Phase 2: Palette Basket and color profiles (14 Dec 2026)

**Added** (all inside `colorverse/`; no other file on the site changed)
- `model/profile-model.js`: versioned ColorRecord / PaletteRecord / ColorProfile shapes with validation, migration and duplication. Roles: Primary, Secondary, Accent, Background, Surface, Text, Highlight, Other.
- `model/collection-store.js`: the basket and saved profiles in `localStorage` (`mm_colorverse_v1`, `mm_colorverse_profiles_v1`). Unreadable data is set aside under `<key>.recovered`, never deleted; works in memory when storage is off or full.
- `model/sample-profile.js`: "Synthwave Night (sample)", always labeled as a sample.
- Add buttons on the portal, every Alternate Reality, every palette swatch, and "Add palette" for whole palettes. Duplicates are refused with an "Add anyway" choice.
- Palette Basket drawer: roles, notes, rename colors and palettes, move up/down, remove, clear with confirmation, new profile.
- Color Profile form: name, project, description, creative direction, tags, constraints, usage guidance; save to the library.
- Saved profiles: preview swatches, last changed, open, duplicate, delete with confirmation, try the sample.
- A floating basket button so the basket is always one tap away.
- 14 new tests (53 total).

## Light design (14 Dec 2026)

- The studio is now bright and luminous (pearl and lavender light, white glass, ink text), by re-pointing the shared tokens on this page only.

## Phase 1: color engine and Color Portal (14 Dec 2026)

**Added** (all inside `colorverse/`; no other file on the site changed)
- `engine/`: color conversions (HEX, RGB, HSL, HSV, approximate CMYK, OKLab, OKLCH) with chroma-only gamut mapping; WCAG luminance and contrast with accessible suggestions; descriptive color names; Alternate Realities (15 labeled variations, adjustable shift, "Explore more" seeds, near-duplicates removed); Palette Universe (12 families, deterministic, remix keeps the original, "More palettes").
- `index.html`, `chromagick.css`, `app.js`, `ui/`: the studio page. HEX input with validation and paste, native color picker, editable RGB and HSL, value readout with copy buttons, readability against white and black text, recent colors for the visit, copy link to a color, Surprise me, New exploration.
- `tests/`: 39 engine tests, runnable in a browser or with Node.
- `_docs/`: README, this changelog, and the master spec.

**Not yet** (later phases): Palette Basket, color roles and notes, saved profiles, Markdown/JSON export and import, the full contrast checker.

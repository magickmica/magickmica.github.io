# Magick Mica Colorverse · Changelog

## Phase 3: Markdown and JSON export and import (14 Dec 2026)

**Added** (all inside `colorverse/`; no other file on the site changed, and the shared export file is used as is)
- `export/profile-export.js`: a Colorverse Markdown file (project, palette overview, color system by role, colors, collected palettes, contrast and accessibility, creative usage, constraints, instructions for AI tools) and a versioned JSON file. The Markdown carries a hidden copy of the JSON so it can be imported back without loss.
- `export/profile-import.js`: imports Colorverse JSON (one profile or many), Colorverse Markdown, or any text with HEX codes. Files are checked and repaired; problems give a plain-language message instead of a crash. 2 MB limit.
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
- `index.html`, `colorverse.css`, `app.js`, `ui/`: the studio page. HEX input with validation and paste, native color picker, editable RGB and HSL, value readout with copy buttons, readability against white and black text, recent colors for the visit, copy link to a color, Surprise me, New exploration.
- `tests/`: 39 engine tests, runnable in a browser or with Node.
- `_docs/`: README, this changelog, and the master spec.

**Not yet** (later phases): Palette Basket, color roles and notes, saved profiles, Markdown/JSON export and import, the full contrast checker.

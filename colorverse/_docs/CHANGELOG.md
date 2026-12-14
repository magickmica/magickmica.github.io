# Magick Mica Colorverse · Changelog

## Phase 1: color engine and Color Portal (14 Dec 2026)

**Added** (all inside `colorverse/`; no other file on the site changed)
- `engine/`: color conversions (HEX, RGB, HSL, HSV, approximate CMYK, OKLab, OKLCH) with chroma-only gamut mapping; WCAG luminance and contrast with accessible suggestions; descriptive color names; Alternate Realities (15 labeled variations, adjustable shift, "Explore more" seeds, near-duplicates removed); Palette Universe (12 families, deterministic, remix keeps the original, "More palettes").
- `index.html`, `colorverse.css`, `app.js`, `ui/`: the studio page. HEX input with validation and paste, native color picker, editable RGB and HSL, value readout with copy buttons, readability against white and black text, recent colors for the visit, copy link to a color, Surprise me, New exploration.
- `tests/`: 39 engine tests, runnable in a browser or with Node.
- `_docs/`: README, this changelog, and the master spec.

**Not yet** (later phases): Palette Basket, color roles and notes, saved profiles, Markdown/JSON export and import, the full contrast checker.

# The Universe Was Busy: 2026 Edition (time-capsule/)

The Magick Mica 2026 Time Capsule as a page visitors can fill in:
https://magickmica.github.io/time-capsule/

## What's canon
`canon/Magick_Mica_2026_Time_Capsule_Prompts.md` is the original prompt file, unedited and read-only.
It is the source of truth. Change the wording there (or replace the file), never in the page.

## What's generated
- `library.json`: every prompt as data (fields, prompt text, exact headline, source section)
- `index.html`: the page, made from `template.html` plus that data

Only formatting is cleaned (bold markers, markdown escapes, line wraps). The build compares every
prompt word for word with the canon file and stops if anything differs, or if it doesn't find
5 prompts + 2 bonus prompts with 8/6/6/7/6/6/5 fields.

The small format labels on the cards ("Cosmic scrapbook", "Movie poster"...) are suggested,
not from the canon file; they're set in `FORMAT` in the build script.

## Rebuild
    python3 time-capsule/build_time_capsule.py

## Open decision
Four prompts are "titled" one thing but ask for a different exact headline. They are kept
exactly as written; image tools may print both. See `continuity` in library.json:
- 01: titled "MY 2026: A YEAR IN THE UNIVERSE." / headline "MY 2026 TIME CAPSULE"
- 02: titled "2026: WHAT A PLOT TWIST!" / headline "WELL, THAT WAS UNEXPECTED."
- 04: titled "MY 2026 OPERATING SYSTEM." / headline "2026 SYSTEM UPDATE COMPLETE."
- 05: titled "MY NEXT DIMENSION." / headline "THE NEXT DIMENSION IS LOADING..."

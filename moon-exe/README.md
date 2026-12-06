# MOON.EXE · The Imagination Operating System (moon-exe/)

A Magick Mica TV Lab: a prompt builder for surreal scenes where 1990s computers moved to the moon.
Live at https://magickmica.github.io/moon-exe/

- `HANDOFF.md`: the original brief this Lab was built from
- `moon-data.js`: every option, the 36-quote library, and the 6 starter scenes
- `moon-engine.js`: `buildPrompt(selections)`, `getRandomQuote(category)`, `getSurpriseSelections()`
- `index.html`: the page

No build step and no outside libraries. Self-contained; it only loads the site menu bar (`../mm-nav.js`) on the live site.

## Adding a quote
Add `{ n: 37, cat: 'lunar', text: 'Your quote here.' }` to `quoteLibrary` in `moon-data.js`.
Categories: connection, upgrades, dialup, lunar, wisdom. Quotes are shown exactly as written.

## Notes
- Prompts default to no text in the image. A quote is only added when chosen, as one exact caption.
- Surprise Me never pairs an object and a composition of the same thing, never gives quiet moods
  loud palettes or maximalist detail, and keeps "tiny icons orbiting" out of minimal scenes.
- A starter scene's own description opens the prompt until any of its picks is changed.
- "Keep your curiosity plugged in and your nonsense unplugged." is in the brief twice (quotes 22 and 33,
  in Dial-up nostalgia and Imagination wisdom), so it appears in both categories.

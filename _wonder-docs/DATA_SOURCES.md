# The Wonder Machine · Data Sources

What each machine reads, where it comes from, what is kept, and the rules every new machine follows. Update this file before shipping any machine that reads data.

## Approved rules (Phase 1 decisions, 13 Dec 2026)

1. **Your relay only.** Live Substack data may only be read through Magick Mica's own Cloudflare relay, `https://wrapped-relay.magickmica.workers.dev`. Every request goes through `guardedFetch` with `allowedOrigins` set to that origin, so any other host is refused before anything is sent.
2. **No public CORS proxies.** No allorigins, codetabs, corsproxy.io or similar, ever, including as a fallback.
3. **No Yearbook Memory.** New machines do not read from or write to `yearbook-memory.magickmica.workers.dev`. *Exception, approved by Mica on 22 Dec 2026: My Word Butterfly, for finished reads of public notes, kept 24 hours.*
4. **No hidden saving.** Source text (notes, pasted writing) is not stored, uploaded or put in share links. Share links carry settings only (`share.js` drops any key not on the project's allow-list).
5. **No analytics, tracking, accounts, API keys or paid services.**
6. **Honest copy.** Never call a source official, complete or permanent. Describe what was actually read (for example "312 notes from 2026, back to 3 March").
7. **Nothing sensitive inferred.** Results are creative artworks, not judgments about a person.

## Sources by machine

| Machine | Status | Reads | From | Kept? |
|---|---|---|---|---|
| Wonder Machine home | Phase 1 | Nothing | – | Nothing |
| Toolkit tests | Phase 1 | Made-up data only | – | Nothing |
| My Word Galaxy (Notes) | Beta (Phase 2) | A person's public notes for one year (id, date, text up to 600 characters) and their name, handle, photo | Substack's public JSON (`/api/v1/user/{handle}/public_profile`, `/api/v1/reader/feed/profile/{id}`, and for newsletter addresses `/api/v1/archive`) through the relay only | Kept in memory for the open tab only, so the same sky isn't fetched twice. Nothing in localStorage, nothing uploaded. Share links hold only handle + settings. The relay's own 15-minute edge cache still applies |
| My Word Galaxy (Paste) | Beta | Text the visitor pastes | The visitor | Never leaves the browser; gone when the tab closes |
| My Word Galaxy (Sample) | Beta | `word-galaxy/sample-notes.json`: 400 of Magick Mica's own public 2026 notes | This repository | Static file |
| My Vocabulary Garden | Beta | Same as Word Galaxy (Notes, Paste, Sample) | Same relay-only reader (`word-galaxy/notes-source.js` via `shared/notes-input.js`) | Same as Word Galaxy |
| My Word Butterfly | Beta | Same as Word Galaxy (Notes, Paste), or a saved copy: word counts only, never note text, for the people listed in `my-word-butterfly/saved.js` | Same relay-only reader. Saved copies are static files made by `tools/save_butterfly.mjs`, which reads Substack directly, once | Saved copies stay in this repository until deleted. Other finished reads of public notes are kept in the Yearbook Memory for 24 hours. Pasted words are never kept |
| My Year in Words | Beta | Public notes with their dates (no paste mode, because months need dates) or the sample | Same relay-only reader | Same as Word Galaxy |
| My Creator Arcade Card | Beta | Public notes (or pasted writing, or the sample). Stats use only counts: question marks, “!”/emoji, distinct words, number of notes, longest daily streak | Same relay-only reader | Same as Word Galaxy |
| Our Constellation | Beta | Two people's public notes (either side can be pasted instead). The page asks visitors to compare only with people who'd enjoy it | Same relay-only reader, once per handle | Same as Word Galaxy. Share link holds only the two handles |
| Year sample | – | `shared/sample-year.json`: up to 35 of Magick Mica's own public 2026 notes per month (420), cut to 500 characters, from `explore/notes-data.js` | This repository | Static file |
| My Articles Recap | Beta | The public post LIST of a writer's newsletter(s) for one year: title, subtitle, date, word count, likes, comments, restacks, free/paid, link. Never the text of a post | Substack's public JSON (`/api/v1/user/{handle}/public_profile`, then `https://{sub}.substack.com/api/v1/archive?sort=new&offset=N&limit=50` for up to 4 newsletters the person runs) through the relay only | Kept in memory for the open tab only. Nothing in localStorage, nothing uploaded. Share link holds only handle, year and card color |
| My Articles Recap (Sample) | Beta | `articles-recap/sample-articles.json`: public post details (no text) of Magick Mica's own 87 posts from 2026, from `_data/magazine_articles.json` | This repository | Static file |
| The Cosmic Question Machine | Beta | Nothing | – | Nothing. The question history lives only on the open page |

## What the relay is (and isn't)

- It is Mica's own Cloudflare Worker (source: `tools/wrapped-proxy/worker.js`). It only fetches `substack.com` and `*.substack.com` under `/api/v1/` (plus newsletter sitemaps), only GET, only for pages on `magickmica.github.io` and `localhost:8000`.
- It caches each answer for 15 minutes at Cloudflare's edge.
- Substack's `/api/v1/` endpoints are **undocumented**. They can change or be blocked without notice. Machines must fail gracefully and, where it makes sense, offer "paste your writing" as a fallback.
- Free-plan limits: about 100,000 relay requests a day.

## Things that are still true elsewhere on the site (not changed by the Wonder Machine)

- `constellation.html`, `senior.html` and `signatures.html` use the shared engine, which can fall back to public CORS proxies and saves notes text to Yearbook Memory for 24 hours. These pages were deliberately left untouched in Phase 1.

## Fonts

Wonder Machine pages load Google Fonts (Unbounded, Space Grotesk, Space Mono, Silkscreen), as the rest of the site does. That means the visitor's browser contacts Google's font servers. No other third-party requests are made by the home page or toolkit.

## Saved Signatures books

`yearbook-saved/` holds finished Yearbook Signatures for people whose year takes too long to read live (@samillingworth and @benfordtalentalchemy, 22 Dec 2026). A file has names, handles, public photo links and counts. It never has the text of anyone's notes, so the short quote on a person's card is left out. `signatures.html` uses it only when the 24-hour Yearbook Memory has nothing, and "Read it fresh" skips it.

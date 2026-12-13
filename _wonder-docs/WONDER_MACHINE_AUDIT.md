# THE WONDER MACHINE: Phase 0 Repository Audit

**Repository:** `magickmica/magickmica.github.io` (branch `main`, inspected at commit `b8532b9`, 13 Dec 2026)
**Scope:** inspection and planning only. Nothing in the repository was changed, committed, or deployed.
**Method:** every finding below comes from reading the source files named. The live site could not be loaded from the audit environment (its network blocks `magickmica.github.io` and `substack.com`), so live behavior is inferred from code, and Phase 2 should begin with a hands-on browser check.

---

## Quick summary

- The site is a **hand-built static site** on GitHub Pages: 469 HTML pages, plain JavaScript, no framework, no build step for most pages, with Python generators in `tools/` and five GitHub Actions workflows.
- **Word Constellation is a thin page sitting on a shared engine.** `constellation.html` (291 lines) uses `wrapped-data.js` (fetching) and `wrapped-readings.js` (word analysis, SVG constellation, PNG card). The same engine also powers Senior Page, Wrapped, Magick Year and the Time Travel Machine, so **it must not be edited in place**. The Wonder Machine should *load* it, never change it.
- **The site already has the Wonder Machine palette.** `archive.css` defines exactly the spec's six brand colors (`#040509`, `#131c3f`, `#2f2f70`, `#5146a2`, `#9667ba`, `#d5c2dc`) plus AA-checked text tokens. That is the ideal seed for shared design tokens.
- **Three things need your decision before Word Galaxy ships**, because they conflict with the spec's own rules:
  1. The data comes from **Substack's undocumented internal JSON** (`substack.com/api/v1/...`) through your Cloudflare relay.
  2. When your relay fails, the engine **falls back to public CORS proxies** (allorigins, codetabs, corsproxy.io). The spec says not to use them.
  3. Constellation **saves notes text (up to 500 characters per note) to your "Yearbook Memory" Cloudflare Worker for 24 hours**, while the page says "nothing is saved."
- **Recommended home:** `magickmica.github.io/wonder-machine/` in this same repository. Same origin means both Cloudflare Workers keep working with zero changes, the nav bar works automatically, and direct links survive a refresh.

---

## 1. Current repository architecture

| Area | What's there |
|---|---|
| Size | ~363 MB checkout · 469 `.html` pages (262 at the root) · 17 folders |
| Stack | Static HTML/CSS/vanilla JS. No `package.json`, no bundler, no framework, no tests |
| Page style | Mostly **one self-contained HTML file per experience**, with inline `<style>` and `<script>` |
| Folder-style pages | `academy/`, `advent/`, `almanac/`, `desktop/`, `emoji/`, `explore/`, `reader/`, `signal/`, `time-capsule/` each use `index.html` (so `/academy/` works) |
| Shared scripts (root) | `mm-nav.js` (top bar + menu drawer), `mm-subscribe.js`, `mm-search.js`, `mm-store.js`, `mm-ads.js`, `mm-prizes.js`, `mm-wand.js`, `mm-advent-eggs.js`, `mm-grid.js`, `mm-chapterpage.js` |
| Shared styles | `archive.css` (the `.ar-` design system, brand palette), `wrapped-readings.css` (the Wrapped/Yearbook family), `carnival.css`, `mm-pagebar.css`, `mm-chapterpage.css` |
| Data | `_data/` (JSON source of truth: `sitemap_nav.json`, themes, notes), `data/` (live JSON such as `mmri.json`), generated JS like `explore/notes-data.js` (1.1 MB) |
| Generators | `tools/*.py` (≈30 scripts): `build_nav.py`, `build_index.py`, `build_search.py`, `add_subscribe.py`, `update_all.py`, etc. Documented in `UPDATE.md` |
| Workers (source only) | `tools/wrapped-proxy/worker.js` (Substack relay), `tools/yearbook-memory/worker.js` (24-hour shared cache) |

**Naming map (spec name → actual file):**

| Spec says | Actual file | Notes |
|---|---|---|
| `constellation.html` | `constellation.html` | ✓ same |
| `yearbook-signatures.html` | `signatures.html` | "Sign My Yearbook" |
| `senior-page.html` | `senior.html` | "My Senior Page" |
| `sky-map.html` | `explore/sky.html` | "The Sky Map" (your own notes, not a visitor's) |
| Labs | No single "Labs" section | Closest: `academy/` (Prompt Lab), `explore/`, Play / Extended Universe groups in the menu, external Cosmic Chocolate Lab on Vercel |

## 2. Existing website and deployment structure

- **Hosting:** GitHub Pages, published straight from `main` (no Pages workflow, no `CNAME`, so the address is `magickmica.github.io`). There is **no `.nojekyll`**, so Pages runs Jekyll: folders starting with `_` (like `_data/`) are not published. Plain HTML without front matter is copied as is.
- **Deploying = pushing to `main`.** Any merge goes live within a minute or two.
- **Workflows that react to pushes** (important for Phase 1):
  - `search-index.yml` runs on **any `.html` change** and commits a rebuilt `search-index.json` and `index.html`. New Wonder Machine pages will be auto-indexed into site search, including "planned" placeholders, unless excluded.
  - `subscribe-boxes.yml` only touches pages on an allow-list, so new folders are safe.
  - `update-site.yml` rebuilds every page from exports. `build_nav.py` only injects `mm-nav.js` into **root-level** pages, so pages in `wonder-machine/` must include it themselves (one line).
  - `mmri.yml` (commits every 10 minutes on weekdays) and `guestbook-keepalive.yml` are unrelated.
- **Navigation:** one data file, `_data/sitemap_nav.json`, drives the top bar and menu drawer through `tools/build_nav.py`. `mm-nav.js` resolves links relative to its own location, so it works from nested folders like `wonder-machine/word-galaxy/`.
- **Homepage:** `index.html` is generated by `tools/build_index.py`, but the Word Constellation / Yearbook gift cards and the "Transmission Map" entries were added by hand and are **not in the generator**. Re-running `build_index.py` could drop them. Any Wonder Machine entry point on the homepage must be added in a way that survives that (see section 6).
- **404 page:** `404.html` already "rescues" mangled links (for example `constellation?u=name)`), so typo'd Wonder Machine links will also land well.
- **SEO gap:** `constellation.html`, `senior.html` and `signatures.html` are **not in `sitemap.xml`**.
- **2027 beta pages** (`horoscope`, `resolutions`, `rhythm`, `vibe-shift`, `capsule`) redirect to `/` as you asked. Left untouched.

## 3. Word Constellation technical breakdown

### 3.1 How the files fit together

```
constellation.html  (page, styles, form, memory cache, render)
 ├─ wrapped-readings.css?v=4   (shared look: loader .ld-*, sky .ws-*)
 ├─ wrapped-data.js?v=4        → window.MMWrapped  (fetch + crunch)
 ├─ wrapped-readings.js?v=4    → window.MMReadings (analysis + SVG + PNG)
 ├─ mm-nav.js, mm-advent-eggs.js
 └─ Cloudflare: wrapped-relay.magickmica.workers.dev, yearbook-memory.magickmica.workers.dev
```

### 3.2 Handle input and normalization (`wrapped-data.js` → `cleanHandle`)

- Accepts `@handle`, `handle`, `substack.com/@handle`, or a newsletter address like `name.substack.com`.
- Strips `@`, anything after `/ ? #`, and lowercases.
- `substack.com/@x` → handle `x`. `x.substack.com` → newsletter `x` (ignores `www` and `open`).
- **Not handled:** custom domains (e.g. `mynewsletter.com`), `substack.com/profile/12345-name` links, or a bare `open.substack.com/...` link. These fail as "couldn't find."

### 3.3 How public Notes are retrieved

1. **Profile:** `GET https://substack.com/api/v1/user/{handle}/public_profile`. If that 404s, it tries the newsletter archive `https://{sub}.substack.com/api/v1/archive?sort=new` and takes the first post's byline handle.
2. **Notes feed:** `GET https://substack.com/api/v1/reader/feed/profile/{userId}?types[]=note&limit=50&cursor=…`, paging backwards with `nextCursor` until it passes 1 January of the chosen year, or 300 pages.
3. Keeps only items written by that user, deduplicated by note id, within the year. Each note becomes `{id, date, text, likes, restacks, replies, image, url}`.
4. `notesOnly: true` means Constellation skips the newsletter post archive (faster).

**Year rule:** current year, except before 15 January it means last year. `?year=2025` overrides (2020 to now).

### 3.4 Which routes are tried (the "relay ladder")

Substack sends no CORS headers, so browsers can't read it directly. `getJSON` tries in order and remembers the first that works:

1. **magick relay** `wrapped-relay.magickmica.workers.dev` (yours). Locked to GET, `substack.com` `/api/v1/` paths and sitemaps, only for `magickmica.github.io` and localhost. Caches 15 minutes. Has `slim=1` (trim fields) and `batch=N` (follow up to 8 to 24 pages server-side per request).
2. direct (always fails on CORS, harmless)
3. **allorigins.win** (public proxy)
4. **codetabs.com** (public proxy)
5. allorigins `/get`
6. **corsproxy.io** (public proxy)

A route that fails 3 times is skipped for the visit. Two full laps with a 1.5 s pause, then it gives up with `e.net`.

### 3.5 Caching and memory (three layers)

| Layer | Where | What's stored | How long |
|---|---|---|---|
| Relay cache | Cloudflare edge | Raw Substack API answers | 15 min |
| Device cache `mmWrapped.v2` | Visitor's `localStorage` | Profile + every note's text (≤500 chars) | 1 hour (one handle at a time) |
| **Yearbook Memory** | Cloudflare KV (yours) | Profile + every note's text (≤500 chars), gzipped | **24 hours, shared with anyone** |
| Trip memory (`keep=1`) | Cloudflare KV `TRIPS` (yours) | Slimmed feed pages incl. note text (≤600 chars) | 1 week. Used by Senior Page and Time Travel Machine, **not** by Constellation |

Yearbook Memory checks with Substack that the handle and notes are real before saving, and `?fresh=1` skips it. It is a clever speed-up, but it means **the page's promise "nothing is saved" is not literally true.**

### 3.6 Word extraction and counting (`wrapped-readings.js` → `analyse`)

- Lowercases, removes URLs, `@mentions` and `#tags`.
- Words = Unicode letters plus apostrophes, 3+ characters (`/[\p{L}][\p{L}'’]{2,}/gu`), curly apostrophes straightened, trailing `'s` removed.
- Drops words **shorter than 4 letters** and a ~200-word stop list (includes `love`, `year`, `notes`, `substack`, `thanks`, `today`...).
- **Counts "notes containing the word," not total uses.** A word written 5 times in one note counts once. The UI says "in N notes," which is accurate.
- Keeps words appearing in **2+ notes**, sorts by count, keeps the **top 30**.
- No stemming: `star` and `stars` are separate. Ties keep insertion order, which is deterministic for the same data.
- The same function also scores TOPICS and SYMBOLS for other readings (crystal oracle etc.), unused by Constellation.

### 3.7 How the constellation is drawn (`constellation` + `skyLayout`)

- Takes the top 34 words on desktop, 20 on phones (width < 600).
- Seeded random generator from `handle + "sky"`, so **the same person always gets the same sky**.
- Star radius 3 to 12 and label size 13 to 28 scale linearly between the smallest and largest count.
- Places big words near the center first, up to 400 tries each, rejecting overlaps; **a word that can't fit is silently dropped**.
- Lines join each star to its nearest earlier star (if within 260 px).
- Output is an **inline SVG** (`viewBox` 900×600, phone 420×700) with dust, lines, halos, cores, labels and a `<title>` tooltip per star. `role="img"` with a general `aria-label`.
- Below it: "Your top words" (5 chips), Copy link, Map another sky, links to Signatures and Senior Page.
- Reduced motion: `@media (prefers-reduced-motion:reduce){*{animation:none!important}}` is honored.

### 3.8 Export (`saveSky`)

- Draws a fresh **1080×1350 PNG on a canvas** (Instagram portrait). Uses the same seeded layout at 1.7× scale, top 24 words, top-5 row, a summary sentence, `@handle`, and the footer "magickmica.github.io/constellation ✦ Magick Mica TV."
- Waits for web fonts, then `savePNG`: phones get the native share sheet, computers get a download named `my-sky-{year}-{handle}.png`.
- The PNG is **redrawn, not a snapshot**, so it can differ slightly from the on-screen SVG (different word count and scale).
- No SVG download. The share link is `?u=handle`, which re-fetches rather than encoding results.

### 3.9 Limitations, errors and rate limits

- **Undocumented API.** Endpoints, field names and cursor behavior can change without notice. The code already contains workarounds for Substack quirks (e.g. HTTP 400 on some archive page sizes).
- **Bot friction.** The relay sends a browser-like User-Agent and Referer because "Substack turns away obvious bots." That works today but is fragile and is the sort of thing a platform can block.
- **Cloudflare free plan:** 100,000 relay requests/day, 50 subrequests per call (why batches cap at 24), KV 1,000 writes/day (≈500 saved years).
- **Timeouts:** 12 s per request. Partial years are possible (`partial: true`) but **Constellation doesn't tell the visitor** when it got a partial year.
- **Errors shown:** "Couldn't find…" (404), "The signal is fuzzy…" (no route answered, with relay details), and a generic "send Magick Mica a screenshot" message. No cancel button. The meter and status are `aria-live`.
- **Fewer than 3 qualifying words** → "Not enough words in the sky yet."
- **Single-year window.** It reads only this calendar year (or `?year=`), not "all notes."
- **No text alternative list** beyond the top 5 chips; the full word list isn't exposed.
- `localStorage` holds one handle at a time; a second handle evicts the first.

### 3.10 Related tools

- **Senior Page (`senior.html`)**: uses the same engine unchanged, but wraps `window.fetch` to ask the relay for 24-page batches through the shared trip memory. Also uses Yearbook Memory.
- **Yearbook Signatures (`signatures.html`)**: its **own copy** of the relay ladder and `cleanHandle` (deliberately, to avoid touching the engine). Reads the full un-slimmed feed for restacks, quotes and @tags. Uses Yearbook Memory under `sign:` keys.
- **Sky Map (`explore/sky.html`)**: a different thing entirely. It draws **your own** notes from pre-built static data (`explore/notes-data.js`, generated from `_data/`) on a pannable, zoomable canvas, styled with `archive.css` + `explore.css`. No live fetching. Great model for the Wonder Machine look and accessibility (focus rings, AA contrast tokens, tap sizes).
- **Time Travel Machine (`time-machine.html`)**: uses `MMWrapped.travel`, the relay's `keep=1` week-long shared page memory.

## 4. Reusable code and components

| Piece | Where | Reuse plan |
|---|---|---|
| Handle normalization | `wrapped-data.js` `cleanHandle` (private) | Copy into a small shared module, extend for profile-id links and clearer errors |
| Profile + notes fetching | `MMWrapped.load(input, {notesOnly:true})` | **Reuse as is** by loading `/wrapped-data.js?v=4` from Word Galaxy. Zero edits to the engine |
| Live loader UI | `MMWrapped.loader` + `.ld-*` in `wrapped-readings.css` | Optional reuse; Word Galaxy will want its own themed loader |
| Error shape | `e.notFound`, `e.net`, `relayReport()` | Reuse, map to friendlier Wonder Machine states |
| Word analysis | `wrapped-readings.js` `analyse` (private, exposes only top 30) | **Port, don't call.** Too narrow (top 30, notes-count only). Write `text-analysis.js` that reproduces Constellation's rules exactly as "classic mode" and adds raw counts, totals and a full list |
| Seeded layout | `hash`, `rng`, `skyLayout` | Port the seeded RNG (keeps "same person, same galaxy"); new galaxy layout |
| PNG save / share sheet | `savePNG`, `fontsReady`, `fit` | Port into a shared `export.js` |
| Palette and tokens | `archive.css` `:root` (`--ar-*`) | Seed `wonder-machine/shared/tokens.css` from it (copy values, don't import the whole archive system) |
| Navigation | `mm-nav.js` + `_data/sitemap_nav.json` | Reuse unchanged; one JSON line adds the Wonder Machine to the menu |
| 404 rescue | `404.html` | Works automatically for new routes |
| Cloudflare relay + memory | `tools/wrapped-proxy`, `tools/yearbook-memory` | Work from `/wonder-machine/...` with no change (same origin) |

`wrapped-readings.js` also hard-codes relative links (`explore/sky.html`, `academy/crystal-scholar.svg`) that would break if its render functions ran from a nested folder. That's another reason to port the pieces rather than call `MMReadings.render` from Word Galaxy.

## 5. Data-source limitations and risks

| # | Risk | Severity | Recommendation |
|---|---|---|---|
| R1 | Substack's `/api/v1/` endpoints are **undocumented and unofficial**; they can change or block at any time | High (whole Notes Galaxy depends on it) | Keep it isolated in one `notes-source.js` so a break is fixed in one place. Always offer "paste your notes" as a fallback in Word Galaxy. Never describe it as official or complete |
| R2 | **Public CORS proxy fallback** (allorigins, codetabs, corsproxy.io) sends visitors' requests through unknown third parties. The spec forbids this | Medium | Word Galaxy should use **only your relay**. Because the ladder lives inside `wrapped-data.js`, the cleanest way is a small Word Galaxy source module that calls your relay directly (reusing the same request shapes), leaving the engine alone. Optionally later, remove proxies from the engine too (your call; it would affect Senior, Wrapped, etc.) |
| R3 | **"Nothing is saved" vs Yearbook Memory** (notes text kept 24 h in Cloudflare KV, readable by anyone who enters that handle) plus 1 h localStorage | Medium (trust and privacy copy) | For Word Galaxy, decide: (a) don't use Yearbook Memory, or (b) use it and say so plainly. Separately, consider rewording Constellation's line (needs your OK since it edits an existing page) |
| R4 | Relay spoofs a browser User-Agent to avoid bot blocks | Medium | Keep as is for now; note it in `DATA_SOURCES.md`. If Substack objects or blocks, Word Galaxy falls back to paste mode |
| R5 | Free-plan Cloudflare limits (100k requests, 1k KV writes/day) | Low to medium (a viral moment could hit them) | Relay already caches 15 min; show a friendly "the sky is busy" state; consider a paid tier only if it actually happens |
| R6 | Partial years aren't disclosed in Constellation | Low | Word Galaxy shows "read N notes back to {date}" and flags partial data |
| R7 | Search-index workflow auto-indexes every new `.html`, and commits to `index.html` | Low | Add `wonder-machine/` placeholders to `SKIP_DIRS` or keep placeholders out of HTML until live |
| R8 | Hand-added homepage cards aren't in `build_index.py` | Low | Add the Wonder Machine card in a way the generator knows about, or document it in `UPDATE.md` |
| R9 | Articles (Edition 2): RSS is roughly the latest 20 posts, paid posts truncated, and **reading `*.substack.com/feed` from the browser also hits CORS**, so it would need your relay to allow `/feed` | Planning | Paste and Substack export (zip, read locally) first; RSS later and only through your relay |
| R10 | Custom-domain newsletters and profile-id links aren't recognized | Low | Improve handle parsing in Word Galaxy only |

## 6. Recommended Wonder Machine architecture

**One repo, one origin, one folder.** Put everything under `magickmica.github.io/wonder-machine/`.

Why not a separate repo or domain (yet):
- Both Cloudflare Workers only answer `https://magickmica.github.io`. A new domain would need Worker edits and redeploys.
- `mm-nav.js`, fonts, 404 rescue, search and analytics habits all come along for free.
- A "standalone destination" is still achieved: `/wonder-machine/` is its own home with its own look, and every project has a shareable direct link. A vanity domain can point there later if you want one.

**Building blocks (plain HTML/CSS/JS, no framework, no build step):**

1. **Wonder Machine home** `wonder-machine/index.html`: the lab portal. Reads the registry and draws project cards grouped by category, with status badges (planned / in development / beta / live).
2. **Project registry** `wonder-machine/shared/registry.js`: one array of `{id, slug, name, tagline, category, route, status, image, listed}`. The home page, and later the main-site card, read it. Adding a project = one entry.
3. **Shared design system** `wonder-machine/shared/tokens.css` + `components.css`: palette seeded from `archive.css`, plus Wonder Machine extras (holographic gradient, CRT scanline overlay, glass panels, glow, focus rings, reduced-motion rules). Components: lab header/footer, card, button, input "dial," tabs, tooltip, modal, loader, error panel, privacy note, export bar. Classes prefixed `.wm-` so nothing collides with `.ar-`, `.mm-`, `.rd-`.
4. **Shared utilities** (small ES modules, each tested): `handle.js` (normalize/validate), `text-analysis.js` (tokenize, stop words, counts), `fetch-guard.js` (timeout, bounded retry with backoff, cancel via `AbortController`), `export.js` (PNG at 2× or 3×, SVG, share sheet), `share.js` (safe result links), `seeded-random.js`.
5. **Independent projects** `wonder-machine/{slug}/index.html`: each loads only the shared pieces it needs plus its own files. Projects never import each other.
6. **Failure isolation:** the home page shows a card even if a project's image fails; each project catches its own errors and shows a Wonder Machine error panel with Retry. Nothing a project does can break the home page or other projects, because they're separate pages.
7. **Entry points from the main site** (Phase 3, with your OK): one line in `_data/sitemap_nav.json` (menu), a homepage card, and a "Try the new My Word Galaxy" link on `constellation.html`'s results (optional, edits an existing page).

**Routing:** folder + `index.html` per project (the pattern `academy/`, `explore/` already use). GitHub Pages serves `/wonder-machine/word-galaxy/` directly, so refreshes and shared links always work. No client-side router needed.

**Modules vs classic scripts:** use `<script type="module">` for new Wonder Machine code (clean imports, all target browsers support it). The existing engine is a classic script and is loaded with a normal `<script src="/wrapped-data.js?v=4">` tag.

## 7. Proposed file and route structure

```
/                                   (unchanged)
  constellation.html                ← untouched, keeps working
  signatures.html · senior.html · explore/sky.html   ← untouched
  wrapped-data.js · wrapped-readings.js              ← untouched, Word Galaxy loads wrapped-data.js read-only

  wonder-machine/
    index.html                      → /wonder-machine/
    word-galaxy/
      index.html                    → /wonder-machine/word-galaxy/
      app.js                        (screens, state, wiring)
      notes-source.js               (profile + notes via your relay only)
      galaxy.js                     (layout + SVG render)
      galaxy.css
    shared/
      tokens.css · components.css
      registry.js
      handle.js · text-analysis.js · fetch-guard.js
      export.js · share.js · seeded-random.js
      stopwords.js
    assets/                         (shared lab art, og images)
    docs/
      WONDER_MACHINE_MASTER_SPEC.md
      WONDER_MACHINE_AUDIT.md
      DATA_SOURCES.md · CHANGELOG.md · PROJECT_ROADMAP.md · README.md
    tests/
      index.html                    (open in a browser: runs utility tests, no install)
```

Future projects drop in as siblings: `wonder-machine/vocabulary-garden/`, `wonder-machine/our-constellation/`, etc. Planned projects live only in the registry (no empty pages) until they're built.

**Alternative if you'd rather keep docs out of the public site:** put `docs/` at the repo root inside a folder named `_wonder-docs/` (Jekyll won't publish underscore folders). Small decision, listed in section 10.

## 8. Phase-by-phase implementation plan

Each phase ends with a pull request you review; nothing merges (goes live) without your approval.

**Phase 1: Shared foundation** (about 1 to 2 sessions)
- Create `wonder-machine/` home, tokens, components, registry, utilities, docs, and browser test page.
- Home shows My Word Galaxy as "in development" and a handful of planned projects.
- Keep it unlinked from the main site (reachable only by direct URL) and excluded from search until launch.
- **Gate:** you view it on phone and desktop; existing pages verified unchanged (diff touches only `wonder-machine/` plus an optional search-skip line).

**Phase 2: My Word Galaxy, Notes Edition** (about 2 to 3 sessions)
- `notes-source.js`: same endpoints and paging as the engine, relay only, timeouts, cancel, partial-data reporting. (Or, if you prefer zero duplication, call `MMWrapped.load` and accept the proxy fallback; see decisions.)
- `text-analysis.js`: "classic" mode that matches Constellation exactly (verified by test), plus raw word counts, totals, unique words, full inspectable list.
- Galaxy render: SVG spiral/cluster galaxy, labels with collision avoidance, keyboard-focusable stars with details, text list alternative, reduced motion.
- Customize panel: top 20/40/60, show common words, palette.
- Export: PNG (snapshot of the same SVG, so it matches), SVG download, share link `?u=handle`.
- Paste-your-notes fallback when the source is unavailable.
- **Gate:** run 5 to 10 real handles side by side with Constellation; counts match classic mode; all error states seen.

**Phase 3: Stabilize and launch**
- Edge cases, slow/failed source simulation, keyboard and screen-reader pass, export on iPhone/Android/desktop.
- Add menu entry (`_data/sitemap_nav.json`), homepage card, `sitemap.xml` entries, og image.
- **Gate:** you approve public launch.

**Phase 4: Articles Galaxy prototype**: paste text first, then Substack export zip read locally (JSZip or the browser's own `DecompressionStream`), RSS last and only through your relay.

**Phase 5: Complete Universe**: overlay Notes and Articles galaxies, shared vs unique words, labeled coverage.

**Phase 6+: one mini-project at a time** using the registry and shared kit.

## 9. Testing recommendations

- **Utility tests in the browser** (`wonder-machine/tests/index.html`): handle parsing (20+ input shapes), tokenizer (apostrophes, hyphens, emoji, URLs, mentions, non-English letters), stop words, counting, determinism (same input → same output), and a **parity test** that classic mode reproduces `analyse()` top-30 on fixture notes.
- **Fixture data:** a saved, anonymized notes JSON (your own notes from `_data/`) so tests don't need Substack.
- **Failure drills:** a `?simulate=slow|404|offline|partial|ratelimit` switch in Word Galaxy (dev only) to see every state without waiting for real failures.
- **Visual checks:** small phone (360 px), large phone, tablet, desktop, landscape. Export PNG on iOS Safari (share sheet), Android Chrome, desktop Chrome/Safari/Firefox.
- **Accessibility:** keyboard-only run, visible focus, contrast using the archive tokens' AA values, VoiceOver/TalkBack quick pass, reduced motion on.
- **Regression:** before each merge, confirm the diff contains no changes to existing pages; open `constellation.html`, `senior.html`, `signatures.html`, `explore/sky.html` and the homepage after deploy.
- **Optional automation later:** a tiny GitHub Action that runs the utility tests headlessly (Playwright) on pull requests touching `wonder-machine/`. Free on public repos.

## 10. Decisions requiring your approval

1. **Location:** `magickmica.github.io/wonder-machine/` in this repo (recommended), or a separate repo/domain (needs Worker changes).
2. **Public CORS proxies in Word Galaxy:** use your relay only, with a "paste your notes" fallback (recommended), or keep the existing engine's proxy fallback for maximum reach.
3. **Engine reuse style:** Word Galaxy gets its own small relay-only `notes-source.js` that mirrors the engine's requests (recommended, needed for #2), or calls `MMWrapped.load` directly (zero duplication, inherits the proxies and caches).
4. **Yearbook Memory for Word Galaxy:** don't use it and keep "your source text is not saved" literally true (recommended), or use it for speed and disclose it ("results are remembered for 24 hours to load faster").
5. **Constellation's privacy line:** leave it, or let me reword it to match what actually happens (a one-line edit to an existing page, only with your OK).
6. **Data window:** Word Galaxy reads this calendar year like Constellation (recommended for launch), or offers "last 12 months / all time" (slower, more relay load).
7. **Counting:** show both "used N times" and "in N notes," with the galaxy sized by notes-count to match Constellation (recommended), or size by raw uses.
8. **Docs location:** `wonder-machine/docs/` (public, simple) or a non-published `_wonder-docs/` folder.
9. **Launch visibility in Phase 1:** keep the Wonder Machine unlinked and out of search until Phase 3 (recommended), or show it as "coming soon" on the site now.
10. **How work lands:** each phase as a pull request you merge yourself (recommended), versus direct uploads.

---

*Prepared for Mica · Phase 0 complete · Waiting for approval before Phase 1.*

# The Wonder Machine · Developer README

> Strange little machines for extraordinary imaginations.

This folder (`_wonder-docs/`) holds the Wonder Machine's working documents. GitHub Pages runs Jekyll on this site, and Jekyll never publishes folders whose names start with `_`, so nothing here appears on `magickmica.github.io`.

**Important:** the repository itself is **public** on GitHub. Anyone browsing `github.com/magickmica/magickmica.github.io` can read these files. Keep secrets, private notes and anything you wouldn't want seen out of this folder.

## Where things live

```
wonder-machine/                 → https://magickmica.github.io/wonder-machine/
  index.html, home.css, home.js   the lab portal (cards drawn from the registry)
  shared/
    tokens.css                    colors, type, spacing, glow (all --wm-*)
    components.css                header, footer, panels, CRT screen, buttons, inputs,
                                  status labels, cards, loading, error, privacy, export
    registry.js                   the one list of projects
    handle.js                     Substack handle / link parsing (no fetching)
    stopwords.js                  common-word lists + makeStopSet()
    text-analysis.js              tokenize, countWords, topWords
    seeded-random.js              repeatable randomness for artwork
    fetch-guard.js                timeouts, bounded retries, cancel, approved-source list
    export.js                     SVG/PNG export and save/share
    share.js                      settings-only share links, copy to clipboard
  tests/index.html                open in a browser to run every toolkit test
  tests/components.html           every shared style on one page
_wonder-docs/                   these documents (not published)
```

## Run it on your computer

ES modules need a web server (opening the file directly won't work):

```bash
cd magickmica.github.io
python3 -m http.server 8000
# then open http://localhost:8000/wonder-machine/
# and the tests at http://localhost:8000/wonder-machine/tests/
```

Port 8000 matters: the Cloudflare relay only answers `magickmica.github.io` and `localhost:8000`.

## Deploying

Merging to `main` publishes to the live site within a minute or two. Every phase lands as a pull request that Mica reviews and merges. Never push straight to `main`.

## How to add a new mini-project

1. **Brief first.** Write a one-page brief (inputs, outputs, data source, privacy note) and add it to `PROJECT_ROADMAP.md`.
2. **Registry entry.** Add (or update) the project in `wonder-machine/shared/registry.js` with `status: 'in-development'` and `route: null`. Run the tests: the registry validator catches mistakes.
3. **Make the folder.** `wonder-machine/<slug>/index.html` (slug = the registry slug). Copy the `<head>` from `wonder-machine/index.html`: fonts, `../shared/tokens.css`, `../shared/components.css`, `<meta name="robots" content="noindex, nofollow">` until launch, and `<script src="../../mm-nav.js?v=3" defer></script>` before `</body>`.
4. **Wrap the page** in `<body class="wm-body">` and give the project its own accent by re-pointing tokens on a wrapper, e.g. `.wm-project-garden{--wm-accent:#8ff5c8}`.
5. **Import only what you need** from `../shared/` (`import { countWords } from '../shared/text-analysis.js'`). Projects never import from each other.
6. **Data rules.** Read `DATA_SOURCES.md` before adding any network request. Use `guardedFetch` with `allowedOrigins`.
7. **Every state.** Show loading (`.wm-loading`), errors (`.wm-error` with Retry), empty results, and a privacy note (`.wm-privacy`) if the project accepts personal content.
8. **Test.** Add tests for any new shared behavior to `tests/tests.js`; check phone and desktop; keyboard only; reduced motion.
9. **Launch** (with Mica's OK): set `route: '/wonder-machine/<slug>/'` and `status: 'beta'` or `'live'`, remove the `noindex` tag, update `CHANGELOG.md`.

## Design rules (short version)

- 1999 meets 3000 AD: glass, crystal light, gentle CRT texture, deep midnight backgrounds.
- No occult symbols or sigils, no fake interface text, no generic dashboard look.
- All classes start with `.wm-`; all tokens with `--wm-`.
- Status is always written in words, never shown by color alone.
- Motion is slow and optional: everything stops under `prefers-reduced-motion`.

## Guardrails

Do not edit `constellation.html`, `wrapped-data.js`, `wrapped-readings.js`, `senior.html`, `signatures.html`, `explore/sky.html` or the Cloudflare Workers in `tools/`. Do not add frameworks, bundlers, analytics, tracking, paid services or API keys.

See also: `WONDER_MACHINE_MASTER_SPEC.md` (the brief), `WONDER_MACHINE_AUDIT.md` (Phase 0 findings), `DATA_SOURCES.md`, `PROJECT_ROADMAP.md`, `CHANGELOG.md`.

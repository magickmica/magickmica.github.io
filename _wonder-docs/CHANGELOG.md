# The Wonder Machine · Changelog

## Phase 1: Shared foundation (13 Dec 2026, branch `wonder-machine/phase-1-foundation`, not merged)

**Added**
- `wonder-machine/index.html`, `home.css`, `home.js`: the lab portal. Hero, live counts from the registry, My Word Galaxy featured as In Development, six wings, six planned machines as cards only (no links), a short "how the machines treat you" panel. `noindex` until launch.
- `wonder-machine/shared/tokens.css`, `components.css`: the `.wm-` design system seeded from the site's brand palette.
- `wonder-machine/shared/registry.js`: project registry with a validator.
- `wonder-machine/shared/handle.js`, `stopwords.js`, `text-analysis.js`, `seeded-random.js`, `fetch-guard.js`, `export.js`, `share.js`.
- `wonder-machine/tests/index.html`, `tests.js`: browser test page (93 tests, all passing in Chrome).
- `wonder-machine/tests/components.html`: a component sheet showing every shared style, for building new machines. `noindex`.
- `_wonder-docs/`: README, DATA_SOURCES, PROJECT_ROADMAP, CHANGELOG, plus copies of the master spec and Phase 0 audit.

**Changed**
- Nothing outside `wonder-machine/` and `_wonder-docs/`.

**Search**
- No change to the search tooling was needed: `tools/build_search.py` already skips pages with `<meta name="robots" content="noindex">`, which every Wonder Machine page has. Running it on this branch leaves `search-index.json` unchanged.

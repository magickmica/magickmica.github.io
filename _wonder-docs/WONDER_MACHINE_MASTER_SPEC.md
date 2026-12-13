# THE WONDER MACHINE

## Magick Mica TV --- Master Lab & Claude Code Handoff

**Project status:** Master specification\
**Owner / creative direction:** Magick Mica TV\
**Architecture decision:** Both --- a standalone destination and an
integrated entry point from the existing Magick Mica website\
**Development strategy:** Phased --- shared foundation first, then one
mini-project at a time\
**First flagship:** My Word Galaxy\
**Word Galaxy launch scope:** Notes Edition first; Articles Edition and
Complete Universe are later phases

------------------------------------------------------------------------

# 1. Mission

Build **The Wonder Machine**, a growing collection of independent,
shareable, interactive experiences from Magick Mica TV.

The Wonder Machine is not one enormous application with every feature
tangled together. It is a small creative platform: a shared foundation
and design system, a project directory, reusable data and export
utilities, and independently developed mini-projects.

The first flagship is **My Word Galaxy**, an evolution of the existing
My Word Constellation experience.

The platform should make visitors feel that they have discovered a
magical retro-futuristic computer laboratory: curious, personal,
playful, visually extraordinary, and easy to use.

**Brand line:**\
*Strange little machines for extraordinary imaginations.*

**Core promise:**\
Every mini-project turns something personal --- words, writing,
interests, memories, or connections --- into an unexpected visual or
interactive artifact people will want to explore and share.

------------------------------------------------------------------------

# 2. Non-negotiable instructions for Claude

Before changing code:

1.  Inspect the existing repository, site structure, deployment
    workflow, current styles, and the complete source of
    `constellation.html`.
2.  Identify the existing Word Constellation data-fetching and analysis
    logic. Trace how it works before modifying anything.
3.  Inspect related existing mini-tools (including Yearbook Signatures,
    Senior Page, and Sky Map) for reusable patterns.
4.  Report the current stack, file structure, deployment process,
    dependencies, and any technical risks.
5.  Preserve all existing working pages and URLs. Do not overwrite,
    rename, or redesign existing tools without approval.
6.  Do not replace the working Constellation implementation with a
    speculative rewrite. Extract and reuse proven logic where safe.
7.  Do not start building every mini-project at once. Complete and test
    each phase before proceeding.
8.  Avoid introducing a backend, database, framework migration, paid
    service, API key, or new hosting dependency unless the existing
    architecture genuinely requires it. Explain the trade-off and ask
    before adopting a costly or irreversible dependency.
9.  Keep the platform usable on the existing GitHub Pages/static-hosting
    setup if technically feasible.
10. Maintain a clear changelog and update the project documentation as
    each phase is completed.

**First deliverable from Claude:** a repository audit and proposed
implementation plan. Do not begin destructive refactoring during the
audit.

------------------------------------------------------------------------

# 3. Existing project to preserve

Live reference:

https://magickmica.github.io/constellation.html

Current public-facing experience:

-   Title: **My Word Constellation 2026**
-   User enters a Substack handle or profile link.
-   The experience maps words from the user's public Notes into a
    constellation.
-   Brighter stars represent words used more often.
-   The current page explains that public Notes are read in the browser
    and nothing is saved.
-   It warns that busy accounts may take a minute.
-   It links to Yearbook Signatures, Senior Page, and Sky Map.

Treat this as the working flagship prototype and a source of product
behavior. Preserve its strengths: very low friction, a simple input, a
magical result, and an easy-to-understand explanation.

Do not claim that a data source is official, complete, permanent, or
unlimited unless verified. Document the current implementation's actual
data source, limitations, and failure modes.

------------------------------------------------------------------------

# 4. Product and site architecture

## 4.1 Both standalone and integrated

The Wonder Machine must work in two ways:

**A. Standalone destination** - A dedicated Wonder Machine
home/portal. - Each mini-project has its own stable route. - Visitors
can share a direct link to a particular mini-project. - The portal
introduces the collection and organizes projects by category.

**B. Integrated with Magick Mica TV** - Add a clear Wonder Machine entry
point from the existing Magick Mica website. - Add a featured project
card or section that links to the Wonder Machine. - Existing site
navigation and pages must remain intact. - Mini-projects should be
linkable from relevant existing pages or Labs.

Prefer one canonical implementation per mini-project. The main website
should link to it rather than maintain a duplicate copy. If an embedded
presentation is later useful, consider a responsive iframe only after
testing accessibility, sizing, routing, and mobile behavior.

Do not assume a new domain or subdomain is required. First inspect the
current hosting and repository. Recommend the simplest reliable URL
structure that supports direct links and GitHub Pages.

## 4.2 Suggested route structure

Adapt to the existing repository conventions; these are proposed routes,
not permission to break existing URLs.

-   `/wonder-machine/` --- collection home
-   `/wonder-machine/word-galaxy/` --- My Word Galaxy
-   `/wonder-machine/vocabulary-garden/` --- future project
-   `/wonder-machine/our-constellation/` --- future project
-   `/wonder-machine/internet-dna/` --- future project
-   `/wonder-machine/substack-oracle/` --- future project
-   `/wonder-machine/creator-card/` --- future project

If the current static hosting setup makes nested routes fragile, use
standalone HTML entry points or another GitHub Pages-compatible pattern.
Direct links must work after refresh, not only after navigating from the
home page.

------------------------------------------------------------------------

# 5. Brand and visual direction

## 5.1 Overall aesthetic

**1999 meets 3000 AD.** A magical computer laboratory operated by an
eccentric cosmic civilization.

The interface should feel like Magick Mica TV, not a generic SaaS
dashboard.

Visual vocabulary: - Holographic, iridescent, crystalline,
stained-glass, neon, and pearlescent materials. - Retro-futuristic
computer interfaces, CRT-inspired details, early-internet dreamcore,
cosmic surrealism, and pixel-fractal light. - Deep midnight backgrounds
with luminous lavender, violet, cyan, pink, and carefully controlled
rainbow accents. - Subtle chrome, glass, glow, grain, scanlines, and
soft atmospheric bloom. - Distinct art direction for each mini-project
while retaining a recognizable shared family identity.

Suggested brand palette: - Cosmic near-black: `#040509` - Midnight
indigo: `#131C3F` - Deep violet-blue: `#2F2F70` - Synthwave purple:
`#5146A2` - Holographic lavender: `#9667BA` - Iridescent mist: `#D5C2DC`

Use these as starting tokens, not a rigid requirement for every screen.
Each project may introduce a controlled accent palette.

## 5.2 Design constraints

-   No occult symbols, sigils, or decorative geometric mysticism.
-   Prefer light, texture, atmosphere, and material effects.
-   Avoid random text, fake labels, illegible interface decoration, and
    unnecessary logos.
-   No watermarks or signatures in generated visual assets unless
    explicitly requested.
-   Keep interfaces readable, accessible, and uncluttered.
-   Motion should be restrained: slow parallax, gentle star shimmer,
    soft glow, and subtle transitions. Avoid constant rapid movement.
-   Provide reduced-motion behavior.
-   Never sacrifice legibility for visual effects.

## 5.3 Shared design system

Create reusable tokens and components for: - Color, typography, spacing,
radii, shadows, glow, and borders. - Header, footer, navigation, cards,
buttons, form controls, tabs, tooltips, modals, loading states, and
error states. - Intro/landing panel, input panel, results panel, export
controls, and share controls. - Responsive behavior and accessible focus
states.

The shared system should make future projects faster to build without
making every project look identical.

------------------------------------------------------------------------

# 6. Shared platform foundation

Build the foundation once. Keep it lightweight and compatible with the
current repository unless the audit justifies a change.

## 6.1 Project registry

Maintain a central registry/configuration for mini-projects. Each entry
should include: - Stable project ID and slug. - Display name and short
description. - Category. - Route or entry point. - Status: planned, in
development, beta, or live. - Featured image/visual asset reference. -
Whether it is available from the public directory.

The registry should drive the Wonder Machine home page so adding a
project does not require hand-editing multiple unrelated navigation
lists.

## 6.2 Shared utilities

Create reusable utilities only where they are genuinely shared: - Input
validation and normalization. - URL and handle parsing. - Text
normalization and tokenization. - Word-frequency analysis. - Stop-word
configuration. - Theme/cluster support where justified. - Safe text
rendering and HTML sanitization when rendering imported content. -
Loading, retry, timeout, and error handling. - Export helpers. -
Share-link helpers. - Accessible download controls.

Do not create an oversized abstraction layer before a second project
needs it. Prefer small, tested modules.

## 6.3 Data and privacy principles

-   Data minimization: request and process only what the experience
    needs.
-   No account passwords, private tokens, subscriber lists, or private
    account data.
-   No hidden collection of user-entered handles or pasted writing.
-   Do not persist source text or personal analysis by default.
-   If local preferences are saved, explain what is saved and provide a
    clear reset option.
-   Do not send user content to third-party AI services unless a future
    feature explicitly requires it, the user is informed, and the owner
    approves the integration.
-   Do not infer sensitive personal attributes from writing.
-   Clearly distinguish playful creative interpretations from factual
    analytics.
-   Provide a short privacy note on every project that accepts personal
    content.

## 6.4 Performance and reliability

-   Lazy-load project-specific code and heavy visual assets.
-   Keep the first screen fast.
-   Cache only when justified, with a clear expiration and privacy
    rationale.
-   Avoid repeated requests for the same source during one session.
-   Handle rate limits politely; use bounded retries and backoff.
-   Do not use a public CORS proxy as a hidden production dependency.
-   Show meaningful progress for long-running analysis.
-   Offer cancel/retry where practical.
-   Ensure one project's failure cannot take down the directory or
    another project.

## 6.5 Export engine

Build a shared export layer, then test it first with My Word Galaxy.

Initial export targets: - High-resolution PNG. - SVG where the artwork
is naturally vector-based. - A shareable result URL that contains only
safe configuration or generated output data, never private source text
by default. - Print-friendly layout where appropriate.

Requirements: - Export should match the visible result as closely as
possible. - Use appropriate pixel density for print-quality PNG. -
Include a clear download state and useful error handling. - Keep export
controls outside the artwork when necessary. - Provide a simple
attribution line such as "Made with Magick Mica TV" where appropriate,
but do not obstruct the artwork. - Test exports on mobile and desktop. -
Never promise an export format until it has been tested.

------------------------------------------------------------------------

# 7. Flagship project specification: My Word Galaxy

## 7.1 Product identity

**Name:** My Word Galaxy\
**Tagline:** Your words. Your universe. Written in the stars.\
**Byline:** A Magick Mica TV Wonder Machine.

My Word Galaxy evolves the existing Word Constellation into a richer
visual experience. It should preserve the low-friction handle input and
the delight of seeing familiar words transformed into a personal cosmic
artwork.

## 7.2 Phased editions

The product has three planned editions, but they must not all be built
in the first release.

### Edition 1 --- Notes Galaxy (first release)

-   User enters a Substack handle or supported public profile URL.
-   Reuse the verified existing public-Notes retrieval logic after
    auditing it.
-   Analyze the content actually retrieved.
-   Display a beautiful galaxy where word frequency influences star
    size, brightness, or prominence.
-   Provide a clear explanation of the data window and limitations.
-   Show a useful loading/progress state.
-   Provide graceful empty, invalid-input, unavailable-source,
    rate-limited, and partial-data states.
-   Allow the user to generate another galaxy without refreshing the
    whole site.

### Edition 2 --- Articles Galaxy (later add-on)

This is a separate mode, not a requirement for the first launch.

Preferred input options, in order of reliability and user control: 1.
Paste article text. 2. Upload a user-provided text or document export of
their own writing, if the implementation can safely support it. 3.
Import a user-provided Substack publication export for their own
content, after inspecting the export format and handling it locally. 4.
Optionally use public RSS feed metadata or content only to the extent
permitted, available, and technically reliable; clearly disclose that
feeds may contain only a limited recent set and may truncate paid posts.

Important platform and content constraints: - Substack does not provide
a documented general-purpose public API for retrieving arbitrary full
article archives. - RSS feeds are limited snapshots, commonly around the
20 most recent items; paid posts may expose only a preview. - Do not
build the feature around undocumented internal endpoints, scraping,
access-control circumvention, or third-party CORS proxies. - Do not
attempt to retrieve paywalled text. - Do not imply that a handle alone
guarantees access to every article. - Do not bulk-copy or retain other
creators' article text. - If a URL is supplied, do not assume it grants
permission to fetch or analyze the full body. Offer paste/import as the
dependable path. - Explain source limits before analysis. - Process
imported text locally where feasible and discard it after the session
unless the user explicitly chooses an approved save/export feature.

The Articles Edition should analyze text the user has supplied or is
authorized to use. It may provide: - Signature vocabulary. - Recurring
themes. - Frequently used meaningful words. - Distinctive phrases only
if safely derived and not presented as a substitute for the original
article. - A separate Articles Galaxy visual. - A clear article count or
word count based on the material actually provided.

### Edition 3 --- Complete Universe (later add-on)

Combine the user's Notes analysis and supplied/authorized Articles
analysis: - Notes Galaxy. - Articles Galaxy. - Combined Master Galaxy. -
Shared vocabulary between Notes and Articles. - Words that appear
strongly in one source but not the other. - Side-by-side comparison.

Always label the source sets and their coverage. Do not compare
incomplete or mismatched data as if it were a complete account history.

## 7.3 Notes Galaxy user journey

1.  Landing screen explains the experience in one or two sentences.
2.  User enters a Substack handle or supported profile URL.
3.  Input is normalized and validated.
4.  User clicks **Map my galaxy ✦**.
5.  Show a delightful loading sequence with honest progress messaging.
6.  Retrieve only the supported public data used by the existing
    implementation.
7.  Analyze the returned text.
8.  Render the galaxy.
9.  Reveal a compact set of interesting findings.
10. Offer export and a way to start again.

Suggested microcopy: - Input prompt: "Whose universe are we
exploring?" - Placeholder: "yourhandle" - Primary button: "Map my galaxy
✦" - Loading: "Gathering your words across the cosmos..." - Slow
loading: "This universe is taking the scenic route." - Success: "Your
word universe has arrived." - Empty state: "We couldn't find enough
public writing to map this sky." - Privacy note: "Only supported public
content is analyzed. Your source text is not saved."

## 7.4 Analysis behavior

The analysis engine should: - Normalize case and whitespace. - Tokenize
reliably, including apostrophes and hyphenated terms where
appropriate. - Exclude configurable common stop words. - Avoid treating
punctuation or numbers as meaningful words unless deliberately
enabled. - Preserve meaningful phrases only as a separate optional
feature. - Count frequency accurately. - Keep a clear distinction
between raw frequency and displayed visual prominence. - Avoid claiming
statistical significance or psychological meaning. - Be deterministic
for the same input and settings.

Display: - Total words analyzed. - Number of unique meaningful words. -
Number of source items analyzed, if available. - The selected top
words. - A short methodology note.

Provide a way to inspect the word list so the galaxy is not a black box.

## 7.5 Galaxy visualization

The artwork is the star of the experience.

Visual direction: - Deep cosmic near-black or midnight-indigo field. -
Glowing stars in violet, lavender, cyan, pink, and restrained
pearlescent accents. - Word labels are legible and elegantly arranged. -
More frequent words become larger/brighter stars. - Related or
co-occurring words may form clusters if the analysis supports it. -
Subtle connecting light paths are allowed, but avoid decorative occult
geometry. - Gentle shimmer, glow, and restrained parallax. - Keep the
visualization visually balanced and responsive.

Functional requirements: - Avoid overlapping labels as much as
practical. - Provide a fallback list or table for screen readers and
users who prefer text. - Support keyboard access to interactive word
details. - Offer hover/tap details: word, frequency, and relative
prominence. - Do not encode meaning solely through color. - Include a
reduced-motion mode. - Keep rendering performant for large word sets by
limiting visible labels and using progressive detail.

Possible result details: - **Cosmic signature:** the highest-frequency
meaningful word. - **Unexpected star:** a less obvious high-ranking
word, selected transparently. - **Dominant themes:** descriptive
clusters only when supported by the analysis. - **Galaxy title:** a
playful generated title. Clearly label it as creative, not an objective
diagnosis.

## 7.6 User controls

Keep the first release simple. Consider: - Top 20 / 40 / 60 words. -
Show/hide common words. - Star density or visual style. - Color palette
selection. - Re-map button.

Do not overload the first screen with settings. Put optional controls
behind a "Customize your galaxy" panel.

## 7.7 Word Galaxy acceptance criteria

The first release is complete only when: - Existing Word Constellation
remains accessible and working. - The new Notes Galaxy can analyze a
valid supported handle. - Invalid handles produce a useful message. -
Empty or unavailable data produces a useful message. - Rate limits and
timeouts do not create an infinite spinner. - The displayed counts match
the analyzed dataset. - The same input and settings produce consistent
results. - Word labels remain readable on desktop and mobile. - The text
alternative exposes the same essential information. - Reduced-motion
preference is respected. - PNG export is tested and matches the visible
galaxy. - No source text is silently stored or transmitted to an
unapproved service. - The source and data-coverage limitations are
disclosed.

------------------------------------------------------------------------

# 8. Wonder Machine project roadmap

These are planned projects, not part of the first release. Each should
be developed as an independent mini-project using the shared foundation.

## Category A --- Word Worlds

1.  **My Word Galaxy** --- personal word-frequency universe.
2.  **My Vocabulary Garden** --- meaningful words become flowers and
    plants.
3.  **My Word Ocean** --- words become floating islands, pearls, and
    currents.
4.  **My Word Butterfly** --- vocabulary becomes a winged visual
    composition.
5.  **My Thought Library** --- recurring themes become shelves and rooms
    in a personal library.

## Category B --- Creator Machines

6.  **My Internet DNA** --- visual summary of public creative topics and
    writing patterns.
7.  **The Substack Oracle** --- playful creative archetype reading based
    on supplied/public writing.
8.  **My Creator Arcade Card** --- collectible creator identity card
    with playful, clearly fictional stats.
9.  **The Unofficial Internet Awards** --- humorous creator awards based
    on visible creative themes.
10. **My Brain in Pixels** --- writing-inspired retro digital landscape.

## Category C --- Social Magic

11. **Our Constellation** --- compare two people's supplied or supported
    public writing.
12. **Friendship Frequency** --- explore shared vocabulary and themes.
13. **Creative Compatibility** --- playful comparison of creative
    interests, not a claim about personal compatibility.
14. **The Quote Exchange** --- user-provided quotes or properly linked
    public excerpts arranged into a shared collection.
15. **The Comment Galaxy** --- only if a supported, permitted data
    source is identified; do not assume comment data is publicly
    retrievable.

## Category D --- Memory Machines

16. **Our Internet Yearbook** --- a year-in-review artifact.
17. **Digital Time Capsule** --- user-selected words, memories, images,
    or notes sealed into a downloadable artifact.
18. **My Creative Timeline** --- map a user's supplied milestones and
    projects.
19. **My Year in Words** --- a year-specific vocabulary retrospective.

## Category E --- Imagination Lab

20. **My Imagination Park** --- generate a fantasy amusement park from a
    short questionnaire.
21. **My Inner Universe** --- build a miniature world from chosen
    interests and moods.
22. **My Alternate Reality** --- create a playful parallel-universe
    interpretation of everyday life.
23. **Postcards From My Mind** --- imaginary destinations based on
    user-selected interests.
24. **My Personal Cathedral** --- turn selected words into
    stained-glass-inspired visual art.

## Category F --- Cosmic Arcade

25. **Cosmic Fortune Machine** --- randomized fortunes, creative
    prompts, and strange wisdom.
26. **The Wonder Spinner** --- playful idea and challenge generator.
27. **The Cosmic Question Machine** --- unexpected questions for
    journaling and conversation.
28. **The Imagination Slot Machine** --- combine random creative
    ingredients into prompts.

Prioritize projects based on shareability, technical feasibility, user
delight, and reuse of the shared foundation. Do not build the entire
roadmap before the flagship has been tested.

------------------------------------------------------------------------

# 9. Development phases and gates

## Phase 0 --- Repository audit

Tasks: - Inspect the full repository and live pages. - Identify the
current framework or static HTML conventions. - Inspect
`constellation.html` and related mini-tools. - Identify how GitHub Pages
is configured. - Document dependencies, assets, routes, and
deployment. - Identify the safest location for the Wonder Machine. -
Flag any data-fetching or platform-compliance concerns.

Deliverable: - `WONDER_MACHINE_AUDIT.md` - Proposed file structure. -
Phase plan with risks and questions.

**Gate:** Owner reviews the audit before structural changes.

## Phase 1 --- Shared foundation

Tasks: - Create the Wonder Machine directory/entry point. - Implement
shared visual tokens and components. - Create project registry. -
Establish route/link conventions. - Implement shared loading, error,
privacy, and accessibility patterns. - Set up a basic test/check
workflow. - Preserve all existing pages.

Deliverable: - Working Wonder Machine home page with clearly marked
planned projects. - Shared foundation documented.

**Gate:** Test on mobile and desktop; verify existing site links and
tools.

## Phase 2 --- My Word Galaxy: Notes Edition

Tasks: - Audit and reuse the existing Constellation data retrieval. -
Separate data retrieval from text analysis and visualization. -
Implement normalized handle input. - Implement analysis utilities and
transparent counts. - Build the galaxy visualization. - Add responsive
behavior, accessibility, reduced motion, and error states. - Add export.

Deliverable: - Working Notes Galaxy. - Existing Word Constellation still
works. - Test cases and methodology documentation.

**Gate:** Validate data accuracy, source limitations, privacy,
performance, and exports.

## Phase 3 --- Stabilize and launch

Tasks: - Test varied handles and edge cases. - Test slow and failed
source responses. - Test keyboard and screen-reader basics. - Test
direct URLs and GitHub Pages refresh behavior. - Test export on mobile
and desktop. - Add Wonder Machine link to the main Magick Mica
website. - Add project listing and launch copy.

Deliverable: - Publicly accessible Wonder Machine home and Notes
Galaxy. - Short owner-facing maintenance guide.

**Gate:** Owner approves public launch.

## Phase 4 --- Articles Edition discovery and prototype

Do not start by scraping article pages.

Tasks: - Design paste/import experience. - Inspect a sample
user-provided article export and determine supported formats. - Define
local parsing and text extraction. - Handle HTML safely; sanitize any
HTML that must be rendered. - Respect paywalls and source permissions. -
Test large inputs and provide size limits. - Keep article content local
and ephemeral by default.

Deliverable: - A separate Articles Galaxy prototype using user-supplied
text.

**Gate:** Confirm usability and data handling before connecting any
public feed source.

## Phase 5 --- Complete Universe

Tasks: - Combine Notes and Articles datasets. - Compare vocabulary with
clearly labeled source coverage. - Add separate and combined
visualizations. - Add overlap and difference views. - Add export
options.

**Gate:** Validate that comparisons use comparable, accurately labeled
datasets.

## Phase 6 --- Additional mini-projects

For each project: 1. Write a one-page product brief. 2. Identify inputs,
outputs, and data source. 3. Reuse only relevant shared modules. 4.
Build as an independent route/module. 5. Test its own loading, errors,
accessibility, privacy, and export. 6. Add it to the project registry.
7. Update the roadmap and changelog. 8. Deploy only after owner
approval.

------------------------------------------------------------------------

# 10. Suggested repository organization

Claude must adapt this to the actual repository and avoid unnecessary
migrations.

One possible structure:

``` text
/
  index.html
  constellation.html
  yearbook-signatures.html
  senior-page.html
  sky-map.html

  wonder-machine/
    index.html
    projects/
      word-galaxy/
        index.html
        app.js
        styles.css
        analysis.js
        visualization.js
        sources/
          notes-source.js
          article-import.js
      vocabulary-garden/
      our-constellation/
    shared/
      design-tokens.css
      components/
      utilities/
        text-analysis.js
        input-validation.js
        export.js
        privacy.js
    data/
      project-registry.js
    assets/
    docs/
      WONDER_MACHINE_AUDIT.md
      WONDER_MACHINE_MASTER_SPEC.md
      CHANGELOG.md
      DATA_SOURCES.md
```

This is illustrative. If the existing repository uses another pattern,
follow the existing conventions and document the final structure.

------------------------------------------------------------------------

# 11. Testing checklist

Every release must be checked for:

**Functionality** - Valid and invalid inputs. - Empty results. - Slow
responses. - Timeouts and rate limits. - Retry and reset behavior. -
Correct counts and transformations. - Direct route loading and refresh.

**Responsive design** - Small mobile. - Large mobile. - Tablet. -
Desktop. - Landscape orientation.

**Accessibility** - Keyboard navigation. - Visible focus. - Form labels
and helpful errors. - Text alternative for visualizations. - Sufficient
contrast. - Reduced motion. - Screen-reader-friendly result summaries.

**Privacy and safety** - No passwords or private tokens. - No hidden
analytics of submitted content. - No unapproved third-party data
transmission. - No silent storage of source text. - Safe handling of
pasted/imported HTML. - Clear disclosure of data source and limitations.

**Performance** - Initial page load. - Large text input. - Large word
sets. - Export performance. - No unnecessary repeat requests. - Graceful
behavior if visual assets fail.

**Regression** - Existing Magick Mica pages still load. - Existing tools
still work. - Existing URLs are preserved. - Main site links point to
the correct destination.

------------------------------------------------------------------------

# 12. Documentation Claude must maintain

Keep these files current:

-   `WONDER_MACHINE_MASTER_SPEC.md` --- this product and architecture
    specification.
-   `WONDER_MACHINE_AUDIT.md` --- actual repository findings and
    technical decisions.
-   `DATA_SOURCES.md` --- what each project reads, source limitations,
    permissions, and retention behavior.
-   `CHANGELOG.md` --- changes by phase.
-   `PROJECT_ROADMAP.md` --- project status and next steps.
-   `README.md` --- how to run, test, and deploy the project.

Do not document a feature as complete until it has been implemented and
tested.

------------------------------------------------------------------------

# 13. Definition of success

The Wonder Machine succeeds when:

-   Visitors understand what it is within seconds.
-   The visual identity is unmistakably Magick Mica TV.
-   Each mini-project feels delightful and complete on its own.
-   Results are personal, understandable, and shareable.
-   The platform is easy to extend without rewriting its foundation.
-   The existing website and successful tools remain intact.
-   The first flagship is reliable before the roadmap expands.
-   Data practices are transparent and respectful.
-   The owner can bring a new mini-project idea to Claude and build it
    without destabilizing the rest of the collection.

------------------------------------------------------------------------

# 14. Copy-and-paste kickoff prompt for Claude Code

You are working on the Magick Mica TV website and the new Wonder Machine
collection.

Read `WONDER_MACHINE_MASTER_SPEC.md` completely before making changes.

Our decisions are: - The Wonder Machine must have both a standalone
destination and an integrated entry point from the existing Magick Mica
website. - Development is phased. - My Word Galaxy is the first
flagship. - Launch Notes Edition first. - Articles Edition and Complete
Universe are later add-ons. - Preserve the existing Word Constellation
and all existing working pages.

**Your first task is Phase 0 only.**

Inspect the repository, current deployment, existing
`constellation.html`, and related mini-tools. Trace the current Notes
data source and analysis behavior. Do not assume how the code works from
the visible page alone.

Return: 1. A concise architecture and repository audit. 2. The current
data flow for Word Constellation. 3. Existing code and components that
can be safely reused. 4. Risks, limitations, and platform-compliance
considerations. 5. A proposed file structure and route strategy. 6. A
phased implementation plan with test gates. 7. Any decisions that
require owner approval.

Do not begin a broad refactor, change existing URLs, introduce a
backend, add paid services, or build future mini-projects during this
first task.

After the owner approves the audit, proceed to Phase 1. Work in small,
testable steps. Preserve existing behavior and report exactly what
changed, what was tested, and what remains incomplete after each phase.

**Creative north star:** 1999 meets 3000 AD --- a magical
retro-futuristic computer laboratory, full of holographic light,
crystalline materials, cosmic imagination, and playful digital wonder.
No generic SaaS dashboard. No occult symbols or sigils. Beautiful,
usable, accessible, responsive, and unmistakably Magick Mica TV.

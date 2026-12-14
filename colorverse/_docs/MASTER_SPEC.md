# MAGICK MICA COLORVERSE
## Master Lab Specification & Claude Code Handoff

**Project:** Magick Mica Colorverse  
**Type:** Standalone interactive color discovery Lab  
**Status:** Specification / ready for Claude Code audit  
**Primary outcome:** A playful but genuinely useful HEX color picker, palette explorer, collection basket, and portable color-profile exporter.

---

## 1. Product vision

Build **Magick Mica Colorverse**: an interactive color discovery studio where a user can begin with one color, explore alternate versions and harmonious palettes, collect individual colors or complete palettes, organize the collection into named color profiles, and export those profiles for use in Claude, ChatGPT, other AI tools, design systems, and creative projects.

This must feel like a Magick Mica experience—not a generic developer utility. Combine the clarity of a professional color tool with the wonder of a cosmic creative laboratory.

**Tagline:** Every color has another universe.

**Core loop:**
1. Enter, paste, or visually select a color.
2. Explore its alternate realities and generated palettes.
3. Compare, audition, and refine options.
4. Add individual colors or whole palettes to the Palette Basket.
5. Organize the basket into a named Color Profile.
6. Export a useful Markdown (`.md`) brief and optional JSON (`.json`) data file.

The tool should work locally in the browser without requiring an account, server, API key, or external color-generation service.

---

## 2. Architecture and project constraints

### Fit the existing Magick Mica architecture

- Implement as a standalone Lab within the existing Magick Mica Labs ecosystem.
- Reuse the shared Magick Mica design system, common interaction patterns, and existing navigation conventions.
- Follow the established architecture direction: shared design system and interaction engine, with reusable universal services rather than one-off implementations.
- Reuse the universal export engine if it exists in the target repository. Do not create a competing export subsystem.
- If the shared export engine is not yet ready or its interface differs from the expected interface, report that in the audit and propose the smallest compatible integration. Do not block the color exploration experience on unrelated export-engine work.
- Keep Colorverse's color calculations and collection state modular so other Labs can reuse them later.
- Do not merge this Lab into House Magick or Academy. Preserve the established separation of projects.

### Claude Code first action: audit, do not immediately build

Before modifying files:
1. Inspect the repository, branch, framework, routes, existing Labs, design tokens, shared UI components, persistence conventions, and export utilities.
2. Locate the current universal export engine or any in-progress implementation.
3. Identify the best route and folder for Colorverse.
4. Check whether a color picker, palette tool, or related module already exists.
5. Return a concise audit with proposed file changes, integration points, risks, and implementation phases.
6. **Wait for approval before implementation.**

Do not replace existing architecture, rewrite unrelated pages, or duplicate shared services.

---

## 3. Experience and visual direction

### Overall aesthetic

**Cosmic Y2K color laboratory meets sophisticated creative software.**

Use:
- Near-black cosmic backgrounds: `#040509`
- Midnight indigo: `#131C3F`
- Electric deep violet-blue: `#2F2F70`
- Synthwave purple: `#5146A2`
- Holographic lavender: `#9667BA`
- Iridescent mist: `#D5C2DC`
- Restrained cyan, pink, pearl, chrome, and soft spectral gradients as accents.
- Subtle glass-like panels, luminous edges, tactile swatches, soft glow, and restrained motion.
- Strong readable contrast and clear visual hierarchy.

The interface should be magical but not cluttered. The actual color swatches must remain visually accurate; decorative gradients, glow, transparency, and overlays must never distort the color being evaluated.

Avoid occult symbols, sigils, and arbitrary geometric decoration. Use light, texture, and atmosphere.

### Responsive behavior

- Desktop: spacious multi-panel creative studio.
- Tablet: panels reorganize into a practical two-column layout.
- Mobile: stacked panels, horizontally scrollable swatch strips where appropriate, accessible controls, and a persistent or easily reachable basket summary.
- No hover-only essential actions.

---

## 4. Main application layout

Create a clear studio with these primary areas:

1. **Top bar**
   - Magick Mica Colorverse identity.
   - New exploration / reset action.
   - Saved profiles access.
   - Palette Basket count and open action.
   - Export action.

2. **Color Portal**
   - Main color preview.
   - HEX input with validation.
   - Native color input control.
   - RGB and HSL display.
   - Copy HEX action.
   - Optional random color / surprise me action.
   - Recent colors for the current session.

3. **Alternate Realities**
   - Generated variations of the selected base color.
   - Clear labels and visible color values.
   - Add-to-basket action on every swatch.
   - Ability to set any variation as the new base color.

4. **Palette Universe**
   - Multiple palette families, each shown as a coordinated group of swatches.
   - Add entire palette to basket.
   - Add individual swatches.
   - Expand a palette to inspect values and relationships.
   - Regenerate or remix a palette.

5. **Palette Basket**
   - Collection of selected colors and palettes.
   - Remove individual colors or whole palettes.
   - Rename palette groups.
   - Reorder colors.
   - Avoid duplicate additions by default; offer a clear way to add duplicates intentionally if useful.
   - Show collection count.
   - Allow a user to combine colors from several explorations.

6. **Color Profile**
   - Profile name.
   - Optional project / brand name.
   - Short description and creative direction.
   - Tags.
   - Primary, secondary, accent, background, surface, and text role assignments.
   - Notes on colors to avoid or usage constraints.
   - Export controls.

Use a drawer, modal, or dedicated responsive panel for the basket; do not let it overwhelm the main exploration area.

---

## 5. Color Portal: input and color intelligence

Support:
- HEX input: `#RRGGBB` and shorthand `#RGB`; normalize output to uppercase six-digit HEX.
- RGB values.
- HSL values.
- Native browser color input.
- Pasting a HEX value.
- Clear validation and helpful error messages.
- A sensible initial sample color, clearly marked as a starting example.

Display:
- HEX.
- RGB.
- HSL.
- HSV/HSB if straightforward.
- CMYK as an explicitly labeled approximate conversion, not print-production accuracy.
- A readable generated color descriptor/name. Make clear that generated names are descriptive suggestions, not authoritative standardized names.
- Relative luminance and contrast information where useful.

Color conversion must be deterministic and tested. Avoid relying on AI or remote APIs for color math.

---

## 6. Alternate Realities generator

For a selected base color, generate useful, labeled variations:

- Lighter steps.
- Darker steps.
- Warmer.
- Cooler.
- More saturated.
- Less saturated / muted.
- Pastel.
- Deep / rich.
- Neon / vivid.
- Dusty / vintage.
- Soft neutral.
- Unexpected accent.

Use a perceptually informed color space such as OKLCH where practical, with robust gamut handling. HSL may be used for simple controls, but should not be the only method for perceptual lightness or saturation adjustments.

Requirements:
- Keep the original color visible as the anchor.
- Label each transformation.
- Show HEX for every result.
- Allow setting any result as the new base.
- Allow adding any result to the basket.
- Allow pinning/favoriting a variation.
- Avoid generating a wall of nearly indistinguishable colors.
- Provide a regenerate / explore more action.
- Make the amount of variation adjustable with a simple intensity control if it improves usability.

---

## 7. Palette Universe

Generate at least these palette families from the current base color:

1. Complementary.
2. Split complementary.
3. Analogous.
4. Triadic.
5. Tetradic / double complementary.
6. Monochromatic.
7. Warm companion.
8. Cool companion.
9. Soft pastel interpretation.
10. Deep / dramatic interpretation.
11. Neutral companion palette.
12. Cosmic surprise palette.

Each palette should include:
- A memorable generated title.
- Palette family label.
- 4–6 colors by default.
- Large enough swatches to judge the combination.
- HEX values.
- Copy individual color action.
- Add individual color action.
- Add entire palette action.
- Optional short explanation of the color relationship.

Provide a way to generate additional palettes and remix one palette while preserving the original. Palette generation should be deterministic for a given input and algorithm version where possible, so a saved profile remains reproducible.

---

## 8. Palette Basket and collection behavior

This is a core feature, not an afterthought.

Users must be able to:
- Add one color.
- Add a full palette.
- Add colors from multiple generated palettes.
- Remove colors and palettes.
- Rename a collected palette.
- Reorder swatches.
- Assign semantic roles: Primary, Secondary, Accent, Background, Surface, Text, Highlight, Other.
- Add notes to a color or palette.
- Create named collections / profiles.
- Duplicate a profile.
- Clear the basket with a confirmation step.
- See a live count and a useful empty state.

A collected color should retain its HEX, RGB, HSL, optional name, source palette, source harmony, role, and notes when available.

Use local browser persistence for saved profiles and basket state, preferably the repository's existing persistence abstraction. If none exists, use versioned localStorage with safe parsing and migration handling. Clearly explain that local browser storage is device/browser-specific and is not cloud sync.

Do not silently lose a user's collection on refresh. Provide a clear reset/clear action and confirmation for destructive actions.

---

## 9. Accessibility and contrast checker

Include a practical contrast utility:
- Select foreground and background colors from the current color or basket.
- Display WCAG contrast ratio.
- Report WCAG AA / AAA results for normal and large text.
- Make clear that the checker evaluates the selected solid colors; gradients, images, opacity, and complex compositions need separate evaluation.
- Offer suggested accessible alternatives when contrast fails.
- Allow adding suggested alternatives to the basket.

Use correct WCAG relative luminance and contrast calculations. Do not imply that a palette is universally accessible simply because one pair passes.

---

## 10. Export system

### Primary export: Markdown color profile

The Markdown file is the most important deliverable. It should be readable by humans and useful as a direct context file for Claude, ChatGPT, and other AI tools.

Export a complete `.md` profile containing:

1. Profile title and metadata.
2. Project / brand name and description.
3. Creative direction and intended mood.
4. Palette overview.
5. Color role assignments.
6. For every color:
   - Name / descriptor.
   - HEX.
   - RGB.
   - HSL.
   - Role.
   - Source palette / harmony when available.
   - Notes.
7. Palette groups with their relationships.
8. Contrast/accessibility notes and tested pairs.
9. Usage guidance.
10. Colors to avoid / exclusions.
11. Explicit AI instructions for preserving the selected colors.
12. Export date and Colorverse profile version.

Include a copy-to-clipboard option and a downloadable Markdown file.

### Example structure for exported Markdown

```markdown
# COLOR PROFILE: [Profile Name]

## Project
- Brand / Project:
- Description:
- Creative direction:
- Mood keywords:
- Profile version:
- Exported:

## Color System

| Role | Color | HEX | RGB | HSL |
|---|---|---|---|---|
| Primary | [Name] | #000000 | ... | ... |
| Secondary | [Name] | #000000 | ... | ... |
| Accent | [Name] | #000000 | ... | ... |
| Background | [Name] | #000000 | ... | ... |
| Text | [Name] | #000000 | ... | ... |

## Collected Palettes

### [Palette Name]
- Harmony:
- Description:
- Colors:
  - [Color Name] — #HEX
  - [Color Name] — #HEX

## Creative Usage Guidance
- Preferred combinations:
- Suggested backgrounds:
- Accent usage:
- Contrast notes:

## Constraints
- Colors to avoid:
- Do not alter:
- Additional notes:

## Instructions for AI Tools
Use this color profile as the visual source of truth.
Preserve the supplied HEX values exactly.
Do not substitute, reinterpret, or introduce colors outside the profile
unless explicitly asked.
When creating a new palette, identify proposed additions separately
and do not silently modify the approved colors.
```

The actual generated Markdown must include all collected colors and metadata, not just the example placeholders.

### Secondary export: JSON

Offer a structured `.json` export for developers and other tools. Include a schema/version field and structured arrays for profiles, palettes, colors, roles, and notes.

### Optional future exports

Keep the architecture open for:
- CSS variables.
- Design tokens.
- Tailwind-compatible color configuration.
- ASE / GPL palette formats if feasible.
- PDF visual palette sheet.
- PNG palette board.

Do not delay the first release to implement these optional formats. Markdown and JSON are the initial required formats.

### Export engine integration

Use the existing shared Magick Mica export engine where available. Colorverse should provide its structured profile data to the shared export service rather than implementing a parallel export framework.

---

## 11. Saved profiles library

Provide a simple library of locally saved profiles:
- Profile name.
- Preview swatches.
- Last modified date.
- Open / edit.
- Duplicate.
- Export again.
- Delete with confirmation.

Include a starter example profile that demonstrates the experience, but clearly distinguish sample content from the user's own saved profiles.

A profile should be portable: exporting Markdown or JSON and importing it later should restore its color data and notes.

Add Markdown/JSON import if feasible in the first release. Validate imported files, show a preview before replacing or merging data, and never silently overwrite an existing profile.

---

## 12. Technical implementation guidance

Claude should adapt these recommendations to the repository's actual stack after the audit.

Suggested modular boundaries:
- `color-utils`: HEX/RGB/HSL/OKLCH conversions, luminance, contrast, gamut handling.
- `variation-engine`: alternate color generation.
- `palette-engine`: harmony and palette generation.
- `profile-model`: versioned profile and palette data structures.
- `collection-store`: basket, saved profiles, persistence.
- `profile-export`: Markdown and JSON serialization.
- UI components for Color Portal, Alternate Realities, Palette Universe, Basket, Contrast Checker, and Profile Library.

Keep calculation logic independent of the UI. Write unit tests for conversions, harmony generation, contrast calculations, serialization, and import validation.

### Data model (illustrative)

```ts
type ColorRecord = {
  id: string;
  name?: string;
  hex: string;
  rgb: { r: number; g: number; b: number };
  hsl: { h: number; s: number; l: number };
  role?: string;
  sourcePaletteId?: string;
  sourceHarmony?: string;
  notes?: string;
};

type PaletteRecord = {
  id: string;
  name: string;
  harmony: string;
  description?: string;
  colors: ColorRecord[];
  notes?: string;
};

type ColorProfile = {
  schemaVersion: number;
  id: string;
  name: string;
  projectName?: string;
  description?: string;
  moodKeywords: string[];
  creativeDirection?: string;
  colors: ColorRecord[];
  palettes: PaletteRecord[];
  constraints?: string[];
  usageGuidance?: string[];
  createdAt: string;
  updatedAt: string;
};
```

This is a starting model, not permission to ignore existing repository conventions. Use stable IDs and preserve data during schema upgrades.

### Quality requirements

- No network calls required for core features.
- No account required.
- No API key required.
- Accurate and tested color math.
- Keyboard-accessible controls and visible focus states.
- Semantic labels for inputs and actions.
- Respect reduced-motion preferences.
- Do not communicate meaning by color alone.
- Avoid clipboard/download actions that fail silently.
- Handle invalid imports and malformed stored data safely.
- No fabricated color metadata.
- Keep the application fast with large collections.
- Add automated tests for critical logic.

---

## 13. Phased development plan

### Phase 0 — Repository audit and architecture proposal
- Inspect the project.
- Identify shared components and export engine.
- Recommend route, folder structure, and integration.
- Report risks and dependencies.
- Wait for user approval.

### Phase 1 — Functional Color Portal
- Build the responsive studio shell.
- Implement HEX/RGB/HSL input and conversions.
- Add accurate color preview and copy actions.
- Build Alternate Realities.
- Add palette harmony generation.

### Phase 2 — Basket and profile system
- Add individual and whole-palette collection.
- Add editing, roles, notes, reordering, and deduplication.
- Add local persistence.
- Add saved profiles library.

### Phase 3 — Export and import
- Integrate shared export engine.
- Generate complete Markdown profiles.
- Generate JSON profiles.
- Add copy, download, and validated import.
- Verify that exported profiles are useful when supplied to Claude and other AI tools.

### Phase 4 — Color intelligence and polish
- Add contrast checker and accessible alternatives.
- Refine color descriptors and palette explanations.
- Improve responsive behavior, keyboard support, and reduced-motion handling.
- Run tests and performance checks.

### Phase 5 — Future enhancements
Only after the core Lab is stable:
- CSS / design-token exports.
- Visual palette board.
- Shareable profile links if a suitable secure architecture exists.
- Optional image-based color extraction, only if it fits the shared media architecture.
- Community or curated palette collections.

---

## 14. Acceptance criteria

The Lab is ready for release when:

- A user can enter a HEX value and see a correct color preview.
- RGB/HSL values are correct and conversions are tested.
- Alternate color variations are visibly distinct and labeled.
- At least the 12 palette families listed above can be generated.
- A user can add individual colors and entire palettes to the basket.
- Basket contents survive refresh.
- A user can assign roles, add notes, and create a named profile.
- Markdown export includes every collected color, palette, role, note, and relevant constraint.
- JSON export can be imported back without losing supported data.
- A user can copy and download exports.
- Contrast ratios and WCAG results are calculated correctly.
- The experience works on desktop, tablet, and mobile.
- The interface is keyboard accessible and respects reduced motion.
- Existing Magick Mica pages and Labs remain unaffected.
- The shared export engine is reused rather than duplicated.

---

## 15. First prompt for Claude Code

Start with Phase 0 only.

> Read `MAGICK_MICA_COLORVERSE_MASTER_SPEC.md` completely. Audit the existing Magick Mica repository and determine how to implement Colorverse as a standalone Lab using the existing design system, shared interaction patterns, and universal export engine.
>
> Do not modify files yet. Do not build the Lab yet.
>
> Inspect the repository, identify the framework and route structure, locate existing Labs and reusable components, investigate the current export engine and persistence conventions, and identify any existing color utilities.
>
> Return:
> 1. A concise repository audit.
> 2. Recommended route and folder structure.
> 3. Shared components and services to reuse.
> 4. Any conflicts or missing dependencies.
> 5. A phased implementation plan mapped to this specification.
> 6. A list of exact files you expect to create or modify.
>
> Preserve existing architecture. Do not duplicate the universal export engine. Do not modify unrelated pages or Labs.
>
> **Stop after the audit and wait for approval before making changes.**

---

**End of master specification.**

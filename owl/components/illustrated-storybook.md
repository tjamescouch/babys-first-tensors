# illustrated-storybook

8-spread interactive picture book uniting mid-century geometric illustrations, rhyming verse for young readers, live selection calculus notation for parents and scientists, read-aloud narration, and a printable book layout.

## state

- current spread index (`0..7`, synchronized with URL hash `#page-1` .. `#page-8` for bookmarking and deep-linking)
- active audience lens (`kid` for four-line rhyming stanzas and tactile prompts, `scientist` for verbatim `.sel` formulas, tensor rank/shape badges, and live numerical witnesses)
- read-aloud narration state (active utterance and automatic cancellation on spread turn, lens toggle, or tab unload)
- `8` bespoke text-free storybook plates (`viewer/art/page1.png` .. `viewer/art/page8.png`) plus `1280 x 640` panoramic cover banner (`viewer/hero.png`)

## capabilities

- present each tensor concept as an open two-leaf picture-book spread pairing its illustrated plate and four-line rhyme on the left leaf with its live Selection Calculus toy on the right leaf
- switch seamlessly between Kid Mode and Parent / Scientist Mode without resetting the reader's active toy coordinates
- narrate the active spread aloud with calm storybook pacing and halt speech immediately whenever the reader turns a page or leaves the tab
- lay out the cover and all `8` spreads sequentially onto ink-friendly cream pages for paper or PDF printing (`Print Book`) without scrollbars or floating controls
- extend the storybook with four advanced spreads illustrating natural vibration modes, sliding picture filters, soft-selection spotlights, and energy-conserving orbits [not-implemented: Chapters 9–12 covering matrix eigenvalues (natural drum vibrations), convolution filters, attention spotlights, and reversible symplectic leaps]

## interfaces

exposes:
- static browser picture book at `viewer/index.html` with `#page-1` .. `#page-8` deep links, keyboard arrow navigation, touch swipes, read-aloud toggle, and print trigger

depends on:
- [interactive-sel-sandboxes](interactive-sel-sandboxes.md) for spread metadata, stanzas, and lowered `.sel` tensor evaluators

## invariants

- every spread contains exactly `4` rhyming lines, a valid PNG plate (`> 50 KB`, zero baked-in text), and a matching `.sel` formula card
- active speech synthesis always stops immediately upon page navigation or tab unload so orphaned audio never persists
- narrow mobile viewports and reduced-motion preferences stack spreads cleanly with `>= 44 px` touch targets and non-strobing motion

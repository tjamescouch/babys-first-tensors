# illustrated-storybook

`8`-spread interactive picture book uniting mid-century modern geometric illustrations, rhyming verse for young readers, live Selection Calculus notation for curious parents and scientists, gentle read-aloud narration, and an archival `@media print` layout.

## state

- current spread index (`0..7`, synced with URL hash `#page-1` .. `#page-8` for direct deep-linking and bookmarking)
- reading lens mode (`"kid"` for warm rhyming picture-book stanzas and tactile prompts, `"scientist"` for live `.sel` formulas, tensor rank/shape badges, and real-time coordinate witnesses)
- narration state (`speaking`, active `SpeechSynthesisUtterance`, automatic cancellation on spread transition, mode toggle, or `pagehide`/`beforeunload`)
- `8` bespoke text-free storybook plates (`viewer/art/page1.png` .. `viewer/art/page8.png`) plus panoramic cover banner (`viewer/hero.png`) rendered in a unified `5`-tone archival palette (midnight navy `#0d1321`, warm cream `#f7f1e3`, goldenrod `#f4b942`, coral `#e86a58`, and seafoam teal `#4bb3a7`)

## capabilities

- present each tensor concept as a physical two-page open picture-book spread pairing its illustrated plate and story text on the left leaf with its live interactive Selection Calculus toy on the right leaf
- switch seamlessly between **Kid Mode** (rhyming couplets and intuitive physical metaphors) and **Curious Parent / Scientist Mode** (exact `.sel` equations from `sel/book.sel`, tensor rank `0..3` shape inspectors, and live numerical readouts)
- narrate the active spread aloud via browser `speechSynthesis` with calm storybook pacing and clean lifecycle teardown whenever the reader flips pages or closes the tab
- reformat all `8` spreads cleanly via `@media print` and the **Print Book** action into crisp, ink-friendly printable pages showing every illustration, rhyme, `.sel` equation, and tensor diagram without UI chrome clipping

## interfaces

- mounts inside `viewer/index.html` via `viewer/book-app.mjs` and `viewer/styles.css`
- consumes spread metadata, rhymes, and lowered `.sel` evaluators exported by [interactive-sel-sandboxes](interactive-sel-sandboxes.md) (`viewer/sel-engine.mjs`)

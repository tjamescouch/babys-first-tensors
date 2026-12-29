# read-play-and-print

end-to-end interaction lifecycle for reading the storybook, manipulating live `.sel` tensor toys, toggling audience depth, listening to read-aloud narration, and printing the complete `8`-spread book.

## flow

1. when the reader opens `viewer/index.html` (locally or at `https://tjamescouch.github.io/babys-first-tensors/`), [illustrated-storybook](../components/illustrated-storybook.md) resolves any `#page-N` URL hash (defaulting to Page `1`), preloads the active plate, and mounts the corresponding sandbox from [interactive-sel-sandboxes](../components/interactive-sel-sandboxes.md).
2. as the reader drags, stirs, tilts, or stretches the canvas toy with mouse or touch, `viewer/sel-engine.mjs` computes the lowered `.sel` tensor expressions (`temp`, `wind`, `M x`, `cloud[x, y, z]`, `vel(x, y)`, `hill'(x)`, `molecule_energy`, and `@[x] valley(x)`) and updates both the visual canvas and the live formula readout at `60` FPS.
3. flipping pages via the Next/Previous buttons, page-dot strip, keyboard arrows (`ArrowLeft` / `ArrowRight`), or horizontal touch swipe cancels any active `speechSynthesis` utterance cleanly, transitions to the target spread, updates `#page-N`, and initializes the new spread's interactive canvas.
4. toggling between **Kid Mode** and **Curious Parent / Scientist Mode** swaps or reveals the live `.sel` equation card, tensor rank/shape pill, and live numerical witness while preserving the reader's current toy state.
5. clicking **Print Book** (`window.print()`) activates the dedicated `@media print` sheet in `viewer/styles.css`, expanding all `8` spreads sequentially onto clean archival cream pages with crisp illustrations, poems, `.sel` equations, and zero clipped scrollbars or floating buttons.

## failure modes

- `window.speechSynthesis` is unavailable in the host browser (e.g. headless test runner or restricted WebView): the **Read Aloud** control degrades gracefully with a friendly status notice and never throws an uncaught exception.
- reader switches pages, reloads, or closes the tab mid-narration: `speechSynthesis.cancel()` fires immediately on page turn and `pagehide`/`beforeunload` so orphaned audio never persists.
- viewport is narrow (mobile portrait) or `prefers-reduced-motion: reduce` is active: spreads stack cleanly into a single-column vertical book leaf with `44px+` touch targets and gentle non-strobing ambient motion.

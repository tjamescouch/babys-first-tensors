# read-play-and-print

end-to-end flow for reading the storybook, manipulating live `.sel` tensor toys, switching audience lenses, listening to read-aloud narration, and printing the 8-spread book.

## flow

1. reader opens `viewer/index.html` from a web server; [illustrated-storybook](../components/illustrated-storybook.md) resolves any `#page-N` URL hash (defaulting to `#page-1`), loads the active illustration plate, and mounts the corresponding canvas toy from [interactive-sel-sandboxes](../components/interactive-sel-sandboxes.md).
2. reader drags, stirs, tilts, or stretches the canvas toy via pointer or touch; [interactive-sel-sandboxes](../components/interactive-sel-sandboxes.md) evaluates the lowered `.sel` tensor law (`temp`, `wind`, `M p`, `cloud[x, y, z]`, `vel(x, y)`, `'[x] hill(x)`, `water_energy`, or `@[x: R] energy(x)`) and updates both the canvas and live mathematical witnesses at `60 FPS`.
3. reader flips spreads via Next/Previous controls, page dots, `ArrowLeft` / `ArrowRight` keys, or a horizontal touch swipe on the left leaf (over `55 px`, and at least `1.4` times as far across as down), so dragging a toy never turns the page; [illustrated-storybook](../components/illustrated-storybook.md) cancels any active speech utterance immediately, updates `#page-N`, and mounts the target spread.
4. reader toggles between Kid Mode and Parent / Scientist Mode; [illustrated-storybook](../components/illustrated-storybook.md) reveals or hides the verbatim `.sel` formula card, rank/shape badge, and coordinate witness while preserving current toy state [partial: Kid Mode hides only the formula card; the badges and the witness stay on show].
5. reader triggers `Print Book`; the print stylesheet lays out the cover and all `8` spreads sequentially onto clean cream pages with illustrations, rhymes, and `.sel` equations ready for physical paper or PDF save.

## failure modes

- Web Speech synthesis is unavailable in the host browser: the `Read Aloud` button reports a calm status message that stays until the next page turn, and never throws an uncaught error [partial: the toy's readout overwrites the message on the next frame, so nobody sees it].
- reader changes spreads, reloads, or closes the tab mid-narration: active speech cancels immediately on page turn and unload events.
- narrow portrait screen: spreads stack into a single-column book leaf.
- `prefers-reduced-motion: reduce` is active, or the reader uses touch, a keyboard or a screen reader: the book follows [accessibility](../constraints.md#accessibility).

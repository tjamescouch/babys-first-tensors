# constraints

mathematical fidelity, visual craft, accessibility, zero-build portability, and testing invariants for babys-first-tensors.

## mathematical truth and `.sel` alignment

> every interactive toy in `viewer/` must compute real tensor mathematics matching `sel/book.sel`—never canned animations or disconnected fake numbers.

- author all canonical spread equations in `sel/book.sel` using valid Selection Calculus syntax (`R`, `R[2]`, `R[2, 2]`, `R[4, 4, 3]`, `\x. ...`, `'[x]`, `+[i]`, and `@[x: R]`)
- verify numerical equivalence (`< 1e-6` error) between `sel/book.sel` semantics and `viewer/sel-engine.mjs` in `tests/book.test.mjs` across scalar, vector, matrix, `3`D tensor, vector field, gradient, spring-molecule, and `@` selection laws [partial: the tests check the browser maths against written-down answers and look for `12` phrases in `sel/book.sel`; they never run it]

## storybook art and typography

- maintain a unified `5`-tone mid-century modern picture-book palette across `viewer/hero.png` (`1280 x 640`) and `viewer/art/page1.png` .. `viewer/art/page8.png` using midnight navy `#0d1321`, warm cream `#f7f1e3`, goldenrod `#f4b942`, coral `#e86a58`, and seafoam teal `#4bb3a7`
- keep all illustration plates `100%` free of baked-in raster text, distorted letters, or watermarks; render all typography crisply in HTML/CSS and high-DPI canvas overlays
- format every spread cleanly for physical paper and PDF export under `@media print` without dark-background ink waste, floating UI chrome, or truncated stanzas

## accessibility

- every button, link, slider and page dot is at least `44 x 44 px` [partial: most are `16` to `42 px` tall]
- `prefers-reduced-motion: reduce` stills everything the reader did not start, and lets a toy they moved settle without bouncing; nothing ever strobes [not-implemented: the setting is never read]
- every place a finger can drag a toy to, the keyboard can reach too [partial: page 1's thermometer can; pages 2 to 8 offer only their buttons and sliders]
- a screen reader hears each page's title, picture, rhyme and prompt once, and a toy's new value once it settles [not-implemented: the toy canvas has no role, and its live readout is rewritten about `60` times a second]
- text stands out from its background by at least `4.5:1` [partial: white on coral buttons is `3.2:1`]

## zero-dependency browser runtime and ci

- run `viewer/` directly as dependency-free ES modules (`HTML5`, `CSS3`, `Canvas 2D`, Web Speech API, `ES2022`) requiring zero bundler step, zero external CDN scripts, and zero runtime console errors [partial: it needs a web server; opened straight from disk, Chrome blocks the script and the book stays on an empty page 1]
- validate `.sel` equations, `owl/` relative links, PNG dimensions, and headless browser rendering via `node --test tests/*.test.mjs` [partial: links in `owl/series.md` are not checked]
- license all code, `.sel` formulas, prose, and bespoke illustrations under MIT (`LICENSE`)

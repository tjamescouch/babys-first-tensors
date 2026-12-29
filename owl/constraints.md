# constraints

mathematical fidelity, visual craft, accessibility, zero-build portability, and testing invariants for `babys-first-tensors`.

## mathematical truth and `.sel` alignment

> every interactive toy in `viewer/` must compute real tensor mathematics matching `sel/book.sel`—never canned animations or disconnected fake numbers.

- author all `8` spreads' canonical equations in `sel/book.sel` using valid Selection Calculus syntax (`R`, `R[2]`, `R[2, 2]`, `R[4, 4, 3]`, `\x. ...`, `'[x]`, `+[i]`, and `@[x: R]`)
- verify numerical equivalence (`< 1e-6` error) between `sel/book.sel` semantics and `viewer/sel-engine.mjs` in `tests/book.test.mjs` across scalar, vector, matrix, `3`D tensor, vector field, gradient, spring-molecule, and `@` selection laws

## storybook art and typography

- maintain a cohesive mid-century modern picture-book aesthetic across `viewer/hero.png` (`1280x640`) and `viewer/art/page1.png` .. `viewer/art/page8.png` using midnight navy `#0d1321`, warm cream `#f7f1e3`, goldenrod `#f4b942`, coral `#e86a58`, and seafoam teal `#4bb3a7`
- keep all illustration plates `100%` free of baked-in AI text, distorted letters, or watermarks; render all typography crisply in HTML/CSS and high-DPI canvas overlays
- guarantee print-ready output under `@media print` so every spread prints cleanly onto physical paper or PDF without dark-background ink waste or truncated text

## zero-dependency browser runtime and ci

- run `viewer/` directly as pure, dependency-free ES modules (`HTML5` + `CSS3` + `Canvas 2D` + `ES2022`) requiring zero bundler step, zero external CDN scripts that could break offline/print reading, and zero runtime console errors
- validate all `.sel` equations, OWL markdown relative links, HTML/image asset integrity, all `8` illustrations, and headless browser console cleanliness on every push and pull request via `node --test tests/*.test.mjs` in `.github/workflows/ci.yml`
- license all code, `.sel` formulas, prose, and bespoke illustrations under the MIT License

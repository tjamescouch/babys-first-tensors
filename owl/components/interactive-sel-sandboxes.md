# interactive-sel-sandboxes

canonical selection calculus definitions (`sel/book.sel`) and lowered javascript evaluators driving 8 tactile 60 fps canvas sandboxes.

## state

- **Spread 1 — Rank `0` Scalar (`temp : R`)**: cabin temperature (`260..350` K, default `310.0` K), normalized lantern luminosity `(T - 260) / 90`, and cocoa steam rate
- **Spread 2 — Rank `1` Vector (`wind : R[2]`)**: `2`D breeze vector `[wx, wy]`, Euclidean speed `||wind||`, and spring-tethered kite equilibrium position `0.72 * wind` [partial: the kite is drawn at `0.85 * wind`, so the picture and the formula card disagree]
- **Spread 3 — Rank `2` Matrix (`M : R[2, 2]`)**: `2 x 2` linear map `[[a, b], [c, d]]`, signed area determinant `a * d - b * c`, and transformed house vertices `M p`
- **Spread 4 — Rank `3` Tensor (`cloud : R[4, 4, 3]`)**: `4 x 4 x 3` voxel cloud array indexed by `[x, y, z]`, camera yaw/pitch orbit, and altitude-dependent wind shear across `z = 0..2`
- **Spread 5 — Vector Field (`vel : R[2] -> R[2]`)**: rotational velocity field `[-swirl * y, swirl * x]` advecting fireflies and folded paper boats, each boat keeping its distance from the middle until stirred [partial: at the starting swirl boats drift outward by `20%` a minute and sail off the pond; the child's stir is a push that `sel/book.sel` does not define]
- **Spread 6 — Gradient (`'[x] hill(x)`)**: `1`D quartic hillside `hill(x)`, exact analytical derivative `slope(x) = '[x] hill(x)`, tangent line, and downhill push `-slope(x)` on a draggable marble; a hilltop at `x = 0.204` parts two valleys at `x = -1.492` and `x = 1.288`, and a marble let go at rest settles in the valley on its own side
- **Spread 7 — Coupled Springs (`water_energy`)**: `3`-atom water molecule (`1` oxygen, `2` hydrogens) with harmonic bond-length springs (`r0 = 1.15`) and equilibrium bond-angle restoring energy (`cos_theta = -0.25`)
- **Spread 8 — `@` Selection (`coziest = @[x: R] energy(x)`)**: asymmetric valley potential `energy(x)` with a single lowest point, and `@` argmin witness (`x* = 0.835045`, `E* = 0.430985`) guiding a sleepy fox to minimum energy

## capabilities

- evaluate every interactive toy through pure mathematical functions matching `sel/book.sel` within `< 1e-6`
- render `devicePixelRatio`-scaled `2`D and projected `3`D tactile canvases supporting mouse drag, touch input, and one-click reset presets at `60 FPS`
- stream live tensor coordinates, norms, determinants, slopes, spring energies, and `@` minimum witnesses to [illustrated-storybook](illustrated-storybook.md) on every interaction frame
- compute `.sel`-backed sandboxes for `2 x 2` / `3 x 3` drumhead eigenmodes, `2`D sliding-kernel convolutions, `%[j; t]` soft-selection attention spotlights, and leapfrog symplectic pendulums [not-implemented: Chapters 9–12 covering matrix eigenvalues (natural drum vibrations), convolution filters, attention spotlights, and reversible symplectic leaps]

## interfaces

exposes:
- canonical Selection Calculus equations in `sel/book.sel`
- pure spread evaluators and spread descriptors consumed by [illustrated-storybook](illustrated-storybook.md) and verified by `tests/book.test.mjs`

## invariants

- rotational vector-field velocity `vel(x, y)` is everywhere orthogonal to radius (`x * vx + y * vy == 0` within `1e-12`)
- analytical hillside slope `slope(x)` agrees with central finite differences within `1e-7`, and downhill push equals `-slope(x)`
- water molecule potential energy equals `0` at equilibrium (`r1 = r2 = 1.15`, `cos(theta) = -0.25`)
- `@` valley selection converges to `x* = 0.835045` (`|energy'(x*)| < 1e-10`, `E* = 0.430985`), matching `sel run sel/book.sel`

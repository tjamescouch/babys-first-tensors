# interactive-sel-sandboxes

authoritative Selection Calculus mathematical definitions (`sel/book.sel`) and their `1:1` lowered JavaScript ESM evaluators (`viewer/sel-engine.mjs`) driving `8` tactile `60` FPS HTML5 Canvas sandboxes.

## state

- **Spread 1 — Rank `0` Scalar (`temp : R`)**: cabin temperature scalar (`260..350` K, default `310.0` K), star pulse luminosity, and cocoa steam particle rate
- **Spread 2 — Rank `1` Vector (`wind : R[2]`)**: `2`D breeze vector `[wx, wy]`, Euclidean wind speed `||wind||`, and spring-tethered paper kite equilibrium coordinates
- **Spread 3 — Rank `2` Matrix (`M : R[2, 2]`)**: `2x2` linear transformation matrix `[[a, b], [c, d]]`, signed area determinant `a*d - b*c`, and transformed wooden house vertices `y[i] = M[i, j] x[j]`
- **Spread 4 — Rank `3` Tensor (`cloud : R[4, 4, 3]`)**: `3`D voxel grid of fluffy island clouds indexed by `[x, y, z]`, interactive camera yaw/pitch orbit, and altitude-dependent wind shear across layers `z = 0..2`
- **Spread 5 — Tensor Field (`vel : R[2] -> R[2]`)**: continuous `2`D swirl + pointer-stirred vector field `vel(x, y) = [-swirl * y, swirl * x]` advecting glowing fireflies and folded paper boats
- **Spread 6 — Slopes & Gradients (`'[x] hill(x)`)**: `1`D rolling hillside `hill(x)`, exact analytical derivative `slope(x) = hill'(x)` (`'[x]`), tangent line, and downhill restoring force on a draggable glass marble
- **Spread 7 — Springs & Molecules (`E(r) = k * (r - r0)^2`)**: `3`-atom wooden water molecule (`1` coral oxygen, `2` seafoam hydrogens) coupled by harmonic bond-length springs and equilibrium bond-angle restoring energy
- **Spread 8 — `@` Selection (`coziest = @[x: R] energy(x)`)**: continuous valley potential `energy(x)` and live gradient-descent / exact `@` argmin witness guiding a sleepy fox to the minimum-energy cradle

## capabilities

- evaluate every interactive toy strictly through pure functions in `viewer/sel-engine.mjs` that mirror the exact declarations in `sel/book.sel` within floating-point tolerance (`< 1e-6`)
- render high-DPI (`devicePixelRatio`-aware) tactile `2`D and projected `3`D interactive canvases supporting mouse drag, touch pointers, and preset reset buttons
- stream live tensor values, indices, norms, determinants, derivatives, and `@` minimum witnesses back to [illustrated-storybook](illustrated-storybook.md) on every pointer frame

## interfaces

- canonical specification in `sel/book.sel` (parsed and validated by Selection Calculus)
- browser-ready ESM kernel in `viewer/sel-engine.mjs`, tested deterministically in `tests/book.test.mjs`

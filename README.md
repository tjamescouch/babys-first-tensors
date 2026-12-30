# Baby’s First Tensors

[![Live Storybook](viewer/hero.png)](https://tjamescouch.github.io/babys-first-tensors/)

> **Read & Play Live:** **[https://tjamescouch.github.io/babys-first-tensors/](https://tjamescouch.github.io/babys-first-tensors/)**

*Baby’s First Tensors* is an interactive, museum-grade illustrated picture book that gently guides curious kids, parents, teachers, and scientists from **one glowing scalar number** all the way to **3D cloud tensors**, **swirling vector fields**, **hillside gradients (`'[x]`)**, **bouncy water molecules**, and **nature’s `@` selection principle**—with every tactile toy on every page powered by real **Selection Calculus ([`.sel`](sel/book.sel))** mathematics.

---

## Inside the 8 Illustrated Spreads

| Page 1 · Rank 0 (`temp : ℝ`) | Page 2 · Rank 1 (`wind : ℝ[2]`) | Page 3 · Rank 2 (`M : ℝ[2, 2]`) | Page 4 · Rank 3 (`cloud : ℝ[4, 4, 3]`) |
| :---: | :---: | :---: | :---: |
| [![Page 1 — One Little Number](viewer/art/page1.png)](https://tjamescouch.github.io/babys-first-tensors/#page-1) | [![Page 2 — An Arrow That Knows Where To Go](viewer/art/page2.png)](https://tjamescouch.github.io/babys-first-tensors/#page-2) | [![Page 3 — A Quilt Full of Squares](viewer/art/page3.png)](https://tjamescouch.github.io/babys-first-tensors/#page-3) | [![Page 4 — A Cube Made of Clouds](viewer/art/page4.png)](https://tjamescouch.github.io/babys-first-tensors/#page-4) |
| **One Little Number**<br/>Warm up the cabin lantern & cocoa mug | **An Arrow That Knows Where To Go**<br/>Tug the breeze vector to fly the kite | **A Quilt Full of Squares**<br/>Stretch, spin, and mirror the house | **A Cube Made of Clouds**<br/>Orbit & shear 3D sky layers |

| Page 5 · Field (`ℝ[2] → ℝ[2]`) | Page 6 · Gradient (`'[x] hill(x)`) | Page 7 · Springs (`E = k(r − r₀)²`) | Page 8 · Selection (`@ energy(x)`) |
| :---: | :---: | :---: | :---: |
| [![Page 5 — An Ocean of Arrows Everywhere](viewer/art/page5.png)](https://tjamescouch.github.io/babys-first-tensors/#page-5) | [![Page 6 — Which Way Is Downhill?](viewer/art/page6.png)](https://tjamescouch.github.io/babys-first-tensors/#page-6) | [![Page 7 — Everything Is Balls on Springs](viewer/art/page7.png)](https://tjamescouch.github.io/babys-first-tensors/#page-7) | [![Page 8 — Nature Picks the Comfiest Valley](viewer/art/page8.png)](https://tjamescouch.github.io/babys-first-tensors/#page-8) |
| **An Ocean of Arrows Everywhere**<br/>Stir paper boats & fireflies | **Which Way Is Downhill?**<br/>Feel the tangent & downhill push | **Everything Is Balls on Springs**<br/>Pull atoms into H₂O balance | **Nature Picks the Comfiest Valley**<br/>Guide the sleepy fox home via `@` |

---

## Backed by Real Selection Calculus (`sel/book.sel`)

Toggle **🔭 Parent / Scientist `.sel`** on any spread to inspect the exact Selection Calculus equations and live tensor witnesses running underneath the illustrations:

```math
\begin{aligned}
\mathrm{vel}(x,y)&=\big[-\mathrm{swirl}\;y,\ \ \mathrm{swirl}\;x\big] \\
\mathrm{hill}(x)&=0.14\,x^4-0.55\,x^2+0.22\,x+0.90,\qquad \mathrm{slope}(x)=\frac{d}{dx}\,\mathrm{hill}(x) \\
\mathrm{water\_energy}(r_1,r_2,\mathrm{cos\_theta})&=k_{\mathrm{bond}}(r_1-r_0)^2+k_{\mathrm{bond}}(r_2-r_0)^2+4.5\,(\mathrm{cos\_theta}+0.25)^2 \\
\mathrm{energy}(x)&=0.18\,(x-0.65)^4+0.42\,(x-0.65)^2-0.16\,x+0.55 \\
\mathrm{coziest}&=\arg\min_{x\in\mathbb R}\ \mathrm{energy}(x)
\end{aligned}
```

```sel
-- Rank 0 → Rank 3 Tensors
temp : R
wind : R[2]
M    : R[2, 2]
cloud : R[4, 4, 3]

-- Vector Fields, Gradients ('[x]), and Coupled Springs
vel(x, y) = [-swirl * y, swirl * x]
hill(x)   = 0.14 * x^4 - 0.55 * x^2 + 0.22 * x + 0.90
slope(x)  = '[x] hill(x)
water_energy(r1, r2, cos_theta) = k_bond * (r1 - r0)^2 + k_bond * (r2 - r0)^2 + 4.5 * (cos_theta + 0.25)^2

-- Nature's @ Selection Secret (solved & witnessed via L-BFGS -> x* = 0.835045)
energy(x) = 0.18 * (x - 0.65)^4 + 0.42 * (x - 0.65)^2 - 0.16 * x + 0.55
coziest   = @[x: R] energy(x)
coziest via lbfgs
```

---

## Built for Bedtime, Classrooms, Tablets, and Paper

- **🧸 Kid Mode & 🔭 Parent / Scientist Mode** — Read gentle four-line rhyming stanzas, then flip open the live `.sel` card to explore ranks, norms, determinants, derivatives, and `argmin` witnesses.
- **🔊 Read Aloud Narrator** — Built-in Web Speech storybook narration with automatic stop on page turn or tab close.
- **🖨️ Print Book (`@media print`)** — Click **Print Book** to lay out the cover and all 8 illustrated spreads onto crisp, ink-friendly paper or PDF pages.
- **⌨️ Tactile Everywhere** — Flip pages with `←` / `→` arrow keys, page dots, or touch swipes on phone, iPad, or desktop. Press `Tab` to reach a toy and move it with the same arrow keys. It needs zero build step and zero external dependencies.

---

## Run & Verify Locally

```bash
# Run mathematical, asset, OWL spec link, and headless browser tests
node --test tests/*.test.mjs

# Read the book: open viewer/index.html, or serve it
npx serve viewer
```

The tests also run `sel/book.sel` itself, which needs `pip install selection-calculus`. Without it, that one check is skipped on your machine; CI always runs it.

Architecture and behavioral invariants live in [`owl/product.md`](owl/product.md) and [`owl/constraints.md`](owl/constraints.md).

## License

MIT © James Couch ([`LICENSE`](LICENSE))

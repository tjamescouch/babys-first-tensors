/**
 * Baby's First Tensors — Lowered Selection Calculus (.sel) Mathematical Kernel
 *
 * Every function in this file mirrors `sel/book.sel` 1:1. `tests/sel.test.mjs` runs
 * that file with the Selection Calculus runtime and compares the two (< 1e-6).
 *
 * This is a plain script, not a module, because Chrome refuses to load modules
 * from a file on disk. It puts its functions on `globalThis.SelEngine`.
 */
(() => {
"use strict";

// ----------------------------------------------------------------------------
// Page 1: Rank 0 (A Scalar) — One Little Number
// temp : R
// temp = 310.0
// lantern_glow(T) = (T - 260.0) / 90.0
// ----------------------------------------------------------------------------
const DEFAULT_TEMP = 310.0;

function lanternGlow(T) {
  return (T - 260.0) / 90.0;
}

function clampTemp(T) {
  return Math.max(260.0, Math.min(350.0, Number(T)));
}

// ----------------------------------------------------------------------------
// Page 2: Rank 1 (A Vector) — An Arrow That Knows Where To Go
// wind : R[2]
// wind = [1.8, 1.4]
// wind_speed(w) = ||w||
// kite_pos(w) = 0.72 * w
// ----------------------------------------------------------------------------
const DEFAULT_WIND = [1.8, 1.4];

function windSpeed(w) {
  return Math.hypot(w[0], w[1]);
}

function kitePos(w) {
  return [0.72 * w[0], 0.72 * w[1]];
}

// ----------------------------------------------------------------------------
// Page 3: Rank 2 (A Matrix) — A Quilt Full of Squares
// M : R[2, 2]
// M = [[1.15, 0.25], [-0.10, 1.05]]
// quilt_step(A, p) = A p
// quilt_area(A) = A[0, 0] * A[1, 1] - A[0, 1] * A[1, 0]
// ----------------------------------------------------------------------------
const DEFAULT_MATRIX = [
  [1.15, 0.25],
  [-0.10, 1.05],
];

function quiltStep(A, p) {
  return [
    A[0][0] * p[0] + A[0][1] * p[1],
    A[1][0] * p[0] + A[1][1] * p[1],
  ];
}

function quiltArea(A) {
  return A[0][0] * A[1][1] - A[0][1] * A[1][0];
}

// ----------------------------------------------------------------------------
// Page 4: Rank 3 (A 3D Tensor) — A Cube Made of Clouds
// cloud : R[4, 4, 3]
// cloud_puff(x, y, z) = exp(-0.45 * ((x - 1.5)^2 + (y - 1.5)^2 + (z - 1.0)^2))
// cloud_shear(x, z, shear) = x + shear * z
// ----------------------------------------------------------------------------
function cloudPuff(x, y, z) {
  const dx = x - 1.5;
  const dy = y - 1.5;
  const dz = z - 1.0;
  return Math.exp(-0.45 * (dx * dx + dy * dy + dz * dz));
}

function cloudShear(x, z, shear) {
  return x + shear * z;
}

function buildCloudTensor() {
  const tensor = [];
  for (let x = 0; x < 4; x++) {
    const plane = [];
    for (let y = 0; y < 4; y++) {
      const col = [];
      for (let z = 0; z < 3; z++) {
        col.push(cloudPuff(x, y, z));
      }
      plane.push(col);
    }
    tensor.push(plane);
  }
  return tensor;
}

// ----------------------------------------------------------------------------
// Page 5: Tensor Fields — An Ocean of Arrows Everywhere
// swirl : R
// swirl = 1.1
// vel(x, y) = [-swirl * y, swirl * x]
// ----------------------------------------------------------------------------
const DEFAULT_SWIRL = 1.1;

function velField(x, y, swirl = DEFAULT_SWIRL) {
  return [-swirl * y, swirl * x];
}

// stir(x, y, sx, sy) = 1.3 * exp(-1.8 * ((x - sx)^2 + (y - sy)^2)) * [-(y - sy), x - sx]
function stir(x, y, sx, sy) {
  const dx = x - sx;
  const dy = y - sy;
  const push = 1.3 * Math.exp(-1.8 * (dx * dx + dy * dy));
  return [-push * dy, push * dx];
}

// pond(x, y, sx, sy) = vel(x, y) + stir(x, y, sx, sy)
function pond(x, y, sx, sy, swirl = DEFAULT_SWIRL) {
  const v = velField(x, y, swirl);
  const s = stir(x, y, sx, sy);
  return [v[0] + s[0], v[1] + s[1]];
}

// ashore(p) = min(1, bank / ||p||) * p
const BANK = 1.4;

function ashore(p) {
  const r = Math.hypot(p[0], p[1]);
  const k = r > BANK ? BANK / r : 1;
  return [k * p[0], k * p[1]];
}

/**
 * Carries a floating thing along `flow` for `dt` seconds. The step is fourth order,
 * so a boat in still-turning water keeps its distance from the middle.
 */
function sail([x, y], flow, dt) {
  const k1 = flow(x, y);
  const k2 = flow(x + (dt / 2) * k1[0], y + (dt / 2) * k1[1]);
  const k3 = flow(x + (dt / 2) * k2[0], y + (dt / 2) * k2[1]);
  const k4 = flow(x + dt * k3[0], y + dt * k3[1]);
  return ashore([
    x + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    y + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
  ]);
}

// ----------------------------------------------------------------------------
// Page 6: Slopes & Gradients ('[x]) — Which Way Is Downhill?
// hill(x) = 0.14 * x^4 - 0.55 * x^2 + 0.22 * x + 0.90
// slope(x) = '[x] hill(x)
// downhill_push(x) = -('[x] hill(x))
// ----------------------------------------------------------------------------
function hill(x) {
  return 0.14 * Math.pow(x, 4) - 0.55 * (x * x) + 0.22 * x + 0.90;
}

function slope(x) {
  return 0.56 * Math.pow(x, 3) - 1.10 * x + 0.22;
}

function downhillPush(x) {
  return -slope(x);
}

// ----------------------------------------------------------------------------
// Page 7: Springs & Molecules — Everything Is Balls on Springs
// k_bond : R = 12.0
// r0 : R = 1.15
// spring_energy(r) = k_bond * (r - r0)^2
// water_energy(r1, r2, cos_theta) = k_bond * (r1 - r0)^2 + k_bond * (r2 - r0)^2 + 4.5 * (cos_theta + 0.25)^2
// ----------------------------------------------------------------------------
const K_BOND = 12.0;
const R0_BOND = 1.15;

function springEnergy(r) {
  const dr = r - R0_BOND;
  return K_BOND * dr * dr;
}

function waterEnergy(r1, r2, cosTheta) {
  const d1 = r1 - R0_BOND;
  const d2 = r2 - R0_BOND;
  const da = cosTheta + 0.25; // equilibrium ~104.5 deg => cos(104.48 deg) = -0.25
  return K_BOND * d1 * d1 + K_BOND * d2 * d2 + 4.5 * da * da;
}

function computeMoleculeMetrics(oxygen, h1, h2) {
  const v1 = [h1[0] - oxygen[0], h1[1] - oxygen[1]];
  const v2 = [h2[0] - oxygen[0], h2[1] - oxygen[1]];
  const r1 = Math.max(1e-4, Math.hypot(v1[0], v1[1]));
  const r2 = Math.max(1e-4, Math.hypot(v2[0], v2[1]));
  const cosTheta = Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (r1 * r2)));
  const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI;
  const energy = waterEnergy(r1, r2, cosTheta);
  return { r1, r2, cosTheta, angleDeg, energy };
}

// ----------------------------------------------------------------------------
// Page 8: The @ Secret (Selection) — Nature Picks the Comfiest Valley
// energy(x) = 0.18 * (x - 0.65)^4 + 0.42 * (x - 0.65)^2 - 0.16 * x + 0.55
// coziest = @[x: R] energy(x)
// coziest via lbfgs
// ----------------------------------------------------------------------------
function valleyEnergy(x) {
  const u = x - 0.65;
  return 0.18 * Math.pow(u, 4) + 0.42 * (u * u) - 0.16 * x + 0.55;
}

function valleyGradient(x) {
  const u = x - 0.65;
  return 0.72 * Math.pow(u, 3) + 0.84 * u - 0.16;
}

function valleyHessian(x) {
  const u = x - 0.65;
  return 2.16 * (u * u) + 0.84;
}

/**
 * Solves `coziest = @[x: R] energy(x)` via damped Newton / L-BFGS 1D witness,
 * matching `python -m sel run sel/book.sel` -> x = 0.835045, objective = 0.430985.
 */
function solveCoziestSelection(x0 = -1.1) {
  let x = x0;
  let iterations = 0;
  for (let i = 0; i < 32; i++) {
    const g = valleyGradient(x);
    if (Math.abs(g) < 1e-12) break;
    const h = Math.max(1e-6, valleyHessian(x));
    x -= g / h;
    iterations = i + 1;
  }
  return {
    x,
    objective: valleyEnergy(x),
    gradNorm: Math.abs(valleyGradient(x)),
    iterations,
  };
}

// ----------------------------------------------------------------------------
// Canonical Book Metadata for All 8 Spreads
// ----------------------------------------------------------------------------
const BOOK_SPREADS = [
  {
    page: 1,
    rankBadge: "Rank 0 · Scalar",
    shapeBadge: "temp : ℝ",
    title: "One Little Number",
    subtitle: "A cozy glowing scalar in a starry night cabin",
    image: "art/page1.png",
    imageAlt: "Mid-century woodblock illustration of a warm golden lantern and steaming coral cocoa mug on a cabin windowsill under a starry sky",
    rhyme: [
      "Outside the pine trees whisper low beneath a starry sky,",
      "Inside one golden lantern glows as cocoa steam curls high.",
      "Just ONE warm number tells us how the cozy cabin feels—",
      "Slide up the warmth and watch the stars spin brighter on their wheels!"
    ],
    kidPrompt: "Slide up the warmth to make the lantern glow!",
    scientistNote: "A Rank-0 tensor has zero axes and 3^0 = 1 component: a single real scalar T ∈ ℝ. Temperature, mass, and energy at a point are scalars—magnitude without direction.",
    selSnippet: `temp : R\ntemp = 310.0\nlantern_glow(T) = (T - 260.0) / 90.0`,
    selUnicode: `temp : ℝ  ·  lantern_glow(T) = (T − 260) / 90`,
  },
  {
    page: 2,
    rankBadge: "Rank 1 · Vector",
    shapeBadge: "wind : ℝ[2]",
    title: "An Arrow That Knows Where To Go",
    subtitle: "Two numbers holding hands to fly a paper kite",
    image: "art/page2.png",
    imageAlt: "Mid-century woodblock illustration of a coral-red diamond paper kite with a golden ribbon tail soaring above seafoam ocean waves",
    rhyme: [
      "One number says how warm we are, and that is mighty fine,",
      "Yet flying high a paper kite needs MORE than just a line!",
      "How far across? How high aloft above the seafoam spray?",
      "Two numbers make an ARROW—pointing where the breezes play!"
    ],
    kidPrompt: "Pull the arrow and watch the kite fly!",
    scientistNote: "A Rank-1 tensor in 2D packs two components wind = [wx, wy] ∈ ℝ[2]. Its Euclidean norm ‖wind‖ = √(wx² + wy²) gives wind speed while its ratio gives heading.",
    selSnippet: `wind : R[2]\nwind = [1.8, 1.4]\nwind_speed(w) = ||w||\nkite_pos(w) = 0.72 * w`,
    selUnicode: `wind : ℝ[2]  ·  speed = ‖wind‖  ·  kite = 0.72 · wind`,
  },
  {
    page: 3,
    rankBadge: "Rank 2 · Matrix",
    shapeBadge: "M : ℝ[2, 2]",
    title: "A Quilt Full of Squares",
    subtitle: "Four numbers in a box that stretch, spin, and mirror a house",
    image: "art/page3.png",
    imageAlt: "Mid-century woodblock illustration of a colorful geometric patchwork quilt on a meadow tilting a wooden storybook house beside a mirror",
    rhyme: [
      "Lay down a quilt of colored squares across the meadow floor,",
      "Put two bright arrows side by side—now count the numbers: FOUR!",
      "Tug gently on the corners and the little house will lean,",
      "Or flip it like a magic mirror dancing on the green!"
    ],
    kidPrompt: "Pull the two bright arrows to make the little house lean!",
    scientistNote: "A Rank-2 tensor M ∈ ℝ[2, 2] maps every input vector p to A p (Einstein contraction y[i] = M[i, j] p[j]). Its determinant det(M) = a·d − b·c measures how each quilt square's area scales (negative flips like a mirror!).",
    selSnippet: `M : R[2, 2]\nM = [[1.15, 0.25], [-0.10, 1.05]]\nquilt_step(A, p) = A p\nquilt_area(A) = A[0, 0] * A[1, 1] - A[0, 1] * A[1, 0]`,
    selUnicode: `y[i] = M[i, j] p[j]  ·  det(M) = M[0,0]·M[1,1] − M[0,1]·M[1,0]`,
  },
  {
    page: 4,
    rankBadge: "Rank 3 · 3D Tensor",
    shapeBadge: "cloud : ℝ[4, 4, 3]",
    title: "A Cube Made of Clouds",
    subtitle: "Three addresses in the sky—east, north, and high!",
    image: "art/page4.png",
    imageAlt: "Mid-century woodblock illustration of three stacked geometric layers of golden and cream clouds floating over a tiny seafoam mountain island",
    rhyme: [
      "Above the tiny island where the seafoam breakers sigh,",
      "The fluffy clouds stack layer-deep into the starry sky.",
      "Step east, step north, then climb upstairs where golden breezes blow—",
      "Three numbers name each cloudy puff above the sea below!"
    ],
    kidPrompt: "Turn the clouds with your finger, then make the wind blow!",
    scientistNote: "Stacking 2D matrices along a third altitude axis builds a Rank-3 tensor cloud[x, y, z] ∈ ℝ[4, 4, 3] with 48 puff densities—the exact building block of weather grids, MRI volumes, and RGB image feature maps.",
    selSnippet: `cloud : R[4, 4, 3]\ncloud_puff(x, y, z) = exp(-0.45 * ((x - 1.5)^2 + (y - 1.5)^2 + (z - 1.0)^2))\ncloud_shear(x, z, shear) = x + shear * z`,
    selUnicode: `cloud : ℝ[4, 4, 3]  ·  x' = x + shear · z`,
  },
  {
    page: 5,
    rankBadge: "Tensor Field",
    shapeBadge: "vel : ℝ[2] → ℝ[2]",
    title: "An Ocean of Arrows Everywhere",
    subtitle: "Paper boats and fireflies swirling across a twilight pond",
    image: "art/page5.png",
    imageAlt: "Mid-century woodblock illustration of folded paper boats and glowing golden fireflies swirling in a gentle whirlpool on a twilight pond",
    rhyme: [
      "What happens when EVERY drop of water gets an arrow of its own?",
      "A whirlpool hums across the pond where fireflies have flown!",
      "Fold up a tiny paper boat and set it on the stream—",
      "Each arrow whispers, 'Turn this way!' inside the starry dream."
    ],
    kidPrompt: "Stir the pond with your finger to make the boats sail!",
    scientistNote: "A tensor field assigns a tensor to every point in space: here vel(x, y) = [−swirl·y, swirl·x] maps each coordinate (x, y) ∈ ℝ² to a tangent velocity vector, generating divergence-free rotational flow. A finger adds stir(x, y, sx, sy), a second small whirl centred where it touches.",
    selSnippet: `swirl : R\nswirl = 1.1\nvel(x, y) = [-swirl * y, swirl * x]\nstir(x, y, sx, sy) = 1.3 * exp(-1.8 * ((x - sx)^2 + (y - sy)^2)) * [-(y - sy), x - sx]\npond(x, y, sx, sy) = vel(x, y) + stir(x, y, sx, sy)`,
    selUnicode: `vel : ℝ[2] → ℝ[2]  ·  vel(x, y) = [−swirl · y, swirl · x]`,
  },
  {
    page: 6,
    rankBadge: "Calculus · '[x]",
    shapeBadge: "slope(x) = ∇[x] hill(x)",
    title: "Which Way Is Downhill?",
    subtitle: "A glass marble feeling the exact slope beneath its feet",
    image: "art/page6.png",
    imageAlt: "Mid-century woodblock illustration of a swirled coral and gold glass marble rolling down a striped seafoam hillside under crescent moon and stars",
    rhyme: [
      "A shiny marble on a hill doesn't carry round a map,",
      "It doesn't peek ten miles ahead across the valley gap.",
      "It only feels the TILT right here beneath its glassy toes—",
      "And opposite that uphill slant is down the marble goes!"
    ],
    kidPrompt: "Put the marble on the hill, then let it go!",
    scientistNote: "In Selection Calculus, '[x] hill(x) computes the exact gradient ∇_x hill(x). Because the gradient points steepest uphill, nature (and gradient descent!) pushes along −'[x] hill(x).",
    selSnippet: `hill(x) = 0.14 * x^4 - 0.55 * x^2 + 0.22 * x + 0.90\nslope(x) = '[x] hill(x)\ndownhill_push(x) = -('[x] hill(x))`,
    selUnicode: `slope(x) = ∇[x] hill(x)  ·  push(x) = −∇[x] hill(x)`,
  },
  {
    page: 7,
    rankBadge: "Coupled Tensors",
    shapeBadge: "E(r) = k · (r − r₀)²",
    title: "Everything Is Balls on Springs",
    subtitle: "Three wooden atoms boinging into a happy water molecule",
    image: "art/page7.png",
    imageAlt: "Mid-century woodblock illustration of a coral wooden sphere linked by two coiled brass springs to two seafoam spheres like a water molecule",
    rhyme: [
      "Zoom deep inside your cocoa mug—what secret will you see?",
      "Bright little atoms linked by springs, all bouncing merrily!",
      "Stretch out a spring too far apart, or squish it way too tight,",
      "Boing-boing! It settles back again where every bond feels right."
    ],
    kidPrompt: "Pull one little ball, then let go and watch it boing!",
    scientistNote: "Molecules minimize potential energy over coupled position vectors: harmonic bond springs k·(r − r₀)² plus angular repulsion relax H₂O toward r₀ = 1.15 and its ~104.5° bond angle via −∇E.",
    selSnippet: `k_bond : R\nk_bond = 12.0\nr0 : R\nr0 = 1.15\nwater_energy(r1, r2, cos_theta) = k_bond * (r1 - r0)^2 + k_bond * (r2 - r0)^2 + 4.5 * (cos_theta + 0.25)^2`,
    selUnicode: `E(r₁, r₂, θ) = k(r₁ − r₀)² + k(r₂ − r₀)² + 4.5(cos θ + 0.25)²`,
  },
  {
    page: 8,
    rankBadge: "Selection · @",
    shapeBadge: "coziest = @[x: ℝ] energy(x)",
    title: "Nature Picks the Comfiest Valley",
    subtitle: "The @ secret tying raindrops, molecules, stars, and sleeping foxes together",
    image: "art/page8.png",
    imageAlt: "Mid-century woodblock illustration of a peaceful coral-red fox curled up fast asleep at the very bottom of a golden and seafoam valley under constellations",
    rhyme: [
      "The raindrop finds the ocean bed, the spring finds quiet rest,",
      "The sleepy little russet fox curls where the valley's best.",
      "One tiny symbol—@—says 'Pick the comfiest spot below!'",
      "And now YOU speak the secret math that makes the whole world go."
    ],
    kidPrompt: "Put the sleepy fox on the hill and watch her find the comfiest spot!",
    scientistNote: "Selection Calculus writes optimization the way nature does: coziest = @[x: R] energy(x) declares WHAT is chosen (argmin_x energy(x)), while `coziest via lbfgs` produces a verified witness (x* = 0.835045, ‖∇E‖ = 3.09e-15).",
    selSnippet: `energy(x) = 0.18 * (x - 0.65)^4 + 0.42 * (x - 0.65)^2 - 0.16 * x + 0.55\ncoziest = @[x: R] energy(x)\ncoziest via lbfgs`,
    selUnicode: `coziest = argmin[x: ℝ] energy(x)  →  x* = 0.835045 (E* = 0.430985)`,
  },
];

globalThis.SelEngine = {
  DEFAULT_TEMP,
  lanternGlow,
  clampTemp,
  DEFAULT_WIND,
  windSpeed,
  kitePos,
  DEFAULT_MATRIX,
  quiltStep,
  quiltArea,
  cloudPuff,
  cloudShear,
  buildCloudTensor,
  DEFAULT_SWIRL,
  velField,
  stir,
  pond,
  BANK,
  ashore,
  sail,
  hill,
  slope,
  downhillPush,
  K_BOND,
  R0_BOND,
  springEnergy,
  waterEnergy,
  computeMoleculeMetrics,
  valleyEnergy,
  valleyGradient,
  valleyHessian,
  solveCoziestSelection,
  BOOK_SPREADS,
};
})();

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import "../viewer/sel-engine.js";

const {
  BOOK_SPREADS,
  DEFAULT_TEMP,
  lanternGlow,
  DEFAULT_WIND,
  windSpeed,
  kitePos,
  DEFAULT_MATRIX,
  quiltStep,
  quiltArea,
  cloudPuff,
  cloudShear,
  buildCloudTensor,
  velField,
  BANK,
  ashore,
  sail,
  hill,
  slope,
  downhillPush,
  springEnergy,
  waterEnergy,
  computeMoleculeMetrics,
  valleyEnergy,
  valleyGradient,
  solveCoziestSelection,
} = globalThis.SelEngine;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("sel/book.sel contains all 8 canonical Selection Calculus definitions", () => {
  const selPath = path.join(ROOT, "sel", "book.sel");
  assert.ok(fs.existsSync(selPath), "sel/book.sel must exist");
  const src = fs.readFileSync(selPath, "utf8");

  const requiredTokens = [
    "temp : R",
    "lantern_glow(T) = (T - 260.0) / 90.0",
    "wind : R[2]",
    "wind_speed(w) = ||w||",
    "M : R[2, 2]",
    "quilt_step(A, p) = A p",
    "cloud : R[4, 4, 3]",
    "vel(x, y) = [-swirl * y, swirl * x]",
    "slope(x) = '[x] hill(x)",
    "water_energy(r1, r2, cos_theta)",
    "coziest = @[x: R] energy(x)",
    "coziest via lbfgs",
  ];
  for (const tok of requiredTokens) {
    assert.ok(src.includes(tok), `sel/book.sel missing expected formula: ${tok}`);
  }
});

test("Lowered .sel mathematical evaluators match analytical & Selection Calculus witnesses (< 1e-6)", () => {
  // Page 1: Scalar
  assert.equal(DEFAULT_TEMP, 310.0);
  assert.ok(Math.abs(lanternGlow(310.0) - 50 / 90) < 1e-9);
  assert.equal(lanternGlow(260.0), 0);
  assert.equal(lanternGlow(350.0), 1);

  // Page 2: Vector
  assert.ok(Math.abs(windSpeed([3, 4]) - 5) < 1e-9);
  const kp = kitePos(DEFAULT_WIND);
  assert.ok(Math.abs(kp[0] - 0.72 * 1.8) < 1e-9);
  assert.ok(Math.abs(kp[1] - 0.72 * 1.4) < 1e-9);

  // Page 3: Matrix contraction & determinant
  const p = quiltStep(DEFAULT_MATRIX, [1, 1]);
  assert.ok(Math.abs(p[0] - 1.40) < 1e-9);
  assert.ok(Math.abs(p[1] - 0.95) < 1e-9);
  assert.ok(Math.abs(quiltArea([[1, 0], [0, 1]]) - 1) < 1e-9);
  assert.ok(Math.abs(quiltArea([[-1, 0], [0, 1]]) - (-1)) < 1e-9);

  // Page 4: Rank-3 Cloud Tensor [4, 4, 3]
  const cloud = buildCloudTensor();
  assert.equal(cloud.length, 4);
  assert.equal(cloud[0].length, 4);
  assert.equal(cloud[0][0].length, 3);
  assert.ok(Math.abs(cloudPuff(1.5, 1.5, 1.0) - 1.0) < 1e-9);
  assert.ok(Math.abs(cloudShear(2.0, 2.0, 0.35) - 2.7) < 1e-9);

  // Page 5: Vector Field orthogonality (x · vel(x, y) == 0)
  const [vx, vy] = velField(1.2, -0.7, 1.1);
  assert.ok(Math.abs(1.2 * vx + (-0.7) * vy) < 1e-12, "rotational field must be orthogonal to radius");

  // Page 6: Exact gradient '[x] hill(x) matches central finite difference
  for (const x of [-1.6, -0.4, 0.25, 1.35]) {
    const eps = 1e-6;
    const fd = (hill(x + eps) - hill(x - eps)) / (2 * eps);
    assert.ok(Math.abs(slope(x) - fd) < 1e-7, `slope(${x}) mismatch vs finite diff`);
    assert.equal(downhillPush(x), -slope(x));
  }

  // Page 7: Water molecule equilibrium energy == 0 at r1 = r2 = 1.15, cos(theta) = -0.25
  assert.equal(springEnergy(1.15), 0);
  assert.ok(waterEnergy(1.15, 1.15, -0.25) < 1e-12);
  const half = Math.acos(-0.25) / 2;
  const eq = computeMoleculeMetrics(
    [0, 0],
    [-1.15 * Math.sin(half), 1.15 * Math.cos(half)],
    [1.15 * Math.sin(half), 1.15 * Math.cos(half)]
  );
  assert.ok(eq.energy < 1e-9);

  // Page 8: @ Selection witness matches `python -m sel run sel/book.sel`
  // Official sel L-BFGS witness: x = 0.835045, objective = 0.430985
  const sol = solveCoziestSelection(-1.0);
  assert.ok(Math.abs(sol.x - 0.835045) < 1e-5, `expected x* ≈ 0.835045, got ${sol.x}`);
  assert.ok(Math.abs(sol.objective - 0.430985) < 1e-5, `expected E* ≈ 0.430985, got ${sol.objective}`);
  assert.ok(Math.abs(valleyGradient(sol.x)) < 1e-10);
  assert.ok(valleyEnergy(sol.x) < valleyEnergy(0.0));
});

test("All 8 storybook spreads, PNG plates, hero banner (1280x640), and HTML assets exist with zero broken links", () => {
  assert.equal(BOOK_SPREADS.length, 8);

  const heroPath = path.join(ROOT, "viewer", "hero.png");
  assert.ok(fs.existsSync(heroPath), "viewer/hero.png must exist");
  const heroBuf = fs.readFileSync(heroPath);
  // PNG signature + IHDR width/height check
  assert.equal(heroBuf.readUInt32BE(0), 0x89504e47, "hero.png must be a valid PNG");
  assert.equal(heroBuf.readUInt32BE(16), 1280, "hero.png width must be 1280");
  assert.equal(heroBuf.readUInt32BE(20), 640, "hero.png height must be 640");

  for (let i = 0; i < 8; i++) {
    const spread = BOOK_SPREADS[i];
    assert.equal(spread.page, i + 1);
    assert.equal(spread.rhyme.length, 4);
    const imgPath = path.join(ROOT, "viewer", spread.image);
    assert.ok(fs.existsSync(imgPath), `Missing illustration plate: ${spread.image}`);
    const buf = fs.readFileSync(imgPath);
    assert.equal(buf.readUInt32BE(0), 0x89504e47, `${spread.image} must be a valid PNG`);
    assert.ok(buf.length > 50_000, `${spread.image} should be non-trivial artwork`);
  }

  // Verify local links in viewer/index.html
  const html = fs.readFileSync(path.join(ROOT, "viewer", "index.html"), "utf8");
  for (const attrMatch of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const ref = attrMatch[1];
    if (ref.startsWith("http") || ref.startsWith("data:") || ref.startsWith("#")) continue;
    const target = path.join(ROOT, "viewer", ref);
    assert.ok(fs.existsSync(target), `Broken asset reference in viewer/index.html: ${ref}`);
  }
});

test("OWL specification and README relative links resolve cleanly", () => {
  const owl = path.join(ROOT, "owl");
  const mdFiles = [
    path.join(ROOT, "README.md"),
    ...fs.readdirSync(owl, { recursive: true }).filter((f) => f.endsWith(".md")).map((f) => path.join(owl, f)),
  ];
  assert.ok(mdFiles.includes(path.join(owl, "series.md")));

  for (const file of mdFiles) {
    const content = fs.readFileSync(file, "utf8");
    const dir = path.dirname(file);

    for (const m of content.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
      const rawTarget = m[1].trim().split("#")[0];
      if (!rawTarget || rawTarget.startsWith("http://") || rawTarget.startsWith("https://") || rawTarget.startsWith("mailto:")) {
        continue;
      }
      const resolved = path.resolve(dir, rawTarget);
      assert.ok(
        fs.existsSync(resolved),
        `Broken relative link '${rawTarget}' in ${path.relative(ROOT, file)}`
      );
    }
  }
});

test("Each toy prompt is one short sentence in words the page has shown or a four-year-old knows", () => {
  const known = new Set(
    ("a ball boats fly find fox go happy her hill it let little make marble on one or pull put sail sleepy spot stir the then to turn two " +
      "watch wind with and your finger blow you").split(" ")
  );
  const words = (text) => text.toLowerCase().match(/[a-z]+/g);
  for (const spread of BOOK_SPREADS) {
    assert.match(spread.kidPrompt, /^[^.!?]+[.!?]$/, `page ${spread.page}: one sentence`);
    const rhymed = new Set(words(spread.rhyme.join(" ")));
    const strange = words(spread.kidPrompt).filter((w) => !known.has(w) && !rhymed.has(w) && !rhymed.has(`${w}s`));
    assert.deepEqual(strange, [], `page ${spread.page}`);
  }
});

test("A boat in still-turning water stays the same distance out, and the bank holds a stirred one", () => {
  for (const swirl of [-2.2, 1.1, 2.2]) {
    let boat = [1.05, 0.15];
    for (let i = 0; i < 60 * 60 * 5; i++) boat = sail(boat, (x, y) => velField(x, y, swirl), 0.55 / 60);
    assert.ok(Math.abs(Math.hypot(...boat) - Math.hypot(1.05, 0.15)) < 1e-5);
  }
  assert.ok(Math.abs(Math.hypot(...ashore([3, -4])) - BANK) < 1e-12);
  assert.deepEqual(ashore([0, 0]), [0, 0]);
});

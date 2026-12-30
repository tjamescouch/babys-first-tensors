// Runs sel/book.sel with the real Selection Calculus runtime and checks the browser's maths against it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import "../viewer/sel-engine.js";
import "../viewer/primes.js";

const E = globalThis.SelEngine;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PYTHON = process.env.SEL_PYTHON || "python3";

const hasSel = spawnSync(PYTHON, ["-c", "from sel import Program"]).status === 0;
// Never quietly skipped where it counts: CI must have the runtime
const skip = hasSel || process.env.CI ? false : "needs `pip install selection-calculus` (or SEL_PYTHON)";

/** Checks pairs of [what to ask sel, what the browser says], each within 1e-6. */
function agree(file, pairs) {
  const out = spawnSync(PYTHON, [path.join(ROOT, "tests", "run_sel.py")], {
    input: JSON.stringify({ file: path.join(ROOT, "sel", file), ask: pairs.map(([ask]) => ask) }),
    encoding: "utf8",
  });
  assert.equal(out.status, 0, `sel could not run ${file}:\n${out.stderr}`);
  JSON.parse(out.stdout).forEach((fromSel, i) => {
    const [ask, ours] = pairs[i];
    const a = [fromSel].flat(9);
    const b = [ours].flat(9);
    assert.equal(a.length, b.length, `${ask} has another shape`);
    a.forEach((v, k) => assert.ok(Math.abs(v - b[k]) < 1e-6, `${ask}: sel says ${v}, the book says ${b[k]}`));
  });
}

test("sel/book.sel, run by sel, agrees with the browser on every page", { skip }, () => {
  const pairs = [
    ["temp", E.DEFAULT_TEMP],
    ["wind", E.DEFAULT_WIND],
    ["M", E.DEFAULT_MATRIX],
    ["swirl", E.DEFAULT_SWIRL],
    ["k_bond", E.K_BOND],
    ["r0", E.R0_BOND],
    ["bank", E.BANK],
    ["quilt_area(M)", E.quiltArea(E.DEFAULT_MATRIX)],
    ["quilt_step(M, wind)", E.quiltStep(E.DEFAULT_MATRIX, E.DEFAULT_WIND)],
    ["wind_speed(wind)", E.windSpeed(E.DEFAULT_WIND)],
    ["kite_pos(wind)", E.kitePos(E.DEFAULT_WIND)],
    ["coziest", E.solveCoziestSelection(-1).x],
    ["energy(coziest)", E.solveCoziestSelection(-1).objective],
  ];
  for (const T of [260, 273, 342, 350]) pairs.push([`lantern_glow(${T})`, E.lanternGlow(T)]);
  E.buildCloudTensor().forEach((plane, x) =>
    plane.forEach((column, y) => column.forEach((puff, z) => pairs.push([`cloud_puff(${x}, ${y}, ${z})`, puff])))
  );
  for (const [x, y] of [[1.05, 0.15], [-0.85, 0.65], [-0.35, -1.1]]) {
    pairs.push([`vel(${x}, ${y})`, E.velField(x, y)]);
    pairs.push([`stir(${x}, ${y}, 0.3, -0.2)`, E.stir(x, y, 0.3, -0.2)]);
    pairs.push([`pond(${x}, ${y}, 0.3, -0.2)`, E.pond(x, y, 0.3, -0.2)]);
    pairs.push([`ashore(1.5 * vel(${x}, ${y}))`, E.ashore(E.velField(x, y).map((v) => 1.5 * v))]);
    pairs.push([`cloud_shear(${x}, 2, ${y})`, E.cloudShear(x, 2, y)]);
  }
  for (const x of [-1.9, -0.4, 0.204, 1.35]) {
    pairs.push([`hill(${x})`, E.hill(x)], [`slope(${x})`, E.slope(x)], [`downhill_push(${x})`, E.downhillPush(x)]);
    pairs.push([`energy(${x})`, E.valleyEnergy(x)]);
  }
  for (const [a, b, c] of [[1.15, 1.15, -0.25], [0.8, 1.6, 0.4], [2, 0.5, -1]]) {
    pairs.push([`water_energy(${a}, ${b}, ${c})`, E.waterEnergy(a, b, c)], [`spring_energy(${b})`, E.springEnergy(b)]);
  }
  agree("book.sel", pairs);
});

test("sel/primes.sel, run by sel, agrees with the browser for every number and every way of making rows", { skip }, () => {
  const P = globalThis.Primes;
  const pairs = [];
  for (let n = 2; n <= 24; n++) {
    pairs.push([`boxes(${n})`, P.boxes(n)], [`prime(${n})`, Number(P.isPrime(n))]);
    for (let rows = 1; rows <= 4; rows++) {
      pairs.push([`each(${n}, ${rows})`, P.each(n, rows)], [`left_over(${n}, ${rows})`, P.leftOver(n, rows)]);
      pairs.push([`box(${n}, ${rows})`, Number(P.isBox(n, rows))], [`wide(${n}, ${rows})`, Number(P.isWide(n, rows))]);
    }
  }
  agree("primes.sel", pairs);
});

test("Every formula card quotes its .sel file word for word", () => {
  for (const [file, spreads] of [["book.sel", E.BOOK_SPREADS], ["primes.sel", globalThis.Primes.PAGES]]) {
    const lines = new Set(fs.readFileSync(path.join(ROOT, "sel", file), "utf8").split("\n"));
    for (const { title, selSnippet } of spreads) {
      for (const line of selSnippet.split("\n")) assert.ok(lines.has(line), `"${title}" shows "${line}"`);
    }
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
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
  hill,
  slope,
  downhillPush,
  springEnergy,
  waterEnergy,
  computeMoleculeMetrics,
  valleyEnergy,
  valleyGradient,
  solveCoziestSelection,
} from "../viewer/sel-engine.mjs";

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
  const mdFiles = [
    path.join(ROOT, "README.md"),
    path.join(ROOT, "owl", "product.md"),
    path.join(ROOT, "owl", "constraints.md"),
    path.join(ROOT, "owl", "components", "illustrated-storybook.md"),
    path.join(ROOT, "owl", "components", "interactive-sel-sandboxes.md"),
    path.join(ROOT, "owl", "behaviors", "read-play-and-print.md"),
  ];

  for (const file of mdFiles) {
    assert.ok(fs.existsSync(file), `Expected markdown file missing: ${path.relative(ROOT, file)}`);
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

test("Headless Chrome loads viewer/index.html with zero console/page errors (if Chrome available)", async (t) => {
  const chromeCandidates = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
  ].filter(Boolean);

  const chromeBin = chromeCandidates.find((p) => fs.existsSync(p));
  if (!chromeBin) {
    t.skip("No Chrome/Chromium binary detected; skipping headless DOM check");
    return;
  }

  const viewerDir = path.join(ROOT, "viewer");
  const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".png": "image/png",
  };

  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    const rel = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
    const filePath = path.join(viewerDir, rel);
    if (!filePath.startsWith(viewerDir) || !fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  try {
    const result = await new Promise((resolve, reject) => {
      const proc = spawn(
        chromeBin,
        [
          "--headless=new",
          "--disable-gpu",
          "--no-sandbox",
          "--virtual-time-budget=2500",
          "--dump-dom",
          `http://127.0.0.1:${port}/#page-8`,
        ],
        { stdio: ["ignore", "pipe", "pipe"] }
      );

      let stdout = "";
      let stderr = "";
      proc.stdout.on("data", (d) => (stdout += d.toString()));
      proc.stderr.on("data", (d) => (stderr += d.toString()));
      proc.on("error", reject);
      proc.on("close", (code) => resolve({ code, stdout, stderr }));
    });

    assert.equal(result.code, 0, `Headless Chrome exited non-zero: ${result.stderr}`);
    assert.ok(
      result.stdout.includes("Nature Picks the Comfiest Valley"),
      "Expected Page 8 title to render dynamically via book-app.mjs"
    );
    assert.ok(
      !result.stderr.includes("Uncaught") && !result.stderr.includes("SyntaxError"),
      `Unexpected JS error in headless Chrome stderr: ${result.stderr}`
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

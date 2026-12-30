// Reads the book in a real headless Chrome, as a child, a keyboard reader and a screen reader would.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromeBin, openChrome, serve, sleep } from "./chrome.mjs";
import "../viewer/sel-engine.js";

const VIEWER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "viewer");
const options = { skip: chromeBin || process.env.CI ? false : "no Chrome or Chromium here" };

let chrome;
let site;
before(async () => {
  if (options.skip) return;
  site = await serve(VIEWER);
  chrome = await openChrome();
});
after(async () => {
  await chrome?.close();
  site?.close();
});

/** Opens a page, runs `body`, then checks that nothing was logged as an error. */
async function reading(hash, opts, body) {
  const page = await chrome.open(site.url + hash, opts);
  try {
    await body(page);
    assert.deepEqual(page.problems, []);
  } finally {
    await page.close();
  }
}

const text = (id) => `document.getElementById("${id}").textContent`;
const press = (id) => `document.getElementById("${id}").click()`;
const picture = `document.getElementById("toy-canvas").toDataURL()`;
/** Everything the page tells a screen reader from now on, in order */
const LISTEN = `
  window.heard = [];
  document.querySelectorAll("[aria-live], [role=status]").forEach((el) =>
    new MutationObserver(() => el.textContent.trim() && heard.push(el.textContent.trim()))
      .observe(el, { childList: true, characterData: true, subtree: true }));
  document.getElementById("toy-canvas").focus();`;
/** Lets a test run the page's clock by hand: step(frames) */
const CLOCK = `
  let now = 0, next = null;
  performance.now = () => now;
  window.requestAnimationFrame = (fn) => { next = fn; return 1; };
  window.step = (frames) => { for (let i = 0; i < frames; i++) { now += 1000 / 60; const fn = next; fn(now); } };`;
/** Where the pixels of one colour are on the canvas: their middle and how far the farthest is from the centre */
const FIND = (r, g, b) => `(() => {
  const c = document.getElementById("toy-canvas");
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let n = 0, sx = 0, sy = 0, far = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = 4 * (y * c.width + x);
    if (Math.abs(d[i] - ${r}) + Math.abs(d[i + 1] - ${g}) + Math.abs(d[i + 2] - ${b}) > 6) continue;
    n++; sx += x; sy += y; far = Math.max(far, Math.hypot(x - c.width / 2, y - c.height / 2));
  }
  return { n, x: sx / n, y: sy / n, far, w: c.width, h: c.height };
})()`;
const CORAL = FIND(0xe8, 0x6a, 0x58);

test("opens every page from a web server, past either end, and from a changed address", options, async () => {
  const titles = globalThis.SelEngine.BOOK_SPREADS.map((s) => s.title);
  for (const [hash, page] of [["", 1], ["#page-1", 1], ["#page-5", 5], ["#page-8", 8], ["#page-0", 1], ["#page-99", 8], ["#else", 1]]) {
    await reading(hash, {}, async (p) => assert.equal(await p.run(text("spread-title")), titles[page - 1], hash));
  }
  await reading("#page-2", {}, async (p) => {
    await p.run(`location.hash = "#page-6"`);
    await sleep(100);
    assert.equal(await p.run(text("spread-title")), titles[5]);
  });
});

/** A tiny second book, so the reader is tested with more than one */
const SECOND_BOOK = `
  window.dragged = 0;
  Reader.addBook({
    id: "second", title: "A Second Book", age: "3", tagline: "Two pages", coverSub: "", cover: "hero.png", coverAlt: "A cover",
    selFile: "sel/second.sel", witness: "",
    spreads: [1, 2].map((page) => ({ page, rankBadge: "", shapeBadge: "", title: "Second book, page " + page, subtitle: "", image: "hero.png",
      imageAlt: "A picture", rhyme: ["One"], kidPrompt: "Go!", scientistNote: "", selSnippet: "", selUnicode: "" })),
    toys: [0, 1].map(() => ({ name: "Toy", keys: "", move() {}, say: () => "Moved" })),
    mountControls() { document.getElementById("toy-controls").innerHTML = ""; }, drag() { dragged++; }, release() {}, letGoOfKeys() {}, draw() {},
  });`;

test("the shelf shows every book, youngest first, and one tap opens one with its own links and print", options, async () => {
  await reading("#shelf", {}, async (p) => {
    await p.run(`${SECOND_BOOK} location.hash = "#page-1"`);
    await sleep(80);
    await p.run(`document.querySelector('a[href="#shelf"]').click()`);
    await sleep(80);
    assert.deepEqual(await p.run(`[...document.querySelectorAll(".shelf-book")].map((a) => [a.querySelector("strong").textContent, a.querySelector(".shelf-age").textContent, a.querySelector("img").naturalWidth > 0])`), [
      ["A Second Book", "Age 3", true],
      ["Baby’s First Tensors", "Age 4", true],
      ["Baby’s First Primes", "Age 5", true],
    ]);
    assert.equal(await p.run(`document.getElementById("toy-canvas").checkVisibility()`), false);

    await p.run(`document.querySelector(".shelf-book").click()`);
    await sleep(80);
    assert.equal(await p.run("location.hash"), "#second/page-1");
    assert.equal(await p.run("document.title.startsWith('A Second Book')"), true);
    assert.equal(await p.run(`document.querySelectorAll(".page-dot").length`), 2);
    await p.run(press("btn-next"));
    assert.equal(await p.run("location.hash"), "#second/page-2");
    await p.drag("#toy-canvas", [0.5, 0.5], [0.6, 0.6]);
    assert.ok((await p.run("dragged")) > 0);
    assert.deepEqual(await p.run(`[...document.querySelectorAll(".print-spread h2")].map((h) => h.textContent)`), ["Second book, page 1", "Second book, page 2"]);

    for (const [hash, title] of [["#page-3", "A Quilt Full of Squares"], ["#second/page-99", "Second book, page 2"], ["#nobook/page-3", "One Little Number"]]) {
      await p.run(`location.hash = "${hash}"`);
      await sleep(80);
      assert.equal(await p.run(text("spread-title")), title, hash);
    }
    assert.equal(await p.run(`document.querySelectorAll(".print-spread").length`), 8, "only the open book prints");
  });
});

test("opens straight from disk", options, async () => {
  const p = await chrome.open(pathToFileURL(path.join(VIEWER, "index.html")).href + "#page-3");
  assert.equal(await p.run(text("spread-title")), "A Quilt Full of Squares");
  await p.run(press("btn-next"));
  assert.equal(await p.run("location.hash"), "#page-4");
  assert.deepEqual(p.problems, []);
  await p.close();
});

test("the kite flies at 0.72 of the wind arrow, as its formula says", options, async () => {
  await reading("#page-2", { calm: true }, async (p) => {
    for (const [i, wind] of [[0, [1.8, 1.4]], [2, [-1.2, 1.6]]]) {
      await p.run(`document.querySelectorAll("#toy-controls button")[${i}].click()`);
      await sleep(1500);
      const kite = await p.run(CORAL);
      const unit = Math.min(kite.w, kite.h) * 0.22;
      const x = (kite.x - kite.w * 0.22) / unit;
      const y = (kite.h * 0.72 - kite.y) / unit;
      // The kite is some 50 px tall and not quite even, so its middle is good to a few pixels
      assert.ok(Math.hypot(x - 0.72 * wind[0], y - 0.72 * wind[1]) < 0.06, `kite at ${x}, ${y} for wind ${wind}`);
    }
  });
});

test("boats keep their distance from the middle until stirred, and never leave the pond", options, async () => {
  await reading("#page-5", { before: CLOCK }, async (p) => {
    await p.run("step(1)");
    const start = await p.run(CORAL);
    await p.run("step(5 * 60 * 60)");
    const later = await p.run(CORAL);
    assert.ok(Math.abs(later.far / start.far - 1) < 0.03, `farthest boat went from ${start.far} to ${later.far} px`);

    await p.drag("#toy-canvas", [0.5, 0.5], [0.8, 0.3], { release: false });
    const changes = [];
    for (let i = 0; i < 20; i++) {
      await p.run("step(3 * 60)");
      const stirred = await p.run(CORAL);
      assert.ok(stirred.far < stirred.h * 0.52, "the bank keeps them in");
      changes.push(Math.abs(stirred.far / start.far - 1));
    }
    assert.ok(Math.max(...changes) > 0.05, "stirring moves them");
  });
});

test("with reduced motion nothing moves by itself, and a moved toy settles without bouncing", options, async () => {
  for (let page = 1; page <= 8; page++) {
    await reading(`#page-${page}`, { calm: true }, async (p) => {
      await sleep(300);
      const first = await p.run(picture);
      await sleep(400);
      assert.equal(await p.run(picture), first, `page ${page} moves by itself`);
    });
    await reading(`#page-${page}`, {}, async (p) => {
      const first = await p.run(picture);
      await sleep(300);
      const moves = (await p.run(picture)) !== first;
      // Pages 3 and 4 have nothing that moves alone, and page 6's marble waits to be let go
      assert.equal(moves, ![3, 4, 6].includes(page), `page ${page} without the setting`);
    });
  }
  // Each of these overshoots and comes back when motion is not reduced
  const numbers = `${text("witness-readout")}.match(/-?\\d+\\.\\d+/g).map(Number)`;
  for (const [hash, start, value] of [
    ["#page-6", `document.querySelector("[data-x='-1.7']").click(); ${press("p6-roll")}`, "[0]"],
    ["#page-7", press("p7-pluck"), "[4]"],
    ["#page-8", `document.querySelector("[data-fx='2.05']").click()`, "[0]"],
  ]) {
    const turns = async (calm) => {
      let count = 0;
      await reading(hash, { calm, before: CLOCK }, async (p) => {
        await p.run(`step(1); ${press("btn-mode-scientist")}; ${start}`);
        const path = await p.run(`(() => { const out = []; for (let i = 0; i < 900; i++) { step(1); out.push(${numbers}${value}); } return out; })()`);
        let way = 0;
        for (let i = 1; i < path.length; i++) {
          const d = Math.sign(path[i] - path[i - 1]);
          if (d && way && d !== way) count++;
          if (d) way = d;
        }
      });
      return count;
    };
    assert.equal(await turns(true), 0, `${hash} bounces`);
    if (hash !== "#page-7") assert.ok((await turns(false)) > 0, `${hash} should rock without the setting`);
  }
});

test("every toy can be moved to every edge with the arrow keys alone", options, async () => {
  // page, keys, what the grown-ups' readout must then say
  const trips = [
    [1, [["ArrowUp", 40]], /temp = 350\.0/],
    [1, [["ArrowDown", 40]], /temp = 260\.0/],
    [2, [["ArrowLeft", 60], ["ArrowDown", 40]], /\[-1\.25, 0\.15\]/],
    [2, [["ArrowRight", 60], ["ArrowUp", 40]], /\[2\.80, 2\.60\]/],
    [3, [["ArrowLeft", 40], ["ArrowDown", 40], [" ", 1], ["ArrowRight", 40], ["ArrowUp", 40]], /\[\[-1\.60, 1\.60\], \[-1\.60, 1\.60\]\]/],
    [6, [["ArrowRight", 50]], /x = 2\.00/],
    [6, [["ArrowLeft", 50]], /x = -2\.00/],
    [7, [["ArrowLeft", 40], ["ArrowDown", 40]], /r₁=2\.0/],
    [8, [["ArrowRight", 50]], /fox x = 2\.250/],
    [8, [["ArrowLeft", 50]], /fox x = -1\.050/],
  ];
  for (const [page, keys, expected] of trips) {
    await reading(`#page-${page}`, {}, async (p) => {
      await p.run(`${press("btn-mode-scientist")}; document.getElementById("toy-canvas").focus()`);
      for (const [key, times] of keys) await p.key(key, { times });
      await sleep(60);
      assert.match(await p.run(text("witness-readout")), expected, `page ${page}: ${JSON.stringify(keys)}`);
      assert.equal(await p.run("location.hash"), `#page-${page}`, "the toy's keys must not turn the page");
    });
  }
  // The clouds turn, and the pond is stirred
  for (const page of [4, 5]) {
    await reading(`#page-${page}`, { calm: true }, async (p) => {
      await p.run(`document.getElementById("toy-canvas").focus()`);
      const first = await p.run(picture);
      await p.key("ArrowRight", { times: 3, hold: 40 });
      await sleep(60);
      assert.notEqual(await p.run(picture), first);
    });
  }
  // Letting go
  await reading("#page-6", { calm: true }, async (p) => {
    await p.run(`${press("btn-mode-scientist")}; document.getElementById("toy-canvas").focus()`);
    await p.key("ArrowRight", { times: 40 });
    await p.key(" ");
    await sleep(3000);
    assert.match(await p.run(text("witness-readout")), /x = 1\.29/);
  });
});

test("Tab reaches the toy, and arrow keys turn pages everywhere else", options, async () => {
  await reading("#page-2", {}, async (p) => {
    await p.key("ArrowRight");
    assert.equal(await p.run("location.hash"), "#page-3");
    for (let i = 0; i < 12 && (await p.run("document.activeElement.id")) !== "toy-canvas"; i++) await p.key("Tab");
    assert.equal(await p.run("document.activeElement.id"), "toy-canvas");
    assert.equal(await p.run(`getComputedStyle(document.getElementById("toy-keys")).display`), "block", "the keys are explained");
  });
});

test("a screen reader hears each page once, and a toy's new value once it settles", options, async () => {
  await reading("#page-1", {}, async (p) => {
    const toy = await p.run(`(({ tabIndex, role, ariaLabel }) => ({ tabIndex, role, ariaLabel }))(document.getElementById("toy-canvas"))`);
    assert.deepEqual(toy, { tabIndex: 0, role: "application", ariaLabel: "Toy: a warm lantern" });
    await p.run(LISTEN);
    await sleep(1200);
    assert.deepEqual(await p.run("heard"), [], "a page left alone says nothing");
    await p.key("ArrowUp", { times: 5 });
    await sleep(1200);
    assert.deepEqual(await p.run("heard"), ["The warmth is 325."]);

    await p.run(`heard.length = 0; ${press("btn-next")}`);
    await sleep(1500);
    const heard = await p.run("heard");
    assert.equal(heard.length, 1);
    const spread = globalThis.SelEngine.BOOK_SPREADS[1];
    for (const part of [spread.title, spread.imageAlt, ...spread.rhyme, spread.kidPrompt]) {
      assert.equal(heard[0].split(part).length, 2, `says "${part}" once`);
    }
  });
  await reading("#page-8", {}, async (p) => {
    await p.run(LISTEN);
    await p.run(`document.querySelector("[data-fx='2.05']").click()`);
    await sleep(6000);
    assert.deepEqual(await p.run("heard"), ["The fox is asleep in the comfiest spot."]);
  });
});

test("every button, link, slider and page dot is at least 44 px each way, with no sideways scrolling", options, async () => {
  for (const width of [1280, 375]) {
    for (const page of ["shelf", ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [`page-${n}`, `primes/page-${n}`])]) {
      await reading(`#${page}`, { width }, async (p) => {
        const small = await p.run(`[...document.querySelectorAll("button, a, input")].filter((el) => el.checkVisibility()).map((el) => [el.textContent.trim() || el.id, el.getBoundingClientRect()])
          .filter(([, r]) => r.width < 43.99 || r.height < 43.99).map(([name, r]) => name + " " + r.width + "x" + r.height)`);
        assert.deepEqual(small, [], `page ${page} at ${width} px`);
        for (const mode of ["btn-mode-kid", "btn-mode-scientist"]) {
          // The book clips what sticks out, so look at the leaves themselves too
          const wide = await p.run(`${press(mode)}; Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll(".book-leaf > *")].map((el) => el.getBoundingClientRect().right))`);
          assert.ok(wide <= width, `page ${page} is ${wide} px wide on a ${width} px screen, ${mode}`);
        }
      });
    }
  }
});

test("text stands out from its background by at least 4.5:1", options, async () => {
  // Gradients count as their worst colour; a see-through colour is laid over what is behind it
  const faint = `(() => {
    const rgba = (s) => { const m = s.match(/[\\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
    const over = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
    const light = (c) => [0.2126, 0.7152, 0.0722].reduce((s, k, i) => { const v = c[i] / 255; return s + k * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
    const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const behind = (el) => {
      if (!el) return [[13, 19, 33, 1]];
      const cs = getComputedStyle(el);
      const stops = (cs.backgroundImage.match(/rgba?\\([^)]*\\)/g) || []).map(rgba);
      const flat = rgba(cs.backgroundColor);
      const own = stops.length ? stops : flat[3] ? [flat] : null;
      if (!own) return behind(el.parentElement);
      return own.every((c) => c[3] === 1) ? own : own.flatMap((c) => behind(el.parentElement).map((u) => over(c, u)));
    };
    const out = [];
    for (const el of document.querySelectorAll("body *")) {
      if (!el.checkVisibility() || el.closest(".visually-hidden, [aria-hidden=true], :disabled")) continue;
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const ink = rgba(getComputedStyle(el).color);
      const worst = Math.min(...behind(el).map((b) => ratio(over(ink, b), b)));
      if (worst < 4.5) out.push(el.className + " '" + el.textContent.trim().slice(0, 30) + "' " + worst.toFixed(2));
    }
    return out;
  })()`;
  await reading("#shelf", {}, async (p) => assert.deepEqual(await p.run(faint), [], "the shelf"));
  for (const mode of ["btn-mode-kid", "btn-mode-scientist"]) {
    for (const page of ["page-1", "page-3", "page-8", "primes/page-4"]) {
      await reading(`#${page}`, {}, async (p) => {
        await p.run(press(mode));
        await p.run(press("btn-read-aloud")); // its pressed colour too
        await sleep(300);
        assert.deepEqual(await p.run(faint), [], `page ${page}, ${mode}`);
      });
    }
  }
});

const NO_VOICE = `delete window.speechSynthesis; delete Window.prototype.speechSynthesis; window.SpeechSynthesisUtterance = undefined;`;
const FAKE_VOICE = `
  window.spoken = []; window.cancels = 0; let current = null;
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  Object.defineProperty(window, "speechSynthesis", { value: {
    speak(u) { current = u; spoken.push(u.text); },
    cancel() { cancels++; const u = current; current = null; if (u) setTimeout(() => u.onend?.(), 30); },
    get speaking() { return !!current; } } });`;

test("Read Aloud says so, until the page turns, when the browser has no voice", options, async () => {
  await reading("#page-1", { before: NO_VOICE }, async (p) => {
    const seen = `[...document.querySelectorAll("body *")].some((el) => el.children.length === 0 && el.checkVisibility() && el.textContent.includes("not available"))`;
    await p.run(press("btn-read-aloud"));
    await sleep(1500);
    assert.equal(await p.run(seen), true);
    await p.run(press("btn-next"));
    assert.equal(await p.run(seen), false);
  });
});

test("the voice stops when the mode or the page changes, and a stopped voice never stops the next one", options, async () => {
  await reading("#page-1", { before: FAKE_VOICE }, async (p) => {
    for (const change of ["btn-mode-scientist", "btn-mode-kid", "btn-next"]) {
      await p.run(press("btn-read-aloud"));
      assert.equal(await p.run("speechSynthesis.speaking"), true);
      await p.run(press(change));
      assert.equal(await p.run("speechSynthesis.speaking"), false, `${change} stops the voice`);
    }
    await p.run(`${press("btn-read-aloud")}; ${press("btn-read-aloud")}; ${press("btn-read-aloud")}`);
    await sleep(150);
    assert.equal(await p.run("speechSynthesis.speaking"), true, "the old voice's late ending silenced the new one");
  });
});

test("Kid Mode hides the formula card, badges and readout, and changing mode keeps the toy as it was", options, async () => {
  await reading("#page-2", {}, async (p) => {
    const shown = `["scientist-drawer", "spread-rank-badge", "spread-shape-badge", "witness-readout"].map((id) => document.getElementById(id).checkVisibility())`;
    assert.deepEqual(await p.run(shown), [false, false, false, false]);
    await p.run(`document.querySelectorAll("#toy-controls button")[2].click(); ${press("btn-mode-scientist")}`);
    await sleep(60);
    assert.deepEqual(await p.run(shown), [true, true, true, true]);
    assert.match(await p.run(text("witness-readout")), /\[-1\.20, 1\.60\]/);
    await p.run(press("btn-mode-kid"));
    assert.deepEqual(await p.run(shown), [false, false, false, false]);
  });
});

for (const hash of ["#page-1", "#primes/page-1"]) test(`prints the whole book at ${hash} on 6 cream sheets`, options, async () => {
  await reading(hash, {}, async (p) => {
    const { data } = await p.call("Page.printToPDF", { preferCSSPageSize: true });
    const pdf = Buffer.from(data, "base64");
    assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g).length, 6);
    if (process.env.PRINT_TO) fs.writeFileSync(process.env.PRINT_TO, pdf);

    await p.call("Emulation.setEmulatedMedia", { media: "print" });
    const paper = await p.run(`(({ backgroundColor, printColorAdjust }) => ({ backgroundColor, printColorAdjust }))(getComputedStyle(document.body))`);
    assert.deepEqual(paper, { backgroundColor: "rgb(251, 247, 238)", printColorAdjust: "exact" });
  });
});

const WITNESS = text("witness-readout");
/** Opens a page of the primes book with its numbers showing */
const acorns = (page, opts, body) => reading(`#primes/page-${page}`, opts, async (p) => {
  await p.run(press("btn-mode-scientist"));
  await body(p);
});

test("Primes: sharing out makes the rows the formula says, and only a box is kept", options, async () => {
  for (let n = 5; n <= 12; n++) {
    await acorns(n - 4, { before: CLOCK }, async (p) => {
      for (let rows = 1; rows <= 4; rows++) {
        await p.run(`step(1); document.querySelector("[data-rows='${rows}']").click(); ${press("primes-share")}; step(60 * 8)`);
        const each = Math.floor(n / rows);
        const said = await p.run(WITNESS);
        assert.ok(said.includes(`rows = [${Array(rows).fill(each).join(", ")}] · pile = ${n - each * rows} `), `${n} in ${rows}: ${said}`);
      }
    });
  }
});

test("Primes: a finger drags acorns into rows and taps them across, one at a time", options, async () => {
  await acorns(1, { calm: true }, async (p) => {
    await p.drag("#toy-canvas", [0.42, 0.9], [0.5, 0.2]);
    await sleep(500);
    assert.match(await p.run(WITNESS), /rows = \[1, 0\] · pile = 4/);
    await p.drag("#toy-canvas", [0.42, 0.9], [0.42, 0.9]);
    await sleep(500);
    assert.match(await p.run(WITNESS), /rows = \[1, 1\] · pile = 3/);
    await p.run(press("primes-again"));
    await sleep(500);
    assert.match(await p.run(WITNESS), /rows = \[0, 0\] · pile = 5/);
  });
});

test("Primes: the keys alone build both boxes of twelve, and a screen reader hears them", options, async () => {
  await reading("#primes/page-8", {}, async (p) => {
    await p.run(LISTEN);
    await p.key("ArrowRight", { times: 7 });
    await p.key("ArrowLeft");
    await p.key("ArrowDown");
    await p.key("Enter", { times: 6 });
    await sleep(1200);
    assert.match((await p.run("heard")).join(" "), /Two rows: six and six\. None left out\. A box!/);
    await p.run(`document.querySelector("[data-rows='3']").click(); document.getElementById("toy-canvas").focus()`);
    for (let r = 0; r < 3; r++) {
      await p.key("ArrowRight", { times: 4 });
      await p.key("ArrowDown");
    }
    await sleep(1200);
    assert.match((await p.run("heard")).at(-1), /Three rows: four, four and four\. None left out\. A box!/);
    assert.equal(await p.run("location.hash"), "#primes/page-8");
  });
});

test("Primes: with reduced motion the new acorn is already there", options, async () => {
  await reading("#primes/page-2", { calm: true }, async (p) => {
    const first = await p.run(picture);
    await sleep(400);
    assert.equal(await p.run(picture), first);
  });
});

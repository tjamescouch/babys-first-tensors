// Baby's First Primes: its words, its maths and its one toy, a pile of acorns to put in rows.
// The pictures are in primes-art.js, and reader.js does the rest.
(() => {
"use strict";

// ============================================================================
// The Maths, as in sel/primes.sel
// ============================================================================
const each = (n, rows) => Math.floor(n / rows);
const leftOver = (n, rows) => n % rows;
const isBox = (n, rows) => leftOver(n, rows) === 0 && rows >= 2 && each(n, rows) >= 2;
const isWide = (n, rows) => each(n, rows) >= rows;
const TRIES = [2, 3, 4]; // enough rows for every number up to 24
const boxes = (n) => TRIES.filter((rows) => isBox(n, rows) && isWide(n, rows)).length;
const isPrime = (n) => n >= 2 && boxes(n) === 0;

// ============================================================================
// The Words
// ============================================================================
const SHARE = `each(n, rows) = floor(n / rows)
left_over(n, rows) = mod(n, rows)`;
const BOX = `box(n, rows) = select(left_over(n, rows) < 0.5, select(min(rows, each(n, rows)) > 1.5, 1, 0), 0)`;
const WIDE = `wide(n, rows) = select(each(n, rows) > rows - 0.5, 1, 0)`;
const PRIME = `prime(n) = select(boxes(n) < 0.5, 1, 0)`;
const BOXES = `boxes(n) = +[i] box(n, tries[i]) * wide(n, tries[i])`;

const PAGES = [
  {
    title: "Five, and One Left Out",
    subtitle: "Two rows, and a lonely one",
    imageAlt: "A fox under an oak tree, beside two rows of two acorns and one acorn left out",
    rhyme: [
      "Five fat acorns came tumbling down,",
      "All of them shiny and round and brown.",
      "She made two rows, but when she was done,",
      "There were two, and two, and one lonely one.",
    ],
    kidPrompt: "Can you make two rows the same?",
    rankBadge: "Prime",
    shapeBadge: "5 = 2 × 2 + 1",
    scientistNote:
      "Sharing 5 into 2 equal rows gives 2 in each, with a remainder of 1. Any number is rows × each + left over. The toy lets a child build uneven rows too, so they can see for themselves that the rows do not match.",
    selSnippet: SHARE,
  },
  {
    title: "Six Make a Box",
    subtitle: "Three on top and three below",
    imageAlt: "A fox on a hill at sunset, above a neat box of six acorns, three on top and three below",
    rhyme: [
      "Plop! Here’s another, and now there are six.",
      "One lonely acorn is easy to fix.",
      "Three on the top and three down below,",
      "A box! With the same in every row.",
    ],
    kidPrompt: "Make a box with three on top and three below!",
    rankBadge: "Makes a box",
    shapeBadge: "6 = 2 × 3",
    scientistNote:
      "A box here means two rows or more, with two or more in each row and none left over. One long row does not count, because every number can do that. Grown-ups call a number that makes a box composite.",
    selSnippet: BOX,
  },
  {
    title: "Seven Won’t Fit",
    subtitle: "The number with no box",
    imageAlt: "Seven acorns in one long line, and a puzzled fox beside the setting sun",
    rhyme: [
      "Plop! Now there’s seven, as straight as can be,",
      "A long line of acorns for all to see.",
      "Two rows, three rows, time after time,",
      "One is left over. No box! It’s PRIME.",
    ],
    kidPrompt: "Try two rows, then try three rows!",
    rankBadge: "Prime",
    shapeBadge: "7 = 3 × 2 + 1",
    scientistNote:
      "A prime is a whole number, 2 or more, that makes no box. For 7 it is enough to try 2 rows: a box with 3 rows or more, and at least as wide as it is tall, would need 9 acorns. The number 1 is not a prime, though it makes no box either.",
    selSnippet: PRIME,
  },
  {
    title: "Eight, Turned Around",
    subtitle: "One box, seen two ways",
    imageAlt: "A fox tilting her head under a full moon, above two rows of four acorns",
    rhyme: [
      "Plop! Now there’s eight, in the pale moonlight,",
      "Two rows of four, and they fit just right.",
      "Turn your head sideways and look once more:",
      "Each row has two, and now there are four!",
    ],
    kidPrompt: "Make two rows, then make four rows!",
    rankBadge: "Makes a box",
    shapeBadge: "8 = 2 × 4 = 4 × 2",
    scientistNote:
      "2 × 4 and 4 × 2 are the same box turned, so this book counts them once. That is why the toy keeps one small picture for both.",
    selSnippet: WIDE,
  },
  {
    title: "Nine Is a Square",
    subtitle: "As tall as it is wide",
    imageAlt: "A fox at night beside a square of nine acorns, three rows of three",
    rhyme: [
      "Plop! Now there’s nine. Two rows? Not quite,",
      "One acorn is left in the cold, dark night.",
      "Three rows of three, with none to spare,",
      "As tall as it’s wide! We call it a SQUARE.",
    ],
    kidPrompt: "Make three rows the same!",
    rankBadge: "Makes a square",
    shapeBadge: "9 = 3 × 3",
    scientistNote:
      "Nine is odd, so two rows fail, but it is not prime: 9 = 3 × 3. Odd and prime are different ideas. A square turned on its side is the same square.",
    selSnippet: `${SHARE}
${BOX}`,
  },
  {
    title: "Ten, Like Your Fingers",
    subtitle: "Five and five",
    imageAlt: "Two hands in red gloves under the moon, with an acorn on each of the ten fingertips",
    rhyme: [
      "Plop! Now there’s ten. Hold your hands up high,",
      "Ten little fingers that point to the sky.",
      "Five on this hand, and five on that,",
      "Two rows of acorns, all neat and fat!",
    ],
    kidPrompt: "Make two rows of five, like your hands!",
    rankBadge: "Makes a box",
    shapeBadge: "10 = 2 × 5",
    scientistNote:
      "Ten makes one box, 2 × 5. Three rows leave 1 over and four rows leave 2. Five rows of two would work too, but that is the same box turned, so the toy stops at four rows.",
    selSnippet: BOXES,
  },
  {
    title: "Eleven in a Line",
    subtitle: "The longest line of all",
    imageAlt: "A fox looking up in front of a huge moon, behind eleven acorns in one long line",
    rhyme: [
      "Plop! It’s eleven. Two rows? No.",
      "Three rows? Four rows? Still no go.",
      "Eleven is PRIME, so it makes one line,",
      "Long and straight in the bright moonshine.",
    ],
    kidPrompt: "Put them all in one long line!",
    rankBadge: "Prime",
    shapeBadge: "11 = 2 × 5 + 1",
    scientistNote:
      "Two rows leave 1 over, three rows leave 2 and four rows leave 3. Eleven is the longest prime line in this book, but not the longest there is: primes never run out.",
    selSnippet: `${BOXES}
${PRIME}`,
  },
  {
    title: "Twelve, and Time for Bed",
    subtitle: "Two boxes, and a sleepy fox",
    imageAlt: "A fox curled up asleep under the stars, beside three rows of four acorns",
    rhyme: [
      "Plop! Now it’s twelve, the last one tonight.",
      "Two rows of six look neat and right.",
      "Three rows of four make a new box too.",
      "Sleep, little fox, there’s no more to do.",
    ],
    kidPrompt: "Can you find two different boxes?",
    rankBadge: "Makes two boxes",
    shapeBadge: "12 = 2 × 6 = 3 × 4",
    scientistNote:
      "Twelve is the first number with two different boxes, 2 × 6 and 3 × 4. Four rows of three is the second one turned. An egg box for twelve is usually the 2 × 6 one.",
    selSnippet: BOXES,
  },
];

globalThis.Primes = { each, leftOver, isBox, isWide, boxes, isPrime, PAGES };
if (!globalThis.Reader) return; // the tests read the words and the maths without a page

// ============================================================================
// The Toy: drag acorns from the pile into rows
// ============================================================================
const { PALETTE, state, els, ctx, setReadout, lessMotion } = globalThis.Reader;
const { ACORN, COLORS, page: drawPage, cover: drawCover } = globalThis.PrimesArt;

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const MOST_ROWS = 4;
const HOP_SECONDS = 0.26; // between one acorn and the next when they share themselves out

/** One pile for each page. An acorn's `row` is null while it is in the pile. */
const piles = PAGES.map((_, i) => ({
  n: i + 5,
  rows: 2,
  picked: 0, // the row the keys fill
  acorns: Array.from({ length: i + 5 }, () => ({ row: null, x: null, y: null })),
  found: new Set(), // rows x each of the boxes made so far, wider side last
  sharing: false,
  wait: 0,
  held: null,
  grab: null,
}));

const here = () => piles[state.spreadIdx];
const inRow = (p, r) => p.acorns.filter((a) => a.row === r);
const inPile = (p) => inRow(p, null);
const counts = (p) => Array.from({ length: p.rows }, (_, r) => inRow(p, r).length);
const shortest = (p) => counts(p).indexOf(Math.min(...counts(p)));

/** Every acorn is in a row, the rows match, and the numbers make a box */
const boxMade = (p) => isBox(p.n, p.rows) && counts(p).every((c) => c === each(p.n, p.rows));
const lineMade = (p) => p.rows === 1 && inPile(p).length === 0;

/** Moves an acorn to the end of a row, or to the pile */
function put(p, acorn, row) {
  p.acorns.splice(p.acorns.indexOf(acorn), 1);
  p.acorns.push(acorn);
  acorn.row = row;
  if (boxMade(p)) p.found.add([p.rows, each(p.n, p.rows)].sort((a, b) => a - b).join("x"));
}

function clear(p) {
  p.sharing = false;
  p.held = null;
  p.acorns.forEach((a) => (a.row = null));
}

function setRows(p, rows) {
  clear(p);
  p.rows = rows;
  p.picked = 0;
  showRows(p);
}

function showRows(p) {
  els.controls.querySelectorAll("[data-rows]").forEach((b) => {
    const on = Number(b.dataset.rows) === p.rows;
    b.setAttribute("aria-pressed", String(on));
  });
}

function mountControls() {
  const p = here();
  p.sharing = false;
  p.held = null;
  els.controls.innerHTML = `
    ${Array.from({ length: MOST_ROWS }, (_, i) => `<button class="toy-chip" type="button" data-rows="${i + 1}">${i + 1} row${i ? "s" : ""}</button>`).join("")}
    <button class="toy-chip toy-chip-primary" type="button" id="primes-share">Share them out</button>
    <button class="toy-chip" type="button" id="primes-again">Start again</button>`;
  els.controls.querySelectorAll("[data-rows]").forEach((b) => b.addEventListener("click", () => setRows(p, Number(b.dataset.rows))));
  document.getElementById("primes-share").addEventListener("click", () => {
    clear(p);
    p.sharing = true;
    p.wait = 0;
  });
  document.getElementById("primes-again").addEventListener("click", () => clear(p));
  showRows(p);
}

/** One to each row in turn, for as long as there are enough to go round */
function shareOut(p, dt) {
  if (!p.sharing) return;
  p.wait -= dt;
  if (p.wait > 0) return;
  p.wait = HOP_SECONDS;
  const dealt = p.n - inPile(p).length;
  if (dealt < each(p.n, p.rows) * p.rows) put(p, inPile(p).at(-1), dealt % p.rows);
  else p.sharing = false;
}

// ============================================================================
// Where Everything Goes
// ============================================================================
/** Rows above, the pile below. Acorns are as far apart down as across, so a square looks square. */
function layout(p, w, h) {
  const top = h * 0.04;
  const rowsHigh = h * 0.62;
  const label = 34; // the number at the front of each row
  const longest = Math.max(each(p.n + p.rows - 1, p.rows), ...counts(p));
  const step = Math.min(rowsHigh / p.rows, (w - label - 24) / longest, h * 0.24);
  const left = (w - label - longest * step) / 2 + label;
  const rowsTop = top + (rowsHigh - step * p.rows) / 2;

  const pileStep = Math.min(h * 0.135, w * 0.101);
  const below = Math.ceil((inPile(p).length + 1) / 2); // the heap is two deep, with this many underneath
  return {
    step,
    left,
    longest,
    label,
    rowsTop,
    rowsEnd: top + rowsHigh,
    at(acorn) {
      if (acorn.row !== null) {
        const i = inRow(p, acorn.row).indexOf(acorn);
        return { x: left + (i + 0.5) * step, y: rowsTop + (acorn.row + 0.5) * step, size: step * 0.82 };
      }
      const i = inPile(p).indexOf(acorn);
      const above = i >= below;
      return {
        x: w * 0.42 + ((above ? i - below + 0.5 : i) - (below - 1) / 2) * pileStep,
        y: h * 0.97 - pileStep * (above ? 1.3 : 0.5),
        size: pileStep * 0.95,
      };
    },
    rowAt: (y) => Math.max(0, Math.min(p.rows - 1, Math.floor((y - rowsTop) / step))),
  };
}

// ============================================================================
// Fingers and Keys
// ============================================================================
function drag(idx, pt, isStart) {
  const p = piles[idx];
  const spots = layout(p, pt.w, pt.h);
  if (isStart) {
    p.sharing = false;
    const reach = Math.max(34, spots.step * 0.6);
    const near = p.acorns.map((a) => ({ a, d: Math.hypot(a.x - pt.x, a.y - pt.y) })).sort((m, n) => m.d - n.d)[0];
    if (near.d > reach) return;
    p.held = near.a;
    p.grab = { x: pt.x, y: pt.y, moved: false };
  }
  if (!p.held) return;
  if (Math.hypot(pt.x - p.grab.x, pt.y - p.grab.y) > 8) p.grab.moved = true;
  if (p.grab.moved) {
    p.held.x = pt.x;
    p.held.y = pt.y;
  }
  p.grab.row = pt.y < spots.rowsEnd ? spots.rowAt(pt.y) : null;
}

function release(idx) {
  const p = piles[idx];
  if (!p.held) return;
  const { held, grab } = p;
  p.held = null;
  if (grab.moved) put(p, held, grab.row);
  else put(p, held, held.row === null ? shortest(p) : null); // a tap hops it across
}

function move(dx, dy) {
  const p = here();
  p.sharing = false;
  if (dy) p.picked = Math.max(0, Math.min(p.rows - 1, p.picked - dy));
  if (dx > 0 && inPile(p).length) put(p, inPile(p).at(-1), p.picked);
  if (dx < 0 && inRow(p, p.picked).length) put(p, inRow(p, p.picked).at(-1), null);
}

const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0]);
const sentence = (s) => s[0].toUpperCase() + s.slice(1);

function say() {
  const p = here();
  const rows = counts(p);
  const left = inPile(p).length;
  const inRows = p.rows === 1 ? `One row of ${WORDS[rows[0]]}.` : `${sentence(WORDS[p.rows])} rows: ${list(rows.map((c) => WORDS[c]))}.`;
  const rest = left ? `${sentence(WORDS[left])} in the pile.` : "None left out.";
  const made = boxMade(p) ? (p.rows === each(p.n, p.rows) ? " A square box!" : " A box!") : lineMade(p) ? " One long line!" : "";
  const key = els.canvas.matches(":focus-visible") && p.rows > 1 ? ` You are on row ${WORDS[p.picked + 1]}.` : "";
  return `${inRows} ${rest}${made}${key}`;
}

// ============================================================================
// Drawing
// ============================================================================
const SHAPES = Object.fromEntries(Object.entries(ACORN).map(([name, d]) => [name, new Path2D(d)]));

function drawAcorn({ x, y }, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 116, size / 116); // the stem makes it 116 tall
  ctx.translate(0, 5);
  for (const [shape, color] of [["stem", COLORS.stem], ["nut", COLORS.nut], ["shade", COLORS.shade], ["cap", COLORS.cap]]) {
    ctx.fillStyle = color;
    ctx.fill(SHAPES[shape]);
  }
  ctx.lineCap = "round";
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 5;
  ctx.stroke(SHAPES.shine);
  ctx.restore();
}

function roundBox(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function draw(idx, w, h, dt) {
  const p = piles[idx];
  shareOut(p, dt);
  const spots = layout(p, w, h);
  const { step, left, longest, rowsTop } = spots;

  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#1b4f55"; // the grass under the pile
  ctx.beginPath();
  ctx.moveTo(0, h * 0.8);
  ctx.quadraticCurveTo(w / 2, h * 0.72, w, h * 0.8);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();

  // The rows, each with its number in front
  const rows = counts(p);
  const target = p.held && p.grab.moved ? p.grab.row : els.canvas.matches(":focus-visible") ? p.picked : null;
  const made = boxMade(p) || lineMade(p);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 20px system-ui, sans-serif";
  for (let r = 0; r < p.rows; r++) {
    const y = rowsTop + r * step;
    ctx.fillStyle = r === target ? "#3a4d78" : "#22304f";
    roundBox(left + 1, y + 2, longest * step - 2, step - 4, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(String(rows[r]), left - spots.label / 2, y + step / 2);
  }
  if (made) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    roundBox(left - 1, rowsTop, longest * step + 2, step * p.rows, 12);
    ctx.stroke();
  }

  // A small picture of each box found so far
  let x = w - 12;
  for (const key of p.found) {
    const [tall, wide] = key.split("x").map(Number);
    const dot = Math.min(9, w * 0.018);
    x -= wide * dot;
    ctx.fillStyle = PALETTE.gold;
    for (let i = 0; i < tall * wide; i++) {
      ctx.beginPath();
      ctx.arc(x + ((i % wide) + 0.5) * dot, h - 12 - (Math.floor(i / wide) + 0.5) * dot, dot * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    x -= dot * 1.5;
  }

  // The acorns glide to their places. The newest one falls in when the page is first seen.
  const glide = 1 - Math.exp(-dt * 11);
  p.acorns.forEach((a, i) => {
    const to = spots.at(a);
    if (a.x === null) {
      const falls = i === p.n - 1 && idx > 0 && !lessMotion.matches;
      Object.assign(a, { x: to.x, y: falls ? -h * 0.4 : to.y, size: to.size });
    }
    if (a === p.held && p.grab.moved) return;
    a.x += (to.x - a.x) * glide;
    a.y += (to.y - a.y) * glide;
    a.size += (to.size - a.size) * glide;
  });
  // The front of the heap is drawn last, and whatever is held is over everything
  const order = [...p.acorns].sort((a, b) => (a === p.held) - (b === p.held) || a.y - b.y);
  for (const a of order) drawAcorn(a, a === p.held ? a.size * 1.12 : a.size);

  setReadout(
    `n = ${p.n} · rows = [${rows.join(", ")}] · pile = ${inPile(p).length} · each(${p.n}, ${p.rows}) = ${each(p.n, p.rows)} · left_over(${p.n}, ${p.rows}) = ${leftOver(p.n, p.rows)}`
  );
}

globalThis.Reader.addBook({
  id: "primes",
  title: "Baby’s First Primes",
  age: "5",
  tagline: "Some numbers will not make a box",
  coverSub: "An Illustrated Picture Book about Acorns, Boxes, and the Numbers that Only Make a Line",
  cover: drawCover(),
  coverAlt: "A fox under an oak tree at night, beside a box of six acorns",
  selFile: "sel/primes.sel",
  witness: "Live Acorn Count",
  spreads: PAGES.map((page, i) => ({ ...page, page: i + 1, image: drawPage(i + 5), selUnicode: page.shapeBadge })),
  toys: piles.map((p) => ({
    name: `Toy: a pile of ${WORDS[p.n]} acorns to put in rows`,
    keys: "Up and down arrow keys pick a row. Right puts an acorn in, and left takes one out.",
    move,
    go: () => move(1, 0),
    moving: () => p.sharing,
    say,
  })),
  mountControls,
  drag,
  release,
  letGoOfKeys() {},
  draw,
});
})();

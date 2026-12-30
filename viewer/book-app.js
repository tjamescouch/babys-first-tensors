// A plain script, so the book opens straight from disk. See sel-engine.js.
(() => {
"use strict";

const {
  BOOK_SPREADS,
  DEFAULT_TEMP,
  clampTemp,
  lanternGlow,
  DEFAULT_WIND,
  windSpeed,
  kitePos,
  DEFAULT_MATRIX,
  quiltStep,
  quiltArea,
  buildCloudTensor,
  cloudShear,
  DEFAULT_SWIRL,
  velField,
  pond,
  sail,
  hill,
  slope,
  downhillPush,
  R0_BOND,
  computeMoleculeMetrics,
  valleyEnergy,
  valleyGradient,
  solveCoziestSelection,
} = globalThis.SelEngine;

const PALETTE = {
  navy: "#0d1321",
  navyLight: "#18233c",
  cream: "#f7f1e3",
  gold: "#f4b942",
  coral: "#e86a58",
  teal: "#4bb3a7",
};

// ============================================================================
// Persistent Interactive Toy State Across All 8 Spreads
// ============================================================================
const cloudGrid = buildCloudTensor();
const exactCoziest = solveCoziestSelection(-1.0);

const state = {
  spreadIdx: 0,
  mode: "kid", // "kid" | "scientist"
  speaking: false,
  pointerDown: false,
  activeHandle: null,
  lastPointer: { x: 0, y: 0 },
  time: 0,
  moved: new Set(), // pages whose toy the reader has moved

  // Spread 1: Scalar
  p1: {
    temp: DEFAULT_TEMP,
    steam: Array.from({ length: 14 }, (_, i) => ({
      phase: (i / 14) * Math.PI * 2,
      y: (i / 14),
    })),
  },

  // Spread 2: Vector
  p2: {
    wind: [...DEFAULT_WIND],
    kiteActual: kitePos(DEFAULT_WIND),
  },

  // Spread 3: Matrix
  p3: {
    M: [
      [...DEFAULT_MATRIX[0]],
      [...DEFAULT_MATRIX[1]],
    ],
  },

  // Spread 4: 3D Cloud Tensor
  p4: {
    yaw: 0.62,
    pitch: 0.42,
    shear: 0.35,
    inspectZ: 2,
  },

  // Spread 5: Vector Field
  p5: {
    swirl: DEFAULT_SWIRL,
    stirCenter: { x: 0, y: 0, active: false },
    run: 0, // seconds the water still runs when motion is reduced
    boats: [
      { x: 1.05, y: 0.15, color: PALETTE.coral },
      { x: -0.85, y: 0.65, color: PALETTE.cream },
      { x: -0.35, y: -1.1, color: PALETTE.cream },
      { x: 0.72, y: -0.88, color: PALETTE.coral },
    ],
    fireflies: Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const r = 0.38 + (i % 5) * 0.24;
      return { x: r * Math.cos(a), y: r * Math.sin(a), phase: i * 0.9 };
    }),
  },

  // Spread 6: Slopes & Gradients ('[x])
  p6: {
    x: -1.55,
    vx: 0,
    rolling: false,
  },

  // Spread 7: Springs & Molecules
  p7: {
    oxygen: [0, -0.32],
    h1: [-0.95, 0.48],
    h2: [1.15, 0.22],
    v1: [0, 0],
    v2: [0, 0],
    held: false, // the arrow keys are holding a ball
  },

  // Spread 8: @ Selection
  p8: {
    foxX: -0.75,
    foxV: 0,
    seeking: true,
    trail: [],
  },
};

// ============================================================================
// DOM Elements
// ============================================================================
const els = {
  spreadContainer: document.getElementById("book-spread"),
  pageNum: document.getElementById("spread-page-num"),
  rankBadge: document.getElementById("spread-rank-badge"),
  shapeBadge: document.getElementById("spread-shape-badge"),
  image: document.getElementById("spread-image"),
  title: document.getElementById("spread-title"),
  subtitle: document.getElementById("spread-subtitle"),
  rhyme: document.getElementById("spread-rhyme"),
  scientistDrawer: document.getElementById("scientist-drawer"),
  selUnicode: document.getElementById("spread-sel-unicode"),
  selCode: document.getElementById("spread-sel-code"),
  scientistNote: document.getElementById("spread-scientist-note"),
  kidPrompt: document.getElementById("spread-kid-prompt"),
  canvas: document.getElementById("toy-canvas"),
  controls: document.getElementById("toy-controls"),
  witnessReadout: document.getElementById("witness-readout"),
  btnKid: document.getElementById("btn-mode-kid"),
  btnScientist: document.getElementById("btn-mode-scientist"),
  btnReadAloud: document.getElementById("btn-read-aloud"),
  readAloudIcon: document.getElementById("read-aloud-icon"),
  readAloudLabel: document.getElementById("read-aloud-label"),
  btnPrint: document.getElementById("btn-print-book"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  pageDots: document.getElementById("page-dots"),
  printEdition: document.getElementById("print-edition"),
  toyKeys: document.getElementById("toy-keys"),
  announcer: document.getElementById("announcer"),
  readerNote: document.getElementById("reader-note"),
};

const ctx = els.canvas.getContext("2d");

// The reader asked their device for less motion: only what they move may move.
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v));

// How far each toy can be moved, by finger or by key
const REACH = {
  windX: [-1.25, 2.8],
  windY: [0.15, 2.6],
  quilt: [-1.6, 1.6],
  pitch: [-0.25, 1.15],
  pondX: [-1.9, 1.9],
  pondY: [-1.4, 1.4],
  hill: [-2.0, 2.0],
  ballX: [-1.8, 1.8],
  ballY: [-1.2, 1.4],
  fox: [-1.05, 2.25],
};

// ============================================================================
// Speaking to Screen Readers: each page once, and each new toy value once
// ============================================================================
const SETTLE_MS = 600;
const SETTLE_AT_MOST_MS = 8000;
const settle = { waiting: false, text: "", since: 0, from: 0 };
let announceTimer = 0;

function announce(text) {
  clearTimeout(announceTimer);
  els.announcer.textContent = text;
  // Emptied again, so that reading on through the page does not repeat it
  announceTimer = setTimeout(() => (els.announcer.textContent = ""), 2000);
}

function toyMoved() {
  state.moved.add(state.spreadIdx);
  settle.waiting = true;
  settle.text = "";
  settle.from = performance.now();
}

function announceSettledToy(now) {
  if (!settle.waiting) return;
  const toy = TOYS[state.spreadIdx];
  const text = toy.say();
  const moving = toy.moving?.() && now - settle.from < SETTLE_AT_MOST_MS;
  if (text !== settle.text || moving || state.pointerDown) {
    settle.text = text;
    settle.since = now;
  } else if (now - settle.since > SETTLE_MS) {
    settle.waiting = false;
    announce(text);
  }
}

function setReadout(text) {
  if (state.mode === "scientist" && els.witnessReadout.textContent !== text) {
    els.witnessReadout.textContent = text;
  }
}

// ============================================================================
// Speech Synthesis Lifecycle (Clean Cancel on Page Turn & Unload)
// ============================================================================
function stopSpeech() {
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {
      // ignore restricted webview errors
    }
  }
  state.speaking = false;
  state.utterance = null;
  els.btnReadAloud.setAttribute("aria-pressed", "false");
  els.readAloudIcon.textContent = "🔊";
  els.readAloudLabel.textContent = "Read Aloud";
}

function toggleReadAloud() {
  if (state.speaking) {
    stopSpeech();
    return;
  }
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    els.readerNote.textContent = "Read Aloud is not available in this browser.";
    return;
  }
  stopSpeech();
  const spread = BOOK_SPREADS[state.spreadIdx];
  const narration = `${spread.title}. ${spread.rhyme.join(" ")} ${
    state.mode === "scientist" ? spread.scientistNote : spread.kidPrompt
  }`;
  const utter = new SpeechSynthesisUtterance(narration);
  utter.rate = 0.94;
  utter.pitch = 1.03;
  // A cancelled voice ends late: it must not silence the one that follows it
  utter.onend = utter.onerror = () => {
    if (state.utterance === utter) stopSpeech();
  };

  state.utterance = utter;
  state.speaking = true;
  els.btnReadAloud.setAttribute("aria-pressed", "true");
  els.readAloudIcon.textContent = "⏹️";
  els.readAloudLabel.textContent = "Stop Reading";
  window.speechSynthesis.speak(utter);
}

window.addEventListener("pagehide", stopSpeech);
window.addEventListener("beforeunload", stopSpeech);

// ============================================================================
// Printable 8-Spread Edition Builder
// ============================================================================
function buildPrintableBook() {
  const spreadsHtml = BOOK_SPREADS.map(
    (s) => `
    <article class="print-spread">
      <img src="${s.image}" alt="${escapeHtml(s.imageAlt)}" />
      <div>
        <div class="print-meta">Page ${s.page} of 8 · ${escapeHtml(s.rankBadge)} · ${escapeHtml(s.shapeBadge)}</div>
        <h2>${escapeHtml(s.title)}</h2>
        <p class="print-sub">${escapeHtml(s.subtitle)}</p>
        <div class="print-rhyme">
          ${s.rhyme.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
        </div>
        <pre class="print-sel">${escapeHtml(s.selSnippet)}</pre>
        <p class="print-note">${escapeHtml(s.scientistNote)}</p>
      </div>
    </article>`
  ).join("\n");

  els.printEdition.innerHTML = `
    <div class="print-cover">
      <img src="hero.png" alt="Baby's First Tensors panoramic storybook cover illustration" />
      <h1>Baby’s First Tensors</h1>
      <p>An Illustrated Picture Book from One Glowing Scalar Number to 3D Cloud Tensors, Gradients, Molecules, and <code>@</code> Selection — Powered by Selection Calculus (<code>.sel</code>)</p>
      <p><strong>https://tjamescouch.github.io/babys-first-tensors/</strong></p>
    </div>
    ${spreadsHtml}
  `;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// ============================================================================
// Mode & Page Switching
// ============================================================================
function setMode(nextMode) {
  if (nextMode !== state.mode) stopSpeech(); // it was reading the other mode's words
  state.mode = nextMode === "scientist" ? "scientist" : "kid";
  const isSci = state.mode === "scientist";
  document.body.dataset.mode = state.mode;
  els.btnKid.classList.toggle("active", !isSci);
  els.btnKid.setAttribute("aria-pressed", String(!isSci));
  els.btnScientist.classList.toggle("active", isSci);
  els.btnScientist.setAttribute("aria-pressed", String(isSci));
  els.scientistDrawer.hidden = !isSci;
}

function goToSpread(idx, updateHash = true) {
  const clamped = Math.max(0, Math.min(BOOK_SPREADS.length - 1, idx));
  const turned = clamped !== state.spreadIdx;
  if (turned) {
    stopSpeech();
    els.readerNote.textContent = "";
  }
  state.spreadIdx = clamped;
  state.pointerDown = false;
  state.activeHandle = null;
  letGoOfKeys();
  settle.waiting = false;

  const spread = BOOK_SPREADS[clamped];
  els.spreadContainer.classList.add("turning");
  setTimeout(() => els.spreadContainer.classList.remove("turning"), 160);

  els.pageNum.textContent = `Page ${spread.page} of ${BOOK_SPREADS.length}`;
  els.rankBadge.textContent = spread.rankBadge;
  els.shapeBadge.textContent = spread.shapeBadge;
  els.image.src = spread.image;
  els.image.alt = spread.imageAlt;
  els.title.textContent = spread.title;
  els.subtitle.textContent = spread.subtitle;
  els.rhyme.innerHTML = spread.rhyme.map((l) => `<p>${escapeHtml(l)}</p>`).join("");
  els.selUnicode.textContent = spread.selUnicode;
  els.selCode.textContent = spread.selSnippet;
  els.scientistNote.textContent = spread.scientistNote;
  els.kidPrompt.textContent = spread.kidPrompt;

  els.btnPrev.disabled = clamped === 0;
  els.btnNext.disabled = clamped === BOOK_SPREADS.length - 1;

  for (const [i, btn] of Array.from(els.pageDots.children).entries()) {
    btn.classList.toggle("active", i === clamped);
    if (i === clamped) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }

  els.canvas.setAttribute("aria-label", TOYS[clamped].name);
  els.toyKeys.textContent = TOYS[clamped].keys;
  if (turned) {
    announce(
      `Page ${spread.page} of ${BOOK_SPREADS.length}. ${spread.title}. Picture: ${spread.imageAlt}. ` +
        `${spread.rhyme.join(" ")} ${spread.kidPrompt}`
    );
  }

  mountSpreadControls(clamped);

  if (updateHash) {
    history.replaceState(null, "", `#page-${spread.page}`);
  }
}

// ============================================================================
// Per-Spread Interactive Controls Bar
// ============================================================================
function mountSpreadControls(idx) {
  els.controls.innerHTML = "";

  if (idx === 0) {
    els.controls.innerHTML = `
      <label class="ctrl-group">
        <span>Warmth<i class="sci"> (K)</i></span>
        <input id="p1-slider" type="range" min="260" max="350" step="0.5" value="${state.p1.temp}" />
      </label>
      <button class="toy-chip" type="button" data-temp="273">❄️ Frosty<i class="sci"> 273 K</i></button>
      <button class="toy-chip" type="button" data-temp="310">☕ Cozy<i class="sci"> 310 K</i></button>
      <button class="toy-chip" type="button" data-temp="342">🔥 Toasty<i class="sci"> 342 K</i></button>
    `;
    const slider = document.getElementById("p1-slider");
    slider.addEventListener("input", () => {
      state.p1.temp = clampTemp(slider.value);
    });
    els.controls.querySelectorAll("[data-temp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.p1.temp = clampTemp(btn.dataset.temp);
        slider.value = String(state.p1.temp);
      });
    });
  } else if (idx === 1) {
    els.controls.innerHTML = `
      <button class="toy-chip" type="button" data-w="1.8,1.4">🌬️ Sea Breeze</button>
      <button class="toy-chip" type="button" data-w="0.3,2.3">🚀 Straight Up!</button>
      <button class="toy-chip" type="button" data-w="-1.2,1.6">🌊 Other Way</button>
    `;
    els.controls.querySelectorAll("[data-w]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [wx, wy] = btn.dataset.w.split(",").map(Number);
        state.p2.wind = [wx, wy];
      });
    });
  } else if (idx === 2) {
    els.controls.innerHTML = `
      <button class="toy-chip" type="button" data-m="1,0,0,1">🏠 Normal Quilt</button>
      <button class="toy-chip" type="button" data-m="1.25,0.45,0,0.95">↗️ Lean<i class="sci"> (shear)</i></button>
      <button class="toy-chip" type="button" data-m="0.78,-0.62,0.62,0.78">🎡 Spin<i class="sci"> 38°</i></button>
      <button class="toy-chip toy-chip-primary" type="button" data-m="-1,0,0,1">🪞 Magic Mirror</button>
    `;
    els.controls.querySelectorAll("[data-m]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [a, b, c, d] = btn.dataset.m.split(",").map(Number);
        state.p3.M = [
          [a, b],
          [c, d],
        ];
      });
    });
  } else if (idx === 3) {
    els.controls.innerHTML = `
      <label class="ctrl-group">
        <span>Wind<i class="sci"> shear</i></span>
        <input id="p4-shear" type="range" min="-0.85" max="0.85" step="0.02" value="${state.p4.shear}" />
      </label>
      <button class="toy-chip" type="button" data-z="0">Low Clouds<i class="sci"> z=0</i></button>
      <button class="toy-chip" type="button" data-z="1">Middle Clouds<i class="sci"> z=1</i></button>
      <button class="toy-chip" type="button" data-z="2">High Clouds<i class="sci"> z=2</i></button>
    `;
    const shearInput = document.getElementById("p4-shear");
    shearInput.addEventListener("input", () => {
      state.p4.shear = Number(shearInput.value);
    });
    els.controls.querySelectorAll("[data-z]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.p4.inspectZ = Number(btn.dataset.z);
      });
    });
  } else if (idx === 4) {
    els.controls.innerHTML = `
      <label class="ctrl-group">
        <span>Swirl</span>
        <input id="p5-swirl" type="range" min="-2.2" max="2.2" step="0.05" value="${state.p5.swirl}" />
      </label>
      <button class="toy-chip" type="button" id="p5-reverse">🔄 Other Way</button>
      <button class="toy-chip" type="button" id="p5-reset">⛵ Start Again</button>
    `;
    const swirlSlider = document.getElementById("p5-swirl");
    swirlSlider.addEventListener("input", () => {
      state.p5.swirl = Number(swirlSlider.value);
      state.p5.run = 1.5;
    });
    document.getElementById("p5-reverse").addEventListener("click", () => {
      state.p5.swirl = -state.p5.swirl || 1.1;
      state.p5.run = 1.5;
      swirlSlider.value = String(state.p5.swirl);
    });
    document.getElementById("p5-reset").addEventListener("click", () => {
      state.p5.boats = [
        { x: 1.05, y: 0.15, color: PALETTE.coral },
        { x: -0.85, y: 0.65, color: PALETTE.cream },
        { x: -0.35, y: -1.1, color: PALETTE.cream },
        { x: 0.72, y: -0.88, color: PALETTE.coral },
      ];
    });
  } else if (idx === 5) {
    els.controls.innerHTML = `
      <button class="toy-chip toy-chip-primary" type="button" id="p6-roll">🔮 Let It Go!</button>
      <button class="toy-chip" type="button" data-x="-1.7">Left Hill</button>
      <button class="toy-chip" type="button" data-x="0.18">Hilltop</button>
      <button class="toy-chip" type="button" data-x="1.75">Right Hill</button>
    `;
    document.getElementById("p6-roll").addEventListener("click", () => {
      state.p6.rolling = true;
    });
    els.controls.querySelectorAll("[data-x]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.p6.x = Number(btn.dataset.x);
        state.p6.vx = 0;
        state.p6.rolling = false;
      });
    });
  } else if (idx === 6) {
    els.controls.innerHTML = `
      <button class="toy-chip toy-chip-primary" type="button" id="p7-pluck">🎵 Boing!</button>
      <button class="toy-chip" type="button" id="p7-calm">💧 Rest<i class="sci"> (104.5°)</i></button>
    `;
    document.getElementById("p7-pluck").addEventListener("click", () => {
      state.p7.h1 = [-1.52, 0.85];
      state.p7.h2 = [1.48, -0.15];
      state.p7.held = false;
      state.p7.v1 = [0, 0];
      state.p7.v2 = [0, 0];
    });
    document.getElementById("p7-calm").addEventListener("click", restMolecule);
  } else if (idx === 7) {
    els.controls.innerHTML = `
      <button class="toy-chip toy-chip-primary" type="button" id="p8-solve">🦊 Find the Comfiest Spot<i class="sci"> (@)</i></button>
      <button class="toy-chip" type="button" data-fx="-0.85">Left Hill<i class="sci"> (−0.85)</i></button>
      <button class="toy-chip" type="button" data-fx="2.05">Right Hill<i class="sci"> (2.05)</i></button>
    `;
    document.getElementById("p8-solve").addEventListener("click", () => {
      state.p8.seeking = true;
    });
    els.controls.querySelectorAll("[data-fx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.p8.foxX = Number(btn.dataset.fx);
        state.p8.foxV = 0;
        state.p8.trail = [state.p8.foxX];
        state.p8.seeking = true;
      });
    });
  }
}

function restMolecule() {
  const p7 = state.p7;
  const half = Math.acos(-0.25) / 2;
  const dx = R0_BOND * Math.sin(half);
  const dy = R0_BOND * Math.cos(half);
  p7.h1 = [p7.oxygen[0] - dx, p7.oxygen[1] + dy];
  p7.h2 = [p7.oxygen[0] + dx, p7.oxygen[1] + dy];
  p7.v1 = [0, 0];
  p7.v2 = [0, 0];
  p7.held = false;
}

// Any button or slider under a toy moves it
els.controls.addEventListener("click", toyMoved);
els.controls.addEventListener("input", toyMoved);

// ============================================================================
// Each Toy's Name, Its Keys, What They Do, and What a Screen Reader Says
// ============================================================================
const across = (v) => `${Math.abs(v).toFixed(1)} ${v < 0 ? "left" : "right"}`;
const upDown = (v) => `${Math.abs(v).toFixed(1)} ${v < 0 ? "down" : "up"}`;
const degrees = (rad) => Math.round((((rad * 180) / Math.PI) % 360 + 360) % 360);

function setWarmth(T) {
  state.p1.temp = clampTemp(T);
  const slider = document.getElementById("p1-slider");
  if (slider) slider.value = String(state.p1.temp);
}

const TOYS = [
  {
    name: "Toy: a warm lantern",
    keys: "Up and down arrow keys warm and cool the cabin.",
    move: (dx, dy, step) => setWarmth(state.p1.temp + (dx + dy) * step * 30),
    say: () => `The warmth is ${state.p1.temp.toFixed(0)}.`,
  },
  {
    name: "Toy: a kite in the wind",
    keys: "Arrow keys pull the wind arrow.",
    move: (dx, dy, step) => {
      const [wx, wy] = state.p2.wind;
      state.p2.wind = [clamp(wx + dx * step, REACH.windX), clamp(wy + dy * step, REACH.windY)];
    },
    say: () => `The wind arrow goes ${across(state.p2.wind[0])} and ${upDown(state.p2.wind[1])}.`,
  },
  {
    name: "Toy: a house on a quilt",
    keys: "Arrow keys pull one bright arrow. Space picks the other one.",
    move: (dx, dy, step) => {
      const c = state.activeHandle === "e2" ? 1 : 0;
      const M = state.p3.M;
      M[0][c] = clamp(M[0][c] + dx * step, REACH.quilt);
      M[1][c] = clamp(M[1][c] + dy * step, REACH.quilt);
    },
    swap: () => {
      state.activeHandle = state.activeHandle === "e2" ? "e1" : "e2";
      return state.activeHandle === "e2" ? "The green arrow." : "The gold arrow.";
    },
    say: () => {
      const M = state.p3.M;
      return (
        `The gold arrow goes ${across(M[0][0])} and ${upDown(M[1][0])}. ` +
        `The green arrow goes ${across(M[0][1])} and ${upDown(M[1][1])}.` +
        (quiltArea(M) < 0 ? " The house is flipped." : "")
      );
    },
  },
  {
    name: "Toy: a block of clouds",
    keys: "Arrow keys turn and tip the clouds.",
    move: (dx, dy, step) => {
      state.p4.yaw += dx * step;
      state.p4.pitch = clamp(state.p4.pitch - dy * step, REACH.pitch);
    },
    say: () =>
      `The clouds are turned ${degrees(state.p4.yaw)} degrees and tipped ${degrees(state.p4.pitch)}. ` +
      `The wind is ${across(state.p4.shear)}. The ${["low", "middle", "high"][state.p4.inspectZ]} clouds are bright.`,
  },
  {
    name: "Toy: boats on a pond",
    keys: "Hold an arrow key to stir the pond.",
    move: (dx, dy, step) => {
      const c = state.p5.stirCenter;
      c.x = clamp(c.x + dx * step, REACH.pondX);
      c.y = clamp(c.y + dy * step, REACH.pondY);
      c.active = true;
    },
    say: () => {
      const s = state.p5.swirl;
      if (Math.abs(s) < 0.01) return "The water is still.";
      return `The water turns ${s > 0 ? "left" : "right"}, ${Math.abs(s).toFixed(1)} fast.`;
    },
  },
  {
    name: "Toy: a marble on a hill",
    keys: "Left and right arrow keys move the marble. Space lets it go.",
    move: (dx, dy, step) => {
      state.p6.x = clamp(state.p6.x + dx * step, REACH.hill);
      state.p6.vx = 0;
      state.p6.rolling = false;
    },
    go: () => (state.p6.rolling = true),
    moving: () => state.p6.rolling,
    say: () => {
      const { x } = state.p6;
      const where = Math.abs(slope(x)) < 0.02 ? "resting" : "on the slope";
      return `The marble is ${where}, ${across(x)} of the middle.`;
    },
  },
  {
    name: "Toy: balls on springs",
    keys: "Arrow keys pull a little ball. Space picks the other one. Enter lets go.",
    move: (dx, dy, step) => {
      const p7 = state.p7;
      const [ball, speed] = state.activeHandle === "h2" ? ["h2", "v2"] : ["h1", "v1"];
      p7[ball] = [clamp(p7[ball][0] + dx * step, REACH.ballX), clamp(p7[ball][1] + dy * step, REACH.ballY)];
      p7[speed] = [0, 0];
      p7.held = true;
    },
    swap: () => {
      state.activeHandle = state.activeHandle === "h2" ? "h1" : "h2";
      return state.activeHandle === "h2" ? "The right ball." : "The left ball.";
    },
    go: () => (state.p7.held = false),
    moving: () =>
      !state.p7.held && computeMoleculeMetrics(state.p7.oxygen, state.p7.h1, state.p7.h2).energy > 0.01,
    say: () => {
      const m = computeMoleculeMetrics(state.p7.oxygen, state.p7.h1, state.p7.h2);
      return `The springs are ${m.r1.toFixed(1)} and ${m.r2.toFixed(1)} long.${m.energy < 0.01 ? " The balls are at rest." : ""}`;
    },
  },
  {
    name: "Toy: a sleepy fox on the hills",
    keys: "Left and right arrow keys move the fox. Space lets her find the comfiest spot.",
    move: (dx, dy, step) => {
      state.p8.foxX = clamp(state.p8.foxX + dx * step, REACH.fox);
      state.p8.foxV = 0;
      state.p8.seeking = false;
    },
    go: () => (state.p8.seeking = true),
    moving: () => state.p8.seeking,
    say: () =>
      Math.abs(state.p8.foxX - exactCoziest.x) < 0.03
        ? "The fox is asleep in the comfiest spot."
        : `The fox is awake on the hill, ${Math.abs(state.p8.foxX - exactCoziest.x).toFixed(1)} from the comfiest spot.`,
  },
];

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

els.canvas.addEventListener("keydown", (evt) => {
  if (evt.ctrlKey || evt.metaKey || evt.altKey) return;
  const toy = TOYS[state.spreadIdx];
  if (ARROWS[evt.key]) {
    // Shift moves in small steps, so a key can reach any place a finger can
    toy.move(...ARROWS[evt.key], evt.shiftKey ? 0.01 : 0.1);
    toyMoved();
  } else if (evt.key === " " && toy.swap) {
    announce(toy.swap());
  } else if ((evt.key === " " || evt.key === "Enter") && toy.go) {
    toy.go();
    toyMoved();
  } else {
    return;
  }
  evt.preventDefault();
  evt.stopPropagation(); // the same keys turn the page everywhere else
});

function letGoOfKeys() {
  state.p5.stirCenter.active = false;
  state.p7.held = false;
}
els.canvas.addEventListener("keyup", (evt) => {
  if (ARROWS[evt.key]) state.p5.stirCenter.active = false;
});
els.canvas.addEventListener("blur", letGoOfKeys);

// ============================================================================
// Canvas Sizing & Coordinate Helpers
// ============================================================================
function syncCanvasResolution() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = els.canvas.getBoundingClientRect();
  const targetW = Math.max(1, Math.round(rect.width * dpr));
  const targetH = Math.max(1, Math.round(rect.height * dpr));
  if (els.canvas.width !== targetW || els.canvas.height !== targetH) {
    els.canvas.width = targetW;
    els.canvas.height = targetH;
  }
  return { w: rect.width || 560, h: rect.height || 420 };
}

function getCanvasPointer(evt) {
  const rect = els.canvas.getBoundingClientRect();
  return {
    x: evt.clientX - rect.left,
    y: evt.clientY - rect.top,
    w: rect.width || 560,
    h: rect.height || 420,
  };
}

// ============================================================================
// Pointer Interactions on the Right-Leaf Toy Canvas
// ============================================================================
els.canvas.addEventListener("pointerdown", (evt) => {
  els.canvas.setPointerCapture(evt.pointerId);
  const pt = getCanvasPointer(evt);
  state.pointerDown = true;
  state.lastPointer = { x: pt.x, y: pt.y };
  letGoOfKeys();
  handlePointerStartOrMove(pt, true);
  toyMoved();
});

els.canvas.addEventListener("pointermove", (evt) => {
  if (!state.pointerDown) return;
  const pt = getCanvasPointer(evt);
  handlePointerStartOrMove(pt, false);
  state.lastPointer = { x: pt.x, y: pt.y };
});

function releasePointer() {
  if (state.spreadIdx === 5 && state.pointerDown) {
    state.p6.rolling = true;
  }
  if (state.spreadIdx === 7 && state.pointerDown) {
    state.p8.seeking = true;
  }
  state.pointerDown = false;
  state.activeHandle = null;
  state.p5.stirCenter.active = false;
}

els.canvas.addEventListener("pointerup", releasePointer);
els.canvas.addEventListener("pointercancel", releasePointer);

function handlePointerStartOrMove(pt, isStart) {
  const idx = state.spreadIdx;

  if (idx === 0) {
    // Drag thermometer vertically
    const topY = pt.h * 0.16;
    const botY = pt.h * 0.80;
    const ratio = 1 - Math.max(0, Math.min(1, (pt.y - topY) / (botY - topY)));
    setWarmth(260 + ratio * 90);
  } else if (idx === 1) {
    // Set 2D wind vector from origin at bottom-left launch post
    const ox = pt.w * 0.22;
    const oy = pt.h * 0.72;
    const scale = Math.min(pt.w, pt.h) * 0.22;
    const wx = clamp((pt.x - ox) / scale, REACH.windX);
    const wy = clamp((oy - pt.y) / scale, REACH.windY);
    state.p2.wind = [wx, wy];
  } else if (idx === 2) {
    // Drag basis vector handles e1 = [M00, M10] or e2 = [M01, M11]
    const cx = pt.w * 0.5;
    const cy = pt.h * 0.56;
    const sc = Math.min(pt.w, pt.h) * 0.24;
    const mx = (pt.x - cx) / sc;
    const my = (cy - pt.y) / sc;
    if (isStart) {
      const e1 = [state.p3.M[0][0], state.p3.M[1][0]];
      const e2 = [state.p3.M[0][1], state.p3.M[1][1]];
      const d1 = Math.hypot(mx - e1[0], my - e1[1]);
      const d2 = Math.hypot(mx - e2[0], my - e2[1]);
      state.activeHandle = d1 <= d2 ? "e1" : "e2";
    }
    const clampedX = clamp(mx, REACH.quilt);
    const clampedY = clamp(my, REACH.quilt);
    if (state.activeHandle === "e1") {
      state.p3.M[0][0] = clampedX;
      state.p3.M[1][0] = clampedY;
    } else {
      state.p3.M[0][1] = clampedX;
      state.p3.M[1][1] = clampedY;
    }
  } else if (idx === 3) {
    // Orbit 3D cloud cube
    if (!isStart) {
      const dx = pt.x - state.lastPointer.x;
      const dy = pt.y - state.lastPointer.y;
      state.p4.yaw += dx * 0.011;
      state.p4.pitch = clamp(state.p4.pitch + dy * 0.009, REACH.pitch);
    }
  } else if (idx === 4) {
    // Stir the twilight pond
    const cx = pt.w * 0.5;
    const cy = pt.h * 0.5;
    const sc = Math.min(pt.w, pt.h) * 0.34;
    state.p5.stirCenter = {
      x: (pt.x - cx) / sc,
      y: (cy - pt.y) / sc,
      active: true,
    };
  } else if (idx === 5) {
    // Drag marble x along hillside [-2.05, 2.05]
    const xWorld = ((pt.x / pt.w) - 0.5) * 4.2;
    state.p6.x = clamp(xWorld, REACH.hill);
    state.p6.vx = 0;
    state.p6.rolling = false;
  } else if (idx === 6) {
    // Pull hydrogen atom 1 or 2
    const cx = pt.w * 0.5;
    const cy = pt.h * 0.56;
    const sc = Math.min(pt.w, pt.h) * 0.25;
    const wx = clamp((pt.x - cx) / sc, REACH.ballX);
    const wy = clamp((cy - pt.y) / sc, REACH.ballY);
    if (isStart) {
      const d1 = Math.hypot(wx - state.p7.h1[0], wy - state.p7.h1[1]);
      const d2 = Math.hypot(wx - state.p7.h2[0], wy - state.p7.h2[1]);
      state.activeHandle = d1 <= d2 ? "h1" : "h2";
    }
    if (state.activeHandle === "h1") {
      state.p7.h1 = [wx, wy];
      state.p7.v1 = [0, 0];
    } else {
      state.p7.h2 = [wx, wy];
      state.p7.v2 = [0, 0];
    }
  } else if (idx === 7) {
    // Place sleepy fox anywhere on the valley curve [-1.1, 2.3]
    const xWorld = -1.1 + (pt.x / pt.w) * 3.4;
    state.p8.foxX = clamp(xWorld, REACH.fox);
    state.p8.foxV = 0;
    state.p8.seeking = false;
    state.p8.trail = [state.p8.foxX];
  }
}

// ============================================================================
// Drawing Helpers & Per-Spread Renderers
// ============================================================================
function drawArrow(x1, y1, x2, y2, color, width = 3) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const angle = Math.atan2(dy, dx);
  const head = Math.min(13, 6 + width * 1.5);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle - 0.45), y2 - head * Math.sin(angle - 0.45));
  ctx.lineTo(x2 - head * Math.cos(angle + 0.45), y2 - head * Math.sin(angle + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Shows a keyboard reader which of two handles the arrow keys will move
function drawKeyRing(x, y, r) {
  if (!els.canvas.matches(":focus-visible")) return;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

// Spread 1: Scalar Lantern & Thermometer
function renderSpread1(w, h, dt) {
  const T = state.p1.temp;
  const glow = Math.max(0, Math.min(1, lanternGlow(T)));

  // Starry cabin window sky
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 22; i++) {
    const sx = ((i * 97) % 100) * 0.0075 * w + 24;
    const sy = ((i * 53) % 100) * 0.006 * h + 20;
    const pulse = 0.45 + 0.55 * Math.sin(state.time * (1.4 + glow * 2.5) + i);
    ctx.fillStyle = `rgba(247, 241, 227, ${0.25 + 0.65 * pulse * (0.4 + 0.6 * glow)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.4 + (i % 3) * 0.9 * (0.7 + 0.5 * glow), 0, Math.PI * 2);
    ctx.fill();
  }

  // Wooden windowsill
  ctx.fillStyle = "#2b2118";
  ctx.fillRect(0, h * 0.77, w, h * 0.23);
  ctx.fillStyle = "#8c6239";
  ctx.fillRect(w * 0.06, h * 0.75, w * 0.68, 12);

  // Concentric warm lantern aura
  const lx = w * 0.30;
  const ly = h * 0.57;
  const maxR = (75 + glow * 135);
  const grad = ctx.createRadialGradient(lx, ly, 8, lx, ly, maxR);
  grad.addColorStop(0, `rgba(255, 228, 138, ${0.45 + 0.5 * glow})`);
  grad.addColorStop(0.5, `rgba(244, 185, 66, ${0.15 + 0.3 * glow})`);
  grad.addColorStop(1, "rgba(244, 185, 66, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(lx, ly, maxR, 0, Math.PI * 2);
  ctx.fill();

  // Lantern body
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.roundRect(lx - 28, h * 0.70, 56, 22, 6);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 244, 196, ${0.4 + 0.6 * glow})`;
  ctx.beginPath();
  ctx.roundRect(lx - 20, ly - 28, 40, 56, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(lx - 22, ly - 28, 44, 56);

  // Coral cocoa mug + rising steam
  const mx = w * 0.56;
  const my = h * 0.66;
  for (const p of state.p1.steam) {
    p.y += lessMotion.matches ? 0 : dt * (0.18 + glow * 0.55);
    if (p.y > 1) p.y -= 1;
    const sx = mx + Math.sin(p.y * 5 + p.phase + state.time * 2) * (6 + 10 * glow);
    const sy = my - 10 - p.y * (35 + 65 * glow);
    ctx.fillStyle = `rgba(247, 241, 227, ${(1 - p.y) * (0.12 + 0.55 * glow)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 3 + p.y * 7 * glow, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(mx + 22, my + 16, 11, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.roundRect(mx - 22, my, 44, 38, 7);
  ctx.fill();

  // Interactive Scalar Thermometer on Right
  const tx = w * 0.84;
  const topY = h * 0.16;
  const botY = h * 0.78;
  ctx.fillStyle = "#1c2842";
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(tx - 13, topY, 26, botY - topY, 13);
  ctx.fill();
  ctx.stroke();

  const fillH = glow * (botY - topY - 14);
  const barGrad = ctx.createLinearGradient(0, botY, 0, topY);
  barGrad.addColorStop(0, PALETTE.teal);
  barGrad.addColorStop(0.5, PALETTE.gold);
  barGrad.addColorStop(1, PALETTE.coral);
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(tx - 8, botY - fillH - 8, 16, fillH + 8, 8);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(tx, botY + 6, 20, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.coral;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.cream;
  const kid = state.mode === "kid";
  ctx.font = kid ? "700 16px system-ui, sans-serif" : "700 14px ui-monospace, monospace";
  ctx.textAlign = "center";
  // The same words as the buttons, each up to halfway to the next one
  const word = T < 291.5 ? "Frosty" : T < 326 ? "Cozy" : "Toasty";
  ctx.fillText(kid ? word : `${T.toFixed(1)} K`, tx, topY - 12);

  setReadout(`temp = ${T.toFixed(1)} K (rank 0) · lantern_glow(T) = ${glow.toFixed(3)}`);
}

// Spread 2: Vector Breeze & Paper Kite
function renderSpread2(w, h, dt) {
  const wind = state.p2.wind;
  const targetKite = kitePos(wind);
  state.p2.kiteActual[0] += (targetKite[0] - state.p2.kiteActual[0]) * Math.min(1, dt * 7);
  state.p2.kiteActual[1] += (targetKite[1] - state.p2.kiteActual[1]) * Math.min(1, dt * 7);

  // Sky & geometric seafoam ocean waves
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.76);
  sky.addColorStop(0, PALETTE.navy);
  sky.addColorStop(1, "#1e3554");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  for (let row = 0; row < 3; row++) {
    const baseY = h * (0.78 + row * 0.075);
    ctx.fillStyle = row === 1 ? "#2b8a80" : PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 20; x += 20) {
      const wave = Math.sin(x * 0.03 + state.time * (1.8 + row * 0.5) + row) * 7;
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  const ox = w * 0.22;
  const oy = h * 0.72;
  const sc = Math.min(w, h) * 0.22;

  // Coordinate grid guides
  ctx.strokeStyle = "rgba(247, 241, 227, 0.12)";
  ctx.lineWidth = 1;
  for (let g = -2; g <= 3; g++) {
    ctx.beginPath();
    ctx.moveTo(ox + g * sc, 0);
    ctx.lineTo(ox + g * sc, h * 0.76);
    ctx.stroke();
  }
  for (let g = 0; g <= 3; g++) {
    ctx.beginPath();
    ctx.moveTo(0, oy - g * sc);
    ctx.lineTo(w, oy - g * sc);
    ctx.stroke();
  }

  const wxPx = ox + wind[0] * sc;
  const wyPx = oy - wind[1] * sc;

  // Dashed component legs [wx, wy]
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(wxPx, oy);
  ctx.lineTo(wxPx, wyPx);
  ctx.stroke();
  ctx.restore();

  // Wind Vector Arrow
  drawArrow(ox, oy, wxPx, wyPx, PALETTE.teal, 4);
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.arc(wxPx, wyPx, 7, 0, Math.PI * 2);
  ctx.fill();

  // Tethered Red Paper Kite at kite_pos(w) = 0.72 * w, bobbing a little
  const bob = Math.sin(state.time * 3.1) * 4;
  const kx = ox + state.p2.kiteActual[0] * sc;
  const ky = oy - state.p2.kiteActual[1] * sc + bob;

  // Kite string
  ctx.strokeStyle = "rgba(247, 241, 227, 0.8)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.quadraticCurveTo((ox + kx) * 0.5, (oy + ky) * 0.5 + 18, kx, ky);
  ctx.stroke();

  // Golden ribbon tail
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(kx, ky + 18);
  for (let t = 1; t <= 5; t++) {
    ctx.lineTo(
      kx - wind[0] * t * 7 + Math.sin(state.time * 5 + t) * 6,
      ky + 18 + t * 9
    );
  }
  ctx.stroke();

  // Diamond kite body
  const tilt = Math.atan2(wind[0], Math.max(0.3, wind[1])) * 0.45;
  ctx.save();
  ctx.translate(kx, ky);
  ctx.rotate(tilt);
  ctx.fillStyle = PALETTE.coral;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(18, 0);
  ctx.lineTo(0, 26);
  ctx.lineTo(-18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const spd = windSpeed(wind);
  setReadout(`wind = [${wind[0].toFixed(2)}, ${wind[1].toFixed(2)}] · ||wind|| = ${spd.toFixed(2)}`);
}

// Spread 3: Matrix Patchwork Quilt & House
function renderSpread3(w, h) {
  const M = state.p3.M;
  const cx = w * 0.5;
  const cy = h * 0.56;
  const sc = Math.min(w, h) * 0.24;

  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);

  const toScreen = (p) => {
    const tp = quiltStep(M, p);
    return [cx + tp[0] * sc, cy - tp[1] * sc];
  };

  // Patchwork quilt squares [-2..1] x [-1..1]
  const patchColors = [
    "rgba(75, 179, 167, 0.28)",
    "rgba(244, 185, 66, 0.26)",
    "rgba(232, 106, 88, 0.26)",
    "rgba(247, 241, 227, 0.18)",
  ];
  for (let gx = -2; gx < 2; gx++) {
    for (let gy = -2; gy < 2; gy++) {
      const p0 = toScreen([gx, gy]);
      const p1 = toScreen([gx + 1, gy]);
      const p2 = toScreen([gx + 1, gy + 1]);
      const p3 = toScreen([gx, gy + 1]);
      ctx.fillStyle = patchColors[Math.abs(gx * 3 + gy) % patchColors.length];
      ctx.strokeStyle = "rgba(247, 241, 227, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Little wooden house polygon transformed by M
  const wallPts = [
    [0.15, 0.0],
    [0.95, 0.0],
    [0.95, 0.72],
    [0.15, 0.72],
  ].map(toScreen);
  ctx.fillStyle = PALETTE.cream;
  ctx.strokeStyle = PALETTE.navy;
  ctx.lineWidth = 2;
  ctx.beginPath();
  wallPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const roofPts = [
    [0.06, 0.72],
    [1.04, 0.72],
    [0.55, 1.18],
  ].map(toScreen);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  roofPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Door
  const doorPts = [
    [0.45, 0.0],
    [0.66, 0.0],
    [0.66, 0.42],
    [0.45, 0.42],
  ].map(toScreen);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  doorPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();

  // Interactive Basis Column Handles e1 (gold) & e2 (teal)
  const e1Px = [cx + M[0][0] * sc, cy - M[1][0] * sc];
  const e2Px = [cx + M[0][1] * sc, cy - M[1][1] * sc];
  drawArrow(cx, cy, e1Px[0], e1Px[1], PALETTE.gold, 4);
  drawArrow(cx, cy, e2Px[0], e2Px[1], PALETTE.teal, 4);

  for (const [px, py, col] of [
    [e1Px[0], e1Px[1], PALETTE.gold],
    [e2Px[0], e2Px[1], PALETTE.teal],
  ]) {
    if ((col === PALETTE.teal) === (state.activeHandle === "e2")) drawKeyRing(px, py, 14);
    ctx.fillStyle = col;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const area = quiltArea(M);
  const mirrorTag = area < 0 ? " (mirrored!)" : "";
  setReadout(`M = [[${M[0][0].toFixed(2)}, ${M[0][1].toFixed(2)}], [${M[1][0].toFixed(2)}, ${M[1][1].toFixed(2)}]] · area = ${area.toFixed(2)}${mirrorTag}`);
}

// Spread 4: 3D Cloud Tensor Cube
function renderSpread4(w, h) {
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);

  // Tiny mountain island below
  ctx.fillStyle = "#16304a";
  ctx.fillRect(0, h * 0.83, w, h * 0.17);
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.85);
  ctx.lineTo(w * 0.48, h * 0.72);
  ctx.lineTo(w * 0.56, h * 0.78);
  ctx.lineTo(w * 0.62, h * 0.74);
  ctx.lineTo(w * 0.70, h * 0.85);
  ctx.closePath();
  ctx.fill();

  const yaw = state.p4.yaw;
  const pitch = state.p4.pitch;
  const shear = state.p4.shear;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const scale = Math.min(w, h) * 0.135;

  const voxels = [];
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      for (let z = 0; z < 3; z++) {
        const density = cloudGrid[x][y][z];
        const sx = cloudShear(x - 1.5, z, shear);
        const sy = y - 1.5;
        const sz = (z - 1.0) * 1.15;

        // 3D rotation
        const rx = sx * cosY - sy * sinY;
        const ry = sx * sinY + sy * cosY;
        const screenX = w * 0.5 + rx * scale;
        const screenY = h * 0.43 - (sz * cosP - ry * sinP) * scale;
        const depth = ry * cosP + sz * sinP;

        voxels.push({ x, y, z, density, screenX, screenY, depth });
      }
    }
  }

  voxels.sort((a, b) => a.depth - b.depth);

  for (const v of voxels) {
    const isHighlight = v.z === state.p4.inspectZ;
    const radius = (8 + v.density * 21) * (isHighlight ? 1.12 : 0.92);
    const alpha = (0.2 + v.density * 0.72) * (isHighlight ? 1.0 : 0.55);

    ctx.fillStyle = isHighlight
      ? `rgba(247, 241, 227, ${alpha})`
      : `rgba(244, 185, 66, ${alpha * 0.85})`;
    ctx.beginPath();
    ctx.arc(v.screenX, v.screenY, radius, 0, Math.PI * 2);
    ctx.fill();

    if (isHighlight && v.density > 0.45) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  const sample = cloudGrid[2][2][state.p4.inspectZ];
  setReadout(`cloud[2, 2, ${state.p4.inspectZ}] = ${sample.toFixed(3)} · shape = [4, 4, 3] · shear = ${shear.toFixed(2)}`);
}

// Spread 5: Tensor Field Pond
function renderSpread5(w, h, dt) {
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const sc = Math.min(w, h) * 0.34;
  const swirl = state.p5.swirl;

  const finger = state.p5.stirCenter;
  const evalVel = (x, y) =>
    finger.active ? pond(x, y, finger.x, finger.y, swirl) : velField(x, y, swirl);

  // With reduced motion the water runs only while the reader stirs it, and just after
  if (finger.active) state.p5.run = 0.4;
  else state.p5.run = Math.max(0, state.p5.run - dt);
  const flowDt = lessMotion.matches && state.p5.run === 0 ? 0 : dt;

  // Vector field arrows grid
  for (let gx = -1.35; gx <= 1.36; gx += 0.45) {
    for (let gy = -1.05; gy <= 1.06; gy += 0.42) {
      const [vx, vy] = evalVel(gx, gy);
      const px = cx + gx * sc;
      const py = cy - gy * sc;
      drawArrow(px, py, px + vx * 14, py - vy * 14, "rgba(75, 179, 167, 0.48)", 1.8);
    }
  }

  // Glowing fireflies
  for (const f of state.p5.fireflies) {
    [f.x, f.y] = sail([f.x, f.y], evalVel, flowDt * 0.45);
    const fx = cx + f.x * sc;
    const fy = cy - f.y * sc;
    const glow = 0.5 + 0.5 * Math.sin(state.time * 4 + f.phase);
    ctx.fillStyle = `rgba(244, 185, 66, ${0.35 + 0.6 * glow})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 3 + glow * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Paper boats advected by vel(x, y)
  for (const b of state.p5.boats) {
    [b.x, b.y] = sail([b.x, b.y], evalVel, flowDt * 0.55);
    const [vx, vy] = evalVel(b.x, b.y);
    const heading = Math.atan2(-vy, vx);
    const bx = cx + b.x * sc;
    const by = cy - b.y * sc;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(heading);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-11, 8);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-11, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Where the reader is stirring
  if (finger.active) {
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + finger.x * sc, cy - finger.y * sc, 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  const b0 = state.p5.boats[0];
  const v0 = evalVel(b0.x, b0.y);
  setReadout(`boat = (${b0.x.toFixed(2)}, ${b0.y.toFixed(2)}) · vel(x, y) = [${v0[0].toFixed(2)}, ${v0[1].toFixed(2)}]`);
}

// Spread 6: Slopes & Gradients ('[x] hill(x))
function renderSpread6(w, h, dt) {
  if (state.p6.rolling) {
    const force = downhillPush(state.p6.x);
    if (lessMotion.matches) {
      // Straight down to the bottom, with no rocking past it
      state.p6.vx = 0;
      state.p6.x = clamp(state.p6.x + force * dt * 2.4, REACH.hill);
    } else {
      state.p6.vx = (state.p6.vx + force * dt * 3.8) * Math.exp(-1.5 * dt);
      state.p6.x = clamp(state.p6.x + state.p6.vx * dt, REACH.hill);
    }
    if (Math.abs(force) < 1e-3 && Math.abs(state.p6.vx) < 1e-3) {
      state.p6.rolling = false;
    }
  }

  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);

  const xToPx = (x) => (x / 4.2 + 0.5) * w;
  const yToPx = (y) => h * 0.78 - (y - 0.35) * (h * 0.36);

  // Rolling seafoam hillside fill
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let px = 0; px <= w; px += 4) {
    const xw = (px / w - 0.5) * 4.2;
    ctx.lineTo(px, yToPx(hill(xw)));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let px = 0; px <= w; px += 4) {
    const xw = (px / w - 0.5) * 4.2;
    const py = yToPx(hill(xw));
    if (px === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Tangent line at marble x
  const mx = state.p6.x;
  const my = hill(mx);
  const g = slope(mx);
  const push = downhillPush(mx);

  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(xToPx(mx - 0.65), yToPx(my - g * 0.65));
  ctx.lineTo(xToPx(mx + 0.65), yToPx(my + g * 0.65));
  ctx.stroke();
  ctx.restore();

  // Marble & downhill push arrow (-'[x] hill(x))
  const mpx = xToPx(mx);
  const mpy = yToPx(my) - 14;
  drawArrow(mpx, mpy - 22, mpx + push * 58, mpy - 22, PALETTE.coral, 4);

  const mGrad = ctx.createRadialGradient(mpx - 4, mpy - 4, 2, mpx, mpy, 15);
  mGrad.addColorStop(0, PALETTE.gold);
  mGrad.addColorStop(1, PALETTE.coral);
  ctx.fillStyle = mGrad;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mpx, mpy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  setReadout(`x = ${mx.toFixed(2)} · '[x] hill(x) = ${g.toFixed(3)} · push = ${push.toFixed(3)}`);
}

// Spread 7: Springs & Water Molecule
function renderSpread7(w, h, dt) {
  const ox = state.p7.oxygen;
  if (lessMotion.matches && !state.moved.has(6)) {
    restMolecule();
  } else if (!state.pointerDown && !state.p7.held) {
    // Finite-difference negative gradient relaxation on water_energy
    const eps = 1e-4;
    const base = computeMoleculeMetrics(ox, state.p7.h1, state.p7.h2).energy;
    const gx1 =
      (computeMoleculeMetrics(ox, [state.p7.h1[0] + eps, state.p7.h1[1]], state.p7.h2).energy - base) / eps;
    const gy1 =
      (computeMoleculeMetrics(ox, [state.p7.h1[0], state.p7.h1[1] + eps], state.p7.h2).energy - base) / eps;
    const gx2 =
      (computeMoleculeMetrics(ox, state.p7.h1, [state.p7.h2[0] + eps, state.p7.h2[1]]).energy - base) / eps;
    const gy2 =
      (computeMoleculeMetrics(ox, state.p7.h1, [state.p7.h2[0], state.p7.h2[1] + eps]).energy - base) / eps;

    if (lessMotion.matches) {
      // Ease straight to rest, with no boing
      const ease = (g) => clamp(-g * dt * 0.16, [-0.04, 0.04]);
      state.p7.h1 = [state.p7.h1[0] + ease(gx1), state.p7.h1[1] + ease(gy1)];
      state.p7.h2 = [state.p7.h2[0] + ease(gx2), state.p7.h2[1] + ease(gy2)];
      state.p7.v1 = [0, 0];
      state.p7.v2 = [0, 0];
    } else {
      const damp = Math.exp(-3.4 * dt);
      state.p7.v1[0] = (state.p7.v1[0] - gx1 * dt * 1.4) * damp;
      state.p7.v1[1] = (state.p7.v1[1] - gy1 * dt * 1.4) * damp;
      state.p7.v2[0] = (state.p7.v2[0] - gx2 * dt * 1.4) * damp;
      state.p7.v2[1] = (state.p7.v2[1] - gy2 * dt * 1.4) * damp;

      state.p7.h1[0] += state.p7.v1[0] * dt;
      state.p7.h1[1] += state.p7.v1[1] * dt;
      state.p7.h2[0] += state.p7.v2[0] * dt;
      state.p7.h2[1] += state.p7.v2[1] * dt;
    }
  }

  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.56;
  const sc = Math.min(w, h) * 0.25;
  const toPx = (p) => [cx + p[0] * sc, cy - p[1] * sc];

  const oPx = toPx(ox);
  const h1Px = toPx(state.p7.h1);
  const h2Px = toPx(state.p7.h2);

  // Coiled golden brass springs
  const drawSpring = (pA, pB) => {
    const dx = pB[0] - pA[0];
    const dy = pB[1] - pA[1];
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const coils = 12;
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pA[0], pA[1]);
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const side = i % 2 === 0 ? 9 : -9;
      ctx.lineTo(pA[0] + dx * t + nx * side, pA[1] + dy * t + ny * side);
    }
    ctx.lineTo(pB[0], pB[1]);
    ctx.stroke();
  };

  drawSpring(oPx, h1Px);
  drawSpring(oPx, h2Px);

  // Oxygen (coral) & Hydrogens (seafoam)
  const drawSphere = (pt, r, color, label) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.navy;
    ctx.font = "800 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pt[0], pt[1]);
  };

  drawSphere(oPx, 30, PALETTE.coral, "O");
  drawSphere(h1Px, 22, PALETTE.teal, "H₁");
  drawSphere(h2Px, 22, PALETTE.teal, "H₂");

  const held = state.activeHandle === "h2" ? h2Px : h1Px;
  drawKeyRing(held[0], held[1], 28);

  const m = computeMoleculeMetrics(ox, state.p7.h1, state.p7.h2);
  setReadout(`r₁=${m.r1.toFixed(2)}, r₂=${m.r2.toFixed(2)} (r₀=1.15) · θ=${m.angleDeg.toFixed(1)}° · E=${m.energy.toFixed(3)}`);
}

// Spread 8: @ Selection Cozy Fox Valley
function renderSpread8(w, h, dt) {
  const waiting = lessMotion.matches && !state.moved.has(7);
  if (state.p8.seeking && !state.pointerDown && !waiting) {
    const g = valleyGradient(state.p8.foxX);
    if (lessMotion.matches) {
      state.p8.foxV = 0;
      state.p8.foxX -= g * dt * 2.6;
    } else {
      state.p8.foxV = (state.p8.foxV - g * dt * 4.6) * Math.exp(-2.8 * dt);
      state.p8.foxX += state.p8.foxV * dt;
    }
    if (Math.abs(state.p8.foxX - exactCoziest.x) < 0.002 && Math.abs(state.p8.foxV) < 0.004) {
      state.p8.foxX = exactCoziest.x;
      state.p8.seeking = false;
    }
  }

  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, w, h);

  // Twinkling constellation stars
  for (let i = 0; i < 16; i++) {
    const sx = ((i * 73) % 92 + 4) * 0.01 * w;
    const sy = ((i * 41) % 38 + 5) * 0.01 * h;
    ctx.fillStyle = "rgba(247, 241, 227, 0.7)";
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const xToPx = (x) => ((x + 1.1) / 3.4) * w;
  const yToPx = (e) => h * 0.79 - (e - 0.35) * (h * 0.25);

  // Golden & seafoam valley hills
  ctx.fillStyle = "#256d66";
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let px = 0; px <= w; px += 4) {
    const xw = -1.1 + (px / w) * 3.4;
    ctx.lineTo(px, yToPx(valleyEnergy(xw)));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let px = 0; px <= w; px += 4) {
    const xw = -1.1 + (px / w) * 3.4;
    const py = yToPx(valleyEnergy(xw));
    if (px === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Exact @ argmin marker (x* = 0.835045)
  const optPx = xToPx(exactCoziest.x);
  const optPy = yToPx(exactCoziest.objective);
  ctx.strokeStyle = "rgba(244, 185, 66, 0.55)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(optPx, optPy);
  ctx.lineTo(optPx, h * 0.92);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = PALETTE.gold;
  ctx.font = "700 12px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(state.mode === "kid" ? "@" : `@ x* = ${exactCoziest.x.toFixed(3)}`, optPx, h * 0.95);

  // Curled geometric storybook fox at foxX
  const fx = xToPx(state.p8.foxX);
  const fy = yToPx(valleyEnergy(state.p8.foxX)) - 13;
  const asleep = Math.abs(state.p8.foxX - exactCoziest.x) < 0.03;

  // Fox body
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.ellipse(fx, fy, 20, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cream tail tip
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.ellipse(fx + 13, fy + 4, 8, 5, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Fox ears
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(fx - 15, fy - 6);
  ctx.lineTo(fx - 20, fy - 19);
  ctx.lineTo(fx - 8, fy - 11);
  ctx.moveTo(fx - 5, fy - 10);
  ctx.lineTo(fx - 3, fy - 21);
  ctx.lineTo(fx + 2, fy - 9);
  ctx.closePath();
  ctx.fill();

  if (asleep) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = "700 13px Georgia, serif";
    ctx.fillText("zZz ✦", fx + 18, fy - 18 - Math.sin(state.time * 2.4) * 3);
  }

  const curE = valleyEnergy(state.p8.foxX);
  setReadout(`fox x = ${state.p8.foxX.toFixed(3)} · E(x) = ${curE.toFixed(4)} · @ min x* = ${exactCoziest.x.toFixed(4)}`);
}

// ============================================================================
// Main Animation Loop
// ============================================================================
let lastTs = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;
  if (!lessMotion.matches) state.time += dt; // twinkling, waves and bobbing

  const { w, h } = syncCanvasResolution();
  ctx.save();
  // Fills the last row and column too when the size is not a whole number of pixels
  ctx.scale(els.canvas.width / w, els.canvas.height / h);

  switch (state.spreadIdx) {
    case 0:
      renderSpread1(w, h, dt);
      break;
    case 1:
      renderSpread2(w, h, dt);
      break;
    case 2:
      renderSpread3(w, h, dt);
      break;
    case 3:
      renderSpread4(w, h, dt);
      break;
    case 4:
      renderSpread5(w, h, dt);
      break;
    case 5:
      renderSpread6(w, h, dt);
      break;
    case 6:
      renderSpread7(w, h, dt);
      break;
    case 7:
      renderSpread8(w, h, dt);
      break;
  }

  ctx.restore();
  announceSettledToy(now);
  requestAnimationFrame(frame);
}

// ============================================================================
// Bootstrapping Navigation, Keyboard, Touch Swipe, & Print
// ============================================================================
function init() {
  // Build page dots
  BOOK_SPREADS.forEach((s, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "page-dot";
    dot.setAttribute("aria-label", `Page ${s.page}: ${s.title}`);
    dot.title = `Page ${s.page}: ${s.title}`;
    dot.textContent = String(s.page);
    dot.addEventListener("click", () => goToSpread(i));
    els.pageDots.appendChild(dot);
  });

  els.btnKid.addEventListener("click", () => setMode("kid"));
  els.btnScientist.addEventListener("click", () => setMode("scientist"));
  els.btnReadAloud.addEventListener("click", toggleReadAloud);
  els.btnPrint.addEventListener("click", () => {
    stopSpeech();
    window.print();
  });

  els.btnPrev.addEventListener("click", () => goToSpread(state.spreadIdx - 1));
  els.btnNext.addEventListener("click", () => goToSpread(state.spreadIdx + 1));

  // Keyboard page-flip (← / →)
  window.addEventListener("keydown", (evt) => {
    if (evt.target && ["INPUT", "TEXTAREA", "SELECT"].includes(evt.target.tagName)) return;
    if (evt.key === "ArrowRight") {
      evt.preventDefault();
      goToSpread(state.spreadIdx + 1);
    } else if (evt.key === "ArrowLeft") {
      evt.preventDefault();
      goToSpread(state.spreadIdx - 1);
    }
  });

  // Touch swipe on the left leaf (so right-leaf canvas dragging never accidentally flips pages)
  let swipeStartX = null;
  let swipeStartY = null;
  const leftLeaf = document.querySelector(".leaf-left");
  leftLeaf.addEventListener("touchstart", (evt) => {
    if (evt.touches.length === 1) {
      swipeStartX = evt.touches[0].clientX;
      swipeStartY = evt.touches[0].clientY;
    }
  }, { passive: true });

  leftLeaf.addEventListener("touchend", (evt) => {
    if (swipeStartX === null || evt.changedTouches.length === 0) return;
    const dx = evt.changedTouches[0].clientX - swipeStartX;
    const dy = evt.changedTouches[0].clientY - swipeStartY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      goToSpread(state.spreadIdx + (dx < 0 ? 1 : -1));
    }
    swipeStartX = null;
    swipeStartY = null;
  }, { passive: true });

  buildPrintableBook();

  // Resolve initial URL hash #page-1 .. #page-8
  const pageInAddress = () => {
    const match = window.location.hash.match(/^#page-(\d+)$/);
    return match ? Number(match[1]) - 1 : 0; // goToSpread keeps it inside the book
  };
  setMode("kid");
  goToSpread(pageInAddress(), false);
  window.addEventListener("hashchange", () => goToSpread(pageInAddress(), false));

  requestAnimationFrame(frame);
}

init();
})();

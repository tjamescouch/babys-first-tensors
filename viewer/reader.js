// The reader: opens any book on the shelf, turns its pages, reads aloud, listens for fingers
// and keys, speaks to screen readers and prints. A book adds itself with Reader.addBook.
// A plain script, so everything opens straight from disk. See sel-engine.js.
(() => {
"use strict";

const PALETTE = {
  navy: "#0d1321",
  navyLight: "#18233c",
  cream: "#f7f1e3",
  gold: "#f4b942",
  coral: "#e86a58",
  teal: "#4bb3a7",
};

const books = [];

const state = {
  book: null, // the open book, or null at the shelf
  spreadIdx: 0,
  mode: "kid", // "kid" | "scientist"
  speaking: false,
  pointerDown: false,
  activeHandle: null,
  lastPointer: { x: 0, y: 0 },
  time: 0,
  moved: new Set(), // pages whose toy the reader has moved
};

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
  shelf: document.getElementById("shelf"),
  shelfBooks: document.getElementById("shelf-books"),
  stage: document.getElementById("interactive-stage"),
  brandTitle: document.getElementById("brand-title"),
  readerNote: document.getElementById("reader-note"),
};

const ctx = els.canvas.getContext("2d");

// The reader asked their device for less motion: only what they move may move.
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v));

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
  const toy = state.book.toys[state.spreadIdx];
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
  const spread = state.book.spreads[state.spreadIdx];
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
// Printable Edition of the Open Book
// ============================================================================
function buildPrintableBook() {
  const spreadsHtml = state.book.spreads.map(
    (s) => `
    <article class="print-spread">
      <img src="${s.image}" alt="${escapeHtml(s.imageAlt)}" />
      <div>
        <div class="print-meta">Page ${s.page} of ${state.book.spreads.length} · ${escapeHtml(s.rankBadge)} · ${escapeHtml(s.shapeBadge)}</div>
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
      <img src="${state.book.cover}" alt="${escapeHtml(state.book.coverAlt)}" />
      <h1>${escapeHtml(state.book.title)}</h1>
      <p>${escapeHtml(state.book.coverSub)}</p>
      <p><strong>https://tjamescouch.github.io/babys-first-tensors/${state.book === books[0] ? "" : address(state.book, 0)}</strong></p>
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

function goToSpread(idx, updateHash = true, opened = false) {
  const clamped = Math.max(0, Math.min(state.book.spreads.length - 1, idx));
  const turned = opened || clamped !== state.spreadIdx;
  if (turned) {
    stopSpeech();
    els.readerNote.textContent = "";
  }
  state.spreadIdx = clamped;
  state.pointerDown = false;
  state.activeHandle = null;
  letGoOfKeys();
  settle.waiting = false;

  const spread = state.book.spreads[clamped];
  els.spreadContainer.classList.add("turning");
  setTimeout(() => els.spreadContainer.classList.remove("turning"), 160);

  els.pageNum.textContent = `Page ${spread.page} of ${state.book.spreads.length}`;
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
  els.btnNext.disabled = clamped === state.book.spreads.length - 1;

  for (const [i, btn] of Array.from(els.pageDots.children).entries()) {
    btn.classList.toggle("active", i === clamped);
    if (i === clamped) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }

  els.canvas.setAttribute("aria-label", state.book.toys[clamped].name);
  els.toyKeys.textContent = state.book.toys[clamped].keys;
  if (turned) {
    announce(
      `Page ${spread.page} of ${state.book.spreads.length}. ${spread.title}. Picture: ${spread.imageAlt}. ` +
        `${spread.rhyme.join(" ")} ${spread.kidPrompt}`
    );
  }

  state.book.mountControls(clamped);

  if (updateHash) {
    history.replaceState(null, "", address(state.book, clamped));
  }
}

// Any button or slider under a toy moves it
els.controls.addEventListener("click", toyMoved);
els.controls.addEventListener("input", toyMoved);

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

els.canvas.addEventListener("keydown", (evt) => {
  if (evt.ctrlKey || evt.metaKey || evt.altKey) return;
  const toy = state.book.toys[state.spreadIdx];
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
  state.book?.letGoOfKeys();
}
els.canvas.addEventListener("keyup", (evt) => {
  if (ARROWS[evt.key]) state.book.keyUp?.();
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
  return { w: rect.width || 560, h: rect.height || 420, dpr };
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
  state.book.drag(state.spreadIdx, pt, true);
  toyMoved();
});

els.canvas.addEventListener("pointermove", (evt) => {
  if (!state.pointerDown) return;
  const pt = getCanvasPointer(evt);
  state.book.drag(state.spreadIdx, pt, false);
  state.lastPointer = { x: pt.x, y: pt.y };
});

function releasePointer() {
  if (state.pointerDown) state.book.release(state.spreadIdx);
  state.pointerDown = false;
  state.activeHandle = null;
}

els.canvas.addEventListener("pointerup", releasePointer);
els.canvas.addEventListener("pointercancel", releasePointer);

// Shows a keyboard reader which of two handles the arrow keys will move
function drawKeyRing(x, y, r) {
  if (!els.canvas.matches(":focus-visible")) return;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

// ============================================================================
// Main Animation Loop
// ============================================================================
let lastTs = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;
  requestAnimationFrame(frame);
  if (!state.book) return;
  if (!lessMotion.matches) state.time += dt; // twinkling, waves and bobbing

  const { w, h, dpr } = syncCanvasResolution();
  ctx.save();
  ctx.scale(dpr, dpr);

  state.book.draw(state.spreadIdx, w, h, dt);

  ctx.restore();
  announceSettledToy(now);
}

// ============================================================================
// Bootstrapping Navigation, Keyboard, Touch Swipe, & Print
// ============================================================================
// Book one had the plain addresses first, so it keeps them. Later books put their name in front.
const address = (book, idx) => `#${book === books[0] ? "" : `${book.id}/`}page-${idx + 1}`;

function openBook(book, idx, quietly) {
  state.book = book;
  state.moved.clear();
  document.title = `${book.title} — An Interactive .sel Picture Book`;
  els.brandTitle.textContent = book.title;
  document.getElementById("sel-file").textContent = book.selFile;
  document.getElementById("witness-title").textContent = book.witness;
  els.pageDots.replaceChildren(
    ...book.spreads.map((s, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "page-dot";
      dot.setAttribute("aria-label", `Page ${s.page}: ${s.title}`);
      dot.title = `Page ${s.page}: ${s.title}`;
      dot.textContent = String(s.page);
      dot.addEventListener("click", () => goToSpread(i));
      return dot;
    })
  );
  showShelf(false);
  buildPrintableBook();
  goToSpread(idx, false, !quietly);
}

function closeBook(quietly) {
  stopSpeech();
  letGoOfKeys();
  settle.waiting = false;
  state.book = null;
  state.pointerDown = false;
  document.title = els.brandTitle.textContent = "Baby’s First Books";
  els.readerNote.textContent = "";
  els.printEdition.replaceChildren();
  // Youngest first; the ages rise with the books
  els.shelfBooks.innerHTML = [...books]
    .sort((a, b) => parseInt(a.age, 10) - parseInt(b.age, 10))
    .map(
      (b) => `
      <li><a class="shelf-book" href="${address(b, 0)}">
        <img src="${b.cover}" alt="${escapeHtml(b.coverAlt)}" width="1280" height="640" />
        <strong>${escapeHtml(b.title)}</strong>
        <span>${escapeHtml(b.tagline)}</span>
        <span class="shelf-age">Age ${escapeHtml(b.age)}</span>
      </a></li>`
    )
    .join("");
  showShelf(true);
  if (!quietly) announce("The shelf. Choose a book.");
}

function showShelf(open) {
  els.shelf.hidden = !open;
  els.stage.hidden = open;
  document.querySelectorAll(".for-reading").forEach((el) => (el.hidden = open));
}

/** Opens what the address asks for. Anything it does not know is page 1 of book one. */
function followAddress(first) {
  if (window.location.hash === "#shelf") {
    closeBook(first);
    return;
  }
  const [, id, page] = window.location.hash.match(/^#(?:([a-z]+)\/)?page-(\d+)$/) || [];
  const asked = books.find((b) => b.id === id);
  const book = asked || books[0];
  const idx = page && (asked || !id) ? Number(page) - 1 : 0; // goToSpread keeps it inside the book
  if (book === state.book) goToSpread(idx, false);
  else openBook(book, idx, first);
}

function init() {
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
    if (!state.book || evt.ctrlKey || evt.metaKey || evt.altKey) return;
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

  setMode("kid");
  followAddress(true);
  window.addEventListener("hashchange", () => followAddress(false));

  requestAnimationFrame(frame);
}

globalThis.Reader = {
  PALETTE,
  state,
  els,
  ctx,
  clamp,
  lessMotion,
  setReadout,
  drawKeyRing,
  addBook: (book) => books.push(book),
};

// The books are the scripts after this one, so wait for them
document.addEventListener("DOMContentLoaded", init);
})();


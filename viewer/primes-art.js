// Baby's First Primes: every picture in the book, drawn here in code with book one's five colours.
// Each page shows exactly as many acorns as its number.
(() => {
"use strict";

const NAVY = "#0d1321";
const CREAM = "#f7f1e3";
const GOLD = "#f4b942";
const CORAL = "#e86a58";
const TEAL = "#4bb3a7";
// Darker and lighter mixes of the five, for shade and light
const GOLD_DEEP = "#d9962b";
const CORAL_DEEP = "#c9503f";
const TEAL_DEEP = "#2b7f78";
const TEAL_DARK = "#1b4f55";
const BARK = "#3b2a26";
const CAP = "#8c5a3a";

// An acorn about 100 tall and 76 wide, around its middle. The toy draws the same one.
const ACORN = {
  stem: "M-4,-42 C-4,-54 0,-58 8,-63 L13,-58 C6,-54 4,-50 4,-42 Z",
  nut: "M-32,-12 C-38,20 -24,42 0,52 C24,42 38,20 32,-12 Z",
  shade: "M12,-12 C20,16 14,40 0,52 C24,42 38,20 32,-12 Z",
  shine: "M-21,2 C-21,14 -18,22 -13,29",
  cap: "M-39,-8 C-40,-36 -18,-46 0,-46 C18,-46 40,-36 39,-8 C20,0 -20,0 -39,-8 Z",
  scales: "M-31,-22 C-12,-14 12,-14 31,-22 M-22,-34 C-8,-28 8,-28 22,-34 M-14,-42 C-10,-28 -12,-14 -16,-5 M14,-42 C10,-28 12,-14 16,-5",
};

const acorn = (x, y, size, turn = 0) => `
  <g transform="translate(${x} ${y}) rotate(${turn}) scale(${size / 100})">
    <path d="${ACORN.stem}" fill="${BARK}"/>
    <path d="${ACORN.nut}" fill="${GOLD}"/>
    <path d="${ACORN.shade}" fill="${GOLD_DEEP}"/>
    <path d="${ACORN.shine}" fill="none" stroke="${CREAM}" stroke-width="5" stroke-linecap="round"/>
    <path d="${ACORN.cap}" fill="${CAP}"/>
    <path d="${ACORN.scales}" fill="none" stroke="${BARK}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
  </g>`;

const shadow = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.2}" fill="${NAVY}" opacity="0.25"/>`;

/** Rows of acorns around a middle point, evenly spaced both ways */
function box(cx, cy, rows, each, step, size) {
  let out = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < each; c++) {
      const x = cx + (c - (each - 1) / 2) * step;
      const y = cy + (r - (rows - 1) / 2) * step;
      out += shadow(x + 4, y + size * 0.48, size * 0.34) + acorn(x, y, size, ((r * 3 + c * 5) % 5) * 3 - 6);
    }
  }
  return out;
}

const sparkle = (x, y, r, color) =>
  `<path d="M${x},${y - r} Q${x + r * 0.12},${y - r * 0.12} ${x + r},${y} Q${x + r * 0.12},${y + r * 0.12} ${x},${y + r} Q${x - r * 0.12},${y + r * 0.12} ${x - r},${y} Q${x - r * 0.12},${y - r * 0.12} ${x},${y - r} Z" fill="${color}"/>`;

/** Stars in fixed but uneven places; the first few are big sparkles */
function stars(count, w = 800, h = 330) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = 60 + ((i * 0.618034 + 0.13) % 1) * (w - 120);
    const y = 60 + ((i * 0.381966 * 1.7 + 0.2) % 1) * (h - 60);
    const color = i % 3 ? CREAM : GOLD;
    out += i % 4 === 0 ? sparkle(x, y, 9 + (i % 3) * 4, color) : `<circle cx="${x}" cy="${y}" r="${1.8 + (i % 3)}" fill="${color}"/>`;
  }
  return out;
}

const crescent = (x, y, r) =>
  `<path d="M${x - r * 0.3},${y - r} A${r},${r} 0 1 0 ${x + r},${y + r * 0.35} A${r * 0.82},${r * 0.82} 0 1 1 ${x - r * 0.3},${y - r} Z" fill="${GOLD}"/>`;

const cloud = (x, y, s, color = CREAM) => `
  <path transform="translate(${x} ${y}) scale(${s})" fill="${color}" d="M-70,0 A22,22 0 0 1 -44,-24 A30,30 0 0 1 8,-34 A24,24 0 0 1 46,-20 A20,20 0 0 1 72,0 Z"/>`;

/** One rolling band of land, from its left height through a crest to its right height, down to the foot of the picture */
const land = (y0, y1, y2, y3, color, w = 800, foot = 800) =>
  `<path d="M0,${y0} C${w * 0.3},${y1} ${w * 0.62},${y2} ${w},${y3} V${foot} H0 Z" fill="${color}"/>`;

/** Thin pale lines that follow a band, like brush marks */
const strokes = (y0, y1, y2, y3, color, w = 800) =>
  [0, 9, 17]
    .map((d) => `<path d="M0,${y0 + d} C${w * 0.3},${y1 + d} ${w * 0.62},${y2 + d} ${w},${y3 + d}" fill="none" stroke="${color}" stroke-width="2.5" opacity="0.6"/>`)
    .join("");

const grass = (x, y, s, color) =>
  `<path d="M${x},${y} q${-5 * s},${-12 * s} ${-12 * s},${-18 * s} M${x},${y} q0,${-15 * s} ${2 * s},${-26 * s} M${x},${y} q${5 * s},${-11 * s} ${13 * s},${-16 * s}" fill="none" stroke="${color}" stroke-width="${2.6 * s}" stroke-linecap="round"/>`;

const pine = (x, y, s, color) =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="${color}" d="M-3,0 V-14 H-26 L-10,-40 H-20 L-6,-64 H-13 L0,-94 L13,-64 H6 L20,-40 H10 L26,-14 H3 V0 Z"/>`;

/** The oak. Its leaves are round clumps, lit from the upper left. */
function oak(x, y, s) {
  const clumps = [[-105, -270, 62], [105, -275, 60], [-55, -330, 70], [58, -335, 68], [0, -372, 66], [0, -285, 74]];
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path fill="${BARK}" d="M-34,0 C-18,-50 -22,-120 -26,-170 L-92,-246 L-80,-256 L-14,-198 L-8,-300 L10,-300 L12,-196 L78,-256 L90,-244 L26,-166 C22,-110 20,-50 40,0 Z"/>
    <path fill="none" stroke="${CAP}" stroke-width="3" stroke-linecap="round" d="M-10,-20 C-6,-60 -8,-110 -10,-150 M8,-30 C6,-70 6,-100 8,-140"/>
    ${clumps.map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${TEAL_DEEP}"/>`).join("")}
    ${clumps.map(([a, b, r]) => `<circle cx="${a - r * 0.16}" cy="${b - r * 0.18}" r="${r * 0.76}" fill="${TEAL}"/>`).join("")}
    ${clumps
      .map(([a, b, r], i) => `<path d="M${a - r * 0.55},${b - r * 0.1} q${r * 0.14},${-r * 0.34} ${r * 0.45},${-r * 0.42}" fill="none" stroke="${i % 2 ? CREAM : GOLD}" stroke-width="5" stroke-linecap="round" opacity="0.75"/>`)
      .join("")}
  </g>`;
}

/** The fox's head, looking out of the page. `eyes` is "open", "shut" or "up". */
function foxHead(x, y, s, turn = 0, eyes = "open") {
  const eye = (side) =>
    eyes === "shut"
      ? `<path d="M${side * 30},-6 q${-side * 9},9 ${-side * 18},1" fill="none" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/>`
      : `<circle cx="${side * 21}" cy="${eyes === "up" ? -9 : -5}" r="6" fill="${NAVY}"/><circle cx="${side * 21 + 2}" cy="${eyes === "up" ? -12 : -7}" r="2" fill="${CREAM}"/>`;
  const half = (side) => `
    <path d="M${side * 54},-22 L${side * 56},-86 L${side * 10},-46 Z" fill="${CORAL}"/>
    <path d="M${side * 47},-36 L${side * 51},-72 L${side * 24},-48 Z" fill="${NAVY}"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">
    ${half(-1)}${half(1)}
    <path d="M-66,-12 C-56,-58 56,-58 66,-12 C48,14 18,30 0,44 C-18,30 -48,14 -66,-12 Z" fill="${CORAL}"/>
    <path d="M-66,-12 C-44,-16 -10,0 0,24 C10,0 44,-16 66,-12 C48,14 18,30 0,44 C-18,30 -48,14 -66,-12 Z" fill="${CREAM}"/>
    <path d="M0,-50 C5,-34 4,-10 0,8 C-4,-10 -5,-34 0,-50 Z" fill="${CORAL_DEEP}" opacity="0.55"/>
    ${eye(-1)}${eye(1)}
    <ellipse cx="0" cy="39" rx="9" ry="7" fill="${NAVY}"/>
  </g>`;
}

/** The fox sitting up, on the ground at (x, y). `flip` is -1 to put its tail on the left. */
const foxSitting = (x, y, s, { flip = 1, turn = 0, eyes = "open" } = {}) => `
  ${shadow(x + 14 * flip * s, y - 1, 92 * s)}
  <g transform="translate(${x} ${y}) scale(${s * flip} ${s})">
    <path d="M22,-6 C80,8 138,-22 132,-84 C130,-110 112,-128 98,-134 C104,-96 86,-60 34,-48 Z" fill="${CORAL}"/>
    <path d="M98,-134 C112,-128 130,-110 132,-84 C133,-76 132,-70 130,-64 L118,-78 L110,-64 L100,-80 C104,-98 102,-116 98,-134 Z" fill="${CREAM}"/>
    <path d="M-48,0 C-62,-58 -38,-122 0,-134 C38,-122 64,-58 50,0 Z" fill="${CORAL}"/>
    <path d="M22,-4 C18,-40 34,-62 50,-40 C58,-24 56,-8 50,0 Z" fill="${CORAL_DEEP}" opacity="0.5"/>
    <path d="M-24,-112 C-30,-70 -16,-44 0,-34 C16,-44 30,-70 24,-112 Z" fill="${CREAM}"/>
    <path d="M-22,0 L-20,-40 H-3 L-2,0 Z M2,0 L3,-40 H20 L22,0 Z" fill="${NAVY}"/>
  </g>
  ${foxHead(x, y - 152 * s, s, turn, eyes)}`;

/** The fox curled up asleep, as on book one's last page */
const foxAsleep = (x, y, s) => `
  ${shadow(x, y + 62 * s, 150 * s)}
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-60,40 C-70,-50 10,-96 78,-84 C146,-72 164,0 128,40 C100,70 -20,74 -60,40 Z" fill="${CORAL}"/>
    <path d="M60,-34 C20,-34 4,0 24,26 C44,46 90,44 112,22" fill="none" stroke="${CORAL_DEEP}" stroke-width="5" stroke-linecap="round"/>
    <path d="M136,24 C110,78 0,84 -62,64 C-96,54 -100,30 -76,24 C-20,48 70,50 136,24 Z" fill="${CORAL_DEEP}"/>
    <path d="M-20,42 L-34,56 L-30,70 C-44,69 -54,67 -62,64 C-96,54 -100,30 -76,24 C-58,32 -40,38 -20,42 Z" fill="${CREAM}"/>
  </g>
  ${foxHead(x - 78 * s, y + 2 * s, s * 0.95, -14, "shut")}`;

/** A knitted glove, palm at (x, y), with an acorn on each of its five fingertips */
function glove(x, y, side) {
  // thumb first, then the four fingers: where each starts, how it leans, how long it is
  const fingers = [[-52, -10, -52, 88], [-42, -56, -20, 122], [-14, -66, -6, 140], [16, -64, 7, 132], [44, -52, 21, 106]];
  let knit = "";
  let nuts = "";
  for (const [fx, fy, lean, long] of fingers) {
    knit += `<g transform="translate(${fx} ${fy}) rotate(${lean})"><rect x="-17" y="${-long}" width="34" height="${long + 30}" rx="17" fill="${CORAL}"/>
      <path d="M-9,${-long + 34} h18 M-9,${-long + 46} h18" stroke="${CREAM}" stroke-width="4" stroke-linecap="round"/></g>`;
    const a = (lean * Math.PI) / 180;
    nuts += acorn(x + side * (fx + Math.sin(a) * (long + 32)), y + fy - Math.cos(a) * (long + 32), 72, side * lean * 0.6);
  }
  return `<g transform="translate(${x} ${y}) scale(${side} 1)">
    ${knit}
    <path d="M-64,-50 C-70,30 -52,70 -44,96 H48 C62,60 70,0 62,-54 Z" fill="${CORAL}"/>
    <path d="M0,-26 l14,20 -14,20 -14,-20 Z M0,20 l14,20 -14,20 -14,-20 Z" fill="${CREAM}"/>
    <rect x="-54" y="86" width="110" height="150" rx="12" fill="${CREAM}"/>
    <path d="M-54,112 h110 M-54,134 h110 M-54,156 h110" stroke="${CORAL}" stroke-width="8"/>
  </g>${nuts}`;
}

const sky = (top, bottom, w = 800, h = 800) =>
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="0.62" stop-color="${bottom}"/></linearGradient>
   <rect width="${w}" height="${h}" fill="url(#sky)"/>`;

const PAGES = {
  // Two rows of two, and one left out
  5: () => `${sky("#f8dfa4", "#f7f1e3")}
    <circle cx="205" cy="215" r="74" fill="${CORAL}"/><circle cx="205" cy="215" r="98" fill="${CORAL}" opacity="0.18"/>
    ${cloud(420, 200, 1)}${cloud(110, 330, 0.7)}
    ${land(430, 330, 460, 390, GOLD)}${strokes(436, 336, 466, 396, CREAM)}
    ${oak(625, 520, 0.92)}
    ${land(520, 470, 560, 490, TEAL)}${strokes(528, 478, 568, 498, CREAM)}
    ${land(740, 690, 770, 710, TEAL_DEEP)}
    ${foxSitting(215, 610, 1.05, { flip: -1 })}
    ${box(430, 618, 2, 2, 100, 88)}
    ${shadow(640, 690, 32)}${acorn(636, 648, 88, 12)}
    ${grass(90, 700, 1.4, TEAL_DARK)}${grass(735, 745, 1.4, TEAL_DARK)}${grass(545, 755, 1.2, TEAL_DARK)}`,
  // Three on top and three below
  6: () => `${sky("#f2a65f", "#f8dfa4")}
    <circle cx="590" cy="300" r="84" fill="${CORAL}"/><circle cx="590" cy="300" r="112" fill="${CORAL}" opacity="0.2"/>
    ${cloud(250, 170, 1.1)}${cloud(480, 130, 0.6)}
    ${land(390, 320, 420, 330, TEAL_DEEP)}
    ${pine(90, 380, 1.1, TEAL_DARK)}${pine(150, 372, 0.8, TEAL_DARK)}${pine(715, 356, 1, TEAL_DARK)}
    ${land(440, 410, 460, 390, GOLD)}${strokes(446, 416, 466, 396, CREAM)}
    ${foxSitting(400, 478, 1.25)}
    ${land(490, 460, 470, 490, TEAL)}
    ${box(400, 622, 2, 3, 116, 102)}
    ${grass(120, 650, 1.5, TEAL_DARK)}${grass(690, 620, 1.5, TEAL_DARK)}${grass(90, 750, 1.2, TEAL_DARK)}`,
  // Seven in a line, and no box at all
  7: () => `${sky("#5b4a6b", CORAL)}
    <circle cx="400" cy="430" r="120" fill="${GOLD}"/><circle cx="400" cy="430" r="156" fill="${GOLD}" opacity="0.22"/>
    ${cloud(180, 220, 0.9, "#f3c3a8")}${cloud(610, 180, 1.1, "#f3c3a8")}${stars(7, 800, 150)}
    ${land(420, 360, 480, 420, TEAL_DARK)}
    ${pine(110, 400, 1.2, NAVY)}${pine(170, 404, 0.9, NAVY)}${pine(700, 424, 1.2, NAVY)}
    ${land(520, 470, 520, 480, TEAL_DEEP)}${strokes(526, 476, 526, 486, TEAL)}
    ${foxSitting(600, 566, 1.1, { turn: -12 })}
    ${land(600, 570, 590, 580, TEAL)}
    ${box(400, 660, 1, 7, 98, 90)}
    ${grass(100, 770, 1.3, TEAL_DARK)}${grass(420, 768, 1.2, TEAL_DARK)}${grass(700, 772, 1.3, TEAL_DARK)}`,
  // Two rows of four; the fox turns her head to see four rows of two
  8: () => `${sky(NAVY, "#1e4d5a")}
    ${stars(16)}
    <circle cx="190" cy="190" r="70" fill="${CREAM}"/><circle cx="190" cy="190" r="104" fill="${CREAM}" opacity="0.12"/>
    ${cloud(560, 170, 1.1)}
    ${land(400, 330, 440, 350, TEAL_DARK)}${land(470, 440, 450, 480, TEAL_DEEP)}${strokes(476, 446, 456, 486, TEAL)}
    ${foxSitting(420, 512, 1.3, { turn: 38, flip: -1 })}
    ${land(540, 500, 520, 530, TEAL)}
    ${box(400, 628, 2, 4, 116, 100)}
    ${grass(90, 660, 1.4, TEAL_DARK)}${grass(720, 670, 1.4, TEAL_DARK)}`,
  // Three threes: as tall as it is wide
  9: () => `${sky(NAVY, "#16304a")}
    ${stars(20)}${crescent(655, 170, 48)}
    ${land(360, 330, 400, 330, TEAL_DARK)}
    ${pine(80, 350, 1.1, NAVY)}${pine(135, 350, 0.8, NAVY)}
    ${land(410, 360, 420, 370, GOLD_DEEP)}${strokes(416, 366, 426, 376, GOLD)}
    ${land(470, 420, 450, 420, TEAL_DEEP)}
    ${foxSitting(148, 640, 1.08, { turn: 8 })}
    ${box(520, 560, 3, 3, 122, 106)}
    ${grass(110, 740, 1.4, TEAL_DARK)}${grass(300, 762, 1.2, TEAL_DARK)}${grass(715, 755, 1.4, TEAL_DARK)}`,
  // Five fingers and five fingers
  10: () => `${sky(NAVY, "#22304f")}
    ${stars(22, 800, 300)}${crescent(560, 160, 46)}
    ${land(560, 500, 560, 510, TEAL_DARK)}
    ${pine(90, 545, 1.2, NAVY)}${pine(395, 540, 1, NAVY)}${pine(715, 530, 1.2, NAVY)}
    ${land(640, 590, 640, 600, TEAL_DEEP)}${strokes(646, 596, 646, 606, TEAL)}
    ${glove(205, 560, -1)}${glove(595, 560, 1)}`,
  // Eleven, long and straight
  11: () => `${sky(NAVY, "#101b30")}
    ${stars(34, 800, 420)}
    <circle cx="400" cy="300" r="128" fill="${CREAM}"/><circle cx="400" cy="300" r="172" fill="${CREAM}" opacity="0.1"/>
    <circle cx="360" cy="260" r="18" fill="#e4dac2"/><circle cx="440" cy="330" r="26" fill="#e4dac2"/><circle cx="450" cy="240" r="11" fill="#e4dac2"/>
    ${land(500, 430, 540, 460, TEAL_DARK)}
    ${foxSitting(400, 560, 1.2, { eyes: "up" })}
    ${land(570, 540, 560, 550, TEAL_DEEP)}${strokes(576, 546, 566, 556, TEAL)}
    ${box(400, 648, 1, 11, 63, 62)}
    ${land(745, 710, 770, 720, TEAL)}
    ${grass(110, 765, 1.3, NAVY)}${grass(600, 772, 1.3, NAVY)}`,
  // Three rows of four, and a fox asleep
  12: () => `${sky(NAVY, "#101b30")}
    ${stars(30, 800, 300)}${crescent(200, 190, 50)}${cloud(560, 190, 1.1)}${cloud(380, 120, 0.6)}
    ${land(330, 380, 300, 280, TEAL_DARK)}
    ${land(400, 460, 380, 340, GOLD_DEEP)}${strokes(406, 466, 386, 346, GOLD)}
    ${land(470, 540, 440, 400, TEAL_DEEP)}
    ${land(560, 600, 520, 470, TEAL)}${strokes(566, 606, 526, 476, CREAM)}
    ${foxAsleep(238, 620, 1)}
    ${box(582, 622, 3, 4, 88, 78)}
    ${grass(90, 750, 1.4, TEAL_DARK)}${grass(330, 760, 1.4, TEAL_DARK)}`,
};

/** The paper border, with a torn inside edge. A plain path, because Chrome prints a filtered mask in broken tiles. */
function border(w, h, m) {
  const rough = (t) => Math.sin(t * 0.045) * 1.6 + Math.sin(t * 0.13 + 1) * 1.2 + Math.sin(t * 0.37 + 2) * 1;
  const points = [];
  const side = (x, y, dx, dy, length) => {
    for (let t = 0; t < length; t += 6) {
      const r = rough(t + x * 3 + y * 7);
      points.push(`${(x + dx * t + dy * r).toFixed(1)},${(y + dy * t + dx * r).toFixed(1)}`);
    }
  };
  side(m, m, 1, 0, w - 2 * m);
  side(w - m, m, 0, 1, h - 2 * m);
  side(w - m, h - m, -1, 0, w - 2 * m);
  side(m, h - m, 0, -1, h - 2 * m);
  return `<path fill="${CREAM}" fill-rule="evenodd" d="M0,0 H${w} V${h} H0 Z M${points.join(" L")} Z"/>`;
}

/** Cream paper around the picture, a hand-cut edge, and a little printing grain */
function print(inside, w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <defs>
      <filter id="cut" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
      <filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0.97  0 0 0 0 0.95  0 0 0 0 0.89  0 0 0 2.2 -1.15"/></filter>
      <filter id="wear" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.07  0 0 0 0 0.13  0 0 0 1.6 -0.75"/></filter>
    </defs>
    <g filter="url(#cut)">${inside}</g>
    <rect width="${w}" height="${h}" filter="url(#wear)" opacity="0.1"/>
    <rect width="${w}" height="${h}" filter="url(#grain)" opacity="0.3"/>
    ${border(w, h, 38)}
  </svg>`;
}

const cover = () => `${sky(NAVY, "#1e4d5a", 1280, 640)}
  ${stars(34, 1280, 260)}<circle cx="930" cy="150" r="58" fill="${CREAM}"/><circle cx="930" cy="150" r="86" fill="${CREAM}" opacity="0.12"/>
  ${cloud(640, 130, 0.9)}${cloud(1120, 210, 0.8)}
  ${land(330, 240, 380, 300, TEAL_DARK, 1280, 640)}
  ${pine(560, 310, 0.9, NAVY)}${pine(610, 318, 0.7, NAVY)}${pine(1130, 330, 1, NAVY)}${pine(1190, 325, 0.8, NAVY)}
  ${land(400, 350, 440, 370, GOLD_DEEP, 1280, 640)}${strokes(406, 356, 446, 376, GOLD, 1280)}
  ${oak(270, 480, 1)}
  ${land(462, 425, 490, 435, TEAL, 1280, 640)}${strokes(468, 431, 496, 441, CREAM, 1280)}
  ${foxSitting(560, 560, 1.15, { flip: -1 })}
  ${box(890, 500, 2, 3, 100, 88)}
  ${acorn(400, 300, 54, 24)}
  ${grass(100, 580, 1.4, TEAL_DARK)}${grass(700, 590, 1.3, TEAL_DARK)}${grass(1160, 570, 1.5, TEAL_DARK)}`;

const asImage = (svg) => `data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, " "))}`;

globalThis.PrimesArt = {
  ACORN,
  COLORS: { stem: BARK, nut: GOLD, shade: GOLD_DEEP, cap: CAP },
  page: (n) => asImage(print(PAGES[n](), 800, 800)),
  cover: () => asImage(print(cover(), 1280, 640)),
};
})();

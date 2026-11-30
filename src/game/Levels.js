// EGY SMASH V4 — Crystal-Clear Progressive Royal Smash Architecture (1 → 100,000 Levels!)
// Every single level follows 100% instant, intuitive knockdown logic:
//   "Aim at the key supports & knock every single piece off the table!"
//
// Visual Variety & Progressive Escalation:
//   - Vibrant Candy Jars (short striped-cap canisters)
//   - Tall Slim Royal Tubes (crimson, purple, magenta, turquoise organ pipes!)
//   - Interlocking Cobalt Pharaoh Stone Columns & Horizontal Stone Beams (2–3 HP)
//   - Double-Depth Staggered Castles (Front Pyramid + Towering Back Facade!)
//   - Hidden Inner TNT Urns (reward smart structural breakthroughs — NEVER cheap 1-shot wins!)
//   - Dynamic Swinging Royal Hammer & Gliding Golden Shield
//   - Ch 1 (1–50):   Giza Oasis     — Candy Jars, Tall Tubes, Cobalt Pharaoh Stones, Hammers, Shields
//   - Ch 2 (51–100): Nubian Village — + Glass Perfume Bottles, Fluted Columns, Lintels, Balanced Seesaws
//   - Ch 3 (101+):   Karnak Temple  — + Heavy 24K Gold Blocks, Crystal Prisms, Ankh Magic Portals

export const MAX_LEVEL = 100000;

const CAN_COLORS = ['yellow', 'blue', 'red', 'orange', 'magenta', 'purple', 'turquoise', 'green'];
const GLASS_KEYS = ['emerald', 'sapphire', 'ruby', 'amber', 'amethyst'];

export function getChapterInfo(levelNum) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(levelNum)));
  const chapterIndex = Math.floor((lv - 1) / 50);
  const chapterNum = chapterIndex + 1;
  const themeCycle = chapterIndex % 3;

  if (themeCycle === 0) {
    return { chapterNum, chapterIndex, theme: 'giza', worldKey: 'worldGiza', bg: './assets/egy_bg_giza.jpg' };
  }
  if (themeCycle === 1) {
    return { chapterNum, chapterIndex, theme: 'nubia', worldKey: 'worldNubia', bg: './assets/egy_bg_nubia.jpg' };
  }
  return { chapterNum, chapterIndex, theme: 'karnak', worldKey: 'worldKarnak', bg: './assets/egy_bg_karnak.jpg' };
}

function makeRng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Helper: Vibrant short jar pyramid (each row a rich contrasting jewel color!)
function addColorRowPyramid(pieces, rows, baseY = 0, z = 0, radius = 0.34, h = 0.68, colorOffset = 0, cx = 0, useBottles = false) {
  const gapX = radius * 2.12;
  for (let row = 0; row < rows; row++) {
    const count = rows - row;
    const startX = cx - ((count - 1) * gapX) / 2;
    const y = baseY + row * h + h / 2 + 0.004;
    const rowColor = CAN_COLORS[(row + colorOffset) % CAN_COLORS.length];
    for (let i = 0; i < count; i++) {
      if (useBottles && (row + i) % 2 === 1) {
        pieces.push({
          kind: 'glassBottle',
          x: startX + i * gapX,
          y,
          z,
          radius: radius * 0.88,
          height: h * 1.05,
          glassColor: GLASS_KEYS[(row + i + colorOffset) % GLASS_KEYS.length],
        });
      } else {
        pieces.push({
          kind: 'canister',
          x: startX + i * gapX,
          y,
          z,
          radius,
          height: h,
          color: rowColor,
        });
      }
    }
  }
}

// Helper: Tall slim iconic Royal tube!
function addTallTube(pieces, x, baseY, z, height = 1.56, color = 'purple', radius = 0.31) {
  pieces.push({
    kind: 'canister',
    x,
    y: baseY + height / 2 + 0.004,
    z,
    radius,
    height,
    color,
  });
}

// Helper: Vertical or horizontal interlocking Cobalt Pharaoh Stone!
function addCobaltStone(pieces, x, baseY, z, w, h, d = 0.72, hp = 2) {
  pieces.push({
    kind: 'pharaohStone',
    x,
    y: baseY + h / 2 + 0.004,
    z,
    w,
    h,
    d,
    hp,
  });
}

// Helper: Stack of short jars
function addJarStack(pieces, x, z, tiers, baseY = 0, radius = 0.33, h = 0.68, colorOffset = 0) {
  for (let i = 0; i < tiers; i++) {
    pieces.push({
      kind: 'canister',
      x,
      y: baseY + i * h + h / 2 + 0.004,
      z,
      radius,
      height: h,
      color: CAN_COLORS[(i + colorOffset) % CAN_COLORS.length],
    });
  }
}

// Helper: Nubian / Karnak Temple Archway Bay
function addTempleBay(pieces, cx, baseY, z, supportKind, pillarH, lintelW, rng, topKind = 'canister') {
  const span = lintelW * 0.36;
  const lintelH = 0.36;

  [-span, span].forEach((dx, idx) => {
    if (supportKind === 'glassBottle') {
      pieces.push({
        kind: 'glassBottle',
        x: cx + dx,
        y: baseY + pillarH / 2 + 0.004,
        z,
        radius: 0.3,
        height: pillarH,
        glassColor: GLASS_KEYS[Math.floor((rng() * 5 + idx) % 5)],
      });
    } else if (supportKind === 'pharaohStone') {
      addCobaltStone(pieces, cx + dx, baseY, z, 0.72, pillarH, 0.74, 2);
    } else {
      pieces.push({
        kind: 'pillar',
        x: cx + dx,
        y: baseY + pillarH / 2 + 0.004,
        z,
        radius: 0.28,
        height: pillarH,
      });
    }
  });

  const lintelY = baseY + pillarH + lintelH / 2 + 0.008;
  pieces.push({ kind: 'lintel', x: cx, y: lintelY, z, w: lintelW, h: lintelH, d: 0.82 });

  const roofTop = baseY + pillarH + lintelH + 0.012;
  if (topKind === 'gold') {
    pieces.push({ kind: 'goldBlock', x: cx - 0.56, y: roofTop + 0.38, z, w: 0.82, h: 0.74, d: 0.74 });
    pieces.push({ kind: 'goldBlock', x: cx + 0.56, y: roofTop + 0.38, z, w: 0.82, h: 0.74, d: 0.74 });
  } else if (topKind === 'bottles') {
    [-0.72, 0, 0.72].forEach((ox, i) => {
      pieces.push({
        kind: 'glassBottle',
        x: cx + ox,
        y: roofTop + 0.46,
        z,
        radius: 0.28,
        height: 0.9,
        glassColor: GLASS_KEYS[(i + Math.floor(rng() * 5)) % GLASS_KEYS.length],
      });
    });
  } else if (topKind === 'prism') {
    pieces.push({ kind: 'crystalPrism', x: cx, y: roofTop + 0.54, z, radius: 0.34, height: 1.06 });
    pieces.push({ kind: 'canister', x: cx - 0.82, y: roofTop + 0.35, z, radius: 0.33, height: 0.68, color: 'magenta' });
    pieces.push({ kind: 'canister', x: cx + 0.82, y: roofTop + 0.35, z, radius: 0.33, height: 0.68, color: 'yellow' });
  } else {
    addColorRowPyramid(pieces, 3, roofTop, z, 0.32, 0.66, Math.floor(rng() * 6), cx, false);
  }
  return roofTop;
}

// ==================== MEGA-CITADEL BUILDER (Every 10th Level — Directly inspired by reference rf_09!) ====================
function buildMegaCitadel(lv, ch) {
  const pieces = [];
  const tier = Math.min(8, Math.floor(lv / 10));
  const hasBottles = lv >= 50;
  const hasGold = lv >= 100;
  const stoneHp = lv >= 30 ? 3 : 2;

  // BACK MONUMENT FACADE (z = -0.45): Towering purple & crimson organ tubes framed by vertical Cobalt Pharaoh Stone Pillars!
  // Base back row of tall purple tubes
  [-2.12, -1.42, -0.71, 0, 0.71, 1.42, 2.12].forEach((x) => {
    addTallTube(pieces, x, 0, -0.48, 1.42, 'purple', 0.3);
  });

  // Mid-level horizontal Cobalt Stone beams resting on back tubes
  addCobaltStone(pieces, -1.78, 1.43, -0.48, 1.45, 0.56, 0.7, stoneHp);
  addCobaltStone(pieces, 0, 1.43, -0.48, 1.45, 0.56, 0.7, stoneHp);
  addCobaltStone(pieces, 1.78, 1.43, -0.48, 1.45, 0.56, 0.7, stoneHp);

  // Upper Towering Citadel: Vertical Cobalt Stone Pillars flanking tall crimson & purple tubes + golden crown jars!
  addTallTube(pieces, -1.96, 2.0, -0.48, 1.72, 'red', 0.3);
  addCobaltStone(pieces, -1.24, 2.0, -0.48, 0.66, 2.38, 0.7, stoneHp);
  addTallTube(pieces, -0.5, 2.0, -0.48, 1.56, 'purple', 0.3);
  addTallTube(pieces, 0.5, 2.0, -0.48, 1.56, 'purple', 0.3);
  addCobaltStone(pieces, 1.24, 2.0, -0.48, 0.66, 2.38, 0.7, stoneHp);
  addTallTube(pieces, 1.96, 2.0, -0.48, 1.72, 'red', 0.3);

  // Golden / 24K crown top between the two tall cobalt pillars!
  if (hasGold) {
    pieces.push({ kind: 'goldBlock', x: -0.5, y: 3.57 + 0.36, z: -0.48, w: 0.72, h: 0.7, d: 0.68 });
    pieces.push({ kind: 'goldBlock', x: 0.5, y: 3.57 + 0.36, z: -0.48, w: 0.72, h: 0.7, d: 0.68 });
  } else {
    pieces.push({ kind: 'canister', x: -0.5, y: 3.57 + 0.34, z: -0.48, radius: 0.32, height: 0.66, color: 'yellow' });
    pieces.push({ kind: 'canister', x: 0.5, y: 3.57 + 0.34, z: -0.48, radius: 0.32, height: 0.66, color: 'yellow' });
  }

  // Hidden inner TNT urn tucked deep behind front central guard jars!
  pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: -0.02, radius: 0.36, height: 0.84 });
  pieces.push({ kind: 'canister', x: -0.36, y: 0.34, z: 0.62, radius: 0.31, height: 0.66, color: 'orange' });
  pieces.push({ kind: 'canister', x: 0.36, y: 0.34, z: 0.62, radius: 0.31, height: 0.66, color: 'orange' });
  pieces.push({ kind: 'canister', x: 0, y: 1.02, z: 0.62, radius: 0.31, height: 0.66, color: 'red' });

  // FRONT STAGGERED CANDY PYRAMID (z = +0.58): Yellow → Blue → Red → Orange → Magenta → Purple → Top Red!
  // Left & Right front foundation clusters
  [-2.1, -1.42, 1.42, 2.1].forEach((x) => {
    pieces.push({ kind: 'canister', x, y: 0.34, z: 0.58, radius: 0.32, height: 0.66, color: 'yellow' });
    pieces.push({
      kind: hasBottles ? 'glassBottle' : 'canister',
      x, y: 1.02, z: 0.58, radius: 0.31, height: 0.68, color: 'blue', glassColor: 'sapphire',
    });
  });
  [-1.76, 1.76].forEach((x) => {
    pieces.push({ kind: 'canister', x, y: 1.7, z: 0.58, radius: 0.32, height: 0.66, color: 'red' });
  });

  // Front central rainbow crown stepping up cleanly over the archway
  [-0.96, -0.32, 0.32, 0.96].forEach((x) => {
    pieces.push({ kind: 'canister', x, y: 2.38, z: 0.52, radius: 0.31, height: 0.66, color: 'magenta' });
  });
  [-0.64, 0, 0.64].forEach((x) => {
    pieces.push({ kind: 'canister', x, y: 3.05, z: 0.52, radius: 0.31, height: 0.66, color: 'orange' });
  });
  pieces.push({ kind: 'canister', x: 0, y: 3.72, z: 0.52, radius: 0.32, height: 0.66, color: 'red' });

  const obstacles = [
    {
      kind: 'hammer',
      pivotX: 0,
      pivotY: 7.7,
      z: 1.85,
      armLength: 5.35,
      maxAngle: 0.72,
      speed: 1.38 + Math.min(0.65, tier * 0.08),
    },
  ];
  if (lv >= 30) {
    obstacles.push({
      kind: 'shield',
      y: 1.45,
      z: 1.55,
      rangeX: 1.95,
      speed: 1.5 + Math.min(0.55, tier * 0.06),
      w: 1.4,
      h: 0.82,
    });
  }

  return {
    id: lv,
    mode: 'clear',
    balls: 15 + Math.min(4, Math.floor(tier / 2)),
    tactical: { split: 3, ricochet: 2, heavy: 3 },
    ...ch,
    difficulty: 'superHard',
    superHard: true,
    tables: [{ x: 0, y: 0, z: 0, width: 5.9, depth: 2.65, doubleDeck: true }],
    staticWalls: [],
    obstacles,
    portals: [],
    seesaws: [],
    pieces,
  };
}

// ==================== HANDCRAFTED SMOOTHLY ESCALATING LEVELS 1 → 10 + CHAPTER MILESTONES ====================
function buildSignatureLevel(lv) {
  const ch = getChapterInfo(lv);
  const rng = makeRng(lv * 313);

  // LEVEL 1 (Easy) — Classic 10-piece Candy Pyramid! Instant joy, crystal clear!
  if (lv === 1) {
    const pieces = [];
    addColorRowPyramid(pieces, 4, 0, 0, 0.36, 0.72, 0);
    return {
      id: 1, mode: 'clear', balls: 8, tactical: { split: 2, ricochet: 1, heavy: 1 },
      ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.2, depth: 2.5, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 2 (Easy+) — Twin Colorful Towers + Tall Crimson Tubes! (12 pieces)
  if (lv === 2) {
    const pieces = [];
    addCobaltStone(pieces, -1.5, 0, 0, 0.92, 0.78, 0.78, 2);
    addCobaltStone(pieces, 1.5, 0, 0, 0.92, 0.78, 0.78, 2);
    addJarStack(pieces, -1.5, 0, 3, 0.8, 0.34, 0.7, 0);
    addJarStack(pieces, 1.5, 0, 3, 0.8, 0.34, 0.7, 3);
    addTallTube(pieces, -0.45, 0, 0.15, 1.54, 'red', 0.31);
    addTallTube(pieces, 0.45, 0, 0.15, 1.54, 'purple', 0.31);
    pieces.push({ kind: 'canister', x: -0.45, y: 1.55 + 0.35, z: 0.15, radius: 0.33, height: 0.68, color: 'yellow' });
    pieces.push({ kind: 'canister', x: 0.45, y: 1.55 + 0.35, z: 0.15, radius: 0.33, height: 0.68, color: 'yellow' });
    return {
      id: 2, mode: 'clear', balls: 9, tactical: { split: 2, ricochet: 1, heavy: 2 },
      ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.4, depth: 2.55, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 3 (Normal) — Royal Archway! Tall Slim Tubes supporting a Cobalt Stone Bridge + Crown Jars! (14 pieces)
  if (lv === 3) {
    const pieces = [];
    // Outer tall crimson tubes
    addTallTube(pieces, -1.95, 0, 0, 1.72, 'red', 0.31);
    addTallTube(pieces, 1.95, 0, 0, 1.72, 'red', 0.31);
    // Inner cobalt stone gate pillars + horizontal stone bridge
    addCobaltStone(pieces, -0.92, 0, 0, 0.7, 1.48, 0.76, 2);
    addCobaltStone(pieces, 0.92, 0, 0, 0.7, 1.48, 0.76, 2);
    addCobaltStone(pieces, 0, 1.5, 0, 2.55, 0.56, 0.78, 2);
    // 2 jars tucked under the arch
    pieces.push({ kind: 'canister', x: 0, y: 0.35, z: 0, radius: 0.33, height: 0.68, color: 'magenta' });
    pieces.push({ kind: 'canister', x: 0, y: 1.05, z: 0, radius: 0.33, height: 0.68, color: 'yellow' });
    // Crown pyramid on top of the bridge!
    addColorRowPyramid(pieces, 3, 2.08, 0, 0.33, 0.68, 2);
    // Caps on outer tubes
    pieces.push({ kind: 'canister', x: -1.95, y: 1.74 + 0.34, z: 0, radius: 0.32, height: 0.66, color: 'blue' });
    pieces.push({ kind: 'canister', x: 1.95, y: 1.74 + 0.34, z: 0, radius: 0.32, height: 0.66, color: 'blue' });
    return {
      id: 3, mode: 'clear', balls: 9, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'normal', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.6, depth: 2.6, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 4 (Normal+) — Double-Depth Candy Gallery! Front Jars + Tall Back Tubes & Cobalt Stones (17 pieces)
  if (lv === 4) {
    const pieces = [];
    // Back row (z = -0.42): Tall purple & red tubes + cobalt stone center
    addTallTube(pieces, -1.78, 0, -0.42, 1.65, 'purple', 0.31);
    addTallTube(pieces, -0.96, 0, -0.42, 1.65, 'red', 0.31);
    addCobaltStone(pieces, 0, 0, -0.42, 0.84, 1.65, 0.74, 2);
    addTallTube(pieces, 0.96, 0, -0.42, 1.65, 'red', 0.31);
    addTallTube(pieces, 1.78, 0, -0.42, 1.65, 'purple', 0.31);
    // Upper back row of yellow & magenta jars
    [-1.38, -0.48, 0.48, 1.38].forEach((x, i) => {
      pieces.push({ kind: 'canister', x, y: 1.67 + 0.34, z: -0.42, radius: 0.32, height: 0.66, color: i % 2 === 0 ? 'yellow' : 'magenta' });
    });
    // Front row (z = +0.52): 3-row pyramid of crisp blue/orange/red jars
    addColorRowPyramid(pieces, 3, 0, 0.52, 0.34, 0.68, 1);
    pieces.push({ kind: 'canister', x: -1.85, y: 0.35, z: 0.52, radius: 0.33, height: 0.68, color: 'turquoise' });
    pieces.push({ kind: 'canister', x: 1.85, y: 0.35, z: 0.52, radius: 0.33, height: 0.68, color: 'turquoise' });
    return {
      id: 4, mode: 'clear', balls: 10, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'normal', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.7, depth: 2.65, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 5 (HARD — First Swinging Royal Hammer!) — Armored Bastion + Hidden Inner TNT (19 pieces)
  if (lv === 5) {
    const pieces = [];
    // Front protective Cobalt Stone wall (2 HP each)
    addCobaltStone(pieces, -1.06, 0, 0.54, 0.96, 0.88, 0.72, 2);
    addCobaltStone(pieces, 0, 0, 0.54, 0.96, 0.88, 0.72, 2);
    addCobaltStone(pieces, 1.06, 0, 0.54, 0.96, 0.88, 0.72, 2);
    // Front upper candy jars
    [-1.06, 0, 1.06].forEach((x) => {
      pieces.push({ kind: 'canister', x, y: 0.9 + 0.34, z: 0.54, radius: 0.33, height: 0.68, color: 'orange' });
    });
    // Hidden tactical TNT tucked safely BEHIND the central cobalt stone!
    pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: -0.45, radius: 0.38, height: 0.84 });
    // Towering back colonnade of tall purple & red tubes + upper crown jars!
    addTallTube(pieces, -1.8, 0, -0.45, 1.62, 'purple', 0.31);
    addTallTube(pieces, -0.92, 0, -0.45, 1.85, 'red', 0.31);
    addTallTube(pieces, 0.92, 0, -0.45, 1.85, 'red', 0.31);
    addTallTube(pieces, 1.8, 0, -0.45, 1.62, 'purple', 0.31);
    addJarStack(pieces, -1.8, -0.45, 2, 1.64, 0.32, 0.66, 0);
    addJarStack(pieces, 1.8, -0.45, 2, 1.64, 0.32, 0.66, 4);
    pieces.push({ kind: 'canister', x: -0.92, y: 1.87 + 0.34, z: -0.45, radius: 0.32, height: 0.66, color: 'yellow' });
    pieces.push({ kind: 'canister', x: 0.92, y: 1.87 + 0.34, z: -0.45, radius: 0.32, height: 0.66, color: 'yellow' });
    pieces.push({ kind: 'canister', x: 0, y: 0.88 + 0.34, z: -0.45, radius: 0.33, height: 0.68, color: 'magenta' });
    return {
      id: 5, mode: 'clear', balls: 11, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'hard', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.65, doubleDeck: true }],
      staticWalls: [],
      obstacles: [{ kind: 'hammer', pivotX: 0, pivotY: 7.65, z: 1.88, armLength: 5.3, maxAngle: 0.68, speed: 1.25 }],
      portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 6 (Challenging) — Stepped Royal Ziggurat (20 pieces)
  if (lv === 6) {
    const pieces = [];
    // Stepped outer-to-inner towering columns
    addJarStack(pieces, -2.15, 0, 2, 0, 0.33, 0.68, 0);
    addTallTube(pieces, -1.35, 0, -0.15, 1.56, 'blue', 0.31);
    addCobaltStone(pieces, -0.48, 0, -0.15, 0.72, 1.56, 0.72, 2);
    addCobaltStone(pieces, 0.48, 0, -0.15, 0.72, 1.56, 0.72, 2);
    addTallTube(pieces, 1.35, 0, -0.15, 1.56, 'blue', 0.31);
    addJarStack(pieces, 2.15, 0, 2, 0, 0.33, 0.68, 0);
    // Upper horizontal stone lintel across center + 4-row rainbow crown!
    addCobaltStone(pieces, 0, 1.58, -0.15, 2.1, 0.52, 0.72, 2);
    addColorRowPyramid(pieces, 3, 2.12, -0.15, 0.32, 0.66, 2);
    addJarStack(pieces, -1.35, -0.15, 2, 1.58, 0.32, 0.66, 4);
    addJarStack(pieces, 1.35, -0.15, 2, 1.58, 0.32, 0.66, 4);
    // Front guard jars
    [-0.78, 0, 0.78].forEach((x) => {
      pieces.push({ kind: 'canister', x, y: 0.35, z: 0.68, radius: 0.33, height: 0.68, color: 'magenta' });
    });
    return {
      id: 6, mode: 'clear', balls: 11, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'medium', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.65, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 7 (Challenging+) — Twin Citadels + Gliding Golden Shield! (20 pieces)
  if (lv === 7) {
    const pieces = [];
    [-1.88, 1.88].forEach((tx, side) => {
      addCobaltStone(pieces, tx, 0.1, 0.42, 0.92, 0.82, 0.7, 2);
      addTallTube(pieces, tx - 0.62, 0.1, -0.36, 1.62, side === 0 ? 'red' : 'purple', 0.31);
      addTallTube(pieces, tx + 0.62, 0.1, -0.36, 1.62, side === 0 ? 'purple' : 'red', 0.31);
      addCobaltStone(pieces, tx, 1.74, -0.36, 1.85, 0.48, 0.7, 2);
      addColorRowPyramid(pieces, 3, 2.24, -0.36, 0.31, 0.64, side * 3, tx);
    });
    return {
      id: 7, mode: 'clear', balls: 12, tactical: { split: 3, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'medium', superHard: false,
      tables: [
        { x: -1.88, y: 0.1, z: 0, width: 2.55, depth: 2.5, doubleDeck: false },
        { x: 1.88, y: 0.1, z: 0, width: 2.55, depth: 2.5, doubleDeck: false },
      ],
      staticWalls: [],
      obstacles: [{ kind: 'shield', y: 1.75, z: 1.65, rangeX: 2.15, speed: 1.45, w: 1.48, h: 0.88 }],
      portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 8 (Tough) — Towering Organ-Pipe Colonnade (22 pieces)
  if (lv === 8) {
    const pieces = [];
    const xs = [-2.05, -1.23, -0.41, 0.41, 1.23, 2.05];
    const cols = ['purple', 'red', 'magenta', 'magenta', 'red', 'purple'];
    xs.forEach((x, idx) => {
      const tallH = idx === 2 || idx === 3 ? 1.92 : idx === 1 || idx === 4 ? 1.65 : 1.38;
      addTallTube(pieces, x, 0, -0.32, tallH, cols[idx], 0.31);
      pieces.push({ kind: 'canister', x, y: tallH + 0.35, z: -0.32, radius: 0.32, height: 0.66, color: 'yellow' });
      if (idx === 1 || idx === 2 || idx === 3 || idx === 4) {
        pieces.push({ kind: 'canister', x, y: tallH + 1.03, z: -0.32, radius: 0.31, height: 0.66, color: idx % 2 === 0 ? 'blue' : 'orange' });
      }
    });
    // Front defensive Cobalt Stone pedestals + jars
    [-1.4, 0, 1.4].forEach((x) => {
      addCobaltStone(pieces, x, 0, 0.6, 0.9, 0.82, 0.68, 2);
      pieces.push({ kind: 'canister', x, y: 0.84 + 0.34, z: 0.6, radius: 0.32, height: 0.66, color: 'turquoise' });
    });
    return {
      id: 8, mode: 'clear', balls: 12, tactical: { split: 3, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'hard', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.9, depth: 2.65, doubleDeck: true }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 9 (Tough+) — Pharaoh's Vault (Dual Hidden TNT + Cobalt Bunker + Swinging Hammer, 24 pieces)
  if (lv === 9) {
    const pieces = [];
    // Front solid Cobalt Stone bunker (4 stones wide!)
    [-1.65, -0.55, 0.55, 1.65].forEach((x) => {
      addCobaltStone(pieces, x, 0, 0.56, 0.96, 0.92, 0.72, 2);
    });
    // Front mid candy row
    [-1.65, -0.55, 0.55, 1.65].forEach((x, i) => {
      pieces.push({ kind: 'canister', x, y: 0.94 + 0.34, z: 0.56, radius: 0.32, height: 0.66, color: i % 2 === 0 ? 'red' : 'magenta' });
    });
    // Two hidden TNT barrels tucked safely BEHIND the stone wall!
    pieces.push({ kind: 'tnt', x: -1.05, y: 0.44, z: -0.45, radius: 0.38, height: 0.84 });
    pieces.push({ kind: 'tnt', x: 1.05, y: 0.44, z: -0.45, radius: 0.38, height: 0.84 });
    // Center vertical cobalt pillar + tall side tubes + upper stacked crown!
    addCobaltStone(pieces, 0, 0, -0.45, 0.76, 1.9, 0.74, 3);
    addTallTube(pieces, -1.96, 0, -0.45, 1.85, 'purple', 0.31);
    addTallTube(pieces, 1.96, 0, -0.45, 1.85, 'purple', 0.31);
    addCobaltStone(pieces, -1.05, 1.92, -0.45, 1.65, 0.5, 0.72, 2);
    addCobaltStone(pieces, 1.05, 1.92, -0.45, 1.65, 0.5, 0.72, 2);
    addColorRowPyramid(pieces, 4, 2.44, -0.45, 0.31, 0.64, 0);
    return {
      id: 9, mode: 'clear', balls: 13, tactical: { split: 3, ricochet: 2, heavy: 3 },
      ...ch, difficulty: 'hard', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.9, depth: 2.65, doubleDeck: true }],
      staticWalls: [],
      obstacles: [{ kind: 'hammer', pivotX: 0, pivotY: 7.7, z: 1.88, armLength: 5.35, maxAngle: 0.7, speed: 1.4 }],
      portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 10 (SUPER HARD!) — Monumental Royal Smash Mega-Citadel (Directly inspired by reference rf_09!)
  if (lv === 10) {
    return buildMegaCitadel(10, ch);
  }

  // LEVEL 51 — CHAPTER 2 DEBUT: NUBIAN GLASS PERFUME BOTTLES & TEMPLE COLUMNS!
  if (lv === 51) {
    const pieces = [];
    addTempleBay(pieces, -1.48, 0, 0, 'pillar', 1.65, 2.38, rng, 'bottles');
    addTempleBay(pieces, 1.48, 0, 0, 'glassBottle', 1.15, 2.38, rng, 'canister');
    return {
      id: 51, mode: 'clear', balls: 10, tactical: { split: 3, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'normal', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.1, depth: 2.65, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 55 — BALANCED EGYPTIAN SEESAW!
  if (lv === 55) {
    const pieces = [
      { kind: 'glassBottle', x: -1.9, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'emerald' },
      { kind: 'glassBottle', x: -1.15, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'sapphire' },
      { kind: 'canister', x: -1.52, y: 2.42, z: 0, radius: 0.34, height: 0.72, color: 'yellow' },
      { kind: 'glassBottle', x: 1.15, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'ruby' },
      { kind: 'glassBottle', x: 1.9, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'amber' },
      { kind: 'canister', x: 1.52, y: 2.42, z: 0, radius: 0.34, height: 0.72, color: 'magenta' },
    ];
    return {
      id: 55, mode: 'clear', balls: 9, tactical: { split: 2, ricochet: 1, heavy: 3 },
      ...ch, difficulty: 'hard', superHard: false,
      tables: [], staticWalls: [], obstacles: [], portals: [],
      seesaws: [{ x: 0, y: 0.9, z: 0, length: 5.5, depth: 2.1, thickness: 0.32 }],
      pieces,
    };
  }

  // LEVEL 101 — CHAPTER 3 DEBUT: KARNAK 24K GOLD BLOCKS + CRYSTAL PRISMS + ANKH PORTAL!
  if (lv === 101) {
    const pieces = [];
    addTempleBay(pieces, 0, 0, -0.35, 'glassBottle', 1.15, 2.8, rng, 'gold');
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.35, radius: 0.38, height: 0.84 });
    pieces.push({ kind: 'crystalPrism', x: -1.92, y: 0.56, z: 0.0, radius: 0.34, height: 1.06 });
    pieces.push({ kind: 'crystalPrism', x: 1.92, y: 0.56, z: 0.0, radius: 0.34, height: 1.06 });
    return {
      id: 101, mode: 'clear', balls: 11, tactical: { split: 2, ricochet: 2, heavy: 3 },
      ...ch, difficulty: 'medium', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.7, doubleDeck: true }],
      staticWalls: [],
      obstacles: [{ kind: 'shield', y: 1.45, z: 1.55, rangeX: 2.0, speed: 1.55, w: 1.45, h: 0.85 }],
      seesaws: [],
      portals: [
        { entry: { x: -2.35, y: 3.35, z: 1.3 }, exit: { x: 0, y: 3.85, z: -0.35 }, exitDir: { x: 0, y: -1, z: 0 } },
      ],
      pieces,
    };
  }

  return null;
}

// ==================== 100,000-LEVEL PROGRESSIVE CRYSTAL-CLEAR GENERATOR ====================
export function getLevelConfig(rawLevelNum) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  const sig = buildSignatureLevel(lv);
  if (sig) return sig;

  const ch = getChapterInfo(lv);
  const rng = makeRng(lv * 9973 + 31);

  // Every 10th level = Towering Monumental Mega-Citadel (inspired by rf_09.jpg!)
  if (lv % 10 === 0) {
    return buildMegaCitadel(lv, ch);
  }

  const isHard = lv % 5 === 0;
  const hasBottlesAndColumns = lv >= 51;
  const hasGoldAndPortals = lv >= 101;
  const stoneHp = lv >= 40 || isHard ? 3 : 2;
  const progression = Math.min(1, Math.log10(lv + 1) / 3.5);

  const pieces = [];
  let tables = [{ x: 0, y: 0, z: 0, width: 5.9, depth: 2.65, doubleDeck: isHard || lv >= 20 }];
  const staticWalls = [];
  const obstacles = [];
  const portals = [];
  const seesaws = [];

  const archetypes = ['royalFacade', 'organColonnade', 'twinCitadels', 'lapisVault', 'tieredPyramid'];
  if (hasBottlesAndColumns) archetypes.push('templeArchway', 'bottleKeystone', 'seesawArena');
  if (hasGoldAndPortals) archetypes.push('crystalKarnak', 'portalTemple');
  const arch = archetypes[(lv + Math.floor(rng() * 2)) % archetypes.length];

  if (arch === 'royalFacade') {
    // Double-depth palace: tall slim back tubes + vertical cobalt pillars + front candy pyramid!
    [-1.9, -1.15, 1.15, 1.9].forEach((x, idx) => {
      addTallTube(pieces, x, 0, -0.45, 1.65, idx % 2 === 0 ? 'purple' : 'red', 0.31);
      pieces.push({ kind: 'canister', x, y: 1.67 + 0.34, z: -0.45, radius: 0.32, height: 0.66, color: 'yellow' });
    });
    addCobaltStone(pieces, 0, 0, -0.45, 0.9, 1.65, 0.72, stoneHp);
    addCobaltStone(pieces, 0, 1.67, -0.45, 2.8, 0.52, 0.72, 2);
    addColorRowPyramid(pieces, 3, 2.21, -0.45, 0.31, 0.65, lv % 7, 0, hasBottlesAndColumns && rng() > 0.5);
    addColorRowPyramid(pieces, isHard ? 4 : 3, 0, 0.55, 0.33, 0.66, (lv + 2) % 7, 0, false);
  } else if (arch === 'organColonnade') {
    const cols = isHard ? 6 : 5;
    const spacing = cols === 6 ? 0.88 : 1.04;
    const startX = -((cols - 1) * spacing) / 2;
    for (let i = 0; i < cols; i++) {
      const x = startX + i * spacing;
      if (hasBottlesAndColumns && i % 2 === 1) {
        pieces.push({ kind: 'pillar', x, y: 0.85, z: -0.15, radius: 0.28, height: 1.68 });
        pieces.push({ kind: 'glassBottle', x, y: 2.15, z: -0.15, radius: 0.29, height: 0.9, glassColor: GLASS_KEYS[(i + lv) % 5] });
      } else {
        const hTube = 1.42 + ((i + lv) % 3) * 0.22;
        addTallTube(pieces, x, 0, -0.15, hTube, CAN_COLORS[(i + lv) % CAN_COLORS.length], 0.3);
        addJarStack(pieces, x, -0.15, 2, hTube + 0.02, 0.31, 0.65, i + lv + 2);
      }
    }
    [-1.2, 0, 1.2].forEach((x) => {
      addCobaltStone(pieces, x, 0, 0.64, 0.88, 0.8, 0.66, 2);
    });
  } else if (arch === 'twinCitadels') {
    tables = [
      { x: -1.88, y: 0.1, z: 0, width: 2.55, depth: 2.55, doubleDeck: isHard },
      { x: 1.88, y: 0.1, z: 0, width: 2.55, depth: 2.55, doubleDeck: isHard },
    ];
    [-1.88, 1.88].forEach((tx, side) => {
      if (hasBottlesAndColumns) {
        addTempleBay(pieces, tx, 0.1, 0, side === 0 ? 'pillar' : 'glassBottle', 1.4, 2.2, rng, hasGoldAndPortals ? 'gold' : 'bottles');
      } else {
        addCobaltStone(pieces, tx, 0.1, 0.48, 0.96, 0.82, 0.68, stoneHp);
        addTallTube(pieces, tx - 0.62, 0.1, -0.35, 1.68, side === 0 ? 'red' : 'purple', 0.3);
        addTallTube(pieces, tx + 0.62, 0.1, -0.35, 1.68, side === 0 ? 'purple' : 'magenta', 0.3);
        addCobaltStone(pieces, tx, 1.8, -0.35, 1.85, 0.48, 0.68, 2);
        addColorRowPyramid(pieces, 3, 2.3, -0.35, 0.3, 0.64, side * 3 + lv, tx);
      }
    });
  } else if (arch === 'lapisVault') {
    [-1.55, -0.52, 0.52, 1.55].forEach((x) => {
      addCobaltStone(pieces, x, 0, 0.52, 0.92, 0.88, 0.7, stoneHp);
      pieces.push({ kind: 'canister', x, y: 0.9 + 0.34, z: 0.52, radius: 0.32, height: 0.66, color: CAN_COLORS[lv % 7] });
    });
    pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: -0.45, radius: 0.38, height: 0.84 });
    [-1.8, -0.92, 0.92, 1.8].forEach((x, i) => {
      addTallTube(pieces, x, 0, -0.45, 1.72, i % 2 === 0 ? 'purple' : 'red', 0.31);
      addJarStack(pieces, x, -0.45, 2, 1.74, 0.31, 0.65, i + lv);
    });
  } else if (arch === 'tieredPyramid') {
    addColorRowPyramid(pieces, isHard ? 5 : 4, 0, -0.18, 0.34, 0.7, lv % 7, 0, hasBottlesAndColumns && rng() > 0.45);
    addCobaltStone(pieces, -1.45, 0, 0.68, 0.92, 0.88, 0.7, stoneHp);
    addCobaltStone(pieces, 1.45, 0, 0.68, 0.92, 0.88, 0.7, stoneHp);
    addTallTube(pieces, -2.25, 0, -0.18, 1.65, 'red', 0.3);
    addTallTube(pieces, 2.25, 0, -0.18, 1.65, 'red', 0.3);
  } else if (arch === 'templeArchway') {
    addTempleBay(pieces, -1.5, 0, -0.1, 'pillar', 1.7, 2.42, rng, 'bottles');
    addTempleBay(pieces, 1.5, 0, -0.1, 'pillar', 1.7, 2.42, rng, 'canister');
  } else if (arch === 'bottleKeystone') {
    addTempleBay(pieces, -1.5, 0, 0, 'glassBottle', 1.15, 2.35, rng, hasGoldAndPortals ? 'gold' : 'canister');
    addTempleBay(pieces, 1.5, 0, 0, 'glassBottle', 1.15, 2.35, rng, hasGoldAndPortals ? 'gold' : 'bottles');
  } else if (arch === 'seesawArena') {
    tables = [];
    seesaws.push({ x: 0, y: 0.9, z: 0, length: 5.5, depth: 2.1, thickness: 0.32 });
    [-1.95, -1.15, 1.15, 1.95].forEach((x, idx) => {
      pieces.push({
        kind: idx % 2 === 0 ? 'glassBottle' : 'canister',
        x, y: 1.54, z: 0, radius: 0.31, height: 0.92,
        color: CAN_COLORS[(idx + lv) % 7], glassColor: GLASS_KEYS[(idx + lv) % 5],
      });
    });
    pieces.push({ kind: hasGoldAndPortals ? 'goldBlock' : 'pharaohStone', x: -1.55, y: 2.38, z: 0, w: 0.85, h: 0.72, d: 0.72, hp: 2 });
    pieces.push({ kind: hasGoldAndPortals ? 'goldBlock' : 'pharaohStone', x: 1.55, y: 2.38, z: 0, w: 0.85, h: 0.72, d: 0.72, hp: 2 });
  } else if (arch === 'portalTemple') {
    addTempleBay(pieces, 0, 0, -0.35, 'glassBottle', 1.15, 3.0, rng, 'gold');
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.35, radius: 0.38, height: 0.84 });
    pieces.push({ kind: 'crystalPrism', x: -1.95, y: 0.56, z: 0, radius: 0.34, height: 1.06 });
    pieces.push({ kind: 'crystalPrism', x: 1.95, y: 0.56, z: 0, radius: 0.34, height: 1.06 });
    const side = lv % 2 === 0 ? 1 : -1;
    portals.push({ entry: { x: side * 2.35, y: 3.3, z: 1.25 }, exit: { x: 0, y: 3.9, z: -0.35 }, exitDir: { x: 0, y: -1, z: 0 } });
  } else {
    // crystalKarnak
    addTempleBay(pieces, -1.55, 0, -0.3, 'pillar', 1.65, 2.35, rng, 'prism');
    addTempleBay(pieces, 1.55, 0, -0.3, 'pillar', 1.65, 2.35, rng, 'gold');
    addCobaltStone(pieces, 0, 0, 0.62, 1.0, 0.88, 0.74, 3);
    pieces.push({ kind: 'crystalPrism', x: 0, y: 1.44, z: 0.62, radius: 0.34, height: 1.06 });
  }

  // Smoothly escalating dynamic obstacles from Level 5+
  if (seesaws.length === 0 && portals.length === 0 && (isHard || lv % 3 === 0)) {
    const spdBoost = progression * 0.75;
    if (lv % 6 === 0) {
      obstacles.push({ kind: 'shield', y: 1.75, z: 1.72, rangeX: 2.1, speed: 1.4 + spdBoost, w: 1.46, h: 0.88 });
    } else {
      obstacles.push({ kind: 'hammer', pivotX: 0, pivotY: 7.65, z: 1.88, armLength: 5.35, maxAngle: 0.7, speed: 1.32 + spdBoost });
    }
  }

  // Tight, progressively challenging ball economy (fewer spare balls as level rises!)
  const ratio = Math.max(0.46, 0.64 - progression * 0.14);
  const balls = Math.max(7, Math.min(16, Math.round(pieces.length * ratio) + (isHard ? 2 : 3)));

  return {
    id: lv,
    mode: 'clear',
    balls,
    tactical: { split: 2 + (isHard ? 1 : 0), ricochet: 2, heavy: hasGoldAndPortals ? 3 : 2 },
    ...ch,
    difficulty: isHard ? 'hard' : lv <= 12 ? 'normal' : 'medium',
    superHard: false,
    tables,
    staticWalls,
    obstacles,
    portals,
    seesaws,
    pieces,
  };
}

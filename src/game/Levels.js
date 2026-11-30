// EGY SMASH — 100,000-Level Progressive Egyptian Puzzle Architecture
// Smooth easy onboarding (Lv 1–50 Giza Oasis), new shapes every 50 levels:
//   Chapter 1 (1–50):   Giza Oasis & Egyptian Houses — Canisters, Pharaoh Stones, TNT Urns, Hammer, Shields
//   Chapter 2 (51–100): Colorful Nubian Village      — + Translucent Glass Bottles, Fluted Temple Columns, Lintels, Seesaw Beams!
//   Chapter 3 (101+):   Karnak Sunset Temple         — + Heavy 24K Gold Blocks, Ankh Crystal Prisms, Magic Teleport Portals!

export const MAX_LEVEL = 100000;

const CAN_COLORS = ['turquoise', 'red', 'yellow', 'blue', 'purple', 'orange', 'green'];
const GLASS_KEYS = ['emerald', 'sapphire', 'ruby', 'amber', 'amethyst'];

export function getChapterInfo(levelNum) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(levelNum)));
  const chapterIndex = Math.floor((lv - 1) / 50); // 0 = 1..50, 1 = 51..100, 2 = 101..150 ...
  const chapterNum = chapterIndex + 1;
  const themeCycle = chapterIndex % 3;

  if (themeCycle === 0) {
    return {
      chapterNum,
      chapterIndex,
      theme: 'giza',
      worldName: chapterIndex === 0 ? 'Giza Oasis' : `Giza Oasis ${chapterNum}`,
      bg: './assets/egy_bg_giza.jpg',
      unlockNote: chapterIndex === 0 ? 'Canisters • Pharaoh Stones • TNT Urns' : 'Master Giza Oasis',
    };
  }
  if (themeCycle === 1) {
    return {
      chapterNum,
      chapterIndex,
      theme: 'nubia',
      worldName: chapterIndex === 1 ? 'Nubian Village' : `Nubian Village ${chapterNum}`,
      bg: './assets/egy_bg_nubia.jpg',
      unlockNote: chapterIndex === 1 ? 'NEW: Glass Bottles • Temple Columns • Seesaw!' : 'Master Nubian Village',
    };
  }
  return {
    chapterNum,
    chapterIndex,
    theme: 'karnak',
    worldName: chapterIndex === 2 ? 'Karnak Temple' : `Karnak Temple ${chapterNum}`,
    bg: './assets/egy_bg_karnak.jpg',
    unlockNote: chapterIndex === 2 ? 'NEW: 24K Gold Blocks • Crystal Prisms • Portals!' : 'Master Karnak Temple',
  };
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

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

// Helper builders with exact non-overlapping bottom-up Y placement!
function addPyramid(pieces, rows, baseY = 0, z = 0, radius = 0.36, h = 0.72, colorOffset = 0, useBottles = false, cx = 0) {
  const gapX = radius * 2.14;
  for (let row = 0; row < rows; row++) {
    const count = rows - row;
    const startX = cx - ((count - 1) * gapX) / 2;
    const y = baseY + row * h + h / 2 + 0.004;
    for (let i = 0; i < count; i++) {
      if (useBottles && (row + i) % 2 === 1) {
        pieces.push({
          kind: 'glassBottle',
          x: startX + i * gapX,
          y: baseY + row * h + h / 2 + 0.004,
          z,
          radius: radius * 0.88,
          height: h,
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
          color: CAN_COLORS[(row + i + colorOffset) % CAN_COLORS.length],
        });
      }
    }
  }
}

function addColumn(pieces, x, z, tiers, baseY = 0, radius = 0.35, h = 0.74, colorOffset = 0) {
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

function addTempleBay(pieces, cx, baseY, z, supportKind, pillarH, lintelW, rng, topKind = 'canister') {
  const span = lintelW * 0.36;
  const lintelH = 0.36;

  // Left & right vertical supports (fluted pillars OR fragile glass bottles!)
  [-span, span].forEach((dx, idx) => {
    if (supportKind === 'glassBottle') {
      pieces.push({
        kind: 'glassBottle',
        x: cx + dx,
        y: baseY + pillarH / 2 + 0.004,
        z,
        radius: 0.31,
        height: pillarH,
        glassColor: GLASS_KEYS[Math.floor((rng() * 5 + idx) % 5)],
      });
    } else if (supportKind === 'pharaohStone') {
      pieces.push({
        kind: 'pharaohStone',
        x: cx + dx,
        y: baseY + pillarH / 2 + 0.004,
        z,
        w: 0.74,
        h: pillarH,
        d: 0.74,
        hp: 2,
      });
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

  // Carved Temple Lintel Crossbeam resting neatly atop both supports!
  const lintelY = baseY + pillarH + lintelH / 2 + 0.008;
  pieces.push({
    kind: 'lintel',
    x: cx,
    y: lintelY,
    z,
    w: lintelW,
    h: lintelH,
    d: 0.78,
  });

  const roofTop = baseY + pillarH + lintelH + 0.012;
  if (topKind === 'gold') {
    pieces.push({ kind: 'goldBlock', x: cx - 0.55, y: roofTop + 0.38, z, w: 0.8, h: 0.74, d: 0.74 });
    pieces.push({ kind: 'goldBlock', x: cx + 0.55, y: roofTop + 0.38, z, w: 0.8, h: 0.74, d: 0.74 });
  } else if (topKind === 'bottles') {
    [-0.72, 0, 0.72].forEach((ox, i) => {
      pieces.push({
        kind: 'glassBottle',
        x: cx + ox,
        y: roofTop + 0.44,
        z,
        radius: 0.28,
        height: 0.86,
        glassColor: GLASS_KEYS[(i + Math.floor(rng() * 5)) % GLASS_KEYS.length],
      });
    });
  } else if (topKind === 'prism') {
    pieces.push({ kind: 'crystalPrism', x: cx, y: roofTop + 0.54, z, radius: 0.34, height: 1.06 });
    pieces.push({ kind: 'canister', x: cx - 0.8, y: roofTop + 0.36, z, radius: 0.33, height: 0.7, color: 'turquoise' });
    pieces.push({ kind: 'canister', x: cx + 0.8, y: roofTop + 0.36, z, radius: 0.33, height: 0.7, color: 'yellow' });
  } else {
    addPyramid(pieces, 3, roofTop, z, 0.33, 0.68, Math.floor(rng() * 6), false, cx);
  }
  return roofTop;
}

// ==================== SIGNATURE HANDCRAFTED MILESTONE LEVELS ====================
// Levels 1–10 (Smooth Easy Onboarding!), Level 51 (Nubian Glass Bottles & Columns Debut!),
// Level 55 (Seesaw Debut!), Level 101 (Karnak 24K Gold & Portals Debut!), Level 105 (Crystal Sanctum!)

function buildSignatureLevel(lv) {
  const ch = getChapterInfo(lv);
  const rng = makeRng(lv * 313);

  // LEVEL 1 — Super Easy Warmup (6 pieces, instant win satisfaction!)
  if (lv === 1) {
    const pieces = [];
    addPyramid(pieces, 3, 0, 0, 0.4, 0.78, 0);
    return {
      id: 1, name: 'Giza Welcome', balls: 10, ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 4.8, depth: 2.1, doubleDeck: false }],
      obstacles: [], portals: [], seesaws: [], pieces,
      introBanner: 'Welcome to EGY SMASH! Tap anywhere to launch!',
    };
  }

  // LEVEL 2 — First Explosive TNT Chain Reaction! (Easy)
  if (lv === 2) {
    const pieces = [
      { kind: 'tnt', x: 0, y: 0.45, z: 0, radius: 0.42, height: 0.88 },
    ];
    addColumn(pieces, -1.05, 0, 3, 0, 0.36, 0.74, 0);
    addColumn(pieces, 1.05, 0, 3, 0, 0.36, 0.74, 2);
    pieces.push({ kind: 'canister', x: 0, y: 1.26, z: 0, radius: 0.36, height: 0.74, color: 'yellow' });
    return {
      id: 2, name: 'Scarab Blast', balls: 10, ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.0, depth: 2.1, doubleDeck: false }],
      obstacles: [], portals: [], seesaws: [], pieces,
      introBanner: 'Hit the red TNT Urn for a massive chain blast!',
    };
  }

  // LEVEL 3 — Introducing Carved Pharaoh Stones! (Easy)
  if (lv === 3) {
    const pieces = [
      { kind: 'pharaohStone', x: -1.1, y: 0.45, z: 0, w: 0.94, h: 0.88, d: 0.78, hp: 2 },
      { kind: 'tnt', x: 0, y: 0.45, z: 0, radius: 0.42, height: 0.88 },
      { kind: 'pharaohStone', x: 1.1, y: 0.45, z: 0, w: 0.94, h: 0.88, d: 0.78, hp: 2 },
    ];
    addPyramid(pieces, 3, 0.9, 0, 0.36, 0.72, 1);
    return {
      id: 3, name: 'Pharaoh Seals', balls: 11, ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.2, depth: 2.2, doubleDeck: false }],
      obstacles: [], portals: [], seesaws: [], pieces,
      introBanner: 'Blue Pharaoh Stones crack once, then shatter!',
    };
  }

  // LEVEL 4 — Domino Oasis Pillars (Easy)
  if (lv === 4) {
    const pieces = [];
    addColumn(pieces, -1.9, 0, 4, 0, 0.34, 0.74, 0);
    addColumn(pieces, -0.95, 0, 3, 0, 0.34, 0.74, 1);
    pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: 0, radius: 0.42, height: 0.86 });
    addColumn(pieces, 0.95, 0, 3, 0, 0.34, 0.74, 3);
    addColumn(pieces, 1.9, 0, 4, 0, 0.34, 0.74, 4);
    return {
      id: 4, name: 'Nile Dominoes', balls: 12, ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.6, depth: 2.2, doubleDeck: false }],
      obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 5 — First Giza Step Pyramid Mini-Challenge!
  if (lv === 5) {
    const pieces = [];
    addPyramid(pieces, 5, 0, -0.15, 0.36, 0.72, 0);
    pieces.push({ kind: 'tnt', x: -1.65, y: 0.44, z: 0.55, radius: 0.4, height: 0.86 });
    pieces.push({ kind: 'tnt', x: 1.65, y: 0.44, z: 0.55, radius: 0.4, height: 0.86 });
    return {
      id: 5, name: 'Step Pyramid', balls: 12, ...ch, difficulty: 'hard', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.3, doubleDeck: true }],
      obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 6 — Twin Oasis Platforms
  if (lv === 6) {
    const pieces = [];
    addColumn(pieces, -2.2, 0, 3, 0.1, 0.34, 0.74, 0);
    addColumn(pieces, -1.25, 0, 3, 0.1, 0.34, 0.74, 2);
    pieces.push({ kind: 'tnt', x: -1.72, y: 0.54, z: 0.52, radius: 0.38, height: 0.84 });
    addColumn(pieces, 1.25, 0, 3, 0.1, 0.34, 0.74, 4);
    addColumn(pieces, 2.2, 0, 3, 0.1, 0.34, 0.74, 1);
    pieces.push({ kind: 'tnt', x: 1.72, y: 0.54, z: 0.52, radius: 0.38, height: 0.84 });
    return {
      id: 6, name: 'Twin Banks', balls: 13, ...ch, difficulty: 'easy', superHard: false,
      tables: [
        { x: -1.75, y: 0.1, z: 0, width: 2.5, depth: 2.1, doubleDeck: false },
        { x: 1.75, y: 0.1, z: 0, width: 2.5, depth: 2.1, doubleDeck: false },
      ],
      obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 7 — Introducing the Swinging Pharaoh Hammer!
  if (lv === 7) {
    const pieces = [
      { kind: 'pharaohStone', x: -1.4, y: 0.44, z: -0.25, w: 0.94, h: 0.86, d: 0.76, hp: 2 },
      { kind: 'pharaohStone', x: 0, y: 0.44, z: -0.25, w: 0.94, h: 0.86, d: 0.76, hp: 2 },
      { kind: 'pharaohStone', x: 1.4, y: 0.44, z: -0.25, w: 0.94, h: 0.86, d: 0.76, hp: 2 },
      { kind: 'tnt', x: 0, y: 0.44, z: 0.52, radius: 0.42, height: 0.86 },
    ];
    addPyramid(pieces, 4, 0.88, -0.25, 0.35, 0.72, 2);
    return {
      id: 7, name: 'Pharaoh Hammer', balls: 14, ...ch, difficulty: 'medium', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.3, doubleDeck: false }],
      obstacles: [{ kind: 'hammer', pivotX: 0, pivotY: 7.55, z: 1.85, armLength: 5.35, maxAngle: 0.68, speed: 1.35 }],
      portals: [], seesaws: [], pieces,
      introBanner: 'Time your shot past the Swinging Pharaoh Hammer!',
    };
  }

  // LEVEL 10 — SUPER HARD! GIZA GRAND CITADEL (First Boss Level!)
  if (lv === 10) {
    const pieces = [
      { kind: 'pharaohStone', x: -2.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'pharaohStone', x: -1.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'pharaohStone', x: 0.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'pharaohStone', x: 1.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'pharaohStone', x: 2.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
    ];
    addColumn(pieces, -1.8, -0.35, 3, 0.91, 0.35, 0.74, 0);
    addColumn(pieces, -0.9, -0.35, 4, 0.91, 0.35, 0.74, 2);
    addColumn(pieces, 0.0, -0.35, 4, 0.91, 0.35, 0.74, 1);
    addColumn(pieces, 0.9, -0.35, 4, 0.91, 0.35, 0.74, 2);
    addColumn(pieces, 1.8, -0.35, 3, 0.91, 0.35, 0.74, 0);
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: 0.55, radius: 0.42, height: 0.88 });
    addColumn(pieces, -1.4, 0.55, 2, 0, 0.34, 0.68, 3);
    addColumn(pieces, 1.4, 0.55, 2, 0, 0.34, 0.68, 5);
    return {
      id: 10, name: 'Giza Citadel Boss', balls: 18,
      ...ch, theme: 'karnak', bg: './assets/egy_bg_karnak.jpg',
      difficulty: 'boss', superHard: true,
      tables: [{ x: 0, y: 0, z: 0, width: 6.1, depth: 2.5, doubleDeck: true }],
      obstacles: [{ kind: 'hammer', pivotX: 0, pivotY: 7.65, z: 1.85, armLength: 5.4, maxAngle: 0.72, speed: 1.55 }],
      portals: [], seesaws: [], pieces,
    };
  }

  // ==================== LEVEL 51 — CHAPTER 2 DEBUT: NUBIA + GLASS BOTTLES & TEMPLE COLUMNS! ====================
  if (lv === 51) {
    const pieces = [];
    // Two architectural Nubian Temple Bays: Tall fluted columns + Glass Bottles supporting carved roof beams!
    addTempleBay(pieces, -1.45, 0, 0, 'pillar', 1.65, 2.35, rng, 'bottles');
    addTempleBay(pieces, 1.45, 0, 0, 'glassBottle', 1.15, 2.35, rng, 'canister');
    pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: 0.55, radius: 0.4, height: 0.86 });
    return {
      id: 51, name: 'Nubian Glass & Columns', balls: 15, ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.1, depth: 2.4, doubleDeck: false }],
      obstacles: [], portals: [], seesaws: [], pieces,
      introBanner: 'CHAPTER 2 UNLOCKED: Glass Bottles & Pharaonic Columns!',
    };
  }

  // ==================== LEVEL 55 — SEESAW BALANCE PUZZLE DEBUT! ====================
  if (lv === 55) {
    const pieces = [
      // Pieces resting neatly on the elevated seesaw plank (top of plank sits at y = 1.06)!
      { kind: 'glassBottle', x: -1.85, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'emerald' },
      { kind: 'glassBottle', x: -1.15, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'sapphire' },
      { kind: 'canister', x: -1.5, y: 2.42, z: 0, radius: 0.34, height: 0.72, color: 'yellow' },

      { kind: 'glassBottle', x: 1.15, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'ruby' },
      { kind: 'glassBottle', x: 1.85, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'amber' },
      { kind: 'canister', x: 1.5, y: 2.42, z: 0, radius: 0.34, height: 0.72, color: 'purple' },
      { kind: 'tnt', x: 0, y: 1.52, z: 0, radius: 0.4, height: 0.86 },
    ];
    return {
      id: 55, name: 'Pharaoh Seesaw', balls: 12, ...ch, difficulty: 'hard', superHard: false,
      tables: [],
      obstacles: [],
      portals: [],
      seesaws: [{ x: 0, y: 0.9, z: 0, length: 5.4, depth: 1.9, thickness: 0.32 }],
      pieces,
      introBanner: 'Tip the Balanced Seesaw to catapult treasures!',
    };
  }

  // ==================== LEVEL 101 — CHAPTER 3 DEBUT: KARNAK + 24K GOLD BLOCKS & ANKH PORTALS! ====================
  if (lv === 101) {
    const pieces = [];
    // Front protective heavy gold wall (can't easily push!) + fragile glass bottles supporting upper gold vaults!
    addTempleBay(pieces, 0, 0, -0.25, 'glassBottle', 1.15, 2.8, rng, 'gold');
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.25, radius: 0.42, height: 0.88 });
    pieces.push({ kind: 'crystalPrism', x: -1.9, y: 0.56, z: 0.1, radius: 0.35, height: 1.08 });
    pieces.push({ kind: 'crystalPrism', x: 1.9, y: 0.56, z: 0.1, radius: 0.35, height: 1.08 });
    // Front shield blocks forcing either sniper shot at bottles OR using the Ankh Magic Portal!
    pieces.push({ kind: 'pharaohStone', x: -0.95, y: 0.45, z: 0.82, w: 0.9, h: 0.88, d: 0.62, hp: 2 });
    pieces.push({ kind: 'pharaohStone', x: 0.95, y: 0.45, z: 0.82, w: 0.9, h: 0.88, d: 0.62, hp: 2 });
    return {
      id: 101, name: 'Karnak Portal Vault', balls: 16, ...ch, difficulty: 'medium', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.5, doubleDeck: true }],
      obstacles: [],
      seesaws: [],
      portals: [
        { entry: { x: -2.35, y: 3.35, z: 1.3 }, exit: { x: 0, y: 3.85, z: -0.25 }, exitDir: { x: 0, y: -1, z: 0 } },
      ],
      pieces,
      introBanner: 'CHAPTER 3 UNLOCKED: 24K Gold, Crystal Prisms & Ankh Portals!',
    };
  }

  return null;
}

// ==================== PARAMETRIC 100,000-LEVEL ARCHITECTURE GENERATOR ====================
export function getLevelConfig(rawLevelNum) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  const signature = buildSignatureLevel(lv);
  if (signature) return signature;

  const ch = getChapterInfo(lv);
  const rng = makeRng(lv * 9973 + 17);

  // Sawtooth difficulty rhythm (Fun + Never Stale!)
  const isBoss = lv % 10 === 0;
  const isHard = !isBoss && lv % 5 === 0;
  const isRelief = lv % 10 === 1;
  const difficulty = isBoss ? 'boss' : isHard ? 'hard' : isRelief ? 'easy' : lv <= 15 ? 'easy' : 'medium';

  // Feature Unlocks strictly every 50 levels!
  const hasBottlesAndColumns = lv >= 51;
  const hasGoldAndPortals = lv >= 101;

  // Choose from 10 distinct architectural temple blueprints depending on unlocked chapter!
  const availableArchetypes = ['stepPyramid', 'dominoColonnade', 'twinTowers', 'pharaohFortress'];
  if (hasBottlesAndColumns) {
    availableArchetypes.push('templeArchway', 'bottleKeystone', 'seesawArena', 'glassCathedral');
  }
  if (hasGoldAndPortals) {
    availableArchetypes.push('portalSanctum', 'crystalKarnak');
  }

  const archetype = isBoss
    ? (hasGoldAndPortals ? 'crystalKarnak' : hasBottlesAndColumns ? 'glassCathedral' : 'pharaohFortress')
    : availableArchetypes[(lv + Math.floor(rng() * 3)) % availableArchetypes.length];

  const pieces = [];
  let tables = [{ x: 0, y: 0, z: 0, width: 6.0, depth: 2.4, doubleDeck: isBoss || isHard }];
  const obstacles = [];
  const portals = [];
  const seesaws = [];
  let name = ch.worldName;

  if (archetype === 'stepPyramid') {
    name = 'Solar Pyramid';
    const rows = isBoss ? 6 : isHard ? 5 : 4;
    addPyramid(pieces, rows, 0, -0.1, 0.35, 0.72, lv % 7, hasBottlesAndColumns && rng() > 0.45);
    pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: 0.65, radius: 0.41, height: 0.86 });
    if (hasGoldAndPortals && rng() > 0.4) {
      pieces.push({ kind: 'crystalPrism', x: -1.9, y: 0.54, z: 0.5, radius: 0.33, height: 1.04 });
      pieces.push({ kind: 'crystalPrism', x: 1.9, y: 0.54, z: 0.5, radius: 0.33, height: 1.04 });
    }
  } else if (archetype === 'dominoColonnade') {
    name = 'Obelisk Dominoes';
    const cols = isHard || isBoss ? 5 : 4;
    const spacing = cols === 5 ? 1.06 : 1.32;
    const startX = -((cols - 1) * spacing) / 2;
    for (let i = 0; i < cols; i++) {
      const x = startX + i * spacing;
      if (hasBottlesAndColumns && i % 2 === 1) {
        pieces.push({ kind: 'pillar', x, y: 0.85, z: 0, radius: 0.28, height: 1.68 });
        pieces.push({ kind: 'glassBottle', x, y: 2.15, z: 0, radius: 0.29, height: 0.9, glassColor: GLASS_KEYS[(i + lv) % 5] });
      } else {
        const tiers = 3 + ((i + lv) % 2);
        addColumn(pieces, x, 0, tiers, 0, 0.34, 0.74, i + lv);
      }
    }
    pieces.push({ kind: 'tnt', x: startX, y: 0.44, z: 0.68, radius: 0.4, height: 0.86 });
  } else if (archetype === 'twinTowers') {
    name = 'Twin Sanctuaries';
    tables = [
      { x: -1.85, y: 0.1, z: 0, width: 2.55, depth: 2.2, doubleDeck: isHard || isBoss },
      { x: 1.85, y: 0.1, z: 0, width: 2.55, depth: 2.2, doubleDeck: isHard || isBoss },
    ];
    [-1.85, 1.85].forEach((tx, side) => {
      if (hasBottlesAndColumns) {
        addTempleBay(pieces, tx, 0.1, 0, side === 0 ? 'pillar' : 'glassBottle', 1.35, 2.2, rng, hasGoldAndPortals ? 'gold' : 'bottles');
      } else {
        addColumn(pieces, tx - 0.55, 0, 3 + (isHard ? 1 : 0), 0.1, 0.33, 0.74, side * 2);
        addColumn(pieces, tx + 0.55, 0, 3 + (isHard ? 1 : 0), 0.1, 0.33, 0.74, side * 2 + 1);
      }
      pieces.push({ kind: 'tnt', x: tx, y: 0.54, z: 0.58, radius: 0.39, height: 0.84 });
    });
  } else if (archetype === 'pharaohFortress') {
    name = isBoss ? 'Pharaoh Grand Keep' : 'Lapis Bastion';
    const cols = isBoss ? 5 : 4;
    const spacing = cols === 5 ? 1.04 : 1.25;
    const startX = -((cols - 1) * spacing) / 2;
    for (let i = 0; i < cols; i++) {
      const x = startX + i * spacing;
      pieces.push({ kind: 'pharaohStone', x, y: 0.45, z: -0.25, w: 0.92, h: 0.88, d: 0.76, hp: 2 });
      addColumn(pieces, x, -0.25, isBoss ? 3 : 2, 0.9, 0.34, 0.74, i + lv);
    }
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: 0.62, radius: 0.42, height: 0.88 });
    if (isBoss) {
      addColumn(pieces, -1.6, 0.62, 2, 0, 0.34, 0.7, 1);
      addColumn(pieces, 1.6, 0.62, 2, 0, 0.34, 0.7, 4);
    }
  } else if (archetype === 'templeArchway') {
    name = 'Karnak Colonnade';
    addTempleBay(pieces, -1.5, 0, -0.1, 'pillar', 1.7, 2.45, rng, 'bottles');
    addTempleBay(pieces, 1.5, 0, -0.1, 'pillar', 1.7, 2.45, rng, 'canister');
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: 0.5, radius: 0.42, height: 0.88 });
    pieces.push({ kind: 'glassBottle', x: 0, y: 1.38, z: 0.5, radius: 0.3, height: 0.96, glassColor: 'sapphire' });
  } else if (archetype === 'bottleKeystone') {
    name = 'Crystal Bottleneck';
    // Fragile glass bottles supporting heavy stone/gold roofs — pure 1-shot puzzle satisfaction!
    addTempleBay(pieces, -1.5, 0, 0, 'glassBottle', 1.12, 2.35, rng, hasGoldAndPortals ? 'gold' : 'canister');
    addTempleBay(pieces, 1.5, 0, 0, 'glassBottle', 1.12, 2.35, rng, hasGoldAndPortals ? 'gold' : 'bottles');
    pieces.push({ kind: 'glassBottle', x: 0, y: 0.5, z: 0, radius: 0.31, height: 0.98, glassColor: 'ruby' });
    pieces.push({ kind: 'tnt', x: 0, y: 1.44, z: 0, radius: 0.4, height: 0.86 });
  } else if (archetype === 'seesawArena') {
    name = 'Scales of Anubis';
    tables = [];
    seesaws.push({ x: 0, y: 0.9, z: 0, length: 5.5, depth: 1.9, thickness: 0.32 });
    [-1.95, -1.15, 1.15, 1.95].forEach((x, idx) => {
      pieces.push({
        kind: idx % 2 === 0 ? 'glassBottle' : 'canister',
        x,
        y: 1.54,
        z: 0,
        radius: 0.31,
        height: 0.92,
        color: CAN_COLORS[(idx + lv) % CAN_COLORS.length],
        glassColor: GLASS_KEYS[(idx + lv) % GLASS_KEYS.length],
      });
    });
    if (hasGoldAndPortals) {
      pieces.push({ kind: 'goldBlock', x: -1.55, y: 2.38, z: 0, w: 0.85, h: 0.72, d: 0.72 });
      pieces.push({ kind: 'goldBlock', x: 1.55, y: 2.38, z: 0, w: 0.85, h: 0.72, d: 0.72 });
    } else {
      pieces.push({ kind: 'canister', x: -1.55, y: 2.38, z: 0, radius: 0.35, height: 0.74, color: 'yellow' });
      pieces.push({ kind: 'canister', x: 1.55, y: 2.38, z: 0, radius: 0.35, height: 0.74, color: 'turquoise' });
    }
    pieces.push({ kind: 'tnt', x: 0, y: 1.52, z: 0, radius: 0.4, height: 0.86 });
  } else if (archetype === 'glassCathedral') {
    name = isBoss ? 'Nubian Crystal Boss' : 'Glass Pavilion';
    // Double-tier architectural temple of columns, glass bottles & canisters!
    const top1 = addTempleBay(pieces, 0, 0, -0.25, 'pillar', 1.65, 3.8, rng, 'bottles');
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.25, radius: 0.42, height: 0.88 });
    pieces.push({ kind: 'glassBottle', x: -2.1, y: 0.52, z: 0.4, radius: 0.31, height: 1.0, glassColor: 'emerald' });
    pieces.push({ kind: 'glassBottle', x: 2.1, y: 0.52, z: 0.4, radius: 0.31, height: 1.0, glassColor: 'ruby' });
    pieces.push({ kind: 'pharaohStone', x: -1.1, y: 0.45, z: 0.55, w: 0.86, h: 0.86, d: 0.72, hp: 2 });
    pieces.push({ kind: 'pharaohStone', x: 1.1, y: 0.45, z: 0.55, w: 0.86, h: 0.86, d: 0.72, hp: 2 });
    if (isBoss) {
      addColumn(pieces, 0, -0.25, 2, top1 + 0.88, 0.34, 0.72, lv);
    }
  } else if (archetype === 'portalSanctum') {
    name = 'Ankh Portal Vault';
    addTempleBay(pieces, 0, 0, -0.3, 'glassBottle', 1.15, 3.0, rng, 'gold');
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.3, radius: 0.42, height: 0.88 });
    pieces.push({ kind: 'crystalPrism', x: -1.95, y: 0.56, z: 0, radius: 0.34, height: 1.08 });
    pieces.push({ kind: 'crystalPrism', x: 1.95, y: 0.56, z: 0, radius: 0.34, height: 1.08 });
    pieces.push({ kind: 'pharaohStone', x: -1.0, y: 0.45, z: 0.75, w: 0.92, h: 0.88, d: 0.64, hp: 2 });
    pieces.push({ kind: 'pharaohStone', x: 1.0, y: 0.45, z: 0.75, w: 0.92, h: 0.88, d: 0.64, hp: 2 });
    const side = lv % 2 === 0 ? 1 : -1;
    portals.push({
      entry: { x: side * 2.35, y: 3.3, z: 1.25 },
      exit: { x: 0, y: 3.9, z: -0.3 },
      exitDir: { x: 0, y: -1, z: 0 },
    });
  } else {
    // crystalKarnak — Grand multi-material temple monument!
    name = isBoss ? `Karnak Boss ${lv}` : 'Crystal Obelisks';
    addTempleBay(pieces, -1.55, 0, -0.3, 'pillar', 1.65, 2.35, rng, 'prism');
    addTempleBay(pieces, 1.55, 0, -0.3, 'pillar', 1.65, 2.35, rng, 'gold');
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.3, radius: 0.42, height: 0.88 });
    pieces.push({ kind: 'crystalPrism', x: 0, y: 1.44, z: -0.3, radius: 0.34, height: 1.08 });
    pieces.push({ kind: 'glassBottle', x: -1.55, y: 0.52, z: 0.62, radius: 0.3, height: 1.0, glassColor: 'sapphire' });
    pieces.push({ kind: 'glassBottle', x: 1.55, y: 0.52, z: 0.62, radius: 0.3, height: 1.0, glassColor: 'amber' });
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: 0.65, radius: 0.4, height: 0.86 });
  }

  // Dynamic Obstacles scaled intelligently by level & difficulty (never obstructing seesaws/portals unfairly)
  if (seesaws.length === 0 && portals.length === 0) {
    const speedBoost = Math.min(0.75, Math.log10(lv + 1) * 0.22);
    if (isBoss) {
      obstacles.push({
        kind: 'hammer',
        pivotX: 0,
        pivotY: 7.7,
        z: 1.9,
        armLength: 5.4,
        maxAngle: 0.74,
        speed: 1.5 + speedBoost,
      });
    } else if (lv >= 8 && (isHard || lv % 4 === 0)) {
      if (lv >= 18 && lv % 8 === 0) {
        obstacles.push({
          kind: 'shield',
          y: 1.85,
          z: 1.75,
          rangeX: 2.15,
          speed: 1.55 + speedBoost,
          w: 1.55,
          h: 0.96,
        });
      } else {
        obstacles.push({
          kind: 'hammer',
          pivotX: 0,
          pivotY: 7.6,
          z: 1.88,
          armLength: 5.35,
          maxAngle: 0.68,
          speed: 1.35 + speedBoost,
        });
      }
    }
  }

  // Generous & balanced ball budget based on actual piece count + difficulty
  const baseBalls = Math.max(10, Math.min(22, Math.round(pieces.length * 0.68) + (isBoss ? 4 : isRelief ? 4 : 2)));

  return {
    id: lv,
    name,
    balls: baseBalls,
    ...ch,
    bg: isBoss ? './assets/egy_bg_karnak.jpg' : ch.bg,
    theme: isBoss ? 'karnak' : ch.theme,
    difficulty,
    superHard: isBoss,
    tables,
    obstacles,
    portals,
    seesaws,
    pieces,
  };
}

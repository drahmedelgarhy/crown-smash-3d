// EGY SMASH V3 — Original 100,000-Level Multi-Mode Egyptian Puzzle Engine
// 4 Distinct Mission Modes:
//   - 'clear'   : Knock down / shatter all temple pieces (NO cheap front-center TNT free wins!)
//   - 'protect' : Knock down cursed pieces WITHOUT dropping the Sacred Golden Bastet Cat Relic!
//   - 'hunt'    : Hunt glowing Golden Scarab Relics tucked behind indestructible Granite Guard Walls!
//   - 'boss'    : Every 10th level — Battle the 3D Pharaoh Guardian Statue by shattering its shielded Weakpoint Gems!
//
// Progressive Unlocks Every 50 Levels:
//   Ch 1 (1–50):   Giza Oasis     — Canisters, Pharaoh Stones, Granite Walls, Sacred Cat, Scarabs, Boss Guardian
//   Ch 2 (51–100): Nubian Village — + Glass Perfume Bottles, Fluted Temple Columns, Lintels, Balanced Seesaw
//   Ch 3 (101+):   Karnak Temple  — + Heavy 24K Gold Blocks, Ankh Crystal Prisms, Magic Teleport Portals

export const MAX_LEVEL = 100000;

const CAN_COLORS = ['turquoise', 'red', 'yellow', 'blue', 'purple', 'orange', 'green'];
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

function addPyramid(pieces, rows, baseY = 0, z = 0, radius = 0.36, h = 0.72, colorOffset = 0, useBottles = false, cx = 0) {
  const gapX = radius * 2.16;
  for (let row = 0; row < rows; row++) {
    const count = rows - row;
    const startX = cx - ((count - 1) * gapX) / 2;
    const y = baseY + row * h + h / 2 + 0.004;
    for (let i = 0; i < count; i++) {
      if (useBottles && (row + i) % 2 === 1) {
        pieces.push({
          kind: 'glassBottle',
          x: startX + i * gapX,
          y,
          z,
          radius: radius * 0.86,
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
      pieces.push({
        kind: 'pharaohStone',
        x: cx + dx,
        y: baseY + pillarH / 2 + 0.004,
        z,
        w: 0.76,
        h: pillarH,
        d: 0.76,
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

  const lintelY = baseY + pillarH + lintelH / 2 + 0.008;
  pieces.push({ kind: 'lintel', x: cx, y: lintelY, z, w: lintelW, h: lintelH, d: 0.82 });

  const roofTop = baseY + pillarH + lintelH + 0.012;
  if (topKind === 'gold') {
    pieces.push({ kind: 'goldBlock', x: cx - 0.55, y: roofTop + 0.38, z, w: 0.82, h: 0.74, d: 0.76 });
    pieces.push({ kind: 'goldBlock', x: cx + 0.55, y: roofTop + 0.38, z, w: 0.82, h: 0.74, d: 0.76 });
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
    pieces.push({ kind: 'canister', x: cx - 0.82, y: roofTop + 0.36, z, radius: 0.33, height: 0.7, color: 'turquoise' });
    pieces.push({ kind: 'canister', x: cx + 0.82, y: roofTop + 0.36, z, radius: 0.33, height: 0.7, color: 'yellow' });
  } else {
    addPyramid(pieces, 3, roofTop, z, 0.33, 0.68, Math.floor(rng() * 6), false, cx);
  }
  return roofTop;
}

function buildBossConfig(lv, ch) {
  const tier = Math.min(3, Math.floor(lv / 10));
  const weakpoints = [
    { x: 0, y: 4.18, z: 0.65, hp: 1 }, // Crown jewel
    { x: -1.25, y: 2.45, z: 0.55, hp: lv >= 30 ? 2 : 1 }, // Left shoulder
    { x: 1.25, y: 2.45, z: 0.55, hp: lv >= 30 ? 2 : 1 }, // Right shoulder
    { x: 0, y: 1.85, z: 1.08, hp: lv >= 20 ? 2 : 1 }, // Heart core
  ];
  if (lv >= 40) {
    weakpoints.push({ x: 0, y: 1.0, z: 1.12, hp: 2 });
  }

  const obstacles = [
    {
      kind: 'shield',
      y: 2.15,
      z: 1.72,
      rangeX: 1.95,
      speed: 1.35 + Math.min(0.85, tier * 0.14),
      w: 1.5,
      h: 0.92,
    },
  ];
  if (lv >= 30) {
    obstacles.push({
      kind: 'shield',
      y: 3.55,
      z: 1.72,
      rangeX: -1.85,
      speed: 1.55 + Math.min(0.65, tier * 0.1),
      w: 1.35,
      h: 0.76,
    });
  }

  return {
    id: lv,
    mode: 'boss',
    balls: 11 + Math.min(5, Math.floor(weakpoints.length)),
    tactical: { split: 3, ricochet: 2, heavy: 2 },
    ...ch,
    theme: 'karnak',
    bg: './assets/egy_bg_karnak.jpg',
    difficulty: 'boss',
    superHard: true,
    tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.7, doubleDeck: true }],
    staticWalls: [],
    obstacles,
    portals: [],
    seesaws: [],
    pieces: [],
    boss: { weakpoints },
  };
}

// ==================== SIGNATURE HANDCRAFTED LEVELS ====================
function buildSignatureLevel(lv) {
  const ch = getChapterInfo(lv);
  const rng = makeRng(lv * 313);

  // LEVEL 1 — Pure Skill Warmup (NO TNT! Balanced 9-piece Giza pyramid, 9 orbs)
  if (lv === 1) {
    const pieces = [];
    addPyramid(pieces, 4, 0, 0, 0.36, 0.74, 0);
    return {
      id: 1, mode: 'clear', balls: 9, tactical: { split: 2, ricochet: 1, heavy: 1 },
      ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.2, depth: 2.5, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 2 — Twin Pharaoh Towers (NO exposed TNT — real directional precision!)
  if (lv === 2) {
    const pieces = [
      { kind: 'pharaohStone', x: -1.45, y: 0.45, z: 0, w: 0.92, h: 0.88, d: 0.82, hp: 2 },
      { kind: 'pharaohStone', x: 1.45, y: 0.45, z: 0, w: 0.92, h: 0.88, d: 0.82, hp: 2 },
    ];
    addColumn(pieces, -1.45, 0, 3, 0.9, 0.35, 0.74, 0);
    addColumn(pieces, 1.45, 0, 3, 0.9, 0.35, 0.74, 3);
    addColumn(pieces, 0, 0.25, 2, 0, 0.35, 0.74, 1);
    return {
      id: 2, mode: 'clear', balls: 9, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.4, depth: 2.6, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 3 — ORIGINAL MODE: PROTECT THE SACRED GOLDEN CAT RELIC!
  if (lv === 3) {
    const pieces = [
      // Sacred Cat stands proudly in the center — DO NOT KNOCK HER OFF!
      { kind: 'sacredCat', x: 0, y: 0.6, z: 0 },
      // Cursed targets flanking left & right — demands sniper precision!
      { kind: 'canister', x: -1.75, y: 0.38, z: 0.1, radius: 0.34, height: 0.74, color: 'red' },
      { kind: 'canister', x: -1.75, y: 1.13, z: 0.1, radius: 0.34, height: 0.74, color: 'purple' },
      { kind: 'canister', x: -1.08, y: 0.38, z: 0.25, radius: 0.34, height: 0.74, color: 'orange' },
      { kind: 'canister', x: 1.75, y: 0.38, z: 0.1, radius: 0.34, height: 0.74, color: 'red' },
      { kind: 'canister', x: 1.75, y: 1.13, z: 0.1, radius: 0.34, height: 0.74, color: 'purple' },
      { kind: 'canister', x: 1.08, y: 0.38, z: 0.25, radius: 0.34, height: 0.74, color: 'orange' },
    ];
    return {
      id: 3, mode: 'protect', balls: 8, tactical: { split: 1, ricochet: 2, heavy: 1 },
      ...ch, difficulty: 'medium', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.6, depth: 2.7, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 4 — ORIGINAL MODE: GOLDEN SCARAB HUNT (Indestructible Walls + Ricochet Bank Shots!)
  if (lv === 4) {
    const pieces = [
      // 3 Glowing Golden Scarabs tucked behind Granite Guard Walls!
      { kind: 'scarabTarget', x: -1.55, y: 0.46, z: -0.45, radius: 0.38 },
      { kind: 'scarabTarget', x: 0, y: 1.48, z: -0.35, radius: 0.38 },
      { kind: 'scarabTarget', x: 1.55, y: 0.46, z: -0.45, radius: 0.38 },
      // Supporting blocks under center scarab
      { kind: 'pharaohStone', x: 0, y: 0.46, z: -0.35, w: 0.96, h: 0.9, d: 0.8, hp: 2 },
    ];
    return {
      id: 4, mode: 'hunt', balls: 9, tactical: { split: 3, ricochet: 3, heavy: 1 },
      ...ch, difficulty: 'medium', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.7, doubleDeck: false }],
      staticWalls: [
        // Front granite walls shielding left & right scarabs + angled side walls for Ricochet Bank Shots!
        { x: -1.55, y: 0.72, z: 0.72, w: 1.15, h: 1.4, d: 0.38, rotY: 0 },
        { x: 1.55, y: 0.72, z: 0.72, w: 1.15, h: 1.4, d: 0.38, rotY: 0 },
        { x: -3.15, y: 1.3, z: 0.1, w: 0.38, h: 2.4, d: 1.8, rotY: 0.22 },
        { x: 3.15, y: 1.3, z: 0.1, w: 0.38, h: 2.4, d: 1.8, rotY: -0.22 },
      ],
      obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 5 — HARD: Armored Lapis Bastion (TNT tucked BEHIND front Pharaoh Stones!)
  if (lv === 5) {
    const pieces = [
      // Front protective Pharaoh Stones (must break through to reach inner chamber!)
      { kind: 'pharaohStone', x: -1.05, y: 0.45, z: 0.55, w: 0.95, h: 0.88, d: 0.78, hp: 2 },
      { kind: 'pharaohStone', x: 0.0, y: 0.45, z: 0.55, w: 0.95, h: 0.88, d: 0.78, hp: 2 },
      { kind: 'pharaohStone', x: 1.05, y: 0.45, z: 0.55, w: 0.95, h: 0.88, d: 0.78, hp: 2 },
      // Hidden tactical TNT tucked safely BEHIND the stone wall!
      { kind: 'tnt', x: 0, y: 0.45, z: -0.45, radius: 0.4, height: 0.86 },
    ];
    addColumn(pieces, -1.75, -0.35, 3, 0, 0.35, 0.74, 0);
    addColumn(pieces, -0.85, -0.35, 4, 0, 0.35, 0.74, 2);
    addColumn(pieces, 0.85, -0.35, 4, 0, 0.35, 0.74, 4);
    addColumn(pieces, 1.75, -0.35, 3, 0, 0.35, 0.74, 1);
    return {
      id: 5, mode: 'clear', balls: 11, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'hard', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.7, doubleDeck: true }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 10 — ORIGINAL BOSS BATTLE: PHARAOH GUARDIAN STATUE!
  if (lv === 10) {
    return buildBossConfig(10, ch);
  }

  // LEVEL 51 — CHAPTER 2 DEBUT: NUBIAN GLASS BOTTLES & TEMPLE COLUMNS (NO cheap TNT!)
  if (lv === 51) {
    const pieces = [];
    addTempleBay(pieces, -1.45, 0, 0, 'pillar', 1.65, 2.35, rng, 'bottles');
    addTempleBay(pieces, 1.45, 0, 0, 'glassBottle', 1.15, 2.35, rng, 'canister');
    return {
      id: 51, mode: 'clear', balls: 10, tactical: { split: 3, ricochet: 2, heavy: 2 },
      ...ch, difficulty: 'easy', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.1, depth: 2.6, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 55 — BALANCED EGYPTIAN SEESAW (Pure physics skill — no instant TNT!)
  if (lv === 55) {
    const pieces = [
      { kind: 'glassBottle', x: -1.9, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'emerald' },
      { kind: 'glassBottle', x: -1.15, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'sapphire' },
      { kind: 'canister', x: -1.52, y: 2.42, z: 0, radius: 0.34, height: 0.72, color: 'yellow' },
      { kind: 'glassBottle', x: 1.15, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'ruby' },
      { kind: 'glassBottle', x: 1.9, y: 1.56, z: 0, radius: 0.3, height: 0.96, glassColor: 'amber' },
      { kind: 'canister', x: 1.52, y: 2.42, z: 0, radius: 0.34, height: 0.72, color: 'purple' },
    ];
    return {
      id: 55, mode: 'clear', balls: 8, tactical: { split: 2, ricochet: 1, heavy: 3 },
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
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.35, radius: 0.4, height: 0.86 });
    pieces.push({ kind: 'crystalPrism', x: -1.9, y: 0.56, z: 0.0, radius: 0.34, height: 1.06 });
    pieces.push({ kind: 'crystalPrism', x: 1.9, y: 0.56, z: 0.0, radius: 0.34, height: 1.06 });
    return {
      id: 101, mode: 'clear', balls: 11, tactical: { split: 2, ricochet: 2, heavy: 3 },
      ...ch, difficulty: 'medium', superHard: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.7, doubleDeck: true }],
      staticWalls: [
        // Solid Granite Barrier blocking direct front shot into the TNT — use the Magic Portal!
        { x: 0, y: 0.76, z: 0.85, w: 2.15, h: 1.48, d: 0.38, rotY: 0 },
      ],
      obstacles: [], seesaws: [],
      portals: [
        { entry: { x: -2.35, y: 3.35, z: 1.3 }, exit: { x: 0, y: 3.85, z: -0.35 }, exitDir: { x: 0, y: -1, z: 0 } },
      ],
      pieces,
    };
  }

  return null;
}

// ==================== 100,000-LEVEL BALANCED GENERATOR ====================
export function getLevelConfig(rawLevelNum) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  const sig = buildSignatureLevel(lv);
  if (sig) return sig;

  const ch = getChapterInfo(lv);
  const rng = makeRng(lv * 9973 + 31);

  // Every 10th level = Original Pharaoh Guardian Boss Statue Battle!
  if (lv % 10 === 0) {
    return buildBossConfig(lv, ch);
  }

  const isHard = lv % 5 === 0;
  const hasBottlesAndColumns = lv >= 51;
  const hasGoldAndPortals = lv >= 101;

  // Varied Mission Modes so players NEVER get bored!
  let mode = 'clear';
  if (lv % 10 === 3 || lv % 10 === 8) mode = 'protect';
  else if (lv % 10 === 4 || lv % 10 === 7) mode = 'hunt';

  const pieces = [];
  let tables = [{ x: 0, y: 0, z: 0, width: 6.0, depth: 2.7, doubleDeck: isHard }];
  const staticWalls = [];
  const obstacles = [];
  const portals = [];
  const seesaws = [];

  if (mode === 'protect') {
    // Protect the Sacred Golden Cat Relic surrounded by tricky cursed stacks!
    const catX = lv % 2 === 0 ? 0 : (lv % 4 === 1 ? -0.9 : 0.9);
    pieces.push({ kind: 'sacredCat', x: catX, y: 0.6, z: 0 });
    const positions = [-2.05, -1.15, 0, 1.15, 2.05].filter((x) => Math.abs(x - catX) > 0.82);
    positions.forEach((x, idx) => {
      if (hasBottlesAndColumns && idx % 2 === 0) {
        pieces.push({ kind: 'glassBottle', x, y: 0.5, z: 0.1, radius: 0.3, height: 0.96, glassColor: GLASS_KEYS[(idx + lv) % 5] });
        pieces.push({ kind: 'canister', x, y: 1.36, z: 0.1, radius: 0.34, height: 0.72, color: CAN_COLORS[(idx + lv) % 7] });
      } else {
        addColumn(pieces, x, 0.1, isHard ? 3 : 2, 0, 0.34, 0.74, idx + lv);
      }
    });
    if (isHard) {
      obstacles.push({ kind: 'shield', y: 1.8, z: 1.75, rangeX: 2.0, speed: 1.5, w: 1.4, h: 0.85 });
    }
  } else if (mode === 'hunt') {
    // Hunt 3-4 glowing Golden Scarabs tucked behind Granite Guard Walls (Ricochet / Split / Portal!)
    const count = isHard ? 4 : 3;
    const xs = count === 4 ? [-2.05, -0.7, 0.7, 2.05] : [-1.75, 0, 1.75];
    xs.forEach((x, i) => {
      const elevated = i % 2 === 1;
      if (elevated) {
        pieces.push({ kind: hasGoldAndPortals ? 'goldBlock' : 'pharaohStone', x, y: 0.46, z: -0.35, w: 0.92, h: 0.88, d: 0.8, hp: 2 });
        pieces.push({ kind: 'scarabTarget', x, y: 1.38, z: -0.35, radius: 0.37 });
      } else {
        pieces.push({ kind: 'scarabTarget', x, y: 0.46, z: -0.45, radius: 0.37 });
        staticWalls.push({ x, y: 0.72, z: 0.72, w: 1.12, h: 1.38, d: 0.36, rotY: 0 });
      }
    });
    // Add angled bounce walls on left & right edges for satisfying Ricochet Bank Shots!
    staticWalls.push({ x: -3.2, y: 1.35, z: 0.1, w: 0.36, h: 2.4, d: 1.8, rotY: 0.22 });
    staticWalls.push({ x: 3.2, y: 1.35, z: 0.1, w: 0.36, h: 2.4, d: 1.8, rotY: -0.22 });
    if (hasGoldAndPortals && rng() > 0.4) {
      portals.push({ entry: { x: -2.2, y: 3.3, z: 1.25 }, exit: { x: 0, y: 3.8, z: -0.35 }, exitDir: { x: 0, y: -1, z: 0 } });
    }
  } else {
    // 'clear' — Challenging Egyptian Architectural Fortresses (NO free front-center TNT!)
    const archetypes = ['stepPyramid', 'dominoColonnade', 'twinTowers', 'lapisBastion'];
    if (hasBottlesAndColumns) archetypes.push('templeArchway', 'bottleKeystone', 'seesawArena');
    if (hasGoldAndPortals) archetypes.push('portalVault', 'crystalKarnak');
    const arch = archetypes[(lv + Math.floor(rng() * 2)) % archetypes.length];

    if (arch === 'stepPyramid') {
      addPyramid(pieces, isHard ? 5 : 4, 0, -0.1, 0.35, 0.72, lv % 7, hasBottlesAndColumns && rng() > 0.5);
      // Armored guard stones in front instead of free TNT!
      pieces.push({ kind: 'pharaohStone', x: -1.35, y: 0.45, z: 0.72, w: 0.9, h: 0.86, d: 0.72, hp: 2 });
      pieces.push({ kind: 'pharaohStone', x: 1.35, y: 0.45, z: 0.72, w: 0.9, h: 0.86, d: 0.72, hp: 2 });
    } else if (arch === 'dominoColonnade') {
      const cols = isHard ? 5 : 4;
      const spacing = cols === 5 ? 1.08 : 1.32;
      const startX = -((cols - 1) * spacing) / 2;
      for (let i = 0; i < cols; i++) {
        const x = startX + i * spacing;
        if (hasBottlesAndColumns && i % 2 === 1) {
          pieces.push({ kind: 'pillar', x, y: 0.85, z: 0, radius: 0.28, height: 1.68 });
          pieces.push({ kind: 'glassBottle', x, y: 2.15, z: 0, radius: 0.29, height: 0.9, glassColor: GLASS_KEYS[(i + lv) % 5] });
        } else {
          pieces.push({ kind: 'pharaohStone', x, y: 0.45, z: 0, w: 0.84, h: 0.86, d: 0.76, hp: 2 });
          addColumn(pieces, x, 0, 2 + ((i + lv) % 2), 0.9, 0.34, 0.74, i + lv);
        }
      }
    } else if (arch === 'twinTowers') {
      tables = [
        { x: -1.85, y: 0.1, z: 0, width: 2.6, depth: 2.5, doubleDeck: isHard },
        { x: 1.85, y: 0.1, z: 0, width: 2.6, depth: 2.5, doubleDeck: isHard },
      ];
      [-1.85, 1.85].forEach((tx, side) => {
        if (hasBottlesAndColumns) {
          addTempleBay(pieces, tx, 0.1, 0, side === 0 ? 'pillar' : 'glassBottle', 1.35, 2.2, rng, hasGoldAndPortals ? 'gold' : 'bottles');
        } else {
          pieces.push({ kind: 'pharaohStone', x: tx, y: 0.54, z: 0.45, w: 0.92, h: 0.86, d: 0.72, hp: 2 });
          addColumn(pieces, tx - 0.58, -0.25, 3, 0.1, 0.33, 0.74, side * 2);
          addColumn(pieces, tx + 0.58, -0.25, 3, 0.1, 0.33, 0.74, side * 2 + 1);
        }
      });
    } else if (arch === 'lapisBastion') {
      const cols = isHard ? 5 : 4;
      const spacing = cols === 5 ? 1.04 : 1.25;
      const startX = -((cols - 1) * spacing) / 2;
      for (let i = 0; i < cols; i++) {
        const x = startX + i * spacing;
        pieces.push({ kind: 'pharaohStone', x, y: 0.45, z: -0.25, w: 0.92, h: 0.88, d: 0.78, hp: isHard ? 3 : 2 });
        addColumn(pieces, x, -0.25, 2 + (i % 2), 0.9, 0.34, 0.74, i + lv);
      }
      // Hidden TNT tucked strictly behind front stone shield!
      pieces.push({ kind: 'pharaohStone', x: 0, y: 0.45, z: 0.72, w: 1.05, h: 0.88, d: 0.65, hp: 2 });
      pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.95, radius: 0.38, height: 0.84 });
    } else if (arch === 'templeArchway') {
      addTempleBay(pieces, -1.5, 0, -0.1, 'pillar', 1.7, 2.45, rng, 'bottles');
      addTempleBay(pieces, 1.5, 0, -0.1, 'pillar', 1.7, 2.45, rng, 'canister');
    } else if (arch === 'bottleKeystone') {
      addTempleBay(pieces, -1.5, 0, 0, 'glassBottle', 1.12, 2.35, rng, hasGoldAndPortals ? 'gold' : 'canister');
      addTempleBay(pieces, 1.5, 0, 0, 'glassBottle', 1.12, 2.35, rng, hasGoldAndPortals ? 'gold' : 'bottles');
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
    } else if (arch === 'portalVault') {
      addTempleBay(pieces, 0, 0, -0.35, 'glassBottle', 1.15, 3.0, rng, 'gold');
      pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.35, radius: 0.4, height: 0.86 });
      pieces.push({ kind: 'crystalPrism', x: -1.95, y: 0.56, z: 0, radius: 0.34, height: 1.06 });
      pieces.push({ kind: 'crystalPrism', x: 1.95, y: 0.56, z: 0, radius: 0.34, height: 1.06 });
      staticWalls.push({ x: 0, y: 0.78, z: 0.82, w: 2.2, h: 1.5, d: 0.38, rotY: 0 });
      const side = lv % 2 === 0 ? 1 : -1;
      portals.push({ entry: { x: side * 2.35, y: 3.3, z: 1.25 }, exit: { x: 0, y: 3.9, z: -0.35 }, exitDir: { x: 0, y: -1, z: 0 } });
    } else {
      // crystalKarnak
      addTempleBay(pieces, -1.55, 0, -0.3, 'pillar', 1.65, 2.35, rng, 'prism');
      addTempleBay(pieces, 1.55, 0, -0.3, 'pillar', 1.65, 2.35, rng, 'gold');
      pieces.push({ kind: 'pharaohStone', x: 0, y: 0.45, z: 0.65, w: 1.0, h: 0.88, d: 0.74, hp: 3 });
      pieces.push({ kind: 'crystalPrism', x: 0, y: 1.44, z: 0.65, radius: 0.34, height: 1.06 });
    }

    // Dynamic obstacles on challenging clear arenas
    if (seesaws.length === 0 && portals.length === 0 && lv >= 7 && (isHard || lv % 3 === 0)) {
      const spdBoost = Math.min(0.8, Math.log10(lv + 1) * 0.24);
      if (lv % 6 === 0) {
        obstacles.push({ kind: 'shield', y: 1.85, z: 1.78, rangeX: 2.1, speed: 1.55 + spdBoost, w: 1.5, h: 0.94 });
      } else {
        obstacles.push({ kind: 'hammer', pivotX: 0, pivotY: 7.65, z: 1.9, armLength: 5.35, maxAngle: 0.7, speed: 1.4 + spdBoost });
      }
    }
  }

  // Tighter, truly challenging ball budget!
  const targetCount = mode === 'hunt'
    ? pieces.filter((p) => p.kind === 'scarabTarget').length
    : mode === 'protect'
    ? pieces.filter((p) => p.kind !== 'sacredCat').length
    : pieces.length;

  const balls = Math.max(7, Math.min(16, Math.round(targetCount * 0.62) + (mode === 'hunt' ? 5 : isHard ? 2 : 3)));

  return {
    id: lv,
    mode,
    balls,
    tactical: { split: 2 + (isHard ? 1 : 0), ricochet: mode === 'hunt' ? 3 : 2, heavy: hasGoldAndPortals ? 3 : 2 },
    ...ch,
    difficulty: isHard ? 'hard' : lv <= 10 ? 'easy' : 'medium',
    superHard: false,
    tables,
    staticWalls,
    obstacles,
    portals,
    seesaws,
    pieces,
  };
}

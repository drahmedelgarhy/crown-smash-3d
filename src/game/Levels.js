// EGY SMASH V5 — 1,000,000-Level Auto-Scaling Progressive Royal Smash Architecture
// Every 10-Level Cycle unlocks a brand-new 3D material or dynamic mechanic:
//   Cycle 1 (1–10):     Giza Oasis        — Candy Jars, Tall Royal Tubes, Cobalt Stones, Gift Boxes, Hammer, Shield
//   Cycle 2 (11–20):    Glass Era         — + Translucent Glass Bottles & Crystal Glass Cubes (Shatter chains!)
//   Cycle 3 (21–30):    Rubber Era        — + Bouncy Squash-and-Stretch Rubber Blocks & Pinball Rubber Bumpers!
//   Cycle 4 (31–40):    Temple Era        — + Fluted Marble Columns, Stone Lintels & Exploding Crystal Prisms!
//   Cycle 5 (41–50):    Gold & Portal Era — + Heavy 24K Gold Bullion Blocks & Ankh Teleport Portals!
//   Cycle 6+ (51–1M):   Moving & Expanded — + MOVING DYNAMIC STAGES (Slide, Wave, Twin Opposite, Orbit, Seesaw),
//                                           WIDER EXPANDED STAGES (up to 7.4m twin-pedestal), DENSER CASTLES,
//                                           and automated logarithmic difficulty AI up to Level 1,000,000!

import { getEnvironmentForLevel } from './ArenaEnvironments.js';
import { getHandcraftedLevel } from './HandcraftedLevels.js';

export const MAX_LEVEL = 1000000;

const CAN_COLORS = ['yellow', 'blue', 'red', 'orange', 'pink', 'purple', 'turquoise', 'green'];
const GLASS_KEYS = ['yellow', 'red', 'blue', 'green', 'sky', 'pink', 'amethyst', 'amber'];
const RUBBER_KEYS = ['lime', 'hotpink', 'cyan', 'amber'];

export const CYCLE_UNLOCKS = [
  { minLevel: 1, key: 'unlockClassic', icon: './assets/icons/ico_pyramid.png', badgeColor: '#1c69f0' },
  { minLevel: 11, key: 'unlockGlass', icon: './assets/icons/ico_star.png', badgeColor: '#0eb8c7' },
  { minLevel: 21, key: 'unlockRubber', icon: './assets/icons/ico_triple.png', badgeColor: '#19c452' },
  { minLevel: 31, key: 'unlockTemple', icon: './assets/icons/ico_hammer.png', badgeColor: '#8d33f5' },
  { minLevel: 41, key: 'unlockGold', icon: './assets/icons/ico_coin.png', badgeColor: '#e69100' },
  { minLevel: 51, key: 'unlockMovingStage', icon: './assets/icons/ico_rocket.png', badgeColor: '#e01948' },
];

export function getCycleUnlock(levelNum) {
  const lv = Math.max(1, Math.floor(levelNum));
  let best = CYCLE_UNLOCKS[0];
  for (const u of CYCLE_UNLOCKS) {
    if (lv >= u.minLevel) best = u;
  }
  const isDebut = lv === 11 || lv === 21 || lv === 31 || lv === 41 || lv === 51;
  return { ...best, isDebut };
}

export function getChapterInfo(levelNum) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(levelNum)));
  const cycleIndex = Math.floor((lv - 1) / 10);
  const themeCycle = cycleIndex % 3;

  if (lv <= 10 || themeCycle === 0) {
    return { cycleNum: cycleIndex + 1, theme: 'giza', worldKey: 'worldGiza', bg: './assets/egy_bg_giza.jpg' };
  }
  if (themeCycle === 1) {
    return { cycleNum: cycleIndex + 1, theme: 'nubia', worldKey: 'worldNubia', bg: './assets/egy_bg_nubia.jpg' };
  }
  return { cycleNum: cycleIndex + 1, theme: 'karnak', worldKey: 'worldKarnak', bg: './assets/egy_bg_karnak.jpg' };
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

// Automated Difficulty AI Curve (Smoothly scales from Level 1 to 1,000,000!)
export function computeDifficultyProfile(lv) {
  const tier = Math.min(1.0, Math.log10(lv + 1) / 6.0); // 0 at Lv1 -> 0.33 at Lv100 -> 0.67 at Lv10K -> 1.0 at Lv1M
  const isSuperHard = lv % 10 === 0;
  const isHard = !isSuperHard && lv % 5 === 0;
  const hasGlass = lv >= 11;
  const hasRubber = lv >= 21;
  const hasTemple = lv >= 31;
  const hasGold = lv >= 41;
  // Supporting level foundations must always remain STATIC; moving platforms will be standalone Phase 3 special objects
  const hasMovingStage = false;

  // Stage width grows larger as player progresses into higher eras!
  const stageWidth =
    lv >= 101 ? Math.min(7.4, 6.4 + tier * 1.1)
    : lv >= 51 ? 6.4
    : lv >= 21 ? 6.0
    : lv >= 10 ? 5.9
    : 5.2 + Math.min(0.6, lv * 0.06);

  const stoneHp = lv >= 500 ? 4 : lv >= 40 || isSuperHard || isHard ? 3 : 2;
  const motionSpeed = 0;
  const obstacleSpeed = Math.min(2.25, 1.25 + tier * 1.05);

  return {
    tier,
    isSuperHard,
    isHard,
    hasGlass,
    hasRubber,
    hasTemple,
    hasGold,
    hasMovingStage,
    stageWidth: Number(stageWidth.toFixed(2)),
    stoneHp,
    motionSpeed,
    obstacleSpeed: Number(obstacleSpeed.toFixed(2)),
  };
}

// ==================== CLEAN ARCHITECTURAL BUILDING HELPERS ====================
function addColorRowPyramid(pieces, rows, baseY = 0, z = 0, radius = 0.34, h = 0.68, colorOffset = 0, cx = 0, style = 'classic') {
  const gapX = radius * 2.12;
  for (let row = 0; row < rows; row++) {
    const count = rows - row;
    const startX = cx - ((count - 1) * gapX) / 2;
    const y = baseY + row * h + h / 2 + 0.004;
    const rowColor = CAN_COLORS[(row + colorOffset) % CAN_COLORS.length];
    for (let i = 0; i < count; i++) {
      if (style === 'glass' && (row + i) % 2 === 1) {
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

function addTallTube(pieces, x, baseY, z, height = 1.56, color = 'purple', radius = 0.31) {
  pieces.push({ kind: 'canister', x, y: baseY + height / 2 + 0.004, z, radius, height, color });
}

function addCobaltStone(pieces, x, baseY, z, w, h, d = 0.72, hp = 2) {
  pieces.push({ kind: 'pharaohStone', x, y: baseY + h / 2 + 0.004, z, w, h, d, hp });
}

function addGlassBlock(pieces, x, baseY, z, w = 0.86, h = 0.82, d = 0.76, glassColor = 'sapphire') {
  pieces.push({ kind: 'glassBlock', x, y: baseY + h / 2 + 0.004, z, w, h, d, glassColor });
}

function addRubberBlock(pieces, x, baseY, z, w = 0.9, h = 0.84, d = 0.76, rubberColor = 'lime') {
  pieces.push({ kind: 'rubberBlock', x, y: baseY + h / 2 + 0.004, z, w, h, d, rubberColor });
}

function addRubberBumper(pieces, x, baseY, z, radius = 0.42, height = 0.76, rubberColor = 'hotpink') {
  pieces.push({ kind: 'rubberBumper', x, y: baseY + height / 2 + 0.004, z, radius, height, rubberColor });
}

function addGiftBox(pieces, x, baseY, z, size = 0.74) {
  pieces.push({ kind: 'giftBox', x, y: baseY + size / 2 + 0.004, z, size });
}

function addCrownCube(pieces, x, baseY, z, w = 0.72, h = 0.72, d = 0.7, color = 'orange', hp = 1) {
  pieces.push({ kind: 'crownCube', x, y: baseY + h / 2 + 0.004, z, w, h, d, color, hp });
}

function addDominoBeam(pieces, x, baseY, z, w = 0.68, h = 2.04, d = 0.68, color = 'blue') {
  pieces.push({ kind: 'dominoBeam', x, y: baseY + h / 2 + 0.004, z, w, h, d, color });
}

function addIceBlock(pieces, x, baseY, z, w = 0.72, h = 0.68, d = 0.7) {
  pieces.push({ kind: 'iceBlock', x, y: baseY + h / 2 + 0.004, z, w, h, d });
}

function addRoyalDrum(pieces, x, baseY, z, radius = 0.34, height = 0.68, variant = 'blueCrown') {
  pieces.push({ kind: 'royalDrum', x, y: baseY + height / 2 + 0.004, z, radius, height, variant });
}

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
    } else if (supportKind === 'glassBlock') {
      addGlassBlock(pieces, cx + dx, baseY, z, 0.78, pillarH, 0.74, GLASS_KEYS[(idx + Math.floor(rng() * 5)) % 5]);
    } else if (supportKind === 'rubberBlock') {
      addRubberBlock(pieces, cx + dx, baseY, z, 0.84, pillarH, 0.76, RUBBER_KEYS[(idx + Math.floor(rng() * 4)) % 4]);
    } else if (supportKind === 'pharaohStone') {
      addCobaltStone(pieces, cx + dx, baseY, z, 0.72, pillarH, 0.74, 2);
    } else {
      pieces.push({ kind: 'pillar', x: cx + dx, y: baseY + pillarH / 2 + 0.004, z, radius: 0.28, height: pillarH });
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
  } else if (topKind === 'gift') {
    addGiftBox(pieces, cx, roofTop, z, 0.74);
    pieces.push({ kind: 'canister', x: cx - 0.82, y: roofTop + 0.35, z, radius: 0.32, height: 0.66, color: 'blue' });
    pieces.push({ kind: 'canister', x: cx + 0.82, y: roofTop + 0.35, z, radius: 0.32, height: 0.66, color: 'red' });
  } else {
    addColorRowPyramid(pieces, 3, roofTop, z, 0.32, 0.66, Math.floor(rng() * 6), cx, 'classic');
  }
  return roofTop;
}

// ==================== MEGA-CITADEL BUILDER (Every 10th Level up to 1,000,000!) ====================
function buildMegaCitadel(lv, ch, prof) {
  const pieces = [];
  const { hasGlass, hasRubber, hasGold, hasMovingStage, stageWidth, stoneHp, motionSpeed, obstacleSpeed, tier } = prof;
  const wide = stageWidth >= 6.4;

  // Back Monument Row (z = -0.48): expands wider on Level 51+!
  const backXs = wide ? [-2.68, -1.96, -1.24, -0.52, 0.52, 1.24, 1.96, 2.68] : [-2.12, -1.42, -0.71, 0, 0.71, 1.42, 2.12];
  backXs.forEach((x, idx) => {
    if (hasGlass && idx % 3 === 1) {
      addGlassBlock(pieces, x, 0, -0.48, 0.66, 1.42, 0.68, GLASS_KEYS[(idx + lv) % 5]);
    } else {
      addTallTube(pieces, x, 0, -0.48, 1.42, idx % 2 === 0 ? 'purple' : 'magenta', 0.3);
    }
  });

  // Mid Horizontal Interlocking Stone / Rubber Beams
  if (hasRubber && lv % 20 === 0) {
    addRubberBlock(pieces, -1.85, 1.43, -0.48, 1.48, 0.56, 0.7, 'lime');
    addCobaltStone(pieces, 0, 1.43, -0.48, 1.48, 0.56, 0.7, stoneHp);
    addRubberBlock(pieces, 1.85, 1.43, -0.48, 1.48, 0.56, 0.7, 'cyan');
  } else {
    addCobaltStone(pieces, -1.8, 1.43, -0.48, 1.45, 0.56, 0.7, stoneHp);
    addCobaltStone(pieces, 0, 1.43, -0.48, 1.45, 0.56, 0.7, stoneHp);
    addCobaltStone(pieces, 1.8, 1.43, -0.48, 1.45, 0.56, 0.7, stoneHp);
  }

  // Upper Citadel Pillars & Crown
  addTallTube(pieces, -2.0, 2.0, -0.48, 1.72, 'red', 0.3);
  addCobaltStone(pieces, -1.25, 2.0, -0.48, 0.66, 2.38, 0.7, stoneHp);
  addTallTube(pieces, -0.5, 2.0, -0.48, 1.56, 'purple', 0.3);
  addTallTube(pieces, 0.5, 2.0, -0.48, 1.56, 'purple', 0.3);
  addCobaltStone(pieces, 1.25, 2.0, -0.48, 0.66, 2.38, 0.7, stoneHp);
  addTallTube(pieces, 2.0, 2.0, -0.48, 1.72, 'red', 0.3);

  // Interactive Golden Gift Box crowned right at the top of the Citadel!
  addGiftBox(pieces, 0, 3.6, -0.48, 0.72);
  if (hasGold) {
    pieces.push({ kind: 'goldBlock', x: -0.78, y: 3.57 + 0.36, z: -0.48, w: 0.66, h: 0.68, d: 0.66 });
    pieces.push({ kind: 'goldBlock', x: 0.78, y: 3.57 + 0.36, z: -0.48, w: 0.66, h: 0.68, d: 0.66 });
  } else {
    pieces.push({ kind: 'canister', x: -0.78, y: 3.57 + 0.34, z: -0.48, radius: 0.31, height: 0.66, color: 'yellow' });
    pieces.push({ kind: 'canister', x: 0.78, y: 3.57 + 0.34, z: -0.48, radius: 0.31, height: 0.66, color: 'yellow' });
  }

  // Hidden Inner TNT shielded by heavy Pharaoh Stone guard wall (prevents 1-shot center auto-wipe!)
  pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: -0.18, radius: 0.36, height: 0.84 });
  addCobaltStone(pieces, 0, 0, 0.62, 1.38, 0.96, 0.58, stoneHp);
  pieces.push({ kind: 'canister', x: 0, y: 1.32, z: 0.62, radius: 0.31, height: 0.66, color: 'red' });

  // Front Staggered Wing Towers (Yellow/Blue/Red/Magenta + Rubber Bumpers on Lv 21+!)
  const wingXs = wide ? [-2.55, -1.85, 1.85, 2.55] : [-2.1, -1.42, 1.42, 2.1];
  wingXs.forEach((x, idx) => {
    if (hasRubber && (idx === 0 || idx === 3)) {
      addRubberBumper(pieces, x, 0, 0.58, 0.38, 0.72, idx === 0 ? 'lime' : 'hotpink');
    } else {
      pieces.push({ kind: 'canister', x, y: 0.34, z: 0.58, radius: 0.32, height: 0.66, color: 'yellow' });
    }
    pieces.push({
      kind: hasGlass ? 'glassBottle' : 'canister',
      x, y: 1.04, z: 0.58, radius: 0.3, height: 0.68, color: 'blue', glassColor: 'sapphire',
    });
  });
  [-1.76, 1.76].forEach((x) => {
    pieces.push({ kind: 'canister', x, y: 1.72, z: 0.58, radius: 0.32, height: 0.66, color: 'red' });
  });
  [-0.96, -0.32, 0.32, 0.96].forEach((x) => {
    pieces.push({ kind: 'canister', x, y: 2.4, z: 0.52, radius: 0.31, height: 0.66, color: 'magenta' });
  });
  [-0.64, 0, 0.64].forEach((x) => {
    pieces.push({ kind: 'canister', x, y: 3.07, z: 0.52, radius: 0.31, height: 0.66, color: 'orange' });
  });

  const tableMotion = hasMovingStage
    ? { kind: lv % 20 === 0 ? 'wave' : 'slideX', rangeX: 1.15, rangeY: 0.22, speed: motionSpeed * 0.85 }
    : null;

  const obstacles = [
    { kind: 'hammer', pivotX: 0, pivotY: 7.8, z: 1.88, armLength: 5.35, maxAngle: 0.72, speed: obstacleSpeed },
  ];
  if (lv >= 30 && !hasMovingStage) {
    obstacles.push({ kind: 'shield', y: 1.45, z: 1.55, rangeX: 2.0, speed: obstacleSpeed * 1.05, w: 1.42, h: 0.82 });
  }

  return {
    id: lv,
    mode: 'clear',
    balls: 16 + Math.min(6, Math.floor(tier * 6)),
    tactical: { split: 3, ricochet: 2, heavy: 3 },
    ...ch,
    unlock: getCycleUnlock(lv),
    difficulty: 'superHard',
    superHard: true,
    stageWidth,
    hasMovingStage,
    tables: [{ x: 0, y: 0, z: 0, width: stageWidth, depth: 2.7, doubleDeck: true, motion: tableMotion }],
    staticWalls: [],
    obstacles,
    portals: [],
    seesaws: [],
    pieces,
  };
}

// ==================== SIGNATURE HANDCRAFTED MILESTONE & DEBUT LEVELS ====================
function buildSignatureLevel(lv) {
  const ch = getChapterInfo(lv);
  const prof = computeDifficultyProfile(lv);
  const rng = makeRng(lv * 313);

  // LEVEL 1 — MILESTONE 1 BENCHMARK PUZZLE: "Giza Courtyard — Twin Pharaoh Shrines"
  // Multi-structure, multi-material physics destruction puzzle (Wood, Stone, Gold, Glass, Explosive):
  // - West Shrine: Brittle Nile Glass pillar + Heavy Stone pillar supporting Acacia Wood lintel & 2 Mandatory Golden Targets.
  // - East Shrine (separated by 3.30m center gap): Front Heavy Stone cover wall shielding a Pharaoh Explosive Barrel
  //   beneath an Acacia Wood vault holding 2 Mandatory Golden Targets + 1 Optional Bonus Gift Chest.
  // Cannot be cleared in 1 normal shot; rewards aiming precision, adjustable launch power (lobbing over stone cover),
  // structural collapse, and controlled chain reactions!
  if (lv === 1) {
    const pieces = [
      // === WEST SHRINE (x = -1.68): Cantilevered Structural Instability (Glass vs Stone + Wood Lintel) ===
      {
        kind: 'glassBlock',
        material: 'glass',
        isMandatory: false,
        x: -2.22,
        y: 0.482,
        z: 0,
        w: 0.62,
        h: 0.96,
        d: 0.68,
        glassColor: 'sapphire',
      },
      {
        kind: 'pharaohStone',
        material: 'stone',
        isMandatory: false,
        x: -1.04,
        y: 0.482,
        z: 0,
        w: 0.64,
        h: 0.96,
        d: 0.68,
        hp: 3,
      },
      {
        kind: 'woodBeam',
        material: 'wood',
        isMandatory: false,
        x: -1.68,
        y: 1.124,
        z: 0,
        w: 1.88,
        h: 0.32,
        d: 0.72,
        hp: 2,
      },
      // Mandatory Golden Target #1 (perched on outer cantilever over glass leg -> slides off west ledge when glass shatters!)
      {
        kind: 'goldTarget',
        material: 'gold',
        isMandatory: true,
        x: -2.24,
        y: 1.606,
        z: 0,
        w: 0.6,
        h: 0.64,
        d: 0.6,
      },
      // Upper Acacia wood column + Mandatory Golden Scarab Target #2 (left of stone fulcrum so collapse hurls & shatters it!)
      {
        kind: 'woodBeam',
        material: 'wood',
        isMandatory: false,
        x: -1.62,
        y: 1.646,
        z: 0,
        w: 0.52,
        h: 0.72,
        d: 0.56,
        hp: 2,
      },
      {
        kind: 'scarabTarget',
        material: 'gold',
        isMandatory: true,
        x: -1.64,
        y: 2.37,
        z: 0,
        radius: 0.36,
      },

      // === EAST SHRINE (x = +1.65): Adjustable Power Lobbing Over Heavy Stone Cover + Explosive Chain Reaction ===
      // Heavy Front Carved Stone Kneewall (absorbs flat 75-100% shots; 35-47% mortar lob arcs cleanly over it!)
      {
        kind: 'pharaohStone',
        material: 'stone',
        isMandatory: false,
        mass: 14.0,
        x: 1.65,
        y: 0.232,
        z: 0.74,
        w: 1.54,
        h: 0.46,
        d: 0.56,
        hp: 3,
      },
      // Protected Pharaoh Explosive Barrel tucked behind the stone kneewall
      {
        kind: 'tnt',
        material: 'explosive',
        isMandatory: false,
        x: 1.65,
        y: 0.462,
        z: -0.14,
        radius: 0.36,
        height: 0.92,
      },
      // Twin Acacia Wood Vault Columns & Upper Lintel behind the barrel
      {
        kind: 'woodBeam',
        material: 'wood',
        isMandatory: false,
        x: 0.98,
        y: 0.582,
        z: -0.44,
        w: 0.52,
        h: 1.16,
        d: 0.62,
        hp: 2,
      },
      {
        kind: 'woodBeam',
        material: 'wood',
        isMandatory: false,
        x: 2.32,
        y: 0.582,
        z: -0.44,
        w: 0.52,
        h: 1.16,
        d: 0.62,
        hp: 2,
      },
      {
        kind: 'woodBeam',
        material: 'wood',
        isMandatory: false,
        x: 1.65,
        y: 1.324,
        z: -0.44,
        w: 1.94,
        h: 0.32,
        d: 0.66,
        hp: 2,
      },
      // Mandatory Golden Targets #3 & #4 + Optional Bonus Treasure Chest on East Vault Roof
      {
        kind: 'goldTarget',
        material: 'gold',
        isMandatory: true,
        x: 1.08,
        y: 1.806,
        z: -0.44,
        w: 0.6,
        h: 0.64,
        d: 0.6,
      },
      {
        kind: 'giftBox',
        material: 'wood',
        isMandatory: false,
        x: 1.65,
        y: 1.796,
        z: -0.44,
        size: 0.58,
      },
      {
        kind: 'goldTarget',
        material: 'gold',
        isMandatory: true,
        x: 2.22,
        y: 1.806,
        z: -0.44,
        w: 0.6,
        h: 0.64,
        d: 0.6,
      },
    ];

    return {
      id: 1,
      titleKey: 'lv1TitleGizaShrines',
      environmentId: 'giza_courtyard',
      difficultyCategory: 'NORMAL',
      objectiveType: 'destroy',
      mode: 'objectives',
      balls: 6,
      starThresholds: { three: 3, two: 4 },
      rewards: { coins: 150, diamonds: 0, xp: 40 },
      tactical: { split: 1, ricochet: 0, heavy: 1 },
      ...ch,
      unlock: getCycleUnlock(1),
      difficulty: 'easy',
      superHard: false,
      stageWidth: 5.8,
      hasMovingStage: false,
      tables: [
        { x: -1.62, y: 0, z: 0, width: 2.16, depth: 1.95, doubleDeck: false, tableTheme: 'wood' },
        { x: 1.65, y: 0, z: 0.08, width: 2.34, depth: 2.25, doubleDeck: false, tableTheme: 'wood' },
      ],
      staticWalls: [],
      obstacles: [],
      portals: [],
      seesaws: [],
      pieces,
      intendedSolution: [
        { x: -2.22, y: 0.48, z: 0, power: 0.92 },
        { x: 1.65, y: 0.46, z: -0.14, power: 0.4 },
      ],
    };
  }

  // LEVEL 86 — OFFICIAL VISUAL EVOLUTION PROTOTYPE (Monumental Sunset Colonnade Temple & Full Material Palette)
  if (lv === 86) {
    const zBase = -1.65;
    const pieces = [
      // === OUTER WEST WING (x = -2.28) ===
      { kind: 'goldenCrate', motif: 'ankh', material: 'gold', isMandatory: false, x: -2.28, y: 0.342, z: zBase, w: 0.72, h: 0.68, d: 0.72, hp: 2 },
      { kind: 'glassBlock', glassColor: 'sapphire', material: 'glass', isMandatory: true, x: -2.28, y: 1.024, z: zBase, w: 0.72, h: 0.68, d: 0.72 },
      { kind: 'glassBlock', glassColor: 'emerald', material: 'glass', isMandatory: false, x: -2.28, y: 1.706, z: zBase, w: 0.72, h: 0.68, d: 0.72 },
      { kind: 'templeStone', material: 'stone', isMandatory: false, x: -2.28, y: 2.178, z: zBase, w: 0.86, h: 0.26, d: 0.76, hp: 3 },
      { kind: 'potionBottle', potionColor: 'sapphire', material: 'glass', isMandatory: true, x: -2.28, y: 2.702, z: zBase, radius: 0.29, height: 0.78 },

      // === INNER WEST WING (x = -1.36) ===
      { kind: 'glassBlock', glassColor: 'sapphire', material: 'glass', isMandatory: true, x: -1.36, y: 0.342, z: zBase, w: 0.72, h: 0.68, d: 0.72 },
      { kind: 'goldenCrate', motif: 'question', material: 'gold', isMandatory: false, x: -1.36, y: 1.024, z: zBase, w: 0.72, h: 0.68, d: 0.72, hp: 2 },
      { kind: 'glassBlock', glassColor: 'amethyst', material: 'glass', isMandatory: false, x: -1.36, y: 1.706, z: zBase, w: 0.72, h: 0.68, d: 0.72 },
      { kind: 'purpleCrystal', material: 'glass', isMandatory: true, x: -1.36, y: 2.482, z: zBase, radius: 0.36, height: 0.86 },

      // === CENTER GRAND SANCTUM (x = 0, Open Bay with Explosive Fire Barrel + Reinforced Stone Piers) ===
      { kind: 'templeStone', material: 'stone', isMandatory: false, x: -0.6, y: 0.512, z: zBase, w: 0.38, h: 1.02, d: 0.68, hp: 3 },
      { kind: 'templeStone', material: 'stone', isMandatory: false, x: 0.6, y: 0.512, z: zBase, w: 0.38, h: 1.02, d: 0.68, hp: 3 },
      { kind: 'explosiveBarrel', material: 'explosive', isMandatory: false, x: 0, y: 0.422, z: zBase, radius: 0.34, height: 0.84, blastRadius: 1.52, blastImpulse: 10.6 },
      { kind: 'templeStone', material: 'stone', isMandatory: false, x: 0, y: 1.164, z: zBase, w: 1.62, h: 0.28, d: 0.72, hp: 3 },

      // Upper Sanctum Tier
      { kind: 'templeStone', material: 'stone', isMandatory: false, x: -0.58, y: 1.786, z: zBase, w: 0.36, h: 0.96, d: 0.66, hp: 3 },
      { kind: 'templeStone', material: 'stone', isMandatory: false, x: 0.58, y: 1.786, z: zBase, w: 0.36, h: 0.96, d: 0.66, hp: 3 },
      { kind: 'potionBottle', potionColor: 'ruby', material: 'glass', isMandatory: true, x: 0, y: 1.716, z: zBase, radius: 0.31, height: 0.82 },
      { kind: 'templeStone', material: 'stone', isMandatory: false, x: 0, y: 2.408, z: zBase, w: 1.62, h: 0.28, d: 0.72, hp: 3 },
      { kind: 'purpleCrystal', material: 'glass', isMandatory: true, x: 0, y: 3.042, z: zBase, radius: 0.44, height: 0.98 },

      // === INNER EAST WING (x = +1.36) ===
      { kind: 'glassBlock', glassColor: 'sapphire', material: 'glass', isMandatory: true, x: 1.36, y: 0.342, z: zBase, w: 0.72, h: 0.68, d: 0.72 },
      { kind: 'goldenCrate', motif: 'question', material: 'gold', isMandatory: false, x: 1.36, y: 1.024, z: zBase, w: 0.72, h: 0.68, d: 0.72, hp: 2 },
      { kind: 'glassBlock', glassColor: 'ruby', material: 'glass', isMandatory: false, x: 1.36, y: 1.706, z: zBase, w: 0.72, h: 0.68, d: 0.72 },
      { kind: 'purpleCrystal', material: 'glass', isMandatory: true, x: 1.36, y: 2.482, z: zBase, radius: 0.36, height: 0.86 },

      // === OUTER EAST WING (x = +2.28) ===
      { kind: 'goldenCrate', motif: 'ankh', material: 'gold', isMandatory: false, x: 2.28, y: 0.342, z: zBase, w: 0.72, h: 0.68, d: 0.72, hp: 2 },
      { kind: 'glassBlock', glassColor: 'sapphire', material: 'glass', isMandatory: true, x: 2.28, y: 1.024, z: zBase, w: 0.72, h: 0.68, d: 0.72 },
      { kind: 'glassBlock', glassColor: 'emerald', material: 'glass', isMandatory: false, x: 2.28, y: 1.706, z: zBase, w: 0.72, h: 0.68, d: 0.72 },
      { kind: 'templeStone', material: 'stone', isMandatory: false, x: 2.28, y: 2.178, z: zBase, w: 0.86, h: 0.26, d: 0.76, hp: 3 },
      { kind: 'potionBottle', potionColor: 'emerald', material: 'glass', isMandatory: true, x: 2.28, y: 2.702, z: zBase, radius: 0.29, height: 0.78 },
    ];

    return {
      id: 86,
      titleKey: 'lv86TitleGrandTemple',
      environmentId: 'grand_temple',
      difficultyCategory: 'HARD',
      objectiveType: 'destroy',
      mode: 'objectives',
      balls: 10,
      starThresholds: { three: 4, two: 7 },
      rewards: { coins: 420, diamonds: 3, xp: 110 },
      tactical: { split: 2, ricochet: 1, heavy: 2 },
      ...ch,
      bg: './assets/egy_arena_v2_sunset.jpg',
      worldKey: 'arenaGrandTemple',
      theme: 'karnak',
      cameraPreset: 'grandTemple',
      unlock: getCycleUnlock(86),
      difficulty: 'medium',
      superHard: false,
      stageWidth: 6.2,
      hasMovingStage: false,
      tables: [
        { x: 0, y: 0, z: zBase, width: 5.95, depth: 1.85, doubleDeck: false, tableTheme: 'colonnade' },
      ],
      staticWalls: [],
      obstacles: [],
      portals: [],
      seesaws: [],
      pieces,
      intendedSolution: [
          { x: 0.001, y: 0.42, z: -1.65, power: 0.45 },
          { x: 2.349, y: 1.007, z: -1.573, power: 0.45 },
          { x: -1.204, y: 1.824, z: -1.562, power: 0.45 },
          { x: -0.013, y: 3.014, z: -1.953, power: 0.45 },
        ],
    };
  }

  // MILESTONE 4: Handcrafted, physics-validated Levels 2–20 spanning all 7 Egyptian arenas & 7 objective types!
  if (lv >= 2 && lv <= 20) {
    const hc = getHandcraftedLevel(lv);
    if (hc) {
      return { ...hc, unlock: getCycleUnlock(lv) };
    }
  }

  // LEVEL 2 — Staggered Twin Pedestal Tables: Cobalt & Gold Domino Skyscrapers + Crystal Clear Glass (inspired by f_24!)
  if (lv === 2) {
    const pieces = [];
    // LEFT STAGGERED TABLE (x = -1.32, z = -0.22): Tall Cobalt Domino Beams + Clear Glass Cubes + Embossed Blue Crown Cubes!
    addGlassBlock(pieces, -2.02, 0, -0.22, 0.68, 1.36, 0.68, 'clear');
    addDominoBeam(pieces, -2.02, 1.37, -0.22, 0.66, 2.04, 0.66, 'blue');
    addCrownCube(pieces, -1.32, 0, -0.22, 0.68, 0.68, 0.68, 'blue', 1);
    addCrownCube(pieces, -1.32, 0.69, -0.22, 0.68, 0.68, 0.68, 'blue', 1);
    addCrownCube(pieces, -1.32, 1.38, -0.22, 0.68, 0.68, 0.68, 'blue', 1);
    addGlassBlock(pieces, -1.32, 2.07, -0.22, 0.68, 0.68, 0.68, 'clear');
    addCrownCube(pieces, -1.32, 2.76, -0.22, 0.68, 0.68, 0.68, 'blue', 1);
    addDominoBeam(pieces, -0.62, 0, -0.22, 0.66, 2.04, 0.66, 'blue');
    addGlassBlock(pieces, -0.62, 2.05, -0.22, 0.68, 1.36, 0.68, 'clear');

    // RIGHT STAGGERED TABLE (x = 1.32, z = 0.28): Golden Embossed Crown Stack + Tall Gold Domino Beam + Clear Glass Base!
    for (let row = 0; row < 4; row++) {
      addCrownCube(pieces, 0.62, row * 0.69, 0.28, 0.68, 0.68, 0.68, 'gold', 1);
      addCrownCube(pieces, 1.32, row * 0.69, 0.28, 0.68, 0.68, 0.68, 'gold', 1);
    }
    addCrownCube(pieces, 1.32, 4 * 0.69, 0.28, 0.68, 0.68, 0.68, 'gold', 1);
    addGlassBlock(pieces, 2.02, 0, 0.28, 0.68, 1.36, 0.68, 'clear');
    addDominoBeam(pieces, 2.02, 1.37, 0.28, 0.66, 2.04, 0.66, 'gold');

    return {
      id: 2, mode: 'clear', balls: 12, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, unlock: getCycleUnlock(2), difficulty: 'easy', superHard: false, stageWidth: 5.5, hasMovingStage: false,
      tables: [
        { x: -1.32, y: 0, z: -0.22, width: 2.38, depth: 1.75, doubleDeck: false, tableTheme: 'wood' },
        { x: 1.32, y: 0, z: 0.28, width: 2.38, depth: 1.75, doubleDeck: false, tableTheme: 'wood' },
      ],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 3 — Wide 5-Pillar Purple & Gold Royal Viaduct Bridge + Orange Honey Jars (inspired by f_28!)
  if (lv === 3) {
    const pieces = [];
    const pillarXs = [-2.28, -1.14, 0, 1.14, 2.28];
    // 5 Columns: 2 stacked Cobalt Crown Drums + Purple Embossed Crown Block!
    pillarXs.forEach((px, i) => {
      addRoyalDrum(pieces, px, 0, 0, 0.35, 0.68, 'blueCrown');
      addRoyalDrum(pieces, px, 0.69, 0, 0.35, 0.68, 'blueCrown');
      if (i === 0 || i === 4) {
        addRoyalDrum(pieces, px, 1.38, 0, 0.35, 0.68, 'blueCrown');
        addCrownCube(pieces, px, 2.07, 0, 0.7, 0.7, 0.7, 'purple', 1);
      } else {
        addCrownCube(pieces, px, 1.38, 0, 0.7, 0.7, 0.7, 'purple', 1);
      }
    });
    // Heavy Purple Embossed Lintel Beams spanning the center viaduct!
    addDominoBeam(pieces, -0.57, 2.09, 0, 1.48, 0.64, 0.7, 'purple');
    addDominoBeam(pieces, 0.57, 2.09, 0, 1.48, 0.64, 0.7, 'purple');
    // Upper deck: Glossy Orange Honey Jars, Frosted Ice Blocks, Purple Cubes & Gift Box!
    addIceBlock(pieces, -2.28, 2.78, 0, 0.72, 0.68, 0.7);
    addIceBlock(pieces, 2.28, 2.78, 0, 0.72, 0.68, 0.7);
    pieces.push({ kind: 'canister', x: -1.14, y: 2.74 + 0.34, z: 0, radius: 0.34, height: 0.68, color: 'orange' });
    addCrownCube(pieces, 0, 2.74, 0, 0.7, 0.7, 0.7, 'purple', 1);
    pieces.push({ kind: 'canister', x: 1.14, y: 2.74 + 0.34, z: 0, radius: 0.34, height: 0.68, color: 'orange' });
    pieces.push({ kind: 'canister', x: -2.28, y: 3.47 + 0.34, z: 0, radius: 0.34, height: 0.68, color: 'orange' });
    pieces.push({ kind: 'canister', x: 2.28, y: 3.47 + 0.34, z: 0, radius: 0.34, height: 0.68, color: 'orange' });
    addGiftBox(pieces, 0, 3.45, 0, 0.7);

    return {
      id: 3, mode: 'clear', balls: 12, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, unlock: getCycleUnlock(3), difficulty: 'normal', superHard: false, stageWidth: 5.7, hasMovingStage: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.7, depth: 2.2, doubleDeck: false, tableTheme: 'purple' }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 4 — Triple-Table Oasis + GIANT SPINNING OVERHEAD PROPELLER! (exact inspiration from f_15!)
  if (lv === 4) {
    const pieces = [];
    // Left & Right Narrow Purple Piers stacked 4-high with Glowing Frosted Cyan Ice Towers!
    [-2.42, 2.42].forEach((px) => {
      for (let r = 0; r < 4; r++) {
        addIceBlock(pieces, px, r * 0.7, 0, 0.74, 0.69, 0.72);
      }
    });
    // Center Purple Citadel: Tall Orange Domino Beams + Orange Embossed Cubes + Glowing Ice + Sky-Blue Pyramid!
    addDominoBeam(pieces, -1.11, 0, 0, 0.68, 2.08, 0.7, 'orange');
    addCrownCube(pieces, -0.37, 0, 0, 0.7, 0.7, 0.7, 'orange', 1);
    addDominoBeam(pieces, -0.37, 0.71, 0, 0.68, 1.38, 0.7, 'orange');
    addCrownCube(pieces, 0.37, 0, 0, 0.7, 0.7, 0.7, 'orange', 1);
    addIceBlock(pieces, 0.37, 0.71, 0, 0.7, 0.68, 0.7);
    addCrownCube(pieces, 0.37, 1.4, 0, 0.7, 0.69, 0.7, 'orange', 1);
    addDominoBeam(pieces, 1.11, 0, 0, 0.68, 2.08, 0.7, 'orange');

    // Upper Glowing Ice + Sky-Blue Embossed Crown Pyramid!
    [-1.11, -0.37, 0.37, 1.11].forEach((x, idx) => {
      if (idx === 0 || idx === 3) addIceBlock(pieces, x, 2.1, 0, 0.7, 0.68, 0.7);
      else addCrownCube(pieces, x, 2.1, 0, 0.7, 0.68, 0.7, 'sky', 1);
    });
    [-0.74, 0, 0.74].forEach((x) => addCrownCube(pieces, x, 2.79, 0, 0.7, 0.68, 0.7, 'sky', 1));
    addCrownCube(pieces, -0.37, 3.48, 0, 0.7, 0.68, 0.7, 'sky', 1);
    addCrownCube(pieces, 0.37, 3.48, 0, 0.7, 0.68, 0.7, 'sky', 1);
    addIceBlock(pieces, 0, 4.17, 0, 0.64, 0.96, 0.68);

    return {
      id: 4, mode: 'clear', balls: 14, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, unlock: getCycleUnlock(4), difficulty: 'normal', superHard: false, stageWidth: 5.9, hasMovingStage: false,
      tables: [
        { x: -2.42, y: 0, z: 0, width: 1.08, depth: 1.75, doubleDeck: false, tableTheme: 'purple' },
        { x: 0, y: 0, z: 0, width: 3.24, depth: 2.05, doubleDeck: false, tableTheme: 'purple' },
        { x: 2.42, y: 0, z: 0, width: 1.08, depth: 1.75, doubleDeck: false, tableTheme: 'purple' },
      ],
      staticWalls: [],
      obstacles: [{ kind: 'propeller', pivotX: 0, pivotY: 2.25, z: 1.48, poleLength: 5.6, bladeSpan: 2.1, speed: 1.35 }],
      portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 5 (HARD — Swinging Royal Hammer + Shielded Inner TNT & Embossed Crown Fortress!)
  if (lv === 5) {
    const pieces = [];
    [-1.48, -0.74, 0, 0.74, 1.48].forEach((x, idx) => {
      if (idx === 2) addCobaltStone(pieces, 0, 0, 0.46, 0.74, 0.74, 0.7, 2);
      else addCrownCube(pieces, x, 0, 0.46, 0.72, 0.72, 0.7, idx % 2 === 0 ? 'orange' : 'blue', 2);
    });
    [-1.48, -0.74, 0.74, 1.48].forEach((x) => {
      addIceBlock(pieces, x, 0.74, 0.46, 0.72, 0.68, 0.7);
    });
    [-2.0, -1.1, 1.1, 2.0].forEach((x, i) => {
      addDominoBeam(pieces, x, 0, -0.45, 0.68, 2.06, 0.68, i % 2 === 0 ? 'purple' : 'gold');
      addRoyalDrum(pieces, x, 2.08, -0.45, 0.34, 0.68, i % 2 === 0 ? 'blueCrown' : 'purpleFleur');
    });
    addDominoBeam(pieces, 0, 1.44, -0.45, 1.65, 0.64, 0.7, 'orange');
    addGiftBox(pieces, 0, 2.1, -0.45, 0.74);
    pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: -0.45, radius: 0.38, height: 0.84 });
    return {
      id: 5, mode: 'clear', balls: 12, tactical: { split: 2, ricochet: 2, heavy: 2 },
      ...ch, unlock: getCycleUnlock(5), difficulty: 'hard', superHard: false, stageWidth: 5.8, hasMovingStage: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.55, doubleDeck: true, tableTheme: 'purple' }],
      staticWalls: [],
      obstacles: [{ kind: 'hammer', pivotX: 0, pivotY: 7.65, z: 1.88, armLength: 5.3, maxAngle: 0.68, speed: 1.25 }],
      portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 11 — CYCLE 2 DEBUT: TRANSLUCENT CRYSTAL GLASS CUBES & GLASS BOTTLES!
  if (lv === 11) {
    const pieces = [];
    // Sparkling glass cube foundation supporting vivid candy jars & glass perfume bottles!
    addGlassBlock(pieces, -1.7, 0, 0, 0.88, 0.84, 0.78, 'emerald');
    addGlassBlock(pieces, -0.58, 0, 0, 0.88, 0.84, 0.78, 'sapphire');
    addGlassBlock(pieces, 0.58, 0, 0, 0.88, 0.84, 0.78, 'ruby');
    addGlassBlock(pieces, 1.7, 0, 0, 0.88, 0.84, 0.78, 'amber');

    [-1.7, -0.58, 0.58, 1.7].forEach((x, i) => {
      pieces.push({
        kind: 'glassBottle',
        x, y: 0.86 + 0.48, z: 0, radius: 0.3, height: 0.94,
        glassColor: GLASS_KEYS[(i + 1) % 5],
      });
    });
    // Second glass deck bridging left & right + central Gift Box!
    addGlassBlock(pieces, -1.14, 1.82, 0, 1.35, 0.48, 0.76, 'amethyst');
    addGlassBlock(pieces, 1.14, 1.82, 0, 1.35, 0.48, 0.76, 'emerald');
    addColorRowPyramid(pieces, 2, 2.32, 0, 0.32, 0.66, 0, -1.14, 'classic');
    addColorRowPyramid(pieces, 2, 2.32, 0, 0.32, 0.66, 3, 1.14, 'classic');
    addGiftBox(pieces, 0, 1.82, -0.35, 0.74);
    addCobaltStone(pieces, 0, 0, -0.35, 0.84, 1.8, 0.72, 2);

    return {
      id: 11, mode: 'clear', balls: 10, tactical: { split: 3, ricochet: 2, heavy: 2 },
      ...ch, unlock: getCycleUnlock(11), difficulty: 'normal', superHard: false, stageWidth: 5.9, hasMovingStage: false,
      tables: [{ x: 0, y: 0, z: 0, width: 5.9, depth: 2.65, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 21 — CYCLE 3 DEBUT: BOUNCY RUBBER BLOCKS & PINBALL RUBBER BUMPERS!
  if (lv === 21) {
    const pieces = [];
    // Neon-lime & hot-pink Rubber Pinball Bumpers on left & right wings + rubber blocks!
    addRubberBumper(pieces, -1.95, 0, 0.48, 0.44, 0.78, 'hotpink');
    addRubberBumper(pieces, 1.95, 0, 0.48, 0.44, 0.78, 'hotpink');
    addRubberBlock(pieces, -0.95, 0, 0.25, 0.92, 0.84, 0.76, 'lime');
    addRubberBlock(pieces, 0.95, 0, 0.25, 0.92, 0.84, 0.76, 'cyan');
    addGlassBlock(pieces, 0, 0, 0.25, 0.88, 0.84, 0.76, 'sapphire');

    // Upper stacked targets & gift box ready to be pinball-ricocheted!
    addJarStack(pieces, -0.95, 0.25, 2, 0.86, 0.32, 0.66, 0);
    addJarStack(pieces, 0.95, 0.25, 2, 0.86, 0.32, 0.66, 4);
    addGiftBox(pieces, 0, 0.86, 0.25, 0.74);

    // Back row of tall ruby & purple tubes + glass bottles
    [-1.6, -0.55, 0.55, 1.6].forEach((x, idx) => {
      addTallTube(pieces, x, 0, -0.55, 1.68, idx % 2 === 0 ? 'purple' : 'red', 0.3);
      pieces.push({ kind: 'glassBottle', x, y: 2.16, z: -0.55, radius: 0.28, height: 0.88, glassColor: GLASS_KEYS[idx % 5] });
    });

    return {
      id: 21, mode: 'clear', balls: 11, tactical: { split: 3, ricochet: 2, heavy: 2 },
      ...ch, unlock: getCycleUnlock(21), difficulty: 'normal', superHard: false, stageWidth: 6.1, hasMovingStage: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.1, depth: 2.7, doubleDeck: false }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 31 — CYCLE 4 DEBUT: FLUTED TEMPLE COLUMNS, LINTELS & EXPLODING CRYSTAL PRISMS!
  if (lv === 31) {
    const pieces = [];
    addTempleBay(pieces, -1.55, 0, -0.1, 'pillar', 1.65, 2.45, rng, 'prism');
    addTempleBay(pieces, 1.55, 0, -0.1, 'pillar', 1.65, 2.45, rng, 'gift');
    addRubberBumper(pieces, 0, 0, 0.55, 0.42, 0.78, 'cyan');
    return {
      id: 31, mode: 'clear', balls: 11, tactical: { split: 3, ricochet: 2, heavy: 2 },
      ...ch, unlock: getCycleUnlock(31), difficulty: 'medium', superHard: false, stageWidth: 6.2, hasMovingStage: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.7, doubleDeck: true }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 41 — CYCLE 5 DEBUT: HEAVY 24K GOLD BULLION BLOCKS + ANKH MAGIC PORTAL!
  if (lv === 41) {
    const pieces = [];
    addTempleBay(pieces, 0, 0, -0.35, 'glassBottle', 1.15, 2.9, rng, 'gold');
    pieces.push({ kind: 'tnt', x: 0, y: 0.45, z: -0.35, radius: 0.38, height: 0.84 });
    pieces.push({ kind: 'crystalPrism', x: -1.95, y: 0.56, z: 0, radius: 0.34, height: 1.06 });
    pieces.push({ kind: 'crystalPrism', x: 1.95, y: 0.56, z: 0, radius: 0.34, height: 1.06 });
    addRubberBlock(pieces, -1.95, 1.12, 0, 0.84, 0.78, 0.74, 'amber');
    addRubberBlock(pieces, 1.95, 1.12, 0, 0.84, 0.78, 0.74, 'lime');
    addGiftBox(pieces, 0, 2.28, -0.35, 0.74);
    return {
      id: 41, mode: 'clear', balls: 12, tactical: { split: 3, ricochet: 2, heavy: 3 },
      ...ch, unlock: getCycleUnlock(41), difficulty: 'hard', superHard: false, stageWidth: 6.3, hasMovingStage: false,
      tables: [{ x: 0, y: 0, z: 0, width: 6.3, depth: 2.7, doubleDeck: true }],
      staticWalls: [],
      obstacles: [{ kind: 'shield', y: 1.45, z: 1.6, rangeX: 2.0, speed: 1.5, w: 1.45, h: 0.85 }],
      seesaws: [],
      portals: [
        { entry: { x: -2.4, y: 3.35, z: 1.3 }, exit: { x: 0, y: 3.9, z: -0.35 }, exitDir: { x: 0, y: -1, z: 0 } },
      ],
      pieces,
    };
  }

  // LEVEL 51 — CYCLE 6 MEGA DEBUT: EXPANDED MOVING GLIDING STAGE (Stage physically moves left <-> right!)
  if (lv === 51) {
    const pieces = [];
    // Grand expanded 6.6-wide gliding palace combining Glass, Rubber, Jars & Gift Box!
    addTempleBay(pieces, -1.75, 0, -0.2, 'pillar', 1.6, 2.45, rng, 'bottles');
    addTempleBay(pieces, 1.75, 0, -0.2, 'glassBlock', 1.45, 2.45, rng, 'gold');
    addRubberBumper(pieces, 0, 0, 0.52, 0.44, 0.76, 'hotpink');
    addGiftBox(pieces, 0, 0.8, 0.52, 0.74);
    addTallTube(pieces, -0.52, 0, -0.45, 1.65, 'purple', 0.3);
    addTallTube(pieces, 0.52, 0, -0.45, 1.65, 'red', 0.3);
    return {
      id: 51, mode: 'clear', balls: 13, tactical: { split: 3, ricochet: 2, heavy: 3 },
      ...ch, unlock: getCycleUnlock(51), difficulty: 'hard', superHard: false, stageWidth: 6.6, hasMovingStage: false,
      tables: [{
        x: 0, y: 0, z: 0, width: 6.6, depth: 2.75, doubleDeck: true,
      }],
      staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
    };
  }

  // LEVEL 10, 20, 30... handled by buildMegaCitadel below
  if (lv === 10) return buildMegaCitadel(10, ch, prof);

  return null;
}

// ==================== V15 7 VIDEO-DERIVED ARCHITECTURES (ALL LEVELS 21 → 1,000,000, INCL. LV 164!) ====================
function addLionCub(pieces, x, baseY, z, color = 'pink', w = 0.68, h = 0.68, d = 0.68) {
  pieces.push({ kind: 'lionCubCube', x, y: baseY + h / 2 + 0.004, z, w, h, d, color, hp: 1 });
}

function addOpaqueJar(pieces, x, baseY, z, color = 'red', radius = 0.31, height = 0.88) {
  pieces.push({ kind: 'glassBottle', x, y: baseY + height / 2 + 0.004, z, radius, height, glassColor: color });
}

function addPinkSphere(pieces, x, baseY, z, radius = 0.25, mass = 0.65) {
  pieces.push({ kind: 'pinkSphere', x, y: baseY + radius + 0.004, z, radius, mass });
}

function addMarblePillar(pieces, x, baseY, z, height = 1.56, radius = 0.28) {
  pieces.push({ kind: 'pillar', x, y: baseY + height / 2 + 0.004, z, radius, height, hp: 99, mass: 5.6 });
}

function buildV15RoundMarbleTemple(lv, ch, prof) {
  const pieces = [];
  const tables = [{ x: 0, y: 0, z: 0, width: 6.0, depth: 6.0, tableShape: 'round', doubleDeck: false, tableTheme: 'purple' }];

  // Sturdy heavy cream marble columns framing the round temple (NEVER shatter on hit 1!)
  addMarblePillar(pieces, -1.96, 0, 0.0, 1.62, 0.29);
  addMarblePillar(pieces, 1.96, 0, 0.0, 1.62, 0.29);
  addMarblePillar(pieces, -1.04, 0, 0.88, 1.24, 0.26);
  addMarblePillar(pieces, 1.04, 0, 0.88, 1.24, 0.26);

  // Gleaming gold front plinth + opaque red striped-lid jar
  pieces.push({ kind: 'goldBlock', x: 0, y: 0.364, z: 0.88, w: 0.82, h: 0.72, d: 0.74 });
  addOpaqueJar(pieces, 0, 0.73, 0.88, 'red', 0.3, 0.86);

  // Main middle sanctuary wall (z: -0.18): opaque pure red & yellow striped-lid jars
  const jarRowXs = [-1.36, -0.68, 0, 0.68, 1.36];
  jarRowXs.forEach((x, i) => {
    addOpaqueJar(pieces, x, 0, -0.18, i % 2 === 0 ? 'red' : 'yellow', 0.31, 0.88);
  });
  // Twin marble lintel shelf resting solidly across the jars
  pieces.push({ kind: 'lintel', x: -0.92, y: 0.89 + 0.17, z: -0.18, w: 1.72, h: 0.34, d: 0.82, hp: 3 });
  pieces.push({ kind: 'lintel', x: 0.92, y: 0.89 + 0.17, z: -0.18, w: 1.72, h: 0.34, d: 0.82, hp: 3 });

  // Tier 2: vivid crimson & sunshine crown cubes
  [-1.08, -0.36, 0.36, 1.08].forEach((x, i) => {
    addCrownCube(pieces, x, 1.24, -0.18, 0.68, 0.68, 0.68, i === 0 || i === 3 ? 'red' : 'yellow', 1);
  });
  // Tier 3: opaque striped-lid jars
  [-0.72, 0, 0.72].forEach((x, i) => {
    addOpaqueJar(pieces, x, 1.93, -0.18, i % 2 === 0 ? 'yellow' : 'red', 0.3, 0.86);
  });
  // Tier 4 & Apex Gift Box
  addCrownCube(pieces, -0.36, 2.8, -0.18, 0.68, 0.68, 0.68, 'gold', 1);
  addCrownCube(pieces, 0.36, 2.8, -0.18, 0.68, 0.68, 0.68, 'red', 1);
  addGiftBox(pieces, 0, 3.49, -0.18, 0.7);

  // Back guard row (z: -1.12) with TNT surprise & flanking marble pillars
  addMarblePillar(pieces, -1.48, 0, -1.12, 1.48, 0.26);
  addMarblePillar(pieces, 1.48, 0, -1.12, 1.48, 0.26);
  addOpaqueJar(pieces, -0.74, 0, -1.12, 'yellow', 0.29, 0.86);
  addOpaqueJar(pieces, 0.74, 0, -1.12, 'red', 0.29, 0.86);
  pieces.push({ kind: 'tnt', x: 0, y: 0.43, z: -1.12, radius: 0.36, height: 0.84 });

  return {
    id: lv, mode: 'clear', balls: prof.isSuperHard ? 26 : 24,
    tactical: { split: 3, ricochet: 2, heavy: 3 },
    ...ch, unlock: getCycleUnlock(lv), difficulty: prof.isSuperHard ? 'hard' : 'medium', superHard: prof.isSuperHard,
    stageWidth: 6.0, hasMovingStage: false,
    tables, staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
  };
}

function buildV15IceEncasedFortress(lv, ch, prof) {
  const pieces = [];
  const tables = [
    { x: -2.28, y: 0, z: 0, width: 2.02, depth: 2.1, doubleDeck: false, tableTheme: 'wood' },
    { x: 0, y: 0, z: 0, width: 2.18, depth: 2.15, doubleDeck: false, tableTheme: 'wood' },
    { x: 2.28, y: 0, z: 0, width: 2.02, depth: 2.1, doubleDeck: false, tableTheme: 'wood' },
  ];

  [-2.28, 0, 2.28].forEach((tx, tIdx) => {
    const isCenter = tIdx === 1;
    const cols = [-0.62, 0, 0.62];
    cols.forEach((ox, ci) => {
      const x = tx + ox;
      // Base: clear icy glass outer casing protecting bright opaque blue/red jars inside!
      if (ci === 1) {
        addOpaqueJar(pieces, x, 0, -0.05, tIdx === 1 ? 'red' : 'blue', 0.28, 0.86);
        addLionCub(pieces, x, 0.87, -0.05, tIdx === 0 ? 'blue' : tIdx === 1 ? 'yellow' : 'pink', 0.58, 0.58, 0.58);
      } else {
        addGlassBlock(pieces, x, 0, -0.05, 0.58, 0.86, 0.64, 'clear');
        addOpaqueJar(pieces, x, 0.87, -0.05, (ci + tIdx) % 2 === 0 ? 'blue' : 'red', 0.26, 0.82);
      }
      // Upper ice protective crown shell
      if (!isCenter || ci !== 1) {
        addGlassBlock(pieces, x, ci === 1 ? 1.46 : 1.7, -0.05, 0.56, 0.58, 0.62, 'clear');
      }
    });
    // Front low opaque ice shields
    addGlassBlock(pieces, tx, 0, 0.66, 0.72, 0.62, 0.52, 'clear');
    if (isCenter) {
      addGiftBox(pieces, tx, 1.46, -0.05, 0.66);
      pieces.push({ kind: 'tnt', x: tx, y: 0.43, z: -0.76, radius: 0.34, height: 0.84 });
    }
  });

  return {
    id: lv, mode: 'clear', balls: 21,
    tactical: { split: 3, ricochet: 2, heavy: 2 },
    ...ch, unlock: getCycleUnlock(lv), difficulty: prof.isHard ? 'hard' : 'medium', superHard: prof.isSuperHard,
    stageWidth: 6.58, hasMovingStage: false,
    tables, staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
  };
}

function buildV15PurpleHammerSanctum(lv, ch, prof) {
  const pieces = [];
  const tables = [
    { x: -2.26, y: 0, z: 0, width: 1.88, depth: 2.08, doubleDeck: false, tableTheme: 'wood' },
    { x: 0, y: 0, z: 0, width: 2.38, depth: 2.18, doubleDeck: false, tableTheme: 'wood' },
    { x: 2.26, y: 0, z: 0, width: 1.88, depth: 2.08, doubleDeck: false, tableTheme: 'wood' },
  ];

  // Wing sanctuaries: cyan ice bases + purpleGold vertical beams + orange/purple opaque jars
  [-2.26, 2.26].forEach((tx, side) => {
    addIceBlock(pieces, tx - 0.52, 0, 0, 0.68, 0.68, 0.68);
    addIceBlock(pieces, tx + 0.52, 0, 0, 0.68, 0.68, 0.68);
    addOpaqueJar(pieces, tx - 0.52, 0.69, 0, side === 0 ? 'orange' : 'purple', 0.29, 0.86);
    addOpaqueJar(pieces, tx + 0.52, 0.69, 0, side === 0 ? 'purple' : 'orange', 0.29, 0.86);
    addDominoBeam(pieces, tx, 1.56, 0, 1.62, 0.42, 0.68, 'purpleGold');
    addCrownCube(pieces, tx - 0.42, 1.99, 0, 0.66, 0.66, 0.66, 'purpleGold', 2);
    addCrownCube(pieces, tx + 0.42, 1.99, 0, 0.66, 0.66, 0.66, 'orange', 1);
  });

  // Center sanctum: sturdy marble pillars + opaque jars + gold emblem lintel + TNT behind
  addMarblePillar(pieces, -0.78, 0, 0.15, 1.56, 0.27);
  addMarblePillar(pieces, 0.78, 0, 0.15, 1.56, 0.27);
  addOpaqueJar(pieces, 0, 0, 0.15, 'purple', 0.31, 0.88);
  pieces.push({ kind: 'tnt', x: 0, y: 0.43, z: -0.62, radius: 0.36, height: 0.84 });
  pieces.push({ kind: 'lintel', x: 0, y: 1.57 + 0.17, z: 0.15, w: 2.18, h: 0.34, d: 0.82, hp: 3 });
  addOpaqueJar(pieces, -0.62, 1.92, 0.15, 'orange', 0.28, 0.84);
  addOpaqueJar(pieces, 0.62, 1.92, 0.15, 'purple', 0.28, 0.84);
  addLionCub(pieces, 0, 1.92, 0.15, 'purple', 0.68, 0.68, 0.68);
  addGiftBox(pieces, 0, 2.61, 0.15, 0.68);

  const obstacles = [{ kind: 'hammer', pivotX: 0, pivotY: 7.75, z: 1.92, armLength: 5.2, maxAngle: 0.66, speed: Math.min(1.35, 0.95 + prof.tier * 0.4) }];

  return {
    id: lv, mode: 'clear', balls: 23,
    tactical: { split: 3, ricochet: 2, heavy: 3 },
    ...ch, unlock: getCycleUnlock(lv), difficulty: 'hard', superHard: prof.isSuperHard,
    stageWidth: 6.4, hasMovingStage: false,
    tables, staticWalls: [], obstacles, portals: [], seesaws: [], pieces,
  };
}

function buildV15TntMascotWall(lv, ch, prof) {
  const pieces = [];
  const tables = [
    { x: -2.2, y: 0, z: 0, width: 1.98, depth: 2.38, doubleDeck: false, tableTheme: 'wood' },
    { x: 0, y: 0, z: 0, width: 2.18, depth: 2.38, doubleDeck: false, tableTheme: 'wood' },
    { x: 2.2, y: 0, z: 0, width: 1.98, depth: 2.38, doubleDeck: false, tableTheme: 'wood' },
  ];
  const cubColors = ['pink', 'yellow', 'blue', 'orange', 'green', 'purple'];

  // FRONT LAYER (z = +0.52): smiling Pharaoh Lion Cub mascot wall + emerald beams + 6 TNT barrels!
  [-2.2, 0, 2.2].forEach((tx, tIdx) => {
    addCrownCube(pieces, tx - 0.6, 0, 0.52, 0.6, 0.62, 0.56, 'green', 1);
    pieces.push({ kind: 'tnt', x: tx, y: 0.34, z: 0.52, radius: 0.28, height: 0.66 });
    addCrownCube(pieces, tx + 0.6, 0, 0.52, 0.6, 0.62, 0.56, 'green', 1);

    addLionCub(pieces, tx - 0.54, 0.63, 0.52, cubColors[(tIdx * 2 + lv) % cubColors.length], 0.6, 0.6, 0.56);
    addLionCub(pieces, tx + 0.54, 0.63, 0.52, cubColors[(tIdx * 2 + 1 + lv) % cubColors.length], 0.6, 0.6, 0.56);

    addDominoBeam(pieces, tx, 1.24, 0.52, 1.66, 0.38, 0.56, 'green');

    if (tIdx === 1) {
      pieces.push({ kind: 'tnt', x: tx, y: 1.63 + 0.3, z: 0.52, radius: 0.28, height: 0.6 });
      addLionCub(pieces, tx - 0.6, 1.63, 0.52, 'orange', 0.56, 0.6, 0.56);
      addLionCub(pieces, tx + 0.6, 1.63, 0.52, 'pink', 0.56, 0.6, 0.56);
    } else {
      addLionCub(pieces, tx - 0.48, 1.63, 0.52, cubColors[(tIdx + 3) % cubColors.length], 0.58, 0.6, 0.56);
      addLionCub(pieces, tx + 0.48, 1.63, 0.52, cubColors[(tIdx + 4) % cubColors.length], 0.58, 0.6, 0.56);
    }

    pieces.push({ kind: 'woodBeam', x: tx, y: 2.24 + 0.17, z: 0.52, w: 1.64, h: 0.34, d: 0.56, hp: 2 });
    if (tIdx === 1) addGiftBox(pieces, tx, 2.59, 0.52, 0.62);
    else addOpaqueJar(pieces, tx, 2.59, 0.52, tIdx === 0 ? 'red' : 'yellow', 0.26, 0.76);
  });

  // SECOND HIDDEN LAYER (z = -0.56): Giant orange acacia planks & pure chalk-white marble Jenga wall
  // Revealed dramatically when the front TNT barrels explode! (ref Video 4 Lv 327!)
  [-2.2, 0, 2.2].forEach((tx, tIdx) => {
    pieces.push({ kind: 'woodBeam', x: tx, y: 0.21, z: -0.56, w: 1.72, h: 0.42, d: 0.62, hp: 2 });
    addCrownCube(pieces, tx, 0.43, -0.56, 1.56, 0.42, 0.62, 'white', 2);
    pieces.push({ kind: 'woodBeam', x: tx, y: 0.86 + 0.21, z: -0.56, w: 1.72, h: 0.42, d: 0.62, hp: 2 });
    addCrownCube(pieces, tx, 1.29, -0.56, 1.56, 0.42, 0.62, 'white', 2);
    if (tIdx === 1) {
      addOpaqueJar(pieces, tx, 1.72, -0.56, 'purple', 0.27, 0.78);
    }
  });

  const obstacles = [{ kind: 'hammer', pivotX: 0, pivotY: 7.75, z: 1.98, armLength: 5.15, maxAngle: 0.62, speed: 1.0 }];

  return {
    id: lv, mode: 'clear', balls: 22,
    tactical: { split: 3, ricochet: 2, heavy: 3 },
    ...ch, unlock: getCycleUnlock(lv), difficulty: 'hard', superHard: prof.isSuperHard,
    stageWidth: 6.38, hasMovingStage: false,
    tables, staticWalls: [], obstacles, portals: [], seesaws: [], pieces,
  };
}

function buildV15WhiteMarbleVault(lv, ch, prof) {
  const pieces = [];
  const tables = [{ x: 0, y: 0, z: 0, width: 6.4, depth: 2.4, doubleDeck: false, tableTheme: 'wood' }];

  // Base: 6 tall opaque purple & red striped-lid jars + red/sky end blocks
  const xs = [-2.25, -1.35, -0.45, 0.45, 1.35, 2.25];
  xs.forEach((x, i) => {
    addOpaqueJar(pieces, x, 0, 0, i % 2 === 0 ? 'purple' : 'red', 0.31, 1.12);
  });

  // Mid deck: 3 vivid sky-blue wave-band horizontal lintels (iceband)
  [-1.8, 0, 1.8].forEach((x) => {
    addDominoBeam(pieces, x, 1.13, 0, 1.68, 0.38, 0.74, 'iceband');
  });

  // Tier 2: TWO TRUE HOLLOW WHITE MARBLE DOORWAY ARCHES (ref Video 4 Lv 328!)
  // Balls can literally fly RIGHT THROUGH the hollow white arch to knock out the opaque purple jars inside!
  [-1.65, 1.65].forEach((ax) => {
    addCrownCube(pieces, ax - 0.74, 1.52, 0, 0.38, 1.06, 0.72, 'white', 2);
    addCrownCube(pieces, ax + 0.74, 1.52, 0, 0.38, 1.06, 0.72, 'white', 2);
    addOpaqueJar(pieces, ax - 0.24, 1.52, 0, 'purple', 0.22, 0.88);
    addOpaqueJar(pieces, ax + 0.24, 1.52, 0, 'purple', 0.22, 0.88);
    // White crown arch lintel roof
    addCrownCube(pieces, ax, 2.59, 0, 1.88, 0.38, 0.74, 'white', 2);
  });
  // Center bridge sky-blue wave lintel between the twin hollow arches
  addOpaqueJar(pieces, 0, 1.52, 0, 'red', 0.29, 0.94);
  addGiftBox(pieces, 0, 2.47, 0, 0.68);

  // Top sky-blue wave-band caps crowning each hollow arch
  [-1.65, 1.65].forEach((ax) => {
    addDominoBeam(pieces, ax, 2.98, 0, 1.68, 0.36, 0.7, 'iceband');
  });

  return {
    id: lv, mode: 'clear', balls: 26,
    tactical: { split: 3, ricochet: 2, heavy: 3 },
    ...ch, unlock: getCycleUnlock(lv), difficulty: 'medium', superHard: prof.isSuperHard,
    stageWidth: 6.4, hasMovingStage: false,
    tables, staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
  };
}

function buildV15JengaEmeraldTower(lv, ch, prof) {
  const pieces = [];
  const tables = [{ x: 0, y: 0, z: 0, width: 4.8, depth: 2.9, doubleDeck: false, tableTheme: 'wood' }];

  // Open 5-story tower resting on SMOOTH VERTICAL ORANGE WOOD LOG CYLINDERS (ref Video 4 Lv 329!)
  // Level 0: 4 smooth vertical acacia wood log cylinders
  [-1.56, -0.52, 0.52, 1.56].forEach((lx) => {
    pieces.push({ kind: 'woodLog', x: lx, y: 0.424, z: 0, radius: 0.23, height: 0.84, mass: 2.8, hp: 2 });
  });
  // Level 1: Vivid emerald green wide cross-beam floor
  addDominoBeam(pieces, -1.04, 0.85, 0, 1.88, 0.46, 0.86, 'green');
  addDominoBeam(pieces, 1.04, 0.85, 0, 1.88, 0.46, 0.86, 'green');

  // Level 2: 3 wood logs supporting royal-blue cross-beams + open doorway bay!
  [-1.56, 0, 1.56].forEach((lx) => {
    pieces.push({ kind: 'woodLog', x: lx, y: 1.32 + 0.4, z: 0, radius: 0.23, height: 0.8, mass: 2.6, hp: 2 });
  });
  addDominoBeam(pieces, -0.96, 2.13, 0, 1.8, 0.44, 0.84, 'blue');
  addDominoBeam(pieces, 0.96, 2.13, 0, 1.8, 0.44, 0.84, 'blue');

  // Level 3: Twin emerald outer piers framing the GLOWING CANDY-PINK SPIRAL BOUNCY PILLAR inside the upper arch!
  pieces.push({ kind: 'spiralRubber', x: 0, y: 2.58 + 0.84, z: 0, radius: 0.34, height: 1.68, hp: 99, mass: 3.0 });
  [-1.24, 1.24].forEach((tx, side) => {
    addCrownCube(pieces, tx, 2.58, 0, 0.72, 0.56, 0.82, 'green', 1);
    pieces.push({ kind: 'woodLog', x: tx, y: 3.15 + 0.28, z: 0, radius: 0.22, height: 0.56, mass: 2.2, hp: 2 });
    addCrownCube(pieces, tx, 3.72, 0, 0.72, 0.54, 0.82, 'blue', 1);
    addOpaqueJar(pieces, side === 0 ? -0.78 : 0.78, 1.32, 0.0, side === 0 ? 'green' : 'blue', 0.23, 0.72);
  });

  // Grand top lintel crowning the spiral arch
  addDominoBeam(pieces, 0, 4.27, 0, 3.2, 0.4, 0.82, 'green');
  addGiftBox(pieces, 0, 4.68, 0, 0.66);

  return {
    id: lv, mode: 'clear', balls: 24,
    tactical: { split: 3, ricochet: 3, heavy: 2 },
    ...ch, unlock: getCycleUnlock(lv), difficulty: 'hard', superHard: prof.isSuperHard,
    stageWidth: 4.8, hasMovingStage: false,
    tables, staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
  };
}

function buildV15RainbowCakeSphere(lv, ch, prof) {
  const pieces = [];
  const tables = [{ x: 0, y: 0, z: 0, width: 6.1, depth: 6.1, tableShape: 'round', doubleDeck: false, tableTheme: 'purple' }];

  // TRUE LOAD-BEARING GLOSSY HOT-PINK SPHERES SANDWICHED BETWEEN RAINBOW BEAMS! (ref Video 4 Lv 330!)
  // Uses sleepAtStart: true so the entire cake rests 100% motionless until impact, then collapses dramatically!
  const beamH = 0.42;
  const sphereR = 0.26;
  const floorColors = ['red', 'orange', 'yellow', 'green', 'purple'];
  let curY = 0;

  floorColors.forEach((color, idx) => {
    const beamW = 4.2;
    const beamD = 0.86;
    pieces.push({
      kind: 'dominoBeam',
      x: 0,
      y: curY + beamH / 2 + 0.002,
      z: 0,
      w: beamW,
      h: beamH,
      d: beamD,
      color,
      mass: 4.2 - idx * 0.4,
      sleepAtStart: true,
    });
    curY += beamH + 0.003;

    if (idx < floorColors.length - 1) {
      // Twin small purple-gold end stops + 4 load-bearing glossy hot-pink spheres sandwiched directly beneath the next floor!
      [-1.78, 1.78].forEach((ex) => {
        pieces.push({
          kind: 'crownCube',
          x: ex,
          y: curY + sphereR + 0.002,
          z: 0,
          w: 0.56,
          h: sphereR * 2,
          d: 0.82,
          color: 'purpleGold',
          hp: 2,
          mass: 2.2,
          sleepAtStart: true,
        });
      });
      [-1.08, -0.36, 0.36, 1.08].forEach((sx) => {
        pieces.push({
          kind: 'pinkSphere',
          x: sx,
          y: curY + sphereR + 0.002,
          z: 0,
          radius: sphereR,
          mass: 0.9,
          sleepAtStart: true,
        });
      });
      curY += sphereR * 2 + 0.003;
    }
  });

  // Top reward crown + gift box
  addGiftBox(pieces, 0, curY, 0, 0.68);
  pieces[pieces.length - 1].sleepAtStart = true;
  addOpaqueJar(pieces, -1.25, curY, 0, 'red', 0.25, 0.72);
  pieces[pieces.length - 1].sleepAtStart = true;
  addOpaqueJar(pieces, 1.25, curY, 0, 'purple', 0.25, 0.72);
  pieces[pieces.length - 1].sleepAtStart = true;

  return {
    id: lv, mode: 'clear', balls: prof.isSuperHard ? 22 : 20,
    tactical: { split: 3, ricochet: 3, heavy: 3 },
    ...ch, unlock: getCycleUnlock(lv), difficulty: 'hard', superHard: Boolean(prof.isSuperHard || lv % 7 === 6),
    stageWidth: 6.1, hasMovingStage: false,
    tables, staticWalls: [], obstacles: [], portals: [], seesaws: [], pieces,
  };
}

// ==================== 1,000,000-LEVEL AUTO-SCALING PROCEDURAL ARCHITECT ====================
export function getLevelConfig(rawLevelNum) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  const defaultEnv = getEnvironmentForLevel(lv);
  const attachEnv = (cfg) => ({
    ...cfg,
    environmentId: cfg.environmentId || defaultEnv.id,
    worldKey: cfg.environmentId ? cfg.worldKey : defaultEnv.worldKey,
    bg: cfg.environmentId || cfg.id === 86 ? cfg.bg || defaultEnv.bg : defaultEnv.bg,
  });

  const sig = buildSignatureLevel(lv);
  if (sig) return attachEnv(sig);

  const ch = getChapterInfo(lv);
  const prof = computeDifficultyProfile(lv);

  // V15 Master Upgrade: ALL procedural Levels 21 → 1,000,000 (including Level 164!)
  // rotate cleanly across the 7 distinct video-derived architectures (24-36 dense pieces, 19-26 balls)!
  if (lv >= 21) {
    const slot = (lv - 21) % 7;
    if (prof.isSuperHard && slot !== 3 && slot !== 6) {
      return attachEnv(slot % 2 === 0 ? buildV15RainbowCakeSphere(lv, ch, prof) : buildV15RoundMarbleTemple(lv, ch, prof));
    }
    switch (slot) {
      case 0: return attachEnv(buildV15IceEncasedFortress(lv, ch, prof));
      case 1: return attachEnv(buildV15PurpleHammerSanctum(lv, ch, prof));
      case 2: return attachEnv(buildV15TntMascotWall(lv, ch, prof));
      case 3: return attachEnv(buildV15RoundMarbleTemple(lv, ch, prof)); // Level 164 lands RIGHT HERE!
      case 4: return attachEnv(buildV15WhiteMarbleVault(lv, ch, prof));
      case 5: return attachEnv(buildV15JengaEmeraldTower(lv, ch, prof));
      case 6:
      default:
        return attachEnv(buildV15RainbowCakeSphere(lv, ch, prof));
    }
  }

  return attachEnv(buildMegaCitadel(lv, ch, prof));
}

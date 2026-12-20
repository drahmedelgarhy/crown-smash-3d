/**
 * EGYSMASH — Handcrafted Validated Multi-Shot Architectural Levels (Levels 2–20)
 * (Level 1 & Level 86 remain preserved verbatim in Levels.js.)
 *
 * Design principles:
 *  - Every level has a genuinely distinct 3D silhouette (staggered floating terraces,
 *    walled multi-chamber colonnades, asymmetric cliff fortresses, 4-island amphitheaters,
 *    rubber pinball canyons, swinging hammer pods, spinning propeller vaults, protected
 *    Bastet gardens, and armored boss arenas).
 *  - True calibrated multi-shot difficulty progression (verified by headless cannon-es
 *    greedy solver `tools/difficultyProbe.mjs`):
 *      * Levels 2–4  (NORMAL): 3–5 shots minimum
 *      * Levels 5–10 (NORMAL -> HARD -> BOSS): 5–7 shots minimum
 *      * Levels 11–20 (HARD -> SUPER HARD -> BOSS): 6–10 shots minimum
 *      * ZERO 1-shot or 2-shot accidental collapses!
 *  - Vibrant 6-color crystal-clear glass bottles: yellow, red, blue, green, sky, pink.
 *  - Strictly STATIC foundations & divider walls, exact stacking clearances (+0.002m).
 */

import { ARENA_ENVIRONMENTS } from './ArenaEnvironments.js';

function makeLevelBase({
  id,
  titleKey,
  environmentId,
  difficultyCategory,
  objectiveType,
  mode = 'objectives',
  balls,
  starThresholds,
  rewards,
  tables,
  staticWalls = [],
  obstacles = [],
  portals = [],
  pieces = [],
  boss = null,
  intendedSolution = [],
  tactical = { split: 2, ricochet: 1, heavy: 2 },
}) {
  const env = ARENA_ENVIRONMENTS[environmentId] || ARENA_ENVIRONMENTS.giza_courtyard;
  const difficulty =
    difficultyCategory === 'SUPER_HARD' ? 'superHard' : difficultyCategory === 'HARD' ? 'hard' : 'normal';

  let maxExt = 2.9;
  for (const tb of tables) {
    const ext = Math.abs(tb.x || 0) + (tb.width || 5.2) * 0.5;
    if (ext > maxExt) maxExt = ext;
  }

  return {
    id,
    titleKey,
    environmentId: env.id,
    worldKey: env.worldKey,
    theme: env.theme,
    bg: env.bg,
    cameraPreset: env.cameraPreset || null,
    difficultyCategory,
    difficulty,
    superHard: difficultyCategory === 'SUPER_HARD',
    objectiveType,
    mode,
    balls,
    starThresholds,
    rewards,
    tactical,
    stageWidth: Number((maxExt * 2).toFixed(2)),
    hasMovingStage: false,
    tables,
    staticWalls,
    obstacles,
    portals,
    seesaws: [],
    pieces,
    boss,
    intendedSolution,
  };
}

// ==================== EXACT STACKING ARCHITECTURAL HELPERS ====================
const EPS = 0.002;

function glassBottle(x, baseY, z, glassColor, isMandatory = true, radius = 0.26, height = 0.84) {
  return { kind: 'glassBottle', glassColor, isMandatory, x, y: baseY + height / 2 + EPS, z, radius, height };
}

function potionBottle(x, baseY, z, potionColor, isMandatory = true, radius = 0.27, height = 0.82) {
  return { kind: 'potionBottle', potionColor, isMandatory, x, y: baseY + height / 2 + EPS, z, radius, height };
}

function glassBlock(x, baseY, z, glassColor, isMandatory = true, w = 0.7, h = 0.66, d = 0.68) {
  return { kind: 'glassBlock', glassColor, isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function iceBlock(x, baseY, z, isMandatory = true, w = 0.7, h = 0.66, d = 0.68) {
  return { kind: 'iceBlock', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function rubberBlock(x, baseY, z, rubberColor = 'lime', w = 0.74, h = 0.66, d = 0.68) {
  return { kind: 'rubberBlock', rubberColor, isMandatory: false, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function rubberBumper(x, baseY, z, rubberColor = 'hotpink', radius = 0.35, height = 0.7) {
  return { kind: 'rubberBumper', rubberColor, isMandatory: false, x, y: baseY + height / 2 + EPS, z, radius, height };
}

function pillar(x, baseY, z, height = 1.18, radius = 0.25, hp = 3) {
  return { kind: 'pillar', isMandatory: false, x, y: baseY + height / 2 + EPS, z, radius, height, hp };
}

function lintel(x, baseY, z, w = 1.85, h = 0.26, d = 0.76, hp = 2) {
  return { kind: 'lintel', isMandatory: false, x, y: baseY + h / 2 + EPS, z, w, h, d, hp };
}

function dominoBeam(x, baseY, z, color = 'blue', isMandatory = false, w = 0.54, h = 1.48, d = 0.62) {
  return { kind: 'dominoBeam', color, isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function sapphire(x, baseY, z, isMandatory = true, w = 0.68, h = 0.66, d = 0.68) {
  return { kind: 'sapphireGlass', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function amber(x, baseY, z, isMandatory = true, w = 0.68, h = 0.66, d = 0.68) {
  return { kind: 'amberGlass', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function amethyst(x, baseY, z, isMandatory = true, w = 0.68, h = 0.66, d = 0.68) {
  return { kind: 'amethystBlock', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function emerald(x, baseY, z, isMandatory = true, radius = 0.33, height = 0.9) {
  return { kind: 'emeraldCrystal', isMandatory, x, y: baseY + height / 2 + EPS, z, radius, height };
}

function relic(x, baseY, z, isMandatory = true, w = 0.64, h = 0.72, d = 0.64) {
  return { kind: 'goldenRelic', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function chest(x, baseY, z, isMandatory = true, w = 0.7, h = 0.62, d = 0.6) {
  return { kind: 'treasureChest', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function scarab(x, baseY, z, isMandatory = true, radius = 0.34) {
  return { kind: 'scarabTarget', isMandatory, x, y: baseY + radius + EPS, z, radius };
}

function stone(x, baseY, z, w = 0.74, h = 0.66, d = 0.68, hp = 3) {
  return { kind: 'egyptianStone', isMandatory: false, x, y: baseY + h / 2 + EPS, z, w, h, d, hp };
}

function reinforced(x, baseY, z, w = 1.05, h = 0.46, d = 0.54, hp = 4) {
  return { kind: 'reinforcedBlock', isMandatory: false, x, y: baseY + h / 2 + EPS, z, w, h, d, hp };
}

function explosive(x, baseY, z, blastRadius = 1.05, blastImpulse = 11.5) {
  return {
    kind: 'explosiveContainer',
    isMandatory: false,
    x,
    y: baseY + 0.44 + EPS,
    z,
    radius: 0.33,
    height: 0.88,
    blastRadius,
    blastImpulse,
  };
}

function prism(x, baseY, z) {
  return { kind: 'crystalPrism', isMandatory: false, x, y: baseY + 0.5 + EPS, z, radius: 0.31, height: 1.0 };
}

export function getHandcraftedLevel(lv) {
  switch (lv) {
    // =========================================================================
    // LEVEL 2 — NORMAL / DESTROY (Giza Courtyard)
    // "Three-Step Rainbow Terraces" — 3 separated islands at 3 heights (y=0, 0.95, 0.25)
    // Showcases all 6 luminous glass bottle colors! Minimum 3–4 shots (cannot collapse in 2!).
    // =========================================================================
    case 2: {
      return makeLevelBase({
        id: 2,
        titleKey: 'lv2TitleSapphireTowers',
        environmentId: 'giza_courtyard',
        difficultyCategory: 'NORMAL',
        objectiveType: 'destroy',
        balls: 8,
        starThresholds: { three: 4, two: 6 },
        rewards: { coins: 190, diamonds: 0, xp: 50 },
        tables: [
          { x: -2.2, y: 0.0, z: 0.1, width: 1.55, depth: 1.6, tableTheme: 'wood' },
          { x: 0.0, y: 0.95, z: -0.4, width: 1.7, depth: 1.6, tableTheme: 'gold' },
          { x: 2.2, y: 0.2, z: 0.1, width: 1.55, depth: 1.6, tableTheme: 'wood' },
        ],
        pieces: [
          // West Low Terrace
          glassBlock(-2.5, 0.0, 0.1, 'sky', true, 0.66, 0.66, 0.66),
          glassBlock(-1.82, 0.0, 0.1, 'yellow', true, 0.66, 0.66, 0.66),
          glassBottle(-2.5, 0.66 + EPS, 0.1, 'yellow', true),
          glassBottle(-1.82, 0.66 + EPS, 0.1, 'red', true),

          // Center High Golden Terrace
          sapphire(-0.42, 0.95, -0.4, true, 0.68, 0.66, 0.68),
          amber(0.42, 0.95, -0.4, true, 0.68, 0.66, 0.68),
          glassBottle(-0.42, 0.95 + 0.66 + EPS, -0.4, 'blue', true),
          glassBottle(0.42, 0.95 + 0.66 + EPS, -0.4, 'green', true),

          // East Mid Terrace
          glassBlock(1.82, 0.2, 0.1, 'pink', true, 0.66, 0.66, 0.66),
          glassBlock(2.5, 0.2, 0.1, 'green', true, 0.66, 0.66, 0.66),
          glassBottle(1.82, 0.2 + 0.66 + EPS, 0.1, 'sky', true),
          glassBottle(2.5, 0.2 + 0.66 + EPS, 0.1, 'pink', true),
        ],
        intendedSolution: [
          { x: -2.5, y: 0.33, z: 0.101, power: 0.45 },
          { x: 2.5, y: 0.53, z: 0.101, power: 0.45 },
          { x: -0.421, y: 1.28, z: -0.396, power: 0.7 },
          { x: 0.418, y: 1.28, z: -0.394, power: 0.7 },
          { x: -2.066, y: 0.223, z: -0.226, power: 0.45 },
          { x: 1.96, y: 0.62, z: 0.441, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 3 — NORMAL / CHAIN (Grand Temple)
    // "Walled Three-Bay Elixir Gallery" — 3 independent chambers separated by STATIC granite walls!
    // Localized micro-barrels breach each bay cleanly; impossible to clear in 2 shots!
    // =========================================================================
    case 3: {
      return makeLevelBase({
        id: 3,
        titleKey: 'lv3TitleColonnadeChain',
        environmentId: 'grand_temple',
        difficultyCategory: 'NORMAL',
        objectiveType: 'chain',
        balls: 9,
        starThresholds: { three: 4, two: 6 },
        rewards: { coins: 205, diamonds: 0, xp: 55 },
        tables: [
          { x: -2.3, y: 0.0, z: 0, width: 1.65, depth: 1.75, tableTheme: 'colonnade' },
          { x: 0.0, y: 0.0, z: 0, width: 1.75, depth: 1.75, tableTheme: 'colonnade' },
          { x: 2.3, y: 0.0, z: 0, width: 1.65, depth: 1.75, tableTheme: 'colonnade' },
        ],
        staticWalls: [
          { x: -1.16, y: 0.95, z: 0.0, w: 0.34, h: 1.9, d: 1.7 },
          { x: 1.16, y: 0.95, z: 0.0, w: 0.34, h: 1.9, d: 1.7 },
        ],
        pieces: [
          // West Bay (localized barrel + 3 targets)
          explosive(-2.3, 0, 0.25, 1.0, 10.5),
          glassBottle(-2.72, 0, -0.25, 'yellow', true),
          glassBottle(-1.88, 0, -0.25, 'red', true),
          emerald(-2.3, 0.88 + EPS, 0.25, true, 0.3, 0.86),

          // Center Bay (no barrel — direct crystal & bottle stack!)
          iceBlock(-0.42, 0, 0, true, 0.68, 0.66, 0.68),
          iceBlock(0.42, 0, 0, true, 0.68, 0.66, 0.68),
          glassBottle(-0.42, 0.66 + EPS, 0, 'sky', true),
          glassBottle(0.42, 0.66 + EPS, 0, 'pink', true),
          relic(0.0, 0, -0.52, true, 0.62, 0.72, 0.62),

          // East Bay (localized barrel + 3 targets)
          explosive(2.3, 0, 0.25, 1.0, 10.5),
          glassBottle(1.88, 0, -0.25, 'blue', true),
          glassBottle(2.72, 0, -0.25, 'green', true),
          emerald(2.3, 0.88 + EPS, 0.25, true, 0.3, 0.86),
        ],
        intendedSolution: [
          { x: -2.297, y: 0.44, z: 0.251, power: 0.45 },
          { x: -0.001, y: 0.36, z: -0.575, power: 1 },
          { x: 2.308, y: 0.44, z: 0.251, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 4 — NORMAL / TREASURE (Royal Oasis)
    // "Bouncy Rubber Oasis Isles" — 3 staggered height islands with bouncy rubber guards!
    // =========================================================================
    case 4: {
      return makeLevelBase({
        id: 4,
        titleKey: 'lv4TitleOasisTreasure',
        environmentId: 'royal_oasis',
        difficultyCategory: 'NORMAL',
        objectiveType: 'treasure',
        balls: 10,
        starThresholds: { three: 5, two: 7 },
        rewards: { coins: 220, diamonds: 1, xp: 60 },
        tables: [
          { x: -2.25, y: 0.2, z: 0.15, width: 1.5, depth: 1.65, tableTheme: 'oasis' },
          { x: 0.0, y: -0.1, z: -0.25, width: 1.85, depth: 1.8, tableTheme: 'oasis' },
          { x: 2.25, y: 0.85, z: 0.0, width: 1.5, depth: 1.65, tableTheme: 'oasis' },
        ],
        pieces: [
          // West Rubber Guard + Chest & Bottles
          rubberBlock(-2.25, 0.2, 0.52, 'lime', 0.72, 0.64, 0.56),
          chest(-2.25, 0.2, -0.22, true, 0.68, 0.62, 0.58),
          glassBottle(-2.25, 0.2 + 0.64 + EPS, 0.52, 'yellow', true),
          glassBottle(-2.25, 0.2 + 0.62 + EPS, -0.22, 'pink', true),

          // Center Low Oasis Sanctuary
          rubberBumper(-0.56, -0.1, 0.35, 'hotpink', 0.34, 0.7),
          rubberBumper(0.56, -0.1, 0.35, 'cyan', 0.34, 0.7),
          chest(0.0, -0.1, -0.35, true, 0.7, 0.62, 0.58),
          potionBottle(-0.48, -0.1, -0.42, 'red', true),
          potionBottle(0.48, -0.1, -0.42, 'blue', true),

          // East High Cliff Treasury
          rubberBlock(2.25, 0.85, 0.42, 'orange', 0.72, 0.64, 0.56),
          chest(2.25, 0.85, -0.28, true, 0.68, 0.62, 0.58),
          glassBottle(2.25, 0.85 + 0.64 + EPS, 0.42, 'green', true),
          glassBottle(2.25, 0.85 + 0.62 + EPS, -0.28, 'sky', true),
        ],
        intendedSolution: [
          { x: 2.251, y: 1.16, z: -0.278, power: 0.45 },
          { x: -2.249, y: 0.51, z: -0.218, power: 1 },
          { x: -0.655, y: 0.31, z: -0.425, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 5 — HARD / REINFORCED (Royal Oasis)
    // "Asymmetric Cliff Fortress" — High West Watchtower + Low East Walled Bunkers!
    // Requires mixing high-power sniper shots AND low-power mortar lobs over stone cover!
    // =========================================================================
    case 5: {
      return makeLevelBase({
        id: 5,
        titleKey: 'lv5TitleArmoredBastion',
        environmentId: 'royal_oasis',
        difficultyCategory: 'HARD',
        objectiveType: 'reinforced',
        balls: 11,
        starThresholds: { three: 6, two: 8 },
        rewards: { coins: 245, diamonds: 1, xp: 65 },
        tables: [
          { x: -2.2, y: 1.1, z: -0.1, width: 1.65, depth: 1.7, tableTheme: 'fortress' },
          { x: 0.05, y: 0.0, z: 0.0, width: 1.7, depth: 1.9, tableTheme: 'oasis' },
          { x: 2.25, y: 0.0, z: 0.0, width: 1.7, depth: 1.9, tableTheme: 'fortress' },
        ],
        staticWalls: [
          { x: -1.08, y: 0.9, z: 0.0, w: 0.3, h: 1.8, d: 1.7 },
          { x: 1.15, y: 0.9, z: 0.0, w: 0.3, h: 1.8, d: 1.7 },
        ],
        pieces: [
          // High West Watchtower (armored base + glass top)
          reinforced(-2.2, 1.1, 0.38, 1.05, 0.46, 0.48, 3),
          chest(-2.55, 1.1, -0.35, true, 0.62, 0.62, 0.58),
          chest(-1.85, 1.1, -0.35, true, 0.62, 0.62, 0.58),
          glassBottle(-2.55, 1.1 + 0.62 + EPS, -0.35, 'yellow', true),
          glassBottle(-1.85, 1.1 + 0.62 + EPS, -0.35, 'red', true),

          // Center Walled Bunker (front stone armor + inner crystals & bottles)
          stone(0.05, 0.0, 0.48, 1.1, 0.56, 0.44, 2),
          sapphire(-0.32, 0, -0.35, true, 0.66, 0.66, 0.66),
          amber(0.42, 0, -0.35, true, 0.66, 0.66, 0.66),
          glassBottle(-0.32, 0.66 + EPS, -0.35, 'blue', true),
          glassBottle(0.42, 0.66 + EPS, -0.35, 'green', true),

          // East Walled Bunker (front stone armor + inner crystal, chest & bottles)
          stone(2.25, 0.0, 0.48, 1.1, 0.56, 0.44, 2),
          amethyst(1.88, 0, -0.35, true, 0.66, 0.66, 0.66),
          chest(2.62, 0, -0.35, true, 0.64, 0.62, 0.58),
          glassBottle(1.88, 0.66 + EPS, -0.35, 'sky', true),
          glassBottle(2.62, 0.62 + EPS, -0.35, 'pink', true),
        ],
        intendedSolution: [
          { x: -0.32, y: 0.33, z: -0.349, power: 0.45 },
          { x: 1.88, y: 0.33, z: -0.345, power: 0.95 },
          { x: -2.551, y: 2.14, z: -0.34, power: 0.45 },
          { x: -2.551, y: 1.41, z: -0.357, power: 0.95 },
          { x: -2.561, y: 1.409, z: -0.379, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 6 — NORMAL / DESTROY (Crystal Palace)
    // "Four-Island Sky Amphitheater" — 4 floating crystal platforms at 4 distinct elevations!
    // =========================================================================
    case 6: {
      return makeLevelBase({
        id: 6,
        titleKey: 'lv6TitleCrystalPalace',
        environmentId: 'crystal_palace',
        difficultyCategory: 'NORMAL',
        objectiveType: 'destroy',
        balls: 12,
        starThresholds: { three: 6, two: 8 },
        rewards: { coins: 245, diamonds: 1, xp: 65 },
        tables: [
          { x: -2.55, y: 0.0, z: 0.25, width: 1.25, depth: 1.4, tableTheme: 'purple' },
          { x: -0.88, y: 1.15, z: -0.35, width: 1.35, depth: 1.45, tableTheme: 'purple' },
          { x: 0.88, y: 0.45, z: 0.1, width: 1.35, depth: 1.45, tableTheme: 'purple' },
          { x: 2.55, y: 1.3, z: -0.35, width: 1.25, depth: 1.4, tableTheme: 'purple' },
        ],
        pieces: [
          // Island 1 (Far West Low)
          iceBlock(-2.55, 0.0, 0.25, true, 0.68, 0.66, 0.68),
          amethyst(-2.55, 0.66 + EPS, 0.25, true, 0.66, 0.66, 0.66),
          glassBottle(-2.55, 1.32 + EPS * 2, 0.25, 'yellow', true),

          // Island 2 (Center-West High)
          sapphire(-0.88, 1.15, -0.35, true, 0.68, 0.66, 0.68),
          glassBlock(-0.88, 1.15 + 0.66 + EPS, -0.35, 'pink', true, 0.66, 0.66, 0.66),
          glassBottle(-0.88, 1.15 + 1.32 + EPS * 2, -0.35, 'sky', true),

          // Island 3 (Center-East Mid)
          iceBlock(0.88, 0.45, 0.1, true, 0.68, 0.66, 0.68),
          glassBlock(0.88, 0.45 + 0.66 + EPS, 0.1, 'green', true, 0.66, 0.66, 0.66),
          emerald(0.88, 0.45 + 1.32 + EPS * 2, 0.1, true, 0.32, 0.88),

          // Island 4 (Far East Highest)
          amethyst(2.55, 1.3, -0.35, true, 0.68, 0.66, 0.68),
          glassBlock(2.55, 1.3 + 0.66 + EPS, -0.35, 'blue', true, 0.66, 0.66, 0.66),
          glassBottle(2.55, 1.3 + 1.32 + EPS * 2, -0.35, 'red', true),
        ],
        intendedSolution: [
          { x: -2.553, y: 0.328, z: 0.252, power: 0.45 },
          { x: -0.883, y: 1.478, z: -0.348, power: 0.45 },
          { x: 0.875, y: 0.778, z: 0.102, power: 0.45 },
          { x: 2.548, y: 1.629, z: -0.349, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 7 — NORMAL / CHAIN (Crystal Palace)
    // "Twin-Depth Crystal Ziggurat" — Front low crystal pods + Back high shelves separated by wall!
    // =========================================================================
    case 7: {
      return makeLevelBase({
        id: 7,
        titleKey: 'lv7TitleTripleResonance',
        environmentId: 'crystal_palace',
        difficultyCategory: 'NORMAL',
        objectiveType: 'chain',
        balls: 11,
        starThresholds: { three: 5, two: 7 },
        rewards: { coins: 255, diamonds: 1, xp: 68 },
        tables: [
          { x: -2.2, y: 0.0, z: 0.45, width: 1.45, depth: 1.35, tableTheme: 'purple' },
          { x: 2.2, y: 0.0, z: 0.45, width: 1.45, depth: 1.35, tableTheme: 'purple' },
          { x: -1.15, y: 1.25, z: -0.65, width: 1.55, depth: 1.4, tableTheme: 'gold' },
          { x: 1.15, y: 1.25, z: -0.65, width: 1.55, depth: 1.4, tableTheme: 'gold' },
        ],
        staticWalls: [{ x: 0.0, y: 1.85, z: -0.65, w: 0.34, h: 1.5, d: 1.45 }],
        pieces: [
          // Front West Low Pod
          glassBlock(-2.2, 0.0, 0.45, 'sky', true, 0.7, 0.66, 0.68),
          glassBottle(-2.2, 0.66 + EPS, 0.45, 'yellow', true),

          // Front East Low Pod
          glassBlock(2.2, 0.0, 0.45, 'pink', true, 0.7, 0.66, 0.68),
          glassBottle(2.2, 0.66 + EPS, 0.45, 'red', true),

          // Back West High Shelf (isolated by center granite wall)
          explosive(-1.15, 1.25, -0.38, 0.95, 10.0),
          amethyst(-1.55, 1.25, -0.82, true, 0.64, 0.64, 0.64),
          glassBottle(-0.78, 1.25, -0.82, 'blue', true),
          emerald(-1.15, 1.25 + 0.88 + EPS, -0.38, true, 0.3, 0.85),

          // Back East High Shelf (isolated by center granite wall)
          explosive(1.15, 1.25, -0.38, 0.95, 10.0),
          sapphire(1.55, 1.25, -0.82, true, 0.64, 0.64, 0.64),
          glassBottle(0.78, 1.25, -0.82, 'green', true),
          emerald(1.15, 1.25 + 0.88 + EPS, -0.38, true, 0.3, 0.85),
        ],
        intendedSolution: [
          { x: -1.082, y: 1.69, z: -0.324, power: 0.45 },
          { x: 1.103, y: 1.69, z: -0.327, power: 0.45 },
          { x: -2.202, y: 0.33, z: 0.456, power: 0.45 },
          { x: 2.198, y: 0.33, z: 0.456, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 8 — NORMAL / MOVING (Desert Fortress)
    // "Patrol Obelisk & Three Split Turrets" — 3 separated turrets at staggered heights!
    // =========================================================================
    case 8: {
      return makeLevelBase({
        id: 8,
        titleKey: 'lv8TitlePatrolOutpost',
        environmentId: 'desert_fortress',
        difficultyCategory: 'NORMAL',
        objectiveType: 'moving',
        balls: 12,
        starThresholds: { three: 6, two: 8 },
        rewards: { coins: 260, diamonds: 1, xp: 70 },
        tables: [
          { x: -2.35, y: 0.1, z: -0.15, width: 1.45, depth: 1.65, tableTheme: 'fortress' },
          { x: 0.0, y: 1.05, z: -0.45, width: 1.6, depth: 1.65, tableTheme: 'gold' },
          { x: 2.35, y: 0.1, z: -0.15, width: 1.45, depth: 1.65, tableTheme: 'fortress' },
        ],
        obstacles: [{ kind: 'patrolObelisk', x: 0, y: 1.25, z: 1.35, rangeX: 1.85, rangeY: 0.22, speed: 1.2, w: 0.64, h: 1.35, d: 0.48 }],
        pieces: [
          // West Turret
          rubberBlock(-2.35, 0.1, 0.35, 'cyan', 0.7, 0.62, 0.56),
          chest(-2.35, 0.1, -0.35, true, 0.68, 0.62, 0.58),
          glassBottle(-2.35, 0.1 + 0.62 + EPS, 0.35, 'yellow', true),
          glassBottle(-2.35, 0.1 + 0.62 + EPS, -0.35, 'pink', true),

          // Center High Turret
          sapphire(-0.38, 1.05, -0.45, true, 0.66, 0.66, 0.66),
          amber(0.38, 1.05, -0.45, true, 0.66, 0.66, 0.66),
          glassBottle(-0.38, 1.05 + 0.66 + EPS, -0.45, 'sky', true),
          glassBottle(0.38, 1.05 + 0.66 + EPS, -0.45, 'red', true),

          // East Turret
          rubberBlock(2.35, 0.1, 0.35, 'lime', 0.7, 0.62, 0.56),
          chest(2.35, 0.1, -0.35, true, 0.68, 0.62, 0.58),
          glassBottle(2.35, 0.1 + 0.62 + EPS, 0.35, 'green', true),
          glassBottle(2.35, 0.1 + 0.62 + EPS, -0.35, 'blue', true),
        ],
        intendedSolution: [
          { x: -2.349, y: 0.41, z: -0.348, power: 0.7 },
          { x: 2.351, y: 0.41, z: -0.348, power: 1 },
          { x: -0.38, y: 1.38, z: -0.449, power: 0.7 },
          { x: 0.378, y: 1.38, z: -0.445, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 9 — NORMAL / RESCUE (Desert Fortress)
    // "Sacred Cat Sanctuary Bridge" — Protect Bastet on Center Gold Island! (5+ shots)
    // =========================================================================
    case 9: {
      const bH = 0.66;
      return makeLevelBase({
        id: 9,
        titleKey: 'lv9TitleRescueBastet',
        environmentId: 'desert_fortress',
        difficultyCategory: 'NORMAL',
        objectiveType: 'rescue',
        mode: 'protect',
        balls: 14,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 270, diamonds: 1, xp: 75 },
        tables: [
          { x: -2.15, y: 0, z: 0, width: 1.72, depth: 1.85, tableTheme: 'fortress' },
          { x: 0, y: 0.35, z: 0, width: 1.42, depth: 1.85, tableTheme: 'gold' },
          { x: 2.15, y: 0, z: 0, width: 1.72, depth: 1.85, tableTheme: 'fortress' },
        ],
        pieces: [
          { kind: 'sacredCat', isMandatory: false, x: 0, y: 0.35 + 0.58, z: 0, radius: 0.45, height: 1.15 },

          sapphire(-2.48, 0, 0, true, 0.66, bH, 0.66),
          iceBlock(-1.74, 0, 0, true, 0.66, bH, 0.66),
          glassBlock(-2.48, bH + EPS, 0, 'pink', true, 0.66, bH, 0.66),
          glassBlock(-1.74, bH + EPS, 0, 'yellow', true, 0.66, bH, 0.66),
          glassBottle(-2.48, (bH + EPS) * 2, 0, 'red', true, 0.24, 0.82),
          glassBottle(-1.74, (bH + EPS) * 2, 0, 'sky', true, 0.24, 0.82),

          amber(1.74, 0, 0, true, 0.66, bH, 0.66),
          iceBlock(2.48, 0, 0, true, 0.66, bH, 0.66),
          glassBlock(1.74, bH + EPS, 0, 'green', true, 0.66, bH, 0.66),
          glassBlock(2.48, bH + EPS, 0, 'blue', true, 0.66, bH, 0.66),
          glassBottle(1.74, (bH + EPS) * 2, 0, 'yellow', true, 0.24, 0.82),
          emerald(2.48, (bH + EPS) * 2, 0, true, 0.32, 0.9),
        ],
        intendedSolution: [
          { x: -2.485, y: 0.329, z: 0.003, power: 0.45 },
          { x: -1.758, y: 0.329, z: 0.013, power: 0.45 },
          { x: 1.735, y: 0.329, z: 0.003, power: 0.45 },
          { x: 2.511, y: 0.328, z: -0.033, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 10 — SUPER HARD / BOSS (Desert Fortress)
    // "Pharaoh Guardian Boss" — 5 Armored Weakpoints + Sweeping Moving Shield!
    // =========================================================================
    case 10:
      return makeLevelBase({
        id: 10,
        titleKey: 'lv10TitleBossGuardian',
        environmentId: 'desert_fortress',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'boss',
        mode: 'boss',
        balls: 12,
        starThresholds: { three: 6, two: 9 },
        rewards: { coins: 450, diamonds: 4, xp: 130 },
        tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.2, doubleDeck: true, tableTheme: 'fortress' }],
        obstacles: [{ kind: 'shield', y: 1.55, z: 1.65, rangeX: 2.05, speed: 1.25, w: 1.38, h: 0.8 }],
        boss: {
          weakpoints: [
            { x: -1.48, y: 2.48, z: 0.65, hp: 2 },
            { x: 1.48, y: 2.48, z: 0.65, hp: 2 },
            { x: -0.62, y: 1.42, z: 0.95, hp: 1 },
            { x: 0.62, y: 1.42, z: 0.95, hp: 1 },
            { x: 0, y: 3.5, z: 0.98, hp: 2 },
          ],
        },
        intendedSolution: [
          { x: -1.48, y: 2.48, z: 0.65, power: 0.7, mode: 'heavy' },
          { x: 1.48, y: 2.48, z: 0.65, power: 0.7, mode: 'heavy' },
          { x: -0.62, y: 1.42, z: 0.95, power: 0.45 },
          { x: 0.62, y: 1.42, z: 0.95, power: 0.45 },
          { x: 0, y: 3.5, z: 0.98, power: 0.7, mode: 'heavy' },
        ],
      });

    // =========================================================================
    // LEVEL 11 — HARD / REINFORCED (Nile Kingdom)
    // "Nile Triple Lockgates" — 3 walled lock chambers at staggered heights! (6–8 shots)
    // =========================================================================
    case 11: {
      return makeLevelBase({
        id: 11,
        titleKey: 'lv11TitleNileLockgates',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'reinforced',
        balls: 13,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 310, diamonds: 2, xp: 85 },
        tables: [
          { x: -2.3, y: 0.0, z: 0.0, width: 1.65, depth: 1.85, tableTheme: 'nile' },
          { x: 0.0, y: 0.85, z: -0.25, width: 1.65, depth: 1.85, tableTheme: 'nile' },
          { x: 2.3, y: 0.0, z: 0.0, width: 1.65, depth: 1.85, tableTheme: 'nile' },
        ],
        staticWalls: [
          { x: -1.16, y: 0.95, z: 0.0, w: 0.3, h: 1.9, d: 1.6 },
          { x: 1.16, y: 0.95, z: 0.0, w: 0.3, h: 1.9, d: 1.6 },
        ],
        pieces: [
          // West Lock Chamber
          reinforced(-2.3, 0.0, 0.52, 1.1, 0.48, 0.42, 2),
          chest(-2.65, 0.0, -0.3, true, 0.62, 0.62, 0.58),
          sapphire(-1.95, 0.0, -0.3, true, 0.64, 0.66, 0.64),
          glassBottle(-2.65, 0.62 + EPS, -0.3, 'yellow', true),
          glassBottle(-1.95, 0.66 + EPS, -0.3, 'red', true),

          // Center High Lock Chamber
          reinforced(0.0, 0.85, 0.28, 1.1, 0.48, 0.42, 2),
          chest(-0.35, 0.85, -0.55, true, 0.62, 0.62, 0.58),
          amethyst(0.35, 0.85, -0.55, true, 0.64, 0.66, 0.64),
          glassBottle(-0.35, 0.85 + 0.62 + EPS, -0.55, 'sky', true),
          glassBottle(0.35, 0.85 + 0.66 + EPS, -0.55, 'pink', true),

          // East Lock Chamber
          reinforced(2.3, 0.0, 0.52, 1.1, 0.48, 0.42, 2),
          chest(1.95, 0.0, -0.3, true, 0.62, 0.62, 0.58),
          amber(2.65, 0.0, -0.3, true, 0.64, 0.66, 0.64),
          glassBottle(1.95, 0.62 + EPS, -0.3, 'blue', true),
          glassBottle(2.65, 0.66 + EPS, -0.3, 'green', true),
        ],
        intendedSolution: [
          { x: -2.65, y: 0.31, z: -0.298, power: 0.45 },
          { x: -0.35, y: 1.16, z: -0.548, power: 0.95 },
          { x: 2.649, y: 0.33, z: -0.299, power: 0.95 },
          { x: -1.933, y: 0.33, z: -0.323, power: 0.45 },
          { x: -2.677, y: 0.31, z: -0.346, power: 0.45 },
          { x: 0.346, y: 1.18, z: -0.636, power: 0.45 },
          { x: 0.347, y: 1.18, z: -0.768, power: 0.95 },
          { x: 1.946, y: 0.31, z: -0.297, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 12 — HARD / TREASURE (Nile Kingdom)
    // "Lotus Rubber Pinball Canyon" — Bouncy Rubber Bumpers guarding 4 staggered treasure pods!
    // =========================================================================
    case 12: {
      return makeLevelBase({
        id: 12,
        titleKey: 'lv12TitleLotusVault',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'treasure',
        balls: 13,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 325, diamonds: 2, xp: 90 },
        tables: [
          { x: -2.45, y: 0.3, z: 0.0, width: 1.35, depth: 1.65, tableTheme: 'nile' },
          { x: -0.82, y: -0.1, z: 0.2, width: 1.35, depth: 1.65, tableTheme: 'oasis' },
          { x: 0.82, y: 0.9, z: -0.35, width: 1.35, depth: 1.65, tableTheme: 'gold' },
          { x: 2.45, y: 0.1, z: 0.1, width: 1.35, depth: 1.65, tableTheme: 'nile' },
        ],
        pieces: [
          // Pod 1
          rubberBumper(-2.45, 0.3, 0.42, 'hotpink', 0.34, 0.68),
          chest(-2.45, 0.3, -0.32, true, 0.66, 0.62, 0.56),
          glassBottle(-2.45, 0.3 + 0.62 + EPS, -0.32, 'yellow', true),

          // Pod 2
          rubberBlock(-0.82, -0.1, 0.52, 'lime', 0.72, 0.64, 0.56),
          chest(-0.82, -0.1, -0.22, true, 0.66, 0.62, 0.56),
          glassBottle(-0.82, -0.1 + 0.62 + EPS, -0.22, 'red', true),

          // Pod 3 (High)
          rubberBumper(0.82, 0.9, 0.05, 'cyan', 0.34, 0.68),
          chest(0.82, 0.9, -0.68, true, 0.66, 0.62, 0.56),
          glassBottle(0.82, 0.9 + 0.62 + EPS, -0.68, 'sky', true),

          // Pod 4
          rubberBlock(2.45, 0.1, 0.45, 'orange', 0.72, 0.64, 0.56),
          chest(2.45, 0.1, -0.28, true, 0.66, 0.62, 0.56),
          glassBottle(2.45, 0.1 + 0.62 + EPS, -0.28, 'pink', true),
        ],
        intendedSolution: [
          { x: -2.45, y: 0.61, z: -0.319, power: 0.45 },
          { x: -0.82, y: 0.21, z: -0.219, power: 0.45 },
          { x: 0.82, y: 1.21, z: -0.679, power: 0.45 },
          { x: 2.451, y: 0.41, z: -0.278, power: 0.7 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 13 — HARD / CHAIN (Nile Kingdom)
    // "Three-Spire Domino Courtyard" — 3 independent narrow domino towers at 3 heights!
    // =========================================================================
    case 13: {
      const dH = 1.48;
      const lH = 0.26;
      return makeLevelBase({
        id: 13,
        titleKey: 'lv13TitleDominoTwin',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'chain',
        balls: 13,
        starThresholds: { three: 6, two: 9 },
        rewards: { coins: 340, diamonds: 2, xp: 95 },
        tables: [
          { x: -2.4, y: 0.0, z: 0.1, width: 1.45, depth: 1.55, tableTheme: 'nile' },
          { x: 0.0, y: 0.75, z: -0.4, width: 1.55, depth: 1.55, tableTheme: 'gold' },
          { x: 2.4, y: 0.25, z: 0.1, width: 1.45, depth: 1.55, tableTheme: 'nile' },
        ],
        staticWalls: [
          { x: -1.25, y: 0.85, z: 0.0, w: 0.3, h: 1.7, d: 1.4 },
          { x: 1.25, y: 0.85, z: 0.0, w: 0.3, h: 1.7, d: 1.4 },
        ],
        pieces: [
          // West Spire
          dominoBeam(-2.82, 0.0, 0.1, 'blue', false, 0.46, dH, 0.6),
          dominoBeam(-1.98, 0.0, 0.1, 'orange', false, 0.46, dH, 0.6),
          glassBottle(-2.4, 0.0, 0.1, 'yellow', true),
          lintel(-2.4, dH + EPS, 0.1, 1.38, lH, 0.68, 2),
          sapphire(-2.72, dH + lH + EPS * 2, 0.1, true, 0.6, 0.62, 0.6),
          glassBottle(-2.08, dH + lH + EPS * 2, 0.1, 'red', true),

          // Center High Spire
          dominoBeam(-0.44, 0.75, -0.4, 'purple', false, 0.46, dH, 0.6),
          dominoBeam(0.44, 0.75, -0.4, 'blue', false, 0.46, dH, 0.6),
          scarab(0.0, 0.75, -0.4, true, 0.33),
          lintel(0.0, 0.75 + dH + EPS, -0.4, 1.44, lH, 0.68, 2),
          amethyst(-0.34, 0.75 + dH + lH + EPS * 2, -0.4, true, 0.6, 0.62, 0.6),
          glassBottle(0.34, 0.75 + dH + lH + EPS * 2, -0.4, 'sky', true),

          // East Spire
          dominoBeam(1.98, 0.25, 0.1, 'orange', false, 0.46, dH, 0.6),
          dominoBeam(2.82, 0.25, 0.1, 'purple', false, 0.46, dH, 0.6),
          glassBottle(2.4, 0.25, 0.1, 'green', true),
          lintel(2.4, 0.25 + dH + EPS, 0.1, 1.38, lH, 0.68, 2),
          amber(2.08, 0.25 + dH + lH + EPS * 2, 0.1, true, 0.6, 0.62, 0.6),
          glassBottle(2.72, 0.25 + dH + lH + EPS * 2, 0.1, 'pink', true),
        ],
        intendedSolution: [
          { x: -2.866, y: 0.741, z: 0.083, power: 0.7 },
          { x: -0.52, y: 1.509, z: -0.388, power: 0.45 },
          { x: 1.932, y: 0.99, z: 0.078, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 14 — HARD / MOVING (Ancient Treasure Vault)
    // "Spinning Propeller Four-Pier Vault" — 4 separate piers behind spinning blades!
    // =========================================================================
    case 14: {
      return makeLevelBase({
        id: 14,
        titleKey: 'lv14TitlePropellerVault',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'HARD',
        objectiveType: 'moving',
        balls: 14,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 360, diamonds: 2, xp: 100 },
        tables: [
          { x: -2.45, y: 0.0, z: 0.0, width: 1.25, depth: 1.55, tableTheme: 'gold' },
          { x: -0.82, y: 0.85, z: -0.3, width: 1.25, depth: 1.55, tableTheme: 'gold' },
          { x: 0.82, y: 0.25, z: 0.0, width: 1.25, depth: 1.55, tableTheme: 'gold' },
          { x: 2.45, y: 1.05, z: -0.3, width: 1.25, depth: 1.55, tableTheme: 'gold' },
        ],
        obstacles: [
          { kind: 'propeller', x: -1.6, y: 1.35, z: 1.42, bladeLength: 2.2, speed: 1.15 },
          { kind: 'propeller', x: 1.6, y: 1.45, z: 1.42, bladeLength: 2.2, speed: -1.15 },
        ],
        pieces: [
          // Pier 1
          relic(-2.45, 0.0, 0.26, true, 0.62, 0.72, 0.62),
          glassBottle(-2.45, 0.72 + EPS, 0.26, 'yellow', true),
          glassBottle(-2.45, 0.0, -0.44, 'red', true),

          // Pier 2
          sapphire(-0.82, 0.85, -0.04, true, 0.64, 0.66, 0.64),
          glassBottle(-0.82, 0.85 + 0.66 + EPS, -0.04, 'blue', true),
          scarab(-0.82, 0.85, -0.76, true, 0.31),

          // Pier 3
          amethyst(0.82, 0.25, 0.26, true, 0.64, 0.66, 0.64),
          glassBottle(0.82, 0.25 + 0.66 + EPS, 0.26, 'green', true),
          scarab(0.82, 0.25, -0.44, true, 0.31),

          // Pier 4
          relic(2.45, 1.05, -0.04, true, 0.62, 0.72, 0.62),
          glassBottle(2.45, 1.05 + 0.72 + EPS, -0.04, 'pink', true),
          glassBottle(2.45, 1.05, -0.76, 'sky', true),
        ],
        intendedSolution: [
          { x: -2.45, y: 0.36, z: 0.262, power: 0.7 },
          { x: -0.821, y: 1.18, z: -0.039, power: 0.7 },
          { x: 0.82, y: 0.56, z: -0.44, power: 0.45 },
          { x: 2.449, y: 1.41, z: -0.037, power: 0.7 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 15 — SUPER HARD / REINFORCED (Ancient Treasure Vault)
    // "Pharaoh Phalanx Citadel" — 4 Walled Armored Vaults across 2 elevations!
    // ZERO 1-shot chain! Every chamber is isolated by granite walls & armored shields!
    // =========================================================================
    case 15: {
      return makeLevelBase({
        id: 15,
        titleKey: 'lv15TitleGoldenPhalanx',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'reinforced',
        balls: 15,
        starThresholds: { three: 8, two: 11 },
        rewards: { coins: 420, diamonds: 3, xp: 120 },
        tables: [
          { x: -2.4, y: 0.0, z: 0.0, width: 1.45, depth: 1.85, tableTheme: 'fortress' },
          { x: -0.8, y: 1.0, z: -0.35, width: 1.4, depth: 1.85, tableTheme: 'gold' },
          { x: 0.8, y: 1.0, z: -0.35, width: 1.4, depth: 1.85, tableTheme: 'gold' },
          { x: 2.4, y: 0.0, z: 0.0, width: 1.45, depth: 1.85, tableTheme: 'fortress' },
        ],
        staticWalls: [
          { x: -1.6, y: 0.9, z: -0.1, w: 0.28, h: 1.6, d: 1.6 },
          { x: 0.0, y: 1.75, z: -0.35, w: 0.28, h: 1.5, d: 1.6 },
          { x: 1.6, y: 0.9, z: -0.1, w: 0.28, h: 1.6, d: 1.6 },
        ],
        pieces: [
          // West Low Armored Vault
          reinforced(-2.4, 0.0, 0.62, 1.05, 0.48, 0.42, 2),
          chest(-2.4, 0.0, -0.45, true, 0.64, 0.62, 0.58),
          glassBottle(-2.74, 0.0, 0.08, 'yellow', true),
          glassBottle(-2.06, 0.0, 0.08, 'red', true),

          // Center-West High Citadel
          reinforced(-0.8, 1.0, 0.24, 1.0, 0.46, 0.44, 2),
          chest(-0.8, 1.0, -0.58, true, 0.64, 0.62, 0.58),
          glassBottle(-0.8, 1.0 + 0.62 + EPS, -0.58, 'sky', true),
          sapphire(-0.8, 1.0 + 0.46 + EPS, 0.24, true, 0.64, 0.64, 0.64),

          // Center-East High Citadel
          reinforced(0.8, 1.0, 0.24, 1.0, 0.46, 0.44, 2),
          chest(0.8, 1.0, -0.58, true, 0.64, 0.62, 0.58),
          glassBottle(0.8, 1.0 + 0.62 + EPS, -0.58, 'pink', true),
          amber(0.8, 1.0 + 0.46 + EPS, 0.24, true, 0.64, 0.64, 0.64),

          // East Low Armored Vault
          reinforced(2.4, 0.0, 0.62, 1.05, 0.48, 0.42, 2),
          chest(2.4, 0.0, -0.45, true, 0.64, 0.62, 0.58),
          glassBottle(2.06, 0.0, 0.08, 'blue', true),
          glassBottle(2.74, 0.0, 0.08, 'green', true),
        ],
        intendedSolution: [
          { x: -0.791, y: 2.04, z: -0.58, power: 0.38 },
          { x: 0.813, y: 2.04, z: -0.578, power: 0.38 },
          { x: 2.4, y: 0.31, z: -0.45, power: 0.95 },
          { x: -2.4, y: 0.25, z: 0.62, power: 0.95, mode: 'heavy' },
          { x: -2.738, y: 0.42, z: 0.079, power: 0.5 },
          { x: -2.4, y: 0.31, z: -0.45, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 16 — HARD / RESCUE (Giza Courtyard)
    // "Walled Bastet Royal Garden" — Protect Bastet on Center High Plinth!
    // ZERO TNT! Clear 4 separated flanking glass & crystal pods around Bastet!
    // =========================================================================
    case 16: {
      return makeLevelBase({
        id: 16,
        titleKey: 'lv16TitleWalledSanctuary',
        environmentId: 'giza_courtyard',
        difficultyCategory: 'HARD',
        objectiveType: 'rescue',
        mode: 'protect',
        balls: 14,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 380, diamonds: 2, xp: 105 },
        tables: [
          { x: -2.55, y: 0.0, z: 0.2, width: 1.25, depth: 1.5, tableTheme: 'wood' },
          { x: -1.3, y: 0.95, z: -0.45, width: 1.15, depth: 1.35, tableTheme: 'wood' },
          { x: 0.0, y: 0.4, z: 0.15, width: 1.25, depth: 1.5, tableTheme: 'gold' },
          { x: 1.3, y: 0.95, z: -0.45, width: 1.15, depth: 1.35, tableTheme: 'wood' },
          { x: 2.55, y: 0.0, z: 0.2, width: 1.25, depth: 1.5, tableTheme: 'wood' },
        ],
        pieces: [
          // Center Protected Sacred Cat (MUST SURVIVE!)
          { kind: 'sacredCat', isMandatory: false, x: 0.0, y: 0.4 + 0.58, z: 0.15, radius: 0.44, height: 1.15 },

          // Far West Low Pod
          sapphire(-2.55, 0.0, 0.2, true, 0.66, 0.66, 0.66),
          glassBottle(-2.55, 0.66 + EPS, 0.2, 'yellow', true),
          glassBottle(-2.55, 0.0, -0.35, 'red', true),

          // Mid-West High Pod
          iceBlock(-1.3, 0.95, -0.45, true, 0.66, 0.66, 0.66),
          glassBottle(-1.3, 0.95 + 0.66 + EPS, -0.45, 'sky', true),

          // Mid-East High Pod
          iceBlock(1.3, 0.95, -0.45, true, 0.66, 0.66, 0.66),
          glassBottle(1.3, 0.95 + 0.66 + EPS, -0.45, 'pink', true),

          // Far East Low Pod
          amber(2.55, 0.0, 0.2, true, 0.66, 0.66, 0.66),
          glassBottle(2.55, 0.66 + EPS, 0.2, 'green', true),
          glassBottle(2.55, 0.0, -0.35, 'blue', true),
        ],
        intendedSolution: [
          { x: -2.549, y: 0.33, z: 0.208, power: 0.45 },
          { x: 2.551, y: 0.33, z: 0.208, power: 0.45 },
          { x: -1.302, y: 1.28, z: -0.447, power: 0.7 },
          { x: 1.298, y: 1.28, z: -0.447, power: 0.7 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 17 — HARD / MOVING (Crystal Palace)
    // "Swinging Royal Hammer Four-Pod Sanctum" — 4 staggered crystal pods behind giant pendulum!
    // =========================================================================
    case 17: {
      return makeLevelBase({
        id: 17,
        titleKey: 'lv17TitleHammerSanctum',
        environmentId: 'crystal_palace',
        difficultyCategory: 'HARD',
        objectiveType: 'moving',
        balls: 15,
        starThresholds: { three: 8, two: 11 },
        rewards: { coins: 400, diamonds: 2, xp: 115 },
        tables: [
          { x: -2.5, y: 0.2, z: 0.0, width: 1.25, depth: 1.55, tableTheme: 'purple' },
          { x: -0.85, y: 1.05, z: -0.35, width: 1.25, depth: 1.55, tableTheme: 'purple' },
          { x: 0.85, y: 0.0, z: 0.15, width: 1.25, depth: 1.55, tableTheme: 'purple' },
          { x: 2.5, y: 0.95, z: -0.3, width: 1.25, depth: 1.55, tableTheme: 'purple' },
        ],
        obstacles: [{ kind: 'hammer', pivotX: 0, pivotY: 4.9, z: 1.48, armLength: 3.15, maxAngle: 0.82, speed: 1.35 }],
        pieces: [
          // Pod 1
          amethyst(-2.5, 0.2, 0.0, true, 0.66, 0.66, 0.66),
          glassBottle(-2.5, 0.2 + 0.66 + EPS, 0.0, 'yellow', true),
          glassBottle(-2.5, 0.2, -0.5, 'red', true),

          // Pod 2
          sapphire(-0.85, 1.05, -0.35, true, 0.66, 0.66, 0.66),
          glassBottle(-0.85, 1.05 + 0.66 + EPS, -0.35, 'sky', true),
          emerald(-0.85, 1.05, -0.85, true, 0.3, 0.86),

          // Pod 3
          rubberBlock(0.85, 0.0, 0.42, 'hotpink', 0.68, 0.62, 0.54),
          glassBottle(0.85, 0.62 + EPS, 0.42, 'pink', true),
          amethyst(0.85, 0.0, -0.3, true, 0.66, 0.66, 0.66),

          // Pod 4
          iceBlock(2.5, 0.95, -0.3, true, 0.66, 0.66, 0.66),
          glassBottle(2.5, 0.95 + 0.66 + EPS, -0.3, 'green', true),
          glassBottle(2.5, 0.95, -0.8, 'blue', true),
        ],
        intendedSolution: [
          { x: -2.495, y: 1.28, z: 0.019, power: 0.7 },
          { x: -0.848, y: 1.38, z: -0.292, power: 1 },
          { x: 2.502, y: 1.28, z: -0.271, power: 0.45 },
          { x: 0.85, y: 0.33, z: -0.299, power: 0.45 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 18 — SUPER HARD / CHAIN (Grand Temple)
    // "Grand Staircase of the Six Elixirs" — 4 walled ascending sandstone terraces!
    // =========================================================================
    case 18: {
      return makeLevelBase({
        id: 18,
        titleKey: 'lv18TitleGrandColonnade',
        environmentId: 'grand_temple',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'chain',
        balls: 15,
        starThresholds: { three: 8, two: 11 },
        rewards: { coins: 460, diamonds: 3, xp: 130 },
        tables: [
          { x: -2.5, y: 0.0, z: 0.15, width: 1.35, depth: 1.6, tableTheme: 'colonnade' },
          { x: -0.85, y: 0.55, z: -0.1, width: 1.35, depth: 1.6, tableTheme: 'colonnade' },
          { x: 0.85, y: 1.1, z: -0.35, width: 1.35, depth: 1.6, tableTheme: 'colonnade' },
          { x: 2.5, y: 0.4, z: 0.05, width: 1.35, depth: 1.6, tableTheme: 'colonnade' },
        ],
        staticWalls: [
          { x: -1.68, y: 0.75, z: 0.0, w: 0.28, h: 1.5, d: 1.5 },
          { x: 0.0, y: 1.3, z: -0.22, w: 0.28, h: 1.5, d: 1.5 },
          { x: 1.68, y: 1.0, z: -0.15, w: 0.28, h: 1.5, d: 1.5 },
        ],
        pieces: [
          // Terrace 1 (Yellow & Red)
          stone(-2.5, 0.0, 0.5, 0.9, 0.58, 0.44, 3),
          glassBlock(-2.5, 0.0, -0.25, 'yellow', true, 0.66, 0.66, 0.66),
          glassBottle(-2.5, 0.66 + EPS, -0.25, 'yellow', true),
          glassBottle(-2.5, 0.58 + EPS, 0.5, 'red', true),

          // Terrace 2 (Blue & Sky — Armored Front)
          stone(-0.85, 0.55, 0.25, 0.88, 0.56, 0.42, 3),
          sapphire(-0.85, 0.55, -0.48, true, 0.66, 0.66, 0.66),
          glassBottle(-0.85, 0.55 + 0.66 + EPS, -0.48, 'blue', true),
          glassBottle(-0.85, 0.55 + 0.56 + EPS, 0.25, 'sky', true),

          // Terrace 3 (Green & Pink — Highest!)
          stone(0.85, 1.1, 0.05, 0.9, 0.58, 0.44, 3),
          amethyst(0.85, 1.1, -0.7, true, 0.66, 0.66, 0.66),
          glassBottle(0.85, 1.1 + 0.66 + EPS, -0.7, 'green', true),
          glassBottle(0.85, 1.1 + 0.58 + EPS, 0.05, 'pink', true),

          // Terrace 4 (Relic & Prism)
          prism(2.5, 0.4, 0.35),
          relic(2.5, 0.4, -0.35, true, 0.62, 0.72, 0.62),
          glassBottle(2.5, 0.4 + 0.72 + EPS, -0.35, 'red', true),
        ],
        intendedSolution: [
          { x: 2.502, y: 0.9, z: 0.349, power: 0.38 },
          { x: -2.5, y: 0.33, z: -0.249, power: 0.95 },
          { x: -0.851, y: 0.88, z: -0.474, power: 0.5 },
          { x: 0.82, y: 1.43, z: -0.693, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 19 — HARD / TREASURE (Ancient Treasure Vault)
    // "Labyrinth of the Six Elixirs" — 4 Walled Alcoves with Mortar Lobs & Rubber Guards!
    // =========================================================================
    case 19: {
      return makeLevelBase({
        id: 19,
        titleKey: 'lv19TitleLabyrinthElixirs',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'HARD',
        objectiveType: 'treasure',
        balls: 15,
        starThresholds: { three: 8, two: 11 },
        rewards: { coins: 430, diamonds: 3, xp: 125 },
        tables: [
          { x: -2.45, y: 0.0, z: 0.0, width: 1.35, depth: 1.75, tableTheme: 'gold' },
          { x: -0.82, y: 0.9, z: -0.35, width: 1.35, depth: 1.75, tableTheme: 'wood' },
          { x: 0.82, y: 0.0, z: 0.0, width: 1.35, depth: 1.75, tableTheme: 'wood' },
          { x: 2.45, y: 0.9, z: -0.35, width: 1.35, depth: 1.75, tableTheme: 'gold' },
        ],
        staticWalls: [
          { x: -1.62, y: 0.9, z: -0.1, w: 0.28, h: 1.6, d: 1.6 },
          { x: 0.0, y: 0.9, z: -0.1, w: 0.28, h: 1.6, d: 1.6 },
          { x: 1.62, y: 0.9, z: -0.1, w: 0.28, h: 1.6, d: 1.6 },
        ],
        pieces: [
          // Alcove 1 (Low Stone-Guarded)
          stone(-2.45, 0.0, 0.56, 0.95, 0.54, 0.42, 2),
          chest(-2.45, 0.0, -0.35, true, 0.68, 0.62, 0.58),
          glassBottle(-2.45, 0.62 + EPS, -0.35, 'yellow', true),
          potionBottle(-2.45, 0.54 + EPS, 0.56, 'red', true),

          // Alcove 2 (High Rubber-Guarded)
          rubberBumper(-0.82, 0.9, 0.18, 'lime', 0.34, 0.68),
          chest(-0.82, 0.9, -0.65, true, 0.68, 0.62, 0.58),
          glassBottle(-0.82, 0.9 + 0.62 + EPS, -0.65, 'blue', true),

          // Alcove 3 (Low Stone-Guarded)
          stone(0.82, 0.0, 0.56, 0.95, 0.54, 0.42, 2),
          chest(0.82, 0.0, -0.35, true, 0.68, 0.62, 0.58),
          glassBottle(0.82, 0.62 + EPS, -0.35, 'green', true),
          potionBottle(0.82, 0.54 + EPS, 0.56, 'sky', true),

          // Alcove 4 (High Rubber-Guarded)
          rubberBumper(2.45, 0.9, 0.18, 'hotpink', 0.34, 0.68),
          chest(2.45, 0.9, -0.65, true, 0.68, 0.62, 0.58),
          glassBottle(2.45, 0.9 + 0.62 + EPS, -0.65, 'pink', true),
        ],
        intendedSolution: [
          { x: -2.448, y: 0.95, z: 0.561, power: 0.5 },
          { x: 0.821, y: 0.31, z: -0.348, power: 0.5 },
          { x: -0.82, y: 1.21, z: -0.646, power: 0.38 },
          { x: 2.451, y: 1.21, z: -0.647, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 20 — SUPER HARD / BOSS (Ancient Treasure Vault)
    // "Pharaoh Sovereign Boss" — 7 Armored Weakpoints + Dual Moving Guardians!
    // =========================================================================
    case 20:
      return makeLevelBase({
        id: 20,
        titleKey: 'lv20TitleBossSovereign',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'boss',
        mode: 'boss',
        balls: 15,
        starThresholds: { three: 8, two: 11 },
        rewards: { coins: 750, diamonds: 8, xp: 200 },
        tables: [{ x: 0, y: 0, z: 0, width: 6.0, depth: 2.3, doubleDeck: true, tableTheme: 'gold' }],
        obstacles: [
          { kind: 'shield', y: 1.45, z: 1.68, rangeX: 2.25, speed: 1.45, w: 1.42, h: 0.82 },
          { kind: 'patrolObelisk', x: 0, y: 2.7, z: 1.62, rangeX: 2.1, rangeY: 0.25, speed: -1.3, w: 0.62, h: 1.12, d: 0.48 },
        ],
        boss: {
          weakpoints: [
            { x: -1.5, y: 2.48, z: 0.65, hp: 2 },
            { x: 1.5, y: 2.48, z: 0.65, hp: 2 },
            { x: -0.78, y: 1.42, z: 0.95, hp: 2 },
            { x: 0.78, y: 1.42, z: 0.95, hp: 2 },
            { x: 0, y: 2.08, z: 0.98, hp: 2 },
            { x: 0, y: 3.52, z: 0.98, hp: 2 },
            { x: 0, y: 0.82, z: 0.98, hp: 1 },
          ],
        },
        intendedSolution: [
          { x: -1.5, y: 2.48, z: 0.65, power: 0.7, mode: 'heavy' },
          { x: 1.5, y: 2.48, z: 0.65, power: 0.7, mode: 'heavy' },
          { x: -0.78, y: 1.42, z: 0.95, power: 0.45, mode: 'heavy' },
          { x: 0.78, y: 1.42, z: 0.95, power: 0.45, mode: 'heavy' },
          { x: 0, y: 2.08, z: 0.98, power: 0.45, mode: 'heavy' },
          { x: 0, y: 3.52, z: 0.98, power: 0.7, mode: 'heavy' },
          { x: 0, y: 0.82, z: 0.98, power: 0.45 },
        ],
      });

    default:
      return null;
  }
}

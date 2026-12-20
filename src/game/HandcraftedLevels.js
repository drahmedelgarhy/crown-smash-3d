/**
 * EGYSMASH — Handcrafted Validated Multi-Shot Architectural Levels (Levels 2–20)
 * (Level 1 & Level 86 remain preserved verbatim in Levels.js.)
 *
 * Design principles:
 *  - Every level has a genuinely distinct 3D architectural silhouette & physics puzzle mechanic
 *    (multi-tier column archways, 6-color crystal-clear glass bottle galleries, bouncy rubber
 *    blocks & pinball bumpers, translucent ice cathedrals, twin domino skyscrapers, triple
 *    floating piers, swinging hammers, spinning propellers, armored bastions, and colossal bosses).
 *  - True multi-shot physics progression (16–26+ interlocking pieces, 5–9 tactical shots —
 *    levels NEVER collapse in 2–3 lucky hits!).
 *  - Vibrant 6-color clear glass elixir palette: yellow, red, blue, green, sky, pink (+ amethyst, amber).
 *  - Strictly STATIC foundations, exact mathematical stacking clearances (+0.002m), and
 *    100% verified headless cannon-es solvability via LevelValidator.js.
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

function glassBottle(x, baseY, z, glassColor, isMandatory = true, radius = 0.27, height = 0.86) {
  return { kind: 'glassBottle', glassColor, isMandatory, x, y: baseY + height / 2 + EPS, z, radius, height };
}

function potionBottle(x, baseY, z, potionColor, isMandatory = true, radius = 0.28, height = 0.84) {
  return { kind: 'potionBottle', potionColor, isMandatory, x, y: baseY + height / 2 + EPS, z, radius, height };
}

function glassBlock(x, baseY, z, glassColor, isMandatory = true, w = 0.72, h = 0.68, d = 0.7) {
  return { kind: 'glassBlock', glassColor, isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function iceBlock(x, baseY, z, isMandatory = true, w = 0.72, h = 0.66, d = 0.7) {
  return { kind: 'iceBlock', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function rubberBlock(x, baseY, z, rubberColor = 'lime', w = 0.78, h = 0.68, d = 0.7) {
  return { kind: 'rubberBlock', rubberColor, isMandatory: false, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function rubberBumper(x, baseY, z, rubberColor = 'hotpink', radius = 0.36, height = 0.72) {
  return { kind: 'rubberBumper', rubberColor, isMandatory: false, x, y: baseY + height / 2 + EPS, z, radius, height };
}

function pillar(x, baseY, z, height = 1.24, radius = 0.26, hp = 3) {
  return { kind: 'pillar', isMandatory: false, x, y: baseY + height / 2 + EPS, z, radius, height, hp };
}

function lintel(x, baseY, z, w = 1.9, h = 0.28, d = 0.78, hp = 2) {
  return { kind: 'lintel', isMandatory: false, x, y: baseY + h / 2 + EPS, z, w, h, d, hp };
}

function crownCube(x, baseY, z, color = 'orange', isMandatory = false, w = 0.72, h = 0.68, d = 0.7, hp = 2) {
  return { kind: 'crownCube', color, isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d, hp };
}

function dominoBeam(x, baseY, z, color = 'blue', isMandatory = false, w = 0.56, h = 1.56, d = 0.64) {
  return { kind: 'dominoBeam', color, isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function sapphire(x, baseY, z, isMandatory = true, w = 0.72, h = 0.68, d = 0.7) {
  return { kind: 'sapphireGlass', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function amber(x, baseY, z, isMandatory = true, w = 0.72, h = 0.68, d = 0.7) {
  return { kind: 'amberGlass', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function amethyst(x, baseY, z, isMandatory = true, w = 0.72, h = 0.68, d = 0.7) {
  return { kind: 'amethystBlock', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function emerald(x, baseY, z, isMandatory = true, radius = 0.34, height = 0.92) {
  return { kind: 'emeraldCrystal', isMandatory, x, y: baseY + height / 2 + EPS, z, radius, height };
}

function relic(x, baseY, z, isMandatory = true, w = 0.66, h = 0.74, d = 0.66) {
  return { kind: 'goldenRelic', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function chest(x, baseY, z, isMandatory = true, w = 0.72, h = 0.62, d = 0.6) {
  return { kind: 'treasureChest', isMandatory, x, y: baseY + h / 2 + EPS, z, w, h, d };
}

function scarab(x, baseY, z, isMandatory = true, radius = 0.34) {
  return { kind: 'scarabTarget', isMandatory, x, y: baseY + radius + EPS, z, radius };
}

function stone(x, baseY, z, w = 0.76, h = 0.68, d = 0.7, hp = 3) {
  return { kind: 'egyptianStone', isMandatory: false, x, y: baseY + h / 2 + EPS, z, w, h, d, hp };
}

function reinforced(x, baseY, z, w = 1.15, h = 0.46, d = 0.54, hp = 4) {
  return { kind: 'reinforcedBlock', isMandatory: false, x, y: baseY + h / 2 + EPS, z, w, h, d, hp };
}

function explosive(x, baseY, z, blastRadius = 1.55, blastImpulse = 14.5) {
  return {
    kind: 'explosiveContainer',
    isMandatory: false,
    x,
    y: baseY + 0.44 + EPS,
    z,
    radius: 0.34,
    height: 0.88,
    blastRadius,
    blastImpulse,
  };
}

function prism(x, baseY, z) {
  return { kind: 'crystalPrism', isMandatory: false, x, y: baseY + 0.52 + EPS, z, radius: 0.32, height: 1.04 };
}

export function getHandcraftedLevel(lv) {
  switch (lv) {
    // =========================================================================
    // LEVEL 2 — NORMAL / DESTROY (Giza Courtyard)
    // "Rainbow Glass Pavilions" — Twin Fluted-Column Archways + 6-Color Clear Glass Bottles!
    // 18 pieces | 0 explosives | 6 tactical shots | Showcases Yellow, Red, Blue, Green, Sky & Pink bottles!
    // =========================================================================
    case 2: {
      const pH = 1.18;
      const lH = 0.28;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 2,
        titleKey: 'lv2TitleSapphireTowers',
        environmentId: 'giza_courtyard',
        difficultyCategory: 'NORMAL',
        objectiveType: 'destroy',
        balls: 10,
        starThresholds: { three: 5, two: 7 },
        rewards: { coins: 190, diamonds: 0, xp: 50 },
        tables: [
          { x: -1.68, y: 0, z: 0, width: 2.32, depth: 1.85, tableTheme: 'wood' },
          { x: 1.68, y: 0, z: 0, width: 2.32, depth: 1.85, tableTheme: 'wood' },
        ],
        pieces: [
          // === WEST RAINBOW PAVILION ===
          pillar(-2.38, 0, 0, pH, 0.25, 3),
          pillar(-0.98, 0, 0, pH, 0.25, 3),
          glassBottle(-1.68, 0, 0, 'yellow', true, 0.27, 0.86),
          lintel(-1.68, pH + EPS, 0, 1.98, lH, 0.78, 2),
          // Upper West Rainbow Shelf (Red, Sky-Blue, Pink clear glass bottles + Ice crystal crown)
          glassBottle(-2.22, roof, 0, 'red', true, 0.25, 0.84),
          glassBlock(-1.68, roof, 0, 'sky', true, 0.66, 0.64, 0.66),
          glassBottle(-1.14, roof, 0, 'pink', true, 0.25, 0.84),
          glassBottle(-1.68, roof + 0.64 + EPS, 0, 'blue', true, 0.25, 0.82),

          // === EAST RAINBOW PAVILION ===
          pillar(0.98, 0, 0, pH, 0.25, 3),
          pillar(2.38, 0, 0, pH, 0.25, 3),
          glassBottle(1.68, 0, 0, 'green', true, 0.27, 0.86),
          lintel(1.68, pH + EPS, 0, 1.98, lH, 0.78, 2),
          // Upper East Rainbow Shelf (Sky, Yellow, Red clear glass bottles + Sapphire crown)
          glassBottle(1.14, roof, 0, 'sky', true, 0.25, 0.84),
          sapphire(1.68, roof, 0, true, 0.66, 0.64, 0.66),
          glassBottle(2.22, roof, 0, 'yellow', true, 0.25, 0.84),
          glassBottle(1.68, roof + 0.64 + EPS, 0, 'pink', true, 0.25, 0.82),
        ],
        intendedSolution: [
          { x: -1.68, y: 0.44, z: 0, power: 0.94 },
          { x: -2.22, y: 1.88, z: 0, power: 0.94 },
          { x: -1.68, y: 1.82, z: 0, power: 0.94 },
          { x: -1.14, y: 1.88, z: 0, power: 0.94 },
          { x: -1.68, y: 2.52, z: 0, power: 0.94 },
          { x: 1.68, y: 0.44, z: 0, power: 0.94 },
          { x: 1.14, y: 1.88, z: 0, power: 0.94 },
          { x: 1.68, y: 1.82, z: 0, power: 0.94 },
          { x: 2.22, y: 1.88, z: 0, power: 0.94 },
          { x: 1.68, y: 2.52, z: 0, power: 0.94 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 3 — NORMAL / CHAIN (Grand Temple)
    // "Colonnade Rainbow Elixir Gallery" — 3 Stone-Separated Bays with Localized Blasts + 6-Color Bottles!
    // 20 pieces | Localized blasts (radius 1.48m) so you MUST dismantle all 3 architectural chambers!
    // =========================================================================
    case 3: {
      const z = -1.15;
      const pH = 1.18;
      const lH = 0.28;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 3,
        titleKey: 'lv3TitleNaphthaBridge',
        environmentId: 'grand_temple',
        difficultyCategory: 'NORMAL',
        objectiveType: 'chain',
        balls: 10,
        starThresholds: { three: 5, two: 7 },
        rewards: { coins: 210, diamonds: 0, xp: 55 },
        tables: [{ x: 0, y: 0, z, width: 6.1, depth: 1.95, tableTheme: 'colonnade' }],
        pieces: [
          // 4 Fluted Temple Columns dividing 3 grand arched bays
          pillar(-2.72, 0, z, pH, 0.24, 3),
          pillar(-1.02, 0, z, pH, 0.24, 3),
          pillar(1.02, 0, z, pH, 0.24, 3),
          pillar(2.72, 0, z, pH, 0.24, 3),
          // 3 Spanning Carved Temple Lintels
          lintel(-1.87, pH + EPS, z, 2.02, lH, 0.78, 2),
          lintel(0, pH + EPS, z, 2.02, lH, 0.78, 2),
          lintel(1.87, pH + EPS, z, 2.02, lH, 0.78, 2),

          // Ground Bays: Localized Explosive Amphora flanked by Rainbow Glass Bottles
          explosive(-1.87, 0, z, 1.42, 13.5),
          glassBottle(-2.34, roof, z, 'red', true, 0.25, 0.84),
          glassBottle(-1.87, roof, z, 'yellow', true, 0.25, 0.84),
          glassBottle(-1.4, roof, z, 'sky', true, 0.25, 0.84),

          glassBlock(-0.48, 0, z, 'blue', true, 0.68, 0.66, 0.68),
          glassBlock(0.48, 0, z, 'green', true, 0.68, 0.66, 0.68),
          potionBottle(-0.48, roof, z, 'pink', true, 0.26, 0.82),
          emerald(0, roof, z, true, 0.33, 0.9),
          potionBottle(0.48, roof, z, 'yellow', true, 0.26, 0.82),

          explosive(1.87, 0, z, 1.42, 13.5),
          glassBottle(1.4, roof, z, 'blue', true, 0.25, 0.84),
          glassBottle(1.87, roof, z, 'pink', true, 0.25, 0.84),
          glassBottle(2.34, roof, z, 'green', true, 0.25, 0.84),
        ],
        intendedSolution: [
          { x: -1.87, y: 0.44, z, power: 0.94 },
          { x: -2.34, y: 1.9, z, power: 0.94 },
          { x: -1.4, y: 1.9, z, power: 0.94 },
          { x: -0.48, y: 0.34, z, power: 0.94 },
          { x: 0.48, y: 0.34, z, power: 0.94 },
          { x: 0, y: 1.9, z, power: 0.94 },
          { x: -0.48, y: 1.88, z, power: 0.94 },
          { x: 0.48, y: 1.88, z, power: 0.94 },
          { x: 1.87, y: 0.44, z, power: 0.94 },
          { x: 2.34, y: 1.9, z, power: 0.94 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 4 — NORMAL / TREASURE (Royal Oasis)
    // "Bouncy Rubber Oasis Treasury" — Glossy Lime/Hotpink/Cyan/Amber Rubber + Rainbow Bottles + 3 Chests!
    // 19 pieces | Introduces bouncy rubber blocks & bumpers + deep hidden treasure alcoves!
    // =========================================================================
    case 4: {
      const rubH = 0.68;
      return makeLevelBase({
        id: 4,
        titleKey: 'lv4TitleOasisTreasury',
        environmentId: 'royal_oasis',
        difficultyCategory: 'NORMAL',
        objectiveType: 'treasure',
        balls: 11,
        starThresholds: { three: 6, two: 8 },
        rewards: { coins: 230, diamonds: 1, xp: 60 },
        tables: [{ x: 0, y: 0, z: 0, width: 5.9, depth: 2.2, tableTheme: 'oasis' }],
        pieces: [
          // Front Bouncy Glossy Rubber Bumpers & Blocks (Pinball deflection obstacles!)
          rubberBumper(-1.02, 0, 0.56, 'hotpink', 0.35, 0.7),
          rubberBumper(1.02, 0, 0.56, 'cyan', 0.35, 0.7),
          rubberBlock(-2.15, 0, 0.42, 'lime', 0.74, rubH, 0.66),
          rubberBlock(2.15, 0, 0.42, 'amber', 0.74, rubH, 0.66),
          // Rainbow Glass Bottles perched atop the glossy rubber blocks
          glassBottle(-2.15, rubH + EPS, 0.42, 'yellow', true, 0.26, 0.84),
          glassBottle(2.15, rubH + EPS, 0.42, 'pink', true, 0.26, 0.84),

          // West Alcove: Emerald Crystal + Hidden Rear Treasure Chest + Sky Bottle
          emerald(-1.95, 0, -0.52, true, 0.33, 0.9),
          chest(-1.22, 0, -0.58, true, 0.72, 0.62, 0.6),
          glassBottle(-1.22, 0.62 + EPS, -0.58, 'sky', true, 0.25, 0.82),

          // Center Elevated Lintel Shrine over Central Treasure Chest
          pillar(-0.52, 0, -0.42, 1.1, 0.22, 3),
          pillar(0.52, 0, -0.42, 1.1, 0.22, 3),
          chest(0, 0, -0.48, true, 0.72, 0.62, 0.6),
          lintel(0, 1.1 + EPS, -0.42, 1.52, 0.26, 0.74, 2),
          glassBottle(-0.42, 1.36 + EPS * 2, -0.42, 'red', true, 0.25, 0.82),
          glassBottle(0.42, 1.36 + EPS * 2, -0.42, 'blue', true, 0.25, 0.82),

          // East Alcove: Hidden Rear Treasure Chest + Emerald Crystal + Green Bottle
          chest(1.22, 0, -0.58, true, 0.72, 0.62, 0.6),
          glassBottle(1.22, 0.62 + EPS, -0.58, 'green', true, 0.25, 0.82),
          emerald(1.95, 0, -0.52, true, 0.33, 0.9),
        ],
        intendedSolution: [
          { x: -2.15, y: 1.12, z: 0.42, power: 0.94 },
          { x: 2.15, y: 1.12, z: 0.42, power: 0.94 },
          { x: -1.95, y: 0.48, z: -0.52, power: 0.95 },
          { x: -1.22, y: 1.05, z: -0.58, power: 0.95 },
          { x: -1.22, y: 0.34, z: -0.58, power: 0.95 },
          { x: 0, y: 0.32, z: -0.48, power: 0.95 },
          { x: -0.42, y: 1.8, z: -0.42, power: 0.95 },
          { x: 0.42, y: 1.8, z: -0.42, power: 0.95 },
          { x: 1.22, y: 1.05, z: -0.58, power: 0.95 },
          { x: 1.22, y: 0.34, z: -0.58, power: 0.95 },
          { x: 1.95, y: 0.48, z: -0.52, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 5 — HARD / REINFORCED (Royal Oasis)
    // "Twin Armored Bastions" — Two Reinforced Kneewalls + High Colonnade + 2 Chests + Ice & Rainbow Jars!
    // 20 pieces | 6+ tactical mortar lobs & direct precision shots!
    // =========================================================================
    case 5: {
      const pH = 1.18;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 5,
        titleKey: 'lv5TitleOasisBastion',
        environmentId: 'royal_oasis',
        difficultyCategory: 'HARD',
        objectiveType: 'reinforced',
        balls: 11,
        starThresholds: { three: 5, two: 8 },
        rewards: { coins: 270, diamonds: 2, xp: 75 },
        tables: [{ x: 0, y: 0, z: 0.06, width: 6.0, depth: 2.3, tableTheme: 'oasis' }],
        pieces: [
          // Two Front Reinforced Armored Bastion Shields (force high-arc mortar lobbing!)
          reinforced(-1.55, 0, 0.78, 1.26, 0.48, 0.52, 4),
          reinforced(1.55, 0, 0.78, 1.26, 0.48, 0.52, 4),
          rubberBumper(0, 0, 0.76, 'lime', 0.34, 0.68),

          // West Vault behind Armored Shield
          explosive(-1.55, 0, -0.22, 1.48, 14.5),
          amethyst(-2.32, 0, -0.22, true, 0.68, 0.66, 0.68),
          chest(-1.55, 0.88 + EPS, -0.22, true, 0.72, 0.62, 0.6),
          glassBottle(-2.32, 0.66 + EPS, -0.22, 'pink', true, 0.25, 0.84),

          // Center High Fluted Archway with Translucent Ice & Rainbow Bottles
          pillar(-0.56, 0, -0.26, pH, 0.23, 3),
          pillar(0.56, 0, -0.26, pH, 0.23, 3),
          iceBlock(0, 0, -0.26, true, 0.66, 0.66, 0.66),
          lintel(0, pH + EPS, -0.26, 1.62, lH, 0.76, 2),
          glassBottle(-0.46, roof, -0.26, 'yellow', true, 0.24, 0.82),
          emerald(0, roof, -0.26, true, 0.32, 0.9),
          glassBottle(0.46, roof, -0.26, 'sky', true, 0.24, 0.82),

          // East Vault behind Armored Shield
          explosive(1.55, 0, -0.22, 1.48, 14.5),
          amethyst(2.32, 0, -0.22, true, 0.68, 0.66, 0.68),
          chest(1.55, 0.88 + EPS, -0.22, true, 0.72, 0.62, 0.6),
          glassBottle(2.32, 0.66 + EPS, -0.22, 'red', true, 0.25, 0.84),
        ],
        intendedSolution: [
          { x: -1.55, y: 0.46, z: -0.22, power: 0.4 },
          { x: -2.32, y: 1.08, z: -0.22, power: 0.94 },
          { x: 1.55, y: 0.46, z: -0.22, power: 0.4 },
          { x: 2.32, y: 1.08, z: -0.22, power: 0.94 },
          { x: 0, y: 0.4, z: -0.26, power: 0.52 },
          { x: 0, y: 0.36, z: -0.26, power: 0.46 },
          { x: -0.46, y: 1.88, z: -0.26, power: 0.94 },
          { x: 0, y: 1.9, z: -0.26, power: 0.94 },
          { x: 0.46, y: 1.88, z: -0.26, power: 0.94 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 6 — NORMAL / DESTROY (Crystal Palace)
    // "Grand Ice & Crystal Cathedral" — 4-Story Sky-Blue Ice, Amethyst, Emerald & 6-Color Glass Spire!
    // 20 pieces | Zero explosives | Pure multi-shot structural dismantling!
    // =========================================================================
    case 6: {
      const bH = 0.66;
      const tier2 = bH + EPS;
      const tier3 = (bH + EPS) * 2;
      const tier4 = (bH + EPS) * 3;
      return makeLevelBase({
        id: 6,
        titleKey: 'lv6TitleAmethystHall',
        environmentId: 'crystal_palace',
        difficultyCategory: 'NORMAL',
        objectiveType: 'destroy',
        balls: 16,
        starThresholds: { three: 9, two: 13 },
        rewards: { coins: 240, diamonds: 1, xp: 65 },
        tables: [{ x: 0, y: 0, z: 0, width: 6.0, depth: 2.05, tableTheme: 'purple' }],
        pieces: [
          // Outer West Crystal Wing (Ice + Amethyst + Yellow Glass Bottle)
          iceBlock(-2.3, 0, 0, true, 0.72, bH, 0.7),
          amethyst(-2.3, tier2, 0, true, 0.72, bH, 0.7),
          glassBottle(-2.3, tier3, 0, 'yellow', true, 0.26, 0.84),

          // Inner West Nave (Sapphire + Ice + Pink Glass Bottle + Sky Bottle)
          sapphire(-1.35, 0, 0, true, 0.72, bH, 0.7),
          iceBlock(-1.35, tier2, 0, true, 0.72, bH, 0.7),
          glassBlock(-1.35, tier3, 0, 'pink', true, 0.7, bH, 0.68),
          glassBottle(-1.35, tier4, 0, 'sky', true, 0.25, 0.82),

          // Grand Center 4-Story Cathedral Tower (Fluted Columns + Lintel + Red Bottle + Amethyst + Emerald!)
          pillar(-0.46, 0, 0, 1.32, 0.22, 3),
          pillar(0.46, 0, 0, 1.32, 0.22, 3),
          glassBottle(0, 0, 0, 'red', true, 0.26, 0.86),
          lintel(0, 1.32 + EPS, 0, 1.48, 0.26, 0.76, 2),
          amethyst(0, 1.58 + EPS * 2, 0, true, 0.74, bH, 0.7),
          emerald(0, 1.58 + bH + EPS * 3, 0, true, 0.34, 0.94),

          // Inner East Nave (Sapphire + Ice + Green Glass Block + Blue Bottle)
          sapphire(1.35, 0, 0, true, 0.72, bH, 0.7),
          iceBlock(1.35, tier2, 0, true, 0.72, bH, 0.7),
          glassBlock(1.35, tier3, 0, 'green', true, 0.7, bH, 0.68),
          glassBottle(1.35, tier4, 0, 'blue', true, 0.25, 0.82),

          // Outer East Crystal Wing (Ice + Amethyst + Pink Glass Bottle)
          iceBlock(2.3, 0, 0, true, 0.72, bH, 0.7),
          amethyst(2.3, tier2, 0, true, 0.72, bH, 0.7),
          glassBottle(2.3, tier3, 0, 'pink', true, 0.26, 0.84),
        ],
        intendedSolution: [
          { x: -2.3, y: 0.35, z: 0, power: 0.95 },
          { x: -2.3, y: 0.35, z: 0, power: 0.95 },
          { x: -2.3, y: 0.42, z: 0, power: 0.95 },
          { x: -1.35, y: 0.35, z: 0, power: 0.95 },
          { x: -1.35, y: 0.35, z: 0, power: 0.95 },
          { x: -1.35, y: 0.35, z: 0, power: 0.95 },
          { x: 0, y: 0.44, z: 0, power: 0.95 },
          { x: 0, y: 1.92, z: 0, power: 0.95 },
          { x: 0, y: 2.02, z: 0, power: 0.95 },
          { x: 1.35, y: 0.35, z: 0, power: 0.95 },
          { x: 1.35, y: 0.35, z: 0, power: 0.95 },
          { x: 1.35, y: 0.35, z: 0, power: 0.95 },
          { x: 2.3, y: 0.35, z: 0, power: 0.95 },
          { x: 2.3, y: 0.35, z: 0, power: 0.95 },
          { x: 2.3, y: 0.42, z: 0, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 7 — NORMAL / CHAIN (Crystal Palace)
    // "Triple Floating Pier Resonance" — 3 Separated Islands + Rubber Bumpers + 6-Color Glass Jars + Crystal Prisms!
    // 19 pieces | Distinct 3-island silhouette inspired by multi-pier arcade physics stages!
    // =========================================================================
    case 7: {
      const bH = 0.68;
      return makeLevelBase({
        id: 7,
        titleKey: 'lv7TitlePrismCascade',
        environmentId: 'crystal_palace',
        difficultyCategory: 'NORMAL',
        objectiveType: 'chain',
        balls: 10,
        starThresholds: { three: 5, two: 7 },
        rewards: { coins: 250, diamonds: 1, xp: 65 },
        tables: [
          { x: -2.1, y: 0, z: 0, width: 1.65, depth: 1.85, tableTheme: 'purple' },
          { x: 0, y: 0.45, z: -0.25, width: 1.75, depth: 1.85, tableTheme: 'gold' },
          { x: 2.1, y: 0, z: 0, width: 1.65, depth: 1.85, tableTheme: 'purple' },
        ],
        pieces: [
          // West Pier: Crystal Prism + Amber & Sky Glass + Yellow/Red Bottles
          prism(-2.1, 0, 0),
          amber(-2.5, 0, -0.35, true, 0.64, bH, 0.64),
          glassBottle(-2.5, bH + EPS, -0.35, 'yellow', true, 0.24, 0.82),
          glassBlock(-1.68, 0, -0.35, 'sky', true, 0.64, bH, 0.64),
          glassBottle(-1.68, bH + EPS, -0.35, 'red', true, 0.24, 0.82),

          // Elevated Center Gold Pier (y = 0.45): Bouncy Rubber Block + Twin Amethyst + Emerald Crown!
          rubberBlock(0, 0.45, 0.35, 'hotpink', 0.78, 0.62, 0.62),
          amethyst(-0.46, 0.45, -0.38, true, 0.68, bH, 0.68),
          amethyst(0.46, 0.45, -0.38, true, 0.68, bH, 0.68),
          glassBottle(-0.46, 0.45 + bH + EPS, -0.38, 'blue', true, 0.24, 0.82),
          glassBottle(0.46, 0.45 + bH + EPS, -0.38, 'pink', true, 0.24, 0.82),
          emerald(0, 0.45 + 0.62 + EPS, 0.35, true, 0.32, 0.9),

          // East Pier: Crystal Prism + Sapphire & Green Glass + Green/Blue Bottles
          prism(2.1, 0, 0),
          sapphire(1.68, 0, -0.35, true, 0.64, bH, 0.64),
          glassBottle(1.68, bH + EPS, -0.35, 'green', true, 0.24, 0.82),
          glassBlock(2.5, 0, -0.35, 'amber', true, 0.64, bH, 0.64),
          glassBottle(2.5, bH + EPS, -0.35, 'sky', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -2.1, y: 0.54, z: 0, power: 0.94 },
          { x: -2.5, y: 1.1, z: -0.35, power: 0.94 },
          { x: 0, y: 1.5, z: 0.35, power: 0.94 },
          { x: -0.46, y: 0.82, z: -0.38, power: 0.95 },
          { x: 0.46, y: 0.82, z: -0.38, power: 0.95 },
          { x: -0.46, y: 1.56, z: -0.38, power: 0.95 },
          { x: 0.46, y: 1.56, z: -0.38, power: 0.95 },
          { x: 2.1, y: 0.54, z: 0, power: 0.94 },
          { x: 2.5, y: 1.1, z: -0.35, power: 0.94 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 8 — NORMAL / MOVING (Desert Fortress)
    // "Patrol Obelisk Twin Towers" — Twin 3-Story Fortress Towers + Rubber Bumpers + 6-Color Glass + 4 Chests!
    // 20 pieces | Patrol Obelisk guarding twin fortified towers!
    // =========================================================================
    case 8: {
      const pH = 1.16;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 8,
        titleKey: 'lv8TitlePatrolOutpost',
        environmentId: 'desert_fortress',
        difficultyCategory: 'NORMAL',
        objectiveType: 'moving',
        balls: 11,
        starThresholds: { three: 6, two: 8 },
        rewards: { coins: 260, diamonds: 1, xp: 70 },
        tables: [
          { x: -1.72, y: 0, z: -0.2, width: 2.35, depth: 1.95, tableTheme: 'fortress' },
          { x: 1.72, y: 0, z: -0.2, width: 2.35, depth: 1.95, tableTheme: 'fortress' },
        ],
        obstacles: [{ kind: 'patrolObelisk', x: 0, y: 1.38, z: 1.48, rangeX: 1.65, rangeY: 0.24, speed: 1.15, w: 0.68, h: 1.45, d: 0.52 }],
        pieces: [
          // West Fortress Tower
          pillar(-2.42, 0, -0.2, pH, 0.24, 3),
          rubberBlock(-1.72, 0, 0.34, 'cyan', 0.72, 0.64, 0.6),
          chest(-1.72, 0, -0.38, true, 0.7, 0.62, 0.58),
          pillar(-1.02, 0, -0.2, pH, 0.24, 3),
          lintel(-1.72, pH + EPS, -0.2, 1.98, lH, 0.78, 2),
          sapphire(-2.22, roof, -0.2, true, 0.66, 0.66, 0.66),
          chest(-1.22, roof, -0.2, true, 0.7, 0.62, 0.58),
          glassBottle(-2.22, roof + 0.66 + EPS, -0.2, 'yellow', true, 0.24, 0.82),
          glassBottle(-1.22, roof + 0.62 + EPS, -0.2, 'pink', true, 0.24, 0.82),

          // East Fortress Tower
          pillar(1.02, 0, -0.2, pH, 0.24, 3),
          rubberBlock(1.72, 0, 0.34, 'lime', 0.72, 0.64, 0.6),
          chest(1.72, 0, -0.38, true, 0.7, 0.62, 0.58),
          pillar(2.42, 0, -0.2, pH, 0.24, 3),
          lintel(1.72, pH + EPS, -0.2, 1.98, lH, 0.78, 2),
          amber(1.22, roof, -0.2, true, 0.66, 0.66, 0.66),
          chest(2.22, roof, -0.2, true, 0.7, 0.62, 0.58),
          glassBottle(1.22, roof + 0.66 + EPS, -0.2, 'sky', true, 0.24, 0.82),
          glassBottle(2.22, roof + 0.62 + EPS, -0.2, 'red', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -2.22, y: 1.78, z: -0.2, power: 0.95 },
          { x: -1.22, y: 1.78, z: -0.2, power: 0.95 },
          { x: -1.22, y: 2.48, z: -0.2, power: 0.95 },
          { x: -1.72, y: 0.34, z: -0.38, power: 0.42 },
          { x: 1.22, y: 1.78, z: -0.2, power: 0.95 },
          { x: 2.22, y: 1.78, z: -0.2, power: 0.95 },
          { x: 2.22, y: 2.48, z: -0.2, power: 0.95 },
          { x: 1.72, y: 0.34, z: -0.38, power: 0.42 },
          { x: -2.22, y: 2.48, z: -0.2, power: 0.95 },
          { x: 1.22, y: 2.48, z: -0.2, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 9 — NORMAL / RESCUE (Desert Fortress)
    // "Sacred Cat Sanctuary Bridge" — Protect Bastet on Center Gold Island while dismantling 2 Rainbow Wings!
    // 13 pieces | 3 islands | Zero TNT | Precision multi-shot aiming across flanking towers!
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
          { x: -2.08, y: 0, z: 0, width: 1.72, depth: 1.85, tableTheme: 'fortress' },
          { x: 0, y: 0.25, z: 0, width: 1.48, depth: 1.85, tableTheme: 'gold' },
          { x: 2.08, y: 0, z: 0, width: 1.72, depth: 1.85, tableTheme: 'fortress' },
        ],
        pieces: [
          // Center Sacred Golden Cat (MUST NOT FALL!)
          { kind: 'sacredCat', isMandatory: false, x: 0, y: 0.25 + 0.58, z: 0, radius: 0.45, height: 1.15 },

          // West Rainbow Crystal Wing (6 targets stacked across 3 tiers)
          sapphire(-2.42, 0, 0, true, 0.66, bH, 0.66),
          iceBlock(-1.68, 0, 0, true, 0.66, bH, 0.66),
          glassBlock(-2.42, bH + EPS, 0, 'pink', true, 0.66, bH, 0.66),
          glassBlock(-1.68, bH + EPS, 0, 'yellow', true, 0.66, bH, 0.66),
          glassBottle(-2.42, (bH + EPS) * 2, 0, 'red', true, 0.24, 0.82),
          glassBottle(-1.68, (bH + EPS) * 2, 0, 'sky', true, 0.24, 0.82),

          // East Rainbow Crystal Wing (6 targets stacked across 3 tiers)
          amber(1.68, 0, 0, true, 0.66, bH, 0.66),
          iceBlock(2.42, 0, 0, true, 0.66, bH, 0.66),
          glassBlock(1.68, bH + EPS, 0, 'green', true, 0.66, bH, 0.66),
          glassBlock(2.42, bH + EPS, 0, 'blue', true, 0.66, bH, 0.66),
          glassBottle(1.68, (bH + EPS) * 2, 0, 'yellow', true, 0.24, 0.82),
          emerald(2.42, (bH + EPS) * 2, 0, true, 0.32, 0.9),
        ],
        intendedSolution: [
          { x: -2.42, y: 0.35, z: 0, power: 0.95 },
          { x: -2.42, y: 0.35, z: 0, power: 0.95 },
          { x: -1.68, y: 0.35, z: 0, power: 0.95 },
          { x: -1.68, y: 0.35, z: 0, power: 0.95 },
          { x: -1.68, y: 0.42, z: 0, power: 0.95 },
          { x: 1.68, y: 0.35, z: 0, power: 0.95 },
          { x: 1.68, y: 0.35, z: 0, power: 0.95 },
          { x: 1.68, y: 0.42, z: 0, power: 0.95 },
          { x: 2.42, y: 0.35, z: 0, power: 0.95 },
          { x: 2.42, y: 0.35, z: 0, power: 0.95 },
          { x: -2.42, y: 0.55, z: 0, power: 0.95 },
          { x: 2.42, y: 0.55, z: 0, power: 0.95 },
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
          { x: -1.48, y: 2.48, z: 0.65, power: 0.94, mode: 'heavy' },
          { x: 1.48, y: 2.48, z: 0.65, power: 0.94, mode: 'heavy' },
          { x: -0.62, y: 1.42, z: 0.95, power: 0.94 },
          { x: 0.62, y: 1.42, z: 0.95, power: 0.94 },
          { x: 0, y: 3.5, z: 0.98, power: 0.95, mode: 'heavy' },
        ],
      });

    // =========================================================================
    // LEVEL 11 — HARD / REINFORCED (Nile Kingdom)
    // "Nile Triple Lockgates" — 3 Armored Lockgates + Columned Rainbow Bottle Gallery + Localized Chains!
    // 20 pieces | 6–9 tactical shots mixing medium-arc mortar lobs and sniper shots!
    // =========================================================================
    case 11: {
      const pH = 1.36;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 11,
        titleKey: 'lv11TitleNileLockgates',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'reinforced',
        balls: 12,
        starThresholds: { three: 6, two: 9 },
        rewards: { coins: 310, diamonds: 2, xp: 85 },
        tables: [{ x: 0, y: 0, z: 0.08, width: 6.1, depth: 2.32, tableTheme: 'nile' }],
        pieces: [
          // 3 Front Armored Lockgates
          reinforced(-1.95, 0, 0.78, 1.12, 0.46, 0.52, 4),
          reinforced(0, 0, 0.78, 1.12, 0.38, 0.5, 4),
          reinforced(1.95, 0, 0.78, 1.12, 0.46, 0.52, 4),

          // West Chamber behind Lockgate #1
          explosive(-1.95, 0, -0.24, 1.45, 14.5),
          sapphire(-2.62, 0, -0.24, true, 0.64, 0.66, 0.66),
          glassBottle(-2.62, 0.66 + EPS, -0.24, 'yellow', true, 0.24, 0.82),
          emerald(-1.26, 0, -0.24, true, 0.32, 0.9),

          // Center Columned Nile Arch behind Lockgate #2 (tall 1.36m archway so a clean arc threads right inside!)
          pillar(-0.56, 0, -0.28, pH, 0.22, 3),
          pillar(0.56, 0, -0.28, pH, 0.22, 3),
          glassBlock(0, 0, -0.28, 'sky', true, 0.66, 0.66, 0.66),
          lintel(0, pH + EPS, -0.28, 1.56, lH, 0.74, 2),
          glassBottle(-0.46, roof, -0.28, 'pink', true, 0.24, 0.82),
          glassBottle(0, roof, -0.28, 'blue', true, 0.24, 0.82),
          glassBottle(0.46, roof, -0.28, 'green', true, 0.24, 0.82),

          // East Chamber behind Lockgate #3
          emerald(1.26, 0, -0.24, true, 0.32, 0.9),
          explosive(1.95, 0, -0.24, 1.45, 14.5),
          amber(2.62, 0, -0.24, true, 0.64, 0.66, 0.66),
          glassBottle(2.62, 0.66 + EPS, -0.24, 'red', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -1.95, y: 0.46, z: -0.24, power: 0.4 },
          { x: -2.62, y: 1.08, z: -0.24, power: 0.95 },
          { x: 0, y: 0.46, z: -0.28, power: 0.56 },
          { x: -0.46, y: 2.06, z: -0.28, power: 0.95 },
          { x: 0, y: 2.06, z: -0.28, power: 0.95 },
          { x: 0.46, y: 2.06, z: -0.28, power: 0.95 },
          { x: 1.95, y: 0.46, z: -0.24, power: 0.4 },
          { x: 2.62, y: 1.08, z: -0.24, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 12 — HARD / TREASURE (Nile Kingdom)
    // "Lotus Rubber-Shield Pavilion" — Moving Nile Shield + Bouncy Rubber + Columns + 3 Chests & 3 Scarabs!
    // 17 pieces | 7–11 tactical timed shots!
    // =========================================================================
    case 12: {
      const cH = 0.62;
      const pH = 1.18;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 12,
        titleKey: 'lv12TitleLotusTreasury',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'treasure',
        balls: 12,
        starThresholds: { three: 6, two: 9 },
        rewards: { coins: 320, diamonds: 2, xp: 85 },
        tables: [{ x: 0, y: 0, z: 0, width: 6.0, depth: 2.15, tableTheme: 'nile' }],
        obstacles: [{ kind: 'shield', y: 1.38, z: 1.56, rangeX: 2.15, speed: 1.25, w: 1.35, h: 0.76 }],
        pieces: [
          // West Pavilion Bay
          rubberBlock(-2.48, 0, 0.25, 'lime', 0.68, 0.64, 0.62),
          glassBottle(-2.48, 0.64 + EPS, 0.25, 'yellow', true, 0.24, 0.82),
          chest(-1.72, 0, -0.18, true, 0.72, cH, 0.6),
          scarab(-1.72, cH + EPS, -0.18, true, 0.34),

          // Center Grand Columned Arch
          pillar(-0.88, 0, -0.18, pH, 0.23, 3),
          pillar(0.88, 0, -0.18, pH, 0.23, 3),
          chest(0, 0, -0.18, true, 0.72, cH, 0.6),
          scarab(0, cH + EPS, -0.18, true, 0.34),
          lintel(0, pH + EPS, -0.18, 2.22, lH, 0.78, 2),
          glassBottle(-0.66, roof, -0.18, 'red', true, 0.24, 0.82),
          iceBlock(0, roof, -0.18, true, 0.66, 0.64, 0.66),
          glassBottle(0.66, roof, -0.18, 'sky', true, 0.24, 0.82),
          glassBottle(0, roof + 0.64 + EPS, -0.18, 'pink', true, 0.24, 0.82),

          // East Pavilion Bay
          chest(1.72, 0, -0.18, true, 0.72, cH, 0.6),
          scarab(1.72, cH + EPS, -0.18, true, 0.34),
          rubberBlock(2.48, 0, 0.25, 'amber', 0.68, 0.64, 0.62),
          glassBottle(2.48, 0.64 + EPS, 0.25, 'green', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -2.48, y: 1.08, z: 0.25, power: 0.95 },
          { x: -1.72, y: 0.98, z: -0.18, power: 0.95 },
          { x: -1.72, y: 0.34, z: -0.18, power: 0.95 },
          { x: 0, y: 0.98, z: -0.18, power: 0.95 },
          { x: 0, y: 0.34, z: -0.18, power: 0.95 },
          { x: -0.66, y: 1.88, z: -0.18, power: 0.95 },
          { x: 0, y: 1.82, z: -0.18, power: 0.95 },
          { x: 0.66, y: 1.88, z: -0.18, power: 0.95 },
          { x: 1.72, y: 0.98, z: -0.18, power: 0.95 },
          { x: 1.72, y: 0.34, z: -0.18, power: 0.95 },
          { x: 2.48, y: 1.08, z: 0.25, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 13 — HARD / CHAIN (Nile Kingdom)
    // "Twin Domino Skyscrapers" — Tall Domino Beams + Colorful Crown Cubes + Sky Ice + 6-Color Bottles!
    // 20 pieces | Two staggered skyscrapers with tall domino columns & crystalline chain reactions!
    // =========================================================================
    case 13: {
      const dH = 1.48;
      const lH = 0.26;
      const deck1 = dH + lH + EPS * 2;
      const cH = 0.66;
      const deck2 = deck1 + cH + EPS;
      return makeLevelBase({
        id: 13,
        titleKey: 'lv13TitleDominoCataract',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'chain',
        balls: 12,
        starThresholds: { three: 6, two: 9 },
        rewards: { coins: 330, diamonds: 2, xp: 90 },
        tables: [
          { x: -1.68, y: 0, z: -0.18, width: 2.45, depth: 2.05, tableTheme: 'nile' },
          { x: 1.68, y: 0, z: 0.16, width: 2.45, depth: 2.05, tableTheme: 'nile' },
        ],
        pieces: [
          // === WEST DOMINO SKYSCRAPER ===
          dominoBeam(-2.4, 0, -0.18, 'blue', false, 0.52, dH, 0.62),
          dominoBeam(-0.96, 0, -0.18, 'orange', false, 0.52, dH, 0.62),
          explosive(-1.68, 0, -0.18, 1.5, 14.5),
          lintel(-1.68, dH + EPS, -0.18, 2.06, lH, 0.74, 2),
          iceBlock(-2.22, deck1, -0.18, true, 0.66, cH, 0.66),
          crownCube(-1.54, deck1, -0.18, 'purple', false, 0.64, cH, 0.66, 2),
          sapphire(-0.88, deck1, -0.18, true, 0.64, cH, 0.66),
          glassBottle(-2.22, deck2, -0.18, 'yellow', true, 0.24, 0.82),
          glassBottle(-1.54, deck2, -0.18, 'red', true, 0.24, 0.82),
          glassBottle(-0.88, deck2, -0.18, 'sky', true, 0.24, 0.82),

          // === EAST DOMINO SKYSCRAPER ===
          dominoBeam(0.96, 0, 0.16, 'purple', false, 0.52, dH, 0.62),
          dominoBeam(2.4, 0, 0.16, 'blue', false, 0.52, dH, 0.62),
          prism(1.68, 0, 0.16),
          lintel(1.68, dH + EPS, 0.16, 2.06, lH, 0.74, 2),
          amethyst(0.88, deck1, 0.16, true, 0.64, cH, 0.66),
          crownCube(1.54, deck1, 0.16, 'gold', false, 0.64, cH, 0.66, 2),
          amber(2.22, deck1, 0.16, true, 0.66, cH, 0.66),
          glassBottle(0.88, deck2, 0.16, 'green', true, 0.24, 0.82),
          glassBottle(1.54, deck2, 0.16, 'pink', true, 0.24, 0.82),
          glassBottle(2.22, deck2, 0.16, 'blue', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -1.68, y: 0.44, z: -0.18, power: 0.94 },
          { x: -2.22, y: 2.1, z: -0.18, power: 0.95 },
          { x: -1.54, y: 1.07, z: -0.18, power: 0.95 },
          { x: -0.88, y: 2.1, z: -0.18, power: 0.95 },
          { x: 1.68, y: 0.52, z: 0.16, power: 0.94 },
          { x: 0.88, y: 2.1, z: 0.16, power: 0.95 },
          { x: 1.54, y: 2.84, z: 0.16, power: 0.95 },
          { x: 2.22, y: 2.1, z: 0.16, power: 0.95 },
          { x: -2.22, y: 2.84, z: -0.18, power: 0.95 },
          { x: 2.22, y: 2.84, z: 0.16, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 14 — HARD / MOVING (Ancient Treasure Vault)
    // "Spinning Golden Propeller Triple Pier" — Overhead Golden Propeller + 3 Tiered Islands + Rubber + 4 Chests!
    // 15 pieces | 6–12 timed shots past spinning propeller blades!
    // =========================================================================
    case 14: {
      const pH = 1.12;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 14,
        titleKey: 'lv14TitlePropellerVault',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'HARD',
        objectiveType: 'moving',
        balls: 12,
        starThresholds: { three: 6, two: 9 },
        rewards: { coins: 350, diamonds: 2, xp: 95 },
        tables: [
          { x: -2.18, y: 0, z: -0.2, width: 1.72, depth: 1.9, tableTheme: 'gold' },
          { x: 0, y: 0.38, z: -0.28, width: 1.95, depth: 1.9, tableTheme: 'gold' },
          { x: 2.18, y: 0, z: -0.2, width: 1.72, depth: 1.9, tableTheme: 'gold' },
        ],
        obstacles: [{ kind: 'propeller', pivotX: 0, pivotY: 2.25, z: 1.52, poleLength: 5.5, bladeSpan: 1.95, speed: 1.28 }],
        pieces: [
          // West Pier
          amethyst(-2.48, 0, -0.2, true, 0.66, 0.66, 0.66),
          chest(-1.76, 0, -0.2, true, 0.68, 0.62, 0.58),
          glassBottle(-2.48, 0.66 + EPS, -0.2, 'yellow', true, 0.24, 0.82),
          glassBottle(-1.76, 0.62 + EPS, -0.2, 'pink', true, 0.24, 0.82),

          // Elevated Center Golden Sanctuary (y = 0.38)
          pillar(-0.62, 0.38, -0.28, pH, 0.22, 3),
          pillar(0.62, 0.38, -0.28, pH, 0.22, 3),
          chest(0, 0.38, -0.28, true, 0.7, 0.62, 0.58),
          lintel(0, 0.38 + pH + EPS, -0.28, 1.72, lH, 0.76, 2),
          glassBottle(-0.5, 0.38 + roof, -0.28, 'red', true, 0.24, 0.82),
          emerald(0, 0.38 + roof, -0.28, true, 0.32, 0.9),
          glassBottle(0.5, 0.38 + roof, -0.28, 'sky', true, 0.24, 0.82),

          // East Pier
          chest(1.76, 0, -0.2, true, 0.68, 0.62, 0.58),
          amber(2.48, 0, -0.2, true, 0.66, 0.66, 0.66),
          glassBottle(1.76, 0.62 + EPS, -0.2, 'green', true, 0.24, 0.82),
          glassBottle(2.48, 0.66 + EPS, -0.2, 'blue', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -2.48, y: 0.35, z: -0.2, power: 0.95 },
          { x: -1.76, y: 0.34, z: -0.2, power: 0.95 },
          { x: -1.76, y: 1.05, z: -0.2, power: 0.95 },
          { x: 0, y: 0.72, z: -0.28, power: 0.95 },
          { x: -0.5, y: 2.18, z: -0.28, power: 0.95 },
          { x: 0, y: 2.22, z: -0.28, power: 0.95 },
          { x: 0.5, y: 2.18, z: -0.28, power: 0.95 },
          { x: 1.76, y: 0.34, z: -0.2, power: 0.95 },
          { x: 1.76, y: 1.05, z: -0.2, power: 0.95 },
          { x: 2.48, y: 0.35, z: -0.2, power: 0.95 },
          { x: -2.48, y: 1.08, z: -0.2, power: 0.95 },
          { x: 2.48, y: 1.08, z: -0.2, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 15 — SUPER HARD / REINFORCED (Ancient Treasure Vault)
    // "Pharaoh Phalanx Citadel" — 3-Story Armored Fortress + Columns + Rubber Side-Bumpers + 6-Color Glass!
    // 26 pieces | 8–12 tactical shots combining mortar lobs & multi-layer dismantling!
    // =========================================================================
    case 15: {
      const pH = 1.18;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 15,
        titleKey: 'lv15TitleGoldenPhalanx',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'reinforced',
        balls: 14,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 470, diamonds: 4, xp: 135 },
        tables: [{ x: 0, y: 0, z: 0.08, width: 6.2, depth: 2.4, doubleDeck: true, tableTheme: 'gold' }],
        pieces: [
          // Front Reinforced Armor Ramparts + Flank Bouncy Rubber Bumpers
          rubberBumper(-2.6, 0, 0.76, 'hotpink', 0.34, 0.68),
          reinforced(-1.42, 0, 0.78, 1.12, 0.46, 0.52, 4),
          reinforced(0, 0, 0.78, 1.12, 0.46, 0.52, 4),
          reinforced(1.42, 0, 0.78, 1.12, 0.46, 0.52, 4),
          rubberBumper(2.6, 0, 0.76, 'cyan', 0.34, 0.68),

          // Rear Lower Colonnade & Armored Vault Chambers
          pillar(-2.62, 0, -0.28, pH, 0.23, 3),
          pillar(-0.92, 0, -0.28, pH, 0.23, 3),
          pillar(0.92, 0, -0.28, pH, 0.23, 3),
          pillar(2.62, 0, -0.28, pH, 0.23, 3),

          explosive(-1.76, 0, -0.28, 1.48, 14.5),
          chest(-0.38, 0, -0.28, true, 0.68, 0.62, 0.58),
          chest(0.38, 0, -0.28, true, 0.68, 0.62, 0.58),
          explosive(1.76, 0, -0.28, 1.48, 14.5),

          // Spanning Citadel Roof Lintels
          lintel(-1.77, pH + EPS, -0.28, 2.0, lH, 0.76, 2),
          lintel(0, pH + EPS, -0.28, 1.82, lH, 0.76, 2),
          lintel(1.77, pH + EPS, -0.28, 2.0, lH, 0.76, 2),

          // Upper Rainbow Elixir & Crystal Gallery
          glassBottle(-2.3, roof, -0.28, 'yellow', true, 0.24, 0.82),
          emerald(-1.76, roof, -0.28, true, 0.32, 0.9),
          glassBottle(-1.22, roof, -0.28, 'red', true, 0.24, 0.82),

          sapphire(-0.46, roof, -0.28, true, 0.64, 0.64, 0.64),
          amethyst(0.46, roof, -0.28, true, 0.64, 0.64, 0.64),
          glassBottle(-0.46, roof + 0.64 + EPS, -0.28, 'sky', true, 0.24, 0.82),
          glassBottle(0.46, roof + 0.64 + EPS, -0.28, 'pink', true, 0.24, 0.82),

          glassBottle(1.22, roof, -0.28, 'blue', true, 0.24, 0.82),
          emerald(1.76, roof, -0.28, true, 0.32, 0.9),
          glassBottle(2.3, roof, -0.28, 'green', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -1.76, y: 0.46, z: -0.28, power: 0.4 },
          { x: -2.3, y: 1.88, z: -0.28, power: 0.95 },
          { x: -1.22, y: 1.88, z: -0.28, power: 0.95 },
          { x: 1.76, y: 0.46, z: -0.28, power: 0.4 },
          { x: 1.22, y: 1.88, z: -0.28, power: 0.95 },
          { x: 2.3, y: 1.88, z: -0.28, power: 0.95 },
          { x: -0.38, y: 0.36, z: -0.28, power: 0.4 },
          { x: 0.38, y: 0.36, z: -0.28, power: 0.4 },
          { x: -0.46, y: 1.78, z: -0.28, power: 0.95 },
          { x: 0.46, y: 1.78, z: -0.28, power: 0.95 },
          { x: -0.46, y: 2.48, z: -0.28, power: 0.95 },
          { x: 0.46, y: 2.48, z: -0.28, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 16 — HARD / RESCUE (Giza Courtyard)
    // "Walled Bastet Citadel" — Granite Divider Wall + 3-Story East Rainbow Tower + Bouncy Rubber!
    // 15 pieces | Keep Bastet safe on the left while taking down a dense multi-tier East fortress!
    // =========================================================================
    case 16: {
      const pH = 1.16;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 16,
        titleKey: 'lv16TitleSanctuaryBastet',
        environmentId: 'giza_courtyard',
        difficultyCategory: 'HARD',
        objectiveType: 'rescue',
        mode: 'protect',
        balls: 11,
        starThresholds: { three: 6, two: 8 },
        rewards: { coins: 350, diamonds: 2, xp: 95 },
        tables: [
          { x: -2.02, y: 0, z: 0, width: 1.5, depth: 1.85, tableTheme: 'gold' },
          { x: 1.32, y: 0, z: 0, width: 3.35, depth: 2.05, tableTheme: 'wood' },
        ],
        staticWalls: [{ x: -0.82, y: 0.88, z: 0, w: 0.36, h: 1.76, d: 1.6 }],
        pieces: [
          { kind: 'sacredCat', isMandatory: false, x: -2.02, y: 0.58, z: 0, radius: 0.45, height: 1.15 },

          // Dense Multi-Tier East Citadel (3 Columns + Single Grand Spanning Lintel — zero overlap!)
          pillar(0.18, 0, 0, pH, 0.23, 3),
          pillar(1.32, 0, 0, pH, 0.23, 3),
          pillar(2.46, 0, 0, pH, 0.23, 3),

          sapphire(0.75, 0, 0, true, 0.64, 0.66, 0.66),
          amber(1.89, 0, 0, true, 0.64, 0.66, 0.66),
          rubberBumper(1.32, 0, 0.62, 'lime', 0.32, 0.66),

          lintel(1.32, pH + EPS, 0, 2.74, lH, 0.78, 2),

          // Second Tier
          iceBlock(0.32, roof, 0, true, 0.64, 0.64, 0.64),
          emerald(0.98, roof, 0, true, 0.31, 0.88),
          emerald(1.66, roof, 0, true, 0.31, 0.88),
          amethyst(2.32, roof, 0, true, 0.64, 0.64, 0.64),

          // Third Tier Rainbow Glass Bottle Crown
          glassBottle(0.32, roof + 0.64 + EPS, 0, 'yellow', true, 0.24, 0.82),
          glassBottle(2.32, roof + 0.64 + EPS, 0, 'pink', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: 0.75, y: 0.35, z: 0, power: 0.95 },
          { x: 1.89, y: 0.35, z: 0, power: 0.95 },
          { x: 0.32, y: 1.78, z: 0, power: 0.95 },
          { x: 0.32, y: 2.48, z: 0, power: 0.95 },
          { x: 0.98, y: 1.86, z: 0, power: 0.95 },
          { x: 1.66, y: 1.86, z: 0, power: 0.95 },
          { x: 2.32, y: 1.78, z: 0, power: 0.95 },
          { x: 2.32, y: 2.48, z: 0, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 17 — HARD / MOVING (Crystal Palace)
    // "Swinging Royal Hammer Sanctum" — Giant Swinging Golden Hammer + 3-Story Rainbow Crystal Citadel!
    // 22 pieces | Multi-layered crystal, ice, column & 6-color bottle puzzle under a swinging hammer!
    // =========================================================================
    case 17: {
      const pH = 1.16;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 17,
        titleKey: 'lv17TitleHammerSanctum',
        environmentId: 'crystal_palace',
        difficultyCategory: 'HARD',
        objectiveType: 'moving',
        balls: 13,
        starThresholds: { three: 6, two: 9 },
        rewards: { coins: 370, diamonds: 2, xp: 100 },
        tables: [{ x: 0, y: 0, z: -0.2, width: 6.1, depth: 2.05, tableTheme: 'purple' }],
        obstacles: [{ kind: 'hammer', pivotX: 0, pivotY: 7.7, z: 1.85, armLength: 5.3, maxAngle: 0.68, speed: 1.28 }],
        pieces: [
          // West Crystal Bay
          pillar(-2.68, 0, -0.2, pH, 0.22, 3),
          pillar(-1.12, 0, -0.2, pH, 0.22, 3),
          amethyst(-2.12, 0, -0.2, true, 0.64, 0.66, 0.66),
          glassBottle(-1.54, 0, -0.2, 'yellow', true, 0.24, 0.82),
          lintel(-1.9, pH + EPS, -0.2, 1.92, lH, 0.76, 2),
          iceBlock(-2.26, roof, -0.2, true, 0.64, 0.64, 0.64),
          glassBottle(-1.54, roof, -0.2, 'red', true, 0.24, 0.82),
          glassBottle(-2.26, roof + 0.64 + EPS, -0.2, 'sky', true, 0.24, 0.82),

          // Center Hammer-Guarded Sanctuary
          rubberBlock(-0.56, 0, 0.36, 'hotpink', 0.64, 0.6, 0.56),
          rubberBlock(0.56, 0, 0.36, 'cyan', 0.64, 0.6, 0.56),
          chest(0, 0, -0.28, true, 0.72, 0.62, 0.6),
          emerald(0, 0.62 + EPS, -0.28, true, 0.33, 0.92),
          glassBottle(-0.56, 0.6 + EPS, 0.36, 'pink', true, 0.24, 0.82),
          glassBottle(0.56, 0.6 + EPS, 0.36, 'green', true, 0.24, 0.82),

          // East Crystal Bay
          pillar(1.12, 0, -0.2, pH, 0.22, 3),
          pillar(2.68, 0, -0.2, pH, 0.22, 3),
          glassBottle(1.54, 0, -0.2, 'blue', true, 0.24, 0.82),
          amethyst(2.12, 0, -0.2, true, 0.64, 0.66, 0.66),
          lintel(1.9, pH + EPS, -0.2, 1.92, lH, 0.76, 2),
          glassBottle(1.54, roof, -0.2, 'yellow', true, 0.24, 0.82),
          iceBlock(2.26, roof, -0.2, true, 0.64, 0.64, 0.64),
          glassBottle(2.26, roof + 0.64 + EPS, -0.2, 'pink', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -2.12, y: 0.35, z: -0.2, power: 0.95 },
          { x: -1.54, y: 0.42, z: -0.2, power: 0.95 },
          { x: -2.26, y: 1.78, z: -0.2, power: 0.95 },
          { x: -1.54, y: 1.88, z: -0.2, power: 0.95 },
          { x: -0.56, y: 1.04, z: 0.36, power: 0.95 },
          { x: 0.56, y: 1.04, z: 0.36, power: 0.95 },
          { x: 0, y: 0.34, z: -0.28, power: 0.95 },
          { x: 0, y: 1.1, z: -0.28, power: 0.95 },
          { x: 1.54, y: 0.42, z: -0.2, power: 0.95 },
          { x: 2.12, y: 0.35, z: -0.2, power: 0.95 },
          { x: 1.54, y: 1.88, z: -0.2, power: 0.95 },
          { x: 2.26, y: 1.78, z: -0.2, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 18 — SUPER HARD / CHAIN (Grand Temple)
    // "Grand Colonnade Rainbow Citadel" — Monumental 3-Tier Colonnade + 6-Color Glass Gallery + 3 Localized Bays!
    // 23 pieces | Dense architectural landmark requiring 8–12 tactical shots!
    // =========================================================================
    case 18: {
      const z = -1.35;
      const pH = 1.18;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      const tier3 = roof + 0.66 + EPS;
      return makeLevelBase({
        id: 18,
        titleKey: 'lv18TitleColonnadeCataclysm',
        environmentId: 'grand_temple',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'chain',
        balls: 14,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 490, diamonds: 4, xp: 140 },
        tables: [{ x: 0, y: 0, z, width: 6.25, depth: 2.05, tableTheme: 'colonnade' }],
        pieces: [
          // Monumental 4-Column Grand Colonnade Base
          pillar(-2.78, 0, z, pH, 0.23, 3),
          pillar(-1.02, 0, z, pH, 0.23, 3),
          pillar(1.02, 0, z, pH, 0.23, 3),
          pillar(2.78, 0, z, pH, 0.23, 3),

          // Lower Chamber Contents (3 isolated localized blast bays)
          explosive(-1.9, 0, z, 1.42, 13.5),
          sapphire(-0.48, 0, z, true, 0.66, 0.66, 0.66),
          amber(0.48, 0, z, true, 0.66, 0.66, 0.66),
          explosive(1.9, 0, z, 1.42, 13.5),

          // Grand Architrave Lintels
          lintel(-1.9, pH + EPS, z, 2.06, lH, 0.78, 2),
          lintel(0, pH + EPS, z, 2.02, lH, 0.78, 2),
          lintel(1.9, pH + EPS, z, 2.06, lH, 0.78, 2),

          // Second Tier: Rainbow Crystal & Glass Wall
          iceBlock(-2.45, roof, z, true, 0.64, 0.66, 0.66),
          glassBlock(-1.68, roof, z, 'pink', true, 0.64, 0.66, 0.66),
          emerald(-0.62, roof, z, true, 0.32, 0.9),
          chest(0, roof, z, true, 0.72, 0.62, 0.6),
          emerald(0.62, roof, z, true, 0.32, 0.9),
          glassBlock(1.68, roof, z, 'green', true, 0.64, 0.66, 0.66),
          iceBlock(2.45, roof, z, true, 0.64, 0.66, 0.66),

          // Third Tier: Complete 6-Color Luminous Clear Glass Bottle Crown!
          glassBottle(-2.45, tier3, z, 'yellow', true, 0.24, 0.82),
          glassBottle(-1.68, tier3, z, 'red', true, 0.24, 0.82),
          potionBottle(0, roof + 0.62 + EPS, z, 'blue', true, 0.26, 0.82),
          glassBottle(1.68, tier3, z, 'sky', true, 0.24, 0.82),
          glassBottle(2.45, tier3, z, 'pink', true, 0.24, 0.82),
        ],
        intendedSolution: [
          { x: -1.9, y: 0.44, z, power: 0.95 },
          { x: -2.45, y: 1.82, z, power: 0.95 },
          { x: -1.68, y: 1.82, z, power: 0.95 },
          { x: -0.48, y: 0.35, z, power: 0.95 },
          { x: 0.48, y: 0.35, z, power: 0.95 },
          { x: -0.62, y: 1.92, z, power: 0.95 },
          { x: 0, y: 1.8, z, power: 0.95 },
          { x: 0.04, y: 1.85, z: z - 0.25, power: 0.95 },
          { x: 0.62, y: 1.92, z, power: 0.95 },
          { x: 1.9, y: 0.44, z, power: 0.95 },
          { x: 1.68, y: 1.82, z, power: 0.95 },
          { x: 2.45, y: 1.82, z, power: 0.95 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 19 — HARD / TREASURE (Ancient Treasure Vault)
    // "Labyrinth of the Six Elixirs" — Patrol Obelisk + Front Rubber/Stone Guards + All 6 Elixirs + 3 Chests & 3 Scarabs!
    // 17 pieces | Deep front-and-back tactical vault!
    // =========================================================================
    case 19: {
      const cH = 0.62;
      const pH = 1.24;
      const lH = 0.26;
      const roof = pH + lH + EPS * 2;
      return makeLevelBase({
        id: 19,
        titleKey: 'lv19TitleScarabChamber',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'HARD',
        objectiveType: 'treasure',
        balls: 14,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 410, diamonds: 3, xp: 115 },
        tables: [{ x: 0, y: 0, z: -0.15, width: 6.1, depth: 2.35, tableTheme: 'gold' }],
        obstacles: [{ kind: 'patrolObelisk', x: 0, y: 1.52, z: 1.56, rangeX: 1.95, rangeY: 0.28, speed: 1.32, w: 0.68, h: 1.48, d: 0.54 }],
        pieces: [
          // Front Deflection Row (Rubber Blocks + Carved Stone Guard + Front Rainbow Bottles)
          rubberBlock(-2.05, 0, 0.56, 'lime', 0.76, 0.46, 0.56),
          glassBottle(-2.05, 0.46 + EPS, 0.56, 'yellow', true, 0.24, 0.82),
          stone(0, 0, 0.58, 0.96, 0.46, 0.52, 3),
          glassBottle(0, 0.46 + EPS, 0.58, 'red', true, 0.24, 0.82),
          rubberBlock(2.05, 0, 0.56, 'amber', 0.76, 0.46, 0.56),
          glassBottle(2.05, 0.46 + EPS, 0.56, 'sky', true, 0.24, 0.82),

          // Rear West Vault (Chest + Golden Scarab)
          chest(-2.05, 0, -0.58, true, 0.72, cH, 0.6),
          scarab(-2.05, cH + EPS, -0.58, true, 0.34),

          // Rear Center Columned Archway (Chest + Blue/Green/Pink Bottles + Scarab)
          pillar(-0.82, 0, -0.56, pH, 0.22, 3),
          pillar(0.82, 0, -0.56, pH, 0.22, 3),
          chest(0, 0, -0.58, true, 0.72, cH, 0.6),
          lintel(0, pH + EPS, -0.56, 2.08, lH, 0.74, 2),
          glassBottle(-0.62, roof, -0.56, 'blue', true, 0.24, 0.82),
          scarab(0, roof, -0.56, true, 0.34),
          glassBottle(0.62, roof, -0.56, 'green', true, 0.24, 0.82),

          // Rear East Vault (Chest + Golden Scarab)
          chest(2.05, 0, -0.58, true, 0.72, cH, 0.6),
          scarab(2.05, cH + EPS, -0.58, true, 0.34),
        ],
        intendedSolution: [
          { x: -2.05, y: 0.9, z: 0.56, power: 0.95 },
          { x: 0, y: 0.9, z: 0.58, power: 0.95 },
          { x: 2.05, y: 0.9, z: 0.56, power: 0.95 },
          { x: -2.05, y: 0.98, z: -0.58, power: 0.95 },
          { x: -2.05, y: 0.36, z: -0.58, power: 0.5 },
          { x: 0, y: 0.36, z: -0.58, power: 0.56 },
          { x: -0.62, y: 1.94, z: -0.56, power: 0.95 },
          { x: 0, y: 1.88, z: -0.56, power: 0.95 },
          { x: 0.62, y: 1.94, z: -0.56, power: 0.95 },
          { x: 2.05, y: 0.98, z: -0.58, power: 0.95 },
          { x: 2.05, y: 0.36, z: -0.58, power: 0.44 },
        ],
      });
    }

    // =========================================================================
    // LEVEL 20 — SUPER HARD / BOSS (Ancient Treasure Vault)
    // "Pharaoh Sovereign Boss" — 6 Armored Weakpoints + Dual Counter-Patrolling Obelisks!
    // =========================================================================
    case 20:
      return makeLevelBase({
        id: 20,
        titleKey: 'lv20TitleBossSovereign',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'boss',
        mode: 'boss',
        balls: 14,
        starThresholds: { three: 7, two: 10 },
        rewards: { coins: 700, diamonds: 8, xp: 200 },
        tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.3, doubleDeck: true, tableTheme: 'gold' }],
        obstacles: [
          { kind: 'patrolObelisk', x: -1.35, y: 1.65, z: 1.55, rangeX: 0.85, rangeY: 0.25, speed: 1.3, phase: 0, w: 0.64, h: 1.35, d: 0.5 },
          { kind: 'patrolObelisk', x: 1.35, y: 1.65, z: 1.55, rangeX: 0.85, rangeY: 0.25, speed: 1.3, phase: Math.PI, w: 0.64, h: 1.35, d: 0.5 },
        ],
        boss: {
          weakpoints: [
            { x: -1.48, y: 2.48, z: 0.65, hp: 2 },
            { x: 1.48, y: 2.48, z: 0.65, hp: 2 },
            { x: -0.68, y: 1.56, z: 0.98, hp: 2 },
            { x: 0.68, y: 1.56, z: 0.98, hp: 2 },
            { x: 0, y: 2.32, z: 1.02, hp: 1 },
            { x: 0, y: 3.5, z: 0.98, hp: 2 },
          ],
        },
        intendedSolution: [
          { x: -1.48, y: 2.48, z: 0.65, power: 0.94, mode: 'heavy' },
          { x: 1.48, y: 2.48, z: 0.65, power: 0.94, mode: 'heavy' },
          { x: -0.68, y: 1.56, z: 0.98, power: 0.94, mode: 'heavy' },
          { x: 0.68, y: 1.56, z: 0.98, power: 0.94, mode: 'heavy' },
          { x: 0, y: 2.32, z: 1.02, power: 0.94 },
          { x: 0, y: 3.5, z: 0.98, power: 0.95, mode: 'heavy' },
        ],
      });

    default:
      return null;
  }
}

/**
 * EGYSMASH — Milestone 4 Handcrafted Validated Levels (Levels 2–20)
 * (Level 1 & Level 86 remain preserved verbatim in Levels.js with metadata enrichment.)
 *
 * Every level specifies:
 *  - id, titleKey, environmentId, difficultyCategory ('NORMAL' | 'HARD' | 'SUPER_HARD')
 *  - objectiveType ('destroy' | 'treasure' | 'chain' | 'rescue' | 'moving' | 'reinforced' | 'boss')
 *  - balls, starThresholds, rewards { coins, diamonds, xp }
 *  - strictly STATIC tables & staticWalls
 *  - intendedSolution: verified array of ballistic shots proven solvable via LevelValidator.js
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

export function getHandcraftedLevel(lv) {
  switch (lv) {
    // LEVEL 2 — NORMAL / DESTROY (Giza Courtyard): Sapphire Glass pedestals supporting Golden Relics
    case 2:
      return makeLevelBase({
        id: 2,
        titleKey: 'lv2TitleSapphireTowers',
        environmentId: 'giza_courtyard',
        difficultyCategory: 'NORMAL',
        objectiveType: 'destroy',
        balls: 6,
        starThresholds: { three: 2, two: 4 },
        rewards: { coins: 180, diamonds: 0, xp: 45 },
        tables: [
          { x: -1.45, y: 0, z: 0, width: 1.55, depth: 1.65, tableTheme: 'wood' },
          { x: 1.45, y: 0, z: 0, width: 1.55, depth: 1.65, tableTheme: 'wood' },
        ],
        pieces: [
          // West Sapphire Tower + Golden Relic perched at outer ledge
          { kind: 'sapphireGlass', isMandatory: true, x: -1.45, y: 0.342, z: 0, w: 0.78, h: 0.68, d: 0.72 },
          { kind: 'amberGlass', isMandatory: false, x: -1.45, y: 1.024, z: 0, w: 0.78, h: 0.68, d: 0.72 },
          { kind: 'goldenRelic', isMandatory: true, x: -1.62, y: 1.746, z: -0.08, w: 0.68, h: 0.76, d: 0.68 },
          // East Sapphire Tower + Golden Relic perched at outer ledge
          { kind: 'sapphireGlass', isMandatory: true, x: 1.45, y: 0.342, z: 0, w: 0.78, h: 0.68, d: 0.72 },
          { kind: 'amberGlass', isMandatory: false, x: 1.45, y: 1.024, z: 0, w: 0.78, h: 0.68, d: 0.72 },
          { kind: 'goldenRelic', isMandatory: true, x: 1.62, y: 1.746, z: -0.08, w: 0.68, h: 0.76, d: 0.68 },
        ],
        intendedSolution: [
          { x: -1.62, y: 1.72, z: -0.08, power: 0.94 },
          { x: -1.45, y: 0.35, z: 0, power: 0.92 },
          { x: 1.62, y: 1.72, z: -0.08, power: 0.94 },
          { x: 1.45, y: 0.35, z: 0, power: 0.92 },
        ],
      });

    // LEVEL 3 — NORMAL / CHAIN (Grand Temple): Twin Naphtha Explosive Amphorae Chain Reaction
    case 3:
      return makeLevelBase({
        id: 3,
        titleKey: 'lv3TitleNaphthaBridge',
        environmentId: 'grand_temple',
        difficultyCategory: 'NORMAL',
        objectiveType: 'chain',
        balls: 6,
        starThresholds: { three: 2, two: 4 },
        rewards: { coins: 200, diamonds: 0, xp: 50 },
        tables: [{ x: 0, y: 0, z: -1.2, width: 5.6, depth: 1.9, tableTheme: 'colonnade' }],
        pieces: [
          { kind: 'explosiveContainer', isMandatory: false, x: -1.35, y: 0.442, z: -1.2, radius: 0.36, height: 0.88, blastRadius: 2.25, blastImpulse: 18 },
          { kind: 'amberGlass', isMandatory: true, x: -2.05, y: 0.342, z: -1.2, w: 0.7, h: 0.68, d: 0.7 },
          { kind: 'potionBottle', potionColor: 'ruby', isMandatory: true, x: -2.05, y: 1.124, z: -1.2, radius: 0.3, height: 0.86 },
          { kind: 'explosiveContainer', isMandatory: false, x: 0.0, y: 0.442, z: -1.2, radius: 0.36, height: 0.88, blastRadius: 2.35, blastImpulse: 18 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 0.0, y: 1.364, z: -1.2, radius: 0.36, height: 0.94 },
          { kind: 'explosiveContainer', isMandatory: false, x: 1.35, y: 0.442, z: -1.2, radius: 0.36, height: 0.88, blastRadius: 2.25, blastImpulse: 18 },
          { kind: 'amberGlass', isMandatory: true, x: 2.05, y: 0.342, z: -1.2, w: 0.7, h: 0.68, d: 0.7 },
          { kind: 'potionBottle', potionColor: 'emerald', isMandatory: true, x: 2.05, y: 1.124, z: -1.2, radius: 0.3, height: 0.86 },
        ],
        intendedSolution: [
          { x: 0.0, y: 0.44, z: -1.2, power: 0.9 },
          { x: -1.35, y: 0.44, z: -1.2, power: 0.9 },
          { x: 1.35, y: 0.44, z: -1.2, power: 0.9 },
        ],
      });

    // LEVEL 4 — NORMAL / TREASURE (Royal Oasis): Emerald Crystals & Hidden Treasure Chests
    case 4:
      return makeLevelBase({
        id: 4,
        titleKey: 'lv4TitleOasisTreasury',
        environmentId: 'royal_oasis',
        difficultyCategory: 'NORMAL',
        objectiveType: 'treasure',
        balls: 7,
        starThresholds: { three: 3, two: 5 },
        rewards: { coins: 220, diamonds: 1, xp: 55 },
        tables: [{ x: 0, y: 0, z: 0, width: 5.5, depth: 2.1, tableTheme: 'oasis' }],
        pieces: [
          { kind: 'emeraldCrystal', isMandatory: true, x: -1.85, y: 0.472, z: 0.2, radius: 0.36, height: 0.94 },
          { kind: 'treasureChest', isMandatory: true, x: -1.85, y: 0.322, z: -0.58, w: 0.76, h: 0.64, d: 0.62 },
          { kind: 'sapphireGlass', isMandatory: false, x: 0, y: 0.342, z: 0.32, w: 0.86, h: 0.68, d: 0.68 },
          { kind: 'treasureChest', isMandatory: true, x: 0, y: 0.322, z: -0.52, w: 0.76, h: 0.64, d: 0.62 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 1.85, y: 0.472, z: 0.2, radius: 0.36, height: 0.94 },
          { kind: 'treasureChest', isMandatory: true, x: 1.85, y: 0.322, z: -0.58, w: 0.76, h: 0.64, d: 0.62 },
        ],
        intendedSolution: [
          { x: -1.85, y: 0.45, z: 0.2, power: 0.95 },
          { x: -1.85, y: 0.35, z: -0.58, power: 0.95 },
          { x: 0, y: 0.36, z: 0.32, power: 0.95 },
          { x: 0, y: 0.34, z: -0.52, power: 0.95 },
          { x: 1.85, y: 0.45, z: 0.2, power: 0.95 },
          { x: 1.85, y: 0.35, z: -0.58, power: 0.95 },
        ],
      });

    // LEVEL 5 — HARD / REINFORCED (Royal Oasis): Armored Reinforced Bastion with Weak-Point Mortar Lob
    case 5:
      return makeLevelBase({
        id: 5,
        titleKey: 'lv5TitleOasisBastion',
        environmentId: 'royal_oasis',
        difficultyCategory: 'HARD',
        objectiveType: 'reinforced',
        balls: 8,
        starThresholds: { three: 3, two: 5 },
        rewards: { coins: 260, diamonds: 2, xp: 70 },
        tables: [{ x: 0, y: 0, z: 0.08, width: 5.6, depth: 2.25, tableTheme: 'oasis' }],
        pieces: [
          // Front low armored reinforced bastion shield protecting explosive core
          { kind: 'reinforcedBlock', isMandatory: false, x: 0, y: 0.232, z: 0.74, w: 1.24, h: 0.46, d: 0.56, hp: 4 },
          { kind: 'explosiveContainer', isMandatory: false, x: 0, y: 0.442, z: -0.18, radius: 0.36, height: 0.88, blastRadius: 2.35, blastImpulse: 18 },
          // Left & Right Crystal Weakpoints holding Treasure Chest
          { kind: 'emeraldCrystal', isMandatory: true, x: -1.6, y: 0.472, z: -0.18, radius: 0.36, height: 0.94 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 1.6, y: 0.472, z: -0.18, radius: 0.36, height: 0.94 },
          { kind: 'amethystBlock', isMandatory: true, x: -0.82, y: 0.342, z: -0.18, w: 0.72, h: 0.68, d: 0.7 },
          { kind: 'amethystBlock', isMandatory: true, x: 0.82, y: 0.342, z: -0.18, w: 0.72, h: 0.68, d: 0.7 },
          { kind: 'treasureChest', isMandatory: true, x: 0, y: 1.21, z: -0.18, w: 0.76, h: 0.64, d: 0.62 },
        ],
        intendedSolution: [
          { x: 0, y: 0.46, z: -0.18, power: 0.4 }, // Mortar lob over armored reinforced kneewall!
          { x: -1.6, y: 0.47, z: -0.18, power: 0.92 },
          { x: 1.6, y: 0.47, z: -0.18, power: 0.92 },
          { x: 0, y: 0.4, z: -0.18, power: 0.42 },
        ],
      });

    // LEVEL 6 — NORMAL / DESTROY (Crystal Palace): Amethyst & Emerald Monolith Gallery
    case 6:
      return makeLevelBase({
        id: 6,
        titleKey: 'lv6TitleAmethystHall',
        environmentId: 'crystal_palace',
        difficultyCategory: 'NORMAL',
        objectiveType: 'destroy',
        balls: 7,
        starThresholds: { three: 4, two: 6 },
        rewards: { coins: 230, diamonds: 0, xp: 60 },
        tables: [{ x: 0, y: 0, z: 0, width: 5.6, depth: 2.0, tableTheme: 'purple' }],
        pieces: [
          { kind: 'amethystBlock', isMandatory: true, x: -1.7, y: 0.342, z: 0, w: 0.74, h: 0.68, d: 0.72 },
          { kind: 'emeraldCrystal', isMandatory: true, x: -1.7, y: 1.154, z: 0, radius: 0.35, height: 0.94 },
          { kind: 'amethystBlock', isMandatory: true, x: 0, y: 0.342, z: 0, w: 0.74, h: 0.68, d: 0.72 },
          { kind: 'amethystBlock', isMandatory: true, x: 0, y: 1.024, z: 0, w: 0.74, h: 0.68, d: 0.72 },
          { kind: 'potionBottle', potionColor: 'amethyst', isMandatory: true, x: 0, y: 1.806, z: 0, radius: 0.3, height: 0.86 },
          { kind: 'amethystBlock', isMandatory: true, x: 1.7, y: 0.342, z: 0, w: 0.74, h: 0.68, d: 0.72 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 1.7, y: 1.154, z: 0, radius: 0.35, height: 0.94 },
        ],
        intendedSolution: [
          { x: -1.7, y: 1.15, z: 0, power: 0.92 },
          { x: -1.7, y: 0.36, z: 0, power: 0.92 },
          { x: 0, y: 1.8, z: 0, power: 0.92 },
          { x: 0, y: 1.02, z: 0, power: 0.92 },
          { x: 0, y: 0.36, z: 0, power: 0.92 },
          { x: 1.7, y: 1.15, z: 0, power: 0.92 },
          { x: 1.7, y: 0.36, z: 0, power: 0.92 },
        ],
      });

    // LEVEL 7 — NORMAL / CHAIN (Crystal Palace): Crystal Prism Resonance Cascade
    case 7:
      return makeLevelBase({
        id: 7,
        titleKey: 'lv7TitlePrismCascade',
        environmentId: 'crystal_palace',
        difficultyCategory: 'NORMAL',
        objectiveType: 'chain',
        balls: 6,
        starThresholds: { three: 2, two: 4 },
        rewards: { coins: 240, diamonds: 1, xp: 60 },
        tables: [{ x: 0, y: 0, z: 0, width: 5.7, depth: 2.0, tableTheme: 'purple' }],
        pieces: [
          { kind: 'crystalPrism', isMandatory: false, x: -1.25, y: 0.532, z: 0, radius: 0.34, height: 1.06 },
          { kind: 'crystalPrism', isMandatory: false, x: 1.25, y: 0.532, z: 0, radius: 0.34, height: 1.06 },
          { kind: 'amberGlass', isMandatory: true, x: -2.1, y: 0.342, z: 0, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'amethystBlock', isMandatory: true, x: -0.42, y: 0.342, z: 0, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'amethystBlock', isMandatory: true, x: 0.42, y: 0.342, z: 0, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'amberGlass', isMandatory: true, x: 2.1, y: 0.342, z: 0, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 0, y: 1.154, z: 0, radius: 0.36, height: 0.94 },
        ],
        intendedSolution: [
          { x: -1.25, y: 0.54, z: 0, power: 0.92 },
          { x: 1.25, y: 0.54, z: 0, power: 0.92 },
          { x: 0, y: 0.5, z: 0, power: 0.92 },
        ],
      });

    // LEVEL 8 — NORMAL / MOVING (Desert Fortress): Patrol Obelisk Outpost
    case 8:
      return makeLevelBase({
        id: 8,
        titleKey: 'lv8TitlePatrolOutpost',
        environmentId: 'desert_fortress',
        difficultyCategory: 'NORMAL',
        objectiveType: 'moving',
        balls: 7,
        starThresholds: { three: 3, two: 5 },
        rewards: { coins: 250, diamonds: 1, xp: 65 },
        tables: [
          { x: -1.55, y: 0, z: -0.2, width: 2.1, depth: 1.85, tableTheme: 'fortress' },
          { x: 1.55, y: 0, z: -0.2, width: 2.1, depth: 1.85, tableTheme: 'fortress' },
        ],
        obstacles: [{ kind: 'patrolObelisk', x: 0, y: 1.35, z: 1.45, rangeX: 1.65, rangeY: 0.25, speed: 1.15, w: 0.68, h: 1.45, d: 0.52 }],
        pieces: [
          { kind: 'explosiveContainer', isMandatory: false, x: -1.55, y: 0.442, z: -0.2, radius: 0.36, height: 0.88, blastRadius: 2.2, blastImpulse: 17 },
          { kind: 'sapphireGlass', isMandatory: true, x: -2.18, y: 0.342, z: -0.2, w: 0.66, h: 0.68, d: 0.68 },
          { kind: 'treasureChest', isMandatory: true, x: -0.92, y: 0.322, z: -0.2, w: 0.68, h: 0.64, d: 0.62 },
          { kind: 'explosiveContainer', isMandatory: false, x: 1.55, y: 0.442, z: -0.2, radius: 0.36, height: 0.88, blastRadius: 2.2, blastImpulse: 17 },
          { kind: 'amberGlass', isMandatory: true, x: 2.18, y: 0.342, z: -0.2, w: 0.66, h: 0.68, d: 0.68 },
          { kind: 'treasureChest', isMandatory: true, x: 0.92, y: 0.322, z: -0.2, w: 0.68, h: 0.64, d: 0.62 },
        ],
        intendedSolution: [
          { x: -1.55, y: 0.44, z: -0.2, power: 0.92 },
          { x: 1.55, y: 0.44, z: -0.2, power: 0.92 },
        ],
      });

    // LEVEL 9 — NORMAL / RESCUE (Desert Fortress): Protect the Sacred Cat Relic!
    case 9:
      return makeLevelBase({
        id: 9,
        titleKey: 'lv9TitleRescueBastet',
        environmentId: 'desert_fortress',
        difficultyCategory: 'NORMAL',
        objectiveType: 'rescue',
        mode: 'protect',
        balls: 7,
        starThresholds: { three: 2, two: 4 },
        rewards: { coins: 260, diamonds: 1, xp: 70 },
        tables: [
          { x: -1.9, y: 0, z: 0, width: 1.45, depth: 1.75, tableTheme: 'fortress' },
          { x: 0, y: 0, z: 0, width: 1.55, depth: 1.75, tableTheme: 'gold' },
          { x: 1.9, y: 0, z: 0, width: 1.45, depth: 1.75, tableTheme: 'fortress' },
        ],
        pieces: [
          { kind: 'sacredCat', isMandatory: false, x: 0, y: 0.58, z: 0, radius: 0.45, height: 1.15 },
          { kind: 'sapphireGlass', isMandatory: true, x: -1.9, y: 0.342, z: 0, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'potionBottle', potionColor: 'ruby', isMandatory: true, x: -1.9, y: 1.124, z: 0, radius: 0.3, height: 0.86 },
          { kind: 'amberGlass', isMandatory: true, x: 1.9, y: 0.342, z: 0, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 1.9, y: 1.164, z: 0, radius: 0.34, height: 0.94 },
        ],
        intendedSolution: [
          { x: -1.9, y: 0.36, z: 0, power: 0.92 },
          { x: -1.9, y: 1.0, z: 0, power: 0.92 },
          { x: 1.9, y: 0.36, z: 0, power: 0.92 },
          { x: 1.9, y: 1.0, z: 0, power: 0.92 },
        ],
      });

    // LEVEL 10 — SUPER HARD / BOSS (Desert Fortress): Guardian Statue Boss Encounter!
    case 10:
      return makeLevelBase({
        id: 10,
        titleKey: 'lv10TitleBossGuardian',
        environmentId: 'desert_fortress',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'boss',
        mode: 'boss',
        balls: 10,
        starThresholds: { three: 5, two: 7 },
        rewards: { coins: 420, diamonds: 4, xp: 120 },
        tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.2, doubleDeck: true, tableTheme: 'fortress' }],
        obstacles: [{ kind: 'shield', y: 1.55, z: 1.65, rangeX: 2.05, speed: 1.25, w: 1.38, h: 0.8 }],
        boss: {
          weakpoints: [
            { x: -1.48, y: 2.48, z: 0.65, hp: 1 },
            { x: 1.48, y: 2.48, z: 0.65, hp: 1 },
            { x: 0, y: 1.85, z: 0.98, hp: 2 },
            { x: 0, y: 3.5, z: 0.98, hp: 1 },
          ],
        },
        intendedSolution: [
          { x: -1.48, y: 2.48, z: 0.65, power: 0.92 },
          { x: 1.48, y: 2.48, z: 0.65, power: 0.92 },
          { x: 0, y: 1.85, z: 0.98, power: 0.94, mode: 'heavy' },
          { x: 0, y: 3.5, z: 0.98, power: 0.94 },
        ],
      });

    // LEVEL 11 — HARD / REINFORCED (Nile Kingdom): Twin Armored Lockgates
    case 11:
      return makeLevelBase({
        id: 11,
        titleKey: 'lv11TitleNileLockgates',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'reinforced',
        balls: 8,
        starThresholds: { three: 3, two: 5 },
        rewards: { coins: 290, diamonds: 2, xp: 80 },
        tables: [{ x: 0, y: 0, z: 0.08, width: 5.8, depth: 2.25, tableTheme: 'nile' }],
        pieces: [
          { kind: 'reinforcedBlock', isMandatory: false, x: -1.45, y: 0.232, z: 0.74, w: 1.15, h: 0.46, d: 0.54, hp: 4 },
          { kind: 'reinforcedBlock', isMandatory: false, x: 1.45, y: 0.232, z: 0.74, w: 1.15, h: 0.46, d: 0.54, hp: 4 },
          { kind: 'explosiveContainer', isMandatory: false, x: -1.45, y: 0.442, z: -0.18, radius: 0.36, height: 0.88, blastRadius: 2.35, blastImpulse: 18 },
          { kind: 'explosiveContainer', isMandatory: false, x: 1.45, y: 0.442, z: -0.18, radius: 0.36, height: 0.88, blastRadius: 2.35, blastImpulse: 18 },
          { kind: 'sapphireGlass', isMandatory: true, x: -2.25, y: 0.342, z: -0.18, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'emeraldCrystal', isMandatory: true, x: -0.62, y: 0.472, z: -0.18, radius: 0.36, height: 0.94 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 0.62, y: 0.472, z: -0.18, radius: 0.36, height: 0.94 },
          { kind: 'sapphireGlass', isMandatory: true, x: 2.25, y: 0.342, z: -0.18, w: 0.72, h: 0.68, d: 0.72 },
        ],
        intendedSolution: [
          { x: -1.45, y: 0.46, z: -0.18, power: 0.4 },
          { x: 1.45, y: 0.46, z: -0.18, power: 0.4 },
        ],
      });

    // LEVEL 12 — HARD / TREASURE (Nile Kingdom): Sunken Lotus Treasury with Moving Shield
    case 12:
      return makeLevelBase({
        id: 12,
        titleKey: 'lv12TitleLotusTreasury',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'treasure',
        balls: 8,
        starThresholds: { three: 4, two: 6 },
        rewards: { coins: 300, diamonds: 2, xp: 80 },
        tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.1, tableTheme: 'nile' }],
        obstacles: [{ kind: 'shield', y: 1.35, z: 1.55, rangeX: 2.1, speed: 1.25, w: 1.35, h: 0.76 }],
        pieces: [
          { kind: 'treasureChest', isMandatory: true, x: -1.95, y: 0.322, z: 0, w: 0.76, h: 0.64, d: 0.62 },
          { kind: 'scarabTarget', isMandatory: true, x: -1.95, y: 1.024, z: 0, radius: 0.36 },
          { kind: 'treasureChest', isMandatory: true, x: 0, y: 0.322, z: 0, w: 0.76, h: 0.64, d: 0.62 },
          { kind: 'scarabTarget', isMandatory: true, x: 0, y: 1.024, z: 0, radius: 0.36 },
          { kind: 'treasureChest', isMandatory: true, x: 1.95, y: 0.322, z: 0, w: 0.76, h: 0.64, d: 0.62 },
          { kind: 'amberGlass', isMandatory: true, x: 1.95, y: 0.984, z: 0, w: 0.7, h: 0.68, d: 0.7 },
        ],
        intendedSolution: [
          { x: -1.95, y: 1.02, z: 0, power: 0.92 },
          { x: -1.95, y: 0.34, z: 0, power: 0.92 },
          { x: 0, y: 1.02, z: 0, power: 0.92 },
          { x: 0, y: 0.34, z: 0, power: 0.92 },
          { x: 1.95, y: 0.98, z: 0, power: 0.92 },
          { x: 1.95, y: 0.34, z: 0, power: 0.92 },
        ],
      });

    // LEVEL 13 — HARD / CHAIN (Nile Kingdom): Dual-Deck Domino Cataract
    case 13:
      return makeLevelBase({
        id: 13,
        titleKey: 'lv13TitleDominoCataract',
        environmentId: 'nile_kingdom',
        difficultyCategory: 'HARD',
        objectiveType: 'chain',
        balls: 7,
        starThresholds: { three: 2, two: 4 },
        rewards: { coins: 310, diamonds: 2, xp: 85 },
        tables: [
          { x: -1.55, y: 0, z: -0.15, width: 2.35, depth: 2.0, tableTheme: 'nile' },
          { x: 1.55, y: 0, z: 0.15, width: 2.35, depth: 2.0, tableTheme: 'nile' },
        ],
        pieces: [
          // West Cataract
          { kind: 'explosiveContainer', isMandatory: false, x: -1.55, y: 0.442, z: -0.15, radius: 0.36, height: 0.88, blastRadius: 2.25, blastImpulse: 18 },
          { kind: 'sapphireGlass', isMandatory: true, x: -2.28, y: 0.342, z: -0.15, w: 0.68, h: 0.68, d: 0.68 },
          { kind: 'emeraldCrystal', isMandatory: true, x: -0.82, y: 0.472, z: -0.15, radius: 0.35, height: 0.94 },
          { kind: 'potionBottle', potionColor: 'sapphire', isMandatory: true, x: -1.55, y: 1.32, z: -0.15, radius: 0.3, height: 0.86 },
          // East Cataract
          { kind: 'crystalPrism', isMandatory: false, x: 1.55, y: 0.532, z: 0.15, radius: 0.34, height: 1.06 },
          { kind: 'amethystBlock', isMandatory: true, x: 0.82, y: 0.342, z: 0.15, w: 0.68, h: 0.68, d: 0.68 },
          { kind: 'amberGlass', isMandatory: true, x: 2.28, y: 0.342, z: 0.15, w: 0.68, h: 0.68, d: 0.68 },
          { kind: 'potionBottle', potionColor: 'emerald', isMandatory: true, x: 1.55, y: 1.5, z: 0.15, radius: 0.3, height: 0.86 },
        ],
        intendedSolution: [
          { x: -1.55, y: 0.44, z: -0.15, power: 0.92 },
          { x: 1.55, y: 0.53, z: 0.15, power: 0.92 },
        ],
      });

    // LEVEL 14 — HARD / MOVING (Ancient Treasure Vault): Overhead Propeller Vault
    case 14:
      return makeLevelBase({
        id: 14,
        titleKey: 'lv14TitlePropellerVault',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'HARD',
        objectiveType: 'moving',
        balls: 8,
        starThresholds: { three: 3, two: 5 },
        rewards: { coins: 330, diamonds: 2, xp: 90 },
        tables: [
          { x: -1.65, y: 0, z: -0.2, width: 2.1, depth: 1.9, tableTheme: 'gold' },
          { x: 1.65, y: 0, z: -0.2, width: 2.1, depth: 1.9, tableTheme: 'gold' },
        ],
        obstacles: [{ kind: 'propeller', pivotX: 0, pivotY: 2.15, z: 1.48, poleLength: 5.4, bladeSpan: 1.95, speed: 1.3 }],
        pieces: [
          { kind: 'amethystBlock', isMandatory: true, x: -2.15, y: 0.342, z: -0.2, w: 0.72, h: 0.68, d: 0.7 },
          { kind: 'explosiveContainer', isMandatory: false, x: -1.3, y: 0.442, z: -0.2, radius: 0.36, height: 0.88, blastRadius: 2.25, blastImpulse: 18 },
          { kind: 'treasureChest', isMandatory: true, x: -2.15, y: 1.004, z: -0.2, w: 0.72, h: 0.64, d: 0.62 },
          { kind: 'amethystBlock', isMandatory: true, x: 2.15, y: 0.342, z: -0.2, w: 0.72, h: 0.68, d: 0.7 },
          { kind: 'explosiveContainer', isMandatory: false, x: 1.3, y: 0.442, z: -0.2, radius: 0.36, height: 0.88, blastRadius: 2.25, blastImpulse: 18 },
          { kind: 'treasureChest', isMandatory: true, x: 2.15, y: 1.004, z: -0.2, w: 0.72, h: 0.64, d: 0.62 },
        ],
        intendedSolution: [
          { x: -1.3, y: 0.44, z: -0.2, power: 0.92 },
          { x: 1.3, y: 0.44, z: -0.2, power: 0.92 },
        ],
      });

    // LEVEL 15 — SUPER HARD / REINFORCED (Ancient Treasure Vault): Golden Phalanx Citadel
    case 15:
      return makeLevelBase({
        id: 15,
        titleKey: 'lv15TitleGoldenPhalanx',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'reinforced',
        balls: 10,
        starThresholds: { three: 4, two: 7 },
        rewards: { coins: 450, diamonds: 4, xp: 130 },
        tables: [{ x: 0, y: 0, z: 0.08, width: 6.0, depth: 2.35, doubleDeck: true, tableTheme: 'gold' }],
        pieces: [
          // Front Reinforced Shield Wall (low armored kneewalls rewarding mortar lobbing!)
          { kind: 'reinforcedBlock', isMandatory: false, x: -1.35, y: 0.232, z: 0.74, w: 1.12, h: 0.46, d: 0.54, hp: 4 },
          { kind: 'reinforcedBlock', isMandatory: false, x: 0, y: 0.232, z: 0.74, w: 1.12, h: 0.46, d: 0.54, hp: 4 },
          { kind: 'reinforcedBlock', isMandatory: false, x: 1.35, y: 0.232, z: 0.74, w: 1.12, h: 0.46, d: 0.54, hp: 4 },
          // Inner Explosive Core & 6 Mandatory Crystal/Treasure Objectives
          { kind: 'explosiveContainer', isMandatory: false, x: -1.45, y: 0.442, z: -0.22, radius: 0.36, height: 0.88, blastRadius: 2.4, blastImpulse: 18 },
          { kind: 'explosiveContainer', isMandatory: false, x: 1.45, y: 0.442, z: -0.22, radius: 0.36, height: 0.88, blastRadius: 2.4, blastImpulse: 18 },
          { kind: 'emeraldCrystal', isMandatory: true, x: -2.35, y: 0.472, z: -0.22, radius: 0.36, height: 0.94 },
          { kind: 'treasureChest', isMandatory: true, x: -0.65, y: 0.322, z: -0.22, w: 0.72, h: 0.64, d: 0.62 },
          { kind: 'treasureChest', isMandatory: true, x: 0.65, y: 0.322, z: -0.22, w: 0.72, h: 0.64, d: 0.62 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 2.35, y: 0.472, z: -0.22, radius: 0.36, height: 0.94 },
          { kind: 'potionBottle', potionColor: 'ruby', isMandatory: true, x: -0.65, y: 1.074, z: -0.22, radius: 0.3, height: 0.86 },
          { kind: 'potionBottle', potionColor: 'sapphire', isMandatory: true, x: 0.65, y: 1.074, z: -0.22, radius: 0.3, height: 0.86 },
        ],
        intendedSolution: [
          { x: -1.45, y: 0.46, z: -0.22, power: 0.4 },
          { x: 1.45, y: 0.46, z: -0.22, power: 0.4 },
          { x: -2.35, y: 0.48, z: -0.22, power: 0.92 },
          { x: 2.35, y: 0.48, z: -0.22, power: 0.92 },
        ],
      });

    // LEVEL 16 — HARD / RESCUE (Giza Courtyard): Sanctuary of Bastet Behind Granite Wall
    case 16:
      return makeLevelBase({
        id: 16,
        titleKey: 'lv16TitleSanctuaryBastet',
        environmentId: 'giza_courtyard',
        difficultyCategory: 'HARD',
        objectiveType: 'rescue',
        mode: 'protect',
        balls: 7,
        starThresholds: { three: 2, two: 4 },
        rewards: { coins: 340, diamonds: 2, xp: 95 },
        tables: [
          { x: -1.9, y: 0, z: 0, width: 1.5, depth: 1.8, tableTheme: 'gold' },
          { x: 1.25, y: 0, z: 0, width: 3.1, depth: 2.0, tableTheme: 'wood' },
        ],
        staticWalls: [{ x: -0.82, y: 0.8, z: 0, w: 0.36, h: 1.6, d: 1.5 }],
        pieces: [
          { kind: 'sacredCat', isMandatory: false, x: -1.9, y: 0.58, z: 0, radius: 0.45, height: 1.15 },
          { kind: 'explosiveContainer', isMandatory: false, x: 1.25, y: 0.442, z: 0, radius: 0.36, height: 0.88, blastRadius: 2.2, blastImpulse: 17 },
          { kind: 'sapphireGlass', isMandatory: true, x: 0.42, y: 0.342, z: 0, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'amberGlass', isMandatory: true, x: 2.08, y: 0.342, z: 0, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 0.42, y: 1.154, z: 0, radius: 0.34, height: 0.94 },
          { kind: 'potionBottle', potionColor: 'amethyst', isMandatory: true, x: 2.08, y: 1.124, z: 0, radius: 0.3, height: 0.86 },
        ],
        intendedSolution: [
          { x: 1.25, y: 0.44, z: 0, power: 0.92 },
          { x: 0.42, y: 0.8, z: 0, power: 0.92 },
          { x: 2.08, y: 0.8, z: 0, power: 0.92 },
        ],
      });

    // LEVEL 17 — HARD / MOVING (Crystal Palace): Pendulum Hammer Sanctum
    case 17:
      return makeLevelBase({
        id: 17,
        titleKey: 'lv17TitleHammerSanctum',
        environmentId: 'crystal_palace',
        difficultyCategory: 'HARD',
        objectiveType: 'moving',
        balls: 8,
        starThresholds: { three: 3, two: 5 },
        rewards: { coins: 350, diamonds: 2, xp: 95 },
        tables: [{ x: 0, y: 0, z: -0.2, width: 5.8, depth: 2.0, tableTheme: 'purple' }],
        obstacles: [{ kind: 'hammer', pivotX: 0, pivotY: 7.7, z: 1.85, armLength: 5.3, maxAngle: 0.68, speed: 1.28 }],
        pieces: [
          { kind: 'crystalPrism', isMandatory: false, x: -1.65, y: 0.532, z: -0.2, radius: 0.34, height: 1.06 },
          { kind: 'amethystBlock', isMandatory: true, x: -2.4, y: 0.342, z: -0.2, w: 0.68, h: 0.68, d: 0.68 },
          { kind: 'emeraldCrystal', isMandatory: true, x: -0.82, y: 0.472, z: -0.2, radius: 0.35, height: 0.94 },
          { kind: 'treasureChest', isMandatory: true, x: 0, y: 0.322, z: -0.2, w: 0.72, h: 0.64, d: 0.62 },
          { kind: 'emeraldCrystal', isMandatory: true, x: 0.82, y: 0.472, z: -0.2, radius: 0.35, height: 0.94 },
          { kind: 'crystalPrism', isMandatory: false, x: 1.65, y: 0.532, z: -0.2, radius: 0.34, height: 1.06 },
          { kind: 'amethystBlock', isMandatory: true, x: 2.4, y: 0.342, z: -0.2, w: 0.68, h: 0.68, d: 0.68 },
        ],
        intendedSolution: [
          { x: -1.65, y: 0.53, z: -0.2, power: 0.92 },
          { x: 1.65, y: 0.53, z: -0.2, power: 0.92 },
          { x: 0, y: 0.34, z: -0.2, power: 0.92 },
        ],
      });

    // LEVEL 18 — SUPER HARD / CHAIN (Grand Temple): Monumental Colonnade Cataclysm
    case 18:
      return makeLevelBase({
        id: 18,
        titleKey: 'lv18TitleColonnadeCataclysm',
        environmentId: 'grand_temple',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'chain',
        balls: 10,
        starThresholds: { three: 4, two: 7 },
        rewards: { coins: 460, diamonds: 4, xp: 135 },
        tables: [{ x: 0, y: 0, z: -1.4, width: 6.1, depth: 2.0, tableTheme: 'colonnade' }],
        pieces: [
          // 3 Chambered Explosive Bays + 8 Mandatory Crystal/Potion/Glass Objectives
          { kind: 'explosiveContainer', isMandatory: false, x: -2.05, y: 0.442, z: -1.4, radius: 0.35, height: 0.88, blastRadius: 2.25, blastImpulse: 18 },
          { kind: 'sapphireGlass', isMandatory: true, x: -2.72, y: 0.342, z: -1.4, w: 0.66, h: 0.68, d: 0.68 },
          { kind: 'potionBottle', potionColor: 'sapphire', isMandatory: true, x: -2.72, y: 1.124, z: -1.4, radius: 0.29, height: 0.84 },
          { kind: 'emeraldCrystal', isMandatory: true, x: -1.18, y: 0.472, z: -1.4, radius: 0.35, height: 0.94 },

          { kind: 'explosiveContainer', isMandatory: false, x: 0, y: 0.442, z: -1.4, radius: 0.35, height: 0.88, blastRadius: 2.35, blastImpulse: 18 },
          { kind: 'amethystBlock', isMandatory: true, x: 0, y: 1.24, z: -1.4, w: 0.72, h: 0.68, d: 0.72 },
          { kind: 'treasureChest', isMandatory: true, x: 0, y: 1.91, z: -1.4, w: 0.72, h: 0.64, d: 0.62 },

          { kind: 'emeraldCrystal', isMandatory: true, x: 1.18, y: 0.472, z: -1.4, radius: 0.35, height: 0.94 },
          { kind: 'explosiveContainer', isMandatory: false, x: 2.05, y: 0.442, z: -1.4, radius: 0.35, height: 0.88, blastRadius: 2.25, blastImpulse: 18 },
          { kind: 'amberGlass', isMandatory: true, x: 2.72, y: 0.342, z: -1.4, w: 0.66, h: 0.68, d: 0.68 },
          { kind: 'potionBottle', potionColor: 'ruby', isMandatory: true, x: 2.72, y: 1.124, z: -1.4, radius: 0.29, height: 0.84 },
        ],
        intendedSolution: [
          { x: -2.05, y: 0.44, z: -1.4, power: 0.92 },
          { x: 0, y: 0.44, z: -1.4, power: 0.92 },
          { x: 2.05, y: 0.44, z: -1.4, power: 0.92 },
        ],
      });

    // LEVEL 19 — HARD / TREASURE (Ancient Treasure Vault): Hidden Scarab Chamber
    case 19:
      return makeLevelBase({
        id: 19,
        titleKey: 'lv19TitleScarabChamber',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'HARD',
        objectiveType: 'treasure',
        balls: 9,
        starThresholds: { three: 4, two: 6 },
        rewards: { coins: 390, diamonds: 3, xp: 105 },
        tables: [{ x: 0, y: 0, z: -0.2, width: 5.9, depth: 2.2, tableTheme: 'gold' }],
        obstacles: [{ kind: 'patrolObelisk', x: 0, y: 1.5, z: 1.55, rangeX: 1.9, rangeY: 0.3, speed: 1.35, w: 0.7, h: 1.48, d: 0.54 }],
        pieces: [
          { kind: 'amberGlass', isMandatory: false, x: -1.9, y: 0.342, z: 0.35, w: 0.72, h: 0.68, d: 0.66 },
          { kind: 'treasureChest', isMandatory: true, x: -1.9, y: 0.322, z: -0.62, w: 0.74, h: 0.64, d: 0.62 },
          { kind: 'scarabTarget', isMandatory: true, x: -1.9, y: 1.024, z: -0.62, radius: 0.36 },

          { kind: 'egyptianStone', isMandatory: false, x: 0, y: 0.342, z: 0.42, w: 0.84, h: 0.68, d: 0.62, hp: 3 },
          { kind: 'explosiveContainer', isMandatory: false, x: 0, y: 0.442, z: -0.58, radius: 0.36, height: 0.88, blastRadius: 2.25, blastImpulse: 18 },
          { kind: 'treasureChest', isMandatory: true, x: 0, y: 1.22, z: -0.58, w: 0.74, h: 0.64, d: 0.62 },

          { kind: 'amberGlass', isMandatory: false, x: 1.9, y: 0.342, z: 0.35, w: 0.72, h: 0.68, d: 0.66 },
          { kind: 'treasureChest', isMandatory: true, x: 1.9, y: 0.322, z: -0.62, w: 0.74, h: 0.64, d: 0.62 },
          { kind: 'scarabTarget', isMandatory: true, x: 1.9, y: 1.024, z: -0.62, radius: 0.36 },
        ],
        intendedSolution: [
          { x: -1.9, y: 0.36, z: 0.35, power: 0.94 },
          { x: -1.9, y: 0.36, z: -0.62, power: 0.94 },
          { x: -1.9, y: 1.02, z: -0.62, power: 0.94 },
          { x: 0, y: 0.46, z: -0.58, power: 0.44 },
          { x: 1.9, y: 0.36, z: 0.35, power: 0.94 },
          { x: 1.9, y: 0.36, z: -0.62, power: 0.94 },
          { x: 1.9, y: 1.02, z: -0.62, power: 0.94 },
        ],
      });

    // LEVEL 20 — SUPER HARD / BOSS (Ancient Treasure Vault): Pharaoh Sovereign Boss Encounter!
    case 20:
      return makeLevelBase({
        id: 20,
        titleKey: 'lv20TitleBossSovereign',
        environmentId: 'ancient_treasure_vault',
        difficultyCategory: 'SUPER_HARD',
        objectiveType: 'boss',
        mode: 'boss',
        balls: 12,
        starThresholds: { three: 6, two: 9 },
        rewards: { coins: 650, diamonds: 8, xp: 180 },
        tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.3, doubleDeck: true, tableTheme: 'gold' }],
        obstacles: [
          { kind: 'patrolObelisk', x: -1.35, y: 1.65, z: 1.55, rangeX: 0.85, rangeY: 0.25, speed: 1.3, phase: 0, w: 0.64, h: 1.35, d: 0.5 },
          { kind: 'patrolObelisk', x: 1.35, y: 1.65, z: 1.55, rangeX: 0.85, rangeY: 0.25, speed: 1.3, phase: Math.PI, w: 0.64, h: 1.35, d: 0.5 },
        ],
        boss: {
          weakpoints: [
            { x: -1.48, y: 2.48, z: 0.65, hp: 2 },
            { x: 1.48, y: 2.48, z: 0.65, hp: 2 },
            { x: -0.55, y: 1.62, z: 0.98, hp: 1 },
            { x: 0.55, y: 1.62, z: 0.98, hp: 1 },
            { x: 0, y: 3.5, z: 0.98, hp: 2 },
          ],
        },
        intendedSolution: [
          { x: -1.48, y: 2.48, z: 0.65, power: 0.94, mode: 'heavy' },
          { x: 1.48, y: 2.48, z: 0.65, power: 0.94, mode: 'heavy' },
          { x: -0.55, y: 1.62, z: 0.98, power: 0.94 },
          { x: 0.55, y: 1.62, z: 0.98, power: 0.94 },
          { x: 0, y: 3.5, z: 0.98, power: 0.95, mode: 'heavy' },
        ],
      });

    default:
      return null;
  }
}

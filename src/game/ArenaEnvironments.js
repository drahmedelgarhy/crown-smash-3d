import * as THREE from 'three';

/**
 * EGYSMASH — 7 Visually Distinct Egyptian Fantasy Arena Environments (Milestone 3)
 * Each arena defines:
 * - Original lighting rig (hemisphere, sun, rim)
 * - Background image + CSS atmospheric mood filter
 * - Camera framing variation (kept cleanly aligned with cannon plinth & static platforms)
 * - Preferred platform deck theme
 * - Lightweight 3D architectural backdrop group (purely visual behind z <= -4.8, zero physics interference)
 */

export const ARENA_ENVIRONMENTS = Object.freeze({
  giza_courtyard: {
    id: 'giza_courtyard',
    worldKey: 'arenaGizaCourtyard',
    theme: 'giza',
    bg: './assets/bg_oasis_temples.jpg',
    bgFilter: 'brightness(1.03) saturate(1.12)',
    tableTheme: 'wood',
    cameraZOffset: 0.0,
    cameraYOffset: 0.0,
    lookYOffset: 0.0,
    sun: { color: 0xfffaf0, intensity: 1.62, pos: [5.0, 12.0, 10.5] },
    hemi: { sky: 0xffffff, ground: 0xe6d4a8, intensity: 1.24 },
    rim: { color: 0xb8f2ff, intensity: 0.56 },
    accentHex: 0xffd438,
    pillarHex: 0xf7e4be,
    trimHex: 0x7a34f0,
  },
  grand_temple: {
    id: 'grand_temple',
    worldKey: 'arenaGrandTemple',
    theme: 'karnak',
    bg: './assets/bg_nile_crystal_valley.jpg',
    bgFilter: 'brightness(1.03) saturate(1.12)',
    tableTheme: 'colonnade',
    cameraPreset: 'grandTemple',
    cameraZOffset: 0.0,
    cameraYOffset: 0.0,
    lookYOffset: 0.0,
    sun: { color: 0xfff3d4, intensity: 1.64, pos: [6.0, 11.2, 10.0] },
    hemi: { sky: 0xf0fbff, ground: 0xbce696, intensity: 1.22 },
    rim: { color: 0xffe494, intensity: 0.54 },
    accentHex: 0xffc830,
    pillarHex: 0xf4dca8,
    trimHex: 0x2654e0,
  },
  royal_oasis: {
    id: 'royal_oasis',
    worldKey: 'arenaRoyalOasis',
    theme: 'oasis',
    bg: './assets/bg_oasis_temples.jpg',
    bgFilter: 'brightness(1.04) saturate(1.14)',
    tableTheme: 'oasis',
    cameraZOffset: 0.35,
    cameraYOffset: 0.14,
    lookYOffset: 0.06,
    sun: { color: 0xfffef4, intensity: 1.64, pos: [4.5, 12.2, 10.2] },
    hemi: { sky: 0xe4fcff, ground: 0xa6e6a8, intensity: 1.25 },
    rim: { color: 0x6effd4, intensity: 0.54 },
    accentHex: 0x16db93,
    pillarHex: 0xfaebd0,
    trimHex: 0x10b885,
  },
  crystal_palace: {
    id: 'crystal_palace',
    worldKey: 'arenaCrystalPalace',
    theme: 'crystal',
    bg: './assets/bg_nile_crystal_valley.jpg',
    bgFilter: 'brightness(1.04) saturate(1.14)',
    tableTheme: 'purple',
    cameraZOffset: 0.5,
    cameraYOffset: 0.16,
    lookYOffset: 0.08,
    sun: { color: 0xf8fcff, intensity: 1.62, pos: [-4.2, 12.2, 10.4] },
    hemi: { sky: 0xdff6ff, ground: 0x9ce298, intensity: 1.26 },
    rim: { color: 0x52f2ff, intensity: 0.68 },
    accentHex: 0x38d6ff,
    pillarHex: 0xf2e4c8,
    trimHex: 0x5b3ce8,
  },
  desert_fortress: {
    id: 'desert_fortress',
    worldKey: 'arenaDesertFortress',
    theme: 'fortress',
    bg: './assets/bg_pharaoh_meadow.jpg',
    bgFilter: 'brightness(1.03) saturate(1.12)',
    tableTheme: 'fortress',
    cameraZOffset: 0.42,
    cameraYOffset: 0.18,
    lookYOffset: 0.08,
    sun: { color: 0xfff2cf, intensity: 1.64, pos: [6.8, 11.4, 9.6] },
    hemi: { sky: 0xfff6e0, ground: 0xc8de98, intensity: 1.22 },
    rim: { color: 0xffc864, intensity: 0.54 },
    accentHex: 0xff8c24,
    pillarHex: 0xe6bd82,
    trimHex: 0x5632c9,
  },
  nile_kingdom: {
    id: 'nile_kingdom',
    worldKey: 'arenaNileKingdom',
    theme: 'nile',
    bg: './assets/bg_alexandria_lagoon.jpg',
    bgFilter: 'brightness(1.04) saturate(1.14)',
    tableTheme: 'nile',
    cameraZOffset: 0.3,
    cameraYOffset: 0.1,
    lookYOffset: 0.04,
    sun: { color: 0xfffdf4, intensity: 1.65, pos: [5.5, 12.4, 10.5] },
    hemi: { sky: 0xd8f8ff, ground: 0x76e0ec, intensity: 1.28 },
    rim: { color: 0x4ae8ff, intensity: 0.62 },
    accentHex: 0x12d4f0,
    pillarHex: 0xfbf0d6,
    trimHex: 0x702ee6,
  },
  ancient_treasure_vault: {
    id: 'ancient_treasure_vault',
    worldKey: 'arenaTreasureVault',
    theme: 'vault',
    bg: './assets/bg_pharaoh_meadow.jpg',
    bgFilter: 'brightness(1.04) saturate(1.15)',
    tableTheme: 'gold',
    cameraZOffset: 0.38,
    cameraYOffset: 0.14,
    lookYOffset: 0.06,
    sun: { color: 0xfff1ba, intensity: 1.66, pos: [3.8, 11.8, 10.0] },
    hemi: { sky: 0xfff8dc, ground: 0xd6d28a, intensity: 1.24 },
    rim: { color: 0x62ffba, intensity: 0.56 },
    accentHex: 0xffd838,
    pillarHex: 0xf8db86,
    trimHex: 0x18b874,
  },
});

export const ARENA_ENVIRONMENT_IDS = Object.freeze(Object.keys(ARENA_ENVIRONMENTS));

export function getArenaEnvironment(envIdOrTheme) {
  if (envIdOrTheme && ARENA_ENVIRONMENTS[envIdOrTheme]) {
    return ARENA_ENVIRONMENTS[envIdOrTheme];
  }
  const legacyMap = {
    giza: 'giza_courtyard',
    karnak: 'grand_temple',
    nubia: 'nile_kingdom',
    oasis: 'royal_oasis',
    crystal: 'crystal_palace',
    fortress: 'desert_fortress',
    nile: 'nile_kingdom',
    vault: 'ancient_treasure_vault',
  };
  const resolved = legacyMap[envIdOrTheme] || 'giza_courtyard';
  return ARENA_ENVIRONMENTS[resolved];
}

export function getEnvironmentForLevel(levelNum) {
  const lv = Math.max(1, Math.floor(levelNum || 1));
  if (lv === 1) return ARENA_ENVIRONMENTS.giza_courtyard;
  if (lv === 86) return ARENA_ENVIRONMENTS.grand_temple;
  const idx = Math.floor((lv - 1) / 3) % ARENA_ENVIRONMENT_IDS.length;
  return ARENA_ENVIRONMENTS[ARENA_ENVIRONMENT_IDS[idx]];
}

/**
 * Builds a lightweight, batched 3D architectural framing backdrop placed strictly
 * behind the stage (z = -5.6 to -8.6) with zero collision bodies and minimal draw calls.
 */
export function createArenaBackdropGroup(envId, sharedGoldMat = null) {
  const env = getArenaEnvironment(envId);
  const group = new THREE.Group();
  group.name = `arenaBackdrop_${env.id}`;

  // Subtle sunlit magical golden/crystal sparkle motes floating far behind the stage (z = -7.2 to -9.4)
  // so the lush Pixar painted island, lagoon, valley & oasis backdrops remain 100% crisp and unobstructed!
  const sparkleMat = new THREE.MeshBasicMaterial({
    color: env.accentHex || 0xffe885,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const whiteGlintMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  const glintGeo = new THREE.OctahedronGeometry(0.11, 0);
  const positions = [
    [-3.4, 4.6, -7.8, 0.85],
    [3.5, 4.9, -8.2, 0.95],
    [-2.4, 2.9, -8.8, 0.7],
    [2.7, 3.1, -8.5, 0.75],
    [-4.1, 1.4, -7.4, 0.65],
    [4.0, 1.6, -7.6, 0.65],
  ];

  positions.forEach(([px, py, pz, sc], idx) => {
    const mote = new THREE.Mesh(glintGeo, idx % 2 === 0 ? whiteGlintMat : sparkleMat);
    mote.position.set(px, py, pz);
    mote.scale.set(sc * 0.75, sc * 1.45, sc * 0.75);
    group.add(mote);
  });

  return group;
}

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

  const pillarMat = new THREE.MeshPhongMaterial({
    color: env.pillarHex,
    specular: 0xfff5db,
    shininess: 38,
  });
  const trimMat = new THREE.MeshPhongMaterial({
    color: env.trimHex,
    specular: 0x99d6ff,
    shininess: 72,
  });
  const accentMat = new THREE.MeshPhongMaterial({
    color: env.accentHex,
    emissive: env.accentHex,
    emissiveIntensity: 0.42,
    specular: 0xffffff,
    shininess: 120,
  });
  const goldMat =
    sharedGoldMat ||
    new THREE.MeshPhongMaterial({
      color: 0xffcf26,
      specular: 0xfffce0,
      shininess: 115,
      emissive: 0x593000,
      emissiveIntensity: 0.24,
    });

  // Flanking Egyptian architectural monoliths / pylons positioned far outside playable bounds
  const sideXs = [-5.4, 5.4];
  const backZ = -6.2;

  if (env.id === 'crystal_palace') {
    // Twin glowing amethyst crystal spires + suspended diamond prism rings
    const spireGeo = new THREE.CylinderGeometry(0.18, 0.72, 6.2, 6);
    const gemGeo = new THREE.OctahedronGeometry(0.68, 0);
    sideXs.forEach((sx) => {
      const spire = new THREE.Mesh(spireGeo, trimMat);
      spire.position.set(sx, 0.8, backZ);
      group.add(spire);
      const crownGem = new THREE.Mesh(gemGeo, accentMat);
      crownGem.position.set(sx, 4.35, backZ);
      crownGem.scale.set(0.85, 1.35, 0.85);
      group.add(crownGem);
    });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.14, 8, 28, Math.PI), accentMat);
    arch.position.set(0, 1.8, backZ - 1.2);
    group.add(arch);
  } else if (env.id === 'royal_oasis' || env.id === 'nile_kingdom') {
    // Fluted sandstone lotus columns + stylized palm canopy fronds flanking the arena
    const colGeo = new THREE.CylinderGeometry(0.36, 0.46, 5.4, 10);
    const frondMat = new THREE.MeshPhongMaterial({ color: 0x16b868, specular: 0xb8ffda, shininess: 48 });
    const frondGeo = new THREE.ConeGeometry(0.95, 2.1, 6);
    sideXs.forEach((sx) => {
      const col = new THREE.Mesh(colGeo, pillarMat);
      col.position.set(sx, 0.5, backZ);
      group.add(col);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.38, 0.56, 10), trimMat);
      cap.position.set(sx, 3.35, backZ);
      group.add(cap);
      const canopy = new THREE.Mesh(frondGeo, frondMat);
      canopy.position.set(sx * 1.06, 4.45, backZ - 0.4);
      canopy.rotation.z = sx > 0 ? -0.35 : 0.35;
      group.add(canopy);
    });
    const waterRibbon = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 2.2),
      new THREE.MeshBasicMaterial({ color: env.id === 'royal_oasis' ? 0x16e0c2 : 0x1aa8ff, transparent: true, opacity: 0.28 })
    );
    waterRibbon.rotation.x = -Math.PI / 2;
    waterRibbon.position.set(0, -2.55, backZ + 0.5);
    group.add(waterRibbon);
  } else if (env.id === 'desert_fortress') {
    // Stepped fortress watchtowers with glowing fire braziers
    const towerGeo = new THREE.BoxGeometry(1.55, 5.8, 1.45);
    const flameGeo = new THREE.OctahedronGeometry(0.46, 0);
    sideXs.forEach((sx) => {
      const tower = new THREE.Mesh(towerGeo, pillarMat);
      tower.position.set(sx, 0.7, backZ);
      group.add(tower);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.28, 1.56), trimMat);
      band.position.set(sx, 2.8, backZ);
      group.add(band);
      const flame = new THREE.Mesh(flameGeo, accentMat);
      flame.position.set(sx, 4.05, backZ);
      flame.scale.set(0.85, 1.35, 0.85);
      group.add(flame);
    });
  } else if (env.id === 'ancient_treasure_vault') {
    // Golden obelisk guardians + emerald treasury vault arch
    const obGeo = new THREE.CylinderGeometry(0.24, 0.58, 5.8, 4);
    sideXs.forEach((sx) => {
      const ob = new THREE.Mesh(obGeo, goldMat);
      ob.rotation.y = Math.PI / 4;
      ob.position.set(sx, 0.7, backZ);
      group.add(ob);
      const emeraldTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), trimMat);
      emeraldTop.position.set(sx, 4.05, backZ);
      group.add(emeraldTop);
    });
    const vaultBeam = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.42, 0.6), goldMat);
    vaultBeam.position.set(0, 4.55, backZ - 0.6);
    group.add(vaultBeam);
  } else {
    // giza_courtyard & grand_temple: monumental fluted sandstone pylons + golden winged sun-disc crest
    const pylonGeo = new THREE.CylinderGeometry(0.42, 0.54, 5.6, 12);
    sideXs.forEach((sx) => {
      const pylon = new THREE.Mesh(pylonGeo, pillarMat);
      pylon.position.set(sx, 0.6, backZ);
      group.add(pylon);
      const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.44, 0.54, 12), trimMat);
      capital.position.set(sx, 3.55, backZ);
      group.add(capital);
      const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.08, 6, 14), goldMat);
      goldBand.rotation.x = Math.PI / 2;
      goldBand.position.set(sx, 3.22, backZ);
      group.add(goldBand);
    });
  }

  return group;
}

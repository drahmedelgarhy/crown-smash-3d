import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

import {
  MATERIAL_PROFILES,
  ORIGINAL_DESTRUCTIBLE_KINDS,
  resolvePieceMaterial,
} from '../src/game/PhysicsMaterials.js';
import {
  ARENA_ENVIRONMENTS,
  ARENA_ENVIRONMENT_IDS,
  getArenaEnvironment,
  getEnvironmentForLevel,
  createArenaBackdropGroup,
} from '../src/game/ArenaEnvironments.js';
import { AssetFactory } from '../src/game/AssetFactory.js';
import { TRANSLATIONS } from '../src/i18n/Translations.js';
import { sound } from '../src/audio/SoundEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function ensureMinimalDomCanvasMock() {
  if (typeof globalThis.document !== 'undefined') return;
  const fakeCtx = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => ({ addColorStop() {} });
        }
        return () => {};
      },
    }
  );
  globalThis.document = {
    createElement() {
      return {
        width: 256,
        height: 256,
        getContext() {
          return fakeCtx;
        },
      };
    },
  };
}

test('Milestone 3: All 11 original destructible assets resolve distinct physics material profiles with ordered durability', () => {
  assert.equal(ORIGINAL_DESTRUCTIBLE_KINDS.length, 11);

  assert.equal(resolvePieceMaterial({ kind: 'sapphireGlass' }).id, 'glass');
  assert.equal(resolvePieceMaterial({ kind: 'amberGlass' }).id, 'glass');
  assert.equal(resolvePieceMaterial({ kind: 'potionBottle' }).id, 'glass');
  assert.equal(resolvePieceMaterial({ kind: 'emeraldCrystal' }).id, 'crystal');
  assert.equal(resolvePieceMaterial({ kind: 'amethystBlock' }).id, 'crystal');
  assert.equal(resolvePieceMaterial({ kind: 'goldenRelic' }).id, 'gold');
  assert.equal(resolvePieceMaterial({ kind: 'treasureChest' }).id, 'gold');
  assert.equal(resolvePieceMaterial({ kind: 'specialObjective' }).id, 'gold');
  assert.equal(resolvePieceMaterial({ kind: 'egyptianStone' }).id, 'stone');
  assert.equal(resolvePieceMaterial({ kind: 'explosiveContainer' }).id, 'explosive');
  assert.equal(resolvePieceMaterial({ kind: 'reinforcedBlock' }).id, 'reinforced');

  // Ordered physical durability progression: glass < crystal < wood < stone < reinforced
  assert.ok(MATERIAL_PROFILES.glass.fractureSpeed < MATERIAL_PROFILES.crystal.fractureSpeed);
  assert.ok(MATERIAL_PROFILES.crystal.fractureSpeed < MATERIAL_PROFILES.wood.fractureSpeed);
  assert.ok(MATERIAL_PROFILES.wood.fractureSpeed < MATERIAL_PROFILES.stone.fractureSpeed);
  assert.ok(MATERIAL_PROFILES.stone.fractureSpeed < MATERIAL_PROFILES.reinforced.fractureSpeed);
  assert.ok(MATERIAL_PROFILES.reinforced.hp >= 4 && MATERIAL_PROFILES.reinforced.mass > MATERIAL_PROFILES.stone.mass);
});

test('Milestone 3: AssetFactory constructs distinct original 3D meshes and deck themes without error', () => {
  ensureMinimalDomCanvasMock();
  const assets = new AssetFactory();

  const meshes = [
    assets.createSapphireGlassMesh(0.72, 0.68, 0.72),
    assets.createEmeraldCrystalMesh(0.36, 0.94),
    assets.createAmethystBlockMesh(0.72, 0.68, 0.72),
    assets.createAmberGlassMesh(0.72, 0.68, 0.72),
    assets.createGoldenRelicMesh(0.68, 0.76, 0.68),
    assets.createExplosiveContainerMesh(0.36, 0.88),
    assets.createReinforcedBlockMesh(0.78, 0.72, 0.74),
    assets.createTreasureChestMesh(0.76, 0.64, 0.62),
    assets.createPatrolObeliskMesh(0.72, 1.56, 0.56),
  ];

  for (const obj of meshes) {
    assert.ok(obj instanceof THREE.Object3D);
    let meshCount = 0;
    obj.traverse((c) => {
      if (c.isMesh) meshCount += 1;
    });
    assert.ok(meshCount >= 1, 'Every original destructible asset must contain at least 1 3D Mesh');
  }

  // Reinforced block exposes a distinct cracked material state
  const reinforced = assets.createReinforcedBlockMesh(0.78, 0.72, 0.74);
  assert.ok(reinforced.userData.crackedMat && reinforced.userData.crackedMat !== reinforced.material);

  // Distinct platform themes
  for (const theme of ['wood', 'purple', 'gold', 'oasis', 'fortress', 'nile']) {
    const tbl = assets.createWoodenTableGroup(5.6, 2.0, 0.26, false, false, theme);
    assert.ok(tbl instanceof THREE.Group && tbl.children.length >= 2);
  }
});

test('Milestone 3: All 7 Egyptian fantasy arena environments have distinct lighting, localized names, valid assets, and safe 3D backdrops', () => {
  const expectedIds = [
    'giza_courtyard',
    'grand_temple',
    'royal_oasis',
    'crystal_palace',
    'desert_fortress',
    'nile_kingdom',
    'ancient_treasure_vault',
  ];
  assert.deepEqual([...ARENA_ENVIRONMENT_IDS], expectedIds);

  const uniqueSunColors = new Set();
  const uniqueTableThemes = new Set();

  for (const id of expectedIds) {
    const env = getArenaEnvironment(id);
    assert.equal(env.id, id);
    uniqueSunColors.add(`${env.sun.color}_${env.hemi.ground}_${env.rim.color}`);
    uniqueTableThemes.add(env.tableTheme);

    // Localized in Arabic & English
    assert.ok(TRANSLATIONS.ar[env.worldKey], `Missing Arabic translation for ${env.worldKey}`);
    assert.ok(TRANSLATIONS.en[env.worldKey], `Missing English translation for ${env.worldKey}`);

    // Background file exists on disk
    const relAsset = env.bg.replace(/^\.\//, '');
    const absPath = path.join(repoRoot, 'public', relAsset);
    assert.ok(fs.existsSync(absPath), `Missing background asset ${absPath}`);

    // Lightweight 3D backdrop positioned strictly behind playable stage (z <= -4.5)
    const backdrop = createArenaBackdropGroup(id);
    let drawCount = 0;
    backdrop.updateMatrixWorld(true);
    backdrop.traverse((child) => {
      if (child.isMesh) {
        drawCount += 1;
        const pos = new THREE.Vector3();
        child.getWorldPosition(pos);
        assert.ok(pos.z <= -4.5, `Backdrop prop in ${id} must stay behind stage (got z=${pos.z})`);
      }
    });
    assert.ok(drawCount >= 4 && drawCount <= 16, `Backdrop ${id} draw count (${drawCount}) should be rich yet lightweight`);
  }

  assert.equal(uniqueSunColors.size, 7, 'Each arena must have a distinct 3-point lighting signature');
  assert.ok(uniqueTableThemes.size >= 6, 'Arenas must showcase distinct platform deck themes');
  assert.equal(getEnvironmentForLevel(1).id, 'giza_courtyard');
  assert.equal(getEnvironmentForLevel(86).id, 'grand_temple');

  // SoundEngine material foley API verified
  for (const fn of ['playCrystalShatter', 'playReinforcedHit', 'playTreasureCollect', 'playGlassBreak', 'playBlockBreak', 'playExplosion']) {
    assert.equal(typeof sound[fn], 'function', `SoundEngine missing ${fn}`);
  }
});

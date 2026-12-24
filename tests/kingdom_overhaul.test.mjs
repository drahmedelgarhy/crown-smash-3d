import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

if (typeof globalThis.document === 'undefined') {
  const noop = () => {};
  const makeGrad = () => ({ addColorStop: noop });
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    lineCap: 'round',
    createLinearGradient: makeGrad,
    createRadialGradient: makeGrad,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    ellipse: noop,
    arc: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    save: noop,
    restore: noop,
    translate: noop,
  };
  globalThis.document = {
    createElement: () => ({ width: 256, height: 256, getContext: () => mockCtx }),
  };
}

import { CITY_BUILDINGS_CATALOG, CITY_LAND_ZONES, createInitialCityState, getBuildingSpec, getCityVisualStyle } from '../src/city/CitySchema.js';
import { CityAssetFactory } from '../src/city/CityAssetFactory.js';
import { CITIZEN_PROFILES, createCartoonCitizenMesh } from '../src/city/CityCitizens.js';
import {
  CAMERA_MODE_CONFIG,
  clampCameraForMode,
  computeCollisionSafeDist,
  computeInspectFrame,
} from '../src/city/CityCameraConfig.js';
import { GameStore } from '../src/state/Store.js';

const EXPECTED_GLBS = [
  'king_royal_palace.glb',
  'king_fountain.glb',
  'king_nile_villa.glb',
  'king_royal_manor.glb',
  'king_gold_mine.glb',
  'king_gem_temple.glb',
  'king_cannon_workshop.glb',
  'king_hero_academy.glb',
  'king_grand_bazaar.glb',
  'king_festival_pavilion.glb',
  'king_market_stall.glb',
  'king_lotus_garden.glb',
  'king_palm_oasis.glb',
  'king_sandstone_arch.glb',
  'king_golden_obelisk.glb',
  'king_crystal_fountain.glb',
  'king_sphinx_monument.glb',
  'king_palm_tree.glb',
  'king_lantern_post.glb',
];

test('Kingdom Overhaul 1: All 19 Blender 4.0.2 GLBs exist in public/assets/kingdom/ and are non-empty', () => {
  const dir = path.resolve('public/assets/kingdom');
  for (const name of EXPECTED_GLBS) {
    const p = path.join(dir, name);
    assert.ok(fs.existsSync(p), `Missing Kingdom GLB: ${p}`);
    const stat = fs.statSync(p);
    assert.ok(stat.size > 4096, `Kingdom GLB too small (${stat.size} bytes): ${name}`);
  }
});

test('Kingdom Overhaul 2: PBR MeshStandardMaterial palette, visual style swap, night glow & all 18 catalog structures build cleanly in Node', () => {
  const factory = new CityAssetFactory();
  const pbrKeys = ['ground', 'sandstone', 'sandstonePlain', 'sandstoneDark', 'gold', 'lapis', 'purple', 'emerald', 'crimson', 'wood', 'rock', 'water', 'marble', 'terracotta', 'iron', 'windowGlow', 'palaceDoor'];
  for (const k of pbrKeys) {
    const m = factory.mats[k];
    assert.ok(m, `Missing material key: ${k}`);
    assert.equal(m.type, 'MeshStandardMaterial', `Material '${k}' must be PBR MeshStandardMaterial (got ${m.type})`);
  }

  // Visual style & night glow contracts
  factory.applyVisualStyle(getCityVisualStyle('emerald_oasis'));
  assert.equal(factory.mats.lapis.color.getHex(), getCityVisualStyle('emerald_oasis').trimHex);
  factory.setNightGlow('night');
  assert.ok(factory.mats.windowGlow.emissiveIntensity > 1.0);
  factory.setNightGlow('day');

  // All catalog structures build non-empty groups without DOM
  for (const type of Object.keys(CITY_BUILDINGS_CATALOG)) {
    const built = factory.createBuildingMesh(type, 1);
    assert.ok(built && built.group && built.group.children.length > 0, `Empty mesh for ${type}`);
  }

  // World terrain keeps all 4 zone lock groups & Nile water / feluccas
  assert.equal(CITY_LAND_ZONES.length, 5);
  const terrain = factory.createWorldTerrain();
  assert.equal(Object.keys(terrain.zoneLockGroups).length, 4);
  assert.ok(terrain.ground.receiveShadow === true, 'Ground must receive soft shadows');
});

test('Kingdom Overhaul 3: Upgraded living citizens preserve 12+ profiles, articulated joints & PBR materials', () => {
  const factory = new CityAssetFactory();
  assert.ok(CITIZEN_PROFILES.length >= 12);
  const c = createCartoonCitizenMesh(CITIZEN_PROFILES[0], factory.mats);
  for (const joint of ['root', 'bodyPivot', 'torso', 'headPivot', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']) {
    assert.ok(c[joint], `Citizen rig missing required joint: ${joint}`);
  }
  let stdMatCount = 0;
  c.root.traverse((obj) => {
    if (obj.isMesh && obj.material && obj.material.type === 'MeshStandardMaterial') stdMatCount += 1;
  });
  assert.ok(stdMatCount >= 4, `Expected PBR MeshStandardMaterial on citizen limbs (got ${stdMatCount})`);
});

test('Kingdom Overhaul 4: 3-mode camera config, building inspect framing, zoom clamping & collision pullback', () => {
  assert.equal(CAMERA_MODE_CONFIG.explore.presets.length, 3);
  assert.ok(CAMERA_MODE_CONFIG.build.defaultPitch > CAMERA_MODE_CONFIG.explore.defaultPitch);
  assert.ok(CAMERA_MODE_CONFIG.build.defaultDist > CAMERA_MODE_CONFIG.explore.defaultDist);

  const city = createInitialCityState(Date.now());
  const palace = city.buildings.find((b) => b.type === 'royal_palace');
  const frame = computeInspectFrame(palace, getBuildingSpec('royal_palace'));
  assert.ok(frame.dist >= 6.0 && frame.dist >= frame.minDist && frame.dist <= frame.maxDist);
  assert.equal(frame.focusX, palace.x);
  assert.equal(frame.focusZ, palace.z);

  const clampedExplore = clampCameraForMode('explore', { dist: 999, pitch: -5 });
  assert.equal(clampedExplore.dist, CAMERA_MODE_CONFIG.explore.maxDist);
  assert.equal(clampedExplore.pitch, CAMERA_MODE_CONFIG.explore.minPitch);

  const clampedInspect = clampCameraForMode('inspect', { dist: 0.5, pitch: 99 }, { minDist: frame.minDist, maxDist: frame.maxDist });
  assert.equal(clampedInspect.dist, frame.minDist);
  assert.equal(clampedInspect.pitch, CAMERA_MODE_CONFIG.inspect.maxPitch);

  const safe = computeCollisionSafeDist(
    { x: 0, y: 1.4, z: -6.0 },
    Math.PI,
    0.15,
    14.0,
    city.buildings,
    null
  );
  assert.ok(safe <= 14.0 && safe >= 3.8);
});

test('Kingdom Overhaul 5: Store city state and player balances remain persistent and intact', () => {
  const prev = globalThis.localStorage;
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  try {
    const s1 = new GameStore();
    const startCoins = s1.state.coins;
    const startGems = s1.state.diamonds;
    s1.saveCityPlayerPos(2.5, 4.0, 2.9);
    const s2 = new GameStore();
    assert.equal(s2.state.coins, startCoins);
    assert.equal(s2.state.diamonds, startGems);
    assert.equal(s2.getCityState().playerPos.x, 2.5);
    assert.equal(s2.getCityState().playerPos.z, 4.0);
  } finally {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  }
});

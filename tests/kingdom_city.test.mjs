import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CITY_BUILDINGS_CATALOG,
  CITY_FOUNTAIN_OBSTACLE,
  CITY_LAND_ZONES,
  createInitialCityState,
  getBuildingUpgradeCost,
} from '../src/city/CitySchema.js';
import {
  snapToCityGrid,
  validateBuildingPlacement,
  resolvePlayerCollision,
  findNearestInteractiveBuilding,
} from '../src/city/CityGrid.js';
import { GameStore } from '../src/state/Store.js';
import { PharaohLionRig, LION_STATES } from '../src/game/PharaohLionRig.js';

function createFakeCanvasStub() {
  const ctx = {
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    ellipse: () => {},
    arc: () => {},
    roundRect: () => {},
    fill: () => {},
    stroke: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
  };
  return { width: 256, height: 256, getContext: () => ctx };
}

function makeMemoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test('Kingdom City initial layout has all 5 core interactive buildings and zero overlaps', () => {
  const city = createInitialCityState(Date.now());
  const coreTypes = ['royal_palace', 'gold_mine', 'gem_temple', 'cannon_workshop', 'hero_academy'];
  for (const type of coreTypes) {
    assert.ok(city.buildings.some((b) => b.type === type), `Missing core building: ${type}`);
  }
  for (const b of city.buildings) {
    const check = validateBuildingPlacement({
      type: b.type,
      x: b.x,
      z: b.z,
      rotation: b.rotation,
      buildings: city.buildings,
      unlockedZones: city.unlockedZones,
      ignoreBuildingId: b.id,
    });
    assert.equal(check.valid, true, `Initial building ${b.id} failed overlap check: ${check.reason}`);
  }
});

test('Kingdom City placement grid snaps cleanly and blocks overlaps, fountain collisions, and locked zones', () => {
  const city = createInitialCityState(Date.now());
  const snapped = snapToCityGrid(4.32, 9.76);
  assert.deepEqual(snapped, { x: 4.5, z: 10 });

  // Overlap Royal Palace at (0, -11.5)
  const overlapCheck = validateBuildingPlacement({
    type: 'market_stall',
    x: 0.2,
    z: -11.2,
    rotation: 0.4,
    buildings: city.buildings,
    unlockedZones: city.unlockedZones,
  });
  assert.equal(overlapCheck.valid, false);
  assert.equal(overlapCheck.reason, 'building_overlap');

  // Overlap central Royal Lotus Fountain at (0, 0)
  const fountainCheck = validateBuildingPlacement({
    type: 'lotus_garden',
    x: 0.5,
    z: 0.5,
    rotation: 0,
    buildings: city.buildings,
    unlockedZones: city.unlockedZones,
  });
  assert.equal(fountainCheck.valid, false);
  assert.equal(fountainCheck.reason, 'fountain_overlap');

  // Locked East Oasis zone (x = 18) must be rejected before unlock
  const lockedCheck = validateBuildingPlacement({
    type: 'golden_obelisk',
    x: 18.0,
    z: 0,
    rotation: 0,
    buildings: city.buildings,
    unlockedZones: ['core_plaza'],
  });
  assert.equal(lockedCheck.valid, false);
  assert.equal(lockedCheck.reason, 'locked_or_out_of_bounds');

  // Open plaza courtyard plot must succeed
  const validCheck = validateBuildingPlacement({
    type: 'market_stall',
    x: 0.0,
    z: 11.5,
    rotation: Math.PI / 4,
    buildings: city.buildings,
    unlockedZones: city.unlockedZones,
  });
  assert.equal(validCheck.valid, true);
});

test('Kingdom City player collision solver prevents entering buildings, fountain, and locked borders while proximity sensor triggers accurately', () => {
  const city = createInitialCityState(Date.now());

  // Pushing directly into central fountain at (0, 0) must keep player outside fountain + player radius
  const resFountain = resolvePlayerCollision(0.2, 0.2, {
    buildings: city.buildings,
    unlockedZones: city.unlockedZones,
  });
  const distFountain = Math.hypot(resFountain.x - CITY_FOUNTAIN_OBSTACLE.x, resFountain.z - CITY_FOUNTAIN_OBSTACLE.z);
  assert.ok(distFountain >= CITY_FOUNTAIN_OBSTACLE.radius + 0.6, `Player penetrated fountain: dist=${distFountain}`);

  // Pushing directly into Royal Palace center (0, -12.0) must eject cleanly outside footprint
  const resPalace = resolvePlayerCollision(0, -12.0, {
    buildings: city.buildings,
    unlockedZones: city.unlockedZones,
  });
  assert.ok(Math.abs(resPalace.z - -12.0) >= 2.3 || Math.abs(resPalace.x) >= 3.1, 'Player penetrated Royal Palace');

  // Pushing past locked East Oasis border (x = 20) clamps inside core_plaza (<= 13.5)
  const resEast = resolvePlayerCollision(20.0, 0, {
    buildings: city.buildings,
    unlockedZones: ['core_plaza'],
  });
  assert.ok(resEast.x <= 13.0, `Player crossed locked East border: x=${resEast.x}`);

  // Proximity sensor right outside Cannon Workshop (-11.0, 6.5) detects it
  const nearWorkshop = findNearestInteractiveBuilding(-8.8, 6.5, city.buildings);
  assert.ok(nearWorkshop && nearWorkshop.building.type === 'cannon_workshop');

  // Far in open south plaza (0, 14) detects nothing
  const nearNone = findNearestInteractiveBuilding(0, 14.5, city.buildings);
  assert.equal(nearNone, null);
});

test('Kingdom City atomic Gold & Gem economy, move/rotate, upgrades, land expansion, yield collection, and reload persistence', () => {
  const storage = makeMemoryStorage();
  const st = new GameStore(storage);
  st.state.coins = 3000;
  st.state.diamonds = 50;
  st.save();

  // 1. Invalid placement must NOT deduct Gold or Gems
  const coinsBefore = st.state.coins;
  const gemsBefore = st.state.diamonds;
  const badPlace = st.placeCityBuilding({ type: 'market_stall', x: 0, z: 0, rotation: 0 });
  assert.equal(badPlace.ok, false);
  assert.equal(st.state.coins, coinsBefore);
  assert.equal(st.state.diamonds, gemsBefore);

  // 2. Valid Gold building placement deducts exact cost (350 Gold)
  const placeGold = st.placeCityBuilding({ type: 'market_stall', x: 0, z: 11.5, rotation: 0.7854 });
  assert.equal(placeGold.ok, true);
  assert.equal(st.state.coins, coinsBefore - CITY_BUILDINGS_CATALOG.market_stall.cost);

  // 3. Valid Gem decoration placement deducts exact cost (8 Gems)
  const placeGem = st.placeCityBuilding({ type: 'golden_obelisk', x: 5.0, z: 11.5, rotation: 0 });
  assert.equal(placeGem.ok, true);
  assert.equal(st.state.diamonds, gemsBefore - CITY_BUILDINGS_CATALOG.golden_obelisk.cost);

  // 4. Moving & rotating existing building costs ZERO Gold and ZERO Gems
  const coinsBeforeMove = st.state.coins;
  const gemsBeforeMove = st.state.diamonds;
  const moved = st.moveCityBuilding({ id: placeGold.building.id, x: -4.5, z: 12.0, rotation: 1.5708 });
  assert.equal(moved.ok, true);
  assert.equal(st.state.coins, coinsBeforeMove);
  assert.equal(st.state.diamonds, gemsBeforeMove);
  assert.equal(moved.building.x, -4.5);
  assert.equal(moved.building.z, 12.0);

  // 5. Upgrading Gold Mine deducts exact Gold cost and increments level 1 -> 2
  const mine = st.getCityState().buildings.find((b) => b.type === 'gold_mine');
  const upgCost = getBuildingUpgradeCost('gold_mine', mine.level);
  const coinsPreUpg = st.state.coins;
  const upgRes = st.upgradeCityBuilding(mine.id);
  assert.equal(upgRes.ok, true);
  assert.equal(upgRes.building.level, 2);
  assert.equal(st.state.coins, coinsPreUpg - upgCost.amount);

  // 6. Collecting Gold Mine yield awards accrued coins and resets timer so immediate re-collect yields 0
  const now = Date.now() + 60_000;
  const col1 = st.collectBuildingYield(mine.id, now);
  assert.equal(col1.ok, true);
  assert.ok(col1.amount > 0);
  const col2 = st.collectBuildingYield(mine.id, now);
  assert.equal(col2.ok, false);

  // 7. Unlocking East Oasis costs 25 Gems and immediately allows building at x = 18
  const gemsPreLand = st.state.diamonds;
  const eastZone = CITY_LAND_ZONES.find((z) => z.id === 'east_oasis');
  const unlockRes = st.unlockCityLandZone('east_oasis');
  assert.equal(unlockRes.ok, true);
  assert.equal(st.state.diamonds, gemsPreLand - eastZone.cost);
  const eastBuild = st.placeCityBuilding({ type: 'palm_oasis', x: 18.0, z: 0, rotation: 0 });
  assert.equal(eastBuild.ok, true);

  // 8. Save player pos and verify FULL persistence across reload into fresh GameStore!
  st.saveCityPlayerPos(-6.5, 4.0, 2.1);
  const reloaded = new GameStore(storage);
  const rc = reloaded.getCityState();
  assert.ok(rc.unlockedZones.includes('east_oasis'));
  const reloadedStall = rc.buildings.find((b) => b.id === placeGold.building.id);
  assert.ok(reloadedStall);
  assert.equal(reloadedStall.x, -4.5);
  assert.equal(reloadedStall.z, 12.0);
  assert.equal(reloadedStall.rotation, 1.5708);
  assert.equal(rc.buildings.find((b) => b.id === mine.id).level, 2);
  assert.equal(rc.playerPos.x, -6.5);
  assert.equal(reloaded.state.coins, st.state.coins);
  assert.equal(reloaded.state.diamonds, st.state.diamonds);
});

test('PharaohLionRig supports third-person WALK & RUN locomotion while preserving cannon grip states', () => {
  const prevDoc = globalThis.document;
  globalThis.document = { createElement: () => createFakeCanvasStub() };
  try {
    const lion = new PharaohLionRig('pharaoh_default');
    lion.setState(LION_STATES.WALK);
    for (let i = 0; i < 20; i++) {
      lion.update(1 / 60, { freeRoam: true, moveSpeed: 3.8, turnRate: 0.9 });
    }
    const walkPose = lion.getDebugPose();
    assert.equal(walkPose.state, 'WALK');
    assert.ok(walkPose.gripWeight < 0.2, 'Free-roam WALK must release cannon grip weight');
    assert.ok(Math.abs(walkPose.legSwing) > 0.05, 'WALK must swing lion legs');
    assert.ok(Math.abs(walkPose.leanZ) > 0.02, 'Turning WALK must bank torso');

    lion.setState(LION_STATES.RUN);
    for (let i = 0; i < 20; i++) {
      lion.update(1 / 60, { freeRoam: true, moveSpeed: 7.4, turnRate: -1.2 });
    }
    const runPose = lion.getDebugPose();
    assert.equal(runPose.state, 'RUN');
    assert.ok(runPose.leanX > walkPose.leanX, 'RUN should lean further forward than WALK');
  } finally {
    globalThis.document = prevDoc;
  }
});

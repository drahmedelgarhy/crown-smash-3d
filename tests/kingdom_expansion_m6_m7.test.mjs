import test from 'node:test';
import assert from 'node:assert/strict';

if (typeof globalThis.document === 'undefined') {
  const noop = () => {};
  const makeGrad = () => ({ addColorStop: noop });
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    createLinearGradient: makeGrad,
    createRadialGradient: makeGrad,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
  };
  globalThis.document = {
    createElement: () => ({ width: 256, height: 256, getContext: () => mockCtx }),
  };
}

import {
  CITY_LAND_ZONES,
  CITY_VISUAL_STYLES,
  CITY_TIME_MODES,
  getBuildingSpec,
  getCityVisualStyle,
} from '../src/city/CitySchema.js';
import { resolvePlayerCollision, validateBuildingPlacement } from '../src/city/CityGrid.js';
import { CityAssetFactory } from '../src/city/CityAssetFactory.js';
import { GameStore } from '../src/state/Store.js';

function withStorage(fn) {
  const prev = globalThis.localStorage;
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
  try {
    return fn();
  } finally {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  }
}

test('M6-1: All 5 Kingdom territories unlock with Gold or Gems, allow seamless seam traversal, and persist', () => {
  assert.equal(CITY_LAND_ZONES.length, 5, 'Should define 5 Kingdom territories');

  withStorage(() => {
    const s1 = new GameStore();
    s1.state.coins = 25000;
    s1.state.diamonds = 100;
    s1.save();

    // Unlock West Bazaar with Gold (no paid gems required)
    const wRes = s1.unlockCityLandZone('west_bazaar_district');
    assert.equal(wRes.ok, true);
    assert.equal(wRes.currency, 'coins');

    // Unlock East Oasis using alternative Gold cost so free players aren't blocked
    const eRes = s1.unlockCityLandZone('east_oasis', 'coins');
    assert.equal(eRes.ok, true);
    assert.equal(eRes.currency, 'coins');

    // Unlock North Royal Gardens & South Festival Harbor
    assert.equal(s1.unlockCityLandZone('north_royal_gardens').ok, true);
    assert.equal(s1.unlockCityLandZone('south_festival_harbor').ok, true);

    const city = s1.getCityState();
    assert.equal(city.unlockedZones.length, 5);

    // Player walks seamlessly across x = 13.5 seam into East Oasis and x = -17.5 into West Bazaar
    const seamEast = resolvePlayerCollision(13.5, 0, { unlockedZones: city.unlockedZones, buildings: [] });
    assert.ok(Math.abs(seamEast.x - 13.5) < 0.05, `Player should cross east seam cleanly (got x=${seamEast.x})`);
    const deepWest = resolvePlayerCollision(-22.0, 0, { unlockedZones: city.unlockedZones, buildings: [] });
    assert.ok(Math.abs(deepWest.x - -22.0) < 0.05, `Player should reach West Bazaar cleanly (got x=${deepWest.x})`);

    // Reload persistence
    const s2 = new GameStore();
    assert.equal(s2.getCityState().unlockedZones.length, 5);
  });
});

test('M7-1: Walkable road tiles block overlapping structures yet allow Pharaoh Lion to walk freely over them', () => {
  const roadSpec = getBuildingSpec('sandstone_road');
  const carpetSpec = getBuildingSpec('royal_carpet_road');
  assert.equal(roadSpec.walkable, true);
  assert.equal(carpetSpec.walkable, true);

  const placedRoad = { id: 'road_1', type: 'sandstone_road', x: 0, z: 10, rotation: 0, level: 1 };

  // Solid building cannot overlap road
  const overlapCheck = validateBuildingPlacement({
    type: 'nile_villa',
    x: 0,
    z: 10,
    buildings: [placedRoad],
    unlockedZones: ['core_plaza'],
  });
  assert.equal(overlapCheck.valid, false);
  assert.equal(overlapCheck.reason, 'building_overlap');

  // Lion walks right onto center of road (0, 10) without being pushed out!
  const walked = resolvePlayerCollision(0, 10, {
    buildings: [placedRoad],
    unlockedZones: ['core_plaza'],
  });
  assert.ok(Math.hypot(walked.x - 0, walked.z - 10) < 0.01, 'Lion must walk freely across walkable road tiles');
});

test('M7-2: Building Inventory Stash preserves level, blocks stashing core landmarks, re-places at 0 cost & persists', () => {
  withStorage(() => {
    const s1 = new GameStore();
    s1.state.coins = 10000;
    s1.save();

    // Core Royal Palace cannot be stashed
    const coreFail = s1.storeCityBuilding('bld_palace_1');
    assert.equal(coreFail.ok, false);
    assert.equal(coreFail.reason, 'not_removable');

    // Place a Nile Villa, upgrade it to Lv 2, then stash it
    const placed = s1.placeCityBuilding({ type: 'nile_villa', x: 0, z: 11.5 });
    assert.equal(placed.ok, true);
    assert.equal(s1.upgradeCityBuilding(placed.building.id).ok, true);
    assert.equal(placed.building.level, 2);

    const coinsBeforeStash = s1.state.coins;
    const stashed = s1.storeCityBuilding(placed.building.id);
    assert.equal(stashed.ok, true);
    assert.equal(stashed.level, 2);
    assert.equal(s1.getCityState().inventory.length, 1);

    // Re-place from inventory for 0 cost, keeping Lv 2!
    const replaced = s1.placeCityBuilding({ type: 'nile_villa', x: 4.5, z: 11.5, fromInventory: true });
    assert.equal(replaced.ok, true);
    assert.equal(replaced.cost, 0);
    assert.equal(replaced.building.level, 2);
    assert.equal(s1.state.coins, coinsBeforeStash, 'Re-placing from inventory must deduct 0 Gold');
    assert.equal(s1.getCityState().inventory.length, 0);

    // Verify production countdown timer fields exist
    const pending = s1.getPendingBuildingYield(replaced.building.id, Date.now() + 20000);
    assert.ok(pending && Number.isFinite(pending.nextUnitSec) && Number.isFinite(pending.fullInSec));

    // Verify reload persistence
    const s2 = new GameStore();
    const restored = s2.getCityState().buildings.find((b) => b.id === replaced.building.id);
    assert.ok(restored && restored.level === 2);
  });
});

test('M6-2: All 6 new city structures build valid 3D meshes, Day/Night & Visual Styles persist cleanly', () => {
  const factory = new CityAssetFactory();
  const newTypes = ['sandstone_road', 'royal_carpet_road', 'nile_villa', 'grand_bazaar', 'festival_pavilion', 'royal_manor'];
  for (const type of newTypes) {
    const built = factory.createBuildingMesh(type, 1);
    assert.ok(built && built.group && built.group.children.length > 0, `Structure ${type} must produce non-empty 3D group`);
  }

  const terrain = factory.createWorldTerrain();
  assert.equal(Object.keys(terrain.zoneLockGroups).length, 4, 'Should create lock barriers for all 4 expansion districts');

  factory.applyVisualStyle(getCityVisualStyle('emerald_oasis'));
  assert.equal(factory.mats.lapis.color.getHex(), getCityVisualStyle('emerald_oasis').trimHex);
  factory.setNightGlow('night');
  assert.ok(factory.mats.windowGlow.emissiveIntensity > 1.0, 'Night mode must brighten glowing windows');

  withStorage(() => {
    const s1 = new GameStore();
    s1.state.coins = 5000;
    s1.save();

    assert.equal(s1.cycleCityTimeOfDay(), 'sunset');
    assert.equal(s1.cycleCityTimeOfDay(), 'night');
    assert.equal(s1.unlockOrSelectCityStyle('emerald_oasis').ok, true);

    const s2 = new GameStore();
    assert.equal(s2.getCityState().timeOfDay, 'night');
    assert.equal(s2.getCityState().visualStyle, 'emerald_oasis');
    assert.ok(CITY_VISUAL_STYLES.length >= 4 && CITY_TIME_MODES.length === 3);
  });
});

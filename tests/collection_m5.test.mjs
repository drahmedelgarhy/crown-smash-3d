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
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'center',
    textBaseline: 'middle',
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
    ellipse: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    fill: noop,
    stroke: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    fillText: noop,
    strokeText: noop,
  };
  globalThis.document = {
    createElement: () => ({ width: 256, height: 256, getContext: () => mockCtx }),
  };
}

import {
  LION_OUTFIT_CATALOG,
  BALL_CATALOG,
  getLionOutfitSpec,
  getBallSpec,
} from '../src/state/SeasonSystem.js';
import { GameStore } from '../src/state/Store.js';
import { PharaohLionRig, LION_STATES } from '../src/game/PharaohLionRig.js';
import { AssetFactory } from '../src/game/AssetFactory.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    clear() { map.clear(); },
  };
}

function withStorage(fn) {
  const prev = globalThis.localStorage;
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;
  try {
    return fn(storage);
  } finally {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  }
}

test('M5-1: All 5 Pharaoh Lion outfits construct distinct 3D rigs & support animation showcase states', () => {
  assert.equal(LION_OUTFIT_CATALOG.length, 5, 'Should define 5 original Lion outfits');
  const seenAccents = new Set();

  for (const outfit of LION_OUTFIT_CATALOG) {
    const spec = getLionOutfitSpec(outfit.id);
    assert.equal(spec.id, outfit.id);
    seenAccents.add(spec.palette.accentHex);

    const rig = new PharaohLionRig(outfit.id);
    assert.equal(rig.cosmeticId, outfit.id);
    assert.equal(rig.blueMat.color.getHex(), spec.palette.accentHex);
    assert.equal(rig.rubyMat.color.getHex(), spec.palette.gemHex);

    for (const st of [LION_STATES.IDLE, LION_STATES.AIMING, LION_STATES.FIRING, LION_STATES.EXCITED, LION_STATES.VICTORY, LION_STATES.DEFEAT]) {
      rig.setState(st);
      rig.update(0.05, {});
      assert.ok(Number.isFinite(rig.root.position.y), `Outfit ${outfit.id} state ${st} y must be finite`);
    }
  }

  assert.equal(seenAccents.size, 5, 'All 5 Lion outfits must have distinct primary visual palettes');
});

test('M5-2: Pharaoh Lion leveling upgrades measurably affect loadout perks & persist across reload', () => {
  withStorage(() => {
    const s1 = new GameStore();
    s1.state.coins = 50000;
    s1.save();

    const baseLoadout = s1.getActiveLoadout();
    assert.equal(baseLoadout.lionLevel, 1);
    assert.equal(baseLoadout.citySpeedBonus, 0);

    // Upgrade Lion from Lv 1 to Lv 5
    for (let i = 0; i < 4; i++) {
      const before = s1.state.coins;
      const cost = s1.getLionUpgradeCost(s1.state.lionLevel);
      const ok = s1.upgradeLionCharacter();
      assert.equal(ok, true);
      assert.equal(s1.state.coins, before - cost);
    }

    assert.equal(s1.state.lionLevel, 5);
    const lv5Loadout = s1.getActiveLoadout();
    assert.ok(lv5Loadout.goldMult > baseLoadout.goldMult, 'Lion Lv 5 must increase goldMult');
    assert.equal(lv5Loadout.bonusBalls, baseLoadout.bonusBalls + 1, 'Lion Lv 5 must grant +1 bonus ball');
    assert.ok(lv5Loadout.citySpeedBonus > 0, 'Lion Lv 5 must grant positive citySpeedBonus');

    // Reload from persisted storage
    const s2 = new GameStore();
    assert.equal(s2.state.lionLevel, 5, 'lionLevel must persist after reload');
    assert.equal(s2.getActiveLoadout().citySpeedBonus, lv5Loadout.citySpeedBonus);
  });
});

test('M5-3: Lion cosmetics purchase atomically with Gold and Gems, never go negative, and persist', () => {
  withStorage(() => {
    const s1 = new GameStore();
    s1.state.coins = 500;
    s1.state.diamonds = 5;
    s1.save();

    // Insufficient gold rejected without side effects
    assert.equal(s1.buyLionCosmetic('sun_king_gold'), false);
    assert.equal(s1.state.coins, 500);
    assert.ok(!s1.state.ownedLionCosmetics.includes('sun_king_gold'));

    // Insufficient gems rejected without side effects
    assert.equal(s1.buyLionCosmetic('anubis_royal_purple'), false);
    assert.equal(s1.state.diamonds, 5);

    // Fund and purchase both atomically
    s1.state.coins = 5000;
    s1.state.diamonds = 40;
    s1.save();

    assert.equal(s1.buyLionCosmetic('sun_king_gold'), true);
    assert.equal(s1.state.coins, 5000 - 1800);
    assert.equal(s1.state.equippedLionCosmetic, 'sun_king_gold');

    assert.equal(s1.buyLionCosmetic('anubis_royal_purple'), true);
    assert.equal(s1.state.diamonds, 40 - 22);
    assert.equal(s1.state.equippedLionCosmetic, 'anubis_royal_purple');

    // Reload persistence
    const s2 = new GameStore();
    assert.equal(s2.state.equippedLionCosmetic, 'anubis_royal_purple');
    assert.ok(s2.state.ownedLionCosmetics.includes('sun_king_gold'));
    assert.ok(s2.state.ownedLionCosmetics.includes('anubis_royal_purple'));
  });
});

test('M5-4: All 7 projectile balls have distinct 3D meshes, real gameplay specs, atomic Gold/Gem purchase & persistence', () => {
  assert.equal(BALL_CATALOG.length, 7, 'Should define all 7 balanced projectiles');
  const expectedIds = ['royal_blue', 'solar_gold', 'horus_amethyst', 'fireball', 'ice_ball', 'emerald_ball', 'rainbow_ball'];
  const actualIds = BALL_CATALOG.map((b) => b.id);
  assert.deepEqual(actualIds, expectedIds);

  const effects = new Set(BALL_CATALOG.map((b) => b.specialEffect));
  assert.equal(effects.size, 7, 'Each of the 7 balls must have a unique gameplay effect identity');

  const factory = new AssetFactory();
  const seenMeshColors = new Set();
  for (const ball of BALL_CATALOG) {
    const spec = getBallSpec(ball.id);
    const mesh = factory.createProjectileMesh(`ball_${ball.id}`, spec.radius);
    assert.ok(mesh && mesh.isObject3D, `Ball ${ball.id} must build a valid Three.js mesh`);
    seenMeshColors.add(spec.bodyHex);
  }
  assert.equal(seenMeshColors.size, 7, 'All 7 projectiles must have distinct primary colors');

  // Test purchasing Gold ball (fireball) and Gem ball (rainbow_ball) atomically
  withStorage(() => {
    const s1 = new GameStore();
    s1.state.coins = 6000;
    s1.state.diamonds = 60;
    s1.save();

    assert.equal(s1.buyBall('fireball'), true);
    assert.equal(s1.state.coins, 6000 - 1800);
    assert.equal(s1.state.equippedBall, 'fireball');

    assert.equal(s1.buyBall('rainbow_ball'), true);
    assert.equal(s1.state.diamonds, 60 - 30);
    assert.equal(s1.state.equippedBall, 'rainbow_ball');

    // Reload persistence
    const s2 = new GameStore();
    assert.equal(s2.state.equippedBall, 'rainbow_ball');
    assert.ok(s2.state.ownedBalls.includes('fireball'));
    assert.ok(s2.state.ownedBalls.includes('rainbow_ball'));
    assert.equal(getBallSpec(s2.getActiveLoadout().equippedBall).specialEffect, 'prism_split');

    // Cannon Workshop upgrades & persistence
    const baseSight = s2.getActiveLoadout().sightDots;
    const baseInterval = s2.getActiveLoadout().fireIntervalSec;
    s2.state.coins = 25000;
    s2.save();
    for (let i = 0; i < 4; i++) {
      s2.upgradeCannonTrack(s2.state.equippedCannon, 'sight');
      s2.upgradeCannonTrack(s2.state.equippedCannon, 'charge');
      s2.upgradeCannonTrack(s2.state.equippedCannon, 'power');
    }
    const s3 = new GameStore();
    assert.ok(s3.getActiveLoadout().sightDots > baseSight, 'Sight upgrade must increase sightDots');
    assert.ok(s3.getActiveLoadout().fireIntervalSec < baseInterval, 'Charge upgrade must reduce fireIntervalSec');
  });
});

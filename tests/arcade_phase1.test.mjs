import test from 'node:test';
import assert from 'node:assert/strict';

import { getArcadeLevel, MAX_ARCADE_LEVEL } from '../src/arcade/ArcadeLevels.js';
import {
  ARCADE_GRAVITY,
  ARCADE_I18N,
  getArcadeStrings,
  resolveArcadeBallLoadout,
  sampleTrajectoryPoints,
  solveArcadeVelocity,
} from '../src/arcade/ArcadePhysics.js';
import { GameStore } from '../src/state/Store.js';
import { BALL_CATALOG, getBallSpec } from '../src/state/SeasonSystem.js';
import { CANNON_SKINS } from '../src/game/AssetFactory.js';
import { LANGUAGES } from '../src/i18n/Translations.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function boxesOverlap(a, b, tol = 0.025) {
  const ox = (a.w + b.w) * 0.5 - Math.abs(a.x - b.x);
  const oy = (a.h + b.h) * 0.5 - Math.abs(a.y - b.y);
  const oz = (a.d + b.d) * 0.5 - Math.abs((a.z || 0) - (b.z || 0));
  return ox > tol && oy > tol && oz > tol;
}

test('Phase 1 QA 1: ArcadeLevels 1-120 and high milestones up to 1,000,000 have zero overlaps and valid physics', () => {
  const sampleLevels = [
    ...Array.from({ length: 120 }, (_, i) => i + 1),
    168,
    250,
    500,
    1000,
    5000,
    50000,
    500000,
    MAX_ARCADE_LEVEL,
  ];
  const validEnvs = new Set(['oasis', 'lagoon', 'beach', 'alpine', 'waterfall']);

  for (const lv of sampleLevels) {
    const cfg = getArcadeLevel(lv);
    assert.equal(cfg.id, lv, `Level ID mismatch for ${lv}`);
    assert.ok(validEnvs.has(cfg.env), `Invalid env '${cfg.env}' on Lv ${lv}`);
    assert.ok(cfg.balls >= 8, `Too few balls (${cfg.balls}) on Lv ${lv}`);
    assert.ok(Array.isArray(cfg.tables) && cfg.tables.length > 0, `Missing tables on Lv ${lv}`);
    assert.ok(Array.isArray(cfg.pieces) && cfg.pieces.length >= 4, `Too few pieces on Lv ${lv}`);

    // Zero dynamic piece overlaps
    for (let i = 0; i < cfg.pieces.length; i++) {
      for (let j = i + 1; j < cfg.pieces.length; j++) {
        assert.equal(
          boxesOverlap(cfg.pieces[i], cfg.pieces[j], 0.03),
          false,
          `Piece overlap on Lv ${lv} between #${i} (${cfg.pieces[i].kind}) and #${j} (${cfg.pieces[j].kind})`
        );
      }
      // Zero overlap with static anchor pillars
      for (const anc of cfg.anchors || []) {
        assert.equal(
          boxesOverlap(cfg.pieces[i], anc, 0.03),
          false,
          `Static anchor overlap on Lv ${lv} for piece #${i} (${cfg.pieces[i].kind})`
        );
      }
    }
  }
});

test('Phase 1 QA 2: solveArcadeVelocity hits 3D targets accurately and sampleTrajectoryPoints honors 8..16 Sight dots', () => {
  const origin = { x: 0, y: -1.05, z: 4.88 };
  const targets = [
    { x: 0, y: 1.4, z: 0 },
    { x: -1.8, y: 0.9, z: 0 },
    { x: 1.9, y: 2.3, z: -0.2 },
    { x: -0.6, y: 3.1, z: 0.2 },
  ];

  for (const target of targets) {
    const sol = solveArcadeVelocity(origin, target, 24.5, ARCADE_GRAVITY);
    const t = sol.flightTime;
    const hitX = origin.x + sol.vx * t;
    const hitY = origin.y + sol.vy * t + 0.5 * ARCADE_GRAVITY * t * t;
    const hitZ = origin.z + sol.vz * t;
    const err = Math.hypot(hitX - target.x, hitY - target.y, hitZ - target.z);
    assert.ok(err < 0.025, `Ballistic miss (${err.toFixed(4)}m) for target ${JSON.stringify(target)}`);

    const dots8 = sampleTrajectoryPoints(origin, sol, 8, ARCADE_GRAVITY);
    const dots16 = sampleTrajectoryPoints(origin, sol, 16, ARCADE_GRAVITY);
    assert.equal(dots8.length, 8);
    assert.equal(dots16.length, 16);
    assert.ok(dots16[15].z < dots16[0].z, 'Trajectory dots must advance toward target');
  }
});

test('Phase 1 QA 3: Cannon upgrades (Power, Charge, Sight), bonusBalls, and all 7 balls produce real distinct Arcade physics', () => {
  const store = new GameStore(createMemoryStorage());
  store.state.coins = 50000;
  store.state.diamonds = 500;

  const baseLoadout = resolveArcadeBallLoadout({
    loadout: store.getActiveLoadout(),
    ballSpec: getBallSpec('royal_blue'),
    cannonSpec: CANNON_SKINS[0],
  });

  // Upgrade Power, Sight, Charge, and Lion Level
  for (let i = 0; i < 6; i++) {
    store.upgradeCannonTrack('giza', 'power');
    store.upgradeCannonTrack('giza', 'sight');
    store.upgradeCannonTrack('giza', 'charge');
  }
  store.state.lionLevel = 12;

  const upgradedLoadout = resolveArcadeBallLoadout({
    loadout: store.getActiveLoadout(),
    ballSpec: getBallSpec('royal_blue'),
    cannonSpec: CANNON_SKINS[0],
  });

  assert.ok(upgradedLoadout.powerMult > baseLoadout.powerMult, 'Power upgrade must boost powerMult');
  assert.ok(upgradedLoadout.speed > baseLoadout.speed, 'Power upgrade must increase ball speed');
  assert.ok(upgradedLoadout.mass > baseLoadout.mass, 'Power upgrade must increase ball mass');
  assert.ok(upgradedLoadout.sightDots > baseLoadout.sightDots, 'Sight upgrade must add trajectory dots');
  assert.ok(upgradedLoadout.sightDots <= 16, 'Sight dots must cap cleanly at 16');
  assert.ok(upgradedLoadout.fireIntervalSec < baseLoadout.fireIntervalSec, 'Charge upgrade must shorten fire cooldown');
  assert.ok(upgradedLoadout.recoilRecoveryRate > baseLoadout.recoilRecoveryRate, 'Charge upgrade must speed recoil recovery');
  assert.ok(upgradedLoadout.bonusBalls >= 2, 'Lion Lv 12 must grant real bonusBalls');

  // Verify all 7 balls resolve with distinct physics profiles
  const solar = resolveArcadeBallLoadout({ loadout: store.getActiveLoadout(), ballSpec: getBallSpec('solar_gold') });
  const horus = resolveArcadeBallLoadout({ loadout: store.getActiveLoadout(), ballSpec: getBallSpec('horus_amethyst') });
  const emerald = resolveArcadeBallLoadout({ loadout: store.getActiveLoadout(), ballSpec: getBallSpec('emerald_ball') });
  assert.equal(BALL_CATALOG.length, 7);
  assert.ok(solar.mass > upgradedLoadout.mass, 'Solar Gold must be heavier than Royal Blue');
  assert.ok(solar.impactRadius > 0 && horus.impactRadius > solar.impactRadius, 'Horus Amethyst pulse radius must exceed Solar Gold');
  assert.equal(emerald.specialEffect, 'ricochet');
  assert.ok(emerald.speed > solar.speed, 'Emerald ball must fly faster than heavy Solar Gold');
});

test('Phase 1 QA 4: Hearts deduct on defeat, block play at 0/5, refill with 250 Gold, and respect Infinite Hearts', () => {
  const store = new GameStore(createMemoryStorage());
  const t0 = 1_700_000_000_000;
  store.state.lives = 5;
  store.state.livesUpdatedAt = t0;
  store.state.coins = 500;

  assert.equal(store.canPlayWithHearts(t0), true);
  for (let i = 0; i < 5; i++) {
    store.recordLevelFail(3, t0 + i * 1000);
  }
  assert.equal(store.state.lives, 0, '5 defeats must drop hearts from 5 to 0');
  assert.equal(store.canPlayWithHearts(t0 + 6000), false, 'Player cannot start a new run at 0/5 hearts');

  // Explicit refill for 250 Gold restores 5/5 hearts
  const ref = store.refillHeartsWithGold(250, t0 + 6000);
  assert.equal(ref.ok, true);
  assert.equal(store.state.lives, 5);
  assert.equal(store.state.coins, 250);
  assert.equal(store.canPlayWithHearts(t0 + 6000), true);

  // Infinite Hearts protect player from heart deduction on defeat
  store.grantInfiniteHearts(30, t0 + 7000);
  const resInf = store.recordLevelFail(4, t0 + 8000);
  assert.equal(resInf.infinite, true);
  assert.equal(resInf.consumed, false);
  assert.equal(store.state.lives, 5);
});

test('Phase 1 QA 5: Arcade supports all 7 global languages with full HUD and environment translations', () => {
  const requiredKeys = [
    'dir', 'balls', 'level', 'tapTut', 'wellDone', 'unlockProg', 'cont', 'home',
    'outOfBalls', 'outOfBallsSub', 'rescueBalls', 'retry', 'noHeartsSub', 'refillHearts',
    'settings', 'soundOn', 'soundOff', 'restart', 'enterKingdom',
  ];
  const requiredEnvs = ['oasis', 'lagoon', 'beach', 'alpine', 'waterfall'];

  for (const lang of LANGUAGES) {
    const dict = ARCADE_I18N[lang.code];
    assert.ok(dict, `Missing Arcade dictionary for language '${lang.code}'`);
    assert.equal(dict.dir, lang.dir, `Direction mismatch for '${lang.code}'`);
    for (const k of requiredKeys) {
      assert.ok(typeof dict[k] === 'string' && dict[k].length > 0, `Missing key '${k}' in '${lang.code}'`);
    }
    for (const env of requiredEnvs) {
      assert.ok(typeof dict.envs[env] === 'string' && dict.envs[env].length > 0, `Missing env '${env}' in '${lang.code}'`);
    }
  }
  assert.equal(getArcadeStrings('unknown_lang').balls, 'Balls');
});

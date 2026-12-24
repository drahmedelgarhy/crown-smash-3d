import test from 'node:test';
import assert from 'node:assert/strict';
import * as CANNON from 'cannon-es';

import { getArcadeLevel, MAX_ARCADE_LEVEL, TOTAL_ARCADE_LEVELS } from '../src/arcade/ArcadeLevels.js';
import {
  ARCADE_BASE_BALL_RADIUS,
  ARCADE_BALL_SPEED,
  ARCADE_FIXED_DT,
  ARCADE_GRAVITY,
  ARCADE_I18N,
  getArcadeStrings,
  resolveArcadeBallLoadout,
  sampleTrajectoryPoints,
  simulateDiscreteTrajectory,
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

test('Phase 1+2 QA 1: All 24 handcrafted levels + Lv 25-150 + milestones up to 1,000,000 have zero overlaps & high architectural variety', () => {
  assert.equal(TOTAL_ARCADE_LEVELS, 24);
  const sampleLevels = [
    ...Array.from({ length: 150 }, (_, i) => i + 1),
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
  const procArchetypes = new Set();
  let procCount = 0;
  let stackedTableCount = 0;
  let tntLevels = 0;
  let goldLevels = 0;
  let movingPlatformLevels = 0;
  let shieldLevels = 0;
  let seesawLevels = 0;
  let multiIslandLevels = 0;

  for (const lv of sampleLevels) {
    const cfg = getArcadeLevel(lv);
    assert.equal(cfg.id, lv, `Level ID mismatch for ${lv}`);
    assert.ok(validEnvs.has(cfg.env), `Invalid env '${cfg.env}' on Lv ${lv}`);
    assert.ok(cfg.balls >= 12, `Too few balls (${cfg.balls}) on Lv ${lv}`);
    assert.ok(Array.isArray(cfg.tables) && cfg.tables.length > 0, `Missing tables on Lv ${lv}`);
    assert.ok(Array.isArray(cfg.pieces) && cfg.pieces.length >= 4, `Too few pieces on Lv ${lv}`);

    if (lv >= 25 && lv <= 150) {
      procCount += 1;
      procArchetypes.add(cfg.archetype);
      if (cfg.tables.some((t) => (t.shelves && t.shelves.length > 0) || t.model === 't3' || t.model === 't6')) {
        stackedTableCount += 1;
      }
    }
    if (cfg.pieces.some((p) => p.kind === 'tntBarrel')) tntLevels += 1;
    if (cfg.pieces.some((p) => p.kind === 'goldTarget')) goldLevels += 1;
    if (cfg.tables.some((t) => t.move && t.move.amp)) movingPlatformLevels += 1;
    if ((cfg.shields || []).length > 0) shieldLevels += 1;
    if ((cfg.anchors || []).some((a) => a.kind === 'fulcrum')) seesawLevels += 1;
    if (cfg.tables.length >= 2) multiIslandLevels += 1;

    // Zero dynamic piece overlaps
    for (let i = 0; i < cfg.pieces.length; i++) {
      for (let j = i + 1; j < cfg.pieces.length; j++) {
        assert.equal(
          boxesOverlap(cfg.pieces[i], cfg.pieces[j], 0.025),
          false,
          `Piece overlap on Lv ${lv} (${cfg.archetype}) between #${i} (${cfg.pieces[i].kind}) and #${j} (${cfg.pieces[j].kind})`
        );
      }
      // Zero overlap with static anchor pillars / fulcrums
      for (const anc of cfg.anchors || []) {
        const ancBox = anc.kind === 'fulcrum' ? { ...anc, w: anc.topW || anc.w } : anc;
        assert.equal(
          boxesOverlap(cfg.pieces[i], ancBox, 0.025),
          false,
          `Static anchor/fulcrum overlap on Lv ${lv} (${cfg.archetype}) for piece #${i} (${cfg.pieces[i].kind})`
        );
      }
    }
  }

  assert.ok(procArchetypes.size >= 11, `Expected >=11 distinct procedural archetypes, got ${procArchetypes.size}`);
  assert.ok(stackedTableCount / procCount <= 0.15, `Too many stacked-table levels (${stackedTableCount}/${procCount})`);
  assert.ok(tntLevels >= 20, 'TNT barrels must appear across diverse levels');
  assert.ok(goldLevels >= 20, 'Golden Treasure Relics must appear across diverse levels');
  assert.ok(movingPlatformLevels >= 10, 'Moving rafts/islands must appear across diverse levels');
  assert.ok(shieldLevels >= 15, 'Patrolling shields must appear across diverse levels');
  assert.ok(seesawLevels >= 10, 'Seesaw balance levers must appear across diverse levels');
  assert.ok(multiIslandLevels >= 20, 'Multi-island layouts must appear across diverse levels');
});

test('Phase 2 QA 2: Real cannon-es discrete semi-implicit Euler flight hits 8 targets within < 1 cm & trajectory sweep detects blockers', () => {
  const origin = { x: 0, y: -1.05, z: 4.88 };
  const targets = [
    { x: 0, y: 1.4, z: 0 },
    { x: -1.8, y: 0.9, z: 0 },
    { x: 1.9, y: 2.3, z: -0.2 },
    { x: -0.6, y: 3.1, z: 0.2 },
    { x: 1.62, y: 0.35, z: 0 },
    { x: -1.62, y: 1.85, z: 0 },
    { x: 0.0, y: 0.28, z: 0.25 },
    { x: 1.25, y: 2.75, z: -0.15 },
  ];

  for (const target of targets) {
    const sol = solveArcadeVelocity(origin, target, ARCADE_BALL_SPEED, ARCADE_GRAVITY, ARCADE_FIXED_DT);

    // Step an actual cannon-es physics world with linearDamping = 0
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, ARCADE_GRAVITY, 0) });
    const ball = new CANNON.Body({
      mass: 2.65,
      shape: new CANNON.Sphere(ARCADE_BASE_BALL_RADIUS),
      position: new CANNON.Vec3(origin.x, origin.y, origin.z),
      linearDamping: 0,
    });
    ball.velocity.set(sol.vx, sol.vy, sol.vz);
    world.addBody(ball);

    for (let s = 0; s < sol.steps; s++) {
      world.step(ARCADE_FIXED_DT);
    }
    const err = Math.hypot(
      ball.position.x - target.x,
      ball.position.y - target.y,
      ball.position.z - target.z
    );
    assert.ok(err < 0.01, `Real cannon-es miss (${(err * 100).toFixed(2)} cm) for target ${JSON.stringify(target)}`);

    const dots8 = sampleTrajectoryPoints(origin, sol, 8, ARCADE_GRAVITY);
    const dots16 = sampleTrajectoryPoints(origin, sol, 16, ARCADE_GRAVITY);
    assert.equal(dots8.length, 8);
    assert.equal(dots16.length, 16);
    assert.ok(dots16[15].z < dots16[0].z, 'Trajectory dots must advance toward target');
  }

  // Verify collision-aware sweep detects a patrolling shield blocking z = +0.80 BEFORE reaching target z = 0
  const solCenter = solveArcadeVelocity(origin, { x: 0, y: 1.0, z: 0 }, ARCADE_BALL_SPEED, ARCADE_GRAVITY, ARCADE_FIXED_DT);
  const blockedSim = simulateDiscreteTrajectory(origin, solCenter, 12, {
    hitCheck: (x, y, z) => {
      if (Math.abs(x) <= 0.65 && Math.abs(y - 1.0) <= 0.55 && Math.abs(z - 0.80) <= 0.22) {
        return { hit: true, isTarget: false };
      }
      return null;
    },
  });
  assert.equal(blockedSim.hitDetected, true, 'Trajectory sweep must detect patrolling shield');
  assert.equal(blockedSim.hitIsTarget, false, 'Shield hit must be flagged as non-target blocker');
  assert.ok(blockedSim.hitPoint.z > 0.55, 'Blocked reticle must stop at the shield front face, not behind it');
});

test('Phase 2 QA 3: New physics archetypes (Twin Islands, Seesaw, Archipelago, Skybridge, Hourglass, Colonnade) stay 100% stable at rest in cannon-es', () => {
  const levelsToSim = [11, 12, 16, 17, 19, 20, 21, 22, 24];
  for (const lv of levelsToSim) {
    const cfg = getArcadeLevel(lv);
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, ARCADE_GRAVITY, 0) });
    world.allowSleep = true;
    world.solver.iterations = 14;
    const mat = new CANNON.Material('std');
    world.addContactMaterial(new CANNON.ContactMaterial(mat, mat, { friction: 0.65, restitution: 0.04 }));

    for (const t of cfg.tables) {
      const tb = new CANNON.Body({
        mass: 0,
        material: mat,
        shape: new CANNON.Box(new CANNON.Vec3(t.w / 2, 0.11, t.d / 2)),
        position: new CANNON.Vec3(t.x, t.y - 0.11, t.z || 0),
      });
      world.addBody(tb);
    }
    for (const a of cfg.anchors || []) {
      const aw = a.kind === 'fulcrum' ? (a.topW || 0.38) : a.w;
      const ab = new CANNON.Body({
        mass: 0,
        material: mat,
        shape: new CANNON.Box(new CANNON.Vec3(aw / 2, a.h / 2, (a.d || 0.6) / 2)),
        position: new CANNON.Vec3(a.x, a.y, a.z || 0),
      });
      world.addBody(ab);
    }
    const bodies = cfg.pieces.map((p) => {
      const b = new CANNON.Body({
        mass: p.mass || 1.5,
        material: mat,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        position: new CANNON.Vec3(p.x, p.y, p.z || 0),
        linearDamping: 0.14,
        angularDamping: p.isSeesaw ? 0.16 : 0.24,
      });
      world.addBody(b);
      return { p, b };
    });

    // Simulate 180 physics ticks (3.0 full seconds) awake — NO structure may self-collapse!
    for (let tick = 0; tick < 180; tick++) {
      world.step(ARCADE_FIXED_DT);
    }
    for (const { p, b } of bodies) {
      const drop = p.y - b.position.y;
      assert.ok(
        b.position.y > -0.45 && drop < 0.18,
        `Self-collapse detected on Lv ${lv} (${cfg.archetype}) piece ${p.kind} at (${p.x},${p.y}): drifted to y=${b.position.y.toFixed(3)}`
      );
    }
  }
});

test('Phase 1+2 QA 4: Sleek ~25% smaller ball radii, real Cannon upgrades, bonusBalls, and all 7 balls resolve distinctly', () => {
  const store = new GameStore(createMemoryStorage());
  store.state.coins = 50000;
  store.state.diamonds = 500;

  const baseLoadout = resolveArcadeBallLoadout({
    loadout: store.getActiveLoadout(),
    ballSpec: getBallSpec('royal_blue'),
    cannonSpec: CANNON_SKINS[0],
  });
  assert.ok(baseLoadout.radius >= 0.140 && baseLoadout.radius <= 0.150, `Base ball radius (${baseLoadout.radius}) must be sleek (~0.145m)`);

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

  // Verify all 7 balls stay sleek (<= 0.168m) while preserving distinct physics identities
  assert.equal(BALL_CATALOG.length, 7);
  for (const spec of BALL_CATALOG) {
    const lo = resolveArcadeBallLoadout({ loadout: store.getActiveLoadout(), ballSpec: spec });
    assert.ok(lo.radius >= 0.140 && lo.radius <= 0.168, `Ball '${spec.id}' radius (${lo.radius}) out of sleek range [0.140, 0.168]`);
  }
  const solar = resolveArcadeBallLoadout({ loadout: store.getActiveLoadout(), ballSpec: getBallSpec('solar_gold') });
  const horus = resolveArcadeBallLoadout({ loadout: store.getActiveLoadout(), ballSpec: getBallSpec('horus_amethyst') });
  const emerald = resolveArcadeBallLoadout({ loadout: store.getActiveLoadout(), ballSpec: getBallSpec('emerald_ball') });
  assert.ok(solar.mass > upgradedLoadout.mass, 'Solar Gold must be heavier than Royal Blue');
  assert.ok(solar.impactRadius > 0 && horus.impactRadius > solar.impactRadius, 'Horus Amethyst pulse radius must exceed Solar Gold');
  assert.equal(emerald.specialEffect, 'ricochet');
  assert.ok(emerald.speed > solar.speed, 'Emerald ball must fly faster than heavy Solar Gold');
});

test('Phase 1 QA 5: Hearts deduct on defeat, block play at 0/5, refill with 250 Gold, and respect Infinite Hearts', () => {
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

  const ref = store.refillHeartsWithGold(250, t0 + 6000);
  assert.equal(ref.ok, true);
  assert.equal(store.state.lives, 5);
  assert.equal(store.state.coins, 250);
  assert.equal(store.canPlayWithHearts(t0 + 6000), true);

  store.grantInfiniteHearts(30, t0 + 7000);
  const resInf = store.recordLevelFail(4, t0 + 8000);
  assert.equal(resInf.infinite, true);
  assert.equal(resInf.consumed, false);
  assert.equal(store.state.lives, 5);
});

test('Phase 1 QA 6: Arcade supports all 7 global languages with full HUD and environment translations', () => {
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

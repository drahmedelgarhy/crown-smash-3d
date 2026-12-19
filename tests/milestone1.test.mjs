import test from 'node:test';
import assert from 'node:assert/strict';
import * as CANNON from 'cannon-es';

import { LevelStateMachine, LEVEL_STATES, computeStarRating } from '../src/game/LevelStateMachine.js';
import {
  WORLD_GRAVITY,
  CLEAR_FALL_Y,
  SETTLE_LINEAR_SPEED,
  SETTLE_ANGULAR_SPEED,
  MATERIAL_PROFILES,
  resolvePieceMaterial,
  computeLaunchSpeed,
  solveBallisticVelocity,
  sampleDiscreteTrajectory,
} from '../src/game/PhysicsMaterials.js';
import { getLevelConfig } from '../src/game/Levels.js';
import { GameStore } from '../src/state/Store.js';

const CANNON_ORIGIN = { x: 0, y: -0.35, z: 4.72 }; // Approximate world muzzle position
const GROUP_SOLID = 1;
const GROUP_PROJECTILE = 2;

/**
 * Headless cannon-es simulation harness mirroring GameEngine's exact physics world,
 * full-depth tabletops, material profiles, radial blasts, and LevelStateMachine.
 */
function createHeadlessLevelSim(levelId = 1) {
  const cfg = getLevelConfig(levelId);
  const world = new CANNON.World();
  world.gravity.set(0, WORLD_GRAVITY, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;
  world.solver.iterations = 8;
  world.solver.tolerance = 0.002;

  const matTable = new CANNON.Material('table');
  const matBall = new CANNON.Material('ball');
  const mats = {
    wood: new CANNON.Material('wood'),
    stone: new CANNON.Material('stone'),
    gold: new CANNON.Material('gold'),
    glass: new CANNON.Material('glass'),
    explosive: new CANNON.Material('explosive'),
    rubber: new CANNON.Material('rubber'),
  };

  for (const id of ['wood', 'stone', 'gold', 'glass', 'explosive']) {
    const prof = MATERIAL_PROFILES[id];
    world.addContactMaterial(
      new CANNON.ContactMaterial(mats[id], matTable, {
        friction: Math.min(0.85, prof.friction + 0.08),
        restitution: prof.restitution * 0.6,
      })
    );
    world.addContactMaterial(
      new CANNON.ContactMaterial(matBall, mats[id], {
        friction: prof.friction * 0.45,
        restitution: Math.min(0.45, prof.restitution + 0.16),
      })
    );
    for (const idB of ['wood', 'stone', 'gold', 'glass', 'explosive']) {
      const profB = MATERIAL_PROFILES[idB];
      world.addContactMaterial(
        new CANNON.ContactMaterial(mats[id], mats[idB], {
          friction: Math.sqrt(prof.friction * profB.friction),
          restitution: Math.max(prof.restitution, profB.restitution) * 0.65,
        })
      );
    }
  }

  for (const tb of cfg.tables || []) {
    const deckH = tb.doubleDeck ? 0.26 * 1.9 : 0.26;
    const physDepth = Math.max(0.85, tb.depth * 0.94);
    const body = new CANNON.Body({
      mass: 0,
      material: matTable,
      collisionFilterGroup: GROUP_SOLID,
      collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
      shape: new CANNON.Box(new CANNON.Vec3((tb.width * 0.96) / 2, deckH / 2, physDepth / 2)),
      position: new CANNON.Vec3(tb.x, tb.y - deckH / 2, tb.z),
    });
    body.userData = { type: 'table' };
    world.addBody(body);
  }

  const targets = [];
  const projectiles = [];
  const removals = new Set();

  let winEvent = null;
  let loseEvent = null;
  const sm = new LevelStateMachine({
    onWin: (res) => {
      winEvent = res;
    },
    onLose: (res) => {
      loseEvent = res;
    },
  });

  function markCleared(t) {
    if (t.cleared) return;
    t.cleared = true;
    sm.registerObjectiveCleared({ isMandatory: t.isMandatory });
  }

  function removeTarget(t) {
    if (t.removed) return;
    t.removed = true;
    t.body.collisionResponse = false;
    removals.add(t.body);
    markCleared(t);
  }

  function applyBlast(origin, radius, forceMag) {
    for (const t of targets) {
      if (t.removed) continue;
      const dx = t.body.position.x - origin.x;
      const dy = t.body.position.y - origin.y;
      const dz = t.body.position.z - origin.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist >= radius) continue;

      t.body.wakeUp();
      const normDist = dist / radius;
      const falloff = 1 / (1 + 1.6 * normDist * normDist);

      if (t.materialId === 'explosive' && dist < radius * 0.84) {
        detonate(t);
        continue;
      }
      if (t.kind === 'giftBox' && dist < radius * 0.92) {
        removeTarget(t);
        continue;
      }
      if ((t.kind === 'glassBlock' || t.kind === 'glassBottle' || t.kind === 'iceBlock') && dist < radius * 0.9) {
        removeTarget(t);
        continue;
      }
      if (t.kind === 'scarabTarget' && dist < radius * 0.85) {
        removeTarget(t);
        continue;
      }
      if ((t.materialId === 'wood' || t.materialId === 'stone') && t.hp < 50) {
        const dmgRatio = t.materialId === 'wood' ? 0.86 : 0.72;
        if (dist < radius * dmgRatio) {
          t.hp -= t.materialId === 'wood' ? 2 : 1;
          if (t.hp <= 0) {
            removeTarget(t);
            continue;
          }
        }
      }

      let nx = dist > 0.01 ? dx / dist : 0;
      let ny = dist > 0.01 ? dy / dist : 1;
      let nz = dist > 0.01 ? dz / dist : 0;
      ny = Math.max(0.35, ny + 0.42);
      if (Math.abs(nx) < 0.15 && Math.abs(nz) < 0.15) nz -= 0.35;
      const nLen = Math.hypot(nx, ny, nz);
      const scale = (forceMag * (0.45 + 0.75 * falloff)) / nLen;
      t.body.applyImpulse(new CANNON.Vec3(nx * scale, ny * scale, nz * scale));
    }
  }

  function detonate(t) {
    if (t.removed) return;
    const pos = { x: t.body.position.x, y: t.body.position.y, z: t.body.position.z };
    removeTarget(t);
    applyBlast(pos, MATERIAL_PROFILES.explosive.blastRadius, MATERIAL_PROFILES.explosive.blastImpulse);
  }

  for (let i = 0; i < cfg.pieces.length; i++) {
    const p = cfg.pieces[i];
    const prof = resolvePieceMaterial(p);
    let shape;
    let mass = prof.mass;
    if (p.kind === 'scarabTarget') {
      shape = new CANNON.Sphere(p.radius || 0.36);
      mass = 1.25;
    } else if (p.kind === 'tnt' || p.kind === 'canister' || p.kind === 'royalDrum') {
      shape = new CANNON.Cylinder(p.radius, p.radius, p.height, 14);
    } else if (p.kind === 'giftBox') {
      const hs = (p.size || 0.6) / 2;
      shape = new CANNON.Box(new CANNON.Vec3(hs, hs, hs));
      mass = 1.15;
    } else {
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      if (p.mass) {
        mass = p.mass;
      } else if (p.kind === 'woodBeam' || p.kind === 'woodBlock') {
        mass = Math.max(1.1, p.w * p.h * p.d * 3.8);
      } else if (p.kind === 'pharaohStone') {
        mass = Math.max(3.2, p.w * p.h * p.d * 8.5);
      }
    }

    const isMandatory =
      typeof p.isMandatory === 'boolean'
        ? p.isMandatory
        : cfg.mode === 'objectives'
        ? p.kind === 'goldTarget' || p.kind === 'goldBlock' || p.kind === 'scarabTarget'
        : true;

    const body = new CANNON.Body({
      mass,
      material: mats[prof.id] || mats.wood,
      shape,
      position: new CANNON.Vec3(p.x, p.y, p.z),
      linearDamping: prof.linearDamping,
      angularDamping: prof.angularDamping,
      sleepSpeedLimit: 0.22,
      sleepTimeLimit: 0.35,
      collisionFilterGroup: GROUP_SOLID,
      collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
    });

    const target = {
      id: i,
      kind: p.kind,
      materialId: prof.id,
      hp: p.hp !== undefined ? p.hp : prof.hp,
      isMandatory,
      body,
      cleared: false,
      removed: false,
    };
    body.userData = { type: 'target', target };

    body.addEventListener('collide', (ev) => {
      if (target.removed) return;
      const relVel = Math.abs(ev.contact.getImpactVelocityAlongNormal());
      const isProj = Boolean(ev.body.userData && ev.body.userData.type === 'projectile');

      if (target.kind === 'giftBox' && ((isProj && relVel >= 3.5) || relVel > 5.0)) {
        removeTarget(target);
      } else if (target.materialId === 'explosive' && ((isProj && relVel >= 3.8) || relVel >= prof.detonateSpeed + 1.4)) {
        detonate(target);
      } else if (target.kind === 'scarabTarget' && ((isProj && relVel >= 3.2) || relVel > 5.2)) {
        removeTarget(target);
      } else if (
        (target.kind === 'glassBlock' || target.kind === 'glassBottle' || target.kind === 'iceBlock') &&
        ((isProj && relVel >= 3.5) || relVel >= prof.fractureSpeed + 1.2)
      ) {
        removeTarget(target);
        if (isProj) ev.body.velocity.scale(MATERIAL_PROFILES.glass.passThroughScale, ev.body.velocity);
      } else if ((target.materialId === 'stone' || target.materialId === 'wood') && target.hp < 50) {
        const minVel = target.materialId === 'stone' ? MATERIAL_PROFILES.stone.fractureSpeed : MATERIAL_PROFILES.wood.fractureSpeed;
        if (relVel >= minVel) {
          target.hp -= 1;
          if (target.hp <= 0) removeTarget(target);
        }
      }
    });

    world.addBody(body);
    targets.push(target);
  }

  const mandatoryTotal = targets.filter((t) => t.isMandatory).length;
  sm.reset({
    levelId: cfg.id,
    totalShots: cfg.balls,
    mandatoryTotal,
    starThresholds: cfg.starThresholds,
  });
  sm.markLoaded();

  function shootAt(targetPos, powerRatio = 0.78) {
    assert.equal(sm.canAimOrShoot(), true, 'Must be in READY/AIMING state before firing');
    sm.recordShotFired({ consumeAmmo: true });
    const speed = computeLaunchSpeed(powerRatio, 'sniper', 1.0);
    const solved = solveBallisticVelocity(CANNON_ORIGIN, targetPos, speed, WORLD_GRAVITY);

    const body = new CANNON.Body({
      mass: 3.8,
      material: matBall,
      shape: new CANNON.Sphere(0.21),
      position: new CANNON.Vec3(CANNON_ORIGIN.x, CANNON_ORIGIN.y, CANNON_ORIGIN.z),
      collisionFilterGroup: GROUP_PROJECTILE,
      collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
    });
    body.velocity.set(solved.vx, solved.vy, solved.vz);
    const proj = { body, age: 0, impactAge: 0, hasCollided: false, firstHitKind: null };
    body.userData = { type: 'projectile', proj };
    body.addEventListener('collide', (ev) => {
      if (!proj.hasCollided && ev.body.userData && ev.body.userData.target) {
        proj.firstHitKind = ev.body.userData.target.kind;
      }
      proj.hasCollided = true;
      for (const t of targets) {
        if (!t.removed) {
          const d = Math.hypot(
            t.body.position.x - body.position.x,
            t.body.position.y - body.position.y,
            t.body.position.z - body.position.z
          );
          if (d <= 1.9) t.body.wakeUp();
        }
      }
    });
    world.addBody(body);
    projectiles.push(proj);
    return proj;
  }

  function stepSeconds(seconds) {
    const dt = 1 / 60;
    const steps = Math.round(seconds / dt);
    const linSqMax = SETTLE_LINEAR_SPEED * SETTLE_LINEAR_SPEED;
    const angSqMax = SETTLE_ANGULAR_SPEED * SETTLE_ANGULAR_SPEED;

    for (let s = 0; s < steps; s++) {
      world.step(dt);
      if (removals.size > 0) {
        for (const b of removals) world.removeBody(b);
        removals.clear();
      }

      let anyBodyMoving = false;
      for (const t of targets) {
        if (t.removed) continue;
        if (!t.cleared) {
          if (t.body.position.y < CLEAR_FALL_Y) {
            markCleared(t);
          } else if (t.body.sleepState !== CANNON.Body.SLEEPING) {
            if (t.body.velocity.lengthSquared() > linSqMax || t.body.angularVelocity.lengthSquared() > angSqMax) {
              anyBodyMoving = true;
            }
          }
        }
      }

      let activeProjectiles = 0;
      for (const p of projectiles) {
        p.age += dt;
        if (p.hasCollided) p.impactAge += dt;
        const bp = p.body.position;
        const inBounds = bp.y > -2.1 && bp.z > -9.5 && Math.abs(bp.x) < 7.5;
        const moving = !p.hasCollided || (p.impactAge < 1.6 && p.body.velocity.lengthSquared() > 0.25);
        if (p.age < 3.0 && inBounds && moving) activeProjectiles += 1;
      }

      sm.step(dt, { activeProjectiles, anyBodyMoving, rapidFireActive: false });
      if (sm.state === LEVEL_STATES.READY || sm.state === LEVEL_STATES.WON || sm.state === LEVEL_STATES.LOST) {
        // Once settled after a shot, we can return early if a shot was in progress
        if (sm.shotsUsed > 0 && s > 20) break;
      }
    }
  }

  return {
    cfg,
    world,
    targets,
    projectiles,
    sm,
    getWinEvent: () => winEvent,
    getLoseEvent: () => loseEvent,
    shootAt,
    stepSeconds,
  };
}

// ============================================================================
// 1. CANNON BALLISTICS, ADJUSTABLE POWER & TRAJECTORY ACCURACY TESTS
// ============================================================================
test('Adjustable launch power produces monotonically distinct speeds and higher mortar pitch at lower power', () => {
  const vLow = computeLaunchSpeed(0.35, 'sniper', 1.0);
  const vMid = computeLaunchSpeed(0.7, 'sniper', 1.0);
  const vMax = computeLaunchSpeed(1.0, 'sniper', 1.0);

  assert.ok(vLow < vMid && vMid < vMax, `Expected ${vLow} < ${vMid} < ${vMax}`);

  const target = { x: 1.65, y: 0.45, z: -0.1 };
  const lob = solveBallisticVelocity(CANNON_ORIGIN, target, vLow, WORLD_GRAVITY);
  const flat = solveBallisticVelocity(CANNON_ORIGIN, target, vMax, WORLD_GRAVITY);

  assert.equal(lob.inRange, true);
  assert.equal(flat.inRange, true);
  assert.ok(lob.pitch > flat.pitch + 0.14, 'Low-power shot must arch noticeably higher than max-power flat shot');
});

test('Discrete trajectory prediction matches cannon-es rigid-body integration step-for-step', () => {
  const world = new CANNON.World();
  world.gravity.set(0, WORLD_GRAVITY, 0);
  const speed = computeLaunchSpeed(0.62, 'sniper', 1.0);
  const solved = solveBallisticVelocity(CANNON_ORIGIN, { x: -1.5, y: 1.2, z: 0 }, speed, WORLD_GRAVITY);

  const predicted = sampleDiscreteTrajectory(CANNON_ORIGIN, solved, WORLD_GRAVITY, 1 / 60, 30);
  const body = new CANNON.Body({
    mass: 3.8,
    shape: new CANNON.Sphere(0.21),
    position: new CANNON.Vec3(CANNON_ORIGIN.x, CANNON_ORIGIN.y, CANNON_ORIGIN.z),
    linearDamping: 0,
  });
  body.velocity.set(solved.vx, solved.vy, solved.vz);
  world.addBody(body);

  for (let i = 1; i <= 25; i++) {
    world.step(1 / 60);
    const err = Math.hypot(
      body.position.x - predicted[i].x,
      body.position.y - predicted[i].y,
      body.position.z - predicted[i].z
    );
    assert.ok(err < 1e-4, `Trajectory drift at step ${i} was ${err}`);
  }
});

// ============================================================================
// 2. DETERMINISTIC LEVEL-STATE MACHINE TESTS
// ============================================================================
test('LevelStateMachine refuses premature victory while bodies/explosions are unsettled and wins only after settle', () => {
  let won = null;
  const sm = new LevelStateMachine({
    settleHoldSec: 0.45,
    maxSettleSec: 4.0,
    onWin: (res) => {
      won = res;
    },
  });
  sm.reset({ levelId: 1, totalShots: 6, mandatoryTotal: 4, starThresholds: { three: 3, two: 4 } });
  sm.markLoaded();
  assert.equal(sm.state, LEVEL_STATES.READY);

  sm.beginAiming();
  assert.equal(sm.state, LEVEL_STATES.AIMING);

  sm.recordShotFired({ consumeAmmo: true });
  assert.equal(sm.state, LEVEL_STATES.IN_FLIGHT);
  assert.equal(sm.shotsRemaining, 5);

  // Clear all 4 mandatory objectives while projectile is STILL flying
  for (let i = 0; i < 4; i++) sm.registerObjectiveCleared({ isMandatory: true });
  assert.equal(won, null, 'Must NOT trigger victory synchronously mid-flight');

  // Projectile finishes, enters SETTLING, but blocks are still falling + chain detonation pending
  sm.registerPendingDetonation(+1);
  sm.step(0.25, { activeProjectiles: 0, anyBodyMoving: true, rapidFireActive: false });
  assert.equal(won, null);

  sm.registerPendingDetonation(-1);
  sm.step(0.1, { activeProjectiles: 0, anyBodyMoving: true, rapidFireActive: false });
  assert.equal(sm.state, LEVEL_STATES.SETTLING);
  assert.equal(won, null, 'Must NOT win while dynamic bodies are still moving');

  // Bodies come to rest for 0.30s (< 0.45s required)
  sm.step(0.3, { activeProjectiles: 0, anyBodyMoving: false, rapidFireActive: false });
  assert.equal(won, null);

  // Remaining 0.20s stillness completes settle hold -> transitions deterministically to WON!
  sm.step(0.2, { activeProjectiles: 0, anyBodyMoving: false, rapidFireActive: false });
  assert.equal(sm.state, LEVEL_STATES.WON);
  assert.notEqual(won, null);
  assert.equal(won.stars, 3);
});

test('LevelStateMachine never wins while mandatory objectives remain and triggers LOST when ammo is exhausted', () => {
  let won = null;
  let lost = null;
  const sm = new LevelStateMachine({
    settleHoldSec: 0.3,
    onWin: (r) => {
      won = r;
    },
    onLose: (r) => {
      lost = r;
    },
  });
  sm.reset({ levelId: 1, totalShots: 2, mandatoryTotal: 4 });
  sm.markLoaded();

  // Shot 1 clears 3/4 mandatory + 10 optional structural blocks
  sm.recordShotFired({ consumeAmmo: true });
  for (let i = 0; i < 3; i++) sm.registerObjectiveCleared({ isMandatory: true });
  for (let i = 0; i < 10; i++) sm.registerObjectiveCleared({ isMandatory: false });
  sm.step(0.25, { activeProjectiles: 0, anyBodyMoving: false });
  sm.step(0.35, { activeProjectiles: 0, anyBodyMoving: false });

  assert.equal(won, null, 'Must never win when 1 mandatory objective remains');
  assert.equal(lost, null);
  assert.equal(sm.state, LEVEL_STATES.READY);

  // Shot 2 misses completely -> ammo exhausted -> must transition to LOST after settling
  sm.recordShotFired({ consumeAmmo: true });
  sm.step(0.25, { activeProjectiles: 0, anyBodyMoving: false });
  sm.step(0.35, { activeProjectiles: 0, anyBodyMoving: false });

  assert.equal(won, null);
  assert.equal(sm.state, LEVEL_STATES.LOST);
  assert.notEqual(lost, null);
  assert.equal(lost.remaining, 1);
});

test('LevelStateMachine watchdog prevents infinite soft-lock if a dynamic body rolls forever', () => {
  let lost = null;
  const sm = new LevelStateMachine({
    settleHoldSec: 0.45,
    maxSettleSec: 2.0,
    onLose: (r) => {
      lost = r;
    },
  });
  sm.reset({ levelId: 1, totalShots: 1, mandatoryTotal: 2 });
  sm.markLoaded();
  sm.recordShotFired({ consumeAmmo: true });
  sm.step(0.25, { activeProjectiles: 0, anyBodyMoving: true });
  assert.equal(sm.state, LEVEL_STATES.SETTLING);

  // Simulate perpetually rolling body for 2.1s -> watchdog must force clean evaluation
  for (let i = 0; i < 22; i++) {
    sm.step(0.1, { activeProjectiles: 0, anyBodyMoving: true });
  }
  assert.equal(sm.state, LEVEL_STATES.LOST);
  assert.notEqual(lost, null);
});

test('Three-star rating calculation reflects measurable shot efficiency', () => {
  const thresholds = { three: 3, two: 4 };
  assert.equal(computeStarRating(2, 6, thresholds), 3);
  assert.equal(computeStarRating(3, 6, thresholds), 3);
  assert.equal(computeStarRating(4, 6, thresholds), 2);
  assert.equal(computeStarRating(5, 6, thresholds), 1);
  assert.equal(computeStarRating(6, 6, thresholds), 1);
});

// ============================================================================
// 3. REAL 3D CANNON-ES PHYSICS SIMULATION TESTS ON BENCHMARK LEVEL 1
// ============================================================================
test('Level 1 resting stability: Twin Pharaoh Shrines stand rock-solid with zero self-collapse', () => {
  const sim = createHeadlessLevelSim(1);
  sim.stepSeconds(3.0);
  assert.equal(sim.sm.mandatoryCleared, 0, 'Zero mandatory targets may self-clear at rest');
  const clearedAny = sim.targets.filter((t) => t.cleared || t.removed).length;
  assert.equal(clearedAny, 0, 'Zero structural pieces may collapse or disappear at rest');
});

test('One normal shot CANNOT automatically finish Level 1 across full aim & power sweep', () => {
  const testShots = [
    { x: -2.18, y: 0.45, z: 0, p: 1.0 },
    { x: -1.65, y: 1.1, z: 0, p: 1.0 },
    { x: -1.32, y: 2.1, z: 0, p: 0.8 },
    { x: 0, y: 1.0, z: 0, p: 1.0 },
    { x: 1.65, y: 0.45, z: -0.1, p: 1.0 },
    { x: 1.65, y: 0.5, z: -0.1, p: 0.48 },
    { x: 1.65, y: 1.8, z: -0.36, p: 1.0 },
    { x: 2.22, y: 1.8, z: -0.36, p: 0.75 },
  ];

  for (const shot of testShots) {
    const sim = createHeadlessLevelSim(1);
    sim.shootAt({ x: shot.x, y: shot.y, z: shot.z }, shot.p);
    sim.stepSeconds(4.5);

    assert.notEqual(
      sim.sm.state,
      LEVEL_STATES.WON,
      `Single shot at (${shot.x}, ${shot.y}, ${shot.z}) power=${shot.p} must NEVER auto-win Level 1`
    );
    assert.ok(
      sim.sm.mandatoryCleared <= 2,
      `Single shot cleared ${sim.sm.mandatoryCleared}/4 mandatory objectives (expected <= 2)`
    );
  }
});

test('East Shrine Stone Cover Puzzle: flat 100% shot is blocked by stone guard, while 40% mortar lob detonates barrel', () => {
  // 1. Flat 100% power shot aimed straight at East Barrel body slams into front Pharaoh Stone kneewall
  const simFlat = createHeadlessLevelSim(1);
  const pFlat = simFlat.shootAt({ x: 1.65, y: 0.36, z: -0.14 }, 1.0);
  simFlat.stepSeconds(4.0);
  const barrelAfterFlat = simFlat.targets.find((t) => t.kind === 'tnt');
  assert.equal(pFlat.firstHitKind, 'pharaohStone', 'Flat 100% shot should be intercepted by front stone guard');
  assert.equal(barrelAfterFlat.removed, false, 'Shielded barrel should survive flat 100% front shot');

  // 2. Low 40% power mortar lob arches over front stone kneewall and detonates the Explosive Barrel!
  const simLob = createHeadlessLevelSim(1);
  simLob.shootAt({ x: 1.65, y: 0.68, z: -0.14 }, 0.4);
  simLob.stepSeconds(4.5);
  const barrelAfterLob = simLob.targets.find((t) => t.kind === 'tnt');
  assert.equal(barrelAfterLob.removed, true, '40% mortar lob must arc over stone guard and detonate barrel');
  assert.equal(simLob.sm.mandatoryCleared, 2, 'East Shrine chain reaction must clear both East Golden Targets');
});

test('Level 1 has a verified 2-shot 3-Star physics solution and 6-miss Defeat path', () => {
  // Part A: Verified 2-shot expert solution -> 3-Star Victory
  const simWin = createHeadlessLevelSim(1);

  // Shot 1: Shatter West Shrine outer Glass Crystal leg -> structural collapse topples West Targets #1 & #2
  simWin.shootAt({ x: -2.22, y: 0.48, z: 0 }, 0.95);
  simWin.stepSeconds(4.5);
  assert.equal(simWin.sm.mandatoryCleared, 2, 'Shot 1 must collapse West Shrine (2/4 objectives)');
  assert.equal(simWin.sm.state, LEVEL_STATES.READY);

  // Shot 2: Lob 40% power mortar shot over East Stone Guard onto Explosive Barrel -> chain reaction clears Targets #3 & #4
  simWin.shootAt({ x: 1.65, y: 0.68, z: -0.14 }, 0.4);
  simWin.stepSeconds(4.5);
  assert.equal(simWin.sm.mandatoryCleared, 4, 'Shot 2 chain reaction must complete all 4/4 objectives');
  assert.equal(simWin.sm.state, LEVEL_STATES.WON);
  assert.equal(simWin.getWinEvent().stars, 3);
  assert.equal(simWin.getWinEvent().shotsUsed, 2);

  // Part B: Firing all 6 shots into open sky triggers deterministic LOST after settling
  const simLose = createHeadlessLevelSim(1);
  for (let i = 0; i < 6; i++) {
    assert.equal(simLose.sm.state, LEVEL_STATES.READY);
    simLose.shootAt({ x: 0, y: 4.8, z: 0 }, 0.9);
    simLose.stepSeconds(3.5);
  }
  assert.equal(simLose.sm.state, LEVEL_STATES.LOST);
  assert.equal(simLose.getLoseEvent().remaining, 4);
});

// ============================================================================
// 4. REWARD IDEMPOTENCY & SAVE/RESTORE PERSISTENCE TESTS
// ============================================================================
test('GameStore prevents duplicate rewards across duplicate runId calls, restarts, refreshes, and replays', () => {
  const mem = new Map();
  const storageAdapter = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  const storeA = new GameStore(storageAdapter);
  const startCoins = storeA.state.coins;
  const startDiamonds = storeA.state.diamonds;

  // 1. First clear of Level 1 with 2 stars
  const firstWin = storeA.recordLevelWin({
    runId: 'run_L1_first',
    levelNum: 1,
    piecesSmashed: 9,
    ballsLeft: 2,
    shotsUsed: 4,
    stars: 2,
    skillBonusCoins: 150,
  });
  assert.equal(firstWin.isFirstClear, true);
  assert.ok(firstWin.totalEarned > 0);
  assert.ok(firstWin.diamondsEarned > 0);

  const coinsAfterFirst = storeA.state.coins;
  const diamondsAfterFirst = storeA.state.diamonds;
  assert.equal(coinsAfterFirst, startCoins + firstWin.totalEarned);
  assert.equal(diamondsAfterFirst, startDiamonds + firstWin.diamondsEarned);

  // 2. Duplicate call with SAME runId -> strictly rejected, zero currency added!
  const dupCall = storeA.recordLevelWin({
    runId: 'run_L1_first',
    levelNum: 1,
    piecesSmashed: 9,
    ballsLeft: 2,
    shotsUsed: 4,
    stars: 2,
    skillBonusCoins: 150,
  });
  assert.equal(storeA.state.coins, coinsAfterFirst);
  assert.equal(storeA.state.diamonds, diamondsAfterFirst);
  assert.ok(dupCall);

  // 3. Simulate page refresh (new GameStore reading persisted storage) + replay of Level 1 at same 2 stars
  const storeReloaded = new GameStore(storageAdapter);
  assert.equal(storeReloaded.state.coins, coinsAfterFirst);
  assert.equal(storeReloaded.state.levelStars[1], 2);

  const replaySameStars = storeReloaded.recordLevelWin({
    runId: 'run_L1_replay_same',
    levelNum: 1,
    piecesSmashed: 9,
    ballsLeft: 2,
    shotsUsed: 4,
    stars: 2,
    skillBonusCoins: 150,
  });
  assert.equal(replaySameStars.isFirstClear, false);
  assert.equal(replaySameStars.totalEarned, 0, 'Replaying at same star rating must award 0 duplicate coins');
  assert.equal(replaySameStars.diamondsEarned, 0, 'Replaying at same star rating must award 0 duplicate diamonds');
  assert.equal(storeReloaded.state.coins, coinsAfterFirst);
  assert.equal(storeReloaded.state.diamonds, diamondsAfterFirst);

  // 4. Replay improving Level 1 from 2★ -> 3★ awards ONLY the +1★ upgrade delta once!
  const replayUpgrade = storeReloaded.recordLevelWin({
    runId: 'run_L1_replay_3star',
    levelNum: 1,
    piecesSmashed: 10,
    ballsLeft: 4,
    shotsUsed: 2,
    stars: 3,
    skillBonusCoins: 150,
  });
  assert.equal(replayUpgrade.starUpgradeDelta, 1);
  assert.equal(replayUpgrade.totalEarned, 30);
  assert.equal(replayUpgrade.diamondsEarned, 1);
  assert.equal(storeReloaded.state.levelStars[1], 3);
});

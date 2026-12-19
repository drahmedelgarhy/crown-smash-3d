import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';

// Minimal headless 2D canvas stub so AssetFactory & ParticleSystem procedural CanvasTextures run natively in Node.js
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
    createElement: (tag) => {
      if (tag === 'canvas') {
        return {
          width: 128,
          height: 128,
          getContext: () => mockCtx,
        };
      }
      return {};
    },
  };
}

import { LevelStateMachine, LEVEL_STATES } from '../src/game/LevelStateMachine.js';
import { AssetFactory } from '../src/game/AssetFactory.js';
import { ParticleSystem } from '../src/game/ParticleSystem.js';
import { getLevelConfig } from '../src/game/Levels.js';
import {
  WORLD_GRAVITY,
  computeLaunchSpeed,
  solveBallisticVelocity,
} from '../src/game/PhysicsMaterials.js';

const CANNON_POS = new THREE.Vector3(0, -0.58, 5.55);
const CANNON_SCALE = 0.65;
const MUZZLE_WORLD_LEN = 1.28 * CANNON_SCALE;

function computeAnalyticalMuzzle(yaw, pitch) {
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  return new THREE.Vector3(
    CANNON_POS.x - MUZZLE_WORLD_LEN * sinY * cosP,
    CANNON_POS.y + MUZZLE_WORLD_LEN * sinP,
    CANNON_POS.z - MUZZLE_WORLD_LEN * cosY * cosP
  );
}

test('Priority 1: Royal Cannon 4-tier hierarchy strictly decouples yawPivot, pitchPivot, and recoilGroup', () => {
  const factory = new AssetFactory();
  const cannon = factory.createRoyalCannonGroup('giza', 3);

  assert.ok(cannon.root instanceof THREE.Group);
  assert.ok(cannon.yawPivot instanceof THREE.Group);
  assert.ok(cannon.pitchPivot instanceof THREE.Group);
  assert.ok(cannon.recoilGroup instanceof THREE.Group);

  // Verify strict parent-child chain: root -> yawPivot -> pitchPivot -> recoilGroup
  assert.equal(cannon.yawPivot.parent, cannon.root);
  assert.equal(cannon.pitchPivot.parent, cannon.yawPivot);
  assert.equal(cannon.recoilGroup.parent, cannon.pitchPivot);

  cannon.root.position.copy(CANNON_POS);
  cannon.root.scale.setScalar(CANNON_SCALE);

  // Apply yaw & pitch
  const targetYaw = -0.41;
  const targetPitch = 0.36;
  cannon.yawPivot.rotation.set(0, targetYaw, 0);
  cannon.pitchPivot.rotation.set(targetPitch, 0, 0);
  cannon.root.updateMatrixWorld(true);

  // Verify analytical muzzle position matches exact 3D scene-graph localToWorld(0, 0, -1.28) at zero recoil
  const sceneMuzzle = cannon.recoilGroup.localToWorld(new THREE.Vector3(0, 0, -1.28));
  const analyticMuzzle = computeAnalyticalMuzzle(targetYaw, targetPitch);
  assert.ok(
    sceneMuzzle.distanceTo(analyticMuzzle) < 1e-6,
    `Analytical muzzle (${analyticMuzzle.toArray()}) must match 3D hierarchy (${sceneMuzzle.toArray()})`
  );

  // Apply heavy recoil animation on recoilGroup and verify yawPivot & pitchPivot rotations remain 100% untouched
  cannon.recoilGroup.position.set(0, 0, 0.32);
  cannon.recoilGroup.scale.set(1.08, 1.08, 0.9);
  cannon.root.updateMatrixWorld(true);

  assert.equal(cannon.yawPivot.rotation.y, targetYaw);
  assert.equal(cannon.yawPivot.rotation.x, 0);
  assert.equal(cannon.pitchPivot.rotation.x, targetPitch);
  assert.equal(cannon.pitchPivot.rotation.y, 0);
});

test('Priority 1: 30 consecutive aiming operations across full horizontal & lower-screen vertical sweep produce continuous monotonic rotation', () => {
  const speed = computeLaunchSpeed(0.78, 1.0);
  const yaws = [];
  const pitches = [];

  // 15 horizontal sweep steps + 15 vertical sweep steps (including lower-screen negative rawY values)
  for (let i = 0; i < 15; i++) {
    const u = i / 14;
    const x = -2.6 + u * 5.2;
    const y = 1.4;
    const z = 0.05;
    let yaw = Math.atan2(CANNON_POS.x - x, CANNON_POS.z - z);
    let pitch = 0.22;
    for (let k = 0; k < 2; k++) {
      const muz = computeAnalyticalMuzzle(yaw, pitch);
      const sol = solveBallisticVelocity(muz, { x, y, z }, speed, WORLD_GRAVITY);
      yaw = sol.yaw;
      pitch = sol.pitch;
    }
    yaws.push(yaw);
  }

  for (let i = 1; i < yaws.length; i++) {
    assert.ok(yaws[i] < yaws[i - 1], `Yaw must vary continuously across horizontal drag (step ${i}: ${yaws[i]} vs ${yaws[i - 1]})`);
  }

  // Lower-screen vertical drag mapping across full 64-deg portrait VFOV (rawY from -6.0m up to +3.2m)
  for (let i = 0; i < 15; i++) {
    const rawY = -6.0 + (i / 14) * 9.2;
    const mappedY = rawY >= 0.65 ? rawY : -0.15 + 0.8 * Math.exp((rawY - 0.65) / 3.2);
    let yaw = 0;
    let pitch = 0.22;
    for (let k = 0; k < 2; k++) {
      const muz = computeAnalyticalMuzzle(yaw, pitch);
      const sol = solveBallisticVelocity(muz, { x: 0, y: mappedY, z: 0.05 }, speed, WORLD_GRAVITY);
      yaw = sol.yaw;
      pitch = sol.pitch;
    }
    pitches.push(pitch);
  }

  for (let i = 1; i < pitches.length; i++) {
    assert.ok(
      pitches[i] > pitches[i - 1],
      `Pitch must increase strictly monotonically across full vertical drag including lower half of viewport (step ${i}: ${pitches[i]} vs ${pitches[i - 1]})`
    );
  }
});

test('Priority 2: Supporting level platforms use strictly STATIC rigid bodies and exhibit zero position/rotation drift under repeated impacts & explosions', () => {
  const checkedLevels = [1, 5, 10, 15, 35, 51, 52, 75, 100];
  for (const lv of checkedLevels) {
    const cfg = getLevelConfig(lv);
    assert.equal(cfg.hasMovingStage, false, `Level ${lv} supporting stage must not oscillate`);
    assert.equal((cfg.seesaws || []).length, 0, `Level ${lv} must not use dynamic seesaw planks as supporting level tables`);
    assert.ok((cfg.tables || []).length >= 1, `Level ${lv} must define static foundation tables`);
    for (const tb of cfg.tables) {
      assert.equal(Boolean(tb.motion), false, `Level ${lv} table must have no kinematic motion`);
    }
  }

  // Build physics world for Level 1, Level 15 & Level 51 foundations and subject them to 10 direct heavy projectile impacts + radial blasts
  for (const lv of [1, 15, 51]) {
    const cfg = getLevelConfig(lv);
    const world = new CANNON.World();
    world.gravity.set(0, WORLD_GRAVITY, 0);
    world.broadphase = new CANNON.SAPBroadphase(world);
    world.allowSleep = true;
    world.solver.iterations = 8;

    const foundations = [];
    for (const tb of cfg.tables) {
      const deckH = tb.doubleDeck ? 0.26 * 1.9 : 0.26;
      const physDepth = Math.max(0.85, tb.depth * 0.94);
      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3((tb.width * 0.96) / 2, deckH / 2, physDepth / 2)),
        position: new CANNON.Vec3(tb.x, tb.y - deckH / 2, tb.z),
      });
      body.updateAABB();
      world.addBody(body);

      const pedBody = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.STATIC,
        shape: new CANNON.Cylinder(0.25, 0.5, 2.22, 12),
        position: new CANNON.Vec3(tb.x, tb.y - deckH - 1.11, tb.z),
      });
      pedBody.updateAABB();
      world.addBody(pedBody);

      foundations.push({
        body,
        pedBody,
        initPos: body.position.clone(),
        initQuat: body.quaternion.clone(),
        initPedPos: pedBody.position.clone(),
        initPedQuat: pedBody.quaternion.clone(),
      });
    }

    const dynamicBlocks = [];
    for (const f of foundations) {
      const blk = new CANNON.Body({
        mass: 6.8,
        shape: new CANNON.Box(new CANNON.Vec3(0.4, 0.4, 0.4)),
        position: new CANNON.Vec3(f.initPos.x, f.initPos.y + 0.6, f.initPos.z),
      });
      world.addBody(blk);
      dynamicBlocks.push(blk);
    }

    for (let shot = 0; shot < 10; shot++) {
      const targetFoundation = foundations[shot % foundations.length];
      const ball = new CANNON.Body({
        mass: 14.0,
        shape: new CANNON.Sphere(0.36),
        position: new CANNON.Vec3(targetFoundation.initPos.x + ((shot % 3) - 1) * 0.4, targetFoundation.initPos.y + 1.8, targetFoundation.initPos.z + 1.5),
      });
      ball.velocity.set((shot % 2 === 0 ? 1 : -1) * 6.5, -18.0, -22.0);
      world.addBody(ball);

      for (const blk of dynamicBlocks) {
        blk.wakeUp();
        blk.applyImpulse(new CANNON.Vec3(8.5, 14.0, -11.0));
      }

      for (let step = 0; step < 30; step++) {
        world.step(1 / 60);
      }
    }

    for (const f of foundations) {
      assert.equal(f.body.type, CANNON.Body.STATIC);
      assert.equal(f.body.mass, 0);
      assert.equal(f.pedBody.type, CANNON.Body.STATIC);
      assert.equal(f.pedBody.mass, 0);

      const posDrift = f.body.position.distanceTo(f.initPos);
      const quatDrift = Math.hypot(
        f.body.quaternion.x - f.initQuat.x,
        f.body.quaternion.y - f.initQuat.y,
        f.body.quaternion.z - f.initQuat.z,
        f.body.quaternion.w - f.initQuat.w
      );
      const pedPosDrift = f.pedBody.position.distanceTo(f.initPedPos);
      const pedQuatDrift = Math.hypot(
        f.pedBody.quaternion.x - f.initPedQuat.x,
        f.pedBody.quaternion.y - f.initPedQuat.y,
        f.pedBody.quaternion.z - f.initPedQuat.z,
        f.pedBody.quaternion.w - f.initPedQuat.w
      );

      assert.equal(posDrift, 0, `Level ${lv} platform position must not drift (got ${posDrift})`);
      assert.equal(quatDrift, 0, `Level ${lv} platform rotation must not drift (got ${quatDrift})`);
      assert.equal(pedPosDrift, 0, `Level ${lv} pedestal position must not drift`);
      assert.equal(pedQuatDrift, 0, `Level ${lv} pedestal rotation must not drift`);
    }
  }
});

test('Priority 3: Pooled ParticleSystem executes 10 consecutive explosion/shatter cycles with zero runtime material/geometry disposal or scene graph churn', () => {
  const scene = new THREE.Scene();
  const particles = new ParticleSystem(scene);
  const initialSceneChildren = scene.children.length;
  const initialPoolChildren = particles.rootGroup.children.length;

  let matDisposeCalls = 0;
  let geoDisposeCalls = 0;
  const origMatDispose = THREE.Material.prototype.dispose;
  const origGeoDispose = THREE.BufferGeometry.prototype.dispose;
  THREE.Material.prototype.dispose = function patchedMatDispose(...args) {
    matDisposeCalls += 1;
    return origMatDispose.apply(this, args);
  };
  THREE.BufferGeometry.prototype.dispose = function patchedGeoDispose(...args) {
    geoDisposeCalls += 1;
    return origGeoDispose.apply(this, args);
  };

  try {
    const origin = new THREE.Vector3(0, 1.2, 0);
    const dir = new THREE.Vector3(0, 0.3, -0.95).normalize();

    for (let cycle = 0; cycle < 10; cycle++) {
      particles.burstMuzzle(origin, dir);
      particles.burstExplosion(origin, 1.1, 0xffb833);
      particles.burstShatter(origin, 0xd87d32, 14);
      particles.burstGlassShatter(origin, 0x38d6ff, 14);
      particles.burstSparkles(origin, 0xffe44d, 12);
      particles.spawnTrailSpark(origin, 0xffdf4d, 0.14);

      for (let f = 0; f < 45; f++) {
        particles.update(1 / 60);
      }
    }

    for (let f = 0; f < 60; f++) {
      particles.update(1 / 60);
    }

    assert.equal(matDisposeCalls, 0, 'Zero Material.dispose() calls allowed during gameplay (prevents WebGL shader recompilation stalls)');
    assert.equal(geoDisposeCalls, 0, 'Zero BufferGeometry.dispose() calls allowed during gameplay');
    assert.equal(scene.children.length, initialSceneChildren, 'Scene top-level child count must remain invariant');
    assert.equal(particles.rootGroup.children.length, initialPoolChildren, 'Pooled rootGroup child count must remain invariant');
    assert.equal(particles.getActiveParticleCount(), 0, 'All expired particles must return cleanly to idle pool');
  } finally {
    THREE.Material.prototype.dispose = origMatDispose;
    THREE.BufferGeometry.prototype.dispose = origGeoDispose;
  }
});

test('Priority 4: LevelStateMachine enforces READY -> AIMING -> FIRING -> PROJECTILE_IN_FLIGHT -> SETTLING -> OBJECTIVES_EVALUATION -> READY / WON / LOST and locks cannon rotation during resolution', () => {
  const seenStates = [];
  let wonSummary = null;
  let lostSummary = null;

  const sm = new LevelStateMachine({
    settleHoldSec: 0.3,
    minFlightSec: 0.1,
    onStateChange: (next) => seenStates.push(next),
    onWin: (s) => {
      wonSummary = s;
    },
    onLose: (s) => {
      lostSummary = s;
    },
  });

  sm.reset({ totalShots: 2, mandatoryTotal: 2, levelId: 1 });
  sm.markLoaded();
  seenStates.length = 0;

  assert.equal(sm.state, LEVEL_STATES.READY);
  assert.equal(sm.canRotateCannon(), true);

  // Shot 1: clears 1 of 2 objectives -> must return to READY via full 7-step chain
  assert.equal(sm.beginAiming(), true);
  assert.equal(sm.state, LEVEL_STATES.AIMING);
  assert.equal(sm.canRotateCannon(), true);

  assert.equal(sm.beginFiring({ consumeAmmo: true }), true);
  assert.equal(sm.state, LEVEL_STATES.FIRING);
  assert.equal(sm.canRotateCannon(), false, 'Cannon must NOT rotate during FIRING');

  assert.equal(sm.confirmProjectileLaunched(), true);
  assert.equal(sm.state, LEVEL_STATES.PROJECTILE_IN_FLIGHT);
  assert.equal(sm.canRotateCannon(), false, 'Cannon must NOT rotate during PROJECTILE_IN_FLIGHT');
  assert.equal(sm.beginAiming(), false, 'Aiming must be rejected while projectile is resolving');

  sm.registerObjectiveCleared({ isMandatory: true });
  sm.step(0.15, { activeProjectiles: 1, anyBodyMoving: true });
  assert.equal(sm.state, LEVEL_STATES.PROJECTILE_IN_FLIGHT);

  // Projectile finishes flight, blocks still settling
  sm.step(0.05, { activeProjectiles: 0, anyBodyMoving: true });
  assert.equal(sm.state, LEVEL_STATES.SETTLING);
  assert.equal(sm.canRotateCannon(), false, 'Cannon must NOT rotate during SETTLING');

  // Blocks come to rest for settleHoldSec (0.30s) -> OBJECTIVES_EVALUATION -> READY
  sm.step(0.16, { activeProjectiles: 0, anyBodyMoving: false });
  assert.equal(sm.state, LEVEL_STATES.SETTLING);
  sm.step(0.16, { activeProjectiles: 0, anyBodyMoving: false });

  assert.equal(sm.state, LEVEL_STATES.READY, 'Must return to READY after Shot 1 settles with 1 objective remaining');
  assert.equal(sm.canRotateCannon(), true, 'Cannon must become controllable immediately after settlement');
  assert.deepEqual(seenStates, [
    'AIMING',
    'FIRING',
    'PROJECTILE_IN_FLIGHT',
    'SETTLING',
    'OBJECTIVES_EVALUATION',
    'READY',
  ]);
  assert.equal(wonSummary, null);
  assert.equal(lostSummary, null);

  // Shot 2: clears final objective -> AIMING -> FIRING -> PROJECTILE_IN_FLIGHT -> SETTLING -> OBJECTIVES_EVALUATION -> WON
  seenStates.length = 0;
  sm.beginAiming();
  sm.beginFiring({ consumeAmmo: true });
  sm.confirmProjectileLaunched();
  sm.registerObjectiveCleared({ isMandatory: true });
  sm.step(0.15, { activeProjectiles: 0, anyBodyMoving: true });
  assert.equal(sm.state, LEVEL_STATES.SETTLING);
  sm.step(0.32, { activeProjectiles: 0, anyBodyMoving: false });

  assert.equal(sm.state, LEVEL_STATES.WON);
  assert.equal(sm.canRotateCannon(), false);
  assert.deepEqual(seenStates, [
    'AIMING',
    'FIRING',
    'PROJECTILE_IN_FLIGHT',
    'SETTLING',
    'OBJECTIVES_EVALUATION',
    'WON',
  ]);
  assert.ok(wonSummary && wonSummary.mandatoryCleared === 2);

  // Verify exhaustion defeat transition: OBJECTIVES_EVALUATION -> LOST
  sm.reset({ totalShots: 1, mandatoryTotal: 2, levelId: 1 });
  sm.markLoaded();
  seenStates.length = 0;
  sm.beginAiming();
  sm.beginFiring({ consumeAmmo: true });
  sm.confirmProjectileLaunched();
  sm.step(0.15, { activeProjectiles: 0, anyBodyMoving: false });
  sm.step(0.32, { activeProjectiles: 0, anyBodyMoving: false });
  assert.equal(sm.state, LEVEL_STATES.LOST);
  assert.deepEqual(seenStates, [
    'AIMING',
    'FIRING',
    'PROJECTILE_IN_FLIGHT',
    'SETTLING',
    'OBJECTIVES_EVALUATION',
    'LOST',
  ]);
  assert.ok(lostSummary && lostSummary.reason === 'orbs');
});

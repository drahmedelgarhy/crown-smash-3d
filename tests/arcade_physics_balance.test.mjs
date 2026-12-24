import test from 'node:test';
import assert from 'node:assert/strict';
import * as CANNON from 'cannon-es';

import { getArcadeLevel, MAX_ARCADE_LEVEL, TOTAL_ARCADE_LEVELS } from '../src/arcade/ArcadeLevels.js';
import {
  ARCADE_BASE_BALL_RADIUS,
  ARCADE_BALL_MASS,
  ARCADE_FIXED_DT,
  ARCADE_GRAVITY,
  ArcadeTargetRegistry,
  classifyArcadePieceRole,
  resolveArcadeBallLoadout,
  resolveSweptCollisionImpulse,
  segmentIntersectsObb,
  sweepSphereColliders,
  sweepSphereVsObb,
} from '../src/arcade/ArcadePhysics.js';
import { getBallSpec } from '../src/state/SeasonSystem.js';
import { CANNON_SKINS } from '../src/game/AssetFactory.js';

function quatFromEulerZ(angle) {
  const half = angle * 0.5;
  return { qx: 0, qy: 0, qz: Math.sin(half), qw: Math.cos(half) };
}

function makeObb({ id, kind = 'pillar', cx = 0, cy = 0, cz = 0, w = 0.22, h = 1.6, d = 0.22, rotZ = 0, prevCx = cx, prevCy = cy, prevCz = cz, vx = 0, vy = 0, vz = 0 }) {
  const q = quatFromEulerZ(rotZ);
  return {
    id,
    kind,
    cx,
    cy,
    cz,
    prevCx,
    prevCy,
    prevCz,
    hx: w * 0.5,
    hy: h * 0.5,
    hz: d * 0.5,
    vx,
    vy,
    vz,
    ...q,
  };
}

/**
 * Step a real cannon-es sphere projectile with the exact same swept-sphere CCD
 * integration scheme used by ArcadeEngine._stepPhysicsWithCCD.
 */
function simulateCcdShot({ startPos, vel, radius = ARCADE_BASE_BALL_RADIUS, mass = ARCADE_BALL_MASS, colliders = [], stepObstacle = null, ticks = 30, restitution = 0.3, friction = 0.25 }) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, ARCADE_GRAVITY, 0) });
  const ball = new CANNON.Body({
    mass,
    shape: new CANNON.Sphere(radius),
    position: new CANNON.Vec3(startPos.x, startPos.y, startPos.z),
    linearDamping: 0,
  });
  ball.velocity.set(vel.x, vel.y, vel.z);
  world.addBody(ball);

  let hitCount = 0;
  const hitIds = [];
  let minZ = startPos.z;
  let firstHit = null;

  for (let tick = 0; tick < ticks; tick++) {
    if (stepObstacle) stepObstacle(ARCADE_FIXED_DT, tick);

    const pos = { x: ball.position.x, y: ball.position.y, z: ball.position.z };
    const nextVel = { x: ball.velocity.x, y: ball.velocity.y + ARCADE_GRAVITY * ARCADE_FIXED_DT, z: ball.velocity.z };
    const p1 = { x: pos.x + nextVel.x * ARCADE_FIXED_DT, y: pos.y + nextVel.y * ARCADE_FIXED_DT, z: pos.z + nextVel.z * ARCADE_FIXED_DT };

    const hit = sweepSphereColliders(pos, p1, radius, colliders);
    world.step(ARCADE_FIXED_DT);
    if (hit) {
      hitCount += 1;
      hitIds.push(hit.obb.id);
      if (!firstHit) firstHit = hit;
      const imp = resolveSweptCollisionImpulse({
        ballVel: nextVel,
        ballRadius: radius,
        ballMass: mass,
        hit,
        targetVel: { x: hit.obb.vx || 0, y: hit.obb.vy || 0, z: hit.obb.vz || 0 },
        restitution,
        friction,
      });
      ball.position.set(imp.nextPos.x, imp.nextPos.y, imp.nextPos.z);
      ball.velocity.set(imp.nextVel.x, imp.nextVel.y, imp.nextVel.z);
      ball.angularVelocity.set(imp.nextAngVel.x, imp.nextAngVel.y, imp.nextAngVel.z);
    }
    if (ball.position.z < minZ) minZ = ball.position.z;
  }

  return { hitCount, hitIds, minZ, firstHit, finalPos: { x: ball.position.x, y: ball.position.y, z: ball.position.z }, finalVel: { x: ball.velocity.x, y: ball.velocity.y, z: ball.velocity.z } };
}

test('CCD Matrix 1: Zero projectile tunneling across all 10 obstacle geometries and min/normal/max/star speeds', () => {
  const speeds = [16.0, 28.5, 34.5, 35.0];
  const geometries = [
    { name: 'thin vertical pillar (0.22x0.22)', obb: makeObb({ id: 'pillar', w: 0.22, h: 1.8, d: 0.22 }), frontZ: 0.11 },
    { name: 'thick stone column (0.40x2.15x0.60)', obb: makeObb({ id: 'stone', w: 0.40, h: 2.15, d: 0.60 }), frontZ: 0.30 },
    { name: 'thin wooden barrier (0.12m)', obb: makeObb({ id: 'wood_barrier', w: 1.6, h: 1.2, d: 0.12 }), frontZ: 0.06 },
    { name: 'marble stepped fulcrum mid-tier', obb: makeObb({ id: 'fulcrum_mid', w: 0.52, h: 0.20, d: 0.58 }), frontZ: 0.29 },
    { name: 'glass obstacle slab (0.10m)', obb: makeObb({ id: 'glass_slab', w: 0.9, h: 1.1, d: 0.10 }), frontZ: 0.05 },
    { name: 'metal bronze shield static (0.15m)', obb: makeObb({ id: 'shield_static', kind: 'shield', w: 1.1, h: 0.85, d: 0.15 }), frontZ: 0.075 },
    { name: 'moving platform deck+hull', obb: makeObb({ id: 'raft_hull', kind: 'pillar', w: 2.5, h: 0.32, d: 1.2 }), frontZ: 0.60 },
  ];

  // 1-7: Static/solid barrier direct and slightly angled hits across all 4 gameplay speeds (20 offsets each)
  for (const g of geometries) {
    for (const speed of speeds) {
      let tunneled = 0;
      for (let i = 0; i < 20; i++) {
        const startZ = 1.6 + i * 0.029; // phase-sweep across sub-step fractional alignments
        const res = simulateCcdShot({
          startPos: { x: 0, y: 0, z: startZ },
          vel: { x: i % 2 === 0 ? 0 : 0.4, y: 0.1, z: -speed },
          colliders: [g.obb],
          ticks: 24,
        });
        if (res.hitCount === 0 || res.minZ < g.frontZ - 0.02) {
          tunneled += 1;
        }
      }
      assert.equal(tunneled, 0, `Tunneling detected on ${g.name} @ ${speed} m/s (${tunneled}/20)`);
    }
  }

  // 8: Moving bronze shield (0.15m thick) patrolling laterally at 2.0 m/s across 34.5 & 35.0 m/s (previously 20/20 tunneled!)
  for (const speed of [28.5, 34.5, 35.0]) {
    let tunneled = 0;
    for (let i = 0; i < 20; i++) {
      const shield = makeObb({ id: 'moving_shield', kind: 'shield', cx: -0.35, cy: 0, cz: 0, w: 0.90, h: 0.90, d: 0.15, vx: 2.0 });
      const res = simulateCcdShot({
        startPos: { x: 0, y: 0, z: 1.8 + i * 0.027 },
        vel: { x: 0, y: 0.05, z: -speed },
        colliders: [shield],
        stepObstacle: (dt) => {
          shield.prevCx = shield.cx;
          shield.cx += shield.vx * dt;
        },
        ticks: 20,
      });
      if (res.hitCount === 0 || res.minZ < 0.05) {
        tunneled += 1;
      }
    }
    assert.equal(tunneled, 0, `Moving shield tunneled @ ${speed} m/s (${tunneled}/20)`);
  }

  // 9: Narrow gap (0.50m clear gap vs 0.145m radius / 0.29m diameter ball) — clean pass with zero phantom corner hit!
  const leftPillar = makeObb({ id: 'gap_left', cx: -0.55, cy: 0, cz: 0, w: 0.60, h: 2.0, d: 0.40 }); // inner face at -0.25
  const rightPillar = makeObb({ id: 'gap_right', cx: 0.55, cy: 0, cz: 0, w: 0.60, h: 2.0, d: 0.40 }); // inner face at +0.25
  const gapPass = simulateCcdShot({
    startPos: { x: 0, y: 0, z: 2.2 },
    vel: { x: 0, y: 0, z: -34.5 },
    radius: ARCADE_BASE_BALL_RADIUS,
    colliders: [leftPillar, rightPillar],
    ticks: 16,
  });
  assert.equal(gapPass.hitCount, 0, 'Ball must pass cleanly through 0.50m gap with zero phantom corner collision');
  assert.ok(gapPass.minZ < -1.0, 'Ball must travel straight through the narrow gap');

  // 10: Angled rotated beam (rotZ = 0.45 rad) — verify normal follows rotated surface, not AABB
  const angledBeam = makeObb({ id: 'angled_beam', cx: 0, cy: 0, cz: 0, w: 2.2, h: 0.24, d: 0.40, rotZ: 0.45 });
  const angledHit = sweepSphereVsObb({ x: -0.2, y: 1.0, z: 0 }, { x: -0.2, y: -1.0, z: 0 }, ARCADE_BASE_BALL_RADIUS, angledBeam);
  assert.ok(angledHit && angledHit.hit, 'Must hit angled rotated beam');
  const expectedNx = -Math.sin(0.45);
  const expectedNy = Math.cos(0.45);
  assert.ok(Math.abs(angledHit.normal.x - expectedNx) < 0.04, `Angled normal.x ${angledHit.normal.x} should match ${expectedNx}`);
  assert.ok(Math.abs(angledHit.normal.y - expectedNy) < 0.04, `Angled normal.y ${angledHit.normal.y} should match ${expectedNy}`);
});

test('CCD Matrix 2: Consecutive projectiles & ball variants (royal_blue, solar_gold, star, mega) collide cleanly', () => {
  const shield = makeObb({ id: 'gate', kind: 'shield', cx: 0, cy: 0, cz: 0, w: 1.2, h: 1.2, d: 0.16 });
  const variants = [
    { name: 'royal_blue', radius: resolveArcadeBallLoadout({ ballSpec: getBallSpec('royal_blue'), cannonSpec: CANNON_SKINS[0] }).radius, mass: 2.65, speed: 28.5 },
    { name: 'solar_gold', radius: resolveArcadeBallLoadout({ ballSpec: getBallSpec('solar_gold'), cannonSpec: CANNON_SKINS[0] }).radius, mass: 3.1, speed: 34.5 },
    { name: 'star', radius: 0.162, mass: 4.0, speed: 35.0 },
    { name: 'mega', radius: 0.265, mass: 7.8, speed: 28.0 },
  ];

  for (const v of variants) {
    const res = simulateCcdShot({
      startPos: { x: 0, y: 0, z: 2.0 },
      vel: { x: 0, y: 0, z: -v.speed },
      radius: v.radius,
      mass: v.mass,
      colliders: [shield],
      ticks: 16,
    });
    assert.ok(res.hitCount >= 1, `${v.name} must impact 0.16m shield`);
    assert.ok(res.finalVel.z > 0, `${v.name} must rebound backward (+Z) off solid shield`);
    assert.ok(res.minZ >= 0.08, `${v.name} must not cross shield centerline`);
  }

  // Consecutive shots fired 180ms (11 ticks) apart both hit and rebound cleanly
  const firstShot = simulateCcdShot({ startPos: { x: -0.25, y: 0, z: 2.2 }, vel: { x: 0, y: 0, z: -34.5 }, colliders: [shield], ticks: 20 });
  const secondShot = simulateCcdShot({ startPos: { x: 0.25, y: 0, z: 2.2 }, vel: { x: 0, y: 0, z: -34.5 }, colliders: [shield], ticks: 20 });
  assert.ok(firstShot.hitCount >= 1 && firstShot.finalVel.z > 0);
  assert.ok(secondShot.hitCount >= 1 && secondShot.finalVel.z > 0);
});

test('Target Registry & Completion Guard: unique IDs, non-target exclusion, duplicate protection, pending-event gate & blast occlusion', () => {
  assert.equal(classifyArcadePieceRole({ kind: 'tntBarrel' }).isTarget, false);
  assert.equal(classifyArcadePieceRole({ kind: 'tntBarrel' }).role, 'hazard');
  assert.equal(classifyArcadePieceRole({ kind: 'anchorPillar', isStatic: true }).isTarget, false);
  assert.equal(classifyArcadePieceRole({ kind: 'table', isStatic: true }).role, 'obstacle');
  assert.equal(classifyArcadePieceRole({ kind: 'decorative' }).role, 'decorative');
  assert.equal(classifyArcadePieceRole({ kind: 'jarTall' }).isTarget, true);
  assert.equal(classifyArcadePieceRole({ kind: 'goldTarget' }).isTarget, true);

  const reg = new ArcadeTargetRegistry(99, 'run_1');
  reg.register({ id: 't1', kind: 'jarTall' });
  reg.register({ id: 't2', kind: 'woodBox' });
  reg.register({ id: 't3', kind: 'goldTarget' });
  reg.register({ id: 'hz1', kind: 'tntBarrel' });
  reg.register({ id: 'obs1', kind: 'table', isStatic: true });
  reg.register({ id: 'dec1', kind: 'decorative' });

  // Duplicate ID must throw
  assert.throws(() => reg.register({ id: 't1', kind: 'can' }), /Duplicate Arcade entity id/);

  assert.equal(reg.totalTargets, 3);
  assert.equal(reg.remainingCount, 3);

  // Destroying TNT, obstacle, or decoration NEVER decrements target count
  assert.equal(reg.markDestroyed('hz1', 'tnt_blast').counted, false);
  assert.equal(reg.markDestroyed('obs1', 'impact').counted, false);
  assert.equal(reg.markDestroyed('dec1', 'impact').counted, false);
  assert.equal(reg.remainingCount, 3);
  assert.equal(reg.canTriggerVictory(), false);

  // First target destroyed + duplicate callback ignored
  assert.equal(reg.markDestroyed('t1', 'ball_glass').counted, true);
  assert.equal(reg.remainingCount, 2);
  const dup = reg.markDestroyed('t1', 'out_of_bounds');
  assert.equal(dup.counted, false);
  assert.equal(dup.alreadyDestroyed, true);
  assert.equal(reg.remainingCount, 2);
  assert.equal(reg.canTriggerVictory(), false);

  // Legitimate remaining clears
  reg.markDestroyed('t2', 'ball_break');
  reg.markDestroyed('t3', 'ball_gold');
  assert.equal(reg.remainingCount, 0);

  // Pending events / chain blasts MUST block premature victory
  assert.equal(reg.canTriggerVictory({ pendingEventsCount: 1 }), false);
  assert.equal(reg.canTriggerVictory({ pendingChainBlasts: 1 }), false);
  assert.equal(reg.canTriggerVictory({ pendingEventsCount: 0, pendingChainBlasts: 0 }), true);

  // Atomic one-shot victory latch prevents duplicate transitions & defeat conflict
  assert.equal(reg.claimVictory(), true);
  assert.equal(reg.claimVictory(), false);
  assert.equal(reg.claimDefeat(), false);

  // Line-of-sight TNT blast occlusion test
  const shelf = makeObb({ id: 'shelf', cx: 0, cy: 1.0, cz: 0, w: 3.0, h: 0.14, d: 1.0 });
  const pillar = makeObb({ id: 'pillar', cx: 0, cy: 0.5, cz: 0, w: 0.36, h: 2.0, d: 0.60 });
  assert.equal(segmentIntersectsObb({ x: -0.8, y: 0.3, z: 0 }, { x: 0.8, y: 0.3, z: 0 }, pillar, -0.02), true, 'Solid pillar must occlude horizontal TNT blast');
  assert.equal(segmentIntersectsObb({ x: 0, y: 0.3, z: 0 }, { x: 0, y: 1.6, z: 0 }, shelf, -0.02), true, 'Solid shelf must occlude vertical TNT blast');
  assert.equal(segmentIntersectsObb({ x: -0.6, y: 1.35, z: 0 }, { x: 0.6, y: 1.35, z: 0 }, shelf, -0.02), false, 'Two crates on the same shelf deck must remain unoccluded');
});

/**
 * Simulate the exact blast-occlusion & 1-HP core damage rules from ArcadeEngine._triggerExplosion
 * to prove that NO calibrated level suffers a single-TNT full wipeout.
 */
function simulateTntFirstShotSurvivals(cfg) {
  const tnts = cfg.pieces.filter((p) => p.kind === 'tntBarrel');
  if (tnts.length === 0) return { tntCount: 0, maxR: 0, worstBlastKills: 0, totalTargets: cfg.targetCount };

  const obs = [];
  for (const t of cfg.tables) {
    obs.push(makeObb({ id: `t_${obs.length}`, cx: t.x, cy: t.y - 0.11, cz: t.z || 0, w: t.w, h: 0.22, d: t.d }));
    for (const s of t.shelves || []) {
      obs.push(makeObb({ id: `s_${obs.length}`, cx: s.x, cy: s.y - 0.07, cz: s.z || 0, w: s.w, h: 0.14, d: s.d }));
    }
  }
  for (const a of cfg.anchors || []) {
    if (a.kind !== 'fulcrum') {
      obs.push(makeObb({ id: `a_${obs.length}`, cx: a.x, cy: a.y, cz: a.z || 0, w: a.w, h: a.h, d: a.d || 0.6 }));
    }
  }

  let worstBlastKills = 0;
  let maxR = 0;
  for (const startTnt of tnts) {
    maxR = Math.max(maxR, startTnt.blastRadius || 1.24);
    const detonated = new Set([startTnt.id]);
    const queue = [startTnt];
    const killedTargets = new Set();

    while (queue.length > 0) {
      const cur = queue.shift();
      const rad = cur.blastRadius || 1.24;
      const chainR = rad * 1.08;
      for (const p of cfg.pieces) {
        if (detonated.has(p.id) || killedTargets.has(p.id)) continue;
        const dist = Math.hypot(p.x - cur.x, p.y - cur.y, (p.z || 0) - (cur.z || 0));
        if (dist > Math.max(rad, chainR)) continue;
        const blocked = obs.some((o) => segmentIntersectsObb(cur, p, o, -0.02));
        if (blocked) continue;
        if (p.kind === 'tntBarrel' && dist <= chainR) {
          detonated.add(p.id);
          queue.push(p);
          continue;
        }
        if (!p.isTarget || dist > rad) continue;
        const isGlass = p.kind === 'jamJar' || p.kind === 'jarTall' || p.kind === 'jarWide' || p.kind === 'jarRound';
        const isCore = dist <= rad * 0.58;
        const hp = p.hp || (isGlass ? 1 : p.kind === 'woodBox' || p.kind === 'woodBeam' || p.kind === 'goldTarget' ? 2 : p.kind === 'waveBlock' ? 3 : 1);
        if ((isGlass && dist <= rad * 0.80) || (isCore && hp <= 1)) {
          killedTargets.add(p.id);
        }
      }
    }
    if (killedTargets.size > worstBlastKills) worstBlastKills = killedTargets.size;
  }

  return { tntCount: tnts.length, maxR, worstBlastKills, totalTargets: cfg.targetCount };
}

test('Full Level Audit & Balance Repair: 24 handcrafted + procedural samples have unique IDs, valid counts, zero 1-shot blast wipeouts & resting stability', () => {
  const sampleIds = [
    ...Array.from({ length: TOTAL_ARCADE_LEVELS }, (_, i) => i + 1),
    25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36,
    50, 100, 168, 500, 1000, MAX_ARCADE_LEVEL,
  ];
  const auditRows = [];

  for (const lv of sampleIds) {
    const cfg = getArcadeLevel(lv);
    const reg = new ArcadeTargetRegistry(lv, `audit_${lv}`);
    const seenIds = new Set();

    for (const p of cfg.pieces) {
      assert.ok(p.id, `Missing id on Lv ${lv} piece ${p.kind}`);
      assert.equal(seenIds.has(p.id), false, `Duplicate piece id '${p.id}' on Lv ${lv}`);
      seenIds.add(p.id);
      reg.register(p);
    }
    for (const a of cfg.anchors || []) {
      assert.ok(a.id, `Missing id on Lv ${lv} anchor`);
      assert.equal(seenIds.has(a.id), false, `Duplicate anchor id '${a.id}' on Lv ${lv}`);
      seenIds.add(a.id);
      reg.register({ ...a, isStatic: true });
    }
    for (const s of cfg.shields || []) {
      assert.ok(s.id, `Missing id on Lv ${lv} shield`);
      assert.equal(seenIds.has(s.id), false, `Duplicate shield id '${s.id}' on Lv ${lv}`);
      seenIds.add(s.id);
      reg.register({ ...s, kind: 'shield', isStatic: true });
    }

    assert.equal(cfg.targetCount, reg.totalTargets, `targetCount mismatch on Lv ${lv}`);
    assert.ok(reg.totalTargets > 0, `Lv ${lv} must have >= 1 valid target`);

    const blast = simulateTntFirstShotSurvivals(cfg);
    if (blast.tntCount > 0) {
      assert.ok(
        blast.worstBlastKills < blast.totalTargets,
        `1-shot TNT wipeout STILL possible on Lv ${lv} (${cfg.archetype}): ${blast.worstBlastKills}/${blast.totalTargets} killed (maxR=${blast.maxR})`
      );
      if (lv >= 14) {
        assert.ok(blast.maxR <= 1.40, `Oversized TNT radius ${blast.maxR} on Lv ${lv} (${cfg.archetype})`);
      }
    }

    // Real cannon-es 180-tick (3.0s) resting stability on all handcrafted + key procedural levels
    if (lv <= 24 || [30, 50, 100, 168].includes(lv)) {
      const world = new CANNON.World({ gravity: new CANNON.Vec3(0, ARCADE_GRAVITY, 0) });
      world.allowSleep = true;
      world.solver.iterations = 14;
      const mat = new CANNON.Material('std');
      world.addContactMaterial(new CANNON.ContactMaterial(mat, mat, { friction: 0.65, restitution: 0.04 }));
      for (const t of cfg.tables) {
        world.addBody(new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Box(new CANNON.Vec3(t.w / 2, 0.11, t.d / 2)), position: new CANNON.Vec3(t.x, t.y - 0.11, t.z || 0) }));
        for (const s of t.shelves || []) {
          world.addBody(new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Box(new CANNON.Vec3(s.w / 2, 0.07, s.d / 2)), position: new CANNON.Vec3(s.x, s.y - 0.07, s.z || 0) }));
        }
      }
      for (const a of cfg.anchors || []) {
        const aw = a.kind === 'fulcrum' ? (a.topW || 0.38) : a.w;
        world.addBody(new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Box(new CANNON.Vec3(aw / 2, a.h / 2, (a.d || 0.6) / 2)), position: new CANNON.Vec3(a.x, a.y, a.z || 0) }));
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
      for (let tick = 0; tick < 180; tick++) world.step(ARCADE_FIXED_DT);
      for (const { p, b } of bodies) {
        const drop = p.y - b.position.y;
        assert.ok(b.position.y > -0.45 && drop < 0.20, `Self-collapse on Lv ${lv} (${cfg.archetype}) piece ${p.id} (${p.kind}): dropped ${drop.toFixed(3)}m`);
      }
    }

    if (lv <= 24 || [30, 50, 100, 168].includes(lv)) {
      const movingCount = cfg.tables.filter((t) => t.move && t.move.amp).length + (cfg.shields || []).length;
      auditRows.push({
        lv,
        arch: cfg.archetype || 'handcrafted',
        diff: cfg.difficulty,
        targets: cfg.targetCount,
        hazards: cfg.hazardCount,
        obstacles: cfg.obstacleCount,
        moving: movingCount,
        tnt: `${blast.tntCount} (maxR=${blast.maxR.toFixed(2)}, blastKills=${blast.worstBlastKills}/${cfg.targetCount})`,
        balls: cfg.balls,
      });
    }
  }

  console.log('\n=== EGYSMASH ARCADE LEVEL AUDIT TABLE ===');
  for (const r of auditRows) {
    console.log(`Lv ${String(r.lv).padStart(3)} | ${r.arch.padEnd(16)} | ${r.diff.padEnd(10)} | T=${String(r.targets).padStart(2)} H=${r.hazards} O=${r.obstacles} M=${r.moving} B=${String(r.balls).padStart(2)} | TNT=${r.tnt}`);
  }
});

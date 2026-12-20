import * as CANNON from 'cannon-es';
import {
  WORLD_GRAVITY,
  CLEAR_FALL_Y,
  MATERIAL_PROFILES,
  resolvePieceMaterial,
  computeLaunchSpeed,
  solveBallisticVelocity,
} from './PhysicsMaterials.js';

const CANNON_ORIGIN = { x: 0, y: -0.35, z: 4.72 };
const GROUP_SOLID = 1;
const GROUP_PROJECTILE = 2;

const BRITTLE_KINDS = new Set([
  'glassBottle',
  'potionBottle',
  'purpleCrystal',
  'glassBlock',
  'iceBlock',
  'sapphireGlass',
  'emeraldCrystal',
  'amethystBlock',
  'amberGlass',
]);

const CRYSTAL_KINDS = new Set(['purpleCrystal', 'emeraldCrystal', 'amethystBlock']);

function buildPieceShape(p) {
  if (p.kind === 'scarabTarget' || p.kind === 'pinkSphere') {
    return new CANNON.Sphere(p.radius || 0.36);
  }
  if (
    p.kind === 'sacredCat' ||
    p.kind === 'canister' ||
    p.kind === 'royalDrum' ||
    p.kind === 'glassBottle' ||
    p.kind === 'potionBottle' ||
    p.kind === 'pillar' ||
    p.kind === 'crystalPrism' ||
    p.kind === 'purpleCrystal' ||
    p.kind === 'emeraldCrystal' ||
    p.kind === 'tnt' ||
    p.kind === 'explosiveBarrel' ||
    p.kind === 'explosiveContainer' ||
    p.kind === 'rubberBumper' ||
    p.kind === 'spiralRubber' ||
    p.kind === 'woodLog'
  ) {
    const r = p.radius || 0.34;
    const h = p.height || 0.86;
    return new CANNON.Cylinder(r * 0.86, r * 0.92, h, 12);
  }
  if (p.kind === 'giftBox') {
    const hs = (p.size || 0.72) / 2;
    return new CANNON.Box(new CANNON.Vec3(hs, hs, hs));
  }
  const w = p.w || 0.72;
  const h = p.h || 0.68;
  const d = p.d || 0.72;
  return new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2));
}

function isMandatoryPiece(p, mode) {
  if (typeof p.isMandatory === 'boolean') return p.isMandatory;
  if (mode === 'objectives') {
    return (
      p.kind === 'goldTarget' ||
      p.kind === 'goldBlock' ||
      p.kind === 'goldenRelic' ||
      p.kind === 'specialObjective' ||
      p.kind === 'treasureChest' ||
      p.kind === 'scarabTarget'
    );
  }
  if (mode === 'hunt') return p.kind === 'scarabTarget';
  if (mode === 'protect') return p.kind !== 'sacredCat';
  return true;
}

/**
 * Headless deterministic physics validator for any EGYSMASH level config.
 * Verifies:
 *  1. Strictly STATIC platform foundations (mass === 0)
 *  2. 1.5s gravity resting stability (zero accidental self-collapse)
 *  3. Exact physics solvability of `cfg.intendedSolution` within `cfg.balls`
 */
export function validateLevelConfig(cfg, { settleSteps = 90, shotSettleSteps = 135 } = {}) {
  const errors = [];
  if (!cfg || !cfg.id) {
    return { valid: false, errors: ['Missing level config or id'] };
  }

  const world = new CANNON.World();
  world.gravity.set(0, WORLD_GRAVITY, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;
  world.solver.iterations = 8;
  world.solver.tolerance = 0.002;

  const matTable = new CANNON.Material('table');
  const matBall = new CANNON.Material('ball');
  const matWall = new CANNON.Material('wall');
  const mats = {};
  const pieceMatIds = ['wood', 'stone', 'gold', 'glass', 'crystal', 'reinforced', 'explosive', 'rubber'];
  for (const id of pieceMatIds) {
    mats[id] = new CANNON.Material(id);
  }

  for (let i = 0; i < pieceMatIds.length; i++) {
    const idA = pieceMatIds[i];
    const profA = MATERIAL_PROFILES[idA];
    world.addContactMaterial(
      new CANNON.ContactMaterial(mats[idA], matTable, {
        friction: Math.min(0.85, profA.friction + 0.08),
        restitution: profA.restitution * 0.6,
      })
    );
    world.addContactMaterial(
      new CANNON.ContactMaterial(matBall, mats[idA], {
        friction: profA.friction * 0.45,
        restitution: Math.min(0.45, profA.restitution + 0.16),
      })
    );
    for (let j = i; j < pieceMatIds.length; j++) {
      const idB = pieceMatIds[j];
      const profB = MATERIAL_PROFILES[idB];
      world.addContactMaterial(
        new CANNON.ContactMaterial(mats[idA], mats[idB], {
          friction: Math.sqrt(profA.friction * profB.friction),
          restitution: Math.max(profA.restitution, profB.restitution) * 0.65,
        })
      );
    }
  }

  let allFoundationsStatic = true;
  for (const tb of cfg.tables || []) {
    const isCol = tb.tableTheme === 'colonnade';
    const isRound = tb.tableShape === 'round';
    const thickness = isRound ? 0.28 : isCol ? 0.34 : 0.26;
    const deckH = tb.doubleDeck ? thickness * 1.9 : thickness;
    const physDepth = Math.max(0.85, tb.depth * 0.94);
    const deckShape = isRound
      ? new CANNON.Cylinder(tb.width * 0.49, tb.width * 0.49, deckH, 20)
      : new CANNON.Box(new CANNON.Vec3((tb.width * 0.96) / 2, deckH / 2, physDepth / 2));
    const body = new CANNON.Body({
      mass: 0,
      type: CANNON.Body.STATIC,
      material: matTable,
      collisionFilterGroup: GROUP_SOLID,
      collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
      shape: deckShape,
      position: new CANNON.Vec3(tb.x, tb.y - deckH / 2, tb.z),
    });
    if (body.type !== CANNON.Body.STATIC || body.mass !== 0) allFoundationsStatic = false;
    body.userData = { type: 'table', isFoundation: true };
    world.addBody(body);
  }

  for (const sw of cfg.staticWalls || []) {
    const body = new CANNON.Body({
      mass: 0,
      type: CANNON.Body.STATIC,
      material: matWall,
      collisionFilterGroup: GROUP_SOLID,
      collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
      shape: new CANNON.Box(new CANNON.Vec3(sw.w / 2, sw.h / 2, Math.max(sw.d, 0.46) / 2)),
      position: new CANNON.Vec3(sw.x, sw.y, sw.z),
    });
    body.userData = { type: 'wall', isFoundation: true };
    world.addBody(body);
  }

  const targets = [];
  const bossWeakpoints = [];
  const removals = new Set();
  let sacredCat = null;
  let mandatoryTotal = 0;
  let mandatoryCleared = 0;

  function markCleared(t) {
    if (t.cleared) return;
    t.cleared = true;
    if (t.isMandatory) mandatoryCleared += 1;
  }

  function removeTarget(t) {
    if (t.removed) return;
    t.removed = true;
    t.body.collisionResponse = false;
    removals.add(t.body);
    markCleared(t);
  }

  function wakeNearby(pos, radius) {
    const r2 = radius * radius;
    for (const t of targets) {
      if (t.removed) continue;
      const dx = t.body.position.x - pos.x;
      const dy = t.body.position.y - pos.y;
      const dz = t.body.position.z - pos.z;
      if (dx * dx + dy * dy + dz * dz <= r2) {
        t.body.wakeUp();
      }
    }
  }

  function damageBlock(t, dmg) {
    if (t.removed || t.cleared) return;
    t.hp -= dmg;
    if (t.hp <= 0) {
      removeTarget(t);
      wakeNearby(t.body.position, 2.2);
    }
  }

  function detonate(t) {
    if (t.removed) return;
    const origin = { x: t.body.position.x, y: t.body.position.y, z: t.body.position.z };
    removeTarget(t);
    const prof = MATERIAL_PROFILES.explosive;
    applyBlast(origin, t.blastRadius || prof.blastRadius, t.blastImpulse || prof.blastImpulse);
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
      if ((t.kind === 'giftBox' || t.kind === 'treasureChest') && dist < radius * 0.92) {
        removeTarget(t);
        continue;
      }
      if (BRITTLE_KINDS.has(t.kind) && dist < radius * 0.9) {
        removeTarget(t);
        wakeNearby(t.body.position, 1.9);
        continue;
      }
      if (t.kind === 'scarabTarget' && dist < radius * 0.85) {
        removeTarget(t);
        continue;
      }
      if (t.kind === 'crystalPrism' && dist < radius * 0.82) {
        const pOrigin = { x: t.body.position.x, y: t.body.position.y, z: t.body.position.z };
        removeTarget(t);
        applyBlast(pOrigin, 2.1, 15.5);
        continue;
      }
      if ((t.materialId === 'wood' || t.materialId === 'stone' || t.materialId === 'reinforced') && t.hp < 50) {
        const dmgRatio = t.materialId === 'wood' ? 0.86 : t.materialId === 'reinforced' ? 0.68 : 0.72;
        if (dist < radius * dmgRatio) {
          damageBlock(t, t.materialId === 'wood' || t.materialId === 'reinforced' ? 2 : 1);
          if (t.removed) continue;
        }
      }

      let nx = dist > 0.01 ? dx / dist : 0;
      let ny = dist > 0.01 ? dy / dist : 1;
      let nz = dist > 0.01 ? dz / dist : 0;
      ny = Math.max(0.35, ny + 0.42);
      if (Math.abs(nx) < 0.15 && Math.abs(nz) < 0.15) nz -= 0.35;
      const len = Math.hypot(nx, ny, nz) || 1;
      const mag = forceMag * (0.45 + 0.75 * falloff);
      t.body.applyImpulse(new CANNON.Vec3((nx / len) * mag, (ny / len) * mag, (nz / len) * mag));
    }
  }

  if (cfg.mode === 'boss' && cfg.boss) {
    for (const wp of cfg.boss.weakpoints || []) {
      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.STATIC,
        material: mats.stone,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Sphere(0.5),
        position: new CANNON.Vec3(wp.x, wp.y, wp.z),
      });
      const entry = { body, hp: wp.hp || 1, destroyed: false };
      body.userData = { type: 'bossWeakpoint', entry };
      world.addBody(body);
      bossWeakpoints.push(entry);
    }
    mandatoryTotal = bossWeakpoints.length;
  } else {
    for (const p of cfg.pieces || []) {
      const prof = resolvePieceMaterial(p);
      let mass = p.mass || prof.mass;
      if (p.kind === 'woodBeam' || p.kind === 'woodBlock') {
        mass = Math.max(1.1, (p.w || 0.7) * (p.h || 0.7) * (p.d || 0.7) * 3.8);
      } else if (p.kind === 'pharaohStone' || p.kind === 'crownBlock') {
        mass = p.mass || Math.max(3.2, (p.w || 0.7) * (p.h || 0.7) * (p.d || 0.7) * 8.5);
      } else if (p.kind === 'templeStone' || p.kind === 'egyptianStone') {
        mass = p.mass || Math.max(2.8, (p.w || 0.72) * (p.h || 0.68) * (p.d || 0.72) * 7.8);
      } else if (p.kind === 'reinforcedBlock') {
        mass = p.mass || Math.max(4.8, (p.w || 0.78) * (p.h || 0.72) * (p.d || 0.74) * 12.2);
      } else if (p.kind === 'pillar') {
        mass = p.mass || 5.6;
      }
      const hp = p.kind === 'pillar' ? 99 : p.hp !== undefined ? p.hp : prof.hp;
      const isMandatory = isMandatoryPiece(p, cfg.mode);
      if (isMandatory) mandatoryTotal += 1;

      const body = new CANNON.Body({
        mass,
        material: mats[prof.id] || mats.wood,
        shape: buildPieceShape(p),
        position: new CANNON.Vec3(p.x, p.y, p.z),
        linearDamping: prof.linearDamping,
        angularDamping: prof.angularDamping,
        sleepSpeedLimit: 0.22,
        sleepTimeLimit: 0.35,
      });
      body.collisionFilterGroup = GROUP_SOLID;
      body.collisionFilterMask = GROUP_SOLID | GROUP_PROJECTILE;
      const t = {
        kind: p.kind,
        materialId: prof.id,
        matProfile: prof,
        hp,
        blastRadius: p.blastRadius || null,
        blastImpulse: p.blastImpulse || null,
        isMandatory,
        body,
        cleared: false,
        removed: false,
      };
      body.userData = { type: 'target', target: t };
      if (p.kind === 'sacredCat') sacredCat = t;

      body.addEventListener('collide', (ev) => {
        if (t.removed) return;
        const od = ev.body.userData;
        const isProj = Boolean(od && od.type === 'projectile');
        const relVel = Math.abs(ev.contact.getImpactVelocityAlongNormal());
        if ((t.kind === 'giftBox' || t.kind === 'treasureChest') && ((isProj && relVel >= 3.5) || relVel > 5.0)) {
          removeTarget(t);
        } else if (t.materialId === 'explosive' && ((isProj && relVel >= 3.8) || relVel >= prof.detonateSpeed + 1.4)) {
          detonate(t);
        } else if (t.kind === 'scarabTarget' && ((isProj && relVel >= 3.2) || relVel > 5.2)) {
          removeTarget(t);
        } else if (BRITTLE_KINDS.has(t.kind) && ((isProj && relVel >= 3.5) || relVel >= prof.fractureSpeed + 1.2)) {
          removeTarget(t);
          wakeNearby(t.body.position, 1.9);
        } else if (t.kind === 'crystalPrism' && ((isProj && relVel >= 4.0) || relVel > 6.8)) {
          const orig = { x: t.body.position.x, y: t.body.position.y, z: t.body.position.z };
          removeTarget(t);
          applyBlast(orig, 2.1, 15.5);
        } else if (
          (t.materialId === 'stone' ||
            t.materialId === 'reinforced' ||
            t.kind === 'goldenCrate' ||
            t.kind === 'woodBeam' ||
            t.kind === 'woodBlock' ||
            t.kind === 'lintel') &&
          t.hp < 50
        ) {
          const minV =
            t.materialId === 'reinforced'
              ? MATERIAL_PROFILES.reinforced.fractureSpeed
              : t.materialId === 'stone'
              ? prof.fractureSpeed
              : MATERIAL_PROFILES.wood.fractureSpeed;
          const heavy = isProj && (od.mode === 'heavy' || od.mode === 'mega');
          if (heavy || relVel >= minV) {
            damageBlock(t, heavy ? 2 : 1);
          }
        }
      });

      world.addBody(body);
      if (p.sleepAtStart) body.sleep();
      targets.push(t);
    }
  }

  function flushRemovals() {
    for (const b of removals) world.removeBody(b);
    removals.clear();
  }

  const projectiles = [];
  const ccdRes = new CANNON.RaycastResult();
  const ccdFrom = new CANNON.Vec3();
  const ccdTo = new CANNON.Vec3();

  function stepWorld(steps) {
    const dt = 1 / 60;
    for (let s = 0; s < steps; s++) {
      // Swept CCD for active fast projectiles
      for (const p of projectiles) {
        if (p.done) continue;
        const vel = p.body.velocity;
        const spd = Math.hypot(vel.x, vel.y, vel.z);
        if (spd < 9.5) continue;
        const inv = 1 / spd;
        const dx = vel.x * inv;
        const dy = vel.y * inv;
        const dz = vel.z * inv;
        const stepDist = spd * dt;
        const sweepLen = stepDist + p.radius + 0.04;
        const pos = p.body.position;
        ccdFrom.set(pos.x, pos.y, pos.z);
        ccdTo.set(pos.x + dx * sweepLen, pos.y + dy * sweepLen, pos.z + dz * sweepLen);
        ccdRes.reset();
        world.raycastClosest(ccdFrom, ccdTo, { skipBackfaces: true, collisionFilterMask: GROUP_SOLID }, ccdRes);
        if (!ccdRes.hasHit || !ccdRes.body || ccdRes.body === p.body || ccdRes.body.collisionResponse === false) continue;
        const clearance = ccdRes.distance - p.radius;
        if (clearance > stepDist + 0.03) continue;
        const ud = ccdRes.body.userData || {};
        if (ud.type === 'bossWeakpoint' && ud.entry && !ud.entry.destroyed) {
          const dmg = p.mode === 'heavy' || p.mode === 'mega' ? 2 : 1;
          ud.entry.hp -= dmg;
          p.done = true;
          if (ud.entry.hp <= 0) {
            ud.entry.destroyed = true;
            ud.entry.body.collisionResponse = false;
            removals.add(ud.entry.body);
            mandatoryCleared += 1;
          }
          continue;
        }
        if (ud.type === 'target' && ud.target && !ud.target.removed) {
          const tgt = ud.target;
          tgt.body.wakeUp();
          wakeNearby(tgt.body.position, 2.1);
          if (BRITTLE_KINDS.has(tgt.kind)) {
            removeTarget(tgt);
            const scale = CRYSTAL_KINDS.has(tgt.kind)
              ? MATERIAL_PROFILES.crystal.passThroughScale
              : MATERIAL_PROFILES.glass.passThroughScale;
            p.body.velocity.scale(scale, p.body.velocity);
            continue;
          }
          if (tgt.kind === 'giftBox' || tgt.kind === 'treasureChest') {
            removeTarget(tgt);
            p.body.velocity.scale(0.62, p.body.velocity);
            continue;
          }
          if (tgt.materialId === 'explosive') {
            detonate(tgt);
            p.body.velocity.scale(0.35, p.body.velocity);
            continue;
          }
          if (tgt.kind === 'scarabTarget') {
            removeTarget(tgt);
            p.body.velocity.scale(0.68, p.body.velocity);
            continue;
          }
          if (tgt.kind === 'crystalPrism') {
            const orig = { x: tgt.body.position.x, y: tgt.body.position.y, z: tgt.body.position.z };
            removeTarget(tgt);
            applyBlast(orig, 2.1, 15.5);
            p.body.velocity.scale(0.4, p.body.velocity);
            continue;
          }
        }
      }

      world.step(dt);
      flushRemovals();

      for (const t of targets) {
        if (t.removed || t.cleared) continue;
        if (t.body.position.y < CLEAR_FALL_Y) {
          markCleared(t);
        }
      }
    }
  }

  // Phase 1: Resting stability check (must NOT self-collapse)
  stepWorld(settleSteps);
  const restingFailures = [];
  for (const t of targets) {
    if (t.cleared || t.removed || t.body.position.y < CLEAR_FALL_Y) {
      restingFailures.push({ kind: t.kind, y: Number(t.body.position.y.toFixed(3)) });
    }
  }
  const restingStable = restingFailures.length === 0;
  if (!restingStable) {
    errors.push(`Unstable at rest: ${restingFailures.length} pieces fell or broke before any shot`);
  }

  // Phase 2: Execute intendedSolution shots (if defined)
  let solutionTested = false;
  let shotsUsed = 0;
  if (Array.isArray(cfg.intendedSolution) && cfg.intendedSolution.length > 0) {
    solutionTested = true;
    for (const shot of cfg.intendedSolution) {
      if (mandatoryCleared >= mandatoryTotal) break;
      shotsUsed += 1;
      const mode = shot.mode || 'sniper';
      const speed = computeLaunchSpeed(shot.power ?? 0.85, mode, 1.0);
      const solved = solveBallisticVelocity(CANNON_ORIGIN, shot, speed, WORLD_GRAVITY);
      const radius = mode === 'heavy' ? 0.26 : 0.21;
      const mass = mode === 'heavy' ? 9.5 : 3.8;
      const ball = new CANNON.Body({
        mass,
        material: matBall,
        collisionFilterGroup: GROUP_PROJECTILE,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Sphere(radius),
        position: new CANNON.Vec3(CANNON_ORIGIN.x, CANNON_ORIGIN.y, CANNON_ORIGIN.z),
        linearDamping: 0,
      });
      ball.velocity.set(solved.vx, solved.vy, solved.vz);
      const pEntry = { body: ball, radius, mode, done: false };
      ball.userData = { type: 'projectile', mode, proj: pEntry };
      world.addBody(ball);
      projectiles.push(pEntry);

      stepWorld(shot.settleSteps || shotSettleSteps);
      pEntry.done = true;
      removals.add(ball);
      flushRemovals();
    }
  }

  const sacredCatSafe = !sacredCat || (!sacredCat.cleared && !sacredCat.removed && sacredCat.body.position.y > -0.2);
  const solvable =
    solutionTested &&
    restingStable &&
    allFoundationsStatic &&
    mandatoryTotal > 0 &&
    mandatoryCleared >= mandatoryTotal &&
    shotsUsed <= cfg.balls &&
    sacredCatSafe;

  if (solutionTested && !solvable) {
    errors.push(
      `Solution failed: cleared ${mandatoryCleared}/${mandatoryTotal} in ${shotsUsed}/${cfg.balls} shots (sacredCatSafe=${sacredCatSafe})`
    );
  }

  const remaining = [];
  for (const t of targets) {
    if (t.removed || t.cleared) continue;
    const bp = t.body.position;
    remaining.push({ kind: t.kind, isMandatory: t.isMandatory, materialId: t.materialId, x: bp.x, y: bp.y, z: bp.z });
  }
  for (const wp of bossWeakpoints) {
    if (wp.destroyed) continue;
    const bp = wp.body.position;
    remaining.push({ kind: 'bossWeakpoint', isMandatory: true, materialId: 'stone', x: bp.x, y: bp.y, z: bp.z });
  }

  return {
    levelId: cfg.id,
    remaining,
    difficultyCategory: cfg.difficultyCategory || (cfg.superHard ? 'SUPER_HARD' : cfg.difficulty === 'hard' ? 'HARD' : 'NORMAL'),
    environmentId: cfg.environmentId || 'giza_courtyard',
    objectiveType: cfg.objectiveType || cfg.mode || 'objectives',
    mandatoryTotal,
    mandatoryCleared,
    balls: cfg.balls,
    shotsUsed,
    allFoundationsStatic,
    restingStable,
    restingFailures,
    solutionTested,
    sacredCatSafe,
    solvable,
    valid: allFoundationsStatic && restingStable && (!solutionTested || solvable),
    errors,
  };
}

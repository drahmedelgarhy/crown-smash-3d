import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';

// Minimal headless 2D canvas stub for procedural CanvasTextures in Node.js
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
        return { width: 128, height: 128, getContext: () => mockCtx };
      }
      return {};
    },
  };
}

import { PharaohLionRig, LION_STATES } from '../src/game/PharaohLionRig.js';
import { AssetFactory } from '../src/game/AssetFactory.js';
import { getLevelConfig } from '../src/game/Levels.js';
import { resolvePieceMaterial, MATERIAL_PROFILES, WORLD_GRAVITY } from '../src/game/PhysicsMaterials.js';
import { BALL_CATALOG, SEASON_TRACK_SCHEMA, getBallSpec } from '../src/state/SeasonSystem.js';
import { GameStore } from '../src/state/Store.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('PharaohLionRig supports all 6 animation states with pose deltas and IK grip release', () => {
  const lion = new PharaohLionRig();
  const lGrip = new THREE.Vector3(-0.36, 0.25, 0.6);
  const rGrip = new THREE.Vector3(0.18, 0.35, 0.55);

  const stepLion = (frames, opts = {}) => {
    for (let i = 0; i < frames; i++) {
      lion.update(1 / 60, { leftGripWorld: lGrip, rightGripWorld: rGrip, ...opts });
    }
    return lion.getDebugPose();
  };

  lion.setState(LION_STATES.IDLE);
  const idlePose = stepLion(20, { gameState: 'READY' });
  assert.equal(idlePose.state, LION_STATES.IDLE);
  assert.ok(idlePose.gripWeight > 0.7, `Expected gripWeight > 0.7 during IDLE, got ${idlePose.gripWeight}`);

  lion.setState(LION_STATES.AIMING);
  const aimPose = stepLion(25, { cannonYaw: 0.32, cannonPitch: 0.42, gameState: 'AIMING' });
  assert.equal(aimPose.state, LION_STATES.AIMING);
  assert.ok(aimPose.gripWeight > 0.7, `Expected paws holding handles during AIMING, got ${aimPose.gripWeight}`);
  assert.ok(Math.abs(aimPose.headYaw) > 0.02, `Expected lion head to track cannon yaw, got ${aimPose.headYaw}`);

  lion.triggerFireRecoil();
  const firePose = stepLion(6, { cannonRecoil: 0.22, gameState: 'FIRING' });
  assert.equal(firePose.state, LION_STATES.FIRING);
  assert.ok(firePose.gripWeight > 0.45, 'Expected hands to stay braced on recoil handles');

  // Auto-recovery from FIRING back to IDLE/EXCITED
  stepLion(40, { gameState: 'READY' });
  assert.notEqual(lion.state, LION_STATES.FIRING, 'FIRING transient state must return to canonical state');

  lion.triggerExcited(1.0);
  const excPose = stepLion(14, { gameState: 'READY' });
  assert.equal(excPose.state, LION_STATES.EXCITED);
  assert.ok(excPose.hopY > 0.01, `Expected excited hopY > 0.01, got ${excPose.hopY}`);

  lion.setState(LION_STATES.VICTORY);
  const winPose = stepLion(16, { gameState: 'WON' });
  assert.equal(winPose.state, LION_STATES.VICTORY);
  assert.ok(winPose.hopY > 0.01, `Expected victory celebration hopY > 0.01, got ${winPose.hopY}`);
  assert.ok(winPose.gripWeight < 0.35, `Expected hands released to cheer in VICTORY, got ${winPose.gripWeight}`);

  lion.setState(LION_STATES.DEFEAT);
  const losePose = stepLion(30, { gameState: 'LOST' });
  assert.equal(losePose.state, LION_STATES.DEFEAT);
  assert.ok(losePose.browTilt > 0.02, `Expected sad brow tilt > 0.02 in DEFEAT, got ${losePose.browTilt}`);
  assert.ok(losePose.gripWeight < 0.35, `Expected hands released to droop in DEFEAT, got ${losePose.gripWeight}`);
});

test('Royal Cannon preserves 4-tier decoupled hierarchy and exports moving grip anchors', () => {
  const factory = new AssetFactory();
  const cannon = factory.createRoyalCannonGroup('giza', 1);
  assert.ok(cannon.yawPivot, 'Missing yawPivot');
  assert.ok(cannon.pitchPivot, 'Missing pitchPivot');
  assert.ok(cannon.recoilGroup, 'Missing recoilGroup');
  assert.ok(cannon.leftGripAnchor, 'Missing leftGripAnchor');
  assert.ok(cannon.rightGripAnchor, 'Missing rightGripAnchor');

  cannon.root.updateMatrixWorld(true);
  const l0 = new THREE.Vector3();
  const r0 = new THREE.Vector3();
  cannon.leftGripAnchor.getWorldPosition(l0);
  cannon.rightGripAnchor.getWorldPosition(r0);

  // Rotate yaw & pitch: handles MUST move with cannon barrel
  cannon.yawPivot.rotation.y = 0.35;
  cannon.pitchPivot.rotation.x = 0.25;
  cannon.root.updateMatrixWorld(true);
  const l1 = new THREE.Vector3();
  const r1 = new THREE.Vector3();
  cannon.leftGripAnchor.getWorldPosition(l1);
  cannon.rightGripAnchor.getWorldPosition(r1);
  assert.ok(l0.distanceTo(l1) > 0.05, 'leftGripAnchor must follow yaw/pitch rotation');
  assert.ok(r0.distanceTo(r1) > 0.05, 'rightGripAnchor must follow yaw/pitch rotation');

  // Recoil slide must NOT change yaw/pitch orientation
  cannon.recoilGroup.position.z = 0.26;
  cannon.root.updateMatrixWorld(true);
  assert.equal(cannon.yawPivot.rotation.y, 0.35);
  assert.equal(cannon.pitchPivot.rotation.x, 0.25);
});

test('Level 86 Grand Temple rests stably with STATIC colonnade and 10 mandatory objectives', () => {
  const cfg = getLevelConfig(86);
  assert.equal(cfg.id, 86);
  assert.equal(cfg.cameraPreset, 'grandTemple');
  assert.equal(cfg.tables.length, 1);
  assert.equal(cfg.tables[0].tableTheme, 'colonnade');

  const mand = cfg.pieces.filter((p) => p.isMandatory);
  assert.equal(mand.length, 10, `Expected 10 mandatory targets in Lv 86, got ${mand.length}`);
  assert.equal(mand.filter((p) => p.kind === 'purpleCrystal').length, 3);
  assert.equal(mand.filter((p) => p.kind === 'potionBottle').length, 3);
  assert.equal(mand.filter((p) => p.kind === 'glassBlock').length, 4);
  assert.equal(cfg.pieces.filter((p) => p.kind === 'explosiveBarrel').length, 1);

  // Confirm material resolution for all new visual evolution types
  assert.equal(resolvePieceMaterial({ kind: 'potionBottle' }), MATERIAL_PROFILES.glass);
  assert.equal(resolvePieceMaterial({ kind: 'purpleCrystal' }), MATERIAL_PROFILES.glass);
  assert.equal(resolvePieceMaterial({ kind: 'templeStone' }), MATERIAL_PROFILES.stone);
  assert.equal(resolvePieceMaterial({ kind: 'goldenCrate' }), MATERIAL_PROFILES.gold);
  assert.equal(resolvePieceMaterial({ kind: 'explosiveBarrel' }), MATERIAL_PROFILES.explosive);

  // Physics world resting stability check (3.0s at 1/60s)
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, WORLD_GRAVITY, 0) });
  world.allowSleep = true;
  world.solver.iterations = 10;
  const tbl = cfg.tables[0];
  const tableBody = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(tbl.width * 0.5, 0.17, tbl.depth * 0.5)),
    position: new CANNON.Vec3(tbl.x, tbl.y - 0.17, tbl.z),
  });
  world.addBody(tableBody);

  const pieces = cfg.pieces.map((p) => {
    const matSpec = resolvePieceMaterial(p);
    const isRound = p.kind === 'potionBottle' || p.kind === 'purpleCrystal' || p.kind === 'explosiveBarrel';
    const shape = isRound
      ? new CANNON.Cylinder(p.radius, p.radius, p.height, 8)
      : new CANNON.Box(new CANNON.Vec3(p.w * 0.5, p.h * 0.5, p.d * 0.5));
    const body = new CANNON.Body({
      mass: p.mass || matSpec.mass || 1.2,
      shape,
      position: new CANNON.Vec3(p.x, tbl.y + p.y, p.z),
      linearDamping: 0.12,
      angularDamping: 0.25,
    });
    world.addBody(body);
    return { cfg: p, body, startY: tbl.y + p.y };
  });

  const initPos = tableBody.position.clone();
  for (let s = 0; s < 180; s++) world.step(1 / 60);

  assert.equal(tableBody.type, CANNON.Body.STATIC);
  assert.equal(tableBody.position.distanceTo(initPos), 0, 'Colonnade platform must never move');

  let fallenMandatory = 0;
  for (const item of pieces) {
    if (item.cfg.isMandatory && item.body.position.y < tbl.y - 0.35) fallenMandatory++;
  }
  assert.equal(fallenMandatory, 0, `Level 86 must not self-clear mandatory targets at rest (got ${fallenMandatory})`);
});

test('SeasonSystem schema and Store ball/cosmetic APIs satisfy prototype contract', () => {
  assert.equal(SEASON_TRACK_SCHEMA.premiumEnabled, false, 'Live season purchases must remain disabled in prototype');
  assert.ok(SEASON_TRACK_SCHEMA.tiers.length >= 5, 'Expected 5 prototype tiers');
  assert.ok(BALL_CATALOG.length >= 3, 'Expected at least 3 cannon balls');

  const tags = SEASON_TRACK_SCHEMA.tiers.flatMap((t) => [t.freeReward?.tag, t.premiumReward?.tag]).filter(Boolean);
  assert.ok(tags.includes('exclusiveBall'));
  assert.ok(tags.includes('exclusiveCosmetic'));
  assert.ok(tags.includes('exclusiveCannon'));
  assert.ok(tags.includes('finalReward'));

  // Confirm all referenced icon assets exist in public/
  const rootPublic = path.resolve(process.cwd(), 'public');
  const iconPaths = new Set();
  BALL_CATALOG.forEach((b) => iconPaths.add(b.icon));
  SEASON_TRACK_SCHEMA.tiers.forEach((t) => {
    iconPaths.add(t.freeReward.icon);
    iconPaths.add(t.premiumReward.icon);
  });
  for (const rel of iconPaths) {
    const abs = path.join(rootPublic, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing asset referenced by SeasonSystem: ${rel}`);
  }

  // Store ball buy/equip flow
  const store = new GameStore(createMemoryStorage());
  assert.equal(store.state.equippedBall, 'royal_blue');
  assert.equal(store.state.equippedLionCosmetic, 'pharaoh_default');
  assert.equal(store.buyBall('solar_gold', 1200), true);
  assert.equal(store.state.equippedBall, 'solar_gold');
  assert.equal(getBallSpec('solar_gold').trailHex, 0xffd238);
  assert.equal(store.equipBall('royal_blue'), true);
  assert.equal(store.state.equippedBall, 'royal_blue');
  assert.equal(store.equipLionCosmetic('scarab_emerald'), false, 'Unowned seasonal cosmetic cannot be equipped');
});

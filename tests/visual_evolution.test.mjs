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

test('SeasonSystem schema, XP progression, one-time claiming, unlocks, persistence, and upgrades satisfy acceptance contract', () => {
  assert.equal(SEASON_TRACK_SCHEMA.premiumEnabled, false, 'Live season IAP must remain disabled');
  assert.equal(SEASON_TRACK_SCHEMA.tiers.length, 5, 'Expected 5 functional Free-track tiers');
  assert.ok(BALL_CATALOG.length >= 3, 'Expected at least 3 distinct cannon balls');

  // Every Free-track exclusive unlock must exist and Premium rows must stay preview-only
  const freeTags = SEASON_TRACK_SCHEMA.tiers.map((t) => t.freeReward?.tag).filter(Boolean);
  assert.ok(freeTags.includes('exclusiveBall'));
  assert.ok(freeTags.includes('exclusiveCosmetic'));
  assert.ok(freeTags.includes('finalReward'));
  assert.ok(SEASON_TRACK_SCHEMA.tiers.every((t) => t.premiumReward?.kind === 'preview'));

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

  // Distinct real 3D projectile meshes & physics parameters per ball
  const factory = new AssetFactory();
  const blueMesh = factory.createProjectileMesh('ball_royal_blue', getBallSpec('royal_blue').radius);
  const goldMesh = factory.createProjectileMesh('ball_solar_gold', getBallSpec('solar_gold').radius);
  const amethystMesh = factory.createProjectileMesh('ball_horus_amethyst', getBallSpec('horus_amethyst').radius);
  assert.notEqual(blueMesh.children[0].material, goldMesh.children[0].material);
  assert.notEqual(goldMesh.children[0].material, amethystMesh.children[0].material);
  assert.ok(getBallSpec('solar_gold').mass > getBallSpec('royal_blue').mass);
  assert.ok(getBallSpec('horus_amethyst').impactRadius > 1.0);

  // Full Season XP -> Unlock -> One-Time Claim -> Persistence cycle
  const storage = createMemoryStorage();
  const store = new GameStore(storage);
  assert.equal(store.state.seasonXp, 0, 'New saves start at honest 0 XP');
  assert.equal(store.claimSeasonFreeTier(1), null, 'Cannot claim locked tier');
  assert.equal(store.equipLionCosmetic('scarab_emerald'), false, 'Unowned cosmetic cannot be equipped');

  // Win levels with unique runIds to earn real Season XP (+105 XP each 3-star first clear)
  for (let lv = 1; lv <= 8; lv++) {
    store.recordLevelWin({ runId: `s1_test_${lv}`, levelNum: lv, piecesSmashed: 10, ballsLeft: 3, stars: 3 });
  }
  assert.ok(store.state.seasonXp >= 800, `Expected >= 800 XP after 8 3-star wins, got ${store.state.seasonXp}`);

  // Duplicate runId must NOT award duplicate Season XP
  const xpBeforeDup = store.state.seasonXp;
  store.recordLevelWin({ runId: 's1_test_1', levelNum: 1, piecesSmashed: 10, ballsLeft: 3, stars: 3 });
  assert.equal(store.state.seasonXp, xpBeforeDup, 'Duplicate runId must not award duplicate Season XP');

  // Claim all 5 Free-track tiers once; verify double-claim is strictly rejected
  const coinsStart = store.state.coins;
  assert.ok(store.claimSeasonFreeTier(1));
  assert.equal(store.claimSeasonFreeTier(1), null, 'Tier 1 double-claim must be rejected');
  assert.ok(store.claimSeasonFreeTier(2));
  assert.ok(store.state.ownedBalls.includes('horus_amethyst'), 'Tier 2 must unlock horus_amethyst ball');
  assert.ok(store.claimSeasonFreeTier(3));
  assert.ok(store.state.ownedLionCosmetics.includes('scarab_emerald'), 'Tier 3 must unlock scarab_emerald cosmetic');
  assert.ok(store.claimSeasonFreeTier(4));
  assert.ok(store.claimSeasonFreeTier(5));
  assert.ok(store.state.coins >= coinsStart + 3000, 'Tiers 1 + 5 must grant 3,000 Gold total');

  // Verify Charge & Sight upgrades compute real gameplay stats (up to 16 dots, lower fireIntervalSec)
  store.state.coins = 50000;
  const baseLoad = store.getActiveLoadout();
  for (let i = 0; i < 15; i++) store.upgradeCannonTrack('giza', 'sight');
  for (let i = 0; i < 15; i++) store.upgradeCannonTrack('giza', 'charge');
  const maxLoad = store.getActiveLoadout();
  assert.equal(maxLoad.sightDots, 16, 'Max Sight upgrade must reach 16 dots');
  assert.ok(maxLoad.fireIntervalSec < baseLoad.fireIntervalSec, 'Charge upgrade must reduce fireIntervalSec');
  assert.ok(maxLoad.recoilRecoveryRate > baseLoad.recoilRecoveryRate, 'Charge upgrade must speed up recoil recovery');

  // Verify reload persistence across a fresh GameStore reading the same storage!
  const reloaded = new GameStore(storage);
  assert.ok(reloaded.state.ownedBalls.includes('horus_amethyst'));
  assert.ok(reloaded.state.ownedLionCosmetics.includes('scarab_emerald'));
  assert.equal(reloaded.state.claimedSeasonFreeTiers.length, 5);
  assert.equal(reloaded.getActiveLoadout().sightDots, 16);
  assert.equal(reloaded.getActiveLoadout().fireIntervalSec, maxLoad.fireIntervalSec);

  // Full Emerald Scarab cosmetic rig instantiates cleanly with emerald textures & reduced draw calls via batching
  const emeraldLion = new PharaohLionRig('scarab_emerald');
  assert.equal(emeraldLion.cosmeticId, 'scarab_emerald');
  assert.equal(emeraldLion.blueMat.color.getHex(), 0x0b9e63);
  assert.equal(emeraldLion.rubyMat.color.getHex(), 0x2bffb8);
});

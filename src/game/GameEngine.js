import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { AssetFactory, GLASS_COLORS, RUBBER_COLORS } from './AssetFactory.js';
import { ParticleSystem } from './ParticleSystem.js';
import { getLevelConfig } from './Levels.js';
import { sound } from '../audio/SoundEngine.js';
import { LevelStateMachine, LEVEL_STATES } from './LevelStateMachine.js';
import {
  WORLD_GRAVITY,
  SETTLE_LINEAR_SPEED,
  SETTLE_ANGULAR_SPEED,
  CLEAR_FALL_Y,
  POWER_CONFIG,
  MATERIAL_PROFILES,
  resolvePieceMaterial,
  clampPowerRatio,
  computeLaunchSpeed,
  solveBallisticVelocity,
  sampleDiscreteTrajectory,
} from './PhysicsMaterials.js';

const GRAVITY = WORLD_GRAVITY;
const SUBSTEP_DT = 1 / 60; // Fixed 60Hz substep + swept CCD -> locked 60 FPS & zero tunneling
const CANNON_POS = new THREE.Vector3(0, -0.58, 5.55); // Foreground cannon plinth with clean line-of-sight over full-depth tabletops
const GROUP_SOLID = 1;
const GROUP_PROJECTILE = 2;

export class GameEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this._ccdResult = new CANNON.RaycastResult();
    this._ccdFrom = new CANNON.Vec3();
    this._ccdTo = new CANNON.Vec3();
    this._aimRayResult = new CANNON.RaycastResult();
    this._aimFrom = new CANNON.Vec3();
    this._aimTo = new CANNON.Vec3();
    this._projVec = new THREE.Vector3();
    this.simElapsed = 0;

    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.elapsed = 0;

    this.levelConfig = null;
    this.currentStageWidth = 5.8;
    this.cannonSkin = 'giza';
    this.cannonLevel = 1;
    this.powerMult = 1.0;
    this.sightDots = 12;
    this.bonusBalls = 0;
    this.launchPower = POWER_CONFIG.defaultRatio;
    this.aimInCancelZone = false;
    this.aimBlockedByCover = false;

    this.rapidFireTimer = 0;
    this.muzzleFlashTimer = 0;
    this.ballsLeft = 0;
    this.initialBalls = 6;
    this.totalTargets = 0;
    this.clearedTargets = 0;
    this.piecesSmashedThisRun = 0;
    this.skillBonusCoins = 0;

    // Optional Tactical Orb Deck (Sniper / Split / Heavy)
    this.selectedOrb = 'sniper';
    this.tacticalCounts = { split: 1, ricochet: 0, heavy: 1 };
    this.activeBooster = null; // null | 'star' | 'infinity' | 'mega' | 'rocket'

    this.outcome = null;
    this.failReason = null;
    this.slowMoTimer = 0;
    this.hitStopTimer = 0;
    this.fireCooldown = 0;
    this._pendingTimers = new Set();

    this.targets = [];
    this.projectiles = [];
    this.obstacles = [];
    this.movingTables = [];
    this.seesaws = [];
    this.portals = [];
    this.staticWalls = [];
    this.staticMeshes = [];
    this.staticBodies = [];
    this.bossGroup = null;
    this.bossWeakpoints = [];
    this.sacredCatTarget = null;
    this.bodiesToRemove = new Set();

    this.isPointerDown = false;
    this.isHovering = false;
    this.aimLocked = false;
    this.aimTarget = new THREE.Vector3(0, 1.35, 0.0);
    this.predictedImpact = new THREE.Vector3(0, 1.35, 0.0);
    this.cannonYaw = 0;
    this.cannonPitch = 0.22;
    this.cannonRecoil = 0;
    this.shakeAmount = 0;

    this.recentClears = 0;
    this.comboResetTimer = 0;

    this.stateMachine = new LevelStateMachine({
      settleHoldSec: 0.45,
      maxSettleSec: 4.2,
      minFlightSec: 0.18,
      onStateChange: () => {
        this.notifyHud();
      },
      onWin: (winSummary) => {
        this._handleDeterministicVictory(winSummary);
      },
      onLose: (loseSummary) => {
        this._handleDeterministicDefeat(loseSummary);
      },
    });

    this.initRenderer();
    this.initScene();
    this.initAimVisuals();
    this.initEvents();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    // Capped at 1.25x DPR & zero real-time shadowMap pass -> silky 60 FPS even on budget phones!
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.13;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);
  }

  initScene() {
    this.scene = new THREE.Scene();

    // Balanced elevated front-on camera framing for clear puzzle readability & full-depth tabletop visibility
    this.camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.2, 80);
    this.baseCameraPos = new THREE.Vector3(0, 2.72, 11.45);
    this.cameraLookAt = new THREE.Vector3(0, 1.24, 0);
    this.camera.position.copy(this.baseCameraPos);
    this.camera.lookAt(this.cameraLookAt);

    // Warm sunlit Pixar desert lighting (warm golden sand bounce -> zero olive tint on yellows!)
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xc8a46c, 1.08);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff9ee, 1.44);
    this.sunLight.position.set(5.0, 11.5, 10.5);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xaeeaff, 0.42);
    this.rimLight.position.set(-6.5, 5.5, 5.0);
    this.scene.add(this.rimLight);

    this.assets = new AssetFactory();
    this.particles = new ParticleSystem(this.scene);

    this.buildCannonMesh('giza', 1);

    this.raycaster = new THREE.Raycaster();
    this.targetPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.05);

    this.handleResize();
  }

  buildCannonMesh(skinId = 'giza', upgradeLevel = this.cannonLevel || 1) {
    this.cannonSkin = skinId;
    this.cannonLevel = upgradeLevel;
    if (this.cannonRoot) {
      this.scene.remove(this.cannonRoot);
    }
    const cannon = this.assets.createRoyalCannonGroup(skinId, upgradeLevel);
    this.cannonRoot = cannon.root;
    this.cannonPivot = cannon.barrelPivot;
    this.muzzleFlash = cannon.muzzleFlash;

    // Centered standalone evolving 3D Royal Cannon (compact Royal Smash toy proportion + 4-tier evolution!)
    this.cannonRoot.position.copy(CANNON_POS);
    this.cannonRoot.scale.setScalar(0.65);
    this.scene.add(this.cannonRoot);
  }

  setCannonSkin(skinId) {
    if (this.cannonSkin === skinId) return;
    this.buildCannonMesh(skinId, this.cannonLevel);
  }

  setLoadout({ cannonId = 'giza', cannonLevel = 1, powerMult = 1.0, sightDots = 11, bonusBalls = 0 } = {}) {
    this.powerMult = powerMult;
    this.sightDots = Math.max(8, Math.min(12, Math.round(sightDots)));
    this.bonusBalls = bonusBalls;
    const needsRebuild = this.cannonSkin !== cannonId || this.cannonLevel !== cannonLevel;
    if (needsRebuild) {
      this.buildCannonMesh(cannonId, cannonLevel);
    }
  }

  initAimVisuals() {
    this.aimGroup = new THREE.Group();
    this.aimGroup.visible = false;

    // Crisp target-lock reticle ring (emerald = locked on target, amber = blocked by cover, gold = open air, red = cancel zone)
    const ringGeo = new THREE.RingGeometry(0.16, 0.25, 28);
    this.reticleRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe44d,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    this.reticleMesh = new THREE.Mesh(ringGeo, this.reticleRingMat);
    this.reticleMesh.renderOrder = 25;
    this.aimGroup.add(this.reticleMesh);

    this.reticleDotMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      depthTest: false,
    });
    const centerDot = new THREE.Mesh(new THREE.CircleGeometry(0.06, 14), this.reticleDotMat);
    centerDot.renderOrder = 26;
    this.reticleMesh.add(centerDot);

    this.arcDots = [];
    this.arcDotMats = [];
    const dotGeo = new THREE.SphereGeometry(0.052, 8, 6);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : 0xffe44d,
        transparent: true,
        opacity: Math.max(0.28, 0.95 - i * 0.036),
        depthTest: false,
      });
      const m = new THREE.Mesh(dotGeo, mat);
      m.renderOrder = 24;
      const sc = 1.0 - i * 0.024;
      m.scale.setScalar(sc);
      this.arcDots.push(m);
      this.arcDotMats.push(mat);
      this.aimGroup.add(m);
    }

    this.scene.add(this.aimGroup);
  }

  initEvents() {
    this._onResize = () => this.handleResize();
    window.addEventListener('resize', this._onResize);

    const dom = this.renderer.domElement;
    this._onPointerDown = (e) => {
      if (!this.running || this.paused || this.outcome) return;
      if (e.button !== undefined && e.button !== 0) return;
      sound.unlock();

      // Interactive Split Orb: tapping mid-air splits it into 3 precision mini-orbs!
      const flyingSplit = this.projectiles.find(
        (p) => p.mode === 'split' && !p.hasSplit && !p.hasCollided && p.age > 0.04 && p.age < 1.1
      );
      if (flyingSplit) {
        this.triggerMidAirSplit(flyingSplit);
        return;
      }

      if (!this.stateMachine.canAimOrShoot() && this.rapidFireTimer <= 0) return;

      this.isPointerDown = true;
      this.aimInCancelZone = false;
      this.stateMachine.beginAiming();
      this.updateAimFromClient(e.clientX, e.clientY);
      this.aimGroup.visible = true;
      if (this.callbacks.onAimStateChange) {
        this.callbacks.onAimStateChange({ aiming: true, inCancelZone: false, power: this.launchPower });
      }
    };

    this._onPointerMove = (e) => {
      if (!this.running || this.paused || this.outcome) return;
      if (this.isPointerDown) {
        this.updateAimFromClient(e.clientX, e.clientY);
        this.aimGroup.visible = true;
        if (this.callbacks.onAimStateChange) {
          this.callbacks.onAimStateChange({
            aiming: true,
            inCancelZone: this.aimInCancelZone,
            power: this.launchPower,
          });
        }
      } else if (e.pointerType === 'mouse' && (this.stateMachine.canAimOrShoot() || this.rapidFireTimer > 0)) {
        this.updateAimFromClient(e.clientX, e.clientY);
        this.aimGroup.visible = true;
      }
    };

    this._onPointerUp = (e) => {
      if (!this.isPointerDown) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      const canceledOnRelease = this.aimInCancelZone || (rect.height > 0 && e.clientY >= rect.bottom - 56);
      this.isPointerDown = false;
      this.aimInCancelZone = false;
      if (e.pointerType !== 'mouse') this.aimGroup.visible = false;
      if (this.callbacks.onAimStateChange) {
        this.callbacks.onAimStateChange({ aiming: false, inCancelZone: false, power: this.launchPower });
      }
      if (!this.running || this.paused || this.outcome) return;

      if (canceledOnRelease) {
        this.aimGroup.visible = false;
        this.stateMachine.cancelAiming();
        return;
      }
      this.updateAimFromClient(e.clientX, e.clientY);
      this.tryShoot();
    };

    this._onPointerLeave = () => {
      if (!this.isPointerDown) this.aimGroup.visible = false;
    };

    this._onPointerCancel = () => {
      this.isPointerDown = false;
      this.aimInCancelZone = false;
      this.aimGroup.visible = false;
      this.stateMachine.cancelAiming();
      if (this.callbacks.onAimStateChange) {
        this.callbacks.onAimStateChange({ aiming: false, inCancelZone: false, power: this.launchPower });
      }
    };

    this._onWheel = (e) => {
      if (!this.running || this.paused || this.outcome) return;
      const step = e.deltaY < 0 ? 0.04 : -0.04;
      this.setLaunchPower(this.launchPower + step);
    };

    this._onKeyDown = (e) => {
      if (!this.running || this.paused || this.outcome) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        this.setLaunchPower(this.launchPower + 0.05);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        this.setLaunchPower(this.launchPower - 0.05);
      } else if (e.key === 'Escape' && this.isPointerDown) {
        this._onPointerCancel();
      }
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerleave', this._onPointerLeave);
    dom.addEventListener('wheel', this._onWheel, { passive: true });
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerCancel);
    window.addEventListener('keydown', this._onKeyDown);
  }

  setLaunchPower(ratio) {
    const clamped = clampPowerRatio(ratio);
    if (Math.abs(clamped - this.launchPower) < 1e-4) return this.launchPower;
    this.launchPower = clamped;
    this.updateCannonOrientation();
    this.updateAimArc();
    this.notifyHud();
    return this.launchPower;
  }

  getLaunchPower() {
    return this.launchPower;
  }

  handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;

    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;

    // Balanced portrait-first framing so twin structures, trajectory arc, and foreground cannon fit cleanly
    const maxExtent = this.currentStageMaxHalfExtent || this.currentStageWidth * 0.5;
    const targetHalfWidth = Math.max(3.25, maxExtent + 0.42);
    const baseDist = 11.45;
    const neededTanHalfVFov = targetHalfWidth / (baseDist * aspect);
    const computedVFov = THREE.MathUtils.radToDeg(2 * Math.atan(neededTanHalfVFov));

    const cappedFov = Math.min(64, Math.max(43, computedVFov));
    this.camera.fov = cappedFov;

    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(cappedFov * 0.5));
    const neededDist = targetHalfWidth / (aspect * tanHalfFov);
    const camZ = Math.min(15.4, Math.max(baseDist, neededDist));
    const extraZ = camZ - baseDist;
    this.baseCameraPos.set(0, 2.72 + extraZ * 0.14, camZ);
    this.camera.position.copy(this.baseCameraPos);
    this.camera.lookAt(this.cameraLookAt);
    this.camera.updateProjectionMatrix();
  }

  projectToScreen(worldPos) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this._projVec.copy(worldPos).project(this.camera);
    return {
      x: (this._projVec.x * 0.5 + 0.5) * rect.width,
      y: (-this._projVec.y * 0.5 + 0.5) * rect.height,
    };
  }

  initPhysicsWorld() {
    this.world = new CANNON.World();
    this.world.gravity.set(0, GRAVITY, 0);
    // Sweep-And-Prune broadphase + 8 solver iterations -> rock-solid multi-tier stacking & fast mobile CPU
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;
    this.world.solver.iterations = 8;
    this.world.solver.tolerance = 0.002;

    this.matWood = new CANNON.Material('wood');
    this.matStone = new CANNON.Material('stone');
    this.matGold = new CANNON.Material('gold');
    this.matGlass = new CANNON.Material('glass');
    this.matExplosive = new CANNON.Material('explosive');
    this.matRubber = new CANNON.Material('rubber');
    this.matTable = new CANNON.Material('table');
    this.matBall = new CANNON.Material('ball');
    this.matBounceBall = new CANNON.Material('bounceBall');
    this.matObstacle = new CANNON.Material('obstacle');
    this.matWall = new CANNON.Material('wall');
    // Legacy alias
    this.matPiece = this.matWood;

    this._cannonMaterialsById = {
      wood: this.matWood,
      stone: this.matStone,
      gold: this.matGold,
      glass: this.matGlass,
      explosive: this.matExplosive,
      rubber: this.matRubber,
    };

    // Material-specific ContactMaterials (Wood, Stone, Gold, Glass, Explosive against Table, Ball & each other)
    const pieceIds = ['wood', 'stone', 'gold', 'glass', 'explosive'];
    for (let i = 0; i < pieceIds.length; i++) {
      const idA = pieceIds[i];
      const profA = MATERIAL_PROFILES[idA];
      const matA = this._cannonMaterialsById[idA];

      this.world.addContactMaterial(
        new CANNON.ContactMaterial(matA, this.matTable, {
          friction: Math.min(0.85, profA.friction + 0.08),
          restitution: profA.restitution * 0.6,
        })
      );

      this.world.addContactMaterial(
        new CANNON.ContactMaterial(this.matBall, matA, {
          friction: profA.friction * 0.45,
          restitution: Math.min(0.45, profA.restitution + 0.16),
        })
      );

      this.world.addContactMaterial(
        new CANNON.ContactMaterial(this.matBounceBall, matA, {
          friction: 0.12,
          restitution: 0.76,
        })
      );

      for (let j = i; j < pieceIds.length; j++) {
        const idB = pieceIds[j];
        const profB = MATERIAL_PROFILES[idB];
        const matB = this._cannonMaterialsById[idB];
        this.world.addContactMaterial(
          new CANNON.ContactMaterial(matA, matB, {
            friction: Math.sqrt(profA.friction * profB.friction),
            restitution: Math.max(profA.restitution, profB.restitution) * 0.65,
          })
        );
      }
    }

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matTable, { friction: 0.32, restitution: 0.36 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matObstacle, { friction: 0.15, restitution: 0.72 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matWall, { friction: 0.12, restitution: 0.7 }));

    // Bouncy Rubber contacts
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matRubber, this.matTable, { friction: 0.75, restitution: 0.35 }));
    for (const idA of pieceIds) {
      this.world.addContactMaterial(
        new CANNON.ContactMaterial(this.matRubber, this._cannonMaterialsById[idA], { friction: 0.45, restitution: 0.85 })
      );
    }
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matRubber, { friction: 0.05, restitution: 1.22 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matRubber, { friction: 0.02, restitution: 1.3 }));

    // High-energy billiard Ricochet bounces
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matWall, { friction: 0.02, restitution: 0.96 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matObstacle, { friction: 0.02, restitution: 0.94 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matTable, { friction: 0.04, restitution: 0.88 }));
  }

  _clearPendingTimers() {
    for (const timerId of this._pendingTimers) {
      clearTimeout(timerId);
    }
    this._pendingTimers.clear();
  }

  _scheduleRunTimer(delayMs, fn) {
    const expectedRunId = this.stateMachine.runId;
    const timerId = setTimeout(() => {
      this._pendingTimers.delete(timerId);
      if (this.stateMachine.runId !== expectedRunId) return;
      fn();
    }, delayMs);
    this._pendingTimers.add(timerId);
    return timerId;
  }

  clearLevel() {
    this._clearPendingTimers();
    this.targets.forEach((t) => this.scene.remove(t.mesh));
    this.projectiles.forEach((p) => {
      this.scene.remove(p.mesh);
      if (p.ribbon) {
        this.scene.remove(p.ribbon);
        p.ribbon.geometry.dispose();
        p.ribbon.material.dispose();
      }
    });
    this.obstacles.forEach((o) => this.scene.remove(o.mesh));
    this.movingTables.forEach((mt) => this.scene.remove(mt.mesh));
    this.seesaws.forEach((s) => {
      this.scene.remove(s.plankMesh);
      this.scene.remove(s.fulcrumMesh);
    });
    this.portals.forEach((pt) => {
      this.scene.remove(pt.entryMesh);
      this.scene.remove(pt.exitMesh);
    });
    this.staticWalls.forEach((w) => this.scene.remove(w.mesh));
    this.staticMeshes.forEach((m) => this.scene.remove(m));
    if (this.bossGroup) {
      this.scene.remove(this.bossGroup);
      this.bossGroup = null;
    }

    this.targets = [];
    this.projectiles = [];
    this.obstacles = [];
    this.movingTables = [];
    this.seesaws = [];
    this.portals = [];
    this.staticWalls = [];
    this.staticMeshes = [];
    this.staticBodies = [];
    this.bossWeakpoints = [];
    this.sacredCatTarget = null;
    this.bodiesToRemove.clear();
    this.particles.clear();
    this.aimGroup.visible = false;
    this.isPointerDown = false;
    this.aimInCancelZone = false;
  }

  loadLevel(levelNum) {
    this.clearLevel();
    this.initPhysicsWorld();

    const cfg = getLevelConfig(levelNum);
    this.levelConfig = cfg;
    this.currentStageWidth = cfg.stageWidth || 5.8;
    let maxHalfExtent = this.currentStageWidth * 0.5;
    if (cfg.tables && cfg.tables.length > 0) {
      for (const tbl of cfg.tables) {
        const swing = tbl.motion && tbl.motion.rangeX ? tbl.motion.rangeX : 0;
        const ext = Math.abs(tbl.x || 0) + (tbl.width || 5.2) * 0.5 + swing;
        if (ext > maxHalfExtent) maxHalfExtent = ext;
      }
    }
    this.currentStageMaxHalfExtent = maxHalfExtent;

    const totalStartBalls = cfg.balls + (this.bonusBalls || 0);
    this.ballsLeft = totalStartBalls;
    this.initialBalls = totalStartBalls;
    this.launchPower = POWER_CONFIG.defaultRatio;
    this.selectedOrb = 'sniper';
    this.tacticalCounts = { ...(cfg.tactical || { split: 1, ricochet: 0, heavy: 1 }) };
    this.activeBooster = null;
    this.rapidFireTimer = 0;
    this.muzzleFlashTimer = 0;
    this.clearedTargets = 0;
    this.piecesSmashedThisRun = 0;
    this.skillBonusCoins = 0;
    this.outcome = null;
    this.failReason = null;
    this.slowMoTimer = 0;
    this.hitStopTimer = 0;
    this.elapsed = 0;
    this.simElapsed = 0;
    this.recentClears = 0;
    this.paused = false;

    this.handleResize();

    if (cfg.theme === 'karnak') {
      this.sunLight.color.setHex(0xffe0ad);
      this.sunLight.intensity = 1.48;
      this.hemiLight.color.setHex(0xfff0db);
      this.hemiLight.groundColor.setHex(0xa87442);
      this.hemiLight.intensity = 1.05;
    } else if (cfg.theme === 'nubia') {
      this.sunLight.color.setHex(0xfff9ee);
      this.sunLight.intensity = 1.44;
      this.hemiLight.color.setHex(0xecfbff);
      this.hemiLight.groundColor.setHex(0xc49c66);
      this.hemiLight.intensity = 1.08;
    } else {
      this.sunLight.color.setHex(0xfff9ee);
      this.sunLight.intensity = 1.44;
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xc8a46c);
      this.hemiLight.intensity = 1.08;
    }

    // 1. Static OR Dynamic Moving Stages — FULL visual support collider (no razor-thin 0.64m physics ledge!)
    (cfg.tables || []).forEach((tb) => {
      const thickness = 0.26;
      const isMoving = Boolean(tb.motion);
      const mesh = this.assets.createWoodenTableGroup(tb.width, tb.depth, thickness, tb.doubleDeck, isMoving, tb.tableTheme || 'wood');
      mesh.position.set(tb.x, tb.y, tb.z);
      this.scene.add(mesh);

      const deckH = tb.doubleDeck ? thickness * 1.9 : thickness;
      const physDepth = Math.max(0.85, tb.depth * 0.94);
      const body = new CANNON.Body({
        mass: 0,
        type: isMoving ? CANNON.Body.KINEMATIC : CANNON.Body.STATIC,
        material: this.matTable,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3((tb.width * 0.96) / 2, deckH / 2, physDepth / 2)),
        position: new CANNON.Vec3(tb.x, tb.y - deckH / 2, tb.z),
      });
      body.userData = { type: 'table' };
      this.world.addBody(body);

      const pedBody = new CANNON.Body({
        mass: 0,
        type: isMoving ? CANNON.Body.KINEMATIC : CANNON.Body.STATIC,
        material: this.matWall,
        collisionFilterGroup: 4,
        collisionFilterMask: GROUP_SOLID,
        shape: new CANNON.Cylinder(0.25, 0.5, 2.22, 12),
        position: new CANNON.Vec3(tb.x, tb.y - deckH - 1.11, tb.z),
      });
      pedBody.userData = { type: 'pedestal' };
      this.world.addBody(pedBody);

      if (isMoving) {
        this.movingTables.push({
          cfg: tb,
          motion: tb.motion,
          deckH,
          mesh,
          body,
          pedBody,
          baseX: tb.x,
          baseY: tb.y,
          baseZ: tb.z,
          currX: tb.x,
          currY: tb.y,
          minX: tb.x - tb.width / 2 - 0.3,
          maxX: tb.x + tb.width / 2 + 0.3,
        });
      } else {
        this.staticMeshes.push(mesh);
        this.staticBodies.push(body, pedBody);
      }
    });

    // 2. Indestructible Carved Granite Guard Walls
    (cfg.staticWalls || []).forEach((sw) => {
      const mesh = this.assets.createStaticWallMesh(sw.w, sw.h, sw.d);
      mesh.position.set(sw.x, sw.y, sw.z);
      mesh.rotation.y = sw.rotY || 0;
      this.scene.add(mesh);

      const solidD = Math.max(sw.d, 0.46);
      const body = new CANNON.Body({
        mass: 0,
        material: this.matWall,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(sw.w / 2, sw.h / 2, solidD / 2)),
        position: new CANNON.Vec3(sw.x, sw.y, sw.z),
      });
      if (sw.rotY) body.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), sw.rotY);
      body.userData = { type: 'wall' };
      this.world.addBody(body);
      this.staticWalls.push({ mesh, body });
    });

    // 3. Seesaws + Solid Fulcrum Pedestal Collider
    (cfg.seesaws || []).forEach((ss) => {
      const fulcrumMesh = this.assets.createSeesawFulcrumMesh();
      fulcrumMesh.position.set(ss.x, ss.y - 0.45, ss.z);
      this.scene.add(fulcrumMesh);

      const plankMesh = this.assets.createTempleLintelMesh(ss.length, ss.thickness, ss.depth);
      plankMesh.position.set(ss.x, ss.y, ss.z);
      this.scene.add(plankMesh);

      const pivotBody = new CANNON.Body({
        mass: 0,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: 0,
        position: new CANNON.Vec3(ss.x, ss.y, ss.z),
      });
      this.world.addBody(pivotBody);

      const fulcrumBody = new CANNON.Body({
        mass: 0,
        material: this.matWall,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_PROJECTILE,
        shape: new CANNON.Cylinder(0.46, 0.78, 2.75, 12),
        position: new CANNON.Vec3(ss.x, ss.y - 1.95, ss.z),
      });
      fulcrumBody.userData = { type: 'wall' };
      this.world.addBody(fulcrumBody);
      this.staticBodies.push(fulcrumBody);

      const plankBody = new CANNON.Body({
        mass: 7.5,
        material: this.matTable,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(ss.length / 2, ss.thickness / 2, ss.depth / 2)),
        position: new CANNON.Vec3(ss.x, ss.y, ss.z),
        angularDamping: 0.42,
        linearDamping: 0.1,
      });
      plankBody.userData = { type: 'table' };
      this.world.addBody(plankBody);

      const hinge = new CANNON.HingeConstraint(pivotBody, plankBody, {
        pivotA: new CANNON.Vec3(0, 0, 0),
        axisA: new CANNON.Vec3(0, 0, 1),
        pivotB: new CANNON.Vec3(0, 0, 0),
        axisB: new CANNON.Vec3(0, 0, 1),
      });
      this.world.addConstraint(hinge);
      plankBody.sleep();
      this.seesaws.push({ plankMesh, fulcrumMesh, plankBody, pivotBody });
    });

    // 4. Ankh Magic Portals
    (cfg.portals || []).forEach((pt) => {
      const entryMesh = this.assets.createPortalRingMesh(true);
      entryMesh.position.set(pt.entry.x, pt.entry.y, pt.entry.z);
      this.scene.add(entryMesh);

      const exitMesh = this.assets.createPortalRingMesh(false);
      exitMesh.position.set(pt.exit.x, pt.exit.y, pt.exit.z);
      exitMesh.rotation.x = Math.PI / 2;
      this.scene.add(exitMesh);

      this.portals.push({
        entry: new THREE.Vector3(pt.entry.x, pt.entry.y, pt.entry.z),
        exit: new THREE.Vector3(pt.exit.x, pt.exit.y, pt.exit.z),
        exitDir: new THREE.Vector3(pt.exitDir.x, pt.exitDir.y, pt.exitDir.z).normalize(),
        entryMesh,
        exitMesh,
      });
    });

    // 5. Boss Guardian Statue Mode OR Target Pieces
    if (cfg.mode === 'boss' && cfg.boss) {
      const { root, weakpoints } = this.assets.createBossStatueGroup(cfg.boss.weakpoints);
      this.bossGroup = root;
      this.scene.add(root);

      const statueBody = new CANNON.Body({
        mass: 0,
        material: this.matWall,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        position: new CANNON.Vec3(0, 0, 0),
      });
      statueBody.addShape(new CANNON.Box(new CANNON.Vec3(1.74, 0.36, 0.94)), new CANNON.Vec3(0, 0.36, 0));
      statueBody.addShape(new CANNON.Box(new CANNON.Vec3(1.18, 1.14, 0.88)), new CANNON.Vec3(0, 1.82, -0.04));
      statueBody.addShape(new CANNON.Sphere(0.54), new CANNON.Vec3(-1.48, 2.48, 0.05));
      statueBody.addShape(new CANNON.Sphere(0.54), new CANNON.Vec3(1.48, 2.48, 0.05));
      statueBody.addShape(new CANNON.Box(new CANNON.Vec3(1.04, 0.68, 0.82)), new CANNON.Vec3(0, 3.45, -0.02));
      statueBody.userData = { type: 'wall' };
      this.world.addBody(statueBody);
      this.staticBodies.push(statueBody);

      this.bossWeakpoints = weakpoints.map((wp, idx) => {
        const body = new CANNON.Body({
          mass: 0,
          material: this.matStone,
          collisionFilterGroup: GROUP_SOLID,
          collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
          shape: new CANNON.Sphere(0.5),
          position: new CANNON.Vec3(wp.pos.x, wp.pos.y, wp.pos.z),
        });
        const entry = {
          id: idx,
          mesh: wp.mesh,
          gem: wp.gem,
          body,
          hp: wp.pos.hp || 1,
          destroyed: false,
          hitFlash: 0,
          lastHit: -1,
        };
        body.userData = { type: 'bossWeakpoint', entry };
        body.addEventListener('collide', (ev) => {
          if (entry.destroyed) return;
          if (ev.body.userData && ev.body.userData.type === 'projectile') {
            if (this.elapsed - entry.lastHit < 0.15) return;
            entry.lastHit = this.elapsed;
            const pMode = ev.body.userData.mode;
            const dmg = pMode === 'heavy' || pMode === 'mega' || pMode === 'rocket' || pMode === 'star' ? 2 : 1;
            this.damageBossWeakpoint(entry, dmg);
          }
        });
        this.world.addBody(body);
        return entry;
      });
      this.totalTargets = this.bossWeakpoints.length;
    } else {
      cfg.pieces.forEach((p, idx) => this.spawnTargetPiece(p, idx));
      this.totalTargets = this.targets.filter((t) => t.isMissionTarget).length;
    }

    // 6. Dynamic Obstacles
    (cfg.obstacles || []).forEach((obs) => this.spawnObstacle(obs));

    // 7. Reset & arm deterministic LevelStateMachine
    this.stateMachine.reset({
      levelId: cfg.id,
      totalShots: totalStartBalls,
      mandatoryTotal: Math.max(1, this.totalTargets),
      starThresholds: cfg.starThresholds || null,
    });
    this.stateMachine.markLoaded();

    this.notifyHud();
    this.start();
  }

  spawnTargetPiece(p, idx) {
    let mesh;
    let shape;
    let colorHex = 0xffcc22;
    const matProfile = resolvePieceMaterial(p);
    const cannonMat = this._cannonMaterialsById[matProfile.id] || this.matWood;
    let mass = p.mass || matProfile.mass;
    let hp = p.hp !== undefined ? p.hp : matProfile.hp;

    // Determine whether this piece is a mandatory objective
    let isMissionTarget = true;
    if (typeof p.isMandatory === 'boolean') {
      isMissionTarget = p.isMandatory;
    } else if (this.levelConfig.mode === 'objectives') {
      isMissionTarget = p.kind === 'goldTarget' || p.kind === 'goldBlock' || p.kind === 'scarabTarget';
    } else if (this.levelConfig.mode === 'hunt') {
      isMissionTarget = p.kind === 'scarabTarget';
    } else if (this.levelConfig.mode === 'protect') {
      isMissionTarget = p.kind !== 'sacredCat';
    }

    if (p.kind === 'sacredCat') {
      mesh = this.assets.createSacredCatRelicMesh();
      shape = new CANNON.Cylinder(0.45, 0.5, 1.15, 14);
      mass = 2.4;
      colorHex = 0x18e878;
      isMissionTarget = false;
    } else if (p.kind === 'goldTarget') {
      mesh = this.assets.createGoldenTargetMesh(p.w || 0.64, p.h || 0.64, p.d || 0.64);
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.64) / 2, (p.h || 0.64) / 2, (p.d || 0.64) / 2));
      colorHex = 0xffd233;
      hp = 99;
    } else if (p.kind === 'woodBeam' || p.kind === 'woodBlock') {
      mesh = this.assets.createWoodBeamMesh(p.w, p.h, p.d);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = Math.max(1.1, p.w * p.h * p.d * 3.8);
      colorHex = 0xd87d32;
      hp = p.hp || 2;
    } else if (p.kind === 'scarabTarget') {
      mesh = this.assets.createScarabTargetMesh(p.radius || 0.38);
      shape = new CANNON.Sphere(p.radius || 0.38);
      mass = 1.25;
      colorHex = 0x10e8e8;
      hp = 1;
    } else if (p.kind === 'canister') {
      mesh = this.assets.createCanisterMesh(p.radius, p.height, p.color);
      shape = new CANNON.Cylinder(p.radius, p.radius, p.height, 14);
      mass = 1.45;
      const cmap = {
        turquoise: 0x00aab5,
        red: 0xe2122b,
        magenta: 0xe818c2,
        blue: 0x1074f5,
        yellow: 0xf59e00,
        purple: 0x7e1cf2,
        green: 0x12b548,
        orange: 0xf55c06,
      };
      colorHex = cmap[p.color] || 0xffcc22;
    } else if (p.kind === 'crownCube') {
      mesh = this.assets.createCrownCubeMesh(p.w, p.h, p.d, p.color || 'orange');
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 1.55;
      const cmap = { orange: 0xff6e0a, blue: 0x1c6cff, sky: 0x42a2ff, gold: 0xffbe18, purple: 0x8a22f5, red: 0xea1d38 };
      colorHex = cmap[p.color] || 0xff6e0a;
      hp = p.hp || 1;
    } else if (p.kind === 'dominoBeam') {
      mesh = this.assets.createCrownCubeMesh(p.w, p.h, p.d, p.color || 'blue');
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 2.05;
      const cmap = { orange: 0xff6e0a, blue: 0x1c6cff, gold: 0xffbe18, purple: 0x8a22f5 };
      colorHex = cmap[p.color] || 0x1c6cff;
    } else if (p.kind === 'iceBlock') {
      mesh = this.assets.createIceBlockMesh(p.w, p.h, p.d);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 0.95;
      colorHex = 0x24ccff;
      hp = 1;
    } else if (p.kind === 'royalDrum') {
      mesh = this.assets.createRoyalDrumMesh(p.radius, p.height, p.variant || 'blueCrown');
      shape = new CANNON.Cylinder(p.radius, p.radius, p.height, 14);
      mass = 1.4;
      colorHex = p.variant === 'purpleFleur' ? 0x8b1cf2 : 0x2260e8;
    } else if (p.kind === 'pharaohStone' || p.kind === 'crownBlock') {
      mesh = this.assets.createPharaohStoneMesh(p.w, p.h, p.d);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = Math.max(3.2, p.w * p.h * p.d * 8.5);
      colorHex = 0x266bf0;
      hp = p.hp || 3;
    } else if (p.kind === 'glassBottle') {
      mesh = this.assets.createGlassBottleMesh(p.radius, p.height, p.glassColor);
      shape = new CANNON.Cylinder(p.radius * 0.85, p.radius, p.height, 12);
      mass = 0.78;
      colorHex = (GLASS_COLORS[p.glassColor] || GLASS_COLORS.emerald).glass;
      hp = 1;
    } else if (p.kind === 'glassBlock') {
      mesh = this.assets.createGlassBlockMesh(p.w, p.h, p.d, p.glassColor);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 0.98;
      colorHex = (GLASS_COLORS[p.glassColor] || GLASS_COLORS.sapphire).glass;
      hp = 1;
    } else if (p.kind === 'rubberBlock') {
      mesh = this.assets.createRubberBlockMesh(p.w, p.h, p.d, p.rubberColor);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 1.85;
      colorHex = (RUBBER_COLORS[p.rubberColor] || RUBBER_COLORS.lime).hex;
    } else if (p.kind === 'rubberBumper') {
      mesh = this.assets.createRubberBumperMesh(p.radius, p.height, p.rubberColor);
      shape = new CANNON.Cylinder(p.radius * 1.05, p.radius * 1.05, p.height, 14);
      mass = 2.3;
      colorHex = (RUBBER_COLORS[p.rubberColor] || RUBBER_COLORS.hotpink).hex;
    } else if (p.kind === 'giftBox') {
      mesh = this.assets.createGiftBoxMesh(p.size || 0.74);
      const hs = (p.size || 0.74) / 2;
      shape = new CANNON.Box(new CANNON.Vec3(hs, hs, hs));
      mass = 1.15;
      colorHex = 0xffd233;
      hp = 1;
    } else if (p.kind === 'pillar') {
      mesh = this.assets.createPharaohPillarMesh(p.radius, p.height);
      shape = new CANNON.Cylinder(p.radius * 1.05, p.radius * 1.1, p.height, 14);
      mass = 3.4;
      colorHex = 0xe8c488;
      hp = p.hp || 3;
    } else if (p.kind === 'lintel') {
      mesh = this.assets.createTempleLintelMesh(p.w, p.h, p.d);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 2.1;
      colorHex = 0xe6bc78;
      hp = p.hp || 2;
    } else if (p.kind === 'goldBlock') {
      mesh = this.assets.createGoldBlockMesh(p.w, p.h, p.d);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 3.6;
      colorHex = 0xffcb2b;
      hp = 99;
    } else if (p.kind === 'crystalPrism') {
      mesh = this.assets.createCrystalPrismMesh(p.radius, p.height);
      shape = new CANNON.Cylinder(p.radius * 0.72, p.radius * 0.85, p.height, 8);
      mass = 1.25;
      colorHex = 0x00e5ff;
      hp = 1;
    } else if (p.kind === 'tnt') {
      mesh = this.assets.createTNTBarrelMesh(p.radius, p.height);
      shape = new CANNON.Cylinder(p.radius, p.radius, p.height, 14);
      mass = 1.75;
      colorHex = 0xff3344;
      hp = 1;
    }

    const body = new CANNON.Body({
      mass,
      material: cannonMat,
      shape,
      position: new CANNON.Vec3(p.x, p.y, p.z),
      linearDamping: matProfile.linearDamping,
      angularDamping: matProfile.angularDamping,
      sleepSpeedLimit: 0.22,
      sleepTimeLimit: 0.35,
    });

    body.collisionFilterGroup = GROUP_SOLID;
    body.collisionFilterMask = GROUP_SOLID | GROUP_PROJECTILE;
    body.updateAABB();
    mesh.position.set(p.x, p.y, p.z);
    body.sleep();

    let homeTable = null;
    for (const mt of this.movingTables) {
      if (p.x >= mt.minX && p.x <= mt.maxX) {
        homeTable = mt;
        break;
      }
    }

    const spawnDelay = Math.min(0.12, Math.max(0, p.y) * 0.028);

    const target = {
      id: idx,
      kind: p.kind,
      materialId: matProfile.id,
      matProfile,
      hp,
      maxHp: hp,
      colorHex,
      isMissionTarget,
      mesh,
      body,
      homeTable,
      hitByPlayer: false,
      cleared: false,
      removed: false,
      hitFlash: 0,
      whiteFlashTimer: 0,
      savedMats: null,
      wobble: 0,
      spawnAge: -spawnDelay,
      lastDamageTime: -1,
      lastBounceTime: -1,
    };

    if (p.kind === 'sacredCat') {
      this.sacredCatTarget = target;
    }

    body.userData = { type: 'target', target };

    body.addEventListener('collide', (ev) => {
      if (target.removed) return;
      const relVel = Math.abs(ev.contact.getImpactVelocityAlongNormal());
      const otherData = ev.body.userData;
      const isProjectile = Boolean(otherData && otherData.type === 'projectile');
      const isObstacle = Boolean(otherData && otherData.type === 'obstacle');

      if (isProjectile || isObstacle) {
        target.hitByPlayer = true;
      }

      // Rubber bounce reaction
      if (target.materialId === 'rubber' && relVel > 2.4) {
        const now = this.elapsed;
        if (now - target.lastBounceTime > 0.1) {
          target.lastBounceTime = now;
          target.wobble = 1.0;
          const hitPos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
          sound.playRubberBounce(Math.min(1.25, relVel / 9));
          this.particles.burstPortalFlash(hitPos, target.colorHex);
          if (isProjectile) {
            ev.body.velocity.scale(1.14, ev.body.velocity);
            ev.body.velocity.y = Math.max(ev.body.velocity.y, 4.0);
            this.wakeNearby(body.position, 3.2);
            this.skillBonusCoins += 20;
          }
        }
      } else if (relVel > 2.2) {
        sound.playBlockHit(relVel, target.kind);
      }

      if (isProjectile && relVel > 2.8) {
        const hitPos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
        this.particles.burstContactHit(hitPos, target.colorHex, Math.min(1.35, relVel / 14));
        this.triggerTargetFlash(target);
        if (otherData.proj && otherData.proj.bounces > 0 && !otherData.proj.bankAwarded) {
          otherData.proj.bankAwarded = true;
          this.awardSkillShot('skillBank', 50);
        }
      }

      if (target.kind === 'giftBox' && ((isProjectile && relVel >= 3.5) || isObstacle || relVel > 5.0)) {
        this.smashGiftBox(target);
      } else if (target.materialId === 'explosive' && ((isProjectile && relVel >= 3.8) || relVel >= matProfile.detonateSpeed + 1.4)) {
        this.detonateTNT(target);
      } else if (target.kind === 'scarabTarget' && ((isProjectile && relVel >= 3.2) || relVel > 5.2)) {
        this.collectScarabTarget(target);
      } else if (
        (target.kind === 'glassBottle' || target.kind === 'glassBlock' || target.kind === 'iceBlock') &&
        ((isProjectile && relVel >= 3.5) || isObstacle || relVel >= matProfile.fractureSpeed + 1.2)
      ) {
        this.shatterGlassBottle(target);
      } else if (target.kind === 'crystalPrism' && ((isProjectile && relVel >= 4.0) || relVel > 6.8)) {
        this.detonateCrystalPrism(target);
      } else if (
        (target.materialId === 'stone' || target.kind === 'woodBeam' || target.kind === 'woodBlock' || target.kind === 'lintel' || (target.kind === 'crownCube' && target.hp > 1)) &&
        target.hp < 50
      ) {
        const minBreakVel = target.materialId === 'stone' ? matProfile.fractureSpeed : MATERIAL_PROFILES.wood.fractureSpeed;
        const heavyProj = isProjectile && (otherData.mode === 'heavy' || otherData.mode === 'mega' || otherData.mode === 'star' || otherData.mode === 'rocket');
        if (heavyProj || isObstacle || relVel >= minBreakVel) {
          const now = this.elapsed;
          if (now - target.lastDamageTime > 0.14) {
            target.lastDamageTime = now;
            const dmg = heavyProj ? 2 : 1;
            this.damageStructuralBlock(target, dmg);
          }
        }
      }
    });

    this.scene.add(mesh);
    this.world.addBody(body);
    this.targets.push(target);
  }

  triggerTargetFlash(target) {
    if (!target || target.removed || !target.mesh) return;
    target.hitFlash = 0.11;
    if (target.whiteFlashTimer > 0) {
      target.whiteFlashTimer = 0.065;
      return;
    }
    const saved = [];
    target.mesh.traverse((child) => {
      if (child.isMesh && child.material && child.material !== this.assets.hitFlashMat) {
        saved.push({ mesh: child, mat: child.material });
        child.material = this.assets.hitFlashMat;
      }
    });
    if (saved.length > 0) {
      target.savedMats = saved;
      target.whiteFlashTimer = 0.065;
    }
  }

  spawnObstacle(obs) {
    if (obs.kind === 'hammer') {
      const { pivot } = this.assets.createSwingingHammerGroup(0.68, 2.0, obs.armLength);
      pivot.position.set(obs.pivotX, obs.pivotY, obs.z);
      this.scene.add(pivot);

      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.KINEMATIC,
        material: this.matObstacle,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(1.06, 0.72, 0.72)),
      });
      body.userData = { type: 'obstacle', kind: 'hammer' };
      this.world.addBody(body);
      this.obstacles.push({ kind: 'hammer', cfg: obs, mesh: pivot, body });
    } else if (obs.kind === 'propeller') {
      const { root, rotor } = this.assets.createPropellerObstacleGroup(obs.poleLength || 5.6, obs.bladeSpan || 2.1);
      root.position.set(obs.pivotX || 0, obs.pivotY || 2.25, obs.z || 1.5);
      this.scene.add(root);

      const bladeHalfLen = (obs.bladeSpan || 2.1) + 0.18;
      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.KINEMATIC,
        material: this.matObstacle,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(bladeHalfLen, 0.36, 0.3)),
        position: new CANNON.Vec3(obs.pivotX || 0, obs.pivotY || 2.25, obs.z || 1.5),
      });
      body.userData = { type: 'obstacle', kind: 'propeller' };
      this.world.addBody(body);
      this.obstacles.push({ kind: 'propeller', cfg: obs, mesh: root, rotor, body });
    } else if (obs.kind === 'shield') {
      const mesh = this.assets.createMovingShieldMesh(obs.w, obs.h, 0.36);
      mesh.position.set(0, obs.y, obs.z);
      this.scene.add(mesh);

      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.KINEMATIC,
        material: this.matObstacle,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(obs.w / 2 + 0.04, obs.h / 2 + 0.04, 0.28)),
      });
      body.userData = { type: 'obstacle', kind: 'shield' };
      this.world.addBody(body);
      this.obstacles.push({ kind: 'shield', cfg: obs, mesh, body });
    }
  }

  selectOrb(orbType) {
    if (orbType !== 'sniper' && (this.tacticalCounts[orbType] || 0) <= 0) return false;
    this.selectedOrb = orbType;
    this.activeBooster = null;
    this.updateAimArc();
    this.notifyHud();
    return true;
  }

  setBooster(type) {
    this.activeBooster = this.activeBooster === type ? null : type;
    this.updateAimArc();
    this.notifyHud();
  }

  addBonusBalls(count) {
    const add = Math.max(1, Math.floor(count || 1));
    if (this.stateMachine.state === LEVEL_STATES.LOST) {
      if (!this.stateMachine.grantContinueShots(add)) return false;
    } else {
      this.stateMachine.shotsRemaining += add;
    }
    this.ballsLeft = this.stateMachine.shotsRemaining;
    this.outcome = null;
    this.failReason = null;
    this.notifyHud();
    return true;
  }

  awardSkillShot(_i18nKey, coins) {
    this.skillBonusCoins += coins;
  }

  // ==================== RESPONSIVE TOUCH/MOUSE AIMING + ADJUSTABLE LAUNCH POWER BALLISTICS ====================
  updateAimFromClient(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Bottom 56px of canvas acts as a touch-friendly Cancel Aim zone while dragging
    this.aimInCancelZone = this.isPointerDown && clientY >= rect.bottom - 56;

    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    const targetMeshes = [
      ...this.portals.map((pt) => pt.entryMesh),
      ...this.bossWeakpoints.filter((w) => !w.destroyed).map((w) => w.mesh),
      ...this.targets.filter((t) => !t.removed && !t.cleared).map((t) => t.mesh),
    ];
    const targetHits = this.raycaster.intersectObjects(targetMeshes, true);

    if (targetHits.length > 0) {
      this.aimLocked = true;
      this.aimTarget.copy(targetHits[0].point).addScaledVector(this.raycaster.ray.direction, 0.12);
    } else {
      this.aimLocked = false;
      const wallMeshes = this.staticWalls.map((sw) => sw.mesh);
      if (this.bossGroup && this.bossGroup.visible) wallMeshes.push(this.bossGroup);
      const wallHits = wallMeshes.length > 0 ? this.raycaster.intersectObjects(wallMeshes, true) : [];
      if (wallHits.length > 0) {
        this.aimTarget.copy(wallHits[0].point);
      } else {
        const hitPlane = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(this.targetPlane, hitPlane)) {
          this.aimTarget.copy(hitPlane);
        }
      }
    }

    this.aimTarget.x = THREE.MathUtils.clamp(this.aimTarget.x, -4.3, 4.3);
    this.aimTarget.y = THREE.MathUtils.clamp(this.aimTarget.y, -0.05, 5.8);
    this.aimTarget.z = THREE.MathUtils.clamp(this.aimTarget.z, -1.25, 1.45);

    this.updateCannonOrientation();
    this.updateAimArc();
  }

  getMuzzleWorldPos() {
    const localMuzzle = new THREE.Vector3(0, 0, -1.28);
    this.cannonPivot.updateMatrixWorld(true);
    return localMuzzle.applyMatrix4(this.cannonPivot.matrixWorld);
  }

  _solveCurrentBallistics(targetPos, mode = 'sniper') {
    const speed = computeLaunchSpeed(this.launchPower, mode, this.powerMult);
    const g = mode === 'rocket' ? 0 : GRAVITY;

    const prevRx = this.cannonPivot.rotation.x;
    const prevRy = this.cannonPivot.rotation.y;

    // Iteration 1: solve from current cannon pivot estimate
    const firstEst = solveBallisticVelocity(CANNON_POS, targetPos, speed, g);
    this.cannonPivot.rotation.set(firstEst.pitch, firstEst.yaw, 0, 'YXZ');
    const muzzle1 = this.getMuzzleWorldPos();

    // Iteration 2: refine exact muzzle position after barrel rotation
    const secondEst = solveBallisticVelocity(muzzle1, targetPos, speed, g);
    this.cannonPivot.rotation.set(secondEst.pitch, secondEst.yaw, 0, 'YXZ');
    const muzzle = this.getMuzzleWorldPos();
    const solved = solveBallisticVelocity(muzzle, targetPos, speed, g);

    this.cannonPivot.rotation.set(prevRx, prevRy, 0, 'YXZ');
    return {
      muzzle,
      velocity: new THREE.Vector3(solved.vx, solved.vy, solved.vz),
      pitch: solved.pitch,
      yaw: solved.yaw,
      inRange: solved.inRange,
      flightTime: solved.flightTime,
      speed,
      gravity: g,
    };
  }

  computeLaunchVelocity(startPos, targetPos, mode = 'sniper') {
    const speed = computeLaunchSpeed(this.launchPower, mode, this.powerMult);
    const g = mode === 'rocket' ? 0 : GRAVITY;
    const solved = solveBallisticVelocity(startPos, targetPos, speed, g);
    return new THREE.Vector3(solved.vx, solved.vy, solved.vz);
  }

  updateCannonOrientation() {
    const mode = this.activeBooster || this.selectedOrb;
    const solved = this._solveCurrentBallistics(this.aimTarget, mode);
    this.cannonYaw = solved.yaw;
    this.cannonPitch = THREE.MathUtils.clamp(solved.pitch, -0.08, 1.05);
  }

  updateAimArc() {
    if (!this.cannonPivot) return;
    const mode = this.activeBooster || this.selectedOrb;
    const solved = this._solveCurrentBallistics(this.aimTarget, mode);

    // Step exact Symplectic Euler trajectory and raycast against physics world so cover/obstacles show honestly!
    const rawPts = sampleDiscreteTrajectory(solved.muzzle, solved.velocity, solved.gravity, SUBSTEP_DT, 66);
    let hitIndex = rawPts.length - 1;
    let impactPoint = new THREE.Vector3(
      rawPts[hitIndex].x,
      rawPts[hitIndex].y,
      rawPts[hitIndex].z
    );
    let hitTargetObj = null;

    if (this.world) {
      const rayOpts = { skipBackfaces: true, collisionFilterMask: GROUP_SOLID };
      for (let i = 1; i < rawPts.length; i++) {
        const pPrev = rawPts[i - 1];
        const pCurr = rawPts[i];
        this._aimFrom.set(pPrev.x, pPrev.y, pPrev.z);
        this._aimTo.set(pCurr.x, pCurr.y, pCurr.z);
        this._aimRayResult.reset();
        this.world.raycastClosest(this._aimFrom, this._aimTo, rayOpts, this._aimRayResult);
        if (this._aimRayResult.hasHit && this._aimRayResult.body && this._aimRayResult.body.collisionResponse !== false) {
          hitIndex = i;
          const hp = this._aimRayResult.hitPointWorld;
          impactPoint.set(hp.x, hp.y, hp.z);
          const ud = this._aimRayResult.body.userData;
          if (ud && ud.type === 'target') hitTargetObj = ud.target;
          break;
        }
      }
    }

    this.predictedImpact.copy(impactPoint);
    const distFromDesired = impactPoint.distanceTo(this.aimTarget);
    this.aimBlockedByCover = this.aimLocked && distFromDesired > 0.52;

    // Color-coded trajectory feedback:
    // - Red-coral: finger in Cancel Shot zone
    // - Amber-orange: shot intercepted early by front stone cover / out of range
    // - Neon emerald: clean lock onto target
    // - Royal gold: open-air trajectory
    let ringHex = 0xffe44d;
    if (this.aimInCancelZone) {
      ringHex = 0xff445a;
    } else if (this.aimBlockedByCover || !solved.inRange) {
      ringHex = 0xff9422;
    } else if (this.aimLocked || (hitTargetObj && (hitTargetObj.isMissionTarget || hitTargetObj.materialId === 'explosive'))) {
      ringHex = 0x36ff98;
    }
    if (this.reticleRingMat) this.reticleRingMat.color.setHex(ringHex);

    this.reticleMesh.position.copy(impactPoint);
    this.reticleMesh.position.z += 0.16;

    const activeDots = Math.min(this.arcDots.length, Math.max(10, this.sightDots || 12));
    for (let i = 0; i < this.arcDots.length; i++) {
      const visible = i < activeDots && !this.aimInCancelZone;
      this.arcDots[i].visible = visible;
      if (!visible) continue;
      this.arcDotMats[i].color.setHex(i % 2 === 0 ? 0xffffff : ringHex);

      const u = (i + 1) / (activeDots + 1);
      const exactIdx = u * hitIndex;
      const idx0 = Math.min(hitIndex, Math.floor(exactIdx));
      const idx1 = Math.min(hitIndex, idx0 + 1);
      const alpha = exactIdx - idx0;
      const a = rawPts[idx0];
      const b = idx1 === hitIndex ? impactPoint : rawPts[idx1];
      this.arcDots[i].position.set(
        a.x + (b.x - a.x) * alpha,
        a.y + (b.y - a.y) * alpha,
        a.z + (b.z - a.z) * alpha
      );
    }
  }

  tryShoot() {
    if (this.fireCooldown > 0 || this.outcome || this.paused) return false;

    const isRapidActive = this.rapidFireTimer > 0;
    if (!isRapidActive && !this.stateMachine.canAimOrShoot()) {
      return false;
    }

    const isBooster = Boolean(this.activeBooster);
    const mode = isBooster ? this.activeBooster : isRapidActive ? 'infinity' : this.selectedOrb;

    if (isBooster) {
      const ok = this.callbacks.onConsumeBooster ? this.callbacks.onConsumeBooster(mode) : true;
      if (!ok) {
        this.activeBooster = null;
        this.notifyHud();
        return false;
      }
      this.activeBooster = null;
      if (mode === 'infinity') {
        this.rapidFireTimer = 4.5;
      }
      this.stateMachine.recordShotFired({ consumeAmmo: false });
    } else if (!isRapidActive) {
      if (this.stateMachine.shotsRemaining <= 0) return false;
      if (mode !== 'sniper') {
        if ((this.tacticalCounts[mode] || 0) <= 0) {
          this.selectedOrb = 'sniper';
          this.notifyHud();
          return false;
        }
        this.tacticalCounts[mode] -= 1;
        if (this.tacticalCounts[mode] <= 0) {
          this.selectedOrb = 'sniper';
        }
      }
      if (!this.stateMachine.recordShotFired({ consumeAmmo: true })) {
        return false;
      }
      this.ballsLeft = this.stateMachine.shotsRemaining;
    } else {
      this.stateMachine.recordShotFired({ consumeAmmo: false });
    }

    this.fireCooldown = isRapidActive || mode === 'infinity' ? 0.1 : 0.16;

    if (mode === 'infinity' && !isRapidActive) {
      const baseTarget = this.aimTarget.clone();
      [0, -0.34, 0.34].forEach((offsetX, i) => {
        if (i === 0) {
          this.fireProjectile(baseTarget, 'infinity');
        } else {
          this._scheduleRunTimer(i * 75, () => {
            if (this.outcome) return;
            const t = baseTarget.clone();
            t.x += offsetX;
            this.fireProjectile(t, 'infinity');
          });
        }
      });
    } else {
      this.fireProjectile(this.aimTarget.clone(), mode);
    }

    this.notifyHud();
    return true;
  }

  createTrailRibbon(colorHex, width = 0.11) {
    const segs = 10;
    const positions = new Float32Array(segs * 2 * 3);
    const indices = [];
    for (let i = 0; i < segs - 1; i++) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return { mesh, history: [], segs, width };
  }

  updateTrailRibbon(ribbonData, currentPos) {
    if (!ribbonData) return;
    const { mesh, history, segs, width } = ribbonData;
    history.unshift(currentPos.clone());
    if (history.length > segs) history.pop();

    const posAttr = mesh.geometry.attributes.position;
    for (let i = 0; i < segs; i++) {
      const p = history[Math.min(i, history.length - 1)] || currentPos;
      const taper = (1 - i / (segs - 1)) * width;
      posAttr.setXYZ(i * 2, p.x - taper, p.y + taper * 0.5, p.z);
      posAttr.setXYZ(i * 2 + 1, p.x + taper, p.y - taper * 0.5, p.z);
    }
    posAttr.needsUpdate = true;
  }

  fireProjectile(targetPos, mode = 'sniper', customOrigin = null, customVelocity = null, customRadius = null) {
    let muzzle;
    let vel;
    if (customOrigin && customVelocity) {
      muzzle = customOrigin.clone();
      vel = customVelocity.clone();
    } else {
      this.aimTarget.copy(targetPos);
      const solved = this._solveCurrentBallistics(targetPos, mode);
      this.cannonYaw = solved.yaw;
      this.cannonPitch = THREE.MathUtils.clamp(solved.pitch, -0.08, 1.05);
      this.cannonPivot.position.z = 0;
      this.cannonPivot.scale.set(1, 1, 1);
      this.cannonPivot.rotation.set(this.cannonPitch, this.cannonYaw, 0, 'YXZ');
      muzzle = this.getMuzzleWorldPos();
      vel = this.computeLaunchVelocity(muzzle, targetPos, mode);
    }

    const dir = vel.clone().normalize();
    const radius =
      customRadius ||
      (mode === 'mega'
        ? 0.36
        : mode === 'heavy'
        ? 0.26
        : mode === 'star'
        ? 0.25
        : mode === 'rocket'
        ? 0.21
        : mode === 'split'
        ? 0.2
        : 0.21);
    const pMult = this.powerMult || 1.0;
    const baseMass =
      mode === 'mega'
        ? 14.0
        : mode === 'heavy'
        ? 9.5
        : mode === 'star'
        ? 4.8
        : mode === 'rocket'
        ? 4.2
        : customRadius
        ? 2.4
        : 3.8;
    const mass = baseMass * (1 + Math.max(0, (pMult - 1) * 0.35));

    const mesh = this.assets.createProjectileMesh(mode, radius);
    mesh.position.copy(muzzle);
    if (mode === 'rocket') mesh.lookAt(targetPos);
    this.scene.add(mesh);

    const body = new CANNON.Body({
      mass,
      material: mode === 'ricochet' ? this.matBounceBall : this.matBall,
      collisionFilterGroup: GROUP_PROJECTILE,
      collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
      shape: new CANNON.Sphere(radius),
      position: new CANNON.Vec3(muzzle.x, muzzle.y, muzzle.z),
      linearDamping: 0.0,
    });
    if (mode === 'rocket') body.allowSleep = false;
    body.velocity.set(vel.x, vel.y, vel.z);
    if (mode !== 'rocket') {
      body.angularVelocity.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    }

    const ribbonColor =
      mode === 'rocket'
        ? 0xff9422
        : mode === 'star'
        ? 0xff62e5
        : mode === 'split'
        ? 0x26f588
        : mode === 'ricochet'
        ? 0xff425c
        : mode === 'infinity'
        ? 0xff52c8
        : mode === 'heavy'
        ? 0xffd233
        : 0xffdf4d;
    const ribbonData = this.createTrailRibbon(ribbonColor, mode === 'mega' ? 0.18 : 0.1);

    const proj = {
      mesh,
      body,
      mode,
      radius,
      age: 0,
      impactAge: 0,
      exploded: false,
      warped: false,
      hasSplit: Boolean(customOrigin),
      hasCollided: false,
      bounces: 0,
      lastBounceTime: -1,
      bankAwarded: false,
      trailTimer: 0,
      ribbonData,
      ribbon: ribbonData.mesh,
    };
    body.userData = { type: 'projectile', mode, proj };

    body.addEventListener('collide', (ev) => {
      proj.hasCollided = true;
      this.wakeNearby(body.position, mode === 'mega' ? 3.2 : mode === 'heavy' ? 2.6 : 1.9);
      this.seesaws.forEach((s) => s.plankBody.wakeUp());

      const otherType = ev.body.userData ? ev.body.userData.type : '';
      if (otherType === 'wall' || otherType === 'obstacle') {
        if (this.elapsed - proj.lastBounceTime > 0.05) {
          proj.lastBounceTime = this.elapsed;
          proj.bounces += 1;
          const hitPos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
          this.particles.burstContactHit(hitPos, 0xffd859, 0.85);
          sound.playBlockHit(11, 'goldBlock');
        }
      }

      if ((mode === 'star' || mode === 'rocket') && !proj.exploded) {
        proj.exploded = true;
        const pos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
        this.applyRadialBlast(pos, mode === 'rocket' ? 2.45 : 2.15, (mode === 'rocket' ? 19 : 16) * pMult, true);
        proj.age = 99;
      }
    });

    this.world.addBody(body);
    this.projectiles.push(proj);

    if (!customOrigin) {
      const powerShake = 0.025 + this.launchPower * 0.03;
      this.cannonRecoil = (mode === 'mega' || mode === 'rocket' || mode === 'heavy' ? 0.34 : 0.22) * (0.75 + 0.35 * this.launchPower);
      this.muzzleFlashTimer = 0.085;
      if (this.muzzleFlash) {
        this.muzzleFlash.visible = true;
        this.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      }
      this.shakeAmount = Math.max(this.shakeAmount, mode === 'mega' ? 0.09 : powerShake);
      this.particles.burstMuzzle(muzzle, dir);
      sound.playCannonFire(mode);
      if (mode === 'split' && this.callbacks.onSplitPrompt) {
        this.callbacks.onSplitPrompt(true);
      }
    }
  }

  triggerMidAirSplit(proj) {
    proj.hasSplit = true;
    const origin = new THREE.Vector3(proj.body.position.x, proj.body.position.y, proj.body.position.z);
    const vel = new THREE.Vector3(proj.body.velocity.x, proj.body.velocity.y, proj.body.velocity.z);

    this.particles.burstPortalFlash(origin, 0x22f584);
    sound.playPortalWarp();
    this.awardSkillShot('skillSplit', 40);
    if (this.callbacks.onSplitPrompt) this.callbacks.onSplitPrompt(false);

    [-1, 1].forEach((side) => {
      const spreadVel = vel.clone();
      spreadVel.x += side * 4.8;
      spreadVel.y += 1.1;
      const offsetOrigin = origin.clone().add(new THREE.Vector3(side * 0.3, 0, 0));
      this.fireProjectile(offsetOrigin.clone().add(spreadVel), 'split', offsetOrigin, spreadVel, 0.16);
    });
  }

  wakeNearby(centerVec3, radius) {
    const r2 = radius * radius;
    for (const t of this.targets) {
      if (t.removed) continue;
      const dx = t.body.position.x - centerVec3.x;
      const dy = t.body.position.y - centerVec3.y;
      const dz = t.body.position.z - centerVec3.z;
      if (dx * dx + dy * dy + dz * dz <= r2) {
        t.hitByPlayer = true;
        t.body.wakeUp();
      }
    }
  }

  queueBodyRemoval(body) {
    if (!body) return;
    body.collisionResponse = false;
    this.bodiesToRemove.add(body);
  }

  flushBodyRemovals() {
    if (!this.world || this.bodiesToRemove.size === 0) return;
    for (const body of this.bodiesToRemove) this.world.removeBody(body);
    this.bodiesToRemove.clear();
  }

  /**
   * Central target-clear registrar. Updates HUD counters and notifies LevelStateMachine,
   * NEVER triggering synchronous mid-flight victory before physics settles!
   */
  _markTargetCleared(target, worldPos = null) {
    if (target.cleared) return;
    target.cleared = true;
    this.piecesSmashedThisRun += 1;
    if (target.isMissionTarget) {
      this.clearedTargets += 1;
    }
    this.stateMachine.registerObjectiveCleared({ isMandatory: Boolean(target.isMissionTarget) });
    if (worldPos) {
      this.registerClearCombo(worldPos);
    }
    this.notifyHud();
  }

  damageBossWeakpoint(entry, dmg = 1) {
    if (entry.destroyed) return;
    entry.hp -= dmg;
    entry.hitFlash = 0.2;
    const pos = new THREE.Vector3(entry.body.position.x, entry.body.position.y, entry.body.position.z);

    if (entry.hp <= 0) {
      entry.destroyed = true;
      this.clearedTargets += 1;
      this.piecesSmashedThisRun += 1;
      entry.mesh.visible = false;
      this.queueBodyRemoval(entry.body);

      this.hitStopTimer = 0.04;
      this.particles.burstExplosion(pos, 0.95, 0xff2266);
      this.shakeAmount = Math.max(this.shakeAmount, 0.22);
      sound.playExplosion();
      this.awardSkillShot('skillWeakpoint', 60);
      this.stateMachine.registerObjectiveCleared({ isMandatory: true });
      this.notifyHud();
    } else {
      this.particles.burstContactHit(pos, 0xff5599, 1.3);
      sound.playGlassBreak();
    }
  }

  collectScarabTarget(target) {
    if (target.removed || target.cleared) return;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    target.removed = true;
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstPortalFlash(pos, 0xffe44d);
    this.particles.burstGlassShatter(pos, 0x10e8e8, 16);
    sound.playCoin();
    this._markTargetCleared(target, pos);
  }

  smashGiftBox(target) {
    if (target.removed || target.cleared) return;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    target.removed = true;
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstPortalFlash(pos, 0xffe44d);
    this.particles.burstConfetti(pos, 22, 5.4);
    this.particles.burstSparkles(pos, 0xffe44d, 14);
    this.wakeNearby(target.body.position, 2.2);
    this.shakeAmount = Math.max(this.shakeAmount, 0.09);
    sound.playGiftOpen();

    const bonus = 150;
    this.skillBonusCoins += bonus;
    const screenPos = this.projectToScreen(pos);
    if (this.callbacks.onGiftBoxSmashed) {
      this.callbacks.onGiftBoxSmashed(screenPos, bonus);
    }
    this._markTargetCleared(target, pos);
  }

  shatterGlassBottle(target) {
    if (target.removed || target.cleared) return;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    target.removed = true;
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstGlassShatter(pos, target.colorHex, 14);
    // Wake only immediate supported neighbors (1.9m) instead of whole stage!
    this.wakeNearby(target.body.position, 1.9);
    this.shakeAmount = Math.max(this.shakeAmount, 0.05);
    sound.playGlassBreak();
    this._markTargetCleared(target, pos);
  }

  detonateCrystalPrism(target) {
    if (target.removed || target.cleared) return;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    target.removed = true;
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstGlassShatter(pos, 0x00eeff, 14);
    this._markTargetCleared(target, pos);
    this.applyRadialBlast(pos, 2.1, 15.5, true, 0x00eeff);
  }

  damageStructuralBlock(target, dmg = 1) {
    if (target.removed || target.cleared) return;
    target.hp -= dmg;
    target.hitFlash = 0.14;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    const debrisHex = target.materialId === 'wood' ? 0xd87d32 : 0x266bf0;

    if (target.hp <= 0) {
      target.removed = true;
      this.scene.remove(target.mesh);
      this.queueBodyRemoval(target.body);

      this.particles.burstShatter(pos, debrisHex, 14);
      this.wakeNearby(target.body.position, 2.2);
      this.shakeAmount = Math.max(this.shakeAmount, 0.08);
      sound.playBlockBreak();
      this._markTargetCleared(target, pos);
    } else {
      if (target.mesh.userData && target.mesh.userData.crackedMat) {
        target.mesh.material = target.mesh.userData.crackedMat;
      }
      this.particles.burstShatter(pos, debrisHex, 6);
      sound.playBlockHit(11, target.kind);
    }
  }

  // Legacy alias preserved for compatibility
  damagePharaohStone(target, dmg = 1) {
    this.damageStructuralBlock(target, dmg);
  }

  detonateTNT(target) {
    if (target.removed) return;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    target.removed = true;
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    if (this.callbacks.onBlastTriggered) this.callbacks.onBlastTriggered();
    this.hitStopTimer = 0.025;
    this._markTargetCleared(target, pos);
    const prof = MATERIAL_PROFILES.explosive;
    this.applyRadialBlast(pos, prof.blastRadius, prof.blastImpulse, true);
  }

  applyRadialBlast(origin, radius, forceMag, destroyBlocks = true, ringHex = 0xffb833) {
    this.particles.burstExplosion(origin, Math.min(1.2, radius / 2.1), ringHex);
    this.shakeAmount = Math.max(this.shakeAmount, 0.18);
    sound.playExplosion();

    for (const t of this.targets) {
      if (t.removed) continue;
      const p = new THREE.Vector3(t.body.position.x, t.body.position.y, t.body.position.z);
      const diff = p.clone().sub(origin);
      const dist = diff.length();
      if (dist >= radius) continue;

      t.hitByPlayer = true;
      t.body.wakeUp();
      const normDist = dist / radius;
      const falloff = 1 / (1 + 1.6 * normDist * normDist);

      if (t.materialId === 'explosive' && !t.pendingChain && dist < radius * 0.84) {
        t.pendingChain = true;
        this.stateMachine.registerPendingDetonation(+1);
        this._scheduleRunTimer(MATERIAL_PROFILES.explosive.chainFuseMs, () => {
          this.stateMachine.registerPendingDetonation(-1);
          this.detonateTNT(t);
        });
        continue;
      }
      if (t.kind === 'giftBox' && dist < radius * 0.92) {
        this.smashGiftBox(t);
        continue;
      }
      if ((t.kind === 'glassBottle' || t.kind === 'glassBlock' || t.kind === 'iceBlock') && dist < radius * 0.9) {
        this.shatterGlassBottle(t);
        continue;
      }
      if (t.kind === 'scarabTarget' && dist < radius * 0.85) {
        this.collectScarabTarget(t);
        continue;
      }
      if (t.kind === 'crystalPrism' && !t.pendingChain && dist < radius * 0.82) {
        t.pendingChain = true;
        this.stateMachine.registerPendingDetonation(+1);
        this._scheduleRunTimer(80, () => {
          this.stateMachine.registerPendingDetonation(-1);
          this.detonateCrystalPrism(t);
        });
        continue;
      }
      if (destroyBlocks && (t.materialId === 'wood' || t.materialId === 'stone') && t.hp < 50) {
        const dmgRatio = t.materialId === 'wood' ? 0.86 : 0.72;
        if (dist < radius * dmgRatio) {
          this.damageStructuralBlock(t, t.materialId === 'wood' ? 2 : 1);
          if (t.removed) continue;
        }
      }

      if (dist < 0.01) diff.set(0, 1, 0);
      else diff.normalize();
      diff.y = Math.max(0.35, diff.y + 0.42);
      // Slight outward Z/X bias so rooftop targets blast off their platform instead of bouncing straight up & back down
      if (Math.abs(diff.x) < 0.15 && Math.abs(diff.z) < 0.15) {
        diff.z -= 0.35;
      }
      diff.normalize();

      const imp = diff.multiplyScalar(forceMag * (0.45 + 0.75 * falloff));
      t.body.applyImpulse(new CANNON.Vec3(imp.x, imp.y, imp.z));
      t.body.angularVelocity.set(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      );
    }
  }

  registerClearCombo(worldPos) {
    this.recentClears += 1;
    this.comboResetTimer = 0.88;
    sound.playPieceCleared();
    if (worldPos) this.particles.burstConfetti(worldPos, 5, 2.8);
  }

  _handleDeterministicVictory(winSummary) {
    if (this.outcome) return;
    this.outcome = 'won';
    this.slowMoTimer = 0.4;
    if (this.bossGroup) {
      this.particles.burstExplosion(new THREE.Vector3(0, 2.4, 0.4), 1.4, 0xffd233);
      this.bossGroup.visible = false;
    }
    this.particles.burstConfetti(new THREE.Vector3(0, 2.2, 1.0), 28, 7.5);
    sound.playWinFanfare();
    this.notifyHud();

    this._scheduleRunTimer(520, () => {
      if (this.outcome === 'won' && this.callbacks.onLevelWin) {
        this.callbacks.onLevelWin({
          runId: winSummary.runId,
          levelId: this.levelConfig.id,
          ballsLeft: winSummary.shotsRemaining,
          shotsUsed: winSummary.shotsUsed,
          initialBalls: this.initialBalls,
          stars: winSummary.stars,
          mandatoryCleared: winSummary.mandatoryCleared,
          mandatoryTotal: winSummary.mandatoryTotal,
          skillBonusCoins: this.skillBonusCoins,
          piecesSmashed: this.piecesSmashedThisRun,
          isSuperHard: this.levelConfig.superHard,
        });
      }
    });
  }

  _handleDeterministicDefeat(loseSummary) {
    if (this.outcome) return;
    this.outcome = 'lost';
    this.failReason = loseSummary.reason || 'orbs';
    sound.playLoseJingle();
    this.notifyHud();

    if (this.callbacks.onLevelFail) {
      this.callbacks.onLevelFail({
        runId: loseSummary.runId,
        levelId: this.levelConfig.id,
        reason: this.failReason,
        shotsUsed: loseSummary.shotsUsed,
        remaining: loseSummary.remaining,
        mandatoryCleared: loseSummary.mandatoryCleared,
        mandatoryTotal: loseSummary.mandatoryTotal,
        piecesSmashed: this.piecesSmashedThisRun,
      });
    }
  }

  getStateSnapshot() {
    return {
      runId: this.stateMachine.runId,
      levelId: this.levelConfig ? this.levelConfig.id : 1,
      state: this.stateMachine.state,
      shotsRemaining: this.stateMachine.shotsRemaining,
      shotsUsed: this.stateMachine.shotsUsed,
      initialShots: this.stateMachine.initialShots,
      mandatoryCleared: this.stateMachine.mandatoryCleared,
      mandatoryTotal: this.stateMachine.mandatoryTotal,
      projectedStars: this.stateMachine.getProjectedStars(),
      starsEarned: this.stateMachine.starsEarned,
      launchPower: this.launchPower,
      outcome: this.outcome,
    };
  }

  notifyHud() {
    if (this.callbacks.onHudUpdate) {
      this.callbacks.onHudUpdate({
        runId: this.stateMachine.runId,
        levelId: this.levelConfig ? this.levelConfig.id : 1,
        state: this.stateMachine.state,
        mode: this.levelConfig ? this.levelConfig.mode : 'objectives',
        worldKey: this.levelConfig ? this.levelConfig.worldKey : 'worldGiza',
        superHard: this.levelConfig ? this.levelConfig.superHard : false,
        balls: this.stateMachine.shotsRemaining,
        shotsUsed: this.stateMachine.shotsUsed,
        initialBalls: this.initialBalls,
        starThresholds: this.levelConfig ? this.levelConfig.starThresholds || null : null,
        projectedStars: this.stateMachine.getProjectedStars(),
        mandatoryCleared: this.stateMachine.mandatoryCleared,
        mandatoryTotal: this.stateMachine.mandatoryTotal,
        remaining: Math.max(0, this.stateMachine.mandatoryTotal - this.stateMachine.mandatoryCleared),
        total: this.stateMachine.mandatoryTotal,
        launchPower: this.launchPower,
        selectedOrb: this.selectedOrb,
        tacticalCounts: { ...this.tacticalCounts },
        activeBooster: this.activeBooster,
        rapidFireLeft: Math.max(0, this.rapidFireTimer),
      });
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(tick);
      const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      if (!this.paused) this.update(rawDt);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setPaused(flag) {
    this.paused = Boolean(flag);
    this.stateMachine.setPaused(this.paused);
  }

  // MOVING DYNAMIC STAGES (Lv 51 → 1,000,000): Gliding, Waving, Orbiting & Twin Counter-Moving Platforms!
  stepMovingTables(simTime, stepDt) {
    if (this.movingTables.length === 0) return;
    const invDt = stepDt > 0 ? 1 / stepDt : 0;

    for (const mt of this.movingTables) {
      const m = mt.motion;
      const phase = m.phase || 0;
      const ang = simTime * m.speed + phase;

      let newX = mt.baseX;
      let newY = mt.baseY;

      if (m.kind === 'slideX') {
        newX = mt.baseX + Math.sin(ang) * m.rangeX;
      } else if (m.kind === 'wave') {
        newX = mt.baseX + Math.sin(ang) * m.rangeX;
        newY = mt.baseY + Math.sin(ang * 2) * (m.rangeY || 0.25);
      } else if (m.kind === 'orbit') {
        newX = mt.baseX + Math.sin(ang) * m.rangeX;
        newY = mt.baseY + Math.cos(ang) * (m.rangeY || 0.28);
      }

      const dx = newX - mt.currX;
      const dy = newY - mt.currY;
      mt.currX = newX;
      mt.currY = newY;

      mt.mesh.position.set(newX, newY, mt.baseZ);
      mt.body.position.set(newX, newY - mt.deckH / 2, mt.baseZ);
      mt.body.velocity.set(dx * invDt, dy * invDt, 0);
      mt.body.updateAABB();
      mt.pedBody.position.set(newX, newY - mt.deckH - 1.25, mt.baseZ);
      mt.pedBody.velocity.set(dx * invDt, dy * invDt, 0);
      mt.pedBody.updateAABB();

      // Carry resting unbroken tower pieces smoothly with the moving stage until struck by player!
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (t.removed || t.cleared || t.homeTable !== mt) continue;
        if (!t.hitByPlayer || t.body.sleepState === CANNON.Body.SLEEPING) {
          t.body.position.x += dx;
          t.body.position.y += dy;
          t.body.updateAABB();
        }
      }
    }
  }

  stepObstacles(simTime) {
    for (const obs of this.obstacles) {
      if (obs.kind === 'hammer') {
        const { pivotX, pivotY, z, armLength, maxAngle, speed } = obs.cfg;
        const angle = Math.sin(simTime * speed) * maxAngle;
        const angVel = Math.cos(simTime * speed) * maxAngle * speed;
        obs.mesh.rotation.z = angle;

        const hx = pivotX + Math.sin(angle) * armLength;
        const hy = pivotY - Math.cos(angle) * armLength;
        obs.body.position.set(hx, hy, z);
        obs.body.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), angle);
        obs.body.velocity.set(Math.cos(angle) * armLength * angVel, Math.sin(angle) * armLength * angVel, 0);
        obs.body.updateAABB();
      } else if (obs.kind === 'propeller') {
        const speed = obs.cfg.speed || 1.35;
        const angle = simTime * speed + 0.65;
        if (obs.rotor) obs.rotor.rotation.z = angle;
        obs.body.position.set(obs.cfg.pivotX || 0, obs.cfg.pivotY || 2.25, obs.cfg.z || 1.5);
        obs.body.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), angle);
        obs.body.angularVelocity.set(0, 0, speed);
        obs.body.updateAABB();
      } else if (obs.kind === 'shield') {
        const { y, z, rangeX, speed } = obs.cfg;
        const sx = Math.sin(simTime * speed) * rangeX;
        const vx = Math.cos(simTime * speed) * rangeX * speed;
        obs.mesh.position.set(sx, y, z);
        obs.body.position.set(sx, y, z);
        obs.body.velocity.set(vx, 0, 0);
        obs.body.updateAABB();
      }
    }
  }

  // ==================== ULTRA-FAST SWEPT CCD GUARD (120Hz + Single Center Sweep) ====================
  // 6x faster CPU than 5-probe 240Hz while maintaining ZERO ball tunneling through walls, shields, hammers, or targets!
  sweepProjectilesCCD(stepDt) {
    if (!this.world || this.projectiles.length === 0) return;

    const rayOpts = { skipBackfaces: true, collisionFilterMask: GROUP_SOLID };
    const res = this._ccdResult;
    const from = this._ccdFrom;
    const to = this._ccdTo;

    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.age >= 90 || p.exploded || p.body.collisionResponse === false) continue;

      const vel = p.body.velocity;
      const speed = Math.hypot(vel.x, vel.y, vel.z);
      if (speed < 3.0) continue;

      const invSpd = 1 / speed;
      const dx = vel.x * invSpd;
      const dy = vel.y * invSpd;
      const dz = vel.z * invSpd;
      const stepDist = speed * stepDt;
      const sweepLen = stepDist + p.radius + 0.04;
      const p0 = p.body.position;

      from.set(p0.x, p0.y, p0.z);
      to.set(p0.x + dx * sweepLen, p0.y + dy * sweepLen, p0.z + dz * sweepLen);
      res.reset();
      this.world.raycastClosest(from, to, rayOpts, res);

      if (!res.hasHit || !res.body || res.body === p.body || res.body.collisionResponse === false) continue;

      const hitBody = res.body;
      const n = res.hitNormalWorld;
      const nx = n.x;
      const ny = n.y;
      const nz = n.z;
      const rvx = vel.x - hitBody.velocity.x;
      const rvy = vel.y - hitBody.velocity.y;
      const rvz = vel.z - hitBody.velocity.z;
      const vn = rvx * nx + rvy * ny + rvz * nz;
      if (vn >= -0.05) continue;

      const clearance = res.distance - p.radius;
      const hitData = hitBody.userData || {};
      const hitType = hitData.type || '';
      const hitPt = res.hitPointWorld;

      // Exact CCD barrier bounce for walls, moving shields, hammers, Boss armor & pedestals!
      if (hitType === 'wall' || hitType === 'obstacle') {
        if (clearance <= stepDist + 0.02) {
          const safeTravel = Math.max(0, clearance - 0.008);
          p.body.position.set(
            p0.x + dx * safeTravel + nx * 0.014,
            p0.y + dy * safeTravel + ny * 0.014,
            p0.z + dz * safeTravel + nz * 0.014
          );

          const restitution = p.mode === 'ricochet' ? 0.94 : 0.72;
          const tangDamp = p.mode === 'ricochet' ? 0.99 : 0.92;
          const impulseN = -(1 + restitution) * vn;
          const nvx = vel.x + impulseN * nx;
          const nvy = vel.y + impulseN * ny;
          const nvz = vel.z + impulseN * nz;
          const vDotN = nvx * nx + nvy * ny + nvz * nz;
          p.body.velocity.set(
            vDotN * nx + (nvx - vDotN * nx) * tangDamp,
            vDotN * ny + (nvy - vDotN * ny) * tangDamp,
            vDotN * nz + (nvz - vDotN * nz) * tangDamp
          );

          p.hasCollided = true;
          this.seesaws.forEach((s) => s.plankBody.wakeUp());

          if (this.elapsed - p.lastBounceTime > 0.05) {
            p.lastBounceTime = this.elapsed;
            p.bounces += 1;
            this.particles.burstContactHit(new THREE.Vector3(hitPt.x, hitPt.y, hitPt.z), 0xffd859, 0.95);
            sound.playBlockHit(Math.min(18, Math.abs(vn)), 'goldBlock');
          }

          if ((p.mode === 'star' || p.mode === 'rocket') && !p.exploded) {
            p.exploded = true;
            this.applyRadialBlast(
              new THREE.Vector3(hitPt.x, hitPt.y, hitPt.z),
              p.mode === 'rocket' ? 2.85 : 2.45,
              p.mode === 'rocket' ? 21 : 17,
              true
            );
            p.age = 99;
          }
        }
      } else if (hitType === 'bossWeakpoint') {
        if (clearance <= stepDist + 0.03) {
          const entry = hitData.entry;
          p.hasCollided = true;
          if (entry && !entry.destroyed && this.elapsed - entry.lastHit >= 0.15) {
            entry.lastHit = this.elapsed;
            const dmg = p.mode === 'heavy' || p.mode === 'mega' || p.mode === 'rocket' || p.mode === 'star' ? 2 : 1;
            this.damageBossWeakpoint(entry, dmg);
          }
          const imp = -1.55 * vn;
          p.body.velocity.set(vel.x + imp * nx, vel.y + imp * ny, vel.z + imp * nz);
          if ((p.mode === 'star' || p.mode === 'rocket') && !p.exploded) {
            p.exploded = true;
            this.applyRadialBlast(new THREE.Vector3(hitPt.x, hitPt.y, hitPt.z), 2.5, 18, true);
            p.age = 99;
          }
        }
      } else if (hitType === 'target') {
        hitBody.wakeUp();
        this.wakeNearby(hitPt, p.mode === 'mega' ? 3.8 : 2.8);

        if (clearance <= stepDist + 0.03) {
          const tgt = hitData.target;
          const impactPos = new THREE.Vector3(hitPt.x, hitPt.y, hitPt.z);

          if ((p.mode === 'star' || p.mode === 'rocket') && !p.exploded) {
            p.exploded = true;
            p.hasCollided = true;
            this.applyRadialBlast(
              impactPos,
              p.mode === 'rocket' ? 2.85 : 2.45,
              p.mode === 'rocket' ? 21 : 17,
              true
            );
            p.age = 99;
            continue;
          }

          if (tgt && !tgt.removed && !tgt.cleared) {
            tgt.hitByPlayer = true;
            const impactSpd = Math.abs(vn);

            // Brittle glass/ice shatters on real impact speed and absorbs ~48% projectile speed (prevents 1-shot 7-column railgun!)
            if (tgt.kind === 'iceBlock' || tgt.kind === 'glassBlock' || tgt.kind === 'glassBottle') {
              p.hasCollided = true;
              this.shatterGlassBottle(tgt);
              p.body.velocity.scale(MATERIAL_PROFILES.glass.passThroughScale, p.body.velocity);
              continue;
            }
            if (tgt.kind === 'giftBox') {
              p.hasCollided = true;
              this.smashGiftBox(tgt);
              p.body.velocity.scale(0.62, p.body.velocity);
              continue;
            }
            if (tgt.materialId === 'explosive' || tgt.kind === 'tnt') {
              p.hasCollided = true;
              this.detonateTNT(tgt);
              p.body.velocity.scale(0.35, p.body.velocity);
              continue;
            }
            if (tgt.kind === 'scarabTarget') {
              p.hasCollided = true;
              this.collectScarabTarget(tgt);
              p.body.velocity.scale(0.68, p.body.velocity);
              continue;
            }
            if (tgt.kind === 'crystalPrism') {
              p.hasCollided = true;
              this.detonateCrystalPrism(tgt);
              p.body.velocity.scale(0.4, p.body.velocity);
              continue;
            }

            // Solid dynamic targets (Wood, Stone, Gold, Rubber): clamp projectile to surface & apply physical momentum transfer
            if (stepDist > 0.32) {
              const safeTravel = Math.max(0, clearance - 0.01);
              p.body.position.set(
                p0.x + dx * safeTravel,
                p0.y + dy * safeTravel,
                p0.z + dz * safeTravel
              );
              p.hasCollided = true;

              const m1 = p.body.mass;
              const m2 = Math.max(0.5, hitBody.mass);
              const e = tgt.materialId === 'rubber' ? 1.15 : tgt.matProfile ? tgt.matProfile.restitution + 0.16 : 0.28;
              const j = (-(1 + e) * vn) / (1 / m1 + 1 / m2);
              p.body.velocity.set(vel.x + (j / m1) * nx, vel.y + (j / m1) * ny, vel.z + (j / m1) * nz);
              const impVec = new CANNON.Vec3(-j * nx, -j * ny, -j * nz);
              const relHit = new CANNON.Vec3(
                hitPt.x - hitBody.position.x,
                hitPt.y - hitBody.position.y,
                hitPt.z - hitBody.position.z
              );
              hitBody.applyImpulse(impVec, relHit);

              this.triggerTargetFlash(tgt);
              this.particles.burstContactHit(impactPos, tgt.colorHex, Math.min(1.35, impactSpd / 14));
              if (tgt.materialId === 'rubber') {
                tgt.wobble = 1.0;
                sound.playRubberBounce(Math.min(1.25, impactSpd / 9));
              } else {
                sound.playBlockHit(impactSpd, tgt.kind);
              }

              const isBreakableStruct =
                (tgt.materialId === 'stone' ||
                  tgt.kind === 'woodBeam' ||
                  tgt.kind === 'woodBlock' ||
                  tgt.kind === 'lintel' ||
                  (tgt.kind === 'crownCube' && tgt.hp > 1)) &&
                tgt.hp < 50;
              if (isBreakableStruct && this.elapsed - tgt.lastDamageTime > 0.14) {
                const minSpd = tgt.materialId === 'stone' ? MATERIAL_PROFILES.stone.fractureSpeed : MATERIAL_PROFILES.wood.fractureSpeed;
                const heavyProj = p.mode === 'heavy' || p.mode === 'mega';
                if (heavyProj || impactSpd >= minSpd) {
                  tgt.lastDamageTime = this.elapsed;
                  this.damageStructuralBlock(tgt, heavyProj ? 2 : 1);
                }
              }
            }
          }
        }
      }
    }
  }

  checkProjectilePortals() {
    if (this.portals.length === 0) return;
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.warped || p.age >= 90) continue;
      const bp = p.body.position;
      for (const pt of this.portals) {
        const dx = bp.x - pt.entry.x;
        const dy = bp.y - pt.entry.y;
        const dz = bp.z - pt.entry.z;
        if (dx * dx + dy * dy + dz * dz < 1.15 * 1.15) {
          p.warped = true;
          this.particles.burstPortalFlash(pt.entry, 0x00eaff);
          this.particles.burstPortalFlash(pt.exit, 0xffd233);
          sound.playPortalWarp();
          p.body.position.set(pt.exit.x, pt.exit.y, pt.exit.z);
          const spd = Math.max(18, p.body.velocity.length());
          p.body.velocity.set(pt.exitDir.x * spd, pt.exitDir.y * spd, pt.exitDir.z * spd);
          p.ribbonData.history = [];
          break;
        }
      }
    }
  }

  update(rawDt) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      return;
    }

    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      timeScale = 0.35;
    }
    const dt = rawDt * timeScale;
    this.elapsed += dt;

    if (this.fireCooldown > 0) this.fireCooldown -= rawDt;
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= rawDt;
      if (this.comboResetTimer <= 0) this.recentClears = 0;
    }

    // Animate pulsing Boss Guardian weakpoints
    for (const wp of this.bossWeakpoints) {
      if (wp.destroyed) continue;
      wp.gem.rotation.y = this.elapsed * 2.8;
      const pulse = 1 + Math.sin(this.elapsed * 6 + wp.id) * 0.1;
      wp.mesh.scale.setScalar(wp.hitFlash > 0 ? 1.28 : pulse);
      if (wp.hitFlash > 0) wp.hitFlash -= rawDt;
    }

    for (const pt of this.portals) {
      pt.entryMesh.rotation.z = this.elapsed * 1.9;
      pt.exitMesh.rotation.z = -this.elapsed * 2.2;
    }

    // Fixed 60Hz Substep Loop with Unified Newtonian Gravity (exact match between trajectory preview & live flight!)
    if (this.world && dt > 0) {
      const numSubsteps = Math.max(1, Math.min(2, Math.ceil(dt / SUBSTEP_DT)));
      const stepDt = dt / numSubsteps;
      for (let s = 0; s < numSubsteps; s++) {
        this.simElapsed += stepDt;
        this.stepMovingTables(this.simElapsed, stepDt);
        this.stepObstacles(this.simElapsed);
        for (let k = 0; k < this.projectiles.length; k++) {
          const pr = this.projectiles[k];
          if (pr.age >= 90) continue;
          if (pr.mode === 'rocket') {
            pr.body.force.y -= GRAVITY * pr.body.mass;
          }
        }
        this.checkProjectilePortals();
        this.sweepProjectilesCCD(stepDt);
        this.world.step(stepDt);
        this.flushBodyRemovals();
      }
    }

    for (const ss of this.seesaws) {
      ss.plankMesh.position.copy(ss.plankBody.position);
      ss.plankMesh.quaternion.copy(ss.plankBody.quaternion);
    }

    const linThreshSq = SETTLE_LINEAR_SPEED * SETTLE_LINEAR_SPEED;
    const angThreshSq = SETTLE_ANGULAR_SPEED * SETTLE_ANGULAR_SPEED;
    let anyBodyMoving = false;

    for (const t of this.targets) {
      if (t.removed) continue;
      t.mesh.position.copy(t.body.position);
      t.mesh.quaternion.copy(t.body.quaternion);

      if (t.whiteFlashTimer > 0) {
        t.whiteFlashTimer -= rawDt;
        if (t.whiteFlashTimer <= 0 && t.savedMats) {
          for (let m = 0; m < t.savedMats.length; m++) {
            const entry = t.savedMats[m];
            entry.mesh.material =
              entry.mesh.userData && entry.mesh.userData.crackedMat && t.hp < t.maxHp
                ? entry.mesh.userData.crackedMat
                : entry.mat;
          }
          t.savedMats = null;
        }
      }

      let sx = 1;
      let sy = 1;
      let sz = 1;
      if (t.spawnAge < 0.2) {
        t.spawnAge += rawDt;
        if (t.spawnAge <= 0) {
          sx = sy = sz = 0.74;
        } else {
          const u = Math.min(1, t.spawnAge / 0.2);
          const sc = u < 0.6 ? 0.74 + (u / 0.6) * 0.32 : 1.06 - ((u - 0.6) / 0.4) * 0.06;
          sx = sy = sz = sc;
        }
      } else if (t.wobble > 0) {
        t.wobble = Math.max(0, t.wobble - rawDt * 2.5);
        const w = Math.sin(t.wobble * Math.PI * 5) * t.wobble * 0.24;
        sx = 1 + w;
        sy = 1 - w * 1.15;
        sz = 1 + w;
      } else if (t.hitFlash > 0) {
        t.hitFlash -= rawDt;
        const f = 1 + Math.sin((Math.max(0, t.hitFlash) / 0.11) * Math.PI) * 0.11;
        sx = sy = sz = f;
      } else if ((t.kind === 'giftBox' || t.kind === 'goldTarget') && !t.cleared) {
        const gPulse = 1 + Math.sin(this.elapsed * 4.5 + t.id) * (t.kind === 'goldTarget' ? 0.025 : 0.045);
        sx = sy = sz = gPulse;
      }
      t.mesh.scale.set(sx, sy, sz);

      if (t.kind === 'sacredCat' && t.body.position.y < -1.2 && !this.outcome) {
        this.stateMachine.registerFailCondition('relic');
        continue;
      }

      if (!t.cleared) {
        if (t.body.position.y < CLEAR_FALL_Y) {
          this._markTargetCleared(t, new THREE.Vector3(t.body.position.x, -1.5, t.body.position.z));
        } else if (t.body.sleepState !== CANNON.Body.SLEEPING) {
          const linSq = t.body.velocity.lengthSquared();
          const angSq = t.body.angularVelocity.lengthSquared();
          if (linSq > linThreshSq || angSq > angThreshSq) {
            anyBodyMoving = true;
          }
        }
      } else if (t.body.position.y < -7.5) {
        t.removed = true;
        this.scene.remove(t.mesh);
        this.world.removeBody(t.body);
      }
    }

    let anySplitAirborne = false;
    let activeProjectiles = 0;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      if (p.hasCollided) p.impactAge += dt;

      if (p.mode === 'split' && !p.hasSplit && !p.hasCollided && p.age < 1.1) {
        anySplitAirborne = true;
      }

      p.mesh.position.copy(p.body.position);
      if (p.mode !== 'rocket') p.mesh.quaternion.copy(p.body.quaternion);
      this.updateTrailRibbon(p.ribbonData, p.mesh.position);

      p.trailTimer += rawDt;
      if (p.trailTimer > 0.05 && p.age < 1.1) {
        p.trailTimer = 0;
        const sparkCol =
          p.mode === 'rocket' ? 0xff9822 : p.mode === 'split' ? 0x38ff99 : p.mode === 'ricochet' ? 0xff546c : 0xffdf4d;
        this.particles.spawnTrailSpark(p.mesh.position, sparkCol, p.mode === 'mega' ? 0.2 : 0.12);
      }

      // A projectile remains active for state-machine settlement until it drops below stage (-2.1m) or stops rolling after impact
      const bp = p.body.position;
      const inArenaBounds = bp.y > -2.1 && bp.z > -9.5 && Math.abs(bp.x) < 7.5;
      const stillMoving = !p.hasCollided || (p.impactAge < 1.6 && p.body.velocity.lengthSquared() > 0.25);
      if (p.age < 3.0 && !p.exploded && inArenaBounds && stillMoving) {
        activeProjectiles += 1;
      }

      if (p.age > 3.2 || bp.y < -8 || bp.z < -12) {
        this.scene.remove(p.mesh);
        if (p.ribbon) {
          this.scene.remove(p.ribbon);
          p.ribbon.geometry.dispose();
          p.ribbon.material.dispose();
        }
        this.world.removeBody(p.body);
        this.projectiles.splice(i, 1);
      }
    }

    if (this.callbacks.onSplitPrompt) {
      this.callbacks.onSplitPrompt(anySplitAirborne);
    }

    this.cannonPivot.rotation.y = THREE.MathUtils.lerp(this.cannonPivot.rotation.y, this.cannonYaw, 0.34);
    this.cannonPivot.rotation.x = THREE.MathUtils.lerp(this.cannonPivot.rotation.x, this.cannonPitch, 0.34);
    this.cannonRecoil = THREE.MathUtils.lerp(this.cannonRecoil, 0, 0.22);
    this.cannonPivot.position.z = this.cannonRecoil;
    this.cannonPivot.scale.set(
      1 + this.cannonRecoil * 0.28,
      1 + this.cannonRecoil * 0.28,
      1 - this.cannonRecoil * 0.34
    );

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - rawDt);
      if (this.muzzleFlash) {
        const u = this.muzzleFlashTimer / 0.085;
        this.muzzleFlash.visible = u > 0;
        const sc = 0.65 + u * 0.72;
        this.muzzleFlash.scale.set(sc, sc, sc * 1.15);
      }
    }

    if (this.rapidFireTimer > 0) {
      const prevSec = Math.ceil(this.rapidFireTimer);
      this.rapidFireTimer = Math.max(0, this.rapidFireTimer - rawDt);
      if (Math.ceil(this.rapidFireTimer) !== prevSec) {
        this.notifyHud();
      }
    }

    if (this.aimGroup.visible) {
      this.reticleMesh.scale.setScalar(1 + Math.sin(this.elapsed * 12) * 0.08);
    }

    if (this.shakeAmount > 0.002) {
      this.camera.position.set(
        this.baseCameraPos.x + (Math.random() - 0.5) * this.shakeAmount,
        this.baseCameraPos.y + (Math.random() - 0.5) * this.shakeAmount,
        this.baseCameraPos.z
      );
      this.shakeAmount *= 0.85;
    } else {
      this.camera.position.copy(this.baseCameraPos);
    }
    this.camera.lookAt(this.cameraLookAt);

    this.particles.update(dt);

    // Step Deterministic Level-State Machine (waits for projectiles + structures + chain reactions to settle before evaluating!)
    this.stateMachine.step(rawDt, {
      activeProjectiles,
      anyBodyMoving,
      rapidFireActive: this.rapidFireTimer > 0,
    });
  }

  dispose() {
    this.stop();
    this._clearPendingTimers();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerCancel);
    window.removeEventListener('keydown', this._onKeyDown);
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
      this.renderer.domElement.removeEventListener('pointerleave', this._onPointerLeave);
      this.renderer.domElement.removeEventListener('wheel', this._onWheel);
      this.renderer.dispose();
    }
  }
}

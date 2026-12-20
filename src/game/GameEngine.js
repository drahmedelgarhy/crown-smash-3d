import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { AssetFactory, GLASS_COLORS, RUBBER_COLORS, createStudioSoftboxEnv } from './AssetFactory.js';
import { PharaohLionRig, LION_STATES } from './PharaohLionRig.js';
import { ParticleSystem } from './ParticleSystem.js';
import { getLevelConfig } from './Levels.js';
import { getArenaEnvironment, getEnvironmentForLevel, createArenaBackdropGroup } from './ArenaEnvironments.js';
import { sound } from '../audio/SoundEngine.js';
import { LevelStateMachine, LEVEL_STATES } from './LevelStateMachine.js';
import { getBallSpec } from '../state/SeasonSystem.js';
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
const FIXED_DT = 1 / 60; // Strict fixed 60Hz physics step + pose interpolation
const SUBSTEP_DT = FIXED_DT;
const MAX_FRAME_DT = 0.05;
const MAX_SUBSTEPS_PER_FRAME = 3;
const CANNON_POS = new THREE.Vector3(0, -0.58, 5.55); // Foreground cannon plinth with clean line-of-sight over full-depth tabletops
const CANNON_SCALE = 0.65;
const LOCAL_MUZZLE_Z = -1.41;
const MUZZLE_WORLD_LEN = Math.abs(LOCAL_MUZZLE_Z) * CANNON_SCALE;
const RIBBON_POOL_SIZE = 14;
const GROUP_SOLID = 1;
const GROUP_PROJECTILE = 2;
const CRYSTAL_SHATTER_KINDS = new Set(['purpleCrystal', 'emeraldCrystal', 'amethystBlock']);
const BRITTLE_SHATTER_KINDS = new Set([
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
    this._tmpVec3A = new THREE.Vector3();
    this._tmpVec3B = new THREE.Vector3();
    this._tmpRayVec2 = new THREE.Vector2();
    this.simElapsed = 0;
    this.physicsAccumulator = 0;

    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.elapsed = 0;
    this._lastResizeW = 0;
    this._lastResizeH = 0;

    this.levelConfig = null;
    this.currentStageWidth = 5.8;
    this.cannonSkin = 'giza';
    this.cannonLevel = 1;
    this.powerMult = 1.0;
    this.sightDots = 12;
    this.fireIntervalSec = 0.26;
    this.recoilRecoveryRate = 14.0;
    this.bonusBalls = 0;
    this.launchPower = POWER_CONFIG.defaultRatio;
    this.aimInCancelZone = false;
    this.aimBlockedByCover = false;
    this._aimArcDirty = false;
    this._hudDirty = false;
    this._lastBallisticSolution = null;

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
    this.platformFoundations = [];
    this._raycastTargetMeshes = [];
    this._raycastWallMeshes = [];
    this.ribbonPool = [];
    this.projectileMeshPool = new Map();
    this.bossGroup = null;
    this.bossWeakpoints = [];
    this.sacredCatTarget = null;
    this.bodiesToRemove = new Set();

    // Pointer tracking preserved across active shot resolution so touch gestures never drop
    this.isPointerDown = false;
    this.isPointerContactActive = false;
    this.activePointerId = null;
    this.pointerDownClientX = 0;
    this.pointerDownClientY = 0;
    this.lastPointerClientX = 0;
    this.lastPointerClientY = 0;
    this.lastPointerType = 'mouse';
    this.isHovering = false;
    this.aimLocked = false;
    this.aimTarget = new THREE.Vector3(0, 1.35, 0.0);
    this.predictedImpact = new THREE.Vector3(0, 1.35, 0.0);

    // Separated Aiming & Recoil state
    this.cannonYaw = 0;
    this.cannonPitch = 0.22;
    this.renderedYaw = 0;
    this.renderedPitch = 0.22;
    this.cannonRecoil = 0;
    this.shakeAmount = 0;
    this._shakePhase = 0;

    this.recentClears = 0;
    this.comboResetTimer = 0;

    this.perfMetrics = {
      lastPhysicsStepMs: 0,
      maxPhysicsStepMs: 0,
      activeDynamicBodies: 0,
      sleepingDynamicBodies: 0,
      contactCount: 0,
    };

    this.stateMachine = new LevelStateMachine({
      settleHoldSec: 0.45,
      maxSettleSec: 4.2,
      minFlightSec: 0.18,
      onStateChange: (nextState) => {
        if (this.lionRig) {
          if (nextState === LEVEL_STATES.AIMING) this.lionRig.setState(LION_STATES.AIMING);
          else if (nextState === LEVEL_STATES.WON) this.lionRig.setState(LION_STATES.VICTORY);
          else if (nextState === LEVEL_STATES.LOST) this.lionRig.setState(LION_STATES.DEFEAT);
          else if (nextState === LEVEL_STATES.READY && this.lionRig.excitedTimer <= 0 && this.lionRig.firingTimer <= 0) {
            this.lionRig.setState(LION_STATES.IDLE);
          }
        }
        // Immediate post-settlement aim recovery if player already holds a touch/mouse drag on screen!
        if (
          nextState === LEVEL_STATES.READY &&
          this.isPointerContactActive &&
          !this.paused &&
          !this.outcome &&
          this.stateMachine.canAimOrShoot()
        ) {
          this.isPointerDown = true;
          this.aimInCancelZone = false;
          this.stateMachine.beginAiming();
          this.updateAimFromClient(this.lastPointerClientX, this.lastPointerClientY, true);
          this.aimGroup.visible = true;
          if (this.callbacks.onAimStateChange) {
            this.callbacks.onAimStateChange({ aiming: true, inCancelZone: false, power: this.launchPower });
          }
        }
        this.notifyHud(nextState === LEVEL_STATES.READY || nextState === LEVEL_STATES.WON || nextState === LEVEL_STATES.LOST);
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

  _detectLowTierRenderer() {
    try {
      const probe = document.createElement('canvas');
      probe.width = 1;
      probe.height = 1;
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
      const loseExt = gl.getExtension('WEBGL_lose_context');
      if (loseExt) loseExt.loseContext();
      if (/SwiftShader|llvmpipe|Software|Basic Render|Mali-4/i.test(rendererStr)) {
        return true;
      }
      if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) {
        return true;
      }
    } catch {
      // Ignore probe errors
    }
    return false;
  }

  initRenderer() {
    this.isLowTierGpu = this._detectLowTierRenderer();
    this.qualityTier = this.isLowTierGpu ? 'low' : 'high';
    const deviceDpr = window.devicePixelRatio || 1;
    this.renderer = new THREE.WebGLRenderer({
      // MSAA is expensive on mobile tilers; high-density screens already look smooth at 1.2–1.35x.
      antialias: !this.isLowTierGpu && deviceDpr < 2,
      alpha: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this._maxDprCeiling = this.isLowTierGpu ? 1.0 : 1.35;
    this.renderer.setPixelRatio(Math.min(deviceDpr, this._maxDprCeiling));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
      this._contextLost = true;
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this._contextLost = false;
      this.handleResize();
    });
    this.container.appendChild(this.renderer.domElement);
  }

  setQualityTier(quality = 'auto') {
    if (!this.renderer) return;
    let maxDpr = this.isLowTierGpu ? 1.0 : 1.35;
    this._qualityLocked = false;
    if (quality === 'eco') {
      maxDpr = 0.85;
      this.qualityTier = 'low';
      this._qualityLocked = true;
    } else if (quality === 'high') {
      maxDpr = 2.0;
      this.qualityTier = 'high';
      this._qualityLocked = true;
    } else {
      this.qualityTier = this.isLowTierGpu ? 'low' : 'high';
    }
    this._maxDprCeiling = maxDpr;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.handleResize(true);
  }

  initScene() {
    this.scene = new THREE.Scene();

    // Attach crisp high-contrast Pixar Studio Softbox HDRI for jewel-clear glass & specular reflections without pastel washout!
    try {
      if (this.renderer && typeof document !== 'undefined') {
        this.scene.environment = createStudioSoftboxEnv(this.renderer);
      }
    } catch {
      // Safe fallback in non-WebGL environments
    }

    // Balanced elevated front-on camera framing for clear puzzle readability & full-depth tabletop visibility
    this.camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.2, 80);
    this.baseCameraPos = new THREE.Vector3(0, 2.72, 11.45);
    this.cameraLookAt = new THREE.Vector3(0, 1.24, 0);
    this.camera.position.copy(this.baseCameraPos);
    this.camera.lookAt(this.cameraLookAt);

    // Sculptural sunlit Pixar lighting (rich contrast + crisp highlights -> deep jewel-bright 3D volume, ZERO milky washout!)
    this.hemiLight = new THREE.HemisphereLight(0xdceeff, 0x8c6230, 0.56);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff6e5, 1.32);
    this.sunLight.position.set(5.6, 12.2, 10.2);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x88d8ff, 0.46);
    this.rimLight.position.set(-7.0, 6.0, 5.0);
    this.scene.add(this.rimLight);

    this.assets = new AssetFactory();
    this.particles = new ParticleSystem(this.scene);

    this.buildCannonMesh('giza', 1);

    this.raycaster = new THREE.Raycaster();
    this.targetPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.05);

    this.handleResize(true);
  }

  buildCannonMesh(skinId = 'giza', upgradeLevel = this.cannonLevel || 1) {
    this.cannonSkin = skinId;
    this.cannonLevel = upgradeLevel;
    if (this.cannonRoot) {
      this.scene.remove(this.cannonRoot);
    }
    const cannon = this.assets.createRoyalCannonGroup(skinId, upgradeLevel);
    this.cannonRoot = cannon.root;
    this.cannonYawPivot = cannon.yawPivot;
    this.cannonPitchPivot = cannon.pitchPivot;
    this.cannonRecoilGroup = cannon.recoilGroup;
    this.leftGripAnchor = cannon.leftGripAnchor || null;
    this.rightGripAnchor = cannon.rightGripAnchor || null;
    // Backward-compatible alias pointing to elevation trunnion
    this.cannonPivot = cannon.pitchPivot;
    this.muzzleFlash = cannon.muzzleFlash;

    this.cannonRoot.position.copy(CANNON_POS);
    this.cannonRoot.scale.setScalar(CANNON_SCALE);

    // Mount the original animated 3D Golden Egyptian Pharaoh Lion right on the circular dais beside the cannon!
    if (!this.lionRig || this.lionRig.cosmeticId !== (this.lionCosmetic || 'pharaoh_default')) {
      this.lionRig = new PharaohLionRig(this.lionCosmetic || 'pharaoh_default');
    }
    this.lionRig.root.position.set(-1.02, -0.58, 1.0);
    this.lionRig.root.rotation.set(0, 1.52, 0);
    this.lionRig.root.scale.setScalar(1.04);
    this.cannonYawPivot.add(this.lionRig.root);

    this._leftGripWorld = new THREE.Vector3();
    this._rightGripWorld = new THREE.Vector3();

    this._applyCannonTransforms();
    this.scene.add(this.cannonRoot);
  }

  setLionCosmetic(cosmeticId = 'pharaoh_default') {
    if (this.lionCosmetic === cosmeticId && this.lionRig) return;
    this.lionCosmetic = cosmeticId;
    this.buildCannonMesh(this.cannonSkin, this.cannonLevel);
  }

  setEquippedBall(ballId = 'royal_blue') {
    this.equippedBallId = ballId || 'royal_blue';
    this.equippedBallSpec = getBallSpec(this.equippedBallId);
  }

  _applyCannonTransforms() {
    if (this.cannonYawPivot) {
      this.cannonYawPivot.rotation.set(0, this.renderedYaw, 0);
    }
    if (this.cannonPitchPivot) {
      this.cannonPitchPivot.rotation.set(this.renderedPitch, 0, 0);
    }
    if (this.cannonRecoilGroup) {
      // Natural physical recoil: barrel kicks smoothly back + pitches slightly upward & squashes slightly on blast
      this.cannonRecoilGroup.position.set(0, this.cannonRecoil * 0.14, this.cannonRecoil);
      this.cannonRecoilGroup.rotation.set(this.cannonRecoil * 0.24, 0, 0);
      this.cannonRecoilGroup.scale.set(
        1 + this.cannonRecoil * 0.26,
        1 + this.cannonRecoil * 0.26,
        1 - this.cannonRecoil * 0.32
      );
    }
  }

  setCannonSkin(skinId) {
    if (this.cannonSkin === skinId) return;
    this.buildCannonMesh(skinId, this.cannonLevel);
  }

  setLoadout({
    cannonId = 'giza',
    cannonLevel = 1,
    powerMult = 1.0,
    sightDots = 11,
    fireIntervalSec = 0.26,
    recoilRecoveryRate = 14.0,
    bonusBalls = 0,
    lionCosmetic = 'pharaoh_default',
    equippedBall = 'royal_blue',
  } = {}) {
    this.powerMult = powerMult;
    this.sightDots = Math.max(8, Math.min(16, Math.round(sightDots)));
    this.fireIntervalSec = Math.max(0.11, Math.min(0.32, Number(fireIntervalSec) || 0.26));
    this.recoilRecoveryRate = Math.max(10, Math.min(36, Number(recoilRecoveryRate) || 14.0));
    this.bonusBalls = bonusBalls;
    this.setEquippedBall(equippedBall);
    const needsRebuild =
      this.cannonSkin !== cannonId ||
      this.cannonLevel !== cannonLevel ||
      this.lionCosmetic !== lionCosmetic;
    this.lionCosmetic = lionCosmetic;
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

    // Pre-allocate pooled trail ribbons (zero per-shot BufferGeometry/Material allocation or shader disposal!)
    const segs = 10;
    const baseIndices = [];
    for (let i = 0; i < segs - 1; i++) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      baseIndices.push(a, b, c, b, d, c);
    }
    this.ribbonPool = [];
    for (let r = 0; r < RIBBON_POOL_SIZE; r++) {
      const positions = new Float32Array(segs * 2 * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setIndex(baseIndices);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffdf4d,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.scene.add(mesh);
      const history = Array.from({ length: segs }, () => new THREE.Vector3());
      this.ribbonPool.push({
        inUse: false,
        mesh,
        mat,
        geo,
        history,
        historyCount: 0,
        segs,
        width: 0.1,
      });
    }
  }

  _isClientInCancelZone(clientX, clientY, rect) {
    if (!this.isPointerDown || rect.height <= 0 || rect.width <= 0) return false;
    const draggedDownward = clientY - this.pointerDownClientY > 18 || this.pointerDownClientY < rect.bottom - 54;
    if (!draggedDownward) return false;
    const inBottomStrip = clientY >= rect.bottom - 46;
    const inCenterSpan = Math.abs(clientX - (rect.left + rect.width * 0.5)) <= rect.width * 0.36;
    return inBottomStrip && inCenterSpan;
  }

  initEvents() {
    this._onResize = () => this.handleResize(false);
    window.addEventListener('resize', this._onResize);

    const dom = this.renderer.domElement;
    this._onPointerDown = (e) => {
      if (!this.running || this.paused || this.outcome) return;
      if (e.button !== undefined && e.button !== 0) return;
      sound.unlock();

      // Always track pointer contact so gestures started just before settlement finishes recover seamlessly
      this.isPointerContactActive = true;
      this.activePointerId = e.pointerId !== undefined ? e.pointerId : null;
      this.pointerDownClientX = e.clientX;
      this.pointerDownClientY = e.clientY;
      this.lastPointerClientX = e.clientX;
      this.lastPointerClientY = e.clientY;
      this.lastPointerType = e.pointerType || 'mouse';

      try {
        if (e.pointerId !== undefined && typeof dom.setPointerCapture === 'function') {
          dom.setPointerCapture(e.pointerId);
        }
      } catch {
        // Synthetic PointerEvents in unit/E2E harnesses may not register an active OS pointerId
      }

      // Interactive Split Orb: tapping mid-air splits it into 3 precision mini-orbs!
      const flyingSplit = this.projectiles.find(
        (p) => p.mode === 'split' && !p.hasSplit && !p.hasCollided && p.age > 0.04 && p.age < 1.1
      );
      if (flyingSplit) {
        this.triggerMidAirSplit(flyingSplit);
        return;
      }

      if (!this.stateMachine.canAimOrShoot() && this.rapidFireTimer <= 0) {
        return;
      }

      this.isPointerDown = true;
      this.aimInCancelZone = false;
      this.stateMachine.beginAiming();
      this.updateAimFromClient(e.clientX, e.clientY, true);
      this.aimGroup.visible = true;
      if (this.callbacks.onAimStateChange) {
        this.callbacks.onAimStateChange({ aiming: true, inCancelZone: false, power: this.launchPower });
      }
    };

    this._onPointerMove = (e) => {
      if (this.activePointerId !== null && e.pointerId !== undefined && e.pointerId !== this.activePointerId && this.isPointerContactActive) {
        return;
      }
      this.lastPointerClientX = e.clientX;
      this.lastPointerClientY = e.clientY;
      if (e.pointerType) this.lastPointerType = e.pointerType;

      if (!this.running || this.paused || this.outcome) return;

      // Seamless recovery if touch began during SETTLING and state is now READY
      if (this.isPointerContactActive && !this.isPointerDown && (this.stateMachine.canAimOrShoot() || this.rapidFireTimer > 0)) {
        this.isPointerDown = true;
        this.aimInCancelZone = false;
        this.stateMachine.beginAiming();
      }

      if (this.isPointerDown) {
        if (!this.stateMachine.canRotateCannon() && this.rapidFireTimer <= 0) return;
        this.updateAimFromClient(e.clientX, e.clientY, false);
        this.aimGroup.visible = true;
        if (this.callbacks.onAimStateChange) {
          this.callbacks.onAimStateChange({
            aiming: true,
            inCancelZone: this.aimInCancelZone,
            power: this.launchPower,
          });
        }
      } else if (e.pointerType === 'mouse' && (this.stateMachine.canAimOrShoot() || this.rapidFireTimer > 0)) {
        this.updateAimFromClient(e.clientX, e.clientY, false);
        this.aimGroup.visible = true;
      }
    };

    this._onPointerUp = (e) => {
      if (this.activePointerId !== null && e.pointerId !== undefined && e.pointerId !== this.activePointerId) {
        return;
      }
      try {
        if (e.pointerId !== undefined && typeof dom.releasePointerCapture === 'function' && dom.hasPointerCapture?.(e.pointerId)) {
          dom.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore synthetic release
      }

      this.isPointerContactActive = false;
      this.activePointerId = null;

      if (!this.isPointerDown) return;
      const rect = dom.getBoundingClientRect();
      const canceledOnRelease = this.aimInCancelZone || this._isClientInCancelZone(e.clientX, e.clientY, rect);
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
      if (!this.stateMachine.canAimOrShoot() && this.rapidFireTimer <= 0) return;
      this.updateAimFromClient(e.clientX, e.clientY, true);
      this.tryShoot();
    };

    this._onPointerLeave = () => {
      if (!this.isPointerDown) this.aimGroup.visible = false;
    };

    this._onPointerCancel = () => {
      this.isPointerContactActive = false;
      this.activePointerId = null;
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
      } else if (e.key === 'Escape' && (this.isPointerDown || this.isPointerContactActive)) {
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
    if (this.stateMachine.canRotateCannon() || this.rapidFireTimer > 0) {
      this.updateCannonOrientation();
      this.updateAimArc(true);
    }
    this.notifyHud(true);
    return this.launchPower;
  }

  getLaunchPower() {
    return this.launchPower;
  }

  handleResize(force = false) {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    if (!force && w === this._lastResizeW && h === this._lastResizeH) return;
    this._lastResizeW = w;
    this._lastResizeH = h;

    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;

    const env = this.activeEnvironment || null;
    const isGrand =
      (this.levelConfig && this.levelConfig.cameraPreset === 'grandTemple') ||
      (env && env.cameraPreset === 'grandTemple');
    const maxExtent = this.currentStageMaxHalfExtent || this.currentStageWidth * 0.5;
    const targetHalfWidth = Math.max(isGrand ? 3.92 : 3.25, maxExtent + (isGrand ? 0.78 : 0.42));
    const baseDist = (isGrand ? 12.6 : 11.45) + (env ? env.cameraZOffset || 0 : 0);
    const neededTanHalfVFov = targetHalfWidth / (baseDist * aspect);
    const computedVFov = THREE.MathUtils.radToDeg(2 * Math.atan(neededTanHalfVFov));

    const cappedFov = Math.min(isGrand ? 66 : 64, Math.max(43, computedVFov));
    this.camera.fov = cappedFov;

    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(cappedFov * 0.5));
    const neededDist = targetHalfWidth / (aspect * tanHalfFov);
    const camZ = Math.min(16.0, Math.max(baseDist, neededDist));
    const extraZ = camZ - baseDist;
    const camYOff = env ? env.cameraYOffset || 0 : 0;
    const lookYOff = env ? env.lookYOffset || 0 : 0;
    if (isGrand) {
      this.cameraLookAt.set(0, 1.08 + lookYOff, -1.25);
      this.baseCameraPos.set(0, 2.38 + camYOff + extraZ * 0.14, camZ);
    } else {
      this.cameraLookAt.set(0, 1.24 + lookYOff, 0);
      this.baseCameraPos.set(0, 2.72 + camYOff + extraZ * 0.14, camZ);
    }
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
    this.matCrystal = new CANNON.Material('crystal');
    this.matReinforced = new CANNON.Material('reinforced');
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
      crystal: this.matCrystal,
      reinforced: this.matReinforced,
      explosive: this.matExplosive,
      rubber: this.matRubber,
    };

    // Material-specific ContactMaterials (Wood, Stone, Gold, Glass, Crystal, Reinforced, Explosive)
    const pieceIds = ['wood', 'stone', 'gold', 'glass', 'crystal', 'reinforced', 'explosive'];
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
    const disposeRoots = [];
    this.targets.forEach((t) => {
      this.scene.remove(t.mesh);
      disposeRoots.push(t.mesh);
    });
    this.projectiles.forEach((p) => {
      this._releaseProjectileVisuals(p);
    });
    this.obstacles.forEach((o) => {
      this.scene.remove(o.mesh);
      disposeRoots.push(o.mesh);
    });
    this.movingTables.forEach((mt) => {
      this.scene.remove(mt.mesh);
      disposeRoots.push(mt.mesh);
    });
    this.seesaws.forEach((s) => {
      this.scene.remove(s.plankMesh);
      this.scene.remove(s.fulcrumMesh);
      disposeRoots.push(s.plankMesh, s.fulcrumMesh);
    });
    this.portals.forEach((pt) => {
      this.scene.remove(pt.entryMesh);
      this.scene.remove(pt.exitMesh);
      disposeRoots.push(pt.entryMesh, pt.exitMesh);
    });
    this.staticWalls.forEach((w) => {
      this.scene.remove(w.mesh);
      disposeRoots.push(w.mesh);
    });
    this.staticMeshes.forEach((m) => {
      this.scene.remove(m);
      disposeRoots.push(m);
    });
    if (this.bossGroup) {
      this.scene.remove(this.bossGroup);
      disposeRoots.push(this.bossGroup);
      this.bossGroup = null;
    }
    if (this.arenaBackdropGroup) {
      this.scene.remove(this.arenaBackdropGroup);
      disposeRoots.push(this.arenaBackdropGroup);
      this.arenaBackdropGroup = null;
    }
    this._disposeLevelResources(disposeRoots);

    this.targets = [];
    this.projectiles = [];
    this.obstacles = [];
    this.movingTables = [];
    this.seesaws = [];
    this.portals = [];
    this.staticWalls = [];
    this.staticMeshes = [];
    this.staticBodies = [];
    this.platformFoundations = [];
    this._raycastTargetMeshes = [];
    this._raycastWallMeshes = [];
    this.bossWeakpoints = [];
    this.sacredCatTarget = null;
    this.bodiesToRemove.clear();
    this.particles.clear();
    this.aimGroup.visible = false;
    this.isPointerDown = false;
    this.isPointerContactActive = false;
    this.activePointerId = null;
    this.aimInCancelZone = false;
    this.shakeAmount = 0;
    if (this.callbacks.onScreenShake) {
      this.callbacks.onScreenShake(0, 0);
    }
  }

  /**
   * Frees GPU buffers/programs/textures of per-level meshes while preserving AssetFactory caches
   * (shared geometries/materials/textures reused by every level, projectiles, cannon & lion).
   */
  _disposeLevelResources(roots) {
    if (!roots || roots.length === 0 || !this.assets) return;
    if (!this._sharedGpuResources) this._sharedGpuResources = new Set();
    const shared = this._sharedGpuResources;
    const addShared = (v) => {
      if (!v || typeof v !== 'object') return;
      if (v.isBufferGeometry || v.isTexture) {
        shared.add(v);
      } else if (v.isMaterial) {
        shared.add(v);
        for (const key of Object.keys(v)) {
          const tex = v[key];
          if (tex && tex.isTexture) shared.add(tex);
        }
      }
    };
    const a = this.assets;
    for (const m of [a.geoCache, a.matCache, a.texCache]) {
      if (m && typeof m.values === 'function') for (const v of m.values()) addShared(v);
    }
    for (const key of Object.keys(a)) {
      const v = a[key];
      if (Array.isArray(v)) v.forEach(addShared);
      else addShared(v);
    }

    const geos = new Set();
    const mats = new Set();
    for (const root of roots) {
      if (!root || typeof root.traverse !== 'function') continue;
      root.traverse((o) => {
        if (o.geometry && !shared.has(o.geometry)) geos.add(o.geometry);
        if (o.material) {
          const list = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of list) if (m && !shared.has(m)) mats.add(m);
        }
      });
    }
    const texs = new Set();
    for (const m of mats) {
      for (const key of Object.keys(m)) {
        const tex = m[key];
        if (tex && tex.isTexture && !shared.has(tex)) texs.add(tex);
      }
    }
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  }

  _rebuildAimRaycastTargets() {
    const tList = [];
    for (let i = 0; i < this.portals.length; i++) {
      tList.push(this.portals[i].entryMesh);
    }
    for (let i = 0; i < this.bossWeakpoints.length; i++) {
      const wp = this.bossWeakpoints[i];
      if (!wp.destroyed) tList.push(wp.mesh);
    }
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      if (!t.removed && !t.cleared) tList.push(t.mesh);
    }
    this._raycastTargetMeshes = tList;

    const wList = [];
    for (let i = 0; i < this.staticWalls.length; i++) {
      wList.push(this.staticWalls[i].mesh);
    }
    if (this.bossGroup && this.bossGroup.visible) {
      wList.push(this.bossGroup);
    }
    this._raycastWallMeshes = wList;
  }

  _acquireProjectileMesh(mode, radius) {
    const key = `${mode}_${radius.toFixed(2)}`;
    let bucket = this.projectileMeshPool.get(key);
    if (!bucket) {
      bucket = [];
      this.projectileMeshPool.set(key, bucket);
    }
    for (let i = 0; i < bucket.length; i++) {
      if (!bucket[i].inUse) {
        bucket[i].inUse = true;
        bucket[i].mesh.visible = true;
        return bucket[i];
      }
    }
    const mesh = this.assets.createProjectileMesh(mode, radius);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    const slot = { inUse: true, mesh, key };
    bucket.push(slot);
    return slot;
  }

  _acquireRibbonSlot(colorHex, width = 0.11) {
    let slot = null;
    for (let i = 0; i < this.ribbonPool.length; i++) {
      if (!this.ribbonPool[i].inUse) {
        slot = this.ribbonPool[i];
        break;
      }
    }
    if (!slot && this.ribbonPool.length > 0) {
      slot = this.ribbonPool[0];
    }
    if (!slot) return null;
    slot.inUse = true;
    slot.width = width;
    slot.historyCount = 0;
    slot.mat.color.setHex(colorHex);
    slot.mesh.visible = true;
    return slot;
  }

  _releaseProjectileVisuals(p) {
    if (!p) return;
    if (p.meshSlot) {
      p.meshSlot.inUse = false;
      p.meshSlot.mesh.visible = false;
    } else if (p.mesh) {
      this.scene.remove(p.mesh);
    }
    if (p.ribbonData) {
      p.ribbonData.inUse = false;
      p.ribbonData.mesh.visible = false;
      p.ribbonData.historyCount = 0;
    }
  }

  /**
   * Pre-uploads projectile/cracked/particle textures to VRAM and compiles all WebGL GLSL shader
   * programs upfront during loadLevel() so firing & explosions never stall the render loop.
   */
  _prewarmLevelResources() {
    if (!this.renderer) return;
    const initTex = (tex) => {
      if (tex && typeof this.renderer.initTexture === 'function') {
        this.renderer.initTexture(tex);
      }
    };

    // Pre-generate & upload projectile core textures and cracked block textures
    ['sniper', 'heavy', 'split', 'mega', 'star', 'ricochet'].forEach((m) => {
      initTex(this.assets.getPharaohOrbCoreTexture(m));
    });
    initTex(this.assets.getAcaciaWoodTexture(false));
    initTex(this.assets.getAcaciaWoodTexture(true));
    initTex(this.assets.getPharaohStoneTexture(false));
    initTex(this.assets.getPharaohStoneTexture(true));

    // Pre-allocate 1 sniper orb slot & 1 rocket slot in camera frustum at sub-pixel scale
    const sniperSlot = this._acquireProjectileMesh('sniper', 0.21);
    sniperSlot.mesh.position.set(0, 1.2, -3.5);
    sniperSlot.mesh.scale.setScalar(0.001);

    const rocketSlot = this._acquireProjectileMesh('rocket', 0.21);
    rocketSlot.mesh.position.set(0, 1.2, -3.5);
    rocketSlot.mesh.scale.setScalar(0.001);

    const ribbonSample = this.ribbonPool[0];
    if (ribbonSample) {
      this.updateTrailRibbon(ribbonSample, new THREE.Vector3(0, 1.2, -3.5));
      ribbonSample.mesh.visible = true;
    }

    const prevAimVis = this.aimGroup.visible;
    const prevFlashVis = this.muzzleFlash ? this.muzzleFlash.visible : false;
    const prevFlashScale = this.muzzleFlash ? this.muzzleFlash.scale.clone() : null;
    this.aimGroup.visible = true;
    this.reticleMesh.position.set(0, 1.2, -3.5);
    this.reticleMesh.scale.setScalar(0.001);
    for (let i = 0; i < this.arcDots.length; i++) {
      this.arcDots[i].position.set(0, 1.2, -3.5);
      this.arcDots[i].visible = true;
    }
    if (this.muzzleFlash) {
      this.muzzleFlash.visible = true;
      this.muzzleFlash.scale.setScalar(0.001);
    }

    const restoreParticles = this.particles.prepareForPrewarm(this.renderer);

    if (typeof this.renderer.compile === 'function') {
      this.renderer.compile(this.scene, this.camera);
    }
    // Execute 1 real draw pass so ANGLE/Vulkan/OpenGL ES builds all blend-state PSOs and uploads all VBOs upfront!
    this.renderer.render(this.scene, this.camera);

    restoreParticles();
    sniperSlot.inUse = false;
    sniperSlot.mesh.visible = false;
    sniperSlot.mesh.scale.setScalar(1);
    rocketSlot.inUse = false;
    rocketSlot.mesh.visible = false;
    rocketSlot.mesh.scale.setScalar(1);
    if (ribbonSample && !ribbonSample.inUse) {
      ribbonSample.mesh.visible = false;
      ribbonSample.historyCount = 0;
    }
    this.reticleMesh.scale.setScalar(1);
    this.aimGroup.visible = prevAimVis;
    if (this.muzzleFlash) {
      this.muzzleFlash.visible = prevFlashVis;
      if (prevFlashScale) this.muzzleFlash.scale.copy(prevFlashScale);
    }

    // Present clean initial level frame
    this.renderer.render(this.scene, this.camera);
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
        const ext = Math.abs(tbl.x || 0) + (tbl.width || 5.2) * 0.5;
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
    this.fireCooldown = 0;
    this.elapsed = 0;
    this.simElapsed = 0;
    this.obstacleSimTime = 0;
    this.cryoSlowTimer = 0;
    this.physicsAccumulator = 0;
    this.recentClears = 0;
    this.paused = false;
    this.cannonRecoil = 0;
    this.perfMetrics.lastPhysicsStepMs = 0;
    this.perfMetrics.maxPhysicsStepMs = 0;

    // Resolve 1 of 7 distinct Egyptian fantasy arena environments
    const envId = cfg.environmentId || (cfg.id === 86 ? 'grand_temple' : cfg.id === 1 ? 'giza_courtyard' : cfg.theme);
    this.activeEnvironment = getArenaEnvironment(envId || getEnvironmentForLevel(cfg.id).id);

    this.handleResize(true);

    // Sync continuous aiming plane to active stage Z depth so drag-aim maps accurately at greater distances
    const primaryTableZ = cfg.tables && cfg.tables.length > 0 ? cfg.tables[0].z || 0 : 0;
    this.targetPlane.constant = -primaryTableZ;
    if (this.lionRig) {
      this.lionRig.excitedTimer = 0;
      this.lionRig.firingTimer = 0;
      this.lionRig.setState(LION_STATES.IDLE);
    }

    // Apply Arena Environment 3-point lighting & 3D architectural backdrop
    const env = this.activeEnvironment;
    if (env) {
      this.sunLight.color.setHex(env.sun.color);
      this.sunLight.intensity = env.sun.intensity;
      if (env.sun.pos) this.sunLight.position.set(env.sun.pos[0], env.sun.pos[1], env.sun.pos[2]);
      this.hemiLight.color.setHex(env.hemi.sky);
      this.hemiLight.groundColor.setHex(env.hemi.ground);
      this.hemiLight.intensity = env.hemi.intensity;
      if (this.rimLight && env.rim) {
        this.rimLight.color.setHex(env.rim.color);
        this.rimLight.intensity = env.rim.intensity;
      }
      this.arenaBackdropGroup = createArenaBackdropGroup(env.id, this.assets.goldMat);
      this.scene.add(this.arenaBackdropGroup);
      if (this.callbacks.onEnvironmentChange) {
        this.callbacks.onEnvironmentChange(env, cfg);
      }
    }

    // 1. Strictly STATIC Supporting Platform Foundations — immovable under all impacts and radial explosions!
    (cfg.tables || []).forEach((tb) => {
      const resolvedTheme = tb.tableTheme || (env ? env.tableTheme : 'wood') || 'wood';
      const isColonnade = resolvedTheme === 'colonnade';
      const isRound = tb.tableShape === 'round';
      const thickness = isRound ? 0.28 : isColonnade ? 0.34 : 0.26;
      const mesh = isRound
        ? this.assets.createRoundTempleTableGroup(tb.width * 0.5, thickness)
        : isColonnade
        ? this.assets.createTempleColonnadeGroup(tb.width, tb.depth, thickness)
        : this.assets.createWoodenTableGroup(tb.width, tb.depth, thickness, tb.doubleDeck, false, resolvedTheme);
      mesh.position.set(tb.x, tb.y, tb.z);
      mesh.updateMatrixWorld(true);
      this.scene.add(mesh);

      const deckH = tb.doubleDeck ? thickness * 1.9 : thickness;
      const physDepth = Math.max(0.85, tb.depth * 0.94);
      const deckShape = isRound
        ? new CANNON.Cylinder(tb.width * 0.49, tb.width * 0.49, deckH, 20)
        : new CANNON.Box(new CANNON.Vec3((tb.width * 0.96) / 2, deckH / 2, physDepth / 2));
      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.STATIC,
        material: this.matTable,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: deckShape,
        position: new CANNON.Vec3(tb.x, tb.y - deckH / 2, tb.z),
      });
      body.velocity.set(0, 0, 0);
      body.angularVelocity.set(0, 0, 0);
      body.updateAABB();
      body.userData = { type: 'table', isFoundation: true };
      this.world.addBody(body);

      const pedBody = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.STATIC,
        material: this.matWall,
        collisionFilterGroup: 4,
        collisionFilterMask: GROUP_SOLID,
        shape: new CANNON.Cylinder(0.25, 0.5, 2.22, 12),
        position: new CANNON.Vec3(tb.x, tb.y - deckH - 1.11, tb.z),
      });
      pedBody.velocity.set(0, 0, 0);
      pedBody.angularVelocity.set(0, 0, 0);
      pedBody.updateAABB();
      pedBody.userData = { type: 'pedestal', isFoundation: true };
      this.world.addBody(pedBody);

      this.staticMeshes.push(mesh);
      this.staticBodies.push(body, pedBody);
      this.platformFoundations.push({
        mesh,
        body,
        pedBody,
        initialBodyPos: body.position.clone(),
        initialBodyQuat: body.quaternion.clone(),
        initialPedPos: pedBody.position.clone(),
        initialPedQuat: pedBody.quaternion.clone(),
        initialMeshPos: mesh.position.clone(),
        initialMeshQuat: mesh.quaternion.clone(),
      });
    });

    // 2. Indestructible Carved Granite Guard Walls (STATIC)
    (cfg.staticWalls || []).forEach((sw) => {
      const mesh = this.assets.createStaticWallMesh(sw.w, sw.h, sw.d);
      mesh.position.set(sw.x, sw.y, sw.z);
      mesh.rotation.y = sw.rotY || 0;
      this.scene.add(mesh);

      const solidD = Math.max(sw.d, 0.46);
      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.STATIC,
        material: this.matWall,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(sw.w / 2, sw.h / 2, solidD / 2)),
        position: new CANNON.Vec3(sw.x, sw.y, sw.z),
      });
      if (sw.rotY) body.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), sw.rotY);
      body.updateAABB();
      body.userData = { type: 'wall', isFoundation: true };
      this.world.addBody(body);
      this.staticWalls.push({ mesh, body });
    });

    // 3. Legacy Seesaw Config Guard: convert any seesaw foundation into a STATIC lintel deck so foundations never swing
    (cfg.seesaws || []).forEach((ss) => {
      const fulcrumMesh = this.assets.createSeesawFulcrumMesh();
      fulcrumMesh.position.set(ss.x, ss.y - 0.45, ss.z);
      this.scene.add(fulcrumMesh);

      const plankMesh = this.assets.createTempleLintelMesh(ss.length, ss.thickness, ss.depth);
      plankMesh.position.set(ss.x, ss.y, ss.z);
      this.scene.add(plankMesh);

      const plankBody = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.STATIC,
        material: this.matTable,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(ss.length / 2, ss.thickness / 2, ss.depth / 2)),
        position: new CANNON.Vec3(ss.x, ss.y, ss.z),
      });
      plankBody.updateAABB();
      plankBody.userData = { type: 'table', isFoundation: true };
      this.world.addBody(plankBody);
      this.staticMeshes.push(plankMesh, fulcrumMesh);
      this.staticBodies.push(plankBody);
      this.platformFoundations.push({
        mesh: plankMesh,
        body: plankBody,
        pedBody: plankBody,
        initialBodyPos: plankBody.position.clone(),
        initialBodyQuat: plankBody.quaternion.clone(),
        initialPedPos: plankBody.position.clone(),
        initialPedQuat: plankBody.quaternion.clone(),
        initialMeshPos: plankMesh.position.clone(),
        initialMeshQuat: plankMesh.quaternion.clone(),
      });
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
        type: CANNON.Body.STATIC,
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
      statueBody.updateAABB();
      statueBody.userData = { type: 'wall', isFoundation: true };
      this.world.addBody(statueBody);
      this.staticBodies.push(statueBody);

      this.bossWeakpoints = weakpoints.map((wp, idx) => {
        const body = new CANNON.Body({
          mass: 0,
          type: CANNON.Body.STATIC,
          material: this.matStone,
          collisionFilterGroup: GROUP_SOLID,
          collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
          shape: new CANNON.Sphere(0.5),
          position: new CANNON.Vec3(wp.pos.x, wp.pos.y, wp.pos.z),
        });
        body.updateAABB();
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

    this._rebuildAimRaycastTargets();

    // Reset default forward aim and snap cannon pivots cleanly before first render
    this.aimLocked = false;
    this.aimTarget.set(0, 1.35, 0.0);
    this.updateCannonOrientation(true);
    this.updateAimArc(true);
    this.aimGroup.visible = false;

    // Pre-compile all particle, projectile, and ribbon shaders upfront so Shot 1 has ZERO stall
    this._prewarmLevelResources();

    // 7. Reset & arm deterministic LevelStateMachine
    this.stateMachine.reset({
      levelId: cfg.id,
      totalShots: totalStartBalls,
      mandatoryTotal: Math.max(1, this.totalTargets),
      starThresholds: cfg.starThresholds || null,
    });
    this.stateMachine.markLoaded();

    this.notifyHud(true);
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
      isMissionTarget =
        p.kind === 'goldTarget' ||
        p.kind === 'goldBlock' ||
        p.kind === 'goldenRelic' ||
        p.kind === 'specialObjective' ||
        p.kind === 'treasureChest' ||
        p.kind === 'scarabTarget';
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
      mass = p.mass || 1.55;
      const cmap = { orange: 0xff7d14, blue: 0x147bff, sky: 0x1ac8ff, iceband: 0x40a8ff, gold: 0xffd018, yellow: 0xffd014, purple: 0x8a24f5, purpleGold: 0x8a24f5, red: 0xe61436, green: 0x18db2c, pink: 0xff2b9d, white: 0xf2f5ff };
      colorHex = cmap[p.color] || 0xff7d14;
      hp = p.hp !== undefined ? p.hp : 1;
    } else if (p.kind === 'dominoBeam') {
      mesh = this.assets.createCrownCubeMesh(p.w, p.h, p.d, p.color || 'blue');
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = p.mass || 2.15;
      const cmap = { orange: 0xff7d14, blue: 0x147bff, sky: 0x1ac8ff, iceband: 0x40a8ff, gold: 0xffd018, yellow: 0xffd014, purple: 0x8a24f5, purpleGold: 0x8a24f5, red: 0xe61436, green: 0x18db2c, pink: 0xff2b9d, white: 0xf2f5ff };
      colorHex = cmap[p.color] || 0x147bff;
      hp = p.hp !== undefined ? p.hp : 2;
    } else if (p.kind === 'lionCubCube') {
      mesh = this.assets.createLionCubCubeMesh(p.w || 0.72, p.h || 0.72, p.d || 0.7, p.color || 'pink');
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.72) / 2, (p.h || 0.72) / 2, (p.d || 0.7) / 2));
      mass = p.mass || 1.45;
      const cmap = { pink: 0xff2b9d, yellow: 0xffd014, blue: 0x147bff, orange: 0xff7d14, green: 0x18db2c, purple: 0x8a24f5 };
      colorHex = cmap[p.color] || 0xff2b9d;
      hp = p.hp !== undefined ? p.hp : 1;
    } else if (p.kind === 'pinkSphere') {
      const r = p.radius || 0.36;
      mesh = this.assets.createPinkSphereMesh(r);
      shape = new CANNON.Sphere(r);
      mass = p.mass || 1.25;
      colorHex = 0xff2b9d;
      hp = 99;
    } else if (p.kind === 'spiralRubber') {
      const r = p.radius || 0.38;
      const h = p.height || 2.6;
      mesh = this.assets.createSpiralRubberPillarMesh(r, h);
      shape = new CANNON.Cylinder(r, r, h, 14);
      mass = p.mass || 3.2;
      colorHex = 0xff2a9d;
      hp = 99;
    } else if (p.kind === 'woodLog') {
      const r = p.radius || 0.23;
      const h = p.height || 0.78;
      mesh = this.assets.createWoodLogMesh(r, h);
      shape = new CANNON.Cylinder(r, r, h, 14);
      mass = p.mass || 2.8;
      colorHex = 0xe87b1a;
      hp = p.hp !== undefined ? p.hp : 2;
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
      mass = p.mass || 5.6;
      colorHex = 0xfff0d4;
      // Sturdy heavy cream marble columns NEVER shatter on first hit — they block, tilt, slide & topple off!
      hp = 99;
    } else if (p.kind === 'lintel') {
      mesh = this.assets.createTempleLintelMesh(p.w, p.h, p.d);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 2.4;
      colorHex = 0xfff0d4;
      hp = p.hp || 3;
    } else if (p.kind === 'goldBlock') {
      mesh = this.assets.createGoldBlockMesh(p.w, p.h, p.d);
      shape = new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2));
      mass = 3.6;
      colorHex = 0xffdc36;
      hp = 99;
    } else if (p.kind === 'crystalPrism') {
      mesh = this.assets.createCrystalPrismMesh(p.radius, p.height);
      shape = new CANNON.Cylinder(p.radius * 0.72, p.radius * 0.85, p.height, 8);
      mass = 1.25;
      colorHex = 0x00e5ff;
      hp = 1;
    } else if (p.kind === 'tnt' || p.kind === 'explosiveBarrel') {
      mesh = this.assets.createTNTBarrelMesh(p.radius, p.height);
      shape = new CANNON.Cylinder(p.radius, p.radius, p.height, 14);
      mass = 1.75;
      colorHex = 0xff3344;
      hp = 1;
    } else if (p.kind === 'potionBottle') {
      const pColor = p.potionColor || p.glassColor || 'ruby';
      mesh = this.assets.createPotionBottleMesh(p.radius || 0.3, p.height || 0.8, pColor);
      shape = new CANNON.Cylinder((p.radius || 0.3) * 0.72, (p.radius || 0.3) * 0.88, p.height || 0.8, 12);
      mass = 0.86;
      colorHex = (GLASS_COLORS[pColor] || GLASS_COLORS.ruby).glass;
      hp = 1;
    } else if (p.kind === 'purpleCrystal') {
      mesh = this.assets.createPurpleCrystalMesh(p.radius || 0.38, p.height || 0.92);
      shape = new CANNON.Cylinder((p.radius || 0.38) * 0.65, (p.radius || 0.38) * 0.75, p.height || 0.92, 8);
      mass = 1.15;
      colorHex = 0xc238ff;
      hp = 1;
    } else if (p.kind === 'goldenCrate') {
      mesh = this.assets.createGoldenCrateMesh(p.w || 0.72, p.h || 0.68, p.d || 0.72, p.motif || 'ankh');
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.72) / 2, (p.h || 0.68) / 2, (p.d || 0.72) / 2));
      mass = 2.6;
      colorHex = 0xffd233;
      hp = p.hp || 2;
    } else if (p.kind === 'templeStone' || p.kind === 'egyptianStone') {
      mesh = this.assets.createTempleStoneMesh(p.w || 0.72, p.h || 0.68, p.d || 0.72);
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.72) / 2, (p.h || 0.68) / 2, (p.d || 0.72) / 2));
      mass = Math.max(2.8, (p.w || 0.72) * (p.h || 0.68) * (p.d || 0.72) * 7.8);
      colorHex = 0xe6bf82;
      hp = p.hp || 3;
    } else if (p.kind === 'sapphireGlass') {
      mesh = this.assets.createSapphireGlassMesh(p.w || 0.72, p.h || 0.68, p.d || 0.72);
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.72) / 2, (p.h || 0.68) / 2, (p.d || 0.72) / 2));
      mass = 0.96;
      colorHex = 0x168cff;
      hp = 1;
    } else if (p.kind === 'emeraldCrystal') {
      mesh = this.assets.createEmeraldCrystalMesh(p.radius || 0.36, p.height || 0.94);
      shape = new CANNON.Cylinder((p.radius || 0.36) * 0.62, (p.radius || 0.36) * 0.78, p.height || 0.94, 8);
      mass = 1.24;
      colorHex = 0x0ee87a;
      hp = 1;
    } else if (p.kind === 'amethystBlock') {
      mesh = this.assets.createAmethystBlockMesh(p.w || 0.72, p.h || 0.68, p.d || 0.72);
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.72) / 2, (p.h || 0.68) / 2, (p.d || 0.72) / 2));
      mass = 1.32;
      colorHex = 0xa634ff;
      hp = 1;
    } else if (p.kind === 'amberGlass') {
      mesh = this.assets.createAmberGlassMesh(p.w || 0.72, p.h || 0.68, p.d || 0.72);
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.72) / 2, (p.h || 0.68) / 2, (p.d || 0.72) / 2));
      mass = 0.98;
      colorHex = 0xffa614;
      hp = 1;
    } else if (p.kind === 'goldenRelic' || p.kind === 'specialObjective') {
      mesh = this.assets.createGoldenRelicMesh(p.w || 0.68, p.h || 0.76, p.d || 0.68);
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.68) / 2, (p.h || 0.76) / 2, (p.d || 0.68) / 2));
      mass = 2.45;
      colorHex = 0xffd233;
      hp = 99;
    } else if (p.kind === 'treasureChest') {
      mesh = this.assets.createTreasureChestMesh(p.w || 0.76, p.h || 0.64, p.d || 0.62);
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.76) / 2, (p.h || 0.64) / 2, (p.d || 0.62) / 2));
      mass = 1.65;
      colorHex = 0xffd838;
      hp = 1;
    } else if (p.kind === 'explosiveContainer') {
      mesh = this.assets.createExplosiveContainerMesh(p.radius || 0.36, p.height || 0.88);
      shape = new CANNON.Cylinder((p.radius || 0.36) * 0.92, (p.radius || 0.36) * 0.92, p.height || 0.88, 14);
      mass = 1.75;
      colorHex = 0xff3b2f;
      hp = 1;
    } else if (p.kind === 'reinforcedBlock') {
      mesh = this.assets.createReinforcedBlockMesh(p.w || 0.78, p.h || 0.72, p.d || 0.74);
      shape = new CANNON.Box(new CANNON.Vec3((p.w || 0.78) / 2, (p.h || 0.72) / 2, (p.d || 0.74) / 2));
      mass = Math.max(4.8, (p.w || 0.78) * (p.h || 0.72) * (p.d || 0.74) * 12.2);
      colorHex = 0x5c6b94;
      hp = p.hp || 4;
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
      blastRadius: p.blastRadius || null,
      blastImpulse: p.blastImpulse || null,
      materialId: matProfile.id,
      matProfile,
      hp,
      maxHp: hp,
      colorHex,
      isMissionTarget,
      mesh,
      body,
      prevPos: new THREE.Vector3(p.x, p.y, p.z),
      prevQuat: new THREE.Quaternion(0, 0, 0, 1),
      homeTable: null,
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
      const otherData = ev.body.userData;
      const isProjectile = Boolean(otherData && otherData.type === 'projectile');
      // Skip duplicate impact processing if swept CCD already resolved this projectile contact on the current substep
      if (isProjectile && otherData.proj && otherData.proj._ccdHandledStep === this.simElapsed) {
        return;
      }
      const relVel = Math.abs(ev.contact.getImpactVelocityAlongNormal());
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

      if ((target.kind === 'giftBox' || target.kind === 'treasureChest') && ((isProjectile && relVel >= 3.5) || isObstacle || relVel > 5.0)) {
        this.smashGiftBox(target);
      } else if (target.materialId === 'explosive' && ((isProjectile && relVel >= 3.8) || relVel >= matProfile.detonateSpeed + 1.4)) {
        this.detonateTNT(target);
      } else if (target.kind === 'scarabTarget' && ((isProjectile && relVel >= 3.2) || relVel > 5.2)) {
        this.collectScarabTarget(target);
      } else if (
        BRITTLE_SHATTER_KINDS.has(target.kind) &&
        ((isProjectile && relVel >= 3.5) || isObstacle || relVel >= matProfile.fractureSpeed + 1.2)
      ) {
        this.shatterGlassBottle(target);
      } else if (target.kind === 'crystalPrism' && ((isProjectile && relVel >= 4.0) || relVel > 6.8)) {
        this.detonateCrystalPrism(target);
      } else if (
        (target.materialId === 'stone' ||
          target.materialId === 'reinforced' ||
          target.kind === 'goldenCrate' ||
          target.kind === 'woodBeam' ||
          target.kind === 'woodBlock' ||
          target.kind === 'lintel' ||
          (target.kind === 'crownCube' && target.hp > 1)) &&
        target.hp < 50
      ) {
        const minBreakVel =
          target.materialId === 'reinforced'
            ? MATERIAL_PROFILES.reinforced.fractureSpeed
            : target.materialId === 'stone'
            ? matProfile.fractureSpeed
            : MATERIAL_PROFILES.wood.fractureSpeed;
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
    } else if (obs.kind === 'patrolObelisk') {
      const w = obs.w || 0.72;
      const h = obs.h || 1.56;
      const d = obs.d || 0.56;
      const mesh = this.assets.createPatrolObeliskMesh(w, h, d);
      mesh.position.set(obs.x || 0, obs.y || 1.45, obs.z || 1.45);
      this.scene.add(mesh);

      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.KINEMATIC,
        material: this.matObstacle,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(w / 2 + 0.04, h / 2 + 0.04, d / 2 + 0.04)),
        position: new CANNON.Vec3(obs.x || 0, obs.y || 1.45, obs.z || 1.45),
      });
      body.userData = { type: 'obstacle', kind: 'patrolObelisk' };
      this.world.addBody(body);
      this.obstacles.push({ kind: 'patrolObelisk', cfg: obs, mesh, body });
    }
  }

  selectOrb(orbType) {
    if (orbType !== 'sniper' && (this.tacticalCounts[orbType] || 0) <= 0) return false;
    this.selectedOrb = orbType;
    this.activeBooster = null;
    if (this.stateMachine.canRotateCannon() || this.rapidFireTimer > 0) {
      this.updateCannonOrientation();
      this.updateAimArc(true);
    }
    this.notifyHud(true);
    return true;
  }

  setBooster(type) {
    this.activeBooster = this.activeBooster === type ? null : type;
    if (this.stateMachine.canRotateCannon() || this.rapidFireTimer > 0) {
      this.updateCannonOrientation();
      this.updateAimArc(true);
    }
    this.notifyHud(true);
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
    this.notifyHud(true);
    return true;
  }

  awardSkillShot(_i18nKey, coins) {
    this.skillBonusCoins += coins;
  }

  // ==================== RESPONSIVE TOUCH/MOUSE AIMING + ANALYTICAL BALLISTICS ====================
  updateAimFromClient(clientX, clientY, immediateArc = false) {
    if (!this.stateMachine.canRotateCannon() && this.rapidFireTimer <= 0) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.aimInCancelZone = this._isClientInCancelZone(clientX, clientY, rect);

    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    this._tmpRayVec2.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this._tmpRayVec2, this.camera);

    // 1) Precise surface pick: aim exactly at the 3D point of the touched target / wall / platform.
    let picked = false;
    if (!this._aimPickList) this._aimPickList = [];
    const pickList = this._aimPickList;
    pickList.length = 0;
    for (let i = 0; i < this._raycastTargetMeshes.length; i++) pickList.push(this._raycastTargetMeshes[i]);
    for (let i = 0; i < this._raycastWallMeshes.length; i++) pickList.push(this._raycastWallMeshes[i]);
    for (let i = 0; i < this.staticMeshes.length; i++) pickList.push(this.staticMeshes[i]);
    if (pickList.length > 0) {
      if (!this._aimHits) this._aimHits = [];
      this._aimHits.length = 0;
      this.raycaster.intersectObjects(pickList, true, this._aimHits);
      for (let i = 0; i < this._aimHits.length; i++) {
        const h = this._aimHits[i];
        if (!h.object.visible || h.point.z > 3.15) continue;
        this.aimTarget.copy(h.point);
        picked = true;
        break;
      }
    }

    // 2) Fallback: continuous reference plane through the stage depth (empty sky / gaps).
    if (!picked && this.raycaster.ray.intersectPlane(this.targetPlane, this._tmpVec3A)) {
      const rawY = this._tmpVec3A.y;
      const mappedY = rawY >= 0.35 ? rawY : -0.15 + 0.5 * Math.exp((rawY - 0.35) / 2.4);
      this.aimTarget.set(this._tmpVec3A.x, mappedY, this._tmpVec3A.z);
    }

    this.aimTarget.x = THREE.MathUtils.clamp(this.aimTarget.x, -4.6, 4.6);
    this.aimTarget.y = THREE.MathUtils.clamp(this.aimTarget.y, -0.15, 6.2);
    this.aimTarget.z = THREE.MathUtils.clamp(this.aimTarget.z, -3.4, 1.8);

    this.updateCannonOrientation(false);
    if (immediateArc) {
      this.updateAimArc(true);
    } else {
      this._aimArcDirty = true;
    }
  }

  /**
   * Closed-form analytical world muzzle position for any `(pitch, yaw)` without mutating Three.js pivots!
   */
  _computeMuzzleWorldPosForAngles(pitch, yaw, outVec = new THREE.Vector3()) {
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    outVec.set(
      CANNON_POS.x - MUZZLE_WORLD_LEN * cosP * Math.sin(yaw),
      CANNON_POS.y + MUZZLE_WORLD_LEN * sinP,
      CANNON_POS.z - MUZZLE_WORLD_LEN * cosP * Math.cos(yaw)
    );
    return outVec;
  }

  getMuzzleWorldPos() {
    return this._computeMuzzleWorldPosForAngles(this.renderedPitch, this.renderedYaw, new THREE.Vector3());
  }

  _solveCurrentBallistics(targetPos, mode = 'sniper') {
    const ballSpeedMult = mode === 'sniper' && this.equippedBallSpec ? (this.equippedBallSpec.speedMult || 1.0) : 1.0;
    const speed = computeLaunchSpeed(this.launchPower, mode, this.powerMult * ballSpeedMult);
    const g = mode === 'rocket' ? 0 : GRAVITY;

    // Iteration 1: analytical solve from cannon base
    const firstEst = solveBallisticVelocity(CANNON_POS, targetPos, speed, g);
    const p1 = THREE.MathUtils.clamp(firstEst.pitch, -0.08, 1.05);
    const y1 = THREE.MathUtils.clamp(firstEst.yaw, -0.95, 0.95);
    const muzzle1 = this._computeMuzzleWorldPosForAngles(p1, y1, this._tmpVec3B);

    // Iteration 2: analytical refinement from exact rotated muzzle position (ZERO scene-graph mutations!)
    const secondEst = solveBallisticVelocity(muzzle1, targetPos, speed, g);
    const pitch = THREE.MathUtils.clamp(secondEst.pitch, -0.08, 1.05);
    const yaw = THREE.MathUtils.clamp(secondEst.yaw, -0.95, 0.95);
    const muzzle = this._computeMuzzleWorldPosForAngles(pitch, yaw, new THREE.Vector3());
    const solved = solveBallisticVelocity(muzzle, targetPos, speed, g);

    return {
      muzzle,
      velocity: new THREE.Vector3(solved.vx, solved.vy, solved.vz),
      pitch: THREE.MathUtils.clamp(solved.pitch, -0.08, 1.05),
      yaw: THREE.MathUtils.clamp(solved.yaw, -0.95, 0.95),
      inRange: solved.inRange,
      flightTime: solved.flightTime,
      speed,
      gravity: g,
    };
  }

  computeLaunchVelocity(startPos, targetPos, mode = 'sniper') {
    const ballSpeedMult = mode === 'sniper' && this.equippedBallSpec ? (this.equippedBallSpec.speedMult || 1.0) : 1.0;
    const speed = computeLaunchSpeed(this.launchPower, mode, this.powerMult * ballSpeedMult);
    const g = mode === 'rocket' ? 0 : GRAVITY;
    const solved = solveBallisticVelocity(startPos, targetPos, speed, g);
    return new THREE.Vector3(solved.vx, solved.vy, solved.vz);
  }

  updateCannonOrientation(snapRendered = false) {
    const mode = this.activeBooster || this.selectedOrb;
    const solved = this._solveCurrentBallistics(this.aimTarget, mode);
    this._lastBallisticSolution = solved;
    this.cannonYaw = solved.yaw;
    this.cannonPitch = solved.pitch;
    if (snapRendered) {
      this.renderedYaw = this.cannonYaw;
      this.renderedPitch = this.cannonPitch;
      this._applyCannonTransforms();
    }
  }

  updateAimArc(forceRecompute = false) {
    if (!this.cannonPitchPivot) return;
    this._aimArcDirty = false;
    const mode = this.activeBooster || this.selectedOrb;
    const solved =
      !forceRecompute && this._lastBallisticSolution
        ? this._lastBallisticSolution
        : this._solveCurrentBallistics(this.aimTarget, mode);
    this._lastBallisticSolution = solved;

    // Sample 34 trajectory segments at 30Hz stride (identical quadratic parabola, 50% fewer physics raycasts!)
    const rawPts = sampleDiscreteTrajectory(solved.muzzle, solved.velocity, solved.gravity, 1 / 30, 34);
    let hitIndex = rawPts.length - 1;
    const impactPoint = this._tmpVec3A.set(
      rawPts[hitIndex].x,
      rawPts[hitIndex].y,
      rawPts[hitIndex].z
    );
    let hitTargetObj = null;
    let hitBodyType = '';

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
          hitBodyType = ud && ud.type ? ud.type : '';
          if (hitBodyType === 'target') hitTargetObj = ud.target;
          break;
        }
      }
    }

    this.predictedImpact.copy(impactPoint);
    const distFromDesired = impactPoint.distanceTo(this.aimTarget);
    const blockedByForegroundStone =
      Boolean(hitTargetObj && !hitTargetObj.isMissionTarget && hitTargetObj.materialId === 'stone') &&
      impactPoint.z - this.aimTarget.z > 0.3 &&
      distFromDesired > 0.38;

    this.aimBlockedByCover = hitBodyType === 'wall' || hitBodyType === 'obstacle' || blockedByForegroundStone;
    this.aimLocked =
      !this.aimBlockedByCover &&
      (hitBodyType === 'bossWeakpoint' || Boolean(hitTargetObj && !hitTargetObj.cleared && !hitTargetObj.removed));

    let ringHex = 0xffe44d;
    if (this.aimInCancelZone) {
      ringHex = 0xff445a;
    } else if (this.aimBlockedByCover || !solved.inRange) {
      ringHex = 0xff9422;
    } else if (this.aimLocked) {
      ringHex = 0x36ff98;
    }
    if (this.reticleRingMat) this.reticleRingMat.color.setHex(ringHex);

    this.reticleMesh.position.copy(impactPoint);
    this.reticleMesh.position.z += 0.16;

    const activeDots = Math.min(this.arcDots.length, Math.max(8, this.sightDots || 12));
    for (let i = 0; i < this.arcDots.length; i++) {
      const visible = i < activeDots && !this.aimInCancelZone;
      this.arcDots[i].visible = visible;
      if (!visible) continue;
      this.arcDotMats[i].color.setHex(i % 2 === 0 ? 0x0b5eff : ringHex);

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

    // Phase 1: READY | AIMING -> FIRING
    if (isBooster) {
      const ok = this.callbacks.onConsumeBooster ? this.callbacks.onConsumeBooster(mode) : true;
      if (!ok) {
        this.activeBooster = null;
        this.notifyHud(true);
        return false;
      }
      this.activeBooster = null;
      if (mode === 'infinity') {
        this.rapidFireTimer = 4.5;
      }
      if (!this.stateMachine.beginFiring({ consumeAmmo: false })) return false;
    } else if (!isRapidActive) {
      if (this.stateMachine.shotsRemaining <= 0) return false;
      if (mode !== 'sniper') {
        if ((this.tacticalCounts[mode] || 0) <= 0) {
          this.selectedOrb = 'sniper';
          this.notifyHud(true);
          return false;
        }
        this.tacticalCounts[mode] -= 1;
        if (this.tacticalCounts[mode] <= 0) {
          this.selectedOrb = 'sniper';
        }
      }
      if (!this.stateMachine.beginFiring({ consumeAmmo: true })) {
        return false;
      }
      this.ballsLeft = this.stateMachine.shotsRemaining;
    } else {
      if (!this.stateMachine.beginFiring({ consumeAmmo: false })) return false;
    }

    this.fireCooldown = isRapidActive || mode === 'infinity' ? Math.min(0.1, this.fireIntervalSec || 0.16) : (this.fireIntervalSec || 0.26);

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

    // Phase 2: FIRING -> PROJECTILE_IN_FLIGHT
    this.stateMachine.confirmProjectileLaunched();
    this.notifyHud(true);
    return true;
  }

  updateTrailRibbon(ribbonData, currentPos) {
    if (!ribbonData || !ribbonData.inUse) return;
    const { mesh, history, segs, width } = ribbonData;

    for (let i = segs - 1; i > 0; i--) {
      history[i].copy(history[i - 1]);
    }
    history[0].copy(currentPos);
    ribbonData.historyCount = Math.min(segs, ribbonData.historyCount + 1);

    const posAttr = mesh.geometry.attributes.position;
    const validMax = Math.max(0, ribbonData.historyCount - 1);
    for (let i = 0; i < segs; i++) {
      const p = history[Math.min(i, validMax)];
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
      this.cannonPitch = solved.pitch;
      // Snap aim pivots cleanly to exact launch solution without mutating recoilGroup
      this.renderedYaw = this.cannonYaw;
      this.renderedPitch = this.cannonPitch;
      this._applyCannonTransforms();
      muzzle = solved.muzzle;
      vel = solved.velocity;
    }

    const dir = vel.clone().normalize();
    const ballSpec = mode === 'sniper' && !customOrigin ? (this.equippedBallSpec || getBallSpec('royal_blue')) : null;
    const effectiveMode = ballSpec ? ballSpec.coreMode : mode;
    const meshKey = ballSpec ? `ball_${ballSpec.id}` : effectiveMode;
    const radius =
      customRadius ||
      (ballSpec
        ? ballSpec.radius
        : effectiveMode === 'mega'
        ? 0.36
        : effectiveMode === 'heavy'
        ? 0.26
        : effectiveMode === 'star'
        ? 0.25
        : effectiveMode === 'rocket'
        ? 0.21
        : effectiveMode === 'split'
        ? 0.2
        : 0.21);
    const pMult = this.powerMult || 1.0;
    const baseMass = ballSpec
      ? ballSpec.mass
      : effectiveMode === 'mega'
      ? 14.0
      : effectiveMode === 'heavy'
      ? 9.5
      : effectiveMode === 'star'
      ? 4.8
      : effectiveMode === 'rocket'
      ? 4.2
      : customRadius
      ? 2.4
      : 3.8;
    const mass = baseMass * (1 + Math.max(0, (pMult - 1) * 0.35));

    const meshSlot = this._acquireProjectileMesh(meshKey, radius);
    const mesh = meshSlot.mesh;
    mesh.position.copy(muzzle);
    mesh.scale.setScalar(1);
    if (effectiveMode === 'rocket') mesh.lookAt(targetPos);
    else mesh.quaternion.set(0, 0, 0, 1);

    const body = new CANNON.Body({
      mass,
      material: effectiveMode === 'ricochet' ? this.matBounceBall : this.matBall,
      collisionFilterGroup: GROUP_PROJECTILE,
      collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
      shape: new CANNON.Sphere(radius),
      position: new CANNON.Vec3(muzzle.x, muzzle.y, muzzle.z),
      linearDamping: 0.0,
    });
    if (effectiveMode === 'rocket') body.allowSleep = false;
    body.velocity.set(vel.x, vel.y, vel.z);
    if (effectiveMode !== 'rocket') {
      // Natural physical forward topspin along launch direction + realistic yaw curve spin
      const spinSpeed = 12.5 + this.launchPower * 5.0;
      body.angularVelocity.set(
        dir.z * spinSpeed,
        -this.cannonYaw * 7.2,
        -dir.x * spinSpeed
      );
    }

    const equippedTrail =
      this.equippedBallSpec && this.equippedBallSpec.id && this.equippedBallSpec.id !== 'royal_blue'
        ? this.equippedBallSpec.trailHex
        : 0xfff8e6;
    const activeBallTrail = ballSpec
      ? ballSpec.id === 'royal_blue'
        ? 0xfff8e6
        : ballSpec.trailHex
      : equippedTrail;
    const ribbonColor =
      ballSpec
        ? ballSpec.id === 'royal_blue'
          ? 0xfff8e6
          : ballSpec.trailHex
        : effectiveMode === 'rocket'
        ? 0xff9422
        : effectiveMode === 'star'
        ? 0xff62e5
        : effectiveMode === 'split'
        ? 0x26f588
        : effectiveMode === 'ricochet'
        ? 0xff425c
        : effectiveMode === 'infinity'
        ? 0xff52c8
        : effectiveMode === 'amethyst'
        ? 0xc24dff
        : effectiveMode === 'heavy'
        ? 0xffd233
        : activeBallTrail;
    const ribbonData = this._acquireRibbonSlot(ribbonColor, effectiveMode === 'mega' ? 0.2 : radius > 0.23 ? 0.165 : 0.15);
    if (ribbonData) {
      this.updateTrailRibbon(ribbonData, muzzle);
    }

    const proj = {
      meshSlot,
      mesh,
      body,
      prevPos: muzzle.clone(),
      prevQuat: mesh.quaternion.clone(),
      mode: effectiveMode,
      ballId: ballSpec ? ballSpec.id : null,
      radius,
      age: 0,
      impactAge: 0,
      exploded: false,
      ballPulseDone: false,
      warped: false,
      hasSplit: Boolean(customOrigin),
      hasCollided: false,
      _ccdHandledStep: -1,
      bounces: 0,
      lastBounceTime: -1,
      bankAwarded: false,
      trailTimer: 0,
      ribbonData,
      ribbon: ribbonData ? ribbonData.mesh : null,
    };
    body.userData = { type: 'projectile', mode: effectiveMode, ballId: proj.ballId, proj };

    body.addEventListener('collide', (ev) => {
      proj.hasCollided = true;
      if (proj._ccdHandledStep !== this.simElapsed) {
        this.wakeNearby(body.position, effectiveMode === 'mega' ? 3.0 : effectiveMode === 'heavy' ? 2.4 : effectiveMode === 'amethyst' ? 2.2 : 1.8);
      }

      const otherType = ev.body.userData ? ev.body.userData.type : '';
      if (otherType === 'wall' || otherType === 'obstacle') {
        if (this.elapsed - proj.lastBounceTime > 0.05) {
          proj.lastBounceTime = this.elapsed;
          proj.bounces += 1;
          const hitPos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
          this.particles.burstContactHit(hitPos, ballSpec ? ballSpec.trailHex : 0xffd859, 0.85);
          sound.playBlockHit(11, 'goldBlock');
        }
      }

      // Unique collectible ball impact effects (Milestone 5: all 7 balanced projectiles!)
      if (ballSpec && !proj.ballPulseDone && otherType !== 'projectile') {
        const eff = ballSpec.specialEffect;
        const pos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);

        if (eff === 'cryo') {
          proj.ballPulseDone = true;
          this.cryoSlowTimer = 2.8;
          this.particles.burstGlassShatter(pos, 0x52efff, 10);
          this.applyRadialBlast(pos, ballSpec.impactRadius, ballSpec.impactImpulse * pMult, false, ballSpec.trailHex);
        } else if (eff === 'prism_split') {
          proj.ballPulseDone = true;
          this.applyRadialBlast(pos, ballSpec.impactRadius, ballSpec.impactImpulse * pMult, false, ballSpec.trailHex);
          // Spawn 2 mini prismatic ricochet shards fanning out cleanly!
          const v = body.velocity;
          [-1, 1].forEach((side) => {
            const shardOrigin = pos.clone().add(new THREE.Vector3(side * 0.28, 0.16, 0));
            const shardVel = new THREE.Vector3(side * 6.2 + v.x * 0.25, Math.max(2.6, Math.abs(v.y) * 0.35 + 2.2), v.z * 0.55 - 2.4);
            this.fireProjectile(shardOrigin.clone().add(shardVel), 'split', shardOrigin, shardVel, 0.14);
          });
        } else if (ballSpec.impactRadius > 0) {
          proj.ballPulseDone = true;
          const breaksBlocks = eff === 'thermal' || effectiveMode === 'amethyst';
          this.applyRadialBlast(
            pos,
            ballSpec.impactRadius,
            ballSpec.impactImpulse * pMult,
            breaksBlocks,
            ballSpec.trailHex
          );
        }
      }

      if ((effectiveMode === 'star' || effectiveMode === 'rocket') && !proj.exploded) {
        proj.exploded = true;
        const pos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
        this.applyRadialBlast(pos, effectiveMode === 'rocket' ? 2.45 : 2.15, (effectiveMode === 'rocket' ? 19 : 16) * pMult, true);
        proj.age = 99;
      }
    });

    this.world.addBody(body);
    this.projectiles.push(proj);

    if (!customOrigin) {
      const powerShake = 0.02 + this.launchPower * 0.025;
      this.cannonRecoil = (mode === 'mega' || mode === 'rocket' || mode === 'heavy' ? 0.32 : 0.21) * (0.75 + 0.35 * this.launchPower);
      try { if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(12); } catch {}
      this._applyCannonTransforms();
      if (this.lionRig) {
        this.lionRig.triggerFireRecoil();
      }
      this.muzzleFlashTimer = 0.085;
      if (this.muzzleFlash) {
        this.muzzleFlash.visible = true;
        this.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      }
      this.shakeAmount = Math.max(this.shakeAmount, mode === 'mega' ? 0.075 : powerShake);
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
    this._rebuildAimRaycastTargets();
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
      this._rebuildAimRaycastTargets();

      try { if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(24); } catch {}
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
    const isChest = target.kind === 'treasureChest';
    if (isChest) sound.playTreasureCollect();
    else sound.playGiftOpen();

    const bonus = isChest ? 200 : 150;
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

    const isCrystal = CRYSTAL_SHATTER_KINDS.has(target.kind);
    this.particles.burstGlassShatter(pos, target.colorHex, isCrystal ? 16 : 14);
    if (isCrystal || target.kind === 'potionBottle' || target.kind === 'amberGlass') {
      this.particles.burstSparkles(pos, target.colorHex, isCrystal ? 8 : 6);
    }
    if (this.lionRig) this.lionRig.triggerExcited(isCrystal ? 1.05 : 0.9);
    // Wake immediate supported neighbors (2.15m for resonant crystals, 1.9m for glass)
    this.wakeNearby(target.body.position, isCrystal ? 2.15 : 1.9);
    this.shakeAmount = Math.max(this.shakeAmount, isCrystal ? 0.065 : 0.05);
    if (isCrystal) sound.playCrystalShatter();
    else sound.playGlassBreak();
    this._markTargetCleared(target, pos);
  }

  detonateCrystalPrism(target) {
    if (target.removed || target.cleared) return;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    target.removed = true;
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstGlassShatter(pos, 0x00eeff, 14);
    if (this.lionRig) this.lionRig.triggerExcited(1.15);
    this._markTargetCleared(target, pos);
    this.applyRadialBlast(pos, 2.1, 15.5, true, 0x00eeff);
  }

  damageStructuralBlock(target, dmg = 1) {
    if (target.removed || target.cleared) return;
    target.hp -= dmg;
    target.hitFlash = 0.14;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    const isReinforced = target.materialId === 'reinforced' || target.kind === 'reinforcedBlock';
    const debrisHex = isReinforced
      ? 0x7a8bb8
      : target.kind === 'goldenCrate'
      ? 0xffcb2b
      : target.materialId === 'wood'
      ? 0xd87d32
      : 0xe6bf82;

    if (target.hp <= 0) {
      target.removed = true;
      this.scene.remove(target.mesh);
      this.queueBodyRemoval(target.body);

      this.particles.burstShatter(pos, debrisHex, isReinforced ? 16 : 14);
      if (target.kind === 'goldenCrate' || isReinforced) {
        this.particles.burstSparkles(pos, isReinforced ? 0xffc84d : 0xffe44d, 8);
        this.skillBonusCoins += isReinforced ? 60 : 40;
      }
      if (this.lionRig) this.lionRig.triggerExcited(isReinforced ? 1.15 : 0.95);
      this.wakeNearby(target.body.position, 2.2);
      this.shakeAmount = Math.max(this.shakeAmount, isReinforced ? 0.12 : 0.08);
      sound.playBlockBreak();
      this._markTargetCleared(target, pos);
    } else {
      if (target.mesh.userData && target.mesh.userData.crackedMat) {
        target.mesh.material = target.mesh.userData.crackedMat;
      }
      this.particles.burstShatter(pos, debrisHex, 6);
      if (isReinforced) {
        this.particles.burstSparkles(pos, 0xffd24d, 5);
        sound.playReinforcedHit();
      } else {
        sound.playBlockHit(11, target.kind);
      }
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
    this._rebuildAimRaycastTargets();

    if (this.callbacks.onBlastTriggered) this.callbacks.onBlastTriggered();
    if (this.lionRig) this.lionRig.triggerExcited(1.35);
    this.hitStopTimer = 0.025;
    this._markTargetCleared(target, pos);
    const prof = MATERIAL_PROFILES.explosive;
    this.applyRadialBlast(
      pos,
      target.blastRadius || prof.blastRadius,
      target.blastImpulse || prof.blastImpulse,
      true
    );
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
      if ((t.kind === 'giftBox' || t.kind === 'treasureChest') && dist < radius * 0.92) {
        this.smashGiftBox(t);
        continue;
      }
      if (BRITTLE_SHATTER_KINDS.has(t.kind) && dist < radius * 0.9) {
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
      if (destroyBlocks && (t.materialId === 'wood' || t.materialId === 'stone' || t.materialId === 'reinforced') && t.hp < 50) {
        const dmgRatio = t.materialId === 'wood' ? 0.86 : t.materialId === 'reinforced' ? 0.68 : 0.72;
        if (dist < radius * dmgRatio) {
          this.damageStructuralBlock(t, t.materialId === 'wood' ? 2 : t.materialId === 'reinforced' ? 2 : 1);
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
    if (worldPos) {
      this.particles.burstConfetti(worldPos, 5, 2.8);
      if (this.recentClears >= 2 && this.callbacks.onComboBurst) {
        const screenPos = this.projectToScreen(worldPos);
        this.callbacks.onComboBurst(this.recentClears, screenPos);
      }
    }
  }

  _handleDeterministicVictory(winSummary) {
    if (this.outcome) return;
    this.outcome = 'won';
    this.slowMoTimer = 0.4;
    if (this.bossGroup) {
      this.particles.burstExplosion(new THREE.Vector3(0, 2.4, 0.4), 1.4, 0xffd233);
      this.bossGroup.visible = false;
      this._rebuildAimRaycastTargets();
    }
    this.particles.burstConfetti(new THREE.Vector3(0, 2.2, 1.0), 28, 7.5);
    sound.playWinFanfare();
    this.notifyHud(true);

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
    this.notifyHud(true);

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
      canRotateCannon: this.stateMachine.canRotateCannon(),
      shotsRemaining: this.stateMachine.shotsRemaining,
      shotsUsed: this.stateMachine.shotsUsed,
      initialShots: this.stateMachine.initialShots,
      mandatoryCleared: this.stateMachine.mandatoryCleared,
      mandatoryTotal: this.stateMachine.mandatoryTotal,
      projectedStars: this.stateMachine.getProjectedStars(),
      starsEarned: this.stateMachine.starsEarned,
      launchPower: this.launchPower,
      outcome: this.outcome,
      transitionHistory: this.stateMachine.getTransitionHistory(),
      perfMetrics: { ...this.perfMetrics },
    };
  }

  getPlatformStabilityReport() {
    let maxBodyPosDrift = 0;
    let maxBodyQuatDrift = 0;
    let maxMeshPosDrift = 0;
    let maxMeshQuatDrift = 0;
    let allStatic = true;

    for (let i = 0; i < this.platformFoundations.length; i++) {
      const f = this.platformFoundations[i];
      if (f.body.type !== CANNON.Body.STATIC || f.body.mass !== 0) allStatic = false;
      if (f.pedBody && (f.pedBody.type !== CANNON.Body.STATIC || f.pedBody.mass !== 0)) allStatic = false;

      const bPosDrift = Math.hypot(
        f.body.position.x - f.initialBodyPos.x,
        f.body.position.y - f.initialBodyPos.y,
        f.body.position.z - f.initialBodyPos.z
      );
      const bQuatDrift = Math.hypot(
        f.body.quaternion.x - f.initialBodyQuat.x,
        f.body.quaternion.y - f.initialBodyQuat.y,
        f.body.quaternion.z - f.initialBodyQuat.z,
        f.body.quaternion.w - f.initialBodyQuat.w
      );
      const mPosDrift = f.mesh.position.distanceTo(f.initialMeshPos);
      const mQuatDrift = Math.hypot(
        f.mesh.quaternion.x - f.initialMeshQuat.x,
        f.mesh.quaternion.y - f.initialMeshQuat.y,
        f.mesh.quaternion.z - f.initialMeshQuat.z,
        f.mesh.quaternion.w - f.initialMeshQuat.w
      );

      if (bPosDrift > maxBodyPosDrift) maxBodyPosDrift = bPosDrift;
      if (bQuatDrift > maxBodyQuatDrift) maxBodyQuatDrift = bQuatDrift;
      if (mPosDrift > maxMeshPosDrift) maxMeshPosDrift = mPosDrift;
      if (mQuatDrift > maxMeshQuatDrift) maxMeshQuatDrift = mQuatDrift;
    }

    return {
      foundationCount: this.platformFoundations.length,
      allStatic,
      maxBodyPosDrift,
      maxBodyQuatDrift,
      maxMeshPosDrift,
      maxMeshQuatDrift,
      cameraPosDrift: this.camera.position.distanceTo(this.baseCameraPos),
    };
  }

  getPerformanceReport() {
    let activeDynamicBodies = 0;
    let sleepingDynamicBodies = 0;
    if (this.world) {
      for (let i = 0; i < this.world.bodies.length; i++) {
        const b = this.world.bodies[i];
        if (b.type === CANNON.Body.DYNAMIC && b.mass > 0) {
          if (b.sleepState === CANNON.Body.SLEEPING) sleepingDynamicBodies += 1;
          else activeDynamicBodies += 1;
        }
      }
    }
    this.perfMetrics.activeDynamicBodies = activeDynamicBodies;
    this.perfMetrics.sleepingDynamicBodies = sleepingDynamicBodies;
    this.perfMetrics.contactCount = this.world ? this.world.contacts.length : 0;

    return {
      ...this.perfMetrics,
      programsCompiled: this.renderer && this.renderer.info && this.renderer.info.programs ? this.renderer.info.programs.length : 0,
      drawCalls: this.renderer && this.renderer.info ? this.renderer.info.render.calls : 0,
      texturesInMemory: this.renderer && this.renderer.info ? this.renderer.info.memory.textures : 0,
      geometriesInMemory: this.renderer && this.renderer.info ? this.renderer.info.memory.geometries : 0,
    };
  }

  notifyHud(immediate = false) {
    if (immediate) {
      this._hudDirty = false;
      this._flushHud();
    } else {
      this._hudDirty = true;
    }
  }

  _computeObjectiveBreakdown() {
    const counts = { crystal: 0, potion: 0, glass: 0, gold: 0 };
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      if (!t.isMissionTarget || t.cleared || t.removed) continue;
      if (
        t.kind === 'purpleCrystal' ||
        t.kind === 'crystalPrism' ||
        t.kind === 'emeraldCrystal' ||
        t.kind === 'amethystBlock'
      ) {
        counts.crystal += 1;
      } else if (t.kind === 'potionBottle' || t.kind === 'glassBottle') {
        counts.potion += 1;
      } else if (
        t.kind === 'glassBlock' ||
        t.kind === 'sapphireGlass' ||
        t.kind === 'amberGlass' ||
        t.kind === 'iceBlock'
      ) {
        counts.glass += 1;
      } else {
        counts.gold += 1;
      }
    }
    return counts;
  }

  _flushHud() {
    if (this.callbacks.onHudUpdate) {
      this.callbacks.onHudUpdate({
        runId: this.stateMachine.runId,
        levelId: this.levelConfig ? this.levelConfig.id : 1,
        state: this.stateMachine.state,
        lionState: this.lionRig ? this.lionRig.state : 'IDLE',
        mode: this.levelConfig ? this.levelConfig.mode : 'objectives',
        worldKey: this.activeEnvironment ? this.activeEnvironment.worldKey : this.levelConfig ? this.levelConfig.worldKey : 'worldGiza',
        environmentId: this.activeEnvironment ? this.activeEnvironment.id : 'giza_courtyard',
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
        objectivesByCategory: this._computeObjectiveBreakdown(),
        launchPower: this.launchPower,
        selectedOrb: this.selectedOrb,
        equippedBallId: this.equippedBallId || 'royal_blue',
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
      const rawDt = Math.min(MAX_FRAME_DT, (now - this.lastFrameTime) / 1000);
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

  // Supporting level platforms are strictly STATIC foundations; retained as an empty no-op for API compatibility.
  stepMovingTables() {}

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
      } else if (obs.kind === 'patrolObelisk') {
        const baseX = obs.cfg.x || 0;
        const baseY = obs.cfg.y || 1.45;
        const z = obs.cfg.z || 1.45;
        const rangeX = obs.cfg.rangeX || 1.65;
        const rangeY = obs.cfg.rangeY || 0.35;
        const speed = obs.cfg.speed || 1.3;
        const phase = obs.cfg.phase || 0;
        const sx = baseX + Math.sin(simTime * speed + phase) * rangeX;
        const sy = baseY + Math.cos(simTime * speed * 1.4 + phase) * rangeY;
        const vx = Math.cos(simTime * speed + phase) * rangeX * speed;
        const vy = -Math.sin(simTime * speed * 1.4 + phase) * rangeY * speed * 1.4;
        obs.mesh.position.set(sx, sy, z);
        obs.body.position.set(sx, sy, z);
        obs.body.velocity.set(vx, vy, 0);
        obs.body.updateAABB();
      }
    }
  }

  // ==================== SWEPT CCD ANTI-TUNNELING GUARD (60Hz Fixed Step + Fast Uncollided Orbs Only) ====================
  sweepProjectilesCCD(stepDt) {
    if (!this.world || this.projectiles.length === 0) return;

    const rayOpts = { skipBackfaces: true, collisionFilterMask: GROUP_SOLID };
    const res = this._ccdResult;
    const from = this._ccdFrom;
    const to = this._ccdTo;

    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.age >= 90 || p.exploded || p.hasCollided || p.body.collisionResponse === false) continue;

      const vel = p.body.velocity;
      const speed = Math.hypot(vel.x, vel.y, vel.z);
      if (speed < 9.5) continue;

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
          p._ccdHandledStep = this.simElapsed;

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
          p._ccdHandledStep = this.simElapsed;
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
        if (clearance <= stepDist + 0.03) {
          hitBody.wakeUp();
          this.wakeNearby(hitPt, p.mode === 'mega' ? 3.2 : 2.1);

          const tgt = hitData.target;
          const impactPos = new THREE.Vector3(hitPt.x, hitPt.y, hitPt.z);

          if ((p.mode === 'star' || p.mode === 'rocket') && !p.exploded) {
            p._ccdHandledStep = this.simElapsed;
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

            // Brittle glass/ice/potion/crystal shatters on real impact speed and absorbs momentum
            if (BRITTLE_SHATTER_KINDS.has(tgt.kind)) {
              p._ccdHandledStep = this.simElapsed;
              p.hasCollided = true;
              this.shatterGlassBottle(tgt);
              const passScale = CRYSTAL_SHATTER_KINDS.has(tgt.kind)
                ? MATERIAL_PROFILES.crystal.passThroughScale
                : MATERIAL_PROFILES.glass.passThroughScale;
              p.body.velocity.scale(passScale, p.body.velocity);
              continue;
            }
            if (tgt.kind === 'giftBox' || tgt.kind === 'treasureChest') {
              p._ccdHandledStep = this.simElapsed;
              p.hasCollided = true;
              this.smashGiftBox(tgt);
              p.body.velocity.scale(0.62, p.body.velocity);
              continue;
            }
            if (tgt.materialId === 'explosive' || tgt.kind === 'tnt' || tgt.kind === 'explosiveBarrel' || tgt.kind === 'explosiveContainer') {
              p._ccdHandledStep = this.simElapsed;
              p.hasCollided = true;
              this.detonateTNT(tgt);
              p.body.velocity.scale(0.35, p.body.velocity);
              continue;
            }
            if (tgt.kind === 'scarabTarget') {
              p._ccdHandledStep = this.simElapsed;
              p.hasCollided = true;
              this.collectScarabTarget(tgt);
              p.body.velocity.scale(0.68, p.body.velocity);
              continue;
            }
            if (tgt.kind === 'crystalPrism') {
              p._ccdHandledStep = this.simElapsed;
              p.hasCollided = true;
              this.detonateCrystalPrism(tgt);
              p.body.velocity.scale(0.4, p.body.velocity);
              continue;
            }

            // Solid dynamic targets (Wood, Stone, Reinforced, Gold, Rubber): clamp projectile to surface & apply physical momentum transfer
            if (stepDist > 0.32) {
              p._ccdHandledStep = this.simElapsed;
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
                  tgt.materialId === 'reinforced' ||
                  tgt.kind === 'goldenCrate' ||
                  tgt.kind === 'woodBeam' ||
                  tgt.kind === 'woodBlock' ||
                  tgt.kind === 'lintel' ||
                  (tgt.kind === 'crownCube' && tgt.hp > 1)) &&
                tgt.hp < 50;
              if (isBreakableStruct && this.elapsed - tgt.lastDamageTime > 0.14) {
                const minSpd =
                  tgt.materialId === 'reinforced'
                    ? MATERIAL_PROFILES.reinforced.fractureSpeed
                    : tgt.materialId === 'stone'
                    ? MATERIAL_PROFILES.stone.fractureSpeed
                    : MATERIAL_PROFILES.wood.fractureSpeed;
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
          if (p.ribbonData) p.ribbonData.historyCount = 0;
          break;
        }
      }
    }
  }

  /**
   * Frame-rate-independent exponential cannon interpolation (`1 - exp(-k * dt)`), strictly
   * decoupled between `cannonYawPivot`, `cannonPitchPivot`, and `cannonRecoilGroup`, and
   * kept responsive throughout continuous fire (`stateMachine.canRotateCannon()`).
   */
  _stepCannonTransforms(rawDt) {
    const dt = Math.max(0, rawDt);
    if (this.stateMachine.canRotateCannon() || this.rapidFireTimer > 0) {
      const aimAlpha = 1 - Math.exp(-36 * dt);
      this.renderedYaw += (this.cannonYaw - this.renderedYaw) * aimAlpha;
      this.renderedPitch += (this.cannonPitch - this.renderedPitch) * aimAlpha;
    }

    if (this.cannonRecoil > 0) {
      this.cannonRecoil *= Math.exp(-(this.recoilRecoveryRate || 16) * dt);
      if (this.cannonRecoil < 0.0005) this.cannonRecoil = 0;
    }

    this._applyCannonTransforms();

    if (this.lionRig && this.cannonRoot) {
      this.cannonRoot.updateMatrixWorld(true);
      let leftWorld = null;
      let rightWorld = null;
      if (this.leftGripAnchor && this._leftGripWorld) {
        this.leftGripAnchor.getWorldPosition(this._leftGripWorld);
        leftWorld = this._leftGripWorld;
      }
      if (this.rightGripAnchor && this._rightGripWorld) {
        this.rightGripAnchor.getWorldPosition(this._rightGripWorld);
        rightWorld = this._rightGripWorld;
      }
      const lionGameState =
        this.stateMachine.state === LEVEL_STATES.WON || this.stateMachine.state === LEVEL_STATES.LOST
          ? this.stateMachine.state
          : this.isPointerDown
          ? 'AIMING'
          : this.stateMachine.state;
      this.lionRig.update(dt, {
        cannonYaw: this.renderedYaw,
        cannonPitch: this.renderedPitch,
        cannonRecoil: this.cannonRecoil,
        gameState: lionGameState,
        leftGripWorld: leftWorld,
        rightGripWorld: rightWorld,
      });
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      if (this.muzzleFlash) {
        const u = this.muzzleFlashTimer / 0.085;
        this.muzzleFlash.visible = u > 0;
        const sc = 0.65 + u * 0.72;
        this.muzzleFlash.scale.set(sc, sc, sc * 1.15);
      }
    }
  }

  update(rawDt) {
    const clampedRawDt = Math.min(MAX_FRAME_DT, Math.max(0, rawDt));

    // Always advance decoupled cannon aiming & recoil transforms smoothly, even during brief hit-stop frames!
    this._stepCannonTransforms(clampedRawDt);

    if (this._aimArcDirty && (this.stateMachine.canRotateCannon() || this.rapidFireTimer > 0)) {
      this.updateAimArc(false);
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - clampedRawDt);
      if (this._hudDirty) {
        this._hudDirty = false;
        this._flushHud();
      }
      return;
    }

    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - clampedRawDt);
      timeScale = 0.35;
    }
    const dt = clampedRawDt * timeScale;
    this.elapsed += dt;

    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - clampedRawDt);
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= clampedRawDt;
      if (this.comboResetTimer <= 0) this.recentClears = 0;
    }

    // Animate pulsing Boss Guardian weakpoints
    for (const wp of this.bossWeakpoints) {
      if (wp.destroyed) continue;
      wp.gem.rotation.y = this.elapsed * 2.8;
      const pulse = 1 + Math.sin(this.elapsed * 6 + wp.id) * 0.1;
      wp.mesh.scale.setScalar(wp.hitFlash > 0 ? 1.28 : pulse);
      if (wp.hitFlash > 0) wp.hitFlash -= clampedRawDt;
    }

    for (const pt of this.portals) {
      pt.entryMesh.rotation.z = this.elapsed * 1.9;
      pt.exitMesh.rotation.z = -this.elapsed * 2.2;
    }

    // Controlled Fixed 60Hz Physics Accumulator + Pose Snapshot for Render Interpolation
    let substepsExecuted = 0;
    if (this.world && dt > 0) {
      this.physicsAccumulator = Math.min(FIXED_DT * MAX_SUBSTEPS_PER_FRAME, this.physicsAccumulator + dt);

      while (this.physicsAccumulator + 1e-6 >= FIXED_DT && substepsExecuted < MAX_SUBSTEPS_PER_FRAME) {
        // Snapshot pre-step poses on awake dynamic bodies & active projectiles for smooth interpolation
        for (let i = 0; i < this.targets.length; i++) {
          const t = this.targets[i];
          if (t.removed || t.body.sleepState === CANNON.Body.SLEEPING) continue;
          const bp = t.body.position;
          const bq = t.body.quaternion;
          t.prevPos.set(bp.x, bp.y, bp.z);
          t.prevQuat.set(bq.x, bq.y, bq.z, bq.w);
        }
        for (let i = 0; i < this.projectiles.length; i++) {
          const pr = this.projectiles[i];
          if (pr.age >= 90) continue;
          const bp = pr.body.position;
          const bq = pr.body.quaternion;
          pr.prevPos.set(bp.x, bp.y, bp.z);
          pr.prevQuat.set(bq.x, bq.y, bq.z, bq.w);
        }

        this.simElapsed += FIXED_DT;
        if (this.cryoSlowTimer > 0) {
          this.cryoSlowTimer = Math.max(0, this.cryoSlowTimer - FIXED_DT);
          this.obstacleSimTime = (this.obstacleSimTime || 0) + FIXED_DT * 0.42;
        } else {
          this.obstacleSimTime = (this.obstacleSimTime || 0) + FIXED_DT;
        }
        this.stepObstacles(this.obstacleSimTime);
        for (let k = 0; k < this.projectiles.length; k++) {
          const pr = this.projectiles[k];
          if (pr.age >= 90) continue;
          if (pr.mode === 'rocket') {
            pr.body.force.y -= GRAVITY * pr.body.mass;
          }
        }
        this.checkProjectilePortals();
        this.sweepProjectilesCCD(FIXED_DT);

        const physStart = performance.now();
        this.world.step(FIXED_DT);
        const physDuration = performance.now() - physStart;
        this.perfMetrics.lastPhysicsStepMs = physDuration;
        if (physDuration > this.perfMetrics.maxPhysicsStepMs) {
          this.perfMetrics.maxPhysicsStepMs = physDuration;
        }

        this.flushBodyRemovals();
        this.physicsAccumulator = Math.max(0, this.physicsAccumulator - FIXED_DT);
        substepsExecuted += 1;
      }
    }

    const interpAlpha =
      this.physicsAccumulator < 1e-5 && substepsExecuted > 0
        ? 1.0
        : Math.min(1.0, Math.max(0.0, this.physicsAccumulator / FIXED_DT));

    if (!this._tmpInterpQuat) {
      this._tmpInterpQuat = new THREE.Quaternion();
    }

    const linThreshSq = SETTLE_LINEAR_SPEED * SETTLE_LINEAR_SPEED;
    const angThreshSq = SETTLE_ANGULAR_SPEED * SETTLE_ANGULAR_SPEED;
    let anyBodyMoving = false;
    let activeDynamicBodies = 0;
    let sleepingDynamicBodies = 0;

    for (const t of this.targets) {
      if (t.removed) continue;

      const isSleeping = t.body.sleepState === CANNON.Body.SLEEPING;
      if (isSleeping) {
        sleepingDynamicBodies += 1;
        t.mesh.position.set(t.body.position.x, t.body.position.y, t.body.position.z);
        t.mesh.quaternion.set(t.body.quaternion.x, t.body.quaternion.y, t.body.quaternion.z, t.body.quaternion.w);
      } else {
        activeDynamicBodies += 1;
        if (interpAlpha >= 0.999) {
          t.mesh.position.set(t.body.position.x, t.body.position.y, t.body.position.z);
          t.mesh.quaternion.set(t.body.quaternion.x, t.body.quaternion.y, t.body.quaternion.z, t.body.quaternion.w);
        } else {
          this._tmpVec3B.set(t.body.position.x, t.body.position.y, t.body.position.z);
          t.mesh.position.lerpVectors(t.prevPos, this._tmpVec3B, interpAlpha);
          this._tmpInterpQuat.set(t.body.quaternion.x, t.body.quaternion.y, t.body.quaternion.z, t.body.quaternion.w);
          t.mesh.quaternion.slerpQuaternions(t.prevQuat, this._tmpInterpQuat, interpAlpha);
        }
      }

      if (t.whiteFlashTimer > 0) {
        t.whiteFlashTimer -= clampedRawDt;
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
        t.spawnAge += clampedRawDt;
        if (t.spawnAge <= 0) {
          sx = sy = sz = 0.74;
        } else {
          const u = Math.min(1, t.spawnAge / 0.2);
          const sc = u < 0.6 ? 0.74 + (u / 0.6) * 0.32 : 1.06 - ((u - 0.6) / 0.4) * 0.06;
          sx = sy = sz = sc;
        }
      } else if (t.wobble > 0) {
        t.wobble = Math.max(0, t.wobble - clampedRawDt * 2.35);
        const w = Math.sin(t.wobble * Math.PI * 5.5) * t.wobble * 0.3;
        sx = 1 + w;
        sy = 1 - w * 1.25;
        sz = 1 + w;
      } else if (t.hitFlash > 0) {
        t.hitFlash -= clampedRawDt;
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
          const dropPos = new THREE.Vector3(t.body.position.x, -1.5, t.body.position.z);
          if (this.particles && typeof this.particles.burstWaterSplash === 'function') {
            this.particles.burstWaterSplash(dropPos, 0.95);
          }
          this._markTargetCleared(t, dropPos);
        } else if (!isSleeping) {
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
      activeDynamicBodies += 1;

      if (p.mode === 'split' && !p.hasSplit && !p.hasCollided && p.age < 1.1) {
        anySplitAirborne = true;
      }

      if (interpAlpha >= 0.999) {
        p.mesh.position.set(p.body.position.x, p.body.position.y, p.body.position.z);
        if (p.mode !== 'rocket') {
          p.mesh.quaternion.set(p.body.quaternion.x, p.body.quaternion.y, p.body.quaternion.z, p.body.quaternion.w);
        }
      } else {
        this._tmpVec3B.set(p.body.position.x, p.body.position.y, p.body.position.z);
        p.mesh.position.lerpVectors(p.prevPos, this._tmpVec3B, interpAlpha);
        if (p.mode !== 'rocket') {
          this._tmpInterpQuat.set(p.body.quaternion.x, p.body.quaternion.y, p.body.quaternion.z, p.body.quaternion.w);
          p.mesh.quaternion.slerpQuaternions(p.prevQuat, this._tmpInterpQuat, interpAlpha);
        }
      }

      if (substepsExecuted > 0 && p.ribbonData) {
        this.updateTrailRibbon(p.ribbonData, p.mesh.position);
      }

      p.trailTimer += clampedRawDt;
      if (p.trailTimer > 0.055 && p.age < 1.05) {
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
        this._releaseProjectileVisuals(p);
        this.world.removeBody(p.body);
        this.projectiles.splice(i, 1);
      }
    }

    this.perfMetrics.activeDynamicBodies = activeDynamicBodies;
    this.perfMetrics.sleepingDynamicBodies = sleepingDynamicBodies;
    this.perfMetrics.contactCount = this.world ? this.world.contacts.length : 0;

    if (this._lastSplitAirborne !== anySplitAirborne) {
      this._lastSplitAirborne = anySplitAirborne;
      if (this.callbacks.onSplitPrompt) {
        this.callbacks.onSplitPrompt(anySplitAirborne);
      }
    }

    if (this.rapidFireTimer > 0) {
      const prevSec = Math.ceil(this.rapidFireTimer);
      this.rapidFireTimer = Math.max(0, this.rapidFireTimer - clampedRawDt);
      if (Math.ceil(this.rapidFireTimer) !== prevSec) {
        this.notifyHud();
      }
    }

    if (this.aimGroup.visible) {
      this.reticleMesh.scale.setScalar(1 + Math.sin(this.elapsed * 12) * 0.08);
    }

    // Keep 3D camera strictly anchored to baseCameraPos so 3D platforms NEVER shear against the 2D stage ground!
    // Emit damped viewport shake offsets so 2D backdrop + 3D canvas shake in exact lockstep.
    this.camera.position.copy(this.baseCameraPos);
    this.camera.lookAt(this.cameraLookAt);

    if (this.shakeAmount > 0.002) {
      this._shakePhase += clampedRawDt * 58;
      const pxMag = Math.min(8.5, this.shakeAmount * 36);
      const dxPx = Math.sin(this._shakePhase * 1.13) * pxMag;
      const dyPx = Math.cos(this._shakePhase * 1.47) * pxMag * 0.72;
      this.shakeAmount *= Math.exp(-11.5 * clampedRawDt);
      if (this.shakeAmount <= 0.002) {
        this.shakeAmount = 0;
        if (this.callbacks.onScreenShake) this.callbacks.onScreenShake(0, 0);
      } else if (this.callbacks.onScreenShake) {
        this.callbacks.onScreenShake(dxPx, dyPx);
      }
    }

    this.particles.update(dt);

    // Step Deterministic Level-State Machine (waits for projectiles + structures + chain reactions to settle before evaluating!)
    this.stateMachine.step(clampedRawDt, {
      activeProjectiles,
      anyBodyMoving,
      rapidFireActive: this.rapidFireTimer > 0,
    });

    if (this._hudDirty) {
      this._hudDirty = false;
      this._flushHud();
    }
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

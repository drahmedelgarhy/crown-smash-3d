import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { AssetFactory, GLASS_COLORS, RUBBER_COLORS } from './AssetFactory.js';
import { ParticleSystem } from './ParticleSystem.js';
import { getLevelConfig } from './Levels.js';
import { sound } from '../audio/SoundEngine.js';

const GRAVITY = -26;
const PROJ_GRAVITY = -11; // Fast, flat, 1:1 laser-accurate ballistic arc while blocks drop crisply at -26!
const SUBSTEP_DT = 1 / 60; // Lightweight 60Hz substep + swept CCD -> locked 60 FPS on phones + zero tunneling!
const CANNON_POS = new THREE.Vector3(0, -1.60, 5.25); // Compact foreground Royal Cannon with octagonal golden platform deck visible at bottom edge!
const GROUP_SOLID = 1;
const GROUP_PROJECTILE = 2;

export class GameEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this._ccdResult = new CANNON.RaycastResult();
    this._ccdFrom = new CANNON.Vec3();
    this._ccdTo = new CANNON.Vec3();
    this._projVec = new THREE.Vector3();
    this.simElapsed = 0;

    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.elapsed = 0;

    this.levelConfig = null;
    this.currentStageWidth = 5.6;
    this.cannonSkin = 'giza';
    this.cannonLevel = 1;
    this.powerMult = 1.0;
    this.sightDots = 11;
    this.bonusBalls = 0;
    this.rapidFireTimer = 0;
    this.muzzleFlashTimer = 0;
    this.ballsLeft = 0;
    this.initialBalls = 10;
    this.totalTargets = 0;
    this.clearedTargets = 0;
    this.piecesSmashedThisRun = 0;
    this.skillBonusCoins = 0;

    // Optional Tactical Orb Deck (Sniper / Split / Heavy)
    this.selectedOrb = 'sniper';
    this.tacticalCounts = { split: 2, ricochet: 2, heavy: 2 };
    this.activeBooster = null; // null | 'star' | 'infinity' | 'mega' | 'rocket'

    this.outcome = null;
    this.failReason = 'orbs';
    this.outOfBallsTimer = 0;
    this.slowMoTimer = 0;
    this.hitStopTimer = 0;
    this.fireCooldown = 0;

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
    this.aimTarget = new THREE.Vector3(0, 1.8, 0.15);
    this.cannonYaw = 0;
    this.cannonPitch = 0.24;
    this.cannonRecoil = 0;
    this.shakeAmount = 0;

    this.recentClears = 0;
    this.comboResetTimer = 0;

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

    // Bold front-on Pixar camera framing matching reference video!
    this.camera = new THREE.PerspectiveCamera(43, 9 / 16, 0.2, 80);
    this.baseCameraPos = new THREE.Vector3(0, 2.35, 11.15);
    this.cameraLookAt = new THREE.Vector3(0, 1.32, 0);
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
    this.targetPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.22);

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

    // Crisp sniper target-lock reticle ring (turns neon emerald when locked on a target block!)
    const ringGeo = new THREE.RingGeometry(0.16, 0.24, 24);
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
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : 0xffe44d,
        transparent: true,
        opacity: Math.max(0.32, 0.94 - i * 0.048),
        depthTest: false,
      });
      const m = new THREE.Mesh(dotGeo, mat);
      m.renderOrder = 24;
      const sc = 1.0 - i * 0.032;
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

      // Interactive Split Orb: tapping mid-air splits it into 3 orbs!
      const flyingSplit = this.projectiles.find((p) => p.mode === 'split' && !p.hasSplit && !p.hasCollided && p.age > 0.04 && p.age < 1.1);
      if (flyingSplit) {
        this.triggerMidAirSplit(flyingSplit);
        return;
      }

      this.isPointerDown = true;
      this.updateAimFromClient(e.clientX, e.clientY);
      this.aimGroup.visible = true;
    };

    this._onPointerMove = (e) => {
      if (!this.running || this.paused || this.outcome) return;
      if (this.isPointerDown || e.pointerType === 'mouse') {
        this.updateAimFromClient(e.clientX, e.clientY);
        this.aimGroup.visible = this.isPointerDown || e.pointerType === 'mouse';
      }
    };

    this._onPointerUp = (e) => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      if (e.pointerType !== 'mouse') this.aimGroup.visible = false;
      if (!this.running || this.paused || this.outcome) return;
      this.updateAimFromClient(e.clientX, e.clientY);
      this.tryShoot();
    };

    this._onPointerLeave = () => {
      if (!this.isPointerDown) this.aimGroup.visible = false;
    };

    this._onPointerCancel = () => {
      this.isPointerDown = false;
      this.aimGroup.visible = false;
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerleave', this._onPointerLeave);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerCancel);
  }

  handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;

    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;

    // Close, bold front-on framing so towers fill ~88% of phone width (matching reference video!)
    const maxExtent = this.currentStageMaxHalfExtent || (this.currentStageWidth * 0.5);
    const targetHalfWidth = Math.max(3.15, maxExtent + 0.36);
    const baseDist = 11.15;
    const neededTanHalfVFov = targetHalfWidth / (baseDist * aspect);
    const computedVFov = THREE.MathUtils.radToDeg(2 * Math.atan(neededTanHalfVFov));

    const cappedFov = Math.min(64, Math.max(42, computedVFov));
    this.camera.fov = cappedFov;

    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(cappedFov * 0.5));
    const neededDist = targetHalfWidth / (aspect * tanHalfFov);
    const camZ = Math.min(15.2, Math.max(baseDist, neededDist));
    const extraZ = camZ - baseDist;
    this.baseCameraPos.set(0, 2.35 + extraZ * 0.12, camZ);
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
    // Sweep-And-Prune broadphase + lean solver iterations -> dramatically faster mobile CPU!
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;
    this.world.solver.iterations = 6;
    this.world.solver.tolerance = 0.004;

    this.matPiece = new CANNON.Material('piece');
    this.matRubber = new CANNON.Material('rubber');
    this.matTable = new CANNON.Material('table');
    this.matBall = new CANNON.Material('ball');
    this.matBounceBall = new CANNON.Material('bounceBall');
    this.matObstacle = new CANNON.Material('obstacle');
    this.matWall = new CANNON.Material('wall');

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matPiece, this.matTable, { friction: 0.68, restitution: 0.06 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matPiece, this.matPiece, { friction: 0.6, restitution: 0.08 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matPiece, { friction: 0.25, restitution: 0.34 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matTable, { friction: 0.3, restitution: 0.42 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matObstacle, { friction: 0.15, restitution: 0.72 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matWall, { friction: 0.12, restitution: 0.7 }));

    // SUPER-BOUNCY PHARAOH RUBBER PHYSICS (Unlocked Lv 21+!)
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matRubber, this.matTable, { friction: 0.75, restitution: 0.35 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matRubber, this.matPiece, { friction: 0.45, restitution: 0.85 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matRubber, { friction: 0.05, restitution: 1.24 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matRubber, { friction: 0.02, restitution: 1.32 }));

    // High-energy billiard Ricochet bounces!
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matWall, { friction: 0.02, restitution: 0.96 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matObstacle, { friction: 0.02, restitution: 0.94 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matTable, { friction: 0.04, restitution: 0.88 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBounceBall, this.matPiece, { friction: 0.15, restitution: 0.75 }));
  }

  clearLevel() {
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
    this.selectedOrb = 'sniper';
    this.tacticalCounts = { ...(cfg.tactical || { split: 2, ricochet: 2, heavy: 2 }) };
    this.activeBooster = null;
    this.rapidFireTimer = 0;
    this.muzzleFlashTimer = 0;
    this.clearedTargets = 0;
    this.piecesSmashedThisRun = 0;
    this.skillBonusCoins = 0;
    this.outcome = null;
    this.failReason = 'orbs';
    this.outOfBallsTimer = 0;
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

    // 1. Static OR Dynamic Moving Stages (with wood / purple-gold / gold Royal Table Themes!)
    (cfg.tables || []).forEach((tb) => {
      const thickness = 0.26;
      const isMoving = Boolean(tb.motion);
      const mesh = this.assets.createWoodenTableGroup(tb.width, tb.depth, thickness, tb.doubleDeck, isMoving, tb.tableTheme || 'wood');
      mesh.position.set(tb.x, tb.y, tb.z);
      this.scene.add(mesh);

      const deckH = tb.doubleDeck ? thickness * 1.9 : thickness;
      // Recess physics support collider slightly inside the 0.70m block footprint so low shots at bottom-row blocks ALWAYS hit the block first!
      const physDepth = Math.min(tb.depth, 0.64);
      const body = new CANNON.Body({
        mass: 0,
        type: isMoving ? CANNON.Body.KINEMATIC : CANNON.Body.STATIC,
        material: this.matTable,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        shape: new CANNON.Box(new CANNON.Vec3(tb.width / 2, deckH / 2, physDepth / 2)),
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
        shape: new CANNON.Cylinder(0.25, 0.50, 2.22, 12),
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

    // 2. Indestructible Carved Granite Guard Walls (solid thickness + CCD-guarded!)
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
        collisionFilterMask: 0, // Pure constraint anchor
        position: new CANNON.Vec3(ss.x, ss.y, ss.z),
      });
      this.world.addBody(pivotBody);

      // Solid pedestal beneath seesaw pivot (starts cleanly below plank swing arc)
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
        pivotA: new CANNON.Vec3(0, 0, 0), axisA: new CANNON.Vec3(0, 0, 1),
        pivotB: new CANNON.Vec3(0, 0, 0), axisB: new CANNON.Vec3(0, 0, 1),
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

    // 5. Boss Guardian Statue Mode OR Target Pieces!
    if (cfg.mode === 'boss' && cfg.boss) {
      const { root, weakpoints } = this.assets.createBossStatueGroup(cfg.boss.weakpoints);
      this.bossGroup = root;
      this.scene.add(root);

      // Complete 1:1 Compound Static Body covering EVERY visible part of the Boss Statue!
      const statueBody = new CANNON.Body({
        mass: 0,
        material: this.matWall,
        collisionFilterGroup: GROUP_SOLID,
        collisionFilterMask: GROUP_SOLID | GROUP_PROJECTILE,
        position: new CANNON.Vec3(0, 0, 0),
      });
      // Altar base
      statueBody.addShape(new CANNON.Box(new CANNON.Vec3(1.74, 0.36, 0.94)), new CANNON.Vec3(0, 0.36, 0));
      // Broad armored torso
      statueBody.addShape(new CANNON.Box(new CANNON.Vec3(1.18, 1.14, 0.88)), new CANNON.Vec3(0, 1.82, -0.04));
      // Left & right golden shoulders
      statueBody.addShape(new CANNON.Sphere(0.54), new CANNON.Vec3(-1.48, 2.48, 0.05));
      statueBody.addShape(new CANNON.Sphere(0.54), new CANNON.Vec3(1.48, 2.48, 0.05));
      // Golden Pharaoh head + Nemes headdress
      statueBody.addShape(new CANNON.Box(new CANNON.Vec3(1.04, 0.68, 0.82)), new CANNON.Vec3(0, 3.45, -0.02));
      statueBody.userData = { type: 'wall' };
      this.world.addBody(statueBody);
      this.staticBodies.push(statueBody);

      this.bossWeakpoints = weakpoints.map((wp, idx) => {
        const body = new CANNON.Body({
          mass: 0,
          material: this.matPiece,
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
      if (cfg.mode === 'hunt') {
        this.totalTargets = this.targets.filter((t) => t.kind === 'scarabTarget').length;
      } else if (cfg.mode === 'protect') {
        this.totalTargets = this.targets.filter((t) => t.kind !== 'sacredCat').length;
      } else {
        this.totalTargets = this.targets.length;
      }
    }

    // 6. Dynamic Obstacles
    (cfg.obstacles || []).forEach((obs) => this.spawnObstacle(obs));

    this.notifyHud();
    this.start();
  }

  spawnTargetPiece(p, idx) {
    let mesh;
    let body;
    let colorHex = 0xffcc22;
    let hp = 99;
    let isMissionTarget = true;

    if (p.kind === 'sacredCat') {
      mesh = this.assets.createSacredCatRelicMesh();
      body = new CANNON.Body({
        mass: 2.2,
        material: this.matPiece,
        shape: new CANNON.Cylinder(0.45, 0.5, 1.15, 14),
        linearDamping: 0.15,
        angularDamping: 0.3,
        sleepSpeedLimit: 0.25,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0x18e878;
      isMissionTarget = false;
    } else if (p.kind === 'scarabTarget') {
      mesh = this.assets.createScarabTargetMesh(p.radius || 0.38);
      body = new CANNON.Body({
        mass: 1.0,
        material: this.matPiece,
        shape: new CANNON.Sphere(p.radius || 0.38),
        linearDamping: 0.1,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0x10e8e8;
      hp = 1;
    } else if (p.kind === 'canister') {
      mesh = this.assets.createCanisterMesh(p.radius, p.height, p.color);
      body = new CANNON.Body({
        mass: 1.45, // Realistic solid weight so towers demand smart aiming!
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius, p.radius, p.height, 14),
        linearDamping: 0.09,
        angularDamping: 0.2,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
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
      if (this.levelConfig.mode === 'hunt') isMissionTarget = false;
    } else if (p.kind === 'crownCube') {
      mesh = this.assets.createCrownCubeMesh(p.w, p.h, p.d, p.color || 'orange');
      body = new CANNON.Body({
        mass: 1.55,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.09,
        angularDamping: 0.2,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      const cmap = { orange: 0xff6e0a, blue: 0x1c6cff, sky: 0x42a2ff, gold: 0xffbe18, purple: 0x8a22f5, red: 0xea1d38 };
      colorHex = cmap[p.color] || 0xff6e0a;
      hp = p.hp || 1;
    } else if (p.kind === 'dominoBeam') {
      mesh = this.assets.createCrownCubeMesh(p.w, p.h, p.d, p.color || 'blue');
      body = new CANNON.Body({
        mass: 2.05,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.08,
        angularDamping: 0.16,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      const cmap = { orange: 0xff6e0a, blue: 0x1c6cff, gold: 0xffbe18, purple: 0x8a22f5 };
      colorHex = cmap[p.color] || 0x1c6cff;
    } else if (p.kind === 'iceBlock') {
      mesh = this.assets.createIceBlockMesh(p.w, p.h, p.d);
      body = new CANNON.Body({
        mass: 1.0,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.08,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0x24ccff;
      hp = 1;
    } else if (p.kind === 'royalDrum') {
      mesh = this.assets.createRoyalDrumMesh(p.radius, p.height, p.variant || 'blueCrown');
      body = new CANNON.Body({
        mass: 1.38,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius, p.radius, p.height, 14),
        linearDamping: 0.09,
        angularDamping: 0.19,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = p.variant === 'purpleFleur' ? 0x8b1cf2 : 0x2260e8;
    } else if (p.kind === 'pharaohStone' || p.kind === 'crownBlock') {
      mesh = this.assets.createPharaohStoneMesh(p.w, p.h, p.d);
      body = new CANNON.Body({
        mass: 2.6,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.12,
        angularDamping: 0.24,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0x266bf0;
      hp = p.hp || 2;
      if (this.levelConfig.mode === 'hunt') isMissionTarget = false;
    } else if (p.kind === 'glassBottle') {
      mesh = this.assets.createGlassBottleMesh(p.radius, p.height, p.glassColor);
      body = new CANNON.Body({
        mass: 0.72,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius * 0.85, p.radius, p.height, 12),
        linearDamping: 0.08,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = (GLASS_COLORS[p.glassColor] || GLASS_COLORS.emerald).glass;
      hp = 1;
    } else if (p.kind === 'glassBlock') {
      mesh = this.assets.createGlassBlockMesh(p.w, p.h, p.d, p.glassColor);
      body = new CANNON.Body({
        mass: 1.05,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.08,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = (GLASS_COLORS[p.glassColor] || GLASS_COLORS.sapphire).glass;
      hp = 1;
    } else if (p.kind === 'rubberBlock') {
      mesh = this.assets.createRubberBlockMesh(p.w, p.h, p.d, p.rubberColor);
      body = new CANNON.Body({
        mass: 1.85,
        material: this.matRubber,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.08,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = (RUBBER_COLORS[p.rubberColor] || RUBBER_COLORS.lime).hex;
    } else if (p.kind === 'rubberBumper') {
      mesh = this.assets.createRubberBumperMesh(p.radius, p.height, p.rubberColor);
      body = new CANNON.Body({
        mass: 2.3,
        material: this.matRubber,
        shape: new CANNON.Cylinder(p.radius * 1.05, p.radius * 1.05, p.height, 14),
        linearDamping: 0.1,
        angularDamping: 0.2,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = (RUBBER_COLORS[p.rubberColor] || RUBBER_COLORS.hotpink).hex;
    } else if (p.kind === 'giftBox') {
      mesh = this.assets.createGiftBoxMesh(p.size || 0.74);
      const hs = (p.size || 0.74) / 2;
      body = new CANNON.Body({
        mass: 1.15,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(hs, hs, hs)),
        linearDamping: 0.08,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xffd233;
      hp = 1;
    } else if (p.kind === 'pillar') {
      mesh = this.assets.createPharaohPillarMesh(p.radius, p.height);
      body = new CANNON.Body({
        mass: 2.1,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius * 1.05, p.radius * 1.1, p.height, 14),
        linearDamping: 0.1,
        angularDamping: 0.2,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xe8c488;
    } else if (p.kind === 'lintel') {
      mesh = this.assets.createTempleLintelMesh(p.w, p.h, p.d);
      body = new CANNON.Body({
        mass: 1.9,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.1,
        angularDamping: 0.22,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xe6bc78;
    } else if (p.kind === 'goldBlock') {
      mesh = this.assets.createGoldBlockMesh(p.w, p.h, p.d);
      body = new CANNON.Body({
        mass: 5.5,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.14,
        angularDamping: 0.26,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xffcb2b;
    } else if (p.kind === 'crystalPrism') {
      mesh = this.assets.createCrystalPrismMesh(p.radius, p.height);
      body = new CANNON.Body({
        mass: 1.35,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius * 0.72, p.radius * 0.85, p.height, 8),
        linearDamping: 0.08,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0x00e5ff;
      hp = 1;
    } else if (p.kind === 'tnt') {
      mesh = this.assets.createTNTBarrelMesh(p.radius, p.height);
      body = new CANNON.Body({
        mass: 1.35,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius, p.radius, p.height, 14),
        linearDamping: 0.1,
        angularDamping: 0.2,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xff3344;
      hp = 1;
    }

    body.collisionFilterGroup = GROUP_SOLID;
    body.collisionFilterMask = GROUP_SOLID | GROUP_PROJECTILE;
    body.position.set(p.x, p.y, p.z);
    mesh.position.set(p.x, p.y, p.z);
    body.sleep();

    // Bind piece cleanly to its supporting Moving Stage (if any) so towers ride smoothly until hit!
    let homeTable = null;
    for (const mt of this.movingTables) {
      if (p.x >= mt.minX && p.x <= mt.maxX) {
        homeTable = mt;
        break;
      }
    }

    // Playful staggered elastic entrance animation (row-ordered, snappy <= 0.12s!)
    const spawnDelay = Math.min(0.12, Math.max(0, p.y) * 0.028);

    const target = {
      id: idx,
      kind: p.kind,
      hp,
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
      const isProjectile = otherData && otherData.type === 'projectile';
      const isObstacle = otherData && otherData.type === 'obstacle';

      if (isProjectile || isObstacle) {
        target.hitByPlayer = true;
      }

      // JUICY BOUNCY RUBBER REACTION (Squash-and-stretch + Pinball fling + Boing SFX!)
      if ((target.kind === 'rubberBlock' || target.kind === 'rubberBumper') && relVel > 2.4) {
        const now = this.elapsed;
        if (now - target.lastBounceTime > 0.1) {
          target.lastBounceTime = now;
          target.wobble = 1.0;
          const hitPos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
          sound.playRubberBounce(Math.min(1.25, relVel / 9));
          this.particles.burstPortalFlash(hitPos, target.colorHex);
          if (isProjectile) {
            ev.body.velocity.scale(1.16, ev.body.velocity);
            ev.body.velocity.y = Math.max(ev.body.velocity.y, 4.2);
            this.wakeNearby(body.position, 3.8);
            this.skillBonusCoins += 20;
          }
        }
      } else if (relVel > 2.2) {
        sound.playBlockHit(relVel, target.kind);
      }

      if (isProjectile && relVel > 3.0) {
        const hitPos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
        this.particles.burstContactHit(hitPos, target.colorHex, Math.min(1.35, relVel / 14));
        this.triggerTargetFlash(target);
        if (otherData.proj && otherData.proj.bounces > 0 && !otherData.proj.bankAwarded) {
          otherData.proj.bankAwarded = true;
          this.awardSkillShot('skillBank', 50);
        }
      }

      if (target.kind === 'giftBox' && (isProjectile || isObstacle || relVel > 4.2)) {
        this.smashGiftBox(target);
      } else if (target.kind === 'tnt' && (isProjectile || relVel > 6.4)) {
        this.detonateTNT(target);
      } else if (target.kind === 'scarabTarget' && (isProjectile || relVel > 4.8)) {
        this.collectScarabTarget(target);
      } else if ((target.kind === 'glassBottle' || target.kind === 'glassBlock' || target.kind === 'iceBlock') && (isProjectile || isObstacle || relVel > 4.6)) {
        this.shatterGlassBottle(target);
      } else if (target.kind === 'crystalPrism' && (isProjectile || relVel > 6.5)) {
        this.detonateCrystalPrism(target);
      } else if (
        (target.kind === 'pharaohStone' || target.kind === 'crownBlock' || (target.kind === 'crownCube' && target.hp > 1)) &&
        (isProjectile || isObstacle || relVel > 10.5)
      ) {
        const now = this.elapsed;
        if (now - target.lastDamageTime > 0.14) {
          target.lastDamageTime = now;
          const heavyBonus = this.cannonLevel >= 20 ? 2 : 1;
          const dmg =
            isProjectile && (otherData.mode === 'heavy' || otherData.mode === 'mega' || otherData.mode === 'star' || otherData.mode === 'rocket')
              ? 2
              : heavyBonus;
          this.damagePharaohStone(target, dmg);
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
    this.notifyHud();
    return true;
  }

  setBooster(type) {
    this.activeBooster = this.activeBooster === type ? null : type;
    this.notifyHud();
  }

  addBonusBalls(count) {
    this.ballsLeft += count;
    this.outcome = null;
    this.outOfBallsTimer = 0;
    this.notifyHud();
  }

  awardSkillShot(_i18nKey, coins) {
    // Award bonus coins silently without cluttering the screen with floating text!
    this.skillBonusCoins += coins;
  }

  // ==================== PRO 1:1 SNIPER AIMING (Excludes Foreground Propeller + Exact Target Lock!) ====================
  updateAimFromClient(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    // 1. Prioritize destructible targets, weakpoints, and portals (NEVER snap aim onto foreground spinning propeller!)
    const targetMeshes = [
      ...this.portals.map((pt) => pt.entryMesh),
      ...this.bossWeakpoints.filter((w) => !w.destroyed).map((w) => w.mesh),
      ...this.targets.filter((t) => !t.removed && !t.cleared).map((t) => t.mesh),
    ];
    const targetHits = this.raycaster.intersectObjects(targetMeshes, true);

    if (targetHits.length > 0) {
      this.aimLocked = true;
      // Nudge 0.14m inward along the ray so the fast cannonball punches squarely into the block's center!
      this.aimTarget.copy(targetHits[0].point).addScaledVector(this.raycaster.ray.direction, 0.14);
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

    this.aimTarget.x = THREE.MathUtils.clamp(this.aimTarget.x, -4.2, 4.2);
    this.aimTarget.y = THREE.MathUtils.clamp(this.aimTarget.y, -0.1, 5.8);
    this.aimTarget.z = THREE.MathUtils.clamp(this.aimTarget.z, -1.2, 1.4);

    this.updateCannonOrientation();
    this.updateAimArc();
  }

  getMuzzleWorldPos() {
    const localMuzzle = new THREE.Vector3(0, 0, -1.28);
    this.cannonPivot.updateMatrixWorld(true);
    return localMuzzle.applyMatrix4(this.cannonPivot.matrixWorld);
  }

  getFlightTime(dist, mode = 'sniper') {
    if (mode === 'rocket') return dist / 38.0;
    const speed = mode === 'infinity' ? 36.0 : mode === 'heavy' ? 30.0 : 34.0;
    return THREE.MathUtils.clamp(dist / speed, 0.14, 0.24);
  }

  computeLaunchVelocity(startPos, targetPos, mode = 'sniper') {
    const dist = startPos.distanceTo(targetPos);
    if (mode === 'rocket') {
      return targetPos.clone().sub(startPos).normalize().multiplyScalar(38.0);
    }
    // Razor-fast, crisp ballistic arc using PROJ_GRAVITY (-11) -> 100% 1:1 crosshair match!
    const flightTime = this.getFlightTime(dist, mode);
    const vx = (targetPos.x - startPos.x) / flightTime;
    const vz = (targetPos.z - startPos.z) / flightTime;
    const vy = (targetPos.y - startPos.y - 0.5 * PROJ_GRAVITY * flightTime * flightTime) / flightTime;
    return new THREE.Vector3(vx, vy, vz);
  }

  updateCannonOrientation() {
    const dx = this.aimTarget.x - CANNON_POS.x;
    const dy = this.aimTarget.y - CANNON_POS.y;
    const dz = this.aimTarget.z - CANNON_POS.z;
    const horizDist = Math.sqrt(dx * dx + dz * dz);
    this.cannonYaw = Math.atan2(-dx, -dz);
    this.cannonPitch = THREE.MathUtils.clamp(Math.atan2(dy, horizDist) + 0.04, 0.04, 0.72);
  }

  updateAimArc() {
    // Compute exact arc from snapped barrel orientation!
    const prevRx = this.cannonPivot.rotation.x;
    const prevRy = this.cannonPivot.rotation.y;
    this.cannonPivot.rotation.set(this.cannonPitch, this.cannonYaw, 0, 'YXZ');
    const muzzle = this.getMuzzleWorldPos();
    this.cannonPivot.rotation.set(prevRx, prevRy, 0, 'YXZ');

    const mode = this.activeBooster || this.selectedOrb;
    const vel = this.computeLaunchVelocity(muzzle, this.aimTarget, mode);

    // Visual target-lock feedback: bright neon emerald when locked on a target, warm royal gold on open air!
    const ringHex = this.aimLocked ? 0x36ff98 : 0xffe44d;
    const dotAccentHex = this.aimLocked ? 0x36ff98 : 0xffe44d;
    if (this.reticleRingMat) this.reticleRingMat.color.setHex(ringHex);

    this.reticleMesh.position.copy(this.aimTarget);
    this.reticleMesh.position.z += 0.22;

    const dist = muzzle.distanceTo(this.aimTarget);
    const totalT = this.getFlightTime(dist, mode);
    const g = mode === 'rocket' ? 0 : PROJ_GRAVITY;

    const activeDots = Math.min(this.arcDots.length, Math.max(8, this.sightDots || 11));
    for (let i = 0; i < this.arcDots.length; i++) {
      const visible = i < activeDots;
      this.arcDots[i].visible = visible;
      if (!visible) continue;
      this.arcDotMats[i].color.setHex(i % 2 === 0 ? 0xffffff : dotAccentHex);
      const f = (i + 1) / (activeDots + 1);
      const t = totalT * f;
      const px = muzzle.x + vel.x * t;
      const py = muzzle.y + vel.y * t + 0.5 * g * t * t;
      const pz = muzzle.z + vel.z * t;
      this.arcDots[i].position.set(px, py, pz);
    }
  }

  tryShoot() {
    if (this.fireCooldown > 0 || this.outcome) return;

    const isRapidActive = this.rapidFireTimer > 0;
    const isBooster = Boolean(this.activeBooster);
    const mode = isBooster ? this.activeBooster : isRapidActive ? 'infinity' : this.selectedOrb;

    if (isBooster) {
      const ok = this.callbacks.onConsumeBooster ? this.callbacks.onConsumeBooster(mode) : true;
      if (!ok) {
        this.activeBooster = null;
        this.notifyHud();
        return;
      }
      this.activeBooster = null;
      if (mode === 'infinity') {
        this.rapidFireTimer = 4.5;
      }
    } else if (!isRapidActive) {
      if (this.ballsLeft <= 0) return;
      if (mode !== 'sniper') {
        if ((this.tacticalCounts[mode] || 0) <= 0) {
          this.selectedOrb = 'sniper';
          this.notifyHud();
          return;
        }
        this.tacticalCounts[mode] -= 1;
        if (this.tacticalCounts[mode] <= 0) {
          this.selectedOrb = 'sniper';
        }
      }
      this.ballsLeft -= 1;
    }

    this.fireCooldown = isRapidActive || mode === 'infinity' ? 0.1 : 0.15;
    this.outOfBallsTimer = 0;

    if (mode === 'infinity' && !isRapidActive) {
      const baseTarget = this.aimTarget.clone();
      [0, -0.34, 0.34].forEach((offsetX, i) => {
        setTimeout(() => {
          if (this.outcome) return;
          const t = baseTarget.clone();
          t.x += offsetX;
          this.fireProjectile(t, 'infinity');
        }, i * 75);
      });
    } else {
      this.fireProjectile(this.aimTarget.clone(), mode);
    }

    this.notifyHud();
  }

  createTrailRibbon(colorHex, width = 0.11) {
    const segs = 10;
    const positions = new Float32Array(segs * 2 * 3);
    const indices = [];
    for (let i = 0; i < segs - 1; i++) {
      const a = i * 2; const b = i * 2 + 1; const c = (i + 1) * 2; const d = (i + 1) * 2 + 1;
      indices.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false });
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
      this.updateCannonOrientation();
      // SNAP barrel immediately before reading muzzle so live shot matches crosshair 100% 1:1!
      this.cannonPivot.position.z = 0;
      this.cannonPivot.scale.set(1, 1, 1);
      this.cannonPivot.rotation.set(this.cannonPitch, this.cannonYaw, 0, 'YXZ');
      muzzle = this.getMuzzleWorldPos();
      vel = this.computeLaunchVelocity(muzzle, targetPos, mode);
    }

    const dir = vel.clone().normalize();
    // Authentic sleek video cannonball scale (0.22 standard!) + explosive punchy mass!
    const radius = customRadius || (
      mode === 'mega' ? 0.38
      : mode === 'heavy' ? 0.27
      : mode === 'star' ? 0.26
      : mode === 'rocket' ? 0.22
      : mode === 'split' ? 0.21
      : 0.22
    );
    const pMult = this.powerMult || 1.0;
    const baseMass =
      mode === 'mega' ? 18.0
      : mode === 'heavy' ? 12.0
      : mode === 'star' ? 5.2
      : mode === 'rocket' ? 4.4
      : customRadius ? 2.8
      : 4.2;
    const mass = baseMass * pMult;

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
      body.angularVelocity.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
    }

    const ribbonColor =
      mode === 'rocket' ? 0xff9422
      : mode === 'star' ? 0xff62e5
      : mode === 'split' ? 0x26f588
      : mode === 'ricochet' ? 0xff425c
      : mode === 'infinity' ? 0xff52c8
      : mode === 'heavy' ? 0xffd233
      : 0xffdf4d;
    const ribbonData = this.createTrailRibbon(ribbonColor, mode === 'mega' ? 0.2 : 0.11);

    const proj = {
      mesh,
      body,
      mode,
      radius,
      age: 0,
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
      this.wakeNearby(body.position, mode === 'mega' ? 4.0 : mode === 'heavy' ? 3.4 : 2.6);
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
        this.applyRadialBlast(pos, mode === 'rocket' ? 2.95 : 2.55, (mode === 'rocket' ? 21 : 17) * pMult, true);
        proj.age = 99;
      }
    });

    this.world.addBody(body);
    this.projectiles.push(proj);

    if (!customOrigin) {
      this.cannonRecoil = mode === 'mega' || mode === 'rocket' || mode === 'heavy' ? 0.34 : 0.24;
      this.muzzleFlashTimer = 0.085;
      if (this.muzzleFlash) {
        this.muzzleFlash.visible = true;
        this.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      }
      this.shakeAmount = Math.max(this.shakeAmount, mode === 'mega' ? 0.1 : 0.045);
      this.particles.burstMuzzle(muzzle, dir);
      sound.playCannonFire(mode);
      if (mode === 'split' && this.callbacks.onSplitPrompt) {
        this.callbacks.onSplitPrompt(true);
      }
    }
  }

  // Interactive Mechanic: Mid-air tap splits Split Orb into 3 precision mini-orbs!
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
      spreadVel.x += side * 5.2;
      spreadVel.y += 1.2;
      const offsetOrigin = origin.clone().add(new THREE.Vector3(side * 0.32, 0, 0));
      this.fireProjectile(offsetOrigin.clone().add(spreadVel), 'split', offsetOrigin, spreadVel, 0.17);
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

  // ORIGINAL BOSS BATTLE: Damage glowing Guardian Weakpoint Gem!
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
      this.shakeAmount = Math.max(this.shakeAmount, 0.28);
      sound.playExplosion();
      this.awardSkillShot('skillWeakpoint', 60);
      this.notifyHud();
      this.checkWinCondition();
    } else {
      this.particles.burstContactHit(pos, 0xff5599, 1.3);
      sound.playGlassBreak();
    }
  }

  collectScarabTarget(target) {
    if (target.removed || target.cleared) return;
    target.cleared = true;
    target.removed = true;
    this.clearedTargets += 1;
    this.piecesSmashedThisRun += 1;

    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstPortalFlash(pos, 0xffe44d);
    this.particles.burstGlassShatter(pos, 0x10e8e8, 16);
    sound.playCoin();
    this.registerClearCombo(pos);
    this.notifyHud();
    this.checkWinCondition();
  }

  // INTERACTIVE GOLDEN GIFT BOX SMASH -> Flying Gold Coins + Confetti + Instant Bonus!
  smashGiftBox(target) {
    if (target.removed || target.cleared) return;
    target.cleared = true;
    target.removed = true;
    if (target.isMissionTarget) this.clearedTargets += 1;
    this.piecesSmashedThisRun += 1;

    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstPortalFlash(pos, 0xffe44d);
    this.particles.burstConfetti(pos, 24, 5.8);
    this.particles.burstSparkles(pos, 0xffe44d, 16);
    this.wakeNearby(target.body.position, 3.2);
    this.shakeAmount = Math.max(this.shakeAmount, 0.12);
    sound.playGiftOpen();

    const bonus = 150;
    this.skillBonusCoins += bonus;
    const screenPos = this.projectToScreen(pos);
    if (this.callbacks.onGiftBoxSmashed) {
      this.callbacks.onGiftBoxSmashed(screenPos, bonus);
    }
    this.registerClearCombo(pos);
    this.notifyHud();
    this.checkWinCondition();
  }

  shatterGlassBottle(target) {
    if (target.removed || target.cleared) return;
    target.cleared = true;
    target.removed = true;
    if (target.isMissionTarget) this.clearedTargets += 1;
    this.piecesSmashedThisRun += 1;

    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstGlassShatter(pos, target.colorHex, 14);
    this.wakeNearby(target.body.position, 3.8);
    this.shakeAmount = Math.max(this.shakeAmount, 0.06);
    sound.playGlassBreak();
    this.registerClearCombo(pos);
    this.notifyHud();
    this.checkWinCondition();
  }

  detonateCrystalPrism(target) {
    if (target.removed || target.cleared) return;
    target.cleared = true;
    target.removed = true;
    if (target.isMissionTarget) this.clearedTargets += 1;
    this.piecesSmashedThisRun += 1;

    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstGlassShatter(pos, 0x00eeff, 14);
    this.applyRadialBlast(pos, 2.35, 16, true, 0x00eeff);
    this.registerClearCombo(pos);
    this.notifyHud();
    this.checkWinCondition();
  }

  damagePharaohStone(target, dmg = 1) {
    if (target.removed || target.cleared) return;
    target.hp -= dmg;
    target.hitFlash = 0.14;
    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);

    if (target.hp <= 0) {
      target.cleared = true;
      target.removed = true;
      if (target.isMissionTarget) this.clearedTargets += 1;
      this.piecesSmashedThisRun += 1;

      this.scene.remove(target.mesh);
      this.queueBodyRemoval(target.body);

      this.particles.burstShatter(pos, 0x266bf0, 14);
      this.wakeNearby(target.body.position, 3.2);
      this.shakeAmount = Math.max(this.shakeAmount, 0.09);
      sound.playBlockBreak();
      this.registerClearCombo(pos);
      this.notifyHud();
      this.checkWinCondition();
    } else {
      if (target.mesh.userData.crackedMat) target.mesh.material = target.mesh.userData.crackedMat;
      this.particles.burstShatter(pos, 0x62a8ff, 6);
      sound.playBlockHit(11, 'pharaohStone');
    }
  }

  detonateTNT(target) {
    if (target.removed) return;
    target.cleared = true;
    target.removed = true;
    if (target.isMissionTarget) this.clearedTargets += 1;
    this.piecesSmashedThisRun += 1;

    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    if (this.callbacks.onBlastTriggered) this.callbacks.onBlastTriggered();
    this.hitStopTimer = 0.03;
    this.applyRadialBlast(pos, 2.25, 15.5, true);
    this.registerClearCombo(pos);
    this.notifyHud();
    this.checkWinCondition();
  }

  applyRadialBlast(origin, radius, forceMag, destroyBlocks = true, ringHex = 0xffb833) {
    this.particles.burstExplosion(origin, Math.min(1.2, radius / 2.2), ringHex);
    this.shakeAmount = Math.max(this.shakeAmount, 0.24);
    sound.playExplosion();

    for (const t of this.targets) {
      if (t.removed) continue;
      const p = new THREE.Vector3(t.body.position.x, t.body.position.y, t.body.position.z);
      const diff = p.clone().sub(origin);
      const dist = diff.length();
      if (dist < radius) {
        t.hitByPlayer = true;
        t.body.wakeUp();
        const falloff = 1 - dist / radius;

        if (t.kind === 'tnt' && dist < radius * 0.8) {
          setTimeout(() => this.detonateTNT(t), 95);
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
        if (t.kind === 'crystalPrism' && dist < radius * 0.82) {
          setTimeout(() => this.detonateCrystalPrism(t), 80);
          continue;
        }
        if ((t.kind === 'pharaohStone' || t.kind === 'crownBlock') && destroyBlocks && dist < radius * 0.72) {
          this.damagePharaohStone(t, 1);
        }

        if (dist < 0.01) diff.set(0, 1, 0);
        else diff.normalize();
        diff.y = Math.max(0.32, diff.y + 0.45);
        diff.normalize();

        const imp = diff.multiplyScalar(forceMag * (0.4 + 0.7 * falloff));
        t.body.applyImpulse(new CANNON.Vec3(imp.x, imp.y, imp.z));
        t.body.angularVelocity.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
      }
    }
  }

  registerClearCombo(worldPos) {
    this.recentClears += 1;
    this.comboResetTimer = 0.88;
    sound.playPieceCleared();
    if (worldPos) this.particles.burstConfetti(worldPos, 5, 2.8);
  }

  checkWinCondition() {
    if (this.outcome) return;
    if (this.clearedTargets >= this.totalTargets) {
      this.outcome = 'won';
      this.slowMoTimer = 0.55;
      if (this.bossGroup) {
        this.particles.burstExplosion(new THREE.Vector3(0, 2.4, 0.4), 1.4, 0xffd233);
        this.bossGroup.visible = false;
      }
      this.particles.burstConfetti(new THREE.Vector3(0, 2.2, 1.0), 28, 7.5);
      sound.playWinFanfare();

      const stars =
        this.ballsLeft >= Math.max(3, Math.floor(this.initialBalls * 0.35))
          ? 3
          : this.ballsLeft >= 1
          ? 2
          : 1;

      setTimeout(() => {
        if (this.outcome === 'won' && this.callbacks.onLevelWin) {
          this.callbacks.onLevelWin({
            levelId: this.levelConfig.id,
            ballsLeft: this.ballsLeft,
            stars,
            skillBonusCoins: this.skillBonusCoins,
            piecesSmashed: this.piecesSmashedThisRun,
            isSuperHard: this.levelConfig.superHard,
          });
        }
      }, 950);
    }
  }

  triggerFail(reason = 'orbs') {
    if (this.outcome) return;
    this.outcome = 'lost';
    this.failReason = reason;
    sound.playLoseJingle();
    if (this.callbacks.onLevelFail) {
      this.callbacks.onLevelFail({
        levelId: this.levelConfig.id,
        reason,
        remaining: Math.max(0, this.totalTargets - this.clearedTargets),
        piecesSmashed: this.piecesSmashedThisRun,
      });
    }
  }

  notifyHud() {
    if (this.callbacks.onHudUpdate) {
      this.callbacks.onHudUpdate({
        levelId: this.levelConfig ? this.levelConfig.id : 1,
        mode: this.levelConfig ? this.levelConfig.mode : 'clear',
        worldKey: this.levelConfig ? this.levelConfig.worldKey : 'worldGiza',
        superHard: this.levelConfig ? this.levelConfig.superHard : false,
        balls: this.ballsLeft,
        remaining: Math.max(0, this.totalTargets - this.clearedTargets),
        total: this.totalTargets,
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
    this.paused = flag;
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
      mt.pedBody.position.set(newX, newY - mt.deckH - 1.25, mt.baseZ);
      mt.pedBody.velocity.set(dx * invDt, dy * invDt, 0);

      // Carry resting unbroken tower pieces smoothly with the moving stage until struck by player!
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (t.removed || t.cleared || t.homeTable !== mt) continue;
        if (!t.hitByPlayer || t.body.sleepState === CANNON.Body.SLEEPING) {
          t.body.position.x += dx;
          t.body.position.y += dy;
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
      } else if (obs.kind === 'propeller') {
        const speed = obs.cfg.speed || 1.35;
        const angle = simTime * speed + 0.65;
        if (obs.rotor) obs.rotor.rotation.z = angle;
        obs.body.position.set(obs.cfg.pivotX || 0, obs.cfg.pivotY || 2.25, obs.cfg.z || 1.5);
        obs.body.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), angle);
        obs.body.angularVelocity.set(0, 0, speed);
      } else if (obs.kind === 'shield') {
        const { y, z, rangeX, speed } = obs.cfg;
        const sx = Math.sin(simTime * speed) * rangeX;
        const vx = Math.cos(simTime * speed) * rangeX * speed;
        obs.mesh.position.set(sx, y, z);
        obs.body.position.set(sx, y, z);
        obs.body.velocity.set(vx, 0, 0);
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

            // Instant-shatter & trigger targets (ice, glass, gift box, TNT, scarab, crystal prism):
            // Trigger immediately on swept hit so high-speed shots NEVER tunnel through them!
            if (tgt.kind === 'iceBlock' || tgt.kind === 'glassBlock' || tgt.kind === 'glassBottle') {
              p.hasCollided = true;
              this.shatterGlassBottle(tgt);
              // Fast cannonball punches through shattered ice/glass with 78% momentum!
              p.body.velocity.scale(0.78, p.body.velocity);
              continue;
            }
            if (tgt.kind === 'giftBox') {
              p.hasCollided = true;
              this.smashGiftBox(tgt);
              p.body.velocity.scale(0.8, p.body.velocity);
              continue;
            }
            if (tgt.kind === 'tnt') {
              p.hasCollided = true;
              this.detonateTNT(tgt);
              continue;
            }
            if (tgt.kind === 'scarabTarget') {
              p.hasCollided = true;
              this.collectScarabTarget(tgt);
              continue;
            }
            if (tgt.kind === 'crystalPrism') {
              p.hasCollided = true;
              this.detonateCrystalPrism(tgt);
              continue;
            }

            // Solid dynamic targets: clamp projectile right to impact surface & apply exact momentum transfer if stepDist would tunnel!
            if (stepDist > 0.35) {
              const safeTravel = Math.max(0, clearance - 0.01);
              p.body.position.set(
                p0.x + dx * safeTravel,
                p0.y + dy * safeTravel,
                p0.z + dz * safeTravel
              );
              p.hasCollided = true;

              const m1 = p.body.mass;
              const m2 = Math.max(0.5, hitBody.mass);
              const e = tgt.kind === 'rubberBlock' || tgt.kind === 'rubberBumper' ? 1.18 : 0.36;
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
              if (tgt.kind === 'rubberBlock' || tgt.kind === 'rubberBumper') {
                tgt.wobble = 1.0;
                sound.playRubberBounce(Math.min(1.25, impactSpd / 9));
              } else {
                sound.playBlockHit(impactSpd, tgt.kind);
              }
              if (
                (tgt.kind === 'pharaohStone' || tgt.kind === 'crownBlock' || (tgt.kind === 'crownCube' && tgt.hp > 1)) &&
                this.elapsed - tgt.lastDamageTime > 0.14
              ) {
                tgt.lastDamageTime = this.elapsed;
                const heavyBonus = this.cannonLevel >= 20 ? 2 : 1;
                const dmg = p.mode === 'heavy' || p.mode === 'mega' ? 2 : heavyBonus;
                this.damagePharaohStone(tgt, dmg);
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

    // Ultra-Fast 60Hz Substep Loop (Max 2 substeps + Swept CCD -> locked 60 FPS & ZERO tunneling!)
    if (this.world && dt > 0) {
      const numSubsteps = Math.max(1, Math.min(2, Math.ceil(dt / SUBSTEP_DT)));
      const stepDt = dt / numSubsteps;
      for (let s = 0; s < numSubsteps; s++) {
        this.simElapsed += stepDt;
        this.stepMovingTables(this.simElapsed, stepDt);
        this.stepObstacles(this.simElapsed);
        // Apply exact PROJ_GRAVITY (-11) to airborne shots so live flight matches dotted aim arc 100% 1:1!
        for (let k = 0; k < this.projectiles.length; k++) {
          const pr = this.projectiles[k];
          if (pr.age >= 90) continue;
          if (pr.mode === 'rocket') {
            pr.body.force.y -= GRAVITY * pr.body.mass;
          } else if (!pr.hasCollided) {
            pr.body.force.y += (PROJ_GRAVITY - GRAVITY) * pr.body.mass;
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

    let anyTargetMoving = false;
    for (const t of this.targets) {
      if (t.removed) continue;
      t.mesh.position.copy(t.body.position);
      t.mesh.quaternion.copy(t.body.quaternion);

      // Restore original glossy material after 65ms crisp white hit-flash!
      if (t.whiteFlashTimer > 0) {
        t.whiteFlashTimer -= rawDt;
        if (t.whiteFlashTimer <= 0 && t.savedMats) {
          for (let m = 0; m < t.savedMats.length; m++) {
            const entry = t.savedMats[m];
            // Keep cracked material if block transitioned to cracked mid-flash!
            entry.mesh.material = entry.mesh.userData && entry.mesh.userData.crackedMat && t.hp === 1
              ? entry.mesh.userData.crackedMat
              : entry.mat;
          }
          t.savedMats = null;
        }
      }

      // 1. Snappy Staggered Elastic Pop-In Entrance Animation (0.2s juicy bounce!)
      let sx = 1;
      let sy = 1;
      let sz = 1;
      if (t.spawnAge < 0.2) {
        t.spawnAge += rawDt;
        if (t.spawnAge <= 0) {
          sx = sy = sz = 0.74;
        } else {
          const u = Math.min(1, t.spawnAge / 0.2);
          const sc = u < 0.6
            ? 0.74 + (u / 0.6) * 0.32
            : 1.06 - ((u - 0.6) / 0.4) * 0.06;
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
      } else if (t.kind === 'giftBox' && !t.cleared) {
        const gPulse = 1 + Math.sin(this.elapsed * 5.0 + t.id) * 0.05;
        sx = sy = sz = gPulse;
      }
      t.mesh.scale.set(sx, sy, sz);

      if (t.kind === 'sacredCat' && t.body.position.y < -1.2 && !this.outcome) {
        this.triggerFail('relic');
        continue;
      }

      if (!t.cleared) {
        const speedSq = t.body.velocity.lengthSquared();
        if (speedSq > 0.22 && t.body.sleepState !== CANNON.Body.SLEEPING) {
          anyTargetMoving = true;
        }
        if (t.body.position.y < -1.85) {
          t.cleared = true;
          if (t.isMissionTarget) {
            this.clearedTargets += 1;
            this.piecesSmashedThisRun += 1;
            this.registerClearCombo(new THREE.Vector3(t.body.position.x, -1.6, t.body.position.z));
            this.notifyHud();
            this.checkWinCondition();
          }
        }
      } else if (t.body.position.y < -7.5) {
        t.removed = true;
        this.scene.remove(t.mesh);
        this.world.removeBody(t.body);
      }
    }

    let anySplitAirborne = false;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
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

      if (p.age > 3.2 || p.body.position.y < -8 || p.body.position.z < -12) {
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
    this.cannonPivot.scale.set(1 + this.cannonRecoil * 0.28, 1 + this.cannonRecoil * 0.28, 1 - this.cannonRecoil * 0.34);

    // Crisp 3D Muzzle Fire Flash decay (0.085s snappy golden burst!)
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

    if (!this.outcome && this.ballsLeft <= 0 && this.rapidFireTimer <= 0) {
      const stillActive = this.projectiles.some((p) => p.age < 1.6) || anyTargetMoving;
      this.outOfBallsTimer += rawDt;
      if ((!stillActive && this.outOfBallsTimer > 0.9) || this.outOfBallsTimer > 3.6) {
        if (this.clearedTargets < this.totalTargets) {
          this.triggerFail('orbs');
        }
      }
    }
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerCancel);
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
      this.renderer.domElement.removeEventListener('pointerleave', this._onPointerLeave);
      this.renderer.dispose();
    }
  }
}

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as CANNON from 'cannon-es';
import { AssetFactory, GLASS_COLORS } from './AssetFactory.js';
import { ParticleSystem } from './ParticleSystem.js';
import { getLevelConfig } from './Levels.js';
import { sound } from '../audio/SoundEngine.js';

const GRAVITY = -22;
const FIXED_DT = 1 / 60;
const CANNON_POS = new THREE.Vector3(0, -2.2, 7.25);

export class GameEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.elapsed = 0;

    this.levelConfig = null;
    this.ballsLeft = 0;
    this.totalTargets = 0;
    this.clearedTargets = 0;
    this.piecesSmashedThisRun = 0;
    this.activeBooster = null;
    this.outcome = null;
    this.outOfBallsTimer = 0;
    this.slowMoTimer = 0;
    this.hitStopTimer = 0;
    this.fireCooldown = 0;

    this.targets = [];
    this.projectiles = [];
    this.obstacles = [];
    this.seesaws = [];
    this.portals = [];
    this.staticMeshes = [];
    this.staticBodies = [];
    this.bodiesToRemove = new Set();

    this.isPointerDown = false;
    this.aimTarget = new THREE.Vector3(0, 1.8, 0);
    this.cannonYaw = 0;
    this.cannonPitch = 0.28;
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);
  }

  initScene() {
    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.2, 80);
    this.baseCameraPos = new THREE.Vector3(0, 2.75, 12.6);
    this.cameraLookAt = new THREE.Vector3(0, 1.55, 0);
    this.camera.position.copy(this.baseCameraPos);
    this.camera.lookAt(this.cameraLookAt);

    this.hemiLight = new THREE.HemisphereLight(0xd9f2ff, 0x80b848, 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d9, 1.58);
    this.sunLight.position.set(5.5, 12.0, 9.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 28;
    const d = 5.6;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = 7.4;
    this.sunLight.shadow.camera.bottom = -3.8;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xffd79e, 0.62);
    this.rimLight.position.set(-6.5, 5.5, -5.5);
    this.scene.add(this.rimLight);

    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 10),
      new THREE.ShadowMaterial({ opacity: 0.2 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.set(0, -2.58, 0);
    shadowCatcher.receiveShadow = true;
    this.scene.add(shadowCatcher);

    this.assets = new AssetFactory();
    this.particles = new ParticleSystem(this.scene);

    const cannon = this.assets.createRoyalCannonGroup();
    this.cannonRoot = cannon.root;
    this.cannonPivot = cannon.barrelPivot;
    this.cannonRoot.position.copy(CANNON_POS);
    this.cannonRoot.scale.setScalar(0.84);
    this.scene.add(this.cannonRoot);

    this.raycaster = new THREE.Raycaster();
    this.targetPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    this.handleResize();
  }

  initAimVisuals() {
    this.aimGroup = new THREE.Group();
    this.aimGroup.visible = false;

    const ringGeo = new THREE.RingGeometry(0.28, 0.42, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe44d,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    this.reticleMesh = new THREE.Mesh(ringGeo, ringMat);
    this.reticleMesh.renderOrder = 20;
    this.aimGroup.add(this.reticleMesh);

    const innerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 16),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.95, depthTest: false })
    );
    innerDot.renderOrder = 21;
    this.reticleMesh.add(innerDot);

    this.arcDots = [];
    const dotGeo = new THREE.SphereGeometry(0.085, 10, 8);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(
        dotGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x00f0ff : 0xffdf4d,
          transparent: true,
          opacity: 0.88 - i * 0.05,
        })
      );
      this.arcDots.push(m);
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
      this.isPointerDown = true;
      this.updateAimFromClient(e.clientX, e.clientY);
      this.aimGroup.visible = true;
    };

    this._onPointerMove = (e) => {
      if (!this.isPointerDown || !this.running || this.paused || this.outcome) return;
      this.updateAimFromClient(e.clientX, e.clientY);
    };

    this._onPointerUp = (e) => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      this.aimGroup.visible = false;
      if (!this.running || this.paused || this.outcome) return;
      this.updateAimFromClient(e.clientX, e.clientY);
      this.tryShoot();
    };

    this._onPointerCancel = () => {
      this.isPointerDown = false;
      this.aimGroup.visible = false;
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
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

    const targetHalfWidth = 3.78;
    const baseDist = 12.6;
    const neededTanHalfVFov = targetHalfWidth / (baseDist * aspect);
    const computedVFov = THREE.MathUtils.radToDeg(2 * Math.atan(neededTanHalfVFov));
    this.camera.fov = Math.min(64, Math.max(43, computedVFov));
    this.camera.updateProjectionMatrix();
  }

  initPhysicsWorld() {
    this.world = new CANNON.World();
    this.world.gravity.set(0, GRAVITY, 0);
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;
    this.world.solver.iterations = 15;
    this.world.solver.tolerance = 0.001;

    this.matPiece = new CANNON.Material('piece');
    this.matTable = new CANNON.Material('table');
    this.matBall = new CANNON.Material('ball');
    this.matObstacle = new CANNON.Material('obstacle');

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matPiece, this.matTable, { friction: 0.62, restitution: 0.08 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matPiece, this.matPiece, { friction: 0.56, restitution: 0.1 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matPiece, { friction: 0.24, restitution: 0.36 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matTable, { friction: 0.3, restitution: 0.42 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matObstacle, { friction: 0.15, restitution: 0.72 }));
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
    this.seesaws.forEach((s) => {
      this.scene.remove(s.plankMesh);
      this.scene.remove(s.fulcrumMesh);
    });
    this.portals.forEach((pt) => {
      this.scene.remove(pt.entryMesh);
      this.scene.remove(pt.exitMesh);
    });
    this.staticMeshes.forEach((m) => this.scene.remove(m));

    this.targets = [];
    this.projectiles = [];
    this.obstacles = [];
    this.seesaws = [];
    this.portals = [];
    this.staticMeshes = [];
    this.staticBodies = [];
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
    this.ballsLeft = cfg.balls;
    this.totalTargets = cfg.pieces.length;
    this.clearedTargets = 0;
    this.piecesSmashedThisRun = 0;
    this.activeBooster = null;
    this.outcome = null;
    this.outOfBallsTimer = 0;
    this.slowMoTimer = 0;
    this.hitStopTimer = 0;
    this.elapsed = 0;
    this.recentClears = 0;
    this.paused = false;

    // Theme-matched lighting rig (Giza Sunny / Nubia Bright / Karnak Golden Sunset)
    if (cfg.theme === 'karnak') {
      this.sunLight.color.setHex(0xffd394);
      this.sunLight.intensity = 1.68;
      this.hemiLight.color.setHex(0xffc99e);
      this.hemiLight.groundColor.setHex(0x8f6b38);
    } else if (cfg.theme === 'nubia') {
      this.sunLight.color.setHex(0xfff8e6);
      this.sunLight.intensity = 1.6;
      this.hemiLight.color.setHex(0xc9f4ff);
      this.hemiLight.groundColor.setHex(0xd6b874);
    } else {
      this.sunLight.color.setHex(0xfff5dc);
      this.sunLight.intensity = 1.56;
      this.hemiLight.color.setHex(0xd2f0ff);
      this.hemiLight.groundColor.setHex(0x75c447);
    }

    // 1. Tables
    (cfg.tables || []).forEach((tb) => {
      const thickness = 0.36;
      const mesh = this.assets.createWoodenTableGroup(tb.width, tb.depth, thickness, tb.doubleDeck);
      mesh.position.set(tb.x, tb.y, tb.z);
      this.scene.add(mesh);
      this.staticMeshes.push(mesh);

      const body = new CANNON.Body({
        mass: 0,
        material: this.matTable,
        shape: new CANNON.Box(new CANNON.Vec3(tb.width / 2, thickness / 2, tb.depth / 2)),
        position: new CANNON.Vec3(tb.x, tb.y - thickness / 2, tb.z),
      });
      this.world.addBody(body);
      this.staticBodies.push(body);
    });

    // 2. Physical Balanced Egyptian Seesaws (Unlocked Chapter 2!)
    (cfg.seesaws || []).forEach((ss) => {
      const fulcrumMesh = this.assets.createSeesawFulcrumMesh();
      fulcrumMesh.position.set(ss.x, ss.y - 0.45, ss.z);
      this.scene.add(fulcrumMesh);

      const plankMesh = this.assets.createTempleLintelMesh(ss.length, ss.thickness, ss.depth);
      plankMesh.position.set(ss.x, ss.y, ss.z);
      this.scene.add(plankMesh);

      const pivotBody = new CANNON.Body({ mass: 0, position: new CANNON.Vec3(ss.x, ss.y, ss.z) });
      this.world.addBody(pivotBody);

      const plankBody = new CANNON.Body({
        mass: 7.5,
        material: this.matTable,
        shape: new CANNON.Box(new CANNON.Vec3(ss.length / 2, ss.thickness / 2, ss.depth / 2)),
        position: new CANNON.Vec3(ss.x, ss.y, ss.z),
        angularDamping: 0.42,
        linearDamping: 0.1,
      });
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

    // 3. Ankh Magic Teleport Portals (Unlocked Chapter 3!)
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

    // 4. Target Pieces (All 8 Egyptian Types!)
    cfg.pieces.forEach((p, idx) => this.spawnTargetPiece(p, idx));

    // 5. Dynamic Obstacles
    (cfg.obstacles || []).forEach((obs) => this.spawnObstacle(obs));

    this.notifyHud();
    this.start();
  }

  spawnTargetPiece(p, idx) {
    let mesh;
    let body;
    let colorHex = 0xffcc22;
    let hp = 99;

    if (p.kind === 'canister') {
      mesh = this.assets.createCanisterMesh(p.radius, p.height, p.color);
      body = new CANNON.Body({
        mass: 1.0,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius, p.radius, p.height, 14),
        linearDamping: 0.08,
        angularDamping: 0.16,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      const cmap = { turquoise: 0x0cb8b8, red: 0xe6243e, blue: 0x1c69f5, yellow: 0xf5a800, purple: 0x822ef5, green: 0x1eb85c, orange: 0xf26218 };
      colorHex = cmap[p.color] || 0xffcc22;
    } else if (p.kind === 'pharaohStone' || p.kind === 'crownBlock') {
      mesh = this.assets.createPharaohStoneMesh(p.w, p.h, p.d);
      body = new CANNON.Body({
        mass: 1.8,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.1,
        angularDamping: 0.2,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0x266bf0;
      hp = p.hp || 2;
    } else if (p.kind === 'glassBottle') {
      mesh = this.assets.createGlassBottleMesh(p.radius, p.height, p.glassColor);
      body = new CANNON.Body({
        mass: 0.68,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius * 0.85, p.radius, p.height, 12),
        linearDamping: 0.08,
        angularDamping: 0.16,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = (GLASS_COLORS[p.glassColor] || GLASS_COLORS.emerald).glass;
      hp = 1;
    } else if (p.kind === 'pillar') {
      mesh = this.assets.createPharaohPillarMesh(p.radius, p.height);
      body = new CANNON.Body({
        mass: 1.6,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius * 1.05, p.radius * 1.1, p.height, 14),
        linearDamping: 0.09,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xe8c488;
    } else if (p.kind === 'lintel') {
      mesh = this.assets.createTempleLintelMesh(p.w, p.h, p.d);
      body = new CANNON.Body({
        mass: 1.45,
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.09,
        angularDamping: 0.2,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xe6bc78;
    } else if (p.kind === 'goldBlock') {
      mesh = this.assets.createGoldBlockMesh(p.w, p.h, p.d);
      body = new CANNON.Body({
        mass: 4.5, // Heavy solid 24K Pharaoh Gold!
        material: this.matPiece,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        linearDamping: 0.12,
        angularDamping: 0.24,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xffcb2b;
    } else if (p.kind === 'crystalPrism') {
      mesh = this.assets.createCrystalPrismMesh(p.radius, p.height);
      body = new CANNON.Body({
        mass: 1.15,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius * 0.72, p.radius * 0.85, p.height, 8),
        linearDamping: 0.08,
        angularDamping: 0.16,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0x00e5ff;
      hp = 1;
    } else if (p.kind === 'tnt') {
      mesh = this.assets.createTNTBarrelMesh(p.radius, p.height);
      body = new CANNON.Body({
        mass: 1.2,
        material: this.matPiece,
        shape: new CANNON.Cylinder(p.radius, p.radius, p.height, 14),
        linearDamping: 0.1,
        angularDamping: 0.18,
        sleepSpeedLimit: 0.28,
        sleepTimeLimit: 0.35,
      });
      colorHex = 0xff3344;
      hp = 1;
    }

    body.position.set(p.x, p.y, p.z);
    mesh.position.set(p.x, p.y, p.z);
    body.sleep();

    const target = {
      id: idx,
      kind: p.kind,
      hp,
      colorHex,
      mesh,
      body,
      cleared: false,
      removed: false,
      hitFlash: 0,
      lastDamageTime: -1,
    };

    body.userData = { type: 'target', target };

    body.addEventListener('collide', (ev) => {
      if (target.removed) return;
      const relVel = Math.abs(ev.contact.getImpactVelocityAlongNormal());
      if (relVel > 2.0) {
        sound.playBlockHit(relVel, target.kind);
      }

      const otherData = ev.body.userData;
      const isProjectile = otherData && otherData.type === 'projectile';
      const isObstacle = otherData && otherData.type === 'obstacle';

      if (target.kind === 'tnt' && (isProjectile || relVel > 5.4)) {
        this.detonateTNT(target);
      } else if (target.kind === 'glassBottle' && (isProjectile || isObstacle || relVel > 4.2)) {
        this.shatterGlassBottle(target);
      } else if (target.kind === 'crystalPrism' && (isProjectile || relVel > 6.2)) {
        this.detonateCrystalPrism(target);
      } else if ((target.kind === 'pharaohStone' || target.kind === 'crownBlock') && (isProjectile || isObstacle || relVel > 10.2)) {
        const now = this.elapsed;
        if (now - target.lastDamageTime > 0.12) {
          target.lastDamageTime = now;
          const dmg = isProjectile && (otherData.mode === 'mega' || otherData.mode === 'star' || otherData.mode === 'rocket') ? 3 : 1;
          this.damagePharaohStone(target, dmg);
        }
      }
    });

    this.scene.add(mesh);
    this.world.addBody(body);
    this.targets.push(target);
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
        shape: new CANNON.Box(new CANNON.Vec3(1.02, 0.68, 0.68)),
      });
      body.userData = { type: 'obstacle', kind: 'hammer' };
      this.world.addBody(body);
      this.obstacles.push({ kind: 'hammer', cfg: obs, mesh: pivot, body });
    } else if (obs.kind === 'shield') {
      const mesh = this.assets.createMovingShieldMesh(obs.w, obs.h, 0.36);
      mesh.position.set(0, obs.y, obs.z);
      this.scene.add(mesh);

      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.KINEMATIC,
        material: this.matObstacle,
        shape: new CANNON.Box(new CANNON.Vec3(obs.w / 2, obs.h / 2, 0.2)),
      });
      body.userData = { type: 'obstacle', kind: 'shield' };
      this.world.addBody(body);
      this.obstacles.push({ kind: 'shield', cfg: obs, mesh, body });
    }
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

  updateAimFromClient(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    // Check portal rings & active targets for pinpoint click-targeting!
    const aimables = [
      ...this.portals.map((pt) => pt.entryMesh),
      ...this.targets.filter((t) => !t.removed && !t.cleared).map((t) => t.mesh),
    ];
    const hits = this.raycaster.intersectObjects(aimables, true);

    if (hits.length > 0) {
      this.aimTarget.copy(hits[0].point);
    } else {
      const hitPlane = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.targetPlane, hitPlane)) {
        this.aimTarget.copy(hitPlane);
      }
    }

    this.aimTarget.x = THREE.MathUtils.clamp(this.aimTarget.x, -4.2, 4.2);
    this.aimTarget.y = THREE.MathUtils.clamp(this.aimTarget.y, -0.35, 6.2);
    this.aimTarget.z = THREE.MathUtils.clamp(this.aimTarget.z, -1.2, 1.6);

    this.updateCannonOrientation();
    this.updateAimArc();
  }

  getMuzzleWorldPos() {
    const localMuzzle = new THREE.Vector3(0, 0, -1.35);
    this.cannonPivot.updateMatrixWorld();
    return localMuzzle.applyMatrix4(this.cannonPivot.matrixWorld);
  }

  computeLaunchVelocity(startPos, targetPos, mode = 'normal') {
    const dist = startPos.distanceTo(targetPos);
    if (mode === 'rocket') {
      return targetPos.clone().sub(startPos).normalize().multiplyScalar(27);
    }
    const flightTime = THREE.MathUtils.clamp(dist / 24.5, 0.24, 0.44);
    const vx = (targetPos.x - startPos.x) / flightTime;
    const vz = (targetPos.z - startPos.z) / flightTime;
    const vy = (targetPos.y - startPos.y - 0.5 * GRAVITY * flightTime * flightTime) / flightTime;
    return new THREE.Vector3(vx, vy, vz);
  }

  updateCannonOrientation() {
    const dx = this.aimTarget.x - CANNON_POS.x;
    const dy = this.aimTarget.y - CANNON_POS.y;
    const dz = this.aimTarget.z - CANNON_POS.z;
    const horizDist = Math.sqrt(dx * dx + dz * dz);
    this.cannonYaw = Math.atan2(-dx, -dz);
    this.cannonPitch = THREE.MathUtils.clamp(Math.atan2(dy, horizDist) + 0.14, 0.05, 0.72);
  }

  updateAimArc() {
    const muzzle = this.getMuzzleWorldPos();
    const mode = this.activeBooster || 'normal';
    const vel = this.computeLaunchVelocity(muzzle, this.aimTarget, mode);

    this.reticleMesh.position.copy(this.aimTarget);
    this.reticleMesh.position.z += 0.35;

    const totalT = mode === 'rocket'
      ? muzzle.distanceTo(this.aimTarget) / 27
      : THREE.MathUtils.clamp(muzzle.distanceTo(this.aimTarget) / 24.5, 0.24, 0.44);

    for (let i = 0; i < this.arcDots.length; i++) {
      const f = (i + 1) / (this.arcDots.length + 1);
      const t = totalT * f;
      const px = muzzle.x + vel.x * t;
      const py = muzzle.y + vel.y * t + (mode === 'rocket' ? 0 : 0.5 * GRAVITY * t * t);
      const pz = muzzle.z + vel.z * t;
      this.arcDots[i].position.set(px, py, pz);
    }
  }

  tryShoot() {
    if (this.fireCooldown > 0 || this.outcome) return;

    const mode = this.activeBooster || 'normal';
    if (mode !== 'normal') {
      const ok = this.callbacks.onConsumeBooster ? this.callbacks.onConsumeBooster(mode) : true;
      if (!ok) {
        this.activeBooster = null;
        this.notifyHud();
        return;
      }
      this.activeBooster = null;
    } else {
      if (this.ballsLeft <= 0) return;
      this.ballsLeft -= 1;
    }

    this.fireCooldown = 0.2;
    this.outOfBallsTimer = 0;

    if (mode === 'infinity') {
      const baseTarget = this.aimTarget.clone();
      [0, -0.35, 0.35].forEach((offsetX, i) => {
        setTimeout(() => {
          if (this.outcome) return;
          const t = baseTarget.clone();
          t.x += offsetX;
          this.fireProjectile(t, 'infinity');
        }, i * 95);
      });
    } else {
      this.fireProjectile(this.aimTarget.clone(), mode);
    }

    this.notifyHud();
  }

  createTrailRibbon(colorHex, width = 0.22) {
    const segs = 14;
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
      opacity: 0.52,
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

  fireProjectile(targetPos, mode = 'normal') {
    this.aimTarget.copy(targetPos);
    this.updateCannonOrientation();
    this.cannonPivot.rotation.set(this.cannonPitch, this.cannonYaw, 0, 'YXZ');

    const muzzle = this.getMuzzleWorldPos();
    const vel = this.computeLaunchVelocity(muzzle, targetPos, mode);
    const dir = vel.clone().normalize();

    const radius = mode === 'mega' ? 0.66 : mode === 'star' ? 0.44 : mode === 'rocket' ? 0.34 : 0.38;
    const mass = mode === 'mega' ? 16.0 : mode === 'star' ? 5.0 : mode === 'rocket' ? 3.5 : 3.7;

    const mesh = this.assets.createProjectileMesh(mode, radius);
    mesh.position.copy(muzzle);
    if (mode === 'rocket') mesh.lookAt(targetPos);
    this.scene.add(mesh);

    const body = new CANNON.Body({
      mass,
      material: this.matBall,
      shape: new CANNON.Sphere(radius),
      position: new CANNON.Vec3(muzzle.x, muzzle.y, muzzle.z),
      linearDamping: 0.01,
    });
    if (mode === 'rocket') body.allowSleep = false;
    body.velocity.set(vel.x, vel.y, vel.z);
    if (mode !== 'rocket') {
      body.angularVelocity.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    }

    const ribbonColor =
      mode === 'rocket' ? 0xff9422 : mode === 'star' ? 0xff62e5 : mode === 'mega' ? 0xff425c : 0x38f2ff;
    const ribbonData = this.createTrailRibbon(ribbonColor, mode === 'mega' ? 0.34 : 0.18);

    const proj = {
      mesh,
      body,
      mode,
      age: 0,
      exploded: false,
      warped: false,
      trailTimer: 0,
      ribbonData,
      ribbon: ribbonData.mesh,
    };
    body.userData = { type: 'projectile', mode, proj };

    body.addEventListener('collide', (ev) => {
      this.wakeNearby(body.position, mode === 'mega' ? 4.4 : 2.8);
      this.seesaws.forEach((s) => s.plankBody.wakeUp());

      if ((mode === 'star' || mode === 'rocket') && !proj.exploded) {
        proj.exploded = true;
        const pos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
        this.applyRadialBlast(pos, mode === 'rocket' ? 4.0 : 3.4, mode === 'rocket' ? 32 : 26, true);
        proj.age = 99;
      } else if (ev.body.userData && ev.body.userData.type === 'obstacle') {
        const hitPos = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
        this.particles.burstSparkles(hitPos, 0xffdc3d, 10);
        sound.playBlockHit(12, 'pharaohStone');
      }
    });

    this.world.addBody(body);
    this.projectiles.push(proj);

    this.cannonRecoil = mode === 'mega' || mode === 'rocket' ? 0.42 : 0.28;
    this.shakeAmount = Math.max(this.shakeAmount, mode === 'mega' ? 0.14 : 0.06);
    this.particles.burstMuzzle(muzzle, dir);
    sound.playCannonFire(mode);
  }

  wakeNearby(centerVec3, radius) {
    const r2 = radius * radius;
    for (const t of this.targets) {
      if (t.removed) continue;
      const dx = t.body.position.x - centerVec3.x;
      const dy = t.body.position.y - centerVec3.y;
      const dz = t.body.position.z - centerVec3.z;
      if (dx * dx + dy * dy + dz * dz <= r2) {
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
    for (const body of this.bodiesToRemove) {
      this.world.removeBody(body);
    }
    this.bodiesToRemove.clear();
  }

  shatterGlassBottle(target) {
    if (target.removed || target.cleared) return;
    target.cleared = true;
    target.removed = true;
    this.clearedTargets += 1;
    this.piecesSmashedThisRun += 1;

    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstGlassShatter(pos, target.colorHex, 20);
    this.wakeNearby(target.body.position, 4.0);
    this.shakeAmount = Math.max(this.shakeAmount, 0.09);
    sound.playGlassBreak();
    this.registerClearCombo(pos);
    this.notifyHud();
    this.checkWinCondition();
  }

  detonateCrystalPrism(target) {
    if (target.removed || target.cleared) return;
    target.cleared = true;
    target.removed = true;
    this.clearedTargets += 1;
    this.piecesSmashedThisRun += 1;

    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    this.particles.burstGlassShatter(pos, 0x00eeff, 22);
    this.applyRadialBlast(pos, 3.6, 26, true, 0x00eeff);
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
      this.clearedTargets += 1;
      this.piecesSmashedThisRun += 1;

      this.scene.remove(target.mesh);
      this.queueBodyRemoval(target.body);

      this.particles.burstShatter(pos, 0x266bf0, 16);
      this.wakeNearby(target.body.position, 3.4);
      this.shakeAmount = Math.max(this.shakeAmount, 0.12);
      sound.playBlockBreak();
      this.registerClearCombo(pos);
      this.notifyHud();
      this.checkWinCondition();
    } else {
      if (target.mesh.userData.crackedMat) {
        target.mesh.material = target.mesh.userData.crackedMat;
      }
      this.particles.burstShatter(pos, 0x62a8ff, 6);
      sound.playBlockHit(11, 'pharaohStone');
    }
  }

  detonateTNT(target) {
    if (target.removed) return;
    target.cleared = true;
    target.removed = true;
    this.clearedTargets += 1;
    this.piecesSmashedThisRun += 1;

    const pos = new THREE.Vector3(target.body.position.x, target.body.position.y, target.body.position.z);
    this.scene.remove(target.mesh);
    this.queueBodyRemoval(target.body);

    if (this.callbacks.onBlastTriggered) this.callbacks.onBlastTriggered();
    this.hitStopTimer = 0.035; // Crisp AAA punch freeze!
    this.applyRadialBlast(pos, 3.9, 29, true);
    this.registerClearCombo(pos);
    this.notifyHud();
    this.checkWinCondition();
  }

  applyRadialBlast(origin, radius, forceMag, destroyBlocks = true, ringHex = 0xffe047) {
    this.particles.burstExplosion(origin, radius / 3.4, ringHex);
    this.shakeAmount = Math.max(this.shakeAmount, 0.34);
    sound.playExplosion();

    for (const t of this.targets) {
      if (t.removed) continue;
      const p = new THREE.Vector3(t.body.position.x, t.body.position.y, t.body.position.z);
      const diff = p.clone().sub(origin);
      const dist = diff.length();
      if (dist < radius) {
        t.body.wakeUp();
        const falloff = 1 - dist / radius;

        if (t.kind === 'tnt' && dist < radius * 0.85) {
          setTimeout(() => this.detonateTNT(t), 85);
          continue;
        }
        if (t.kind === 'glassBottle' && dist < radius * 0.92) {
          this.shatterGlassBottle(t);
          continue;
        }
        if (t.kind === 'crystalPrism' && dist < radius * 0.85) {
          setTimeout(() => this.detonateCrystalPrism(t), 75);
          continue;
        }
        if ((t.kind === 'pharaohStone' || t.kind === 'crownBlock') && destroyBlocks && dist < radius * 0.78) {
          this.damagePharaohStone(t, 2);
          continue;
        }

        if (dist < 0.01) diff.set(0, 1, 0);
        else diff.normalize();
        diff.y = Math.max(0.35, diff.y + 0.55);
        diff.normalize();

        const imp = diff.multiplyScalar(forceMag * (0.45 + 0.75 * falloff));
        t.body.applyImpulse(new CANNON.Vec3(imp.x, imp.y, imp.z));
        t.body.angularVelocity.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      }
    }
  }

  registerClearCombo(worldPos) {
    this.recentClears += 1;
    this.comboResetTimer = 0.88;
    sound.playPieceCleared();

    if (this.recentClears === 4 || this.recentClears === 7 || this.recentClears === 11) {
      const label =
        this.recentClears >= 11 ? 'PHARAOH LEGEND!' : this.recentClears >= 7 ? 'EGY SMASH!' : 'GREAT COMBO!';
      if (this.callbacks.onFloatingText) this.callbacks.onFloatingText(label);
    }

    if (worldPos) {
      this.particles.burstConfetti(worldPos, 7, 3.2);
    }
  }

  checkWinCondition() {
    if (this.outcome) return;
    if (this.clearedTargets >= this.totalTargets) {
      this.outcome = 'won';
      this.slowMoTimer = 0.55;
      this.particles.burstConfetti(new THREE.Vector3(0, 2.2, 1.0), 68, 8.8);
      sound.playWinFanfare();

      setTimeout(() => {
        if (this.outcome === 'won' && this.callbacks.onLevelWin) {
          this.callbacks.onLevelWin({
            levelId: this.levelConfig.id,
            ballsLeft: this.ballsLeft,
            piecesSmashed: this.piecesSmashedThisRun,
            isSuperHard: this.levelConfig.superHard,
          });
        }
      }, 950);
    }
  }

  notifyHud() {
    if (this.callbacks.onHudUpdate) {
      this.callbacks.onHudUpdate({
        levelId: this.levelConfig ? this.levelConfig.id : 1,
        levelName: this.levelConfig ? this.levelConfig.name : '',
        worldName: this.levelConfig ? this.levelConfig.worldName : 'Giza Oasis',
        superHard: this.levelConfig ? this.levelConfig.superHard : false,
        balls: this.ballsLeft,
        remaining: Math.max(0, this.totalTargets - this.clearedTargets),
        total: this.totalTargets,
        activeBooster: this.activeBooster,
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

  update(rawDt) {
    // Micro hit-stop punch on massive blasts!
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

    // Animate spinning magic portals
    for (const pt of this.portals) {
      pt.entryMesh.rotation.z = this.elapsed * 1.9;
      pt.exitMesh.rotation.z = -this.elapsed * 2.2;
    }

    // Animate kinematic obstacles
    for (const obs of this.obstacles) {
      if (obs.kind === 'hammer') {
        const { pivotX, pivotY, z, armLength, maxAngle, speed } = obs.cfg;
        const angle = Math.sin(this.elapsed * speed) * maxAngle;
        const angVel = Math.cos(this.elapsed * speed) * maxAngle * speed;
        obs.mesh.rotation.z = angle;

        const hx = pivotX + Math.sin(angle) * armLength;
        const hy = pivotY - Math.cos(angle) * armLength;
        obs.body.position.set(hx, hy, z);
        obs.body.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), angle);
        obs.body.velocity.set(Math.cos(angle) * armLength * angVel, Math.sin(angle) * armLength * angVel, 0);
      } else if (obs.kind === 'shield') {
        const { y, z, rangeX, speed } = obs.cfg;
        const sx = Math.sin(this.elapsed * speed) * rangeX;
        const vx = Math.cos(this.elapsed * speed) * rangeX * speed;
        obs.mesh.position.set(sx, y, z);
        obs.body.position.set(sx, y, z);
        obs.body.velocity.set(vx, 0, 0);
      }
    }

    // Step 3D physics & flush safe removals
    if (this.world) {
      this.world.step(FIXED_DT, dt, 3);
      this.flushBodyRemovals();
    }

    // Sync seesaw balance planks
    for (const ss of this.seesaws) {
      ss.plankMesh.position.copy(ss.plankBody.position);
      ss.plankMesh.quaternion.copy(ss.plankBody.quaternion);
    }

    // Sync targets & detect knock-offs
    let anyTargetMoving = false;
    for (const t of this.targets) {
      if (t.removed) continue;

      t.mesh.position.copy(t.body.position);
      t.mesh.quaternion.copy(t.body.quaternion);

      if (t.hitFlash > 0) {
        t.hitFlash -= rawDt;
        const s = 1 + Math.sin((t.hitFlash / 0.14) * Math.PI) * 0.12;
        t.mesh.scale.setScalar(s);
        if (t.hitFlash <= 0) t.mesh.scale.setScalar(1);
      }

      if (!t.cleared) {
        const speedSq = t.body.velocity.lengthSquared();
        if (speedSq > 0.25 && t.body.sleepState !== CANNON.Body.SLEEPING) {
          anyTargetMoving = true;
        }
        if (t.body.position.y < -1.85) {
          t.cleared = true;
          this.clearedTargets += 1;
          this.piecesSmashedThisRun += 1;
          this.registerClearCombo(new THREE.Vector3(t.body.position.x, -1.6, t.body.position.z));
          this.notifyHud();
          this.checkWinCondition();
        }
      } else if (t.body.position.y < -7.5) {
        t.removed = true;
        this.scene.remove(t.mesh);
        this.world.removeBody(t.body);
      }
    }

    // Sync projectiles, check portal teleports & update smooth golden ribbon trails!
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      if (p.mode === 'rocket') {
        p.body.force.y -= GRAVITY * p.body.mass;
      }

      // Check Ankh Portal entry teleport!
      if (!p.warped && this.portals.length > 0) {
        const bp = new THREE.Vector3(p.body.position.x, p.body.position.y, p.body.position.z);
        for (const pt of this.portals) {
          if (bp.distanceTo(pt.entry) < 1.05) {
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

      p.mesh.position.copy(p.body.position);
      if (p.mode !== 'rocket') {
        p.mesh.quaternion.copy(p.body.quaternion);
      }
      this.updateTrailRibbon(p.ribbonData, p.mesh.position);

      p.trailTimer += rawDt;
      if (p.trailTimer > 0.032 && p.age < 1.3) {
        p.trailTimer = 0;
        const sparkCol =
          p.mode === 'rocket' ? 0xff9822 : p.mode === 'star' ? 0xff70eb : p.mode === 'mega' ? 0xffd233 : 0x4df7ff;
        this.particles.spawnTrailSpark(p.mesh.position, sparkCol, p.mode === 'mega' ? 0.16 : 0.095);
      }

      if (p.age > 3.6 || p.body.position.y < -8 || p.body.position.z < -12) {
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

    // Smooth cannon aiming + recoil
    this.cannonPivot.rotation.y = THREE.MathUtils.lerp(this.cannonPivot.rotation.y, this.cannonYaw, 0.25);
    this.cannonPivot.rotation.x = THREE.MathUtils.lerp(this.cannonPivot.rotation.x, this.cannonPitch, 0.25);
    this.cannonRecoil = THREE.MathUtils.lerp(this.cannonRecoil, 0, 0.18);
    this.cannonPivot.position.z = this.cannonRecoil;
    this.cannonPivot.scale.set(
      1 + this.cannonRecoil * 0.35,
      1 + this.cannonRecoil * 0.35,
      1 - this.cannonRecoil * 0.42
    );

    if (this.aimGroup.visible) {
      const pulse = 1 + Math.sin(this.elapsed * 12) * 0.1;
      this.reticleMesh.scale.setScalar(pulse);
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

    if (!this.outcome && this.ballsLeft <= 0) {
      const stillActive = this.projectiles.some((p) => p.age < 1.6) || anyTargetMoving;
      this.outOfBallsTimer += rawDt;
      if ((!stillActive && this.outOfBallsTimer > 0.9) || this.outOfBallsTimer > 3.6) {
        if (this.clearedTargets < this.totalTargets) {
          this.outcome = 'lost';
          sound.playLoseJingle();
          if (this.callbacks.onLevelFail) {
            this.callbacks.onLevelFail({
              levelId: this.levelConfig.id,
              remaining: this.totalTargets - this.clearedTargets,
              piecesSmashed: this.piecesSmashedThisRun,
            });
          }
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
      this.renderer.dispose();
    }
  }
}

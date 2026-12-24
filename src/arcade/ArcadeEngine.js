// EGYSMASH Arcade — Engineered 3D Physics & Approved Asset Engine
// Renders 100% owner-approved Blender 4.0.2 GLBs:
//   - B1 Color Crown Boxes (glossy enamel + thin white trim + 4 brass studs + sculpted gold crown)
//   - W1 Honey-Oak X-Brace Crates + W3 Golden-Maple Dovetail Crates & un-stretched metal-banded Beams
//   - J1 Full 4-Jar Candy Glass Family (classic, tall, wide, round) — solid opaque core + thick clear glass shell + diagonal striped lids!
//   - L3 Carved Blue Wave Stone Blocks & L4 STATIC Dark-Bronze Anchor Pillars
//   - ALL 6 Egyptian 3D Tables (T1 Marble Lotus, T2 Temple Twin, T3 Oasis 2-Tier, T4 Wood Brass, T5 Crystal Ice, T6 Pyramid 3-Tier)
// Features:
//   - Exact Newtonian ballistic tap-to-fire + live continuous mouse/touch cannon tracking
//   - Engineered multi-HP structural durability (chip/crack feedback) + STATIC anchor support
//   - Zero self-collapse, zero floating pieces, balanced ball momentum for 1,000,000 levels!

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getArcadeLevel } from './ArcadeLevels.js';
import {
  ARCADE_GRAVITY,
  ARCADE_BALL_SPEED,
  ARCADE_BALL_MASS,
  solveArcadeVelocity,
  sampleTrajectoryPoints,
  resolveArcadeBallLoadout,
} from './ArcadePhysics.js';

const GRAVITY = ARCADE_GRAVITY;
const BALL_SPEED = ARCADE_BALL_SPEED;
const BALL_MASS = ARCADE_BALL_MASS;
const GROUND_Y = -1.68;
const WATER_Y = -1.18;
const CLEAR_Y = -0.78;
const CANNON_POS = new THREE.Vector3(0, -1.52, 5.95);
const CANNON_SCALE = 0.72;
const PITCH_LOCAL_Y = 0.65;
const MUZZLE_LOCAL_LEN = 1.48;

// Exact approved vibrant palette matching B1, J1, L3, L4, L5
const COLOR_HEX = {
  red: 0xe62b38,
  orange: 0xf77820,
  yellow: 0xffc400,
  green: 0x22b84a,
  blue: 0x2278e6,
  sky: 0x42bce8,
  purple: 0x8642d9,
  pink: 0xeb5a9c,
  wood: 0xd48436,
};

const COLOR_DARK = {
  red: 0xa81622,
  orange: 0xbd4c08,
  yellow: 0xc98200,
  green: 0x107a2c,
  blue: 0x1047a6,
  sky: 0x1a82b5,
  purple: 0x551b9e,
  pink: 0xb0286b,
  wood: 0x8c4d18,
};

// Deeper jewel-candy core colors specifically for J1 jars so ACES sunlight keeps them vividly saturated!
const JAR_CORE_HEX = {
  red: 0xd90f24,
  orange: 0xf25800,
  yellow: 0xf59d00,
  green: 0x0aa638,
  blue: 0x0a5ce6,
  sky: 0x069ce8,
  purple: 0x6b14db,
  pink: 0xe61c76,
};

// ==================== CRISP HIGH-RES PROCEDURAL TEXTURES ====================
function makeWavyCanTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, '#3caeff');
  g.addColorStop(0.5, '#7cd4ff');
  g.addColorStop(1, '#36a4f8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(12, 72, 165, 0.24)';
  ctx.fillRect(0, 0, 512, 48);
  ctx.fillRect(0, 464, 512, 48);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = 0; x <= 512; x += 4) {
    const y = 256 + Math.sin((x / 512) * Math.PI * 6) * 34;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

// Exact J1 diagonal candy-striped metallic lid texture!
function makeDiagonalStripeLidTex(hex) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  const colStr = '#' + hex.toString(16).padStart(6, '0');
  ctx.fillStyle = '#fffdf9';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = colStr;
  const stripes = 18;
  const sw = 1024 / stripes;
  for (let i = -4; i < stripes + 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * sw + 44, 0);
    ctx.lineTo(i * sw + 44 + sw * 0.5, 0);
    ctx.lineTo(i * sw - 44 + sw * 0.5, 256);
    ctx.lineTo(i * sw - 44, 256);
    ctx.closePath();
    ctx.fill();
  }
  // Crisp sculpted metal bevel shading top & bottom rim
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0.40)');
  g.addColorStop(0.20, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.80, 'rgba(0,0,0,0.0)');
  g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makePinwheelTopTex(hex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;
  const colStr = '#' + hex.toString(16).padStart(6, '0');
  ctx.fillStyle = '#fffdf9';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = colStr;
  // Diagonal candy stripes matching J1 top cap!
  for (let i = -8; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 48, 0);
    ctx.lineTo(i * 48 + 24, 0);
    ctx.lineTo(i * 48 - 180 + 24, 512);
    ctx.lineTo(i * 48 - 180, 512);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeJarCoreTex(hex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(hex);
  const deep = col.clone().multiplyScalar(0.66);
  const mid = col.clone();
  const softTop = col.clone().lerp(new THREE.Color(0xffffff), 0.05);
  const g = ctx.createLinearGradient(0, 512, 0, 0);
  g.addColorStop(0.0, '#' + deep.getHexString());
  g.addColorStop(0.28, '#' + mid.getHexString());
  g.addColorStop(0.76, '#' + softTop.getHexString());
  g.addColorStop(1.0, '#' + mid.getHexString());
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeRoyalBallTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffbe18';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#d91642';
  ctx.beginPath();
  ctx.moveTo(0, 92);
  for (let x = 0; x <= 512; x += 64) {
    ctx.lineTo(x + 32, 56);
    ctx.lineTo(x + 64, 92);
  }
  ctx.lineTo(512, 164);
  for (let x = 512; x >= 0; x -= 64) {
    ctx.lineTo(x - 32, 200);
    ctx.lineTo(x - 64, 164);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe852';
  for (let x = 32; x < 512; x += 64) {
    ctx.beginPath();
    ctx.arc(x, 128, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function solveVelocity(origin, target, speed = BALL_SPEED, g = GRAVITY) {
  const sol = solveArcadeVelocity(origin, target, speed, g);
  return {
    v: new THREE.Vector3(sol.vx, sol.vy, sol.vz),
    vx: sol.vx,
    vy: sol.vy,
    vz: sol.vz,
    yaw: sol.yaw,
    pitch: sol.pitch,
    flightTime: sol.flightTime,
  };
}

export class ArcadeEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAniso = Math.min(8, (this.renderer.capabilities && this.renderer.capabilities.getMaxAnisotropy()) || 4);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    this.camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.2, 60);
    this.camera.position.set(0, 2.55, 12.7);
    this.camera.lookAt(0, 1.15, 0);

    // Bright joyful studio daylight matching our approved concept renders 1:1!
    this.hemi = new THREE.HemisphereLight(0xe4f5ff, 0xf6d5a2, 0.72);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff9ea, 1.72);
    this.sun.position.set(6.0, 11.5, 8.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 30;
    this.sun.shadow.camera.left = -6;
    this.sun.shadow.camera.right = 6;
    this.sun.shadow.camera.top = 7;
    this.sun.shadow.camera.bottom = -4;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun);

    this.rim = new THREE.DirectionalLight(0x9ce2ff, 0.48);
    this.rim.position.set(-6, 5.5, -5);
    this.scene.add(this.rim);

    this.shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ opacity: 0.22, color: 0x3b2c1a })
    );
    this.shadowFloor.rotation.x = -Math.PI / 2;
    this.shadowFloor.position.y = GROUND_Y + 0.01;
    this.shadowFloor.receiveShadow = true;
    this.scene.add(this.shadowFloor);

    this.rippleGroup = new THREE.Group();
    this.rippleRings = [];
    this.scene.add(this.rippleGroup);

    // Cannon-es Physics World — calibrated for natural multi-hit satisfaction!
    this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, GRAVITY, 0) });
    this.world.allowSleep = true;
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.solver.iterations = 14;

    this.matDefault = new CANNON.Material('def');
    this.matBall = new CANNON.Material('ball');
    this.matRicochetBall = new CANNON.Material('ricochetBall');
    this.matGlass = new CANNON.Material('glass');
    this.matWood = new CANNON.Material('wood');
    this.matCan = new CANNON.Material('can');
    this.matBlock = new CANNON.Material('block');

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matDefault, this.matGlass, { friction: 0.50, restitution: 0.02 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matGlass, this.matGlass, { friction: 0.48, restitution: 0.02 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matGlass, { friction: 0.22, restitution: 0.03 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matDefault, this.matWood, { friction: 0.68, restitution: 0.06 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matWood, this.matWood, { friction: 0.70, restitution: 0.06 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matWood, { friction: 0.34, restitution: 0.16 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matDefault, this.matCan, { friction: 0.52, restitution: 0.12 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matCan, this.matCan, { friction: 0.54, restitution: 0.12 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matCan, { friction: 0.25, restitution: 0.24 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matDefault, this.matBlock, { friction: 0.60, restitution: 0.10 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBlock, this.matBlock, { friction: 0.62, restitution: 0.08 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matBlock, { friction: 0.30, restitution: 0.20 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matWood, this.matBlock, { friction: 0.64, restitution: 0.08 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matDefault, { friction: 0.35, restitution: 0.36 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matRicochetBall, this.matWood, { friction: 0.16, restitution: 0.76 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matRicochetBall, this.matBlock, { friction: 0.16, restitution: 0.78 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matRicochetBall, this.matDefault, { friction: 0.18, restitution: 0.74 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matRicochetBall, this.matCan, { friction: 0.14, restitution: 0.74 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matRicochetBall, this.matGlass, { friction: 0.14, restitution: 0.45 }));

    this.groundBody = new CANNON.Body({
      mass: 0,
      material: this.matDefault,
      shape: new CANNON.Plane(),
      position: new CANNON.Vec3(0, GROUND_Y, 0),
    });
    this.groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(this.groundBody);

    // Load stylized 1024px PBR textures
    const tl = new THREE.TextureLoader();
    const loadTex = (path, srgb = true) => {
      const t = tl.load(path);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = this.maxAniso;
      return t;
    };
    this.wavyCanTex = makeWavyCanTex();
    this.wavyCanTex.anisotropy = this.maxAniso;
    this.royalBallTex = makeRoyalBallTex();
    this.royalBallTex.anisotropy = this.maxAniso;

    this.texOak = loadTex('./assets/arcade/tex_stylized_oak.jpg');
    this.texOakBump = loadTex('./assets/arcade/tex_stylized_oak_bump.png', false);
    this.texMaple = loadTex('./assets/arcade/tex_stylized_maple.jpg');
    this.texMapleBump = loadTex('./assets/arcade/tex_stylized_maple_bump.png', false);
    this.texMarble = loadTex('./assets/arcade/tex_marble_cream.jpg');
    this.texSand = loadTex('./assets/arcade/tex_sandstone_egy.jpg');
    this.texSandBump = loadTex('./assets/arcade/tex_sandstone_egy_bump.png', false);
    this.texIce = loadTex('./assets/arcade/tex_ice_crystal.jpg');
    this.texWave = loadTex('./assets/arcade/tex_wave_cube.jpg');
    this.texWaveBump = loadTex('./assets/arcade/tex_wave_cube_bump.png', false);

    this.jarCoreTexCache = new Map();
    this.jarLidTexCache = new Map();
    this.jarTopTexCache = new Map();
    this.matCache = new Map();

    // Shared particle geometries
    this.shardGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.woodChipGeo = new THREE.BoxGeometry(0.16, 0.05, 0.08);
    this.dropGeo = new THREE.SphereGeometry(0.085, 8, 6);
    this.rivetGeo = new THREE.SphereGeometry(0.028, 10, 8);
    this.ballGeo = new THREE.SphereGeometry(0.195, 24, 18);
    this.ballMat = new THREE.MeshStandardMaterial({
      map: this.royalBallTex,
      roughness: 0.18,
      metalness: 0.18,
      envMapIntensity: 0.9,
    });
    this.megaBallGeo = new THREE.SphereGeometry(0.36, 26, 20);
    this.megaBallMat = new THREE.MeshStandardMaterial({ color: 0xffc618, metalness: 0.88, roughness: 0.16, envMapIntensity: 1.3 });
    this.rocketBallGeo = new THREE.SphereGeometry(0.24, 22, 16);
    this.rocketBallMat = new THREE.MeshStandardMaterial({ color: 0xff3b1f, emissive: 0x6e1000, roughness: 0.24, metalness: 0.45 });
    this.starBallGeo = new THREE.SphereGeometry(0.22, 22, 16);
    this.starBallMat = new THREE.MeshStandardMaterial({ color: 0x3ef0ff, emissive: 0x0b5ea8, roughness: 0.14, metalness: 0.65 });
    this.cannonMatRed = null;
    this.cannonMatBlue = null;
    this.cannonMatGold = null;
    this._pendingLoadout = null;
    this.armedBooster = null;
    this.activeBallId = 'royal_blue';
    this.loadout = resolveArcadeBallLoadout();
    this.piecesClearedCount = 0;

    this.stageGroup = new THREE.Group();
    this.scene.add(this.stageGroup);
    this.items = [];
    this.staticBodies = [];
    this.staticBoxes = []; // Exact AABB top faces for _wakeUnsupportedBodies()
    this.projectiles = [];
    this.particles = [];
    this.raycaster = new THREE.Raycaster();
    this.targetPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    // Cannon rig
    this.cannonRoot = new THREE.Group();
    this.cannonRoot.position.copy(CANNON_POS);
    this.cannonRoot.scale.setScalar(CANNON_SCALE);
    this.scene.add(this.cannonRoot);
    this.cannonYaw = null;
    this.cannonPitch = null;
    this.cannonBarrel = null;
    this.recoil = 0;
    this.muzzleFlash = this._createMuzzleFlash();
    this.scene.add(this.muzzleFlash);
    this.muzzleFlashTimer = 0;
    this._initTrajectoryPreview();

    this.levelCfg = null;
    this.ballsLeft = 0;
    this.totalBalls = 0;
    this.outcome = null;
    this.fireCooldown = 0;
    this.lastShotTime = -1;
    this.paused = false;
    this.ready = false;
    this.assets = {};
    this.elapsed = 0;
    this.rafId = null;
    this.prevTime = performance.now();
    this._accumulator = 0;
    this._firstTapDone = false;
    this._pendingLevel = null;
    this._pendingEvents = [];
    this._supportCheckTimer = 0;
    this.aimTargetYaw = 0;
    this.aimTargetPitch = 0.22;
    this._pointerDown = false;

    this._bindEvents();
    this.handleResize();
    this._loadAllGLBs();
    this._loop(performance.now());
  }

  _initTrajectoryPreview() {
    this.trajGroup = new THREE.Group();
    this.trajGroup.visible = false;
    this.trajDotGeo = new THREE.SphereGeometry(0.068, 10, 8);
    this.trajDotMat = new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.trajDots = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(this.trajDotGeo, this.trajDotMat);
      m.visible = false;
      this.trajGroup.add(m);
      this.trajDots.push(m);
    }
    this.trajRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.21, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffdf59,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.trajRing.visible = false;
    this.trajGroup.add(this.trajRing);
    this.scene.add(this.trajGroup);
  }

  _hideTrajectoryPreview() {
    if (this.trajGroup) this.trajGroup.visible = false;
  }

  _updateTrajectoryPreview(muzzle, sol, target) {
    if (!this.trajGroup) return;
    const dotCount = this.loadout?.sightDots || 8;
    const pts = sampleTrajectoryPoints(muzzle, sol, dotCount, GRAVITY);
    const boostTint =
      this.armedBooster === 'rocket' ? 0xff5a2b
        : this.armedBooster === 'mega' ? 0xffd22e
          : this.armedBooster === 'star' ? 0x4bf0ff
            : this.armedBooster === 'infinity' ? 0xd26eff
              : (this.loadout?.glowHex || 0xfff3b0);
    this.trajDotMat.color.setHex(boostTint);
    this.trajRing.material.color.setHex(boostTint);
    for (let i = 0; i < this.trajDots.length; i++) {
      const dot = this.trajDots[i];
      if (i < pts.length) {
        const pt = pts[i];
        dot.position.set(pt.x, pt.y, pt.z);
        const sc = Math.max(0.42, 1.05 - pt.frac * 0.52);
        dot.scale.setScalar(sc);
        dot.visible = true;
      } else {
        dot.visible = false;
      }
    }
    if (target) {
      this.trajRing.position.set(target.x, target.y, target.z + 0.14);
      this.trajRing.lookAt(this.camera.position);
      this.trajRing.visible = true;
    } else {
      this.trajRing.visible = false;
    }
    this.trajGroup.visible = true;
  }

  _createMuzzleFlash() {
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff8d6, transparent: true, opacity: 0.92, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), mat);
    mesh.visible = false;
    return mesh;
  }

  _loadAllGLBs() {
    const loader = new GLTFLoader();
    const files = [
      ['can', 'arcade_can.glb'],
      ['coneCan', 'arcade_cone_can.glb'],
      ['colorBox', 'arcade_color_box.glb'],
      ['woodBoxW1', 'arcade_wood_box_w1.glb'],
      ['woodBoxW3', 'arcade_wood_box_w3.glb'],
      ['beamWood', 'arcade_beam_wood.glb'],
      ['beamColor', 'arcade_beam.glb'],
      ['waveBlock', 'arcade_wave_block.glb'],
      ['jamJar', 'arcade_jar_classic.glb'],
      ['jarTall', 'arcade_jar_tall.glb'],
      ['jarWide', 'arcade_jar_wide.glb'],
      ['jarRound', 'arcade_jar_round.glb'],
      ['anchorPillar', 'prop_anchor_pillar.glb'],
      ['t1', 'tbl_t1_marble_lotus.glb'],
      ['t2', 'tbl_t2_temple_twin.glb'],
      ['t3', 'tbl_t3_oasis_tier2.glb'],
      ['t4', 'tbl_t4_wood_brass.glb'],
      ['t5', 'tbl_t5_crystal_ice.glb'],
      ['t6', 'tbl_t6_pyramid_3tier.glb'],
      ['cannon', 'arcade_cannon.glb'],
    ];
    let done = 0;
    files.forEach(([key, file]) => {
      loader.load(`./assets/arcade/${file}`, (gltf) => {
        this.assets[key] = gltf.scene;
        if (key === 'cannon') {
          const c = gltf.scene.clone(true);
          c.rotation.y = Math.PI;
          c.traverse((o) => {
            if (o.isMesh) {
              o.castShadow = true;
              o.receiveShadow = true;
              const n = (o.material && o.material.name) || '';
              if (n.includes('Gold')) {
                this.cannonMatGold = new THREE.MeshStandardMaterial({ color: 0xffc618, metalness: 0.88, roughness: 0.20, envMapIntensity: 1.08 });
                o.material = this.cannonMatGold;
              } else if (n.includes('Red')) {
                this.cannonMatRed = new THREE.MeshStandardMaterial({ color: 0xd91c28, metalness: 0.14, roughness: 0.20, envMapIntensity: 0.58 });
                o.material = this.cannonMatRed;
              } else if (n.includes('Blue')) {
                this.cannonMatBlue = new THREE.MeshStandardMaterial({ color: 0x0b6cff, metalness: 0.16, roughness: 0.20, envMapIntensity: 0.58 });
                o.material = this.cannonMatBlue;
              } else if (n.includes('Bore')) o.material = new THREE.MeshBasicMaterial({ color: 0x0a0a16 });
            }
          });
          this.cannonRoot.add(c);
          this.cannonYaw = c.getObjectByName('Cannon_Yaw');
          this.cannonPitch = c.getObjectByName('Cannon_Pitch');
          this.cannonBarrel = c.getObjectByName('Cannon_Barrel');
          if (this.cannonPitch) this.cannonPitch.rotation.x = -0.22;
          if (this._pendingLoadout) {
            this.applyLoadout(this._pendingLoadout);
            this._pendingLoadout = null;
          }
        }
        done += 1;
        if (done === files.length) {
          this.ready = true;
          if (this._pendingLevel !== null) {
            const p = this._pendingLevel;
            this._pendingLevel = null;
            this.loadLevel(p);
          }
          if (this.callbacks.onReady) this.callbacks.onReady();
        }
      });
    });
  }

  _getMat(key, factory) {
    if (!this.matCache.has(key)) this.matCache.set(key, factory());
    return this.matCache.get(key);
  }

  _applyTableMaterials(obj) {
    const mapByName = {
      Tbl_Marble: () => this._getMat('tbl_marble', () => new THREE.MeshStandardMaterial({ map: this.texMarble, roughness: 0.26, metalness: 0.04, envMapIntensity: 0.72 })),
      Tbl_Sand: () => this._getMat('tbl_sand', () => new THREE.MeshStandardMaterial({ map: this.texSand, bumpMap: this.texSandBump, bumpScale: 0.028, roughness: 0.52, metalness: 0.02, envMapIntensity: 0.35 })),
      Tbl_Gold: () => this._getMat('tbl_gold', () => new THREE.MeshStandardMaterial({ color: 0xf2c144, metalness: 0.86, roughness: 0.22, envMapIntensity: 1.05 })),
      Tbl_Turq: () => this._getMat('tbl_turq', () => new THREE.MeshStandardMaterial({ color: 0x1cb2aa, roughness: 0.24, metalness: 0.14, envMapIntensity: 0.65 })),
      Tbl_Emerald: () => this._getMat('tbl_emerald', () => new THREE.MeshStandardMaterial({ color: 0x127858, roughness: 0.26, metalness: 0.14, envMapIntensity: 0.65 })),
      Tbl_Wood: () => this._getMat('tbl_wood_pbr', () => new THREE.MeshStandardMaterial({ map: this.texOak, bumpMap: this.texOakBump, bumpScale: 0.024, roughness: 0.38, metalness: 0.04, envMapIntensity: 0.42 })),
      Tbl_Cream: () => this._getMat('tbl_cream', () => new THREE.MeshStandardMaterial({ color: 0xfcf4e6, roughness: 0.45, metalness: 0.02 })),
      Tbl_Crimson: () => this._getMat('tbl_crimson', () => new THREE.MeshStandardMaterial({ color: 0xb2222c, roughness: 0.28, metalness: 0.10, envMapIntensity: 0.55 })),
      Tbl_Lapis: () => this._getMat('tbl_lapis', () => new THREE.MeshStandardMaterial({ color: 0x204ec2, roughness: 0.28, metalness: 0.12, envMapIntensity: 0.60 })),
      Tbl_Ice: () => this._getMat('tbl_ice', () => new THREE.MeshStandardMaterial({ map: this.texIce, roughness: 0.12, metalness: 0.08, envMapIntensity: 0.92 })),
      Tbl_Crystal: () => this._getMat('tbl_crys', () => new THREE.MeshStandardMaterial({ color: 0x20c0e6, roughness: 0.08, metalness: 0.18, transparent: true, opacity: 0.88, envMapIntensity: 1.25 })),
    };
    obj.traverse((o) => {
      if (o.isMesh) {
        const nm = (o.material && o.material.name) || '';
        for (const [key, fn] of Object.entries(mapByName)) {
          if (nm.includes(key)) {
            o.material = fn();
            break;
          }
        }
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }

  _buildTableAndShelves(t) {
    const g = new THREE.Group();
    const modelKey = this.assets[t.model] ? t.model : 't1';
    const baseMesh = this.assets[modelKey].clone(true);
    this._applyTableMaterials(baseMesh);
    // Scale X & Z cleanly to requested deck dimensions (Y kept 1:1 so heights stay mathematically exact!)
    baseMesh.scale.set(t.w / 4.0, 1.0, t.d / 1.6);
    baseMesh.position.set(t.x, t.y, t.z);
    g.add(baseMesh);

    // Primary static table physics collider (exact top surface at t.y)
    const deckH = 0.22;
    const tb = new CANNON.Body({
      mass: 0,
      material: this.matDefault,
      shape: new CANNON.Box(new CANNON.Vec3(t.w / 2, deckH / 2, t.d / 2)),
      position: new CANNON.Vec3(t.x, t.y - deckH / 2, t.z),
    });
    this.world.addBody(tb);
    this.staticBodies.push(tb);
    this.staticBoxes.push({ x: t.x, yTop: t.y, w: t.w, d: t.d });

    // Multi-tier FIXED elevated shelves (internal=true means GLB already renders it visually!)
    (t.shelves || []).forEach((s) => {
      const sh = 0.14;
      const sb = new CANNON.Body({
        mass: 0,
        material: this.matDefault,
        shape: new CANNON.Box(new CANNON.Vec3(s.w / 2, sh / 2, s.d / 2)),
        position: new CANNON.Vec3(s.x, s.y - sh / 2, s.z || 0),
      });
      this.world.addBody(sb);
      this.staticBodies.push(sb);
      this.staticBoxes.push({ x: s.x, yTop: s.y, w: s.w, d: s.d });

      if (!s.internal) {
        const sg = new THREE.Group();
        const isCrystal = s.theme === 'crystal';
        const topMat = isCrystal
          ? this._getMat('tbl_ice', () => new THREE.MeshStandardMaterial({ map: this.texIce, roughness: 0.12, metalness: 0.08, envMapIntensity: 0.92 }))
          : this._getMat('tbl_marble', () => new THREE.MeshStandardMaterial({ map: this.texMarble, roughness: 0.26, metalness: 0.04, envMapIntensity: 0.72 }));
        const rimMat = isCrystal
          ? this._getMat('tbl_crys', () => new THREE.MeshStandardMaterial({ color: 0x20c0e6, roughness: 0.08, metalness: 0.18, transparent: true, opacity: 0.88, envMapIntensity: 1.25 }))
          : this._getMat('tbl_emerald', () => new THREE.MeshStandardMaterial({ color: 0x127858, roughness: 0.26, metalness: 0.14 }));
        const goldMat = this._getMat('tbl_gold', () => new THREE.MeshStandardMaterial({ color: 0xf2c144, metalness: 0.86, roughness: 0.22, envMapIntensity: 1.05 }));

        const slab = new THREE.Mesh(new THREE.BoxGeometry(s.w, sh, s.d), topMat);
        slab.position.set(s.x, s.y - sh / 2, s.z || 0);
        slab.castShadow = true;
        slab.receiveShadow = true;
        sg.add(slab);

        const trim = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.10, sh * 0.72, s.d + 0.08), rimMat);
        trim.position.set(s.x, s.y - sh * 0.68, s.z || 0);
        sg.add(trim);

        const goldLip = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.14, 0.045, s.d + 0.12), goldMat);
        goldLip.position.set(s.x, s.y - 0.035, s.z || 0);
        sg.add(goldLip);

        // Sturdy decorative back-side support legs down to y = 0 so elevated shelf NEVER looks suspended mid-air!
        const legH = Math.max(0.1, s.y - sh - t.y);
        const legMat = isCrystal ? rimMat : this._getMat('tbl_sand', () => new THREE.MeshStandardMaterial({ map: this.texSand, bumpMap: this.texSandBump, bumpScale: 0.028, roughness: 0.52, metalness: 0.02 }));
        [-1, 1].forEach((side) => {
          const lx = s.x + side * (s.w * 0.5 - 0.22);
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, legH, 0.22), legMat);
          leg.position.set(lx, t.y + legH / 2, (s.z || 0) - s.d * 0.34);
          leg.castShadow = true;
          leg.receiveShadow = true;
          sg.add(leg);
        });
        g.add(sg);
      }
    });

    return g;
  }

  _buildRippleRings(tables) {
    while (this.rippleGroup.children.length) this.rippleGroup.remove(this.rippleGroup.children[0]);
    this.rippleRings = [];
    if (!this.levelCfg || (this.levelCfg.env !== 'lagoon' && this.levelCfg.env !== 'waterfall')) return;
    tables.forEach((t, ti) => {
      for (let r = 0; r < 2; r++) {
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xe6ffff, transparent: true, opacity: 0.52, depthWrite: false });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.54, 32), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(t.x, WATER_Y + 0.02, t.z);
        this.rippleGroup.add(ring);
        this.rippleRings.push({ ring, mat: ringMat, phase: r * 0.5 + ti * 0.25 });
      }
    });
  }

  _clearLevel() {
    while (this.stageGroup.children.length) this.stageGroup.remove(this.stageGroup.children[0]);
    this.items.forEach((it) => this.world.removeBody(it.body));
    this.items = [];
    this.staticBodies.forEach((b) => this.world.removeBody(b));
    this.staticBodies = [];
    this.staticBoxes = [];
    this.projectiles.forEach((p) => {
      this.scene.remove(p.mesh);
      this.world.removeBody(p.body);
    });
    this.projectiles = [];
    this.particles.forEach((pt) => this.scene.remove(pt.mesh));
    this.particles = [];
    this.outcome = null;
    this.fireCooldown = 0;
    this.lastShotTime = -1;
    this._firstTapDone = false;
    this._pendingEvents = [];
    this._supportCheckTimer = 0;
  }

  loadLevel(levelNum) {
    if (!this.ready) {
      this._pendingLevel = levelNum;
      return;
    }
    this._clearLevel();
    this._hideTrajectoryPreview();
    const cfg = getArcadeLevel(levelNum);
    this.levelCfg = cfg;
    const bonusBalls = this.loadout?.bonusBalls || 0;
    this.ballsLeft = cfg.balls + bonusBalls;
    this.totalBalls = this.ballsLeft;

    // Environment-matched grounded shadow tint
    const sMat = this.shadowFloor.material;
    if (cfg.env === 'lagoon' || cfg.env === 'waterfall') {
      sMat.opacity = 0.11;
      sMat.color.setHex(0x09476b);
    } else if (cfg.env === 'beach') {
      sMat.opacity = 0.26;
      sMat.color.setHex(0x70481e);
    } else if (cfg.env === 'alpine') {
      sMat.opacity = 0.18;
      sMat.color.setHex(0x52749e);
    } else {
      sMat.opacity = 0.22;
      sMat.color.setHex(0x526b8c);
    }

    // 1. Build STATIC tables & elevated shelves
    cfg.tables.forEach((t) => this.stageGroup.add(this._buildTableAndShelves(t)));
    this._buildRippleRings(cfg.tables);

    // 2. Build STATIC indestructible dark-bronze Egyptian anchor pillars (L4, Hard/Super Hard vaults!)
    (cfg.anchors || []).forEach((a) => {
      const m = this.assets.anchorPillar.clone(true);
      const bMat = this._getMat('ap_bronze', () => new THREE.MeshStandardMaterial({ color: 0x6b5838, metalness: 0.65, roughness: 0.34, envMapIntensity: 0.85 }));
      const gMat = this._getMat('ap_gold', () => new THREE.MeshStandardMaterial({ color: 0xf2c144, metalness: 0.86, roughness: 0.20, envMapIntensity: 1.05 }));
      const tMat = this._getMat('ap_teal', () => new THREE.MeshStandardMaterial({ color: 0x1cb2aa, roughness: 0.24, metalness: 0.14 }));
      m.traverse((o) => {
        if (o.isMesh) {
          const nm = (o.material && o.material.name) || '';
          o.material = nm.includes('Gold') ? gMat : nm.includes('Teal') ? tMat : bMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      m.position.set(a.x, a.y, a.z || 0);
      m.scale.set(a.w, a.h, a.d);
      this.stageGroup.add(m);

      const ab = new CANNON.Body({
        mass: 0,
        material: this.matDefault,
        shape: new CANNON.Box(new CANNON.Vec3(a.w / 2, a.h / 2, a.d / 2)),
        position: new CANNON.Vec3(a.x, a.y, a.z || 0),
      });
      this.world.addBody(ab);
      this.staticBodies.push(ab);
      this.staticBoxes.push({ x: a.x, yTop: a.y + a.h / 2, w: a.w, d: a.d });
    });

    // 3. Build ALL dynamic destructible pieces with engineered multi-HP physics!
    cfg.pieces.forEach((p, idx) => {
      const obj = this._createPieceMesh(p);
      obj.position.set(p.x, p.y, p.z);
      if (p.rotX) obj.rotation.x = p.rotX;
      if (p.rotZ) obj.rotation.z = p.rotZ;
      this.stageGroup.add(obj);

      const isGlass = p.kind === 'jamJar' || p.kind === 'jarTall' || p.kind === 'jarWide' || p.kind === 'jarRound';
      const isWood = p.kind === 'woodBox' || p.kind === 'woodBeam';
      const isCan = p.kind === 'can' || p.kind === 'coneCan';
      const isStone = p.kind === 'waveBlock';

      const physMat = isGlass ? this.matGlass : isWood || isStone ? this.matWood : isCan ? this.matCan : this.matBlock;
      const body = new CANNON.Body({
        mass: p.mass || (isGlass ? 1.2 : isWood ? 2.0 : isStone ? 2.3 : isCan ? 0.78 : 1.25),
        material: physMat,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        position: new CANNON.Vec3(p.x, p.y, p.z),
        linearDamping: isGlass ? 0.14 : isWood || isStone ? 0.16 : 0.11,
        angularDamping: isGlass ? 0.24 : isWood || isStone ? 0.28 : 0.20,
      });
      if (p.rotX) body.quaternion.setFromEuler(p.rotX, 0, p.rotZ || 0);
      else if (p.rotZ) body.quaternion.setFromEuler(0, 0, p.rotZ);
      body.sleep();

      const item = {
        idx,
        cfg: p,
        mesh: obj,
        body,
        hp: p.hp || 1,
        maxHp: p.hp || 1,
        cleared: false,
        shattered: false,
        _shatterQueued: false,
        hitCooldown: 0,
        hitFlash: 0,
        baseScale: obj.scale.clone(),
        groundTime: 0,
        splashed: false,
        fadeAlpha: 1.0,
        removed: false,
      };
      body.userData = { type: 'item', item };

      body.addEventListener('collide', (ev) => {
        if (item.shattered || item.cleared || item._shatterQueued) return;
        const relSpeed = Math.abs(ev.contact.getImpactVelocityAlongNormal());
        const other = ev.body.userData;
        const isBall = Boolean(other && other.type === 'ball');

        if (isGlass) {
          // Crisp shattering on cannonball hit or hard drop; gentle clink when rocking!
          const threshold = isBall ? 4.4 : 6.8;
          if (relSpeed >= threshold) {
            item._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'glass' });
          } else if (relSpeed >= 1.3 && this.callbacks.onSound) {
            this.callbacks.onSound('glassHit', Math.min(1, relSpeed / 6));
          }
          return;
        }

        if (isBall && relSpeed >= 5.0 && item.hitCooldown <= 0) {
          const powerMult = this.loadout?.powerMult || 1.0;
          const breakThreshold = Math.max(7.2, 11.5 / Math.sqrt(powerMult));
          const hpDamage = powerMult >= 1.45 && relSpeed >= 10.2 ? 2 : 1;
          if (item.maxHp >= 2 && item.hp > hpDamage) {
            item.hp = Math.max(1, item.hp - hpDamage);
            item.hitCooldown = 0.20;
            this._pendingEvents.push({ type: 'chip', item, relSpeed, mode: isWood ? 'wood' : isStone ? 'stone' : 'block' });
          } else if ((isWood || isStone) && relSpeed >= breakThreshold) {
            item._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item, relSpeed, mode: isWood ? 'wood' : 'stone' });
          } else if (!isWood && !isStone && item.maxHp >= 2) {
            item._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'block' });
          }
        } else if (relSpeed >= 2.0 && this.callbacks.onSound) {
          this.callbacks.onSound(isWood ? 'wood' : isCan ? 'can' : 'block', Math.min(1, relSpeed / 10));
        }
      });

      this.world.addBody(body);
      this.items.push(item);
    });

    this.aimTargetYaw = 0;
    this.aimTargetPitch = 0.22;
    if (this.cannonYaw) this.cannonYaw.rotation.y = 0;
    if (this.cannonPitch) this.cannonPitch.rotation.x = -0.22;
    this._emitHud();
  }

  _createPieceMesh(p) {
    const colHex = COLOR_HEX[p.color] || COLOR_HEX.blue;
    const darkHex = COLOR_DARK[p.color] || COLOR_DARK.blue;

    if (p.kind === 'can') {
      const m = this.assets.can.clone(true);
      const canMat = this._getMat('can_wavy', () => new THREE.MeshStandardMaterial({ map: this.wavyCanTex, roughness: 0.22, metalness: 0.16, envMapIntensity: 0.56 }));
      const rimMat = this._getMat('can_rim', () => new THREE.MeshStandardMaterial({ color: 0x166de8, roughness: 0.22, metalness: 0.28, envMapIntensity: 0.56 }));
      m.traverse((o) => {
        if (o.isMesh) {
          o.material = (o.material.name || '').includes('Rim') ? rimMat : canMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      m.scale.set(p.w / 0.72, (p.rotX ? p.d : p.h) / 1.0, p.d / 0.72);
      return m;
    }

    if (p.kind === 'coneCan') {
      const g = new THREE.Group();
      const m = this.assets.coneCan.clone(true);
      const canMat = this._getMat('can_wavy', () => new THREE.MeshStandardMaterial({ map: this.wavyCanTex, roughness: 0.22, metalness: 0.16, envMapIntensity: 0.56 }));
      m.traverse((o) => {
        if (o.isMesh) {
          o.material = canMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      m.scale.set(p.w / 0.72, p.h / 1.18, p.d / 0.72);
      m.position.y = -0.09 * (p.h / 1.18);
      g.add(m);
      return g;
    }

    // B1 Approved Color Crown Box (silky glossy enamel + thin white trim + 4 brass corner studs + sculpted gold crown!)
    if (p.kind === 'colorBox') {
      const m = this.assets.colorBox.clone(true);
      const outerMat = this._getMat(`b1_o_${p.color}`, () => new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.16, metalness: 0.06, envMapIntensity: 0.72 }));
      const innerMat = this._getMat(`b1_i_${p.color}`, () => new THREE.MeshStandardMaterial({ color: darkHex, roughness: 0.24, metalness: 0.04, envMapIntensity: 0.36 }));
      const trimMat = this._getMat('b1_trim', () => new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.22, metalness: 0.06, envMapIntensity: 0.45 }));
      const isYellow = p.color === 'yellow';
      const crownMat = this._getMat(`b1_cr_${p.color}`, () => new THREE.MeshStandardMaterial({ color: isYellow ? 0xa85806 : 0xffcf40, metalness: isYellow ? 0.65 : 0.86, roughness: 0.18, envMapIntensity: 1.05 }));
      const studMat = this._getMat('b1_stud', () => new THREE.MeshStandardMaterial({ color: 0xf2be42, metalness: 0.88, roughness: 0.20, envMapIntensity: 1.0 }));
      m.traverse((o) => {
        if (o.isMesh) {
          const nm = (o.material && o.material.name) || '';
          if (nm.includes('Crown')) o.material = crownMat;
          else if (nm.includes('Stud')) o.material = studMat;
          else if (nm.includes('Trim')) o.material = trimMat;
          else if (nm.includes('Inlay')) o.material = innerMat;
          else o.material = outerMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      m.scale.set(p.w, p.h, p.d);
      return m;
    }

    // L3 Approved Blue Carved Wave Stone Block!
    if (p.kind === 'waveBlock') {
      const m = this.assets.waveBlock.clone(true);
      const wMat = this._getMat('wave_stone', () => new THREE.MeshStandardMaterial({ map: this.texWave, bumpMap: this.texWaveBump, bumpScale: 0.038, roughness: 0.26, metalness: 0.06, envMapIntensity: 0.56 }));
      m.traverse((o) => {
        if (o.isMesh) { o.material = wMat; o.castShadow = true; o.receiveShadow = true; }
      });
      m.scale.set(p.w, p.h, p.d);
      return m;
    }

    // W1 Honey-Oak X-Brace OR W3 Golden-Maple Dovetail Wooden Crate!
    if (p.kind === 'woodBox') {
      const isW3 = p.variant === 'w3';
      const m = (isW3 ? this.assets.woodBoxW3 : this.assets.woodBoxW1).clone(true);
      const frameMat = this._getMat(isW3 ? 'wm_frame' : 'wo_frame', () =>
        new THREE.MeshStandardMaterial({
          map: isW3 ? this.texMaple : this.texOak,
          bumpMap: isW3 ? this.texMapleBump : this.texOakBump,
          bumpScale: isW3 ? 0.028 : 0.032,
          color: 0xf4d2aa,
          roughness: 0.40,
          metalness: 0.02,
          envMapIntensity: 0.36,
        })
      );
      const panelMat = this._getMat(isW3 ? 'wm_panel' : 'wo_panel', () =>
        new THREE.MeshStandardMaterial({
          map: isW3 ? this.texMaple : this.texOak,
          bumpMap: isW3 ? this.texMapleBump : this.texOakBump,
          bumpScale: 0.042,
          color: isW3 ? 0xeab980 : 0xdc9956,
          roughness: 0.46,
          metalness: 0.02,
          envMapIntensity: 0.28,
        })
      );
      const brassMat = this._getMat('w_brass', () => new THREE.MeshStandardMaterial({ color: 0xe6be5c, metalness: 0.85, roughness: 0.22, envMapIntensity: 1.05 }));
      const bronzeMat = this._getMat('w_bronze', () => new THREE.MeshStandardMaterial({ color: 0x624634, metalness: 0.72, roughness: 0.34, envMapIntensity: 0.82 }));
      m.traverse((o) => {
        if (o.isMesh) {
          const nm = (o.material && o.material.name) || '';
          if (nm.includes('Bronze')) o.material = bronzeMat;
          else if (nm.includes('Brass') || nm.includes('Rivet')) o.material = brassMat;
          else if (nm.includes('Frame')) o.material = frameMat;
          else o.material = panelMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      m.scale.set(p.w, p.h, p.d);
      return m;
    }

    // Matching W1/W3 Timber Beams with UN-STRETCHED metal end-bands + rivets!
    if (p.kind === 'woodBeam') {
      const g = new THREE.Group();
      const isW3 = p.variant === 'w3';
      const core = this.assets.beamWood.clone(true);
      const beamMat = this._getMat(isW3 ? 'wb_maple' : 'wb_oak', () =>
        new THREE.MeshStandardMaterial({
          map: isW3 ? this.texMaple : this.texOak,
          bumpMap: isW3 ? this.texMapleBump : this.texOakBump,
          bumpScale: 0.026,
          color: 0xf0c99d,
          roughness: 0.40,
          metalness: 0.02,
          envMapIntensity: 0.35,
        })
      );
      core.traverse((o) => {
        if (o.isMesh) { o.material = beamMat; o.castShadow = true; o.receiveShadow = true; }
      });
      core.scale.set(p.w / 3.0, p.h, p.d);
      g.add(core);

      const bandMat = isW3
        ? this._getMat('w_bronze', () => new THREE.MeshStandardMaterial({ color: 0x624634, metalness: 0.72, roughness: 0.34, envMapIntensity: 0.82 }))
        : this._getMat('w_brass', () => new THREE.MeshStandardMaterial({ color: 0xe6be5c, metalness: 0.85, roughness: 0.22, envMapIntensity: 1.05 }));
      const rivetMat = this._getMat('w_brass', () => new THREE.MeshStandardMaterial({ color: 0xe6be5c, metalness: 0.85, roughness: 0.22, envMapIntensity: 1.05 }));

      // Crisp un-stretched left/right metal bands + front domed rivets
      const bandW = 0.13;
      const offX = Math.max(0.18, p.w * 0.5 - bandW * 0.95);
      [-offX, offX].forEach((bx) => {
        const band = new THREE.Mesh(new THREE.BoxGeometry(bandW, p.h + 0.024, p.d + 0.024), bandMat);
        band.position.x = bx;
        band.castShadow = true;
        g.add(band);
        const rv = new THREE.Mesh(this.rivetGeo, rivetMat);
        rv.position.set(bx, 0, p.d * 0.5 + 0.015);
        g.add(rv);
      });
      return g;
    }

    if (p.kind === 'colorBeam') {
      const m = this.assets.beamColor.clone(true);
      const outerMat = this._getMat(`b1_o_${p.color}`, () => new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.16, metalness: 0.06, envMapIntensity: 0.72 }));
      const innerMat = this._getMat(`b1_i_${p.color}`, () => new THREE.MeshStandardMaterial({ color: darkHex, roughness: 0.24, metalness: 0.04, envMapIntensity: 0.36 }));
      m.traverse((o) => {
        if (o.isMesh) {
          o.material = (o.material.name || '').includes('Inner') ? innerMat : outerMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      m.scale.set(p.w / 3.0, p.h, p.d);
      return m;
    }

    // J1 FULL 4-JAR CANDY GLASS FAMILY: vivid jewel-saturated opaque core + ultra-clear specular glass shell + diagonal striped lid!
    const assetKey = p.kind === 'jarTall' ? 'jarTall' : p.kind === 'jarWide' ? 'jarWide' : p.kind === 'jarRound' ? 'jarRound' : 'jamJar';
    const nativeDims = {
      jamJar:   { w: 0.84, h: 1.00 },
      jarTall:  { w: 0.72, h: 1.96 },
      jarWide:  { w: 1.24, h: 0.96 },
      jarRound: { w: 1.04, h: 1.00 },
    }[assetKey];

    const jarHex = JAR_CORE_HEX[p.color] || colHex;
    const m = this.assets[assetKey].clone(true);
    if (!this.jarCoreTexCache.has(jarHex)) this.jarCoreTexCache.set(jarHex, makeJarCoreTex(jarHex));
    if (!this.jarLidTexCache.has(jarHex)) {
      const t = makeDiagonalStripeLidTex(jarHex);
      t.anisotropy = this.maxAniso;
      this.jarLidTexCache.set(jarHex, t);
    }
    if (!this.jarTopTexCache.has(jarHex)) {
      const t = makePinwheelTopTex(jarHex);
      t.anisotropy = this.maxAniso;
      this.jarTopTexCache.set(jarHex, t);
    }

    const coreMat = this._getMat(`j1_core_${p.color}`, () =>
      new THREE.MeshStandardMaterial({ map: this.jarCoreTexCache.get(jarHex), roughness: 0.16, metalness: 0.04, envMapIntensity: 0.28 })
    );
    const glassMat = this._getMat('j1_glass', () =>
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.02,
        metalness: 0.24,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
        envMapIntensity: 1.75,
      })
    );
    const lidSideMat = this._getMat(`j1_ls_${p.color}`, () =>
      new THREE.MeshStandardMaterial({ map: this.jarLidTexCache.get(jarHex), roughness: 0.20, metalness: 0.10, envMapIntensity: 0.52 })
    );
    const lidTopMat = this._getMat(`j1_lt_${p.color}`, () =>
      new THREE.MeshStandardMaterial({ map: this.jarTopTexCache.get(jarHex), roughness: 0.20, metalness: 0.10, envMapIntensity: 0.52 })
    );

    m.traverse((o) => {
      if (o.isMesh) {
        const nm = (o.material && o.material.name) || '';
        if (nm.includes('LidTop')) { o.material = lidTopMat; o.castShadow = true; }
        else if (nm.includes('LidSide')) { o.material = lidSideMat; o.castShadow = true; }
        else if (nm.includes('Glass')) { o.material = glassMat; o.renderOrder = 2; }
        else { o.material = coreMat; o.castShadow = true; o.receiveShadow = true; }
      }
    });
    m.scale.set(p.w / nativeDims.w, p.h / nativeDims.h, p.d / nativeDims.w);
    return m;
  }

  _spawnChips(worldPos, mode, count = 8, colorHex = 0xd98a36) {
    const isGlass = mode === 'glass';
    const geo = isGlass ? this.shardGeo : this.woodChipGeo;
    const mat = isGlass
      ? this._getMat(`shd_${colorHex}`, () => new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.06, metalness: 0.16, transparent: true, opacity: 0.92, envMapIntensity: 1.25 }))
      : mode === 'stone'
        ? this._getMat('chip_stone', () => new THREE.MeshStandardMaterial({ color: 0x4ca6e6, roughness: 0.35, metalness: 0.05 }))
        : this._getMat('chip_wood', () => new THREE.MeshStandardMaterial({ color: 0xd9822b, roughness: 0.48, metalness: 0.02 }));
    const whiteMat = this._getMat('shd_white', () => new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.92 }));
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, isGlass && i % 4 === 0 ? whiteMat : mat);
      const sc = 0.55 + Math.random() * 0.9;
      m.scale.set(sc * (isGlass ? 0.65 : 1.1), sc * (isGlass ? 1.4 : 0.75), sc * 0.55);
      m.position.copy(worldPos).add(new THREE.Vector3((Math.random() - 0.5) * 0.38, (Math.random() - 0.5) * 0.38, (Math.random() - 0.5) * 0.28));
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 6.8, 1.5 + Math.random() * 4.8, (Math.random() - 0.5) * 4.6),
        rotVel: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14),
        life: 0.55 + Math.random() * 0.32,
        age: 0,
        gravity: -17,
      });
    }
  }

  _processEvent(ev) {
    const { type, item, relSpeed, mode } = ev;
    if (item.removed || item.cleared) return;
    const pos = item.body.position;
    const wp = new THREE.Vector3(pos.x, pos.y, pos.z);
    const colHex = COLOR_HEX[item.cfg.color] || 0x8642d9;

    if (type === 'chip') {
      item.hitFlash = 0.16;
      this._spawnChips(wp, mode, 6, colHex);
      if (this.callbacks.onSound) this.callbacks.onSound(mode === 'wood' ? 'wood' : 'block', Math.min(1, relSpeed / 10));
      return;
    }

    // Full break / shatter!
    item.shattered = true;
    item.cleared = true;
    item.removed = true;
    this.stageGroup.remove(item.mesh);
    this.world.removeBody(item.body);
    this._wakeNearby(wp, 1.55);
    this._wakeUnsupportedBodies();
    this._spawnChips(wp, mode, mode === 'glass' ? 18 : 12, colHex);
    if (this.callbacks.onSound) {
      this.callbacks.onSound(mode === 'glass' ? 'glass' : mode === 'wood' ? 'wood' : 'block', Math.min(1, relSpeed / 11));
    }
    if (mode === 'glass' && this.callbacks.onHaptic) {
      this.callbacks.onHaptic('glass');
    }
  }

  _spawnWaterSplash(worldPos) {
    const mat = this._getMat('splash_foam', () => new THREE.MeshBasicMaterial({ color: 0xe6ffff, transparent: true, opacity: 0.9 }));
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this.dropGeo, mat);
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 1.6 + Math.random() * 2.2;
      m.position.set(worldPos.x, WATER_Y + 0.08, worldPos.z);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 2.8 + Math.random() * 2.4, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0.45 + Math.random() * 0.2,
        age: 0,
        gravity: -14,
      });
    }
    if (this.callbacks.onSound) this.callbacks.onSound('splash', 0.8);
  }

  _wakeNearby(pos, radius = 1.65) {
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.removed) continue;
      const bp = it.body.position;
      const dx = Math.abs(bp.x - pos.x);
      const dz = Math.abs(bp.z - pos.z);
      const dy = bp.y - pos.y;
      if (Math.hypot(dx, dy, dz) <= radius || (dx < 1.35 && dz < 1.35 && dy > -0.25)) {
        it.body.wakeUp();
      }
    }
  }

  _wakeUnsupportedBodies() {
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.removed || it.cleared || it.body.sleepState !== CANNON.Body.SLEEPING) continue;
      const bp = it.body.position;
      const myBot = bp.y - it.cfg.h * 0.5;
      const myHalfW = it.cfg.w * 0.5;
      const myHalfD = it.cfg.d * 0.5;
      let supported = false;
      // Check ALL static support surfaces (tables, upper shelves, STATIC anchor pillars!)
      for (let ti = 0; ti < this.staticBoxes.length; ti++) {
        const s = this.staticBoxes[ti];
        if (Math.abs(bp.x - s.x) <= s.w * 0.5 + myHalfW * 0.6 && Math.abs(bp.z) <= s.d * 0.5 + myHalfD * 0.6) {
          if (Math.abs(myBot - s.yTop) <= 0.16) { supported = true; break; }
        }
      }
      if (supported) continue;
      for (let j = 0; j < this.items.length; j++) {
        if (i === j) continue;
        const o = this.items[j];
        if (o.removed || o.cleared) continue;
        const op = o.body.position;
        if (op.y >= bp.y) continue;
        const oTop = op.y + o.cfg.h * 0.5;
        if (Math.abs(myBot - oTop) <= 0.16 && Math.abs(bp.x - op.x) <= myHalfW + o.cfg.w * 0.5 + 0.06 && Math.abs(bp.z - op.z) <= myHalfD + o.cfg.d * 0.5 + 0.06) {
          supported = true;
          break;
        }
      }
      if (!supported) it.body.wakeUp();
    }
  }

  _computeMuzzlePos(yaw, pitch) {
    const pivot = new THREE.Vector3(CANNON_POS.x, CANNON_POS.y + PITCH_LOCAL_Y * CANNON_SCALE, CANNON_POS.z);
    const len = MUZZLE_LOCAL_LEN * CANNON_SCALE;
    return pivot.add(new THREE.Vector3(-len * Math.cos(pitch) * Math.sin(yaw), len * Math.sin(pitch), -len * Math.cos(pitch) * Math.cos(yaw)));
  }

  _getActiveLaunchSpeed(boosterType = null) {
    const base = this.loadout?.speed || BALL_SPEED;
    if (boosterType === 'star') return Math.min(34.5, base * 1.24);
    if (boosterType === 'mega') return Math.max(21.5, base * 0.94);
    return base;
  }

  _solveClientAim(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const pickMeshes = this.items.filter((it) => !it.removed).map((it) => it.mesh);
    const target = new THREE.Vector3(0, 1.2, 0);
    const hits = this.raycaster.intersectObjects(pickMeshes, true);
    if (hits.length > 0) target.copy(hits[0].point);
    else if (!this.raycaster.ray.intersectPlane(this.targetPlane, target)) return null;
    target.x = THREE.MathUtils.clamp(target.x, -4.4, 4.4);
    target.y = THREE.MathUtils.clamp(target.y, -0.4, 6.2);
    target.z = THREE.MathUtils.clamp(target.z, -1.6, 1.2);
    const launchSpeed = this._getActiveLaunchSpeed(this.armedBooster);
    let sol = solveVelocity(CANNON_POS, target, launchSpeed, GRAVITY);
    const muzzle = this._computeMuzzlePos(sol.yaw, sol.pitch);
    sol = solveVelocity(muzzle, target, launchSpeed, GRAVITY);
    return { target, muzzle, sol };
  }

  aimAtClientPoint(clientX, clientY, showPreview = this._pointerDown) {
    if (!this.ready || this.paused || this.outcome) return false;
    const res = this._solveClientAim(clientX, clientY);
    if (!res) return false;
    this.aimTargetYaw = res.sol.yaw;
    this.aimTargetPitch = res.sol.pitch;
    if (showPreview) {
      this._updateTrajectoryPreview(res.muzzle, res.sol, res.target);
    }
    return true;
  }

  showAimPreviewAtClient(clientX, clientY) {
    return this.aimAtClientPoint(clientX, clientY, true);
  }

  applyLoadout(opts = {}) {
    const resolved = opts.loadout || opts.ballSpec || opts.cannonSpec
      ? resolveArcadeBallLoadout(opts)
      : {
          ...this.loadout,
          ...(opts.ballId ? { ballId: opts.ballId } : {}),
          ...(opts.ballHex !== undefined ? { bodyHex: opts.ballHex } : {}),
          ...(opts.ballAccentHex !== undefined ? { accentHex: opts.ballAccentHex } : {}),
          ...(opts.cannonBodyHex !== undefined ? { cannonBodyHex: opts.cannonBodyHex } : {}),
          ...(opts.cannonCollarHex !== undefined ? { cannonCollarHex: opts.cannonCollarHex } : {}),
          ...(opts.cannonAccentHex !== undefined ? { cannonAccentHex: opts.cannonAccentHex } : {}),
        };
    this.loadout = resolved;

    if (!this.cannonMatRed && !this.cannonMatBlue) {
      this._pendingLoadout = opts;
    }
    if (resolved.cannonBodyHex !== undefined && this.cannonMatRed) this.cannonMatRed.color.setHex(resolved.cannonBodyHex);
    if (resolved.cannonCollarHex !== undefined && this.cannonMatBlue) this.cannonMatBlue.color.setHex(resolved.cannonCollarHex);
    if (resolved.cannonAccentHex !== undefined && this.cannonMatGold) this.cannonMatGold.color.setHex(resolved.cannonAccentHex);

    const ballId = resolved.ballId || 'royal_blue';
    this.activeBallId = ballId;
    if (ballId === 'royal_blue') {
      this.ballMat.map = this.royalBallTex;
      this.ballMat.color.setHex(0xffffff);
      this.ballMat.emissive.setHex(0x000000);
      this.ballMat.metalness = 0.18;
      this.ballMat.roughness = 0.18;
    } else {
      this.ballMat.map = null;
      this.ballMat.color.setHex(resolved.bodyHex ?? 0xffa812);
      const emissiveHex =
        ballId === 'fireball' ? 0x6b1400
          : ballId === 'horus_amethyst' ? 0x3b0870
            : ballId === 'ice_ball' ? 0x064863
              : ballId === 'rainbow_ball' ? 0x4f0a44
                : 0x000000;
      this.ballMat.emissive.setHex(emissiveHex);
      this.ballMat.metalness = ballId === 'solar_gold' ? 0.88 : ballId === 'emerald_ball' ? 0.56 : 0.44;
      this.ballMat.roughness = ballId === 'ice_ball' ? 0.10 : 0.16;
    }
    this.ballMat.needsUpdate = true;
  }

  armBooster(type) {
    this.armedBooster = this.armedBooster === type ? null : type;
    if (this.callbacks.onBoosterState) this.callbacks.onBoosterState(this.armedBooster);
    return this.armedBooster;
  }

  addBonusBalls(n = 5) {
    this.ballsLeft += n;
    this.outcome = null;
    this.paused = false;
    this.lastShotTime = this.elapsed;
    this._emitHud();
  }

  _triggerBallPulse(worldPos, radius, impulse, colorHex = 0xffd238) {
    if (radius <= 0.05 || impulse <= 0.1) return;
    const wp = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z);
    const matSpark = this._getMat(`pulse_${colorHex}`, () => new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 }));
    const count = Math.min(10, Math.max(4, 130 - this.particles.length));
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.dropGeo, matSpark);
      m.scale.setScalar(0.62 + Math.random() * 0.65);
      m.position.copy(wp);
      this.scene.add(m);
      const a = (i / Math.max(1, count)) * Math.PI * 2;
      const spd = 2.6 + Math.random() * 3.8;
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 1.4 + Math.random() * 3.2, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0.34 + Math.random() * 0.16,
        age: 0,
        gravity: -10,
      });
    }
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.removed || it.cleared) continue;
      const bp = it.body.position;
      const dx = bp.x - wp.x;
      const dy = bp.y - wp.y;
      const dz = bp.z - wp.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > 0.01 && dist <= radius) {
        it.body.wakeUp();
        const falloff = Math.max(0.25, 1 - dist / radius);
        const inv = 1 / dist;
        it.body.applyImpulse(new CANNON.Vec3(dx * inv * impulse * falloff, (dy * inv + 0.35) * impulse * 0.72 * falloff, dz * inv * impulse * 0.65 * falloff));
      }
    }
    this._wakeNearby(wp, radius + 0.6);
  }

  _triggerExplosion(worldPos, radius = 2.75) {
    const wp = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z);
    // Fiery blast burst particles
    const matFire = this._getMat('exp_fire', () => new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.95 }));
    const matCore = this._getMat('exp_core', () => new THREE.MeshBasicMaterial({ color: 0xfff5a8, transparent: true, opacity: 0.95 }));
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(this.dropGeo, i % 3 === 0 ? matCore : matFire);
      const sc = 0.9 + Math.random() * 1.4;
      m.scale.setScalar(sc);
      m.position.copy(wp);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 11, 2.5 + Math.random() * 7.5, (Math.random() - 0.5) * 7),
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0.45 + Math.random() * 0.25,
        age: 0,
        gravity: -9,
      });
    }
    // Apply radial damage & physics impulse to every dynamic piece inside blast radius
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.removed || it.cleared) continue;
      const bp = it.body.position;
      const dx = bp.x - wp.x;
      const dy = bp.y - wp.y;
      const dz = bp.z - wp.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= radius) {
        it.body.wakeUp();
        const isGlass = it.cfg.kind === 'jamJar' || it.cfg.kind === 'jarTall' || it.cfg.kind === 'jarWide' || it.cfg.kind === 'jarRound';
        const falloff = Math.max(0.25, 1 - dist / radius);
        if (isGlass || dist < radius * 0.68 || it.hp <= 2) {
          it._shatterQueued = true;
          this._pendingEvents.push({ type: 'break', item: it, relSpeed: 12, mode: isGlass ? 'glass' : it.cfg.kind === 'woodBox' || it.cfg.kind === 'woodBeam' ? 'wood' : 'block' });
        } else {
          it.hp = Math.max(1, it.hp - 2);
          it.hitFlash = 0.16;
          const inv = dist > 0.01 ? 1 / dist : 1;
          it.body.applyImpulse(new CANNON.Vec3(dx * inv * 14 * falloff, (dy * inv + 0.6) * 12 * falloff, dz * inv * 10 * falloff));
        }
      }
    }
    this._wakeNearby(wp, radius + 1.2);
    this._wakeUnsupportedBodies();
    if (this.callbacks.onSound) this.callbacks.onSound('shoot', 1.0);
    if (this.callbacks.onHaptic) this.callbacks.onHaptic('blast');
  }

  _spawnProjectile(muzzle, vel, boosterType = null, yaw = 0) {
    const isMega = boosterType === 'mega';
    const isRocket = boosterType === 'rocket';
    const isStar = boosterType === 'star';
    const lo = this.loadout || resolveArcadeBallLoadout();
    const geo = isMega ? this.megaBallGeo : isRocket ? this.rocketBallGeo : isStar ? this.starBallGeo : this.ballGeo;
    const mat = isMega ? this.megaBallMat : isRocket ? this.rocketBallMat : isStar ? this.starBallMat : this.ballMat;
    const radius = isMega ? 0.36 : isRocket ? 0.24 : isStar ? 0.22 : lo.radius;
    const mass = isMega ? 8.6 * Math.min(1.25, lo.powerMult) : isRocket ? 2.6 : isStar ? 4.2 * Math.min(1.25, lo.powerMult) : lo.mass;

    const mesh = new THREE.Mesh(geo, mat);
    if (!isMega && !isRocket && !isStar) {
      mesh.scale.setScalar(radius / 0.195);
    }
    mesh.position.copy(muzzle);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const physMat = !boosterType && lo.specialEffect === 'ricochet' ? this.matRicochetBall : this.matBall;
    const body = new CANNON.Body({
      mass,
      material: physMat,
      shape: new CANNON.Sphere(radius),
      position: new CANNON.Vec3(muzzle.x, muzzle.y, muzzle.z),
      linearDamping: 0.01,
      angularDamping: 0.05,
    });
    body.velocity.set(vel.x, vel.y, vel.z);
    body.angularVelocity.set(-14, -yaw * 6, 0);
    body.userData = { type: 'ball', booster: boosterType, ballId: lo.ballId };
    let exploded = false;
    let pulseUsed = false;
    body.addEventListener('collide', (ev) => {
      const ud = ev.body.userData;
      if (isRocket && !exploded) {
        exploded = true;
        this._triggerExplosion(body.position, 1.85);
        body.userData._expire = true;
        return;
      }
      if (ud && ud.type === 'item' && ud.item && !ud.item.removed) {
        this._wakeNearby(body.position, isMega || isStar ? 2.2 : 1.55);
        if (!boosterType && !pulseUsed && lo.impactRadius > 0 && lo.impactImpulse > 0) {
          pulseUsed = true;
          this._triggerBallPulse(body.position, lo.impactRadius, lo.impactImpulse, lo.trailHex);
        }
        if ((isMega || isStar) && !ud.item._shatterQueued) {
          if (ud.item.hp <= 2 || isMega) {
            ud.item._shatterQueued = true;
            const kind = ud.item.cfg.kind;
            const isG = kind === 'jamJar' || kind === 'jarTall' || kind === 'jarWide' || kind === 'jarRound';
            this._pendingEvents.push({ type: 'break', item: ud.item, relSpeed: 12, mode: isG ? 'glass' : kind === 'woodBox' || kind === 'woodBeam' ? 'wood' : 'block' });
          } else {
            ud.item.hp = Math.max(1, ud.item.hp - 1);
            ud.item.hitFlash = 0.16;
          }
        }
      }
    });
    this.world.addBody(body);
    const trailHex = isRocket ? 0xff5a1f : isMega ? 0xffd238 : isStar ? 0x4bf0ff : (lo.trailHex || 0x3da8ff);
    this.projectiles.push({ mesh, body, age: 0, groundTime: 0, splashed: false, trailAcc: 0, trailHex });
  }

  fireAtClientPoint(clientX, clientY) {
    this._hideTrajectoryPreview();
    const booster = this.armedBooster;
    if (!this.ready || this.paused || this.outcome || this.fireCooldown > 0) return false;
    if (!booster && this.ballsLeft <= 0) return false;
    const res = this._solveClientAim(clientX, clientY);
    if (!res) return false;
    if (!this._firstTapDone) {
      this._firstTapDone = true;
      if (this.callbacks.onFirstTap) this.callbacks.onFirstTap();
    }
    const { muzzle, sol } = res;
    this.aimTargetYaw = sol.yaw;
    this.aimTargetPitch = sol.pitch;
    if (this.cannonYaw) this.cannonYaw.rotation.y = sol.yaw;
    if (this.cannonPitch) this.cannonPitch.rotation.x = -sol.pitch;

    this.recoil = booster === 'mega' ? 0.34 : 0.24;
    this.muzzleFlash.position.copy(muzzle);
    this.muzzleFlash.visible = true;
    this.muzzleFlashTimer = booster ? 0.12 : 0.085;

    if (booster === 'triple' || booster === 'infinity') {
      [-0.125, 0, 0.125].forEach((ang) => {
        const rv = sol.v.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
        this._spawnProjectile(muzzle, rv, null, sol.yaw + ang);
      });
    } else if (booster === 'star') {
      this._spawnProjectile(muzzle, sol.v, 'star', sol.yaw);
    } else {
      this._spawnProjectile(muzzle, sol.v, booster, sol.yaw);
    }

    if (booster) {
      this.armedBooster = null;
      if (this.callbacks.onBoosterConsumed) this.callbacks.onBoosterConsumed(booster);
      if (this.callbacks.onBoosterState) this.callbacks.onBoosterState(null);
    } else {
      this.ballsLeft -= 1;
    }
    this.fireCooldown = this.loadout?.fireIntervalSec || 0.18;
    this.lastShotTime = this.elapsed;
    if (this.callbacks.onSound) this.callbacks.onSound('shoot', booster ? 1.0 : 0.9);
    if (this.callbacks.onHaptic) this.callbacks.onHaptic(booster === 'mega' || booster === 'rocket' ? 'blast' : 'shoot');
    this._emitHud();
    return true;
  }

  _emitHud() {
    if (!this.levelCfg || !this.callbacks.onHudUpdate) return;
    const remaining = this.items.filter((it) => !it.cleared).length;
    this.callbacks.onHudUpdate({
      level: this.levelCfg.id,
      env: this.levelCfg.env,
      difficulty: this.levelCfg.difficulty,
      balls: this.ballsLeft,
      remaining,
      total: this.items.length,
    });
  }

  _bindEvents() {
    this._onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      this._pointerDown = true;
      if (this.canvas.setPointerCapture) {
        try { this.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      this.aimAtClientPoint(e.clientX, e.clientY, true);
    };
    this._onPointerMove = (e) => this.aimAtClientPoint(e.clientX, e.clientY, this._pointerDown);
    this._onPointerUp = (e) => {
      if (!this._pointerDown) return;
      this._pointerDown = false;
      this._hideTrajectoryPreview();
      this.fireAtClientPoint(e.clientX, e.clientY);
    };
    this._onPointerCancel = () => {
      this._pointerDown = false;
      this._hideTrajectoryPreview();
    };
    this._onResize = () => this.handleResize();
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointercancel', this._onPointerCancel);
    window.addEventListener('resize', this._onResize);
  }

  handleResize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    const narrowBoost = Math.max(0, 0.56 - this.camera.aspect) * 32;
    this.camera.fov = Math.min(58, 42 + narrowBoost);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setActive(active) {
    this.active = Boolean(active);
    if (!this.active) {
      this._pointerDown = false;
      this._hideTrajectoryPreview();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = 0;
      return;
    }
    if (!this.rafId) {
      this.prevTime = performance.now();
      this.rafId = requestAnimationFrame(this._loop);
    }
  }

  _loop = (now) => {
    if (this.active === false) {
      this.rafId = 0;
      return;
    }
    this.rafId = requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, Math.max(0, (now - this.prevTime) / 1000));
    this.prevTime = now;
    this.elapsed += dt;

    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    const aimLerp = 1 - Math.exp(-22 * dt);
    if (this.cannonYaw) this.cannonYaw.rotation.y += (this.aimTargetYaw - this.cannonYaw.rotation.y) * aimLerp;
    if (this.cannonPitch) this.cannonPitch.rotation.x += (-this.aimTargetPitch - this.cannonPitch.rotation.x) * aimLerp;

    if (this.recoil > 0) {
      const recRate = this.loadout?.recoilRecoveryRate || 16;
      this.recoil *= Math.exp(-recRate * dt);
      if (this.recoil < 0.002) this.recoil = 0;
      if (this.cannonBarrel) this.cannonBarrel.position.z = -this.recoil;
    }
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      this.muzzleFlash.visible = this.muzzleFlashTimer > 0;
      this.muzzleFlash.scale.setScalar(0.65 + (this.muzzleFlashTimer / 0.085) * 0.7);
    }

    this.rippleRings.forEach(({ ring, mat, phase }) => {
      const u = (this.elapsed * 0.42 + phase) % 1;
      ring.scale.set(0.9 + u * 2.6, 0.9 + u * 2.6, 1);
      mat.opacity = (1 - u) * 0.5;
    });

    if (!this.paused && this.levelCfg) {
      this._accumulator += dt;
      const fixedDt = 1 / 60;
      let steps = 0;
      while (this._accumulator >= fixedDt && steps < 3) {
        this.world.step(fixedDt);
        this._accumulator -= fixedDt;
        steps += 1;
      }

      const isWater = this.levelCfg.env === 'lagoon' || this.levelCfg.env === 'waterfall';
      let clearedDelta = false;
      if (this._pendingEvents.length > 0) {
        const batch = this._pendingEvents.splice(0, this._pendingEvents.length);
        for (let s = 0; s < batch.length; s++) {
          this._processEvent(batch[s]);
          if (batch[s].type === 'break') clearedDelta = true;
        }
      }

      this._supportCheckTimer += dt;
      if (this._supportCheckTimer >= 0.12) {
        this._supportCheckTimer = 0;
        this._wakeUnsupportedBodies();
      }

      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if (it.removed) continue;
        if (it.hitCooldown > 0) it.hitCooldown = Math.max(0, it.hitCooldown - dt);
        const bp = it.body.position;
        const bq = it.body.quaternion;
        it.mesh.position.set(bp.x, bp.y, bp.z);
        it.mesh.quaternion.set(bq.x, bq.y, bq.z, bq.w);

        // Tactile hit-punch animation for multi-HP oak/maple/stone blocks
        if (it.hitFlash > 0) {
          it.hitFlash = Math.max(0, it.hitFlash - dt);
          const punch = 1.0 - Math.sin((it.hitFlash / 0.16) * Math.PI) * 0.08;
          it.mesh.scale.copy(it.baseScale).multiplyScalar(punch);
        }

        const kind = it.cfg.kind;
        if ((kind === 'jamJar' || kind === 'jarTall' || kind === 'jarWide' || kind === 'jarRound') && !it.shattered && !it.cleared && !it._shatterQueued && it.body.sleepState !== CANNON.Body.SLEEPING) {
          const upY = 1 - 2 * (bq.x * bq.x + bq.z * bq.z);
          if (upY < 0.34) {
            it._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item: it, relSpeed: 7.0, mode: 'glass' });
          }
        }

        if (!it.cleared && (bp.y < CLEAR_Y || Math.abs(bp.x) > 7.5 || bp.y > 14)) {
          it.cleared = true;
          clearedDelta = true;
          this._wakeNearby(bp, 1.55);
        }
        if (isWater && !it.splashed && bp.y < WATER_Y + 0.12) {
          it.splashed = true;
          this._spawnWaterSplash(bp);
        }
        if (bp.y < GROUND_Y + 0.46 || (isWater && bp.y < WATER_Y - 0.18)) {
          it.groundTime += dt;
          if (it.groundTime > 0.55) {
            it.fadeAlpha = Math.max(0, 1 - (it.groundTime - 0.55) * 3.0);
            it.mesh.scale.multiplyScalar(0.92);
            if (it.fadeAlpha <= 0.05) {
              it.removed = true;
              it.cleared = true;
              this.stageGroup.remove(it.mesh);
              this.world.removeBody(it.body);
              clearedDelta = true;
            }
          }
        }
      }
      if (clearedDelta) {
        this._wakeUnsupportedBodies();
        this._emitHud();
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.age += dt;
        const bp = pr.body.position;
        pr.mesh.position.set(bp.x, bp.y, bp.z);
        pr.mesh.quaternion.set(pr.body.quaternion.x, pr.body.quaternion.y, pr.body.quaternion.z, pr.body.quaternion.w);
        if (pr.age < 1.6 && pr.groundTime === 0 && this.particles.length < 130) {
          pr.trailAcc = (pr.trailAcc || 0) + dt;
          if (pr.trailAcc >= 0.032) {
            pr.trailAcc = 0;
            const tHex = pr.trailHex || 0x3da8ff;
            const tMat = this._getMat(`trail_${tHex}`, () => new THREE.MeshBasicMaterial({ color: tHex, transparent: true, opacity: 0.78, depthWrite: false }));
            const tm = new THREE.Mesh(this.dropGeo, tMat);
            tm.scale.setScalar(0.55);
            tm.position.set(bp.x, bp.y, bp.z);
            this.scene.add(tm);
            this.particles.push({
              mesh: tm,
              vel: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.2, (Math.random() - 0.5) * 0.4),
              rotVel: new THREE.Vector3(0, 0, 0),
              life: 0.24,
              age: 0,
              gravity: -1.5,
            });
          }
        }
        if (isWater && !pr.splashed && bp.y < WATER_Y + 0.08) {
          pr.splashed = true;
          this._spawnWaterSplash(bp);
        }
        if (bp.y < GROUND_Y + 0.34) pr.groundTime += dt;
        if (pr.body.userData._expire || bp.y < GROUND_Y - 1.2 || pr.groundTime > 0.65 || pr.age > 5.0 || Math.abs(bp.x) > 12 || Math.abs(bp.z) > 14) {
          this.scene.remove(pr.mesh);
          this.world.removeBody(pr.body);
          this.projectiles.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.age += dt;
        pt.vel.y += pt.gravity * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.rotation.x += pt.rotVel.x * dt;
        pt.mesh.rotation.y += pt.rotVel.y * dt;
        pt.mesh.rotation.z += pt.rotVel.z * dt;
        pt.mesh.scale.setScalar(Math.max(0.01, 1 - pt.age / pt.life));
        if (pt.age >= pt.life) {
          this.scene.remove(pt.mesh);
          this.particles.splice(i, 1);
        }
      }

      if (!this.outcome) {
        const remaining = this.items.filter((it) => !it.cleared).length;
        const clearedCount = this.items.length - remaining;
        if (remaining === 0 && this.items.length > 0) {
          this.outcome = 'won';
          this._hideTrajectoryPreview();
          if (this.callbacks.onHaptic) this.callbacks.onHaptic('win');
          if (this.callbacks.onWin) {
            this.callbacks.onWin({
              ballsLeft: this.ballsLeft,
              totalBalls: this.totalBalls || this.levelCfg.balls || 20,
              level: this.levelCfg.id,
              piecesSmashed: clearedCount,
              isSuperHard: this.levelCfg.difficulty === 'super_hard',
            });
          }
        } else if (this.ballsLeft === 0 && !this.armedBooster && this.projectiles.length === 0 && this.elapsed - this.lastShotTime > 1.35) {
          const anyMoving = this.items.some((it) => !it.cleared && it.body.velocity.lengthSquared() > 0.25);
          if (!anyMoving) {
            this.outcome = 'lost';
            this._hideTrajectoryPreview();
            if (this.callbacks.onLose) {
              this.callbacks.onLose({ level: this.levelCfg.id, remaining, piecesSmashed: clearedCount });
            }
          }
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointercancel', this._onPointerCancel);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}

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
  ARCADE_FIXED_DT,
  ARCADE_BALL_SPEED,
  ARCADE_BALL_MASS,
  ARCADE_BASE_BALL_RADIUS,
  ArcadeTargetRegistry,
  classifyArcadePieceRole,
  solveArcadeVelocity,
  simulateDiscreteTrajectory,
  resolveArcadeBallLoadout,
  sweepSphereColliders,
  segmentIntersectsObb,
  resolveSweptCollisionImpulse,
} from './ArcadePhysics.js';

const GRAVITY = ARCADE_GRAVITY;
const FIXED_DT = ARCADE_FIXED_DT;
const BALL_SPEED = ARCADE_BALL_SPEED;
const BALL_MASS = ARCADE_BALL_MASS;
const BASE_BALL_RADIUS = ARCADE_BASE_BALL_RADIUS;
const GROUND_Y = -1.68;
const WATER_Y = -1.18;
const CLEAR_Y = -0.78;
const CANNON_POS = new THREE.Vector3(0, -1.52, 5.95);
const BASE_CAM_POS = new THREE.Vector3(0, 2.55, 12.7);
const BASE_CAM_LOOK = new THREE.Vector3(0, 1.15, 0);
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

function makeTntBarrelTex() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Rich crimson wood barrel staves
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#a61218');
  bg.addColorStop(0.5, '#d91f26');
  bg.addColorStop(1, '#8f0e14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle vertical wood stave seams
  for (let i = 0; i < 16; i++) {
    const sx = i * 64;
    ctx.fillStyle = 'rgba(42, 4, 6, 0.42)';
    ctx.fillRect(sx, 0, 4, 512);
    ctx.fillStyle = 'rgba(255, 160, 120, 0.14)';
    ctx.fillRect(sx + 4, 0, 3, 512);
  }

  // Center cream-gold Egyptian band with diagonal caution accents
  ctx.fillStyle = '#fff3cf';
  ctx.fillRect(0, 168, 1024, 176);
  ctx.fillStyle = '#f5b82e';
  ctx.fillRect(0, 154, 1024, 18);
  ctx.fillRect(0, 340, 1024, 18);

  // Bold stylized TNT emblems on front & back (u = 0.25 and u = 0.75)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [256, 768].forEach((cx) => {
    // Crimson diamond medallion behind letters
    ctx.save();
    ctx.translate(cx, 256);
    ctx.fillStyle = '#1e1010';
    ctx.beginPath();
    ctx.roundRect(-132, -62, 264, 124, 24);
    ctx.fill();
    ctx.strokeStyle = '#ffbf26';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.font = '900 84px Arial Black, sans-serif';
    ctx.fillStyle = '#ffdf4d';
    ctx.fillText('TNT', 0, 4);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeGoldRelicTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#ffe875');
  g.addColorStop(0.45, '#f2b824');
  g.addColorStop(1, '#c9860a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Royal lapis-blue recessed inner frame
  ctx.strokeStyle = '#1442a8';
  ctx.lineWidth = 28;
  ctx.strokeRect(42, 42, 428, 428);

  // Crisp gold inner bevel border
  ctx.strokeStyle = '#fff5b8';
  ctx.lineWidth = 10;
  ctx.strokeRect(66, 66, 380, 380);

  // Turquoise winged Egyptian sun-diamond emblem
  ctx.save();
  ctx.translate(256, 256);
  ctx.fillStyle = '#18d4cc';
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.lineTo(104, 0);
  ctx.lineTo(0, 104);
  ctx.lineTo(-104, 0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#fff4ad';
  ctx.stroke();
  ctx.fillStyle = '#a8fffb';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(52, 0);
  ctx.lineTo(0, 52);
  ctx.lineTo(-52, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function solveVelocity(origin, target, speed = BALL_SPEED, g = GRAVITY) {
  const sol = solveArcadeVelocity(origin, target, speed, g, FIXED_DT);
  return {
    v: new THREE.Vector3(sol.vx, sol.vy, sol.vz),
    vx: sol.vx,
    vy: sol.vy,
    vz: sol.vz,
    yaw: sol.yaw,
    pitch: sol.pitch,
    flightTime: sol.flightTime,
    steps: sol.steps,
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

    this.contactMatProps = new Map();
    const addPairMat = (matA, matB, props) => {
      this.world.addContactMaterial(new CANNON.ContactMaterial(matA, matB, props));
      this.contactMatProps.set(`${matA.name}|${matB.name}`, props);
      this.contactMatProps.set(`${matB.name}|${matA.name}`, props);
    };

    addPairMat(this.matDefault, this.matGlass, { friction: 0.50, restitution: 0.02 });
    addPairMat(this.matGlass, this.matGlass, { friction: 0.48, restitution: 0.02 });
    addPairMat(this.matBall, this.matGlass, { friction: 0.22, restitution: 0.03 });
    addPairMat(this.matDefault, this.matWood, { friction: 0.68, restitution: 0.06 });
    addPairMat(this.matWood, this.matWood, { friction: 0.70, restitution: 0.06 });
    addPairMat(this.matBall, this.matWood, { friction: 0.34, restitution: 0.16 });
    addPairMat(this.matDefault, this.matCan, { friction: 0.52, restitution: 0.12 });
    addPairMat(this.matCan, this.matCan, { friction: 0.54, restitution: 0.12 });
    addPairMat(this.matBall, this.matCan, { friction: 0.25, restitution: 0.24 });
    addPairMat(this.matDefault, this.matBlock, { friction: 0.60, restitution: 0.10 });
    addPairMat(this.matBlock, this.matBlock, { friction: 0.62, restitution: 0.08 });
    addPairMat(this.matBall, this.matBlock, { friction: 0.30, restitution: 0.20 });
    addPairMat(this.matWood, this.matBlock, { friction: 0.64, restitution: 0.08 });
    addPairMat(this.matBall, this.matDefault, { friction: 0.35, restitution: 0.36 });
    addPairMat(this.matRicochetBall, this.matWood, { friction: 0.16, restitution: 0.76 });
    addPairMat(this.matRicochetBall, this.matBlock, { friction: 0.16, restitution: 0.78 });
    addPairMat(this.matRicochetBall, this.matDefault, { friction: 0.18, restitution: 0.74 });
    addPairMat(this.matRicochetBall, this.matCan, { friction: 0.14, restitution: 0.74 });
    addPairMat(this.matRicochetBall, this.matGlass, { friction: 0.14, restitution: 0.45 });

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
    this.tntBarrelTex = makeTntBarrelTex();
    this.tntBarrelTex.anisotropy = this.maxAniso;
    this.goldRelicTex = makeGoldRelicTex();
    this.goldRelicTex.anisotropy = this.maxAniso;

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

    // Shared particle & sleek (~25% smaller) projectile geometries
    this.shardGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.woodChipGeo = new THREE.BoxGeometry(0.16, 0.05, 0.08);
    this.dropGeo = new THREE.SphereGeometry(0.075, 8, 6);
    this.rivetGeo = new THREE.SphereGeometry(0.028, 10, 8);
    this.ballGeo = new THREE.SphereGeometry(BASE_BALL_RADIUS, 24, 18);
    this.ballMat = new THREE.MeshStandardMaterial({
      map: this.royalBallTex,
      roughness: 0.18,
      metalness: 0.18,
      envMapIntensity: 0.9,
    });
    this.megaBallGeo = new THREE.SphereGeometry(0.265, 26, 20);
    this.megaBallMat = new THREE.MeshStandardMaterial({ color: 0xffc618, metalness: 0.88, roughness: 0.16, envMapIntensity: 1.3 });
    this.rocketBallGeo = new THREE.SphereGeometry(0.174, 22, 16);
    this.rocketBallMat = new THREE.MeshStandardMaterial({ color: 0xff3b1f, emissive: 0x6e1000, roughness: 0.24, metalness: 0.45 });
    this.starBallGeo = new THREE.SphereGeometry(0.162, 22, 16);
    this.starBallMat = new THREE.MeshStandardMaterial({ color: 0x3ef0ff, emissive: 0x0b5ea8, roughness: 0.14, metalness: 0.65 });
    this.cannonMatRed = null;
    this.cannonMatBlue = null;
    this.cannonMatGold = null;
    this._pendingLoadout = null;
    this.armedBooster = null;
    this.activeBallId = 'royal_blue';
    this.loadout = resolveArcadeBallLoadout();
    this.piecesClearedCount = 0;
    this.skillBonusCoins = 0;

    this.stageGroup = new THREE.Group();
    this.scene.add(this.stageGroup);
    this.items = [];
    this.staticBodies = [];
    this.staticBoxes = []; // Exact AABB top faces for _wakeUnsupportedBodies()
    this.staticColliders = []; // Exact AABB obstacles for collision-checked trajectory preview
    this.staticPickMeshes = []; // Raycastable tables, anchors, fulcrums & patrolling shields
    this.movingTables = []; // Kinematic oscillating islands / rafts
    this.movingShields = []; // Kinematic patrolling shield gates
    this.projectiles = [];
    this.particles = [];
    this.shockwaves = [];
    this._chainBlasts = [];
    this.raycaster = new THREE.Raycaster();
    this.targetPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this._tmpLocalVec = new THREE.Vector3();
    this._tmpInvQuat = new THREE.Quaternion();

    // Cannon rig
    this.cannonRoot = new THREE.Group();
    this.cannonRoot.position.copy(CANNON_POS);
    this.cannonRoot.scale.setScalar(CANNON_SCALE);
    this.scene.add(this.cannonRoot);
    this.cannonYaw = null;
    this.cannonPitch = null;
    this.cannonBarrel = null;
    this.recoil = 0;
    this.shakeIntensity = 0;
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
    this._simTime = 0;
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
    this._lastAimClient = null;
    this._lastTrajInfo = null;
    this.targetRegistry = null;
    this._physicsStepSeq = 0;
    this._stepImpactDedup = new Set();
    this._projectileSeq = 0;
    this._runToken = '';
    this._staticColliderSeq = 0;

    this._bindEvents();
    this.handleResize();
    this._loadAllGLBs();
    this._loop(performance.now());
  }

  _initTrajectoryPreview() {
    this.trajGroup = new THREE.Group();
    this.trajGroup.visible = false;
    this.trajDotGeo = new THREE.SphereGeometry(0.056, 12, 10);
    this.trajDotMat = new THREE.MeshBasicMaterial({
      color: 0xffe875,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    this.trajDots = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(this.trajDotGeo, this.trajDotMat);
      m.visible = false;
      m.renderOrder = 6;
      this.trajGroup.add(m);
      this.trajDots.push(m);
    }
    this.trajRing = new THREE.Mesh(
      new THREE.RingGeometry(0.145, 0.21, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffe04a,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.trajRing.visible = false;
    this.trajRing.renderOrder = 7;
    this.trajGroup.add(this.trajRing);

    this.trajCenterDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.052, 18),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.trajCenterDot.visible = false;
    this.trajCenterDot.renderOrder = 8;
    this.trajGroup.add(this.trajCenterDot);

    this.scene.add(this.trajGroup);
  }

  _hideTrajectoryPreview() {
    if (this.trajGroup) this.trajGroup.visible = false;
  }

  _getActiveBallRadius(boosterType = this.armedBooster) {
    if (boosterType === 'mega') return 0.265;
    if (boosterType === 'rocket') return 0.174;
    if (boosterType === 'star') return 0.162;
    return this.loadout?.radius || BASE_BALL_RADIUS;
  }

  _checkTrajectorySphereHit(x, y, z, radius) {
    // 1. Moving shields & static anchors / fulcrums FIRST (true blockers in front of/beside targets)
    for (let i = 0; i < this.staticColliders.length; i++) {
      const c = this.staticColliders[i];
      if (c.kind === 'table') continue;
      const pad = c.kind === 'shield' ? radius * 0.92 : radius * 0.86;
      if (
        Math.abs(x - c.cx) <= c.hx + pad &&
        Math.abs(y - c.cy) <= c.hy + pad &&
        Math.abs(z - c.cz) <= c.hz + pad
      ) {
        return { hit: true, isTarget: false, kind: c.kind };
      }
    }

    // 2. Dynamic destructible targets (oriented box test so tilted beams/seesaws match accurately!)
    const itemPad = radius * 0.95;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.removed || it.cleared) continue;
      const bp = it.body.position;
      const bq = it.body.quaternion;
      this._tmpLocalVec.set(x - bp.x, y - bp.y, z - bp.z);
      this._tmpInvQuat.set(-bq.x, -bq.y, -bq.z, bq.w);
      this._tmpLocalVec.applyQuaternion(this._tmpInvQuat);
      if (
        Math.abs(this._tmpLocalVec.x) <= it.cfg.w * 0.5 + itemPad &&
        Math.abs(this._tmpLocalVec.y) <= it.cfg.h * 0.5 + itemPad &&
        Math.abs(this._tmpLocalVec.z) <= it.cfg.d * 0.5 + itemPad
      ) {
        return { hit: true, isTarget: true, kind: it.cfg.kind };
      }
    }

    // 3. Tables & elevated shelves (checked after items so low shots aiming at a bottom piece stay clean!)
    const tblPad = radius * 0.68;
    for (let i = 0; i < this.staticColliders.length; i++) {
      const c = this.staticColliders[i];
      if (c.kind !== 'table') continue;
      if (
        Math.abs(x - c.cx) <= c.hx + tblPad &&
        Math.abs(y - c.cy) <= c.hy + tblPad &&
        Math.abs(z - c.cz) <= c.hz + tblPad
      ) {
        return { hit: true, isTarget: false, kind: 'table' };
      }
    }
    return null;
  }

  _updateTrajectoryPreview(muzzle, sol, target) {
    if (!this.trajGroup) return null;
    const dotCount = this.loadout?.sightDots || 8;
    const ballR = this._getActiveBallRadius(this.armedBooster);
    const sim = simulateDiscreteTrajectory(muzzle, sol, dotCount, {
      g: GRAVITY,
      dt: FIXED_DT,
      hitCheck: (x, y, z) => this._checkTrajectorySphereHit(x, y, z, ballR),
    });

    const isBlocked = sim.hitDetected && !sim.hitIsTarget;
    const boostTint = isBlocked
      ? 0xff4e36
      : this.armedBooster === 'rocket' ? 0xff5a2b
        : this.armedBooster === 'mega' ? 0xffd22e
          : this.armedBooster === 'star' ? 0x4bf0ff
            : this.armedBooster === 'infinity' ? 0xd26eff
              : sim.hitDetected ? 0x48ff9c
                : (this.loadout?.glowHex || 0xffe875);

    this.trajDotMat.color.setHex(boostTint);
    this.trajRing.material.color.setHex(boostTint);
    this.trajCenterDot.material.color.setHex(isBlocked ? 0xffc6b8 : 0xffffff);

    for (let i = 0; i < this.trajDots.length; i++) {
      const dot = this.trajDots[i];
      if (i < sim.pts.length) {
        const pt = sim.pts[i];
        dot.position.set(pt.x, pt.y, pt.z);
        const sc = Math.max(0.45, 1.05 - pt.frac * 0.48);
        dot.scale.setScalar(sc);
        dot.visible = true;
      } else {
        dot.visible = false;
      }
    }

    const reticlePos = sim.hitPoint || target;
    if (reticlePos) {
      const pulse = 1.0 + Math.sin(this.elapsed * 9.0) * 0.08;
      this.trajRing.position.set(reticlePos.x, reticlePos.y, reticlePos.z + 0.14);
      this.trajRing.lookAt(this.camera.position);
      this.trajRing.scale.setScalar(pulse);
      this.trajRing.visible = true;

      this.trajCenterDot.position.set(reticlePos.x, reticlePos.y, reticlePos.z + 0.16);
      this.trajCenterDot.lookAt(this.camera.position);
      this.trajCenterDot.visible = true;
    } else {
      this.trajRing.visible = false;
      this.trajCenterDot.visible = false;
    }

    this.trajGroup.visible = true;
    this._lastTrajInfo = {
      hitPoint: sim.hitPoint,
      hitIsTarget: sim.hitIsTarget,
      hitDetected: sim.hitDetected,
      dotCount: sim.pts.length,
      speed: this._getActiveLaunchSpeed(this.armedBooster),
      radius: ballR,
    };
    return this._lastTrajInfo;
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

  _buildFloatingPedestal(t) {
    const g = new THREE.Group();
    const isRaft = t.model === 'raft';
    const isCrystal = t.theme === 'crystal';
    const deckH = 0.22;

    const topMat = isRaft
      ? this._getMat('tbl_wood_pbr', () => new THREE.MeshStandardMaterial({ map: this.texOak, bumpMap: this.texOakBump, bumpScale: 0.024, roughness: 0.38, metalness: 0.04, envMapIntensity: 0.42 }))
      : isCrystal
        ? this._getMat('tbl_ice', () => new THREE.MeshStandardMaterial({ map: this.texIce, roughness: 0.12, metalness: 0.08, envMapIntensity: 0.92 }))
        : this._getMat('tbl_marble', () => new THREE.MeshStandardMaterial({ map: this.texMarble, roughness: 0.26, metalness: 0.04, envMapIntensity: 0.72 }));
    const bodyMat = isRaft
      ? this._getMat('w_bronze', () => new THREE.MeshStandardMaterial({ color: 0x624634, metalness: 0.55, roughness: 0.36, envMapIntensity: 0.72 }))
      : isCrystal
        ? this._getMat('tbl_crys', () => new THREE.MeshStandardMaterial({ color: 0x20c0e6, roughness: 0.10, metalness: 0.16, envMapIntensity: 1.1 }))
        : this._getMat('tbl_sand', () => new THREE.MeshStandardMaterial({ map: this.texSand, bumpMap: this.texSandBump, bumpScale: 0.028, roughness: 0.50, metalness: 0.02, envMapIntensity: 0.38 }));
    const goldMat = this._getMat('tbl_gold', () => new THREE.MeshStandardMaterial({ color: 0xf2c144, metalness: 0.86, roughness: 0.22, envMapIntensity: 1.05 }));
    const accentMat = isRaft
      ? this._getMat('tbl_turq', () => new THREE.MeshStandardMaterial({ color: 0x1cb2aa, roughness: 0.24, metalness: 0.14, envMapIntensity: 0.65 }))
      : this._getMat('tbl_lapis', () => new THREE.MeshStandardMaterial({ color: 0x204ec2, roughness: 0.26, metalness: 0.14, envMapIntensity: 0.62 }));

    // Top flat deck (exact top at y = 0 in local group space)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(t.w, deckH, t.d), topMat);
    deck.position.y = -deckH / 2;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    // Sleek metallic gold crown trim around deck perimeter
    const rim = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.08, 0.065, t.d + 0.08), goldMat);
    rim.position.y = -0.045;
    rim.castShadow = true;
    g.add(rim);

    // Vibrant lapis / turquoise jewel stripe band
    const band = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.04, 0.09, t.d + 0.04), accentMat);
    band.position.y = -0.14;
    g.add(band);

    if (isRaft) {
      // Sculpted Egyptian pontoon raft hull with gold prows
      const hull = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.92, 0.28, t.d * 0.88), bodyMat);
      hull.position.y = -0.34;
      hull.castShadow = true;
      hull.receiveShadow = true;
      g.add(hull);
      [-1, 1].forEach((side) => {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, t.d + 0.06), goldMat);
        cap.position.set(side * (t.w * 0.5 - 0.04), -0.24, 0);
        g.add(cap);
      });
    } else {
      // Tapered floating Egyptian sandstone/crystal island base
      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.88, 0.42, t.d * 0.84), bodyMat);
      tier1.position.y = -0.42;
      tier1.castShadow = true;
      tier1.receiveShadow = true;
      g.add(tier1);
      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.66, 0.46, t.d * 0.64), bodyMat);
      tier2.position.y = -0.84;
      tier2.castShadow = true;
      g.add(tier2);
      const keel = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.40, 0.34, t.d * 0.40), goldMat);
      keel.position.y = -1.20;
      g.add(keel);
    }

    g.position.set(t.x, t.y, t.z);
    return g;
  }

  _addStaticBoxCollider({ cx, cy, cz = 0, w, h, d, kind = 'table', isMoving = false, id = null, addSupportBox = false, yTopOverride = null, material = null }) {
    const colId = id || `obs_${kind}_${++this._staticColliderSeq}`;
    const physMat = material || this.matDefault;
    const body = new CANNON.Body({
      mass: 0,
      type: isMoving ? CANNON.Body.KINEMATIC : CANNON.Body.STATIC,
      material: physMat,
      shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)),
      position: new CANNON.Vec3(cx, cy, cz),
    });
    body.userData = { type: kind, id: colId };
    this.world.addBody(body);
    this.staticBodies.push(body);
    const yTop = yTopOverride !== null ? yTopOverride : cy + h / 2;
    let staticBoxEntry = null;
    if (addSupportBox) {
      staticBoxEntry = { x: cx, yTop, z: cz, w, d };
      this.staticBoxes.push(staticBoxEntry);
    }
    const colliderEntry = {
      id: colId,
      cx,
      cy,
      cz,
      prevCx: cx,
      prevCy: cy,
      prevCz: cz,
      hx: w / 2,
      hy: h / 2,
      hz: d / 2,
      vx: 0,
      vy: 0,
      vz: 0,
      qx: 0,
      qy: 0,
      qz: 0,
      qw: 1,
      kind,
      material: physMat,
      body,
    };
    this.staticColliders.push(colliderEntry);
    if (this.targetRegistry) {
      this.targetRegistry.register({ id: colId, kind: 'table', isStatic: true });
    }
    return { body, staticBoxEntry, colliderEntry };
  }

  _buildTableAndShelves(t) {
    const g = new THREE.Group();
    const isCustomPedestal = t.model === 'island' || t.model === 'raft';
    let baseMesh;
    if (isCustomPedestal) {
      baseMesh = this._buildFloatingPedestal(t);
      g.add(baseMesh);
    } else {
      const modelKey = this.assets[t.model] ? t.model : 't1';
      baseMesh = this.assets[modelKey].clone(true);
      this._applyTableMaterials(baseMesh);
      // Scale X & Z cleanly to requested deck dimensions (Y kept 1:1 so heights stay mathematically exact!)
      baseMesh.scale.set(t.w / 4.0, 1.0, t.d / 1.6);
      baseMesh.position.set(t.x, t.y, t.z);
      g.add(baseMesh);
    }
    this.staticPickMeshes.push(baseMesh);

    // Primary table physics collider (KINEMATIC if `t.move` is set, STATIC otherwise; exact top surface at t.y)
    const deckH = 0.22;
    const isMoving = Boolean(t.move && t.move.amp);
    const cz = t.z || 0;
    const deck = this._addStaticBoxCollider({
      cx: t.x,
      cy: t.y - deckH / 2,
      cz,
      w: t.w,
      h: deckH,
      d: t.d,
      kind: 'table',
      isMoving,
      addSupportBox: true,
      yTopOverride: t.y,
    });
    const extraParts = [];

    // Add matching solid colliders for every visible table pedestal, twin column & pontoon hull!
    const deckBot = t.y - deckH;
    const pedH = Math.max(0.35, deckBot - GROUND_Y);
    const pedCy = GROUND_Y + pedH * 0.5;
    if (t.model === 'island') {
      const basePart = this._addStaticBoxCollider({
        cx: t.x,
        cy: t.y - 0.66,
        cz,
        w: t.w * 0.86,
        h: 0.90,
        d: t.d * 0.80,
        kind: 'pillar',
        isMoving,
      });
      extraParts.push({ ...basePart, offX: 0, offY: -0.66, offZ: 0 });
    } else if (t.model === 'raft') {
      const hullPart = this._addStaticBoxCollider({
        cx: t.x,
        cy: t.y - 0.34,
        cz,
        w: t.w * 0.92,
        h: 0.32,
        d: t.d * 0.88,
        kind: 'pillar',
        isMoving,
      });
      extraParts.push({ ...hullPart, offX: 0, offY: -0.34, offZ: 0 });
    } else if (t.model === 't2') {
      const legOffX = t.w * 0.30;
      [-legOffX, legOffX].forEach((ox) => {
        const part = this._addStaticBoxCollider({
          cx: t.x + ox,
          cy: pedCy,
          cz,
          w: Math.min(0.76, t.w * 0.18),
          h: pedH,
          d: Math.min(0.84, t.d * 0.54),
          kind: 'pillar',
          isMoving,
        });
        extraParts.push({ ...part, offX: ox, offY: pedCy - t.y, offZ: 0 });
      });
    } else {
      const colPart = this._addStaticBoxCollider({
        cx: t.x,
        cy: pedCy,
        cz,
        w: Math.min(1.22, t.w * 0.30),
        h: pedH,
        d: Math.min(0.96, t.d * 0.62),
        kind: 'pillar',
        isMoving,
      });
      extraParts.push({ ...colPart, offX: 0, offY: pedCy - t.y, offZ: 0 });
    }

    if (isMoving) {
      this.movingTables.push({
        group: g,
        body: deck.body,
        staticBox: deck.staticBoxEntry,
        collider: deck.colliderEntry,
        extraParts,
        cfg: t,
        baseX: t.x,
        baseY: t.y,
        baseZ: cz,
        curX: t.x,
        curY: t.y,
        deckH,
      });
    }

    // Multi-tier FIXED elevated shelves (internal=true means GLB already renders it visually!)
    (t.shelves || []).forEach((s) => {
      const sh = 0.14;
      const sz = s.z || 0;
      this._addStaticBoxCollider({
        cx: s.x,
        cy: s.y - sh / 2,
        cz: sz,
        w: s.w,
        h: sh,
        d: s.d,
        kind: 'table',
        addSupportBox: true,
        yTopOverride: s.y,
      });

      if (s.internal) {
        // Match visible GLB supports inside T3 (twin columns) and T6 (central stepped podium)
        const riseH = Math.max(0.18, s.y - sh - t.y);
        if (t.model === 't6') {
          this._addStaticBoxCollider({
            cx: s.x,
            cy: t.y + riseH * 0.5,
            cz: sz,
            w: Math.min(1.62, s.w * 0.94),
            h: riseH,
            d: Math.min(1.48, s.d * 0.95),
            kind: 'pillar',
          });
        } else if (t.model === 't3') {
          [-s.w * 0.42, s.w * 0.42].forEach((ox) => {
            this._addStaticBoxCollider({
              cx: s.x + ox,
              cy: t.y + riseH * 0.5,
              cz: sz - s.d * 0.24,
              w: 0.26,
              h: riseH,
              d: 0.30,
              kind: 'pillar',
            });
          });
        }
      } else {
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
        slab.position.set(s.x, s.y - sh / 2, sz);
        slab.castShadow = true;
        slab.receiveShadow = true;
        sg.add(slab);

        const trim = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.10, sh * 0.72, s.d + 0.08), rimMat);
        trim.position.set(s.x, s.y - sh * 0.68, sz);
        sg.add(trim);

        const goldLip = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.14, 0.045, s.d + 0.12), goldMat);
        goldLip.position.set(s.x, s.y - 0.035, sz);
        sg.add(goldLip);

        // Sturdy physical + visual back-side support legs down to y = t.y (prevents tunneling through shelf legs!)
        const legH = Math.max(0.1, s.y - sh - t.y);
        const legMat = isCrystal ? rimMat : this._getMat('tbl_sand', () => new THREE.MeshStandardMaterial({ map: this.texSand, bumpMap: this.texSandBump, bumpScale: 0.028, roughness: 0.52, metalness: 0.02 }));
        [-1, 1].forEach((side) => {
          const lx = s.x + side * (s.w * 0.5 - 0.22);
          const lz = sz - s.d * 0.34;
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, legH, 0.22), legMat);
          leg.position.set(lx, t.y + legH / 2, lz);
          leg.castShadow = true;
          leg.receiveShadow = true;
          sg.add(leg);
          this._addStaticBoxCollider({
            cx: lx,
            cy: t.y + legH / 2,
            cz: lz,
            w: 0.22,
            h: legH,
            d: 0.22,
            kind: 'pillar',
          });
        });
        g.add(sg);
        this.staticPickMeshes.push(sg);
      }
    });

    return g;
  }

  _buildFulcrumMesh(a) {
    const g = new THREE.Group();
    const marbleMat = this._getMat('tbl_marble', () => new THREE.MeshStandardMaterial({ map: this.texMarble, roughness: 0.26, metalness: 0.04, envMapIntensity: 0.72 }));
    const goldMat = this._getMat('tbl_gold', () => new THREE.MeshStandardMaterial({ color: 0xf2c144, metalness: 0.86, roughness: 0.22, envMapIntensity: 1.05 }));
    const emMat = this._getMat('tbl_emerald', () => new THREE.MeshStandardMaterial({ color: 0x127858, roughness: 0.24, metalness: 0.14 }));

    const baseW = a.w || 0.68;
    const topW = a.topW || 0.36;
    const h = a.h || 0.56;
    const d = a.d || 0.64;

    // Stepped trapezoidal Egyptian marble wedge with flat gold-trimmed pivot cap
    const lower = new THREE.Mesh(new THREE.BoxGeometry(baseW, h * 0.36, d), marbleMat);
    lower.position.y = -h * 0.32;
    lower.castShadow = true;
    lower.receiveShadow = true;
    g.add(lower);

    const mid = new THREE.Mesh(new THREE.BoxGeometry((baseW + topW) * 0.52, h * 0.34, d * 0.92), emMat);
    mid.position.y = 0.02;
    mid.castShadow = true;
    mid.receiveShadow = true;
    g.add(mid);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(topW, h * 0.30, d * 0.88), goldMat);
    cap.position.y = h * 0.35;
    cap.castShadow = true;
    cap.receiveShadow = true;
    g.add(cap);

    g.position.set(a.x, a.y, a.z || 0);
    return g;
  }

  _buildPatrollingShield(s) {
    const g = new THREE.Group();
    const bronzeMat = this._getMat('ap_bronze', () => new THREE.MeshStandardMaterial({ color: 0x5d4930, metalness: 0.72, roughness: 0.28, envMapIntensity: 0.92 }));
    const goldMat = this._getMat('tbl_gold', () => new THREE.MeshStandardMaterial({ color: 0xf5c43d, metalness: 0.88, roughness: 0.18, envMapIntensity: 1.15 }));
    const lapisMat = this._getMat('tbl_lapis', () => new THREE.MeshStandardMaterial({ color: 0x1852d8, roughness: 0.22, metalness: 0.20, envMapIntensity: 0.75 }));
    const gemMat = this._getMat('shield_gem', () => new THREE.MeshStandardMaterial({ color: 0x3ef0ff, emissive: 0x0b6aa8, roughness: 0.10, metalness: 0.25 }));

    const plate = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), bronzeMat);
    plate.castShadow = true;
    plate.receiveShadow = true;
    g.add(plate);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.06, s.h + 0.06, s.d * 0.56), goldMat);
    frame.castShadow = true;
    g.add(frame);

    const inlay = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.74, s.h * 0.74, s.d + 0.03), lapisMat);
    g.add(inlay);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(s.w, s.h) * 0.22, 0), gemMat);
    gem.position.z = s.d * 0.5 + 0.03;
    g.add(gem);

    const sz = s.z || 0.78;
    g.position.set(s.x, s.y, sz);
    this.stageGroup.add(g);
    this.staticPickMeshes.push(g);

    const shPart = this._addStaticBoxCollider({
      id: s.id || `shield_${++this._staticColliderSeq}`,
      cx: s.x,
      cy: s.y,
      cz: sz,
      w: s.w,
      h: s.h,
      d: s.d,
      kind: 'shield',
      isMoving: true,
    });
    this.movingShields.push({
      mesh: g,
      body: shPart.body,
      collider: shPart.colliderEntry,
      cfg: s,
      baseX: s.x,
      baseY: s.y,
      baseZ: sz,
    });
  }

  _buildRippleRings(tables) {
    while (this.rippleGroup.children.length) this.rippleGroup.remove(this.rippleGroup.children[0]);
    this.rippleRings = [];
    if (!this.levelCfg || (this.levelCfg.env !== 'lagoon' && this.levelCfg.env !== 'waterfall')) return;
    tables.forEach((t, ti) => {
      if (t.move) return; // Moving rafts glide above water cleanly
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
    this.staticColliders = [];
    this.staticPickMeshes = [];
    this.movingTables = [];
    this.movingShields = [];
    this.projectiles.forEach((p) => {
      this.scene.remove(p.mesh);
      this.world.removeBody(p.body);
    });
    this.projectiles = [];
    this.particles.forEach((pt) => this.scene.remove(pt.mesh));
    this.particles = [];
    this.shockwaves.forEach((sw) => this.scene.remove(sw.mesh));
    this.shockwaves = [];
    this._chainBlasts = [];
    this.targetRegistry = null;
    this._staticColliderSeq = 0;
    this._physicsStepSeq = 0;
    this._stepImpactDedup.clear();
    this.outcome = null;
    this.fireCooldown = 0;
    this.lastShotTime = -1;
    this._firstTapDone = false;
    this._pendingEvents = [];
    this._supportCheckTimer = 0;
    this._simTime = 0;
    this.skillBonusCoins = 0;
    this.shakeIntensity = 0;
    this._lastTrajInfo = null;
    this.camera.position.copy(BASE_CAM_POS);
    this.camera.lookAt(BASE_CAM_LOOK);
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
    this._runToken = `run_${cfg.id}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    this.targetRegistry = new ArcadeTargetRegistry(cfg.id, this._runToken);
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

    // 1. Build STATIC & KINEMATIC tables, pedestals, floating islands, rafts, shelves & shelf legs
    cfg.tables.forEach((t) => this.stageGroup.add(this._buildTableAndShelves(t)));
    this._buildRippleRings(cfg.tables);

    // 2. Build STATIC anchor pillars & multi-tier seesaw fulcrums (every visual tier solid!)
    (cfg.anchors || []).forEach((a, ai) => {
      if (a.kind === 'fulcrum') {
        const fm = this._buildFulcrumMesh(a);
        this.stageGroup.add(fm);
        this.staticPickMeshes.push(fm);
        const baseW = a.w || 0.68;
        const topW = a.topW || 0.22;
        const h = a.h || 0.56;
        const d = a.d || 0.64;
        const az = a.z || 0;
        // Top pivot pad keeps exact narrow seesaw tipping geometry while supporting beams cleanly
        this._addStaticBoxCollider({
          id: `${a.id || `lv${cfg.id}_fulcrum_${ai}`}_top`,
          cx: a.x,
          cy: a.y + h * 0.35,
          cz: az,
          w: topW,
          h: h * 0.30,
          d: d * 0.88,
          kind: 'anchor',
          addSupportBox: true,
          yTopOverride: a.y + h * 0.5,
        });
        // Solid middle emerald & lower marble base tiers stop low shots from tunneling through the fulcrum!
        this._addStaticBoxCollider({
          id: `${a.id || `lv${cfg.id}_fulcrum_${ai}`}_mid`,
          cx: a.x,
          cy: a.y + 0.02,
          cz: az,
          w: (baseW + topW) * 0.52,
          h: h * 0.34,
          d: d * 0.92,
          kind: 'anchor',
        });
        this._addStaticBoxCollider({
          id: `${a.id || `lv${cfg.id}_fulcrum_${ai}`}_low`,
          cx: a.x,
          cy: a.y - h * 0.32,
          cz: az,
          w: baseW,
          h: h * 0.36,
          d,
          kind: 'anchor',
        });
        return;
      }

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
      this.staticPickMeshes.push(m);

      this._addStaticBoxCollider({
        id: a.id || `lv${cfg.id}_anchor_${ai}`,
        cx: a.x,
        cy: a.y,
        cz: a.z || 0,
        w: a.w,
        h: a.h,
        d: a.d,
        kind: 'anchor',
        addSupportBox: true,
        yTopOverride: a.y + a.h / 2,
      });
    });

    // 2b. Build KINEMATIC patrolling bronze-gold shield barriers
    (cfg.shields || []).forEach((s) => this._buildPatrollingShield(s));

    // 3. Build ALL dynamic destructible pieces & register each uniquely in targetRegistry!
    cfg.pieces.forEach((p, idx) => {
      const entityId = p.id || `lv${cfg.id}_p${idx}`;
      const cls = classifyArcadePieceRole(p);
      this.targetRegistry.register({ ...p, id: entityId });

      const obj = this._createPieceMesh(p);
      obj.position.set(p.x, p.y, p.z);
      if (p.rotX) obj.rotation.x = p.rotX;
      if (p.rotZ) obj.rotation.z = p.rotZ;
      this.stageGroup.add(obj);

      const isGlass = p.kind === 'jamJar' || p.kind === 'jarTall' || p.kind === 'jarWide' || p.kind === 'jarRound';
      const isWood = p.kind === 'woodBox' || p.kind === 'woodBeam';
      const isCan = p.kind === 'can' || p.kind === 'coneCan';
      const isStone = p.kind === 'waveBlock';
      const isTnt = p.kind === 'tntBarrel';
      const isGold = p.kind === 'goldTarget';

      const physMat = isGlass ? this.matGlass : isWood || isStone ? this.matWood : isCan ? this.matCan : this.matBlock;
      const body = new CANNON.Body({
        mass: p.mass || (isTnt ? 1.4 : isGold ? 1.65 : isGlass ? 1.2 : isWood ? 2.0 : isStone ? 2.3 : isCan ? 0.78 : 1.25),
        material: physMat,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        position: new CANNON.Vec3(p.x, p.y, p.z),
        linearDamping: isGlass ? 0.14 : isWood || isStone ? 0.15 : 0.11,
        angularDamping: p.isSeesaw ? 0.14 : isGlass ? 0.24 : isWood || isStone ? 0.26 : 0.20,
      });
      if (p.rotX) body.quaternion.setFromEuler(p.rotX, 0, p.rotZ || 0);
      else if (p.rotZ) body.quaternion.setFromEuler(0, 0, p.rotZ);
      body.sleep();

      const item = {
        id: entityId,
        idx,
        role: cls.role,
        isTarget: cls.isTarget,
        cfg: p,
        mesh: obj,
        body,
        initialY: p.y,
        hp: p.hp || (isGold ? 2 : 1),
        maxHp: p.hp || (isGold ? 2 : 1),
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
        disturbed: false,
      };
      body.userData = { type: 'item', item };

      body.addEventListener('collide', (ev) => {
        if (item.shattered || item.cleared || item._shatterQueued) return;
        const relSpeed = Math.abs(ev.contact.getImpactVelocityAlongNormal());
        const other = ev.body.userData;
        const isBall = Boolean(other && other.type === 'ball');
        if (isBall) {
          const dedupKey = `${other.projId || 'b'}:${item.id}:${this._physicsStepSeq}`;
          if (this._stepImpactDedup.has(dedupKey)) return;
          this._stepImpactDedup.add(dedupKey);
          item.disturbed = true;
        }

        if (isTnt) {
          const isSeesawCrush = Boolean(other && other.type === 'item' && other.item && other.item.cfg.isSeesaw);
          const threshold = isBall ? 3.4 : isSeesawCrush ? 1.45 : 4.2;
          if (relSpeed >= threshold) {
            item._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'tnt', reason: isBall ? 'ball_tnt' : 'crush_tnt' });
          } else if (relSpeed >= 1.6 && this.callbacks.onSound) {
            this.callbacks.onSound('wood', Math.min(0.8, relSpeed / 8));
          }
          return;
        }

        if (isGlass) {
          // Crisp shattering on cannonball hit or hard drop; gentle clink when rocking!
          const threshold = isBall ? 4.2 : 6.4;
          if (relSpeed >= threshold) {
            item._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'glass', reason: isBall ? 'ball_glass' : 'impact_glass' });
          } else if (relSpeed >= 1.3 && this.callbacks.onSound) {
            this.callbacks.onSound('glassHit', Math.min(1, relSpeed / 6));
          }
          return;
        }

        if (isBall && relSpeed >= 4.8 && item.hitCooldown <= 0) {
          const powerMult = this.loadout?.powerMult || 1.0;
          const breakThreshold = Math.max(7.2, 11.2 / Math.sqrt(powerMult));
          const hpDamage = powerMult >= 1.45 && relSpeed >= 10.2 ? 2 : 1;
          const matMode = isGold ? 'gold' : isWood ? 'wood' : isStone ? 'stone' : 'block';
          if (item.maxHp >= 2 && item.hp > hpDamage) {
            item.hp = Math.max(1, item.hp - hpDamage);
            item.hitCooldown = 0.20;
            this._pendingEvents.push({ type: 'chip', item, relSpeed, mode: matMode });
          } else if (isGold) {
            item._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'gold', reason: 'ball_gold' });
          } else if ((isWood || isStone) && relSpeed >= breakThreshold) {
            item._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item, relSpeed, mode: matMode, reason: 'ball_break' });
          } else if (!isWood && !isStone && item.maxHp >= 2) {
            item._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'block', reason: 'ball_break' });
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

    // Explosive Egyptian TNT Powder Keg (crimson staves + gold metal hoops + lit pulsing fuse!)
    if (p.kind === 'tntBarrel') {
      const g = new THREE.Group();
      const rad = Math.min(p.w, p.d) * 0.48;
      const bodyMat = this._getMat('tnt_body', () => new THREE.MeshStandardMaterial({ map: this.tntBarrelTex, roughness: 0.34, metalness: 0.08, envMapIntensity: 0.55 }));
      const capMat = this._getMat('tnt_cap', () => new THREE.MeshStandardMaterial({ color: 0x3b1f18, roughness: 0.55, metalness: 0.12 }));
      const goldMat = this._getMat('tnt_hoop', () => new THREE.MeshStandardMaterial({ color: 0xf4c438, metalness: 0.86, roughness: 0.22, envMapIntensity: 1.05 }));
      const fuseMat = this._getMat('tnt_fuse', () => new THREE.MeshStandardMaterial({ color: 0xdfd3b4, roughness: 0.8 }));
      const sparkMat = this._getMat('tnt_spark', () => new THREE.MeshBasicMaterial({ color: 0xffd23a }));

      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.94, rad * 0.94, p.h * 0.94, 20), [bodyMat, capMat, capMat]);
      cyl.rotation.y = Math.PI * 0.5;
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      g.add(cyl);

      // Two gleaming gold containment bands
      [-0.30, 0.30].forEach((yf) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.95, 0.028, 10, 22), goldMat);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.y = p.h * yf;
        g.add(hoop);
      });

      // Top short fuse & animated glowing ember spark
      const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.12, 8), fuseMat);
      fuse.position.y = p.h * 0.50;
      g.add(fuse);

      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), sparkMat);
      spark.position.y = p.h * 0.57;
      g.add(spark);
      g.userData.sparkMesh = spark;
      return g;
    }

    // 24K Golden Pharaoh Treasure Relic (carved gold cube + lapis corner straps + glowing turquoise jewel!)
    if (p.kind === 'goldTarget') {
      const g = new THREE.Group();
      const faceMat = this._getMat('gold_relic_face', () => new THREE.MeshStandardMaterial({ map: this.goldRelicTex, metalness: 0.82, roughness: 0.18, envMapIntensity: 1.18 }));
      const goldMat = this._getMat('tbl_gold', () => new THREE.MeshStandardMaterial({ color: 0xf7c942, metalness: 0.90, roughness: 0.16, envMapIntensity: 1.25 }));
      const gemMat = this._getMat('relic_gem', () => new THREE.MeshStandardMaterial({ color: 0x26f0e6, emissive: 0x0b7a80, roughness: 0.08, metalness: 0.20, envMapIntensity: 1.3 }));

      const core = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.94, p.h * 0.94, p.d * 0.94), faceMat);
      core.castShadow = true;
      core.receiveShadow = true;
      g.add(core);

      // Raised gold chest lid rim & corner brackets
      const lidRim = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h * 0.16, p.d), goldMat);
      lidRim.position.y = p.h * 0.34;
      lidRim.castShadow = true;
      g.add(lidRim);

      const baseRim = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h * 0.14, p.d), goldMat);
      baseRim.position.y = -p.h * 0.38;
      g.add(baseRim);

      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(p.w, p.h) * 0.16, 0), gemMat);
      jewel.position.z = p.d * 0.49;
      g.add(jewel);
      g.userData.jewelMesh = jewel;
      return g;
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
    const isGold = mode === 'gold';
    const geo = isGlass || isGold ? this.shardGeo : this.woodChipGeo;
    const mat = isGold
      ? this._getMat('chip_gold', () => new THREE.MeshStandardMaterial({ color: 0xffd53b, emissive: 0x6b4500, roughness: 0.16, metalness: 0.88, envMapIntensity: 1.2 }))
      : isGlass
        ? this._getMat(`shd_${colorHex}`, () => new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.06, metalness: 0.16, transparent: true, opacity: 0.92, envMapIntensity: 1.25 }))
        : mode === 'stone'
          ? this._getMat('chip_stone', () => new THREE.MeshStandardMaterial({ color: 0x4ca6e6, roughness: 0.35, metalness: 0.05 }))
          : this._getMat('chip_wood', () => new THREE.MeshStandardMaterial({ color: 0xd9822b, roughness: 0.48, metalness: 0.02 }));
    const whiteMat = this._getMat('shd_white', () => new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.92 }));
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, (isGlass || isGold) && i % 4 === 0 ? whiteMat : mat);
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

  _markItemCleared(item, reason = 'cleared') {
    if (!item || item.cleared) return false;
    item.cleared = true;
    if (this.targetRegistry && item.id) {
      this.targetRegistry.markDestroyed(item.id, reason, this.elapsed);
    }
    return true;
  }

  _processEvent(ev) {
    const { type, item, relSpeed, mode, reason } = ev;
    if (item.removed || item.cleared) return;
    const pos = item.body.position;
    const wp = new THREE.Vector3(pos.x, pos.y, pos.z);
    const colHex = COLOR_HEX[item.cfg.color] || 0x8642d9;

    if (type === 'chip') {
      item.hitFlash = 0.16;
      this._spawnChips(wp, mode, 6, colHex);
      if (this.callbacks.onSound) this.callbacks.onSound(mode === 'wood' ? 'wood' : mode === 'gold' ? 'gold' : 'block', Math.min(1, relSpeed / 10));
      return;
    }

    // Full break / shatter / TNT detonation routed through authoritative registry!
    item.shattered = true;
    item.removed = true;
    this._markItemCleared(item, reason || mode || 'break');
    this.stageGroup.remove(item.mesh);
    this.world.removeBody(item.body);

    if (mode === 'tnt' || item.cfg.kind === 'tntBarrel') {
      this._triggerExplosion(wp, item.cfg.blastRadius || 1.28, { isTnt: true });
      return;
    }

    if (mode === 'gold' || item.cfg.kind === 'goldTarget') {
      this.skillBonusCoins += item.cfg.bonusCoins || 15;
      this._wakeNearby(wp, 1.35);
      this._wakeUnsupportedBodies();
      this._spawnChips(wp, 'gold', 16, 0xffd53b);
      if (this.callbacks.onSound) this.callbacks.onSound('gold', 1.0);
      if (this.callbacks.onHaptic) this.callbacks.onHaptic('glass');
      return;
    }

    this._wakeNearby(wp, 1.28);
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

  _wakeNearby(pos, radius = 1.35) {
    const wokenSeesaws = [];
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.removed) continue;
      const bp = it.body.position;
      const dx = Math.abs(bp.x - pos.x);
      const dz = Math.abs(bp.z - pos.z);
      const dy = bp.y - pos.y;
      const hitSeesawSpan = Boolean(
        it.cfg.isSeesaw && dx <= it.cfg.w * 0.56 && dz <= it.cfg.d * 0.5 + 0.8 && pos.y >= bp.y - 0.35
      );
      if (hitSeesawSpan || Math.hypot(dx, dy, dz) <= radius || (dx < 0.72 && dz < 0.72 && dy > -0.25)) {
        it.disturbed = true;
        it.body.wakeUp();
        if (it.cfg.isSeesaw) wokenSeesaws.push(it);
      }
    }
    if (wokenSeesaws.length) {
      for (let s = 0; s < wokenSeesaws.length; s++) {
        const beam = wokenSeesaws[s];
        const sp = beam.body.position;
        const halfW = beam.cfg.w * 0.56;
        const halfD = beam.cfg.d * 0.5 + 0.6;
        for (let i = 0; i < this.items.length; i++) {
          const it = this.items[i];
          if (it.removed || it === beam) continue;
          const bp = it.body.position;
          if (Math.abs(bp.x - sp.x) <= halfW && Math.abs(bp.z - sp.z) <= halfD && bp.y >= sp.y - 0.12) {
            it.disturbed = true;
            it.body.wakeUp();
          }
        }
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
      // Check ALL static/kinematic support surfaces (tables, upper shelves, fulcrums, STATIC anchor pillars!)
      for (let ti = 0; ti < this.staticBoxes.length; ti++) {
        const s = this.staticBoxes[ti];
        if (Math.abs(bp.x - s.x) <= s.w * 0.5 + myHalfW * 0.6 && Math.abs(bp.z - (s.z || 0)) <= s.d * 0.5 + myHalfD * 0.6) {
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
      if (!supported) {
        it.disturbed = true;
        it.body.wakeUp();
      }
    }
  }

  _computeMuzzlePos(yaw, pitch) {
    const pivot = new THREE.Vector3(CANNON_POS.x, CANNON_POS.y + PITCH_LOCAL_Y * CANNON_SCALE, CANNON_POS.z);
    const len = MUZZLE_LOCAL_LEN * CANNON_SCALE;
    return pivot.add(new THREE.Vector3(-len * Math.cos(pitch) * Math.sin(yaw), len * Math.sin(pitch), -len * Math.cos(pitch) * Math.cos(yaw)));
  }

  _getActiveLaunchSpeed(boosterType = null) {
    const base = this.loadout?.speed || BALL_SPEED;
    if (boosterType === 'star') return Math.min(35.0, base * 1.18);
    if (boosterType === 'mega') return Math.max(24.0, base * 0.94);
    return base;
  }

  _solveClientAim(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    const pickItemMeshes = this.items.filter((it) => !it.removed && !it.cleared).map((it) => it.mesh);
    const itemHits = pickItemMeshes.length ? this.raycaster.intersectObjects(pickItemMeshes, true) : [];
    const staticHits = this.staticPickMeshes.length ? this.raycaster.intersectObjects(this.staticPickMeshes, true) : [];

    const firstItem = itemHits[0] || null;
    const firstStatic = staticHits[0] || null;
    const target = new THREE.Vector3(0, 1.2, 0);

    if (firstItem && (!firstStatic || firstItem.distance <= firstStatic.distance + 0.02)) {
      target.copy(firstItem.point).addScaledVector(this.raycaster.ray.direction, 0.03);
    } else if (firstStatic) {
      target.copy(firstStatic.point);
    } else if (!this.raycaster.ray.intersectPlane(this.targetPlane, target)) {
      return null;
    }

    target.x = THREE.MathUtils.clamp(target.x, -4.4, 4.4);
    target.y = THREE.MathUtils.clamp(target.y, -0.55, 6.2);
    target.z = THREE.MathUtils.clamp(target.z, -1.6, 1.35);

    // 3-iteration fixed-point convergence between cannon muzzle position and exact discrete-Euler velocity
    const launchSpeed = this._getActiveLaunchSpeed(this.armedBooster);
    let sol = solveVelocity(CANNON_POS, target, launchSpeed, GRAVITY);
    let muzzle = this._computeMuzzlePos(sol.yaw, sol.pitch);
    for (let iter = 0; iter < 3; iter++) {
      sol = solveVelocity(muzzle, target, launchSpeed, GRAVITY);
      muzzle = this._computeMuzzlePos(sol.yaw, sol.pitch);
    }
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
    this._lastAimClient = { x: clientX, y: clientY };
    return this.aimAtClientPoint(clientX, clientY, true);
  }

  getTrajectoryDebug(clientX, clientY) {
    const res = this._solveClientAim(clientX, clientY);
    if (!res) return null;
    const info = this._updateTrajectoryPreview(res.muzzle, res.sol, res.target);
    return {
      target: { x: res.target.x, y: res.target.y, z: res.target.z },
      muzzle: { x: res.muzzle.x, y: res.muzzle.y, z: res.muzzle.z },
      sol: { vx: res.sol.vx, vy: res.sol.vy, vz: res.sol.vz, steps: res.sol.steps, flightTime: res.sol.flightTime },
      ...(info || {}),
    };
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
      m.scale.setScalar(0.58 + Math.random() * 0.60);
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
        it.disturbed = true;
        it.body.wakeUp();
        const falloff = Math.max(0.25, 1 - dist / radius);
        const inv = 1 / dist;
        it.body.applyImpulse(new CANNON.Vec3(dx * inv * impulse * falloff, (dy * inv + 0.35) * impulse * 0.72 * falloff, dz * inv * impulse * 0.65 * falloff));
      }
    }
    this._wakeNearby(wp, radius + 0.6);
  }

  _spawnShockwave(worldPos, maxRadius = 2.1, colorHex = 0xffae2b) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.34, 28), mat);
    mesh.position.copy(worldPos);
    mesh.position.z += 0.15;
    mesh.lookAt(this.camera.position);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, mat, age: 0, life: 0.28, maxScale: maxRadius * 2.2 });
  }

  _isBlastBlocked(origin, targetPos) {
    for (let i = 0; i < this.staticColliders.length; i++) {
      const c = this.staticColliders[i];
      if (!c) continue;
      if (segmentIntersectsObb(origin, targetPos, c, -0.02)) {
        return true;
      }
    }
    return false;
  }

  _triggerExplosion(worldPos, radius = 1.28, { isTnt = false } = {}) {
    const wp = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z);
    // Controlled damped camera shake + fiery blast ring
    this.shakeIntensity = Math.max(this.shakeIntensity, isTnt ? 0.24 : 0.18);
    this._spawnShockwave(wp, radius, isTnt ? 0xff9224 : 0xff5a1f);

    const matFire = this._getMat('exp_fire', () => new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.95 }));
    const matCore = this._getMat('exp_core', () => new THREE.MeshBasicMaterial({ color: 0xfff5a8, transparent: true, opacity: 0.95 }));
    const matSmoke = this._getMat('exp_smoke', () => new THREE.MeshBasicMaterial({ color: 0x3b2c26, transparent: true, opacity: 0.72 }));
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(this.dropGeo, i % 5 === 0 ? matSmoke : i % 3 === 0 ? matCore : matFire);
      const sc = 0.95 + Math.random() * 1.45;
      m.scale.setScalar(sc);
      m.position.copy(wp);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 11.5, 2.6 + Math.random() * 7.8, (Math.random() - 0.5) * 7.2),
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0.45 + Math.random() * 0.26,
        age: 0,
        gravity: -9,
      });
    }

    // Apply line-of-sight occluded radial damage, realistic 1-HP core hits & staggered 110ms TNT chains!
    const chainRadius = radius * 1.08;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.removed || it.cleared) continue;
      const bp = it.body.position;
      const dx = bp.x - wp.x;
      const dy = bp.y - wp.y;
      const dz = bp.z - wp.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > Math.max(chainRadius, radius)) continue;

      const blocked = this._isBlastBlocked(wp, bp);
      const inv = dist > 0.01 ? 1 / dist : 1;
      const falloff = Math.max(0.22, 1 - dist / Math.max(radius, 0.2));

      if (blocked) {
        // Solid shelves, stone decks, pillars & shields shield targets behind them (20% tremor only!)
        if (dist <= radius) {
          it.disturbed = true;
          it.body.wakeUp();
          it.body.applyImpulse(new CANNON.Vec3(dx * inv * 2.1 * falloff, (dy * inv + 0.35) * 1.8 * falloff, dz * inv * 1.5 * falloff));
        }
        continue;
      }

      if (dist <= chainRadius && it.cfg.kind === 'tntBarrel' && !it._shatterQueued && !it._chainQueued) {
        it._chainQueued = true;
        it.disturbed = true;
        it.body.wakeUp();
        this._chainBlasts.push({ item: it, timer: 0.11 + Math.min(0.10, dist * 0.04) });
        continue;
      }

      if (dist <= radius) {
        it.disturbed = true;
        it.body.wakeUp();
        const kind = it.cfg.kind;
        const isGlass = kind === 'jamJar' || kind === 'jarTall' || kind === 'jarWide' || kind === 'jarRound';
        const isGold = kind === 'goldTarget';
        const isCore = dist <= radius * 0.58;
        if (isGlass && dist <= radius * 0.80) {
          it._shatterQueued = true;
          this._pendingEvents.push({ type: 'break', item: it, relSpeed: 12, mode: 'glass', reason: 'tnt_blast' });
        } else if (isCore && (it.hp || 1) <= 1) {
          it._shatterQueued = true;
          const mode = isGlass ? 'glass' : isGold ? 'gold' : kind === 'woodBox' || kind === 'woodBeam' ? 'wood' : 'block';
          this._pendingEvents.push({ type: 'break', item: it, relSpeed: 12, mode, reason: 'tnt_blast' });
        } else if (isCore) {
          // Multi-HP wood/stone/gold blocks take 1 real HP of blast damage + strong physical launch!
          it.hp = Math.max(1, it.hp - 1);
          it.hitFlash = 0.16;
          it.body.applyImpulse(new CANNON.Vec3(dx * inv * 10.5 * falloff, (dy * inv + 0.55) * 9.5 * falloff, dz * inv * 6.5 * falloff));
        } else {
          // Outer shock ring pushes physically without teleport-destroying intact blocks!
          it.body.applyImpulse(new CANNON.Vec3(dx * inv * 9.0 * falloff, (dy * inv + 0.52) * 7.8 * falloff, dz * inv * 5.8 * falloff));
        }
      }
    }
    this._wakeNearby(wp, radius + 0.55);
    this._wakeUnsupportedBodies();
    if (isTnt && this.callbacks.onTntDetonated) this.callbacks.onTntDetonated();
    if (this.callbacks.onSound) this.callbacks.onSound('boom', 1.0);
    if (this.callbacks.onHaptic) this.callbacks.onHaptic('blast');
  }

  _handleBallItemImpact(pr, item, relSpeed) {
    if (!pr || !item || item.removed || item.cleared || item._shatterQueued) return false;
    const dedupKey = `${pr.id}:${item.id}:${this._physicsStepSeq}`;
    if (this._stepImpactDedup.has(dedupKey)) return false;
    this._stepImpactDedup.add(dedupKey);

    item.disturbed = true;
    const isMega = pr.booster === 'mega';
    const isStar = pr.booster === 'star';
    const lo = pr.loadoutSnapshot || this.loadout || resolveArcadeBallLoadout();
    this._wakeNearby(pr.body.position, isMega || isStar ? 1.8 : 1.35);

    if (!pr.booster && !pr.pulseUsed && lo.impactRadius > 0 && lo.impactImpulse > 0) {
      pr.pulseUsed = true;
      this._triggerBallPulse(pr.body.position, lo.impactRadius, lo.impactImpulse, lo.trailHex);
    }
    if (isMega) {
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    }

    const kind = item.cfg.kind;
    const isGlass = kind === 'jamJar' || kind === 'jarTall' || kind === 'jarWide' || kind === 'jarRound';
    const isWood = kind === 'woodBox' || kind === 'woodBeam';
    const isCan = kind === 'can' || kind === 'coneCan';
    const isStone = kind === 'waveBlock';
    const isTnt = kind === 'tntBarrel';
    const isGold = kind === 'goldTarget';

    if (isTnt) {
      if (relSpeed >= 3.4) {
        item._shatterQueued = true;
        this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'tnt', reason: 'ball_tnt' });
      } else if (relSpeed >= 1.4 && this.callbacks.onSound) {
        this.callbacks.onSound('wood', Math.min(0.8, relSpeed / 8));
      }
      return true;
    }

    if (isMega || isStar) {
      if (item.hp <= 2 || isMega) {
        item._shatterQueued = true;
        const mode = isGlass ? 'glass' : isGold ? 'gold' : isWood ? 'wood' : 'block';
        this._pendingEvents.push({ type: 'break', item, relSpeed: Math.max(12, relSpeed), mode, reason: isMega ? 'mega_break' : 'star_break' });
      } else {
        item.hp = Math.max(1, item.hp - 1);
        item.hitFlash = 0.16;
      }
      return true;
    }

    if (isGlass) {
      if (relSpeed >= 4.2) {
        item._shatterQueued = true;
        this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'glass', reason: 'ball_glass' });
      } else if (relSpeed >= 1.2 && this.callbacks.onSound) {
        this.callbacks.onSound('glassHit', Math.min(1, relSpeed / 6));
      }
      return true;
    }

    if (relSpeed >= 4.8 && item.hitCooldown <= 0) {
      const powerMult = lo.powerMult || 1.0;
      const breakThreshold = Math.max(7.2, 11.2 / Math.sqrt(powerMult));
      const hpDamage = powerMult >= 1.45 && relSpeed >= 10.2 ? 2 : 1;
      const matMode = isGold ? 'gold' : isWood ? 'wood' : isStone ? 'stone' : 'block';
      if (item.maxHp >= 2 && item.hp > hpDamage) {
        item.hp = Math.max(1, item.hp - hpDamage);
        item.hitCooldown = 0.20;
        this._pendingEvents.push({ type: 'chip', item, relSpeed, mode: matMode });
      } else if (isGold) {
        item._shatterQueued = true;
        this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'gold', reason: 'ball_gold' });
      } else if ((isWood || isStone) && relSpeed >= breakThreshold) {
        item._shatterQueued = true;
        this._pendingEvents.push({ type: 'break', item, relSpeed, mode: matMode, reason: 'ball_break' });
      } else if (!isWood && !isStone && item.maxHp >= 2) {
        item._shatterQueued = true;
        this._pendingEvents.push({ type: 'break', item, relSpeed, mode: 'block', reason: 'ball_break' });
      }
    } else if (relSpeed >= 1.8 && this.callbacks.onSound) {
      this.callbacks.onSound(isWood ? 'wood' : isCan ? 'can' : 'block', Math.min(1, relSpeed / 10));
    }
    return true;
  }

  _spawnProjectile(muzzle, vel, boosterType = null, yaw = 0) {
    const isMega = boosterType === 'mega';
    const isRocket = boosterType === 'rocket';
    const isStar = boosterType === 'star';
    const lo = this.loadout || resolveArcadeBallLoadout();
    const geo = isMega ? this.megaBallGeo : isRocket ? this.rocketBallGeo : isStar ? this.starBallGeo : this.ballGeo;
    const mat = isMega ? this.megaBallMat : isRocket ? this.rocketBallMat : isStar ? this.starBallMat : this.ballMat;
    const radius = isMega ? 0.265 : isRocket ? 0.174 : isStar ? 0.162 : lo.radius;
    const mass = isMega ? 7.8 * Math.min(1.25, lo.powerMult) : isRocket ? 2.6 : isStar ? 4.0 * Math.min(1.25, lo.powerMult) : lo.mass;

    const mesh = new THREE.Mesh(geo, mat);
    if (!isMega && !isRocket && !isStar) {
      mesh.scale.setScalar(radius / BASE_BALL_RADIUS);
    }
    mesh.position.copy(muzzle);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const physMat = !boosterType && lo.specialEffect === 'ricochet' ? this.matRicochetBall : this.matBall;
    const projId = `proj_${++this._projectileSeq}`;
    const body = new CANNON.Body({
      mass,
      material: physMat,
      shape: new CANNON.Sphere(radius),
      position: new CANNON.Vec3(muzzle.x, muzzle.y, muzzle.z),
      // linearDamping: 0 guarantees exact sub-millimeter match with solveArcadeVelocity discrete semi-implicit Euler!
      linearDamping: 0,
      angularDamping: 0.05,
    });
    body.velocity.set(vel.x, vel.y, vel.z);
    body.angularVelocity.set(-14, -yaw * 6, 0);
    body.userData = { type: 'ball', projId, booster: boosterType, ballId: lo.ballId };
    const projEntry = {
      id: projId,
      mesh,
      body,
      radius,
      mass,
      physMat,
      booster: boosterType,
      loadoutSnapshot: { ...lo },
      exploded: false,
      pulseUsed: false,
      age: 0,
      groundTime: 0,
      splashed: false,
      trailAcc: 0,
      trailHex: isRocket ? 0xff5a1f : isMega ? 0xffd238 : isStar ? 0x4bf0ff : (lo.trailHex || 0x3da8ff),
    };

    // Native cannon-es collision listener remains active for slow rolling contacts (deduplicated against CCD!)
    body.addEventListener('collide', (ev) => {
      const ud = ev.body.userData;
      if (isRocket && !projEntry.exploded) {
        projEntry.exploded = true;
        this._triggerExplosion(body.position, 1.55);
        body.userData._expire = true;
        return;
      }
      if (ud && (ud.type === 'shield' || ud.type === 'pillar' || ud.type === 'anchor') && this.callbacks.onSound) {
        this.callbacks.onSound(ud.type === 'shield' ? 'can' : 'block', 0.85);
      }
      if (ud && ud.type === 'item' && ud.item) {
        const relSpeed = Math.abs(ev.contact.getImpactVelocityAlongNormal());
        this._handleBallItemImpact(projEntry, ud.item, relSpeed);
      }
    });
    this.world.addBody(body);
    this.projectiles.push(projEntry);
  }

  _fireResolvedAim(res) {
    if (!res) return false;
    const booster = this.armedBooster;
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
      [-0.115, 0, 0.115].forEach((ang) => {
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

  fireAtClientPoint(clientX, clientY) {
    this._hideTrajectoryPreview();
    const booster = this.armedBooster;
    if (!this.ready || this.paused || this.outcome || this.fireCooldown > 0) return false;
    if (!booster && this.ballsLeft <= 0) return false;
    const res = this._solveClientAim(clientX, clientY);
    return this._fireResolvedAim(res);
  }

  fireAtWorldPoint(x, y, z = 0) {
    this._hideTrajectoryPreview();
    const booster = this.armedBooster;
    if (!this.ready || this.paused || this.outcome || this.fireCooldown > 0) return false;
    if (!booster && this.ballsLeft <= 0) return false;
    const target = new THREE.Vector3(x, y, z);
    const launchSpeed = this._getActiveLaunchSpeed(booster);
    let sol = solveVelocity(CANNON_POS, target, launchSpeed, GRAVITY);
    let muzzle = this._computeMuzzlePos(sol.yaw, sol.pitch);
    for (let iter = 0; iter < 3; iter++) {
      sol = solveVelocity(muzzle, target, launchSpeed, GRAVITY);
      muzzle = this._computeMuzzlePos(sol.yaw, sol.pitch);
    }
    sol = solveVelocity(muzzle, target, launchSpeed, GRAVITY);
    return this._fireResolvedAim({ target, muzzle, sol });
  }

  _emitHud() {
    if (!this.levelCfg || !this.callbacks.onHudUpdate) return;
    const remaining = this.targetRegistry
      ? this.targetRegistry.remainingCount
      : this.items.filter((it) => it.isTarget !== false && !it.cleared).length;
    const total = this.targetRegistry ? this.targetRegistry.totalTargets : this.items.length;
    this.callbacks.onHudUpdate({
      level: this.levelCfg.id,
      env: this.levelCfg.env,
      difficulty: this.levelCfg.difficulty,
      balls: this.ballsLeft,
      remaining,
      total,
    });
  }

  _bindEvents() {
    this._onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      this._pointerDown = true;
      this._lastAimClient = { x: e.clientX, y: e.clientY };
      if (this.canvas.setPointerCapture) {
        try { this.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      this.aimAtClientPoint(e.clientX, e.clientY, true);
    };
    this._onPointerMove = (e) => {
      const showLive = this._pointerDown || e.pointerType === 'mouse';
      if (showLive) this._lastAimClient = { x: e.clientX, y: e.clientY };
      this.aimAtClientPoint(e.clientX, e.clientY, showLive);
    };
    this._onPointerUp = (e) => {
      if (!this._pointerDown) return;
      this._pointerDown = false;
      this._hideTrajectoryPreview();
      // Stabilize tiny <8px finger-lift jitter on touchscreens while honoring exact taps 1:1
      let fx = e.clientX;
      let fy = e.clientY;
      if (this._lastAimClient && Math.hypot(fx - this._lastAimClient.x, fy - this._lastAimClient.y) <= 8) {
        fx = this._lastAimClient.x;
        fy = this._lastAimClient.y;
      }
      this.fireAtClientPoint(fx, fy);
    };
    this._onPointerCancel = () => {
      this._pointerDown = false;
      this._hideTrajectoryPreview();
    };
    this._onPointerLeave = (e) => {
      if (!this._pointerDown && e.pointerType === 'mouse') {
        this._hideTrajectoryPreview();
      }
    };
    this._onResize = () => this.handleResize();
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointercancel', this._onPointerCancel);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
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

  _stepKinematics(fixedDt) {
    this._simTime += fixedDt;
    const t = this._simTime;

    // 1. Oscillating kinematic islands / rafts + attached hulls (track prevCx/Y/Z for moving CCD!)
    for (let i = 0; i < this.movingTables.length; i++) {
      const mt = this.movingTables[i];
      const mv = mt.cfg.move;
      const ang = t * (mv.speed || 1.15) + (mv.phase || 0);
      const off = Math.sin(ang) * (mv.amp || 0.9);
      const vel = Math.cos(ang) * (mv.amp || 0.9) * (mv.speed || 1.15);
      const vx = mv.axis === 'y' ? 0 : vel;
      const vy = mv.axis === 'y' ? vel : 0;

      const nextX = mv.axis === 'y' ? mt.baseX : mt.baseX + off;
      const nextY = mv.axis === 'y' ? mt.baseY + off : mt.baseY;
      const dx = nextX - mt.curX;
      const dy = nextY - mt.curY;
      const prevX = mt.curX;
      const prevY = mt.curY;

      mt.curX = nextX;
      mt.curY = nextY;

      mt.group.position.set(nextX - mt.baseX, nextY - mt.baseY, 0);
      mt.body.position.set(nextX, nextY - mt.deckH / 2, mt.baseZ);
      mt.body.velocity.set(vx, vy, 0);

      mt.staticBox.x = nextX;
      mt.staticBox.yTop = nextY;
      mt.collider.prevCx = mt.collider.cx;
      mt.collider.prevCy = mt.collider.cy;
      mt.collider.prevCz = mt.collider.cz;
      mt.collider.cx = nextX;
      mt.collider.cy = nextY - mt.deckH / 2;
      mt.collider.vx = vx;
      mt.collider.vy = vy;
      mt.collider.vz = 0;

      if (mt.extraParts) {
        for (let p = 0; p < mt.extraParts.length; p++) {
          const ep = mt.extraParts[p];
          ep.colliderEntry.prevCx = ep.colliderEntry.cx;
          ep.colliderEntry.prevCy = ep.colliderEntry.cy;
          ep.colliderEntry.prevCz = ep.colliderEntry.cz;
          const ecx = nextX + ep.offX;
          const ecy = nextY + ep.offY;
          const ecz = mt.baseZ + ep.offZ;
          ep.body.position.set(ecx, ecy, ecz);
          ep.body.velocity.set(vx, vy, 0);
          ep.colliderEntry.cx = ecx;
          ep.colliderEntry.cy = ecy;
          ep.colliderEntry.cz = ecz;
          ep.colliderEntry.vx = vx;
          ep.colliderEntry.vy = vy;
          ep.colliderEntry.vz = 0;
        }
      }

      // Carry intact stacks riding cleanly above this moving platform so they glide without drifting off!
      const halfW = mt.cfg.w * 0.5 + 0.14;
      const halfD = mt.cfg.d * 0.5 + 0.14;
      for (let j = 0; j < this.items.length; j++) {
        const it = this.items[j];
        if (it.removed || it.cleared || it.disturbed) continue;
        const bp = it.body.position;
        if (
          Math.abs(bp.x - prevX) <= halfW &&
          Math.abs(bp.z - mt.baseZ) <= halfD &&
          bp.y >= prevY - 0.08
        ) {
          bp.x += dx;
          bp.y += dy;
          it.mesh.position.set(bp.x, bp.y, bp.z);
        }
      }
    }

    // 2. Patrolling kinematic Egyptian bronze-gold shield gates (track prevCx/Y/Z for moving CCD!)
    for (let i = 0; i < this.movingShields.length; i++) {
      const ms = this.movingShields[i];
      const sc = ms.cfg;
      const ang = t * (sc.speed || 1.55) + (sc.phase || 0);
      const off = Math.sin(ang) * (sc.amp || 1.2);
      const vel = Math.cos(ang) * (sc.amp || 1.2) * (sc.speed || 1.55);
      const vx = sc.axis === 'y' ? 0 : vel;
      const vy = sc.axis === 'y' ? vel : 0;
      const nx = sc.axis === 'y' ? ms.baseX : ms.baseX + off;
      const ny = sc.axis === 'y' ? ms.baseY + off : ms.baseY;
      ms.body.position.set(nx, ny, ms.baseZ);
      ms.body.velocity.set(vx, vy, 0);
      ms.mesh.position.set(nx, ny, ms.baseZ);
      ms.collider.prevCx = ms.collider.cx;
      ms.collider.prevCy = ms.collider.cy;
      ms.collider.prevCz = ms.collider.cz;
      ms.collider.cx = nx;
      ms.collider.cy = ny;
      ms.collider.vx = vx;
      ms.collider.vy = vy;
      ms.collider.vz = 0;
    }
  }

  _stepPhysicsWithCCD(fixedDt) {
    this._physicsStepSeq += 1;
    this._stepImpactDedup.clear();

    // Sync prev positions of static colliders before kinematics updates moving ones
    this._stepKinematics(fixedDt);

    // Build complete OBB candidate list once per step when any projectile is airborne
    const ccdResolved = new Map();
    if (this.projectiles.length > 0) {
      const candidates = [];
      for (let i = 0; i < this.staticColliders.length; i++) {
        candidates.push(this.staticColliders[i]);
      }
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if (it.removed || it.cleared) continue;
        const bp = it.body.position;
        const bq = it.body.quaternion;
        const bv = it.body.velocity;
        candidates.push({
          id: it.id,
          cx: bp.x,
          cy: bp.y,
          cz: bp.z,
          prevCx: bp.x - bv.x * fixedDt,
          prevCy: bp.y - bv.y * fixedDt,
          prevCz: bp.z - bv.z * fixedDt,
          hx: it.cfg.w * 0.5,
          hy: it.cfg.h * 0.5,
          hz: it.cfg.d * 0.5,
          qx: bq.x,
          qy: bq.y,
          qz: bq.z,
          qw: bq.w,
          vx: bv.x,
          vy: bv.y,
          vz: bv.z,
          kind: 'item',
          itemRef: it,
          material: it.body.material,
          body: it.body,
        });
      }

      for (let p = 0; p < this.projectiles.length; p++) {
        const pr = this.projectiles[p];
        if (pr.body.userData._expire) continue;

        let pos = { x: pr.body.position.x, y: pr.body.position.y, z: pr.body.position.z };
        let vel = { x: pr.body.velocity.x, y: pr.body.velocity.y + GRAVITY * fixedDt, z: pr.body.velocity.z };
        let angVel = { x: pr.body.angularVelocity.x, y: pr.body.angularVelocity.y, z: pr.body.angularVelocity.z };
        let remFrac = 1.0;
        let hitAny = false;
        const ignored = new Set();

        for (let bounce = 0; bounce < 2 && remFrac > 0.01; bounce++) {
          const dtSub = fixedDt * remFrac;
          const p1 = { x: pos.x + vel.x * dtSub, y: pos.y + vel.y * dtSub, z: pos.z + vel.z * dtSub };
          const hit = sweepSphereColliders(pos, p1, pr.radius, candidates, ignored);
          if (!hit) {
            if (hitAny) pos = p1;
            break;
          }

          hitAny = true;
          if (pr.booster === 'rocket' && !pr.exploded) {
            pr.exploded = true;
            this._triggerExplosion(hit.contactPoint, 1.55);
            pr.body.userData._expire = true;
            pos = hit.centerAtHit;
            vel = { x: 0, y: 0, z: 0 };
            break;
          }

          const obb = hit.obb;
          const pairKey = `${pr.physMat.name}|${(obb.material || this.matDefault).name}`;
          const props = this.contactMatProps.get(pairKey) || { restitution: 0.25, friction: 0.30 };
          const isDynamic = obb.kind === 'item' && obb.itemRef;

          const imp = resolveSweptCollisionImpulse({
            ballVel: vel,
            ballAngVel: angVel,
            ballRadius: pr.radius,
            ballMass: pr.mass,
            hit,
            targetBody: isDynamic ? obb.body : null,
            targetVel: isDynamic ? null : { x: obb.vx || 0, y: obb.vy || 0, z: obb.vz || 0 },
            restitution: props.restitution,
            friction: props.friction,
          });

          if (isDynamic) {
            const it = obb.itemRef;
            it.disturbed = true;
            it.body.wakeUp();
            if (imp.dynamicImpulse) {
              it.body.applyImpulse(
                new CANNON.Vec3(imp.dynamicImpulse.x, imp.dynamicImpulse.y, imp.dynamicImpulse.z),
                new CANNON.Vec3(imp.dynamicRelPoint.x, imp.dynamicRelPoint.y, imp.dynamicRelPoint.z)
              );
            }
            pr.body.position.set(imp.nextPos.x, imp.nextPos.y, imp.nextPos.z);
            this._handleBallItemImpact(pr, it, imp.relImpactSpeed);
          } else if (this.callbacks.onSound) {
            this.callbacks.onSound(obb.kind === 'shield' ? 'can' : 'block', Math.min(1, imp.relImpactSpeed / 14));
          }

          pos = imp.nextPos;
          vel = imp.nextVel;
          angVel = imp.nextAngVel;
          remFrac *= Math.max(0, 1 - hit.toi);
          if (obb.id) ignored.add(obb.id);
        }

        if (hitAny) {
          // Temporarily mask CCD-resolved projectile so native solver does not double-resolve or tunnel
          pr.body.collisionResponse = false;
          pr.body.collisionFilterMask = 0;
          ccdResolved.set(pr, { pos, vel, angVel });
        }
      }
    }

    this.world.step(fixedDt);

    // Restore exact CCD-resolved projectile state cleanly after native rigid-body step
    ccdResolved.forEach((res, pr) => {
      pr.body.collisionResponse = true;
      pr.body.collisionFilterMask = -1;
      pr.body.position.set(res.pos.x, res.pos.y, res.pos.z);
      pr.body.velocity.set(res.vel.x, res.vel.y, res.vel.z);
      pr.body.angularVelocity.set(res.angVel.x, res.angVel.y, res.angVel.z);
    });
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

    const aimLerp = 1 - Math.exp(-26 * dt);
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

    // Controlled damped camera impact shake (TNT / Rocket / Mega)
    if (this.shakeIntensity > 0.002) {
      this.shakeIntensity *= Math.exp(-14 * dt);
      this.camera.position.set(
        BASE_CAM_POS.x + (Math.random() - 0.5) * this.shakeIntensity,
        BASE_CAM_POS.y + (Math.random() - 0.5) * this.shakeIntensity * 0.85,
        BASE_CAM_POS.z
      );
      this.camera.lookAt(BASE_CAM_LOOK);
    } else if (this.shakeIntensity > 0) {
      this.shakeIntensity = 0;
      this.camera.position.copy(BASE_CAM_POS);
      this.camera.lookAt(BASE_CAM_LOOK);
    }

    this.rippleRings.forEach(({ ring, mat, phase }) => {
      const u = (this.elapsed * 0.42 + phase) % 1;
      ring.scale.set(0.9 + u * 2.6, 0.9 + u * 2.6, 1);
      mat.opacity = (1 - u) * 0.5;
    });

    if (!this.paused && this.levelCfg) {
      this._accumulator += dt;
      let steps = 0;
      while (this._accumulator >= FIXED_DT && steps < 3) {
        this._stepPhysicsWithCCD(FIXED_DT);
        this._accumulator -= FIXED_DT;
        steps += 1;
      }

      // Live-update trajectory preview if holding aim on a moving-platform / patrolling-shield stage!
      if ((this._pointerDown || (this.trajGroup && this.trajGroup.visible)) && this._lastAimClient && !this.outcome) {
        if (this.movingTables.length > 0 || this.movingShields.length > 0 || this._pointerDown) {
          this.aimAtClientPoint(this._lastAimClient.x, this._lastAimClient.y, true);
        }
      }

      // Process staggered TNT chain-reaction blasts cleanly inside the engine loop
      if (this._chainBlasts.length > 0) {
        for (let i = this._chainBlasts.length - 1; i >= 0; i--) {
          const cb = this._chainBlasts[i];
          cb.timer -= dt;
          if (cb.timer <= 0) {
            this._chainBlasts.splice(i, 1);
            if (!cb.item.removed && !cb.item.cleared && !cb.item._shatterQueued) {
              cb.item._shatterQueued = true;
              this._pendingEvents.push({ type: 'break', item: cb.item, relSpeed: 14, mode: 'tnt', reason: 'tnt_chain' });
            }
          }
        }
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

        // Animated TNT fuse ember flicker & Golden Relic jewel shimmer
        if (it.mesh.userData.sparkMesh) {
          const s = 0.8 + Math.sin(this.elapsed * 22 + it.idx) * 0.35;
          it.mesh.userData.sparkMesh.scale.setScalar(s);
          it.mesh.userData.sparkMesh.rotation.y += dt * 7;
        } else if (it.mesh.userData.jewelMesh) {
          it.mesh.userData.jewelMesh.rotation.y += dt * 2.2;
        }

        // Tactile hit-punch animation for multi-HP oak/maple/stone/gold blocks
        if (it.hitFlash > 0) {
          it.hitFlash = Math.max(0, it.hitFlash - dt);
          const punch = 1.0 - Math.sin((it.hitFlash / 0.16) * Math.PI) * 0.08;
          it.mesh.scale.copy(it.baseScale).multiplyScalar(punch);
        }

        const kind = it.cfg.kind;
        if ((kind === 'jamJar' || kind === 'jarTall' || kind === 'jarWide' || kind === 'jarRound') && !it.shattered && !it.cleared && !it._shatterQueued && it.body.sleepState !== CANNON.Body.SLEEPING) {
          const upY = 1 - 2 * (bq.x * bq.x + bq.z * bq.z);
          // Require genuine tip + real movement/drop so minor shockwave tremors never auto-shatter standing jars!
          if (upY < 0.16 && (it.body.velocity.lengthSquared() > 1.2 || (it.initialY - bp.y) > 0.30)) {
            it._shatterQueued = true;
            this._pendingEvents.push({ type: 'break', item: it, relSpeed: 7.0, mode: 'glass', reason: 'topple_glass' });
          }
        }

        if (!it.cleared && (bp.y < CLEAR_Y || Math.abs(bp.x) > 7.5 || bp.y > 14)) {
          this._markItemCleared(it, 'out_of_bounds');
          clearedDelta = true;
          this._wakeNearby(bp, 1.35);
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
              this._markItemCleared(it, 'ground_fade');
              this.stageGroup.remove(it.mesh);
              this.world.removeBody(it.body);
              clearedDelta = true;
            }
          }
        }
      }

      // Flush any events queued during this frame's topple check before evaluating victory!
      if (this._pendingEvents.length > 0) {
        const lateBatch = this._pendingEvents.splice(0, this._pendingEvents.length);
        for (let s = 0; s < lateBatch.length; s++) {
          this._processEvent(lateBatch[s]);
          if (lateBatch[s].type === 'break') clearedDelta = true;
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
          if (pr.trailAcc >= 0.028) {
            pr.trailAcc = 0;
            const tHex = pr.trailHex || 0x3da8ff;
            const tMat = this._getMat(`trail_${tHex}`, () => new THREE.MeshBasicMaterial({ color: tHex, transparent: true, opacity: 0.78, depthWrite: false }));
            const tm = new THREE.Mesh(this.dropGeo, tMat);
            tm.scale.setScalar(0.42);
            tm.position.set(bp.x, bp.y, bp.z);
            this.scene.add(tm);
            this.particles.push({
              mesh: tm,
              vel: new THREE.Vector3((Math.random() - 0.5) * 0.35, 0.15, (Math.random() - 0.5) * 0.35),
              rotVel: new THREE.Vector3(0, 0, 0),
              life: 0.22,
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

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.age += dt;
        const u = Math.min(1, sw.age / sw.life);
        sw.mesh.scale.setScalar(0.6 + u * sw.maxScale);
        sw.mat.opacity = (1 - u) * 0.85;
        if (sw.age >= sw.life) {
          this.scene.remove(sw.mesh);
          sw.mesh.geometry.dispose();
          sw.mat.dispose();
          this.shockwaves.splice(i, 1);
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

      if (!this.outcome && this.targetRegistry) {
        const remaining = this.targetRegistry.remainingCount;
        const clearedCount = this.targetRegistry.destroyedCount;
        if (
          this.targetRegistry.canTriggerVictory({
            pendingEventsCount: this._pendingEvents.length,
            pendingChainBlasts: this._chainBlasts.length,
          }) &&
          this.targetRegistry.claimVictory()
        ) {
          this.outcome = 'won';
          this._hideTrajectoryPreview();
          if (this.callbacks.onHaptic) this.callbacks.onHaptic('win');
          if (this.callbacks.onWin) {
            this.callbacks.onWin({
              ballsLeft: this.ballsLeft,
              totalBalls: this.totalBalls || this.levelCfg.balls || 20,
              level: this.levelCfg.id,
              piecesSmashed: clearedCount,
              skillBonusCoins: this.skillBonusCoins,
              isSuperHard: this.levelCfg.difficulty === 'super_hard',
            });
          }
        } else if (
          remaining > 0 &&
          this.ballsLeft === 0 &&
          !this.armedBooster &&
          this.projectiles.length === 0 &&
          this._chainBlasts.length === 0 &&
          this._pendingEvents.length === 0 &&
          this.elapsed - this.lastShotTime > 1.35
        ) {
          const anyMoving = this.items.some((it) => it.isTarget !== false && !it.cleared && it.body.velocity.lengthSquared() > 0.25);
          if (!anyMoving && this.targetRegistry.claimDefeat()) {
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
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}

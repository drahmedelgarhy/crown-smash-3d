// EGYSMASH Arcade — Clean, Fast, 60Hz Three.js + cannon-es + Blender 4.0.2 GLB Engine
// Features:
//  - Exact Tap-to-Fire precision (mouse/touch hits exact tapped 3D item/point)
//  - Continuous unrestricted multi-ball fire (balls persist while rolling on table/air, vanish only on ground/splash/timeout)
//  - True fragile Glass Jam Jar shattering (only hit/hard-dropped jars shatter; neighbors stay intact!)
//  - Solid beveled Color Boxes, Wooden Boxes, Long Beams, Blue Wavy Cans, Cone-Top Pillars
//  - Real PCFSoftShadowMap on transparent ShadowMaterial catching sand/oasis shadows
//  - Animated turquoise circular water ripple rings on freshwater lagoon levels
//  - Zero-obstruction centered chunky Red-Blue-Gold Royal Cannon with muzzle flash & sparkling trail

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getArcadeLevel } from './ArcadeLevels.js';

const GRAVITY = -19.0;
const BALL_SPEED = 27.5;
const TABLE_TOP_Y = 0.0;
const GROUND_Y = -1.68; // Where fallen items bounce, land & cast soft shadows before sinking/fading
const WATER_Y = -1.18;  // Lagoon freshwater surface height
const CLEAR_Y = -0.78;  // Below pedestal top -> counts as knocked off!
const CANNON_POS = new THREE.Vector3(0, -1.52, 5.95);
const CANNON_SCALE = 0.72;
const PITCH_LOCAL_Y = 0.65;
const MUZZLE_LOCAL_LEN = 1.48;

const COLOR_HEX = {
  red: 0xe8122b,
  orange: 0xff6200,
  yellow: 0xffb300,
  green: 0x0ec236,
  blue: 0x0d68ff,
  sky: 0x56beff,
  purple: 0x7c2cf5,
  pink: 0xf729b8,
  wood: 0xd97312,
};

const COLOR_DARK = {
  red: 0x990617,
  orange: 0xb33b00,
  yellow: 0xb87400,
  green: 0x06781e,
  blue: 0x063ca3,
  sky: 0x1e84d8,
  purple: 0x4b0ca8,
  pink: 0xb30c82,
  wood: 0x8f4003,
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

  // Crisp metallic shade rims
  ctx.fillStyle = 'rgba(12, 72, 165, 0.24)';
  ctx.fillRect(0, 0, 512, 48);
  ctx.fillRect(0, 464, 512, 48);

  // Razor-sharp white sine wave ribbon around can center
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

function makePinwheelLidTex(hex) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  const colStr = '#' + hex.toString(16).padStart(6, '0');
  const stripes = 16;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fffdf8' : colStr;
    ctx.fillRect(i * sw, 0, sw + 0.6, c.height);
  }
  // Crisp sculpted metal bevel shading top & bottom rim
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, 'rgba(255,255,255,0.34)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.82, 'rgba(0,0,0,0.0)');
  g.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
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
  const slices = 16;
  for (let i = 0; i < slices; i++) {
    const a0 = (i / slices) * Math.PI * 2;
    const a1 = ((i + 1) / slices) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 260, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#fffdf8' : colStr;
    ctx.fill();
  }
  // Crisp central cap medallion
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf8';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = colStr;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBeamWoodTex() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cf7418';
  ctx.fillRect(0, 0, 1024, 256);
  for (let y = 0; y < 256; y++) {
    const wave = Math.sin(y * 0.14) * 0.5 + 0.5;
    const fine = Math.sin(y * 0.65) * 0.5 + 0.5;
    const t = wave * 0.65 + fine * 0.35;
    ctx.fillStyle = `rgba(${Math.floor(156 + t * 88)}, ${Math.floor(78 + t * 62)}, ${Math.floor(12 + t * 24)}, 0.52)`;
    ctx.fillRect(0, y, 1024, 1.5);
  }
  // Subtle horizontal plank seam line down center & shaded beveled edge borders
  ctx.fillStyle = 'rgba(72, 26, 2, 0.42)';
  ctx.fillRect(0, 125, 1024, 5);
  const edge = ctx.createLinearGradient(0, 0, 0, 256);
  edge.addColorStop(0, 'rgba(255,220,145,0.28)');
  edge.addColorStop(0.14, 'rgba(0,0,0,0.0)');
  edge.addColorStop(0.86, 'rgba(0,0,0,0.0)');
  edge.addColorStop(1, 'rgba(65,24,2,0.34)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 1024, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeJarBodyTex(hex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(hex);
  const deepBase = col.clone().multiplyScalar(0.56);
  const richMid = col.clone().multiplyScalar(0.96);
  const glowShoulder = col.clone().lerp(new THREE.Color(0xffffff), 0.05);
  const g = ctx.createLinearGradient(0, 512, 0, 0);
  // Deep saturated jewel glass base -> vivid rich candy core -> jewel shoulder collar
  g.addColorStop(0.0, '#' + deepBase.getHexString());
  g.addColorStop(0.22, '#' + richMid.getHexString());
  g.addColorStop(0.66, '#' + glowShoulder.getHexString());
  g.addColorStop(0.90, '#' + richMid.getHexString());
  g.addColorStop(1.0, '#' + deepBase.getHexString());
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
  ctx.fillStyle = '#e61c5d';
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

// ==================== EXACT NEWTONIAN BALLISTIC SOLVER ====================
function solveVelocity(origin, target, speed = BALL_SPEED, g = GRAVITY) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dz = target.z - origin.z;
  const R = Math.hypot(dx, dz);
  if (R < 1e-4) {
    return { v: new THREE.Vector3(0, speed, -0.01), yaw: 0, pitch: 0.4 };
  }
  const yaw = Math.atan2(-dx, -dz);
  const absG = Math.abs(g);
  const v2 = speed * speed;
  const a = (absG * R * R) / (2 * v2);
  const disc = R * R - 4 * a * (a + dy);
  let tanP;
  if (disc >= 0) {
    tanP = (R - Math.sqrt(disc)) / (2 * a);
  } else {
    tanP = v2 / (absG * R);
  }
  const pitch = Math.max(-0.20, Math.min(1.02, Math.atan(tanP)));
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const vh = speed * cp;
  return {
    v: new THREE.Vector3((dx / R) * vh, speed * sp, (dz / R) * vh),
    yaw,
    pitch,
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
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAniso = Math.min(8, (this.renderer.capabilities && this.renderer.capabilities.getMaxAnisotropy()) || 4);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // Locked elevated front camera matching the exact clean portrait proportions of owner's screenshots!
    this.camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.2, 60);
    this.camera.position.set(0, 2.55, 12.6);
    this.camera.lookAt(0, 1.15, 0);

    // Bright joyful 3-point lighting with crisp soft PCF ground shadow
    this.hemi = new THREE.HemisphereLight(0xdaf2ff, 0xf2c98d, 0.62);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff7e4, 1.68);
    this.sun.position.set(6.5, 11.5, 7.8);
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

    this.rim = new THREE.DirectionalLight(0x88dcff, 0.42);
    this.rim.position.set(-6, 5, -5);
    this.scene.add(this.rim);

    // Transparent Shadow Catcher Plane on the exact ground/sand floor!
    this.shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ opacity: 0.24, color: 0x3b2c1a })
    );
    this.shadowFloor.rotation.x = -Math.PI / 2;
    this.shadowFloor.position.y = GROUND_Y + 0.01;
    this.shadowFloor.receiveShadow = true;
    this.scene.add(this.shadowFloor);

    // Water ripple rings group (shown only on freshwater lagoon levels!)
    this.rippleGroup = new THREE.Group();
    this.rippleRings = [];
    this.scene.add(this.rippleGroup);

    // Cannon-es Physics World with material-specific physical behavior!
    this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, GRAVITY, 0) });
    this.world.allowSleep = true;
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.solver.iterations = 10;

    this.matDefault = new CANNON.Material('def');
    this.matBall = new CANNON.Material('ball');
    this.matGlass = new CANNON.Material('glass'); // Zero rubber bounce, fragile!
    this.matWood = new CANNON.Material('wood');   // Solid heavy timber, splinters under extreme hit
    this.matCan = new CANNON.Material('can');     // Light hollow metal, lively spin & bounce
    this.matBlock = new CANNON.Material('block'); // Rubberized painted toy block, tumbles & flies

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matDefault, this.matGlass, { friction: 0.48, restitution: 0.02 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matGlass, this.matGlass, { friction: 0.46, restitution: 0.02 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matGlass, { friction: 0.20, restitution: 0.02 }));

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matDefault, this.matWood, { friction: 0.62, restitution: 0.08 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matWood, this.matWood, { friction: 0.64, restitution: 0.08 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matWood, { friction: 0.30, restitution: 0.14 }));

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matDefault, this.matCan, { friction: 0.50, restitution: 0.14 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matCan, this.matCan, { friction: 0.52, restitution: 0.12 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matCan, { friction: 0.24, restitution: 0.26 }));

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matDefault, this.matBlock, { friction: 0.56, restitution: 0.12 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBlock, this.matBlock, { friction: 0.58, restitution: 0.10 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matBlock, { friction: 0.28, restitution: 0.24 }));

    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matWood, this.matBlock, { friction: 0.58, restitution: 0.10 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matCan, this.matBlock, { friction: 0.52, restitution: 0.14 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(this.matBall, this.matDefault, { friction: 0.35, restitution: 0.40 }));

    // Static invisible sand/ground catching fallen items & balls!
    this.groundBody = new CANNON.Body({
      mass: 0,
      material: this.matDefault,
      shape: new CANNON.Plane(),
      position: new CANNON.Vec3(0, GROUND_Y, 0),
    });
    this.groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(this.groundBody);

    // High-res PBR texture & material cache with anisotropy
    const tl = new THREE.TextureLoader();
    this.wavyCanTex = makeWavyCanTex();
    this.wavyCanTex.anisotropy = this.maxAniso;
    this.royalBallTex = makeRoyalBallTex();
    this.royalBallTex.anisotropy = this.maxAniso;

    this.woodTex = tl.load('./assets/arcade/tex_wood_diff.jpg');
    this.woodTex.colorSpace = THREE.SRGBColorSpace;
    this.woodTex.wrapS = THREE.RepeatWrapping;
    this.woodTex.wrapT = THREE.RepeatWrapping;
    this.woodTex.anisotropy = this.maxAniso;

    this.woodBump = tl.load('./assets/arcade/tex_wood_bump.png');
    this.woodBump.wrapS = THREE.RepeatWrapping;
    this.woodBump.wrapT = THREE.RepeatWrapping;
    this.woodBump.anisotropy = this.maxAniso;

    this.beamWoodTex = makeBeamWoodTex();
    this.beamWoodTex.anisotropy = this.maxAniso;

    this.jarBodyTexCache = new Map();
    this.jarLidTexCache = new Map();
    this.jarTopTexCache = new Map();
    this.matCache = new Map();

    // Shared particle geometries
    this.shardGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.woodChipGeo = new THREE.BoxGeometry(0.16, 0.05, 0.08);
    this.dropGeo = new THREE.SphereGeometry(0.085, 8, 6);
    this.ballGeo = new THREE.SphereGeometry(0.20, 24, 18);
    this.ballMat = new THREE.MeshStandardMaterial({
      map: this.royalBallTex,
      roughness: 0.20,
      metalness: 0.14,
      envMapIntensity: 0.85,
    });

    // Runtime containers
    this.stageGroup = new THREE.Group();
    this.scene.add(this.stageGroup);
    this.items = [];
    this.staticBodies = [];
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

    // Level state
    this.levelCfg = null;
    this.ballsLeft = 0;
    this.outcome = null; // null | 'won' | 'lost'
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
    this._pendingShatters = [];
    this._supportCheckTimer = 0;
    this.aimTargetYaw = 0;
    this.aimTargetPitch = 0.22;
    this._pointerDown = false;
    this.world.solver.iterations = 14;

    this._bindEvents();
    this.handleResize();
    this._loadAllGLBs();
    this._loop(performance.now());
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
      ['woodBox', 'arcade_wood_box.glb'],
      ['beam', 'arcade_beam.glb'],
      ['jamJar', 'arcade_jam_jar.glb'],
      ['jarTall', 'arcade_jar_tall.glb'],
      ['jarPillar', 'arcade_jar_pillar.glb'],
      ['cannon', 'arcade_cannon.glb'],
    ];
    let done = 0;
    files.forEach(([key, file]) => {
      loader.load(`./assets/arcade/${file}`, (gltf) => {
        this.assets[key] = gltf.scene;
        if (key === 'cannon') {
          const c = gltf.scene.clone(true);
          c.rotation.y = Math.PI; // Blender -Y muzzle -> +Z in Three -> rotate PI to point -Z!
          c.traverse((o) => {
            if (o.isMesh) {
              o.castShadow = true;
              o.receiveShadow = true;
              if (o.material) {
                const n = o.material.name || '';
                if (n.includes('Gold')) {
                  o.material = new THREE.MeshStandardMaterial({ color: 0xffc618, metalness: 0.86, roughness: 0.22, envMapIntensity: 1.05 });
                } else if (n.includes('Red')) {
                  o.material = new THREE.MeshStandardMaterial({ color: 0xd9121e, metalness: 0.14, roughness: 0.20, envMapIntensity: 0.58 });
                } else if (n.includes('Blue')) {
                  o.material = new THREE.MeshStandardMaterial({ color: 0x0b6cff, metalness: 0.16, roughness: 0.20, envMapIntensity: 0.58 });
                } else if (n.includes('Bore')) {
                  o.material = new THREE.MeshBasicMaterial({ color: 0x0a0a16 });
                }
              }
            }
          });
          this.cannonRoot.add(c);
          this.cannonYaw = c.getObjectByName('Cannon_Yaw');
          this.cannonPitch = c.getObjectByName('Cannon_Pitch');
          this.cannonBarrel = c.getObjectByName('Cannon_Barrel');
          if (this.cannonPitch) this.cannonPitch.rotation.x = -0.22;
        }
        done += 1;
        if (done === files.length) {
          this.ready = true;
          if (this._pendingLevel !== null) {
            const pending = this._pendingLevel;
            this._pendingLevel = null;
            this.loadLevel(pending);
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

  _getJarBodyTex(hex) {
    if (!this.jarBodyTexCache.has(hex)) this.jarBodyTexCache.set(hex, makeJarBodyTex(hex));
    return this.jarBodyTexCache.get(hex);
  }

  _getJarLidTex(hex) {
    if (!this.jarLidTexCache.has(hex)) {
      const t = makePinwheelLidTex(hex);
      t.anisotropy = this.maxAniso;
      this.jarLidTexCache.set(hex, t);
    }
    return this.jarLidTexCache.get(hex);
  }

  _getJarTopTex(hex) {
    if (!this.jarTopTexCache.has(hex)) {
      const t = makePinwheelTopTex(hex);
      t.anisotropy = this.maxAniso;
      this.jarTopTexCache.set(hex, t);
    }
    return this.jarTopTexCache.get(hex);
  }

  _buildTableMesh(t, env) {
    const g = new THREE.Group();
    const isPurple = t.theme === 'purple' || env === 'lagoon';
    const deckMat = this._getMat(isPurple ? 'tbl_purple' : 'tbl_wood', () =>
      new THREE.MeshStandardMaterial({
        color: isPurple ? 0x8d2cf0 : 0xd47118,
        roughness: 0.34,
        metalness: 0.08,
        envMapIntensity: 0.65,
      })
    );
    const rimMat = this._getMat('tbl_gold', () =>
      new THREE.MeshStandardMaterial({
        color: 0xffc61c,
        roughness: 0.24,
        metalness: 0.62,
        envMapIntensity: 1.0,
      })
    );
    const creamTopMat = this._getMat('tbl_cream', () =>
      new THREE.MeshStandardMaterial({
        color: 0xffebd0,
        roughness: 0.45,
        metalness: 0.04,
      })
    );

    const deckH = 0.22;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(t.w, deckH, t.d), deckMat);
    deck.position.set(0, -deckH / 2, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.14, 0.085, t.d + 0.14), rimMat);
    trim.position.set(0, -0.042, 0);
    trim.castShadow = true;
    trim.receiveShadow = true;
    g.add(trim);

    const inlay = new THREE.Mesh(new THREE.BoxGeometry(t.w - 0.18, 0.025, t.d - 0.18), creamTopMat);
    inlay.position.set(0, -0.008, 0);
    inlay.receiveShadow = true;
    g.add(inlay);

    // Tapered central pedestal column dipping straight down into sand / freshwater lagoon!
    const pedBottomY = env === 'lagoon' ? WATER_Y - 0.1 : GROUND_Y;
    const pedH = Math.max(0.8, -deckH - pedBottomY);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, pedH, 20), deckMat);
    ped.position.set(0, -deckH - pedH / 2, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    g.add(ped);

    // Decorative gold foot collar right on ground/sand
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.40, 0.16, 20), rimMat);
    collar.position.set(0, pedBottomY + 0.08, 0);
    collar.castShadow = true;
    collar.receiveShadow = true;
    g.add(collar);

    g.position.set(t.x, t.y, t.z);
    return g;
  }

  _buildRippleRings(tables) {
    while (this.rippleGroup.children.length) {
      this.rippleGroup.remove(this.rippleGroup.children[0]);
    }
    this.rippleRings = [];
    if (!this.levelCfg || this.levelCfg.env !== 'lagoon') return;
    tables.forEach((t, ti) => {
      for (let r = 0; r < 2; r++) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xdffeff,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 32), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(t.x, WATER_Y + 0.02, t.z);
        this.rippleGroup.add(ring);
        this.rippleRings.push({ ring, mat: ringMat, phase: r * 0.5 + ti * 0.25 });
      }
    });
  }

  _clearLevel() {
    while (this.stageGroup.children.length) {
      this.stageGroup.remove(this.stageGroup.children[0]);
    }
    this.items.forEach((it) => {
      this.world.removeBody(it.body);
    });
    this.items = [];
    this.staticBodies.forEach((b) => this.world.removeBody(b));
    this.staticBodies = [];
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
    this._pendingShatters = [];
    this._supportCheckTimer = 0;
  }

  loadLevel(levelNum) {
    if (!this.ready) {
      this._pendingLevel = levelNum;
      return;
    }
    this._clearLevel();
    const cfg = getArcadeLevel(levelNum);
    this.levelCfg = cfg;
    this.ballsLeft = cfg.balls;

    // Adjust subtle shadow tint per environment
    const sMat = this.shadowFloor.material;
    if (cfg.env === 'lagoon') {
      sMat.opacity = 0.09;
      sMat.color.setHex(0x0b4c78);
    } else if (cfg.env === 'beach') {
      sMat.opacity = 0.26;
      sMat.color.setHex(0x70481e);
    } else if (cfg.env === 'alpine') {
      sMat.opacity = 0.18;
      sMat.color.setHex(0x5f7da8);
    } else {
      sMat.opacity = 0.22;
      sMat.color.setHex(0x526b8c);
    }

    // Build static tables
    cfg.tables.forEach((t) => {
      this.stageGroup.add(this._buildTableMesh(t, cfg.env));
      const b = new CANNON.Body({
        mass: 0,
        material: this.matDefault,
        shape: new CANNON.Box(new CANNON.Vec3(t.w / 2, 0.11, t.d / 2)),
        position: new CANNON.Vec3(t.x, t.y - 0.11, t.z),
      });
      this.world.addBody(b);
      this.staticBodies.push(b);
    });
    this._buildRippleRings(cfg.tables);

    // Build all destructible / knockable pieces from real Blender 4.0.2 GLBs with authentic material physics!
    cfg.pieces.forEach((p, idx) => {
      const obj = this._createPieceMesh(p);
      obj.position.set(p.x, p.y, p.z);
      if (p.rotX) obj.rotation.x = p.rotX;
      if (p.rotZ) obj.rotation.z = p.rotZ;
      this.stageGroup.add(obj);

      const isGlass = p.kind === 'jamJar' || p.kind === 'jarTall' || p.kind === 'jarPillar';
      const isWood = p.kind === 'woodBox' || p.kind === 'woodBeam';
      const isCan = p.kind === 'can' || p.kind === 'coneCan';

      const physMat = isGlass ? this.matGlass : isWood ? this.matWood : isCan ? this.matCan : this.matBlock;
      const defaultMass = isGlass ? (p.kind === 'jarPillar' ? 1.95 : p.kind === 'jarTall' ? 1.45 : 1.15) : isWood ? 1.45 : isCan ? 0.68 : 1.12;

      const body = new CANNON.Body({
        mass: p.mass || defaultMass,
        material: physMat,
        shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)),
        position: new CANNON.Vec3(p.x, p.y, p.z),
        linearDamping: isGlass ? 0.14 : 0.10,
        angularDamping: isGlass ? 0.24 : 0.18,
      });
      if (p.rotX) body.quaternion.setFromEuler(p.rotX, 0, p.rotZ || 0);
      else if (p.rotZ) body.quaternion.setFromEuler(0, 0, p.rotZ);
      // Rock-solid resting state — ZERO self-collapse before the player shoots!
      body.sleep();

      const item = {
        idx,
        cfg: p,
        mesh: obj,
        body,
        cleared: false,
        shattered: false,
        _shatterQueued: false,
        groundTime: 0,
        splashed: false,
        fadeAlpha: 1.0,
        removed: false,
        bornAt: this.elapsed,
        lastHitSpeed: 0,
      };
      body.userData = { type: 'item', item };

      // Realistic glass physics: cannonball shatters cleanly; gentle 1-row slumps lean/clink without nuking the whole tower!
      if (isGlass) {
        body.addEventListener('collide', (ev) => {
          if (item.shattered || item.cleared || item._shatterQueued) return;
          const relSpeed = Math.abs(ev.contact.getImpactVelocityAlongNormal());
          const other = ev.body.userData;
          const threshold = other && other.type === 'ball' ? 3.2 : 6.2;
          if (relSpeed >= threshold) {
            item._shatterQueued = true;
            this._pendingShatters.push({ item, relSpeed, mode: 'glass' });
          } else if (relSpeed >= 1.2 && this.callbacks.onSound) {
            this.callbacks.onSound('glassHit', Math.min(1, relSpeed / 6));
          }
        });
      } else if (isWood) {
        // Heavy timber tumbles with authentic oak knock Foley, splinters only under high-speed direct hit!
        body.addEventListener('collide', (ev) => {
          if (item.shattered || item.cleared || item._shatterQueued) return;
          const relSpeed = Math.abs(ev.contact.getImpactVelocityAlongNormal());
          const other = ev.body.userData;
          if (other && other.type === 'ball' && relSpeed >= 18.0) {
            item._shatterQueued = true;
            this._pendingShatters.push({ item, relSpeed, mode: 'wood' });
          } else if (relSpeed >= 1.8 && this.callbacks.onSound) {
            this.callbacks.onSound('wood', Math.min(1, relSpeed / 10));
          }
        });
      } else if (isCan) {
        body.addEventListener('collide', (ev) => {
          const relSpeed = Math.abs(ev.contact.getImpactVelocityAlongNormal());
          if (relSpeed >= 2.2 && this.callbacks.onSound) {
            this.callbacks.onSound('can', Math.min(1, relSpeed / 10));
          }
        });
      } else {
        body.addEventListener('collide', (ev) => {
          const relSpeed = Math.abs(ev.contact.getImpactVelocityAlongNormal());
          if (relSpeed >= 2.2 && this.callbacks.onSound) {
            this.callbacks.onSound('block', Math.min(1, relSpeed / 10));
          }
        });
      }

      this.world.addBody(body);
      this.items.push(item);
    });

    // Aim default gently toward center of tower
    this.aimTargetYaw = 0;
    this.aimTargetPitch = 0.22;
    if (this.cannonYaw) this.cannonYaw.rotation.y = 0;
    if (this.cannonPitch) this.cannonPitch.rotation.x = -0.22;

    if (this.callbacks.onHudUpdate) {
      this.callbacks.onHudUpdate({
        level: cfg.id,
        env: cfg.env,
        balls: this.ballsLeft,
        remaining: this.items.length,
        total: this.items.length,
      });
    }
  }

  _createPieceMesh(p) {
    const colHex = COLOR_HEX[p.color] || COLOR_HEX.blue;
    const darkHex = COLOR_DARK[p.color] || COLOR_DARK.blue;

    if (p.kind === 'can') {
      const m = this.assets.can.clone(true);
      const canMat = this._getMat('can_wavy', () =>
        new THREE.MeshStandardMaterial({ map: this.wavyCanTex, roughness: 0.24, metalness: 0.14, envMapIntensity: 0.48 })
      );
      const rimMat = this._getMat('can_rim', () =>
        new THREE.MeshStandardMaterial({ color: 0x166de8, roughness: 0.22, metalness: 0.28, envMapIntensity: 0.56 })
      );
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
      const canMat = this._getMat('can_wavy', () =>
        new THREE.MeshStandardMaterial({ map: this.wavyCanTex, roughness: 0.24, metalness: 0.14, envMapIntensity: 0.48 })
      );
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

    if (p.kind === 'colorBox') {
      const m = this.assets.colorBox.clone(true);
      const outerMat = this._getMat(`cbox_o_${p.color}`, () =>
        new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.20, metalness: 0.08, envMapIntensity: 0.46 })
      );
      const innerMat = this._getMat(`cbox_i_${p.color}`, () =>
        new THREE.MeshStandardMaterial({ color: darkHex, roughness: 0.28, metalness: 0.05, envMapIntensity: 0.30 })
      );
      const trimMat = this._getMat(`cbox_t_${p.color}`, () =>
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(colHex).lerp(new THREE.Color(0xffffff), 0.30),
          roughness: 0.18,
          metalness: 0.14,
          envMapIntensity: 0.50,
        })
      );
      // High-contrast sculpted 3D Royal Gold Crown emblem (burnished bronze on yellow so every single color pops sharply!)
      const isWarmBright = p.color === 'yellow';
      const crownMat = this._getMat(`cbox_c_${p.color}`, () =>
        new THREE.MeshStandardMaterial({
          color: isWarmBright ? 0xb85800 : 0xffdf48,
          metalness: isWarmBright ? 0.60 : 0.78,
          roughness: 0.18,
          envMapIntensity: 0.92,
        })
      );
      m.traverse((o) => {
        if (o.isMesh) {
          const nm = (o.material && o.material.name) || '';
          if (nm.includes('Crown')) o.material = crownMat;
          else if (nm.includes('Inlay')) o.material = innerMat;
          else if (nm.includes('Trim')) o.material = trimMat;
          else o.material = outerMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      m.scale.set(p.w, p.h, p.d);
      return m;
    }

    if (p.kind === 'woodBox') {
      const m = this.assets.woodBox.clone(true);
      const frameMat = this._getMat('wbox_frame', () =>
        new THREE.MeshStandardMaterial({
          map: this.woodTex,
          bumpMap: this.woodBump,
          bumpScale: 0.036,
          color: 0xffd28c,
          roughness: 0.34,
          metalness: 0.04,
          envMapIntensity: 0.36,
        })
      );
      const panelMat = this._getMat('wbox_panel', () =>
        new THREE.MeshStandardMaterial({
          map: this.woodTex,
          bumpMap: this.woodBump,
          bumpScale: 0.052,
          color: 0xdf7d1a,
          roughness: 0.44,
          metalness: 0.02,
          envMapIntensity: 0.28,
        })
      );
      const brassMat = this._getMat('wbox_brass', () =>
        new THREE.MeshStandardMaterial({
          color: 0xffc628,
          metalness: 0.88,
          roughness: 0.18,
          envMapIntensity: 1.05,
        })
      );
      m.traverse((o) => {
        if (o.isMesh) {
          const nm = (o.material && o.material.name) || '';
          o.material = nm.includes('Brass') ? brassMat : nm.includes('Frame') ? frameMat : panelMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      m.scale.set(p.w, p.h, p.d);
      return m;
    }

    if (p.kind === 'woodBeam' || p.kind === 'colorBeam') {
      const m = this.assets.beam.clone(true);
      const isWood = p.kind === 'woodBeam';
      const outerMat = isWood
        ? this._getMat('wbeam_outer', () => new THREE.MeshStandardMaterial({ map: this.beamWoodTex, color: 0xffd58a, roughness: 0.34, metalness: 0.04, envMapIntensity: 0.34 }))
        : this._getMat(`cbox_o_${p.color}`, () => new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.20, metalness: 0.08, envMapIntensity: 0.46 }));
      const innerMat = isWood
        ? this._getMat('wbeam_inner', () => new THREE.MeshStandardMaterial({ map: this.beamWoodTex, color: 0xd97518, roughness: 0.44, metalness: 0.02, envMapIntensity: 0.26 }))
        : this._getMat(`cbox_i_${p.color}`, () => new THREE.MeshStandardMaterial({ color: darkHex, roughness: 0.28, metalness: 0.05, envMapIntensity: 0.30 }));
      m.traverse((o) => {
        if (o.isMesh) {
          o.material = (o.material.name || '').includes('Inner') ? innerMat : outerMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      const lenX = p.rotZ ? p.h : p.w;
      const hY = p.rotZ ? p.w : p.h;
      m.scale.set(lenX / 3.0, hY, p.d);
      return m;
    }

    // Candy Jewel Glass Jam Jar / Tall Tube / Giant Pillar — silky 48-seg glass & un-stretched fluted pinwheel cap!
    const assetKey = p.kind === 'jarPillar' ? 'jarPillar' : p.kind === 'jarTall' ? 'jarTall' : 'jamJar';
    const nativeH = p.kind === 'jarPillar' ? 2.80 : p.kind === 'jarTall' ? 1.95 : 1.0;
    const nativeW = p.kind === 'jamJar' ? 0.82 : 0.73;
    const m = this.assets[assetKey].clone(true);
    const bodyTex = this._getJarBodyTex(colHex);
    const lidTex = this._getJarLidTex(colHex);
    const topTex = this._getJarTopTex(colHex);
    const bodyMat = this._getMat(`jar_b_${p.color}`, () =>
      new THREE.MeshPhysicalMaterial({
        map: bodyTex,
        roughness: 0.08,
        metalness: 0.08,
        clearcoat: 0.85,
        clearcoatRoughness: 0.05,
        reflectivity: 0.9,
        envMapIntensity: 0.46,
      })
    );
    const lidSideMat = this._getMat(`jar_ls_${p.color}`, () =>
      new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.22, metalness: 0.08, envMapIntensity: 0.56 })
    );
    const lidTopMat = this._getMat(`jar_lt_${p.color}`, () =>
      new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.20, metalness: 0.08, envMapIntensity: 0.56 })
    );
    m.traverse((o) => {
      if (o.isMesh) {
        const nm = (o.material && o.material.name) || '';
        if (nm.includes('LidTop')) o.material = lidTopMat;
        else if (nm.includes('Lid')) o.material = lidSideMat;
        else o.material = bodyMat;
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    m.scale.set(p.w / nativeW, p.h / nativeH, p.d / nativeW);
    return m;
  }

  _shatterJar(item, impactSpeed = 8, mode = 'glass') {
    if (item.shattered || item.cleared) return;
    item.shattered = true;
    item.cleared = true;
    item.removed = true;
    const pos = item.body.position;
    const worldPos = new THREE.Vector3(pos.x, pos.y, pos.z);
    this.stageGroup.remove(item.mesh);
    this.world.removeBody(item.body);

    // Wake ENTIRE column directly above + immediate neighbors so NOTHING ever floats!
    this._wakeNearby(worldPos, 1.55);
    this._wakeUnsupportedBodies();

    if (mode === 'wood') {
      const chipMat = this._getMat('chip_wood', () =>
        new THREE.MeshStandardMaterial({ color: 0xd97d1c, roughness: 0.55, metalness: 0.04 })
      );
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(this.woodChipGeo, chipMat);
        const sc = 0.65 + Math.random() * 0.9;
        m.scale.set(sc * 1.2, sc * 0.8, sc);
        m.position.copy(worldPos).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3));
        this.scene.add(m);
        this.particles.push({
          mesh: m,
          vel: new THREE.Vector3((Math.random() - 0.5) * 7.2, 1.8 + Math.random() * 4.5, (Math.random() - 0.5) * 5.0),
          rotVel: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14),
          life: 0.62 + Math.random() * 0.32,
          age: 0,
          gravity: -18,
        });
      }
      if (this.callbacks.onSound) this.callbacks.onSound('hit', 1.0);
      return;
    }

    // Burst 18 glossy jewel glass shards + white crystal glints
    const colHex = COLOR_HEX[item.cfg.color] || 0x7a17e6;
    const shardMat = this._getMat(`shd_${item.cfg.color}`, () =>
      new THREE.MeshPhysicalMaterial({ color: colHex, roughness: 0.08, metalness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.92, envMapIntensity: 1.1 })
    );
    const whiteMat = this._getMat('shd_white', () =>
      new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.92 })
    );
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(this.shardGeo, i % 4 === 0 ? whiteMat : shardMat);
      const sc = 0.58 + Math.random() * 0.95;
      m.scale.set(sc * 0.68, sc * 1.48, sc * 0.42);
      m.position.copy(worldPos).add(new THREE.Vector3((Math.random() - 0.5) * 0.36, (Math.random() - 0.5) * 0.36, (Math.random() - 0.5) * 0.28));
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 7.2, 1.4 + Math.random() * 5.2, (Math.random() - 0.5) * 4.8),
        rotVel: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14),
        life: 0.58 + Math.random() * 0.36,
        age: 0,
        gravity: -17,
      });
    }
    if (this.callbacks.onSound) this.callbacks.onSound('glass', Math.min(1, impactSpeed / 12));
  }

  _spawnWaterSplash(worldPos) {
    const mat = this._getMat('splash_foam', () =>
      new THREE.MeshBasicMaterial({ color: 0xe6ffff, transparent: true, opacity: 0.9 })
    );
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

  // Mathematically guarantees ZERO floating sleeping pieces anywhere in any level!
  _wakeUnsupportedBodies() {
    if (!this.levelCfg) return;
    const tables = this.levelCfg.tables;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.removed || it.cleared || it.body.sleepState !== CANNON.Body.SLEEPING) continue;
      const bp = it.body.position;
      const myBot = bp.y - it.cfg.h * 0.5;
      const myHalfW = it.cfg.w * 0.5;
      const myHalfD = it.cfg.d * 0.5;

      // Supported by a static table directly underneath?
      let supported = false;
      for (let ti = 0; ti < tables.length; ti++) {
        const t = tables[ti];
        if (Math.abs(bp.x - t.x) <= t.w * 0.5 + myHalfW * 0.6 && Math.abs(bp.z - t.z) <= t.d * 0.5 + myHalfD * 0.6) {
          if (Math.abs(myBot - t.y) <= 0.16) {
            supported = true;
            break;
          }
        }
      }
      if (supported) continue;

      // Supported by another active non-removed piece directly underneath?
      for (let j = 0; j < this.items.length; j++) {
        if (i === j) continue;
        const o = this.items[j];
        if (o.removed || o.cleared) continue;
        const op = o.body.position;
        if (op.y >= bp.y) continue;
        const oTop = op.y + o.cfg.h * 0.5;
        if (Math.abs(myBot - oTop) <= 0.16) {
          if (Math.abs(bp.x - op.x) <= myHalfW + o.cfg.w * 0.5 + 0.06 && Math.abs(bp.z - op.z) <= myHalfD + o.cfg.d * 0.5 + 0.06) {
            supported = true;
            break;
          }
        }
      }
      if (!supported) {
        it.body.wakeUp();
      }
    }
  }

  _computeMuzzlePos(yaw, pitch) {
    const pivot = new THREE.Vector3(CANNON_POS.x, CANNON_POS.y + PITCH_LOCAL_Y * CANNON_SCALE, CANNON_POS.z);
    const len = MUZZLE_LOCAL_LEN * CANNON_SCALE;
    return pivot.add(new THREE.Vector3(-len * Math.cos(pitch) * Math.sin(yaw), len * Math.sin(pitch), -len * Math.cos(pitch) * Math.cos(yaw)));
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
    if (hits.length > 0) {
      target.copy(hits[0].point);
    } else if (!this.raycaster.ray.intersectPlane(this.targetPlane, target)) {
      return null;
    }

    target.x = THREE.MathUtils.clamp(target.x, -4.4, 4.4);
    target.y = THREE.MathUtils.clamp(target.y, -0.4, 6.2);
    target.z = THREE.MathUtils.clamp(target.z, -1.6, 1.2);

    let sol = solveVelocity(CANNON_POS, target, BALL_SPEED, GRAVITY);
    const muzzle = this._computeMuzzlePos(sol.yaw, sol.pitch);
    sol = solveVelocity(muzzle, target, BALL_SPEED, GRAVITY);
    return { target, muzzle, sol };
  }

  aimAtClientPoint(clientX, clientY) {
    if (!this.ready || this.paused || this.outcome) return false;
    const res = this._solveClientAim(clientX, clientY);
    if (!res) return false;
    this.aimTargetYaw = res.sol.yaw;
    this.aimTargetPitch = res.sol.pitch;
    return true;
  }

  fireAtClientPoint(clientX, clientY) {
    if (!this.ready || this.paused || this.outcome || this.fireCooldown > 0 || this.ballsLeft <= 0) return false;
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

    this.recoil = 0.24;
    this.muzzleFlash.position.copy(muzzle);
    this.muzzleFlash.visible = true;
    this.muzzleFlashTimer = 0.085;

    // Spawn independent persistent physics ball!
    const mesh = new THREE.Mesh(this.ballGeo, this.ballMat);
    mesh.position.copy(muzzle);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const body = new CANNON.Body({
      mass: 3.6,
      material: this.matBall,
      shape: new CANNON.Sphere(0.20),
      position: new CANNON.Vec3(muzzle.x, muzzle.y, muzzle.z),
      linearDamping: 0.01,
      angularDamping: 0.05,
    });
    body.velocity.set(sol.v.x, sol.v.y, sol.v.z);
    body.angularVelocity.set(-14, -sol.yaw * 6, 0);
    body.userData = { type: 'ball' };

    body.addEventListener('collide', (ev) => {
      const ud = ev.body.userData;
      if (ud && ud.type === 'item' && ud.item && !ud.item.removed) {
        this._wakeNearby(body.position, 1.55);
      }
    });

    this.world.addBody(body);
    this.projectiles.push({ mesh, body, age: 0, groundTime: 0, splashed: false });

    this.ballsLeft -= 1;
    this.fireCooldown = 0.13;
    this.lastShotTime = this.elapsed;

    if (this.callbacks.onSound) this.callbacks.onSound('shoot', 0.9);
    this._emitHud();
    return true;
  }

  _emitHud() {
    if (!this.levelCfg || !this.callbacks.onHudUpdate) return;
    const remaining = this.items.filter((it) => !it.cleared).length;
    this.callbacks.onHudUpdate({
      level: this.levelCfg.id,
      env: this.levelCfg.env,
      balls: this.ballsLeft,
      remaining,
      total: this.items.length,
    });
  }

  _bindEvents() {
    // Live continuous cannon tracking on BOTH desktop mouse hover & mobile touch drag-to-aim + release-to-fire!
    this._onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      this._pointerDown = true;
      if (this.canvas.setPointerCapture) {
        try { this.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      this.aimAtClientPoint(e.clientX, e.clientY);
    };
    this._onPointerMove = (e) => {
      this.aimAtClientPoint(e.clientX, e.clientY);
    };
    this._onPointerUp = (e) => {
      if (!this._pointerDown) return;
      this._pointerDown = false;
      this.fireAtClientPoint(e.clientX, e.clientY);
    };
    this._onPointerCancel = () => {
      this._pointerDown = false;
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
    // Slight adaptive FOV pull-back on very narrow screens so 8-column Lv 10 always fits cleanly!
    const narrowBoost = Math.max(0, 0.56 - this.camera.aspect) * 32;
    this.camera.fov = Math.min(58, 42 + narrowBoost);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _loop = (now) => {
    this.rafId = requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, Math.max(0, (now - this.prevTime) / 1000));
    this.prevTime = now;
    this.elapsed += dt;

    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    // Smooth continuous cannon tracking toward live mouse/touch aim!
    const aimLerp = 1 - Math.exp(-22 * dt);
    if (this.cannonYaw) {
      this.cannonYaw.rotation.y += (this.aimTargetYaw - this.cannonYaw.rotation.y) * aimLerp;
    }
    if (this.cannonPitch) {
      const targetPitchX = -this.aimTargetPitch;
      this.cannonPitch.rotation.x += (targetPitchX - this.cannonPitch.rotation.x) * aimLerp;
    }

    // Cannon recoil recovery & muzzle flash
    if (this.recoil > 0) {
      this.recoil *= Math.exp(-16 * dt);
      if (this.recoil < 0.002) this.recoil = 0;
      if (this.cannonBarrel) {
        this.cannonBarrel.position.z = -this.recoil;
      }
    }
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      this.muzzleFlash.visible = this.muzzleFlashTimer > 0;
      const s = 0.65 + (this.muzzleFlashTimer / 0.085) * 0.7;
      this.muzzleFlash.scale.setScalar(s);
    }

    // Freshwater lagoon concentric ripple rings
    this.rippleRings.forEach(({ ring, mat, phase }) => {
      const u = (this.elapsed * 0.42 + phase) % 1;
      const sc = 0.9 + u * 2.6;
      ring.scale.set(sc, sc, 1);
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

      // Sync items + check cleared / ground sink / freshwater splash
      const isLagoon = this.levelCfg.env === 'lagoon';
      let clearedDelta = false;
      if (this._pendingShatters.length > 0) {
        const batch = this._pendingShatters.splice(0, this._pendingShatters.length);
        for (let s = 0; s < batch.length; s++) {
          this._shatterJar(batch[s].item, batch[s].relSpeed, batch[s].mode || 'glass');
        }
        clearedDelta = true;
      }

      this._supportCheckTimer += dt;
      if (this._supportCheckTimer >= 0.12) {
        this._supportCheckTimer = 0;
        this._wakeUnsupportedBodies();
      }

      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if (it.removed) continue;
        const bp = it.body.position;
        const bq = it.body.quaternion;
        it.mesh.position.set(bp.x, bp.y, bp.z);
        it.mesh.quaternion.set(bq.x, bq.y, bq.z, bq.w);

        // Glass jar realism: lean/tilt naturally up to ~69° while settling; shatter only when knocked flat sideways!
        const kind = it.cfg.kind;
        if ((kind === 'jamJar' || kind === 'jarTall' || kind === 'jarPillar') && !it.shattered && !it.cleared && !it._shatterQueued && it.body.sleepState !== CANNON.Body.SLEEPING) {
          const upY = 1 - 2 * (bq.x * bq.x + bq.z * bq.z);
          if (upY < 0.36) {
            it._shatterQueued = true;
            this._pendingShatters.push({ item: it, relSpeed: 6.5, mode: 'glass' });
          }
        }

        if (!it.cleared && (bp.y < CLEAR_Y || Math.abs(bp.x) > 7.5 || bp.y > 14)) {
          it.cleared = true;
          clearedDelta = true;
          this._wakeNearby(bp, 1.55);
        }
        if (isLagoon && !it.splashed && bp.y < WATER_Y + 0.12) {
          it.splashed = true;
          this._spawnWaterSplash(bp);
        }
        // Items that land on the ground/sand/water stay visible briefly then sink/fade cleanly!
        if (bp.y < GROUND_Y + 0.46 || (isLagoon && bp.y < WATER_Y - 0.18)) {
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

      // Persistent projectiles: roll/bounce on table & air, vanish ONLY after falling onto ground or timeout!
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.age += dt;
        const bp = pr.body.position;
        pr.mesh.position.set(bp.x, bp.y, bp.z);
        pr.mesh.quaternion.set(pr.body.quaternion.x, pr.body.quaternion.y, pr.body.quaternion.z, pr.body.quaternion.w);
        if (isLagoon && !pr.splashed && bp.y < WATER_Y + 0.08) {
          pr.splashed = true;
          this._spawnWaterSplash(bp);
        }
        if (bp.y < GROUND_Y + 0.34) {
          pr.groundTime += dt;
        }
        if (bp.y < GROUND_Y - 1.2 || pr.groundTime > 0.65 || pr.age > 5.0 || Math.abs(bp.x) > 12 || Math.abs(bp.z) > 14) {
          this.scene.remove(pr.mesh);
          this.world.removeBody(pr.body);
          this.projectiles.splice(i, 1);
        }
      }

      // Shard / water-splash particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.age += dt;
        pt.vel.y += pt.gravity * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.rotation.x += pt.rotVel.x * dt;
        pt.mesh.rotation.y += pt.rotVel.y * dt;
        pt.mesh.rotation.z += pt.rotVel.z * dt;
        const s = Math.max(0.01, 1 - pt.age / pt.life);
        pt.mesh.scale.setScalar(s);
        if (pt.age >= pt.life) {
          this.scene.remove(pt.mesh);
          this.particles.splice(i, 1);
        }
      }

      // Evaluate Win / Lose smoothly
      if (!this.outcome) {
        const remaining = this.items.filter((it) => !it.cleared).length;
        if (remaining === 0 && this.items.length > 0) {
          this.outcome = 'won';
          if (this.callbacks.onWin) this.callbacks.onWin({ ballsLeft: this.ballsLeft, level: this.levelCfg.id });
        } else if (this.ballsLeft === 0 && this.projectiles.length === 0 && this.elapsed - this.lastShotTime > 1.35) {
          const anyMoving = this.items.some((it) => !it.cleared && it.body.velocity.lengthSquared() > 0.25);
          if (!anyMoving) {
            this.outcome = 'lost';
            if (this.callbacks.onLose) this.callbacks.onLose({ level: this.levelCfg.id, remaining });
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

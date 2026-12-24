import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PharaohLionRig, LION_STATES } from '../game/PharaohLionRig.js';
import { CityAssetFactory } from './CityAssetFactory.js';
import { CITIZEN_PROFILES, createCartoonCitizenMesh } from './CityCitizens.js';
import {
  CAMERA_MODE_CONFIG,
  clampCameraForMode,
  computeCollisionSafeDist,
  computeInspectFrame,
} from './CityCameraConfig.js';
import {
  CITY_FOUNTAIN_OBSTACLE,
  CITY_PLAYER_RADIUS,
  getBuildingSpec,
  getCityVisualStyle,
} from './CitySchema.js';
import {
  snapToCityGrid,
  validateBuildingPlacement,
  resolvePlayerCollision,
  findNearestInteractiveBuilding,
  circleOverlapsObb,
} from './CityGrid.js';

function shortestAngleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const CAMERA_ZOOM_PRESETS = CAMERA_MODE_CONFIG.explore.presets;

export class CityEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this._lodTimer = 0;
    this._savePosTimer = 0;
    this._hydratedOnce = false;
    this._envTex = null;
    this._assetsReadyPromise = null;
    this.nileMesh = null;
    this.feluccas = [];

    // Live synced city state snapshot (mutated via Store -> syncCityState)
    this.cityData = {
      unlockedZones: ['core_plaza'],
      buildings: [],
      playerPos: { x: 0, z: 5.5, yaw: Math.PI },
    };
    this.cosmeticId = 'pharaoh_default';

    // Character locomotion state
    this.playerPos = new THREE.Vector3(0, 0, 5.5);
    this.playerYaw = Math.PI; // Faces north (-Z) toward Royal Fountain & Palace!
    this.playerSpeed = 0;
    this.speedBonus = 0;
    this.playerTurnRate = 0;
    this.joyX = 0;
    this.joyY = 0;
    this.keys = new Set();

    // Professional 3-mode camera system ('explore' | 'inspect' | 'build')
    this.cameraMode = 'explore';
    this.inspectedBuildingId = null;
    this._inspectFrame = null;
    this.zoomPresetIdx = 1; // [10.5, 14.2, 20.5]
    this.camYaw = CAMERA_MODE_CONFIG.explore.defaultYaw;
    this.targetCamYaw = CAMERA_MODE_CONFIG.explore.defaultYaw;
    this.camPitch = CAMERA_MODE_CONFIG.explore.defaultPitch;
    this.targetCamPitch = CAMERA_MODE_CONFIG.explore.defaultPitch;
    this.camDist = CAMERA_MODE_CONFIG.explore.defaultDist;
    this.targetCamDist = CAMERA_MODE_CONFIG.explore.defaultDist;
    this._camActualDist = this.camDist;
    this._camShoulderOffset = 0.0;
    this.camLookTarget = new THREE.Vector3(0, CAMERA_MODE_CONFIG.explore.lookHeight, 4.35);
    this._debugCamOverride = null;

    // Multi-touch pointer state for orbit, 2-finger pinch zoom & build dragging
    this._activePointers = new Map();
    this._pinchStartDist = 0;
    this._pinchStartCamDist = this.camDist;
    this._orbitPointerId = null;
    this._orbitLastX = 0;
    this._orbitLastY = 0;
    this._buildDragPointerId = null;
    this._buildDragging = false;
    this._pointerDownClient = { x: 0, y: 0 };

    // Build mode state
    this.buildMode = false;
    this.preview = null; // { mode: 'new'|'move', type, buildingId, x, z, rotation, valid, reason, group, footprint }

    // Proximity tracking
    this.nearestInteractiveId = null;
    this.nearestInteractive = null;

    // Scene collections
    this.buildingEntries = new Map(); // id -> { record, spec, group, lodHighDetail, animated, spawnAnim }
    this.staticCircles = [];
    this.npcs = [];
    this.fountainParticles = [];
    this.burstParticles = [];
    this.ambientMotes = [];

    // Scratch math objects (zero per-frame heap allocations)
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._hitPt = new THREE.Vector3();
    this._tmpVec = new THREE.Vector3();

    this._initRenderer();
    this._initScene();
    this._initWorld();
    this._initPlayer();
    this._initNpcs();
    this._initEffectsPool();
    this._initEvents();
  }

  _detectLowTierGpu() {
    try {
      const probe = document.createElement('canvas');
      probe.width = 1;
      probe.height = 1;
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const str = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
      const loseExt = gl.getExtension('WEBGL_lose_context');
      if (loseExt) loseExt.loseContext();
      if (/SwiftShader|llvmpipe|Software|Basic Render|Mali-4/i.test(str)) return true;
    } catch {
      // ignore
    }
    return false;
  }

  _initRenderer() {
    this.isLowTierGpu = this._detectLowTierGpu();
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const maxDpr = this.isLowTierGpu ? 1.25 : 1.6;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.90;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
      this._contextLost = true;
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this._contextLost = false;
      this.resize();
    });
    this.container.appendChild(this.renderer.domElement);
  }

  setQualityTier(quality = 'auto') {
    if (!this.renderer) return;
    let maxDpr = this.isLowTierGpu ? 1.25 : 1.6;
    let shadowSize = 1024;
    if (quality === 'eco') {
      maxDpr = 1.0;
      shadowSize = 512;
    } else if (quality === 'high') {
      maxDpr = 2.0;
      shadowSize = 2048;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    if (this.sunLight && this.sunLight.shadow) {
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.resize();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x52b8ff);
    this.scene.fog = new THREE.Fog(0xbfe4ff, 88, 190);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this._envTex = pmrem.fromScene(roomEnv, 0.04).texture;
      this.scene.environment = this._envTex;
      if ('environmentIntensity' in this.scene) {
        this.scene.environmentIntensity = 0.34;
      }
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Safe fallback in minimal WebGL environments
    }

    this.camera = new THREE.PerspectiveCamera(46, 9 / 16, 0.25, 195);
    this.resize();

    this.hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x9c6e38, 0.42);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0cc, 1.95);
    this.sunLight.position.set(16, 26, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -24;
    this.sunLight.shadow.camera.right = 24;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -24;
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 78;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.035;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x70d6ff, 0.24);
    this.rimLight.position.set(-18, 12, -16);
    this.scene.add(this.rimLight);

    this.timeOfDay = 'day';
    this.assets = new CityAssetFactory();
  }

  setTimeOfDay(mode = 'day') {
    const m = ['day', 'sunset', 'night'].includes(mode) ? mode : 'day';
    this.timeOfDay = m;
    if (m === 'sunset') {
      this.scene.background.setHex(0xe88356);
      this.scene.fog.color.setHex(0xe89766);
      this.hemiLight.color.setHex(0xffc998);
      this.hemiLight.groundColor.setHex(0x6e3a28);
      this.hemiLight.intensity = 0.48;
      this.sunLight.color.setHex(0xff9238);
      this.sunLight.position.set(-22, 13, 14);
      this.sunLight.intensity = 1.9;
      this.rimLight.color.setHex(0x9a54ff);
      this.rimLight.intensity = 0.40;
    } else if (m === 'night') {
      this.scene.background.setHex(0x0c1b47);
      this.scene.fog.color.setHex(0x13275e);
      this.hemiLight.color.setHex(0x6fa8ff);
      this.hemiLight.groundColor.setHex(0x1b274d);
      this.hemiLight.intensity = 0.50;
      this.sunLight.color.setHex(0x9ecaff);
      this.sunLight.position.set(12, 24, -14);
      this.sunLight.intensity = 0.92;
      this.rimLight.color.setHex(0xffcc55);
      this.rimLight.intensity = 0.55;
    } else {
      this.scene.background.setHex(0x52b8ff);
      this.scene.fog.color.setHex(0xbfe4ff);
      this.hemiLight.color.setHex(0xfffaf0);
      this.hemiLight.groundColor.setHex(0x9c6e38);
      this.hemiLight.intensity = 0.42;
      this.sunLight.color.setHex(0xfff0cc);
      this.sunLight.position.set(16, 26, 18);
      this.sunLight.intensity = 1.95;
      this.rimLight.color.setHex(0x70d6ff);
      this.rimLight.intensity = 0.24;
    }
    if (this.skyDome) {
      this.skyDome.skyMat.map = this.skyDome.textures[m] || this.skyDome.textures.day;
      this.skyDome.skyMat.needsUpdate = true;
      this.skyDome.cloudMat.opacity = m === 'night' ? 0.24 : m === 'sunset' ? 0.76 : 0.86;
      this.skyDome.cloudMat.color.setHex(m === 'sunset' ? 0xffdfc2 : m === 'night' ? 0x6f8cd4 : 0xffffff);
    }
    if (this.assets) this.assets.setNightGlow(m);
  }

  _initWorld() {
    this.skyDome = this.assets.createSkyDome();
    this.scene.add(this.skyDome.group);

    const terrain = this.assets.createWorldTerrain();
    this.terrainRoot = terrain.root;
    this.eastLockGroup = terrain.eastLockGroup;
    this.zoneLockGroups = terrain.zoneLockGroups || { east_oasis: terrain.eastLockGroup };
    this.nileMesh = terrain.nileMesh || null;
    this.feluccas = terrain.feluccas || [];
    this.scene.add(this.terrainRoot);

    this.fountain = this.assets.createCentralFountain();
    this.scene.add(this.fountain.group);

    const instEnv = this.assets.createInstancedEnvironment();
    this.instEnvGroup = instEnv.group;
    this.staticCircles = instEnv.staticCircles;
    this.scene.add(this.instEnvGroup);

    this.buildingsGroup = new THREE.Group();
    this.buildingsGroup.name = 'cityBuildingsGroup';
    this.scene.add(this.buildingsGroup);

    // Subtle build-mode placement grid overlay (visible ONLY in Build Mode)
    this.gridHelper = new THREE.GridHelper(54, 54, 0xffd43b, 0xffffff);
    this.gridHelper.position.set(0, 0.04, 0);
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.28;
    this.gridHelper.visible = false;
    this.scene.add(this.gridHelper);

    // Pulsing golden ring highlighting the approachable interactive building
    this.interactRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(2.3, 2.75, 28),
      this.assets.mats.interactRing
    );
    this.interactRingMesh.rotation.x = -Math.PI / 2;
    this.interactRingMesh.position.y = 0.055;
    this.interactRingMesh.visible = false;
    this.scene.add(this.interactRingMesh);

    this.previewRoot = new THREE.Group();
    this.previewRoot.name = 'cityBuildPreviewRoot';
    this.scene.add(this.previewRoot);

    // Kick off async Blender 4.0.2 GLB + PBR texture loading & seamless in-place upgrade
    this._assetsReadyPromise = this.assets.preloadKingdomAssets().then((ok) => {
      if (ok) this._hotUpgradeLoadedAssets();
      return ok;
    });
  }

  waitForAssetsReady() {
    return this._assetsReadyPromise || Promise.resolve(false);
  }

  _hotUpgradeLoadedAssets() {
    // 1. Central Lotus Fountain
    if (this.fountain && this.fountain.group) {
      this.scene.remove(this.fountain.group);
    }
    this.fountain = this.assets.createCentralFountain();
    this.scene.add(this.fountain.group);

    // 2. Instanced Blender palms, ornate lanterns & shrubs
    if (this.instEnvGroup) {
      this.scene.remove(this.instEnvGroup);
    }
    const instEnv = this.assets.createInstancedEnvironment();
    this.instEnvGroup = instEnv.group;
    this.staticCircles = instEnv.staticCircles;
    this.scene.add(this.instEnvGroup);

    // 3. Upgrade mounted buildings in-place preserving positions, rotations, visibility & IDs
    for (const [id, entry] of this.buildingEntries.entries()) {
      const rec = entry.record;
      const wasVis = entry.group.visible;
      this.buildingsGroup.remove(entry.group);
      const built = this.assets.createBuildingMesh(rec.type, rec.level);
      built.group.position.set(rec.x, 0, rec.z);
      built.group.rotation.y = rec.rotation || 0;
      built.group.visible = wasVis;
      built.group.userData = { buildingId: rec.id, buildingType: rec.type };
      this.buildingsGroup.add(built.group);
      entry.group = built.group;
      entry.lodHighDetail = built.lodHighDetail;
      entry.animated = built.animated;
      entry.spawnAnim = 1;
    }

    // 4. Upgrade active build preview mesh if open
    if (this.preview && this.preview.group) {
      const { type, buildingId, mode, x, z, rotation } = this.preview;
      const recLevel = mode === 'move' && this.buildingEntries.has(buildingId)
        ? this.buildingEntries.get(buildingId).record.level
        : 1;
      const oldHolder = this.preview.group;
      this.previewRoot.remove(oldHolder);
      const built = this.assets.createBuildingMesh(type, recLevel);
      const spec = getBuildingSpec(type);
      const footprint = this.assets.createPlacementFootprint(spec.footprint.w, spec.footprint.d);
      const holder = new THREE.Group();
      holder.add(built.group);
      holder.add(footprint.group);
      holder.position.set(x, 0, z);
      holder.rotation.y = rotation || 0;
      this.previewRoot.add(holder);
      this.preview.group = holder;
      this.preview.footprint = footprint;
      this._applyPreviewVisualValidity();
    }
  }

  _initPlayer() {
    this.playerContainer = new THREE.Group();
    this.playerContainer.name = 'cityPlayerContainer';
    this.scene.add(this.playerContainer);

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.32), this.assets.mats.shadowDisc);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    this.playerContainer.add(shadow);
    this.playerShadow = shadow;

    this._buildPlayerRig(this.cosmeticId);
  }

  _buildPlayerRig(cosmeticId = 'pharaoh_default') {
    if (this.lionRig && this.lionRig.root && this.lionRig.root.parent === this.playerContainer) {
      this.playerContainer.remove(this.lionRig.root);
    }
    this.cosmeticId = cosmeticId || 'pharaoh_default';
    this.lionRig = new PharaohLionRig(this.cosmeticId);
    this.lionRig.root.scale.setScalar(0.68);
    this.lionRig.root.position.set(0, 0.02, 0);
    this.lionRig.root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    this.lionRig.setState(LION_STATES.IDLE);
    this.playerContainer.add(this.lionRig.root);
  }

  setCosmetic(cosmeticId) {
    if (!cosmeticId || cosmeticId === this.cosmeticId) return;
    this._buildPlayerRig(cosmeticId);
  }

  setSpeedBonus(bonus = 0) {
    this.speedBonus = Math.max(0, Math.min(3.5, Number(bonus) || 0));
  }

  _initNpcs() {
    CITIZEN_PROFILES.forEach((profile, i) => {
      const citizen = createCartoonCitizenMesh(profile, this.assets.mats);
      const start = profile.route ? profile.route[0] : profile.homePos || [0, 0];
      let initYaw = 0;
      if (profile.facePos) {
        initYaw = Math.atan2(profile.facePos[0] - start[0], profile.facePos[1] - start[1]);
      } else if (profile.route && profile.route.length > 1) {
        initYaw = Math.atan2(profile.route[1][0] - start[0], profile.route[1][1] - start[1]);
      }
      citizen.root.position.set(start[0], 0, start[1]);
      citizen.root.rotation.y = initYaw;
      this.scene.add(citizen.root);

      const isRunner = profile.activity === 'play_run';
      this.npcs.push({
        ...citizen,
        id: profile.id,
        role: profile.role,
        activity: profile.activity || 'stroll',
        route: profile.route || null,
        homePos: profile.homePos || start,
        facePos: profile.facePos || null,
        wpIndex: profile.route ? 1 % profile.route.length : 0,
        x: start[0],
        z: start[1],
        yaw: initYaw,
        speed: isRunner ? 2.55 : profile.role === 'child' ? 1.65 : 1.32 + (i % 3) * 0.2,
        pauseTimer: profile.route ? (i % 3) * 0.45 : 0,
        walkPhase: i * 1.35,
        greetingPlayer: false,
      });
    });
  }

  _initEffectsPool() {
    // Pooled delicate translucent fountain water spray droplets (zero runtime allocation)
    const dropGeo = new THREE.SphereGeometry(0.044, 6, 6);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(dropGeo, this.assets.mats.spray);
      this.scene.add(m);
      this.fountainParticles.push({
        mesh: m,
        phase: (i / 24) * Math.PI * 2,
        angle: (i / 24) * Math.PI * 2 * 2.3,
        speed: 0.78 + (i % 4) * 0.11,
      });
    }

    // Pooled golden starburst / placement dust particles (16 dodecahedrons)
    const puffGeo = new THREE.DodecahedronGeometry(0.18, 0);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(puffGeo, this.assets.mats.gold);
      m.visible = false;
      this.scene.add(m);
      this.burstParticles.push({
        mesh: m,
        life: 0,
        maxLife: 0.75,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }

    // Pooled ambient golden sunbeam motes / night fireflies drifting around the plaza & gardens
    const moteGeo = new THREE.OctahedronGeometry(0.075, 0);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(moteGeo, this.assets.mats.windowGlow);
      const ang = (i / 18) * Math.PI * 2;
      const rad = 3.2 + (i % 5) * 2.9;
      m.position.set(Math.cos(ang) * rad, 1.4 + (i % 4) * 0.75, Math.sin(ang) * rad);
      this.scene.add(m);
      this.ambientMotes.push({
        mesh: m,
        baseX: m.position.x,
        baseY: m.position.y,
        baseZ: m.position.z,
        phase: i * 0.92,
        speed: 0.55 + (i % 4) * 0.18,
      });
    }
  }

  triggerBurstEffect(x, z, y = 0.65) {
    for (let i = 0; i < this.burstParticles.length; i++) {
      const p = this.burstParticles[i];
      const ang = (i / this.burstParticles.length) * Math.PI * 2;
      const spd = 1.9 + (i % 4) * 0.65;
      p.life = p.maxLife;
      p.vx = Math.cos(ang) * spd;
      p.vy = 2.6 + (i % 3) * 0.9;
      p.vz = Math.sin(ang) * spd;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
    }
  }

  /**
   * Synchronizes the 3D scene faithfully with persisted city state from Store.js.
   */
  syncCityState(cityState, cosmeticId = null) {
    if (cosmeticId && cosmeticId !== this.cosmeticId) {
      this._buildPlayerRig(cosmeticId);
    }
    if (!cityState) return;
    this.cityData = {
      unlockedZones: [...(cityState.unlockedZones || ['core_plaza'])],
      buildings: (cityState.buildings || []).map((b) => ({ ...b })),
      playerPos: cityState.playerPos ? { ...cityState.playerPos } : { x: 0, z: 5.5, yaw: Math.PI },
    };

    // Show/hide locked territory barriers for all 4 expansion zones
    if (this.zoneLockGroups) {
      Object.entries(this.zoneLockGroups).forEach(([zoneId, grp]) => {
        if (grp) grp.visible = !this.cityData.unlockedZones.includes(zoneId);
      });
    } else if (this.eastLockGroup) {
      this.eastLockGroup.visible = !this.cityData.unlockedZones.includes('east_oasis');
    }

    if (cityState.visualStyle && this.assets) {
      this.assets.applyVisualStyle(getCityVisualStyle(cityState.visualStyle));
    }
    if (cityState.timeOfDay && cityState.timeOfDay !== this.timeOfDay) {
      this.setTimeOfDay(cityState.timeOfDay);
    }

    // Reconcile 3D building meshes against persisted layout
    const activeIds = new Set(this.cityData.buildings.map((b) => b.id));
    for (const [id, entry] of this.buildingEntries.entries()) {
      if (!activeIds.has(id)) {
        this.buildingsGroup.remove(entry.group);
        this.buildingEntries.delete(id);
      }
    }

    for (let i = 0; i < this.cityData.buildings.length; i++) {
      const rec = this.cityData.buildings[i];
      const spec = getBuildingSpec(rec.type);
      if (!spec) continue;
      const existing = this.buildingEntries.get(rec.id);
      if (existing && existing.record.level === rec.level && existing.record.type === rec.type) {
        existing.record = rec;
        existing.group.position.set(rec.x, 0, rec.z);
        existing.group.rotation.y = rec.rotation || 0;
        existing.group.visible = !(this.preview && this.preview.mode === 'move' && this.preview.buildingId === rec.id);
      } else {
        if (existing) this.buildingsGroup.remove(existing.group);
        const built = this.assets.createBuildingMesh(rec.type, rec.level);
        built.group.position.set(rec.x, 0, rec.z);
        built.group.rotation.y = rec.rotation || 0;
        built.group.userData = { buildingId: rec.id, buildingType: rec.type };
        const shouldBounce = this._hydratedOnce;
        if (shouldBounce) built.group.scale.setScalar(0.15);
        this.buildingsGroup.add(built.group);
        this.buildingEntries.set(rec.id, {
          record: rec,
          spec,
          group: built.group,
          lodHighDetail: built.lodHighDetail,
          animated: built.animated,
          spawnAnim: shouldBounce ? 0 : 1,
        });
      }
    }
    this._hydratedOnce = true;

    // Ensure player is never trapped inside a newly placed building
    const safe = resolvePlayerCollision(this.playerPos.x, this.playerPos.z, {
      radius: CITY_PLAYER_RADIUS,
      buildings: this.cityData.buildings,
      unlockedZones: this.cityData.unlockedZones,
      staticCircles: this.staticCircles,
    });
    this.playerPos.set(safe.x, 0, safe.z);
    this.playerContainer.position.copy(this.playerPos);

    if (this.preview) {
      this._revalidatePreview();
    }
  }

  restorePlayerPosition(pos) {
    if (!pos) return;
    const safe = resolvePlayerCollision(Number(pos.x) || 0, Number(pos.z) || 5.5, {
      radius: CITY_PLAYER_RADIUS,
      buildings: this.cityData.buildings,
      unlockedZones: this.cityData.unlockedZones,
      staticCircles: this.staticCircles,
    });
    this.playerPos.set(safe.x, 0, safe.z);
    this.playerYaw = Number.isFinite(Number(pos.yaw)) ? Number(pos.yaw) : Math.PI;
    this.camYaw = this.playerYaw;
    this.targetCamYaw = this.playerYaw;
    this.playerContainer.position.copy(this.playerPos);
    this.playerContainer.rotation.y = this.playerYaw;
    this.camLookTarget.set(safe.x, 1.65, safe.z);
    this._applyCameraTransform(1);
  }

  getCameraState() {
    return {
      mode: this.cameraMode,
      yaw: +this.camYaw.toFixed(4),
      pitch: +this.camPitch.toFixed(4),
      dist: +this._camActualDist.toFixed(3),
      targetDist: +this.targetCamDist.toFixed(3),
      inspectedBuildingId: this.inspectedBuildingId,
      zoomPresetIdx: this.zoomPresetIdx,
    };
  }

  setCameraMode(mode = 'explore') {
    const next = ['explore', 'inspect', 'build'].includes(mode) ? mode : 'explore';
    if (next === 'explore' && this.cameraMode === 'inspect') {
      this.exitInspection();
      return;
    }
    if (next === 'build') {
      if (!this.buildMode) this.setBuildMode(true);
      return;
    }
    if (this.buildMode && next !== 'build') {
      this.setBuildMode(false);
    }
    this.cameraMode = next;
  }

  inspectBuilding(buildingId) {
    const entry = this.buildingEntries.get(buildingId);
    if (!entry || !entry.spec) return false;
    if (this.buildMode) this.setBuildMode(false);
    this._debugCamOverride = null;
    const frame = computeInspectFrame(entry.record, entry.spec);
    this.cameraMode = 'inspect';
    this.inspectedBuildingId = buildingId;
    this._inspectFrame = frame;
    this.targetCamYaw = frame.yaw;
    this.targetCamPitch = frame.pitch;
    this.targetCamDist = frame.dist;
    this.interactRingMesh.visible = true;
    this.interactRingMesh.position.set(entry.record.x, 0.055, entry.record.z);
    if (this.callbacks.onInspectChange) {
      this.callbacks.onInspectChange({ building: entry.record, spec: entry.spec });
    }
    return true;
  }

  exitInspection() {
    if (this.cameraMode !== 'inspect' && !this.inspectedBuildingId) return;
    this.inspectedBuildingId = null;
    this._inspectFrame = null;
    if (!this.buildMode) {
      this.cameraMode = 'explore';
      this.targetCamPitch = CAMERA_MODE_CONFIG.explore.defaultPitch;
      this.targetCamDist = CAMERA_ZOOM_PRESETS[this.zoomPresetIdx];
    }
    if (this.callbacks.onInspectChange) {
      this.callbacks.onInspectChange(null);
    }
  }

  zoomCameraBy(delta = 0) {
    this._debugCamOverride = null;
    const clamped = clampCameraForMode(
      this.cameraMode,
      { dist: this.targetCamDist + delta, pitch: this.targetCamPitch },
      this._inspectFrame
    );
    this.targetCamDist = clamped.dist;
    return this.targetCamDist;
  }

  setCameraPoseExact(pos, look) {
    if (!Array.isArray(pos) || !Array.isArray(look)) return;
    this._debugCamOverride = {
      pos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      look: new THREE.Vector3(look[0], look[1], look[2]),
    };
    this._applyCameraTransform(1);
  }

  cycleCameraZoom() {
    this.zoomPresetIdx = (this.zoomPresetIdx + 1) % CAMERA_ZOOM_PRESETS.length;
    if (this.cameraMode === 'inspect') {
      this.exitInspection();
    }
    if (!this.buildMode) {
      this.targetCamDist = CAMERA_ZOOM_PRESETS[this.zoomPresetIdx];
    }
    return this.zoomPresetIdx;
  }

  setCameraDebug(yaw, pitch, dist, immediate = true) {
    this._debugCamOverride = null;
    if (Number.isFinite(yaw)) {
      this.targetCamYaw = yaw;
      if (immediate) this.camYaw = yaw;
    }
    if (Number.isFinite(pitch)) {
      this.targetCamPitch = pitch;
      if (immediate) this.camPitch = pitch;
    }
    if (Number.isFinite(dist)) {
      this.targetCamDist = dist;
      if (immediate) {
        this.camDist = dist;
        this._camActualDist = dist;
      }
    }
    if (immediate) this._applyCameraTransform(1);
  }

  focusCitizenDebug(index = 0, dist = 2.55) {
    const npc = this.npcs[index];
    if (!npc) return null;
    const fwdX = Math.sin(npc.yaw);
    const fwdZ = Math.cos(npc.yaw);
    this._debugCamOverride = {
      pos: new THREE.Vector3(npc.x + fwdX * dist + 0.45, 1.42 * npc.scaleH, npc.z + fwdZ * dist),
      look: new THREE.Vector3(npc.x, 1.08 * npc.scaleH, npc.z),
    };
    this._applyCameraTransform(1);
    return { id: npc.id, role: npc.role, x: npc.x, z: npc.z };
  }

  clearCameraDebugOverride() {
    this._debugCamOverride = null;
    this._applyCameraTransform(1);
  }

  // ==================== BUILD MODE CONTROLLER ====================
  setBuildMode(enabled) {
    const next = Boolean(enabled);
    if (next && this.cameraMode === 'inspect') {
      this.exitInspection();
    }
    this.buildMode = next;
    this._debugCamOverride = null;
    this.gridHelper.visible = this.buildMode;
    if (!this.buildMode) {
      this.cancelPreview();
      this.cameraMode = 'explore';
      this.targetCamPitch = CAMERA_MODE_CONFIG.explore.defaultPitch;
      this.targetCamDist = CAMERA_ZOOM_PRESETS[this.zoomPresetIdx];
    } else {
      this.cameraMode = 'build';
      this.targetCamPitch = CAMERA_MODE_CONFIG.build.defaultPitch;
      this.targetCamDist = CAMERA_MODE_CONFIG.build.defaultDist;
      this.interactRingMesh.visible = false;
    }
    this._notifyBuildPreview();
  }

  /**
   * Starts a live 3D placement preview for a NEW building from the catalog (zero cost until confirmed!).
   */
  startNewPlacement(type, opts = {}) {
    const spec = getBuildingSpec(type);
    if (!spec) return false;
    this.cancelPreview();
    if (!this.buildMode) this.setBuildMode(true);

    // Pick a natural initial preview position ahead of the player (or search nearby ring for an open slot)
    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);
    let initX = this.playerPos.x + fwdX * 4.5;
    let initZ = this.playerPos.z + fwdZ * 4.5;
    let check = validateBuildingPlacement({
      type,
      x: initX,
      z: initZ,
      rotation: 0,
      buildings: this.cityData.buildings,
      unlockedZones: this.cityData.unlockedZones,
      extraObstacles: this.staticCircles,
    });
    if (!check.valid) {
      const candidates = [
        [0, 10.5],
        [4.5, 5.5],
        [-5.0, 11.0],
        [5.0, 11.0],
        [-11.0, 0.5],
        [9.5, 0.5],
        [0, -6.5],
        [17.5, 0],
        [-21.5, 0],
        [0, -21.5],
        [0, 21.5],
      ];
      for (const [cx, cz] of candidates) {
        const c = validateBuildingPlacement({
          type,
          x: cx,
          z: cz,
          rotation: 0,
          buildings: this.cityData.buildings,
          unlockedZones: this.cityData.unlockedZones,
          extraObstacles: this.staticCircles,
        });
        if (c.valid) {
          initX = c.snappedX;
          initZ = c.snappedZ;
          check = c;
          break;
        }
      }
    }

    const built = this.assets.createBuildingMesh(type, 1);
    const footprint = this.assets.createPlacementFootprint(spec.footprint.w, spec.footprint.d);
    const holder = new THREE.Group();
    holder.add(built.group);
    holder.add(footprint.group);
    holder.position.set(check.snappedX, 0, check.snappedZ);
    this.previewRoot.add(holder);

    this.preview = {
      mode: 'new',
      type,
      fromInventory: Boolean(opts.fromInventory),
      buildingId: null,
      x: check.snappedX,
      z: check.snappedZ,
      rotation: 0,
      valid: check.valid,
      reason: check.reason,
      group: holder,
      footprint,
    };
    this._applyPreviewVisualValidity();
    this._notifyBuildPreview();
    return true;
  }

  /**
   * Picks up an EXISTING placed building for free relocation & rotation (zero currency charged!).
   */
  startMoveBuilding(buildingId) {
    const entry = this.buildingEntries.get(buildingId);
    if (!entry || !entry.spec || !entry.spec.movable) return false;
    this.cancelPreview();
    if (!this.buildMode) this.setBuildMode(true);

    entry.group.visible = false;
    const rec = entry.record;
    const built = this.assets.createBuildingMesh(rec.type, rec.level);
    const footprint = this.assets.createPlacementFootprint(entry.spec.footprint.w, entry.spec.footprint.d);
    const holder = new THREE.Group();
    holder.add(built.group);
    holder.add(footprint.group);
    holder.position.set(rec.x, 0, rec.z);
    holder.rotation.y = rec.rotation || 0;
    this.previewRoot.add(holder);

    this.preview = {
      mode: 'move',
      type: rec.type,
      buildingId: rec.id,
      x: rec.x,
      z: rec.z,
      rotation: rec.rotation || 0,
      valid: true,
      reason: 'ok',
      group: holder,
      footprint,
    };
    this._revalidatePreview();
    this._notifyBuildPreview();
    return true;
  }

  setPreviewPosition(x, z) {
    if (!this.preview) return null;
    const snapped = snapToCityGrid(x, z);
    this.preview.x = snapped.x;
    this.preview.z = snapped.z;
    this.preview.group.position.set(snapped.x, 0, snapped.z);
    this._revalidatePreview();
    this._notifyBuildPreview();
    return { x: this.preview.x, z: this.preview.z, valid: this.preview.valid, reason: this.preview.reason };
  }

  rotatePreview(stepRad = Math.PI / 4) {
    if (!this.preview) return null;
    this.preview.rotation = +(this.preview.rotation + stepRad).toFixed(4);
    this.preview.group.rotation.y = this.preview.rotation;
    this._revalidatePreview();
    this._notifyBuildPreview();
    return { rotation: this.preview.rotation, valid: this.preview.valid, reason: this.preview.reason };
  }

  _revalidatePreview() {
    if (!this.preview) return;
    const check = validateBuildingPlacement({
      type: this.preview.type,
      x: this.preview.x,
      z: this.preview.z,
      rotation: this.preview.rotation,
      buildings: this.cityData.buildings,
      unlockedZones: this.cityData.unlockedZones,
      ignoreBuildingId: this.preview.mode === 'move' ? this.preview.buildingId : null,
      extraObstacles: this.staticCircles,
    });
    this.preview.x = check.snappedX;
    this.preview.z = check.snappedZ;
    this.preview.valid = check.valid;
    this.preview.reason = check.reason;
    this.preview.group.position.set(check.snappedX, 0, check.snappedZ);
    this._applyPreviewVisualValidity();
  }

  _applyPreviewVisualValidity() {
    if (!this.preview) return;
    this.preview.footprint.plate.material = this.preview.valid
      ? this.assets.mats.validRing
      : this.assets.mats.invalidRing;
  }

  cancelPreview() {
    if (!this.preview) return;
    if (this.preview.mode === 'move' && this.preview.buildingId) {
      const entry = this.buildingEntries.get(this.preview.buildingId);
      if (entry) entry.group.visible = true;
    }
    this.previewRoot.remove(this.preview.group);
    this.preview = null;
    this._notifyBuildPreview();
  }

  getPreviewState() {
    if (!this.preview) return null;
    return {
      mode: this.preview.mode,
      type: this.preview.type,
      fromInventory: Boolean(this.preview.fromInventory),
      buildingId: this.preview.buildingId,
      x: this.preview.x,
      z: this.preview.z,
      rotation: this.preview.rotation,
      valid: this.preview.valid,
      reason: this.preview.reason,
      extraObstacles: this.staticCircles,
    };
  }

  _notifyBuildPreview() {
    if (this.callbacks.onBuildPreviewChange) {
      this.callbacks.onBuildPreviewChange(this.getPreviewState(), this.buildMode);
    }
  }

  // ==================== INPUT HANDLING (JOYSTICK + ORBIT + BUILD RAYCAST + KEYBOARD) ====================
  setJoystickVector(nx, ny) {
    this.joyX = Math.max(-1, Math.min(1, Number(nx) || 0));
    this.joyY = Math.max(-1, Math.min(1, Number(ny) || 0));
  }

  rotateCameraBy(deltaYaw, deltaPitch = 0) {
    this._debugCamOverride = null;
    this.targetCamYaw += deltaYaw;
    const clamped = clampCameraForMode(
      this.cameraMode,
      { dist: this.targetCamDist, pitch: this.targetCamPitch + deltaPitch },
      this._inspectFrame
    );
    this.targetCamPitch = clamped.pitch;
  }

  _clientToGround(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this._ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const hit = this._raycaster.ray.intersectPlane(this._groundPlane, this._hitPt);
    return hit ? { x: hit.x, z: hit.z } : null;
  }

  _pickBuildingAtClient(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this._ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const hits = this._raycaster.intersectObjects(this.buildingsGroup.children, true);
    for (let i = 0; i < hits.length; i++) {
      let obj = hits[i].object;
      while (obj && obj !== this.buildingsGroup) {
        if (obj.userData && obj.userData.buildingId) {
          return obj.userData.buildingId;
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  _initEvents() {
    const dom = this.renderer.domElement;

    this._onPointerDown = (e) => {
      if (!this.running || e.target !== dom) return;
      this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Two-finger pinch-to-zoom cancels single-finger orbit cleanly without jump
      if (this._activePointers.size === 2) {
        this._orbitPointerId = null;
        this._buildDragPointerId = null;
        this._buildDragging = false;
        const pts = Array.from(this._activePointers.values());
        this._pinchStartDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        this._pinchStartCamDist = this.targetCamDist;
        return;
      }

      this._pointerDownClient = { x: e.clientX, y: e.clientY };

      if (this.buildMode && this.preview) {
        // Check if dragging near the active preview footprint to reposition it on ground
        const groundPt = this._clientToGround(e.clientX, e.clientY);
        if (groundPt) {
          const dist = Math.hypot(groundPt.x - this.preview.x, groundPt.z - this.preview.z);
          if (dist <= 4.4) {
            this._buildDragPointerId = e.pointerId;
            this._buildDragging = true;
            this.setPreviewPosition(groundPt.x, groundPt.z);
            return;
          }
        }
      }

      // Otherwise orbit camera smoothly
      if (this._orbitPointerId === null) {
        this._orbitPointerId = e.pointerId;
        this._orbitLastX = e.clientX;
        this._orbitLastY = e.clientY;
      }
    };

    this._onPointerMove = (e) => {
      if (!this.running) return;
      if (this._activePointers.has(e.pointerId)) {
        this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (this._activePointers.size === 2 && this._pinchStartDist > 0) {
        const pts = Array.from(this._activePointers.values());
        const curDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const scale = this._pinchStartDist / curDist;
        const clamped = clampCameraForMode(
          this.cameraMode,
          { dist: this._pinchStartCamDist * scale, pitch: this.targetCamPitch },
          this._inspectFrame
        );
        this.targetCamDist = clamped.dist;
        return;
      }
      if (this._buildDragging && e.pointerId === this._buildDragPointerId && this.preview) {
        const pt = this._clientToGround(e.clientX, e.clientY);
        if (pt) this.setPreviewPosition(pt.x, pt.z);
        return;
      }
      if (e.pointerId === this._orbitPointerId) {
        const dx = e.clientX - this._orbitLastX;
        const dy = e.clientY - this._orbitLastY;
        this._orbitLastX = e.clientX;
        this._orbitLastY = e.clientY;
        this.rotateCameraBy(-dx * 0.0072, dy * 0.0046);
      }
    };

    this._onPointerUp = (e) => {
      const wasPinching = this._activePointers.size >= 2;
      this._activePointers.delete(e.pointerId);
      if (this._activePointers.size < 2) {
        this._pinchStartDist = 0;
      }
      if (e.pointerId === this._buildDragPointerId) {
        this._buildDragPointerId = null;
        this._buildDragging = false;
        return;
      }
      if (e.pointerId === this._orbitPointerId) {
        this._orbitPointerId = null;
        if (wasPinching) return;
        const moved = Math.hypot(e.clientX - this._pointerDownClient.x, e.clientY - this._pointerDownClient.y);
        if (moved < 10) {
          if (this.buildMode) {
            if (this.preview) {
              const pt = this._clientToGround(e.clientX, e.clientY);
              if (pt) this.setPreviewPosition(pt.x, pt.z);
            } else {
              const pickedId = this._pickBuildingAtClient(e.clientX, e.clientY);
              if (pickedId) this.startMoveBuilding(pickedId);
            }
          } else {
            const pickedId = this._pickBuildingAtClient(e.clientX, e.clientY);
            if (pickedId) {
              this.inspectBuilding(pickedId);
            } else if (this.cameraMode === 'inspect') {
              this.exitInspection();
            }
          }
        }
      }
    };

    this._onWheel = (e) => {
      if (!this.running || e.target !== dom) return;
      e.preventDefault();
      this.zoomCameraBy(e.deltaY * 0.012);
    };

    this._onKeyDown = (e) => {
      if (!this.running) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.keys.add(e.code);
      } else if (e.code === 'Escape' && this.cameraMode === 'inspect') {
        this.exitInspection();
      } else if (e.code === 'KeyR' && this.buildMode && this.preview) {
        this.rotatePreview(Math.PI / 4);
      } else if (e.code === 'KeyE' && !this.buildMode && this.nearestInteractive && this.callbacks.onInteractTrigger) {
        this.callbacks.onInteractTrigger(this.nearestInteractive);
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onResize = () => this.resize();

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('resize', this._onResize);
  }

  resize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const w = this.container.clientWidth || window.innerWidth || 430;
    const h = this.container.clientHeight || window.innerHeight || 932;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  // ==================== MAIN SIMULATION LOOP ====================
  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.step(dt);
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this._activePointers.clear();
    this._pinchStartDist = 0;
    this._orbitPointerId = null;
    this._buildDragPointerId = null;
    this._buildDragging = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  step(dt) {
    this.elapsed += dt;

    // 1. Combine virtual joystick + optional keyboard input
    let ix = this.joyX;
    let iy = this.joyY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;

    const rawMag = Math.hypot(ix, iy);
    const mag = Math.min(1, rawMag);
    if (rawMag > 1) {
      ix /= rawMag;
      iy /= rawMag;
    }

    // 2. Camera-relative third-person movement + smooth yaw turn + sliding collision
    let targetSpeed = 0;
    let turnRate = 0;
    if (mag > 0.06) {
      if (this.cameraMode === 'inspect' && mag > 0.12) {
        this.exitInspection();
      }
      const fx = Math.sin(this.camYaw);
      const fz = Math.cos(this.camYaw);
      const rx = -fz;
      const rz = fx;
      const moveX = fx * iy + rx * ix;
      const moveZ = fz * iy + rz * ix;
      const moveLen = Math.hypot(moveX, moveZ) || 1;
      const dirX = moveX / moveLen;
      const dirZ = moveZ / moveLen;

      const isRun = mag > 0.56;
      const baseSpeed = isRun ? 4.8 + (mag - 0.56) * 6.8 : 2.3 + mag * 4.4;
      targetSpeed = baseSpeed + this.speedBonus * (isRun ? 1.0 : 0.65);
      this.playerSpeed += (targetSpeed - this.playerSpeed) * (1 - Math.exp(-14 * dt));

      const desiredYaw = Math.atan2(dirX, dirZ);
      const dYaw = shortestAngleDelta(this.playerYaw, desiredYaw);
      const turnAlpha = 1 - Math.exp(-12 * dt);
      const appliedTurn = dYaw * turnAlpha;
      this.playerYaw += appliedTurn;
      turnRate = appliedTurn / Math.max(dt, 0.008);

      const nextX = this.playerPos.x + dirX * this.playerSpeed * dt;
      const nextZ = this.playerPos.z + dirZ * this.playerSpeed * dt;
      const resolved = resolvePlayerCollision(nextX, nextZ, {
        radius: CITY_PLAYER_RADIUS,
        buildings: this.cityData.buildings,
        unlockedZones: this.cityData.unlockedZones,
        staticCircles: this.staticCircles,
      });
      this.playerPos.set(resolved.x, 0, resolved.z);

      // Gentle camera auto-alignment behind moving lion when player isn't actively orbiting
      if (this._orbitPointerId === null && !this.buildMode && Math.abs(ix) > 0.25) {
        this.targetCamYaw -= ix * 0.42 * dt;
      }

      if (this.lionRig) {
        this.lionRig.setState(isRun ? LION_STATES.RUN : LION_STATES.WALK);
      }

      // Periodically persist player coordinates cleanly
      this._savePosTimer += dt;
      if (this._savePosTimer >= 1.8) {
        this._savePosTimer = 0;
        if (this.callbacks.onPlayerPosSave) {
          this.callbacks.onPlayerPosSave(this.playerPos.x, this.playerPos.z, this.playerYaw);
        }
      }
    } else {
      this.playerSpeed *= Math.exp(-15 * dt);
      if (this.playerSpeed < 0.04) this.playerSpeed = 0;
      if (this.lionRig && (this.lionRig.state === LION_STATES.WALK || this.lionRig.state === LION_STATES.RUN)) {
        this.lionRig.setState(LION_STATES.IDLE);
      }
    }
    this.playerTurnRate = turnRate;

    this.playerContainer.position.copy(this.playerPos);
    this.playerContainer.rotation.y = this.playerYaw;

    // 3. Update Pharaoh Lion procedural locomotion & breathing animation
    if (this.lionRig) {
      this.lionRig.update(dt, {
        freeRoam: true,
        moveSpeed: this.playerSpeed,
        turnRate: this.playerTurnRate,
      });
    }

    // 4. Smooth over-the-shoulder collision-aware third-person camera
    this._applyCameraTransform(dt);

    // 5. Building proximity sensor (disabled while in Build Mode; ring highlights inspected building in Inspect Mode)
    if (this.cameraMode === 'inspect' && this.inspectedBuildingId) {
      const entry = this.buildingEntries.get(this.inspectedBuildingId);
      if (entry) {
        this.interactRingMesh.visible = true;
        this.interactRingMesh.position.set(entry.record.x, 0.055, entry.record.z);
        const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.05;
        const baseScale = Math.max(entry.spec.footprint.w, entry.spec.footprint.d) * 0.25;
        this.interactRingMesh.scale.setScalar(baseScale * pulse);
      }
    } else if (!this.buildMode) {
      const nearest = findNearestInteractiveBuilding(this.playerPos.x, this.playerPos.z, this.cityData.buildings);
      const nextId = nearest ? nearest.building.id : null;
      if (nearest) {
        this.interactRingMesh.visible = true;
        this.interactRingMesh.position.set(nearest.building.x, 0.055, nearest.building.z);
        const pulse = 1 + Math.sin(this.elapsed * 5.2) * 0.06;
        const baseScale = Math.max(nearest.spec.footprint.w, nearest.spec.footprint.d) * 0.25;
        this.interactRingMesh.scale.setScalar(baseScale * pulse);
      } else {
        this.interactRingMesh.visible = false;
      }
      if (nextId !== this.nearestInteractiveId) {
        this.nearestInteractiveId = nextId;
        this.nearestInteractive = nearest;
        if (this.callbacks.onProximityChange) {
          this.callbacks.onProximityChange(nearest);
        }
      }
    } else if (this.nearestInteractiveId !== null) {
      this.nearestInteractiveId = null;
      this.nearestInteractive = null;
      if (this.callbacks.onProximityChange) {
        this.callbacks.onProximityChange(null);
      }
    }

    // 6. Animate building ornaments, pop-in construction bounces, preview float & distance LOD culling
    this._lodTimer += dt;
    const doLod = this._lodTimer >= 0.16;
    if (doLod) this._lodTimer = 0;

    for (const entry of this.buildingEntries.values()) {
      if (entry.spawnAnim < 1) {
        entry.spawnAnim = Math.min(1, entry.spawnAnim + dt * 2.6);
        const t = entry.spawnAnim;
        const elastic = t >= 1 ? 1 : 0.15 + 0.85 * t + Math.sin(t * Math.PI) * 0.16;
        entry.group.scale.setScalar(elastic);
      }
      if (doLod && entry.lodHighDetail) {
        const dx = this.camera.position.x - entry.group.position.x;
        const dz = this.camera.position.z - entry.group.position.z;
        entry.lodHighDetail.visible = dx * dx + dz * dz < 32 * 32;
      }
      for (let i = 0; i < entry.animated.length; i++) {
        const a = entry.animated[i];
        if (a.kind === 'spin') {
          a.mesh.rotation.y += a.speed * dt;
        } else if (a.kind === 'bob') {
          a.mesh.position.y = a.baseY + Math.sin(this.elapsed * a.speed) * a.amp;
        } else if (a.kind === 'floatSpin') {
          a.mesh.rotation.y += 1.15 * dt;
          a.mesh.position.y = a.baseY + Math.sin(this.elapsed * a.speed) * a.amp;
        }
      }
    }

    if (this.preview && this.preview.group) {
      this.preview.group.position.y = 0.05 + Math.sin(this.elapsed * 4.5) * 0.04;
    }

    // 7. Animate sky clouds, central fountain water jet, crystal spire & splash droplets
    if (this.skyDome && this.skyDome.clouds) {
      this.skyDome.clouds.rotation.y += 0.0085 * dt;
    }
    if (this.fountain) {
      this.fountain.waterDisc.rotation.y += 0.35 * dt;
      const jetPulse = 1 + Math.sin(this.elapsed * 6.0) * 0.08;
      this.fountain.jetCore.scale.set(1, jetPulse, 1);
      if (this.fountain.finialCrystal) {
        this.fountain.finialCrystal.rotation.y += 1.2 * dt;
        this.fountain.finialCrystal.position.y = 3.55 + Math.sin(this.elapsed * 2.8) * 0.11;
      }
    }
    if (this.assets && this.assets.nileWaterTex) {
      this.assets.nileWaterTex.offset.y += dt * 0.06;
    }
    if (this.feluccas && this.feluccas.length > 0) {
      for (let i = 0; i < this.feluccas.length; i++) {
        const f = this.feluccas[i];
        f.group.position.z = f.baseZ + Math.sin(this.elapsed * 0.18 + f.phase) * 9.5;
        f.group.position.y = 0.04 + Math.sin(this.elapsed * 1.4 + f.phase) * 0.06;
        f.group.rotation.z = Math.sin(this.elapsed * 1.1 + f.phase) * 0.04;
      }
    }
    for (let i = 0; i < this.fountainParticles.length; i++) {
      const fp = this.fountainParticles[i];
      const t = ((this.elapsed * fp.speed + fp.phase) % 1 + 1) % 1;
      const r = 0.25 + t * 1.65;
      const y = 3.05 + 1.35 * t - 3.9 * t * t;
      fp.mesh.position.set(Math.cos(fp.angle) * r, Math.max(0.48, y), Math.sin(fp.angle) * r);
      const sc = Math.sin(t * Math.PI);
      fp.mesh.scale.setScalar(0.5 + sc * 0.7);
    }

    // 8. Step pooled burst particles & ambient sunbeam motes / night fireflies
    for (let i = 0; i < this.burstParticles.length; i++) {
      const bp = this.burstParticles[i];
      if (bp.life <= 0) continue;
      bp.life -= dt;
      if (bp.life <= 0) {
        bp.mesh.visible = false;
        continue;
      }
      bp.vy -= 7.8 * dt;
      bp.mesh.position.x += bp.vx * dt;
      bp.mesh.position.y = Math.max(0.1, bp.mesh.position.y + bp.vy * dt);
      bp.mesh.position.z += bp.vz * dt;
      bp.mesh.rotation.y += 5 * dt;
      const sc = bp.life / bp.maxLife;
      bp.mesh.scale.setScalar(sc * 1.15);
    }

    for (let i = 0; i < this.ambientMotes.length; i++) {
      const mt = this.ambientMotes[i];
      const ph = this.elapsed * mt.speed + mt.phase;
      mt.mesh.position.set(
        mt.baseX + Math.sin(ph) * 0.85,
        mt.baseY + Math.cos(ph * 1.3) * 0.35,
        mt.baseZ + Math.cos(ph * 0.9) * 0.85
      );
      mt.mesh.rotation.y += 1.6 * dt;
      const pulse = this.timeOfDay === 'night' ? 1.15 + Math.sin(ph * 3) * 0.35 : 0.72 + Math.sin(ph * 2) * 0.22;
      mt.mesh.scale.setScalar(pulse);
    }

    // 9. Update living stylized Cartoon 3D human community (stroll, talk, run, greet player!)
    this._stepNpcs(dt);
  }

  _applyCameraTransform(dt) {
    if (this._debugCamOverride) {
      this.camera.position.copy(this._debugCamOverride.pos);
      this.camera.lookAt(this._debugCamOverride.look);
      return;
    }

    const camAlpha = dt >= 1 ? 1 : 1 - Math.exp(-8.5 * dt);
    this.camYaw += (this.targetCamYaw - this.camYaw) * camAlpha;
    this.camPitch += (this.targetCamPitch - this.camPitch) * camAlpha;
    this.camDist += (this.targetCamDist - this.camDist) * camAlpha;

    const fx = Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);

    let focusX = this.playerPos.x;
    let focusY = CAMERA_MODE_CONFIG.explore.lookHeight;
    let focusZ = this.playerPos.z;
    let ignoreId = null;

    if (this.cameraMode === 'inspect' && this._inspectFrame) {
      focusX = this._inspectFrame.focusX;
      focusY = this._inspectFrame.focusY;
      focusZ = this._inspectFrame.focusZ;
      ignoreId = this.inspectedBuildingId;
    } else if (this.cameraMode === 'build' || this.buildMode) {
      focusY = CAMERA_MODE_CONFIG.build.lookHeight;
      if (this.preview) {
        focusX = this.playerPos.x * 0.25 + this.preview.x * 0.75;
        focusZ = this.playerPos.z * 0.25 + this.preview.z * 0.75;
      }
    } else {
      // Scenic elevated explore view framing Pharaoh Lion + Fountain + Palace skyline cleanly
      focusX = this.playerPos.x + fx * CAMERA_MODE_CONFIG.explore.forwardLead;
      focusZ = this.playerPos.z + fz * CAMERA_MODE_CONFIG.explore.forwardLead;
    }

    const followAlpha = dt >= 1 ? 1 : 1 - Math.exp(-7.8 * dt);
    this.camLookTarget.x += (focusX - this.camLookTarget.x) * followAlpha;
    this.camLookTarget.y += (focusY - this.camLookTarget.y) * followAlpha;
    this.camLookTarget.z += (focusZ - this.camLookTarget.z) * followAlpha;

    const safeDist = this.cameraMode === 'build'
      ? this.camDist
      : computeCollisionSafeDist(
          this.camLookTarget,
          this.camYaw,
          this.camPitch,
          this.camDist,
          this.cityData.buildings,
          ignoreId
        );

    const distAlpha = dt >= 1 ? 1 : 1 - Math.exp((safeDist < this._camActualDist ? -15 : -6.5) * dt);
    this._camActualDist += (safeDist - this._camActualDist) * distAlpha;

    const horiz = Math.cos(this.camPitch) * this._camActualDist;
    const vert = Math.sin(this.camPitch) * this._camActualDist;

    this.camera.position.set(
      this.camLookTarget.x - fx * horiz,
      Math.max(1.35, this.camLookTarget.y + vert),
      this.camLookTarget.z - fz * horiz
    );
    this.camera.lookAt(this.camLookTarget);
  }

  _stepNpcs(dt) {
    const damp = Math.exp(-9 * dt);
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const toPlayerX = this.playerPos.x - n.x;
      const toPlayerZ = this.playerPos.z - n.z;
      const playerDist = Math.hypot(toPlayerX, toPlayerZ);

      // 1. Dynamic friendly waving greeting whenever the Pharaoh Lion walks near a citizen!
      if (!this.buildMode && playerDist < 4.2) {
        n.greetingPlayer = true;
        const greetYaw = Math.atan2(toPlayerX, toPlayerZ);
        n.yaw += shortestAngleDelta(n.yaw, greetYaw) * (1 - Math.exp(-9 * dt));
        n.leftLeg.rotation.x *= damp;
        n.rightLeg.rotation.x *= damp;
        n.leftArm.rotation.x *= damp;
        n.leftArm.rotation.z *= damp;
        // Raise right arm overhead & wave cheerfully!
        const wave = Math.sin(this.elapsed * 9.5 + i) * 0.34;
        n.rightArm.rotation.z += (-2.55 + wave - n.rightArm.rotation.z) * (1 - Math.exp(-12 * dt));
        n.rightArm.rotation.x += (-0.28 - n.rightArm.rotation.x) * (1 - Math.exp(-12 * dt));
        n.headPivot.rotation.x = Math.sin(this.elapsed * 5.2 + i) * 0.11;
        n.headPivot.rotation.y *= damp;
        n.bodyPivot.position.y = Math.abs(Math.sin(this.elapsed * 4.8 + i)) * 0.035;
        n.root.position.set(n.x, 0, n.z);
        n.root.rotation.y = n.yaw;
        continue;
      }
      n.greetingPlayer = false;

      // 2. Social pair conversation & landmark plaza idlers
      if (!n.route || n.activity === 'talk_pair_a' || n.activity === 'talk_pair_b' || n.activity === 'idle_plaza') {
        const faceTarget = n.facePos || [0, 0];
        const baseYaw = Math.atan2(faceTarget[0] - n.x, faceTarget[1] - n.z);
        n.yaw += shortestAngleDelta(n.yaw, baseYaw) * (1 - Math.exp(-6 * dt));
        n.leftLeg.rotation.x *= damp;
        n.rightLeg.rotation.x *= damp;

        if (n.activity === 'talk_pair_a' || n.activity === 'talk_pair_b') {
          // Animated expressive Egyptian plaza conversation with alternating hand gestures & nods
          const talkT = this.elapsed * 2.6 + i * 2.1;
          const isSpeaking = Math.sin(talkT * 0.65) > 0;
          n.headPivot.rotation.x = isSpeaking ? Math.sin(talkT * 2.4) * 0.1 : Math.sin(talkT * 1.4) * 0.08;
          n.headPivot.rotation.y = Math.sin(talkT * 0.9) * 0.14;
          n.torso.rotation.y = Math.sin(talkT * 0.7) * 0.08;
          if (isSpeaking) {
            n.rightArm.rotation.x = -0.58 + Math.sin(talkT * 2.8) * 0.28;
            n.rightArm.rotation.z = -0.22 + Math.cos(talkT * 2.1) * 0.14;
            n.leftArm.rotation.x = -0.32 + Math.cos(talkT * 2.2) * 0.2;
            n.leftArm.rotation.z = 0.18;
          } else {
            n.rightArm.rotation.x *= damp;
            n.rightArm.rotation.z *= damp;
            n.leftArm.rotation.x *= damp;
            n.leftArm.rotation.z *= damp;
          }
        } else {
          // Calm ambient plaza breathing & glancing around
          n.headPivot.rotation.y = Math.sin(this.elapsed * 1.1 + i * 1.7) * 0.36;
          n.headPivot.rotation.x = Math.sin(this.elapsed * 1.6 + i) * 0.04;
          n.rightArm.rotation.x *= damp;
          n.rightArm.rotation.z *= damp;
          n.leftArm.rotation.x *= damp;
          n.leftArm.rotation.z *= damp;
        }
        n.bodyPivot.position.y = Math.sin(this.elapsed * 2.2 + i) * 0.014;
        n.root.position.set(n.x, 0, n.z);
        n.root.rotation.y = n.yaw;
        continue;
      }

      // 3. Strolling & playful running citizens along city boulevards
      if (n.pauseTimer > 0) {
        n.pauseTimer -= dt;
        n.leftLeg.rotation.x *= damp;
        n.rightLeg.rotation.x *= damp;
        n.leftArm.rotation.x *= damp;
        n.leftArm.rotation.z *= damp;
        n.rightArm.rotation.x *= damp;
        n.rightArm.rotation.z *= damp;
        n.headPivot.rotation.y = Math.sin(this.elapsed * 1.8 + i) * 0.38;
        n.headPivot.rotation.x *= damp;
        n.bodyPivot.position.y = Math.sin(this.elapsed * 2.4 + i) * 0.012;
        continue;
      }

      const wp = n.route[n.wpIndex];
      const dx = wp[0] - n.x;
      const dz = wp[1] - n.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.45) {
        n.wpIndex = (n.wpIndex + 1) % n.route.length;
        n.pauseTimer = n.activity === 'play_run' ? 0.35 : 1.0 + ((i * 7) % 4) * 0.35;
        continue;
      }

      const dirX = dx / dist;
      const dirZ = dz / dist;
      const nx = n.x + dirX * n.speed * dt;
      const nz = n.z + dirZ * n.speed * dt;

      const safe = resolvePlayerCollision(nx, nz, {
        radius: 0.52,
        buildings: this.cityData.buildings,
        unlockedZones: this.cityData.unlockedZones,
        staticCircles: [
          ...this.staticCircles,
          { x: this.playerPos.x, z: this.playerPos.z, radius: 0.95 },
        ],
      });
      n.x = safe.x;
      n.z = safe.z;
      const targetYaw = Math.atan2(dirX, dirZ);
      n.yaw += shortestAngleDelta(n.yaw, targetYaw) * (1 - Math.exp(-8.5 * dt));

      const isRun = n.activity === 'play_run';
      const freq = isRun ? 11.5 : 7.4;
      const swing = isRun ? 0.68 : 0.44;
      n.walkPhase += dt * freq;
      const sw = Math.sin(n.walkPhase) * swing;
      n.leftLeg.rotation.x = sw;
      n.rightLeg.rotation.x = -sw;
      n.leftArm.rotation.x = -sw * 0.85;
      n.rightArm.rotation.x = sw * 0.85;
      n.leftArm.rotation.z = 0.08;
      n.rightArm.rotation.z = -0.08;
      n.torso.rotation.y = Math.sin(n.walkPhase) * 0.07;
      n.headPivot.rotation.y = Math.sin(n.walkPhase * 0.5) * 0.08;
      n.headPivot.rotation.x = isRun ? 0.08 : 0;
      n.bodyPivot.position.y = Math.abs(Math.sin(n.walkPhase)) * (isRun ? 0.085 : 0.045);
      n.root.position.set(n.x, 0, n.z);
      n.root.rotation.y = n.yaw;
    }
  }

  getDebugSnapshot() {
    return {
      running: this.running,
      buildMode: this.buildMode,
      cameraMode: this.cameraMode,
      inspectedBuildingId: this.inspectedBuildingId,
      assetsLoaded: Boolean(this.assets && this.assets.assetsLoaded),
      playerPos: { x: +this.playerPos.x.toFixed(2), z: +this.playerPos.z.toFixed(2), yaw: +this.playerYaw.toFixed(3) },
      playerSpeed: +this.playerSpeed.toFixed(2),
      lionState: this.lionRig ? this.lionRig.state : null,
      lionCosmetic: this.cosmeticId,
      camYaw: +this.camYaw.toFixed(3),
      camPitch: +this.camPitch.toFixed(3),
      camDist: +this._camActualDist.toFixed(2),
      zoomPresetIdx: this.zoomPresetIdx,
      camPos: {
        x: +this.camera.position.x.toFixed(2),
        y: +this.camera.position.y.toFixed(2),
        z: +this.camera.position.z.toFixed(2),
      },
      nearestInteractiveId: this.nearestInteractiveId,
      buildingCount: this.buildingEntries.size,
      npcCount: this.npcs.length,
      greetingNpcIds: this.npcs.filter((n) => n.greetingPlayer).map((n) => n.id),
      preview: this.getPreviewState(),
      renderInfo: {
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
      },
    };
  }

  dispose() {
    this.stop();
    const dom = this.renderer && this.renderer.domElement;
    if (dom) {
      dom.removeEventListener('pointerdown', this._onPointerDown);
      if (this._onWheel) dom.removeEventListener('wheel', this._onWheel);
    }
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('resize', this._onResize);
    if (this._envTex) {
      this._envTex.dispose();
      this._envTex = null;
    }
    if (this.renderer) this.renderer.dispose();
  }
}

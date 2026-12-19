import * as THREE from 'three';
import { PharaohLionRig, LION_STATES } from '../game/PharaohLionRig.js';
import { CityAssetFactory } from './CityAssetFactory.js';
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
} from './CityGrid.js';

function shortestAngleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const NPC_ROUTES = [
  [[-4.2, -3.5], [4.2, -3.5], [4.2, 3.8], [-4.2, 3.8]],
  [[-1.6, 13.0], [-1.6, 4.5], [1.6, 4.5], [1.6, 13.0]],
  [[-12.5, -1.2], [-4.8, -1.2], [-4.8, 1.4], [-12.5, 1.4]],
  [[4.8, -1.2], [11.5, -1.2], [11.5, 1.5], [4.8, 1.5]],
  [[-2.0, -7.2], [2.0, -7.2], [2.0, -4.4], [-2.0, -4.4]],
  [[-6.0, 9.5], [5.5, 9.5], [5.5, 13.2], [-6.0, 13.2]],
];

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

    // Smooth third-person orbit & follow camera
    this.camYaw = Math.PI;
    this.targetCamYaw = Math.PI;
    this.camPitch = 0.48;
    this.targetCamPitch = 0.48;
    this.camDist = 11.4;
    this.targetCamDist = 11.4;
    this.camLookTarget = new THREE.Vector3(0, 1.25, 5.5);

    // Pointer / Touch state for orbit & build dragging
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
    this.buildingEntries = new Map(); // id -> { record, spec, group, lodHighDetail, animated }
    this.staticCircles = [];
    this.npcs = [];
    this.fountainParticles = [];
    this.burstParticles = [];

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
      antialias: !this.isLowTierGpu,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const maxDpr = this.isLowTierGpu ? 1.0 : 1.35;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = this.isLowTierGpu ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = false; // Crisp baked contact shadows keep 60 FPS target budget clean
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
    let maxDpr = this.isLowTierGpu ? 1.25 : 1.75;
    if (quality === 'eco') maxDpr = 1.0;
    else if (quality === 'high') maxDpr = 2.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.resize();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x88d4ff);
    this.scene.fog = new THREE.Fog(0xf4dba8, 38, 108);

    this.camera = new THREE.PerspectiveCamera(48, 9 / 16, 0.25, 175);
    this.resize();

    this.hemiLight = new THREE.HemisphereLight(0xfffef8, 0xd8a862, 1.08);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5db, 1.38);
    this.sunLight.position.set(16, 28, 18);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x82e6ff, 0.36);
    this.rimLight.position.set(-18, 12, -16);
    this.scene.add(this.rimLight);

    this.timeOfDay = 'day';
    this.assets = new CityAssetFactory();
  }

  setTimeOfDay(mode = 'day') {
    const m = ['day', 'sunset', 'night'].includes(mode) ? mode : 'day';
    this.timeOfDay = m;
    if (m === 'sunset') {
      this.scene.background.setHex(0xf4976c);
      this.scene.fog.color.setHex(0xf3a678);
      this.hemiLight.color.setHex(0xffd2a6);
      this.hemiLight.groundColor.setHex(0x8e4c36);
      this.hemiLight.intensity = 0.94;
      this.sunLight.color.setHex(0xff9b42);
      this.sunLight.position.set(-22, 13, 14);
      this.sunLight.intensity = 1.42;
      this.rimLight.color.setHex(0xa864ff);
      this.rimLight.intensity = 0.55;
    } else if (m === 'night') {
      this.scene.background.setHex(0x0c1b47);
      this.scene.fog.color.setHex(0x13275e);
      this.hemiLight.color.setHex(0x6fa8ff);
      this.hemiLight.groundColor.setHex(0x1b274d);
      this.hemiLight.intensity = 0.72;
      this.sunLight.color.setHex(0x9ecaff);
      this.sunLight.position.set(12, 24, -14);
      this.sunLight.intensity = 0.85;
      this.rimLight.color.setHex(0xffcc55);
      this.rimLight.intensity = 0.65;
    } else {
      this.scene.background.setHex(0x88d4ff);
      this.scene.fog.color.setHex(0xf4dba8);
      this.hemiLight.color.setHex(0xfffef8);
      this.hemiLight.groundColor.setHex(0xd8a862);
      this.hemiLight.intensity = 1.08;
      this.sunLight.color.setHex(0xfff5db);
      this.sunLight.position.set(16, 28, 18);
      this.sunLight.intensity = 1.38;
      this.rimLight.color.setHex(0x82e6ff);
      this.rimLight.intensity = 0.36;
    }
    if (this.assets) this.assets.setNightGlow(m);
  }

  _initWorld() {
    const terrain = this.assets.createWorldTerrain();
    this.terrainRoot = terrain.root;
    this.eastLockGroup = terrain.eastLockGroup;
    this.zoneLockGroups = terrain.zoneLockGroups || { east_oasis: terrain.eastLockGroup };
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
  }

  _initPlayer() {
    this.playerContainer = new THREE.Group();
    this.playerContainer.name = 'cityPlayerContainer';
    this.scene.add(this.playerContainer);

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), this.assets.mats.shadowDisc);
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
    this.lionRig.root.scale.setScalar(0.76);
    this.lionRig.root.position.set(0, 0.02, 0);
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
    NPC_ROUTES.forEach((route, i) => {
      const npcMesh = this.assets.createCitizenMesh(i);
      const start = route[0];
      npcMesh.root.position.set(start[0], 0, start[1]);
      this.scene.add(npcMesh.root);
      this.npcs.push({
        ...npcMesh,
        route,
        wpIndex: 1 % route.length,
        x: start[0],
        z: start[1],
        yaw: 0,
        speed: 1.35 + (i % 3) * 0.25,
        pauseTimer: (i % 3) * 0.5,
        walkPhase: i * 1.4,
      });
    });
  }

  _initEffectsPool() {
    // Pooled fountain splash droplets (20 spheres, zero runtime allocation)
    const dropGeo = new THREE.SphereGeometry(0.085, 6, 6);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(dropGeo, this.assets.mats.cyanGlow);
      this.scene.add(m);
      this.fountainParticles.push({
        mesh: m,
        phase: (i / 20) * Math.PI * 2,
        angle: (i / 20) * Math.PI * 2 * 2.3,
        speed: 0.75 + (i % 4) * 0.12,
      });
    }

    // Pooled golden starburst / placement dust particles (16 spheres)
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
        this.buildingsGroup.add(built.group);
        this.buildingEntries.set(rec.id, {
          record: rec,
          spec,
          group: built.group,
          lodHighDetail: built.lodHighDetail,
          animated: built.animated,
        });
      }
    }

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
    this.camLookTarget.set(safe.x, 1.25, safe.z);
    this._applyCameraTransform(1);
  }

  // ==================== BUILD MODE CONTROLLER ====================
  setBuildMode(enabled) {
    this.buildMode = Boolean(enabled);
    this.gridHelper.visible = this.buildMode;
    if (!this.buildMode) {
      this.cancelPreview();
      this.targetCamPitch = 0.48;
      this.targetCamDist = 11.4;
    } else {
      this.targetCamPitch = 0.68;
      this.targetCamDist = 14.5;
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
    this.targetCamYaw += deltaYaw;
    this.targetCamPitch = THREE.MathUtils.clamp(this.targetCamPitch + deltaPitch, 0.26, 0.86);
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
      if (!this.running) return;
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
      if (e.pointerId === this._buildDragPointerId) {
        this._buildDragPointerId = null;
        this._buildDragging = false;
        return;
      }
      if (e.pointerId === this._orbitPointerId) {
        this._orbitPointerId = null;
        const moved = Math.hypot(e.clientX - this._pointerDownClient.x, e.clientY - this._pointerDownClient.y);
        // Clean tap in Build Mode: move active preview to tapped ground OR pick up an existing building!
        if (this.buildMode && moved < 10) {
          if (this.preview) {
            const pt = this._clientToGround(e.clientX, e.clientY);
            if (pt) this.setPreviewPosition(pt.x, pt.z);
          } else {
            const pickedId = this._pickBuildingAtClient(e.clientX, e.clientY);
            if (pickedId) {
              this.startMoveBuilding(pickedId);
            }
          }
        }
      }
    };

    this._onKeyDown = (e) => {
      if (!this.running) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.keys.add(e.code);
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

    // 4. Smooth third-person camera spring follow & orbit
    this._applyCameraTransform(dt);

    // 5. Building proximity sensor (disabled while in Build Mode)
    if (!this.buildMode) {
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

    // 6. Animate building ornaments + periodic distance LOD culling
    this._lodTimer += dt;
    const doLod = this._lodTimer >= 0.16;
    if (doLod) this._lodTimer = 0;

    for (const entry of this.buildingEntries.values()) {
      if (doLod && entry.lodHighDetail) {
        const dx = this.camera.position.x - entry.group.position.x;
        const dz = this.camera.position.z - entry.group.position.z;
        entry.lodHighDetail.visible = dx * dx + dz * dz < 29 * 29;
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

    // 7. Animate central fountain water jet & pooled splash droplets
    if (this.fountain) {
      this.fountain.waterDisc.rotation.y += 0.35 * dt;
      const jetPulse = 1 + Math.sin(this.elapsed * 6.0) * 0.08;
      this.fountain.jetCore.scale.set(1, jetPulse, 1);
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

    // 8. Step pooled burst particles (build / upgrade celebration)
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

    // 9. Update ambient strolling Egyptian NPC citizens
    this._stepNpcs(dt);
  }

  _applyCameraTransform(dt) {
    const camAlpha = dt >= 1 ? 1 : 1 - Math.exp(-8.5 * dt);
    this.camYaw += (this.targetCamYaw - this.camYaw) * camAlpha;
    this.camPitch += (this.targetCamPitch - this.camPitch) * camAlpha;
    this.camDist += (this.targetCamDist - this.camDist) * camAlpha;

    // In Build Mode with an active preview, frame cleanly between player and preview
    let focusX = this.playerPos.x;
    let focusZ = this.playerPos.z;
    if (this.buildMode && this.preview) {
      focusX = this.playerPos.x * 0.3 + this.preview.x * 0.7;
      focusZ = this.playerPos.z * 0.3 + this.preview.z * 0.7;
    }

    const followAlpha = dt >= 1 ? 1 : 1 - Math.exp(-7.5 * dt);
    this.camLookTarget.x += (focusX - this.camLookTarget.x) * followAlpha;
    this.camLookTarget.y += (1.28 - this.camLookTarget.y) * followAlpha;
    this.camLookTarget.z += (focusZ - this.camLookTarget.z) * followAlpha;

    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;
    const fx = Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);

    this.camera.position.set(
      this.camLookTarget.x - fx * horiz,
      this.camLookTarget.y + vert,
      this.camLookTarget.z - fz * horiz
    );
    this.camera.lookAt(this.camLookTarget);
  }

  _stepNpcs(dt) {
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      if (n.pauseTimer > 0) {
        n.pauseTimer -= dt;
        n.leftLeg.rotation.x *= 0.85;
        n.rightLeg.rotation.x *= 0.85;
        n.head.rotation.y = Math.sin(this.elapsed * 2 + i) * 0.35;
        continue;
      }
      const wp = n.route[n.wpIndex];
      const dx = wp[0] - n.x;
      const dz = wp[1] - n.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.45) {
        n.wpIndex = (n.wpIndex + 1) % n.route.length;
        n.pauseTimer = 1.1 + ((i * 7) % 5) * 0.35;
        continue;
      }
      const dirX = dx / dist;
      const dirZ = dz / dist;
      const nx = n.x + dirX * n.speed * dt;
      const nz = n.z + dirZ * n.speed * dt;

      // Gentle avoidance around fountain & player
      const safe = resolvePlayerCollision(nx, nz, {
        radius: 0.55,
        buildings: this.cityData.buildings,
        unlockedZones: this.cityData.unlockedZones,
        staticCircles: [
          ...this.staticCircles,
          { x: this.playerPos.x, z: this.playerPos.z, radius: 0.9 },
        ],
      });
      n.x = safe.x;
      n.z = safe.z;
      const targetYaw = Math.atan2(dirX, dirZ);
      n.yaw += shortestAngleDelta(n.yaw, targetYaw) * (1 - Math.exp(-8 * dt));

      n.walkPhase += dt * 7.5;
      n.leftLeg.rotation.x = Math.sin(n.walkPhase) * 0.42;
      n.rightLeg.rotation.x = -Math.sin(n.walkPhase) * 0.42;
      n.head.rotation.y = 0;
      n.root.position.set(n.x, Math.abs(Math.sin(n.walkPhase)) * 0.05, n.z);
      n.root.rotation.y = n.yaw;
    }
  }

  getDebugSnapshot() {
    return {
      running: this.running,
      buildMode: this.buildMode,
      playerPos: { x: +this.playerPos.x.toFixed(2), z: +this.playerPos.z.toFixed(2), yaw: +this.playerYaw.toFixed(3) },
      playerSpeed: +this.playerSpeed.toFixed(2),
      lionState: this.lionRig ? this.lionRig.state : null,
      lionCosmetic: this.cosmeticId,
      camYaw: +this.camYaw.toFixed(3),
      camPitch: +this.camPitch.toFixed(3),
      camPos: {
        x: +this.camera.position.x.toFixed(2),
        y: +this.camera.position.y.toFixed(2),
        z: +this.camera.position.z.toFixed(2),
      },
      nearestInteractiveId: this.nearestInteractiveId,
      buildingCount: this.buildingEntries.size,
      npcCount: this.npcs.length,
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
    }
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('resize', this._onResize);
    if (this.renderer) this.renderer.dispose();
  }
}

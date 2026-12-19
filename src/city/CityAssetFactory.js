import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

/**
 * Merges static sibling meshes sharing identical material inside a group to reduce WebGL draw calls.
 */
export function batchGroupByMaterial(group, excludeSet = new Set()) {
  if (!group || !Array.isArray(group.children)) return;
  const byMat = new Map();
  for (let i = 0; i < group.children.length; i++) {
    const ch = group.children[i];
    if (!ch.isMesh || excludeSet.has(ch) || !ch.geometry || !ch.material) continue;
    let list = byMat.get(ch.material);
    if (!list) {
      list = [];
      byMat.set(ch.material, list);
    }
    list.push(ch);
  }
  const tmpM = new THREE.Matrix4();
  byMat.forEach((meshes, mat) => {
    if (meshes.length < 2) return;
    const geos = [];
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      m.updateMatrix();
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      tmpM.copy(m.matrix);
      g.applyMatrix4(tmpM);
      if (!g.attributes.normal) g.computeVertexNormals();
      for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') g.deleteAttribute(attr);
      }
      if (!g.attributes.uv) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      }
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false);
    if (!merged) return;
    for (let i = 0; i < meshes.length; i++) group.remove(meshes[i]);
    const combined = new THREE.Mesh(merged, mat);
    group.add(combined);
  });
}

export class CityAssetFactory {
  constructor() {
    this._initTextures();
    this._initMaterials();
  }

  _initTextures() {
    // 1. Sunlit Egyptian City Ground (1024x1024 world map covering [-26..+26] x [-26..+26])
    this.groundTex = this._makeGroundTexture();
    this.sandstoneTex = this._makeSandstoneTexture();
    this.awningBlueTex = this._makeStripedTexture('#1855d6', '#ffd644');
    this.awningPurpleTex = this._makeStripedTexture('#7928ca', '#fff4df');
    this.waterTex = this._makeWaterTexture();
    this.shadowDiscTex = this._makeShadowDiscTexture();
  }

  _makeGroundTexture() {
    const c = makeCanvas(1024, 1024);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const W = 1024;
    const H = 1024;
    const toPx = (world) => ((world + 26) / 52) * W;

    // Warm sunlit golden oasis sand base
    const sandGrad = ctx.createRadialGradient(W * 0.48, H * 0.5, 60, W * 0.5, H * 0.5, W * 0.6);
    sandGrad.addColorStop(0, '#f7dfb0');
    sandGrad.addColorStop(0.55, '#ecc886');
    sandGrad.addColorStop(1, '#d8aa62');
    ctx.fillStyle = sandGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle limestone tile grid across walkable city core [-17.5..13.5, -17.5..17.5]
    const cx0 = toPx(-17.5);
    const cx1 = toPx(13.5);
    const cz0 = toPx(-17.5);
    const cz1 = toPx(17.5);

    ctx.fillStyle = '#f3dfb8';
    ctx.fillRect(cx0, cz0, cx1 - cx0, cz1 - cz0);

    // Oasis emerald grass lawn quadrants framing the stone boulevards
    const grassPads = [
      [-16.6, -16.6, 13.0, 12.6],
      [3.6, -16.6, 9.2, 12.6],
      [-16.6, 3.8, 13.0, 12.8],
      [3.6, 3.8, 9.2, 12.8],
    ];
    ctx.fillStyle = '#79c255';
    grassPads.forEach(([x, z, w, h]) => {
      const px = toPx(x);
      const pz = toPx(z);
      const pw = (w / 52) * W;
      const ph = (h / 52) * H;
      ctx.beginPath();
      ctx.roundRect(px, pz, pw, ph, 18);
      ctx.fill();
      ctx.strokeStyle = '#e7c27c';
      ctx.lineWidth = 6;
      ctx.stroke();
    });

    // East Oasis Expansion Parcel [13.5..23.5, -15.5..15.5]
    const ex0 = toPx(13.6);
    const ex1 = toPx(23.5);
    const ez0 = toPx(-15.5);
    const ez1 = toPx(15.5);
    ctx.fillStyle = '#73be65';
    ctx.beginPath();
    ctx.roundRect(ex0, ez0, ex1 - ex0, ez1 - ez0, 20);
    ctx.fill();
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Grand Limestone Boulevards (Cross axes + circular royal promenade)
    ctx.fillStyle = '#f6e7c7';
    // North-South grand avenue
    ctx.fillRect(toPx(-3.2), toPx(-17.2), (6.4 / 52) * W, (34.4 / 52) * H);
    // East-West avenue
    ctx.fillRect(toPx(-17.2), toPx(-3.0), (40.4 / 52) * W, (6.0 / 52) * H);

    // Subtle stone flagstone lines
    ctx.strokeStyle = 'rgba(176, 136, 76, 0.24)';
    ctx.lineWidth = 2;
    const step = (1.6 / 52) * W;
    for (let x = cx0; x <= ex1; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, cz0);
      ctx.lineTo(x, cz1);
      ctx.stroke();
    }
    for (let y = cz0; y <= cz1; y += step) {
      ctx.beginPath();
      ctx.moveTo(cx0, y);
      ctx.lineTo(ex1, y);
      ctx.stroke();
    }

    // Central Royal Plaza Medallion around (0, 0)
    const midX = toPx(0);
    const midZ = toPx(0);
    const plazaR = (6.8 / 52) * W;
    ctx.fillStyle = '#faedd1';
    ctx.beginPath();
    ctx.arc(midX, midZ, plazaR, 0, Math.PI * 2);
    ctx.fill();

    // Lapis blue & metallic gold mosaic rings
    ctx.strokeStyle = '#1b57d6';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(midX, midZ, plazaR - 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f5be20';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(midX, midZ, plazaR - 18, 0, Math.PI * 2);
    ctx.stroke();

    // Radial compass rays on plaza
    ctx.strokeStyle = 'rgba(229, 173, 35, 0.45)';
    ctx.lineWidth = 4;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(midX + Math.cos(ang) * (plazaR * 0.42), midZ + Math.sin(ang) * (plazaR * 0.42));
      ctx.lineTo(midX + Math.cos(ang) * (plazaR - 20), midZ + Math.sin(ang) * (plazaR - 20));
      ctx.stroke();
    }

    // Golden Palace approach carpet leading from Plaza to Royal Palace at (0, -11.5)
    ctx.fillStyle = '#1b52c9';
    ctx.fillRect(toPx(-1.45), toPx(-10.2), (2.9 / 52) * W, (4.2 / 52) * H);
    ctx.strokeStyle = '#ffd542';
    ctx.lineWidth = 5;
    ctx.strokeRect(toPx(-1.35), toPx(-10.1), (2.7 / 52) * W, (4.0 / 52) * H);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  _makeSandstoneTexture() {
    const c = makeCanvas(256, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f2d399';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(166, 118, 56, 0.28)';
    ctx.lineWidth = 3;
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = (row % 2) * 32;
      for (let x = offset; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
    // Decorative golden hieroglyph frieze band along top
    ctx.fillStyle = '#194fc9';
    ctx.fillRect(0, 6, 256, 18);
    ctx.fillStyle = '#ffd84d';
    for (let x = 10; x < 250; x += 24) {
      ctx.fillRect(x, 11, 12, 8);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  _makeStripedTexture(colorA, colorB) {
    const c = makeCanvas(256, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const stripes = 8;
    const sw = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, sw + 1, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  _makeWaterTexture() {
    const c = makeCanvas(256, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
    g.addColorStop(0, '#8ef8ff');
    g.addColorStop(0.55, '#29c8e8');
    g.addColorStop(1, '#0e85b8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    for (let r = 26; r < 120; r += 26) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makeShadowDiscTexture() {
    const c = makeCanvas(128, 128);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(62, 34, 6, 0.42)');
    g.addColorStop(0.65, 'rgba(62, 34, 6, 0.22)');
    g.addColorStop(1, 'rgba(62, 34, 6, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  _initMaterials() {
    this.mats = {
      ground: new THREE.MeshLambertMaterial({ map: this.groundTex, color: 0xffffff }),
      sandstone: new THREE.MeshPhongMaterial({ map: this.sandstoneTex, color: 0xfbe2b2, specular: 0xfff3d1, shininess: 22 }),
      sandstonePlain: new THREE.MeshPhongMaterial({ color: 0xf2cf92, specular: 0xffecc2, shininess: 18 }),
      sandstoneDark: new THREE.MeshPhongMaterial({ color: 0xc99652, specular: 0xffe0a8, shininess: 14 }),
      gold: new THREE.MeshPhongMaterial({ color: 0xffca28, specular: 0xfffce0, shininess: 115, emissive: 0x5c3400, emissiveIntensity: 0.22 }),
      lapis: new THREE.MeshPhongMaterial({ color: 0x1752d4, specular: 0x9ecaff, shininess: 85 }),
      purple: new THREE.MeshPhongMaterial({ color: 0x7b2cbf, specular: 0xe6b8ff, shininess: 75 }),
      emerald: new THREE.MeshPhongMaterial({ color: 0x12a86b, specular: 0xaaffdd, shininess: 85 }),
      crimson: new THREE.MeshPhongMaterial({ color: 0xd9264e, specular: 0xffb3c1, shininess: 65 }),
      wood: new THREE.MeshPhongMaterial({ color: 0x8d5524, specular: 0xc8955c, shininess: 18 }),
      rock: new THREE.MeshPhongMaterial({ color: 0xb98249, specular: 0xe8bc87, shininess: 12 }),
      darkArch: new THREE.MeshBasicMaterial({ color: 0x261509 }),
      water: new THREE.MeshPhongMaterial({ map: this.waterTex, color: 0x62ebff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.9 }),
      amethystGlow: new THREE.MeshPhongMaterial({ color: 0xc77dff, specular: 0xffffff, shininess: 140, emissive: 0x7b2cbf, emissiveIntensity: 0.55 }),
      cyanGlow: new THREE.MeshPhongMaterial({ color: 0x48f0ff, specular: 0xffffff, shininess: 140, emissive: 0x00a8c6, emissiveIntensity: 0.45 }),
      emberGlow: new THREE.MeshBasicMaterial({ color: 0xff7b1c }),
      palmTrunk: new THREE.MeshLambertMaterial({ color: 0xa36a35 }),
      palmLeaf: new THREE.MeshLambertMaterial({ color: 0x2aa84a, side: THREE.DoubleSide }),
      bushLeaf: new THREE.MeshLambertMaterial({ color: 0x3bc25c }),
      lotusPink: new THREE.MeshPhongMaterial({ color: 0xff6fa5, specular: 0xffffff, shininess: 65 }),
      awningBlue: new THREE.MeshPhongMaterial({ map: this.awningBlueTex, side: THREE.DoubleSide, shininess: 26 }),
      awningPurple: new THREE.MeshPhongMaterial({ map: this.awningPurpleTex, side: THREE.DoubleSide, shininess: 26 }),
      cream: new THREE.MeshPhongMaterial({ color: 0xfff8e6, specular: 0xffffff, shininess: 24 }),
      iron: new THREE.MeshPhongMaterial({ color: 0x424a5c, specular: 0xc2d0e8, shininess: 95 }),
      shadowDisc: new THREE.MeshBasicMaterial({ map: this.shadowDiscTex, transparent: true, depthWrite: false }),
      validRing: new THREE.MeshBasicMaterial({ color: 0x2bff88, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
      invalidRing: new THREE.MeshBasicMaterial({ color: 0xff3b52, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
      interactRing: new THREE.MeshBasicMaterial({ color: 0xffdf4d, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
      lockedFog: new THREE.MeshBasicMaterial({ color: 0xffe49c, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
    };
  }

  _addShadowDisc(group, rx, rz) {
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2.15, rz * 2.15), this.mats.shadowDisc);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.025;
    group.add(disc);
    return disc;
  }

  /**
   * Builds the sunlit Egyptian fantasy city ground, horizon pyramids, Nile oasis boundary wall,
   * and locked East Oasis parcel barrier.
   */
  createWorldTerrain() {
    const root = new THREE.Group();
    root.name = 'cityTerrain';

    // Walkable city ground plane
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), this.mats.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.name = 'cityGroundPlane';
    root.add(ground);

    // Outer sunlit desert dunes apron extending to horizon
    const desertMat = new THREE.MeshLambertMaterial({ color: 0xe6b973 });
    const outerDesert = new THREE.Mesh(new THREE.RingGeometry(25.5, 110, 32), desertMat);
    outerDesert.rotation.x = -Math.PI / 2;
    outerDesert.position.y = -0.04;
    root.add(outerDesert);

    // Distant iconic golden pyramids along the northern skyline for unmistakable Egyptian atmosphere
    const pyrConfigs = [
      { x: -34, z: -56, r: 16, h: 20 },
      { x: -10, z: -64, r: 22, h: 28 },
      { x: 24, z: -58, r: 15, h: 18 },
      { x: 48, z: -48, r: 12, h: 14 },
    ];
    const pyrMat = new THREE.MeshLambertMaterial({ color: 0xe4b05e });
    pyrConfigs.forEach((p) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 4), pyrMat);
      m.position.set(p.x, p.h * 0.5 - 0.1, p.z);
      m.rotation.y = Math.PI * 0.25;
      root.add(m);
      // Gleaming capstone
      const cap = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.18, p.h * 0.18, 4), this.mats.gold);
      cap.position.set(p.x, p.h * 0.91 - 0.1, p.z);
      cap.rotation.y = Math.PI * 0.25;
      root.add(cap);
    });

    // Shimmering Nile River ribbon far to the west
    const nile = new THREE.Mesh(new THREE.PlaneGeometry(18, 160), this.mats.water);
    nile.rotation.x = -Math.PI / 2;
    nile.position.set(-46, -0.01, -5);
    root.add(nile);

    // Low ornamental Egyptian city courtyard walls framing the north, west, and south edges
    const wallGroup = new THREE.Group();
    const addWallSegment = (x, z, w, d) => {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, d), this.mats.sandstonePlain);
      wMesh.position.set(x, 0.675, z);
      wallGroup.add(wMesh);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.2, d + 0.12), this.mats.gold);
      cap.position.set(x, 1.42, z);
      wallGroup.add(cap);
    };
    addWallSegment(-2, -18.2, 32, 0.7); // North wall
    addWallSegment(-2, 18.2, 32, 0.7); // South wall
    addWallSegment(-18.2, 0, 0.7, 36.4); // West wall
    batchGroupByMaterial(wallGroup);
    root.add(wallGroup);

    // Locked East Oasis Expansion Barrier (hidden once unlocked with Gems!)
    const eastLockGroup = new THREE.Group();
    eastLockGroup.name = 'eastOasisLockBarrier';
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 31.0), this.mats.lockedFog);
    veil.rotation.x = -Math.PI / 2;
    veil.position.set(18.5, 0.08, 0);
    eastLockGroup.add(veil);

    // Golden roped bollards marking the locked border at x = 13.7
    for (let z = -14; z <= 14; z += 4.6) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.5, 8), this.mats.sandstoneDark);
      post.position.set(13.75, 0.75, z);
      eastLockGroup.add(post);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.mats.gold);
      finial.position.set(13.75, 1.65, z);
      eastLockGroup.add(finial);
    }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 28, 6), this.mats.gold);
    rope.rotation.x = Math.PI / 2;
    rope.position.set(13.75, 1.05, 0);
    eastLockGroup.add(rope);
    root.add(eastLockGroup);

    return { root, ground, eastLockGroup };
  }

  /**
   * Builds the central Royal Lotus Fountain landmark at (0, 0).
   */
  createCentralFountain() {
    const grp = new THREE.Group();
    grp.name = 'centralLotusFountain';
    this._addShadowDisc(grp, 2.75, 2.75);

    const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.65, 0.55, 8), this.mats.sandstonePlain);
    baseRim.position.y = 0.275;
    grp.add(baseRim);

    const blueTrim = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.12, 8, 24), this.mats.lapis);
    blueTrim.rotation.x = Math.PI / 2;
    blueTrim.position.y = 0.54;
    grp.add(blueTrim);

    const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.32, 2.32, 0.06, 20), this.mats.water);
    waterDisc.position.y = 0.565;
    grp.add(waterDisc);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 1.45, 10), this.mats.sandstonePlain);
    pedestal.position.y = 0.95;
    grp.add(pedestal);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 0.45, 12), this.mats.gold);
    bowl.position.y = 1.65;
    grp.add(bowl);

    // Blooming golden lotus petals
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 5), this.mats.lotusPink);
      petal.position.set(Math.cos(a) * 0.55, 1.95, Math.sin(a) * 0.55);
      petal.rotation.z = -Math.cos(a) * 0.55;
      petal.rotation.x = Math.sin(a) * 0.55;
      grp.add(petal);
    }

    const jetCore = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 1.5, 8), this.mats.cyanGlow);
    jetCore.position.y = 2.45;
    grp.add(jetCore);

    batchGroupByMaterial(grp, new Set([waterDisc, jetCore]));
    return { group: grp, waterDisc, jetCore };
  }

  /**
   * Builds GPU-instanced palm trees, courtyard lanterns, and oasis shrubs
   * (cuts dozens of props down to just 5 InstancedMesh draw calls!).
   * Also exports static circular collider positions for player collision!
   */
  createInstancedEnvironment() {
    const envGroup = new THREE.Group();
    envGroup.name = 'instancedCityEnv';
    const staticCircles = [];

    const palmCoords = [
      [-15.8, -15.8], [-11.5, -16.2], [-6.8, -16.2], [6.8, -16.2], [11.5, -16.2],
      [-16.2, -10.2], [-16.2, -1.5], [-16.2, 10.5], [-15.8, 15.8],
      [-10.8, 16.0], [-5.2, 16.0], [5.2, 16.0], [11.0, 16.0],
      [15.8, -13.5], [21.5, -13.5], [21.8, -6.5], [21.8, 6.5], [21.5, 13.5], [15.8, 13.5],
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 3.8, 7);
    trunkGeo.translate(0, 1.9, 0);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.mats.palmTrunk, palmCoords.length);

    const frondGeo = new THREE.ConeGeometry(0.45, 2.35, 4);
    frondGeo.scale(1.0, 1.0, 0.22);
    frondGeo.rotateX(Math.PI * 0.42);
    frondGeo.translate(0, 0, 1.05);
    const frondsPerPalm = 6;
    const frondInst = new THREE.InstancedMesh(frondGeo, this.mats.palmLeaf, palmCoords.length * frondsPerPalm);

    const dummy = new THREE.Object3D();
    let fIdx = 0;
    palmCoords.forEach(([x, z], idx) => {
      const scale = 0.88 + ((idx * 17) % 10) * 0.032;
      const lean = ((idx % 2 === 0 ? 1 : -1) * 0.06);
      dummy.position.set(x, 0, z);
      dummy.rotation.set(lean, idx * 1.1, lean * 0.6);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      for (let f = 0; f < frondsPerPalm; f++) {
        const ang = (f / frondsPerPalm) * Math.PI * 2 + idx * 0.4;
        dummy.position.set(x + lean * 2.2, 3.7 * scale, z + lean * 1.4);
        dummy.rotation.set(0.24, ang, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        frondInst.setMatrixAt(fIdx++, dummy.matrix);
      }
      staticCircles.push({ x, z, radius: 0.48 });
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    frondInst.instanceMatrix.needsUpdate = true;
    envGroup.add(trunkInst, frondInst);

    // Instanced golden boulevard lantern posts along main avenues
    const lanternCoords = [
      [-3.5, -7.2], [3.5, -7.2], [-3.5, 7.2], [3.5, 7.2],
      [-7.2, -3.3], [-7.2, 3.3], [7.2, -3.3], [7.2, 3.3],
      [-13.5, -3.3], [-13.5, 3.3], [12.5, -3.3], [12.5, 3.3],
    ];
    const postGeo = new THREE.CylinderGeometry(0.11, 0.16, 2.2, 7);
    postGeo.translate(0, 1.1, 0);
    const postInst = new THREE.InstancedMesh(postGeo, this.mats.sandstoneDark, lanternCoords.length);

    const lampGeo = new THREE.OctahedronGeometry(0.24, 0);
    const lampInst = new THREE.InstancedMesh(lampGeo, this.mats.gold, lanternCoords.length);

    lanternCoords.forEach(([x, z], i) => {
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 2.35, z);
      dummy.updateMatrix();
      lampInst.setMatrixAt(i, dummy.matrix);
      staticCircles.push({ x, z, radius: 0.34 });
    });
    postInst.instanceMatrix.needsUpdate = true;
    lampInst.instanceMatrix.needsUpdate = true;
    envGroup.add(postInst, lampInst);

    // Instanced lush garden shrubs framing perimeter walls
    const shrubCoords = [
      [-14.5, -14.0], [-8.8, -16.8], [8.8, -16.8], [12.4, -14.0],
      [-16.8, -6.2], [-16.8, 6.2], [-14.0, 14.8], [-7.5, 16.8],
      [7.5, 16.8], [12.4, 14.5], [16.5, -11.5], [22.2, -2.5], [22.2, 2.5], [16.5, 11.5],
    ];
    const shrubGeo = new THREE.DodecahedronGeometry(0.62, 1);
    shrubGeo.scale(1.15, 0.72, 1.15);
    const shrubInst = new THREE.InstancedMesh(shrubGeo, this.mats.bushLeaf, shrubCoords.length);
    shrubCoords.forEach(([x, z], i) => {
      dummy.position.set(x, 0.36, z);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.16);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(i, dummy.matrix);
    });
    shrubInst.instanceMatrix.needsUpdate = true;
    envGroup.add(shrubInst);

    return { group: envGroup, staticCircles };
  }

  /**
   * Creates a unique 3D Cartoon Egyptian building mesh with level progression visuals,
   * LOD accent group (high-detail ornaments visible < 26 m), and optional animated parts!
   */
  createBuildingMesh(type, level = 1) {
    const root = new THREE.Group();
    root.name = `cityBuilding_${type}`;
    const animated = [];
    const lodHighDetail = new THREE.Group();
    lodHighDetail.name = 'lodHighDetail';

    const lvScale = 1 + Math.min(4, Math.max(0, level - 1)) * 0.04;

    if (type === 'royal_palace') {
      this._addShadowDisc(root, 3.6, 2.8);
      // Stepped golden plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.6, 4.6), this.mats.sandstonePlain);
      plinth.position.y = 0.3;
      root.add(plinth);
      // Main grand hall
      const hall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.9, 3.4), this.mats.sandstone);
      hall.position.set(0, 2.05, -0.2);
      root.add(hall);
      // Twin iconic Egyptian Pylon Towers flanking the front
      [-2.2, 2.2].forEach((tx) => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 3.8, 4), this.mats.sandstone);
        tower.rotation.y = Math.PI * 0.25;
        tower.position.set(tx, 2.5, 0.85);
        root.add(tower);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.32, 1.55), this.mats.lapis);
        cap.position.set(tx, 4.48, 0.85);
        root.add(cap);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.4, 6), this.mats.purple);
        spire.position.set(tx, 5.25, 0.85);
        root.add(spire);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), this.mats.gold);
        orb.position.set(tx, 6.02, 0.85);
        lodHighDetail.add(orb);
      });
      // Central royal dome & golden pinnacle
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.lapis);
      dome.position.set(0, 3.45, -0.2);
      root.add(dome);
      const centralSpire = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.75 * lvScale, 6), this.mats.gold);
      centralSpire.position.set(0, 5.4, -0.2);
      root.add(centralSpire);
      // Arched lapis palace doorway + golden staircase
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 0.3), this.mats.lapis);
      door.position.set(0, 1.6, 1.52);
      root.add(door);
      const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), this.mats.gold);
      sunDisc.position.set(0, 2.85, 1.64);
      lodHighDetail.add(sunDisc);
      const steps = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 0.9), this.mats.gold);
      steps.position.set(0, 0.18, 2.25);
      root.add(steps);
      // Floating level crown ring for Lv 2+
      if (level >= 2) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 8, 20), this.mats.gold);
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, 5.85, -0.2);
        lodHighDetail.add(halo);
        animated.push({ mesh: halo, kind: 'spin', speed: 1.2 });
      }
    } else if (type === 'gold_mine') {
      this._addShadowDisc(root, 2.6, 2.3);
      // Sculpted rocky mine mound
      const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(2.05, 1), this.mats.rock);
      mound.scale.set(1.12, 0.95, 0.95);
      mound.position.set(0, 1.35, -0.2);
      root.add(mound);
      // Cavern portal frame + dark mine shaft
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.75, 0.9), this.mats.darkArch);
      shaft.position.set(0, 0.95, 1.15);
      root.add(shaft);
      [-0.95, 0.95].forEach((bx) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.1, 0.28), this.mats.wood);
        beam.position.set(bx, 1.05, 1.58);
        root.add(beam);
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.3, 0.36), this.mats.wood);
      lintel.position.set(0, 2.1, 1.58);
      root.add(lintel);
      // Gleaming gold ore veins embedded in rock + stacked gold bullion cart
      [[-1.1, 1.9, 0.8], [1.2, 1.5, 0.7], [0.2, 2.75, -0.1], [-0.7, 2.4, 0.2]].forEach(([gx, gy, gz]) => {
        const ore = new THREE.Mesh(new THREE.OctahedronGeometry(0.36 * lvScale, 0), this.mats.gold);
        ore.position.set(gx, gy, gz);
        lodHighDetail.add(ore);
      });
      const cartBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.58, 0.9), this.mats.iron);
      cartBody.position.set(0.85, 0.45, 1.62);
      root.add(cartBody);
      const goldHeap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), this.mats.gold);
      goldHeap.scale.set(1.1, 0.72, 0.9);
      goldHeap.position.set(0.85, 0.88, 1.62);
      lodHighDetail.add(goldHeap);
      animated.push({ mesh: goldHeap, kind: 'bob', baseY: 0.88, amp: 0.04, speed: 2.6 });
    } else if (type === 'gem_temple') {
      this._addShadowDisc(root, 2.4, 2.4);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.25, 0.65, 8), this.mats.sandstonePlain);
      base.position.y = 0.325;
      root.add(base);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.14, 8, 24), this.mats.purple);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.68;
      root.add(ring);
      // 6 sacred temple lotus pillars
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.45, 8), this.mats.sandstone);
        col.position.set(Math.cos(a) * 1.45, 1.85, Math.sin(a) * 1.45);
        root.add(col);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.18, 0.3, 8), this.mats.gold);
        cap.position.set(Math.cos(a) * 1.45, 3.15, Math.sin(a) * 1.45);
        root.add(cap);
      }
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.95, 0.55, 6), this.mats.purple);
      roof.position.y = 3.55;
      root.add(roof);
      // Floating animated giant crystal above the Gem Temple!
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.82 * lvScale, 0), this.mats.amethystGlow);
      crystal.scale.set(0.85, 1.45, 0.85);
      crystal.position.y = 4.95;
      root.add(crystal);
      animated.push({ mesh: crystal, kind: 'floatSpin', baseY: 4.95, amp: 0.24, speed: 2.1 });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 20), this.mats.cyanGlow);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 4.95;
      lodHighDetail.add(halo);
      animated.push({ mesh: halo, kind: 'spin', speed: -1.6 });
    } else if (type === 'cannon_workshop') {
      this._addShadowDisc(root, 2.55, 2.25);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 3.8), this.mats.sandstonePlain);
      floor.position.y = 0.21;
      root.add(floor);
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.2, 1.5), this.mats.sandstone);
      backWall.position.set(0, 1.5, -0.95);
      root.add(backWall);
      // Striped blue & gold artisan workshop awning roof
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 2.95, 1.35, 4), this.mats.awningBlue);
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(1.18, 1, 1.0);
      roof.position.set(0, 3.25, 0);
      root.add(roof);
      // Corner columns
      [[-1.8, 1.4], [1.8, 1.4]].forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.4, 8), this.mats.gold);
        col.position.set(px, 1.6, pz);
        root.add(col);
      });
      // Glowing forge hearth + anvil
      const forge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.8), this.mats.iron);
      forge.position.set(-1.15, 0.86, 0.5);
      root.add(forge);
      const embers = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), this.mats.emberGlow);
      embers.scale.set(1.1, 0.55, 0.9);
      embers.position.set(-1.15, 1.36, 0.5);
      lodHighDetail.add(embers);
      // Mini Royal Cannon showcase on turntable out front!
      const showcase = new THREE.Group();
      showcase.position.set(0.65, 0.72, 0.9);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.25, 12), this.mats.lapis);
      barrel.rotation.x = Math.PI * 0.36;
      showcase.add(barrel);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 6, 14), this.mats.gold);
      rim.position.set(0, 0.24, 0.56);
      rim.rotation.x = -Math.PI * 0.14;
      showcase.add(rim);
      lodHighDetail.add(showcase);
      animated.push({ mesh: showcase, kind: 'spin', speed: 0.9 });
    } else if (type === 'hero_academy') {
      this._addShadowDisc(root, 2.55, 2.25);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 3.8), this.mats.sandstonePlain);
      floor.position.y = 0.24;
      root.add(floor);
      const hall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.3, 2.6), this.mats.sandstone);
      hall.position.set(0, 1.6, -0.3);
      root.add(hall);
      // Emerald & gold royal training dome
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.emerald);
      dome.position.set(0, 2.75, -0.3);
      root.add(dome);
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.45 * lvScale, 0), this.mats.gold);
      crest.position.set(0, 4.5, -0.3);
      lodHighDetail.add(crest);
      animated.push({ mesh: crest, kind: 'floatSpin', baseY: 4.5, amp: 0.14, speed: 2.0 });
      // Twin emerald royal banners flanking entrance
      [-1.55, 1.55].forEach((bx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.8, 6), this.mats.gold);
        pole.position.set(bx, 1.6, 1.45);
        root.add(pole);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.1, 0.06), this.mats.emerald);
        flag.position.set(bx, 2.15, 1.5);
        root.add(flag);
      });
      const portal = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.75, 0.25), this.mats.emerald);
      portal.position.set(0, 1.35, 1.05);
      root.add(portal);
    } else if (type === 'lotus_garden') {
      this._addShadowDisc(root, 1.4, 1.4);
      const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.34, 8), this.mats.sandstonePlain);
      bed.position.y = 0.17;
      root.add(bed);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 14), this.mats.water);
      pool.position.y = 0.355;
      root.add(pool);
      [[0, 0], [-0.42, 0.35], [0.44, -0.32]].forEach(([lx, lz], idx) => {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 10), this.mats.bushLeaf);
        pad.position.set(lx, 0.4, lz);
        root.add(pad);
        const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (idx === 0 ? 0.06 : 0), 0), this.mats.lotusPink);
        flower.position.set(lx, 0.5, lz);
        lodHighDetail.add(flower);
      });
    } else if (type === 'market_stall') {
      this._addShadowDisc(root, 1.75, 1.25);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.85, 1.45), this.mats.wood);
      counter.position.set(0, 0.425, 0.15);
      root.add(counter);
      [[-1.25, -0.55], [1.25, -0.55], [-1.25, 0.78], [1.25, 0.78]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.25, 6), this.mats.wood);
        p.position.set(px, 1.12, pz);
        root.add(p);
      });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 2.05), this.mats.awningPurple);
      canopy.position.set(0, 2.28, 0.1);
      canopy.rotation.x = 0.16;
      root.add(canopy);
      // Colorful spice bowls & golden pots
      [-0.75, 0, 0.75].forEach((gx, i) => {
        const mat = i === 0 ? this.mats.gold : i === 1 ? this.mats.crimson : this.mats.emerald;
        const jar = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mat);
        jar.position.set(gx, 1.0, 0.3);
        lodHighDetail.add(jar);
      });
    } else if (type === 'palm_oasis') {
      this._addShadowDisc(root, 1.25, 1.25);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.18, 0.35, 10), this.mats.sandstonePlain);
      rim.position.y = 0.175;
      root.add(rim);
      const grass = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.1, 10), this.mats.bushLeaf);
      grass.position.y = 0.35;
      root.add(grass);
      [[-0.25, 0.1, 2.4, -0.14], [0.28, -0.12, 1.9, 0.18]].forEach(([tx, tz, th, tilt]) => {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, th, 7), this.mats.palmTrunk);
        trunk.position.set(tx, th * 0.5 + 0.3, tz);
        trunk.rotation.z = tilt;
        root.add(trunk);
        for (let f = 0; f < 5; f++) {
          const a = (f / 5) * Math.PI * 2;
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 4), this.mats.palmLeaf);
          leaf.scale.set(1, 1, 0.25);
          leaf.position.set(tx - tilt * th * 0.45 + Math.cos(a) * 0.45, th + 0.3, tz + Math.sin(a) * 0.45);
          leaf.rotation.set(Math.sin(a) * 0.85, a, -Math.cos(a) * 0.85);
          root.add(leaf);
        }
      });
    } else if (type === 'sandstone_arch') {
      this._addShadowDisc(root, 1.85, 0.9);
      [-1.3, 1.3].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.1, 0.8), this.mats.sandstone);
        pillar.position.set(px, 1.55, 0);
        root.add(pillar);
        const brazier = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), this.mats.emberGlow);
        brazier.position.set(px, 3.35, 0);
        lodHighDetail.add(brazier);
      });
      const top = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.65, 0.95), this.mats.lapis);
      top.position.set(0, 3.35, 0);
      root.add(top);
      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), this.mats.gold);
      sun.position.set(0, 3.4, 0.46);
      lodHighDetail.add(sun);
    } else if (type === 'golden_obelisk') {
      this._addShadowDisc(root, 1.25, 1.25);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 1.75), this.mats.sandstonePlain);
      ped.position.y = 0.325;
      root.add(ped);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.62, 3.9, 4), this.mats.sandstone);
      shaft.rotation.y = Math.PI * 0.25;
      shaft.position.y = 2.6;
      root.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.78, 4), this.mats.gold);
      tip.rotation.y = Math.PI * 0.25;
      tip.position.y = 4.94;
      root.add(tip);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 6, 18), this.mats.gold);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 4.9;
      lodHighDetail.add(halo);
      animated.push({ mesh: halo, kind: 'spin', speed: 1.5 });
    } else if (type === 'crystal_fountain') {
      this._addShadowDisc(root, 1.5, 1.5);
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.38, 0.44, 8), this.mats.emerald);
      basin.position.y = 0.22;
      root.add(basin);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.06, 14), this.mats.water);
      water.position.y = 0.455;
      root.add(water);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), this.mats.cyanGlow);
      crystal.scale.set(0.85, 1.5, 0.85);
      crystal.position.y = 1.48;
      root.add(crystal);
      animated.push({ mesh: crystal, kind: 'floatSpin', baseY: 1.48, amp: 0.16, speed: 2.3 });
    } else if (type === 'sphinx_monument') {
      this._addShadowDisc(root, 2.05, 1.35);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 2.0), this.mats.sandstonePlain);
      plinth.position.y = 0.225;
      root.add(plinth);
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 1.15), this.mats.gold);
      body.position.set(-0.2, 0.95, 0);
      root.add(body);
      [-0.38, 0.38].forEach((pz) => {
        const paw = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 0.34), this.mats.gold);
        paw.position.set(1.05, 0.62, pz);
        root.add(paw);
      });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), this.mats.gold);
      head.position.set(0.62, 1.85, 0);
      root.add(head);
      const nemes = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.05, 5), this.mats.lapis);
      nemes.position.set(0.42, 1.95, 0);
      nemes.rotation.z = 0.25;
      root.add(nemes);
    }

    root.add(lodHighDetail);
    const exclude = new Set(animated.map((a) => a.mesh));
    batchGroupByMaterial(root, exclude);
    batchGroupByMaterial(lodHighDetail, exclude);

    return { group: root, lodHighDetail, animated };
  }

  /**
   * Builds a lightweight animated cartoon Egyptian NPC citizen for city ambiance.
   */
  createCitizenMesh(variantIdx = 0) {
    const root = new THREE.Group();
    const tunicMats = [this.mats.cream, this.mats.lapis, this.mats.emerald, this.mats.purple, this.mats.crimson, this.mats.gold];
    const tunicMat = tunicMats[variantIdx % tunicMats.length];
    const skinMat = new THREE.MeshPhongMaterial({ color: variantIdx % 2 === 0 ? 0xe8a86b : 0xd99254, shininess: 22 });

    this._addShadowDisc(root, 0.45, 0.45);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.85, 10), tunicMat);
    body.position.y = 0.62;
    root.add(body);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 6, 12), this.mats.gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.02;
    root.add(collar);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), skinMat);
    head.position.y = 1.28;
    root.add(head);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.22, 10), variantIdx % 2 === 0 ? this.mats.lapis : this.mats.gold);
    cap.position.y = 1.44;
    root.add(cap);

    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 6), skinMat);
    leftLeg.position.set(-0.11, 0.18, 0);
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 6), skinMat);
    rightLeg.position.set(0.11, 0.18, 0);
    root.add(leftLeg, rightLeg);

    return { root, leftLeg, rightLeg, head };
  }

  /**
   * Creates a translucent placement footprint indicator ring + ghost overlay for Build Mode.
   */
  createPlacementFootprint(w, d) {
    const grp = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.3, d + 0.3), this.mats.validRing);
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = 0.06;
    grp.add(plate);
    return { group: grp, plate };
  }
}

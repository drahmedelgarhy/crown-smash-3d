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
    this.palaceDoorTex = this._makePalaceDoorTexture();
    this.awningBlueTex = this._makeStripedTexture('#1855d6', '#ffd644');
    this.awningPurpleTex = this._makeStripedTexture('#7928ca', '#fff4df');
    this.waterTex = this._makeWaterTexture();
    this.shadowDiscTex = this._makeShadowDiscTexture();
  }

  _makePalaceDoorTexture() {
    const c = makeCanvas(256, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    // Royal Lapis arch surround
    ctx.fillStyle = '#123ea8';
    ctx.fillRect(0, 0, 256, 256);
    // Warm carved gold arch frame
    ctx.fillStyle = '#ffd542';
    ctx.beginPath();
    ctx.arc(128, 92, 92, Math.PI, 0);
    ctx.lineTo(220, 256);
    ctx.lineTo(36, 256);
    ctx.closePath();
    ctx.fill();
    // Rich inlaid cedar/mahogany double doors
    const dg = ctx.createLinearGradient(48, 0, 208, 256);
    dg.addColorStop(0, '#7c3f18');
    dg.addColorStop(0.5, '#59290d');
    dg.addColorStop(1, '#3e1a07');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(128, 96, 78, Math.PI, 0);
    ctx.lineTo(206, 256);
    ctx.lineTo(50, 256);
    ctx.closePath();
    ctx.fill();
    // Center seam + gilded panels + lion ring knockers
    ctx.strokeStyle = '#ffd542';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 20);
    ctx.lineTo(128, 256);
    ctx.stroke();
    ctx.strokeRect(64, 108, 50, 128);
    ctx.strokeRect(142, 108, 50, 128);
    [104, 152].forEach((kx) => {
      ctx.beginPath();
      ctx.arc(kx, 166, 10, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Winged sun emblem in arch tympanum
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(128, 66, 16, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makeGroundTexture() {
    const c = makeCanvas(1024, 1024);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const W = 1024;
    const H = 1024;
    const toPx = (world) => ((world + 31) / 62) * W;
    const toLen = (len) => (len / 62) * W;

    // Warm sunlit golden oasis sand base
    const sandGrad = ctx.createRadialGradient(W * 0.48, H * 0.5, 60, W * 0.5, H * 0.5, W * 0.62);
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
      ctx.beginPath();
      ctx.roundRect(px, pz, toLen(w), toLen(h), 14);
      ctx.fill();
      ctx.strokeStyle = '#e7c27c';
      ctx.lineWidth = 5;
      ctx.stroke();
    });

    // 4 Unlockable District Terraces (East Oasis, West Bazaar, North Gardens, South Harbor)
    const districts = [
      [13.6, -15.5, 9.9, 31.0, '#73be65', '#ffd43b'],
      [-26.5, -15.5, 8.9, 31.0, '#f0d39a', '#ff922b'],
      [-15.5, -26.5, 29.0, 8.9, '#6cc474', '#20c997'],
      [-15.5, 17.6, 29.0, 8.9, '#e7d2a8', '#5c7cfa'],
    ];
    districts.forEach(([x, z, w, h, fill, stroke]) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(toPx(x), toPx(z), toLen(w), toLen(h), 16);
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 4;
      ctx.stroke();
    });

    const ex1 = toPx(23.5);

    // Grand Limestone Boulevards (Cross axes + circular royal promenade)
    ctx.fillStyle = '#f6e7c7';
    // North-South grand avenue
    ctx.fillRect(toPx(-3.2), toPx(-25.8), toLen(6.4), toLen(51.6));
    // East-West avenue
    ctx.fillRect(toPx(-25.8), toPx(-3.0), toLen(49.0), toLen(6.0));

    // Subtle stone flagstone lines
    ctx.strokeStyle = 'rgba(176, 136, 76, 0.24)';
    ctx.lineWidth = 2;
    const step = toLen(1.6);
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
    const plazaR = toLen(6.8);
    ctx.fillStyle = '#faedd1';
    ctx.beginPath();
    ctx.arc(midX, midZ, plazaR, 0, Math.PI * 2);
    ctx.fill();

    // Lapis blue & metallic gold mosaic rings
    ctx.strokeStyle = '#1b57d6';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(midX, midZ, plazaR - 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f5be20';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(midX, midZ, plazaR - 16, 0, Math.PI * 2);
    ctx.stroke();

    // Radial compass rays on plaza
    ctx.strokeStyle = 'rgba(229, 173, 35, 0.45)';
    ctx.lineWidth = 3.5;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(midX + Math.cos(ang) * (plazaR * 0.42), midZ + Math.sin(ang) * (plazaR * 0.42));
      ctx.lineTo(midX + Math.cos(ang) * (plazaR - 18), midZ + Math.sin(ang) * (plazaR - 18));
      ctx.stroke();
    }

    // Golden Palace approach carpet leading from Plaza to Royal Palace at (0, -11.5)
    ctx.fillStyle = '#1b52c9';
    ctx.fillRect(toPx(-1.45), toPx(-10.2), toLen(2.9), toLen(4.2));
    ctx.strokeStyle = '#ffd542';
    ctx.lineWidth = 4;
    ctx.strokeRect(toPx(-1.35), toPx(-10.1), toLen(2.7), toLen(4.0));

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
      windowGlow: new THREE.MeshPhongMaterial({ color: 0xffe896, emissive: 0xffb300, emissiveIntensity: 0.35, shininess: 90 }),
      palaceDoor: new THREE.MeshPhongMaterial({ map: this.palaceDoorTex, color: 0xffffff, specular: 0xffe29c, shininess: 48 }),
      marble: new THREE.MeshPhongMaterial({ color: 0xfff7e6, specular: 0xffffff, shininess: 72 }),
      terracotta: new THREE.MeshPhongMaterial({ color: 0xc95e36, specular: 0xffc6a8, shininess: 22 }),
    };
  }

  createSkyDome() {
    const grp = new THREE.Group();
    grp.name = 'citySkyDome';

    const makeSkyTex = (topHex, midHex, botHex, stars = false) => {
      const c = makeCanvas(64, 256);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, topHex);
      g.addColorStop(0.55, midHex);
      g.addColorStop(1, botHex);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 256);
      if (stars) {
        ctx.fillStyle = '#fff9d6';
        for (let i = 0; i < 42; i++) {
          const sx = (i * 29) % 62 + 1;
          const sy = (i * 19) % 128 + 8;
          ctx.fillRect(sx, sy, (i % 3 === 0) ? 2 : 1, (i % 3 === 0) ? 2 : 1);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const skyTexDay = makeSkyTex('#1d7bf2', '#70c8ff', '#fff0c8', false);
    const skyTexSunset = makeSkyTex('#2c1d6b', '#d95d57', '#ffcb77', false);
    const skyTexNight = makeSkyTex('#050b24', '#0e225c', '#203c7a', true);

    const skyMat = new THREE.MeshBasicMaterial({ map: skyTexDay, side: THREE.BackSide, depthWrite: false, fog: false });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(118, 20, 14), skyMat);
    grp.add(dome);

    // Stylized floating sunlit clouds along the distant skyline
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.84, fog: false });
    const clouds = new THREE.Group();
    const cloudAngles = [0.2, 0.95, 1.75, 2.55, 3.4, 4.3, 5.2, 5.95];
    cloudAngles.forEach((ang, i) => {
      const cl = new THREE.Group();
      const dist = 76 + (i % 3) * 10;
      cl.position.set(Math.cos(ang) * dist, 22 + (i % 3) * 6.5, Math.sin(ang) * dist);
      cl.lookAt(0, 22, 0);
      [[-3.2, -0.4, 2.6], [0, 0.8, 3.6], [3.5, -0.3, 2.7]].forEach(([px, py, r]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), cloudMat);
        puff.scale.set(1.45, 0.72, 0.85);
        puff.position.set(px, py, 0);
        cl.add(puff);
      });
      clouds.add(cl);
    });
    grp.add(clouds);

    return {
      group: grp,
      clouds,
      skyMat,
      cloudMat,
      textures: { day: skyTexDay, sunset: skyTexSunset, night: skyTexNight },
    };
  }

  applyVisualStyle(styleSpec) {
    if (!styleSpec || !this.mats) return;
    if (styleSpec.trimHex !== undefined) {
      this.mats.lapis.color.setHex(styleSpec.trimHex);
    }
    if (styleSpec.goldEmissiveHex !== undefined) {
      this.mats.gold.emissive.setHex(styleSpec.goldEmissiveHex);
    }
  }

  setNightGlow(mode = 'day') {
    if (!this.mats) return;
    const isNight = mode === 'night';
    const isSunset = mode === 'sunset';
    this.mats.windowGlow.emissiveIntensity = isNight ? 1.5 : isSunset ? 0.78 : 0.22;
    this.mats.amethystGlow.emissiveIntensity = isNight ? 1.15 : isSunset ? 0.8 : 0.55;
    this.mats.cyanGlow.emissiveIntensity = isNight ? 1.05 : isSunset ? 0.72 : 0.45;
    this.mats.gold.emissiveIntensity = isNight ? 0.48 : isSunset ? 0.34 : 0.22;
  }

  _addShadowDisc(group, rx, rz) {
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2.15, rz * 2.15), this.mats.shadowDisc);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.025;
    group.add(disc);
    return disc;
  }

  /**
   * Builds the sunlit Egyptian fantasy city ground, horizon pyramids, Nile river,
   * and per-district unlockable territory barriers for all 4 expansion zones.
   */
  createWorldTerrain() {
    const root = new THREE.Group();
    root.name = 'cityTerrain';

    // Walkable city ground plane (62x62 covering all 5 districts)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(62, 62), this.mats.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.name = 'cityGroundPlane';
    root.add(ground);

    // Outer sunlit desert dunes apron extending to horizon
    const desertMat = new THREE.MeshLambertMaterial({ color: 0xe6b973 });
    const outerDesert = new THREE.Mesh(new THREE.RingGeometry(30.5, 120, 32), desertMat);
    outerDesert.rotation.x = -Math.PI / 2;
    outerDesert.position.y = -0.04;
    root.add(outerDesert);

    // Distant iconic golden pyramids along the northern skyline for unmistakable Egyptian atmosphere
    const pyrConfigs = [
      { x: -38, z: -60, r: 16, h: 20 },
      { x: -10, z: -68, r: 22, h: 28 },
      { x: 26, z: -62, r: 15, h: 18 },
      { x: 52, z: -50, r: 12, h: 14 },
    ];
    const pyrMat = new THREE.MeshLambertMaterial({ color: 0xe4b05e });
    pyrConfigs.forEach((p) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 4), pyrMat);
      m.position.set(p.x, p.h * 0.5 - 0.1, p.z);
      m.rotation.y = Math.PI * 0.25;
      root.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.18, p.h * 0.18, 4), this.mats.gold);
      cap.position.set(p.x, p.h * 0.91 - 0.1, p.z);
      cap.rotation.y = Math.PI * 0.25;
      root.add(cap);
    });

    // Shimmering Nile River ribbon to the west
    const nile = new THREE.Mesh(new THREE.PlaneGeometry(18, 170), this.mats.water);
    nile.rotation.x = -Math.PI / 2;
    nile.position.set(-48, -0.01, -5);
    root.add(nile);

    const buildLockFence = (name, veilW, veilD, veilX, veilZ, postsAxis, borderPos, spanMin, spanMax) => {
      const grp = new THREE.Group();
      grp.name = name;
      const veil = new THREE.Mesh(new THREE.PlaneGeometry(veilW, veilD), this.mats.lockedFog);
      veil.rotation.x = -Math.PI / 2;
      veil.position.set(veilX, 0.08, veilZ);
      grp.add(veil);

      const step = 4.6;
      for (let tPos = spanMin; tPos <= spanMax + 0.1; tPos += step) {
        const px = postsAxis === 'z' ? borderPos : tPos;
        const pz = postsAxis === 'z' ? tPos : borderPos;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.45, 7), this.mats.sandstoneDark);
        post.position.set(px, 0.72, pz);
        grp.add(post);
        const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), this.mats.gold);
        finial.position.set(px, 1.6, pz);
        grp.add(finial);
      }
      const len = spanMax - spanMin;
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 6), this.mats.gold);
      if (postsAxis === 'z') {
        rope.rotation.x = Math.PI / 2;
        rope.position.set(borderPos, 1.02, (spanMin + spanMax) * 0.5);
      } else {
        rope.rotation.z = Math.PI / 2;
        rope.position.set((spanMin + spanMax) * 0.5, 1.02, borderPos);
      }
      grp.add(rope);
      batchGroupByMaterial(grp);
      root.add(grp);
      return grp;
    };

    const eastLockGroup = buildLockFence('eastOasisLockBarrier', 10.0, 31.0, 18.5, 0, 'z', 13.75, -14, 14);
    const westLockGroup = buildLockFence('westBazaarLockBarrier', 9.0, 31.0, -22.0, 0, 'z', -17.75, -14, 14);
    const northLockGroup = buildLockFence('northGardensLockBarrier', 29.0, 9.0, -1.0, -22.0, 'x', -17.75, -14.5, 12.5);
    const southLockGroup = buildLockFence('southHarborLockBarrier', 29.0, 9.0, -1.0, 22.0, 'x', 17.75, -14.5, 12.5);

    const zoneLockGroups = {
      east_oasis: eastLockGroup,
      west_bazaar_district: westLockGroup,
      north_royal_gardens: northLockGroup,
      south_festival_harbor: southLockGroup,
    };

    return { root, ground, eastLockGroup, zoneLockGroups };
  }

  /**
   * Builds the central Royal Lotus Fountain landmark at (0, 0).
   */
  createCentralFountain() {
    const grp = new THREE.Group();
    grp.name = 'centralLotusFountain';
    this._addShadowDisc(grp, 2.95, 2.95);

    // Tiered octagonal marble & carved sandstone basin
    const lowerStep = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.92, 0.22, 8), this.mats.marble);
    lowerStep.position.y = 0.11;
    grp.add(lowerStep);

    const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(2.48, 2.65, 0.56, 8), this.mats.sandstone);
    baseRim.position.y = 0.42;
    grp.add(baseRim);

    const goldLip = new THREE.Mesh(new THREE.TorusGeometry(2.46, 0.11, 8, 24), this.mats.gold);
    goldLip.rotation.x = Math.PI / 2;
    goldLip.position.y = 0.72;
    grp.add(goldLip);

    const blueTrim = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 8, 24), this.mats.lapis);
    blueTrim.rotation.x = Math.PI / 2;
    blueTrim.position.y = 0.71;
    grp.add(blueTrim);

    // Four carved golden lotus corner spouts around the basin
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.65, 8), this.mats.marble);
      bollard.position.set(Math.cos(a) * 2.48, 0.54, Math.sin(a) * 2.48);
      grp.add(bollard);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), this.mats.gold);
      orb.position.set(Math.cos(a) * 2.48, 0.94, Math.sin(a) * 2.48);
      grp.add(orb);
    }

    const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.28, 2.28, 0.06, 24), this.mats.water);
    waterDisc.position.y = 0.68;
    grp.add(waterDisc);

    // Fluted central marble pillar + gilded double-tier chalice
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.78, 1.48, 12), this.mats.marble);
    pedestal.position.y = 1.05;
    grp.add(pedestal);

    const midBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.52, 0.42, 16), this.mats.gold);
    midBowl.position.y = 1.72;
    grp.add(midBowl);

    const midWater = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.05, 16), this.mats.water);
    midWater.position.y = 1.94;
    grp.add(midWater);

    // Sculpted layered blooming lotus petals (inner gold + outer coral pink)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), this.mats.lotusPink);
      petal.scale.set(0.65, 1.35, 0.32);
      petal.position.set(Math.cos(a) * 0.68, 2.12, Math.sin(a) * 0.68);
      petal.rotation.y = -a;
      petal.rotation.z = -0.58;
      grp.add(petal);

      const gPetal = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), this.mats.gold);
      gPetal.scale.set(0.55, 1.25, 0.28);
      gPetal.position.set(Math.cos(a + 0.39) * 0.45, 2.24, Math.sin(a + 0.39) * 0.45);
      gPetal.rotation.y = -(a + 0.39);
      gPetal.rotation.z = -0.35;
      grp.add(gPetal);
    }

    // Glowing enchanted sapphire fountain crystal & translucent jet spire
    const jetCore = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 1.48, 10), this.mats.cyanGlow);
    jetCore.position.y = 2.62;
    grp.add(jetCore);

    const finialCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), this.mats.cyanGlow);
    finialCrystal.scale.set(0.85, 1.45, 0.85);
    finialCrystal.position.y = 3.55;
    grp.add(finialCrystal);

    batchGroupByMaterial(grp, new Set([waterDisc, midWater, jetCore, finialCrystal]));
    return { group: grp, waterDisc, jetCore, finialCrystal };
  }

  /**
   * Builds GPU-instanced palm trees (with wind-sway frond mesh), warm glowing boulevard lanterns,
   * terracotta planters, and lush oasis flowering shrubs.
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
      [-22.0, -10.5], [-22.0, 10.5], [-8.5, -22.0], [8.5, -22.0], [-8.5, 22.0], [8.5, 22.0],
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.15, 0.30, 4.1, 8);
    trunkGeo.translate(0, 2.05, 0);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.mats.palmTrunk, palmCoords.length);

    const frondGeo = new THREE.ConeGeometry(0.48, 2.55, 5);
    frondGeo.scale(1.0, 1.0, 0.2);
    frondGeo.rotateX(Math.PI * 0.44);
    frondGeo.translate(0, 0, 1.15);
    const frondsPerPalm = 7;
    const frondInst = new THREE.InstancedMesh(frondGeo, this.mats.palmLeaf, palmCoords.length * frondsPerPalm);

    const dummy = new THREE.Object3D();
    let fIdx = 0;
    palmCoords.forEach(([x, z], idx) => {
      const scale = 0.9 + ((idx * 17) % 10) * 0.032;
      const lean = ((idx % 2 === 0 ? 1 : -1) * 0.065);
      dummy.position.set(x, 0, z);
      dummy.rotation.set(lean, idx * 1.1, lean * 0.55);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      for (let f = 0; f < frondsPerPalm; f++) {
        const ang = (f / frondsPerPalm) * Math.PI * 2 + idx * 0.4;
        dummy.position.set(x + lean * 2.3, 3.95 * scale, z + lean * 1.4);
        dummy.rotation.set(0.24 + (f % 2) * 0.14, ang, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        frondInst.setMatrixAt(fIdx++, dummy.matrix);
      }
      staticCircles.push({ x, z, radius: 0.48 });
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    frondInst.instanceMatrix.needsUpdate = true;
    envGroup.add(trunkInst, frondInst);

    // Ornate Egyptian Boulevard Lantern Columns with glowing amber glass orbs
    const lanternCoords = [
      [-3.5, -7.2], [3.5, -7.2], [-3.5, 7.2], [3.5, 7.2],
      [-7.2, -3.3], [-7.2, 3.3], [7.2, -3.3], [7.2, 3.3],
      [-13.5, -3.3], [-13.5, 3.3], [12.5, -3.3], [12.5, 3.3],
    ];
    const postGeo = new THREE.CylinderGeometry(0.11, 0.19, 2.35, 8);
    postGeo.translate(0, 1.175, 0);
    const postInst = new THREE.InstancedMesh(postGeo, this.mats.sandstoneDark, lanternCoords.length);

    const capGeo = new THREE.ConeGeometry(0.32, 0.34, 6);
    const capInst = new THREE.InstancedMesh(capGeo, this.mats.gold, lanternCoords.length);

    const lampGeo = new THREE.SphereGeometry(0.21, 10, 8);
    const lampInst = new THREE.InstancedMesh(lampGeo, this.mats.windowGlow, lanternCoords.length);

    lanternCoords.forEach(([x, z], i) => {
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 2.48, z);
      dummy.updateMatrix();
      lampInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 2.78, z);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);

      staticCircles.push({ x, z, radius: 0.34 });
    });
    postInst.instanceMatrix.needsUpdate = true;
    lampInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    envGroup.add(postInst, lampInst, capInst);

    // Lush blooming garden shrubs + terracotta planters framing streets
    const shrubCoords = [
      [-14.5, -14.0], [-8.8, -16.8], [8.8, -16.8], [12.4, -14.0],
      [-16.8, -6.2], [-16.8, 6.2], [-14.0, 14.8], [-7.5, 16.8],
      [7.5, 16.8], [12.4, 14.5], [16.5, -11.5], [22.2, -2.5], [22.2, 2.5], [16.5, 11.5],
      [-5.6, -4.4], [5.6, -4.4], [-5.6, 4.4], [5.6, 4.4],
    ];
    const shrubGeo = new THREE.DodecahedronGeometry(0.62, 1);
    shrubGeo.scale(1.15, 0.72, 1.15);
    const shrubInst = new THREE.InstancedMesh(shrubGeo, this.mats.bushLeaf, shrubCoords.length);
    const bloomGeo = new THREE.SphereGeometry(0.16, 6, 6);
    const bloomInst = new THREE.InstancedMesh(bloomGeo, this.mats.lotusPink, shrubCoords.length);
    shrubCoords.forEach(([x, z], i) => {
      const sc = 0.85 + (i % 3) * 0.16;
      dummy.position.set(x, 0.36, z);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + 0.15, 0.72 * sc, z + 0.12);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bloomInst.setMatrixAt(i, dummy.matrix);
    });
    shrubInst.instanceMatrix.needsUpdate = true;
    bloomInst.instanceMatrix.needsUpdate = true;
    envGroup.add(shrubInst, bloomInst);

    return { group: envGroup, staticCircles, frondInst };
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
      this._addShadowDisc(root, 3.7, 2.9);
      // Two-tier sculpted marble & sandstone foundation terrace
      const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 4.8), this.mats.marble);
      plinthBase.position.y = 0.21;
      root.add(plinthBase);
      const plinthTop = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.32, 4.3), this.mats.sandstonePlain);
      plinthTop.position.y = 0.58;
      root.add(plinthTop);

      // Main grand sandstone palace pavilion + royal blue & gold cornice frieze
      const hall = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.1, 3.4), this.mats.sandstone);
      hall.position.set(0, 2.28, -0.2);
      root.add(hall);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.34, 3.75), this.mats.gold);
      cornice.position.set(0, 3.92, -0.2);
      root.add(cornice);

      // Upper royal pavilion gallery supporting the grand dome
      const upperGallery = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.72, 1.1, 8), this.mats.marble);
      upperGallery.position.set(0, 4.55, -0.2);
      root.add(upperGallery);

      // Ribbed grand royal lapis-blue dome + sculpted golden lotus spire
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.52, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), this.mats.lapis);
      dome.position.set(0, 5.02, -0.2);
      root.add(dome);
      const domeCollar = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.11, 8, 24), this.mats.gold);
      domeCollar.rotation.x = Math.PI / 2;
      domeCollar.position.set(0, 5.08, -0.2);
      root.add(domeCollar);
      const centralSpire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.65 * lvScale, 8), this.mats.gold);
      centralSpire.position.set(0, 6.75, -0.2);
      root.add(centralSpire);

      // Twin Sculpted Egyptian Pylon Towers flanking the front with golden lanterns & lapis domes
      [-2.35, 2.35].forEach((tx) => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.08, 4.0, 8), this.mats.sandstone);
        tower.position.set(tx, 2.7, 0.85);
        root.add(tower);
        const trimBand = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.24, 8), this.mats.lapis);
        trimBand.position.set(tx, 4.65, 0.85);
        root.add(trimBand);
        const towerBalcony = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.94, 0.2, 8), this.mats.gold);
        towerBalcony.position.set(tx, 4.82, 0.85);
        root.add(towerBalcony);
        const sideDome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), this.mats.lapis);
        sideDome.position.set(tx, 4.92, 0.85);
        root.add(sideDome);
        const orb = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), this.mats.gold);
        orb.position.set(tx, 5.88, 0.85);
        lodHighDetail.add(orb);

        // Glowing arched tower window + fluttering royal lapis banner
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.14), this.mats.windowGlow);
        win.position.set(tx, 3.2, 1.72);
        root.add(win);
        const banner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.35, 0.06), this.mats.lapis);
        banner.position.set(tx, 1.9, 1.82);
        root.add(banner);
        const bannerGold = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.08), this.mats.gold);
        bannerGold.position.set(tx, 2.55, 1.83);
        root.add(bannerGold);
      });

      // Ornate Grand Arched Mahogany & Gold Palace Portal + Twin Lotus Columns + Balcony
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.18, 0.24), this.mats.palaceDoor);
      door.position.set(0, 1.82, 1.54);
      root.add(door);

      [-1.08, 1.08].forEach((cx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.6, 10), this.mats.marble);
        col.position.set(cx, 2.02, 1.76);
        root.add(col);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.34, 8), this.mats.gold);
        cap.position.set(cx, 3.36, 1.76);
        root.add(cap);
        // Warm glowing entrance brazier lantern
        const brazier = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), this.mats.windowGlow);
        brazier.position.set(cx * 1.15, 1.35, 2.18);
        lodHighDetail.add(brazier);
      });

      const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.26, 0.85), this.mats.gold);
      porchRoof.position.set(0, 3.6, 1.72);
      root.add(porchRoof);

      // Stepped royal marble & gold approach staircase
      const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.95), this.mats.marble);
      step1.position.set(0, 0.11, 2.38);
      const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.26, 0.62), this.mats.gold);
      step2.position.set(0, 0.35, 2.15);
      root.add(step1, step2);

      // Floating level crown ring for Lv 2+
      if (level >= 2) {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.09, 8, 22), this.mats.gold);
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, 6.75, -0.2);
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
    } else if (type === 'sandstone_road') {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.08, 2.46), this.mats.sandstone);
      slab.position.y = 0.04;
      root.add(slab);
      const curbN = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.11, 0.16), this.mats.sandstoneDark);
      curbN.position.set(0, 0.055, -1.16);
      const curbS = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.11, 0.16), this.mats.sandstoneDark);
      curbS.position.set(0, 0.055, 1.16);
      root.add(curbN, curbS);
      const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.095, 0.85), this.mats.gold);
      inlay.rotation.y = Math.PI * 0.25;
      inlay.position.y = 0.048;
      root.add(inlay);
    } else if (type === 'royal_carpet_road') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.08, 2.46), this.mats.sandstonePlain);
      base.position.y = 0.04;
      root.add(base);
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.1, 1.65), this.mats.lapis);
      carpet.position.y = 0.052;
      root.add(carpet);
      [-0.78, 0.78].forEach((bz) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.11, 0.14), this.mats.gold);
        trim.position.set(0, 0.056, bz);
        root.add(trim);
      });
    } else if (type === 'nile_villa') {
      this._addShadowDisc(root, 1.95, 1.75);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.36, 3.0), this.mats.sandstonePlain);
      plinth.position.y = 0.18;
      root.add(plinth);
      const house = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.95 * lvScale, 2.35), this.mats.sandstone);
      house.position.set(0, 0.36 + 0.975 * lvScale, -0.15);
      root.add(house);
      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.22, 2.55), this.mats.lapis);
      roofTrim.position.set(0, 0.36 + 2.02 * lvScale, -0.15);
      root.add(roofTrim);
      const winL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.1), this.mats.windowGlow);
      winL.position.set(-0.75, 1.35, 1.05);
      const winR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.1), this.mats.windowGlow);
      winR.position.set(0.75, 1.35, 1.05);
      root.add(winL, winR);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.9), this.mats.awningBlue);
      awning.position.set(0, 1.85, 1.3);
      awning.rotation.x = 0.25;
      lodHighDetail.add(awning);
    } else if (type === 'grand_bazaar') {
      this._addShadowDisc(root, 2.35, 1.75);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 3.0), this.mats.sandstonePlain);
      deck.position.y = 0.175;
      root.add(deck);
      [[-1.85, -1.2], [1.85, -1.2], [-1.85, 1.2], [1.85, 1.2]].forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.45, 8), this.mats.gold);
        col.position.set(px, 1.55, pz);
        root.add(col);
      });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.24, 3.15), this.mats.awningPurple);
      canopy.position.set(0, 2.85, 0);
      root.add(canopy);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.gold);
      dome.position.set(0, 2.95, 0);
      root.add(dome);
      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), this.mats.windowGlow);
      lantern.position.set(0, 2.15, 0.65);
      lodHighDetail.add(lantern);
      animated.push({ mesh: lantern, kind: 'floatSpin', baseY: 2.15, amp: 0.08, speed: 2.0 });
    } else if (type === 'festival_pavilion') {
      this._addShadowDisc(root, 2.45, 2.05);
      const stage = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.48, 8), this.mats.sandstonePlain);
      stage.position.y = 0.24;
      root.add(stage);
      const carpet = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.08, 8), this.mats.purple);
      carpet.position.y = 0.51;
      root.add(carpet);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.9, 7), this.mats.gold);
        p.position.set(Math.cos(a) * 1.65, 1.9, Math.sin(a) * 1.65);
        root.add(p);
      }
      const tent = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.45, 8), this.mats.lapis);
      tent.position.y = 3.9;
      root.add(tent);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45 * lvScale, 0), this.mats.cyanGlow);
      orb.position.y = 5.05;
      lodHighDetail.add(orb);
      animated.push({ mesh: orb, kind: 'floatSpin', baseY: 5.05, amp: 0.16, speed: 2.5 });
    } else if (type === 'royal_manor') {
      this._addShadowDisc(root, 2.25, 1.95);
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.44, 3.4), this.mats.sandstonePlain);
      base.position.y = 0.22;
      root.add(base);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.25 * lvScale, 2.6), this.mats.sandstone);
      wing.position.set(0, 0.44 + 1.125 * lvScale, -0.18);
      root.add(wing);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.26, 2.85), this.mats.gold);
      roof.position.set(0, 0.44 + 2.34 * lvScale, -0.18);
      root.add(roof);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.lapis);
      dome.position.set(0, 0.44 + 2.46 * lvScale, -0.18);
      root.add(dome);
      [-1.0, 0, 1.0].forEach((wx) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.1), this.mats.windowGlow);
        w.position.set(wx, 1.55, 1.14);
        root.add(w);
      });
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

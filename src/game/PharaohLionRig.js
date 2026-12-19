import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const LION_STATES = Object.freeze({
  IDLE: 'IDLE',
  WALK: 'WALK',
  RUN: 'RUN',
  AIMING: 'AIMING',
  FIRING: 'FIRING',
  EXCITED: 'EXCITED',
  VICTORY: 'VICTORY',
  DEFEAT: 'DEFEAT',
});

/**
 * Procedural striped royal blue (or emerald for Season 1 cosmetic) & metallic gold Nemes headdress texture.
 */
function makeNemesTexture(isEmerald = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const stripes = 14;
  const h = c.height / stripes;
  for (let i = 0; i < stripes; i++) {
    const isGold = i % 2 === 0;
    const grad = ctx.createLinearGradient(0, i * h, 0, (i + 1) * h);
    if (isGold) {
      grad.addColorStop(0, '#fff096');
      grad.addColorStop(0.5, '#f5b818');
      grad.addColorStop(1, '#c47b00');
    } else if (isEmerald) {
      grad.addColorStop(0, '#36f5a9');
      grad.addColorStop(0.5, '#0ca367');
      grad.addColorStop(1, '#045735');
    } else {
      grad.addColorStop(0, '#2a7bff');
      grad.addColorStop(0.5, '#1148c7');
      grad.addColorStop(1, '#08277a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, i * h, c.width, h + 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Procedural royal blue (or emerald for Season 1 cosmetic) & gold winged-scarab cape texture.
 */
function makeCapeTexture(isEmerald = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  if (isEmerald) {
    bg.addColorStop(0, '#26d68f');
    bg.addColorStop(0.55, '#0a8252');
    bg.addColorStop(1, '#04422a');
  } else {
    bg.addColorStop(0, '#2466f0');
    bg.addColorStop(0.55, '#123da8');
    bg.addColorStop(1, '#0a2166');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Gold border frame
  ctx.strokeStyle = '#ffd238';
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, 240, 240);

  // Winged scarab sun emblem
  ctx.save();
  ctx.translate(128, 128);
  ctx.fillStyle = '#ffd238';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.quadraticCurveTo(64, -52, 92, -8);
  ctx.quadraticCurveTo(56, 12, 0, 8);
  ctx.quadraticCurveTo(-56, 12, -92, -8);
  ctx.quadraticCurveTo(-64, -52, 0, -14);
  ctx.fill();

  ctx.fillStyle = isEmerald ? '#2bffb8' : '#ff9d00';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isEmerald ? '#ffe44d' : '#00e5ff';
  ctx.beginPath();
  ctx.arc(0, -24, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Horizontal golden hem chevron stripes
  ctx.fillStyle = '#ffd238';
  ctx.fillRect(0, 214, 256, 8);
  ctx.fillRect(0, 230, 256, 5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Safely merges direct static Mesh children sharing identical material inside a group
 * to cut WebGL draw calls without losing silhouette detail or animated joint pivots.
 */
function batchStaticGroupMeshes(group, excludeSet = new Set()) {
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
  const tmpMatrix = new THREE.Matrix4();
  byMat.forEach((meshes, mat) => {
    if (meshes.length < 2) return;
    const geos = [];
    let valid = true;
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      m.updateMatrix();
      const cloned = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      tmpMatrix.copy(m.matrix);
      cloned.applyMatrix4(tmpMatrix);
      if (!cloned.attributes.normal) cloned.computeVertexNormals();
      // Keep only position, normal, uv attributes consistently across geometries
      for (const attrName of Object.keys(cloned.attributes)) {
        if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
          cloned.deleteAttribute(attrName);
        }
      }
      if (!cloned.attributes.position || !cloned.attributes.normal) {
        valid = false;
        break;
      }
      if (!cloned.attributes.uv) {
        const count = cloned.attributes.position.count;
        cloned.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      geos.push(cloned);
    }
    if (!valid || geos.length < 2) return;
    const merged = mergeGeometries(geos, false);
    if (!merged) return;
    for (let i = 0; i < meshes.length; i++) group.remove(meshes[i]);
    const combined = new THREE.Mesh(merged, mat);
    combined.matrixAutoUpdate = true;
    group.add(combined);
  });
}

/**
 * Procedural soft golden fur tone texture for warm plush Pixar shading.
 */
function makeFurTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#ffcf63');
  g.addColorStop(0.55, '#f0a634');
  g.addColorStop(1, '#c97816');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(255, 244, 198, 0.22)';
  for (let i = 0; i < 160; i++) {
    const x = (i * 47) % 128;
    const y = (i * 83) % 128;
    ctx.fillRect(x, y, 2, 7);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural pleated white Egyptian kilt (shendyt) with blue/gold trim.
 */
function makeKiltTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff9ec';
  ctx.fillRect(0, 0, 128, 128);

  // Subtle vertical pleats
  ctx.fillStyle = 'rgba(186, 165, 130, 0.28)';
  for (let x = 0; x < 128; x += 12) {
    ctx.fillRect(x, 0, 3, 128);
  }
  // Royal blue & gold hem border
  ctx.fillStyle = '#1246bd';
  ctx.fillRect(0, 96, 128, 18);
  ctx.fillStyle = '#ffcb29';
  ctx.fillRect(0, 90, 128, 6);
  ctx.fillRect(0, 114, 128, 14);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an articulated, animation-state-machine-driven 3D golden Egyptian pharaoh lion cub
 * that stands on the dais beside the royal cannon and physically grips its rear brass handles
 * via real-time shoulder-to-handle arm tracking.
 */
export class PharaohLionRig {
  constructor(cosmeticId = 'pharaoh_default') {
    this.cosmeticId = cosmeticId;
    this.state = LION_STATES.IDLE;
    this.stateTime = 0;
    this.elapsed = 0;
    this.excitedTimer = 0;
    this.firingTimer = 0;
    this.blinkTimer = 2.4;
    this.blinkClosed = 0;
    this.aimYaw = 0;
    this.aimPitch = 0.22;
    this.recoilAmount = 0;

    // Smoothed pose weights
    this._gripWeight = 1;
    this._leanX = 0;
    this._leanZ = 0;
    this._hopY = 0;
    this._headPitch = 0;
    this._headYaw = 0;
    this._headRoll = 0;
    this._browTilt = 0;
    this._browLift = 0;
    this._earDroop = 0;
    this._shoulderDrop = 0;
    this._capeBillow = 0;
    this._smileWeight = 0.35; // 0 = neutral, 1 = joyful open smile, -1 = cute sad frown
    this._walkPhase = 0;
    this._legSwing = 0;

    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3(0, 1, 0);
    this._tmpDir = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();
    this._tmpLocalL = new THREE.Vector3();
    this._tmpLocalR = new THREE.Vector3();

    this.root = new THREE.Group();
    this.root.name = 'pharaohLionRoot';
    this._buildRig();
  }

  _buildRig() {
    const isEmerald = this.cosmeticId === 'scarab_emerald';
    const nemesTex = makeNemesTexture(isEmerald);
    const capeTex = makeCapeTexture(isEmerald);
    const furTex = makeFurTexture();
    const kiltTex = makeKiltTexture();

    const royalAccent = isEmerald ? 0x0b9e63 : 0x1652d6;

    this.furMat = new THREE.MeshPhongMaterial({
      map: furTex,
      color: 0xffd06e,
      specular: 0xfff0c2,
      shininess: 32,
    });
    this.creamMat = new THREE.MeshPhongMaterial({
      color: 0xfff2d2,
      specular: 0xffffff,
      shininess: 22,
    });
    this.goldMat = new THREE.MeshPhongMaterial({
      color: 0xffc926,
      specular: 0xfffce0,
      shininess: 120,
      emissive: 0x5c3400,
      emissiveIntensity: 0.24,
    });
    this.blueMat = new THREE.MeshPhongMaterial({
      color: royalAccent,
      specular: isEmerald ? 0x9effd6 : 0x8cc2ff,
      shininess: 55,
      emissive: isEmerald ? 0x043320 : 0x071a52,
      emissiveIntensity: 0.16,
    });
    this.nemesMat = new THREE.MeshPhongMaterial({
      map: nemesTex,
      color: 0xffffff,
      specular: 0xffefc0,
      shininess: 68,
    });
    this.capeMat = new THREE.MeshPhongMaterial({
      map: capeTex,
      color: 0xffffff,
      specular: isEmerald ? 0x88ffd0 : 0x99caff,
      shininess: 48,
      side: THREE.DoubleSide,
    });
    this.kiltMat = new THREE.MeshPhongMaterial({
      map: kiltTex,
      specular: 0xffffff,
      shininess: 18,
    });
    this.noseMat = new THREE.MeshPhongMaterial({ color: 0xe86b7d, specular: 0xffffff, shininess: 85 });
    this.darkMat = new THREE.MeshPhongMaterial({ color: 0x26150c, specular: 0x805538, shininess: 90 });
    this.irisMat = new THREE.MeshPhongMaterial({ color: 0x8f460e, specular: 0xffffff, shininess: 140 });
    this.whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.tongueMat = new THREE.MeshBasicMaterial({ color: 0xff6e89 });
    this.rubyMat = new THREE.MeshBasicMaterial({ color: isEmerald ? 0x2bffb8 : 0xff2244 });
    this.tuftMat = new THREE.MeshPhongMaterial({ color: 0xc26e12, specular: 0xffd27a, shininess: 25 });
    this.browMat = new THREE.MeshPhongMaterial({ color: 0x8a480d, shininess: 15 });

    // Grounded contact shadow ellipse under lion paws
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 18),
      new THREE.MeshBasicMaterial({ color: 0x2e1a08, transparent: true, opacity: 0.34, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.01;
    this.root.add(shadow);

    // Core articulated body pivot (moves on hips/legs for breathing, crouching, jumping)
    this.hips = new THREE.Group();
    this.hips.position.set(0, 0.56, 0);
    this.root.add(this.hips);

    // Legs & Cute Lion Paws
    const makeLeg = (sideX) => {
      const leg = new THREE.Group();
      leg.position.set(sideX, 0.02, 0);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.42, 12), this.furMat);
      thigh.position.set(0, -0.22, 0.02);
      thigh.rotation.x = -0.1;
      leg.add(thigh);

      const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 6, 14), this.goldMat);
      anklet.rotation.x = Math.PI / 2;
      anklet.position.set(0, -0.36, 0.03);
      leg.add(anklet);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), this.furMat);
      paw.scale.set(0.95, 0.58, 1.32);
      paw.position.set(0, -0.47, 0.12);
      leg.add(paw);

      // Cute sculpted paw toes
      [-0.08, 0, 0.08].forEach((tx) => {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), this.furMat);
        toe.position.set(tx, -0.5, 0.28);
        leg.add(toe);
      });
      return leg;
    };
    this.leftLeg = makeLeg(-0.22);
    this.rightLeg = makeLeg(0.22);
    this.hips.add(this.leftLeg, this.rightLeg);

    // White Pleated Egyptian Kilt (Shendyt) with Blue/Gold Belt & Center Tab
    const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.34, 18), this.kiltMat);
    kilt.position.set(0, 0.04, 0);
    this.hips.add(kilt);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.048, 8, 18), this.goldMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.set(0, 0.19, 0);
    this.hips.add(belt);

    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.06), this.blueMat);
    sash.position.set(0, 0.04, 0.34);
    this.hips.add(sash);
    const sashTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.07), this.goldMat);
    sashTrim.position.set(0, -0.1, 0.345);
    this.hips.add(sashTrim);

    // 3-Segment Swaying Lion Tail with Fluffy Tuft
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.02, -0.32);
    this.hips.add(this.tailPivot);

    const tail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.36, 8), this.furMat);
    tail1.rotation.x = -0.95;
    tail1.position.set(0, -0.08, -0.15);
    this.tailPivot.add(tail1);

    this.tailMid = new THREE.Group();
    this.tailMid.position.set(0, -0.16, -0.3);
    this.tailPivot.add(this.tailMid);

    const tail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.38, 8), this.furMat);
    tail2.rotation.x = 0.72;
    tail2.position.set(0, 0.12, -0.13);
    this.tailMid.add(tail2);

    this.tailTip = new THREE.Group();
    this.tailTip.position.set(0, 0.25, -0.25);
    this.tailMid.add(this.tailTip);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 9), this.tuftMat);
    tuft.rotation.x = -0.3;
    tuft.position.set(0, 0.08, -0.06);
    this.tailTip.add(tuft);

    // Spine / Torso / Shoulders
    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.2, 0);
    this.hips.add(this.torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 14), this.furMat);
    chest.scale.set(1.02, 1.15, 0.9);
    chest.position.set(0, 0.26, 0.02);
    this.torso.add(chest);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), this.creamMat);
    belly.scale.set(0.95, 1.1, 0.65);
    belly.position.set(0, 0.22, 0.24);
    this.torso.add(belly);

    // Broad Royal Usekh Beaded Gold-and-Blue Collar
    const collarOuter = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.085, 8, 22), this.goldMat);
    collarOuter.rotation.x = Math.PI / 2 + 0.18;
    collarOuter.scale.set(1.16, 1.0, 0.8);
    collarOuter.position.set(0, 0.52, 0.04);
    this.torso.add(collarOuter);

    const collarBlue = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.042, 6, 20), this.blueMat);
    collarBlue.rotation.x = Math.PI / 2 + 0.18;
    collarBlue.scale.set(1.16, 1.0, 0.8);
    collarBlue.position.set(0, 0.55, 0.05);
    this.torso.add(collarBlue);

    // Flowing Royal Blue & Gold Winged-Scarab Cape
    this.capePivot = new THREE.Group();
    this.capePivot.position.set(0, 0.54, -0.3);
    this.torso.add(this.capePivot);

    const capeGeo = new THREE.PlaneGeometry(0.98, 1.12, 4, 4);
    const pos = capeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const t = (0.56 - y) / 1.12;
      pos.setX(i, x * (0.72 + t * 0.48));
      pos.setZ(i, -t * t * 0.34 - Math.abs(x) * 0.12);
    }
    capeGeo.computeVertexNormals();
    const capeMesh = new THREE.Mesh(capeGeo, this.capeMat);
    capeMesh.position.set(0, -0.5, -0.09);
    this.capePivot.add(capeMesh);

    // Articulated Head Group (Nemes, Uraeus, Expressive Pixar Eyes, Brows, Ears & Mouth)
    this.head = new THREE.Group();
    this.head.position.set(0, 0.72, 0.06);
    this.torso.add(this.head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), this.furMat);
    skull.scale.set(1.06, 0.96, 1.02);
    skull.position.set(0, 0.24, 0.04);
    this.head.add(skull);

    // Cute soft golden cheek fluff
    [-0.38, 0.38].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), this.furMat);
      cheek.scale.set(1.15, 0.85, 0.8);
      cheek.position.set(cx, 0.12, 0.12);
      this.head.add(cheek);
    });

    // Cream Muzzle Pouch + Pink Nose
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), this.creamMat);
    muzzle.scale.set(1.18, 0.78, 0.95);
    muzzle.position.set(0, 0.12, 0.36);
    this.head.add(muzzle);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.09, 3), this.noseMat);
    nose.rotation.x = Math.PI * 0.52;
    nose.rotation.z = Math.PI;
    nose.position.set(0, 0.19, 0.56);
    this.head.add(nose);

    // Expressive Mouth (switches smoothly between happy smile, open cheer, and sad pout!)
    this.mouthGroup = new THREE.Group();
    this.mouthGroup.position.set(0, 0.05, 0.51);
    this.head.add(this.mouthGroup);

    this.mouthSmile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 14, Math.PI), this.darkMat);
    this.mouthSmile.rotation.z = Math.PI;
    this.mouthSmile.position.set(0, 0.02, 0.01);
    this.mouthGroup.add(this.mouthSmile);

    this.mouthOpen = new THREE.Group();
    const openBg = new THREE.Mesh(new THREE.CircleGeometry(0.095, 12, Math.PI, Math.PI), this.darkMat);
    this.mouthOpen.add(openBg);
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), this.tongueMat);
    tongue.scale.set(1.1, 0.55, 0.4);
    tongue.position.set(0, -0.058, 0.01);
    this.mouthOpen.add(tongue);
    this.mouthOpen.position.set(0, 0.01, 0.015);
    this.mouthGroup.add(this.mouthOpen);

    // Big Expressive Glossy Cartoon Eyes + Blink Lids + Brows
    const makeEye = (sideX) => {
      const eGrp = new THREE.Group();
      eGrp.position.set(sideX * 0.19, 0.28, 0.37);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), this.whiteMat);
      sclera.scale.set(0.95, 1.08, 0.65);
      eGrp.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), this.irisMat);
      iris.scale.set(0.95, 1.06, 0.5);
      iris.position.set(sideX * -0.01, 0.004, 0.048);
      eGrp.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), this.darkMat);
      pupil.scale.set(1, 1, 0.4);
      pupil.position.set(sideX * -0.01, 0.004, 0.078);
      eGrp.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), this.whiteMat);
      glint.position.set(0.026, 0.036, 0.09);
      eGrp.add(glint);

      const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 10), this.furMat);
      eyelid.scale.set(1.02, 0.05, 0.72);
      eyelid.position.set(0, 0.085, 0.015);
      eGrp.add(eyelid);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.038, 0.05), this.browMat);
      brow.position.set(0, 0.155, 0.045);
      eGrp.add(brow);

      return { group: eGrp, iris, pupil, eyelid, brow };
    };
    this.leftEye = makeEye(-1);
    this.rightEye = makeEye(1);
    this.head.add(this.leftEye.group, this.rightEye.group);

    // Sculpted Round Lion Ears protruding cleanly beside Nemes headdress
    const makeEar = (sideX) => {
      const ear = new THREE.Group();
      ear.position.set(sideX * 0.37, 0.5, 0.08);
      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), this.furMat);
      outer.scale.set(0.95, 1.05, 0.55);
      ear.add(outer);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), this.noseMat);
      inner.scale.set(0.85, 0.9, 0.3);
      inner.position.set(0, 0, 0.055);
      ear.add(inner);
      return ear;
    };
    this.leftEar = makeEar(-1);
    this.rightEar = makeEar(1);
    this.head.add(this.leftEar, this.rightEar);

    // Iconic Striped Royal Blue & Gold Pharaoh Nemes Headdress
    this.nemesGroup = new THREE.Group();
    this.head.add(this.nemesGroup);

    const crownCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      this.nemesMat
    );
    crownCap.scale.set(1.12, 1.0, 1.08);
    crownCap.position.set(0, 0.3, -0.05);
    this.nemesGroup.add(crownCap);

    // Wide flared back fan of Nemes headdress
    const nemesFan = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.72, 0.68, 16, 1, false, Math.PI * 0.5, Math.PI), this.nemesMat);
    nemesFan.scale.set(1.06, 1.0, 0.72);
    nemesFan.rotation.y = Math.PI;
    nemesFan.position.set(0, 0.24, -0.08);
    this.nemesGroup.add(nemesFan);

    // Front gold brow headband
    const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.048, 8, 22, Math.PI * 1.1), this.goldMat);
    browBand.rotation.x = Math.PI / 2 - 0.14;
    browBand.rotation.z = -Math.PI * 0.05;
    browBand.scale.set(1.08, 0.96, 1.0);
    browBand.position.set(0, 0.44, 0.08);
    this.nemesGroup.add(browBand);

    // Striped front side lappets resting down over chest shoulders
    [-0.44, 0.44].forEach((lx) => {
      const lappet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.64, 0.18), this.nemesMat);
      lappet.position.set(lx, 0.02, 0.18);
      lappet.rotation.z = lx > 0 ? 0.14 : -0.14;
      lappet.rotation.x = -0.1;
      this.nemesGroup.add(lappet);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.2), this.goldMat);
      cap.position.set(lx * 1.07, -0.28, 0.21);
      this.nemesGroup.add(cap);
    });

    // Sculpted Golden Uraeus Cobra Crest on forehead
    const uraeus = new THREE.Group();
    uraeus.position.set(0, 0.56, 0.44);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.058, 0.24, 8), this.goldMat);
    neck.rotation.x = 0.28;
    uraeus.add(neck);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), this.goldMat);
    hood.scale.set(1.1, 1.25, 0.42);
    hood.position.set(0, 0.14, 0.04);
    uraeus.add(hood);
    const uRuby = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), this.rubyMat);
    uRuby.position.set(0, 0.14, 0.09);
    uraeus.add(uRuby);
    this.nemesGroup.add(uraeus);

    // Articulated Left & Right Arms (with gold bracers & cute lion paws for exact two-bone handle IK!)
    const makeArm = (sideX) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(sideX * 0.37, 0.4, 0.06);

      const upperLen = 0.6;
      const upperPivot = new THREE.Group();
      shoulder.add(upperPivot);

      const upperMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, upperLen, 10), this.furMat);
      upperMesh.position.y = upperLen * 0.5;
      upperPivot.add(upperMesh);

      const armlet = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.03, 6, 12), this.goldMat);
      armlet.rotation.x = Math.PI / 2;
      armlet.position.y = upperLen * 0.42;
      upperPivot.add(armlet);

      const forearmLen = 0.56;
      const elbow = new THREE.Group();
      elbow.position.y = upperLen;
      upperPivot.add(elbow);

      const forearmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.105, forearmLen, 10), this.furMat);
      forearmMesh.position.y = forearmLen * 0.5;
      elbow.add(forearmMesh);

      // Gold & royal blue/emerald pharaoh wrist bracer
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.12, 0.14, 12), this.goldMat);
      bracer.position.y = forearmLen - 0.08;
      elbow.add(bracer);
      const bracerStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.119, 0.121, 0.055, 12), this.blueMat);
      bracerStripe.position.y = forearmLen - 0.08;
      elbow.add(bracerStripe);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), this.furMat);
      paw.scale.set(1.05, 0.9, 1.15);
      paw.position.y = forearmLen;
      elbow.add(paw);

      batchStaticGroupMeshes(elbow, new Set([paw]));
      return { shoulder, upperPivot, elbow, upperLen, forearmLen, paw };
    };
    this.leftArm = makeArm(-1);
    this.rightArm = makeArm(1);
    this.torso.add(this.leftArm.shoulder, this.rightArm.shoulder);

    // Performance Optimization: merge static sibling meshes sharing identical material inside non-deforming joints!
    batchStaticGroupMeshes(this.leftLeg);
    batchStaticGroupMeshes(this.rightLeg);
    batchStaticGroupMeshes(this.hips);
    batchStaticGroupMeshes(this.torso);
    batchStaticGroupMeshes(this.nemesGroup);
    batchStaticGroupMeshes(this.head, new Set([this.mouthSmile, this.mouthOpen]));
    batchStaticGroupMeshes(this.leftEar);
    batchStaticGroupMeshes(this.rightEar);

    // Reusable IK scratch vectors (zero per-frame heap allocations!)
    this._ikS = new THREE.Vector3();
    this._ikToT = new THREE.Vector3();
    this._ikU = new THREE.Vector3();
    this._ikPole = new THREE.Vector3();
    this._ikBend = new THREE.Vector3();
    this._ikElbow = new THREE.Vector3();
    this._ikU1 = new THREE.Vector3();
    this._ikU2 = new THREE.Vector3();
    this._ikU2Local = new THREE.Vector3();
    this._ikInvQ = new THREE.Quaternion();
  }

  /**
   * Transitions the Pharaoh Lion's animation state machine cleanly.
   */
  setState(nextState) {
    if (!LION_STATES[nextState]) return;
    if (this.state === nextState) return;
    this.state = nextState;
    this.stateTime = 0;
  }

  triggerFireRecoil() {
    this.firingTimer = 0.34;
    if (this.state !== LION_STATES.VICTORY && this.state !== LION_STATES.DEFEAT) {
      this.setState(LION_STATES.FIRING);
    }
  }

  triggerExcited(duration = 1.05) {
    this.excitedTimer = Math.max(this.excitedTimer, duration);
    if (this.state !== LION_STATES.VICTORY && this.state !== LION_STATES.DEFEAT) {
      this.setState(LION_STATES.EXCITED);
    }
  }

  /**
   * Exact Two-Bone Analytical IK (Law of Cosines + outward/downward elbow pole vector)
   * placing each paw center precisely onto its target handle with zero heap allocations.
   */
  _poseArmTowardWorldTarget(arm, worldTarget, sideSign) {
    const localTarget = this._tmpA.copy(worldTarget);
    this.torso.worldToLocal(localTarget);

    const S = this._ikS.copy(arm.shoulder.position);
    const toT = this._ikToT.copy(localTarget).sub(S);
    const L1 = arm.upperLen;
    const L2 = arm.forearmLen;
    const rawDist = toT.length();
    const minDist = Math.abs(L1 - L2) + 0.08;
    const maxDist = L1 + L2 - 0.002;
    const d = Math.max(minDist, Math.min(maxDist, rawDist));

    const u = this._ikU.copy(rawDist > 1e-5 ? toT : this._tmpUp).normalize();
    const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

    // Natural outward & slightly downward elbow bend (prevents upward clipping across Nemes headdress!)
    this._ikPole.set(sideSign * 0.85, -0.52, -0.35);
    const proj = this._ikPole.dot(u);
    this._ikBend.copy(this._ikPole).addScaledVector(u, -proj);
    if (this._ikBend.lengthSq() < 1e-5) {
      this._ikBend.set(sideSign, 0, -0.25);
    }
    this._ikBend.normalize();

    // Exact elbow position in torso-local space
    this._ikElbow
      .copy(S)
      .addScaledVector(u, L1 * cosAlpha)
      .addScaledVector(this._ikBend, L1 * sinAlpha);

    // Orient upper arm (+Y -> elbow - shoulder)
    this._ikU1.copy(this._ikElbow).sub(S).normalize();
    arm.upperPivot.quaternion.setFromUnitVectors(this._tmpUp, this._ikU1);

    // Orient forearm (+Y in upperPivot-local space -> target - elbow)
    this._ikU2.copy(S).addScaledVector(u, d).sub(this._ikElbow);
    if (this._ikU2.lengthSq() < 1e-6) {
      this._ikU2.copy(this._ikU1);
    } else {
      this._ikU2.normalize();
    }
    this._ikInvQ.copy(arm.upperPivot.quaternion).invert();
    this._ikU2Local.copy(this._ikU2).applyQuaternion(this._ikInvQ).normalize();
    arm.elbow.quaternion.setFromUnitVectors(this._tmpUp, this._ikU2Local);
  }

  /**
   * Main frame-rate-independent animation update. Called every frame by GameEngine;
   * NEVER blocks physics or cannon rotation.
   */
  update(
    rawDt,
    {
      cannonYaw = 0,
      cannonPitch = 0.22,
      cannonRecoil = 0,
      gameState = 'READY',
      leftGripWorld = null,
      rightGripWorld = null,
      freeRoam = false,
      moveSpeed = 0,
      turnRate = 0,
    } = {}
  ) {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.elapsed += dt;
    this.stateTime += dt;
    this.aimYaw = cannonYaw;
    this.aimPitch = cannonPitch;
    this.recoilAmount = cannonRecoil;

    // Auto-manage transient FIRING & EXCITED timers into canonical states
    if (this.firingTimer > 0) {
      this.firingTimer = Math.max(0, this.firingTimer - dt);
      if (this.firingTimer === 0 && this.state === LION_STATES.FIRING) {
        if (this.excitedTimer > 0) this.setState(LION_STATES.EXCITED);
        else this.setState(gameState === 'AIMING' ? LION_STATES.AIMING : LION_STATES.IDLE);
      }
    }
    if (this.excitedTimer > 0) {
      this.excitedTimer = Math.max(0, this.excitedTimer - dt);
      if (this.excitedTimer === 0 && this.state === LION_STATES.EXCITED) {
        this.setState(gameState === 'AIMING' ? LION_STATES.AIMING : LION_STATES.IDLE);
      }
    }

    // Natural eye blink cadence
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.6 + Math.random() * 2.2;
      this.blinkClosed = 0.14;
    }
    if (this.blinkClosed > 0) {
      this.blinkClosed = Math.max(0, this.blinkClosed - dt);
    }

    // Target pose parameters per animation state
    let tGrip = freeRoam ? 0.0 : 1.0;
    let tLeanX = freeRoam ? 0.04 : 0.2 + cannonPitch * 0.48;
    let tLeanZ = 0;
    let tHopY = 0;
    let tHeadPitch = freeRoam ? 0.02 : -cannonPitch * 0.65;
    let tHeadYaw = freeRoam ? 0 : THREE.MathUtils.clamp(cannonYaw * 0.4 + 0.56, 0.14, 1.08);
    let tHeadRoll = 0;
    let tBrowTilt = 0;
    let tBrowLift = 0;
    let tEarDroop = 0;
    let tShoulderDrop = 0;
    let tCapeBillow = 0.06 + Math.sin(this.elapsed * 2.4) * 0.06;
    let tSmile = 0.3;
    let tailSpeed = 2.2;
    let tailAmp = 0.18;
    let tLegSwing = 0;

    switch (this.state) {
      case LION_STATES.WALK: {
        const speedNorm = Math.min(1.2, Math.max(0.25, moveSpeed / 5.5));
        this._walkPhase += dt * (6.8 + speedNorm * 4.4);
        const stride = Math.sin(this._walkPhase);
        const bounce = Math.abs(Math.sin(this._walkPhase));
        tGrip = 0.0;
        tLegSwing = stride * 0.56;
        tLeanX = 0.12 + speedNorm * 0.06;
        tLeanZ = THREE.MathUtils.clamp(-turnRate * 0.16, -0.22, 0.22);
        tHopY = bounce * 0.085;
        tHeadPitch = -0.02 - bounce * 0.03;
        tHeadYaw = THREE.MathUtils.clamp(turnRate * 0.22, -0.32, 0.32);
        tHeadRoll = tLeanZ * 0.35;
        tCapeBillow = 0.18 + speedNorm * 0.16 + bounce * 0.1;
        tSmile = 0.55;
        tailSpeed = 6.2;
        tailAmp = 0.24;
        break;
      }

      case LION_STATES.RUN: {
        const speedNorm = Math.min(1.5, Math.max(0.65, moveSpeed / 7.5));
        this._walkPhase += dt * (10.5 + speedNorm * 4.5);
        const stride = Math.sin(this._walkPhase);
        const bounce = Math.abs(Math.sin(this._walkPhase));
        tGrip = 0.0;
        tLegSwing = stride * 0.92;
        tLeanX = 0.24 + speedNorm * 0.06;
        tLeanZ = THREE.MathUtils.clamp(-turnRate * 0.24, -0.3, 0.3);
        tHopY = bounce * 0.15;
        tHeadPitch = -0.08 - bounce * 0.04;
        tHeadYaw = THREE.MathUtils.clamp(turnRate * 0.28, -0.38, 0.38);
        tHeadRoll = tLeanZ * 0.42;
        tBrowLift = 0.02;
        tCapeBillow = 0.38 + bounce * 0.24;
        tSmile = 0.82;
        tailSpeed = 10.5;
        tailAmp = 0.34;
        break;
      }

      case LION_STATES.AIMING:
        tGrip = 1.0;
        tLeanX = 0.2 + cannonPitch * 0.48;
        tHeadPitch = -cannonPitch * 0.85 - 0.04;
        tHeadYaw = THREE.MathUtils.clamp(cannonYaw * 0.44 + 0.62, 0.18, 1.12);
        tBrowTilt = -0.22; // Focused concentration brow furrow
        tBrowLift = -0.024;
        tCapeBillow = 0.1 + Math.sin(this.elapsed * 4.2) * 0.05;
        tSmile = 0.15;
        tailSpeed = 4.2;
        tailAmp = 0.1;
        break;

      case LION_STATES.FIRING: {
        const kick = Math.sin(Math.min(1, this.firingTimer / 0.34) * Math.PI);
        tGrip = 1.0;
        tLeanX = 0.2 + cannonPitch * 0.42 - 0.26 * kick;
        tHopY = -0.05 * kick;
        tHeadPitch = -0.18 * kick;
        tBrowTilt = -0.15;
        tBrowLift = 0.025 * kick;
        tCapeBillow = 0.52 * kick + 0.12;
        tSmile = 0.72;
        tailSpeed = 8.0;
        tailAmp = 0.24;
        break;
      }

      case LION_STATES.EXCITED: {
        const bounce = Math.abs(Math.sin(this.stateTime * 9.5));
        tGrip = 0.1;
        tLeanX = -0.06;
        tHopY = bounce * 0.22;
        tHeadPitch = -0.2 - bounce * 0.08;
        tHeadYaw = 0.28 + Math.sin(this.stateTime * 5) * 0.18;
        tBrowLift = 0.035;
        tCapeBillow = 0.34 + bounce * 0.24;
        tSmile = 1.0;
        tailSpeed = 12.0;
        tailAmp = 0.36;
        break;
      }

      case LION_STATES.VICTORY: {
        const jump = Math.abs(Math.sin(this.stateTime * 7.6));
        tGrip = 0.0;
        tLeanX = -0.04;
        tLeanZ = Math.sin(this.stateTime * 3.8) * 0.09;
        tHopY = jump * 0.28;
        tHeadPitch = -0.16 - jump * 0.1;
        tHeadYaw = 0.16 + Math.sin(this.stateTime * 2.8) * 0.28;
        tHeadRoll = Math.sin(this.stateTime * 3.8) * 0.12;
        tBrowLift = 0.04;
        tCapeBillow = 0.42 + jump * 0.32;
        tSmile = 1.0;
        tailSpeed = 14.0;
        tailAmp = 0.45;
        break;
      }

      case LION_STATES.DEFEAT: {
        const sigh = Math.sin(this.stateTime * 2.1);
        tGrip = 0.0;
        tLeanX = 0.24;
        tShoulderDrop = -0.09;
        tHopY = -0.08;
        tHeadPitch = 0.28 + sigh * 0.04;
        tHeadYaw = 0.2 + Math.sin(this.stateTime * 1.9) * 0.18;
        tHeadRoll = 0.16;
        tBrowTilt = 0.38; // Cute sad slanted brows!
        tBrowLift = 0.01;
        tEarDroop = 0.38;
        tCapeBillow = -0.04 + sigh * 0.02;
        tSmile = -1.0;
        tailSpeed = 1.1;
        tailAmp = 0.05;
        break;
      }

      case LION_STATES.IDLE:
      default: {
        const breath = Math.sin(this.elapsed * 2.3);
        if (freeRoam) {
          tGrip = 0.0;
          tLeanX = 0.03 + breath * 0.02;
          tHopY = breath * 0.018;
          tHeadPitch = 0.01 + breath * 0.025;
          tHeadYaw = Math.sin(this.elapsed * 0.9) * 0.16;
          tCapeBillow = 0.06 + Math.sin(this.elapsed * 2.1) * 0.04;
          tSmile = 0.52;
        } else {
          tGrip = 1.0;
          tLeanX = 0.2 + cannonPitch * 0.48 + breath * 0.02;
          tHopY = breath * 0.016;
          tHeadPitch = -cannonPitch * 0.55 + breath * 0.03;
          tHeadYaw = THREE.MathUtils.clamp(cannonYaw * 0.38 + 0.56, 0.14, 1.04);
          tSmile = 0.45;
        }
        break;
      }
    }

    const alpha = 1 - Math.exp(-13 * dt);
    this._gripWeight += (tGrip - this._gripWeight) * alpha;
    this._leanX += (tLeanX - this._leanX) * alpha;
    this._leanZ += (tLeanZ - this._leanZ) * alpha;
    this._hopY += (tHopY - this._hopY) * alpha;
    this._headPitch += (tHeadPitch - this._headPitch) * alpha;
    this._headYaw += (tHeadYaw - this._headYaw) * alpha;
    this._headRoll += (tHeadRoll - this._headRoll) * alpha;
    this._browTilt += (tBrowTilt - this._browTilt) * alpha;
    this._browLift += (tBrowLift - this._browLift) * alpha;
    this._earDroop += (tEarDroop - this._earDroop) * alpha;
    this._shoulderDrop += (tShoulderDrop - this._shoulderDrop) * alpha;
    this._capeBillow += (tCapeBillow - this._capeBillow) * alpha;
    this._smileWeight += (tSmile - this._smileWeight) * alpha;
    this._legSwing += (tLegSwing - this._legSwing) * (1 - Math.exp(-18 * dt));

    // Apply spine, hips, cape, head & tail poses
    this.hips.position.y = 0.56 + this._hopY;
    this.torso.position.y = 0.2 + this._shoulderDrop + Math.sin(this.elapsed * 2.3) * 0.014;
    this.torso.rotation.set(this._leanX, 0, this._leanZ);
    this.torso.scale.set(1, 1 + Math.sin(this.elapsed * 2.3) * 0.022, 1);

    // Legs: smooth alternating stride in WALK/RUN, otherwise jump tuck or standing
    const isMovingState = this.state === LION_STATES.WALK || this.state === LION_STATES.RUN;
    if (isMovingState || Math.abs(this._legSwing) > 0.02) {
      this.leftLeg.rotation.x = this._legSwing;
      this.rightLeg.rotation.x = -this._legSwing;
    } else {
      this.leftLeg.rotation.x = this._hopY > 0.05 ? 0.35 : -this._shoulderDrop * 0.8;
      this.rightLeg.rotation.x = this._hopY > 0.05 ? -0.18 : -this._shoulderDrop * 0.8;
    }

    this.head.rotation.set(this._headPitch, this._headYaw, this._headRoll);
    this.leftEar.rotation.z = 0.14 + this._earDroop + Math.sin(this.elapsed * 3.1) * 0.025;
    this.rightEar.rotation.z = -0.14 - this._earDroop - Math.sin(this.elapsed * 3.7) * 0.025;

    // Cape secondary billow
    this.capePivot.rotation.x = -0.06 - this._capeBillow;
    this.capePivot.rotation.z = Math.sin(this.elapsed * 3.2) * 0.04;

    // Tail chain wave
    this.tailPivot.rotation.y = Math.sin(this.elapsed * tailSpeed) * tailAmp;
    this.tailMid.rotation.y = Math.sin(this.elapsed * tailSpeed - 0.8) * tailAmp * 1.15;
    this.tailTip.rotation.x = Math.sin(this.elapsed * tailSpeed * 0.7) * 0.15;

    // Facial expressions: eyes, blinking, brows, mouth
    const closed = this.blinkClosed > 0 || this.state === LION_STATES.FIRING;
    const lidScaleY = closed ? 1.12 : this.state === LION_STATES.AIMING ? 0.38 : this.state === LION_STATES.DEFEAT ? 0.48 : 0.05;
    this.leftEye.eyelid.scale.y = lidScaleY;
    this.rightEye.eyelid.scale.y = lidScaleY;

    this.leftEye.brow.rotation.z = this._browTilt;
    this.rightEye.brow.rotation.z = -this._browTilt;
    this.leftEye.brow.position.y = 0.155 + this._browLift;
    this.rightEye.brow.position.y = 0.155 + this._browLift;

    // Mouth morph between happy smile, open cheer & sad pout
    const isHappyOpen = this._smileWeight > 0.65;
    this.mouthOpen.visible = isHappyOpen;
    this.mouthSmile.visible = !isHappyOpen;
    if (!isHappyOpen) {
      this.mouthSmile.rotation.z = this._smileWeight >= -0.1 ? Math.PI : 0;
      this.mouthSmile.position.y = this._smileWeight >= -0.1 ? 0.02 : -0.05;
    }

    // Update matrix world before arm handle-tracking IK
    this.root.updateMatrixWorld(true);

    if (this._gripWeight > 0.45 && leftGripWorld && rightGripWorld) {
      // Lock paws physically onto cannon's real-time rear brass grip handles!
      this._poseArmTowardWorldTarget(this.leftArm, leftGripWorld, -1);
      this._poseArmTowardWorldTarget(this.rightArm, rightGripWorld, 1);
    } else if (this.state === LION_STATES.VICTORY || this.state === LION_STATES.EXCITED) {
      const wave = Math.sin(this.stateTime * 9.0) * 0.22;
      this._tmpLocalL.set(-0.62, 1.38 + Math.abs(wave) * 0.16, 0.22);
      this._tmpLocalR.set(0.62, 1.38 + Math.abs(wave) * 0.16, 0.22);
      this.torso.localToWorld(this._tmpLocalL);
      this.torso.localToWorld(this._tmpLocalR);
      this._poseArmTowardWorldTarget(this.leftArm, this._tmpLocalL, -1);
      this._poseArmTowardWorldTarget(this.rightArm, this._tmpLocalR, 1);
    } else if (this.state === LION_STATES.DEFEAT) {
      // Cute downcast droopy arms
      this._tmpLocalL.set(-0.5, -0.12, 0.24);
      this._tmpLocalR.set(0.5, -0.12, 0.24);
      this.torso.localToWorld(this._tmpLocalL);
      this.torso.localToWorld(this._tmpLocalR);
      this._poseArmTowardWorldTarget(this.leftArm, this._tmpLocalL, -1);
      this._poseArmTowardWorldTarget(this.rightArm, this._tmpLocalR, 1);
    } else if (freeRoam || isMovingState) {
      // Expressive third-person free-roam arm swing (counter-phase to legs) or relaxed heroic stance
      const swing = this._legSwing;
      const runLift = this.state === LION_STATES.RUN ? 0.22 : isMovingState ? 0.1 : 0.0;
      const armY = isMovingState ? -0.22 + runLift : -0.44;
      const armX = isMovingState ? 0.5 : 0.44;
      this._tmpLocalL.set(-armX, armY + Math.max(0, -swing) * 0.24, 0.08 - swing * 0.46);
      this._tmpLocalR.set(armX, armY + Math.max(0, swing) * 0.24, 0.08 + swing * 0.46);
      this.torso.localToWorld(this._tmpLocalL);
      this.torso.localToWorld(this._tmpLocalR);
      this._poseArmTowardWorldTarget(this.leftArm, this._tmpLocalL, -1);
      this._poseArmTowardWorldTarget(this.rightArm, this._tmpLocalR, 1);
    } else {
      // Fallback relaxed ready pose pointing toward cannon side
      this._tmpLocalL.set(0.55, 0.36, 0.65);
      this._tmpLocalR.set(0.76, 0.36, 0.5);
      this.torso.localToWorld(this._tmpLocalL);
      this.torso.localToWorld(this._tmpLocalR);
      this._poseArmTowardWorldTarget(this.leftArm, this._tmpLocalL, -1);
      this._poseArmTowardWorldTarget(this.rightArm, this._tmpLocalR, 1);
    }
  }

  getDebugPose() {
    return {
      state: this.state,
      hopY: +this._hopY.toFixed(4),
      leanX: +this._leanX.toFixed(4),
      leanZ: +this._leanZ.toFixed(4),
      legSwing: +this._legSwing.toFixed(4),
      headYaw: +this._headYaw.toFixed(4),
      headPitch: +this._headPitch.toFixed(4),
      gripWeight: +this._gripWeight.toFixed(3),
      browTilt: +this._browTilt.toFixed(4),
    };
  }
}

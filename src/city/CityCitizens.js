// EGYSMASH Kingdom World — Living Stylized Cartoon 3D Human Community
// Diverse Egyptian fantasy men, women, and children with painted expressive cartoon faces,
// distinct hairstyles, clothing silhouettes, articulated limbs, social interactions,
// ambient activities, and dynamic player-greeting reactions.

import * as THREE from 'three';

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

const faceTexCache = new Map();

/**
 * Generates a high-craft Pixar/Cartoon 3D expressive Egyptian face texture
 * with kohl-accented almond eyes, bright catchlights, eyebrows, blush, and smile.
 */
function makeCartoonFaceTexture({
  skinHex = '#e6a66e',
  eyeHex = '#2b1a10',
  browHex = '#1e130c',
  cheekHex = 'rgba(235, 108, 102, 0.34)',
  beard = false,
  kohl = false,
  smileStyle = 'warm',
  isChild = false,
}) {
  const key = `${skinHex}_${eyeHex}_${beard}_${kohl}_${smileStyle}_${isChild}`;
  if (faceTexCache.has(key)) return faceTexCache.get(key);

  const isBrowser = typeof window !== 'undefined' && typeof Image !== 'undefined';
  const c = makeCanvas(isBrowser ? 512 : 256, isBrowser ? 512 : 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx || typeof ctx.ellipse !== 'function' || typeof ctx.createRadialGradient !== 'function') {
    return null;
  }
  if (isBrowser && typeof ctx.scale === 'function') {
    ctx.scale(2, 2);
  }

  // Base warm skin fill with gentle sunlit forehead & cheek warmth
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);

  const faceGlow = ctx.createRadialGradient(128, 118, 12, 128, 128, 96);
  faceGlow.addColorStop(0, 'rgba(255, 240, 214, 0.24)');
  faceGlow.addColorStop(1, 'rgba(102, 48, 16, 0.14)');
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, 256, 256);

  // Face center on sphere UV (front +Z corresponds to u = 0.25 or rotated to u = 0.5 via mesh rotation)
  // We align head mesh rotation.y = -Math.PI/2 so u = 0.5 (x = 128) faces straight +Z!
  const cx = 128;
  const eyeY = isChild ? 136 : 128;
  const eyeSep = isChild ? 26 : 23;
  const eyeRx = isChild ? 13.5 : 12;
  const eyeRy = isChild ? 15.5 : 13;

  // Soft rosy cheeks
  ctx.fillStyle = cheekHex;
  ctx.beginPath();
  ctx.ellipse(cx - 34, eyeY + 22, 15, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 34, eyeY + 22, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Draw Left & Right Expressive Cartoon Eyes
  [-1, 1].forEach((side) => {
    const ex = cx + side * eyeSep;

    // Optional Egyptian kohl winged liner
    if (kohl) {
      ctx.strokeStyle = '#14101c';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * (eyeRx + 1), eyeY - 2);
      ctx.quadraticCurveTo(ex, eyeY - eyeRy - 3, ex + side * (eyeRx + 7), eyeY - 4);
      ctx.stroke();
    }

    // Sclera (bright white)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm dark iris
    ctx.fillStyle = eyeHex;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + 1, eyeRx * 0.66, eyeRy * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep pupil
    ctx.fillStyle = '#0c0806';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 1, eyeRx * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Glossy dual Pixar catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3.5, eyeY - 4.2, isChild ? 4.2 : 3.4, 0, Math.PI * 2);
    ctx.arc(ex + 3.2, eyeY + 4.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelid lash line
    ctx.strokeStyle = '#1b110c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(ex, eyeY + 1, eyeRx + 0.8, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Sculpted expressive eyebrow
    ctx.strokeStyle = browHex;
    ctx.lineWidth = isChild ? 3.8 : 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 11, eyeY - eyeRy - 8);
    ctx.quadraticCurveTo(ex, eyeY - eyeRy - 14, ex + 11, eyeY - eyeRy - 7);
    ctx.stroke();
  });

  // Cute stylized nose shadow highlight
  ctx.fillStyle = 'rgba(138, 72, 34, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, eyeY + 19, 6.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 236, 208, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx - 1.5, eyeY + 16, 4.0, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cheerful cartoon mouth
  const mouthY = eyeY + 34;
  if (smileStyle === 'joyful') {
    ctx.fillStyle = '#8a2330';
    ctx.beginPath();
    ctx.arc(cx, mouthY - 2, 13, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 9, mouthY - 1, 18, 4.5);
  } else {
    ctx.strokeStyle = '#6e231e';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, mouthY - 6, 12, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  }

  // Optional neat Egyptian goatee / chin beard for elder & merchant men
  if (beard) {
    ctx.fillStyle = browHex;
    ctx.beginPath();
    ctx.moveTo(cx - 14, mouthY + 11);
    ctx.quadraticCurveTo(cx, mouthY + 34, cx + 14, mouthY + 11);
    ctx.quadraticCurveTo(cx, mouthY + 16, cx - 14, mouthY + 11);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceTexCache.set(key, tex);
  return tex;
}

export const CITIZEN_PROFILES = Object.freeze([
  // Men — Merchants, Artisans, Scribes, Guards
  {
    id: 'cit_merchant_tariq',
    role: 'man',
    activity: 'stroll',
    skinHex: '#df9c62',
    tunicHex: 0xfff3d6,
    accentHex: 0x1652d6,
    hairHex: 0x1b1410,
    hairStyle: 'headwrap',
    beard: true,
    smileStyle: 'warm',
    route: [[-4.8, -3.6], [4.8, -3.6], [4.8, 3.8], [-4.8, 3.8]],
  },
  {
    id: 'cit_scribe_ramy',
    role: 'man',
    activity: 'talk_pair_a',
    skinHex: '#c8804a',
    tunicHex: 0x1752d4,
    accentHex: 0xffd038,
    hairHex: 0x18120e,
    hairStyle: 'short_royal',
    beard: false,
    smileStyle: 'joyful',
    homePos: [-4.2, 2.8],
    facePos: [-2.8, 2.5],
  },
  {
    id: 'cit_architect_hassan',
    role: 'man',
    activity: 'stroll',
    skinHex: '#a86234',
    tunicHex: 0x109c64,
    accentHex: 0xffd038,
    hairHex: 0x15100c,
    hairStyle: 'nemes_band',
    beard: true,
    smileStyle: 'warm',
    route: [[-7.2, -9.2], [-2.5, -5.8], [-7.8, -1.8], [-8.5, -6.4]],
  },
  {
    id: 'cit_guard_omar',
    role: 'man',
    activity: 'idle_plaza',
    skinHex: '#cf8c54',
    tunicHex: 0xf7e3be,
    accentHex: 0xc9264e,
    hairHex: 0x1a130e,
    hairStyle: 'nemes_band',
    beard: false,
    smileStyle: 'warm',
    homePos: [3.2, -7.8],
    facePos: [0, -5.2],
  },

  // Women — Noblewomen, Florists, Weavers, Dancers
  {
    id: 'cit_noble_amira',
    role: 'woman',
    activity: 'talk_pair_a',
    skinHex: '#e6aa76',
    tunicHex: 0x15aabf,
    accentHex: 0xffd43b,
    hairHex: 0x161018,
    hairStyle: 'royal_braids',
    kohl: true,
    smileStyle: 'joyful',
    homePos: [-2.8, 2.5],
    facePos: [-4.2, 2.8],
  },
  {
    id: 'cit_florist_nadia',
    role: 'woman',
    activity: 'stroll',
    skinHex: '#d4905c',
    tunicHex: 0x842bd6,
    accentHex: 0xffd43b,
    hairHex: 0x1b1218,
    hairStyle: 'lotus_bob',
    kohl: true,
    smileStyle: 'warm',
    route: [[4.4, 3.8], [7.2, 1.2], [6.5, -3.5], [3.8, -2.8]],
  },
  {
    id: 'cit_weaver_salma',
    role: 'woman',
    activity: 'talk_pair_b',
    skinHex: '#b36b3c',
    tunicHex: 0xe8486e,
    accentHex: 0xffe066,
    hairHex: 0x140f12,
    hairStyle: 'headscarf',
    kohl: true,
    smileStyle: 'joyful',
    homePos: [4.2, 1.2],
    facePos: [5.5, 1.6],
  },
  {
    id: 'cit_scholar_layla',
    role: 'woman',
    activity: 'stroll',
    skinHex: '#ecc094',
    tunicHex: 0xfff6e5,
    accentHex: 0x14a874,
    hairHex: 0x24160e,
    hairStyle: 'royal_braids',
    kohl: true,
    smileStyle: 'warm',
    route: [[-1.9, 13.0], [-1.9, 5.2], [1.9, 5.2], [1.9, 13.0]],
  },

  // Children — Playful, curious, energetic citizens!
  {
    id: 'cit_child_youssef',
    role: 'child',
    activity: 'play_run',
    skinHex: '#e3a26a',
    tunicHex: 0xff922b,
    accentHex: 0x1864eb,
    hairHex: 0x1a120d,
    hairStyle: 'child_lock',
    smileStyle: 'joyful',
    route: [[-3.4, 3.6], [3.4, 3.6], [3.4, -3.2], [-3.4, -3.2]],
  },
  {
    id: 'cit_child_malak',
    role: 'child',
    activity: 'talk_pair_b',
    skinHex: '#d48d56',
    tunicHex: 0x22c997,
    accentHex: 0xffd43b,
    hairHex: 0x1a1014,
    hairStyle: 'child_pigtails',
    smileStyle: 'joyful',
    homePos: [5.5, 1.6],
    facePos: [4.2, 1.2],
  },
  {
    id: 'cit_child_zain',
    role: 'child',
    activity: 'stroll',
    skinHex: '#b8703f',
    tunicHex: 0x3b82f6,
    accentHex: 0xffe066,
    hairHex: 0x16100c,
    hairStyle: 'short_royal',
    smileStyle: 'joyful',
    route: [[-8.0, 2.5], [-4.5, 2.0], [-4.5, 9.2], [-7.5, 9.2]],
  },
  {
    id: 'cit_elder_karim',
    role: 'man',
    activity: 'idle_plaza',
    skinHex: '#c98a58',
    tunicHex: 0xfef4dc,
    accentHex: 0x7b2cbf,
    hairHex: 0xd8dce8,
    hairStyle: 'headwrap',
    beard: true,
    smileStyle: 'warm',
    homePos: [-3.4, -7.8],
    facePos: [0, -5.2],
  },
]);

/**
 * Builds an articulated, stylized Pixar/Cartoon 3D Egyptian human character mesh
 * with expressive painted face, distinct silhouette, clothing trims, and hairstyle.
 */
export function createCartoonCitizenMesh(profile, sharedMats) {
  const root = new THREE.Group();
  root.name = profile.id;

  const isChild = profile.role === 'child';
  const isWoman = profile.role === 'woman';
  const scaleH = isChild ? 0.72 : isWoman ? 0.94 : 1.0;

  // Soft contact shadow disc
  if (sharedMats && sharedMats.shadowDisc) {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.95 * scaleH, 0.95 * scaleH), sharedMats.shadowDisc);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.025;
    root.add(sh);
  }

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: profile.skinHex,
    roughness: 0.62,
    metalness: 0.02,
    envMapIntensity: 0.65,
  });
  const faceTex = makeCartoonFaceTexture({
    skinHex: profile.skinHex,
    beard: Boolean(profile.beard),
    kohl: Boolean(profile.kohl),
    smileStyle: profile.smileStyle || 'warm',
    isChild,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.02,
    envMapIntensity: 0.68,
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    color: profile.tunicHex,
    roughness: 0.74,
    metalness: 0.02,
    envMapIntensity: 0.62,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: profile.accentHex,
    roughness: 0.42,
    metalness: 0.14,
    envMapIntensity: 0.85,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: profile.hairHex,
    roughness: 0.66,
    metalness: 0.06,
    envMapIntensity: 0.68,
  });
  const goldMat = sharedMats ? sharedMats.gold : new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.24, metalness: 0.88 });
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0x7c481d, roughness: 0.78, metalness: 0.02 });

  // 1. Articulated Legs + Sandals
  const legLen = 0.44 * scaleH;
  const makeLeg = (sideX) => {
    const hip = new THREE.Group();
    hip.position.set(sideX * 0.12 * scaleH, legLen + 0.06, 0);
    const calf = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.062 * scaleH, legLen * 0.62, 5, 8),
      skinMat
    );
    calf.position.y = -legLen * 0.46;
    hip.add(calf);
    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * scaleH, 0.07 * scaleH, 0.21 * scaleH),
      sandalMat
    );
    foot.position.set(0, -legLen, 0.04 * scaleH);
    hip.add(foot);
    return hip;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // 2. Sculpted Torso, Robe / Kilt & Ornate Egyptian Wesekh Collar
  const torso = new THREE.Group();
  torso.position.y = legLen + 0.04;
  bodyPivot.add(torso);

  if (isWoman) {
    // Graceful flared Egyptian pleated dress + waist gold sash
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17 * scaleH, 0.29 * scaleH, 0.62 * scaleH, 12),
      tunicMat
    );
    skirt.position.y = 0.14 * scaleH;
    torso.add(skirt);

    const bodice = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19 * scaleH, 0.16 * scaleH, 0.36 * scaleH, 12),
      tunicMat
    );
    bodice.position.y = 0.52 * scaleH;
    torso.add(bodice);

    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.175 * scaleH, 0.042 * scaleH, 6, 14),
      accentMat
    );
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.36 * scaleH;
    torso.add(sash);

    const sashTail = new THREE.Mesh(
      new THREE.BoxGeometry(0.08 * scaleH, 0.32 * scaleH, 0.04 * scaleH),
      accentMat
    );
    sashTail.position.set(0, 0.18 * scaleH, 0.18 * scaleH);
    torso.add(sashTail);
  } else {
    // Broad-shouldered tunic & Egyptian pleated kilt (men & children)
    const kilt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19 * scaleH, 0.24 * scaleH, 0.36 * scaleH, 12),
      tunicMat
    );
    kilt.position.y = 0.16 * scaleH;
    torso.add(kilt);

    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry((isChild ? 0.2 : 0.23) * scaleH, 0.18 * scaleH, 0.42 * scaleH, 12),
      tunicMat
    );
    chest.position.y = 0.50 * scaleH;
    torso.add(chest);

    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205 * scaleH, 0.205 * scaleH, 0.095 * scaleH, 12),
      accentMat
    );
    belt.position.y = 0.32 * scaleH;
    torso.add(belt);

    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * scaleH, 0.11 * scaleH, 0.05 * scaleH),
      goldMat
    );
    buckle.position.set(0, 0.32 * scaleH, 0.19 * scaleH);
    torso.add(buckle);
  }

  // Broad royal jeweled Egyptian collar (Wesekh)
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.19 * scaleH, 0.052 * scaleH, 7, 16),
    goldMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.06, 1.06, 0.65);
  collar.position.y = 0.68 * scaleH;
  torso.add(collar);

  const collarJewel = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055 * scaleH, 0),
    accentMat
  );
  collarJewel.position.set(0, 0.65 * scaleH, 0.21 * scaleH);
  torso.add(collarJewel);

  // 3. Articulated Shoulders, Arms, Gold Wristbands & Hands
  const armLen = 0.38 * scaleH;
  const makeArm = (sideX) => {
    const sh = new THREE.Group();
    sh.position.set(sideX * (isWoman ? 0.22 : 0.25) * scaleH, 0.64 * scaleH, 0);

    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.075 * scaleH, 8, 8), tunicMat);
    sh.add(sleeve);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052 * scaleH, armLen * 0.66, 5, 8),
      skinMat
    );
    upperArm.position.y = -armLen * 0.45;
    sh.add(upperArm);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058 * scaleH, 0.058 * scaleH, 0.055 * scaleH, 8),
      goldMat
    );
    cuff.position.y = -armLen * 0.72;
    sh.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062 * scaleH, 8, 8), skinMat);
    hand.position.y = -armLen * 0.9;
    sh.add(hand);

    return sh;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // 4. Sculpted Pixar-Proportion Head + Expressive Face + Hair / Headdress
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.74 * scaleH;
  torso.add(headPivot);

  const headR = (isChild ? 0.285 : 0.245) * scaleH;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * scaleH, 0.09 * scaleH, 0.12 * scaleH, 8), skinMat);
  neck.position.y = 0.04 * scaleH;
  headPivot.add(neck);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(headR, 18, 14), faceMat);
  headSphere.scale.set(0.98, 1.05, 0.96);
  headSphere.position.y = headR + 0.04 * scaleH;
  // Rotate so UV u=0.5 faces directly forward (+Z)
  headSphere.rotation.y = -Math.PI / 2;
  headPivot.add(headSphere);

  // Sculpted cute ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.058 * scaleH, 7, 7), skinMat);
    ear.position.set(side * headR * 0.94, headR + 0.02 * scaleH, 0);
    headPivot.add(ear);
  });

  // Distinctive Egyptian Fantasy Hairstyles & Headwear
  // Hair cap stops cleanly at phi = 0.33 * PI (upper forehead above eyebrows),
  // paired with a rear dome covering the back & temples so eyes are 100% visible!
  const hy = headR + 0.04 * scaleH;
  const style = profile.hairStyle || 'short_royal';
  const addRearHairDome = (mat, radiusMult = 1.07) => {
    // In Three.js SphereGeometry: z = +R * sin(phi) * sin(theta).
    // phi in [1.02*PI .. 1.98*PI] gives sin(phi) < 0 => covers the entire BACK (-Z) & temples while keeping FRONT (+Z) 100% open!
    const backShell = new THREE.Mesh(
      new THREE.SphereGeometry(headR * radiusMult, 14, 10, Math.PI * 1.02, Math.PI * 0.96, Math.PI * 0.22, Math.PI * 0.56),
      mat
    );
    backShell.position.set(0, hy + 0.01 * scaleH, -0.01 * scaleH);
    headPivot.add(backShell);
  };

  if (style === 'royal_braids' || style === 'lotus_bob') {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.06, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.33),
      hairMat
    );
    hairCap.position.set(0, hy + 0.025 * scaleH, -0.015 * scaleH);
    headPivot.add(hairCap);
    addRearHairDome(hairMat, 1.07);

    // Sculpted side locks framing face with golden bands
    [-1, 1].forEach((side) => {
      const braid = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.068 * scaleH, (style === 'royal_braids' ? 0.34 : 0.2) * scaleH, 5, 8),
        hairMat
      );
      braid.position.set(side * headR * 0.92, hy - 0.14 * scaleH, -0.04 * scaleH);
      braid.rotation.z = side * 0.12;
      headPivot.add(braid);

      const bead = new THREE.Mesh(new THREE.TorusGeometry(0.066 * scaleH, 0.02 * scaleH, 5, 10), goldMat);
      bead.rotation.x = Math.PI / 2;
      bead.position.set(side * headR * 0.92, hy - 0.24 * scaleH, -0.04 * scaleH);
      headPivot.add(bead);
    });

    // Golden Egyptian Lotus Diadem Crown sitting cleanly above the hairline
    const diadem = new THREE.Mesh(new THREE.TorusGeometry(headR * 0.91, 0.026 * scaleH, 6, 18), goldMat);
    diadem.rotation.x = Math.PI / 2;
    diadem.position.set(0, hy + headR * 0.52, -0.01 * scaleH);
    headPivot.add(diadem);

    const lotusGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052 * scaleH, 0), accentMat);
    lotusGem.position.set(0, hy + headR * 0.56, headR * 0.88);
    headPivot.add(lotusGem);
  } else if (style === 'headwrap' || style === 'headscarf') {
    const wrapMat = style === 'headscarf' ? accentMat : tunicMat;
    const wrap = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.09, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.34),
      wrapMat
    );
    wrap.position.set(0, hy + 0.025 * scaleH, -0.015 * scaleH);
    headPivot.add(wrap);
    addRearHairDome(wrapMat, 1.1);

    const band = new THREE.Mesh(new THREE.TorusGeometry(headR * 0.96, 0.036 * scaleH, 6, 16), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, hy + headR * 0.52, -0.01 * scaleH);
    headPivot.add(band);

    const drape = new THREE.Mesh(
      new THREE.CylinderGeometry(headR * 0.84, headR * 1.05, 0.34 * scaleH, 10, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      wrapMat
    );
    drape.position.set(0, hy - 0.16 * scaleH, -0.05 * scaleH);
    headPivot.add(drape);
  } else if (style === 'nemes_band') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.07, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.33),
      accentMat
    );
    cap.position.set(0, hy + 0.025 * scaleH, -0.01 * scaleH);
    headPivot.add(cap);
    addRearHairDome(accentMat, 1.08);
    const headband = new THREE.Mesh(new THREE.TorusGeometry(headR * 0.93, 0.03 * scaleH, 6, 16), goldMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.set(0, hy + headR * 0.51, -0.01 * scaleH);
    headPivot.add(headband);
  } else if (style === 'child_pigtails') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.06, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.33),
      hairMat
    );
    cap.position.set(0, hy + 0.02 * scaleH, -0.01 * scaleH);
    headPivot.add(cap);
    addRearHairDome(hairMat, 1.06);
    [-1, 1].forEach((side) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scaleH, 8, 8), hairMat);
      puff.position.set(side * headR * 1.05, hy + headR * 0.36, -0.05 * scaleH);
      headPivot.add(puff);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.065 * scaleH, 0.022 * scaleH, 5, 10), goldMat);
      tie.position.set(side * headR * 0.92, hy + headR * 0.30, -0.04 * scaleH);
      headPivot.add(tie);
    });
  } else {
    // Classic short sculpted curly hair + optional Egyptian royal child side-lock
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.06, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.34),
      hairMat
    );
    cap.position.set(0, hy + 0.02 * scaleH, -0.01 * scaleH);
    headPivot.add(cap);
    addRearHairDome(hairMat, 1.06);
    if (style === 'child_lock') {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.048 * scaleH, 0.2 * scaleH, 4, 6), hairMat);
      lock.position.set(headR * 0.96, hy - 0.08 * scaleH, -0.02 * scaleH);
      lock.rotation.z = -0.25;
      headPivot.add(lock);
      const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.045 * scaleH, 6, 6), goldMat);
      clasp.position.set(headR * 0.98, hy - 0.19 * scaleH, -0.02 * scaleH);
      headPivot.add(clasp);
    }
  }

  bodyPivot.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    root,
    bodyPivot,
    torso,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scaleH,
    profile,
  };
}

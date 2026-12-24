// EGYSMASH Arcade — Engineered Physics Level Architecture (Levels 1 → 1,000,000)
// Features:
//  - Exact approved 3D asset catalog: B1 Color Boxes, W1 Honey-Oak & W3 Maple-Bronze Crates/Beams,
//    J1 Full 4-Jar Family (classic, tall, wide, round), Wave Stone Blocks, STATIC Anchor Pillars,
//    and ALL 6 Egyptian 3D Tables (T1 Marble Lotus, T2 Temple Twin, T3 Oasis 2-Tier, T4 Wood Brass,
//    T5 Crystal Ice, T6 Pyramid 3-Tier)
//  - Zero-overlap, mathematically flush placement with exact STATIC shelf colliders
//  - Multi-HP structural durability so levels NEVER end in 2–3 lucky shots
//  - Deterministic seeded PRNG (mulberry32) scaling cleanly from Level 1 to Level 1,000,000!

import { classifyArcadePieceRole } from './ArcadePhysics.js';

export const MAX_ARCADE_LEVEL = 1000000;
export const TOTAL_ARCADE_LEVELS = 24; // Quick-jump showcase grid in Settings

export const ARCADE_UNLOCK_META = Object.freeze({
  colorBox: {
    id: 'colorBox',
    level: 4,
    nameAr: 'صندوق الألوان',
    nameEn: 'Color Box',
  },
  woodBox: {
    id: 'woodBox',
    level: 6,
    nameAr: 'الصندوق الخشبي',
    nameEn: 'Wooden Box',
  },
  jamJar: {
    id: 'jamJar',
    level: 8,
    nameAr: 'جرّة الزجاج',
    nameEn: 'Jam Jar',
  },
});

export const ARCADE_CHARACTER_CARDS = Object.freeze({
  3: {
    img: './assets/arcade/hero_builder.jpg',
    nameEn: 'BETO',
    nameAr: 'بيتو البناء',
    quoteEn: 'I build, you Smash. Teamwork!',
    quoteAr: 'أنا أبني وأنت تحطّم.. فريق واحد!',
    bgGrad: 'linear-gradient(180deg, #ff9d5c 0%, #ef6656 100%)',
  },
  6: {
    img: './assets/arcade/hero_builder.jpg',
    nameEn: 'BETO',
    nameAr: 'بيتو البناء',
    quoteEn: 'Reinforced oak & bronze! Aim smart!',
    quoteAr: 'خشب بلوط مقوّى بالبرونز! صوّب بذكاء!',
    bgGrad: 'linear-gradient(180deg, #ffaa52 0%, #e07234 100%)',
  },
  10: {
    img: './assets/arcade/hero_queen.jpg',
    nameEn: 'NEFERTITI',
    nameAr: 'نفرتيتي',
    quoteEn: 'Two crystal tiers! Break the supports!',
    quoteAr: 'طابقان من الكريستال! اسقط الدعامات أولاً!',
    bgGrad: 'linear-gradient(180deg, #32b6f0 0%, #0b6bc2 100%)',
  },
  15: {
    img: './assets/arcade/hero_queen.jpg',
    nameEn: 'NEFERTITI',
    nameAr: 'نفرتيتي',
    quoteEn: 'Time your shot past the royal shield!',
    quoteAr: 'انتظر فتح الدرع الملكي وصوّب نحو البرميل المتفجر!',
    bgGrad: 'linear-gradient(180deg, #1fb8d4 0%, #0d4fa8 100%)',
  },
  24: {
    img: './assets/arcade/hero_builder.jpg',
    nameEn: 'BETO',
    nameAr: 'بيتو البناء',
    quoteEn: 'Pharaoh Boss Fortress! Trigger the TNT chain!',
    quoteAr: 'قلعة الفرعون الكبرى! فجّر سلسلة البراميل!',
    bgGrad: 'linear-gradient(180deg, #f29a2e 0%, #b52424 100%)',
  },
});

// Deterministic PRNG for 1,000,000 reproducible levels
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EPS = 0.0015;

// ==================== EXACT GEOMETRY PIECE BUILDERS ====================
function addCan(list, x, yBot, z = 0, faceForward = false, h = 0.62) {
  list.push({
    kind: 'can',
    x,
    y: yBot + (faceForward ? 0.28 : h / 2) + EPS,
    z,
    w: 0.49,
    h: faceForward ? 0.56 : h,
    d: 0.49,
    rotX: faceForward ? Math.PI / 2 : 0,
    color: 'blue',
    mass: 0.78,
    hp: 1,
  });
}

function addConeCan(list, x, yBot, z = 0, h = 0.74) {
  list.push({
    kind: 'coneCan',
    x,
    y: yBot + h / 2 + EPS,
    z,
    w: 0.48,
    h,
    d: 0.48,
    color: 'blue',
    mass: 0.72,
    hp: 1,
  });
}

function addColorBox(list, x, yBot, z = 0, color = 'blue', size = 0.52, hp = 1) {
  list.push({
    kind: 'colorBox',
    x,
    y: yBot + size / 2 + EPS,
    z,
    w: size,
    h: size,
    d: size,
    color,
    mass: hp >= 2 ? 1.75 : 1.25,
    hp,
  });
}

function addWaveBlock(list, x, yBot, z = 0, size = 0.58, hp = 2) {
  list.push({
    kind: 'waveBlock',
    x,
    y: yBot + size / 2 + EPS,
    z,
    w: size,
    h: size,
    d: size,
    color: 'sky',
    mass: 2.35,
    hp,
  });
}

function addWoodBox(list, x, yBot, z = 0, size = 0.54, variant = 'w1', hp = null) {
  const realHp = hp ?? (variant === 'w3' ? 3 : 2);
  list.push({
    kind: 'woodBox',
    variant,
    x,
    y: yBot + size / 2 + EPS,
    z,
    w: size,
    h: size,
    d: size,
    color: 'wood',
    mass: variant === 'w3' ? 2.4 : 1.85,
    hp: realHp,
  });
}

function addWoodBeam(list, x, yBot, z = 0, lenX = 1.64, hY = 0.44, dZ = 0.52, variant = 'w1', hp = null, opts = {}) {
  const realHp = hp ?? (variant === 'w3' ? 3 : 2);
  list.push({
    kind: 'woodBeam',
    variant,
    x,
    y: yBot + hY / 2 + EPS,
    z,
    w: lenX,
    h: hY,
    d: dZ,
    color: 'wood',
    mass: opts.mass ?? Math.max(1.8, lenX * (variant === 'w3' ? 1.55 : 1.25)),
    hp: realHp,
    isSeesaw: Boolean(opts.isSeesaw),
  });
}

function addColorBeam(list, x, yBot, z = 0, lenX = 1.64, hY = 0.44, dZ = 0.52, color = 'blue', hp = 2) {
  list.push({
    kind: 'colorBeam',
    x,
    y: yBot + hY / 2 + EPS,
    z,
    w: lenX,
    h: hY,
    d: dZ,
    color,
    mass: Math.max(1.4, lenX * 1.05),
    hp,
  });
}

// Explosive Egyptian TNT Powder Keg — detonates on impact & chains nearby barrels!
function addTntBarrel(list, x, yBot, z = 0, w = 0.50, h = 0.56, blastRadius = 1.58) {
  list.push({
    kind: 'tntBarrel',
    x,
    y: yBot + h / 2 + EPS,
    z,
    w,
    h,
    d: w,
    color: 'red',
    mass: 1.4,
    hp: 1,
    blastRadius,
  });
}

// 24K Golden Pharaoh Treasure Relic — rewards +15 bonus gold & golden sparks when smashed!
function addGoldTarget(list, x, yBot, z = 0, size = 0.52, hp = 2, bonusCoins = 15) {
  list.push({
    kind: 'goldTarget',
    x,
    y: yBot + size / 2 + EPS,
    z,
    w: size,
    h: size,
    d: size,
    color: 'yellow',
    mass: 1.65,
    hp,
    bonusCoins,
  });
}

// J1 FULL 4-JAR FAMILY (vivid opaque solid candy core + clear glossy thick glass shell!)
function addJar(list, shape = 'classic', x = 0, yBot = 0, z = 0, color = 'purple', h = null, w = null) {
  const specs = {
    classic: { h: 0.58, w: 0.49, m: 1.15 },
    tall:    { h: 1.12, w: 0.42, m: 1.45 },
    wide:    { h: 0.56, w: 0.72, m: 1.50 },
    round:   { h: 0.60, w: 0.62, m: 1.25 },
  };
  const sp = specs[shape] || specs.classic;
  const fh = h ?? sp.h;
  const fw = w ?? sp.w;
  const kindMap = {
    classic: 'jamJar',
    tall: 'jarTall',
    wide: 'jarWide',
    round: 'jarRound',
  };
  list.push({
    kind: kindMap[shape] || 'jamJar',
    x,
    y: yBot + fh / 2 + EPS,
    z,
    w: fw,
    h: fh,
    d: fw,
    color,
    mass: sp.m,
    hp: 1,
    breakableGlass: true,
  });
}

// Indestructible STATIC carved dark-bronze Egyptian anchor pillar
function addAnchorPillar(list, x, yBot, z = 0, w = 0.46, h = 1.90, d = 0.62) {
  list.push({
    kind: 'anchorPillar',
    x,
    y: yBot + h / 2,
    z,
    w,
    h,
    d,
    isStatic: true,
    color: 'bronze',
  });
}

// Indestructible STATIC marble-gold seesaw fulcrum wedge (0.22m pivot pad so knocking 1 side tips the lever dramatically!)
function addFulcrum(list, x, yBot, z = 0, w = 0.68, h = 0.56, d = 0.64, topW = 0.22) {
  list.push({
    kind: 'fulcrum',
    x,
    y: yBot + h / 2,
    z,
    w,
    topW,
    h,
    d,
    isStatic: true,
    color: 'gold',
  });
}

// Engineered ball budget guaranteeing fun strategic play (never unwinnable, never trivial 2-shot wins!)
function computeBallBudget(pieces, difficulty = 'normal', levelId = 1) {
  let effectiveHp = 0;
  let count = 0;
  let tntCount = 0;
  for (const p of pieces) {
    if (p.isStatic) continue;
    count += 1;
    effectiveHp += p.hp || 1;
    if (p.kind === 'tntBarrel') tntCount += 1;
  }
  const tier = Math.min(5, Math.floor((levelId - 1) / 25) + 1);
  const avgClearsPerBall = difficulty === 'super_hard' ? 1.55 : difficulty === 'hard' ? 1.75 : 1.95;
  const optimalShots = Math.max(4, Math.ceil((effectiveHp - tntCount * 1.4) / avgClearsPerBall));
  const margin = difficulty === 'super_hard' ? 5 : difficulty === 'hard' ? 6 : 8;
  const floorByCount = Math.min(18, Math.max(10, Math.ceil(count * 0.45)));
  const raw = Math.max(floorByCount, optimalShots + margin - Math.floor(tier * 0.4));
  return Math.max(12, Math.min(36, raw));
}

function finalizeLevel(id, env, difficulty, tables, pieces, opts = {}) {
  const staticAnchors = pieces
    .filter((p) => p.isStatic)
    .map((a, idx) => ({
      ...a,
      id: a.id || `lv${id}_a${idx}`,
      role: 'obstacle',
      isTarget: false,
    }));
  let targetCount = 0;
  let hazardCount = 0;
  const dynamicPieces = pieces
    .filter((p) => !p.isStatic)
    .map((p, idx) => {
      const cls = classifyArcadePieceRole(p);
      if (cls.isTarget) targetCount += 1;
      else if (cls.role === 'hazard') hazardCount += 1;
      return {
        ...p,
        id: p.id || `lv${id}_p${idx}`,
        role: cls.role,
        isTarget: cls.isTarget,
      };
    });
  const shields = (opts.shields || []).map((s, idx) => ({
    ...s,
    id: s.id || `lv${id}_s${idx}`,
    role: 'obstacle',
    isTarget: false,
  }));
  const balls = opts.balls ?? computeBallBudget(dynamicPieces, difficulty, id);
  return {
    id,
    env,
    difficulty,
    archetype: opts.archetype || `handcrafted_${id}`,
    balls,
    targetCount,
    hazardCount,
    obstacleCount: staticAnchors.length + shields.length,
    tutorial: Boolean(opts.tutorial),
    unlockItem: opts.unlockItem || null,
    progressStep: opts.progressStep ?? (((id - 1) % 3) + 1),
    tables,
    anchors: staticAnchors,
    shields,
    pieces: dynamicPieces,
  };
}

// ==================== 16 HANDCRAFTED FLAGSHIP LEVELS ====================
// Lv 1: Onboarding Pyramid on T1 Marble & Gold Lotus Table!
function buildLevel1() {
  const pieces = [];
  const stepX = 0.54;
  const h = 0.62;
  for (let i = -2; i <= 2; i++) addCan(pieces, i * stepX, 0);
  for (let i = -2; i <= 2; i++) addCan(pieces, i * stepX, h + EPS);
  for (let i = -1; i <= 1; i++) addCan(pieces, i * stepX, (h + EPS) * 2);
  addCan(pieces, 0, (h + EPS) * 3);
  return finalizeLevel(1, 'oasis', 'normal',
    [{ x: 0, y: 0, z: 0, w: 3.3, d: 1.5, model: 't1' }],
    pieces, { tutorial: true, balls: 24, progressStep: 1 });
}

// Lv 2: 7x7 Blue Wavy Wall w/ front-facing diamond on T1 Marble Lotus
function buildLevel2() {
  const pieces = [];
  const stepX = 0.52;
  const h = 0.58;
  const isDiamond = (r, c) => Math.abs(r - 3) + Math.abs(c - 3) <= 2;
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      addCan(pieces, (c - 3) * stepX, r * (h + EPS), 0, isDiamond(r, c), h);
    }
  }
  return finalizeLevel(2, 'oasis', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.1, d: 1.5, model: 't1' }],
    pieces, { balls: 24, progressStep: 2 });
}

// Lv 3: Beto's 3-Story Blue Beams + Cans on T4 Royal Wood & Brass Table!
function buildLevel3() {
  const pieces = [];
  const bh = 0.44;
  const ch = 0.60;
  addColorBeam(pieces, -0.96, 0, 0, 1.82, bh, 0.52, 'blue', 2);
  addColorBeam(pieces, 0.96, 0, 0, 1.82, bh, 0.52, 'blue', 2);
  let y = bh + EPS;
  [-1.60, -0.54, 0.54, 1.60].forEach((x) => {
    addCan(pieces, x, y, 0, false, ch);
    addCan(pieces, x, y + ch + EPS, 0, false, ch);
  });
  y += (ch + EPS) * 2;
  addColorBeam(pieces, 0, y, 0, 3.68, bh, 0.52, 'blue', 2);
  y += bh + EPS;
  [-1.42, 0, 1.42].forEach((x) => {
    addCan(pieces, x, y, 0, false, ch);
    addCan(pieces, x, y + ch + EPS, 0, false, ch);
  });
  addColorBeam(pieces, 0, y + (ch + EPS) * 2, 0, 3.24, bh, 0.52, 'blue', 2);
  return finalizeLevel(3, 'oasis', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.15, d: 1.52, model: 't4' }],
    pieces, { balls: 24, progressStep: 3 });
}

// Lv 4: Color Box (B1) Unlock — 6x6 Rainbow Crown Mosaic on T1 over Lagoon!
function buildLevel4() {
  const pieces = [];
  const cols = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
  const s = 0.52;
  const stepX = 0.54;
  cols.forEach((col, r) => {
    for (let c = 0; c < 6; c++) {
      addColorBox(pieces, (c - 2.5) * stepX, r * (s + EPS), 0, col, s, r <= 1 ? 2 : 1);
    }
  });
  return finalizeLevel(4, 'lagoon', 'normal',
    [{ x: 0, y: 0, z: 0, w: 3.8, d: 1.52, model: 't1' }],
    pieces, { unlockItem: 'colorBox', balls: 26, progressStep: 1 });
}

// Lv 5 (HARD — EXACT OWNER-APPROVED L5!): Alexandria Beach Stepped Twin-Deck Rainbow Wall!
function buildLevel5() {
  const pieces = [];
  const s = 0.43;
  const stepX = 0.445;
  // Lower deck (y = 0.0): 2 rows of 7 rainbow B1 crown cubes
  const lowerRows = [
    ['green', 'red', 'orange', 'purple', 'yellow', 'blue', 'purple'],
    ['orange', 'red', 'yellow', 'blue', 'green', 'red', 'orange'],
  ];
  lowerRows.forEach((row, r) => {
    row.forEach((col, c) => addColorBox(pieces, (c - 3) * stepX, r * (s + EPS), 0, col, s, r === 0 ? 2 : 1));
  });
  // Flanking side W1 honey-oak crates + round J1 jars sitting cleanly outside upper shelf!
  addWoodBox(pieces, -1.94, 0, 0, 0.48, 'w1', 2);
  addJar(pieces, 'round', -1.94, 0.48 + EPS, 0, 'sky', 0.54, 0.54);
  addWoodBox(pieces, 1.94, 0, 0, 0.48, 'w1', 2);
  addJar(pieces, 'round', 1.94, 0.48 + EPS, 0, 'pink', 0.54, 0.54);

  // Upper fixed marble & emerald shelf (y = +1.08, slab bottom 0.94 clears Row 2 top 0.86!)
  const upY = 1.08;
  const upperRows = [
    ['purple', 'red', 'blue', 'green', 'yellow', 'purple', 'red'],
    ['orange', 'yellow', 'green', 'red', 'blue', 'yellow', 'orange'],
  ];
  upperRows.forEach((row, r) => {
    row.forEach((col, c) => addColorBox(pieces, (c - 3) * stepX, upY + r * (s + EPS), 0, col, s, 1));
  });
  ['red', 'orange', 'yellow', 'blue', 'purple'].forEach((col, c) => {
    addColorBox(pieces, (c - 2) * stepX, upY + 2 * (s + EPS), 0, col, s, 1);
  });

  // Clean T2 twin-pillar stage (no conflicting baked-in upper shelf!) sized to fit 412px phone nicely!
  return finalizeLevel(5, 'beach', 'hard',
    [{
      x: 0, y: 0, z: 0, w: 4.54, d: 1.56, model: 't2',
      shelves: [{ x: 0, y: upY, w: 3.16, d: 1.12, theme: 'sand_em' }],
    }],
    pieces, { balls: 28, progressStep: 2 });
}

// Lv 6: Wooden Box (W1 & W3) Unlock — Reinforced Oak/Maple Diagonal Citadel on T4!
function buildLevel6() {
  const pieces = [];
  const s = 0.52;
  const bh = 0.44;
  // Base reinforced W1 & W3 crates
  addWoodBox(pieces, -1.35, 0, 0, s, 'w3', 3);
  addWoodBox(pieces, -0.45, 0, 0, s, 'w1', 2);
  addWoodBox(pieces, 0.45, 0, 0, s, 'w1', 2);
  addWoodBox(pieces, 1.35, 0, 0, s, 'w3', 3);
  // Long oak beams
  addWoodBeam(pieces, -0.92, s + EPS, 0, 1.66, bh, 0.52, 'w1', 2);
  addWoodBeam(pieces, 0.92, s + EPS, 0, 1.66, bh, 0.52, 'w1', 2);
  const y2 = s + bh + EPS * 2;
  // Diagonal color boxes + W3 dovetail crates
  [-1.32, -0.66, 0, 0.66, 1.32].forEach((x, i) => {
    if (i === 1 || i === 3) addWoodBox(pieces, x, y2, 0, s, 'w3', 3);
    else addColorBox(pieces, x, y2, 0, ['green', 'blue', 'green'][i / 2], s, 2);
  });
  const y3 = y2 + s + EPS;
  addWoodBeam(pieces, 0, y3, 0, 2.24, bh, 0.52, 'w3', 3);
  const y4 = y3 + bh + EPS;
  [-0.56, 0, 0.56].forEach((x, i) => addColorBox(pieces, x, y4, 0, ['blue', 'yellow', 'green'][i], s, 1));
  return finalizeLevel(6, 'lagoon', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.1, d: 1.55, model: 't4' }],
    pieces, { unlockItem: 'woodBox', balls: 26, progressStep: 3 });
}

// Lv 7 (EXACT OWNER-APPROVED L4!): Nile Waterfall Fortress w/ STATIC Anchor Pillars + W1/W3 + Wide/Tall J1 Jars!
function buildLevel7() {
  const pieces = [];
  // Two indestructible STATIC carved dark-bronze anchor pillars locking the whole bay!
  addAnchorPillar(pieces, -1.56, 0, 0, 0.44, 1.88, 0.62);
  addAnchorPillar(pieces, 1.56, 0, 0, 0.44, 1.88, 0.62);

  // Row 0: 4 solid reinforced W1 honey-oak crates packed tightly between pillars!
  const cw = 0.62;
  const ch = 0.62;
  for (let i = 0; i < 4; i++) {
    addWoodBox(pieces, -0.96 + i * 0.64, 0, 0, cw, i === 0 || i === 3 ? 'w3' : 'w1', i === 0 || i === 3 ? 3 : 2);
  }
  // Row 1 & 2: Two thick horizontal W1/W3 oak beams spanning the entire vault!
  addWoodBeam(pieces, 0, ch + EPS, 0, 2.58, 0.36, 0.54, 'w1', 2);
  addWoodBeam(pieces, 0, ch + 0.36 + EPS * 2, 0, 2.58, 0.36, 0.54, 'w3', 3);

  // Row 3: 5 wide honey-gold/emerald J1 barrel jars standing across the top beam!
  const yJar = ch + 0.72 + EPS * 3;
  const wideCols = ['yellow', 'yellow', 'yellow', 'yellow', 'yellow'];
  wideCols.forEach((col, i) => {
    addJar(pieces, 'wide', -1.04 + i * 0.52, yJar, 0, col, 0.56, 0.49);
  });

  // Row 4: 3 tall jewel-gloss J1 pillar jars (blue, purple, pink) crowning the center!
  const yTop = yJar + 0.56 + EPS;
  addJar(pieces, 'tall', -0.52, yTop, 0, 'blue', 1.12, 0.44);
  addJar(pieces, 'tall', 0.0, yTop, 0, 'purple', 1.12, 0.44);
  addJar(pieces, 'tall', 0.52, yTop, 0, 'pink', 1.12, 0.44);

  return finalizeLevel(7, 'waterfall', 'hard',
    [{ x: 0, y: 0, z: 0, w: 3.95, d: 1.56, model: 't4' }],
    pieces, { balls: 26, progressStep: 1 });
}

// Lv 8: Jam Jar (J1) Unlock — Full 4-Shape Showcase (classic, tall, wide, round) on T2 Temple Twin!
function buildLevel8() {
  const pieces = [];
  // Row 0: Mix of wide & classic jars (vivid solid candy colors!)
  addJar(pieces, 'wide', -1.42, 0, 0, 'yellow', 0.58, 0.74);
  addJar(pieces, 'classic', -0.72, 0, 0, 'purple', 0.58, 0.52);
  addJar(pieces, 'round', 0.0, 0, 0, 'sky', 0.58, 0.62);
  addJar(pieces, 'classic', 0.72, 0, 0, 'purple', 0.58, 0.52);
  addJar(pieces, 'wide', 1.42, 0, 0, 'yellow', 0.58, 0.74);

  // Thin sturdy W1 plank bridging center
  const y1 = 0.58 + EPS;
  addWoodBeam(pieces, 0, y1, 0, 3.12, 0.28, 0.52, 'w1', 2);

  // Row 1: Alternating tall pillars + plump round globes
  const y2 = y1 + 0.28 + EPS;
  addJar(pieces, 'tall', -1.24, y2, 0, 'pink', 1.06, 0.44);
  addJar(pieces, 'round', -0.62, y2, 0, 'red', 0.58, 0.60);
  addJar(pieces, 'classic', -0.62, y2 + 0.58 + EPS, 0, 'yellow', 0.48, 0.46);
  addJar(pieces, 'tall', 0.0, y2, 0, 'purple', 1.06, 0.44);
  addJar(pieces, 'round', 0.62, y2, 0, 'green', 0.58, 0.60);
  addJar(pieces, 'classic', 0.62, y2 + 0.58 + EPS, 0, 'sky', 0.48, 0.46);
  addJar(pieces, 'tall', 1.24, y2, 0, 'pink', 1.06, 0.44);

  return finalizeLevel(8, 'oasis', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.15, d: 1.56, model: 't2' }],
    pieces, { unlockItem: 'jamJar', balls: 24, progressStep: 2 });
}

// Lv 9: 7-Row J1 Candy Glass Pyramid on T2 Twin-Pillar Temple!
function buildLevel9() {
  const pieces = [];
  const jh = 0.54;
  const stepX = 0.55;
  const rows = [
    ['P', 'B', 'Y', 'R', 'Y', 'B', 'P'],
    ['P', 'B', 'Y', 'Y', 'B', 'P'],
    ['P', 'B', 'Y', 'B', 'P'],
    ['P', 'B', 'B', 'P'],
    ['P', 'B', 'P'],
    ['P', 'P'],
    ['P'],
  ];
  const cmap = { P: 'purple', B: 'sky', Y: 'yellow', R: 'pink' };
  const smap = { P: 'classic', B: 'round', Y: 'wide', R: 'round' };
  rows.forEach((row, r) => {
    const startX = -((row.length - 1) * stepX) / 2;
    row.forEach((ch, i) => {
      addJar(pieces, r === 0 && i % 2 === 0 ? 'classic' : smap[ch], startX + i * stepX, r * (jh + EPS), 0, cmap[ch], jh, 0.51);
    });
  });
  return finalizeLevel(9, 'oasis', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.25, d: 1.55, model: 't2' }],
    pieces, { balls: 24, progressStep: 3 });
}

// Lv 10 (SUPER HARD — EXACT OWNER-APPROVED L3!): Sinai Alpine Two-Tier Crystal Arch!
function buildLevel10() {
  const pieces = [];
  // Lower crystal deck (y = 0): flanking tall pink jars + two carved blue wave stone blocks
  addJar(pieces, 'tall', -1.52, 0, 0, 'pink', 1.18, 0.50);
  addJar(pieces, 'tall', 1.52, 0, 0, 'pink', 1.18, 0.50);
  addWaveBlock(pieces, -0.78, 0, 0, 0.64, 2);
  addWaveBlock(pieces, 0.78, 0, 0, 0.64, 2);

  // Two STATIC turquoise crystal arch legs holding the upper fixed crystal shelf!
  addAnchorPillar(pieces, -0.78, 0.64, 0, 0.36, 0.68, 0.56);
  addAnchorPillar(pieces, 0.78, 0.64, 0, 0.36, 0.68, 0.56);

  // Upper fixed crystal shelf (y = 1.32): 3 B1 crown blocks (blue, sky, green) + 2 round ruby globe bottles!
  const upY = 1.32;
  addColorBox(pieces, -0.60, upY, 0, 'blue', 0.56, 2);
  addColorBox(pieces, 0.0, upY, 0, 'sky', 0.56, 2);
  addColorBox(pieces, 0.60, upY, 0, 'green', 0.56, 2);
  addJar(pieces, 'round', -0.34, upY + 0.56 + EPS, 0, 'pink', 0.62, 0.60);
  addJar(pieces, 'round', 0.34, upY + 0.56 + EPS, 0, 'red', 0.62, 0.60);

  return finalizeLevel(10, 'alpine', 'super_hard',
    [{
      x: 0, y: 0, z: 0, w: 4.15, d: 1.56, model: 't5',
      shelves: [{ x: 0, y: upY, w: 2.08, d: 1.18, theme: 'crystal' }],
    }],
    pieces, { balls: 20, progressStep: 1 });
}

// Lv 11: TWIN FLOATING ISLANDS & TIMBER SKYBRIDGE (open turquoise water chasm + center TNT!)
function buildLevel11() {
  const pieces = [];
  // Two separate floating islands at x = -1.42 and x = +1.42 (gap from -0.64 to +0.64!)
  const tables = [
    { x: -1.42, y: 0, z: 0, w: 1.56, d: 1.48, model: 'island' },
    { x: 1.42, y: 0, z: 0, w: 1.56, d: 1.48, model: 'island' },
  ];
  // Outer island towers (cleanly outside bridge ends x = ±0.98)
  [-1.62, 1.62].forEach((sx, si) => {
    addWoodBox(pieces, sx, 0, 0, 0.52, 'w1', 2);
    addJar(pieces, 'wide', sx, 0.52 + EPS, 0, si === 0 ? 'yellow' : 'orange', 0.52, 0.64);
    addJar(pieces, 'tall', sx, 1.04 + EPS * 2, 0, si === 0 ? 'sky' : 'pink', 1.02, 0.42);
  });
  // Fragile breakable timber bridge spanning the open water chasm!
  addWoodBeam(pieces, 0, 0, 0, 1.98, 0.28, 0.52, 'w1', 2);
  const yB = 0.28 + EPS;
  addJar(pieces, 'classic', -0.64, yB, 0, 'purple', 0.56, 0.46);
  addTntBarrel(pieces, 0, yB, 0, 0.50, 0.56, 1.36);
  addJar(pieces, 'classic', 0.64, yB, 0, 'green', 0.56, 0.46);
  addGoldTarget(pieces, 0, yB + 0.56 + EPS, 0, 0.50, 2, 15);

  return finalizeLevel(11, 'lagoon', 'normal', tables, pieces, {
    archetype: 'twin_islands',
    balls: 20,
    progressStep: 2,
  });
}

// Lv 12: SEESAW BALANCE LEVER! Hit either side to tip the giant plank onto the TNT keg below!
function buildLevel12() {
  const pieces = [];
  // Central static marble-emerald-gold fulcrum wedge (top at y = 0.56, 0.22m pivot pad!)
  addFulcrum(pieces, 0, 0, 0, 0.68, 0.56, 0.64, 0.22);
  // Tucked cleanly underneath the right & left arms (h = 0.48 < 0.56 = 8cm clearance!)
  addTntBarrel(pieces, -1.22, 0, 0, 0.46, 0.48, 1.34);
  addTntBarrel(pieces, 1.22, 0, 0, 0.46, 0.48, 1.34);

  // Perfectly balanced 3.16m dynamic oak seesaw plank resting on the fulcrum
  const yBeam = 0.56 + EPS;
  addWoodBeam(pieces, 0, yBeam, 0, 3.16, 0.24, 0.54, 'w3', 3, { isSeesaw: true, mass: 3.4 });
  const y2 = yBeam + 0.24 + EPS;

  // Symmetric twin towers on left & right arms (zero net torque at rest!)
  [-1.24, 1.24].forEach((sx, si) => {
    addWoodBox(pieces, sx, y2, 0, 0.48, 'w1', 2);
    addJar(pieces, 'tall', sx, y2 + 0.48 + EPS, 0, si === 0 ? 'pink' : 'purple', 0.98, 0.42);
  });
  addColorBox(pieces, -0.62, y2, 0, 'blue', 0.46, 1);
  addGoldTarget(pieces, 0, y2, 0, 0.48, 2, 15);
  addColorBox(pieces, 0.62, y2, 0, 'green', 0.46, 1);
  addJar(pieces, 'round', 0, y2 + 0.48 + EPS, 0, 'yellow', 0.52, 0.52);

  return finalizeLevel(12, 'beach', 'hard',
    [{ x: 0, y: 0, z: 0, w: 4.25, d: 1.56, model: 't4' }],
    pieces, { archetype: 'seesaw_lever', balls: 20, progressStep: 3 });
}

// Lv 13: Sinai Alpine Crystal Glass Cathedral (flat ice table + Golden Relic spire!)
function buildLevel13() {
  const pieces = [];
  const stepX = 0.56;
  for (let c = 0; c < 7; c++) {
    const x = (c - 3) * stepX;
    if (c % 2 === 0) addJar(pieces, 'tall', x, 0, 0, 'pink', 1.12, 0.46);
    else {
      addJar(pieces, 'classic', x, 0, 0, 'purple', 0.54, 0.48);
      addCan(pieces, x, 0.54 + EPS, 0, false, 0.578);
    }
  }
  const y1 = 1.12 + EPS * 2;
  addWoodBeam(pieces, 0, y1, 0, 3.74, 0.30, 0.52, 'w1', 2);
  const y2 = y1 + 0.30 + EPS;
  for (let c = 0; c < 5; c++) {
    const x = (c - 2) * 0.62;
    if (c === 2) addGoldTarget(pieces, x, y2, 0, 0.54, 2, 15);
    else if (c % 2 === 1) addJar(pieces, 'round', x, y2, 0, 'sky', 0.58, 0.56);
    else addColorBox(pieces, x, y2, 0, 'blue', 0.54, 2);
  }
  return finalizeLevel(13, 'alpine', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.2, d: 1.54, model: 't5' }],
    pieces, { archetype: 'alpine_cathedral', balls: 22, progressStep: 1 });
}

// Lv 14: MOVING LAGOON RAFT ISLAND! Gliding wooden pontoon raft carrying TNT + Gold Relic!
function buildLevel14() {
  const pieces = [];
  const y0 = 0.06;
  const tables = [{
    x: 0, y: y0, z: 0, w: 2.74, d: 1.48, model: 'raft',
    move: { axis: 'x', amp: 0.78, speed: 1.12, phase: 0 },
  }];
  // Widened balanced tower with reinforced outer maple crates so center TNT NEVER wipes the whole raft in 1 shot!
  addWoodBox(pieces, -0.88, y0, 0, 0.54, 'w3', 3);
  addTntBarrel(pieces, 0, y0, 0, 0.48, 0.54, 1.12);
  addWoodBox(pieces, 0.88, y0, 0, 0.54, 'w3', 3);
  const y1 = y0 + 0.54 + EPS;
  addWoodBeam(pieces, 0, y1, 0, 2.38, 0.28, 0.50, 'w1', 2);
  const y2 = y1 + 0.28 + EPS;
  addJar(pieces, 'tall', -0.84, y2, 0, 'sky', 1.02, 0.42);
  addGoldTarget(pieces, 0, y2, 0, 0.52, 2, 15);
  addJar(pieces, 'tall', 0.84, y2, 0, 'pink', 1.02, 0.42);
  addJar(pieces, 'round', 0, y2 + 0.52 + EPS, 0, 'yellow', 0.52, 0.52);

  return finalizeLevel(14, 'lagoon', 'hard', tables, pieces, {
    archetype: 'moving_raft',
    balls: 20,
    progressStep: 2,
  });
}

// Lv 15 (HARD): PATROLLING SHIELD TREASURE VAULT! Separated TNT wings require timing two shield openings!
function buildLevel15() {
  const pieces = [];
  addAnchorPillar(pieces, -1.78, 0, 0, 0.40, 2.15, 0.60);
  addAnchorPillar(pieces, 1.78, 0, 0, 0.40, 2.15, 0.60);

  // Lower bay: 2 separated TNT wings flanking a sturdy wave-stone wall + Golden Relic (2.32m separation!)
  addTntBarrel(pieces, -1.16, 0, 0, 0.48, 0.56, 1.24);
  addWaveBlock(pieces, -0.58, 0, 0, 0.54, 2);
  addGoldTarget(pieces, 0, 0, 0, 0.54, 2, 15);
  addWaveBlock(pieces, 0.58, 0, 0, 0.54, 2);
  addTntBarrel(pieces, 1.16, 0, 0, 0.48, 0.56, 1.24);

  const y1 = 0.56 + EPS;
  addWoodBeam(pieces, 0, y1, 0, 2.94, 0.30, 0.52, 'w3', 3);
  const y2 = y1 + 0.30 + EPS;
  [-1.08, -0.36, 0.36, 1.08].forEach((x, i) => {
    addJar(pieces, i % 2 === 0 ? 'tall' : 'round', x, y2, 0, ['purple', 'yellow', 'pink', 'sky'][i], i % 2 === 0 ? 1.02 : 0.56, i % 2 === 0 ? 0.42 : 0.54);
  });

  const shields = [
    { x: 0, y: 0.96, z: 0.80, w: 1.12, h: 0.88, d: 0.16, axis: 'x', amp: 1.18, speed: 1.48, phase: 0 },
  ];

  return finalizeLevel(15, 'waterfall', 'hard',
    [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.56, model: 't2' }],
    pieces, { archetype: 'shield_vault', shields, balls: 22, progressStep: 3 });
}

// Lv 16 (SUPER HARD): 3-ISLAND STAGGERED ARCHIPELAGO OVER KARNAK FALLS! (ZERO stacked table-on-table!)
function buildLevel16() {
  const pieces = [];
  const tables = [
    { x: -1.62, y: -0.06, z: 0, w: 1.24, d: 1.42, model: 'island' },
    { x: 0, y: 0.56, z: 0, w: 1.48, d: 1.46, model: 'island', theme: 'crystal' },
    { x: 1.62, y: 0.16, z: 0, w: 1.24, d: 1.42, model: 'island' },
  ];

  // Left low marble island
  const yL = -0.06;
  addWoodBox(pieces, -1.62, yL, 0, 0.54, 'w3', 3);
  addColorBox(pieces, -1.62, yL + 0.54 + EPS, 0, 'blue', 0.50, 2);
  addJar(pieces, 'tall', -1.62, yL + 1.04 + EPS * 2, 0, 'pink', 1.06, 0.44);

  // Center high crystal crown island w/ calibrated TNT (1.20m) + Golden Relic!
  const yC = 0.56;
  addTntBarrel(pieces, -0.34, yC, 0, 0.48, 0.54, 1.20);
  addGoldTarget(pieces, 0.34, yC, 0, 0.52, 2, 15);
  addWoodBeam(pieces, 0, yC + 0.54 + EPS, 0, 1.28, 0.26, 0.50, 'w1', 2);
  addJar(pieces, 'round', -0.30, yC + 0.80 + EPS * 2, 0, 'yellow', 0.54, 0.52);
  addJar(pieces, 'round', 0.30, yC + 0.80 + EPS * 2, 0, 'purple', 0.54, 0.52);

  // Right mid island
  const yR = 0.16;
  addWaveBlock(pieces, 1.62, yR, 0, 0.54, 2);
  addColorBox(pieces, 1.62, yR + 0.54 + EPS, 0, 'green', 0.50, 2);
  addJar(pieces, 'tall', 1.62, yR + 1.04 + EPS * 2, 0, 'sky', 1.06, 0.44);

  const shields = [
    { x: 0, y: 1.15, z: 0.82, w: 0.96, h: 0.72, d: 0.15, axis: 'x', amp: 1.38, speed: 1.35, phase: 0.8 },
  ];

  return finalizeLevel(16, 'waterfall', 'super_hard', tables, pieces, {
    archetype: 'three_islands',
    shields,
    balls: 22,
    progressStep: 1,
  });
}

// Lv 17: TNT CHAIN-REACTION DOMINO ALLEY + FLANKING WATCHTOWERS! Thrilling chain clears center, watchtowers stay!
function buildLevel17() {
  const pieces = [];
  // 3 spaced TNT barrels (1.14m spacing < 1.25m chain radius so domino cascade still rips!)
  addTntBarrel(pieces, -1.14, 0, 0, 0.48, 0.56, 1.16);
  addColorBox(pieces, -0.57, 0, 0, 'orange', 0.50, 2);
  addTntBarrel(pieces, 0, 0, 0, 0.48, 0.56, 1.16);
  addColorBox(pieces, 0.57, 0, 0, 'blue', 0.50, 2);
  addTntBarrel(pieces, 1.14, 0, 0, 0.48, 0.56, 1.16);

  const y1 = 0.56 + EPS;
  [-1.14, 0, 1.14].forEach((x, i) => {
    addJar(pieces, 'tall', x, y1, 0, ['red', 'purple', 'green'][i], 1.00, 0.42);
  });
  [-0.57, 0.57].forEach((x, i) => {
    addGoldTarget(pieces, x, 0.50 + EPS, 0, 0.48, 2, 15);
    addJar(pieces, 'round', x, 0.98 + EPS * 2, 0, i === 0 ? 'yellow' : 'pink', 0.52, 0.50);
  });

  // Flanking watchtowers outside center blast radius so clearing Lv 17 rewards smart multi-shot play!
  [-1.78, 1.78].forEach((wx, wi) => {
    addWaveBlock(pieces, wx, 0, 0, 0.54, 2);
    addWoodBox(pieces, wx, 0.54 + EPS, 0, 0.50, 'w3', 3);
    addJar(pieces, 'tall', wx, 1.04 + EPS * 2, 0, wi === 0 ? 'sky' : 'orange', 0.98, 0.42);
  });

  return finalizeLevel(17, 'oasis', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.40, d: 1.54, model: 't1' }],
    pieces, { archetype: 'tnt_domino', balls: 20, progressStep: 2 });
}

// Lv 18: BEACH FERRY CROSSING! Two coastal islands flanking a vertically bobbing pontoon ferry!
function buildLevel18() {
  const pieces = [];
  const tables = [
    { x: -1.62, y: 0, z: 0, w: 1.26, d: 1.44, model: 'island' },
    { x: 0, y: 0.25, z: 0, w: 1.46, d: 1.42, model: 'raft', move: { axis: 'y', amp: 0.36, speed: 1.40, phase: 0 } },
    { x: 1.62, y: 0, z: 0, w: 1.26, d: 1.44, model: 'island' },
  ];
  // Flanking island towers
  [-1.62, 1.62].forEach((sx, si) => {
    addWoodBox(pieces, sx, 0, 0, 0.54, 'w1', 2);
    addJar(pieces, 'wide', sx, 0.54 + EPS, 0, si === 0 ? 'yellow' : 'orange', 0.52, 0.64);
    addColorBox(pieces, sx, 1.06 + EPS * 2, 0, si === 0 ? 'red' : 'purple', 0.48, 2);
    addJar(pieces, 'classic', sx, 1.54 + EPS * 3, 0, si === 0 ? 'sky' : 'pink', 0.54, 0.46);
  });
  // Bobbing center ferry carrying calibrated TNT (1.16m) + Golden Relic!
  const yF = 0.25;
  addTntBarrel(pieces, -0.34, yF, 0, 0.48, 0.54, 1.16);
  addGoldTarget(pieces, 0.34, yF, 0, 0.50, 2, 15);
  addJar(pieces, 'round', 0, yF + 0.54 + EPS, 0, 'green', 0.54, 0.54);

  return finalizeLevel(18, 'beach', 'hard', tables, pieces, {
    archetype: 'ferry_crossing',
    balls: 20,
    progressStep: 3,
  });
}

// Lv 19: SUSPENDED CRYSTAL SKYBRIDGE! Wide open chasm underneath a reinforced double-tier bridge!
function buildLevel19() {
  const pieces = [];
  // Two static anchor piers supporting a high suspended skybridge (yTop = 1.12)
  addAnchorPillar(pieces, -1.48, 0, 0, 0.44, 1.12, 0.60);
  addAnchorPillar(pieces, 1.48, 0, 0, 0.44, 1.12, 0.60);

  // Under-bridge targets sitting in the open archway (plenty of clearance under y = 1.12!)
  addJar(pieces, 'round', -0.68, 0, 0, 'sky', 0.56, 0.54);
  addTntBarrel(pieces, 0, 0, 0, 0.52, 0.56, 1.26);
  addJar(pieces, 'round', 0.68, 0, 0, 'pink', 0.56, 0.54);

  // Suspended timber skybridge resting squarely on the two static piers!
  const yBr = 1.12 + EPS;
  addWoodBeam(pieces, 0, yBr, 0, 3.38, 0.28, 0.54, 'w3', 3);
  const y2 = yBr + 0.28 + EPS;
  [-1.08, -0.54, 0, 0.54, 1.08].forEach((x, i) => {
    if (i === 2) addGoldTarget(pieces, x, y2, 0, 0.50, 2, 15);
    else addColorBox(pieces, x, y2, 0, ['blue', 'purple', 'yellow', 'green'][i > 2 ? i - 1 : i], 0.48, 2);
  });
  const y3 = y2 + 0.50 + EPS;
  [-0.54, 0.54].forEach((x, i) => addJar(pieces, 'tall', x, y3, 0, i === 0 ? 'red' : 'sky', 0.96, 0.42));

  return finalizeLevel(19, 'alpine', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.25, d: 1.56, model: 't5' }],
    pieces, { archetype: 'skybridge', balls: 22, progressStep: 1 });
}

// Lv 20 (SUPER HARD): ASYMMETRIC 5-STEP STAIRCASE CITADEL! Dramatic rising skyline on 1 sleek flat deck!
function buildLevel20() {
  const pieces = [];
  const s = 0.50;
  const stepX = 0.62;
  const cols = ['sky', 'green', 'yellow', 'orange', 'purple'];
  // 5 columns rising 1 -> 2 -> 3 -> 4 -> 5 stories tall!
  for (let c = 0; c < 5; c++) {
    const x = (c - 2) * stepX;
    const rows = c + 1;
    for (let r = 0; r < rows; r++) {
      const yBot = r * (s + EPS);
      if (c === 3 && r === 0) addTntBarrel(pieces, x, yBot, 0, 0.48, s, 1.18);
      else if (c === 4 && r === 4) addGoldTarget(pieces, x, yBot, 0, s, 2, 20);
      else if (r === 0 && c >= 2) addWoodBox(pieces, x, yBot, 0, s, 'w3', 3);
      else if (r === rows - 1) addJar(pieces, c % 2 === 0 ? 'round' : 'classic', x, yBot, 0, cols[c], s, 0.48);
      else addColorBox(pieces, x, yBot, 0, cols[(c + r) % cols.length], s, r <= 1 ? 2 : 1);
    }
  }
  const shields = [
    { x: 0.4, y: 1.25, z: 0.78, w: 0.98, h: 0.84, d: 0.16, axis: 'y', amp: 0.65, speed: 1.6, phase: 0 },
  ];
  return finalizeLevel(20, 'oasis', 'super_hard',
    [{ x: 0, y: 0, z: 0, w: 4.15, d: 1.54, model: 't1' }],
    pieces, { archetype: 'staircase', shields, balls: 22, progressStep: 2 });
}

// Lv 21: HOURGLASS / NARROW-WAIST TOWER! Snipe the slim central waist to collapse the huge crown!
function buildLevel21() {
  const pieces = [];
  // Wide sturdy base (4 crates)
  [-1.02, -0.34, 0.34, 1.02].forEach((x, i) => addWoodBox(pieces, x, 0, 0, 0.52, i === 0 || i === 3 ? 'w3' : 'w1', 2));
  addWoodBeam(pieces, 0, 0.52 + EPS, 0, 2.68, 0.26, 0.52, 'w1', 2);

  // Narrow fragile waist (calibrated 1.18m TNT + glass jar holding upper gallery)
  const yW = 0.78 + EPS * 2;
  addTntBarrel(pieces, -0.34, yW, 0, 0.48, 0.58, 1.18);
  addJar(pieces, 'classic', 0.34, yW, 0, 'pink', 0.58, 0.48);

  // Huge expanded upper gallery balanced over the narrow waist!
  const yUp = yW + 0.58 + EPS;
  addWoodBeam(pieces, 0, yUp, 0, 2.94, 0.26, 0.52, 'w3', 3);
  const yCrown = yUp + 0.26 + EPS;
  [-1.12, -0.56, 0, 0.56, 1.12].forEach((x, i) => {
    if (i === 2) addGoldTarget(pieces, x, yCrown, 0, 0.52, 2, 15);
    else addJar(pieces, i % 2 === 0 ? 'wide' : 'round', x, yCrown, 0, ['yellow', 'sky', 'purple', 'green'][i > 2 ? i - 1 : i], 0.54, 0.50);
  });
  addJar(pieces, 'tall', -0.56, yCrown + 0.54 + EPS, 0, 'red', 0.94, 0.40);
  addJar(pieces, 'tall', 0.56, yCrown + 0.54 + EPS, 0, 'blue', 0.94, 0.40);

  return finalizeLevel(21, 'lagoon', 'hard',
    [{ x: 0, y: 0, z: 0, w: 4.10, d: 1.54, model: 't4' }],
    pieces, { archetype: 'hourglass', balls: 18, progressStep: 3 });
}

// Lv 22: TWIN COLONNADE TEMPLE w/ COURTYARD SEESAW!
function buildLevel22() {
  const pieces = [];
  // Two tall classical flanking stone-and-jar temple pillars
  [-1.68, 1.68].forEach((sx, si) => {
    addWaveBlock(pieces, sx, 0, 0, 0.56, 2);
    addJar(pieces, 'tall', sx, 0.56 + EPS, 0, si === 0 ? 'blue' : 'purple', 1.06, 0.44);
    addColorBox(pieces, sx, 1.62 + EPS * 2, 0, si === 0 ? 'yellow' : 'orange', 0.50, 2);
    addJar(pieces, 'round', sx, 2.12 + EPS * 3, 0, si === 0 ? 'pink' : 'sky', 0.54, 0.52);
  });
  // Central courtyard seesaw lever flanked by calibrated TNT (1.22m)!
  addFulcrum(pieces, 0, 0, 0, 0.62, 0.52, 0.60, 0.22);
  const yB = 0.52 + EPS;
  addWoodBeam(pieces, 0, yB, 0, 2.16, 0.24, 0.52, 'w1', 2, { isSeesaw: true, mass: 2.6 });
  const y2 = yB + 0.24 + EPS;
  addTntBarrel(pieces, -0.76, y2, 0, 0.48, 0.54, 1.22);
  addGoldTarget(pieces, 0, y2, 0, 0.50, 2, 15);
  addTntBarrel(pieces, 0.76, y2, 0, 0.48, 0.54, 1.22);

  return finalizeLevel(22, 'waterfall', 'hard',
    [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.56, model: 't2' }],
    pieces, { archetype: 'twin_colonnade', balls: 20, progressStep: 1 });
}

// Lv 23: DUAL COUNTER-MOVING FLOATING ICE ISLANDS! Left rises as Right descends!
function buildLevel23() {
  const pieces = [];
  const tables = [
    { x: -1.32, y: 0.28, z: 0, w: 1.56, d: 1.44, model: 'island', theme: 'crystal', move: { axis: 'y', amp: 0.42, speed: 1.32, phase: 0 } },
    { x: 1.32, y: 0.28, z: 0, w: 1.56, d: 1.44, model: 'island', theme: 'crystal', move: { axis: 'y', amp: 0.42, speed: 1.32, phase: Math.PI } },
  ];
  [-1.32, 1.32].forEach((cx, ci) => {
    const y0 = 0.28;
    addWoodBox(pieces, cx - 0.34, y0, 0, 0.50, 'w1', 2);
    addTntBarrel(pieces, cx + 0.34, y0, 0, 0.48, 0.50, 1.16);
    const y1 = y0 + 0.50 + EPS;
    addWoodBeam(pieces, cx, y1, 0, 1.32, 0.24, 0.50, 'w1', 2);
    const y2 = y1 + 0.24 + EPS;
    addJar(pieces, 'tall', cx - 0.32, y2, 0, ci === 0 ? 'pink' : 'sky', 0.98, 0.42);
    addGoldTarget(pieces, cx + 0.32, y2, 0, 0.50, 2, 15);
    addJar(pieces, 'round', cx + 0.32, y2 + 0.50 + EPS, 0, ci === 0 ? 'yellow' : 'purple', 0.48, 0.48);
  });

  return finalizeLevel(23, 'alpine', 'hard', tables, pieces, {
    archetype: 'counter_islands',
    balls: 22,
    progressStep: 2,
  });
}

// Lv 24 (SUPER HARD BOSS): PHARAOH GRAND FORTRESS! Dual shields + separated TNT cores + 2 Golden Relics!
function buildLevel24() {
  const pieces = [];
  addAnchorPillar(pieces, -1.80, 0, 0, 0.38, 2.30, 0.60);
  addAnchorPillar(pieces, 1.80, 0, 0, 0.38, 2.30, 0.60);

  // Ground vault: separated outer TNT wings flanking reinforced wave-stone walls + center Golden Relic!
  addTntBarrel(pieces, -1.24, 0, 0, 0.48, 0.54, 1.20);
  addWaveBlock(pieces, -0.62, 0, 0, 0.54, 3);
  addGoldTarget(pieces, 0, 0, 0, 0.54, 2, 20);
  addWaveBlock(pieces, 0.62, 0, 0, 0.54, 3);
  addTntBarrel(pieces, 1.24, 0, 0, 0.48, 0.54, 1.20);

  const y1 = 0.54 + EPS;
  addWoodBeam(pieces, 0, y1, 0, 3.06, 0.28, 0.52, 'w3', 3);
  const y2 = y1 + 0.28 + EPS;
  addColorBox(pieces, -1.04, y2, 0, 'red', 0.50, 2);
  addJar(pieces, 'tall', -0.48, y2, 0, 'purple', 1.02, 0.42);
  addTntBarrel(pieces, 0, y2, 0, 0.48, 0.52, 1.16);
  addJar(pieces, 'tall', 0.48, y2, 0, 'sky', 1.02, 0.42);
  addColorBox(pieces, 1.04, y2, 0, 'green', 0.50, 2);

  addGoldTarget(pieces, 0, y2 + 0.52 + EPS, 0, 0.50, 2, 20);
  addJar(pieces, 'round', -1.04, y2 + 0.50 + EPS, 0, 'yellow', 0.52, 0.50);
  addJar(pieces, 'round', 1.04, y2 + 0.50 + EPS, 0, 'pink', 0.52, 0.50);

  const shields = [
    { x: -0.5, y: 0.72, z: 0.80, w: 0.92, h: 0.74, d: 0.16, axis: 'x', amp: 0.96, speed: 1.50, phase: 0 },
    { x: 0.5, y: 1.62, z: 0.84, w: 0.92, h: 0.72, d: 0.16, axis: 'x', amp: 0.96, speed: 1.50, phase: Math.PI },
  ];

  return finalizeLevel(24, 'waterfall', 'super_hard',
    [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.56, model: 't4' }],
    pieces, { archetype: 'boss_fortress', shields, balls: 24, progressStep: 3 });
}

// ==================== DETERMINISTIC 1,000,000-LEVEL 12-ARCHETYPE GENERATOR ====================
const BIOMES = ['oasis', 'lagoon', 'beach', 'alpine', 'waterfall'];
const PALETTES = [
  ['purple', 'pink', 'sky', 'yellow'],
  ['red', 'orange', 'yellow', 'green'],
  ['blue', 'sky', 'purple', 'pink'],
  ['green', 'yellow', 'blue', 'red'],
];
const J1_SHAPES = ['classic', 'wide', 'round', 'tall'];

function generateProceduralLevel(lv) {
  const rng = mulberry32((lv * 2654435761) >>> 0);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const isBoss = lv % 10 === 0;
  const difficulty = isBoss ? 'super_hard' : lv % 5 === 0 ? 'hard' : 'normal';
  const tier = Math.min(5, Math.floor((lv - 1) / 30) + 1);
  const env = BIOMES[(lv + Math.floor(rng() * 2)) % BIOMES.length];
  const pal = PALETTES[lv % PALETTES.length];
  const wVar = tier >= 2 && rng() > 0.45 ? 'w3' : 'w1';
  const crateHp = difficulty === 'super_hard' ? 3 : difficulty === 'hard' ? 2 : (rng() > 0.5 ? 2 : 1);
  const cboxHp = difficulty === 'super_hard' ? 2 : 1;

  // 12 genuinely different architectural archetypes (multi-tier T3/T6 limited to ONLY 1/12 = 8.3%!)
  const archetype = isBoss ? 11 : ((lv - 25) % 11);
  const pieces = [];
  let tables = [];
  const shields = [];
  let archetypeName = 'twin_islands';

  if (archetype === 0) {
    // 0. TWIN_ISLANDS_BRIDGE: 2 separate floating islands + open water chasm + breakable skybridge + TNT!
    archetypeName = 'twin_islands';
    const theme = env === 'alpine' ? 'crystal' : 'marble';
    tables = [
      { x: -1.42, y: 0, z: 0, w: 1.54, d: 1.46, model: 'island', theme },
      { x: 1.42, y: 0, z: 0, w: 1.54, d: 1.46, model: 'island', theme },
    ];
    [-1.62, 1.62].forEach((sx, si) => {
      addWoodBox(pieces, sx, 0, 0, 0.52, wVar, crateHp + 1);
      addJar(pieces, pick(['wide', 'round']), sx, 0.52 + EPS, 0, pal[si % pal.length], 0.54, 0.58);
      addJar(pieces, 'tall', sx, 1.06 + EPS * 2, 0, pal[(si + 2) % pal.length], 0.98, 0.42);
    });
    addWoodBeam(pieces, 0, 0, 0, 1.98, 0.28, 0.52, wVar, crateHp + 1);
    const yB = 0.28 + EPS;
    addJar(pieces, 'classic', -0.64, yB, 0, pal[0], 0.54, 0.46);
    addTntBarrel(pieces, 0, yB, 0, 0.50, 0.54, 1.28);
    addJar(pieces, 'classic', 0.64, yB, 0, pal[1], 0.54, 0.46);
    addGoldTarget(pieces, 0, yB + 0.54 + EPS, 0, 0.50, 2, 15);
  } else if (archetype === 1) {
    // 1. SEESAW_LEVER: Central marble fulcrum + dynamic balanced oak lever + tucked TNT below!
    archetypeName = 'seesaw_lever';
    tables = [{ x: 0, y: 0, z: 0, w: 4.25, d: 1.54, model: pick(['t4', 't1', 't2']) }];
    addFulcrum(pieces, 0, 0, 0, 0.68, 0.56, 0.64, 0.22);
    addTntBarrel(pieces, -1.20, 0, 0, 0.46, 0.48, 1.28);
    addTntBarrel(pieces, 1.20, 0, 0, 0.46, 0.48, 1.28);
    const yB = 0.56 + EPS;
    addWoodBeam(pieces, 0, yB, 0, 3.16, 0.24, 0.54, 'w3', 3, { isSeesaw: true, mass: 3.3 });
    const y2 = yB + 0.24 + EPS;
    [-1.22, 1.22].forEach((sx, si) => {
      addWoodBox(pieces, sx, y2, 0, 0.48, 'w1', 2);
      addJar(pieces, 'tall', sx, y2 + 0.48 + EPS, 0, pal[si % pal.length], 0.98, 0.42);
    });
    addColorBox(pieces, -0.60, y2, 0, pal[2], 0.46, cboxHp);
    addGoldTarget(pieces, 0, y2, 0, 0.48, 2, 15);
    addColorBox(pieces, 0.60, y2, 0, pal[3], 0.46, cboxHp);
  } else if (archetype === 2) {
    // 2. THREE_ISLAND_ARCHIPELAGO: 3 separate staggered floating islands at 3 heights!
    archetypeName = 'three_islands';
    const yL = rng() > 0.5 ? -0.05 : 0.22;
    const yC = 0.56;
    const yR = yL < 0.05 ? 0.22 : -0.05;
    tables = [
      { x: -1.62, y: yL, z: 0, w: 1.24, d: 1.42, model: 'island' },
      { x: 0, y: yC, z: 0, w: 1.48, d: 1.46, model: 'island', theme: env === 'alpine' || env === 'lagoon' ? 'crystal' : 'marble' },
      { x: 1.62, y: yR, z: 0, w: 1.24, d: 1.42, model: 'island' },
    ];
    [[ -1.62, yL, 0 ], [ 1.62, yR, 1 ]].forEach(([sx, sy, idx]) => {
      addWoodBox(pieces, sx, sy, 0, 0.52, wVar, crateHp + 1);
      addColorBox(pieces, sx, sy + 0.52 + EPS, 0, pal[idx % pal.length], 0.48, cboxHp);
      addJar(pieces, 'tall', sx, sy + 1.00 + EPS * 2, 0, pal[(idx + 2) % pal.length], 1.02, 0.42);
    });
    addTntBarrel(pieces, -0.34, yC, 0, 0.48, 0.52, 1.20);
    addGoldTarget(pieces, 0.34, yC, 0, 0.50, 2, 15);
    addWoodBeam(pieces, 0, yC + 0.52 + EPS, 0, 1.28, 0.26, 0.50, 'w1', 2);
    addJar(pieces, 'round', -0.28, yC + 0.78 + EPS * 2, 0, pal[2], 0.52, 0.50);
    addJar(pieces, 'round', 0.28, yC + 0.78 + EPS * 2, 0, pal[3], 0.52, 0.50);
  } else if (archetype === 3) {
    // 3. TNT_CHAIN_DOMINO: 3 spaced TNT powder kegs + alternating jar/block columns + flanking watchtowers!
    archetypeName = 'tnt_domino';
    tables = [{ x: 0, y: 0, z: 0, w: 4.40, d: 1.54, model: pick(['t1', 't4', 't5']) }];
    [-1.14, 0, 1.14].forEach((x, i) => {
      addTntBarrel(pieces, x, 0, 0, 0.48, 0.56, 1.16);
      addJar(pieces, 'tall', x, 0.56 + EPS, 0, pal[i % pal.length], 1.00, 0.42);
    });
    [-0.57, 0.57].forEach((x, i) => {
      addColorBox(pieces, x, 0, 0, pal[(i + 1) % pal.length], 0.50, cboxHp + 1);
      if (i === 0) addGoldTarget(pieces, x, 0.50 + EPS, 0, 0.48, 2, 15);
      else addWoodBox(pieces, x, 0.50 + EPS, 0, 0.48, wVar, crateHp + 1);
      addJar(pieces, 'round', x, 0.98 + EPS * 2, 0, pal[(i + 2) % pal.length], 0.52, 0.50);
    });
    [-1.78, 1.78].forEach((wx, wi) => {
      addWaveBlock(pieces, wx, 0, 0, 0.54, 2);
      addWoodBox(pieces, wx, 0.54 + EPS, 0, 0.50, 'w3', 3);
      addJar(pieces, 'tall', wx, 1.04 + EPS * 2, 0, pal[(wi + 2) % pal.length], 0.98, 0.42);
    });
  } else if (archetype === 4) {
    // 4. MOVING_LAGOON_RAFT: Oscillating widened wooden pontoon raft with reinforced outer crates!
    archetypeName = 'moving_raft';
    const isVert = rng() > 0.65;
    const y0 = isVert ? 0.24 : 0.06;
    tables = [{
      x: 0, y: y0, z: 0, w: 2.74, d: 1.48, model: 'raft',
      move: isVert
        ? { axis: 'y', amp: 0.36, speed: 1.30, phase: rng() * Math.PI }
        : { axis: 'x', amp: 0.78, speed: 1.15 + tier * 0.05, phase: rng() * Math.PI },
    }];
    addWoodBox(pieces, -0.88, y0, 0, 0.54, 'w3', crateHp + 2);
    addTntBarrel(pieces, 0, y0, 0, 0.48, 0.54, 1.12);
    addWoodBox(pieces, 0.88, y0, 0, 0.54, 'w3', crateHp + 2);
    const y1 = y0 + 0.54 + EPS;
    addWoodBeam(pieces, 0, y1, 0, 2.38, 0.28, 0.50, 'w1', 2);
    const y2 = y1 + 0.28 + EPS;
    addJar(pieces, 'tall', -0.84, y2, 0, pal[0], 1.02, 0.42);
    addGoldTarget(pieces, 0, y2, 0, 0.52, 2, 15);
    addJar(pieces, 'tall', 0.84, y2, 0, pal[1], 1.02, 0.42);
    addJar(pieces, 'round', 0, y2 + 0.52 + EPS, 0, pal[2], 0.52, 0.52);
  } else if (archetype === 5) {
    // 5. SHIELD_TREASURE_VAULT: Flat temple court guarded by a sliding bronze-gold shield + separated TNTs!
    archetypeName = 'shield_vault';
    tables = [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.56, model: pick(['t2', 't4', 't5']) }];
    addAnchorPillar(pieces, -1.78, 0, 0, 0.40, 2.10, 0.60);
    addAnchorPillar(pieces, 1.78, 0, 0, 0.40, 2.10, 0.60);
    addTntBarrel(pieces, -1.16, 0, 0, 0.48, 0.54, 1.24);
    addWaveBlock(pieces, -0.58, 0, 0, 0.54, 2);
    addGoldTarget(pieces, 0, 0, 0, 0.52, 2, 15);
    addWaveBlock(pieces, 0.58, 0, 0, 0.54, 2);
    addTntBarrel(pieces, 1.16, 0, 0, 0.48, 0.54, 1.24);
    const y1 = 0.54 + EPS;
    addWoodBeam(pieces, 0, y1, 0, 2.94, 0.30, 0.52, wVar, crateHp + 1);
    const y2 = y1 + 0.30 + EPS;
    [-1.08, -0.36, 0.36, 1.08].forEach((x, i) => {
      addJar(pieces, i % 2 === 0 ? 'tall' : 'round', x, y2, 0, pal[i % pal.length], i % 2 === 0 ? 1.00 : 0.54, i % 2 === 0 ? 0.42 : 0.52);
    });
    shields.push({ x: 0, y: 0.96, z: 0.80, w: 1.08, h: 0.86, d: 0.16, axis: 'x', amp: 1.16, speed: 1.45 + tier * 0.06, phase: rng() * Math.PI });
  } else if (archetype === 6) {
    // 6. SUSPENDED_SKYBRIDGE: High timber bridge over an open courtyard with calibrated TNT underneath!
    archetypeName = 'skybridge';
    tables = [{ x: 0, y: 0, z: 0, w: 4.25, d: 1.56, model: pick(['t5', 't2', 't1']) }];
    addAnchorPillar(pieces, -1.48, 0, 0, 0.44, 1.12, 0.60);
    addAnchorPillar(pieces, 1.48, 0, 0, 0.44, 1.12, 0.60);
    addJar(pieces, 'round', -0.68, 0, 0, pal[0], 0.56, 0.54);
    addTntBarrel(pieces, 0, 0, 0, 0.50, 0.56, 1.24);
    addJar(pieces, 'round', 0.68, 0, 0, pal[1], 0.56, 0.54);
    const yBr = 1.12 + EPS;
    addWoodBeam(pieces, 0, yBr, 0, 3.38, 0.28, 0.54, 'w3', 3);
    const y2 = yBr + 0.28 + EPS;
    [-1.06, -0.53, 0, 0.53, 1.06].forEach((x, i) => {
      if (i === 2) addGoldTarget(pieces, x, y2, 0, 0.50, 2, 15);
      else addColorBox(pieces, x, y2, 0, pal[i % pal.length], 0.48, cboxHp);
    });
    const y3 = y2 + 0.50 + EPS;
    [-0.53, 0.53].forEach((x, i) => addJar(pieces, 'tall', x, y3, 0, pal[(i + 2) % pal.length], 0.94, 0.42));
  } else if (archetype === 7) {
    // 7. ASYMMETRIC_STAIRCASE: Single flat deck with rising 5-step architectural skyline!
    archetypeName = 'staircase';
    const flip = rng() > 0.5 ? -1 : 1;
    tables = [{ x: 0, y: 0, z: 0, w: 4.18, d: 1.54, model: pick(['t1', 't4', 't5']) }];
    const s = 0.50;
    for (let c = 0; c < 5; c++) {
      const x = flip * (c - 2) * 0.62;
      const rows = c + 1;
      for (let r = 0; r < rows; r++) {
        const yBot = r * (s + EPS);
        if (c === 3 && r === 0) addTntBarrel(pieces, x, yBot, 0, 0.48, s, 1.18);
        else if (c === 4 && r === 4) addGoldTarget(pieces, x, yBot, 0, s, 2, 15);
        else if (r === 0 && c >= 2) addWoodBox(pieces, x, yBot, 0, s, wVar, crateHp + 1);
        else if (r === rows - 1) addJar(pieces, pick(['round', 'classic']), x, yBot, 0, pal[c % pal.length], s, 0.48);
        else addColorBox(pieces, x, yBot, 0, pal[(c + r) % pal.length], s, cboxHp);
      }
    }
  } else if (archetype === 8) {
    // 8. HOURGLASS_WAIST: Wide sturdy base -> narrow fragile TNT/glass waist -> wide upper crown!
    archetypeName = 'hourglass';
    tables = [{ x: 0, y: 0, z: 0, w: 4.10, d: 1.54, model: pick(['t4', 't1', 't2']) }];
    [-1.02, -0.34, 0.34, 1.02].forEach((x, i) => addWoodBox(pieces, x, 0, 0, 0.52, i === 0 || i === 3 ? 'w3' : 'w1', crateHp + 1));
    addWoodBeam(pieces, 0, 0.52 + EPS, 0, 2.68, 0.26, 0.52, 'w1', 2);
    const yW = 0.78 + EPS * 2;
    addTntBarrel(pieces, -0.34, yW, 0, 0.48, 0.58, 1.18);
    addJar(pieces, 'classic', 0.34, yW, 0, pal[0], 0.58, 0.48);
    const yUp = yW + 0.58 + EPS;
    addWoodBeam(pieces, 0, yUp, 0, 2.94, 0.26, 0.52, wVar, crateHp + 1);
    const yCr = yUp + 0.26 + EPS;
    [-1.10, -0.55, 0, 0.55, 1.10].forEach((x, i) => {
      if (i === 2) addGoldTarget(pieces, x, yCr, 0, 0.52, 2, 15);
      else addJar(pieces, pick(['wide', 'round']), x, yCr, 0, pal[i % pal.length], 0.54, 0.50);
    });
  } else if (archetype === 9) {
    // 9. TWIN_COLONNADE: Towering flanking stone-and-jar temples + central courtyard seesaw!
    archetypeName = 'twin_colonnade';
    tables = [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.56, model: pick(['t2', 't1', 't5']) }];
    [-1.66, 1.66].forEach((sx, si) => {
      addWaveBlock(pieces, sx, 0, 0, 0.56, 2);
      addJar(pieces, 'tall', sx, 0.56 + EPS, 0, pal[si % pal.length], 1.04, 0.44);
      addColorBox(pieces, sx, 1.60 + EPS * 2, 0, pal[(si + 2) % pal.length], 0.50, cboxHp + 1);
      addJar(pieces, 'round', sx, 2.10 + EPS * 3, 0, pal[(si + 1) % pal.length], 0.54, 0.52);
    });
    addFulcrum(pieces, 0, 0, 0, 0.60, 0.52, 0.60, 0.22);
    const yB = 0.52 + EPS;
    addWoodBeam(pieces, 0, yB, 0, 2.14, 0.24, 0.52, 'w1', 2, { isSeesaw: true, mass: 2.5 });
    const y2 = yB + 0.24 + EPS;
    addTntBarrel(pieces, -0.74, y2, 0, 0.48, 0.54, 1.20);
    addGoldTarget(pieces, 0, y2, 0, 0.50, 2, 15);
    addTntBarrel(pieces, 0.74, y2, 0, 0.48, 0.54, 1.20);
  } else if (archetype === 10) {
    // 10. CLASSIC_MULTI_TIER (ONLY 1/12 = 8.3% of procedural levels, alternating T3 Oasis & T6 Pyramid!)
    archetypeName = 'classic_tier';
    if (lv % 2 === 0) {
      const upY = 0.95;
      tables = [{ x: 0, y: 0, z: 0, w: 4.2, d: 1.6, model: 't3', shelves: [{ x: 0, y: upY, w: 2.5, d: 1.08, internal: true }] }];
      [-1.66, 1.66].forEach((x, idx) => {
        addJar(pieces, 'wide', x, 0, 0, pal[idx % pal.length], 0.54, 0.62);
        addJar(pieces, 'tall', x, 0.54 + EPS, 0, pal[(idx + 2) % pal.length], 1.02, 0.42);
      });
      addTntBarrel(pieces, 0, 0, 0, 0.50, 0.54, 1.22);
      for (let i = 0; i < 4; i++) addColorBox(pieces, -0.78 + i * 0.52, upY, 0, pal[i % pal.length], 0.48, cboxHp);
      addWoodBeam(pieces, 0, upY + 0.48 + EPS, 0, 2.02, 0.28, 0.52, wVar, crateHp + 1);
      addGoldTarget(pieces, 0, upY + 0.76 + EPS * 2, 0, 0.50, 2, 15);
    } else {
      const centerY = 0.68;
      tables = [{ x: 0, y: 0, z: 0, w: 4.25, d: 1.6, model: 't6', shelves: [{ x: 0, y: centerY, w: 1.7, d: 1.56, internal: true }] }];
      [-1.44, 1.44].forEach((sx, si) => {
        addWoodBox(pieces, sx, 0, 0, 0.54, wVar, crateHp + 1);
        addJar(pieces, pick(J1_SHAPES.slice(0, 3)), sx, 0.54 + EPS, 0, pal[si % pal.length], 0.54, 0.60);
        addJar(pieces, 'tall', sx, 1.08 + EPS * 2, 0, pal[(si + 1) % pal.length], 0.96, 0.42);
      });
      addTntBarrel(pieces, -0.36, centerY, 0, 0.48, 0.54, 1.20);
      addGoldTarget(pieces, 0.36, centerY, 0, 0.50, 2, 15);
      addWoodBeam(pieces, 0, centerY + 0.54 + EPS, 0, 1.48, 0.28, 0.52, 'w1', 2);
      addJar(pieces, 'round', 0, centerY + 0.82 + EPS * 2, 0, pal[2], 0.54, 0.52);
    }
  } else {
    // 11. GRAND_BOSS_FORTRESS (Every 10th milestone! Dual patrolling shields + separated TNT cores!)
    archetypeName = 'boss_fortress';
    tables = [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.56, model: pick(['t4', 't2', 't5']) }];
    addAnchorPillar(pieces, -1.80, 0, 0, 0.38, 2.28, 0.60);
    addAnchorPillar(pieces, 1.80, 0, 0, 0.38, 2.28, 0.60);
    addTntBarrel(pieces, -1.24, 0, 0, 0.48, 0.54, 1.20);
    addWaveBlock(pieces, -0.62, 0, 0, 0.54, 3);
    addGoldTarget(pieces, 0, 0, 0, 0.54, 2, 20);
    addWaveBlock(pieces, 0.62, 0, 0, 0.54, 3);
    addTntBarrel(pieces, 1.24, 0, 0, 0.48, 0.54, 1.20);
    const y1 = 0.54 + EPS;
    addWoodBeam(pieces, 0, y1, 0, 3.06, 0.28, 0.52, 'w3', 3);
    const y2 = y1 + 0.28 + EPS;
    addColorBox(pieces, -1.04, y2, 0, pal[0], 0.50, 2);
    addJar(pieces, 'tall', -0.48, y2, 0, pal[1], 1.02, 0.42);
    addTntBarrel(pieces, 0, y2, 0, 0.48, 0.52, 1.16);
    addJar(pieces, 'tall', 0.48, y2, 0, pal[2], 1.02, 0.42);
    addColorBox(pieces, 1.04, y2, 0, pal[3], 0.50, 2);
    addGoldTarget(pieces, 0, y2 + 0.52 + EPS, 0, 0.50, 2, 20);
    shields.push(
      { x: -0.4, y: 0.76, z: 0.80, w: 0.92, h: 0.72, d: 0.16, axis: 'x', amp: 0.96, speed: 1.52, phase: 0 },
      { x: 0.4, y: 1.62, z: 0.84, w: 0.92, h: 0.70, d: 0.16, axis: 'x', amp: 0.96, speed: 1.52, phase: Math.PI }
    );
  }

  return finalizeLevel(lv, env, difficulty, tables, pieces, { archetype: archetypeName, shields });
}

export function getArcadeLevel(num) {
  const lv = Math.max(1, Math.min(MAX_ARCADE_LEVEL, Math.floor(num || 1)));
  switch (lv) {
    case 1: return buildLevel1();
    case 2: return buildLevel2();
    case 3: return buildLevel3();
    case 4: return buildLevel4();
    case 5: return buildLevel5();
    case 6: return buildLevel6();
    case 7: return buildLevel7();
    case 8: return buildLevel8();
    case 9: return buildLevel9();
    case 10: return buildLevel10();
    case 11: return buildLevel11();
    case 12: return buildLevel12();
    case 13: return buildLevel13();
    case 14: return buildLevel14();
    case 15: return buildLevel15();
    case 16: return buildLevel16();
    case 17: return buildLevel17();
    case 18: return buildLevel18();
    case 19: return buildLevel19();
    case 20: return buildLevel20();
    case 21: return buildLevel21();
    case 22: return buildLevel22();
    case 23: return buildLevel23();
    case 24: return buildLevel24();
    default: return generateProceduralLevel(lv);
  }
}

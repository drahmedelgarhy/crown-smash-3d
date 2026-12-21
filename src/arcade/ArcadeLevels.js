// EGYSMASH Arcade — Engineered Physics Level Architecture (Levels 1 → 1,000,000)
// Features:
//  - Exact approved 3D asset catalog: B1 Color Boxes, W1 Honey-Oak & W3 Maple-Bronze Crates/Beams,
//    J1 Full 4-Jar Family (classic, tall, wide, round), Wave Stone Blocks, STATIC Anchor Pillars,
//    and ALL 6 Egyptian 3D Tables (T1 Marble Lotus, T2 Temple Twin, T3 Oasis 2-Tier, T4 Wood Brass,
//    T5 Crystal Ice, T6 Pyramid 3-Tier)
//  - Zero-overlap, mathematically flush placement with exact STATIC shelf colliders
//  - Multi-HP structural durability so levels NEVER end in 2–3 lucky shots
//  - Deterministic seeded PRNG (mulberry32) scaling cleanly from Level 1 to Level 1,000,000!

export const MAX_ARCADE_LEVEL = 1000000;
export const TOTAL_ARCADE_LEVELS = 16; // Quick-jump showcase grid in Settings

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

function addWoodBeam(list, x, yBot, z = 0, lenX = 1.64, hY = 0.44, dZ = 0.52, variant = 'w1', hp = null) {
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
    mass: Math.max(1.8, lenX * (variant === 'w3' ? 1.55 : 1.25)),
    hp: realHp,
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

// Indestructible STATIC carved dark-bronze Egyptian anchor pillar (prevents air/wind/cheap 1-shot collapses!)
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

// Engineered ball budget guaranteeing fun strategic play (never unwinnable, never trivial 2-shot wins!)
function computeBallBudget(pieces, difficulty = 'normal', levelId = 1) {
  let effectiveHp = 0;
  let count = 0;
  for (const p of pieces) {
    if (p.isStatic) continue;
    count += 1;
    effectiveHp += p.hp || 1;
  }
  const tier = Math.min(5, Math.floor((levelId - 1) / 25) + 1);
  // Higher tiers give slightly less padding so aiming at weak points matters more
  const avgClearsPerBall = difficulty === 'super_hard' ? 1.55 : difficulty === 'hard' ? 1.75 : 1.95;
  const optimalShots = Math.max(4, Math.ceil(effectiveHp / avgClearsPerBall));
  const margin = difficulty === 'super_hard' ? 5 : difficulty === 'hard' ? 6 : 8;
  const floorByCount = Math.min(18, Math.max(10, Math.ceil(count * 0.45)));
  const raw = Math.max(floorByCount, optimalShots + margin - Math.floor(tier * 0.4));
  return Math.max(12, Math.min(36, raw));
}

function finalizeLevel(id, env, difficulty, tables, pieces, opts = {}) {
  const staticAnchors = pieces.filter((p) => p.isStatic);
  const dynamicPieces = pieces.filter((p) => !p.isStatic);
  const balls = opts.balls ?? computeBallBudget(dynamicPieces, difficulty, id);
  return {
    id,
    env,
    difficulty,
    balls,
    tutorial: Boolean(opts.tutorial),
    unlockItem: opts.unlockItem || null,
    progressStep: opts.progressStep ?? (((id - 1) % 3) + 1),
    tables,
    anchors: staticAnchors,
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

// Lv 11: Stepped T6 Pyramid 3-Tier Multi-Height Fortress!
function buildLevel11() {
  const pieces = [];
  const centerY = 0.68; // matches tbl_t6_pyramid_3tier.glb exact center deck!
  // Left & Right low decks (y = 0)
  [-1.42, 1.42].forEach((sideX, idx) => {
    addWoodBox(pieces, sideX, 0, 0, 0.56, 'w3', 3);
    addJar(pieces, 'wide', sideX, 0.56 + EPS, 0, idx === 0 ? 'yellow' : 'orange', 0.54, 0.72);
    addJar(pieces, 'round', sideX, 1.10 + EPS * 2, 0, idx === 0 ? 'sky' : 'pink', 0.56, 0.58);
  });
  // Center raised deck (y = 0.68)
  addWoodBeam(pieces, 0, centerY, 0, 1.44, 0.36, 0.54, 'w1', 2);
  addJar(pieces, 'tall', -0.44, centerY + 0.36 + EPS, 0, 'purple', 1.05, 0.42);
  addColorBox(pieces, 0, centerY + 0.36 + EPS, 0, 'red', 0.46, 2);
  addJar(pieces, 'tall', 0.44, centerY + 0.36 + EPS, 0, 'blue', 1.05, 0.42);
  addColorBox(pieces, 0, centerY + 0.82 + EPS * 2, 0, 'yellow', 0.46, 1);

  return finalizeLevel(11, 'oasis', 'normal',
    [{
      x: 0, y: 0, z: 0, w: 4.15, d: 1.6, model: 't6',
      shelves: [{ x: 0, y: centerY, w: 1.68, d: 1.56, internal: true }],
    }],
    pieces, { balls: 22, progressStep: 2 });
}

// Lv 12: T3 Stepped Emerald Two-Tier Oasis Display Castle!
function buildLevel12() {
  const pieces = [];
  const upY = 0.95; // matches tbl_t3_oasis_tier2.glb exact upper shelf!
  // Lower side wing stacks (cleanly outside T3 upper shelf gold rim!)
  [-1.66, 1.66].forEach((x, idx) => {
    addJar(pieces, 'wide', x, 0, 0, idx === 0 ? 'green' : 'yellow', 0.56, 0.62);
    addJar(pieces, 'tall', x, 0.56 + EPS, 0, idx === 0 ? 'blue' : 'pink', 1.02, 0.42);
  });
  // Lower center under upper shelf (fun bank-shot targets!)
  addJar(pieces, 'round', -0.42, 0, 0, 'purple', 0.54, 0.54);
  addJar(pieces, 'round', 0.42, 0, 0, 'red', 0.54, 0.54);
  // Upper emerald shelf (y = 0.95)
  addWoodBox(pieces, -0.78, upY, 0, 0.50, 'w1', 2);
  addColorBox(pieces, -0.26, upY, 0, 'orange', 0.50, 2);
  addColorBox(pieces, 0.26, upY, 0, 'blue', 0.50, 2);
  addWoodBox(pieces, 0.78, upY, 0, 0.50, 'w1', 2);
  addWoodBeam(pieces, 0, upY + 0.50 + EPS, 0, 1.98, 0.32, 0.52, 'w3', 3);
  addJar(pieces, 'classic', -0.52, upY + 0.82 + EPS * 2, 0, 'pink', 0.54, 0.46);
  addConeCan(pieces, 0, upY + 0.82 + EPS * 2, 0, 0.72);
  addJar(pieces, 'classic', 0.52, upY + 0.82 + EPS * 2, 0, 'sky', 0.54, 0.46);

  return finalizeLevel(12, 'lagoon', 'hard',
    [{
      x: 0, y: 0, z: 0, w: 4.15, d: 1.6, model: 't3',
      shelves: [{ x: 0, y: upY, w: 2.48, d: 1.08, internal: true }],
    }],
    pieces, { balls: 25, progressStep: 3 });
}

// Lv 13: Sinai Alpine Glass Palace (tall + pillar + wave blocks!)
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
  addWoodBeam(pieces, 0, y1, 0, 3.74, 0.32, 0.52, 'w1', 2);
  const y2 = y1 + 0.32 + EPS;
  for (let c = 0; c < 5; c++) {
    const x = (c - 2) * 0.62;
    if (c % 2 === 1) addJar(pieces, 'round', x, y2, 0, 'sky', 0.62, 0.58);
    else addColorBox(pieces, x, y2, 0, c === 2 ? 'purple' : 'sky', 0.56, 2);
  }
  return finalizeLevel(13, 'alpine', 'normal',
    [{ x: 0, y: 0, z: 0, w: 4.2, d: 1.54, model: 't5' }],
    pieces, { balls: 24, progressStep: 1 });
}

// Lv 14: Dual-Anchor Waterfall Vault (reinforced W3 gate + inner candy jars!)
function buildLevel14() {
  const pieces = [];
  addAnchorPillar(pieces, -1.68, 0, 0, 0.42, 2.25, 0.62);
  addAnchorPillar(pieces, 1.68, 0, 0, 0.42, 2.25, 0.62);
  [-1.02, -0.34, 0.34, 1.02].forEach((x, i) => addJar(pieces, 'round', x, 0, 0, ['red', 'yellow', 'sky', 'purple'][i], 0.58, 0.58));
  addWoodBeam(pieces, 0, 0.58 + EPS, 0, 2.74, 0.34, 0.54, 'w3', 3);
  [-0.96, 0, 0.96].forEach((x) => addWoodBox(pieces, x, 0.92 + EPS * 2, 0, 0.54, 'w1', 2));
  addWoodBeam(pieces, 0, 1.46 + EPS * 3, 0, 2.66, 0.32, 0.54, 'w1', 2);
  [-0.86, 0, 0.86].forEach((x, i) => addJar(pieces, 'tall', x, 1.78 + EPS * 4, 0, ['green', 'pink', 'blue'][i], 1.08, 0.44));
  return finalizeLevel(14, 'waterfall', 'hard',
    [{ x: 0, y: 0, z: 0, w: 4.15, d: 1.56, model: 't2' }],
    pieces, { balls: 24, progressStep: 2 });
}

// Lv 15 (HARD): Beach Twin-Tower Siege on T3!
function buildLevel15() {
  const pieces = [];
  const upY = 0.95;
  [-1.66, 1.66].forEach((x) => {
    addWaveBlock(pieces, x, 0, 0, 0.56, 2);
    addJar(pieces, 'wide', x, 0.56 + EPS, 0, 'yellow', 0.54, 0.62);
    addJar(pieces, 'tall', x, 1.10 + EPS * 2, 0, 'pink', 1.06, 0.42);
  });
  addJar(pieces, 'classic', -0.45, 0, 0, 'blue', 0.56, 0.48);
  addJar(pieces, 'classic', 0.45, 0, 0, 'green', 0.56, 0.48);
  [-0.68, 0, 0.68].forEach((x, i) => addWoodBox(pieces, x, upY, 0, 0.54, 'w3', 3));
  addWoodBeam(pieces, 0, upY + 0.54 + EPS, 0, 1.98, 0.32, 0.52, 'w1', 2);
  addColorBox(pieces, -0.25, upY + 0.86 + EPS * 2, 0, 'red', 0.48, 2);
  addColorBox(pieces, 0.25, upY + 0.86 + EPS * 2, 0, 'purple', 0.48, 2);
  addJar(pieces, 'round', 0, upY + 1.34 + EPS * 3, 0, 'sky', 0.56, 0.56);
  return finalizeLevel(15, 'beach', 'hard',
    [{
      x: 0, y: 0, z: 0, w: 4.15, d: 1.6, model: 't3',
      shelves: [{ x: 0, y: upY, w: 2.48, d: 1.08, internal: true }],
    }],
    pieces, { balls: 26, progressStep: 3 });
}

// Lv 16 (SUPER HARD): Grand Pharaoh 3-Tier Citadel on T6!
function buildLevel16() {
  const pieces = [];
  const centerY = 0.68;
  [-1.44, 1.44].forEach((sx, si) => {
    addAnchorPillar(pieces, sx + (si === 0 ? -0.44 : 0.44), 0, 0, 0.34, 1.72, 0.58);
    addWoodBox(pieces, sx, 0, 0, 0.52, 'w3', 3);
    addColorBox(pieces, sx, 0.52 + EPS, 0, si === 0 ? 'blue' : 'green', 0.50, 2);
    addJar(pieces, 'tall', sx, 1.02 + EPS * 2, 0, si === 0 ? 'pink' : 'purple', 1.08, 0.44);
  });
  addWoodBeam(pieces, 0, centerY, 0, 1.48, 0.34, 0.54, 'w3', 3);
  addWaveBlock(pieces, -0.46, centerY + 0.34 + EPS, 0, 0.50, 2);
  addWaveBlock(pieces, 0.46, centerY + 0.34 + EPS, 0, 0.50, 2);
  addWoodBeam(pieces, 0, centerY + 0.84 + EPS * 2, 0, 1.48, 0.30, 0.52, 'w1', 2);
  addJar(pieces, 'round', -0.34, centerY + 1.14 + EPS * 3, 0, 'yellow', 0.56, 0.56);
  addJar(pieces, 'round', 0.34, centerY + 1.14 + EPS * 3, 0, 'red', 0.56, 0.56);
  addColorBox(pieces, 0, centerY + 1.70 + EPS * 4, 0, 'purple', 0.46, 2);
  return finalizeLevel(16, 'waterfall', 'super_hard',
    [{
      x: 0, y: 0, z: 0, w: 4.35, d: 1.6, model: 't6',
      shelves: [{ x: 0, y: centerY, w: 1.72, d: 1.56, internal: true }],
    }],
    pieces, { balls: 25, progressStep: 1 });
}

// ==================== DETERMINISTIC 1,000,000-LEVEL PROCEDURAL GENERATOR ====================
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
  const difficulty = lv % 10 === 0 ? 'super_hard' : lv % 5 === 0 ? 'hard' : 'normal';
  const tier = Math.min(5, Math.floor((lv - 1) / 30) + 1);
  const env = BIOMES[(lv + Math.floor(rng() * 2)) % BIOMES.length];
  const pal = PALETTES[lv % PALETTES.length];
  const wVar = tier >= 2 && rng() > 0.45 ? 'w3' : 'w1';
  const crateHp = difficulty === 'super_hard' ? 3 : difficulty === 'hard' ? 2 : (rng() > 0.5 ? 2 : 1);
  const cboxHp = difficulty === 'super_hard' ? 2 : 1;

  const archetype = (lv - 17) % 6;
  const pieces = [];
  let tables = [];

  if (archetype === 0) {
    // PILLAR_VAULT: Static side anchor pillars + reinforced crates + timber lintels + inner candy jars!
    const tblModel = env === 'alpine' ? 't5' : env === 'waterfall' ? 't4' : 't2';
    tables = [{ x: 0, y: 0, z: 0, w: 4.18, d: 1.56, model: tblModel }];
    addAnchorPillar(pieces, -1.62, 0, 0, 0.40, 2.0 + tier * 0.1, 0.62);
    addAnchorPillar(pieces, 1.62, 0, 0, 0.40, 2.0 + tier * 0.1, 0.62);
    for (let i = 0; i < 4; i++) addWoodBox(pieces, -0.96 + i * 0.64, 0, 0, 0.56, wVar, crateHp + 1);
    addWoodBeam(pieces, 0, 0.56 + EPS, 0, 2.66, 0.34, 0.52, wVar, crateHp + 1);
    const y1 = 0.90 + EPS * 2;
    for (let i = 0; i < 5; i++) addJar(pieces, pick(['classic', 'wide', 'round']), -1.04 + i * 0.52, y1, 0, pick(pal), 0.54, 0.48);
    if (difficulty !== 'normal' || rng() > 0.35) {
      addWoodBeam(pieces, 0, y1 + 0.54 + EPS, 0, 2.52, 0.30, 0.52, 'w1', 2);
      const y2 = y1 + 0.84 + EPS * 2;
      [-0.58, 0, 0.58].forEach((x, i) => addJar(pieces, 'tall', x, y2, 0, pal[i % pal.length], 1.04, 0.42));
    }
  } else if (archetype === 1) {
    // STEPPED_PYRAMID on T6
    const centerY = 0.68;
    tables = [{ x: 0, y: 0, z: 0, w: 4.25, d: 1.6, model: 't6', shelves: [{ x: 0, y: centerY, w: 1.7, d: 1.56, internal: true }] }];
    [-1.44, 1.44].forEach((sx, si) => {
      if (difficulty === 'super_hard') addWaveBlock(pieces, sx, 0, 0, 0.54, 2);
      else addWoodBox(pieces, sx, 0, 0, 0.54, wVar, crateHp + 1);
      addJar(pieces, pick(['wide', 'round']), sx, 0.54 + EPS, 0, pal[si % pal.length], 0.54, 0.62);
      addJar(pieces, 'tall', sx, 1.08 + EPS * 2, 0, pal[(si + 1) % pal.length], 0.96, 0.42);
    });
    addWoodBeam(pieces, 0, centerY, 0, 1.48, 0.32, 0.54, wVar, crateHp + 1);
    const yc = centerY + 0.32 + EPS;
    [-0.44, 0, 0.44].forEach((x, i) => addColorBox(pieces, x, yc, 0, pal[i % pal.length], 0.44, cboxHp));
    addJar(pieces, 'round', -0.28, yc + 0.44 + EPS, 0, pal[2], 0.52, 0.52);
    addJar(pieces, 'round', 0.28, yc + 0.44 + EPS, 0, pal[3], 0.52, 0.52);
  } else if (archetype === 2) {
    // TWIN_TIER_OASIS on T3
    const upY = 0.95;
    tables = [{ x: 0, y: 0, z: 0, w: 4.2, d: 1.6, model: 't3', shelves: [{ x: 0, y: upY, w: 2.5, d: 1.08, internal: true }] }];
    [-1.66, 1.66].forEach((x, idx) => {
      addJar(pieces, 'wide', x, 0, 0, pal[idx % pal.length], 0.54, 0.62);
      addJar(pieces, 'tall', x, 0.54 + EPS, 0, pal[(idx + 2) % pal.length], 1.02, 0.42);
    });
    [-0.44, 0.44].forEach((x, i) => addJar(pieces, 'round', x, 0, 0, pal[i], 0.54, 0.54));
    for (let i = 0; i < 4; i++) addColorBox(pieces, -0.78 + i * 0.52, upY, 0, pal[i % pal.length], 0.48, cboxHp);
    addWoodBeam(pieces, 0, upY + 0.48 + EPS, 0, 2.02, 0.30, 0.52, wVar, crateHp + 1);
    [-0.48, 0.48].forEach((x, i) => addJar(pieces, pick(['classic', 'round']), x, upY + 0.78 + EPS * 2, 0, pal[i], 0.52, 0.50));
  } else if (archetype === 3) {
    // ARCH_SANCTUARY on T5 or T2
    const tblModel = env === 'alpine' || env === 'lagoon' ? 't5' : 't2';
    const upY = 1.24;
    tables = [{ x: 0, y: 0, z: 0, w: 4.2, d: 1.56, model: tblModel, shelves: [{ x: 0, y: upY, w: 2.2, d: 1.15, theme: tblModel === 't5' ? 'crystal' : 'sand_em' }] }];
    addJar(pieces, 'tall', -1.52, 0, 0, pal[0], 1.10, 0.46);
    addJar(pieces, 'tall', 1.52, 0, 0, pal[1], 1.10, 0.46);
    addWaveBlock(pieces, -0.78, 0, 0, 0.58, 2);
    addWaveBlock(pieces, 0.78, 0, 0, 0.58, 2);
    addAnchorPillar(pieces, -0.78, 0.58, 0, 0.36, 0.66, 0.56);
    addAnchorPillar(pieces, 0.78, 0.58, 0, 0.36, 0.66, 0.56);
    [-0.56, 0, 0.56].forEach((x, i) => addColorBox(pieces, x, upY, 0, pal[i % pal.length], 0.52, cboxHp));
    [-0.32, 0.32].forEach((x, i) => addJar(pieces, 'round', x, upY + 0.52 + EPS, 0, pal[(i + 2) % pal.length], 0.56, 0.56));
  } else if (archetype === 4) {
    // FORTRESS_MOSAIC (rainbow B1 wall framed by W1/W3 shutters!)
    tables = [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.55, model: pick(['t1', 't2', 't4']) }];
    const s = 0.48;
    const rows = difficulty === 'super_hard' ? 5 : 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 6; c++) {
        const x = (c - 2.5) * 0.51;
        if ((c === 0 || c === 5) && r % 2 === 0) addWoodBox(pieces, x, r * (s + EPS), 0, s, wVar, crateHp + 1);
        else addColorBox(pieces, x, r * (s + EPS), 0, pal[(r + c) % pal.length], s, r === 0 ? cboxHp + 1 : cboxHp);
      }
    }
    const yTop = rows * (s + EPS);
    [-1.02, 0, 1.02].forEach((x, i) => addJar(pieces, pick(J1_SHAPES), x, yTop, 0, pal[i % pal.length], 0.56, 0.50));
  } else {
    // CASCADE_TOWERS (paired asymmetric tall/wide J1 towers!)
    tables = [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.55, model: pick(['t1', 't4', 't5']) }];
    [-1.42, 0, 1.42].forEach((cx, ci) => {
      const towerH = ci === 1 ? 3 : (difficulty === 'super_hard' ? 3 : 2);
      let y = 0;
      addWoodBox(pieces, cx, y, 0, 0.54, ci === 1 ? 'w3' : 'w1', crateHp + 1);
      y += 0.54 + EPS;
      for (let r = 0; r < towerH; r++) {
        const sh = r === 0 ? 'wide' : r === 1 ? 'round' : 'classic';
        const jh = 0.54;
        addJar(pieces, sh, cx, y, 0, pal[(ci + r) % pal.length], jh, sh === 'wide' ? 0.68 : 0.52);
        y += jh + EPS;
      }
    });
    if (difficulty !== 'normal') {
      addWoodBeam(pieces, -0.71, 0, 0, 0.78, 0.36, 0.48, 'w1', 2);
      addWoodBeam(pieces, 0.71, 0, 0, 0.78, 0.36, 0.48, 'w1', 2);
    }
  }

  return finalizeLevel(lv, env, difficulty, tables, pieces);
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
    default: return generateProceduralLevel(lv);
  }
}

// EGYSMASH Arcade — 12 Handcrafted, Geometrically Exact, Rock-Solid Levels
// Mirrors the exact onboarding & progression cadence shown by the owner:
//   Lv 1 (oasis)  : 14-can Blue Wavy Pyramid (Spotlight Tap-to-Fire tutorial!)
//   Lv 2 (oasis)  : 7x7 = 49 Blue Wavy Can Wall w/ center diamond of front-facing cans
//   Lv 3 (oasis)  : 3-story hollow Blue Beams + stacked cans (Beto Builder loading card)
//   Lv 4 (lagoon) : New Item Unlocked: Color Box! 6x6 Rainbow Wall over freshwater ripples
//   Lv 5 (oasis)  : Twin-Table Red Bridge Citadel
//   Lv 6 (lagoon) : New Item Unlocked: Wooden Box! Diagonal wood beams + blue/green staircase
//   Lv 7 (oasis)  : 7x9 Artistic Diamond Lattice (green / wood / red)
//   Lv 8 (oasis)  : New Item Unlocked: Jam Jar! 5x5 fragile candy glass jars (yellow & purple)
//   Lv 9 (oasis)  : 7-row 28-jar Candy Glass Pyramid (support-knockout physics collapse!)
//   Lv 10 (beach) : Queen Nefertiti loading card! 8-col Cone-Top Pillar Frame + 6x6 mosaic
//   Lv 11 (beach) : Grand Dual-Deck Beach Castle (Cone-Tops + Wood Beams + Jam Jars + Color Boxes)
//   Lv 12 (lagoon): Royal Nile Lagoon Finale (Twin Sanctuaries + Glass Arches + Cone Spires)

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
    quoteEn: 'Solid oak beams! Aim for the weak spots!',
    quoteAr: 'عوارض خشب قوية! صوّب نحو نقاط الضعف!',
    bgGrad: 'linear-gradient(180deg, #ffaa52 0%, #e07234 100%)',
  },
  10: {
    img: './assets/arcade/hero_queen.jpg',
    nameEn: 'NEFERTITI',
    nameAr: 'نفرتيتي',
    quoteEn: 'Pyramids are off limits. Everything else? Smash!',
    quoteAr: 'الأهرامات خط أحمر! غير كده؟ سماش!',
    bgGrad: 'linear-gradient(180deg, #f5b623 0%, #d47b08 100%)',
  },
});

// Helper builders — zero vertical overlap (strictly exact resting Y heights on top of tableY = 0)
const EPS = 0.002;

function addCan(list, x, yBot, z = 0, faceForward = false) {
  const h = 0.64;
  list.push({
    kind: 'can',
    x,
    y: yBot + (faceForward ? 0.31 : h / 2) + EPS,
    z,
    w: 0.50,
    h: faceForward ? 0.62 : h,
    d: 0.50,
    rotX: faceForward ? Math.PI / 2 : 0,
    color: 'blue',
    mass: 1.0,
  });
}

function addConeCan(list, x, yBot, z = 0) {
  const h = 0.78;
  list.push({
    kind: 'coneCan',
    x,
    y: yBot + h / 2 + EPS,
    z,
    w: 0.50,
    h,
    d: 0.50,
    color: 'blue',
    mass: 0.9,
  });
}

function addColorBox(list, x, yBot, z = 0, color = 'blue', size = 0.56) {
  list.push({
    kind: 'colorBox',
    x,
    y: yBot + size / 2 + EPS,
    z,
    w: size,
    h: size,
    d: size,
    color,
    mass: 1.15,
  });
}

function addWoodBox(list, x, yBot, z = 0, size = 0.56) {
  list.push({
    kind: 'woodBox',
    x,
    y: yBot + size / 2 + EPS,
    z,
    w: size,
    h: size,
    d: size,
    color: 'wood',
    mass: 1.35,
  });
}

function addBeam(list, x, yBot, z = 0, lenX = 1.68, hY = 0.50, dZ = 0.54, material = 'color', color = 'blue', vertical = false) {
  list.push({
    kind: material === 'wood' ? 'woodBeam' : 'colorBeam',
    x,
    y: yBot + (vertical ? lenX : hY) / 2 + EPS,
    z,
    w: vertical ? hY : lenX,
    h: vertical ? lenX : hY,
    d: dZ,
    rotZ: vertical ? Math.PI / 2 : 0,
    color: material === 'wood' ? 'wood' : color,
    mass: Math.max(1.2, lenX * (material === 'wood' ? 1.15 : 0.95)),
  });
}

function addJamJar(list, x, yBot, z = 0, color = 'purple', size = 0.58) {
  list.push({
    kind: 'jamJar',
    x,
    y: yBot + size / 2 + EPS,
    z,
    w: size * 0.88,
    h: size,
    d: size * 0.88,
    color,
    mass: 0.95,
    breakableGlass: true,
    shatterSpeed: 5.0,
  });
}

// ==================== 12 HANDCRAFTED LEVELS ====================
function buildLevel1() {
  const pieces = [];
  const stepX = 0.54;
  const h = 0.64;
  // Row 0: 5 cans
  for (let i = -2; i <= 2; i++) addCan(pieces, i * stepX, 0, 0);
  // Row 1: 5 cans
  for (let i = -2; i <= 2; i++) addCan(pieces, i * stepX, h + EPS, 0);
  // Row 2: 3 cans
  for (let i = -1; i <= 1; i++) addCan(pieces, i * stepX, (h + EPS) * 2, 0);
  // Row 3: 1 top can
  addCan(pieces, 0, (h + EPS) * 3, 0);
  return {
    id: 1,
    env: 'oasis',
    balls: 30,
    tutorial: true,
    unlockItem: null,
    progressStep: 1, // 1/3 after winning
    tables: [{ x: 0, y: 0, z: 0, w: 3.1, d: 1.5, theme: 'wood' }],
    pieces,
  };
}

function buildLevel2() {
  const pieces = [];
  const cols = 7;
  const rows = 7;
  const stepX = 0.54;
  const rowH = 0.62;
  // Central diamond of front-facing circular cans matching image_7!
  const isDiamond = (r, c) => Math.abs(r - 3) + Math.abs(c - 3) <= 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * stepX;
      addCan(pieces, x, r * (rowH + EPS), 0, isDiamond(r, c));
    }
  }
  return {
    id: 2,
    env: 'oasis',
    balls: 29,
    tutorial: false,
    unlockItem: null,
    progressStep: 2, // 2/3 after winning
    tables: [{ x: 0, y: 0, z: 0, w: 4.15, d: 1.5, theme: 'wood' }],
    pieces,
  };
}

function buildLevel3() {
  const pieces = [];
  const bh = 0.48;
  const ch = 0.64;
  // Floor 0: two long blue beams spanning left-to-right
  addBeam(pieces, -0.96, 0, 0, 1.84, bh, 0.54, 'color', 'blue');
  addBeam(pieces, 0.96, 0, 0, 1.84, bh, 0.54, 'color', 'blue');
  // Floor 1: 4 vertical double-can columns
  let y = bh + EPS;
  [-1.62, -0.54, 0.54, 1.62].forEach((x) => {
    addCan(pieces, x, y, 0);
    addCan(pieces, x, y + ch + EPS, 0);
  });
  // Floor 2: 3 horizontal blue beams bridging the columns
  y += (ch + EPS) * 2;
  addBeam(pieces, -1.08, y, 0, 1.56, bh, 0.54, 'color', 'blue');
  addBeam(pieces, 1.08, y, 0, 1.56, bh, 0.54, 'color', 'blue');
  addBeam(pieces, 0, y + bh + EPS, 0, 1.24, bh, 0.54, 'color', 'blue');
  // Floor 3: twin outer stacks + roof beam on left!
  y += bh + EPS;
  addCan(pieces, -1.48, y, 0);
  addCan(pieces, -1.48, y + ch + EPS, 0);
  addCan(pieces, 1.48, y, 0);
  addCan(pieces, 1.48, y + ch + EPS, 0);
  addBeam(pieces, -0.98, y + (ch + EPS) * 2, 0, 1.58, bh, 0.54, 'color', 'blue');
  return {
    id: 3,
    env: 'oasis',
    balls: 27,
    tutorial: false,
    unlockItem: null,
    progressStep: 3, // 3/3 glowing crown!
    tables: [{ x: 0, y: 0, z: 0, w: 4.1, d: 1.5, theme: 'wood' }],
    pieces,
  };
}

function buildLevel4() {
  const pieces = [];
  const rowColors = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
  const s = 0.54;
  const stepX = 0.56;
  rowColors.forEach((color, r) => {
    for (let c = 0; c < 6; c++) {
      addColorBox(pieces, (c - 2.5) * stepX, r * (s + EPS), 0, color, s);
    }
  });
  return {
    id: 4,
    env: 'lagoon',
    balls: 25,
    tutorial: false,
    unlockItem: 'colorBox',
    progressStep: 1,
    tables: [{ x: 0, y: 0, z: 0, w: 3.7, d: 1.5, theme: 'purple' }],
    pieces,
  };
}

function buildLevel5() {
  const pieces = [];
  const s = 0.52;
  const bh = 0.44;
  // Twin-table bridge citadel (batch 2 image_3!)
  [-1.55, 1.55].forEach((tx, side) => {
    const isLeft = side === 0;
    const outerCol = isLeft ? 'purple' : 'purple';
    const midCol = isLeft ? 'orange' : 'orange';
    const inCol = isLeft ? 'green' : 'green';
    // Outer purple stack (6 high)
    for (let r = 0; r < 6; r++) addColorBox(pieces, tx + (isLeft ? -0.58 : 0.58), r * (s + EPS), 0, outerCol, s);
    // Mid orange stack (3 left / 6 right)
    for (let r = 0; r < (isLeft ? 3 : 6); r++) addColorBox(pieces, tx + (isLeft ? -0.02 : 0.02), r * (s + EPS), 0, midCol, s);
    // Inner green stack (5 high)
    for (let r = 0; r < 6; r++) addColorBox(pieces, tx + (isLeft ? 0.54 : -0.54), r * (s + EPS), 0, inCol, s);
  });
  // Central red bridge linking the two tables cleanly!
  addColorBox(pieces, -0.52, 0, 0, 'red', s);
  addColorBox(pieces, 0.52, 0, 0, 'red', s);
  addBeam(pieces, 0, s + EPS, 0, 1.58, bh, 0.52, 'color', 'red');
  addColorBox(pieces, -0.52, s + bh + EPS * 2, 0, 'red', s);
  addColorBox(pieces, 0.52, s + bh + EPS * 2, 0, 'red', s);
  return {
    id: 5,
    env: 'oasis',
    balls: 24,
    tutorial: false,
    unlockItem: null,
    progressStep: 2,
    tables: [
      { x: -1.55, y: 0, z: 0, w: 1.9, d: 1.4, theme: 'wood' },
      { x: 1.55, y: 0, z: 0, w: 1.9, d: 1.4, theme: 'wood' },
    ],
    pieces,
  };
}

function buildLevel6() {
  const pieces = [];
  const s = 0.52;
  const rows = 8;
  // Exact diagonal staircase combining wooden beams + green/blue color boxes (batch 2 image_5!)
  for (let r = 0; r < rows; r++) {
    const y = r * (s + EPS);
    const diagCol = rows - 1 - r; // moves right -> left upward
    for (let c = 0; c < 6; c++) {
      const x = (c - 2.5) * 0.54;
      if (c === diagCol) {
        addColorBox(pieces, x, y, 0, 'blue', s);
      } else if (c === diagCol - 1 || (r >= 2 && c === diagCol + 1)) {
        addColorBox(pieces, x, y, 0, r % 2 === 0 ? 'blue' : 'green', s);
      } else if (c === 0 && diagCol >= 2) {
        // Group wooden beam spans cleanly outside diagonal
      } else {
        // Filled by wood beams below
      }
    }
    // Left wood block/beam before diagonal
    const leftCount = Math.max(0, diagCol - 1);
    if (leftCount === 1) {
      addWoodBox(pieces, (-2.5) * 0.54, y, 0, s);
    } else if (leftCount >= 2) {
      const wLen = leftCount * 0.54 - 0.02;
      const cx = ((-2.5) + (leftCount - 1) / 2 - 0.0) * 0.54;
      addBeam(pieces, cx, y, 0, wLen, s, 0.52, 'wood', 'wood');
    }
    // Right wood block/beam after diagonal
    const rightStart = diagCol + (r >= 2 ? 2 : 1);
    const rightCount = Math.max(0, 6 - rightStart);
    if (rightCount === 1) {
      addWoodBox(pieces, (rightStart - 2.5) * 0.54, y, 0, s);
    } else if (rightCount >= 2) {
      const wLen = rightCount * 0.54 - 0.02;
      const cx = ((rightStart + (rightCount - 1) / 2) - 2.5) * 0.54;
      addBeam(pieces, cx, y, 0, wLen, s, 0.52, 'wood', 'wood');
    }
  }
  return {
    id: 6,
    env: 'lagoon',
    balls: 25,
    tutorial: false,
    unlockItem: 'woodBox',
    progressStep: 3,
    tables: [{ x: 0, y: 0, z: 0, w: 3.6, d: 1.5, theme: 'wood' }],
    pieces,
  };
}

function buildLevel7() {
  const pieces = [];
  // Artistic 7x9 lattice mosaic (batch 2 image_7!)
  const pattern = [
    'GGRWRGG',
    'GGWRWGG',
    'GWGRGWG',
    'GWRGRWG',
    'RWGWGRW',
    'GWRGRWG',
    'GWRGRWG',
    'GGWRWGG',
    'GGWRWGG',
  ].reverse();
  const s = 0.49;
  const stepX = 0.51;
  pattern.forEach((rowStr, r) => {
    for (let c = 0; c < rowStr.length; c++) {
      const ch = rowStr[c];
      const x = (c - 3) * stepX;
      if (ch === 'W') addWoodBox(pieces, x, r * (s + EPS), 0, s);
      else if (ch === 'R') addColorBox(pieces, x, r * (s + EPS), 0, 'red', s);
      else addColorBox(pieces, x, r * (s + EPS), 0, 'green', s);
    }
  });
  return {
    id: 7,
    env: 'oasis',
    balls: 30,
    tutorial: false,
    unlockItem: null,
    progressStep: 1,
    tables: [{ x: 0, y: 0, z: 0, w: 3.9, d: 1.5, theme: 'wood' }],
    pieces,
  };
}

function buildLevel8() {
  const pieces = [];
  // 5x5 Candy Glass Jam Jar Wall (golden-yellow outer + purple center — batch 4 image_2!)
  const jh = 0.60;
  const stepX = 0.56;
  const grid = [
    ['Y', 'Y', 'Y', 'Y', 'Y'],
    ['P', 'P', 'P', 'P', 'P'],
    ['Y', 'P', 'P', 'P', 'Y'],
    ['Y', 'P', 'P', 'P', 'Y'],
    ['Y', 'Y', 'Y', 'Y', 'Y'],
  ];
  grid.forEach((row, r) => {
    row.forEach((ch, c) => {
      const x = (c - 2) * stepX;
      addJamJar(pieces, x, r * (jh + EPS), 0, ch === 'P' ? 'purple' : 'yellow', jh);
    });
  });
  return {
    id: 8,
    env: 'oasis',
    balls: 23,
    tutorial: false,
    unlockItem: 'jamJar',
    progressStep: 2,
    tables: [{ x: 0, y: 0, z: 0, w: 3.25, d: 1.5, theme: 'wood' }],
    pieces,
  };
}

function buildLevel9() {
  const pieces = [];
  // 7-Row 28-Jar Candy Glass Pyramid (batch 4 image_4..7!)
  const jh = 0.58;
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
  const cmap = { P: 'purple', B: 'blue', Y: 'yellow', R: 'red' };
  rows.forEach((row, r) => {
    const startX = -((row.length - 1) * stepX) / 2;
    row.forEach((ch, i) => {
      addJamJar(pieces, startX + i * stepX, r * (jh + EPS), 0, cmap[ch], jh);
    });
  });
  return {
    id: 9,
    env: 'oasis',
    balls: 24,
    tutorial: false,
    unlockItem: null,
    progressStep: 3,
    tables: [{ x: 0, y: 0, z: 0, w: 4.2, d: 1.5, theme: 'wood' }],
    pieces,
  };
}

function buildLevel10() {
  const pieces = [];
  // Alexandria Beach! 8-column Cone-Top Wavy Pillar Frame enclosing 6x6 Mosaic (beach image_3 — 100% STATIC rock-solid!)
  const stepX = 0.52;
  const s = 0.49;
  const ch = 0.52;
  // Base row of 8 sturdy flat blue cans
  for (let c = 0; c < 8; c++) {
    addCan(pieces, (c - 3.5) * stepX, 0, 0);
  }
  const baseTop = 0.64 + EPS;
  // Outer left & right columns of stacked cans capped with Cone-Tops!
  [0, 7].forEach((c) => {
    const x = (c - 3.5) * stepX;
    let y = baseTop;
    for (let r = 0; r < 5; r++) {
      addCan(pieces, x, y, 0);
      y += 0.64 + EPS;
    }
    addConeCan(pieces, x, y, 0);
  });
  // Inner 6x6 color mosaic (blue border -> red ring -> 2x2 yellow heart!)
  const innerColors = [
    ['blue', 'blue', 'blue', 'blue', 'blue', 'blue'],
    ['blue', 'red', 'red', 'red', 'red', 'blue'],
    ['blue', 'red', 'yellow', 'yellow', 'red', 'blue'],
    ['blue', 'red', 'yellow', 'yellow', 'red', 'blue'],
    ['blue', 'red', 'red', 'red', 'red', 'blue'],
    ['blue', 'blue', 'blue', 'blue', 'blue', 'blue'],
  ];
  innerColors.forEach((row, r) => {
    row.forEach((col, c) => {
      addColorBox(pieces, (c + 1 - 3.5) * stepX, baseTop + r * (s + EPS), 0, col, s);
    });
  });
  // Crown the 6 inner columns with Cone-Top wavy caps!
  const capY = baseTop + innerColors.length * (s + EPS);
  for (let c = 1; c <= 6; c++) {
    addConeCan(pieces, (c - 3.5) * stepX, capY, 0);
  }
  return {
    id: 10,
    env: 'beach',
    balls: 20,
    tutorial: false,
    unlockItem: null,
    progressStep: 1,
    tables: [{ x: 0, y: 0, z: 0, w: 4.5, d: 1.55, theme: 'purple' }],
    pieces,
  };
}

function buildLevel11() {
  const pieces = [];
  // Grand Dual-Deck Beach Castle (Wood Beams + Jam Jars + Color Boxes + Cone Spires!)
  const s = 0.50;
  const bh = 0.42;
  const jh = 0.56;
  // Base supporting wood crates + center glass jam jars
  [-1.65, -1.10, 1.10, 1.65].forEach((x) => addWoodBox(pieces, x, 0, 0, s));
  [-0.54, 0, 0.54].forEach((x, i) => addJamJar(pieces, x, 0, 0, ['purple', 'red', 'purple'][i], jh));
  let y = Math.max(s, jh) + EPS;
  // Twin wooden lintels spanning left & right
  addBeam(pieces, -1.08, y, 0, 1.98, bh, 0.54, 'wood', 'wood');
  addBeam(pieces, 1.08, y, 0, 1.98, bh, 0.54, 'wood', 'wood');
  y += bh + EPS;
  // Middle rainbow layer + glass guards
  [-1.55, -0.52, 0.52, 1.55].forEach((x, i) => addColorBox(pieces, x, y, 0, ['orange', 'green', 'green', 'orange'][i], s));
  [-1.04, 1.04].forEach((x) => addJamJar(pieces, x, y, 0, 'blue', jh));
  addJamJar(pieces, 0, y, 0, 'yellow', jh);
  y += Math.max(s, jh) + EPS;
  // Upper wood lintel
  addBeam(pieces, 0, y, 0, 3.05, bh, 0.54, 'wood', 'wood');
  y += bh + EPS;
  // Top crown spires
  [-1.06, 1.06].forEach((x) => addConeCan(pieces, x, y, 0));
  addColorBox(pieces, -0.46, y, 0, 'red', s);
  addColorBox(pieces, 0.46, y, 0, 'red', s);
  addJamJar(pieces, 0, y + s + EPS, 0, 'purple', jh);
  return {
    id: 11,
    env: 'beach',
    balls: 24,
    tutorial: false,
    unlockItem: null,
    progressStep: 2,
    tables: [{ x: 0, y: 0, z: 0, w: 4.35, d: 1.55, theme: 'wood' }],
    pieces,
  };
}

function buildLevel12() {
  const pieces = [];
  // Royal Nile Lagoon Finale — Twin Sanctuaries + Glass Arches + Cone Spires!
  const s = 0.50;
  const bh = 0.42;
  const jh = 0.56;
  [-1.52, 1.52].forEach((tx) => {
    addJamJar(pieces, tx - 0.54, 0, 0, 'purple', jh);
    addJamJar(pieces, tx + 0.54, 0, 0, 'blue', jh);
    addWoodBox(pieces, tx, 0, 0, s);
    let y = jh + EPS;
    addBeam(pieces, tx, y, 0, 1.66, bh, 0.54, 'wood', 'wood');
    y += bh + EPS;
    addColorBox(pieces, tx - 0.34, y, 0, 'green', s);
    addColorBox(pieces, tx + 0.34, y, 0, 'orange', s);
    y += s + EPS;
    addJamJar(pieces, tx, y, 0, 'red', jh);
    addConeCan(pieces, tx - 0.58, y, 0);
    addConeCan(pieces, tx + 0.58, y, 0);
  });
  // Central lagoon glass & rainbow bridge
  addBeam(pieces, 0, 0, 0, 1.15, bh, 0.52, 'color', 'purple');
  addJamJar(pieces, -0.32, bh + EPS, 0, 'yellow', jh);
  addJamJar(pieces, 0.32, bh + EPS, 0, 'yellow', jh);
  addColorBox(pieces, 0, bh + jh + EPS * 2, 0, 'red', s);
  return {
    id: 12,
    env: 'lagoon',
    balls: 26,
    tutorial: false,
    unlockItem: null,
    progressStep: 3,
    tables: [
      { x: -1.52, y: 0, z: 0, w: 1.95, d: 1.5, theme: 'purple' },
      { x: 1.52, y: 0, z: 0, w: 1.95, d: 1.5, theme: 'purple' },
      { x: 0, y: 0, z: 0, w: 1.25, d: 1.5, theme: 'purple' },
    ],
    pieces,
  };
}

function addJarScaled(list, kind, x, yBot, z, color, h, w = 0.52, mass = 1.35) {
  list.push({
    kind,
    x,
    y: yBot + h / 2 + EPS,
    z,
    w,
    h,
    d: w,
    color,
    mass,
  });
}

function addHalfCan(list, x, yBot, z = 0, h = 0.58) {
  list.push({
    kind: 'can',
    x,
    y: yBot + h / 2 + EPS,
    z,
    w: 0.52,
    h,
    d: 0.52,
    rotX: 0,
    color: 'blue',
    mass: 0.72,
  });
}

function buildLevel13() {
  const pieces = [];
  const stepX = 0.56;
  // Exact flush 3-tier alpine glass palace inspired by user's showcase!
  // Tier 0 (0.00 -> 1.16)
  for (let c = 0; c < 7; c++) {
    const x = (c - 3) * stepX;
    if (c % 2 === 0) {
      addJarScaled(pieces, 'jarTall', x, 0, 0, 'pink', 1.16, 0.52, 1.45);
    } else {
      addJarScaled(pieces, 'jamJar', x, 0, 0, 'pink', 0.56, 0.52, 1.15);
      addHalfCan(pieces, x, 0.56 + EPS, 0, 0.598);
    }
  }
  // Tier 1 (1.16 -> 2.88)
  const y1 = 1.16 + EPS * 2;
  for (let c = 0; c < 7; c++) {
    const x = (c - 3) * stepX;
    if (c % 2 === 1) {
      addJarScaled(pieces, 'jarPillar', x, y1, 0, 'purple', 1.72, 0.52, 1.95);
    } else {
      addHalfCan(pieces, x, y1, 0, 0.56);
      addColorBox(pieces, x, y1 + 0.56 + EPS, 0, 'sky', 0.58);
      addHalfCan(pieces, x, y1 + 0.56 + 0.58 + EPS * 2, 0, 0.576);
    }
  }
  // Tier 2 (2.88 -> 4.04)
  const y2 = y1 + 1.72 + EPS * 2;
  for (let c = 0; c < 7; c++) {
    const x = (c - 3) * stepX;
    if (c % 2 === 0) {
      addJarScaled(pieces, 'jarTall', x, y2, 0, 'pink', 1.16, 0.52, 1.45);
    } else {
      addHalfCan(pieces, x, y2, 0, 0.58);
      addJarScaled(pieces, 'jamJar', x, y2 + 0.58 + EPS, 0, 'pink', 0.578, 0.52, 1.15);
    }
  }
  return {
    id: 13,
    env: 'alpine',
    balls: 27,
    tutorial: false,
    unlockItem: null,
    progressStep: 1,
    tables: [{ x: 0, y: 0, z: 0, w: 4.18, d: 1.52, theme: 'wood' }],
    pieces,
  };
}

export const TOTAL_ARCADE_LEVELS = 13;

export function getArcadeLevel(num) {
  const lv = Math.max(1, Math.floor(num || 1));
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
    default: {
      // Seamlessly cycle vibrant handcrafted architectures past Lv 13!
      const wrapped = ((lv - 4) % 10) + 4;
      const base = getArcadeLevel(wrapped);
      return { ...base, id: lv, unlockItem: null, balls: Math.max(18, base.balls - 1) };
    }
  }
}

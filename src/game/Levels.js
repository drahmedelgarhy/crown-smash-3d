// 12 hand-crafted levels + procedural master generator for Level 13+
// Every stack coordinate uses exact non-overlapping bottom-up placement for rock-solid physics!

const COLORS = ['red', 'blue', 'yellow', 'purple', 'green', 'orange'];

function buildPyramid(rows, baseY = 0, z = 0, radius = 0.36, h = 0.72, colorOffset = 0) {
  const pieces = [];
  const gapX = radius * 2.12;
  for (let row = 0; row < rows; row++) {
    const count = rows - row;
    const startX = -((count - 1) * gapX) / 2;
    const y = baseY + row * h + h / 2 + 0.004;
    for (let i = 0; i < count; i++) {
      pieces.push({
        kind: 'canister',
        x: startX + i * gapX,
        y,
        z,
        radius,
        height: h,
        color: COLORS[(row + i + colorOffset) % COLORS.length],
      });
    }
  }
  return pieces;
}

function buildColumn(x, z, tiers, baseY = 0, radius = 0.35, h = 0.76, colors = ['red', 'yellow', 'purple', 'blue']) {
  const pieces = [];
  for (let i = 0; i < tiers; i++) {
    pieces.push({
      kind: 'canister',
      x,
      y: baseY + i * h + h / 2 + 0.004,
      z,
      radius,
      height: h,
      color: colors[i % colors.length],
    });
  }
  return pieces;
}

export const HANDCRAFTED_LEVELS = [
  // LEVEL 1 — Sunny Royal Warmup (instant satisfaction!)
  {
    id: 1,
    name: 'Royal Warmup',
    balls: 12,
    theme: 'meadow',
    superHard: false,
    tables: [{ x: 0, y: 0, z: 0, width: 5.4, depth: 2.2, doubleDeck: false }],
    obstacles: [],
    pieces: [
      ...buildPyramid(5, 0, 0, 0.37, 0.72, 0),
    ],
  },

  // LEVEL 2 — TNT Twin Towers
  {
    id: 2,
    name: 'Blast Towers',
    balls: 12,
    theme: 'meadow',
    superHard: false,
    tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.3, doubleDeck: false }],
    obstacles: [],
    pieces: [
      ...buildColumn(-1.85, 0, 4, 0, 0.36, 0.78, ['blue', 'yellow', 'red', 'purple']),
      ...buildColumn(-0.98, 0, 3, 0, 0.36, 0.78, ['purple', 'red', 'yellow']),
      ...buildColumn(0.98, 0, 3, 0, 0.36, 0.78, ['purple', 'red', 'yellow']),
      ...buildColumn(1.85, 0, 4, 0, 0.36, 0.78, ['blue', 'yellow', 'red', 'purple']),
      // Center explosive barrel + crown block cap!
      { kind: 'tnt', x: 0, y: 0.45, z: 0.05, radius: 0.42, height: 0.88 },
      { kind: 'crownBlock', x: 0, y: 1.28, z: 0.05, w: 0.92, h: 0.76, d: 0.76, hp: 2 },
      { kind: 'canister', x: 0, y: 2.04, z: 0.05, radius: 0.36, height: 0.72, color: 'yellow' },
    ],
  },

  // LEVEL 3 — The Swinging Crown Hammer (Signature Royal Smash Experience!)
  {
    id: 3,
    name: 'Hammer Trial',
    balls: 15,
    theme: 'meadow',
    superHard: false,
    tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.3, doubleDeck: false }],
    obstacles: [
      { kind: 'hammer', pivotX: 0, pivotY: 7.55, z: 1.78, armLength: 5.4, maxAngle: 0.68, speed: 1.45 },
    ],
    pieces: [
      // Back wall of blue crown blocks
      { kind: 'crownBlock', x: -1.7, y: 0.44, z: -0.35, w: 0.95, h: 0.86, d: 0.74, hp: 2 },
      { kind: 'crownBlock', x: -0.6, y: 0.44, z: -0.35, w: 0.95, h: 0.86, d: 0.74, hp: 2 },
      { kind: 'crownBlock', x: 0.6, y: 0.44, z: -0.35, w: 0.95, h: 0.86, d: 0.74, hp: 2 },
      { kind: 'crownBlock', x: 1.7, y: 0.44, z: -0.35, w: 0.95, h: 0.86, d: 0.74, hp: 2 },
      // Colorful canisters stacked on top & in front
      ...buildPyramid(4, 0.88, -0.35, 0.36, 0.72, 1),
      ...buildColumn(-1.55, 0.48, 2, 0, 0.34, 0.72, ['red', 'yellow']),
      ...buildColumn(1.55, 0.48, 2, 0, 0.34, 0.72, ['red', 'yellow']),
      { kind: 'tnt', x: 0, y: 0.44, z: 0.52, radius: 0.4, height: 0.86 },
    ],
  },

  // LEVEL 4 — Domino Cascade
  {
    id: 4,
    name: 'Domino Cascade',
    balls: 14,
    theme: 'meadow',
    superHard: false,
    tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.3, doubleDeck: false }],
    obstacles: [],
    pieces: [
      ...buildColumn(-2.2, 0, 5, 0, 0.34, 0.74, ['red', 'yellow', 'blue', 'purple', 'green']),
      ...buildColumn(-1.1, 0, 4, 0, 0.34, 0.74, ['purple', 'orange', 'yellow', 'red']),
      { kind: 'tnt', x: 0, y: 0.44, z: 0, radius: 0.42, height: 0.86 },
      { kind: 'canister', x: 0, y: 1.24, z: 0, radius: 0.36, height: 0.72, color: 'yellow' },
      { kind: 'canister', x: 0, y: 1.97, z: 0, radius: 0.36, height: 0.72, color: 'red' },
      ...buildColumn(1.1, 0, 4, 0, 0.34, 0.74, ['purple', 'orange', 'yellow', 'red']),
      ...buildColumn(2.2, 0, 5, 0, 0.34, 0.74, ['blue', 'green', 'yellow', 'purple', 'red']),
    ],
  },

  // LEVEL 5 — SUPER HARD! Sunset Citadel Fortress (Double-Deck Table + Hammer + Crown Wall)
  {
    id: 5,
    name: 'Citadel Fortress',
    balls: 18,
    theme: 'sunset',
    superHard: true,
    tables: [{ x: 0, y: 0, z: 0, width: 6.0, depth: 2.5, doubleDeck: true }],
    obstacles: [
      { kind: 'hammer', pivotX: 0, pivotY: 7.6, z: 1.85, armLength: 5.4, maxAngle: 0.72, speed: 1.65 },
    ],
    pieces: [
      // Bottom crown-block bunker row
      { kind: 'crownBlock', x: -2.0, y: 0.45, z: -0.2, w: 0.92, h: 0.88, d: 0.78, hp: 2 },
      { kind: 'crownBlock', x: -1.0, y: 0.45, z: -0.2, w: 0.92, h: 0.88, d: 0.78, hp: 2 },
      { kind: 'crownBlock', x: 0.0, y: 0.45, z: -0.2, w: 0.92, h: 0.88, d: 0.78, hp: 2 },
      { kind: 'crownBlock', x: 1.0, y: 0.45, z: -0.2, w: 0.92, h: 0.88, d: 0.78, hp: 2 },
      { kind: 'crownBlock', x: 2.0, y: 0.45, z: -0.2, w: 0.92, h: 0.88, d: 0.78, hp: 2 },

      // Second tier: TNT core flanked by crown blocks
      { kind: 'crownBlock', x: -1.5, y: 1.34, z: -0.2, w: 0.92, h: 0.86, d: 0.76, hp: 2 },
      { kind: 'tnt', x: 0.0, y: 1.35, z: -0.2, radius: 0.42, height: 0.88 },
      { kind: 'crownBlock', x: 1.5, y: 1.34, z: -0.2, w: 0.92, h: 0.86, d: 0.76, hp: 2 },

      // Tall upper canister spires!
      ...buildColumn(-1.5, -0.2, 3, 1.79, 0.35, 0.74, ['purple', 'yellow', 'red']),
      ...buildColumn(0.0, -0.2, 3, 1.81, 0.35, 0.74, ['red', 'yellow', 'blue']),
      ...buildColumn(1.5, -0.2, 3, 1.79, 0.35, 0.74, ['purple', 'yellow', 'red']),

      // Front glossy toy guard row
      ...buildColumn(-2.1, 0.65, 2, 0, 0.33, 0.68, ['yellow', 'blue']),
      ...buildColumn(-0.8, 0.65, 2, 0, 0.33, 0.68, ['red', 'orange']),
      ...buildColumn(0.8, 0.65, 2, 0, 0.33, 0.68, ['red', 'orange']),
      ...buildColumn(2.1, 0.65, 2, 0, 0.33, 0.68, ['yellow', 'blue']),
    ],
  },

  // LEVEL 6 — Moving Golden Shield
  {
    id: 6,
    name: 'Royal Guard',
    balls: 15,
    theme: 'meadow',
    superHard: false,
    tables: [{ x: 0, y: 0, z: 0, width: 5.8, depth: 2.3, doubleDeck: false }],
    obstacles: [
      { kind: 'shield', y: 1.85, z: 1.55, rangeX: 2.15, speed: 1.7, w: 1.55, h: 1.0 },
    ],
    pieces: [
      ...buildPyramid(5, 0, -0.1, 0.36, 0.72, 2),
      { kind: 'tnt', x: -1.9, y: 0.44, z: 0.5, radius: 0.4, height: 0.86 },
      { kind: 'tnt', x: 1.9, y: 0.44, z: 0.5, radius: 0.4, height: 0.86 },
    ],
  },

  // LEVEL 7 — Twin Tables
  {
    id: 7,
    name: 'Twin Tables',
    balls: 15,
    theme: 'meadow',
    superHard: false,
    tables: [
      { x: -1.85, y: 0.1, z: 0, width: 2.6, depth: 2.1, doubleDeck: false },
      { x: 1.85, y: 0.1, z: 0, width: 2.6, depth: 2.1, doubleDeck: false },
    ],
    obstacles: [],
    pieces: [
      ...buildColumn(-2.45, 0, 4, 0.1, 0.34, 0.74, ['red', 'yellow', 'purple', 'blue']),
      ...buildColumn(-1.25, 0, 4, 0.1, 0.34, 0.74, ['blue', 'green', 'yellow', 'red']),
      { kind: 'tnt', x: -1.85, y: 0.54, z: 0.45, radius: 0.38, height: 0.84 },
      ...buildColumn(1.25, 0, 4, 0.1, 0.34, 0.74, ['purple', 'orange', 'yellow', 'red']),
      ...buildColumn(2.45, 0, 4, 0.1, 0.34, 0.74, ['green', 'blue', 'red', 'yellow']),
      { kind: 'tnt', x: 1.85, y: 0.54, z: 0.45, radius: 0.38, height: 0.84 },
    ],
  },

  // LEVEL 8 — Crown Archway
  {
    id: 8,
    name: 'Crown Archway',
    balls: 16,
    theme: 'meadow',
    superHard: false,
    tables: [{ x: 0, y: 0, z: 0, width: 6.0, depth: 2.3, doubleDeck: false }],
    obstacles: [
      { kind: 'hammer', pivotX: 0, pivotY: 7.6, z: 1.75, armLength: 5.1, maxAngle: 0.62, speed: 1.75 },
    ],
    pieces: [
      // Left & right crown block pillars
      { kind: 'crownBlock', x: -2.0, y: 0.44, z: 0, w: 0.9, h: 0.86, d: 0.8, hp: 2 },
      { kind: 'crownBlock', x: -2.0, y: 1.32, z: 0, w: 0.9, h: 0.86, d: 0.8, hp: 2 },
      { kind: 'crownBlock', x: -2.0, y: 2.2, z: 0, w: 0.9, h: 0.86, d: 0.8, hp: 2 },
      { kind: 'crownBlock', x: 2.0, y: 0.44, z: 0, w: 0.9, h: 0.86, d: 0.8, hp: 2 },
      { kind: 'crownBlock', x: 2.0, y: 1.32, z: 0, w: 0.9, h: 0.86, d: 0.8, hp: 2 },
      { kind: 'crownBlock', x: 2.0, y: 2.2, z: 0, w: 0.9, h: 0.86, d: 0.8, hp: 2 },
      // Inner colorful stacks
      ...buildColumn(-0.85, 0, 4, 0, 0.36, 0.74, ['yellow', 'red', 'purple', 'blue']),
      ...buildColumn(0.85, 0, 4, 0, 0.36, 0.74, ['blue', 'purple', 'red', 'yellow']),
      { kind: 'tnt', x: 0, y: 0.44, z: 0, radius: 0.42, height: 0.86 },
      { kind: 'canister', x: -2.0, y: 3.01, z: 0, radius: 0.36, height: 0.74, color: 'yellow' },
      { kind: 'canister', x: 2.0, y: 3.01, z: 0, radius: 0.36, height: 0.74, color: 'yellow' },
    ],
  },

  // LEVEL 9 — Shielded Vault
  {
    id: 9,
    name: 'Vault Breaker',
    balls: 16,
    theme: 'meadow',
    superHard: false,
    tables: [{ x: 0, y: 0, z: 0, width: 6.0, depth: 2.4, doubleDeck: true }],
    obstacles: [
      { kind: 'shield', y: 2.5, z: 1.45, rangeX: 2.2, speed: 1.9, w: 1.5, h: 0.95 },
      { kind: 'shield', y: 1.0, z: 1.45, rangeX: -2.2, speed: 1.9, w: 1.5, h: 0.95 },
    ],
    pieces: [
      { kind: 'crownBlock', x: -1.5, y: 0.44, z: 0.25, w: 0.92, h: 0.86, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: -0.5, y: 0.44, z: 0.25, w: 0.92, h: 0.86, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: 0.5, y: 0.44, z: 0.25, w: 0.92, h: 0.86, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: 1.5, y: 0.44, z: 0.25, w: 0.92, h: 0.86, d: 0.76, hp: 2 },
      ...buildPyramid(4, 0.88, 0.25, 0.36, 0.72, 3),
      { kind: 'tnt', x: -1.0, y: 0.44, z: -0.55, radius: 0.4, height: 0.86 },
      { kind: 'tnt', x: 1.0, y: 0.44, z: -0.55, radius: 0.4, height: 0.86 },
    ],
  },

  // LEVEL 10 — SUPER HARD! GRAND ROYAL SMASH (Direct homage to Level 309 in your video!)
  {
    id: 10,
    name: 'Grand Royal Smash',
    balls: 20,
    theme: 'sunset',
    superHard: true,
    tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.6, doubleDeck: true }],
    obstacles: [
      { kind: 'hammer', pivotX: 0, pivotY: 7.75, z: 1.85, armLength: 5.45, maxAngle: 0.76, speed: 1.85 },
    ],
    pieces: [
      // Back massive blue Crown Block Cathedral Wall
      { kind: 'crownBlock', x: -2.2, y: 0.45, z: -0.45, w: 0.96, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: -1.1, y: 0.45, z: -0.45, w: 0.96, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: 0.0, y: 0.45, z: -0.45, w: 0.96, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: 1.1, y: 0.45, z: -0.45, w: 0.96, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: 2.2, y: 0.45, z: -0.45, w: 0.96, h: 0.88, d: 0.76, hp: 2 },

      { kind: 'crownBlock', x: -2.2, y: 1.35, z: -0.45, w: 0.96, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: 2.2, y: 1.35, z: -0.45, w: 0.96, h: 0.88, d: 0.76, hp: 2 },

      // High purple/red/yellow canister spires rising behind
      ...buildColumn(-2.2, -0.45, 3, 1.81, 0.36, 0.78, ['purple', 'yellow', 'blue']),
      ...buildColumn(-1.1, -0.45, 4, 0.91, 0.36, 0.78, ['purple', 'red', 'yellow', 'purple']),
      ...buildColumn(0.0, -0.45, 4, 0.91, 0.36, 0.78, ['yellow', 'red', 'purple', 'yellow']),
      ...buildColumn(1.1, -0.45, 4, 0.91, 0.36, 0.78, ['purple', 'red', 'yellow', 'purple']),
      ...buildColumn(2.2, -0.45, 3, 1.81, 0.36, 0.78, ['purple', 'yellow', 'blue']),

      // Foreground festive canister pyramid + TNT cores
      ...buildColumn(-1.85, 0.55, 2, 0, 0.35, 0.68, ['yellow', 'blue']),
      ...buildColumn(-0.92, 0.55, 2, 0, 0.35, 0.68, ['red', 'orange']),
      { kind: 'tnt', x: 0, y: 0.45, z: 0.55, radius: 0.42, height: 0.88 },
      ...buildColumn(0.92, 0.55, 2, 0, 0.35, 0.68, ['red', 'orange']),
      ...buildColumn(1.85, 0.55, 2, 0, 0.35, 0.68, ['yellow', 'blue']),
    ],
  },

  // LEVEL 11 — Twin Spires & Pendulum
  {
    id: 11,
    name: 'Skyline Spires',
    balls: 17,
    theme: 'meadow',
    superHard: false,
    tables: [
      { x: -1.9, y: 0, z: 0, width: 2.5, depth: 2.2, doubleDeck: true },
      { x: 1.9, y: 0, z: 0, width: 2.5, depth: 2.2, doubleDeck: true },
    ],
    obstacles: [
      { kind: 'hammer', pivotX: 0, pivotY: 7.6, z: 1.8, armLength: 5.3, maxAngle: 0.75, speed: 1.85 },
    ],
    pieces: [
      { kind: 'crownBlock', x: -1.9, y: 0.44, z: 0, w: 1.0, h: 0.86, d: 0.82, hp: 2 },
      ...buildColumn(-2.45, 0, 4, 0, 0.33, 0.74, ['purple', 'yellow', 'red', 'blue']),
      ...buildColumn(-1.35, 0, 3, 0, 0.33, 0.74, ['orange', 'green', 'yellow']),
      ...buildColumn(-1.9, 0, 3, 0.88, 0.34, 0.74, ['red', 'yellow', 'purple']),

      { kind: 'crownBlock', x: 1.9, y: 0.44, z: 0, w: 1.0, h: 0.86, d: 0.82, hp: 2 },
      ...buildColumn(1.35, 0, 3, 0, 0.33, 0.74, ['orange', 'green', 'yellow']),
      ...buildColumn(2.45, 0, 4, 0, 0.33, 0.74, ['blue', 'red', 'yellow', 'purple']),
      ...buildColumn(1.9, 0, 3, 0.88, 0.34, 0.74, ['blue', 'yellow', 'red']),
    ],
  },

  // LEVEL 12 — King Leo's Championship
  {
    id: 12,
    name: "King's Championship",
    balls: 20,
    theme: 'sunset',
    superHard: true,
    tables: [{ x: 0, y: 0, z: 0, width: 6.2, depth: 2.6, doubleDeck: true }],
    obstacles: [
      { kind: 'hammer', pivotX: 0, pivotY: 7.7, z: 1.85, armLength: 5.3, maxAngle: 0.78, speed: 1.95 },
      { kind: 'shield', y: 1.15, z: 2.05, rangeX: 2.3, speed: 1.4, w: 1.35, h: 0.85 },
    ],
    pieces: [
      { kind: 'crownBlock', x: -2.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: -1.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'tnt', x: 0.0, y: 0.45, z: -0.35, radius: 0.42, height: 0.88 },
      { kind: 'crownBlock', x: 1.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
      { kind: 'crownBlock', x: 2.0, y: 0.45, z: -0.35, w: 0.94, h: 0.88, d: 0.76, hp: 2 },
      ...buildPyramid(5, 0.91, -0.35, 0.36, 0.74, 4),
      { kind: 'tnt', x: -1.45, y: 0.44, z: 0.55, radius: 0.4, height: 0.86 },
      { kind: 'tnt', x: 1.45, y: 0.44, z: 0.55, radius: 0.4, height: 0.86 },
      ...buildColumn(0, 0.55, 2, 0, 0.35, 0.7, ['yellow', 'red']),
    ],
  },
];

// Deterministic endless generator for levels beyond 12
export function getLevelConfig(levelNum) {
  if (levelNum >= 1 && levelNum <= HANDCRAFTED_LEVELS.length) {
    return HANDCRAFTED_LEVELS[levelNum - 1];
  }

  const isSuperHard = levelNum % 5 === 0;
  const seed = levelNum * 7919;
  const rng = (i) => {
    const x = Math.sin(seed + i * 131.7) * 10000;
    return x - Math.floor(x);
  };

  const pieces = [];
  const cols = isSuperHard ? 5 : 4;
  const spacing = isSuperHard ? 1.05 : 1.25;
  const startX = -((cols - 1) * spacing) / 2;

  for (let c = 0; c < cols; c++) {
    const x = startX + c * spacing;
    const hasCrownBase = rng(c) > 0.35;
    let y = 0;
    if (hasCrownBase) {
      pieces.push({ kind: 'crownBlock', x, y: 0.44, z: -0.2, w: 0.92, h: 0.86, d: 0.76, hp: 2 });
      y = 0.88;
    }
    const tiers = 2 + Math.floor(rng(c + 20) * 3);
    pieces.push(...buildColumn(x, -0.2, tiers, y, 0.35, 0.74, COLORS.slice((c + levelNum) % 3)));
  }

  // Add 1 or 2 explosive TNT barrels in front
  pieces.push({ kind: 'tnt', x: 0, y: 0.44, z: 0.58, radius: 0.42, height: 0.86 });
  if (isSuperHard) {
    pieces.push({ kind: 'tnt', x: -1.6, y: 0.44, z: 0.58, radius: 0.4, height: 0.86 });
    pieces.push({ kind: 'tnt', x: 1.6, y: 0.44, z: 0.58, radius: 0.4, height: 0.86 });
  }

  const obstacles = [];
  if (levelNum % 2 === 1 || isSuperHard) {
    obstacles.push({
      kind: 'hammer',
      pivotX: 0,
      pivotY: 7.65,
      z: 1.85,
      armLength: 5.4,
      maxAngle: 0.72,
      speed: 1.6 + Math.min(0.6, (levelNum - 12) * 0.04),
    });
  } else {
    obstacles.push({
      kind: 'shield',
      y: 1.9,
      z: 1.75,
      rangeX: 2.2,
      speed: 1.7 + Math.min(0.6, (levelNum - 12) * 0.04),
      w: 1.55,
      h: 0.95,
    });
  }

  return {
    id: levelNum,
    name: isSuperHard ? `Royal Boss ${levelNum}` : `Arena ${levelNum}`,
    balls: isSuperHard ? 20 : 15,
    theme: isSuperHard ? 'sunset' : 'meadow',
    superHard: isSuperHard,
    tables: [{ x: 0, y: 0, z: 0, width: 6.1, depth: 2.5, doubleDeck: isSuperHard }],
    obstacles,
    pieces,
  };
}

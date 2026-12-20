// Unified Newtonian Ballistics & Material Physics Profiles for EGYSMASH

export const WORLD_GRAVITY = -21.0; // Snappy arcade gravity with rock-solid 60Hz resting stacks
export const SETTLE_LINEAR_SPEED = 0.24; // m/s
export const SETTLE_ANGULAR_SPEED = 0.34; // rad/s
export const CLEAR_FALL_Y = -1.65; // Y threshold below stage deck where knocked-off objects count as toppled

export const POWER_CONFIG = Object.freeze({
  minRatio: 0.35,
  maxRatio: 1.0,
  defaultRatio: 0.88,
  minSpeed: 11.7, // m/s — steep mortar lob arc capable of clearing front stone cover
  maxSpeed: 30.8, // m/s — fast, crisp, flat kinetic punch (~28% faster default flight, zero 60Hz tunneling!)
});

/**
 * Physical & Destruction Properties for the 5 Core EGYSMASH Materials (+ bouncy rubber special)
 */
export const MATERIAL_PROFILES = Object.freeze({
  wood: {
    id: 'wood',
    mass: 1.65,
    friction: 0.58,
    restitution: 0.12,
    linearDamping: 0.10,
    angularDamping: 0.24,
    breakable: true,
    hp: 2,
    fractureSpeed: 12.2, // Relative normal impact speed (m/s) required to crack/break
    passThroughScale: 0.42,
    blastDamageDistRatio: 0.85,
  },
  stone: {
    id: 'stone',
    mass: 4.1,
    friction: 0.74,
    restitution: 0.05,
    linearDamping: 0.11,
    angularDamping: 0.24,
    breakable: true,
    hp: 3,
    fractureSpeed: 19.5, // Sturdy masonry resists normal pokes; rewards high power, heavy orbs, explosives, or structural collapse
    passThroughScale: 0.25,
    blastDamageDistRatio: 0.72,
  },
  gold: {
    id: 'gold',
    mass: 2.75,
    friction: 0.54,
    restitution: 0.14,
    linearDamping: 0.09,
    angularDamping: 0.2,
    breakable: false,
    hp: 99,
    fractureSpeed: 999,
    passThroughScale: 0.35,
    blastDamageDistRatio: 0.0,
  },
  glass: {
    id: 'glass',
    mass: 0.95,
    friction: 0.24,
    restitution: 0.18,
    linearDamping: 0.06,
    angularDamping: 0.15,
    breakable: true,
    hp: 1,
    fractureSpeed: 4.8, // Brittle on real collision, completely stable under static resting weight
    passThroughScale: 0.52, // Loses ~48% speed on shatter so 1 ball cannot railgun through 7 columns
    blastDamageDistRatio: 0.92,
  },
  explosive: {
    id: 'explosive',
    mass: 1.75,
    friction: 0.56,
    restitution: 0.1,
    linearDamping: 0.09,
    angularDamping: 0.2,
    breakable: true,
    hp: 1,
    detonateSpeed: 4.6,
    blastRadius: 2.05,
    blastImpulse: 17.5,
    chainFuseMs: 90,
  },
  rubber: {
    id: 'rubber',
    mass: 1.95,
    friction: 0.65,
    restitution: 0.88,
    linearDamping: 0.08,
    angularDamping: 0.18,
    breakable: false,
    hp: 99,
    fractureSpeed: 999,
    passThroughScale: 1.12,
    blastDamageDistRatio: 0.0,
  },
  crystal: {
    id: 'crystal',
    mass: 1.28,
    friction: 0.34,
    restitution: 0.22,
    linearDamping: 0.07,
    angularDamping: 0.16,
    breakable: true,
    hp: 1,
    fractureSpeed: 5.6, // Resonant crystalline shard burst; slightly sturdier than plain glass
    passThroughScale: 0.46,
    blastDamageDistRatio: 0.88,
  },
  reinforced: {
    id: 'reinforced',
    mass: 5.6,
    friction: 0.82,
    restitution: 0.04,
    linearDamping: 0.12,
    angularDamping: 0.28,
    breakable: true,
    hp: 4,
    fractureSpeed: 23.0, // Armored iron-and-gold masonry; rewards heavy balls, explosions, or structural collapse
    passThroughScale: 0.18,
    blastDamageDistRatio: 0.68,
  },
});

export const ORIGINAL_DESTRUCTIBLE_KINDS = Object.freeze([
  'sapphireGlass',
  'emeraldCrystal',
  'amethystBlock',
  'amberGlass',
  'potionBottle',
  'goldenRelic',
  'egyptianStone',
  'explosiveContainer',
  'reinforcedBlock',
  'treasureChest',
  'specialObjective',
]);

/**
 * Resolves the canonical material type for any piece definition.
 */
export function resolvePieceMaterial(piece) {
  if (piece.material && MATERIAL_PROFILES[piece.material]) {
    return MATERIAL_PROFILES[piece.material];
  }
  switch (piece.kind) {
    case 'glassBottle':
    case 'potionBottle':
    case 'glassBlock':
    case 'sapphireGlass':
    case 'amberGlass':
    case 'iceBlock':
    case 'crystalPrism':
    case 'purpleCrystal':
      return MATERIAL_PROFILES.glass;
    case 'emeraldCrystal':
    case 'amethystBlock':
      return MATERIAL_PROFILES.crystal;
    case 'tnt':
    case 'explosiveBarrel':
    case 'explosiveContainer':
      return MATERIAL_PROFILES.explosive;
    case 'reinforcedBlock':
      return MATERIAL_PROFILES.reinforced;
    case 'pharaohStone':
    case 'crownBlock':
    case 'templeStone':
    case 'egyptianStone':
    case 'pillar':
      return MATERIAL_PROFILES.stone;
    case 'goldTarget':
    case 'goldBlock':
    case 'goldenCrate':
    case 'goldenRelic':
    case 'treasureChest':
    case 'specialObjective':
    case 'scarabTarget':
    case 'sacredCat':
    case 'pinkSphere':
      return MATERIAL_PROFILES.gold;
    case 'rubberBlock':
    case 'rubberBumper':
    case 'spiralRubber':
      return MATERIAL_PROFILES.rubber;
    case 'lintel':
    case 'dominoBeam':
    case 'crownCube':
    case 'lionCubCube':
    case 'woodLog':
    case 'royalDrum':
    case 'canister':
    case 'giftBox':
    default:
      return MATERIAL_PROFILES.wood;
  }
}

export function clampPowerRatio(ratio) {
  if (!Number.isFinite(ratio)) return POWER_CONFIG.defaultRatio;
  return Math.min(POWER_CONFIG.maxRatio, Math.max(POWER_CONFIG.minRatio, ratio));
}

export function computeLaunchSpeed(powerRatio = POWER_CONFIG.defaultRatio, mode = 'sniper', loadoutPowerMult = 1.0) {
  if (mode === 'rocket') return 32.0;
  const r = clampPowerRatio(powerRatio);
  const norm = (r - POWER_CONFIG.minRatio) / (POWER_CONFIG.maxRatio - POWER_CONFIG.minRatio);
  const baseSpeed = POWER_CONFIG.minSpeed + norm * (POWER_CONFIG.maxSpeed - POWER_CONFIG.minSpeed);
  const modeScale = mode === 'heavy' || mode === 'mega' ? 0.94 : mode === 'infinity' ? 1.05 : 1.0;
  const upgradeScale = 1 + Math.max(0, Math.min(0.18, (loadoutPowerMult - 1) * 0.35));
  return baseSpeed * modeScale * upgradeScale;
}

/**
 * Exact Newtonian Ballistic Solver under uniform downward gravity.
 * Given muzzle origin, 3D aim point, and fixed launch speed `speed` (controlled by player's Launch Power),
 * solves for the physical launch velocity vector `(vx, vy, vz)`.
 * - High speed (100% power) -> flat, fast, high-impulse kinetic shot.
 * - Low/Medium speed (40-60% power) -> high curved mortar lob arc that clears front cover!
 * - Out of range -> launches at optimal maximum-range elevation so the arc falls short honestly.
 */
export function solveBallisticVelocity(origin, target, speed, gravity = WORLD_GRAVITY) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dz = target.z - origin.z;
  const horizDist = Math.hypot(dx, dz);

  if (horizDist < 1e-4) {
    return {
      vx: 0,
      vy: dy >= 0 ? speed : -speed,
      vz: -0.01,
      inRange: true,
      pitch: dy >= 0 ? 1.2 : -0.4,
      yaw: 0,
      flightTime: Math.abs(dy) / Math.max(1, speed),
    };
  }

  const yaw = Math.atan2(-dx, -dz);
  const g = Math.abs(gravity);

  // Rocket booster travels straight with zero gravity drop
  if (g < 1e-4) {
    const dist3d = Math.hypot(dx, dy, dz);
    const inv = speed / Math.max(1e-4, dist3d);
    return {
      vx: dx * inv,
      vy: dy * inv,
      vz: dz * inv,
      inRange: true,
      pitch: Math.atan2(dy, horizDist),
      yaw,
      flightTime: dist3d / speed,
    };
  }

  // Solve: a * u^2 - R * u + (a + dy) = 0, where u = tan(pitch) and a = g * R^2 / (2 * v^2)
  const v2 = speed * speed;
  const a = (g * horizDist * horizDist) / (2 * v2);
  const disc = horizDist * horizDist - 4 * a * (a + dy);

  let tanPitch;
  let inRange = true;
  if (disc >= 0) {
    // Direct low-arc ballistic root: smoothly arches higher as launch power decreases!
    tanPitch = (horizDist - Math.sqrt(disc)) / (2 * a);
  } else {
    // Target exceeds max range for current power: use max-range elevation angle
    inRange = false;
    tanPitch = v2 / (g * horizDist);
  }

  const pitch = Math.max(-0.22, Math.min(1.12, Math.atan(tanPitch)));
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const dirX = dx / horizDist;
  const dirZ = dz / horizDist;

  const vHoriz = speed * cosP;
  const vx = dirX * vHoriz;
  const vz = dirZ * vHoriz;
  const vy = speed * sinP;
  const flightTime = horizDist / Math.max(1.0, vHoriz);

  return {
    vx,
    vy,
    vz,
    inRange,
    pitch,
    yaw,
    flightTime,
  };
}

/**
 * Predicts discrete ballistic trajectory points matching fixed-timestep Symplectic Euler integration:
 *   v_{n+1} = v_n + g * dt
 *   x_{n+1} = x_n + v_{n+1} * dt
 */
export function sampleDiscreteTrajectory(origin, velocity, gravity = WORLD_GRAVITY, stepDt = 1 / 60, maxSteps = 75) {
  const points = [{ x: origin.x, y: origin.y, z: origin.z, t: 0 }];
  let px = origin.x;
  let py = origin.y;
  let pz = origin.z;
  let vx = velocity.vx ?? velocity.x;
  let vy = velocity.vy ?? velocity.y;
  let vz = velocity.vz ?? velocity.z;

  for (let i = 1; i <= maxSteps; i++) {
    vy += gravity * stepDt;
    px += vx * stepDt;
    py += vy * stepDt;
    pz += vz * stepDt;
    points.push({ x: px, y: py, z: pz, t: i * stepDt });
    if (py < -3.0 || pz < -8.0) break;
  }
  return points;
}

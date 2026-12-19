// Pure deterministic placement grid, rotated OBB SAT overlap validation,
// sliding player collision solver, and building proximity sensor for Kingdom City.
// Zero DOM / WebGL dependencies — fully testable in headless Node!

import {
  CITY_GRID_CELL,
  CITY_LAND_ZONES,
  CITY_FOUNTAIN_OBSTACLE,
  CITY_PLAYER_RADIUS,
  getBuildingSpec,
} from './CitySchema.js';

/**
 * Snaps world coordinates onto the internal fine placement grid (0.5 m)
 * so placement feels free while remaining clean and deterministic.
 */
export function snapToCityGrid(x, z, cell = CITY_GRID_CELL) {
  return {
    x: Math.round(x / cell) * cell,
    z: Math.round(z / cell) * cell,
  };
}

/**
 * Computes the 4 world-space XZ corners of an oriented bounding box (OBB).
 */
export function getObbCorners(cx, cz, w, d, rotY = 0, pad = 0) {
  const hw = w * 0.5 + pad;
  const hd = d * 0.5 + pad;
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  // Local (+X, +Z) rotated around Y by rotY in Three.js right-handed coordinates:
  // x' = x*cos + z*sin, z' = -x*sin + z*cos
  const ux = c;
  const uz = -s;
  const vx = s;
  const vz = c;
  return [
    { x: cx - ux * hw - vx * hd, z: cz - uz * hw - vz * hd },
    { x: cx + ux * hw - vx * hd, z: cz + uz * hw - vz * hd },
    { x: cx + ux * hw + vx * hd, z: cz + uz * hw + vz * hd },
    { x: cx - ux * hw + vx * hd, z: cz - uz * hw + vz * hd },
  ];
}

function projectPoly(corners, ax, az) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < corners.length; i++) {
    const p = corners[i].x * ax + corners[i].z * az;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return { min, max };
}

/**
 * Exact 2D Separating Axis Theorem (SAT) test between two oriented boxes in XZ.
 */
export function obbsOverlap(a, b, margin = 0.22) {
  const cornersA = getObbCorners(a.x, a.z, a.w, a.d, a.rotation || 0, margin * 0.5);
  const cornersB = getObbCorners(b.x, b.z, b.w, b.d, b.rotation || 0, margin * 0.5);

  const axes = [
    { x: Math.cos(a.rotation || 0), z: -Math.sin(a.rotation || 0) },
    { x: Math.sin(a.rotation || 0), z: Math.cos(a.rotation || 0) },
    { x: Math.cos(b.rotation || 0), z: -Math.sin(b.rotation || 0) },
    { x: Math.sin(b.rotation || 0), z: Math.cos(b.rotation || 0) },
  ];

  for (let i = 0; i < axes.length; i++) {
    const pA = projectPoly(cornersA, axes[i].x, axes[i].z);
    const pB = projectPoly(cornersB, axes[i].x, axes[i].z);
    if (pA.max <= pB.min || pB.max <= pA.min) {
      return false;
    }
  }
  return true;
}

/**
 * Exact Circle-vs-OBB overlap test in XZ (used for central fountain & player/tree obstacles).
 */
export function circleOverlapsObb(cx, cz, radius, obb, pad = 0) {
  const dx = cx - obb.x;
  const dz = cz - obb.z;
  const rot = obb.rotation || 0;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  // Inverse rotate into OBB local frame
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  const hw = obb.w * 0.5 + pad;
  const hd = obb.d * 0.5 + pad;
  const clampedX = Math.max(-hw, Math.min(hw, lx));
  const clampedZ = Math.max(-hd, Math.min(hd, lz));
  const rx = lx - clampedX;
  const rz = lz - clampedZ;
  return rx * rx + rz * rz < radius * radius;
}

/**
 * Checks whether a point (x, z) lies inside any currently unlocked land zone.
 */
export function isPointInUnlockedLand(x, z, unlockedZones = ['core_plaza'], inset = 0) {
  for (let i = 0; i < CITY_LAND_ZONES.length; i++) {
    const zone = CITY_LAND_ZONES[i];
    if (!unlockedZones.includes(zone.id)) continue;
    if (
      x >= zone.minX + inset &&
      x <= zone.maxX - inset &&
      z >= zone.minZ + inset &&
      z <= zone.maxZ - inset
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether ALL 4 corners and center of a candidate building footprint sit inside unlocked land.
 * Supports seamless building across the shared border once East Oasis is unlocked!
 */
export function isFootprintInUnlockedLand(cx, cz, w, d, rotation, unlockedZones = ['core_plaza']) {
  const corners = getObbCorners(cx, cz, w, d, rotation, 0.25);
  for (let i = 0; i < corners.length; i++) {
    if (!isPointInUnlockedLand(corners[i].x, corners[i].z, unlockedZones, 0)) {
      return false;
    }
  }
  return isPointInUnlockedLand(cx, cz, unlockedZones, 0);
}

/**
 * Validates whether a building of `type` at `(x, z, rotation)` can be validly placed.
 * Optionally ignores `ignoreBuildingId` when moving an existing building.
 * Returns `{ valid, reason, snappedX, snappedZ }`.
 */
export function validateBuildingPlacement({
  type,
  x,
  z,
  rotation = 0,
  buildings = [],
  unlockedZones = ['core_plaza'],
  ignoreBuildingId = null,
  extraObstacles = [],
}) {
  const spec = getBuildingSpec(type);
  if (!spec) {
    return { valid: false, reason: 'unknown_type', snappedX: x, snappedZ: z };
  }
  const snapped = snapToCityGrid(x, z);
  const candidate = {
    x: snapped.x,
    z: snapped.z,
    w: spec.footprint.w,
    d: spec.footprint.d,
    rotation,
  };

  if (!isFootprintInUnlockedLand(candidate.x, candidate.z, candidate.w, candidate.d, rotation, unlockedZones)) {
    return { valid: false, reason: 'locked_or_out_of_bounds', snappedX: snapped.x, snappedZ: snapped.z };
  }

  // Must not overlap central Royal Lotus Fountain
  if (
    circleOverlapsObb(
      CITY_FOUNTAIN_OBSTACLE.x,
      CITY_FOUNTAIN_OBSTACLE.z,
      CITY_FOUNTAIN_OBSTACLE.radius + 0.55,
      candidate
    )
  ) {
    return { valid: false, reason: 'fountain_overlap', snappedX: snapped.x, snappedZ: snapped.z };
  }

  // Must not overlap any static decorative obstacle (palm trunks, boundary pillars)
  for (let i = 0; i < extraObstacles.length; i++) {
    const obs = extraObstacles[i];
    if (circleOverlapsObb(obs.x, obs.z, (obs.radius || 0.55) + 0.2, candidate)) {
      return { valid: false, reason: 'obstacle_overlap', snappedX: snapped.x, snappedZ: snapped.z };
    }
  }

  // Must not overlap any other placed building
  for (let i = 0; i < buildings.length; i++) {
    const other = buildings[i];
    if (ignoreBuildingId && other.id === ignoreBuildingId) continue;
    const oSpec = getBuildingSpec(other.type);
    if (!oSpec) continue;
    const otherObb = {
      x: other.x,
      z: other.z,
      w: oSpec.footprint.w,
      d: oSpec.footprint.d,
      rotation: other.rotation || 0,
    };
    if (obbsOverlap(candidate, otherObb, 0.35)) {
      return {
        valid: false,
        reason: 'building_overlap',
        blockingId: other.id,
        snappedX: snapped.x,
        snappedZ: snapped.z,
      };
    }
  }

  return { valid: true, reason: 'ok', snappedX: snapped.x, snappedZ: snapped.z };
}

/**
 * Resolves smooth 2D sliding collision for the Pharaoh Lion character against:
 * - all placed buildings (oriented boxes)
 * - central fountain & static palm/prop circles
 * - unlocked land bounds
 */
export function resolvePlayerCollision(
  nextX,
  nextZ,
  {
    radius = CITY_PLAYER_RADIUS,
    buildings = [],
    unlockedZones = ['core_plaza'],
    staticCircles = [],
  } = {}
) {
  let px = nextX;
  let pz = nextZ;

  // Compute walkable outer bounding envelope across unlocked zones
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < CITY_LAND_ZONES.length; i++) {
    const zZone = CITY_LAND_ZONES[i];
    if (!unlockedZones.includes(zZone.id)) continue;
    minX = Math.min(minX, zZone.minX);
    maxX = Math.max(maxX, zZone.maxX);
    minZ = Math.min(minZ, zZone.minZ);
    maxZ = Math.max(maxZ, zZone.maxZ);
  }
  if (!Number.isFinite(minX)) {
    minX = -17.5;
    maxX = 13.5;
    minZ = -17.5;
    maxZ = 17.5;
  }

  // Two relaxation iterations prevent corner snagging between adjacent obstacles
  for (let iter = 0; iter < 2; iter++) {
    // 1. Central fountain + static circular props (palm trunks, lanterns)
    const allCircles = [CITY_FOUNTAIN_OBSTACLE, ...staticCircles];
    for (let i = 0; i < allCircles.length; i++) {
      const obs = allCircles[i];
      const dx = px - obs.x;
      const dz = pz - obs.z;
      const minD = radius + (obs.radius || 0.5);
      const distSq = dx * dx + dz * dz;
      if (distSq < minD * minD) {
        const dist = Math.sqrt(distSq) || 0.0001;
        const push = minD - dist;
        px += (dx / dist) * push;
        pz += (dz / dist) * push;
      }
    }

    // 2. Oriented solid building footprints (walkable roads/plazas are traversed freely!)
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const spec = getBuildingSpec(b.type);
      if (!spec || spec.walkable) continue;
      const dx = px - b.x;
      const dz = pz - b.z;
      const rot = b.rotation || 0;
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      // World delta -> OBB local frame
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      const hw = spec.footprint.w * 0.5;
      const hd = spec.footprint.d * 0.5;
      const clampedX = Math.max(-hw, Math.min(hw, lx));
      const clampedZ = Math.max(-hd, Math.min(hd, lz));
      let rx = lx - clampedX;
      let rz = lz - clampedZ;
      const dSq = rx * rx + rz * rz;

      if (dSq < radius * radius) {
        let pushLx = 0;
        let pushLz = 0;
        if (dSq > 1e-8) {
          const dist = Math.sqrt(dSq);
          const pen = radius - dist;
          pushLx = (rx / dist) * pen;
          pushLz = (rz / dist) * pen;
        } else {
          // Inside box: push along shallowest local axis
          const penX = hw + radius - Math.abs(lx);
          const penZ = hd + radius - Math.abs(lz);
          if (penX < penZ) pushLx = lx >= 0 ? penX : -penX;
          else pushLz = lz >= 0 ? penZ : -penZ;
        }
        // Transform push vector back to world XZ
        px += pushLx * c + pushLz * s;
        pz += -pushLx * s + pushLz * c;
      }
    }

    // 3. Clamp inside union of unlocked city zones (seamless across shared borders!)
    const pad = radius + 0.35;
    const isCircleInsideUnlocked =
      isPointInUnlockedLand(px - pad, pz, unlockedZones, 0) &&
      isPointInUnlockedLand(px + pad, pz, unlockedZones, 0) &&
      isPointInUnlockedLand(px, pz - pad, unlockedZones, 0) &&
      isPointInUnlockedLand(px, pz + pad, unlockedZones, 0);

    if (!isCircleInsideUnlocked) {
      let bestX = px;
      let bestZ = pz;
      let bestDistSq = Infinity;
      for (let i = 0; i < CITY_LAND_ZONES.length; i++) {
        const zZone = CITY_LAND_ZONES[i];
        if (!unlockedZones.includes(zZone.id)) continue;
        // Only apply pad inset on edges that do NOT border another unlocked zone
        const padLeft = isPointInUnlockedLand(zZone.minX - 0.5, pz, unlockedZones, 0) ? 0 : pad;
        const padRight = isPointInUnlockedLand(zZone.maxX + 0.5, pz, unlockedZones, 0) ? 0 : pad;
        const padTop = isPointInUnlockedLand(px, zZone.minZ - 0.5, unlockedZones, 0) ? 0 : pad;
        const padBottom = isPointInUnlockedLand(px, zZone.maxZ + 0.5, unlockedZones, 0) ? 0 : pad;
        const cx = Math.max(zZone.minX + padLeft, Math.min(zZone.maxX - padRight, px));
        const cz = Math.max(zZone.minZ + padTop, Math.min(zZone.maxZ - padBottom, pz));
        const dSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestX = cx;
          bestZ = cz;
        }
      }
      px = bestX;
      pz = bestZ;
    }
  }

  return { x: px, z: pz };
}

/**
 * Finds the closest interactive building within its approach radius from the Pharaoh Lion.
 */
export function findNearestInteractiveBuilding(px, pz, buildings = []) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const spec = getBuildingSpec(b.type);
    if (!spec || !spec.interactive) continue;
    const dx = px - b.x;
    const dz = pz - b.z;
    const dist = Math.hypot(dx, dz);
    const triggerR = spec.interactRadius || Math.max(spec.footprint.w, spec.footprint.d) * 0.65 + 2.2;
    if (dist <= triggerR && dist < bestDist) {
      bestDist = dist;
      best = { building: b, spec, distance: dist };
    }
  }
  return best;
}

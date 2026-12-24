import { getBuildingSpec } from './CitySchema.js';
import { circleOverlapsObb } from './CityGrid.js';

export const CAMERA_MODE_CONFIG = Object.freeze({
  explore: Object.freeze({
    defaultDist: 15.2,
    minDist: 7.5,
    maxDist: 26.0,
    presets: Object.freeze([11.0, 15.2, 21.5]),
    defaultPitch: 0.43,
    minPitch: 0.18,
    maxPitch: 1.05,
    defaultYaw: Math.PI + 0.08,
    lookHeight: 1.35,
    forwardLead: 1.15,
    shoulderOffset: 0.0,
  }),
  inspect: Object.freeze({
    defaultPitch: 0.36,
    minPitch: 0.14,
    maxPitch: 0.95,
    yawOffset: 0.35,
    minDistMult: 1.2,
    maxDistMult: 3.8,
  }),
  build: Object.freeze({
    defaultDist: 18.8,
    minDist: 11.0,
    maxDist: 30.0,
    defaultPitch: 0.78,
    minPitch: 0.42,
    maxPitch: 1.18,
    lookHeight: 0.85,
  }),
});

const APPROX_BUILDING_HEIGHT = Object.freeze({
  royal_palace: 5.8,
  gold_mine: 3.4,
  gem_temple: 5.0,
  cannon_workshop: 4.2,
  hero_academy: 4.0,
  nile_villa: 3.4,
  royal_manor: 4.0,
  grand_bazaar: 3.9,
  festival_pavilion: 5.2,
  market_stall: 2.5,
  lotus_garden: 0.8,
  palm_oasis: 3.8,
  sandstone_arch: 4.2,
  golden_obelisk: 5.6,
  crystal_fountain: 2.4,
  sphinx_monument: 2.9,
  sandstone_road: 0.3,
  royal_carpet_road: 0.3,
});

function clampNum(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Computes ideal cinematic framing for inspecting a specific Kingdom building.
 */
export function computeInspectFrame(building, spec = null) {
  const bSpec = spec || (building ? getBuildingSpec(building.type) : null);
  const w = bSpec && bSpec.footprint ? bSpec.footprint.w : 3.6;
  const d = bSpec && bSpec.footprint ? bSpec.footprint.d : 3.6;
  const maxFootprint = Math.max(w, d);
  const lvScale = building && building.level ? 1 + (building.level - 1) * 0.06 : 1;
  const estHeight = (APPROX_BUILDING_HEIGHT[building?.type] || 3.4) * lvScale;

  const baseDist = Math.max(6.0, maxFootprint * 1.95);
  const minDist = Math.max(3.6, maxFootprint * CAMERA_MODE_CONFIG.inspect.minDistMult);
  const maxDist = Math.max(minDist + 4.0, maxFootprint * CAMERA_MODE_CONFIG.inspect.maxDistMult);

  return {
    focusX: Number(building?.x) || 0,
    focusY: Math.max(1.05, estHeight * 0.44),
    focusZ: Number(building?.z) || 0,
    dist: clampNum(baseDist, minDist, maxDist),
    minDist,
    maxDist,
    pitch: CAMERA_MODE_CONFIG.inspect.defaultPitch,
    yaw: (Number(building?.rotation) || 0) + Math.PI + CAMERA_MODE_CONFIG.inspect.yawOffset,
  };
}

/**
 * Clamps requested distance and pitch cleanly within the active camera mode envelope.
 */
export function clampCameraForMode(mode = 'explore', { dist, pitch } = {}, inspectBounds = null) {
  const cfg = CAMERA_MODE_CONFIG[mode] || CAMERA_MODE_CONFIG.explore;
  const minD = mode === 'inspect' && inspectBounds ? inspectBounds.minDist : (cfg.minDist ?? 5.0);
  const maxD = mode === 'inspect' && inspectBounds ? inspectBounds.maxDist : (cfg.maxDist ?? 26.0);
  const minP = cfg.minPitch ?? 0.14;
  const maxP = cfg.maxPitch ?? 1.05;
  const safeDist = Number.isFinite(dist) ? clampNum(dist, minD, maxD) : (cfg.defaultDist ?? minD);
  const safePitch = Number.isFinite(pitch) ? clampNum(pitch, minP, maxP) : (cfg.defaultPitch ?? minP);
  return { dist: safeDist, pitch: safePitch, minDist: minD, maxDist: maxD, minPitch: minP, maxPitch: maxP };
}

/**
 * Collision-aware spring pullback so the camera never clips inside non-walkable buildings.
 */
export function computeCollisionSafeDist(lookTarget, yaw, pitch, desiredDist, buildings = [], ignoreBuildingId = null) {
  if (!Array.isArray(buildings) || buildings.length === 0) return desiredDist;
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const steps = 6;
  for (let s = 1; s <= steps; s++) {
    const testDist = (desiredDist * s) / steps;
    const testY = lookTarget.y + sinP * testDist;
    if (testY > 5.0) continue; // Above building rooftops
    const tx = lookTarget.x - fx * cosP * testDist;
    const tz = lookTarget.z - fz * cosP * testDist;
    let blocked = false;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b || (ignoreBuildingId && b.id === ignoreBuildingId)) continue;
      const spec = getBuildingSpec(b.type);
      if (!spec || spec.walkable || spec.category === 'road') continue;
      if (
        circleOverlapsObb(
          tx,
          tz,
          0.65,
          { x: b.x, z: b.z, w: spec.footprint.w, d: spec.footprint.d, rotation: b.rotation || 0 },
          0.16
        )
      ) {
        blocked = true;
        break;
      }
    }
    if (blocked) {
      return Math.max(3.8, ((s - 1) / steps) * desiredDist);
    }
  }
  return desiredDist;
}

#!/usr/bin/env node
/**
 * EGYSMASH Greedy Difficulty Probe
 * ---------------------------------
 * Simulates a highly skilled player in headless cannon-es: at every turn it tries every
 * sensible shot (each surviving target / explosive / support piece × 3 launch powers),
 * keeps the shot that clears the MOST mandatory objectives, and repeats until the level is won.
 *
 * Output = the minimum number of shots a strong player realistically needs (greedy upper-skill bound),
 * plus the winning shot list (usable as a verified `intendedSolution`).
 *
 * Usage: node tools/difficultyProbe.mjs 2 3 4   (or no args for Levels 2–20)
 */
import { getLevelConfig } from '../src/game/Levels.js';
import { validateLevelConfig } from '../src/game/LevelValidator.js';

const POWERS = [0.38, 0.50, 0.95];
const MAX_DEPTH = 18;

function candidateShots(remaining) {
  const out = [];
  for (const r of remaining) {
    const useful =
      r.isMandatory ||
      r.materialId === 'explosive' ||
      r.kind === 'pillar' ||
      r.kind === 'lintel' ||
      r.kind === 'crystalPrism' ||
      r.kind === 'dominoBeam';
    if (!useful) continue;
    if (r.y < -0.5) continue;
    for (const power of POWERS) {
      out.push({ x: +r.x.toFixed(3), y: +r.y.toFixed(3), z: +r.z.toFixed(3), power });
      if (r.kind === 'bossWeakpoint') out.push({ x: +r.x.toFixed(3), y: +r.y.toFixed(3), z: +r.z.toFixed(3), power, mode: 'heavy' });
    }
  }
  return out;
}

export function probeLevel(lv, { verbose = false } = {}) {
  const base = getLevelConfig(lv);
  const run = (seq) => validateLevelConfig({ ...base, balls: 99, intendedSolution: seq.length ? seq : [{ x: 0, y: 30, z: -40, power: 0.35 }] });

  let first = validateLevelConfig({ ...base, balls: 99, intendedSolution: [] });
  if (!first.restingStable) return { lv, error: 'unstable', first };
  let remaining = first.remaining;
  const total = first.mandatoryTotal;
  const seq = [];
  let cleared = 0;
  const perShot = [];

  while (cleared < total && seq.length < MAX_DEPTH) {
    let best = null;
    for (const c of candidateShots(remaining)) {
      const rep = run([...seq, c]);
      if (!best || rep.mandatoryCleared > best.rep.mandatoryCleared) best = { c, rep };
      if (best.rep.mandatoryCleared >= total) break;
    }
    if (!best || best.rep.mandatoryCleared <= cleared) {
      // No progress possible with sampled shots → count a wasted shot and stop to avoid infinite loop
      perShot.push(0);
      break;
    }
    perShot.push(best.rep.mandatoryCleared - cleared);
    cleared = best.rep.mandatoryCleared;
    seq.push(best.c);
    remaining = best.rep.remaining;
    if (verbose) console.error(`  Lv${lv} shot ${seq.length}: +${perShot[perShot.length - 1]} -> ${cleared}/${total}`);
  }

  return {
    lv,
    total,
    balls: base.balls,
    greedyShots: seq.length,
    solved: cleared >= total,
    perShot,
    maxInOneShot: Math.max(0, ...perShot),
    solution: seq,
  };
}

const isMain = process.argv[1] && process.argv[1].endsWith('difficultyProbe.mjs');
if (isMain) {
  const args = process.argv.slice(2).map(Number).filter(Boolean);
  const levels = args.length ? args : Array.from({ length: 19 }, (_, i) => i + 2);
  for (const lv of levels) {
    const t0 = Date.now();
    const r = probeLevel(lv, { verbose: process.env.VERBOSE === '1' });
    r.ms = Date.now() - t0;
    console.log(JSON.stringify(r));
  }
}

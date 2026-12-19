import test from 'node:test';
import assert from 'node:assert/strict';

import { getLevelConfig } from '../src/game/Levels.js';
import { validateLevelConfig } from '../src/game/LevelValidator.js';
import { ARENA_ENVIRONMENT_IDS } from '../src/game/ArenaEnvironments.js';

test('Milestone 4: Handcrafted Levels 1–20 cover all 7 arenas, 3 difficulty categories, and 7 objective types', () => {
  const envs = new Set();
  const diffs = new Set();
  const objectives = new Set();

  for (let lv = 1; lv <= 20; lv++) {
    const cfg = getLevelConfig(lv);
    assert.equal(cfg.id, lv);
    assert.ok(cfg.environmentId, `Level ${lv} missing environmentId`);
    assert.ok(['NORMAL', 'HARD', 'SUPER_HARD'].includes(cfg.difficultyCategory), `Level ${lv} invalid difficultyCategory: ${cfg.difficultyCategory}`);
    assert.ok(cfg.objectiveType, `Level ${lv} missing objectiveType`);
    assert.ok(cfg.rewards && cfg.rewards.coins > 0, `Level ${lv} missing reward configuration`);
    assert.ok(cfg.starThresholds && cfg.starThresholds.three > 0, `Level ${lv} missing starThresholds`);
    assert.ok(Array.isArray(cfg.intendedSolution) && cfg.intendedSolution.length > 0, `Level ${lv} missing intendedSolution`);
    assert.ok(cfg.intendedSolution.length <= cfg.balls, `Level ${lv} solution exceeds available balls`);

    envs.add(cfg.environmentId);
    diffs.add(cfg.difficultyCategory);
    objectives.add(cfg.objectiveType);
  }

  for (const envId of ARENA_ENVIRONMENT_IDS) {
    assert.ok(envs.has(envId), `Environment ${envId} not represented in handcrafted Levels 1–20`);
  }
  for (const d of ['NORMAL', 'HARD', 'SUPER_HARD']) {
    assert.ok(diffs.has(d), `Difficulty category ${d} missing from Levels 1–20`);
  }
  for (const obj of ['destroy', 'treasure', 'chain', 'rescue', 'moving', 'reinforced', 'boss']) {
    assert.ok(objectives.has(obj), `Objective type ${obj} missing from Levels 1–20`);
  }
});

test('Milestone 4: Automated cannon-es LevelValidator proves resting stability, STATIC foundations, and physics solvability for ALL 20 handcrafted levels + Level 86', () => {
  const levelsToValidate = [...Array.from({ length: 20 }, (_, i) => i + 1), 86];
  const failures = [];

  for (const lv of levelsToValidate) {
    const cfg = getLevelConfig(lv);
    const report = validateLevelConfig(cfg);
    if (!report.valid || !report.solvable) {
      failures.push(`Lv ${lv} (${cfg.objectiveType}/${cfg.difficultyCategory}): ${report.errors.join('; ')}`);
    }
  }

  assert.deepEqual(failures, [], `LevelValidator failures:\n${failures.join('\n')}`);
});

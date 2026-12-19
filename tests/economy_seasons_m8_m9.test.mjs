import test from 'node:test';
import assert from 'node:assert/strict';

import { GameStore } from '../src/state/Store.js';
import {
  ACHIEVEMENTS_CATALOG,
  MAX_LEDGER_ENTRIES,
  getIsoWeekKey,
} from '../src/state/EconomyEngine.js';
import {
  SEASONS_REGISTRY,
  SEASONAL_MISSIONS_DEFAULT,
  LIVE_EVENTS_CONFIG,
  getSeasonConfig,
} from '../src/state/SeasonSystem.js';

function withStorage(fn) {
  const prev = globalThis.localStorage;
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
  try {
    return fn(map);
  } finally {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  }
}

test('M8-1: Weekly Missions, 10 Achievements, duplicate-claim guards, and reload persistence', () => {
  assert.equal(ACHIEVEMENTS_CATALOG.length, 10);
  assert.ok(/^\d{4}-W\d{2}$/.test(getIsoWeekKey()));

  withStorage(() => {
    const s1 = new GameStore();
    const startCoins = s1.state.coins;
    const startGems = s1.state.diamonds;

    // Win Level 1 -> triggers ach_first_win + weekly wk_levels + seasonal sm_arena_wins
    s1.recordLevelWin(1, {
      runId: 'run_m8_1',
      stars: 3,
      ballsLeft: 3,
      piecesSmashed: 12,
      mandatoryCleared: 4,
      mandatoryTotal: 4,
    });

    const achs = s1.getAchievements();
    const firstWin = achs.find((a) => a.id === 'ach_first_win');
    assert.equal(firstWin.ready, true);

    const claim1 = s1.claimAchievement('ach_first_win');
    assert.ok(claim1 && claim1.coins === 400 && claim1.diamonds === 4);
    // Duplicate claim strictly rejected!
    assert.equal(s1.claimAchievement('ach_first_win'), null);

    // Complete weekly city mission via 3 city placements
    s1.incrementMission('city', 3);
    const wkClaim = s1.claimWeeklyMission('wk_city');
    assert.ok(wkClaim && wkClaim.coins === 850 && wkClaim.diamonds === 9);
    // Duplicate weekly claim strictly rejected!
    assert.equal(s1.claimWeeklyMission('wk_city'), null);

    assert.ok(s1.state.coins > startCoins);
    assert.ok(s1.state.diamonds > startGems);

    // Reload persistence
    const s2 = new GameStore();
    assert.ok(s2.state.claimedAchievements.includes('ach_first_win'));
    assert.equal(s2.claimAchievement('ach_first_win'), null);
    assert.equal(s2.claimWeeklyMission('wk_city'), null);
  });
});

test('M8-2: Bounded Transaction Ledger logs rewards/spends and sanitizes negative balances', () => {
  withStorage((storageMap) => {
    const s1 = new GameStore();
    for (let i = 0; i < 65; i++) {
      s1._recordLedger(`test_tx_${i}`, 10, 0);
    }
    assert.equal(s1.state.rewardHistory.length, MAX_LEDGER_ENTRIES, 'Ledger must remain strictly bounded at 50');
    assert.equal(s1.state.rewardHistory[0].source, 'test_tx_64', 'Newest transaction must appear first');

    // Anti-exploit: corrupted negative balances in storage are sanitized to >= 0 on load
    storageMap.set('egy_smash_3d_v6', JSON.stringify({ coins: -9999, diamonds: -50 }));
    const s2 = new GameStore();
    assert.equal(s2.state.coins, 0, 'Negative Gold must never survive load');
    assert.equal(s2.state.diamonds, 0, 'Negative Gems must never survive load');
  });
});

test('M9-1: Multi-Season Registry, Seasonal XP Quests, Live Events & strict disabled Premium IAP guard', () => {
  assert.ok(SEASONS_REGISTRY.s1_eye_of_horus && SEASONS_REGISTRY.s2_sands_of_ra);
  assert.equal(SEASONAL_MISSIONS_DEFAULT.length, 4);
  assert.ok(LIVE_EVENTS_CONFIG.length >= 2);

  // Every registered season must keep Premium IAP disabled pending explicit owner approval
  for (const season of Object.values(SEASONS_REGISTRY)) {
    assert.equal(season.premiumEnabled, false, `Season ${season.seasonId} must keep premiumEnabled: false`);
  }

  withStorage(() => {
    const s1 = new GameStore();
    s1.incrementMission('city', 2);
    const smRes = s1.claimSeasonalMission('sm_city_actions');
    assert.ok(smRes && smRes.xpReward === 140);
    assert.equal(s1.claimSeasonalMission('sm_city_actions'), null, 'Seasonal mission cannot be claimed twice');

    // Test config-driven Season 2 cityDecor reward dropping into city inventory!
    const s2Config = getSeasonConfig('s2_sands_of_ra');
    s1.state.seasonXp = 600;
    const decorClaim = s1.claimSeasonFreeTier(4, s2Config);
    assert.ok(decorClaim && decorClaim.reward.kind === 'cityDecor');
    assert.ok(s1.getCityState().inventory.some((it) => it.type === 'sphinx_monument'));
  });
});

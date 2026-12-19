// EGYSMASH Milestone 8 — Balanced Dual-Currency Economy, Weekly Missions,
// Tracked Achievements & Persistent Transaction Ledger (Pure ES Module).

export const MAX_LEDGER_ENTRIES = 50;

export function getIsoWeekKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createDefaultWeeklyMissions() {
  return [
    {
      id: 'wk_levels',
      titleKey: 'wkMissionLevels',
      icon: './assets/icons/ico_trophy.png',
      target: 8,
      progress: 0,
      coins: 900,
      diamonds: 8,
      claimed: false,
    },
    {
      id: 'wk_smash',
      titleKey: 'wkMissionSmash',
      icon: './assets/icons/ico_flame.png',
      target: 80,
      progress: 0,
      coins: 750,
      diamonds: 6,
      claimed: false,
    },
    {
      id: 'wk_upgrades',
      titleKey: 'wkMissionUpgrades',
      icon: './assets/icons/ico_hammer.png',
      target: 5,
      progress: 0,
      coins: 800,
      diamonds: 7,
      claimed: false,
    },
    {
      id: 'wk_city',
      titleKey: 'wkMissionCity',
      icon: './assets/icons/ico_pyramid.png',
      target: 3,
      progress: 0,
      coins: 850,
      diamonds: 9,
      claimed: false,
    },
  ];
}

export const ACHIEVEMENTS_CATALOG = Object.freeze([
  {
    id: 'ach_first_win',
    titleKey: 'achFirstWin',
    descKey: 'achFirstWinDesc',
    icon: './assets/icons/ico_trophy.png',
    target: 1,
    coins: 400,
    diamonds: 4,
    metric: (s) => (Array.isArray(s.completedLevels) ? s.completedLevels.length : 0),
  },
  {
    id: 'ach_ten_levels',
    titleKey: 'achTenLevels',
    descKey: 'achTenLevelsDesc',
    icon: './assets/icons/ico_map.png',
    target: 10,
    coins: 1500,
    diamonds: 15,
    metric: (s) => (Array.isArray(s.completedLevels) ? s.completedLevels.length : 0),
  },
  {
    id: 'ach_stars_15',
    titleKey: 'achStars15',
    descKey: 'achStars15Desc',
    icon: './assets/icons/ico_star.png',
    target: 15,
    coins: 1200,
    diamonds: 12,
    metric: (s) => Object.values(s.levelStars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0),
  },
  {
    id: 'ach_smash_100',
    titleKey: 'achSmash100',
    descKey: 'achSmash100Desc',
    icon: './assets/icons/ico_flame.png',
    target: 100,
    coins: 900,
    diamonds: 8,
    metric: (s) => Number(s.totalSmashed || 0),
  },
  {
    id: 'ach_lion_lv5',
    titleKey: 'achLionLv5',
    descKey: 'achLionLv5Desc',
    icon: './assets/icons/hero_young_pharaoh.png',
    target: 5,
    coins: 1100,
    diamonds: 10,
    metric: (s) => Number(s.lionLevel || 1),
  },
  {
    id: 'ach_ball_collector',
    titleKey: 'achBallCollector',
    descKey: 'achBallCollectorDesc',
    icon: './assets/icons/ico_mega.png',
    target: 3,
    coins: 1000,
    diamonds: 10,
    metric: (s) => (Array.isArray(s.ownedBalls) ? s.ownedBalls.length : 1),
  },
  {
    id: 'ach_city_builder',
    titleKey: 'achCityBuilder',
    descKey: 'achCityBuilderDesc',
    icon: './assets/icons/ico_hammer.png',
    target: 11,
    coins: 850,
    diamonds: 8,
    metric: (s) => (s.city && Array.isArray(s.city.buildings) ? s.city.buildings.length : 0),
  },
  {
    id: 'ach_empire_zones',
    titleKey: 'achEmpireZones',
    descKey: 'achEmpireZonesDesc',
    icon: './assets/icons/ico_pyramid.png',
    target: 3,
    coins: 1400,
    diamonds: 14,
    metric: (s) => (s.city && Array.isArray(s.city.unlockedZones) ? s.city.unlockedZones.length : 1),
  },
  {
    id: 'ach_season_xp',
    titleKey: 'achSeasonXp',
    descKey: 'achSeasonXpDesc',
    icon: './assets/icons/ico_chest.png',
    target: 300,
    coins: 1000,
    diamonds: 12,
    metric: (s) => Number(s.seasonXp || 0),
  },
  {
    id: 'ach_win_streak',
    titleKey: 'achWinStreak',
    descKey: 'achWinStreakDesc',
    icon: './assets/icons/ico_rocket.png',
    target: 5,
    coins: 1100,
    diamonds: 10,
    metric: (s) => Number(s.bestStreak || 0),
  },
]);

export function evaluateAchievements(state) {
  const claimed = Array.isArray(state.claimedAchievements) ? state.claimedAchievements : [];
  return ACHIEVEMENTS_CATALOG.map((ach) => {
    const progress = Math.max(0, Math.floor(ach.metric(state) || 0));
    const isClaimed = claimed.includes(ach.id);
    return {
      ...ach,
      progress: Math.min(ach.target, progress),
      rawProgress: progress,
      ready: !isClaimed && progress >= ach.target,
      claimed: isClaimed,
    };
  });
}

export function appendLedgerEntry(history, entry) {
  const list = Array.isArray(history) ? history : [];
  list.unshift({
    ts: entry.ts || Date.now(),
    source: String(entry.source || 'transaction'),
    deltaCoins: Math.round(Number(entry.deltaCoins) || 0),
    deltaDiamonds: Math.round(Number(entry.deltaDiamonds) || 0),
    coinsAfter: Math.max(0, Math.round(Number(entry.coinsAfter) || 0)),
    diamondsAfter: Math.max(0, Math.round(Number(entry.diamondsAfter) || 0)),
  });
  if (list.length > MAX_LEDGER_ENTRIES) {
    list.length = MAX_LEDGER_ENTRIES;
  }
  return list;
}

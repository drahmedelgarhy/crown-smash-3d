import { MAX_LEVEL } from '../game/Levels.js';
import { CANNON_SKINS, HERO_CATALOG } from '../game/AssetFactory.js';
import { SEASON_TRACK_SCHEMA, SEASONAL_MISSIONS_DEFAULT, getBallSpec, getLionOutfitSpec } from './SeasonSystem.js';
import {
  getIsoWeekKey,
  createDefaultWeeklyMissions,
  evaluateAchievements,
  appendLedgerEntry,
} from './EconomyEngine.js';
import {
  CITY_LAND_ZONES,
  CITY_VISUAL_STYLES,
  CITY_TIME_MODES,
  createInitialCityState,
  getBuildingSpec,
  getBuildingUpgradeCost,
  getBuildingYieldRate,
} from '../city/CitySchema.js';
import { validateBuildingPlacement } from '../city/CityGrid.js';

const STORAGE_KEY = 'egy_smash_3d_v6';
const LEGACY_KEY = 'egy_smash_3d_v3';

const DEFAULT_MISSIONS = [
  { id: 'levels', titleKey: 'mLevels', icon: './assets/icons/ico_trophy.png', progress: 0, target: 3, reward: 300, points: 120, claimed: false },
  { id: 'smash', titleKey: 'mSmash', icon: './assets/icons/ico_hammer.png', progress: 0, target: 40, reward: 250, points: 150, claimed: false },
  { id: 'upgrade', titleKey: 'mUpgrade', icon: './assets/icons/cannon_royal_gold.png', progress: 0, target: 1, reward: 220, points: 180, claimed: false },
  { id: 'boosters', titleKey: 'mBoosters', icon: './assets/icons/ico_rocket.png', progress: 0, target: 2, reward: 200, points: 150, claimed: false },
  { id: 'tnt', titleKey: 'mTnt', icon: './assets/icons/ico_mega.png', progress: 0, target: 2, reward: 180, points: 150, claimed: false },
];

export const DAILY_MILESTONES = [
  { id: 'ms_20', threshold: 20, coins: 150, diamonds: 4 },
  { id: 'ms_200', threshold: 200, coins: 350, diamonds: 8 },
  { id: 'ms_500', threshold: 500, coins: 650, diamonds: 14 },
  { id: 'ms_1000', threshold: 1000, coins: 1200, diamonds: 25 },
];

export const EGYPT_TEAMS = [
  {
    id: 'cairo',
    name: 'Cairo',
    badge: './assets/icons/ico_flame.png',
    points: 15480,
    capacity: '49/50',
    activity: 'High',
    members: [
      { name: 'Ahmed Elgarhy', level: 321, helps: 12 },
      { name: 'RubyRush', level: 412, helps: 9 },
      { name: 'Hossam', level: 388, helps: 8 },
      { name: 'Mada', level: 344, helps: 6 },
      { name: 'Judy', level: 315, helps: 5 },
    ],
  },
  {
    id: 'egypt_qamar',
    name: 'Egypt Qamar',
    badge: './assets/icons/ico_pyramid.png',
    points: 13190,
    capacity: '50/50',
    activity: 'High',
    members: [
      { name: 'Alaa', level: 327, helps: 8 },
      { name: 'TidalWave', level: 321, helps: 6 },
      { name: 'FlintSpark', level: 307, helps: 5 },
      { name: 'LunaWolf', level: 305, helps: 7 },
    ],
  },
  {
    id: 'alex_stars',
    name: 'Alex',
    badge: './assets/icons/ico_star.png',
    points: 11940,
    capacity: '35/50',
    activity: 'High',
    members: [
      { name: 'AlexandriaAce', level: 356, helps: 11 },
      { name: 'SeaPharaoh', level: 298, helps: 7 },
      { name: 'MinaWave', level: 274, helps: 4 },
    ],
  },
  {
    id: 'hamza_pharaohs',
    name: 'hamza',
    badge: './assets/icons/ico_trophy.png',
    points: 10840,
    capacity: '28/50',
    activity: 'Active',
    members: [
      { name: 'Hamza', level: 319, helps: 10 },
      { name: 'NubiaStar', level: 276, helps: 6 },
      { name: 'RamsesJr', level: 248, helps: 4 },
    ],
  },
  {
    id: 'mizo_kings',
    name: 'MIZO',
    badge: './assets/icons/ico_mega.png',
    points: 10650,
    capacity: '11/50',
    activity: 'Active',
    members: [
      { name: 'MIZO', level: 342, helps: 9 },
      { name: 'LuxorBlaze', level: 289, helps: 5 },
      { name: 'KarnakPro', level: 260, helps: 3 },
    ],
  },
];

const MOCK_PLAYERS = [
  { name: 'RogueByte', clan: '', score: 69214, country: 'GLOBAL', badge: './assets/icons/hero_young_pharaoh.png' },
  { name: 'STEVEN LANGKAWI', clan: 'NILE KINGS', score: 55871, country: 'GLOBAL', badge: './assets/icons/hero_karnak_engineer.png' },
  { name: 'Karina', clan: '', score: 53977, country: 'GLOBAL', badge: './assets/icons/hero_nile_mage.png' },
  { name: 'IngzBenks', clan: 'Cairo', score: 53531, country: 'GLOBAL', badge: './assets/icons/hero_desert_guardian.png' },
  { name: 'Nur', clan: '', score: 53245, country: 'GLOBAL', badge: './assets/icons/hero_young_pharaoh.png' },
  { name: 'shr33', clan: '', score: 52573, country: 'GLOBAL', badge: './assets/icons/hero_nile_mage.png' },
  { name: 'Bdclinic', clan: 'Egypt Qamar', score: 51504, country: 'GLOBAL', badge: './assets/icons/hero_karnak_engineer.png' },
  { name: 'CairoLegend', clan: 'Cairo', score: 43848, country: 'LOCAL', badge: './assets/icons/hero_young_pharaoh.png' },
  { name: 'NileKing', clan: 'Egypt Qamar', score: 41409, country: 'LOCAL', badge: './assets/icons/hero_desert_guardian.png' },
  { name: 'LuxorBlaze', clan: 'MIZO', score: 32104, country: 'LOCAL', badge: './assets/icons/hero_karnak_engineer.png' },
  { name: 'AlexandriaAce', clan: 'Alex', score: 26942, country: 'LOCAL', badge: './assets/icons/hero_nile_mage.png' },
  { name: 'OmarPharaoh', clan: 'Cairo', score: 25136, country: 'LOCAL', badge: './assets/icons/hero_young_pharaoh.png' },
  { name: 'GizaHawk', clan: 'hamza', score: 24804, country: 'LOCAL', badge: './assets/icons/hero_desert_guardian.png' },
];

const STREAK_RIVALS = [
  { name: 'IronClaw', points: 1496, icon: './assets/icons/hero_desert_guardian.png' },
  { name: 'DiceDemon', points: 522, icon: './assets/icons/hero_nile_mage.png' },
  { name: 'VortexVic', points: 332, icon: './assets/icons/hero_karnak_engineer.png' },
  { name: 'CairoAce', points: 185, icon: './assets/icons/hero_young_pharaoh.png' },
];

function createDefaultTeamFeed() {
  return [
    { id: 'f1', type: 'join', user: 'RubyRush' },
    { id: 'f2', type: 'life', user: 'RubyRush', avatar: './assets/icons/hero_nile_mage.png', current: 4, max: 5, helped: true },
    { id: 'f3', type: 'leave', user: 'Yahya' },
    { id: 'f4', type: 'join', user: 'Ahmed Elgarhy' },
    { id: 'f5', type: 'leave', user: 'Bosha' },
    { id: 'f6', type: 'join', user: 'Hossam' },
    { id: 'f7', type: 'life', user: 'Mada', avatar: './assets/icons/hero_karnak_engineer.png', current: 1, max: 5, helped: false },
    { id: 'f8', type: 'leave', user: 'medo' },
    { id: 'f9', type: 'join', user: 'Judy' },
  ];
}

function createDefaultBoatRace() {
  return {
    stage: 1,
    targetWins: 5,
    playerWins: 1,
    rivals: [
      { name: 'MarinaMax', color: '#e61c74', wins: 2, avatar: './assets/icons/hero_nile_mage.png' },
      { name: 'PaddlePaz', color: '#ff3b30', wins: 1, avatar: './assets/icons/hero_karnak_engineer.png' },
      { name: 'BayBelle', color: '#9926f5', wins: 2, avatar: './assets/icons/hero_desert_guardian.png' },
      { name: 'SpraySky', color: '#ff9500', wins: 3, avatar: './assets/icons/hero_young_pharaoh.png' },
    ],
    claimed: false,
  };
}

function createDefaultState() {
  return {
    lang: 'ar',
    currentLevel: 1,
    completedLevels: [],
    levelStars: {},
    coins: 2500,
    diamonds: 45,
    lives: 5,
    infiniteLivesUntil: 0,
    welcomeClaimed: false,
    equippedCannon: 'giza',
    ownedCannons: ['giza'],
    cannonUpgrades: {
      giza: { power: 1, sight: 1, charge: 1 },
    },
    equippedHero: 'young_pharaoh',
    ownedHeroes: ['young_pharaoh'],
    equippedLionCosmetic: 'pharaoh_default',
    ownedLionCosmetics: ['pharaoh_default'],
    lionLevel: 1,
    equippedBall: 'royal_blue',
    ownedBalls: ['royal_blue'],
    seasonXp: 0,
    claimedSeasonFreeTiers: [],
    streak: 0,
    bestStreak: 0,
    streakPoints: 22,
    totalSmashed: 0,
    firstTryWins: 0,
    chestProgress: 0,
    dailyGainPoints: 80,
    claimedMilestones: [],
    boatRace: createDefaultBoatRace(),
    towerTrap: {
      step: 1,
      maxSteps: 7,
      playersLeft: 84,
      claimed: false,
    },
    teamId: 'cairo',
    teamFeed: createDefaultTeamFeed(),
    boosters: {
      star: 5,
      infinity: 5,
      mega: 5,
      rocket: 5,
    },
    dailyGiftDate: null,
    claimedMapChests: [],
    claimedRunIds: [],
    missions: JSON.parse(JSON.stringify(DEFAULT_MISSIONS)),
    weeklyKey: getIsoWeekKey(),
    weeklyMissions: createDefaultWeeklyMissions(),
    seasonalMissions: SEASONAL_MISSIONS_DEFAULT.map((m) => ({ ...m, progress: 0, claimed: false })),
    claimedAchievements: [],
    rewardHistory: [],
    settings: {
      sound: true,
      music: true,
      haptics: true,
      quality: 'auto',
    },
    city: createInitialCityState(Date.now() - 45000),
  };
}

function migrateCannonId(id) {
  if (id === 'tut') return 'horus';
  if (id === 'crystal') return 'prism';
  if (id === 'ramses') return 'ra_solar';
  return CANNON_SKINS.some((c) => c.id === id) ? id : 'giza';
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

export class GameStore {
  constructor(customStorage = null) {
    this.storage =
      customStorage ||
      (typeof globalThis !== 'undefined' && globalThis.localStorage ? globalThis.localStorage : createMemoryStorage());
    this._runRewardCache = new Map();
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY) || this.storage.getItem(LEGACY_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();

      const ownedCannons =
        Array.isArray(parsed.ownedCannons) && parsed.ownedCannons.length > 0
          ? [...new Set(parsed.ownedCannons.map(migrateCannonId))]
          : def.ownedCannons;

      const equippedCannon = migrateCannonId(parsed.equippedCannon || 'giza');
      if (!ownedCannons.includes(equippedCannon)) ownedCannons.push(equippedCannon);

      const ownedHeroes =
        Array.isArray(parsed.ownedHeroes) && parsed.ownedHeroes.length > 0
          ? parsed.ownedHeroes.filter((id) => HERO_CATALOG.some((h) => h.id === id))
          : def.ownedHeroes;
      if (ownedHeroes.length === 0) ownedHeroes.push('young_pharaoh');

      const equippedHero = HERO_CATALOG.some((h) => h.id === parsed.equippedHero) ? parsed.equippedHero : 'young_pharaoh';
      const cannonUpgrades = { ...def.cannonUpgrades, ...(parsed.cannonUpgrades || {}) };
      ownedCannons.forEach((cid) => {
        if (!cannonUpgrades[cid]) cannonUpgrades[cid] = { power: 1, sight: 1, charge: 1 };
      });

      const mergedMissions = def.missions.map((dm) => {
        const found = Array.isArray(parsed.missions) ? parsed.missions.find((m) => m.id === dm.id) : null;
        return found ? { ...dm, ...found } : dm;
      });

      const ownedLionCosmetics =
        Array.isArray(parsed.ownedLionCosmetics) && parsed.ownedLionCosmetics.length > 0
          ? [...new Set(['pharaoh_default', ...parsed.ownedLionCosmetics])]
          : def.ownedLionCosmetics;
      const equippedLionCosmetic = ownedLionCosmetics.includes(parsed.equippedLionCosmetic)
        ? parsed.equippedLionCosmetic
        : 'pharaoh_default';
      const lionLevel =
        typeof parsed.lionLevel === 'number' && Number.isFinite(parsed.lionLevel)
          ? Math.max(1, Math.min(20, Math.floor(parsed.lionLevel)))
          : 1;

      const ownedBalls =
        Array.isArray(parsed.ownedBalls) && parsed.ownedBalls.length > 0
          ? [...new Set(['royal_blue', ...parsed.ownedBalls])]
          : def.ownedBalls;
      const equippedBall = ownedBalls.includes(parsed.equippedBall) ? parsed.equippedBall : 'royal_blue';

      const seasonXp = typeof parsed.seasonXp === 'number' && Number.isFinite(parsed.seasonXp) ? Math.max(0, Math.floor(parsed.seasonXp)) : 0;
      const claimedSeasonFreeTiers = Array.isArray(parsed.claimedSeasonFreeTiers)
        ? [...new Set(parsed.claimedSeasonFreeTiers.map((n) => Math.floor(Number(n))).filter((n) => n >= 1))]
        : [];

      const defCity = def.city;
      const rawCity = parsed.city && typeof parsed.city === 'object' ? parsed.city : null;
      let mergedCity = defCity;
      if (rawCity && Array.isArray(rawCity.buildings) && rawCity.buildings.length > 0) {
        const unlockedZones = Array.isArray(rawCity.unlockedZones)
          ? [...new Set(['core_plaza', ...rawCity.unlockedZones.filter((z) => CITY_LAND_ZONES.some((lz) => lz.id === z))])]
          : ['core_plaza'];
        const buildings = rawCity.buildings
          .filter((b) => b && typeof b.id === 'string' && getBuildingSpec(b.type) && Number.isFinite(Number(b.x)) && Number.isFinite(Number(b.z)))
          .map((b) => {
            const spec = getBuildingSpec(b.type);
            return {
              id: b.id,
              type: b.type,
              x: Number(b.x),
              z: Number(b.z),
              rotation: Number.isFinite(Number(b.rotation)) ? Number(b.rotation) : 0,
              level: Math.max(1, Math.min(spec.maxLevel || 5, Math.floor(Number(b.level) || 1))),
              lastCollectedAt: Number.isFinite(Number(b.lastCollectedAt)) ? Number(b.lastCollectedAt) : Date.now(),
            };
          });
        const playerPos =
          rawCity.playerPos && Number.isFinite(Number(rawCity.playerPos.x)) && Number.isFinite(Number(rawCity.playerPos.z))
            ? {
                x: Number(rawCity.playerPos.x),
                z: Number(rawCity.playerPos.z),
                yaw: Number.isFinite(Number(rawCity.playerPos.yaw)) ? Number(rawCity.playerPos.yaw) : Math.PI,
              }
            : defCity.playerPos;
        const inventory = Array.isArray(rawCity.inventory)
          ? rawCity.inventory
              .filter((it) => it && getBuildingSpec(it.type))
              .map((it) => ({ type: it.type, level: Math.max(1, Math.floor(Number(it.level) || 1)) }))
          : [];
        const unlockedStyles = Array.isArray(rawCity.unlockedStyles)
          ? [...new Set(['sandstone_classic', ...rawCity.unlockedStyles.filter((s) => CITY_VISUAL_STYLES.some((vs) => vs.id === s))])]
          : ['sandstone_classic'];
        const visualStyle = unlockedStyles.includes(rawCity.visualStyle) ? rawCity.visualStyle : 'sandstone_classic';
        const timeOfDay = CITY_TIME_MODES.includes(rawCity.timeOfDay) ? rawCity.timeOfDay : 'day';
        mergedCity = {
          version: 2,
          unlockedZones,
          visualStyle,
          unlockedStyles,
          timeOfDay,
          inventory,
          nextBuildingSeq: Math.max(buildings.length + 2, Math.floor(Number(rawCity.nextBuildingSeq) || 12)),
          buildings: buildings.length > 0 ? buildings : defCity.buildings,
          playerPos,
        };
      }

      const curWeekKey = getIsoWeekKey();
      const sameWeek = parsed.weeklyKey === curWeekKey && Array.isArray(parsed.weeklyMissions);
      const mergedWeekly = createDefaultWeeklyMissions().map((wm) => {
        if (!sameWeek) return wm;
        const found = parsed.weeklyMissions.find((p) => p && p.id === wm.id);
        return found ? { ...wm, progress: Math.min(wm.target, Math.max(0, Number(found.progress) || 0)), claimed: Boolean(found.claimed) } : wm;
      });

      const mergedSeasonalMissions = SEASONAL_MISSIONS_DEFAULT.map((sm) => {
        const found = Array.isArray(parsed.seasonalMissions)
          ? parsed.seasonalMissions.find((p) => p && p.id === sm.id)
          : null;
        return found
          ? { ...sm, progress: Math.min(sm.target, Math.max(0, Number(found.progress) || 0)), claimed: Boolean(found.claimed) }
          : { ...sm, progress: 0, claimed: false };
      });

      const claimedAchievements = Array.isArray(parsed.claimedAchievements)
        ? [...new Set(parsed.claimedAchievements.filter((id) => typeof id === 'string'))]
        : [];

      const rewardHistory = Array.isArray(parsed.rewardHistory) ? parsed.rewardHistory.slice(0, 50) : [];

      return {
        ...def,
        ...parsed,
        coins: Math.max(0, typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.floor(parsed.coins) : def.coins),
        diamonds: Math.max(0, typeof parsed.diamonds === 'number' && Number.isFinite(parsed.diamonds) ? Math.floor(parsed.diamonds) : def.diamonds),
        ownedCannons,
        equippedCannon,
        cannonUpgrades,
        ownedHeroes,
        equippedHero,
        ownedLionCosmetics,
        equippedLionCosmetic,
        lionLevel,
        ownedBalls,
        equippedBall,
        seasonXp,
        claimedSeasonFreeTiers,
        boosters: { ...def.boosters, ...(parsed.boosters || {}) },
        settings: { ...def.settings, ...(parsed.settings || {}) },
        levelStars: { ...(parsed.levelStars || {}) },
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        claimedMapChests: Array.isArray(parsed.claimedMapChests) ? parsed.claimedMapChests : [],
        claimedMilestones: Array.isArray(parsed.claimedMilestones) ? parsed.claimedMilestones : [],
        claimedRunIds: Array.isArray(parsed.claimedRunIds) ? parsed.claimedRunIds.slice(-32) : [],
        boatRace: parsed.boatRace && Array.isArray(parsed.boatRace.rivals) ? parsed.boatRace : def.boatRace,
        towerTrap: parsed.towerTrap ? { ...def.towerTrap, ...parsed.towerTrap } : def.towerTrap,
        missions: mergedMissions,
        weeklyKey: curWeekKey,
        weeklyMissions: mergedWeekly,
        seasonalMissions: mergedSeasonalMissions,
        claimedAchievements,
        rewardHistory,
        city: mergedCity,
      };
    } catch {
      return createDefaultState();
    }
  }

  save() {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore restricted storage mode
    }
    this.listeners.forEach((fn) => fn(this.state));
  }

  setLang(langCode) {
    this.state.lang = langCode || 'ar';
    this.save();
  }

  // ==================== CANNON & HERO PROGRESSION (LV 1-50) ====================
  getCannonUpgradeState(cannonId = this.state.equippedCannon) {
    const u = (this.state.cannonUpgrades && this.state.cannonUpgrades[cannonId]) || { power: 1, sight: 1, charge: 1 };
    const totalLevel = Math.min(50, Math.max(1, (u.power || 1) + (u.sight || 1) + (u.charge || 1) - 2));
    return {
      power: u.power || 1,
      sight: u.sight || 1,
      charge: u.charge || 1,
      totalLevel,
    };
  }

  getUpgradeCost(trackLevel) {
    return Math.round(180 + trackLevel * 145 + trackLevel * trackLevel * 18);
  }

  upgradeCannonTrack(cannonId, track) {
    if (!this.state.ownedCannons.includes(cannonId)) return false;
    if (!['power', 'sight', 'charge'].includes(track)) return false;
    if (!this.state.cannonUpgrades[cannonId]) {
      this.state.cannonUpgrades[cannonId] = { power: 1, sight: 1, charge: 1 };
    }
    const cur = this.state.cannonUpgrades[cannonId][track] || 1;
    const maxTrack = track === 'power' ? 20 : 16; // Combined max = 20 + 16 + 16 - 2 = Lv 50!
    if (cur >= maxTrack) return false;
    const cost = this.getUpgradeCost(cur);
    if (!this.spendCoins(cost)) return false;
    this.state.cannonUpgrades[cannonId][track] = cur + 1;
    this.incrementMission('upgrade', 1);
    this.addDailyGainPoints(45);
    this.save();
    return true;
  }

  getLionUpgradeCost(currentLevel = this.state.lionLevel || 1) {
    const lv = Math.max(1, Math.floor(currentLevel));
    return Math.round(350 + lv * 220 + lv * lv * 35);
  }

  upgradeLionCharacter() {
    const cur = Math.max(1, Math.floor(this.state.lionLevel || 1));
    if (cur >= 20) return false;
    const cost = this.getLionUpgradeCost(cur);
    if (!this.spendCoins(cost)) return false;
    this.state.lionLevel = cur + 1;
    this.incrementMission('upgrade', 1);
    this.addDailyGainPoints(60);
    this.save();
    return true;
  }

  getActiveLoadout() {
    const cannon = CANNON_SKINS.find((c) => c.id === this.state.equippedCannon) || CANNON_SKINS[0];
    const hero = HERO_CATALOG.find((h) => h.id === this.state.equippedHero) || HERO_CATALOG[0];
    const up = this.getCannonUpgradeState(cannon.id);
    const lionLevel = Math.max(1, Math.min(20, Math.floor(this.state.lionLevel || 1)));

    const powerMult = Number((cannon.basePower * (1 + (up.power - 1) * 0.035) * hero.powerMult).toFixed(2));
    const sightDots = Math.min(16, 8 + Math.floor(up.sight * 0.5) + (hero.sightBonus || 0));
    const chargeLv = Math.max(1, Math.min(16, up.charge || 1));
    const fireIntervalSec = Number(Math.max(0.11, 0.26 - (chargeLv - 1) * 0.01).toFixed(3));
    const recoilRecoveryRate = Number((14 + (chargeLv - 1) * 1.1).toFixed(2));
    const lionGoldBonus = Number(((lionLevel - 1) * 0.04).toFixed(2));
    const lionBonusBalls = lionLevel >= 12 ? 2 : lionLevel >= 5 ? 1 : 0;
    const goldMult = Number(((hero.goldMult || 1.0) + lionGoldBonus).toFixed(2));
    const bonusBalls = (hero.bonusBalls || 0) + lionBonusBalls;
    const citySpeedBonus = Number((Math.floor((lionLevel - 1) / 2) * 0.18).toFixed(2));

    return {
      cannonId: cannon.id,
      heroId: hero.id,
      cannonLevel: up.totalLevel,
      lionLevel,
      powerMult,
      sightDots,
      chargeLevel: chargeLv,
      fireIntervalSec,
      recoilRecoveryRate,
      goldMult,
      bonusBalls,
      citySpeedBonus,
      lionCosmetic: this.state.equippedLionCosmetic || 'pharaoh_default',
      equippedBall: this.state.equippedBall || 'royal_blue',
      upgrades: up,
    };
  }

  buyOrEquipCannon(cannonId) {
    const spec = CANNON_SKINS.find((c) => c.id === cannonId);
    if (!spec) return false;
    if (this.state.ownedCannons.includes(cannonId)) {
      this.state.equippedCannon = cannonId;
      this.save();
      return true;
    }
    const ok = spec.currency === 'diamonds' ? this.spendDiamonds(spec.cost) : this.spendCoins(spec.cost);
    if (!ok) return false;
    this.state.ownedCannons.push(cannonId);
    this.state.cannonUpgrades[cannonId] = { power: 1, sight: 1, charge: 1 };
    this.state.equippedCannon = cannonId;
    this.addDailyGainPoints(60);
    this.save();
    return true;
  }

  buyOrEquipHero(heroId) {
    const spec = HERO_CATALOG.find((h) => h.id === heroId);
    if (!spec) return false;
    if (this.state.ownedHeroes.includes(heroId)) {
      this.state.equippedHero = heroId;
      this.save();
      return true;
    }
    const ok = spec.currency === 'diamonds' ? this.spendDiamonds(spec.cost) : this.spendCoins(spec.cost);
    if (!ok) return false;
    this.state.ownedHeroes.push(heroId);
    this.state.equippedHero = heroId;
    this.addDailyGainPoints(80);
    this.save();
    return true;
  }

  // ==================== DUAL ECONOMY: GOLD COINS + NILE DIAMONDS ====================
  claimWelcomeGift() {
    if (this.state.welcomeClaimed) return false;
    this.state.welcomeClaimed = true;
    this.state.coins += 10000;
    this.state.diamonds += 30;
    this.state.boosters.star += 3;
    this.state.boosters.infinity += 3;
    this.state.boosters.mega += 3;
    this.state.boosters.rocket += 3;
    this.save();
    return true;
  }

  addCoins(amount) {
    this.state.coins = Math.max(0, this.state.coins + Math.round(amount));
    this.save();
  }

  spendCoins(amount) {
    if (this.state.coins < amount) return false;
    this.state.coins -= amount;
    this.save();
    return true;
  }

  addDiamonds(amount) {
    this.state.diamonds = Math.max(0, this.state.diamonds + Math.round(amount));
    this.save();
  }

  spendDiamonds(amount) {
    if (this.state.diamonds < amount) return false;
    this.state.diamonds -= amount;
    this.save();
    return true;
  }

  addBooster(type, count = 1) {
    if (this.state.boosters[type] === undefined) return;
    this.state.boosters[type] += count;
    this.save();
  }

  consumeBooster(type) {
    if (!this.state.boosters[type] || this.state.boosters[type] <= 0) return false;
    this.state.boosters[type] -= 1;
    this.incrementMission('boosters', 1);
    this.save();
    return true;
  }

  _recordLedger(source, deltaCoins = 0, deltaDiamonds = 0) {
    if (!deltaCoins && !deltaDiamonds) return;
    this.state.rewardHistory = appendLedgerEntry(this.state.rewardHistory, {
      source,
      deltaCoins,
      deltaDiamonds,
      coinsAfter: this.state.coins || 0,
      diamondsAfter: this.state.diamonds || 0,
    });
  }

  getRewardHistory(limit = 25) {
    const list = Array.isArray(this.state.rewardHistory) ? this.state.rewardHistory : [];
    return list.slice(0, Math.max(1, limit));
  }

  // ==================== DAILY, WEEKLY, ACHIEVEMENT & SEASONAL PROGRESSION ====================
  addDailyGainPoints(pts) {
    this.state.dailyGainPoints = Math.min(1000, (this.state.dailyGainPoints || 0) + pts);
  }

  incrementMission(id, amount = 1) {
    const m = this.state.missions.find((item) => item.id === id);
    if (m && !m.claimed) {
      m.progress = Math.min(m.target, m.progress + amount);
    }
    // Mirror progress cleanly into Weekly & Seasonal Missions
    if (id === 'levels') {
      this._incWeekly('wk_levels', amount);
      this._incSeasonal('sm_arena_wins', amount);
    } else if (id === 'smash') {
      this._incWeekly('wk_smash', amount);
      this._incSeasonal('sm_smash_pieces', amount);
    } else if (id === 'upgrade') {
      this._incWeekly('wk_upgrades', amount);
      this._incSeasonal('sm_workshop_upg', amount);
    } else if (id === 'city') {
      this._incWeekly('wk_city', amount);
      this._incSeasonal('sm_city_actions', amount);
    }
    this.save();
  }

  _incWeekly(id, amount = 1) {
    if (!Array.isArray(this.state.weeklyMissions)) return;
    const wm = this.state.weeklyMissions.find((w) => w.id === id);
    if (!wm || wm.claimed) return;
    wm.progress = Math.min(wm.target, wm.progress + amount);
  }

  _incSeasonal(id, amount = 1) {
    if (!Array.isArray(this.state.seasonalMissions)) return;
    const sm = this.state.seasonalMissions.find((item) => item.id === id);
    if (!sm || sm.claimed) return;
    sm.progress = Math.min(sm.target, sm.progress + amount);
  }

  claimMission(id) {
    const m = this.state.missions.find((item) => item.id === id);
    if (!m || m.claimed || m.progress < m.target) return 0;
    m.claimed = true;
    this.state.coins += m.reward;
    this._recordLedger(`daily_mission:${id}`, m.reward, 0);
    this.addDailyGainPoints(m.points || 120);
    this.save();
    return m.reward;
  }

  claimWeeklyMission(id) {
    if (!Array.isArray(this.state.weeklyMissions)) return null;
    const wm = this.state.weeklyMissions.find((item) => item.id === id);
    if (!wm || wm.claimed || wm.progress < wm.target) return null;
    wm.claimed = true;
    this.state.coins += wm.coins;
    this.state.diamonds += wm.diamonds;
    this._recordLedger(`weekly_mission:${id}`, wm.coins, wm.diamonds);
    this.save();
    return { id: wm.id, coins: wm.coins, diamonds: wm.diamonds };
  }

  getAchievements() {
    return evaluateAchievements(this.state);
  }

  claimAchievement(achId) {
    const list = this.getAchievements();
    const target = list.find((a) => a.id === achId);
    if (!target || !target.ready || target.claimed) return null;
    if (!Array.isArray(this.state.claimedAchievements)) this.state.claimedAchievements = [];
    if (this.state.claimedAchievements.includes(achId)) return null;
    this.state.claimedAchievements.push(achId);
    this.state.coins += target.coins;
    this.state.diamonds += target.diamonds;
    this._recordLedger(`achievement:${achId}`, target.coins, target.diamonds);
    this.save();
    return { id: target.id, coins: target.coins, diamonds: target.diamonds };
  }

  claimSeasonalMission(id) {
    if (!Array.isArray(this.state.seasonalMissions)) return null;
    const sm = this.state.seasonalMissions.find((item) => item.id === id);
    if (!sm || sm.claimed || sm.progress < sm.target) return null;
    sm.claimed = true;
    this.state.seasonXp = (this.state.seasonXp || 0) + sm.xpReward;
    this.save();
    return { id: sm.id, xpReward: sm.xpReward, seasonXp: this.state.seasonXp };
  }

  canClaimMilestone(msId) {
    const ms = DAILY_MILESTONES.find((m) => m.id === msId);
    if (!ms) return false;
    return this.state.dailyGainPoints >= ms.threshold && !this.state.claimedMilestones.includes(msId);
  }

  claimMilestone(msId) {
    if (!this.canClaimMilestone(msId)) return null;
    const ms = DAILY_MILESTONES.find((m) => m.id === msId);
    this.state.claimedMilestones.push(msId);
    this.state.coins += ms.coins;
    this.state.diamonds += ms.diamonds;
    this._recordLedger(`daily_milestone:${msId}`, ms.coins, ms.diamonds);
    this.save();
    return ms;
  }

  hasUnclaimedMissions() {
    const anyMission = this.state.missions.some((m) => !m.claimed && m.progress >= m.target);
    const anyWeekly = Array.isArray(this.state.weeklyMissions) && this.state.weeklyMissions.some((w) => !w.claimed && w.progress >= w.target);
    const anyAch = this.getAchievements().some((a) => a.ready);
    const anyMs = DAILY_MILESTONES.some((ms) => this.canClaimMilestone(ms.id));
    return anyMission || anyWeekly || anyAch || anyMs;
  }

  // ==================== COMPETITIONS: BOAT RACE, TOWER TRAP, STREAK WHEEL, TEAMS ====================
  getStreakMultiplier() {
    const s = this.state.streak || 0;
    if (s >= 6) return 20;
    if (s >= 4) return 10;
    if (s >= 2) return 5;
    return 1;
  }

  claimBoatRaceReward() {
    const br = this.state.boatRace;
    if (!br || br.playerWins < br.targetWins) return null;
    const reward = { coins: 500 + br.stage * 150, diamonds: 12 + br.stage * 3 };
    this.state.coins += reward.coins;
    this.state.diamonds += reward.diamonds;
    this.state.boatRace = {
      ...createDefaultBoatRace(),
      stage: br.stage + 1,
      playerWins: 0,
      rivals: createDefaultBoatRace().rivals.map((r) => ({ ...r, wins: Math.floor(Math.random() * 2) })),
    };
    this.save();
    return reward;
  }

  resetBoatRace() {
    this.state.boatRace = {
      ...createDefaultBoatRace(),
      stage: this.state.boatRace.stage || 1,
      playerWins: 0,
      rivals: createDefaultBoatRace().rivals.map((r) => ({ ...r, wins: 0 })),
    };
    this.save();
  }

  claimTowerTrapReward() {
    const tt = this.state.towerTrap;
    if (!tt || tt.step < tt.maxSteps) return null;
    const reward = { coins: 1000, diamonds: 25 };
    this.state.coins += reward.coins;
    this.state.diamonds += reward.diamonds;
    this.state.towerTrap = { step: 0, maxSteps: 7, playersLeft: 100, claimed: false };
    this.save();
    return reward;
  }

  joinTeam(teamId) {
    if (!EGYPT_TEAMS.some((tm) => tm.id === teamId)) return;
    this.state.teamId = teamId;
    this.save();
  }

  getStreakBoard(playerDisplayName = 'Pharaoh Hero') {
    const list = STREAK_RIVALS.map((r) => ({ ...r, isMe: false }));
    list.push({
      name: playerDisplayName,
      points: this.state.streakPoints || 22,
      icon: './assets/egy_avatar.jpg',
      isMe: true,
    });
    list.sort((a, b) => b.points - a.points);
    return list;
  }

  // ==================== DAILY GIFT & MAP CHESTS ====================
  canClaimDailyGift() {
    const today = new Date().toISOString().slice(0, 10);
    return this.state.dailyGiftDate !== today;
  }

  claimDailyGift(reward) {
    this.state.dailyGiftDate = new Date().toISOString().slice(0, 10);
    if (reward.kind === 'coins') {
      this.state.coins += reward.amount;
    } else if (reward.kind === 'diamonds') {
      this.state.diamonds += reward.amount;
    } else if (reward.kind === 'booster') {
      this.state.boosters[reward.booster] = (this.state.boosters[reward.booster] || 0) + reward.amount;
    }
    this.addDailyGainPoints(40);
    this.save();
  }

  canClaimMapChest(milestoneLv) {
    return (
      this.state.completedLevels.includes(milestoneLv) &&
      !this.state.claimedMapChests.includes(milestoneLv)
    );
  }

  claimMapChest(milestoneLv) {
    if (!this.canClaimMapChest(milestoneLv)) return null;
    this.state.claimedMapChests.push(milestoneLv);
    const isMajor = milestoneLv % 10 === 0;
    const coins = isMajor ? 450 : 220;
    const diamonds = isMajor ? 10 : 5;
    const boosterKeys = ['star', 'infinity', 'mega', 'rocket'];
    const booster = boosterKeys[(Math.floor(milestoneLv / 5)) % boosterKeys.length];
    const boosterQty = isMajor ? 2 : 1;
    this.state.coins += coins;
    this.state.diamonds += diamonds;
    this.state.boosters[booster] = (this.state.boosters[booster] || 0) + boosterQty;
    this.save();
    return { coins, diamonds, booster, boosterQty };
  }

  // ==================== IDEMPOTENT LEVEL OUTCOMES ====================
  recordLevelWin(levelNumOrOpts, piecesSmashed = 0, ballsLeft = 0, isSuperHard = false, stars = 3, skillBonusCoins = 0, runId = null) {
    let opts;
    if (typeof levelNumOrOpts === 'object' && levelNumOrOpts !== null) {
      opts = levelNumOrOpts;
    } else {
      opts = {
        levelNum: levelNumOrOpts,
        piecesSmashed,
        ballsLeft,
        isSuperHard,
        stars,
        skillBonusCoins,
        runId,
      };
    }

    const levelNum = Math.max(1, Math.floor(opts.levelNum || opts.levelId || 1));
    const earnedStars = Math.max(1, Math.min(3, Math.floor(opts.stars || 1)));
    const effectiveRunId = opts.runId || null;

    if (!Array.isArray(this.state.claimedRunIds)) {
      this.state.claimedRunIds = [];
    }

    // 1. Strict Per-Run Idempotency Guard: duplicate invocation for the same runId grants ZERO duplicate currency!
    if (effectiveRunId && this.state.claimedRunIds.includes(effectiveRunId)) {
      const cached = this._runRewardCache.get(effectiveRunId);
      return (
        cached || {
          runId: effectiveRunId,
          levelId: levelNum,
          baseCoins: 0,
          bonusBalls: 0,
          skillBonus: 0,
          totalEarned: 0,
          diamondsEarned: 0,
          chestBonus: 0,
          seasonXpEarned: 0,
          seasonXp: this.state.seasonXp || 0,
          stars: earnedStars,
          isFirstClear: false,
          starUpgradeDelta: 0,
          duplicateRunRejected: true,
          streakMult: this.getStreakMultiplier(),
          boatWins: this.state.boatRace ? this.state.boatRace.playerWins : 0,
          towerStep: this.state.towerTrap ? this.state.towerTrap.step : 0,
        }
      );
    }

    if (effectiveRunId) {
      this.state.claimedRunIds.push(effectiveRunId);
      if (this.state.claimedRunIds.length > 32) {
        this.state.claimedRunIds.shift();
      }
    }

    // 2. First-Clear vs Star-Improvement vs Repeat-Replay Guard:
    // Restarting, refreshing, or replaying an already-completed level can NEVER duplicate first-clear rewards!
    const isFirstClear = !this.state.completedLevels.includes(levelNum);
    const prevStars = this.state.levelStars[levelNum] || 0;
    const starUpgradeDelta = Math.max(0, earnedStars - prevStars);
    this.state.levelStars[levelNum] = Math.max(prevStars, earnedStars);

    const loadout = this.getActiveLoadout();
    let baseCoins = 0;
    let bonusBalls = 0;
    let skillBonus = 0;
    let diamondsEarned = 0;
    let chestBonus = 0;

    if (isFirstClear) {
      this.state.completedLevels.push(levelNum);
      this.state.firstTryWins += 1;
      if (levelNum >= this.state.currentLevel && levelNum < MAX_LEVEL) {
        this.state.currentLevel = levelNum + 1;
      }

      baseCoins = Math.round((opts.isSuperHard ? 180 : 80) * loadout.goldMult);
      bonusBalls = Math.max(0, opts.ballsLeft || 0) * 15;
      skillBonus = Math.max(0, opts.skillBonusCoins || 0);
      diamondsEarned = (opts.isSuperHard ? 8 : 3) + (earnedStars === 3 ? 2 : earnedStars === 2 ? 1 : 0);

      this.state.streak += 1;
      this.state.bestStreak = Math.max(this.state.bestStreak, this.state.streak);
      const mult = this.getStreakMultiplier();
      this.state.streakPoints = (this.state.streakPoints || 0) + 15 * mult;

      if (this.state.boatRace && this.state.boatRace.playerWins < this.state.boatRace.targetWins) {
        this.state.boatRace.playerWins = Math.min(this.state.boatRace.targetWins, this.state.boatRace.playerWins + 1);
        const rIdx = levelNum % this.state.boatRace.rivals.length;
        const rv = this.state.boatRace.rivals[rIdx];
        if (rv && rv.wins < this.state.boatRace.targetWins - 1 && Math.random() < 0.45) {
          rv.wins += 1;
        }
      }
      if (this.state.towerTrap && this.state.towerTrap.step < this.state.towerTrap.maxSteps) {
        this.state.towerTrap.step += 1;
        this.state.towerTrap.playersLeft = Math.max(12, Math.round(100 * Math.pow(0.76, this.state.towerTrap.step)));
      }

      this.addDailyGainPoints(45 + earnedStars * 10);

      this.state.chestProgress += 1;
      if (this.state.chestProgress >= 5) {
        this.state.chestProgress = 0;
        chestBonus = 300;
        this.state.coins += chestBonus;
        this.state.diamonds += 6;
      }

      this.incrementMission('levels', 1);
      this.incrementMission('smash', Math.max(0, opts.piecesSmashed || 0));
    } else if (starUpgradeDelta > 0) {
      // Replay improved star rating: award ONLY the newly earned star delta!
      baseCoins = starUpgradeDelta * 30;
      diamondsEarned = starUpgradeDelta;
    }

    let seasonXpEarned = 0;
    if (isFirstClear) {
      seasonXpEarned = 60 + earnedStars * 15;
    } else if (starUpgradeDelta > 0) {
      seasonXpEarned = 45;
    } else {
      seasonXpEarned = 25;
    }
    this.state.seasonXp = (this.state.seasonXp || 0) + seasonXpEarned;

    const totalEarned = baseCoins + bonusBalls + skillBonus;
    this.state.coins += totalEarned;
    this.state.diamonds += diamondsEarned;
    this._recordLedger(`level_win:${levelNum}`, totalEarned + chestBonus, diamondsEarned + (chestBonus > 0 ? 6 : 0));
    this.state.totalSmashed += Math.max(0, opts.piecesSmashed || 0);
    this.save();

    const summary = {
      runId: effectiveRunId,
      levelId: levelNum,
      baseCoins,
      bonusBalls,
      skillBonus,
      totalEarned,
      diamondsEarned,
      chestBonus,
      seasonXpEarned,
      seasonXp: this.state.seasonXp,
      stars: earnedStars,
      shotsUsed: opts.shotsUsed || 1,
      mandatoryCleared: opts.mandatoryCleared || 0,
      mandatoryTotal: opts.mandatoryTotal || 0,
      isFirstClear,
      starUpgradeDelta,
      duplicateRunRejected: false,
      streakMult: this.getStreakMultiplier(),
      boatWins: this.state.boatRace ? this.state.boatRace.playerWins : 0,
      towerStep: this.state.towerTrap ? this.state.towerTrap.step : 0,
    };

    if (effectiveRunId) {
      this._runRewardCache.set(effectiveRunId, summary);
    }
    return summary;
  }

  recordLevelFail(piecesSmashed, nowMs = Date.now()) {
    this.state.streak = 0;
    this.state.totalSmashed += piecesSmashed;
    if (this.state.towerTrap && this.state.towerTrap.step > 0 && this.state.towerTrap.step < this.state.towerTrap.maxSteps) {
      this.state.towerTrap.step = 0;
      this.state.towerTrap.playersLeft = 100;
    }
    this.incrementMission('smash', piecesSmashed);
    const heartResult = this.consumeHeart(nowMs);
    this.save();
    return heartResult;
  }

  toggleSetting(key) {
    if (this.state.settings[key] === undefined) return false;
    this.state.settings[key] = !this.state.settings[key];
    this.save();
    return this.state.settings[key];
  }

  getPendingTeamHelpsCount() {
    if (!Array.isArray(this.state.teamFeed)) return 0;
    return this.state.teamFeed.filter((item) => item.type === 'life' && !item.helped && !item.isMe).length;
  }

  helpTeammate(feedId) {
    if (!Array.isArray(this.state.teamFeed)) return 0;
    const item = this.state.teamFeed.find((f) => f.id === feedId);
    if (!item || item.type !== 'life' || item.helped) return 0;
    item.helped = true;
    item.current = Math.min(item.max || 5, (item.current || 1) + 1);
    const rewardCoins = 50;
    this.state.coins += rewardCoins;
    this.save();
    return rewardCoins;
  }

  requestTeamLives(userName = 'Ahmed Elgarhy') {
    if (!Array.isArray(this.state.teamFeed)) this.state.teamFeed = [];
    this.state.teamFeed.push({
      id: `req_${Date.now()}`,
      type: 'life',
      user: userName,
      avatar: './assets/icons/hero_young_pharaoh.png',
      current: 2,
      max: 5,
      helped: true,
      isMe: true,
    });
    if (this.state.teamFeed.length > 14) this.state.teamFeed.shift();
    this.state.lives = 5;
    this.save();
  }

  postTeamMessage(userName = 'Ahmed Elgarhy', text = '') {
    if (!Array.isArray(this.state.teamFeed)) this.state.teamFeed = [];
    this.state.teamFeed.push({
      id: `msg_${Date.now()}`,
      type: 'msg',
      user: userName,
      text,
    });
    if (this.state.teamFeed.length > 14) this.state.teamFeed.shift();
    this.save();
  }

  getLeaderboard(scope = 'GLOBAL', playerDisplayName = 'Pharaoh Hero') {
    const myTeam = EGYPT_TEAMS.find((tm) => tm.id === this.state.teamId) || EGYPT_TEAMS[0];
    const playerLevelScore = Math.max(this.state.currentLevel, this.state.completedLevels.length + 1);
    const list = MOCK_PLAYERS.filter((p) => scope === 'GLOBAL' || p.country === 'LOCAL').map((p) => ({
      ...p,
      isMe: false,
    }));
    list.push({
      name: playerDisplayName,
      clan: myTeam ? myTeam.name : 'Cairo',
      score: playerLevelScore,
      country: 'LOCAL',
      badge: './assets/icons/hero_young_pharaoh.png',
      isMe: true,
    });
    list.sort((a, b) => b.score - a.score);
    return list;
  }

  buyBall(ballId, costOverride = null, currencyOverride = null) {
    if (!Array.isArray(this.state.ownedBalls)) this.state.ownedBalls = ['royal_blue'];
    if (this.state.ownedBalls.includes(ballId)) return this.equipBall(ballId);
    const spec = getBallSpec(ballId);
    if (!spec || spec.id !== ballId) return false;
    if (spec.currency === 'season' && costOverride === null) return false;
    const currency = currencyOverride || (spec.currency === 'diamonds' ? 'diamonds' : 'coins');
    const cost = Math.max(0, Math.floor(costOverride !== null ? costOverride : spec.cost || 0));
    if ((this.state[currency] || 0) < cost) return false;
    this.state[currency] -= cost;
    this.state.ownedBalls.push(ballId);
    this.state.equippedBall = ballId;
    this.save();
    return true;
  }

  equipBall(ballId) {
    if (!Array.isArray(this.state.ownedBalls)) this.state.ownedBalls = ['royal_blue'];
    if (!this.state.ownedBalls.includes(ballId)) return false;
    this.state.equippedBall = ballId;
    this.save();
    return true;
  }

  buyLionCosmetic(cosmeticId) {
    if (!cosmeticId) return false;
    if (!Array.isArray(this.state.ownedLionCosmetics)) this.state.ownedLionCosmetics = ['pharaoh_default'];
    if (this.state.ownedLionCosmetics.includes(cosmeticId)) {
      return this.equipLionCosmetic(cosmeticId);
    }
    const spec = getLionOutfitSpec(cosmeticId);
    if (!spec || spec.id !== cosmeticId || spec.currency === 'season') return false;
    const currency = spec.currency === 'diamonds' ? 'diamonds' : 'coins';
    const cost = Math.max(0, Math.floor(spec.cost || 0));
    if ((this.state[currency] || 0) < cost) return false;
    this.state[currency] -= cost;
    this.state.ownedLionCosmetics.push(cosmeticId);
    this.state.equippedLionCosmetic = cosmeticId;
    this.save();
    return true;
  }

  unlockLionCosmetic(cosmeticId) {
    if (!cosmeticId) return false;
    if (!Array.isArray(this.state.ownedLionCosmetics)) this.state.ownedLionCosmetics = ['pharaoh_default'];
    if (!this.state.ownedLionCosmetics.includes(cosmeticId)) {
      this.state.ownedLionCosmetics.push(cosmeticId);
      this.save();
    }
    return true;
  }

  equipLionCosmetic(cosmeticId) {
    if (!Array.isArray(this.state.ownedLionCosmetics)) this.state.ownedLionCosmetics = ['pharaoh_default'];
    if (!this.state.ownedLionCosmetics.includes(cosmeticId)) return false;
    this.state.equippedLionCosmetic = cosmeticId;
    this.save();
    return true;
  }

  hasClaimableSeasonFreeReward(schema = SEASON_TRACK_SCHEMA) {
    const xp = this.state.seasonXp || 0;
    const claimed = Array.isArray(this.state.claimedSeasonFreeTiers) ? this.state.claimedSeasonFreeTiers : [];
    return schema.tiers.some((t) => xp >= t.xpRequired && !claimed.includes(t.tier));
  }

  claimSeasonFreeTier(tierNum, schema = SEASON_TRACK_SCHEMA) {
    const num = Math.floor(Number(tierNum));
    const tier = schema.tiers.find((t) => t.tier === num);
    if (!tier || !tier.freeReward) return null;
    if ((this.state.seasonXp || 0) < tier.xpRequired) return null;
    if (!Array.isArray(this.state.claimedSeasonFreeTiers)) this.state.claimedSeasonFreeTiers = [];
    if (this.state.claimedSeasonFreeTiers.includes(num)) return null;

    this.state.claimedSeasonFreeTiers.push(num);
    const rew = tier.freeReward;
    if (rew.kind === 'coins') {
      this.state.coins += rew.amount || 0;
    } else if (rew.kind === 'diamonds') {
      this.state.diamonds += rew.amount || 0;
    } else if (rew.kind === 'booster') {
      if (!this.state.boosters) this.state.boosters = {};
      this.state.boosters[rew.itemId] = (this.state.boosters[rew.itemId] || 0) + (rew.amount || 1);
    } else if (rew.kind === 'ball') {
      if (!Array.isArray(this.state.ownedBalls)) this.state.ownedBalls = ['royal_blue'];
      if (!this.state.ownedBalls.includes(rew.itemId)) this.state.ownedBalls.push(rew.itemId);
      this.state.equippedBall = rew.itemId;
    } else if (rew.kind === 'cosmetic') {
      if (!Array.isArray(this.state.ownedLionCosmetics)) this.state.ownedLionCosmetics = ['pharaoh_default'];
      if (!this.state.ownedLionCosmetics.includes(rew.itemId)) this.state.ownedLionCosmetics.push(rew.itemId);
      this.state.equippedLionCosmetic = rew.itemId;
    } else if (rew.kind === 'cityDecor') {
      const city = this.getCityState();
      city.inventory.push({ type: rew.itemId, level: 1 });
    } else if (rew.kind === 'grandChest') {
      this.state.coins += rew.coins || 2500;
      this.state.diamonds += rew.diamonds || 25;
      this._recordLedger(`season_tier:${num}`, rew.coins || 2500, rew.diamonds || 25);
    }

    if (rew.kind === 'coins') this._recordLedger(`season_tier:${num}`, rew.amount || 0, 0);
    if (rew.kind === 'diamonds') this._recordLedger(`season_tier:${num}`, 0, rew.amount || 0);

    this.save();
    return { tier: num, reward: rew };
  }

  setQualitySetting(tier = 'auto') {
    const valid = ['auto', 'high', 'eco'].includes(tier) ? tier : 'auto';
    if (!this.state.settings) this.state.settings = { sound: true, music: true, haptics: true, quality: valid };
    this.state.settings.quality = valid;
    this.save();
    return valid;
  }

  // ==================== KINGDOM CITY PERSISTENCE & ATOMIC ECONOMY ====================
  getCityState() {
    if (!this.state.city || !Array.isArray(this.state.city.buildings)) {
      this.state.city = createInitialCityState(Date.now() - 45000);
    }
    if (!Array.isArray(this.state.city.inventory)) this.state.city.inventory = [];
    if (!Array.isArray(this.state.city.unlockedStyles) || !this.state.city.unlockedStyles.length) {
      this.state.city.unlockedStyles = ['sandstone_classic'];
    }
    if (!this.state.city.visualStyle) this.state.city.visualStyle = 'sandstone_classic';
    if (!CITY_TIME_MODES.includes(this.state.city.timeOfDay)) this.state.city.timeOfDay = 'day';
    return this.state.city;
  }

  saveCityPlayerPos(x, z, yaw = Math.PI) {
    const city = this.getCityState();
    city.playerPos = {
      x: +Number(x).toFixed(2),
      z: +Number(z).toFixed(2),
      yaw: +Number(yaw).toFixed(3),
    };
    this.save();
  }

  setCityTimeOfDay(mode = 'day') {
    const city = this.getCityState();
    const next = CITY_TIME_MODES.includes(mode) ? mode : 'day';
    city.timeOfDay = next;
    this.save();
    return next;
  }

  cycleCityTimeOfDay() {
    const city = this.getCityState();
    const idx = CITY_TIME_MODES.indexOf(city.timeOfDay || 'day');
    const next = CITY_TIME_MODES[(idx + 1) % CITY_TIME_MODES.length];
    return this.setCityTimeOfDay(next);
  }

  unlockOrSelectCityStyle(styleId) {
    const city = this.getCityState();
    const spec = CITY_VISUAL_STYLES.find((s) => s.id === styleId);
    if (!spec) return { ok: false, reason: 'unknown_style' };
    if (city.unlockedStyles.includes(styleId)) {
      city.visualStyle = styleId;
      this.save();
      return { ok: true, style: spec, cost: 0 };
    }
    const cur = spec.costCurrency === 'diamonds' ? 'diamonds' : 'coins';
    const cost = Math.max(0, Math.floor(spec.cost || 0));
    if ((this.state[cur] || 0) < cost) {
      return { ok: false, reason: 'insufficient_funds', currency: cur, cost };
    }
    this.state[cur] -= cost;
    city.unlockedStyles.push(styleId);
    city.visualStyle = styleId;
    this.save();
    return { ok: true, style: spec, currency: cur, cost };
  }

  storeCityBuilding(id) {
    const city = this.getCityState();
    const idx = city.buildings.findIndex((b) => b.id === id);
    if (idx === -1) return { ok: false, reason: 'not_found' };
    const bld = city.buildings[idx];
    const spec = getBuildingSpec(bld.type);
    if (!spec || spec.removable === false || spec.category === 'core') {
      return { ok: false, reason: 'not_removable' };
    }
    city.buildings.splice(idx, 1);
    city.inventory.push({ type: bld.type, level: bld.level || 1 });
    this.save();
    return { ok: true, type: bld.type, level: bld.level || 1, inventoryCount: city.inventory.length };
  }

  placeCityBuilding({ type, x, z, rotation = 0, extraObstacles = [], fromInventory = false }) {
    const city = this.getCityState();
    const spec = getBuildingSpec(type);
    if (!spec || !spec.buildable) {
      return { ok: false, reason: 'not_buildable' };
    }
    const existingCount = city.buildings.filter((b) => b.type === type).length;
    if (spec.maxCount && existingCount >= spec.maxCount) {
      return { ok: false, reason: 'max_count_reached' };
    }

    const check = validateBuildingPlacement({
      type,
      x,
      z,
      rotation,
      buildings: city.buildings,
      unlockedZones: city.unlockedZones,
      extraObstacles,
    });
    if (!check.valid) {
      return { ok: false, reason: check.reason };
    }

    let currency = spec.costCurrency === 'diamonds' ? 'diamonds' : 'coins';
    let cost = Math.max(0, Math.floor(spec.cost || 0));
    let placedLevel = 1;

    if (fromInventory) {
      const invIdx = city.inventory.findIndex((item) => item.type === type);
      if (invIdx === -1) {
        return { ok: false, reason: 'not_in_inventory' };
      }
      const popped = city.inventory.splice(invIdx, 1)[0];
      placedLevel = popped.level || 1;
      cost = 0;
    } else {
      if ((this.state[currency] || 0) < cost) {
        return { ok: false, reason: 'insufficient_funds', currency, cost };
      }
      // Atomic deduction ONLY upon valid confirmed placement!
      this.state[currency] -= cost;
    }

    const seq = (city.nextBuildingSeq || city.buildings.length + 1) + 1;
    city.nextBuildingSeq = seq;
    const building = {
      id: `bld_${type}_${seq}`,
      type,
      x: check.snappedX,
      z: check.snappedZ,
      rotation: Number(rotation) || 0,
      level: placedLevel,
      lastCollectedAt: Date.now(),
    };
    city.buildings.push(building);
    if (cost > 0) {
      this._recordLedger(`city_build:${type}`, currency === 'coins' ? -cost : 0, currency === 'diamonds' ? -cost : 0);
    }
    this.incrementMission('city', 1);
    this.save();
    return { ok: true, building, currency, cost, fromInventory: Boolean(fromInventory) };
  }

  moveCityBuilding({ id, x, z, rotation = 0, extraObstacles = [] }) {
    const city = this.getCityState();
    const target = city.buildings.find((b) => b.id === id);
    if (!target) return { ok: false, reason: 'not_found' };
    const spec = getBuildingSpec(target.type);
    if (!spec || !spec.movable) return { ok: false, reason: 'not_movable' };

    const check = validateBuildingPlacement({
      type: target.type,
      x,
      z,
      rotation,
      buildings: city.buildings,
      unlockedZones: city.unlockedZones,
      ignoreBuildingId: id,
      extraObstacles,
    });
    if (!check.valid) {
      return { ok: false, reason: check.reason };
    }

    target.x = check.snappedX;
    target.z = check.snappedZ;
    target.rotation = Number(rotation) || 0;
    this.save();
    return { ok: true, building: target };
  }

  upgradeCityBuilding(id) {
    const city = this.getCityState();
    const target = city.buildings.find((b) => b.id === id);
    if (!target) return { ok: false, reason: 'not_found' };
    const costObj = getBuildingUpgradeCost(target.type, target.level);
    if (!costObj) return { ok: false, reason: 'max_level' };

    const cur = costObj.currency === 'diamonds' ? 'diamonds' : 'coins';
    if ((this.state[cur] || 0) < costObj.amount) {
      return { ok: false, reason: 'insufficient_funds', currency: cur, cost: costObj.amount };
    }

    this.state[cur] -= costObj.amount;
    target.level += 1;
    this.incrementMission('upgrade', 1);
    this.save();
    return { ok: true, building: target, currency: cur, cost: costObj.amount };
  }

  getPendingBuildingYield(id, nowMs = Date.now()) {
    const city = this.getCityState();
    const target = city.buildings.find((b) => b.id === id);
    if (!target) return null;
    const rate = getBuildingYieldRate(target.type, target.level);
    if (!rate) return null;
    const elapsedSec = Math.max(0, (nowMs - (target.lastCollectedAt || nowMs)) / 1000);
    const elapsedMin = elapsedSec / 60;
    const accrued = Math.min(rate.cap, Math.floor(elapsedMin * rate.perMin));
    const secPerUnit = 60 / Math.max(1, rate.perMin);
    const nextUnitSec = accrued >= rate.cap ? 0 : Math.max(1, Math.ceil(secPerUnit - (elapsedSec % secPerUnit)));
    const fullInSec = accrued >= rate.cap ? 0 : Math.max(0, Math.ceil(((rate.cap - accrued) / Math.max(1, rate.perMin)) * 60));
    return {
      currency: rate.currency,
      accrued,
      perMin: rate.perMin,
      cap: rate.cap,
      nextUnitSec,
      fullInSec,
    };
  }

  collectBuildingYield(id, nowMs = Date.now()) {
    const info = this.getPendingBuildingYield(id, nowMs);
    if (!info || info.accrued <= 0) {
      return { ok: false, reason: 'nothing_ready', accrued: 0 };
    }
    const city = this.getCityState();
    const target = city.buildings.find((b) => b.id === id);
    const cur = info.currency === 'diamonds' ? 'diamonds' : 'coins';
    this.state[cur] = (this.state[cur] || 0) + info.accrued;
    target.lastCollectedAt = nowMs;
    this._recordLedger(`city_yield:${target.type}`, cur === 'coins' ? info.accrued : 0, cur === 'diamonds' ? info.accrued : 0);
    this.save();
    return { ok: true, currency: cur, amount: info.accrued };
  }

  unlockCityLandZone(zoneId, payWithCurrency = null) {
    const city = this.getCityState();
    const zone = CITY_LAND_ZONES.find((z) => z.id === zoneId);
    if (!zone) return { ok: false, reason: 'unknown_zone' };
    if (city.unlockedZones.includes(zoneId)) return { ok: false, reason: 'already_unlocked' };

    let cur = zone.costCurrency === 'diamonds' ? 'diamonds' : 'coins';
    let cost = Math.max(0, Math.floor(zone.cost || 0));
    if (payWithCurrency === 'coins' && zone.altGoldCost) {
      cur = 'coins';
      cost = Math.max(0, Math.floor(zone.altGoldCost));
    }

    if ((this.state[cur] || 0) < cost) {
      return { ok: false, reason: 'insufficient_funds', currency: cur, cost };
    }
    this.state[cur] -= cost;
    city.unlockedZones.push(zoneId);
    this.save();
    return { ok: true, zone, currency: cur, cost };
  }

  // ==================== UNIFIED HEARTS & REGENERATION SYSTEM ====================
  syncHeartRegen(nowMs = Date.now()) {
    const maxHearts = 5;
    const regenMs = 30 * 60 * 1000; // 30 minutes per heart
    let lives = Number.isFinite(Number(this.state.lives)) ? Math.max(0, Math.min(maxHearts, Math.floor(this.state.lives))) : maxHearts;
    let updatedAt = Number.isFinite(Number(this.state.livesUpdatedAt)) ? Number(this.state.livesUpdatedAt) : nowMs;
    let changed = false;

    if (lives < maxHearts && nowMs > updatedAt) {
      const gained = Math.floor((nowMs - updatedAt) / regenMs);
      if (gained > 0) {
        lives = Math.min(maxHearts, lives + gained);
        updatedAt = lives >= maxHearts ? nowMs : updatedAt + gained * regenMs;
        this.state.lives = lives;
        this.state.livesUpdatedAt = updatedAt;
        changed = true;
      }
    } else if (lives >= maxHearts && this.state.livesUpdatedAt !== nowMs) {
      this.state.lives = maxHearts;
      this.state.livesUpdatedAt = nowMs;
    }
    if (changed) this.save();
    return lives;
  }

  getHeartStatus(nowMs = Date.now()) {
    const max = 5;
    const regenSec = 30 * 60;
    const current = this.syncHeartRegen(nowMs);
    const infUntil = Number(this.state.infiniteLivesUntil) || 0;
    const infiniteRemainingSec = Math.max(0, Math.ceil((infUntil - nowMs) / 1000));
    const isInfinite = infiniteRemainingSec > 0;
    const isFull = current >= max;
    let nextRegenSec = 0;
    if (!isFull && !isInfinite) {
      const updatedAt = Number(this.state.livesUpdatedAt) || nowMs;
      const elapsedSec = Math.max(0, Math.floor((nowMs - updatedAt) / 1000));
      nextRegenSec = Math.max(1, regenSec - (elapsedSec % regenSec));
    }

    const fmtMMSS = (sec) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };
    const fmtDuration = (sec) => {
      if (sec >= 3600) {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        return `${h}h ${String(m).padStart(2, '0')}m`;
      }
      return fmtMMSS(sec);
    };

    return {
      current,
      max,
      isFull,
      isInfinite,
      infiniteRemainingSec,
      nextRegenSec,
      formattedTimer: isInfinite ? fmtDuration(infiniteRemainingSec) : !isFull ? fmtMMSS(nextRegenSec) : '',
    };
  }

  grantInfiniteHearts(minutes = 60, nowMs = Date.now()) {
    const addMs = Math.max(1, Number(minutes) || 60) * 60 * 1000;
    const base = Math.max(nowMs, Number(this.state.infiniteLivesUntil) || 0);
    this.state.infiniteLivesUntil = base + addMs;
    this.state.lives = 5;
    this.state.livesUpdatedAt = nowMs;
    this.save();
    return this.getHeartStatus(nowMs);
  }

  refillHeartsWithGold(cost = 250, nowMs = Date.now()) {
    const status = this.getHeartStatus(nowMs);
    if (status.isFull || status.isInfinite) {
      return { ok: false, reason: 'already_full', status };
    }
    if (!this.spendCoins(cost)) {
      return { ok: false, reason: 'insufficient_gold', cost, status };
    }
    this.state.lives = 5;
    this.state.livesUpdatedAt = nowMs;
    this._recordLedger('hearts_refill', -cost, 0);
    this.save();
    return { ok: true, status: this.getHeartStatus(nowMs) };
  }

  consumeHeart(nowMs = Date.now()) {
    const status = this.getHeartStatus(nowMs);
    if (status.isInfinite) {
      return { consumed: false, infinite: true, lives: status.current, status };
    }
    if (status.current <= 0) {
      return { consumed: false, infinite: false, lives: 0, status };
    }
    if (status.current >= status.max) {
      this.state.livesUpdatedAt = nowMs;
    }
    this.state.lives = Math.max(0, status.current - 1);
    this.save();
    return { consumed: true, infinite: false, lives: this.state.lives, status: this.getHeartStatus(nowMs) };
  }

  canPlayWithHearts(nowMs = Date.now()) {
    const status = this.getHeartStatus(nowMs);
    return status.isInfinite || status.current > 0;
  }

  // ==================== INTERACTIVE GOLDEN STREAK WHEEL SPIN ====================
  canFreeWheelSpin() {
    const today = new Date().toISOString().slice(0, 10);
    return this.state.wheelSpinDate !== today;
  }

  claimWheelSpinReward(prize, goldCost = 0) {
    if (!prize) return { ok: false, reason: 'invalid_prize' };
    const isFree = this.canFreeWheelSpin();
    if (!isFree && goldCost > 0) {
      if (!this.spendCoins(goldCost)) {
        return { ok: false, reason: 'insufficient_gold', cost: goldCost };
      }
      this._recordLedger('wheel_spin_fee', -goldCost, 0);
    }
    if (isFree) {
      this.state.wheelSpinDate = new Date().toISOString().slice(0, 10);
    }
    let coinsAward = 0;
    let diamondsAward = 0;
    if (prize.kind === 'coins') {
      coinsAward = Math.max(0, Math.floor(prize.amount || 0));
      this.state.coins += coinsAward;
    } else if (prize.kind === 'diamonds') {
      diamondsAward = Math.max(0, Math.floor(prize.amount || 0));
      this.state.diamonds += diamondsAward;
    } else if (prize.kind === 'booster' && prize.booster) {
      this.state.boosters[prize.booster] = (this.state.boosters[prize.booster] || 0) + (prize.amount || 1);
    } else if (prize.kind === 'points') {
      this.state.streakPoints = (this.state.streakPoints || 0) + (prize.amount || 50);
    }
    if (coinsAward || diamondsAward) {
      this._recordLedger('golden_wheel_win', coinsAward, diamondsAward);
    }
    this.save();
    return { ok: true, isFree, coinsAward, diamondsAward, prize };
  }
}

export const store = new GameStore();

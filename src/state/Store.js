import { MAX_LEVEL } from '../game/Levels.js';

const STORAGE_KEY = 'egy_smash_3d_v3';

const DEFAULT_MISSIONS = [
  { id: 'levels', titleKey: 'mLevels', icon: './assets/icons/ico_trophy.png', progress: 0, target: 3, reward: 300, claimed: false },
  { id: 'smash', titleKey: 'mSmash', icon: './assets/icons/ico_hammer.png', progress: 0, target: 40, reward: 250, claimed: false },
  { id: 'boosters', titleKey: 'mBoosters', icon: './assets/icons/ico_rocket.png', progress: 0, target: 3, reward: 200, claimed: false },
  { id: 'tnt', titleKey: 'mTnt', icon: './assets/icons/ico_mega.png', progress: 0, target: 2, reward: 180, claimed: false },
];

const MOCK_PLAYERS = [
  { name: 'PharaohNova', score: 2450, country: 'GLOBAL', badge: './assets/icons/ico_trophy.png' },
  { name: 'CairoLegend', score: 1920, country: 'LOCAL', badge: './assets/icons/ico_pyramid.png' },
  { name: 'NileKing', score: 1580, country: 'LOCAL', badge: './assets/icons/ico_star.png' },
  { name: 'LuxorBlaze', score: 1240, country: 'LOCAL', badge: './assets/icons/ico_flame.png' },
  { name: 'AlexandriaAce', score: 980, country: 'LOCAL', badge: './assets/icons/ico_rocket.png' },
  { name: 'GoldenScarab', score: 740, country: 'GLOBAL', badge: './assets/icons/ico_mega.png' },
  { name: 'SphinxStrike', score: 520, country: 'GLOBAL', badge: './assets/icons/ico_hammer.png' },
  { name: 'NubiaStar', score: 310, country: 'LOCAL', badge: './assets/icons/ico_triple.png' },
];

function createDefaultState() {
  return {
    lang: 'ar',
    currentLevel: 1,
    completedLevels: [],
    levelStars: {},
    coins: 2500,
    welcomeClaimed: false,
    equippedCannon: 'giza',
    ownedCannons: ['giza'],
    streak: 0,
    bestStreak: 0,
    totalSmashed: 0,
    firstTryWins: 0,
    chestProgress: 0,
    boosters: {
      star: 5,
      infinity: 5,
      mega: 5,
      rocket: 5,
    },
    dailyGiftDate: null,
    claimedMapChests: [],
    missions: JSON.parse(JSON.stringify(DEFAULT_MISSIONS)),
    settings: {
      sound: true,
      music: true,
      haptics: true,
    },
  };
}

class GameStore {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      return {
        ...def,
        ...parsed,
        boosters: { ...def.boosters, ...(parsed.boosters || {}) },
        settings: { ...def.settings, ...(parsed.settings || {}) },
        levelStars: { ...(parsed.levelStars || {}) },
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        claimedMapChests: Array.isArray(parsed.claimedMapChests) ? parsed.claimedMapChests : [],
        ownedCannons: Array.isArray(parsed.ownedCannons) && parsed.ownedCannons.length > 0
          ? parsed.ownedCannons
          : def.ownedCannons,
        missions: Array.isArray(parsed.missions) && parsed.missions.length === def.missions.length
          ? parsed.missions.map((m, idx) => ({ ...def.missions[idx], ...m }))
          : def.missions,
      };
    } catch {
      return createDefaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore restricted storage mode
    }
    this.listeners.forEach((fn) => fn(this.state));
  }

  setLang(langCode) {
    this.state.lang = langCode || 'ar';
    this.save();
  }

  buyCannon(skinId, cost) {
    if (this.state.ownedCannons.includes(skinId)) {
      this.state.equippedCannon = skinId;
      this.save();
      return true;
    }
    if (!this.spendCoins(cost)) return false;
    this.state.ownedCannons.push(skinId);
    this.state.equippedCannon = skinId;
    this.save();
    return true;
  }

  equipCannon(skinId) {
    if (!this.state.ownedCannons.includes(skinId)) return false;
    this.state.equippedCannon = skinId;
    this.save();
    return true;
  }

  claimWelcomeGift() {
    if (this.state.welcomeClaimed) return false;
    this.state.welcomeClaimed = true;
    this.state.coins += 10000;
    this.state.boosters.star += 3;
    this.state.boosters.infinity += 3;
    this.state.boosters.mega += 3;
    this.state.boosters.rocket += 3;
    this.save();
    return true;
  }

  addCoins(amount) {
    this.state.coins = Math.max(0, this.state.coins + amount);
    this.save();
  }

  spendCoins(amount) {
    if (this.state.coins < amount) return false;
    this.state.coins -= amount;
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

  incrementMission(id, amount = 1) {
    const m = this.state.missions.find((item) => item.id === id);
    if (!m || m.claimed) return;
    m.progress = Math.min(m.target, m.progress + amount);
    this.save();
  }

  claimMission(id) {
    const m = this.state.missions.find((item) => item.id === id);
    if (!m || m.claimed || m.progress < m.target) return 0;
    m.claimed = true;
    this.state.coins += m.reward;
    this.save();
    return m.reward;
  }

  hasUnclaimedMissions() {
    return this.state.missions.some((m) => !m.claimed && m.progress >= m.target);
  }

  canClaimDailyGift() {
    const today = new Date().toISOString().slice(0, 10);
    return this.state.dailyGiftDate !== today;
  }

  claimDailyGift(reward) {
    this.state.dailyGiftDate = new Date().toISOString().slice(0, 10);
    if (reward.kind === 'coins') {
      this.state.coins += reward.amount;
    } else if (reward.kind === 'booster') {
      this.state.boosters[reward.booster] = (this.state.boosters[reward.booster] || 0) + reward.amount;
    }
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
    const boosterKeys = ['star', 'infinity', 'mega', 'rocket'];
    const booster = boosterKeys[(Math.floor(milestoneLv / 5)) % boosterKeys.length];
    const boosterQty = isMajor ? 2 : 1;
    this.state.coins += coins;
    this.state.boosters[booster] = (this.state.boosters[booster] || 0) + boosterQty;
    this.save();
    return { coins, booster, boosterQty };
  }

  recordLevelWin(levelNum, piecesSmashed, ballsLeft, isSuperHard, stars = 3, skillBonusCoins = 0) {
    const baseCoins = isSuperHard ? 180 : 75;
    const bonusBalls = Math.max(0, ballsLeft) * 15;
    const skillBonus = Math.max(0, skillBonusCoins || 0);
    const totalEarned = baseCoins + bonusBalls + skillBonus;

    if (!this.state.completedLevels.includes(levelNum)) {
      this.state.completedLevels.push(levelNum);
      this.state.firstTryWins += 1;
    }
    const prevStars = this.state.levelStars[levelNum] || 0;
    this.state.levelStars[levelNum] = Math.max(prevStars, stars);

    if (levelNum >= this.state.currentLevel && levelNum < MAX_LEVEL) {
      this.state.currentLevel = levelNum + 1;
    }

    this.state.coins += totalEarned;
    this.state.streak += 1;
    this.state.bestStreak = Math.max(this.state.bestStreak, this.state.streak);
    this.state.totalSmashed += piecesSmashed;

    this.state.chestProgress += 1;
    let chestBonus = 0;
    if (this.state.chestProgress >= 5) {
      this.state.chestProgress = 0;
      chestBonus = 300;
      this.state.coins += chestBonus;
    }

    this.incrementMission('levels', 1);
    this.incrementMission('smash', piecesSmashed);
    this.save();

    return { baseCoins, bonusBalls, skillBonus, totalEarned, chestBonus, stars };
  }

  recordLevelFail(piecesSmashed) {
    this.state.streak = 0;
    this.state.totalSmashed += piecesSmashed;
    this.incrementMission('smash', piecesSmashed);
    this.save();
  }

  toggleSetting(key) {
    if (this.state.settings[key] === undefined) return false;
    this.state.settings[key] = !this.state.settings[key];
    this.save();
    return this.state.settings[key];
  }

  getLeaderboard(scope = 'GLOBAL', playerDisplayName = 'Pharaoh Hero') {
    const starBonus = Object.values(this.state.levelStars).reduce((a, b) => a + b * 25, 0);
    const playerScore =
      this.state.completedLevels.length * 140 + this.state.totalSmashed * 2 + this.state.bestStreak * 40 + starBonus;
    const list = MOCK_PLAYERS.filter((p) => scope === 'GLOBAL' || p.country === 'LOCAL').map((p) => ({
      ...p,
      isMe: false,
    }));
    list.push({
      name: playerDisplayName,
      score: Math.max(120, playerScore),
      country: 'LOCAL',
      badge: './assets/egy_avatar.jpg',
      isMe: true,
    });
    list.sort((a, b) => b.score - a.score);
    return list;
  }
}

export const store = new GameStore();

const STORAGE_KEY = 'crown_smash_3d_v1';

const DEFAULT_MISSIONS = [
  { id: 'levels', title: 'Complete Levels', icon: '🏆', progress: 0, target: 3, reward: 250, claimed: false },
  { id: 'smash', title: 'Smash 40 Pieces', icon: '💥', progress: 0, target: 40, reward: 200, claimed: false },
  { id: 'boosters', title: 'Use 3 Boosters', icon: '🚀', progress: 0, target: 3, reward: 180, claimed: false },
  { id: 'tnt', title: 'Trigger 2 Blasts', icon: '🧨', progress: 0, target: 2, reward: 150, claimed: false },
];

const MOCK_PLAYERS = [
  { name: 'RoyalNova', score: 1420, country: 'GLOBAL', avatar: '🦁' },
  { name: 'KingBlaze', score: 1180, country: 'GLOBAL', avatar: '👑' },
  { name: 'StarStriker', score: 960, country: 'GLOBAL', avatar: '⭐' },
  { name: 'NileKnight', score: 780, country: 'LOCAL', avatar: '🛡️' },
  { name: 'CairoAce', score: 620, country: 'LOCAL', avatar: '⚡' },
  { name: 'GoldenPaw', score: 490, country: 'LOCAL', avatar: '🎯' },
  { name: 'PixelDuke', score: 340, country: 'GLOBAL', avatar: '🎲' },
  { name: 'LunaSmash', score: 210, country: 'LOCAL', avatar: '🌙' },
];

function createDefaultState() {
  return {
    playerName: 'Royal Hero',
    currentLevel: 1,
    completedLevels: [],
    coins: 2500,
    welcomeClaimed: false,
    streak: 0,
    bestStreak: 0,
    totalSmashed: 0,
    firstTryWins: 0,
    chestProgress: 0, // 0..5 levels to earn 300 bonus coins
    boosters: {
      star: 5,
      infinity: 5,
      mega: 5,
      rocket: 5,
    },
    dailyGiftDate: null,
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
        missions: Array.isArray(parsed.missions) && parsed.missions.length === def.missions.length
          ? parsed.missions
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
      // Ignore storage quota errors in restricted browsing modes
    }
    this.listeners.forEach((fn) => fn(this.state));
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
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

  recordLevelWin(levelNum, piecesSmashed, ballsLeft, isSuperHard) {
    const baseCoins = isSuperHard ? 120 : 50;
    const bonusBalls = ballsLeft * 5;
    const totalEarned = baseCoins + bonusBalls;

    if (!this.state.completedLevels.includes(levelNum)) {
      this.state.completedLevels.push(levelNum);
      this.state.firstTryWins += 1;
    }
    if (levelNum >= this.state.currentLevel) {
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

    return { baseCoins, bonusBalls, totalEarned, chestBonus };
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

  getLeaderboard(scope = 'GLOBAL') {
    const playerScore = this.state.completedLevels.length * 120 + this.state.totalSmashed * 2 + this.state.bestStreak * 35;
    const list = MOCK_PLAYERS
      .filter((p) => scope === 'GLOBAL' || p.country === 'LOCAL')
      .map((p) => ({ ...p, isMe: false }));
    list.push({
      name: this.state.playerName,
      score: Math.max(85, playerScore),
      country: 'LOCAL',
      avatar: 'LEO',
      isMe: true,
    });
    list.sort((a, b) => b.score - a.score);
    return list;
  }
}

export const store = new GameStore();

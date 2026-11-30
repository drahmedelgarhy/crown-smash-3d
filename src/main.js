import { store } from './state/Store.js';
import { sound } from './audio/SoundEngine.js';
import { GameEngine } from './game/GameEngine.js';
import { CANNON_SKINS } from './game/AssetFactory.js';
import { getLevelConfig, getChapterInfo, MAX_LEVEL } from './game/Levels.js';
import { LANGUAGES, createTranslator } from './i18n/Translations.js';

const t = createTranslator(() => store.state.lang);

// ==================== DOM ELEMENTS ====================
const screens = {
  loading: document.getElementById('screen-loading'),
  lobby: document.getElementById('screen-lobby'),
  game: document.getElementById('screen-game'),
};

const loadingBarFill = document.getElementById('loading-bar-fill');
const lobbyCoins = document.getElementById('lobby-coins');
const hudStreakNum = document.getElementById('hud-streak-num');
const langQuickCode = document.getElementById('lang-quick-code');
const lobbyPlayLabel = document.getElementById('lobby-play-label');
const lobbyPlaySub = document.getElementById('lobby-play-sub');
const lobbySuperHard = document.getElementById('lobby-super-hard');
const dotMissions = document.getElementById('dot-missions');
const dotDaily = document.getElementById('dot-daily');
const badgeChestTag = document.getElementById('badge-chest-tag');

// Gameplay HUD
const gameBgImg = document.getElementById('game-bg-img');
const webglContainer = document.getElementById('webgl-container');
const ballsCounterCard = document.getElementById('balls-counter-card');
const gameBallsNum = document.getElementById('game-balls-num');
const gameLevelBadge = document.getElementById('game-level-badge');
const gameLeftBadge = document.getElementById('game-left-badge');
const gameWorldSub = document.getElementById('game-world-sub');
const gameProgressFill = document.getElementById('game-progress-fill');
const gameObjectivePill = document.getElementById('game-objective-pill');
const gameObjectiveText = document.getElementById('game-objective-text');
const splitAirPrompt = document.getElementById('split-air-prompt');
const comboBanner = document.getElementById('combo-banner');
const boosterActiveBanner = document.getElementById('booster-active-banner');

// Panels & Modals
const panels = {
  shop: document.getElementById('panel-shop'),
  leaderboard: document.getElementById('panel-leaderboard'),
  levels: document.getElementById('panel-levels'),
};

const modalWelcome = document.getElementById('modal-welcome');
const modalDaily = document.getElementById('modal-daily');
const modalMissions = document.getElementById('modal-missions');
const modalProfile = document.getElementById('modal-profile');
const modalSettings = document.getElementById('modal-settings');
const modalWin = document.getElementById('modal-win');
const modalLose = document.getElementById('modal-lose');

let engine = null;
let activeScreen = 'loading';
let activeLevelId = 1;
let leaderboardScope = 'GLOBAL';
let shopSubTab = 'boosters'; // 'boosters' | 'cannons'
let selectedChapter = 0; // 0 = 1..50, 1 = 51..100, 2 = 101..150
let lastHud = null;
let settingsInGame = false;
let fireworksRaf = null;
let comboTimer = null;

function hexToCss(num) {
  return `#${num.toString(16).padStart(6, '0')}`;
}

function getModeObjectiveKey(mode) {
  if (mode === 'protect') return 'objProtect';
  if (mode === 'hunt') return 'objHunt';
  if (mode === 'boss') return 'objBoss';
  return 'objClear';
}

function getModeShortTag(mode) {
  if (mode === 'protect') return t('tagProtect');
  if (mode === 'hunt') return t('tagHunt');
  if (mode === 'boss') return t('tagBoss');
  return t('tagArena');
}

// ==================== MULTI-LANGUAGE & RTL ENGINE ====================
function applyLanguage() {
  const code = store.state.lang || 'ar';
  const langObj = LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];

  document.documentElement.lang = langObj.code;
  document.documentElement.dir = langObj.dir;
  if (langQuickCode) langQuickCode.textContent = langObj.code.toUpperCase();

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });

  const jumpInput = document.getElementById('jump-level-input');
  if (jumpInput) jumpInput.placeholder = t('jumpPlaceholder');

  renderLanguageGrid();
  refreshLobbyUI();
  refreshSettingsButtons();

  if (!panels.shop.classList.contains('hidden')) renderShop();
  if (!panels.leaderboard.classList.contains('hidden')) renderLeaderboard();
  if (!panels.levels.classList.contains('hidden')) renderLevelsGrid();
  if (!modalMissions.classList.contains('hidden')) renderMissions();
  if (!modalSettings.classList.contains('hidden')) {
    document.getElementById('settings-title').textContent = settingsInGame ? t('pausedTitle') : t('settingsTitle');
  }
  if (activeScreen === 'game' && lastHud) {
    updateGameHud(lastHud);
  }
}

function renderLanguageGrid() {
  const grid = document.getElementById('lang-grid');
  if (!grid) return;
  grid.innerHTML = '';

  LANGUAGES.forEach((lang) => {
    const btn = document.createElement('button');
    btn.className = `lang-chip ${store.state.lang === lang.code ? 'active' : ''}`;
    btn.textContent = lang.label;
    btn.addEventListener('click', () => {
      sound.playButton();
      store.setLang(lang.code);
      applyLanguage();
    });
    grid.appendChild(btn);
  });
}

// ==================== SCREEN & ENGINE LIFECYCLE ====================
function showScreen(name) {
  activeScreen = name;
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
  });
  if (name === 'lobby') {
    stopFireworks();
    splitAirPrompt.classList.add('hidden');
    if (engine) engine.stop();
    refreshLobbyUI();
  }
}

function closeAllPanels() {
  Object.values(panels).forEach((p) => p.classList.add('hidden'));
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === 'home');
  });
}

function ensureEngine() {
  if (engine) {
    engine.setCannonSkin(store.state.equippedCannon);
    return engine;
  }
  engine = new GameEngine(webglContainer, {
    onHudUpdate: (hud) => updateGameHud(hud),
    onConsumeBooster: (type) => {
      const ok = store.consumeBooster(type);
      refreshBoosterBadges();
      return ok;
    },
    onBlastTriggered: () => store.incrementMission('tnt', 1),
    onSplitPrompt: (show) => {
      splitAirPrompt.classList.toggle('hidden', !show);
    },
    onSkillShot: (i18nKey) => {
      showComboBanner(t(i18nKey));
    },
    onComboKey: (i18nKey) => {
      showComboBanner(t(i18nKey));
    },
    onFloatingText: (text) => showComboBanner(text),
    onLevelWin: (res) => {
      const reward = store.recordLevelWin(
        res.levelId,
        res.piecesSmashed,
        res.ballsLeft,
        res.isSuperHard,
        res.stars,
        res.skillBonusCoins
      );
      openWinModal(reward);
    },
    onLevelFail: (res) => {
      store.recordLevelFail(res.piecesSmashed);
      openLoseModal(res);
    },
  });
  engine.setCannonSkin(store.state.equippedCannon);
  return engine;
}

function startLevel(rawLevelNum) {
  const levelNum = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  sound.unlock();
  sound.playButton();
  closeAllPanels();
  modalWin.classList.add('hidden');
  modalLose.classList.add('hidden');
  modalSettings.classList.add('hidden');
  splitAirPrompt.classList.add('hidden');
  stopFireworks();

  activeLevelId = levelNum;
  const cfg = getLevelConfig(levelNum);
  gameBgImg.src = cfg.bg;

  showScreen('game');
  const eng = ensureEngine();
  requestAnimationFrame(() => {
    eng.handleResize();
    eng.loadLevel(levelNum);
    refreshBoosterBadges();
  });
}

// ==================== GAMEPLAY HUD & TACTICAL ORB BAR ====================
function updateGameHud(hud) {
  lastHud = hud;

  const prevBalls = parseInt(gameBallsNum.textContent || '0', 10);
  gameBallsNum.textContent = String(hud.balls);
  if (hud.balls !== prevBalls) {
    ballsCounterCard.classList.remove('pop');
    void ballsCounterCard.offsetWidth;
    ballsCounterCard.classList.add('pop');
  }
  ballsCounterCard.classList.toggle('low', hud.balls <= 3 && hud.balls > 0);

  gameLevelBadge.textContent = `${t('levelLabel')} ${hud.levelId.toLocaleString()}`;
  if (hud.mode === 'boss') {
    gameLeftBadge.textContent = `${hud.remaining} ${t('bossHpLbl')}`;
  } else if (hud.mode === 'hunt') {
    gameLeftBadge.textContent = `${hud.remaining} ${t('targetsLbl')}`;
  } else {
    gameLeftBadge.textContent = `${hud.remaining} ${t('leftLbl')}`;
  }

  gameWorldSub.textContent = t(hud.worldKey);

  const pct = hud.total > 0 ? ((hud.total - hud.remaining) / hud.total) * 100 : 0;
  gameProgressFill.style.width = `${Math.min(100, Math.round(pct))}%`;

  // Active Mission Mode Objective Pill
  gameObjectivePill.className = `game-objective-pill mode-${hud.mode || 'clear'}`;
  gameObjectiveText.textContent = t(getModeObjectiveKey(hud.mode));

  // Tactical Orb Deck Switcher
  const counts = hud.tacticalCounts || { split: 0, ricochet: 0, heavy: 0 };
  ['split', 'ricochet', 'heavy'].forEach((orb) => {
    const qtyEl = document.getElementById(`tqty-${orb}`);
    const val = counts[orb] || 0;
    if (qtyEl) qtyEl.textContent = String(val);
    const btn = document.querySelector(`.tactical-orb-btn[data-orb="${orb}"]`);
    if (btn) btn.classList.toggle('empty', val <= 0);
  });

  document.querySelectorAll('.tactical-orb-btn').forEach((btn) => {
    const isSel = !hud.activeBooster && btn.dataset.orb === hud.selectedOrb;
    btn.classList.toggle('active', isSel);
  });

  // Corner Booster Dock
  document.querySelectorAll('.booster-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.booster === hud.activeBooster);
  });

  if (hud.activeBooster) {
    const promptKeys = {
      star: 'boosterStarPrompt',
      infinity: 'boosterTriplePrompt',
      mega: 'boosterMegaPrompt',
      rocket: 'boosterRocketPrompt',
    };
    boosterActiveBanner.textContent = t(promptKeys[hud.activeBooster] || 'boosterStarPrompt');
    boosterActiveBanner.classList.remove('hidden');
  } else {
    boosterActiveBanner.classList.add('hidden');
  }

  refreshBoosterBadges();
}

function refreshBoosterBadges() {
  const b = store.state.boosters;
  ['star', 'infinity', 'mega', 'rocket'].forEach((k) => {
    const el = document.getElementById(`count-${k}`);
    if (el) el.textContent = String(b[k] || 0);
    const btn = document.querySelector(`.booster-btn[data-booster="${k}"]`);
    if (btn) btn.classList.toggle('empty', (b[k] || 0) <= 0);
  });
}

function showComboBanner(text) {
  clearTimeout(comboTimer);
  comboBanner.textContent = text;
  comboBanner.classList.remove('hidden');
  comboBanner.style.animation = 'none';
  void comboBanner.offsetWidth;
  comboBanner.style.animation = '';
  comboTimer = setTimeout(() => comboBanner.classList.add('hidden'), 1050);
}

// ==================== LOBBY REFRESH ====================
function refreshLobbyUI() {
  const s = store.state;
  lobbyCoins.textContent = s.coins.toLocaleString();
  hudStreakNum.textContent = String(s.streak);

  const cfg = getLevelConfig(s.currentLevel);
  lobbyPlayLabel.textContent = `${t('levelLabel')} ${s.currentLevel.toLocaleString()}`;
  lobbyPlaySub.textContent = `${t(cfg.worldKey)} • ${getModeShortTag(cfg.mode)}`;
  lobbySuperHard.classList.toggle('hidden', !cfg.superHard);

  dotMissions.classList.toggle('hidden', !store.hasUnclaimedMissions());
  dotDaily.classList.toggle('hidden', !store.canClaimDailyGift());
  badgeChestTag.textContent = `${t('chestTag')} ${s.chestProgress}/5`;

  refreshSettingsButtons();
}

// ==================== SHOP & PHARAOH CANNON FORGE ====================
const SHOP_ITEMS = [
  { id: 'star', icon: './assets/icons/ico_star.png', titleKey: 'shopStarTitle', descKey: 'shopStarDesc', cost: 450, qty: 3 },
  { id: 'infinity', icon: './assets/icons/ico_triple.png', titleKey: 'shopTripleTitle', descKey: 'shopTripleDesc', cost: 400, qty: 3 },
  { id: 'mega', icon: './assets/icons/ico_mega.png', titleKey: 'shopMegaTitle', descKey: 'shopMegaDesc', cost: 500, qty: 3 },
  { id: 'rocket', icon: './assets/icons/ico_rocket.png', titleKey: 'shopRocketTitle', descKey: 'shopRocketDesc', cost: 550, qty: 3 },
  { id: 'bundle', icon: './assets/icons/ico_chest.png', titleKey: 'shopBundleTitle', descKey: 'shopBundleDesc', cost: 1100, qty: 2 },
];

const SKIN_KEYS = {
  giza: { nameKey: 'skinGiza', descKey: 'skinGizaDesc' },
  tut: { nameKey: 'skinTut', descKey: 'skinTutDesc' },
  crystal: { nameKey: 'skinCrystal', descKey: 'skinCrystalDesc' },
  ramses: { nameKey: 'skinRamses', descKey: 'skinRamsesDesc' },
};

function renderShop() {
  const container = document.getElementById('shop-list');
  container.innerHTML = '';

  document.querySelectorAll('.shop-subtab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.shoptab === shopSubTab);
  });

  if (shopSubTab === 'cannons') {
    CANNON_SKINS.forEach((skin) => {
      const owned = store.state.ownedCannons.includes(skin.id);
      const equipped = store.state.equippedCannon === skin.id;
      const meta = SKIN_KEYS[skin.id] || { nameKey: 'skinGiza', descKey: 'skinGizaDesc' };

      const bodyCss = hexToCss(skin.body);
      const accentCss = hexToCss(skin.accent);
      const gemCss = hexToCss(skin.gem);
      const trimCss = hexToCss(skin.trim);

      const row = document.createElement('div');
      row.className = 'shop-item';

      let actionHtml = '';
      if (equipped) {
        actionHtml = `<span class="btn-equipped">${t('equipped')}</span>`;
      } else if (owned) {
        actionHtml = `<button class="btn-glossy-blue shop-buy-btn">${t('equipBtn')}</button>`;
      } else {
        actionHtml = `<button class="btn-glossy-green shop-buy-btn">${skin.cost.toLocaleString()} <img src="./assets/icons/ico_coin.png" alt="" class="btn-coin-tiny" /></button>`;
      }

      row.innerHTML = `
        <div class="shop-left">
          <div class="cannon-swatch" style="background:linear-gradient(145deg, ${bodyCss} 30%, ${accentCss} 100%); border-color:${trimCss};">
            <span class="cannon-swatch-gem" style="background:${gemCss}; color:${gemCss};"></span>
          </div>
          <div>
            <div class="shop-title">${t(meta.nameKey)}</div>
            <div class="shop-desc">${t(meta.descKey)}</div>
          </div>
        </div>
        ${actionHtml}
      `;

      const btn = row.querySelector('button');
      if (btn) {
        btn.addEventListener('click', () => {
          if (owned) {
            sound.playButton();
            store.equipCannon(skin.id);
            if (engine) engine.setCannonSkin(skin.id);
            renderShop();
          } else if (store.buyCannon(skin.id, skin.cost)) {
            sound.playCoin();
            if (engine) engine.setCannonSkin(skin.id);
            refreshLobbyUI();
            renderShop();
          } else {
            sound.playLoseJingle();
          }
        });
      }

      container.appendChild(row);
    });
    return;
  }

  // Boosters Tab
  const bonusRow = document.createElement('div');
  bonusRow.className = 'shop-item';
  bonusRow.innerHTML = `
    <div class="shop-left">
      <div class="shop-ico"><img src="./assets/icons/ico_coin.png" alt="" /></div>
      <div>
        <div class="shop-title">${t('nileDropTitle')}</div>
        <div class="shop-desc">${t('nileDropDesc')}</div>
      </div>
    </div>
    <button class="btn-glossy-orange shop-buy-btn">+300 <img src="./assets/icons/ico_coin.png" alt="" class="btn-coin-tiny" /></button>
  `;
  bonusRow.querySelector('button').addEventListener('click', () => {
    sound.playCoin();
    store.addCoins(300);
    refreshLobbyUI();
  });
  container.appendChild(bonusRow);

  SHOP_ITEMS.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'shop-item';
    row.innerHTML = `
      <div class="shop-left">
        <div class="shop-ico"><img src="${item.icon}" alt="" /></div>
        <div>
          <div class="shop-title">${t(item.titleKey)}</div>
          <div class="shop-desc">${t(item.descKey)}</div>
        </div>
      </div>
      <button class="btn-glossy-green shop-buy-btn">${item.cost} <img src="./assets/icons/ico_coin.png" alt="" class="btn-coin-tiny" /></button>
    `;
    row.querySelector('button').addEventListener('click', () => {
      if (store.spendCoins(item.cost)) {
        sound.playCoin();
        if (item.id === 'bundle') {
          ['star', 'infinity', 'mega', 'rocket'].forEach((k) => store.addBooster(k, item.qty));
        } else {
          store.addBooster(item.id, item.qty);
        }
        refreshLobbyUI();
      } else {
        sound.playLoseJingle();
      }
    });
    container.appendChild(row);
  });
}

// ==================== LEADERBOARD PANEL ====================
function renderLeaderboard() {
  const container = document.getElementById('leaderboard-list');
  const rows = store.getLeaderboard(leaderboardScope, t('heroName'));
  container.innerHTML = '';

  rows.forEach((entry, idx) => {
    const rank = idx + 1;
    const rankCls = rank === 1 ? 'top1' : rank === 2 ? 'top2' : rank === 3 ? 'top3' : '';
    const el = document.createElement('div');
    el.className = `lb-row ${entry.isMe ? 'me' : ''}`;
    el.innerHTML = `
      <span class="lb-rank ${rankCls}">${rank}</span>
      <span class="lb-avatar"><img src="${entry.badge}" alt="" /></span>
      <span class="lb-name">${entry.name}${entry.isMe ? ` ${t('youTag')}` : ''}</span>
      <span class="lb-score">${entry.score}</span>
    `;
    container.appendChild(el);
  });
}

// ==================== 100,000-LEVEL CHAPTER MAP EXPLORER ====================
function renderLevelsGrid() {
  const grid = document.getElementById('levels-grid');
  const unlockPill = document.getElementById('chapter-unlock-pill');
  grid.innerHTML = '';

  const startLv = selectedChapter * 50 + 1;
  const endLv = startLv + 49;
  const chInfo = getChapterInfo(startLv);
  const unlockKey = selectedChapter === 0 ? 'ch1Unlock' : selectedChapter === 1 ? 'ch2Unlock' : 'ch3Unlock';
  unlockPill.textContent = `${t(chInfo.worldKey)} (${startLv}–${endLv}) — ${t(unlockKey)}`;

  document.querySelectorAll('.chap-tab').forEach((tab) => {
    tab.classList.toggle('active', Number(tab.dataset.chap) === selectedChapter);
  });

  for (let i = startLv; i <= endLv; i++) {
    const cfg = getLevelConfig(i);
    const done = store.state.completedLevels.includes(i);
    const earnedStars = store.state.levelStars[i] || 0;

    let cls = '';
    let tagText = i <= 10 ? t('tagEasy') : t('tagArena');

    if (cfg.mode === 'boss') {
      cls = 'boss';
      tagText = t('tagBoss');
    } else if (cfg.mode === 'protect') {
      cls = 'protect';
      tagText = t('tagProtect');
    } else if (cfg.mode === 'hunt') {
      cls = 'hunt';
      tagText = t('tagHunt');
    } else if (cfg.difficulty === 'hard') {
      cls = 'hard';
      tagText = t('tagHard');
    }

    const starsHtml = done
      ? `<span class="lvl-stars-mini">${[1, 2, 3].map((s) => `<span class="lvl-star-dot ${s <= earnedStars ? '' : 'off'}"></span>`).join('')}</span>`
      : '';

    const card = document.createElement('button');
    card.className = `lvl-card ${cls} ${done ? 'done' : ''}`;
    card.innerHTML = `
      <span class="lvl-num">${i}</span>
      <span class="lvl-tag-mini">${done ? t('tagWon') : tagText}</span>
      ${starsHtml}
    `;
    card.addEventListener('click', () => startLevel(i));
    grid.appendChild(card);
  }
}

// ==================== DAILY GIFT 9-CARD PICKER ====================
function buildDailyPool() {
  const g = t('goldUnit');
  return [
    { kind: 'coins', amount: 150, icon: './assets/icons/ico_coin.png', label: `150 ${g}` },
    { kind: 'coins', amount: 250, icon: './assets/icons/ico_coin.png', label: `250 ${g}` },
    { kind: 'coins', amount: 500, icon: './assets/icons/ico_chest.png', label: `500 ${g}` },
    { kind: 'booster', booster: 'star', amount: 2, icon: './assets/icons/ico_star.png', label: '×2 Star' },
    { kind: 'booster', booster: 'rocket', amount: 2, icon: './assets/icons/ico_rocket.png', label: '×2 Rocket' },
    { kind: 'booster', booster: 'mega', amount: 2, icon: './assets/icons/ico_mega.png', label: '×2 Mega' },
    { kind: 'booster', booster: 'infinity', amount: 2, icon: './assets/icons/ico_triple.png', label: '×2 Volley' },
    { kind: 'coins', amount: 100, icon: './assets/icons/ico_coin.png', label: `100 ${g}` },
    { kind: 'coins', amount: 350, icon: './assets/icons/ico_coin.png', label: `350 ${g}` },
  ];
}

function openDailyGiftModal() {
  sound.playButton();
  const grid = document.getElementById('daily-cards-grid');
  const sub = document.getElementById('daily-sub');
  const contBtn = document.getElementById('btn-daily-continue');
  grid.innerHTML = '';

  const canClaim = store.canClaimDailyGift();
  sub.textContent = canClaim ? t('dailySub') : t('dailyClaimed');
  contBtn.classList.toggle('hidden', canClaim);

  const shuffled = buildDailyPool().sort(() => Math.random() - 0.5);
  let picked = !canClaim;

  shuffled.forEach((reward, idx) => {
    const card = document.createElement('button');
    card.className = 'mystery-card';
    if (!canClaim) {
      card.classList.add('revealed', 'dimmed');
      card.innerHTML = `<img src="${reward.icon}" alt="" class="mc-art-ico" /><span class="mc-val">${reward.label}</span>`;
    } else {
      card.innerHTML = `<span class="q-mark">?</span>`;
    }

    card.addEventListener('click', () => {
      if (picked) return;
      picked = true;
      sound.playCardFlip();
      setTimeout(() => sound.playCoin(), 140);
      store.claimDailyGift(reward);
      refreshLobbyUI();

      grid.querySelectorAll('.mystery-card').forEach((c, i) => {
        const r = shuffled[i];
        c.classList.add('revealed', i === idx ? 'picked' : 'dimmed');
        c.innerHTML = `<img src="${r.icon}" alt="" class="mc-art-ico" /><span class="mc-val">${r.label}</span>`;
      });

      sub.textContent = `${t('dailyWon')} ${reward.label}`;
      contBtn.classList.remove('hidden');
    });

    grid.appendChild(card);
  });

  modalDaily.classList.remove('hidden');
}

// ==================== MISSIONS MODAL ====================
function openMissionsModal() {
  sound.playButton();
  renderMissions();
  modalMissions.classList.remove('hidden');
}

function renderMissions() {
  const list = document.getElementById('missions-list');
  list.innerHTML = '';

  store.state.missions.forEach((m) => {
    const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
    const ready = !m.claimed && m.progress >= m.target;
    const card = document.createElement('div');
    card.className = 'mission-card';
    card.innerHTML = `
      <div class="mission-ico-wrap"><img src="${m.icon}" alt="" /></div>
      <div class="mission-info">
        <div class="mission-title">${t(m.titleKey)}</div>
        <div class="mission-bar">
          <div class="mission-bar-fill" style="width:${pct}%"></div>
          <div class="mission-bar-txt">${m.progress} / ${m.target}</div>
        </div>
      </div>
      <button class="${ready ? 'btn-glossy-green' : 'btn-glossy-orange'} shop-buy-btn" ${!ready ? 'disabled style="opacity:0.6;cursor:default;"' : ''}>
        ${m.claimed ? t('doneTag') : `${m.reward} <img src="./assets/icons/ico_coin.png" alt="" class="btn-coin-tiny" />`}
      </button>
    `;
    const btn = card.querySelector('button');
    if (ready) {
      btn.addEventListener('click', () => {
        const earned = store.claimMission(m.id);
        if (earned > 0) {
          sound.playCoin();
          renderMissions();
          refreshLobbyUI();
        }
      });
    }
    list.appendChild(card);
  });
}

function openProfileModal() {
  sound.playButton();
  const s = store.state;
  document.getElementById('profile-lvl-chip').textContent = `${t('levelLabel')} ${s.currentLevel.toLocaleString()}`;
  document.getElementById('stat-wins').textContent = String(s.completedLevels.length);
  document.getElementById('stat-streak').textContent = String(s.bestStreak);
  document.getElementById('stat-smashed').textContent = String(s.totalSmashed);
  modalProfile.classList.remove('hidden');
}

function refreshSettingsButtons() {
  const cfg = store.state.settings;
  sound.configure(cfg);

  const bSound = document.getElementById('toggle-sound');
  const bMusic = document.getElementById('toggle-music');
  const bHapt = document.getElementById('toggle-haptics');

  bSound.textContent = cfg.sound ? t('soundOn') : t('soundOff');
  bSound.classList.toggle('off', !cfg.sound);
  bMusic.textContent = cfg.music ? t('musicOn') : t('musicOff');
  bMusic.classList.toggle('off', !cfg.music);
  bHapt.textContent = cfg.haptics ? t('hapticsOn') : t('hapticsOff');
  bHapt.classList.toggle('off', !cfg.haptics);
}

function openSettingsModal(inGame = false) {
  sound.playButton();
  settingsInGame = inGame;
  document.getElementById('settings-title').textContent = inGame ? t('pausedTitle') : t('settingsTitle');
  document.getElementById('settings-game-actions').classList.toggle('hidden', !inGame);
  if (inGame && engine) engine.setPaused(true);
  renderLanguageGrid();
  refreshSettingsButtons();
  modalSettings.classList.remove('hidden');
}

// ==================== WIN & LOSE MODALS + FIREWORKS ====================
function openWinModal(reward) {
  const stars = reward.stars || 3;
  document.getElementById('win-star-1').classList.toggle('dimmed', stars < 1);
  document.getElementById('win-star-2').classList.toggle('dimmed', stars < 2);
  document.getElementById('win-star-3').classList.toggle('dimmed', stars < 3);

  const total = reward.totalEarned + reward.chestBonus;
  document.getElementById('win-coins-num').textContent = `+${total}`;

  const parts = [`${t('arenaRewardLbl')} +${reward.baseCoins}`, `${t('orbsBonusLbl')} +${reward.bonusBalls}`];
  if (reward.skillBonus > 0) parts.push(`${t('skillBonusLbl')} +${reward.skillBonus}`);
  if (reward.chestBonus > 0) parts.push(`+${reward.chestBonus}`);
  document.getElementById('win-breakdown').textContent = parts.join(' • ');

  const cp = store.state.chestProgress;
  document.getElementById('win-chest-text').textContent =
    reward.chestBonus > 0 ? `5 / 5 ${t('chestUnlocked')}` : `${cp} / 5`;
  document.getElementById('win-chest-fill').style.width =
    reward.chestBonus > 0 ? '100%' : `${(cp / 5) * 100}%`;

  modalWin.classList.remove('hidden');
  startFireworks();
}

function openLoseModal(res) {
  const isRelic = res && res.reason === 'relic';
  const remaining = res ? res.remaining : 0;

  document.getElementById('lose-title').textContent = isRelic ? t('loseRelicTitle') : t('loseTitle');
  document.getElementById('lose-sub').textContent = isRelic
    ? t('loseRelicSub')
    : remaining === 1
    ? t('loseOneLeft')
    : t('loseManyLeft', { n: remaining });

  document.getElementById('btn-buy-extra-balls').classList.toggle('hidden', isRelic);
  modalLose.classList.remove('hidden');
}

function startFireworks() {
  stopFireworks();
  const canvas = document.getElementById('fireworks-canvas');
  const ctx = canvas.getContext('2d');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;

  const sparks = [];
  const colors = ['#ffe44d', '#0ee8e8', '#ff4769', '#52f06b', '#d066ff', '#ffffff'];

  const spawnBurst = () => {
    const cx = canvas.width * (0.18 + Math.random() * 0.64);
    const cy = canvas.height * (0.12 + Math.random() * 0.32);
    const col = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 28; i++) {
      const a = (Math.PI * 2 * i) / 28 + Math.random() * 0.15;
      const spd = 1.6 + Math.random() * 4.4;
      sparks.push({ x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, color: i % 3 === 0 ? '#ffffff' : col, life: 1, size: 2.5 + Math.random() * 2.5 });
    }
  };

  spawnBurst();
  let burstTimer = 0;

  const loop = () => {
    fireworksRaf = requestAnimationFrame(loop);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    burstTimer++;
    if (burstTimer % 40 === 0) spawnBurst();

    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.985;
      p.life -= 0.018;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  loop();
}

function stopFireworks() {
  if (fireworksRaf) {
    cancelAnimationFrame(fireworksRaf);
    fireworksRaf = null;
  }
}

// ==================== WIRE UP ALL UI EVENTS ====================
function bindUIEvents() {
  document.getElementById('btn-play-current').addEventListener('click', () => startLevel(store.state.currentLevel));

  // Instant Discovery Shortcuts for V3 Boss, Nubia & Karnak!
  document.getElementById('btn-quick-boss').addEventListener('click', () => startLevel(10));
  document.getElementById('btn-quick-ch2').addEventListener('click', () => startLevel(51));
  document.getElementById('btn-quick-ch3').addEventListener('click', () => startLevel(101));

  document.getElementById('btn-lang-quick').addEventListener('click', () => openSettingsModal(false));
  document.getElementById('btn-open-daily').addEventListener('click', openDailyGiftModal);
  document.getElementById('btn-open-missions').addEventListener('click', openMissionsModal);
  document.getElementById('btn-open-profile').addEventListener('click', openProfileModal);
  document.getElementById('btn-lobby-settings').addEventListener('click', () => openSettingsModal(false));
  document.getElementById('btn-open-chest-info').addEventListener('click', openMissionsModal);
  document.getElementById('btn-coins-quick').addEventListener('click', () => {
    sound.playButton();
    openTab('shop');
  });

  function openTab(tabName) {
    closeAllPanels();
    if (tabName === 'home') return;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    if (tabName === 'shop') renderShop();
    if (tabName === 'leaderboard') renderLeaderboard();
    if (tabName === 'levels') renderLevelsGrid();
    if (panels[tabName]) panels[tabName].classList.remove('hidden');
  }

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      openTab(btn.dataset.tab);
    });
  });

  document.querySelectorAll('.shop-subtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      shopSubTab = btn.dataset.shoptab;
      renderShop();
    });
  });

  document.querySelectorAll('[data-close-panel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      closeAllPanels();
    });
  });

  document.querySelectorAll('.chap-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      sound.playButton();
      selectedChapter = Number(tab.dataset.chap);
      renderLevelsGrid();
    });
  });

  const jumpInput = document.getElementById('jump-level-input');
  document.getElementById('btn-jump-go').addEventListener('click', () => {
    const val = parseInt(jumpInput.value, 10);
    if (!isNaN(val) && val >= 1 && val <= MAX_LEVEL) {
      startLevel(val);
    } else {
      jumpInput.focus();
    }
  });

  document.querySelectorAll('.lb-tab[data-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      leaderboardScope = btn.dataset.scope;
      document.querySelectorAll('.lb-tab[data-scope]').forEach((b) => b.classList.toggle('active', b === btn));
      renderLeaderboard();
    });
  });

  document.getElementById('btn-claim-welcome').addEventListener('click', () => {
    sound.unlock();
    sound.playWinFanfare();
    store.claimWelcomeGift();
    modalWelcome.classList.add('hidden');
    refreshLobbyUI();
  });

  document.getElementById('btn-close-daily').addEventListener('click', () => { sound.playButton(); modalDaily.classList.add('hidden'); });
  document.getElementById('btn-daily-continue').addEventListener('click', () => { sound.playButton(); modalDaily.classList.add('hidden'); });
  document.getElementById('btn-close-missions').addEventListener('click', () => { sound.playButton(); modalMissions.classList.add('hidden'); });
  document.getElementById('btn-close-profile').addEventListener('click', () => { sound.playButton(); modalProfile.classList.add('hidden'); });

  document.getElementById('btn-game-pause').addEventListener('click', () => openSettingsModal(true));
  document.getElementById('btn-close-settings').addEventListener('click', () => {
    sound.playButton();
    modalSettings.classList.add('hidden');
    if (activeScreen === 'game' && engine) engine.setPaused(false);
  });

  document.getElementById('toggle-sound').addEventListener('click', () => { store.toggleSetting('sound'); refreshSettingsButtons(); sound.playButton(); });
  document.getElementById('toggle-music').addEventListener('click', () => { store.toggleSetting('music'); refreshSettingsButtons(); sound.playButton(); });
  document.getElementById('toggle-haptics').addEventListener('click', () => { store.toggleSetting('haptics'); refreshSettingsButtons(); sound.playButton(); });

  document.getElementById('btn-restart-level').addEventListener('click', () => startLevel(activeLevelId));
  document.getElementById('btn-quit-lobby').addEventListener('click', () => {
    sound.playButton();
    modalSettings.classList.add('hidden');
    showScreen('lobby');
  });

  // Tactical Orb Deck Switcher (Sniper / Split / Ricochet / Heavy)
  document.querySelectorAll('.tactical-orb-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      if (!engine) return;
      const orbType = btn.dataset.orb;
      if (engine.selectOrb(orbType)) {
        sound.playButton();
      } else {
        sound.playLoseJingle();
      }
    });
  });

  // 4 Corner Boosters
  document.querySelectorAll('.booster-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      const type = btn.dataset.booster;
      if ((store.state.boosters[type] || 0) <= 0) {
        sound.playLoseJingle();
        return;
      }
      sound.playButton();
      if (engine) engine.setBooster(type);
    });
  });

  document.getElementById('btn-win-next').addEventListener('click', () => startLevel(Math.min(MAX_LEVEL, activeLevelId + 1)));
  document.getElementById('btn-win-home').addEventListener('click', () => {
    sound.playButton();
    modalWin.classList.add('hidden');
    showScreen('lobby');
  });

  document.getElementById('btn-buy-extra-balls').addEventListener('click', () => {
    if (store.spendCoins(200)) {
      sound.playCoin();
      modalLose.classList.add('hidden');
      if (engine) engine.addBonusBalls(5);
    } else {
      sound.playLoseJingle();
    }
  });
  document.getElementById('btn-lose-retry').addEventListener('click', () => startLevel(activeLevelId));
  document.getElementById('btn-lose-lobby').addEventListener('click', () => {
    sound.playButton();
    modalLose.classList.add('hidden');
    showScreen('lobby');
  });
}

function boot() {
  sound.configure(store.state.settings);
  bindUIEvents();
  applyLanguage();

  let progress = 18;
  loadingBarFill.style.width = '18%';
  const timer = setInterval(() => {
    progress += 18 + Math.random() * 14;
    if (progress >= 100) {
      progress = 100;
      loadingBarFill.style.width = '100%';
      clearInterval(timer);
      setTimeout(() => {
        showScreen('lobby');
        if (!store.state.welcomeClaimed) {
          modalWelcome.classList.remove('hidden');
        }
      }, 260);
    } else {
      loadingBarFill.style.width = `${progress}%`;
    }
  }, 180);
}

boot();

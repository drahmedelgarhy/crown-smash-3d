import { store, DAILY_MILESTONES, EGYPT_TEAMS } from './state/Store.js';
import { sound } from './audio/SoundEngine.js';
import { GameEngine } from './game/GameEngine.js';
import { CANNON_SKINS, HERO_CATALOG } from './game/AssetFactory.js';
import { getLevelConfig, getChapterInfo, getCycleUnlock, MAX_LEVEL } from './game/Levels.js';
import { LANGUAGES, createTranslator } from './i18n/Translations.js';

const t = createTranslator(() => store.state.lang);

// 10 Cleanly Spaced Medallion Coordinates calibrated dead-center on the new clean winding golden road in egy_map_road.jpg!
const ROAD_SPOTS = [
  { x: 58.0, y: 86.8, cpX: 52, cpY: 84 },
  { x: 47.0, y: 80.2, cpX: 56, cpY: 77 },
  { x: 60.5, y: 73.6, cpX: 43, cpY: 70 },
  { x: 26.8, y: 64.8, cpX: 28, cpY: 59 },
  { x: 35.0, y: 54.4, cpX: 41, cpY: 49.5 },
  { x: 44.5, y: 45.2, cpX: 58, cpY: 42 },
  { x: 67.5, y: 37.2, cpX: 55, cpY: 33 },
  { x: 38.5, y: 30.8, cpX: 49, cpY: 27.5 },
  { x: 58.0, y: 25.4, cpX: 52, cpY: 22.2 },
  { x: 47.0, y: 19.6 },
];

// ==================== DOM ELEMENTS ====================
const screens = {
  loading: document.getElementById('screen-loading'),
  lobby: document.getElementById('screen-lobby'),
  game: document.getElementById('screen-game'),
};

const appFrame = document.getElementById('app-frame');
const flyingCoinsLayer = document.getElementById('flying-coins-layer');
const rewardToast = document.getElementById('reward-toast');
const worldFxLayer = document.getElementById('world-fx-layer');

const loadingBarFill = document.getElementById('loading-bar-fill');
const lobbyCoins = document.getElementById('lobby-coins');
const lobbyDiamonds = document.getElementById('lobby-diamonds');
const coinsPillBtn = document.getElementById('btn-coins-quick');
const diamondsPillBtn = document.getElementById('btn-diamonds-quick');
const lobbyHeroAvatar = document.getElementById('lobby-hero-avatar');
const profileHeroImg = document.getElementById('profile-hero-img');
const lobbyCannonMini = document.getElementById('lobby-cannon-mini');
const lobbyCannonLvTag = document.getElementById('lobby-cannon-lv-tag');
const lobbyStreakMultTag = document.getElementById('lobby-streak-mult-tag');
const hudStreakNum = document.getElementById('hud-streak-num');
const langQuickCode = document.getElementById('lang-quick-code');
const lobbyPlayLabel = document.getElementById('lobby-play-label');
const lobbyPlaySub = document.getElementById('lobby-play-sub');
const lobbySuperHard = document.getElementById('lobby-super-hard');
const dotMissions = document.getElementById('dot-missions');
const dotDaily = document.getElementById('dot-daily');
const dotMapChests = document.getElementById('dot-map-chests');
const dotBoatRace = document.getElementById('dot-boatrace');
const dotTowerTrap = document.getElementById('dot-towertrap');

// Gameplay HUD
const gameBgImg = document.getElementById('game-bg-img');
const webglContainer = document.getElementById('webgl-container');
const ballsCounterCard = document.getElementById('balls-counter-card');
const gameBallsNum = document.getElementById('game-balls-num');
const gameLevelBadge = document.getElementById('game-level-badge');
const gameLeftBadge = document.getElementById('game-left-badge');
const gameWorldSub = document.getElementById('game-world-sub');
const gameProgressFill = document.getElementById('game-progress-fill');
const movingStagePill = document.getElementById('moving-stage-pill');
const splitAirPrompt = document.getElementById('split-air-prompt');
const comboBanner = document.getElementById('combo-banner');
const boosterActiveBanner = document.getElementById('booster-active-banner');

// Panels & Modals
const panels = {
  shop: document.getElementById('panel-shop'),
  leaderboard: document.getElementById('panel-leaderboard'),
  levels: document.getElementById('panel-levels'),
};

const modalBoatRace = document.getElementById('modal-boatrace');
const modalTowerTrap = document.getElementById('modal-towertrap');
const modalStreakWheel = document.getElementById('modal-streakwheel');
const modalPrelevel = document.getElementById('modal-prelevel');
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
let prelevelTargetId = 1;
let prelevelSelectedBooster = null;
let leaderboardScope = 'GLOBAL';
let shopSubTab = 'cannons';
let mapPageStart = 1;
let lastHud = null;
let settingsInGame = false;
let fireworksRaf = null;
let comboTimer = null;
let toastTimer = null;

function getDiffLabelKey(cfg) {
  if (cfg.superHard || cfg.difficulty === 'superHard') return 'diffSuperHard';
  if (cfg.difficulty === 'hard') return 'diffHard';
  if (cfg.difficulty === 'medium') return 'diffMedium';
  if (cfg.difficulty === 'normal') return 'diffNormal';
  return 'diffEasy';
}

// ==================== JUICY GLOBAL REWARD ANIMATIONS ====================
function showRewardToast(text) {
  clearTimeout(toastTimer);
  rewardToast.textContent = text;
  rewardToast.classList.remove('hidden');
  rewardToast.style.animation = 'none';
  void rewardToast.offsetWidth;
  rewardToast.style.animation = '';
  toastTimer = setTimeout(() => rewardToast.classList.add('hidden'), 2100);
}

function spawnFlyingCoins(originX, originY, count = 8, iconSrc = './assets/icons/ico_coin.png') {
  if (!flyingCoinsLayer) return;
  const frameRect = appFrame.getBoundingClientRect();
  const targetBtn = iconSrc.includes('diamond') ? diamondsPillBtn : coinsPillBtn;
  const targetRect = targetBtn ? targetBtn.getBoundingClientRect() : null;

  const endX = targetRect && activeScreen === 'lobby'
    ? targetRect.left - frameRect.left + targetRect.width * 0.45
    : frameRect.width * 0.5;
  const endY = targetRect && activeScreen === 'lobby'
    ? targetRect.top - frameRect.top + targetRect.height * 0.5
    : 34;

  for (let i = 0; i < count; i++) {
    const img = document.createElement('img');
    img.src = iconSrc;
    img.className = 'flying-coin';
    const spreadX = (Math.random() - 0.5) * 70;
    const spreadY = (Math.random() - 0.5) * 50;
    img.style.left = `${originX}px`;
    img.style.top = `${originY}px`;
    img.style.setProperty('--sx', `${spreadX}px`);
    img.style.setProperty('--sy', `${spreadY}px`);
    img.style.setProperty('--dx', `${endX - originX}px`);
    img.style.setProperty('--dy', `${endY - originY}px`);
    img.style.animationDelay = `${i * 42}ms`;
    flyingCoinsLayer.appendChild(img);
    setTimeout(() => img.remove(), 900 + i * 42);
  }

  if (targetBtn && activeScreen === 'lobby') {
    setTimeout(() => {
      targetBtn.classList.remove('coin-bump');
      void targetBtn.offsetWidth;
      targetBtn.classList.add('coin-bump');
    }, 450);
  }
}

function spawnWorldPopup({ x, y, kind, text }) {
  if (!worldFxLayer) return;
  const el = document.createElement('div');
  el.className = `world-fx-pop fx-${kind}`;

  if (kind === 'glass') el.textContent = t('fxGlass');
  else if (kind === 'bounce') el.textContent = t('fxBounce');
  else if (kind === 'boom') el.textContent = t('fxBoom');
  else if (kind === 'gift') el.textContent = `${t('fxGift')} ${text || '+150'}`;
  else el.textContent = text || '';

  const clampedX = Math.max(58, Math.min(appFrame.clientWidth - 58, x));
  const clampedY = Math.max(115, Math.min(appFrame.clientHeight - 130, y));
  el.style.left = `${clampedX}px`;
  el.style.top = `${clampedY}px`;
  worldFxLayer.appendChild(el);
  setTimeout(() => el.remove(), 980);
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
  if (!panels.levels.classList.contains('hidden')) renderScenicMap();
  if (!modalMissions.classList.contains('hidden')) renderMissions();
  if (!modalBoatRace.classList.contains('hidden')) renderBoatRace();
  if (!modalTowerTrap.classList.contains('hidden')) renderTowerTrap();
  if (!modalStreakWheel.classList.contains('hidden')) renderStreakWheel();
  if (!modalPrelevel.classList.contains('hidden')) openPreLevelModal(prelevelTargetId, true);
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
    if (worldFxLayer) worldFxLayer.innerHTML = '';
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

function syncEngineLoadout() {
  if (!engine) return;
  engine.setLoadout(store.getActiveLoadout());
}

function ensureEngine() {
  if (engine) {
    syncEngineLoadout();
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
    onWorldPopup: (info) => spawnWorldPopup(info),
    onGiftBoxSmashed: (screenPos, bonus) => {
      store.addCoins(bonus);
      spawnFlyingCoins(screenPos.x, screenPos.y, 9);
    },
    onSkillShot: (i18nKey) => showComboBanner(t(i18nKey)),
    onComboKey: (i18nKey) => showComboBanner(t(i18nKey)),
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
  syncEngineLoadout();
  return engine;
}

// ==================== SCULPTED ROYAL PRE-LEVEL POPUP ====================
function openPreLevelModal(rawLevelNum, silent = false) {
  const levelNum = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  const cfg = getLevelConfig(levelNum);
  const unlock = cfg.unlock || getCycleUnlock(levelNum);
  const loadout = store.getActiveLoadout();

  if (!silent) {
    if (unlock.isDebut) sound.playUnlockFanfare();
    else sound.playButton();
  }
  prelevelTargetId = levelNum;
  if (!silent) prelevelSelectedBooster = null;

  document.getElementById('prelevel-title').textContent = `${t('levelLabel')} ${levelNum.toLocaleString()}`;

  const preCard = document.getElementById('prelevel-card');
  const multBadge = document.getElementById('prelevel-reward-mult');
  if (preCard) {
    preCard.classList.toggle('theme-superhard', Boolean(cfg.superHard));
    preCard.classList.toggle('theme-hard', !cfg.superHard && cfg.difficulty === 'hard');
  }
  if (multBadge) {
    const isBoss = Boolean(cfg.superHard);
    const isHard = cfg.difficulty === 'hard';
    multBadge.classList.toggle('hidden', !isBoss && !isHard);
    multBadge.textContent = isBoss ? 'x5' : 'x3';
  }

  const diffBadge = document.getElementById('prelevel-diff-badge');
  diffBadge.textContent = t(getDiffLabelKey(cfg));
  diffBadge.className = `prelevel-diff-badge ${cfg.superHard ? 'superHard' : cfg.difficulty || 'normal'}`;

  document.getElementById('prelevel-world-line').textContent = t(cfg.worldKey);
  document.getElementById('prelevel-balls-val').textContent = String(cfg.balls + (loadout.bonusBalls || 0));
  document.getElementById('prelevel-pieces-val').textContent = String(cfg.pieces ? cfg.pieces.length : 10);

  const unlockStrip = document.getElementById('prelevel-unlock-strip');
  const unlockIco = document.getElementById('prelevel-unlock-ico');
  const unlockNewTag = document.getElementById('prelevel-new-tag');
  const unlockDesc = document.getElementById('prelevel-unlock-desc');
  if (unlockStrip) {
    unlockIco.src = unlock.icon;
    unlockDesc.textContent = t(unlock.key);
    unlockNewTag.classList.toggle('hidden', !unlock.isDebut);
    unlockStrip.classList.toggle('is-debut', Boolean(unlock.isDebut));
  }

  ['star', 'mega', 'rocket'].forEach((k) => {
    const qty = store.state.boosters[k] || 0;
    const qtyEl = document.getElementById(`pre-qty-${k}`);
    if (qtyEl) qtyEl.textContent = String(qty);
    const slot = document.querySelector(`.pre-booster-slot[data-prebooster="${k}"]`);
    if (slot) {
      slot.classList.toggle('empty', qty <= 0);
      slot.classList.toggle('selected', prelevelSelectedBooster === k);
    }
  });

  modalPrelevel.classList.remove('hidden');
}

function startLevel(rawLevelNum, startBooster = null) {
  const levelNum = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  sound.unlock();
  sound.playButton();
  closeAllPanels();
  [modalPrelevel, modalWin, modalLose, modalSettings, modalBoatRace, modalTowerTrap, modalStreakWheel].forEach((m) =>
    m && m.classList.add('hidden')
  );
  splitAirPrompt.classList.add('hidden');
  if (worldFxLayer) worldFxLayer.innerHTML = '';
  stopFireworks();

  activeLevelId = levelNum;
  const cfg = getLevelConfig(levelNum);
  gameBgImg.src = cfg.bg;
  if (movingStagePill) {
    movingStagePill.classList.toggle('hidden', !cfg.hasMovingStage);
  }

  showScreen('game');
  const eng = ensureEngine();
  requestAnimationFrame(() => {
    eng.handleResize();
    eng.loadLevel(levelNum);
    if (startBooster && (store.state.boosters[startBooster] || 0) > 0) {
      eng.setBooster(startBooster);
    }
    refreshBoosterBadges();
  });
}

// ==================== CLEAN VIDEO-GRADE GAMEPLAY HUD ====================
function updateGameHud(hud) {
  lastHud = hud;

  const isRapid = (hud.rapidFireLeft || 0) > 0;
  const displayBalls = isRapid ? '∞' : String(hud.balls);
  if (gameBallsNum.textContent !== displayBalls) {
    gameBallsNum.textContent = displayBalls;
    ballsCounterCard.classList.remove('pop');
    void ballsCounterCard.offsetWidth;
    ballsCounterCard.classList.add('pop');
  }
  ballsCounterCard.classList.toggle('rapid-active', isRapid);
  ballsCounterCard.classList.toggle('low', !isRapid && hud.balls <= 3 && hud.balls > 0);

  gameLevelBadge.textContent = `${t('levelLabel')} ${hud.levelId.toLocaleString()}`;
  gameLeftBadge.textContent = `${hud.remaining} ${t('leftLbl')}`;
  gameWorldSub.textContent = t(hud.worldKey);

  const pct = hud.total > 0 ? ((hud.total - hud.remaining) / hud.total) * 100 : 0;
  gameProgressFill.style.width = `${Math.min(100, Math.round(pct))}%`;

  const counts = hud.tacticalCounts || { split: 0, heavy: 0 };
  ['split', 'heavy'].forEach((orb) => {
    const qtyEl = document.getElementById(`tqty-${orb}`);
    const val = counts[orb] || 0;
    if (qtyEl) qtyEl.textContent = String(val);
    const btn = document.querySelector(`.tactical-chip[data-orb="${orb}"]`);
    if (btn) btn.classList.toggle('empty', val <= 0);
  });

  document.querySelectorAll('.tactical-chip').forEach((btn) => {
    const isSel = !hud.activeBooster && !isRapid && btn.dataset.orb === hud.selectedOrb;
    btn.classList.toggle('active', isSel);
  });

  document.querySelectorAll('.booster-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.booster === hud.activeBooster || (isRapid && btn.dataset.booster === 'infinity'));
  });

  if (isRapid) {
    boosterActiveBanner.textContent = t('rapidFireActive', { n: Math.ceil(hud.rapidFireLeft) });
    boosterActiveBanner.classList.remove('hidden');
  } else if (hud.activeBooster) {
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
function hasAnyClaimableMapChest() {
  return store.state.completedLevels.some(
    (lv) => lv % 5 === 0 && !store.state.claimedMapChests.includes(lv)
  );
}

function refreshLobbyUI() {
  const s = store.state;
  const loadout = store.getActiveLoadout();
  const heroSpec = HERO_CATALOG.find((h) => h.id === s.equippedHero) || HERO_CATALOG[0];
  const cannonSpec = CANNON_SKINS.find((c) => c.id === s.equippedCannon) || CANNON_SKINS[0];

  lobbyCoins.textContent = s.coins.toLocaleString();
  if (lobbyDiamonds) lobbyDiamonds.textContent = s.diamonds.toLocaleString();
  hudStreakNum.textContent = String(s.streak);

  if (lobbyHeroAvatar) lobbyHeroAvatar.src = heroSpec.icon;
  if (profileHeroImg) profileHeroImg.src = heroSpec.icon;
  if (lobbyCannonMini) lobbyCannonMini.src = cannonSpec.icon;
  if (lobbyCannonLvTag) lobbyCannonLvTag.textContent = `${t('cannonLvlTag')} ${loadout.cannonLevel}`;
  if (lobbyStreakMultTag) lobbyStreakMultTag.textContent = `x${store.getStreakMultiplier()}`;

  const cfg = getLevelConfig(s.currentLevel);
  lobbyPlayLabel.textContent = `${t('levelLabel')} ${s.currentLevel.toLocaleString()}`;
  lobbyPlaySub.textContent = `${t(cfg.worldKey)} • ${t(getDiffLabelKey(cfg))}`;
  lobbySuperHard.classList.toggle('hidden', !cfg.superHard);

  dotMissions.classList.toggle('hidden', !store.hasUnclaimedMissions());
  dotDaily.classList.toggle('hidden', !store.canClaimDailyGift());
  if (dotMapChests) dotMapChests.classList.toggle('hidden', !hasAnyClaimableMapChest());
  if (dotBoatRace) dotBoatRace.classList.toggle('hidden', !(s.boatRace && s.boatRace.playerWins >= s.boatRace.targetWins));
  if (dotTowerTrap) dotTowerTrap.classList.toggle('hidden', !(s.towerTrap && s.towerTrap.step >= s.towerTrap.maxSteps));

  refreshSettingsButtons();
}

// ==================== 3D PIXAR CARTOON SVG MEDALLION, MECHANIC BADGE & 3D STAR BUILDERS ====================
const MEDALLION_PALETTES = {
  done: {
    depth: '#084a10',
    innerRim: '#0a5e14',
    domeTop: '#a6ff66',
    domeMid: '#24c429',
    domeBot: '#0d7315',
    bounce: '#b8ff7a',
    stroke: '#063d0b',
    txtTop: '#ffffff',
    txtBot: '#e3ffd4',
  },
  normal: {
    depth: '#08256e',
    innerRim: '#0b3496',
    domeTop: '#8ae8ff',
    domeMid: '#1f7aff',
    domeBot: '#0d3ca8',
    bounce: '#78e6ff',
    stroke: '#072266',
    txtTop: '#ffffff',
    txtBot: '#dff3ff',
  },
  current: {
    depth: '#0d3b8a',
    innerRim: '#114ec4',
    domeTop: '#9ef2ff',
    domeMid: '#2994ff',
    domeBot: '#1049bd',
    bounce: '#96f7ff',
    stroke: '#082669',
    txtTop: '#ffffff',
    txtBot: '#fff5b3',
  },
  hard: {
    depth: '#6e2100',
    innerRim: '#993300',
    domeTop: '#ffe86e',
    domeMid: '#ff7d00',
    domeBot: '#b83c00',
    bounce: '#ffd866',
    stroke: '#591a00',
    txtTop: '#ffffff',
    txtBot: '#fff1b3',
  },
  citadel: {
    depth: '#4d0214',
    innerRim: '#750620',
    domeTop: '#ff8aa3',
    domeMid: '#e0123f',
    domeBot: '#7d0520',
    bounce: '#ff96ab',
    stroke: '#470212',
    txtTop: '#ffffff',
    txtBot: '#ffe678',
  },
};

function build3DLevelNodeSVG(lv, paletteKey, isBoss, numText) {
  const pal = MEDALLION_PALETTES[paletteKey] || MEDALLION_PALETTES.normal;
  const uid = `m${lv}`;
  const len = numText.length;
  const fontSize = len <= 1 ? 45 : len === 2 ? 39 : len === 3 ? 31 : len <= 5 ? 23 : 17.5;
  const textY = len <= 2 ? 70 : len === 3 ? 67 : 64;
  const strokeW = len <= 2 ? 9.5 : len === 3 ? 8 : 6.2;

  const crownSvg = isBoss
    ? `<g transform="translate(55, 13)">
         <path d="M-22 10 L-26 -7 L-11 1 L0 -12 L11 1 L26 -7 L22 10 Z" fill="url(#goldRim_${uid})" stroke="#6b2e00" stroke-width="3" stroke-linejoin="round" />
         <circle cx="0" cy="-2" r="3.4" fill="#ff2449" stroke="#fff3a8" stroke-width="1.2" />
         <circle cx="-13" cy="3" r="2.5" fill="#2ee8ff" />
         <circle cx="13" cy="3" r="2.5" fill="#47ff78" />
       </g>`
    : '';

  return `
    <svg class="medallion-svg" viewBox="0 0 110 114" aria-hidden="true">
      <defs>
        <linearGradient id="goldRim_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fff9bd" />
          <stop offset="32%" stop-color="#ffd538" />
          <stop offset="72%" stop-color="#e88a00" />
          <stop offset="100%" stop-color="#ffe05c" />
        </linearGradient>
        <radialGradient id="dome_${uid}" cx="36%" cy="26%" r="72%">
          <stop offset="0%" stop-color="${pal.domeTop}" />
          <stop offset="52%" stop-color="${pal.domeMid}" />
          <stop offset="100%" stop-color="${pal.domeBot}" />
        </radialGradient>
        <linearGradient id="txtFill_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${pal.txtTop}" />
          <stop offset="100%" stop-color="${pal.txtBot}" />
        </linearGradient>
      </defs>
      <!-- Soft Warm Sand Contact Shadow -->
      <ellipse cx="55" cy="98" rx="39" ry="11" fill="rgba(44, 20, 4, 0.36)" />
      <!-- Thick 3D Extruded Cylinder Base -->
      <circle cx="55" cy="65" r="44" fill="${pal.depth}" />
      <circle cx="55" cy="61" r="44" fill="#9c4c00" />
      <!-- Sculpted 24K Metallic Golden Outer Bezel -->
      <circle cx="55" cy="56" r="44" fill="url(#goldRim_${uid})" />
      <circle cx="55" cy="56" r="42.5" fill="none" stroke="#fffce0" stroke-width="1.6" opacity="0.82" />
      <!-- Inner Recessed Groove & Glossy 3D Candy Jewel Dome -->
      <circle cx="55" cy="56" r="37.5" fill="${pal.innerRim}" />
      <circle cx="55" cy="56" r="35.2" fill="url(#dome_${uid})" />
      <!-- Warm Translucent Bounce Rim Glow at Bottom -->
      <path d="M 27 68 A 30 30 0 0 0 83 68 A 34 25 0 0 1 27 68 Z" fill="${pal.bounce}" opacity="0.52" />
      <!-- Curved Pixar Glass Dome Specular Crescent + Pearl Glint -->
      <path d="M 28 46 C 32 28 60 22 77 33 C 62 32 42 36 33 50 Z" fill="#ffffff" opacity="0.56" />
      <circle cx="34" cy="36" r="4.6" fill="#ffffff" opacity="0.9" />
      <circle cx="80" cy="40" r="2.2" fill="#ffffff" opacity="0.72" />
      ${crownSvg}
      <!-- Chunky 3D Extruded Cartoon Numeral (Back 3D Extrusion + Crisp Dark Cartoon Outline + Glossy Fill!) -->
      <text x="55" y="${textY + 4.2}" text-anchor="middle" font-family="Fredoka, 'Baloo Bhaijaan 2', Rubik, sans-serif" font-weight="700" font-size="${fontSize}" fill="${pal.stroke}" stroke="${pal.stroke}" stroke-width="${strokeW + 1.5}" stroke-linejoin="round">${numText}</text>
      <text x="55" y="${textY}" text-anchor="middle" font-family="Fredoka, 'Baloo Bhaijaan 2', Rubik, sans-serif" font-weight="700" font-size="${fontSize}" fill="url(#txtFill_${uid})" stroke="${pal.stroke}" stroke-width="${strokeW}" stroke-linejoin="round" paint-order="stroke fill">${numText}</text>
    </svg>
  `;
}

function buildStageFeatureBadge(lv, cfg) {
  if (cfg.superHard) return ''; // Boss Citadel already sports the 3D Golden Pharaoh Crown!
  if (lv === 1) {
    return `<span class="node-feature-badge feat-ice" title="Ice Blocks"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/><line x1="18.4" y1="5.6" x2="5.6" y2="18.4"/></svg></span>`;
  }
  if (lv === 2) {
    return `<span class="node-feature-badge feat-domino" title="Domino Cascade"><svg viewBox="0 0 24 24" fill="#fff"><rect x="4" y="6" width="5" height="13" rx="1.5" transform="rotate(-14 6.5 12.5)"/><rect x="12" y="5" width="5" height="13" rx="1.5" transform="rotate(10 14.5 11.5)"/></svg></span>`;
  }
  if (lv === 3) {
    return `<span class="node-feature-badge feat-viaduct" title="Purple Viaduct"><svg viewBox="0 0 24 24" fill="#fff"><path d="M3 8h18v4h-2v6h-3v-4a2 2 0 0 0-4 0v4H9v-4a2 2 0 0 0-4 0v4H3V8z"/></svg></span>`;
  }
  if (lv === 4 || cfg.hasPropeller) {
    return `<span class="node-feature-badge feat-propeller" title="Spinning Propeller"><svg viewBox="0 0 24 24" fill="#fff"><ellipse cx="12" cy="5.5" rx="3" ry="5" fill="#fff7a8"/><ellipse cx="12" cy="18.5" rx="3" ry="5" fill="#fff7a8"/><ellipse cx="5.5" cy="12" rx="5" ry="3" fill="#ff94eb"/><ellipse cx="18.5" cy="12" rx="5" ry="3" fill="#ff94eb"/><circle cx="12" cy="12" r="3" fill="#ffe047" stroke="#59093c" stroke-width="1.5"/></svg></span>`;
  }
  if (cfg.difficulty === 'hard') {
    return `<span class="node-feature-badge feat-hard" title="Hard x3"><svg viewBox="0 0 24 24" fill="#fff4a8"><path d="M12.5 2c.7 4-2.8 5.5-2.8 8.7 0 1.4 1.1 2.3 2.3 2.3 1.7 0 2.7-1.5 2.5-3.4 2.7 1.7 4.2 4.3 4.2 7A6.7 6.7 0 0 1 12 23a6.7 6.7 0 0 1-6.7-6.7c0-4.2 3-7.8 7.2-14.3z"/></svg></span>`;
  }
  if (lv >= 11 && lv <= 20) {
    return `<span class="node-feature-badge feat-glass" title="Crystal Glass"><svg viewBox="0 0 24 24" fill="#fff"><polygon points="12,3 20,10 12,21 4,10"/></svg></span>`;
  }
  if (lv >= 21 && lv <= 30) {
    return `<span class="node-feature-badge feat-rubber" title="Rubber Bounce"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3"><circle cx="12" cy="12" r="6.5"/></svg></span>`;
  }
  if (lv >= 41 && lv <= 50) {
    return `<span class="node-feature-badge feat-vault" title="Golden Vault"><svg viewBox="0 0 24 24" fill="#fff"><rect x="4" y="9" width="16" height="11" rx="2"/><rect x="3" y="6" width="18" height="4" rx="1.5" fill="#fff5b8"/></svg></span>`;
  }
  if (cfg.hasMovingStage || lv >= 51) {
    return `<span class="node-feature-badge feat-moving" title="Moving Stage"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 12h10M14 8l4 4-4 4M10 8l-4 4 4 4"/></svg></span>`;
  }
  return '';
}

function build3DStarsHtml(earnedStars) {
  return `<span class="road-node-stars">${[1, 2, 3]
    .map(
      (s) =>
        `<svg class="star-3d-svg ${s <= earnedStars ? '' : 'off'}" viewBox="0 0 24 24"><polygon points="12,2 15.2,8.4 22.2,9.4 17,14.3 18.3,21.3 12,18 5.7,21.3 7,14.3 1.8,9.4 8.8,8.4" fill="#ffe247" stroke="#8f4500" stroke-width="2" stroke-linejoin="round"/></svg>`
    )
    .join('')}</span>`;
}

// ==================== INTERACTIVE LIVING 1,000,000-LEVEL JOURNEY MAP ====================
function renderScenicMap() {
  const container = document.getElementById('map-road-nodes');
  const svg = document.getElementById('map-path-svg');
  const unlockPill = document.getElementById('chapter-unlock-pill');
  const rangeLabel = document.getElementById('map-range-label');
  const prevBtn = document.getElementById('btn-map-prev');
  const nextBtn = document.getElementById('btn-map-next');
  if (!container) return;

  mapPageStart = Math.max(1, Math.min(MAX_LEVEL - 9, Math.floor((mapPageStart - 1) / 10) * 10 + 1));
  const pageEnd = Math.min(MAX_LEVEL, mapPageStart + 9);
  const chInfo = getChapterInfo(mapPageStart);
  const unlockInfo = getCycleUnlock(mapPageStart);
  const heroSpec = HERO_CATALOG.find((h) => h.id === store.state.equippedHero) || HERO_CATALOG[0];

  document.querySelectorAll('.era-pill').forEach((pill) => {
    const s = Number(pill.dataset.start);
    let active = false;
    if (s === 999991) active = mapPageStart >= 500000;
    else if (s === 9991) active = mapPageStart >= 5000 && mapPageStart < 500000;
    else if (s === 51) active = mapPageStart >= 51 && mapPageStart < 5000;
    else active = mapPageStart >= s && mapPageStart <= s + 9;
    pill.classList.toggle('active', active);
  });

  unlockPill.textContent = `${t(chInfo.worldKey)} • ${t(unlockInfo.key)}`;
  rangeLabel.textContent = `${mapPageStart.toLocaleString()} – ${pageEnd.toLocaleString()}`;
  prevBtn.disabled = mapPageStart <= 1;
  nextBtn.disabled = pageEnd >= MAX_LEVEL;

  if (svg) {
    let pathsHtml = '';
    for (let i = 0; i < ROAD_SPOTS.length - 1; i++) {
      const a = ROAD_SPOTS[i];
      const b = ROAD_SPOTS[i + 1];
      const lvA = mapPageStart + i;
      const doneSeg = store.state.completedLevels.includes(lvA);
      const midX = a.cpX !== undefined ? a.cpX : (a.x + b.x) / 2;
      const midY = a.cpY !== undefined ? a.cpY : (a.y + b.y) / 2;
      pathsHtml += `<path d="M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}" class="map-seg ${doneSeg ? 'seg-done' : 'seg-todo'}" />`;
    }
    svg.innerHTML = pathsHtml;
  }

  container.innerHTML = '';

  for (let idx = 0; idx < 10; idx++) {
    const lv = mapPageStart + idx;
    if (lv > MAX_LEVEL) break;
    const spot = ROAD_SPOTS[idx];
    const cfg = getLevelConfig(lv);
    const done = store.state.completedLevels.includes(lv);
    const earnedStars = store.state.levelStars[lv] || 0;
    const isCurrent = lv === store.state.currentLevel;

    let paletteKey = 'normal';
    if (cfg.superHard) paletteKey = 'citadel';
    else if (done) paletteKey = 'done';
    else if (cfg.difficulty === 'hard') paletteKey = 'hard';
    else if (isCurrent) paletteKey = 'current';

    const btn = document.createElement('button');
    let cls = 'road-node';
    if (cfg.superHard) cls += ' citadel';
    else if (done) cls += ' done';
    else if (cfg.difficulty === 'hard') cls += ' hard';
    if (isCurrent) cls += ' current';

    btn.className = cls;
    btn.style.left = `${spot.x}%`;
    btn.style.top = `${spot.y}%`;
    btn.setAttribute('aria-label', `${t('levelLabel')} ${lv}`);

    const sunburstHtml = isCurrent ? '<span class="node-sunburst" aria-hidden="true"></span>' : '';
    const topPinHtml = isCurrent
      ? `<span class="map-hero-pin"><img src="${heroSpec.icon}" alt="" /></span>`
      : '';
    const featureBadgeHtml = buildStageFeatureBadge(lv, cfg);
    const starsHtml = done ? build3DStarsHtml(earnedStars) : '';
    const numText = lv >= 1000000 ? '1M' : lv.toLocaleString();

    btn.innerHTML = `
      ${sunburstHtml}
      ${topPinHtml}
      ${build3DLevelNodeSVG(lv, paletteKey, Boolean(cfg.superHard), numText)}
      ${featureBadgeHtml}
      ${starsHtml}
    `;

    btn.addEventListener('click', () => openPreLevelModal(lv));
    container.appendChild(btn);

    if (idx === 4 || idx === 9) {
      const claimed = store.state.claimedMapChests.includes(lv);
      const ready = store.canClaimMapChest(lv);
      const chestBtn = document.createElement('button');
      chestBtn.className = `map-chest-btn ${ready ? 'ready' : claimed ? 'claimed' : 'locked'}`;
      chestBtn.style.left = `${idx === 4 ? spot.x - 18.5 : spot.x + 21.5}%`;
      chestBtn.style.top = `${spot.y + (idx === 4 ? 1.5 : 0)}%`;
      chestBtn.setAttribute('aria-label', `Gift Chest ${lv}`);
      chestBtn.innerHTML = `
        <img src="./assets/icons/ico_chest.png" alt="Gift Chest" />
        ${ready ? '<span class="chest-notif">!</span>' : claimed ? '<span class="chest-done-mark">✓</span>' : ''}
      `;

      chestBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (ready) {
          const res = store.claimMapChest(lv);
          if (res) {
            sound.playGiftOpen();
            const frameRect = appFrame.getBoundingClientRect();
            const r = chestBtn.getBoundingClientRect();
            spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 10);
            showRewardToast(`+${res.coins} ${t('goldUnit')} • +${res.diamonds} ${t('diamondUnit')}`);
            refreshLobbyUI();
            renderScenicMap();
          }
        } else if (claimed) {
          sound.playButton();
          showRewardToast(t('mapChestClaimed', { n: lv }));
        } else {
          sound.playButton();
          showRewardToast(t('mapChestLocked', { n: lv }));
        }
      });
      container.appendChild(chestBtn);
    }
  }
}

// ==================== ARSENAL: 5 UPGRADEABLE CANNONS (LV 1-50), 4 HEROES & BOOSTERS ====================
const SHOP_ITEMS = [
  { id: 'star', icon: './assets/icons/ico_star.png', titleKey: 'shopStarTitle', descKey: 'shopStarDesc', cost: 450, qty: 3 },
  { id: 'infinity', icon: './assets/icons/ico_triple.png', titleKey: 'shopTripleTitle', descKey: 'shopTripleDesc', cost: 400, qty: 3 },
  { id: 'mega', icon: './assets/icons/ico_mega.png', titleKey: 'shopMegaTitle', descKey: 'shopMegaDesc', cost: 500, qty: 3 },
  { id: 'rocket', icon: './assets/icons/ico_rocket.png', titleKey: 'shopRocketTitle', descKey: 'shopRocketDesc', cost: 550, qty: 3 },
  { id: 'bundle', icon: './assets/icons/ico_chest.png', titleKey: 'shopBundleTitle', descKey: 'shopBundleDesc', cost: 1100, qty: 2 },
];

function renderShop() {
  const container = document.getElementById('shop-list');
  container.innerHTML = '';

  document.querySelectorAll('.shop-subtab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.shoptab === shopSubTab);
  });

  // TAB 1: 5 UPGRADEABLE CANNONS (LV 1-50 across Power / Aim / Charge!)
  if (shopSubTab === 'cannons') {
    CANNON_SKINS.forEach((skin) => {
      const owned = store.state.ownedCannons.includes(skin.id);
      const equipped = store.state.equippedCannon === skin.id;
      const up = store.getCannonUpgradeState(skin.id);
      const curIcon = skin.currency === 'diamonds' ? './assets/icons/icon_diamond.png' : './assets/icons/ico_coin.png';

      const card = document.createElement('div');
      card.className = `arsenal-card ${equipped ? 'is-equipped' : ''}`;

      let actionHtml = '';
      if (equipped) {
        actionHtml = `<span class="btn-equipped">${t('equipped')}</span>`;
      } else if (owned) {
        actionHtml = `<button class="btn-glossy-blue shop-buy-btn" data-action="equip">${t('equipBtn')}</button>`;
      } else {
        actionHtml = `<button class="btn-glossy-green shop-buy-btn" data-action="buy">${skin.cost.toLocaleString()} <img src="${curIcon}" alt="" class="btn-coin-tiny" /></button>`;
      }

      let tracksHtml = '';
      if (owned) {
        const tracks = [
          { key: 'power', label: t('trackPower'), lv: up.power, max: 20 },
          { key: 'sight', label: t('trackSight'), lv: up.sight, max: 16 },
          { key: 'charge', label: t('trackCharge'), lv: up.charge, max: 16 },
        ];
        tracksHtml = `
          <div class="upgrade-tracks-grid">
            ${tracks
              .map((tr) => {
                const pct = Math.min(100, Math.round((tr.lv / tr.max) * 100));
                const cost = store.getUpgradeCost(tr.lv);
                const maxed = tr.lv >= tr.max;
                return `
                  <div class="track-box">
                    <span class="track-name">${tr.label}</span>
                    <span class="track-lv">${tr.lv}/${tr.max}</span>
                    <div class="track-bar"><div class="track-bar-fill" style="width:${pct}%"></div></div>
                    <button class="btn-mini-up" data-upgrade="${tr.key}" ${maxed ? 'disabled' : ''}>
                      ${maxed ? t('maxTag') : `${cost} <img src="./assets/icons/ico_coin.png" alt="" class="btn-coin-tiny" />`}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;
      }

      card.innerHTML = `
        <div class="arsenal-top">
          <div class="arsenal-left">
            <img src="${skin.icon}" alt="" class="medallion-thumb" />
            <div>
              <div class="arsenal-title-row">
                <span class="shop-title">${t(skin.nameKey)}</span>
                ${owned ? `<span class="lv-chip">${t('cannonLvlTag')} ${up.totalLevel}/50</span>` : ''}
              </div>
              <div class="shop-desc">${t(skin.descKey)}</div>
            </div>
          </div>
          ${actionHtml}
        </div>
        ${tracksHtml}
      `;

      const mainBtn = card.querySelector('[data-action]');
      if (mainBtn) {
        mainBtn.addEventListener('click', () => {
          if (store.buyOrEquipCannon(skin.id)) {
            sound.playGiftOpen();
            syncEngineLoadout();
            refreshLobbyUI();
            renderShop();
          } else {
            sound.playLoseJingle();
          }
        });
      }

      card.querySelectorAll('[data-upgrade]').forEach((upBtn) => {
        upBtn.addEventListener('click', (e) => {
          const track = upBtn.dataset.upgrade;
          if (store.upgradeCannonTrack(skin.id, track)) {
            sound.playUpgradeFanfare ? sound.playUpgradeFanfare() : sound.playGiftOpen();
            const frameRect = appFrame.getBoundingClientRect();
            const r = e.currentTarget.getBoundingClientRect();
            spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 5);
            syncEngineLoadout();
            refreshLobbyUI();
            renderShop();
          } else {
            sound.playLoseJingle();
          }
        });
      });

      container.appendChild(card);
    });
    return;
  }

  // TAB 2: 4 UNLOCKABLE EGYPTIAN HEROES (Visibly Holding & Steering the 3D Cannon!)
  if (shopSubTab === 'heroes') {
    HERO_CATALOG.forEach((hero) => {
      const owned = store.state.ownedHeroes.includes(hero.id);
      const equipped = store.state.equippedHero === hero.id;
      const curIcon = hero.currency === 'diamonds' ? './assets/icons/icon_diamond.png' : './assets/icons/ico_coin.png';

      const card = document.createElement('div');
      card.className = `arsenal-card ${equipped ? 'is-equipped' : ''}`;

      let actionHtml = '';
      if (equipped) {
        actionHtml = `<span class="btn-equipped">${t('equipped')}</span>`;
      } else if (owned) {
        actionHtml = `<button class="btn-glossy-blue shop-buy-btn">${t('equipBtn')}</button>`;
      } else {
        actionHtml = `<button class="btn-glossy-green shop-buy-btn">${hero.cost.toLocaleString()} <img src="${curIcon}" alt="" class="btn-coin-tiny" /></button>`;
      }

      card.innerHTML = `
        <div class="arsenal-top">
          <div class="arsenal-left">
            <img src="${hero.icon}" alt="" class="medallion-thumb hero-thumb" />
            <div>
              <div class="shop-title">${t(hero.nameKey)}</div>
              <div class="shop-desc">${t(hero.descKey)}</div>
              <span class="perk-chip">★ ${t(hero.perkKey)}</span>
            </div>
          </div>
          ${actionHtml}
        </div>
      `;

      const btn = card.querySelector('button');
      if (btn) {
        btn.addEventListener('click', () => {
          if (store.buyOrEquipHero(hero.id)) {
            sound.playGiftOpen();
            syncEngineLoadout();
            refreshLobbyUI();
            renderShop();
          } else {
            sound.playLoseJingle();
          }
        });
      }

      container.appendChild(card);
    });
    return;
  }

  // TAB 3: BOOSTERS + FREE GOLD & NILE DIAMOND DROPS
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
  bonusRow.querySelector('button').addEventListener('click', (e) => {
    sound.playCoin();
    store.addCoins(300);
    const frameRect = appFrame.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 8);
    refreshLobbyUI();
  });
  container.appendChild(bonusRow);

  const diamondRow = document.createElement('div');
  diamondRow.className = 'shop-item';
  diamondRow.innerHTML = `
    <div class="shop-left">
      <div class="shop-ico"><img src="./assets/icons/icon_diamond.png" alt="" /></div>
      <div>
        <div class="shop-title">${t('diamondDropTitle')}</div>
        <div class="shop-desc">${t('diamondDropDesc')}</div>
      </div>
    </div>
    <button class="btn-glossy-blue shop-buy-btn">+10 <img src="./assets/icons/icon_diamond.png" alt="" class="btn-coin-tiny" /></button>
  `;
  diamondRow.querySelector('button').addEventListener('click', (e) => {
    sound.playCoin();
    store.addDiamonds(10);
    const frameRect = appFrame.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 6, './assets/icons/icon_diamond.png');
    refreshLobbyUI();
  });
  container.appendChild(diamondRow);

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
        showRewardToast(t(item.titleKey));
        refreshLobbyUI();
      } else {
        sound.playLoseJingle();
      }
    });
    container.appendChild(row);
  });
}

// ==================== LEADERBOARD & EGYPT TEAMS PANEL ====================
function renderLeaderboard() {
  const container = document.getElementById('leaderboard-list');
  container.innerHTML = '';

  if (leaderboardScope === 'TEAMS') {
    EGYPT_TEAMS.forEach((team) => {
      const isMine = store.state.teamId === team.id;
      const card = document.createElement('div');
      card.className = `team-card ${isMine ? 'my-team' : ''}`;
      card.innerHTML = `
        <div class="team-card-top">
          <div class="shop-left">
            <div class="shop-ico"><img src="${team.badge}" alt="" /></div>
            <div>
              <div class="shop-title">${team.name}</div>
              <div class="shop-desc">${t('teamPointsLbl')}: <b>${team.points.toLocaleString()}</b> • ${team.members.length + (isMine ? 1 : 0)}/50</div>
            </div>
          </div>
          ${
            isMine
              ? `<span class="btn-equipped">${t('teamJoinedTag')}</span>`
              : `<button class="btn-glossy-green shop-buy-btn">${t('teamJoinBtn')}</button>`
          }
        </div>
        <div class="team-members-chips">
          ${isMine ? `<span class="tm-chip">★ ${t('heroName')} (${t('levelLabel')} ${store.state.currentLevel})</span>` : ''}
          ${team.members.map((m) => `<span class="tm-chip">${m.name} • Lv ${m.level}</span>`).join('')}
        </div>
      `;
      const joinBtn = card.querySelector('button');
      if (joinBtn) {
        joinBtn.addEventListener('click', () => {
          sound.playGiftOpen();
          store.joinTeam(team.id);
          showRewardToast(`${team.name}!`);
          renderLeaderboard();
        });
      }
      container.appendChild(card);
    });
    return;
  }

  const rows = store.getLeaderboard(leaderboardScope, t('heroName'));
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

// ==================== LIVE COMPETITIONS: ILLUSTRATED BOAT RACE, 7-STAGE TOWER TRAP, STREAK WHEEL ====================
const BOAT_PALETTES = [
  { top: '#5cff75', mid: '#18c73e', bot: '#0a7a22', stripe: '#fff599' },
  { top: '#ff70c8', mid: '#e0198c', bot: '#850850', stripe: '#ffe666' },
  { top: '#ff6b6b', mid: '#db1832', bot: '#800818', stripe: '#fff08a' },
  { top: '#b878ff', mid: '#7421e8', bot: '#400a8c', stripe: '#7cf7ff' },
  { top: '#ffbe47', mid: '#f06a00', bot: '#993800', stripe: '#ffffff' },
];

function build3DSpeedboatSVG(idx) {
  const p = BOAT_PALETTES[idx % BOAT_PALETTES.length];
  const uid = `b${idx}`;
  return `
    <svg class="boat-svg" viewBox="0 0 88 38" aria-hidden="true">
      <defs>
        <linearGradient id="hull_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${p.top}" />
          <stop offset="55%" stop-color="${p.mid}" />
          <stop offset="100%" stop-color="${p.bot}" />
        </linearGradient>
        <linearGradient id="glass_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="50%" stop-color="#8cf4ff" />
          <stop offset="100%" stop-color="#1982c4" />
        </linearGradient>
      </defs>
      <!-- Water reflection oval -->
      <ellipse cx="44" cy="33" rx="36" ry="4" fill="rgba(0, 32, 68, 0.35)" />
      <!-- Outer white trim hull rim -->
      <path d="M 8 15 L 54 11 C 68 10 80 15 84 20 C 78 28 62 32 42 32 L 12 31 C 7 30 5 24 8 15 Z" fill="#ffffff" stroke="#0d2c5e" stroke-width="2.4" stroke-linejoin="round" />
      <!-- Glossy 3D colorful racing hull -->
      <path d="M 11 17 L 53 14 C 65 13 76 17 80 20.5 C 74 26.5 60 29.5 42 29.5 L 14 28.5 C 10 27.5 9 22 11 17 Z" fill="url(#hull_${uid})" />
      <!-- Golden speed stripe -->
      <path d="M 14 23 L 68 20.5 L 62 24.5 L 15 26 Z" fill="${p.stripe}" opacity="0.92" />
      <!-- Glossy curved cockpit & windshield -->
      <path d="M 24 15 C 28 7 46 6 56 14 Z" fill="#182e5c" stroke="#ffffff" stroke-width="2" stroke-linejoin="round" />
      <path d="M 38 9 C 46 9 52 11.5 55 14 L 40 14.5 Z" fill="url(#glass_${uid})" />
      <!-- Top hull specular glint -->
      <path d="M 16 17.5 L 54 15.2 L 50 17.5 L 16 19.2 Z" fill="#ffffff" opacity="0.55" />
      <!-- Golden outboard motor -->
      <rect x="4" y="16" width="6" height="10" rx="2.5" fill="#ffd43b" stroke="#6b2e00" stroke-width="1.6" />
    </svg>
  `;
}

function openBoatRaceModal() {
  sound.playButton();
  renderBoatRace();
  modalBoatRace.classList.remove('hidden');
}

function renderBoatRace() {
  const br = store.state.boatRace;
  const heroSpec = HERO_CATALOG.find((h) => h.id === store.state.equippedHero) || HERO_CATALOG[0];
  document.getElementById('boatrace-stage-lbl').textContent = `${t('boatRaceStage')} ${br.stage} • ${br.playerWins}/${br.targetWins}`;

  const track = document.getElementById('boat-lanes-track');
  track.innerHTML = '';

  const lanes = [
    { name: t('heroName'), wins: br.playerWins, avatar: heroSpec.icon, isMe: true },
    ...br.rivals.map((r) => ({ ...r, isMe: false })),
  ];

  lanes.forEach((lane, idx) => {
    const pct = Math.min(64, Math.round((lane.wins / br.targetWins) * 64));
    const el = document.createElement('div');
    el.className = `boat-lane ${lane.isMe ? 'is-me' : ''}`;
    el.innerHTML = `
      <span class="boat-avatar-frame"><img src="${lane.avatar}" alt="" class="boat-avatar" /></span>
      <span class="boat-name-lbl">${lane.name}</span>
      <div class="boat-vessel-svg-wrap" style="margin-left:${pct}%; animation-delay:${idx * 0.28}s;">
        <span class="boat-wake"></span>
        ${build3DSpeedboatSVG(idx)}
        <span class="boat-score-chip">${lane.wins}/${br.targetWins}</span>
      </div>
    `;
    track.appendChild(el);
  });

  const canClaim = br.playerWins >= br.targetWins;
  document.getElementById('btn-claim-boatrace').classList.toggle('hidden', !canClaim);
  document.getElementById('btn-play-from-boatrace').classList.toggle('hidden', canClaim);
}

function openTowerTrapModal() {
  sound.playButton();
  renderTowerTrap();
  modalTowerTrap.classList.remove('hidden');
}

function renderTowerTrap() {
  const tt = store.state.towerTrap;
  const heroSpec = HERO_CATALOG.find((h) => h.id === store.state.equippedHero) || HERO_CATALOG[0];
  const lvVal = document.getElementById('tower-levels-val');
  const plVal = document.getElementById('tower-players-val');
  if (lvVal) lvVal.textContent = `${tt.step}/${tt.maxSteps}`;
  if (plVal) plVal.textContent = `${tt.playersLeft}/100`;
  const legacyLbl = document.getElementById('tower-status-lbl');
  if (legacyLbl) legacyLbl.textContent = `${tt.step} / ${tt.maxSteps} • ${tt.playersLeft} ${t('towerPlayersLeft')}`;

  const wrap = document.getElementById('tower-stairs-wrap');
  wrap.innerHTML = '';
  for (let f = 1; f <= tt.maxSteps; f++) {
    const row = document.createElement('div');
    const isCleared = f <= tt.step;
    const isNext = f === Math.min(tt.maxSteps, tt.step + 1);
    const isTop = f === tt.maxSteps;
    const sideCls = isTop ? 'side-center' : f % 2 === 1 ? 'side-right' : 'side-left';
    row.className = `tower-balcony-row ${sideCls}`;

    const rightContent = isTop
      ? `<span class="balcony-prize-icons"><img src="./assets/icons/icon_diamond.png" alt="" />+25 <img src="./assets/icons/ico_coin.png" alt="" />+1K</span>`
      : isNext
      ? `<img src="${heroSpec.icon}" alt="" class="balcony-hero-avatar" />`
      : `<span class="balcony-status-pill">${isCleared ? '✓' : '🔒'}</span>`;

    row.innerHTML = `
      <div class="wooden-balcony ${isCleared ? 'cleared' : ''} ${isNext ? 'current-step' : ''} ${isTop ? 'top-prize' : ''}">
        <span class="balcony-step-num">${f}</span>
        <span class="balcony-label">${t('towerStepLbl')} ${f}</span>
        ${rightContent}
      </div>
    `;
    wrap.appendChild(row);
  }

  const canClaim = tt.step >= tt.maxSteps;
  document.getElementById('btn-claim-towertrap').classList.toggle('hidden', !canClaim);
  document.getElementById('btn-play-from-towertrap').classList.toggle('hidden', canClaim);
}

function buildStreakWheelSVG(activeMult) {
  const slices = [
    { mult: 1, label: 'x1', start: 180, end: 225, fill: '#fff5d1', activeFill: '#62f542', txt: '#5c2400' },
    { mult: 5, label: 'x5', start: 225, end: 270, fill: '#d6f4ff', activeFill: '#62f542', txt: '#0a3a7a' },
    { mult: 10, label: 'x10', start: 270, end: 315, fill: '#ffe169', activeFill: '#62f542', txt: '#692b00' },
    { mult: 20, label: 'x20', start: 315, end: 360, fill: '#ffb22e', activeFill: '#56ff52', txt: '#591600' },
  ];
  const cx = 160;
  const cy = 152;
  const rOut = 126;
  const rIn = 46;

  const pt = (deg, r) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r];
  };

  let needleDeg = 202.5;
  const wedgesHtml = slices
    .map((s) => {
      const isAct = s.mult === activeMult;
      const midDeg = (s.start + s.end) / 2;
      if (isAct) needleDeg = midDeg;
      const rSliceOut = isAct ? rOut + 7 : rOut;
      const [x1, y1] = pt(s.start, rSliceOut);
      const [x2, y2] = pt(s.end, rSliceOut);
      const [x3, y3] = pt(s.end, rIn);
      const [x4, y4] = pt(s.start, rIn);
      const [tx, ty] = pt(midDeg, (rSliceOut + rIn) * 0.56);
      const rot = midDeg + 90;
      const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rSliceOut} ${rSliceOut} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${rIn} ${rIn} 0 0 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
      return `
        <path d="${d}" fill="${isAct ? s.activeFill : s.fill}" stroke="${isAct ? '#ffffff' : '#b86200'}" stroke-width="${isAct ? 4.2 : 3.2}" />
        <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
          transform="rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})"
          font-family="Fredoka, Rubik, sans-serif" font-weight="700" font-size="${isAct ? 26 : 21}"
          fill="${isAct ? '#ffffff' : s.txt}" stroke="${isAct ? '#095912' : '#ffffff'}" stroke-width="${isAct ? 5 : 2}" paint-order="stroke fill">${s.label}</text>
      `;
    })
    .join('');

  // Short sculpted pointer triangle emerging from the center hub straight toward the active wedge (zero text overlap!)
  const [tipX, tipY] = pt(needleDeg, rIn + 15);
  const [baseL_X, baseL_Y] = pt(needleDeg - 14, 20);
  const [baseR_X, baseR_Y] = pt(needleDeg + 14, 20);

  const rivets = [188, 212, 236, 260, 284, 308, 332, 352]
    .map((deg) => {
      const [rx, ry] = pt(deg, rOut + 8);
      return `<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="3.2" fill="#fff9bd" stroke="#8a3e00" stroke-width="1.2" />`;
    })
    .join('');

  return `
    <svg class="streak-wheel-svg" viewBox="0 0 320 166" aria-hidden="true">
      <defs>
        <linearGradient id="wheelGoldRim" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fff8b3" />
          <stop offset="50%" stop-color="#ffc821" />
          <stop offset="100%" stop-color="#c46200" />
        </linearGradient>
      </defs>
      <!-- Outer 24K Gold Semi-Circle Rim -->
      <path d="M 18 154 A 142 142 0 0 1 302 154 L 284 154 A 124 124 0 0 0 36 154 Z" fill="url(#wheelGoldRim)" stroke="#6b2c00" stroke-width="3.5" />
      ${rivets}
      <!-- 4 Glossy Multiplier Wedges (Active Wedge Pops Outward!) -->
      ${wedgesHtml}
      <!-- Crisp Hub Pointer Arrow (Points cleanly into active wedge without covering label!) -->
      <polygon points="${tipX.toFixed(1)},${tipY.toFixed(1)} ${baseL_X.toFixed(1)},${baseL_Y.toFixed(1)} ${baseR_X.toFixed(1)},${baseR_Y.toFixed(1)}" fill="#ff2e55" stroke="#ffffff" stroke-width="2.6" stroke-linejoin="round" />
      <!-- Center Golden Hub Cap -->
      <circle cx="${cx}" cy="${cy}" r="24" fill="url(#wheelGoldRim)" stroke="#6b2c00" stroke-width="3.5" />
      <circle cx="${cx}" cy="${cy}" r="14" fill="#d91848" stroke="#fff6b8" stroke-width="2.5" />
      <circle cx="${cx - 4}" cy="${cy - 4}" r="3.5" fill="#ffffff" opacity="0.8" />
    </svg>
  `;
}

function openStreakWheelModal() {
  sound.playButton();
  renderStreakWheel();
  modalStreakWheel.classList.remove('hidden');
}

function renderStreakWheel() {
  const mult = store.getStreakMultiplier();
  document.getElementById('sw-current-badge').textContent = `x${mult} • 🔥 ${store.state.streak}`;
  const wheelWrap = document.getElementById('streak-wheel-svg-wrap');
  if (wheelWrap) {
    wheelWrap.innerHTML = buildStreakWheelSVG(mult);
  }

  const list = document.getElementById('streak-rivals-list');
  list.innerHTML = '';
  store.getStreakBoard(t('heroName')).forEach((entry, idx) => {
    const row = document.createElement('div');
    row.className = `lb-row ${entry.isMe ? 'me' : ''}`;
    row.innerHTML = `
      <span class="lb-rank ${idx === 0 ? 'top1' : idx === 1 ? 'top2' : idx === 2 ? 'top3' : ''}">${idx + 1}</span>
      <span class="lb-avatar"><img src="${entry.icon}" alt="" /></span>
      <span class="lb-name">${entry.name}${entry.isMe ? ` ${t('youTag')}` : ''}</span>
      <span class="lb-score">${entry.points}</span>
    `;
    list.appendChild(row);
  });
}

// ==================== DAILY GIFT 9-CARD PICKER (GOLD + NILE DIAMONDS + BOOSTERS!) ====================
function buildDailyPool() {
  const g = t('goldUnit');
  const d = t('diamondUnit');
  return [
    { kind: 'coins', amount: 250, icon: './assets/icons/ico_coin.png', label: `250 ${g}` },
    { kind: 'diamonds', amount: 10, icon: './assets/icons/icon_diamond.png', label: `10 ${d}` },
    { kind: 'coins', amount: 500, icon: './assets/icons/ico_chest.png', label: `500 ${g}` },
    { kind: 'diamonds', amount: 20, icon: './assets/icons/icon_diamond.png', label: `20 ${d}` },
    { kind: 'booster', booster: 'star', amount: 2, icon: './assets/icons/ico_star.png', label: '×2 Star' },
    { kind: 'booster', booster: 'rocket', amount: 2, icon: './assets/icons/ico_rocket.png', label: '×2 Rocket' },
    { kind: 'booster', booster: 'mega', amount: 2, icon: './assets/icons/ico_mega.png', label: '×2 Mega' },
    { kind: 'booster', booster: 'infinity', amount: 2, icon: './assets/icons/ico_triple.png', label: '×2 ∞' },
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
      setTimeout(() => sound.playGiftOpen(), 130);
      store.claimDailyGift(reward);
      const frameRect = appFrame.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      const flyIco = reward.kind === 'diamonds' ? './assets/icons/icon_diamond.png' : './assets/icons/ico_coin.png';
      spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 10, flyIco);
      refreshLobbyUI();

      grid.querySelectorAll('.mystery-card').forEach((c, i) => {
        const rItem = shuffled[i];
        c.classList.add('revealed', i === idx ? 'picked' : 'dimmed');
        c.innerHTML = `<img src="${rItem.icon}" alt="" class="mc-art-ico" /><span class="mc-val">${rItem.label}</span>`;
      });

      sub.textContent = `${t('dailyWon')} ${reward.label}`;
      contBtn.classList.remove('hidden');
    });

    grid.appendChild(card);
  });

  modalDaily.classList.remove('hidden');
}

// ==================== DAILY GAINS (4 MILESTONE CHESTS) & MISSIONS MODAL ====================
function openMissionsModal() {
  sound.playButton();
  renderMissions();
  modalMissions.classList.remove('hidden');
}

function renderMissions() {
  // 1. Render 4 Milestone Chests Bar (20 / 200 / 500 / 1000)
  const msRow = document.getElementById('daily-milestones-row');
  const dgFill = document.getElementById('daily-gains-fill');
  if (msRow && dgFill) {
    const pts = store.state.dailyGainPoints || 0;
    dgFill.style.width = `${Math.min(100, Math.round((pts / 1000) * 100))}%`;
    msRow.innerHTML = '';
    DAILY_MILESTONES.forEach((ms) => {
      const claimed = store.state.claimedMilestones.includes(ms.id);
      const ready = store.canClaimMilestone(ms.id);
      const btn = document.createElement('button');
      btn.className = `dg-ms-btn ${ready ? 'ready' : claimed ? 'claimed' : ''}`;
      btn.innerHTML = `
        <img src="./assets/icons/ico_chest.png" alt="" />
        <span>${claimed ? '✓' : ms.threshold}</span>
      `;
      btn.addEventListener('click', (e) => {
        if (ready) {
          const reward = store.claimMilestone(ms.id);
          if (reward) {
            sound.playGiftOpen();
            const frameRect = appFrame.getBoundingClientRect();
            const r = e.currentTarget.getBoundingClientRect();
            spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 8, './assets/icons/icon_diamond.png');
            showRewardToast(`+${reward.coins} ${t('goldUnit')} • +${reward.diamonds} ${t('diamondUnit')}`);
            renderMissions();
            refreshLobbyUI();
          }
        } else {
          sound.playButton();
          showRewardToast(`${pts} / ${ms.threshold}`);
        }
      });
      msRow.appendChild(btn);
    });
  }

  // 2. Render Daily Task Cards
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
          sound.playGiftOpen();
          const frameRect = appFrame.getBoundingClientRect();
          const r = btn.getBoundingClientRect();
          spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 10);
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

// ==================== DUAL-REWARD WIN & LOSE MODALS + FIREWORKS ====================
function openWinModal(reward) {
  const stars = reward.stars || 3;
  document.getElementById('win-star-1').classList.toggle('dimmed', stars < 1);
  document.getElementById('win-star-2').classList.toggle('dimmed', stars < 2);
  document.getElementById('win-star-3').classList.toggle('dimmed', stars < 3);

  const total = reward.totalEarned + reward.chestBonus;
  document.getElementById('win-coins-num').textContent = `+${total}`;
  const diamEl = document.getElementById('win-diamonds-num');
  if (diamEl) diamEl.textContent = `+${reward.diamondsEarned || 3}`;

  const parts = [`${t('arenaRewardLbl')} +${reward.baseCoins}`, `${t('orbsBonusLbl')} +${reward.bonusBalls}`];
  if (reward.skillBonus > 0) parts.push(`${t('skillBonusLbl')} +${reward.skillBonus}`);
  if (reward.chestBonus > 0) parts.push(`+${reward.chestBonus}`);
  document.getElementById('win-breakdown').textContent = parts.join(' • ');

  const compPill = document.getElementById('win-comp-pill');
  if (compPill) {
    compPill.textContent = `⛵ ${reward.boatWins}/5 • 🏛️ ${reward.towerStep}/7 • 🔥 x${reward.streakMult || 1}`;
  }

  const cp = store.state.chestProgress;
  document.getElementById('win-chest-text').textContent =
    reward.chestBonus > 0 ? `5 / 5 ${t('chestUnlocked')}` : `${cp} / 5`;
  document.getElementById('win-chest-fill').style.width =
    reward.chestBonus > 0 ? '100%' : `${(cp / 5) * 100}%`;

  modalWin.classList.remove('hidden');
  startFireworks();
}

function openLoseModal(res) {
  const remaining = res ? res.remaining : 0;
  document.getElementById('lose-title').textContent = t('loseTitle');
  document.getElementById('lose-sub').textContent =
    remaining === 1 ? t('loseOneLeft') : t('loseManyLeft', { n: remaining });
  document.getElementById('btn-buy-extra-balls').classList.remove('hidden');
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
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24 + Math.random() * 0.15;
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
  document.getElementById('btn-play-current').addEventListener('click', () => openPreLevelModal(store.state.currentLevel));

  // Competition & Progression Medallions
  document.getElementById('btn-open-boatrace').addEventListener('click', openBoatRaceModal);
  document.getElementById('btn-open-towertrap').addEventListener('click', openTowerTrapModal);
  document.getElementById('btn-open-streakwheel').addEventListener('click', openStreakWheelModal);
  document.getElementById('btn-open-arsenal').addEventListener('click', () => {
    sound.playButton();
    shopSubTab = 'cannons';
    openTab('shop');
  });

  // Competition Modal Actions
  document.getElementById('btn-close-boatrace').addEventListener('click', () => { sound.playButton(); modalBoatRace.classList.add('hidden'); });
  document.getElementById('btn-play-from-boatrace').addEventListener('click', () => {
    modalBoatRace.classList.add('hidden');
    openPreLevelModal(store.state.currentLevel);
  });
  document.getElementById('btn-claim-boatrace').addEventListener('click', (e) => {
    const res = store.claimBoatRaceReward();
    if (res) {
      sound.playWinFanfare();
      const frameRect = appFrame.getBoundingClientRect();
      const r = e.currentTarget.getBoundingClientRect();
      spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 12);
      showRewardToast(`+${res.coins} ${t('goldUnit')} • +${res.diamonds} ${t('diamondUnit')}`);
      refreshLobbyUI();
      renderBoatRace();
    }
  });

  document.getElementById('btn-close-towertrap').addEventListener('click', () => { sound.playButton(); modalTowerTrap.classList.add('hidden'); });
  document.getElementById('btn-play-from-towertrap').addEventListener('click', () => {
    modalTowerTrap.classList.add('hidden');
    openPreLevelModal(store.state.currentLevel);
  });
  document.getElementById('btn-claim-towertrap').addEventListener('click', (e) => {
    const res = store.claimTowerTrapReward();
    if (res) {
      sound.playWinFanfare();
      const frameRect = appFrame.getBoundingClientRect();
      const r = e.currentTarget.getBoundingClientRect();
      spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 12, './assets/icons/icon_diamond.png');
      showRewardToast(`+${res.coins} ${t('goldUnit')} • +${res.diamonds} ${t('diamondUnit')}`);
      refreshLobbyUI();
      renderTowerTrap();
    }
  });

  document.getElementById('btn-close-streakwheel').addEventListener('click', () => { sound.playButton(); modalStreakWheel.classList.add('hidden'); });
  document.getElementById('btn-play-from-streak').addEventListener('click', () => {
    modalStreakWheel.classList.add('hidden');
    openPreLevelModal(store.state.currentLevel);
  });

  // Pre-Level Popup Actions
  document.getElementById('btn-close-prelevel').addEventListener('click', () => {
    sound.playButton();
    modalPrelevel.classList.add('hidden');
  });
  document.querySelectorAll('.pre-booster-slot').forEach((slot) => {
    slot.addEventListener('click', () => {
      const k = slot.dataset.prebooster;
      if ((store.state.boosters[k] || 0) <= 0) return;
      sound.playButton();
      prelevelSelectedBooster = prelevelSelectedBooster === k ? null : k;
      document.querySelectorAll('.pre-booster-slot').forEach((s) => {
        s.classList.toggle('selected', s.dataset.prebooster === prelevelSelectedBooster);
      });
    });
  });
  document.getElementById('btn-prelevel-play').addEventListener('click', () => {
    startLevel(prelevelTargetId, prelevelSelectedBooster);
  });

  document.getElementById('btn-lang-quick').addEventListener('click', () => openSettingsModal(false));
  document.getElementById('btn-open-daily').addEventListener('click', openDailyGiftModal);
  document.getElementById('btn-open-missions').addEventListener('click', openMissionsModal);
  document.getElementById('btn-open-profile').addEventListener('click', openProfileModal);
  document.getElementById('btn-lobby-settings').addEventListener('click', () => openSettingsModal(false));
  document.getElementById('btn-coins-quick').addEventListener('click', () => {
    sound.playButton();
    shopSubTab = 'boosters';
    openTab('shop');
  });
  if (diamondsPillBtn) {
    diamondsPillBtn.addEventListener('click', () => {
      sound.playButton();
      shopSubTab = 'boosters';
      openTab('shop');
    });
  }

  function openTab(tabName) {
    closeAllPanels();
    if (tabName === 'home') return;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    if (tabName === 'shop') renderShop();
    if (tabName === 'leaderboard') renderLeaderboard();
    if (tabName === 'levels') {
      mapPageStart = Math.floor((store.state.currentLevel - 1) / 10) * 10 + 1;
      renderScenicMap();
    }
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

  document.querySelectorAll('.era-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      sound.playButton();
      mapPageStart = Number(pill.dataset.start) || 1;
      renderScenicMap();
    });
  });

  document.getElementById('btn-map-prev').addEventListener('click', () => {
    if (mapPageStart > 1) {
      sound.playButton();
      mapPageStart = Math.max(1, mapPageStart - 10);
      renderScenicMap();
    }
  });

  document.getElementById('btn-map-next').addEventListener('click', () => {
    if (mapPageStart + 10 <= MAX_LEVEL) {
      sound.playButton();
      mapPageStart = Math.min(MAX_LEVEL - 9, mapPageStart + 10);
      renderScenicMap();
    }
  });

  const jumpPopover = document.getElementById('map-jump-popover');
  const jumpToggleBtn = document.getElementById('btn-toggle-jump');
  const jumpInput = document.getElementById('jump-level-input');

  if (jumpToggleBtn && jumpPopover) {
    jumpToggleBtn.addEventListener('click', () => {
      sound.playButton();
      const willOpen = jumpPopover.classList.contains('hidden');
      jumpPopover.classList.toggle('hidden', !willOpen);
      jumpToggleBtn.classList.toggle('open', willOpen);
      if (willOpen && jumpInput) setTimeout(() => jumpInput.focus(), 60);
    });
  }

  document.getElementById('btn-jump-go').addEventListener('click', () => {
    const val = parseInt(jumpInput.value, 10);
    if (!isNaN(val) && val >= 1 && val <= MAX_LEVEL) {
      if (jumpPopover) jumpPopover.classList.add('hidden');
      if (jumpToggleBtn) jumpToggleBtn.classList.remove('open');
      openPreLevelModal(val);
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
    spawnFlyingCoins(appFrame.clientWidth * 0.5, appFrame.clientHeight * 0.52, 10);
    spawnFlyingCoins(appFrame.clientWidth * 0.55, appFrame.clientHeight * 0.52, 6, './assets/icons/icon_diamond.png');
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

  document.querySelectorAll('.tactical-chip').forEach((btn) => {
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

  document.getElementById('btn-win-next').addEventListener('click', () => {
    const nextLv = Math.min(MAX_LEVEL, activeLevelId + 1);
    const unlock = getCycleUnlock(nextLv);
    if (unlock.isDebut) {
      modalWin.classList.add('hidden');
      stopFireworks();
      openPreLevelModal(nextLv);
    } else {
      startLevel(nextLv);
    }
  });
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

  // Expose debug helper on window for visual verification screenshots only (zero side effects)
  window.__egyDebug = {
    startLevel,
    openTab,
    openBoatRaceModal,
    openTowerTrapModal,
    openStreakWheelModal,
    openMissionsModal,
    openPreLevelModal,
    openWinModal,
    renderScenicMap,
    store,
  };
}

function boot() {
  sound.configure(store.state.settings);
  bindUIEvents();
  applyLanguage();

  let progress = 25;
  loadingBarFill.style.width = '25%';
  const timer = setInterval(() => {
    progress += 25 + Math.random() * 14;
    if (progress >= 100) {
      progress = 100;
      loadingBarFill.style.width = '100%';
      clearInterval(timer);
      setTimeout(() => {
        showScreen('lobby');
        if (!store.state.welcomeClaimed) {
          modalWelcome.classList.remove('hidden');
        }
      }, 180);
    } else {
      loadingBarFill.style.width = `${progress}%`;
    }
  }, 110);
}

boot();

import { store, DAILY_MILESTONES, EGYPT_TEAMS } from './state/Store.js';
import { sound } from './audio/SoundEngine.js';
import { GameEngine } from './game/GameEngine.js';
import { CANNON_SKINS, HERO_CATALOG } from './game/AssetFactory.js';
import { getLevelConfig, getChapterInfo, getCycleUnlock, MAX_LEVEL } from './game/Levels.js';
import { getArcadeLevel } from './arcade/ArcadeLevels.js';
import { getArcadeStrings } from './arcade/ArcadePhysics.js';
import { LANGUAGES, createTranslator } from './i18n/Translations.js';
import { BALL_CATALOG, LION_OUTFIT_CATALOG, SEASON_TRACK_SCHEMA, LIVE_EVENTS_CONFIG, getBallSpec, getLionOutfitSpec } from './state/SeasonSystem.js';
import { CityEngine } from './city/CityEngine.js';
import {
  BUILD_CATALOG_ORDER,
  CITY_LAND_ZONES,
  CITY_VISUAL_STYLES,
  getBuildingSpec,
  getBuildingUpgradeCost,
  getBuildingYieldRate,
} from './city/CitySchema.js';
import { SocialService } from './services/SocialService.js';
import { MonetizationService } from './services/MonetizationService.js';
import { GoldenWheelController } from './ui/GoldenWheelRenderer.js';
import { CANNON_RARITY_META, evaluateCannonReadiness, getCannonTrackDelta } from './state/EconomyBalance.js';

const socialService = new SocialService(store);
const monetizationService = new MonetizationService();
let goldenWheelCtrl = null;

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
  city: document.getElementById('screen-city'),
};

const appFrame = document.getElementById('app-frame');
const flyingCoinsLayer = document.getElementById('flying-coins-layer');
const rewardToast = document.getElementById('reward-toast');

const loadingBarFill = document.getElementById('loading-bar-fill');
const lobbyCoins = document.getElementById('lobby-coins');
const shopCoinsVal = document.getElementById('shop-coins-val');
const lobbyLivesNum = document.getElementById('lobby-lives-num');
const lobbyLivesBadge = document.getElementById('lobby-lives-badge');
const lobbyDiamonds = document.getElementById('lobby-diamonds');
const coinsPillBtn = document.getElementById('btn-coins-quick');
const livesPillBtn = document.getElementById('btn-lives-quick');
const diamondsPillBtn = document.getElementById('btn-diamonds-quick');
const lobbyHeroAvatar = document.getElementById('lobby-hero-avatar');
const profileHeroImg = document.getElementById('profile-hero-img');
const lobbyCannonMini = document.getElementById('lobby-cannon-mini');
const lobbyCannonLvTag = document.getElementById('lobby-cannon-lv-tag');
const lobbyStreakMultTag = document.getElementById('lobby-streak-mult-tag');
const hudStreakNum = document.getElementById('hud-streak-num');
const langQuickCode = document.getElementById('lang-quick-code');
const playMainBtn = document.getElementById('btn-play-current');
const lobbyPlayLabel = document.getElementById('lobby-play-label');
const lobbyPlaySub = document.getElementById('lobby-play-sub');
const lobbySuperHard = document.getElementById('lobby-super-hard');
const dotMissions = document.getElementById('dot-missions');
const dotDaily = document.getElementById('dot-daily');
const dotMapChests = document.getElementById('dot-map-chests');
const dotTeamHelps = document.getElementById('dot-team-helps');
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
const boosterActiveBanner = document.getElementById('booster-active-banner');

// Panels & Modals (5-Tab Royal Smash Architecture)
const panels = {
  shop: document.getElementById('panel-shop'),
  leaderboard: document.getElementById('panel-leaderboard'),
  team: document.getElementById('panel-team'),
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
const modalCharUpgrade = document.getElementById('modal-char-upgrade');
const modalCannonUpgrade = document.getElementById('modal-cannon-upgrade');
const modalBalls = document.getElementById('modal-balls');
const modalSeasonPass = document.getElementById('modal-season-pass');
const modalCityBuilding = document.getElementById('modal-city-building');
const cityWebglContainer = document.getElementById('city-webgl-container');

let engine = null;
let cityEngine = null;
let cityPlayerRestored = false;
let activeCityBuildingId = null;
let activeCityNearest = null;
let activeScreen = 'loading';
let activeLevelId = 1;
let prelevelTargetId = 1;
let prelevelSelectedBooster = null;
let leaderboardMode = 'players'; // 'players' | 'teams'
let leaderboardScope = 'GLOBAL'; // 'GLOBAL' | 'LOCAL'
let shopSubTab = 'bundles'; // 'bundles' | 'cannons'
let collectionView = 'cards'; // 'cards' | 'map'
let mapPageStart = 1;
let lastHud = null;
let settingsInGame = false;
let fireworksRaf = null;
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

  const chatInput = document.getElementById('team-chat-input');
  if (chatInput) chatInput.placeholder = t('teamMsgPlaceholder');

  renderLanguageGrid();
  refreshLobbyUI();
  refreshSettingsButtons();

  if (panels.shop && !panels.shop.classList.contains('hidden')) renderShop();
  if (panels.leaderboard && !panels.leaderboard.classList.contains('hidden')) renderLeaderboard();
  if (panels.team && !panels.team.classList.contains('hidden')) renderTeamPanel();
  if (panels.levels && !panels.levels.classList.contains('hidden')) renderScenicMap();
  if (!modalMissions.classList.contains('hidden')) renderMissions();
  if (!modalBoatRace.classList.contains('hidden')) renderBoatRace();
  if (!modalTowerTrap.classList.contains('hidden')) renderTowerTrap();
  if (!modalStreakWheel.classList.contains('hidden')) renderStreakWheel();
  if (!modalPrelevel.classList.contains('hidden')) openPreLevelModal(prelevelTargetId, true);
  if (!modalSettings.classList.contains('hidden')) {
    document.getElementById('settings-title').textContent = settingsInGame ? t('pausedTitle') : t('settingsTitle');
  }
  if (modalCharUpgrade && !modalCharUpgrade.classList.contains('hidden')) renderCharUpgradeModal();
  if (modalCannonUpgrade && !modalCannonUpgrade.classList.contains('hidden')) renderCannonUpgradeModal();
  if (modalBalls && !modalBalls.classList.contains('hidden')) renderBallsModal();
  if (modalSeasonPass && !modalSeasonPass.classList.contains('hidden')) renderSeasonPassModal();
  if (modalCityBuilding && !modalCityBuilding.classList.contains('hidden') && activeCityBuildingId) {
    renderCityBuildingModal(activeCityBuildingId);
  }
  refreshCityHud();
  renderCityBuildCatalog();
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
    if (el) el.classList.toggle('active', key === name);
  });
  // Strict mutual rAF exclusion: never run Smash Arena & Kingdom City WebGL loops simultaneously!
  if (name !== 'game' && engine) {
    engine.stop();
  }
  if (name !== 'city' && cityEngine) {
    cityEngine.stop();
  }
  if (name === 'lobby') {
    stopFireworks();
    splitAirPrompt.classList.add('hidden');
    refreshLobbyUI();
  } else if (name === 'city') {
    stopFireworks();
    splitAirPrompt.classList.add('hidden');
    const ce = ensureCityEngine();
    ce.syncCityState(store.getCityState(), store.state.equippedLionCosmetic);
    if (!cityPlayerRestored) {
      cityPlayerRestored = true;
      ce.restorePlayerPosition(store.getCityState().playerPos);
    }
    refreshCityHud();
    renderCityBuildCatalog();
    ce.start();
  }
}

function closeAllPanels() {
  Object.values(panels).forEach((p) => p.classList.add('hidden'));
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === 'home');
  });
}

function syncEngineLoadout() {
  const loadout = store.getActiveLoadout();
  if (engine) {
    engine.setLoadout(loadout);
  }
  if (cityEngine) {
    cityEngine.setCosmetic(store.state.equippedLionCosmetic || 'pharaoh_default');
    cityEngine.setSpeedBonus(loadout.citySpeedBonus || 0);
  }
  refreshCityHud();
}

function applySynchronizedScreenShake(dxPx, dyPx) {
  const isRest = Math.abs(dxPx) < 0.05 && Math.abs(dyPx) < 0.05;
  const tf = isRest ? '' : `translate3d(${dxPx.toFixed(2)}px, ${dyPx.toFixed(2)}px, 0) scale(1.018)`;
  if (gameBgImg) gameBgImg.style.transform = tf;
  if (webglContainer) webglContainer.style.transform = tf;
}

function ensureEngine() {
  if (engine) {
    syncEngineLoadout();
    return engine;
  }
  const cancelStripEl = document.getElementById('aim-cancel-strip');
  engine = new GameEngine(webglContainer, {
    onHudUpdate: (hud) => updateGameHud(hud),
    onScreenShake: (dx, dy) => applySynchronizedScreenShake(dx, dy),
    onAimStateChange: ({ aiming, inCancelZone }) => {
      if (cancelStripEl) {
        cancelStripEl.classList.toggle('hidden', !aiming);
        cancelStripEl.classList.toggle('armed', Boolean(aiming && inCancelZone));
      }
    },
    onConsumeBooster: (type) => {
      const ok = store.consumeBooster(type);
      refreshBoosterBadges();
      return ok;
    },
    onBlastTriggered: () => store.incrementMission('tnt', 1),
    onSplitPrompt: (show) => {
      splitAirPrompt.classList.toggle('hidden', !show);
    },
    onGiftBoxSmashed: (screenPos) => {
      // Visual celebration only; actual bonus coins are settled once via skillBonusCoins in idempotent recordLevelWin!
      spawnFlyingCoins(screenPos.x, screenPos.y, 9);
    },
    onEnvironmentChange: (env, cfg) => {
      if (gameBgImg) {
        gameBgImg.src = (cfg && cfg.bg) || env.bg;
        gameBgImg.style.filter = env.bgFilter || '';
      }
    },
    onComboBurst: (count, screenPos) => {
      if (!screenPos || count < 2) return;
      const badge = document.createElement('div');
      badge.className = 'egy-combo-pop';
      badge.textContent = `×${count}`;
      badge.style.left = `${Math.max(40, Math.min(window.innerWidth - 40, screenPos.x))}px`;
      badge.style.top = `${Math.max(90, Math.min(window.innerHeight - 160, screenPos.y))}px`;
      document.body.appendChild(badge);
      setTimeout(() => badge.remove(), 760);
    },
    onLevelWin: (res) => {
      if (cancelStripEl) cancelStripEl.classList.add('hidden');
      applySynchronizedScreenShake(0, 0);
      const reward = store.recordLevelWin({
        runId: res.runId,
        levelNum: res.levelId,
        piecesSmashed: res.piecesSmashed,
        ballsLeft: res.ballsLeft,
        shotsUsed: res.shotsUsed,
        mandatoryCleared: res.mandatoryCleared,
        mandatoryTotal: res.mandatoryTotal,
        isSuperHard: res.isSuperHard,
        stars: res.stars,
        skillBonusCoins: res.skillBonusCoins,
      });
      openWinModal(reward);
    },
    onLevelFail: (res) => {
      if (cancelStripEl) cancelStripEl.classList.add('hidden');
      applySynchronizedScreenShake(0, 0);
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
  const useOldArena =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('oldarena') === '1';
  const cfg = getLevelConfig(levelNum);
  const arcCfg = useOldArena ? null : getArcadeLevel(levelNum);
  const unlock = cfg.unlock || getCycleUnlock(levelNum);
  const loadout = store.getActiveLoadout();

  if (!silent) {
    if (unlock.isDebut) sound.playUnlockFanfare();
    else sound.playButton();
  }
  prelevelTargetId = levelNum;
  if (!silent) prelevelSelectedBooster = null;

  document.getElementById('prelevel-title').textContent = `${t('levelLabel')} ${levelNum.toLocaleString()}`;

  const effectiveSuperHard = arcCfg ? arcCfg.difficulty === 'super_hard' : Boolean(cfg.superHard);
  const effectiveDiff = effectiveSuperHard ? 'superHard' : (arcCfg ? arcCfg.difficulty : cfg.difficulty);
  const preCard = document.getElementById('prelevel-card');
  const multBadge = document.getElementById('prelevel-reward-mult');
  if (preCard) {
    preCard.classList.toggle('theme-superhard', effectiveSuperHard);
    preCard.classList.toggle('theme-hard', !effectiveSuperHard && effectiveDiff === 'hard');
  }
  if (multBadge) {
    const isBoss = effectiveSuperHard;
    const isHard = effectiveDiff === 'hard';
    multBadge.classList.toggle('hidden', !isBoss && !isHard);
    multBadge.textContent = isBoss ? 'x5' : 'x3';
  }

  const diffBadge = document.getElementById('prelevel-diff-badge');
  diffBadge.textContent = t(getDiffLabelKey({ difficulty: effectiveDiff, superHard: effectiveSuperHard }));
  diffBadge.className = `prelevel-diff-badge ${effectiveSuperHard ? 'superHard' : effectiveDiff || 'normal'}`;

  const arcStr = getArcadeStrings(store.state.lang || 'ar');
  document.getElementById('prelevel-world-line').textContent = arcCfg && arcStr.envs[arcCfg.env]
    ? arcStr.envs[arcCfg.env]
    : t(cfg.worldKey);
  document.getElementById('prelevel-balls-val').textContent = String(
    (arcCfg ? arcCfg.balls : cfg.balls) + (loadout.bonusBalls || 0)
  );

  let mandatoryCount = arcCfg
    ? arcCfg.pieces.filter((p) => !p.isStatic).length
    : (cfg.pieces ? cfg.pieces.length : 4);
  if (!arcCfg) {
    if (cfg.mode === 'objectives' && Array.isArray(cfg.pieces)) {
      mandatoryCount = cfg.pieces.filter(
        (p) => p.isMandatory === true || (p.isMandatory === undefined && (p.kind === 'goldTarget' || p.kind === 'goldBlock' || p.kind === 'scarabTarget'))
      ).length;
    } else if (cfg.mode === 'hunt' && Array.isArray(cfg.pieces)) {
      mandatoryCount = cfg.pieces.filter((p) => p.kind === 'scarabTarget').length;
    } else if (cfg.mode === 'protect' && Array.isArray(cfg.pieces)) {
      mandatoryCount = cfg.pieces.filter((p) => p.kind !== 'sacredCat').length;
    } else if (cfg.mode === 'boss' && cfg.boss && Array.isArray(cfg.boss.weakpoints)) {
      mandatoryCount = cfg.boss.weakpoints.length;
    }
  }
  document.getElementById('prelevel-pieces-val').textContent = String(mandatoryCount);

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

  syncGlobalHeartsUI();
  const prePlayBtn = document.getElementById('btn-prelevel-play');
  if (prePlayBtn) {
    const canPlay = store.canPlayWithHearts();
    prePlayBtn.dataset.action = canPlay ? 'play' : 'refill-hearts';
    prePlayBtn.textContent = canPlay ? t('playBtn') : arcStr.refillHearts;
  }

  modalPrelevel.classList.remove('hidden');
}

let openShopFromArcade = null;

function startLevel(rawLevelNum, startBooster = null) {
  const levelNum = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  const useOldArena =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('oldarena') === '1';
  if (!useOldArena && !store.canPlayWithHearts()) {
    const arcStr = getArcadeStrings(store.state.lang || 'ar');
    showRewardToast(arcStr.noHeartsSub);
    openPreLevelModal(levelNum, true);
    return;
  }
  sound.unlock();
  sound.playButton();
  closeAllPanels();
  [
    modalWelcome,
    modalPrelevel,
    modalWin,
    modalLose,
    modalSettings,
    modalBoatRace,
    modalTowerTrap,
    modalStreakWheel,
    modalCharUpgrade,
    modalCannonUpgrade,
    modalBalls,
    modalSeasonPass,
  ].forEach((m) => m && m.classList.add('hidden'));
  splitAirPrompt.classList.add('hidden');
  const cancelStripEl = document.getElementById('aim-cancel-strip');
  if (cancelStripEl) cancelStripEl.classList.add('hidden');
  applySynchronizedScreenShake(0, 0);
  stopFireworks();

  activeLevelId = levelNum;
  prelevelSelectedBooster = null;

  if (!useOldArena) {
    if (engine) engine.stop();
    if (cityEngine) cityEngine.stop();
    import('./arcade/ArcadeApp.js').then((mod) => {
      mod.openArcadeLevel(levelNum, {
        startBooster,
        showUnlock: true,
        showCharCard: false,
        onExitToLobby: () => {
          sound.configure(store.state.settings);
          applyLanguage();
          showScreen('lobby');
        },
        onOpenShop: () => {
          sound.configure(store.state.settings);
          applyLanguage();
          showScreen('lobby');
          if (openShopFromArcade) openShopFromArcade('bundles');
        },
        onOpenCity: () => {
          sound.configure(store.state.settings);
          applyLanguage();
          showScreen('city');
        },
        onSettingsChanged: () => {
          sound.configure(store.state.settings);
          applyLanguage();
        },
      });
    });
    return;
  }

  const cfg = getLevelConfig(levelNum);
  gameBgImg.src = cfg.bg;
  if (movingStagePill) {
    movingStagePill.classList.toggle('hidden', !cfg.hasMovingStage);
  }

  showScreen('game');
  showLevelLoadingSplash(levelNum);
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

const EGY_SPLASH_ROSTER = [
  {
    nameAr: 'الأسد الذهبي',
    nameEn: 'PHARAOH LEO',
    quoteAr: 'الأهرامات خط أحمر... أي حاجة تانية؟ كسّرها!',
    quoteEn: 'Pyramids are off limits. Everything else? Smash!',
    img: './assets/egy_loading_mascot.jpg',
    bg: 'linear-gradient(180deg, #ffb824 0%, #f06d0c 100%)',
  },
  {
    nameAr: 'شبل النيل',
    nameEn: 'PRINCE CUB',
    quoteAr: 'الحظ حلو... بس التصويب الصح أحلى!',
    quoteEn: 'Luck is nice. Gravity is way funnier.',
    img: './assets/icons/hero_young_pharaoh.png',
    bg: 'linear-gradient(180deg, #2cb8ff 0%, #1465e0 100%)',
  },
  {
    nameAr: 'حارس الكرنك',
    nameEn: 'KARNAK GUARD',
    quoteAr: 'الأعمدة الرخامية ما بتتكسرش... اسقطها من فوق الطاولة!',
    quoteEn: 'Marble pillars do not shatter — push them off!',
    img: './assets/egy_avatar.jpg',
    bg: 'linear-gradient(180deg, #a83dff 0%, #5c12b8 100%)',
  },
  {
    nameAr: 'فارس الواحة',
    nameEn: 'OASIS CHAMPION',
    quoteAr: 'طلقة في الـ TNT تختصر نص الدور!',
    quoteEn: 'One clean TNT hit solves half the castle!',
    img: './assets/egy_lobby_hero.jpg',
    bg: 'linear-gradient(180deg, #22d66e 0%, #098f46 100%)',
  },
];

let levelSplashTimer = null;
function showLevelLoadingSplash(levelNum) {
  const el = document.getElementById('level-loading-overlay');
  if (!el || window.__skipLevelSplash) return;
  const pick = EGY_SPLASH_ROSTER[Math.abs(levelNum) % EGY_SPLASH_ROSTER.length];
  const isAr = (store.state.lang || 'ar') === 'ar';
  const nameEl = document.getElementById('ls-char-name');
  const imgEl = document.getElementById('ls-char-img');
  const quoteEl = document.getElementById('ls-char-quote');
  const bgEl = el.querySelector('.egy-ls-bg');
  if (nameEl) nameEl.textContent = isAr ? pick.nameAr : pick.nameEn;
  if (imgEl) imgEl.src = pick.img;
  if (quoteEl) quoteEl.textContent = isAr ? pick.quoteAr : pick.quoteEn;
  if (bgEl) bgEl.style.background = pick.bg;
  el.classList.remove('hidden', 'fade-out');
  if (levelSplashTimer) clearTimeout(levelSplashTimer);
  levelSplashTimer = setTimeout(() => {
    el.classList.add('fade-out');
    setTimeout(() => el.classList.add('hidden'), 220);
  }, 680);
}

// ==================== READABLE GAMEPLAY HUD & ADJUSTABLE POWER SYNC (CACHED ZERO-REFLOW DOM) ====================
let hudCache = null;
function getHudCache() {
  if (hudCache) return hudCache;
  hudCache = {
    pctEl: document.getElementById('power-pct-val'),
    fillEl: document.getElementById('power-fill-bar'),
    sliderEl: document.getElementById('launch-power-slider'),
    tagEl: document.getElementById('power-mode-tag'),
    stars: [
      document.getElementById('hud-star-1'),
      document.getElementById('hud-star-2'),
      document.getElementById('hud-star-3'),
    ],
    objCountEl: document.getElementById('hud-objectives-count'),
    objBreakdownEl: document.getElementById('hud-obj-breakdown'),
    objCntCrystalEl: document.getElementById('obj-cnt-crystal'),
    objCntPotionEl: document.getElementById('obj-cnt-potion'),
    objCntGlassEl: document.getElementById('obj-cnt-glass'),
    activeBallIcoEl: document.getElementById('hud-active-ball-ico'),
    hudCannonIcoEl: document.getElementById('hud-cannon-ico'),
    statePillEl: document.getElementById('hud-state-pill'),
    tqty: {
      split: document.getElementById('tqty-split'),
      heavy: document.getElementById('tqty-heavy'),
    },
    tacticalChips: Array.from(document.querySelectorAll('.tactical-chip')),
    boosterBtns: Array.from(document.querySelectorAll('.booster-btn')),
    boosterCounts: {
      star: document.getElementById('count-star'),
      infinity: document.getElementById('count-infinity'),
      mega: document.getElementById('count-mega'),
      rocket: document.getElementById('count-rocket'),
    },
  };
  return hudCache;
}

function updatePowerHudUI(powerRatio) {
  const hc = getHudCache();
  const pct = Math.round((powerRatio || 0.78) * 100);

  if (hc.pctEl) hc.pctEl.textContent = `${pct}%`;
  const togglePctEl = document.getElementById('power-toggle-pct');
  if (togglePctEl) togglePctEl.textContent = `${pct}%`;
  if (hc.sliderEl && Number(hc.sliderEl.value) !== pct) hc.sliderEl.value = String(pct);
  if (hc.fillEl) {
    const norm = Math.max(0, Math.min(100, ((pct - 35) / 65) * 100));
    hc.fillEl.style.height = `${Math.max(8, Math.round(norm))}%`;
  }
  if (hc.tagEl) {
    hc.tagEl.classList.remove('mode-mid', 'mode-max');
    if (pct < 60) {
      hc.tagEl.textContent = t('powerLobTag');
    } else if (pct >= 86) {
      hc.tagEl.textContent = t('powerMaxTag');
      hc.tagEl.classList.add('mode-max');
    } else {
      hc.tagEl.textContent = t('powerMidTag');
      hc.tagEl.classList.add('mode-mid');
    }
  }
}

let ballsPopTimer = null;
function updateGameHud(hud) {
  lastHud = hud;
  const hc = getHudCache();

  const isRapid = (hud.rapidFireLeft || 0) > 0;
  const displayBalls = isRapid ? '∞' : String(hud.balls);
  if (gameBallsNum.textContent !== displayBalls) {
    gameBallsNum.textContent = displayBalls;
    ballsCounterCard.classList.add('pop');
    clearTimeout(ballsPopTimer);
    ballsPopTimer = setTimeout(() => ballsCounterCard.classList.remove('pop'), 220);
  }
  ballsCounterCard.classList.toggle('rapid-active', isRapid);
  ballsCounterCard.classList.toggle('low', !isRapid && hud.balls <= 2 && hud.balls > 0);

  gameLevelBadge.textContent = `${t('levelLabel')} ${(hud.levelId ?? 1).toLocaleString()}`;
  gameLeftBadge.textContent = `${hud.remaining} ${t('leftLbl')}`;
  gameWorldSub.textContent = t(hud.worldKey);

  // Live 3-Star Progress Meter
  const projStars = hud.projectedStars || 3;
  for (let s = 0; s < 3; s++) {
    const starEl = hc.stars[s];
    if (starEl) starEl.classList.toggle('lit', s + 1 <= projStars);
  }

  // Mandatory Objectives Counter & Progress Bar
  const cleared = hud.mandatoryCleared !== undefined ? hud.mandatoryCleared : Math.max(0, hud.total - hud.remaining);
  if (hc.objCountEl) {
    hc.objCountEl.textContent = `${cleared} / ${hud.total}`;
  }
  const pct = hud.total > 0 ? (cleared / hud.total) * 100 : 0;
  gameProgressFill.style.width = `${Math.min(100, Math.round(pct))}%`;

  // Category Objectives Breakdown Card (Purple Crystals, Potion Bottles, Blue Glass)
  if (hc.objBreakdownEl) {
    const bd = hud.objectivesByCategory || { crystal: 0, potion: 0, glass: 0, gold: 0 };
    const showBd = hud.levelId === 86 || bd.crystal + bd.potion + bd.glass > 0;
    hc.objBreakdownEl.classList.toggle('is-empty-hide', !showBd);
    if (hc.objCntCrystalEl) hc.objCntCrystalEl.textContent = String(bd.crystal || 0);
    if (hc.objCntPotionEl) hc.objCntPotionEl.textContent = String(bd.potion || 0);
    if (hc.objCntGlassEl) hc.objCntGlassEl.textContent = String(bd.glass || 0);
  }

  // Active Ball & Cannon Icons on Bottom Utility Bar
  if (hc.activeBallIcoEl) {
    const ballSpec = getBallSpec(hud.equippedBallId || store.state.equippedBall || 'royal_blue');
    if (hc.activeBallIcoEl.getAttribute('src') !== ballSpec.icon) hc.activeBallIcoEl.src = ballSpec.icon;
  }
  if (hc.hudCannonIcoEl) {
    const cSpec = CANNON_SKINS.find((c) => c.id === store.state.equippedCannon) || CANNON_SKINS[0];
    if (hc.hudCannonIcoEl.getAttribute('src') !== cSpec.icon) hc.hudCannonIcoEl.src = cSpec.icon;
  }

  // Deterministic Level-State Pill (READY | AIMING | FIRING | PROJECTILE_IN_FLIGHT | SETTLING | OBJECTIVES_EVALUATION)
  if (hc.statePillEl) {
    hc.statePillEl.classList.remove('state-ready', 'state-flight', 'state-settling');
    if (hud.state === 'SETTLING' || hud.state === 'OBJECTIVES_EVALUATION' || hud.state === 'EVALUATING') {
      hc.statePillEl.classList.add('state-settling');
      hc.statePillEl.textContent = t('stateSettlingLbl');
    } else if (hud.state === 'FIRING' || hud.state === 'PROJECTILE_IN_FLIGHT' || hud.state === 'IN_FLIGHT') {
      hc.statePillEl.classList.add('state-flight');
      hc.statePillEl.textContent = t('stateFlightLbl');
    } else {
      hc.statePillEl.classList.add('state-ready');
      hc.statePillEl.textContent = t('stateReadyLbl');
    }
  }

  // Sync Launch Power Gauge
  if (hud.launchPower !== undefined) {
    updatePowerHudUI(hud.launchPower);
  }

  const counts = hud.tacticalCounts || { split: 0, heavy: 0 };
  ['split', 'heavy'].forEach((orb) => {
    const qtyEl = hc.tqty[orb];
    const val = counts[orb] || 0;
    if (qtyEl) qtyEl.textContent = String(val);
  });

  for (let i = 0; i < hc.tacticalChips.length; i++) {
    const btn = hc.tacticalChips[i];
    const orb = btn.dataset.orb;
    if (orb === 'split' || orb === 'heavy') {
      btn.classList.toggle('empty', (counts[orb] || 0) <= 0);
    }
    const isSel = !hud.activeBooster && !isRapid && orb === hud.selectedOrb;
    btn.classList.toggle('active', isSel);
  }

  for (let i = 0; i < hc.boosterBtns.length; i++) {
    const btn = hc.boosterBtns[i];
    btn.classList.toggle('active', btn.dataset.booster === hud.activeBooster || (isRapid && btn.dataset.booster === 'infinity'));
  }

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
  const hc = getHudCache();
  const b = store.state.boosters;
  ['star', 'infinity', 'mega', 'rocket'].forEach((k) => {
    const el = hc.boosterCounts[k];
    if (el) el.textContent = String(b[k] || 0);
  });
  for (let i = 0; i < hc.boosterBtns.length; i++) {
    const btn = hc.boosterBtns[i];
    const k = btn.dataset.booster;
    if (k) btn.classList.toggle('empty', (b[k] || 0) <= 0);
  }
}

// ==================== LOBBY REFRESH ====================
function hasAnyClaimableMapChest() {
  return store.state.completedLevels.some(
    (lv) => lv % 5 === 0 && !store.state.claimedMapChests.includes(lv)
  );
}

function syncGlobalHeartsUI() {
  const hs = store.getHeartStatus();
  const displayTxt = hs.isInfinite ? '∞' : `${hs.current}/${hs.max}`;
  if (lobbyLivesNum) lobbyLivesNum.textContent = displayTxt;
  if (lobbyLivesBadge) lobbyLivesBadge.textContent = String(hs.current);

  const timerEl = document.getElementById('lobby-lives-timer');
  if (timerEl) {
    if (hs.formattedTimer) {
      timerEl.textContent = hs.formattedTimer;
      timerEl.classList.remove('hidden');
    } else {
      timerEl.classList.add('hidden');
    }
  }
  const shopHeartsEl = document.getElementById('shop-hearts-val');
  if (shopHeartsEl) shopHeartsEl.textContent = hs.isInfinite ? `∞ ${hs.formattedTimer}` : displayTxt;
  const preHeartsEl = document.getElementById('prelevel-hearts-val');
  if (preHeartsEl) preHeartsEl.textContent = displayTxt;
  const cityEnergyEl = document.getElementById('city-energy-val');
  if (cityEnergyEl) cityEnergyEl.textContent = displayTxt;
}

function refreshLobbyUI() {
  const s = store.state;
  const loadout = store.getActiveLoadout();
  const heroSpec = HERO_CATALOG.find((h) => h.id === s.equippedHero) || HERO_CATALOG[0];
  const cannonSpec = CANNON_SKINS.find((c) => c.id === s.equippedCannon) || CANNON_SKINS[0];

  const formattedCoins = s.coins.toLocaleString();
  const formattedGems = s.diamonds.toLocaleString();
  lobbyCoins.textContent = formattedCoins;
  if (shopCoinsVal) shopCoinsVal.textContent = formattedCoins;
  const shopGemsEl = document.getElementById('shop-gems-val');
  if (shopGemsEl) shopGemsEl.textContent = formattedGems;
  if (lobbyDiamonds) lobbyDiamonds.textContent = formattedGems;
  if (hudStreakNum) hudStreakNum.textContent = String(s.streak);

  syncGlobalHeartsUI();

  // Sync Collection hub quick counts
  const colOutfits = document.getElementById('col-outfits-count');
  const colCannons = document.getElementById('col-cannons-count');
  const colBalls = document.getElementById('col-balls-count');
  if (colOutfits) colOutfits.textContent = `${(s.ownedLionCosmetics || ['pharaoh_default']).length}/${LION_OUTFIT_CATALOG.length}`;
  if (colCannons) colCannons.textContent = `${(s.ownedCannons || ['giza']).length}/${CANNON_SKINS.length}`;
  if (colBalls) colBalls.textContent = `${(s.ownedBalls || ['royal_blue']).length}/${BALL_CATALOG.length}`;

  if (lobbyHeroAvatar) lobbyHeroAvatar.src = heroSpec.icon;
  if (profileHeroImg) profileHeroImg.src = heroSpec.icon;
  if (lobbyCannonMini) lobbyCannonMini.src = cannonSpec.icon;
  if (lobbyCannonLvTag) lobbyCannonLvTag.textContent = `${t('cannonLvlTag')} ${loadout.cannonLevel}`;
  if (lobbyStreakMultTag) lobbyStreakMultTag.textContent = `x${store.getStreakMultiplier()}`;

  const cfg = getLevelConfig(s.currentLevel);
  lobbyPlayLabel.textContent = `${t('levelLabel')} ${s.currentLevel.toLocaleString()}`;
  if (lobbyPlaySub) lobbyPlaySub.textContent = `${t(cfg.worldKey)} • ${t(getDiffLabelKey(cfg))}`;
  if (playMainBtn) {
    playMainBtn.classList.toggle('is-hard', !cfg.superHard && cfg.difficulty === 'hard');
    playMainBtn.classList.toggle('is-superhard', Boolean(cfg.superHard));
  }
  lobbySuperHard.classList.toggle('hidden', !cfg.superHard);

  dotMissions.classList.toggle('hidden', !store.hasUnclaimedMissions());
  dotDaily.classList.toggle('hidden', !store.canClaimDailyGift());
  if (dotMapChests) dotMapChests.classList.toggle('hidden', !hasAnyClaimableMapChest());
  if (dotTeamHelps) {
    const pendingHelps = store.getPendingTeamHelpsCount();
    dotTeamHelps.textContent = String(pendingHelps);
    dotTeamHelps.classList.toggle('hidden', pendingHelps <= 0);
  }
  if (dotBoatRace) dotBoatRace.classList.toggle('hidden', !(s.boatRace && s.boatRace.playerWins >= s.boatRace.targetWins));
  if (dotTowerTrap) dotTowerTrap.classList.toggle('hidden', !(s.towerTrap && s.towerTrap.step >= s.towerTrap.maxSteps));

  refreshSettingsButtons();
  refreshCityHud();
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

// ==================== ROYAL SMASH SHOP: TWO-TONE VAULT BUNDLES & 5 EVOLVING 3D CANNONS (IMG_5964 & IMG_5965) ====================
function buildVaultArtSVG(kind) {
  if (kind === 'coins') {
    return `<svg viewBox="0 0 90 74">
      <ellipse cx="45" cy="58" rx="38" ry="11" fill="#c46a00" opacity="0.32"/>
      <circle cx="24" cy="48" r="12" fill="#e88d00" stroke="#fff3a1" stroke-width="1.5"/>
      <circle cx="65" cy="49" r="12" fill="#e88d00" stroke="#fff3a1" stroke-width="1.5"/>
      <circle cx="36" cy="40" r="13" fill="#ffb814" stroke="#fff5ad" stroke-width="1.5"/>
      <circle cx="55" cy="41" r="13" fill="#ffb814" stroke="#fff5ad" stroke-width="1.5"/>
      <circle cx="45" cy="29" r="14" fill="#ffd438" stroke="#fff8c4" stroke-width="1.8"/>
      <circle cx="45" cy="48" r="14" fill="#ffc41f" stroke="#fff6b5" stroke-width="1.8"/>
      <path d="M40 32 L41.5 25 L45 28 L48.5 25 L50 32 Z" fill="#fff6bd"/>
    </svg>`;
  }
  if (kind === 'pouch') {
    return `<svg viewBox="0 0 90 76">
      <ellipse cx="45" cy="63" rx="36" ry="10" fill="#8f4300" opacity="0.28"/>
      <circle cx="22" cy="56" r="10" fill="#ffc41f" stroke="#fff4a3" stroke-width="1.5"/>
      <circle cx="69" cy="56" r="10" fill="#ffc41f" stroke="#fff4a3" stroke-width="1.5"/>
      <path d="M26 28 C18 38 19 59 32 62 H58 C71 59 72 38 64 28 L55 21 H35 Z" fill="#b85618" stroke="#6e2c05" stroke-width="2"/>
      <path d="M33 14 L38 22 H52 L57 14 C50 17 40 17 33 14 Z" fill="#cf6521" stroke="#6e2c05" stroke-width="1.8"/>
      <rect x="33" y="20" width="24" height="5" rx="2.5" fill="#ffd438" stroke="#7a3600" stroke-width="1.4"/>
      <circle cx="45" cy="44" r="9" fill="#ffd438" stroke="#853d00" stroke-width="1.5"/>
    </svg>`;
  }
  if (kind === 'tealVault') {
    return `<svg viewBox="0 0 90 76">
      <circle cx="20" cy="56" r="10" fill="#ffc41f" stroke="#fff4a3" stroke-width="1.4"/>
      <circle cx="71" cy="56" r="10" fill="#ffc41f" stroke="#fff4a3" stroke-width="1.4"/>
      <rect x="23" y="14" width="44" height="44" rx="8" fill="#14b8c4" stroke="#086673" stroke-width="2.2"/>
      <rect x="29" y="20" width="32" height="32" rx="5" fill="#22d3de" stroke="#0b7a8a" stroke-width="1.6"/>
      <circle cx="47" cy="36" r="9" fill="#ffd438" stroke="#803c00" stroke-width="1.8"/>
      <circle cx="47" cy="36" r="3.5" fill="#d97706"/>
      <rect x="59" y="25" width="4" height="8" rx="1.5" fill="#ffd438"/>
      <rect x="59" y="39" width="4" height="8" rx="1.5" fill="#ffd438"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 90 76">
    <circle cx="19" cy="56" r="10.5" fill="#ffc41f" stroke="#fff4a3" stroke-width="1.4"/>
    <circle cx="72" cy="56" r="10.5" fill="#ffc41f" stroke="#fff4a3" stroke-width="1.4"/>
    <rect x="21" y="12" width="48" height="46" rx="8" fill="#2579e8" stroke="#0c3c8a" stroke-width="2.2"/>
    <rect x="27" y="18" width="36" height="34" rx="5" fill="#4799ff" stroke="#1250ad" stroke-width="1.6"/>
    <line x1="45" y1="24" x2="45" y2="46" stroke="#e01e3c" stroke-width="3.2" stroke-linecap="round"/>
    <line x1="34" y1="35" x2="56" y2="35" stroke="#e01e3c" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="45" cy="35" r="6.5" fill="#dce8f5" stroke="#12408a" stroke-width="1.8"/>
  </svg>`;
}

function buildInfHeartSVG(subText = '') {
  return `<div class="rs-mini-perk">
    <svg viewBox="0 0 48 44" style="width:40px;height:36px">
      <path d="M24 41 C24 41 4 28.5 4 14.5 C4 7.2 9.8 2.5 16.2 2.5 C20.2 2.5 22.8 4.6 24 7.2 C25.2 4.6 27.8 2.5 31.8 2.5 C38.2 2.5 44 7.2 44 14.5 C44 28.5 24 41 24 41 Z" fill="#e61535" stroke="#7a0417" stroke-width="1.8"/>
      <text x="24" y="25" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="18" fill="#ffffff">∞</text>
    </svg>
    ${subText ? `<span class="rs-perk-qty">${subText}</span>` : ''}
  </div>`;
}

function buildRoyalSealSVG(qtyTxt) {
  return `<div class="rs-mini-perk">
    <svg viewBox="0 0 40 40" style="width:34px;height:34px">
      <circle cx="20" cy="20" r="16" fill="#2b4594" stroke="#142354" stroke-width="2"/>
      <circle cx="20" cy="20" r="11" fill="#1ed64b" stroke="#8aff9e" stroke-width="1.5"/>
      <path d="M14 23 L15 16 L18 19 L20 14 L22 19 L25 16 L26 23 Z" fill="#b8ffc4"/>
    </svg>
    <span class="rs-perk-qty">${qtyTxt}</span>
  </div>`;
}

const ROYAL_VAULT_BUNDLES = [
  {
    id: 'special_offer',
    titleKey: 'shopSpecialOffer',
    bannerCls: 'banner-royal',
    artIcon: './assets/icons/ico_gold_stack.png',
    coinsAward: 1000,
    coinsText: '1,000',
    heartMinutes: 60,
    heartLabelAr: 'ساعة كاملة',
    heartLabelEn: '1 Hour',
    boosters: { mega: 1, infinity: 1 },
    sealQty: 'x1',
    diamondCost: 15,
    valueTagAr: 'الأكثر طلباً',
    valueTagEn: 'Popular',
  },
  {
    id: 'generous_pouch',
    titleKey: 'shopGenerousPouch',
    bannerCls: 'banner-gold',
    artIcon: './assets/icons/ico_gold_pouch.png',
    coinsAward: 3000,
    coinsText: '3,000',
    heartMinutes: 120,
    heartLabelAr: 'ساعتان',
    heartLabelEn: '2 Hours',
    boosters: { star: 1, rocket: 1, mega: 1, infinity: 1 },
    sealQty: 'x2',
    diamondCost: 25,
    valueTagAr: 'قيمة مضاعفة',
    valueTagEn: '2x Value',
  },
  {
    id: 'charming_vault',
    titleKey: 'shopCharmingVault',
    bannerCls: 'banner-blue',
    artIcon: './assets/icons/ico_chest.png',
    coinsAward: 10000,
    coinsText: '10,000',
    heartMinutes: 180,
    heartLabelAr: '3 ساعات',
    heartLabelEn: '3 Hours',
    boosters: { star: 3, rocket: 2, mega: 1, infinity: 1 },
    sealQty: 'x3',
    diamondCost: 40,
    valueTagAr: 'كنز الفراعنة',
    valueTagEn: 'Best Value',
  },
  {
    id: 'precious_vault',
    titleKey: 'shopPreciousVault',
    bannerCls: 'banner-purple',
    artIcon: './assets/icons/ico_chest.png',
    coinsAward: 20000,
    coinsText: '20,000',
    heartMinutes: 480,
    heartLabelAr: '8 ساعات',
    heartLabelEn: '8 Hours',
    boosters: { star: 5, rocket: 5, mega: 4, infinity: 4 },
    sealQty: 'x5',
    diamondCost: 75,
    valueTagAr: 'الخزنة الملكية',
    valueTagEn: 'Grand Vault',
  },
];

function getCannonEvolutionLabel(totalLv) {
  const isAr = (store.state.lang || 'ar') === 'ar';
  if (totalLv >= 35) return isAr ? '★★★★ التطوير IV • هالة ذهبية' : '★★★★ Tier IV • Solar Halo';
  if (totalLv >= 20) return isAr ? '★★★ التطوير III • قضبان الطاقة' : '★★★ Tier III • Power Rails';
  if (totalLv >= 10) return isAr ? '★★ التطوير II • أجنحة ذهبية' : '★★ Tier II • Gold Wings';
  return isAr ? '★ التطوير I • كلاسيك (Lv 10 ← أجنحة)' : '★ Tier I • Classic (Lv 10 → Wings)';
}

function buildEconomyGuidanceBannerHtml() {
  const loadout = store.getActiveLoadout();
  const guide = evaluateCannonReadiness(store.state.currentLevel, loadout);
  const statusKey =
    guide.status === 'optimal'
      ? 'recStatusOptimal'
      : guide.status === 'upgrade_recommended'
      ? 'recStatusNeeded'
      : 'recStatusHelpful';
  const statusCls =
    guide.status === 'optimal' ? 'is-optimal' : guide.status === 'upgrade_recommended' ? 'is-needed' : 'is-helpful';
  return `
    <div class="egy-econ-guide ${statusCls}">
      <div class="egy-eg-top">
        <span class="egy-eg-badge">${t('recCannonPrefix')} ${guide.levelNum}: Lv ${guide.recommendedCannonLevel} (×${guide.recommendedPower.toFixed(2)})</span>
        <span class="egy-eg-cur">Lv ${guide.currentCannonLevel} • ×${guide.currentPower.toFixed(2)}</span>
      </div>
      <div class="egy-eg-status">${t(statusKey)}</div>
    </div>
  `;
}

function renderShop() {
  const container = document.getElementById('shop-list');
  if (!container) return;
  container.innerHTML = '';

  if (shopSubTab !== 'cannons') shopSubTab = 'bundles';

  document.querySelectorAll('.shop-subtab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.shoptab === shopSubTab);
  });

  if (shopCoinsVal) shopCoinsVal.textContent = store.state.coins.toLocaleString();
  const shopGemsEl = document.getElementById('shop-gems-val');
  if (shopGemsEl) shopGemsEl.textContent = store.state.diamonds.toLocaleString();
  syncGlobalHeartsUI();

  const isAr = (store.state.lang || 'ar') === 'ar';

  // VIEW 1: PREMIUM EGYSMASH ROYAL STORE BUNDLES (100% Original 3D Artwork, Clear Timers, Zero Flat SVGs)
  if (shopSubTab === 'bundles') {
    const giftCard = document.createElement('div');
    giftCard.className = 'egy-free-gift-card';
    giftCard.innerHTML = `
      <div class="egy-fg-left">
        <img src="./assets/icons/nav_rewards.png" alt="" class="egy-fg-box" />
        <div class="egy-fg-texts">
          <b>${t('freeRewardTitle')}</b>
          <small>${t('freeRewardSub')}</small>
          <div class="egy-fg-previews">
            <span><img src="./assets/icons/ico_coin.png" alt="" /> +350</span>
            <span><img src="./assets/icons/icon_diamond.png" alt="" /> +5</span>
            <span><img src="./assets/icons/ico_star.png" alt="" /> ×1</span>
          </div>
        </div>
      </div>
      <button class="egy-emerald-btn" id="btn-shop-watch-free" type="button">
        <span>${t('shopWatchFree')}</span>
      </button>
    `;
    giftCard.querySelector('#btn-shop-watch-free').addEventListener('click', (e) => {
      sound.playGiftOpen();
      store.addCoins(350);
      store.addDiamonds(5);
      const boosterKeys = ['star', 'infinity', 'mega', 'rocket'];
      const picked = boosterKeys[Math.floor(Math.random() * boosterKeys.length)];
      store.addBooster(picked, 1);
      const frameRect = appFrame.getBoundingClientRect();
      const r = e.currentTarget.getBoundingClientRect();
      spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 9);
      showRewardToast(`+350 ${t('goldUnit')} • +5 ${t('diamondUnit')} • +1 ✨`);
      refreshLobbyUI();
      renderShop();
    });
    container.appendChild(giftCard);

    ROYAL_VAULT_BUNDLES.forEach((b) => {
      const card = document.createElement('div');
      card.className = 'egy-store-card';
      const heartDuration = isAr ? b.heartLabelAr : b.heartLabelEn;
      const valueTag = isAr ? b.valueTagAr : b.valueTagEn;

      const boosterChips = Object.entries(b.boosters)
        .map(([bk, qty]) => {
          const icoMap = {
            star: './assets/icons/ico_star.png',
            rocket: './assets/icons/ico_rocket.png',
            mega: './assets/icons/ico_mega.png',
            infinity: './assets/icons/ico_triple.png',
          };
          return `<div class="egy-perk-chip"><img src="${icoMap[bk]}" alt="" /><span>×${qty}</span></div>`;
        })
        .join('');

      card.innerHTML = `
        <div class="egy-sc-head ${b.bannerCls}">
          <span class="egy-sc-title">${t(b.titleKey)}</span>
          <span class="egy-sc-tag">${valueTag}</span>
        </div>
        <div class="egy-sc-body">
          <div class="egy-sc-hero">
            <img src="${b.artIcon}" alt="${t(b.titleKey)}" class="egy-sc-art" />
            <div class="egy-sc-gold-amt">
              <img src="./assets/icons/ico_coin.png" alt="" />
              <b>${b.coinsText}</b>
            </div>
          </div>
          <div class="egy-sc-perks">
            <div class="egy-sc-heart-row">
              <img src="./assets/icons/ico_heart.png" alt="Unlimited Hearts" class="egy-sc-heart-ico" />
              <div class="egy-sc-heart-txt">
                <b>${t('unlimitedHeartsLbl')}</b>
                <small>∞ ${heartDuration}</small>
              </div>
              <div class="egy-sc-seal-chip">
                <img src="./assets/icons/ico_royal_seal.png" alt="" />
                <span>${b.sealQty}</span>
              </div>
            </div>
            <div class="egy-sc-boosters-row">${boosterChips}</div>
          </div>
        </div>
        <div class="egy-sc-foot">
          <button class="egy-emerald-btn full-price-btn" data-buy-bundle="${b.id}" type="button">
            <img src="./assets/icons/icon_diamond.png" alt="" class="btn-res-ico" />
            <span>${b.diamondCost}</span>
          </button>
        </div>
      `;

      card.querySelector('[data-buy-bundle]').addEventListener('click', (e) => {
        if (store.spendDiamonds(b.diamondCost)) {
          sound.playWinFanfare();
          store.addCoins(b.coinsAward);
          store.grantInfiniteHearts(b.heartMinutes);
          Object.entries(b.boosters).forEach(([k, qty]) => store.addBooster(k, qty));
          const frameRect = appFrame.getBoundingClientRect();
          const r = e.currentTarget.getBoundingClientRect();
          spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 12);
          showRewardToast(`+${b.coinsAward.toLocaleString()} ${t('goldUnit')} • ∞ ${heartDuration}`);
          refreshLobbyUI();
          renderShop();
        } else {
          sound.playLoseJingle();
          showRewardToast(`💎 ${store.state.diamonds}/${b.diamondCost}`);
        }
      });

      container.appendChild(card);
    });
    return;
  }

  // VIEW 2: PROGRESSION-CONNECTED ROYAL CANNON UPGRADES (Lv 1–50, Rarity Badges, Current -> Next Stat Deltas)
  const guideWrap = document.createElement('div');
  guideWrap.innerHTML = buildEconomyGuidanceBannerHtml();
  container.appendChild(guideWrap.firstElementChild);

  const heroSpec = HERO_CATALOG.find((h) => h.id === store.state.equippedHero) || HERO_CATALOG[0];

  CANNON_SKINS.forEach((skin) => {
    const owned = store.state.ownedCannons.includes(skin.id);
    const equipped = store.state.equippedCannon === skin.id;
    const up = store.getCannonUpgradeState(skin.id);
    const rarity = CANNON_RARITY_META[skin.id] || CANNON_RARITY_META.giza;
    const curIcon = skin.currency === 'diamonds' ? './assets/icons/icon_diamond.png' : './assets/icons/ico_coin.png';

    const card = document.createElement('div');
    card.className = `egy-store-card egy-cannon-store-card ${equipped ? 'is-equipped' : ''}`;

    let actionBtnHtml = '';
    if (equipped) {
      actionBtnHtml = `<button class="egy-emerald-btn is-done" disabled><span>✓ ${t('equipped')}</span></button>`;
    } else if (owned) {
      actionBtnHtml = `<button class="egy-blue-btn" data-action="equip" type="button"><span>${t('equipBtn')}</span></button>`;
    } else {
      actionBtnHtml = `<button class="egy-emerald-btn" data-action="buy" type="button"><img src="${curIcon}" alt="" class="btn-res-ico" /><span>${skin.cost.toLocaleString()}</span></button>`;
    }

    const tracks = ['power', 'sight', 'charge'].map((k) => ({
      key: k,
      label: k === 'power' ? t('trackPower') : k === 'sight' ? t('trackSight') : t('trackCharge'),
      delta: getCannonTrackDelta(skin, up, heroSpec, k),
    }));

    const tracksHtml = owned
      ? `
        <div class="egy-cannon-tracks-grid">
          ${tracks
            .map((tr) => {
              const d = tr.delta;
              const pct = Math.min(100, Math.round((d.level / d.max) * 100));
              const cost = store.getUpgradeCost(d.level);
              return `
                <div class="egy-ctrack-tile">
                  <div class="egy-ct-head">
                    <span>${tr.label}</span>
                    <b>${d.level}/${d.max}</b>
                  </div>
                  <div class="egy-ct-delta">${d.currentText}${d.maxed ? '' : ` → <em>${d.nextText}</em>`}</div>
                  <div class="rs-ctrack-bar"><div class="rs-ctrack-fill" style="width:${pct}%"></div></div>
                  <button class="egy-ct-buy" data-upgrade="${tr.key}" ${d.maxed ? 'disabled' : ''} type="button">
                    ${d.maxed ? t('maxTag') : `<img src="./assets/icons/ico_coin.png" alt="" />${cost}`}
                  </button>
                </div>
              `;
            })
            .join('')}
        </div>
      `
      : '';

    card.innerHTML = `
      <div class="egy-sc-head banner-royal">
        <span class="egy-sc-title">${t(skin.nameKey)}</span>
        <span class="egy-rarity-pill" style="background:${rarity.color}">${isAr ? rarity.ar : rarity.en}</span>
      </div>
      <div class="egy-cannon-card-body">
        <div class="egy-cannon-top-flex">
          <div class="egy-cannon-thumb">
            <img src="${skin.icon}" alt="${t(skin.nameKey)}" />
            <span class="egy-cannon-lv-chip">${owned ? `Lv ${up.totalLevel}` : `×${skin.basePower.toFixed(2)}`}</span>
          </div>
          <div class="egy-cannon-meta">
            <div class="egy-cannon-evo">${getCannonEvolutionLabel(up.totalLevel)}</div>
            <p class="egy-cannon-sub">${t(skin.descKey)}</p>
          </div>
          ${actionBtnHtml}
        </div>
        ${tracksHtml}
      </div>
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
}

// ==================== ROYAL SMASH RANKINGS PANEL (IMG_5963) ====================
function buildRoyalCrownCrestSVG() {
  return `<svg viewBox="0 0 44 50" class="rs-crest-shield" aria-hidden="true">
    <path d="M5 7 C5 4 14 3 22 3 C30 3 39 4 39 7 V28 C39 39 30 45 22 48 C14 45 5 39 5 28 Z" fill="#182a4f" stroke="#f0b630" stroke-width="2.6"/>
    <path d="M9 10 H35 V27 C35 35 28 40 22 43 C16 40 9 35 9 27 Z" fill="#1f3561"/>
    <!-- Golden Laurel Wreath & Crown -->
    <path d="M11 27 C10 21 12 16 15 14 C13 19 14 24 18 28 Z" fill="#f5a618"/>
    <path d="M33 27 C34 21 32 16 29 14 C31 19 30 24 26 28 Z" fill="#f5a618"/>
    <path d="M15 26 L16 17 L19.5 21 L22 15.5 L24.5 21 L28 17 L29 26 Z" fill="#ffd842" stroke="#7a3600" stroke-width="1.2"/>
    <circle cx="22" cy="23" r="1.8" fill="#e61938"/>
    <path d="M14 29 Q22 34 30 29" fill="none" stroke="#ffcf36" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

function renderLeaderboard() {
  const container = document.getElementById('leaderboard-list');
  const regionRow = document.getElementById('lb-region-tabs');
  if (!container) return;
  container.innerHTML = '';

  document.querySelectorAll('.rs-pill-opt[data-lbmode]').forEach((b) => {
    b.classList.toggle('active', b.dataset.lbmode === leaderboardMode);
  });
  document.querySelectorAll('.rs-folder-tab[data-scope]').forEach((b) => {
    b.classList.toggle('active', b.dataset.scope === leaderboardScope);
  });
  if (regionRow) {
    regionRow.style.display = leaderboardMode === 'teams' ? 'none' : 'grid';
  }

  if (leaderboardMode === 'teams') {
    EGYPT_TEAMS.forEach((team, idx) => {
      const rank = idx + 1;
      const rankCls = rank === 1 ? 'rank-1' : rank === 2 ? 'rank-2' : rank === 3 ? 'rank-3' : '';
      const isMine = store.state.teamId === team.id;
      const row = document.createElement('div');
      row.className = `rs-rank-row ${isMine ? 'is-me' : ''}`;
      row.innerHTML = `
        <span class="rs-rank-tab ${rankCls}">${rank}</span>
        <span class="rs-rank-avatar"><img src="${team.badge}" alt="" /></span>
        <div class="rs-rank-info">
          <span class="rs-rank-name">${team.name}</span>
          <span class="rs-rank-clan">${team.capacity || '49/50'} • ${isMine ? t('teamJoinedTag') : t('teamJoinBtn')}</span>
        </div>
        ${buildRoyalCrownCrestSVG()}
        <div class="rs-rank-score-col">
          <span class="rs-score-lbl">${t('teamPointsLbl')}</span>
          <span class="rs-score-num">${team.points}</span>
        </div>
      `;
      if (!isMine) {
        row.style.cursor = 'pointer';
        row.addEventListener('click', () => {
          sound.playGiftOpen();
          store.joinTeam(team.id);
          showRewardToast(`${team.name}!`);
          renderLeaderboard();
          refreshLobbyUI();
        });
      }
      container.appendChild(row);
    });
    return;
  }

  const rows = store.getLeaderboard(leaderboardScope, t('heroName'));
  rows.forEach((entry, idx) => {
    const rank = idx + 1;
    const rankCls = rank === 1 ? 'rank-1' : rank === 2 ? 'rank-2' : rank === 3 ? 'rank-3' : '';
    const row = document.createElement('div');
    row.className = `rs-rank-row ${entry.isMe ? 'is-me' : ''}`;
    const clanHtml = entry.clan
      ? `<span class="rs-rank-clan"><span class="rs-clan-dot" style="background:${entry.clanColor || '#2468d6'}"></span>${entry.clan}</span>`
      : '';
    row.innerHTML = `
      <span class="rs-rank-tab ${rankCls}">${rank}</span>
      <span class="rs-rank-avatar"><img src="${entry.badge}" alt="" /></span>
      <div class="rs-rank-info">
        <span class="rs-rank-name">${entry.name}</span>
        ${clanHtml}
      </div>
      ${buildRoyalCrownCrestSVG()}
      <div class="rs-rank-score-col">
        <span class="rs-score-lbl">${t('levelLabel')}</span>
        <span class="rs-score-num">${entry.score}</span>
      </div>
    `;
    container.appendChild(row);
  });
}

// ==================== ROYAL SMASH TEAM & LIVE LIFE REQUESTS PANEL (IMG_5961) ====================
function renderTeamPanel() {
  const feedEl = document.getElementById('team-feed-list');
  const nameEl = document.getElementById('team-current-name');
  const subEl = document.getElementById('team-current-sub');
  const drawerEl = document.getElementById('team-browser-drawer');
  if (!feedEl) return;

  const myTeam = EGYPT_TEAMS.find((tm) => tm.id === store.state.teamId) || EGYPT_TEAMS[0];
  if (nameEl) nameEl.textContent = myTeam.name;
  if (subEl) subEl.textContent = myTeam.capacity || '49/50';

  if (drawerEl) {
    drawerEl.innerHTML = '';
    EGYPT_TEAMS.forEach((team) => {
      const isMine = team.id === myTeam.id;
      const item = document.createElement('div');
      item.className = `rs-rank-row ${isMine ? 'is-me' : ''}`;
      item.style.minHeight = '50px';
      item.innerHTML = `
        <span class="rs-rank-avatar" style="width:36px;height:36px;margin-left:8px"><img src="${team.badge}" alt=""/></span>
        <div class="rs-rank-info">
          <span class="rs-rank-name">${team.name}</span>
          <span class="rs-rank-clan">${team.capacity || '48/50'} • ${team.points.toLocaleString()}</span>
        </div>
        <button class="rs-help-btn ${isMine ? 'sent' : ''}" style="min-width:70px;padding:5px 10px">
          ${isMine ? t('teamJoinedTag') : t('teamJoinBtn')}
        </button>
      `;
      if (!isMine) {
        item.querySelector('button').addEventListener('click', () => {
          sound.playGiftOpen();
          store.joinTeam(team.id);
          store.state.teamFeed.unshift({ id: `j_${Date.now()}`, type: 'join', user: t('heroName') });
          drawerEl.classList.add('hidden');
          showRewardToast(`${team.name}!`);
          renderTeamPanel();
          refreshLobbyUI();
        });
      }
      drawerEl.appendChild(item);
    });
  }

  feedEl.innerHTML = '';
  (store.state.teamFeed || []).forEach((item) => {
    if (item.type === 'join') {
      const pill = document.createElement('div');
      pill.className = 'rs-feed-pill join-pill';
      pill.innerHTML = `<b>${item.user}</b> ${t('teamJoinedFeed')}`;
      feedEl.appendChild(pill);
    } else if (item.type === 'leave') {
      const pill = document.createElement('div');
      pill.className = 'rs-feed-pill leave-pill';
      pill.innerHTML = `<b>${item.user}</b> ${t('teamLeftFeed')}`;
      feedEl.appendChild(pill);
    } else if (item.type === 'msg') {
      const row = document.createElement('div');
      row.className = 'rs-life-req-row';
      row.innerHTML = `
        <span class="rs-req-avatar"><img src="${item.avatar || './assets/icons/hero_young_pharaoh.png'}" alt="" /></span>
        <div class="rs-req-bubble">
          <div class="rs-req-header">
            <span class="rs-req-user">${item.user}</span>
            <span class="rs-req-tag">💬</span>
          </div>
          <div class="rs-req-body" style="font-weight:800;color:#2b1105;font-size:0.88rem">${item.text}</div>
        </div>
      `;
      feedEl.appendChild(row);
    } else if (item.type === 'life') {
      const pct = Math.min(100, Math.round((item.current / item.max) * 100));
      const isSent = Boolean(item.helped) || item.current >= item.max;
      const row = document.createElement('div');
      row.className = 'rs-life-req-row';
      row.innerHTML = `
        <span class="rs-req-avatar"><img src="${item.avatar || './assets/icons/hero_young_pharaoh.png'}" alt="" /></span>
        <div class="rs-req-bubble">
          <div class="rs-req-header">
            <span class="rs-req-user">${item.user}</span>
            <span class="rs-req-tag">${t('teamLifeReqTitle')}</span>
          </div>
          <div class="rs-req-body">
            <div class="rs-req-meter-wrap">
              <svg viewBox="0 0 48 44" class="rs-req-heart-svg">
                <path d="M24 41 C24 41 4 28.5 4 14.5 C4 7.2 9.8 2.5 16.2 2.5 C20.2 2.5 22.8 4.6 24 7.2 C25.2 4.6 27.8 2.5 31.8 2.5 C38.2 2.5 44 7.2 44 14.5 C44 28.5 24 41 24 41 Z" fill="#e61535" stroke="#7a0417" stroke-width="1.8"/>
                <ellipse cx="14.5" cy="11" rx="4.5" ry="2.6" transform="rotate(-28 14.5 11)" fill="#ffffff" opacity="0.55"/>
              </svg>
              <div class="rs-req-bar">
                <div class="rs-req-fill" style="width:${pct}%"></div>
                <span class="rs-req-count">${item.current}/${item.max}</span>
              </div>
            </div>
            <button class="rs-help-btn ${isSent ? 'sent' : ''}" ${isSent ? 'disabled' : ''}>
              ${isSent ? t('teamSentTag') : t('teamHelpBtn')}
            </button>
          </div>
        </div>
      `;
      const helpBtn = row.querySelector('button');
      if (!isSent && helpBtn) {
        helpBtn.addEventListener('click', (e) => {
          const earned = store.helpTeammate(item.id);
          if (earned > 0) {
            sound.playCoin();
            const frameRect = appFrame.getBoundingClientRect();
            const r = e.currentTarget.getBoundingClientRect();
            spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 6);
            showRewardToast(t('teamHelpRewardToast'));
            renderTeamPanel();
            refreshLobbyUI();
          }
        });
      }
      feedEl.appendChild(row);
    }
  });
}

function setCollectionView(mode) {
  collectionView = mode === 'map' ? 'map' : 'cards';
  const cardsStage = document.getElementById('collection-cards-stage');
  const mapShell = document.getElementById('scenic-map-shell');
  document.querySelectorAll('.rs-col-mode-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.colview === collectionView);
  });
  if (cardsStage) cardsStage.classList.toggle('hidden', collectionView !== 'cards');
  if (mapShell) mapShell.classList.toggle('hidden', collectionView !== 'map');
  if (collectionView === 'map') {
    renderScenicMap();
  }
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
    { name: t('heroName'), wins: br.playerWins, avatar: heroSpec.icon, isMe: true, hue: 'hue-rotate(0deg)' },
    ...br.rivals.map((r, i) => ({
      ...r,
      isMe: false,
      hue: ['hue-rotate(35deg)', 'hue-rotate(155deg)', 'hue-rotate(225deg)', 'hue-rotate(295deg)'][i % 4],
    })),
  ];

  // Compute live racing rank (1st, 2nd, 3rd...)
  const sortedScores = [...lanes].sort((a, b) => b.wins - a.wins);

  lanes.forEach((lane, idx) => {
    const rank = sortedScores.findIndex((s) => s.name === lane.name && s.wins === lane.wins) + 1;
    const pct = Math.min(72, Math.max(6, Math.round((lane.wins / br.targetWins) * 72)));
    const el = document.createElement('div');
    el.className = `egy-nile-lane ${lane.isMe ? 'is-me' : ''}`;
    el.innerHTML = `
      <div class="egy-lane-water-ripples" style="animation-delay:${idx * 0.35}s"></div>
      <div class="egy-lane-racer-meta">
        <span class="egy-lane-rank r-${rank <= 3 ? rank : 4}">#${rank}</span>
        <img src="${lane.avatar}" alt="" class="egy-lane-avatar" />
        <span class="egy-lane-name">${lane.name}</span>
      </div>
      <div class="egy-lane-course">
        <div class="egy-boat-runner" style="left:${pct}%; animation-delay:${idx * 0.25}s;">
          <span class="egy-boat-wake"></span>
          <img src="./assets/icons/ico_nile_boat.png" alt="" class="egy-boat-3d-img" style="filter:${lane.hue}" />
          <span class="egy-boat-prog-chip">${lane.wins}/${br.targetWins}</span>
        </div>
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

  // Render dimensional tapered 3D Temple Tower from Summit (Floor 7) down to Entrance (Floor 1)!
  const apexCap = document.createElement('div');
  apexCap.className = 'egy-tower-pyramid-cap';
  apexCap.innerHTML = `<img src="./assets/icons/ico_chest.png" alt="" class="egy-tower-apex-chest" />`;
  wrap.appendChild(apexCap);

  const floorRewards = [
    '+100 🪙',
    '+150 🪙',
    '+3 💎',
    '+250 🪙',
    '+5 💎',
    '+400 🪙',
    '+25 💎 +1K 🪙',
  ];

  for (let f = tt.maxSteps; f >= 1; f--) {
    const isCleared = f <= tt.step;
    const isNext = f === Math.min(tt.maxSteps, tt.step + 1) && tt.step < tt.maxSteps;
    const isTop = f === tt.maxSteps;
    const widthPct = Math.round(68 + ((tt.maxSteps - f) / (tt.maxSteps - 1)) * 28); // Tapered temple silhouette!

    const tier = document.createElement('div');
    tier.className = `egy-tower-floor ${isCleared ? 'is-cleared' : isNext ? 'is-current' : 'is-locked'} ${isTop ? 'is-summit' : ''}`;
    tier.style.width = `${widthPct}%`;

    const badgeHtml = isCleared
      ? `<span class="egy-tf-state done">✓</span>`
      : isNext
      ? `<img src="${heroSpec.icon}" alt="" class="egy-tf-lion" />`
      : `<span class="egy-tf-state locked">🔒</span>`;

    tier.innerHTML = `
      <span class="egy-tf-pillar left"></span>
      <span class="egy-tf-num">${f}</span>
      <div class="egy-tf-mid">
        <b>${t('towerFloorLbl')} ${f}</b>
        <small dir="ltr">${floorRewards[f - 1] || '+200 🪙'}</small>
      </div>
      ${badgeHtml}
      <span class="egy-tf-pillar right"></span>
    `;
    wrap.appendChild(tier);
  }

  const canClaim = tt.step >= tt.maxSteps;
  document.getElementById('btn-claim-towertrap').classList.toggle('hidden', !canClaim);
  document.getElementById('btn-play-from-towertrap').classList.toggle('hidden', canClaim);
}

function openStreakWheelModal() {
  sound.playButton();
  renderStreakWheel();
  modalStreakWheel.classList.remove('hidden');
}

function renderStreakWheel() {
  const mult = store.getStreakMultiplier();
  const badgeEl = document.getElementById('sw-current-badge');
  if (badgeEl) badgeEl.textContent = `x${mult} • 🔥 ${store.state.streak}`;

  const canvas = document.getElementById('golden-wheel-canvas');
  if (canvas) {
    if (!goldenWheelCtrl || goldenWheelCtrl.canvas !== canvas) {
      goldenWheelCtrl = new GoldenWheelController(canvas);
    }
    goldenWheelCtrl.draw();
  }

  const spinBtn = document.getElementById('btn-spin-streakwheel');
  if (spinBtn && (!goldenWheelCtrl || !goldenWheelCtrl.spinning)) {
    spinBtn.disabled = false;
    spinBtn.textContent = store.canFreeWheelSpin() ? t('spinWheelFree') : t('spinWheelPaid');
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

// ==================== REDESIGNED MISSIONS & REWARDS MODAL ====================
function openMissionsModal() {
  sound.playButton();
  renderMissions();
  modalMissions.classList.remove('hidden');
}

let activeMissionsTab = 'daily';

function renderMissions() {
  // 1. Render 4 Milestone Treasure Chests Bar (20 / 200 / 500 / 1000)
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

  document.querySelectorAll('#missions-subtabs .city-btab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mtab === activeMissionsTab);
  });

  const list = document.getElementById('missions-list');
  list.innerHTML = '';

  const buildRewardChip = (coins, diamonds) => {
    const parts = [];
    if (coins > 0) parts.push(`<span class="m-rew-chip"><img src="./assets/icons/ico_coin.png" alt="" />${coins}</span>`);
    if (diamonds > 0) parts.push(`<span class="m-rew-chip gem"><img src="./assets/icons/icon_diamond.png" alt="" />${diamonds}</span>`);
    return parts.join('');
  };

  if (activeMissionsTab === 'weekly') {
    (store.state.weeklyMissions || []).forEach((wm) => {
      const pct = Math.min(100, Math.round((wm.progress / wm.target) * 100));
      const ready = !wm.claimed && wm.progress >= wm.target;
      const card = document.createElement('div');
      card.className = `mission-card egy-mission-card ${ready ? 'is-ready' : ''} ${wm.claimed ? 'is-claimed' : ''}`;
      card.innerHTML = `
        <div class="mission-ico-wrap"><img src="${wm.icon}" alt="" /></div>
        <div class="mission-info">
          <div class="mission-title">${t(wm.titleKey)}</div>
          <div class="mission-bar">
            <div class="mission-bar-fill" style="width:${pct}%"></div>
            <div class="mission-bar-txt">${wm.progress} / ${wm.target}</div>
          </div>
          <div class="m-rewards-line">${buildRewardChip(wm.coins, wm.diamonds)}</div>
        </div>
        <button class="${ready ? 'egy-emerald-btn' : 'egy-muted-btn'} egy-mclaim-btn" ${!ready ? 'disabled' : ''}>
          ${wm.claimed ? `✓ ${t('doneTag')}` : ready ? t('claimRewardBtn') : `${pct}%`}
        </button>
      `;
      const btn = card.querySelector('button');
      if (ready) {
        btn.addEventListener('click', (e) => {
          const earned = store.claimWeeklyMission(wm.id);
          if (earned) {
            sound.playGiftOpen();
            const frameRect = appFrame.getBoundingClientRect();
            const r = e.currentTarget.getBoundingClientRect();
            spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 10);
            showRewardToast(`+${earned.coins} ${t('goldUnit')} • +${earned.diamonds} ${t('diamondUnit')}`);
            renderMissions();
            refreshLobbyUI();
          }
        });
      }
      list.appendChild(card);
    });
    return;
  }

  if (activeMissionsTab === 'achievements') {
    store.getAchievements().forEach((ach) => {
      const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));
      const card = document.createElement('div');
      card.className = `mission-card egy-mission-card ${ach.ready ? 'is-ready' : ''} ${ach.claimed ? 'is-claimed' : ''}`;
      card.innerHTML = `
        <div class="mission-ico-wrap"><img src="${ach.icon}" alt="" /></div>
        <div class="mission-info">
          <div class="mission-title">${t(ach.titleKey)}</div>
          <div class="egy-mission-desc">${t(ach.descKey)}</div>
          <div class="mission-bar">
            <div class="mission-bar-fill" style="width:${pct}%"></div>
            <div class="mission-bar-txt">${ach.progress} / ${ach.target}</div>
          </div>
          <div class="m-rewards-line">${buildRewardChip(ach.coins, ach.diamonds)}</div>
        </div>
        <button class="${ach.ready ? 'egy-emerald-btn' : 'egy-muted-btn'} egy-mclaim-btn" ${!ach.ready ? 'disabled' : ''}>
          ${ach.claimed ? `✓ ${t('doneTag')}` : ach.ready ? t('claimRewardBtn') : `${pct}%`}
        </button>
      `;
      const btn = card.querySelector('button');
      if (ach.ready) {
        btn.addEventListener('click', (e) => {
          const earned = store.claimAchievement(ach.id);
          if (earned) {
            sound.playWinFanfare();
            const frameRect = appFrame.getBoundingClientRect();
            const r = e.currentTarget.getBoundingClientRect();
            spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 12, './assets/icons/icon_diamond.png');
            showRewardToast(`🏆 +${earned.coins} ${t('goldUnit')} • +${earned.diamonds} ${t('diamondUnit')}`);
            renderMissions();
            refreshLobbyUI();
          }
        });
      }
      list.appendChild(card);
    });
    return;
  }

  if (activeMissionsTab === 'history') {
    const entries = store.getRewardHistory(20);
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'egy-ledger-empty';
      empty.textContent = t('ledgerEmpty');
      list.appendChild(empty);
      return;
    }
    entries.forEach((e) => {
      const row = document.createElement('div');
      row.className = 'mission-card egy-mission-card ledger-row';
      const cTxt = e.deltaCoins ? `${e.deltaCoins > 0 ? '+' : ''}${e.deltaCoins} 🪙` : '';
      const dTxt = e.deltaDiamonds ? `${e.deltaDiamonds > 0 ? '+' : ''}${e.deltaDiamonds} 💎` : '';
      row.innerHTML = `
        <div class="mission-info">
          <div class="mission-title">${e.source}</div>
          <div class="egy-mission-desc">${e.coinsAfter.toLocaleString()} 🪙 • ${e.diamondsAfter} 💎</div>
        </div>
        <div class="egy-ledger-delta ${(e.deltaCoins + e.deltaDiamonds) >= 0 ? 'pos' : 'neg'}">
          ${cTxt} ${dTxt}
        </div>
      `;
      list.appendChild(row);
    });
    return;
  }

  // 2. Render Spacious Daily Mission Cards
  store.state.missions.forEach((m) => {
    const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
    const ready = !m.claimed && m.progress >= m.target;
    const card = document.createElement('div');
    card.className = `mission-card egy-mission-card ${ready ? 'is-ready' : ''} ${m.claimed ? 'is-claimed' : ''}`;
    card.innerHTML = `
      <div class="mission-ico-wrap"><img src="${m.icon}" alt="" /></div>
      <div class="mission-info">
        <div class="mission-title">${t(m.titleKey)}</div>
        <div class="mission-bar">
          <div class="mission-bar-fill" style="width:${pct}%"></div>
          <div class="mission-bar-txt">${m.progress} / ${m.target}</div>
        </div>
        <div class="m-rewards-line">${buildRewardChip(m.reward, 0)}</div>
      </div>
      <button class="${ready ? 'egy-emerald-btn' : 'egy-muted-btn'} egy-mclaim-btn" ${!ready ? 'disabled' : ''}>
        ${m.claimed ? `✓ ${t('doneTag')}` : ready ? t('claimRewardBtn') : `${pct}%`}
      </button>
    `;
    const btn = card.querySelector('button');
    if (ready) {
      btn.addEventListener('click', (e) => {
        const earned = store.claimMission(m.id);
        if (earned > 0) {
          sound.playGiftOpen();
          const frameRect = appFrame.getBoundingClientRect();
          const r = e.currentTarget.getBoundingClientRect();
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

  const qTier = cfg.quality || 'auto';
  document.querySelectorAll('#quality-picker-row [data-quality]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.quality === qTier);
  });
  if (engine && typeof engine.setQualityTier === 'function') engine.setQualityTier(qTier);
  if (cityEngine && typeof cityEngine.setQualityTier === 'function') cityEngine.setQualityTier(qTier);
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

  const total = (reward.totalEarned || 0) + (reward.chestBonus || 0);
  document.getElementById('win-coins-num').textContent = `+${total}`;
  const diamEl = document.getElementById('win-diamonds-num');
  if (diamEl) diamEl.textContent = `+${reward.diamondsEarned !== undefined ? reward.diamondsEarned : 0}`;

  const parts = [];
  if (reward.shotsUsed) {
    parts.push(`${t('shotsUsedLbl')}: ${reward.shotsUsed}`);
  }
  if (reward.mandatoryTotal) {
    parts.push(`👑 ${reward.mandatoryCleared}/${reward.mandatoryTotal}`);
  }
  if (reward.isFirstClear) {
    parts.push(`${t('arenaRewardLbl')} +${reward.baseCoins}`);
    parts.push(`${t('orbsBonusLbl')} +${reward.bonusBalls}`);
    if (reward.skillBonus > 0) parts.push(`${t('skillBonusLbl')} +${reward.skillBonus}`);
    if (reward.chestBonus > 0) parts.push(`+${reward.chestBonus}`);
  } else if (reward.starUpgradeDelta > 0) {
    parts.push(`${t('starUpgradeBonusLbl')} (+${reward.starUpgradeDelta}★): +${reward.baseCoins}`);
  } else {
    parts.push(t('replayNoDuplicateNote'));
  }
  if (reward.seasonXpEarned > 0) {
    parts.push(`+${reward.seasonXpEarned} XP`);
  }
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
  const isRelic = res && res.reason === 'relic';
  document.getElementById('lose-title').textContent = isRelic ? t('loseRelicTitle') : t('loseTitle');
  document.getElementById('lose-sub').textContent = isRelic
    ? t('loseRelicSub')
    : remaining === 1
    ? t('loseOneLeft')
    : t('loseManyLeft', { n: remaining });
  document.getElementById('btn-buy-extra-balls').classList.toggle('hidden', Boolean(isRelic));
  const peekBtn = document.getElementById('btn-hold-see-table');
  if (peekBtn) {
    peekBtn.textContent = (store.state.lang || 'ar') === 'ar' ? 'اضغط مطوّلًا لرؤية الطاولة' : 'Hold to See the Table';
  }
  modalLose.classList.remove('peeking');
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

// ==================== CHARACTER, CANNON, PROJECTILE & SEASON COLLECTION MODALS ====================
function openProtoModal(modalEl, renderFn) {
  sound.playButton();
  if (activeScreen === 'game' && engine) engine.setPaused(true);
  if (renderFn) renderFn();
  if (modalEl) modalEl.classList.remove('hidden');
}

function closeProtoModal(modalEl) {
  sound.playButton();
  if (modalEl) modalEl.classList.add('hidden');
  if (activeScreen === 'game' && engine) engine.setPaused(false);
}

function renderCharUpgradeModal() {
  const list = document.getElementById('char-upgrade-list');
  if (!list) return;
  list.innerHTML = '';

  const loadout = store.getActiveLoadout();
  const lionLv = loadout.lionLevel || 1;
  const maxed = lionLv >= 20;
  const upCost = store.getLionUpgradeCost(lionLv);

  // 1. Pharaoh Lion Level Progression & Animation Showcase Card
  const lvCard = document.createElement('div');
  lvCard.className = 'egy-proto-card is-active';
  lvCard.style.flexDirection = 'column';
  lvCard.style.alignItems = 'stretch';
  lvCard.innerHTML = `
    <div class="egy-pc-top-row">
      <div class="egy-pc-ico-wrap"><img src="./assets/icons/hero_young_pharaoh.png" alt="" /></div>
      <div class="egy-pc-info">
        <div class="egy-pc-title">${t('lionLevelTitle')} <span class="egy-mini-tag active">Lv ${lionLv}/20</span></div>
        <div class="egy-pc-desc">+${Math.round((lionLv - 1) * 4)}% 🪙 • +${lionLv >= 12 ? 2 : lionLv >= 5 ? 1 : 0} 🔴 • +${loadout.citySpeedBonus} m/s</div>
      </div>
      <div class="egy-pc-action">
        <button class="egy-proto-btn buy" id="btn-upgrade-lion-lv" ${maxed ? 'disabled' : ''}>
          ${maxed ? t('maxTag') : `🪙 ${upCost.toLocaleString()}`}
        </button>
      </div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
      <button class="egy-proto-btn equip" data-lion-anim="IDLE" style="flex:1;min-width:68px;">${t('animIdle')}</button>
      <button class="egy-proto-btn equip" data-lion-anim="EXCITED" style="flex:1;min-width:68px;">${t('animExcited')}</button>
      <button class="egy-proto-btn equip" data-lion-anim="VICTORY" style="flex:1;min-width:68px;">${t('animVictory')}</button>
      <button class="egy-proto-btn equip" data-lion-anim="DEFEAT" style="flex:1;min-width:68px;">${t('animDefeat')}</button>
    </div>
  `;
  const upBtn = lvCard.querySelector('#btn-upgrade-lion-lv');
  if (upBtn) {
    upBtn.addEventListener('click', () => {
      if (store.upgradeLionCharacter()) {
        sound.playUnlockFanfare();
        syncEngineLoadout();
        refreshLobbyUI();
        renderCharUpgradeModal();
      } else {
        sound.playLoseJingle();
        showRewardToast(`🪙 ${store.state.coins}/${upCost}`);
      }
    });
  }
  lvCard.querySelectorAll('[data-lion-anim]').forEach((ab) => {
    ab.addEventListener('click', () => {
      const anim = ab.dataset.lionAnim;
      sound.playButton();
      if (engine && engine.lionRig) engine.lionRig.setState(anim);
      if (cityEngine && cityEngine.lionRig) cityEngine.lionRig.setState(anim);
    });
  });
  list.appendChild(lvCard);

  // 2. All 5 Original Pharaoh Lion Outfits
  const owned = store.state.ownedLionCosmetics || ['pharaoh_default'];
  const equipped = store.state.equippedLionCosmetic || 'pharaoh_default';

  LION_OUTFIT_CATALOG.forEach((c) => {
    const isOwned = owned.includes(c.id);
    const isEq = equipped === c.id;
    const isSeasonLocked = c.source === 'season_s1' && !isOwned;
    const curSym = c.currency === 'diamonds' ? '💎' : '🪙';

    const card = document.createElement('div');
    card.className = `egy-proto-card ${isEq ? 'is-active' : ''} ${isSeasonLocked ? 'is-locked' : ''}`;
    card.innerHTML = `
      <div class="egy-pc-ico-wrap">
        <img src="${c.icon}" alt="" />
        ${isSeasonLocked ? '<span class="egy-pc-lock">🔒</span>' : ''}
      </div>
      <div class="egy-pc-info">
        <div class="egy-pc-title">${t(c.nameKey)}</div>
        <div class="egy-pc-desc">${t(c.descKey)}</div>
        <div class="egy-pc-tags">
          ${c.source === 'season_s1' ? `<span class="egy-mini-tag season">${t('exclusiveCosmetic')}</span>` : `<span class="egy-mini-tag active">3D Rig</span>`}
        </div>
      </div>
      <div class="egy-pc-action">
        ${
          isEq
            ? `<button class="egy-proto-btn eq" disabled>✓ ${t('equippedLbl')}</button>`
            : isOwned
            ? `<button class="egy-proto-btn equip" data-cos-act="equip">${t('equipBtn')}</button>`
            : isSeasonLocked
            ? `<button class="egy-proto-btn locked" disabled>${t('seasonLockedPreview')}</button>`
            : `<button class="egy-proto-btn buy" data-cos-act="buy">${curSym} ${c.cost.toLocaleString()}</button>`
        }
      </div>
    `;
    const actBtn = card.querySelector('[data-cos-act]');
    if (actBtn) {
      actBtn.addEventListener('click', () => {
        const ok = actBtn.dataset.cosAct === 'equip' ? store.equipLionCosmetic(c.id) : store.buyLionCosmetic(c.id);
        if (ok) {
          sound.playGiftOpen();
          syncEngineLoadout();
          refreshLobbyUI();
          renderCharUpgradeModal();
        } else {
          sound.playLoseJingle();
          const bal = c.currency === 'diamonds' ? store.state.diamonds : store.state.coins;
          showRewardToast(`${curSym} ${bal}/${c.cost}`);
        }
      });
    }
    list.appendChild(card);
  });
}

function renderCannonUpgradeModal() {
  const list = document.getElementById('cannon-upgrade-list');
  if (!list) return;
  list.innerHTML = '';

  const isAr = (store.state.lang || 'ar') === 'ar';
  const heroSpec = HERO_CATALOG.find((h) => h.id === store.state.equippedHero) || HERO_CATALOG[0];

  const guideWrap = document.createElement('div');
  guideWrap.innerHTML = buildEconomyGuidanceBannerHtml();
  list.appendChild(guideWrap.firstElementChild);

  CANNON_SKINS.forEach((skin) => {
    const owned = store.state.ownedCannons.includes(skin.id);
    const equipped = store.state.equippedCannon === skin.id;
    const up = store.getCannonUpgradeState(skin.id);
    const rarity = CANNON_RARITY_META[skin.id] || CANNON_RARITY_META.giza;
    const curIcon = skin.currency === 'diamonds' ? './assets/icons/icon_diamond.png' : './assets/icons/ico_coin.png';

    const tracks = ['power', 'sight', 'charge'].map((k) => ({
      key: k,
      label: k === 'power' ? t('trackPower') : k === 'sight' ? t('trackSight') : t('trackCharge'),
      delta: getCannonTrackDelta(skin, up, heroSpec, k),
    }));

    const card = document.createElement('div');
    card.className = `egy-proto-card egy-cannon-pcard ${equipped ? 'is-active' : ''}`;
    card.innerHTML = `
      <div class="egy-pc-top-row">
        <div class="egy-pc-ico-wrap"><img src="${skin.icon}" alt="" /></div>
        <div class="egy-pc-info">
          <div class="egy-pc-title">
            ${t(skin.nameKey)}
            <span class="egy-rarity-pill sm" style="background:${rarity.color}">${isAr ? rarity.ar : rarity.en}</span>
            ${owned ? `<span class="egy-mini-tag">Lv ${up.totalLevel}</span>` : ''}
          </div>
          <div class="egy-pc-desc">${t(skin.descKey)}</div>
        </div>
        <div class="egy-pc-action">
          ${
            equipped
              ? `<button class="egy-proto-btn eq" disabled>✓ ${t('equippedLbl')}</button>`
              : owned
              ? `<button class="egy-proto-btn equip" data-cannon-act="${skin.id}">${t('equipBtn')}</button>`
              : `<button class="egy-proto-btn buy" data-cannon-act="${skin.id}"><img src="${curIcon}" alt="" class="btn-res-ico sm" /> ${skin.cost.toLocaleString()}</button>`
          }
        </div>
      </div>
      ${
        owned
          ? `<div class="egy-pc-tracks">
              ${tracks
                .map((tr) => {
                  const d = tr.delta;
                  const pct = Math.min(100, Math.round((d.level / d.max) * 100));
                  const cost = store.getUpgradeCost(d.level);
                  return `
                    <div class="egy-ctrack-tile">
                      <div class="egy-ct-head"><span>${tr.label}</span><b>${d.level}/${d.max}</b></div>
                      <div class="egy-ct-delta">${d.currentText}${d.maxed ? '' : ` → <em>${d.nextText}</em>`}</div>
                      <div class="rs-ctrack-bar"><div class="rs-ctrack-fill" style="width:${pct}%"></div></div>
                      <button class="egy-ct-buy" data-cup="${skin.id}:${tr.key}" ${d.maxed ? 'disabled' : ''}>
                        ${d.maxed ? t('maxTag') : `<img src="./assets/icons/ico_coin.png" alt="" />${cost}`}
                      </button>
                    </div>
                  `;
                })
                .join('')}
            </div>`
          : ''
      }
    `;

    const actBtn = card.querySelector('[data-cannon-act]');
    if (actBtn) {
      actBtn.addEventListener('click', () => {
        if (store.buyOrEquipCannon(skin.id)) {
          sound.playGiftOpen();
          syncEngineLoadout();
          refreshLobbyUI();
          if (lastHud) updateGameHud(lastHud);
          renderCannonUpgradeModal();
        } else {
          sound.playLoseJingle();
        }
      });
    }

    card.querySelectorAll('[data-cup]').forEach((upBtn) => {
      upBtn.addEventListener('click', () => {
        const [cid, track] = upBtn.dataset.cup.split(':');
        if (store.upgradeCannonTrack(cid, track)) {
          sound.playUnlockFanfare();
          syncEngineLoadout();
          refreshLobbyUI();
          renderCannonUpgradeModal();
        } else {
          sound.playLoseJingle();
        }
      });
    });

    list.appendChild(card);
  });
}

function renderBallsModal() {
  const list = document.getElementById('balls-catalog-list');
  if (!list) return;
  list.innerHTML = '';

  const owned = store.state.ownedBalls || ['royal_blue'];
  const equipped = store.state.equippedBall || 'royal_blue';

  BALL_CATALOG.forEach((b) => {
    const isOwned = owned.includes(b.id);
    const isEq = equipped === b.id;
    const isSeasonLocked = b.source === 'season_s1' && !isOwned;
    const trailHex = `#${b.trailHex.toString(16).padStart(6, '0')}`;
    const curSym = b.currency === 'diamonds' ? '💎' : '🪙';

    const card = document.createElement('div');
    card.className = `egy-proto-card ${isEq ? 'is-active' : ''} ${isSeasonLocked ? 'is-locked' : ''}`;
    card.innerHTML = `
      <div class="egy-pc-ico-wrap" style="box-shadow:0 0 14px ${trailHex}88; border-color:${trailHex}">
        <img src="${b.icon}" alt="" />
        ${isSeasonLocked ? '<span class="egy-pc-lock">🔒</span>' : ''}
      </div>
      <div class="egy-pc-info">
        <div class="egy-pc-title">${t(b.nameKey)}</div>
        <div class="egy-pc-desc">${t(b.descKey)}</div>
        <div class="egy-pc-tags">
          <span class="egy-trail-dot" style="background:${trailHex}"></span>
          <span class="egy-mini-tag">⚖ ${b.mass}</span>
          <span class="egy-mini-tag">r ${b.radius}</span>
          ${b.impactRadius > 0 ? `<span class="egy-mini-tag season">💥 ${b.impactRadius}m</span>` : ''}
          ${b.specialEffect === 'ricochet' ? `<span class="egy-mini-tag active">⚡ Bounce</span>` : ''}
          ${b.specialEffect === 'cryo' ? `<span class="egy-mini-tag active">❄️ Cryo</span>` : ''}
          ${b.specialEffect === 'prism_split' ? `<span class="egy-mini-tag season">🌈 Split</span>` : ''}
        </div>
      </div>
      <div class="egy-pc-action">
        ${
          isEq
            ? `<button class="egy-proto-btn eq" disabled>✓ ${t('equippedLbl')}</button>`
            : isOwned
            ? `<button class="egy-proto-btn equip" data-ball-act="equip">${t('equipBtn')}</button>`
            : isSeasonLocked
            ? `<button class="egy-proto-btn locked" disabled>${t('exclusiveBall')}</button>`
            : `<button class="egy-proto-btn buy" data-ball-act="buy">${curSym} ${b.cost.toLocaleString()}</button>`
        }
      </div>
    `;

    const btn = card.querySelector('[data-ball-act]');
    if (btn) {
      btn.addEventListener('click', () => {
        const ok =
          btn.dataset.ballAct === 'equip'
            ? store.equipBall(b.id)
            : store.buyBall(b.id, b.cost, b.currency);
        if (ok) {
          sound.playGiftOpen();
          syncEngineLoadout();
          refreshLobbyUI();
          if (lastHud) {
            lastHud.equippedBallId = b.id;
            updateGameHud(lastHud);
          }
          renderBallsModal();
        } else {
          sound.playLoseJingle();
          const bal = b.currency === 'diamonds' ? store.state.diamonds : store.state.coins;
          showRewardToast(`${curSym} ${bal}/${b.cost}`);
        }
      });
    }
    list.appendChild(card);
  });
}

function renderSeasonPassModal() {
  const list = document.getElementById('season-tier-list');
  if (!list) return;
  list.innerHTML = '';

  const xp = store.state.seasonXp || 0;
  const claimed = Array.isArray(store.state.claimedSeasonFreeTiers) ? store.state.claimedSeasonFreeTiers : [];
  const maxXp = SEASON_TRACK_SCHEMA.tiers[SEASON_TRACK_SCHEMA.tiers.length - 1].xpRequired;
  const xpLbl = document.getElementById('season-xp-label');
  const xpFill = document.getElementById('season-xp-fill');
  if (xpLbl) xpLbl.textContent = `${t('seasonXpEarnLbl')}: ${xp} / ${maxXp} XP`;
  if (xpFill) xpFill.style.width = `${Math.min(100, Math.round((xp / maxXp) * 100))}%`;

  SEASON_TRACK_SCHEMA.tiers.forEach((row) => {
    const unlocked = xp >= row.xpRequired;
    const isClaimed = claimed.includes(row.tier);
    const tr = document.createElement('div');
    tr.className = `season-tier-row ${unlocked ? 'unlocked' : ''}`;

    const freeActionHtml = isClaimed
      ? `<span class="season-claimed-pill">✓ ${t('seasonClaimedLbl')}</span>`
      : unlocked
      ? `<button class="season-claim-btn" type="button" data-claim-season-tier="${row.tier}">${t('seasonClaimBtn')}</button>`
      : `<span class="season-locked-xp">${row.xpRequired} XP</span>`;

    tr.innerHTML = `
      <div class="season-rew-card free ${unlocked && !isClaimed ? 'is-ready' : ''} ${isClaimed ? 'is-claimed' : ''}">
        <img src="${row.freeReward.icon}" alt="" />
        <div class="season-rew-txt">
          <b>${t(row.freeReward.labelKey)}</b>
          ${row.freeReward.tag ? `<span class="egy-mini-tag">${t(row.freeReward.tag)}</span>` : ''}
          ${freeActionHtml}
        </div>
      </div>
      <div class="season-tier-badge">
        <b>${row.tier}</b>
        <small>${row.xpRequired}</small>
      </div>
      <div class="season-rew-card prem is-locked">
        <span class="season-lock-ico">🔒</span>
        <img src="${row.premiumReward.icon}" alt="" />
        <div class="season-rew-txt">
          <b>${t(row.premiumReward.labelKey)}</b>
        </div>
      </div>
    `;

    const claimBtn = tr.querySelector('[data-claim-season-tier]');
    if (claimBtn) {
      claimBtn.addEventListener('click', (e) => {
        const res = store.claimSeasonFreeTier(row.tier, SEASON_TRACK_SCHEMA);
        if (res) {
          sound.playGiftOpen();
          const frameRect = appFrame.getBoundingClientRect();
          const r = e.currentTarget.getBoundingClientRect();
          spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 7);
          showRewardToast(`✓ ${t(res.reward.labelKey)}`);
          syncEngineLoadout();
          refreshLobbyUI();
          if (lastHud) {
            lastHud.equippedBallId = store.state.equippedBall;
            updateGameHud(lastHud);
          }
          renderSeasonPassModal();
        }
      });
    }

    list.appendChild(tr);
  });

  // Render Live Events & Seasonal XP Quests below the track
  const smHeading = document.createElement('div');
  smHeading.style.cssText = 'color:#ffd84d;font-weight:900;font-size:0.82rem;margin:10px 4px 4px;';
  smHeading.textContent = t('seasonMissionsHeading');
  list.appendChild(smHeading);

  (store.state.seasonalMissions || []).forEach((sm) => {
    const ready = !sm.claimed && sm.progress >= sm.target;
    const row = document.createElement('div');
    row.className = 'egy-proto-card';
    row.innerHTML = `
      <div class="egy-pc-ico-wrap"><img src="${sm.icon}" alt="" /></div>
      <div class="egy-pc-info">
        <div class="egy-pc-title">${t(sm.titleKey)}</div>
        <div class="egy-pc-desc">${sm.progress} / ${sm.target} • +${sm.xpReward} XP</div>
      </div>
      <div class="egy-pc-action">
        <button class="egy-proto-btn ${ready ? 'buy' : 'locked'}" type="button" ${!ready ? 'disabled' : ''}>
          ${sm.claimed ? t('seasonClaimedLbl') : `+${sm.xpReward} XP`}
        </button>
      </div>
    `;
    const btn = row.querySelector('button');
    if (ready) {
      btn.addEventListener('click', () => {
        const res = store.claimSeasonalMission(sm.id);
        if (res) {
          sound.playGiftOpen();
          showRewardToast(`+${res.xpReward} Season XP`);
          renderSeasonPassModal();
        }
      });
    }
    list.appendChild(row);
  });

  LIVE_EVENTS_CONFIG.forEach((ev) => {
    const row = document.createElement('div');
    row.className = 'egy-proto-card is-active';
    row.innerHTML = `
      <div class="egy-pc-ico-wrap"><img src="${ev.icon}" alt="" /></div>
      <div class="egy-pc-info">
        <div class="egy-pc-title">${t(ev.titleKey)} <span class="egy-mini-tag season">${ev.bonusTag}</span></div>
        <div class="egy-pc-desc">${t(ev.descKey)}</div>
      </div>
    `;
    list.appendChild(row);
  });
}

// ==================== KINGDOM WORLD — THIRD-PERSON PLAYABLE CITY CONTROLLER ====================
function refreshCityHud() {
  const s = store.state;
  const coinsEl = document.getElementById('city-coins-val');
  const gemsEl = document.getElementById('city-gems-val');
  const energyEl = document.getElementById('city-energy-val');
  const lvEl = document.getElementById('city-player-lv');
  const avEl = document.getElementById('city-avatar-img');
  if (coinsEl) coinsEl.textContent = (s.coins || 0).toLocaleString();
  if (gemsEl) gemsEl.textContent = (s.diamonds || 0).toLocaleString();
  if (energyEl) energyEl.textContent = `${s.lives !== undefined ? s.lives : 5}/5`;
  if (lvEl) lvEl.textContent = String(s.currentLevel || 1);
  if (avEl) {
    const heroSpec = HERO_CATALOG.find((h) => h.id === s.equippedHero) || HERO_CATALOG[0];
    avEl.src = heroSpec.icon;
  }
}

function setCityNavActive(navKey) {
  document.querySelectorAll('#city-bottom-nav .city-nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.citynav === navKey);
  });
}

function updateCityProximityUI(nearest) {
  activeCityNearest = nearest || null;
  const promptEl = document.getElementById('city-interact-prompt');
  if (!promptEl) return;
  if (!nearest || (cityEngine && cityEngine.buildMode)) {
    promptEl.classList.add('hidden');
    return;
  }
  const icoEl = document.getElementById('city-ip-icon');
  const nameEl = document.getElementById('city-ip-name');
  const lvEl = document.getElementById('city-ip-lv');
  if (icoEl) icoEl.src = nearest.spec.icon;
  if (nameEl) nameEl.textContent = t(nearest.spec.nameKey);
  if (lvEl) lvEl.textContent = `Lv ${nearest.building.level || 1}`;
  promptEl.classList.remove('hidden');
}

let activeCityBuildCat = 'all';

function updateCityTimeIcon() {
  const btn = document.getElementById('btn-city-time');
  if (!btn) return;
  const mode = store.getCityState().timeOfDay || 'day';
  btn.textContent = mode === 'night' ? '🌙' : mode === 'sunset' ? '🌅' : '☀️';
}

function updateCityBuildUI(preview, isBuildMode) {
  const buildPanel = document.getElementById('city-build-panel');
  const previewActions = document.getElementById('city-preview-actions');
  const buildBanner = document.getElementById('city-build-banner');
  const statusTxt = document.getElementById('city-build-status-txt');
  const confirmBtn = document.getElementById('btn-city-confirm');
  const joyZone = document.getElementById('city-joystick-zone');
  const orbitChip = document.getElementById('city-orbit-chip');

  if (buildPanel) buildPanel.classList.toggle('hidden', !isBuildMode);
  if (buildBanner) buildBanner.classList.toggle('hidden', !isBuildMode);
  if (joyZone) joyZone.classList.toggle('hidden', Boolean(isBuildMode));
  if (orbitChip) orbitChip.classList.toggle('hidden', Boolean(isBuildMode));
  setCityNavActive(isBuildMode ? 'build' : 'explore');

  if (!isBuildMode) {
    if (previewActions) previewActions.classList.add('hidden');
    updateCityProximityUI(activeCityNearest);
    return;
  }

  updateCityProximityUI(null);
  if (!preview) {
    if (previewActions) previewActions.classList.add('hidden');
    if (buildBanner) buildBanner.classList.remove('is-valid', 'is-invalid');
    if (statusTxt) statusTxt.textContent = t('cityBuildHint');
    document.querySelectorAll('#city-build-catalog .city-cat-card').forEach((c) => c.classList.remove('selected'));
    return;
  }

  if (previewActions) previewActions.classList.remove('hidden');
  document.querySelectorAll('#city-build-catalog .city-cat-card').forEach((c) => {
    c.classList.toggle('selected', preview.mode === 'new' && c.dataset.bldtype === preview.type);
  });

  const spec = getBuildingSpec(preview.type);
  let canAfford = true;
  if (preview.mode === 'new' && !preview.fromInventory && spec) {
    const cur = spec.costCurrency === 'diamonds' ? 'diamonds' : 'coins';
    canAfford = (store.state[cur] || 0) >= (spec.cost || 0);
  }
  const canConfirm = Boolean(preview.valid && canAfford);

  if (confirmBtn) confirmBtn.disabled = !canConfirm;
  if (buildBanner) {
    buildBanner.classList.toggle('is-valid', canConfirm);
    buildBanner.classList.toggle('is-invalid', !canConfirm);
  }
  if (statusTxt) {
    if (!preview.valid) {
      statusTxt.textContent =
        preview.reason === 'locked_or_out_of_bounds'
          ? t('cityBuildInvalidLocked')
          : t('cityBuildInvalidOverlap');
    } else if (!canAfford) {
      statusTxt.textContent = t('cityBuildInsufficient');
    } else {
      statusTxt.textContent = t('cityBuildValid');
    }
  }
}

function renderCityBuildCatalog() {
  const el = document.getElementById('city-build-catalog');
  if (!el) return;
  el.innerHTML = '';
  const city = store.getCityState();
  const invTabBtn = document.getElementById('btn-city-tab-inv');
  if (invTabBtn) {
    const invCount = (city.inventory || []).length;
    invTabBtn.textContent = invCount > 0 ? `${t('cityTabInventory')} (${invCount})` : t('cityTabInventory');
  }
  document.querySelectorAll('#city-build-tabs .city-btab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.bcat === activeCityBuildCat);
  });

  const activePreview = cityEngine ? cityEngine.getPreviewState() : null;

  if (activeCityBuildCat === 'inventory') {
    const counts = new Map();
    (city.inventory || []).forEach((item) => {
      counts.set(item.type, (counts.get(item.type) || 0) + 1);
    });
    if (counts.size === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'color:#e8f1ff;font-size:0.75rem;font-weight:700;padding:12px;text-align:center;width:100%;';
      empty.textContent = t('cityInventoryEmpty');
      el.appendChild(empty);
      return;
    }
    counts.forEach((cnt, type) => {
      const spec = getBuildingSpec(type);
      if (!spec) return;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `city-cat-card ${activePreview && activePreview.fromInventory && activePreview.type === type ? 'selected' : ''}`;
      card.dataset.bldtype = type;
      card.innerHTML = `
        <img src="${spec.icon}" alt="" />
        <span class="city-cat-name">${t(spec.nameKey)} ×${cnt}</span>
        <span class="city-cat-price" style="background:#12a86b;color:#fff;">${t('cityFreeFromInv')}</span>
      `;
      card.addEventListener('click', () => {
        sound.playButton();
        const ce = ensureCityEngine();
        ce.startNewPlacement(type, { fromInventory: true });
      });
      el.appendChild(card);
    });
    return;
  }

  BUILD_CATALOG_ORDER.forEach((type) => {
    const spec = getBuildingSpec(type);
    if (!spec) return;
    if (activeCityBuildCat !== 'all' && spec.category !== activeCityBuildCat) return;
    const isGems = spec.costCurrency === 'diamonds';
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `city-cat-card ${activePreview && activePreview.mode === 'new' && !activePreview.fromInventory && activePreview.type === type ? 'selected' : ''}`;
    card.dataset.bldtype = type;
    card.innerHTML = `
      <img src="${spec.icon}" alt="" />
      <span class="city-cat-name">${t(spec.nameKey)}</span>
      <span class="city-cat-price ${isGems ? 'gems' : ''}">${isGems ? '💎' : '🪙'} ${spec.cost}</span>
    `;
    card.addEventListener('click', () => {
      sound.playButton();
      const ce = ensureCityEngine();
      ce.startNewPlacement(type, { fromInventory: false });
    });
    el.appendChild(card);
  });
}

function confirmCityPreview() {
  if (!cityEngine) return { ok: false, reason: 'no_engine' };
  const pv = cityEngine.getPreviewState();
  if (!pv) return { ok: false, reason: 'no_preview' };

  if (pv.mode === 'new') {
    const res = store.placeCityBuilding({
      type: pv.type,
      x: pv.x,
      z: pv.z,
      rotation: pv.rotation,
      extraObstacles: pv.extraObstacles,
      fromInventory: Boolean(pv.fromInventory),
    });
    if (!res.ok) {
      sound.playLoseJingle();
      updateCityBuildUI(cityEngine.getPreviewState(), cityEngine.buildMode);
      return res;
    }
    sound.playGiftOpen();
    cityEngine.cancelPreview();
    cityEngine.syncCityState(store.getCityState(), store.state.equippedLionCosmetic);
    cityEngine.triggerBurstEffect(res.building.x, res.building.z, 0.9);
    const spec = getBuildingSpec(res.building.type);
    showRewardToast(t('cityBuildPlacedToast', { name: spec ? t(spec.nameKey) : res.building.type }));
    refreshLobbyUI();
    renderCityBuildCatalog();
    return res;
  }

  // Move & rotate existing building (zero currency cost)
  const res = store.moveCityBuilding({
    id: pv.buildingId,
    x: pv.x,
    z: pv.z,
    rotation: pv.rotation,
    extraObstacles: pv.extraObstacles,
  });
  if (!res.ok) {
    sound.playLoseJingle();
    updateCityBuildUI(cityEngine.getPreviewState(), cityEngine.buildMode);
    return res;
  }
  sound.playGiftOpen();
  cityEngine.cancelPreview();
  cityEngine.syncCityState(store.getCityState(), store.state.equippedLionCosmetic);
  cityEngine.triggerBurstEffect(res.building.x, res.building.z, 0.9);
  showRewardToast(t('cityBuildMovedToast'));
  return res;
}

function closeCityBuildingModal() {
  activeCityBuildingId = null;
  if (modalCityBuilding) modalCityBuilding.classList.add('hidden');
}

function renderCityBuildingModal(buildingId) {
  if (!modalCityBuilding) return;
  const city = store.getCityState();
  const bld = city.buildings.find((b) => b.id === buildingId);
  if (!bld) {
    closeCityBuildingModal();
    return;
  }
  const spec = getBuildingSpec(bld.type);
  if (!spec) return;

  activeCityBuildingId = bld.id;
  document.getElementById('city-bm-icon').src = spec.icon;
  document.getElementById('city-bm-title').textContent = t(spec.nameKey);
  document.getElementById('city-bm-lv').textContent = `Lv ${bld.level} / ${spec.maxLevel || 1}`;
  document.getElementById('city-bm-desc').textContent = t(spec.descKey);

  const dynEl = document.getElementById('city-bm-dynamic');
  const actEl = document.getElementById('city-bm-actions');
  dynEl.innerHTML = '';
  actEl.innerHTML = '';

  // 1. Gold Mine / Gem Temple / Villa / Bazaar Production & Countdown Timer Card
  const yieldRate = getBuildingYieldRate(bld.type, bld.level);
  if (yieldRate) {
    const pending = store.getPendingBuildingYield(bld.id);
    const isGems = yieldRate.currency === 'diamonds';
    const curUnit = isGems ? t('cityGemUnit') : t('cityGoldUnit');
    const timerTxt = pending.accrued >= pending.cap
      ? t('cityStorageFull')
      : `⏱️ ${t('cityNextInSec', { s: pending.nextUnitSec })}`;
    const card = document.createElement('div');
    card.className = 'city-bs-card';
    card.innerHTML = `
      <div>
        <b>${isGems ? '💎' : '🪙'} ${pending.accrued} / ${pending.cap} ${curUnit}</b>
        <small>+${pending.perMin} ${curUnit} ${t('cityRatePerMin')} • ${timerTxt}</small>
      </div>
      <button class="city-bs-mini-btn ${isGems ? 'gems' : ''}" id="btn-city-collect-yield" type="button" ${pending.accrued <= 0 ? 'disabled' : ''}>
        ${pending.accrued > 0 ? t('cityCollectBtn') : t('cityNothingReadyLbl')}
      </button>
    `;
    dynEl.appendChild(card);
    const colBtn = card.querySelector('#btn-city-collect-yield');
    if (colBtn) {
      colBtn.addEventListener('click', () => {
        const res = store.collectBuildingYield(bld.id);
        if (res.ok) {
          sound.playCoin();
          if (cityEngine) cityEngine.triggerBurstEffect(bld.x, bld.z, 1.3);
          showRewardToast(t('cityCollectedToast', { n: res.amount, cur: curUnit }));
          refreshLobbyUI();
          renderCityBuildingModal(bld.id);
        }
      });
    }
  }

  // 2. Royal Palace: All 4 Expansion Territories + Kingdom Architectural Visual Styles!
  if (spec.actionType === 'palace') {
    CITY_LAND_ZONES.filter((z) => !z.unlockedByDefault).forEach((zone) => {
      const isUnlocked = city.unlockedZones.includes(zone.id);
      const isGems = zone.costCurrency === 'diamonds';
      const canPrimary = (store.state[isGems ? 'diamonds' : 'coins'] || 0) >= zone.cost;
      const card = document.createElement('div');
      card.className = 'city-bs-card';
      const btnId = zone.id === 'east_oasis' ? 'btn-city-unlock-east' : `btn-city-unlock-${zone.id}`;
      card.innerHTML = `
        <div>
          <b>${t(zone.nameKey)}</b>
          <small>${isUnlocked ? t('cityLandUnlockedLbl') : `${t('cityBuildingsCountLbl')}: ${city.buildings.length}`}</small>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;">
          <button class="city-bs-mini-btn ${isGems ? 'gems' : ''}" id="${btnId}" type="button" ${isUnlocked || !canPrimary ? 'disabled' : ''}>
            ${isUnlocked ? t('cityLandUnlockedLbl') : `${isGems ? '💎' : '🪙'} ${zone.cost.toLocaleString()}`}
          </button>
          ${!isUnlocked && zone.altGoldCost ? `
            <button class="city-bs-mini-btn" data-unlock-gold="${zone.id}" type="button" ${(store.state.coins || 0) < zone.altGoldCost ? 'disabled' : ''}>
              🪙 ${zone.altGoldCost.toLocaleString()}
            </button>
          ` : ''}
        </div>
      `;
      dynEl.appendChild(card);

      const unlBtn = card.querySelector(`#${btnId}`);
      if (unlBtn && !isUnlocked) {
        unlBtn.addEventListener('click', () => {
          const res = store.unlockCityLandZone(zone.id);
          if (res.ok) {
            sound.playWinFanfare();
            if (cityEngine) {
              cityEngine.syncCityState(store.getCityState(), store.state.equippedLionCosmetic);
              cityEngine.triggerBurstEffect((zone.minX + zone.maxX) * 0.5, (zone.minZ + zone.maxZ) * 0.5, 1.2);
            }
            showRewardToast(t('cityLandUnlockedToast'));
            refreshLobbyUI();
            renderCityBuildingModal(bld.id);
          }
        });
      }
      const altBtn = card.querySelector(`[data-unlock-gold="${zone.id}"]`);
      if (altBtn) {
        altBtn.addEventListener('click', () => {
          const res = store.unlockCityLandZone(zone.id, 'coins');
          if (res.ok) {
            sound.playWinFanfare();
            if (cityEngine) {
              cityEngine.syncCityState(store.getCityState(), store.state.equippedLionCosmetic);
            }
            showRewardToast(t('cityLandUnlockedToast'));
            refreshLobbyUI();
            renderCityBuildingModal(bld.id);
          }
        });
      }
    });

    // Kingdom Architectural Style Switcher
    const styleCard = document.createElement('div');
    styleCard.className = 'city-bs-card';
    styleCard.style.flexDirection = 'column';
    styleCard.style.alignItems = 'stretch';
    styleCard.innerHTML = `
      <b>${t('cityStyleTitle')}</b>
      <div class="city-style-pills">
        ${CITY_VISUAL_STYLES.map((st) => {
          const owned = (city.unlockedStyles || ['sandstone_classic']).includes(st.id);
          const active = city.visualStyle === st.id;
          const price = owned ? (active ? '✓' : '') : (st.costCurrency === 'diamonds' ? `💎${st.cost}` : `🪙${st.cost}`);
          return `<button class="city-style-btn ${active ? 'active' : ''}" data-city-style="${st.id}" type="button">${t(st.nameKey)} ${price}</button>`;
        }).join('')}
      </div>
    `;
    dynEl.appendChild(styleCard);
    styleCard.querySelectorAll('[data-city-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = store.unlockOrSelectCityStyle(btn.dataset.cityStyle);
        if (res.ok) {
          sound.playUnlockFanfare();
          if (cityEngine) cityEngine.syncCityState(store.getCityState(), store.state.equippedLionCosmetic);
          refreshLobbyUI();
          renderCityBuildingModal(bld.id);
        } else {
          sound.playLoseJingle();
        }
      });
    });
  }

  // 3. Cannon Workshop: Direct integration with Cannon Upgrades & Smash Arena!
  if (spec.actionType === 'cannon_workshop') {
    const card = document.createElement('div');
    card.className = 'city-bs-card';
    card.innerHTML = `
      <div>
        <b>${t('cityOpenCannonShop')}</b>
        <small>${t('cannonLvlTag')} ${store.getActiveLoadout().cannonLevel}</small>
      </div>
      <button class="city-bs-mini-btn blue" id="btn-workshop-cannons" type="button">${t('btnCannonUpgrade')}</button>
    `;
    dynEl.appendChild(card);
    card.querySelector('#btn-workshop-cannons').addEventListener('click', () => {
      closeCityBuildingModal();
      openProtoModal(modalCannonUpgrade, renderCannonUpgradeModal);
    });

    const arenaCard = document.createElement('div');
    arenaCard.className = 'city-bs-card';
    arenaCard.innerHTML = `
      <div>
        <b>${t('cityLaunchArenaBtn')}</b>
        <small>${t('levelLabel')} ${store.state.currentLevel}</small>
      </div>
      <button class="city-bs-mini-btn" id="btn-workshop-arena" type="button">${t('playBtn')}</button>
    `;
    dynEl.appendChild(arenaCard);
    arenaCard.querySelector('#btn-workshop-arena').addEventListener('click', () => {
      closeCityBuildingModal();
      startLevel(store.state.currentLevel);
    });
  }

  // 4. Hero Academy: Direct integration with Pharaoh Lion Level & all 5 Outfits!
  if (spec.actionType === 'hero_academy') {
    const activeOutfit = getLionOutfitSpec(store.state.equippedLionCosmetic || 'pharaoh_default');
    const card = document.createElement('div');
    card.className = 'city-bs-card';
    card.innerHTML = `
      <div>
        <b>${t('cityOpenHeroCosmetics')}</b>
        <small>${t(activeOutfit.nameKey)} • Lv ${store.state.lionLevel || 1}</small>
      </div>
      <button class="city-bs-mini-btn blue" id="btn-academy-char" type="button">${t('btnCharUpgrade')}</button>
    `;
    dynEl.appendChild(card);
    card.querySelector('#btn-academy-char').addEventListener('click', () => {
      closeCityBuildingModal();
      openProtoModal(modalCharUpgrade, renderCharUpgradeModal);
    });
  }

  // 5. Festival Pavilion: Direct gateway to Season Pass & Live Events!
  if (spec.actionType === 'festival_pavilion') {
    const card = document.createElement('div');
    card.className = 'city-bs-card';
    card.innerHTML = `
      <div>
        <b>${t('seasonTitle')}</b>
        <small>${store.state.seasonXp || 0} XP</small>
      </div>
      <button class="city-bs-mini-btn gems" id="btn-festival-season" type="button">${t('cityOpenEventsBtn')}</button>
    `;
    dynEl.appendChild(card);
    card.querySelector('#btn-festival-season').addEventListener('click', () => {
      closeCityBuildingModal();
      openProtoModal(modalSeasonPass, renderSeasonPassModal);
    });
  }

  // Primary Action Row: Upgrade (Gold) + Move & Rotate + Stash (for removable items)
  const upgCost = getBuildingUpgradeCost(bld.type, bld.level);
  const upgBtn = document.createElement('button');
  upgBtn.type = 'button';
  upgBtn.id = 'btn-city-upgrade-bld';
  upgBtn.className = 'city-bs-act upgrade';
  if (!upgCost) {
    upgBtn.disabled = true;
    upgBtn.textContent = t('cityMaxLevelLbl');
  } else {
    const cur = upgCost.currency === 'diamonds' ? 'diamonds' : 'coins';
    const canAfford = (store.state[cur] || 0) >= upgCost.amount;
    upgBtn.disabled = !canAfford;
    upgBtn.textContent = `${t('cityUpgradeBtn')} ${cur === 'diamonds' ? '💎' : '🪙'} ${upgCost.amount.toLocaleString()}`;
    upgBtn.addEventListener('click', () => {
      const res = store.upgradeCityBuilding(bld.id);
      if (res.ok) {
        sound.playUnlockFanfare();
        if (cityEngine) {
          cityEngine.syncCityState(store.getCityState(), store.state.equippedLionCosmetic);
          cityEngine.triggerBurstEffect(bld.x, bld.z, 1.4);
        }
        showRewardToast(t('cityUpgradedToast', { lv: res.building.level }));
        refreshLobbyUI();
        renderCityBuildingModal(bld.id);
      }
    });
  }
  actEl.appendChild(upgBtn);

  const moveBtn = document.createElement('button');
  moveBtn.type = 'button';
  moveBtn.id = 'btn-city-move-bld';
  moveBtn.className = 'city-bs-act move';
  moveBtn.textContent = `✥ ${t('cityMoveBtn')}`;
  moveBtn.addEventListener('click', () => {
    sound.playButton();
    closeCityBuildingModal();
    const ce = ensureCityEngine();
    ce.startMoveBuilding(bld.id);
  });
  actEl.appendChild(moveBtn);

  if (spec.removable) {
    const stashBtn = document.createElement('button');
    stashBtn.type = 'button';
    stashBtn.id = 'btn-city-stash-bld';
    stashBtn.className = 'city-bs-act stash';
    stashBtn.textContent = `📦 ${t('cityStashBtn')}`;
    stashBtn.addEventListener('click', () => {
      const res = store.storeCityBuilding(bld.id);
      if (res.ok) {
        sound.playButton();
        closeCityBuildingModal();
        if (cityEngine) cityEngine.syncCityState(store.getCityState(), store.state.equippedLionCosmetic);
        showRewardToast(t('cityStashedToast'));
        renderCityBuildCatalog();
      }
    });
    actEl.appendChild(stashBtn);
  }

  modalCityBuilding.classList.remove('hidden');
}

function openCityBuildingModal(buildingId) {
  sound.playButton();
  renderCityBuildingModal(buildingId);
}

let inspectedCityBuildingId = null;

function updateCityInspectUI(info) {
  const bar = document.getElementById('city-inspect-bar');
  const joy = document.getElementById('city-joystick-zone');
  const prompt = document.getElementById('city-interact-prompt');
  const orbitChip = document.getElementById('city-orbit-chip');
  if (!bar) return;
  if (!info || !info.building || !info.spec) {
    inspectedCityBuildingId = null;
    bar.classList.add('hidden');
    if (joy && (!cityEngine || !cityEngine.buildMode)) joy.classList.remove('hidden');
    if (orbitChip && (!cityEngine || !cityEngine.buildMode)) orbitChip.classList.remove('hidden');
    return;
  }
  const { building, spec } = info;
  inspectedCityBuildingId = building.id;
  const ico = document.getElementById('city-ins-icon');
  const name = document.getElementById('city-ins-name');
  const lv = document.getElementById('city-ins-lv');
  const desc = document.getElementById('city-ins-desc');
  const moveBtn = document.getElementById('btn-inspect-move');
  if (ico && spec.icon) ico.src = spec.icon;
  if (name) name.textContent = t(spec.nameKey);
  if (lv) lv.textContent = `Lv ${building.level || 1}`;
  if (desc) {
    if (spec.yieldPerMinBase) {
      const rate = Math.round(spec.yieldPerMinBase * (1 + ((building.level || 1) - 1) * 0.45));
      const unit = spec.yieldCurrency === 'diamonds' ? t('cityGemUnit') : t('cityGoldUnit');
      desc.textContent = `${rate} ${unit} ${t('cityRatePerMin')}`;
    } else {
      desc.textContent = t(spec.descKey);
    }
  }
  if (moveBtn) moveBtn.classList.toggle('hidden', !spec.movable);
  if (joy) joy.classList.add('hidden');
  if (prompt) prompt.classList.add('hidden');
  if (orbitChip) orbitChip.classList.add('hidden');
  bar.classList.remove('hidden');
}

function ensureCityEngine() {
  if (cityEngine) return cityEngine;
  cityEngine = new CityEngine(cityWebglContainer, {
    onProximityChange: (nearest) => updateCityProximityUI(nearest),
    onInteractTrigger: (nearest) => {
      if (nearest && nearest.building) openCityBuildingModal(nearest.building.id);
    },
    onBuildPreviewChange: (preview, isBuildMode) => updateCityBuildUI(preview, isBuildMode),
    onInspectChange: (info) => updateCityInspectUI(info),
    onPlayerPosSave: (x, z, yaw) => store.saveCityPlayerPos(x, z, yaw),
  });
  return cityEngine;
}

function openCityScreen() {
  sound.playButton();
  if (modalWelcome) modalWelcome.classList.add('hidden');
  closeAllPanels();
  updateCityTimeIcon();
  showScreen('city');
}

function initCityJoystick() {
  const zone = document.getElementById('city-joystick-zone');
  const knob = document.getElementById('city-joy-knob');
  if (!zone || !knob) return;

  let activePid = null;
  let originX = 0;
  let originY = 0;
  const maxR = 36;

  const updateStick = (clientX, clientY) => {
    const dx = clientX - originX;
    const dy = clientY - originY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0.01 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0.01 ? Math.sin(ang) * clamped : 0;
    knob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
    if (cityEngine) {
      // Invert Y so dragging UP gives +1 forward!
      cityEngine.setJoystickVector(kx / maxR, -ky / maxR);
    }
  };

  const resetStick = () => {
    activePid = null;
    knob.style.transform = 'translate3d(0, 0, 0)';
    if (cityEngine) cityEngine.setJoystickVector(0, 0);
  };

  zone.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (activePid !== null) return;
    activePid = e.pointerId;
    const rect = zone.getBoundingClientRect();
    originX = rect.left + rect.width * 0.5;
    originY = rect.top + rect.height * 0.5;
    try {
      zone.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events without capture
    }
    updateStick(e.clientX, e.clientY);
  });

  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePid) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  });

  zone.addEventListener('pointerup', (e) => {
    if (e.pointerId !== activePid) return;
    e.stopPropagation();
    resetStick();
  });

  zone.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== activePid) return;
    resetStick();
  });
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

  const spinWheelBtn = document.getElementById('btn-spin-streakwheel');
  if (spinWheelBtn) {
    spinWheelBtn.addEventListener('click', () => {
      if (!goldenWheelCtrl || goldenWheelCtrl.spinning) return;
      const isFree = store.canFreeWheelSpin();
      if (!isFree && store.state.coins < 150) {
        sound.playLoseJingle();
        showRewardToast(`🪙 ${store.state.coins}/150`);
        return;
      }
      sound.playButton();
      spinWheelBtn.disabled = true;
      spinWheelBtn.textContent = t('spinWheelSpinning');
      const burstEl = document.getElementById('wheel-result-burst');
      if (burstEl) burstEl.classList.add('hidden');

      goldenWheelCtrl.spin(
        () => sound.playButton(),
        (prize) => {
          const res = store.claimWheelSpinReward(prize, isFree ? 0 : 150);
          if (res.ok) {
            sound.playWinFanfare();
            const isAr = (store.state.lang || 'ar') === 'ar';
            const prizeLabel = isAr ? prize.labelAr : prize.labelEn;
            if (burstEl) {
              burstEl.textContent = `🎉 ${prizeLabel}`;
              burstEl.classList.remove('hidden');
            }
            const frameRect = appFrame.getBoundingClientRect();
            const r = spinWheelBtn.getBoundingClientRect();
            const flyIco = prize.kind === 'diamonds' ? './assets/icons/icon_diamond.png' : './assets/icons/ico_coin.png';
            spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top, 12, flyIco);
            showRewardToast(`🎡 ${prizeLabel}`);
            refreshLobbyUI();
            renderStreakWheel();
          }
          spinWheelBtn.disabled = false;
          spinWheelBtn.textContent = store.canFreeWheelSpin() ? t('spinWheelFree') : t('spinWheelPaid');
        }
      );
    });
  }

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
  document.getElementById('btn-prelevel-play').addEventListener('click', (e) => {
    if (e.currentTarget.dataset.action === 'refill-hearts') {
      const arcStr = getArcadeStrings(store.state.lang || 'ar');
      const res = store.refillHeartsWithGold(250);
      if (res.ok) {
        sound.playGiftOpen();
        showRewardToast(arcStr.heartsRefilled);
        refreshLobbyUI();
        openPreLevelModal(prelevelTargetId, true);
      } else {
        showRewardToast(arcStr.needGoldHearts);
      }
      return;
    }
    startLevel(prelevelTargetId, prelevelSelectedBooster);
  });

  const langQuickBtn = document.getElementById('btn-lang-quick');
  if (langQuickBtn) langQuickBtn.addEventListener('click', () => openSettingsModal(false));

  document.getElementById('btn-open-daily').addEventListener('click', openDailyGiftModal);
  document.getElementById('btn-open-missions').addEventListener('click', openMissionsModal);
  document.getElementById('btn-open-profile').addEventListener('click', openProfileModal);
  document.getElementById('btn-lobby-settings').addEventListener('click', () => openSettingsModal(false));
  document.getElementById('btn-coins-quick').addEventListener('click', () => {
    sound.playButton();
    shopSubTab = 'bundles';
    openTab('shop');
  });
  if (livesPillBtn) {
    livesPillBtn.addEventListener('click', () => {
      sound.playButton();
      const hs = store.getHeartStatus();
      if (hs.isFull || hs.isInfinite) {
        showRewardToast(hs.isInfinite ? `❤️ ∞ ${hs.formattedTimer}` : t('heartsFullToast'));
      } else {
        const res = store.refillHeartsWithGold(250);
        if (res.ok) {
          sound.playGiftOpen();
          showRewardToast(t('heartsRefilledToast'));
          refreshLobbyUI();
        } else {
          showRewardToast(`🪙 ${store.state.coins}/250`);
        }
      }
    });
  }
  if (diamondsPillBtn) {
    diamondsPillBtn.addEventListener('click', () => {
      sound.playButton();
      shopSubTab = 'bundles';
      openTab('shop');
    });
  }

  function openTab(tabName) {
    if (tabName === 'kingdom') {
      closeAllPanels();
      openCityScreen();
      return;
    }
    closeAllPanels();
    if (tabName === 'home') return;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    if (tabName === 'shop') renderShop();
    if (tabName === 'leaderboard') renderLeaderboard();
    if (tabName === 'team') renderTeamPanel();
    if (tabName === 'levels') {
      mapPageStart = Math.floor((store.state.currentLevel - 1) / 10) * 10 + 1;
      setCollectionView(collectionView);
    }
    if (panels[tabName]) panels[tabName].classList.remove('hidden');
  }
  openShopFromArcade = (sub = 'bundles') => {
    shopSubTab = sub;
    openTab('shop');
  };

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      if (btn.dataset.tab === 'levels') collectionView = 'cards';
      openTab(btn.dataset.tab);
    });
  });

  // Store -> Missions shortcut, Tournaments quick-event cards, Team back, and Collection quick cards
  const shopOpenMissionsBtn = document.getElementById('btn-shop-open-missions');
  if (shopOpenMissionsBtn) shopOpenMissionsBtn.addEventListener('click', openMissionsModal);

  const tournBoatBtn = document.getElementById('btn-tourn-boat');
  if (tournBoatBtn) tournBoatBtn.addEventListener('click', openBoatRaceModal);
  const tournTowerBtn = document.getElementById('btn-tourn-tower');
  if (tournTowerBtn) tournTowerBtn.addEventListener('click', openTowerTrapModal);
  const tournWheelBtn = document.getElementById('btn-tourn-wheel');
  if (tournWheelBtn) tournWheelBtn.addEventListener('click', openStreakWheelModal);
  const tournTeamBtn = document.getElementById('btn-tourn-team');
  if (tournTeamBtn) tournTeamBtn.addEventListener('click', () => { sound.playButton(); openTab('team'); });
  const teamBackBtn = document.getElementById('btn-team-back');
  if (teamBackBtn) teamBackBtn.addEventListener('click', () => { sound.playButton(); openTab('leaderboard'); });

  const colOutfitsBtn = document.getElementById('btn-col-outfits');
  if (colOutfitsBtn) colOutfitsBtn.addEventListener('click', () => openProtoModal(modalCharUpgrade, renderCharUpgradeModal));
  const colCannonsBtn = document.getElementById('btn-col-cannons');
  if (colCannonsBtn) colCannonsBtn.addEventListener('click', () => openProtoModal(modalCannonUpgrade, renderCannonUpgradeModal));
  const colBallsBtn = document.getElementById('btn-col-balls');
  if (colBallsBtn) colBallsBtn.addEventListener('click', () => openProtoModal(modalBalls, renderBallsModal));

  // Keep global Hearts regen/infinite timer ticking smoothly every second
  setInterval(() => {
    if (!screens.game.classList.contains('active')) {
      syncGlobalHeartsUI();
    }
  }, 1000);

  document.querySelectorAll('.shop-subtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      shopSubTab = btn.dataset.shoptab;
      renderShop();
    });
  });

  // Rankings Players | Teams Pill Switch + World | Egypt Folder Tabs
  document.querySelectorAll('.rs-pill-opt[data-lbmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      leaderboardMode = btn.dataset.lbmode;
      renderLeaderboard();
    });
  });

  document.querySelectorAll('.lb-tab[data-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      leaderboardScope = btn.dataset.scope;
      renderLeaderboard();
    });
  });

  // Team Tab Interactive Actions (View Teams Drawer, Request Lives, Send Message!)
  const teamViewBtn = document.getElementById('btn-team-view');
  const teamDrawer = document.getElementById('team-browser-drawer');
  if (teamViewBtn && teamDrawer) {
    teamViewBtn.addEventListener('click', () => {
      sound.playButton();
      teamDrawer.classList.toggle('hidden');
    });
  }

  const teamReqBtn = document.getElementById('btn-team-request');
  if (teamReqBtn) {
    teamReqBtn.addEventListener('click', () => {
      const heroSpec = HERO_CATALOG.find((h) => h.id === store.state.equippedHero) || HERO_CATALOG[0];
      if (store.requestTeamLives(t('heroName'), heroSpec.icon)) {
        sound.playGiftOpen();
        showRewardToast(t('teamReqSentToast'));
        renderTeamPanel();
        refreshLobbyUI();
      }
    });
  }

  const teamMsgBtn = document.getElementById('btn-team-message');
  const teamChatBar = document.getElementById('team-chat-bar');
  const teamChatInput = document.getElementById('team-chat-input');
  const teamChatSend = document.getElementById('btn-team-chat-send');
  const sendTeamChatNow = () => {
    if (!teamChatInput) return;
    const msg = teamChatInput.value.trim();
    if (!msg) return;
    const heroSpec = HERO_CATALOG.find((h) => h.id === store.state.equippedHero) || HERO_CATALOG[0];
    if (store.postTeamMessage(t('heroName'), heroSpec.icon, msg)) {
      sound.playButton();
      teamChatInput.value = '';
      teamChatBar.classList.add('hidden');
      renderTeamPanel();
    }
  };
  if (teamMsgBtn && teamChatBar) {
    teamMsgBtn.addEventListener('click', () => {
      sound.playButton();
      const willShow = teamChatBar.classList.contains('hidden');
      teamChatBar.classList.toggle('hidden', !willShow);
      if (willShow && teamChatInput) setTimeout(() => teamChatInput.focus(), 50);
    });
  }
  if (teamChatSend) teamChatSend.addEventListener('click', sendTeamChatNow);
  if (teamChatInput) {
    teamChatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendTeamChatNow();
    });
  }

  // Collection Cards <-> 1,000,000-Level Journey Map Switcher
  document.querySelectorAll('.rs-col-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      setCollectionView(btn.dataset.colview);
    });
  });

  const open1mBtn = document.getElementById('btn-open-1m-map');
  if (open1mBtn) {
    open1mBtn.addEventListener('click', () => {
      sound.playButton();
      setCollectionView('map');
    });
  }

  document.querySelectorAll('.rs-dest-card[data-jump-era]').forEach((card) => {
    card.addEventListener('click', () => {
      sound.playButton();
      mapPageStart = Number(card.dataset.jumpEra) || 1;
      setCollectionView('map');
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

  // Launch Power Gauge Events (Touch Slider, Track Drag & Quick +/- Buttons)
  const powerSliderEl = document.getElementById('launch-power-slider');
  const powerUpBtn = document.getElementById('btn-power-up');
  const powerDownBtn = document.getElementById('btn-power-down');
  const powerTrackWrap = document.getElementById('power-track-wrap');

  const applyPowerRatio = (ratio, showArc = true) => {
    const clamped = Math.max(0.35, Math.min(1.0, ratio));
    updatePowerHudUI(clamped);
    if (engine) {
      engine.setLaunchPower(clamped);
      if (showArc) engine.aimGroup.visible = true;
    }
  };

  if (powerSliderEl) {
    powerSliderEl.addEventListener('input', (e) => {
      e.stopPropagation();
      applyPowerRatio(Number(e.target.value) / 100, true);
    });
  }
  if (powerUpBtn) {
    powerUpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playButton();
      const cur = engine ? engine.getLaunchPower() : 0.78;
      applyPowerRatio(cur + 0.08, true);
    });
  }
  if (powerDownBtn) {
    powerDownBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playButton();
      const cur = engine ? engine.getLaunchPower() : 0.78;
      applyPowerRatio(cur - 0.08, true);
    });
  }
  if (powerTrackWrap) {
    let draggingPower = false;
    const setFromTrackY = (clientY) => {
      const r = powerTrackWrap.getBoundingClientRect();
      if (r.height <= 0) return;
      const u = 1 - Math.max(0, Math.min(1, (clientY - r.top) / r.height));
      applyPowerRatio(0.35 + u * 0.65, true);
    };
    powerTrackWrap.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      draggingPower = true;
      setFromTrackY(e.clientY);
    });
    window.addEventListener('pointermove', (e) => {
      if (!draggingPower) return;
      setFromTrackY(e.clientY);
    });
    window.addEventListener('pointerup', () => {
      draggingPower = false;
    });
  }

  const powerToggleBtn = document.getElementById('btn-power-toggle');
  const powerDockEl = document.getElementById('power-control-dock');
  if (powerToggleBtn && powerDockEl) {
    powerToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playButton();
      powerDockEl.classList.toggle('collapsed');
    });
  }

  const holdPeekBtn = document.getElementById('btn-hold-see-table');
  if (holdPeekBtn && modalLose) {
    const startPeek = (e) => {
      e.stopPropagation();
      modalLose.classList.add('peeking');
    };
    const endPeek = () => modalLose.classList.remove('peeking');
    holdPeekBtn.addEventListener('pointerdown', startPeek);
    holdPeekBtn.addEventListener('pointerup', endPeek);
    holdPeekBtn.addEventListener('pointerleave', endPeek);
    holdPeekBtn.addEventListener('pointercancel', endPeek);
    window.addEventListener('pointerup', endPeek);
  }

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
  const winReplayBtn = document.getElementById('btn-win-replay');
  if (winReplayBtn) {
    winReplayBtn.addEventListener('click', () => {
      startLevel(activeLevelId);
    });
  }
  document.getElementById('btn-win-home').addEventListener('click', () => {
    sound.playButton();
    modalWin.classList.add('hidden');
    showScreen('lobby');
  });

  document.getElementById('btn-buy-extra-balls').addEventListener('click', () => {
    if (store.spendCoins(200)) {
      sound.playCoin();
      modalLose.classList.add('hidden');
      if (engine) engine.addBonusBalls(3);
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

  // Visual Evolution Prototype Controls (Lv 86 Quick Play, Season 1, Character, Cannon, Balls)
  const protoLv86Btn = document.getElementById('btn-proto-lv86');
  if (protoLv86Btn) protoLv86Btn.addEventListener('click', () => startLevel(86));

  const openSeasonBtn = document.getElementById('btn-open-season');
  if (openSeasonBtn) openSeasonBtn.addEventListener('click', () => openProtoModal(modalSeasonPass, renderSeasonPassModal));

  const hudCharBtn = document.getElementById('btn-hud-char');
  if (hudCharBtn) hudCharBtn.addEventListener('click', (e) => { e.stopPropagation(); openProtoModal(modalCharUpgrade, renderCharUpgradeModal); });

  const hudCannonBtn = document.getElementById('btn-hud-cannon');
  if (hudCannonBtn) hudCannonBtn.addEventListener('click', (e) => { e.stopPropagation(); openProtoModal(modalCannonUpgrade, renderCannonUpgradeModal); });

  const hudBallsBtn = document.getElementById('btn-hud-balls');
  if (hudBallsBtn) hudBallsBtn.addEventListener('click', (e) => { e.stopPropagation(); openProtoModal(modalBalls, renderBallsModal); });

  const closeCharBtn = document.getElementById('btn-close-char-upgrade');
  if (closeCharBtn) closeCharBtn.addEventListener('click', () => closeProtoModal(modalCharUpgrade));
  const closeCannonBtn = document.getElementById('btn-close-cannon-upgrade');
  if (closeCannonBtn) closeCannonBtn.addEventListener('click', () => closeProtoModal(modalCannonUpgrade));
  const closeBallsBtn = document.getElementById('btn-close-balls');
  if (closeBallsBtn) closeBallsBtn.addEventListener('click', () => closeProtoModal(modalBalls));
  const closeSeasonBtn = document.getElementById('btn-close-season');
  if (closeSeasonBtn) closeSeasonBtn.addEventListener('click', () => closeProtoModal(modalSeasonPass));

  // Kingdom World — Third-Person Playable City UI bindings
  const openKingdomBtn = document.getElementById('btn-open-kingdom');
  if (openKingdomBtn) openKingdomBtn.addEventListener('click', openCityScreen);

  const cityProfileBtn = document.getElementById('btn-city-profile');
  if (cityProfileBtn) cityProfileBtn.addEventListener('click', openProfileModal);

  const citySettingsBtn = document.getElementById('btn-city-settings');
  if (citySettingsBtn) citySettingsBtn.addEventListener('click', () => openSettingsModal(false));

  const cityZoomBtn = document.getElementById('btn-city-zoom');
  if (cityZoomBtn) {
    cityZoomBtn.addEventListener('click', () => {
      sound.playButton();
      if (cityEngine) {
        const idx = cityEngine.cycleCameraZoom();
        const isAr = (store.state.lang || 'ar') === 'ar';
        const labels = isAr ? ['كاميرا قريبة', 'منظر متوازن', 'بانوراما المملكة'] : ['Close View', 'Balanced View', 'Kingdom Panorama'];
        showRewardToast(labels[idx] || labels[1]);
      }
    });
  }

  const insDetailsBtn = document.getElementById('btn-inspect-details');
  if (insDetailsBtn) {
    insDetailsBtn.addEventListener('click', () => {
      if (inspectedCityBuildingId) openCityBuildingModal(inspectedCityBuildingId);
    });
  }

  const insMoveBtn = document.getElementById('btn-inspect-move');
  if (insMoveBtn) {
    insMoveBtn.addEventListener('click', () => {
      const id = inspectedCityBuildingId;
      if (!id || !cityEngine) return;
      sound.playButton();
      cityEngine.exitInspection();
      cityEngine.startMoveBuilding(id);
    });
  }

  const insBackBtn = document.getElementById('btn-inspect-back');
  if (insBackBtn) {
    insBackBtn.addEventListener('click', () => {
      sound.playButton();
      if (cityEngine) cityEngine.exitInspection();
    });
  }

  const cityTimeBtn = document.getElementById('btn-city-time');
  if (cityTimeBtn) {
    updateCityTimeIcon();
    cityTimeBtn.addEventListener('click', () => {
      sound.playButton();
      const next = store.cycleCityTimeOfDay();
      if (cityEngine) cityEngine.setTimeOfDay(next);
      updateCityTimeIcon();
      const lbl = next === 'night' ? t('cityTimeNight') : next === 'sunset' ? t('cityTimeSunset') : t('cityTimeDay');
      showRewardToast(lbl);
    });
  }

  document.querySelectorAll('#missions-subtabs .city-btab').forEach((tab) => {
    tab.addEventListener('click', () => {
      sound.playButton();
      activeMissionsTab = tab.dataset.mtab || 'daily';
      renderMissions();
    });
  });

  document.querySelectorAll('#city-build-tabs .city-btab').forEach((tab) => {
    tab.addEventListener('click', () => {
      sound.playButton();
      activeCityBuildCat = tab.dataset.bcat || 'all';
      renderCityBuildCatalog();
    });
  });

  const cityInteractBtn = document.getElementById('btn-city-interact');
  if (cityInteractBtn) {
    cityInteractBtn.addEventListener('click', () => {
      if (activeCityNearest && activeCityNearest.building) {
        openCityBuildingModal(activeCityNearest.building.id);
      }
    });
  }

  const closeCityBldBtn = document.getElementById('btn-close-city-building');
  if (closeCityBldBtn) {
    closeCityBldBtn.addEventListener('click', () => {
      sound.playButton();
      closeCityBuildingModal();
    });
  }

  const cityRotateBtn = document.getElementById('btn-city-rotate');
  if (cityRotateBtn) {
    cityRotateBtn.addEventListener('click', () => {
      sound.playButton();
      if (cityEngine) cityEngine.rotatePreview(Math.PI / 4);
    });
  }

  const cityConfirmBtn = document.getElementById('btn-city-confirm');
  if (cityConfirmBtn) {
    cityConfirmBtn.addEventListener('click', () => {
      confirmCityPreview();
    });
  }

  const cityCancelBtn = document.getElementById('btn-city-cancel');
  if (cityCancelBtn) {
    cityCancelBtn.addEventListener('click', () => {
      sound.playButton();
      if (cityEngine) cityEngine.cancelPreview();
    });
  }

  document.querySelectorAll('#city-bottom-nav .city-nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.citynav;
      sound.playButton();
      if (target === 'explore') {
        if (cityEngine) {
          cityEngine.exitInspection();
          cityEngine.setBuildMode(false);
        }
        setCityNavActive('explore');
      } else if (target === 'build') {
        const ce = ensureCityEngine();
        ce.exitInspection();
        ce.setBuildMode(!ce.buildMode);
        if (ce.buildMode) renderCityBuildCatalog();
      } else if (target === 'arena') {
        if (cityEngine) {
          cityEngine.exitInspection();
          cityEngine.setBuildMode(false);
        }
        startLevel(store.state.currentLevel);
      } else if (target === 'workshop') {
        if (cityEngine) {
          cityEngine.exitInspection();
          cityEngine.setBuildMode(false);
        }
        const workshopBld = store.getCityState().buildings.find((b) => b.type === 'cannon_workshop');
        if (workshopBld) openCityBuildingModal(workshopBld.id);
        else openProtoModal(modalCannonUpgrade, renderCannonUpgradeModal);
      } else if (target === 'lobby') {
        if (cityEngine) {
          cityEngine.exitInspection();
          cityEngine.setBuildMode(false);
        }
        showScreen('lobby');
      }
    });
  });

  document.querySelectorAll('#quality-picker-row [data-quality]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      store.setQualitySetting(btn.dataset.quality || 'auto');
      refreshSettingsButtons();
    });
  });

  // Milestone 12: Battery-conscious background pause & immediate state save
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      store.save();
      if (activeScreen === 'game' && engine) engine.setPaused(true);
      if (activeScreen === 'city' && cityEngine) cityEngine.stop();
    } else {
      if (activeScreen === 'city' && cityEngine) cityEngine.start();
    }
  });

  initCityJoystick();

  // Expose debug helper on window for automated QA & E2E verification
  window.__egyDebug = {
    startLevel,
    openCity: openCityScreen,
    getCityEngine: () => cityEngine,
    openCityBuildingModal,
    confirmCityPreview,
    socialService,
    monetizationService,
    openTab,
    setShopSubTab: (sub) => {
      shopSubTab = sub;
      openTab('shop');
    },
    setCollectionView: (view) => {
      collectionView = view;
      openTab('levels');
    },
    showSplash: () => showScreen('loading'),
    showLobby: () => showScreen('lobby'),
    openBoatRaceModal,
    openTowerTrapModal,
    openStreakWheelModal,
    openMissionsModal,
    openPreLevelModal,
    openWinModal,
    openCharUpgrade: () => openProtoModal(modalCharUpgrade, renderCharUpgradeModal),
    openCannonUpgrade: () => openProtoModal(modalCannonUpgrade, renderCannonUpgradeModal),
    openBallsModal: () => openProtoModal(modalBalls, renderBallsModal),
    openSeasonModal: () => openProtoModal(modalSeasonPass, renderSeasonPassModal),
    getLionPose: () => (engine && engine.lionRig ? engine.lionRig.getDebugPose() : null),
    renderScenicMap,
    store,
    getEngine: () => engine,
    setLaunchPower: (ratio) => {
      applyPowerRatio(ratio, true);
      return engine ? engine.getLaunchPower() : ratio;
    },
    setCannonLevelForDebug: (lv, skinId = null) => {
      if (!engine) return;
      engine.buildCannonMesh(skinId || engine.cannonSkin, lv);
    },
    aimAtNorm: (nx, ny) => {
      if (!engine) return;
      const rect = engine.renderer.domElement.getBoundingClientRect();
      engine.updateAimFromClient(rect.left + rect.width * nx, rect.top + rect.height * ny, true);
      engine.aimGroup.visible = true;
    },
    fireAtNorm: (nx, ny) => {
      if (!engine) return false;
      const rect = engine.renderer.domElement.getBoundingClientRect();
      engine.updateAimFromClient(rect.left + rect.width * nx, rect.top + rect.height * ny, true);
      return engine.tryShoot();
    },
    aimAtWorld: (x, y, z, power = null) => {
      if (!engine) return null;
      if (power !== null) applyPowerRatio(power, true);
      engine.aimLocked = true;
      engine.aimTarget.set(x, y, z);
      engine.updateCannonOrientation(true);
      engine.updateAimArc(true);
      engine.aimGroup.visible = true;
      return engine.predictedImpact.clone();
    },
    fireAtWorld: (x, y, z, power = null) => {
      if (!engine) return false;
      if (power !== null) applyPowerRatio(power, false);
      engine.aimLocked = true;
      engine.aimTarget.set(x, y, z);
      engine.updateCannonOrientation(true);
      engine.updateAimArc(true);
      return engine.tryShoot();
    },
  };
}

function boot() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('benchmark') === '1') {
      import('./benchmark/VisualBenchmark.js').then((mod) => mod.mountVisualBenchmark());
      return;
    }
  }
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
        if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('open') === 'city') {
          showScreen('city');
        } else {
          showScreen('lobby');
          if (!store.state.welcomeClaimed) {
            modalWelcome.classList.remove('hidden');
          }
        }
      }, 180);
    } else {
      loadingBarFill.style.width = `${progress}%`;
    }
  }, 110);
}

boot();

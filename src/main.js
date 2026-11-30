import { store } from './state/Store.js';
import { sound } from './audio/SoundEngine.js';
import { GameEngine } from './game/GameEngine.js';
import { CANNON_SKINS } from './game/AssetFactory.js';
import { getLevelConfig, getChapterInfo, getCycleUnlock, MAX_LEVEL } from './game/Levels.js';
import { LANGUAGES, createTranslator } from './i18n/Translations.js';

const t = createTranslator(() => store.state.lang);

// 10 Cleanly Spaced Stepping-Stone Coordinates tracing the painted winding road in egy_map_road.jpg!
const ROAD_SPOTS = [
  { x: 50.0, y: 80.2, cpX: 65, cpY: 79 }, // 1 — Bottom Oasis Fork (clean gap above pager!)
  { x: 70.5, y: 74.6, cpX: 78, cpY: 71 }, // 2 — Palm Curve
  { x: 75.5, y: 66.8, cpX: 65, cpY: 63 }, // 3 — Eastern Bend
  { x: 50.5, y: 63.6, cpX: 37, cpY: 63 }, // 4 — Southern Dune Road
  { x: 26.8, y: 60.6, cpX: 43, cpY: 51 }, // 5 — Before Nile Bridge -> curves across stone bridge!
  { x: 30.2, y: 44.2, cpX: 37, cpY: 40 }, // 6 — Past Nile Bridge & Nubian Village
  { x: 49.0, y: 38.0, cpX: 60, cpY: 36 }, // 7 — Mid Desert Ridge
  { x: 66.8, y: 32.4, cpX: 52, cpY: 27 }, // 8 — Upper Dunes Turn
  { x: 34.5, y: 29.4, cpX: 39, cpY: 23 }, // 9 — Approach to Pyramids
  { x: 51.5, y: 22.4 },                   // 10 — Grand Citadel before Sphinx & Karnak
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
const coinsPillBtn = document.getElementById('btn-coins-quick');
const hudStreakNum = document.getElementById('hud-streak-num');
const langQuickCode = document.getElementById('lang-quick-code');
const lobbyPlayLabel = document.getElementById('lobby-play-label');
const lobbyPlaySub = document.getElementById('lobby-play-sub');
const lobbySuperHard = document.getElementById('lobby-super-hard');
const dotMissions = document.getElementById('dot-missions');
const dotDaily = document.getElementById('dot-daily');
const dotMapChests = document.getElementById('dot-map-chests');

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
let shopSubTab = 'boosters';
let mapPageStart = 1;
let lastHud = null;
let settingsInGame = false;
let fireworksRaf = null;
let comboTimer = null;
let toastTimer = null;

function hexToCss(num) {
  return `#${num.toString(16).padStart(6, '0')}`;
}

function getDiffLabelKey(cfg) {
  if (cfg.superHard || cfg.difficulty === 'superHard') return 'diffSuperHard';
  if (cfg.difficulty === 'hard') return 'diffHard';
  if (cfg.difficulty === 'medium') return 'diffMedium';
  if (cfg.difficulty === 'normal') return 'diffNormal';
  return 'diffEasy';
}

// ==================== JUICY GLOBAL REWARD ANIMATIONS (Flying Coins + Floating Popups + Toast!) ====================
function showRewardToast(text) {
  clearTimeout(toastTimer);
  rewardToast.textContent = text;
  rewardToast.classList.remove('hidden');
  rewardToast.style.animation = 'none';
  void rewardToast.offsetWidth;
  rewardToast.style.animation = '';
  toastTimer = setTimeout(() => rewardToast.classList.add('hidden'), 2100);
}

function spawnFlyingCoins(originX, originY, count = 8) {
  if (!flyingCoinsLayer) return;
  const frameRect = appFrame.getBoundingClientRect();
  const targetRect = coinsPillBtn ? coinsPillBtn.getBoundingClientRect() : null;

  const endX = targetRect && activeScreen === 'lobby'
    ? targetRect.left - frameRect.left + targetRect.width * 0.45
    : frameRect.width * 0.5;
  const endY = targetRect && activeScreen === 'lobby'
    ? targetRect.top - frameRect.top + targetRect.height * 0.5
    : 34;

  for (let i = 0; i < count; i++) {
    const img = document.createElement('img');
    img.src = './assets/icons/ico_coin.png';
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

  if (coinsPillBtn && activeScreen === 'lobby') {
    setTimeout(() => {
      coinsPillBtn.classList.remove('coin-bump');
      void coinsPillBtn.offsetWidth;
      coinsPillBtn.classList.add('coin-bump');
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
  engine.setCannonSkin(store.state.equippedCannon);
  return engine;
}

// ==================== SCULPTED ROYAL PRE-LEVEL POPUP WITH CYCLE UNLOCK SHOWCASE ====================
function openPreLevelModal(rawLevelNum, silent = false) {
  const levelNum = Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevelNum)));
  const cfg = getLevelConfig(levelNum);
  const unlock = cfg.unlock || getCycleUnlock(levelNum);

  if (!silent) {
    if (unlock.isDebut) sound.playUnlockFanfare();
    else sound.playButton();
  }
  prelevelTargetId = levelNum;
  if (!silent) prelevelSelectedBooster = null;

  document.getElementById('prelevel-title').textContent = `${t('levelLabel')} ${levelNum.toLocaleString()}`;

  const diffBadge = document.getElementById('prelevel-diff-badge');
  diffBadge.textContent = t(getDiffLabelKey(cfg));
  diffBadge.className = `prelevel-diff-badge ${cfg.superHard ? 'superHard' : cfg.difficulty || 'normal'}`;

  document.getElementById('prelevel-world-line').textContent = t(cfg.worldKey);
  document.getElementById('prelevel-balls-val').textContent = String(cfg.balls);
  document.getElementById('prelevel-pieces-val').textContent = String(cfg.pieces ? cfg.pieces.length : 10);

  // Showcase Cycle Material / New Unlock Strip!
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
  modalPrelevel.classList.add('hidden');
  modalWin.classList.add('hidden');
  modalLose.classList.add('hidden');
  modalSettings.classList.add('hidden');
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

// ==================== CLEAN GAMEPLAY HUD ====================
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
    const isSel = !hud.activeBooster && btn.dataset.orb === hud.selectedOrb;
    btn.classList.toggle('active', isSel);
  });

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
function hasAnyClaimableMapChest() {
  return store.state.completedLevels.some(
    (lv) => lv % 5 === 0 && !store.state.claimedMapChests.includes(lv)
  );
}

function refreshLobbyUI() {
  const s = store.state;
  lobbyCoins.textContent = s.coins.toLocaleString();
  hudStreakNum.textContent = String(s.streak);

  const cfg = getLevelConfig(s.currentLevel);
  lobbyPlayLabel.textContent = `${t('levelLabel')} ${s.currentLevel.toLocaleString()}`;
  lobbyPlaySub.textContent = `${t(cfg.worldKey)} • ${t(getDiffLabelKey(cfg))}`;
  lobbySuperHard.classList.toggle('hidden', !cfg.superHard);

  dotMissions.classList.toggle('hidden', !store.hasUnclaimedMissions());
  dotDaily.classList.toggle('hidden', !store.canClaimDailyGift());
  if (dotMapChests) dotMapChests.classList.toggle('hidden', !hasAnyClaimableMapChest());

  refreshSettingsButtons();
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

  // Highlight active Era Pill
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

  // Draw Glowing Animated SVG Road Connectors linking all 10 stepping stones!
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

    // Animated Pharaoh Cub Avatar Pin bouncing live right over the player's current level!
    const topPinHtml = isCurrent
      ? `<span class="map-hero-pin"><img src="./assets/egy_avatar.jpg" alt="" /></span>`
      : cfg.superHard
      ? `<img src="./assets/icons/ico_trophy.png" alt="" class="road-node-crown" />`
      : '';

    const starsHtml = done
      ? `<span class="road-node-stars">${[1, 2, 3].map((s) => `<span class="road-star-dot ${s <= earnedStars ? '' : 'off'}"></span>`).join('')}</span>`
      : '';

    const numCls = lv >= 100000 ? 'tiny-num' : lv >= 1000 ? 'compact-num' : '';

    btn.innerHTML = `
      ${topPinHtml}
      <span class="road-node-num ${numCls}">${lv.toLocaleString()}</span>
      ${starsHtml}
    `;

    btn.addEventListener('click', () => openPreLevelModal(lv));
    container.appendChild(btn);

    // Interactive Clickable Milestone Gift Chest right next to Lv 5 & Lv 10 on EVERY page!
    if (idx === 4 || idx === 9) {
      const claimed = store.state.claimedMapChests.includes(lv);
      const ready = store.canClaimMapChest(lv);
      const chestBtn = document.createElement('button');
      chestBtn.className = `map-chest-btn ${ready ? 'ready' : claimed ? 'claimed' : 'locked'}`;
      chestBtn.style.left = `${idx === 4 ? spot.x - 14.5 : spot.x + 19.5}%`;
      chestBtn.style.top = `${spot.y - 1.2}%`;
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
            spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 12);
            showRewardToast(`+${res.coins} ${t('goldUnit')} • +${res.boosterQty} ★`);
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
            sound.playGiftOpen();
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

// ==================== DAILY GIFT 9-CARD PICKER WITH FLYING COINS ====================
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
      setTimeout(() => sound.playGiftOpen(), 130);
      store.claimDailyGift(reward);
      const frameRect = appFrame.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      spawnFlyingCoins(r.left - frameRect.left + r.width / 2, r.top - frameRect.top + r.height / 2, 10);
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

// ==================== MISSIONS & PROFILE MODALS ====================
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

  // Instant Discovery Shortcuts for Citadel (Lv10), Glass (Lv11), Rubber (Lv21), Moving Stage (Lv51)!
  document.getElementById('btn-quick-boss').addEventListener('click', () => openPreLevelModal(10));
  document.getElementById('btn-quick-glass').addEventListener('click', () => openPreLevelModal(11));
  document.getElementById('btn-quick-rubber').addEventListener('click', () => openPreLevelModal(21));
  document.getElementById('btn-quick-moving').addEventListener('click', () => openPreLevelModal(51));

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

  // Scrollable Era Quick-Jump Strip (1..1,000,000!)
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

  const jumpInput = document.getElementById('jump-level-input');
  document.getElementById('btn-jump-go').addEventListener('click', () => {
    const val = parseInt(jumpInput.value, 10);
    if (!isNaN(val) && val >= 1 && val <= MAX_LEVEL) {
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
    spawnFlyingCoins(appFrame.clientWidth * 0.5, appFrame.clientHeight * 0.52, 12);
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
      // Celebrate new 10-level cycle unlock right inside Pre-Level Card!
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

import { store } from './state/Store.js';
import { sound } from './audio/SoundEngine.js';
import { GameEngine } from './game/GameEngine.js';
import { HANDCRAFTED_LEVELS, getLevelConfig } from './game/Levels.js';

// ==================== DOM ELEMENTS ====================
const screens = {
  loading: document.getElementById('screen-loading'),
  lobby: document.getElementById('screen-lobby'),
  game: document.getElementById('screen-game'),
};

const loadingBarFill = document.getElementById('loading-bar-fill');
const lobbyCoins = document.getElementById('lobby-coins');
const hudStreakBadge = document.getElementById('hud-streak-badge');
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
const gameProgressFill = document.getElementById('game-progress-fill');
const aimHintToast = document.getElementById('aim-hint-toast');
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
let fireworksRaf = null;

// ==================== SCREEN SWITCHER ====================
function showScreen(name) {
  activeScreen = name;
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
  });
  if (name === 'lobby') {
    stopFireworks();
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

// ==================== ENGINE INITIALIZATION ====================
function ensureEngine() {
  if (engine) return engine;
  engine = new GameEngine(webglContainer, {
    onHudUpdate: (hud) => {
      updateGameHud(hud);
    },
    onConsumeBooster: (type) => {
      const ok = store.consumeBooster(type);
      refreshBoosterBadges();
      return ok;
    },
    onBlastTriggered: () => {
      store.incrementMission('tnt', 1);
    },
    onFloatingText: (text) => {
      showComboBanner(text);
    },
    onLevelWin: (res) => {
      const reward = store.recordLevelWin(res.levelId, res.piecesSmashed, res.ballsLeft, res.isSuperHard);
      openWinModal(reward);
    },
    onLevelFail: (res) => {
      store.recordLevelFail(res.piecesSmashed);
      openLoseModal(res.remaining);
    },
  });
  return engine;
}

function startLevel(levelNum) {
  sound.unlock();
  sound.playButton();
  closeAllPanels();
  modalWin.classList.add('hidden');
  modalLose.classList.add('hidden');
  modalSettings.classList.add('hidden');
  stopFireworks();

  activeLevelId = levelNum;
  const cfg = getLevelConfig(levelNum);
  gameBgImg.src = cfg.theme === 'sunset' ? './assets/gameplay_bg_sunset.jpg' : './assets/gameplay_bg.jpg';

  showScreen('game');
  const eng = ensureEngine();
  // Ensure resize happens after screen becomes visible
  requestAnimationFrame(() => {
    eng.handleResize();
    eng.loadLevel(levelNum);
    refreshBoosterBadges();
    if (levelNum === 1) {
      aimHintToast.classList.remove('hidden');
      setTimeout(() => aimHintToast.classList.add('hidden'), 4200);
    } else {
      aimHintToast.classList.add('hidden');
    }
  });
}

// ==================== HUD UPDATES ====================
function updateGameHud(hud) {
  const prevBalls = parseInt(gameBallsNum.textContent || '0', 10);
  gameBallsNum.textContent = String(hud.balls);
  if (hud.balls !== prevBalls) {
    ballsCounterCard.classList.remove('pop');
    void ballsCounterCard.offsetWidth;
    ballsCounterCard.classList.add('pop');
  }
  ballsCounterCard.classList.toggle('low', hud.balls <= 3 && hud.balls > 0);

  gameLevelBadge.textContent = `Level ${hud.levelId}`;
  gameLeftBadge.textContent = `${hud.remaining} left`;
  const pct = hud.total > 0 ? ((hud.total - hud.remaining) / hud.total) * 100 : 0;
  gameProgressFill.style.width = `${Math.min(100, Math.round(pct))}%`;

  // Booster active styling
  document.querySelectorAll('.booster-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.booster === hud.activeBooster);
  });

  if (hud.activeBooster) {
    const labels = {
      star: '⭐ Tap anywhere for STAR BLAST!',
      infinity: '♾️ Tap anywhere for 3x VOLLEY!',
      mega: '💥 Tap anywhere for MEGA CANNONBALL!',
      rocket: '🚀 Tap anywhere to launch ROCKET!',
    };
    boosterActiveBanner.textContent = labels[hud.activeBooster] || '';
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
  comboBanner.textContent = text;
  comboBanner.classList.remove('hidden');
  comboBanner.style.animation = 'none';
  void comboBanner.offsetWidth;
  comboBanner.style.animation = '';
  setTimeout(() => {
    comboBanner.classList.add('hidden');
  }, 1050);
}

// ==================== LOBBY REFRESH ====================
function refreshLobbyUI() {
  const s = store.state;
  lobbyCoins.textContent = s.coins.toLocaleString();
  hudStreakBadge.textContent = `🔥 ${s.streak}`;

  const cfg = getLevelConfig(s.currentLevel);
  lobbyPlayLabel.textContent = `Level ${s.currentLevel}`;
  lobbyPlaySub.textContent = cfg.name;
  lobbySuperHard.classList.toggle('hidden', !cfg.superHard);

  dotMissions.classList.toggle('hidden', !store.hasUnclaimedMissions());
  dotDaily.classList.toggle('hidden', !store.canClaimDailyGift());
  badgeChestTag.textContent = `CHEST ${s.chestProgress}/5`;

  refreshSettingsButtons();
}

// ==================== SHOP PANEL ====================
const SHOP_ITEMS = [
  { id: 'star', icon: '⭐', title: 'Star Blast x3', desc: 'Shockwave blast orb', cost: 450, qty: 3 },
  { id: 'infinity', icon: '♾️', title: 'Triple Volley x3', desc: 'Fire 3 rainbow balls at once', cost: 400, qty: 3 },
  { id: 'mega', icon: '💥', title: 'Mega Ball x3', desc: 'Giant wrecking cannonball', cost: 500, qty: 3 },
  { id: 'rocket', icon: '🚀', title: 'Royal Rocket x3', desc: 'Straight high-explosive rocket', cost: 550, qty: 3 },
  { id: 'bundle', icon: '👑', title: 'Royal Mega Pack', desc: '+2 of ALL 4 Boosters', cost: 1100, qty: 2 },
];

function renderShop() {
  const container = document.getElementById('shop-list');
  container.innerHTML = '';

  // Free bonus coin chest button
  const bonusRow = document.createElement('div');
  bonusRow.className = 'shop-item';
  bonusRow.innerHTML = `
    <div class="shop-left">
      <div class="shop-ico">🎬</div>
      <div>
        <div class="shop-title">Royal Coin Drop</div>
        <div class="shop-desc">Claim +300 bonus coins!</div>
      </div>
    </div>
    <button class="btn-glossy-orange shop-buy-btn">+300 🪙</button>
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
        <div class="shop-ico">${item.icon}</div>
        <div>
          <div class="shop-title">${item.title}</div>
          <div class="shop-desc">${item.desc}</div>
        </div>
      </div>
      <button class="btn-glossy-green shop-buy-btn">🪙 ${item.cost}</button>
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
  const rows = store.getLeaderboard(leaderboardScope);
  container.innerHTML = '';

  rows.forEach((entry, idx) => {
    const rank = idx + 1;
    const rankCls = rank === 1 ? 'top1' : rank === 2 ? 'top2' : rank === 3 ? 'top3' : '';
    const avatarHtml =
      entry.avatar === 'LEO'
        ? `<img src="./assets/avatar_leo.jpg" alt="You" />`
        : entry.avatar;
    const el = document.createElement('div');
    el.className = `lb-row ${entry.isMe ? 'me' : ''}`;
    el.innerHTML = `
      <span class="lb-rank ${rankCls}">${rank}</span>
      <span class="lb-avatar">${avatarHtml}</span>
      <span class="lb-name">${entry.name}${entry.isMe ? ' (You)' : ''}</span>
      <span class="lb-score">⭐ ${entry.score}</span>
    `;
    container.appendChild(el);
  });
}

// ==================== LEVELS EXPLORER PANEL ====================
function renderLevelsGrid() {
  const grid = document.getElementById('levels-grid');
  grid.innerHTML = '';

  const totalToShow = Math.max(HANDCRAFTED_LEVELS.length, store.state.currentLevel + 2);
  for (let i = 1; i <= totalToShow; i++) {
    const cfg = getLevelConfig(i);
    const done = store.state.completedLevels.includes(i);
    const hasHammer = cfg.obstacles.some((o) => o.kind === 'hammer');
    const hasShield = cfg.obstacles.some((o) => o.kind === 'shield');
    const tag = cfg.superHard ? '🔥 BOSS' : hasHammer ? '🔨 HAMMER' : hasShield ? '🛡️ SHIELD' : '🎯 CLASSIC';

    const card = document.createElement('button');
    card.className = `lvl-card ${cfg.superHard ? 'boss' : ''} ${done ? 'done' : ''}`;
    card.innerHTML = `
      <span class="lvl-num">${done ? '✓ ' : ''}${i}</span>
      <span class="lvl-nm">${cfg.name}</span>
      <span class="lvl-tag-mini">${tag}</span>
    `;
    card.addEventListener('click', () => startLevel(i));
    grid.appendChild(card);
  }
}

// ==================== DAILY GIFT 9-CARD PICKER ====================
const DAILY_POOL = [
  { kind: 'coins', amount: 150, icon: '🪙', label: '150' },
  { kind: 'coins', amount: 250, icon: '🪙', label: '250' },
  { kind: 'coins', amount: 500, icon: '💰', label: '500' },
  { kind: 'booster', booster: 'star', amount: 2, icon: '⭐', label: 'x2 Star' },
  { kind: 'booster', booster: 'rocket', amount: 2, icon: '🚀', label: 'x2 Rocket' },
  { kind: 'booster', booster: 'mega', amount: 2, icon: '💥', label: 'x2 Mega' },
  { kind: 'booster', booster: 'infinity', amount: 2, icon: '♾️', label: 'x2 3xBall' },
  { kind: 'coins', amount: 100, icon: '🪙', label: '100' },
  { kind: 'coins', amount: 350, icon: '🪙', label: '350' },
];

function openDailyGiftModal() {
  sound.playButton();
  const grid = document.getElementById('daily-cards-grid');
  const sub = document.getElementById('daily-sub');
  const contBtn = document.getElementById('btn-daily-continue');
  grid.innerHTML = '';

  const canClaim = store.canClaimDailyGift();
  sub.textContent = canClaim
    ? 'Choose your card and claim your reward!'
    : "You've already claimed today's gift — come back tomorrow!";
  contBtn.classList.toggle('hidden', canClaim);

  const shuffled = [...DAILY_POOL].sort(() => Math.random() - 0.5);
  let picked = !canClaim;

  shuffled.forEach((reward, idx) => {
    const card = document.createElement('button');
    card.className = 'mystery-card';
    if (!canClaim) {
      card.classList.add('revealed', 'dimmed');
      card.innerHTML = `<span class="mc-ico">${reward.icon}</span><span class="mc-val">${reward.label}</span>`;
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

      // Reveal all 9 cards highlighting the picked one!
      const allCards = grid.querySelectorAll('.mystery-card');
      allCards.forEach((c, i) => {
        const r = shuffled[i];
        c.classList.add('revealed');
        c.classList.add(i === idx ? 'picked' : 'dimmed');
        c.innerHTML = `<span class="mc-ico">${r.icon}</span><span class="mc-val">${r.label}</span>`;
      });

      sub.textContent = `Awesome! You won ${reward.icon} ${reward.label}!`;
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
      <div class="mission-info">
        <div class="mission-title">${m.icon} ${m.title}</div>
        <div class="mission-bar">
          <div class="mission-bar-fill" style="width:${pct}%"></div>
          <div class="mission-bar-txt">${m.progress} / ${m.target}</div>
        </div>
      </div>
      <button class="${ready ? 'btn-glossy-green' : 'btn-glossy-orange'} shop-buy-btn" ${!ready ? 'disabled style="opacity:0.6;cursor:default;"' : ''}>
        ${m.claimed ? '✓ Done' : `🪙 ${m.reward}`}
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

// ==================== PROFILE & SETTINGS MODALS ====================
function openProfileModal() {
  sound.playButton();
  const s = store.state;
  document.getElementById('profile-lvl-chip').textContent = `Level ${s.currentLevel}`;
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

  bSound.textContent = cfg.sound ? '🔊 Sound: ON' : '🔇 Sound: OFF';
  bSound.classList.toggle('off', !cfg.sound);

  bMusic.textContent = cfg.music ? '🎵 Music: ON' : '🎵 Music: OFF';
  bMusic.classList.toggle('off', !cfg.music);

  bHapt.textContent = cfg.haptics ? '📳 Haptics: ON' : '📳 Haptics: OFF';
  bHapt.classList.toggle('off', !cfg.haptics);
}

function openSettingsModal(inGame = false) {
  sound.playButton();
  document.getElementById('settings-title').textContent = inGame ? 'PAUSED' : 'SETTINGS';
  document.getElementById('settings-game-actions').classList.toggle('hidden', !inGame);
  if (inGame && engine) engine.setPaused(true);
  refreshSettingsButtons();
  modalSettings.classList.remove('hidden');
}

// ==================== WIN & LOSE MODALS + FIREWORKS ====================
function openWinModal(reward) {
  const numEl = document.getElementById('win-coins-num');
  const bdEl = document.getElementById('win-breakdown');
  const chestTxt = document.getElementById('win-chest-text');
  const chestFill = document.getElementById('win-chest-fill');

  const total = reward.totalEarned + reward.chestBonus;
  numEl.textContent = `+${total}`;
  bdEl.textContent = reward.chestBonus > 0
    ? `Level +${reward.baseCoins}  •  Balls +${reward.bonusBalls}  •  Chest +300!`
    : `Level +${reward.baseCoins}  •  Balls Bonus +${reward.bonusBalls}`;

  const cp = store.state.chestProgress;
  chestTxt.textContent = reward.chestBonus > 0 ? '5 / 5 UNLOCKED!' : `${cp} / 5`;
  chestFill.style.width = reward.chestBonus > 0 ? '100%' : `${(cp / 5) * 100}%`;

  modalWin.classList.remove('hidden');
  startFireworks();
}

function openLoseModal(remaining) {
  document.getElementById('lose-sub').textContent =
    remaining === 1
      ? 'Only 1 piece left — SO close!'
      : `${remaining} pieces left on the table!`;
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
  const colors = ['#ffe44d', '#ff4769', '#38d2ff', '#52f06b', '#d066ff', '#ffffff'];

  const spawnBurst = () => {
    const cx = canvas.width * (0.18 + Math.random() * 0.64);
    const cy = canvas.height * (0.12 + Math.random() * 0.32);
    const col = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 28; i++) {
      const a = (Math.PI * 2 * i) / 28 + Math.random() * 0.15;
      const spd = 1.6 + Math.random() * 4.4;
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: i % 3 === 0 ? '#ffffff' : col,
        life: 1,
        size: 2.5 + Math.random() * 2.5,
      });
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
  // Play button
  document.getElementById('btn-play-current').addEventListener('click', () => {
    startLevel(store.state.currentLevel);
  });

  // Quick Jump Shortcuts (Hammer Level 3 & Boss Level 10!)
  document.getElementById('btn-quick-hammer').addEventListener('click', () => startLevel(3));
  document.getElementById('btn-quick-boss').addEventListener('click', () => startLevel(10));

  // Lobby side buttons
  document.getElementById('btn-open-daily').addEventListener('click', openDailyGiftModal);
  document.getElementById('btn-open-missions').addEventListener('click', openMissionsModal);
  document.getElementById('btn-open-profile').addEventListener('click', openProfileModal);
  document.getElementById('btn-lobby-settings').addEventListener('click', () => openSettingsModal(false));
  document.getElementById('btn-open-chest-info').addEventListener('click', () => {
    sound.playButton();
    openMissionsModal();
  });

  document.getElementById('btn-coins-quick').addEventListener('click', () => {
    sound.playButton();
    openTab('shop');
  });

  // Bottom Navigation Tabs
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

  document.querySelectorAll('[data-close-panel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      closeAllPanels();
    });
  });

  // Leaderboard scope tabs
  document.querySelectorAll('.lb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playButton();
      leaderboardScope = btn.dataset.scope;
      document.querySelectorAll('.lb-tab').forEach((b) => b.classList.toggle('active', b === btn));
      renderLeaderboard();
    });
  });

  // Welcome Gift Claim
  document.getElementById('btn-claim-welcome').addEventListener('click', () => {
    sound.unlock();
    sound.playWinFanfare();
    store.claimWelcomeGift();
    modalWelcome.classList.add('hidden');
    refreshLobbyUI();
  });

  // Daily Gift close
  document.getElementById('btn-close-daily').addEventListener('click', () => {
    sound.playButton();
    modalDaily.classList.add('hidden');
  });
  document.getElementById('btn-daily-continue').addEventListener('click', () => {
    sound.playButton();
    modalDaily.classList.add('hidden');
  });

  // Missions & Profile close
  document.getElementById('btn-close-missions').addEventListener('click', () => {
    sound.playButton();
    modalMissions.classList.add('hidden');
  });
  document.getElementById('btn-close-profile').addEventListener('click', () => {
    sound.playButton();
    modalProfile.classList.add('hidden');
  });

  // Settings / Pause
  document.getElementById('btn-game-pause').addEventListener('click', () => openSettingsModal(true));
  document.getElementById('btn-close-settings').addEventListener('click', () => {
    sound.playButton();
    modalSettings.classList.add('hidden');
    if (activeScreen === 'game' && engine) engine.setPaused(false);
  });

  document.getElementById('toggle-sound').addEventListener('click', () => {
    store.toggleSetting('sound');
    refreshSettingsButtons();
    sound.playButton();
  });
  document.getElementById('toggle-music').addEventListener('click', () => {
    store.toggleSetting('music');
    refreshSettingsButtons();
    sound.playButton();
  });
  document.getElementById('toggle-haptics').addEventListener('click', () => {
    store.toggleSetting('haptics');
    refreshSettingsButtons();
    sound.playButton();
  });

  document.getElementById('btn-restart-level').addEventListener('click', () => {
    startLevel(activeLevelId);
  });
  document.getElementById('btn-quit-lobby').addEventListener('click', () => {
    sound.playButton();
    modalSettings.classList.add('hidden');
    showScreen('lobby');
  });

  // Booster Selection in Gameplay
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

  // Win modal buttons
  document.getElementById('btn-win-next').addEventListener('click', () => {
    startLevel(activeLevelId + 1);
  });
  document.getElementById('btn-win-home').addEventListener('click', () => {
    sound.playButton();
    modalWin.classList.add('hidden');
    showScreen('lobby');
  });

  // Lose modal buttons
  document.getElementById('btn-buy-extra-balls').addEventListener('click', () => {
    if (store.spendCoins(200)) {
      sound.playCoin();
      modalLose.classList.add('hidden');
      if (engine) engine.addBonusBalls(5);
    } else {
      sound.playLoseJingle();
    }
  });
  document.getElementById('btn-lose-retry').addEventListener('click', () => {
    startLevel(activeLevelId);
  });
  document.getElementById('btn-lose-lobby').addEventListener('click', () => {
    sound.playButton();
    modalLose.classList.add('hidden');
    showScreen('lobby');
  });
}

// ==================== BOOT SEQUENCE ====================
function boot() {
  sound.configure(store.state.settings);
  bindUIEvents();
  refreshLobbyUI();

  // Snappy animated splash progress bar
  let progress = 15;
  loadingBarFill.style.width = '15%';
  const timer = setInterval(() => {
    progress += 17 + Math.random() * 14;
    if (progress >= 100) {
      progress = 100;
      loadingBarFill.style.width = '100%';
      clearInterval(timer);
      setTimeout(() => {
        showScreen('lobby');
        if (!store.state.welcomeClaimed) {
          modalWelcome.classList.remove('hidden');
        }
      }, 280);
    } else {
      loadingBarFill.style.width = `${progress}%`;
    }
  }, 190);
}

boot();

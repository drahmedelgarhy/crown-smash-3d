// EGYSMASH Arcade — Clean Embeddable 3D Physics Gameplay Overlay
// Launched directly from the official Pharaoh Lion Lobby (#screen-lobby -> modal-prelevel -> Play)
// Preserves approved B1/W1/W3/J1/T1-T6 3D assets, A2 win banner, 1M physics levels, and 4 real boosters.

import './arcade.css';
import { ArcadeEngine } from './ArcadeEngine.js';
import {
  ARCADE_CHARACTER_CARDS,
  ARCADE_UNLOCK_META,
  MAX_ARCADE_LEVEL,
  TOTAL_ARCADE_LEVELS,
  getArcadeLevel,
} from './ArcadeLevels.js';
import { store } from '../state/Store.js';
import { getBallSpec } from '../state/SeasonSystem.js';
import { CANNON_SKINS } from '../game/AssetFactory.js';
import { getArcadeStrings } from './ArcadePhysics.js';

const SAVE_KEY = 'egysmash_arcade_v1';

const BG_MAP = {
  oasis: './assets/arcade/bg_oasis.jpg',
  lagoon: './assets/arcade/bg_lagoon.jpg',
  beach: './assets/arcade/bg_beach.jpg',
  alpine: './assets/arcade/bg_alpine.jpg',
  waterfall: './assets/arcade/bg_waterfall.jpg',
};

function formatNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function loadLegacyArcadeSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeArcadeSave(s) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

// Multi-layered Realistic Material-Specific Web Audio Foley SFX (zero external MP3 lag)
class ArcadeSFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this._noiseBuf = null;
    this._lastPlay = {};
  }
  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.ctx && !this._noiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 0.45);
      this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this._noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.ctx;
  }
  play(kind, intensity = 0.8) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const minGap = kind === 'glass' ? 0.055 : kind === 'shoot' ? 0.05 : 0.065;
    if (this._lastPlay[kind] && now - this._lastPlay[kind] < minGap) return;
    this._lastPlay[kind] = now;
    const v = Math.max(0.25, Math.min(1.0, intensity));

    if (kind === 'shoot') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      g.gain.setValueAtTime(0.32 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.20);

      const n = ctx.createBufferSource();
      n.buffer = this._noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, now);
      lp.frequency.exponentialRampToValueAtTime(220, now + 0.14);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.20 * v, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      n.connect(lp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.17);
    } else if (kind === 'glass') {
      const n = ctx.createBufferSource();
      n.buffer = this._noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3200, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18 * v, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      n.connect(hp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.13);

      const freqs = [2450, 3180, 3890, 4420, 5110, 5860, 6540, 7200];
      for (let i = 0; i < 8; i++) {
        const dt = i * 0.018 + Math.random() * 0.025;
        const osc = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        const f0 = freqs[i] * (0.92 + Math.random() * 0.18);
        osc.frequency.setValueAtTime(f0, now + dt);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.86, now + dt + 0.09);
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(f0, now + dt);
        bp.Q.setValueAtTime(6.0, now + dt);
        g.gain.setValueAtTime((0.065 - i * 0.005) * v, now + dt);
        g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.09 + Math.random() * 0.08);
        osc.connect(bp).connect(g).connect(ctx.destination);
        osc.start(now + dt);
        osc.stop(now + dt + 0.18);
      }
    } else if (kind === 'glassHit') {
      [2950, 4120].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + Math.random() * 320, now + idx * 0.008);
        g.gain.setValueAtTime(0.038 * v, now + idx * 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(g).connect(ctx.destination);
        osc.start(now + idx * 0.008);
        osc.stop(now + 0.085);
      });
    } else if (kind === 'wood') {
      const n = ctx.createBufferSource();
      n.buffer = this._noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520 + Math.random() * 140, now);
      bp.Q.setValueAtTime(2.6, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24 * v, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      n.connect(bp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.065);

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const base = 155 + Math.random() * 45;
      osc.frequency.setValueAtTime(base * 1.45, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.68, now + 0.068);
      g.gain.setValueAtTime(0.22 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.082);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === 'can') {
      [780, 1290, 2060].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'square' : 'sine';
        osc.frequency.setValueAtTime(f * (0.94 + Math.random() * 0.14), now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.88, now + 0.11);
        g.gain.setValueAtTime((idx === 0 ? 0.032 : 0.048) * v, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      });
    } else if (kind === 'block' || kind === 'hit') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340 + Math.random() * 90, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.052);
      g.gain.setValueAtTime(0.14 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.068);
    } else if (kind === 'splash') {
      const n = ctx.createBufferSource();
      n.buffer = this._noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350, now);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.24);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18 * v, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      n.connect(filter).connect(gain).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.27);
    } else if (kind === 'boom') {
      // Deep punchy TNT / Rocket explosion sub-boom + crisp crackle burst
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.34);
      g.gain.setValueAtTime(0.36 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      const lp0 = ctx.createBiquadFilter();
      lp0.type = 'lowpass';
      lp0.frequency.setValueAtTime(340, now);
      osc.connect(lp0).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.39);

      const n = ctx.createBufferSource();
      n.buffer = this._noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1650, now);
      lp.frequency.exponentialRampToValueAtTime(180, now + 0.32);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.32 * v, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      n.connect(lp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.35);
    } else if (kind === 'gold') {
      // Shimmering 24K golden treasure chime
      [1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.032);
        g.gain.setValueAtTime(0.095 * v, now + i * 0.032);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.032 + 0.24);
        osc.connect(g).connect(ctx.destination);
        osc.start(now + i * 0.032);
        osc.stop(now + i * 0.032 + 0.25);
      });
    } else if (kind === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        gain.gain.setValueAtTime(0.16, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.34);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.36);
      });
    }
  }
}

function renderUnlockArt3D(itemId) {
  const fileMap = {
    colorBox: 'ico_unlock_colorbox_3d.png',
    woodBox: 'ico_unlock_woodbox_3d.png',
    jamJar: 'ico_unlock_jamjar_3d.png',
  };
  const file = fileMap[itemId] || 'ico_unlock_jamjar_3d.png';
  return `<img class="arc-unlock-item-art" src="./assets/arcade/${file}" alt="${itemId}" draggable="false"/>`;
}

const GEAR_HTML = `<img class="arc-ico-3d gear" src="./assets/arcade/ico_gear_3d.png" alt="Settings" draggable="false"/>`;
const CLOSE_X_HTML = `<img class="arc-ico-3d closex" src="./assets/arcade/ico_close_x_3d.png" alt="Close" draggable="false"/>`;
const TINY_CROWN_HTML = `<img class="arc-ico-3d crown" src="./assets/arcade/ico_crown_3d.png" alt="Crown" draggable="false"/>`;

function buildLogoHTML() {
  return `
    <div class="arc-logo-wrap">
      <img class="arc-logo-3d-img" src="./assets/arcade/logo_egysmash_3d.png" alt="EGYSMASH" draggable="false"/>
    </div>`;
}

function runConfetti(canvas, durationMs = 1200) {
  const ctx = canvas.getContext('2d');
  const w = (canvas.width = canvas.clientWidth || 430);
  const h = (canvas.height = canvas.clientHeight || 932);
  const colors = ['#ffe138', '#38d8ff', '#ff4778', '#4af064', '#b448ff', '#ff8c1a'];
  const pieces = Array.from({ length: 72 }, () => ({
    x: w * 0.5 + (Math.random() - 0.5) * w * 0.45,
    y: h * 0.35 + (Math.random() - 0.5) * 140,
    vx: (Math.random() - 0.5) * 10,
    vy: -6 - Math.random() * 7,
    w: 8 + Math.random() * 8,
    h: 5 + Math.random() * 6,
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.3,
    col: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  function frame(now) {
    const t = now - t0;
    ctx.clearRect(0, 0, w, h);
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (t < durationMs) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function startFireworks(canvas, isRunningRef) {
  const ctx = canvas.getContext('2d');
  const w = (canvas.width = canvas.clientWidth || 430);
  const h = (canvas.height = canvas.clientHeight || 932);
  let sparks = [];
  let spawnAcc = 0;

  function burst(bx, by, hue) {
    const cols = hue === 0 ? ['#ffe852', '#ffd01a', '#fff9d6'] : ['#7aff5e', '#c8ff4a', '#e8ffe0'];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const spd = 2.2 + Math.random() * 4.2;
      sparks.push({ x: bx, y: by, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, age: 0, life: 42 + Math.random() * 20, col: cols[i % cols.length] });
    }
  }
  burst(w * 0.25, h * 0.28, 0);
  burst(w * 0.72, h * 0.24, 1);

  function frame() {
    if (!isRunningRef.active) return;
    ctx.fillStyle = 'rgba(6, 10, 28, 0.22)';
    ctx.fillRect(0, 0, w, h);
    spawnAcc += 1;
    if (spawnAcc >= 28) {
      spawnAcc = 0;
      burst(w * (0.18 + Math.random() * 0.64), h * (0.18 + Math.random() * 0.34), Math.random() > 0.45 ? 0 : 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += 1;
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.04;
      const alpha = Math.max(0, 1 - s.age / s.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.col;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (s.age >= s.life) sparks.splice(i, 1);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  frame();
}

let singleton = null;

function ensureArcadeController(initialCallbacks = {}) {
  if (singleton) {
    singleton.setCallbacks(initialCallbacks);
    return singleton;
  }

  // Safe one-time migration only if legacy egysmash_arcade_v1 save exists and wasn't migrated yet
  const legacySave = loadLegacyArcadeSave();
  const seenUnlocks = new Set(Array.isArray(legacySave?.seenUnlocks) ? legacySave.seenUnlocks : []);
  if (legacySave && !legacySave.migratedToStoreV1) {
    if ((legacySave.level || 1) > (store.state.currentLevel || 1)) {
      store.state.currentLevel = legacySave.level;
    }
    if ((legacySave.coins || 0) > 0) {
      store.state.coins = (store.state.coins || 0) + legacySave.coins;
    }
    if (legacySave.lang === 'ar' || legacySave.lang === 'en') {
      store.state.lang = legacySave.lang;
    }
    store.save();
    legacySave.migratedToStoreV1 = true;
    writeArcadeSave(legacySave);
  }

  let callbacks = { ...initialCallbacks };
  const sfx = new ArcadeSFX();
  sfx.enabled = store.state.settings?.sound !== false;

  let fwHandle = { active: false };
  let confettiTimer = null;
  let charCardTimer = null;
  let toastTimer = null;
  let launchToken = 0;
  let currentLevel = Math.max(1, store.state.currentLevel || 1);
  let activeRunId = `arc_${currentLevel}_${Date.now()}`;
  let armedBoosterUI = null;
  let pendingLaunch = null;
  let engineReady = false;
  let isOpen = false;
  let pendingStartBooster = null;

  const root = document.createElement('div');
  root.id = 'egysmash-arcade-root';
  root.style.display = 'none';
  root.innerHTML = `
    <div class="arc-stage" id="arc-stage">
      <img class="arc-bg-img" id="arc-bg-img" src="${BG_MAP.oasis}" alt="BG"/>
      <canvas id="arc-canvas"></canvas>

      <div class="arc-toast" id="arc-toast"></div>

      <!-- Clean Gameplay HUD: Home + Balls Plaque | Level Badge | Gear + 4 Live Boosters -->
      <div class="arc-hud" id="arc-hud">
        <div class="arc-hud-top">
          <div style="display:flex;align-items:flex-start;gap:8px;">
            <button class="arc-hud-home-btn" id="arc-hud-home-btn" type="button" aria-label="Home">
              <img src="./assets/icons/nav_home.png" alt="Home" draggable="false"/>
            </button>
            <div class="arc-balls-box">
              <div class="arc-balls-label" id="arc-balls-lbl">الكرات</div>
              <div class="arc-balls-well"><div class="arc-balls-num" id="arc-balls-num">30</div></div>
            </div>
          </div>
          <div class="arc-level-pill" id="arc-level-pill">الدور 1</div>
          <button class="arc-gear-btn" id="arc-gear-btn" type="button" aria-label="Settings">${GEAR_HTML}</button>
        </div>
        <div class="arc-boosters-corner left">
          <button class="arc-boost-btn" data-boost="mega" type="button" aria-label="Mega Ball">
            <img src="./assets/icons/ico_mega.png" alt="Mega" draggable="false"/>
            <span class="arc-boost-cnt" id="arc-bcnt-mega">0</span>
          </button>
          <button class="arc-boost-btn" data-boost="rocket" type="button" aria-label="Rocket Blast">
            <img src="./assets/icons/ico_rocket.png" alt="Rocket" draggable="false"/>
            <span class="arc-boost-cnt" id="arc-bcnt-rocket">0</span>
          </button>
        </div>
        <div class="arc-boosters-corner right">
          <button class="arc-boost-btn" data-boost="infinity" type="button" aria-label="Triple Shot">
            <img src="./assets/icons/ico_triple.png" alt="Triple" draggable="false"/>
            <span class="arc-boost-cnt" id="arc-bcnt-infinity">0</span>
          </button>
          <button class="arc-boost-btn" data-boost="star" type="button" aria-label="Star Orb">
            <img src="./assets/icons/ico_star.png" alt="Star" draggable="false"/>
            <span class="arc-boost-cnt" id="arc-bcnt-star">0</span>
          </button>
        </div>
      </div>

      <!-- Level 1 Spotlight Tutorial -->
      <div class="arc-spotlight hidden" id="arc-spotlight">
        <div class="arc-tut-bubble" id="arc-tut-bubble">اضغط على القطع لإطلاق المدفع!</div>
        <img class="arc-tut-hand" src="./assets/arcade/ico_hand_3d.png" alt="Tap" draggable="false"/>
      </div>

      <!-- Win Confetti Celebration -->
      <div class="arc-confetti-overlay" id="arc-confetti-overlay">
        <canvas id="arc-confetti-canvas"></canvas>
        ${buildLogoHTML()}
      </div>

      <!-- Well Done! / أحسنت! Fireworks Victory Modal w/ 3 Stars + Real Rewards -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-win">
        <canvas class="arc-fireworks-canvas" id="arc-fw-canvas"></canvas>
        <div class="arc-well-done-title" id="arc-win-title">Well Done!</div>
        <div class="arc-win-stars" id="arc-win-stars">
          <img src="./assets/icons/ico_star.png" alt="" draggable="false"/>
          <img class="mid" src="./assets/icons/ico_star.png" alt="" draggable="false"/>
          <img src="./assets/icons/ico_star.png" alt="" draggable="false"/>
        </div>
        <div class="arc-coin-showcase">
          <div class="arc-coin-glow"></div>
          <img src="./assets/icons/ico_gold_stack.png" alt="Coins"/>
          <div class="arc-coin-amt" id="arc-win-coins">10</div>
        </div>
        <div class="arc-win-chips" id="arc-win-chips"></div>
        <div class="arc-progress-card">
          <div class="arc-progress-title" id="arc-prog-title">أكمل الأدوار لفتح عنصر جديد!</div>
          <div class="arc-progress-track-wrap">
            <div class="arc-progress-track">
              <div class="arc-progress-fill" id="arc-prog-fill" style="width:33%"></div>
              <div class="arc-progress-label" id="arc-prog-lbl">1/3</div>
            </div>
            <div class="arc-crown-badge" id="arc-crown-badge">${TINY_CROWN_HTML}</div>
          </div>
        </div>
        <div class="arc-btn-row">
          <button class="arc-green-btn" id="arc-win-continue" type="button">متابعة</button>
          <button class="arc-pill-btn blue" id="arc-win-home" type="button" style="padding:10px 18px;font-size:1rem;">الرئيسية</button>
        </div>
      </div>

      <!-- Lose / Out of Balls Modal w/ +5 Balls Rescue & Real Hearts Guard -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-lose">
        <div class="arc-prelevel-card">
          <div class="arc-prelevel-header">
            <div class="arc-prelevel-title" id="arc-lose-title">انتهت الكرات!</div>
          </div>
          <div class="arc-prelevel-body">
            <div class="arc-prelevel-sub" id="arc-lose-sub">احصل على 5 كرات إضافية أو أعد المحاولة!</div>
            <div class="arc-lose-hearts" id="arc-lose-hearts">
              <img src="./assets/icons/ico_heart.png" alt="Hearts" draggable="false"/>
              <span id="arc-lose-hearts-txt">4/5</span>
            </div>
          </div>
          <div class="arc-prelevel-cta" style="flex-direction:column;gap:8px;align-items:center;">
            <button class="arc-pill-btn gold" id="arc-rescue-btn" type="button" style="font-size:1.05rem;padding:10px 22px;">
              <img src="./assets/icons/ico_coin.png" alt="Gold" draggable="false"/>
              <span id="arc-rescue-lbl">+5 كرات (150 ذهب)</span>
            </button>
            <button class="arc-pill-btn purple hidden" id="arc-refill-hearts-btn" type="button" style="font-size:0.98rem;padding:9px 20px;">
              <img src="./assets/icons/ico_heart.png" alt="Hearts" draggable="false"/>
              <span id="arc-refill-hearts-lbl">تعبئة القلوب (250 ذهب)</span>
            </button>
            <div class="arc-btn-row">
              <button class="arc-green-btn" id="arc-retry-btn" type="button" style="min-width:128px;padding:10px 22px;font-size:1.15rem;">إعادة</button>
              <button class="arc-pill-btn blue" id="arc-lose-home" type="button" style="padding:10px 18px;font-size:0.95rem;">الرئيسية</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Compact Next-Level Card (after winning inside gameplay) -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-prelevel">
        <div class="arc-prelevel-card">
          <div class="arc-prelevel-header">
            <button class="arc-close-x" id="arc-pre-close" type="button" aria-label="Close">${CLOSE_X_HTML}</button>
            <div class="arc-prelevel-title" id="arc-pre-title">الدور 3</div>
          </div>
          <div class="arc-prelevel-body">
            <div class="arc-prelevel-sub" id="arc-pre-sub">المعززات المتاحة بالمعركة:</div>
            <div class="arc-row" style="justify-content:center;gap:8px;" id="arc-pre-boosters"></div>
          </div>
          <div class="arc-prelevel-cta">
            <button class="arc-green-btn" id="arc-pre-play" type="button">العب</button>
          </div>
        </div>
      </div>

      <!-- Character Loading Interstitial -->
      <div class="arc-char-screen hidden" id="arc-char-screen">
        <img class="arc-bg-img" id="arc-char-img" src="./assets/arcade/hero_builder.jpg" alt="Hero"/>
        <div class="arc-char-name" id="arc-char-name">BETO</div>
        <div class="arc-char-bottom">
          <div class="arc-char-quote" id="arc-char-quote"></div>
          <div class="arc-loading-txt">Loading...</div>
        </div>
      </div>

      <!-- New Item Unlocked! -->
      <div class="arc-unlock-overlay hidden" id="arc-unlock-overlay">
        <div class="arc-unlock-head" id="arc-unlock-head">تم فتح<br/>عنصر جديد!</div>
        <div class="arc-unlock-center">
          <div class="arc-unlock-halo"></div>
          <div id="arc-unlock-art"></div>
          <div class="arc-unlock-item-name" id="arc-unlock-name">Color Box</div>
        </div>
        <div class="arc-tap-continue" id="arc-tap-continue">اضغط للمتابعة</div>
      </div>

      <!-- Settings Mini Modal -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-settings">
        <div class="arc-prelevel-card">
          <div class="arc-prelevel-header">
            <button class="arc-close-x" id="arc-set-close" type="button" aria-label="Close">${CLOSE_X_HTML}</button>
            <div class="arc-prelevel-title" id="arc-set-title">الإعدادات</div>
          </div>
          <div class="arc-prelevel-body">
            <div class="arc-setting-row">
              <button class="arc-mini-btn" id="arc-lang-btn" type="button">EN / عربي</button>
              <button class="arc-mini-btn" id="arc-sound-btn" type="button">الصوت</button>
            </div>
            <div class="arc-setting-row">
              <button class="arc-mini-btn" id="arc-restart-btn" type="button">إعادة الدور</button>
              <button class="arc-mini-btn alt" id="arc-home-btn" type="button">الرئيسية</button>
            </div>
            <div class="arc-setting-row">
              <button class="arc-mini-btn alt" id="arc-city-btn" type="button" style="width:100%;">دخول المملكة 3D</button>
            </div>
            <div class="arc-prelevel-sub" style="margin:6px 0 4px;font-size:0.95rem;" id="arc-jump-lbl">الانتقال السريع للدور (1–1,000,000):</div>
            <div class="arc-settings-grid" id="arc-jump-grid"></div>
            <div class="arc-jump-custom">
              <input id="arc-jump-input" type="number" min="1" max="${MAX_ARCADE_LEVEL}" placeholder="1 - 1,000,000"/>
              <button id="arc-jump-go" type="button">انطلق</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  const elBg = document.getElementById('arc-bg-img');
  const elToast = document.getElementById('arc-toast');
  const elHud = document.getElementById('arc-hud');
  const elLevelPill = document.getElementById('arc-level-pill');
  const elBallsLbl = document.getElementById('arc-balls-lbl');
  const elBallsNum = document.getElementById('arc-balls-num');
  const elSpotlight = document.getElementById('arc-spotlight');
  const elTutBubble = document.getElementById('arc-tut-bubble');
  const elConfetti = document.getElementById('arc-confetti-overlay');
  const elConfettiCanvas = document.getElementById('arc-confetti-canvas');
  const elWin = document.getElementById('arc-modal-win');
  const elWinTitle = document.getElementById('arc-win-title');
  const elWinStars = document.getElementById('arc-win-stars');
  const elWinCoins = document.getElementById('arc-win-coins');
  const elWinChips = document.getElementById('arc-win-chips');
  const elWinHome = document.getElementById('arc-win-home');
  const elFwCanvas = document.getElementById('arc-fw-canvas');
  const elProgTitle = document.getElementById('arc-prog-title');
  const elProgFill = document.getElementById('arc-prog-fill');
  const elProgLbl = document.getElementById('arc-prog-lbl');
  const elCrownBadge = document.getElementById('arc-crown-badge');
  const elWinCont = document.getElementById('arc-win-continue');
  const elLose = document.getElementById('arc-modal-lose');
  const elLoseTitle = document.getElementById('arc-lose-title');
  const elLoseSub = document.getElementById('arc-lose-sub');
  const elLoseHeartsTxt = document.getElementById('arc-lose-hearts-txt');
  const elRescueBtn = document.getElementById('arc-rescue-btn');
  const elRescueLbl = document.getElementById('arc-rescue-lbl');
  const elRefillHeartsBtn = document.getElementById('arc-refill-hearts-btn');
  const elRefillHeartsLbl = document.getElementById('arc-refill-hearts-lbl');
  const elLoseHome = document.getElementById('arc-lose-home');
  const elRetryBtn = document.getElementById('arc-retry-btn');
  const elPre = document.getElementById('arc-modal-prelevel');
  const elPreTitle = document.getElementById('arc-pre-title');
  const elPreSub = document.getElementById('arc-pre-sub');
  const elPreBoosters = document.getElementById('arc-pre-boosters');
  const elPrePlay = document.getElementById('arc-pre-play');
  const elChar = document.getElementById('arc-char-screen');
  const elCharImg = document.getElementById('arc-char-img');
  const elCharName = document.getElementById('arc-char-name');
  const elCharQuote = document.getElementById('arc-char-quote');
  const elUnlock = document.getElementById('arc-unlock-overlay');
  const elUnlockHead = document.getElementById('arc-unlock-head');
  const elUnlockArt = document.getElementById('arc-unlock-art');
  const elUnlockName = document.getElementById('arc-unlock-name');
  const elTapCont = document.getElementById('arc-tap-continue');
  const elSet = document.getElementById('arc-modal-settings');
  const elSetTitle = document.getElementById('arc-set-title');
  const elSoundBtn = document.getElementById('arc-sound-btn');
  const elHomeBtn = document.getElementById('arc-home-btn');
  const elCityBtn = document.getElementById('arc-city-btn');
  const elHudHomeBtn = document.getElementById('arc-hud-home-btn');
  const elJumpGrid = document.getElementById('arc-jump-grid');
  const elJumpLbl = document.getElementById('arc-jump-lbl');
  const elJumpInput = document.getElementById('arc-jump-input');
  const elJumpGo = document.getElementById('arc-jump-go');

  function isAr() {
    return (store.state.lang || 'ar') === 'ar';
  }

  function L() {
    return getArcadeStrings(store.state.lang || 'ar');
  }

  function triggerHaptic(kind) {
    if (store.state.settings?.haptics === false) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const patterns = { shoot: 12, glass: 8, blast: [20, 18, 28], win: [24, 30, 40] };
    try {
      navigator.vibrate(patterns[kind] || 10);
    } catch {
      // ignore unsupported environments
    }
  }

  function showToast(msg) {
    if (!elToast) return;
    clearTimeout(toastTimer);
    elToast.textContent = msg;
    elToast.classList.add('show');
    toastTimer = setTimeout(() => elToast.classList.remove('show'), 2200);
  }

  function clearAsyncTimers() {
    launchToken += 1;
    clearTimeout(confettiTimer);
    clearTimeout(charCardTimer);
    confettiTimer = null;
    charCardTimer = null;
    elConfetti.classList.remove('active');
    elChar.classList.add('hidden');
  }

  function syncLoseHeartsUI() {
    const str = L();
    const hs = store.getHeartStatus();
    if (elLoseHeartsTxt) {
      elLoseHeartsTxt.textContent = hs.isInfinite
        ? `∞ (${hs.formattedTimer})`
        : hs.isFull
          ? `${hs.current}/${hs.max}`
          : `${hs.current}/${hs.max} • ${hs.formattedTimer}`;
    }
    const outOfHearts = !hs.isInfinite && hs.current <= 0;
    if (elLoseSub) {
      elLoseSub.textContent = outOfHearts ? str.noHeartsSub : str.outOfBallsSub;
    }
    if (elRefillHeartsBtn) {
      elRefillHeartsBtn.classList.toggle('hidden', !outOfHearts);
    }
    if (elRetryBtn) {
      elRetryBtn.disabled = outOfHearts;
      elRetryBtn.style.opacity = outOfHearts ? '0.52' : '';
    }
  }

  function syncBoosterHUD() {
    ['mega', 'rocket', 'infinity', 'star'].forEach((id) => {
      const cnt = store.state.boosters?.[id] || 0;
      const elCnt = document.getElementById(`arc-bcnt-${id}`);
      if (elCnt) elCnt.textContent = String(cnt);
      const btn = root.querySelector(`.arc-boost-btn[data-boost="${id}"]`);
      if (btn) btn.classList.toggle('armed', armedBoosterUI === id);
    });
    if (elPreBoosters) {
      const map = [
        { id: 'mega', ico: './assets/icons/ico_mega.png' },
        { id: 'rocket', ico: './assets/icons/ico_rocket.png' },
        { id: 'infinity', ico: './assets/icons/ico_triple.png' },
        { id: 'star', ico: './assets/icons/ico_star.png' },
      ];
      elPreBoosters.innerHTML = map.map((b) => `
        <div class="arc-card-ico" style="position:relative;width:54px;height:54px;flex-basis:54px;">
          <img src="${b.ico}" alt="" draggable="false"/>
          <span class="arc-boost-cnt">${store.state.boosters?.[b.id] || 0}</span>
        </div>
      `).join('');
    }
  }

  function applyEquippedLoadout() {
    const loadout = store.getActiveLoadout();
    const ballSpec = getBallSpec(store.state.equippedBall);
    const cannonSpec = CANNON_SKINS.find((c) => c.id === store.state.equippedCannon) || CANNON_SKINS[0];
    engine.applyLoadout({ loadout, ballSpec, cannonSpec });
  }

  function applyLang() {
    const str = L();
    sfx.enabled = store.state.settings?.sound !== false;
    root.dir = str.dir;
    elBallsLbl.textContent = str.balls;
    elLevelPill.textContent = `${str.level} ${formatNum(currentLevel)}`;
    elTutBubble.textContent = str.tapTut;
    elWinTitle.innerHTML = isAr()
      ? `<img class="arc-well-done-img" src="./assets/arcade/title_ahsen_ar.png" alt="أحسنت!" draggable="false"/>`
      : str.wellDone;
    elProgTitle.textContent = str.unlockProg;
    elWinCont.textContent = str.cont;
    elWinHome.textContent = str.home;
    elLoseTitle.textContent = str.outOfBalls;
    elRescueLbl.textContent = str.rescueBalls;
    if (elRefillHeartsLbl) elRefillHeartsLbl.textContent = str.refillHearts;
    elRetryBtn.textContent = str.retry;
    elLoseHome.textContent = str.home;
    elPreSub.textContent = str.preSub;
    elPrePlay.textContent = str.play;
    elUnlockHead.innerHTML = str.unlockHead;
    elTapCont.textContent = str.tapContinue;
    elSetTitle.textContent = str.settings;
    elJumpLbl.textContent = str.jumpLbl;
    elJumpGo.textContent = str.go;
    elSoundBtn.textContent = sfx.enabled ? str.soundOn : str.soundOff;
    document.getElementById('arc-restart-btn').textContent = str.restart;
    elHomeBtn.textContent = str.home;
    elCityBtn.textContent = str.enterKingdom;
    syncLoseHeartsUI();
    renderJumpGrid();
    syncBoosterHUD();
  }

  function renderJumpGrid() {
    elJumpGrid.innerHTML = '';
    for (let lv = 1; lv <= TOTAL_ARCADE_LEVELS; lv++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `arc-lvl-pill ${lv === currentLevel ? 'active' : ''}`;
      b.textContent = String(lv);
      b.onclick = () => {
        elSet.classList.add('hidden');
        launchLevel(lv, { showCharCard: Boolean(ARCADE_CHARACTER_CARDS[lv]), showUnlock: false });
      };
      elJumpGrid.appendChild(b);
    }
  }

  function renderWinModal(cfg, { stars = 3, totalEarned = 80, diamondsEarned = 3, seasonXpEarned = 75 } = {}) {
    elWinStars.querySelectorAll('img').forEach((im, idx) => {
      im.classList.toggle('dim', idx >= stars);
    });
    elWinCoins.textContent = String(totalEarned);
    elWinChips.innerHTML = `
      ${diamondsEarned > 0 ? `<span class="arc-win-chip"><img src="./assets/icons/icon_diamond.png" alt="" draggable="false"/>+${diamondsEarned}</span>` : ''}
      ${seasonXpEarned > 0 ? `<span class="arc-win-chip"><img src="./assets/icons/ico_eye_horus.png" alt="" draggable="false"/>+${seasonXpEarned} XP</span>` : ''}
    `;
    const step = cfg.progressStep || 1;
    elProgFill.style.width = `${Math.round((step / 3) * 100)}%`;
    elProgLbl.textContent = `${step}/3`;
    elCrownBadge.classList.toggle('glow', step >= 3);
    elWin.classList.remove('hidden');
    fwHandle = { active: true };
    startFireworks(elFwCanvas, fwHandle);
  }

  function persistSeenUnlocks() {
    writeArcadeSave({
      ...(loadLegacyArcadeSave() || {}),
      migratedToStoreV1: true,
      level: store.state.currentLevel || currentLevel,
      seenUnlocks: Array.from(seenUnlocks),
    });
  }

  function exitOverlay({ invokeLobbyCallback = true } = {}) {
    isOpen = false;
    clearAsyncTimers();
    fwHandle.active = false;
    pendingLaunch = null;
    pendingStartBooster = null;
    elHud.classList.add('hidden');
    elWin.classList.add('hidden');
    elLose.classList.add('hidden');
    elPre.classList.add('hidden');
    elSet.classList.add('hidden');
    elSpotlight.classList.add('hidden');
    elUnlock.classList.add('hidden');
    engine.paused = true;
    engine.armBooster(null);
    engine.setActive(false);
    root.style.display = 'none';
    const appFrame = document.getElementById('app-frame');
    if (appFrame) appFrame.style.display = '';
    if (invokeLobbyCallback && callbacks.onExitToLobby) {
      callbacks.onExitToLobby();
    }
  }

  const engine = new ArcadeEngine(document.getElementById('arc-canvas'), {
    onReady: () => {
      engineReady = true;
      applyEquippedLoadout();
      if (pendingLaunch) {
        const req = pendingLaunch;
        pendingLaunch = null;
        launchLevel(req.level, req.opts);
      } else {
        engine.paused = true;
      }
    },
    onHudUpdate: ({ level, env, balls }) => {
      const str = L();
      elBallsNum.textContent = String(balls);
      if (BG_MAP[env] && !elBg.src.endsWith(BG_MAP[env].slice(1))) {
        elBg.src = BG_MAP[env];
      }
      elLevelPill.textContent = `${str.level} ${formatNum(level)}`;
      elPreTitle.textContent = `${str.level} ${formatNum(level)}`;
    },
    onFirstTap: () => {
      elSpotlight.classList.add('hidden');
    },
    onBoosterState: (b) => {
      armedBoosterUI = b;
      syncBoosterHUD();
    },
    onBoosterConsumed: (b) => {
      store.consumeBooster(b);
      if (b === 'rocket') store.incrementMission('tnt', 1);
      syncBoosterHUD();
    },
    onSound: (kind, intensity) => sfx.play(kind, intensity),
    onHaptic: (kind) => triggerHaptic(kind),
    onTntDetonated: () => store.incrementMission('tnt', 1),
    onWin: ({ level, ballsLeft, totalBalls, piecesSmashed, skillBonusCoins = 0, isSuperHard }) => {
      if (!isOpen) return;
      const runId = activeRunId;
      if (completedRunIds.has(runId)) return;
      if (engine.targetRegistry && engine.targetRegistry.remainingCount > 0) return;
      completedRunIds.add(runId);
      sfx.play('win', 1.0);
      const cfg = getArcadeLevel(level);
      const ratio = totalBalls > 0 ? ballsLeft / totalBalls : 0.4;
      const stars = ratio >= 0.38 ? 3 : ratio >= 0.16 ? 2 : 1;
      const summary = store.recordLevelWin({
        levelNum: level,
        piecesSmashed,
        ballsLeft,
        skillBonusCoins,
        isSuperHard,
        stars,
        runId,
      });

      const tok = launchToken;
      elConfetti.classList.add('active');
      runConfetti(elConfettiCanvas, 1150);
      clearTimeout(confettiTimer);
      confettiTimer = setTimeout(() => {
        if (!isOpen || tok !== launchToken) return;
        elConfetti.classList.remove('active');
        renderWinModal(cfg, {
          stars,
          totalEarned: summary.totalEarned || 10,
          diamondsEarned: summary.diamondsEarned || 0,
          seasonXpEarned: summary.seasonXpEarned || 0,
        });
      }, 1150);
    },
    onLose: ({ piecesSmashed }) => {
      if (!isOpen) return;
      store.recordLevelFail(piecesSmashed || 0);
      syncLoseHeartsUI();
      elLose.classList.remove('hidden');
    },
  });

  function launchLevel(lv, { showCharCard = false, showUnlock = false, forceUnlock = false, startBooster = null } = {}) {
    clearAsyncTimers();
    const tok = launchToken;
    const clamped = Math.max(1, Math.min(MAX_ARCADE_LEVEL, Math.floor(lv || 1)));
    currentLevel = clamped;
    activeRunId = `arc_${clamped}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    pendingStartBooster = startBooster && (store.state.boosters?.[startBooster] || 0) > 0 ? startBooster : null;

    isOpen = true;
    const appFrame = document.getElementById('app-frame');
    if (appFrame) appFrame.style.display = 'none';
    root.style.display = 'flex';

    if (!engineReady) {
      pendingLaunch = { level: clamped, opts: { showCharCard, showUnlock, forceUnlock, startBooster } };
      applyLang();
      return;
    }

    elHud.classList.remove('hidden');
    elSpotlight.classList.add('hidden');
    elWin.classList.add('hidden');
    elLose.classList.add('hidden');
    elPre.classList.add('hidden');
    elUnlock.classList.add('hidden');
    elSet.classList.add('hidden');
    fwHandle.active = false;
    engine.armBooster(null);

    applyLang();
    applyEquippedLoadout();
    engine.handleResize();
    engine.setActive(true);

    const cfg = getArcadeLevel(clamped);
    elBg.src = BG_MAP[cfg.env] || BG_MAP.oasis;

    const armPendingBooster = () => {
      if (pendingStartBooster && (store.state.boosters?.[pendingStartBooster] || 0) > 0) {
        engine.armBooster(pendingStartBooster);
      }
      pendingStartBooster = null;
    };

    const proceedToPlay = () => {
      if (!isOpen || tok !== launchToken) return;
      engine.loadLevel(clamped);
      engine.handleResize();
      engine.paused = false;

      const unlockMeta = cfg.unlockItem ? ARCADE_UNLOCK_META[cfg.unlockItem] : null;
      const shouldShowUnlock = Boolean(unlockMeta && (forceUnlock || (showUnlock && !seenUnlocks.has(unlockMeta.id))));
      if (shouldShowUnlock) {
        seenUnlocks.add(unlockMeta.id);
        persistSeenUnlocks();
        elUnlockArt.innerHTML = renderUnlockArt3D(unlockMeta.id);
        elUnlockName.textContent = isAr() ? unlockMeta.nameAr : unlockMeta.nameEn;
        elUnlock.classList.remove('hidden');
        engine.paused = true;
      } else {
        if (cfg.tutorial) {
          elSpotlight.classList.remove('hidden');
        }
        armPendingBooster();
      }
    };

    const card = ARCADE_CHARACTER_CARDS[clamped];
    if (showCharCard && card) {
      elChar.style.background = card.bgGrad;
      elCharImg.src = card.img;
      elCharName.textContent = isAr() ? card.nameAr : card.nameEn;
      elCharQuote.textContent = isAr() ? card.quoteAr : card.quoteEn;
      elChar.classList.remove('hidden');
      engine.loadLevel(clamped);
      engine.paused = true;
      clearTimeout(charCardTimer);
      charCardTimer = setTimeout(() => {
        if (!isOpen || tok !== launchToken) return;
        elChar.classList.add('hidden');
        proceedToPlay();
      }, 1750);
    } else {
      proceedToPlay();
    }
  }

  // ==================== BUTTON BINDINGS ====================
  root.querySelectorAll('.arc-boost-btn').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.boost;
      const cnt = store.state.boosters?.[id] || 0;
      if (cnt <= 0) {
        if (callbacks.onOpenShop) {
          exitOverlay({ invokeLobbyCallback: false });
          callbacks.onOpenShop('boosters');
        } else {
          showToast(L().outOfBooster);
        }
        return;
      }
      engine.armBooster(id);
    };
  });

  elUnlock.onclick = () => {
    elUnlock.classList.add('hidden');
    engine.paused = false;
    if (pendingStartBooster && (store.state.boosters?.[pendingStartBooster] || 0) > 0) {
      engine.armBooster(pendingStartBooster);
    }
    pendingStartBooster = null;
  };

  elWinCont.onclick = () => {
    fwHandle.active = false;
    elWin.classList.add('hidden');
    const nextLv = Math.min(MAX_ARCADE_LEVEL, currentLevel + 1);
    currentLevel = nextLv;
    if (nextLv === 2) {
      launchLevel(2, { showCharCard: false, showUnlock: false });
    } else {
      elPreTitle.textContent = `${L().level} ${formatNum(nextLv)}`;
      syncBoosterHUD();
      elPre.classList.remove('hidden');
    }
  };

  elWinHome.onclick = () => exitOverlay();
  elLoseHome.onclick = () => exitOverlay();
  elHudHomeBtn.onclick = () => exitOverlay();
  elHomeBtn.onclick = () => exitOverlay();

  elRescueBtn.onclick = () => {
    const str = L();
    if (!store.spendCoins(150)) {
      showToast(str.needGoldRescue);
      return;
    }
    elLose.classList.add('hidden');
    engine.addBonusBalls(5);
    sfx.play('win', 0.85);
    showToast(str.addedBalls);
  };

  if (elRefillHeartsBtn) {
    elRefillHeartsBtn.onclick = () => {
      const str = L();
      const res = store.refillHeartsWithGold(250);
      if (!res.ok) {
        showToast(str.needGoldHearts);
        return;
      }
      sfx.play('win', 0.85);
      syncLoseHeartsUI();
      showToast(str.heartsRefilled);
    };
  }

  elPrePlay.onclick = () => {
    if (!store.canPlayWithHearts()) {
      showToast(L().noHeartsSub);
      return;
    }
    launchLevel(currentLevel, { showCharCard: Boolean(ARCADE_CHARACTER_CARDS[currentLevel]), showUnlock: true });
  };

  document.getElementById('arc-pre-close').onclick = () => {
    elPre.classList.add('hidden');
    exitOverlay();
  };

  elRetryBtn.onclick = () => {
    if (!store.canPlayWithHearts()) {
      syncLoseHeartsUI();
      showToast(L().noHeartsSub);
      return;
    }
    launchLevel(currentLevel, { showCharCard: false, showUnlock: false });
  };

  document.getElementById('arc-gear-btn').onclick = () => {
    engine.paused = true;
    applyLang();
    elSet.classList.remove('hidden');
  };
  document.getElementById('arc-set-close').onclick = () => {
    elSet.classList.add('hidden');
    if (isOpen) engine.paused = false;
  };
  document.getElementById('arc-lang-btn').onclick = () => {
    store.state.lang = isAr() ? 'en' : 'ar';
    store.save();
    applyLang();
    engine._emitHud();
    if (callbacks.onSettingsChanged) callbacks.onSettingsChanged();
  };
  elSoundBtn.onclick = () => {
    sfx.enabled = !sfx.enabled;
    store.state.settings.sound = sfx.enabled;
    store.save();
    applyLang();
    if (callbacks.onSettingsChanged) callbacks.onSettingsChanged();
  };
  document.getElementById('arc-restart-btn').onclick = () => {
    elSet.classList.add('hidden');
    launchLevel(currentLevel, { showCharCard: false, showUnlock: false });
  };
  elCityBtn.onclick = () => {
    exitOverlay({ invokeLobbyCallback: false });
    if (callbacks.onOpenCity) callbacks.onOpenCity();
  };
  const goCustomLevel = () => {
    const raw = parseInt(elJumpInput.value, 10);
    if (!Number.isFinite(raw)) return;
    const lv = Math.max(1, Math.min(MAX_ARCADE_LEVEL, raw));
    elSet.classList.add('hidden');
    launchLevel(lv, { showCharCard: Boolean(ARCADE_CHARACTER_CARDS[lv]), showUnlock: false });
  };
  elJumpGo.onclick = goCustomLevel;
  elJumpInput.onkeydown = (e) => {
    if (e.key === 'Enter') goCustomLevel();
  };

  applyLang();

  // QA & debug interface for end-to-end automated testing
  window.__egyArcade = {
    engine,
    store,
    openLevel: (lv, opts = {}) => launchLevel(lv, opts),
    loadLevel: (lv, opts = {}) => launchLevel(lv, opts),
    exitToLobby: () => exitOverlay(),
    armBooster: (b) => engine.armBooster(b),
    applyEquippedLoadout,
    showAimPreview: (x, y) => engine.showAimPreviewAtClient(x, y),
    getTrajectoryDebug: (x, y) => engine.getTrajectoryDebug(x, y),
    setLang: (l) => {
      store.state.lang = l;
      store.save();
      applyLang();
      engine._emitHud();
      if (callbacks.onSettingsChanged) callbacks.onSettingsChanged();
    },
    fireAtClient: (x, y) => engine.fireAtClientPoint(x, y),
    fireAtWorldPoint: (x, y, z = 0) => engine.fireAtWorldPoint(x, y, z),
    triggerWinPreview: () => {
      const cfg = getArcadeLevel(currentLevel);
      engine.outcome = 'won';
      renderWinModal(cfg, { stars: 3, totalEarned: 185, diamondsEarned: 5, seasonXpEarned: 105 });
    },
    triggerLosePreview: () => {
      engine.outcome = 'lost';
      syncLoseHeartsUI();
      elLose.classList.remove('hidden');
    },
    showPreLevel: (lv) => {
      elWin.classList.add('hidden');
      currentLevel = lv;
      elPreTitle.textContent = `${L().level} ${formatNum(lv)}`;
      syncBoosterHUD();
      elPre.classList.remove('hidden');
    },
    showCharCard: (lv) => {
      const card = ARCADE_CHARACTER_CARDS[lv];
      if (!card) return;
      elChar.style.background = card.bgGrad;
      elCharImg.src = card.img;
      elCharName.textContent = isAr() ? card.nameAr : card.nameEn;
      elCharQuote.textContent = isAr() ? card.quoteAr : card.quoteEn;
      elChar.classList.remove('hidden');
    },
    hideCharCard: () => elChar.classList.add('hidden'),
    isVisible: () => isOpen,
    getState: () => ({
      isOpen,
      level: currentLevel,
      ready: engine.ready,
      paused: engine.paused,
      outcome: engine.outcome,
      balls: engine.ballsLeft,
      totalBalls: engine.totalBalls,
      activeBalls: engine.projectiles.length,
      remaining: engine.targetRegistry
        ? engine.targetRegistry.remainingCount
        : engine.items.filter((i) => i.isTarget !== false && !i.cleared).length,
      total: engine.targetRegistry ? engine.targetRegistry.totalTargets : engine.items.length,
      rawItemsRemaining: engine.items.filter((i) => !i.cleared).length,
      rawItemsTotal: engine.items.length,
      registrySnapshot: engine.targetRegistry ? engine.targetRegistry.getSnapshot() : null,
      staticCollidersCount: engine.staticColliders.length,
      skillBonusCoins: engine.skillBonusCoins || 0,
      movingTables: engine.movingTables.length,
      movingShields: engine.movingShields.length,
      armedBooster: engine.armedBooster,
      coins: store.state.coins,
      diamonds: store.state.diamonds,
      hearts: store.getHeartStatus(),
      loadout: { ...engine.loadout },
      boosters: { ...store.state.boosters },
    }),
  };

  singleton = {
    setCallbacks(next) {
      callbacks = { ...callbacks, ...next };
    },
    openLevel: launchLevel,
    exitOverlay,
  };
  return singleton;
}

export function openArcadeLevel(levelNum, options = {}) {
  const { startBooster = null, showUnlock = true, showCharCard = false, ...callbacks } = options;
  const ctrl = ensureArcadeController(callbacks);
  ctrl.openLevel(levelNum, { startBooster, showUnlock, showCharCard });
  return ctrl;
}

export function hideArcadeOverlay() {
  if (singleton) singleton.exitOverlay({ invokeLobbyCallback: false });
}

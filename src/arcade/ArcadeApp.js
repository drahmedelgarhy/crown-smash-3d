// EGYSMASH Arcade — Complete Full-Flow Controller
// 3s Splash -> Lv1 Spotlight Tap-to-Fire -> Confetti -> Well Done Fireworks (1/3..3/3)
// -> Pre-Level Card -> Character Loading Card -> New Item Unlocked (Color Box / Wooden Box / Jam Jar)
// -> Oasis / Freshwater Lagoon / Alexandria Beach progression (12 handcrafted levels + cycle!)

import './arcade.css';
import './arcade-meta.css';
import { ArcadeEngine } from './ArcadeEngine.js';
import { ARCADE_CHARACTER_CARDS, ARCADE_UNLOCK_META, MAX_ARCADE_LEVEL, TOTAL_ARCADE_LEVELS, getArcadeLevel } from './ArcadeLevels.js';
import { ArcadeMetaUI, formatNum } from './ArcadeMetaUI.js';
import { store } from '../state/Store.js';
import { BALL_CATALOG } from '../state/SeasonSystem.js';
import { CANNON_SKINS } from '../game/AssetFactory.js';

const SAVE_KEY = 'egysmash_arcade_v1';

const BG_MAP = {
  oasis: './assets/arcade/bg_oasis.jpg',
  lagoon: './assets/arcade/bg_lagoon.jpg',
  beach: './assets/arcade/bg_beach.jpg',
  alpine: './assets/arcade/bg_alpine.jpg',
  waterfall: './assets/arcade/bg_waterfall.jpg',
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return { level: 1, coins: 0, lang: 'ar', sound: true, seenUnlocks: [] };
}

function writeSave(s) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

// Multi-layered Realistic Material-Specific Web Audio Foley SFX (zero external MP3 lag!)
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
    // Gentle per-kind throttle so collapsing cascades sound rich, never distorted!
    const minGap = kind === 'glass' ? 0.055 : kind === 'shoot' ? 0.05 : 0.065;
    if (this._lastPlay[kind] && now - this._lastPlay[kind] < minGap) return;
    this._lastPlay[kind] = now;
    const v = Math.max(0.25, Math.min(1.0, intensity));

    if (kind === 'shoot') {
      // Punchy royal cannon boom: sub-bass thump + tight filtered black-powder burst!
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
      // Authentic crisp glass crash: white-noise crack transient + 8 scattered crystalline tinkles!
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
      // Gentle crystalline glass clink when leaning/sliding without breaking!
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
      // Warm solid oak cavity knock + crisp dry transient snap!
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
      // Crisp hollow tin can clink!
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
      // Crisp painted wood/plastic block clack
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

// Real Blender 4.0.2 Cycles 3D studio renders of the ACTUAL in-game GLB assets (zero flat SVGs!)
function renderUnlockArt3D(itemId) {
  const fileMap = {
    colorBox: 'ico_unlock_colorbox_3d.png',
    woodBox: 'ico_unlock_woodbox_3d.png',
    jamJar: 'ico_unlock_jamjar_3d.png',
  };
  const file = fileMap[itemId] || 'ico_unlock_jamjar_3d.png';
  return `<img class="arc-unlock-item-art" src="./assets/arcade/${file}" alt="${itemId}" draggable="false"/>`;
}

const LOCK_SVG = `<img class="arc-ico-3d lock" src="./assets/arcade/ico_lock_3d.png" alt="Locked" draggable="false"/>`;
const GEAR_HTML = `<img class="arc-ico-3d gear" src="./assets/arcade/ico_gear_3d.png" alt="Settings" draggable="false"/>`;
const CLOSE_X_HTML = `<img class="arc-ico-3d closex" src="./assets/arcade/ico_close_x_3d.png" alt="Close" draggable="false"/>`;
const TINY_CROWN_SVG = `<img class="arc-ico-3d crown" src="./assets/arcade/ico_crown_3d.png" alt="Crown" draggable="false"/>`;

function buildLogoHTML() {
  return `
    <div class="arc-logo-wrap">
      <img class="arc-logo-3d-img" src="./assets/arcade/logo_egysmash_3d.png" alt="EGYSMASH" draggable="false"/>
    </div>`;
}

// Lightweight canvas confetti burst
function runConfetti(canvas, durationMs = 1300) {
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

// Animated night fireworks behind Well Done! screen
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

export function mountArcadeApp() {
  if (document.getElementById('egysmash-arcade-root')) return;
  const legacy = document.getElementById('app-frame');
  if (legacy) legacy.style.display = 'none';

  const save = loadSave();
  // Safe one-time migration from legacy arcade save into unified GameStore (zero data loss!)
  if (!save.migratedToStoreV1) {
    if ((save.level || 1) > (store.state.currentLevel || 1)) {
      store.state.currentLevel = save.level;
    }
    if ((save.coins || 0) > 0) {
      store.state.coins = (store.state.coins || 0) + save.coins;
    }
    if (save.lang === 'ar' || save.lang === 'en') {
      store.state.lang = save.lang;
    }
    store.save();
    save.migratedToStoreV1 = true;
    writeSave(save);
  } else {
    save.lang = store.state.lang || save.lang || 'ar';
  }

  const sfx = new ArcadeSFX();
  sfx.enabled = save.sound !== false;
  let fwHandle = { active: false };
  let currentLevel = Math.max(1, store.state.currentLevel || save.level || 1);
  let activeRunId = `arc_${currentLevel}_${Date.now()}`;
  let armedBoosterUI = null;

  const root = document.createElement('div');
  root.id = 'egysmash-arcade-root';
  root.innerHTML = `
    <div class="arc-stage" id="arc-stage">
      <img class="arc-bg-img" id="arc-bg-img" src="${BG_MAP.oasis}" alt="BG"/>
      <canvas id="arc-canvas"></canvas>

      <!-- Clean Gameplay HUD w/ Home Button & 4 Live Physics Booster Medallions -->
      <div class="arc-hud" id="arc-hud">
        <div class="arc-hud-top">
          <div style="display:flex;align-items:flex-start;gap:8px;">
            <button class="arc-hud-home-btn" id="arc-hud-home-btn" type="button" aria-label="Home">
              <img src="./assets/icons/nav_home.png" alt="Home" draggable="false"/>
            </button>
            <div class="arc-balls-box">
              <div class="arc-balls-label" id="arc-balls-lbl">Balls</div>
              <div class="arc-balls-well"><div class="arc-balls-num" id="arc-balls-num">30</div></div>
            </div>
          </div>
          <button class="arc-gear-btn" id="arc-gear-btn" aria-label="Settings">${GEAR_HTML}</button>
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

      <!-- Well Done! Fireworks Victory Modal w/ 3 Stars + Real Rewards -->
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
          <div class="arc-progress-title" id="arc-prog-title">Complete levels to unlock new item!</div>
          <div class="arc-progress-track-wrap">
            <div class="arc-progress-track">
              <div class="arc-progress-fill" id="arc-prog-fill" style="width:33%"></div>
              <div class="arc-progress-label" id="arc-prog-lbl">1/3</div>
            </div>
            <div class="arc-crown-badge" id="arc-crown-badge">${TINY_CROWN_SVG}</div>
          </div>
        </div>
        <div class="arc-btn-row">
          <button class="arc-green-btn" id="arc-win-continue">Continue</button>
          <button class="arc-pill-btn blue" id="arc-win-home" type="button" style="padding:10px 18px;font-size:1rem;">الرئيسية</button>
        </div>
      </div>

      <!-- Lose / Out of Balls Modal w/ +5 Balls Rescue -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-lose">
        <div class="arc-prelevel-card">
          <div class="arc-prelevel-header">
            <div class="arc-prelevel-title" id="arc-lose-title">انتهت الكرات!</div>
          </div>
          <div class="arc-prelevel-body">
            <div class="arc-prelevel-sub" id="arc-lose-sub">حاول مرة أخرى وأسقط كل القطع!</div>
          </div>
          <div class="arc-prelevel-cta" style="flex-direction:column;gap:8px;align-items:center;">
            <button class="arc-pill-btn gold" id="arc-rescue-btn" type="button" style="font-size:1.05rem;padding:10px 22px;">
              <img src="./assets/icons/ico_coin.png" alt="Gold" draggable="false"/>
              <span id="arc-rescue-lbl">+5 كرات (150 ذهب)</span>
            </button>
            <div class="arc-btn-row">
              <button class="arc-green-btn" id="arc-retry-btn" style="min-width:128px;padding:10px 22px;font-size:1.15rem;">إعادة</button>
              <button class="arc-pill-btn blue" id="arc-lose-home" type="button" style="padding:10px 18px;font-size:0.95rem;">الرئيسية</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Pre-Level Compact Card -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-prelevel">
        <div class="arc-prelevel-card">
          <div class="arc-prelevel-header">
            <button class="arc-close-x" id="arc-pre-close" aria-label="Close">${CLOSE_X_HTML}</button>
            <div class="arc-prelevel-title" id="arc-pre-title">Level 3</div>
          </div>
          <div class="arc-prelevel-body">
            <div class="arc-prelevel-sub" id="arc-pre-sub">المعززات المتاحة بالمعركة:</div>
            <div class="arc-row" style="justify-content:center;gap:8px;" id="arc-pre-boosters"></div>
          </div>
          <div class="arc-prelevel-cta">
            <button class="arc-green-btn" id="arc-pre-play">Play</button>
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
        <div class="arc-unlock-head" id="arc-unlock-head">New Item<br/>Unlocked!</div>
        <div class="arc-unlock-center">
          <div class="arc-unlock-halo"></div>
          <div id="arc-unlock-art"></div>
          <div class="arc-unlock-item-name" id="arc-unlock-name">Color Box</div>
        </div>
        <div class="arc-tap-continue" id="arc-tap-continue">Tap to Continue</div>
      </div>

      <!-- Settings Mini Modal (with Quick Level 1-1,000,000 Jump & Home & Kingdom 3D switch!) -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-settings">
        <div class="arc-prelevel-card">
          <div class="arc-prelevel-header">
            <button class="arc-close-x" id="arc-set-close" aria-label="Close">${CLOSE_X_HTML}</button>
            <div class="arc-prelevel-title" id="arc-set-title">الإعدادات</div>
          </div>
          <div class="arc-prelevel-body">
            <div class="arc-setting-row">
              <button class="arc-mini-btn" id="arc-lang-btn">EN / عربي</button>
              <button class="arc-mini-btn" id="arc-sound-btn">الصوت</button>
            </div>
            <div class="arc-setting-row">
              <button class="arc-mini-btn" id="arc-restart-btn">إعادة الدور</button>
              <button class="arc-mini-btn alt" id="arc-home-btn">الرئيسية</button>
            </div>
            <div class="arc-setting-row">
              <button class="arc-mini-btn alt" id="arc-classic-btn" style="width:100%;">دخول المملكة 3D</button>
            </div>
            <div class="arc-prelevel-sub" style="margin:6px 0 4px;font-size:0.95rem;" id="arc-jump-lbl">الانتقال السريع للدور:</div>
            <div class="arc-settings-grid" id="arc-jump-grid"></div>
            <div class="arc-jump-custom">
              <input id="arc-jump-input" type="number" min="1" max="${MAX_ARCADE_LEVEL}" placeholder="1 - 1,000,000"/>
              <button id="arc-jump-go">انطلق</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 3-Second Full-Screen Splash -->
      <div class="arc-splash" id="arc-splash">
        <img class="arc-bg-img" src="./assets/arcade/splash_egy.jpg" alt="EGYSMASH"/>
        <div style="position:relative;z-index:3;">${buildLogoHTML()}</div>
        <div class="arc-loading-txt">Loading...</div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  const elBg = document.getElementById('arc-bg-img');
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
  const elRescueBtn = document.getElementById('arc-rescue-btn');
  const elRescueLbl = document.getElementById('arc-rescue-lbl');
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
  const elHudHomeBtn = document.getElementById('arc-hud-home-btn');
  const elJumpGrid = document.getElementById('arc-jump-grid');
  const elJumpLbl = document.getElementById('arc-jump-lbl');
  const elJumpInput = document.getElementById('arc-jump-input');
  const elJumpGo = document.getElementById('arc-jump-go');
  const elSplash = document.getElementById('arc-splash');

  function isAr() { return save.lang === 'ar'; }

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
    const ball = BALL_CATALOG.find((b) => b.id === store.state.equippedBall) || BALL_CATALOG[0];
    const cannon = CANNON_SKINS.find((c) => c.id === store.state.equippedCannon) || CANNON_SKINS[0];
    engine.applyLoadout({
      ballId: ball.id,
      ballHex: ball.bodyHex,
      ballAccentHex: ball.accentHex,
      cannonBodyHex: cannon.id === 'giza' ? 0xd91c28 : cannon.body,
      cannonCollarHex: cannon.id === 'giza' ? 0x0b6cff : cannon.collar,
      cannonAccentHex: cannon.accent,
    });
  }

  const metaUI = new ArcadeMetaUI(root, {
    isAr,
    onSound: (k, v) => sfx.play(k, v),
    onPlayLevel: (lv) => {
      const isFirstTutorial = lv === 1 && !(store.state.completedLevels || []).includes(1);
      if (isFirstTutorial) {
        launchLevel(1, { showCharCard: false, showUnlock: false });
      } else {
        currentLevel = lv;
        elPreTitle.textContent = isAr() ? `الدور ${formatNum(lv)}` : `Level ${formatNum(lv)}`;
        syncBoosterHUD();
        elPre.classList.remove('hidden');
      }
    },
    onOpenSettings: () => {
      engine.paused = true;
      applyLang();
      elSet.classList.remove('hidden');
    },
    onLoadoutChanged: () => {
      syncBoosterHUD();
      applyEquippedLoadout();
    },
    onJumpClassicCity: () => {
      window.location.href = `${window.location.pathname}?classic=1&open=city`;
    },
  });

  const elHud = document.getElementById('arc-hud');

  function showLobby(tab = 'home') {
    fwHandle.active = false;
    elHud.classList.add('hidden');
    elWin.classList.add('hidden');
    elLose.classList.add('hidden');
    elPre.classList.add('hidden');
    elSet.classList.add('hidden');
    elSpotlight.classList.add('hidden');
    elUnlock.classList.add('hidden');
    engine.paused = true;
    engine.armBooster(null);
    metaUI.showShell(tab);
  }

  function applyLang() {
    root.dir = isAr() ? 'rtl' : 'ltr';
    elBallsLbl.textContent = isAr() ? 'الكرات' : 'Balls';
    elTutBubble.textContent = isAr() ? 'اضغط على القطع لإطلاق المدفع!' : 'Tap on items to fire the cannon.';
    elWinTitle.innerHTML = isAr()
      ? `<img class="arc-well-done-img" src="./assets/arcade/title_ahsen_ar.png" alt="أحسنت!" draggable="false"/>`
      : 'Well Done!';
    elProgTitle.textContent = isAr() ? 'أكمل الأدوار لفتح عنصر جديد!' : 'Complete levels to unlock new item!';
    elWinCont.textContent = isAr() ? 'متابعة' : 'Continue';
    elWinHome.textContent = isAr() ? 'الرئيسية' : 'Home';
    elLoseTitle.textContent = isAr() ? 'انتهت الكرات!' : 'Out of Balls!';
    elLoseSub.textContent = isAr() ? 'احصل على 5 كرات إضافية أو أعد المحاولة!' : 'Get 5 extra balls or retry!';
    elRescueLbl.textContent = isAr() ? '+5 كرات (150 ذهب)' : '+5 Balls (150 Gold)';
    elRetryBtn.textContent = isAr() ? 'إعادة' : 'Retry';
    elLoseHome.textContent = isAr() ? 'الرئيسية' : 'Home';
    elPreSub.textContent = isAr() ? 'المعززات المتاحة بالمعركة:' : 'Available Battle Boosters:';
    elPrePlay.textContent = isAr() ? 'العب' : 'Play';
    elUnlockHead.innerHTML = isAr() ? 'تم فتح<br/>عنصر جديد!' : 'New Item<br/>Unlocked!';
    elTapCont.textContent = isAr() ? 'اضغط للمتابعة' : 'Tap to Continue';
    elSetTitle.textContent = isAr() ? 'الإعدادات' : 'Settings';
    elJumpLbl.textContent = isAr() ? 'الانتقال السريع للدور (1–1,000,000):' : 'Jump to Level (1–1,000,000):';
    elJumpGo.textContent = isAr() ? 'انطلق' : 'Go';
    elSoundBtn.textContent = sfx.enabled ? (isAr() ? 'الصوت' : 'Sound') : (isAr() ? 'صامت' : 'Muted');
    document.getElementById('arc-restart-btn').textContent = isAr() ? 'إعادة الدور' : 'Restart';
    elHomeBtn.textContent = isAr() ? 'الرئيسية' : 'Home';
    document.getElementById('arc-classic-btn').textContent = isAr() ? 'دخول المملكة 3D' : 'Enter 3D Kingdom';
    renderJumpGrid();
    syncBoosterHUD();
    metaUI.refreshTopBar(getArcadeLevel(currentLevel));
  }

  function renderJumpGrid() {
    elJumpGrid.innerHTML = '';
    for (let lv = 1; lv <= TOTAL_ARCADE_LEVELS; lv++) {
      const b = document.createElement('button');
      b.className = `arc-lvl-pill ${lv === currentLevel ? 'active' : ''}`;
      b.textContent = String(lv);
      b.onclick = () => {
        elSet.classList.add('hidden');
        metaUI.hideShell();
        engine.paused = false;
        launchLevel(lv, { showCharCard: Boolean(ARCADE_CHARACTER_CARDS[lv]), showUnlock: true });
      };
      elJumpGrid.appendChild(b);
    }
  }

  let splashDismissed = false;
  let engineReady = false;
  let minSplashDone = false;
  const tryHideSplash = () => {
    if (splashDismissed || !engineReady || !minSplashDone) return;
    splashDismissed = true;
    elSplash.classList.add('hidden');
    showLobby('home');
  };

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

  const engine = new ArcadeEngine(document.getElementById('arc-canvas'), {
    onReady: () => {
      engineReady = true;
      engine.loadLevel(currentLevel);
      engine.paused = true;
      applyEquippedLoadout();
      tryHideSplash();
    },
    onHudUpdate: ({ level, env, balls }) => {
      elBallsNum.textContent = String(balls);
      if (BG_MAP[env] && !elBg.src.endsWith(BG_MAP[env].slice(1))) {
        elBg.src = BG_MAP[env];
      }
      elPreTitle.textContent = isAr() ? `الدور ${formatNum(level)}` : `Level ${formatNum(level)}`;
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
      syncBoosterHUD();
      metaUI.refreshTopBar();
    },
    onSound: (kind, intensity) => sfx.play(kind, intensity),
    onWin: ({ level, ballsLeft, totalBalls, piecesSmashed, isSuperHard }) => {
      sfx.play('win', 1.0);
      const cfg = getArcadeLevel(level);
      const ratio = totalBalls > 0 ? ballsLeft / totalBalls : 0.4;
      const stars = ratio >= 0.38 ? 3 : ratio >= 0.16 ? 2 : 1;
      const summary = store.recordLevelWin({
        levelNum: level,
        piecesSmashed,
        ballsLeft,
        isSuperHard,
        stars,
        runId: activeRunId,
      });
      save.coins = store.state.coins;
      save.level = Math.max(level + 1, store.state.currentLevel || 1);
      writeSave(save);
      metaUI.refreshTopBar(getArcadeLevel(save.level));

      elConfetti.classList.add('active');
      runConfetti(elConfettiCanvas, 1200);
      setTimeout(() => {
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
      store.recordLevelFail(piecesSmashed || 0);
      elLose.classList.remove('hidden');
    },
  });

  function launchLevel(lv, { showCharCard = false, showUnlock = false } = {}) {
    currentLevel = lv;
    activeRunId = `arc_${lv}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
    save.level = lv;
    writeSave(save);
    metaUI.hideShell();
    elHud.classList.remove('hidden');
    renderJumpGrid();
    syncBoosterHUD();
    applyEquippedLoadout();

    const cfg = getArcadeLevel(lv);
    elBg.src = BG_MAP[cfg.env] || BG_MAP.oasis;
    elSpotlight.classList.add('hidden');
    elWin.classList.add('hidden');
    elLose.classList.add('hidden');
    elPre.classList.add('hidden');
    elUnlock.classList.add('hidden');
    fwHandle.active = false;
    engine.armBooster(null);

    const proceedToPlay = () => {
      engine.loadLevel(lv);
      engine.paused = false;
      if (showUnlock && cfg.unlockItem && ARCADE_UNLOCK_META[cfg.unlockItem]) {
        const meta = ARCADE_UNLOCK_META[cfg.unlockItem];
        elUnlockArt.innerHTML = renderUnlockArt3D(meta.id);
        elUnlockName.textContent = isAr() ? meta.nameAr : meta.nameEn;
        elUnlock.classList.remove('hidden');
        engine.paused = true;
      } else if (cfg.tutorial) {
        elSpotlight.classList.remove('hidden');
      }
    };

    const card = ARCADE_CHARACTER_CARDS[lv];
    if (showCharCard && card) {
      elChar.style.background = card.bgGrad;
      elCharImg.src = card.img;
      elCharName.textContent = isAr() ? card.nameAr : card.nameEn;
      elCharQuote.textContent = isAr() ? card.quoteAr : card.quoteEn;
      elChar.classList.remove('hidden');
      engine.loadLevel(lv);
      engine.paused = true;
      setTimeout(() => {
        elChar.classList.add('hidden');
        proceedToPlay();
      }, 1850);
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
        engine.paused = true;
        metaUI.showShell('shop');
        metaUI.openTab('shop', 'boosters');
        metaUI.toast(isAr() ? 'نفد المعزز! اشتره من المتجر' : 'Out of booster! Refill in Shop');
        return;
      }
      engine.armBooster(id);
    };
  });

  elUnlock.onclick = () => {
    elUnlock.classList.add('hidden');
    engine.paused = false;
  };

  elWinCont.onclick = () => {
    fwHandle.active = false;
    elWin.classList.add('hidden');
    const nextLv = currentLevel + 1;
    currentLevel = nextLv;
    if (nextLv === 2) {
      launchLevel(2, { showCharCard: false, showUnlock: false });
    } else {
      elPreTitle.textContent = isAr() ? `الدور ${formatNum(nextLv)}` : `Level ${formatNum(nextLv)}`;
      syncBoosterHUD();
      elPre.classList.remove('hidden');
    }
  };
  elWinHome.onclick = () => showLobby('home');
  elLoseHome.onclick = () => showLobby('home');
  elHudHomeBtn.onclick = () => showLobby('home');
  elHomeBtn.onclick = () => showLobby('home');

  elRescueBtn.onclick = () => {
    if (!store.spendCoins(150)) {
      metaUI.toast(isAr() ? 'تحتاج 150 ذهب لشراء +5 كرات' : 'Need 150 Gold for +5 Balls');
      return;
    }
    elLose.classList.add('hidden');
    engine.addBonusBalls(5);
    sfx.play('win', 0.85);
    metaUI.refreshTopBar();
  };

  document.getElementById('arc-pre-play').onclick = () => {
    launchLevel(currentLevel, { showCharCard: Boolean(ARCADE_CHARACTER_CARDS[currentLevel]), showUnlock: true });
  };

  document.getElementById('arc-pre-close').onclick = () => {
    elPre.classList.add('hidden');
    showLobby('home');
  };

  elRetryBtn.onclick = () => {
    launchLevel(currentLevel, { showCharCard: false, showUnlock: false });
  };

  document.getElementById('arc-gear-btn').onclick = () => {
    engine.paused = true;
    applyLang();
    elSet.classList.remove('hidden');
  };
  document.getElementById('arc-set-close').onclick = () => {
    elSet.classList.add('hidden');
    if (!metaUI.visible) engine.paused = false;
  };
  document.getElementById('arc-lang-btn').onclick = () => {
    save.lang = isAr() ? 'en' : 'ar';
    store.state.lang = save.lang;
    store.save();
    writeSave(save);
    applyLang();
    engine._emitHud();
    if (metaUI.visible && metaUI.activeTab !== 'home') metaUI.openTab(metaUI.activeTab);
  };
  elSoundBtn.onclick = () => {
    sfx.enabled = !sfx.enabled;
    save.sound = sfx.enabled;
    store.state.settings.sound = sfx.enabled;
    store.save();
    writeSave(save);
    applyLang();
  };
  document.getElementById('arc-restart-btn').onclick = () => {
    elSet.classList.add('hidden');
    launchLevel(currentLevel, { showCharCard: false, showUnlock: false });
  };
  document.getElementById('arc-classic-btn').onclick = () => {
    window.location.href = `${window.location.pathname}?classic=1&open=city`;
  };
  const goCustomLevel = () => {
    const raw = parseInt(elJumpInput.value, 10);
    if (!Number.isFinite(raw)) return;
    const lv = Math.max(1, Math.min(MAX_ARCADE_LEVEL, raw));
    elSet.classList.add('hidden');
    engine.paused = false;
    launchLevel(lv, { showCharCard: Boolean(ARCADE_CHARACTER_CARDS[lv]), showUnlock: false });
  };
  elJumpGo.onclick = goCustomLevel;
  elJumpInput.onkeydown = (e) => { if (e.key === 'Enter') goCustomLevel(); };

  applyLang();

  // 3-Second Full-Screen Splash -> Bright Sunlit Lobby w/ Full Meta Shell!
  const splashMs = new URLSearchParams(window.location.search).get('fast') === '1' ? 150 : 2800;
  setTimeout(() => {
    minSplashDone = true;
    tryHideSplash();
  }, splashMs);

  // Clean QA & Debug handle for automated visual & physics verification
  window.__egyArcade = {
    engine,
    store,
    loadLevel: (lv, opts = {}) => {
      splashDismissed = true;
      elSplash.classList.add('hidden');
      launchLevel(lv, opts);
    },
    openLobby: (tab = 'home') => {
      splashDismissed = true;
      elSplash.classList.add('hidden');
      showLobby(tab);
    },
    openTab: (tab, sub = null) => {
      splashDismissed = true;
      elSplash.classList.add('hidden');
      showLobby(tab);
      if (sub) metaUI.openTab(tab, sub);
    },
    openDaily: () => metaUI.openDailyGiftModal(),
    openProfile: () => metaUI.openProfileModal(),
    armBooster: (b) => engine.armBooster(b),
    dismissSplash: () => {
      splashDismissed = true;
      elSplash.classList.add('hidden');
    },
    setLang: (l) => {
      save.lang = l;
      store.state.lang = l;
      store.save();
      writeSave(save);
      applyLang();
      engine._emitHud();
      if (metaUI.visible && metaUI.activeTab !== 'home') metaUI.openTab(metaUI.activeTab);
    },
    fireAtClient: (x, y) => engine.fireAtClientPoint(x, y),
    triggerWinPreview: () => {
      const cfg = getArcadeLevel(currentLevel);
      engine.outcome = 'won';
      renderWinModal(cfg, { stars: 3, totalEarned: 185, diamondsEarned: 5, seasonXpEarned: 105 });
    },
    triggerLosePreview: () => {
      engine.outcome = 'lost';
      elLose.classList.remove('hidden');
    },
    showPreLevel: (lv) => {
      elSplash.classList.add('hidden');
      elWin.classList.add('hidden');
      elPreTitle.textContent = isAr() ? `الدور ${formatNum(lv)}` : `Level ${formatNum(lv)}`;
      currentLevel = lv;
      syncBoosterHUD();
      elPre.classList.remove('hidden');
    },
    showCharCard: (lv) => {
      const card = ARCADE_CHARACTER_CARDS[lv];
      if (!card) return;
      elSplash.classList.add('hidden');
      elChar.style.background = card.bgGrad;
      elCharImg.src = card.img;
      elCharName.textContent = isAr() ? card.nameAr : card.nameEn;
      elCharQuote.textContent = isAr() ? card.quoteAr : card.quoteEn;
      elChar.classList.remove('hidden');
    },
    hideCharCard: () => elChar.classList.add('hidden'),
    getState: () => ({
      level: currentLevel,
      ready: engine.ready,
      balls: engine.ballsLeft,
      activeBalls: engine.projectiles.length,
      remaining: engine.items.filter((i) => !i.cleared).length,
      total: engine.items.length,
      armedBooster: engine.armedBooster,
      coins: store.state.coins,
      diamonds: store.state.diamonds,
      boosters: { ...store.state.boosters },
    }),
  };
}

// EGYSMASH Arcade — Complete Full-Flow Controller
// 3s Splash -> Lv1 Spotlight Tap-to-Fire -> Confetti -> Well Done Fireworks (1/3..3/3)
// -> Pre-Level Card -> Character Loading Card -> New Item Unlocked (Color Box / Wooden Box / Jam Jar)
// -> Oasis / Freshwater Lagoon / Alexandria Beach progression (12 handcrafted levels + cycle!)

import './arcade.css';
import { ArcadeEngine } from './ArcadeEngine.js';
import { ARCADE_CHARACTER_CARDS, ARCADE_UNLOCK_META, TOTAL_ARCADE_LEVELS, getArcadeLevel } from './ArcadeLevels.js';

const SAVE_KEY = 'egysmash_arcade_v1';

const BG_MAP = {
  oasis: './assets/arcade/bg_oasis.jpg',
  lagoon: './assets/arcade/bg_lagoon.jpg',
  beach: './assets/arcade/bg_beach.jpg',
  alpine: './assets/arcade/bg_alpine.jpg',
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

// High-craft original SVG art for the 3 New Item Unlocked! showcases
function renderUnlockArtSVG(itemId) {
  if (itemId === 'colorBox') {
    return `
      <svg viewBox="0 0 160 160" class="arc-unlock-item-art">
        <defs>
          <linearGradient id="cbRainbow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ff3b3b"/>
            <stop offset="28%" stop-color="#ffbb1c"/>
            <stop offset="55%" stop-color="#22e056"/>
            <stop offset="78%" stop-color="#2286ff"/>
            <stop offset="100%" stop-color="#9e38ff"/>
          </linearGradient>
          <linearGradient id="cbInner" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ff5858"/>
            <stop offset="50%" stop-color="#30e864"/>
            <stop offset="100%" stop-color="#8b2cf5"/>
          </linearGradient>
        </defs>
        <rect x="14" y="14" width="132" height="132" rx="22" fill="url(#cbRainbow)" stroke="#fff7c2" stroke-width="5"/>
        <rect x="34" y="34" width="92" height="92" rx="14" fill="url(#cbInner)" stroke="rgba(255,255,255,0.55)" stroke-width="4"/>
        <path d="M48 98 L44 64 L64 78 L80 54 L96 78 L116 64 L112 98 Z" fill="#ff9e1c" stroke="#7d2e00" stroke-width="4" stroke-linejoin="round"/>
      </svg>`;
  }
  if (itemId === 'woodBox') {
    return `
      <svg viewBox="0 0 160 160" class="arc-unlock-item-art">
        <defs>
          <linearGradient id="wbFrame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffce47"/>
            <stop offset="100%" stop-color="#e07e12"/>
          </linearGradient>
          <linearGradient id="wbCore" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f28c22"/>
            <stop offset="100%" stop-color="#c95a06"/>
          </linearGradient>
        </defs>
        <rect x="14" y="14" width="132" height="132" rx="22" fill="url(#wbFrame)" stroke="#a64802" stroke-width="4"/>
        <rect x="36" y="36" width="88" height="88" rx="10" fill="url(#wbCore)" stroke="#9e4300" stroke-width="3"/>
        <path d="M46 58 Q80 48 114 58 M44 82 Q80 94 116 80 M48 106 Q80 96 112 108" stroke="rgba(120,44,0,0.42)" stroke-width="4" fill="none" stroke-linecap="round"/>
        <rect x="24" y="24" width="112" height="10" rx="5" fill="rgba(255,255,255,0.4)"/>
      </svg>`;
  }
  return `
    <svg viewBox="0 0 160 160" class="arc-unlock-item-art">
      <defs>
        <linearGradient id="jjBody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#5d18ba"/>
          <stop offset="35%" stop-color="#9b42ff"/>
          <stop offset="65%" stop-color="#7c28e8"/>
          <stop offset="100%" stop-color="#4e109e"/>
        </linearGradient>
        <linearGradient id="jjLid" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ff384c"/>
          <stop offset="20%" stop-color="#ffbf14"/>
          <stop offset="40%" stop-color="#2ee64d"/>
          <stop offset="60%" stop-color="#2094ff"/>
          <stop offset="80%" stop-color="#a83bff"/>
          <stop offset="100%" stop-color="#ff384c"/>
        </linearGradient>
        <linearGradient id="jjLabel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ff2e48"/>
          <stop offset="25%" stop-color="#ffba14"/>
          <stop offset="50%" stop-color="#2ae050"/>
          <stop offset="75%" stop-color="#1f8eff"/>
          <stop offset="100%" stop-color="#9832ff"/>
        </linearGradient>
      </defs>
      <rect x="26" y="42" width="108" height="104" rx="26" fill="url(#jjBody)" stroke="#d9b2ff" stroke-width="3"/>
      <rect x="20" y="20" width="120" height="28" rx="10" fill="url(#jjLid)" stroke="#fff4c4" stroke-width="3"/>
      <rect x="50" y="64" width="60" height="58" rx="16" fill="url(#jjLabel)" stroke="#ffffff" stroke-width="4"/>
      <rect x="36" y="54" width="10" height="68" rx="5" fill="rgba(255,255,255,0.45)"/>
    </svg>`;
}

const LOCK_SVG = `<img class="arc-ico-3d lock" src="./assets/arcade/ico_lock_3d.png" alt="Locked" draggable="false"/>`;
const GEAR_SVG = `<svg viewBox="0 0 24 24"><path d="M19.14 12.94a7.9 7.9 0 0 0 .06-.94 7.9 7.9 0 0 0-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.3 7.3 0 0 0-1.62-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.62.94l-2.39-.96a.5.5 0 0 0-.6.22L2.72 8.48a.5.5 0 0 0 .12.64l2.03 1.58a7.9 7.9 0 0 0-.06.94 7.9 7.9 0 0 0 .06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.3.6.22l2.39-.96c.5.4 1.04.72 1.62.94l.36 2.54c.05.24.25.42.49.42h3.8c.24 0 .44-.18.49-.42l.36-2.54c.58-.23 1.12-.54 1.62-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>`;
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
  const sfx = new ArcadeSFX();
  sfx.enabled = save.sound !== false;
  let fwHandle = { active: false };
  let currentLevel = Math.max(1, save.level || 1);

  const root = document.createElement('div');
  root.id = 'egysmash-arcade-root';
  root.innerHTML = `
    <div class="arc-stage" id="arc-stage">
      <img class="arc-bg-img" id="arc-bg-img" src="${BG_MAP.oasis}" alt="BG"/>
      <canvas id="arc-canvas"></canvas>

      <!-- Minimalist Gameplay HUD -->
      <div class="arc-hud">
        <div class="arc-hud-top">
          <div class="arc-balls-box">
            <div class="arc-balls-label" id="arc-balls-lbl">Balls</div>
            <div class="arc-balls-well"><div class="arc-balls-num" id="arc-balls-num">30</div></div>
          </div>
          <button class="arc-gear-btn" id="arc-gear-btn" aria-label="Settings">${GEAR_SVG}</button>
        </div>
        <div class="arc-boosters-corner left">
          <div class="arc-lock-medallion">${LOCK_SVG}</div>
          <div class="arc-lock-medallion">${LOCK_SVG}</div>
        </div>
        <div class="arc-boosters-corner right">
          <div class="arc-lock-medallion">${LOCK_SVG}</div>
          <div class="arc-lock-medallion">${LOCK_SVG}</div>
        </div>
      </div>

      <!-- Level 1 Spotlight Tutorial -->
      <div class="arc-spotlight hidden" id="arc-spotlight">
        <div class="arc-tut-bubble" id="arc-tut-bubble">اضغط على القطع لإطلاق المدفع!</div>
        <div class="arc-tut-hand">👆</div>
      </div>

      <!-- Win Confetti Celebration -->
      <div class="arc-confetti-overlay" id="arc-confetti-overlay">
        <canvas id="arc-confetti-canvas"></canvas>
        ${buildLogoHTML()}
      </div>

      <!-- Well Done! Fireworks Victory Modal -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-win">
        <canvas class="arc-fireworks-canvas" id="arc-fw-canvas"></canvas>
        <div class="arc-well-done-title" id="arc-win-title">Well Done!</div>
        <div class="arc-coin-showcase">
          <div class="arc-coin-glow"></div>
          <img src="./assets/icons/ico_gold_stack.png" alt="Coins"/>
          <div class="arc-coin-amt">10</div>
        </div>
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
        <button class="arc-green-btn" id="arc-win-continue">Continue</button>
      </div>

      <!-- Lose / Out of Balls Modal -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-lose">
        <div class="arc-prelevel-card">
          <div class="arc-prelevel-header">
            <div class="arc-prelevel-title" id="arc-lose-title">انتهت الكرات!</div>
          </div>
          <div class="arc-prelevel-body">
            <div class="arc-prelevel-sub" id="arc-lose-sub">حاول مرة أخرى وأسقط كل القطع!</div>
          </div>
          <div class="arc-prelevel-cta">
            <button class="arc-green-btn" id="arc-retry-btn">إعادة</button>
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
            <div class="arc-prelevel-sub" id="arc-pre-sub">Select Boosters:</div>
            <div class="arc-booster-lock">${LOCK_SVG}</div>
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

      <!-- Settings Mini Modal (with Quick Level 1-12 Jump & Classic Mode switch!) -->
      <div class="arc-modal-backdrop hidden" id="arc-modal-settings">
        <div class="arc-prelevel-card">
          <div class="arc-prelevel-header">
            <button class="arc-close-x" id="arc-set-close" aria-label="Close">${CLOSE_X_HTML}</button>
            <div class="arc-prelevel-title" id="arc-set-title">الإعدادات</div>
          </div>
          <div class="arc-prelevel-body">
            <div class="arc-setting-row">
              <button class="arc-mini-btn" id="arc-lang-btn">EN / عربي</button>
              <button class="arc-mini-btn" id="arc-sound-btn">🔊 الصوت</button>
            </div>
            <div class="arc-setting-row">
              <button class="arc-mini-btn" id="arc-restart-btn">↺ إعادة الدور</button>
              <button class="arc-mini-btn alt" id="arc-classic-btn">🏰 المملكة</button>
            </div>
            <div class="arc-prelevel-sub" style="margin:6px 0 4px;font-size:0.95rem;" id="arc-jump-lbl">الانتقال السريع للدور:</div>
            <div class="arc-settings-grid" id="arc-jump-grid"></div>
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
  const elFwCanvas = document.getElementById('arc-fw-canvas');
  const elProgTitle = document.getElementById('arc-prog-title');
  const elProgFill = document.getElementById('arc-prog-fill');
  const elProgLbl = document.getElementById('arc-prog-lbl');
  const elCrownBadge = document.getElementById('arc-crown-badge');
  const elWinCont = document.getElementById('arc-win-continue');
  const elLose = document.getElementById('arc-modal-lose');
  const elLoseTitle = document.getElementById('arc-lose-title');
  const elLoseSub = document.getElementById('arc-lose-sub');
  const elRetryBtn = document.getElementById('arc-retry-btn');
  const elPre = document.getElementById('arc-modal-prelevel');
  const elPreTitle = document.getElementById('arc-pre-title');
  const elPreSub = document.getElementById('arc-pre-sub');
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
  const elJumpGrid = document.getElementById('arc-jump-grid');
  const elJumpLbl = document.getElementById('arc-jump-lbl');
  const elSplash = document.getElementById('arc-splash');

  function isAr() { return save.lang === 'ar'; }

  function applyLang() {
    root.dir = isAr() ? 'rtl' : 'ltr';
    elBallsLbl.textContent = isAr() ? 'الكرات' : 'Balls';
    elTutBubble.textContent = isAr() ? 'اضغط على القطع لإطلاق المدفع!' : 'Tap on items to fire the cannon.';
    elWinTitle.textContent = isAr() ? 'أحسنت!' : 'Well Done!';
    elProgTitle.textContent = isAr() ? 'أكمل الأدوار لفتح عنصر جديد!' : 'Complete levels to unlock new item!';
    elWinCont.textContent = isAr() ? 'متابعة' : 'Continue';
    elLoseTitle.textContent = isAr() ? 'انتهت الكرات!' : 'Out of Balls!';
    elLoseSub.textContent = isAr() ? 'حاول مرة أخرى وأسقط كل القطع!' : 'Try again and clear every piece!';
    elRetryBtn.textContent = isAr() ? 'إعادة' : 'Retry';
    elPreSub.textContent = isAr() ? 'اختر المساعدات:' : 'Select Boosters:';
    elPrePlay.textContent = isAr() ? 'العب' : 'Play';
    elUnlockHead.innerHTML = isAr() ? 'تم فتح<br/>عنصر جديد!' : 'New Item<br/>Unlocked!';
    elTapCont.textContent = isAr() ? 'اضغط للمتابعة' : 'Tap to Continue';
    elSetTitle.textContent = isAr() ? 'الإعدادات' : 'Settings';
    elJumpLbl.textContent = isAr() ? 'الانتقال السريع للدور:' : 'Jump to Level:';
    elSoundBtn.textContent = sfx.enabled ? (isAr() ? '🔊 الصوت' : '🔊 Sound') : (isAr() ? '🔇 صامت' : '🔇 Muted');
    document.getElementById('arc-restart-btn').textContent = isAr() ? '↺ إعادة الدور' : '↺ Restart';
    document.getElementById('arc-classic-btn').textContent = isAr() ? '🏰 المملكة' : '🏰 Kingdom';
    renderJumpGrid();
  }

  function renderJumpGrid() {
    elJumpGrid.innerHTML = '';
    for (let lv = 1; lv <= TOTAL_ARCADE_LEVELS; lv++) {
      const b = document.createElement('button');
      b.className = `arc-lvl-pill ${lv === currentLevel ? 'active' : ''}`;
      b.textContent = String(lv);
      b.onclick = () => {
        elSet.classList.add('hidden');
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
    const cfg = getArcadeLevel(currentLevel);
    if (cfg.tutorial) {
      elSpotlight.classList.remove('hidden');
    } else if (cfg.unlockItem && !save.seenUnlocks?.includes(cfg.unlockItem)) {
      launchLevel(currentLevel, { showCharCard: false, showUnlock: true });
    }
  };

  const engine = new ArcadeEngine(document.getElementById('arc-canvas'), {
    onReady: () => {
      engineReady = true;
      engine.loadLevel(currentLevel);
      tryHideSplash();
    },
    onHudUpdate: ({ level, env, balls }) => {
      elBallsNum.textContent = String(balls);
      if (BG_MAP[env] && !elBg.src.endsWith(BG_MAP[env].slice(1))) {
        elBg.src = BG_MAP[env];
      }
      elPreTitle.textContent = isAr() ? `الدور ${level}` : `Level ${level}`;
    },
    onFirstTap: () => {
      elSpotlight.classList.add('hidden');
    },
    onSound: (kind, intensity) => sfx.play(kind, intensity),
    onWin: ({ level }) => {
      sfx.play('win', 1.0);
      const cfg = getArcadeLevel(level);
      save.coins = (save.coins || 0) + 10;
      save.level = level + 1;
      writeSave(save);

      elConfetti.classList.add('active');
      runConfetti(elConfettiCanvas, 1200);
      setTimeout(() => {
        elConfetti.classList.remove('active');
        const step = cfg.progressStep || 1;
        elProgFill.style.width = `${Math.round((step / 3) * 100)}%`;
        elProgLbl.textContent = `${step}/3`;
        elCrownBadge.classList.toggle('glow', step >= 3);
        elWin.classList.remove('hidden');
        fwHandle = { active: true };
        startFireworks(elFwCanvas, fwHandle);
      }, 1150);
    },
    onLose: () => {
      elLose.classList.remove('hidden');
    },
  });

  function launchLevel(lv, { showCharCard = false, showUnlock = false } = {}) {
    currentLevel = lv;
    save.level = lv;
    writeSave(save);
    renderJumpGrid();

    const cfg = getArcadeLevel(lv);
    elBg.src = BG_MAP[cfg.env] || BG_MAP.oasis;
    elSpotlight.classList.add('hidden');
    elWin.classList.add('hidden');
    elLose.classList.add('hidden');
    elPre.classList.add('hidden');
    elUnlock.classList.add('hidden');
    fwHandle.active = false;

    const proceedToPlay = () => {
      engine.loadLevel(lv);
      engine.paused = false;
      if (showUnlock && cfg.unlockItem && ARCADE_UNLOCK_META[cfg.unlockItem]) {
        const meta = ARCADE_UNLOCK_META[cfg.unlockItem];
        elUnlockArt.innerHTML = renderUnlockArtSVG(meta.id);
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
  elUnlock.onclick = () => {
    elUnlock.classList.add('hidden');
    engine.paused = false;
  };

  elWinCont.onclick = () => {
    fwHandle.active = false;
    elWin.classList.add('hidden');
    const nextLv = currentLevel + 1;
    if (nextLv === 2) {
      // Seamless quick jump straight from Lv 1 victory into Lv 2 (matches reference!)
      launchLevel(2, { showCharCard: false, showUnlock: false });
    } else {
      elPreTitle.textContent = isAr() ? `الدور ${nextLv}` : `Level ${nextLv}`;
      elPre.classList.remove('hidden');
    }
  };

  document.getElementById('arc-pre-play').onclick = () => {
    const nextLv = currentLevel + 1;
    launchLevel(nextLv, { showCharCard: Boolean(ARCADE_CHARACTER_CARDS[nextLv]), showUnlock: true });
  };

  document.getElementById('arc-pre-close').onclick = () => {
    elPre.classList.add('hidden');
    launchLevel(currentLevel, { showCharCard: false, showUnlock: false });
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
    engine.paused = false;
  };
  document.getElementById('arc-lang-btn').onclick = () => {
    save.lang = isAr() ? 'en' : 'ar';
    writeSave(save);
    applyLang();
    engine._emitHud();
  };
  elSoundBtn.onclick = () => {
    sfx.enabled = !sfx.enabled;
    save.sound = sfx.enabled;
    writeSave(save);
    applyLang();
  };
  document.getElementById('arc-restart-btn').onclick = () => {
    elSet.classList.add('hidden');
    launchLevel(currentLevel, { showCharCard: false, showUnlock: false });
  };
  document.getElementById('arc-classic-btn').onclick = () => {
    window.location.href = `${window.location.pathname}?classic=1`;
  };

  applyLang();

  // 3-Second Full-Screen Splash -> Direct Level 1 Spotlight Onboarding!
  const splashMs = new URLSearchParams(window.location.search).get('fast') === '1' ? 150 : 2800;
  setTimeout(() => {
    minSplashDone = true;
    tryHideSplash();
  }, splashMs);

  // Clean QA & Debug handle for automated visual & physics verification
  window.__egyArcade = {
    engine,
    loadLevel: (lv, opts = {}) => {
      splashDismissed = true;
      elSplash.classList.add('hidden');
      launchLevel(lv, opts);
    },
    dismissSplash: () => {
      splashDismissed = true;
      elSplash.classList.add('hidden');
    },
    setLang: (l) => { save.lang = l; writeSave(save); applyLang(); engine._emitHud(); },
    fireAtClient: (x, y) => engine.fireAtClientPoint(x, y),
    triggerWinPreview: () => {
      const cfg = getArcadeLevel(currentLevel);
      engine.outcome = 'won';
      elProgFill.style.width = `${Math.round(((cfg.progressStep || 1) / 3) * 100)}%`;
      elProgLbl.textContent = `${cfg.progressStep || 1}/3`;
      elCrownBadge.classList.toggle('glow', (cfg.progressStep || 1) >= 3);
      elWin.classList.remove('hidden');
      fwHandle = { active: true };
      startFireworks(elFwCanvas, fwHandle);
    },
    showPreLevel: (lv) => {
      elSplash.classList.add('hidden');
      elWin.classList.add('hidden');
      elPreTitle.textContent = isAr() ? `الدور ${lv}` : `Level ${lv}`;
      currentLevel = lv - 1;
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
    }),
  };
}

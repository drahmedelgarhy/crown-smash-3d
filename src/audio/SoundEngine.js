// EGY SMASH 3D V4 — Studio Multi-Layer Procedural Foley & Interactive Audio Engine
// Uses DynamicsCompressorNode + custom noise buffers + material-accurate physical synthesis!

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.noiseBuffer = null;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.hapticsEnabled = true;
    this.musicInterval = null;
    this.musicStep = 0;
    this.comboNoteIdx = 0;
    this.lastClearTime = 0;
    this.lastHitTime = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master compressor gives punchy commercial mobile-game loudness without clipping!
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(16, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(5, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.82;
      this.master.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Pre-bake 1.2s stereo noise buffer for crisp gunpowder cracks, stone crunch & explosions
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 1.2);
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
    if (this.musicEnabled && !this.musicInterval) {
      this.startMusic();
    }
  }

  configure({ sound, music, haptics }) {
    this.soundEnabled = sound;
    this.musicEnabled = music;
    this.hapticsEnabled = haptics;
    if (!music) this.stopMusic();
    else if (this.ctx && !this.musicInterval) this.startMusic();
  }

  vibrate(pattern) {
    if (!this.hapticsEnabled) return;
    if (navigator && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported browser
      }
    }
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.22, delay = 0) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(22, freqStart), now);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(22, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.008, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFilteredNoise(duration, filterType, freqStart, freqEnd, q = 1.2, volume = 0.3, delay = 0) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd && freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now, Math.random() * 0.25, duration + 0.02);
  }

  // ==================== REALISTIC 3-LAYER CANNON FIRE ====================
  playCannonFire(mode = 'sniper') {
    if (!this.soundEnabled) return;
    this.vibrate(mode === 'mega' || mode === 'rocket' ? 28 : 16);

    if (mode === 'rocket') {
      // Pressurized Horus Rocket ignition + sizzling tail whoosh
      this.playTone(150, 48, 0.24, 'sine', 0.45);
      this.playFilteredNoise(0.45, 'bandpass', 1800, 520, 1.5, 0.38);
      this.playTone(340, 880, 0.28, 'sawtooth', 0.09, 0.02);
      return;
    }

    const isBig = mode === 'mega' || mode === 'heavy';
    // 1. Deep pneumatic chest-thump sub bass (real cannon membrane punch!)
    this.playTone(isBig ? 120 : 155, isBig ? 32 : 44, isBig ? 0.26 : 0.19, 'sine', isBig ? 0.72 : 0.56);
    // 2. Crisp gunpowder transient pop
    this.playFilteredNoise(isBig ? 0.18 : 0.12, 'bandpass', isBig ? 650 : 1150, 160, 0.9, isBig ? 0.52 : 0.42);
    // 3. Subtle bronze barrel harmonic ring + air release
    this.playTone(isBig ? 210 : 285, isBig ? 140 : 195, 0.11, 'triangle', 0.16);
    this.playFilteredNoise(0.14, 'highpass', 2200, 1200, 0.7, 0.12, 0.015);
  }

  // ==================== MATERIAL-ACCURATE REAL IMPACT FOLEY ====================
  playBlockHit(velocity = 8, kind = 'canister') {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Gentle throttle so big collapses sound crisp & rich, never muddy
    const now = ctx.currentTime;
    if (now - this.lastHitTime < 0.028) return;
    this.lastHitTime = now;

    const v = Math.min(1, Math.max(0.15, velocity / 18));
    const jitter = 0.92 + Math.random() * 0.16;

    if (
      kind === 'goldBlock' ||
      kind === 'goldenRelic' ||
      kind === 'treasureChest' ||
      kind === 'specialObjective' ||
      kind === 'reinforcedBlock' ||
      kind === 'wall' ||
      kind === 'obstacle'
    ) {
      // Heavy bronze / reinforced iron / 24K gold metallic CLANG!
      const isArmored = kind === 'reinforcedBlock';
      this.playTone((isArmored ? 360 : 540) * jitter, (isArmored ? 290 : 490) * jitter, 0.24, 'triangle', 0.25 * v);
      this.playTone((isArmored ? 920 : 1240) * jitter, (isArmored ? 860 : 1180) * jitter, 0.19, 'sine', 0.15 * v);
      this.playTone(1960 * jitter, 1890 * jitter, 0.11, 'sine', 0.08 * v);
      this.playFilteredNoise(0.055, 'bandpass', isArmored ? 1800 : 2400, 1200, 2.0, 0.2 * v);
    } else if (
      kind === 'pharaohStone' ||
      kind === 'crownBlock' ||
      kind === 'templeStone' ||
      kind === 'egyptianStone' ||
      kind === 'pillar' ||
      kind === 'lintel'
    ) {
      // Solid heavy carved masonry THUD + stone crunch!
      this.playTone(155 * jitter, 68 * jitter, 0.14, 'sine', 0.36 * v);
      this.playFilteredNoise(0.09, 'bandpass', 620 * jitter, 220, 1.4, 0.32 * v);
      this.playTone(340 * jitter, 240 * jitter, 0.07, 'triangle', 0.12 * v);
    } else if (
      kind === 'glassBottle' ||
      kind === 'potionBottle' ||
      kind === 'sapphireGlass' ||
      kind === 'amberGlass' ||
      kind === 'emeraldCrystal' ||
      kind === 'amethystBlock' ||
      kind === 'purpleCrystal' ||
      kind === 'crystalPrism'
    ) {
      // Crisp crystal clink
      this.playTone(2350 * jitter, 2100 * jitter, 0.12, 'sine', 0.16 * v);
      this.playTone(3850 * jitter, 3600 * jitter, 0.09, 'sine', 0.11 * v);
    } else {
      // Thick glazed ceramic/wooden jar THOCK-CLACK
      this.playTone(390 * jitter, 210 * jitter, 0.085, 'triangle', 0.26 * v);
      this.playTone(860 * jitter, 540 * jitter, 0.055, 'sine', 0.14 * v);
      this.playFilteredNoise(0.05, 'bandpass', 1350 * jitter, 650, 2.2, 0.22 * v);
    }
  }

  playBlockBreak() {
    if (!this.soundEnabled) return;
    this.vibrate(24);
    // Heavy stone fracture CRACK + tumbling rubble!
    this.playTone(145, 42, 0.2, 'sine', 0.44);
    this.playFilteredNoise(0.24, 'bandpass', 950, 200, 1.0, 0.44);
    this.playFilteredNoise(0.16, 'highpass', 1800, 900, 1.2, 0.18, 0.03);
    this.playTone(520, 740, 0.09, 'triangle', 0.12, 0.02);
  }

  playGlassBreak() {
    if (!this.soundEnabled) return;
    this.vibrate(14);
    // Realistic sparkling glass bottle shatter cascade!
    this.playFilteredNoise(0.11, 'highpass', 3400, 6200, 1.1, 0.34);
    const notes = [2480, 3120, 3860, 4420, 5180, 3540, 4880];
    notes.forEach((f, idx) => {
      const freq = f * (0.94 + Math.random() * 0.12);
      this.playTone(freq, freq * 0.94, 0.09 + Math.random() * 0.05, 'sine', 0.11, idx * 0.017);
    });
  }

  playCrystalShatter() {
    if (!this.soundEnabled) return;
    this.vibrate([12, 16, 14]);
    // Shimmering harmonic crystal chord burst (distinct from plain glass)
    this.playFilteredNoise(0.14, 'highpass', 4200, 7400, 1.4, 0.28);
    const chord = [1567.98, 2093.0, 2637.02, 3135.96, 4186.01];
    chord.forEach((f, idx) => {
      this.playTone(f, f * 1.02, 0.18, 'sine', 0.12, idx * 0.022);
    });
  }

  playReinforcedHit() {
    if (!this.soundEnabled) return;
    this.vibrate(20);
    this.playTone(280, 195, 0.2, 'triangle', 0.32);
    this.playTone(840, 790, 0.18, 'sine', 0.16);
    this.playFilteredNoise(0.08, 'bandpass', 1500, 700, 1.8, 0.24);
  }

  playTreasureCollect() {
    if (!this.soundEnabled) return;
    this.vibrate([14, 18, 26]);
    [783.99, 1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
      this.playTone(f, f * 1.01, 0.22, 'triangle', 0.18, i * 0.045);
    });
  }

  playPortalWarp() {
    if (!this.soundEnabled) return;
    this.vibrate(14);
    this.playTone(320, 1080, 0.2, 'sine', 0.2);
    this.playTone(540, 1480, 0.22, 'triangle', 0.13, 0.03);
  }

  playExplosion() {
    if (!this.soundEnabled) return;
    this.vibrate([32, 22, 48]);
    // Cinema-grade 3-layer TNT / Crystal blast!
    this.playTone(96, 26, 0.46, 'sine', 0.72);
    this.playFilteredNoise(0.55, 'lowpass', 920, 95, 0.9, 0.62);
    this.playFilteredNoise(0.28, 'bandpass', 2200, 480, 1.2, 0.34, 0.02);
  }

  // ==================== ADDICTIVE ASCENDING COMBO CLEAR CHIME ====================
  playPieceCleared() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastClearTime > 0.72) {
      this.comboNoteIdx = 0;
    } else {
      this.comboNoteIdx = Math.min(9, this.comboNoteIdx + 1);
    }
    this.lastClearTime = now;

    // Bright joyful pentatonic marimba/harp ascent (C5 -> A6)
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    const base = scale[this.comboNoteIdx];
    this.playTone(base, base * 1.01, 0.14, 'sine', 0.17);
    this.playTone(base * 2, base * 2, 0.07, 'triangle', 0.06);
  }

  playCoin() {
    if (!this.soundEnabled) return;
    this.playTone(1174.66, 1174.66, 0.08, 'sine', 0.2);
    this.playTone(1567.98, 1567.98, 0.18, 'sine', 0.22, 0.065);
    this.playTone(2349.32, 2349.32, 0.1, 'triangle', 0.07, 0.07);
  }

  playButton() {
    if (!this.soundEnabled) return;
    this.vibrate(7);
    // Crisp tactile glossy bubble-pop button click!
    this.playTone(540, 780, 0.055, 'sine', 0.16);
    this.playFilteredNoise(0.02, 'bandpass', 2400, 1800, 2.0, 0.07);
  }

  playCardFlip() {
    if (!this.soundEnabled) return;
    this.vibrate(12);
    this.playFilteredNoise(0.07, 'bandpass', 1800, 900, 1.5, 0.16);
    this.playTone(480, 860, 0.1, 'triangle', 0.14);
  }

  playWinFanfare() {
    if (!this.soundEnabled) return;
    this.vibrate([22, 35, 22, 35, 55]);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      this.playTone(f, f, 0.28 + idx * 0.06, 'triangle', 0.22, idx * 0.09);
      this.playTone(f * 1.5, f * 1.5, 0.18, 'sine', 0.09, idx * 0.09 + 0.02);
    });
  }

  playRubberBounce(strength = 1.0) {
    if (!this.soundEnabled) return;
    this.vibrate(14);
    const v = Math.min(1.25, Math.max(0.5, strength));
    // Juicy springy rubber "boing-thwack"!
    this.playTone(135, 390, 0.11, 'sine', 0.34 * v);
    this.playTone(390, 210, 0.14, 'triangle', 0.24 * v, 0.08);
    this.playTone(210, 320, 0.12, 'sine', 0.16 * v, 0.16);
    this.playFilteredNoise(0.035, 'bandpass', 720, 320, 1.4, 0.18 * v);
  }

  playGiftOpen() {
    if (!this.soundEnabled) return;
    this.vibrate([16, 24, 30]);
    const chord = [659.25, 880, 1046.5, 1318.5, 1567.98];
    chord.forEach((f, i) => {
      this.playTone(f, f * 1.01, 0.24, 'triangle', 0.2, i * 0.055);
      this.playTone(f * 2, f * 2, 0.14, 'sine', 0.09, i * 0.055 + 0.02);
    });
  }

  playUnlockFanfare() {
    if (!this.soundEnabled) return;
    this.vibrate([18, 28, 38]);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, f, 0.26, 'triangle', 0.19, i * 0.075);
    });
  }

  playLoseJingle() {
    if (!this.soundEnabled) return;
    this.vibrate([35, 35, 60]);
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((f, idx) => {
      this.playTone(f, f * 0.96, 0.24, 'triangle', 0.18, idx * 0.12);
    });
  }

  startMusic() {
    if (!this.musicEnabled || this.musicInterval) return;
    // Warm, cheerful Egyptian harp/plucked oasis melody (gentle background groove)
    const melody = [
      293.66, 329.63, 440.0, 392.0, 440.0, 523.25, 440.0, 392.0,
      329.63, 392.0, 440.0, 587.33, 523.25, 440.0, 392.0, 329.63,
    ];
    this.musicInterval = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const note = melody[this.musicStep % melody.length];
      this.musicStep++;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.38);
    }, 410);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const sound = new SoundEngine();

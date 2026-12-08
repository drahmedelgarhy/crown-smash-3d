import * as THREE from 'three';

export const PALETTE = {
  red: { main: '#ea1d38', light: '#ff5268', dark: '#94071b', band: '#ffd942' },
  purple: { main: '#8a22f5', light: '#be6eff', dark: '#4f0c9e', band: '#ffe04a' },
  magenta: { main: '#eb22c8', light: '#ff70e6', dark: '#910a7a', band: '#ffe866' },
  yellow: { main: '#ffb400', light: '#ffe14d', dark: '#c26900', band: '#fff8d4' },
  blue: { main: '#1c6cff', light: '#66b5ff', dark: '#0b3da6', band: '#ffe454' },
  sky: { main: '#42a2ff', light: '#99d4ff', dark: '#1c63c9', band: '#e6f7ff' },
  orange: { main: '#ff6e0a', light: '#ffaa47', dark: '#b33800', band: '#ffe866' },
  turquoise: { main: '#00bdd0', light: '#5cf0ff', dark: '#006a7d', band: '#ffe454' },
  green: { main: '#18c450', light: '#62f08e', dark: '#087028', band: '#ffe65e' },
  gold: { main: '#ffbe18', light: '#ffe866', dark: '#b86800', band: '#fff7c2' },
};

export const GLASS_COLORS = {
  clear: { glass: 0xc2ecff, core: 0xffffff, rim: 0xffffff, opacity: 0.54 },
  emerald: { glass: 0x0ed66f, core: 0x80ffc4, rim: 0xb8ffdf, opacity: 0.72 },
  sapphire: { glass: 0x16a4ff, core: 0x99e0ff, rim: 0xd6f4ff, opacity: 0.72 },
  ruby: { glass: 0xf51858, core: 0xff8cb0, rim: 0xffc7da, opacity: 0.72 },
  amber: { glass: 0xffa600, core: 0xffe07d, rim: 0xfff0b5, opacity: 0.72 },
  amethyst: { glass: 0xa82eff, core: 0xdeb0ff, rim: 0xf0dbff, opacity: 0.72 },
};

export const RUBBER_COLORS = {
  lime: { main: '#1ee858', light: '#7aff9e', dark: '#087d2b', hex: 0x1ee858 },
  hotpink: { main: '#ff2494', light: '#ff85c4', dark: '#940650', hex: 0xff2494 },
  cyan: { main: '#00d8ff', light: '#82f2ff', dark: '#006d8c', hex: 0x00d8ff },
  amber: { main: '#ffae00', light: '#ffe066', dark: '#9e5600', hex: 0xffae00 },
};

export function createStudioSoftboxEnv(renderer) {
  // Tiny 128x64 procedural bright-studio HDRI with crisp softbox highlights -> glossy Pixar toy sheen!
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 64);
  bg.addColorStop(0.0, '#2c5496');
  bg.addColorStop(0.45, '#192a4f');
  bg.addColorStop(0.55, '#3a2b1c');
  bg.addColorStop(1.0, '#141926');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 64);

  // Warm key studio softbox (top right)
  const keyG = ctx.createRadialGradient(92, 15, 2, 92, 15, 28);
  keyG.addColorStop(0, '#ffffff');
  keyG.addColorStop(0.4, '#fff7db');
  keyG.addColorStop(0.78, 'rgba(255,218,140,0.42)');
  keyG.addColorStop(1, 'rgba(255,218,140,0)');
  ctx.fillStyle = keyG;
  ctx.fillRect(58, 0, 68, 44);

  // Cool sky fill softbox (top left)
  const fillG = ctx.createRadialGradient(28, 16, 2, 28, 16, 22);
  fillG.addColorStop(0, '#ffffff');
  fillG.addColorStop(0.5, 'rgba(148,228,255,0.52)');
  fillG.addColorStop(1, 'rgba(148,228,255,0)');
  ctx.fillStyle = fillG;
  ctx.fillRect(0, 0, 58, 42);

  // Crisp horizon rim strip for shiny cylinder edges
  ctx.fillStyle = 'rgba(255, 232, 168, 0.5)';
  ctx.fillRect(0, 29, 128, 3);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return envTex;
}

export const CANNON_SKINS = [
  {
    id: 'giza',
    nameKey: 'skinGiza',
    descKey: 'skinGizaDesc',
    icon: './assets/icons/cannon_royal_gold.png',
    currency: 'coins',
    cost: 0,
    basePower: 1.0,
    body: 0xd91834,
    collar: 0x1c66f0,
    accent: 0x1c66f0,
    gem: 0x00f0ff,
    trim: 0xffc824,
    wheel: 0x1e74f5,
    silhouette: 'royal',
  },
  {
    id: 'prism',
    nameKey: 'skinPrism',
    descKey: 'skinPrismDesc',
    icon: './assets/icons/cannon_nile_prism.png',
    currency: 'coins',
    cost: 1800,
    basePower: 1.08,
    body: 0x0cb8d4,
    collar: 0x1450db,
    accent: 0x0a7be0,
    gem: 0x8efaff,
    trim: 0xffe066,
    wheel: 0x0a86b8,
    silhouette: 'prism',
  },
  {
    id: 'horus',
    nameKey: 'skinHorus',
    descKey: 'skinHorusDesc',
    icon: './assets/icons/cannon_twin_horus.png',
    currency: 'diamonds',
    cost: 35,
    basePower: 1.15,
    body: 0xe8a60e,
    collar: 0xc91638,
    accent: 0xc91638,
    gem: 0x24ff9c,
    trim: 0xfff08a,
    wheel: 0xb81232,
    silhouette: 'twin',
  },
  {
    id: 'ra_solar',
    nameKey: 'skinRaSolar',
    descKey: 'skinRaSolarDesc',
    icon: './assets/icons/cannon_ra_solar.png',
    currency: 'diamonds',
    cost: 65,
    basePower: 1.22,
    body: 0xff620a,
    collar: 0x24263b,
    accent: 0xffb814,
    gem: 0xfff266,
    trim: 0xffd233,
    wheel: 0xd9380a,
    silhouette: 'solar',
  },
  {
    id: 'anubis',
    nameKey: 'skinAnubis',
    descKey: 'skinAnubisDesc',
    icon: './assets/icons/cannon_anubis_shock.png',
    currency: 'diamonds',
    cost: 110,
    basePower: 1.3,
    body: 0x6c1de0,
    collar: 0x181c36,
    accent: 0x9b3bff,
    gem: 0x00f5ff,
    trim: 0xffcf33,
    wheel: 0x4b12a8,
    silhouette: 'anubis',
  },
];

export const HERO_CATALOG = [
  {
    id: 'young_pharaoh',
    nameKey: 'heroYoungPharaoh',
    descKey: 'heroYoungPharaohDesc',
    perkKey: 'heroYoungPharaohPerk',
    icon: './assets/icons/hero_young_pharaoh.png',
    currency: 'coins',
    cost: 0,
    bonusBalls: 0,
    goldMult: 1.1,
    powerMult: 1.0,
    sightBonus: 1,
    tunic: 0xf7f2e4,
    scarf: 0x1c66f0,
    gold: 0xffc824,
    skin: 0xe6a87c,
    gem: 0x00e5ff,
    headgear: 'nemes',
  },
  {
    id: 'karnak_engineer',
    nameKey: 'heroKarnakEngineer',
    descKey: 'heroKarnakEngineerDesc',
    perkKey: 'heroKarnakEngineerPerk',
    icon: './assets/icons/hero_karnak_engineer.png',
    currency: 'coins',
    cost: 2200,
    bonusBalls: 2,
    goldMult: 1.05,
    powerMult: 1.04,
    sightBonus: 2,
    tunic: 0x2068d8,
    scarf: 0xff8014,
    gold: 0xffc824,
    skin: 0xdba074,
    gem: 0x45ff8e,
    headgear: 'goggles',
  },
  {
    id: 'nile_mage',
    nameKey: 'heroNileMage',
    descKey: 'heroNileMageDesc',
    perkKey: 'heroNileMagePerk',
    icon: './assets/icons/hero_nile_mage.png',
    currency: 'diamonds',
    cost: 45,
    bonusBalls: 1,
    goldMult: 1.15,
    powerMult: 1.12,
    sightBonus: 3,
    tunic: 0x6e20d8,
    scarf: 0x00d8e8,
    gold: 0xffd645,
    skin: 0xe2a47a,
    gem: 0x00f5ff,
    headgear: 'hood',
  },
  {
    id: 'desert_guardian',
    nameKey: 'heroDesertGuardian',
    descKey: 'heroDesertGuardianDesc',
    perkKey: 'heroDesertGuardianPerk',
    icon: './assets/icons/hero_desert_guardian.png',
    currency: 'diamonds',
    cost: 85,
    bonusBalls: 1,
    goldMult: 1.25,
    powerMult: 1.18,
    sightBonus: 2,
    tunic: 0xc91638,
    scarf: 0x1e2238,
    gold: 0xffcb2b,
    skin: 0xc98b60,
    gem: 0xff4060,
    headgear: 'helm',
  },
];

function drawCrownPath(ctx, cx, cy, size) {
  const w = size;
  const h = size * 0.68;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.45, cy + h * 0.45);
  ctx.lineTo(cx - w * 0.52, cy - h * 0.25);
  ctx.lineTo(cx - w * 0.2, cy + h * 0.05);
  ctx.lineTo(cx, cy - h * 0.48);
  ctx.lineTo(cx + w * 0.2, cy + h * 0.05);
  ctx.lineTo(cx + w * 0.52, cy - h * 0.25);
  ctx.lineTo(cx + w * 0.45, cy + h * 0.45);
  ctx.closePath();
}

function drawAnkh(ctx, cx, cy, size) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.ellipse(cx, cy - size * 0.28, size * 0.19, size * 0.25, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.3, cy + size * 0.02);
  ctx.lineTo(cx + size * 0.3, cy + size * 0.02);
  ctx.moveTo(cx, cy - size * 0.02);
  ctx.lineTo(cx, cy + size * 0.48);
  ctx.stroke();
}

function drawStarPath(ctx, cx, cy, outerR, innerR, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function makeRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

export class AssetFactory {
  constructor() {
    this.texCache = new Map();
    this.matCache = new Map();
    this.geoCache = new Map();

    // High-FPS, rich-contrast Pixar toy materials
    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xffc622,
      roughness: 0.22,
      metalness: 0.62,
      emissive: 0x4f2800,
      emissiveIntensity: 0.24,
    });

    this.turquoiseGemMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ec,
      roughness: 0.14,
      metalness: 0.12,
      emissive: 0x007c8c,
      emissiveIntensity: 0.42,
    });

    this.emeraldGemMat = new THREE.MeshStandardMaterial({
      color: 0x10e674,
      roughness: 0.15,
      metalness: 0.12,
      emissive: 0x057234,
      emissiveIntensity: 0.4,
    });

    this.sandstoneCreamMat = new THREE.MeshStandardMaterial({
      color: 0xf7e2b4,
      roughness: 0.38,
      metalness: 0.04,
    });

    // Rich Caramel-Wood Royal Table Materials (like video f_21 & f_24!)
    this.woodMat = new THREE.MeshStandardMaterial({
      map: this.getTableTopTexture(),
      roughness: 0.32,
      metalness: 0.06,
    });

    this.woodRimMat = new THREE.MeshStandardMaterial({
      color: 0x993e0c,
      roughness: 0.3,
      metalness: 0.08,
    });

    this.woodDarkMat = new THREE.MeshStandardMaterial({
      color: 0xb54e14,
      roughness: 0.32,
      metalness: 0.08,
    });

    // Iconic Royal Purple-and-Gold Table Materials (like video f_15 & f_28!)
    this.purpleTableMat = new THREE.MeshStandardMaterial({
      color: 0x821ef0,
      emissive: 0x260552,
      emissiveIntensity: 0.18,
      roughness: 0.24,
      metalness: 0.12,
    });

    this.purpleLegMat = new THREE.MeshStandardMaterial({
      color: 0x6b14cf,
      emissive: 0x1d0442,
      emissiveIntensity: 0.15,
      roughness: 0.26,
      metalness: 0.14,
    });
  }

  getTableTopTexture() {
    if (this.texCache.has('table_egy')) return this.texCache.get('table_egy');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Rich warm caramel-chestnut wood planks!
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#a84e14');
    grad.addColorStop(0.5, '#cc6a22');
    grad.addColorStop(1, '#9e4510');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(72, 26, 4, 0.28)';
    ctx.lineWidth = 6;
    for (let y = 32; y < 512; y += 52) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 64) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + y) * 3);
      }
      ctx.stroke();
    }

    // Crisp Egyptian gold + cream border inlay
    ctx.fillStyle = '#fff0c2';
    ctx.fillRect(0, 10, 512, 18);
    ctx.fillRect(0, 484, 512, 18);
    ctx.fillStyle = '#ffbe1c';
    ctx.fillRect(0, 28, 512, 8);
    ctx.fillRect(0, 476, 512, 8);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('table_egy', tex);
    return tex;
  }

  getCanisterCapTexture(colorKey) {
    const key = `cap_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = PALETTE[colorKey] || PALETTE.red;

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    const stripes = 14;
    const sw = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fffdf5' : pal.main;
      ctx.fillRect(i * sw, 0, sw + 1, 64);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 50, 256, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 0, 256, 12);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  getCanisterTexture(colorKey) {
    const key = `can_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = PALETTE[colorKey] || PALETTE.turquoise;

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Deep candy-gloss vertical shading (rich vibrant midtone + dark base shadow!)
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, pal.light);
    bg.addColorStop(0.14, pal.main);
    bg.addColorStop(0.76, pal.main);
    bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle crisp vertical ceramic ribs + glossy studio highlight streaks
    const ribs = 12;
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const rx = i * step;
      const rg = ctx.createLinearGradient(rx, 0, rx + step, 0);
      rg.addColorStop(0, 'rgba(255,255,255,0.22)');
      rg.addColorStop(0.42, 'rgba(255,255,255,0.0)');
      rg.addColorStop(0.86, 'rgba(0,0,0,0.2)');
      rg.addColorStop(1, 'rgba(255,255,255,0.08)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, 36, step, 440);
    }

    // Sleek golden royal rim bands at top & bottom
    const drawTrim = (yPos) => {
      const tg = ctx.createLinearGradient(0, yPos, 0, yPos + 30);
      tg.addColorStop(0, '#fff4a3');
      tg.addColorStop(0.5, '#ffbe1a');
      tg.addColorStop(1, '#9e5400');
      ctx.fillStyle = tg;
      ctx.fillRect(0, yPos, 512, 28);
    };
    drawTrim(12);
    drawTrim(472);

    // Crisp embossed golden Ankh & Crown icons around jar belly
    for (let i = 0; i < 4; i++) {
      const cx = i * 128 + 64;
      const cy = 256;
      if (i % 2 === 0) {
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 14;
        drawAnkh(ctx, cx, cy + 5, 114);
        ctx.strokeStyle = pal.band;
        ctx.lineWidth = 10;
        drawAnkh(ctx, cx, cy, 112);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        drawCrownPath(ctx, cx, cy + 5, 62);
        ctx.fill();
        ctx.fillStyle = pal.band;
        drawCrownPath(ctx, cx, cy, 60);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.texCache.set(key, tex);
    return tex;
  }

  getPharaohStoneTexture(cracked = false) {
    const key = cracked ? 'pharaoh_stone_cracked' : 'pharaoh_stone_clean';
    if (this.texCache.has(key)) return this.texCache.get(key);

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#367cf5');
    grad.addColorStop(0.5, '#1b55cf');
    grad.addColorStop(1, '#10348c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#ffd54a';
    ctx.lineWidth = 26;
    ctx.strokeRect(20, 20, 472, 472);

    ctx.strokeStyle = '#14b8c4';
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, 428, 428);

    ctx.fillStyle = 'rgba(8, 22, 68, 0.42)';
    ctx.beginPath();
    ctx.ellipse(256, 260, 122, 152, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffcf33';
    ctx.lineWidth = 12;
    ctx.stroke();

    ctx.strokeStyle = '#ffe56b';
    ctx.lineWidth = 22;
    drawAnkh(ctx, 256, 256, 200);
    ctx.strokeStyle = '#fff9c4';
    ctx.lineWidth = 8;
    drawAnkh(ctx, 256, 256, 200);

    if (cracked) {
      ctx.strokeStyle = '#09174a';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const drawCracks = () => {
        ctx.beginPath();
        ctx.moveTo(60, 82);
        ctx.lineTo(155, 165);
        ctx.lineTo(225, 215);
        ctx.lineTo(300, 315);
        ctx.lineTo(435, 425);
        ctx.moveTo(225, 215);
        ctx.lineTo(355, 128);
        ctx.lineTo(450, 68);
        ctx.moveTo(155, 165);
        ctx.lineTo(95, 315);
        ctx.lineTo(50, 415);
        ctx.stroke();
      };
      drawCracks();
      ctx.strokeStyle = '#8ef6ff';
      ctx.lineWidth = 5;
      drawCracks();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.texCache.set(key, tex);
    return tex;
  }

  getStaticWallTexture() {
    if (this.texCache.has('static_granite')) return this.texCache.get('static_granite');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Chiseled Dark Egyptian Granite with Bronze Shield Frame (clearly indestructible!)
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#5a5f75');
    g.addColorStop(0.5, '#3b4054');
    g.addColorStop(1, '#262938');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#d49a3a';
    ctx.lineWidth = 28;
    ctx.strokeRect(18, 18, 476, 476);

    // Subtle stone masonry lines
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 8;
    for (let y = 128; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(480, y);
      ctx.stroke();
    }

    // Corner bronze rivets
    [[54, 54], [458, 54], [54, 458], [458, 458]].forEach(([x, y]) => {
      ctx.fillStyle = '#ffcb4d';
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('static_granite', tex);
    return tex;
  }

  getPillarTexture() {
    if (this.texCache.has('pillar_egy')) return this.texCache.get('pillar_egy');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 512, 0);
    bg.addColorStop(0, '#e3be84');
    bg.addColorStop(0.5, '#fae0b0');
    bg.addColorStop(1, '#d4aa6c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    for (let x = 0; x < 512; x += 32) {
      const g = ctx.createLinearGradient(x, 0, x + 32, 0);
      g.addColorStop(0, 'rgba(130, 82, 24, 0.22)');
      g.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
      g.addColorStop(1, 'rgba(130, 82, 24, 0.22)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 32, 512);
    }

    const band = (y, h, col) => { ctx.fillStyle = col; ctx.fillRect(0, y, 512, h); };
    band(48, 22, '#ffd036');
    band(70, 26, '#1462e8');
    band(96, 20, '#0eb8bd');
    band(116, 14, '#e62c44');
    band(130, 14, '#ffd036');
    band(380, 14, '#ffd036');
    band(394, 24, '#0eb8bd');
    band(418, 24, '#1462e8');
    band(442, 18, '#ffd036');

    ctx.strokeStyle = 'rgba(128, 72, 16, 0.55)';
    ctx.lineWidth = 7;
    for (let i = 0; i < 4; i++) drawAnkh(ctx, i * 128 + 64, 256, 76);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.texCache.set('pillar_egy', tex);
    return tex;
  }

  getLintelTexture() {
    if (this.texCache.has('lintel_egy')) return this.texCache.get('lintel_egy');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#fae2b4');
    grad.addColorStop(0.5, '#e6bc78');
    grad.addColorStop(1, '#bd8940');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);

    ctx.fillStyle = '#145ee8';
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillStyle = '#ffd233';
    ctx.fillRect(0, 22, 512, 10);
    ctx.fillStyle = '#0eb5ba';
    ctx.fillRect(0, 102, 512, 26);

    ctx.fillStyle = '#f23048';
    ctx.beginPath();
    ctx.arc(256, 66, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.moveTo(230, 56); ctx.lineTo(120, 48); ctx.lineTo(148, 78); ctx.lineTo(230, 76); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(282, 56); ctx.lineTo(392, 48); ctx.lineTo(364, 78); ctx.lineTo(282, 76); ctx.closePath(); ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('lintel_egy', tex);
    return tex;
  }

  getGoldBlockTexture() {
    if (this.texCache.has('gold_block')) return this.texCache.get('gold_block');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#fff4a3');
    g.addColorStop(0.45, '#ffc81c');
    g.addColorStop(1, '#c97800');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#9e5300';
    ctx.lineWidth = 22;
    ctx.strokeRect(24, 24, 464, 464);

    ctx.fillStyle = '#a85900';
    drawStarPath(ctx, 256, 260, 128, 60, 8);
    ctx.fill();
    ctx.fillStyle = '#fff08a';
    drawStarPath(ctx, 256, 252, 118, 54, 8);
    ctx.fill();
    ctx.fillStyle = '#0ec7cc';
    ctx.beginPath();
    ctx.arc(256, 252, 42, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('gold_block', tex);
    return tex;
  }

  getTNTTexture() {
    if (this.texCache.has('tnt')) return this.texCache.get('tnt');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#ff4d4d');
    bg.addColorStop(0.5, '#e0162b');
    bg.addColorStop(1, '#990819');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = 'rgba(255, 224, 102, 0.3)';
    for (let i = -512; i < 1024; i += 72) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i + 30, 0); ctx.lineTo(i - 220, 512); ctx.lineTo(i - 250, 512);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#3b0918';
    ctx.fillRect(0, 172, 512, 168);
    ctx.fillStyle = '#ffd53d';
    ctx.fillRect(0, 164, 512, 12);
    ctx.fillRect(0, 336, 512, 12);

    for (let i = 0; i < 4; i++) {
      const cx = i * 128 + 64;
      ctx.fillStyle = '#ffdf40';
      drawStarPath(ctx, cx, 256, 52, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#cc0b1f';
      ctx.font = '900 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', cx, 258);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.texCache.set('tnt', tex);
    return tex;
  }

  getPharaohOrbCoreTexture(variant = 'sniper') {
    const key = `orb_core_v6_${variant}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    if (variant === 'mega') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#2a6eff'); g.addColorStop(0.28, '#173fa6');
      g.addColorStop(0.32, '#e61c3d'); g.addColorStop(0.7, '#b80c2c');
      g.addColorStop(0.75, '#173fa6'); g.addColorStop(1, '#0e2466');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#ffe03b';
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, (x / 32) % 2 === 0 ? 96 : 160);
      }
      ctx.lineTo(512, 180);
      ctx.lineTo(0, 180);
      ctx.closePath();
      ctx.fill();
    } else if (variant === 'split') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#6effab'); g.addColorStop(0.5, '#0eb85c'); g.addColorStop(1, '#066132');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
    } else if (variant === 'ricochet') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#ff8547'); g.addColorStop(0.5, '#e8223d'); g.addColorStop(1, '#8c0a22');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
    } else if (variant === 'heavy') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#6e768f'); g.addColorStop(0.5, '#3a4052'); g.addColorStop(1, '#1a1d29');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
    } else if (variant === 'infinity') {
      const cols = ['#ff2e6e', '#ffbe1a', '#16e089', '#1ca8ff', '#a845ff', '#ff2e6e'];
      const sw = 512 / cols.length;
      cols.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(i * sw, 0, sw + 2, 256); });
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        drawStarPath(ctx, i * 85 + 42, 128, 22, 10, 5);
        ctx.fill();
      }
    } else {
      // Iconic Pixar glossy Crimson, Cobalt & Golden Zigzag Pharaoh Orb (matching video!)
      ctx.fillStyle = '#185ef2';
      ctx.fillRect(0, 0, 512, 76);
      ctx.fillStyle = '#e61538';
      ctx.fillRect(0, 76, 512, 180);

      // Bold golden zigzag lightning crown band around equator!
      ctx.fillStyle = '#ffda2e';
      ctx.beginPath();
      ctx.moveTo(0, 148);
      for (let x = 0; x <= 512; x += 42.66) {
        ctx.lineTo(x, 104);
        ctx.lineTo(x + 21.33, 152);
      }
      ctx.lineTo(512, 178);
      ctx.lineTo(0, 178);
      ctx.closePath();
      ctx.fill();

      // Bright star medallions on top cobalt dome
      ctx.fillStyle = '#fff5b8';
      for (let i = 0; i < 4; i++) {
        drawStarPath(ctx, i * 128 + 64, 46, 18, 8, 5);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  // ==================== GLOSSY TOY-GRADE ROYAL JARS & TALL TUBES ====================
  createCanisterMesh(radius, height, colorKey = 'turquoise') {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const bev = Math.min(r * 0.25, height * 0.16);

    const geoKey = `can_geo_v5_${r.toFixed(2)}_${height.toFixed(2)}`;
    let bodyGeo = this.geoCache.get(geoKey);
    if (!bodyGeo) {
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r - bev * 0.9, -hh),
        new THREE.Vector2(r * 0.98, -hh + bev * 0.6),
        new THREE.Vector2(r * 1.04, -hh + bev * 1.35),
        new THREE.Vector2(r * 1.02, 0),
        new THREE.Vector2(r * 1.03, hh - bev * 1.55),
        new THREE.Vector2(r * 0.94, hh - bev * 0.8),
        new THREE.Vector2(r * 0.78, hh - bev * 0.22),
        new THREE.Vector2(0.001, hh - bev * 0.22),
      ];
      bodyGeo = new THREE.LatheGeometry(pts, 26);
      this.geoCache.set(geoKey, bodyGeo);
    }

    const matKey = `can_mat_v5_${colorKey}`;
    let mat = this.matCache.get(matKey);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getCanisterTexture(colorKey),
        roughness: 0.15,
        metalness: 0.1,
        envMapIntensity: 0.95,
      });
      this.matCache.set(matKey, mat);
    }

    const mesh = new THREE.Mesh(bodyGeo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Sculpted glossy gold neck collar ring!
    const collarGeoKey = `can_col_${r.toFixed(2)}`;
    let collarGeo = this.geoCache.get(collarGeoKey);
    if (!collarGeo) {
      collarGeo = new THREE.TorusGeometry(r * 0.85, Math.min(0.036, r * 0.1), 8, 22);
      collarGeo.rotateX(Math.PI / 2);
      this.geoCache.set(collarGeoKey, collarGeo);
    }
    const collar = new THREE.Mesh(collarGeo, this.goldMat);
    collar.position.y = hh - Math.min(0.14, height * 0.14);
    group.add(collar);

    // Iconic glossy candy-striped Royal jar lid!
    const capH = Math.min(0.15, Math.max(0.09, height * 0.13));
    const capMatKey = `cap_mat_v5_${colorKey}`;
    let capMat = this.matCache.get(capMatKey);
    if (!capMat) {
      capMat = new THREE.MeshStandardMaterial({
        map: this.getCanisterCapTexture(colorKey),
        roughness: 0.14,
        metalness: 0.08,
        envMapIntensity: 0.95,
      });
      this.matCache.set(capMatKey, capMat);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.9, capH, 22), capMat);
    cap.position.y = hh - capH * 0.34;
    cap.castShadow = true;
    group.add(cap);

    return group;
  }

  // ==================== V6 PIXAR EMBOSSED CROWN CUSHION BLOCK & DOMINO BEAM ====================
  getCrownBlockTexture(colorKey = 'orange', shapeTag = 'square', cracked = false) {
    const key = `crown_blk_${colorKey}_${shapeTag}_${cracked ? 'c' : 'n'}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = PALETTE[colorKey] || PALETTE.orange;

    const isTall = shapeTag === 'tall';
    const isWide = shapeTag === 'wide';
    const cw = isWide ? 512 : 256;
    const ch = isTall ? 512 : 256;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');

    // Glossy toy cushion body shading
    const bg = ctx.createLinearGradient(0, 0, cw * 0.35, ch);
    bg.addColorStop(0, pal.light);
    bg.addColorStop(0.28, pal.main);
    bg.addColorStop(0.82, pal.main);
    bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    // Thick bright top-left glossy cushion rim highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, cw - 20, ch - 20);

    // Crisp recessed inner molded frame (signature Pixar toy block detail from f_15, f_24, f_28!)
    const pad = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.roundRect(pad, pad, cw - pad * 2, ch - pad * 2, 22);
    ctx.fill();

    // Inner bright highlight on lower-right edge of recess + dark shadow on upper-left
    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(pad, pad, cw - pad * 2, ch - pad * 2, 22);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(pad + 6, pad + 6, cw - pad * 2 - 12, ch - pad * 2 - 12, 18);
    ctx.stroke();

    // Embossed Royal Crown stamp dead-center (like f_15 orange, f_24 blue/gold, f_28 purple!)
    const stampSize = Math.min(cw, ch) * 0.42;
    const cx = cw / 2;
    const cy = ch / 2;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    drawCrownPath(ctx, cx, cy + 5, stampSize);
    ctx.fill();

    ctx.fillStyle = colorKey === 'sky' ? '#2c76e8' : pal.light;
    ctx.globalAlpha = 0.72;
    drawCrownPath(ctx, cx, cy, stampSize);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 6;
    drawCrownPath(ctx, cx, cy, stampSize);
    ctx.stroke();
    ctx.restore();

    if (cracked) {
      ctx.strokeStyle = '#1c1028';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(cw * 0.2, ch * 0.18);
      ctx.lineTo(cw * 0.48, ch * 0.48);
      ctx.lineTo(cw * 0.76, ch * 0.78);
      ctx.moveTo(cw * 0.48, ch * 0.48);
      ctx.lineTo(cw * 0.78, ch * 0.25);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.texCache.set(key, tex);
    return tex;
  }

  createCrownCubeMesh(w = 0.76, h = 0.76, d = 0.72, colorKey = 'orange') {
    const shapeTag = h > w * 1.45 ? 'tall' : w > h * 1.45 ? 'wide' : 'square';
    const geoKey = `crwn_geo_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.12;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.15);
      geo = new THREE.ExtrudeGeometry(shape, {
        depth: d - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      geo.center();
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
      }
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }

    const cleanKey = `crwn_mat_${colorKey}_${shapeTag}_n`;
    let cleanMat = this.matCache.get(cleanKey);
    if (!cleanMat) {
      cleanMat = new THREE.MeshStandardMaterial({
        map: this.getCrownBlockTexture(colorKey, shapeTag, false),
        roughness: 0.22,
        metalness: 0.08,
        envMapIntensity: 0.95,
      });
      this.matCache.set(cleanKey, cleanMat);
    }

    const crackKey = `crwn_mat_${colorKey}_${shapeTag}_c`;
    let crackedMat = this.matCache.get(crackKey);
    if (!crackedMat) {
      crackedMat = new THREE.MeshStandardMaterial({
        map: this.getCrownBlockTexture(colorKey, shapeTag, true),
        roughness: 0.3,
        metalness: 0.06,
      });
      this.matCache.set(crackKey, crackedMat);
    }

    const mesh = new THREE.Mesh(geo, cleanMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.cleanMat = cleanMat;
    mesh.userData.crackedMat = crackedMat;
    return mesh;
  }

  // ==================== V6 FROSTED GLOWING CYAN ICE BLOCK (f_15 & f_21!) ====================
  getIceBlockTexture() {
    if (this.texCache.has('ice_block_v6')) return this.texCache.get('ice_block_v6');
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#78f2ff');
    grad.addColorStop(0.38, '#0ec4ff');
    grad.addColorStop(0.82, '#0082f0');
    grad.addColorStop(1, '#005ec4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Bright icy diagonal frost gleam stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.moveTo(24, 0); ctx.lineTo(86, 0); ctx.lineTo(0, 122); ctx.lineTo(0, 58);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(124, 0); ctx.lineTo(158, 0); ctx.lineTo(0, 212); ctx.lineTo(0, 178);
    ctx.closePath();
    ctx.fill();

    // Glowing frosted cyan inner rim border
    ctx.strokeStyle = 'rgba(220, 252, 255, 0.9)';
    ctx.lineWidth = 16;
    ctx.strokeRect(14, 14, 228, 228);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('ice_block_v6', tex);
    return tex;
  }

  createIceBlockMesh(w = 0.74, h = 0.74, d = 0.72) {
    const geoKey = `ice_geo_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.11;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.1);
      geo = new THREE.ExtrudeGeometry(shape, {
        depth: d - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      geo.center();
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
      }
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }

    let mat = this.matCache.get('ice_blk_mat_v6');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getIceBlockTexture(),
        emissive: 0x00a6ff,
        emissiveIntensity: 0.36,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.93,
        envMapIntensity: 1.4,
      });
      this.matCache.set('ice_blk_mat_v6', mat);
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // ==================== V6 ROYAL BLUE CROWN DRUM & PURPLE GOLD-EMBLEM DRUM (f_21 & f_28!) ====================
  getRoyalDrumTexture(variant = 'blueCrown') {
    const key = `rdrum_tex_${variant}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    if (variant === 'purpleFleur') {
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, '#b54cff');
      bg.addColorStop(0.2, '#8b1cf2');
      bg.addColorStop(0.82, '#6c10cf');
      bg.addColorStop(1, '#4a0796');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      // Gleaming gold top & bottom bands (matching f_21!)
      ctx.fillStyle = '#ffd636';
      ctx.fillRect(0, 8, 512, 22);
      ctx.fillRect(0, 226, 512, 22);
      ctx.fillStyle = '#fff5a3';
      ctx.fillRect(0, 11, 512, 6);
      ctx.fillRect(0, 229, 512, 6);

      // Bold golden Ankh / Fleur medallions all around!
      for (let i = 0; i < 4; i++) {
        const cx = i * 128 + 64;
        ctx.strokeStyle = 'rgba(0,0,0,0.32)';
        ctx.lineWidth = 15;
        drawAnkh(ctx, cx, 134, 112);
        ctx.strokeStyle = '#ffdf3b';
        ctx.lineWidth = 11;
        drawAnkh(ctx, cx, 128, 110);
      }
    } else {
      // Glossy Royal Cobalt Drum with Bright Gold Crown Emblem (matching f_21 & f_28!)
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, '#4290ff');
      bg.addColorStop(0.2, '#2260e8');
      bg.addColorStop(0.82, '#1844b8');
      bg.addColorStop(1, '#0e297a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, 10, 512, 16);

      for (let i = 0; i < 4; i++) {
        const cx = i * 128 + 64;
        ctx.fillStyle = '#471d00';
        drawCrownPath(ctx, cx, 135, 84);
        ctx.fill();
        ctx.fillStyle = '#ffdb29';
        drawCrownPath(ctx, cx, 128, 80);
        ctx.fill();
        ctx.strokeStyle = '#fff6b0';
        ctx.lineWidth = 4;
        drawCrownPath(ctx, cx, 128, 76);
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.texCache.set(key, tex);
    return tex;
  }

  createRoyalDrumMesh(radius = 0.34, height = 0.68, variant = 'blueCrown') {
    const geoKey = `rdrum_geo_${radius.toFixed(2)}_${height.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const r = radius;
      const hh = height / 2;
      const b = Math.min(r * 0.22, height * 0.14);
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r - b, -hh),
        new THREE.Vector2(r, -hh + b),
        new THREE.Vector2(r * 1.02, 0),
        new THREE.Vector2(r, hh - b),
        new THREE.Vector2(r - b, hh),
        new THREE.Vector2(0.001, hh),
      ];
      geo = new THREE.LatheGeometry(pts, 24);
      this.geoCache.set(geoKey, geo);
    }

    const matKey = `rdrum_mat_${variant}`;
    let mat = this.matCache.get(matKey);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getRoyalDrumTexture(variant),
        roughness: 0.18,
        metalness: 0.1,
        envMapIntensity: 0.95,
      });
      this.matCache.set(matKey, mat);
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // ==================== CYCLE 2 (LV 11+) & CRYSTAL CLEAR GLASS BLOCKS (f_24!) ====================
  createGlassBlockMesh(w = 0.86, h = 0.82, d = 0.78, glassColorKey = 'sapphire') {
    const group = new THREE.Group();
    const pal = GLASS_COLORS[glassColorKey] || GLASS_COLORS.sapphire;
    const isClear = glassColorKey === 'clear';

    const geoKey = `gblk_geo_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.11;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.1);
      geo = new THREE.ExtrudeGeometry(shape, {
        depth: d - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      geo.center();
      this.geoCache.set(geoKey, geo);
    }

    const glassMatKey = `gblk_mat_v6_${glassColorKey}`;
    let glassMat = this.matCache.get(glassMatKey);
    if (!glassMat) {
      glassMat = new THREE.MeshStandardMaterial({
        color: pal.glass,
        emissive: pal.glass,
        emissiveIntensity: isClear ? 0.16 : 0.24,
        roughness: 0.05,
        metalness: isClear ? 0.16 : 0.22,
        transparent: true,
        opacity: pal.opacity || 0.72,
        envMapIntensity: 1.65,
      });
      this.matCache.set(glassMatKey, glassMat);
    }
    const outer = new THREE.Mesh(geo, glassMat);
    outer.castShadow = true;
    outer.receiveShadow = true;
    group.add(outer);

    // Crisp specular white glass edge outline (exact look of crystal clear glass blocks in f_24!)
    const rimMatKey = `gblk_rim_${glassColorKey}`;
    let rimMat = this.matCache.get(rimMatKey);
    if (!rimMat) {
      rimMat = new THREE.LineBasicMaterial({ color: pal.rim || 0xffffff, transparent: true, opacity: isClear ? 0.85 : 0.55 });
      this.matCache.set(rimMatKey, rimMat);
    }
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w * 0.94, h * 0.94, d * 0.94)), rimMat);
    group.add(edges);

    if (!isClear) {
      const coreMat = new THREE.MeshStandardMaterial({
        color: pal.core,
        emissive: pal.core,
        emissiveIntensity: 0.55,
        roughness: 0.12,
        metalness: 0.1,
      });
      const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(w, h) * 0.24, 0), coreMat);
      group.add(innerCore);
    } else {
      // Diagonal white specular reflection bar inside clear glass
      const glint = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(w, h) * 0.55, Math.max(w, h) * 0.14),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false })
      );
      glint.rotation.z = Math.PI / 4;
      glint.position.z = d * 0.48;
      group.add(glint);
    }

    return group;
  }

  // ==================== NEW CYCLE 3 (LV 21+): BOUNCY PHARAOH RUBBER BLOCK & PINBALL BUMPER ====================
  getRubberTexture(colorKey = 'lime') {
    const key = `rubber_tex_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = RUBBER_COLORS[colorKey] || RUBBER_COLORS.lime;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createRadialGradient(110, 96, 16, 128, 128, 160);
    grad.addColorStop(0, pal.light);
    grad.addColorStop(0.55, pal.main);
    grad.addColorStop(1, pal.dark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Cushioned rubber border groove
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 12;
    ctx.strokeRect(18, 18, 220, 220);

    // Concentric bounce target rings (instantly readable as BOUNCY RUBBER!)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffe852';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 42, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 128, 18, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  createRubberBlockMesh(w = 0.9, h = 0.86, d = 0.78, colorKey = 'lime') {
    const pal = RUBBER_COLORS[colorKey] || RUBBER_COLORS.lime;
    const bevel = Math.min(w, h, d) * 0.16;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.4);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d - bevel * 2,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: bevel,
      bevelThickness: bevel,
    });
    geo.center();
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    }
    uv.needsUpdate = true;

    const matKey = `rub_mat_${colorKey}`;
    let mat = this.matCache.get(matKey);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getRubberTexture(colorKey),
        emissive: pal.hex,
        emissiveIntensity: 0.16,
        roughness: 0.18,
        metalness: 0.04,
        envMapIntensity: 0.95,
      });
      this.matCache.set(matKey, mat);
    }

    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return group;
  }

  createRubberBumperMesh(radius = 0.42, height = 0.74, colorKey = 'hotpink') {
    const group = new THREE.Group();
    const pal = RUBBER_COLORS[colorKey] || RUBBER_COLORS.hotpink;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: pal.hex,
      emissive: pal.hex,
      emissiveIntensity: 0.24,
      roughness: 0.15,
      metalness: 0.05,
      envMapIntensity: 1.05,
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, envMapIntensity: 0.9 });

    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 0.96, height, 24), bodyMat);
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    // Fat inflatable bouncy neon rubber bumper tire around center!
    const tire = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, radius * 0.26, 12, 24), whiteMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    group.add(tire);

    const ringTop = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.055, 8, 22), this.goldMat);
    ringTop.rotation.x = Math.PI / 2;
    ringTop.position.y = height * 0.42;
    group.add(ringTop);

    const stud = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.34, 14, 12), this.goldMat);
    stud.scale.set(1, 0.55, 1);
    stud.position.y = height * 0.5;
    group.add(stud);

    return group;
  }

  // ==================== INTERACTIVE GOLDEN GIFT BOX (Smash for Coins & Fireworks!) ====================
  createGiftBoxMesh(size = 0.76) {
    const group = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xe61445,
      emissive: 0x5c041c,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.12,
      envMapIntensity: 1.0,
    });
    const s = size;
    const cube = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), boxMat);
    cube.castShadow = true;
    cube.receiveShadow = true;
    group.add(cube);

    // Gleaming 24K golden wrapping ribbons on all 6 faces
    const ribA = new THREE.Mesh(new THREE.BoxGeometry(s + 0.05, s + 0.05, s * 0.22), this.goldMat);
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(s * 0.22, s + 0.05, s + 0.05), this.goldMat);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(s + 0.08, s * 0.2, s + 0.08), boxMat);
    lid.position.y = s * 0.42;
    group.add(ribA, ribB, lid);

    // Sculpted 3D twin golden ribbon bow loops on top!
    [-0.16, 0.16].forEach((bx) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.048, 8, 16), this.goldMat);
      loop.position.set(bx, s * 0.6, 0);
      loop.rotation.y = bx > 0 ? -0.35 : 0.35;
      group.add(loop);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), this.turquoiseGemMat);
    knot.position.y = s * 0.56;
    group.add(knot);

    return group;
  }

  createPharaohStoneMesh(w, h, d) {
    const geoKey = `pblk_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.09;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.2);
      geo = new THREE.ExtrudeGeometry(shape, {
        depth: d - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      geo.center();
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
      }
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }

    let cleanMat = this.matCache.get('pharaoh_clean_mat');
    if (!cleanMat) {
      cleanMat = new THREE.MeshStandardMaterial({
        map: this.getPharaohStoneTexture(false),
        roughness: 0.34,
        metalness: 0.12,
      });
      this.matCache.set('pharaoh_clean_mat', cleanMat);
    }
    let crackedMat = this.matCache.get('pharaoh_cracked_mat');
    if (!crackedMat) {
      crackedMat = new THREE.MeshStandardMaterial({
        map: this.getPharaohStoneTexture(true),
        roughness: 0.42,
        metalness: 0.1,
      });
      this.matCache.set('pharaoh_cracked_mat', crackedMat);
    }

    const mesh = new THREE.Mesh(geo, cleanMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.cleanMat = cleanMat;
    mesh.userData.crackedMat = crackedMat;
    return mesh;
  }

  createStaticWallMesh(w, h, d) {
    const bevel = 0.06;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, 0.08);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d - bevel * 2,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: bevel,
      bevelThickness: bevel,
    });
    geo.center();
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    }
    uv.needsUpdate = true;

    let mat = this.matCache.get('static_wall_mat');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getStaticWallTexture(),
        roughness: 0.38,
        metalness: 0.24,
      });
      this.matCache.set('static_wall_mat', mat);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // ==================== ORIGINAL MISSION MESH 1: SACRED GOLDEN CAT RELIC (PROTECT!) ====================
  createSacredCatRelicMesh() {
    const group = new THREE.Group();

    // Glowing emerald safety halo plinth
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.18, 24), this.emeraldGemMat);
    plinth.position.y = -0.5;
    plinth.castShadow = true;
    group.add(plinth);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 10, 28), this.emeraldGemMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.46;
    group.add(halo);

    // Sculpted seated Golden Bastet Egyptian Cat Statue!
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.62, 20), this.goldMat);
    body.position.y = -0.1;
    body.castShadow = true;
    group.add(body);

    // Turquoise royal collar around neck
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 10, 22), this.turquoiseGemMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.2;
    group.add(collar);

    // Cat head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 16), this.goldMat);
    head.position.y = 0.38;
    head.castShadow = true;
    group.add(head);

    // Tall pointed Egyptian Bastet ears!
    [-0.13, 0.13].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 12), this.goldMat);
      ear.position.set(ex, 0.62, 0);
      ear.rotation.z = ex > 0 ? -0.18 : 0.18;
      group.add(ear);
    });

    // Glowing emerald eyes!
    [-0.085, 0.085].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), this.emeraldGemMat);
      eye.position.set(ex, 0.4, 0.2);
      group.add(eye);
    });

    return group;
  }

  // ==================== ORIGINAL MISSION MESH 2: GOLDEN SCARAB TARGET (HUNT!) ====================
  createScarabTargetMesh(radius = 0.38) {
    const group = new THREE.Group();

    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius * 1.05, 0.2, 20), this.goldMat);
    base.position.y = -0.34;
    group.add(base);

    // Glowing turquoise scarab body shell + golden wings!
    const shell = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.85, 22, 18), this.turquoiseGemMat);
    shell.scale.set(0.95, 1.12, 0.72);
    shell.position.y = 0.05;
    shell.castShadow = true;
    group.add(shell);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.95, 0.07, 12, 28), this.goldMat);
    frame.position.y = 0.05;
    group.add(frame);

    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.32, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xffe44d, emissive: 0xffa600, emissiveIntensity: 1.1, roughness: 0.15 })
    );
    sunOrb.position.y = 0.44;
    group.add(sunOrb);

    return group;
  }

  // ==================== ORIGINAL MISSION MESH 3: PHARAOH GUARDIAN BOSS STATUE! ====================
  createBossStatueGroup(weakpointOffsets) {
    const root = new THREE.Group();

    const carvedStoneMat = new THREE.MeshStandardMaterial({
      color: 0xd9b37c,
      roughness: 0.44,
      metalness: 0.08,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0xb08652,
      roughness: 0.52,
      metalness: 0.1,
    });

    // Monumental Carved Sandstone & Gold Pedestal Altar
    const altar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 1.8), darkStoneMat);
    altar.position.y = 0.32;
    altar.castShadow = true;
    altar.receiveShadow = true;
    root.add(altar);

    const altarRim = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.14, 1.92), this.goldMat);
    altarRim.position.y = 0.66;
    root.add(altarRim);

    // Broad Armored Pharaoh Guardian Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.24, 2.25, 8), carvedStoneMat);
    torso.position.y = 1.82;
    torso.castShadow = true;
    root.add(torso);

    // Golden Breastplate Collar & Belt
    const collar = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.18, 12, 24), this.goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.7;
    root.add(collar);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.11, 10, 24), this.goldMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 1.02;
    root.add(belt);

    // Sculpted Golden Pharaoh Face (Cleanly IN FRONT of Nemes Hood!)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 18), this.goldMat);
    head.scale.set(0.96, 1.06, 0.96);
    head.position.set(0, 3.45, 0.22);
    head.castShadow = true;
    root.add(head);

    // Royal Ceremonial Chin Beard
    const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.42, 10), this.goldMat);
    beard.position.set(0, 2.78, 0.72);
    beard.rotation.x = -0.18;
    root.add(beard);

    // Royal Lapis & Gold Nemes Headdress (Cleanly BEHIND Face!)
    const lapisMat = new THREE.MeshStandardMaterial({ color: 0x1450db, roughness: 0.28, metalness: 0.14 });
    const nemesBack = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.12, 0.96, 8), lapisMat);
    nemesBack.position.set(0, 3.68, -0.34);
    root.add(nemesBack);

    const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 10, 22), this.goldMat);
    browBand.rotation.x = Math.PI / 2;
    browBand.position.set(0, 3.74, 0.2);
    root.add(browBand);

    [-0.82, 0.82].forEach((sideX) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.28, 0.36), lapisMat);
      flap.position.set(sideX, 3.16, -0.02);
      flap.rotation.z = sideX > 0 ? -0.15 : 0.15;
      root.add(flap);

      // Gold horizontal stripes on Nemes side lappets
      [-0.3, 0.05, 0.38].forEach((sy) => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.08, 0.39), this.goldMat);
        stripe.position.set(sideX, 3.16 + sy, -0.02);
        stripe.rotation.z = sideX > 0 ? -0.15 : 0.15;
        root.add(stripe);
      });

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), this.goldMat);
      shoulder.position.set(sideX * 1.48, 2.48, 0.05);
      root.add(shoulder);
    });

    // Glowing Crimson-Gold Boss Eyes (Clearly visible on Golden Face!)
    [-0.23, 0.23].forEach((ex) => {
      const socket = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.11, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x101830, roughness: 0.4 })
      );
      socket.position.set(ex, 3.5, 0.82);
      socket.rotation.z = ex < 0 ? -0.12 : 0.12;
      root.add(socket);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x00f5ff })
      );
      eye.position.set(ex, 3.5, 0.86);
      root.add(eye);
    });

    // Create pulsing targetable Weakpoint Crystal Gems!
    const weakpoints = weakpointOffsets.map((wp) => {
      const wpGroup = new THREE.Group();
      wpGroup.position.set(wp.x, wp.y, wp.z);

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 22), this.goldMat);
      wpGroup.add(bezel);

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshStandardMaterial({
          color: 0xff2266,
          emissive: 0xff1144,
          emissiveIntensity: 0.9,
          roughness: 0.16,
          metalness: 0.2,
        })
      );
      wpGroup.add(gem);
      root.add(wpGroup);
      return { mesh: wpGroup, gem, pos: wp };
    });

    return { root, weakpoints };
  }

  createGlassBottleMesh(radius, height, glassColorKey = 'emerald') {
    const group = new THREE.Group();
    const pal = GLASS_COLORS[glassColorKey] || GLASS_COLORS.emerald;
    const r = radius;
    const hh = height / 2;

    const geoKey = `bottle_geo_${r.toFixed(2)}_${height.toFixed(2)}`;
    let bottleGeo = this.geoCache.get(geoKey);
    if (!bottleGeo) {
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r * 0.78, -hh),
        new THREE.Vector2(r * 0.96, -hh + height * 0.08),
        new THREE.Vector2(r * 1.0, -hh + height * 0.38),
        new THREE.Vector2(r * 0.88, -hh + height * 0.58),
        new THREE.Vector2(r * 0.42, -hh + height * 0.72),
        new THREE.Vector2(r * 0.38, -hh + height * 0.86),
        new THREE.Vector2(r * 0.5, -hh + height * 0.92),
        new THREE.Vector2(r * 0.46, hh - height * 0.04),
        new THREE.Vector2(0.001, hh - height * 0.04),
      ];
      bottleGeo = new THREE.LatheGeometry(pts, 28);
      this.geoCache.set(geoKey, bottleGeo);
    }

    const glassMat = new THREE.MeshStandardMaterial({
      color: pal.glass,
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.78,
      emissive: pal.glass,
      emissiveIntensity: 0.24,
    });
    const bottle = new THREE.Mesh(bottleGeo, glassMat);
    bottle.castShadow = true;
    group.add(bottle);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.68, r * 0.72, height * 0.44, 14),
      new THREE.MeshStandardMaterial({ color: pal.core, emissive: pal.glass, emissiveIntensity: 0.5, roughness: 0.18 })
    );
    core.position.y = -hh + height * 0.32;
    group.add(core);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.42, r * 0.075, 8, 18), this.goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -hh + height * 0.77;
    group.add(collar);

    const stopper = new THREE.Mesh(new THREE.SphereGeometry(r * 0.34, 14, 12), this.goldMat);
    stopper.position.y = hh + r * 0.06;
    group.add(stopper);

    return group;
  }

  createPharaohPillarMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const geoKey = `pil_geo_${r.toFixed(2)}_${height.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r * 1.18, -hh),
        new THREE.Vector2(r * 1.18, -hh + height * 0.08),
        new THREE.Vector2(r * 0.94, -hh + height * 0.14),
        new THREE.Vector2(r * 0.88, hh - height * 0.18),
        new THREE.Vector2(r * 1.16, hh - height * 0.09),
        new THREE.Vector2(r * 1.24, hh - height * 0.03),
        new THREE.Vector2(r * 1.16, hh),
        new THREE.Vector2(0.001, hh),
      ];
      geo = new THREE.LatheGeometry(pts, 18);
      this.geoCache.set(geoKey, geo);
    }
    let mat = this.matCache.get('pillar_mat');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ map: this.getPillarTexture(), roughness: 0.38, metalness: 0.06 });
      this.matCache.set('pillar_mat', mat);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    [-hh + height * 0.11, hh - height * 0.16].forEach((yPos) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, r * 0.085, 8, 18), this.goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = yPos;
      group.add(ring);
    });
    return group;
  }

  createTempleLintelMesh(w, h, d) {
    const bevel = 0.05;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, 0.08);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
    geo.center();
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    uv.needsUpdate = true;

    let mat = this.matCache.get('lintel_mat');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ map: this.getLintelTexture(), roughness: 0.36, metalness: 0.08 });
      this.matCache.set('lintel_mat', mat);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  createGoldBlockMesh(w, h, d) {
    const bevel = Math.min(w, h, d) * 0.1;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.1);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
    geo.center();
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    uv.needsUpdate = true;

    let mat = this.matCache.get('gold_blk_mat');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ map: this.getGoldBlockTexture(), roughness: 0.22, metalness: 0.65, emissive: 0x3b2000, emissiveIntensity: 0.18 });
      this.matCache.set('gold_blk_mat', mat);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  createCrystalPrismMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(r * 1.75, height * 0.18, r * 1.75), this.goldMat);
    base.position.y = -hh + height * 0.09;
    base.castShadow = true;
    group.add(base);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.55, r * 0.82, height * 0.62, 4),
      new THREE.MeshStandardMaterial({ color: 0x00e0ff, emissive: 0x0088cc, emissiveIntensity: 0.6, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.88 })
    );
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = -hh + height * 0.49;
    shaft.castShadow = true;
    group.add(shaft);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, height * 0.22, 4), this.goldMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = hh - height * 0.11;
    group.add(tip);
    return group;
  }

  createTNTBarrelMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const pts = [
      new THREE.Vector2(0.001, -hh), new THREE.Vector2(r * 0.84, -hh),
      new THREE.Vector2(r * 0.96, -hh * 0.72), new THREE.Vector2(r * 1.08, 0),
      new THREE.Vector2(r * 0.96, hh * 0.72), new THREE.Vector2(r * 0.84, hh),
      new THREE.Vector2(0.001, hh),
    ];
    const geo = new THREE.LatheGeometry(pts, 20);
    let mat = this.matCache.get('tnt_mat');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ map: this.getTNTTexture(), roughness: 0.28, metalness: 0.1, emissive: 0x55060c, emissiveIntensity: 0.3 });
      this.matCache.set('tnt_mat', mat);
    }
    const barrel = new THREE.Mesh(geo, mat);
    barrel.rotation.y = Math.PI / 4;
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    group.add(barrel);

    [-hh * 0.62, hh * 0.62].forEach((yPos) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.08, 8, 20), this.goldMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = yPos;
      group.add(hoop);
    });

    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(r * 0.26, 0),
      new THREE.MeshStandardMaterial({ color: 0xffe44d, emissive: 0xff8800, emissiveIntensity: 1.4, roughness: 0.15 })
    );
    spark.position.y = hh + r * 0.16;
    group.add(spark);
    return group;
  }

  createWoodenTableGroup(width, depth, thickness = 0.36, doubleDeck = false, isMoving = false, tableTheme = 'wood') {
    const group = new THREE.Group();
    const isPurple = tableTheme === 'purple';
    const isGold = tableTheme === 'gold';
    const topMat = isPurple ? this.purpleTableMat : isGold ? this.goldMat : this.woodMat;
    const rimMat = isPurple || isMoving ? this.goldMat : isGold ? this.woodRimMat : this.woodRimMat;
    const legMat = isPurple ? this.purpleLegMat : isGold ? this.goldMat : this.woodDarkMat;

    const makeDeck = (yOffset, w, d) => {
      const deckGroup = new THREE.Group();
      const bevel = Math.min(0.08, w * 0.08, d * 0.08);
      const cornerR = Math.min(0.24, w * 0.2, d * 0.2);
      const shape = makeRoundedRectShape(w - bevel * 2, d - bevel * 2, cornerR);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      geo.rotateX(Math.PI / 2);
      geo.center();

      const slab = new THREE.Mesh(geo, topMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      deckGroup.add(slab);

      // Gleaming gold perimeter band (iconic Royal Smash purple-gold & wood-gold table detail from f_15 & f_28!)
      const rimShape = makeRoundedRectShape(w + 0.06, d + 0.06, cornerR + 0.02);
      const holePath = makeRoundedRectShape(Math.max(0.2, w - 0.14), Math.max(0.2, d - 0.14), Math.max(0.08, cornerR - 0.04));
      rimShape.holes.push(holePath);
      const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
        depth: thickness * 0.34,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.022,
        bevelThickness: 0.022,
      });
      rimGeo.rotateX(Math.PI / 2);
      rimGeo.center();
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.y = -0.02;
      rim.receiveShadow = true;
      deckGroup.add(rim);

      if (isMoving) {
        const glowStrip = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.84, 0.08, 0.09),
          new THREE.MeshBasicMaterial({ color: 0x00f5ff })
        );
        glowStrip.position.set(0, -0.04, d / 2 + 0.03);
        deckGroup.add(glowStrip);
      }

      deckGroup.position.y = yOffset;
      return deckGroup;
    };

    group.add(makeDeck(-thickness / 2, width, depth));
    if (doubleDeck) group.add(makeDeck(-thickness - 0.16, width * 0.94, depth * 0.92));

    const pedTop = doubleDeck ? -thickness - 0.32 : -thickness;
    const pedXs = width >= 6.4 ? [-width * 0.27, width * 0.27] : [0];
    const slimScale = width < 1.8 ? 0.68 : 1.0;

    const pedPts = [
      new THREE.Vector2(0.01, -2.35),
      new THREE.Vector2(0.84 * slimScale, -2.35),
      new THREE.Vector2(0.74 * slimScale, -2.02),
      new THREE.Vector2(0.42 * slimScale, -1.56),
      new THREE.Vector2(0.35 * slimScale, -0.68),
      new THREE.Vector2(0.56 * slimScale, -0.22),
      new THREE.Vector2(0.66 * slimScale, 0),
      new THREE.Vector2(0.01, 0),
    ];
    const pedGeo = new THREE.LatheGeometry(pedPts, 20);

    pedXs.forEach((px) => {
      const ped = new THREE.Mesh(pedGeo, legMat);
      ped.position.set(px, pedTop, 0);
      ped.castShadow = true;
      ped.receiveShadow = true;
      group.add(ped);

      const ringTop = new THREE.Mesh(new THREE.TorusGeometry(0.5 * slimScale, 0.075 * slimScale, 10, 20), this.goldMat);
      ringTop.rotation.x = Math.PI / 2;
      ringTop.position.set(px, pedTop - 0.26, 0);
      group.add(ringTop);

      const bandMat = isMoving ? this.turquoiseGemMat : isPurple ? this.goldMat : this.sandstoneCreamMat;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * slimScale, 0.44 * slimScale, 0.2, 18), bandMat);
      band.position.set(px, pedTop - 1.62, 0);
      group.add(band);

      const ringLow = new THREE.Mesh(new THREE.TorusGeometry(0.64 * slimScale, 0.08 * slimScale, 10, 20), this.goldMat);
      ringLow.rotation.x = Math.PI / 2;
      ringLow.position.set(px, pedTop - 1.94, 0);
      group.add(ringLow);
    });

    return group;
  }

  createSeesawFulcrumMesh() {
    const group = new THREE.Group();
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.92, 4), this.goldMat);
    pyr.rotation.y = Math.PI / 4;
    pyr.castShadow = true;
    group.add(pyr);

    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.9, 16), this.turquoiseGemMat);
    axle.rotation.x = Math.PI / 2;
    axle.position.y = 0.44;
    group.add(axle);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 2.55, 24), this.woodDarkMat);
    ped.position.y = -1.72;
    ped.castShadow = true;
    ped.receiveShadow = true;
    group.add(ped);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 12, 24), this.goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.46;
    group.add(collar);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.09, 12, 24), this.goldMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -2.85;
    group.add(baseRing);
    return group;
  }

  createPortalRingMesh(isEntry = true) {
    const group = new THREE.Group();
    const glowColor = isEntry ? 0x00eaff : 0xffcc22;
    group.add(new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.12, 16, 36), this.goldMat));
    group.add(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 12, 32), new THREE.MeshBasicMaterial({ color: glowColor })));
    group.add(new THREE.Mesh(new THREE.CircleGeometry(0.7, 28), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.34, side: THREE.DoubleSide })));

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), isEntry ? this.turquoiseGemMat : this.goldMat);
      gem.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.06);
      group.add(gem);
    }
    return group;
  }

  // ==================== 5 SCULPTED UPGRADEABLE PHARAOH CANNONS (V6 VIDEO-GRADE!) ====================
  createRoyalCannonGroup(skinId = 'giza', upgradeLevel = 1) {
    const skin = CANNON_SKINS.find((s) => s.id === skinId) || CANNON_SKINS[0];
    const root = new THREE.Group();
    const barrelPivot = new THREE.Group();
    barrelPivot.name = 'barrelPivot';

    const bodyMat = new THREE.MeshStandardMaterial({
      color: skin.body,
      roughness: skin.silhouette === 'twin' ? 0.2 : 0.22,
      metalness: skin.silhouette === 'twin' ? 0.58 : 0.18,
      envMapIntensity: 1.1,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: skin.collar || skin.accent,
      roughness: 0.2,
      metalness: 0.18,
      envMapIntensity: 1.05,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: skin.trim,
      roughness: 0.2,
      metalness: 0.65,
      emissive: 0x4a2600,
      emissiveIntensity: 0.2,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: skin.gem,
      emissive: skin.gem,
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.2,
    });
    const wheelMat = new THREE.MeshStandardMaterial({
      color: skin.wheel || 0x1e74f5,
      roughness: 0.2,
      metalness: 0.15,
      envMapIntensity: 1.0,
    });

    // Chunky glossy Pixar belly profile (matches video f_15 / f_21 / f_28 silhouette!)
    const bellyPts = [
      new THREE.Vector2(0.01, -1.08),
      new THREE.Vector2(0.68, -1.02),
      new THREE.Vector2(0.92, -0.52),
      new THREE.Vector2(0.9, 0.12),
      new THREE.Vector2(0.72, 0.56),
      new THREE.Vector2(0.01, 0.56),
    ];
    const bellyGeo = new THREE.LatheGeometry(bellyPts, 32);
    bellyGeo.rotateX(-Math.PI / 2);
    const belly = new THREE.Mesh(bellyGeo, bodyMat);
    belly.castShadow = true;
    barrelPivot.add(belly);

    // Sculpted upper muzzle neck (iconic cobalt-blue neck with golden crown emblem!)
    if (skin.silhouette === 'twin') {
      // Twin Horus Dual Barrels!
      [-0.36, 0.36].forEach((bx) => {
        const subBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.05, 22), collarMat);
        subBarrel.rotation.x = Math.PI / 2;
        subBarrel.position.set(bx, 0.08, -0.82);
        subBarrel.castShadow = true;
        barrelPivot.add(subBarrel);

        const subLip = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.095, 10, 22), trimMat);
        subLip.position.set(bx, 0.08, -1.32);
        barrelPivot.add(subLip);

        const subBore = new THREE.Mesh(new THREE.CircleGeometry(0.28, 18), new THREE.MeshBasicMaterial({ color: 0x0b1026 }));
        subBore.position.set(bx, 0.08, -1.36);
        subBore.rotation.y = Math.PI;
        barrelPivot.add(subBore);
      });
    } else {
      const neckPts = [
        new THREE.Vector2(0.66, 0.46),
        new THREE.Vector2(0.61, 1.08),
        new THREE.Vector2(0.72, 1.24),
        new THREE.Vector2(0.72, 1.38),
        new THREE.Vector2(0.52, 1.38),
        new THREE.Vector2(0.45, 0.85),
        new THREE.Vector2(0.01, 0.85),
      ];
      const neckGeo = new THREE.LatheGeometry(neckPts, 32);
      neckGeo.rotateX(-Math.PI / 2);
      const neck = new THREE.Mesh(neckGeo, collarMat);
      neck.castShadow = true;
      barrelPivot.add(neck);

      const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 12, 28), trimMat);
      muzzleRing.position.z = -1.3;
      barrelPivot.add(muzzleRing);

      const bore = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: 0x0b1026 }));
      bore.position.z = -1.36;
      bore.rotation.y = Math.PI;
      barrelPivot.add(bore);
    }

    // Gleaming golden waist belt rings
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.1, 10, 26), trimMat);
    midRing.position.z = -0.48;
    barrelPivot.add(midRing);

    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 10, 24), trimMat);
    rearRing.position.z = 0.42;
    barrelPivot.add(rearRing);

    // Sculpted 3D Golden Royal Crown Crest right on top of the muzzle collar (signature video detail!)
    const crownShape = new THREE.Shape();
    crownShape.moveTo(-0.24, -0.15);
    crownShape.lineTo(-0.28, 0.12);
    crownShape.lineTo(-0.1, -0.02);
    crownShape.lineTo(0, 0.18);
    crownShape.lineTo(0.1, -0.02);
    crownShape.lineTo(0.28, 0.12);
    crownShape.lineTo(0.24, -0.15);
    crownShape.closePath();
    const crownGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 });
    crownGeo.center();
    const crownCrest = new THREE.Mesh(crownGeo, trimMat);
    crownCrest.position.set(0, 0.68, -0.84);
    crownCrest.rotation.x = -0.35;
    barrelPivot.add(crownCrest);

    // Distinct silhouette ornaments per Cannon!
    if (skin.silhouette === 'prism') {
      const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), gemMat);
      fin.scale.set(0.45, 1.2, 1.8);
      fin.position.set(0, 0.88, -0.08);
      barrelPivot.add(fin);
    } else if (skin.silhouette === 'solar') {
      const sunHalo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 10, 28), gemMat);
      sunHalo.position.z = -0.22;
      barrelPivot.add(sunHalo);
    } else if (skin.silhouette === 'anubis') {
      [-0.58, 0.58].forEach((px) => {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.78, 8), trimMat);
        prong.rotation.x = -Math.PI / 2;
        prong.position.set(px, 0.34, -1.06);
        barrelPivot.add(prong);
      });
      const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), gemMat);
      coreOrb.position.set(0, 0.86, -0.12);
      barrelPivot.add(coreOrb);
    } else if (skin.silhouette === 'twin') {
      [-0.86, 0.86].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.86), trimMat);
        wing.position.set(wx, 0.22, -0.35);
        wing.rotation.z = wx > 0 ? -0.35 : 0.35;
        barrelPivot.add(wing);
      });
    }

    // Visual Upgrade Power Glow Rings for high-level cannons (Lv 10+, Lv 25+, Lv 40+)!
    if (upgradeLevel >= 10) {
      const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 8, 24), gemMat);
      auraRing.position.z = -0.96;
      barrelPivot.add(auraRing);
    }

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), trimMat);
    pommel.position.z = 1.18;
    barrelPivot.add(pommel);

    // Bright 3D Muzzle Fire Flash (bursts bright orange-gold flame petals on firing like video #30/#34!)
    const muzzleFlash = new THREE.Group();
    muzzleFlash.position.set(0, 0, -1.48);
    muzzleFlash.visible = false;
    const flashMatOuter = new THREE.MeshBasicMaterial({ color: 0xff7a14, transparent: true, opacity: 0.92, depthWrite: false });
    const flashMatCore = new THREE.MeshBasicMaterial({ color: 0xfff599, transparent: true, opacity: 0.96, depthWrite: false });
    const mainCone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.18, 12), flashMatOuter);
    mainCone.rotation.x = -Math.PI / 2;
    mainCone.position.z = -0.52;
    muzzleFlash.add(mainCone);
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.88, 10), flashMatCore);
    innerCone.rotation.x = -Math.PI / 2;
    innerCone.position.z = -0.38;
    muzzleFlash.add(innerCone);
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI * 2) / 6;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 6), i % 2 === 0 ? flashMatOuter : flashMatCore);
      petal.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, -0.18);
      petal.rotation.z = ang - Math.PI / 2;
      muzzleFlash.add(petal);
    }
    barrelPivot.add(muzzleFlash);

    root.add(barrelPivot);

    // Chunky glossy Toy Carriage Wheels + Side Steering Handles (for the Egyptian Hero to grip!)
    [-0.96, 0.96].forEach((sideX) => {
      const wheel = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.24, 24), wheelMat);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.11, 10, 24), trimMat);
      tire.rotation.y = Math.PI / 2;
      wheel.add(tire);
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), trimMat);
      hub.position.x = sideX > 0 ? 0.12 : -0.12;
      wheel.add(hub);
      wheel.position.set(sideX, -0.42, 0.12);
      root.add(wheel);

      // Golden steering grip handle sticking out slightly rearward
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 10), trimMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(sideX * 0.92, 0.04, 0.54);
      root.add(grip);
    });

    // Decorative curved royal deck parapet frame at the base (matching video bottom rim!)
    const deckTrim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.1, 10, 28, Math.PI), trimMat);
    deckTrim.rotation.x = Math.PI / 2;
    deckTrim.rotation.z = Math.PI;
    deckTrim.position.set(0, -0.82, 0.25);
    root.add(deckTrim);

    return { root, barrelPivot, muzzleFlash, bodyMat, accentMat: collarMat, trimMat, gemMat };
  }

  // ==================== PIXAR 3D EGYPTIAN HERO HOLDING & AIMING THE CANNON! ====================
  createEgyptianHeroGroup(heroId = 'young_pharaoh') {
    const hero = HERO_CATALOG.find((h) => h.id === heroId) || HERO_CATALOG[0];
    const root = new THREE.Group();
    const bodyRig = new THREE.Group();
    root.add(bodyRig);

    const tunicMat = new THREE.MeshStandardMaterial({ color: hero.tunic, roughness: 0.32, metalness: 0.05 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: hero.scarf, roughness: 0.25, metalness: 0.12 });
    const goldMat = new THREE.MeshStandardMaterial({ color: hero.gold, roughness: 0.2, metalness: 0.65, emissive: 0x452200, emissiveIntensity: 0.2 });
    const skinMat = new THREE.MeshStandardMaterial({ color: hero.skin, roughness: 0.36, metalness: 0.02 });
    const gemMat = new THREE.MeshStandardMaterial({ color: hero.gem, emissive: hero.gem, emissiveIntensity: 0.65, roughness: 0.15 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1424, roughness: 0.35 });

    // Smooth Pixar Lathe Tunic Body
    const torsoPts = [
      new THREE.Vector2(0.01, -0.58),
      new THREE.Vector2(0.36, -0.58),
      new THREE.Vector2(0.32, -0.18),
      new THREE.Vector2(0.38, 0.26),
      new THREE.Vector2(0.28, 0.44),
      new THREE.Vector2(0.01, 0.44),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 20), tunicMat);
    torso.castShadow = true;
    bodyRig.add(torso);

    // Royal Egyptian Usekh Collar & Golden Waist Sash
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.085, 10, 22), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.35;
    bodyRig.add(collar);

    const collarGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), gemMat);
    collarGem.position.set(0, 0.32, -0.35);
    bodyRig.add(collarGem);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.16, 20), scarfMat);
    sash.position.y = -0.14;
    bodyRig.add(sash);

    // Head Group (Cute stylized Pixar proportions, slightly angled toward tower!)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.72, 0);
    bodyRig.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), skinMat);
    head.scale.set(1.0, 1.04, 0.96);
    head.castShadow = true;
    headGroup.add(head);

    // Stylized ears
    [-0.29, 0.29].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skinMat);
      ear.position.set(ex, 0.0, 0.02);
      headGroup.add(ear);
    });

    // Expressive eyes on front-facing side (-Z faces the target tower; slight turn shows side profile too!)
    [-0.11, 0.11].forEach((ex) => {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      eyeWhite.position.set(ex, 0.04, -0.26);
      headGroup.add(eyeWhite);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), darkMat);
      pupil.position.set(ex, 0.04, -0.31);
      headGroup.add(pupil);
    });

    // Distinct Egyptian Headgear per Hero (clearly recognizable from rear-3/4 view!)
    if (hero.headgear === 'nemes') {
      // Iconic Striped Gold & Cobalt Royal Pharaoh Nemes Headdress!
      const crownCap = new THREE.Mesh(new THREE.SphereGeometry(0.335, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), scarfMat);
      crownCap.position.y = 0.04;
      headGroup.add(crownCap);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 22), goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.11;
      headGroup.add(band);
      // Striped Nemes rear & side lappets (super readable from behind!)
      [-0.31, 0.31].forEach((fx) => {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.22), scarfMat);
        flap.position.set(fx, -0.1, 0.06);
        flap.rotation.z = fx > 0 ? -0.18 : 0.18;
        headGroup.add(flap);
        [-0.12, 0.02, 0.14].forEach((sy) => {
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.045, 0.235), goldMat);
          st.position.set(fx, -0.1 + sy, 0.06);
          st.rotation.z = fx > 0 ? -0.18 : 0.18;
          headGroup.add(st);
        });
      });
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 12), scarfMat);
      tail.position.set(0, -0.14, 0.28);
      tail.rotation.x = 0.35;
      headGroup.add(tail);
      const cobra = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
      cobra.position.set(0, 0.24, -0.28);
      headGroup.add(cobra);
    } else if (hero.headgear === 'goggles') {
      // Karnak Engineer Cap + Chunky Golden Brass Desert Goggles!
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), scarfMat);
      cap.position.y = 0.05;
      headGroup.add(cap);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.04, 8, 20), darkMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = 0.13;
      headGroup.add(strap);
      [-0.13, 0.13].forEach((gx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.032, 8, 16), goldMat);
        rim.position.set(gx, 0.16, -0.27);
        headGroup.add(rim);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), gemMat);
        lens.position.set(gx, 0.16, -0.28);
        lens.rotation.y = Math.PI;
        headGroup.add(lens);
      });
      // Flowing orange engineer neck scarf tail
      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.09), scarfMat);
      scarfTail.position.set(0.14, -0.34, 0.3);
      scarfTail.rotation.x = 0.42;
      headGroup.add(scarfTail);
    } else if (hero.headgear === 'hood') {
      // Nile Mage Luminous Turquoise Royal Hood + Floating Crystal Crown!
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.72), tunicMat);
      hood.position.set(0, 0.04, 0.03);
      headGroup.add(hood);
      const hoodTrim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 22), goldMat);
      hoodTrim.position.set(0, 0.04, -0.14);
      headGroup.add(hoodTrim);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 20), gemMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.42, 0.04);
      headGroup.add(halo);
    } else {
      // Desert Guardian Jackal Warrior Helm + Golden Twin Ears!
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), darkMat);
      helm.position.y = 0.04;
      headGroup.add(helm);
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 8, 20), goldMat);
      crest.rotation.x = Math.PI / 2;
      crest.position.y = 0.12;
      headGroup.add(crest);
      [-0.18, 0.18].forEach((jx) => {
        const jEar = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.38, 8), goldMat);
        jEar.position.set(jx, 0.42, 0.04);
        jEar.rotation.z = jx > 0 ? -0.16 : 0.16;
        headGroup.add(jEar);
      });
    }

    // Articulated Left & Right Arms reaching forward to grip the Cannon Carriage!
    const makeArm = (side) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.38, 0.26, -0.02);

      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), goldMat);
      armPivot.add(pauldron);

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.48, 12), skinMat);
      sleeve.rotation.x = Math.PI / 2;
      sleeve.position.set(side * 0.02, -0.04, -0.26);
      armPivot.add(sleeve);

      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.14, 12), goldMat);
      bracer.rotation.x = Math.PI / 2;
      bracer.position.set(side * 0.02, -0.04, -0.44);
      armPivot.add(bracer);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), skinMat);
      hand.position.set(side * 0.02, -0.04, -0.56);
      armPivot.add(hand);

      bodyRig.add(armPivot);
      return armPivot;
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    return { root, bodyRig, headGroup, leftArm, rightArm };
  }

  // ==================== V6 GIANT SPINNING OVERHEAD PROPELLER OBSTACLE (EXACT MATCH TO VIDEO f_15!) ====================
  createPropellerObstacleGroup(poleLength = 5.6, bladeSpan = 2.6) {
    const root = new THREE.Group();

    const poleMat = new THREE.MeshStandardMaterial({
      color: 0xffd226,
      roughness: 0.22,
      metalness: 0.42,
      emissive: 0x4f2e00,
      emissiveIntensity: 0.16,
    });
    const purpleMat = new THREE.MeshStandardMaterial({
      color: 0x991cf5,
      emissive: 0x2e065c,
      emissiveIntensity: 0.2,
      roughness: 0.22,
      metalness: 0.14,
    });
    const bladeYellowMat = new THREE.MeshStandardMaterial({
      color: 0xffe618,
      emissive: 0x5c4200,
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.12,
    });

    // Vertical golden hanging pole descending from top of viewport to hub
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, poleLength, 16), poleMat);
    pole.position.y = poleLength / 2;
    pole.castShadow = true;
    root.add(pole);

    // Purple decorative collar rings on golden pole (matching f_15!)
    [poleLength * 0.3, poleLength * 0.68].forEach((ry) => {
      const col = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 16), purpleMat);
      col.rotation.x = Math.PI / 2;
      col.position.y = ry;
      root.add(col);
    });

    // Spinning rotor assembly at (0, 0, 0)
    const rotor = new THREE.Group();
    root.add(rotor);

    // Central chunky royal hub (gold outer rim + purple core + gold crown stamp!)
    const hubRing = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.34, 24), poleMat);
    hubRing.rotation.x = Math.PI / 2;
    hubRing.castShadow = true;
    rotor.add(hubRing);

    const hubCore = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.39, 22), purpleMat);
    hubCore.rotation.x = Math.PI / 2;
    rotor.add(hubCore);

    const crownShape = new THREE.Shape();
    crownShape.moveTo(-0.2, -0.13);
    crownShape.lineTo(-0.24, 0.1);
    crownShape.lineTo(-0.08, -0.02);
    crownShape.lineTo(0, 0.15);
    crownShape.lineTo(0.08, -0.02);
    crownShape.lineTo(0.24, 0.1);
    crownShape.lineTo(0.2, -0.13);
    crownShape.closePath();
    const hubCrown = new THREE.Mesh(
      new THREE.ExtrudeGeometry(crownShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }),
      this.goldMat
    );
    hubCrown.geometry.center();
    hubCrown.position.z = 0.22;
    rotor.add(hubCrown);

    // Two chunky symmetrical yellow-and-purple rounded propeller blades!
    const singleBladeLen = bladeSpan;
    [-1, 1].forEach((dir) => {
      const bladeGroup = new THREE.Group();
      bladeGroup.rotation.z = dir > 0 ? 0 : Math.PI;

      // Purple neck collar joining hub
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.28, 14), purpleMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = 0.56;
      bladeGroup.add(collar);

      // Glossy tapered canary-yellow paddle body
      const bodyLen = singleBladeLen * 0.56;
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.22);
      shape.lineTo(bodyLen, -0.4);
      shape.lineTo(bodyLen, 0.4);
      shape.lineTo(0, 0.22);
      shape.closePath();
      const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
      bodyGeo.translate(0.65, 0, -0.1);
      const yellowPaddle = new THREE.Mesh(bodyGeo, bladeYellowMat);
      yellowPaddle.castShadow = true;
      bladeGroup.add(yellowPaddle);

      // Chunky royal purple rounded tip cap!
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 14), purpleMat);
      tipCap.scale.set(0.95, 1.0, 0.48);
      tipCap.position.set(0.65 + bodyLen + 0.16, 0, 0);
      tipCap.castShadow = true;
      bladeGroup.add(tipCap);

      rotor.add(bladeGroup);
    });

    return { root, rotor };
  }

  createSwingingHammerGroup(headRadius = 0.68, headLength = 2.0, armLength = 5.4) {
    const pivot = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, armLength, 14), this.goldMat);
    shaft.position.y = -armLength / 2;
    shaft.castShadow = true;
    pivot.add(shaft);

    const headGroup = new THREE.Group();
    headGroup.position.y = -armLength;

    const hl = headLength / 2;
    const pts = [
      new THREE.Vector2(0.01, -hl), new THREE.Vector2(headRadius * 0.85, -hl),
      new THREE.Vector2(headRadius, -hl + 0.18), new THREE.Vector2(headRadius * 1.04, 0),
      new THREE.Vector2(headRadius, hl - 0.18), new THREE.Vector2(headRadius * 0.85, hl),
      new THREE.Vector2(0.01, hl),
    ];
    const headGeo = new THREE.LatheGeometry(pts, 24);
    headGeo.rotateZ(Math.PI / 2);

    const headMesh = new THREE.Mesh(
      headGeo,
      new THREE.MeshStandardMaterial({ color: 0x7b18eb, roughness: 0.24, metalness: 0.14 })
    );
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    const crownShape = new THREE.Shape();
    crownShape.moveTo(-0.42, -0.26); crownShape.lineTo(-0.48, 0.18); crownShape.lineTo(-0.18, -0.02);
    crownShape.lineTo(0, 0.3); crownShape.lineTo(0.18, -0.02); crownShape.lineTo(0.48, 0.18); crownShape.lineTo(0.42, -0.26);
    crownShape.closePath();

    const crownGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
    crownGeo.center();
    const crownBadge = new THREE.Mesh(crownGeo, this.goldMat);
    crownBadge.position.set(0, 0, headRadius * 0.99);
    headGroup.add(crownBadge);

    [-hl + 0.12, hl - 0.12].forEach((xPos) => {
      const capRing = new THREE.Mesh(new THREE.TorusGeometry(headRadius * 0.95, 0.12, 10, 22), this.goldMat);
      capRing.rotation.y = Math.PI / 2;
      capRing.position.x = xPos;
      headGroup.add(capRing);
    });

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 14), this.goldMat);
    collar.position.y = headRadius * 0.92;
    headGroup.add(collar);
    pivot.add(headGroup);
    return { pivot, headGroup };
  }

  createMovingShieldMesh(w = 1.65, h = 1.05, d = 0.36) {
    const shape = makeRoundedRectShape(w - 0.16, h - 0.16, 0.2);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d - 0.12, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.08, bevelThickness: 0.06 });
    geo.center();
    const mesh = new THREE.Mesh(geo, this.goldMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), this.turquoiseGemMat);
    gem.position.z = d * 0.45;
    mesh.add(gem);
    return mesh;
  }

  // ==================== GLOSSY TOY-GRADE PROJECTILE ORBS & ROCKETS ====================
  createProjectileMesh(mode = 'sniper', radius = 0.29) {
    if (mode === 'rocket') {
      const rocket = new THREE.Group();
      const bodyPts = [
        new THREE.Vector2(0.01, -0.45), new THREE.Vector2(0.21, -0.42),
        new THREE.Vector2(0.26, -0.08), new THREE.Vector2(0.23, 0.32),
        new THREE.Vector2(0.14, 0.56), new THREE.Vector2(0.001, 0.78),
      ];
      const bodyGeo = new THREE.LatheGeometry(bodyPts, 22);
      bodyGeo.rotateX(Math.PI / 2);
      rocket.add(new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: 0xfff5de, roughness: 0.25, metalness: 0.1 })));

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.42, 18), new THREE.MeshStandardMaterial({ color: 0xeb173b, roughness: 0.22, metalness: 0.12 }));
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 0.56;
      rocket.add(nose);

      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.04, 8, 20), this.goldMat);
      ring1.position.z = 0.34;
      rocket.add(ring1);

      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.258, 0.18, 18), new THREE.MeshStandardMaterial({ color: 0xd91838, roughness: 0.24 }));
      stripe.rotation.x = Math.PI / 2;
      stripe.position.z = -0.1;
      rocket.add(stripe);

      const port = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), this.turquoiseGemMat);
      port.position.set(0, 0.21, 0.1);
      rocket.add(port);

      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.36), this.goldMat);
        fin.position.set(Math.cos(ang) * 0.28, Math.sin(ang) * 0.28, -0.28);
        fin.rotation.z = ang;
        rocket.add(fin);
      }

      const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 14), new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.88 }));
      flameOuter.rotation.x = -Math.PI / 2;
      flameOuter.position.z = -0.66;
      rocket.add(flameOuter);

      const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 12), new THREE.MeshBasicMaterial({ color: 0xfff59e }));
      flameCore.rotation.x = -Math.PI / 2;
      flameCore.position.z = -0.58;
      rocket.add(flameCore);
      return rocket;
    }

    const orb = new THREE.Group();
    const coreMat = new THREE.MeshStandardMaterial({
      map: this.getPharaohOrbCoreTexture(mode),
      roughness: mode === 'heavy' ? 0.32 : 0.14,
      metalness: mode === 'heavy' ? 0.38 : 0.14,
      emissive:
        mode === 'star' ? 0xd91898 : mode === 'split' ? 0x066e35 : mode === 'ricochet' ? 0x700c1e : mode === 'heavy' ? 0x101320 : 0x3b0c12,
      emissiveIntensity: mode === 'star' ? 0.65 : 0.22,
      envMapIntensity: 1.15,
    });

    const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 18), coreMat);
    coreMesh.castShadow = true;
    orb.add(coreMesh);

    if (mode === 'star') {
      orb.add(new THREE.Mesh(new THREE.TorusGeometry(radius * 1.14, radius * 0.11, 10, 22), this.goldMat));
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.14, radius * 0.1, 10, 22), this.goldMat);
      r2.rotation.y = Math.PI / 2;
      orb.add(r2);
      return orb;
    }

    if (mode === 'heavy' || mode === 'split' || mode === 'mega') {
      const eqBand = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, radius * 0.08, 10, 22), this.goldMat);
      eqBand.rotation.x = Math.PI / 2;
      orb.add(eqBand);
    }

    return orb;
  }
}

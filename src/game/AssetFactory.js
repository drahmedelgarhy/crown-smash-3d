import * as THREE from 'three';

export const PALETTE = {
  red: { main: '#e2122b', light: '#ff4257', dark: '#8c0516', band: '#ffd942' },
  purple: { main: '#7e1cf2', light: '#b362ff', dark: '#460894', band: '#ffe04a' },
  magenta: { main: '#e818c2', light: '#ff6ae2', dark: '#8c0674', band: '#ffe866' },
  yellow: { main: '#f59e00', light: '#ffd43b', dark: '#a65800', band: '#fff8d4' },
  blue: { main: '#1074f5', light: '#52b0ff', dark: '#073f9e', band: '#ffe454' },
  orange: { main: '#f55c06', light: '#ff9b3d', dark: '#a32e00', band: '#ffe866' },
  turquoise: { main: '#00aab5', light: '#45e5ee', dark: '#005e6b', band: '#ffe454' },
  green: { main: '#12b548', light: '#57e682', dark: '#076624', band: '#ffe65e' },
};

export const GLASS_COLORS = {
  emerald: { glass: 0x0ed66f, core: 0x80ffc4 },
  sapphire: { glass: 0x1298ff, core: 0x8fd8ff },
  ruby: { glass: 0xf51858, core: 0xff8cb0 },
  amber: { glass: 0xffa600, core: 0xffe07d },
  amethyst: { glass: 0xa82eff, core: 0xdeb0ff },
};

export const RUBBER_COLORS = {
  lime: { main: '#1ee858', light: '#7aff9e', dark: '#087d2b', hex: 0x1ee858 },
  hotpink: { main: '#ff2494', light: '#ff85c4', dark: '#940650', hex: 0xff2494 },
  cyan: { main: '#00d8ff', light: '#82f2ff', dark: '#006d8c', hex: 0x00d8ff },
  amber: { main: '#ffae00', light: '#ffe066', dark: '#9e5600', hex: 0xffae00 },
};

export function createStudioSoftboxEnv(renderer) {
  // Tiny 128x64 procedural dark-studio HDRI with crisp softbox highlights -> ZERO white wash + maximum glossy shine!
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 64);
  bg.addColorStop(0.0, '#1e3566');
  bg.addColorStop(0.45, '#121d38');
  bg.addColorStop(0.55, '#2a2016');
  bg.addColorStop(1.0, '#10141e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 64);

  // Warm key studio softbox (top right)
  const keyG = ctx.createRadialGradient(92, 16, 2, 92, 16, 24);
  keyG.addColorStop(0, '#ffffff');
  keyG.addColorStop(0.35, '#fff3cf');
  keyG.addColorStop(0.75, 'rgba(255,214,130,0.35)');
  keyG.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = keyG;
  ctx.fillRect(62, 0, 64, 42);

  // Cool sky fill softbox (top left)
  const fillG = ctx.createRadialGradient(28, 18, 2, 28, 18, 20);
  fillG.addColorStop(0, '#e8f8ff');
  fillG.addColorStop(0.5, 'rgba(130,218,255,0.45)');
  fillG.addColorStop(1, 'rgba(130,218,255,0)');
  ctx.fillStyle = fillG;
  ctx.fillRect(0, 0, 56, 40);

  // Crisp horizon rim strip for shiny cylinder edges
  ctx.fillStyle = 'rgba(255, 224, 150, 0.42)';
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
  { id: 'giza', nameAr: 'مدفع الجيزة الملكي', nameEn: 'Giza Royal', cost: 0, body: 0x1652d8, accent: 0xd91432, gem: 0x10dfd8, trim: 0xffc624 },
  { id: 'tut', nameAr: 'مدفع توت الذهبي 24K', nameEn: "Tut's 24K Gold", cost: 2000, body: 0xe8a80c, accent: 0x0b9652, gem: 0x1ef58a, trim: 0xffe875 },
  { id: 'crystal', nameAr: 'مدفع النيل الكريستالي', nameEn: 'Nile Crystal', cost: 3500, body: 0x0ab4c9, accent: 0x145ee8, gem: 0x8af8ff, trim: 0xdbe8ff },
  { id: 'ramses', nameAr: 'مدفع رمسيس البركاني', nameEn: 'Ramses Obsidian', cost: 5000, body: 0x1d1f30, accent: 0xe01638, gem: 0xff4526, trim: 0xffc41e },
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

    // High-FPS, rich-contrast MeshStandardMaterial suite (ZERO milky clearcoat wash!)
    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xffbe1c,
      roughness: 0.24,
      metalness: 0.65,
      emissive: 0x4a2600,
      emissiveIntensity: 0.22,
    });

    this.turquoiseGemMat = new THREE.MeshStandardMaterial({
      color: 0x00dce0,
      roughness: 0.16,
      metalness: 0.12,
      emissive: 0x007582,
      emissiveIntensity: 0.36,
    });

    this.emeraldGemMat = new THREE.MeshStandardMaterial({
      color: 0x10e06e,
      roughness: 0.16,
      metalness: 0.12,
      emissive: 0x056b30,
      emissiveIntensity: 0.38,
    });

    this.sandstoneCreamMat = new THREE.MeshStandardMaterial({
      color: 0xf4dca8,
      roughness: 0.42,
      metalness: 0.04,
    });

    // Rich Caramel-Mahogany Royal Table Materials (high foreground contrast like Royal Smash!)
    this.woodMat = new THREE.MeshStandardMaterial({
      map: this.getTableTopTexture(),
      roughness: 0.36,
      metalness: 0.06,
    });

    this.woodRimMat = new THREE.MeshStandardMaterial({
      color: 0x8c3a0c,
      roughness: 0.34,
      metalness: 0.08,
    });

    this.woodDarkMat = new THREE.MeshStandardMaterial({
      color: 0xa64812,
      roughness: 0.36,
      metalness: 0.08,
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
    const key = `orb_core_${variant}`;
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
    } else if (variant === 'split') {
      // Emerald & Gold Split Scarab Orb!
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#6effab'); g.addColorStop(0.5, '#0eb85c'); g.addColorStop(1, '#066132');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
    } else if (variant === 'ricochet') {
      // Crimson & Gold Falcon Bounce Orb!
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#ff8547'); g.addColorStop(0.5, '#e8223d'); g.addColorStop(1, '#8c0a22');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
    } else if (variant === 'heavy') {
      // Dark Chiseled Granite Heavy Orb!
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#6e768f'); g.addColorStop(0.5, '#3a4052'); g.addColorStop(1, '#1a1d29');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
    } else if (variant === 'infinity') {
      const cols = ['#ff2e6e', '#ffbe1a', '#16e089', '#1ca8ff', '#a845ff', '#ff2e6e'];
      const sw = 512 / cols.length;
      cols.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(i * sw, 0, sw + 2, 256); });
    } else {
      // Sleek Turquoise & Lapis Sniper Orb!
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#66fbff'); g.addColorStop(0.4, '#0cbec7'); g.addColorStop(0.75, '#0b78b5'); g.addColorStop(1, '#123b96');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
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
        roughness: 0.16,
        metalness: 0.1,
        envMapIntensity: 0.85,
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
        envMapIntensity: 0.9,
      });
      this.matCache.set(capMatKey, capMat);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.9, capH, 22), capMat);
    cap.position.y = hh - capH * 0.34;
    cap.castShadow = true;
    group.add(cap);

    return group;
  }

  // ==================== NEW CYCLE 2 (LV 11+): TRANSLUCENT CRYSTAL GLASS BLOCK ====================
  createGlassBlockMesh(w = 0.86, h = 0.82, d = 0.78, glassColorKey = 'sapphire') {
    const group = new THREE.Group();
    const pal = GLASS_COLORS[glassColorKey] || GLASS_COLORS.sapphire;

    const bevel = Math.min(w, h, d) * 0.12;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.1);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d - bevel * 2,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: bevel,
      bevelThickness: bevel,
    });
    geo.center();

    const glassMatKey = `gblk_mat_${glassColorKey}`;
    let glassMat = this.matCache.get(glassMatKey);
    if (!glassMat) {
      glassMat = new THREE.MeshStandardMaterial({
        color: pal.glass,
        emissive: pal.glass,
        emissiveIntensity: 0.24,
        roughness: 0.06,
        metalness: 0.22,
        transparent: true,
        opacity: 0.72,
        envMapIntensity: 1.45,
      });
      this.matCache.set(glassMatKey, glassMat);
    }
    const outer = new THREE.Mesh(geo, glassMat);
    outer.castShadow = true;
    outer.receiveShadow = true;
    group.add(outer);

    // Sparkling inner suspended jewel crystal core!
    const coreMat = new THREE.MeshStandardMaterial({
      color: pal.core,
      emissive: pal.core,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.1,
    });
    const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(w, h) * 0.26, 0), coreMat);
    group.add(innerCore);

    // Crisp gleaming white glass edge-highlight frame
    const edgeFrame = new THREE.Mesh(
      new THREE.TorusGeometry(Math.min(w, h) * 0.36, 0.028, 6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58 })
    );
    edgeFrame.rotation.z = Math.PI / 4;
    edgeFrame.position.z = d * 0.49;
    group.add(edgeFrame);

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

  createWoodenTableGroup(width, depth, thickness = 0.36, doubleDeck = false, isMoving = false) {
    const group = new THREE.Group();
    const makeDeck = (yOffset, w, d) => {
      const deckGroup = new THREE.Group();
      const bevel = 0.08;
      const shape = makeRoundedRectShape(w - bevel * 2, d - bevel * 2, 0.26);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness - bevel * 2, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: bevel, bevelThickness: bevel });
      geo.rotateX(Math.PI / 2);
      geo.center();

      const slab = new THREE.Mesh(geo, this.woodMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      deckGroup.add(slab);

      // Rich dark caramel-mahogany bevel border (or gleaming turquoise-gold hover trim for Moving Stages!)
      const rimShape = makeRoundedRectShape(w + 0.06, d + 0.06, 0.28);
      const holePath = makeRoundedRectShape(w - 0.14, d - 0.14, 0.2);
      rimShape.holes.push(holePath);
      const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: thickness * 0.42, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.025, bevelThickness: 0.025 });
      rimGeo.rotateX(Math.PI / 2);
      rimGeo.center();
      const rim = new THREE.Mesh(rimGeo, isMoving ? this.goldMat : this.woodRimMat);
      rim.position.y = -0.02;
      rim.receiveShadow = true;
      deckGroup.add(rim);

      if (isMoving) {
        // Luminous cyan energy bumper strip on the front edge so Moving Stage motion feels ultra-crisp!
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
    if (doubleDeck) group.add(makeDeck(-thickness - 0.18, width * 0.94, depth * 0.92));

    const pedTop = doubleDeck ? -thickness - 0.34 : -thickness;
    const pedXs = width >= 6.4 ? [-width * 0.27, width * 0.27] : [0];

    const pedPts = [
      new THREE.Vector2(0.01, -2.25), new THREE.Vector2(0.92, -2.25),
      new THREE.Vector2(0.82, -1.96), new THREE.Vector2(0.45, -1.52),
      new THREE.Vector2(0.36, -0.68), new THREE.Vector2(0.6, -0.22),
      new THREE.Vector2(0.72, 0), new THREE.Vector2(0.01, 0),
    ];
    const pedGeo = new THREE.LatheGeometry(pedPts, 20);

    pedXs.forEach((px) => {
      const ped = new THREE.Mesh(pedGeo, this.woodDarkMat);
      ped.position.set(px, pedTop, 0);
      ped.castShadow = true;
      ped.receiveShadow = true;
      group.add(ped);

      const ringTop = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.08, 10, 20), this.goldMat);
      ringTop.rotation.x = Math.PI / 2;
      ringTop.position.set(px, pedTop - 0.28, 0);
      group.add(ringTop);

      const bandMat = isMoving ? this.turquoiseGemMat : this.sandstoneCreamMat;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.22, 18), bandMat);
      band.position.set(px, pedTop - 1.56, 0);
      group.add(band);

      const ringLow = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.085, 10, 20), this.goldMat);
      ringLow.rotation.x = Math.PI / 2;
      ringLow.position.set(px, pedTop - 1.88, 0);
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

  // ==================== CUSTOMIZABLE PHARAOH CANNON (4 FORGE SKINS!) ====================
  createRoyalCannonGroup(skinId = 'giza') {
    const skin = CANNON_SKINS.find((s) => s.id === skinId) || CANNON_SKINS[0];
    const root = new THREE.Group();
    const barrelPivot = new THREE.Group();
    barrelPivot.name = 'barrelPivot';

    const barrelPts = [
      new THREE.Vector2(0.01, -1.12), new THREE.Vector2(0.74, -1.06),
      new THREE.Vector2(0.84, -0.5), new THREE.Vector2(0.77, 0.2),
      new THREE.Vector2(0.62, 0.96), new THREE.Vector2(0.76, 1.12),
      new THREE.Vector2(0.76, 1.28), new THREE.Vector2(0.55, 1.28),
      new THREE.Vector2(0.47, 0.82), new THREE.Vector2(0.01, 0.82),
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 36);
    barrelGeo.rotateX(-Math.PI / 2);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: skin.body,
      roughness: skinId === 'tut' ? 0.22 : 0.28,
      metalness: skinId === 'tut' ? 0.65 : 0.24,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: skin.accent,
      roughness: 0.28,
      metalness: 0.2,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: skin.trim,
      roughness: 0.24,
      metalness: 0.62,
      emissive: 0x3a2000,
      emissiveIntensity: 0.14,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: skin.gem,
      emissive: skin.gem,
      emissiveIntensity: 0.52,
      roughness: 0.14,
      metalness: 0.2,
    });

    const barrel = new THREE.Mesh(barrelGeo, bodyMat);
    barrel.castShadow = true;
    barrelPivot.add(barrel);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.83, 0.44, 24), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.z = 0.28;
    barrelPivot.add(band);

    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.125, 12, 28), trimMat);
    muzzleRing.position.z = -1.2;
    barrelPivot.add(muzzleRing);

    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 10, 24), trimMat);
    midRing.position.z = -0.35;
    barrelPivot.add(midRing);

    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.81, 0.085, 10, 24), trimMat);
    rearRing.position.z = 0.54;
    barrelPivot.add(rearRing);

    const topBezel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 20), trimMat);
    topBezel.rotation.x = Math.PI / 2;
    topBezel.position.set(0, 0.73, -0.52);
    barrelPivot.add(topBezel);

    const topGem = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), gemMat);
    topGem.scale.set(1, 0.62, 1.15);
    topGem.position.set(0, 0.75, -0.52);
    barrelPivot.add(topGem);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 14), trimMat);
    pommel.position.z = 1.22;
    barrelPivot.add(pommel);

    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.53, 20), new THREE.MeshBasicMaterial({ color: 0x0b1026 }));
    bore.position.z = -1.27;
    bore.rotation.y = Math.PI;
    barrelPivot.add(bore);

    root.add(barrelPivot);

    [-0.88, 0.88].forEach((sideX) => {
      const wheel = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.16, 22), this.woodMat);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.09, 10, 22), trimMat);
      tire.rotation.y = Math.PI / 2;
      wheel.add(tire);
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), gemMat);
      hub.position.x = sideX > 0 ? 0.08 : -0.08;
      wheel.add(hub);
      wheel.position.set(sideX, -0.45, 0.1);
      root.add(wheel);
    });

    return { root, barrelPivot, bodyMat, accentMat, trimMat, gemMat };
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
      new THREE.MeshStandardMaterial({ color: 0x7b18eb, roughness: 0.26, metalness: 0.14 })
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

  // ==================== SLEEK COMPACT 3D TACTICAL & BOOSTER ORBS ====================
  createProjectileMesh(mode = 'sniper', radius = 0.27) {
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
      roughness: mode === 'heavy' ? 0.36 : 0.18,
      metalness: mode === 'heavy' ? 0.38 : 0.22,
      emissive:
        mode === 'star' ? 0xc41888 : mode === 'split' ? 0x066e35 : mode === 'ricochet' ? 0x700c1e : mode === 'heavy' ? 0x101320 : 0x054659,
      emissiveIntensity: mode === 'star' ? 0.62 : 0.28,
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

    // Crisp sculpted gold armillary rings scaled tightly to the sleeker ball!
    const eqBand = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, radius * 0.09, 10, 22), this.goldMat);
    eqBand.rotation.x = Math.PI / 2;
    orb.add(eqBand);

    const merBand = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, radius * 0.08, 8, 22), this.goldMat);
    orb.add(merBand);

    const studGeo = new THREE.SphereGeometry(radius * 0.15, 8, 6);
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(([ax, ay, az]) => {
      const jewel = new THREE.Mesh(studGeo, mode === 'split' ? this.emeraldGemMat : mode === 'heavy' ? this.goldMat : this.turquoiseGemMat);
      jewel.position.set(ax * radius * 0.98, ay * radius * 0.98, az * radius * 0.98);
      orb.add(jewel);
    });

    return orb;
  }
}

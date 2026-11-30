import * as THREE from 'three';

export const PALETTE = {
  red: { main: '#e6243e', light: '#ff6479', dark: '#9e0d22', band: '#ffd94a' },
  blue: { main: '#1c69f5', light: '#5fa4ff', dark: '#0c3da3', band: '#ffe04d' },
  turquoise: { main: '#0cb8b8', light: '#57f0eb', dark: '#05757a', band: '#ffe252' },
  yellow: { main: '#f5a800', light: '#ffde59', dark: '#ba6900', band: '#fff6d1' },
  purple: { main: '#822ef5', light: '#ba7aff', dark: '#4a0ea8', band: '#ffd940' },
  green: { main: '#1eb85c', light: '#66eb95', dark: '#0b7838', band: '#ffe457' },
  orange: { main: '#f26218', light: '#ffa557', dark: '#b33800', band: '#ffe76b' },
};

export const GLASS_COLORS = {
  emerald: { glass: 0x16e07b, core: 0x99ffd0 },
  sapphire: { glass: 0x1ea8ff, core: 0xa8e4ff },
  ruby: { glass: 0xff2965, core: 0xffadc6 },
  amber: { glass: 0xffb31a, core: 0xffe89e },
  amethyst: { glass: 0xb642ff, core: 0xe6b8ff },
};

export const CANNON_SKINS = [
  { id: 'giza', nameAr: 'مدفع الجيزة الملكي', nameEn: 'Giza Royal', cost: 0, body: 0x1652d8, accent: 0xd91838, gem: 0x10dfd8, trim: 0xffcb30 },
  { id: 'tut', nameAr: 'مدفع توت الذهبي 24K', nameEn: "Tut's 24K Gold", cost: 2000, body: 0xf0b516, accent: 0x0ea35c, gem: 0x1ef58a, trim: 0xfff08a },
  { id: 'crystal', nameAr: 'مدفع النيل الكريستالي', nameEn: 'Nile Crystal', cost: 3500, body: 0x0ec6d6, accent: 0x1b6ef5, gem: 0x99fbff, trim: 0xe6eefc },
  { id: 'ramses', nameAr: 'مدفع رمسيس البركاني', nameEn: 'Ramses Obsidian', cost: 5000, body: 0x1c1e2e, accent: 0xeb1c3e, gem: 0xff4526, trim: 0xffc824 },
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

    this.goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffcb30,
      roughness: 0.2,
      metalness: 0.78,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
      emissive: 0x3b2100,
      emissiveIntensity: 0.14,
    });

    this.turquoiseGemMat = new THREE.MeshPhysicalMaterial({
      color: 0x10dfd8,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      emissive: 0x056e75,
      emissiveIntensity: 0.35,
    });

    this.emeraldGemMat = new THREE.MeshPhysicalMaterial({
      color: 0x18e878,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      emissive: 0x066b32,
      emissiveIntensity: 0.4,
    });

    this.sandstoneCreamMat = new THREE.MeshStandardMaterial({
      color: 0xf7e3bc,
      roughness: 0.34,
      metalness: 0.05,
      envMapIntensity: 0.55,
    });

    this.woodMat = new THREE.MeshPhysicalMaterial({
      map: this.getTableTopTexture(),
      roughness: 0.3,
      metalness: 0.05,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.55,
    });

    this.woodDarkMat = new THREE.MeshStandardMaterial({
      color: 0xc28a4c,
      roughness: 0.38,
      metalness: 0.06,
      envMapIntensity: 0.55,
    });
  }

  getTableTopTexture() {
    if (this.texCache.has('table_egy')) return this.texCache.get('table_egy');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#d89b52');
    grad.addColorStop(0.5, '#f0be74');
    grad.addColorStop(1, '#cf8f48');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(138, 76, 20, 0.18)';
    ctx.lineWidth = 5;
    for (let y = 32; y < 512; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 64) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + y) * 3);
      }
      ctx.stroke();
    }

    ctx.fillStyle = '#0ea5ad';
    ctx.fillRect(0, 14, 512, 16);
    ctx.fillRect(0, 482, 512, 16);
    ctx.fillStyle = '#ffd036';
    ctx.fillRect(0, 30, 512, 8);
    ctx.fillRect(0, 474, 512, 8);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('table_egy', tex);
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

    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, pal.light);
    bg.addColorStop(0.18, pal.main);
    bg.addColorStop(0.82, pal.main);
    bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    const ribs = 16;
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const rx = i * step;
      const rg = ctx.createLinearGradient(rx, 0, rx + step, 0);
      rg.addColorStop(0, 'rgba(255,255,255,0.2)');
      rg.addColorStop(0.45, 'rgba(255,255,255,0.0)');
      rg.addColorStop(0.85, 'rgba(0,0,0,0.16)');
      rg.addColorStop(1, 'rgba(255,255,255,0.08)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, 64, step, 384);
    }

    const drawTrim = (yPos) => {
      const tg = ctx.createLinearGradient(0, yPos, 0, yPos + 42);
      tg.addColorStop(0, '#fff5a8');
      tg.addColorStop(0.45, '#ffc21a');
      tg.addColorStop(1, '#b86800');
      ctx.fillStyle = tg;
      ctx.fillRect(0, yPos, 512, 40);
      ctx.fillStyle = '#1546b8';
      for (let x = 0; x < 512; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, yPos + 40);
        ctx.lineTo(x + 16, yPos + 14);
        ctx.lineTo(x + 32, yPos + 40);
        ctx.closePath();
        ctx.fill();
      }
    };
    drawTrim(22);
    drawTrim(448);

    for (let i = 0; i < 4; i++) {
      const cx = i * 128 + 64;
      const cy = 256;
      if (i % 2 === 0) {
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 14;
        drawAnkh(ctx, cx, cy + 5, 118);
        ctx.strokeStyle = pal.band;
        ctx.lineWidth = 11;
        drawAnkh(ctx, cx, cy, 116);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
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

  // ==================== STANDARD EGYPTIAN PIECES ====================
  createCanisterMesh(radius, height, colorKey = 'turquoise') {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const bev = Math.min(r * 0.22, height * 0.14);

    const geoKey = `can_geo_${r.toFixed(2)}_${height.toFixed(2)}`;
    let bodyGeo = this.geoCache.get(geoKey);
    if (!bodyGeo) {
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r - bev, -hh),
        new THREE.Vector2(r, -hh + bev * 0.8),
        new THREE.Vector2(r * 1.04, -hh + bev * 1.5),
        new THREE.Vector2(r * 0.99, -hh + bev * 2.1),
        new THREE.Vector2(r * 1.02, 0),
        new THREE.Vector2(r * 0.99, hh - bev * 2.1),
        new THREE.Vector2(r * 1.04, hh - bev * 1.5),
        new THREE.Vector2(r, hh - bev * 0.8),
        new THREE.Vector2(r - bev, hh),
        new THREE.Vector2(0.001, hh),
      ];
      bodyGeo = new THREE.LatheGeometry(pts, 28);
      this.geoCache.set(geoKey, bodyGeo);
    }

    const matKey = `can_mat_${colorKey}`;
    let mat = this.matCache.get(matKey);
    if (!mat) {
      mat = new THREE.MeshPhysicalMaterial({
        map: this.getCanisterTexture(colorKey),
        roughness: 0.22,
        metalness: 0.06,
        clearcoat: 0.8,
        clearcoatRoughness: 0.12,
        envMapIntensity: 0.62,
      });
      this.matCache.set(matKey, mat);
    }

    const mesh = new THREE.Mesh(bodyGeo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.82, height * 0.065, 22), this.goldMat);
    cap.position.y = hh - height * 0.01;
    cap.castShadow = true;
    group.add(cap);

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
        bevelSegments: 3,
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

    const cleanMat = new THREE.MeshPhysicalMaterial({
      map: this.getPharaohStoneTexture(false),
      roughness: 0.26,
      metalness: 0.1,
      clearcoat: 0.45,
      envMapIntensity: 0.6,
    });
    const crackedMat = new THREE.MeshPhysicalMaterial({
      map: this.getPharaohStoneTexture(true),
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.2,
      envMapIntensity: 0.52,
    });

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

    const mat = new THREE.MeshPhysicalMaterial({
      map: this.getStaticWallTexture(),
      roughness: 0.32,
      metalness: 0.25,
      clearcoat: 0.4,
      envMapIntensity: 0.7,
    });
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

    const carvedStoneMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9b37c,
      roughness: 0.44,
      metalness: 0.08,
      clearcoat: 0.22,
      envMapIntensity: 0.55,
    });
    const darkStoneMat = new THREE.MeshPhysicalMaterial({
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
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 20), this.goldMat);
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
    const lapisMat = new THREE.MeshPhysicalMaterial({ color: 0x1652d8, roughness: 0.22, clearcoat: 0.88 });
    const nemesBack = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.12, 0.96, 8), lapisMat);
    nemesBack.position.set(0, 3.68, -0.34);
    root.add(nemesBack);

    const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 12, 24), this.goldMat);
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

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 14), this.goldMat);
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

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 12, 24), this.goldMat);
      wpGroup.add(bezel);

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshPhysicalMaterial({
          color: 0xff2266,
          emissive: 0xff1144,
          emissiveIntensity: 0.9,
          roughness: 0.08,
          clearcoat: 1.0,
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

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: pal.glass,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.76,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      emissive: pal.glass,
      emissiveIntensity: 0.16,
      envMapIntensity: 1.1,
    });
    const bottle = new THREE.Mesh(bottleGeo, glassMat);
    bottle.castShadow = true;
    group.add(bottle);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.68, r * 0.72, height * 0.44, 18),
      new THREE.MeshStandardMaterial({ color: pal.core, emissive: pal.glass, emissiveIntensity: 0.45, roughness: 0.15 })
    );
    core.position.y = -hh + height * 0.32;
    group.add(core);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.42, r * 0.075, 10, 22), this.goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -hh + height * 0.77;
    group.add(collar);

    const stopper = new THREE.Mesh(new THREE.SphereGeometry(r * 0.34, 16, 14), this.goldMat);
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
      geo = new THREE.LatheGeometry(pts, 24);
      this.geoCache.set(geoKey, geo);
    }
    let mat = this.matCache.get('pillar_mat');
    if (!mat) {
      mat = new THREE.MeshPhysicalMaterial({ map: this.getPillarTexture(), roughness: 0.34, metalness: 0.06, clearcoat: 0.25, envMapIntensity: 0.55 });
      this.matCache.set('pillar_mat', mat);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    [-hh + height * 0.11, hh - height * 0.16].forEach((yPos) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, r * 0.085, 10, 24), this.goldMat);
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
      mat = new THREE.MeshPhysicalMaterial({ map: this.getLintelTexture(), roughness: 0.32, metalness: 0.08, clearcoat: 0.3, envMapIntensity: 0.55 });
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
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel });
    geo.center();
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    uv.needsUpdate = true;

    let mat = this.matCache.get('gold_blk_mat');
    if (!mat) {
      mat = new THREE.MeshPhysicalMaterial({ map: this.getGoldBlockTexture(), roughness: 0.16, metalness: 0.82, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 0.95 });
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
      new THREE.MeshPhysicalMaterial({ color: 0x00e5ff, emissive: 0x0088cc, emissiveIntensity: 0.55, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.86, clearcoat: 1.0 })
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
    const geo = new THREE.LatheGeometry(pts, 28);
    const mat = new THREE.MeshPhysicalMaterial({ map: this.getTNTTexture(), roughness: 0.24, metalness: 0.1, clearcoat: 0.65, envMapIntensity: 0.58, emissive: 0x4a050b, emissiveIntensity: 0.25 });
    const barrel = new THREE.Mesh(geo, mat);
    barrel.rotation.y = Math.PI / 4;
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    group.add(barrel);

    [-hh * 0.62, hh * 0.62].forEach((yPos) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.08, 10, 28), this.goldMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = yPos;
      group.add(hoop);
    });

    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(r * 0.26, 1),
      new THREE.MeshStandardMaterial({ color: 0xffe44d, emissive: 0xff8800, emissiveIntensity: 1.35, roughness: 0.15 })
    );
    spark.position.y = hh + r * 0.16;
    group.add(spark);
    return group;
  }

  createWoodenTableGroup(width, depth, thickness = 0.36, doubleDeck = false) {
    const group = new THREE.Group();
    const makeDeck = (yOffset, w, d) => {
      const deckGroup = new THREE.Group();
      const bevel = 0.08;
      const shape = makeRoundedRectShape(w - bevel * 2, d - bevel * 2, 0.26);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness - bevel * 2, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: bevel, bevelThickness: bevel });
      geo.rotateX(Math.PI / 2);
      geo.center();

      const slab = new THREE.Mesh(geo, this.woodMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      deckGroup.add(slab);

      const rimShape = makeRoundedRectShape(w + 0.06, d + 0.06, 0.28);
      const holePath = makeRoundedRectShape(w - 0.14, d - 0.14, 0.2);
      rimShape.holes.push(holePath);
      const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: thickness * 0.38, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.025, bevelThickness: 0.025 });
      rimGeo.rotateX(Math.PI / 2);
      rimGeo.center();
      const rim = new THREE.Mesh(rimGeo, this.sandstoneCreamMat);
      rim.position.y = 0.02;
      rim.receiveShadow = true;
      deckGroup.add(rim);

      deckGroup.position.y = yOffset;
      return deckGroup;
    };

    group.add(makeDeck(-thickness / 2, width, depth));
    if (doubleDeck) group.add(makeDeck(-thickness - 0.18, width * 0.94, depth * 0.92));

    const pedTop = doubleDeck ? -thickness - 0.34 : -thickness;
    const pedPts = [
      new THREE.Vector2(0.01, -2.25), new THREE.Vector2(0.95, -2.25),
      new THREE.Vector2(0.84, -1.96), new THREE.Vector2(0.46, -1.52),
      new THREE.Vector2(0.36, -0.68), new THREE.Vector2(0.62, -0.22),
      new THREE.Vector2(0.74, 0), new THREE.Vector2(0.01, 0),
    ];
    const ped = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 28), this.woodDarkMat);
    ped.position.y = pedTop;
    ped.castShadow = true;
    ped.receiveShadow = true;
    group.add(ped);

    const ringTop = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 12, 28), this.goldMat);
    ringTop.rotation.x = Math.PI / 2;
    ringTop.position.y = pedTop - 0.28;
    group.add(ringTop);

    const turqBand = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.42, 0.24, 24), this.turquoiseGemMat);
    turqBand.position.y = pedTop - 0.56;
    group.add(turqBand);

    const ringLow = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.085, 12, 28), this.goldMat);
    ringLow.rotation.x = Math.PI / 2;
    ringLow.position.y = pedTop - 1.88;
    group.add(ringLow);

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

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: skin.body,
      roughness: skinId === 'tut' ? 0.16 : 0.2,
      metalness: skinId === 'tut' ? 0.82 : 0.22,
      clearcoat: 0.9,
      envMapIntensity: 0.78,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: skin.accent,
      roughness: 0.2,
      metalness: 0.18,
      clearcoat: 0.85,
      envMapIntensity: 0.72,
    });
    const trimMat = new THREE.MeshPhysicalMaterial({
      color: skin.trim,
      roughness: 0.18,
      metalness: 0.78,
      clearcoat: 0.65,
    });
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: skin.gem,
      emissive: skin.gem,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      clearcoat: 1.0,
    });

    const barrel = new THREE.Mesh(barrelGeo, bodyMat);
    barrel.castShadow = true;
    barrelPivot.add(barrel);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.83, 0.44, 32), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.z = 0.28;
    barrelPivot.add(band);

    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.125, 16, 36), trimMat);
    muzzleRing.position.z = -1.2;
    barrelPivot.add(muzzleRing);

    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 14, 32), trimMat);
    midRing.position.z = -0.35;
    barrelPivot.add(midRing);

    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.81, 0.085, 14, 32), trimMat);
    rearRing.position.z = 0.54;
    barrelPivot.add(rearRing);

    const topBezel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 12, 24), trimMat);
    topBezel.rotation.x = Math.PI / 2;
    topBezel.position.set(0, 0.73, -0.52);
    barrelPivot.add(topBezel);

    const topGem = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), gemMat);
    topGem.scale.set(1, 0.62, 1.15);
    topGem.position.set(0, 0.75, -0.52);
    barrelPivot.add(topGem);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 18), trimMat);
    pommel.position.z = 1.22;
    barrelPivot.add(pommel);

    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.53, 24), new THREE.MeshBasicMaterial({ color: 0x0b1026 }));
    bore.position.z = -1.27;
    bore.rotation.y = Math.PI;
    barrelPivot.add(bore);

    root.add(barrelPivot);

    [-0.88, 0.88].forEach((sideX) => {
      const wheel = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.16, 28), this.woodMat);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.09, 14, 28), trimMat);
      tire.rotation.y = Math.PI / 2;
      wheel.add(tire);
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), gemMat);
      hub.position.x = sideX > 0 ? 0.08 : -0.08;
      wheel.add(hub);
      wheel.position.set(sideX, -0.45, 0.1);
      root.add(wheel);
    });

    return { root, barrelPivot, bodyMat, accentMat, trimMat, gemMat };
  }

  createSwingingHammerGroup(headRadius = 0.68, headLength = 2.0, armLength = 5.4) {
    const pivot = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, armLength, 18), this.goldMat);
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
    const headGeo = new THREE.LatheGeometry(pts, 32);
    headGeo.rotateZ(Math.PI / 2);

    const headMesh = new THREE.Mesh(
      headGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x761fe8, roughness: 0.22, metalness: 0.12, clearcoat: 0.85, envMapIntensity: 0.68 })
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
      const capRing = new THREE.Mesh(new THREE.TorusGeometry(headRadius * 0.95, 0.12, 12, 28), this.goldMat);
      capRing.rotation.y = Math.PI / 2;
      capRing.position.x = xPos;
      headGroup.add(capRing);
    });

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 18), this.goldMat);
    collar.position.y = headRadius * 0.92;
    headGroup.add(collar);
    pivot.add(headGroup);
    return { pivot, headGroup };
  }

  createMovingShieldMesh(w = 1.65, h = 1.05, d = 0.36) {
    const shape = makeRoundedRectShape(w - 0.16, h - 0.16, 0.2);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d - 0.12, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.08, bevelThickness: 0.06 });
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
      const bodyGeo = new THREE.LatheGeometry(bodyPts, 28);
      bodyGeo.rotateX(Math.PI / 2);
      rocket.add(new THREE.Mesh(bodyGeo, new THREE.MeshPhysicalMaterial({ color: 0xfff5de, roughness: 0.18, clearcoat: 0.9 })));

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.42, 24), new THREE.MeshPhysicalMaterial({ color: 0xeb173b, roughness: 0.15, clearcoat: 1.0 }));
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 0.56;
      rocket.add(nose);

      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.04, 10, 24), this.goldMat);
      ring1.position.z = 0.34;
      rocket.add(ring1);

      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.258, 0.18, 24), new THREE.MeshPhysicalMaterial({ color: 0xd91838, roughness: 0.2, clearcoat: 0.8 }));
      stripe.rotation.x = Math.PI / 2;
      stripe.position.z = -0.1;
      rocket.add(stripe);

      const port = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), this.turquoiseGemMat);
      port.position.set(0, 0.21, 0.1);
      rocket.add(port);

      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.36), this.goldMat);
        fin.position.set(Math.cos(ang) * 0.28, Math.sin(ang) * 0.28, -0.28);
        fin.rotation.z = ang;
        rocket.add(fin);
      }

      const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 16), new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.88 }));
      flameOuter.rotation.x = -Math.PI / 2;
      flameOuter.position.z = -0.66;
      rocket.add(flameOuter);

      const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 14), new THREE.MeshBasicMaterial({ color: 0xfff59e }));
      flameCore.rotation.x = -Math.PI / 2;
      flameCore.position.z = -0.58;
      rocket.add(flameCore);
      return rocket;
    }

    const orb = new THREE.Group();
    const coreMat = new THREE.MeshPhysicalMaterial({
      map: this.getPharaohOrbCoreTexture(mode),
      roughness: mode === 'heavy' ? 0.38 : 0.12,
      metalness: mode === 'heavy' ? 0.35 : 0.14,
      clearcoat: mode === 'heavy' ? 0.35 : 1.0,
      clearcoatRoughness: 0.05,
      emissive:
        mode === 'star' ? 0xc41888 : mode === 'split' ? 0x066e35 : mode === 'ricochet' ? 0x700c1e : mode === 'heavy' ? 0x101320 : 0x054659,
      emissiveIntensity: mode === 'star' ? 0.6 : 0.26,
      envMapIntensity: 0.95,
    });

    const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 22), coreMat);
    coreMesh.castShadow = true;
    orb.add(coreMesh);

    if (mode === 'star') {
      orb.add(new THREE.Mesh(new THREE.TorusGeometry(radius * 1.14, radius * 0.11, 12, 28), this.goldMat));
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.14, radius * 0.1, 12, 28), this.goldMat);
      r2.rotation.y = Math.PI / 2;
      orb.add(r2);
      return orb;
    }

    // Crisp sculpted gold armillary rings scaled tightly to the sleeker ball!
    const eqBand = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, radius * 0.09, 12, 28), this.goldMat);
    eqBand.rotation.x = Math.PI / 2;
    orb.add(eqBand);

    const merBand = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, radius * 0.08, 10, 28), this.goldMat);
    orb.add(merBand);

    const studGeo = new THREE.SphereGeometry(radius * 0.15, 10, 8);
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(([ax, ay, az]) => {
      const jewel = new THREE.Mesh(studGeo, mode === 'split' ? this.emeraldGemMat : mode === 'heavy' ? this.goldMat : this.turquoiseGemMat);
      jewel.position.set(ax * radius * 0.98, ay * radius * 0.98, az * radius * 0.98);
      orb.add(jewel);
    });

    return orb;
  }
}

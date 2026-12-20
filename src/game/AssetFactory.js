import * as THREE from 'three';

export const PALETTE = {
  red: { main: '#e61436', light: '#ff6e84', dark: '#a60822', band: '#ffe652' },
  purple: { main: '#8a24f5', light: '#cc82ff', dark: '#520cb3', band: '#ffdf38' },
  purpleGold: { main: '#8a24f5', light: '#cc82ff', dark: '#520cb3', band: '#ffd824' },
  pink: { main: '#ff2b9d', light: '#ff8cd0', dark: '#b50c6b', band: '#fff080' },
  magenta: { main: '#ff24be', light: '#ff88df', dark: '#a80c7b', band: '#ffeb66' },
  yellow: { main: '#ffd014', light: '#fff27a', dark: '#d47f00', band: '#fffce0' },
  blue: { main: '#147bff', light: '#78caff', dark: '#0848c4', band: '#ffea54' },
  sky: { main: '#1ac8ff', light: '#99f0ff', dark: '#0a82c4', band: '#ffffff' },
  iceband: { main: '#40a8ff', light: '#b3e6ff', dark: '#1462b8', band: '#ffffff' },
  orange: { main: '#ff7d14', light: '#ffc85c', dark: '#c94800', band: '#fff078' },
  turquoise: { main: '#00d8eb', light: '#82faff', dark: '#007d96', band: '#ffeb5c' },
  green: { main: '#18db2c', light: '#84ff66', dark: '#0b8c18', band: '#ffeb66' },
  gold: { main: '#ffd018', light: '#fff488', dark: '#cc7a00', band: '#fffce0' },
  white: { main: '#f2f5ff', light: '#ffffff', dark: '#b8c4e0', band: '#ffe478' },
};

// Pure, vivid, candy-glossy OPAQUE jar colors (exact Video 1, 3 & 4 look: red, yellow, blue, sky, pink, green, orange, purple!)
export const GLASS_COLORS = {
  clear: { glass: 0x26d2ff, core: 0xc2f8ff, rim: 0xffffff, opacity: 0.42, hexStr: '#26d2ff' },
  sky: { glass: 0x1ac4ff, core: 0x99eeff, rim: 0xffffff, opacity: 1.0, hexStr: '#1ac4ff' },
  yellow: { glass: 0xffcf14, core: 0xfff078, rim: 0xfffce0, opacity: 1.0, hexStr: '#ffcf14' },
  sunshine: { glass: 0xffcf14, core: 0xfff078, rim: 0xfffce0, opacity: 1.0, hexStr: '#ffcf14' },
  red: { glass: 0xe61436, core: 0xff6e84, rim: 0xffe3ea, opacity: 1.0, hexStr: '#e61436' },
  ruby: { glass: 0xe61436, core: 0xff6e84, rim: 0xffe3ea, opacity: 1.0, hexStr: '#e61436' },
  blue: { glass: 0x1478ff, core: 0x78c8ff, rim: 0xe6f4ff, opacity: 1.0, hexStr: '#1478ff' },
  sapphire: { glass: 0x1478ff, core: 0x78c8ff, rim: 0xe6f4ff, opacity: 1.0, hexStr: '#1478ff' },
  green: { glass: 0x14d43a, core: 0x78ff8f, rim: 0xe0ffeb, opacity: 1.0, hexStr: '#14d43a' },
  emerald: { glass: 0x14d43a, core: 0x78ff8f, rim: 0xe0ffeb, opacity: 1.0, hexStr: '#14d43a' },
  pink: { glass: 0xff289a, core: 0xff8ed0, rim: 0xffe8f6, opacity: 1.0, hexStr: '#ff289a' },
  amber: { glass: 0xff7814, core: 0xffc654, rim: 0xfff3d4, opacity: 1.0, hexStr: '#ff7814' },
  orange: { glass: 0xff7814, core: 0xffc654, rim: 0xfff3d4, opacity: 1.0, hexStr: '#ff7814' },
  amethyst: { glass: 0x8a24f5, core: 0xd896ff, rim: 0xf5e3ff, opacity: 1.0, hexStr: '#8a24f5' },
  purple: { glass: 0x8a24f5, core: 0xd896ff, rim: 0xf5e3ff, opacity: 1.0, hexStr: '#8a24f5' },
};

export const RUBBER_COLORS = {
  lime: { main: '#16c93e', light: '#75ff8f', dark: '#067322', hex: 0x16c93e },
  hotpink: { main: '#f01880', light: '#ff7ec0', dark: '#94054b', hex: 0xf01880 },
  cyan: { main: '#08b4ed', light: '#78ecff', dark: '#04658c', hex: 0x08b4ed },
  amber: { main: '#f28c00', light: '#ffd452', dark: '#a34d00', hex: 0xf28c00 },
};

export function createStudioSoftboxEnv(renderer) {
  // High-contrast Pixar studio HDRI: rich azure sky & warm sandstone bounce + razor-sharp white specular lamps
  // Gives crystal-clear glass reflections & glossy bevel glints WITHOUT washing saturated colors into pale pastel!
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 64);
  bg.addColorStop(0.0, '#1854a8');
  bg.addColorStop(0.42, '#4888d4');
  bg.addColorStop(0.54, '#8a693d');
  bg.addColorStop(1.0, '#2c5c38');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 64);

  // Compact crisp white studio key softbox (top right -> sparkling pinpoint highlight on clearcoat & glass!)
  const keyG = ctx.createRadialGradient(92, 15, 2, 92, 15, 19);
  keyG.addColorStop(0, '#ffffff');
  keyG.addColorStop(0.45, '#fff8db');
  keyG.addColorStop(0.8, 'rgba(255,226,148,0.35)');
  keyG.addColorStop(1, 'rgba(255,226,148,0)');
  ctx.fillStyle = keyG;
  ctx.fillRect(68, 0, 48, 36);

  // Secondary cool sky rim softbox (top left)
  const fillG = ctx.createRadialGradient(28, 17, 1, 28, 17, 16);
  fillG.addColorStop(0, '#ffffff');
  fillG.addColorStop(0.5, 'rgba(156,232,255,0.48)');
  fillG.addColorStop(1, 'rgba(156,232,255,0)');
  ctx.fillStyle = fillG;
  ctx.fillRect(8, 0, 40, 36);

  // Crisp subtle horizon reflection band for curved bottles & golden rims
  ctx.fillStyle = 'rgba(255, 248, 220, 0.55)';
  ctx.fillRect(0, 30, 128, 2);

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
    body: 0x1644b8,
    collar: 0x1c62eb,
    accent: 0xffc824,
    gem: 0xff2244,
    trim: 0xffcf2e,
    wheel: 0x1a56d6,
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

    // True 3D Pixar PBR Materials (rich jewel saturation + crisp specular highlights, ZERO milky washout!)
    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xffb400,
      metalness: 0.72,
      roughness: 0.24,
      emissive: 0x3b1800,
      emissiveIntensity: 0.14,
      envMapIntensity: 1.05,
    });

    this.turquoiseGemMat = new THREE.MeshStandardMaterial({
      color: 0x06c8f5,
      metalness: 0.05,
      roughness: 0.08,
      emissive: 0x004c6e,
      emissiveIntensity: 0.16,
      envMapIntensity: 1.15,
    });

    this.emeraldGemMat = new THREE.MeshStandardMaterial({
      color: 0x08cc52,
      metalness: 0.05,
      roughness: 0.09,
      emissive: 0x034a1e,
      emissiveIntensity: 0.16,
      envMapIntensity: 1.15,
    });

    this.sandstoneCreamMat = new THREE.MeshStandardMaterial({
      color: 0xebd09b,
      metalness: 0.04,
      roughness: 0.52,
      envMapIntensity: 0.65,
    });

    // Crisp 60ms white flash material on impact (zero allocation!)
    this.hitFlashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Rich Glossy Lacquered Caramel-Wood Royal Table Materials (preserving authentic warm wood!)
    this.woodMat = new THREE.MeshStandardMaterial({
      map: this.getTableTopTexture(),
      metalness: 0.05,
      roughness: 0.3,
      envMapIntensity: 0.75,
    });

    this.woodRimMat = new THREE.MeshStandardMaterial({
      color: 0xc24e0a,
      metalness: 0.08,
      roughness: 0.3,
      envMapIntensity: 0.8,
    });

    this.woodDarkMat = new THREE.MeshStandardMaterial({
      color: 0xa63e08,
      metalness: 0.06,
      roughness: 0.34,
      envMapIntensity: 0.75,
    });

    // Iconic Vibrant Glossy Royal Purple-and-Gold Table Materials
    this.purpleTableMat = new THREE.MeshStandardMaterial({
      color: 0x7c1eff,
      metalness: 0.1,
      roughness: 0.22,
      emissive: 0x240452,
      emissiveIntensity: 0.12,
      envMapIntensity: 1.0,
    });

    this.purpleLegMat = new THREE.MeshStandardMaterial({
      color: 0x6412d8,
      metalness: 0.12,
      roughness: 0.24,
      emissive: 0x1a033d,
      emissiveIntensity: 0.14,
      envMapIntensity: 1.3,
    });

    this.bakedShadowMat = new THREE.MeshBasicMaterial({
      color: 0x16240c,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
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
    const key = `cap_v9_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = PALETTE[colorKey] || PALETTE.red;
    const stripeCol = colorKey === 'yellow' ? '#e86800' : colorKey === 'orange' ? '#d92e14' : pal.dark;

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    const stripes = 16;
    const sw = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fffef7' : stripeCol;
      ctx.fillRect(i * sw, 0, sw + 1, 64);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, 50, 256, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(0, 0, 256, 12);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  getCanisterTexture(colorKey) {
    const key = `can_v9_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = PALETTE[colorKey] || PALETTE.yellow;

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Smooth, juicy Pixar honey/candy jar gradient (100% clean like f_21 & f_28 — zero wireframe clutter!)
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, pal.light);
    bg.addColorStop(0.18, pal.main);
    bg.addColorStop(0.78, pal.main);
    bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    // Soft rounded glass shoulder highlight & warm base bounce
    const sh = ctx.createLinearGradient(0, 18, 0, 62);
    sh.addColorStop(0, 'rgba(255,255,255,0.42)');
    sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 18, 256, 44);

    // Subtle vertical studio softbox sheen on front face (around uv.x = 0.44)
    const sheen = ctx.createLinearGradient(92, 0, 142, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(92, 24, 50, 204);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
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

    const matKey = `can_mat_v9_${colorKey}`;
    let mat = this.matCache.get(matKey);
    if (!mat) {
      const warmEm = colorKey === 'gold' ? 0x6e4500 : colorKey === 'orange' ? 0x5c2000 : 0x000000;
      mat = new THREE.MeshPhongMaterial({
        map: this.getCanisterTexture(colorKey),
        specular: 0xffffff,
        shininess: 85,
        emissive: warmEm,
        emissiveIntensity: warmEm ? 0.25 : 0,
      });
      this.matCache.set(matKey, mat);
    }

    const mesh = new THREE.Mesh(bodyGeo, mat);
    group.add(mesh);

    // Sculpted glossy gold neck collar ring!
    const collarGeoKey = `can_col_${r.toFixed(2)}`;
    let collarGeo = this.geoCache.get(collarGeoKey);
    if (!collarGeo) {
      collarGeo = new THREE.TorusGeometry(r * 0.85, Math.min(0.036, r * 0.1), 6, 16);
      collarGeo.rotateX(Math.PI / 2);
      this.geoCache.set(collarGeoKey, collarGeo);
    }
    const collar = new THREE.Mesh(collarGeo, this.goldMat);
    collar.position.y = hh - Math.min(0.14, height * 0.14);
    group.add(collar);

    // Iconic glossy candy-striped Royal jar lid!
    const capH = Math.min(0.15, Math.max(0.09, height * 0.13));
    const capMatKey = `cap_mat_v8_${colorKey}`;
    let capMat = this.matCache.get(capMatKey);
    if (!capMat) {
      capMat = new THREE.MeshPhongMaterial({
        map: this.getCanisterCapTexture(colorKey),
        specular: 0xffffff,
        shininess: 85,
      });
      this.matCache.set(capMatKey, capMat);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.9, capH, 16), capMat);
    cap.position.y = hh - capH * 0.34;
    group.add(cap);

    return group;
  }

  // ==================== V9 ASPECT-EXACT EMBOSSED CROWN BLOCKS & DOMINO BEAMS (Matches f_24 & f_28!) ====================
  getCrownBlockTexture(colorKey = 'orange', w = 0.72, h = 0.72, cracked = false) {
    const qw = Math.round(w * 20) / 20;
    const qh = Math.round(h * 20) / 20;
    const key = `crown_blk_v9_${colorKey}_${qw}_${qh}_${cracked ? 'c' : 'n'}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = PALETTE[colorKey] || PALETTE.orange;

    const pxPerUnit = 240;
    const cw = Math.max(128, Math.min(512, Math.round(qw * pxPerUnit)));
    const ch = Math.max(128, Math.min(640, Math.round(qh * pxPerUnit)));
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');

    // Rich glossy candy-toy block fill
    const bg = ctx.createLinearGradient(0, 0, cw * 0.25, ch);
    bg.addColorStop(0, pal.light);
    bg.addColorStop(0.2, pal.main);
    bg.addColorStop(0.84, pal.main);
    bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    // Soft outer cushion bevel highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, cw - 12, ch - 12);

    // Uniform recessed inner molded panel (exact border width regardless of tall/wide domino aspect!)
    const pad = Math.round(Math.min(cw, ch) * 0.145);
    const rad = Math.round(Math.min(cw, ch) * 0.11);
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    ctx.beginPath();
    ctx.roundRect(pad, pad, cw - pad * 2, ch - pad * 2, rad);
    ctx.fill();

    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(pad, pad, cw - pad * 2, ch - pad * 2, rad);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pad + 4, pad + 4, cw - pad * 2 - 8, ch - pad * 2 - 8, Math.max(6, rad - 3));
    ctx.stroke();

    // 1:1 Aspect-Locked Embossed Royal Crown dead-center (NEVER stretched on tall or wide dominoes!)
    if (colorKey === 'iceband') {
      // Vivid sky-blue horizontal wave stripe (ref Video 4 Lv 328)
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      const wy = ch * 0.5;
      ctx.moveTo(0, wy - ch * 0.14);
      for (let x = 0; x <= cw; x += cw / 8) {
        ctx.lineTo(x, wy - ch * 0.14 + Math.sin((x / cw) * Math.PI * 4) * ch * 0.06);
      }
      for (let x = cw; x >= 0; x -= cw / 8) {
        ctx.lineTo(x, wy + ch * 0.12 + Math.sin((x / cw) * Math.PI * 4) * ch * 0.06);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const stampSize = Math.min(cw, ch) * 0.42;
    const cx = cw / 2;
    const cy = ch / 2;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const isGoldEmblem = colorKey === 'purpleGold' || colorKey === 'white';
    ctx.fillStyle = isGoldEmblem ? 'rgba(90,50,0,0.28)' : 'rgba(0,0,0,0.22)';
    drawCrownPath(ctx, cx, cy + 3.5, stampSize);
    ctx.fill();

    ctx.fillStyle = colorKey === 'purpleGold' ? '#ffd824' : colorKey === 'white' ? '#ffd954' : pal.main;
    drawCrownPath(ctx, cx, cy, stampSize);
    ctx.fill();

    ctx.strokeStyle = isGoldEmblem ? '#a86400' : pal.dark;
    ctx.lineWidth = 4.5;
    drawCrownPath(ctx, cx, cy, stampSize);
    ctx.stroke();

    ctx.strokeStyle = isGoldEmblem ? 'rgba(255,255,230,0.75)' : 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 2;
    drawCrownPath(ctx, cx, cy - 1.5, stampSize * 0.94);
    ctx.stroke();
    ctx.restore();

    if (cracked) {
      ctx.strokeStyle = '#1c1028';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cw * 0.2, ch * 0.18);
      ctx.lineTo(cw * 0.48, ch * 0.48);
      ctx.lineTo(cw * 0.76, ch * 0.78);
      ctx.moveTo(cw * 0.48, ch * 0.48);
      ctx.lineTo(cw * 0.78, ch * 0.25);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  createCrownCubeMesh(w = 0.76, h = 0.76, d = 0.72, colorKey = 'orange') {
    const geoKey = `crwn_geo_v12_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.13;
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
      const norm = geo.attributes.normal;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(norm.getZ(i)) > 0.45) {
          uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
        } else {
          uv.setXY(i, 0.06, 0.5);
        }
      }
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }

    const qw = Math.round(w * 20) / 20;
    const qh = Math.round(h * 20) / 20;
    const warmEm = colorKey === 'yellow' ? 0x694200 : colorKey === 'blue' ? 0x08226e : colorKey === 'pink' ? 0x5c0834 : 0x000000;
    const cleanKey = `crwn_mat_v12_${colorKey}_${qw}_${qh}_n`;
    let cleanMat = this.matCache.get(cleanKey);
    if (!cleanMat) {
      cleanMat = new THREE.MeshStandardMaterial({
        map: this.getCrownBlockTexture(colorKey, w, h, false),
        metalness: 0.08,
        roughness: 0.18,
        emissive: warmEm,
        emissiveIntensity: warmEm ? 0.16 : 0,
        envMapIntensity: 1.35,
      });
      this.matCache.set(cleanKey, cleanMat);
    }

    const crackKey = `crwn_mat_v12_${colorKey}_${qw}_${qh}_c`;
    let crackedMat = this.matCache.get(crackKey);
    if (!crackedMat) {
      crackedMat = new THREE.MeshStandardMaterial({
        map: this.getCrownBlockTexture(colorKey, w, h, true),
        metalness: 0.06,
        roughness: 0.28,
        emissive: warmEm,
        emissiveIntensity: warmEm ? 0.14 : 0,
        envMapIntensity: 1.1,
      });
      this.matCache.set(crackKey, crackedMat);
    }

    const mesh = new THREE.Mesh(geo, cleanMat);
    mesh.userData.cleanMat = cleanMat;
    mesh.userData.crackedMat = crackedMat;
    return mesh;
  }

  // ==================== LUMINOUS CRYSTAL AQUA ICE CUBE (True 3D Glossy Glass Bevels!) ====================
  getIceBlockTexture() {
    if (this.texCache.has('ice_block_v12')) return this.texCache.get('ice_block_v12');
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 192;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 192);
    grad.addColorStop(0, '#88f4ff');
    grad.addColorStop(0.28, '#28ccff');
    grad.addColorStop(0.76, '#0d9eff');
    grad.addColorStop(1, '#0872eb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 192, 192);

    const inner = ctx.createLinearGradient(34, 0, 108, 0);
    inner.addColorStop(0, 'rgba(255,255,255,0)');
    inner.addColorStop(0.5, 'rgba(225,254,255,0.52)');
    inner.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = inner;
    ctx.fillRect(34, 14, 74, 164);

    const topGleam = ctx.createLinearGradient(0, 0, 0, 34);
    topGleam.addColorStop(0, 'rgba(255,255,255,0.86)');
    topGleam.addColorStop(1, 'rgba(240,254,255,0)');
    ctx.fillStyle = topGleam;
    ctx.fillRect(8, 6, 176, 28);

    ctx.strokeStyle = 'rgba(225, 252, 255, 0.85)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(8, 8, 176, 176, 20);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('ice_block_v12', tex);
    return tex;
  }

  createIceBlockMesh(w = 0.74, h = 0.74, d = 0.72) {
    const group = new THREE.Group();
    const geoKey = `ice_geo_v12_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.14;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.2);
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

    let mat = this.matCache.get('ice_blk_mat_v12');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getIceBlockTexture(),
        color: 0x70ecff,
        metalness: 0.04,
        roughness: 0.05,
        emissive: 0x0aa6ff,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.84,
        envMapIntensity: 1.8,
      });
      this.matCache.set('ice_blk_mat_v12', mat);
    }
    group.add(new THREE.Mesh(geo, mat));

    const coreMat = this.matCache.get('ice_core_v12') || (() => {
      const m = new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.65, depthWrite: false });
      this.matCache.set('ice_core_v12', m);
      return m;
    })();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(w, h, d) * 0.27, 0), coreMat);
    core.rotation.y = Math.PI / 4;
    group.add(core);
    return group;
  }

  // ==================== V9 ROYAL PURPLE FLEUR-DE-LIS DRUM & COBALT CROWN DRUM (Exact Match to f_21 & f_28!) ====================
  getRoyalDrumTexture(variant = 'blueCrown') {
    const key = `rdrum_tex_v9_${variant}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    const drawFleurDeLis = (cx, cy, sc) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.beginPath();
      // Center lily spear petal
      ctx.moveTo(0, -44);
      ctx.bezierCurveTo(14, -26, 13, -4, 5, 12);
      ctx.lineTo(-5, 12);
      ctx.bezierCurveTo(-13, -4, -14, -26, 0, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Left & right curled royal lily petals
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * 4, 8);
        ctx.bezierCurveTo(dir * 12, -16, dir * 38, -22, dir * 36, 0);
        ctx.bezierCurveTo(dir * 34, 15, dir * 18, 16, dir * 20, 4);
        ctx.bezierCurveTo(dir * 15, 14, dir * 8, 16, dir * 4, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // Horizontal tie bar + bottom flare
      ctx.beginPath();
      ctx.roundRect(-18, 10, 36, 9, 4);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-7, 19);
      ctx.lineTo(7, 19);
      ctx.lineTo(13, 35);
      ctx.lineTo(0, 42);
      ctx.lineTo(-13, 35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // With mesh.rotation.y = Math.PI on LatheGeometry, uv.x = 0.5 (x=256) faces +Z camera DEAD CENTER!
    // We also draw a second emblem on the exact opposite back face (x=0 & x=512) so tumbling drums look complete!
    const centers = [0, 256, 512];

    if (variant === 'purpleFleur') {
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, '#b54cff');
      bg.addColorStop(0.18, '#871df2');
      bg.addColorStop(0.82, '#6d10d4');
      bg.addColorStop(1, '#4b0799');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      // Crisp 24K golden top & bottom drum rims (exact to f_21!)
      const drawGoldRim = (ry) => {
        const rg = ctx.createLinearGradient(0, ry, 0, ry + 24);
        rg.addColorStop(0, '#fff7b2');
        rg.addColorStop(0.45, '#ffd01c');
        rg.addColorStop(1, '#b86200');
        ctx.fillStyle = rg;
        ctx.fillRect(0, ry, 512, 24);
      };
      drawGoldRim(6);
      drawGoldRim(226);

      centers.forEach((cx) => {
        ctx.fillStyle = 'rgba(28, 2, 64, 0.45)';
        ctx.strokeStyle = 'rgba(28, 2, 64, 0.45)';
        ctx.lineWidth = 5;
        drawFleurDeLis(cx, 133, 1.32);

        ctx.fillStyle = '#ffd829';
        ctx.strokeStyle = '#7a3800';
        ctx.lineWidth = 3.5;
        drawFleurDeLis(cx, 128, 1.32);
      });
    } else {
      // Iconic Periwinkle-Cobalt Blue Crown Drum/Cube (exact to f_21 & f_28!)
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, '#6aa0ff');
      bg.addColorStop(0.18, '#3b73f0');
      bg.addColorStop(0.84, '#2b5cd4');
      bg.addColorStop(1, '#1b3fa3');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, 8, 512, 14);

      centers.forEach((cx) => {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.fillStyle = '#122669';
        drawCrownPath(ctx, cx, 134, 96);
        ctx.fill();

        ctx.fillStyle = '#ffd826';
        ctx.strokeStyle = '#142a73';
        ctx.lineWidth = 7;
        drawCrownPath(ctx, cx, 128, 92);
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      });
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  createRoyalDrumMesh(radius = 0.34, height = 0.68, variant = 'blueCrown') {
    const geoKey = `rdrum_geo_v9_${radius.toFixed(2)}_${height.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const r = radius;
      const hh = height / 2;
      const b = Math.min(r * 0.2, height * 0.13);
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r - b, -hh),
        new THREE.Vector2(r, -hh + b),
        new THREE.Vector2(r * 1.02, 0),
        new THREE.Vector2(r, hh - b),
        new THREE.Vector2(r - b, hh),
        new THREE.Vector2(0.001, hh),
      ];
      geo = new THREE.LatheGeometry(pts, 20);
      // Rotate geometry by PI around Y so uv.x = 0.5 faces +Z camera dead-center with ZERO seam!
      geo.rotateY(Math.PI);
      this.geoCache.set(geoKey, geo);
    }

    const matKey = `rdrum_mat_v9_${variant}`;
    let mat = this.matCache.get(matKey);
    if (!mat) {
      mat = new THREE.MeshPhongMaterial({
        map: this.getRoyalDrumTexture(variant),
        specular: 0xe8f2ff,
        shininess: 72,
      });
      this.matCache.set(matKey, mat);
    }

    return new THREE.Mesh(geo, mat);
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

    const glassMatKey = `gblk_mat_v12_${glassColorKey}`;
    let glassMat = this.matCache.get(glassMatKey);
    if (!glassMat) {
      glassMat = new THREE.MeshStandardMaterial({
        color: pal.glass,
        metalness: 0.02,
        roughness: 0.05,
        emissive: pal.glass,
        emissiveIntensity: isClear ? 0.05 : 0.08,
        transparent: true,
        opacity: isClear ? 0.56 : 0.78,
        envMapIntensity: 1.45,
      });
      this.matCache.set(glassMatKey, glassMat);
    }
    const outer = new THREE.Mesh(geo, glassMat);
    group.add(outer);

    // Crisp specular white glass edge outline (sparkling crystal cube edges!)
    const rimMatKey = `gblk_rim_${glassColorKey}`;
    let rimMat = this.matCache.get(rimMatKey);
    if (!rimMat) {
      rimMat = new THREE.LineBasicMaterial({ color: pal.rim || 0xffffff, transparent: true, opacity: isClear ? 0.9 : 0.68 });
      this.matCache.set(rimMatKey, rimMat);
    }
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w * 0.94, h * 0.94, d * 0.94)), rimMat);
    group.add(edges);

    if (!isClear) {
      const coreMat = this.matCache.get(`gblk_core_v13_${glassColorKey}`) || (() => {
        const m = new THREE.MeshStandardMaterial({
          color: pal.glass,
          roughness: 0.12,
          emissive: pal.glass,
          emissiveIntensity: 0.12,
          envMapIntensity: 0.9,
        });
        this.matCache.set(`gblk_core_v13_${glassColorKey}`, m);
        return m;
      })();
      const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(w, h) * 0.26, 0), coreMat);
      group.add(innerCore);
    } else {
      const glint = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(w, h) * 0.55, Math.max(w, h) * 0.14),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.52, depthWrite: false })
      );
      glint.rotation.z = Math.PI / 4;
      glint.position.z = d * 0.48;
      group.add(glint);
    }

    return group;
  }

  // ==================== BOUNCY GLOSSY 3D RUBBER BLOCK & PINBALL BUMPER ====================
  getRubberTexture(colorKey = 'lime') {
    const key = `rubber_tex_v13_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = RUBBER_COLORS[colorKey] || RUBBER_COLORS.lime;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createRadialGradient(104, 92, 16, 128, 128, 165);
    grad.addColorStop(0, pal.light);
    grad.addColorStop(0.55, pal.main);
    grad.addColorStop(1, pal.dark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 14;
    ctx.strokeRect(16, 16, 224, 224);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(128, 128, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffe852';
    ctx.lineWidth = 11;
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
    const bevel = Math.min(w, h, d) * 0.18;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.45);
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

    const matKey = `rub_mat_v13_${colorKey}`;
    let mat = this.matCache.get(matKey);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getRubberTexture(colorKey),
        metalness: 0.03,
        roughness: 0.18,
        emissive: pal.hex,
        emissiveIntensity: 0.04,
        envMapIntensity: 0.82,
      });
      this.matCache.set(matKey, mat);
    }

    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    return group;
  }

  createRubberBumperMesh(radius = 0.42, height = 0.74, colorKey = 'hotpink') {
    const group = new THREE.Group();
    const pal = RUBBER_COLORS[colorKey] || RUBBER_COLORS.hotpink;

    const bodyKey = `rub_bump_v13_${colorKey}`;
    let bodyMat = this.matCache.get(bodyKey);
    if (!bodyMat) {
      bodyMat = new THREE.MeshStandardMaterial({
        color: pal.hex,
        metalness: 0.04,
        roughness: 0.16,
        emissive: pal.hex,
        emissiveIntensity: 0.05,
        envMapIntensity: 0.85,
      });
      this.matCache.set(bodyKey, bodyMat);
    }
    const whiteMat = this.matCache.get('rub_white_v13') || (() => {
      const m = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.16, envMapIntensity: 0.85 });
      this.matCache.set('rub_white_v13', m);
      return m;
    })();

    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 0.96, height, 20), bodyMat);
    group.add(core);

    const tire = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, radius * 0.27, 10, 20), whiteMat);
    tire.rotation.x = Math.PI / 2;
    group.add(tire);

    const ringTop = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.058, 8, 18), this.goldMat);
    ringTop.rotation.x = Math.PI / 2;
    ringTop.position.y = height * 0.42;
    group.add(ringTop);

    const stud = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.35, 14, 10), this.goldMat);
    stud.scale.set(1, 0.55, 1);
    stud.position.y = height * 0.5;
    group.add(stud);

    return group;
  }

  // ==================== INTERACTIVE GOLDEN GIFT BOX (Smash for Coins & Fireworks!) ====================
  createGiftBoxMesh(size = 0.76) {
    const group = new THREE.Group();
    let boxMat = this.matCache.get('gift_box_v8');
    if (!boxMat) {
      boxMat = new THREE.MeshPhongMaterial({
        color: 0xff1e56,
        specular: 0xffffff,
        shininess: 115,
        emissive: 0x6b0520,
        emissiveIntensity: 0.26,
      });
      this.matCache.set('gift_box_v8', boxMat);
    }
    const s = size;
    const cube = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), boxMat);
    group.add(cube);

    // Gleaming 24K golden wrapping ribbons on all 6 faces
    const ribA = new THREE.Mesh(new THREE.BoxGeometry(s + 0.05, s + 0.05, s * 0.22), this.goldMat);
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(s * 0.22, s + 0.05, s + 0.05), this.goldMat);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(s + 0.08, s * 0.2, s + 0.08), boxMat);
    lid.position.y = s * 0.42;
    group.add(ribA, ribB, lid);

    // Sculpted 3D twin golden ribbon bow loops on top!
    [-0.16, 0.16].forEach((bx) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.048, 6, 14), this.goldMat);
      loop.position.set(bx, s * 0.6, 0);
      loop.rotation.y = bx > 0 ? -0.35 : 0.35;
      group.add(loop);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), this.turquoiseGemMat);
    knot.position.y = s * 0.56;
    group.add(knot);

    return group;
  }

  createPharaohStoneMesh(w, h, d) {
    const geoKey = `pblk_v12_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.11;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.25);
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

    let cleanMat = this.matCache.get('pharaoh_clean_v12');
    if (!cleanMat) {
      cleanMat = new THREE.MeshStandardMaterial({
        map: this.getPharaohStoneTexture(false),
        metalness: 0.08,
        roughness: 0.24,
        envMapIntensity: 1.25,
      });
      this.matCache.set('pharaoh_clean_v12', cleanMat);
    }
    let crackedMat = this.matCache.get('pharaoh_cracked_v12');
    if (!crackedMat) {
      crackedMat = new THREE.MeshStandardMaterial({
        map: this.getPharaohStoneTexture(true),
        metalness: 0.06,
        roughness: 0.36,
        envMapIntensity: 1.0,
      });
      this.matCache.set('pharaoh_cracked_v12', crackedMat);
    }

    const mesh = new THREE.Mesh(geo, cleanMat);
    mesh.userData.cleanMat = cleanMat;
    mesh.userData.crackedMat = crackedMat;
    return mesh;
  }

  createStaticWallMesh(w, h, d) {
    const bevel = Math.min(0.07, Math.min(w, h, d) * 0.12);
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, 0.09);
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

    let mat = this.matCache.get('static_wall_v12');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getStaticWallTexture(),
        metalness: 0.08,
        roughness: 0.34,
        envMapIntensity: 1.12,
      });
      this.matCache.set('static_wall_v12', mat);
    }
    return new THREE.Mesh(geo, mat);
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
      new THREE.SphereGeometry(radius * 0.32, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe44d })
    );
    sunOrb.position.y = 0.44;
    group.add(sunOrb);

    return group;
  }

  // ==================== ORIGINAL MISSION MESH 3: PHARAOH GUARDIAN BOSS STATUE! ====================
  createBossStatueGroup(weakpointOffsets) {
    const root = new THREE.Group();

    const carvedStoneMat = new THREE.MeshPhongMaterial({ color: 0xedc78c, specular: 0xfff0cc, shininess: 45 });
    const darkStoneMat = new THREE.MeshPhongMaterial({ color: 0xc2935a, specular: 0xffe6b8, shininess: 38 });

    // Monumental Carved Sandstone & Gold Pedestal Altar
    const altar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 1.8), darkStoneMat);
    altar.position.y = 0.32;
    root.add(altar);

    const altarRim = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.14, 1.92), this.goldMat);
    altarRim.position.y = 0.66;
    root.add(altarRim);

    // Broad Armored Pharaoh Guardian Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.24, 2.25, 8), carvedStoneMat);
    torso.position.y = 1.82;
    root.add(torso);

    // Golden Breastplate Collar & Belt
    const collar = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.18, 8, 20), this.goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.7;
    root.add(collar);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.11, 8, 20), this.goldMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 1.02;
    root.add(belt);

    // Sculpted Golden Pharaoh Face (Cleanly IN FRONT of Nemes Hood!)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 14), this.goldMat);
    head.scale.set(0.96, 1.06, 0.96);
    head.position.set(0, 3.45, 0.22);
    root.add(head);

    // Royal Ceremonial Chin Beard
    const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.42, 10), this.goldMat);
    beard.position.set(0, 2.78, 0.72);
    beard.rotation.x = -0.18;
    root.add(beard);

    // Royal Lapis & Gold Nemes Headdress (Cleanly BEHIND Face!)
    const lapisMat = new THREE.MeshPhongMaterial({ color: 0x1b66ff, specular: 0xd9ecff, shininess: 95 });
    const nemesBack = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.12, 0.96, 8), lapisMat);
    nemesBack.position.set(0, 3.68, -0.34);
    root.add(nemesBack);

    const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 8, 18), this.goldMat);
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

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), this.goldMat);
      shoulder.position.set(sideX * 1.48, 2.48, 0.05);
      root.add(shoulder);
    });

    // Glowing Crimson-Gold Boss Eyes (Clearly visible on Golden Face!)
    [-0.23, 0.23].forEach((ex) => {
      const socket = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.11, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x101830 })
      );
      socket.position.set(ex, 3.5, 0.82);
      socket.rotation.z = ex < 0 ? -0.12 : 0.12;
      root.add(socket);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x00f5ff })
      );
      eye.position.set(ex, 3.5, 0.86);
      root.add(eye);
    });

    // Create pulsing targetable Weakpoint Crystal Gems!
    const weakpoints = weakpointOffsets.map((wp) => {
      const wpGroup = new THREE.Group();
      wpGroup.position.set(wp.x, wp.y, wp.z);

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 18), this.goldMat);
      wpGroup.add(bezel);

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshPhongMaterial({
          color: 0xff266e,
          specular: 0xffffff,
          shininess: 140,
          emissive: 0xff1144,
          emissiveIntensity: 0.72,
        })
      );
      wpGroup.add(gem);
      root.add(wpGroup);
      return { mesh: wpGroup, gem, pos: wp };
    });

    return { root, weakpoints };
  }

  getStripedLidTexture(colorKey = 'red') {
    const key = `striped_lid_v15_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = GLASS_COLORS[colorKey] || GLASS_COLORS.red;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    const stripes = 14;
    const sw = c.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? (pal.hexStr || '#e61436') : '#ffffff';
      ctx.fillRect(i * sw, 0, Math.ceil(sw), c.height);
    }
    const sh = ctx.createLinearGradient(0, 0, 0, c.height);
    sh.addColorStop(0, 'rgba(255,255,255,0.42)');
    sh.addColorStop(0.28, 'rgba(255,255,255,0)');
    sh.addColorStop(0.8, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    this.texCache.set(key, tex);
    return tex;
  }

  createGlassBottleMesh(radius, height, glassColorKey = 'red') {
    const group = new THREE.Group();
    const pal = GLASS_COLORS[glassColorKey] || GLASS_COLORS.red;
    const r = radius;
    const hh = height / 2;
    const bodyH = height * 0.84;

    // Thick smooth glossy solid jar body (rounded shoulder & flat grounded base — exact Videos 1, 3 & 4!)
    const geoKey = `opaque_jar_v15_${r.toFixed(2)}_${height.toFixed(2)}`;
    let jarGeo = this.geoCache.get(geoKey);
    if (!jarGeo) {
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r * 0.84, -hh),
        new THREE.Vector2(r * 0.96, -hh + bodyH * 0.06),
        new THREE.Vector2(r * 1.0, -hh + bodyH * 0.14),
        new THREE.Vector2(r * 1.0, -hh + bodyH * 0.86),
        new THREE.Vector2(r * 0.93, -hh + bodyH * 0.95),
        new THREE.Vector2(r * 0.78, -hh + bodyH),
        new THREE.Vector2(0.001, -hh + bodyH),
      ];
      jarGeo = new THREE.LatheGeometry(pts, 20);
      this.geoCache.set(geoKey, jarGeo);
    }

    // 100% OPAQUE pure candy-glossy fill (ZERO transparency — never bleeds background!)
    const bodyMatKey = `opaque_jar_mat_v15_${glassColorKey}`;
    let bodyMat = this.matCache.get(bodyMatKey);
    if (!bodyMat) {
      bodyMat = new THREE.MeshStandardMaterial({
        color: pal.glass,
        metalness: 0.02,
        roughness: 0.13,
        emissive: pal.glass,
        emissiveIntensity: 0.14,
        transparent: false,
        envMapIntensity: 1.15,
      });
      this.matCache.set(bodyMatKey, bodyMat);
    }
    group.add(new THREE.Mesh(jarGeo, bodyMat));

    // Crisp glossy white vertical highlight strip simulating thick coated glass sheen
    const gleamMat = this.matCache.get('opaque_jar_gleam_v15') || (() => {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
      this.matCache.set('opaque_jar_gleam_v15', m);
      return m;
    })();
    const gleamGeoKey = `jar_gleam_geo_${r.toFixed(2)}_${bodyH.toFixed(2)}`;
    let gleamGeo = this.geoCache.get(gleamGeoKey);
    if (!gleamGeo) {
      gleamGeo = new THREE.CapsuleGeometry(r * 0.085, Math.max(0.08, bodyH * 0.52), 3, 5);
      this.geoCache.set(gleamGeoKey, gleamGeo);
    }
    const gleam = new THREE.Mesh(gleamGeo, gleamMat);
    gleam.position.set(-r * 0.42, -hh + bodyH * 0.5, r * 0.88);
    group.add(gleam);

    // Scalloped candy-striped twist lid
    const lidH = Math.max(0.11, height * 0.16);
    const lidKey = `jar_lid_mat_v15_${glassColorKey}`;
    let lidMat = this.matCache.get(lidKey);
    if (!lidMat) {
      lidMat = new THREE.MeshStandardMaterial({
        map: this.getStripedLidTexture(glassColorKey),
        roughness: 0.22,
        metalness: 0.04,
        envMapIntensity: 0.9,
      });
      this.matCache.set(lidKey, lidMat);
    }
    const lidTopMat = this.matCache.get(`jar_lid_top_v15_${glassColorKey}`) || (() => {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05 });
      this.matCache.set(`jar_lid_top_v15_${glassColorKey}`, m);
      return m;
    })();
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.96, lidH, 16), [lidMat, lidTopMat, lidTopMat]);
    lid.position.y = -hh + bodyH + lidH * 0.42;
    group.add(lid);

    // Thin glossy gold neck collar
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, r * 0.05, 6, 16), this.goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -hh + bodyH - 0.01;
    group.add(rim);

    return group;
  }

  createPharaohPillarMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const geoKey = `pil_geo_v12_${r.toFixed(2)}_${height.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r * 1.22, -hh),
        new THREE.Vector2(r * 1.22, -hh + height * 0.09),
        new THREE.Vector2(r * 0.94, -hh + height * 0.16),
        new THREE.Vector2(r * 0.88, hh - height * 0.2),
        new THREE.Vector2(r * 1.18, hh - height * 0.1),
        new THREE.Vector2(r * 1.28, hh - height * 0.03),
        new THREE.Vector2(r * 1.18, hh),
        new THREE.Vector2(0.001, hh),
      ];
      geo = new THREE.LatheGeometry(pts, 20);
      this.geoCache.set(geoKey, geo);
    }
    let mat = this.matCache.get('pillar_mat_v15');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getPillarTexture(),
        color: 0xfff4e0,
        metalness: 0.02,
        roughness: 0.28,
        emissive: 0x4d3a1e,
        emissiveIntensity: 0.14,
        envMapIntensity: 1.0,
      });
      this.matCache.set('pillar_mat_v15', mat);
    }
    group.add(new THREE.Mesh(geo, mat));

    // Bright 24K Gold Egyptian Capital & Base Rings (exact sturdy cream marble column look!)
    [-hh + height * 0.09, hh - height * 0.17, hh - height * 0.05].forEach((yPos, idx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * (idx === 2 ? 1.2 : idx === 0 ? 1.12 : 0.98), r * 0.095, 8, 18), this.goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = yPos;
      group.add(ring);
    });
    return group;
  }

  createTempleLintelMesh(w, h, d) {
    const bevel = 0.055;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, 0.09);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
    geo.center();
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    uv.needsUpdate = true;

    let mat = this.matCache.get('lintel_mat_v15');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getLintelTexture(),
        color: 0xfff5e4,
        metalness: 0.04,
        roughness: 0.26,
        emissive: 0x453218,
        emissiveIntensity: 0.12,
        envMapIntensity: 1.0,
      });
      this.matCache.set('lintel_mat_v15', mat);
    }
    return new THREE.Mesh(geo, mat);
  }

  createGoldBlockMesh(w, h, d) {
    const bevel = Math.min(w, h, d) * 0.11;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.15);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
    geo.center();
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    uv.needsUpdate = true;

    let mat = this.matCache.get('gold_blk_v15');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getGoldBlockTexture(),
        color: 0xffdc36,
        metalness: 0.22,
        roughness: 0.18,
        emissive: 0x7a4e00,
        emissiveIntensity: 0.22,
        envMapIntensity: 1.25,
      });
      this.matCache.set('gold_blk_v15', mat);
    }
    return new THREE.Mesh(geo, mat);
  }

  getAcaciaWoodTexture(cracked = false) {
    const key = cracked ? 'acacia_wood_cracked_m1' : 'acacia_wood_clean_m1';
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#d87d32');
    grad.addColorStop(0.5, '#ba5e18');
    grad.addColorStop(1, '#8c3f0a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Warm Egyptian Acacia wood grain lines
    ctx.strokeStyle = 'rgba(64, 24, 4, 0.34)';
    ctx.lineWidth = 4;
    for (let y = 18; y < 248; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(84, y + 6, 172, y - 6, 256, y + 2);
      ctx.stroke();
    }

    // Bronze-gold corner brackets & rivets
    ctx.strokeStyle = '#ffcb47';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.strokeStyle = '#5c2400';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 228, 228);

    if (cracked) {
      ctx.strokeStyle = '#2d0e00';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(36, 40);
      ctx.lineTo(104, 112);
      ctx.lineTo(86, 146);
      ctx.lineTo(164, 214);
      ctx.moveTo(205, 56);
      ctx.lineTo(138, 122);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  createWoodBeamMesh(w, h, d) {
    const geoKey = `woodbeam_v12_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(0.055, Math.min(w, h, d) * 0.11);
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.2);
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

    let cleanMat = this.matCache.get('acacia_clean_mat_v12');
    if (!cleanMat) {
      cleanMat = new THREE.MeshStandardMaterial({
        map: this.getAcaciaWoodTexture(false),
        metalness: 0.05,
        roughness: 0.34,
        envMapIntensity: 1.05,
      });
      this.matCache.set('acacia_clean_mat_v12', cleanMat);
    }
    let crackedMat = this.matCache.get('acacia_cracked_mat_v12');
    if (!crackedMat) {
      crackedMat = new THREE.MeshStandardMaterial({
        map: this.getAcaciaWoodTexture(true),
        metalness: 0.04,
        roughness: 0.48,
        envMapIntensity: 0.85,
      });
      this.matCache.set('acacia_cracked_mat_v12', crackedMat);
    }

    const mesh = new THREE.Mesh(geo, cleanMat);
    mesh.userData.cleanMat = cleanMat;
    mesh.userData.crackedMat = crackedMat;
    return mesh;
  }

  createGoldenTargetMesh(w = 0.66, h = 0.66, d = 0.66) {
    const group = new THREE.Group();
    const core = this.createGoldBlockMesh(w, h, d);
    group.add(core);

    // Royal Blue & Emerald Pharaoh Medallion Inlay on front & back faces
    const inlayR = Math.min(w, h) * 0.23;
    const royalBlueMat = this.matCache.get('target_royal_blue_v12') || new THREE.MeshStandardMaterial({
      color: 0x125eff,
      metalness: 0.2,
      roughness: 0.16,
      emissive: 0x062066,
      emissiveIntensity: 0.22,
      envMapIntensity: 1.4,
    });
    this.matCache.set('target_royal_blue_v12', royalBlueMat);

    [-1, 1].forEach((dirZ) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(inlayR, inlayR * 0.24, 8, 18), royalBlueMat);
      ring.position.set(0, 0, dirZ * (d * 0.5 + 0.01));
      group.add(ring);

      const gem = new THREE.Mesh(new THREE.SphereGeometry(inlayR * 0.56, 12, 10), this.emeraldGemMat);
      gem.scale.set(1, 1, 0.45);
      gem.position.set(0, 0, dirZ * (d * 0.5 + 0.02));
      group.add(gem);
    });

    // Sculpted Pharaoh Crown Crest + Glowing Target Halo on top so Mandatory Objectives stand out immediately!
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.28, w * 0.34, 0.11, 14), this.goldMat);
    crownBase.position.y = h * 0.5 + 0.05;
    group.add(crownBase);

    const crownOrb = new THREE.Mesh(new THREE.OctahedronGeometry(w * 0.19, 0), this.emeraldGemMat);
    crownOrb.position.y = h * 0.5 + 0.2;
    crownOrb.name = 'targetCrest';
    group.add(crownOrb);

    const haloMat = this.matCache.get('target_halo_m1') || new THREE.MeshBasicMaterial({
      color: 0xffe44d,
      transparent: true,
      opacity: 0.85,
    });
    this.matCache.set('target_halo_m1', haloMat);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(w * 0.42, 0.032, 8, 22), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = h * 0.5 + 0.03;
    group.add(halo);

    return group;
  }

  createCrystalPrismMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(r * 1.75, height * 0.18, r * 1.75), this.goldMat);
    base.position.y = -hh + height * 0.09;
    group.add(base);

    let shaftMat = this.matCache.get('crystal_prism_v12');
    if (!shaftMat) {
      shaftMat = new THREE.MeshStandardMaterial({
        color: 0x20e4ff,
        metalness: 0.05,
        roughness: 0.06,
        emissive: 0x0088cc,
        emissiveIntensity: 0.32,
        transparent: true,
        opacity: 0.86,
        envMapIntensity: 1.9,
      });
      this.matCache.set('crystal_prism_v12', shaftMat);
    }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.82, height * 0.62, 4), shaftMat);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = -hh + height * 0.49;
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
    const geo = new THREE.LatheGeometry(pts, 18);
    let mat = this.matCache.get('tnt_mat_v12');
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getTNTTexture(),
        metalness: 0.08,
        roughness: 0.22,
        emissive: 0x5c0810,
        emissiveIntensity: 0.2,
        envMapIntensity: 1.35,
      });
      this.matCache.set('tnt_mat_v12', mat);
    }
    const barrel = new THREE.Mesh(geo, mat);
    barrel.rotation.y = Math.PI / 4;
    group.add(barrel);

    [-hh * 0.62, hh * 0.62].forEach((yPos) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.08, 6, 16), this.goldMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = yPos;
      group.add(hoop);
    });

    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(r * 0.26, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe44d })
    );
    spark.position.y = hh + r * 0.16;
    group.add(spark);
    return group;
  }

  createWoodenTableGroup(width, depth, thickness = 0.26, doubleDeck = false, isMoving = false, tableTheme = 'wood') {
    const group = new THREE.Group();
    const isPurple = tableTheme === 'purple';
    const isGold = tableTheme === 'gold';
    const isOasis = tableTheme === 'oasis';
    const isFortress = tableTheme === 'fortress';
    const isNile = tableTheme === 'nile';

    let topMat = this.woodMat;
    let rimMat = isMoving ? this.goldMat : this.sandstoneCreamMat;
    let legMat = this.woodMat;

    if (isPurple) {
      topMat = this.purpleTableMat;
      rimMat = this.goldMat;
      legMat = this.purpleLegMat;
    } else if (isGold) {
      topMat = this.goldMat;
      rimMat = this.woodRimMat;
      legMat = this.goldMat;
    } else if (isOasis) {
      topMat = this.matCache.get('table_oasis_top_v15') || new THREE.MeshStandardMaterial({ color: 0x18c994, roughness: 0.28, metalness: 0.06, envMapIntensity: 1.0 });
      this.matCache.set('table_oasis_top_v15', topMat);
      rimMat = this.goldMat;
      legMat = this.sandstoneCreamMat;
    } else if (isFortress) {
      topMat = this.matCache.get('table_fortress_top_v15') || new THREE.MeshStandardMaterial({ color: 0xe3a86b, roughness: 0.34, metalness: 0.04, envMapIntensity: 0.95 });
      this.matCache.set('table_fortress_top_v15', topMat);
      rimMat = this.goldMat;
      legMat = this.sandstoneCreamMat;
    } else if (isNile) {
      topMat = this.matCache.get('table_nile_top_v15') || new THREE.MeshStandardMaterial({ color: 0x2299ff, roughness: 0.22, metalness: 0.08, envMapIntensity: 1.1 });
      this.matCache.set('table_nile_top_v15', topMat);
      rimMat = this.goldMat;
      legMat = this.sandstoneCreamMat;
    }

    const makeDeck = (yOffset, w, d) => {
      const deckGroup = new THREE.Group();
      const bevel = Math.min(0.065, w * 0.07, d * 0.07);
      const cornerR = Math.min(0.22, w * 0.18, d * 0.18);
      const shape = makeRoundedRectShape(w - bevel * 2, d - bevel * 2, cornerR);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: Math.max(0.08, thickness - bevel * 2),
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      geo.rotateX(Math.PI / 2);
      geo.center();

      const slab = new THREE.Mesh(geo, topMat);
      deckGroup.add(slab);

      // Crisp inlaid cream/gold lower trim band along tabletop edge (exact Royal Smash f_21 & f_24 look!)
      const rimShape = makeRoundedRectShape(w + 0.03, d + 0.03, cornerR + 0.015);
      const holePath = makeRoundedRectShape(Math.max(0.2, w - 0.14), Math.max(0.2, d - 0.14), Math.max(0.08, cornerR - 0.04));
      rimShape.holes.push(holePath);
      const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
        depth: thickness * 0.34,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.018,
        bevelThickness: 0.018,
      });
      rimGeo.rotateX(Math.PI / 2);
      rimGeo.center();
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.y = -thickness * 0.22;
      deckGroup.add(rim);

      if (isMoving) {
        const glowStrip = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.84, 0.07, 0.08),
          new THREE.MeshBasicMaterial({ color: 0x00f5ff })
        );
        glowStrip.position.set(0, -0.02, d / 2 + 0.03);
        deckGroup.add(glowStrip);
      }

      deckGroup.position.y = yOffset;
      return deckGroup;
    };

    group.add(makeDeck(-thickness / 2, width, depth));
    if (doubleDeck) group.add(makeDeck(-thickness - 0.14, width * 0.94, depth * 0.92));

    const pedTop = doubleDeck ? -thickness - 0.28 : -thickness;
    const pedXs = width >= 6.6 ? [-width * 0.27, width * 0.27] : [0];
    const slimScale = width < 1.8 ? 0.78 : 1.0;

    // Slender, graceful Royal Smash tapered wooden pedestal column with flared foot (f_21 & f_24)
    const pedPts = [
      new THREE.Vector2(0.01, -2.22),
      new THREE.Vector2(0.56 * slimScale, -2.22),
      new THREE.Vector2(0.47 * slimScale, -1.96),
      new THREE.Vector2(0.36 * slimScale, -1.78),
      new THREE.Vector2(0.33 * slimScale, -1.25),
      new THREE.Vector2(0.24 * slimScale, -0.18),
      new THREE.Vector2(0.28 * slimScale, 0),
      new THREE.Vector2(0.01, 0),
    ];
    const pedGeo = new THREE.LatheGeometry(pedPts, 20);

    pedXs.forEach((px) => {
      const ped = new THREE.Mesh(pedGeo, legMat);
      ped.position.set(px, pedTop, 0);
      group.add(ped);

      // Single crisp cream/gold torus ring near the lower pedestal flare (exact f_21 / f_24 detail!)
      const collarMat = isMoving ? this.turquoiseGemMat : isPurple ? this.goldMat : this.sandstoneCreamMat;
      const ringLow = new THREE.Mesh(new THREE.TorusGeometry(0.38 * slimScale, 0.068 * slimScale, 10, 20), collarMat);
      ringLow.rotation.x = Math.PI / 2;
      ringLow.position.set(px, pedTop - 1.78, 0);
      group.add(ringLow);

      // Lightweight baked ground shadow ellipse
      const shad = new THREE.Mesh(new THREE.CircleGeometry(0.76 * slimScale, 16), this.bakedShadowMat);
      shad.rotation.x = -Math.PI / 2;
      shad.position.set(px, pedTop - 2.21, 0);
      group.add(shad);
    });

    return group;
  }

  // ==================== V15 ROUND PURPLE-GOLD TEMPLE TABLE (Videos 1 & 4 Lv 324/330!) ====================
  createRoundTempleTableGroup(radius = 2.65, thickness = 0.28) {
    const group = new THREE.Group();

    const deckMat = this.matCache.get('round_deck_cream_v15') || (() => {
      const m = new THREE.MeshStandardMaterial({
        color: 0xfff3dc,
        roughness: 0.26,
        metalness: 0.04,
        emissive: 0x453216,
        emissiveIntensity: 0.1,
        envMapIntensity: 0.95,
      });
      this.matCache.set('round_deck_cream_v15', m);
      return m;
    })();
    const rimPurpleMat = this.matCache.get('round_rim_purple_v15') || (() => {
      const m = new THREE.MeshStandardMaterial({
        color: 0x6f20cc,
        roughness: 0.22,
        metalness: 0.12,
        emissive: 0x260852,
        emissiveIntensity: 0.16,
        envMapIntensity: 1.2,
      });
      this.matCache.set('round_rim_purple_v15', m);
      return m;
    })();

    // Main circular purple rim slab (top flush at y = 0!)
    const rimGeoKey = `round_rim_${radius.toFixed(2)}_${thickness.toFixed(2)}`;
    let rimGeo = this.geoCache.get(rimGeoKey);
    if (!rimGeo) {
      rimGeo = new THREE.CylinderGeometry(radius, radius * 0.96, thickness, 36);
      this.geoCache.set(rimGeoKey, rimGeo);
    }
    const rimMesh = new THREE.Mesh(rimGeo, rimPurpleMat);
    rimMesh.position.y = -thickness / 2;
    group.add(rimMesh);

    // Warm cream marble inner deck inlaid cleanly on top
    const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.93, radius * 0.93, 0.04, 36), deckMat);
    topDeck.position.y = -0.018;
    group.add(topDeck);

    // Subtle inlaid golden solar ring on top surface
    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, 0.025, 6, 36), this.goldMat);
    sunRing.rotation.x = Math.PI / 2;
    sunRing.position.y = 0.002;
    group.add(sunRing);

    // Twin gleaming 24K gold bevel bands around perimeter
    [-0.03, -thickness + 0.04].forEach((ry) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(radius * (ry > -0.1 ? 0.985 : 0.96), 0.052, 8, 36), this.goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = ry;
      group.add(band);
    });

    // Flared royal purple pedestal beneath circular temple
    const pedPts = [
      new THREE.Vector2(0.01, -2.25),
      new THREE.Vector2(radius * 0.42, -2.25),
      new THREE.Vector2(radius * 0.34, -1.96),
      new THREE.Vector2(radius * 0.24, -1.65),
      new THREE.Vector2(radius * 0.21, -0.35),
      new THREE.Vector2(radius * 0.36, 0),
      new THREE.Vector2(0.01, 0),
    ];
    const pedGeo = new THREE.LatheGeometry(pedPts, 24);
    const ped = new THREE.Mesh(pedGeo, rimPurpleMat);
    ped.position.y = -thickness;
    group.add(ped);

    const footCollar = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.29, 0.068, 8, 24), this.goldMat);
    footCollar.rotation.x = Math.PI / 2;
    footCollar.position.y = -thickness - 1.82;
    group.add(footCollar);

    const shad = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.65, 24), this.bakedShadowMat);
    shad.rotation.x = -Math.PI / 2;
    shad.position.y = -thickness - 2.24;
    group.add(shad);

    return group;
  }

  // ==================== V15 ORIGINAL EGYPTIAN PHARAOH LION CUB CUBE (100% Original IP — zero pigs!) ====================
  getLionCubFaceTexture(colorKey = 'pink') {
    const key = `lion_cub_face_v15_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = PALETTE[colorKey] || PALETTE.pink;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, pal.light);
    bg.addColorStop(0.28, pal.main);
    bg.addColorStop(0.84, pal.main);
    bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    // Glossy inner border frame
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(10, 10, 236, 236, 26);
    ctx.stroke();

    // Soft golden lion mane scallop behind cub face
    ctx.fillStyle = '#ffbf1a';
    ctx.strokeStyle = '#9e5400';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rOuter = i % 2 === 0 ? 92 : 76;
      const x = 128 + Math.cos(a) * rOuter;
      const y = 136 + Math.sin(a) * rOuter;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute rounded cub ears
    [76, 180].forEach((ex) => {
      ctx.fillStyle = '#ffd966';
      ctx.beginPath();
      ctx.arc(ex, 80, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff98a8';
      ctx.beginPath();
      ctx.arc(ex, 80, 11, 0, Math.PI * 2);
      ctx.fill();
    });

    // Chubby golden cub face
    const faceG = ctx.createRadialGradient(118, 122, 12, 128, 138, 66);
    faceG.addColorStop(0, '#fff2ad');
    faceG.addColorStop(0.65, '#ffcf48');
    faceG.addColorStop(1, '#e89614');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.arc(128, 138, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny golden Pharaoh crown on forehead
    ctx.fillStyle = '#ffe866';
    ctx.strokeStyle = '#9c5800';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(100, 78);
    ctx.lineTo(108, 52);
    ctx.lineTo(128, 68);
    ctx.lineTo(148, 52);
    ctx.lineTo(156, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sparkling cartoon eyes
    [104, 152].forEach((ex) => {
      ctx.fillStyle = '#24140a';
      ctx.beginPath();
      ctx.ellipse(ex, 128, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 3.5, 123, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Rosy cheeks & creamy muzzle
    ctx.fillStyle = 'rgba(255,104,132,0.45)';
    ctx.beginPath(); ctx.ellipse(88, 146, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(168, 146, 12, 7, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#fff9df';
    ctx.beginPath(); ctx.ellipse(128, 154, 24, 18, 0, 0, Math.PI * 2); ctx.fill();

    // Heart nose & happy smile
    ctx.fillStyle = '#d9534f';
    ctx.beginPath();
    ctx.arc(128, 146, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5c2c0e';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 153);
    ctx.quadraticCurveTo(116, 166, 108, 158);
    ctx.moveTo(128, 153);
    ctx.quadraticCurveTo(140, 166, 148, 158);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  createLionCubCubeMesh(w = 0.72, h = 0.72, d = 0.7, colorKey = 'pink') {
    const geoKey = `lion_cub_geo_v15_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.13;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.25);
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
      const norm = geo.attributes.normal;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(norm.getZ(i)) > 0.45) {
          uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
        } else {
          uv.setXY(i, 0.04, 0.5);
        }
      }
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }

    const matKey = `lion_cub_mat_v15_${colorKey}`;
    let mat = this.matCache.get(matKey);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        map: this.getLionCubFaceTexture(colorKey),
        metalness: 0.05,
        roughness: 0.2,
        envMapIntensity: 1.15,
      });
      this.matCache.set(matKey, mat);
    }
    return new THREE.Mesh(geo, mat);
  }

  // ==================== V15 GLOSSY HOT-PINK SPHERE (Rainbow Cake separator, Video 4 Lv 330!) ====================
  createPinkSphereMesh(radius = 0.36) {
    const group = new THREE.Group();
    const geoKey = `pink_sph_geo_${radius.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      geo = new THREE.SphereGeometry(radius, 20, 16);
      this.geoCache.set(geoKey, geo);
    }
    const mat = this.matCache.get('pink_sph_mat_v15') || (() => {
      const m = new THREE.MeshStandardMaterial({
        color: 0xff2b9d,
        metalness: 0.08,
        roughness: 0.1,
        emissive: 0x6e043c,
        emissiveIntensity: 0.2,
        envMapIntensity: 1.5,
      });
      this.matCache.set('pink_sph_mat_v15', m);
      return m;
    })();
    group.add(new THREE.Mesh(geo, mat));

    // Crisp specular toy-gloss dot
    const dotMat = this.matCache.get('pink_sph_dot') || new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    this.matCache.set('pink_sph_dot', dotMat);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.2, 10), dotMat);
    dot.position.set(-radius * 0.34, radius * 0.36, radius * 0.86);
    dot.lookAt(-radius, radius * 1.2, radius * 2.5);
    group.add(dot);
    return group;
  }

  // ==================== V15 SPIRAL BOUNCY RUBBER PILLAR (Jenga Emerald Tower centerpiece, Video 4 Lv 329!) ====================
  getSpiralRubberTexture() {
    const key = 'spiral_rubber_tex_v15';
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ff2a9d';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#ff99d6';
    ctx.lineWidth = 34;
    for (let i = -256; i < 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = '#fff0fa';
    ctx.lineWidth = 10;
    for (let i = -256; i < 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i - 6, 0);
      ctx.lineTo(i + 250, 256);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    this.texCache.set(key, tex);
    return tex;
  }

  createSpiralRubberPillarMesh(radius = 0.38, height = 2.6) {
    const group = new THREE.Group();
    const mat = this.matCache.get('spiral_rubber_mat_v15') || (() => {
      const m = new THREE.MeshStandardMaterial({
        map: this.getSpiralRubberTexture(),
        roughness: 0.16,
        metalness: 0.08,
        emissive: 0x700642,
        emissiveIntensity: 0.22,
        envMapIntensity: 1.4,
      });
      this.matCache.set('spiral_rubber_mat_v15', m);
      return m;
    })();
    const capMat = this.matCache.get('spiral_cap_mat_v15') || (() => {
      const m = new THREE.MeshStandardMaterial({ color: 0x1ee6ff, roughness: 0.15, metalness: 0.3, envMapIntensity: 1.4 });
      this.matCache.set('spiral_cap_mat_v15', m);
      return m;
    })();

    const geo = new THREE.CylinderGeometry(radius, radius, height * 0.9, 20);
    group.add(new THREE.Mesh(geo, mat));

    [-height * 0.45, height * 0.45].forEach((cy) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, height * 0.08, 20), capMat);
      cap.position.y = cy;
      group.add(cap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.06, 0.045, 8, 20), this.goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = cy;
      group.add(ring);
    });
    return group;
  }

  // ==================== V16 SMOOTH ACACIA WOOD LOG CYLINDER (Jenga Emerald Tower, Video 4 Lv 329!) ====================
  getWoodLogTexture() {
    const key = 'wood_log_tex_v16';
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 192;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 192, 0);
    g.addColorStop(0, '#c25b14');
    g.addColorStop(0.28, '#f08a24');
    g.addColorStop(0.55, '#d96b18');
    g.addColorStop(0.85, '#b84f0e');
    g.addColorStop(1, '#c25b14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 192, 192);

    ctx.strokeStyle = 'rgba(92, 34, 6, 0.25)';
    ctx.lineWidth = 4;
    for (let x = 18; x < 185; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 6, 64, x - 6, 128, x + 2, 192);
      ctx.stroke();
    }
    // Crisp specular vertical highlight strip
    ctx.fillStyle = 'rgba(255, 240, 200, 0.26)';
    ctx.fillRect(42, 0, 18, 192);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  createWoodLogMesh(radius = 0.23, height = 0.78) {
    const group = new THREE.Group();
    const mat = this.matCache.get('wood_log_mat_v16') || (() => {
      const m = new THREE.MeshStandardMaterial({
        map: this.getWoodLogTexture(),
        roughness: 0.34,
        metalness: 0.04,
        envMapIntensity: 1.0,
      });
      this.matCache.set('wood_log_mat_v16', m);
      return m;
    })();
    const capMat = this.matCache.get('wood_log_cap_v16') || (() => {
      const m = new THREE.MeshStandardMaterial({
        color: 0xffc680,
        roughness: 0.45,
        metalness: 0.02,
      });
      this.matCache.set('wood_log_cap_v16', m);
      return m;
    })();
    const geoKey = `wood_log_geo_${radius.toFixed(2)}_${height.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      geo = new THREE.CylinderGeometry(radius, radius * 1.02, height, 18);
      this.geoCache.set(geoKey, geo);
    }
    group.add(new THREE.Mesh(geo, [mat, capMat, capMat]));
    [-height * 0.44, height * 0.44].forEach((ry) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, 0.022, 6, 18), capMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      group.add(ring);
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

  // ==================== 5 SCULPTED EVOLVING PHARAOH CANNONS (V8 4-TIER EVOLUTION + FAST GLOSSY PHONG!) ====================
  createRoyalCannonGroup(skinId = 'giza', upgradeLevel = 1) {
    const skin = CANNON_SKINS.find((s) => s.id === skinId) || CANNON_SKINS[0];
    const root = new THREE.Group();
    root.name = 'cannonPlinthRoot';

    // 1. Yaw Turntable Pivot (rotates carriage + wheels + barrel strictly around Y)
    const yawPivot = new THREE.Group();
    yawPivot.name = 'cannonYawPivot';
    root.add(yawPivot);

    // 2. Pitch Elevation Trunnion Pivot (rotates barrel strictly around X, independent of yaw & recoil)
    const pitchPivot = new THREE.Group();
    pitchPivot.name = 'cannonPitchPivot';
    yawPivot.add(pitchPivot);

    // 3. Dedicated Recoil Group (slides along local +Z barrel axis without touching yaw or pitch rotations)
    const recoilGroup = new THREE.Group();
    recoilGroup.name = 'cannonRecoilGroup';
    pitchPivot.add(recoilGroup);

    const matPrefix = `cannon_skin_v12_${skin.id}`;
    let bodyMat = this.matCache.get(`${matPrefix}_body`);
    if (!bodyMat) {
      bodyMat = new THREE.MeshStandardMaterial({
        color: skin.body,
        metalness: 0.24,
        roughness: 0.2,
        emissive: skin.body,
        emissiveIntensity: 0.08,
        envMapIntensity: 1.5,
      });
      this.matCache.set(`${matPrefix}_body`, bodyMat);
    }
    let collarMat = this.matCache.get(`${matPrefix}_collar`);
    if (!collarMat) {
      collarMat = new THREE.MeshStandardMaterial({
        color: skin.collar || skin.accent,
        metalness: 0.28,
        roughness: 0.16,
        emissive: skin.collar || skin.accent,
        emissiveIntensity: 0.06,
        envMapIntensity: 1.6,
      });
      this.matCache.set(`${matPrefix}_collar`, collarMat);
    }
    let trimMat = this.matCache.get(`${matPrefix}_trim`);
    if (!trimMat) {
      trimMat = new THREE.MeshStandardMaterial({
        color: skin.trim,
        metalness: 0.84,
        roughness: 0.18,
        emissive: 0x5c3000,
        emissiveIntensity: 0.16,
        envMapIntensity: 1.6,
      });
      this.matCache.set(`${matPrefix}_trim`, trimMat);
    }
    let gemMat = this.matCache.get(`${matPrefix}_gem`);
    if (!gemMat) {
      gemMat = new THREE.MeshStandardMaterial({
        color: skin.gem,
        metalness: 0.1,
        roughness: 0.08,
        emissive: skin.gem,
        emissiveIntensity: 0.52,
        envMapIntensity: 1.9,
      });
      this.matCache.set(`${matPrefix}_gem`, gemMat);
    }
    let wheelMat = this.matCache.get(`${matPrefix}_wheel`);
    if (!wheelMat) {
      wheelMat = new THREE.MeshStandardMaterial({
        color: skin.wheel || 0x1e74f5,
        metalness: 0.22,
        roughness: 0.22,
        envMapIntensity: 1.35,
      });
      this.matCache.set(`${matPrefix}_wheel`, wheelMat);
    }

    // Chunky glossy Pixar belly profile
    const bellyPts = [
      new THREE.Vector2(0.01, -1.08),
      new THREE.Vector2(0.68, -1.02),
      new THREE.Vector2(0.92, -0.52),
      new THREE.Vector2(0.9, 0.12),
      new THREE.Vector2(0.72, 0.56),
      new THREE.Vector2(0.01, 0.56),
    ];
    const bellyGeo = new THREE.LatheGeometry(bellyPts, 28);
    bellyGeo.rotateX(-Math.PI / 2);
    recoilGroup.add(new THREE.Mesh(bellyGeo, bodyMat));

    // Sculpted upper muzzle neck (extended slightly for crisp visual directionality during yaw/pitch aiming)
    if (skin.silhouette === 'twin') {
      [-0.36, 0.36].forEach((bx) => {
        const subBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.12, 18), collarMat);
        subBarrel.rotation.x = Math.PI / 2;
        subBarrel.position.set(bx, 0.08, -0.86);
        recoilGroup.add(subBarrel);

        const subLip = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.095, 8, 18), trimMat);
        subLip.position.set(bx, 0.08, -1.36);
        recoilGroup.add(subLip);

        const subBore = new THREE.Mesh(new THREE.CircleGeometry(0.28, 14), new THREE.MeshBasicMaterial({ color: 0x0b1026 }));
        subBore.position.set(bx, 0.08, -1.4);
        subBore.rotation.y = Math.PI;
        recoilGroup.add(subBore);
      });
    } else {
      const neckPts = [
        new THREE.Vector2(0.66, 0.46),
        new THREE.Vector2(0.61, 1.12),
        new THREE.Vector2(0.72, 1.28),
        new THREE.Vector2(0.72, 1.44),
        new THREE.Vector2(0.52, 1.44),
        new THREE.Vector2(0.45, 0.85),
        new THREE.Vector2(0.01, 0.85),
      ];
      const neckGeo = new THREE.LatheGeometry(neckPts, 28);
      neckGeo.rotateX(-Math.PI / 2);
      recoilGroup.add(new THREE.Mesh(neckGeo, collarMat));

      const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 12, 28), trimMat);
      muzzleRing.position.z = -1.35;
      recoilGroup.add(muzzleRing);

      const bore = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), new THREE.MeshBasicMaterial({ color: 0x0b1026 }));
      bore.position.z = -1.41;
      bore.rotation.y = Math.PI;
      recoilGroup.add(bore);
    }

    // Golden waist belt rings + top aiming dorsal spine so barrel rotation is unmistakable at every angle
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.095, 10, 32), trimMat);
    midRing.position.z = -0.48;
    recoilGroup.add(midRing);

    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.915, 0.055, 10, 32), trimMat);
    rearRing.position.z = 0.28;
    recoilGroup.add(rearRing);

    const dorsalSight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.86), trimMat);
    dorsalSight.position.set(0, 0.86, -0.22);
    recoilGroup.add(dorsalSight);

    // Sculpted 3D Winged-Gold & Ruby Dorsal Scarab Crest mounted cleanly atop barrel
    const wingCrest = new THREE.Group();
    wingCrest.position.set(0, 0.72, -0.78);
    wingCrest.rotation.x = -1.2;
    [-1, 1].forEach((side) => {
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, -0.06);
      wingShape.quadraticCurveTo(side * 0.34, 0.22, side * 0.56, -0.02);
      wingShape.quadraticCurveTo(side * 0.32, -0.14, 0, -0.1);
      wingShape.closePath();
      const wg = new THREE.ExtrudeGeometry(wingShape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
      wingCrest.add(new THREE.Mesh(wg, trimMat));
    });
    const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gemMat);
    crestGem.scale.set(0.95, 1.35, 0.55);
    crestGem.position.set(0, 0.02, 0.06);
    wingCrest.add(crestGem);
    recoilGroup.add(wingCrest);

    // Sculpted rear brass breech cap & grip handle crossbar attached to pitchPivot (physical anchor for Pharaoh Lion paws!)
    const handleBar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.066, 8, 20, Math.PI), trimMat);
    handleBar.rotation.x = -Math.PI * 0.5;
    handleBar.rotation.z = Math.PI;
    handleBar.position.set(0, 0.22, 0.8);
    pitchPivot.add(handleBar);

    const makeGripCollar = (x, y, z) => {
      const collar = new THREE.Mesh(new THREE.SphereGeometry(0.086, 10, 8), trimMat);
      collar.position.set(x, y, z);
      pitchPivot.add(collar);
    };
    makeGripCollar(-0.245, 0.22, 1.14);
    makeGripCollar(-0.415, 0.22, 0.86);

    const leftGripAnchor = new THREE.Object3D();
    leftGripAnchor.name = 'leftGripAnchor';
    leftGripAnchor.position.set(-0.245, 0.22, 1.14);
    pitchPivot.add(leftGripAnchor);

    const rightGripAnchor = new THREE.Object3D();
    rightGripAnchor.name = 'rightGripAnchor';
    rightGripAnchor.position.set(-0.415, 0.22, 0.86);
    pitchPivot.add(rightGripAnchor);

    // Distinct silhouette ornaments per Cannon Skin
    if (skin.silhouette === 'prism') {
      const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), gemMat);
      fin.scale.set(0.45, 1.2, 1.8);
      fin.position.set(0, 0.88, -0.08);
      recoilGroup.add(fin);
    } else if (skin.silhouette === 'solar') {
      const sunHalo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 8, 22), gemMat);
      sunHalo.position.z = -0.22;
      recoilGroup.add(sunHalo);
    } else if (skin.silhouette === 'anubis') {
      [-0.58, 0.58].forEach((px) => {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.78, 8), trimMat);
        prong.rotation.x = -Math.PI / 2;
        prong.position.set(px, 0.34, -1.06);
        recoilGroup.add(prong);
      });
      const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), gemMat);
      coreOrb.position.set(0, 0.86, -0.12);
      recoilGroup.add(coreOrb);
    } else if (skin.silhouette === 'twin') {
      [-0.86, 0.86].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.86), trimMat);
        wing.position.set(wx, 0.22, -0.35);
        wing.rotation.z = wx > 0 ? -0.35 : 0.35;
        recoilGroup.add(wing);
      });
    }

    // 4-Tier Visual Cannon Evolution on Upgrade (Lv 10 / Lv 20 / Lv 35)
    if (upgradeLevel >= 10) {
      [-0.86, 0.86].forEach((sx) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.92), trimMat);
        fin.position.set(sx, 0.14, -0.14);
        fin.rotation.z = sx > 0 ? -0.45 : 0.45;
        recoilGroup.add(fin);
        const sideGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), gemMat);
        sideGem.position.set(sx * 1.02, 0.2, -0.14);
        recoilGroup.add(sideGem);
      });
    }
    if (upgradeLevel >= 20) {
      const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.055, 8, 20), gemMat);
      auraRing.position.z = -0.98;
      recoilGroup.add(auraRing);
      [-0.52, 0.52].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.35, 8), trimMat);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(rx, 0.46, -0.48);
        recoilGroup.add(rail);
      });
    }
    if (upgradeLevel >= 35) {
      const sightPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), gemMat);
      sightPrism.position.set(0, 1.02, -0.48);
      recoilGroup.add(sightPrism);
      const sovHalo = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.05, 8, 24), trimMat);
      sovHalo.position.z = 0.02;
      recoilGroup.add(sovHalo);
    }

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), trimMat);
    pommel.position.z = 1.08;
    recoilGroup.add(pommel);

    // Bright 3D Muzzle Fire Flash attached to recoilGroup
    const muzzleFlash = new THREE.Group();
    muzzleFlash.position.set(0, 0, -1.52);
    muzzleFlash.visible = false;
    const flashMatOuter =
      this.matCache.get('muzzle_flash_outer') ||
      new THREE.MeshBasicMaterial({ color: 0xff7a14, transparent: true, opacity: 0.92, depthWrite: false });
    this.matCache.set('muzzle_flash_outer', flashMatOuter);
    const flashMatCore =
      this.matCache.get('muzzle_flash_core') ||
      new THREE.MeshBasicMaterial({ color: 0xfff599, transparent: true, opacity: 0.96, depthWrite: false });
    this.matCache.set('muzzle_flash_core', flashMatCore);

    const mainCone = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.08, 10), flashMatOuter);
    mainCone.rotation.x = -Math.PI / 2;
    mainCone.position.z = -0.48;
    muzzleFlash.add(mainCone);
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 8), flashMatCore);
    innerCone.rotation.x = -Math.PI / 2;
    innerCone.position.z = -0.34;
    muzzleFlash.add(innerCone);
    const smokeRingMat =
      this.matCache.get('muzzle_smoke_ring') ||
      new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0.72, depthWrite: false });
    this.matCache.set('muzzle_smoke_ring', smokeRingMat);
    const smokeRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.14, 8, 18), smokeRingMat);
    smokeRing.position.z = -0.22;
    muzzleFlash.add(smokeRing);
    recoilGroup.add(muzzleFlash);

    // Royal Egyptian Gold Trunnion Cheek Brackets with Embossed Golden Ankh Medallions (parented to yawPivot!)
    const axleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.98, 12), trimMat);
    axleBar.rotation.z = Math.PI / 2;
    axleBar.position.set(0, -0.3, 0.14);
    yawPivot.add(axleBar);

    const ankhTex = this.getGoldenAnkhEmblemTexture();
    const ankhMat = this.matCache.get('cannon_ankh_medallion_v12') || new THREE.MeshStandardMaterial({
      map: ankhTex,
      metalness: 0.72,
      roughness: 0.22,
      emissive: 0x452400,
      emissiveIntensity: 0.18,
      envMapIntensity: 1.5,
    });
    this.matCache.set('cannon_ankh_medallion_v12', ankhMat);

    [-0.96, 0.96].forEach((sideX) => {
      const bracket = new THREE.Group();
      bracket.position.set(sideX, -0.18, 0.14);

      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.86), trimMat);
      cheek.position.set(0, -0.1, 0.04);
      bracket.add(cheek);

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 22), trimMat);
      disc.rotation.z = Math.PI / 2;
      disc.position.set(0, 0.12, 0);
      bracket.add(disc);

      const face = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20), ankhMat);
      face.rotation.y = sideX > 0 ? Math.PI / 2 : -Math.PI / 2;
      face.position.set(sideX > 0 ? 0.15 : -0.15, 0.12, 0);
      bracket.add(face);

      yawPivot.add(bracket);
    });

    // Static Circular Beveled Sandstone Dais inlaid with Royal Blue & Gold Ring (stays anchored on courtyard!)
    const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.92, 0.28, 28), this.sandstoneCreamMat);
    daisBase.position.set(0, -0.78, 0.14);
    root.add(daisBase);

    const daisGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.085, 8, 28), trimMat);
    daisGoldRim.rotation.x = Math.PI / 2;
    daisGoldRim.position.set(0, -0.64, 0.14);
    root.add(daisGoldRim);

    const daisBlueBand = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.068, 8, 28), collarMat);
    daisBlueBand.rotation.x = Math.PI / 2;
    daisBlueBand.position.set(0, -0.635, 0.14);
    root.add(daisBlueBand);

    return {
      root,
      yawPivot,
      pitchPivot,
      recoilGroup,
      barrelPivot: pitchPivot,
      muzzleFlash,
      leftGripAnchor,
      rightGripAnchor,
      bodyMat,
      accentMat: collarMat,
      trimMat,
      gemMat,
    };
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

    const poleMat = new THREE.MeshPhongMaterial({
      color: 0xffd629,
      specular: 0xfffce0,
      shininess: 115,
      emissive: 0x523000,
      emissiveIntensity: 0.2,
    });
    const purpleMat = new THREE.MeshPhongMaterial({
      color: 0xa424ff,
      specular: 0xf2d6ff,
      shininess: 105,
      emissive: 0x35086b,
      emissiveIntensity: 0.24,
    });
    const bladeYellowMat = new THREE.MeshPhongMaterial({
      color: 0xffc814,
      specular: 0xfff0aa,
      shininess: 68,
      emissive: 0x8a4500,
      emissiveIntensity: 0.25,
    });

    // Vertical golden hanging pole descending from top of viewport to hub
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, poleLength, 14), poleMat);
    pole.position.y = poleLength / 2;
    root.add(pole);

    [poleLength * 0.3, poleLength * 0.68].forEach((ry) => {
      const col = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 6, 14), purpleMat);
      col.rotation.x = Math.PI / 2;
      col.position.y = ry;
      root.add(col);
    });

    const rotor = new THREE.Group();
    root.add(rotor);

    const hubRing = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.34, 18), poleMat);
    hubRing.rotation.x = Math.PI / 2;
    rotor.add(hubRing);

    const hubCore = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.39, 18), purpleMat);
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
      new THREE.ExtrudeGeometry(crownShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }),
      this.goldMat
    );
    hubCrown.geometry.center();
    hubCrown.position.z = 0.22;
    rotor.add(hubCrown);

    const singleBladeLen = bladeSpan;
    [-1, 1].forEach((dir) => {
      const bladeGroup = new THREE.Group();
      bladeGroup.rotation.z = dir > 0 ? 0 : Math.PI;

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.28, 12), purpleMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = 0.56;
      bladeGroup.add(collar);

      const bodyLen = singleBladeLen * 0.56;
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.22);
      shape.lineTo(bodyLen, -0.4);
      shape.lineTo(bodyLen, 0.4);
      shape.lineTo(0, 0.22);
      shape.closePath();
      const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 });
      bodyGeo.translate(0.65, 0, -0.1);
      bladeGroup.add(new THREE.Mesh(bodyGeo, bladeYellowMat));

      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), purpleMat);
      tipCap.scale.set(0.95, 1.0, 0.48);
      tipCap.position.set(0.65 + bodyLen + 0.16, 0, 0);
      bladeGroup.add(tipCap);

      rotor.add(bladeGroup);
    });

    return { root, rotor };
  }

  createSwingingHammerGroup(headRadius = 0.68, headLength = 2.0, armLength = 5.4) {
    const pivot = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, armLength, 12), this.goldMat);
    shaft.position.y = -armLength / 2;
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
    const headGeo = new THREE.LatheGeometry(pts, 18);
    headGeo.rotateZ(Math.PI / 2);

    const headMesh = new THREE.Mesh(
      headGeo,
      new THREE.MeshPhongMaterial({ color: 0x8e24ff, specular: 0xf2d6ff, shininess: 95 })
    );
    headGroup.add(headMesh);

    const crownShape = new THREE.Shape();
    crownShape.moveTo(-0.42, -0.26); crownShape.lineTo(-0.48, 0.18); crownShape.lineTo(-0.18, -0.02);
    crownShape.lineTo(0, 0.3); crownShape.lineTo(0.18, -0.02); crownShape.lineTo(0.48, 0.18); crownShape.lineTo(0.42, -0.26);
    crownShape.closePath();

    const crownGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 1 });
    crownGeo.center();
    const crownBadge = new THREE.Mesh(crownGeo, this.goldMat);
    crownBadge.position.set(0, 0, headRadius * 0.99);
    headGroup.add(crownBadge);

    [-hl + 0.12, hl - 0.12].forEach((xPos) => {
      const capRing = new THREE.Mesh(new THREE.TorusGeometry(headRadius * 0.95, 0.12, 8, 18), this.goldMat);
      capRing.rotation.y = Math.PI / 2;
      capRing.position.x = xPos;
      headGroup.add(capRing);
    });

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 12), this.goldMat);
    collar.position.y = headRadius * 0.92;
    headGroup.add(collar);
    pivot.add(headGroup);
    return { pivot, headGroup };
  }

  createMovingShieldMesh(w = 1.65, h = 1.05, d = 0.36) {
    const shape = makeRoundedRectShape(w - 0.16, h - 0.16, 0.2);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d - 0.12, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.08, bevelThickness: 0.06 });
    geo.center();
    const mesh = new THREE.Mesh(geo, this.goldMat);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), this.turquoiseGemMat);
    gem.position.z = d * 0.45;
    mesh.add(gem);
    return mesh;
  }

  // ==================== VISUAL EVOLUTION v2: ROYAL ANKH, POTION BOTTLES, AMETHYST CRYSTALS, GOLDEN CRATES & COLONNADE ====================
  getGoldenAnkhEmblemTexture() {
    if (this.texCache.has('ankh_medallion_v2')) return this.texCache.get('ankh_medallion_v2');
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
    grad.addColorStop(0, '#2a6ef0');
    grad.addColorStop(0.75, '#0e3394');
    grad.addColorStop(1, '#081e5c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    ctx.strokeStyle = '#ffda3e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(64, 64, 54, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp Golden Ankh silhouette
    ctx.strokeStyle = '#ffe55e';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(64, 42, 13, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(64, 60);
    ctx.lineTo(64, 98);
    ctx.moveTo(42, 66);
    ctx.lineTo(86, 66);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('ankh_medallion_v2', tex);
    return tex;
  }

  getGoldenCrateTexture(motif = 'ankh', cracked = false) {
    const key = `gold_crate_v2_${motif}_${cracked ? 'crk' : 'ok'}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 256, 256);
    bg.addColorStop(0, '#ffe378');
    bg.addColorStop(0.5, '#d99521');
    bg.addColorStop(1, '#8c5308');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    // Beveled inner recess
    ctx.fillStyle = '#c27e18';
    ctx.fillRect(28, 28, 200, 200);
    ctx.strokeStyle = '#fff3ad';
    ctx.lineWidth = 12;
    ctx.strokeRect(18, 18, 220, 220);

    // Center symbol (? treasure crate OR Ankh crate)
    ctx.fillStyle = '#fff3a8';
    ctx.strokeStyle = '#6e3d00';
    ctx.lineWidth = 7;
    if (motif === 'question') {
      ctx.font = '900 132px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText('?', 128, 134);
      ctx.fillText('?', 128, 134);
    } else {
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#6e3d00';
      ctx.beginPath();
      ctx.ellipse(128, 86, 24, 32, 0, 0, Math.PI * 2);
      ctx.moveTo(128, 118);
      ctx.lineTo(128, 198);
      ctx.moveTo(86, 130);
      ctx.lineTo(170, 130);
      ctx.stroke();

      ctx.strokeStyle = '#fff08a';
      ctx.lineWidth = 9;
      ctx.stroke();
    }

    if (cracked) {
      ctx.strokeStyle = '#361a02';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(46, 36);
      ctx.lineTo(116, 108);
      ctx.lineTo(94, 152);
      ctx.lineTo(186, 214);
      ctx.moveTo(116, 108);
      ctx.lineTo(188, 72);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  getTempleStoneTexture(cracked = false) {
    const key = `temple_stone_v2_${cracked ? 'crk' : 'ok'}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, '#f2d29b');
    bg.addColorStop(0.5, '#d4a66a');
    bg.addColorStop(1, '#a67a42');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    // Royal blue & gold carved frieze band
    ctx.fillStyle = '#184dc4';
    ctx.fillRect(0, 24, 256, 28);
    ctx.fillStyle = '#ffd238';
    ctx.fillRect(0, 18, 256, 6);
    ctx.fillRect(0, 52, 256, 6);
    ctx.fillRect(0, 200, 256, 8);
    ctx.fillStyle = '#184dc4';
    ctx.fillRect(0, 208, 256, 22);

    ctx.strokeStyle = 'rgba(92, 54, 18, 0.35)';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 236, 236);

    if (cracked) {
      ctx.strokeStyle = '#3d240b';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(64, 22);
      ctx.lineTo(128, 126);
      ctx.lineTo(108, 184);
      ctx.lineTo(192, 232);
      ctx.moveTo(128, 126);
      ctx.lineTo(206, 94);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  createPotionBottleMesh(radius = 0.34, height = 0.88, potionColor = 'ruby') {
    const group = new THREE.Group();
    const pal = GLASS_COLORS[potionColor] || GLASS_COLORS.ruby;
    const hh = height / 2;
    const bodyH = height * 0.84;

    // 100% OPAQUE candy-glossy flask silhouette (exact Videos 1, 3 & 4 look — zero background bleed-through!)
    const geoKey = `opaque_potion_v15_${radius.toFixed(2)}_${height.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const pts = [
        new THREE.Vector2(0.01, -hh),
        new THREE.Vector2(radius * 0.72, -hh),
        new THREE.Vector2(radius * 1.0, -hh + bodyH * 0.2),
        new THREE.Vector2(radius * 1.02, -hh + bodyH * 0.65),
        new THREE.Vector2(radius * 0.86, -hh + bodyH * 0.92),
        new THREE.Vector2(radius * 0.66, -hh + bodyH),
        new THREE.Vector2(0.01, -hh + bodyH),
      ];
      geo = new THREE.LatheGeometry(pts, 20);
      this.geoCache.set(geoKey, geo);
    }

    const bodyKey = `opaque_potion_mat_v15_${potionColor}`;
    let bodyMat = this.matCache.get(bodyKey);
    if (!bodyMat) {
      bodyMat = new THREE.MeshStandardMaterial({
        color: pal.glass,
        metalness: 0.02,
        roughness: 0.13,
        emissive: pal.glass,
        emissiveIntensity: 0.14,
        transparent: false,
        envMapIntensity: 1.15,
      });
      this.matCache.set(bodyKey, bodyMat);
    }
    group.add(new THREE.Mesh(geo, bodyMat));

    // Crisp glossy white specular streak along rounded shoulder
    const gleamMat = this.matCache.get('opaque_jar_gleam_v15') || (() => {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
      this.matCache.set('opaque_jar_gleam_v15', m);
      return m;
    })();
    const gleam = new THREE.Mesh(new THREE.CapsuleGeometry(radius * 0.09, Math.max(0.08, bodyH * 0.44), 3, 5), gleamMat);
    gleam.position.set(-radius * 0.46, -hh + bodyH * 0.5, radius * 0.85);
    group.add(gleam);

    // Scalloped white-and-color striped twist lid
    const lidH = Math.max(0.11, height * 0.16);
    const lidKey = `jar_lid_mat_v15_${potionColor}`;
    let lidMat = this.matCache.get(lidKey);
    if (!lidMat) {
      lidMat = new THREE.MeshStandardMaterial({
        map: this.getStripedLidTexture(potionColor),
        roughness: 0.22,
        metalness: 0.04,
        envMapIntensity: 0.9,
      });
      this.matCache.set(lidKey, lidMat);
    }
    const lidTopMat = this.matCache.get(`jar_lid_top_v15_${potionColor}`) || (() => {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05 });
      this.matCache.set(`jar_lid_top_v15_${potionColor}`, m);
      return m;
    })();
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.78, radius * 0.84, lidH, 16), [lidMat, lidTopMat, lidTopMat]);
    lid.position.y = -hh + bodyH + lidH * 0.42;
    group.add(lid);

    // Thin gold neck collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.74, 0.042, 8, 16), this.goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -hh + bodyH - 0.01;
    group.add(collar);

    // Front glossy Ankh emblem pill
    const emblemMat = this.matCache.get('potion_ankh_dot') || new THREE.MeshBasicMaterial({ color: 0xffe86b });
    this.matCache.set('potion_ankh_dot', emblemMat);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.18, 0.036), emblemMat);
    barV.position.set(0, -0.06, radius * 0.98);
    group.add(barV);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.042, 0.036), emblemMat);
    barH.position.set(0, -0.02, radius * 0.98);
    group.add(barH);

    return group;
  }

  createPurpleCrystalMesh(radius = 0.44, height = 1.02) {
    const group = new THREE.Group();
    const matKey = 'purple_crystal_v12';
    let crystalMat = this.matCache.get(matKey);
    if (!crystalMat) {
      crystalMat = new THREE.MeshStandardMaterial({
        color: 0xc438ff,
        metalness: 0.06,
        roughness: 0.06,
        emissive: 0x6200b8,
        emissiveIntensity: 0.36,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 2.0,
      });
      this.matCache.set(matKey, crystalMat);
    }

    const gemGeo = new THREE.OctahedronGeometry(radius, 0);
    gemGeo.scale(0.88, height / (radius * 2), 0.88);
    group.add(new THREE.Mesh(gemGeo, crystalMat));

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(radius * 0.46, 0),
      this.matCache.get('purple_crystal_core') || new THREE.MeshBasicMaterial({ color: 0xf7d6ff })
    );
    group.add(core);

    const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.68, 0.14, 8), this.goldMat);
    baseRim.position.y = -height * 0.44;
    group.add(baseRim);
    return group;
  }

  createGoldenCrateMesh(w = 0.68, h = 0.68, d = 0.68, motif = 'ankh') {
    const okKey = `gold_crate_mat_v12_${motif}_ok`;
    const crkKey = `gold_crate_mat_v12_${motif}_crk`;
    let okMat = this.matCache.get(okKey);
    if (!okMat) {
      okMat = new THREE.MeshStandardMaterial({
        map: this.getGoldenCrateTexture(motif, false),
        metalness: 0.68,
        roughness: 0.22,
        emissive: 0x5c3600,
        emissiveIntensity: 0.15,
        envMapIntensity: 1.5,
      });
      this.matCache.set(okKey, okMat);
    }
    let crkMat = this.matCache.get(crkKey);
    if (!crkMat) {
      crkMat = new THREE.MeshStandardMaterial({
        map: this.getGoldenCrateTexture(motif, true),
        metalness: 0.55,
        roughness: 0.34,
        emissive: 0x452600,
        emissiveIntensity: 0.14,
        envMapIntensity: 1.2,
      });
      this.matCache.set(crkKey, crkMat);
    }
    const geoKey = `gold_crate_geo_v12_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.1;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.15);
      geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
      geo.center();
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }
    const mesh = new THREE.Mesh(geo, okMat);
    mesh.userData.crackedMat = crkMat;
    return mesh;
  }

  createTempleStoneMesh(w = 0.8, h = 0.68, d = 0.72) {
    let okMat = this.matCache.get('temple_stone_mat_v12_ok');
    if (!okMat) {
      okMat = new THREE.MeshStandardMaterial({
        map: this.getTempleStoneTexture(false),
        metalness: 0.04,
        roughness: 0.36,
        envMapIntensity: 1.05,
      });
      this.matCache.set('temple_stone_mat_v12_ok', okMat);
    }
    let crkMat = this.matCache.get('temple_stone_mat_v12_crk');
    if (!crkMat) {
      crkMat = new THREE.MeshStandardMaterial({
        map: this.getTempleStoneTexture(true),
        metalness: 0.03,
        roughness: 0.48,
        envMapIntensity: 0.85,
      });
      this.matCache.set('temple_stone_mat_v12_crk', crkMat);
    }
    const geoKey = `temple_stone_geo_v12_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.1;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.15);
      geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
      geo.center();
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }
    const mesh = new THREE.Mesh(geo, okMat);
    mesh.userData.crackedMat = crkMat;
    return mesh;
  }

  /**
   * Builds a grand static 4-column Egyptian sandstone colonnade platform
   * matching the monumental Level 86 temple showcase.
   */
  createTempleColonnadeGroup(width = 6.2, depth = 1.9, thickness = 0.34) {
    const group = new THREE.Group();
    const stoneMat = this.matCache.get('colonnade_stone_v12') || new THREE.MeshStandardMaterial({
      color: 0xf2cf92,
      metalness: 0.04,
      roughness: 0.38,
      envMapIntensity: 1.05,
    });
    this.matCache.set('colonnade_stone_v12', stoneMat);
    const lapisMat = this.matCache.get('colonnade_lapis_v12') || new THREE.MeshStandardMaterial({
      color: 0x1652e0,
      metalness: 0.2,
      roughness: 0.2,
      envMapIntensity: 1.4,
    });
    this.matCache.set('colonnade_lapis_v12', lapisMat);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, depth), stoneMat);
    deck.position.y = -thickness / 2;
    group.add(deck);

    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.09, depth + 0.12), this.goldMat);
    goldBand.position.y = -0.06;
    group.add(goldBand);

    const blueFrieze = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.12, depth + 0.08), lapisMat);
    blueFrieze.position.y = -thickness + 0.06;
    group.add(blueFrieze);

    // 4 Carved Lotus-Capital Supporting Columns
    const colXs = [-width * 0.4, -width * 0.15, width * 0.15, width * 0.4];
    colXs.forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.85, 14), stoneMat);
      col.position.set(cx, -thickness - 0.92, 0);
      group.add(col);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.25, 0.32, 14), lapisMat);
      cap.position.set(cx, -thickness - 0.16, 0);
      group.add(cap);

      const capRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 6, 14), this.goldMat);
      capRim.rotation.x = Math.PI / 2;
      capRim.position.set(cx, -thickness - 0.31, 0);
      group.add(capRim);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.76), stoneMat);
      base.position.set(cx, -thickness - 1.82, 0);
      group.add(base);
    });

    return group;
  }

  // ==================== MILESTONE 3: ORIGINAL EGYSMASH DESTRUCTIBLE ASSET FAMILY ====================

  createSapphireGlassMesh(w = 0.72, h = 0.68, d = 0.72) {
    const group = new THREE.Group();
    const mat =
      this.matCache.get('m3_sapphire_glass_v12') ||
      new THREE.MeshStandardMaterial({
        color: 0x18a4ff,
        metalness: 0.04,
        roughness: 0.05,
        emissive: 0x0648b8,
        emissiveIntensity: 0.26,
        transparent: true,
        opacity: 0.78,
        envMapIntensity: 2.05,
      });
    this.matCache.set('m3_sapphire_glass_v12', mat);

    const coreMat =
      this.matCache.get('m3_sapphire_core_v12') ||
      new THREE.MeshBasicMaterial({ color: 0xb8f4ff, transparent: true, opacity: 0.76 });
    this.matCache.set('m3_sapphire_core_v12', coreMat);

    const geoKey = `m3_sap_geo_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.12;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.2);
      geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
      geo.center();
      this.geoCache.set(geoKey, geo);
    }

    const outer = new THREE.Mesh(geo, mat);
    group.add(outer);

    const inner = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(w, h, d) * 0.29, 0), coreMat);
    group.add(inner);

    // Subtle royal gold base clasp (distinct Egyptian jewel-box silhouette)
    const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, h * 0.12, d * 0.94), this.goldMat);
    band.position.y = -h * 0.42;
    group.add(band);
    return group;
  }

  createEmeraldCrystalMesh(radius = 0.38, height = 0.96) {
    const group = new THREE.Group();
    const crystalMat =
      this.matCache.get('m3_emerald_crystal_v12') ||
      new THREE.MeshStandardMaterial({
        color: 0x10ea78,
        metalness: 0.05,
        roughness: 0.05,
        emissive: 0x04783a,
        emissiveIntensity: 0.34,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 2.0,
      });
    this.matCache.set('m3_emerald_crystal_v12', crystalMat);

    const coreMat =
      this.matCache.get('m3_emerald_core') ||
      new THREE.MeshBasicMaterial({ color: 0xc2ffdf });
    this.matCache.set('m3_emerald_core', coreMat);

    // Golden lotus pedestal base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.68, radius * 0.82, height * 0.16, 6), this.goldMat);
    base.position.y = -height * 0.42;
    group.add(base);

    // Main tall hexagonal emerald spire
    const mainSpire = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.12, radius * 0.52, height * 0.78, 6), crystalMat);
    mainSpire.position.y = height * 0.04;
    group.add(mainSpire);

    // Inner bright crystal core
    const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.34, 0), coreMat);
    innerCore.position.y = -height * 0.05;
    group.add(innerCore);

    // Two angled side crystal shards
    [-1, 1].forEach((side) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.28, height * 0.48, 5), crystalMat);
      shard.position.set(side * radius * 0.42, -height * 0.12, 0.06);
      shard.rotation.z = -side * 0.38;
      group.add(shard);
    });

    return group;
  }

  createAmethystBlockMesh(w = 0.72, h = 0.68, d = 0.72) {
    const group = new THREE.Group();
    const mat =
      this.matCache.get('m3_amethyst_block_v12') ||
      new THREE.MeshStandardMaterial({
        color: 0xb03cff,
        metalness: 0.05,
        roughness: 0.06,
        emissive: 0x52089e,
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.84,
        envMapIntensity: 2.0,
      });
    this.matCache.set('m3_amethyst_block_v12', mat);

    const veinMat =
      this.matCache.get('m3_amethyst_vein') ||
      new THREE.MeshBasicMaterial({ color: 0xf4ccff, transparent: true, opacity: 0.85 });
    this.matCache.set('m3_amethyst_vein', veinMat);

    const geoKey = `m3_ame_geo_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.11;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.2);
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
    group.add(new THREE.Mesh(geo, mat));

    const crystalHeart = new THREE.Mesh(new THREE.OctahedronGeometry(Math.min(w, h, d) * 0.27, 0), veinMat);
    crystalHeart.scale.set(0.9, 1.25, 0.9);
    group.add(crystalHeart);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(Math.min(w, d) * 0.36, 0.036, 8, 18), this.goldMat);
    trim.position.set(0, 0, d * 0.5 + 0.01);
    group.add(trim);
    return group;
  }

  createAmberGlassMesh(w = 0.72, h = 0.68, d = 0.72) {
    const group = new THREE.Group();
    const mat =
      this.matCache.get('m3_amber_glass_v12') ||
      new THREE.MeshStandardMaterial({
        color: 0xffae14,
        metalness: 0.04,
        roughness: 0.06,
        emissive: 0x994a00,
        emissiveIntensity: 0.24,
        transparent: true,
        opacity: 0.8,
        envMapIntensity: 2.0,
      });
    this.matCache.set('m3_amber_glass_v12', mat);

    const geoKey = `m3_amb_geo_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.12;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.2);
      geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
      geo.center();
      this.geoCache.set(geoKey, geo);
    }
    group.add(new THREE.Mesh(geo, mat));

    // Suspended sunlit golden scarab fossil inside the amber cube
    const scarab = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, h, d) * 0.23, 12, 10), this.goldMat);
    scarab.scale.set(0.85, 1.15, 0.65);
    group.add(scarab);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, h * 0.11, d * 0.94), this.goldMat);
    rim.position.y = h * 0.43;
    group.add(rim);
    return group;
  }

  createGoldenRelicMesh(w = 0.68, h = 0.76, d = 0.68) {
    const group = new THREE.Group();
    const lapisMat =
      this.matCache.get('m3_relic_lapis_v12') ||
      new THREE.MeshStandardMaterial({
        color: 0x1654e0,
        metalness: 0.2,
        roughness: 0.18,
        emissive: 0x06206e,
        emissiveIntensity: 0.2,
        envMapIntensity: 1.45,
      });
    this.matCache.set('m3_relic_lapis_v12', lapisMat);

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.26, d), lapisMat);
    pedestal.position.y = -h * 0.37;
    group.add(pedestal);

    const pedRim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h * 0.09, d + 0.04), this.goldMat);
    pedRim.position.y = -h * 0.22;
    group.add(pedRim);

    // Sculpted 3D Golden Ankh Monument rising from pedestal
    const stem = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, h * 0.44, d * 0.18), this.goldMat);
    stem.position.y = 0.02;
    group.add(stem);

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.12, d * 0.18), this.goldMat);
    crossbar.position.y = h * 0.08;
    group.add(crossbar);

    const loop = new THREE.Mesh(new THREE.TorusGeometry(w * 0.2, w * 0.065, 8, 18), this.goldMat);
    loop.position.y = h * 0.3;
    group.add(loop);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(w * 0.14, 0), this.emeraldGemMat);
    gem.position.set(0, h * 0.08, d * 0.14);
    gem.name = 'targetCrest';
    group.add(gem);

    return group;
  }

  createExplosiveContainerMesh(radius = 0.36, height = 0.88) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const geoKey = `m3_amphora_geo_${r.toFixed(2)}_${height.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const pts = [
        new THREE.Vector2(0.01, -hh),
        new THREE.Vector2(r * 0.62, -hh),
        new THREE.Vector2(r * 0.96, -hh * 0.48),
        new THREE.Vector2(r * 1.06, 0.04),
        new THREE.Vector2(r * 0.86, hh * 0.56),
        new THREE.Vector2(r * 0.44, hh * 0.78),
        new THREE.Vector2(r * 0.54, hh),
        new THREE.Vector2(0.01, hh),
      ];
      geo = new THREE.LatheGeometry(pts, 20);
      this.geoCache.set(geoKey, geo);
    }

    const bodyMat =
      this.matCache.get('m3_naphtha_body_v12') ||
      new THREE.MeshStandardMaterial({
        color: 0xff2238,
        metalness: 0.1,
        roughness: 0.18,
        emissive: 0x780914,
        emissiveIntensity: 0.32,
        envMapIntensity: 1.5,
      });
    this.matCache.set('m3_naphtha_body_v12', bodyMat);

    const darkBandMat =
      this.matCache.get('m3_naphtha_band_v12') ||
      new THREE.MeshStandardMaterial({ color: 0x24162b, metalness: 0.4, roughness: 0.32, envMapIntensity: 1.1 });
    this.matCache.set('m3_naphtha_band_v12', darkBandMat);

    group.add(new THREE.Mesh(geo, bodyMat));

    // Dark obsidian waist ring + glowing gold hazard chevrons
    const waist = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.11, 8, 18), darkBandMat);
    waist.rotation.x = Math.PI / 2;
    group.add(waist);

    const goldRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.52, r * 0.075, 8, 16), this.goldMat);
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = hh * 0.76;
    group.add(goldRing);

    // Glowing fire crystal wick on top
    const flameMat =
      this.matCache.get('m3_naphtha_flame') ||
      new THREE.MeshBasicMaterial({ color: 0xffea54 });
    this.matCache.set('m3_naphtha_flame', flameMat);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.3, 0), flameMat);
    flame.scale.set(0.85, 1.45, 0.85);
    flame.position.y = hh + r * 0.24;
    group.add(flame);

    return group;
  }

  getReinforcedBlockTexture(cracked = false) {
    const key = cracked ? 'm3_reinforced_crk' : 'm3_reinforced_ok';
    if (this.texCache.has(key)) return this.texCache.get(key);
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Dark Egyptian basalt armor plate
    const bg = ctx.createLinearGradient(0, 0, 256, 256);
    bg.addColorStop(0, '#46506b');
    bg.addColorStop(0.5, '#2b3248');
    bg.addColorStop(1, '#1a1f30');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    // Heavy riveted golden cross-armor frame
    ctx.strokeStyle = '#ffcb38';
    ctx.lineWidth = 22;
    ctx.strokeRect(14, 14, 228, 228);

    ctx.strokeStyle = '#d4941a';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(22, 22);
    ctx.lineTo(234, 234);
    ctx.moveTo(234, 22);
    ctx.lineTo(22, 234);
    ctx.stroke();

    // Central armored sapphire-gold shield boss
    ctx.fillStyle = '#1546b8';
    ctx.beginPath();
    ctx.arc(128, 128, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe05e';
    ctx.lineWidth = 10;
    ctx.stroke();

    // Corner gold bolts
    [[34, 34], [222, 34], [34, 222], [222, 222]].forEach(([x, y]) => {
      ctx.fillStyle = '#fff099';
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    if (cracked) {
      ctx.strokeStyle = '#ff9838';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(32, 92);
      ctx.lineTo(106, 128);
      ctx.lineTo(148, 102);
      ctx.lineTo(220, 168);
      ctx.moveTo(106, 128);
      ctx.lineTo(84, 214);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  createReinforcedBlockMesh(w = 0.78, h = 0.72, d = 0.74) {
    let okMat = this.matCache.get('m3_reinforced_mat_v12_ok');
    if (!okMat) {
      const tex = this.getReinforcedBlockTexture(false);
      okMat = new THREE.MeshStandardMaterial({
        map: tex || undefined,
        color: tex ? 0xffffff : 0x323b54,
        metalness: 0.45,
        roughness: 0.28,
        envMapIntensity: 1.35,
      });
      this.matCache.set('m3_reinforced_mat_v12_ok', okMat);
    }
    let crkMat = this.matCache.get('m3_reinforced_mat_v12_crk');
    if (!crkMat) {
      const tex = this.getReinforcedBlockTexture(true);
      crkMat = new THREE.MeshStandardMaterial({
        map: tex || undefined,
        color: tex ? 0xffffff : 0x4a3832,
        metalness: 0.35,
        roughness: 0.38,
        emissive: 0x3b1804,
        emissiveIntensity: 0.22,
        envMapIntensity: 1.1,
      });
      this.matCache.set('m3_reinforced_mat_v12_crk', crkMat);
    }
    const geoKey = `m3_reinf_geo_v12_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      const bevel = Math.min(w, h, d) * 0.09;
      const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.1);
      geo = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
      geo.center();
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }
    const mesh = new THREE.Mesh(geo, okMat);
    mesh.userData.crackedMat = crkMat;
    return mesh;
  }

  createTreasureChestMesh(w = 0.76, h = 0.64, d = 0.62) {
    const group = new THREE.Group();
    const royalWoodMat =
      this.matCache.get('m3_chest_wood_v12') ||
      new THREE.MeshStandardMaterial({
        color: 0x1854e0,
        metalness: 0.16,
        roughness: 0.22,
        envMapIntensity: 1.35,
      });
    this.matCache.set('m3_chest_wood_v12', royalWoodMat);

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.58, d), royalWoodMat);
    base.position.y = -h * 0.2;
    group.add(base);

    // Domed treasure lid
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.5, d * 0.5, w, 14, 1, false, 0, Math.PI), royalWoodMat);
    lid.rotation.z = Math.PI / 2;
    lid.rotation.y = Math.PI / 2;
    lid.position.y = h * 0.09;
    group.add(lid);

    // Golden straps & emerald royal clasp
    [-w * 0.34, w * 0.34].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.12, h * 0.88, d + 0.05), this.goldMat);
      strap.position.set(sx, -h * 0.04, 0);
      group.add(strap);
    });

    const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, h * 0.28, 0.08), this.goldMat);
    lockPlate.position.set(0, h * 0.06, d * 0.52);
    group.add(lockPlate);

    const lockGem = new THREE.Mesh(new THREE.OctahedronGeometry(w * 0.12, 0), this.emeraldGemMat);
    lockGem.position.set(0, h * 0.06, d * 0.57);
    lockGem.name = 'targetCrest';
    group.add(lockGem);

    return group;
  }

  createPatrolObeliskMesh(w = 0.72, h = 1.56, d = 0.56) {
    const group = new THREE.Group();
    const basaltMat =
      this.matCache.get('m3_obelisk_basalt_v12') ||
      new THREE.MeshStandardMaterial({
        color: 0x203266,
        metalness: 0.24,
        roughness: 0.24,
        envMapIntensity: 1.35,
      });
    this.matCache.set('m3_obelisk_basalt_v12', basaltMat);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, h * 0.78, d * 0.86), basaltMat);
    group.add(shaft);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.62, h * 0.28, 4), this.goldMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = h * 0.52;
    group.add(cap);

    const hoverGem = new THREE.Mesh(new THREE.OctahedronGeometry(w * 0.3, 0), this.turquoiseGemMat);
    hoverGem.position.y = -h * 0.5;
    group.add(hoverGem);

    const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, h * 0.1, d * 0.94), this.goldMat);
    band.position.y = h * 0.22;
    group.add(band);
    return group;
  }

  // ==================== ULTRA-FAST CACHED GLOSSY PROJECTILE ORBS & ROCKETS ====================
  createProjectileMesh(mode = 'sniper', radius = 0.22) {
    if (mode === 'rocket') {
      const rocket = new THREE.Group();
      let bodyGeo = this.geoCache.get('proj_rocket_body_geo');
      if (!bodyGeo) {
        const bodyPts = [
          new THREE.Vector2(0.01, -0.42), new THREE.Vector2(0.19, -0.38),
          new THREE.Vector2(0.23, -0.08), new THREE.Vector2(0.2, 0.28),
          new THREE.Vector2(0.12, 0.5), new THREE.Vector2(0.001, 0.7),
        ];
        bodyGeo = new THREE.LatheGeometry(bodyPts, 16);
        bodyGeo.rotateX(Math.PI / 2);
        this.geoCache.set('proj_rocket_body_geo', bodyGeo);
      }
      const creamMat =
        this.matCache.get('proj_rocket_cream') ||
        new THREE.MeshPhongMaterial({ color: 0xfff6e0, specular: 0xffffff, shininess: 90 });
      this.matCache.set('proj_rocket_cream', creamMat);
      const redMat =
        this.matCache.get('proj_rocket_red') ||
        new THREE.MeshPhongMaterial({ color: 0xff2244, specular: 0xffffff, shininess: 100 });
      this.matCache.set('proj_rocket_red', redMat);
      const flameOuterMat =
        this.matCache.get('proj_rocket_flame_outer') ||
        new THREE.MeshBasicMaterial({ color: 0xff8c00, transparent: true, opacity: 0.9 });
      this.matCache.set('proj_rocket_flame_outer', flameOuterMat);
      const flameCoreMat =
        this.matCache.get('proj_rocket_flame_core') ||
        new THREE.MeshBasicMaterial({ color: 0xfff69e });
      this.matCache.set('proj_rocket_flame_core', flameCoreMat);

      rocket.add(new THREE.Mesh(bodyGeo, creamMat));

      const noseGeo = this.geoCache.get('proj_rocket_nose') || new THREE.ConeGeometry(0.19, 0.38, 14);
      this.geoCache.set('proj_rocket_nose', noseGeo);
      const nose = new THREE.Mesh(noseGeo, redMat);
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 0.5;
      rocket.add(nose);

      const ringGeo = this.geoCache.get('proj_rocket_ring') || new THREE.TorusGeometry(0.195, 0.036, 6, 16);
      this.geoCache.set('proj_rocket_ring', ringGeo);
      const ring1 = new THREE.Mesh(ringGeo, this.goldMat);
      ring1.position.z = 0.3;
      rocket.add(ring1);

      const stripeGeo = this.geoCache.get('proj_rocket_stripe') || new THREE.CylinderGeometry(0.23, 0.23, 0.16, 14);
      this.geoCache.set('proj_rocket_stripe', stripeGeo);
      const stripe = new THREE.Mesh(stripeGeo, redMat);
      stripe.rotation.x = Math.PI / 2;
      stripe.position.z = -0.1;
      rocket.add(stripe);

      const fOuterGeo = this.geoCache.get('proj_rocket_fo_geo') || new THREE.ConeGeometry(0.16, 0.46, 10);
      this.geoCache.set('proj_rocket_fo_geo', fOuterGeo);
      const flameOuter = new THREE.Mesh(fOuterGeo, flameOuterMat);
      flameOuter.rotation.x = -Math.PI / 2;
      flameOuter.position.z = -0.6;
      rocket.add(flameOuter);

      const fCoreGeo = this.geoCache.get('proj_rocket_fc_geo') || new THREE.ConeGeometry(0.09, 0.3, 8);
      this.geoCache.set('proj_rocket_fc_geo', fCoreGeo);
      const flameCore = new THREE.Mesh(fCoreGeo, flameCoreMat);
      flameCore.rotation.x = -Math.PI / 2;
      flameCore.position.z = -0.52;
      rocket.add(flameCore);
      return rocket;
    }

    // Distinct 3D collectible cannon ball variants (all 7 Milestone 5 balls, cached, zero per-shot disposal)
    if (
      mode === 'ball_solar_gold' ||
      mode === 'ball_horus_amethyst' ||
      mode === 'ball_royal_blue' ||
      mode === 'ball_fireball' ||
      mode === 'ball_ice_ball' ||
      mode === 'ball_emerald_ball' ||
      mode === 'ball_rainbow_ball' ||
      mode === 'amethyst'
    ) {
      const ballOrb = new THREE.Group();
      const sphereKey = `proj_geo_v9_${radius.toFixed(3)}`;
      let bGeo = this.geoCache.get(sphereKey);
      if (!bGeo) {
        bGeo = new THREE.SphereGeometry(radius, 18, 16);
        this.geoCache.set(sphereKey, bGeo);
      }

      const bMatKey = `proj_mat_v12_${mode}`;
      let bMat = this.matCache.get(bMatKey);
      if (!bMat) {
        if (mode === 'ball_solar_gold') {
          bMat = new THREE.MeshStandardMaterial({
            color: 0xffcc24,
            metalness: 0.72,
            roughness: 0.16,
            emissive: 0xb85e00,
            emissiveIntensity: 0.28,
            envMapIntensity: 1.75,
          });
        } else if (mode === 'ball_horus_amethyst' || mode === 'amethyst') {
          bMat = new THREE.MeshStandardMaterial({
            color: 0xa838ff,
            metalness: 0.18,
            roughness: 0.1,
            emissive: 0x5c0cc2,
            emissiveIntensity: 0.36,
            envMapIntensity: 1.9,
          });
        } else if (mode === 'ball_fireball') {
          bMat = new THREE.MeshStandardMaterial({
            color: 0xff4514,
            metalness: 0.12,
            roughness: 0.14,
            emissive: 0xc22200,
            emissiveIntensity: 0.5,
            envMapIntensity: 1.6,
          });
        } else if (mode === 'ball_ice_ball') {
          bMat = new THREE.MeshStandardMaterial({
            color: 0x52e8ff,
            metalness: 0.06,
            roughness: 0.05,
            emissive: 0x0a6c9e,
            emissiveIntensity: 0.34,
            transparent: true,
            opacity: 0.92,
            envMapIntensity: 2.1,
          });
        } else if (mode === 'ball_emerald_ball') {
          bMat = new THREE.MeshStandardMaterial({
            color: 0x10e07a,
            metalness: 0.18,
            roughness: 0.1,
            emissive: 0x066e38,
            emissiveIntensity: 0.32,
            envMapIntensity: 1.9,
          });
        } else if (mode === 'ball_rainbow_ball') {
          bMat = new THREE.MeshStandardMaterial({
            color: 0xfff6ff,
            metalness: 0.25,
            roughness: 0.08,
            emissive: 0xb836d6,
            emissiveIntensity: 0.3,
            envMapIntensity: 2.1,
          });
        } else {
          bMat = new THREE.MeshStandardMaterial({
            map: this.getPharaohOrbCoreTexture('sniper'),
            color: 0x4cb0ff,
            metalness: 0.28,
            roughness: 0.14,
            emissive: 0x0d38a8,
            emissiveIntensity: 0.22,
            envMapIntensity: 1.8,
          });
        }
        this.matCache.set(bMatKey, bMat);
      }
      ballOrb.add(new THREE.Mesh(bGeo, bMat));

      const ringKey = `proj_ring_v9_${radius.toFixed(3)}`;
      let rGeo = this.geoCache.get(ringKey);
      if (!rGeo) {
        rGeo = new THREE.TorusGeometry(radius * 1.07, radius * 0.085, 7, 18);
        this.geoCache.set(ringKey, rGeo);
      }

      if (mode === 'ball_solar_gold') {
        const sunBand = new THREE.Mesh(rGeo, this.goldMat);
        sunBand.rotation.x = Math.PI / 2;
        ballOrb.add(sunBand);
        const haloMat =
          this.matCache.get('proj_halo_solar') ||
          new THREE.MeshBasicMaterial({ color: 0xfff28a, transparent: true, opacity: 0.55 });
        this.matCache.set('proj_halo_solar', haloMat);
        const sunRing2 = new THREE.Mesh(rGeo, haloMat);
        sunRing2.scale.setScalar(1.16);
        ballOrb.add(sunRing2);
      } else if (mode === 'ball_horus_amethyst' || mode === 'amethyst') {
        const eyeMat =
          this.matCache.get('proj_ring_cyan') ||
          new THREE.MeshBasicMaterial({ color: 0x52f2ff, transparent: true, opacity: 0.9 });
        this.matCache.set('proj_ring_cyan', eyeMat);
        const r1 = new THREE.Mesh(rGeo, this.goldMat);
        r1.rotation.x = Math.PI / 3;
        ballOrb.add(r1);
        const r2 = new THREE.Mesh(rGeo, eyeMat);
        r2.rotation.y = Math.PI / 2;
        r2.scale.setScalar(1.12);
        ballOrb.add(r2);
      } else if (mode === 'ball_fireball') {
        const flameMat =
          this.matCache.get('proj_ring_fire') ||
          new THREE.MeshBasicMaterial({ color: 0xffe047, transparent: true, opacity: 0.88 });
        this.matCache.set('proj_ring_fire', flameMat);
        const f1 = new THREE.Mesh(rGeo, flameMat);
        f1.rotation.x = Math.PI / 4;
        ballOrb.add(f1);
        const f2 = new THREE.Mesh(rGeo, flameMat);
        f2.rotation.y = Math.PI / 3;
        f2.scale.setScalar(1.14);
        ballOrb.add(f2);
      } else if (mode === 'ball_ice_ball') {
        const iceShellGeoKey = `proj_ice_oct_${radius.toFixed(3)}`;
        let iceGeo = this.geoCache.get(iceShellGeoKey);
        if (!iceGeo) {
          iceGeo = new THREE.OctahedronGeometry(radius * 1.18, 0);
          this.geoCache.set(iceShellGeoKey, iceGeo);
        }
        const iceShellMat =
          this.matCache.get('proj_ice_shell') ||
          new THREE.MeshBasicMaterial({ color: 0xd9fbff, wireframe: true, transparent: true, opacity: 0.85 });
        this.matCache.set('proj_ice_shell', iceShellMat);
        ballOrb.add(new THREE.Mesh(iceGeo, iceShellMat));
      } else if (mode === 'ball_emerald_ball') {
        const em1 = new THREE.Mesh(rGeo, this.goldMat);
        em1.rotation.x = Math.PI / 2;
        ballOrb.add(em1);
        const em2 = new THREE.Mesh(rGeo, this.emeraldGemMat);
        em2.scale.setScalar(1.12);
        ballOrb.add(em2);
      } else if (mode === 'ball_rainbow_ball') {
        const mCyan = this.matCache.get('proj_rb_c') || new THREE.MeshBasicMaterial({ color: 0x22e8ff });
        const mGold = this.matCache.get('proj_rb_g') || new THREE.MeshBasicMaterial({ color: 0xffe44d });
        const mMag = this.matCache.get('proj_rb_m') || new THREE.MeshBasicMaterial({ color: 0xff36b8 });
        this.matCache.set('proj_rb_c', mCyan);
        this.matCache.set('proj_rb_g', mGold);
        this.matCache.set('proj_rb_m', mMag);
        const rb1 = new THREE.Mesh(rGeo, mCyan);
        rb1.rotation.x = Math.PI / 2;
        ballOrb.add(rb1);
        const rb2 = new THREE.Mesh(rGeo, mGold);
        rb2.rotation.y = Math.PI / 2;
        rb2.scale.setScalar(1.1);
        ballOrb.add(rb2);
        const rb3 = new THREE.Mesh(rGeo, mMag);
        rb3.scale.setScalar(1.18);
        ballOrb.add(rb3);
      } else {
        const band = new THREE.Mesh(rGeo, this.goldMat);
        ballOrb.add(band);
      }
      return ballOrb;
    }

    const orb = new THREE.Group();
    const matKey = `proj_mat_v12_std_${mode}`;
    let coreMat = this.matCache.get(matKey);
    if (!coreMat) {
      coreMat = new THREE.MeshStandardMaterial({
        map: this.getPharaohOrbCoreTexture(mode),
        metalness: 0.25,
        roughness: 0.14,
        emissive:
          mode === 'star' ? 0xe61ca3 : mode === 'split' ? 0x098c44 : mode === 'ricochet' ? 0x8c0c22 : mode === 'heavy' ? 0x161c33 : 0x163880,
        emissiveIntensity: mode === 'star' ? 0.45 : 0.2,
        envMapIntensity: 1.75,
      });
      this.matCache.set(matKey, coreMat);
    }

    const geoKey = `proj_geo_v8_${radius.toFixed(2)}`;
    let sphereGeo = this.geoCache.get(geoKey);
    if (!sphereGeo) {
      sphereGeo = new THREE.SphereGeometry(radius, 16, 14);
      this.geoCache.set(geoKey, sphereGeo);
    }

    orb.add(new THREE.Mesh(sphereGeo, coreMat));

    if (mode === 'star') {
      orb.add(new THREE.Mesh(new THREE.TorusGeometry(radius * 1.15, radius * 0.11, 6, 16), this.goldMat));
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.15, radius * 0.1, 6, 16), this.goldMat);
      r2.rotation.y = Math.PI / 2;
      orb.add(r2);
      return orb;
    }

    if (mode === 'heavy' || mode === 'split' || mode === 'mega') {
      const eqBand = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, radius * 0.08, 6, 16), this.goldMat);
      eqBand.rotation.x = Math.PI / 2;
      orb.add(eqBand);
    }

    return orb;
  }
}

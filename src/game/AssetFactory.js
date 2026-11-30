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
  // Top loop
  ctx.beginPath();
  ctx.ellipse(cx, cy - size * 0.28, size * 0.19, size * 0.25, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Crossbar + vertical stem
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

    // Rich 24K hammered Egyptian gold material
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

    // Warm sunlit polished Egyptian sandstone & cedar deck
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#d89b52');
    grad.addColorStop(0.5, '#f0be74');
    grad.addColorStop(1, '#cf8f48');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle carved stone tile & wood grain bands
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

    // Decorative turquoise & lapis Egyptian border stripes near edges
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

    // Glossy fluted ceramic ribs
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

    // Egyptian lotus zigzag gold trim top & bottom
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

    // Alternating Golden Ankh & Royal Crown emblems around the jar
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

    // Rich Egyptian Lapis & Carved Sandstone Frame
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#367cf5');
    grad.addColorStop(0.5, '#1b55cf');
    grad.addColorStop(1, '#10348c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Ornate carved golden temple border frame
    ctx.strokeStyle = '#ffd54a';
    ctx.lineWidth = 26;
    ctx.strokeRect(20, 20, 472, 472);

    ctx.strokeStyle = '#14b8c4';
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, 428, 428);

    // Corner golden studs
    [[54, 54], [458, 54], [54, 458], [458, 458]].forEach(([x, y]) => {
      ctx.fillStyle = '#ffe56b';
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
    });

    // Center golden Cartouche oval with glowing golden Ankh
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

  getPillarTexture() {
    if (this.texCache.has('pillar_egy')) return this.texCache.get('pillar_egy');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Warm sunlit Egyptian limestone shaft
    const bg = ctx.createLinearGradient(0, 0, 512, 0);
    bg.addColorStop(0, '#e3be84');
    bg.addColorStop(0.5, '#fae0b0');
    bg.addColorStop(1, '#d4aa6c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Fluted column vertical grooves
    for (let x = 0; x < 512; x += 32) {
      const g = ctx.createLinearGradient(x, 0, x + 32, 0);
      g.addColorStop(0, 'rgba(130, 82, 24, 0.22)');
      g.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
      g.addColorStop(1, 'rgba(130, 82, 24, 0.22)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 32, 512);
    }

    // Painted Pharaonic temple collar bands (turquoise, crimson, gold, lapis)
    const band = (y, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, y, 512, h);
    };
    band(48, 22, '#ffd036');
    band(70, 26, '#1462e8');
    band(96, 20, '#0eb8bd');
    band(116, 14, '#e62c44');
    band(130, 14, '#ffd036');

    band(380, 14, '#ffd036');
    band(394, 24, '#0eb8bd');
    band(418, 24, '#1462e8');
    band(442, 18, '#ffd036');

    // Subtle carved hieroglyphs in mid-band
    ctx.strokeStyle = 'rgba(128, 72, 16, 0.55)';
    ctx.lineWidth = 7;
    for (let i = 0; i < 4; i++) {
      drawAnkh(ctx, i * 128 + 64, 256, 76);
    }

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

    // Colorful Egyptian cornice stripes
    ctx.fillStyle = '#145ee8';
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillStyle = '#ffd233';
    ctx.fillRect(0, 22, 512, 10);
    ctx.fillStyle = '#0eb5ba';
    ctx.fillRect(0, 102, 512, 26);

    // Winged golden sun disk emblem in center!
    ctx.fillStyle = '#f23048';
    ctx.beginPath();
    ctx.arc(256, 66, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Wings left & right
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.moveTo(230, 56);
    ctx.lineTo(120, 48);
    ctx.lineTo(148, 78);
    ctx.lineTo(230, 76);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(282, 56);
    ctx.lineTo(392, 48);
    ctx.lineTo(364, 78);
    ctx.lineTo(282, 76);
    ctx.closePath();
    ctx.fill();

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

    // Embossed scarab star in center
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
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 30, 0);
      ctx.lineTo(i - 220, 512);
      ctx.lineTo(i - 250, 512);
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

  getPharaohOrbCoreTexture(variant = 'normal') {
    const key = `orb_core_${variant}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    if (variant === 'mega') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#2a6eff');
      g.addColorStop(0.28, '#173fa6');
      g.addColorStop(0.32, '#e61c3d');
      g.addColorStop(0.7, '#b80c2c');
      g.addColorStop(0.75, '#173fa6');
      g.addColorStop(1, '#0e2466');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
    } else if (variant === 'infinity') {
      const cols = ['#ff2e6e', '#ffbe1a', '#16e089', '#1ca8ff', '#a845ff', '#ff2e6e'];
      const sw = 512 / cols.length;
      cols.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(i * sw, 0, sw + 2, 256);
      });
    } else {
      // Luxury Egyptian Jeweled Turquoise & Royal Lapis Enamel Sunburst!
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#5efcff');
      g.addColorStop(0.35, '#0cc4cc');
      g.addColorStop(0.65, '#0b7eb8');
      g.addColorStop(1, '#123d9c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);

      // Subtle faceted gem shimmer triangles
      for (let x = 0; x < 512; x += 32) {
        ctx.fillStyle = (x / 32) % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(6, 38, 96, 0.14)';
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 32, 128);
        ctx.lineTo(x, 256);
        ctx.closePath();
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  // ==================== 1. EGYPTIAN CERAMIC CANISTER ====================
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

  // ==================== 2. PHARAOH STONE BLOCK ====================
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

  // ==================== 3. EGYPTIAN TRANSLUCENT GLASS BOTTLE (UNLOCKED LVL 51!) ====================
  createGlassBottleMesh(radius, height, glassColorKey = 'emerald') {
    const group = new THREE.Group();
    const pal = GLASS_COLORS[glassColorKey] || GLASS_COLORS.emerald;
    const r = radius;
    const hh = height / 2;

    const geoKey = `bottle_geo_${r.toFixed(2)}_${height.toFixed(2)}`;
    let bottleGeo = this.geoCache.get(geoKey);
    if (!bottleGeo) {
      // Elegant sculpted Egyptian perfume/elixir bottle silhouette!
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

    // Glowing inner elixir core for rich jewel depth!
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.68, r * 0.72, height * 0.44, 18),
      new THREE.MeshStandardMaterial({
        color: pal.core,
        emissive: pal.glass,
        emissiveIntensity: 0.45,
        roughness: 0.15,
      })
    );
    core.position.y = -hh + height * 0.32;
    group.add(core);

    // Gold decorative neck collar & royal rounded stopper cork
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.42, r * 0.075, 10, 22), this.goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -hh + height * 0.77;
    group.add(collar);

    const stopper = new THREE.Mesh(new THREE.SphereGeometry(r * 0.34, 16, 14), this.goldMat);
    stopper.position.y = hh + r * 0.06;
    group.add(stopper);

    return group;
  }

  // ==================== 4. TALL PHARAONIC LOTUS COLUMN (UNLOCKED LVL 51!) ====================
  createPharaohPillarMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;

    const geoKey = `pil_geo_${r.toFixed(2)}_${height.toFixed(2)}`;
    let geo = this.geoCache.get(geoKey);
    if (!geo) {
      // Sculpted stepped base + tall fluted shaft + flared lotus capital!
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
      mat = new THREE.MeshPhysicalMaterial({
        map: this.getPillarTexture(),
        roughness: 0.34,
        metalness: 0.06,
        clearcoat: 0.25,
        envMapIntensity: 0.55,
      });
      this.matCache.set('pillar_mat', mat);
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Metallic gold rings at base & capital neck
    [-hh + height * 0.11, hh - height * 0.16].forEach((yPos) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, r * 0.085, 10, 24), this.goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = yPos;
      group.add(ring);
    });

    return group;
  }

  // ==================== 5. TEMPLE ARCH LINTEL BEAM (UNLOCKED LVL 51!) ====================
  createTempleLintelMesh(w, h, d) {
    const bevel = 0.05;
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

    let mat = this.matCache.get('lintel_mat');
    if (!mat) {
      mat = new THREE.MeshPhysicalMaterial({
        map: this.getLintelTexture(),
        roughness: 0.32,
        metalness: 0.08,
        clearcoat: 0.3,
        envMapIntensity: 0.55,
      });
      this.matCache.set('lintel_mat', mat);
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // ==================== 6. HEAVY 24K PHARAOH GOLD BLOCK (UNLOCKED LVL 101!) ====================
  createGoldBlockMesh(w, h, d) {
    const bevel = Math.min(w, h, d) * 0.1;
    const shape = makeRoundedRectShape(w - bevel * 2, h - bevel * 2, bevel * 1.1);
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

    let mat = this.matCache.get('gold_blk_mat');
    if (!mat) {
      mat = new THREE.MeshPhysicalMaterial({
        map: this.getGoldBlockTexture(),
        roughness: 0.16,
        metalness: 0.82,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        envMapIntensity: 0.95,
      });
      this.matCache.set('gold_blk_mat', mat);
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // ==================== 7. ANKH CRYSTAL OBELISK PRISM (UNLOCKED LVL 101!) ====================
  createCrystalPrismMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;

    // Gold pedestal base
    const base = new THREE.Mesh(new THREE.BoxGeometry(r * 1.75, height * 0.18, r * 1.75), this.goldMat);
    base.position.y = -hh + height * 0.09;
    base.castShadow = true;
    group.add(base);

    // Tapered glowing turquoise crystal shaft + pyramidion tip!
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.55, r * 0.82, height * 0.62, 4),
      new THREE.MeshPhysicalMaterial({
        color: 0x00e5ff,
        emissive: 0x0088cc,
        emissiveIntensity: 0.55,
        roughness: 0.06,
        metalness: 0.1,
        transparent: true,
        opacity: 0.86,
        clearcoat: 1.0,
      })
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

  // ==================== EXPLOSIVE SCARAB TNT URN ====================
  createTNTBarrelMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const pts = [
      new THREE.Vector2(0.001, -hh),
      new THREE.Vector2(r * 0.84, -hh),
      new THREE.Vector2(r * 0.96, -hh * 0.72),
      new THREE.Vector2(r * 1.08, 0),
      new THREE.Vector2(r * 0.96, hh * 0.72),
      new THREE.Vector2(r * 0.84, hh),
      new THREE.Vector2(0.001, hh),
    ];
    const geo = new THREE.LatheGeometry(pts, 28);
    const mat = new THREE.MeshPhysicalMaterial({
      map: this.getTNTTexture(),
      roughness: 0.24,
      metalness: 0.1,
      clearcoat: 0.65,
      envMapIntensity: 0.58,
      emissive: 0x4a050b,
      emissiveIntensity: 0.25,
    });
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
      new THREE.MeshStandardMaterial({
        color: 0xffe44d,
        emissive: 0xff8800,
        emissiveIntensity: 1.35,
        roughness: 0.15,
      })
    );
    spark.position.y = hh + r * 0.16;
    group.add(spark);

    return group;
  }

  // ==================== EGYPTIAN TEMPLE WOODEN/SANDSTONE TABLE ====================
  createWoodenTableGroup(width, depth, thickness = 0.36, doubleDeck = false) {
    const group = new THREE.Group();

    const makeDeck = (yOffset, w, d) => {
      const deckGroup = new THREE.Group();
      const bevel = 0.08;
      const shape = makeRoundedRectShape(w - bevel * 2, d - bevel * 2, 0.26);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
      geo.rotateX(Math.PI / 2);
      geo.center();

      const slab = new THREE.Mesh(geo, this.woodMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      deckGroup.add(slab);

      // Gleaming cream & gold pharaonic outer trim
      const rimShape = makeRoundedRectShape(w + 0.06, d + 0.06, 0.28);
      const holePath = makeRoundedRectShape(w - 0.14, d - 0.14, 0.2);
      rimShape.holes.push(holePath);
      const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
        depth: thickness * 0.38,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.025,
        bevelThickness: 0.025,
      });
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
    if (doubleDeck) {
      group.add(makeDeck(-thickness - 0.18, width * 0.94, depth * 0.92));
    }

    // Sculpted Egyptian Lotus Column Pedestal!
    const pedTop = doubleDeck ? -thickness - 0.34 : -thickness;
    const pedPts = [
      new THREE.Vector2(0.01, -2.25),
      new THREE.Vector2(0.95, -2.25),
      new THREE.Vector2(0.84, -1.96),
      new THREE.Vector2(0.46, -1.52),
      new THREE.Vector2(0.36, -0.68),
      new THREE.Vector2(0.62, -0.22),
      new THREE.Vector2(0.74, 0),
      new THREE.Vector2(0.01, 0),
    ];
    const pedGeo = new THREE.LatheGeometry(pedPts, 28);
    const ped = new THREE.Mesh(pedGeo, this.woodDarkMat);
    ped.position.y = pedTop;
    ped.castShadow = true;
    ped.receiveShadow = true;
    group.add(ped);

    // Turquoise & Gold Lotus Pedestal Collars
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

  // ==================== SEESAW FULCRUM & BALANCE BEAM (LEVELS 51+) ====================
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

    // Sculpted sandstone & gold support column grounded cleanly on the courtyard floor!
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

  // ==================== ANKH MAGIC TELEPORT PORTAL RING (LEVELS 101+) ====================
  createPortalRingMesh(isEntry = true) {
    const group = new THREE.Group();
    const glowColor = isEntry ? 0x00eaff : 0xffcc22;
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.12, 16, 36), this.goldMat);
    group.add(outerRing);

    const innerGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.07, 12, 32),
      new THREE.MeshBasicMaterial({ color: glowColor })
    );
    group.add(innerGlow);

    const swirl = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 28),
      new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      })
    );
    group.add(swirl);

    // 4 ornamental golden gems around ring
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.15, 0),
        isEntry ? this.turquoiseGemMat : this.goldMat
      );
      gem.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0.06);
      group.add(gem);
    }
    return group;
  }

  // ==================== LUXURY EGYPTIAN PHARAOH CANNON ====================
  createRoyalCannonGroup() {
    const root = new THREE.Group();
    const barrelPivot = new THREE.Group();
    barrelPivot.name = 'barrelPivot';

    const barrelPts = [
      new THREE.Vector2(0.01, -1.12),
      new THREE.Vector2(0.74, -1.06),
      new THREE.Vector2(0.84, -0.5),
      new THREE.Vector2(0.77, 0.2),
      new THREE.Vector2(0.62, 0.96),
      new THREE.Vector2(0.76, 1.12),
      new THREE.Vector2(0.76, 1.28),
      new THREE.Vector2(0.55, 1.28),
      new THREE.Vector2(0.47, 0.82),
      new THREE.Vector2(0.01, 0.82),
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 36);
    barrelGeo.rotateX(-Math.PI / 2);

    const lapisMat = new THREE.MeshPhysicalMaterial({
      color: 0x1652d8,
      roughness: 0.2,
      metalness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.72,
    });
    const crimsonMat = new THREE.MeshPhysicalMaterial({
      color: 0xd91838,
      roughness: 0.2,
      metalness: 0.14,
      clearcoat: 0.85,
      envMapIntensity: 0.7,
    });

    const barrel = new THREE.Mesh(barrelGeo, lapisMat);
    barrel.castShadow = true;
    barrelPivot.add(barrel);

    // Crimson & gold decorative breech stripe
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.83, 0.44, 32), crimsonMat);
    band.rotation.x = Math.PI / 2;
    band.position.z = 0.28;
    barrelPivot.add(band);

    // Flared 24K gold lotus muzzle ring + mid bands
    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.125, 16, 36), this.goldMat);
    muzzleRing.position.z = -1.2;
    barrelPivot.add(muzzleRing);

    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 14, 32), this.goldMat);
    midRing.position.z = -0.35;
    barrelPivot.add(midRing);

    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.81, 0.085, 14, 32), this.goldMat);
    rearRing.position.z = 0.54;
    barrelPivot.add(rearRing);

    // Glowing turquoise scarab gem mounted atop the cannon!
    const topBezel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 12, 24), this.goldMat);
    topBezel.rotation.x = Math.PI / 2;
    topBezel.position.set(0, 0.73, -0.52);
    barrelPivot.add(topBezel);

    const topGem = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), this.turquoiseGemMat);
    topGem.scale.set(1, 0.62, 1.15);
    topGem.position.set(0, 0.75, -0.52);
    topGem.name = 'chargeGem';
    barrelPivot.add(topGem);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 18), this.goldMat);
    pommel.position.z = 1.22;
    barrelPivot.add(pommel);

    const bore = new THREE.Mesh(
      new THREE.CircleGeometry(0.53, 24),
      new THREE.MeshBasicMaterial({ color: 0x0b1026 })
    );
    bore.position.z = -1.27;
    bore.rotation.y = Math.PI;
    barrelPivot.add(bore);

    root.add(barrelPivot);

    // Ornate golden-spoked chariot wheels
    [-0.88, 0.88].forEach((sideX) => {
      const wheel = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.16, 28), this.woodMat);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);

      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.09, 14, 28), this.goldMat);
      tire.rotation.y = Math.PI / 2;
      wheel.add(tire);

      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), this.turquoiseGemMat);
      hub.position.x = sideX > 0 ? 0.08 : -0.08;
      wheel.add(hub);

      wheel.position.set(sideX, -0.45, 0.1);
      root.add(wheel);
    });

    return { root, barrelPivot };
  }

  // ==================== GIANT PURPLE & GOLD PHARAOH HAMMER ====================
  createSwingingHammerGroup(headRadius = 0.68, headLength = 2.0, armLength = 5.4) {
    const pivot = new THREE.Group();

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, armLength, 18),
      this.goldMat
    );
    shaft.position.y = -armLength / 2;
    shaft.castShadow = true;
    pivot.add(shaft);

    const headGroup = new THREE.Group();
    headGroup.position.y = -armLength;

    const hl = headLength / 2;
    const pts = [
      new THREE.Vector2(0.01, -hl),
      new THREE.Vector2(headRadius * 0.85, -hl),
      new THREE.Vector2(headRadius, -hl + 0.18),
      new THREE.Vector2(headRadius * 1.04, 0),
      new THREE.Vector2(headRadius, hl - 0.18),
      new THREE.Vector2(headRadius * 0.85, hl),
      new THREE.Vector2(0.01, hl),
    ];
    const headGeo = new THREE.LatheGeometry(pts, 32);
    headGeo.rotateZ(Math.PI / 2);

    const headMat = new THREE.MeshPhysicalMaterial({
      color: 0x761fe8,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.85,
      envMapIntensity: 0.68,
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    // 3D Extruded Golden Pharaoh Crown Emblem on front face!
    const crownShape = new THREE.Shape();
    crownShape.moveTo(-0.42, -0.26);
    crownShape.lineTo(-0.48, 0.18);
    crownShape.lineTo(-0.18, -0.02);
    crownShape.lineTo(0, 0.3);
    crownShape.lineTo(0.18, -0.02);
    crownShape.lineTo(0.48, 0.18);
    crownShape.lineTo(0.42, -0.26);
    crownShape.closePath();

    const crownGeo = new THREE.ExtrudeGeometry(crownShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    crownGeo.center();
    const crownBadge = new THREE.Mesh(crownGeo, this.goldMat);
    crownBadge.position.set(0, 0, headRadius * 0.99);
    headGroup.add(crownBadge);

    [-hl + 0.12, hl - 0.12].forEach((xPos) => {
      const capRing = new THREE.Mesh(
        new THREE.TorusGeometry(headRadius * 0.95, 0.12, 12, 28),
        this.goldMat
      );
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

  // ==================== MOVING GOLDEN SCARAB SHIELD ====================
  createMovingShieldMesh(w = 1.65, h = 1.05, d = 0.36) {
    const shape = makeRoundedRectShape(w - 0.16, h - 0.16, 0.2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d - 0.12,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.08,
      bevelThickness: 0.06,
    });
    geo.center();
    const mesh = new THREE.Mesh(geo, this.goldMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), this.turquoiseGemMat);
    gem.position.z = d * 0.45;
    mesh.add(gem);
    return mesh;
  }

  // ==================== LUXURY SCULPTED 3D PROJECTILES (HERO UPGRADE!) ====================
  createProjectileMesh(mode = 'normal', radius = 0.38) {
    if (mode === 'rocket') {
      // Sculpted Winged Egyptian Horus Rocket (points along +Z for lookAt!)
      const rocket = new THREE.Group();
      const bodyPts = [
        new THREE.Vector2(0.01, -0.52),
        new THREE.Vector2(0.26, -0.48),
        new THREE.Vector2(0.32, -0.1),
        new THREE.Vector2(0.29, 0.38),
        new THREE.Vector2(0.18, 0.65),
        new THREE.Vector2(0.001, 0.9),
      ];
      const bodyGeo = new THREE.LatheGeometry(bodyPts, 28);
      bodyGeo.rotateX(Math.PI / 2);
      const body = new THREE.Mesh(
        bodyGeo,
        new THREE.MeshPhysicalMaterial({ color: 0xfff5de, roughness: 0.18, clearcoat: 0.9 })
      );
      rocket.add(body);

      // Glossy crimson nose cone cap
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.26, 0.5, 24),
        new THREE.MeshPhysicalMaterial({ color: 0xeb173b, roughness: 0.15, clearcoat: 1.0 })
      );
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 0.66;
      rocket.add(nose);

      // Gold nose ring & crimson belly stripe
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.045, 10, 24), this.goldMat);
      ring1.position.z = 0.4;
      rocket.add(ring1);

      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.312, 0.315, 0.22, 24),
        new THREE.MeshPhysicalMaterial({ color: 0xd91838, roughness: 0.2, clearcoat: 0.8 })
      );
      stripe.rotation.x = Math.PI / 2;
      stripe.position.z = -0.12;
      rocket.add(stripe);

      // Turquoise sapphire porthole with gold bezel
      const port = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), this.turquoiseGemMat);
      port.position.set(0, 0.25, 0.12);
      rocket.add(port);

      // 3 Swept Golden Falcon Wings at -Z
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.42), this.goldMat);
        fin.position.set(Math.cos(ang) * 0.34, Math.sin(ang) * 0.34, -0.34);
        fin.rotation.z = ang;
        rocket.add(fin);
      }

      // Twin-layer glowing exhaust flame at -Z
      const flameOuter = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.62, 16),
        new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.88 })
      );
      flameOuter.rotation.x = -Math.PI / 2;
      flameOuter.position.z = -0.78;
      rocket.add(flameOuter);

      const flameCore = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.4, 14),
        new THREE.MeshBasicMaterial({ color: 0xfff59e })
      );
      flameCore.rotation.x = -Math.PI / 2;
      flameCore.position.z = -0.7;
      rocket.add(flameCore);

      return rocket;
    }

    // MULTI-PART SCULPTED 3D PHARAOH JEWELED ORB (Zero flat cheap spheres!)
    const orb = new THREE.Group();

    const coreMat = new THREE.MeshPhysicalMaterial({
      map: this.getPharaohOrbCoreTexture(mode),
      roughness: 0.12,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      emissive: mode === 'star' ? 0xc41888 : mode === 'mega' ? 0x3b0818 : 0x054659,
      emissiveIntensity: mode === 'star' ? 0.55 : 0.24,
      envMapIntensity: 0.95,
    });

    const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), coreMat);
    coreMesh.castShadow = true;
    orb.add(coreMesh);

    if (mode === 'star') {
      // Faceted glowing crystal star burst + dual golden gyro rings!
      const starRing1 = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.12, radius * 0.11, 14, 32), this.goldMat);
      orb.add(starRing1);
      const starRing2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.12, radius * 0.1, 14, 32), this.goldMat);
      starRing2.rotation.y = Math.PI / 2;
      orb.add(starRing2);
      const glow = new THREE.Mesh(
        new THREE.OctahedronGeometry(radius * 0.95, 0),
        new THREE.MeshPhysicalMaterial({
          color: 0xff5ce6,
          emissive: 0xff22cc,
          emissiveIntensity: 0.65,
          roughness: 0.08,
          clearcoat: 1.0,
        })
      );
      orb.add(glow);
      return orb;
    }

    // Sculpted 3D Metallic Gold Armillary Equatorial & Meridian Bands!
    const bandRadius = radius * 0.99;
    const tube = radius * (mode === 'mega' ? 0.11 : 0.095);

    const eqBand = new THREE.Mesh(new THREE.TorusGeometry(bandRadius, tube, 14, 32), this.goldMat);
    eqBand.rotation.x = Math.PI / 2;
    orb.add(eqBand);

    const merBand = new THREE.Mesh(new THREE.TorusGeometry(bandRadius, tube * 0.85, 12, 32), this.goldMat);
    orb.add(merBand);

    // 6 Sculpted 3D Golden Medallion Studs / Star Crests mounted on cardinal axes!
    const studGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.28, radius * 0.12, 6);
    const gemGeo = new THREE.SphereGeometry(radius * 0.14, 12, 10);
    const axes = [
      [1, 0, 0, 0, 0, -Math.PI / 2],
      [-1, 0, 0, 0, 0, Math.PI / 2],
      [0, 1, 0, 0, 0, 0],
      [0, -1, 0, Math.PI, 0, 0],
      [0, 0, 1, Math.PI / 2, 0, 0],
      [0, 0, -1, -Math.PI / 2, 0, 0],
    ];
    axes.forEach(([ax, ay, az, rx, ry, rz]) => {
      const stud = new THREE.Mesh(studGeo, this.goldMat);
      stud.position.set(ax * radius * 0.95, ay * radius * 0.95, az * radius * 0.95);
      stud.rotation.set(rx, ry, rz);
      orb.add(stud);

      const jewel = new THREE.Mesh(
        gemGeo,
        mode === 'mega' ? this.goldMat : this.turquoiseGemMat
      );
      jewel.position.set(ax * radius * 1.02, ay * radius * 1.02, az * radius * 1.02);
      orb.add(jewel);
    });

    return orb;
  }
}

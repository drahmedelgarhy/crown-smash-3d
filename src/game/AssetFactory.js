import * as THREE from 'three';

export const PALETTE = {
  red: { main: '#f4334d', light: '#ff6e7f', dark: '#b3122c', band: '#ffd94a' },
  blue: { main: '#2575ff', light: '#68a6ff', dark: '#1045b5', band: '#ffdc4d' },
  yellow: { main: '#ffb81c', light: '#ffe169', dark: '#d47c00', band: '#fff6d1' },
  purple: { main: '#8b3dff', light: '#bd85ff', dark: '#5414b8', band: '#ffd740' },
  green: { main: '#24c96b', light: '#6ef09c', dark: '#0d8743', band: '#ffe052' },
  orange: { main: '#ff6f22', light: '#ffaa5e', dark: '#c94100', band: '#ffe566' },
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

    // Shared glossy metallic gold material
    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xffcd38,
      roughness: 0.22,
      metalness: 0.62,
      emissive: 0x3b2200,
      emissiveIntensity: 0.14,
    });

    this.creamMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      roughness: 0.3,
      metalness: 0.08,
    });

    this.woodMat = new THREE.MeshStandardMaterial({
      map: this.getWoodTexture(),
      roughness: 0.34,
      metalness: 0.04,
    });

    this.woodDarkMat = new THREE.MeshStandardMaterial({
      color: 0x9b5020,
      roughness: 0.4,
      metalness: 0.06,
    });
  }

  getWoodTexture() {
    if (this.texCache.has('wood')) return this.texCache.get('wood');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#c67332');
    grad.addColorStop(0.5, '#e2964c');
    grad.addColorStop(1, '#bd6c2c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Soft cartoon wood grain planks
    ctx.strokeStyle = 'rgba(122, 55, 14, 0.22)';
    ctx.lineWidth = 6;
    for (let y = 24; y < 512; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 64) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + y) * 5);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    this.texCache.set('wood', tex);
    return tex;
  }

  getCanisterTexture(colorKey) {
    const key = `can_${colorKey}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const pal = PALETTE[colorKey] || PALETTE.red;

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Rich vertical glossy gradient
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, pal.light);
    bg.addColorStop(0.18, pal.main);
    bg.addColorStop(0.82, pal.main);
    bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle vertical toy flutes / glossy ribs
    const ribs = 16;
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const rx = i * step;
      const rg = ctx.createLinearGradient(rx, 0, rx + step, 0);
      rg.addColorStop(0, 'rgba(255,255,255,0.16)');
      rg.addColorStop(0.45, 'rgba(255,255,255,0.0)');
      rg.addColorStop(0.85, 'rgba(0,0,0,0.14)');
      rg.addColorStop(1, 'rgba(255,255,255,0.08)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, 58, step, 396);
    }

    // Metallic gold decorative trim bands top & bottom
    const drawTrim = (yPos) => {
      const tg = ctx.createLinearGradient(0, yPos, 0, yPos + 36);
      tg.addColorStop(0, '#fff29e');
      tg.addColorStop(0.45, '#ffbe1a');
      tg.addColorStop(1, '#c97600');
      ctx.fillStyle = tg;
      ctx.fillRect(0, yPos, 512, 34);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(0, yPos + 4, 512, 6);
    };
    drawTrim(24);
    drawTrim(454);

    // Center royal crown motifs printed cleanly around canister
    for (let i = 0; i < 4; i++) {
      const cx = i * 128 + 64;
      const cy = 256;
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      drawCrownPath(ctx, cx, cy + 4, 54);
      ctx.fill();

      ctx.fillStyle = pal.band;
      drawCrownPath(ctx, cx, cy, 52);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.texCache.set(key, tex);
    return tex;
  }

  getCrownBlockTexture(cracked = false) {
    const key = cracked ? 'crown_block_cracked' : 'crown_block_clean';
    if (this.texCache.has(key)) return this.texCache.get(key);

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Vibrant Royal Blue Stone/Toy Block
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#448dff');
    grad.addColorStop(0.5, '#2264e8');
    grad.addColorStop(1, '#123ea8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Soft bevel frame inset
    ctx.strokeStyle = 'rgba(155, 212, 255, 0.52)';
    ctx.lineWidth = 22;
    ctx.strokeRect(24, 24, 464, 464);

    ctx.strokeStyle = 'rgba(9, 32, 102, 0.35)';
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, 428, 428);

    // Embossed Golden Crown emblem in center
    ctx.save();
    ctx.fillStyle = 'rgba(10, 26, 78, 0.45)';
    drawCrownPath(ctx, 256, 264, 210);
    ctx.fill();

    const cg = ctx.createLinearGradient(256, 175, 256, 330);
    cg.addColorStop(0, '#fff4a3');
    cg.addColorStop(0.45, '#ffcc24');
    cg.addColorStop(1, '#d97a00');
    ctx.fillStyle = cg;
    drawCrownPath(ctx, 256, 252, 204);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#994e00';
    ctx.stroke();
    ctx.restore();

    if (cracked) {
      // Dramatic cartoon fracture lines!
      ctx.strokeStyle = '#0c1f5e';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const drawCracks = () => {
        ctx.beginPath();
        ctx.moveTo(65, 85);
        ctx.lineTo(155, 165);
        ctx.lineTo(225, 215);
        ctx.lineTo(295, 315);
        ctx.lineTo(430, 420);

        ctx.moveTo(225, 215);
        ctx.lineTo(355, 130);
        ctx.lineTo(445, 70);

        ctx.moveTo(155, 165);
        ctx.lineTo(95, 310);
        ctx.lineTo(50, 410);

        ctx.moveTo(295, 315);
        ctx.lineTo(210, 435);
        ctx.stroke();
      };
      drawCracks();
      ctx.strokeStyle = 'rgba(205, 236, 255, 0.9)';
      ctx.lineWidth = 4;
      drawCracks();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.texCache.set(key, tex);
    return tex;
  }

  getTNTTexture() {
    if (this.texCache.has('tnt')) return this.texCache.get('tnt');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Crimson fiery body
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#ff4d4d');
    bg.addColorStop(0.5, '#e0162b');
    bg.addColorStop(1, '#990819');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Bold diagonal candy/hazard stripes
    ctx.fillStyle = 'rgba(255, 224, 102, 0.28)';
    for (let i = -512; i < 1024; i += 72) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 30, 0);
      ctx.lineTo(i - 220, 512);
      ctx.lineTo(i - 250, 512);
      ctx.closePath();
      ctx.fill();
    }

    // Center dark crimson band with 4 glowing yellow star & TNT badges around 360 deg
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

  getStarBallTexture(mode = 'normal') {
    const key = `ball_${mode}`;
    if (this.texCache.has(key)) return this.texCache.get(key);

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    if (mode === 'star') {
      const g = ctx.createLinearGradient(0, 0, 512, 256);
      g.addColorStop(0, '#ffe854');
      g.addColorStop(0.5, '#ff68c4');
      g.addColorStop(1, '#ffe854');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#ffffff';
        drawStarPath(ctx, i * 128 + 64, 128, 38, 17, 5);
        ctx.fill();
      }
    } else if (mode === 'infinity') {
      const colors = ['#ff3b6b', '#ffbe26', '#2ee58d', '#2ca3ff', '#a84eff', '#ff3b6b'];
      const stripeW = 512 / colors.length;
      colors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(i * stripeW, 0, stripeW + 2, 256);
      });
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        drawStarPath(ctx, i * 128 + 64, 128, 30, 14, 5);
        ctx.fill();
      }
    } else if (mode === 'mega') {
      ctx.fillStyle = '#1d2b53';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#ff384d';
      ctx.fillRect(0, 74, 512, 108);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(0, 66, 512, 12);
      ctx.fillRect(0, 178, 512, 12);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#ffe46b';
        drawStarPath(ctx, i * 128 + 64, 128, 36, 16, 5);
        ctx.fill();
      }
    } else {
      // Iconic Royal Smash Red / White / Royal Blue Star Cannonball!
      const stripes = ['#f22b44', '#ffffff', '#2272ff', '#ffffff', '#f22b44', '#ffffff', '#2272ff', '#ffffff'];
      const sw = 512 / stripes.length;
      stripes.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(i * sw, 0, sw + 1, 256);
      });
      // Center gold band + stars
      ctx.fillStyle = '#ffd138';
      ctx.fillRect(0, 108, 512, 40);
      for (let i = 0; i < 4; i++) {
        const cx = i * 128 + 64;
        ctx.fillStyle = '#1b5de0';
        ctx.beginPath();
        ctx.arc(cx, 128, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        drawStarPath(ctx, cx, 128, 24, 11, 5);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set(key, tex);
    return tex;
  }

  getHammerTexture() {
    if (this.texCache.has('hammer')) return this.texCache.get('hammer');
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#a34cff');
    grad.addColorStop(0.5, '#7724e6');
    grad.addColorStop(1, '#4b0da6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Golden crown emblems around hammer head
    for (let i = 0; i < 2; i++) {
      const cx = i * 256 + 128;
      ctx.fillStyle = 'rgba(35, 0, 82, 0.4)';
      drawCrownPath(ctx, cx, 266, 170);
      ctx.fill();

      const cg = ctx.createLinearGradient(cx, 180, cx, 320);
      cg.addColorStop(0, '#fff29c');
      cg.addColorStop(0.5, '#ffc821');
      cg.addColorStop(1, '#d97a00');
      ctx.fillStyle = cg;
      drawCrownPath(ctx, cx, 256, 164);
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#9e5200';
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.texCache.set('hammer', tex);
    return tex;
  }

  // Smooth beveled glossy toy canister (cylindrical)
  createCanisterMesh(radius, height, colorKey = 'red') {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const bev = Math.min(r * 0.22, height * 0.14);

    const geoKey = `can_geo_${r.toFixed(2)}_${height.toFixed(2)}`;
    let bodyGeo = this.geoCache.get(geoKey);
    if (!bodyGeo) {
      // Sculpted rounded profile using LatheGeometry
      const pts = [
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(r - bev, -hh),
        new THREE.Vector2(r, -hh + bev * 0.8),
        new THREE.Vector2(r * 1.03, -hh + bev * 1.5),
        new THREE.Vector2(r * 0.99, -hh + bev * 2.1),
        new THREE.Vector2(r, 0),
        new THREE.Vector2(r * 0.99, hh - bev * 2.1),
        new THREE.Vector2(r * 1.03, hh - bev * 1.5),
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
      mat = new THREE.MeshStandardMaterial({
        map: this.getCanisterTexture(colorKey),
        roughness: 0.24,
        metalness: 0.06,
        envMapIntensity: 0.55,
      });
      this.matCache.set(matKey, mat);
    }

    const mesh = new THREE.Mesh(bodyGeo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Top gleaming gold dome cap accent
    const capGeo = new THREE.CylinderGeometry(r * 0.72, r * 0.8, height * 0.06, 20);
    const cap = new THREE.Mesh(capGeo, this.goldMat);
    cap.position.y = hh - height * 0.015;
    cap.castShadow = true;
    group.add(cap);

    return group;
  }

  // Destructible Royal Blue Crown Block (beveled cube / brick)
  createCrownBlockMesh(w, h, d) {
    const geoKey = `blk_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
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
        const px = pos.getX(i);
        const py = pos.getY(i);
        uv.setXY(i, (px / w) + 0.5, (py / h) + 0.5);
      }
      uv.needsUpdate = true;
      this.geoCache.set(geoKey, geo);
    }

    const cleanMat = new THREE.MeshStandardMaterial({
      map: this.getCrownBlockTexture(false),
      roughness: 0.28,
      metalness: 0.08,
      envMapIntensity: 0.58,
    });
    const crackedMat = new THREE.MeshStandardMaterial({
      map: this.getCrownBlockTexture(true),
      roughness: 0.34,
      metalness: 0.06,
      envMapIntensity: 0.52,
    });

    const mesh = new THREE.Mesh(geo, cleanMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.cleanMat = cleanMat;
    mesh.userData.crackedMat = crackedMat;
    return mesh;
  }

  // Explosive TNT Star Barrel
  createTNTBarrelMesh(radius, height) {
    const group = new THREE.Group();
    const r = radius;
    const hh = height / 2;
    const pts = [
      new THREE.Vector2(0.001, -hh),
      new THREE.Vector2(r * 0.84, -hh),
      new THREE.Vector2(r * 0.96, -hh * 0.72),
      new THREE.Vector2(r * 1.07, 0),
      new THREE.Vector2(r * 0.96, hh * 0.72),
      new THREE.Vector2(r * 0.84, hh),
      new THREE.Vector2(0.001, hh),
    ];
    const geo = new THREE.LatheGeometry(pts, 28);
    const mat = new THREE.MeshStandardMaterial({
      map: this.getTNTTexture(),
      roughness: 0.26,
      metalness: 0.08,
      envMapIntensity: 0.55,
      emissive: 0x4a050b,
      emissiveIntensity: 0.22,
    });
    const barrel = new THREE.Mesh(geo, mat);
    barrel.rotation.y = Math.PI / 4; // Face bold TNT emblem straight toward player!
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    group.add(barrel);

    // Golden metal barrel hoops
    [-hh * 0.62, hh * 0.62].forEach((yPos) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.075, 10, 28), this.goldMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = yPos;
      group.add(hoop);
    });

    // Glowing golden fuse orb on top
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.22, 14, 14),
      new THREE.MeshStandardMaterial({
        color: 0xffe44d,
        emissive: 0xff9900,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      })
    );
    spark.position.y = hh + r * 0.14;
    group.add(spark);

    return group;
  }

  // Glossy Royal Wooden Table with optional Double Deck & Sculpted Pedestal
  createWoodenTableGroup(width, depth, thickness = 0.36, doubleDeck = false) {
    const group = new THREE.Group();

    const makeDeck = (yOffset, w, d) => {
      const deckGroup = new THREE.Group();
      const bevel = 0.08;
      const shape = makeRoundedRectShape(w - bevel * 2, d - bevel * 2, 0.28);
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

      // Cream & gold ornamental edge trim ring (signature Royal Smash detail!)
      const rimShape = makeRoundedRectShape(w + 0.06, d + 0.06, 0.3);
      const holePath = makeRoundedRectShape(w - 0.14, d - 0.14, 0.22);
      rimShape.holes.push(holePath);
      const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
        depth: thickness * 0.36,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.025,
        bevelThickness: 0.025,
      });
      rimGeo.rotateX(Math.PI / 2);
      rimGeo.center();
      const rim = new THREE.Mesh(rimGeo, this.creamMat);
      rim.position.y = 0.02;
      rim.receiveShadow = true;
      deckGroup.add(rim);

      deckGroup.position.y = yOffset;
      return deckGroup;
    };

    // Main top deck rests with top surface at y = 0
    group.add(makeDeck(-thickness / 2, width, depth));

    if (doubleDeck) {
      group.add(makeDeck(-thickness - 0.18, width * 0.94, depth * 0.92));
    }

    const pedTop = doubleDeck ? -thickness - 0.34 : -thickness;
    const pedPts = [
      new THREE.Vector2(0.01, -2.2),
      new THREE.Vector2(0.85, -2.2),
      new THREE.Vector2(0.75, -1.95),
      new THREE.Vector2(0.42, -1.5),
      new THREE.Vector2(0.28, -0.7),
      new THREE.Vector2(0.54, -0.2),
      new THREE.Vector2(0.68, 0),
      new THREE.Vector2(0.01, 0),
    ];
    const pedGeo = new THREE.LatheGeometry(pedPts, 28);
    const ped = new THREE.Mesh(pedGeo, this.woodDarkMat);
    ped.position.y = pedTop;
    ped.castShadow = true;
    ped.receiveShadow = true;
    group.add(ped);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 12, 28), this.goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = pedTop - 0.3;
    group.add(ring);

    const ringLow = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 12, 28), this.goldMat);
    ringLow.rotation.x = Math.PI / 2;
    ringLow.position.y = pedTop - 1.85;
    group.add(ringLow);

    return group;
  }

  // Detailed 3D Royal Cannon (foreground shooter!)
  createRoyalCannonGroup() {
    const root = new THREE.Group();
    const barrelPivot = new THREE.Group();
    barrelPivot.name = 'barrelPivot';

    const barrelPts = [
      new THREE.Vector2(0.01, -1.1),
      new THREE.Vector2(0.72, -1.05),
      new THREE.Vector2(0.82, -0.5),
      new THREE.Vector2(0.76, 0.2),
      new THREE.Vector2(0.62, 0.95),
      new THREE.Vector2(0.72, 1.08),
      new THREE.Vector2(0.72, 1.24),
      new THREE.Vector2(0.54, 1.24),
      new THREE.Vector2(0.46, 0.8),
      new THREE.Vector2(0.01, 0.8),
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 32);
    barrelGeo.rotateX(-Math.PI / 2);

    const redMat = new THREE.MeshStandardMaterial({
      color: 0xe61c38,
      roughness: 0.22,
      metalness: 0.12,
      envMapIntensity: 0.65,
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x1a5ee8,
      roughness: 0.22,
      metalness: 0.12,
      envMapIntensity: 0.65,
    });

    const barrel = new THREE.Mesh(barrelGeo, redMat);
    barrel.castShadow = true;
    barrelPivot.add(barrel);

    const blueBand = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.52, 32), blueMat);
    blueBand.rotation.x = Math.PI / 2;
    blueBand.position.z = -0.62;
    barrelPivot.add(blueBand);

    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.11, 14, 32), this.goldMat);
    muzzleRing.position.z = -1.16;
    barrelPivot.add(muzzleRing);

    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.085, 12, 32), this.goldMat);
    midRing.position.z = -0.32;
    barrelPivot.add(midRing);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), this.goldMat);
    pommel.position.z = 1.18;
    barrelPivot.add(pommel);

    const crestGeo = new THREE.ConeGeometry(0.18, 0.24, 5);
    const crest = new THREE.Mesh(crestGeo, this.goldMat);
    crest.position.set(0, 0.76, -0.62);
    barrelPivot.add(crest);

    const bore = new THREE.Mesh(
      new THREE.CircleGeometry(0.52, 24),
      new THREE.MeshBasicMaterial({ color: 0x160a1e })
    );
    bore.position.z = -1.24;
    bore.rotation.y = Math.PI;
    barrelPivot.add(bore);

    root.add(barrelPivot);

    [-0.86, 0.86].forEach((sideX) => {
      const wheel = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.18, 24), this.woodMat);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);

      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 12, 24), this.goldMat);
      tire.rotation.y = Math.PI / 2;
      wheel.add(tire);

      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), this.goldMat);
      hub.position.x = sideX > 0 ? 0.08 : -0.08;
      wheel.add(hub);

      wheel.position.set(sideX, -0.45, 0.1);
      root.add(wheel);
    });

    return { root, barrelPivot };
  }

  // Giant Swinging Purple & Gold Crown Hammer with crisp 3D extruded golden crown emblem!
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

    const headMat = new THREE.MeshStandardMaterial({
      color: 0x7b24eb,
      roughness: 0.24,
      metalness: 0.1,
      envMapIntensity: 0.65,
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    // Crisp 3D extruded Golden Crown emblem mounted cleanly on the front face!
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

    // Thick gold end caps on both mallet faces
    [-hl + 0.12, hl - 0.12].forEach((xPos) => {
      const capRing = new THREE.Mesh(
        new THREE.TorusGeometry(headRadius * 0.95, 0.12, 12, 28),
        this.goldMat
      );
      capRing.rotation.y = Math.PI / 2;
      capRing.position.x = xPos;
      headGroup.add(capRing);
    });

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.32, 18),
      this.goldMat
    );
    collar.position.y = headRadius * 0.92;
    headGroup.add(collar);

    pivot.add(headGroup);
    return { pivot, headGroup };
  }

  // Sliding Golden Royal Shield Bumper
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

    const ruby = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 1),
      new THREE.MeshStandardMaterial({
        color: 0xff2957,
        roughness: 0.15,
        metalness: 0.2,
        emissive: 0x660018,
        emissiveIntensity: 0.35,
      })
    );
    ruby.position.z = d * 0.45;
    mesh.add(ruby);

    return mesh;
  }

  // Projectile Meshes — Rocket points along +Z so Three.js mesh.lookAt(target) aims nose-first!
  createProjectileMesh(mode = 'normal', radius = 0.36) {
    if (mode === 'rocket') {
      const rocket = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.9, 20),
        new THREE.MeshStandardMaterial({ color: 0xfff6e5, roughness: 0.25, metalness: 0.08 })
      );
      body.rotation.x = Math.PI / 2;
      rocket.add(body);

      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.268, 0.275, 0.28, 20),
        new THREE.MeshStandardMaterial({ color: 0xff8c12, roughness: 0.25 })
      );
      stripe.rotation.x = Math.PI / 2;
      rocket.add(stripe);

      // Sharp ruby nose cone pointing forward along +Z
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.25, 0.48, 20),
        new THREE.MeshStandardMaterial({ color: 0xf42241, roughness: 0.2 })
      );
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 0.66;
      rocket.add(nose);

      // 3 golden tail fins at -Z
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.34), this.goldMat);
        fin.position.set(Math.cos(ang) * 0.28, Math.sin(ang) * 0.28, -0.32);
        fin.rotation.z = ang;
        rocket.add(fin);
      }

      // Glowing thruster flame trailing behind at -Z
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.19, 0.5, 14),
        new THREE.MeshBasicMaterial({ color: 0xffd233 })
      );
      flame.rotation.x = -Math.PI / 2;
      flame.position.z = -0.68;
      rocket.add(flame);

      return rocket;
    }

    const geo = new THREE.SphereGeometry(radius, 24, 20);
    const mat = new THREE.MeshStandardMaterial({
      map: this.getStarBallTexture(mode),
      roughness: 0.18,
      metalness: 0.1,
      envMapIntensity: 0.65,
      emissive: mode === 'star' ? 0x662244 : 0x000000,
      emissiveIntensity: mode === 'star' ? 0.35 : 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  }
}

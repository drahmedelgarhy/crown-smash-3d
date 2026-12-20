// EGYSMASH — Phase 4 Real Playable AAA Visual Quality Benchmark
// Uses real Blender 4.0.2 GLB assets via GLTFLoader, paired procedural PBR textures
// (albedo + bump + roughness), real-time PCFSoftShadowMap (2048x2048), PMREMGenerator
// RoomEnvironment IBL, ACESFilmicToneMapping, GLSL golden-hour sky & animated Nile water,
// sculpted 3D dunes/pyramids/palms, cannon-es live firing demo, and the redesigned
// chunky rounded "الدور 167" UI identity.
// Completely isolated behind ?benchmark=1 — does NOT mutate production saves or gameplay.

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import './benchmark.css';

// ==================== PAIRED PROCEDURAL PBR TEXTURE GENERATORS ====================
function seededNoise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { c, ctx: c.getContext('2d') };
}

function wrapRepeat(tex, rx = 1, ry = 1, isColor = true) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSandstonePBR(baseHex = '#e6c186', mortarHex = '#a67b46', seed = 101) {
  const S = 512;
  const rng = seededNoise(seed);
  const { c: colC, ctx: col } = makeCanvas(S);
  const { c: bmpC, ctx: bmp } = makeCanvas(S);
  const { c: rghC, ctx: rgh } = makeCanvas(S);

  col.fillStyle = baseHex;
  col.fillRect(0, 0, S, S);
  bmp.fillStyle = '#c8c8c8';
  bmp.fillRect(0, 0, S, S);
  rgh.fillStyle = '#c4c4c4';
  rgh.fillRect(0, 0, S, S);

  // Subtle ashlar stone blocks with warm tonal variation
  const rows = 6;
  const rowH = S / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (S / 8);
    const cols = 4;
    const colW = S / cols;
    for (let k = -1; k <= cols; k++) {
      const bx = k * colW + offset;
      const by = r * rowH;
      const tint = (rng() - 0.5) * 18;
      col.fillStyle = `rgba(${tint > 0 ? 255 : 90}, ${tint > 0 ? 235 : 55}, ${tint > 0 ? 185 : 20}, ${Math.abs(tint) / 210})`;
      col.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);
      const bv = Math.floor(175 + (rng() - 0.5) * 32);
      bmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      bmp.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);
      const rv = Math.floor(185 + (rng() - 0.5) * 40);
      rgh.fillStyle = `rgb(${rv},${rv},${rv})`;
      rgh.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);
    }
    // Mortar joint
    col.fillStyle = mortarHex;
    col.globalAlpha = 0.52;
    col.fillRect(0, r * rowH - 2, S, 4);
    col.globalAlpha = 1;
    bmp.fillStyle = '#404040';
    bmp.fillRect(0, r * rowH - 3, S, 5);
    rgh.fillStyle = '#efefef';
    rgh.fillRect(0, r * rowH - 3, S, 5);
  }
  for (let k = 0; k < 4; k++) {
    for (let r = 0; r < rows; r++) {
      const x = ((k * S) / 4 + (r % 2) * (S / 8)) % S;
      col.fillStyle = mortarHex;
      col.globalAlpha = 0.45;
      col.fillRect(x - 2, r * rowH, 4, rowH);
      col.globalAlpha = 1;
      bmp.fillStyle = '#454545';
      bmp.fillRect(x - 2, r * rowH, 4, rowH);
    }
  }
  // Fine mineral grain
  for (let i = 0; i < 3600; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const sz = 1 + rng() * 2.2;
    const dark = rng() > 0.5;
    col.fillStyle = dark ? 'rgba(95,60,25,0.09)' : 'rgba(255,248,224,0.10)';
    col.fillRect(x, y, sz, sz);
    bmp.fillStyle = dark ? 'rgba(60,60,60,0.2)' : 'rgba(240,240,240,0.2)';
    bmp.fillRect(x, y, sz, sz);
  }
  return {
    map: wrapRepeat(new THREE.CanvasTexture(colC), 1.4, 1.4, true),
    bumpMap: wrapRepeat(new THREE.CanvasTexture(bmpC), 1.4, 1.4, false),
    roughnessMap: wrapRepeat(new THREE.CanvasTexture(rghC), 1.4, 1.4, false),
  };
}

function makeCourtyardTilePBR() {
  const S = 1024;
  const rng = seededNoise(77);
  const { c: colC, ctx: col } = makeCanvas(S);
  const { c: bmpC, ctx: bmp } = makeCanvas(S);
  const { c: rghC, ctx: rgh } = makeCanvas(S);

  col.fillStyle = '#f2dec0';
  col.fillRect(0, 0, S, S);
  bmp.fillStyle = '#d4d4d4';
  bmp.fillRect(0, 0, S, S);
  rgh.fillStyle = '#a0a0a0';
  rgh.fillRect(0, 0, S, S);

  const tiles = 4;
  const step = S / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const px = x * step;
      const py = y * step;
      const warm = (x + y) % 2 === 0;
      col.fillStyle = warm ? '#f3dfc2' : '#e7caa0';
      col.fillRect(px + 8, py + 8, step - 16, step - 16);
      // Decorative corner diamond turquoise/gold inlay
      col.fillStyle = (x + y) % 2 === 0 ? '#189e98' : '#2156be';
      col.beginPath();
      col.moveTo(px + step / 2, py + 22);
      col.lineTo(px + step / 2 + 18, py + 40);
      col.lineTo(px + step / 2, py + 58);
      col.lineTo(px + step / 2 - 18, py + 40);
      col.closePath();
      col.fill();
      col.strokeStyle = '#d9a42a';
      col.lineWidth = 4;
      col.strokeRect(px + 18, py + 18, step - 36, step - 36);

      // Grout channels
      bmp.fillStyle = '#282828';
      bmp.fillRect(px, py, step, 10);
      bmp.fillRect(px, py, 10, step);
      rgh.fillStyle = '#f0f0f0';
      rgh.fillRect(px, py, step, 10);
      rgh.fillRect(px, py, 10, step);
      rgh.fillStyle = warm ? '#8c8c8c' : '#9c9c9c';
      rgh.fillRect(px + 18, py + 18, step - 36, step - 36);
    }
  }
  for (let i = 0; i < 6500; i++) {
    col.fillStyle = rng() > 0.5 ? 'rgba(130,86,40,0.06)' : 'rgba(255,252,240,0.08)';
    col.fillRect(rng() * S, rng() * S, 2.5, 2.5);
  }
  return {
    map: wrapRepeat(new THREE.CanvasTexture(colC), 3.6, 3.6, true),
    bumpMap: wrapRepeat(new THREE.CanvasTexture(bmpC), 3.6, 3.6, false),
    roughnessMap: wrapRepeat(new THREE.CanvasTexture(rghC), 3.6, 3.6, false),
  };
}

function makeWoodPBR() {
  const S = 512;
  const rng = seededNoise(314);
  const { c: colC, ctx: col } = makeCanvas(S);
  const { c: bmpC, ctx: bmp } = makeCanvas(S);
  col.fillStyle = '#995322';
  col.fillRect(0, 0, S, S);
  bmp.fillStyle = '#909090';
  bmp.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    const wave = Math.sin(y * 0.06) * 0.5 + 0.5;
    const fine = Math.sin(y * 0.37 + Math.sin(y * 0.03) * 4) * 0.5 + 0.5;
    const shade = wave * 0.55 + fine * 0.45;
    col.fillStyle = `rgba(${Math.floor(55 + shade * 110)}, ${Math.floor(25 + shade * 55)}, ${Math.floor(10 + shade * 24)}, 0.45)`;
    col.fillRect(0, y, S, 1.5);
    const bv = Math.floor(80 + shade * 120);
    bmp.fillStyle = `rgb(${bv},${bv},${bv})`;
    bmp.fillRect(0, y, S, 1.5);
  }
  // Subtle plank seams
  for (let p = 1; p < 4; p++) {
    const py = (p * S) / 4;
    col.fillStyle = 'rgba(42,16,6,0.55)';
    col.fillRect(0, py - 2, S, 4);
    bmp.fillStyle = '#202020';
    bmp.fillRect(0, py - 2, S, 4);
  }
  for (let i = 0; i < 400; i++) {
    col.fillStyle = 'rgba(255,210,150,0.06)';
    col.fillRect(rng() * S, rng() * S, 18 + rng() * 34, 1);
  }
  return {
    map: wrapRepeat(new THREE.CanvasTexture(colC), 1.0, 1.0, true),
    bumpMap: wrapRepeat(new THREE.CanvasTexture(bmpC), 1.0, 1.0, false),
  };
}

function makeMarblePBR() {
  const S = 512;
  const rng = seededNoise(99);
  const { c: colC, ctx: col } = makeCanvas(S);
  const { c: bmpC, ctx: bmp } = makeCanvas(S);
  col.fillStyle = '#faf5ec';
  col.fillRect(0, 0, S, S);
  bmp.fillStyle = '#d8d8d8';
  bmp.fillRect(0, 0, S, S);
  for (let v = 0; v < 18; v++) {
    const startY = rng() * S;
    col.beginPath();
    bmp.beginPath();
    col.moveTo(0, startY);
    bmp.moveTo(0, startY);
    let y = startY;
    for (let x = 0; x <= S; x += 16) {
      y += (rng() - 0.5) * 28 + Math.sin(x * 0.02 + v) * 8;
      col.lineTo(x, y);
      bmp.lineTo(x, y);
    }
    col.strokeStyle = v % 3 === 0 ? 'rgba(198,162,92,0.34)' : 'rgba(165,152,135,0.22)';
    col.lineWidth = 1.5 + rng() * 4.5;
    col.stroke();
    bmp.strokeStyle = 'rgba(120,120,120,0.25)';
    bmp.lineWidth = 2;
    bmp.stroke();
  }
  return {
    map: wrapRepeat(new THREE.CanvasTexture(colC), 1, 1, true),
    bumpMap: wrapRepeat(new THREE.CanvasTexture(bmpC), 1, 1, false),
  };
}

function makeCeramicPBR() {
  const S = 512;
  const { c, ctx } = makeCanvas(S);
  const grad = ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#0ea5a8');
  grad.addColorStop(0.5, '#097f96');
  grad.addColorStop(1, '#0c4f8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  // Hand-painted Egyptian chevron & lotus band
  [90, 256, 420].forEach((by) => {
    ctx.fillStyle = '#ffd242';
    ctx.fillRect(0, by - 12, S, 24);
    ctx.fillStyle = '#0d318a';
    ctx.fillRect(0, by - 5, S, 10);
    for (let x = 0; x < S; x += 32) {
      ctx.fillStyle = '#4ef2d2';
      ctx.beginPath();
      ctx.moveTo(x + 16, by - 26);
      ctx.lineTo(x + 28, by - 12);
      ctx.lineTo(x + 4, by - 12);
      ctx.closePath();
      ctx.fill();
    }
  });
  return wrapRepeat(new THREE.CanvasTexture(c), 1.5, 1.0, true);
}

function makeBrushedMetalRough() {
  const S = 256;
  const rng = seededNoise(555);
  const { c, ctx } = makeCanvas(S);
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    const v = Math.floor(34 + rng() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, S, 1);
  }
  return wrapRepeat(new THREE.CanvasTexture(c), 2, 2, false);
}

function groundObjectOnY(obj, targetY = 0) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (Number.isFinite(box.min.y)) {
    obj.position.y += targetY - box.min.y;
  }
}

// ==================== STYLIZED 3D DATE PALM TREE ====================
function createDatePalm(scale = 1, seed = 1) {
  const rng = seededNoise(seed);
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x9c6b3a, roughness: 0.88, metalness: 0.02 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x2ca850, roughness: 0.56, metalness: 0.04, side: THREE.DoubleSide });
  const frondTipMat = new THREE.MeshStandardMaterial({ color: 0x4ad162, roughness: 0.52, side: THREE.DoubleSide });
  const dateMat = new THREE.MeshStandardMaterial({ color: 0x9a3d14, roughness: 0.42 });

  const curveX = (rng() - 0.5) * 0.85;
  const curveZ = (rng() - 0.5) * 0.55;
  const segs = 9;
  const hTotal = 4.6 * scale;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const segH = hTotal / segs + 0.08 * scale;
    const rBot = (0.30 - t * 0.12) * scale;
    const rTop = (0.27 - t * 0.12) * scale;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 10), trunkMat);
    const nx = Math.sin(t * Math.PI * 0.7) * curveX * scale;
    const nz = Math.sin(t * Math.PI * 0.7) * curveZ * scale;
    mesh.position.set(nx, cy + segH * 0.5, nz);
    mesh.rotation.z = -(nx - cx) * 1.1;
    mesh.rotation.x = (nz - cz) * 1.1;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    cx = nx;
    cz = nz;
    cy += (hTotal / segs) * 0.96;
  }

  const crown = new THREE.Group();
  crown.position.set(cx, cy + 0.05 * scale, cz);
  group.add(crown);
  // Date clusters beneath fronds
  for (let d = 0; d < 3; d++) {
    const a = (Math.PI * 2 * d) / 3;
    const cluster = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 10, 8), dateMat);
    cluster.position.set(Math.cos(a) * 0.24 * scale, -0.18 * scale, Math.sin(a) * 0.24 * scale);
    cluster.scale.set(0.85, 1.3, 0.85);
    crown.add(cluster);
  }
  // Curved arching sculpted palm fronds (no flat cones!)
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.45 * scale, 0.9 * scale, 0, 2.35 * scale);
  frondShape.quadraticCurveTo(-0.45 * scale, 0.9 * scale, 0, 0);
  const fGeo = new THREE.ExtrudeGeometry(frondShape, { depth: 0.03 * scale, bevelEnabled: false, curveSegments: 8 });
  const posAttr = fGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const fy = posAttr.getY(i);
    const u = Math.max(0, fy / (2.35 * scale));
    posAttr.setZ(i, posAttr.getZ(i) - u * u * 1.05 * scale);
  }
  fGeo.computeVertexNormals();
  fGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * 2 * i) / 9 + (rng() - 0.5) * 0.2;
    const f = new THREE.Mesh(fGeo, i % 2 === 0 ? frondMat : frondTipMat);
    f.rotation.y = a;
    f.rotation.x = i < 4 ? -0.46 : -0.16;
    f.castShadow = true;
    crown.add(f);
  }
  return { group, crown };
}

function createPlanter(x, z, scale = 1) {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc9743f, roughness: 0.68, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.28, metalness: 0.8 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x26a656, roughness: 0.62 });
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xff70a6, roughness: 0.4 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.46 * scale, 0.30 * scale, 0.52 * scale, 16), potMat);
  pot.position.y = 0.26 * scale;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46 * scale, 0.055 * scale, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.50 * scale;
  g.add(rim);
  [[0, 0.66, 0, 0.36], [-0.20, 0.58, 0.14, 0.24], [0.22, 0.60, -0.10, 0.26]].forEach(([bx, by, bz, br]) => {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(br * scale, 1), bushMat);
    b.position.set(bx * scale, by * scale, bz * scale);
    b.castShadow = true;
    g.add(b);
  });
  const flower = new THREE.Mesh(new THREE.SphereGeometry(0.10 * scale, 10, 8), petalMat);
  flower.position.set(0.06 * scale, 0.94 * scale, 0.10 * scale);
  g.add(flower);
  g.position.set(x, 0, z);
  return g;
}

// ==================== MAIN BENCHMARK RUNNER ====================
export function mountVisualBenchmark() {
  if (document.getElementById('egysmash-benchmark-root')) return;

  // Hide existing app frame cleanly (non-destructive!)
  const existing = document.getElementById('app-frame');
  if (existing) existing.style.display = 'none';

  const root = document.createElement('div');
  root.id = 'egysmash-benchmark-root';
  root.innerHTML = `
    <canvas id="egysmash-benchmark-canvas"></canvas>

    <div class="bm-topbar">
      <div class="bm-level-pill">
        <span class="bm-gold-title">الدور 167</span>
        <span class="bm-stars" aria-label="3 Stars">★★★</span>
      </div>
      <div class="bm-resources">
        <div class="bm-chip"><img src="./assets/icons/ico_coin.png" alt="Gold"/><span>12,500</span></div>
        <div class="bm-chip"><img src="./assets/icons/icon_diamond.png" alt="Gems"/><span>75</span></div>
        <button class="bm-exit-btn" id="bm-exit" title="Return to live game">✕</button>
      </div>
    </div>

    <div class="bm-badge-bench" id="bm-stats">Loading Blender GLBs...</div>

    <div class="bm-mat-legend" id="bm-mat-legend">
      <span class="bm-mat-tag">زجاج شفاف منكسر</span>
      <span class="bm-mat-tag">خشب محفور مصقول</span>
      <span class="bm-mat-tag">رخام معرّق</span>
      <span class="bm-mat-tag">سيراميك مزجّج</span>
      <span class="bm-mat-tag">ذهب 24K مصقول</span>
    </div>

    <div class="bm-dock">
      <button class="bm-btn active" data-cam="hero">الساحة</button>
      <button class="bm-btn" data-cam="lion">الأسد</button>
      <button class="bm-btn" data-cam="npcs">السكان</button>
      <button class="bm-btn" data-cam="materials">الخامات</button>
      <button class="bm-btn fire" id="bm-fire">إطلاق</button>
      <button class="bm-btn" id="bm-reset">إعادة</button>
      <button class="bm-btn" id="bm-ui-toggle">البطاقة</button>
    </div>

    <div class="bm-ui-modal-wrap hidden" id="bm-ui-modal">
      <div class="bm-ui-card">
        <div class="bm-ui-header">
          <button class="bm-ui-close" id="bm-ui-close">✕</button>
          <div class="bm-gold-title">الدور 167</div>
        </div>
        <div class="bm-ui-body">
          <div class="bm-ui-pill-hard">صعب جداً!</div>
          <div class="bm-ui-sub">معبد الشمس الملكي — نموذج AAA</div>
          <div class="bm-ui-tip">
            <img src="./assets/icons/ico_rocket.png" alt="Tip"/>
            <span>مباني ثابتة متعددة الطبقات وخامات PBR حقيقية من Blender 4.0 — صوّب بدقة نحو القاعدة!</span>
          </div>
          <div class="bm-ui-stats">
            <div class="bm-ui-stat">
              <img src="./assets/icons/ico_mega.png" alt="Balls"/>
              <strong>20</strong>
              <span>الكرات</span>
            </div>
            <div class="bm-ui-stat">
              <img src="./assets/icons/ico_pyramid.png" alt="Pieces"/>
              <strong>32</strong>
              <span>القطع</span>
            </div>
            <div class="bm-ui-stat">
              <img src="./assets/icons/ico_heart.png" alt="Hearts"/>
              <strong>5/5</strong>
              <span>ممتلئ</span>
            </div>
          </div>
          <button class="bm-ui-play-btn" id="bm-ui-play"><span class="bm-gold-title">العب الآن</span></button>
        </div>
      </div>
    </div>

    <div class="bm-loading" id="bm-loading">
      <div class="bm-gold-title" style="font-size:2.3rem;">EGYSMASH 3D</div>
      <div style="color:#fff8dc;font-weight:700;font-size:1rem;">جاري تحميل أصول Blender GLB وإضاءة PBR...</div>
      <div class="bm-loading-bar"><div class="bm-loading-fill" id="bm-load-fill"></div></div>
    </div>
  `;
  document.body.appendChild(root);

  const canvas = document.getElementById('egysmash-benchmark-canvas');
  const statsEl = document.getElementById('bm-stats');
  const loadFill = document.getElementById('bm-load-fill');
  const loadEl = document.getElementById('bm-loading');
  const matLegend = document.getElementById('bm-mat-legend');
  const uiModal = document.getElementById('bm-ui-modal');

  document.getElementById('bm-exit').onclick = () => {
    window.location.href = window.location.pathname;
  };
  document.getElementById('bm-ui-toggle').onclick = () => uiModal.classList.remove('hidden');
  document.getElementById('bm-ui-close').onclick = () => uiModal.classList.add('hidden');
  document.getElementById('bm-ui-play').onclick = () => {
    uiModal.classList.add('hidden');
    fireCannonBall();
  };

  // ==================== RENDERER, SCENE, IBL, SOFT SHADOWS ====================
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xffdfad, 0.0085);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.15, 160);
  camera.position.set(0.35, 3.85, 15.8);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 2.6;
  controls.maxDistance = 28;
  controls.target.set(0.0, 2.25, -0.8);
  controls.update();

  // Golden-hour Egyptian 3-point lighting rig + tight-frustum 1024px soft PCF shadows (balanced exposure!)
  const hemi = new THREE.HemisphereLight(0x9ed4ff, 0xb87e42, 0.52);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffeed0, 1.85);
  sun.position.set(9.5, 14.5, 11.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 42;
  sun.shadow.camera.left = -10.5;
  sun.shadow.camera.right = 10.5;
  sun.shadow.camera.top = 10.5;
  sun.shadow.camera.bottom = -10.5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x7cc8ff, 0.38);
  rim.position.set(-10, 6.5, -9);
  scene.add(rim);

  // ==================== CUSTOM GLSL GOLDEN-HOUR SKY DOME ====================
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x1673d8) },
    uMidColor: { value: new THREE.Color(0x69c7ff) },
    uHorizColor: { value: new THREE.Color(0xffe1a8) },
    uSunDir: { value: new THREE.Vector3(0.46, 0.34, -0.82).normalize() },
  };
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(95, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizColor;
        uniform vec3 uSunDir;
        varying vec3 vWorldDir;
        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uHorizColor, uMidColor, smoothstep(0.0, 0.32, h));
          col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));
          float sunDot = max(dot(d, uSunDir), 0.0);
          col += vec3(1.0, 0.92, 0.65) * pow(sunDot, 12.0) * 0.28;
          col += vec3(1.0, 0.97, 0.84) * smoothstep(0.996, 0.999, sunDot) * 1.1;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  scene.add(skyMesh);

  // ==================== SHARED PBR TEXTURES ====================
  const texSand = makeSandstonePBR('#eac78a', '#9c7140', 11);
  const texSandWarm = makeSandstonePBR('#d89c62', '#824f24', 22);
  const texLimestone = makeSandstonePBR('#f5ead2', '#bfa57c', 33);
  const texFloor = makeCourtyardTilePBR();
  const texWood = makeWoodPBR();
  const texMarble = makeMarblePBR();
  const texCeramic = makeCeramicPBR();
  const texBrushed = makeBrushedMetalRough();

  // ==================== 3D ENVIRONMENT: COURTYARD, NILE POOL, DUNES, PYRAMIDS ====================
  // Sunlit tiled courtyard terrace
  const terraceGeo = new THREE.BoxGeometry(16.5, 0.6, 15.0);
  const terraceMat = new THREE.MeshStandardMaterial({
    map: texFloor.map,
    bumpMap: texFloor.bumpMap,
    bumpScale: 0.035,
    roughnessMap: texFloor.roughnessMap,
    roughness: 0.72,
    metalness: 0.04,
  });
  const terrace = new THREE.Mesh(terraceGeo, terraceMat);
  terrace.position.set(0, -0.3, 0.4);
  terrace.receiveShadow = true;
  scene.add(terrace);

  // Turquoise glazed oasis water basin border in foreground
  const poolCurb = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 5.15, 40),
    new THREE.MeshStandardMaterial({
      map: texLimestone.map,
      bumpMap: texLimestone.bumpMap,
      bumpScale: 0.03,
      roughness: 0.56,
    })
  );
  poolCurb.rotation.x = -Math.PI / 2;
  poolCurb.position.set(0, 0.02, 10.6);
  poolCurb.receiveShadow = true;
  scene.add(poolCurb);

  const waterUniforms = { uTime: { value: 0 } };
  const waterMesh = new THREE.Mesh(
    new THREE.CircleGeometry(4.55, 40),
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(p.x * 2.2 + uTime * 2.0) * 0.04 + cos(p.y * 2.6 - uTime * 1.6) * 0.035;
          p.z += wave;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vPosW = wp.xyz;
          vNormalW = normalize(vec3(-cos(p.x * 2.2 + uTime * 2.0) * 0.10, 1.0, sin(p.y * 2.6 - uTime * 1.6) * 0.10));
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          float dist = length(vUv - 0.5) * 2.0;
          vec3 viewDir = normalize(cameraPosition - vPosW);
          float fres = pow(1.0 - max(dot(viewDir, vNormalW), 0.0), 2.5);
          vec3 deepCol = vec3(0.03, 0.45, 0.66);
          vec3 shallowCol = vec3(0.14, 0.85, 0.82);
          vec3 col = mix(deepCol, shallowCol, smoothstep(0.0, 0.88, dist));
          float ripples = sin(dist * 26.0 - uTime * 3.2) * 0.5 + 0.5;
          col += vec3(0.65, 0.96, 1.0) * smoothstep(0.84, 0.98, ripples) * 0.18;
          col = mix(col, vec3(0.95, 0.99, 1.0), smoothstep(0.88, 0.99, dist) * 0.72);
          vec3 sunDir = normalize(vec3(0.55, 0.75, 0.45));
          float spec = pow(max(dot(reflect(-sunDir, vNormalW), viewDir), 0.0), 42.0);
          col += vec3(1.0, 0.96, 0.78) * spec * 1.1;
          col = mix(col, vec3(0.75, 0.92, 1.0), fres * 0.35);
          gl_FragColor = vec4(col, 0.94);
        }
      `,
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, 0.03, 10.6);
  scene.add(waterMesh);

  // Rolling 3D desert floor & sculpted sand dunes
  const duneGeo = new THREE.PlaneGeometry(140, 140, 48, 48);
  const dPos = duneGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const y = dPos.getY(i);
    const dist = Math.hypot(x, y);
    const mask = THREE.MathUtils.smoothstep(dist, 11, 24);
    const h = (Math.sin(x * 0.14) * Math.cos(y * 0.11) * 2.8 + Math.sin(x * 0.06 + y * 0.05) * 4.2 + 0.9) * mask;
    dPos.setZ(i, Math.max(-0.4, h));
  }
  duneGeo.computeVertexNormals();
  const duneMesh = new THREE.Mesh(
    duneGeo,
    new THREE.MeshStandardMaterial({ color: 0xebd09a, roughness: 0.92, metalness: 0.0 })
  );
  duneMesh.rotation.x = -Math.PI / 2;
  duneMesh.position.y = -0.34;
  duneMesh.receiveShadow = true;
  scene.add(duneMesh);

  // Distant monumental Giza-inspired pyramids & golden-tipped obelisk
  const pyrMat = new THREE.MeshStandardMaterial({
    map: texSand.map,
    roughness: 0.88,
    metalness: 0.02,
  });
  [
    [-19, -29, 10.5, 13.5],
    [14, -35, 13.0, 17.5],
    [30, -28, 7.5, 9.8],
  ].forEach(([px, pz, r, h]) => {
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), pyrMat);
    pyr.position.set(px, h * 0.5 - 0.5, pz);
    pyr.rotation.y = Math.PI / 4 + 0.18;
    scene.add(pyr);
  });

  // Curved date palms & terracotta planters framing the sanctuary courtyard
  const palmCrowns = [];
  [
    [-6.6, -2.8, 1.15, 1],
    [6.7, -2.2, 1.08, 2],
    [-6.2, 3.8, 0.94, 3],
    [6.3, 4.4, 0.98, 4],
  ].forEach(([px, pz, sc, sd]) => {
    const { group, crown } = createDatePalm(sc, sd);
    group.position.set(px, 0, pz);
    scene.add(group);
    palmCrowns.push({ crown, phase: sd * 1.4 });
  });
  [
    [-4.9, 1.1, 1.0],
    [4.9, 1.1, 1.0],
    [-4.6, 5.2, 0.88],
    [4.6, 5.2, 0.88],
  ].forEach(([px, pz, sc]) => scene.add(createPlanter(px, pz, sc)));

  // Floating sunlit golden dust motes
  const moteCount = 90;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  const rngM = seededNoise(888);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rngM() - 0.5) * 14;
    motePos[i * 3 + 1] = 0.6 + rngM() * 6.5;
    motePos[i * 3 + 2] = -5 + rngM() * 12;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0xffe680, size: 0.09, transparent: true, opacity: 0.68, depthWrite: false })
  );
  scene.add(motes);

  // ==================== CANNON-ES PHYSICS WORLD FOR LIVE FIRING DEMO ====================
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
  world.allowSleep = true;
  const floorBody = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(9, 0.3, 8)), position: new CANNON.Vec3(0, -0.3, 0.4) });
  world.addBody(floorBody);
  const plinthBody = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(3.45, 0.21, 0.95)), position: new CANNON.Vec3(0, 0.21, 0.45) });
  world.addBody(plinthBody);

  const physicsProps = [];
  const projectiles = [];

  // ==================== LOAD REAL BLENDER 4.0.2 GLB ASSETS ====================
  const loader = new GLTFLoader();
  let lionParts = null;
  let npcNodes = [];
  let cannonParts = null;
  let propGroupRoot = null;
  let propSnapshots = [];
  let totalLoaded = 0;
  const TOTAL_GLBS = 5;
  let cannonRecoil = 0;
  let lionExcite = 0;

  const sharedPBRCache = new Map();
  function upgradeMaterialPBR(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const orig = mesh.material;
    if (!orig) return;
    const n = orig.name || '';
    if (sharedPBRCache.has(n)) {
      const cached = sharedPBRCache.get(n);
      mesh.material = cached.mat;
      mesh.castShadow = cached.castShadow;
      return;
    }
    let mat = orig;
    let castShadow = true;
    if (n.includes('Lion_FurGold')) {
      mat = new THREE.MeshStandardMaterial({ color: 0xf2a824, roughness: 0.72, metalness: 0.0, envMapIntensity: 0.30 });
    } else if (n.includes('Lion_SnoutCream')) {
      mat = new THREE.MeshStandardMaterial({ color: 0xffe0a3, roughness: 0.70, metalness: 0.0, envMapIntensity: 0.25 });
    } else if (n.includes('Lion_ManeAmber')) {
      mat = new THREE.MeshStandardMaterial({ color: 0xb85612, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.25 });
    } else if (n.includes('SandstoneWarm')) {
      mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texSandWarm.map, bumpMap: texSandWarm.bumpMap, bumpScale: 0.045, roughnessMap: texSandWarm.roughnessMap, roughness: 0.88, envMapIntensity: 0.36 });
    } else if (n.includes('Sandstone')) {
      mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texSand.map, bumpMap: texSand.bumpMap, bumpScale: 0.05, roughnessMap: texSand.roughnessMap, roughness: 0.84, envMapIntensity: 0.36 });
    } else if (n.includes('Limestone') || (n.includes('Plinth') && !n.includes('Gold'))) {
      mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texLimestone.map, bumpMap: texLimestone.bumpMap, bumpScale: 0.03, roughness: 0.68, envMapIntensity: 0.38 });
    } else if (n.includes('Wood') || n.includes('Cedar')) {
      mat = new THREE.MeshStandardMaterial({ color: n.includes('Door') ? 0xc08a5a : 0xffffff, map: texWood.map, bumpMap: texWood.bumpMap, bumpScale: 0.035, roughness: 0.42, metalness: 0.04, envMapIntensity: 0.45 });
    } else if (n.includes('Marble')) {
      mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texMarble.map, bumpMap: texMarble.bumpMap, bumpScale: 0.025, roughness: 0.16, metalness: 0.04, envMapIntensity: 0.95 });
    } else if (n.includes('Ceramic') && !n.includes('Lapis')) {
      mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texCeramic, roughness: 0.12, metalness: 0.06, envMapIntensity: 1.25 });
    } else if (n.includes('Glass') && !n.includes('Liquid')) {
      mat = new THREE.MeshPhysicalMaterial({
        color: 0x3edfff,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        ior: 1.52,
        reflectivity: 1.0,
        roughness: 0.04,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.85,
      });
      castShadow = false;
    } else if (n.includes('Gold') || n.includes('Bronze')) {
      mat = new THREE.MeshStandardMaterial({
        color: n.includes('Bronze') ? 0x9c6e38 : 0xffcb2e,
        roughnessMap: texBrushed,
        metalness: n.includes('Bronze') ? 0.88 : 0.94,
        roughness: n.includes('Bronze') ? 0.34 : 0.22,
        envMapIntensity: 1.35,
      });
    } else if (n.includes('RoyalBlue')) {
      mat = new THREE.MeshStandardMaterial({ color: 0x104cc9, metalness: 0.56, roughness: 0.22, envMapIntensity: 1.35 });
    } else if (n.includes('Lapis') || n.includes('CapeRoyal')) {
      mat = new THREE.MeshStandardMaterial({ color: 0x123ca8, roughness: 0.42, metalness: 0.12, envMapIntensity: 0.45 });
    } else if (n.includes('Flame')) {
      mat = new THREE.MeshStandardMaterial({ color: 0xffa629, emissive: 0xff7a12, emissiveIntensity: 2.2, roughness: 0.2 });
      castShadow = false;
    } else {
      mat = new THREE.MeshStandardMaterial({
        color: orig.color ? orig.color.clone() : 0xffffff,
        roughness: orig.roughness !== undefined ? Math.max(0.45, orig.roughness) : 0.65,
        metalness: orig.metalness !== undefined ? orig.metalness : 0.02,
        envMapIntensity: 0.32,
      });
    }
    sharedPBRCache.set(n, { mat, castShadow });
    mesh.material = mat;
    mesh.castShadow = castShadow;
  }

  function loadGLB(file, onLoad) {
    loader.load(`./assets/benchmark/${file}`, (gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) upgradeMaterialPBR(obj);
      });
      onLoad(gltf.scene);
      renderer.shadowMap.needsUpdate = true;
      totalLoaded += 1;
      loadFill.style.width = `${Math.round((totalLoaded / TOTAL_GLBS) * 100)}%`;
      if (totalLoaded === TOTAL_GLBS) {
        renderer.shadowMap.needsUpdate = true;
        setTimeout(() => loadEl.classList.add('hidden'), 220);
      }
    });
  }

  // 1. Sanctuary Building
  loadGLB('egy_sanctuary.glb', (g) => {
    g.position.set(0, 0, -5.2);
    groundObjectOnY(g, 0);
    scene.add(g);
  });

  // 2. Sculpted Pharaoh Lion Hero
  loadGLB('pharaoh_lion.glb', (g) => {
    g.position.set(-1.55, 0, 4.35);
    g.rotation.y = 0.42;
    g.scale.setScalar(1.06);
    groundObjectOnY(g, 0);
    scene.add(g);
    lionParts = {
      root: g,
      baseY: g.position.y,
      torso: g.getObjectByName('Lion_Torso'),
      head: g.getObjectByName('Lion_Head'),
      armL: g.getObjectByName('Lion_ArmL'),
      armR: g.getObjectByName('Lion_ArmR'),
      tail: g.getObjectByName('Lion_Tail'),
    };
  });

  // 3. Diverse Egyptian Human NPC Group (Man, Woman, Child) — unobstructed sunlit right courtyard!
  loadGLB('egy_npc_group.glb', (g) => {
    g.position.set(3.85, 0, 2.35);
    g.rotation.y = -0.35;
    g.scale.setScalar(0.95);
    groundObjectOnY(g, 0);
    scene.add(g);
    ['NPC_Man', 'NPC_Woman', 'NPC_Child'].forEach((nm, idx) => {
      const node = g.getObjectByName(nm);
      if (node) {
        npcNodes.push({
          node,
          baseY: node.position.y,
          phase: idx * 2.1,
          head: node.getObjectByName(`${nm}_Head`),
          armL: node.getObjectByName(`${nm}_ArmL`),
          armR: node.getObjectByName(`${nm}_ArmR`),
        });
      }
    });
  });

  // 4. Ornate Egyptian Royal Cannon (aiming forward toward PBR prop pedestal!)
  loadGLB('royal_cannon.glb', (g) => {
    g.position.set(0.35, 0, 5.0);
    g.rotation.y = Math.PI; // Blender -Y muzzle exported to +Z -> flip PI so muzzle aims -Z at props!
    g.scale.setScalar(0.84);
    groundObjectOnY(g, 0);
    scene.add(g);
    cannonParts = {
      root: g,
      yaw: g.getObjectByName('Cannon_Yaw'),
      pitch: g.getObjectByName('Cannon_Pitch'),
      barrel: g.getObjectByName('Cannon_Barrel'),
    };
    if (cannonParts.pitch) cannonParts.pitch.rotation.x = -0.14;
  });

  // 5. Destructible PBR Material Showcase Props + Physics Bodies
  loadGLB('destructible_props.glb', (g) => {
    g.position.set(0, 0, -0.3);
    groundObjectOnY(g, 0);
    scene.add(g);
    propGroupRoot = g;
    plinthBody.position.set(0, 0.21, -0.3);

    const specs = [
      { name: 'Prop_GlassBottle', mass: 0.9, half: [0.36, 0.65, 0.36] },
      { name: 'Prop_WoodCrate', mass: 1.8, half: [0.43, 0.43, 0.43] },
      { name: 'Prop_MarblePillar', mass: 4.5, half: [0.36, 0.66, 0.36] },
      { name: 'Prop_CeramicJar', mass: 1.3, half: [0.36, 0.68, 0.36] },
      { name: 'Prop_MetalIngots', mass: 3.4, half: [0.40, 0.56, 0.40] },
    ];
    specs.forEach(({ name, mass, half }) => {
      const obj = g.getObjectByName(name);
      if (!obj) return;
      const startPos = obj.position.clone();
      const startQuat = obj.quaternion.clone();
      const worldPos = new THREE.Vector3();
      obj.getWorldPosition(worldPos);
      const bodyPosY = 0.42 + half[1];
      const body = new CANNON.Body({
        mass,
        shape: new CANNON.Box(new CANNON.Vec3(half[0], half[1], half[2])),
        position: new CANNON.Vec3(worldPos.x, bodyPosY, worldPos.z),
        linearDamping: 0.14,
        angularDamping: 0.25,
      });
      body.sleep();
      world.addBody(body);
      const offsetY = obj.position.y - bodyPosY;
      physicsProps.push({ name, obj, body, startPos, startQuat, bodyStart: new CANNON.Vec3(worldPos.x, bodyPosY, worldPos.z), offsetY });
    });
    propSnapshots = physicsProps.slice();
  });

  // ==================== CAMERA PRESETS & LIVE CANNON FIRE DEMO ====================
  const PRESETS = {
    hero: { pos: [0.35, 3.95, 16.5], target: [0.0, 2.35, -0.8], matLegend: false },
    lion: { pos: [-1.85, 2.05, 9.2], target: [-0.55, 1.15, 4.6], matLegend: false },
    npcs: { pos: [3.2, 1.8, 7.6], target: [3.85, 1.05, 2.35], matLegend: false },
    materials: { pos: [0.0, 2.05, 5.85], target: [0.0, 1.0, -0.3], matLegend: true },
  };
  let camGoalPos = new THREE.Vector3(...PRESETS.hero.pos);
  let camGoalTgt = new THREE.Vector3(...PRESETS.hero.target);
  let camLerping = false;

  document.querySelectorAll('.bm-btn[data-cam]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('.bm-btn[data-cam]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const key = btn.dataset.cam;
      const p = PRESETS[key];
      if (!p) return;
      camGoalPos.set(...p.pos);
      camGoalTgt.set(...p.target);
      camLerping = true;
      matLegend.classList.toggle('visible', p.matLegend);
    };
  });
  controls.addEventListener('start', () => { camLerping = false; });

  const ballGeo = new THREE.SphereGeometry(0.24, 20, 14);
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xffd233, metalness: 0.94, roughness: 0.14, envMapIntensity: 1.6 });

  function fireCannonBall() {
    if (!cannonParts) return;
    cannonRecoil = 0.34;
    lionExcite = 1.0;
    const targetIdx = Math.floor(Math.random() * Math.max(1, physicsProps.length));
    const tx = physicsProps[targetIdx] ? physicsProps[targetIdx].body.position.x : 0;
    const muzzle = new THREE.Vector3(0.32, 1.32, 3.12);
    const mesh = new THREE.Mesh(ballGeo, ballMat);
    mesh.castShadow = true;
    mesh.position.copy(muzzle);
    scene.add(mesh);
    const body = new CANNON.Body({
      mass: 6.5,
      shape: new CANNON.Sphere(0.24),
      position: new CANNON.Vec3(muzzle.x, muzzle.y, muzzle.z),
      velocity: new CANNON.Vec3((tx - muzzle.x) * 3.8, 3.1, -13.5),
    });
    world.addBody(body);
    projectiles.push({ mesh, body, age: 0 });
    physicsProps.forEach((p) => p.body.wakeUp());
  }

  function resetProps() {
    while (projectiles.length) {
      const pr = projectiles.pop();
      scene.remove(pr.mesh);
      world.removeBody(pr.body);
    }
    propSnapshots.forEach((p) => {
      p.body.position.copy(p.bodyStart);
      p.body.velocity.setZero();
      p.body.angularVelocity.setZero();
      p.body.quaternion.set(0, 0, 0, 1);
      p.body.sleep();
      p.obj.position.copy(p.startPos);
      p.obj.quaternion.copy(p.startQuat);
    });
  }

  document.getElementById('bm-fire').onclick = fireCannonBall;
  document.getElementById('bm-reset').onclick = resetProps;

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Expose helper handle for automated visual verification & telemetry inspection
  window.__EGY_BENCHMARK__ = {
    setPreset: (key) => {
      const p = PRESETS[key];
      if (!p) return false;
      camera.position.set(...p.pos);
      controls.target.set(...p.target);
      controls.update();
      camLerping = false;
      if (cannonParts && cannonParts.root) cannonParts.root.visible = key !== 'materials';
      if (lionParts && lionParts.root) lionParts.root.visible = key !== 'materials';
      matLegend.classList.toggle('visible', p.matLegend);
      document.querySelectorAll('.bm-btn[data-cam]').forEach((b) => b.classList.toggle('active', b.dataset.cam === key));
      return true;
    },
    fire: fireCannonBall,
    reset: resetProps,
    openCard: () => uiModal.classList.remove('hidden'),
    closeCard: () => uiModal.classList.add('hidden'),
    getStats: () => ({
      loaded: totalLoaded,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      fps: lastFps,
    }),
  };

  // ==================== ANIMATION LOOP ====================
  let prevTime = performance.now();
  let fpsFrames = 0;
  let fpsAcc = 0;
  let lastFps = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const t = now * 0.001;

    waterUniforms.uTime.value = t;
    palmCrowns.forEach(({ crown, phase }) => {
      crown.rotation.z = Math.sin(t * 1.15 + phase) * 0.04;
      crown.rotation.x = Math.cos(t * 0.85 + phase) * 0.025;
    });
    motes.position.y = Math.sin(t * 0.35) * 0.16;

    // Pharaoh Lion living breathing, head gaze, tail sway, excited bounce
    if (lionParts) {
      if (lionExcite > 0) lionExcite = Math.max(0, lionExcite - dt * 1.5);
      lionParts.root.position.y = lionParts.baseY + Math.sin(t * 2.1) * 0.015 + Math.sin(lionExcite * Math.PI) * 0.16;
      if (lionParts.head) {
        lionParts.head.rotation.y = Math.sin(t * 0.9) * 0.10;
        lionParts.head.rotation.x = Math.sin(t * 1.5) * 0.03 - lionExcite * 0.14;
      }
      if (lionParts.tail) {
        lionParts.tail.rotation.z = Math.sin(t * 2.4) * 0.18;
      }
      if (lionParts.armR) {
        lionParts.armR.rotation.x = -0.15 + Math.sin(t * 1.7) * 0.08 - lionExcite * 0.65;
      }
    }

    // Diverse NPC community staggered breathing, subtle gaze & friendly wave
    npcNodes.forEach((npc) => {
      const ph = t + npc.phase;
      npc.node.position.y = npc.baseY + Math.abs(Math.sin(ph * 1.35)) * 0.012;
      if (npc.head) {
        npc.head.rotation.y = Math.sin(ph * 0.72) * 0.18;
      }
      if (npc.armR) {
        npc.armR.rotation.x = -0.35 + Math.sin(ph * 2.4) * 0.24;
      }
      if (npc.armL) {
        npc.armL.rotation.x = Math.sin(ph * 1.1) * 0.08;
      }
    });

    // Cannon recoil recovery
    if (cannonParts && cannonParts.barrel) {
      if (cannonRecoil > 0) {
        cannonRecoil *= Math.exp(-10 * dt);
        if (cannonRecoil < 0.002) cannonRecoil = 0;
      }
      cannonParts.barrel.position.z = -cannonRecoil;
    }

    // Physics step & sync for destructible showcase props + fired balls
    world.step(1 / 60, dt, 2);
    let anyMoving = projectiles.length > 0;
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.age += dt;
      pr.mesh.position.set(pr.body.position.x, pr.body.position.y, pr.body.position.z);
      pr.mesh.quaternion.set(pr.body.quaternion.x, pr.body.quaternion.y, pr.body.quaternion.z, pr.body.quaternion.w);
      if (pr.age > 6 || pr.body.position.y < -4) {
        scene.remove(pr.mesh);
        world.removeBody(pr.body);
        projectiles.splice(i, 1);
      }
    }
    physicsProps.forEach((p) => {
      if (!propGroupRoot) return;
      if (p.body.sleepState !== CANNON.Body.SLEEPING) {
        anyMoving = true;
        p.obj.position.set(p.body.position.x - propGroupRoot.position.x, p.body.position.y - propGroupRoot.position.y + p.offsetY, p.body.position.z - propGroupRoot.position.z);
        p.obj.quaternion.set(p.body.quaternion.x, p.body.quaternion.y, p.body.quaternion.z, p.body.quaternion.w);
      }
    });
    if (anyMoving) renderer.shadowMap.needsUpdate = true;

    if (camLerping) {
      const a = 1 - Math.exp(-6.5 * dt);
      camera.position.lerp(camGoalPos, a);
      controls.target.lerp(camGoalTgt, a);
      if (camera.position.distanceTo(camGoalPos) < 0.04) camLerping = false;
    }
    controls.update();
    renderer.render(scene, camera);

    fpsFrames += 1;
    fpsAcc += dt;
    if (fpsAcc >= 0.45) {
      lastFps = Math.round(fpsFrames / fpsAcc);
      fpsFrames = 0;
      fpsAcc = 0;
      const r = renderer.info.render;
      statsEl.innerHTML = `FPS: <b>${lastFps}</b> · Calls: <b>${r.calls}</b><br/>Tris: <b>${(r.triangles / 1000).toFixed(1)}k</b> · GLBs: <b>${totalLoaded}/${TOTAL_GLBS}</b>`;
    }
  }
  requestAnimationFrame(animate);
}

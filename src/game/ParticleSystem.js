import * as THREE from 'three';

const CONFETTI_COLORS = [
  0xffd829, 0x1ce8ff, 0xff2e55, 0x2694ff, 0xa83dff, 0x24e865, 0xffffff,
];

const MAX_MESH_PARTICLES = 28;
const MAX_SPRITES = 18;
const MAX_RINGS = 5;

function makeSoftGlowTexture(stops) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  stops.forEach(([pos, col]) => g.addColorStop(pos, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Ultra-lightweight 60 FPS mobile-first ParticleSystem.
 * - ZERO dynamic PointLights (prevents WebGL shader recompilation stutters!)
 * - Cached shared materials per color (zero per-hit GC/shader allocation!)
 * - Strict hard caps so even massive chain explosions stay locked at 60 FPS!
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.sprites = [];
    this.rings = [];
    this.matCache = new Map();

    // Shared compact geometries (low poly = silky mobile GPU!)
    this.rockGeo = new THREE.IcosahedronGeometry(0.42, 0);
    this.shardGeo = new THREE.OctahedronGeometry(0.42, 0);
    this.confettiGeo = new THREE.PlaneGeometry(0.18, 0.11);
    this.ringGeo = new THREE.RingGeometry(0.64, 1.0, 22);

    this.fireTex = makeSoftGlowTexture([
      [0.0, 'rgba(255, 255, 235, 1.0)'],
      [0.35, 'rgba(255, 206, 56, 0.95)'],
      [0.72, 'rgba(255, 96, 20, 0.55)'],
      [1.0, 'rgba(255, 60, 0, 0.0)'],
    ]);
    this.sparkTex = makeSoftGlowTexture([
      [0.0, 'rgba(255, 255, 255, 1.0)'],
      [0.35, 'rgba(255, 238, 140, 0.92)'],
      [0.75, 'rgba(255, 170, 40, 0.3)'],
      [1.0, 'rgba(255, 120, 0, 0.0)'],
    ]);
  }

  getCachedMat(hex, transparent = false) {
    const key = `${hex}_${transparent ? 1 : 0}`;
    let m = this.matCache.get(key);
    if (!m) {
      m = new THREE.MeshBasicMaterial({
        color: hex,
        transparent,
        opacity: transparent ? 0.88 : 1.0,
        side: THREE.DoubleSide,
      });
      this.matCache.set(key, m);
    }
    return m;
  }

  trimMeshPool(incoming = 1) {
    while (this.particles.length + incoming > MAX_MESH_PARTICLES && this.particles.length > 0) {
      const oldest = this.particles.shift();
      this.scene.remove(oldest.mesh);
    }
  }

  trimSpritePool(incoming = 1) {
    while (this.sprites.length + incoming > MAX_SPRITES && this.sprites.length > 0) {
      const oldest = this.sprites.shift();
      this.scene.remove(oldest.sp);
      oldest.sp.material.dispose();
    }
  }

  spawnSprite(tex, pos, vel, startScale, endScale, life, colorHex = 0xffffff, opacity = 0.92, additive = true) {
    this.trimSpritePool(1);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.copy(pos);
    sp.scale.setScalar(startScale);
    this.scene.add(sp);
    this.sprites.push({
      sp,
      vel: vel.clone(),
      startScale,
      endScale,
      startOpacity: opacity,
      life,
      maxLife: life,
      drag: 0.91,
    });
  }

  // Crisp glossy hit spark pop on ball contact (zero smoke lag!)
  burstContactHit(pos, colorHex = 0xffe46b, strength = 1.0) {
    const count = Math.min(4, Math.max(2, Math.round(strength * 3)));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * 4.2 * strength;
      this.spawnSprite(
        this.sparkTex,
        pos,
        new THREE.Vector3(Math.cos(a) * spd, 1.4 + Math.random() * 3.0, Math.sin(a) * spd + 0.8),
        0.24 * strength,
        0.04,
        0.2 + Math.random() * 0.1,
        i === 0 ? 0xffffff : colorHex,
        0.95,
        true
      );
    }
  }

  // Crisp crystalline ice & glass shatter shards!
  burstGlassShatter(pos, colorHex = 0x3bf0ff, count = 8) {
    const n = Math.min(8, count);
    this.trimMeshPool(n);
    const mat = this.getCachedMat(colorHex, true);
    const whiteMat = this.getCachedMat(0xe8fcff, true);

    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(this.shardGeo, i % 3 === 0 ? whiteMat : mat);
      const s = 0.14 + Math.random() * 0.16;
      mesh.scale.set(s * 0.65, s * 1.45, s * 0.45);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.32,
        pos.y + (Math.random() - 0.5) * 0.34,
        pos.z + (Math.random() - 0.5) * 0.28
      );
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * 5.2;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 2.6 + Math.random() * 4.0, Math.sin(angle) * spd + 1.2),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20),
        gravity: -24,
        life: 0.48 + Math.random() * 0.24,
        maxLife: 0.72,
      });
    }
    this.burstSparkles(pos, 0xffffff, 4);
  }

  burstShatter(pos, colorHex = 0x268cff, count = 8) {
    const n = Math.min(8, count);
    this.trimMeshPool(n);
    const mat = this.getCachedMat(colorHex, false);

    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(this.rockGeo, mat);
      const s = 0.14 + Math.random() * 0.16;
      mesh.scale.set(s, s * 0.9, s * 0.85);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.36,
        pos.y + (Math.random() - 0.5) * 0.36,
        pos.z + (Math.random() - 0.5) * 0.32
      );
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 4.8;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 2.8 + Math.random() * 4.2, Math.sin(angle) * spd + 1.2),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16),
        gravity: -24,
        life: 0.5 + Math.random() * 0.24,
        maxLife: 0.74,
      });
    }
    this.burstSparkles(pos, 0xffe45c, 4);
  }

  burstSparkles(pos, colorHex = 0xffe44d, count = 5) {
    const n = Math.min(5, count);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 4.2;
      this.spawnSprite(
        this.sparkTex,
        pos,
        new THREE.Vector3(Math.cos(a) * spd, 1.8 + Math.random() * 3.4, Math.sin(a) * spd),
        0.24,
        0.04,
        0.28 + Math.random() * 0.14,
        colorHex,
        1.0,
        true
      );
    }
  }

  burstPortalFlash(pos, colorHex = 0x00eaff) {
    this.spawnRing(pos, colorHex, 0.32, 2.1, 0.26);
    this.burstSparkles(pos, colorHex, 5);
  }

  spawnRing(pos, colorHex, startScale, targetScale, life) {
    while (this.rings.length >= MAX_RINGS) {
      const old = this.rings.shift();
      this.scene.remove(old.mesh);
      old.mesh.material.dispose();
    }
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.position.copy(pos);
    ring.position.z += 0.25;
    ring.scale.setScalar(startScale);
    this.scene.add(ring);
    this.rings.push({ mesh: ring, life, maxLife: life, targetScale });
  }

  burstExplosion(pos, scale = 1.0, ringHex = 0xffb833) {
    this.spawnRing(pos, ringHex, 0.35 * scale, 2.8 * scale, 0.28);
    const fireCol = ringHex === 0x00eeff ? 0x70f8ff : 0xffe878;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.random() * 0.5;
      const spd = (1.2 + Math.random() * 2.2) * scale;
      this.spawnSprite(
        this.fireTex,
        pos,
        new THREE.Vector3(Math.cos(a) * spd, (1.0 + Math.random() * 2.0) * scale, 0.3),
        0.85 * scale,
        2.1 * scale,
        0.26 + Math.random() * 0.1,
        fireCol,
        0.95,
        true
      );
    }
    this.burstShatter(pos, ringHex === 0x00eeff ? 0x00d4ff : 0xff7a14, 7);
  }

  burstConfetti(pos, count = 12, spread = 4.5) {
    const n = Math.min(12, count);
    this.trimMeshPool(n);
    for (let i = 0; i < n; i++) {
      const col = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const mesh = new THREE.Mesh(this.confettiGeo, this.getCachedMat(col, false));
      const s = 0.8 + Math.random() * 0.7;
      mesh.scale.setScalar(s);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.6,
        pos.y + (Math.random() - 0.5) * 0.4,
        pos.z + (Math.random() - 0.5) * 0.4
      );
      this.scene.add(mesh);

      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * spread;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, 3.2 + Math.random() * 4.2, Math.sin(a) * spd * 0.6),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        gravity: -10,
        life: 0.75 + Math.random() * 0.45,
        maxLife: 1.2,
      });
    }
  }

  burstMuzzle(pos, dir) {
    this.spawnSprite(
      this.fireTex,
      pos,
      dir.clone().multiplyScalar(2.6),
      0.65,
      1.15,
      0.11,
      0xfff5a8,
      0.95,
      true
    );
  }

  spawnTrailSpark(pos, colorHex = 0xffe46b, size = 0.14) {
    this.spawnSprite(
      this.sparkTex,
      pos,
      new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, 0),
      size,
      0.02,
      0.15,
      colorHex,
      0.85,
      true
    );
  }

  update(dt) {
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const s = this.sprites[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.sp);
        s.sp.material.dispose();
        this.sprites.splice(i, 1);
        continue;
      }
      const prog = 1 - s.life / s.maxLife;
      const d = Math.pow(s.drag, dt * 60);
      s.vel.multiplyScalar(d);
      s.sp.position.addScaledVector(s.vel, dt);
      s.sp.scale.setScalar(THREE.MathUtils.lerp(s.startScale, s.endScale, prog));
      s.sp.material.opacity = s.startOpacity * (1 - prog);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(THREE.MathUtils.lerp(0.32, r.targetScale, prog));
      r.mesh.material.opacity = 0.92 * (1 - prog);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      const ratio = Math.max(0.05, p.life / p.maxLife);
      if (ratio < 0.35) {
        p.mesh.scale.multiplyScalar(0.92);
      }
    }
  }

  clear() {
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.sprites.forEach((s) => {
      this.scene.remove(s.sp);
      s.sp.material.dispose();
    });
    this.rings.forEach((r) => {
      this.scene.remove(r.mesh);
      r.mesh.material.dispose();
    });
    this.particles = [];
    this.sprites = [];
    this.rings = [];
  }
}

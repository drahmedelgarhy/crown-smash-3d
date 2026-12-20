import * as THREE from 'three';

const CONFETTI_COLORS = [
  0xffd829, 0x1ce8ff, 0xff2e55, 0x2694ff, 0xa83dff, 0x24e865, 0xffffff,
];

const FIRE_SPRITE_POOL_SIZE = 6;
const SPARK_SPRITE_POOL_SIZE = 14;
const SOLID_MESH_POOL_SIZE = 14;
const GLASS_MESH_POOL_SIZE = 10;
const RING_POOL_SIZE = 4;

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
 * Zero-Allocation Pre-Warmed Pooled ParticleSystem.
 * - Pre-allocates permanent Sprite, Debris Mesh, Glass Shard, and Shockwave Ring pools once.
 * - ZERO runtime `new Material`, ZERO `material.dispose()`, ZERO `scene.add/remove` during gameplay
 *   (prevents Three.js from tearing down and synchronously recompiling WebGL GLSL shader programs between shots!).
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'pooledParticles';
    this.scene.add(this.rootGroup);

    // Expose live active arrays for telemetry compatibility
    this.particles = [];
    this.sprites = [];
    this.rings = [];

    // Shared compact geometries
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

    this._fireCursor = 0;
    this._sparkCursor = 0;
    this._solidCursor = 0;
    this._glassCursor = 0;
    this._ringCursor = 0;

    this.fireSpritePool = [];
    for (let i = 0; i < FIRE_SPRITE_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.fireTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.frustumCulled = false;
      this.rootGroup.add(sp);
      this.fireSpritePool.push({
        active: false,
        sp,
        mat,
        vel: new THREE.Vector3(),
        startScale: 1,
        endScale: 1,
        startOpacity: 1,
        life: 0,
        maxLife: 1,
        drag: 0.91,
      });
    }

    this.sparkSpritePool = [];
    for (let i = 0; i < SPARK_SPRITE_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.sparkTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.frustumCulled = false;
      this.rootGroup.add(sp);
      this.sparkSpritePool.push({
        active: false,
        sp,
        mat,
        vel: new THREE.Vector3(),
        startScale: 1,
        endScale: 1,
        startOpacity: 1,
        life: 0,
        maxLife: 1,
        drag: 0.91,
      });
    }

    this.solidMeshPool = [];
    for (let i = 0; i < SOLID_MESH_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd829,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this.rockGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.rootGroup.add(mesh);
      this.solidMeshPool.push({
        active: false,
        mesh,
        mat,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        gravity: -24,
        life: 0,
        maxLife: 1,
      });
    }

    this.glassMeshPool = [];
    for (let i = 0; i < GLASS_MESH_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x3bf0ff,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this.shardGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.rootGroup.add(mesh);
      this.glassMeshPool.push({
        active: false,
        mesh,
        mat,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        gravity: -24,
        life: 0,
        maxLife: 1,
      });
    }

    this.ringPool = [];
    for (let i = 0; i < RING_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffb833,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.rootGroup.add(mesh);
      this.ringPool.push({
        active: false,
        mesh,
        mat,
        life: 0,
        maxLife: 1,
        targetScale: 2,
      });
    }
  }

  /**
   * Uploads glow textures and temporarily exposes 1 representative of each pool so
   * `renderer.compile(scene, camera)` compiles all particle GLSL programs during level load.
   */
  prepareForPrewarm(renderer) {
    if (renderer && typeof renderer.initTexture === 'function') {
      renderer.initTexture(this.fireTex);
      renderer.initTexture(this.sparkTex);
    }
    const confettiSlot = this.solidMeshPool[1];
    if (confettiSlot) {
      confettiSlot.mesh.geometry = this.confettiGeo;
    }
    const samples = [
      this.fireSpritePool[0]?.sp,
      this.sparkSpritePool[0]?.sp,
      this.solidMeshPool[0]?.mesh,
      confettiSlot?.mesh,
      this.glassMeshPool[0]?.mesh,
      this.ringPool[0]?.mesh,
    ].filter(Boolean);

    for (const obj of samples) {
      obj.position.set(0, 1.2, -3.5);
      obj.scale.setScalar(0.001);
      obj.visible = true;
    }
    return () => {
      if (confettiSlot) {
        confettiSlot.mesh.geometry = this.rockGeo;
      }
      for (const obj of samples) {
        obj.visible = false;
        obj.scale.setScalar(1);
      }
    };
  }

  _acquireSpriteSlot(useFireTex) {
    const pool = useFireTex ? this.fireSpritePool : this.sparkSpritePool;
    const len = pool.length;
    for (let i = 0; i < len; i++) {
      const idx = useFireTex
        ? (this._fireCursor + i) % len
        : (this._sparkCursor + i) % len;
      if (!pool[idx].active) {
        if (useFireTex) this._fireCursor = (idx + 1) % len;
        else this._sparkCursor = (idx + 1) % len;
        return pool[idx];
      }
    }
    const stealIdx = useFireTex ? this._fireCursor : this._sparkCursor;
    if (useFireTex) this._fireCursor = (stealIdx + 1) % len;
    else this._sparkCursor = (stealIdx + 1) % len;
    return pool[stealIdx];
  }

  _acquireMeshSlot(translucent) {
    const pool = translucent ? this.glassMeshPool : this.solidMeshPool;
    const len = pool.length;
    for (let i = 0; i < len; i++) {
      const idx = translucent
        ? (this._glassCursor + i) % len
        : (this._solidCursor + i) % len;
      if (!pool[idx].active) {
        if (translucent) this._glassCursor = (idx + 1) % len;
        else this._solidCursor = (idx + 1) % len;
        return pool[idx];
      }
    }
    const stealIdx = translucent ? this._glassCursor : this._solidCursor;
    if (translucent) this._glassCursor = (stealIdx + 1) % len;
    else this._solidCursor = (stealIdx + 1) % len;
    return pool[stealIdx];
  }

  spawnSprite(tex, pos, vel, startScale, endScale, life, colorHex = 0xffffff, opacity = 0.92) {
    const slot = this._acquireSpriteSlot(tex === this.fireTex);
    if (!slot.active) {
      slot.active = true;
      this.sprites.push(slot);
    }
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = opacity;
    slot.sp.position.copy(pos);
    slot.sp.scale.setScalar(startScale);
    slot.sp.visible = true;
    slot.vel.copy(vel);
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.startOpacity = opacity;
    slot.life = life;
    slot.maxLife = life;
    slot.drag = 0.91;
  }

  burstContactHit(pos, colorHex = 0xffe46b, strength = 1.0) {
    const count = Math.min(3, Math.max(2, Math.round(strength * 2.5)));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * 4.0 * strength;
      this.spawnSprite(
        this.sparkTex,
        pos,
        new THREE.Vector3(Math.cos(a) * spd, 1.4 + Math.random() * 2.8, Math.sin(a) * spd + 0.8),
        0.24 * strength,
        0.04,
        0.2 + Math.random() * 0.09,
        i === 0 ? 0xffffff : colorHex,
        0.95
      );
    }
  }

  burstGlassShatter(pos, colorHex = 0x3bf0ff, count = 7) {
    const n = Math.min(7, count);
    for (let i = 0; i < n; i++) {
      const slot = this._acquireMeshSlot(true);
      if (!slot.active) {
        slot.active = true;
        this.particles.push(slot);
      }
      slot.mat.color.setHex(i % 3 === 0 ? 0xe8fcff : colorHex);
      slot.mat.opacity = 0.88;
      const s = 0.14 + Math.random() * 0.15;
      slot.mesh.scale.set(s * 0.65, s * 1.45, s * 0.45);
      slot.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.32,
        pos.y + (Math.random() - 0.5) * 0.34,
        pos.z + (Math.random() - 0.5) * 0.28
      );
      slot.mesh.rotation.set(0, 0, 0);
      slot.mesh.visible = true;

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * 4.8;
      slot.vel.set(Math.cos(angle) * spd, 2.6 + Math.random() * 3.8, Math.sin(angle) * spd + 1.2);
      slot.rotVel.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18);
      slot.gravity = -24;
      slot.life = 0.44 + Math.random() * 0.2;
      slot.maxLife = 0.66;
    }
    this.burstSparkles(pos, 0xffffff, 3);
  }

  burstShatter(pos, colorHex = 0x268cff, count = 7) {
    const n = Math.min(7, count);
    for (let i = 0; i < n; i++) {
      const slot = this._acquireMeshSlot(false);
      if (!slot.active) {
        slot.active = true;
        this.particles.push(slot);
      }
      slot.mesh.geometry = this.rockGeo;
      slot.mat.color.setHex(colorHex);
      const s = 0.14 + Math.random() * 0.15;
      slot.mesh.scale.set(s, s * 0.9, s * 0.85);
      slot.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.36,
        pos.y + (Math.random() - 0.5) * 0.36,
        pos.z + (Math.random() - 0.5) * 0.32
      );
      slot.mesh.rotation.set(0, 0, 0);
      slot.mesh.visible = true;

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 4.6;
      slot.vel.set(Math.cos(angle) * spd, 2.8 + Math.random() * 4.0, Math.sin(angle) * spd + 1.2);
      slot.rotVel.set((Math.random() - 0.5) * 15, (Math.random() - 0.5) * 15, (Math.random() - 0.5) * 15);
      slot.gravity = -24;
      slot.life = 0.46 + Math.random() * 0.2;
      slot.maxLife = 0.68;
    }
    this.burstSparkles(pos, 0xffe45c, 3);
  }

  burstSparkles(pos, colorHex = 0xffe44d, count = 4) {
    const n = Math.min(4, count);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 4.0;
      this.spawnSprite(
        this.sparkTex,
        pos,
        new THREE.Vector3(Math.cos(a) * spd, 1.8 + Math.random() * 3.2, Math.sin(a) * spd),
        0.24,
        0.04,
        0.26 + Math.random() * 0.12,
        colorHex,
        1.0
      );
    }
  }

  burstPortalFlash(pos, colorHex = 0x00eaff) {
    this.spawnRing(pos, colorHex, 0.32, 2.1, 0.26);
    this.burstSparkles(pos, colorHex, 4);
  }

  spawnRing(pos, colorHex, startScale, targetScale, life) {
    const len = this.ringPool.length;
    let slot = null;
    for (let i = 0; i < len; i++) {
      const idx = (this._ringCursor + i) % len;
      if (!this.ringPool[idx].active) {
        this._ringCursor = (idx + 1) % len;
        slot = this.ringPool[idx];
        break;
      }
    }
    if (!slot) {
      slot = this.ringPool[this._ringCursor];
      this._ringCursor = (this._ringCursor + 1) % len;
    }
    if (!slot.active) {
      slot.active = true;
      this.rings.push(slot);
    }
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.92;
    slot.mesh.position.set(pos.x, pos.y, pos.z + 0.25);
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
    slot.life = life;
    slot.maxLife = life;
    slot.targetScale = targetScale;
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
        0.26 + Math.random() * 0.08,
        fireCol,
        0.95
      );
    }
    this.burstShatter(pos, ringHex === 0x00eeff ? 0x00d4ff : 0xff7a14, 6);
  }

  burstConfetti(pos, count = 8, spread = 4.5) {
    const n = Math.min(8, count);
    for (let i = 0; i < n; i++) {
      const slot = this._acquireMeshSlot(false);
      if (!slot.active) {
        slot.active = true;
        this.particles.push(slot);
      }
      const col = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      slot.mesh.geometry = this.confettiGeo;
      slot.mat.color.setHex(col);
      const s = 0.8 + Math.random() * 0.65;
      slot.mesh.scale.setScalar(s);
      slot.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.6,
        pos.y + (Math.random() - 0.5) * 0.4,
        pos.z + (Math.random() - 0.5) * 0.4
      );
      slot.mesh.rotation.set(0, 0, 0);
      slot.mesh.visible = true;

      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * spread;
      slot.vel.set(Math.cos(a) * spd, 3.2 + Math.random() * 4.0, Math.sin(a) * spd * 0.6);
      slot.rotVel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      slot.gravity = -10;
      slot.life = 0.68 + Math.random() * 0.35;
      slot.maxLife = 1.05;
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
      0.95
    );
  }

  burstWaterSplash(pos, scale = 1.0) {
    const p = { x: pos.x, y: pos.y, z: pos.z };
    this.spawnRing(p, 0xe8fbff, 0.28 * scale, 1.9 * scale, 0.34);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      const spd = (1.1 + Math.random() * 1.9) * scale;
      const slot = this._acquireMeshSlot(true);
      if (!slot.active) {
        slot.active = true;
        this.particles.push(slot);
      }
      slot.mat.color.setHex(i % 2 === 0 ? 0xffffff : 0x6ce8ff);
      slot.mesh.scale.setScalar((0.55 + Math.random() * 0.45) * scale);
      slot.mesh.position.set(p.x, p.y + 0.08, p.z);
      slot.mesh.visible = true;
      slot.vel.set(Math.cos(a) * spd, (3.2 + Math.random() * 2.4) * scale, Math.sin(a) * spd * 0.7);
      slot.rotVel.set(6, 8, 6);
      slot.gravity = -18;
      slot.life = 0.42 + Math.random() * 0.16;
      slot.maxLife = 0.58;
    }
    this.spawnSprite(
      this.fireTex,
      p,
      new THREE.Vector3(0, 1.8 * scale, 0),
      0.55 * scale,
      1.45 * scale,
      0.26,
      0xdffbff,
      0.78
    );
  }

  spawnTrailSpark(pos, colorHex = 0xffe46b, size = 0.14) {
    this.spawnSprite(
      this.sparkTex,
      pos,
      new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, 0),
      size,
      0.02,
      0.14,
      colorHex,
      0.85
    );
  }

  update(dt) {
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const s = this.sprites[i];
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.sp.visible = false;
        this.sprites.splice(i, 1);
        continue;
      }
      const prog = 1 - s.life / s.maxLife;
      const d = Math.pow(s.drag, dt * 60);
      s.vel.multiplyScalar(d);
      s.sp.position.addScaledVector(s.vel, dt);
      s.sp.scale.setScalar(THREE.MathUtils.lerp(s.startScale, s.endScale, prog));
      s.mat.opacity = s.startOpacity * (1 - prog);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(THREE.MathUtils.lerp(0.32, r.targetScale, prog));
      r.mat.opacity = 0.92 * (1 - prog);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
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
    for (let i = 0; i < this.sprites.length; i++) {
      this.sprites[i].active = false;
      this.sprites[i].sp.visible = false;
    }
    for (let i = 0; i < this.rings.length; i++) {
      this.rings[i].active = false;
      this.rings[i].mesh.visible = false;
    }
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
      this.particles[i].mesh.visible = false;
    }
    this.sprites.length = 0;
    this.rings.length = 0;
    this.particles.length = 0;
  }

  getActiveParticleCount() {
    return this.sprites.length + this.rings.length + this.particles.length;
  }
}

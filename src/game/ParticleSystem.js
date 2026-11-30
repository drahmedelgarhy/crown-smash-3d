import * as THREE from 'three';

const CONFETTI_COLORS = [
  0xffd536, 0x0ee3e3, 0xff3355, 0x29a3ff, 0xa84dff, 0x33e075, 0xffffff,
];

function makeSoftCloudTexture(stops) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  stops.forEach(([pos, col]) => g.addColorStop(pos, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.sprites = [];
    this.rings = [];
    this.flashLights = [];

    // Jagged realistic 3D rock & glass fracture geometries (no flat ugly cubes!)
    this.rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
    this.shardGeo = new THREE.OctahedronGeometry(0.52, 0);
    this.confettiGeo = new THREE.PlaneGeometry(0.2, 0.12);
    this.ringGeo = new THREE.RingGeometry(0.62, 1.0, 32);

    // Volumetric soft procedural fire, smoke, sandstone dust & spark textures
    this.fireTex = makeSoftCloudTexture([
      [0.0, 'rgba(255, 255, 230, 1.0)'],
      [0.25, 'rgba(255, 200, 50, 0.95)'],
      [0.58, 'rgba(255, 82, 16, 0.72)'],
      [0.85, 'rgba(140, 22, 8, 0.25)'],
      [1.0, 'rgba(60, 10, 5, 0.0)'],
    ]);
    this.smokeTex = makeSoftCloudTexture([
      [0.0, 'rgba(215, 195, 165, 0.68)'],
      [0.45, 'rgba(135, 118, 102, 0.48)'],
      [0.8, 'rgba(65, 58, 52, 0.18)'],
      [1.0, 'rgba(40, 35, 30, 0.0)'],
    ]);
    this.dustTex = makeSoftCloudTexture([
      [0.0, 'rgba(255, 238, 198, 0.72)'],
      [0.5, 'rgba(222, 186, 130, 0.42)'],
      [1.0, 'rgba(210, 175, 120, 0.0)'],
    ]);
    this.sparkTex = makeSoftCloudTexture([
      [0.0, 'rgba(255, 255, 255, 1.0)'],
      [0.3, 'rgba(255, 235, 130, 0.92)'],
      [0.7, 'rgba(255, 150, 30, 0.35)'],
      [1.0, 'rgba(255, 100, 0, 0.0)'],
    ]);
  }

  spawnFlashLight(pos, colorHex = 0xff8a24, intensity = 16, duration = 0.26) {
    const light = new THREE.PointLight(colorHex, intensity, 15, 1.6);
    light.position.copy(pos);
    light.position.z += 0.6;
    this.scene.add(light);
    this.flashLights.push({ light, life: duration, maxLife: duration, startIntensity: intensity });
  }

  spawnSprite(tex, pos, vel, startScale, endScale, life, colorHex = 0xffffff, opacity = 0.9, additive = false) {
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
      drag: 0.93,
      gravity: additive ? 0.5 : 1.8, // smoke/dust billows upward gently!
    });
  }

  // Realistic tactile contact spark + sandstone dust puff on EVERY ball hit!
  burstContactHit(pos, colorHex = 0xffe4a0, strength = 1.0) {
    const dustCount = Math.min(5, Math.max(2, Math.round(strength * 3)));
    for (let i = 0; i < dustCount; i++) {
      this.spawnSprite(
        this.dustTex,
        pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25, 0.15)),
        new THREE.Vector3((Math.random() - 0.5) * 2.4, 0.8 + Math.random() * 1.6, 0.6 + Math.random() * 1.0),
        0.35 * strength,
        1.15 * strength,
        0.38 + Math.random() * 0.18,
        colorHex,
        0.55,
        false
      );
    }

    const sparkCount = Math.min(8, Math.max(4, Math.round(strength * 5)));
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 4.8 * strength;
      this.spawnSprite(
        this.sparkTex,
        pos.clone(),
        new THREE.Vector3(Math.cos(a) * spd, 1.5 + Math.random() * 3.8, Math.sin(a) * spd + 1.2),
        0.16,
        0.04,
        0.22 + Math.random() * 0.14,
        0xfff2a8,
        0.95,
        true
      );
    }
  }

  burstGlassShatter(pos, colorHex = 0x16e07b, count = 20) {
    this.spawnFlashLight(pos, colorHex, 9, 0.18);
    const baseColor = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const c = baseColor.clone().offsetHSL(0, 0, (Math.random() - 0.1) * 0.28);
      const mat = new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: 0.04,
        metalness: 0.12,
        transparent: true,
        opacity: 0.86,
        clearcoat: 1.0,
        emissive: c,
        emissiveIntensity: 0.28,
      });
      const mesh = new THREE.Mesh(this.shardGeo, mat);
      const s = 0.12 + Math.random() * 0.18;
      mesh.scale.set(s * 0.55, s * 1.55, s * 0.25);
      mesh.position.copy(pos).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.36, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.36)
      );
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 5.8;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 2.5 + Math.random() * 4.8, Math.sin(angle) * spd + 1.4),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22),
        gravity: -20,
        bounceTable: true,
        life: 0.95 + Math.random() * 0.5,
        maxLife: 1.45,
        shrink: true,
      });
    }
    this.burstSparkles(pos, 0xffffff, 10);
  }

  burstShatter(pos, colorHex = 0x266bf0, count = 16) {
    this.spawnFlashLight(pos, 0xffd56b, 7, 0.16);
    const baseColor = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const c = baseColor.clone().offsetHSL((Math.random() - 0.5) * 0.06, 0, (Math.random() - 0.3) * 0.2);
      const mat = new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.42,
        metalness: 0.12,
      });
      const mesh = new THREE.Mesh(this.rockGeo, mat);
      const s = 0.14 + Math.random() * 0.19;
      mesh.scale.set(s * (0.7 + Math.random() * 0.6), s * (0.6 + Math.random() * 0.7), s * (0.7 + Math.random() * 0.5));
      mesh.position.copy(pos).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45)
      );
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 5.2;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 2.8 + Math.random() * 4.8, Math.sin(angle) * spd * 0.8 + 1.5),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16),
        gravity: -21,
        bounceTable: true,
        life: 1.0 + Math.random() * 0.5,
        maxLife: 1.5,
        shrink: true,
      });
    }

    // Sandstone dust cloud on stone shatter!
    for (let i = 0; i < 6; i++) {
      this.spawnSprite(
        this.dustTex,
        pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.4, 0.2)),
        new THREE.Vector3((Math.random() - 0.5) * 2.8, 0.9 + Math.random() * 1.8, (Math.random() - 0.5) * 1.6),
        0.55,
        1.9,
        0.65 + Math.random() * 0.35,
        0xe8d0a8,
        0.62,
        false
      );
    }
    this.burstSparkles(pos, 0xffdc3d, 8);
  }

  burstSparkles(pos, colorHex = 0xffe44d, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.8;
      this.spawnSprite(
        this.sparkTex,
        pos.clone(),
        new THREE.Vector3(Math.cos(a) * spd, 2.0 + Math.random() * 4.2, Math.sin(a) * spd),
        0.24,
        0.04,
        0.38 + Math.random() * 0.22,
        colorHex,
        1.0,
        true
      );
    }
  }

  burstPortalFlash(pos, colorHex = 0x00eaff) {
    this.spawnFlashLight(pos, colorHex, 12, 0.24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.position.copy(pos);
    ring.scale.setScalar(0.32);
    this.scene.add(ring);
    this.rings.push({ mesh: ring, life: 0.32, maxLife: 0.32, targetScale: 2.3 });
    this.burstSparkles(pos, colorHex, 14);
  }

  // CINEMATIC VOLUMETRIC EXPLOSION (Dynamic Flash Light + Fireball Core + Billowing Smoke + Flying Embers!)
  burstExplosion(pos, scale = 1.0, ringHex = 0xffb833) {
    this.spawnFlashLight(pos, ringHex === 0x00eeff ? 0x00eeff : 0xff7b1a, 18 * scale, 0.3);

    // Expanding shockwave ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.position.copy(pos);
    ring.position.z += 0.35;
    ring.scale.setScalar(0.35 * scale);
    this.scene.add(ring);
    this.rings.push({ mesh: ring, life: 0.36, maxLife: 0.36, targetScale: 3.1 * scale });

    // Glowing volumetric fireball core (additive bloom!)
    const fireCol = ringHex === 0x00eeff ? 0x66f7ff : 0xffffff;
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.8 + Math.random() * 2.8) * scale;
      this.spawnSprite(
        this.fireTex,
        pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, 0.2)),
        new THREE.Vector3(Math.cos(a) * spd, (0.8 + Math.random() * 2.6) * scale, Math.sin(a) * spd * 0.6),
        0.95 * scale,
        2.5 * scale,
        0.34 + Math.random() * 0.2,
        fireCol,
        0.95,
        true
      );
    }

    // Billowing warm smoke & desert dust clouds rising naturally!
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (1.2 + Math.random() * 3.4) * scale;
      this.spawnSprite(
        this.smokeTex,
        pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3, 0.1)),
        new THREE.Vector3(Math.cos(a) * spd, (1.4 + Math.random() * 2.6) * scale, Math.sin(a) * spd * 0.5),
        0.75 * scale,
        2.9 * scale,
        0.85 + Math.random() * 0.5,
        0x78695c,
        0.65,
        false
      );
    }

    // High-speed hot flying ember sparks + jagged rock debris!
    this.burstSparkles(pos, ringHex === 0x00eeff ? 0x7df9ff : 0xffd24d, 16);
    this.burstShatter(pos, ringHex === 0x00eeff ? 0x00ccff : 0x6e3a20, 10);
  }

  burstConfetti(pos, count = 26, spread = 5.5) {
    for (let i = 0; i < count; i++) {
      const col = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
      const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(this.confettiGeo, mat);
      const s = 0.8 + Math.random() * 0.9;
      mesh.scale.setScalar(s);
      mesh.position.copy(pos).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6)
      );
      this.scene.add(mesh);

      const a = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * spread;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, 3.8 + Math.random() * 5.2, Math.sin(a) * spd * 0.7),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16),
        gravity: -7.5,
        drag: 0.965,
        bounceTable: false,
        life: 1.2 + Math.random() * 0.8,
        maxLife: 2.0,
        shrink: true,
      });
    }
  }

  burstMuzzle(pos, dir) {
    this.spawnFlashLight(pos, 0xffd266, 8, 0.12);
    this.spawnSprite(this.fireTex, pos.clone(), dir.clone().multiplyScalar(2.4), 0.72, 1.35, 0.14, 0xfff5c0, 0.95, true);
    for (let i = 0; i < 6; i++) {
      this.spawnSprite(
        this.smokeTex,
        pos.clone(),
        new THREE.Vector3(
          dir.x * 2.2 + (Math.random() - 0.5) * 2.4,
          dir.y * 2.2 + 0.8 + Math.random() * 1.6,
          dir.z * 2.2 + (Math.random() - 0.5) * 1.8
        ),
        0.35,
        1.25,
        0.42 + Math.random() * 0.2,
        0xf5ece0,
        0.55,
        false
      );
    }
  }

  spawnTrailSpark(pos, colorHex = 0xffe46b, size = 0.18) {
    this.spawnSprite(
      this.sparkTex,
      pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1, 0)),
      new THREE.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, 0),
      size,
      0.03,
      0.22,
      colorHex,
      0.88,
      true
    );
  }

  update(dt) {
    // Dynamic explosion point lights decay smoothly
    for (let i = this.flashLights.length - 1; i >= 0; i--) {
      const fl = this.flashLights[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        this.scene.remove(fl.light);
        this.flashLights.splice(i, 1);
      } else {
        const t = fl.life / fl.maxLife;
        fl.light.intensity = fl.startIntensity * t * t;
      }
    }

    // Soft volumetric fire / smoke / dust / spark sprites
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
      s.vel.y += s.gravity * dt;
      const d = Math.pow(s.drag, dt * 60);
      s.vel.multiplyScalar(d);
      s.sp.position.addScaledVector(s.vel, dt);

      const scale = THREE.MathUtils.lerp(s.startScale, s.endScale, prog);
      s.sp.scale.setScalar(scale);
      s.sp.material.opacity = s.startOpacity * Math.pow(1 - prog, 1.35);
    }

    // Physical 3D jagged rock/glass debris with realistic table bounce!
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        if (p.mesh.material) p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }

      p.vel.y += p.gravity * dt;
      if (p.drag) {
        const d = Math.pow(p.drag, dt * 60);
        p.vel.multiplyScalar(d);
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;

      // Bounce shattered debris realistically off the temple table top!
      if (
        p.bounceTable &&
        p.vel.y < 0 &&
        p.mesh.position.y < 0.08 &&
        p.mesh.position.y > -0.2 &&
        Math.abs(p.mesh.position.x) < 3.1 &&
        Math.abs(p.mesh.position.z) < 1.3
      ) {
        p.mesh.position.y = 0.08;
        p.vel.y = -p.vel.y * 0.42;
        p.vel.x *= 0.72;
        p.vel.z *= 0.72;
      }

      const t = Math.max(0, p.life / p.maxLife);
      if (p.shrink && t < 0.38) {
        const sc = t / 0.38;
        p.mesh.scale.multiplyScalar(0.92 + 0.08 * sc);
      }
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
      r.mesh.scale.setScalar(0.35 + prog * r.targetScale);
      r.mesh.material.opacity = (1 - prog) * 0.9;
    }
  }

  clear() {
    this.flashLights.forEach((fl) => this.scene.remove(fl.light));
    this.sprites.forEach((s) => {
      this.scene.remove(s.sp);
      s.sp.material.dispose();
    });
    this.particles.forEach((p) => {
      this.scene.remove(p.mesh);
      if (p.mesh.material) p.mesh.material.dispose();
    });
    this.rings.forEach((r) => {
      this.scene.remove(r.mesh);
      r.mesh.material.dispose();
    });
    this.flashLights = [];
    this.sprites = [];
    this.particles = [];
    this.rings = [];
  }
}

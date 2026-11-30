import * as THREE from 'three';

const CONFETTI_COLORS = [
  0xffd536, 0x0ee3e3, 0xff3355, 0x29a3ff, 0xa84dff, 0x33e075, 0xffffff,
];

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.rings = [];

    this.cubeGeo = new THREE.BoxGeometry(1, 1, 1);
    this.shardGeo = new THREE.OctahedronGeometry(0.55, 0);
    this.confettiGeo = new THREE.PlaneGeometry(0.22, 0.13);
    this.sphereGeo = new THREE.SphereGeometry(1, 10, 8);
    this.ringGeo = new THREE.RingGeometry(0.65, 1.0, 28);
  }

  burstGlassShatter(pos, colorHex = 0x16e07b, count = 18) {
    const baseColor = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const c = baseColor.clone().offsetHSL(0, 0, (Math.random() - 0.15) * 0.25);
      const mat = new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: 0.05,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
        clearcoat: 1.0,
        emissive: c,
        emissiveIntensity: 0.25,
      });
      const mesh = new THREE.Mesh(this.shardGeo, mat);
      const s = 0.14 + Math.random() * 0.18;
      mesh.scale.set(s * 0.65, s * 1.45, s * 0.35);
      mesh.position.copy(pos).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.4)
      );
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 6.0;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 2.8 + Math.random() * 5.2, Math.sin(angle) * spd + 1.4),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20),
        gravity: -18,
        life: 0.72 + Math.random() * 0.45,
        maxLife: 1.18,
        shrink: true,
      });
    }
    this.burstSparkles(pos, 0xffffff, 10);
  }

  burstShatter(pos, colorHex = 0x2b75ff, count = 14) {
    const baseColor = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const c = baseColor.clone().offsetHSL((Math.random() - 0.5) * 0.08, 0, (Math.random() - 0.3) * 0.18);
      const mat = new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.25,
        metalness: 0.12,
      });
      const mesh = new THREE.Mesh(this.cubeGeo, mat);
      const s = 0.13 + Math.random() * 0.16;
      mesh.scale.set(s, s * (0.7 + Math.random() * 0.7), s);
      mesh.position.copy(pos).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45)
      );
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * 5.6;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 3.2 + Math.random() * 5.2, Math.sin(angle) * spd * 0.8 + 1.5),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        gravity: -19,
        life: 0.75 + Math.random() * 0.45,
        maxLife: 1.2,
        shrink: true,
      });
    }
    this.burstSparkles(pos, 0xffdc3d, 8);
  }

  burstSparkles(pos, colorHex = 0xffe44d, count = 10) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.sphereGeo, mat);
      const s = 0.065 + Math.random() * 0.085;
      mesh.scale.setScalar(s);
      mesh.position.copy(pos);
      this.scene.add(mesh);

      const a = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 4.5;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, 2.0 + Math.random() * 4.0, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(),
        gravity: -8,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.67,
        shrink: true,
      });
    }
  }

  burstPortalFlash(pos, colorHex = 0x00eaff) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.position.copy(pos);
    ring.scale.setScalar(0.35);
    this.scene.add(ring);
    this.rings.push({ mesh: ring, life: 0.32, maxLife: 0.32, targetScale: 2.3 });
    this.burstSparkles(pos, colorHex, 14);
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
        life: 1.2 + Math.random() * 0.8,
        maxLife: 2.0,
        shrink: true,
      });
    }
  }

  burstExplosion(pos, scale = 1.0, ringHex = 0xffe047) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringHex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.position.copy(pos);
    ring.position.z += 0.3;
    ring.scale.setScalar(0.35 * scale);
    this.scene.add(ring);
    this.rings.push({
      mesh: ring,
      life: 0.4,
      maxLife: 0.4,
      targetScale: 3.6 * scale,
    });

    const fireColors = [0xfff282, 0xffa61a, 0xff3b30, 0x0ee8e8];
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: fireColors[i % fireColors.length],
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(this.sphereGeo, mat);
      const s = (0.24 + Math.random() * 0.3) * scale;
      mesh.scale.setScalar(s);
      mesh.position.copy(pos);
      this.scene.add(mesh);

      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.3) * 5;
      const spd = (2.5 + Math.random() * 5.5) * scale;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, elev + 2.2, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(),
        gravity: -4,
        drag: 0.92,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        shrink: true,
      });
    }

    this.burstConfetti(pos, 22, 6.8 * scale);
  }

  burstMuzzle(pos, dir) {
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfff078, transparent: true, opacity: 0.95 });
    const flash = new THREE.Mesh(this.sphereGeo, flashMat);
    flash.scale.setScalar(0.42);
    flash.position.copy(pos);
    this.scene.add(flash);
    this.particles.push({
      mesh: flash,
      vel: dir.clone().multiplyScalar(2.5),
      rotVel: new THREE.Vector3(),
      gravity: 0,
      life: 0.12,
      maxLife: 0.12,
      shrink: true,
    });

    for (let i = 0; i < 7; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff8e6, transparent: true, opacity: 0.72 });
      const puff = new THREE.Mesh(this.sphereGeo, mat);
      puff.scale.setScalar(0.14 + Math.random() * 0.14);
      puff.position.copy(pos);
      this.scene.add(puff);
      this.particles.push({
        mesh: puff,
        vel: new THREE.Vector3(
          dir.x * 2 + (Math.random() - 0.5) * 3.0,
          dir.y * 2 + 0.8 + Math.random() * 2.0,
          dir.z * 2 + (Math.random() - 0.5) * 2.0
        ),
        rotVel: new THREE.Vector3(),
        gravity: 1.5,
        drag: 0.91,
        life: 0.32 + Math.random() * 0.18,
        maxLife: 0.5,
        shrink: true,
      });
    }
  }

  spawnTrailSpark(pos, colorHex = 0xffe46b, size = 0.09) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(this.shardGeo, mat);
    mesh.scale.setScalar(size);
    mesh.position.copy(pos).add(
      new THREE.Vector3((Math.random() - 0.5) * 0.14, (Math.random() - 0.5) * 0.14, (Math.random() - 0.5) * 0.14)
    );
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, 0),
      rotVel: new THREE.Vector3(8, 10, 6),
      gravity: -1.5,
      life: 0.24,
      maxLife: 0.24,
      shrink: true,
    });
  }

  update(dt) {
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

      const t = Math.max(0, p.life / p.maxLife);
      if (p.shrink && t < 0.45) {
        const s = t / 0.45;
        p.mesh.scale.multiplyScalar(0.92 + 0.08 * s);
      }
      if (p.mesh.material && p.mesh.material.transparent) {
        p.mesh.material.opacity = Math.min(1, t * 1.4);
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
      const scale = 0.35 + prog * r.targetScale;
      r.mesh.scale.setScalar(scale);
      r.mesh.material.opacity = (1 - prog) * 0.9;
    }
  }

  clear() {
    this.particles.forEach((p) => {
      this.scene.remove(p.mesh);
      if (p.mesh.material) p.mesh.material.dispose();
    });
    this.rings.forEach((r) => {
      this.scene.remove(r.mesh);
      r.mesh.material.dispose();
    });
    this.particles = [];
    this.rings = [];
  }
}

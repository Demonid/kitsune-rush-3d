import * as THREE from 'three';
import type { Vec3, VfxEvent } from '../types';
import { getWorldTextures, type WorldTextureSet } from './WorldTextures';

interface ActiveParticle {
  obj: THREE.Object3D;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  maxAge: number;
  gravity: number;
  drag: number;
  scaleStart: number;
  scaleEnd: number;
  fadeOut: boolean;
  material: THREE.Material;
  disposeMaterial: boolean;
  disposeGeometry: boolean;
  flatRing?: boolean;
  orbitCenter?: THREE.Vector3;
  orbitAngle?: number;
  orbitRadius?: number;
  orbitSpeed?: number;
}

interface FloatingText {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  texture: THREE.CanvasTexture;
  age: number;
  maxAge: number;
  velY: number;
}

const MAX_PARTICLES = 280;

export class VfxSystem {
  private scene: THREE.Scene;
  private group: THREE.Group;
  private textures: WorldTextureSet;
  private particles: ActiveParticle[] = [];
  private texts: FloatingText[] = [];

  // Shared reusable geometries
  private splinterGeo: THREE.BoxGeometry;
  private shardGeo: THREE.OctahedronGeometry;
  private ringGeo: THREE.TorusGeometry;
  private flatRingGeo: THREE.RingGeometry;
  private starGeo: THREE.OctahedronGeometry;
  private sphereGeo: THREE.SphereGeometry;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'vfx-system';
    this.scene.add(this.group);

    this.textures = getWorldTextures();

    this.splinterGeo = new THREE.BoxGeometry(0.14, 0.05, 0.48);
    this.shardGeo = new THREE.OctahedronGeometry(0.16, 0);
    this.ringGeo = new THREE.TorusGeometry(0.9, 0.08, 8, 28);
    this.flatRingGeo = new THREE.RingGeometry(0.55, 1.0, 32);
    this.starGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.sphereGeo = new THREE.SphereGeometry(0.35, 10, 8);
  }

  private pushParticle(p: ActiveParticle): void {
    // Cap particle pool cleanly to prevent lag on huge TNT/Nitro chains
    if (this.particles.length >= MAX_PARTICLES) {
      const oldest = this.particles.shift()!;
      this.destroyParticle(oldest);
    }
    this.group.add(p.obj);
    this.particles.push(p);
  }

  private destroyParticle(p: ActiveParticle): void {
    this.group.remove(p.obj);
    if (p.disposeMaterial) p.material.dispose();
    if (p.disposeGeometry && (p.obj as THREE.Mesh).geometry) {
      (p.obj as THREE.Mesh).geometry.dispose();
    }
  }

  private spawnSprite(
    pos: Vec3,
    vel: THREE.Vector3,
    color: number,
    map: THREE.Texture,
    maxAge: number,
    scaleStart: number,
    scaleEnd: number,
    gravity = 0,
    drag = 2.0,
    additive = false
  ): void {
    const mat = new THREE.SpriteMaterial({
      map,
      color,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(pos.x, pos.y, pos.z);
    sprite.scale.setScalar(scaleStart);
    this.pushParticle({
      obj: sprite,
      vel,
      rotVel: new THREE.Vector3(),
      age: 0,
      maxAge,
      gravity,
      drag,
      scaleStart,
      scaleEnd,
      fadeOut: true,
      material: mat,
      disposeMaterial: true,
      disposeGeometry: false,
    });
  }

  private spawnRing(
    pos: Vec3,
    color: number,
    scaleStart: number,
    scaleEnd: number,
    maxAge: number,
    horizontal = true
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(horizontal ? this.flatRingGeo : this.ringGeo, mat);
    mesh.position.set(pos.x, pos.y, pos.z);
    // In 2.5D side-scrolling view, orient main impact rings toward camera (+Z) so they read bold & vivid!
    if (horizontal) mesh.rotation.x = -Math.PI / 2;
    else mesh.rotation.set(0, 0, Math.random() * Math.PI);
    mesh.scale.setScalar(scaleStart);
    this.pushParticle({
      obj: mesh,
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(0, horizontal ? 0 : 4.5, horizontal ? 0 : 2.5),
      age: 0,
      maxAge,
      gravity: 0,
      drag: 0,
      scaleStart,
      scaleEnd,
      fadeOut: true,
      material: mat,
      disposeMaterial: true,
      disposeGeometry: false,
      flatRing: true,
    });
  }

  public emit(ev: VfxEvent): void {
    const s = ev.scale ?? 1;
    const p = ev.pos;

    switch (ev.type) {
      case 'dust': {
        const col = ev.color ?? 0xf3e5d0;
        const count = Math.max(4, Math.round(6 * s));
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
          const spd = (1.4 + Math.random() * 1.8) * s;
          this.spawnSprite(
            { x: p.x + Math.cos(a) * 0.25 * s, y: p.y + 0.1, z: p.z + Math.sin(a) * 0.25 * s },
            new THREE.Vector3(Math.cos(a) * spd, 0.8 + Math.random() * 1.1, Math.sin(a) * spd),
            col,
            this.textures.softParticle,
            0.38 + Math.random() * 0.22,
            0.42 * s,
            1.15 * s,
            -0.8,
            3.2,
            false
          );
        }
        break;
      }

      case 'splinter': {
        const col = ev.color ?? 0xc8803c;
        const count = Math.max(6, Math.round(9 * s));
        for (let i = 0; i < count; i++) {
          const mat = new THREE.MeshStandardMaterial({
            color: i % 3 === 0 ? 0xf2c27a : col,
            roughness: 0.72,
            metalness: 0.08,
            transparent: true,
            opacity: 1,
          });
          const mesh = new THREE.Mesh(i % 4 === 0 ? this.shardGeo : this.splinterGeo, mat);
          mesh.position.set(
            p.x + (Math.random() - 0.5) * 0.5 * s,
            p.y + (Math.random() - 0.5) * 0.4 * s,
            p.z + (Math.random() - 0.5) * 0.5 * s
          );
          const a = Math.random() * Math.PI * 2;
          const spd = (2.8 + Math.random() * 4.5) * s;
          this.pushParticle({
            obj: mesh,
            vel: new THREE.Vector3(Math.cos(a) * spd, 4.5 + Math.random() * 5.2, Math.sin(a) * spd),
            rotVel: new THREE.Vector3(
              (Math.random() - 0.5) * 14,
              (Math.random() - 0.5) * 14,
              (Math.random() - 0.5) * 14
            ),
            age: 0,
            maxAge: 0.65 + Math.random() * 0.35,
            gravity: -22,
            drag: 0.8,
            scaleStart: (0.9 + Math.random() * 0.5) * s,
            scaleEnd: 0.15 * s,
            fadeOut: true,
            material: mat,
            disposeMaterial: true,
            disposeGeometry: false,
          });
        }
        // Subtle wood dust puff
        this.spawnSprite(
          p,
          new THREE.Vector3(0, 0.5, 0),
          0xffe6ba,
          this.textures.softParticle,
          0.35,
          0.9 * s,
          2.1 * s,
          0,
          2.5,
          false
        );
        break;
      }

      case 'explosion': {
        const coreColor = ev.color ?? 0xff7b24;
        // Flash core sphere
        const flashMat = new THREE.MeshBasicMaterial({
          color: 0xfff2a6,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const flash = new THREE.Mesh(this.sphereGeo, flashMat);
        flash.position.set(p.x, p.y, p.z);
        this.pushParticle({
          obj: flash,
          vel: new THREE.Vector3(),
          rotVel: new THREE.Vector3(),
          age: 0,
          maxAge: 0.3,
          gravity: 0,
          drag: 0,
          scaleStart: 0.8 * s,
          scaleEnd: 4.8 * s,
          fadeOut: true,
          material: flashMat,
          disposeMaterial: true,
          disposeGeometry: false,
        });

        // Blast rings
        this.spawnRing(p, coreColor, 0.5 * s, 3.8 * s, 0.42, true);
        this.spawnRing({ x: p.x, y: p.y + 0.25, z: p.z }, 0xffe46b, 0.4 * s, 2.9 * s, 0.35, false);

        // Fire & smoke puffs
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const elev = (Math.random() - 0.15) * 4.5;
          const spd = (2.5 + Math.random() * 5.8) * s;
          const isSmoke = i >= 8;
          this.spawnSprite(
            p,
            new THREE.Vector3(Math.cos(a) * spd, elev + 1.8, Math.sin(a) * spd),
            isSmoke ? 0x3b3230 : i % 2 === 0 ? coreColor : 0xffdf59,
            this.textures.softParticle,
            isSmoke ? 0.65 + Math.random() * 0.3 : 0.42 + Math.random() * 0.2,
            (isSmoke ? 0.9 : 1.1) * s,
            (isSmoke ? 2.6 : 0.3) * s,
            isSmoke ? -1.2 : -6,
            2.2,
            !isSmoke
          );
        }
        // Star sparks
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
          this.spawnSprite(
            p,
            new THREE.Vector3(Math.cos(a) * 6.5 * s, 3 + Math.random() * 4.5, Math.sin(a) * 6.5 * s),
            0xfff099,
            this.textures.starParticle,
            0.55,
            0.65 * s,
            0.1,
            -12,
            1.4,
            true
          );
        }
        break;
      }

      case 'sparkle': {
        const col = ev.color ?? 0xffe46b;
        const count = Math.max(5, Math.round(7 * s));
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
          const spd = (1.6 + Math.random() * 2.4) * s;
          this.spawnSprite(
            { x: p.x + (Math.random() - 0.5) * 0.3, y: p.y + (Math.random() - 0.5) * 0.3, z: p.z + (Math.random() - 0.5) * 0.3 },
            new THREE.Vector3(Math.cos(a) * spd, 2.0 + Math.random() * 2.5, Math.sin(a) * spd),
            i % 2 === 0 ? col : 0xffffff,
            this.textures.starParticle,
            0.45 + Math.random() * 0.25,
            0.55 * s,
            0.05,
            -3.0,
            2.0,
            true
          );
        }
        break;
      }

      case 'spin_ring': {
        const col = ev.color ?? 0xffb36b;
        this.spawnRing({ x: p.x, y: p.y + 0.1, z: p.z }, col, 0.55 * s, 2.25 * s, 0.28, false);
        this.spawnRing({ x: p.x, y: p.y - 0.1, z: p.z }, 0xfff0d1, 0.45 * s, 1.95 * s, 0.24, true);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          this.spawnSprite(
            { x: p.x + Math.cos(a) * 0.9 * s, y: p.y, z: p.z + Math.sin(a) * 0.9 * s },
            new THREE.Vector3(-Math.sin(a) * 3.8 * s, 0.6, Math.cos(a) * 3.8 * s),
            i % 2 === 0 ? col : 0xffffff,
            this.textures.starParticle,
            0.26,
            0.45 * s,
            0.08,
            0,
            1.8,
            true
          );
        }
        break;
      }

      case 'firework': {
        const palette = [0xff5ca8, 0x53f3ff, 0xffe45e, 0x8dff66, 0xc97bff, 0xff8a3d];
        const baseColor = ev.color;
        const count = 18;
        for (let i = 0; i < count; i++) {
          const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          const dir = new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta),
            Math.cos(phi),
            Math.sin(phi) * Math.sin(theta)
          );
          const spd = (5.0 + Math.random() * 2.5) * s;
          this.spawnSprite(
            p,
            dir.multiplyScalar(spd),
            baseColor ?? palette[i % palette.length],
            this.textures.starParticle,
            0.78 + Math.random() * 0.3,
            0.72 * s,
            0.08,
            -8.5,
            1.5,
            true
          );
        }
        this.spawnRing(p, baseColor ?? 0xfff099, 0.4 * s, 3.2 * s, 0.45, false);
        break;
      }

      case 'shockwave': {
        const col = ev.color ?? 0xff9b38;
        this.spawnRing({ x: p.x, y: p.y + 0.08, z: p.z }, col, 0.4 * s, 4.6 * s, 0.48, true);
        this.spawnRing({ x: p.x, y: p.y + 0.14, z: p.z }, 0xffffff, 0.25 * s, 3.4 * s, 0.36, true);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.spawnSprite(
            { x: p.x + Math.cos(a) * 0.6 * s, y: p.y + 0.15, z: p.z + Math.sin(a) * 0.6 * s },
            new THREE.Vector3(Math.cos(a) * 4.5 * s, 1.5, Math.sin(a) * 4.5 * s),
            col,
            this.textures.softParticle,
            0.38,
            0.55 * s,
            1.1 * s,
            -3,
            2.6,
            true
          );
        }
        break;
      }

      case 'cannon_blast': {
        const col = ev.color ?? 0xffd25a;
        this.spawnRing(p, col, 0.5 * s, 3.0 * s, 0.34, false);
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = (2.0 + Math.random() * 4.0) * s;
          const isSmoke = i >= 5;
          this.spawnSprite(
            p,
            new THREE.Vector3(Math.cos(a) * spd, (Math.random() - 0.2) * 3.5, Math.sin(a) * spd),
            isSmoke ? 0xe8ded1 : col,
            isSmoke ? this.textures.softParticle : this.textures.starParticle,
            isSmoke ? 0.5 : 0.35,
            (isSmoke ? 0.85 : 0.75) * s,
            (isSmoke ? 2.2 : 0.1) * s,
            0,
            2.4,
            !isSmoke
          );
        }
        break;
      }

      case 'phase_burst': {
        const col = ev.color ?? 0xd94dff;
        this.spawnRing({ x: p.x, y: p.y + 0.1, z: p.z }, col, 0.4 * s, 3.4 * s, 0.38, true);
        this.spawnRing({ x: p.x, y: p.y + 0.6, z: p.z }, col, 0.4 * s, 2.5 * s, 0.34, false);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          this.spawnSprite(
            { x: p.x + Math.cos(a) * 0.4, y: p.y + 0.5, z: p.z + Math.sin(a) * 0.4 },
            new THREE.Vector3(Math.cos(a) * 4.2 * s, (Math.random() - 0.3) * 3.0, Math.sin(a) * 4.2 * s),
            i % 3 === 0 ? 0xffffff : col,
            this.textures.starParticle,
            0.46,
            0.55 * s,
            0.05,
            0,
            2.0,
            true
          );
        }
        break;
      }

      case 'hurt_stars': {
        const center = new THREE.Vector3(p.x, p.y + 0.75, p.z);
        for (let i = 0; i < 5; i++) {
          const mat = new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xffe45e : 0xff6b8b,
            transparent: true,
            opacity: 1,
          });
          const star = new THREE.Mesh(this.starGeo, mat);
          star.position.copy(center);
          this.pushParticle({
            obj: star,
            vel: new THREE.Vector3(),
            rotVel: new THREE.Vector3(3, 6, 2),
            age: 0,
            maxAge: 0.72,
            gravity: 0,
            drag: 0,
            scaleStart: 1.0 * s,
            scaleEnd: 0.1 * s,
            fadeOut: true,
            material: mat,
            disposeMaterial: true,
            disposeGeometry: false,
            orbitCenter: center.clone(),
            orbitAngle: (i / 5) * Math.PI * 2,
            orbitRadius: 0.95 * s,
            orbitSpeed: 7.5,
          });
        }
        break;
      }

      case 'hit_pop': {
        const col = ev.color ?? 0xffffff;
        this.spawnSprite(
          p,
          new THREE.Vector3(0, 0.3, 0),
          col,
          this.textures.starParticle,
          0.22,
          1.35 * s,
          2.2 * s,
          0,
          1,
          true
        );
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
          this.spawnSprite(
            p,
            new THREE.Vector3(Math.cos(a) * 4.2 * s, 2.2 + Math.random() * 1.8, Math.sin(a) * 4.2 * s),
            ev.color ?? 0xffe57f,
            this.textures.starParticle,
            0.3,
            0.48 * s,
            0.05,
            -6,
            2.0,
            true
          );
        }
        break;
      }
    }
  }

  public spawnFloatingText(pos: Vec3, text: string, color = '#ffe57f'): void {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 96);

    ctx.font = '900 54px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(22, 14, 18, 0.92)';
    ctx.strokeText(text, 128, 48);
    ctx.fillStyle = color;
    ctx.fillText(text, 128, 48);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(pos.x, pos.y + 1.0, pos.z);
    sprite.scale.set(2.4, 0.9, 1);
    sprite.renderOrder = 100;
    this.group.add(sprite);

    this.texts.push({
      sprite,
      material: mat,
      texture,
      age: 0,
      maxAge: 0.95,
      velY: 2.2,
    });
  }

  public update(dt: number): void {
    const step = Math.min(dt, 0.05);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += step;
      if (p.age >= p.maxAge) {
        this.destroyParticle(p);
        this.particles.splice(i, 1);
        continue;
      }

      const t = p.age / p.maxAge;
      const easeOut = 1 - Math.pow(1 - t, 3);

      if (p.orbitCenter && p.orbitAngle !== undefined && p.orbitRadius !== undefined && p.orbitSpeed !== undefined) {
        p.orbitAngle += p.orbitSpeed * step;
        p.obj.position.set(
          p.orbitCenter.x + Math.cos(p.orbitAngle) * p.orbitRadius,
          p.orbitCenter.y + Math.sin(p.age * 10) * 0.12,
          p.orbitCenter.z + Math.sin(p.orbitAngle) * p.orbitRadius
        );
      } else {
        p.vel.y += p.gravity * step;
        const damp = Math.max(0, 1 - p.drag * step);
        p.vel.x *= damp;
        p.vel.z *= damp;
        p.obj.position.x += p.vel.x * step;
        p.obj.position.y += p.vel.y * step;
        p.obj.position.z += p.vel.z * step;
      }

      p.obj.rotation.x += p.rotVel.x * step;
      p.obj.rotation.y += p.rotVel.y * step;
      p.obj.rotation.z += p.rotVel.z * step;

      const sc = p.scaleStart + (p.scaleEnd - p.scaleStart) * easeOut;
      if (p.obj instanceof THREE.Sprite) {
        p.obj.scale.set(sc, sc, 1);
      } else {
        p.obj.scale.setScalar(sc);
      }

      if (p.fadeOut) {
        const opacity = p.flatRing ? Math.pow(1 - t, 1.8) : t > 0.45 ? 1 - (t - 0.45) / 0.55 : 1;
        (p.material as THREE.Material & { opacity: number }).opacity = Math.max(0, opacity);
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const ft = this.texts[i];
      ft.age += step;
      if (ft.age >= ft.maxAge) {
        this.group.remove(ft.sprite);
        ft.material.dispose();
        ft.texture.dispose();
        this.texts.splice(i, 1);
        continue;
      }
      const t = ft.age / ft.maxAge;
      ft.sprite.position.y += ft.velY * step * (1 - t * 0.65);
      const pop = t < 0.14 ? 0.45 + (t / 0.14) * 0.72 : t < 0.25 ? 1.17 - ((t - 0.14) / 0.11) * 0.17 : 1.0;
      ft.sprite.scale.set(2.4 * pop, 0.9 * pop, 1);
      ft.material.opacity = t > 0.55 ? Math.max(0, 1 - (t - 0.55) / 0.45) : 1;
    }
  }

  public dispose(): void {
    for (const p of this.particles) this.destroyParticle(p);
    this.particles = [];
    for (const ft of this.texts) {
      this.group.remove(ft.sprite);
      ft.material.dispose();
      ft.texture.dispose();
    }
    this.texts = [];

    this.splinterGeo.dispose();
    this.shardGeo.dispose();
    this.ringGeo.dispose();
    this.flatRingGeo.dispose();
    this.starGeo.dispose();
    this.sphereGeo.dispose();

    this.scene.remove(this.group);
  }
}

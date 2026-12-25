import * as THREE from 'three';
import type { BossConfig, PlayerState, SfxName } from '../types';
import type { VfxSystem } from '../world/VfxSystem';

export interface BossCallbacks {
  onSfx?: (sfx: SfxName, pitch?: number) => void;
  onRumble?: (intensity: number, ms: number) => void;
  onHitStop?: (sec: number) => void;
  onShake?: (intensity: number) => void;
  onPhaseChange?: (phase: number) => void;
}

type BossState =
  | 'inactive'
  | 'intro'
  | 'idle'
  | 'jump_windup'
  | 'jump_air'
  | 'dash_windup'
  | 'dash_sweep'
  | 'dizzy'
  | 'hurt'
  | 'defeated';

interface ShockwaveRing {
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  radius: number;
  maxRadius: number;
  speed: number;
}

export class BossController {
  private readonly scene: THREE.Scene;
  private readonly config: BossConfig;
  private readonly vfx: VfxSystem;
  private readonly callbacks: BossCallbacks;
  private readonly group = new THREE.Group();
  private readonly bodyGroup = new THREE.Group();
  private readonly tails: THREE.Group[] = [];
  private readonly orbsGroup = new THREE.Group();
  private readonly orbMeshes: THREE.Mesh[] = [];
  private readonly dizzyHalo = new THREE.Group();
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly bodyMats: THREE.MeshStandardMaterial[] = [];
  private readonly shockwaves: ShockwaveRing[] = [];

  private hp: number;
  private readonly maxHp: number;
  private phase = 1;
  private state: BossState = 'inactive';
  private stateTimer = 0;
  private slamsRemaining = 0;
  private active = false;
  private defeated = false;
  private hurtFlashTimer = 0;
  private invulnTimer = 0;
  private attackCounter = 0;

  private readonly pos: THREE.Vector3;
  private readonly dashStart = new THREE.Vector3();
  private readonly dashTarget = new THREE.Vector3();
  private readonly jumpStart = new THREE.Vector3();
  private readonly jumpTarget = new THREE.Vector3();
  private elapsedTime = 0;
  private disposed = false;

  constructor(
    scene: THREE.Scene,
    config: BossConfig,
    vfx: VfxSystem,
    callbacks: BossCallbacks = {}
  ) {
    this.scene = scene;
    this.config = config;
    this.vfx = vfx;
    this.callbacks = callbacks;
    this.maxHp = config.maxHp;
    this.hp = config.maxHp;
    this.pos = new THREE.Vector3(
      config.arenaCenter.x,
      config.arenaCenter.y + 12,
      config.arenaCenter.z - 4
    );

    this.group.name = 'LordKitsunebiBoss';
    this.group.position.copy(this.pos);
    this.group.visible = false;
    this.group.add(this.bodyGroup);

    this.buildModel();
    this.scene.add(this.group);
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private buildModel(): void {
    const obsidianMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1b1522,
        emissive: 0x260812,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.55,
      })
    );
    const crimsonMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe62943,
        emissive: 0xb71c1c,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    );
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd15c,
        emissive: 0xb87a00,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.78,
      })
    );
    const eyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffea70 }));
    this.bodyMats.push(obsidianMat, crimsonMat);

    // Armored torso
    const torso = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.15, 1.48, 2.8, 12)), obsidianMat);
    torso.position.y = 1.9;
    torso.castShadow = true;
    this.bodyGroup.add(torso);

    // Pulsing crimson spirit crest core
    const core = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.68, 1)), crimsonMat);
    core.position.set(0, 2.15, 1.15);
    this.bodyGroup.add(core);

    // Golden shoulder pauldrons
    for (const sx of [-1.55, 1.55]) {
      const p = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.65, 12, 10)), goldMat);
      p.scale.set(1.15, 0.78, 1.0);
      p.position.set(sx, 2.95, 0);
      p.rotation.z = sx > 0 ? -0.3 : 0.3;
      this.bodyGroup.add(p);
    }

    // Sculpted fox spirit head
    const head = new THREE.Group();
    head.position.set(0, 3.85, 0.35);
    const skull = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(1.05, 16, 14)), obsidianMat);
    skull.scale.set(1.08, 0.94, 1.15);
    head.add(skull);

    const snout = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.55, 1.35, 8)), obsidianMat);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, -0.18, 1.15);
    head.add(snout);

    // Tall curved ears
    const earGeo = this.trackGeo(new THREE.ConeGeometry(0.38, 1.55, 6));
    const earInnerGeo = this.trackGeo(new THREE.ConeGeometry(0.22, 1.05, 5));
    for (const sx of [-0.68, 0.68]) {
      const ear = new THREE.Mesh(earGeo, obsidianMat);
      ear.position.set(sx, 1.15, -0.1);
      ear.rotation.z = sx > 0 ? -0.26 : 0.26;
      head.add(ear);
      const inner = new THREE.Mesh(earInnerGeo, crimsonMat);
      inner.position.set(sx * 0.98, 1.08, 0.14);
      inner.rotation.z = sx > 0 ? -0.26 : 0.26;
      head.add(inner);
    }

    // Golden crescent crown
    const crown = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.55, 0.1, 8, 20, Math.PI)), goldMat);
    crown.position.set(0, 1.15, 0.45);
    crown.rotation.z = Math.PI;
    head.add(crown);

    // Fierce glowing fox eyes
    const eyeGeo = this.trackGeo(new THREE.BoxGeometry(0.34, 0.12, 0.14));
    for (const sx of [-0.42, 0.42]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(sx, 0.14, 1.0);
      eye.rotation.z = sx > 0 ? 0.25 : -0.25;
      head.add(eye);
    }
    this.bodyGroup.add(head);

    // 7 majestic articulated spectral tails
    const tailCount = 7;
    for (let i = 0; i < tailCount; i++) {
      const spread = (i - (tailCount - 1) * 0.5) / ((tailCount - 1) * 0.5);
      const tailPivot = new THREE.Group();
      tailPivot.position.set(spread * 0.65, 1.15, -1.15);
      tailPivot.rotation.z = -spread * 0.72;
      tailPivot.rotation.x = -0.35 - Math.abs(spread) * 0.15;

      const seg1 = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.46, 2.3, 8)), obsidianMat);
      seg1.position.set(0, 1.1, -0.3);
      seg1.rotation.x = -0.25;
      tailPivot.add(seg1);

      const seg2 = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.36, 1.65, 8)), crimsonMat);
      seg2.position.set(0, 2.35, -0.8);
      seg2.rotation.x = -0.5;
      tailPivot.add(seg2);

      this.bodyGroup.add(tailPivot);
      this.tails.push(tailPivot);
    }

    // Orbiting spirit orbs (active in all phases, faster & damaging in Phase 3)
    const orbGeo = this.trackGeo(new THREE.SphereGeometry(0.52, 12, 10));
    const orbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffab40,
        emissive: 0xff1744,
        emissiveIntensity: 1.35,
        roughness: 0.18,
      })
    );
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      const a = (i / 4) * Math.PI * 2;
      orb.position.set(Math.cos(a) * 3.8, 1.15, Math.sin(a) * 3.8);
      this.orbsGroup.add(orb);
      this.orbMeshes.push(orb);
    }
    this.group.add(this.orbsGroup);

    // Dizzy halo stars (visible only during 'dizzy' window!)
    const starGeo = this.trackGeo(new THREE.OctahedronGeometry(0.28, 0));
    const starMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe57f }));
    for (let i = 0; i < 5; i++) {
      const st = new THREE.Mesh(starGeo, starMat);
      const a = (i / 5) * Math.PI * 2;
      st.position.set(Math.cos(a) * 1.45, 5.45, Math.sin(a) * 1.45);
      this.dizzyHalo.add(st);
    }
    this.dizzyHalo.visible = false;
    this.group.add(this.dizzyHalo);
  }

  public activate(): void {
    if (this.active || this.defeated) return;
    this.active = true;
    this.state = 'intro';
    this.stateTimer = 1.35;
    this.group.visible = true;
    this.pos.set(this.config.arenaCenter.x, this.config.arenaCenter.y + 12, this.config.arenaCenter.z - 2);
    this.group.position.copy(this.pos);
    this.callbacks.onSfx?.('explosion', 0.72);
    this.vfx.spawnFloatingText(
      { x: this.config.arenaCenter.x, y: this.config.arenaCenter.y + 6.5, z: this.config.arenaCenter.z },
      'LORD KITSUNEBI',
      '#ff5252'
    );
  }

  public isActive(): boolean {
    return this.active;
  }

  public isDefeated(): boolean {
    return this.defeated;
  }

  public getHudInfo(): { hp: number; maxHp: number; name: string; phase: number } {
    return {
      hp: this.hp,
      maxHp: this.maxHp,
      name: 'Lord Kitsunebi',
      phase: this.phase,
    };
  }

  private spawnShockwave(origin: THREE.Vector3): void {
    const geo = this.trackGeo(new THREE.TorusGeometry(1.0, 0.24, 10, 44));
    geo.rotateX(Math.PI * 0.5);
    const mat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: this.phase === 3 ? 0xff4081 : 0xff5722,
        transparent: true,
        opacity: 0.92,
      })
    );
    const ring = new THREE.Mesh(geo, mat);
    ring.position.set(origin.x, this.config.arenaCenter.y + 0.42, origin.z);
    this.scene.add(ring);

    this.shockwaves.push({
      mesh: ring,
      origin: new THREE.Vector3(origin.x, this.config.arenaCenter.y + 0.42, origin.z),
      radius: 1.4,
      maxRadius: this.config.arenaRadius * 1.45,
      speed: this.phase === 3 ? 13.5 : this.phase === 2 ? 11.2 : 9.4,
    });

    this.callbacks.onSfx?.('explosion', 0.85);
    this.callbacks.onShake?.(0.45);
    this.callbacks.onRumble?.(0.65, 190);
    this.vfx.emit({ type: 'shockwave', pos: { x: origin.x, y: this.config.arenaCenter.y + 0.4, z: origin.z }, color: 0xff5722, scale: 1.6 });
  }

  private pickNextAttack(playerState: PlayerState): void {
    this.attackCounter++;
    if (this.phase === 1) {
      this.startJumpSlam(playerState, 1);
    } else if (this.phase === 2) {
      if (this.attackCounter % 2 === 1) {
        this.startDashSweep(playerState);
      } else {
        this.startJumpSlam(playerState, 1);
      }
    } else {
      // Phase 3: double shockwaves + faster sweep
      if (this.attackCounter % 2 === 1) {
        this.startJumpSlam(playerState, 2);
      } else {
        this.startDashSweep(playerState);
      }
    }
  }

  private startJumpSlam(playerState: PlayerState, slams: number): void {
    this.state = 'jump_windup';
    this.stateTimer = this.phase === 3 ? 0.36 : 0.48;
    this.slamsRemaining = slams;
    this.jumpStart.copy(this.pos);
    // Clamp landing inside arena
    const dx = playerState.pos.x - this.config.arenaCenter.x;
    const dz = playerState.pos.z - this.config.arenaCenter.z;
    const d = Math.hypot(dx, dz);
    const maxR = this.config.arenaRadius - 3.0;
    const clampScale = d > maxR ? maxR / d : 1;
    this.jumpTarget.set(
      this.config.arenaCenter.x + dx * clampScale,
      this.config.arenaCenter.y,
      this.config.arenaCenter.z + dz * clampScale
    );
  }

  private startDashSweep(playerState: PlayerState): void {
    this.state = 'dash_windup';
    this.stateTimer = this.phase === 3 ? 0.48 : 0.62;
    this.dashStart.copy(this.pos);
    const dx = playerState.pos.x - this.pos.x;
    const dz = playerState.pos.z - this.pos.z;
    const len = Math.hypot(dx, dz) || 1;
    const dist = Math.min(this.config.arenaRadius * 1.35, 16);
    const tx = this.pos.x + (dx / len) * dist;
    const tz = this.pos.z + (dz / len) * dist;
    const cdx = tx - this.config.arenaCenter.x;
    const cdz = tz - this.config.arenaCenter.z;
    const cd = Math.hypot(cdx, cdz);
    const maxR = this.config.arenaRadius - 2.4;
    const s = cd > maxR ? maxR / cd : 1;
    this.dashTarget.set(
      this.config.arenaCenter.x + cdx * s,
      this.config.arenaCenter.y,
      this.config.arenaCenter.z + cdz * s
    );
    this.callbacks.onSfx?.('spin', 0.65);
  }

  private applyBossDamage(): boolean {
    if (this.invulnTimer > 0 || this.defeated) return false;
    this.hp = Math.max(0, this.hp - 1);
    this.invulnTimer = 0.7;
    this.hurtFlashTimer = 0.42;
    this.dizzyHalo.visible = false;

    this.callbacks.onSfx?.('boss_hit', 1.0 + (this.maxHp - this.hp) * 0.04);
    this.callbacks.onHitStop?.(0.065);
    this.callbacks.onShake?.(0.5);
    this.callbacks.onRumble?.(0.85, 240);
    this.vfx.emit({ type: 'hurt_stars', pos: { x: this.pos.x, y: this.pos.y + 3.2, z: this.pos.z }, color: 0xffe57f, scale: 1.4 });
    this.vfx.emit({ type: 'hit_pop', pos: { x: this.pos.x, y: this.pos.y + 2.8, z: this.pos.z }, color: 0xff5252, scale: 1.5 });

    const newPhase = this.hp <= 3 ? 3 : this.hp <= 6 ? 2 : 1;
    if (newPhase !== this.phase && this.hp > 0) {
      this.phase = newPhase;
      this.callbacks.onPhaseChange?.(this.phase);
      this.vfx.spawnFloatingText(
        { x: this.pos.x, y: this.pos.y + 5.6, z: this.pos.z },
        `¡FASE ${this.phase}!`,
        '#ff4081'
      );
      this.vfx.emit({ type: 'firework', pos: { x: this.pos.x, y: this.pos.y + 3.2, z: this.pos.z }, color: 0xff4081, scale: 1.6 });
    }

    if (this.hp <= 0) {
      this.state = 'defeated';
      this.stateTimer = 1.6;
      this.defeated = true;
      for (let i = 0; i < 4; i++) {
        this.vfx.emit({
          type: 'firework',
          pos: {
            x: this.pos.x + (Math.random() - 0.5) * 4,
            y: this.pos.y + 1.5 + Math.random() * 3.5,
            z: this.pos.z + (Math.random() - 0.5) * 4,
          },
          color: i % 2 === 0 ? 0xffd54f : 0xff4081,
          scale: 1.6,
        });
      }
      this.callbacks.onSfx?.('victory', 1.0);
      return true;
    }

    this.state = 'hurt';
    this.stateTimer = 0.55;
    return false;
  }

  public update(
    dt: number,
    playerState: PlayerState
  ): { hurtPlayer?: boolean; bouncePlayerVelY?: number; justDefeated?: boolean } {
    if (this.disposed) return {};
    this.elapsedTime += dt;

    let hurtPlayer = false;
    let bouncePlayerVelY: number | undefined;
    let justDefeated = false;

    // Update shockwaves even if inactive/defeated
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += sw.speed * dt;
      sw.mesh.scale.set(sw.radius, 1, sw.radius);
      const mat = sw.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - sw.radius / sw.maxRadius);

      // Jumpable shockwave hit check
      if (!playerState.inBarrelId && !this.defeated) {
        const dx = playerState.pos.x - sw.origin.x;
        const dz = playerState.pos.z - sw.origin.z;
        const dist = Math.hypot(dx, dz);
        if (
          Math.abs(dist - sw.radius) < 0.72 &&
          playerState.pos.y < sw.origin.y + 0.62
        ) {
          hurtPlayer = true;
        }
      }

      if (sw.radius >= sw.maxRadius) {
        this.scene.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
      }
    }

    if (!this.active) return { hurtPlayer };

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer -= dt;
      const flash = Math.sin(this.elapsedTime * 32) > 0;
      for (const m of this.bodyMats) {
        m.emissiveIntensity = flash ? 1.8 : 0.45;
      }
    } else {
      this.bodyMats[0].emissiveIntensity = 0.35;
      this.bodyMats[1].emissiveIntensity = this.phase === 3 ? 1.25 : 0.85;
    }

    // Sway the 7 spectral tails
    for (let i = 0; i < this.tails.length; i++) {
      const wave = Math.sin(this.elapsedTime * (this.phase === 3 ? 4.2 : 2.6) + i * 0.7);
      this.tails[i].rotation.x = -0.35 + wave * 0.16;
    }

    // Rotate orbiting wisp orbs (faster & active hazard in Phase 3)
    const orbSpeed = this.phase === 3 ? 2.45 : this.phase === 2 ? 1.45 : 0.85;
    this.orbsGroup.rotation.y += dt * orbSpeed;
    this.orbsGroup.visible = !this.defeated;
    for (let i = 0; i < this.orbMeshes.length; i++) {
      const orb = this.orbMeshes[i];
      const show = this.phase === 3 || i < 2;
      orb.visible = show;
      if (show && this.phase === 3 && this.state !== 'dizzy' && !this.defeated) {
        const wp = new THREE.Vector3();
        orb.getWorldPosition(wp);
        const dx = playerState.pos.x - wp.x;
        const dy = playerState.pos.y + 0.7 - wp.y;
        const dz = playerState.pos.z - wp.z;
        if (dx * dx + dy * dy + dz * dz < 1.0 * 1.0) {
          hurtPlayer = true;
        }
      }
    }

    if (this.dizzyHalo.visible) {
      this.dizzyHalo.rotation.y += dt * 4.5;
    }

    // Smoothly turn to face Kira except during dash
    if (this.state !== 'dash_sweep' && this.state !== 'dizzy' && this.state !== 'defeated') {
      const targetYaw = Math.atan2(playerState.pos.x - this.pos.x, playerState.pos.z - this.pos.z);
      this.group.rotation.y = targetYaw;
    }

    // AI State Machine
    this.stateTimer -= dt;
    switch (this.state) {
      case 'intro': {
        const t = Math.max(0, Math.min(1, 1 - this.stateTimer / 1.35));
        const ease = 1 - Math.pow(1 - t, 3);
        this.pos.y = this.config.arenaCenter.y + 12 * (1 - ease);
        if (this.stateTimer <= 0) {
          this.pos.y = this.config.arenaCenter.y;
          this.spawnShockwave(this.pos);
          this.state = 'idle';
          this.stateTimer = 0.85;
        }
        break;
      }
      case 'idle': {
        this.bodyGroup.position.y = Math.sin(this.elapsedTime * 3.8) * 0.16;
        if (this.stateTimer <= 0) {
          this.pickNextAttack(playerState);
        }
        break;
      }
      case 'jump_windup': {
        this.bodyGroup.scale.set(1.18, 0.76, 1.18);
        if (this.stateTimer <= 0) {
          this.bodyGroup.scale.set(0.86, 1.2, 0.86);
          this.state = 'jump_air';
          this.stateTimer = this.phase === 3 ? 0.72 : 0.85;
          this.callbacks.onSfx?.('jump', 0.6);
        }
        break;
      }
      case 'jump_air': {
        const dur = this.phase === 3 ? 0.72 : 0.85;
        const t = Math.max(0, Math.min(1, 1 - this.stateTimer / dur));
        this.pos.lerpVectors(this.jumpStart, this.jumpTarget, t);
        this.pos.y = this.config.arenaCenter.y + Math.sin(t * Math.PI) * 8.2;
        if (this.stateTimer <= 0) {
          this.pos.copy(this.jumpTarget);
          this.bodyGroup.scale.set(1.32, 0.68, 1.32);
          this.spawnShockwave(this.pos);
          this.slamsRemaining--;
          if (this.slamsRemaining > 0) {
            this.startJumpSlam(playerState, this.slamsRemaining);
          } else {
            this.state = 'dizzy';
            this.stateTimer = this.phase === 3 ? 2.5 : this.phase === 2 ? 2.8 : 3.2;
            this.dizzyHalo.visible = true;
          }
        }
        break;
      }
      case 'dash_windup': {
        this.bodyGroup.scale.set(1.22, 0.8, 1.22);
        this.group.rotation.y = Math.atan2(
          this.dashTarget.x - this.pos.x,
          this.dashTarget.z - this.pos.z
        );
        if (this.stateTimer <= 0) {
          this.state = 'dash_sweep';
          this.stateTimer = this.phase === 3 ? 0.42 : 0.52;
        }
        break;
      }
      case 'dash_sweep': {
        const dur = this.phase === 3 ? 0.42 : 0.52;
        const t = Math.max(0, Math.min(1, 1 - this.stateTimer / dur));
        this.pos.lerpVectors(this.dashStart, this.dashTarget, t);
        this.bodyGroup.scale.set(0.92, 0.92, 1.25);
        if (Math.random() < 0.45) {
          this.vfx.emit({ type: 'sparkle', pos: { x: this.pos.x, y: this.pos.y + 0.8, z: this.pos.z }, color: 0xff5722, scale: 0.9 });
        }
        if (this.stateTimer <= 0) {
          this.spawnShockwave(this.pos);
          this.state = 'dizzy';
          this.stateTimer = this.phase === 3 ? 2.5 : 2.9;
          this.dizzyHalo.visible = true;
        }
        break;
      }
      case 'dizzy': {
        this.bodyGroup.scale.lerp(new THREE.Vector3(1.12, 0.72, 1.12), dt * 6);
        this.bodyGroup.position.y = Math.sin(this.elapsedTime * 11) * 0.1;
        if (this.stateTimer <= 0) {
          this.dizzyHalo.visible = false;
          this.bodyGroup.scale.set(1, 1, 1);
          this.state = 'idle';
          this.stateTimer = this.phase === 3 ? 0.48 : 0.75;
        }
        break;
      }
      case 'hurt': {
        this.bodyGroup.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 8);
        if (this.stateTimer <= 0) {
          this.state = 'idle';
          this.stateTimer = this.phase === 3 ? 0.52 : 0.78;
        }
        break;
      }
      case 'defeated': {
        const shrink = Math.max(0, this.stateTimer / 1.6);
        this.group.scale.setScalar(shrink);
        this.group.rotation.y += dt * 10;
        if (this.stateTimer <= 0) {
          this.group.visible = false;
          this.active = false;
        }
        break;
      }
    }

    if (this.state !== 'dizzy' && this.state !== 'jump_windup' && this.state !== 'dash_windup' && this.state !== 'dash_sweep') {
      this.bodyGroup.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 6);
    }

    this.group.position.copy(this.pos);

    // Player collision with Lord Kitsunebi
    if (!this.defeated && !playerState.inBarrelId && this.state !== 'intro') {
      const dx = playerState.pos.x - this.pos.x;
      const dz = playerState.pos.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      const hitR = 2.05;

      if (dist < hitR && playerState.pos.y < this.pos.y + 4.4 && playerState.pos.y + 1.6 > this.pos.y) {
        if (this.state === 'dizzy') {
          const isStomp = playerState.vel.y < -0.5 || playerState.groundPounding;
          const isAttack = playerState.spinTimer > 0 || playerState.rollTimer > 0;
          if (isStomp || isAttack) {
            justDefeated = this.applyBossDamage();
            bouncePlayerVelY = 17.5;
          } else {
            // Even jumping close onto dizzy boss counts generously for great game feel
            justDefeated = this.applyBossDamage();
            bouncePlayerVelY = 16.5;
          }
        } else if (this.invulnTimer <= 0) {
          hurtPlayer = true;
        }
      }
    }

    return { hurtPlayer, bouncePlayerVelY, justDefeated };
  }

  public dispose(): void {
    this.disposed = true;
    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh);
    }
    this.shockwaves.length = 0;
    this.scene.remove(this.group);
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}

import * as THREE from 'three';
import type { EnemyDef, PlayerState, SfxName, Vec3 } from '../types';
import type { VfxSystem } from '../world/VfxSystem';

export interface EnemyCallbacks {
  onSfx?: (sfx: SfxName, pitch?: number) => void;
  onRumble?: (intensity: number, ms: number) => void;
  onHitStop?: (sec: number) => void;
  onShake?: (intensity: number) => void;
  onGems?: (count: number, pos: Vec3) => void;
}

interface EnemyRuntime {
  def: EnemyDef;
  group: THREE.Group;
  body: THREE.Object3D;
  extraSpinObj?: THREE.Object3D;
  basePos: THREE.Vector3;
  pos: THREE.Vector3;
  prevPos: THREE.Vector3;
  phase: number;
  alive: boolean;
  dyingTimer: number;
  radius: number;
  height: number;
  facingRight: boolean;
}

export class EnemySystem {
  private readonly scene: THREE.Scene;
  private readonly vfx: VfxSystem;
  private readonly callbacks: EnemyCallbacks;
  private readonly group = new THREE.Group();
  private readonly enemies: EnemyRuntime[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private elapsedTime = 0;
  private disposed = false;

  constructor(
    scene: THREE.Scene,
    enemies: EnemyDef[],
    vfx: VfxSystem,
    callbacks: EnemyCallbacks = {}
  ) {
    this.scene = scene;
    this.vfx = vfx;
    this.callbacks = callbacks;

    this.group.name = 'EnemySystemGroup';
    this.scene.add(this.group);

    for (const def of enemies) {
      this.createEnemy(def);
    }
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private createEnemy(def: EnemyDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, 0);

    let body: THREE.Object3D;
    let extraSpinObj: THREE.Object3D | undefined;
    let radius = 0.65;
    let height = 1.0;

    if (def.kind === 'slime') {
      const slimeGroup = new THREE.Group();
      const outerGeo = this.trackGeo(new THREE.SphereGeometry(0.62, 20, 16));
      outerGeo.scale(1.08, 0.86, 1.08);
      const outerMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x2cd4b8,
          emissive: 0x0a6b5e,
          emissiveIntensity: 0.42,
          roughness: 0.14,
          metalness: 0.08,
          transparent: true,
          opacity: 0.9,
        })
      );
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.position.y = 0.5;
      outer.castShadow = true;
      slimeGroup.add(outer);

      const coreGeo = this.trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
      const coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xb2ffea,
          emissive: 0x4df5d8,
          emissiveIntensity: 1.2,
          roughness: 0.18,
        })
      );
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 0.46;
      slimeGroup.add(core);

      const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.115, 10, 8));
      const eyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x162226 }));
      const glintGeo = this.trackGeo(new THREE.SphereGeometry(0.042, 6, 6));
      const glintMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
      for (const sx of [-0.22, 0.22]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(sx, 0.58, 0.55);
        const glint = new THREE.Mesh(glintGeo, glintMat);
        glint.position.set(sx + 0.04, 0.62, 0.63);
        slimeGroup.add(eye, glint);
      }

      root.add(slimeGroup);
      body = slimeGroup;
      radius = 0.68;
      height = 1.05;
    } else if (def.kind === 'spiky_beetle') {
      const beetle = new THREE.Group();
      const shellGeo = this.trackGeo(
        new THREE.SphereGeometry(0.62, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58)
      );
      const shellMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x261f33,
          roughness: 0.28,
          metalness: 0.65,
        })
      );
      const shell = new THREE.Mesh(shellGeo, shellMat);
      shell.position.y = 0.22;
      shell.castShadow = true;
      beetle.add(shell);

      const baseGeo = this.trackGeo(new THREE.CylinderGeometry(0.58, 0.62, 0.26, 16));
      const baseMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c342e, roughness: 0.6 }));
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.2;
      beetle.add(base);

      // Bloom-bright crimson warning spikes ("NO PISAR!")
      const spikeGeo = this.trackGeo(new THREE.ConeGeometry(0.14, 0.56, 8));
      const spikeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff2e44,
          emissive: 0xe61c34,
          emissiveIntensity: 1.05,
          roughness: 0.22,
          metalness: 0.3,
        })
      );
      const spikeOffsets: Array<[number, number, number, number, number]> = [
        [0, 0.98, 0, 0, 0],
        [0.36, 0.72, 0.24, 0.45, -0.55],
        [-0.36, 0.72, 0.24, 0.45, 0.55],
        [0.36, 0.72, -0.24, -0.45, -0.55],
        [-0.36, 0.72, -0.24, -0.45, 0.55],
      ];
      for (const [x, y, z, rx, rz] of spikeOffsets) {
        const sp = new THREE.Mesh(spikeGeo, spikeMat);
        sp.position.set(x, y, z);
        sp.rotation.set(rx, 0, rz);
        beetle.add(sp);
      }

      const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.095, 8, 8));
      const eyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffd54f }));
      for (const sx of [-0.22, 0.22]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(sx, 0.32, 0.56);
        beetle.add(eye);
      }

      const legGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.22, 0.14));
      const legMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1622, roughness: 0.7 }));
      for (const [lx, lz] of [
        [-0.45, 0.32],
        [0.45, 0.32],
        [-0.45, -0.32],
        [0.45, -0.32],
      ]) {
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.set(lx, 0.11, lz);
        beetle.add(leg);
      }

      root.add(beetle);
      body = beetle;
      radius = 0.72;
      height = 1.15;
    } else if (def.kind === 'wisp') {
      const wisp = new THREE.Group();
      const coreGeo = this.trackGeo(new THREE.OctahedronGeometry(0.46, 1));
      const coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xb19cff,
          emissive: 0x7c4dff,
          emissiveIntensity: 1.35,
          roughness: 0.18,
          transparent: true,
          opacity: 0.94,
        })
      );
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.1;
      wisp.add(core);

      const ringGeo = this.trackGeo(new THREE.TorusGeometry(0.7, 0.06, 8, 24));
      const ringMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x53f3ff,
          emissive: 0x26e5ff,
          emissiveIntensity: 1.3,
          roughness: 0.22,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 1.1;
      ring.rotation.x = Math.PI * 0.35;
      wisp.add(ring);

      const earGeo = this.trackGeo(new THREE.ConeGeometry(0.14, 0.38, 4));
      const earMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff6bff,
          emissive: 0xd94dff,
          emissiveIntensity: 1.15,
        })
      );
      for (const sx of [-0.24, 0.24]) {
        const ear = new THREE.Mesh(earGeo, earMat);
        ear.position.set(sx, 1.56, 0);
        ear.rotation.z = sx > 0 ? -0.25 : 0.25;
        wisp.add(ear);
      }

      const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.08, 8, 8));
      const eyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
      for (const sx of [-0.15, 0.15]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(sx, 1.14, 0.42);
        wisp.add(eye);
      }

      root.add(wisp);
      body = wisp;
      extraSpinObj = ring;
      radius = 0.72;
      height = 1.75;
    } else {
      // magma_spinner
      const spinner = new THREE.Group();
      const hubGeo = this.trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.56, 14));
      const hubMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x261a1c,
          emissive: 0xd84315,
          emissiveIntensity: 0.7,
          roughness: 0.32,
          metalness: 0.68,
        })
      );
      const hub = new THREE.Mesh(hubGeo, hubMat);
      hub.position.y = 0.68;
      hub.castShadow = true;
      spinner.add(hub);

      const gearGroup = new THREE.Group();
      gearGroup.position.y = 0.68;
      const bladeGeo = this.trackGeo(new THREE.BoxGeometry(1.62, 0.24, 0.28));
      const bladeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff6d00,
          emissive: 0xff3d00,
          emissiveIntensity: 1.25,
          roughness: 0.22,
          metalness: 0.35,
        })
      );
      const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
      const blade2 = new THREE.Mesh(bladeGeo, bladeMat);
      blade2.rotation.y = Math.PI * 0.5;
      gearGroup.add(blade1, blade2);

      const coreGeo = this.trackGeo(new THREE.SphereGeometry(0.32, 12, 10));
      const coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff176,
          emissive: 0xffab00,
          emissiveIntensity: 1.6,
        })
      );
      const topCore = new THREE.Mesh(coreGeo, coreMat);
      topCore.position.y = 0.28;
      gearGroup.add(topCore);

      spinner.add(gearGroup);
      root.add(spinner);
      body = spinner;
      extraSpinObj = gearGroup;
      radius = 0.85;
      height = 1.2;
    }

    this.group.add(root);
    this.enemies.push({
      def,
      group: root,
      body,
      extraSpinObj,
      basePos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      pos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      prevPos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      phase: Math.random() * Math.PI * 2,
      alive: true,
      dyingTimer: 0,
      radius,
      height,
      facingRight: true,
    });
  }

  private killEnemy(e: EnemyRuntime, byStomp: boolean): void {
    if (!e.alive) return;
    e.alive = false;
    e.dyingTimer = 0.28;

    this.callbacks.onSfx?.(byStomp ? 'stomp' : 'crate_break', 1.15);
    this.callbacks.onRumble?.(0.32, 95);
    this.callbacks.onHitStop?.(0.032);
    this.callbacks.onShake?.(0.18);
    this.callbacks.onGems?.(2, { x: e.pos.x, y: e.pos.y + 0.85, z: 0 });

    const fxColor =
      e.def.kind === 'slime'
        ? 0x35d0ba
        : e.def.kind === 'spiky_beetle'
          ? 0xff5252
          : e.def.kind === 'wisp'
            ? 0xa29bfe
            : 0xff6d00;
    this.vfx.emit({ type: 'hit_pop', pos: { x: e.pos.x, y: e.pos.y + 0.7, z: 0 }, color: fxColor, scale: 1.15 });
    this.vfx.emit({ type: 'sparkle', pos: { x: e.pos.x, y: e.pos.y + 0.7, z: 0 }, color: 0xffe066, scale: 0.95 });
  }

  public damageInRadius(pos: Vec3, radius: number): number {
    let killed = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = e.pos.x - pos.x;
      const dy = e.pos.y + e.height * 0.45 - (pos.y + 0.65);
      const hitR = radius + e.radius;
      if (dx * dx + dy * dy <= hitR * hitR) {
        this.killEnemy(e, false);
        killed++;
      }
    }
    return killed;
  }

  public update(
    dt: number,
    playerState: PlayerState
  ): { bouncePlayerVelY?: number; hurtPlayer?: boolean; killedCount: number } {
    if (this.disposed) return { killedCount: 0 };
    this.elapsedTime += dt;

    let bouncePlayerVelY: number | undefined;
    let hurtPlayer = false;
    let killedCount = 0;

    const attackingBySpinOrRoll = playerState.spinTimer > 0 || playerState.rollTimer > 0;

    for (const e of this.enemies) {
      if (!e.alive) {
        if (e.dyingTimer > 0) {
          e.dyingTimer -= dt;
          const t = Math.max(0, e.dyingTimer / 0.28);
          e.group.scale.set(1 + (1 - t) * 0.6, t * 0.8, 1 + (1 - t) * 0.6);
          e.group.rotation.y += dt * 16;
          if (e.dyingTimer <= 0) e.group.visible = false;
        }
        continue;
      }

      e.prevPos.copy(e.pos);
      const speed = e.def.speed ?? (e.def.kind === 'magma_spinner' ? 2.2 : 1.55);
      e.phase += dt * speed;

      if (e.def.patrolOffset) {
        const s = Math.sin(e.phase);
        // Patrol strictly in 2.5D XY plane (z = 0)
        e.pos.set(
          e.basePos.x + e.def.patrolOffset.x * s,
          e.basePos.y + e.def.patrolOffset.y * s,
          0
        );
      }

      // Stylized per-enemy animations
      if (e.def.kind === 'slime') {
        const bounce = Math.abs(Math.sin(this.elapsedTime * 4.2 + e.phase));
        e.group.position.set(e.pos.x, e.pos.y + bounce * 0.36, 0);
        const sq = 1 + (bounce < 0.25 ? (0.25 - bounce) * 1.1 : -bounce * 0.14);
        e.body.scale.set(sq, 2 - sq, sq);
      } else if (e.def.kind === 'wisp') {
        const bob = Math.sin(this.elapsedTime * 3.1 + e.phase) * 0.3;
        e.group.position.set(e.pos.x, e.pos.y + bob, 0);
        if (e.extraSpinObj) {
          e.extraSpinObj.rotation.z += dt * 2.4;
          e.extraSpinObj.rotation.y += dt * 1.2;
        }
      } else if (e.def.kind === 'magma_spinner') {
        e.group.position.copy(e.pos);
        if (e.extraSpinObj) {
          e.extraSpinObj.rotation.y += dt * 5.2;
        }
      } else {
        e.group.position.copy(e.pos);
      }

      // Face left/right slightly angled toward camera (+Z) so eyes read crisply in 2.5D!
      const vx = e.pos.x - e.prevPos.x;
      if (Math.abs(vx) > 0.0005) {
        e.facingRight = vx > 0;
      }
      const targetYaw = e.facingRight ? Math.PI * 0.28 : -Math.PI * 0.28;
      e.group.rotation.y += (targetYaw - e.group.rotation.y) * Math.min(1, dt * 10);

      if (playerState.inBarrelId) continue;

      // Strict 2.5D XY collision check
      const dx = Math.abs(playerState.pos.x - e.pos.x);
      const hitR = e.radius + 0.44;
      if (dx > hitR) continue;

      const playerBottom = playerState.pos.y;
      const enemyBottom = e.group.position.y;
      const enemyTop = enemyBottom + e.height;

      if (playerBottom > enemyTop + 0.32 || playerBottom + 1.65 < enemyBottom) {
        continue;
      }

      if (attackingBySpinOrRoll) {
        this.killEnemy(e, false);
        killedCount++;
        continue;
      }

      const isStomp =
        (playerState.vel.y < -1.0 || playerState.groundPounding) &&
        playerBottom >= enemyBottom + e.height * 0.38;

      if (isStomp) {
        if (e.def.kind === 'spiky_beetle' || e.def.kind === 'magma_spinner') {
          if (playerState.groundPounding) {
            this.killEnemy(e, false);
            bouncePlayerVelY = 15.2;
            killedCount++;
          } else {
            hurtPlayer = true;
          }
        } else {
          this.killEnemy(e, true);
          bouncePlayerVelY = 15.8;
          killedCount++;
        }
      } else {
        hurtPlayer = true;
      }
    }

    return { bouncePlayerVelY, hurtPlayer, killedCount };
  }

  public dispose(): void {
    this.disposed = true;
    this.scene.remove(this.group);
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.enemies.length = 0;
  }
}

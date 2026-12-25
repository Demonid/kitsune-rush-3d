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
  eyesGroup?: THREE.Group;
  legs?: THREE.Object3D[];
  orbitSparks?: THREE.Group;
  coreMat?: THREE.MeshStandardMaterial;
  basePos: THREE.Vector3;
  pos: THREE.Vector3;
  prevPos: THREE.Vector3;
  phase: number;
  alive: boolean;
  dyingTimer: number;
  spinOutVelX: number;
  spinOutVelY: number;
  spinOutDir: number;
  trailTimer: number;
  blinkTimer: number;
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
    let eyesGroup: THREE.Group | undefined;
    let legs: THREE.Object3D[] | undefined;
    let orbitSparks: THREE.Group | undefined;
    let coreMat: THREE.MeshStandardMaterial | undefined;
    let radius = 0.65;
    let height = 1.0;

    if (def.kind === 'slime') {
      const slimeGroup = new THREE.Group();
      const outerGeo = this.trackGeo(new THREE.SphereGeometry(0.62, 22, 18));
      outerGeo.scale(1.08, 0.86, 1.08);
      const outerMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x2de0c4,
          emissive: 0x0a7b6c,
          emissiveIntensity: 0.45,
          roughness: 0.08,
          metalness: 0.14,
          transparent: true,
          opacity: 0.9,
        })
      );
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.position.y = 0.5;
      outer.castShadow = true;
      slimeGroup.add(outer);

      // Glossy specular bubble highlight on top-front dome
      const shineGeo = this.trackGeo(new THREE.SphereGeometry(0.14, 10, 8));
      shineGeo.scale(1.2, 0.7, 0.5);
      const shineMat = this.trackMat(
        new THREE.MeshBasicMaterial({ color: 0xe6fff9, transparent: true, opacity: 0.65 })
      );
      const shine = new THREE.Mesh(shineGeo, shineMat);
      shine.position.set(-0.2, 0.86, 0.42);
      slimeGroup.add(shine);

      const coreGeo = this.trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
      coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xb2ffea,
          emissive: 0x4df5d8,
          emissiveIntensity: 1.3,
          roughness: 0.16,
        })
      );
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 0.46;
      slimeGroup.add(core);

      eyesGroup = new THREE.Group();
      const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.118, 10, 8));
      const eyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x162226 }));
      const glintGeo = this.trackGeo(new THREE.SphereGeometry(0.045, 6, 6));
      const glintMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const cheekGeo = this.trackGeo(new THREE.SphereGeometry(0.075, 8, 6));
      const cheekMat = this.trackMat(
        new THREE.MeshBasicMaterial({ color: 0xff85a1, transparent: true, opacity: 0.7 })
      );
      for (const sx of [-0.22, 0.22]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(sx, 0.58, 0.56);
        const glint = new THREE.Mesh(glintGeo, glintMat);
        glint.position.set(sx + 0.04, 0.62, 0.65);
        const cheek = new THREE.Mesh(cheekGeo, cheekMat);
        cheek.scale.set(1.2, 0.65, 0.45);
        cheek.position.set(sx * 1.48, 0.44, 0.53);
        eyesGroup.add(eye, glint, cheek);
      }
      slimeGroup.add(eyesGroup);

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
          color: 0x262138,
          roughness: 0.22,
          metalness: 0.78,
        })
      );
      const shell = new THREE.Mesh(shellGeo, shellMat);
      shell.position.y = 0.22;
      shell.castShadow = true;
      beetle.add(shell);

      // Metallic rim trim around shell edge
      const rimGeo = this.trackGeo(new THREE.TorusGeometry(0.6, 0.048, 8, 22));
      rimGeo.rotateX(Math.PI * 0.5);
      const rimMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.85, roughness: 0.22 })
      );
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.y = 0.28;
      beetle.add(rim);

      const baseGeo = this.trackGeo(new THREE.CylinderGeometry(0.58, 0.62, 0.26, 16));
      const baseMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c342e, roughness: 0.6 }));
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.2;
      beetle.add(base);

      // Bloom-bright crimson metallic warning spikes ("NO PISAR!")
      const spikeGeo = this.trackGeo(new THREE.ConeGeometry(0.145, 0.6, 8));
      coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff2e44,
          emissive: 0xe61c34,
          emissiveIntensity: 1.15,
          roughness: 0.2,
          metalness: 0.55,
        })
      );
      const spikeOffsets: Array<[number, number, number, number, number]> = [
        [0, 1.0, 0, 0, 0],
        [0.36, 0.72, 0.24, 0.45, -0.55],
        [-0.36, 0.72, 0.24, 0.45, 0.55],
        [0.36, 0.72, -0.24, -0.45, -0.55],
        [-0.36, 0.72, -0.24, -0.45, 0.55],
      ];
      for (const [x, y, z, rx, rz] of spikeOffsets) {
        const sp = new THREE.Mesh(spikeGeo, coreMat);
        sp.position.set(x, y, z);
        sp.rotation.set(rx, 0, rz);
        beetle.add(sp);
      }

      const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.095, 8, 8));
      const eyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffd54f }));
      const browGeo = this.trackGeo(new THREE.BoxGeometry(0.22, 0.055, 0.08));
      const browMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x160f1a }));
      for (const sx of [-0.22, 0.22]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(sx, 0.32, 0.56);
        const brow = new THREE.Mesh(browGeo, browMat);
        brow.position.set(sx, 0.42, 0.58);
        brow.rotation.z = sx > 0 ? 0.28 : -0.28;
        beetle.add(eye, brow);
      }

      // 6 scuttling articulated legs in tripod gait
      legs = [];
      const legGeo = this.trackGeo(new THREE.BoxGeometry(0.12, 0.26, 0.14));
      const legMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1622, roughness: 0.55, metalness: 0.5 }));
      const legCoords: Array<[number, number]> = [
        [-0.5, 0.36],
        [0.5, 0.36],
        [-0.54, 0.0],
        [0.54, 0.0],
        [-0.48, -0.36],
        [0.48, -0.36],
      ];
      for (const [lx, lz] of legCoords) {
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.set(lx, 0.12, lz);
        beetle.add(leg);
        legs.push(leg);
      }

      root.add(beetle);
      body = beetle;
      radius = 0.72;
      height = 1.15;
    } else if (def.kind === 'wisp') {
      // Eerie floating lantern wisp with inner flame core & halo ring
      const wisp = new THREE.Group();
      const cageMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x261d40,
          metalness: 0.7,
          roughness: 0.3,
        })
      );
      const capTop = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.46, 0.36, 6)), cageMat);
      capTop.position.y = 1.54;
      const capBot = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.32, 0.18, 0.22, 6)), cageMat);
      capBot.position.y = 0.68;
      wisp.add(capTop, capBot);

      const coreGeo = this.trackGeo(new THREE.OctahedronGeometry(0.42, 1));
      coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xbdaaff,
          emissive: 0x7c4dff,
          emissiveIntensity: 1.45,
          roughness: 0.16,
          transparent: true,
          opacity: 0.94,
        })
      );
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.1;
      wisp.add(core);

      const ringGeo = this.trackGeo(new THREE.TorusGeometry(0.72, 0.06, 8, 24));
      const ringMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x53f3ff,
          emissive: 0x26e5ff,
          emissiveIntensity: 1.4,
          roughness: 0.2,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 1.1;
      ring.rotation.x = Math.PI * 0.35;
      wisp.add(ring);

      const earGeo = this.trackGeo(new THREE.ConeGeometry(0.13, 0.36, 4));
      const earMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff6bff,
          emissive: 0xd94dff,
          emissiveIntensity: 1.2,
        })
      );
      for (const sx of [-0.26, 0.26]) {
        const ear = new THREE.Mesh(earGeo, earMat);
        ear.position.set(sx, 1.72, 0);
        ear.rotation.z = sx > 0 ? -0.25 : 0.25;
        wisp.add(ear);
      }

      const eyeGeo = this.trackGeo(new THREE.SphereGeometry(0.085, 8, 8));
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
      // blazing magma_spinner with orbiting sparks
      const spinner = new THREE.Group();
      const hubGeo = this.trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.56, 14));
      const hubMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x261a1c,
          emissive: 0xd84315,
          emissiveIntensity: 0.75,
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
      const bladeGeo = this.trackGeo(new THREE.BoxGeometry(1.72, 0.24, 0.28));
      const bladeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff6d00,
          emissive: 0xff3d00,
          emissiveIntensity: 1.35,
          roughness: 0.2,
          metalness: 0.38,
        })
      );
      const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
      const blade2 = new THREE.Mesh(bladeGeo, bladeMat);
      blade2.rotation.y = Math.PI * 0.5;
      gearGroup.add(blade1, blade2);

      const coreGeo = this.trackGeo(new THREE.SphereGeometry(0.34, 12, 10));
      coreMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff176,
          emissive: 0xffab00,
          emissiveIntensity: 1.7,
        })
      );
      const topCore = new THREE.Mesh(coreGeo, coreMat);
      topCore.position.y = 0.28;
      gearGroup.add(topCore);

      // Orbiting fiery sparks around the spinner
      orbitSparks = new THREE.Group();
      orbitSparks.position.y = 0.68;
      const sparkGeo = this.trackGeo(new THREE.OctahedronGeometry(0.14, 0));
      const sparkMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe566 }));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const sp = new THREE.Mesh(sparkGeo, sparkMat);
        sp.position.set(Math.cos(a) * 1.15, (i % 2 === 0 ? 0.14 : -0.14), Math.sin(a) * 1.15);
        orbitSparks.add(sp);
      }
      spinner.add(gearGroup, orbitSparks);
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
      eyesGroup,
      legs,
      orbitSparks,
      coreMat,
      basePos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      pos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      prevPos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      phase: Math.random() * Math.PI * 2,
      alive: true,
      dyingTimer: 0,
      spinOutVelX: 0,
      spinOutVelY: 0,
      spinOutDir: 1,
      trailTimer: Math.random() * 0.25,
      blinkTimer: 1.8 + Math.random() * 2.5,
      radius,
      height,
      facingRight: true,
    });
  }

  private killEnemy(e: EnemyRuntime, byStomp: boolean): void {
    if (!e.alive) return;
    e.alive = false;
    e.dyingTimer = byStomp ? 0.42 : 0.54;
    e.spinOutDir = e.facingRight ? -1 : 1;
    e.spinOutVelX = byStomp ? e.spinOutDir * 2.2 : e.spinOutDir * 6.5;
    e.spinOutVelY = byStomp ? 5.2 : 11.5;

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
    this.vfx.emit({ type: 'hit_pop', pos: { x: e.pos.x, y: e.pos.y + 0.7, z: 0 }, color: fxColor, scale: 1.2 });
    this.vfx.emit({ type: 'sparkle', pos: { x: e.pos.x, y: e.pos.y + 0.7, z: 0 }, color: 0xffe066, scale: 1.05 });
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
          // Comical spin-out defeat pop!
          e.spinOutVelY -= 26 * dt;
          e.group.position.x += e.spinOutVelX * dt;
          e.group.position.y += e.spinOutVelY * dt;
          e.group.rotation.y += dt * 22 * e.spinOutDir;
          e.group.rotation.z += dt * 15 * e.spinOutDir;
          const t = Math.max(0, e.dyingTimer / 0.54);
          const popScale = t > 0.72 ? 1 + (1 - t) * 1.1 : Math.max(0.02, t / 0.72);
          e.group.scale.set(popScale * 1.12, popScale * 0.86, popScale * 1.12);
          if (e.dyingTimer <= 0) {
            e.group.visible = false;
            this.vfx.emit({
              type: 'sparkle',
              pos: { x: e.group.position.x, y: e.group.position.y + 0.4, z: 0 },
              color: 0xffffff,
              scale: 0.85,
            });
          }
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

      // Stylized per-enemy animations with lively 2.5D personality
      if (e.def.kind === 'slime') {
        const hopCycle = Math.sin(this.elapsedTime * 4.2 + e.phase);
        const bounce = Math.abs(hopCycle);
        e.group.position.set(e.pos.x, e.pos.y + bounce * 0.42, 0);
        const squash = bounce < 0.22 ? 1 + (0.22 - bounce) * 1.35 : Math.max(0.84, 1 - (bounce - 0.22) * 0.22);
        e.body.scale.set(squash, 2 - squash, squash);
        if (e.coreMat) e.coreMat.emissiveIntensity = 1.15 + bounce * 0.45;
        if (e.eyesGroup) {
          e.blinkTimer -= dt;
          if (e.blinkTimer <= 0) {
            e.blinkTimer = 2.4 + Math.random() * 2.2;
          }
          const isBlinking = e.blinkTimer < 0.12;
          e.eyesGroup.scale.y = isBlinking ? 0.15 : 1;
        }
      } else if (e.def.kind === 'spiky_beetle') {
        const waddle = Math.sin(this.elapsedTime * 11.5 + e.phase);
        e.group.position.set(e.pos.x, e.pos.y + Math.abs(waddle) * 0.04, 0);
        e.body.rotation.z = waddle * 0.07;
        if (e.legs) {
          for (let i = 0; i < e.legs.length; i++) {
            const alt = i % 2 === 0 ? 1 : -1;
            e.legs[i].rotation.z = waddle * 0.42 * alt;
            e.legs[i].position.y = 0.12 + Math.max(0, waddle * alt) * 0.07;
          }
        }
        if (e.coreMat) {
          e.coreMat.emissiveIntensity = 0.95 + Math.sin(this.elapsedTime * 6 + e.phase) * 0.35;
        }
      } else if (e.def.kind === 'wisp') {
        // Eerie lantern drift + subtle swoop telegraph cycle
        const swoopCycle = (this.elapsedTime * 0.85 + e.phase) % (Math.PI * 2);
        const telegraph = swoopCycle > Math.PI * 1.15 && swoopCycle < Math.PI * 1.45;
        const swooping = swoopCycle >= Math.PI * 1.45 && swoopCycle < Math.PI * 1.92;
        const swoopOffset = telegraph
          ? 0.32
          : swooping
            ? -Math.sin(((swoopCycle - Math.PI * 1.45) / (Math.PI * 0.47)) * Math.PI) * 0.85
            : Math.sin(this.elapsedTime * 3.1 + e.phase) * 0.28;
        e.group.position.set(e.pos.x, e.pos.y + swoopOffset, 0);
        if (e.coreMat) {
          e.coreMat.emissiveIntensity = telegraph ? 2.6 : swooping ? 2.0 : 1.35 + Math.sin(this.elapsedTime * 7) * 0.2;
          e.coreMat.color.setHex(telegraph ? 0xffe5ff : 0xbdaaff);
        }
        if (e.extraSpinObj) {
          e.extraSpinObj.rotation.z += dt * (telegraph ? 7.5 : 2.4);
          e.extraSpinObj.rotation.y += dt * (telegraph ? 4.2 : 1.2);
        }
        e.trailTimer -= dt;
        if (e.trailTimer <= 0) {
          e.trailTimer = telegraph ? 0.08 : 0.22;
          this.vfx.emit({
            type: 'sparkle',
            pos: { x: e.group.position.x, y: e.group.position.y + 1.1, z: -0.1 },
            color: telegraph ? 0xff70ff : 0x53f3ff,
            scale: telegraph ? 0.62 : 0.38,
          });
        }
      } else if (e.def.kind === 'magma_spinner') {
        e.group.position.copy(e.pos);
        if (e.extraSpinObj) {
          e.extraSpinObj.rotation.y += dt * 6.5;
        }
        if (e.orbitSparks) {
          e.orbitSparks.rotation.y -= dt * 8.2;
          e.orbitSparks.rotation.x = Math.sin(this.elapsedTime * 4 + e.phase) * 0.18;
        }
        e.trailTimer -= dt;
        if (e.trailTimer <= 0) {
          e.trailTimer = 0.26;
          this.vfx.emit({
            type: 'sparkle',
            pos: {
              x: e.pos.x + (Math.random() - 0.5) * 1.1,
              y: e.pos.y + 0.72 + (Math.random() - 0.5) * 0.4,
              z: 0,
            },
            color: 0xffab40,
            scale: 0.45,
          });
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

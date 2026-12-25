import * as THREE from 'three';
import type {
  CrateDef,
  CrateKind,
  PlatformDef,
  PlayerState,
  SfxName,
  Vec3,
} from '../types';
import type { VfxSystem } from '../world/VfxSystem';
import { getWorldTextures, type WorldTextureSet } from '../world/WorldTextures';

export interface CrateCallbacks {
  onGems?: (count: number, pos: Vec3) => void;
  onCrateBroken?: (kind: CrateKind, pos: Vec3) => void;
  onSfx?: (sfx: SfxName, pitch?: number) => void;
  onRumble?: (intensity: number, ms: number) => void;
  onBouncePlayer?: (velY: number) => void;
  onHurtPlayer?: (pos: Vec3) => void;
  onCheckpoint?: (pos: Vec3, id: string) => void;
  onHitStop?: (sec: number) => void;
  onShake?: (intensity: number) => void;
  onDamageEnemies?: (pos: Vec3, radius: number) => void;
}

export const CRATE_SIZE = 1.2;

interface CrateRuntime {
  def: CrateDef;
  mesh: THREE.Group;
  boxMesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  basePos: THREE.Vector3;
  broken: boolean;
  isSolid: boolean;
  // Bounce state
  bouncesLeft: number;
  squash: number;
  // TNT state
  tntArmed: boolean;
  tntTimer: number;
  tntLastBeep: number;
  // Nitro hop state
  nitroPhase: number;
  nitroBubbleTimer: number;
  // Detonator state
  detonatorPressed: boolean;
  // Checkpoint lantern state
  lanternGroup: THREE.Group | null;
  // Chain detonation delay queue
  queuedExplodeTimer: number;
  // Cached collider object
  collider: PlatformDef;
}

function isCountedInTotal(kind: CrateKind): boolean {
  // Iron bounce crates are indestructible traversal springs; all other crates can be broken/triggered.
  return kind !== 'iron_bounce';
}

export class CrateSystem {
  private readonly scene: THREE.Scene;
  private readonly vfx: VfxSystem;
  private readonly callbacks: CrateCallbacks;
  private readonly textures: WorldTextureSet | null;
  private readonly crates = new Map<string, CrateRuntime>();
  private readonly crateList: CrateRuntime[] = [];
  private readonly group = new THREE.Group();
  private readonly sharedBoxGeo = new THREE.BoxGeometry(CRATE_SIZE, CRATE_SIZE, CRATE_SIZE);
  private readonly extraGeometries: THREE.BufferGeometry[] = [];
  private readonly extraMaterials: THREE.Material[] = [];
  private elapsedTime = 0;
  private totalCount = 0;
  private brokenCount = 0;
  private disposed = false;

  constructor(
    scene: THREE.Scene,
    crates: CrateDef[],
    vfx: VfxSystem,
    callbacks: CrateCallbacks = {}
  ) {
    this.scene = scene;
    this.vfx = vfx;
    this.callbacks = callbacks;

    let tex: WorldTextureSet | null = null;
    try {
      tex = getWorldTextures();
    } catch {
      tex = null;
    }
    this.textures = tex;

    this.group.name = 'CrateSystemGroup';
    this.scene.add(this.group);

    for (const def of crates) {
      this.createCrate(def);
    }
  }

  private getTextureForKind(kind: CrateKind): THREE.Texture | null {
    if (!this.textures) return null;
    switch (kind) {
      case 'wood':
        return this.textures.crateWood;
      case 'bounce':
        return this.textures.crateBounce;
      case 'tnt':
        return this.textures.crateTnt;
      case 'nitro':
        return this.textures.crateNitro;
      case 'iron':
        return this.textures.crateIron;
      case 'iron_bounce':
        return this.textures.crateIronBounce;
      case 'checkpoint':
        return this.textures.crateCheckpoint;
      case 'detonator':
        return this.textures.crateDetonator;
    }
  }

  private getFallbackColor(kind: CrateKind): number {
    switch (kind) {
      case 'wood':
        return 0xc8803c;
      case 'bounce':
        return 0xd4a448;
      case 'tnt':
        return 0xd62828;
      case 'nitro':
        return 0x2bb848;
      case 'iron':
        return 0x6f7c8a;
      case 'iron_bounce':
        return 0x4ca6b8;
      case 'checkpoint':
        return 0xf2ead8;
      case 'detonator':
        return 0x388e3c;
    }
  }

  private createCrate(def: CrateDef): void {
    const tex = this.getTextureForKind(def.kind);
    const isMetal = def.kind === 'iron' || def.kind === 'iron_bounce' || def.kind === 'detonator';
    const mat = new THREE.MeshStandardMaterial({
      map: tex ?? undefined,
      color: tex ? 0xffffff : this.getFallbackColor(def.kind),
      roughness: isMetal ? 0.38 : 0.72,
      metalness: isMetal ? 0.55 : 0.08,
      emissive: new THREE.Color(
        def.kind === 'nitro' ? 0x164a18 : def.kind === 'checkpoint' ? 0x3b2a10 : 0x000000
      ),
      emissiveIntensity: def.kind === 'nitro' ? 0.45 : def.kind === 'checkpoint' ? 0.25 : 0,
    });
    this.extraMaterials.push(mat);

    const meshGroup = new THREE.Group();
    meshGroup.position.set(def.pos.x, def.pos.y, def.pos.z);

    const boxMesh = new THREE.Mesh(this.sharedBoxGeo, mat);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    meshGroup.add(boxMesh);

    // Subtle glowing top spring pad for iron_bounce
    if (def.kind === 'iron_bounce') {
      const capGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.14, 16);
      const capMat = new THREE.MeshStandardMaterial({
        color: 0x53f3ff,
        emissive: 0x26c6da,
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.3,
      });
      this.extraGeometries.push(capGeo);
      this.extraMaterials.push(capMat);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = CRATE_SIZE * 0.5 + 0.04;
      meshGroup.add(cap);
    }

    // Floating red plunger cap for detonator `!` crate
    if (def.kind === 'detonator') {
      const btnGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.18, 12);
      const btnMat = new THREE.MeshStandardMaterial({
        color: 0xffeb3b,
        emissive: 0xff9800,
        emissiveIntensity: 0.65,
        roughness: 0.3,
      });
      this.extraGeometries.push(btnGeo);
      this.extraMaterials.push(btnMat);
      const btn = new THREE.Mesh(btnGeo, btnMat);
      btn.name = 'plunger';
      btn.position.y = CRATE_SIZE * 0.5 + 0.09;
      meshGroup.add(btn);
    }

    this.group.add(meshGroup);

    const collider: PlatformDef = {
      id: def.id,
      pos: { x: def.pos.x, y: def.pos.y, z: def.pos.z },
      size: { x: CRATE_SIZE, y: CRATE_SIZE, z: CRATE_SIZE },
      kind: 'solid',
    };

    const runtime: CrateRuntime = {
      def,
      mesh: meshGroup,
      boxMesh,
      material: mat,
      basePos: new THREE.Vector3(def.pos.x, def.pos.y, def.pos.z),
      broken: false,
      isSolid: true,
      bouncesLeft: def.kind === 'bounce' ? 5 : 0,
      squash: 0,
      tntArmed: false,
      tntTimer: 3.0,
      tntLastBeep: 4,
      nitroPhase: Math.random() * Math.PI * 2,
      nitroBubbleTimer: Math.random() * 0.5,
      detonatorPressed: false,
      lanternGroup: null,
      queuedExplodeTimer: -1,
      collider,
    };

    this.crates.set(def.id, runtime);
    this.crateList.push(runtime);
    if (isCountedInTotal(def.kind)) {
      this.totalCount++;
    }
  }

  public getSolidColliders(): PlatformDef[] {
    const out: PlatformDef[] = [];
    for (const c of this.crateList) {
      if (c.isSolid && !c.broken) {
        out.push(c.collider);
      } else if (c.def.kind === 'detonator' && c.detonatorPressed) {
        out.push(c.collider);
      }
    }
    return out;
  }

  public getCounts(): { broken: number; total: number } {
    return { broken: this.brokenCount, total: this.totalCount };
  }

  public onPlayerStep(crateId: string): void {
    const c = this.crates.get(crateId);
    if (!c || c.broken) return;

    if (c.def.kind === 'tnt' && !c.tntArmed) {
      this.armTnt(c);
    } else if (c.def.kind === 'nitro') {
      this.explodeCrate(c, true);
    } else if (c.def.kind === 'checkpoint') {
      this.breakCheckpoint(c);
    } else if (c.def.kind === 'iron_bounce') {
      c.squash = 1.0;
      this.callbacks.onBouncePlayer?.(22.0);
      this.callbacks.onSfx?.('crate_bounce', 1.35);
      this.callbacks.onRumble?.(0.35, 90);
      this.vfx.emit({ type: 'shockwave', pos: { ...c.def.pos }, color: 0x53f3ff, scale: 0.7 });
    } else if (c.def.kind === 'bounce') {
      this.handleBounceCrateHit(c);
    }
  }

  public onPlayerStomp(crateId: string): boolean {
    const c = this.crates.get(crateId);
    if (!c || c.broken) return false;

    switch (c.def.kind) {
      case 'wood':
        this.breakCrate(c, 0xc8803c);
        this.callbacks.onBouncePlayer?.(13.8);
        return true;
      case 'bounce':
        this.handleBounceCrateHit(c);
        return true;
      case 'tnt':
        if (!c.tntArmed) {
          this.armTnt(c);
        }
        this.callbacks.onBouncePlayer?.(13.5);
        return true;
      case 'nitro':
        this.explodeCrate(c, true);
        return true;
      case 'iron':
        c.squash = 0.65;
        this.callbacks.onSfx?.('crate_bounce', 0.65);
        this.callbacks.onBouncePlayer?.(11.5);
        this.vfx.emit({ type: 'hit_pop', pos: { x: c.def.pos.x, y: c.def.pos.y + 0.7, z: c.def.pos.z }, color: 0xcbd5e0, scale: 0.6 });
        return false;
      case 'iron_bounce':
        c.squash = 1.0;
        this.callbacks.onBouncePlayer?.(22.0);
        this.callbacks.onSfx?.('crate_bounce', 1.4);
        this.callbacks.onRumble?.(0.35, 90);
        this.vfx.emit({ type: 'shockwave', pos: { ...c.def.pos }, color: 0x53f3ff, scale: 0.75 });
        return false;
      case 'checkpoint':
        this.breakCheckpoint(c);
        this.callbacks.onBouncePlayer?.(12.5);
        return true;
      case 'detonator':
        this.activateDetonatorCrate(c);
        this.callbacks.onBouncePlayer?.(13.0);
        return true;
    }
  }

  public onPlayerSpinOrRoll(pos: Vec3, radius: number): number {
    let hitCount = 0;
    const hitDist = radius + CRATE_SIZE * 0.56;
    const hitDistSq = hitDist * hitDist;

    for (const c of this.crateList) {
      if (c.broken) continue;
      const dx = c.def.pos.x - pos.x;
      const dy = c.def.pos.y - (pos.y + 0.65);
      const dz = c.def.pos.z - pos.z;
      if (Math.abs(dy) > 1.65) continue;
      if (dx * dx + dz * dz > hitDistSq) continue;

      switch (c.def.kind) {
        case 'wood':
        case 'bounce':
          this.breakCrate(c, c.def.kind === 'bounce' ? 0x22a6a0 : 0xc8803c);
          hitCount++;
          break;
        case 'tnt':
        case 'nitro':
          this.explodeCrate(c, true);
          hitCount++;
          break;
        case 'checkpoint':
          this.breakCheckpoint(c);
          hitCount++;
          break;
        case 'detonator':
          if (!c.detonatorPressed) {
            this.activateDetonatorCrate(c);
            hitCount++;
          }
          break;
        case 'iron':
        case 'iron_bounce':
          c.squash = 0.55;
          this.callbacks.onSfx?.('crate_bounce', 0.6);
          this.vfx.emit({ type: 'hit_pop', pos: { ...c.def.pos }, color: 0xe2e8f0, scale: 0.55 });
          break;
      }
    }
    return hitCount;
  }

  public onPlayerGroundPound(pos: Vec3, radius: number): number {
    let hitCount = 0;
    const hitDist = radius + CRATE_SIZE * 0.62;
    const hitDistSq = hitDist * hitDist;

    for (const c of this.crateList) {
      if (c.broken) continue;
      const dx = c.def.pos.x - pos.x;
      const dy = c.def.pos.y - pos.y;
      const dz = c.def.pos.z - pos.z;
      if (Math.abs(dy) > 2.1) continue;
      if (dx * dx + dz * dz > hitDistSq) continue;

      switch (c.def.kind) {
        case 'wood':
        case 'bounce':
          this.breakCrate(c, c.def.kind === 'bounce' ? 0x22a6a0 : 0xc8803c);
          hitCount++;
          break;
        case 'iron':
          this.breakCrate(c, 0x9aa6b2, 3);
          this.callbacks.onHitStop?.(0.055);
          this.callbacks.onShake?.(0.42);
          this.callbacks.onRumble?.(0.65, 160);
          this.vfx.emit({ type: 'shockwave', pos: { ...c.def.pos }, color: 0xffe082, scale: 1.0 });
          hitCount++;
          break;
        case 'tnt':
        case 'nitro':
          this.explodeCrate(c, true);
          hitCount++;
          break;
        case 'checkpoint':
          this.breakCheckpoint(c);
          hitCount++;
          break;
        case 'detonator':
          if (!c.detonatorPressed) {
            this.activateDetonatorCrate(c);
            hitCount++;
          }
          break;
        case 'iron_bounce':
          c.squash = 1.0;
          this.callbacks.onBouncePlayer?.(23.5);
          this.callbacks.onSfx?.('crate_bounce', 1.5);
          break;
      }
    }
    return hitCount;
  }

  public triggerDetonator(): number {
    const nitros = this.crateList.filter(
      (c) => !c.broken && c.def.kind === 'nitro' && c.queuedExplodeTimer < 0
    );
    nitros.forEach((n, idx) => {
      n.queuedExplodeTimer = 0.08 + idx * 0.14;
    });
    if (nitros.length > 0) {
      this.callbacks.onSfx?.('explosion', 1.2);
      this.callbacks.onShake?.(0.45);
      this.callbacks.onRumble?.(0.75, 220);
      this.vfx.spawnFloatingText(
        { x: nitros[0].def.pos.x, y: nitros[0].def.pos.y + 1.4, z: nitros[0].def.pos.z },
        '¡BOOM!',
        '#b9ff4a'
      );
    }
    return nitros.length;
  }

  private handleBounceCrateHit(c: CrateRuntime): void {
    const used = 5 - c.bouncesLeft;
    const pitch = 0.92 + used * 0.14;
    c.squash = 0.9;
    c.bouncesLeft--;
    this.callbacks.onBouncePlayer?.(14.8 + used * 0.45);
    this.callbacks.onSfx?.('crate_bounce', pitch);
    this.callbacks.onRumble?.(0.22, 65);
    this.callbacks.onGems?.(1, { x: c.def.pos.x, y: c.def.pos.y + 0.85, z: c.def.pos.z });
    this.vfx.emit({
      type: 'sparkle',
      pos: { x: c.def.pos.x, y: c.def.pos.y + 0.7, z: c.def.pos.z },
      color: 0xffe066,
      scale: 0.75,
    });
    if (c.bouncesLeft <= 0) {
      this.breakCrate(c, 0x22a6a0, Math.max(1, (c.def.rewardGems ?? 2) - 1));
    }
  }

  private armTnt(c: CrateRuntime): void {
    c.tntArmed = true;
    c.tntTimer = 3.0;
    c.tntLastBeep = 4;
    c.squash = 0.65;
    this.callbacks.onSfx?.('tnt_tick', 0.95);
    this.vfx.spawnFloatingText(
      { x: c.def.pos.x, y: c.def.pos.y + 1.2, z: c.def.pos.z },
      '3',
      '#ff5252'
    );
  }

  private activateDetonatorCrate(c: CrateRuntime): void {
    if (c.detonatorPressed) return;
    c.detonatorPressed = true;
    c.squash = 0.8;
    const plunger = c.mesh.getObjectByName('plunger');
    if (plunger) {
      plunger.position.y = CRATE_SIZE * 0.5 - 0.04;
    }
    if (isCountedInTotal(c.def.kind)) {
      this.brokenCount++;
    }
    this.callbacks.onSfx?.('crate_break', 1.15);
    this.callbacks.onCrateBroken?.(c.def.kind, { ...c.def.pos });
    this.vfx.emit({
      type: 'sparkle',
      pos: { x: c.def.pos.x, y: c.def.pos.y + 0.9, z: c.def.pos.z },
      color: 0xd4ff47,
      scale: 1.2,
    });
    this.triggerDetonator();
  }

  private breakCheckpoint(c: CrateRuntime): void {
    if (c.broken) return;
    c.broken = true;
    c.isSolid = false;
    c.boxMesh.visible = false;
    if (isCountedInTotal(c.def.kind)) {
      this.brokenCount++;
    }

    // Transform into a floating glowing fox lantern!
    const lantern = new THREE.Group();
    const postGeo = new THREE.CylinderGeometry(0.08, 0.11, 1.5, 8);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
    const bodyGeo = new THREE.SphereGeometry(0.36, 12, 10);
    bodyGeo.scale(1, 1.28, 1);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d1,
      emissive: 0xffa726,
      emissiveIntensity: 1.35,
      roughness: 0.35,
    });
    const capGeo = new THREE.ConeGeometry(0.46, 0.28, 8);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x8d2b24, roughness: 0.65 });
    const haloGeo = new THREE.RingGeometry(0.48, 0.62, 20);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffd54f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    });

    this.extraGeometries.push(postGeo, bodyGeo, capGeo, haloGeo);
    this.extraMaterials.push(postMat, bodyMat, capMat, haloMat);

    const post = new THREE.Mesh(postGeo, postMat);
    post.position.y = 0.15;
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.05;
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 1.56;
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 1.05;

    lantern.add(post, body, cap, halo);
    c.mesh.add(lantern);
    c.lanternGroup = lantern;

    this.callbacks.onCheckpoint?.(
      { x: c.def.pos.x, y: c.def.pos.y + 0.5, z: c.def.pos.z },
      c.def.id
    );
    this.callbacks.onCrateBroken?.(c.def.kind, { ...c.def.pos });
    this.callbacks.onSfx?.('checkpoint', 1.0);
    this.vfx.emit({ type: 'sparkle', pos: { x: c.def.pos.x, y: c.def.pos.y + 0.8, z: c.def.pos.z }, color: 0xffd54f, scale: 1.4 });
    this.vfx.emit({ type: 'splinter', pos: { ...c.def.pos }, color: 0xf2ead8, scale: 0.9 });
    this.vfx.spawnFloatingText(
      { x: c.def.pos.x, y: c.def.pos.y + 2.0, z: c.def.pos.z },
      '¡CHECKPOINT!',
      '#ffe278'
    );
  }

  private breakCrate(c: CrateRuntime, color: number, bonusGems?: number): void {
    if (c.broken) return;
    c.broken = true;
    c.isSolid = false;
    c.mesh.visible = false;
    if (isCountedInTotal(c.def.kind)) {
      this.brokenCount++;
    }

    const gems = bonusGems ?? c.def.rewardGems ?? 1;
    if (gems > 0) {
      this.callbacks.onGems?.(gems, { x: c.def.pos.x, y: c.def.pos.y + 0.35, z: c.def.pos.z });
    }
    this.callbacks.onCrateBroken?.(c.def.kind, { ...c.def.pos });
    this.callbacks.onSfx?.('crate_break', 0.95 + Math.random() * 0.16);
    this.callbacks.onRumble?.(0.28, 80);
    this.callbacks.onHitStop?.(0.025);
    this.callbacks.onShake?.(0.14);

    this.vfx.emit({ type: 'splinter', pos: { ...c.def.pos }, color, scale: 1.0 });
    this.vfx.emit({ type: 'hit_pop', pos: { ...c.def.pos }, color: 0xffe8a3, scale: 0.85 });
  }

  private explodeCrate(c: CrateRuntime, hurtsPlayerClose: boolean): void {
    if (c.broken) return;
    c.broken = true;
    c.isSolid = false;
    c.mesh.visible = false;
    if (isCountedInTotal(c.def.kind)) {
      this.brokenCount++;
    }

    const isNitro = c.def.kind === 'nitro';
    const pos: Vec3 = { ...c.def.pos };
    this.callbacks.onCrateBroken?.(c.def.kind, pos);
    this.callbacks.onSfx?.('explosion', isNitro ? 1.1 : 0.95);
    this.callbacks.onRumble?.(0.7, 220);
    this.callbacks.onHitStop?.(0.045);
    this.callbacks.onShake?.(0.45);
    this.callbacks.onDamageEnemies?.(pos, 3.8);

    this.vfx.emit({
      type: isNitro ? 'firework' : 'explosion',
      pos,
      color: isNitro ? 0x76ff03 : 0xff5722,
      scale: 1.35,
    });
    this.vfx.emit({
      type: 'shockwave',
      pos,
      color: isNitro ? 0xb9ff4a : 0xffab40,
      scale: 1.25,
    });

    // Chain-react nearby crates
    const chainR = 3.4;
    for (const other of this.crateList) {
      if (other.broken || other === c) continue;
      const dx = other.def.pos.x - pos.x;
      const dy = other.def.pos.y - pos.y;
      const dz = other.def.pos.z - pos.z;
      if (dx * dx + dy * dy + dz * dz <= chainR * chainR) {
        if (other.def.kind === 'tnt' || other.def.kind === 'nitro') {
          if (other.queuedExplodeTimer < 0) {
            other.queuedExplodeTimer = 0.14;
          }
        } else if (other.def.kind === 'wood' || other.def.kind === 'bounce' || other.def.kind === 'iron') {
          this.breakCrate(other, 0xff8a65);
        } else if (other.def.kind === 'checkpoint') {
          this.breakCheckpoint(other);
        } else if (other.def.kind === 'detonator' && !other.detonatorPressed) {
          this.activateDetonatorCrate(other);
        }
      }
    }

    if (hurtsPlayerClose && this.lastPlayerPos) {
      const dx = this.lastPlayerPos.x - pos.x;
      const dy = this.lastPlayerPos.y + 0.7 - pos.y;
      const dz = this.lastPlayerPos.z - pos.z;
      if (dx * dx + dy * dy + dz * dz <= 2.65 * 2.65) {
        this.callbacks.onHurtPlayer?.(pos);
      }
    }
  }

  private lastPlayerPos: Vec3 | null = null;

  public update(dt: number, playerState: PlayerState): void {
    if (this.disposed) return;
    this.elapsedTime += dt;
    this.lastPlayerPos = playerState.pos;

    for (const c of this.crateList) {
      // Queued chain detonation
      if (!c.broken && c.queuedExplodeTimer >= 0) {
        c.queuedExplodeTimer -= dt;
        if (c.queuedExplodeTimer <= 0) {
          c.queuedExplodeTimer = -1;
          this.explodeCrate(c, c.def.kind !== 'nitro');
          continue;
        }
      }

      // Checkpoint lantern idle animation
      if (c.lanternGroup) {
        c.lanternGroup.position.y = Math.sin(this.elapsedTime * 2.6 + c.basePos.x) * 0.12;
        c.lanternGroup.rotation.y += dt * 0.85;
        continue;
      }

      if (c.broken) continue;

      // Squash-and-stretch spring recovery
      if (c.squash > 0.001) {
        c.squash = Math.max(0, c.squash - dt * 4.5);
        const s = Math.sin(c.squash * Math.PI * 1.6) * c.squash * 0.34;
        c.mesh.scale.set(1 + s, Math.max(0.55, 1 - s * 1.15), 1 + s);
      } else {
        c.mesh.scale.set(1, 1, 1);
      }

      // TNT countdown behavior
      if (c.def.kind === 'tnt' && c.tntArmed) {
        c.tntTimer -= dt;
        const ceilSec = Math.ceil(c.tntTimer);
        if (ceilSec < c.tntLastBeep && ceilSec > 0) {
          c.tntLastBeep = ceilSec;
          this.callbacks.onSfx?.('tnt_tick', 1.0 + (3 - ceilSec) * 0.22);
          this.vfx.spawnFloatingText(
            { x: c.def.pos.x, y: c.def.pos.y + 1.25, z: c.def.pos.z },
            String(ceilSec),
            ceilSec === 1 ? '#ffeb3b' : '#ff5252'
          );
        }
        const flashRate = c.tntTimer < 1.0 ? 22 : 10;
        const flash = Math.sin(this.elapsedTime * flashRate) > 0;
        c.material.emissive.setHex(flash ? 0xff2200 : 0x330000);
        c.material.emissiveIntensity = flash ? 1.15 : 0.25;
        const swell = 1 + (3 - Math.max(0, c.tntTimer)) * 0.055 + (flash ? 0.04 : 0);
        c.mesh.scale.set(swell, swell, swell);
        c.mesh.position.x = c.basePos.x + (Math.random() - 0.5) * 0.06;
        c.mesh.position.z = c.basePos.z + (Math.random() - 0.5) * 0.06;

        if (c.tntTimer <= 0) {
          this.explodeCrate(c, true);
          continue;
        }
      }

      // Nitro hopping & bubbling green glow + touch hazard
      if (c.def.kind === 'nitro') {
        c.nitroPhase += dt * 4.4;
        const hopRaw = Math.sin(c.nitroPhase);
        const hop = hopRaw > 0.35 ? (hopRaw - 0.35) * 0.42 : 0;
        c.mesh.position.y = c.basePos.y + hop;
        c.material.emissiveIntensity = 0.45 + Math.max(0, hopRaw) * 0.45;
        c.collider.pos.y = c.basePos.y + hop;

        c.nitroBubbleTimer -= dt;
        if (c.nitroBubbleTimer <= 0) {
          c.nitroBubbleTimer = 0.65 + Math.random() * 0.55;
          this.vfx.emit({
            type: 'sparkle',
            pos: {
              x: c.def.pos.x + (Math.random() - 0.5) * 0.7,
              y: c.mesh.position.y + 0.65,
              z: c.def.pos.z + (Math.random() - 0.5) * 0.7,
            },
            color: 0xb9ff4a,
            scale: 0.42,
          });
        }

        // Touch check (skip if player is inside a blast barrel)
        if (!playerState.inBarrelId) {
          const dx = playerState.pos.x - c.def.pos.x;
          const dy = playerState.pos.y + 0.7 - c.mesh.position.y;
          const dz = playerState.pos.z - c.def.pos.z;
          if (Math.abs(dx) < 0.92 && Math.abs(dz) < 0.92 && Math.abs(dy) < 1.05) {
            this.explodeCrate(c, true);
            continue;
          }
        }
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.scene.remove(this.group);
    this.sharedBoxGeo.dispose();
    for (const g of this.extraGeometries) g.dispose();
    for (const m of this.extraMaterials) m.dispose();
    this.extraGeometries.length = 0;
    this.extraMaterials.length = 0;
    this.crates.clear();
    this.crateList.length = 0;
  }
}

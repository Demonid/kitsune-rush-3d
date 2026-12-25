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

interface DebrisShard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  maxAge: number;
  gravity: number;
}

interface NitroBubble {
  mesh: THREE.Mesh;
  velY: number;
  driftX: number;
  age: number;
  maxAge: number;
  baseScale: number;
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
  bouncesLeft: number;
  squash: number;
  tntArmed: boolean;
  tntTimer: number;
  tntLastBeep: number;
  nitroPhase: number;
  nitroBubbleTimer: number;
  detonatorPressed: boolean;
  lanternGroup: THREE.Group | null;
  queuedExplodeTimer: number;
  collider: PlatformDef;
}

function isCountedInTotal(kind: CrateKind): boolean {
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
  private readonly sharedBoxGeo = new THREE.BoxGeometry(
    CRATE_SIZE - 0.032,
    CRATE_SIZE - 0.032,
    CRATE_SIZE - 0.032
  );
  private readonly extraGeometries: THREE.BufferGeometry[] = [];
  private readonly extraMaterials: THREE.Material[] = [];
  private readonly plankGeo = new THREE.BoxGeometry(0.62, 0.14, 0.22);
  private readonly plateGeo = new THREE.BoxGeometry(0.46, 0.42, 0.08);
  private readonly bubbleGeo = new THREE.SphereGeometry(0.11, 8, 6);
  private readonly bubbleMat = new THREE.MeshBasicMaterial({
    color: 0xd8ff4a,
    transparent: true,
    opacity: 0.9,
  });
  private readonly debrisMats = new Map<number, THREE.MeshStandardMaterial>();
  private readonly debris: DebrisShard[] = [];
  private readonly bubbles: NitroBubble[] = [];
  private elapsedTime = 0;
  private totalCount = 0;
  private brokenCount = 0;
  private disposed = false;
  private lastPlayerPos: Vec3 | null = null;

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
    const emissiveColor =
      def.kind === 'nitro'
        ? 0x28b836
        : def.kind === 'checkpoint'
          ? 0xd49b26
          : def.kind === 'tnt'
            ? 0x661108
            : def.kind === 'detonator'
              ? 0x2e7d32
              : 0x000000;
    const matParams: THREE.MeshStandardMaterialParameters = {
      color: tex ? 0xffffff : this.getFallbackColor(def.kind),
      roughness: isMetal ? 0.34 : 0.68,
      metalness: isMetal ? 0.6 : 0.08,
      emissive: new THREE.Color(emissiveColor),
      emissiveIntensity:
        def.kind === 'nitro'
          ? 0.52
          : def.kind === 'checkpoint'
            ? 0.25
            : def.kind === 'tnt'
              ? 0.18
              : def.kind === 'detonator'
                ? 0.22
                : 0,
    };
    if (tex) matParams.map = tex;
    if (!isMetal && this.textures?.woodBump) {
      matParams.bumpMap = this.textures.woodBump;
      matParams.bumpScale = 0.04;
    }
    const mat = new THREE.MeshStandardMaterial(matParams);
    this.extraMaterials.push(mat);

    const meshGroup = new THREE.Group();
    meshGroup.position.set(def.pos.x, def.pos.y, 0);

    const boxMesh = new THREE.Mesh(this.sharedBoxGeo, mat);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    meshGroup.add(boxMesh);

    if (def.kind === 'iron_bounce') {
      const capGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.14, 16);
      const capMat = new THREE.MeshStandardMaterial({
        color: 0x53f3ff,
        emissive: 0x26e5ff,
        emissiveIntensity: 1.15,
        roughness: 0.22,
        metalness: 0.3,
      });
      this.extraGeometries.push(capGeo);
      this.extraMaterials.push(capMat);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = CRATE_SIZE * 0.5 + 0.04;
      meshGroup.add(cap);
    }

    if (def.kind === 'detonator') {
      const btnGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.2, 12);
      const btnMat = new THREE.MeshStandardMaterial({
        color: 0xffeb3b,
        emissive: 0xffaa00,
        emissiveIntensity: 1.1,
        roughness: 0.26,
      });
      this.extraGeometries.push(btnGeo);
      this.extraMaterials.push(btnMat);
      const btn = new THREE.Mesh(btnGeo, btnMat);
      btn.name = 'plunger';
      btn.position.y = CRATE_SIZE * 0.5 + 0.1;
      meshGroup.add(btn);
    }

    this.group.add(meshGroup);

    const collider: PlatformDef = {
      id: def.id,
      pos: { x: def.pos.x, y: def.pos.y, z: 0 },
      size: { x: CRATE_SIZE, y: CRATE_SIZE, z: 3.0 },
      kind: 'solid',
    };

    const runtime: CrateRuntime = {
      def: { ...def, pos: { x: def.pos.x, y: def.pos.y, z: 0 } },
      mesh: meshGroup,
      boxMesh,
      material: mat,
      basePos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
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
      this.callbacks.onBouncePlayer?.(22.6);
      this.callbacks.onSfx?.('crate_bounce', 1.35);
      this.callbacks.onRumble?.(0.35, 90);
      this.vfx.emit({ type: 'shockwave', pos: { ...c.def.pos }, color: 0x53f3ff, scale: 0.72 });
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
        this.callbacks.onBouncePlayer?.(14.6);
        return true;
      case 'bounce':
        this.handleBounceCrateHit(c);
        return true;
      case 'tnt':
        if (!c.tntArmed) this.armTnt(c);
        this.callbacks.onBouncePlayer?.(14.2);
        return true;
      case 'nitro':
        this.explodeCrate(c, true);
        return true;
      case 'iron':
        c.squash = 0.65;
        this.callbacks.onSfx?.('crate_bounce', 0.65);
        this.callbacks.onBouncePlayer?.(12.2);
        this.vfx.emit({
          type: 'hit_pop',
          pos: { x: c.def.pos.x, y: c.def.pos.y + 0.7, z: 0 },
          color: 0xcbd5e0,
          scale: 0.62,
        });
        return false;
      case 'iron_bounce':
        c.squash = 1.0;
        this.callbacks.onBouncePlayer?.(23.2);
        this.callbacks.onSfx?.('crate_bounce', 1.4);
        this.callbacks.onRumble?.(0.35, 90);
        this.vfx.emit({ type: 'shockwave', pos: { ...c.def.pos }, color: 0x53f3ff, scale: 0.78 });
        return false;
      case 'checkpoint':
        this.breakCheckpoint(c);
        this.callbacks.onBouncePlayer?.(13.2);
        return true;
      case 'detonator':
        this.activateDetonatorCrate(c);
        this.callbacks.onBouncePlayer?.(13.6);
        return true;
    }
  }

  public onPlayerSpinOrRoll(pos: Vec3, radius: number): number {
    let hitCount = 0;
    const hitDist = radius + CRATE_SIZE * 0.58;

    for (const c of this.crateList) {
      if (c.broken) continue;
      // Strict 2.5D XY collision
      const dx = c.def.pos.x - pos.x;
      const dy = c.collider.pos.y - (pos.y + 0.75);
      if (Math.abs(dx) > hitDist || Math.abs(dy) > 1.45) continue;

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
    const hitDist = radius + CRATE_SIZE * 0.65;

    for (const c of this.crateList) {
      if (c.broken) continue;
      const dx = c.def.pos.x - pos.x;
      const dy = c.collider.pos.y - pos.y;
      if (Math.abs(dx) > hitDist || Math.abs(dy) > 2.2) continue;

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
          this.vfx.emit({ type: 'shockwave', pos: { ...c.def.pos }, color: 0xffe082, scale: 1.05 });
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
          this.callbacks.onBouncePlayer?.(24.2);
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
        { x: nitros[0].def.pos.x, y: nitros[0].def.pos.y + 1.4, z: 0 },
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
    this.callbacks.onBouncePlayer?.(15.6 + used * 0.48);
    this.callbacks.onSfx?.('crate_bounce', pitch);
    this.callbacks.onRumble?.(0.22, 65);
    this.callbacks.onGems?.(1, { x: c.def.pos.x, y: c.def.pos.y + 0.85, z: 0 });
    this.vfx.emit({
      type: 'sparkle',
      pos: { x: c.def.pos.x, y: c.def.pos.y + 0.7, z: 0 },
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
    c.tntLastBeep = 3;
    c.squash = 0.85;
    this.callbacks.onSfx?.('tnt_tick', 0.95);
    this.vfx.spawnFloatingText(
      { x: c.def.pos.x, y: c.def.pos.y + 1.48, z: 0 },
      '3',
      '#ff5252'
    );
    this.vfx.emit({
      type: 'shockwave',
      pos: { x: c.def.pos.x, y: c.def.pos.y, z: 0 },
      color: 0xff5252,
      scale: 0.55,
    });
  }

  private activateDetonatorCrate(c: CrateRuntime): void {
    if (c.detonatorPressed) return;
    c.detonatorPressed = true;
    c.squash = 0.8;
    const plunger = c.mesh.getObjectByName('plunger');
    if (plunger) plunger.position.y = CRATE_SIZE * 0.5 - 0.04;
    if (isCountedInTotal(c.def.kind)) this.brokenCount++;
    this.callbacks.onSfx?.('crate_break', 1.15);
    this.callbacks.onCrateBroken?.(c.def.kind, { ...c.def.pos });
    this.vfx.emit({
      type: 'sparkle',
      pos: { x: c.def.pos.x, y: c.def.pos.y + 0.9, z: 0 },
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
    if (isCountedInTotal(c.def.kind)) this.brokenCount++;

    const lantern = new THREE.Group();
    const postGeo = new THREE.CylinderGeometry(0.08, 0.11, 1.5, 8);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
    const bodyGeo = new THREE.SphereGeometry(0.36, 12, 10);
    bodyGeo.scale(1, 1.28, 1);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d1,
      emissive: 0xffa726,
      emissiveIntensity: 1.65,
      roughness: 0.3,
    });
    const capGeo = new THREE.ConeGeometry(0.46, 0.28, 8);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x9e2422, roughness: 0.55 });
    const haloGeo = new THREE.RingGeometry(0.48, 0.62, 20);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffd54f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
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

    this.callbacks.onCheckpoint?.({ x: c.def.pos.x, y: c.def.pos.y + 0.5, z: 0 }, c.def.id);
    this.callbacks.onCrateBroken?.(c.def.kind, { ...c.def.pos });
    this.callbacks.onSfx?.('checkpoint', 1.0);
    this.vfx.emit({ type: 'sparkle', pos: { x: c.def.pos.x, y: c.def.pos.y + 0.8, z: 0 }, color: 0xffd54f, scale: 1.4 });
    this.vfx.emit({ type: 'splinter', pos: { ...c.def.pos }, color: 0xf2ead8, scale: 0.9 });
    this.vfx.spawnFloatingText({ x: c.def.pos.x, y: c.def.pos.y + 2.0, z: 0 }, '¡CHECKPOINT!', '#ffe278');
  }

  private breakCrate(c: CrateRuntime, color: number, bonusGems?: number): void {
    if (c.broken) return;
    c.broken = true;
    c.isSolid = false;
    c.mesh.visible = false;
    if (isCountedInTotal(c.def.kind)) this.brokenCount++;

    const gems = bonusGems ?? c.def.rewardGems ?? 1;
    if (gems > 0) this.callbacks.onGems?.(gems, { x: c.def.pos.x, y: c.def.pos.y + 0.35, z: 0 });
    this.callbacks.onCrateBroken?.(c.def.kind, { ...c.def.pos });
    this.callbacks.onSfx?.('crate_break', 0.95 + Math.random() * 0.16);
    this.callbacks.onRumble?.(0.28, 80);
    this.callbacks.onHitStop?.(0.025);
    this.callbacks.onShake?.(0.14);

    this.vfx.emit({ type: 'splinter', pos: { ...c.def.pos }, color, scale: 1.15 });
    this.vfx.emit({ type: 'hit_pop', pos: { ...c.def.pos }, color: 0xffe8a3, scale: 0.95 });
    this.spawnShatterDebris(
      c.def.pos,
      color,
      c.def.kind === 'iron' || c.def.kind === 'iron_bounce' || c.def.kind === 'detonator'
    );
  }

  private getDebrisMat(color: number, isMetal: boolean): THREE.MeshStandardMaterial {
    const key = color + (isMetal ? 0x1000000 : 0);
    let mat = this.debrisMats.get(key);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color,
        roughness: isMetal ? 0.32 : 0.72,
        metalness: isMetal ? 0.75 : 0.08,
      });
      this.debrisMats.set(key, mat);
    }
    return mat;
  }

  private spawnShatterDebris(pos: Vec3, color: number, isMetal: boolean): void {
    const mat = this.getDebrisMat(color, isMetal);
    const geo = isMetal ? this.plateGeo : this.plankGeo;
    const count = isMetal ? 7 : 8;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.65,
        pos.y + (Math.random() - 0.5) * 0.65,
        (Math.random() - 0.5) * 0.65
      );
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.group.add(mesh);
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = 3.2 + Math.random() * 4.8;
      this.debris.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 4.2 + Math.random() * 5.2, (Math.random() - 0.5) * 4.2),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 16
        ),
        age: 0,
        maxAge: 0.65 + Math.random() * 0.35,
        gravity: isMetal ? -28 : -22,
      });
    }
  }

  private spawnNitroBubble(x: number, y: number): void {
    const mesh = new THREE.Mesh(this.bubbleGeo, this.bubbleMat);
    mesh.position.set(x + (Math.random() - 0.5) * 0.85, y + 0.58, (Math.random() - 0.5) * 0.5);
    const baseScale = 0.55 + Math.random() * 0.75;
    mesh.scale.setScalar(baseScale);
    this.group.add(mesh);
    this.bubbles.push({
      mesh,
      velY: 1.6 + Math.random() * 1.4,
      driftX: (Math.random() - 0.5) * 0.65,
      age: 0,
      maxAge: 0.58 + Math.random() * 0.35,
      baseScale,
    });
  }

  private explodeCrate(c: CrateRuntime, hurtsPlayerClose: boolean): void {
    if (c.broken) return;
    c.broken = true;
    c.isSolid = false;
    c.mesh.visible = false;
    if (isCountedInTotal(c.def.kind)) this.brokenCount++;

    const isNitro = c.def.kind === 'nitro';
    const pos: Vec3 = { x: c.def.pos.x, y: c.collider.pos.y, z: 0 };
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
    this.spawnShatterDebris(pos, isNitro ? 0x76ff03 : 0xff5252, false);

    // Chain-react nearby crates in XY
    const chainR = 3.6;
    for (const other of this.crateList) {
      if (other.broken || other === c) continue;
      const dx = other.def.pos.x - pos.x;
      const dy = other.collider.pos.y - pos.y;
      if (dx * dx + dy * dy <= chainR * chainR) {
        if (other.def.kind === 'tnt' || other.def.kind === 'nitro') {
          if (other.queuedExplodeTimer < 0) other.queuedExplodeTimer = 0.14;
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
      const dy = this.lastPlayerPos.y + 0.75 - pos.y;
      if (dx * dx + dy * dy <= 2.65 * 2.65) {
        this.callbacks.onHurtPlayer?.(pos);
      }
    }
  }

  public update(dt: number, playerState: PlayerState): void {
    if (this.disposed) return;
    this.elapsedTime += dt;
    this.lastPlayerPos = playerState.pos;

    for (const c of this.crateList) {
      if (!c.broken && c.queuedExplodeTimer >= 0) {
        c.queuedExplodeTimer -= dt;
        if (c.queuedExplodeTimer <= 0) {
          c.queuedExplodeTimer = -1;
          this.explodeCrate(c, c.def.kind !== 'nitro');
          continue;
        }
      }

      if (c.lanternGroup) {
        c.lanternGroup.position.y = Math.sin(this.elapsedTime * 2.6 + c.basePos.x) * 0.12;
        c.lanternGroup.rotation.y += dt * 0.85;
        continue;
      }

      if (c.broken) continue;

      if (c.squash > 0.001) {
        c.squash = Math.max(0, c.squash - dt * 4.5);
        const s = Math.sin(c.squash * Math.PI * 1.6) * c.squash * 0.34;
        c.mesh.scale.set(1 + s, Math.max(0.55, 1 - s * 1.15), 1 + s);
      } else {
        c.mesh.scale.set(1, 1, 1);
      }

      if (c.def.kind === 'tnt' && c.tntArmed) {
        c.tntTimer -= dt;
        const ceilSec = Math.ceil(c.tntTimer);
        if (ceilSec < c.tntLastBeep && ceilSec > 0) {
          c.tntLastBeep = ceilSec;
          this.callbacks.onSfx?.('tnt_tick', 1.0 + (3 - ceilSec) * 0.24);
          this.vfx.spawnFloatingText(
            { x: c.def.pos.x, y: c.def.pos.y + 1.48, z: 0 },
            String(ceilSec),
            ceilSec === 1 ? '#ffeb3b' : '#ff9800'
          );
          this.vfx.emit({
            type: 'shockwave',
            pos: { x: c.def.pos.x, y: c.def.pos.y, z: 0 },
            color: ceilSec === 1 ? 0xffeb3b : 0xff5252,
            scale: 0.58 + (3 - ceilSec) * 0.16,
          });
        }
        const urgency = (3 - Math.max(0, c.tntTimer)) / 3;
        const flashRate = c.tntTimer < 1.0 ? 26 : c.tntTimer < 2.0 ? 15 : 9;
        const flash = Math.sin(this.elapsedTime * flashRate) > 0;
        c.material.emissive.setHex(flash ? (c.tntTimer < 1.0 ? 0xff5500 : 0xff1e00) : 0x520000);
        c.material.emissiveIntensity = flash ? 1.85 + urgency * 0.65 : 0.28;
        const pulse = Math.abs(Math.sin(this.elapsedTime * (flashRate * 0.5)));
        const swell = 1 + urgency * 0.14 + pulse * (0.06 + urgency * 0.07);
        c.mesh.scale.set(swell, swell * (flash ? 0.94 : 1.04), swell);
        const jitter = 0.04 + urgency * 0.09;
        c.mesh.position.x = c.basePos.x + (Math.random() - 0.5) * jitter;

        if (c.tntTimer <= 0) {
          this.explodeCrate(c, true);
          continue;
        }
      }

      if (c.def.kind === 'nitro') {
        c.nitroPhase += dt * 4.4;
        const hopRaw = Math.sin(c.nitroPhase);
        const hop = hopRaw > 0.35 ? (hopRaw - 0.35) * 0.48 : 0;
        c.mesh.position.y = c.basePos.y + hop;
        c.material.emissiveIntensity = 0.62 + Math.max(0, hopRaw) * 0.95;
        c.collider.pos.y = c.basePos.y + hop;

        c.nitroBubbleTimer -= dt;
        if (c.nitroBubbleTimer <= 0) {
          c.nitroBubbleTimer = 0.32 + Math.random() * 0.32;
          this.spawnNitroBubble(c.def.pos.x, c.mesh.position.y);
          if (Math.random() < 0.55) {
            this.vfx.emit({
              type: 'sparkle',
              pos: {
                x: c.def.pos.x + (Math.random() - 0.5) * 0.72,
                y: c.mesh.position.y + 0.68,
                z: 0,
              },
              color: 0xd4ff3f,
              scale: 0.48,
            });
          }
        }

        // Strict 2.5D XY touch hazard
        if (!playerState.inBarrelId) {
          const dx = playerState.pos.x - c.def.pos.x;
          const dy = playerState.pos.y + 0.75 - c.mesh.position.y;
          if (Math.abs(dx) < 0.92 && Math.abs(dy) < 1.08) {
            this.explodeCrate(c, true);
            continue;
          }
        }
      }
    }

    // Update tumbling 3D plank/plate debris shards
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.age += dt;
      if (d.age >= d.maxAge) {
        this.group.remove(d.mesh);
        this.debris.splice(i, 1);
        continue;
      }
      d.vel.y += d.gravity * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += d.rotVel.x * dt;
      d.mesh.rotation.y += d.rotVel.y * dt;
      d.mesh.rotation.z += d.rotVel.z * dt;
      const t = d.age / d.maxAge;
      const sc = t > 0.65 ? Math.max(0.01, (1 - t) / 0.35) : 1;
      d.mesh.scale.setScalar(sc);
    }

    // Update glowing rising Nitro bubbles
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.age += dt;
      if (b.age >= b.maxAge) {
        this.group.remove(b.mesh);
        this.bubbles.splice(i, 1);
        continue;
      }
      const t = b.age / b.maxAge;
      b.mesh.position.y += b.velY * dt;
      b.mesh.position.x += b.driftX * dt;
      const swell = b.baseScale * (t < 0.75 ? 0.6 + t * 0.95 : Math.max(0.01, (1 - t) / 0.25 * 1.3));
      b.mesh.scale.setScalar(swell);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.scene.remove(this.group);
    this.sharedBoxGeo.dispose();
    this.plankGeo.dispose();
    this.plateGeo.dispose();
    this.bubbleGeo.dispose();
    this.bubbleMat.dispose();
    for (const m of this.debrisMats.values()) m.dispose();
    this.debrisMats.clear();
    for (const g of this.extraGeometries) g.dispose();
    for (const m of this.extraMaterials) m.dispose();
    this.extraGeometries.length = 0;
    this.extraMaterials.length = 0;
    this.debris.length = 0;
    this.bubbles.length = 0;
    this.crates.clear();
    this.crateList.length = 0;
  }
}

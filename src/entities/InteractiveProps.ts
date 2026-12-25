import * as THREE from 'three';
import type {
  BarrelDef,
  CheckpointDef,
  CollectibleDef,
  HazardDef,
  InputState,
  LevelDefinition,
  PhaseColor,
  PlatformDef,
  PlayerState,
  SfxName,
  Vec3,
} from '../types';
import type { VfxSystem } from '../world/VfxSystem';
import { getWorldTextures, type WorldTextureSet } from '../world/WorldTextures';

export interface InteractiveCallbacks {
  onGem?: (count: number, pos: Vec3) => void;
  onKiraLetter?: (index: 0 | 1 | 2 | 3, pos: Vec3) => void;
  onStarCrystal?: (index: 0 | 1 | 2, pos: Vec3) => void;
  onShield?: (pos: Vec3) => void;
  onHeart?: (pos: Vec3) => void;
  onSfx?: (sfx: SfxName, pitch?: number) => void;
  onRumble?: (intensity: number, ms: number) => void;
  onShake?: (intensity: number) => void;
}

interface PlatformRuntime {
  def: PlatformDef;
  mesh: THREE.Group;
  material: THREE.MeshStandardMaterial;
  wireframe?: THREE.LineSegments;
  center: THREE.Vector3;
  prevCenter: THREE.Vector3;
  phase: number;
  solid: boolean;
  // Crumbling
  crumbleState: 'idle' | 'shaking' | 'fallen';
  crumbleTimer: number;
  // Bouncy mushroom
  bounceSquash: number;
  // Conveyor texture clone for UV scroll
  conveyorTex?: THREE.Texture;
}

interface BarrelRuntime {
  def: BarrelDef;
  group: THREE.Group;
  cannonMesh: THREE.Group;
  currentDir: THREE.Vector3;
  baseYaw: number;
  phase: number;
  occupied: boolean;
  autoFireTimer: number;
  cooldown: number;
  recoil: number;
}

interface HazardRuntime {
  def: HazardDef;
  group: THREE.Group;
  balls?: THREE.Mesh[];
  column?: THREE.Mesh;
  active: boolean;
  phase: number;
}

interface CollectibleRuntime {
  def: CollectibleDef;
  group: THREE.Group;
  basePos: THREE.Vector3;
  pos: THREE.Vector3;
  collected: boolean;
  bobOffset: number;
}

interface CheckpointRuntime {
  def: CheckpointDef;
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
  halo: THREE.Mesh;
  activated: boolean;
}

export class InteractiveProps {
  private readonly scene: THREE.Scene;
  private readonly level: LevelDefinition;
  private readonly vfx: VfxSystem;
  private readonly callbacks: InteractiveCallbacks;
  private readonly textures: WorldTextureSet | null;
  private readonly group = new THREE.Group();
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly ownedTextures: THREE.Texture[] = [];

  private readonly platforms: PlatformRuntime[] = [];
  private readonly barrels: BarrelRuntime[] = [];
  private readonly hazards: HazardRuntime[] = [];
  private readonly collectibles: CollectibleRuntime[] = [];
  private readonly checkpoints: CheckpointRuntime[] = [];

  private activePhase: PhaseColor = 'magenta';
  private goalLocked = false;
  private goalPortalMat: THREE.MeshBasicMaterial | null = null;
  private goalLockGroup: THREE.Group | null = null;
  private goalRing: THREE.Mesh | null = null;

  private gemsCollected = 0;
  private totalGems = 0;
  private kiraLetters: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  private starCrystals: [boolean, boolean, boolean] = [false, false, false];
  private activeBarrel: BarrelRuntime | null = null;
  private lastGroundedPlatformId: string | null = null;
  private disposed = false;

  constructor(
    scene: THREE.Scene,
    level: LevelDefinition,
    vfx: VfxSystem,
    callbacks: InteractiveCallbacks = {}
  ) {
    this.scene = scene;
    this.level = level;
    this.vfx = vfx;
    this.callbacks = callbacks;

    let tex: WorldTextureSet | null = null;
    try {
      tex = getWorldTextures();
    } catch {
      tex = null;
    }
    this.textures = tex;

    this.group.name = 'InteractivePropsGroup';
    this.scene.add(this.group);

    for (const p of level.platforms) this.buildPlatform(p);
    for (const b of level.barrels) this.buildBarrel(b);
    for (const h of level.hazards) this.buildHazard(h);
    for (const c of level.collectibles) this.buildCollectible(c);
    for (const cp of level.checkpoints) this.buildCheckpoint(cp);
    this.buildGoalTorii(level.goalPos);

    this.setPhase('magenta');
    if (level.hasBoss) {
      this.setGoalLocked(true);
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

  private getBiomeSurface(): { topTex: THREE.Texture | null; sideTex: THREE.Texture | null; topColor: number; sideColor: number } {
    if (!this.textures) {
      switch (this.level.biome) {
        case 'amber_forest':
          return { topTex: null, sideTex: null, topColor: 0x7cb342, sideColor: 0x8d5a34 };
        case 'cascade_ruins':
          return { topTex: null, sideTex: null, topColor: 0x4aa374, sideColor: 0x6e7885 };
        case 'twilight_shrine':
          return { topTex: null, sideTex: null, topColor: 0x4e3b7a, sideColor: 0x2c2248 };
        case 'volcanic_foundry':
          return { topTex: null, sideTex: null, topColor: 0x3b2c30, sideColor: 0x20181d };
        case 'starlight_citadel':
          return { topTex: null, sideTex: null, topColor: 0xe8e4ff, sideColor: 0xc5c0eb };
      }
    }
    switch (this.level.biome) {
      case 'amber_forest':
        return { topTex: this.textures.grassAmber, sideTex: this.textures.woodGrain, topColor: 0xffffff, sideColor: 0xffffff };
      case 'cascade_ruins':
        return { topTex: this.textures.grassMoss, sideTex: this.textures.stoneMasonry, topColor: 0xffffff, sideColor: 0xffffff };
      case 'twilight_shrine':
        return { topTex: this.textures.twilightRunes, sideTex: this.textures.twilightRunes, topColor: 0xffffff, sideColor: 0xccc2ee };
      case 'volcanic_foundry':
        return { topTex: this.textures.obsidianMagma, sideTex: this.textures.obsidianMagma, topColor: 0xffffff, sideColor: 0xffffff };
      case 'starlight_citadel':
        return { topTex: this.textures.celestialGold, sideTex: this.textures.celestialGold, topColor: 0xffffff, sideColor: 0xffffff };
    }
  }

  private buildPlatform(def: PlatformDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, def.pos.z);

    let mainMat: THREE.MeshStandardMaterial;
    let wireframe: THREE.LineSegments | undefined;
    let conveyorTex: THREE.Texture | undefined;

    if (def.kind === 'bouncy') {
      // Stylized glowing mushroom pad
      const capGeo = this.trackGeo(new THREE.CylinderGeometry(def.size.x * 0.55, def.size.x * 0.44, def.size.y * 0.65, 20));
      mainMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff5a36,
          emissive: 0x99260a,
          emissiveIntensity: 0.35,
          roughness: 0.32,
        })
      );
      const cap = new THREE.Mesh(capGeo, mainMat);
      cap.position.y = def.size.y * 0.16;
      cap.castShadow = true;
      cap.receiveShadow = true;
      root.add(cap);

      const spotGeo = this.trackGeo(new THREE.CylinderGeometry(def.size.x * 0.22, def.size.x * 0.24, 0.08, 14));
      const spotMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff3d1,
          emissive: 0xffc857,
          emissiveIntensity: 0.45,
          roughness: 0.3,
        })
      );
      const spot = new THREE.Mesh(spotGeo, spotMat);
      spot.position.y = def.size.y * 0.5;
      root.add(spot);

      const stemGeo = this.trackGeo(new THREE.CylinderGeometry(def.size.x * 0.24, def.size.x * 0.3, def.size.y * 0.75, 14));
      const stemMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf4e3c8, roughness: 0.75 }));
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = -def.size.y * 0.22;
      root.add(stem);
    } else if (def.kind === 'phase_magenta' || def.kind === 'phase_cyan') {
      const isMagenta = def.kind === 'phase_magenta';
      const color = isMagenta ? 0xff47d1 : 0x26f3ff;
      const geo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      mainMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.55,
          roughness: 0.22,
          metalness: 0.2,
          transparent: true,
          opacity: 0.95,
        })
      );
      const mesh = new THREE.Mesh(geo, mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);

      const edges = this.trackGeo(new THREE.EdgesGeometry(geo));
      const lineMat = this.trackMat(
        new THREE.LineBasicMaterial({ color: isMagenta ? 0xffb3ec : 0xb3fbff, transparent: true, opacity: 0.95 })
      );
      wireframe = new THREE.LineSegments(edges, lineMat);
      root.add(wireframe);
    } else if (def.kind === 'wall_jump') {
      const geo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      mainMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.textures?.wallJump ?? undefined,
          color: this.textures ? 0xffffff : 0x3b4a5e,
          roughness: 0.6,
          metalness: 0.15,
        })
      );
      const mesh = new THREE.Mesh(geo, mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
    } else if (def.kind === 'conveyor') {
      const geo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      if (this.textures) {
        conveyorTex = this.textures.conveyor.clone();
        conveyorTex.wrapS = THREE.RepeatWrapping;
        conveyorTex.wrapT = THREE.RepeatWrapping;
        conveyorTex.needsUpdate = true;
        this.ownedTextures.push(conveyorTex);
      }
      mainMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: conveyorTex ?? undefined,
          color: conveyorTex ? 0xffffff : 0x30343f,
          roughness: 0.55,
          metalness: 0.4,
        })
      );
      const mesh = new THREE.Mesh(geo, mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
    } else if (def.kind === 'crumbling') {
      const geo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      mainMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.textures?.stoneMasonry ?? undefined,
          color: 0xd4a373,
          emissive: 0x3b2210,
          emissiveIntensity: 0.15,
          roughness: 0.85,
        })
      );
      const mesh = new THREE.Mesh(geo, mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);

      const trimGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x + 0.08, 0.12, def.size.z + 0.08));
      const trimMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffb74d, roughness: 0.6 }));
      const trim = new THREE.Mesh(trimGeo, trimMat);
      trim.position.y = def.size.y * 0.5 - 0.04;
      root.add(trim);
    } else {
      // solid or moving platform with crisp biome surface + trim cap
      const biome = this.getBiomeSurface();
      const bodyGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      mainMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: biome.sideTex ?? undefined,
          color: biome.sideColor,
          roughness: 0.72,
          metalness: this.level.biome === 'starlight_citadel' ? 0.15 : 0.05,
        })
      );
      const body = new THREE.Mesh(bodyGeo, mainMat);
      body.castShadow = true;
      body.receiveShadow = true;
      root.add(body);

      const capH = Math.min(0.28, def.size.y * 0.35);
      const capGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x + 0.12, capH, def.size.z + 0.12));
      const capMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: biome.topTex ?? undefined,
          color: biome.topColor,
          roughness: 0.65,
        })
      );
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = def.size.y * 0.5 - capH * 0.45;
      cap.receiveShadow = true;
      root.add(cap);

      if (def.kind === 'moving') {
        const ringGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x * 0.72, 0.14, def.size.z * 0.72));
        const ringMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffd54f,
            emissive: 0xff9800,
            emissiveIntensity: 0.65,
            roughness: 0.3,
          })
        );
        const under = new THREE.Mesh(ringGeo, ringMat);
        under.position.y = -def.size.y * 0.5 - 0.05;
        root.add(under);
      }
    }

    this.group.add(root);
    this.platforms.push({
      def,
      mesh: root,
      material: mainMat,
      wireframe,
      center: new THREE.Vector3(def.pos.x, def.pos.y, def.pos.z),
      prevCenter: new THREE.Vector3(def.pos.x, def.pos.y, def.pos.z),
      phase: 0,
      solid: true,
      crumbleState: 'idle',
      crumbleTimer: 0,
      bounceSquash: 0,
      conveyorTex,
    });
  }

  private buildBarrel(def: BarrelDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, def.pos.z);

    const cannonGroup = new THREE.Group();
    const bodyGeo = this.trackGeo(new THREE.CylinderGeometry(0.92, 0.85, 1.85, 18));
    bodyGeo.rotateX(Math.PI * 0.5);
    const bodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures?.barrelWood ?? undefined,
        color: this.textures ? 0xffffff : 0x9c5a2d,
        roughness: 0.62,
        metalness: 0.1,
      })
    );
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    cannonGroup.add(body);

    // Front glowing golden rim + aim arrow
    const rimGeo = this.trackGeo(new THREE.TorusGeometry(0.9, 0.08, 8, 22));
    const rimMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: def.autoFire ? 0xffeb3b : 0x53f3ff,
        emissive: def.autoFire ? 0xff9800 : 0x00bcd4,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      })
    );
    const rimFront = new THREE.Mesh(rimGeo, rimMat);
    rimFront.position.z = 0.88;
    const rimBack = new THREE.Mesh(rimGeo, rimMat);
    rimBack.position.z = -0.88;
    cannonGroup.add(rimFront, rimBack);

    const arrowGeo = this.trackGeo(new THREE.ConeGeometry(0.42, 0.72, 12));
    arrowGeo.rotateX(Math.PI * 0.5);
    const arrowMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: def.autoFire ? 0xffe57f : 0x9df7ff,
        emissive: def.autoFire ? 0xffb300 : 0x26c6da,
        emissiveIntensity: 1.0,
      })
    );
    const arrow = new THREE.Mesh(arrowGeo, arrowMat);
    arrow.position.z = 1.38;
    cannonGroup.add(arrow);

    const dir = new THREE.Vector3(def.targetDir.x, def.targetDir.y, def.targetDir.z).normalize();
    cannonGroup.lookAt(dir.clone().multiplyScalar(5));

    root.add(cannonGroup);
    this.group.add(root);

    this.barrels.push({
      def,
      group: root,
      cannonMesh: cannonGroup,
      currentDir: dir,
      baseYaw: Math.atan2(dir.x, dir.z),
      phase: 0,
      occupied: false,
      autoFireTimer: 0,
      cooldown: 0,
      recoil: 0,
    });
  }

  private buildHazard(def: HazardDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, def.pos.z);

    if (def.kind === 'fire_bar') {
      const hubGeo = this.trackGeo(new THREE.CylinderGeometry(0.48, 0.56, 0.65, 14));
      const hubMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2b2024, roughness: 0.4, metalness: 0.6 }));
      root.add(new THREE.Mesh(hubGeo, hubMat));

      const balls: THREE.Mesh[] = [];
      const radius = def.radius ?? 3.6;
      const count = Math.max(4, Math.round(radius / 0.72));
      const ballGeo = this.trackGeo(new THREE.SphereGeometry(0.36, 12, 10));
      const ballMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffd54f,
          emissive: 0xff3d00,
          emissiveIntensity: 1.25,
          roughness: 0.2,
        })
      );
      for (let i = 1; i <= count; i++) {
        const b = new THREE.Mesh(ballGeo, ballMat);
        b.position.set((i / count) * radius, 0.35, 0);
        root.add(b);
        balls.push(b);
      }
      this.group.add(root);
      this.hazards.push({ def, group: root, balls, active: true, phase: Math.random() * Math.PI * 2 });
    } else if (def.kind === 'lava_geyser') {
      const ventGeo = this.trackGeo(new THREE.CylinderGeometry(0.65, 0.95, 0.45, 14));
      const ventMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x26181a, roughness: 0.85 }));
      const vent = new THREE.Mesh(ventGeo, ventMat);
      vent.position.y = 0.2;
      root.add(vent);

      const h = def.size?.y ?? 5.5;
      const colGeo = this.trackGeo(new THREE.CylinderGeometry(0.55, 0.72, h, 14));
      const colMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffab40,
          emissive: 0xff3d00,
          emissiveIntensity: 1.35,
          transparent: true,
          opacity: 0.88,
          roughness: 0.2,
        })
      );
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.y = h * 0.5;
      col.visible = false;
      root.add(col);
      this.group.add(root);
      this.hazards.push({ def, group: root, column: col, active: false, phase: 0 });
    } else {
      // spike_strip
      const sx = def.size?.x ?? 2.6;
      const sz = def.size?.z ?? 1.2;
      const baseGeo = this.trackGeo(new THREE.BoxGeometry(sx, 0.16, sz));
      const baseMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.45, metalness: 0.6 }));
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.08;
      root.add(base);

      const spikeGeo = this.trackGeo(new THREE.ConeGeometry(0.18, 0.62, 6));
      const spikeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe53935,
          emissive: 0x7a1212,
          emissiveIntensity: 0.35,
          roughness: 0.28,
          metalness: 0.65,
        })
      );
      const nx = Math.max(2, Math.floor(sx / 0.55));
      const nz = Math.max(1, Math.floor(sz / 0.55));
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const sp = new THREE.Mesh(spikeGeo, spikeMat);
          sp.position.set(
            ((ix + 0.5) / nx - 0.5) * (sx - 0.2),
            0.46,
            ((iz + 0.5) / nz - 0.5) * (sz - 0.2)
          );
          root.add(sp);
        }
      }
      this.group.add(root);
      this.hazards.push({ def, group: root, active: true, phase: 0 });
    }
  }

  private buildCollectible(def: CollectibleDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, def.pos.z);

    if (def.kind === 'gem') {
      const geo = this.trackGeo(new THREE.OctahedronGeometry(0.32, 0));
      geo.scale(0.85, 1.25, 0.85);
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffd54f,
          emissive: 0xff8f00,
          emissiveIntensity: 0.65,
          roughness: 0.16,
          metalness: 0.55,
        })
      );
      root.add(new THREE.Mesh(geo, mat));
      this.totalGems++;
    } else if (def.kind === 'kira_letter') {
      const letterIdx = def.letterIndex ?? 0;
      const chars = ['K', 'I', 'R', 'A'];
      const letterCanvas = document.createElement('canvas');
      letterCanvas.width = 128;
      letterCanvas.height = 128;
      const ctx = letterCanvas.getContext('2d')!;
      ctx.fillStyle = '#d98a1c';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#fff1a8';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 118, 118);
      ctx.font = '900 84px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#4e2700';
      ctx.fillText(chars[letterIdx], 67, 70);
      ctx.fillStyle = '#fff9d6';
      ctx.fillText(chars[letterIdx], 64, 67);
      const lTex = new THREE.CanvasTexture(letterCanvas);
      lTex.colorSpace = THREE.SRGBColorSpace;
      this.ownedTextures.push(lTex);

      const boxGeo = this.trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.34));
      const boxMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: lTex,
          emissive: 0xffb300,
          emissiveIntensity: 0.42,
          roughness: 0.22,
          metalness: 0.5,
        })
      );
      root.add(new THREE.Mesh(boxGeo, boxMat));

      const haloGeo = this.trackGeo(new THREE.TorusGeometry(0.72, 0.045, 8, 24));
      const haloMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe57f }));
      root.add(new THREE.Mesh(haloGeo, haloMat));
    } else if (def.kind === 'star_crystal') {
      const crystalGeo = this.trackGeo(new THREE.OctahedronGeometry(0.68, 0));
      crystalGeo.scale(0.85, 1.35, 0.85);
      const crystalMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x53f3ff,
          emissive: 0x00b0ff,
          emissiveIntensity: 0.95,
          roughness: 0.1,
          metalness: 0.35,
          transparent: true,
          opacity: 0.92,
        })
      );
      root.add(new THREE.Mesh(crystalGeo, crystalMat));

      const ringGeo = this.trackGeo(new THREE.TorusGeometry(0.92, 0.05, 8, 24));
      const ringMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe57f }));
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.3;
      root.add(ring);
    } else if (def.kind === 'shield_mask') {
      // Stylized Kitsune spirit mask
      const faceGeo = this.trackGeo(new THREE.SphereGeometry(0.42, 14, 12));
      faceGeo.scale(0.95, 1.05, 0.45);
      const faceMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff8ee,
          emissive: 0xffab40,
          emissiveIntensity: 0.35,
          roughness: 0.25,
        })
      );
      root.add(new THREE.Mesh(faceGeo, faceMat));

      const earGeo = this.trackGeo(new THREE.ConeGeometry(0.16, 0.42, 4));
      const earMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe53935, emissive: 0xb71c1c, emissiveIntensity: 0.4 }));
      for (const sx of [-0.24, 0.24]) {
        const ear = new THREE.Mesh(earGeo, earMat);
        ear.position.set(sx, 0.46, 0);
        ear.rotation.z = sx > 0 ? -0.2 : 0.2;
        root.add(ear);
      }

      const ringGeo = this.trackGeo(new THREE.TorusGeometry(0.68, 0.04, 8, 22));
      const ringMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x53f3ff }));
      root.add(new THREE.Mesh(ringGeo, ringMat));
    } else {
      // heart
      const hMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff4d6d,
          emissive: 0xc9184a,
          emissiveIntensity: 0.65,
          roughness: 0.2,
        })
      );
      const lGeo = this.trackGeo(new THREE.SphereGeometry(0.24, 12, 10));
      const tipGeo = this.trackGeo(new THREE.ConeGeometry(0.32, 0.48, 12));
      tipGeo.rotateX(Math.PI);
      const left = new THREE.Mesh(lGeo, hMat);
      left.position.set(-0.18, 0.14, 0);
      const right = new THREE.Mesh(lGeo, hMat);
      right.position.set(0.18, 0.14, 0);
      const tip = new THREE.Mesh(tipGeo, hMat);
      tip.position.set(0, -0.15, 0);
      root.add(left, right, tip);
    }

    this.group.add(root);
    this.collectibles.push({
      def,
      group: root,
      basePos: new THREE.Vector3(def.pos.x, def.pos.y, def.pos.z),
      pos: new THREE.Vector3(def.pos.x, def.pos.y, def.pos.z),
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  private buildCheckpoint(def: CheckpointDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, def.pos.z);

    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 2.2, 8));
    const postMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.8 }));
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.y = 1.1;
    root.add(post);

    const armGeo = this.trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.22));
    const armMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xb71c1c, roughness: 0.6 }));
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.set(0.25, 2.15, 0);
    root.add(arm);

    const lanternGeo = this.trackGeo(new THREE.SphereGeometry(0.32, 12, 10));
    lanternGeo.scale(1, 1.3, 1);
    const lanternMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd8cfc2,
        emissive: 0x4a3b2a,
        emissiveIntensity: 0.2,
        roughness: 0.35,
      })
    );
    const lantern = new THREE.Mesh(lanternGeo, lanternMat);
    lantern.position.set(0.56, 1.72, 0);
    root.add(lantern);

    const haloGeo = this.trackGeo(new THREE.RingGeometry(0.45, 0.58, 18));
    const haloMat = this.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xffd54f, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(0.56, 1.72, 0);
    halo.visible = false;
    root.add(halo);

    this.group.add(root);
    this.checkpoints.push({ def, group: root, lanternMat, halo, activated: false });
  }

  private buildGoalTorii(goalPos: Vec3): void {
    const root = new THREE.Group();
    root.position.set(goalPos.x, goalPos.y, goalPos.z);

    const vermilion = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.42 }));
    const gold = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.28, metalness: 0.65 }));
    const dark = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1d1b24, roughness: 0.6 }));

    // Pillars
    const pillarGeo = this.trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 14));
    for (const sx of [-2.45, 2.45]) {
      const p = new THREE.Mesh(pillarGeo, vermilion);
      p.position.set(sx, 3.1, 0);
      p.castShadow = true;
      root.add(p);

      const base = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.48, 0.55, 0.55, 14)), dark);
      base.position.set(sx, 0.27, 0);
      root.add(base);
    }

    // Crossbeams
    const lowerBeam = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(6.6, 0.48, 0.52)), vermilion);
    lowerBeam.position.y = 5.1;
    const upperBeam = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(7.6, 0.62, 0.78)), vermilion);
    upperBeam.position.y = 6.25;
    const crown = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(8.0, 0.26, 0.92)), dark);
    crown.position.y = 6.66;
    const emblem = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.85, 1.0, 0.25)), gold);
    emblem.position.y = 5.65;
    root.add(lowerBeam, upperBeam, crown, emblem);

    // Swirling portal plane
    const portalMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x53f3ff,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      })
    );
    this.goalPortalMat = portalMat;
    const portal = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(4.3, 4.9)), portalMat);
    portal.position.y = 2.45;
    root.add(portal);

    const ringGeo = this.trackGeo(new THREE.TorusGeometry(1.75, 0.08, 10, 32));
    const ring = new THREE.Mesh(ringGeo, gold);
    ring.position.y = 2.55;
    this.goalRing = ring;
    root.add(ring);

    // Lock barrier bars when boss is alive
    const lockGroup = new THREE.Group();
    const barGeo = this.trackGeo(new THREE.BoxGeometry(0.2, 4.9, 0.2));
    const lockMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a1426,
        emissive: 0xff1744,
        emissiveIntensity: 0.85,
        roughness: 0.3,
      })
    );
    for (const bx of [-1.2, 0, 1.2]) {
      const bar = new THREE.Mesh(barGeo, lockMat);
      bar.position.set(bx, 2.45, 0);
      lockGroup.add(bar);
    }
    lockGroup.visible = false;
    this.goalLockGroup = lockGroup;
    root.add(lockGroup);

    this.group.add(root);
  }

  public getActivePlatforms(): Array<PlatformDef & { deltaPos?: Vec3; solid?: boolean }> {
    const out: Array<PlatformDef & { deltaPos?: Vec3; solid?: boolean }> = [];
    for (const p of this.platforms) {
      if (!p.solid) continue;
      out.push({
        ...p.def,
        pos: { x: p.center.x, y: p.center.y, z: p.center.z },
        deltaPos: {
          x: p.center.x - p.prevCenter.x,
          y: p.center.y - p.prevCenter.y,
          z: p.center.z - p.prevCenter.z,
        },
        solid: p.solid,
      });
    }
    return out;
  }

  public setPhase(phase: PhaseColor): void {
    this.activePhase = phase;
    for (const p of this.platforms) {
      if (p.def.kind !== 'phase_magenta' && p.def.kind !== 'phase_cyan') continue;
      const matches =
        (p.def.kind === 'phase_magenta' && phase === 'magenta') ||
        (p.def.kind === 'phase_cyan' && phase === 'cyan');
      p.solid = matches;
      p.material.opacity = matches ? 0.94 : 0.14;
      p.material.emissiveIntensity = matches ? 0.65 : 0.1;
      if (p.wireframe) {
        const lineMat = p.wireframe.material as THREE.LineBasicMaterial;
        lineMat.opacity = matches ? 0.95 : 0.45;
      }
    }
  }

  public setGoalLocked(locked: boolean): void {
    this.goalLocked = locked;
    if (this.goalLockGroup) {
      this.goalLockGroup.visible = locked;
    }
    if (this.goalPortalMat) {
      this.goalPortalMat.color.setHex(locked ? 0xff1744 : 0x53f3ff);
      this.goalPortalMat.opacity = locked ? 0.25 : 0.48;
    }
  }

  public getCollectedState(): {
    gems: number;
    totalGems: number;
    kiraLetters: [boolean, boolean, boolean, boolean];
    starCrystals: [boolean, boolean, boolean];
  } {
    return {
      gems: this.gemsCollected,
      totalGems: this.totalGems,
      kiraLetters: [...this.kiraLetters] as [boolean, boolean, boolean, boolean],
      starCrystals: [...this.starCrystals] as [boolean, boolean, boolean],
    };
  }

  public update(
    dt: number,
    time: number,
    playerState: PlayerState,
    input: InputState
  ): {
    launchVel?: Vec3;
    enterBarrelId?: string | null;
    exitBarrel?: boolean;
    bounceVelY?: number;
    hurt?: boolean;
    reachedGoal?: boolean;
    checkpointActivated?: { id: string; pos: Vec3 };
  } {
    if (this.disposed) return {};

    let launchVel: Vec3 | undefined;
    let enterBarrelId: string | null | undefined;
    let exitBarrel = false;
    let bounceVelY: number | undefined;
    let hurt = false;
    let reachedGoal = false;
    let checkpointActivated: { id: string; pos: Vec3 } | undefined;

    // 1. Update platforms
    let standingOnId: string | null = null;
    for (const p of this.platforms) {
      p.prevCenter.copy(p.center);

      if (p.def.kind === 'moving' && p.def.moveOffset) {
        const speed = p.def.moveSpeed ?? 1.2;
        p.phase += dt * speed;
        const t = (Math.sin(p.phase) + 1) * 0.5;
        p.center.set(
          p.def.pos.x + p.def.moveOffset.x * t,
          p.def.pos.y + p.def.moveOffset.y * t,
          p.def.pos.z + p.def.moveOffset.z * t
        );
        p.mesh.position.copy(p.center);
      } else if (p.def.kind === 'conveyor' && p.conveyorTex) {
        const cv = p.def.conveyorVel ?? { x: 0, y: 0, z: -3.5 };
        p.conveyorTex.offset.y -= cv.z * dt * 0.25;
        p.conveyorTex.offset.x -= cv.x * dt * 0.25;
      } else if (p.def.kind === 'bouncy') {
        if (p.bounceSquash > 0.001) {
          p.bounceSquash = Math.max(0, p.bounceSquash - dt * 4.2);
          const s = Math.sin(p.bounceSquash * Math.PI * 2) * p.bounceSquash * 0.3;
          p.mesh.scale.set(1 + s, Math.max(0.6, 1 - s * 1.15), 1 + s);
        } else {
          p.mesh.scale.set(1, 1, 1);
        }
      } else if (p.def.kind === 'crumbling') {
        if (p.crumbleState === 'shaking') {
          p.crumbleTimer -= dt;
          p.mesh.position.set(
            p.center.x + (Math.random() - 0.5) * 0.14,
            p.center.y + (Math.random() - 0.5) * 0.06,
            p.center.z + (Math.random() - 0.5) * 0.14
          );
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'fallen';
            p.crumbleTimer = 3.5;
            p.solid = false;
            this.vfx.emit({ type: 'dust', pos: { x: p.center.x, y: p.center.y, z: p.center.z }, color: 0xd4a373, scale: 1.3 });
          }
        } else if (p.crumbleState === 'fallen') {
          p.crumbleTimer -= dt;
          p.mesh.position.y -= dt * 11;
          p.mesh.rotation.x += dt * 1.4;
          p.material.opacity = Math.max(0, (p.crumbleTimer - 2.4) / 1.1);
          p.material.transparent = true;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'idle';
            p.solid = true;
            p.mesh.position.copy(p.center);
            p.mesh.rotation.set(0, 0, 0);
            p.material.opacity = 1;
            p.material.transparent = false;
            this.vfx.emit({ type: 'sparkle', pos: { x: p.center.x, y: p.center.y + 0.3, z: p.center.z }, color: 0xffe082, scale: 0.9 });
          }
        }
      }

      // Check player standing on top of platform
      if (p.solid && !playerState.inBarrelId) {
        const dx = Math.abs(playerState.pos.x - p.center.x);
        const dz = Math.abs(playerState.pos.z - p.center.z);
        const topY = p.center.y + p.def.size.y * 0.5;
        if (
          dx <= p.def.size.x * 0.5 + 0.38 &&
          dz <= p.def.size.z * 0.5 + 0.38 &&
          Math.abs(playerState.pos.y - topY) <= 0.35 &&
          playerState.vel.y <= 0.5
        ) {
          standingOnId = p.def.id;
          if (p.def.kind === 'bouncy' && p.bounceSquash < 0.4) {
            p.bounceSquash = 1.0;
            bounceVelY = 20.0;
            this.callbacks.onSfx?.('crate_bounce', 1.25);
            this.callbacks.onRumble?.(0.32, 85);
            this.vfx.emit({ type: 'shockwave', pos: { x: p.center.x, y: topY, z: p.center.z }, color: 0xffd54f, scale: 0.85 });
          } else if (p.def.kind === 'crumbling' && p.crumbleState === 'idle') {
            p.crumbleState = 'shaking';
            p.crumbleTimer = 0.65;
            this.callbacks.onSfx?.('tnt_tick', 0.85);
          }
        }
      }
    }
    this.lastGroundedPlatformId = standingOnId;
    void this.lastGroundedPlatformId;
    void this.activePhase;

    // 2. Blast Barrels (DKC fox-cannons)
    for (const b of this.barrels) {
      if (b.cooldown > 0) b.cooldown -= dt;
      if (b.recoil > 0) {
        b.recoil = Math.max(0, b.recoil - dt * 5.0);
        const s = 1 + b.recoil * 0.25;
        b.cannonMesh.scale.set(s, 1 / s, s);
      } else {
        b.cannonMesh.scale.set(1, 1, 1);
      }

      if (b.def.rotateSpeed) {
        b.phase += dt * b.def.rotateSpeed;
        const range = b.def.aimYawRange ?? [-0.8, 0.8];
        const yaw = b.baseYaw + ((Math.sin(b.phase) + 1) * 0.5) * (range[1] - range[0]) + range[0];
        const horiz = Math.hypot(b.def.targetDir.x, b.def.targetDir.z);
        b.currentDir.set(Math.sin(yaw) * horiz, b.def.targetDir.y, Math.cos(yaw) * horiz).normalize();
        b.cannonMesh.lookAt(
          b.group.position.x + b.currentDir.x * 5,
          b.group.position.y + b.currentDir.y * 5,
          b.group.position.z + b.currentDir.z * 5
        );
      } else {
        b.group.position.y = b.def.pos.y + Math.sin(time * 2.2 + b.def.pos.x) * 0.14;
      }

      if (b.occupied) {
        if (b.def.autoFire) {
          b.autoFireTimer -= dt;
          if (b.autoFireTimer <= 0) {
            this.fireBarrel(b);
            launchVel = {
              x: b.currentDir.x * b.def.launchPower,
              y: b.currentDir.y * b.def.launchPower,
              z: b.currentDir.z * b.def.launchPower,
            };
            exitBarrel = true;
            enterBarrelId = null;
          }
        } else if (input.jumpPressed || input.spinPressed) {
          this.fireBarrel(b);
          launchVel = {
            x: b.currentDir.x * b.def.launchPower,
            y: b.currentDir.y * b.def.launchPower,
            z: b.currentDir.z * b.def.launchPower,
          };
          exitBarrel = true;
          enterBarrelId = null;
        }
      } else if (!this.activeBarrel && !playerState.inBarrelId && b.cooldown <= 0) {
        const dx = playerState.pos.x - b.group.position.x;
        const dy = playerState.pos.y + 0.7 - b.group.position.y;
        const dz = playerState.pos.z - b.group.position.z;
        if (dx * dx + dy * dy + dz * dz <= 1.35 * 1.35) {
          b.occupied = true;
          b.autoFireTimer = 0.25;
          this.activeBarrel = b;
          enterBarrelId = b.def.id;
          this.callbacks.onSfx?.('ui_select', 1.2);
          this.callbacks.onRumble?.(0.25, 65);
        }
      }
    }

    // 3. Hazards
    for (const h of this.hazards) {
      if (h.def.kind === 'fire_bar' && h.balls) {
        const speed = h.def.speed ?? 1.8;
        h.phase += dt * speed;
        const radius = h.def.radius ?? 3.6;
        const count = h.balls.length;
        for (let i = 0; i < count; i++) {
          const dist = ((i + 1) / count) * radius;
          const bx = Math.cos(h.phase) * dist;
          const bz = Math.sin(h.phase) * dist;
          h.balls[i].position.set(bx, 0.35, bz);
          if (!playerState.inBarrelId) {
            const wx = h.def.pos.x + bx;
            const wz = h.def.pos.z + bz;
            const dx = playerState.pos.x - wx;
            const dy = playerState.pos.y + 0.65 - (h.def.pos.y + 0.35);
            const dz = playerState.pos.z - wz;
            if (Math.abs(dy) < 0.95 && dx * dx + dz * dz < 0.72 * 0.72) {
              hurt = true;
            }
          }
        }
      } else if (h.def.kind === 'lava_geyser' && h.column) {
        const period = h.def.period ?? 3.4;
        h.phase = (h.phase + dt) % period;
        const ratio = h.phase / period;
        const erupting = ratio > 0.52 && ratio < 0.88;
        h.active = erupting;
        h.column.visible = erupting;
        if (erupting) {
          const pulse = 0.9 + Math.sin(time * 24) * 0.12;
          h.column.scale.set(pulse, 1, pulse);
          if (!playerState.inBarrelId) {
            const colH = h.def.size?.y ?? 5.5;
            const dx = playerState.pos.x - h.def.pos.x;
            const dz = playerState.pos.z - h.def.pos.z;
            if (
              dx * dx + dz * dz < 0.9 * 0.9 &&
              playerState.pos.y < h.def.pos.y + colH &&
              playerState.pos.y + 1.5 > h.def.pos.y
            ) {
              hurt = true;
            }
          }
        }
      } else if (h.def.kind === 'spike_strip' && !playerState.inBarrelId) {
        const sx = h.def.size?.x ?? 2.6;
        const sz = h.def.size?.z ?? 1.2;
        if (
          Math.abs(playerState.pos.x - h.def.pos.x) < sx * 0.5 + 0.25 &&
          Math.abs(playerState.pos.z - h.def.pos.z) < sz * 0.5 + 0.25 &&
          playerState.pos.y < h.def.pos.y + 0.78 &&
          playerState.pos.y + 1.2 > h.def.pos.y
        ) {
          hurt = true;
        }
      }
    }

    // 4. Collectibles (with gem magnetism)
    for (const c of this.collectibles) {
      if (c.collected) continue;
      c.group.rotation.y += dt * (c.def.kind === 'gem' ? 2.8 : 1.7);
      const bobY = Math.sin(time * 3.0 + c.bobOffset) * 0.18;

      const dx = playerState.pos.x - c.pos.x;
      const dy = playerState.pos.y + 0.8 - c.pos.y;
      const dz = playerState.pos.z - c.pos.z;
      const dist = Math.hypot(dx, dy, dz);

      if (c.def.kind === 'gem' && dist < 3.4 && !playerState.inBarrelId) {
        const pull = Math.min(1, dt * 11.5);
        c.pos.x += dx * pull;
        c.pos.y += dy * pull;
        c.pos.z += dz * pull;
        c.group.position.copy(c.pos);
      } else {
        c.group.position.set(c.pos.x, c.basePos.y + bobY, c.pos.z);
      }

      const pickupR = c.def.kind === 'gem' ? 1.05 : 1.3;
      if (dist <= pickupR) {
        c.collected = true;
        c.group.visible = false;
        const pos = { x: c.pos.x, y: c.pos.y, z: c.pos.z };
        if (c.def.kind === 'gem') {
          this.gemsCollected++;
          this.callbacks.onGem?.(1, pos);
          this.callbacks.onSfx?.('gem', 0.95 + Math.random() * 0.2);
          this.vfx.emit({ type: 'sparkle', pos, color: 0xffd54f, scale: 0.55 });
        } else if (c.def.kind === 'kira_letter') {
          const idx = (c.def.letterIndex ?? 0) as 0 | 1 | 2 | 3;
          this.kiraLetters[idx] = true;
          this.callbacks.onKiraLetter?.(idx, pos);
          this.callbacks.onSfx?.('kira_letter', 1.0 + idx * 0.08);
          this.vfx.emit({ type: 'firework', pos, color: 0xffe57f, scale: 1.05 });
          this.vfx.spawnFloatingText(pos, ['¡K!', '¡I!', '¡R!', '¡A!'][idx], '#ffe57f');
        } else if (c.def.kind === 'star_crystal') {
          const idx = (c.def.crystalIndex ?? 0) as 0 | 1 | 2;
          this.starCrystals[idx] = true;
          this.callbacks.onStarCrystal?.(idx, pos);
          this.callbacks.onSfx?.('star_crystal', 1.0);
          this.vfx.emit({ type: 'firework', pos, color: 0x53f3ff, scale: 1.25 });
          this.vfx.spawnFloatingText(pos, '¡CRISTAL!', '#53f3ff');
        } else if (c.def.kind === 'shield_mask') {
          this.callbacks.onShield?.(pos);
          this.callbacks.onSfx?.('shield', 1.0);
          this.vfx.emit({ type: 'phase_burst', pos, color: 0x53f3ff, scale: 1.1 });
          this.vfx.spawnFloatingText(pos, '¡ESCUDO!', '#80f5ff');
        } else if (c.def.kind === 'heart') {
          this.callbacks.onHeart?.(pos);
          this.callbacks.onSfx?.('checkpoint', 1.25);
          this.vfx.emit({ type: 'sparkle', pos, color: 0xff4d6d, scale: 0.95 });
        }
      }
    }

    // 5. Checkpoints
    for (const cp of this.checkpoints) {
      if (cp.activated) {
        cp.halo.rotation.z += dt * 1.4;
        continue;
      }
      const dx = playerState.pos.x - cp.def.pos.x;
      const dy = playerState.pos.y - cp.def.pos.y;
      const dz = playerState.pos.z - cp.def.pos.z;
      if (dx * dx + dz * dz < 2.2 * 2.2 && Math.abs(dy) < 2.6) {
        cp.activated = true;
        cp.lanternMat.color.setHex(0xfff3d1);
        cp.lanternMat.emissive.setHex(0xffa726);
        cp.lanternMat.emissiveIntensity = 1.4;
        cp.halo.visible = true;
        checkpointActivated = { id: cp.def.id, pos: { ...cp.def.pos } };
        this.callbacks.onSfx?.('checkpoint', 1.0);
        this.vfx.emit({ type: 'sparkle', pos: { x: cp.def.pos.x, y: cp.def.pos.y + 1.6, z: cp.def.pos.z }, color: 0xffd54f, scale: 1.3 });
      }
    }

    // 6. Goal Torii Portal
    if (this.goalRing) {
      this.goalRing.rotation.z += dt * (this.goalLocked ? 0.35 : 1.5);
    }
    if (!this.goalLocked && !playerState.inBarrelId) {
      const dx = playerState.pos.x - this.level.goalPos.x;
      const dy = playerState.pos.y - this.level.goalPos.y;
      const dz = playerState.pos.z - this.level.goalPos.z;
      if (Math.abs(dx) < 2.2 && Math.abs(dz) < 1.8 && dy > -1.0 && dy < 4.8) {
        reachedGoal = true;
      }
    }

    return {
      launchVel,
      enterBarrelId,
      exitBarrel,
      bounceVelY,
      hurt,
      reachedGoal,
      checkpointActivated,
    };
  }

  private fireBarrel(b: BarrelRuntime): void {
    b.occupied = false;
    b.cooldown = 0.48;
    b.recoil = 1.0;
    this.activeBarrel = null;
    this.callbacks.onSfx?.('barrel_blast', 1.0);
    this.callbacks.onRumble?.(0.65, 170);
    this.callbacks.onShake?.(0.32);
    this.vfx.emit({
      type: 'cannon_blast',
      pos: {
        x: b.group.position.x + b.currentDir.x * 1.1,
        y: b.group.position.y + b.currentDir.y * 1.1,
        z: b.group.position.z + b.currentDir.z * 1.1,
      },
      color: 0xffd54f,
      scale: 1.25,
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.scene.remove(this.group);
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.ownedTextures) t.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.ownedTextures.length = 0;
  }
}

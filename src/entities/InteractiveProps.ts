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

interface SwayingDecor {
  obj: THREE.Object3D;
  baseRotZ: number;
  baseY: number;
  speed: number;
  amp: number;
  phase: number;
  mode: 'sway' | 'bob' | 'pulse';
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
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
  crumbleState: 'idle' | 'shaking' | 'fallen';
  crumbleTimer: number;
  crumbleDustTimer: number;
  crackMat?: THREE.MeshStandardMaterial;
  bounceSquash: number;
  bounceVelocity: number;
  bounceOffset: number;
  sporeTimer: number;
  phasePopTimer: number;
  phasePopKind: 'on' | 'off';
  conveyorTex?: THREE.Texture;
}

interface BarrelRuntime {
  def: BarrelDef;
  group: THREE.Group;
  cannonMesh: THREE.Group;
  currentDir: THREE.Vector3;
  baseAngleZ: number;
  phase: number;
  occupied: boolean;
  autoFireTimer: number;
  cooldown: number;
  recoil: number;
  arrowMesh: THREE.Mesh;
  aimDots: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseScale: number }>;
}

interface HazardRuntime {
  def: HazardDef;
  group: THREE.Group;
  balls?: THREE.Mesh[];
  column?: THREE.Mesh;
  sawDisc?: THREE.Group;
  pendulumPivot?: THREE.Group;
  sawPos: THREE.Vector3;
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
  private readonly swayingDecor: SwayingDecor[] = [];
  private readonly confetti: ConfettiPiece[] = [];
  private readonly rubblePieces: ConfettiPiece[] = [];
  private sharedDecorGeos: Record<string, THREE.BufferGeometry> = {};
  private sharedDecorMats: Record<string, THREE.Material> = {};

  private activePhase: PhaseColor = 'magenta';
  private goalLocked = false;
  private goalCelebrated = false;
  private goalPortalMat: THREE.MeshBasicMaterial | null = null;
  private goalLockGroup: THREE.Group | null = null;
  private goalRing: THREE.Mesh | null = null;
  private goalVortexRings: THREE.Mesh[] = [];
  private goalVortexDisc: THREE.Mesh | null = null;

  private gemsCollected = 0;
  private totalGems = 0;
  private kiraLetters: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  private starCrystals: [boolean, boolean, boolean] = [false, false, false];
  private activeBarrel: BarrelRuntime | null = null;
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

  private getBiomeSurface(): {
    topTex: THREE.Texture | null;
    sideTex: THREE.Texture | null;
    bridgeTex: THREE.Texture | null;
    bumpTex: THREE.Texture | null;
    topColor: number;
    sideColor: number;
    accentColor: number;
    accentEmissive: number;
  } {
    const t = this.textures;
    switch (this.level.biome) {
      case 'amber_forest':
        return {
          topTex: t?.grassAmber ?? null,
          sideTex: t?.rockAmber ?? null,
          bridgeTex: t?.woodGrain ?? null,
          bumpTex: t?.rockBump ?? null,
          topColor: t ? 0xffffff : 0x6da13e,
          sideColor: t ? 0xffffff : 0x5a3c2b,
          accentColor: 0xffd070,
          accentEmissive: 0xff9424,
        };
      case 'cascade_ruins':
        return {
          topTex: t?.grassMoss ?? null,
          sideTex: t?.stoneMasonry ?? null,
          bridgeTex: t?.stoneMasonry ?? null,
          bumpTex: t?.stoneBump ?? null,
          topColor: t ? 0xffffff : 0x378765,
          sideColor: t ? 0xffffff : 0x5c6e73,
          accentColor: 0x62f5ff,
          accentEmissive: 0x00bcd4,
        };
      case 'twilight_shrine':
        return {
          topTex: t?.twilightRunes ?? null,
          sideTex: t?.cedarLacquer ?? null,
          bridgeTex: t?.cedarLacquer ?? null,
          bumpTex: t?.woodBump ?? null,
          topColor: t ? 0xffffff : 0x3e2a63,
          sideColor: t ? 0xffffff : 0x2e1222,
          accentColor: 0xff70d9,
          accentEmissive: 0xd938b8,
        };
      case 'volcanic_foundry':
        return {
          topTex: t?.ironRivets ?? null,
          sideTex: t?.obsidianMagma ?? null,
          bridgeTex: t?.ironRivets ?? null,
          bumpTex: t?.rockBump ?? null,
          topColor: t ? 0xffffff : 0x3a3940,
          sideColor: t ? 0xffffff : 0x241418,
          accentColor: 0xff7a29,
          accentEmissive: 0xff4500,
        };
      case 'starlight_citadel':
        return {
          topTex: t?.celestialGold ?? null,
          sideTex: t?.celestialGold ?? null,
          bridgeTex: t?.celestialGold ?? null,
          bumpTex: null,
          topColor: t ? 0xffffff : 0xe8e4ff,
          sideColor: t ? 0xd9d4f7 : 0xc5c0eb,
          accentColor: 0xffde70,
          accentEmissive: 0xffb300,
        };
    }
  }

  private cloneRepeatTex(tex: THREE.Texture | null, rx: number, ry: number): THREE.Texture | null {
    if (!tex) return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(Math.max(1, rx), Math.max(1, ry));
    c.needsUpdate = true;
    this.ownedTextures.push(c);
    return c;
  }

  private buildPlatform(def: PlatformDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, 0);

    let mainMat: THREE.MeshStandardMaterial;
    let wireframe: THREE.LineSegments | undefined;
    let conveyorTex: THREE.Texture | undefined;

    if (def.kind === 'one_way') {
      // Sleek distinct thin jump-through bridge deck with bright glowing underside rim!
      const biome = this.getBiomeSurface();
      const deckH = Math.max(0.32, Math.min(0.42, def.size.y));
      const deckGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x, deckH, def.size.z));
      const bTex = this.cloneRepeatTex(biome.bridgeTex, def.size.x / 3.2, 1);
      const deckParams: THREE.MeshStandardMaterialParameters = {
        color: biome.topColor,
        roughness: 0.45,
        metalness: this.level.biome === 'volcanic_foundry' ? 0.6 : 0.15,
      };
      if (bTex) deckParams.map = bTex;
      mainMat = this.trackMat(new THREE.MeshStandardMaterial(deckParams));
      const deck = new THREE.Mesh(deckGeo, mainMat);
      deck.position.y = def.size.y * 0.5 - deckH * 0.5;
      deck.castShadow = true;
      deck.receiveShadow = true;
      root.add(deck);

      // Glowing underside rim signals "you can jump UP through this platform!"
      const rimGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x + 0.08, 0.1, def.size.z + 0.08));
      const rimMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: biome.accentColor,
          emissive: biome.accentEmissive,
          emissiveIntensity: 1.25,
          roughness: 0.2,
        })
      );
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.y = def.size.y * 0.5 - deckH - 0.03;
      root.add(rim);

      // Small endcap brackets
      const capGeo = this.trackGeo(new THREE.BoxGeometry(0.28, deckH + 0.18, def.size.z + 0.14));
      const capMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x262028, roughness: 0.4, metalness: 0.65 })
      );
      for (const sx of [-1, 1]) {
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(sx * (def.size.x * 0.5 - 0.08), def.size.y * 0.5 - deckH * 0.5, 0);
        root.add(cap);
      }
    } else if (def.kind === 'bouncy') {
      const capGeo = this.trackGeo(
        new THREE.CylinderGeometry(def.size.x * 0.55, def.size.x * 0.44, def.size.y * 0.65, 22)
      );
      mainMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff5a36,
          emissive: 0xcc2f0c,
          emissiveIntensity: 0.55,
          roughness: 0.28,
        })
      );
      const cap = new THREE.Mesh(capGeo, mainMat);
      cap.position.y = def.size.y * 0.16;
      cap.castShadow = true;
      cap.receiveShadow = true;
      root.add(cap);

      const spotGeo = this.trackGeo(new THREE.CylinderGeometry(def.size.x * 0.24, def.size.x * 0.26, 0.08, 16));
      const spotMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff3d1,
          emissive: 0xffc857,
          emissiveIntensity: 0.9,
          roughness: 0.26,
        })
      );
      const spot = new THREE.Mesh(spotGeo, spotMat);
      spot.position.y = def.size.y * 0.5;
      root.add(spot);

      const stemGeo = this.trackGeo(
        new THREE.CylinderGeometry(def.size.x * 0.24, def.size.x * 0.32, def.size.y * 0.78, 16)
      );
      const stemMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf4e3c8, roughness: 0.75 }));
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = -def.size.y * 0.24;
      root.add(stem);
    } else if (def.kind === 'phase_magenta' || def.kind === 'phase_cyan') {
      const isMagenta = def.kind === 'phase_magenta';
      const color = isMagenta ? 0xff40d4 : 0x1bf2ff;
      const geo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      mainMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 1.15,
          roughness: 0.18,
          metalness: 0.25,
          transparent: true,
          opacity: 0.94,
        })
      );
      const mesh = new THREE.Mesh(geo, mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);

      const edges = this.trackGeo(new THREE.EdgesGeometry(geo));
      const lineMat = this.trackMat(
        new THREE.LineBasicMaterial({ color: isMagenta ? 0xffc4f2 : 0xc4fbff, transparent: true, opacity: 1 })
      );
      wireframe = new THREE.LineSegments(edges, lineMat);
      root.add(wireframe);
    } else if (def.kind === 'wall_jump') {
      const geo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      const wTex = this.cloneRepeatTex(this.textures?.wallJump ?? null, 1, def.size.y / 3.5);
      const wallParams: THREE.MeshStandardMaterialParameters = {
        color: this.textures ? 0xffffff : 0x3b4a5e,
        emissive: 0x3a2610,
        emissiveIntensity: 0.18,
        roughness: 0.55,
        metalness: 0.22,
      };
      if (wTex) wallParams.map = wTex;
      mainMat = this.trackMat(new THREE.MeshStandardMaterial(wallParams));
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
        conveyorTex.repeat.set(Math.max(1, def.size.x / 3.2), 1);
        conveyorTex.needsUpdate = true;
        this.ownedTextures.push(conveyorTex);
      }
      const convParams: THREE.MeshStandardMaterialParameters = {
        color: conveyorTex ? 0xffffff : 0x30343f,
        emissive: 0x382000,
        emissiveIntensity: 0.22,
        roughness: 0.45,
        metalness: 0.55,
      };
      if (conveyorTex) convParams.map = conveyorTex;
      mainMat = this.trackMat(new THREE.MeshStandardMaterial(convParams));
      const mesh = new THREE.Mesh(geo, mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);

      // Steel roller drums at both ends
      const rollerGeo = this.trackGeo(new THREE.CylinderGeometry(def.size.y * 0.48, def.size.y * 0.48, def.size.z + 0.12, 14));
      rollerGeo.rotateX(Math.PI * 0.5);
      const rollerMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.35, metalness: 0.72 })
      );
      for (const sx of [-1, 1]) {
        const roller = new THREE.Mesh(rollerGeo, rollerMat);
        roller.position.set(sx * def.size.x * 0.5, 0, 0);
        root.add(roller);
      }
    } else if (def.kind === 'crumbling') {
      const geo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      const crumbleParams: THREE.MeshStandardMaterialParameters = {
        color: 0xd4a373,
        emissive: 0x6b2f08,
        emissiveIntensity: 0.24,
        roughness: 0.82,
      };
      if (this.textures?.stoneMasonry) crumbleParams.map = this.textures.stoneMasonry;
      mainMat = this.trackMat(new THREE.MeshStandardMaterial(crumbleParams));
      const mesh = new THREE.Mesh(geo, mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);

      const trimGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x + 0.1, 0.14, def.size.z + 0.1));
      const trimMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffc857,
          emissive: 0xff8c1a,
          emissiveIntensity: 0.65,
          roughness: 0.4,
        })
      );
      const trim = new THREE.Mesh(trimGeo, trimMat);
      trim.position.y = def.size.y * 0.5 - 0.04;
      root.add(trim);

      // Glowing amber-red crack strips across top & front face (pulse vividly while shaking!)
      const crackMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff6b2e,
          emissive: 0xff2b0a,
          emissiveIntensity: 0.2,
          transparent: true,
          opacity: 0.22,
          roughness: 0.2,
        })
      );
      const crackCount = Math.max(2, Math.floor(def.size.x / 1.4));
      for (let i = 0; i < crackCount; i++) {
        const cx = ((i + 0.5) / crackCount - 0.5) * (def.size.x * 0.82);
        const topCrackGeo = this.trackGeo(new THREE.BoxGeometry(0.11, 0.05, def.size.z * 0.72));
        const topCrack = new THREE.Mesh(topCrackGeo, crackMat);
        topCrack.position.set(cx, def.size.y * 0.5 + 0.015, 0);
        topCrack.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.42;
        root.add(topCrack);

        const frontCrackGeo = this.trackGeo(new THREE.BoxGeometry(0.09, def.size.y * 0.86, 0.06));
        const frontCrack = new THREE.Mesh(frontCrackGeo, crackMat);
        frontCrack.position.set(cx, 0, def.size.z * 0.5 + 0.02);
        frontCrack.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.34;
        root.add(frontCrack);
      }
      root.userData.crackMat = crackMat;
    } else {
      // Sculpted 3D Solid / Moving Platform: beveled overhanging top cap + richly textured cliff/masonry body!
      const biome = this.getBiomeSurface();
      const sideTex = this.cloneRepeatTex(biome.sideTex, def.size.x / 4.2, Math.max(1, def.size.y / 3.2));
      const topTex = this.cloneRepeatTex(biome.topTex, def.size.x / 3.8, 1);
      const bodyGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x, def.size.y, def.size.z));
      const bodyParams: THREE.MeshStandardMaterialParameters = {
        color: biome.sideColor,
        roughness: this.level.biome === 'starlight_citadel' ? 0.34 : 0.72,
        metalness:
          this.level.biome === 'volcanic_foundry'
            ? 0.38
            : this.level.biome === 'starlight_citadel'
              ? 0.25
              : 0.05,
      };
      if (sideTex) bodyParams.map = sideTex;
      if (biome.bumpTex) {
        bodyParams.bumpMap = biome.bumpTex;
        bodyParams.bumpScale = 0.12;
      }
      mainMat = this.trackMat(new THREE.MeshStandardMaterial(bodyParams));
      const body = new THREE.Mesh(bodyGeo, mainMat);
      body.castShadow = true;
      body.receiveShadow = true;
      root.add(body);

      const capH = Math.min(0.36, def.size.y * 0.36);
      const capGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x + 0.16, capH, def.size.z + 0.16));
      const capParams: THREE.MeshStandardMaterialParameters = {
        color: biome.topColor,
        roughness: this.level.biome === 'starlight_citadel' ? 0.28 : 0.58,
        metalness: this.level.biome === 'starlight_citadel' ? 0.32 : 0.05,
      };
      if (topTex) capParams.map = topTex;
      const capMat = this.trackMat(new THREE.MeshStandardMaterial(capParams));
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = def.size.y * 0.5 - capH * 0.35;
      cap.castShadow = true;
      cap.receiveShadow = true;
      root.add(cap);

      // Subtle glowing trim strip under overhang on moving/twilight/volcanic/starlight platforms
      if (def.kind === 'moving' || this.level.biome === 'twilight_shrine' || this.level.biome === 'starlight_citadel') {
        const trimGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x + 0.08, 0.09, def.size.z + 0.08));
        const trimMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: def.kind === 'moving' ? 0xffd76a : biome.accentColor,
            emissive: def.kind === 'moving' ? 0xff9800 : biome.accentEmissive,
            emissiveIntensity: def.kind === 'moving' ? 1.15 : 0.65,
            roughness: 0.25,
          })
        );
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.y = def.size.y * 0.5 - capH * 0.85;
        root.add(trim);
      }

      if (def.kind === 'moving') {
        const underGeo = this.trackGeo(new THREE.BoxGeometry(def.size.x * 0.68, 0.16, def.size.z * 0.68));
        const underMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffe070,
            emissive: 0xffa000,
            emissiveIntensity: 1.25,
            roughness: 0.25,
          })
        );
        const under = new THREE.Mesh(underGeo, underMat);
        under.position.y = -def.size.y * 0.5 - 0.06;
        root.add(under);
      }

      // Living Biome Platform Decor along back edge (z = -1.25) or very low front rim (z = +1.35)
      if (def.size.x >= 2.2) {
        this.attachBiomePlatformDecor(root, def);
      }
    }

    const crackMat = root.userData.crackMat as THREE.MeshStandardMaterial | undefined;
    this.group.add(root);
    this.platforms.push({
      def,
      mesh: root,
      material: mainMat,
      wireframe,
      center: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      prevCenter: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      phase: 0,
      solid: true,
      crumbleState: 'idle',
      crumbleTimer: 0,
      crumbleDustTimer: 0,
      crackMat,
      bounceSquash: 0,
      bounceVelocity: 0,
      bounceOffset: 0,
      sporeTimer: 0,
      phasePopTimer: 0,
      phasePopKind: 'on',
      conveyorTex,
    });
  }

  private getDecorGeo(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
    if (!this.sharedDecorGeos[key]) {
      this.sharedDecorGeos[key] = this.trackGeo(factory());
    }
    return this.sharedDecorGeos[key];
  }

  private getDecorMat(key: string, factory: () => THREE.Material): THREE.Material {
    if (!this.sharedDecorMats[key]) {
      this.sharedDecorMats[key] = this.trackMat(factory());
    }
    return this.sharedDecorMats[key];
  }

  private attachBiomePlatformDecor(root: THREE.Group, def: PlatformDef): void {
    const topY = def.size.y * 0.5;
    const backZ = -Math.min(1.25, def.size.z * 0.42);
    const frontZ = Math.min(1.35, def.size.z * 0.45);
    const count = Math.min(7, Math.max(2, Math.floor(def.size.x / 2.2)));
    const span = Math.max(0.5, def.size.x - 1.1);

    const deterministicHash = (i: number): number => {
      const s = Math.sin(def.pos.x * 12.9898 + def.pos.y * 78.233 + i * 37.719) * 43758.5453;
      return s - Math.floor(s);
    };

    switch (this.level.biome) {
      case 'amber_forest': {
        const bladeGeo = this.getDecorGeo('w1_blade', () => new THREE.ConeGeometry(0.11, 0.52, 5));
        const bladeMat = this.getDecorMat('w1_grass', () =>
          new THREE.MeshStandardMaterial({ color: 0x67b83f, roughness: 0.72 })
        );
        const flowerGeo = this.getDecorGeo('w1_flower', () => new THREE.OctahedronGeometry(0.13, 0));
        const flowerMat = this.getDecorMat('w1_flower_mat', () =>
          new THREE.MeshStandardMaterial({
            color: 0xffd76a,
            emissive: 0xff981a,
            emissiveIntensity: 1.25,
            roughness: 0.25,
          })
        );
        for (let i = 0; i < count; i++) {
          const r = deterministicHash(i);
          const x = count === 1 ? 0 : (i / (count - 1) - 0.5) * span + (r - 0.5) * 0.5;
          const tuft = new THREE.Group();
          const useFront = r > 0.72;
          tuft.position.set(x, topY, useFront ? frontZ : backZ);
          const s = useFront ? 0.52 : 0.8 + r * 0.35;
          tuft.scale.setScalar(s);

          for (let b = -1; b <= 1; b++) {
            const blade = new THREE.Mesh(bladeGeo, bladeMat);
            blade.position.set(b * 0.14, 0.24, b * 0.04);
            blade.rotation.z = -b * 0.28;
            tuft.add(blade);
          }
          if (!useFront && r > 0.28) {
            const bloom = new THREE.Mesh(flowerGeo, flowerMat);
            bloom.position.set(0, 0.56, 0.06);
            tuft.add(bloom);
          }
          root.add(tuft);
          this.swayingDecor.push({
            obj: tuft,
            baseRotZ: 0,
            baseY: topY,
            speed: 2.2 + r * 1.1,
            amp: 0.1,
            phase: r * Math.PI * 2,
            mode: 'sway',
          });
        }
        break;
      }
      case 'cascade_ruins': {
        const vineGeo = this.getDecorGeo('w2_vine', () => new THREE.BoxGeometry(0.11, 0.85, 0.08));
        const vineMat = this.getDecorMat('w2_vine_mat', () =>
          new THREE.MeshStandardMaterial({ color: 0x2d8a64, roughness: 0.8 })
        );
        const cryGeo = this.getDecorGeo('w2_crystal', () => {
          const g = new THREE.OctahedronGeometry(0.18, 0);
          g.scale(0.7, 1.55, 0.7);
          return g;
        });
        const cryMat = this.getDecorMat('w2_crystal_mat', () =>
          new THREE.MeshStandardMaterial({
            color: 0x76faff,
            emissive: 0x00cce6,
            emissiveIntensity: 1.4,
            roughness: 0.12,
          })
        );
        for (let i = 0; i < count; i++) {
          const r = deterministicHash(i);
          const x = count === 1 ? 0 : (i / (count - 1) - 0.5) * span;
          // Hanging mossy vine drape on front rim edge (below topY so sightlines stay 100% clear)
          if (r > 0.35) {
            const vine = new THREE.Mesh(vineGeo, vineMat);
            const lenScale = 0.55 + r * 0.75;
            vine.scale.set(1, lenScale, 1);
            vine.position.set(x, topY - 0.42 * lenScale - 0.04, frontZ + 0.06);
            root.add(vine);
            this.swayingDecor.push({
              obj: vine,
              baseRotZ: 0,
              baseY: vine.position.y,
              speed: 1.8 + r,
              amp: 0.08,
              phase: r * Math.PI * 2,
              mode: 'sway',
            });
          }
          // Glowing aqua crystal cluster on back rim
          if (r < 0.72) {
            const cluster = new THREE.Group();
            cluster.position.set(x, topY + 0.05, backZ);
            const c1 = new THREE.Mesh(cryGeo, cryMat);
            c1.position.y = 0.24;
            c1.rotation.z = (r - 0.5) * 0.35;
            cluster.add(c1);
            const c2 = new THREE.Mesh(cryGeo, cryMat);
            c2.scale.setScalar(0.65);
            c2.position.set(0.16, 0.15, 0.06);
            c2.rotation.z = -0.45;
            cluster.add(c2);
            root.add(cluster);
            this.swayingDecor.push({
              obj: cluster,
              baseRotZ: 0,
              baseY: topY + 0.05,
              speed: 2.8 + r,
              amp: 0.06,
              phase: r * Math.PI * 2,
              mode: 'pulse',
            });
          }
        }
        break;
      }
      case 'twilight_shrine': {
        const twigGeo = this.getDecorGeo('w3_twig', () => new THREE.CylinderGeometry(0.04, 0.06, 0.65, 5));
        const twigMat = this.getDecorMat('w3_twig_mat', () =>
          new THREE.MeshStandardMaterial({ color: 0x3b1f2e, roughness: 0.8 })
        );
        const blossomGeo = this.getDecorGeo('w3_blossom', () => new THREE.DodecahedronGeometry(0.18, 0));
        const blossomMat = this.getDecorMat('w3_blossom_mat', () =>
          new THREE.MeshStandardMaterial({
            color: 0xffa6e8,
            emissive: 0xd94cb8,
            emissiveIntensity: 0.9,
            roughness: 0.35,
          })
        );
        const lampGeo = this.getDecorGeo('w3_lamp', () => new THREE.BoxGeometry(0.24, 0.32, 0.24));
        const lampMat = this.getDecorMat('w3_lamp_mat', () =>
          new THREE.MeshStandardMaterial({
            color: 0xffe4f5,
            emissive: 0xff5fd2,
            emissiveIntensity: 1.5,
            roughness: 0.22,
          })
        );
        for (let i = 0; i < count; i++) {
          const r = deterministicHash(i);
          const x = count === 1 ? 0 : (i / (count - 1) - 0.5) * span;
          if (i % 2 === 0) {
            const sprig = new THREE.Group();
            sprig.position.set(x, topY, backZ);
            const twig = new THREE.Mesh(twigGeo, twigMat);
            twig.position.y = 0.28;
            twig.rotation.z = (r - 0.5) * 0.4;
            sprig.add(twig);
            const b1 = new THREE.Mesh(blossomGeo, blossomMat);
            b1.position.set(0.05, 0.6, 0);
            const b2 = new THREE.Mesh(blossomGeo, blossomMat);
            b2.scale.setScalar(0.72);
            b2.position.set(-0.14, 0.48, 0.08);
            sprig.add(b1, b2);
            root.add(sprig);
            this.swayingDecor.push({
              obj: sprig,
              baseRotZ: 0,
              baseY: topY,
              speed: 1.9 + r * 0.8,
              amp: 0.09,
              phase: r * Math.PI * 2,
              mode: 'sway',
            });
          } else {
            const lamp = new THREE.Group();
            lamp.position.set(x, topY + 0.16, backZ);
            const post = new THREE.Mesh(twigGeo, twigMat);
            post.scale.set(1.2, 0.55, 1.2);
            post.position.y = 0.02;
            const lantern = new THREE.Mesh(lampGeo, lampMat);
            lantern.position.y = 0.24;
            lamp.add(post, lantern);
            root.add(lamp);
            this.swayingDecor.push({
              obj: lantern,
              baseRotZ: 0,
              baseY: 0.24,
              speed: 2.5 + r,
              amp: 0.04,
              phase: r * Math.PI * 2,
              mode: 'bob',
            });
          }
        }
        break;
      }
      case 'volcanic_foundry': {
        const postGeo = this.getDecorGeo('w4_post', () => new THREE.CylinderGeometry(0.11, 0.14, 0.62, 8));
        const postMat = this.getDecorMat('w4_post_mat', () =>
          new THREE.MeshStandardMaterial({ color: 0x35373f, metalness: 0.78, roughness: 0.35 })
        );
        const capGeo = this.getDecorGeo('w4_cap', () => new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8));
        const capMat = this.getDecorMat('w4_cap_mat', () =>
          new THREE.MeshStandardMaterial({ color: 0xd99b38, metalness: 0.75, roughness: 0.3 })
        );
        const ventGeo = this.getDecorGeo('w4_vent', () => new THREE.BoxGeometry(0.42, 0.1, 0.24));
        const ventMat = this.getDecorMat('w4_vent_mat', () =>
          new THREE.MeshStandardMaterial({
            color: 0xff8a30,
            emissive: 0xff3b00,
            emissiveIntensity: 1.55,
            roughness: 0.25,
          })
        );
        for (let i = 0; i < count; i++) {
          const r = deterministicHash(i);
          const x = count === 1 ? 0 : (i / (count - 1) - 0.5) * span;
          if (i % 2 === 0) {
            const post = new THREE.Group();
            post.position.set(x, topY + 0.3, backZ);
            post.add(new THREE.Mesh(postGeo, postMat));
            const cap = new THREE.Mesh(capGeo, capMat);
            cap.position.y = 0.33;
            post.add(cap);
            root.add(post);
          } else {
            const vent = new THREE.Mesh(ventGeo, ventMat);
            vent.position.set(x, topY + 0.04, r > 0.55 ? frontZ - 0.08 : backZ);
            root.add(vent);
            this.swayingDecor.push({
              obj: vent,
              baseRotZ: 0,
              baseY: vent.position.y,
              speed: 3.4 + r * 1.4,
              amp: 0.08,
              phase: r * Math.PI * 2,
              mode: 'pulse',
            });
          }
        }
        break;
      }
      case 'starlight_citadel': {
        const obGeo = this.getDecorGeo('w5_obelisk', () => new THREE.CylinderGeometry(0.06, 0.15, 0.85, 4));
        const obMat = this.getDecorMat('w5_ob_mat', () =>
          new THREE.MeshStandardMaterial({
            color: 0xffe285,
            emissive: 0x996a00,
            emissiveIntensity: 0.45,
            metalness: 0.8,
            roughness: 0.22,
          })
        );
        const moteGeo = this.getDecorGeo('w5_mote', () => new THREE.OctahedronGeometry(0.11, 0));
        const moteMat = this.getDecorMat('w5_mote_mat', () =>
          new THREE.MeshBasicMaterial({ color: 0xfff3a6 })
        );
        for (let i = 0; i < count; i++) {
          const r = deterministicHash(i);
          const x = count === 1 ? 0 : (i / (count - 1) - 0.5) * span;
          if (i % 2 === 0) {
            const ob = new THREE.Group();
            ob.position.set(x, topY + 0.42, backZ);
            ob.add(new THREE.Mesh(obGeo, obMat));
            const gem = new THREE.Mesh(moteGeo, moteMat);
            gem.position.y = 0.58;
            ob.add(gem);
            root.add(ob);
            this.swayingDecor.push({
              obj: gem,
              baseRotZ: 0,
              baseY: 0.58,
              speed: 2.6 + r,
              amp: 0.07,
              phase: r * Math.PI * 2,
              mode: 'bob',
            });
          } else {
            const mote = new THREE.Mesh(moteGeo, moteMat);
            mote.position.set(x, topY + 0.55 + r * 0.4, backZ);
            root.add(mote);
            this.swayingDecor.push({
              obj: mote,
              baseRotZ: 0,
              baseY: mote.position.y,
              speed: 2.2 + r * 1.3,
              amp: 0.14,
              phase: r * Math.PI * 2,
              mode: 'bob',
            });
          }
        }
        break;
      }
    }
  }

  private buildBarrel(def: BarrelDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, 0);

    const cannonGroup = new THREE.Group();
    // Cylinder aligned along +Y locally so rotating around Z aims cleanly in the 2.5D XY plane!
    const bodyGeo = this.trackGeo(new THREE.CylinderGeometry(0.92, 0.86, 1.85, 20));
    const barrelParams: THREE.MeshStandardMaterialParameters = {
      color: this.textures ? 0xffffff : 0x9c5a2d,
      roughness: 0.58,
      metalness: 0.15,
    };
    if (this.textures?.barrelWood) barrelParams.map = this.textures.barrelWood;
    const bodyMat = this.trackMat(new THREE.MeshStandardMaterial(barrelParams));
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    cannonGroup.add(body);

    const rimColor = def.autoFire ? 0xffeb3b : 0x53f3ff;
    const rimEmissive = def.autoFire ? 0xff9800 : 0x00d8ff;
    const rimGeo = this.trackGeo(new THREE.TorusGeometry(0.92, 0.085, 8, 24));
    rimGeo.rotateX(Math.PI * 0.5);
    const rimMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: rimColor,
        emissive: rimEmissive,
        emissiveIntensity: 1.35,
        roughness: 0.22,
      })
    );
    const rimTop = new THREE.Mesh(rimGeo, rimMat);
    rimTop.position.y = 0.88;
    const rimBot = new THREE.Mesh(rimGeo, rimMat);
    rimBot.position.y = -0.88;
    cannonGroup.add(rimTop, rimBot);

    const arrowGeo = this.trackGeo(new THREE.ConeGeometry(0.46, 0.82, 12));
    const arrowMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: def.autoFire ? 0xffe57f : 0x9df7ff,
        emissive: def.autoFire ? 0xffb300 : 0x26e5ff,
        emissiveIntensity: 1.55,
      })
    );
    const arrow = new THREE.Mesh(arrowGeo, arrowMat);
    arrow.position.y = 1.48;
    cannonGroup.add(arrow);

    // DKC Blast Barrel Aim Trajectory Preview: 5 pulsing glowing golden aim dots along local +Y!
    const aimDots: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseScale: number }> = [];
    const dotGeo = this.getDecorGeo('barrel_aim_dot', () => new THREE.SphereGeometry(0.18, 10, 8));
    for (let i = 0; i < 5; i++) {
      const dotMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: i === 4 ? 0xfff3b0 : 0xffd740,
          transparent: true,
          opacity: 0.92 - i * 0.12,
        })
      );
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(0, 2.25 + i * 0.95, 0.18);
      const baseScale = 1.08 - i * 0.13;
      dot.scale.setScalar(baseScale);
      cannonGroup.add(dot);
      aimDots.push({ mesh: dot, mat: dotMat, baseScale });
    }

    // Compute strict 2D XY direction angle relative to +Y
    const dir = new THREE.Vector3(def.targetDir.x, def.targetDir.y, 0);
    if (dir.lengthSq() < 0.0001) dir.set(1, 0.5, 0);
    dir.normalize();
    const angleZ = -Math.atan2(dir.x, dir.y);
    cannonGroup.rotation.z = angleZ;

    root.add(cannonGroup);
    this.group.add(root);

    this.barrels.push({
      def,
      group: root,
      cannonMesh: cannonGroup,
      currentDir: dir,
      baseAngleZ: angleZ,
      phase: 0,
      occupied: false,
      autoFireTimer: 0,
      cooldown: 0,
      recoil: 0,
      arrowMesh: arrow,
      aimDots,
    });
  }

  private buildHazard(def: HazardDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, 0);

    if (def.kind === 'saw_blade') {
      const radius = def.radius ?? 1.35;
      const sawDisc = new THREE.Group();

      // Main gleaming serrated disc facing camera (+Z)
      const discGeo = this.trackGeo(new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.16, 28));
      discGeo.rotateX(Math.PI * 0.5);
      const discParams: THREE.MeshStandardMaterialParameters = {
        color: this.textures ? 0xffffff : 0xcbd5e1,
        roughness: 0.24,
        metalness: 0.85,
      };
      if (this.textures?.sawBlade) discParams.map = this.textures.sawBlade;
      const discMat = this.trackMat(new THREE.MeshStandardMaterial(discParams));
      const disc = new THREE.Mesh(discGeo, discMat);
      sawDisc.add(disc);

      // Physical extruded saw teeth around circumference
      const teethCount = 14;
      const toothGeo = this.trackGeo(new THREE.ConeGeometry(radius * 0.17, radius * 0.34, 4));
      const toothMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          emissive: 0x3b0f14,
          emissiveIntensity: 0.35,
          roughness: 0.22,
          metalness: 0.9,
        })
      );
      for (let i = 0; i < teethCount; i++) {
        const a = (i / teethCount) * Math.PI * 2;
        const tooth = new THREE.Mesh(toothGeo, toothMat);
        tooth.position.set(Math.cos(a) * (radius * 0.94), Math.sin(a) * (radius * 0.94), 0);
        tooth.rotation.z = a - Math.PI * 0.5;
        sawDisc.add(tooth);
      }

      // Glowing warning core hub (blooms!)
      const hubGeo = this.trackGeo(new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, 0.28, 16));
      hubGeo.rotateX(Math.PI * 0.5);
      const hubMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff4040,
          emissive: 0xff1e1e,
          emissiveIntensity: 1.5,
          roughness: 0.2,
          metalness: 0.3,
        })
      );
      sawDisc.add(new THREE.Mesh(hubGeo, hubMat));

      if (def.swingLength && def.swingLength > 0.2) {
        // Swinging pendulum chain anchored at def.pos
        const pivot = new THREE.Group();
        const anchorGeo = this.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.45, 12));
        anchorGeo.rotateX(Math.PI * 0.5);
        const anchorMat = this.trackMat(
          new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.8, roughness: 0.35 })
        );
        root.add(new THREE.Mesh(anchorGeo, anchorMat));

        const linkCount = Math.max(3, Math.round(def.swingLength / 0.72));
        const linkGeo = this.trackGeo(new THREE.BoxGeometry(0.16, 0.62, 0.16));
        const linkMat = this.trackMat(
          new THREE.MeshStandardMaterial({ color: 0x3f4652, metalness: 0.82, roughness: 0.35 })
        );
        for (let i = 0; i < linkCount; i++) {
          const link = new THREE.Mesh(linkGeo, linkMat);
          link.position.y = -((i + 0.5) / linkCount) * def.swingLength;
          pivot.add(link);
        }
        sawDisc.position.y = -def.swingLength;
        pivot.add(sawDisc);
        root.add(pivot);
        this.group.add(root);

        this.hazards.push({
          def,
          group: root,
          sawDisc,
          pendulumPivot: pivot,
          sawPos: new THREE.Vector3(def.pos.x, def.pos.y - def.swingLength, 0),
          active: true,
          phase: Math.random() * Math.PI * 2,
        });
      } else {
        // Rail-mounted patrolling saw blade
        if (def.moveOffset && (Math.abs(def.moveOffset.x) > 0.1 || Math.abs(def.moveOffset.y) > 0.1)) {
          const ox = def.moveOffset.x;
          const oy = def.moveOffset.y;
          const len = Math.hypot(ox, oy);
          const railGeo = this.trackGeo(new THREE.BoxGeometry(len, 0.22, 0.26));
          const railMat = this.trackMat(
            new THREE.MeshStandardMaterial({ color: 0x1e222b, metalness: 0.75, roughness: 0.42 })
          );
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.position.set(ox * 0.5, oy * 0.5, -0.18);
          rail.rotation.z = Math.atan2(oy, ox);
          root.add(rail);

          // Glowing rail end stops
          const stopGeo = this.trackGeo(new THREE.SphereGeometry(0.22, 10, 8));
          const stopMat = this.trackMat(
            new THREE.MeshStandardMaterial({ color: 0xffb74d, emissive: 0xff6d00, emissiveIntensity: 1.0 })
          );
          const s1 = new THREE.Mesh(stopGeo, stopMat);
          s1.position.set(0, 0, -0.18);
          const s2 = new THREE.Mesh(stopGeo, stopMat);
          s2.position.set(ox, oy, -0.18);
          root.add(s1, s2);
        }

        root.add(sawDisc);
        this.group.add(root);
        this.hazards.push({
          def,
          group: root,
          sawDisc,
          sawPos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
          active: true,
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (def.kind === 'fire_bar') {
      const hubGeo = this.trackGeo(new THREE.CylinderGeometry(0.48, 0.56, 0.65, 14));
      hubGeo.rotateX(Math.PI * 0.5);
      const hubMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x2b2024, roughness: 0.4, metalness: 0.68 })
      );
      root.add(new THREE.Mesh(hubGeo, hubMat));

      const balls: THREE.Mesh[] = [];
      const radius = def.radius ?? 3.6;
      const count = Math.max(4, Math.round(radius / 0.72));
      const ballGeo = this.trackGeo(new THREE.SphereGeometry(0.36, 12, 10));
      const ballMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffd54f,
          emissive: 0xff3d00,
          emissiveIntensity: 1.65,
          roughness: 0.18,
        })
      );
      for (let i = 1; i <= count; i++) {
        const b = new THREE.Mesh(ballGeo, ballMat);
        b.position.set((i / count) * radius, 0, 0);
        root.add(b);
        balls.push(b);
      }
      this.group.add(root);
      this.hazards.push({
        def,
        group: root,
        balls,
        sawPos: new THREE.Vector3(),
        active: true,
        phase: Math.random() * Math.PI * 2,
      });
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
          emissiveIntensity: 1.65,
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
      this.hazards.push({
        def,
        group: root,
        column: col,
        sawPos: new THREE.Vector3(),
        active: false,
        phase: 0,
      });
    } else {
      // spike_strip
      const sx = def.size?.x ?? 2.6;
      const sz = def.size?.z ?? 2.4;
      const baseGeo = this.trackGeo(new THREE.BoxGeometry(sx, 0.16, sz));
      const baseMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.45, metalness: 0.65 })
      );
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = 0.08;
      root.add(base);

      const spikeGeo = this.trackGeo(new THREE.ConeGeometry(0.19, 0.68, 6));
      const spikeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff2e44,
          emissive: 0xb71c1c,
          emissiveIntensity: 0.75,
          roughness: 0.24,
          metalness: 0.72,
        })
      );
      const nx = Math.max(2, Math.floor(sx / 0.55));
      for (let ix = 0; ix < nx; ix++) {
        const sp = new THREE.Mesh(spikeGeo, spikeMat);
        sp.position.set(((ix + 0.5) / nx - 0.5) * (sx - 0.2), 0.5, 0);
        root.add(sp);
      }
      this.group.add(root);
      this.hazards.push({
        def,
        group: root,
        sawPos: new THREE.Vector3(),
        active: true,
        phase: 0,
      });
    }
  }

  private buildCollectible(def: CollectibleDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, 0);

    if (def.kind === 'gem') {
      const geo = this.trackGeo(new THREE.OctahedronGeometry(0.32, 0));
      geo.scale(0.85, 1.25, 0.85);
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffde59,
          emissive: 0xff9f00,
          emissiveIntensity: 1.05,
          roughness: 0.12,
          metalness: 0.6,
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
      ctx.strokeStyle = '#fff3b8';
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

      const boxGeo = this.trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.36));
      const boxMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: lTex,
          emissive: 0xffb300,
          emissiveIntensity: 0.72,
          roughness: 0.2,
          metalness: 0.55,
        })
      );
      root.add(new THREE.Mesh(boxGeo, boxMat));

      const haloGeo = this.trackGeo(new THREE.TorusGeometry(0.74, 0.05, 8, 24));
      const haloMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe57f }));
      root.add(new THREE.Mesh(haloGeo, haloMat));
    } else if (def.kind === 'star_crystal') {
      const crystalGeo = this.trackGeo(new THREE.OctahedronGeometry(0.68, 0));
      crystalGeo.scale(0.85, 1.38, 0.85);
      const crystalMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x62f8ff,
          emissive: 0x00d0ff,
          emissiveIntensity: 1.5,
          roughness: 0.08,
          metalness: 0.4,
          transparent: true,
          opacity: 0.94,
        })
      );
      root.add(new THREE.Mesh(crystalGeo, crystalMat));

      const ringGeo = this.trackGeo(new THREE.TorusGeometry(0.94, 0.055, 8, 26));
      const ringMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe57f }));
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.3;
      root.add(ring);
    } else if (def.kind === 'shield_mask') {
      const faceGeo = this.trackGeo(new THREE.SphereGeometry(0.42, 14, 12));
      faceGeo.scale(0.95, 1.05, 0.45);
      const faceMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff8ee,
          emissive: 0xffab40,
          emissiveIntensity: 0.65,
          roughness: 0.22,
        })
      );
      root.add(new THREE.Mesh(faceGeo, faceMat));

      const earGeo = this.trackGeo(new THREE.ConeGeometry(0.16, 0.42, 4));
      const earMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xe53935, emissive: 0xc62828, emissiveIntensity: 0.75 })
      );
      for (const sx of [-0.24, 0.24]) {
        const ear = new THREE.Mesh(earGeo, earMat);
        ear.position.set(sx, 0.46, 0);
        ear.rotation.z = sx > 0 ? -0.2 : 0.2;
        root.add(ear);
      }

      const ringGeo = this.trackGeo(new THREE.TorusGeometry(0.7, 0.045, 8, 24));
      const ringMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x53f3ff }));
      root.add(new THREE.Mesh(ringGeo, ringMat));
    } else {
      const hMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff4d6d,
          emissive: 0xe61c4a,
          emissiveIntensity: 1.05,
          roughness: 0.18,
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
      basePos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      pos: new THREE.Vector3(def.pos.x, def.pos.y, 0),
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  private buildCheckpoint(def: CheckpointDef): void {
    const root = new THREE.Group();
    root.position.set(def.pos.x, def.pos.y, 0);

    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 2.3, 8));
    const postMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.8 }));
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.y = 1.15;
    root.add(post);

    const armGeo = this.trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.22));
    const armMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.55 }));
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.set(0.25, 2.25, 0);
    root.add(arm);

    const lanternGeo = this.trackGeo(new THREE.SphereGeometry(0.32, 12, 10));
    lanternGeo.scale(1, 1.32, 1);
    const lanternMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd8cfc2,
        emissive: 0x4a3b2a,
        emissiveIntensity: 0.22,
        roughness: 0.3,
      })
    );
    const lantern = new THREE.Mesh(lanternGeo, lanternMat);
    lantern.position.set(0.56, 1.82, 0);
    root.add(lantern);

    const haloGeo = this.trackGeo(new THREE.RingGeometry(0.45, 0.58, 20));
    const haloMat = this.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xffd54f, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(0.56, 1.82, 0);
    halo.visible = false;
    root.add(halo);

    this.group.add(root);
    this.checkpoints.push({ def, group: root, lanternMat, halo, activated: false });
  }

  private buildGoalTorii(goalPos: Vec3): void {
    const root = new THREE.Group();
    root.position.set(goalPos.x, goalPos.y, 0);

    const vermilion = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd92626,
        emissive: 0x4f0a0a,
        emissiveIntensity: 0.22,
        roughness: 0.4,
      })
    );
    const gold = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0xa67400,
        emissiveIntensity: 0.55,
        roughness: 0.24,
        metalness: 0.72,
      })
    );
    const dark = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1724, roughness: 0.58 }));

    const pillarGeo = this.trackGeo(new THREE.CylinderGeometry(0.32, 0.4, 6.4, 14));
    for (const sx of [-2.55, 2.55]) {
      const p = new THREE.Mesh(pillarGeo, vermilion);
      p.position.set(sx, 3.2, 0);
      p.castShadow = true;
      root.add(p);

      const base = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.48, 0.56, 0.55, 14)), dark);
      base.position.set(sx, 0.27, 0);
      root.add(base);
    }

    const lowerBeam = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(6.8, 0.48, 0.54)), vermilion);
    lowerBeam.position.y = 5.25;
    const upperBeam = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(7.9, 0.64, 0.82)), vermilion);
    upperBeam.position.y = 6.4;
    const crown = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(8.3, 0.26, 0.96)), dark);
    crown.position.y = 6.82;
    const emblem = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.88, 1.05, 0.28)), gold);
    emblem.position.y = 5.82;
    root.add(lowerBeam, upperBeam, crown, emblem);

    const portalMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x53f3ff,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      })
    );
    this.goalPortalMat = portalMat;
    const portal = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(4.5, 5.1)), portalMat);
    portal.position.y = 2.55;
    root.add(portal);

    // Swirling layered energy vortex rings inside the Goal Torii Portal
    const vortexDiscMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x9cfaff,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    const vortexDisc = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(1.75, 28)), vortexDiscMat);
    vortexDisc.position.set(0, 2.65, 0.05);
    this.goalVortexDisc = vortexDisc;
    root.add(vortexDisc);

    this.goalVortexRings = [];
    const vortexColors = [0x53f3ff, 0xffd54f, 0xff6bff];
    const vortexRadii = [1.55, 1.15, 0.72];
    for (let i = 0; i < 3; i++) {
      const vrGeo = this.trackGeo(new THREE.TorusGeometry(vortexRadii[i], 0.065, 8, 28, Math.PI * 1.45));
      const vrMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: vortexColors[i],
          transparent: true,
          opacity: 0.85 - i * 0.1,
        })
      );
      const vr = new THREE.Mesh(vrGeo, vrMat);
      vr.position.set(0, 2.65, 0.08 + i * 0.04);
      root.add(vr);
      this.goalVortexRings.push(vr);
    }

    const ringGeo = this.trackGeo(new THREE.TorusGeometry(1.85, 0.085, 10, 32));
    const ring = new THREE.Mesh(ringGeo, gold);
    ring.position.y = 2.65;
    this.goalRing = ring;
    root.add(ring);

    const lockGroup = new THREE.Group();
    const barGeo = this.trackGeo(new THREE.BoxGeometry(0.22, 5.1, 0.22));
    const lockMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a1426,
        emissive: 0xff1744,
        emissiveIntensity: 1.3,
        roughness: 0.28,
      })
    );
    for (const bx of [-1.25, 0, 1.25]) {
      const bar = new THREE.Mesh(barGeo, lockMat);
      bar.position.set(bx, 2.55, 0);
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
        pos: { x: p.center.x, y: p.center.y, z: 0 },
        deltaPos: {
          x: p.center.x - p.prevCenter.x,
          y: p.center.y - p.prevCenter.y,
          z: 0,
        },
        solid: p.solid,
      });
    }
    return out;
  }

  public setPhase(phase: PhaseColor): void {
    const changed = this.activePhase !== phase;
    this.activePhase = phase;
    for (const p of this.platforms) {
      if (p.def.kind !== 'phase_magenta' && p.def.kind !== 'phase_cyan') continue;
      const matches =
        (p.def.kind === 'phase_magenta' && phase === 'magenta') ||
        (p.def.kind === 'phase_cyan' && phase === 'cyan');
      const toggled = p.solid !== matches || changed;
      p.solid = matches;
      if (toggled) {
        p.phasePopTimer = 1.0;
        p.phasePopKind = matches ? 'on' : 'off';
      }
      p.material.opacity = matches ? 0.94 : 0.14;
      p.material.emissiveIntensity = matches ? 1.25 : 0.08;
      if (p.wireframe) {
        const lineMat = p.wireframe.material as THREE.LineBasicMaterial;
        lineMat.opacity = matches ? 1.0 : 0.52;
      }
    }
  }

  public setGoalLocked(locked: boolean): void {
    this.goalLocked = locked;
    if (this.goalLockGroup) this.goalLockGroup.visible = locked;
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

    // 1. Update Platforms
    for (const p of this.platforms) {
      p.prevCenter.copy(p.center);

      if (p.def.kind === 'moving' && p.def.moveOffset) {
        const speed = p.def.moveSpeed ?? 1.25;
        p.phase += dt * speed;
        const t = (Math.sin(p.phase) + 1) * 0.5;
        p.center.set(
          p.def.pos.x + p.def.moveOffset.x * t,
          p.def.pos.y + p.def.moveOffset.y * t,
          0
        );
        p.mesh.position.copy(p.center);
      } else if (p.def.kind === 'conveyor' && p.conveyorTex) {
        const cv = p.def.conveyorVel ?? { x: 4.0, y: 0, z: 0 };
        p.conveyorTex.offset.x -= cv.x * dt * 0.25;
      } else if (p.def.kind === 'bouncy') {
        if (Math.abs(p.bounceOffset) > 0.001 || Math.abs(p.bounceVelocity) > 0.001 || p.bounceSquash > 0.001) {
          // Springy elastic damped harmonic squash-and-bounce!
          const k = 150;
          const damp = 8.5;
          p.bounceVelocity += (-k * p.bounceOffset - damp * p.bounceVelocity) * dt;
          p.bounceOffset += p.bounceVelocity * dt;
          p.bounceSquash = Math.max(0, p.bounceSquash - dt * 3.0);
          const sy = Math.max(0.55, Math.min(1.42, 1 + p.bounceOffset));
          const sx = 1 / Math.sqrt(sy);
          p.mesh.scale.set(sx, sy, sx);
        } else {
          // Subtle living idle breathing pulse
          const breath = Math.sin(time * 2.8 + p.def.pos.x) * 0.03;
          p.mesh.scale.set(1 - breath * 0.5, 1 + breath, 1 - breath * 0.5);
        }
        p.sporeTimer -= dt;
        if (p.sporeTimer <= 0) {
          p.sporeTimer = 1.6 + (Math.abs(Math.sin(p.def.pos.x)) * 0.9);
          this.vfx.emit({
            type: 'sparkle',
            pos: {
              x: p.center.x + (Math.random() - 0.5) * p.def.size.x * 0.7,
              y: p.center.y + p.def.size.y * 0.58,
              z: 0,
            },
            color: 0xffe484,
            scale: 0.36,
          });
        }
      } else if (p.def.kind === 'phase_magenta' || p.def.kind === 'phase_cyan') {
        if (p.phasePopTimer > 0) {
          p.phasePopTimer = Math.max(0, p.phasePopTimer - dt * 4.2);
          const u = 1 - p.phasePopTimer;
          const pop =
            p.phasePopKind === 'on'
              ? 1 + Math.sin(u * Math.PI * 1.45) * 0.16 * p.phasePopTimer
              : 1 - Math.sin(u * Math.PI) * 0.08 * p.phasePopTimer;
          p.mesh.scale.set(pop, pop, pop);
          if (p.solid) {
            p.material.emissiveIntensity = 1.25 + p.phasePopTimer * 1.45;
          }
        } else {
          p.mesh.scale.set(1, 1, 1);
          if (p.solid) {
            p.material.emissiveIntensity = 1.15 + Math.sin(time * 4.5 + p.def.pos.x * 0.6) * 0.25;
            if (p.wireframe) {
              (p.wireframe.material as THREE.LineBasicMaterial).opacity =
                0.85 + Math.sin(time * 5.2 + p.def.pos.x) * 0.15;
            }
          }
        }
      } else if (p.def.kind === 'crumbling') {
        if (p.crumbleState === 'shaking') {
          p.crumbleTimer -= dt;
          const urgency = 1 - Math.max(0, p.crumbleTimer / 0.62);
          const shakeAmp = 0.08 + urgency * 0.12;
          p.mesh.position.set(
            p.center.x + (Math.random() - 0.5) * shakeAmp * 2,
            p.center.y + (Math.random() - 0.5) * shakeAmp * 0.7,
            0
          );
          if (p.crackMat) {
            const pulse = 0.5 + 0.5 * Math.sin(time * (18 + urgency * 24));
            p.crackMat.color.setHex(pulse > 0.5 ? 0xffd166 : 0xff3b1f);
            p.crackMat.emissive.setHex(pulse > 0.5 ? 0xff7a1a : 0xff1100);
            p.crackMat.emissiveIntensity = 1.2 + pulse * 1.5;
            p.crackMat.opacity = 0.78 + pulse * 0.22;
          }
          p.crumbleDustTimer -= dt;
          if (p.crumbleDustTimer <= 0) {
            p.crumbleDustTimer = 0.085;
            this.vfx.emit({
              type: 'dust',
              pos: {
                x: p.center.x + (Math.random() - 0.5) * p.def.size.x * 0.8,
                y: p.center.y - p.def.size.y * 0.45,
                z: 0,
              },
              color: 0xd4a373,
              scale: 0.48,
            });
            this.spawnRubbleChip(p.center.x + (Math.random() - 0.5) * p.def.size.x * 0.75, p.center.y - p.def.size.y * 0.5);
          }
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'fallen';
            p.crumbleTimer = 3.2;
            p.solid = false;
            this.vfx.emit({ type: 'dust', pos: { x: p.center.x, y: p.center.y, z: 0 }, color: 0xd4a373, scale: 1.3 });
            for (let k = 0; k < 6; k++) {
              this.spawnRubbleChip(p.center.x + (Math.random() - 0.5) * p.def.size.x * 0.85, p.center.y);
            }
          }
        } else if (p.crumbleState === 'fallen') {
          p.crumbleTimer -= dt;
          p.mesh.position.y -= dt * 11;
          p.mesh.rotation.z += dt * 1.4;
          p.material.opacity = Math.max(0, (p.crumbleTimer - 2.1) / 1.1);
          p.material.transparent = true;
          if (p.crackMat) p.crackMat.opacity = p.material.opacity * 0.6;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'idle';
            p.solid = true;
            p.mesh.position.copy(p.center);
            p.mesh.rotation.set(0, 0, 0);
            p.material.opacity = 1;
            p.material.transparent = false;
            if (p.crackMat) {
              p.crackMat.emissiveIntensity = 0.2;
              p.crackMat.opacity = 0.22;
            }
            this.vfx.emit({ type: 'sparkle', pos: { x: p.center.x, y: p.center.y + 0.3, z: 0 }, color: 0xffe082, scale: 0.9 });
          }
        }
      }

      if (p.solid && !playerState.inBarrelId) {
        const dx = Math.abs(playerState.pos.x - p.center.x);
        const topY = p.center.y + p.def.size.y * 0.5;
        if (
          dx <= p.def.size.x * 0.5 + 0.38 &&
          Math.abs(playerState.pos.y - topY) <= 0.36 &&
          playerState.vel.y <= 0.5
        ) {
          if (p.def.kind === 'bouncy' && p.bounceSquash < 0.4) {
            p.bounceSquash = 1.0;
            p.bounceOffset = -0.34;
            p.bounceVelocity = 7.8;
            bounceVelY = 21.0;
            this.callbacks.onSfx?.('crate_bounce', 1.25);
            this.callbacks.onRumble?.(0.32, 85);
            this.vfx.emit({ type: 'shockwave', pos: { x: p.center.x, y: topY, z: 0 }, color: 0xffd54f, scale: 0.85 });
            this.vfx.emit({ type: 'sparkle', pos: { x: p.center.x, y: topY + 0.25, z: 0 }, color: 0xfff099, scale: 1.15 });
          } else if (p.def.kind === 'crumbling' && p.crumbleState === 'idle') {
            p.crumbleState = 'shaking';
            p.crumbleTimer = 0.62;
            p.crumbleDustTimer = 0;
            this.callbacks.onSfx?.('tnt_tick', 0.85);
          }
        }
      }
    }
    void this.activePhase;

    // 1b. Living biome surface decor sway/bob/pulse
    for (const d of this.swayingDecor) {
      const wave = Math.sin(time * d.speed + d.phase);
      if (d.mode === 'sway') {
        d.obj.rotation.z = d.baseRotZ + wave * d.amp;
      } else if (d.mode === 'bob') {
        d.obj.position.y = d.baseY + wave * d.amp;
        d.obj.rotation.y += dt * 1.2;
      } else {
        const s = 1 + wave * d.amp;
        d.obj.scale.set(s, s, s);
      }
    }

    // 1c. Falling rubble chips & Torii confetti
    this.updateLoosePieces(this.rubblePieces, dt, -22);
    this.updateLoosePieces(this.confetti, dt, -9.5);

    // 2. Blast Barrels (Strict 2D XY Cannons)
    for (const b of this.barrels) {
      if (b.cooldown > 0) b.cooldown -= dt;
      if (b.recoil > 0) {
        b.recoil = Math.max(0, b.recoil - dt * 5.0);
        const s = 1 + b.recoil * 0.25;
        b.cannonMesh.scale.set(s, 1 / s, s);
      } else {
        b.cannonMesh.scale.set(1, 1, 1);
      }

      // Pulse glowing aim arrow + traveling wave across 5 DKC trajectory aim dots
      b.arrowMesh.position.y = 1.48 + Math.sin(time * 7.5 + b.def.pos.x) * 0.14;
      for (let i = 0; i < b.aimDots.length; i++) {
        const ad = b.aimDots[i];
        const wave = 0.5 + 0.5 * Math.sin(time * 8.5 - i * 0.72);
        const sc = ad.baseScale * (0.78 + wave * 0.42);
        ad.mesh.scale.setScalar(sc);
        ad.mat.opacity = (0.35 + (1 - i * 0.12) * 0.3) + wave * 0.35;
      }

      if (b.def.rotateSpeed) {
        b.phase += dt * b.def.rotateSpeed;
        const range = b.def.aimYawRange ?? [-0.7, 0.7];
        const angleZ = b.baseAngleZ + Math.sin(b.phase) * ((range[1] - range[0]) * 0.5) + (range[0] + range[1]) * 0.5;
        b.cannonMesh.rotation.z = angleZ;
        b.currentDir.set(-Math.sin(angleZ), Math.cos(angleZ), 0).normalize();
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
              z: 0,
            };
            exitBarrel = true;
            enterBarrelId = null;
          }
        } else if (input.jumpPressed || input.spinPressed) {
          this.fireBarrel(b);
          launchVel = {
            x: b.currentDir.x * b.def.launchPower,
            y: b.currentDir.y * b.def.launchPower,
            z: 0,
          };
          exitBarrel = true;
          enterBarrelId = null;
        }
      } else if (!this.activeBarrel && !playerState.inBarrelId && b.cooldown <= 0) {
        const dx = playerState.pos.x - b.group.position.x;
        const dy = playerState.pos.y + 0.75 - b.group.position.y;
        if (dx * dx + dy * dy <= 1.38 * 1.38) {
          b.occupied = true;
          b.autoFireTimer = 0.25;
          this.activeBarrel = b;
          enterBarrelId = b.def.id;
          this.callbacks.onSfx?.('ui_select', 1.2);
          this.callbacks.onRumble?.(0.25, 65);
        }
      }
    }

    // 3. Hazards (Strict 2D XY checks!)
    for (const h of this.hazards) {
      if (h.def.kind === 'saw_blade' && h.sawDisc) {
        const radius = h.def.radius ?? 1.35;
        const speed = h.def.speed ?? 1.8;
        h.sawDisc.rotation.z -= dt * 7.8;
        h.phase += dt * speed;

        if (h.pendulumPivot && h.def.swingLength) {
          const swingAngle = Math.sin(h.phase) * 0.92;
          h.pendulumPivot.rotation.z = swingAngle;
          h.sawPos.set(
            h.def.pos.x + Math.sin(swingAngle) * h.def.swingLength,
            h.def.pos.y - Math.cos(swingAngle) * h.def.swingLength,
            0
          );
        } else if (h.def.moveOffset) {
          const t = (Math.sin(h.phase) + 1) * 0.5;
          const ox = h.def.moveOffset.x * t;
          const oy = h.def.moveOffset.y * t;
          h.sawDisc.position.set(ox, oy, 0);
          h.sawPos.set(h.def.pos.x + ox, h.def.pos.y + oy, 0);
        } else {
          h.sawPos.set(h.def.pos.x, h.def.pos.y, 0);
        }

        if (!playerState.inBarrelId) {
          const dx = playerState.pos.x - h.sawPos.x;
          const dy = playerState.pos.y + 0.78 - h.sawPos.y;
          const hitR = radius * 0.88 + 0.34;
          if (dx * dx + dy * dy <= hitR * hitR) {
            hurt = true;
          }
        }
      } else if (h.def.kind === 'fire_bar' && h.balls) {
        const speed = h.def.speed ?? 1.8;
        h.phase += dt * speed;
        const radius = h.def.radius ?? 3.6;
        const count = h.balls.length;
        for (let i = 0; i < count; i++) {
          const dist = ((i + 1) / count) * radius;
          const bx = Math.cos(h.phase) * dist;
          const by = Math.sin(h.phase) * dist;
          h.balls[i].position.set(bx, by, 0);
          if (!playerState.inBarrelId) {
            const dx = playerState.pos.x - (h.def.pos.x + bx);
            const dy = playerState.pos.y + 0.78 - (h.def.pos.y + by);
            if (dx * dx + dy * dy < 0.72 * 0.72) {
              hurt = true;
            }
          }
        }
      } else if (h.def.kind === 'lava_geyser' && h.column) {
        const period = h.def.period ?? 3.4;
        h.phase = (h.phase + dt) % period;
        const ratio = h.phase / period;
        const warning = ratio > 0.38 && ratio <= 0.52;
        const erupting = ratio > 0.52 && ratio < 0.88;
        h.active = erupting;
        h.column.visible = erupting;
        if (warning && Math.random() < 0.25) {
          this.vfx.emit({
            type: 'sparkle',
            pos: { x: h.def.pos.x + (Math.random() - 0.5) * 0.6, y: h.def.pos.y + 0.5, z: 0 },
            color: 0xffab40,
            scale: 0.48,
          });
        }
        if (erupting) {
          const pulse = 0.9 + Math.sin(time * 24) * 0.12;
          h.column.scale.set(pulse, 1, pulse);
          if (!playerState.inBarrelId) {
            const colH = h.def.size?.y ?? 5.5;
            const dx = Math.abs(playerState.pos.x - h.def.pos.x);
            if (dx < 0.88 && playerState.pos.y < h.def.pos.y + colH && playerState.pos.y + 1.5 > h.def.pos.y) {
              hurt = true;
            }
          }
        }
      } else if (h.def.kind === 'spike_strip' && !playerState.inBarrelId) {
        const sx = h.def.size?.x ?? 2.6;
        if (
          Math.abs(playerState.pos.x - h.def.pos.x) < sx * 0.5 + 0.22 &&
          playerState.pos.y < h.def.pos.y + 0.78 &&
          playerState.pos.y + 1.2 > h.def.pos.y
        ) {
          hurt = true;
        }
      }
    }

    // 4. Collectibles (Strict 2D XY magnetism & pickup)
    for (const c of this.collectibles) {
      if (c.collected) continue;
      c.group.rotation.y += dt * (c.def.kind === 'gem' ? 2.8 : 1.7);
      const bobY = Math.sin(time * 3.0 + c.bobOffset) * 0.18;

      const dx = playerState.pos.x - c.pos.x;
      const dy = playerState.pos.y + 0.82 - c.pos.y;
      const dist = Math.hypot(dx, dy);

      if (c.def.kind === 'gem' && dist < 3.6 && !playerState.inBarrelId) {
        const pull = Math.min(1, dt * 12.0);
        c.pos.x += dx * pull;
        c.pos.y += dy * pull;
        c.group.position.set(c.pos.x, c.pos.y, 0);
      } else {
        c.group.position.set(c.pos.x, c.basePos.y + bobY, 0);
      }

      const pickupR = c.def.kind === 'gem' ? 1.08 : 1.32;
      if (dist <= pickupR) {
        c.collected = true;
        c.group.visible = false;
        const pos = { x: c.pos.x, y: c.pos.y, z: 0 };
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
      const dx = Math.abs(playerState.pos.x - cp.def.pos.x);
      const dy = Math.abs(playerState.pos.y - cp.def.pos.y);
      if (dx < 2.2 && dy < 2.8) {
        cp.activated = true;
        cp.lanternMat.color.setHex(0xfff3d1);
        cp.lanternMat.emissive.setHex(0xffa726);
        cp.lanternMat.emissiveIntensity = 1.65;
        cp.halo.visible = true;
        checkpointActivated = { id: cp.def.id, pos: { x: cp.def.pos.x, y: cp.def.pos.y, z: 0 } };
        this.callbacks.onSfx?.('checkpoint', 1.0);
        this.vfx.emit({
          type: 'sparkle',
          pos: { x: cp.def.pos.x, y: cp.def.pos.y + 1.6, z: 0 },
          color: 0xffd54f,
          scale: 1.3,
        });
      }
    }

    // 6. Goal Torii Portal (layered swirling vortex + celebration confetti)
    if (this.goalRing) {
      this.goalRing.rotation.z += dt * (this.goalLocked ? 0.35 : 1.5);
    }
    if (this.goalVortexRings.length > 0) {
      const spinMult = this.goalLocked ? 0.25 : 1.0;
      for (let i = 0; i < this.goalVortexRings.length; i++) {
        const vr = this.goalVortexRings[i];
        const dir = i % 2 === 0 ? 1 : -1;
        vr.rotation.z += dt * (2.2 + i * 1.15) * dir * spinMult;
        vr.visible = !this.goalLocked;
      }
    }
    if (this.goalVortexDisc) {
      const s = 0.9 + Math.sin(time * 4.5) * 0.1;
      this.goalVortexDisc.scale.set(s, s, 1);
      this.goalVortexDisc.visible = !this.goalLocked;
    }
    if (!this.goalLocked && !playerState.inBarrelId) {
      const dx = Math.abs(playerState.pos.x - this.level.goalPos.x);
      const dy = playerState.pos.y - this.level.goalPos.y;
      if (dx < 2.4 && dy > -1.0 && dy < 5.0) {
        reachedGoal = true;
        if (!this.goalCelebrated) {
          this.goalCelebrated = true;
          this.spawnGoalConfetti(this.level.goalPos);
        }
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

  private spawnRubbleChip(x: number, y: number): void {
    const geo = this.getDecorGeo('rubble_chip', () => new THREE.BoxGeometry(0.19, 0.14, 0.19));
    const mat = this.getDecorMat('rubble_mat', () =>
      new THREE.MeshStandardMaterial({ color: 0xb98555, roughness: 0.85 })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, (Math.random() - 0.5) * 0.9);
    this.group.add(mesh);
    this.rubblePieces.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 2.8, 0.4 + Math.random() * 1.4, (Math.random() - 0.5) * 1.8),
      rotVel: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9),
      life: 0,
      maxLife: 0.85 + Math.random() * 0.35,
    });
  }

  private spawnGoalConfetti(goalPos: Vec3): void {
    const geo = this.getDecorGeo('confetti_piece', () => new THREE.BoxGeometry(0.24, 0.14, 0.04));
    const palette = [0xffd54f, 0xff4d6d, 0x53f3ff, 0xa8ff60, 0xf278ff, 0xffffff];
    for (let i = 0; i < 36; i++) {
      const c = palette[i % palette.length];
      const mat = this.getDecorMat(`confetti_${c}`, () =>
        new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(goalPos.x + (Math.random() - 0.5) * 2.2, goalPos.y + 3.2 + Math.random() * 1.4, (Math.random() - 0.5) * 0.8);
      this.group.add(mesh);
      this.confetti.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 9.5, 4.5 + Math.random() * 7.0, (Math.random() - 0.5) * 3.8),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        life: 0,
        maxLife: 1.9 + Math.random() * 0.8,
      });
    }
    this.vfx.emit({
      type: 'firework',
      pos: { x: goalPos.x, y: goalPos.y + 4.4, z: 0 },
      color: 0xffe066,
      scale: 1.5,
    });
  }

  private updateLoosePieces(list: ConfettiPiece[], dt: number, gravity: number): void {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.group.remove(p.mesh);
        list.splice(i, 1);
        continue;
      }
      p.vel.y += gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      const t = p.life / p.maxLife;
      const sc = t > 0.7 ? Math.max(0.01, (1 - t) / 0.3) : 1;
      p.mesh.scale.setScalar(sc);
    }
  }

  private fireBarrel(b: BarrelRuntime): void {
    b.occupied = false;
    b.cooldown = 0.45;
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
        z: 0,
      },
      color: 0xffd54f,
      scale: 1.25,
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.scene.remove(this.group);
    for (const p of this.rubblePieces) this.group.remove(p.mesh);
    this.rubblePieces.length = 0;
    for (const c of this.confetti) this.group.remove(c.mesh);
    this.confetti.length = 0;
    this.swayingDecor.length = 0;
    this.goalVortexRings.length = 0;
    this.sharedDecorGeos = {};
    this.sharedDecorMats = {};
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.ownedTextures) t.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.ownedTextures.length = 0;
  }
}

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
  | 'shockwave_windup'
  | 'dizzy'
  | 'hurt'
  | 'defeated';

interface WaveProjectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vx: number;
  radius: number;
  life: number;
}

interface FallingEmber {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vy: number;
  life: number;
}

interface BossTheme {
  bodyColor: number;
  accentColor: number;
  accentEmissive: number;
  goldColor: number;
  eyeColor: number;
  waveColor: number;
  tailCount: number;
  scale: number;
  isGolem: boolean;
  bannerColor: string;
  subtitle: string;
}

const BOSS_THEMES: Record<1 | 2 | 3 | 4 | 5, BossTheme> = {
  1: {
    // Kitsune de Corteza — mossy forest beast
    bodyColor: 0x4b3626,
    accentColor: 0x56d956,
    accentEmissive: 0x2ca834,
    goldColor: 0xf4c430,
    eyeColor: 0xfff07c,
    waveColor: 0x55ff6e,
    tailCount: 3,
    scale: 0.92,
    isGolem: false,
    bannerColor: '#7dff8b',
    subtitle: 'Guardián del Bosque',
  },
  2: {
    // Gólem de la Cascada — wet stone temple colossus
    bodyColor: 0x455a64,
    accentColor: 0x4df5ff,
    accentEmissive: 0x00bcd4,
    goldColor: 0xaed9d4,
    eyeColor: 0x80f8ff,
    waveColor: 0x45f0ff,
    tailCount: 0,
    scale: 1.05,
    isGolem: true,
    bannerColor: '#66f3ff',
    subtitle: 'Coloso de las Ruinas',
  },
  3: {
    // Sombra Kitsune — violet phantom fox
    bodyColor: 0x24143b,
    accentColor: 0xf056ff,
    accentEmissive: 0xb828ff,
    goldColor: 0x53f3ff,
    eyeColor: 0xff80ff,
    waveColor: 0xe64cff,
    tailCount: 5,
    scale: 0.96,
    isGolem: false,
    bannerColor: '#f278ff',
    subtitle: 'Espectro del Ocaso',
  },
  4: {
    // Titán de Obsidiana — volcanic juggernaut
    bodyColor: 0x1c1419,
    accentColor: 0xff6d24,
    accentEmissive: 0xff3b00,
    goldColor: 0xffc857,
    eyeColor: 0xffe566,
    waveColor: 0xff5a1a,
    tailCount: 0,
    scale: 1.12,
    isGolem: true,
    bannerColor: '#ff8a4d',
    subtitle: 'Señor de la Forja',
  },
  5: {
    // Lord Kitsunebi — 7-tailed obsidian/crimson final boss!
    bodyColor: 0x17111e,
    accentColor: 0xff2948,
    accentEmissive: 0xd91233,
    goldColor: 0xffd15c,
    eyeColor: 0xffea70,
    waveColor: 0xff4058,
    tailCount: 7,
    scale: 1.16,
    isGolem: false,
    bannerColor: '#ff5252',
    subtitle: 'El Zorro de Obsidiana',
  },
};

export class BossController {
  private readonly scene: THREE.Scene;
  private readonly config: BossConfig;
  private readonly theme: BossTheme;
  private readonly vfx: VfxSystem;
  private readonly callbacks: BossCallbacks;
  private readonly group = new THREE.Group();
  private readonly bodyGroup = new THREE.Group();
  private readonly tails: THREE.Group[] = [];
  private readonly orbsGroup = new THREE.Group();
  private readonly orbMeshes: THREE.Mesh[] = [];
  private readonly dizzyHalo = new THREE.Group();
  private readonly telegraphMark = new THREE.Group();
  private readonly telegraphRing: THREE.Mesh;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly bodyMats: THREE.MeshStandardMaterial[] = [];
  private readonly baseBodyColors: number[] = [];
  private readonly baseBodyEmissives: number[] = [];
  private readonly waves: WaveProjectile[] = [];
  private readonly embers: FallingEmber[] = [];

  private hp: number;
  private readonly maxHp: number;
  private phase = 1;
  private state: BossState = 'inactive';
  private stateTimer = 0;
  private slamsRemaining = 0;
  private active = false;
  private defeated = false;
  private hurtFlashTimer = 0;
  private roarTimer = 0;
  private recoilTilt = 0;
  private invulnTimer = 0;
  private attackCounter = 0;
  private emberSpawnTimer = 0;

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
    const worldId = (config.worldId ?? 5) as 1 | 2 | 3 | 4 | 5;
    this.theme = BOSS_THEMES[worldId] ?? BOSS_THEMES[5];
    this.vfx = vfx;
    this.callbacks = callbacks;
    this.maxHp = config.maxHp;
    this.hp = config.maxHp;
    this.pos = new THREE.Vector3(
      config.arenaCenter.x + config.arenaRadius * 0.45,
      config.arenaCenter.y + 12,
      0
    );

    this.group.name = `Boss-W${worldId}`;
    this.group.position.copy(this.pos);
    this.group.scale.setScalar(this.theme.scale);
    this.group.visible = false;
    this.group.add(this.bodyGroup);

    this.buildModel();

    // Glowing ground charge ring shown during 0.45s attack telegraph windup!
    const trGeo = this.trackGeo(new THREE.RingGeometry(1.4, 2.35, 32));
    trGeo.rotateX(-Math.PI * 0.5);
    const trMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: this.theme.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      })
    );
    this.telegraphRing = new THREE.Mesh(trGeo, trMat);
    this.telegraphRing.position.y = 0.14;
    this.telegraphRing.visible = false;
    this.group.add(this.telegraphRing);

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
    const bodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: this.theme.bodyColor,
        emissive: this.theme.accentEmissive,
        emissiveIntensity: 0.14,
        roughness: this.theme.isGolem ? 0.58 : 0.36,
        metalness: this.theme.isGolem ? 0.35 : 0.5,
      })
    );
    const accentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: this.theme.accentColor,
        emissive: this.theme.accentEmissive,
        emissiveIntensity: 1.25,
        roughness: 0.22,
      })
    );
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: this.theme.goldColor,
        emissive: this.theme.goldColor,
        emissiveIntensity: 0.32,
        roughness: 0.22,
        metalness: 0.78,
      })
    );
    const eyeMat = this.trackMat(new THREE.MeshBasicMaterial({ color: this.theme.eyeColor }));
    this.bodyMats.push(bodyMat, accentMat, goldMat);
    this.baseBodyColors.push(this.theme.bodyColor, this.theme.accentColor, this.theme.goldColor);
    this.baseBodyEmissives.push(this.theme.accentEmissive, this.theme.accentEmissive, this.theme.goldColor);

    const worldId = this.config.worldId ?? 5;

    if (this.theme.isGolem) {
      // Chunky monumental colossus silhouette (Gólem de la Cascada / Titán de Obsidiana)
      const torso = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.6, 2.5, 2.1)), bodyMat);
      torso.position.y = 2.0;
      torso.castShadow = true;
      this.bodyGroup.add(torso);

      const core = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.75, 0)), accentMat);
      core.position.set(0, 2.1, 1.05);
      this.bodyGroup.add(core);

      for (const sx of [-1.75, 1.75]) {
        const shoulder = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(0.85, 0)), bodyMat);
        shoulder.position.set(sx, 2.65, 0);
        this.bodyGroup.add(shoulder);

        const fist = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.95, 1.35, 1.0)), goldMat);
        fist.position.set(sx * 1.15, 1.2, 0.2);
        this.bodyGroup.add(fist);
      }

      const head = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.5, 1.15, 1.3)), bodyMat);
      head.position.set(0, 3.7, 0.2);
      this.bodyGroup.add(head);

      const eyeGeo = this.trackGeo(new THREE.BoxGeometry(0.38, 0.16, 0.14));
      for (const sx of [-0.36, 0.36]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(sx, 3.75, 0.85);
        this.bodyGroup.add(eye);
      }
      const crown = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.68, 0.28, 1.48)), accentMat);
      crown.position.set(0, 4.35, 0.2);
      this.bodyGroup.add(crown);

      if (worldId === 2) {
        // W2 Gólem de la Cascada: glowing waterfall crest fins & rune shoulder tablets
        const finGeo = this.trackGeo(new THREE.BoxGeometry(0.28, 1.55, 0.55));
        for (const sx of [-1.1, 1.1]) {
          const fin = new THREE.Mesh(finGeo, accentMat);
          fin.position.set(sx * 1.65, 3.45, -0.2);
          fin.rotation.z = sx > 0 ? -0.25 : 0.25;
          this.bodyGroup.add(fin);
        }
        const wavePlume = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 0.9, 0.9)), accentMat);
        wavePlume.position.set(0, 4.8, -0.15);
        this.bodyGroup.add(wavePlume);
      } else if (worldId === 4) {
        // W4 Titán de Obsidiana: jagged volcanic shoulder spikes & glowing furnace vents
        const spikeGeo = this.trackGeo(new THREE.ConeGeometry(0.42, 1.65, 5));
        const chimneyGeo = this.trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 1.0, 8));
        for (const sx of [-1.7, 1.7]) {
          const sp = new THREE.Mesh(spikeGeo, accentMat);
          sp.position.set(sx, 3.85, 0.15);
          sp.rotation.z = sx > 0 ? -0.35 : 0.35;
          this.bodyGroup.add(sp);
          const vent = new THREE.Mesh(chimneyGeo, goldMat);
          vent.position.set(sx * 0.65, 3.7, -0.65);
          this.bodyGroup.add(vent);
        }
        const fissure = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.1, 0.18, 0.2)), accentMat);
        fissure.position.set(0, 1.45, 1.02);
        this.bodyGroup.add(fissure);
      }
    } else {
      // Majestic Kitsune Boss silhouette (W1: 3 tails, W3: 5 tails, W5: 7 tails!)
      const torso = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.12, 1.44, 2.7, 14)), bodyMat);
      torso.position.y = 1.9;
      torso.castShadow = true;
      this.bodyGroup.add(torso);

      const core = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.66, 1)), accentMat);
      core.position.set(0, 2.1, 1.12);
      this.bodyGroup.add(core);

      for (const sx of [-1.48, 1.48]) {
        const p = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.62, 12, 10)), goldMat);
        p.scale.set(1.15, 0.78, 1.0);
        p.position.set(sx, 2.9, 0);
        p.rotation.z = sx > 0 ? -0.3 : 0.3;
        this.bodyGroup.add(p);
      }

      const head = new THREE.Group();
      head.position.set(0, 3.78, 0.32);
      const skull = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(1.02, 16, 14)), bodyMat);
      skull.scale.set(1.08, 0.94, 1.15);
      head.add(skull);

      const snout = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.52, 1.28, 8)), bodyMat);
      snout.rotation.x = Math.PI * 0.5;
      snout.position.set(0, -0.18, 1.1);
      head.add(snout);

      const earGeo = this.trackGeo(new THREE.ConeGeometry(0.36, 1.5, 8));
      const earInnerGeo = this.trackGeo(new THREE.ConeGeometry(0.2, 1.0, 6));
      for (const sx of [-0.66, 0.66]) {
        const ear = new THREE.Mesh(earGeo, bodyMat);
        ear.position.set(sx, 1.12, -0.1);
        ear.rotation.z = sx > 0 ? -0.26 : 0.26;
        head.add(ear);
        const inner = new THREE.Mesh(earInnerGeo, accentMat);
        inner.position.set(sx * 0.98, 1.06, 0.14);
        inner.rotation.z = sx > 0 ? -0.26 : 0.26;
        head.add(inner);
      }

      const crown = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.54, 0.1, 8, 20, Math.PI)), goldMat);
      crown.position.set(0, 1.15, 0.42);
      crown.rotation.z = Math.PI;
      head.add(crown);

      if (worldId === 1) {
        // W1 Kitsune de Corteza: mossy bark antlers
        const antlerGeo = this.trackGeo(new THREE.CylinderGeometry(0.06, 0.14, 1.35, 6));
        for (const sx of [-0.9, 0.9]) {
          const ant = new THREE.Mesh(antlerGeo, goldMat);
          ant.position.set(sx, 1.25, -0.05);
          ant.rotation.z = sx > 0 ? -0.68 : 0.68;
          head.add(ant);
        }
      } else if (worldId === 3) {
        // W3 Sombra Kitsune: floating crescent shadow collar & twin spectral horns
        const hornGeo = this.trackGeo(new THREE.ConeGeometry(0.18, 1.15, 6));
        for (const sx of [-0.45, 0.45]) {
          const horn = new THREE.Mesh(hornGeo, goldMat);
          horn.position.set(sx, 1.38, 0.35);
          horn.rotation.x = 0.28;
          horn.rotation.z = sx > 0 ? -0.18 : 0.18;
          head.add(horn);
        }
        const collar = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(1.48, 0.12, 8, 24)), accentMat);
        collar.rotation.x = Math.PI * 0.45;
        collar.position.set(0, 3.05, 0);
        this.bodyGroup.add(collar);
      } else if (worldId === 5) {
        // W5 Lord Kitsunebi: grand golden sun-halo behind back & horned kabuto crest!
        const backHalo = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(2.65, 0.15, 10, 36)), goldMat);
        backHalo.position.set(0, 3.1, -0.85);
        this.bodyGroup.add(backHalo);
        const crestGeo = this.trackGeo(new THREE.ConeGeometry(0.28, 1.45, 5));
        const crest = new THREE.Mesh(crestGeo, goldMat);
        crest.position.set(0, 1.65, 0.55);
        head.add(crest);
      }

      const eyeGeo = this.trackGeo(new THREE.BoxGeometry(0.34, 0.13, 0.14));
      for (const sx of [-0.42, 0.42]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(sx, 0.14, 0.98);
        eye.rotation.z = sx > 0 ? 0.25 : -0.25;
        head.add(eye);
      }
      this.bodyGroup.add(head);

      // Articulated spectral tails fanning cleanly in XY so they look epic in 2.5D!
      const n = this.theme.tailCount;
      for (let i = 0; i < n; i++) {
        const spread = n === 1 ? 0 : (i - (n - 1) * 0.5) / ((n - 1) * 0.5);
        const tailPivot = new THREE.Group();
        tailPivot.position.set(spread * 0.72, 1.25, -1.05);
        tailPivot.rotation.z = -spread * 0.85;
        tailPivot.rotation.x = -0.22;

        const seg1 = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.45, 2.25, 10)), bodyMat);
        seg1.position.set(0, 1.05, -0.2);
        tailPivot.add(seg1);

        const seg2 = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.34, 1.55, 10)), accentMat);
        seg2.position.set(0, 2.3, -0.45);
        tailPivot.add(seg2);

        this.bodyGroup.add(tailPivot);
        this.tails.push(tailPivot);
      }
    }

    // Orbiting spirit orbs in XY plane for World 3 & World 5!
    const orbGeo = this.trackGeo(new THREE.SphereGeometry(0.44, 12, 10));
    const orbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd580,
        emissive: this.theme.accentEmissive,
        emissiveIntensity: 1.5,
        roughness: 0.18,
      })
    );
    const orbCount = this.config.worldId === 5 ? 4 : this.config.worldId === 3 ? 2 : 0;
    for (let i = 0; i < orbCount; i++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      const a = (i / orbCount) * Math.PI * 2;
      orb.position.set(Math.cos(a) * 3.1, 2.2 + Math.sin(a) * 3.1, 0);
      this.orbsGroup.add(orb);
      this.orbMeshes.push(orb);
    }
    this.group.add(this.orbsGroup);

    // Unmistakable spinning Dizzy Star Halo above head during vulnerable window!
    const starGeo = this.trackGeo(new THREE.OctahedronGeometry(0.32, 0));
    const starMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe57f }));
    for (let i = 0; i < 5; i++) {
      const st = new THREE.Mesh(starGeo, starMat);
      const a = (i / 5) * Math.PI * 2;
      st.position.set(Math.cos(a) * 1.5, 5.25, Math.sin(a) * 1.2);
      this.dizzyHalo.add(st);
    }
    this.dizzyHalo.visible = false;
    this.group.add(this.dizzyHalo);

    // Unmistakable 3D "!" telegraph burst above head during 0.45s attack windups!
    const bangMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe566 }));
    const bar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.38, 1.12, 0.22)), bangMat);
    bar.position.y = 0.65;
    const dot = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.38, 0.36, 0.22)), bangMat);
    dot.position.y = -0.25;
    const halo = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.88, 1.08, 16)),
      this.trackMat(new THREE.MeshBasicMaterial({ color: 0xff3b3b, side: THREE.DoubleSide }))
    );
    halo.position.y = 0.32;
    this.telegraphMark.add(bar, dot, halo);
    this.telegraphMark.position.set(0, 5.75, 0.6);
    this.telegraphMark.visible = false;
    this.group.add(this.telegraphMark);
  }

  public activate(): void {
    if (this.active || this.defeated) return;
    this.active = true;
    this.state = 'intro';
    this.stateTimer = 1.25;
    this.group.visible = true;
    this.pos.set(
      this.config.arenaCenter.x + this.config.arenaRadius * 0.42,
      this.config.arenaCenter.y + 12,
      0
    );
    this.group.position.copy(this.pos);
    this.callbacks.onSfx?.('explosion', 0.72);
    this.vfx.spawnFloatingText(
      { x: this.config.arenaCenter.x, y: this.config.arenaCenter.y + 6.5, z: 0 },
      (this.config.name || 'JEFE').toUpperCase(),
      this.theme.bannerColor
    );
  }

  public isActive(): boolean {
    return this.active;
  }

  public isDefeated(): boolean {
    return this.defeated;
  }

  public getHudInfo(): { hp: number; maxHp: number; name: string; subtitle: string; phase: number } {
    return {
      hp: this.hp,
      maxHp: this.maxHp,
      name: this.config.name || 'Lord Kitsunebi',
      subtitle: this.theme.subtitle,
      phase: this.phase,
    };
  }

  /** Spawns readable jumpable 2D XY energy shockwaves traveling left and right along ±X! */
  private spawnSideShockwaves(originX: number, speed: number): void {
    const waveGeo = this.trackGeo(new THREE.ConeGeometry(0.55, 1.45, 8));
    const waveMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: this.theme.waveColor,
        emissiveIntensity: 1.85,
        roughness: 0.12,
      })
    );
    for (const dir of [-1, 1]) {
      const m = new THREE.Mesh(waveGeo, waveMat);
      m.position.set(originX + dir * 1.1, this.config.arenaCenter.y + 0.72, 0);
      m.rotation.z = dir > 0 ? -0.22 : 0.22;
      this.scene.add(m);
      this.waves.push({
        mesh: m,
        x: m.position.x,
        y: m.position.y,
        vx: dir * speed,
        radius: 0.85,
        life: 3.4,
      });
    }

    this.callbacks.onSfx?.('explosion', 0.85);
    this.callbacks.onShake?.(0.4);
    this.callbacks.onRumble?.(0.6, 175);
    this.vfx.emit({
      type: 'shockwave',
      pos: { x: originX, y: this.config.arenaCenter.y + 0.4, z: 0 },
      color: this.theme.waveColor,
      scale: 1.45,
    });
  }

  private spawnFallingEmber(): void {
    const geo = this.trackGeo(new THREE.SphereGeometry(0.48, 10, 8));
    const mat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe57f,
        emissive: this.theme.accentEmissive,
        emissiveIntensity: 1.8,
      })
    );
    const rx = (Math.random() * 2 - 1) * (this.config.arenaRadius - 2.0);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(this.config.arenaCenter.x + rx, this.config.arenaCenter.y + 13.5, 0);
    this.scene.add(m);
    this.embers.push({
      mesh: m,
      x: m.position.x,
      y: m.position.y,
      vy: -(9.5 + Math.random() * 3.5),
      life: 2.6,
    });
  }

  private pickNextAttack(playerState: PlayerState): void {
    this.attackCounter++;
    const w = this.config.worldId ?? 5;
    if (w === 1) {
      this.startJumpSlam(playerState, this.phase >= 2 ? 2 : 1);
    } else if (w === 2) {
      if (this.attackCounter % 3 === 0) this.startShockwaveTelegraph();
      else this.startJumpSlam(playerState, this.attackCounter % 2 === 0 ? 2 : 1);
    } else if (w === 3) {
      if (this.attackCounter % 2 === 1) this.startDashSweep(playerState);
      else this.startJumpSlam(playerState, 1);
    } else if (w === 4) {
      if (this.attackCounter % 3 === 0) this.startShockwaveTelegraph();
      else this.startJumpSlam(playerState, this.phase >= 2 ? 2 : 1);
    } else {
      // World 5: Lord Kitsunebi (3 intense phases!)
      if (this.phase === 1) {
        this.startJumpSlam(playerState, 1);
      } else if (this.phase === 2) {
        if (this.attackCounter % 3 === 0) this.startShockwaveTelegraph();
        else if (this.attackCounter % 2 === 1) this.startDashSweep(playerState);
        else this.startJumpSlam(playerState, 1);
      } else {
        if (this.attackCounter % 3 === 0) this.startShockwaveTelegraph();
        else if (this.attackCounter % 2 === 1) this.startJumpSlam(playerState, 2);
        else this.startDashSweep(playerState);
      }
    }
  }

  private clampArenaX(x: number): number {
    const pad = 2.6;
    return Math.max(
      this.config.arenaCenter.x - this.config.arenaRadius + pad,
      Math.min(this.config.arenaCenter.x + this.config.arenaRadius - pad, x)
    );
  }

  private showTelegraphBurst(): void {
    this.telegraphMark.visible = true;
    this.telegraphRing.visible = true;
    this.vfx.emit({
      type: 'hit_pop',
      pos: { x: this.pos.x, y: this.pos.y + 4.8 * this.theme.scale, z: 0 },
      color: 0xffe566,
      scale: 0.9,
    });
  }

  private startJumpSlam(playerState: PlayerState, slams: number): void {
    this.state = 'jump_windup';
    this.stateTimer = 0.45;
    this.slamsRemaining = slams;
    this.jumpStart.copy(this.pos);
    this.jumpTarget.set(this.clampArenaX(playerState.pos.x), this.config.arenaCenter.y, 0);
    this.showTelegraphBurst();
    this.callbacks.onSfx?.('tnt_tick', 1.15);
  }

  private startDashSweep(playerState: PlayerState): void {
    this.state = 'dash_windup';
    this.stateTimer = 0.45;
    this.dashStart.copy(this.pos);
    const dir = playerState.pos.x >= this.pos.x ? 1 : -1;
    const dist = Math.min(this.config.arenaRadius * 1.45, 16);
    this.dashTarget.set(this.clampArenaX(this.pos.x + dir * dist), this.config.arenaCenter.y, 0);
    this.showTelegraphBurst();
    this.callbacks.onSfx?.('spin', 0.68);
  }

  private startShockwaveTelegraph(): void {
    this.state = 'shockwave_windup';
    this.stateTimer = 0.45;
    this.showTelegraphBurst();
    this.callbacks.onSfx?.('tnt_tick', 0.95);
  }

  private applyBossDamage(playerX?: number): boolean {
    if (this.invulnTimer > 0 || this.defeated) return false;
    this.hp = Math.max(0, this.hp - 1);
    this.invulnTimer = 0.68;
    this.hurtFlashTimer = 0.46;
    this.recoilTilt = playerX !== undefined && playerX > this.pos.x ? 0.34 : -0.34;
    this.bodyGroup.scale.set(1.38, 0.56, 1.38);
    this.dizzyHalo.visible = false;
    this.telegraphMark.visible = false;
    this.telegraphRing.visible = false;

    this.callbacks.onSfx?.('boss_hit', 1.0 + (this.maxHp - this.hp) * 0.04);
    this.callbacks.onHitStop?.(0.065);
    this.callbacks.onShake?.(0.5);
    this.callbacks.onRumble?.(0.85, 240);
    this.vfx.emit({ type: 'hurt_stars', pos: { x: this.pos.x, y: this.pos.y + 3.2, z: 0 }, color: 0xffe57f, scale: 1.4 });
    this.vfx.emit({ type: 'hit_pop', pos: { x: this.pos.x, y: this.pos.y + 2.8, z: 0 }, color: this.theme.accentColor, scale: 1.5 });

    const ratio = this.hp / this.maxHp;
    const newPhase = ratio <= 0.34 ? 3 : ratio <= 0.67 ? 2 : 1;
    if (newPhase !== this.phase && this.hp > 0) {
      this.phase = newPhase;
      this.roarTimer = 0.75;
      this.callbacks.onPhaseChange?.(this.phase);
      this.callbacks.onShake?.(0.62);
      this.callbacks.onRumble?.(0.9, 280);
      this.vfx.spawnFloatingText(
        { x: this.pos.x, y: this.pos.y + 5.8, z: 0 },
        `¡FASE ${this.phase}!`,
        this.theme.bannerColor
      );
      this.vfx.emit({ type: 'shockwave', pos: { x: this.pos.x, y: this.pos.y + 2.2, z: 0 }, color: this.theme.accentColor, scale: 2.2 });
      this.vfx.emit({ type: 'firework', pos: { x: this.pos.x, y: this.pos.y + 3.4, z: 0 }, color: this.theme.accentColor, scale: 1.8 });
    }

    if (this.hp <= 0) {
      this.state = 'defeated';
      this.stateTimer = 1.5;
      this.defeated = true;
      for (let i = 0; i < 4; i++) {
        this.vfx.emit({
          type: 'firework',
          pos: {
            x: this.pos.x + (Math.random() - 0.5) * 4,
            y: this.pos.y + 1.5 + Math.random() * 3.5,
            z: 0,
          },
          color: i % 2 === 0 ? 0xffd54f : this.theme.accentColor,
          scale: 1.6,
        });
      }
      this.callbacks.onSfx?.('victory', 1.0);
      return true;
    }

    this.state = 'hurt';
    this.stateTimer = 0.52;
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

    // Update jumpable XY side shockwaves
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      w.x += w.vx * dt;
      w.mesh.position.x = w.x;
      w.mesh.rotation.y += dt * 6;
      const out = Math.abs(w.x - this.config.arenaCenter.x) > this.config.arenaRadius + 2.5;

      if (!playerState.inBarrelId && !this.defeated) {
        const dx = Math.abs(playerState.pos.x - w.x);
        const dy = playerState.pos.y - this.config.arenaCenter.y;
        if (dx < w.radius && dy < 1.32 && dy > -0.8) {
          hurtPlayer = true;
        }
      }

      if (w.life <= 0 || out) {
        this.scene.remove(w.mesh);
        this.waves.splice(i, 1);
      }
    }

    // Update falling embers (World 4 & World 5 Phase 3!)
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life -= dt;
      e.y += e.vy * dt;
      e.mesh.position.y = e.y;

      if (!playerState.inBarrelId && !this.defeated) {
        const dx = playerState.pos.x - e.x;
        const dy = playerState.pos.y + 0.78 - e.y;
        if (dx * dx + dy * dy < 0.85 * 0.85) {
          hurtPlayer = true;
        }
      }

      if (e.life <= 0 || e.y < this.config.arenaCenter.y - 0.5) {
        this.vfx.emit({ type: 'sparkle', pos: { x: e.x, y: this.config.arenaCenter.y + 0.2, z: 0 }, color: this.theme.accentColor, scale: 0.65 });
        this.scene.remove(e.mesh);
        this.embers.splice(i, 1);
      }
    }

    if (!this.active) return { hurtPlayer };

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.roarTimer > 0) this.roarTimer -= dt;
    if (Math.abs(this.recoilTilt) > 0.002) {
      this.recoilTilt *= Math.max(0, 1 - dt * 8);
      this.bodyGroup.rotation.z = this.recoilTilt;
    } else {
      this.bodyGroup.rotation.z = 0;
    }
    if (this.hurtFlashTimer > 0) {
      this.hurtFlashTimer -= dt;
      const flash = Math.sin(this.elapsedTime * 38) > 0;
      for (let i = 0; i < this.bodyMats.length; i++) {
        this.bodyMats[i].color.setHex(flash ? 0xffffff : this.baseBodyColors[i]);
        this.bodyMats[i].emissive.setHex(flash ? 0xffffff : this.baseBodyEmissives[i]);
        this.bodyMats[i].emissiveIntensity = flash ? 2.2 : 0.6;
      }
    } else if (this.roarTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 28);
      this.bodyMats[0].color.setHex(this.baseBodyColors[0]);
      this.bodyMats[0].emissive.setHex(this.theme.accentEmissive);
      this.bodyMats[0].emissiveIntensity = 0.45 + pulse * 0.9;
      this.bodyMats[1].color.setHex(this.baseBodyColors[1]);
      this.bodyMats[1].emissive.setHex(this.theme.accentEmissive);
      this.bodyMats[1].emissiveIntensity = 1.9 + pulse * 0.8;
      this.bodyMats[2].color.setHex(this.baseBodyColors[2]);
      this.bodyMats[2].emissive.setHex(this.baseBodyEmissives[2]);
      this.bodyMats[2].emissiveIntensity = 0.65;
    } else {
      const isTelegraph =
        this.state === 'jump_windup' ||
        this.state === 'dash_windup' ||
        this.state === 'shockwave_windup';
      const chargeGlow = isTelegraph ? 0.85 + Math.sin(this.elapsedTime * 34) * 0.55 : 0;
      this.bodyMats[0].color.setHex(this.baseBodyColors[0]);
      this.bodyMats[0].emissive.setHex(isTelegraph ? 0xffd166 : this.baseBodyEmissives[0]);
      this.bodyMats[0].emissiveIntensity = 0.14 + chargeGlow * 0.5;
      this.bodyMats[1].color.setHex(this.baseBodyColors[1]);
      this.bodyMats[1].emissive.setHex(this.baseBodyEmissives[1]);
      this.bodyMats[1].emissiveIntensity = (this.phase === 3 ? 1.65 : 1.15) + chargeGlow;
      this.bodyMats[2].color.setHex(this.baseBodyColors[2]);
      this.bodyMats[2].emissive.setHex(this.baseBodyEmissives[2]);
      this.bodyMats[2].emissiveIntensity = 0.32 + chargeGlow * 0.6;
    }

    // Animate 3D "!" telegraph sign & ground charge ring
    const inTelegraph =
      this.state === 'jump_windup' ||
      this.state === 'dash_windup' ||
      this.state === 'shockwave_windup';
    this.telegraphMark.visible = inTelegraph;
    this.telegraphRing.visible = inTelegraph;
    if (inTelegraph) {
      const pop = 1 + Math.sin(this.elapsedTime * 32) * 0.18;
      this.telegraphMark.scale.setScalar(pop);
      const rScale = 0.9 + Math.sin(this.elapsedTime * 22) * 0.25;
      this.telegraphRing.scale.set(rScale, 1, rScale);
    }

    // Periodic falling embers for Titán de Obsidiana (W4) and Lord Kitsunebi Phase 3 (W5)
    if (!this.defeated && this.state !== 'intro' && (this.config.worldId === 4 || (this.config.worldId === 5 && this.phase === 3))) {
      this.emberSpawnTimer -= dt;
      if (this.emberSpawnTimer <= 0) {
        this.emberSpawnTimer = this.phase === 3 ? 0.95 : 1.45;
        this.spawnFallingEmber();
      }
    }

    // Animate tails & orbiting wisps in XY
    for (let i = 0; i < this.tails.length; i++) {
      const wave = Math.sin(this.elapsedTime * (this.phase === 3 ? 4.4 : 2.8) + i * 0.7);
      this.tails[i].rotation.x = -0.22 + wave * 0.14;
    }
    if (this.orbMeshes.length > 0) {
      this.orbsGroup.rotation.z += dt * (this.phase === 3 ? 2.3 : 1.3);
      this.orbsGroup.visible = !this.defeated && this.state !== 'dizzy';
    }
    if (this.dizzyHalo.visible) {
      this.dizzyHalo.rotation.y += dt * 4.5;
    }

    // Face Kira along X with a slight tilt toward camera (+Z) so boss looks majestic in 2.5D!
    if (this.state !== 'defeated') {
      const targetYaw = playerState.pos.x >= this.pos.x ? 0.35 : -0.35;
      this.group.rotation.y += (targetYaw - this.group.rotation.y) * Math.min(1, dt * 8);
    }

    // AI State Machine (Strict 2D XY)
    const waveSpeed = 8.2 + (this.config.worldId ?? 5) * 0.65 + (this.phase - 1) * 1.4;
    this.stateTimer -= dt;
    switch (this.state) {
      case 'intro': {
        const t = Math.max(0, Math.min(1, 1 - this.stateTimer / 1.25));
        const ease = 1 - Math.pow(1 - t, 3);
        this.pos.y = this.config.arenaCenter.y + 12 * (1 - ease);
        if (this.stateTimer <= 0) {
          this.pos.y = this.config.arenaCenter.y;
          this.spawnSideShockwaves(this.pos.x, waveSpeed);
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
        this.bodyGroup.scale.set(1.24, 0.72, 1.24);
        if (this.stateTimer <= 0) {
          this.telegraphMark.visible = false;
          this.telegraphRing.visible = false;
          this.bodyGroup.scale.set(0.84, 1.24, 0.84);
          this.state = 'jump_air';
          this.stateTimer = this.phase === 3 ? 0.7 : 0.84;
          this.callbacks.onSfx?.('jump', 0.6);
        }
        break;
      }
      case 'jump_air': {
        const dur = this.phase === 3 ? 0.7 : 0.84;
        const t = Math.max(0, Math.min(1, 1 - this.stateTimer / dur));
        this.pos.x = this.jumpStart.x + (this.jumpTarget.x - this.jumpStart.x) * t;
        this.pos.y = this.config.arenaCenter.y + Math.sin(t * Math.PI) * 8.2;
        if (this.stateTimer <= 0) {
          this.pos.copy(this.jumpTarget);
          this.bodyGroup.scale.set(1.32, 0.68, 1.32);
          this.spawnSideShockwaves(this.pos.x, waveSpeed);
          this.slamsRemaining--;
          if (this.slamsRemaining > 0) {
            this.startJumpSlam(playerState, this.slamsRemaining);
          } else {
            this.state = 'dizzy';
            this.stateTimer = this.phase === 3 ? 2.6 : 3.2;
            this.dizzyHalo.visible = true;
          }
        }
        break;
      }
      case 'dash_windup': {
        this.bodyGroup.scale.set(1.28, 0.74, 1.24);
        if (this.stateTimer <= 0) {
          this.telegraphMark.visible = false;
          this.telegraphRing.visible = false;
          this.state = 'dash_sweep';
          this.stateTimer = this.phase === 3 ? 0.4 : 0.52;
        }
        break;
      }
      case 'shockwave_windup': {
        this.bodyGroup.scale.set(1.26, 0.76, 1.26);
        if (this.stateTimer <= 0) {
          this.telegraphMark.visible = false;
          this.telegraphRing.visible = false;
          this.bodyGroup.scale.set(0.92, 1.22, 0.92);
          this.spawnSideShockwaves(this.pos.x, waveSpeed * 1.08);
          this.state = 'dizzy';
          this.stateTimer = this.phase === 3 ? 2.4 : 3.0;
          this.dizzyHalo.visible = true;
        }
        break;
      }
      case 'dash_sweep': {
        const dur = this.phase === 3 ? 0.4 : 0.52;
        const t = Math.max(0, Math.min(1, 1 - this.stateTimer / dur));
        this.pos.x = this.dashStart.x + (this.dashTarget.x - this.dashStart.x) * t;
        this.bodyGroup.scale.set(1.18, 0.88, 1.0);
        if (Math.random() < 0.45) {
          this.vfx.emit({ type: 'sparkle', pos: { x: this.pos.x, y: this.pos.y + 0.8, z: 0 }, color: this.theme.accentColor, scale: 0.9 });
        }
        if (this.stateTimer <= 0) {
          this.spawnSideShockwaves(this.pos.x, waveSpeed);
          this.state = 'dizzy';
          this.stateTimer = this.phase === 3 ? 2.5 : 3.0;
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
          this.stateTimer = this.phase === 3 ? 0.48 : 0.76;
        }
        break;
      }
      case 'hurt': {
        if (this.roarTimer > 0) {
          const rs = 1.16 + Math.sin(this.elapsedTime * 26) * 0.08;
          this.bodyGroup.scale.lerp(new THREE.Vector3(rs, rs * 1.06, rs), dt * 10);
        } else {
          this.bodyGroup.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 8);
        }
        if (this.stateTimer <= 0) {
          this.state = 'idle';
          this.stateTimer = this.phase === 3 ? 0.5 : 0.75;
        }
        break;
      }
      case 'defeated': {
        const shrink = Math.max(0, this.stateTimer / 1.5);
        this.group.scale.setScalar(this.theme.scale * shrink);
        this.group.rotation.y += dt * 10;
        if (this.stateTimer <= 0) {
          this.group.visible = false;
          this.active = false;
        }
        break;
      }
    }

    if (
      this.state !== 'dizzy' &&
      this.state !== 'jump_windup' &&
      this.state !== 'dash_windup' &&
      this.state !== 'shockwave_windup' &&
      this.state !== 'dash_sweep' &&
      this.state !== 'hurt'
    ) {
      this.bodyGroup.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 6);
    }

    this.group.position.copy(this.pos);

    // Strict 2D XY collision with boss
    if (!this.defeated && !playerState.inBarrelId && this.state !== 'intro') {
      const dx = Math.abs(playerState.pos.x - this.pos.x);
      const hitR = 1.95 * this.theme.scale;
      if (dx < hitR && playerState.pos.y < this.pos.y + 4.4 * this.theme.scale && playerState.pos.y + 1.65 > this.pos.y) {
        if (this.state === 'dizzy') {
          justDefeated = this.applyBossDamage(playerState.pos.x);
          bouncePlayerVelY = 18.2;
        } else if (this.invulnTimer <= 0) {
          hurtPlayer = true;
        }
      }
    }

    return { hurtPlayer, bouncePlayerVelY, justDefeated };
  }

  public dispose(): void {
    this.disposed = true;
    for (const w of this.waves) this.scene.remove(w.mesh);
    this.waves.length = 0;
    for (const e of this.embers) this.scene.remove(e.mesh);
    this.embers.length = 0;
    this.scene.remove(this.group);
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }
}

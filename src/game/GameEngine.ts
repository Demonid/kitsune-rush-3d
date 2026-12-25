import * as THREE from 'three';
import {
  RUN_SPEED,
  SPIN_RADIUS,
  type HudState,
  type LevelDefinition,
  type LevelProgress,
  type PhaseColor,
  type PlayerState,
  type SaveData,
  type SfxName,
  type TrackName,
  type Vec3,
} from '../types';
import { InputManager } from '../core/InputManager';
import { CameraController } from '../core/CameraController';
import { PlayerPhysics, type SolidBox } from '../core/Physics';
import { FoxGirlCharacter } from '../character/FoxGirlModel';
import { buildBiomeEnvironment, type BiomeEnvHandle } from '../world/BiomeBuilder';
import { VfxSystem } from '../world/VfxSystem';
import { LEVELS, getLevelById } from '../world/levels/index';
import { CrateSystem } from '../entities/CrateSystem';
import { EnemySystem } from '../entities/EnemySystem';
import { InteractiveProps } from '../entities/InteractiveProps';
import { BossController } from '../entities/BossController';
import { AudioEngine } from '../audio/AudioEngine';
import { HudOverlay } from '../ui/HudOverlay';
import { MenuScreens, type LevelCompleteResult } from '../ui/MenuScreens';

type GameMode =
  | 'title'
  | 'world_map'
  | 'playing'
  | 'paused'
  | 'level_complete'
  | 'game_over'
  | 'victory_finale';

const SAVE_KEY = 'kitsune_rush_3d_save_v1';

function createDefaultSave(): SaveData {
  const levels: Record<number, LevelProgress> = {};
  for (const lvl of LEVELS) {
    levels[lvl.id] = {
      completed: false,
      bestGems: 0,
      allCratesGem: false,
      kiraComplete: false,
      starCrystals: [false, false, false],
      bestTimeSec: null,
    };
  }
  return {
    unlockedLevel: 1,
    unlockAll: false,
    levels,
    musicVolume: 0.45,
    sfxVolume: 0.72,
    muted: false,
  };
}

function loadSave(): SaveData {
  const base = createDefaultSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const merged: SaveData = {
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number'
          ? Math.max(1, Math.min(LEVELS.length, parsed.unlockedLevel))
          : 1,
      unlockAll: Boolean(parsed.unlockAll),
      levels: { ...base.levels },
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : base.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : base.sfxVolume,
      muted: Boolean(parsed.muted),
    };
    if (parsed.levels && typeof parsed.levels === 'object') {
      for (const lvl of LEVELS) {
        const p = parsed.levels[lvl.id];
        if (p) {
          merged.levels[lvl.id] = {
            completed: Boolean(p.completed),
            bestGems: typeof p.bestGems === 'number' ? p.bestGems : 0,
            allCratesGem: Boolean(p.allCratesGem),
            kiraComplete: Boolean(p.kiraComplete),
            starCrystals: Array.isArray(p.starCrystals) && p.starCrystals.length === 3
              ? [Boolean(p.starCrystals[0]), Boolean(p.starCrystals[1]), Boolean(p.starCrystals[2])]
              : [false, false, false],
            bestTimeSec: typeof p.bestTimeSec === 'number' ? p.bestTimeSec : null,
          };
        }
      }
    }
    return merged;
  } catch {
    return base;
  }
}

function createInitialPlayer(spawn: Vec3): PlayerState {
  return {
    pos: { x: spawn.x, y: spawn.y, z: spawn.z },
    vel: { x: 0, y: 0, z: 0 },
    facingYaw: Math.PI, // facing -Z into the level
    grounded: true,
    anim: 'idle',
    hp: 3,
    maxHp: 3,
    hasShield: false,
    invulnTimer: 0,
    spinTimer: 0,
    rollTimer: 0,
    groundPounding: false,
    tailGliding: false,
    doubleJumpUsed: false,
    wallSliding: false,
    wallNormalX: 0,
    wallNormalZ: 0,
    inBarrelId: null,
    activePhase: 'magenta',
    groundShadowY: spawn.y,
    shadowValid: true,
    speedRatio: 0,
  };
}

export class GameEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly uiRoot: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly cameraCtrl: CameraController;
  private readonly input: InputManager;
  private readonly physics = new PlayerPhysics();
  private readonly audio = new AudioEngine();
  private readonly hud: HudOverlay;
  private readonly menus: MenuScreens;

  private save: SaveData;
  private mode: GameMode = 'title';
  private activeLevel: LevelDefinition | null = null;
  private player: PlayerState = createInitialPlayer({ x: 0, y: 0, z: 0 });
  private checkpointPos: Vec3 = { x: 0, y: 0, z: 0 };

  // Active scene handles
  private kira: FoxGirlCharacter | null = null;
  private biomeEnv: BiomeEnvHandle | null = null;
  private vfx: VfxSystem | null = null;
  private crates: CrateSystem | null = null;
  private enemies: EnemySystem | null = null;
  private props: InteractiveProps | null = null;
  private boss: BossController | null = null;
  private showcaseGroup: THREE.Group | null = null;

  // Counters & timers
  private crateGems = 0;
  private enemyGems = 0;
  private elapsedSec = 0;
  private totalTime = 0;
  private hitStopTimer = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private prevBarrelPos: Vec3 | null = null;
  private victoryDanceTimer = 0;
  private fireworkTimer = 0;
  private prevPhaseInputMode: 'xbox' | 'keyboard' = 'keyboard';
  private lastGamepadConnected = false;
  private lastGamepadName = '';
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private disposed = false;

  // Reusable collider list
  private colliderBuffer: SolidBox[] = [];

  private readonly onResize = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.cameraCtrl.setAspect(w / h);
  };

  private readonly onFirstGesture = () => {
    this.audio.unlock();
    if (this.mode === 'title' || this.mode === 'world_map') {
      this.audio.playTrack('menu');
    }
  };

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.save = loadSave();

    // Renderer tuned for vibrant stylized 3D + crisp shadows
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.cameraCtrl = new CameraController(window.innerWidth / Math.max(1, window.innerHeight));

    this.input = new InputManager((connected, name) => {
      this.lastGamepadConnected = connected;
      this.lastGamepadName = connected ? name : '';
      this.menus.setGamepadStatus(connected, name);
      this.hud.showToast(
        connected ? `🎮 ${name} conectado` : `🎮 ${name} desconectado`,
        2600
      );
    });

    // Apply saved audio settings
    this.audio.setMusicVolume(this.save.musicVolume);
    this.audio.setSfxVolume(this.save.sfxVolume);
    this.audio.setMuted(this.save.muted);

    this.hud = new HudOverlay(this.uiRoot);
    this.menus = new MenuScreens(this.uiRoot, {
      onPlayNext: () => {
        this.audio.unlock();
        this.audio.playSfx('ui_select');
        if (this.mode === 'title') {
          this.startLevel(this.getRecommendedLevelId());
        } else if (this.mode === 'level_complete' && this.activeLevel) {
          const nextId = this.activeLevel.id + 1;
          if (nextId <= LEVELS.length) {
            this.startLevel(nextId);
          } else {
            this.showVictoryFinale();
          }
        }
      },
      onOpenWorldMap: () => {
        this.audio.unlock();
        this.audio.playSfx('ui_select');
        this.showWorldMap();
      },
      onSelectLevel: (levelId: number) => {
        this.audio.unlock();
        this.audio.playSfx('ui_select');
        this.startLevel(levelId);
      },
      onToggleUnlockAll: (val: boolean) => {
        this.audio.unlock();
        this.audio.playSfx('ui_select', val ? 1.2 : 0.9);
        this.save.unlockAll = val;
        this.persistSave();
        if (this.mode === 'world_map') {
          this.menus.showWorldMap(LEVELS, this.save);
        }
      },
      onResume: () => {
        this.audio.playSfx('ui_select');
        this.resumeGame();
      },
      onRestartCheckpoint: () => {
        this.audio.playSfx('ui_select');
        this.respawnAtCheckpoint(true);
        this.resumeGame();
      },
      onRestartLevel: () => {
        this.audio.playSfx('ui_select');
        if (this.activeLevel) {
          this.startLevel(this.activeLevel.id);
        }
      },
      onBackToMap: () => {
        this.audio.playSfx('ui_select');
        this.showWorldMap();
      },
      onVolumeChange: (music: number, sfx: number, muted: boolean) => {
        this.save.musicVolume = music;
        this.save.sfxVolume = sfx;
        this.save.muted = muted;
        this.audio.setMusicVolume(music);
        this.audio.setSfxVolume(sfx);
        this.audio.setMuted(muted);
        this.persistSave();
      },
      onBackToTitle: () => {
        this.audio.playSfx('ui_select');
        this.showTitle();
      },
      onUiSelect: () => {
        this.audio.unlock();
        this.audio.playSfx('ui_select');
      },
    });

    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointerdown', this.onFirstGesture, { passive: true });
    window.addEventListener('keydown', this.onFirstGesture, { passive: true });

    // Start on the live 3D Kira Title showcase
    this.showTitle();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private getRecommendedLevelId(): number {
    if (this.save.unlockAll) return 1;
    return Math.max(1, Math.min(LEVELS.length, this.save.unlockedLevel));
  }

  private persistSave(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore storage quota errors
    }
  }

  private clearScene(): void {
    if (this.boss) {
      this.boss.dispose();
      this.boss = null;
    }
    if (this.props) {
      this.props.dispose();
      this.props = null;
    }
    if (this.enemies) {
      this.enemies.dispose();
      this.enemies = null;
    }
    if (this.crates) {
      this.crates.dispose();
      this.crates = null;
    }
    if (this.vfx) {
      this.vfx.dispose();
      this.vfx = null;
    }
    if (this.kira) {
      if (this.kira.shadowRing.parent) {
        this.kira.shadowRing.parent.remove(this.kira.shadowRing);
      }
      if (this.kira.root.parent) {
        this.kira.root.parent.remove(this.kira.root);
      }
      this.kira.dispose();
      this.kira = null;
    }
    if (this.biomeEnv) {
      this.biomeEnv.dispose();
      this.biomeEnv = null;
    }
    if (this.showcaseGroup) {
      this.scene.remove(this.showcaseGroup);
      this.showcaseGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      this.showcaseGroup = null;
    }
    // Remove any leftover orphan lights/objects
    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
  }

  private buildShowcaseScene(): void {
    this.clearScene();
    this.biomeEnv = buildBiomeEnvironment(this.scene, 'amber_forest');
    this.vfx = new VfxSystem(this.scene);

    // Warm sunlit wooden/stone showcase pedestal for Kira
    const group = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(2.35, 2.7, 0.55, 32);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x3a2a2e,
      roughness: 0.72,
      metalness: 0.12,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.28;
    baseMesh.receiveShadow = true;
    group.add(baseMesh);

    const topGeo = new THREE.CylinderGeometry(2.15, 2.18, 0.14, 32);
    const topMat = new THREE.MeshStandardMaterial({
      color: 0xd9a86c,
      roughness: 0.55,
      metalness: 0.08,
    });
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.y = 0.0;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    const rimGeo = new THREE.TorusGeometry(2.18, 0.075, 12, 48);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xffd45c,
      emissive: 0xff9a3c,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.75,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 0.06;
    group.add(rimMesh);

    // Floating decorative halo framing Kira well above the pedestal
    const haloGeo = new THREE.TorusGeometry(1.08, 0.032, 12, 56);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffe4a1,
      transparent: true,
      opacity: 0.42,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(0, 1.48, -0.95);
    group.add(halo);

    // Dedicated warm rim light to show off Kira's fur, hair & sweater
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.4);
    keyLight.position.set(3.2, 4.5, 4.8);
    group.add(keyLight);

    const rimLight = new THREE.PointLight(0xffa65e, 3.0, 10);
    rimLight.position.set(-2.5, 2.2, -2.0);
    group.add(rimLight);

    this.showcaseGroup = group;
    this.scene.add(group);

    this.kira = new FoxGirlCharacter();
    this.kira.setExpression('happy');
    this.kira.root.position.set(0, 0.07, 0);
    this.scene.add(this.kira.root);
    this.scene.add(this.kira.shadowRing);

    this.player = createInitialPlayer({ x: 0, y: 0.07, z: 0 });
    this.player.facingYaw = 0.15;
    this.player.anim = 'idle';
    this.player.groundShadowY = 0.07;
    this.player.shadowValid = true;
    this.cameraCtrl.updateShowcase(0, { x: 0, y: 1.05, z: 0 });
  }

  public showTitle(): void {
    this.mode = 'title';
    this.activeLevel = null;
    this.hud.hide();
    if (!this.showcaseGroup || !this.kira) {
      this.buildShowcaseScene();
    }
    this.menus.showTitle(this.save);
    this.audio.playTrack('menu');
  }

  public showWorldMap(): void {
    this.mode = 'world_map';
    this.hud.hide();
    if (!this.showcaseGroup || !this.kira) {
      this.buildShowcaseScene();
    }
    this.menus.showWorldMap(LEVELS, this.save);
    this.audio.playTrack('menu');
  }

  public startLevel(levelId: number): void {
    const level = getLevelById(levelId);
    this.activeLevel = level;
    this.mode = 'playing';
    this.menus.hideAll();
    this.hud.show();

    this.clearScene();
    this.physics.reset();

    this.biomeEnv = buildBiomeEnvironment(this.scene, level.biome);
    this.vfx = new VfxSystem(this.scene);

    this.player = createInitialPlayer(level.spawn);
    this.checkpointPos = { ...level.spawn };
    this.crateGems = 0;
    this.enemyGems = 0;
    this.elapsedSec = 0;
    this.hitStopTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.prevBarrelPos = null;
    this.victoryDanceTimer = 0;

    // Kira protagonist
    this.kira = new FoxGirlCharacter();
    this.kira.clearExpressionOverride();
    this.kira.root.position.set(this.player.pos.x, this.player.pos.y, this.player.pos.z);
    this.scene.add(this.kira.root);
    this.scene.add(this.kira.shadowRing);

    // Interactive world props (platforms, barrels, collectibles, hazards, goal)
    this.props = new InteractiveProps(this.scene, level, this.vfx, {
      onGem: (count, pos) => {
        this.audio.playSfx('gem', 1 + Math.min(0.45, this.comboCount * 0.04));
        if (count >= 5) {
          this.vfx?.spawnFloatingText(pos, `+${count}`, '#ffd45c');
        }
      },
      onKiraLetter: (idx, pos) => {
        const letters = ['K', 'I', 'R', 'A'];
        this.audio.playSfx('kira_letter', 1 + idx * 0.08);
        this.input.rumble(0.45, 130);
        this.vfx?.spawnFloatingText(pos, `¡${letters[idx]}!`, '#ffdf6b');
        this.hud.showToast(`Letra dorada ${letters[idx]} obtenida`, 1800);
      },
      onStarCrystal: (_idx, pos) => {
        this.audio.playSfx('star_crystal');
        this.input.rumble(0.6, 180);
        this.hitStopTimer = 0.045;
        this.vfx?.spawnFloatingText(pos, '★ ¡CRISTAL!', '#8bf7ff');
        this.hud.showToast('¡Cristal Estelar encontrado!', 2000);
      },
      onShield: (pos) => {
        this.player.hasShield = true;
        this.audio.playSfx('shield');
        this.input.rumble(0.35, 110);
        this.vfx?.spawnFloatingText(pos, 'ESCUDO', '#7afcff');
        this.hud.showToast('¡Escudo Espiritual activado!', 1800);
      },
      onHeart: (pos) => {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
        this.audio.playSfx('checkpoint', 1.25);
        this.vfx?.spawnFloatingText(pos, '+1 ♥', '#ff6b81');
      },
      onSfx: (sfx, pitch) => this.audio.playSfx(sfx, pitch),
      onRumble: (intensity, ms) => this.input.rumble(intensity, ms),
      onShake: (intensity) => this.cameraCtrl.addShake(intensity, 0.25),
    });
    this.props.setPhase(this.player.activePhase);

    // Enemies
    this.enemies = new EnemySystem(this.scene, level.enemies, this.vfx, {
      onSfx: (sfx: SfxName, pitch?: number) => this.audio.playSfx(sfx, pitch),
      onRumble: (intensity: number, ms: number) => this.input.rumble(intensity, ms),
      onHitStop: (sec: number) => {
        this.hitStopTimer = Math.max(this.hitStopTimer, sec);
      },
      onShake: (intensity: number) => this.cameraCtrl.addShake(intensity, 0.22),
      onGems: (count: number) => {
        this.enemyGems += count;
        this.bumpCombo();
      },
    });

    // Crates
    this.crates = new CrateSystem(this.scene, level.crates, this.vfx, {
      onGems: (count: number) => {
        this.crateGems += count;
      },
      onCrateBroken: () => {
        this.bumpCombo();
      },
      onSfx: (sfx: SfxName, pitch?: number) => this.audio.playSfx(sfx, pitch),
      onRumble: (intensity: number, ms: number) => this.input.rumble(intensity, ms),
      onBouncePlayer: (velY: number) => {
        this.player.vel.y = velY;
        this.player.grounded = false;
        this.player.doubleJumpUsed = false;
        this.player.groundPounding = false;
      },
      onHurtPlayer: (pos: Vec3) => {
        this.damagePlayer(pos);
      },
      onCheckpoint: (pos: Vec3) => {
        this.checkpointPos = { x: pos.x, y: pos.y + 0.6, z: pos.z };
        this.hud.showToast('¡Punto de control guardado!', 1800);
      },
      onHitStop: (sec: number) => {
        this.hitStopTimer = Math.max(this.hitStopTimer, sec);
      },
      onShake: (intensity: number) => this.cameraCtrl.addShake(intensity, 0.24),
      onDamageEnemies: (pos: Vec3, radius: number) => {
        this.enemies?.damageInRadius(pos, radius);
      },
    });

    // Final Boss on Level 5
    if (level.hasBoss && level.bossConfig) {
      this.props.setGoalLocked(true);
      this.boss = new BossController(this.scene, level.bossConfig, this.vfx, {
        onSfx: (sfx: SfxName, pitch?: number) => this.audio.playSfx(sfx, pitch),
        onRumble: (intensity: number, ms: number) => this.input.rumble(intensity, ms),
        onHitStop: (sec: number) => {
          this.hitStopTimer = Math.max(this.hitStopTimer, sec);
        },
        onShake: (intensity: number) => this.cameraCtrl.addShake(intensity, 0.3),
        onPhaseChange: (phase: number) => {
          this.hud.showToast(`¡Lord Kitsunebi — Fase ${phase}!`, 2100);
        },
      });
    }

    this.cameraCtrl.snapTo(this.player.pos, level.cameraZones);
    this.audio.playTrack(this.trackForLevel(level.id));
    this.hud.showToast(`${level.name}`, 2100);
    this.updateHud();
  }

  private trackForLevel(id: number): TrackName {
    switch (id) {
      case 1: return 'level1';
      case 2: return 'level2';
      case 3: return 'level3';
      case 4: return 'level4';
      case 5: return 'level5';
      default: return 'level1';
    }
  }

  private bumpCombo(): void {
    this.comboCount++;
    this.comboTimer = 2.6;
  }

  private pauseGame(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.menus.showPause(this.save, this.input.getInputMode());
  }

  private resumeGame(): void {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    this.menus.hideAll();
  }

  private respawnAtCheckpoint(restoreHp = false): void {
    if (!this.activeLevel) return;
    this.player.pos = {
      x: this.checkpointPos.x,
      y: this.checkpointPos.y + 0.5,
      z: this.checkpointPos.z,
    };
    this.player.vel = { x: 0, y: 0, z: 0 };
    this.player.grounded = false;
    this.player.inBarrelId = null;
    this.player.groundPounding = false;
    this.player.tailGliding = false;
    this.player.doubleJumpUsed = false;
    this.player.spinTimer = 0;
    this.player.rollTimer = 0;
    this.player.invulnTimer = 1.6;
    if (restoreHp) {
      this.player.hp = this.player.maxHp;
    }
    this.physics.reset();
    this.cameraCtrl.snapTo(this.player.pos, this.activeLevel.cameraZones);
    this.vfx?.emit({
      type: 'sparkle',
      pos: { x: this.player.pos.x, y: this.player.pos.y + 0.9, z: this.player.pos.z },
      color: 0xffd45c,
      scale: 1.0,
    });
  }

  private damagePlayer(sourcePos?: Vec3): void {
    if (this.player.invulnTimer > 0 || this.player.inBarrelId || this.mode !== 'playing') return;

    this.input.rumble(0.8, 220);
    this.cameraCtrl.addShake(0.45, 0.28);
    this.hitStopTimer = Math.max(this.hitStopTimer, 0.045);
    this.vfx?.emit({
      type: 'hurt_stars',
      pos: { x: this.player.pos.x, y: this.player.pos.y + 1.2, z: this.player.pos.z },
      scale: 1.0,
    });

    if (sourcePos) {
      const dx = this.player.pos.x - sourcePos.x;
      const dz = this.player.pos.z - sourcePos.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      this.player.vel.x = (dx / dist) * 7.5;
      this.player.vel.z = (dz / dist) * 7.5;
      this.player.vel.y = 9.0;
      this.player.grounded = false;
    }

    if (this.player.hasShield) {
      this.player.hasShield = false;
      this.player.invulnTimer = 1.8;
      this.audio.playSfx('hurt', 1.25);
      this.hud.showToast('¡El Escudo Espiritual te protegió!', 1700);
      return;
    }

    this.player.hp = Math.max(0, this.player.hp - 1);
    this.player.invulnTimer = 1.85;
    this.player.anim = 'hurt';
    this.kira?.setExpression('hurt');
    this.audio.playSfx('hurt');

    if (this.player.hp <= 0) {
      this.mode = 'game_over';
      this.hud.hide();
      this.menus.showGameOver();
    }
  }

  private completeLevel(): void {
    if (!this.activeLevel || !this.props || !this.crates) return;
    this.mode = 'level_complete';
    this.player.anim = 'victory';
    this.kira?.setExpression('happy');
    this.audio.playSfx('victory');
    this.input.rumble(0.55, 280);
    this.victoryDanceTimer = 0.0;
    this.fireworkTimer = 0.0;

    const collected = this.props.getCollectedState();
    const crateCounts = this.crates.getCounts();
    const totalGemsEarned = collected.gems + this.crateGems + this.enemyGems;
    const allCratesGem = crateCounts.total > 0 && crateCounts.broken >= crateCounts.total;
    const kiraComplete = collected.kiraLetters.every(Boolean);

    const prev = this.save.levels[this.activeLevel.id] ?? {
      completed: false,
      bestGems: 0,
      allCratesGem: false,
      kiraComplete: false,
      starCrystals: [false, false, false] as [boolean, boolean, boolean],
      bestTimeSec: null,
    };

    this.save.levels[this.activeLevel.id] = {
      completed: true,
      bestGems: Math.max(prev.bestGems, totalGemsEarned),
      allCratesGem: prev.allCratesGem || allCratesGem,
      kiraComplete: prev.kiraComplete || kiraComplete,
      starCrystals: [
        prev.starCrystals[0] || collected.starCrystals[0],
        prev.starCrystals[1] || collected.starCrystals[1],
        prev.starCrystals[2] || collected.starCrystals[2],
      ],
      bestTimeSec:
        prev.bestTimeSec === null
          ? this.elapsedSec
          : Math.min(prev.bestTimeSec, this.elapsedSec),
    };

    if (this.activeLevel.id >= this.save.unlockedLevel && this.activeLevel.id < LEVELS.length) {
      this.save.unlockedLevel = this.activeLevel.id + 1;
    }
    this.persistSave();

    const result: LevelCompleteResult = {
      levelId: this.activeLevel.id,
      levelName: this.activeLevel.name,
      gems: totalGemsEarned,
      totalGems: collected.totalGems,
      cratesBroken: crateCounts.broken,
      totalCrates: crateCounts.total,
      allCratesGem,
      kiraLetters: collected.kiraLetters,
      kiraComplete,
      starCrystals: collected.starCrystals,
      clearTimeSec: this.elapsedSec,
      isFinalLevel: this.activeLevel.id === LEVELS.length,
      hasNextLevel: this.activeLevel.id < LEVELS.length,
    };

    this.hud.hide();
    this.menus.showLevelComplete(result);
  }

  private showVictoryFinale(): void {
    this.mode = 'victory_finale';
    this.hud.hide();
    this.audio.playTrack('menu');
    this.menus.showVictoryFinale(this.save);
  }

  private togglePhase(): void {
    if (!this.activeLevel || !this.activeLevel.hasPhaseShift) return;
    const next: PhaseColor = this.player.activePhase === 'magenta' ? 'cyan' : 'magenta';
    this.player.activePhase = next;
    this.props?.setPhase(next);
    this.audio.playSfx('phase_shift', next === 'magenta' ? 1.0 : 1.22);
    this.input.rumble(0.28, 70);
    this.vfx?.emit({
      type: 'phase_burst',
      pos: { x: this.player.pos.x, y: this.player.pos.y + 0.9, z: this.player.pos.z },
      color: next === 'magenta' ? 0xff3ca6 : 0x22e6f5,
      scale: 1.2,
    });
  }

  private updateHud(): void {
    if (!this.activeLevel || !this.props || !this.crates) return;
    const collected = this.props.getCollectedState();
    const crateCounts = this.crates.getCounts();
    const inputMode = this.input.getInputMode();

    let activeHint: string | null = null;
    if (this.activeLevel.tutorialHints) {
      for (const hint of this.activeLevel.tutorialHints) {
        const dx = this.player.pos.x - hint.pos.x;
        const dy = this.player.pos.y - hint.pos.y;
        const dz = this.player.pos.z - hint.pos.z;
        if (dx * dx + dy * dy + dz * dz <= hint.radius * hint.radius) {
          activeHint = inputMode === 'xbox' ? hint.textXbox : hint.textKb;
          break;
        }
      }
    }

    const hudState: HudState = {
      levelId: this.activeLevel.id,
      levelName: this.activeLevel.name,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      hasShield: this.player.hasShield,
      gems: collected.gems + this.crateGems + this.enemyGems,
      totalGems: collected.totalGems,
      cratesBroken: crateCounts.broken,
      totalCrates: crateCounts.total,
      kiraLetters: collected.kiraLetters,
      starCrystals: collected.starCrystals,
      activePhase: this.player.activePhase,
      hasPhaseShift: this.activeLevel.hasPhaseShift,
      inputMode,
      gamepadConnected: this.lastGamepadConnected,
      gamepadName: this.lastGamepadName,
      elapsedSec: this.elapsedSec,
      activeHint,
      comboCount: this.comboCount,
    };

    if (this.boss && this.boss.isActive() && !this.boss.isDefeated()) {
      const info = this.boss.getHudInfo();
      hudState.bossHp = info.hp;
      hudState.bossMaxHp = info.maxHp;
      hudState.bossName = info.name;
      hudState.bossPhase = info.phase;
    }

    this.hud.update(hudState);
  }

  private stepGameplay(dt: number): void {
    if (!this.activeLevel || !this.props || !this.crates || !this.enemies || !this.kira) return;

    const input = this.input.poll(this.player.grounded);
    this.prevPhaseInputMode = input.inputMode;
    this.lastGamepadConnected = input.gamepadConnected;
    this.lastGamepadName = input.gamepadName;

    if (input.pausePressed) {
      this.pauseGame();
      return;
    }
    if (input.resetCheckpointPressed) {
      this.audio.playSfx('ui_select', 0.9);
      this.respawnAtCheckpoint(false);
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.vfx?.update(dt * 0.25);
      this.cameraCtrl.updateGameplay(
        dt,
        this.player.pos,
        this.player.vel,
        this.activeLevel.cameraZones,
        input.camX,
        input.camY,
        this.boss?.isActive() && !this.boss.isDefeated()
          ? this.activeLevel.bossConfig?.arenaCenter ?? null
          : null
      );
      return;
    }

    this.elapsedSec += dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    if (input.phasePressed && this.activeLevel.hasPhaseShift) {
      this.togglePhase();
    }

    // Build combined collider array for Physics
    const activePlats = this.props.getActivePlatforms();
    const cratePlats = this.crates.getSolidColliders();
    this.colliderBuffer.length = 0;

    for (let i = 0; i < activePlats.length; i++) {
      const p = activePlats[i];
      if (p.solid === false) continue;
      this.colliderBuffer.push({
        id: p.id,
        center: p.pos,
        size: p.size,
        kind: 'platform',
        platformKind: p.kind,
        carryDelta: p.deltaPos,
        conveyorVel: p.conveyorVel,
        active: true,
      });
    }

    for (let i = 0; i < cratePlats.length; i++) {
      const c = cratePlats[i];
      this.colliderBuffer.push({
        id: c.id,
        center: c.pos,
        size: c.size,
        kind: 'crate',
        active: true,
      });
    }

    // Update physics unless tucked inside a Blast Barrel
    if (!this.player.inBarrelId) {
      const worldMove = this.cameraCtrl.getWorldMoveVector(input.moveX, input.moveY);
      const events = this.physics.step(
        dt,
        this.player,
        input,
        worldMove,
        this.colliderBuffer,
        true
      );

      // Physics events -> audio / VFX / rumble / crate interactions
      if (events.jumped) {
        this.audio.playSfx('jump');
        this.vfx?.emit({ type: 'dust', pos: { ...this.player.pos }, scale: 0.7 });
      }
      if (events.doubleJumped) {
        this.audio.playSfx('double_jump');
        this.vfx?.emit({ type: 'sparkle', pos: { ...this.player.pos }, color: 0xffe49c, scale: 0.85 });
      }
      if (events.wallJumped) {
        this.audio.playSfx('jump', 1.25);
        this.vfx?.emit({ type: 'dust', pos: { ...this.player.pos }, scale: 0.8 });
      }
      if (events.beganGliding) {
        this.audio.playSfx('glide');
      }
      if (events.bounced) {
        this.audio.playSfx('crate_bounce', 1.15);
        this.input.rumble(0.28, 75);
      }
      if (events.spinStarted) {
        this.audio.playSfx('spin');
        this.vfx?.emit({
          type: 'spin_ring',
          pos: { x: this.player.pos.x, y: this.player.pos.y + 0.9, z: this.player.pos.z },
          color: 0xffb36b,
          scale: 1.0,
        });
      }
      if (events.rollStarted) {
        this.audio.playSfx('roll');
        this.cameraCtrl.punchFov(6, 0.25);
        this.vfx?.emit({ type: 'dust', pos: { ...this.player.pos }, scale: 0.9 });
      }
      if (events.groundPoundStarted) {
        this.audio.playSfx('ground_pound', 1.2);
      }
      if (events.groundPoundLanded) {
        this.audio.playSfx('ground_pound', 0.85);
        this.cameraCtrl.addShake(0.32, 0.22);
        this.input.rumble(0.55, 130);
        this.vfx?.emit({
          type: 'shockwave',
          pos: { x: this.player.pos.x, y: this.player.pos.y + 0.08, z: this.player.pos.z },
          color: 0xffcf6e,
          scale: 1.2,
        });
        this.crates.onPlayerGroundPound(this.player.pos, 2.2);
        this.enemies.damageInRadius(this.player.pos, 2.6);
      } else if (events.landed && events.landSpeed > 6) {
        this.vfx?.emit({ type: 'dust', pos: { ...this.player.pos }, scale: 0.65 });
      }

      // Crate step / stomp / head bonk hooks
      if (events.activePlatformId) {
        this.crates.onPlayerStep(events.activePlatformId);
      }
      for (const boxId of events.landedOnBoxIds) {
        if (events.landed && events.landSpeed > 2.0) {
          this.crates.onPlayerStomp(boxId);
        }
      }
      for (const boxId of events.bonkedBoxIds) {
        this.crates.onPlayerStomp(boxId);
      }

      // Active spin / roll hitbox against crates & enemies
      if (this.player.spinTimer > 0 || this.player.rollTimer > 0) {
        const radius = this.player.spinTimer > 0 ? SPIN_RADIUS : 1.05;
        this.crates.onPlayerSpinOrRoll(this.player.pos, radius);
        this.enemies.damageInRadius(this.player.pos, radius);
      }

      // Keep Kira's face expression fresh
      if (this.player.invulnTimer <= 0.6) {
        if (this.player.spinTimer > 0 || this.player.groundPounding || this.player.rollTimer > 0) {
          this.kira.setExpression('determined');
        } else {
          this.kira.clearExpressionOverride();
        }
      }
    } else {
      // Slightly decay invuln timer in barrel
      if (this.player.invulnTimer > 0) {
        this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
      }
    }

    // Update InteractiveProps (platforms, barrels, hazards, collectibles, checkpoints, goal)
    const propRes = this.props.update(dt, this.totalTime, this.player, input);
    if (propRes.enterBarrelId) {
      this.player.inBarrelId = propRes.enterBarrelId;
      this.player.vel = { x: 0, y: 0, z: 0 };
      this.player.grounded = false;
      this.player.doubleJumpUsed = false;
      this.player.groundPounding = false;
      this.player.tailGliding = false;
      const bDef = this.activeLevel.barrels.find((b) => b.id === propRes.enterBarrelId);
      if (bDef) {
        this.prevBarrelPos = { ...bDef.pos };
        this.player.pos = { x: bDef.pos.x, y: bDef.pos.y - 0.6, z: bDef.pos.z };
      }
    }
    if (propRes.exitBarrel && propRes.launchVel) {
      this.player.inBarrelId = null;
      if (this.prevBarrelPos) {
        this.player.pos.x = this.prevBarrelPos.x;
        this.player.pos.y = this.prevBarrelPos.y - 0.3;
        this.player.pos.z = this.prevBarrelPos.z;
      }
      this.player.vel = { ...propRes.launchVel };
      this.player.grounded = false;
      this.player.doubleJumpUsed = false;
      this.player.facingYaw = Math.atan2(propRes.launchVel.x, propRes.launchVel.z);
      this.cameraCtrl.punchFov(10, 0.38);
      this.prevBarrelPos = null;
    }
    if (propRes.bounceVelY && propRes.bounceVelY > this.player.vel.y) {
      this.player.vel.y = propRes.bounceVelY;
      this.player.grounded = false;
      this.player.doubleJumpUsed = false;
      this.player.groundPounding = false;
    }
    if (propRes.hurt) {
      this.damagePlayer();
    }
    if (propRes.checkpointActivated) {
      this.checkpointPos = { ...propRes.checkpointActivated.pos };
      this.hud.showToast('¡Punto de control guardado!', 1800);
    }
    if (propRes.reachedGoal) {
      this.completeLevel();
      return;
    }

    // Update Crates & Enemies
    this.crates.update(dt, this.player);
    const enemyRes = this.enemies.update(dt, this.player);
    if (enemyRes.bouncePlayerVelY) {
      this.player.vel.y = enemyRes.bouncePlayerVelY;
      this.player.grounded = false;
      this.player.doubleJumpUsed = false;
      this.player.groundPounding = false;
    }
    if (enemyRes.hurtPlayer) {
      this.damagePlayer();
    }

    // Update Level 5 Boss (Lord Kitsunebi)
    if (this.boss && this.activeLevel.bossConfig) {
      const bc = this.activeLevel.bossConfig;
      if (!this.boss.isActive() && !this.boss.isDefeated()) {
        const dx = this.player.pos.x - bc.arenaCenter.x;
        const dz = this.player.pos.z - bc.arenaCenter.z;
        if (dx * dx + dz * dz <= (bc.arenaRadius + 3.5) * (bc.arenaRadius + 3.5)) {
          this.boss.activate();
          this.audio.playTrack('boss');
          this.hud.showToast('¡LORD KITSUNEBI DESPIERTA!', 2400);
        }
      }
      if (this.boss.isActive() && !this.boss.isDefeated()) {
        const bossRes = this.boss.update(dt, this.player);
        if (bossRes.bouncePlayerVelY) {
          this.player.vel.y = bossRes.bouncePlayerVelY;
          this.player.grounded = false;
          this.player.doubleJumpUsed = false;
        }
        if (bossRes.hurtPlayer) {
          this.damagePlayer(bc.arenaCenter);
        }
        if (bossRes.justDefeated) {
          this.props.setGoalLocked(false);
          this.audio.playSfx('victory', 1.05);
          this.audio.playTrack('level5');
          this.hud.showToast('¡Lord Kitsunebi derrotado! ¡Portal Torii abierto!', 3000);
          for (let i = 0; i < 4; i++) {
            this.vfx?.emit({
              type: 'firework',
              pos: {
                x: bc.arenaCenter.x + (Math.random() - 0.5) * 10,
                y: bc.arenaCenter.y + 4 + Math.random() * 4,
                z: bc.arenaCenter.z + (Math.random() - 0.5) * 10,
              },
              color: i % 2 === 0 ? 0xffd45c : 0xff4fa3,
              scale: 1.4,
            });
          }
        }
      }
    }

    // Fall out of bounds check
    if (this.player.pos.y < this.activeLevel.killY) {
      this.audio.playSfx('hurt', 0.8);
      this.input.rumble(0.7, 200);
      this.player.hp = Math.max(0, this.player.hp - 1);
      if (this.player.hp <= 0) {
        this.mode = 'game_over';
        this.hud.hide();
        this.menus.showGameOver();
        return;
      } else {
        this.respawnAtCheckpoint(false);
        this.hud.showToast('¡Cuidado con el vacío!', 1500);
      }
    }

    // Update speedRatio for animator + sync visuals
    this.player.speedRatio = Math.min(1.5, Math.hypot(this.player.vel.x, this.player.vel.z) / RUN_SPEED);
    this.kira.updateVisuals(dt, this.player);
    this.biomeEnv?.update(dt, this.totalTime, this.player.pos);
    this.vfx?.update(dt);

    const bossFocus =
      this.boss && this.boss.isActive() && !this.boss.isDefeated()
        ? this.activeLevel.bossConfig?.arenaCenter ?? null
        : null;
    this.cameraCtrl.updateGameplay(
      dt,
      this.player.pos,
      this.player.vel,
      this.activeLevel.cameraZones,
      input.camX,
      input.camY,
      bossFocus
    );

    this.updateHud();
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.totalTime += dt;

    if (this.mode === 'title' || this.mode === 'world_map' || this.mode === 'victory_finale') {
      if (this.kira) {
        // Gentle continuous showcase turntable (starts facing forward at t=0)
        this.player.facingYaw =
          this.mode === 'title'
            ? this.totalTime * 0.48
            : Math.sin(this.totalTime * 0.45) * 0.78;
        this.player.anim = 'idle';
        this.kira.updateVisuals(dt, this.player);
      }
      this.biomeEnv?.update(dt, this.totalTime, { x: 0, y: 0, z: 0 });
      this.vfx?.update(dt);
      this.cameraCtrl.updateShowcase(this.totalTime, { x: 0, y: 1.02, z: 0 });
      if (this.mode === 'victory_finale') {
        this.fireworkTimer -= dt;
        if (this.fireworkTimer <= 0) {
          this.fireworkTimer = 0.7;
          this.vfx?.emit({
            type: 'firework',
            pos: {
              x: (Math.random() - 0.5) * 6,
              y: 3.2 + Math.random() * 2.2,
              z: -2.0 + (Math.random() - 0.5) * 3,
            },
            color: Math.random() > 0.5 ? 0xffd45c : 0xff62b0,
            scale: 1.15,
          });
        }
      }
    } else if (this.mode === 'playing') {
      this.stepGameplay(dt);
    } else if (this.mode === 'paused') {
      const inp = this.input.poll(this.player.grounded);
      if (inp.pausePressed) {
        this.resumeGame();
      }
      // Subtle ambient motion while paused
      this.biomeEnv?.update(dt * 0.25, this.totalTime, this.player.pos);
    } else if (this.mode === 'level_complete') {
      this.victoryDanceTimer += dt;
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0 && this.vfx) {
        this.fireworkTimer = 0.55;
        this.vfx.emit({
          type: 'firework',
          pos: {
            x: this.player.pos.x + (Math.random() - 0.5) * 8,
            y: this.player.pos.y + 3.5 + Math.random() * 3,
            z: this.player.pos.z + (Math.random() - 0.5) * 6,
          },
          color: Math.random() > 0.5 ? 0xffd45c : 0x5ef2ff,
          scale: 1.2,
        });
      }
      this.player.facingYaw += dt * 1.4;
      this.kira?.updateVisuals(dt, this.player);
      this.biomeEnv?.update(dt, this.totalTime, this.player.pos);
      this.vfx?.update(dt);
    }

    this.renderer.render(this.scene, this.cameraCtrl.camera);
    this.rafId = requestAnimationFrame(this.loop);
  };

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerdown', this.onFirstGesture);
    window.removeEventListener('keydown', this.onFirstGesture);
    this.clearScene();
    this.input.dispose();
    this.audio.dispose();
    this.hud.dispose();
    this.menus.dispose();
    this.renderer.dispose();
  }
}

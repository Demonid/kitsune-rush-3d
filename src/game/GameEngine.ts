import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  RUN_SPEED,
  SPIN_RADIUS,
  type HudState,
  type LevelDefinition,
  type LevelProgress,
  type LevelRank,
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

const SAVE_KEY = 'kitsune_rush_25d_save_v2';
const RESPAWN_FLASH_DURATION = 0.45;
const COMBO_DURATION = 2.6;
const FEVER_DURATION = 8.0;

const RANK_ORDER: Record<LevelRank, number> = {
  C: 1,
  B: 2,
  A: 3,
  S: 4,
};

function isValidRank(val: unknown): val is LevelRank {
  return val === 'S' || val === 'A' || val === 'B' || val === 'C';
}

function computeLevelRank(params: {
  deaths: number;
  cratesBroken: number;
  totalCrates: number;
  kiraLetters: [boolean, boolean, boolean, boolean];
  starCrystals: [boolean, boolean, boolean];
  clearTimeSec: number;
}): LevelRank {
  let score = 0;
  if (params.deaths === 0) score += 35;
  else if (params.deaths <= 1) score += 22;
  else if (params.deaths <= 3) score += 10;

  const crateRatio = params.totalCrates > 0 ? params.cratesBroken / params.totalCrates : 1;
  score += Math.round(crateRatio * 25);

  const kiraCount = params.kiraLetters.filter(Boolean).length;
  score += kiraCount * 5;

  const crystalCount = params.starCrystals.filter(Boolean).length;
  score += crystalCount * 5;

  if (params.clearTimeSec <= 75) score += 15;
  else if (params.clearTimeSec <= 120) score += 10;
  else if (params.clearTimeSec <= 180) score += 5;

  if (score >= 82) return 'S';
  if (score >= 62) return 'A';
  if (score >= 42) return 'B';
  return 'C';
}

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
      bestDeaths: null,
      bestRank: null,
    };
  }
  return {
    unlockedLevel: 1,
    unlockAll: false,
    levels,
    musicVolume: 0.45,
    sfxVolume: 0.72,
    muted: false,
    bloomEnabled: true,
    screenShakeEnabled: true,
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
      bloomEnabled:
        typeof parsed.bloomEnabled === 'boolean' ? parsed.bloomEnabled : base.bloomEnabled,
      screenShakeEnabled:
        typeof parsed.screenShakeEnabled === 'boolean'
          ? parsed.screenShakeEnabled
          : base.screenShakeEnabled,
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
            starCrystals:
              Array.isArray(p.starCrystals) && p.starCrystals.length === 3
                ? [Boolean(p.starCrystals[0]), Boolean(p.starCrystals[1]), Boolean(p.starCrystals[2])]
                : [false, false, false],
            bestTimeSec: typeof p.bestTimeSec === 'number' ? p.bestTimeSec : null,
            bestDeaths: typeof p.bestDeaths === 'number' ? p.bestDeaths : null,
            bestRank: isValidRank(p.bestRank) ? p.bestRank : null,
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
    pos: { x: spawn.x, y: spawn.y, z: 0 },
    vel: { x: 0, y: 0, z: 0 },
    facingYaw: Math.PI / 2, // facing right (+X) in 2.5D
    grounded: true,
    anim: 'idle',
    hp: 3,
    maxHp: 3,
    hasShield: false,
    invulnTimer: 0,
    spinTimer: 0,
    rollTimer: 0,
    airDashTimer: 0,
    airDashReady: true,
    feverTimer: 0,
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

  // Post-processing (UnrealBloom) with graceful fallback
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private useBloom = false;

  // Dynamic lights tracking Kira across 280m+ levels
  private shadowSunLight: THREE.DirectionalLight | null = null;
  private shadowSunOffset = new THREE.Vector3(14, 24, 18);
  private playerRimLight: THREE.PointLight | null = null;

  // Fast checkpoint respawn flash
  private readonly flashEl: HTMLDivElement;
  private respawnFlashTimer = 0;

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
  private showcasePetalTimer = 0;
  private showcaseHalo: THREE.Mesh | null = null;

  // Counters & timers
  private crateGems = 0;
  private enemyGems = 0;
  private deaths = 0;
  private elapsedSec = 0;
  private totalTime = 0;
  private hitStopTimer = 0;
  private slowMoTimer = 0;
  private slowMoScale = 1.0;
  private footstepDustTimer = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private feverGemMilestone = 100;
  private prevBarrelPos: Vec3 | null = null;
  private barrelZoomTimer = 0;
  private fireworkTimer = 0;
  private lastGamepadConnected = false;
  private lastGamepadName = '';
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private disposed = false;

  private colliderBuffer: SolidBox[] = [];

  private readonly onResize = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.cameraCtrl.setAspect(w / h);
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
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

    // WebGL2 stylized renderer + ACES filmic tone mapping
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.cameraCtrl = new CameraController(window.innerWidth / Math.max(1, window.innerHeight));
    this.cameraCtrl.setShakeEnabled(this.save.screenShakeEnabled);

    // Setup EffectComposer + UnrealBloomPass with graceful fallback
    this.initPostProcessing();

    // Respawn flash element
    this.flashEl = document.createElement('div');
    this.flashEl.className = 'kr-respawn-flash';
    this.uiRoot.appendChild(this.flashEl);

    this.input = new InputManager((connected, name) => {
      this.lastGamepadConnected = connected;
      this.lastGamepadName = connected ? name : '';
      this.menus.setGamepadStatus(connected, name);
      this.hud.showToast(
        connected ? `🎮 ${name} conectado` : `🎮 ${name} desconectado`,
        2600
      );
    });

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
        this.respawnAtCheckpoint(true, false);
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
      onSettingsChange: (bloom: boolean, screenShake: boolean) => {
        this.save.bloomEnabled = bloom;
        this.save.screenShakeEnabled = screenShake;
        this.cameraCtrl.setShakeEnabled(screenShake);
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

    this.showTitle();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private initPostProcessing(): void {
    try {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const composer = new EffectComposer(this.renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);

      const renderPass = new RenderPass(this.scene, this.cameraCtrl.camera);
      composer.addPass(renderPass);

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.36, // strength (keeps neon/lanterns glowing without washing out Kira's face)
        0.46, // radius
        0.90 // threshold
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      this.composer = composer;
      this.bloomPass = bloomPass;
      this.useBloom = true;
    } catch {
      this.composer = null;
      this.bloomPass = null;
      this.useBloom = false;
    }
  }

  private renderFrame(): void {
    if (this.save.bloomEnabled && this.useBloom && this.composer) {
      try {
        this.composer.render();
        return;
      } catch {
        this.useBloom = false;
      }
    }
    this.renderer.render(this.scene, this.cameraCtrl.camera);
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
      this.showcaseHalo = null;
    }
    this.shadowSunLight = null;
    this.playerRimLight = null;

    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
  }

  private attachDynamicShadowAndRimLights(): void {
    // Reuse biome's shadow-casting DirectionalLight if present, upgrading to 2048x2048
    let sun: THREE.DirectionalLight | null = null;
    this.scene.traverse((obj) => {
      if (!sun && obj instanceof THREE.DirectionalLight && obj.castShadow) {
        sun = obj;
      }
    });

    if (!sun) {
      sun = new THREE.DirectionalLight(0xfff2da, 1.35);
      sun.position.set(16, 26, 18);
      sun.castShadow = true;
      this.scene.add(sun);
    }

    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -26;
    sun.shadow.camera.right = 26;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -16;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 110;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.035;
    if (!sun.target.parent) {
      this.scene.add(sun.target);
    }
    this.shadowSunOffset.set(14, 24, 18);
    this.shadowSunLight = sun;

    // Warm rim light following Kira so she pops cleanly against dark twilight/volcanic worlds
    const rim = new THREE.PointLight(0xffb978, 2.8, 12, 1.5);
    rim.position.set(this.player.pos.x - 1.0, this.player.pos.y + 2.2, 2.6);
    this.scene.add(rim);
    this.playerRimLight = rim;
  }

  private updateDynamicLights(): void {
    if (this.shadowSunLight) {
      const tx = this.player.pos.x + 2.0;
      const ty = this.player.pos.y;
      this.shadowSunLight.target.position.set(tx, ty, 0);
      this.shadowSunLight.position.set(
        tx + this.shadowSunOffset.x,
        ty + this.shadowSunOffset.y,
        this.shadowSunOffset.z
      );
    }
    if (this.playerRimLight) {
      const dir = this.player.facingYaw >= 0 ? 1 : -1;
      this.playerRimLight.position.set(
        this.player.pos.x - dir * 1.15,
        this.player.pos.y + 2.35,
        2.5
      );
    }
  }

  private buildShowcaseScene(): void {
    this.clearScene();
    this.biomeEnv = buildBiomeEnvironment(this.scene, 'amber_forest');
    this.vfx = new VfxSystem(this.scene);

    const group = new THREE.Group();

    // Lush sunlit forest stone & moss pedestal
    const stoneBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.45, 2.95, 0.72, 36),
      new THREE.MeshStandardMaterial({
        color: 0x4f4842,
        roughness: 0.85,
        metalness: 0.05,
      })
    );
    stoneBase.position.y = -0.38;
    stoneBase.receiveShadow = true;
    group.add(stoneBase);

    const mossRing = new THREE.Mesh(
      new THREE.CylinderGeometry(2.22, 2.38, 0.22, 36),
      new THREE.MeshStandardMaterial({
        color: 0x5c8c42,
        roughness: 0.82,
        metalness: 0.02,
      })
    );
    mossRing.position.y = 0.0;
    mossRing.receiveShadow = true;
    group.add(mossRing);

    const topDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.96, 2.02, 0.14, 36),
      new THREE.MeshStandardMaterial({
        color: 0xd9a86c,
        roughness: 0.56,
        metalness: 0.08,
      })
    );
    topDeck.position.y = 0.06;
    topDeck.receiveShadow = true;
    group.add(topDeck);

    // Brushed gold pedestal trim
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(2.02, 0.065, 14, 56),
      new THREE.MeshStandardMaterial({
        color: 0xffd45c,
        emissive: 0xff9a3c,
        emissiveIntensity: 0.55,
        roughness: 0.28,
        metalness: 0.78,
      })
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.11;
    group.add(trim);

    // Small sculpted bush tufts flanking pedestal (zero floating cones!)
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4a7f34, roughness: 0.85 });
    const autumnMat = new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.78 });
    const tuftPositions: Array<[number, number, number, number, boolean]> = [
      [-1.85, 0.22, -0.85, 0.34, false],
      [-1.58, 0.18, -1.12, 0.24, true],
      [1.82, 0.24, -0.78, 0.36, true],
      [1.55, 0.16, -1.08, 0.24, false],
    ];
    for (const [x, y, z, r, isAutumn] of tuftPositions) {
      const tuft = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        isAutumn ? autumnMat : tuftMat
      );
      tuft.position.set(x, y, z);
      tuft.scale.set(1.2, 0.78, 1.0);
      tuft.castShadow = true;
      tuft.receiveShadow = true;
      group.add(tuft);
    }

    // Grand glowing Torii Arch framing Kira behind the pedestal
    const torii = new THREE.Group();
    torii.position.set(0, 0, -2.55);

    const vermilion = new THREE.MeshStandardMaterial({
      color: 0xc92c2c,
      emissive: 0x5c0a0a,
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.12,
    });
    const darkTrim = new THREE.MeshStandardMaterial({
      color: 0x261d24,
      roughness: 0.52,
      metalness: 0.25,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd56a,
      emissive: 0xff9d2e,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.85,
    });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfff0b8,
      emissive: 0xffa63d,
      emissiveIntensity: 1.55,
      roughness: 0.3,
    });

    for (const side of [-1, 1]) {
      const x = side * 1.9;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.48, 12), darkTrim);
      plinth.position.set(x, 0.24, 0);
      torii.add(plinth);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.15, 16), vermilion);
      pillar.position.set(x, 2.32, 0);
      pillar.castShadow = true;
      torii.add(pillar);

      // Hanging glowing paper lantern
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 6), darkTrim);
      cord.position.set(side * 1.48, 3.12, 0.22);
      torii.add(cord);

      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), lanternMat);
      lantern.scale.set(0.9, 1.18, 0.9);
      lantern.position.set(side * 1.48, 2.78, 0.22);
      torii.add(lantern);

      const lanternLight = new THREE.PointLight(0xffb454, 1.4, 6);
      lanternLight.position.set(side * 1.48, 2.78, 0.45);
      torii.add(lanternLight);
    }

    // Lower crossbeam (nuki)
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.24, 0.26), vermilion);
    nuki.position.set(0, 3.45, 0);
    torii.add(nuki);

    // Center gold plaque (gakuzuka)
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.16), darkTrim);
    plaque.position.set(0, 3.84, 0.04);
    torii.add(plaque);
    const plaqueEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.18), goldMat);
    plaqueEmblem.position.set(0, 3.84, 0.05);
    torii.add(plaqueEmblem);

    // Upper beam (kasagi) + cap
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.34, 0.48), vermilion);
    kasagi.position.set(0, 4.3, 0);
    torii.add(kasagi);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(5.88, 0.16, 0.58), darkTrim);
    cap.position.set(0, 4.5, 0);
    torii.add(cap);

    // Slight ornamental tips curving up
    for (const side of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.58), darkTrim);
      tip.position.set(side * 3.04, 4.62, 0);
      tip.rotation.z = side * 0.26;
      torii.add(tip);
    }

    group.add(torii);

    // Warm bloom halo floating cleanly behind Kira's shoulders (never clips pedestal rim)
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.90, 0.028, 14, 64),
      new THREE.MeshBasicMaterial({
        color: 0xffcf6e,
        transparent: true,
        opacity: 0.62,
      })
    );
    halo.position.set(0, 1.56, -1.08);
    group.add(halo);
    this.showcaseHalo = halo;

    // Balanced warm showcase lighting so Kira's eyes/face pop cleanly without bloom washout
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 0.92);
    keyLight.position.set(3.2, 4.6, 5.4);
    group.add(keyLight);

    const rimLight = new THREE.PointLight(0xffa85c, 2.2, 11);
    rimLight.position.set(-2.4, 2.4, -1.6);
    group.add(rimLight);

    this.showcaseGroup = group;
    this.scene.add(group);

    this.kira = new FoxGirlCharacter();
    this.kira.setExpression('happy');
    this.kira.root.position.set(0, 0.13, 0);
    this.scene.add(this.kira.root);
    this.scene.add(this.kira.shadowRing);

    this.player = createInitialPlayer({ x: 0, y: 0.13, z: 0 });
    this.player.facingYaw = 0.22;
    this.player.anim = 'idle';
    this.player.groundShadowY = 0.13;
    this.player.shadowValid = true;
    this.showcasePetalTimer = 0.1;
    this.cameraCtrl.updateShowcase(0, { x: 0, y: 1.15, z: 0 });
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
    this.input.syncButtons();

    this.clearScene();
    this.physics.reset();

    this.biomeEnv = buildBiomeEnvironment(this.scene, level.biome);
    this.vfx = new VfxSystem(this.scene);

    this.player = createInitialPlayer({ x: level.spawn.x, y: level.spawn.y, z: 0 });
    this.checkpointPos = { x: level.spawn.x, y: level.spawn.y, z: 0 };
    this.crateGems = 0;
    this.enemyGems = 0;
    this.deaths = 0;
    this.elapsedSec = 0;
    this.hitStopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1.0;
    this.footstepDustTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.feverGemMilestone = 100;
    this.setAudioIntensity(1.0);
    this.prevBarrelPos = null;
    this.barrelZoomTimer = 0;
    this.respawnFlashTimer = 0;
    this.flashEl.style.opacity = '0';

    this.attachDynamicShadowAndRimLights();

    // Kira protagonist
    this.kira = new FoxGirlCharacter();
    this.kira.clearExpressionOverride();
    this.kira.root.position.set(this.player.pos.x, this.player.pos.y, 0);
    this.scene.add(this.kira.root);
    this.scene.add(this.kira.shadowRing);

    // Interactive world props
    this.props = new InteractiveProps(this.scene, level, this.vfx, {
      onGem: (count, pos) => {
        this.audio.playSfx('gem', 1 + Math.min(0.45, this.comboCount * 0.04));
        this.checkFeverGemMilestone();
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
        this.checkFeverGemMilestone();
      },
    });

    // Crates
    this.crates = new CrateSystem(this.scene, level.crates, this.vfx, {
      onGems: (count: number) => {
        this.crateGems += count;
        this.checkFeverGemMilestone();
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
        this.player.airDashReady = true;
        this.player.airDashTimer = 0;
        this.player.groundPounding = false;
      },
      onHurtPlayer: (pos: Vec3) => {
        this.damagePlayer(pos);
      },
      onCheckpoint: (pos: Vec3) => {
        this.checkpointPos = { x: pos.x, y: pos.y + 0.6, z: 0 };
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

    // World Boss (all 5 world finale levels: 1-4, 2-4, 3-4, 4-4, 5-4)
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
          this.hud.showToast(`¡${level.bossConfig?.name ?? 'Jefe'} — Fase ${phase}!`, 2100);
          if (phase >= 3) {
            this.setAudioIntensity(1.12);
            this.audio.playSfx('boss_roar', 1.12);
          }
        },
      });
    }

    this.updateDynamicLights();
    this.cameraCtrl.snapTo(this.player.pos, level.cameraZones);
    this.audio.playTrack(this.trackForWorld(level.world));
    this.hud.showToast(`${level.code} • ${level.name}`, 2100);
    this.updateHud();
  }

  private trackForWorld(world: 1 | 2 | 3 | 4 | 5): TrackName {
    switch (world) {
      case 1: return 'level1';
      case 2: return 'level2';
      case 3: return 'level3';
      case 4: return 'level4';
      case 5: return 'level5';
    }
  }

  private setAudioIntensity(scale: number): void {
    const maybe = this.audio as unknown as { setIntensity?: (s: number) => void };
    maybe.setIntensity?.(scale);
  }

  private activateFever(): void {
    this.player.feverTimer = FEVER_DURATION;
    if (!this.player.hasShield) {
      this.player.hasShield = true;
    }
    this.audio.playSfx('fever');
    this.setAudioIntensity(1.10);
    this.input.rumble(0.65, 220);
    this.cameraCtrl.punchFov(4.0, 0.35);
    this.vfx?.emit({
      type: 'confetti',
      pos: { x: this.player.pos.x, y: this.player.pos.y + 1.8, z: 0 },
      scale: 1.3,
    });
    this.vfx?.spawnFloatingText(
      { x: this.player.pos.x, y: this.player.pos.y + 2.45, z: 0 },
      '¡FIEBRE KITSUNE!',
      '#ffd45c'
    );
    this.hud.showToast('🔥 ¡FIEBRE KITSUNE! Velocidad + Escudo Espiritual', 2600);
  }

  private checkFeverGemMilestone(): void {
    if (!this.props) return;
    const total = this.props.getCollectedState().gems + this.crateGems + this.enemyGems;
    if (total >= this.feverGemMilestone) {
      while (total >= this.feverGemMilestone) {
        this.feverGemMilestone += 100;
      }
      if (this.player.feverTimer <= 0) {
        this.activateFever();
      }
    }
  }

  private bumpCombo(): void {
    this.comboCount++;
    this.comboTimer = COMBO_DURATION;
    if (this.comboCount === 10 && this.player.feverTimer <= 0) {
      this.activateFever();
    } else if (
      this.comboCount >= 5 &&
      (this.comboCount === 5 || this.comboCount === 8 || this.comboCount % 4 === 0)
    ) {
      this.vfx?.spawnFloatingText(
        { x: this.player.pos.x, y: this.player.pos.y + 2.1, z: 0 },
        `x${this.comboCount} COMBO!`,
        '#ffb84d'
      );
    }
  }

  private pauseGame(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.input.syncButtons();
    this.menus.showPause(this.save, this.input.getInputMode());
  }

  private resumeGame(): void {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    this.input.syncButtons();
    this.menus.hideAll();
  }

  private resetBossEncounter(): void {
    if (!this.activeLevel?.hasBoss || !this.activeLevel.bossConfig || !this.props) return;
    const maybeReset = this.boss as unknown as { reset?: () => void } | null;
    if (maybeReset && typeof maybeReset.reset === 'function') {
      maybeReset.reset();
    } else if (this.boss && !this.boss.isDefeated()) {
      this.boss.dispose();
      this.boss = new BossController(this.scene, this.activeLevel.bossConfig, this.vfx!, {
        onSfx: (sfx: SfxName, pitch?: number) => this.audio.playSfx(sfx, pitch),
        onRumble: (intensity: number, ms: number) => this.input.rumble(intensity, ms),
        onHitStop: (sec: number) => {
          this.hitStopTimer = Math.max(this.hitStopTimer, sec);
        },
        onShake: (intensity: number) => this.cameraCtrl.addShake(intensity, 0.3),
        onPhaseChange: (phase: number) => {
          this.hud.showToast(`¡${this.activeLevel?.bossConfig?.name ?? 'Jefe'} — Fase ${phase}!`, 2100);
          if (phase >= 3) {
            this.setAudioIntensity(1.12);
            this.audio.playSfx('boss_roar', 1.12);
          }
        },
      });
    }
    this.props.setGoalLocked(true);
    this.setAudioIntensity(this.player.feverTimer > 0 ? 1.10 : 1.0);
    this.audio.playTrack(this.trackForWorld(this.activeLevel.world));
  }

  private respawnAtCheckpoint(restoreHp = true, countAsDeath = false): void {
    if (!this.activeLevel) return;

    if (countAsDeath) {
      this.deaths += 1;
    }

    // Trigger crisp 0.45s golden-white flash
    this.respawnFlashTimer = RESPAWN_FLASH_DURATION;
    this.flashEl.style.opacity = '0.92';

    // Refresh crumbling platforms if props exposes helper
    const maybeProps = this.props as unknown as {
      resetCrumbling?: () => void;
      resetCrumblingPlatforms?: () => void;
    } | null;
    if (maybeProps?.resetCrumblingPlatforms) {
      maybeProps.resetCrumblingPlatforms();
    } else if (maybeProps?.resetCrumbling) {
      maybeProps.resetCrumbling();
    }

    // Reset boss if died inside an active boss room
    if (this.boss && this.boss.isActive() && !this.boss.isDefeated()) {
      this.resetBossEncounter();
    }

    this.player.pos = {
      x: this.checkpointPos.x,
      y: this.checkpointPos.y + 0.5,
      z: 0,
    };
    this.player.vel = { x: 0, y: 0, z: 0 };
    this.player.grounded = false;
    this.player.inBarrelId = null;
    this.player.groundPounding = false;
    this.player.tailGliding = false;
    this.player.doubleJumpUsed = false;
    this.player.airDashReady = true;
    this.player.airDashTimer = 0;
    this.player.feverTimer = 0;
    this.player.wallSliding = false;
    this.player.spinTimer = 0;
    this.player.rollTimer = 0;
    this.player.invulnTimer = 1.45;
    this.slowMoTimer = 0;
    this.slowMoScale = 1.0;
    this.setAudioIntensity(1.0);
    this.barrelZoomTimer = 0;
    this.prevBarrelPos = null;
    if (restoreHp) {
      this.player.hp = this.player.maxHp;
    }
    this.physics.reset();
    this.updateDynamicLights();
    this.cameraCtrl.snapTo(this.player.pos, this.activeLevel.cameraZones);
    this.vfx?.emit({
      type: 'sparkle',
      pos: { x: this.player.pos.x, y: this.player.pos.y + 0.9, z: 0 },
      color: 0xffd45c,
      scale: 1.0,
    });
  }

  private damagePlayer(sourcePos?: Vec3): void {
    if (this.player.invulnTimer > 0 || this.player.inBarrelId || this.mode !== 'playing') return;

    this.input.rumble(0.8, 220);
    this.cameraCtrl.addShake(0.45, 0.26);
    this.hitStopTimer = Math.max(this.hitStopTimer, 0.045);
    this.vfx?.emit({
      type: 'hurt_stars',
      pos: { x: this.player.pos.x, y: this.player.pos.y + 1.2, z: 0 },
      scale: 1.0,
    });

    if (sourcePos) {
      const dx = this.player.pos.x - sourcePos.x;
      const knockDir = dx === 0 ? (this.player.facingYaw >= 0 ? -1 : 1) : Math.sign(dx);
      this.player.vel.x = knockDir * 8.2;
      this.player.vel.y = 9.4;
      this.player.grounded = false;
    }

    if (this.player.hasShield) {
      this.player.hasShield = false;
      this.player.invulnTimer = 1.7;
      this.audio.playSfx('hurt', 1.25);
      this.hud.showToast('¡El Escudo Espiritual te protegió!', 1700);
      return;
    }

    this.player.hp = Math.max(0, this.player.hp - 1);
    this.player.invulnTimer = 1.65;
    this.player.anim = 'hurt';
    this.kira?.setExpression('hurt');
    this.audio.playSfx('hurt');

    if (this.player.hp <= 0) {
      // Fast snappy checkpoint respawn (increments deaths, refreshes crumbling/boss)
      this.respawnAtCheckpoint(true, true);
      this.hud.showToast('¡De vuelta al punto de control!', 1300);
    }
  }

  private completeLevel(): void {
    if (!this.activeLevel || !this.props || !this.crates) return;
    this.mode = 'level_complete';
    this.player.anim = 'victory';
    this.kira?.setExpression('happy');
    this.audio.playSfx('victory');
    this.input.rumble(0.55, 280);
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
      bestDeaths: null,
      bestRank: null,
    };

    const rank = computeLevelRank({
      deaths: this.deaths,
      cratesBroken: crateCounts.broken,
      totalCrates: crateCounts.total,
      kiraLetters: collected.kiraLetters,
      starCrystals: collected.starCrystals,
      clearTimeSec: this.elapsedSec,
    });
    const prevRankOrder = prev.bestRank ? RANK_ORDER[prev.bestRank] : 0;
    const isNewBestRank = RANK_ORDER[rank] > prevRankOrder;
    const bestRank: LevelRank = isNewBestRank ? rank : (prev.bestRank ?? rank);

    if (rank === 'S') {
      this.audio.playSfx('rank_s');
    }
    this.vfx?.emit({
      type: 'confetti',
      pos: { x: this.player.pos.x, y: this.player.pos.y + 2.4, z: 0 },
      scale: 1.5,
    });
    this.setAudioIntensity(1.0);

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
      bestDeaths:
        prev.bestDeaths === null
          ? this.deaths
          : Math.min(prev.bestDeaths, this.deaths),
      bestRank,
    };

    if (this.activeLevel.id >= this.save.unlockedLevel && this.activeLevel.id < LEVELS.length) {
      this.save.unlockedLevel = this.activeLevel.id + 1;
    }
    this.persistSave();

    const result: LevelCompleteResult = {
      levelId: this.activeLevel.id,
      levelCode: this.activeLevel.code,
      levelName: `${this.activeLevel.code} • ${this.activeLevel.name}`,
      gems: totalGemsEarned,
      totalGems: collected.totalGems,
      cratesBroken: crateCounts.broken,
      totalCrates: crateCounts.total,
      allCratesGem,
      kiraLetters: collected.kiraLetters,
      kiraComplete,
      starCrystals: collected.starCrystals,
      clearTimeSec: this.elapsedSec,
      deaths: this.deaths,
      rank,
      isNewBestRank,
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
      pos: { x: this.player.pos.x, y: this.player.pos.y + 0.9, z: 0 },
      color: next === 'magenta' ? 0xff3ca6 : 0x22e6f5,
      scale: 1.25,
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
        if (dx * dx + dy * dy <= hint.radius * hint.radius) {
          activeHint = inputMode === 'xbox' ? hint.textXbox : hint.textKb;
          break;
        }
      }
    }

    const hudState: HudState = {
      levelId: this.activeLevel.id,
      levelCode: this.activeLevel.code,
      levelName: this.activeLevel.name,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      hasShield: this.player.hasShield,
      deaths: this.deaths,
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
      comboTimerRatio: Math.max(0, Math.min(1, this.comboTimer / COMBO_DURATION)),
      airDashReady: this.player.airDashReady,
      feverActive: this.player.feverTimer > 0,
    };

    if (this.boss && this.boss.isActive() && !this.boss.isDefeated()) {
      const info = this.boss.getHudInfo() as {
        hp: number;
        maxHp: number;
        name: string;
        phase: number;
        subtitle?: string;
      };
      hudState.bossHp = info.hp;
      hudState.bossMaxHp = info.maxHp;
      hudState.bossName = info.name;
      hudState.bossPhase = info.phase;
      if (info.subtitle) {
        hudState.bossSubtitle = info.subtitle;
      }
    }

    this.hud.update(hudState);
  }

  private stepGameplay(dt: number): void {
    if (!this.activeLevel || !this.props || !this.crates || !this.enemies || !this.kira) return;

    const input = this.input.poll(this.player.grounded);
    this.lastGamepadConnected = input.gamepadConnected;
    this.lastGamepadName = input.gamepadName;

    if (input.pausePressed) {
      this.pauseGame();
      return;
    }
    if (input.resetCheckpointPressed) {
      this.audio.playSfx('ui_select', 0.9);
      this.respawnAtCheckpoint(true, false);
      return;
    }

    if (this.barrelZoomTimer > 0) {
      this.barrelZoomTimer = Math.max(0, this.barrelZoomTimer - dt);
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
          : null,
        Boolean(this.player.inBarrelId || this.barrelZoomTimer > 0)
      );
      return;
    }

    this.elapsedSec += dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    const prevFeverTimer = this.player.feverTimer;

    if (input.phasePressed && this.activeLevel.hasPhaseShift) {
      this.togglePhase();
    }

    // Build combined collider array for 2.5D XY Physics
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

      if (events.jumped) {
        this.audio.playSfx('jump');
        this.vfx?.emit({ type: 'dust', pos: { ...this.player.pos }, scale: 0.72 });
      }
      if (events.doubleJumped) {
        this.audio.playSfx('double_jump');
        this.vfx?.emit({ type: 'sparkle', pos: { ...this.player.pos }, color: 0xffe49c, scale: 0.85 });
      }
      if (events.wallJumped) {
        this.audio.playSfx('wall_jump');
        this.vfx?.emit({ type: 'dust', pos: { ...this.player.pos }, scale: 0.85 });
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
          pos: { x: this.player.pos.x, y: this.player.pos.y + 0.9, z: 0 },
          color: 0xffb36b,
          scale: 1.0,
        });
      }
      if (events.rollStarted) {
        this.audio.playSfx('roll');
        this.cameraCtrl.punchFov(3.5, 0.24);
        this.vfx?.emit({ type: 'dust', pos: { ...this.player.pos }, scale: 0.9 });
      }
      if (events.airDashStarted) {
        this.audio.playSfx('air_dash');
        this.cameraCtrl.punchFov(4.2, 0.28);
        this.input.rumble(0.42, 110);
        this.vfx?.emit({
          type: 'foxfire_dash',
          pos: { x: this.player.pos.x, y: this.player.pos.y + 0.85, z: 0 },
          color: 0xffa64d,
          scale: 1.15,
        });
      }
      if (events.skidStarted) {
        this.audio.playSfx('skid');
        this.vfx?.emit({
          type: 'skid_dust',
          pos: { x: this.player.pos.x, y: this.player.pos.y + 0.08, z: 0 },
          scale: 0.95,
        });
      }
      if (events.wallSlidingTick) {
        this.vfx?.emit({
          type: 'wall_spark',
          pos: {
            x: this.player.pos.x - this.player.wallNormalX * 0.42,
            y: this.player.pos.y + 0.75,
            z: 0,
          },
          color: 0xffbe55,
          scale: 0.85,
        });
      }
      if (
        this.player.grounded &&
        Math.abs(this.player.vel.x) > 6.6 &&
        this.player.rollTimer <= 0 &&
        this.player.spinTimer <= 0
      ) {
        this.footstepDustTimer -= dt;
        if (this.footstepDustTimer <= 0) {
          this.footstepDustTimer = 0.14;
          this.vfx?.emit({
            type: 'dust',
            pos: { x: this.player.pos.x, y: this.player.pos.y + 0.05, z: 0 },
            scale: 0.48,
          });
        }
      } else {
        this.footstepDustTimer = 0;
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
          pos: { x: this.player.pos.x, y: this.player.pos.y + 0.08, z: 0 },
          color: 0xffcf6e,
          scale: 1.25,
        });
        this.crates.onPlayerGroundPound(this.player.pos, 2.25);
        this.enemies.damageInRadius(this.player.pos, 2.65);
      } else if (events.landed && events.landSpeed > 6) {
        this.vfx?.emit({ type: 'dust', pos: { ...this.player.pos }, scale: 0.65 });
      }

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

      if (this.player.spinTimer > 0 || this.player.rollTimer > 0 || this.player.airDashTimer > 0) {
        const radius =
          this.player.spinTimer > 0
            ? SPIN_RADIUS
            : this.player.airDashTimer > 0
            ? 1.25
            : 1.05;
        this.crates.onPlayerSpinOrRoll(this.player.pos, radius);
        this.enemies.damageInRadius(this.player.pos, radius);
      }

      if (this.player.invulnTimer <= 0.6) {
        if (
          this.player.spinTimer > 0 ||
          this.player.groundPounding ||
          this.player.rollTimer > 0 ||
          this.player.airDashTimer > 0
        ) {
          this.kira.setExpression('determined');
        } else {
          this.kira.clearExpressionOverride();
        }
      }
    } else {
      if (this.player.invulnTimer > 0) {
        this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
      }
      if (this.player.feverTimer > 0) {
        this.player.feverTimer = Math.max(0, this.player.feverTimer - dt);
      }
    }

    if (prevFeverTimer > 0 && this.player.feverTimer <= 0) {
      const bossFinalPhase =
        this.boss && this.boss.isActive() && !this.boss.isDefeated() && this.boss.getHudInfo().phase >= 3;
      this.setAudioIntensity(bossFinalPhase ? 1.12 : 1.0);
    }

    // Ensure Z=0 lock before updating props/entities
    this.player.pos.z = 0;
    this.player.vel.z = 0;

    // Update InteractiveProps
    const propRes = this.props.update(dt, this.totalTime, this.player, input);
    if (propRes.enterBarrelId) {
      this.player.inBarrelId = propRes.enterBarrelId;
      this.player.vel = { x: 0, y: 0, z: 0 };
      this.player.grounded = false;
      this.player.doubleJumpUsed = false;
      this.player.airDashReady = true;
      this.player.airDashTimer = 0;
      this.player.groundPounding = false;
      this.player.tailGliding = false;
      const bDef = this.activeLevel.barrels.find((b) => b.id === propRes.enterBarrelId);
      if (bDef) {
        this.prevBarrelPos = { x: bDef.pos.x, y: bDef.pos.y, z: 0 };
        this.player.pos = { x: bDef.pos.x, y: bDef.pos.y - 0.6, z: 0 };
      }
    }
    if (propRes.exitBarrel && propRes.launchVel) {
      this.player.inBarrelId = null;
      if (this.prevBarrelPos) {
        this.player.pos.x = this.prevBarrelPos.x;
        this.player.pos.y = this.prevBarrelPos.y - 0.2;
        this.player.pos.z = 0;
      }
      this.player.vel = { x: propRes.launchVel.x, y: propRes.launchVel.y, z: 0 };
      this.player.grounded = false;
      this.player.doubleJumpUsed = false;
      this.player.airDashReady = true;
      this.player.airDashTimer = 0;
      this.player.facingYaw = propRes.launchVel.x >= 0 ? Math.PI / 2 : -Math.PI / 2;
      this.barrelZoomTimer = 0.85;
      this.cameraCtrl.punchFov(5.5, 0.36);
      this.prevBarrelPos = null;
    }
    if (propRes.bounceVelY && propRes.bounceVelY > this.player.vel.y) {
      this.player.vel.y = propRes.bounceVelY;
      this.player.grounded = false;
      this.player.doubleJumpUsed = false;
      this.player.airDashReady = true;
      this.player.airDashTimer = 0;
      this.player.groundPounding = false;
    }
    if (propRes.hurt) {
      this.damagePlayer();
    }
    if (propRes.checkpointActivated) {
      this.checkpointPos = { x: propRes.checkpointActivated.pos.x, y: propRes.checkpointActivated.pos.y, z: 0 };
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
      this.player.airDashReady = true;
      this.player.airDashTimer = 0;
      this.player.groundPounding = false;
    }
    if (enemyRes.hurtPlayer) {
      this.damagePlayer();
    }

    // World Boss Trigger & Update (for all 5 worlds' -4 finale stages)
    if (this.boss && this.activeLevel.bossConfig) {
      const bc = this.activeLevel.bossConfig;
      if (!this.boss.isActive() && !this.boss.isDefeated()) {
        const dx = this.player.pos.x - bc.arenaCenter.x;
        if (Math.abs(dx) <= bc.arenaRadius + 2.5) {
          this.boss.activate();
          this.audio.playSfx('boss_roar');
          this.audio.playTrack('boss');
          this.cameraCtrl.triggerBossIntro(bc.arenaCenter, 0.75);
          this.cameraCtrl.addShake(0.42, 0.45);
          this.input.rumble(0.65, 260);
          this.hud.showToast(`¡${bc.name.toUpperCase()}!`, 2400);
        }
      }
      if (this.boss.isActive() && !this.boss.isDefeated()) {
        // Softly keep Kira inside arena left/right bounds during boss fight
        const minArenaX = bc.arenaCenter.x - bc.arenaRadius + 0.6;
        const maxArenaX = bc.arenaCenter.x + bc.arenaRadius - 0.6;
        if (this.player.pos.x < minArenaX) {
          this.player.pos.x = minArenaX;
          if (this.player.vel.x < 0) this.player.vel.x = 0;
        } else if (this.player.pos.x > maxArenaX) {
          this.player.pos.x = maxArenaX;
          if (this.player.vel.x > 0) this.player.vel.x = 0;
        }

        const bossRes = this.boss.update(dt, this.player);
        if (bossRes.bouncePlayerVelY) {
          this.player.vel.y = bossRes.bouncePlayerVelY;
          this.player.grounded = false;
          this.player.doubleJumpUsed = false;
          this.player.airDashReady = true;
          this.player.airDashTimer = 0;
        }
        if (bossRes.hurtPlayer) {
          this.damagePlayer(bc.arenaCenter);
        }
        if (bossRes.justDefeated) {
          this.props.setGoalLocked(false);
          this.slowMoTimer = 0.65;
          this.slowMoScale = 0.22;
          this.audio.playSfx('boss_ko');
          this.audio.playSfx('victory', 1.05);
          this.setAudioIntensity(1.0);
          this.audio.playTrack(this.trackForWorld(this.activeLevel.world));
          this.cameraCtrl.addShake(0.65, 0.55);
          this.input.rumble(0.9, 420);
          this.hud.showToast(`¡${bc.name} derrotado! ¡Portal Torii abierto!`, 3000);
          this.vfx?.emit({
            type: 'boss_ko',
            pos: { x: bc.arenaCenter.x, y: bc.arenaCenter.y + 1.8, z: 0 },
            color: 0xffd45c,
            scale: 1.5,
          });
          this.vfx?.emit({
            type: 'confetti',
            pos: { x: bc.arenaCenter.x, y: bc.arenaCenter.y + 3.2, z: 0 },
            scale: 1.6,
          });
          for (let i = 0; i < 4; i++) {
            this.vfx?.emit({
              type: 'firework',
              pos: {
                x: bc.arenaCenter.x + (Math.random() - 0.5) * 12,
                y: bc.arenaCenter.y + 4 + Math.random() * 4,
                z: 0,
              },
              color: i % 2 === 0 ? 0xffd45c : 0xff4fa3,
              scale: 1.4,
            });
          }
        }
      }
    }

    // Void fall -> fast snappy checkpoint respawn (increments deaths)
    if (this.player.pos.y < this.activeLevel.killY) {
      this.audio.playSfx('hurt', 0.8);
      this.input.rumble(0.7, 200);
      this.respawnAtCheckpoint(true, true);
      this.hud.showToast('¡Cuidado con el vacío!', 1300);
      return;
    }

    this.player.speedRatio = Math.min(1.5, Math.abs(this.player.vel.x) / RUN_SPEED);
    this.kira.updateVisuals(dt, this.player);
    this.updateDynamicLights();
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
      bossFocus,
      Boolean(this.player.inBarrelId || this.barrelZoomTimer > 0)
    );

    this.updateHud();
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.totalTime += dt;

    // Fade respawn flash smoothly
    if (this.respawnFlashTimer > 0) {
      this.respawnFlashTimer = Math.max(0, this.respawnFlashTimer - dt);
      const t = this.respawnFlashTimer / RESPAWN_FLASH_DURATION;
      this.flashEl.style.opacity = (t * t * 0.92).toFixed(3);
    }

    if (this.mode === 'title' || this.mode === 'world_map' || this.mode === 'victory_finale') {
      if (this.kira) {
        this.player.facingYaw =
          this.mode === 'title'
            ? Math.sin(this.totalTime * 0.55) * 0.42
            : Math.sin(this.totalTime * 0.45) * 0.65;
        this.player.anim = 'idle';
        this.kira.updateVisuals(dt, this.player);
      }
      if (this.showcaseHalo) {
        this.showcaseHalo.rotation.z = this.totalTime * 0.3;
        const pulse = 1 + Math.sin(this.totalTime * 2.0) * 0.035;
        this.showcaseHalo.scale.set(pulse, pulse, 1);
      }
      // Drifting golden petals / firefly sparkles around the sunlit Torii diorama
      this.showcasePetalTimer -= dt;
      if (this.showcasePetalTimer <= 0 && this.vfx) {
        this.showcasePetalTimer = 0.28;
        this.vfx.emit({
          type: 'sparkle',
          pos: {
            x: (Math.random() - 0.5) * 4.8,
            y: 0.9 + Math.random() * 2.8,
            z: -1.6 + Math.random() * 2.4,
          },
          color: Math.random() > 0.35 ? 0xffd56a : 0xffa65e,
          scale: 0.55,
        });
      }
      this.biomeEnv?.update(dt, this.totalTime, { x: 0, y: 0, z: 0 });
      this.vfx?.update(dt);
      this.cameraCtrl.updateShowcase(this.totalTime, { x: 0, y: 1.15, z: 0 });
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
      if (this.slowMoTimer > 0) {
        this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
        this.stepGameplay(dt * this.slowMoScale);
        if (this.slowMoTimer <= 0) {
          this.slowMoScale = 1.0;
        }
      } else {
        this.stepGameplay(dt);
      }
    } else if (this.mode === 'paused') {
      const inp = this.input.poll(this.player.grounded);
      if (inp.pausePressed) {
        this.resumeGame();
      }
      this.biomeEnv?.update(dt * 0.25, this.totalTime, this.player.pos);
    } else if (this.mode === 'level_complete') {
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0 && this.vfx) {
        this.fireworkTimer = 0.55;
        this.vfx.emit({
          type: 'firework',
          pos: {
            x: this.player.pos.x + (Math.random() - 0.5) * 8,
            y: this.player.pos.y + 3.5 + Math.random() * 3,
            z: 0,
          },
          color: Math.random() > 0.5 ? 0xffd45c : 0x5ef2ff,
          scale: 1.2,
        });
      }
      this.player.facingYaw += dt * 1.4;
      this.kira?.updateVisuals(dt, this.player);
      this.updateDynamicLights();
      this.biomeEnv?.update(dt, this.totalTime, this.player.pos);
      this.vfx?.update(dt);
    }

    this.renderFrame();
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
    if (this.flashEl.parentElement) {
      this.flashEl.parentElement.removeChild(this.flashEl);
    }
    this.input.dispose();
    this.audio.dispose();
    this.hud.dispose();
    this.menus.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}

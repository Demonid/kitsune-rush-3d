// Shared constants and strict contracts for Kitsune Rush 2.5D

export const GRAVITY = -38;
export const JUMP_VELOCITY = 15.8;
export const DOUBLE_JUMP_VELOCITY = 14.2;
export const TAIL_GLIDE_MAX_FALL = -3.0;
export const WALK_SPEED = 6.5;
export const RUN_SPEED = 11.4;
export const ROLL_SPEED = 17.5;
export const ROLL_DURATION = 0.40;
export const AIR_DASH_SPEED = 20.5;
export const AIR_DASH_DURATION = 0.22;
export const WALL_SLIDE_MAX_FALL = -4.2;
export const WALL_JUMP_VEL_X = 12.0;
export const WALL_JUMP_VEL_Y = 15.2;
export const GROUND_POUND_VELOCITY = -29;
export const GROUND_POUND_PAUSE = 0.12;
export const SPIN_DURATION = 0.36;
export const SPIN_RADIUS = 1.75;
export const SPIN_COOLDOWN = 0.10;
export const PLAYER_RADIUS = 0.42;
export const PLAYER_HEIGHT = 1.75;
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER = 0.14;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type AnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'roll_dash'
  | 'air_dash'
  | 'skid'
  | 'jump'
  | 'double_jump'
  | 'tail_glide'
  | 'fall'
  | 'land'
  | 'spin_attack'
  | 'ground_pound'
  | 'wall_slide'
  | 'hurt'
  | 'victory';

export type LevelRank = 'S' | 'A' | 'B' | 'C';

export type BiomeId =
  | 'amber_forest'
  | 'cascade_ruins'
  | 'twilight_shrine'
  | 'volcanic_foundry'
  | 'starlight_citadel';

export type PhaseColor = 'magenta' | 'cyan';

export type CrateKind =
  | 'wood'
  | 'bounce'
  | 'tnt'
  | 'nitro'
  | 'iron'
  | 'iron_bounce'
  | 'checkpoint'
  | 'detonator';

export type EnemyKind = 'slime' | 'spiky_beetle' | 'wisp' | 'magma_spinner';

export type PlatformKind =
  | 'solid'
  | 'one_way'
  | 'moving'
  | 'crumbling'
  | 'bouncy'
  | 'phase_magenta'
  | 'phase_cyan'
  | 'wall_jump'
  | 'conveyor';

export interface PlatformDef {
  id: string;
  pos: Vec3;
  size: Vec3;
  kind: PlatformKind;
  moveOffset?: Vec3;
  moveSpeed?: number;
  conveyorVel?: Vec3;
  visualStyle?: string;
}

export interface CrateDef {
  id: string;
  pos: Vec3;
  kind: CrateKind;
  rewardGems?: number;
}

export interface EnemyDef {
  id: string;
  pos: Vec3;
  kind: EnemyKind;
  patrolOffset?: Vec3;
  speed?: number;
}

export interface BarrelDef {
  id: string;
  pos: Vec3;
  targetDir: Vec3;
  launchPower: number;
  autoFire?: boolean;
  rotateSpeed?: number;
  aimYawRange?: [number, number];
}

export interface CollectibleDef {
  id: string;
  pos: Vec3;
  kind: 'gem' | 'kira_letter' | 'star_crystal' | 'shield_mask' | 'heart';
  letterIndex?: 0 | 1 | 2 | 3;
  crystalIndex?: 0 | 1 | 2;
}

export interface HazardDef {
  id: string;
  pos: Vec3;
  kind: 'fire_bar' | 'lava_geyser' | 'spike_strip' | 'saw_blade';
  radius?: number;
  speed?: number;
  period?: number;
  size?: Vec3;
  moveOffset?: Vec3;
  swingLength?: number;
}

export interface CameraZoneDef {
  minZ: number;
  maxZ: number;
  minX: number;
  maxX: number;
  offset: Vec3;
  lookAhead: Vec3;
  mode: 'behind' | 'side' | 'angled';
}

export interface CheckpointDef {
  id: string;
  pos: Vec3;
  order: number;
}

export interface BossConfig {
  arenaCenter: Vec3;
  arenaRadius: number;
  maxHp: number;
  name: string;
  worldId: 1 | 2 | 3 | 4 | 5;
}

export interface LevelDefinition {
  id: number;
  world: 1 | 2 | 3 | 4 | 5;
  stage: 1 | 2 | 3 | 4;
  code: string;
  slug: string;
  name: string;
  subtitle: string;
  biome: BiomeId;
  difficulty: number;
  difficultyLabel: string;
  spawn: Vec3;
  goalPos: Vec3;
  killY: number;
  hasPhaseShift: boolean;
  hasBoss?: boolean;
  bossConfig?: BossConfig;
  platforms: PlatformDef[];
  crates: CrateDef[];
  enemies: EnemyDef[];
  barrels: BarrelDef[];
  collectibles: CollectibleDef[];
  hazards: HazardDef[];
  checkpoints: CheckpointDef[];
  cameraZones: CameraZoneDef[];
  tutorialHints?: Array<{
    pos: Vec3;
    radius: number;
    textXbox: string;
    textKb: string;
  }>;
}

export interface InputState {
  moveX: number;
  moveY: number;
  camX: number;
  camY: number;
  jumpHeld: boolean;
  jumpPressed: boolean;
  spinPressed: boolean;
  rollPressed: boolean;
  groundPoundPressed: boolean;
  phasePressed: boolean;
  pausePressed: boolean;
  resetCheckpointPressed: boolean;
  inputMode: 'xbox' | 'keyboard';
  gamepadConnected: boolean;
  gamepadName: string;
}

export interface PlayerState {
  pos: Vec3;
  vel: Vec3;
  facingYaw: number;
  grounded: boolean;
  anim: AnimState;
  hp: number;
  maxHp: number;
  hasShield: boolean;
  invulnTimer: number;
  spinTimer: number;
  rollTimer: number;
  airDashTimer: number;
  airDashReady: boolean;
  feverTimer: number;
  groundPounding: boolean;
  tailGliding: boolean;
  doubleJumpUsed: boolean;
  wallSliding: boolean;
  wallNormalX: number;
  wallNormalZ: number;
  inBarrelId: string | null;
  activePhase: PhaseColor;
  groundShadowY: number;
  shadowValid: boolean;
  speedRatio: number;
}

export interface HudState {
  levelId: number;
  levelCode: string;
  levelName: string;
  hp: number;
  maxHp: number;
  hasShield: boolean;
  deaths: number;
  gems: number;
  totalGems: number;
  cratesBroken: number;
  totalCrates: number;
  kiraLetters: [boolean, boolean, boolean, boolean];
  starCrystals: [boolean, boolean, boolean];
  activePhase: PhaseColor;
  hasPhaseShift: boolean;
  inputMode: 'xbox' | 'keyboard';
  gamepadConnected: boolean;
  gamepadName: string;
  bossHp?: number;
  bossMaxHp?: number;
  bossName?: string;
  bossSubtitle?: string;
  bossPhase?: number;
  elapsedSec: number;
  activeHint: string | null;
  comboCount: number;
  comboTimerRatio: number;
  airDashReady: boolean;
  feverActive: boolean;
}

export interface LevelProgress {
  completed: boolean;
  bestGems: number;
  allCratesGem: boolean;
  kiraComplete: boolean;
  starCrystals: [boolean, boolean, boolean];
  bestTimeSec: number | null;
  bestDeaths: number | null;
  bestRank?: LevelRank | null;
}

export interface SaveData {
  unlockedLevel: number;
  unlockAll: boolean;
  levels: Record<number, LevelProgress>;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  bloomEnabled: boolean;
  screenShakeEnabled: boolean;
}

export type SfxName =
  | 'jump'
  | 'double_jump'
  | 'glide'
  | 'spin'
  | 'roll'
  | 'air_dash'
  | 'skid'
  | 'fever'
  | 'boss_roar'
  | 'boss_ko'
  | 'rank_s'
  | 'stomp'
  | 'crate_break'
  | 'crate_bounce'
  | 'tnt_tick'
  | 'explosion'
  | 'gem'
  | 'kira_letter'
  | 'star_crystal'
  | 'barrel_blast'
  | 'phase_shift'
  | 'checkpoint'
  | 'shield'
  | 'hurt'
  | 'victory'
  | 'boss_hit'
  | 'ground_pound'
  | 'wall_jump'
  | 'ui_select';

export type TrackName =
  | 'menu'
  | 'level1'
  | 'level2'
  | 'level3'
  | 'level4'
  | 'level5'
  | 'boss';

export interface VfxEvent {
  type:
    | 'dust'
    | 'splinter'
    | 'explosion'
    | 'sparkle'
    | 'spin_ring'
    | 'firework'
    | 'shockwave'
    | 'cannon_blast'
    | 'phase_burst'
    | 'hurt_stars'
    | 'hit_pop'
    | 'foxfire_dash'
    | 'wall_spark'
    | 'skid_dust'
    | 'boss_ko'
    | 'confetti';
  pos: Vec3;
  color?: number;
  scale?: number;
}

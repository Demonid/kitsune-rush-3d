import type {
  BarrelDef,
  CameraZoneDef,
  CheckpointDef,
  CollectibleDef,
  CrateDef,
  CrateKind,
  EnemyDef,
  HazardDef,
  PlatformDef,
} from '../../types';

/** Default Z thickness on the z = 0 gameplay plane. */
export const SOLID_Z = 3.6;
export const ONE_WAY_Z = 3.2;

/**
 * Helper to place solid ground/ledge platforms by exact left/right edges and top surface Y.
 * Keeps every playable surface strictly centered on z = 0.
 */
export function solid(
  id: string,
  xLeft: number,
  xRight: number,
  topY: number,
  thickness = 2.8,
  visualStyle?: string
): PlatformDef {
  return {
    id,
    pos: { x: (xLeft + xRight) / 2, y: topY - thickness / 2, z: 0 },
    size: { x: xRight - xLeft, y: thickness, z: SOLID_Z },
    kind: 'solid',
    visualStyle,
  };
}

/** Semisolid jump-through platform (can jump up through from below, land on top). */
export function oneWay(
  id: string,
  xLeft: number,
  xRight: number,
  topY: number,
  visualStyle?: string
): PlatformDef {
  const thickness = 0.42;
  return {
    id,
    pos: { x: (xLeft + xRight) / 2, y: topY - thickness / 2, z: 0 },
    size: { x: xRight - xLeft, y: thickness, z: ONE_WAY_Z },
    kind: 'one_way',
    visualStyle,
  };
}

/** Moving platform oscillating from [xLeft..xRight, topY] by moveOffset in XY. */
export function moving(
  id: string,
  xLeft: number,
  xRight: number,
  topY: number,
  moveOffsetX: number,
  moveOffsetY: number,
  moveSpeed = 1.4,
  thickness = 1.2,
  visualStyle?: string
): PlatformDef {
  return {
    id,
    pos: { x: (xLeft + xRight) / 2, y: topY - thickness / 2, z: 0 },
    size: { x: xRight - xLeft, y: thickness, z: SOLID_Z },
    kind: 'moving',
    moveOffset: { x: moveOffsetX, y: moveOffsetY, z: 0 },
    moveSpeed,
    visualStyle,
  };
}

/** Crumbling platform that shakes and drops shortly after landing on it. */
export function crumbling(
  id: string,
  xLeft: number,
  xRight: number,
  topY: number,
  thickness = 1.1,
  visualStyle?: string
): PlatformDef {
  return {
    id,
    pos: { x: (xLeft + xRight) / 2, y: topY - thickness / 2, z: 0 },
    size: { x: xRight - xLeft, y: thickness, z: SOLID_Z },
    kind: 'crumbling',
    visualStyle,
  };
}

/** Bouncy mushroom/pad platform launching Kira upward. */
export function bouncy(
  id: string,
  xCenter: number,
  width: number,
  topY: number,
  thickness = 0.9,
  visualStyle?: string
): PlatformDef {
  return {
    id,
    pos: { x: xCenter, y: topY - thickness / 2, z: 0 },
    size: { x: width, y: thickness, z: SOLID_Z },
    kind: 'bouncy',
    visualStyle,
  };
}

/** Phase-Shift block (active when activePhase matches color). */
export function phase(
  id: string,
  xLeft: number,
  xRight: number,
  topY: number,
  color: 'magenta' | 'cyan',
  thickness = 1.1,
  visualStyle?: string
): PlatformDef {
  return {
    id,
    pos: { x: (xLeft + xRight) / 2, y: topY - thickness / 2, z: 0 },
    size: { x: xRight - xLeft, y: thickness, z: SOLID_Z },
    kind: color === 'magenta' ? 'phase_magenta' : 'phase_cyan',
    visualStyle,
  };
}

/** Vertical wall-jump column positioned by center X, bottom Y, and top Y. */
export function wallJump(
  id: string,
  xCenter: number,
  bottomY: number,
  topY: number,
  width = 1.6,
  visualStyle?: string
): PlatformDef {
  const height = topY - bottomY;
  return {
    id,
    pos: { x: xCenter, y: (bottomY + topY) / 2, z: 0 },
    size: { x: width, y: height, z: SOLID_Z },
    kind: 'wall_jump',
    visualStyle,
  };
}

/** Conveyor belt platform pushing Kira along X. */
export function conveyor(
  id: string,
  xLeft: number,
  xRight: number,
  topY: number,
  velX: number,
  thickness = 1.4,
  visualStyle?: string
): PlatformDef {
  return {
    id,
    pos: { x: (xLeft + xRight) / 2, y: topY - thickness / 2, z: 0 },
    size: { x: xRight - xLeft, y: thickness, z: SOLID_Z },
    kind: 'conveyor',
    conveyorVel: { x: velX, y: 0, z: 0 },
    visualStyle,
  };
}

/** Default gem reward per crate kind. */
function defaultCrateReward(kind: CrateKind): number {
  switch (kind) {
    case 'wood':
      return 3;
    case 'bounce':
      return 5;
    case 'iron':
    case 'iron_bounce':
      return 4;
    case 'tnt':
      return 2;
    default:
      return 0;
  }
}

export function crate(
  id: string,
  x: number,
  topY: number,
  kind: CrateKind,
  rewardGems?: number
): CrateDef {
  return {
    id,
    pos: { x, y: topY + 0.55, z: 0 },
    kind,
    rewardGems: rewardGems ?? defaultCrateReward(kind),
  };
}

export function crateStack(
  prefix: string,
  x: number,
  topY: number,
  kinds: CrateKind[]
): CrateDef[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}_${i}`,
    pos: { x, y: topY + 0.55 + i * 1.08, z: 0 },
    kind,
    rewardGems: defaultCrateReward(kind),
  }));
}

export function crateRow(
  prefix: string,
  xStart: number,
  topY: number,
  kinds: CrateKind[],
  spacing = 1.15
): CrateDef[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}_${i}`,
    pos: { x: xStart + i * spacing, y: topY + 0.55, z: 0 },
    kind,
    rewardGems: defaultCrateReward(kind),
  }));
}

/** Parabolic gem arc in XY guiding jump curves. */
export function gemArc(
  prefix: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  count: number,
  arcHeight: number
): CollectibleDef[] {
  const out: CollectibleDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    out.push({
      id: `${prefix}_${i}`,
      pos: {
        x: x0 + (x1 - x0) * t,
        y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * arcHeight,
        z: 0,
      },
      kind: 'gem',
    });
  }
  return out;
}

export function gemLine(
  prefix: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  count: number
): CollectibleDef[] {
  return gemArc(prefix, x0, y0, x1, y1, count, 0);
}

export function kira(
  id: string,
  x: number,
  y: number,
  letterIndex: 0 | 1 | 2 | 3
): CollectibleDef {
  return { id, pos: { x, y, z: 0 }, kind: 'kira_letter', letterIndex };
}

export function star(
  id: string,
  x: number,
  y: number,
  crystalIndex: 0 | 1 | 2
): CollectibleDef {
  return { id, pos: { x, y, z: 0 }, kind: 'star_crystal', crystalIndex };
}

export function shield(id: string, x: number, y: number): CollectibleDef {
  return { id, pos: { x, y, z: 0 }, kind: 'shield_mask' };
}

export function heart(id: string, x: number, y: number): CollectibleDef {
  return { id, pos: { x, y, z: 0 }, kind: 'heart' };
}

export function slime(
  id: string,
  x: number,
  topY: number,
  patrolRangeX: number,
  speed = 2.1
): EnemyDef {
  return {
    id,
    pos: { x, y: topY + 0.55, z: 0 },
    kind: 'slime',
    patrolOffset: { x: patrolRangeX, y: 0, z: 0 },
    speed,
  };
}

export function beetle(
  id: string,
  x: number,
  topY: number,
  patrolRangeX: number,
  speed = 2.4
): EnemyDef {
  return {
    id,
    pos: { x, y: topY + 0.55, z: 0 },
    kind: 'spiky_beetle',
    patrolOffset: { x: patrolRangeX, y: 0, z: 0 },
    speed,
  };
}

export function wisp(
  id: string,
  x: number,
  y: number,
  patrolX: number,
  patrolY: number,
  speed = 1.9
): EnemyDef {
  return {
    id,
    pos: { x, y, z: 0 },
    kind: 'wisp',
    patrolOffset: { x: patrolX, y: patrolY, z: 0 },
    speed,
  };
}

export function spinner(
  id: string,
  x: number,
  topY: number,
  patrolRangeX: number,
  speed = 2.8
): EnemyDef {
  return {
    id,
    pos: { x, y: topY + 0.65, z: 0 },
    kind: 'magma_spinner',
    patrolOffset: { x: patrolRangeX, y: 0, z: 0 },
    speed,
  };
}

/** 2.5D XY Blast Barrel (normalizes targetDir in XY, locks z = 0). */
export function barrel(
  id: string,
  x: number,
  y: number,
  dx: number,
  dy: number,
  launchPower: number,
  autoFire = false,
  rotateSpeed = 0
): BarrelDef {
  const len = Math.hypot(dx, dy) || 1;
  return {
    id,
    pos: { x, y, z: 0 },
    targetDir: { x: dx / len, y: dy / len, z: 0 },
    launchPower,
    autoFire,
    rotateSpeed,
  };
}

/** Sawblade patrolling back and forth on a rail in XY. */
export function sawRail(
  id: string,
  x: number,
  y: number,
  radius: number,
  moveOffsetX: number,
  moveOffsetY: number,
  speed = 2.2
): HazardDef {
  return {
    id,
    pos: { x, y, z: 0 },
    kind: 'saw_blade',
    radius,
    speed,
    moveOffset: { x: moveOffsetX, y: moveOffsetY, z: 0 },
  };
}

/** Pendulum sawblade swinging around (pivotX, pivotY) with given chain length. */
export function sawPendulum(
  id: string,
  pivotX: number,
  pivotY: number,
  swingLength: number,
  radius: number,
  speed = 1.8
): HazardDef {
  return {
    id,
    pos: { x: pivotX, y: pivotY, z: 0 },
    kind: 'saw_blade',
    radius,
    speed,
    swingLength,
  };
}

/** Ground spike strip placed across [xLeft..xRight] resting on topY. */
export function spikes(
  id: string,
  xLeft: number,
  xRight: number,
  topY: number,
  height = 0.72
): HazardDef {
  return {
    id,
    pos: { x: (xLeft + xRight) / 2, y: topY + height / 2, z: 0 },
    kind: 'spike_strip',
    size: { x: xRight - xLeft, y: height, z: 2.2 },
  };
}

/** Rotating fire bar centered at (x, y). */
export function fireBar(
  id: string,
  x: number,
  y: number,
  radius: number,
  speed = 1.8
): HazardDef {
  return {
    id,
    pos: { x, y, z: 0 },
    kind: 'fire_bar',
    radius,
    speed,
  };
}

/** Periodic lava/steam geyser erupting upward from baseY. */
export function lavaGeyser(
  id: string,
  x: number,
  baseY: number,
  height: number,
  period = 3.2
): HazardDef {
  return {
    id,
    pos: { x, y: baseY, z: 0 },
    kind: 'lava_geyser',
    size: { x: 2.0, y: height, z: 2.0 },
    period,
  };
}

export function checkpoint(
  id: string,
  x: number,
  topY: number,
  order: number
): CheckpointDef {
  return { id, pos: { x, y: topY, z: 0 }, order };
}

/** Standard 2.5D side-scrolling camera zone. */
export function sideCam(
  minX: number,
  maxX: number,
  offsetY = 2.3,
  offsetZ = 15.0
): CameraZoneDef {
  return {
    minZ: -10,
    maxZ: 10,
    minX,
    maxX,
    offset: { x: 0, y: offsetY, z: offsetZ },
    lookAhead: { x: 2.5, y: 1.0, z: 0 },
    mode: 'side',
  };
}

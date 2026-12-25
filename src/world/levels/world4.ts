import type {
  BarrelDef,
  CameraZoneDef,
  CheckpointDef,
  CollectibleDef,
  CrateDef,
  EnemyDef,
  HazardDef,
  LevelDefinition,
  PlatformDef,
  Vec3,
} from '../../types';

// Local 2.5D builders (gameplay strictly on z = 0, progression +X)
function plat(
  id: string,
  x1: number,
  x2: number,
  topY: number,
  thickness: number,
  kind: PlatformDef['kind'] = 'solid',
  extra: Partial<PlatformDef> = {}
): PlatformDef {
  const isOneWay = kind === 'one_way';
  return {
    id,
    pos: { x: (x1 + x2) / 2, y: topY - thickness / 2, z: 0 },
    size: { x: x2 - x1, y: thickness, z: isOneWay ? 3.2 : 3.6 },
    kind,
    visualStyle: extra.visualStyle ?? 'obsidian',
    ...extra,
  };
}

function oneWay(
  id: string,
  x1: number,
  x2: number,
  topY: number,
  extra: Partial<PlatformDef> = {}
): PlatformDef {
  return plat(id, x1, x2, topY, 0.44, 'one_way', extra);
}

function wallPillar(
  id: string,
  centerX: number,
  width: number,
  bottomY: number,
  topY: number
): PlatformDef {
  return {
    id,
    pos: { x: centerX, y: (bottomY + topY) / 2, z: 0 },
    size: { x: width, y: topY - bottomY, z: 3.6 },
    kind: 'wall_jump',
    visualStyle: 'obsidian',
  };
}

function gemArc(
  prefix: string,
  start: Vec3,
  end: Vec3,
  count: number,
  arcHeight: number
): CollectibleDef[] {
  const out: CollectibleDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    out.push({
      id: `${prefix}_${i}`,
      pos: {
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t + Math.sin(t * Math.PI) * arcHeight,
        z: 0,
      },
      kind: 'gem',
    });
  }
  return out;
}

function gemLine(
  prefix: string,
  x1: number,
  x2: number,
  y: number,
  count: number
): CollectibleDef[] {
  return gemArc(prefix, { x: x1, y, z: 0 }, { x: x2, y, z: 0 }, count, 0);
}

function crateStack(
  prefix: string,
  x: number,
  baseY: number,
  kinds: CrateDef['kind'][]
): CrateDef[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}_${i}`,
    pos: { x, y: baseY + 0.55 + i * 1.08, z: 0 },
    kind,
    rewardGems: kind === 'wood' ? 3 : kind === 'bounce' ? 5 : 2,
  }));
}

function crateRow(
  prefix: string,
  startX: number,
  baseY: number,
  spacing: number,
  kinds: CrateDef['kind'][]
): CrateDef[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}_${i}`,
    pos: { x: startX + i * spacing, y: baseY + 0.55, z: 0 },
    kind,
    rewardGems: kind === 'wood' ? 3 : kind === 'bounce' ? 5 : 2,
  }));
}

function kira(
  id: string,
  x: number,
  y: number,
  letterIndex: 0 | 1 | 2 | 3
): CollectibleDef {
  return { id, pos: { x, y, z: 0 }, kind: 'kira_letter', letterIndex };
}

function crystal(
  id: string,
  x: number,
  y: number,
  crystalIndex: 0 | 1 | 2
): CollectibleDef {
  return { id, pos: { x, y, z: 0 }, kind: 'star_crystal', crystalIndex };
}

function barrel2D(
  id: string,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  launchPower: number,
  autoFire: boolean,
  rotateSpeed?: number
): BarrelDef {
  const len = Math.hypot(dirX, dirY) || 1;
  return {
    id,
    pos: { x, y, z: 0 },
    targetDir: { x: dirX / len, y: dirY / len, z: 0 },
    launchPower,
    autoFire,
    ...(rotateSpeed ? { rotateSpeed } : {}),
  };
}

function stdCamZones(maxX: number): CameraZoneDef[] {
  return [
    {
      minZ: -10,
      maxZ: 10,
      minX: -20,
      maxX: maxX + 40,
      offset: { x: 0, y: 2.3, z: 15.0 },
      lookAhead: { x: 2.5, y: 0.8, z: 0 },
      mode: 'side',
    },
  ];
}

// ---------------------------------------------------------------------------
// 4-1 (id 13): Fundición Ardiente — fast conveyors, fire bars, lava geysers
// ---------------------------------------------------------------------------
const level4_1: LevelDefinition = {
  id: 13,
  world: 4,
  stage: 1,
  code: '4-1',
  slug: 'fundicion-ardiente',
  name: 'Fundición Ardiente',
  subtitle: 'Cintas rápidas, barras de fuego y géiseres de magma',
  biome: 'volcanic_foundry',
  difficulty: 8,
  difficultyLabel: 'Muy Difícil',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 224, y: 8.0, z: 0 },
  killY: -12,
  hasPhaseShift: false,
  platforms: [
    // Opening forge deck (top y=0)
    plat('l13_start', -4, 14, 0, 2.4),
    // Fast forward conveyor (top y=0)
    plat('l13_conv1', 18, 36, 0, 1.4, 'conveyor', {
      conveyorVel: { x: 6.2, y: 0, z: 0 },
    }),
    // Fire bar smelter plaza (top y=1.0)
    plat('l13_smelt', 40, 56, 1.0, 2.4),
    oneWay('l13_smelt_top', 43, 53, 4.4),
    // Reverse conveyor gauntlet against -5.4 push (top y=1.0)
    plat('l13_conv2', 60, 76, 1.0, 1.4, 'conveyor', {
      conveyorVel: { x: -5.4, y: 0, z: 0 },
    }),
    oneWay('l13_conv2_hi', 65, 72, 4.6),
    // Checkpoint 1 molten sanctuary (top y=2.0)
    plat('l13_cp1', 80, 93, 2.0, 2.4),
    // Magma stepping islands: crumbling + moving + bouncy
    plat('l13_cr1', 97, 102, 2.2, 1.2, 'crumbling'),
    plat('l13_mov1', 106, 111.5, 2.6, 1.2, 'moving', {
      moveOffset: { x: 4.5, y: 0, z: 0 },
      moveSpeed: 1.9,
    }),
    plat('l13_mid', 119, 129, 3.0, 2.2),
    plat('l13_cr2', 133, 137.5, 3.5, 1.2, 'crumbling'),
    // Checkpoint 2 (top y=4.0)
    plat('l13_cp2', 142, 155, 4.0, 2.4),
    // Double conveyor furnace + high smelter jump
    plat('l13_conv3', 159, 174, 4.0, 1.4, 'conveyor', {
      conveyorVel: { x: 6.5, y: 0, z: 0 },
    }),
    // Lower risky crumbling bonus ledge for Star Crystal 1
    plat('l13_low_bonus', 176, 181, 1.8, 1.2, 'crumbling'),
    // Bouncy pad launches onto upper foundry bridge
    plat('l13_bounce1', 179, 183.5, 4.4, 1.2, 'bouncy'),
    plat('l13_upper', 188, 206, 7.6, 2.0),
    oneWay('l13_upper_cat', 193, 203, 11.2),
    // Goal fortress (top y=8.0)
    plat('l13_goal', 210, 232, 8.0, 2.6),
  ],
  crates: [
    ...crateStack('l13_cs1', 6, 0, ['wood', 'bounce']),
    ...crateStack('l13_cs2', 10, 0, ['wood', 'iron']),
    ...crateRow('l13_csm', 44, 1.0, 1.8, ['wood', 'tnt', 'wood']),
    ...crateStack('l13_cs_hi', 48, 4.4, ['bounce', 'wood']),
    // CP1 crates
    { id: 'l13_cp1_c', pos: { x: 83, y: 2.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l13_ccp1', 89, 2.0, ['wood', 'wood']),
    { id: 'l13_n1', pos: { x: 91.2, y: 2.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Mid pier crates
    ...crateRow('l13_cmid', 121.5, 3.0, 1.6, ['wood', 'iron_bounce', 'tnt']),
    // CP2 crates
    { id: 'l13_cp2_c', pos: { x: 145, y: 4.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l13_ccp2', 151, 4.0, ['wood', 'bounce']),
    { id: 'l13_n2', pos: { x: 153, y: 4.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Upper bridge crates
    ...crateRow('l13_cup', 191, 7.6, 1.6, ['wood', 'wood', 'iron']),
    { id: 'l13_n3', pos: { x: 201, y: 8.15, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Goal plaza + detonator!
    { id: 'l13_det', pos: { x: 213.5, y: 8.55, z: 0 }, kind: 'detonator' },
    ...crateStack('l13_cg1', 216, 8.0, ['wood', 'bounce']),
    ...crateStack('l13_cg2', 218.2, 8.0, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l13_e1', pos: { x: 27, y: 0.7, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 4.5, y: 0, z: 0 }, speed: 2.8 },
    { id: 'l13_e2', pos: { x: 50, y: 2.0, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 2.9 },
    { id: 'l13_e3', pos: { x: 68, y: 2.0, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 4.0, y: 0, z: 0 }, speed: 3.1 },
    { id: 'l13_e4', pos: { x: 124, y: 4.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 3.2, y: 0, z: 0 }, speed: 3.0 },
    { id: 'l13_e5', pos: { x: 166, y: 5.2, z: 0 }, kind: 'wisp', patrolOffset: { x: 3.0, y: 0.9, z: 0 }, speed: 2.6 },
    { id: 'l13_e6', pos: { x: 196, y: 8.8, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 4.2, y: 0, z: 0 }, speed: 3.2 },
  ] as EnemyDef[],
  barrels: [],
  collectibles: [
    ...gemLine('l13_g1', 19, 34, 1.5, 6),
    ...gemArc('l13_g2', { x: 36, y: 1.4, z: 0 }, { x: 41, y: 2.2, z: 0 }, 3, 1.6),
    ...gemLine('l13_g3', 61, 75, 2.5, 5),
    ...gemArc('l13_g4', { x: 93, y: 3.0, z: 0 }, { x: 100, y: 3.2, z: 0 }, 4, 2.0),
    ...gemArc('l13_g5', { x: 129, y: 4.2, z: 0 }, { x: 141, y: 5.0, z: 0 }, 5, 2.2),
    ...gemLine('l13_g6', 160, 173, 5.5, 5),
    ...gemArc('l13_g7', { x: 181, y: 6.2, z: 0 }, { x: 190, y: 9.2, z: 0 }, 5, 2.6),
    ...gemLine('l13_g8', 206, 214, 9.6, 3),
    // 4 K-I-R-A
    kira('l13_k0', 48, 6.2, 0),
    kira('l13_k1', 111.5, 5.6, 1),
    kira('l13_k2', 184.5, 11.4, 2),
    kira('l13_k3', 205.5, 9.9, 3),
    // 3 Star Crystals
    crystal('l13_s0', 68.5, 6.3, 0),
    crystal('l13_s1', 178.5, 3.6, 1),
    crystal('l13_s2', 198, 12.9, 2),
    // Pickups
    { id: 'l13_sh1', pos: { x: 86, y: 3.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l13_ht1', pos: { x: 148, y: 5.4, z: 0 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l13_h_saw1', pos: { x: 26, y: 0.9, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 3.2, moveOffset: { x: 6.0, y: 0, z: 0 } },
    { id: 'l13_h_fb1', pos: { x: 48, y: 1.8, z: 0 }, kind: 'fire_bar', radius: 3.6, speed: 2.3 },
    { id: 'l13_h_lg1', pos: { x: 58, y: -1.5, z: 0 }, kind: 'lava_geyser', period: 3.0, radius: 1.4 },
    { id: 'l13_h_sp1', pos: { x: 67, y: 1.05, z: 0 }, kind: 'spike_strip', size: { x: 2.8, y: 0.5, z: 2.2 } },
    { id: 'l13_h_lg2', pos: { x: 95, y: -1.0, z: 0 }, kind: 'lava_geyser', period: 2.8, radius: 1.4 },
    { id: 'l13_h_lg3', pos: { x: 104, y: -0.5, z: 0 }, kind: 'lava_geyser', period: 3.1, radius: 1.4 },
    { id: 'l13_h_saw2', pos: { x: 124, y: 4.1, z: 0 }, kind: 'saw_blade', radius: 1.1, speed: 3.4, moveOffset: { x: 3.8, y: 0, z: 0 } },
    { id: 'l13_h_lg4', pos: { x: 140, y: 0.0, z: 0 }, kind: 'lava_geyser', period: 2.9, radius: 1.4 },
    { id: 'l13_h_fb2', pos: { x: 196, y: 8.4, z: 0 }, kind: 'fire_bar', radius: 3.5, speed: -2.4 },
    { id: 'l13_h_saw3', pos: { x: 204, y: 8.5, z: 0 }, kind: 'saw_blade', radius: 1.0, speed: 3.5, moveOffset: { x: 0, y: 2.6, z: 0 } },
  ] as HazardDef[],
  checkpoints: [
    { id: 'l13_chk1', pos: { x: 83, y: 2.0, z: 0 }, order: 1 },
    { id: 'l13_chk2', pos: { x: 145, y: 4.0, z: 0 }, order: 2 },
  ] as CheckpointDef[],
  cameraZones: stdCamZones(232),
  tutorialHints: [
    {
      pos: { x: 16, y: 1.0, z: 0 },
      radius: 7,
      textXbox: '¡Cintas veloces! Rueda (B) + salta (A) para cruzar géiseres',
      textKb: '¡Cintas veloces! Rueda (Shift) + salta (Espacio) para cruzar géiseres',
    },
  ],
};

// ---------------------------------------------------------------------------
// 4-2 (id 14): Carril de Magma — chained barrels, lava geysers, crumbling, saws
// ---------------------------------------------------------------------------
const level4_2: LevelDefinition = {
  id: 14,
  world: 4,
  stage: 2,
  code: '4-2',
  slug: 'carril-de-magma',
  name: 'Carril de Magma',
  subtitle: 'Barriles encadenados sobre lava, islas frágiles y sierras',
  biome: 'volcanic_foundry',
  difficulty: 8,
  difficultyLabel: 'Experta',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 242, y: 9.0, z: 0 },
  killY: -12,
  hasPhaseShift: false,
  platforms: [
    plat('l14_start', -4, 14, 0, 2.4),
    // Barrel Chain Alpha launches from x=18 -> 34 -> 50 -> landing deck 62..78
    plat('l14_cp1', 62, 78, 4.0, 2.4),
    // Crumbling magma run + moving slabs + high escape rafters
    plat('l14_cr1', 82, 87, 4.0, 1.2, 'crumbling'),
    oneWay('l14_raft1', 88, 95, 7.2),
    plat('l14_mov1', 91, 96.5, 4.2, 1.2, 'moving', {
      moveOffset: { x: 4.0, y: 0, z: 0 },
      moveSpeed: 2.0,
    }),
    plat('l14_cr2', 104, 108.5, 4.6, 1.2, 'crumbling'),
    plat('l14_mid', 112, 120, 4.8, 2.0),
    oneWay('l14_mid_hi', 113, 119, 8.2),
    // Checkpoint 2 (top y=5.0)
    plat('l14_cp2', 124, 138, 5.0, 2.4),
    // Barrel Chain Beta: 142 -> 160 -> 178 -> island 192..204
    plat('l14_b_land', 192, 204, 7.0, 2.2),
    // Final sawbridge
    plat('l14_cr3', 208, 213, 7.2, 1.2, 'crumbling'),
    plat('l14_bounce1', 217, 221, 7.4, 1.2, 'bouncy'),
    oneWay('l14_hi_star', 215, 223, 12.2),
    // Goal deck (top y=9.0)
    plat('l14_goal', 228, 250, 9.0, 2.6),
  ],
  crates: [
    ...crateStack('l14_cs1', 5, 0, ['wood', 'bounce']),
    ...crateStack('l14_cs2', 9, 0, ['wood', 'tnt']),
    // CP1 crates
    { id: 'l14_cp1_c', pos: { x: 66, y: 4.55, z: 0 }, kind: 'checkpoint' },
    ...crateRow('l14_ccp1', 71, 4.0, 1.6, ['wood', 'iron_bounce', 'wood']),
    { id: 'l14_n1', pos: { x: 76.2, y: 4.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Mid crates
    ...crateStack('l14_cmid', 116, 4.8, ['wood', 'wood']),
    // CP2 crates
    { id: 'l14_cp2_c', pos: { x: 127, y: 5.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l14_ccp2', 132, 5.0, ['wood', 'bounce']),
    { id: 'l14_n2', pos: { x: 135.2, y: 5.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Barrel landing island
    ...crateRow('l14_blc', 195, 7.0, 1.8, ['wood', 'tnt', 'wood']),
    { id: 'l14_n3', pos: { x: 201.5, y: 7.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Goal + detonator
    { id: 'l14_det', pos: { x: 231.5, y: 9.55, z: 0 }, kind: 'detonator' },
    ...crateStack('l14_cg1', 234, 9.0, ['wood', 'bounce']),
    ...crateStack('l14_cg2', 236.2, 9.0, ['wood', 'iron']),
  ],
  enemies: [
    { id: 'l14_e1', pos: { x: 72, y: 5.0, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 2.9 },
    { id: 'l14_e2', pos: { x: 93, y: 6.2, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.5, y: 0.9, z: 0 }, speed: 2.7 },
    { id: 'l14_e3', pos: { x: 116, y: 6.0, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 2.8, y: 0, z: 0 }, speed: 3.0 },
    { id: 'l14_e4', pos: { x: 198, y: 8.2, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 3.2, y: 0, z: 0 }, speed: 3.2 },
  ],
  barrels: [
    // Chain Alpha: exact XY ballistic arcs (gravity = -38)
    // 18,3.2 -> 34,5.0: vx=16, vy=19.25 -> t=1.0, y=3.2+19.25-19=3.45? Let's compute precisely:
    // y(t) = y0 + vy*t - 19*t^2. Want t=0.9s: vx=16/0.9=17.78, vy=(5.0-3.2+19*0.81)/0.9=19.1, P=26.1
    barrel2D('l14_b1', 18, 3.2, 17.8, 19.1, 26.1, true),
    // 34,5.0 -> 50,6.8: t=0.9s -> vx=17.8, vy=19.1, P=26.1
    barrel2D('l14_b2', 34, 5.0, 17.8, 19.1, 26.1, false),
    // 50,6.8 -> 65,6.5: t=0.85s -> vx=17.65, vy=(6.5-6.8+19*0.7225)/0.85=15.8, P=23.7
    barrel2D('l14_b3', 50, 6.8, 17.65, 15.8, 23.7, true),

    // Chain Beta: 142,8.0 -> 160,9.5 -> 178,10.5 -> 196,9.2
    // 142 -> 160 (dx=18, dy=1.5, t=0.95): vx=18.95, vy=(1.5+19*0.9025)/0.95=19.63, P=27.3
    barrel2D('l14_b4', 142, 8.0, 18.95, 19.63, 27.3, false, 1.4),
    // 160 -> 178 (dx=18, dy=1.0, t=0.95): vx=18.95, vy=(1.0+19*0.9025)/0.95=19.1, P=26.9
    barrel2D('l14_b5', 160, 9.5, 18.95, 19.1, 26.9, true),
    // 178 -> 196 (dx=18, dy=-1.3, t=0.95): vx=18.95, vy=(-1.3+19*0.9025)/0.95=16.68, P=25.25
    barrel2D('l14_b6', 178, 10.5, 18.95, 16.68, 25.25, true),
  ],
  collectibles: [
    ...gemArc('l14_g1', { x: 20, y: 4.5, z: 0 }, { x: 32, y: 6.2, z: 0 }, 5, 2.2),
    ...gemArc('l14_g2', { x: 36, y: 6.2, z: 0 }, { x: 48, y: 7.8, z: 0 }, 5, 2.2),
    ...gemArc('l14_g3', { x: 52, y: 7.8, z: 0 }, { x: 64, y: 6.4, z: 0 }, 5, 1.8),
    ...gemArc('l14_g4', { x: 84, y: 5.5, z: 0 }, { x: 106, y: 6.2, z: 0 }, 6, 2.4),
    ...gemArc('l14_g5', { x: 144, y: 9.2, z: 0 }, { x: 158, y: 10.6, z: 0 }, 5, 2.5),
    ...gemArc('l14_g6', { x: 162, y: 10.6, z: 0 }, { x: 176, y: 11.4, z: 0 }, 5, 2.5),
    ...gemArc('l14_g7', { x: 180, y: 11.2, z: 0 }, { x: 194, y: 9.5, z: 0 }, 5, 2.0),
    ...gemArc('l14_g8', { x: 210, y: 8.8, z: 0 }, { x: 229, y: 10.6, z: 0 }, 5, 2.8),
    // 4 K-I-R-A
    kira('l14_k0', 42, 9.9, 0),
    kira('l14_k1', 91.5, 9.0, 1),
    kira('l14_k2', 169, 14.3, 2),
    kira('l14_k3', 224.5, 11.5, 3),
    // 3 Star Crystals
    crystal('l14_s0', 26, 8.2, 0),
    crystal('l14_s1', 116, 10.2, 1),
    crystal('l14_s2', 219, 14.0, 2),
    // Pickups
    { id: 'l14_sh1', pos: { x: 69, y: 5.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l14_ht1', pos: { x: 129.5, y: 6.4, z: 0 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l14_h_lg1', pos: { x: 26, y: -1.5, z: 0 }, kind: 'lava_geyser', period: 3.1, radius: 1.7 },
    { id: 'l14_h_lg2', pos: { x: 42, y: -0.5, z: 0 }, kind: 'lava_geyser', period: 2.8, radius: 1.7 },
    { id: 'l14_h_saw1', pos: { x: 57.5, y: 11.5, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.1, swingLength: 4.0 },
    { id: 'l14_h_saw2', pos: { x: 98, y: 5.4, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 3.5, moveOffset: { x: 0, y: 2.6, z: 0 } },
    { id: 'l14_h_saw3', pos: { x: 116, y: 11.0, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.4, swingLength: 3.8 },
    { id: 'l14_h_lg3', pos: { x: 151, y: 1.5, z: 0 }, kind: 'lava_geyser', period: 3.0, radius: 1.8 },
    { id: 'l14_h_saw4', pos: { x: 169, y: 17.5, z: 0 }, kind: 'saw_blade', radius: 1.1, speed: 2.3, swingLength: 4.2 },
    { id: 'l14_h_lg4', pos: { x: 187, y: 2.0, z: 0 }, kind: 'lava_geyser', period: 2.7, radius: 1.8 },
    { id: 'l14_h_saw5', pos: { x: 210.5, y: 8.6, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 3.8, moveOffset: { x: 3.6, y: 0, z: 0 } },
  ],
  checkpoints: [
    { id: 'l14_chk1', pos: { x: 66, y: 4.0, z: 0 }, order: 1 },
    { id: 'l14_chk2', pos: { x: 127, y: 5.0, z: 0 }, order: 2 },
  ],
  cameraZones: stdCamZones(250),
  tutorialHints: [
    {
      pos: { x: 14, y: 1.5, z: 0 },
      radius: 7,
      textXbox: '¡Dispara los barriles (A) entre los géiseres y sierras!',
      textKb: '¡Dispara los barriles (Espacio) entre los géiseres y sierras!',
    },
  ],
};

// ---------------------------------------------------------------------------
// 4-3 (id 15): Crisol de Fases — conveyor + Phase-Shift + Nitro + wall-jump shaft
// ---------------------------------------------------------------------------
const level4_3: LevelDefinition = {
  id: 15,
  world: 4,
  stage: 3,
  code: '4-3',
  slug: 'crisol-de-fases',
  name: 'Crisol de Fases',
  subtitle: 'Cintas ardientes, cambios de fase, Nitro y chimenea vertical',
  biome: 'volcanic_foundry',
  difficulty: 9,
  difficultyLabel: 'Experta',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 246, y: 14.0, z: 0 },
  killY: -12,
  hasPhaseShift: true,
  platforms: [
    plat('l15_start', -4, 14, 0, 2.4),
    // Blistering conveyor into phase hops
    plat('l15_conv1', 18, 30, 0, 1.4, 'conveyor', {
      conveyorVel: { x: 6.8, y: 0, z: 0 },
    }),
    plat('l15_ph1_m', 34, 39.5, 0.8, 1.2, 'phase_magenta'),
    plat('l15_ph2_c', 44, 49.5, 1.8, 1.2, 'phase_cyan'),
    plat('l15_ph3_m', 54, 59.5, 2.6, 1.2, 'phase_magenta'),
    // Nitro corridor with overhead one_way bypass
    plat('l15_nitro_cor', 63, 81, 3.0, 2.2),
    oneWay('l15_nitro_top', 65, 79, 6.2),
    // Checkpoint 1 (top y=3.0)
    plat('l15_cp1', 85, 99, 3.0, 2.4),
    // Vertical wall-jump heat shaft! Inner face gap = 108.9 - 103.5 = 5.4m
    // Left wall starts at y=6.0 so Kira enters cleanly from CP1 (topY=3.0)
    wallPillar('l15_wl', 101.7, 3.6, 6.0, 13.0),
    wallPillar('l15_wr', 110.7, 3.6, 1.8, 13.0),
    plat('l15_shaft_floor', 99.0, 108.9, 3.0, 2.0),
    // Star Crystal 1 balcony accessible off upper wall-jump
    plat('l15_shaft_star', 113.5, 118.0, 13.0, 1.2, 'phase_cyan'),
    // Checkpoint 2 (top y=12.0)
    plat('l15_cp2', 118, 132, 12.0, 2.4),
    // Upper crucible sprint
    plat('l15_cr1', 136, 140.5, 12.0, 1.2, 'crumbling'),
    plat('l15_ph4_m', 145, 150.5, 12.4, 1.2, 'phase_magenta'),
    plat('l15_ph5_c', 155, 160.5, 12.8, 1.2, 'phase_cyan'),
    plat('l15_mov1', 165, 170.5, 12.8, 1.2, 'moving', {
      moveOffset: { x: 4.5, y: 0, z: 0 },
      moveSpeed: 2.1,
    }),
    plat('l15_bounce1', 178, 182.5, 12.8, 1.2, 'bouncy'),
    // Checkpoint 3 (top y=13.0)
    plat('l15_cp3', 188, 202, 13.0, 2.4),
    // Final reverse conveyor + phase hops
    plat('l15_conv2', 206, 218, 13.0, 1.4, 'conveyor', {
      conveyorVel: { x: -5.6, y: 0, z: 0 },
    }),
    plat('l15_ph6_m', 222, 227, 13.4, 1.2, 'phase_magenta'),
    plat('l15_ph7_c', 231, 235.5, 13.8, 1.2, 'phase_cyan'),
    oneWay('l15_fin_hi', 223, 231, 17.2),
    // Goal fortress (top y=14.0)
    plat('l15_goal', 239, 258, 14.0, 2.6),
  ],
  crates: [
    ...crateStack('l15_cs1', 5, 0, ['wood', 'bounce']),
    ...crateStack('l15_cs2', 9, 0, ['wood', 'wood']),
    // Nitro corridor crates
    { id: 'l15_nc1', pos: { x: 66.5, y: 3.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l15_nc2', pos: { x: 70.0, y: 3.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l15_nc3', pos: { x: 74.0, y: 3.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l15_nc4', pos: { x: 77.5, y: 3.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    ...crateRow('l15_nct', 68, 6.2, 2.2, ['wood', 'tnt', 'wood']),
    // CP1 crates
    { id: 'l15_cp1_c', pos: { x: 89, y: 3.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l15_ccp1', 94, 3.0, ['wood', 'bounce']),
    // CP2 crates
    { id: 'l15_cp2_c', pos: { x: 121.5, y: 12.55, z: 0 }, kind: 'checkpoint' },
    ...crateRow('l15_ccp2', 125.5, 12.0, 1.7, ['wood', 'iron', 'wood']),
    // CP3 crates
    { id: 'l15_cp3_c', pos: { x: 191.5, y: 13.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l15_ccp3', 197, 13.0, ['wood', 'bounce']),
    { id: 'l15_nc5', pos: { x: 199.5, y: 13.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Goal + detonator!
    { id: 'l15_det', pos: { x: 242, y: 14.55, z: 0 }, kind: 'detonator' },
    ...crateStack('l15_cg1', 249.5, 14.0, ['wood', 'bounce']),
    ...crateStack('l15_cg2', 252, 14.0, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l15_e1', pos: { x: 24, y: 0.9, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 3.0 },
    { id: 'l15_e2', pos: { x: 47, y: 3.4, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.0, y: 1.0, z: 0 }, speed: 2.7 },
    { id: 'l15_e3', pos: { x: 95, y: 4.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 2.8, y: 0, z: 0 }, speed: 3.0 },
    { id: 'l15_e4', pos: { x: 158, y: 14.4, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.2, y: 0.9, z: 0 }, speed: 2.9 },
    { id: 'l15_e5', pos: { x: 196, y: 14.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 3.1 },
    { id: 'l15_e6', pos: { x: 212, y: 14.0, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 3.2 },
  ],
  barrels: [],
  collectibles: [
    ...gemLine('l15_g1', 19, 29, 1.5, 5),
    ...gemArc('l15_g2', { x: 35, y: 2.4, z: 0 }, { x: 58, y: 4.2, z: 0 }, 7, 2.2),
    ...gemLine('l15_g3', 66, 78, 7.6, 5),
    ...gemArc('l15_g4', { x: 104.5, y: 4.5, z: 0 }, { x: 107.8, y: 11.8, z: 0 }, 6, 1.2),
    ...gemArc('l15_g5', { x: 137, y: 13.8, z: 0 }, { x: 162, y: 14.6, z: 0 }, 7, 2.0),
    ...gemArc('l15_g6', { x: 179, y: 14.5, z: 0 }, { x: 189, y: 14.8, z: 0 }, 4, 2.6),
    ...gemLine('l15_g7', 207, 217, 14.4, 4),
    // 4 K-I-R-A
    kira('l15_k0', 46.8, 4.2, 0),
    kira('l15_k1', 106.2, 8.8, 1),
    kira('l15_k2', 157.8, 15.6, 2),
    kira('l15_k3', 233.2, 16.0, 3),
    // 3 Star Crystals
    crystal('l15_s0', 72, 4.8, 0),
    crystal('l15_s1', 115.8, 15.2, 1),
    crystal('l15_s2', 227, 19.0, 2),
    // Pickups
    { id: 'l15_sh1', pos: { x: 91.5, y: 4.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l15_ht1', pos: { x: 124.5, y: 13.4, z: 0 }, kind: 'heart' },
    { id: 'l15_sh2', pos: { x: 194.5, y: 14.4, z: 0 }, kind: 'shield_mask' },
  ],
  hazards: [
    { id: 'l15_h_lg1', pos: { x: 41.5, y: -1.5, z: 0 }, kind: 'lava_geyser', period: 3.0, radius: 1.4 },
    { id: 'l15_h_lg2', pos: { x: 51.5, y: -0.5, z: 0 }, kind: 'lava_geyser', period: 2.8, radius: 1.4 },
    { id: 'l15_h_lg3', pos: { x: 106.2, y: 1.2, z: 0 }, kind: 'lava_geyser', period: 3.2, radius: 1.6 },
    { id: 'l15_h_saw1', pos: { x: 106.2, y: 7.4, z: 0 }, kind: 'saw_blade', radius: 0.9, speed: 3.0, moveOffset: { x: 1.6, y: 0, z: 0 } },
    { id: 'l15_h_fb1', pos: { x: 147.8, y: 13.2, z: 0 }, kind: 'fire_bar', radius: 3.4, speed: 2.5 },
    { id: 'l15_h_saw2', pos: { x: 168, y: 14.5, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 3.6, moveOffset: { x: 4.2, y: 0, z: 0 } },
    { id: 'l15_h_saw3', pos: { x: 212, y: 17.5, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.3, swingLength: 3.6 },
  ],
  checkpoints: [
    { id: 'l15_chk1', pos: { x: 89, y: 3.0, z: 0 }, order: 1 },
    { id: 'l15_chk2', pos: { x: 121.5, y: 12.0, z: 0 }, order: 2 },
    { id: 'l15_chk3', pos: { x: 191.5, y: 13.0, z: 0 }, order: 3 },
  ],
  cameraZones: stdCamZones(258),
  tutorialHints: [
    {
      pos: { x: 100, y: 4.0, z: 0 },
      radius: 7,
      textXbox: '¡Chimenea de calor! Salta de muro en muro (A)',
      textKb: '¡Chimenea de calor! Salta de muro en muro (Espacio)',
    },
  ],
};

// ---------------------------------------------------------------------------
// 4-4 (id 16): Corazón del Volcán — Boss Arena: Titán de Obsidiana (9 HP)
// ---------------------------------------------------------------------------
const level4_4: LevelDefinition = {
  id: 16,
  world: 4,
  stage: 4,
  code: '4-4',
  slug: 'corazon-del-volcan',
  name: 'Corazón del Volcán',
  subtitle: 'Carrera final hacia el duelo contra el Titán de Obsidiana',
  biome: 'volcanic_foundry',
  difficulty: 9,
  difficultyLabel: 'Jefe W4',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 218, y: 8.0, z: 0 },
  killY: -12,
  hasPhaseShift: true,
  hasBoss: true,
  bossConfig: {
    arenaCenter: { x: 204, y: 8.0, z: 0 },
    arenaRadius: 15,
    maxHp: 9,
    name: 'Titán de Obsidiana',
    worldId: 4,
  },
  platforms: [
    plat('l16_start', -4, 14, 0, 2.4),
    plat('l16_conv1', 18, 32, 0, 1.4, 'conveyor', {
      conveyorVel: { x: 6.4, y: 0, z: 0 },
    }),
    plat('l16_fb_pad', 36, 48, 1.0, 2.2),
    oneWay('l16_fb_hi', 38, 46, 4.8),
    plat('l16_ph1_m', 52, 57.5, 1.8, 1.2, 'phase_magenta'),
    plat('l16_ph2_c', 62, 67.5, 2.6, 1.2, 'phase_cyan'),
    // Checkpoint 1 (top y=3.0)
    plat('l16_cp1', 72, 86, 3.0, 2.4),
    // Barrel chain 90 -> 108 -> 126 -> catch phase_cyan 140..146
    plat('l16_ph3_c', 140, 146.5, 6.2, 1.2, 'phase_cyan'),
    plat('l16_cr_b', 150, 155, 6.8, 1.2, 'crumbling'),
    oneWay('l16_bonus_s1', 149, 156, 10.6),
    // Pre-boss Checkpoint 2 sanctuary (top y=8.0)
    plat('l16_cp2', 159, 182, 8.0, 2.4),
    // Boss Arena floor (top y=8.0, center 204, radius 15 -> 189..219, generous floor 184..224)
    plat('l16_arena', 184, 224, 8.0, 2.8),
    oneWay('l16_a_left', 192, 198, 11.4),
    oneWay('l16_a_right', 210, 216, 11.4),
  ],
  crates: [
    ...crateStack('l16_cs1', 5, 0, ['wood', 'bounce']),
    ...crateStack('l16_cs2', 9, 0, ['wood', 'wood']),
    // CP1 crates
    { id: 'l16_cp1_c', pos: { x: 75.5, y: 3.55, z: 0 }, kind: 'checkpoint' },
    ...crateRow('l16_ccp1', 79.5, 3.0, 1.7, ['wood', 'iron_bounce', 'wood']),
    // Pre-boss CP2 sanctuary crates + nitro + detonator
    { id: 'l16_cp2_c', pos: { x: 162.5, y: 8.55, z: 0 }, kind: 'checkpoint' },
    { id: 'l16_det', pos: { x: 166.5, y: 8.55, z: 0 }, kind: 'detonator' },
    { id: 'l16_n1', pos: { x: 169.5, y: 8.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l16_n2', pos: { x: 171.3, y: 8.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    ...crateStack('l16_cpb', 175, 8.0, ['wood', 'bounce']),
    // Arena corner crates
    ...crateStack('l16_ar1', 187.5, 8.0, ['wood', 'wood']),
    ...crateStack('l16_ar2', 221.0, 8.0, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l16_e1', pos: { x: 25, y: 0.9, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 3.6, y: 0, z: 0 }, speed: 3.1 },
    { id: 'l16_e2', pos: { x: 64.5, y: 4.0, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.0, y: 0.9, z: 0 }, speed: 2.8 },
    { id: 'l16_e3', pos: { x: 81, y: 4.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 3.0 },
  ],
  barrels: [
    // 90,5.2 -> 108,7.0 (t=0.95): vx=18.95, vy=(1.8+19*0.9025)/0.95=19.95, P=27.5
    barrel2D('l16_b1', 90, 5.2, 18.95, 19.95, 27.5, true),
    // 108,7.0 -> 126,8.2 (t=0.95): vx=18.95, vy=(1.2+19*0.9025)/0.95=19.31, P=27.05
    barrel2D('l16_b2', 108, 7.0, 18.95, 19.31, 27.05, false),
    // 126,8.2 -> 143,8.0 (t=0.9): vx=18.89, vy=(-0.2+19*0.81)/0.9=16.88, P=25.33
    barrel2D('l16_b3', 126, 8.2, 18.89, 16.88, 25.33, true),
  ],
  collectibles: [
    ...gemLine('l16_g1', 19, 31, 1.5, 5),
    ...gemArc('l16_g2', { x: 52, y: 3.2, z: 0 }, { x: 67, y: 4.0, z: 0 }, 5, 2.0),
    ...gemArc('l16_g3', { x: 92, y: 6.4, z: 0 }, { x: 106, y: 8.2, z: 0 }, 5, 2.4),
    ...gemArc('l16_g4', { x: 110, y: 8.2, z: 0 }, { x: 124, y: 9.2, z: 0 }, 5, 2.4),
    ...gemArc('l16_g5', { x: 128, y: 9.2, z: 0 }, { x: 142, y: 8.6, z: 0 }, 5, 2.0),
    // 4 K-I-R-A
    kira('l16_k0', 42, 6.2, 0),
    kira('l16_k1', 64.8, 5.2, 1),
    kira('l16_k2', 117, 12.2, 2),
    kira('l16_k3', 152.5, 8.6, 3),
    // 3 Star Crystals
    crystal('l16_s0', 42, 7.6, 0),
    crystal('l16_s1', 152.5, 12.4, 1),
    crystal('l16_s2', 135, 12.6, 2),
    // Pre-boss recovery!
    { id: 'l16_sh1', pos: { x: 78, y: 4.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l16_sh2', pos: { x: 178, y: 9.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l16_ht1', pos: { x: 180.2, y: 9.4, z: 0 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l16_h_fb1', pos: { x: 42, y: 1.8, z: 0 }, kind: 'fire_bar', radius: 3.6, speed: 2.5 },
    { id: 'l16_h_lg1', pos: { x: 99, y: 0.0, z: 0 }, kind: 'lava_geyser', period: 2.9, radius: 1.6 },
    { id: 'l16_h_lg2', pos: { x: 117, y: 1.0, z: 0 }, kind: 'lava_geyser', period: 2.7, radius: 1.6 },
    { id: 'l16_h_saw1', pos: { x: 143, y: 7.4, z: 0 }, kind: 'saw_blade', radius: 1.0, speed: 3.4, moveOffset: { x: 2.8, y: 0, z: 0 } },
  ],
  checkpoints: [
    { id: 'l16_chk1', pos: { x: 75.5, y: 3.0, z: 0 }, order: 1 },
    { id: 'l16_chk2', pos: { x: 162.5, y: 8.0, z: 0 }, order: 2 },
  ],
  cameraZones: stdCamZones(224),
  tutorialHints: [
    {
      pos: { x: 182, y: 9.0, z: 0 },
      radius: 8,
      textXbox: '¡Titán de Obsidiana! Salta sus ondas de fuego y golpéalo mareado',
      textKb: '¡Titán de Obsidiana! Salta sus ondas de fuego y golpéalo mareado',
    },
  ],
};

export const WORLD4_LEVELS: LevelDefinition[] = [
  level4_1,
  level4_2,
  level4_3,
  level4_4,
];

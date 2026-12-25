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
    visualStyle: extra.visualStyle ?? 'celestial',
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
    visualStyle: 'celestial',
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
// 5-1 (id 17): Escalera de Estrellas — vertical wall-jump & one_way phase climb
// ---------------------------------------------------------------------------
const level5_1: LevelDefinition = {
  id: 17,
  world: 5,
  stage: 1,
  code: '5-1',
  slug: 'escalera-de-estrellas',
  name: 'Escalera de Estrellas',
  subtitle: 'Ascenso vertical de muros, fases rítmicas y sierras celestiales',
  biome: 'starlight_citadel',
  difficulty: 9,
  difficultyLabel: 'Experta',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 218, y: 22.0, z: 0 },
  killY: -12,
  hasPhaseShift: true,
  platforms: [
    plat('l17_start', -4, 15, 0, 2.4),
    // Starlight phase staircase (0 -> 8.0)
    plat('l17_ph1_m', 19, 25, 1.4, 1.2, 'phase_magenta'),
    oneWay('l17_ow1', 26, 32, 3.8),
    plat('l17_ph2_c', 33, 39, 5.2, 1.2, 'phase_cyan'),
    plat('l17_ph3_m', 42, 48, 7.2, 1.2, 'phase_magenta'),
    plat('l17_base_s1', 50, 56, 8.0, 2.0),
    // Wall-jump observatory shaft 1: inner gap = 64.4 - 59.0 = 5.4m
    // Left wall raised to y=11.2 so Kira enters cleanly from y=8.0
    wallPillar('l17_wl1', 57.2, 3.6, 11.2, 18.0),
    wallPillar('l17_wr1', 66.2, 3.6, 6.8, 18.0),
    plat('l17_sf1', 55.4, 64.4, 8.0, 2.0),
    oneWay('l17_s0_bal', 49.5, 55.2, 17.0),
    // Checkpoint 1 (top y=16.0)
    plat('l17_cp1', 68, 82, 16.0, 2.4),
    // Mid-air phase skywalk
    plat('l17_cr1', 86, 90.5, 15.6, 1.2, 'crumbling'),
    plat('l17_ph4_c', 95, 100.5, 14.4, 1.2, 'phase_cyan'),
    plat('l17_ph5_m', 105, 110.5, 13.6, 1.2, 'phase_magenta'),
    plat('l17_bounce1', 115, 119.5, 13.2, 1.2, 'bouncy'),
    oneWay('l17_s1_hi', 113, 121.5, 18.6),
    plat('l17_ph6_c', 124, 130, 16.4, 1.2, 'phase_cyan'),
    // Checkpoint 2 (top y=16.0)
    plat('l17_cp2', 134, 148, 16.0, 2.4),
    // Wall-jump celestial spire 2: inner gap = 158.6 - 153.0 = 5.6m
    // Left wall raised to y=19.2 so Kira enters cleanly from CP2 (y=16.0)
    wallPillar('l17_wl2', 151.2, 3.6, 19.2, 25.5),
    wallPillar('l17_wr2', 160.4, 3.6, 14.8, 25.5),
    plat('l17_sf2', 148.0, 158.6, 16.0, 2.0),
    oneWay('l17_crown', 151, 161, 27.6),
    // High transition back down smoothly to y=22.0
    plat('l17_ph7_m', 166, 172, 22.8, 1.2, 'phase_magenta'),
    plat('l17_ph8_c', 176, 182, 22.4, 1.2, 'phase_cyan'),
    plat('l17_ph9_m', 186, 192, 22.0, 1.2, 'phase_magenta'),
    plat('l17_cr2', 196, 201, 22.0, 1.2, 'crumbling'),
    // Goal citadel (top y=22.0)
    plat('l17_goal', 206, 228, 22.0, 2.6),
  ],
  crates: [
    ...crateStack('l17_cs1', 5, 0, ['wood', 'bounce']),
    ...crateStack('l17_cs2', 9.5, 0, ['wood', 'iron']),
    // CP1 crates
    { id: 'l17_cp1_c', pos: { x: 71.5, y: 16.55, z: 0 }, kind: 'checkpoint' },
    ...crateRow('l17_ccp1', 75, 16.0, 1.7, ['wood', 'tnt', 'wood']),
    { id: 'l17_n1', pos: { x: 80.2, y: 16.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // CP2 crates
    { id: 'l17_cp2_c', pos: { x: 137.5, y: 16.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l17_ccp2', 142, 16.0, ['wood', 'bounce']),
    { id: 'l17_n2', pos: { x: 145, y: 16.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Upper transition crates
    ...crateStack('l17_ctop', 155.8, 27.6, ['wood', 'wood']),
    // Goal + detonator
    { id: 'l17_det', pos: { x: 209.5, y: 22.55, z: 0 }, kind: 'detonator' },
    ...crateStack('l17_cg1', 212, 22.0, ['wood', 'bounce']),
    ...crateStack('l17_cg2', 214.2, 22.0, ['wood', 'iron']),
    ...crateStack('l17_cg3', 222.5, 22.0, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l17_e1', pos: { x: 29, y: 5.2, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.2, y: 0.9, z: 0 }, speed: 2.8 },
    { id: 'l17_e2', pos: { x: 77, y: 17.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 3.2, y: 0, z: 0 }, speed: 3.0 },
    { id: 'l17_e3', pos: { x: 108, y: 15.6, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.2, y: 1.0, z: 0 }, speed: 3.0 },
    { id: 'l17_e4', pos: { x: 144, y: 17.2, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 3.2 },
    { id: 'l17_e5', pos: { x: 179, y: 24.4, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.5, y: 0.9, z: 0 }, speed: 3.1 },
  ] as EnemyDef[],
  barrels: [],
  collectibles: [
    ...gemArc('l17_g1', { x: 19, y: 2.8, z: 0 }, { x: 47, y: 8.6, z: 0 }, 8, 2.0),
    ...gemArc('l17_g2', { x: 60.2, y: 9.2, z: 0 }, { x: 63.2, y: 16.5, z: 0 }, 6, 1.0),
    ...gemArc('l17_g3', { x: 88, y: 16.8, z: 0 }, { x: 116, y: 14.8, z: 0 }, 7, 2.0),
    ...gemArc('l17_g4', { x: 154.2, y: 17.5, z: 0 }, { x: 157.4, y: 24.5, z: 0 }, 6, 1.0),
    ...gemArc('l17_g5', { x: 169, y: 24.0, z: 0 }, { x: 200, y: 23.4, z: 0 }, 7, 1.8),
    // 4 K-I-R-A
    kira('l17_k0', 36, 7.2, 0),
    kira('l17_k1', 107.8, 16.2, 1),
    kira('l17_k2', 155.8, 21.0, 2),
    kira('l17_k3', 189, 24.4, 3),
    // 3 Star Crystals
    crystal('l17_s0', 52.3, 19.0, 0),
    crystal('l17_s1', 117.2, 20.6, 1),
    crystal('l17_s2', 156.0, 29.8, 2),
    // Pickups
    { id: 'l17_sh1', pos: { x: 74, y: 17.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l17_ht1', pos: { x: 140.5, y: 17.4, z: 0 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l17_h_saw1', pos: { x: 45, y: 8.6, z: 0 }, kind: 'saw_blade', radius: 1.0, speed: 3.4, moveOffset: { x: 0, y: 2.2, z: 0 } },
    { id: 'l17_h_saw2', pos: { x: 61.7, y: 12.6, z: 0 }, kind: 'saw_blade', radius: 0.9, speed: 2.9, moveOffset: { x: 1.7, y: 0, z: 0 } },
    { id: 'l17_h_saw3', pos: { x: 100, y: 19.2, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.2, swingLength: 3.8 },
    { id: 'l17_h_saw4', pos: { x: 127, y: 17.8, z: 0 }, kind: 'saw_blade', radius: 1.0, speed: 3.4, moveOffset: { x: 3.0, y: 0, z: 0 } },
    { id: 'l17_h_saw5', pos: { x: 155.8, y: 20.0, z: 0 }, kind: 'saw_blade', radius: 0.9, speed: 3.2, moveOffset: { x: 1.8, y: 0, z: 0 } },
    { id: 'l17_h_saw6', pos: { x: 179, y: 27.6, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.5, swingLength: 3.8 },
  ] as HazardDef[],
  checkpoints: [
    { id: 'l17_chk1', pos: { x: 71.5, y: 16.0, z: 0 }, order: 1 },
    { id: 'l17_chk2', pos: { x: 137.5, y: 16.0, z: 0 }, order: 2 },
  ] as CheckpointDef[],
  cameraZones: stdCamZones(228),
  tutorialHints: [
    {
      pos: { x: 12, y: 1.5, z: 0 },
      radius: 7,
      textXbox: '¡Escalera de Estrellas! Alterna Fase (Y/LB) y salta muros (A)',
      textKb: '¡Escalera de Estrellas! Alterna Fase (E/Q) y salta muros (Espacio)',
    },
  ],
};

// ---------------------------------------------------------------------------
// 5-2 (id 18): Vuelo Cósmico — Barrel chains, mid-air Phase catches, bouncy pads
// ---------------------------------------------------------------------------
const level5_2: LevelDefinition = {
  id: 18,
  world: 5,
  stage: 2,
  code: '5-2',
  slug: 'vuelo-cosmico',
  name: 'Vuelo Cósmico',
  subtitle: 'Cadenas de barriles estelares, fases en el aire y péndulos',
  biome: 'starlight_citadel',
  difficulty: 9,
  difficultyLabel: 'Maestra',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 264, y: 14.0, z: 0 },
  killY: -12,
  hasPhaseShift: true,
  platforms: [
    plat('l18_start', -4, 14, 0, 2.4),
    // Barrel Chain 1 (18 -> 36 -> 54) -> mid-air Magenta catch pad 69..77
    plat('l18_catch1_m', 69, 77, 6.0, 1.2, 'phase_magenta'),
    // Checkpoint 1 (top y=6.0)
    plat('l18_cp1', 82, 96, 6.0, 2.4),
    // Bouncy star archipelago
    plat('l18_bpad1', 100, 104.5, 6.2, 1.2, 'bouncy'),
    plat('l18_ph1_c', 109, 115, 9.2, 1.2, 'phase_cyan'),
    plat('l18_bpad2', 119.5, 124, 8.8, 1.2, 'bouncy'),
    plat('l18_mov1', 129, 135, 10.6, 1.2, 'moving', {
      moveOffset: { x: 4.5, y: 0, z: 0 },
      moveSpeed: 2.0,
    }),
    plat('l18_bpad3', 142, 146, 8.2, 1.2, 'bouncy'),
    // Checkpoint 2 (top y=8.0)
    plat('l18_cp2', 150, 164, 8.0, 2.4),
    // Barrel Chain 2 (168 -> 188 -> 208) -> Cyan catch 224..232 -> Magenta 236..244
    plat('l18_catch2_c', 224, 232, 13.0, 1.2, 'phase_cyan'),
    plat('l18_ph2_m', 236, 244, 13.8, 1.2, 'phase_magenta'),
    oneWay('l18_s2_hi', 237, 244, 17.6),
    // Goal sanctuary (top y=14.0)
    plat('l18_goal', 252, 274, 14.0, 2.6),
  ],
  crates: [
    ...crateStack('l18_cs1', 5, 0, ['wood', 'bounce']),
    ...crateStack('l18_cs2', 9, 0, ['wood', 'wood']),
    // CP1 crates
    { id: 'l18_cp1_c', pos: { x: 85.5, y: 6.55, z: 0 }, kind: 'checkpoint' },
    ...crateRow('l18_ccp1', 89, 6.0, 1.7, ['wood', 'iron_bounce', 'wood']),
    { id: 'l18_n1', pos: { x: 94.2, y: 6.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // CP2 crates
    { id: 'l18_cp2_c', pos: { x: 153.5, y: 8.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l18_ccp2', 158, 8.0, ['wood', 'bounce']),
    { id: 'l18_n2', pos: { x: 160.8, y: 8.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    // Goal + detonator
    { id: 'l18_det', pos: { x: 255, y: 14.55, z: 0 }, kind: 'detonator' },
    ...crateStack('l18_cg1', 257.5, 14.0, ['wood', 'bounce']),
    ...crateStack('l18_cg2', 259.7, 14.0, ['wood', 'tnt']),
    ...crateStack('l18_cg3', 268.5, 14.0, ['wood', 'iron']),
  ],
  enemies: [
    { id: 'l18_e1', pos: { x: 91, y: 7.4, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.8, y: 0.9, z: 0 }, speed: 2.9 },
    { id: 'l18_e2', pos: { x: 112, y: 11.2, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.4, y: 0.9, z: 0 }, speed: 3.1 },
    { id: 'l18_e3', pos: { x: 159, y: 9.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 3.1 },
    { id: 'l18_e4', pos: { x: 240, y: 15.2, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.2, y: 0.8, z: 0 }, speed: 3.2 },
  ],
  barrels: [
    // Chain 1: 18,3.2 -> 36,5.0 -> 54,7.0 -> 73,8.2
    // 18 -> 36 (dx=18, dy=1.8, t=0.95): vx=18.95, vy=(1.8+19*0.9025)/0.95=19.95, P=27.51
    barrel2D('l18_b1', 18, 3.2, 18.95, 19.95, 27.51, true),
    // 36 -> 54 (dx=18, dy=2.0, t=0.95): vx=18.95, vy=(2.0+19*0.9025)/0.95=20.16, P=27.66
    barrel2D('l18_b2', 36, 5.0, 18.95, 20.16, 27.66, false),
    // 54 -> 73 (dx=19, dy=1.2, t=0.95): vx=20.0, vy=(1.2+19*0.9025)/0.95=19.31, P=27.80
    barrel2D('l18_b3', 54, 7.0, 20.0, 19.31, 27.8, true),

    // Chain 2: 168,11.0 -> 188,13.0 -> 208,14.5 -> 228,14.6
    // 168 -> 188 (dx=20, dy=2.0, t=1.0): vx=20, vy=21.0, P=29.0
    barrel2D('l18_b4', 168, 11.0, 20, 21.0, 29.0, false, 1.5),
    // 188 -> 208 (dx=20, dy=1.5, t=1.0): vx=20, vy=20.5, P=28.64
    barrel2D('l18_b5', 188, 13.0, 20, 20.5, 28.64, true),
    // 208 -> 228 (dx=20, dy=0.1, t=1.0): vx=20, vy=19.1, P=27.65
    barrel2D('l18_b6', 208, 14.5, 20, 19.1, 27.65, true),
  ],
  collectibles: [
    ...gemArc('l18_g1', { x: 20, y: 4.4, z: 0 }, { x: 34, y: 6.2, z: 0 }, 5, 2.5),
    ...gemArc('l18_g2', { x: 38, y: 6.2, z: 0 }, { x: 52, y: 8.2, z: 0 }, 5, 2.5),
    ...gemArc('l18_g3', { x: 56, y: 8.2, z: 0 }, { x: 71, y: 8.6, z: 0 }, 5, 2.2),
    ...gemArc('l18_g4', { x: 102, y: 8.0, z: 0 }, { x: 112, y: 10.6, z: 0 }, 4, 2.6),
    ...gemArc('l18_g5', { x: 121, y: 10.6, z: 0 }, { x: 132, y: 12.2, z: 0 }, 4, 2.6),
    ...gemArc('l18_g6', { x: 170, y: 12.2, z: 0 }, { x: 186, y: 14.2, z: 0 }, 5, 2.8),
    ...gemArc('l18_g7', { x: 190, y: 14.2, z: 0 }, { x: 206, y: 15.6, z: 0 }, 5, 2.8),
    ...gemArc('l18_g8', { x: 210, y: 15.6, z: 0 }, { x: 226, y: 15.2, z: 0 }, 5, 2.4),
    // 4 K-I-R-A
    kira('l18_k0', 45, 11.4, 0),
    kira('l18_k1', 132, 13.6, 1),
    kira('l18_k2', 198, 19.2, 2),
    kira('l18_k3', 248, 16.0, 3),
    // 3 Star Crystals
    crystal('l18_s0', 112, 15.6, 0),
    crystal('l18_s1', 218, 19.6, 1),
    crystal('l18_s2', 240.5, 19.6, 2),
    // Pickups
    { id: 'l18_sh1', pos: { x: 87.5, y: 7.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l18_ht1', pos: { x: 156, y: 9.4, z: 0 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l18_h_saw1', pos: { x: 27, y: 12.0, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.2, swingLength: 4.0 },
    { id: 'l18_h_saw2', pos: { x: 63, y: 14.5, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.4, swingLength: 4.0 },
    { id: 'l18_h_saw3', pos: { x: 121.8, y: 14.8, z: 0 }, kind: 'saw_blade', radius: 1.0, speed: 3.2, moveOffset: { x: 2.8, y: 0, z: 0 } },
    { id: 'l18_h_saw4', pos: { x: 178, y: 20.5, z: 0 }, kind: 'saw_blade', radius: 1.1, speed: 2.3, swingLength: 4.2 },
    { id: 'l18_h_saw5', pos: { x: 218, y: 22.8, z: 0 }, kind: 'saw_blade', radius: 1.1, speed: 2.6, swingLength: 4.0 },
  ],
  checkpoints: [
    { id: 'l18_chk1', pos: { x: 85.5, y: 6.0, z: 0 }, order: 1 },
    { id: 'l18_chk2', pos: { x: 153.5, y: 8.0, z: 0 }, order: 2 },
  ],
  cameraZones: stdCamZones(274),
  tutorialHints: [
    {
      pos: { x: 56, y: 8.0, z: 0 },
      radius: 8,
      textXbox: '¡Activa MAGENTA (Y/LB) antes de caer del barril!',
      textKb: '¡Activa MAGENTA (E/Q) antes de caer del barril!',
    },
  ],
};

// ---------------------------------------------------------------------------
// 5-3 (id 19): Prueba del Zorro — THE ULTIMATE PRECISION GAUNTLET (diff 10)
// ---------------------------------------------------------------------------
const level5_3: LevelDefinition = {
  id: 19,
  world: 5,
  stage: 3,
  code: '5-3',
  slug: 'prueba-del-zorro',
  name: 'Prueba del Zorro',
  subtitle: 'El desafío definitivo de precisión, fases, sierras y velocidad',
  biome: 'starlight_citadel',
  difficulty: 10,
  difficultyLabel: 'Maestra',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 276, y: 15.0, z: 0 },
  killY: -12,
  hasPhaseShift: true,
  platforms: [
    plat('l19_start', -4, 14, 0, 2.4),
    // Conveyor + Fire Bar Crucible
    plat('l19_conv1', 18, 32, 0, 1.4, 'conveyor', {
      conveyorVel: { x: 7.0, y: 0, z: 0 },
    }),
    plat('l19_fb_pad', 36, 46, 0.8, 2.0),
    plat('l19_conv2', 50, 62, 1.2, 1.4, 'conveyor', {
      conveyorVel: { x: -5.8, y: 0, z: 0 },
    }),
    // Triple Phase-Shift Gauntlet
    plat('l19_ph1_m', 66, 70.5, 2.0, 1.2, 'phase_magenta'),
    plat('l19_ph2_c', 74.5, 79, 2.8, 1.2, 'phase_cyan'),
    plat('l19_ph3_m', 83, 87.5, 3.4, 1.2, 'phase_magenta'),
    plat('l19_ph4_c', 91.5, 96, 3.8, 1.2, 'phase_cyan'),
    oneWay('l19_s0_hi', 79, 85, 7.6),
    // Checkpoint 1 (top y=4.0)
    plat('l19_cp1', 100, 113, 4.0, 2.4),
    // Crumbling Saw Canyon
    plat('l19_cr1', 117, 121.5, 4.0, 1.2, 'crumbling'),
    plat('l19_cr2', 126, 130.5, 4.4, 1.2, 'crumbling'),
    plat('l19_mov1', 135, 140.5, 4.6, 1.2, 'moving', {
      moveOffset: { x: 4.5, y: 0, z: 0 },
      moveSpeed: 2.2,
    }),
    plat('l19_cr3', 148, 152.5, 4.2, 1.2, 'crumbling'),
    // Wall-jump Starlight Chimney: inner gap = 162.8 - 157.6 = 5.2m
    // Left wall raised to y=7.2 so Kira enters cleanly from y=4.0
    wallPillar('l19_wl', 155.8, 3.6, 7.2, 14.0),
    wallPillar('l19_wr', 164.6, 3.6, 2.8, 14.0),
    plat('l19_sf', 154.0, 162.8, 4.0, 2.0),
    oneWay('l19_s1_bal', 149.5, 154.0, 12.2),
    // Checkpoint 2 (top y=12.0)
    plat('l19_cp2', 168, 182, 12.0, 2.4),
    // Nitro Conveyor Corridor with overhead one_way beam
    plat('l19_nc', 186, 210, 12.0, 2.0),
    oneWay('l19_nc_top', 188, 208, 15.4),
    // Checkpoint 3 (top y=12.0)
    plat('l19_cp3', 214, 226, 12.0, 2.4),
    // Grand Master Finale: barrel -> Cyan -> crumbling -> Magenta -> bounce -> Goal
    plat('l19_ph5_c', 240, 245, 13.8, 1.2, 'phase_cyan'),
    plat('l19_cr4', 248.5, 252.5, 14.2, 1.2, 'crumbling'),
    plat('l19_ph6_m', 256, 260.5, 14.6, 1.2, 'phase_magenta'),
    plat('l19_bounce1', 262.5, 266, 14.6, 1.2, 'bouncy'),
    oneWay('l19_s2_crown', 259, 266.5, 19.6),
    // Goal crown (top y=15.0)
    plat('l19_goal', 269, 288, 15.0, 2.6),
  ],
  crates: [
    ...crateStack('l19_cs1', 5, 0, ['wood', 'bounce']),
    ...crateStack('l19_cs2', 9, 0, ['wood', 'iron']),
    ...crateStack('l19_cfb', 41, 0.8, ['wood', 'tnt']),
    // CP1 crates
    { id: 'l19_cp1_c', pos: { x: 103, y: 4.55, z: 0 }, kind: 'checkpoint' },
    ...crateRow('l19_ccp1', 106.5, 4.0, 1.7, ['wood', 'iron_bounce', 'wood']),
    // CP2 crates
    { id: 'l19_cp2_c', pos: { x: 171, y: 12.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l19_ccp2', 176, 12.0, ['wood', 'bounce']),
    // Nitro corridor crates (6 nitros!)
    { id: 'l19_n1', pos: { x: 189, y: 12.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l19_n2', pos: { x: 192.5, y: 12.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l19_n3', pos: { x: 196, y: 12.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l19_n4', pos: { x: 199.5, y: 12.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l19_n5', pos: { x: 203, y: 12.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l19_n6', pos: { x: 206.5, y: 12.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    ...crateRow('l19_ntop', 191, 15.4, 2.2, ['wood', 'tnt', 'wood', 'wood']),
    // CP3 crates
    { id: 'l19_cp3_c', pos: { x: 217, y: 12.55, z: 0 }, kind: 'checkpoint' },
    ...crateStack('l19_ccp3', 221.5, 12.0, ['wood', 'bounce']),
    // Goal + detonator!
    { id: 'l19_det', pos: { x: 272, y: 15.55, z: 0 }, kind: 'detonator' },
    ...crateStack('l19_cg1', 279, 15.0, ['wood', 'bounce']),
    ...crateStack('l19_cg2', 281.2, 15.0, ['wood', 'iron']),
    ...crateStack('l19_cg3', 283.4, 15.0, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l19_e1', pos: { x: 25, y: 0.9, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 3.3 },
    { id: 'l19_e2', pos: { x: 56, y: 2.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 3.4, y: 0, z: 0 }, speed: 3.2 },
    { id: 'l19_e3', pos: { x: 76.8, y: 4.4, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.0, y: 1.0, z: 0 }, speed: 3.1 },
    { id: 'l19_e4', pos: { x: 138, y: 6.2, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.4, y: 0.9, z: 0 }, speed: 3.2 },
    { id: 'l19_e5', pos: { x: 178, y: 13.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 2.6, y: 0, z: 0 }, speed: 3.2 },
    { id: 'l19_e6', pos: { x: 198, y: 16.8, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 4.2, y: 0, z: 0 }, speed: 3.4 },
    { id: 'l19_e7', pos: { x: 250.5, y: 15.8, z: 0 }, kind: 'wisp', patrolOffset: { x: 1.8, y: 1.0, z: 0 }, speed: 3.2 },
  ],
  barrels: [
    // 229,14.2 -> 242,15.5 (dx=13, dy=1.3, t=0.75): vx=17.33, vy=(1.3+19*0.5625)/0.75=15.98, P=23.57
    barrel2D('l19_b1', 229, 14.2, 17.33, 15.98, 23.57, true),
  ],
  collectibles: [
    ...gemLine('l19_g1', 19, 31, 1.5, 5),
    ...gemLine('l19_g2', 51, 61, 2.7, 4),
    ...gemArc('l19_g3', { x: 68, y: 3.4, z: 0 }, { x: 94, y: 5.2, z: 0 }, 8, 2.0),
    ...gemArc('l19_g4', { x: 118, y: 5.6, z: 0 }, { x: 150, y: 5.8, z: 0 }, 8, 2.2),
    ...gemArc('l19_g5', { x: 158.8, y: 5.5, z: 0 }, { x: 161.6, y: 12.8, z: 0 }, 6, 1.0),
    ...gemLine('l19_g6', 189, 207, 16.9, 6),
    ...gemArc('l19_g7', { x: 231, y: 15.4, z: 0 }, { x: 242, y: 16.2, z: 0 }, 5, 2.0),
    // 4 K-I-R-A
    kira('l19_k0', 41, 4.4, 0),
    kira('l19_k1', 128.2, 7.6, 1),
    kira('l19_k2', 198, 18.2, 2),
    kira('l19_k3', 258.2, 16.8, 3),
    // 3 Star Crystals
    crystal('l19_s0', 82, 9.6, 0),
    crystal('l19_s1', 151.8, 14.3, 1),
    crystal('l19_s2', 262.8, 21.6, 2),
    // Pickups
    { id: 'l19_sh1', pos: { x: 105, y: 5.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l19_ht1', pos: { x: 173.5, y: 13.4, z: 0 }, kind: 'heart' },
    { id: 'l19_sh2', pos: { x: 219.5, y: 13.4, z: 0 }, kind: 'shield_mask' },
  ],
  hazards: [
    { id: 'l19_h_fb1', pos: { x: 41, y: 1.6, z: 0 }, kind: 'fire_bar', radius: 3.6, speed: 2.6 },
    { id: 'l19_h_saw1', pos: { x: 56, y: 5.6, z: 0 }, kind: 'saw_blade', radius: 1.0, speed: 2.5, swingLength: 3.4 },
    { id: 'l19_h_saw2', pos: { x: 89.5, y: 4.8, z: 0 }, kind: 'saw_blade', radius: 0.95, speed: 3.6, moveOffset: { x: 0, y: 2.4, z: 0 } },
    { id: 'l19_h_lg1', pos: { x: 123.5, y: 0.0, z: 0 }, kind: 'lava_geyser', period: 2.8, radius: 1.4 },
    { id: 'l19_h_saw3', pos: { x: 138, y: 10.6, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.4, swingLength: 3.8 },
    { id: 'l19_h_lg2', pos: { x: 145, y: 0.0, z: 0 }, kind: 'lava_geyser', period: 2.7, radius: 1.4 },
    { id: 'l19_h_saw4', pos: { x: 160.2, y: 8.6, z: 0 }, kind: 'saw_blade', radius: 0.88, speed: 3.1, moveOffset: { x: 1.6, y: 0, z: 0 } },
    { id: 'l19_h_fb2', pos: { x: 198, y: 12.8, z: 0 }, kind: 'fire_bar', radius: 3.8, speed: -2.6 },
    { id: 'l19_h_saw5', pos: { x: 254.2, y: 16.0, z: 0 }, kind: 'saw_blade', radius: 0.95, speed: 3.8, moveOffset: { x: 0, y: 2.5, z: 0 } },
  ],
  checkpoints: [
    { id: 'l19_chk1', pos: { x: 103, y: 4.0, z: 0 }, order: 1 },
    { id: 'l19_chk2', pos: { x: 171, y: 12.0, z: 0 }, order: 2 },
    { id: 'l19_chk3', pos: { x: 217, y: 12.0, z: 0 }, order: 3 },
  ],
  cameraZones: stdCamZones(288),
  tutorialHints: [
    {
      pos: { x: 10, y: 1.5, z: 0 },
      radius: 7,
      textXbox: '¡Prueba del Zorro! Demuestra tu maestría total antes del trono',
      textKb: '¡Prueba del Zorro! Demuestra tu maestría total antes del trono',
    },
  ],
};

// ---------------------------------------------------------------------------
// 5-4 (id 20): Trono de Lord Kitsunebi — Final Boss Arena (12 HP)
// ---------------------------------------------------------------------------
const level5_4: LevelDefinition = {
  id: 20,
  world: 5,
  stage: 4,
  code: '5-4',
  slug: 'trono-de-lord-kitsunebi',
  name: 'Trono de Lord Kitsunebi',
  subtitle: 'Aproximación estelar hacia la batalla final contra Lord Kitsunebi',
  biome: 'starlight_citadel',
  difficulty: 10,
  difficultyLabel: 'Jefe Final',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 241, y: 12.0, z: 0 },
  killY: -12,
  hasPhaseShift: true,
  hasBoss: true,
  bossConfig: {
    arenaCenter: { x: 226, y: 12.0, z: 0 },
    arenaRadius: 16,
    maxHp: 12,
    name: 'Lord Kitsunebi',
    worldId: 5,
  },
  platforms: [
    plat('l20_start', -4, 14, 0, 2.4),
    plat('l20_conv1', 18, 32, 0, 1.4, 'conveyor', {
      conveyorVel: { x: 6.8, y: 0, z: 0 },
    }),
    plat('l20_ph1_m', 36, 42, 1.2, 1.2, 'phase_magenta'),
    plat('l20_ph2_c', 46, 52, 2.4, 1.2, 'phase_cyan'),
    plat('l20_cr1', 56, 62, 3.2, 1.2, 'crumbling'),
    oneWay('l20_s0_bal', 45, 52, 6.2),
    // Checkpoint 1 (top y=4.0)
    plat('l20_cp1', 66, 82, 4.0, 2.4),
    // Sky Barrel Ascension: 86 -> 106 -> 126 -> 146 -> phase_magenta catch 158..166
    plat('l20_catch_m', 158, 166, 10.6, 1.2, 'phase_magenta'),
    oneWay('l20_s2_hi', 158, 166, 14.4),
    plat('l20_bounce_fin', 169, 173.5, 10.4, 1.2, 'bouncy'),
    // Checkpoint 2 Throne Antechamber (top y=12.0)
    plat('l20_cp2', 177, 202, 12.0, 2.4),
    // Grand Final Boss Arena: center 226, radius 16 -> 210..242 (floor 205..248)
    plat('l20_arena', 205, 248, 12.0, 2.8),
    oneWay('l20_a_left', 213, 219, 15.6),
    oneWay('l20_a_right', 233, 239, 15.6),
  ],
  crates: [
    ...crateStack('l20_cs1', 5, 0, ['wood', 'bounce']),
    ...crateStack('l20_cs2', 9, 0, ['wood', 'iron']),
    // CP1 crates
    { id: 'l20_cp1_c', pos: { x: 70, y: 4.55, z: 0 }, kind: 'checkpoint' },
    ...crateRow('l20_ccp1', 74, 4.0, 1.8, ['wood', 'iron_bounce', 'wood']),
    // Pre-boss antechamber recovery crates + nitro + detonator
    { id: 'l20_cp2_c', pos: { x: 180.5, y: 12.55, z: 0 }, kind: 'checkpoint' },
    { id: 'l20_det', pos: { x: 184.5, y: 12.55, z: 0 }, kind: 'detonator' },
    { id: 'l20_n1', pos: { x: 187.5, y: 12.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l20_n2', pos: { x: 189.3, y: 12.55, z: 0 }, kind: 'nitro', rewardGems: 2 },
    ...crateStack('l20_cpb1', 193, 12.0, ['wood', 'bounce']),
    ...crateStack('l20_cpb2', 195.2, 12.0, ['wood', 'wood']),
    // Arena corner crates
    ...crateStack('l20_ar1', 208.5, 12.0, ['wood', 'wood']),
    ...crateStack('l20_ar2', 244.5, 12.0, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l20_e1', pos: { x: 25, y: 0.9, z: 0 }, kind: 'spiky_beetle', patrolOffset: { x: 3.6, y: 0, z: 0 }, speed: 3.2 },
    { id: 'l20_e2', pos: { x: 49, y: 4.4, z: 0 }, kind: 'wisp', patrolOffset: { x: 2.2, y: 0.9, z: 0 }, speed: 3.0 },
    { id: 'l20_e3', pos: { x: 77, y: 5.2, z: 0 }, kind: 'magma_spinner', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 3.2 },
  ],
  barrels: [
    // 86,6.2 -> 106,8.2 (dx=20, dy=2.0, t=1.0): vx=20, vy=21.0, P=29.0
    barrel2D('l20_b1', 86, 6.2, 20, 21.0, 29.0, true),
    // 106,8.2 -> 126,10.0 (dx=20, dy=1.8, t=1.0): vx=20, vy=20.8, P=28.86
    barrel2D('l20_b2', 106, 8.2, 20, 20.8, 28.86, false),
    // 126,10.0 -> 146,11.2 (dx=20, dy=1.2, t=1.0): vx=20, vy=20.2, P=28.43
    barrel2D('l20_b3', 126, 10.0, 20, 20.2, 28.43, true),
    // 146,11.2 -> 162,12.0 (dx=16, dy=0.8, t=0.85): vx=18.82, vy=(0.8+19*0.7225)/0.85=17.09, P=25.42
    barrel2D('l20_b4', 146, 11.2, 18.82, 17.09, 25.42, true),
  ],
  collectibles: [
    ...gemLine('l20_g1', 19, 31, 1.5, 5),
    ...gemArc('l20_g2', { x: 37, y: 2.6, z: 0 }, { x: 60, y: 4.8, z: 0 }, 6, 2.0),
    ...gemArc('l20_g3', { x: 88, y: 7.4, z: 0 }, { x: 104, y: 9.4, z: 0 }, 5, 2.6),
    ...gemArc('l20_g4', { x: 108, y: 9.4, z: 0 }, { x: 124, y: 11.2, z: 0 }, 5, 2.6),
    ...gemArc('l20_g5', { x: 128, y: 11.2, z: 0 }, { x: 144, y: 12.2, z: 0 }, 5, 2.6),
    ...gemArc('l20_g6', { x: 148, y: 12.2, z: 0 }, { x: 160, y: 12.4, z: 0 }, 4, 2.2),
    // 4 K-I-R-A
    kira('l20_k0', 39, 3.6, 0),
    kira('l20_k1', 116, 14.5, 1),
    kira('l20_k2', 136, 16.0, 2),
    kira('l20_k3', 171.2, 14.8, 3),
    // 3 Star Crystals
    crystal('l20_s0', 48.5, 8.2, 0),
    crystal('l20_s1', 96, 12.0, 1),
    crystal('l20_s2', 162, 16.4, 2),
    // Generous pre-boss recovery!
    { id: 'l20_sh1', pos: { x: 73, y: 5.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l20_sh2', pos: { x: 198, y: 13.4, z: 0 }, kind: 'shield_mask' },
    { id: 'l20_ht1', pos: { x: 200.2, y: 13.4, z: 0 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l20_h_saw1', pos: { x: 59, y: 4.8, z: 0 }, kind: 'saw_blade', radius: 1.0, speed: 3.4, moveOffset: { x: 0, y: 2.2, z: 0 } },
    { id: 'l20_h_saw2', pos: { x: 96, y: 16.5, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.2, swingLength: 3.8 },
    { id: 'l20_h_saw3', pos: { x: 136, y: 19.6, z: 0 }, kind: 'saw_blade', radius: 1.05, speed: 2.4, swingLength: 3.8 },
  ],
  checkpoints: [
    { id: 'l20_chk1', pos: { x: 70, y: 4.0, z: 0 }, order: 1 },
    { id: 'l20_chk2', pos: { x: 180.5, y: 12.0, z: 0 }, order: 2 },
  ],
  cameraZones: stdCamZones(248),
  tutorialHints: [
    {
      pos: { x: 201, y: 13.0, z: 0 },
      radius: 8,
      textXbox: '¡Lord Kitsunebi! 3 fases épicas — esquiva y golpéalo mareado',
      textKb: '¡Lord Kitsunebi! 3 fases épicas — esquiva y golpéalo mareado',
    },
  ],
};

export const WORLD5_LEVELS: LevelDefinition[] = [
  level5_1,
  level5_2,
  level5_3,
  level5_4,
];

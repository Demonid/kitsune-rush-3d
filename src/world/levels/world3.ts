import type { LevelDefinition } from '../../types';
import {
  barrel,
  beetle,
  bouncy,
  checkpoint,
  crate,
  crateRow,
  crateStack,
  crumbling,
  gemArc,
  gemLine,
  heart,
  kira,
  oneWay,
  phase,
  sawPendulum,
  sawRail,
  shield,
  sideCam,
  slime,
  solid,
  spikes,
  star,
  wallJump,
  wisp,
} from './levelBuilder';

// =============================================================================
// MUNDO 3 — SANTUARIO CREPUSCULAR (hasPhaseShift: true)
// =============================================================================

const level3_1: LevelDefinition = {
  id: 9,
  world: 3,
  stage: 1,
  code: '3-1',
  slug: 'puertas-del-ocaso',
  name: 'Puertas del Ocaso',
  subtitle: 'Cambia entre bloques Magenta y Cian al ritmo del crepúsculo',
  biome: 'twilight_shrine',
  difficulty: 6,
  difficultyLabel: 'Difícil',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 202, y: 7.0, z: 0 },
  killY: -13,
  hasPhaseShift: true,
  platforms: [
    solid('w3_1_start', -6, 11, 0, 3.2, 'lacquer'),
    // Phase-Shift intro: Magenta -> Cyan -> Magenta!
    phase('w3_1_pm1', 15.5, 22.0, 0.5, 'magenta'),
    phase('w3_1_pc1', 26.5, 33.0, 1.4, 'cyan'),
    phase('w3_1_pm2', 37.5, 44.0, 2.3, 'magenta'),
    // Bonus high Cyan perch for Star Crystal 0
    phase('w3_1_pc_s0', 27.0, 32.5, 5.4, 'cyan'),
    // Checkpoint 1 Shrine courtyard
    solid('w3_1_cp1', 49, 66, 2.5, 3.2, 'lacquer'),
    // Alternating vertical one-way + phase climb
    oneWay('w3_1_ow1', 68, 74, 4.6, 'lacquer'),
    phase('w3_1_pc2', 76.5, 83.0, 6.2, 'cyan'),
    phase('w3_1_pm3', 87.5, 94.0, 7.6, 'magenta'),
    phase('w3_1_pc3', 98.5, 105.0, 6.2, 'cyan'),
    // Checkpoint 2
    solid('w3_1_cp2', 110, 127, 5.5, 3.2, 'lacquer'),
    // Phase steps with rail sawblade
    phase('w3_1_pm4', 132, 138.5, 5.8, 'magenta'),
    phase('w3_1_pc4', 143, 149.5, 6.4, 'cyan'),
    // Barrel deck -> launches onto generous Cyan phase landing!
    solid('w3_1_bdeck', 154, 166, 6.0, 3.2, 'lacquer'),
    // Barrel 163.5,8.2 -> lands ~181 at y=6.5
    phase('w3_1_pc_land', 176, 187, 6.5, 'cyan'),
    // Final goal deck
    solid('w3_1_goal', 192, 210, 7.0, 3.4, 'lacquer'),
  ],
  crates: [
    ...crateStack('w3_1_c_st', 8.2, 0, ['wood', 'bounce']),
    crate('w3_1_c_pm1', 18.8, 0.5, 'wood', 4),
    crate('w3_1_c_pc1', 29.8, 1.4, 'wood', 4),
    crate('w3_1_c_s0', 29.8, 5.4, 'iron_bounce', 5),
    crate('w3_1_c_cp1', 51.5, 2.5, 'checkpoint'),
    ...crateRow('w3_1_c_c1', 54.0, 2.5, ['wood', 'tnt', 'wood']),
    crate('w3_1_c_pm3', 90.8, 7.6, 'wood', 4),
    crate('w3_1_c_cp2', 112.5, 5.5, 'checkpoint'),
    ...crateStack('w3_1_c_c2', 115.2, 5.5, ['wood', 'wood']),
    crate('w3_1_c_c2i', 116.8, 5.5, 'iron', 4),
    crate('w3_1_c_bd1', 157.5, 6.0, 'wood', 4),
    crate('w3_1_c_bd2', 159.5, 6.0, 'bounce', 5),
    ...crateRow('w3_1_c_goal', 195.5, 7.0, ['wood', 'wood', 'wood']),
  ],
  enemies: [
    slime('w3_1_e1', 61.6, 2.5, 2.4, 2.6),
    wisp('w3_1_e2', 85, 9.6, 3.2, 1.2, 2.5),
    beetle('w3_1_e3', 122.4, 5.5, 2.8, 2.8),
    wisp('w3_1_e4', 146, 8.8, 3.0, 1.0, 2.6),
  ],
  barrels: [
    barrel('w3_1_bar1', 163.5, 8.2, 0.77, 0.64, 24.5, false, 0),
  ],
  collectibles: [
    ...gemArc('w3_1_g1', 11, 1.4, 15.5, 2.0, 4, 2.0),
    ...gemArc('w3_1_g2', 22, 2.0, 26.5, 2.8, 4, 2.2),
    ...gemArc('w3_1_g3', 33, 2.8, 37.5, 3.8, 4, 2.2),
    ...gemArc('w3_1_g4', 83, 7.6, 98.5, 7.6, 6, 2.4),
    ...gemArc('w3_1_g_bar', 165, 9.4, 180, 8.2, 6, 3.6),
    // 4 K-I-R-A
    kira('w3_1_k', 40.8, 5.0, 0),
    kira('w3_1_i', 90.8, 10.6, 1),
    kira('w3_1_r', 140.8, 9.4, 2),
    kira('w3_1_a', 181.5, 9.8, 3),
    // 3 Star Crystals
    star('w3_1_s0', 29.8, 7.8, 0),
    star('w3_1_s1', 90.8, 12.8, 1),
    star('w3_1_s2', 172.5, 11.8, 2),
    shield('w3_1_sh', 55, 4.0),
    heart('w3_1_ht', 116, 7.0),
  ],
  hazards: [
    sawRail('w3_1_saw1', 135.2, 7.2, 0.9, 10.5, 0, 2.9),
    sawPendulum('w3_1_pnd1', 189.5, 13.8, 5.8, 0.95, 2.4),
  ],
  checkpoints: [
    checkpoint('w3_1_chk1', 53, 2.5, 1),
    checkpoint('w3_1_chk2', 114, 5.5, 2),
  ],
  cameraZones: [sideCam(-10, 218, 2.4, 15.5)],
  tutorialHints: [
    {
      pos: { x: 11, y: 1.5, z: 0 },
      radius: 7,
      textXbox: '¡Cambio de Fase! Pulsa (Y/LB) para alternar Magenta y Cian',
      textKb: '¡Cambio de Fase! Pulsa [E/Q] para alternar Magenta y Cian',
    },
    {
      pos: { x: 162, y: 7.5, z: 0 },
      radius: 6,
      textXbox: '¡Cambia a CIAN en el aire antes de aterrizar!',
      textKb: '¡Cambia a CIAN en el aire antes de aterrizar!',
    },
  ],
};

const level3_2: LevelDefinition = {
  id: 10,
  world: 3,
  stage: 2,
  code: '3-2',
  slug: 'danza-de-fases',
  name: 'Danza de Fases',
  subtitle: 'Saltos alternados en el aire, espíritus errantes y resortes de fase',
  biome: 'twilight_shrine',
  difficulty: 7,
  difficultyLabel: 'Muy Difícil',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 208, y: 8.5, z: 0 },
  killY: -13,
  hasPhaseShift: true,
  platforms: [
    solid('w3_2_start', -6, 11, 0, 3.2, 'lacquer'),
    // Rapid alternating mid-air phase jumps!
    phase('w3_2_pm1', 15.5, 20.8, 0.8, 'magenta'),
    phase('w3_2_pc1', 26.0, 31.3, 1.8, 'cyan'),
    phase('w3_2_pm2', 36.5, 41.8, 2.8, 'magenta'),
    phase('w3_2_pc2', 47.0, 52.3, 1.8, 'cyan'),
    // Checkpoint 1
    solid('w3_2_cp1', 57.5, 73, 2.5, 3.2, 'lacquer'),
    // Phase + bouncy mushroom combos!
    bouncy('w3_2_bnc1', 78.5, 3.0, 2.6, 0.9, 'lacquer'),
    phase('w3_2_pm3', 84.5, 90.0, 6.8, 'magenta'),
    bouncy('w3_2_bnc2', 95.5, 3.0, 5.8, 0.9, 'lacquer'),
    phase('w3_2_pc3', 101.5, 107.0, 10.2, 'cyan'),
    // Bonus upper Magenta crystal perch
    phase('w3_2_s1p', 85.0, 90.0, 11.4, 'magenta'),
    // Checkpoint 2
    solid('w3_2_cp2', 112.5, 129, 8.0, 3.2, 'lacquer'),
    // Precision crumbling + phase weave
    crumbling('w3_2_cr1', 134, 139, 8.2, 1.1, 'lacquer'),
    phase('w3_2_pm4', 144, 149, 8.8, 'magenta'),
    crumbling('w3_2_cr2', 154, 159, 8.2, 1.1, 'lacquer'),
    phase('w3_2_pc4', 164, 169, 9.0, 'cyan'),
    // Checkpoint 3
    solid('w3_2_cp3', 174, 184, 8.0, 3.2, 'lacquer'),
    phase('w3_2_pm5', 188.5, 194, 8.4, 'magenta'),
    solid('w3_2_goal', 198.5, 216, 8.5, 3.4, 'lacquer'),
  ],
  crates: [
    ...crateStack('w3_2_c_st', 8.2, 0, ['wood', 'bounce']),
    crate('w3_2_c_pm1', 18.2, 0.8, 'wood', 4),
    crate('w3_2_c_pc1', 28.6, 1.8, 'wood', 4),
    crate('w3_2_c_cp1', 59.8, 2.5, 'checkpoint'),
    ...crateRow('w3_2_c_c1', 62.2, 2.5, ['wood', 'tnt', 'wood']),
    crate('w3_2_c_s1', 87.5, 11.4, 'iron_bounce', 5),
    crate('w3_2_c_cp2', 114.8, 8.0, 'checkpoint'),
    ...crateStack('w3_2_c_c2', 117.4, 8.0, ['wood', 'wood']),
    crate('w3_2_c_c2t', 119.0, 8.0, 'tnt', 2),
    crate('w3_2_c_pm4', 146.5, 8.8, 'wood', 4),
    crate('w3_2_c_cp3', 177.5, 8.0, 'checkpoint'),
    crate('w3_2_c_c3', 180.5, 8.0, 'bounce', 5),
    ...crateRow('w3_2_c_goal', 202, 8.5, ['wood', 'iron', 'wood']),
  ],
  enemies: [
    wisp('w3_2_e1', 34, 4.8, 2.8, 1.2, 2.8),
    beetle('w3_2_e2', 69.2, 2.5, 2.2, 2.9),
    wisp('w3_2_e3', 95.5, 9.2, 3.0, 1.2, 2.8),
    wisp('w3_2_e4', 151.5, 11.2, 3.2, 1.3, 2.9),
    beetle('w3_2_e5', 124.8, 8.0, 2.6, 3.0),
  ],
  barrels: [],
  collectibles: [
    ...gemArc('w3_2_g1', 11, 1.5, 31, 3.2, 6, 2.2),
    ...gemArc('w3_2_g2', 36.5, 4.0, 52, 3.2, 5, 2.2),
    ...gemArc('w3_2_g_b1', 78.5, 4.5, 86, 8.4, 4, 2.6),
    ...gemArc('w3_2_g_b2', 95.5, 7.6, 103, 11.8, 4, 2.8),
    ...gemArc('w3_2_g_w', 134, 9.6, 169, 10.4, 7, 2.2),
    // 4 K-I-R-A
    kira('w3_2_k', 39.1, 5.6, 0),
    kira('w3_2_i', 95.5, 11.4, 1),
    kira('w3_2_r', 156.5, 11.0, 2),
    kira('w3_2_a', 191.2, 11.0, 3),
    // 3 Star Crystals
    star('w3_2_s0', 23.4, 5.8, 0),
    star('w3_2_s1', 87.5, 13.8, 1),
    star('w3_2_s2', 166.5, 13.0, 2),
    shield('w3_2_sh', 63, 4.0),
    heart('w3_2_ht', 118, 9.5),
  ],
  hazards: [
    sawPendulum('w3_2_pnd1', 23.4, 9.8, 5.6, 0.95, 2.5),
    sawPendulum('w3_2_pnd2', 44.4, 10.6, 5.8, 0.95, 2.6),
    sawRail('w3_2_saw1', 141.5, 10.2, 0.95, 0, 3.6, 3.0),
    sawPendulum('w3_2_pnd3', 161.5, 15.8, 6.0, 1.0, 2.7),
  ],
  checkpoints: [
    checkpoint('w3_2_chk1', 61, 2.5, 1),
    checkpoint('w3_2_chk2', 116, 8.0, 2),
    checkpoint('w3_2_chk3', 177.5, 8.0, 3),
  ],
  cameraZones: [sideCam(-10, 224, 2.4, 15.5)],
};

const level3_3: LevelDefinition = {
  id: 11,
  world: 3,
  stage: 3,
  code: '3-3',
  slug: 'barriles-del-espiritu',
  name: 'Barriles del Espíritu',
  subtitle: 'Cañones hacia plataformas de fase, torre de pared y corredor de Nitro',
  biome: 'twilight_shrine',
  difficulty: 7,
  difficultyLabel: 'Muy Difícil',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 214, y: 8.5, z: 0 },
  killY: -13,
  hasPhaseShift: true,
  platforms: [
    solid('w3_3_start', -6, 11, 0, 3.2, 'lacquer'),
    // Barrel 1 deck -> launches straight into Cyan phase landing!
    solid('w3_3_b1d', 15, 26, 0.5, 3.0, 'lacquer'),
    // Barrel 23.5,2.7 -> lands ~41.5 at y=1.0
    phase('w3_3_pc1', 37.5, 46.5, 1.0, 'cyan'),
    // Immediately crumbling -> Magenta phase jump
    crumbling('w3_3_cr1', 51.5, 56.5, 1.6, 1.1, 'lacquer'),
    phase('w3_3_pm1', 61.5, 67.5, 2.2, 'magenta'),
    // Checkpoint 1 before Spirit Wall-Jump Tower
    solid('w3_3_cp1', 72, 86, 2.5, 3.2, 'lacquer'),
    // Wall-jump tower: clear gap 86.8 to 92.0 = 5.2m!
    wallJump('w3_3_wl', 86.0, 5.2, 16.5, 1.6, 'lacquer'),
    wallJump('w3_3_wr', 92.8, 2.3, 14.5, 1.6, 'lacquer'),
    phase('w3_3_s0p', 79.5, 85.5, 17.0, 'magenta'),
    solid('w3_3_cp2', 92.0, 110, 14.5, 3.2, 'lacquer'),
    // Dual Barrel + Phase-Shift catch gauntlet!
    // Barrel 107.5,16.7 -> auto Barrel 122.5,17.2 -> lands ~140.5 on Magenta phase!
    phase('w3_3_pm_land', 135.5, 146.5, 14.0, 'magenta'),
    crumbling('w3_3_cr2', 151.5, 156.5, 11.5, 1.1, 'lacquer'),
    // Checkpoint 3 + Nitro corridor + ! Detonator
    solid('w3_3_cp3', 161.5, 182, 8.5, 3.2, 'lacquer'),
    phase('w3_3_pc2', 187, 193, 9.0, 'cyan'),
    crumbling('w3_3_cr3', 197.5, 202.5, 8.6, 1.1, 'lacquer'),
    solid('w3_3_goal', 207, 222, 8.5, 3.4, 'lacquer'),
  ],
  crates: [
    ...crateStack('w3_3_c_st', 8.2, 0, ['wood', 'bounce']),
    crate('w3_3_c_b1', 18.5, 0.5, 'wood', 4),
    crate('w3_3_c_n1', 20.5, 0.5, 'nitro', 2),
    crate('w3_3_c_pc1', 42, 1.0, 'wood', 4),
    crate('w3_3_c_cp1', 73.8, 2.5, 'checkpoint'),
    crate('w3_3_c_n2', 76.4, 2.5, 'nitro', 2),
    ...crateStack('w3_3_c_c1', 78.2, 2.5, ['wood', 'wood']),
    crate('w3_3_c_cp2', 95.2, 14.5, 'checkpoint'),
    ...crateRow('w3_3_c_c2', 97.6, 14.5, ['wood', 'tnt', 'wood']),
    crate('w3_3_c_pml', 141, 14.0, 'iron_bounce', 5),
    crate('w3_3_c_cp3', 163.5, 8.5, 'checkpoint'),
    crate('w3_3_c_n3', 166.2, 8.5, 'nitro', 2),
    crate('w3_3_c_n4', 170.0, 8.5, 'nitro', 2),
    // Mandatory ! Detonator
    crate('w3_3_c_det', 172.2, 8.5, 'detonator'),
    ...crateStack('w3_3_c_c3w', 168.0, 8.5, ['wood', 'wood']),
    ...crateRow('w3_3_c_goal', 210, 8.5, ['wood', 'wood', 'iron']),
  ],
  enemies: [
    slime('w3_3_e1', 82.4, 2.5, 1.9, 2.6),
    beetle('w3_3_e2', 103.6, 14.5, 1.8, 2.7),
    wisp('w3_3_e3', 154, 14.2, 2.8, 1.1, 2.8),
    beetle('w3_3_e4', 177.2, 8.5, 2.6, 2.9),
  ],
  barrels: [
    barrel('w3_3_bar1', 23.5, 2.7, 0.77, 0.64, 24.5, false, 0),
    // Chain 107.5,16.7 -> 122.5,17.2 -> lands ~140.5 at y=14.0
    barrel('w3_3_bar2', 107.5, 16.7, 0.75, 0.66, 24.2, false, 0),
    barrel('w3_3_bar3', 122.5, 17.2, 0.77, 0.64, 25.0, true, 0),
  ],
  collectibles: [
    ...gemArc('w3_3_g_b1', 25, 4.0, 40, 2.6, 6, 3.4),
    ...gemArc('w3_3_g_c1', 46.5, 2.8, 67.5, 3.8, 5, 2.0),
    ...gemLine('w3_3_gw1', 88.2, 5.0, 90.8, 9.0, 4),
    ...gemLine('w3_3_gw2', 90.8, 9.8, 88.2, 13.8, 4),
    ...gemArc('w3_3_g_b2', 109, 18.0, 121.5, 18.6, 5, 2.8),
    ...gemArc('w3_3_g_b3', 124, 18.4, 139, 15.6, 5, 3.2),
    ...gemArc('w3_3_g_fin', 182, 10.0, 207, 10.0, 6, 2.2),
    // 4 K-I-R-A
    kira('w3_3_k', 54, 4.4, 0),
    kira('w3_3_i', 89.4, 10.6, 1),
    kira('w3_3_r', 131.5, 21.0, 2),
    kira('w3_3_a', 190, 11.8, 3),
    // 3 Star Crystals
    star('w3_3_s0', 82.5, 19.2, 0),
    star('w3_3_s1', 115, 20.6, 1),
    star('w3_3_s2', 200, 12.8, 2),
    shield('w3_3_sh', 77, 4.0),
    heart('w3_3_ht', 167, 10.0),
  ],
  hazards: [
    sawRail('w3_3_saw_ch', 89.4, 8.6, 0.82, 0, 3.6, 2.5),
    sawPendulum('w3_3_pnd1', 131.5, 24.5, 5.8, 1.0, 2.5),
    sawPendulum('w3_3_pnd2', 195, 15.8, 6.0, 0.95, 2.7),
    spikes('w3_3_spk1', 167.2, 168.8, 8.5, 0.72),
  ],
  checkpoints: [
    checkpoint('w3_3_chk1', 75.5, 2.5, 1),
    checkpoint('w3_3_chk2', 97, 14.5, 2),
    checkpoint('w3_3_chk3', 165, 8.5, 3),
  ],
  cameraZones: [sideCam(-10, 230, 2.4, 15.5)],
};

const level3_4: LevelDefinition = {
  id: 12,
  world: 3,
  stage: 4,
  code: '3-4',
  slug: 'altar-crepuscular',
  name: 'Altar Crepuscular',
  subtitle: 'Ascenso de fases y enfrentamiento contra Sombra Kitsune',
  biome: 'twilight_shrine',
  difficulty: 8,
  difficultyLabel: 'Jefe W3',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 177.5, y: 6.0, z: 0 },
  killY: -13,
  hasPhaseShift: true,
  hasBoss: true,
  bossConfig: {
    arenaCenter: { x: 164, y: 6.0, z: 0 },
    arenaRadius: 14,
    maxHp: 8,
    name: 'Sombra Kitsune',
    worldId: 3,
  },
  platforms: [
    solid('w3_4_start', -6, 11, 0, 3.2, 'lacquer'),
    phase('w3_4_pm1', 15.5, 21.0, 1.0, 'magenta'),
    phase('w3_4_pc1', 26.0, 31.5, 2.2, 'cyan'),
    crumbling('w3_4_cr1', 36.5, 42.0, 3.0, 1.1, 'lacquer'),
    solid('w3_4_cp1', 46.5, 62, 3.5, 3.2, 'lacquer'),
    // Bouncy + phase climb into Barrel deck
    bouncy('w3_4_bnc1', 67.5, 3.0, 3.2, 0.9, 'lacquer'),
    phase('w3_4_pm2', 73.5, 79.5, 7.2, 'magenta'),
    solid('w3_4_bdeck', 84, 98, 6.0, 3.2, 'lacquer'),
    oneWay('w3_4_s1p', 87, 93, 10.2, 'lacquer'),
    // Barrel 95.5,8.2 -> lands ~113.5 at y=6.0
    solid('w3_4_preboss', 110, 146, 6.0, 3.2, 'lacquer'),
    // Boss Arena: center x=164, radius=14 -> spans 150..178
    solid('w3_4_arena', 146, 184, 6.0, 3.6, 'lacquer'),
    oneWay('w3_4_ar_l', 152.5, 157.5, 9.6, 'lacquer'),
    oneWay('w3_4_ar_r', 170.5, 175.5, 9.6, 'lacquer'),
  ],
  crates: [
    ...crateStack('w3_4_c_st', 8.2, 0, ['wood', 'bounce']),
    crate('w3_4_c_pm1', 18.2, 1.0, 'wood', 4),
    crate('w3_4_c_pc1', 28.8, 2.2, 'wood', 4),
    crate('w3_4_c_cp1', 48.5, 3.5, 'checkpoint'),
    crate('w3_4_c_n1', 51.0, 3.5, 'nitro', 2),
    ...crateRow('w3_4_c_c1', 52.8, 3.5, ['wood', 'tnt', 'wood']),
    ...crateStack('w3_4_c_bd', 87.5, 6.0, ['wood', 'wood']),
    crate('w3_4_c_s1', 90, 10.2, 'iron_bounce', 5),
    crate('w3_4_c_cp2', 120, 6.0, 'checkpoint'),
    crate('w3_4_c_det', 124, 6.0, 'detonator'),
    ...crateStack('w3_4_c_pb', 128, 6.0, ['wood', 'wood']),
    crate('w3_4_c_ar1', 150.5, 6.0, 'wood', 5),
    crate('w3_4_c_ar2', 175.5, 6.0, 'wood', 5),
  ],
  enemies: [
    wisp('w3_4_e1', 34, 5.2, 2.8, 1.1, 2.7),
    beetle('w3_4_e2', 59.0, 3.5, 1.9, 2.9),
    wisp('w3_4_e3', 76.5, 9.6, 3.0, 1.1, 2.8),
  ],
  barrels: [
    barrel('w3_4_bar1', 95.5, 8.2, 0.77, 0.64, 24.5, false, 0),
  ],
  collectibles: [
    ...gemArc('w3_4_g1', 11, 1.5, 31.5, 3.8, 6, 2.2),
    ...gemArc('w3_4_g_bnc', 67.5, 4.8, 75, 8.8, 4, 2.6),
    ...gemArc('w3_4_g_bar', 97, 9.4, 112, 7.8, 6, 3.6),
    ...gemLine('w3_4_g_pb', 126, 7.2, 144, 7.2, 5),
    // 4 K-I-R-A
    kira('w3_4_k', 28.8, 5.0, 0),
    kira('w3_4_i', 67.5, 9.6, 1),
    kira('w3_4_r', 104.5, 12.6, 2),
    kira('w3_4_a', 136, 8.8, 3),
    // 3 Star Crystals
    star('w3_4_s0', 39.2, 6.2, 0),
    star('w3_4_s1', 90, 12.6, 1),
    star('w3_4_s2', 155, 11.6, 2),
    shield('w3_4_sh', 130, 7.5),
    heart('w3_4_ht', 133.5, 7.5),
  ],
  hazards: [
    sawPendulum('w3_4_pnd1', 34, 10.6, 5.6, 0.95, 2.5),
    sawRail('w3_4_saw1', 82, 8.0, 0.95, 0, 3.4, 2.9),
    sawPendulum('w3_4_pnd2', 106, 15.6, 5.8, 0.95, 2.6),
    spikes('w3_4_spk1', 116.2, 118.0, 6.0, 0.72),
  ],
  checkpoints: [
    checkpoint('w3_4_chk1', 50, 3.5, 1),
    checkpoint('w3_4_chk2', 120, 6.0, 2),
  ],
  cameraZones: [sideCam(-10, 194, 2.4, 15.5)],
};

export const WORLD3_LEVELS: LevelDefinition[] = [
  level3_1,
  level3_2,
  level3_3,
  level3_4,
];

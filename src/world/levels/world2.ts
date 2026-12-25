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
  moving,
  oneWay,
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
// MUNDO 2 — RUINAS DE LA CASCADA (hasPhaseShift: false)
// =============================================================================

const level2_1: LevelDefinition = {
  id: 5,
  world: 2,
  stage: 1,
  code: '2-1',
  slug: 'acueducto-musgoso',
  name: 'Acueducto Musgoso',
  subtitle: 'Losas móviles sobre cascadas, sierras en riel y patrullas antiguas',
  biome: 'cascade_ruins',
  difficulty: 4,
  difficultyLabel: 'Desafiante',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 196, y: 5.5, z: 0 },
  killY: -13,
  hasPhaseShift: false,
  platforms: [
    solid('w2_1_start', -6, 11, 0, 3.2, 'stone'),
    // Moving aqueduct slabs
    moving('w2_1_mov1', 15.5, 21.0, 0.4, 6.5, 0, 1.8, 1.3, 'stone'),
    solid('w2_1_p1', 32, 46, 1.0, 3.2, 'stone'),
    oneWay('w2_1_ow1', 35, 43, 4.8, 'stone'),
    moving('w2_1_mov2', 50.5, 55.5, 1.2, 0, 4.2, 1.9, 1.2, 'stone'),
    // Checkpoint 1 aqueduct plaza
    solid('w2_1_cp1', 60, 76, 4.5, 3.2, 'stone'),
    // Saw rail arches
    solid('w2_1_arch1', 81, 95, 4.0, 3.0, 'stone'),
    crumbling('w2_1_cr1', 99.5, 104.5, 4.4, 1.1, 'stone'),
    moving('w2_1_mov3', 109.5, 114.5, 4.2, 7.0, 1.6, 2.0, 1.2, 'stone'),
    // Bonus high perch above moving slab
    oneWay('w2_1_s1p', 112.5, 118.5, 9.2, 'stone'),
    // Checkpoint 2
    solid('w2_1_cp2', 126, 142, 5.0, 3.2, 'stone'),
    // Rapid stone hop + bouncy shortcut
    bouncy('w2_1_bnc1', 147.5, 3.0, 4.6, 0.9, 'stone'),
    oneWay('w2_1_ow2', 152, 162, 8.6, 'stone'),
    solid('w2_1_low1', 152.5, 166, 4.5, 3.0, 'stone'),
    moving('w2_1_mov4', 170.5, 175.5, 4.8, 6.5, 0, 2.1, 1.2, 'stone'),
    // Goal sanctuary
    solid('w2_1_goal', 186.5, 204, 5.5, 3.4, 'stone'),
  ],
  crates: [
    ...crateStack('w2_1_c_st', 8.5, 0, ['wood', 'bounce']),
    ...crateRow('w2_1_c_p1', 33.8, 1.0, ['wood', 'tnt', 'wood']),
    crate('w2_1_c_ow1', 39, 4.8, 'wood', 4),
    crate('w2_1_c_cp1', 62.5, 4.5, 'checkpoint'),
    ...crateStack('w2_1_c_c1', 65.0, 4.5, ['wood', 'wood']),
    crate('w2_1_c_c1i', 66.8, 4.5, 'iron', 4),
    ...crateRow('w2_1_c_a1', 85, 4.0, ['wood', 'bounce', 'wood']),
    crate('w2_1_c_s1', 115.5, 9.2, 'iron_bounce', 5),
    crate('w2_1_c_cp2', 128.0, 5.0, 'checkpoint'),
    crate('w2_1_c_c2t', 130.6, 5.0, 'tnt', 2),
    ...crateStack('w2_1_c_c2w', 132.2, 5.0, ['wood', 'wood']),
    crate('w2_1_c_ow2', 157, 8.6, 'wood', 5),
    ...crateRow('w2_1_c_goal', 190.5, 5.5, ['wood', 'wood']),
  ],
  enemies: [
    beetle('w2_1_e1', 41.8, 1.0, 2.8, 2.6),
    slime('w2_1_e2', 72.2, 4.5, 2.8, 2.5),
    wisp('w2_1_e3', 88, 7.6, 4.0, 1.1, 2.2),
    beetle('w2_1_e4', 138.0, 5.0, 2.8, 2.8),
    wisp('w2_1_e5', 159, 6.8, 3.5, 1.2, 2.4),
  ],
  barrels: [],
  collectibles: [
    ...gemLine('w2_1_g0', 4.4, 1.1, 7.2, 1.1, 4),
    ...gemLine('w2_1_g_m1', 18, 2.4, 26, 2.4, 5),
    ...gemArc('w2_1_g_m2', 53, 3.2, 60, 6.2, 4, 2.2),
    ...gemLine('w2_1_g_a1', 83, 6.0, 93, 6.0, 5),
    ...gemArc('w2_1_g_m3', 104.5, 6.0, 112, 6.4, 4, 2.2),
    ...gemArc('w2_1_g_bnc', 147.5, 6.2, 154, 9.8, 4, 2.5),
    ...gemLine('w2_1_g_m4', 172.5, 6.5, 181, 6.8, 5),
    // 4 K-I-R-A
    kira('w2_1_k', 39, 7.4, 0),
    kira('w2_1_i', 88, 8.8, 1),
    kira('w2_1_r', 122, 9.2, 2),
    kira('w2_1_a', 179.5, 9.0, 3),
    // 3 Star Crystals
    star('w2_1_s0', 53, 8.6, 0),
    star('w2_1_s1', 115.5, 11.6, 1),
    star('w2_1_s2', 157, 11.0, 2),
    shield('w2_1_sh', 66.5, 6.0),
    heart('w2_1_ht', 132, 6.5),
  ],
  hazards: [
    sawRail('w2_1_saw1', 34.5, 2.05, 0.95, 9.0, 0, 2.5),
    sawRail('w2_1_saw2', 83.5, 5.1, 0.95, 9.5, 0, 2.9),
    sawPendulum('w2_1_pnd1', 102, 12.6, 6.0, 1.0, 2.2),
    spikes('w2_1_spk1', 154.0, 156.2, 4.5, 0.72),
    sawRail('w2_1_saw3', 160, 5.6, 0.95, 0, 3.2, 2.7),
  ],
  checkpoints: [
    checkpoint('w2_1_chk1', 64, 4.5, 1),
    checkpoint('w2_1_chk2', 130, 5.0, 2),
  ],
  cameraZones: [sideCam(-10, 212, 2.4, 15.5)],
};

const level2_2: LevelDefinition = {
  id: 6,
  world: 2,
  stage: 2,
  code: '2-2',
  slug: 'cataratas-de-nitro',
  name: 'Cataratas de Nitro',
  subtitle: 'Campos de Nitro, saltos quebradizos y dobles barriles sobre el abismo',
  biome: 'cascade_ruins',
  difficulty: 5,
  difficultyLabel: 'Exigente',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 204, y: 7.0, z: 0 },
  killY: -13,
  hasPhaseShift: false,
  platforms: [
    solid('w2_2_start', -6, 11, 0, 3.2, 'stone'),
    // Nitro minefield ridge
    solid('w2_2_p1', 16, 33, 0.4, 3.2, 'stone'),
    oneWay('w2_2_ow1', 21, 29, 4.2, 'stone'),
    // Crumbling cascade hops
    crumbling('w2_2_cr1', 37.5, 42.5, 0.8, 1.1, 'stone'),
    crumbling('w2_2_cr2', 47.0, 52.0, 1.4, 1.1, 'stone'),
    // Checkpoint 1 + Barrel Chain A launch deck
    solid('w2_2_cp1', 56.5, 70, 2.0, 3.2, 'stone'),
    // Barrel Chain A: 67.5,4.2 -> 82.5,5.0 -> 99.5,6.2 landing!
    solid('w2_2_mid', 96, 116, 4.5, 3.2, 'stone'),
    // Crumbling & saw waterfall bridge
    crumbling('w2_2_cr3', 120.5, 125.5, 5.0, 1.1, 'stone'),
    bouncy('w2_2_bnc1', 129.5, 3.0, 4.4, 0.9, 'stone'),
    oneWay('w2_2_s1p', 127, 132.5, 10.6, 'stone'),
    // Checkpoint 2 + Nitro gauntlet
    solid('w2_2_cp2', 135.5, 154, 5.5, 3.2, 'stone'),
    // Barrel Chain B: 151.5,7.8 -> 166.5,8.4 -> lands ~183.5, 7.0
    solid('w2_2_cp3', 179.5, 194, 7.0, 3.2, 'stone'),
    // Final crumbling hop to Goal Torii
    crumbling('w2_2_cr4', 194.5, 199, 7.0, 1.1, 'stone'),
    solid('w2_2_goal', 199.5, 212, 7.0, 3.4, 'stone'),
  ],
  crates: [
    ...crateStack('w2_2_c_st', 8.5, 0, ['wood', 'wood']),
    crate('w2_2_c_n1', 17.8, 0.4, 'nitro', 2),
    crate('w2_2_c_w1', 19.8, 0.4, 'wood', 4),
    crate('w2_2_c_n2', 21.8, 0.4, 'nitro', 2),
    crate('w2_2_c_ow1', 25, 4.2, 'iron_bounce', 5),
    crate('w2_2_c_cp1', 60, 2.0, 'checkpoint'),
    ...crateStack('w2_2_c_c1w', 63.5, 2.0, ['wood', 'bounce']),
    crate('w2_2_c_cp2m', 98.5, 4.5, 'checkpoint'),
    crate('w2_2_c_n3', 101.0, 4.5, 'nitro', 2),
    ...crateRow('w2_2_c_mid', 104.2, 4.5, ['wood', 'tnt', 'wood']),
    crate('w2_2_c_n4', 108.5, 4.5, 'nitro', 2),
    crate('w2_2_c_s1', 130, 10.6, 'wood', 5),
    crate('w2_2_c_cp2', 137.5, 5.5, 'checkpoint'),
    crate('w2_2_c_n5', 140.2, 5.5, 'nitro', 2),
    ...crateStack('w2_2_c_c2w', 142.2, 5.5, ['wood', 'wood']),
    // Mandatory ! Detonator for all 5 Nitro crates
    crate('w2_2_c_det', 184, 7.0, 'detonator'),
    ...crateRow('w2_2_c_fin', 187.5, 7.0, ['wood', 'iron', 'wood']),
  ],
  enemies: [
    beetle('w2_2_e1', 28.0, 0.4, 3.2, 2.7),
    slime('w2_2_e2', 112.8, 4.5, 2.0, 2.5),
    wisp('w2_2_e3', 123, 8.0, 3.2, 1.3, 2.4),
    beetle('w2_2_e4', 147.2, 5.5, 2.4, 2.8),
  ],
  barrels: [
    // Barrel Chain A: 67.5,4.2 -> 82.5,5.0 -> ~100 at y=4.5
    barrel('w2_2_bar1', 67.5, 4.2, 0.74, 0.67, 24.5, false, 0),
    barrel('w2_2_bar2', 82.5, 5.0, 0.78, 0.62, 24.8, true, 0),
    // Barrel Chain B: 151.5,7.8 -> 166.5,8.4 -> ~183.5 at y=7.0
    barrel('w2_2_bar3', 151.5, 7.8, 0.75, 0.66, 24.2, false, 0),
    barrel('w2_2_bar4', 166.5, 8.4, 0.79, 0.61, 24.5, true, 0),
  ],
  collectibles: [
    ...gemArc('w2_2_g1', 11, 1.4, 16, 1.9, 4, 2.1),
    ...gemLine('w2_2_g_ow', 22, 5.6, 28, 5.6, 4),
    ...gemArc('w2_2_g_cr', 33, 2.0, 52, 3.0, 6, 2.4),
    ...gemArc('w2_2_g_b1', 69, 5.6, 81.5, 6.2, 5, 3.0),
    ...gemArc('w2_2_g_b2', 84, 6.2, 98, 6.0, 5, 3.2),
    ...gemArc('w2_2_g_b3', 153, 9.0, 165.5, 9.6, 5, 2.8),
    ...gemArc('w2_2_g_b4', 168, 9.6, 182, 8.4, 5, 3.0),
    // 4 K-I-R-A
    kira('w2_2_k', 25, 7.2, 0),
    kira('w2_2_i', 75, 9.4, 1),
    kira('w2_2_r', 123, 7.6, 2),
    kira('w2_2_a', 175, 11.4, 3),
    // 3 Star Crystals
    star('w2_2_s0', 44.8, 5.0, 0),
    star('w2_2_s1', 91, 9.6, 1),
    star('w2_2_s2', 130, 12.8, 2),
    shield('w2_2_sh', 62, 3.5),
    heart('w2_2_ht', 141, 7.0),
  ],
  hazards: [
    sawPendulum('w2_2_pnd1', 44.8, 10.6, 6.2, 0.95, 2.3),
    sawPendulum('w2_2_pnd2', 91, 14.0, 5.8, 1.0, 2.4),
    sawRail('w2_2_saw1', 118, 6.2, 0.95, 0, 3.4, 2.8),
    sawPendulum('w2_2_pnd3', 174, 15.8, 6.0, 0.95, 2.4),
    spikes('w2_2_spk1', 101.8, 103.5, 4.5, 0.72),
  ],
  checkpoints: [
    checkpoint('w2_2_chk1', 60, 2.0, 1),
    checkpoint('w2_2_chk2', 100, 4.5, 2),
    checkpoint('w2_2_chk3', 139, 5.5, 3),
  ],
  cameraZones: [sideCam(-10, 220, 2.4, 15.5)],
};

const level2_3: LevelDefinition = {
  id: 7,
  world: 2,
  stage: 3,
  code: '2-3',
  slug: 'molino-de-sierras',
  name: 'Molino de Sierras',
  subtitle: 'Ritmo implacable de sierras, chimenea de salto en pared y pasarelas estrechas',
  biome: 'cascade_ruins',
  difficulty: 6,
  difficultyLabel: 'Difícil',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 206, y: 9.0, z: 0 },
  killY: -13,
  hasPhaseShift: false,
  platforms: [
    solid('w2_3_start', -6, 11, 0, 3.2, 'stone'),
    // Tight one-way rhythm gauntlet with pendulums
    oneWay('w2_3_ow1', 15.5, 21.5, 1.0, 'stone'),
    oneWay('w2_3_ow2', 26.0, 32.0, 2.2, 'stone'),
    oneWay('w2_3_ow3', 36.5, 42.5, 1.6, 'stone'),
    oneWay('w2_3_ow4', 47.0, 53.0, 2.6, 'stone'),
    // Checkpoint 1 before Wall-Jump Mill Chimney
    solid('w2_3_cp1', 57.5, 72, 2.5, 3.2, 'stone'),
    // Wall-jump chimney: clear gap 72.8 to 78.0 = 5.2m!
    wallJump('w2_3_wl', 72.0, 5.2, 16.5, 1.6, 'stone'),
    wallJump('w2_3_wr', 78.8, 2.3, 15.0, 1.6, 'stone'),
    // High bonus ledge left of top
    oneWay('w2_3_s0p', 66.0, 72.0, 17.0, 'stone'),
    // Exit terrace (Checkpoint 2)
    solid('w2_3_cp2', 78.0, 96, 15.0, 3.2, 'stone'),
    // Descending sawblade rail & pendulum run!
    crumbling('w2_3_cr1', 100.5, 105.5, 13.0, 1.1, 'stone'),
    oneWay('w2_3_ow5', 110, 116, 10.6, 'stone'),
    moving('w2_3_mov1', 120.5, 125.5, 8.8, 7.0, 0, 2.3, 1.2, 'stone'),
    solid('w2_3_mid', 137, 154, 8.0, 3.2, 'stone'),
    // Checkpoint 3 + Final Mill Sprint
    crumbling('w2_3_cr2', 158.5, 163.5, 8.4, 1.1, 'stone'),
    oneWay('w2_3_ow6', 168, 173.5, 9.4, 'stone'),
    crumbling('w2_3_cr3', 178, 183, 8.8, 1.1, 'stone'),
    bouncy('w2_3_bnc1', 187.5, 3.0, 8.0, 0.9, 'stone'),
    // High reward perch above bouncer
    oneWay('w2_3_s2p', 185, 191, 13.4, 'stone'),
    solid('w2_3_goal', 194, 214, 9.0, 3.4, 'stone'),
  ],
  crates: [
    ...crateStack('w2_3_c_st', 8.8, 0, ['wood', 'bounce']),
    crate('w2_3_c_ow2', 29, 2.2, 'wood', 4),
    crate('w2_3_c_ow4', 50, 2.6, 'wood', 4),
    crate('w2_3_c_cp1', 59.5, 2.5, 'checkpoint'),
    crate('w2_3_c_n1', 62.0, 2.5, 'nitro', 2),
    ...crateStack('w2_3_c_c1w', 63.8, 2.5, ['wood', 'wood']),
    crate('w2_3_c_cp2', 81.5, 15.0, 'checkpoint'),
    ...crateRow('w2_3_c_c2', 84.0, 15.0, ['wood', 'tnt', 'wood']),
    crate('w2_3_c_n2', 88.0, 15.0, 'nitro', 2),
    crate('w2_3_c_cp3', 139.2, 8.0, 'checkpoint'),
    crate('w2_3_c_n3', 141.6, 8.0, 'nitro', 2),
    // Mandatory ! Detonator
    crate('w2_3_c_det', 146.2, 8.0, 'detonator'),
    ...crateStack('w2_3_c_mid', 143.8, 8.0, ['wood', 'bounce']),
    crate('w2_3_c_s2', 188, 13.4, 'iron_bounce', 5),
    ...crateRow('w2_3_c_goal', 198, 9.0, ['wood', 'wood', 'iron']),
  ],
  enemies: [
    slime('w2_3_e1', 68.2, 2.5, 2.1, 2.6),
    beetle('w2_3_e2', 92.6, 15.0, 2.2, 2.8),
    wisp('w2_3_e3', 113, 13.0, 3.2, 1.2, 2.6),
    beetle('w2_3_e4', 150.6, 8.0, 2.1, 2.9),
  ],
  barrels: [],
  collectibles: [
    ...gemLine('w2_3_g0', 4.4, 1.1, 7.6, 1.1, 4),
    ...gemArc('w2_3_g1', 15.5, 2.4, 32, 3.4, 6, 2.0),
    ...gemArc('w2_3_g2', 36.5, 3.0, 53, 4.0, 5, 2.0),
    // Chimney zig-zag trail
    ...gemLine('w2_3_gw1', 74.2, 5.0, 76.8, 9.0, 4),
    ...gemLine('w2_3_gw2', 76.8, 9.8, 74.2, 13.8, 4),
    ...gemLine('w2_3_g_m1', 122, 10.6, 132, 10.6, 5),
    ...gemArc('w2_3_g_fin', 158.5, 10.0, 183, 10.2, 6, 2.4),
    // 4 K-I-R-A
    kira('w2_3_k', 39.5, 4.8, 0),
    kira('w2_3_i', 75.4, 10.5, 1),
    kira('w2_3_r', 127.5, 12.2, 2),
    kira('w2_3_a', 170.8, 12.4, 3),
    // 3 Star Crystals
    star('w2_3_s0', 69, 19.2, 0),
    star('w2_3_s1', 113, 15.2, 1),
    star('w2_3_s2', 188, 15.6, 2),
    shield('w2_3_sh', 63, 4.0),
    heart('w2_3_ht', 143, 9.5),
  ],
  hazards: [
    sawPendulum('w2_3_pnd1', 23.8, 8.8, 6.0, 0.95, 2.4),
    sawPendulum('w2_3_pnd2', 44.8, 9.6, 6.2, 0.95, 2.6),
    // Mid-chimney rhythmic saw moving vertically!
    sawRail('w2_3_saw_ch', 75.4, 8.5, 0.8, 0, 3.6, 2.3),
    sawRail('w2_3_saw1', 107.8, 11.4, 0.95, 0, 3.5, 2.8),
    sawPendulum('w2_3_pnd3', 165.8, 15.6, 6.0, 1.0, 2.5),
    sawPendulum('w2_3_pnd4', 175.8, 15.8, 6.0, 1.0, 2.7),
    sawRail('w2_3_saw2', 185.0, 9.6, 0.9, 0, 3.2, 2.8),
  ],
  checkpoints: [
    checkpoint('w2_3_chk1', 61, 2.5, 1),
    checkpoint('w2_3_chk2', 83, 15.0, 2),
    checkpoint('w2_3_chk3', 141, 8.0, 3),
  ],
  cameraZones: [sideCam(-10, 222, 2.4, 15.5)],
};

const level2_4: LevelDefinition = {
  id: 8,
  world: 2,
  stage: 4,
  code: '2-4',
  slug: 'templo-de-la-tormenta',
  name: 'Templo de la Tormenta',
  subtitle: 'Sprint entre ruinas y duelo contra el Gólem de la Cascada',
  biome: 'cascade_ruins',
  difficulty: 6,
  difficultyLabel: 'Jefe W2',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 167.5, y: 5.0, z: 0 },
  killY: -13,
  hasPhaseShift: false,
  hasBoss: true,
  bossConfig: {
    arenaCenter: { x: 154, y: 5.0, z: 0 },
    arenaRadius: 14,
    maxHp: 7,
    name: 'Gólem de la Cascada',
    worldId: 2,
  },
  platforms: [
    solid('w2_4_start', -6, 11, 0, 3.2, 'stone'),
    moving('w2_4_mov1', 15.5, 20.5, 0.5, 6.5, 0.8, 2.1, 1.2, 'stone'),
    crumbling('w2_4_cr1', 31.5, 36.5, 1.4, 1.1, 'stone'),
    solid('w2_4_cp1', 41.5, 58, 2.0, 3.2, 'stone'),
    oneWay('w2_4_ow1', 45, 53, 5.8, 'stone'),
    // Sawblade canyon sprint + bouncy vault
    crumbling('w2_4_cr2', 62.5, 67.5, 2.6, 1.1, 'stone'),
    bouncy('w2_4_bnc1', 72.5, 3.0, 2.2, 0.9, 'stone'),
    solid('w2_4_bdeck', 78, 92, 5.0, 3.2, 'stone'),
    // Barrel launches ~89.5,7.2 -> lands ~108 at y=5.0
    solid('w2_4_preboss', 105, 136, 5.0, 3.2, 'stone'),
    // Boss Arena: center x=154, radius=14 -> spans 140..168
    solid('w2_4_arena', 136, 174, 5.0, 3.6, 'stone'),
    oneWay('w2_4_ar_l', 142.5, 147.5, 8.6, 'stone'),
    oneWay('w2_4_ar_r', 160.5, 165.5, 8.6, 'stone'),
  ],
  crates: [
    ...crateStack('w2_4_c_st', 8.2, 0, ['wood', 'bounce']),
    crate('w2_4_c_cp1', 43.5, 2.0, 'checkpoint'),
    crate('w2_4_c_n1', 46.2, 2.0, 'nitro', 2),
    crate('w2_4_c_ow1', 49, 5.8, 'iron_bounce', 5),
    ...crateRow('w2_4_c_c1', 48.2, 2.0, ['wood', 'tnt', 'wood']),
    ...crateStack('w2_4_c_bd', 80.2, 5.0, ['wood', 'wood']),
    crate('w2_4_c_n2', 82.0, 5.0, 'nitro', 2),
    crate('w2_4_c_cp2', 114, 5.0, 'checkpoint'),
    crate('w2_4_c_det', 118, 5.0, 'detonator'),
    ...crateStack('w2_4_c_pb', 122, 5.0, ['wood', 'wood']),
    crate('w2_4_c_ar1', 140.5, 5.0, 'wood', 5),
    crate('w2_4_c_ar2', 165.5, 5.0, 'wood', 5),
  ],
  enemies: [
    beetle('w2_4_e1', 54.4, 2.0, 2.0, 2.7),
    wisp('w2_4_e2', 65, 6.2, 3.0, 1.2, 2.5),
    beetle('w2_4_e3', 86.0, 5.0, 1.9, 2.7),
  ],
  barrels: [
    barrel('w2_4_bar1', 89.5, 7.2, 0.77, 0.64, 24.5, false, 0),
  ],
  collectibles: [
    ...gemLine('w2_4_g_m1', 18, 2.4, 26, 2.8, 5),
    ...gemArc('w2_4_g_bnc', 72.5, 4.0, 79, 6.6, 4, 2.6),
    ...gemArc('w2_4_g_bar', 91, 8.4, 106, 6.8, 6, 3.6),
    ...gemLine('w2_4_g_pb', 120, 6.2, 134, 6.2, 5),
    // 4 K-I-R-A
    kira('w2_4_k', 34, 4.4, 0),
    kira('w2_4_i', 49, 8.6, 1),
    kira('w2_4_r', 98.5, 11.4, 2),
    kira('w2_4_a', 129, 7.8, 3),
    // 3 Star Crystals
    star('w2_4_s0', 28.5, 5.2, 0),
    star('w2_4_s1', 72.5, 9.8, 1),
    star('w2_4_s2', 145, 10.6, 2),
    shield('w2_4_sh', 124, 6.5),
    heart('w2_4_ht', 127.5, 6.5),
  ],
  hazards: [
    sawPendulum('w2_4_pnd1', 28.5, 11.2, 5.8, 0.95, 2.4),
    sawRail('w2_4_saw1', 60, 4.2, 0.95, 8.0, 0, 2.9),
    sawPendulum('w2_4_pnd2', 100, 14.5, 5.8, 0.95, 2.5),
    spikes('w2_4_spk1', 110.2, 112.0, 5.0, 0.72),
  ],
  checkpoints: [
    checkpoint('w2_4_chk1', 45, 2.0, 1),
    checkpoint('w2_4_chk2', 114, 5.0, 2),
  ],
  cameraZones: [sideCam(-10, 184, 2.4, 15.5)],
};

export const WORLD2_LEVELS: LevelDefinition[] = [
  level2_1,
  level2_2,
  level2_3,
  level2_4,
];

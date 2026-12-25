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
} from './levelBuilder';

// =============================================================================
// MUNDO 1 — BOSQUE ÁMBAR (hasPhaseShift: false)
// =============================================================================

const level1_1: LevelDefinition = {
  id: 1,
  world: 1,
  stage: 1,
  code: '1-1',
  slug: 'sendero-otonal',
  name: 'Sendero Otoñal',
  subtitle: 'Saltos precisos, primeras sierras y un barril entre hojas doradas',
  biome: 'amber_forest',
  difficulty: 2,
  difficultyLabel: 'Media',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 178, y: 4.5, z: 0 },
  killY: -12,
  hasPhaseShift: false,
  platforms: [
    // Opening meadow (topY = 0)
    solid('w1_1_start', -6, 12, 0, 3.2, 'grass_amber'),
    // Stepping ledges (gaps 4.5m, 5.2m)
    solid('w1_1_p1', 16.5, 25, 0.8, 3.0, 'grass_amber'),
    solid('w1_1_p2', 30.2, 39, 1.4, 3.0, 'grass_amber'),
    // Overhead bonus one-way canopy deck
    oneWay('w1_1_ow1', 21, 31, 4.4, 'wood'),
    // Moving wooden lift (+6.5m horizontal)
    moving('w1_1_mov1', 43, 48.5, 1.5, 6.5, 0, 1.45, 1.2, 'wood'),
    // Bridge with early rail sawblade intro
    solid('w1_1_bridge', 59, 73, 1.5, 2.8, 'wood'),
    // Checkpoint 1 clearing
    solid('w1_1_cp1', 73, 84, 1.5, 3.0, 'grass_amber'),
    // Bouncy mushroom -> high canopy bonus route for Star Crystal 0
    bouncy('w1_1_bnc1', 80.5, 3.0, 2.0, 0.9, 'grass_amber'),
    oneWay('w1_1_high1', 84, 96, 6.4, 'wood'),
    // Lower main route with spikes & beetle
    solid('w1_1_low1', 88, 102, 1.5, 3.0, 'stone'),
    // Double-jump gap (7.0m) with K-I-R-A 'I' at apex -> crumbling stepping stone
    crumbling('w1_1_cr1', 109, 114.5, 2.2, 1.1, 'wood'),
    // Checkpoint 2 + Barrel launch terrace
    solid('w1_1_cp2', 119.5, 132, 2.5, 3.0, 'grass_amber'),
    // Barrel lands around x=144.9, y=4.0
    solid('w1_1_land', 139, 158, 4.0, 3.2, 'grass_amber'),
    // Elevated one-way reward perch above landing
    oneWay('w1_1_ow2', 147, 155, 7.6, 'wood'),
    // Final sprint with crumbling bridge & cheeky rail saw
    crumbling('w1_1_cr2', 162.5, 167.5, 4.2, 1.1, 'wood'),
    // Goal Torii sanctuary
    solid('w1_1_goal', 171.5, 186, 4.5, 3.4, 'grass_amber'),
  ],
  crates: [
    ...crateStack('w1_1_c_open', 8.2, 0, ['wood', 'wood']),
    crate('w1_1_c_open2', 9.7, 0, 'bounce', 5),
    ...crateRow('w1_1_c_p1', 17.6, 0.8, ['wood', 'bounce', 'wood']),
    ...crateStack('w1_1_c_ow1', 26, 4.4, ['wood', 'wood']),
    crate('w1_1_c_p2a', 31.8, 1.4, 'iron', 4),
    crate('w1_1_c_cp1', 75, 1.5, 'checkpoint'),
    // TNT intro cluster
    ...crateRow('w1_1_c_tnt', 92.2, 1.5, ['wood', 'tnt', 'wood']),
    crate('w1_1_c_tnt_top', 93.35, 2.6, 'wood', 4),
    crate('w1_1_c_low_i', 100.8, 1.5, 'iron_bounce', 5),
    crate('w1_1_c_cp2', 122, 2.5, 'checkpoint'),
    ...crateStack('w1_1_c_bdeck', 125.5, 2.5, ['wood', 'bounce']),
    ...crateStack('w1_1_c_land', 141.0, 4.0, ['wood', 'wood']),
    crate('w1_1_c_land_tnt', 154.6, 4.0, 'tnt', 2),
    crate('w1_1_c_land_w', 155.8, 4.0, 'wood', 4),
    crate('w1_1_c_ow2', 151, 7.6, 'wood', 5),
    crate('w1_1_c_goal', 174.5, 4.5, 'wood', 6),
  ],
  enemies: [
    slime('w1_1_e1', 22.8, 0.8, 1.5, 2.0),
    beetle('w1_1_e2', 35.8, 1.4, 2.2, 2.2),
    slime('w1_1_e3', 97.6, 1.5, 1.7, 2.2),
    beetle('w1_1_e4', 148.0, 4.0, 4.8, 2.5),
  ],
  barrels: [
    // dx=0.76, dy=0.65, P=25 -> vx=19.0, vy=16.25 -> lands ~144.9 at y=4.0
    barrel('w1_1_bar1', 128, 4.6, 0.76, 0.65, 25, false, 0),
  ],
  collectibles: [
    ...gemLine('w1_1_g_open', 4.4, 1.0, 6.8, 1.0, 4),
    ...gemArc('w1_1_g_a1', 12, 1.4, 16.5, 2.0, 4, 2.0),
    ...gemArc('w1_1_g_a2', 25, 2.2, 30.2, 2.7, 4, 2.2),
    ...gemLine('w1_1_g_mov', 44.5, 3.0, 53.5, 3.0, 5),
    ...gemLine('w1_1_g_br', 61, 3.0, 71, 3.0, 5),
    ...gemArc('w1_1_g_bnc', 80.5, 3.6, 86, 7.6, 4, 2.4),
    ...gemArc('w1_1_g_dj', 102, 2.9, 109, 3.4, 5, 3.1),
    ...gemArc('w1_1_g_bar', 129, 5.4, 144, 5.4, 6, 3.8),
    ...gemArc('w1_1_g_fin', 158, 5.4, 171.5, 5.9, 6, 2.2),
    // 4 K-I-R-A
    kira('w1_1_k', 26, 7.4, 0),
    kira('w1_1_i', 105.5, 6.2, 1),
    kira('w1_1_r', 136.5, 8.2, 2),
    kira('w1_1_a', 165, 6.6, 3),
    // 3 Star Crystals
    star('w1_1_s0', 92, 8.2, 0),
    star('w1_1_s1', 151, 9.8, 1),
    star('w1_1_s2', 165, 8.8, 2),
    shield('w1_1_sh', 77.5, 2.8),
    heart('w1_1_ht', 120.5, 3.8),
  ],
  hazards: [
    // Early rail sawblade patrolling gently on the wooden bridge
    sawRail('w1_1_saw1', 62.5, 2.55, 0.9, 7.0, 0, 2.1),
    // Spikes guarding low route shortcut
    spikes('w1_1_spk1', 89.2, 91.4, 1.5, 0.72),
    // Cheeky sawblade hovering under Star Crystal 2 on final dash
    sawRail('w1_1_saw2', 159.5, 5.4, 0.85, 0, 3.0, 2.3),
  ],
  checkpoints: [
    checkpoint('w1_1_chk1', 75, 1.5, 1),
    checkpoint('w1_1_chk2', 122, 2.5, 2),
  ],
  cameraZones: [sideCam(-10, 195, 2.3, 15.0)],
  tutorialHints: [
    {
      pos: { x: 2, y: 1, z: 0 },
      radius: 7,
      textXbox: 'Stick Izq: Correr • (A): Saltar / Doble salto / Planear',
      textKb: 'A/D: Correr • [Espacio]: Saltar / Doble salto / Planear',
    },
    {
      pos: { x: 18, y: 1.5, z: 0 },
      radius: 6,
      textXbox: '(X): Giro Kitsune • (B/RB): Rodar para romper y saltar lejos',
      textKb: '[J/Z]: Giro Kitsune • [Shift]: Rodar para romper y saltar lejos',
    },
    {
      pos: { x: 92, y: 2.5, z: 0 },
      radius: 6,
      textXbox: '¡TNT explota tras 3s! Golpéala con (X) o salta y huye',
      textKb: '¡TNT explota tras 3s! Golpéala con [J] o salta y huye',
    },
    {
      pos: { x: 128, y: 4.0, z: 0 },
      radius: 6,
      textXbox: '¡Barril Cañón! Pulsa (A) para dispararte al otro lado',
      textKb: '¡Barril Cañón! Pulsa [Espacio] para dispararte al otro lado',
    },
  ],
};

const level1_2: LevelDefinition = {
  id: 2,
  world: 1,
  stage: 2,
  code: '1-2',
  slug: 'barriles-del-dosel',
  name: 'Barriles del Dosel',
  subtitle: 'Cadenas de barriles DKC, copas escalonadas y sierras pendulares',
  biome: 'amber_forest',
  difficulty: 3,
  difficultyLabel: 'Media-Alta',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 190, y: 7.5, z: 0 },
  killY: -12,
  hasPhaseShift: false,
  platforms: [
    solid('w1_2_start', -6, 12, 0, 3.2, 'grass_amber'),
    // Canopy approach with pendulum saw
    solid('w1_2_p1', 16.5, 29, 0.5, 3.0, 'wood'),
    // Vertical one-way canopy climb
    oneWay('w1_2_ow1', 29.5, 36.5, 3.2, 'wood'),
    oneWay('w1_2_ow2', 36.0, 43.0, 5.8, 'wood'),
    oneWay('w1_2_ow3', 28.5, 35.0, 8.6, 'wood'),
    // Checkpoint 1 launch deck (after climb)
    solid('w1_2_cp1', 45.5, 61, 6.0, 3.2, 'grass_amber'),
    // Barrel Chain A flies 59 -> 72.5 -> 86.5 -> 103.6!
    solid('w1_2_mid', 99, 118, 6.5, 3.2, 'grass_amber'),
    // Pendulum + moving slab gauntlet
    moving('w1_2_mov1', 122.5, 127.5, 6.5, 5.5, 1.5, 1.6, 1.2, 'wood'),
    crumbling('w1_2_cr1', 136, 141.5, 7.2, 1.1, 'wood'),
    bouncy('w1_2_bnc1', 138.8, 2.8, 7.7, 0.9, 'grass_amber'),
    oneWay('w1_2_high1', 134, 143, 12.2, 'wood'),
    crumbling('w1_2_cr2', 146.5, 152, 6.8, 1.1, 'wood'),
    // Barrel Chain B launch deck
    solid('w1_2_b2deck', 156.5, 169, 6.5, 3.2, 'wood'),
    // Goal canopy terrace (Barrel B2 lands ~185 at y=7.5)
    solid('w1_2_goal', 179.5, 196, 7.5, 3.4, 'grass_amber'),
    oneWay('w1_2_goal_hi', 180, 186, 11.4, 'wood'),
  ],
  crates: [
    ...crateStack('w1_2_c_start', 8.8, 0, ['wood', 'bounce']),
    ...crateRow('w1_2_c_p1', 18.0, 0.5, ['wood', 'tnt', 'wood']),
    crate('w1_2_c_ow1', 33, 3.2, 'wood', 4),
    crate('w1_2_c_ow2', 39.5, 5.8, 'bounce', 5),
    crate('w1_2_c_ow3', 31.5, 8.6, 'wood', 5),
    crate('w1_2_c_cp1', 48, 6.0, 'checkpoint'),
    ...crateStack('w1_2_c_cp1s', 50.2, 6.0, ['wood', 'wood']),
    crate('w1_2_c_cp2', 101.2, 6.5, 'checkpoint'),
    ...crateRow('w1_2_c_mid', 104.0, 6.5, ['wood', 'iron', 'wood', 'tnt', 'wood']),
    crate('w1_2_c_hi1', 138.5, 12.2, 'iron_bounce', 5),
    ...crateStack('w1_2_c_b2', 158.0, 6.5, ['wood', 'wood']),
    crate('w1_2_c_b2b', 159.8, 6.5, 'bounce', 5),
    crate('w1_2_c_gh', 183, 11.4, 'wood', 5),
    ...crateRow('w1_2_c_goal', 184, 7.5, ['wood', 'wood']),
  ],
  enemies: [
    beetle('w1_2_e1', 25.0, 0.5, 2.8, 2.4),
    slime('w1_2_e2', 55.2, 6.0, 2.8, 2.3),
    beetle('w1_2_e3', 113.6, 6.5, 3.2, 2.5),
    slime('w1_2_e4', 163.6, 6.5, 1.9, 2.3),
  ],
  barrels: [
    // Barrel Chain A: 59,8.2 -> 72.5,9.0 -> 86.5,9.5 -> 103.6,7.6
    barrel('w1_2_bar1', 59.0, 8.2, 0.72, 0.69, 23.5, false, 0),
    barrel('w1_2_bar2', 72.5, 9.0, 0.78, 0.62, 24.0, true, 0),
    barrel('w1_2_bar3', 86.5, 9.5, 0.82, 0.57, 24.5, false, 0),
    // Barrel Chain B: 166.5,8.8 -> lands ~184 at y=7.5
    barrel('w1_2_bar4', 166.5, 8.8, 0.77, 0.64, 24.5, false, 0),
  ],
  collectibles: [
    ...gemLine('w1_2_g0', 4.4, 1.0, 7.4, 1.0, 4),
    ...gemArc('w1_2_g1', 12, 1.6, 16.5, 2.0, 4, 2.0),
    ...gemLine('w1_2_g_cl', 31, 4.6, 39, 7.2, 4),
    ...gemArc('w1_2_g_b1', 60, 9.2, 72, 9.8, 5, 2.8),
    ...gemArc('w1_2_g_b2', 73.5, 10.0, 86, 10.3, 5, 2.5),
    ...gemArc('w1_2_g_b3', 87.5, 10.2, 102, 8.4, 5, 2.4),
    ...gemLine('w1_2_g_mov', 124, 8.5, 132, 9.6, 4),
    ...gemArc('w1_2_g_b4', 168, 9.8, 183, 9.0, 6, 3.6),
    // 4 K-I-R-A
    kira('w1_2_k', 39.5, 8.2, 0),
    kira('w1_2_i', 79.5, 12.1, 1),
    kira('w1_2_r', 149.2, 8.6, 2),
    kira('w1_2_a', 175.5, 12.6, 3),
    // 3 Star Crystals
    star('w1_2_s0', 31.5, 11.2, 0),
    star('w1_2_s1', 138.5, 14.4, 1),
    star('w1_2_s2', 183, 13.6, 2),
    shield('w1_2_sh', 51.5, 7.5),
    heart('w1_2_ht', 102, 8.0),
  ],
  hazards: [
    // Swinging pendulum saws!
    sawPendulum('w1_2_pnd1', 14.2, 8.8, 6.2, 0.95, 1.9),
    sawPendulum('w1_2_pnd2', 93.5, 15.8, 5.8, 1.0, 2.1),
    sawPendulum('w1_2_pnd3', 144.0, 14.2, 6.0, 0.95, 2.2),
    sawRail('w1_2_saw1', 150.5, 8.2, 0.9, 0, 3.4, 2.4),
  ],
  checkpoints: [
    checkpoint('w1_2_chk1', 49, 6.0, 1),
    checkpoint('w1_2_chk2', 104, 6.5, 2),
  ],
  cameraZones: [sideCam(-10, 205, 2.4, 15.5)],
};

const level1_3: LevelDefinition = {
  id: 3,
  world: 1,
  stage: 3,
  code: '1-3',
  slug: 'puente-quebradizo',
  name: 'Puente Quebradizo',
  subtitle: 'Puentes que caen, foso de salto en pared y cajas Nitro',
  biome: 'amber_forest',
  difficulty: 4,
  difficultyLabel: 'Desafiante',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 198, y: 6.5, z: 0 },
  killY: -13,
  hasPhaseShift: false,
  platforms: [
    solid('w1_3_start', -6, 11, 0, 3.2, 'grass_amber'),
    // Crumbling bridge sprint!
    crumbling('w1_3_cr1', 15.5, 20.5, 0.4, 1.1, 'wood'),
    crumbling('w1_3_cr2', 25.0, 30.0, 0.9, 1.1, 'wood'),
    crumbling('w1_3_cr3', 34.5, 39.5, 1.4, 1.1, 'wood'),
    crumbling('w1_3_cr4', 44.0, 49.0, 1.0, 1.1, 'wood'),
    // Optional high one-way bonus route above bridge
    oneWay('w1_3_ow1', 26, 34, 4.8, 'wood'),
    // Checkpoint 1 before Wall-Jump shaft
    solid('w1_3_cp1', 53.5, 68.5, 1.0, 3.2, 'grass_amber'),
    // Wall-Jump Hollow Tree Shaft (clear gap: 68.8 to 74.0 = 5.2m!)
    wallJump('w1_3_wl', 68.0, 3.4, 13.8, 1.6, 'wood'),
    wallJump('w1_3_wr', 74.8, 0.8, 12.6, 1.6, 'wood'),
    // Top deck out of shaft
    solid('w1_3_top', 74.0, 92, 12.5, 3.0, 'grass_amber'),
    // High bonus perch for Star Crystal 0
    oneWay('w1_3_s0p', 62.5, 68.5, 14.2, 'wood'),
    // Bouncy mushroom valley!
    crumbling('w1_3_cr5', 96.5, 102, 10.5, 1.1, 'wood'),
    bouncy('w1_3_bnc1', 107.5, 3.2, 6.2, 0.9, 'grass_amber'),
    bouncy('w1_3_bnc2', 116.5, 3.2, 5.2, 0.9, 'grass_amber'),
    solid('w1_3_mid', 123, 136, 4.8, 3.0, 'stone'),
    bouncy('w1_3_bnc3', 141.5, 3.2, 5.2, 0.9, 'grass_amber'),
    oneWay('w1_3_s1p', 140, 145.5, 10.8, 'wood'),
    // Checkpoint 3 + ! Detonator terrace
    solid('w1_3_cp3', 149, 166, 5.0, 3.2, 'grass_amber'),
    // Final crumbling + barrel dash
    crumbling('w1_3_cr6', 170.5, 175.5, 5.2, 1.1, 'wood'),
    // Barrel lands around ~194, y=6.5
    solid('w1_3_goal', 189, 206, 6.5, 3.4, 'grass_amber'),
    oneWay('w1_3_s2p', 194, 201, 10.6, 'wood'),
  ],
  crates: [
    ...crateStack('w1_3_c_st', 8.2, 0, ['wood', 'bounce']),
    crate('w1_3_c_cr1', 18, 0.4, 'wood', 4),
    crate('w1_3_c_ow1', 30, 4.8, 'iron_bounce', 5),
    crate('w1_3_c_cr3', 37, 1.4, 'wood', 4),
    crate('w1_3_c_cp1', 55.5, 1.0, 'checkpoint'),
    crate('w1_3_c_n1', 58.2, 1.0, 'nitro', 2),
    crate('w1_3_c_w1', 59.8, 1.0, 'wood', 4),
    crate('w1_3_c_cp2', 78.5, 12.5, 'checkpoint'),
    ...crateRow('w1_3_c_top', 81.2, 12.5, ['wood', 'tnt', 'wood']),
    crate('w1_3_c_mid_n', 124.8, 4.8, 'nitro', 2),
    ...crateStack('w1_3_c_mid_w', 126.8, 4.8, ['wood', 'wood']),
    crate('w1_3_c_mid_i', 128.4, 4.8, 'iron', 4),
    crate('w1_3_c_cp3', 150.8, 5.0, 'checkpoint'),
    crate('w1_3_c_n3', 153.4, 5.0, 'nitro', 2),
    // Mandatory ! Detonator for all Nitro crates
    crate('w1_3_c_det', 157.8, 5.0, 'detonator'),
    ...crateStack('w1_3_c_c3w', 155.6, 5.0, ['wood', 'bounce']),
    ...crateRow('w1_3_c_goal', 193, 6.5, ['wood', 'wood', 'iron_bounce']),
  ],
  enemies: [
    slime('w1_3_e1', 64.0, 1.0, 2.2, 2.3),
    beetle('w1_3_e2', 87.8, 12.5, 2.6, 2.7),
    beetle('w1_3_e3', 132.5, 4.8, 2.2, 2.6),
    slime('w1_3_e4', 162.2, 5.0, 2.2, 2.5),
  ],
  barrels: [
    // dx=0.77, dy=0.64, P=25.5 -> vx=19.64, vy=16.32 -> lands ~193.2 at y=6.5
    barrel('w1_3_bar1', 175.0, 7.2, 0.77, 0.64, 25.5, true, 0),
  ],
  collectibles: [
    ...gemArc('w1_3_g1', 11, 1.5, 15.5, 1.9, 4, 2.0),
    ...gemLine('w1_3_g2', 20.5, 2.2, 44, 2.6, 6),
    // Wall-jump zig-zag trail
    ...gemLine('w1_3_gw1', 70.2, 3.5, 72.8, 7.0, 4),
    ...gemLine('w1_3_gw2', 72.8, 7.8, 70.2, 11.2, 4),
    ...gemArc('w1_3_gbn1', 107.5, 8.0, 116.5, 7.0, 4, 3.2),
    ...gemArc('w1_3_gbn2', 116.5, 7.0, 123, 6.2, 3, 2.4),
    ...gemArc('w1_3_g_bar', 176.5, 8.2, 191, 8.2, 6, 3.6),
    // 4 K-I-R-A
    kira('w1_3_k', 30, 7.2, 0),
    kira('w1_3_i', 71.4, 8.2, 1),
    kira('w1_3_r', 112, 11.2, 2),
    kira('w1_3_a', 184, 11.0, 3),
    // 3 Star Crystals
    star('w1_3_s0', 65.5, 16.4, 0),
    star('w1_3_s1', 142.8, 13.0, 1),
    star('w1_3_s2', 197.5, 12.8, 2),
    shield('w1_3_sh', 54.5, 2.5),
    heart('w1_3_ht', 154, 6.5),
  ],
  hazards: [
    sawRail('w1_3_saw1', 112, 6.8, 0.95, 0, 3.2, 2.3),
    sawPendulum('w1_3_pnd1', 168.5, 12.8, 6.2, 0.95, 2.1),
    spikes('w1_3_spk1', 124.2, 126.2, 4.8, 0.72),
  ],
  checkpoints: [
    checkpoint('w1_3_chk1', 57, 1.0, 1),
    checkpoint('w1_3_chk2', 80, 12.5, 2),
    checkpoint('w1_3_chk3', 152, 5.0, 3),
  ],
  cameraZones: [sideCam(-10, 215, 2.4, 15.5)],
  tutorialHints: [
    {
      pos: { x: 67, y: 2.5, z: 0 },
      radius: 6,
      textXbox: '¡Salto en Pared! Toca la pared y pulsa (A) para escalar',
      textKb: '¡Salto en Pared! Toca la pared y pulsa [Espacio] para escalar',
    },
    {
      pos: { x: 60, y: 2.0, z: 0 },
      radius: 5,
      textXbox: '¡Cajas Nitro! NO las toques — activa el bloque ! al final',
      textKb: '¡Cajas Nitro! NO las toques — activa el bloque ! al final',
    },
  ],
};

const level1_4: LevelDefinition = {
  id: 4,
  world: 1,
  stage: 4,
  code: '1-4',
  slug: 'guardian-del-bosque',
  name: 'Guardián del Bosque',
  subtitle: 'Sprint final y batalla contra el Kitsune de Corteza',
  biome: 'amber_forest',
  difficulty: 4,
  difficultyLabel: 'Jefe W1',
  spawn: { x: 0, y: 0.1, z: 0 },
  goalPos: { x: 151.5, y: 4.0, z: 0 },
  killY: -12,
  hasPhaseShift: false,
  hasBoss: true,
  bossConfig: {
    arenaCenter: { x: 138, y: 4.0, z: 0 },
    arenaRadius: 14,
    maxHp: 6,
    name: 'Kitsune de Corteza',
    worldId: 1,
  },
  platforms: [
    solid('w1_4_start', -6, 11, 0, 3.2, 'grass_amber'),
    crumbling('w1_4_cr1', 15.5, 20.5, 0.5, 1.1, 'wood'),
    solid('w1_4_p1', 25, 36, 1.0, 3.0, 'grass_amber'),
    oneWay('w1_4_ow1', 28, 34, 4.8, 'wood'),
    bouncy('w1_4_bnc1', 40.5, 3.0, 1.2, 0.9, 'grass_amber'),
    // Checkpoint 1 before barrel & saw gauntlet
    solid('w1_4_cp1', 45.5, 59, 4.0, 3.2, 'grass_amber'),
    crumbling('w1_4_cr2', 63.5, 68.5, 4.0, 1.1, 'wood'),
    solid('w1_4_bdeck', 73, 84, 3.8, 3.0, 'wood'),
    oneWay('w1_4_s1p', 75, 81, 8.2, 'wood'),
    // Barrel fires ~81.5 -> ~99.5 landing deck
    solid('w1_4_preboss', 96, 120, 4.0, 3.2, 'grass_amber'),
    // Boss Arena: center x=138, radius=14 -> spans 124..152, floor extends safely
    solid('w1_4_arena', 120, 158, 4.0, 3.6, 'grass_amber'),
    // Subtle high perches inside arena for dodging shockwaves
    oneWay('w1_4_ar_l', 126.5, 131.5, 7.6, 'wood'),
    oneWay('w1_4_ar_r', 144.5, 149.5, 7.6, 'wood'),
  ],
  crates: [
    ...crateStack('w1_4_c_st', 8.2, 0, ['wood', 'bounce']),
    crate('w1_4_c_ow1', 31, 4.8, 'wood', 4),
    ...crateRow('w1_4_c_p1', 26.8, 1.0, ['wood', 'tnt', 'wood']),
    crate('w1_4_c_cp1', 47.8, 4.0, 'checkpoint'),
    crate('w1_4_c_n1', 50.2, 4.0, 'nitro', 2),
    ...crateStack('w1_4_c_c1w', 51.8, 4.0, ['wood', 'wood']),
    crate('w1_4_c_s1', 78, 8.2, 'iron_bounce', 5),
    crate('w1_4_c_cp2', 103, 4.0, 'checkpoint'),
    crate('w1_4_c_det', 107, 4.0, 'detonator'),
    ...crateStack('w1_4_c_pb', 111, 4.0, ['wood', 'wood']),
    crate('w1_4_c_ar1', 124.5, 4.0, 'wood', 5),
    crate('w1_4_c_ar2', 149.5, 4.0, 'wood', 5),
  ],
  enemies: [
    beetle('w1_4_e1', 33.0, 1.0, 1.8, 2.6),
    slime('w1_4_e2', 55.6, 4.0, 1.8, 2.4),
    beetle('w1_4_e3', 77.2, 3.8, 2.6, 2.7),
  ],
  barrels: [
    barrel('w1_4_bar1', 81.5, 6.2, 0.77, 0.64, 24.5, false, 0),
  ],
  collectibles: [
    ...gemArc('w1_4_g1', 11, 1.4, 15.5, 2.0, 4, 2.0),
    ...gemArc('w1_4_g2', 40.5, 3.0, 46, 5.5, 4, 2.5),
    ...gemArc('w1_4_g_bar', 83, 7.4, 98, 5.8, 6, 3.8),
    ...gemLine('w1_4_g_pb', 106, 5.2, 118, 5.2, 5),
    // 4 K-I-R-A
    kira('w1_4_k', 31, 7.4, 0),
    kira('w1_4_i', 66, 6.8, 1),
    kira('w1_4_r', 90.5, 10.2, 2),
    kira('w1_4_a', 115, 6.8, 3),
    // 3 Star Crystals
    star('w1_4_s0', 22.5, 4.6, 0),
    star('w1_4_s1', 78, 10.6, 1),
    star('w1_4_s2', 129, 9.6, 2),
    shield('w1_4_sh', 109, 5.5),
    heart('w1_4_ht', 113.5, 5.5),
  ],
  hazards: [
    sawPendulum('w1_4_pnd1', 22.5, 10.8, 5.8, 0.95, 2.1),
    sawRail('w1_4_saw1', 61.5, 5.1, 0.9, 9.0, 0, 2.6),
    spikes('w1_4_spk1', 100.2, 102.0, 4.0, 0.72),
  ],
  checkpoints: [
    checkpoint('w1_4_chk1', 49, 4.0, 1),
    checkpoint('w1_4_chk2', 103, 4.0, 2),
  ],
  cameraZones: [sideCam(-10, 168, 2.4, 15.5)],
};

export const WORLD1_LEVELS: LevelDefinition[] = [
  level1_1,
  level1_2,
  level1_3,
  level1_4,
];

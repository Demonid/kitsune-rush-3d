import type { CollectibleDef, CrateDef, LevelDefinition, Vec3 } from '../../types';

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
        z: start.z + (end.z - start.z) * t,
      },
      kind: 'gem',
    });
  }
  return out;
}

function crateStack(prefix: string, x: number, baseY: number, z: number, kinds: CrateDef['kind'][]): CrateDef[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}_${i}`,
    pos: { x, y: baseY + 0.55 + i * 1.08, z },
    kind,
    rewardGems: kind === 'wood' ? 3 : kind === 'bounce' ? 5 : 2,
  }));
}

export const level4: LevelDefinition = {
  id: 4,
  slug: 'forja-volcanica',
  name: 'Forja Volcánica',
  subtitle: 'Cintas de magma, géiseres ardientes y barriles sobre lava',
  biome: 'volcanic_foundry',
  difficulty: 4,
  difficultyLabel: 'Difícil',
  spawn: { x: 0, y: 1.2, z: 0 },
  goalPos: { x: 0, y: 11.5, z: -198 },
  killY: -11,
  hasPhaseShift: true,
  platforms: [
    // Obsidian forge entrance (top y=0)
    { id: 'l4_start', pos: { x: 0, y: -1, z: -2 }, size: { x: 10, y: 2, z: 12 }, kind: 'solid', visualStyle: 'obsidian' },
    // Fast forward conveyor belt
    {
      id: 'l4_conv1',
      pos: { x: 0, y: -0.6, z: -17 },
      size: { x: 5.5, y: 1.2, z: 13 },
      kind: 'conveyor',
      conveyorVel: { x: 0, y: 0, z: -4.8 },
    },
    // Cross-pushing lateral conveyor deck + fire bar! (top y=0.5)
    { id: 'l4_fb1_pad', pos: { x: 0, y: -0.5, z: -32 }, size: { x: 11, y: 2, z: 11 }, kind: 'solid', visualStyle: 'obsidian' },
    // Reverse conveyor challenge (sprint against it!)
    {
      id: 'l4_conv2',
      pos: { x: 0, y: 0.0, z: -48 },
      size: { x: 5.5, y: 1.2, z: 13 },
      kind: 'conveyor',
      conveyorVel: { x: 0, y: 0, z: 4.0 },
    },
    // Checkpoint 1 molten foundry deck (top y=1.5)
    { id: 'l4_cp1_pad', pos: { x: 0, y: 0.5, z: -63 }, size: { x: 11, y: 2, z: 12 }, kind: 'solid', visualStyle: 'obsidian' },
    // Phase-Shift gauntlet over lava geysers!
    { id: 'l4_ph1_m', pos: { x: 0, y: 1.5, z: -76 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_magenta' },
    { id: 'l4_ph2_c', pos: { x: 0, y: 2.5, z: -85 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_cyan' },
    { id: 'l4_ph3_m', pos: { x: 0, y: 3.5, z: -94 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_magenta' },
    // Side bonus magma ledge for Star Crystal 1
    { id: 'l4_side_c', pos: { x: 8.5, y: 4.2, z: -85 }, size: { x: 4.5, y: 1.2, z: 4.5 }, kind: 'phase_cyan' },
    // Crumbling furnace bridge -> barrel chain launch deck (top y=4.5)
    { id: 'l4_cr1', pos: { x: 0, y: 3.8, z: -104 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'crumbling', visualStyle: 'obsidian' },
    { id: 'l4_b_deck', pos: { x: 0, y: 3.5, z: -115 }, size: { x: 9, y: 2, z: 10 }, kind: 'solid', visualStyle: 'obsidian' },
    // Chained barrels fly from -119 -> -134 -> -149 -> -164!
    // Checkpoint 2 smelter platform (top y=8.5)
    { id: 'l4_cp2_pad', pos: { x: 0, y: 7.5, z: -165 }, size: { x: 11, y: 2, z: 12 }, kind: 'solid', visualStyle: 'obsidian' },
    // Bouncy pad + crumbling sprint to Goal
    { id: 'l4_bouncer', pos: { x: 0, y: 8.8, z: -176 }, size: { x: 4.5, y: 1.2, z: 4.5 }, kind: 'bouncy', visualStyle: 'obsidian' },
    { id: 'l4_fin_ph', pos: { x: 0, y: 10.6, z: -185 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_cyan' },
    // Goal obsidian fortress (top y=11.5)
    { id: 'l4_goal', pos: { x: 0, y: 10.5, z: -198 }, size: { x: 14, y: 2, z: 16 }, kind: 'solid', visualStyle: 'obsidian' },
  ],
  crates: [
    // Opening crates (y=0)
    ...crateStack('l4_c_open', -3.0, 0, -4, ['wood', 'bounce']),
    ...crateStack('l4_c_openr', 3.0, 0, -4, ['wood']),
    // Fire bar plaza crates (y=0.5)
    { id: 'l4_c_fb1', pos: { x: -3.5, y: 1.05, z: -32 }, kind: 'wood', rewardGems: 4 },
    { id: 'l4_c_fb2', pos: { x: 3.5, y: 1.05, z: -32 }, kind: 'tnt', rewardGems: 2 },
    { id: 'l4_c_fb3', pos: { x: 3.5, y: 2.13, z: -32 }, kind: 'wood', rewardGems: 4 },
    // Checkpoint 1 (y=1.5)
    { id: 'l4_c_cp1', pos: { x: 0, y: 2.05, z: -60 }, kind: 'checkpoint' },
    ...crateStack('l4_c_cp1l', -3.5, 1.5, -64, ['wood', 'iron']),
    { id: 'l4_c_cp1n', pos: { x: 3.5, y: 2.05, z: -64 }, kind: 'nitro', rewardGems: 2 },
    // Barrel deck crates (y=4.5)
    { id: 'l4_c_bd1', pos: { x: -2.8, y: 5.05, z: -114 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l4_c_bd2', pos: { x: 2.8, y: 5.05, z: -114 }, kind: 'wood', rewardGems: 4 },
    // Checkpoint 2 (y=8.5)
    { id: 'l4_c_cp2', pos: { x: 0, y: 9.05, z: -162 }, kind: 'checkpoint' },
    { id: 'l4_c_cp2n1', pos: { x: -3.6, y: 9.05, z: -166 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l4_c_cp2n2', pos: { x: -3.6, y: 9.05, z: -168.4 }, kind: 'nitro', rewardGems: 2 },
    ...crateStack('l4_c_cp2r', 3.6, 8.5, -166, ['wood', 'bounce']),
    // Goal plaza + ! Detonator
    { id: 'l4_c_det', pos: { x: 0, y: 12.05, z: -193 }, kind: 'detonator' },
    ...crateStack('l4_c_g1', -3.5, 11.5, -194, ['wood', 'wood']),
    ...crateStack('l4_c_g2', 3.5, 11.5, -194, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l4_e1', pos: { x: 0, y: 1.5, z: -29 }, kind: 'spiky_beetle', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 2.8 },
    { id: 'l4_e2', pos: { x: 0, y: 2.7, z: -66 }, kind: 'magma_spinner', patrolOffset: { x: 3.6, y: 0, z: 0 }, speed: 2.6 },
    { id: 'l4_e3', pos: { x: 0, y: 4.5, z: -85 }, kind: 'wisp', patrolOffset: { x: 2.5, y: 1.0, z: 0 }, speed: 2.5 },
    { id: 'l4_e4', pos: { x: 0, y: 5.8, z: -116 }, kind: 'spiky_beetle', patrolOffset: { x: 2.8, y: 0, z: 0 }, speed: 2.9 },
    { id: 'l4_e5', pos: { x: 0, y: 9.7, z: -166 }, kind: 'magma_spinner', patrolOffset: { x: 3.4, y: 0, z: 0 }, speed: 2.8 },
    { id: 'l4_e6', pos: { x: -2.0, y: 12.7, z: -195 }, kind: 'magma_spinner', patrolOffset: { x: 4.0, y: 0, z: 0 }, speed: 2.5 },
  ],
  barrels: [
    {
      id: 'l4_bar1',
      pos: { x: 0, y: 7.2, z: -119 },
      targetDir: { x: 0, y: 0.62, z: -0.78 },
      launchPower: 25.8,
      autoFire: true,
    },
    {
      id: 'l4_bar2',
      pos: { x: 0, y: 9.4, z: -134 },
      targetDir: { x: 0, y: 0.60, z: -0.80 },
      launchPower: 25.5,
      autoFire: false,
    },
    {
      id: 'l4_bar3',
      pos: { x: 0, y: 11.2, z: -149 },
      targetDir: { x: 0, y: 0.45, z: -0.89 },
      launchPower: 23.8,
      autoFire: true,
    },
  ],
  collectibles: [
    ...gemArc('l4_g_c1', { x: 0, y: 1.2, z: -11 }, { x: 0, y: 1.2, z: -22 }, 5, 0.8),
    ...gemArc('l4_g_c2', { x: 0, y: 1.8, z: -42 }, { x: 0, y: 1.8, z: -54 }, 5, 1.0),
    ...gemArc('l4_g_ph', { x: 0, y: 3.1, z: -76 }, { x: 0, y: 5.2, z: -94 }, 7, 2.2),
    ...gemArc('l4_g_b1', { x: 0, y: 8.2, z: -121 }, { x: 0, y: 10.0, z: -132 }, 5, 2.5),
    ...gemArc('l4_g_b2', { x: 0, y: 10.2, z: -136 }, { x: 0, y: 11.8, z: -147 }, 5, 2.5),
    ...gemArc('l4_g_b3', { x: 0, y: 11.6, z: -151 }, { x: 0, y: 10.8, z: -162 }, 5, 2.2),
    ...gemArc('l4_g_fin', { x: 0, y: 11.0, z: -176 }, { x: 0, y: 13.0, z: -190 }, 6, 2.8),
    // 4 K-I-R-A letters
    { id: 'l4_kira_0', pos: { x: 0, y: 2.5, z: -32 }, kind: 'kira_letter', letterIndex: 0 },
    { id: 'l4_kira_1', pos: { x: 0, y: 5.5, z: -94 }, kind: 'kira_letter', letterIndex: 1 },
    { id: 'l4_kira_2', pos: { x: 0, y: 13.8, z: -141 }, kind: 'kira_letter', letterIndex: 2 },
    { id: 'l4_kira_3', pos: { x: 0, y: 13.5, z: -185 }, kind: 'kira_letter', letterIndex: 3 },
    // 3 Star Crystals
    { id: 'l4_star_0', pos: { x: 0, y: 4.0, z: -48 }, kind: 'star_crystal', crystalIndex: 0 },
    { id: 'l4_star_1', pos: { x: 8.5, y: 6.8, z: -85 }, kind: 'star_crystal', crystalIndex: 1 },
    { id: 'l4_star_2', pos: { x: 0, y: 14.2, z: -156 }, kind: 'star_crystal', crystalIndex: 2 },
    // Powerups
    { id: 'l4_shield1', pos: { x: -3.2, y: 3.1, z: -60 }, kind: 'shield_mask' },
    { id: 'l4_heart1', pos: { x: 3.2, y: 10.2, z: -162 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l4_h_fb1', pos: { x: 0, y: 1.2, z: -32 }, kind: 'fire_bar', radius: 4.2, speed: 2.2 },
    { id: 'l4_h_lg1', pos: { x: -2.0, y: 0.5, z: -80.5 }, kind: 'lava_geyser', period: 3.2, radius: 1.6 },
    { id: 'l4_h_lg2', pos: { x: 2.0, y: 1.5, z: -89.5 }, kind: 'lava_geyser', period: 3.0, radius: 1.6 },
    { id: 'l4_h_fb2', pos: { x: 0, y: 9.2, z: -165 }, kind: 'fire_bar', radius: 4.0, speed: -2.3 },
    { id: 'l4_h_sp1', pos: { x: 0, y: 1.5, z: -64 }, kind: 'spike_strip', size: { x: 3.4, y: 0.5, z: 1.2 } },
  ],
  checkpoints: [
    { id: 'l4_chk1', pos: { x: 0, y: 1.5, z: -62 }, order: 1 },
    { id: 'l4_chk2', pos: { x: 0, y: 8.5, z: -164 }, order: 2 },
  ],
  cameraZones: [
    {
      minZ: -118,
      maxZ: 20,
      minX: -30,
      maxX: 30,
      offset: { x: 0, y: 7.0, z: 12.6 },
      lookAhead: { x: 0, y: 1.6, z: -3.2 },
      mode: 'behind',
    },
    {
      minZ: -160,
      maxZ: -118,
      minX: -30,
      maxX: 30,
      offset: { x: 15.0, y: 4.4, z: 1.0 },
      lookAhead: { x: 0, y: 1.3, z: -3.0 },
      mode: 'side',
    },
    {
      minZ: -220,
      maxZ: -160,
      minX: -30,
      maxX: 30,
      offset: { x: 0, y: 7.0, z: 12.4 },
      lookAhead: { x: 0, y: 1.6, z: -3.2 },
      mode: 'angled',
    },
  ],
  tutorialHints: [
    {
      pos: { x: 0, y: 1.5, z: -6 },
      radius: 7,
      textXbox: '¡Cuidado con las barras de fuego y cintas volcánicas!',
      textKb: '¡Cuidado con las barras de fuego y cintas volcánicas!',
    },
  ],
};

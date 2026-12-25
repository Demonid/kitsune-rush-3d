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

export const level2: LevelDefinition = {
  id: 2,
  slug: 'ruinas-cascada',
  name: 'Ruinas de la Cascada',
  subtitle: 'Puentes frágiles, barriles en cadena y salto en pared',
  biome: 'cascade_ruins',
  difficulty: 3,
  difficultyLabel: 'Media-Alta',
  spawn: { x: 0, y: 1.2, z: 0 },
  goalPos: { x: 0, y: 12.0, z: -196 },
  killY: -13,
  hasPhaseShift: false,
  platforms: [
    // Start terrace (top y=0)
    { id: 'l2_start', pos: { x: 0, y: -1, z: -2 }, size: { x: 10, y: 2, z: 12 }, kind: 'solid', visualStyle: 'stone' },
    // Crumbling bridge run!
    { id: 'l2_cr1', pos: { x: 0, y: -0.5, z: -13 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'crumbling', visualStyle: 'wood' },
    { id: 'l2_cr2', pos: { x: 0, y: -0.2, z: -22 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'crumbling', visualStyle: 'wood' },
    { id: 'l2_cr3', pos: { x: 0, y: 0.1, z: -31 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'crumbling', visualStyle: 'wood' },
    // Stone ruins island (top y=0.5)
    { id: 'l2_isl1', pos: { x: 0, y: -0.5, z: -43 }, size: { x: 10, y: 2, z: 12 }, kind: 'solid', visualStyle: 'stone' },
    // Moving platforms across waterfall basin
    {
      id: 'l2_mov1',
      pos: { x: -4, y: 0.5, z: -55 },
      size: { x: 5.5, y: 1.4, z: 5.5 },
      kind: 'moving',
      moveOffset: { x: 8, y: 0, z: 0 },
      moveSpeed: 1.35,
      visualStyle: 'stone',
    },
    {
      id: 'l2_mov2',
      pos: { x: 0, y: 0.5, z: -66 },
      size: { x: 5.5, y: 1.4, z: 5.5 },
      kind: 'moving',
      moveOffset: { x: 0, y: 3.0, z: 0 },
      moveSpeed: 1.25,
      visualStyle: 'stone',
    },
    // Checkpoint 1 + Bouncy Mushroom terrace (top y=2.5)
    { id: 'l2_cp1_pad', pos: { x: 0, y: 1.5, z: -78 }, size: { x: 10, y: 2, z: 11 }, kind: 'solid', visualStyle: 'grass_moss' },
    { id: 'l2_mush1', pos: { x: 0, y: 2.8, z: -87 }, size: { x: 4.4, y: 1.2, z: 4.4 }, kind: 'bouncy', visualStyle: 'grass_moss' },
    { id: 'l2_mush2', pos: { x: 0, y: 6.2, z: -96 }, size: { x: 4.4, y: 1.2, z: 4.4 }, kind: 'bouncy', visualStyle: 'grass_moss' },
    // Wall-jump shaft entrance (top y=8.5)
    { id: 'l2_wj_base', pos: { x: 0, y: 7.5, z: -107 }, size: { x: 9, y: 2, z: 10 }, kind: 'solid', visualStyle: 'stone' },
    { id: 'l2_wj_left', pos: { x: -3.2, y: 13.0, z: -108 }, size: { x: 1.4, y: 10, z: 7 }, kind: 'wall_jump' },
    { id: 'l2_wj_right', pos: { x: 3.2, y: 13.0, z: -108 }, size: { x: 1.4, y: 10, z: 7 }, kind: 'wall_jump' },
    // Secret top ledge perched just beyond wall-jump shaft (Star Crystal 1!)
    { id: 'l2_wj_top', pos: { x: 0, y: 15.2, z: -112.5 }, size: { x: 5.5, y: 1.2, z: 5.0 }, kind: 'solid', visualStyle: 'wood' },
    // Barrel cannon chain launch platform (top y=8.0)
    { id: 'l2_b_start', pos: { x: 0, y: 7.0, z: -120 }, size: { x: 9, y: 2, z: 10 }, kind: 'solid', visualStyle: 'grass_moss' },
    // DKC 3-barrel chain spans from z=-124 -> -137 -> -150 -> -165!
    // Checkpoint 2 landing island (top y=9.0)
    { id: 'l2_cp2_pad', pos: { x: 0, y: 8.0, z: -168 }, size: { x: 11, y: 2, z: 12 }, kind: 'solid', visualStyle: 'grass_moss' },
    // Crumbling sprint + Nitro detonator finale (top y=10.5)
    { id: 'l2_cr_fin', pos: { x: 0, y: 9.8, z: -180 }, size: { x: 6, y: 1.2, z: 6 }, kind: 'crumbling', visualStyle: 'wood' },
    // Goal sanctuary plaza (top y=12.0)
    { id: 'l2_goal', pos: { x: 0, y: 11.0, z: -195 }, size: { x: 14, y: 2, z: 16 }, kind: 'solid', visualStyle: 'stone' },
  ],
  crates: [
    // Opening crates (y=0)
    ...crateStack('l2_c_open', -3, 0, -4, ['wood', 'bounce']),
    ...crateStack('l2_c_openr', 3, 0, -4, ['wood']),
    // Ruins island 1 (y=0.5)
    { id: 'l2_c_i1a', pos: { x: -2.4, y: 1.05, z: -42 }, kind: 'wood', rewardGems: 3 },
    { id: 'l2_c_i1b', pos: { x: 0, y: 1.05, z: -42 }, kind: 'tnt', rewardGems: 2 },
    { id: 'l2_c_i1c', pos: { x: 2.4, y: 1.05, z: -42 }, kind: 'wood', rewardGems: 3 },
    { id: 'l2_c_i1n', pos: { x: -3.2, y: 1.05, z: -46 }, kind: 'nitro', rewardGems: 2 },
    // Checkpoint 1 terrace (y=2.5)
    { id: 'l2_c_cp1', pos: { x: 0, y: 3.05, z: -76 }, kind: 'checkpoint' },
    ...crateStack('l2_c_cp1r', 3.2, 2.5, -79, ['wood', 'wood']),
    { id: 'l2_c_cp1l', pos: { x: -3.2, y: 3.05, z: -79 }, kind: 'iron', rewardGems: 5 },
    // Wall jump base + top rewards
    { id: 'l2_c_wjb1', pos: { x: -1.4, y: 9.05, z: -104 }, kind: 'wood', rewardGems: 3 },
    { id: 'l2_c_wjb2', pos: { x: 1.4, y: 9.05, z: -104 }, kind: 'wood', rewardGems: 3 },
    { id: 'l2_c_wjt1', pos: { x: -1.4, y: 16.35, z: -112.5 }, kind: 'iron_bounce', rewardGems: 5 },
    { id: 'l2_c_wjt2', pos: { x: 1.4, y: 16.35, z: -112.5 }, kind: 'wood', rewardGems: 5 },
    // Barrel launch deck
    { id: 'l2_c_bl1', pos: { x: -2.8, y: 8.55, z: -119 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l2_c_bl2', pos: { x: 2.8, y: 8.55, z: -119 }, kind: 'wood', rewardGems: 3 },
    // Checkpoint 2 island (y=9.0)
    { id: 'l2_c_cp2', pos: { x: 0, y: 9.55, z: -165 }, kind: 'checkpoint' },
    ...crateStack('l2_c_finl', -3.6, 9.0, -170, ['wood', 'bounce']),
    { id: 'l2_c_finn1', pos: { x: 3.6, y: 9.55, z: -169 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l2_c_finn2', pos: { x: 3.6, y: 9.55, z: -171.2 }, kind: 'nitro', rewardGems: 2 },
    // Goal plaza with ! Detonator crate to explode ALL Nitros with fireworks!
    { id: 'l2_c_det', pos: { x: 0, y: 12.55, z: -190 }, kind: 'detonator' },
    ...crateStack('l2_c_g1', -3.6, 12.0, -191, ['wood', 'wood']),
    ...crateStack('l2_c_g2', 3.6, 12.0, -191, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l2_e1', pos: { x: 0, y: 1.5, z: -45 }, kind: 'slime', patrolOffset: { x: 3.5, y: 0, z: 0 }, speed: 2.2 },
    { id: 'l2_e2', pos: { x: 0, y: 3.5, z: -80 }, kind: 'spiky_beetle', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 2.4 },
    { id: 'l2_e3', pos: { x: 0, y: 9.5, z: -119 }, kind: 'slime', patrolOffset: { x: 2.5, y: 0, z: 0 }, speed: 2.3 },
    { id: 'l2_e4', pos: { x: 0, y: 10.0, z: -171 }, kind: 'spiky_beetle', patrolOffset: { x: 3.2, y: 0, z: 0 }, speed: 2.6 },
    { id: 'l2_e5', pos: { x: 0, y: 11.2, z: -180 }, kind: 'wisp', patrolOffset: { x: 3.5, y: 1.0, z: 0 }, speed: 2.0 },
    { id: 'l2_e6', pos: { x: 2.0, y: 13.0, z: -192 }, kind: 'slime', patrolOffset: { x: 0, y: 0, z: 3.0 }, speed: 2.1 },
  ],
  barrels: [
    // DKC-style 3-barrel cannon chain!
    {
      id: 'l2_bar1',
      pos: { x: 0, y: 10.5, z: -124 },
      targetDir: { x: 0, y: 0.60, z: -0.80 },
      launchPower: 25.0,
      autoFire: true,
    },
    {
      id: 'l2_bar2',
      pos: { x: 0, y: 12.6, z: -138 },
      targetDir: { x: 0, y: 0.56, z: -0.83 },
      launchPower: 24.5,
      autoFire: false,
    },
    {
      id: 'l2_bar3',
      pos: { x: 0, y: 14.0, z: -152 },
      targetDir: { x: 0, y: 0.44, z: -0.90 },
      launchPower: 23.0,
      autoFire: true,
    },
  ],
  collectibles: [
    ...gemArc('l2_g_cr1', { x: 0, y: 1.1, z: -8 }, { x: 0, y: 1.5, z: -31 }, 9, 1.8),
    ...gemArc('l2_g_m1', { x: 0, y: 2.4, z: -50 }, { x: 0, y: 4.5, z: -72 }, 7, 2.2),
    ...gemArc('l2_g_mush1', { x: 0, y: 4.8, z: -87 }, { x: 0, y: 8.8, z: -96 }, 5, 2.8),
    ...gemArc('l2_g_mush2', { x: 0, y: 8.8, z: -96 }, { x: 0, y: 10.5, z: -105 }, 4, 2.6),
    // Barrel chain gems
    ...gemArc('l2_g_b1', { x: 0, y: 11.4, z: -126 }, { x: 0, y: 13.0, z: -136 }, 5, 2.4),
    ...gemArc('l2_g_b2', { x: 0, y: 13.2, z: -140 }, { x: 0, y: 14.4, z: -150 }, 5, 2.4),
    ...gemArc('l2_g_b3', { x: 0, y: 14.2, z: -154 }, { x: 0, y: 11.8, z: -165 }, 5, 2.6),
    // Finale trail
    ...gemArc('l2_g_fin', { x: 0, y: 11.5, z: -175 }, { x: 0, y: 13.2, z: -187 }, 6, 2.2),
    // 4 K-I-R-A letters
    { id: 'l2_kira_0', pos: { x: 0, y: 2.8, z: -22 }, kind: 'kira_letter', letterIndex: 0 },
    { id: 'l2_kira_1', pos: { x: 0, y: 5.8, z: -66 }, kind: 'kira_letter', letterIndex: 1 },
    { id: 'l2_kira_2', pos: { x: 0, y: 16.2, z: -145 }, kind: 'kira_letter', letterIndex: 2 },
    { id: 'l2_kira_3', pos: { x: 0, y: 13.8, z: -180 }, kind: 'kira_letter', letterIndex: 3 },
    // 3 Star Crystals
    { id: 'l2_star_0', pos: { x: 0, y: 3.6, z: -43 }, kind: 'star_crystal', crystalIndex: 0 },
    { id: 'l2_star_1', pos: { x: 0, y: 18.0, z: -112.5 }, kind: 'star_crystal', crystalIndex: 1 },
    { id: 'l2_star_2', pos: { x: 0, y: 16.8, z: -159 }, kind: 'star_crystal', crystalIndex: 2 },
    // Powerups
    { id: 'l2_shield1', pos: { x: -3.0, y: 4.0, z: -76 }, kind: 'shield_mask' },
    { id: 'l2_heart1', pos: { x: 0, y: 11.2, z: -168 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l2_h1', pos: { x: 0, y: 1.5, z: -44 }, kind: 'spike_strip', size: { x: 3.2, y: 0.5, z: 1.2 } },
  ],
  checkpoints: [
    { id: 'l2_chk1', pos: { x: 0, y: 2.5, z: -78 }, order: 1 },
    { id: 'l2_chk2', pos: { x: 0, y: 9.0, z: -167 }, order: 2 },
  ],
  cameraZones: [
    {
      minZ: -115,
      maxZ: 20,
      minX: -30,
      maxX: 30,
      offset: { x: 0, y: 6.8, z: 12.2 },
      lookAhead: { x: 0, y: 1.6, z: -3.0 },
      mode: 'behind',
    },
    {
      minZ: -162,
      maxZ: -115,
      minX: -30,
      maxX: 30,
      offset: { x: 14.5, y: 4.2, z: 1.5 },
      lookAhead: { x: 0, y: 1.2, z: -3.0 },
      mode: 'side',
    },
    {
      minZ: -220,
      maxZ: -162,
      minX: -30,
      maxX: 30,
      offset: { x: 0, y: 6.8, z: 12.2 },
      lookAhead: { x: 0, y: 1.5, z: -3.0 },
      mode: 'behind',
    },
  ],
  tutorialHints: [
    {
      pos: { x: 0, y: 8.5, z: -107 },
      radius: 6,
      textXbox: '¡Salta entre las paredes doradas con (A) para subir!',
      textKb: '¡Salta entre las paredes doradas con [Espacio] para subir!',
    },
    {
      pos: { x: 0, y: 12.5, z: -190 },
      radius: 6,
      textXbox: '¡Golpea la caja (!) para detonar todas las NITRO!',
      textKb: '¡Golpea la caja (!) para detonar todas las NITRO!',
    },
  ],
};

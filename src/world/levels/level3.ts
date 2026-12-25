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

export const level3: LevelDefinition = {
  id: 3,
  slug: 'santuario-crepuscular',
  name: 'Santuario Crepuscular',
  subtitle: 'Cambia entre planos Magenta y Cian al ritmo del espíritu',
  biome: 'twilight_shrine',
  difficulty: 3,
  difficultyLabel: 'Desafiante',
  spawn: { x: 0, y: 1.2, z: 0 },
  goalPos: { x: 0, y: 11.0, z: -192 },
  killY: -13,
  hasPhaseShift: true,
  platforms: [
    // Entry Shrine plaza (top y=0)
    { id: 'l3_start', pos: { x: 0, y: -1, z: -2 }, size: { x: 10, y: 2, z: 12 }, kind: 'solid', visualStyle: 'twilight' },
    // Gentle Phase-Shift tutorial alternation (start active = magenta)
    { id: 'l3_ph1_m', pos: { x: 0, y: -0.5, z: -13 }, size: { x: 6, y: 1.2, z: 6 }, kind: 'phase_magenta' },
    { id: 'l3_ph2_c', pos: { x: 0, y: 0.0, z: -22 }, size: { x: 6, y: 1.2, z: 6 }, kind: 'phase_cyan' },
    { id: 'l3_ph3_m', pos: { x: 0, y: 0.5, z: -31 }, size: { x: 6, y: 1.2, z: 6 }, kind: 'phase_magenta' },
    // Sanctuary balcony (top y=1.5)
    { id: 'l3_balc1', pos: { x: 0, y: 0.5, z: -43 }, size: { x: 10, y: 2, z: 11 }, kind: 'solid', visualStyle: 'twilight' },
    // Side bonus phase platform (left) for Star Crystal 1
    { id: 'l3_side_c', pos: { x: -8.5, y: 2.5, z: -43 }, size: { x: 4.8, y: 1.2, z: 5 }, kind: 'phase_cyan' },
    // 2.5D Hybrid Side-Scrolling Phase Staircase! (z=-54..-96)
    { id: 'l3_s1_m', pos: { x: 0, y: 1.5, z: -55 }, size: { x: 5.5, y: 1.2, z: 6 }, kind: 'phase_magenta' },
    { id: 'l3_s2_c', pos: { x: 0, y: 3.0, z: -64 }, size: { x: 5.5, y: 1.2, z: 6 }, kind: 'phase_cyan' },
    { id: 'l3_s3_m', pos: { x: 0, y: 4.5, z: -73 }, size: { x: 5.5, y: 1.2, z: 6 }, kind: 'phase_magenta' },
    { id: 'l3_s4_c', pos: { x: 0, y: 6.0, z: -82 }, size: { x: 5.5, y: 1.2, z: 6 }, kind: 'phase_cyan' },
    // Checkpoint 1 Shrine Platform (top y=7.0)
    { id: 'l3_cp1_pad', pos: { x: 0, y: 6.0, z: -94 }, size: { x: 11, y: 2, z: 12 }, kind: 'solid', visualStyle: 'twilight' },
    // Twin moving + phase bridge
    {
      id: 'l3_mov1',
      pos: { x: -3.5, y: 6.5, z: -107 },
      size: { x: 5.5, y: 1.2, z: 5.5 },
      kind: 'moving',
      moveOffset: { x: 7, y: 0, z: 0 },
      moveSpeed: 1.4,
      visualStyle: 'twilight',
    },
    { id: 'l3_ph_mid_m', pos: { x: 0, y: 6.8, z: -117 }, size: { x: 6, y: 1.2, z: 6 }, kind: 'phase_magenta' },
    // Barrel 1 launch deck (top y=7.5)
    { id: 'l3_b1_pad', pos: { x: 0, y: 6.5, z: -128 }, size: { x: 9, y: 2, z: 10 }, kind: 'solid', visualStyle: 'twilight' },
    // Checkpoint 2 landing deck (top y=9.0, barrel shoots from -132 to -148)
    { id: 'l3_cp2_pad', pos: { x: 0, y: 8.0, z: -149 }, size: { x: 11, y: 2, z: 12 }, kind: 'solid', visualStyle: 'twilight' },
    // Phase rhythm finale with bouncy pad
    { id: 'l3_fin_c', pos: { x: 0, y: 8.8, z: -161 }, size: { x: 5.5, y: 1.2, z: 6 }, kind: 'phase_cyan' },
    { id: 'l3_fin_bounce', pos: { x: 0, y: 9.2, z: -169 }, size: { x: 4.5, y: 1.2, z: 4.5 }, kind: 'bouncy', visualStyle: 'twilight' },
    { id: 'l3_fin_m', pos: { x: 0, y: 11.2, z: -178 }, size: { x: 5.5, y: 1.2, z: 5.5 }, kind: 'phase_magenta' },
    // Grand Goal Sanctuary (top y=11.0)
    { id: 'l3_goal', pos: { x: 0, y: 10.0, z: -191 }, size: { x: 14, y: 2, z: 16 }, kind: 'solid', visualStyle: 'twilight' },
  ],
  crates: [
    // Opening crates (y=0)
    ...crateStack('l3_c_open', -3.0, 0, -4, ['wood', 'wood']),
    ...crateStack('l3_c_openr', 3.0, 0, -4, ['wood', 'bounce']),
    // Balcony 1 crates (y=1.5)
    { id: 'l3_c_b1a', pos: { x: -2.4, y: 2.05, z: -42 }, kind: 'wood', rewardGems: 4 },
    { id: 'l3_c_b1b', pos: { x: 0, y: 2.05, z: -42 }, kind: 'tnt', rewardGems: 2 },
    { id: 'l3_c_b1c', pos: { x: 2.4, y: 2.05, z: -42 }, kind: 'wood', rewardGems: 4 },
    // Checkpoint 1 (y=7.0)
    { id: 'l3_c_cp1', pos: { x: 0, y: 7.55, z: -91 }, kind: 'checkpoint' },
    ...crateStack('l3_c_cp1l', -3.5, 7.0, -95, ['wood', 'iron']),
    { id: 'l3_c_cp1n', pos: { x: 3.5, y: 7.55, z: -95 }, kind: 'nitro', rewardGems: 2 },
    // Barrel launch deck (y=7.5)
    { id: 'l3_c_bl1', pos: { x: -2.6, y: 8.05, z: -127 }, kind: 'wood', rewardGems: 3 },
    { id: 'l3_c_bl2', pos: { x: 2.6, y: 8.05, z: -127 }, kind: 'nitro', rewardGems: 2 },
    // Checkpoint 2 (y=9.0)
    { id: 'l3_c_cp2', pos: { x: 0, y: 9.55, z: -146 }, kind: 'checkpoint' },
    ...crateStack('l3_c_cp2l', -3.5, 9.0, -150, ['wood', 'bounce']),
    { id: 'l3_c_cp2n1', pos: { x: 3.5, y: 9.55, z: -149 }, kind: 'nitro', rewardGems: 2 },
    { id: 'l3_c_cp2n2', pos: { x: 3.5, y: 9.55, z: -151.4 }, kind: 'nitro', rewardGems: 2 },
    // Goal plaza + ! Detonator
    { id: 'l3_c_det', pos: { x: 0, y: 11.55, z: -186 }, kind: 'detonator' },
    ...crateStack('l3_c_g1', -3.6, 11.0, -187, ['wood', 'wood']),
    ...crateStack('l3_c_g2', 3.6, 11.0, -187, ['wood', 'wood']),
  ],
  enemies: [
    { id: 'l3_e1', pos: { x: 0, y: 3.2, z: -22 }, kind: 'wisp', patrolOffset: { x: 2.5, y: 0.8, z: 0 }, speed: 2.0 },
    { id: 'l3_e2', pos: { x: 0, y: 2.6, z: -45 }, kind: 'slime', patrolOffset: { x: 3.0, y: 0, z: 0 }, speed: 2.2 },
    { id: 'l3_e3', pos: { x: 0, y: 5.8, z: -64 }, kind: 'wisp', patrolOffset: { x: 0, y: 1.2, z: 2.4 }, speed: 2.2 },
    { id: 'l3_e4', pos: { x: 0, y: 8.1, z: -96 }, kind: 'spiky_beetle', patrolOffset: { x: 3.2, y: 0, z: 0 }, speed: 2.5 },
    { id: 'l3_e5', pos: { x: 0, y: 9.0, z: -117 }, kind: 'wisp', patrolOffset: { x: 2.6, y: 0.8, z: 0 }, speed: 2.3 },
    { id: 'l3_e6', pos: { x: 2.0, y: 10.2, z: -151 }, kind: 'slime', patrolOffset: { x: 0, y: 0, z: 3.0 }, speed: 2.3 },
    { id: 'l3_e7', pos: { x: 0, y: 11.5, z: -161 }, kind: 'wisp', patrolOffset: { x: 2.8, y: 0.9, z: 0 }, speed: 2.4 },
  ],
  barrels: [
    {
      id: 'l3_bar1',
      pos: { x: 0, y: 9.8, z: -132 },
      targetDir: { x: 0, y: 0.58, z: -0.81 },
      launchPower: 25.0,
      autoFire: false,
    },
  ],
  collectibles: [
    ...gemArc('l3_g_ph1', { x: 0, y: 1.2, z: -9 }, { x: 0, y: 2.4, z: -31 }, 7, 1.8),
    ...gemArc('l3_g_st', { x: 0, y: 3.1, z: -55 }, { x: 0, y: 7.8, z: -82 }, 8, 2.2),
    ...gemArc('l3_g_mv', { x: 0, y: 8.0, z: -102 }, { x: 0, y: 8.6, z: -119 }, 6, 1.8),
    ...gemArc('l3_g_bar1', { x: 0, y: 11.0, z: -134 }, { x: 0, y: 11.2, z: -147 }, 6, 3.8),
    ...gemArc('l3_g_fin', { x: 0, y: 10.6, z: -157 }, { x: 0, y: 13.0, z: -178 }, 7, 2.5),
    // 4 K-I-R-A letters
    { id: 'l3_kira_0', pos: { x: 0, y: 2.8, z: -22 }, kind: 'kira_letter', letterIndex: 0 },
    { id: 'l3_kira_1', pos: { x: 0, y: 7.2, z: -73 }, kind: 'kira_letter', letterIndex: 1 },
    { id: 'l3_kira_2', pos: { x: 0, y: 14.5, z: -140 }, kind: 'kira_letter', letterIndex: 2 },
    { id: 'l3_kira_3', pos: { x: 0, y: 14.0, z: -178 }, kind: 'kira_letter', letterIndex: 3 },
    // 3 Star Crystals
    { id: 'l3_star_0', pos: { x: -8.5, y: 5.0, z: -43 }, kind: 'star_crystal', crystalIndex: 0 },
    { id: 'l3_star_1', pos: { x: 0, y: 9.8, z: -107 }, kind: 'star_crystal', crystalIndex: 1 },
    { id: 'l3_star_2', pos: { x: 0, y: 14.6, z: -169 }, kind: 'star_crystal', crystalIndex: 2 },
    // Powerups
    { id: 'l3_shield1', pos: { x: -3.0, y: 8.6, z: -91 }, kind: 'shield_mask' },
    { id: 'l3_heart1', pos: { x: 0, y: 10.8, z: -148 }, kind: 'heart' },
  ],
  hazards: [
    { id: 'l3_h1', pos: { x: 0, y: 7.6, z: -95 }, kind: 'fire_bar', radius: 3.6, speed: 1.8 },
  ],
  checkpoints: [
    { id: 'l3_chk1', pos: { x: 0, y: 7.0, z: -93 }, order: 1 },
    { id: 'l3_chk2', pos: { x: 0, y: 9.0, z: -148 }, order: 2 },
  ],
  cameraZones: [
    {
      minZ: -50,
      maxZ: 20,
      minX: -30,
      maxX: 30,
      offset: { x: 0, y: 6.8, z: 12.2 },
      lookAhead: { x: 0, y: 1.6, z: -3.0 },
      mode: 'behind',
    },
    // Hybrid 2.5D side-scrolling view across the Phase-Shift staircase!
    {
      minZ: -88,
      maxZ: -50,
      minX: -30,
      maxX: 30,
      offset: { x: 14.5, y: 4.5, z: 0.5 },
      lookAhead: { x: 0, y: 1.8, z: -2.8 },
      mode: 'side',
    },
    {
      minZ: -215,
      maxZ: -88,
      minX: -30,
      maxX: 30,
      offset: { x: 0, y: 6.9, z: 12.2 },
      lookAhead: { x: 0, y: 1.6, z: -3.0 },
      mode: 'angled',
    },
  ],
  tutorialHints: [
    {
      pos: { x: 0, y: 1.5, z: -3 },
      radius: 8,
      textXbox: '¡Nuevo poder! Pulsa (Y/LB) para alternar Magenta / Cian',
      textKb: '¡Nuevo poder! Pulsa [E/Q] para alternar Magenta / Cian',
    },
    {
      pos: { x: 0, y: 2.5, z: -46 },
      radius: 7,
      textXbox: 'Vista 2.5D: Salta y pulsa (Y) en el aire para cambiar de plano',
      textKb: 'Vista 2.5D: Salta y pulsa [E] en el aire para cambiar de plano',
    },
  ],
};
